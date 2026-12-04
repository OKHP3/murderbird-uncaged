"""Read-only native preparation of one physically faired body target.
The raster constraint solver admits/rejects vertex displacements, not cameras.
"""
import hashlib
import json
import struct
from pathlib import Path
import bpy
import numpy as np

OUT=Path(__file__).resolve().parent/"outputs"
parent=OUT/"primary-09-qa.blend"
assert Path(bpy.data.filepath).resolve()==parent
assert hashlib.sha256(parent.read_bytes()).hexdigest()=="f25e2f0ed47b071abe3af1622cfc9adb863cb5eeacbda04e8c214530ea0a2304"
body=next(o for o in bpy.context.scene.objects if o.get("v2_region")=="breast")
mesh=body.data;mesh.calc_loop_triangles()
original=np.array([tuple(v.co) for v in mesh.vertices],dtype=np.float32)
assert original.shape==(14336,3)
grid=original.astype(float).reshape(-1,64,3);filtered=grid.copy()
for _ in range(48):
    q=filtered.copy()
    q[1:-1,:,:2]+=.35*(.5*(filtered[:-2,:,:2]+filtered[2:,:,:2])-filtered[1:-1,:,:2])
    filtered=q
blend=np.clip((1.80-grid[:,:,2])/.10,0,1)*np.clip((grid[:,:,2]-.68)/.05,0,1)
filtered=grid+(filtered-grid)*blend[:,:,None]


def curve(row,theta):
    i=int(np.floor(theta));t=theta-i
    a,b,c,d=[filtered[row,j%64] for j in (i-1,i,i+1,i+2)]
    return .5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t)


base=original.tolist();target=filtered.reshape(-1,3).tolist();edges={};faces=[]


def middle(a,b):
    key=tuple(sorted((a,b)))
    if key in edges:return edges[key]
    p=(original[a].astype(float)+original[b])*.5
    ra,ta=divmod(a,64);rb,tb=divmod(b,64)
    if abs(ta-tb)>32:
        if ta<tb:ta+=64
        else:tb+=64
    r=(ra+rb)*.5;t=(ta+tb)*.5
    lo=int(np.floor(r));hi=int(np.ceil(r))
    if abs(ra-rb)>1 or p[2]<.69 or p[2]>1.80:
        q=p.copy()
    else:q=curve(lo,t)*(hi-r)+curve(hi,t)*(r-lo) if lo!=hi else curve(lo,t)
    q[2]=p[2]
    idx=len(base);edges[key]=idx;base.append(p.tolist());target.append(q.tolist())
    return idx


# Use the preserved export's actual tessellation: Blender's recalculated
# quad diagonals are not necessarily the ones frozen in the GLB.
glb=(OUT/"primary-09-qa.glb").read_bytes()
size=struct.unpack_from("<I",glb,12)[0];doc=json.loads(glb[20:20+size])
binary=20+size+8
node=next(n for n in doc["nodes"] if n.get("extras",{}).get("v2_region")=="breast")
assert not any(k in node for k in ("matrix","rotation","translation","scale"))
primitive=doc["meshes"][node["mesh"]]["primitives"][0]


def accessor(index,components):
    a=doc["accessors"][index];v=doc["bufferViews"][a["bufferView"]]
    assert not v.get("byteStride")
    return np.frombuffer(glb,dtype={5126:"<f4",5123:"<u2",5125:"<u4"}[a["componentType"]],
                         count=a["count"]*components,
                         offset=binary+v.get("byteOffset",0)+a.get("byteOffset",0))


exported=accessor(primitive["attributes"]["POSITION"],3).reshape(-1,3)
native=np.column_stack((exported[:,0],-exported[:,2],exported[:,1]))
lookup={tuple(v):i for i,v in enumerate(original)}
mapping=np.array([lookup[tuple(v)] for v in native])
triangles=mapping[accessor(primitive["indices"],1)].reshape(-1,3).tolist()
adjacency={}
for index,tri in enumerate(triangles):
    for a,b in zip(tri,tri[1:]+tri[:1]):adjacency.setdefault(tuple(sorted((a,b))),[]).append(index)
tri_array=np.array(triangles);tv=original[tri_array].astype(float)
normals=np.cross(tv[:,1]-tv[:,0],tv[:,2]-tv[:,0]);centers=tv.mean(axis=1)
contours=set()
for angle in (-65,-180,-135,-90,-45,0,45,90,135):
    a=np.deg2rad(angle);e=np.deg2rad(7)
    camera=np.array([0.,-.07,.99])+4.8*np.array([np.sin(a)*np.cos(e),-np.cos(a)*np.cos(e),np.sin(e)])
    facing=np.einsum("ij,ij->i",normals,camera-centers)
    for edge,pair in adjacency.items():
        assert len(pair)==2
        if facing[pair[0]]*facing[pair[1]]<=0:contours.add(edge)
for tri in triangles:
    selected=[tuple(sorted((a,b))) not in contours for a,b in zip(tri,tri[1:]+tri[:1])]
    count=sum(selected)
    if count==0:faces.append(tuple(tri));continue
    if count<3:
        # Rotate until AB is split and CA is not, then handle one/two edges.
        for k in range(3):
            if selected[k] and not selected[(k+2)%3]:break
        a,b,c=tri[k:]+tri[:k];ab=middle(a,b)
        if count==1:faces.extend([(a,ab,c),(ab,b,c)])
        else:
            bc=middle(b,c);faces.extend([(a,ab,c),(ab,bc,c),(ab,b,bc)])
    else:
        a,b,c=tri;ab,bc,ca=middle(a,b),middle(b,c),middle(c,a)
        faces.extend([(a,ab,ca),(ab,b,bc),(ca,bc,c),(ab,bc,ca)])
result={"parentSha256":hashlib.sha256(parent.read_bytes()).hexdigest(),
    "exportTessellationSha256":hashlib.sha256(glb).hexdigest(),
    "unsplitContourEdges":len(contours),
    "sourceSha256":hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
    "originalVertices":original.ravel().tolist(),"originalTriangles":np.array(triangles).ravel().tolist(),
    "base":np.array(base,dtype=np.float32).ravel().tolist(),
    "target":np.array(target,dtype=np.float32).ravel().tolist(),
    "indices":np.array(faces).ravel().tolist(),
    "method":"48 vertical geometry diffusion steps; interpolating circumferential refinement; no custom normals",
    "limits":["Raster-constrained reversion can retain original geometry where outline preservation requires it",
              "One constructed target; solver reverts violating displacements, no visual retuning"]}
with (OUT/"primary-10-fairing-input-contours.json").open("x") as f:json.dump(result,f,separators=(",",":"))
print("PREPARE_10_WRITTEN",len(base),len(faces),flush=True)
