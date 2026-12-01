"""First armor-build candidate from owner-accepted Checkpoint 10."""
import ast
import hashlib
import importlib.util
import json
from pathlib import Path
import bpy
import numpy as np

ROOT=Path(__file__).resolve().parents[3];HERE=Path(__file__).resolve().parent;OUT=HERE/"outputs"
OUT.mkdir(exist_ok=True)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
parent=ROOT/"v2/model/blockout/outputs/primary-10.blend"
assert Path(bpy.data.filepath).resolve()==parent
assert sha(parent)=="47cf636e830f23ca36ab628280d819265b6e2190c62e225eb51be986372a7200"
assert not any((OUT/("secondary-01"+s)).exists() for s in (".blend",".glb","-build.json"))
assert not (HERE/"secondary-01.json").exists()
prior=json.loads((parent.parent/"primary-10-build.json").read_text())
cx=prior["similarity"]["translationNativeXYZ"][0]
scene=bpy.context.scene


def pin(ob):
    values=np.empty(len(ob.data.vertices)*3,dtype=np.float32);ob.data.vertices.foreach_get("co",values)
    return hashlib.sha256(values.tobytes()).hexdigest()


base={o.name:pin(o) for o in scene.objects if o.type=="MESH"}
body=bpy.data.objects[prior["body"]["name"]];dark=body.data.materials[0]
clay=next(o for o in scene.objects if "deep closed upper mandible" in o.name).data.materials[0]
spec=importlib.util.spec_from_file_location("_secondaryarmor",str(HERE/"armor.py"))
armor=importlib.util.module_from_spec(spec);spec.loader.exec_module(armor)
helper=ROOT/"v2/model/blockout/trace-envelope-08e.py";namespace={"np":np}
defs=[n for n in ast.parse(helper.read_text()).body if isinstance(n,ast.FunctionDef) and n.name=="interpolate"]
exec(compile(ast.Module(body=defs,type_ignores=[]),str(helper),"exec"),namespace)
profile_path=parent.parent/"primary-08e-build.json"
profile=json.loads(profile_path.read_text())["profile"]
rng=np.random.default_rng(17201)
breast=armor.breast_armor(body,cx,profile,namespace["interpolate"],clay,dark,rng)
wings={}
for side in ("left","right"):
    shell=bpy.data.objects[prior["wings"][side]["name"]]
    wings[side]=armor.wing_armor(shell,side,clay,dark,rng)
assert all(pin(bpy.data.objects[name])==value for name,value in base.items())
scene["v2_stage"]="Secondary 01 armor candidate / owner-accepted primary 10 / ARMOR NOT ACCEPTED"
bpy.context.view_layer.update();bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/"secondary-01.blend"),compress=True)
bpy.ops.object.select_all(action="DESELECT")
objects=[o for o in scene.objects if o.type=="MESH"]
for ob in objects:ob.select_set(True)
bpy.context.view_layer.objects.active=body
bpy.ops.export_scene.gltf(filepath=str(OUT/"secondary-01.glb"),export_format="GLB",use_selection=True,
    export_normals=True,export_animations=False,export_cameras=False,export_lights=False,export_extras=True,export_apply=True,
    export_copyright="MurderBird © OverKill Hill P³. All rights reserved.")
files=[{"path":str((OUT/("secondary-01"+s)).relative_to(ROOT)),
        "bytes":(OUT/("secondary-01"+s)).stat().st_size,"sha256":sha(OUT/("secondary-01"+s))} for s in (".blend",".glb")]
candidate={"schemaVersion":1,"id":"forms-secondary-01","label":"Armor build 01 — accepted shape, new plates NOT ACCEPTED",
    "era":"builder",**files[1],"source":"v2/model/secondary/build-secondary-01.py","transform":"identity",
    "pose":"Accepted primary 10 geometry exact; irregular breast and wing armor added"}
(HERE/"secondary-01.json").write_text(json.dumps(candidate,indent=2)+"\n")
inputs=[HERE/"armor.py",ROOT/"v2/model/blockout/owner-build-approval.md",helper,profile_path,
        parent.parent/"primary-10-build.json",ROOT/"v2/reference/look-bible.md"]
receipt={"status":"Frozen armor-build candidate; accepted base, armor awaiting review",
    "sourceSha256":sha(Path(__file__)),"files":files,
    "parentInput":{"path":str(parent.relative_to(ROOT)),"sha256":sha(parent)},
    "additionalInputs":[{"path":str(p.relative_to(ROOT)),"sha256":sha(p)} for p in inputs],
    "similarity":prior["similarity"],"baseMeshes":base,"baseMeshCount":len(base),
    "newMeshCount":len(objects)-len(base),"bodyName":body.name,"breast":breast,"wings":wings,
    "repairSeamCount":1,"repairSeamSide":"anatomical left",
    "limits":["Owner deferred head-outline drift and actual chest-crease correction",
      "Existing neutral dark/clay materials only; no three-era material finishing",
      "Hidden plate overlap intentional; no mechanics, clearance engineering or fabrication certification",
      "All accepted base coordinates exact; armor changes the outer whole-bird silhouette locally"]}
(OUT/"secondary-01-build.json").write_text(json.dumps(receipt,indent=2)+"\n")
print("SECONDARY_01_RECEIPT_WRITTEN",breast["count"],"breast plates",
      {s:wings[s]["count"] for s in wings},"wing plates",flush=True)
