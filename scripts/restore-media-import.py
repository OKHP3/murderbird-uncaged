#!/usr/bin/env python3
"""Restore the retained historical media files from their pinned public sources."""
import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
import hashlib
import json
import os
from pathlib import Path
import re
import sys
import tempfile
import time
from urllib.error import HTTPError, URLError
from urllib.parse import quote
from urllib.request import Request, urlopen


ROOT = Path(__file__).resolve().parents[1]
DEFAULT_MANIFESTS = (
    "provenance/cg-production-import-2026-10-04.json",
    "provenance/overkill-hill-import-2026-09-26.json",
    "provenance/skillz-import-2026-09-26.json",
)
CHUNK_SIZE = 1024 * 1024
MAX_ATTEMPTS = 4


def safe_relative_path(value, label):
    path = Path(value)
    if path.is_absolute() or not path.parts or ".." in path.parts:
        raise ValueError(f"Unsafe {label}: {value!r}")
    return path


def source_url(repository, commit, path):
    if not re.fullmatch(r"[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+", repository):
        raise ValueError(f"Invalid source repository: {repository!r}")
    if not re.fullmatch(r"[0-9a-fA-F]{40,64}", commit):
        raise ValueError(f"Invalid source commit: {commit!r}")
    path_component = quote(path.as_posix(), safe="/")
    media_url = (
        "https://media.githubusercontent.com/media/"
        f"{repository}/{commit}/{path_component}"
    )
    raw_url = (
        "https://raw.githubusercontent.com/"
        f"{repository}/{commit}/{path_component}"
    )
    return [media_url, raw_url]


def file_matches(path, expected_bytes, expected_sha256):
    if path.is_symlink() or not path.is_file():
        return False
    if path.stat().st_size != expected_bytes:
        return False
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(CHUNK_SIZE), b""):
            digest.update(chunk)
    return digest.hexdigest() == expected_sha256


def prepare_destination(root, relative):
    root.mkdir(parents=True, exist_ok=True)
    parent = root
    for component in relative.parts[:-1]:
        parent = parent / component
        if parent.is_symlink():
            raise ValueError(f"Refusing destination through symlink: {parent}")
        if parent.exists():
            if not parent.is_dir():
                raise ValueError(f"Destination parent is not a directory: {parent}")
        else:
            parent.mkdir()
    destination = parent / relative.name
    if destination.is_symlink():
        raise ValueError(f"Refusing to replace symlink: {destination}")
    if destination.exists() and not destination.is_file():
        raise ValueError(f"Destination is not a regular file: {destination}")
    return destination


def fetch_verified(url, destination, expected_bytes, expected_sha256):
    temporary_path = None
    try:
        for attempt in range(MAX_ATTEMPTS):
            try:
                request = Request(
                    url,
                    headers={
                        "Accept": "application/octet-stream",
                        "User-Agent": "murderbird-uncaged-media-restore/1.0",
                    },
                )
                with urlopen(request, timeout=60) as response:
                    digest = hashlib.sha256()
                    received = 0
                    with tempfile.NamedTemporaryFile(
                        mode="wb", dir=destination.parent,
                        prefix=".media-restore-", delete=False
                    ) as temporary:
                        temporary_path = Path(temporary.name)
                        while True:
                            chunk = response.read(CHUNK_SIZE)
                            if not chunk:
                                break
                            received += len(chunk)
                            if received > expected_bytes:
                                raise ValueError(
                                    f"Source exceeded expected size ({expected_bytes} bytes): {url}"
                                )
                            digest.update(chunk)
                            temporary.write(chunk)
                        temporary.flush()
                        os.fsync(temporary.fileno())
                actual_sha256 = digest.hexdigest()
                if received != expected_bytes or actual_sha256 != expected_sha256:
                    raise ValueError(
                        "Downloaded source failed integrity checks: "
                        f"expected {expected_bytes} bytes/{expected_sha256}, "
                        f"received {received} bytes/{actual_sha256}: {url}"
                    )
                os.replace(temporary_path, destination)
                temporary_path = None
                return
            except HTTPError as error:
                if error.code not in (408, 429, 500, 502, 503, 504) or attempt == MAX_ATTEMPTS - 1:
                    raise
            except (URLError, TimeoutError, ConnectionError, OSError):
                if attempt == MAX_ATTEMPTS - 1:
                    raise
            if temporary_path is not None:
                temporary_path.unlink(missing_ok=True)
                temporary_path = None
            time.sleep(min(2 ** attempt, 8))
    finally:
        if temporary_path is not None:
            temporary_path.unlink(missing_ok=True)


def load_entries(manifest_paths, cg_repository):
    entries = {}
    for manifest_path in manifest_paths:
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        commit = manifest.get("source_commit")
        repository = manifest.get("source_repository") or cg_repository
        if not commit:
            raise ValueError(f"{manifest_path}: missing pinned source_commit")
        if not repository:
            raise ValueError(f"{manifest_path}: missing source_repository")
        for item in manifest.get("files", []):
            if item.get("type", "file") != "file":
                continue
            destination = safe_relative_path(item.get("destination", ""), "destination")
            source = safe_relative_path(item.get("source", ""), "source")
            expected_bytes = item.get("bytes")
            expected_sha256 = item.get("sha256")
            if not isinstance(expected_bytes, int) or expected_bytes < 0:
                raise ValueError(f"{manifest_path}: invalid byte count for {destination}")
            if not isinstance(expected_sha256, str) or not re.fullmatch(r"[0-9a-f]{64}", expected_sha256):
                raise ValueError(f"{manifest_path}: invalid SHA-256 for {destination}")
            entry = {
                "destination": destination,
                "urls": source_url(repository, commit, source),
                "bytes": expected_bytes,
                "sha256": expected_sha256,
            }
            previous = entries.get(destination)
            if previous:
                if (
                    previous["bytes"] != expected_bytes
                    or previous["sha256"] != expected_sha256
                ):
                    raise ValueError(f"Conflicting import records for {destination}")
                for url in entry["urls"]:
                    if url not in previous["urls"]:
                        previous["urls"].append(url)
            else:
                entries[destination] = entry
    return entries


def restore_one(root, item):
    destination = prepare_destination(root, item["destination"])
    if file_matches(destination, item["bytes"], item["sha256"]):
        return "already present"
    source_errors = []
    for url in item["urls"]:
        try:
            fetch_verified(url, destination, item["bytes"], item["sha256"])
            return "restored"
        except Exception as error:
            source_errors.append(f"{url}: {error}")
    raise RuntimeError("All pinned sources failed: " + " | ".join(source_errors))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--manifest", action="append",
        help="import manifest to restore; repeat to include multiple manifests",
    )
    parser.add_argument(
        "--cg-repository", default="OKHP3/murderbird-uncaged",
        help="public GitHub repository containing the CG production source commit",
    )
    parser.add_argument(
        "--destination-root", type=Path, default=ROOT,
        help="write restored files beneath this directory (defaults to project root)",
    )
    parser.add_argument(
        "--only", action="append",
        help="restore only this destination path; repeat to select multiple files",
    )
    parser.add_argument("--workers", type=int, default=6)
    args = parser.parse_args()
    if args.workers < 1 or args.workers > 16:
        parser.error("--workers must be between 1 and 16")

    manifest_paths = [
        (ROOT / path).resolve() if not Path(path).is_absolute() else Path(path)
        for path in (args.manifest or DEFAULT_MANIFESTS)
    ]
    destination_root = args.destination_root.resolve()
    try:
        entries = load_entries(manifest_paths, args.cg_repository)
        if args.only:
            selected = {
                safe_relative_path(path, "selected destination")
                for path in args.only
            }
            missing = selected - entries.keys()
            if missing:
                raise ValueError(
                    "Requested destination not present in selected manifests: "
                    + ", ".join(sorted(path.as_posix() for path in missing))
                )
            entries = {path: entries[path] for path in selected}
        if not entries:
            raise ValueError("No file entries found in the selected manifests")
    except (OSError, ValueError, json.JSONDecodeError) as error:
        print(f"Media restore setup failed: {error}", file=sys.stderr)
        return 1

    counts = {"already present": 0, "restored": 0}
    errors = []
    with ThreadPoolExecutor(max_workers=args.workers) as executor:
        futures = {
            executor.submit(restore_one, destination_root, item): (
                relative, item
            )
            for relative, item in entries.items()
        }
        for future in as_completed(futures):
            relative, item = futures[future]
            try:
                counts[future.result()] += 1
            except Exception as error:  # Report every failed item before exiting.
                errors.append(f"{relative}: {error}")

    print(json.dumps({
        "source": "pinned public GitHub sources",
        "files_selected": len(entries),
        "already_present": counts["already present"],
        "restored": counts["restored"],
        "errors": errors,
    }, indent=2))
    return 1 if errors else 0


if __name__ == "__main__":
    raise SystemExit(main())
