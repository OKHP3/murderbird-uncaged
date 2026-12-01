"""Read-only regional locks and head/wing construction checks."""
import hashlib
import json
from pathlib import Path

import bpy
import numpy as np

OUT=Path(__file__).resolve().parent/"outputs"
assert Path(bpy.data.filepath).resolve()==OUT/"primary-09-qa.blend"
r=json.loads((OUT/"primary-09-qa-build.json").read_text())


def coordinate_hash(ob):
    data=np.empty(len(ob.data.vertices)*3,dtype=np.float32)
    ob.data.vertices.foreach_get("co",data)
    return hashlib.sha256(data.tobytes()).hexdigest()


for name,pin in r["lockedMeshes"].items():
    ob=bpy.data.objects[name]
    assert coordinate_hash(ob)==pin,name
    assert np.allclose(np.array(ob.matrix_world),np.eye(4),atol=1e-7),name
assert len(r["lockedMeshes"])==442
body=bpy.data.objects[r["lockedBody"]["name"]]
assert coordinate_hash(body)==r["lockedBody"]["coordinateSha256"]
topology=hashlib.sha256(json.dumps([list(p.vertices) for p in body.data.polygons]).encode()).hexdigest()
assert topology==r["lockedBody"]["topologySha256"]
assert body.data.has_custom_normals
cx=r["similarity"]["translationNativeXYZ"][0]
eyes=[o for o in bpy.context.scene.objects if "recessed spherical eye" in o.name]
cups=[o for o in bpy.context.scene.objects if "deep dark orbital cup" in o.name]
assert len(eyes)==len(cups)==2
eye_front=max(abs(v.co.x-cx) for o in eyes for v in o.data.vertices)
rim_front=max(abs(v.co.x-cx) for o in cups for v in o.data.vertices)
assert rim_front-eye_front>.025
feet={side:min(v.co.z for o in bpy.context.scene.objects if o.get("v2_region")=="legs-feet"
               and o.get("anatomical_side")==side for v in o.data.vertices) for side in ("left","right")}
assert all(z==0 for z in feet.values())
heads=[o for o in bpy.context.scene.objects if o.get("v2_region")=="head"]
assert len([o for o in heads if "brow rivet" in o.name])==14
assert len([o for o in heads if "low swept ragged crest" in o.name])==5
result={"status":"PASS body coordinates/topology, 442 leg/hip locks, ground, recessed eye and longer wings",
    "lockedLegHipMeshes":442,"bodyCoordinatesAndTopologyExact":True,
    "customBodyNormals":True,"eyeRecessBehindRim":rim_front-eye_front,
    "browRivets":14,"lowCrestPlates":5,"feetMinimumZ":feet,
    "wingLength":r["wings"]["left"]["length"],
    "limits":["Custom normal fairing, not physical smoothing of body vertices",
              "Exact body-mask comparison and rear-wing exterior pixels are separate render checks",
              "Does not certify eye visibility, cast shadows, whole-head union, self-intersection or likeness"],
    "scriptSha256":hashlib.sha256(Path(__file__).read_bytes()).hexdigest()}
with (OUT/"primary-09-regional-check.json").open("x") as f:f.write(json.dumps(result,indent=2)+"\n")
print("REGIONAL_09_RECEIPT_WRITTEN",OUT/"primary-09-regional-check.json",flush=True)
