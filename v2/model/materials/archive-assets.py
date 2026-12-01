"""Assets-only transfer bundle; tracked authoring code is delivered separately.

No private material or source code is put in the downloadable creative bundle.
Raw capture frames/masks remain indexed locally; matched review sheets and
their receipts are included alongside all maps, portable natives and GLBs.
"""
import hashlib
import json
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
OUT = HERE / "outputs"


def main():
    target = OUT / "three-era-material-assets.zip"
    receipt_path = OUT / "asset-archive.json"
    if target.exists() or receipt_path.exists():
        raise FileExistsError("Preserve the asset transfer bundle")
    inventory = HERE / "materials-01.json"
    data = json.loads(inventory.read_text())
    included = [f for f in data["files"] if f["kind"] in (
        "runtime-glb", "portable-native", "texture-map", "comparison-sheet", "receipt-or-report")]
    with zipfile.ZipFile(target, "x", compression=zipfile.ZIP_DEFLATED, compresslevel=3) as bundle:
        bundle.write(inventory, "materials-01.json")
        for file in included:
            path = ROOT / file["path"]
            assert path.suffix not in (".py", ".mjs", ".js")
            assert path.stat().st_size == file["bytes"]
            assert hashlib.sha256(path.read_bytes()).hexdigest() == file["sha256"]
            bundle.write(path, str(path.relative_to(HERE)))
        bundle.writestr("readme.txt",
                        "Three-era material review candidate; likeness NOT ACCEPTED.\n"
                        "Use the -packed.blend natives. Runtime models are the .glb files.\n"
                        "All map sources and matched review sheets are included.\n"
                        "The inventory also indexes raw capture evidence retained separately in the workspace.\n"
                        "Tracked authoring scripts and governance records remain in the repository, not this assets-only ZIP.\n"
                        "No publication is authorized. Retain the bytes; hashes are not backups.\n")
    with zipfile.ZipFile(target) as bundle:
        assert bundle.testzip() is None
    result = {
        "status": "Assets-only transfer bundle; no new backup or transfer is claimed by creating it",
        "path": str(target.relative_to(ROOT)), "bytes": target.stat().st_size,
        "sha256": hashlib.sha256(target.read_bytes()).hexdigest(),
        "sourceSha256": hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
        "inventorySha256": hashlib.sha256(inventory.read_bytes()).hexdigest(),
        "includedPinnedFiles": len(included),
        "excludes": ["Authoring code", "Raw capture frames/masks indexed in the inventory", "Private material"],
    }
    with receipt_path.open("x") as f:
        f.write(json.dumps(result, indent=2)+"\n")
    print(json.dumps(result, indent=2), flush=True)


if __name__ == "__main__":
    main()
