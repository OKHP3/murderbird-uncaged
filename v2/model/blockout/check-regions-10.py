"""Read-only native locks, actual body displacement and sampled wing clearance."""
import hashlib
import json
from pathlib import Path
import bpy
import numpy as np

OUT=Path(__file__).resolve().parent/"outputs"
assert Path(bpy.data.filepath).resolve()==OUT/"primary-10.blend"
r=json.loads((OUT/"primary-10-build.json").read_text())
body=bpy.data.objects[r["body"]["name"]]


def pin(o):
    v=np.empty(len(o.data.vertices)*3,dtype=np.float32);o.data.vertices.foreach_get("co",v)
    return hashlib.sha256(v.tobytes()).hexdigest()


for name,value in {**r["lockedMeshes"],**r["lockedBeakCrest"]}.items():
    assert pin(bpy.data.objects[name])==value,name
    assert np.allclose(np.array(bpy.data.objects[name].matrix_world),np.eye(4),atol=1e-7)
assert pin(body)==r["body"]["coordinateSha256"]
assert not body.data.has_custom_normals
feet={side:min(v.co.z for o in bpy.context.scene.objects if o.get("v2_region")=="legs-feet"
               and o.get("anatomical_side")==side for v in o.data.vertices) for side in ("left","right")}
assert all(z==0 for z in feet.values())
cx=r["similarity"]["translationNativeXYZ"][0];bottom=min(v.co.z for v in body.data.vertices)
clearance={}
from mathutils import Vector
for side,sign in (("left",-1),("right",1)):
    o=bpy.data.objects[r["wings"][side]["name"]];nz,ny=r["wings"][side]["grid"]
    vertices=np.array([tuple(v.co) for v in o.data.vertices]).reshape(2,nz,ny,3)
    minimum=float("inf");samples=0;below=0;misses=0;penetration=0
    for layer in range(2):
        for i in range(nz-1):
            for j in range(ny-1):
                a,b,c,d=vertices[layer,i,j],vertices[layer,i,j+1],vertices[layer,i+1,j+1],vertices[layer,i+1,j]
                for p in ((a+b+c)/3,(a+c+d)/3,(a+b+c+d)/4):
                    if p[2]<bottom+.001:below+=1;continue
                    hit,q,n,index=body.ray_cast(Vector((cx+sign*3,float(p[1]),float(p[2]))),
                                               Vector((-sign,0,0)),distance=6)
                    if not hit:misses+=1;continue
                    distance=sign*(p[0]-q.x);minimum=min(minimum,distance)
                    samples+=1;penetration+=distance<=0
    clearance[side]={"samples":samples,"minimumXClearance":minimum,"nonpositiveSamples":int(penetration),
                     "belowBodyExtrapolatedSamples":below,"rayMisses":misses}
    assert samples>20000 and penetration==0 and misses==0,clearance[side]
result={"status":"PASS native locks, actual geometric fairing and sampled wing/body separation",
    "feetMinimumZ":feet,"lockedLegHipMeshes":len(r["lockedMeshes"]),
    "unchangedBeakCrestMeshes":len(r["lockedBeakCrest"]),
    "originalBodyVerticesMoved":r["body"]["originalVerticesMoved"],"customBodyNormals":False,
    "bodyFrontDihedralBefore":r["body"]["frontDihedralBefore"],"bodyFrontDihedralAfter":r["body"]["frontDihedralAfter"],
    "wingClearance":clearance,"scriptSha256":hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
    "limits":["Dense samples are not an analytic all-triangle intersection proof",
      "Below-body tip extrapolation has no underlying body surface and is reported separately",
      "Pixel locks and eye/brow readability are checked separately; no engineering approval"]}
with (OUT/"primary-10-regional-check.json").open("x") as f:f.write(json.dumps(result,indent=2)+"\n")
print("REGIONAL_10_RECEIPT_WRITTEN",OUT/"primary-10-regional-check.json",flush=True)
