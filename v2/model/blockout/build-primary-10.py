"""Checkpoint 10: one geometry candidate, then capture and stop."""
import ast
import hashlib
import importlib.util
import json
from pathlib import Path
import bpy
import bmesh
import numpy as np

ROOT=Path(__file__).resolve().parents[3];OUT=Path(__file__).resolve().parent/"outputs"
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
parent=OUT/"primary-09-qa.blend"
assert Path(bpy.data.filepath).resolve()==parent
assert sha(parent)=="d0e43be52b5a11cdb778a431af75b3b8e4a382c713cf265fcff81531c6230ff4"
assert not any((OUT/("primary-10"+s)).exists() for s in (".blend",".glb","-build.json"))
assert not (OUT.parent/"primary-10.json").exists()
prior=json.loads((OUT/"primary-09-qa-build.json").read_text())
fair_path=OUT/"primary-10-faired-body.json";fair=json.loads(fair_path.read_text())
assert all(x==0 for x in fair["metrics"]["finalDiff"])
assert fair["metrics"]["changedVertices"]>0
assert sha(ROOT/fair["input"]["path"])==fair["input"]["sha256"]
assert sha(OUT.parent/"solve-fairing-10.mjs")==fair["sourceSha256"]
cx=prior["similarity"]["translationNativeXYZ"][0]
scene=bpy.context.scene;body=next(o for o in scene.objects if o.get("v2_region")=="breast")
clay=next(o for o in scene.objects if "deep closed upper mandible" in o.name).data.materials[0]
dark=body.data.materials[0]


def coordinate_hash(ob):
    v=np.empty(len(ob.data.vertices)*3,dtype=np.float32);ob.data.vertices.foreach_get("co",v)
    return hashlib.sha256(v.tobytes()).hexdigest()


def front_angle(mesh):
    bm=bmesh.new();bm.from_mesh(mesh);angles=[]
    for e in bm.edges:
        if not e.is_manifold:continue
        a,b=[v.co for v in e.verts]
        if max(abs(a.x-cx),abs(b.x-cx))<1e-5 and max(a.y,b.y)<-.15 and .9<(a.z+b.z)*.5<1.6:
            angles.append(float(np.degrees(e.calc_face_angle())))
    bm.free()
    return {"samples":len(angles),"meanDegrees":float(np.mean(angles)) if angles else None,
            "maxDegrees":max(angles) if angles else None}


locked={o.name:coordinate_hash(o) for o in scene.objects if o.get("v2_region")=="legs-feet"}
assert locked==prior["lockedMeshes"]
head_locked={o.name:coordinate_hash(o) for o in scene.objects
             if "closed upper mandible" in o.name or "closed lower mandible" in o.name or "low swept ragged crest" in o.name}
old=np.array([tuple(v.co) for v in body.data.vertices])
before=front_angle(body.data)
positions=np.array(fair["positions"],dtype=np.float32).reshape(-1,3)
faces=np.array(fair["indices"]).reshape(-1,3)
mesh=bpy.data.meshes.new("10 actually faired constrained body")
mesh.from_pydata(positions.tolist(),[],faces.tolist());mesh.update();mesh.materials.append(dark)
for p in mesh.polygons:p.use_smooth=True
bm=bmesh.new();bm.from_mesh(mesh)
assert all(e.is_manifold for e in bm.edges)
assert bm.calc_volume(signed=True)>0
bm.free()
body.data=mesh;body["v2_stage"]="10 actual geometry fairing / pixel-lock constrained"
body["geometry_layout"]="Frozen GLB triangles and original vertex indexing; physically faired positions"
if "neck_first_vertex" in body:del body["neck_first_vertex"]
assert not mesh.has_custom_normals
after=front_angle(mesh)
bpy.context.view_layer.update()
forms_path=OUT.parent/"forms-10.py"
spec=importlib.util.spec_from_file_location("_forms10",str(forms_path))
forms=importlib.util.module_from_spec(spec);spec.loader.exec_module(forms)
head=forms.crown_cap(cx,clay)
helper=OUT.parent/"trace-envelope-08e.py";namespace={"np":np}
defs=[n for n in ast.parse(helper.read_text()).body if isinstance(n,ast.FunctionDef) and n.name=="interpolate"]
exec(compile(ast.Module(body=defs,type_ignores=[]),str(helper),"exec"),namespace)
profile=json.loads((OUT/"primary-08e-build.json").read_text())["profile"]
bpy.context.view_layer.update()
wings=forms.wing_shells(body,clay,cx,profile,namespace["interpolate"])
assert all(coordinate_hash(bpy.data.objects[n])==h for n,h in locked.items())
assert all(coordinate_hash(bpy.data.objects[n])==h for n,h in head_locked.items())
scene["v2_stage"]="10 ONE geometry attempt / STOP after capture / NOT ACCEPTED"
bpy.context.view_layer.update();bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/"primary-10.blend"),compress=True)
bpy.ops.object.select_all(action="DESELECT")
objects=[o for o in scene.objects if o.type=="MESH"]
for ob in objects:ob.select_set(True)
bpy.context.view_layer.objects.active=body
bpy.ops.export_scene.gltf(filepath=str(OUT/"primary-10.glb"),export_format="GLB",use_selection=True,
    export_normals=True,export_animations=False,export_cameras=False,export_lights=False,
    export_extras=True,export_apply=True,
    export_copyright="MurderBird © OverKill Hill P³. All rights reserved.")
files=[{"path":str((OUT/("primary-10"+s)).relative_to(ROOT)),
        "bytes":(OUT/("primary-10"+s)).stat().st_size,"sha256":sha(OUT/("primary-10"+s))} for s in (".blend",".glb")]
candidate={"schemaVersion":1,"id":"forms-primary-10","label":"10 closed wing shells and crown cap — NOT ACCEPTED",
    "era":"builder",**files[1],"source":"v2/model/blockout/build-primary-10.py","transform":"identity",
    "pose":"Same ground and stance; geometrically faired body with constrained outline"}
(OUT.parent/"primary-10.json").write_text(json.dumps(candidate,indent=2)+"\n")
receipt={"status":"ONE geometry attempt / STOP after capture / NOT ACCEPTED",
    "sourceSha256":sha(Path(__file__)),"donorSha256":prior["donorSha256"],"files":files,"meshCount":len(objects),
    "parentInput":{"path":str(parent.relative_to(ROOT)),"sha256":sha(parent)},
    "helperInput":{"path":str(forms_path.relative_to(ROOT)),"sha256":sha(forms_path)},
    "additionalInputs":[{"path":str(p.relative_to(ROOT)),"sha256":sha(p)} for p in
        (fair_path,ROOT/fair["input"]["path"],OUT.parent/"prepare-10.py",OUT.parent/"solve-fairing-10.mjs",
         OUT/"primary-09-qa-build.json",OUT/"primary-08e-build.json",helper,
         ROOT/"v2/model/blockout/silhouette-08-reference.json")],
    "similarity":prior["similarity"],"lockedMeshes":locked,"lockedBeakCrest":head_locked,
    "body":{"name":body.name,"vertices":len(positions),"triangles":len(faces),"customNormals":False,
            "originalVerticesMoved":int(np.sum(np.linalg.norm(positions[:len(old)]-old,axis=1)>1e-8)),
            "coordinateSha256":coordinate_hash(body),"constraint":fair["metrics"],
            "frontDihedralBefore":before,"frontDihedralAfter":after},
    "head":head,"wings":wings,
    "limits":["Geometry still constrained by all nine original body silhouettes",
              "Head outer-mask and wing clearance checked independently after this single export",
              "No physical mechanics, finishing, publication, layering or whole-bird approval"]}
(OUT/"primary-10-build.json").write_text(json.dumps(receipt,indent=2)+"\n")
print("CHECKPOINT_10_RECEIPT_WRITTEN",OUT/"primary-10-build.json",flush=True)
