"""Technical shield-clearance correction; retain the first full 08c unchanged."""
import ast
import hashlib
import json
import math
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[3]
OUT = Path(__file__).resolve().parent / "outputs"
PARENT = OUT / "primary-08c.blend"
r = json.loads((OUT / "primary-08c-build.json").read_text())
sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
assert Path(bpy.data.filepath).resolve() == PARENT and sha(PARENT) == r["files"][0]["sha256"]
assert not any((OUT / ("primary-08c-clear"+s)).exists() for s in (".blend", ".glb"))
scene = bpy.context.scene
scale = r["similarity"]["scale"]
translation = np.array(r["similarity"]["translationNativeXYZ"])
fit = lambda p: tuple(scale*np.array(p)+translation)
unfit = lambda p: (np.array(p)-translation)/scale


def coords_hash(ob):
    data = np.empty(len(ob.data.vertices)*3, dtype=np.float32)
    ob.data.vertices.foreach_get("co", data)
    return hashlib.sha256(data.tobytes()).hexdigest()


unchanged = {o.name: coords_hash(o) for o in scene.objects if o.type == "MESH"
             and not str(o.get("v2_region", "")).startswith("wing.")}
az, el = math.radians(-65), math.radians(7)
right = np.array([math.cos(az), math.sin(az), 0.])
toward = np.array([math.sin(az), -math.cos(az), 0.])
up = -toward*math.sin(el)+np.array([0., 0., math.cos(el)])
back = toward*math.cos(el)+np.array([0., 0., math.sin(el)])
camera = np.array([0., -.07, .99])+back*4.8
k = 360/math.tan(math.radians(15))
outline = []
plane_x = fit((-.48, 0, 0))[0]
for x, y in r["wingOutlinePixels"]:
    direction = -back+(x-300)/k*right-(y-360)/k*up
    world = camera+direction*((plane_x-camera[0])/direction[0])
    outline.append(unfit(world)[1:])
points = []
for a, b in zip(outline, outline[1:]+outline[:1]):
    points.extend([a+(b-a)*t/4 for t in range(4)])
center = np.mean(points, axis=0)
for label, sign in (("left", -1), ("right", 1)):
    ob = next(o for o in scene.objects if o.get("v2_region") == "wing."+label)
    coords = []
    for fraction, dome in ((.025,.085),(.42,.078),(.80,.045),(1.,0),(.80,-.018),(.42,-.025),(.025,-.025)):
        coords.extend([fit((sign*(.48+dome), *(center+(yz-center)*fraction))) for yz in points])
    assert len(coords) == len(ob.data.vertices)
    for v, p in zip(ob.data.vertices, coords):
        v.co = p
    bm = bmesh.new();bm.from_mesh(ob.data)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(ob.data);bm.free();ob.data.update()
    ob["v2_clearance"] = "Domed shield outside torso; same projected near-side rim controls"
HELPER = OUT.parent / "build-primary-08.py"
assert sha(HELPER) == "25689d97d1a81f6ab9353813787de34fce4089faf6296c7fb36cac7e9df5a0d1"
clay = next(o for o in scene.objects if o.get("v2_region") == "wing.left").data.materials[0]
defs = [n for n in ast.parse(HELPER.read_text()).body if isinstance(n, ast.FunctionDef) and n.name == "cylinder"]
exec(compile(ast.Module(body=defs, type_ignores=[]), str(HELPER), "exec"), globals())
# Small root bridges connect the separated armor to the shoulder. Static
# volume only, no hinge, actuation or fitment claim.
for label, sign in (("left", -1), ("right", 1)):
    bridge = cylinder("V2 primary | "+label+" shield root bridge",
                      fit((sign*.35,.20,1.30)), fit((sign*.50,.20,1.30)),
                      .10*scale, label, "shield-root")
    bridge["v2_region"] = "wing."+label
assert all(coords_hash(bpy.data.objects[name]) == pin for name, pin in unchanged.items())
objects = [o for o in scene.objects if o.type == "MESH"]
scene["v2_stage"] = "08c shield clearance correction; owner gate NOT CLEARED"
bpy.context.view_layer.update()
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(OUT / "primary-08c-clear.blend"), compress=True)
bpy.ops.object.select_all(action="DESELECT")
for ob in objects:
    ob.select_set(True)
bpy.context.view_layer.objects.active = objects[0]
bpy.ops.export_scene.gltf(
    filepath=str(OUT / "primary-08c-clear.glb"), export_format="GLB", use_selection=True,
    export_animations=False, export_cameras=False, export_lights=False,
    export_extras=True, export_apply=True,
    export_copyright="MurderBird © OverKill Hill P³. All rights reserved.")
files = [{"path": str((OUT / ("primary-08c-clear"+s)).relative_to(ROOT)),
          "bytes": (OUT / ("primary-08c-clear"+s)).stat().st_size,
          "sha256": sha(OUT / ("primary-08c-clear"+s))} for s in (".blend", ".glb")]
candidate = {"schemaVersion": 1, "id": "forms-primary-08c-clear",
             "label": "08c shield-clearance correction — owner silhouette gate NOT CLEARED",
             "era": "builder", **files[1], "source": "v2/model/blockout/build-primary-08c-clear.py",
             "transform": "identity", "pose": "Same applied alignment and original ground; shield clearance only"}
(OUT.parent / "primary-08c-clear.json").write_text(json.dumps(candidate, indent=2)+"\n")
receipt = {"status": "UNREVIEWED / silhouette gate NOT CLEARED", "files": files,
           "sourceSha256": sha(Path(__file__)), "donorSha256": r["donorSha256"],
           "parentInput": {"path": str(PARENT.relative_to(ROOT)), "sha256": r["files"][0]["sha256"]},
           "helperInput": {"path": str(HELPER.relative_to(ROOT)), "sha256": sha(HELPER)},
           "similarity": r["similarity"], "metrics": r["metrics"], "meshCount": len(objects),
           "unchangedNonWingMeshes": unchanged, "wingRimPlaneBeforeSimilarity": .48,
           "wingRootBridge": "Static shoulder volume only",
           "preserved": ["Every non-wing mesh exact, including head, neck, body, legs and feet",
                         "Original fit transform, ground plane, trace, camera and all prior artifacts"],
           "limitations": ["Shield stand-off and mounting are look-first geometry, not engineering",
                           "Original full pass retained separately; no layers or finish",
                           "Do not infer artistic acceptance from overlap or integrity checks"]}
(OUT / "primary-08c-clear-build.json").write_text(json.dumps(receipt, indent=2)+"\n")
print("CLEARANCE_RECEIPT_WRITTEN", OUT / "primary-08c-clear-build.json", flush=True)
