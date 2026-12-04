"""Owner-authorized similarity alignment ONLY, before checkpoint-08c edits."""
import hashlib
import json
import math
from pathlib import Path

import bpy
import numpy as np

ROOT = Path(__file__).resolve().parents[3]
OUT = Path(__file__).resolve().parent / "outputs"
PARENT = OUT / "primary-08.blend"
PIN = "e5226eb3470a63095f864b9283a678f693d80b84f98d726b06b30c15bdeda2ff"
CONTRACT = ROOT / "v2/compare/contract.json"
SPEC = ROOT / "v2/model/blockout/silhouette-08-reference.json"
sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
assert Path(bpy.data.filepath).resolve() == PARENT and sha(PARENT) == PIN
assert sha(CONTRACT) == "6e236ba98728c4fc1c433c67c8455000863f7d222db7eac5dc3c2f3134e54aae"
assert not any((OUT / ("primary-08c-fit"+s)).exists() for s in (".blend", ".glb"))
contract, spec = json.loads(CONTRACT.read_text()), json.loads(SPEC.read_text())
assert sha(ROOT / spec["source"]) == spec["sourceSha256"]
view = contract["heroes"]["canon"]
az, el = map(math.radians, (view["azimuth"], view["elevation"]))
# Fixed native-Z-up camera bases. No camera or reference edits.
right = np.array([math.cos(az), math.sin(az), 0.])
toward = np.array([math.sin(az), -math.cos(az), 0.])
up = -toward*math.sin(el)+np.array([0., 0., math.cos(el)])
back = toward*math.cos(el)+np.array([0., 0., math.sin(el)])
target = np.array([view["target"][0], -view["target"][2], view["target"][1]])
camera = target+back*view["distance"]
k = 360/math.tan(math.radians(contract["projection"]["fov"]/2))
objects = [o for o in bpy.context.scene.objects if o.type == "MESH"]
for ob in objects:
    assert all(abs(ob.matrix_world[i][j]-(1 if i == j else 0)) < 1e-6
               for i in range(4) for j in range(4)), ob.name
coords = {}
for ob in objects:
    data = np.empty(len(ob.data.vertices)*3, dtype=np.float64)
    ob.data.vertices.foreach_get("co", data)
    coords[ob.name] = data.reshape(-1, 3)
head = np.concatenate([coords[o.name] for o in objects if o.get("v2_region") == "head"])
legs = np.concatenate([coords[o.name] for o in objects if o.get("v2_region") == "legs-feet"])
ground = float(legs[:, 2].min())
head[:, 2] -= ground
legs[:, 2] -= ground
polygon = np.array(spec["polygon"])
top_index = int(polygon[:, 1].argmin())
goals = np.array([polygon[top_index, 1]+.5, polygon[:, 1].max()-.5,
                  polygon[top_index, 0]+.5])


def transformed(points, params):
    scale, depth, lateral = params
    return scale*points+toward*depth+right*lateral


def project(points):
    q = points-camera
    d = -(q@back)
    assert d.min() > .1
    return np.column_stack((300+k*(q@right)/d, 360-k*(q@up)/d))


def endpoints(params):
    h, f = project(transformed(head, params)), project(transformed(legs, params))
    i = int(h[:, 1].argmin())
    return np.array([h[i, 1], f[:, 1].max(), h[i, 0]])


params = np.array([1., 0., 0.])
for iteration in range(20):
    residual = endpoints(params)-goals
    if abs(residual).max() < 1e-7:
        break
    jac = np.column_stack([(endpoints(params+np.eye(3)[j]*1e-5)-endpoints(params))/1e-5
                           for j in range(3)])
    params -= np.linalg.solve(jac, residual)
assert abs(endpoints(params)-goals).max() < .01, (params, endpoints(params), goals)
scale, depth, lateral = map(float, params)
assert .75 < scale < 1.5 and abs(depth) < 1.5 and abs(lateral) < .5, params
translation = toward*depth+right*lateral
translation[2] -= scale*ground
for ob in objects:
    for v in ob.data.vertices:
        v.co = scale*np.array(v.co)+translation
    ob.data.update()
    ob["v2_stage"] = "08c alignment only; no local edits; NOT ACCEPTED"
bpy.context.scene["v2_stage"] = "08c owner-authorized global similarity ONLY"
bpy.context.view_layer.update()
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(OUT / "primary-08c-fit.blend"), compress=True)
bpy.ops.object.select_all(action="DESELECT")
for ob in objects:
    ob.select_set(True)
bpy.context.view_layer.objects.active = objects[0]
bpy.ops.export_scene.gltf(
    filepath=str(OUT / "primary-08c-fit.glb"), export_format="GLB", use_selection=True,
    export_animations=False, export_cameras=False, export_lights=False,
    export_extras=True, export_apply=True,
    export_copyright="MurderBird © OverKill Hill P³. All rights reserved.")
files = [{"path": str((OUT / ("primary-08c-fit"+s)).relative_to(ROOT)),
          "bytes": (OUT / ("primary-08c-fit"+s)).stat().st_size,
          "sha256": sha(OUT / ("primary-08c-fit"+s))} for s in (".blend", ".glb")]
candidate = {"schemaVersion": 1, "id": "forms-primary-08c-fit",
             "label": "08c alignment ONLY — owner-authorized similarity, NOT ACCEPTED",
             "era": "builder", **files[1], "source": "v2/model/blockout/build-primary-08c-fit.py",
             "transform": "identity", "pose": "Applied uniform geometry similarity; original ground Z=0"}
(OUT.parent / "primary-08c-fit.json").write_text(json.dumps(candidate, indent=2)+"\n")
receipt = {"status": "Alignment-only diagnostic, no local shape edits or acceptance",
           "files": files, "parentInput": {"path": str(PARENT.relative_to(ROOT)), "sha256": PIN},
           "donorSha256": json.loads((OUT / "primary-08-build.json").read_text())["donorSha256"],
           "sourceSha256": sha(Path(__file__)), "referenceSpecSha256": sha(SPEC),
           "cameraContractSha256": sha(CONTRACT), "meshCount": len(objects),
           "similarity": {"scale": scale, "translationNativeXYZ": translation.tolist(),
                          "sourceGroundZ": ground, "rotation": "none",
                          "meaning": "p_aligned = scale*p_original + translation"},
           "projectionTargets": goals.tolist(), "projectedEndpoints": endpoints(params).tolist(),
           "endpointOrder": ["head top y", "lowest toe y", "head top x"],
           "preserved": ["all topology", "every vertex follows one common similarity",
                         "no local shape/pose changes", "all material assignments",
                         "unchanged original reference trace and fixed cameras"],
           "registration": "Explicitly authorized by owner for 08c, unlike prior unfitted diagnostics"}
(OUT / "primary-08c-fit-build.json").write_text(json.dumps(receipt, indent=2)+"\n")
print("ALIGNMENT_RECEIPT_WRITTEN", json.dumps(receipt["similarity"]), flush=True)
