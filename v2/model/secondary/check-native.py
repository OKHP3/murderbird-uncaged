"""Read-only base identity, irregular courses and physical thickness/lift checks."""
import ast
import hashlib
import json
from pathlib import Path
import bpy
import numpy as np
from mathutils import Vector

HERE=Path(__file__).resolve().parent;OUT=HERE/"outputs";ROOT=HERE.parents[2]
r=json.loads((OUT/"secondary-01-build.json").read_text())
assert Path(bpy.data.filepath).resolve()==OUT/"secondary-01.blend"


def pin(o):
    a=np.empty(len(o.data.vertices)*3,dtype=np.float32);o.data.vertices.foreach_get("co",a)
    return hashlib.sha256(a.tobytes()).hexdigest()


for name,value in r["baseMeshes"].items():
    assert pin(bpy.data.objects[name])==value,name
    assert np.allclose(np.array(bpy.data.objects[name].matrix_world),np.eye(4),atol=1e-7),name
body=bpy.data.objects[r["bodyName"]];cx=r["similarity"]["translationNativeXYZ"][0]
helper=ROOT/"v2/model/blockout/trace-envelope-08e.py";namespace={"np":np}
defs=[n for n in ast.parse(helper.read_text()).body if isinstance(n,ast.FunctionDef) and n.name=="interpolate"]
exec(compile(ast.Module(body=defs,type_ignores=[]),str(helper),"exec"),namespace)
profile=json.loads((ROOT/"v2/model/blockout/outputs/primary-08e-build.json").read_text())["profile"]
breast=[o for o in bpy.context.scene.objects if o.get("v2_form_role")=="breast-shingle"]
wings=[o for o in bpy.context.scene.objects if o.get("v2_form_role")=="wing-feather"]
assert len(breast)==104 and len(wings)==46
thickness=[];lifts=[];overlap=[]
for o in breast+wings:
    p=np.array([tuple(v.co) for v in o.data.vertices]);n=len(p)//2
    distances=np.linalg.norm(p[:n]-p[n:],axis=1)
    assert np.max(np.abs(distances-o["plate_thickness"]))<2e-6,o.name
    thickness.extend(distances.tolist())
for o in breast:
    points=np.array([tuple(v.co) for v in o.data.vertices]);nu=11
    clearance=[]
    for point in (points[nu//2],points[11*nu-nu//2-1]):
        cy,rx,ry=namespace["interpolate"](profile,point[2])
        theta=np.arctan2(point[0]-cx,-(point[1]-cy))
        d=Vector((float(np.sin(theta)),float(-np.cos(theta)),0))
        c=Vector((cx,float(cy),float(point[2])))
        hit,p,n,index=body.ray_cast(c+d*3,-d,distance=6);assert hit
        clearance.append(float((Vector(point)-p).dot(d)))
    lifts.append(clearance[1]-clearance[0])
assert min(lifts)>.015
for row in range(len(r["breast"]["rows"])-1):
    above=[o for o in breast if o["course"]==row];below=[o for o in breast if o["course"]==row+1]
    overlap.append(float(np.mean([o["root_z"] for o in below])-
                         np.mean([o["root_z"]-o["plate_height"] for o in above])))
assert min(overlap)>.025
heights=[o["plate_height"] for o in breast]
assert np.std(heights)>.006 and len(set(row["count"] for row in r["breast"]["rows"]))>2
repair=[o for o in bpy.context.scene.objects if o.get("repair_seam_id")]
assert len(repair)==3 and {o["repair_seam_id"] for o in repair}=={"inherited-left-shoulder"}
assert all(o["anatomical_side"]=="left" and max(v.co.x for v in o.data.vertices)<cx for o in repair)
feet=[v.co.z for o in bpy.context.scene.objects if o.get("v2_region")=="legs-feet" for v in o.data.vertices]
assert min(feet)==0
result={"status":"PASS accepted-base coordinates, physical thickness/lift, course overlap and left-only seam",
    "baseMeshesExact":len(r["baseMeshes"]),"breastPlates":len(breast),"wingPlates":len(wings),
    "thicknessRange":[min(thickness),max(thickness)],"minimumTipLiftAboveRoot":min(lifts),
    "courseVerticalOverlap":overlap,"breastPlateHeightStdDev":float(np.std(heights)),
    "courseCounts":[row["count"] for row in r["breast"]["rows"]],
    "repairSeams":1,"repairBridges":3,"repairSide":"anatomical left","minimumFeetZ":min(feet),
    "scriptSha256":hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
    "limits":["Top-to-bottom overlaps are visual geometry, not certified fitting or mechanical clearances",
      "Base coordinate preservation does not mean the added armor silhouette is pixel-identical",
      "Owner deferred primary head-outline and chest-crease issues; none are declared repaired"]}
with (OUT/"secondary-01-native-check.json").open("x") as f:f.write(json.dumps(result,indent=2)+"\n")
print("SECONDARY_NATIVE_RECEIPT_WRITTEN",OUT/"secondary-01-native-check.json",flush=True)
