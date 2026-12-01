"""Split the retained assets-only archive below the Library upload size limit."""
import hashlib
import json
import shutil
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE / "outputs"
LIMIT = 104857600


def main():
    source = OUT / "three-era-material-assets.zip"
    names = ("three-era-models.zip", "three-era-maps-and-review.zip")
    paths = [OUT / name for name in names]
    contract = HERE / "asset-transfer.json"
    if contract.exists() or any(path.exists() for path in paths):
        raise FileExistsError("Preserve the transfer parts")
    with zipfile.ZipFile(source) as original:
        for part, target in enumerate(paths):
            with zipfile.ZipFile(target, "x", compression=zipfile.ZIP_DEFLATED, compresslevel=3) as output:
                for item in original.infolist():
                    if item.filename == "readme.txt":
                        continue
                    model = item.filename.endswith((".glb", ".blend"))
                    if item.filename != "materials-01.json" and model != (part == 0):
                        continue
                    with original.open(item) as incoming, output.open(item.filename, "w") as outgoing:
                        shutil.copyfileobj(incoming, outgoing, length=1024*1024)
                output.writestr("readme.txt",
                                "Two companion parts: three-era-models.zip and three-era-maps-and-review.zip.\n"
                                "Models part: three GLBs and three portable -packed.blend natives (textures embedded).\n"
                                "Maps/review part: standalone maps, matched sheets, report and receipts.\n"
                                "Both parts include the material inventory. Raw capture frames/masks remain in the workspace.\n"
                                "Authoring code stays tracked in the repository. Whole-bird likeness NOT ACCEPTED.\n")
            assert target.stat().st_size < LIMIT, "Transfer part still exceeds the observed upload limit"
            with zipfile.ZipFile(target) as bundle:
                assert bundle.testzip() is None
    result = {
        "schemaVersion": 1, "status": "Assets-only transfer parts; download both to retain the complete bundled selection",
        "sourceArchiveSha256": hashlib.sha256(source.read_bytes()).hexdigest(),
        "inventorySha256": hashlib.sha256((HERE / "materials-01.json").read_bytes()).hexdigest(),
        "producerSha256": hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
        "parts": [{"path": str(p.relative_to(HERE.parents[2])), "bytes": p.stat().st_size,
                   "sha256": hashlib.sha256(p.read_bytes()).hexdigest()} for p in paths],
        "limits": ["Raw capture frames/masks remain local and indexed, not bundled",
                   "Registering an asset is not a claim of a separately verified backup",
                   "Authoring code is tracked separately, not in these creative-asset archives"]
    }
    with contract.open("x") as f:
        f.write(json.dumps(result, indent=2)+"\n")
    print(json.dumps(result, indent=2), flush=True)


if __name__ == "__main__":
    main()
