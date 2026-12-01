"""Checkpoint 09: one head/normal-fairing/conformal-wing export, then stop."""
import ast
import hashlib
import json
from pathlib import Path

import bpy
import numpy as np

ROOT=Path(__file__).resolve().parents[3]
OUT=Path(__file__).resolve().parent/"outputs"
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
PARENT=OUT/"primary-08e.blend"
assert Path(bpy.data.filepath).resolve()==PARENT
assert sha(PARENT)=="09389f54b4ae1d922ad11ba868eef77d50d6003fe041a3ea3d038a87d52d7867"
assert not any((OUT/("primary-09"+s)).exists() for s in (".blend",".glb","-build.json"))
assert not (OUT.parent/"primary-09.json").exists()
prior=json.loads((OUT/"primary-08e-build.json").read_text())
scene=bpy.context.scene
body=next(o for o in scene.objects if o.get("v2_region")=="breast")
dark=body.data.materials[0]
clay=next(o for o in scene.objects if o.get("v2_region")=="head").data.materials[0]
cx=prior["similarity"]["translationNativeXYZ"][0]


def coordinate_hash(ob):
    v=np.empty(len(ob.data.vertices)*3,dtype=np.float32)
    ob.data.vertices.foreach_get("co",v)
    return hashlib.sha256(v.tobytes()).hexdigest()


def topology_hash(ob):
    return hashlib.sha256(json.dumps([list(p.vertices) for p in ob.data.polygons]).encode()).hexdigest()


locked={o.name:coordinate_hash(o) for o in scene.objects if o.get("v2_region")=="legs-feet"}
assert len(locked)==442
body_pin=coordinate_hash(body);topology_pin=topology_hash(body)
head_helper=OUT.parent/"head-09.py";fair_helper=OUT.parent/"fair-wing-09.py"
profile_helper=OUT.parent/"trace-envelope-08e.py"
for helper in (head_helper,fair_helper):
    exec(compile(helper.read_text(),str(helper),"exec"),globals())
defs=[n for n in ast.parse(profile_helper.read_text()).body
      if isinstance(n,ast.FunctionDef) and n.name=="interpolate"]
exec(compile(ast.Module(body=defs,type_ignores=[]),str(profile_helper),"exec"),globals())
head=rebuild_head(cx,clay,dark)
normal_field,fairing=fair_normals(body)
bpy.context.view_layer.update()
wings=conformal_wings(body,normal_field,clay,cx,prior["profile"],interpolate)
assert coordinate_hash(body)==body_pin and topology_hash(body)==topology_pin
assert all(coordinate_hash(bpy.data.objects[name])==pin for name,pin in locked.items())
scene["v2_stage"]="09 ONE exported candidate / STOP after evidence"
bpy.context.view_layer.update()
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/"primary-09.blend"),compress=True)
bpy.ops.object.select_all(action="DESELECT")
objects=[o for o in scene.objects if o.type=="MESH"]
for ob in objects:ob.select_set(True)
bpy.context.view_layer.objects.active=body
bpy.ops.export_scene.gltf(filepath=str(OUT/"primary-09.glb"),export_format="GLB",use_selection=True,
    export_normals=True,export_animations=False,export_cameras=False,export_lights=False,
    export_extras=True,export_apply=True,
    export_copyright="MurderBird © OverKill Hill P³. All rights reserved.")
files=[{"path":str((OUT/("primary-09"+s)).relative_to(ROOT)),
        "bytes":(OUT/("primary-09"+s)).stat().st_size,"sha256":sha(OUT/("primary-09"+s))} for s in (".blend",".glb")]
candidate={"schemaVersion":1,"id":"forms-primary-09","label":"09 closed beak and flush wings — NOT ACCEPTED",
           "era":"builder",**files[1],"source":"v2/model/blockout/build-primary-09.py","transform":"identity",
           "pose":"Approved 08e body geometry and all hips/legs/feet exact; head and wings revised"}
(OUT.parent/"primary-09.json").write_text(json.dumps(candidate,indent=2)+"\n")
receipt={"status":"ONE EXPORT / STOP after evidence / NOT ACCEPTED","sourceSha256":sha(Path(__file__)),
    "donorSha256":prior["donorSha256"],"files":files,"meshCount":len(objects),
    "parentInput":{"path":str(PARENT.relative_to(ROOT)),"sha256":sha(PARENT)},
    "helperInput":{"path":str(head_helper.relative_to(ROOT)),"sha256":sha(head_helper)},
    "additionalInputs":[{"path":str(p.relative_to(ROOT)),"sha256":sha(p)} for p in
        (fair_helper,profile_helper,OUT/"primary-08e-build.json",
         ROOT/"v2/model/blockout/silhouette-08-reference.json")],
    "similarity":prior["similarity"],"lockedMeshes":locked,
    "lockedBody":{"name":body.name,"coordinateSha256":body_pin,"topologySha256":topology_pin},
    "head":head,"fairing":fairing,"wings":wings,
    "hipPolicy":"Actual hip housings already inside approved body; all 442 leg/hip meshes remain exact",
    "limitations":["Body fairing is custom normals only, not geometric removal of waviness",
                   "Visible knee discs are not sunk or moved: knees/legs are explicitly locked",
                   "No head-scale change, plate layering, finish, rigging, publication or acceptance"]}
(OUT/"primary-09-build.json").write_text(json.dumps(receipt,indent=2)+"\n")
print("CHECKPOINT_09_RECEIPT_WRITTEN",OUT/"primary-09-build.json",flush=True)
