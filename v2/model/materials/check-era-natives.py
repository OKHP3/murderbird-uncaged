"""Reopen every editable native and verify geometry, cameras and packed maps."""
import hashlib
import importlib.util
import json
from pathlib import Path

import bpy

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
OUT = HERE / "outputs"


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def camera_state(scene):
    return {
        "active": scene.camera.name if scene.camera else None,
        "cameras": {
            ob.name: {"matrix": [list(row) for row in ob.matrix_world], "type": ob.data.type,
                      "lens": ob.data.lens, "orthoScale": ob.data.ortho_scale,
                      "shift": [ob.data.shift_x, ob.data.shift_y],
                      "clip": [ob.data.clip_start, ob.data.clip_end]}
            for ob in scene.objects if ob.type == "CAMERA"
        }
    }


def main():
    target = OUT / "native-check.json"
    if target.exists():
        raise FileExistsError("Preserve native reopen evidence")
    spec = importlib.util.spec_from_file_location("apply_for_native_check", HERE / "apply-surfaces.py")
    apply = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(apply)
    refreeze = json.loads((HERE / "input-refreeze.json").read_text())
    for f in refreeze["files"]:
        p = ROOT / f["path"]
        assert p.stat().st_size == f["bytes"] and sha(p) == f["sha256"]
    baseline = ROOT / refreeze["files"][0]["path"]
    bpy.ops.wm.open_mainfile(filepath=str(baseline), load_ui=False, use_scripts=False)
    geometry = apply.fingerprint(bpy.context.scene)
    cameras = camera_state(bpy.context.scene)
    records = []
    for era in ("maker", "mechanic", "builder"):
        path = OUT / f"surfaces-01-{era}-packed.blend"
        bpy.ops.wm.open_mainfile(filepath=str(path), load_ui=False, use_scripts=False)
        scene = bpy.context.scene
        assert apply.fingerprint(scene) == geometry
        assert camera_state(scene) == cameras
        assigned = {}
        for ob in scene.objects:
            if ob.type != "MESH":
                continue
            assert ob.data.uv_layers.active.name == "history-planar"
            for face in ob.data.polygons:
                mat = ob.data.materials[face.material_index]
                assert mat["era"] == era
                region = mat["surface_region"]
                assigned[region] = assigned.get(region, 0) + 1
                assert region == apply.region_for(ob, face, era)
        for required in ("head", "neck", "breast", "wings", "legs", "feet", "optic"):
            assert assigned[required] > 0
        current = [m for m in bpy.data.materials if m.get("era") == era]
        packed = set()
        for mat in current:
            for node in mat.node_tree.nodes:
                if node.type == "TEX_IMAGE":
                    assert node.image.packed_file is not None
                    packed.add(node.image.name)
        assert len(packed) == 24  # 8 lab regions × albedo/normal/ORM; all editable
        records.append({"era": era, "path": str(path.relative_to(ROOT)),
                        "bytes": path.stat().st_size, "sha256": sha(path),
                        "meshNodes": len(geometry), "geometryExact": True,
                        "cameraDataAndTransformsExact": True, "packedImages": len(packed),
                        "faceUsage": assigned})
    result = {
        "status": "PASS native reopen, frozen coordinates/topology/transforms/cameras, regional bindings and packed maps",
        "baseline": refreeze["files"][0], "eras": records,
        "sourceSha256": sha(Path(__file__)), "applicationSha256": sha(HERE / "apply-surfaces.py"),
        "limits": ["Material boundary aesthetics remain a visual judgment",
                   "Native geometry identity does not accept the rebuilt silhouette or deferred defects"]
    }
    with target.open("x") as f:
        f.write(json.dumps(result, indent=2)+"\n")
    print("NATIVE_CHECK_RECEIPT_WRITTEN", target, flush=True)


if __name__ == "__main__":
    main()
