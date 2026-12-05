"""Build the locked Linux x86_64 authoring tools into a new, user-owned prefix."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import platform
import shutil
import subprocess
import tarfile
import tempfile
from urllib.request import urlopen

HERE = Path(__file__).resolve().parent


def fetch(entry, cache):
    archive = cache / entry["url"].rsplit("/", 1)[1]
    if not archive.exists():
        with tempfile.NamedTemporaryFile(dir=cache) as tmp:
            with urlopen(entry["url"], timeout=180) as response:
                shutil.copyfileobj(response, tmp)
            tmp.flush()
            with open(tmp.name, "rb") as data:
                if hashlib.file_digest(data, "sha256").hexdigest() != entry["sha256"]:
                    raise ValueError(f"Download checksum mismatch for {archive.name}")
            # Keep the verified cache entry when the temporary file closes.
            try:
                os.link(tmp.name, archive)
            except FileExistsError:
                pass  # Another installer populated the cache. Verify its contents below.
    with archive.open("rb") as data:
        if hashlib.file_digest(data, "sha256").hexdigest() != entry["sha256"]:
            raise ValueError(f"Cached checksum mismatch for {archive}; remove this file to redownload")
    return archive


def extract(archive, destination):
    with tarfile.open(archive) as bundle:
        bundle.extractall(destination, filter="data")
    [root] = destination.iterdir()
    return root


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("prefix", type=Path)
    cli.add_argument("--cache", type=Path, default=Path.home() / ".cache/murderbird-production")
    cli.add_argument("--jobs", type=int, default=min(8, os.cpu_count() or 1))
    args = cli.parse_args()
    if (platform.system(), platform.machine()) != ("Linux", "x86_64"):
        cli.error("the locked native archives require Linux x86_64")
    prefix = args.prefix.resolve()
    if prefix.exists() or args.jobs < 1:
        cli.error("supply a new prefix and a positive job count")
    args.cache.mkdir(parents=True, exist_ok=True)
    prefix.parent.mkdir(parents=True, exist_ok=True)
    manifest = json.loads((HERE / "versions.json").read_text())
    with tempfile.TemporaryDirectory(dir=prefix.parent) as tmp:
        staging = Path(tmp) / "prefix"
        binaries = staging / "bin"
        binaries.mkdir(parents=True)
        for tool in ("ffmpeg", "blender", "imagemagick"):
            archive = fetch(manifest[tool], args.cache)
            work = Path(tmp) / tool
            work.mkdir()
            extracted = extract(archive, work)
            if tool == "ffmpeg":
                subprocess.run([
                    "./configure", "--prefix=" + str(prefix),
                    "--disable-debug", "--disable-doc", "--disable-ffplay",
                    "--enable-gpl", "--enable-libx264",
                ], cwd=extracted, check=True)
                subprocess.run(["make", "-j" + str(args.jobs), "ffmpeg", "ffprobe"], cwd=extracted, check=True)
                for program in ("ffmpeg", "ffprobe"):
                    shutil.copy2(extracted / program, binaries / program)
            else:
                extracted.rename(staging / tool)
                if tool == "blender":
                    (binaries / "blender").symlink_to("../blender/blender")
                else:
                    launcher = binaries / "magick"
                    launcher.write_text("""#!/bin/sh
base=$(CDPATH= cd -- "$(dirname -- "$0")/../imagemagick" && pwd -P) || exit 1
export MAGICK_CONFIGURE_PATH="$base/etc/ImageMagick-7${MAGICK_CONFIGURE_PATH:+:$MAGICK_CONFIGURE_PATH}"
exec "$base/bin/magick" "$@"
""")
                    launcher.chmod(0o755)
        # Atomic directory rename exposes the complete bundle after all four programs succeed.
        staging.rename(prefix)
    print(f"export PATH={str(prefix / 'bin')!r}:$PATH")


if __name__ == "__main__":
    main()
