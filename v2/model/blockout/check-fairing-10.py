"""Read-only, same-triangulation physical crease comparison, not shading."""
import hashlib
import json
from pathlib import Path
import bpy
import numpy as np

OUT=Path(__file__).resolve().parent/"outputs"
assert Path(bpy.data.filepath).resolve()==OUT/"primary-10.blend"
r=json.loads((OUT/"primary-10-build.json").read_text())
fair=json.loads((OUT/"primary-10-faired-body.json").read_text())
source=json.loads((OUT.parent.parents[2]/fair["input"]["path"]).read_text())
before=np.array(source["originalVertices"]).reshape(-1,3)
after=np.array([tuple(v.co) for v in bpy.data.objects[r["body"]["name"]].data.vertices])
tri=np.array(source["originalTriangles"]).reshape(-1,3)
adjacency={}
for i,t in enumerate(tri.tolist()):
    for a,b in zip(t,t[1:]+t[:1]):adjacency.setdefault(tuple(sorted((a,b))),[]).append(i)


def angles(positions):
    p=positions[tri];normals=np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0])
    normals/=np.maximum(1e-20,np.linalg.norm(normals,axis=1))[:,None]
    values=[]
    for row in range(223):
        a=row*64;b=(row+1)*64
        if not (.9<(before[a,2]+before[b,2])*.5<1.6 and max(before[a,1],before[b,1])<-.15):continue
        pair=adjacency[tuple(sorted((a,b)))];assert len(pair)==2
        values.append(float(np.degrees(np.arccos(np.clip(np.dot(normals[pair[0]],normals[pair[1]]),-1,1)))))
    return {"samples":len(values),"meanDegrees":float(np.mean(values)),"maximumDegrees":max(values)}


result={"status":"Diagnostic, not a fairing pass","sameExportedTriangulation":True,
    "before":angles(before),"after":angles(after),
    "originalVerticesMoved":int(np.sum(np.linalg.norm(after-before,axis=1)>1e-8)),
    "sourceSha256":hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
    "limits":["Face-normal angle at the original front-keel edges, not visual surface quality",
      "The earlier native proxy used original quads versus final triangles; use this comparison instead",
      "Any remaining sharp crease is not declared removed merely because vertices moved"]}
with (OUT/"primary-10-physical-fairing-check.json").open("x") as f:f.write(json.dumps(result,indent=2)+"\n")
print(json.dumps(result,indent=2),flush=True)
