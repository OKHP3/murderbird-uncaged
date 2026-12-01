"""Pre-capture technical serialization repair, NOT a second shape pass.
Reverse one inward crest shell and clamp only embedded wing-return points
that cross the midline. Preserve every body/leg/head position and outer wing.
"""
import hashlib
import json
from pathlib import Path

import bpy
import bmesh
import numpy as np

ROOT=Path(__file__).resolve().parents[3];OUT=Path(__file__).resolve().parent/"outputs"
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
PARENT=OUT/"primary-09.blend"
assert Path(bpy.data.filepath).resolve()==PARENT
prior=json.loads((OUT/"primary-09-build.json").read_text())
assert sha(PARENT)==prior["files"][0]["sha256"]
assert not any((OUT/("primary-09-qa"+s)).exists() for s in (".blend",".glb","-build.json"))
cx=prior["similarity"]["translationNativeXYZ"][0]
reversed_shells=[];return_clamps=[]
for ob in list(bpy.context.scene.objects):
    if ob.type!="MESH" or "source_object" in ob:continue
    bm=bmesh.new();bm.from_mesh(ob.data)
    assert all(e.is_manifold for e in bm.edges),ob.name
    if bm.calc_volume(signed=True)<0:
        bmesh.ops.reverse_faces(bm,faces=list(bm.faces))
        bm.to_mesh(ob.data);ob.data.update();reversed_shells.append(ob.name)
    bm.free()
    if not str(ob.get("v2_region","")).startswith("wing."):continue
    side=ob["anatomical_side"];sign=-1 if side=="left" else 1
    count=len(ob.data.vertices)//2
    outer=np.array([tuple(v.co) for v in ob.data.vertices[:count]])
    changed=0
    for v in ob.data.vertices[count:]:
        if sign*(v.co.x-cx)<=.00005:
            v.co.x=cx+sign*.00005;changed+=1
    assert np.array_equal(outer,np.array([tuple(v.co) for v in ob.data.vertices[:count]]))
    ob.data.update();return_clamps.append({"side":side,"embeddedPoints":changed,"outerPointsChanged":0})
objects=[o for o in bpy.context.scene.objects if o.type=="MESH"]
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/"primary-09-qa.blend"),compress=True)
bpy.ops.object.select_all(action="DESELECT")
for o in objects:o.select_set(True)
bpy.context.view_layer.objects.active=next(o for o in objects if o.get("v2_region")=="breast")
bpy.ops.export_scene.gltf(filepath=str(OUT/"primary-09-qa.glb"),export_format="GLB",use_selection=True,
    export_normals=True,export_animations=False,export_cameras=False,export_lights=False,
    export_extras=True,export_apply=True,
    export_copyright="MurderBird © OverKill Hill P³. All rights reserved.")
files=[{"path":str((OUT/("primary-09-qa"+s)).relative_to(ROOT)),
        "bytes":(OUT/("primary-09-qa"+s)).stat().st_size,"sha256":sha(OUT/("primary-09-qa"+s))} for s in (".blend",".glb")]
candidate={"schemaVersion":1,"id":"forms-primary-09-qa","label":"09 closed beak and flush wings — NOT ACCEPTED",
           "era":"builder",**files[1],"source":"v2/model/blockout/validate-primary-09.py","transform":"identity",
           "pose":"Same 09 shape; pre-capture winding and embedded-return repair only"}
(OUT.parent/"primary-09-qa.json").write_text(json.dumps(candidate,indent=2)+"\n")
receipt={**prior,"status":"09 ONE shape pass; pre-capture technical repair; STOP after evidence",
    "files":files,"sourceSha256":sha(Path(__file__)),
    "parentInput":{"path":str(PARENT.relative_to(ROOT)),"sha256":sha(PARENT)},
    "additionalInputs":prior["additionalInputs"]+
        [{"path":"v2/model/blockout/build-primary-09.py","sha256":prior["sourceSha256"]},
         {"path":"v2/model/blockout/outputs/primary-09-build.json","sha256":sha(OUT/"primary-09-build.json")}],
    "technicalRepair":{"reversedShells":reversed_shells,"returnClamps":return_clamps,
                       "headBodyLegPositionsChanged":0,"outerWingPositionsChanged":0,
                       "reason":"Native preflight found inward crest winding and internal return crossing midline"}}
(OUT/"primary-09-qa-build.json").write_text(json.dumps(receipt,indent=2)+"\n")
print("TECHNICAL_RECEIPT_WRITTEN",OUT/"primary-09-qa-build.json",flush=True)
