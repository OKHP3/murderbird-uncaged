#!/usr/bin/env python3
"""Download-only gate for future model handoffs. No uploads or extraction."""

import argparse
import hashlib
import http.client
import io
import json
import os
import re
import stat
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request
import zipfile
import zlib
from datetime import datetime, timezone
from pathlib import Path, PurePosixPath
from uuid import uuid4

CATEGORIES = {"native", "glb", "map", "evidence"}
MAX_ARCHIVE_BYTES = 512 * 1024 * 1024
MAX_SELECTED_BYTES = 2 * 1024 * 1024 * 1024
SHA256 = re.compile(r"^[0-9a-f]{64}$")


class GateError(ValueError):
    pass


class RetrievalError(GateError):
    def __init__(self, message, finding, **details):
        super().__init__(message)
        self.finding = finding
        self.details = details


def private_ledger(path):
    """Select an existing custody checkout. Its audience must be verified by the operator."""
    require(path, "real rechecks require --private-ledger for approved tracked files")
    root = Path(path).resolve(strict=True)
    project = Path(__file__).resolve().parents[1]
    require(root != project and project not in root.parents and root not in project.parents,
            "use a separate owner-controlled private ledger outside the exhibit checkout")

    def git_path(directory, flag):
        result = subprocess.run(["git", "rev-parse", "--path-format=absolute", flag],
                                cwd=directory, capture_output=True, text=True)
        require(result.returncode == 0, "private ledger must be an existing Git checkout")
        return Path(result.stdout.strip()).resolve(strict=True)

    require(git_path(root, "--show-toplevel") == root, "select the root of the private ledger")
    require(git_path(root, "--git-common-dir") != git_path(project, "--git-common-dir"),
            "a worktree of the exhibit cannot be its private ledger")
    remotes = subprocess.run(["git", "config", "--get-regexp", r"^remote\..*\.(url|pushurl)$"],
                             cwd=root, capture_output=True, text=True)
    require(remotes.returncode in (0, 1), "could not verify configured ledger remotes")
    require(not re.search(r"github\.com[:/]okhp3/murderbird-uncaged(?:\.git)?/?(?:\s|$)",
                          remotes.stdout, re.IGNORECASE), "the public exhibit cannot be its private ledger")
    return root


def tracked_inputs(root, inputs):
    """Only use the bytes already recorded for this delivery in the private ledger."""
    for path, data in inputs:
        try:
            relative = Path(path).resolve(strict=True).relative_to(root)
        except (ValueError, OSError):
            raise GateError("recheck inputs must be committed files inside the private ledger") from None
        result = subprocess.run(["git", "cat-file", "blob", "HEAD:" + relative.as_posix()],
                                cwd=root, capture_output=True)
        require(result.returncode == 0 and result.stdout == data,
                "recheck inputs must match their committed private-ledger bytes")


def evidence_directory(root, path):
    try:
        resolved = Path(path).resolve(strict=True)
        relative = resolved.relative_to(root)
        require(resolved.is_dir() and ".git" not in relative.parts,
                "receipt directory must be inside the private ledger")
        probe = relative / "model-retention-recheck--probe.json"
        result = subprocess.run(["git", "check-ignore", "--no-index", "--", probe.as_posix()],
                                cwd=root, capture_output=True)
        require(result.returncode == 1, "receipt directory must be trackable in the private ledger")
        return resolved
    except (OSError, ValueError):
        raise GateError("receipt directory must exist in the private ledger") from None


def require(condition, message):
    if not condition:
        raise GateError(message)


def text(value, label):
    require(isinstance(value, str) and bool(value.strip()), f"{label} is required")
    return value


def pin(entry, label):
    require(isinstance(entry, dict), f"{label} must be an object")
    require(type(entry.get("bytes")) is int and entry["bytes"] > 0,
            f"{label}: positive byte count required")
    require(isinstance(entry.get("sha256"), str) and SHA256.fullmatch(entry["sha256"]),
            f"{label}: lowercase SHA-256 required")


def safe_path(value):
    text(value, "member path")
    require(not any(c in value for c in ("\\", "\x00", ":")),
            "unsafe archive member path")
    path = PurePosixPath(value)
    require(not path.is_absolute() and all(p not in ("", ".", "..") for p in value.split("/")),
            "unsafe archive member path")
    return value


def location(value, fixture):
    text(value, "location")
    parsed = urllib.parse.urlsplit(value)
    require(parsed.hostname and not parsed.username and not parsed.password
            and not parsed.query and not parsed.fragment, "location must be a credential-free URL")
    require(parsed.scheme == "https" or
            (fixture and parsed.scheme == "http" and parsed.hostname in ("127.0.0.1", "localhost", "::1")),
            "HTTPS required; loopback HTTP is allowed only with --fixture")
    # Refuse encoded separators/traversal and ambiguous URL normalization.
    require(urllib.parse.unquote(parsed.path) == parsed.path, "encoded URL paths are not supported")
    safe_path(parsed.path.lstrip("/").rstrip("/"))
    return parsed


def validate(manifest, authorization, fixture):
    require(manifest.get("schemaVersion") == 1, "unsupported manifest schema")
    require(authorization.get("schemaVersion") == 1, "unsupported authorization schema")
    delivery = text(manifest.get("deliveryId"), "deliveryId")
    require(authorization.get("deliveryId") == delivery, "authorization deliveryId mismatch")
    for key in ("authorizedBy", "authorizationRecord", "storageDescription"):
        text(authorization.get(key), key)
    require(authorization.get("existingStorage") is True, "existing storage authorization required")
    require(authorization.get("independentOfProducerWorkspace") is True,
            "storage must survive producer workspace retirement")
    require(authorization.get("purpose") == ("fixture-test" if fixture else "model-retention"),
            "authorization purpose mismatch")
    base = location(authorization.get("baseUrl"), fixture)
    require(base.path.endswith("/"), "authorized baseUrl must end in /")
    files = manifest.get("selectedFiles")
    archives = manifest.get("archives")
    require(isinstance(files, list) and files, "selectedFiles required")
    require(isinstance(archives, list) and archives, "archives required; registration metadata is insufficient")
    selected = {}
    for entry in files:
        pin(entry, "selected file")
        path = safe_path(entry.get("path"))
        require(path not in selected, "duplicate selected file")
        category = entry.get("category")
        require(isinstance(category, str) and category in CATEGORIES, "unknown file category")
        require(category != "native" or path.lower().endswith((".blend", ".fbx", ".ma", ".mb", ".c4d", ".max")),
                "native file must use a supported editable model extension")
        require(category != "glb" or path.lower().endswith(".glb"), "GLB extension required")
        selected[path] = entry
    require({e["category"] for e in files} == CATEGORIES,
            "selection must include native models, GLBs, maps and selected evidence")
    require(sum(e["bytes"] for e in files) <= MAX_SELECTED_BYTES, "selected bytes exceed safety limit")
    archive_ids, urls, covered = set(), set(), set()
    for archive in archives:
        pin(archive, "archive")
        ident = text(archive.get("id"), "archive id")
        require(ident not in archive_ids, "duplicate archive id")
        archive_ids.add(ident)
        require(archive["bytes"] <= MAX_ARCHIVE_BYTES, "archive exceeds safety limit")
        url = archive.get("url")
        parsed = location(url, fixture)
        require((parsed.scheme, parsed.netloc) == (base.scheme, base.netloc)
                and parsed.path.startswith(base.path), "archive outside authorized storage")
        require(url not in urls, "duplicate archive location")
        urls.add(url)
        members = archive.get("members")
        require(isinstance(members, list) and members, "archive member selection required")
        for member in members:
            safe_path(member)
            require(member in selected, "archive member absent from selectedFiles")
            require(member not in covered, "selected file assigned more than once")
            covered.add(member)
    require(covered == set(selected), "selected files are not all assigned to archives")
    return selected


class NoRedirects(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise GateError("redirect refused; authorize and pin the final retained URL")


def digest(data):
    return hashlib.sha256(data).hexdigest()


def download(archive):
    # No redirects, cookies, browser session or Library registry metadata.
    opener = urllib.request.build_opener(NoRedirects)
    request = urllib.request.Request(archive["url"], headers={"Accept-Encoding": "identity"})
    try:
        with opener.open(request, timeout=30) as response:
            require(response.status == 200, "archive download did not return HTTP 200")
            require(response.headers.get("Content-Encoding", "identity") == "identity",
                    "encoded response refused")
            payload = response.read(archive["bytes"] + 1)
    except (urllib.error.URLError, OSError, http.client.HTTPException) as error:
        # Do not include response bodies, credentials or server text in receipts.
        if isinstance(error, urllib.error.HTTPError):
            code = error.code
            error.close()
            finding = ("ACCESS_DENIED" if code in (401, 403) else
                       "MISSING_OR_UNAVAILABLE" if code in (404, 410) else "RETRIEVAL_FAILED")
            raise RetrievalError("archive download failed (HTTPError)", finding,
                                 httpStatus=code) from None
        raise RetrievalError(f"archive download failed ({type(error).__name__})",
                             "RETRIEVAL_FAILED") from None
    if len(payload) != archive["bytes"]:
        # A larger object is intentionally truncated; never label its prefix hash
        # as the identity of the complete object.
        details = {"observedBytes": len(payload),
                   "observationTruncated": len(payload) > archive["bytes"]}
        if not details["observationTruncated"]:
            details["observedSha256"] = digest(payload)
        raise RetrievalError("downloaded archive byte count mismatch", "SIZE_CHANGED", **details)
    if digest(payload) != archive["sha256"]:
        raise RetrievalError("downloaded archive SHA-256 mismatch", "HASH_CHANGED",
                             observedBytes=len(payload), observedSha256=digest(payload))
    return payload


def verify_members(payload, archive, selected):
    with zipfile.ZipFile(io.BytesIO(payload)) as zipped:
        entries = {}
        for info in zipped.infolist():
            # ZipInfo.filename truncates NUL and may conceal an undeclared member.
            require(info.orig_filename == info.filename, "unsafe archive member path")
            path = safe_path(info.filename.rstrip("/") if info.is_dir() else info.filename)
            require(path not in entries, "duplicate ZIP member")
            mode = info.external_attr >> 16
            require(not stat.S_ISLNK(mode), "ZIP symlink refused")
            require(not (info.flag_bits & 1), "encrypted ZIP refused")
            require(not mode or stat.S_IFMT(mode) in (0, stat.S_IFREG, stat.S_IFDIR),
                    "special ZIP member refused")
            entries[path] = info
        regular = {p for p, info in entries.items() if not info.is_dir()}
        require(regular == set(archive["members"]), "ZIP files differ from declared archive members")
        results = []
        for path in archive["members"]:
            expected = selected[path]
            info = entries[path]
            require(info.file_size == expected["bytes"], f"member byte count mismatch: {path}")
            sha = hashlib.sha256()
            count = 0
            with zipped.open(info) as member:
                while chunk := member.read(1024 * 1024):
                    count += len(chunk)
                    require(count <= expected["bytes"], f"member exceeds declared size: {path}")
                    sha.update(chunk)
            require(count == expected["bytes"] and sha.hexdigest() == expected["sha256"],
                    f"member SHA-256 mismatch: {path}")
            results.append({"path": path, "category": expected["category"],
                            "bytes": count, "sha256": sha.hexdigest()})
        return results


def run(manifest_path, authorization_path, fixture=False, recheck=False, ledger_path=None):
    receipt = {
        "schemaVersion": 1,
        "checkedAt": datetime.now(timezone.utc).isoformat(),
        "status": "FAIL",
        "retirementAllowed": False,
        "fixture": fixture,
        "archives": [],
        "limitations": [
            "Point-in-time retrieval only, not a guarantee of future availability.",
            "Storage authorization and independence are operator declarations; verify their cited authority.",
            "File identities and coverage only; not model validity, portability, likeness or QA approval.",
        ],
    }
    if recheck:
        receipt["checkType"] = "retention-recheck"
        receipt["limitations"].append(
            "404/410 means missing or unavailable, not proof of deletion; "
            "401/403 means access denied, not proof of the cause. No recovery is attempted.")
    try:
        manifest_bytes = Path(manifest_path).read_bytes()
        authorization_bytes = Path(authorization_path).read_bytes()
        receipt.update(manifestSha256=digest(manifest_bytes),
                       authorizationSha256=digest(authorization_bytes))
        manifest = json.loads(manifest_bytes)
        authorization = json.loads(authorization_bytes)
        require(isinstance(manifest, dict) and isinstance(authorization, dict), "JSON objects required")
        selected = validate(manifest, authorization, fixture)
        receipt.update(deliveryId=manifest["deliveryId"],
                       authorizationRecord=authorization["authorizationRecord"])
        if recheck:
            if fixture:
                host = urllib.parse.urlsplit(authorization["baseUrl"]).hostname
                require(host in ("localhost", "127.0.0.1", "::1"),
                        "fixture rechecks require a loopback URL")
            else:
                root = private_ledger(ledger_path)
                tracked_inputs(root, ((manifest_path, manifest_bytes), (authorization_path, authorization_bytes)))
            receipt["recheckAuthorizationRecord"] = text(
                authorization.get("recheckAuthorizationRecord"), "recheckAuthorizationRecord")
        failures = False
        for archive in manifest["archives"]:
            result = {"id": archive["id"], "retrievedFrom": archive["url"]}
            try:
                payload = download(archive)
                members = verify_members(payload, archive, selected)
                result.update(bytes=len(payload), sha256=digest(payload), members=members)
                if recheck:
                    result["status"] = "PASS"
            except (GateError, OSError, ValueError, TypeError, KeyError, zipfile.BadZipFile,
                    RuntimeError, EOFError, zlib.error) as error:
                if not recheck:
                    raise
                failures = True
                result.update(status="FAIL",
                              finding=getattr(error, "finding", "VERIFICATION_FAILED"),
                              error=str(error) if isinstance(error, GateError)
                              else f"invalid archive ({type(error).__name__})",
                              expectedBytes=archive["bytes"], expectedSha256=archive["sha256"])
                result.update(getattr(error, "details", {}))
            receipt["archives"].append(result)
        if failures:
            receipt["error"] = "One or more retained archives failed; inspect per-archive findings."
            return receipt
        receipt["status"] = "FIXTURE_PASS" if fixture else "PASS"
        receipt["retirementAllowed"] = not fixture and not recheck
    except (GateError, OSError, ValueError, TypeError, KeyError, zipfile.BadZipFile,
            RuntimeError, EOFError, zlib.error) as error:
        receipt["error"] = str(error) if isinstance(error, GateError) else f"invalid input/archive ({type(error).__name__})"
    return receipt


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--manifest", required=True)
    parser.add_argument("--authorization", required=True)
    output = parser.add_mutually_exclusive_group(required=True)
    output.add_argument("--receipt", help="new JSON path; existing receipts are never overwritten")
    output.add_argument("--receipt-dir", help="existing tracked-evidence directory for dated recheck receipts")
    parser.add_argument("--private-ledger", help="existing owner-approved private Git checkout for a real recheck")
    parser.add_argument("--recheck", action="store_true",
                        help="on-demand availability check; never grants workspace retirement")
    parser.add_argument("--fixture", action="store_true", help="test only; never allows real workspace retirement")
    args = parser.parse_args()
    if args.recheck != bool(args.receipt_dir):
        parser.error("--recheck and --receipt-dir must be used together")
    if args.private_ledger and (not args.recheck or args.fixture):
        parser.error("--private-ledger applies to real rechecks only")
    if args.recheck and not args.fixture:
        try:
            args.receipt_dir = evidence_directory(private_ledger(args.private_ledger), args.receipt_dir)
        except (GateError, OSError) as error:
            parser.error(str(error))
    receipt_path = (Path(args.receipt_dir) /
                    f"model-retention-recheck--{datetime.now(timezone.utc):%Y%m%dT%H%M%S.%fZ}-{uuid4().hex}.json"
                    if args.recheck else Path(args.receipt))
    receipt = run(args.manifest, args.authorization, args.fixture, args.recheck, args.private_ledger)
    try:
        fd = os.open(receipt_path, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
        with os.fdopen(fd, "w", encoding="utf-8") as output:
            output.write(json.dumps(receipt, indent=2) + "\n")
    except OSError:
        print("FAIL: receipt could not be saved to a new path; retirement is blocked", file=sys.stderr)
        return 1
    print(f"{receipt['status']}: retirementAllowed={str(receipt['retirementAllowed']).lower()}")
    if args.recheck:
        print(f"Receipt: {receipt_path}")
        for archive in receipt["archives"]:
            print(f"{archive['id']}: {archive.get('finding', archive['status'])}")
    if "error" in receipt:
        print(receipt["error"], file=sys.stderr)
    return 0 if receipt["status"] in ("PASS", "FIXTURE_PASS") else 1


if __name__ == "__main__":
    sys.exit(main())
