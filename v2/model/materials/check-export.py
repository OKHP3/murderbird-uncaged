"""Verify the installed glTF exporter retains the PBR maps on test fixtures.

This is not export or validation of the missing character.
"""
import importlib.util
import json
import struct
from pathlib import Path

import bpy

HERE = Path(__file__).resolve().parent
OUT = HERE / "outputs"


def main():
    path = OUT / "export-test-fixtures.glb"
    receipt_path = OUT / "export-check.json"
    if path.exists() or receipt_path.exists():
        raise FileExistsError("Do not overwrite frozen export test")
    spec = importlib.util.spec_from_file_location("shader_export_test", HERE / "shaders.py")
    shaders = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(shaders)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for row, era in enumerate(("maker", "mechanic", "builder")):
        for column, region in enumerate(("head", "optic")):
            bpy.ops.mesh.primitive_uv_sphere_add(
                segments=16, ring_count=8, radius=.1, location=(column*.3, row*.3, 0))
            ob = bpy.context.object
            ob.name = f"EXPORT TEST FIXTURE ONLY {era} {region}"
            ob.data.materials.append(shaders.make_material(era, region, OUT / "maps-01"))
    bpy.ops.export_scene.gltf(
        filepath=str(path), export_format="GLB", export_cameras=False,
        export_lights=False, export_animations=False, export_extras=True)
    raw = path.read_bytes()
    assert raw[:4] == b"glTF"
    length = struct.unpack_from("<I", raw, 12)[0]
    doc = json.loads(raw[20:20+length])
    materials = {m["name"]: m for m in doc["materials"]}
    for era in ("maker", "mechanic", "builder"):
        mat = materials[f"history.{era}.head"]
        for key in ("baseColorTexture", "metallicRoughnessTexture"):
            assert key in mat["pbrMetallicRoughness"], (era, key)
        for key in ("normalTexture", "occlusionTexture"):
            assert key in mat, (era, key)
        mr = mat["pbrMetallicRoughness"]["metallicRoughnessTexture"]["index"]
        assert mr == mat["occlusionTexture"]["index"], "ORM must share one packed texture"
        optic = materials[f"history.{era}.optic"]
        factor = optic.get("emissiveFactor", [0, 0, 0])
        if era == "builder":
            assert 0 < max(factor) < .5 and factor[0] > factor[1] > factor[2]
        else:
            assert max(factor) == 0
    assert len(materials) == 6
    for image in doc["images"]:
        assert "bufferView" in image and "uri" not in image
    # Hash helper imported locally after shader-only glTF export.
    import hashlib
    sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
    receipt = {
        "status": "PASS stock glTF exporter on laboratory fixtures ONLY",
        "checks": ["3 eras retain base color, tangent normal and shared ORM",
                   "Maker/Mechanic optics are nonemissive; Advanced optic is restrained orange",
                   "All textures embedded; no external runtime texture request"],
        "fixture": {"path": str(path.relative_to(HERE.parents[2])),
                    "bytes": path.stat().st_size, "sha256": sha(path)},
        "sourceSha256": sha(Path(__file__)), "shaderSha256": sha(HERE / "shaders.py"),
        "limits": ["No character geometry or frozen-model triangle identity tested"],
    }
    with receipt_path.open("x") as f:
        f.write(json.dumps(receipt, indent=2)+"\n")
    print("EXPORT_CHECK_RECEIPT_WRITTEN", receipt_path, flush=True)


if __name__ == "__main__":
    main()
