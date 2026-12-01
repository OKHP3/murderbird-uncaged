"""Portable editable copies of the retained material natives; no overwrite.

Blender may leave newly loaded images lazy (has_data=False). Pack every
referenced image, not only those with an already-decoded pixel buffer.
The original derivatives and their runtime GLBs remain immutable.
"""
import hashlib
import importlib.util
import json
from pathlib import Path

import bpy

HERE = Path(__file__).resolve().parent
OUT = HERE / "outputs"
ROOT = HERE.parents[2]
sha = lambda p: hashlib.sha256(Path(p).read_bytes()).hexdigest()


def main():
    target = OUT / "packed-natives.json"
    if target.exists() or any((OUT / f"surfaces-01-{era}-packed.blend").exists()
                              for era in ("maker", "mechanic", "builder")):
        raise FileExistsError("Preserve packed native copies")
    spec = importlib.util.spec_from_file_location("packing_geometry", HERE / "apply-surfaces.py")
    apply = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(apply)
    maps = json.loads((OUT / "maps-01/maps-receipt.json").read_text())
    pins = {str((ROOT / f["path"]).resolve()): f["sha256"] for f in maps["files"]}
    records = []
    for era in ("maker", "mechanic", "builder"):
        path = OUT / f"surfaces-01-{era}.blend"
        receipt = json.loads(path.with_suffix(".json").read_text())
        file = next(f for f in receipt["files"] if f["path"].endswith(".blend"))
        assert path.stat().st_size == file["bytes"] and sha(path) == file["sha256"]
        bpy.ops.wm.open_mainfile(filepath=str(path), load_ui=False, use_scripts=False)
        geometry = apply.fingerprint(bpy.context.scene)
        images = set()
        for mat in bpy.data.materials:
            if mat.get("era") != era:
                continue
            for node in mat.node_tree.nodes:
                if node.type == "TEX_IMAGE":
                    images.add(node.image)
        assert len(images) == 24
        packed = []
        for image in images:
            source = Path(bpy.path.abspath(image.filepath)).resolve()
            assert str(source) in pins and sha(source) == pins[str(source)], source
            image.pack()  # also loads lazy image bytes from the verified file
            assert image.packed_file is not None, image.name
            assert hashlib.sha256(image.packed_file.data).hexdigest() == pins[str(source)]
            packed.append({"path": str(source.relative_to(ROOT)), "sha256": pins[str(source)]})
        assert apply.fingerprint(bpy.context.scene) == geometry
        output = OUT / f"surfaces-01-{era}-packed.blend"
        bpy.context.preferences.filepaths.save_version = 0
        bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
        records.append({"era": era, "input": file,
                        "output": {"path": str(output.relative_to(ROOT)),
                                   "bytes": output.stat().st_size, "sha256": sha(output)},
                        "packedImages": sorted(packed, key=lambda p: p["path"]),
                        "geometryExact": True})
    result = {"status": "PASS portable native copies; original outputs and GLBs unchanged",
              "sourceSha256": sha(Path(__file__)), "eras": records,
              "note": "Pack all referenced maps even when Blender has_data is false",
              "mapsReceiptSha256": sha(OUT / "maps-01/maps-receipt.json")}
    with target.open("x") as f:
        f.write(json.dumps(result, indent=2)+"\n")
    print("PACKED_NATIVES_RECEIPT_WRITTEN", target, flush=True)


if __name__ == "__main__":
    main()
