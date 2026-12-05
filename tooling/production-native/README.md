# Native authoring tools

`versions.json` pins the Linux x86_64 Blender and ImageMagick portable distributions and the FFmpeg source tarball. FFmpeg and ffprobe are built from the same release with libx264 support. Use these binaries for new production work. Historical Blender files, production receipts and reconstruction environments keep their recorded versions.

Use a fresh user-owned prefix on Ubuntu 24.04 or compatible Linux with Python 3.12+, a C compiler, make, pkg-config, nasm, zlib and libx264 development headers. The CI workflow lists its system packages. On a machine with those prerequisites, run from the repository root:

```sh
prefix="$HOME/.local/murderbird-authoring-$(date +%s)"
python3 tooling/production-native/install.py "$prefix"
python3 tooling/production-native/smoke.py "$prefix"
export PATH="$prefix/bin:$PATH"
```

The installer validates SHA-256 before extracting each archive and builds into a temporary directory before exposing the prefix. The smoke check exports a default scene to GLB, composes a PNG contact sheet and encodes and probes a three-frame H.264 movie in temporary storage.

`node tooling/production-native/update.mjs` refreshes only the manifest. It follows the release feeds already declared in `records/technology-tools.json`, accepts stable versions, reads Blender's published checksum, reads ImageMagick's release asset digest and hashes the FFmpeg publisher's source tarball. A release regression, unavailable lookup, missing asset checksum or changed bytes for an existing version stops the update. Set `GITHUB_TOKEN` to use an authenticated release API quota. Each candidate PR builds the exact locked artifacts and runs the same smoke checks.
