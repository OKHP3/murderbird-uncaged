"""Apply all three eras ONLY to the exact retained native and GLB.

blender -b --disable-autoexec --python-exit-code 1 \
  --python v2/model/materials/apply-surfaces.py

Fails before opening/saving a model when frozen inputs or any map pin is absent.
Adds material slots and UV attributes, never vertices, modifiers or displacement.
"""
import hashlib
import importlib.util
import json
from pathlib import Path

import bpy
import numpy as np

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
OUT = HERE / "outputs"
INPUTS = {
    "v2/model/secondary/outputs/secondary-01.blend":
        "a901a711d3468b38618e08c9aad13b3d058ea0939590d8d85715f19ee1d46286",
    "v2/model/secondary/outputs/secondary-01.glb":
        "e392604eb7bee757be04ffa2617e447fdadba1d4466bd6d7c0efe9dbd947d8f9",
    "v2/model/secondary/outputs/secondary-01-build.json":
        "439fbdbd7b52daa41112405abc676160f897d27327d9e89241c7541e6bedd5c9",
    "v2/reference/look-bible.md":
        "2dc7110802c334b9d7104f20b2c211ceee560bb1c2829899407ddb47558b1832",
    "v2/compare/contract.json":
        "6e236ba98728c4fc1c433c67c8455000863f7d222db7eac5dc3c2f3134e54aae",
}


def sha(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def preflight():
    for path, pin in INPUTS.items():
        absolute = ROOT / path
        if not absolute.is_file():
            raise FileNotFoundError(f"Required frozen input is absent: {path}")
        if sha(absolute) != pin:
            raise ValueError(f"Frozen input identity mismatch: {path}")
    receipt_path = ROOT / "v2/model/secondary/outputs/secondary-01-build.json"
    receipt = json.loads(receipt_path.read_text())
    for file in receipt["files"]:
        if file["path"] not in INPUTS or file["sha256"] != INPUTS[file["path"]]:
            raise ValueError("Producer receipt does not match frozen model contract")
    if {f["path"] for f in receipt["files"]} != {
        p for p in INPUTS if p.endswith((".blend", ".glb"))
    }:
        raise ValueError("Producer receipt must pin both native and GLB")
    for name in ("sourceSha256", "baseMeshes", "bodyName", "wings", "breast"):
        if name not in receipt:
            raise ValueError(f"Incomplete producer receipt: {name}")
    if sha(ROOT / "v2/model/secondary/build-secondary-01.py") != receipt["sourceSha256"]:
        raise ValueError("Producer source pin mismatch")
    maps = json.loads((OUT / "maps-01/maps-receipt.json").read_text())
    if maps["specSha256"] != sha(HERE / "surface-spec.json"):
        raise ValueError("Stale material specification")
    if maps["sourceSha256"] != sha(HERE / "maps.py"):
        raise ValueError("Stale map generator")
    if len(maps["files"]) != 168:
        raise ValueError("Incomplete map set")
    for file in maps["files"]:
        absolute = (ROOT / file["path"]).resolve()
        if not absolute.is_relative_to((OUT / "maps-01").resolve()):
            raise ValueError("Map path escaped the owned output directory")
        if sha(absolute) != file["sha256"] or absolute.stat().st_size != file["bytes"]:
            raise ValueError(f"Map identity mismatch: {file['path']}")
    if any((OUT / f"surfaces-01-{era}{suffix}").exists()
           for era in ("maker", "mechanic", "builder") for suffix in (".blend", ".glb", ".json")):
        raise FileExistsError("Frozen era output exists; do not overwrite it")
    return receipt_path


def fingerprint(scene):
    """Exact coordinates, topology, transforms and normals, excluding UV/material."""
    result = {}
    for ob in scene.objects:
        if ob.type != "MESH":
            continue
        mesh = ob.data
        mesh.calc_loop_triangles()
        vertices = np.empty(len(mesh.vertices)*3, dtype=np.float32)
        mesh.vertices.foreach_get("co", vertices)
        payload = {
            "vertices": hashlib.sha256(vertices.tobytes()).hexdigest(),
            "faces": [list(p.vertices) for p in mesh.polygons],
            "triangles": [list(t.vertices) for t in mesh.loop_triangles],
            "smooth": [p.use_smooth for p in mesh.polygons],
            "matrix": [list(row) for row in ob.matrix_world],
            "modifiers": [(m.name, m.type, m.show_viewport, m.show_render) for m in ob.modifiers],
        }
        result[ob.name] = hashlib.sha256(json.dumps(payload, sort_keys=True).encode()).hexdigest()
    return result


def region_for(ob, polygon, era):
    if ob.get("repair_seam_id"):
        if ob.get("anatomical_side") != "left":
            raise ValueError("Repair must remain anatomical left only")
        return "wings" if era == "maker" else "repair"
    tag = ob.get("v2_region")
    if tag == "head":
        if "recessed spherical eye" in ob.name:
            return "optic"
        if era == "builder" and ("orbital" in ob.name or "socket" in ob.name):
            return "upgrade"
        return "head"
    if str(tag).startswith("wing."):
        return "wings"
    if tag == "neck":
        return "neck"
    if tag not in ("breast", "legs-feet"):
        raise ValueError(f"Unclassified mesh must be inspected rather than silently painted: {ob.name} ({tag})")
    # The inherited body is one continuous mesh. Classification changes only
    # face material indices, never the body/neck connection or any coordinate.
    center_z = sum(ob.data.vertices[i].co.z for i in polygon.vertices) / len(polygon.vertices)
    if tag == "breast":
        return "neck" if center_z > 1.50 else "breast"
    if tag == "legs-feet":
        return "feet" if center_z <= .22 else "legs"


def uv_map(ob, tile_metres):
    mesh = ob.data
    uv = mesh.uv_layers.get("history-planar") or mesh.uv_layers.new(name="history-planar")
    mesh.uv_layers.active = uv
    for p in mesh.polygons:
        axis = max(range(3), key=lambda i: abs(p.normal[i]))
        # Consistent right-handed local projection on each dominant face.
        axes = ((1, 2), (2, 0), (0, 1))[axis]
        sign = 1 if p.normal[axis] >= 0 else -1
        for loop_index in p.loop_indices:
            co = mesh.vertices[mesh.loops[loop_index].vertex_index].co
            uv.data[loop_index].uv = (co[axes[0]]*sign/tile_metres, co[axes[1]]/tile_metres)


def main():
    producer = preflight()  # no model open/write before identities pass
    module_spec = importlib.util.spec_from_file_location("surface_shaders", HERE / "shaders.py")
    shader = importlib.util.module_from_spec(module_spec)
    module_spec.loader.exec_module(shader)
    config = json.loads((HERE / "surface-spec.json").read_text())
    native = ROOT / "v2/model/secondary/outputs/secondary-01.blend"
    for era in config["eras"]:
        bpy.ops.wm.open_mainfile(filepath=str(native), load_ui=False, use_scripts=False)
        scene = bpy.context.scene
        before = fingerprint(scene)
        materials = {region: shader.make_material(era, region, OUT / "maps-01")
                     for region in (*config["regions"], "optic")}
        usage = {}
        for ob in scene.objects:
            if ob.type != "MESH":
                continue
            if ob.modifiers:
                raise ValueError("Unreviewed modifiers could change exported geometry")
            ob.data = ob.data.copy()  # material assignments cannot affect another object
            uv_map(ob, config["tileMetres"])
            ob.data.materials.clear()
            for mat in materials.values():
                ob.data.materials.append(mat)
            regions = list(materials)
            for polygon in ob.data.polygons:
                region = region_for(ob, polygon, era)
                polygon.material_index = regions.index(region)
                usage[region] = usage.get(region, 0) + 1
        for required in ("head", "neck", "breast", "wings", "legs", "feet", "optic"):
            if not usage.get(required):
                raise ValueError(f"No faces assigned to required surface: {required}")
        if before != fingerprint(scene):
            raise ValueError("Material assignment changed frozen geometry or transforms")
        for image in bpy.data.images:
            if image.source == "FILE" and image.has_data:
                image.pack()
        scene["surface_status"] = "Unreviewed era derivative; geometry and cameras unchanged"
        bpy.context.preferences.filepaths.save_version = 0
        base = OUT / f"surfaces-01-{era}"
        bpy.ops.wm.save_as_mainfile(filepath=str(base.with_suffix(".blend")), compress=True)
        bpy.ops.object.select_all(action="DESELECT")
        objects = [o for o in scene.objects if o.type == "MESH"]
        for ob in objects:
            ob.select_set(True)
        bpy.context.view_layer.objects.active = objects[0]
        bpy.ops.export_scene.gltf(
            filepath=str(base.with_suffix(".glb")), export_format="GLB", use_selection=True,
            export_normals=True, export_animations=False, export_cameras=False,
            export_lights=False, export_extras=True, export_apply=False,
            export_copyright="MurderBird © OverKill Hill P³. All rights reserved.")
        files = [{"path": str(base.with_suffix(s).relative_to(ROOT)), "sha256": sha(base.with_suffix(s)),
                  "bytes": base.with_suffix(s).stat().st_size} for s in (".blend", ".glb")]
        receipt = {"status": "Native geometry exact; exported triangle equivalence and visual review still REQUIRED",
                   "era": era, "inputs": INPUTS, "producerReceiptSha256": sha(producer),
                   "sourceSha256": sha(__file__), "shaderSha256": sha(HERE / "shaders.py"),
                   "mapsReceiptSha256": sha(OUT / "maps-01/maps-receipt.json"),
                   "geometryBefore": before, "geometryAfter": fingerprint(scene),
                   "faceUsage": usage, "files": files,
                   "limits": ["Face classification thresholds are proposed, not reference measurements",
                              "UV attributes/material slots added; no coordinates/topology/transforms changed",
                              "No whole-bird appearance gain until fixed-camera comparison is captured"]}
        base.with_suffix(".json").write_text(json.dumps(receipt, indent=2)+"\n")
        print(f"ERA_RECEIPT_WRITTEN {era}", flush=True)


if __name__ == "__main__":
    main()
