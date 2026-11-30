"""One bounded technical correction: remove loft banding, union low covering,
and fair the narrow wing sections. Preserve the first full 08d and its evidence.
"""
import hashlib
import json
import math
from collections import Counter
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[3]
OUT = Path(__file__).resolve().parent / "outputs"
PARENT = OUT / "primary-08d.blend"
prior_path = OUT / "primary-08d-build.json"
prior = json.loads(prior_path.read_text())
sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
assert Path(bpy.data.filepath).resolve() == PARENT and sha(PARENT) == prior["files"][0]["sha256"]
assert not any((OUT / ("primary-08d-smooth"+s)).exists() for s in (".blend",".glb"))
scene = bpy.context.scene
scale = prior["similarity"]["scale"]
translation = np.array(prior["similarity"]["translationNativeXYZ"])
unfit = lambda p:(np.array(p)-translation)/scale
body = next(o for o in scene.objects if o.get("v2_regions") == "breast,neck")
cover = next(o for o in scene.objects if o.get("v2_regions") == "breast,pelvis,rear-bustle")
boundary = prior["firstNeckVertex"]
neck = [tuple(v.co) for v in body.data.vertices[boundary:]]
assert len(neck) == 1984
core = np.array([tuple(v.co) for v in body.data.vertices[:boundary]]).reshape(-1,64,3)
before = core.copy()
# Fair XY section radius/center only; keep station heights, bottom and the
# last four rings pinned. The fixed neck and its matching tangent are untouched.
for _ in range(55):
    next_core = core.copy()
    next_core[2:-4,:,:2] += .38*(.5*(core[1:-5,:,:2]+core[3:-3,:,:2])-core[2:-4,:,:2])
    core = next_core
for v,p in zip(body.data.vertices,core.reshape(-1,3)):
    v.co = p
body.data.update()
helper = OUT.parent / "torso-08d.py"
exec(compile(helper.read_text(),str(helper),"exec"),globals())
sections = [np.array([unfit(p) for p in ring]) for ring in core]
sections.append(np.array([unfit(p) for p in neck[:64]]))
angle,axis,eigenvalues = volume_axis(sections)
assert 65 <= angle <= 75 and axis[0] < 0
pre_union_axis = float(angle)
neck_count = Counter(neck)
bpy.ops.object.select_all(action="DESELECT")
body.select_set(True);bpy.context.view_layer.objects.active = body
modifier = body.modifiers.new("Continuous low posterior covering","BOOLEAN")
modifier.operation = "UNION";modifier.solver = "EXACT";modifier.object = cover
bpy.ops.object.modifier_apply(modifier=modifier.name)
bpy.data.objects.remove(cover,do_unlink=True)
assert not (neck_count-Counter(tuple(v.co) for v in body.data.vertices)), "Union changed locked neck points"
if "neck_first_vertex" in body:
    del body["neck_first_vertex"]
body["v2_regions"] = "breast,neck,pelvis,rear-bustle"
body["v2_stage"] = "08d faired torso and continuous posterior covering, NOT ACCEPTED"
for p in body.data.polygons:
    p.use_smooth = True
attribute = body.data.attributes.get("v2_neck_region")
for p in body.data.polygons:
    if attribute:
        attribute.data[p.index].value = int(all(body.data.vertices[i].co.z >= neck[0][2]-1e-6 for i in p.vertices))
bpy.context.view_layer.update()

# Fair each wing to a smooth thin leaf across its width. Sample the actual
# united body, not the old overlapping core/cover envelope, for contact.
wings = {}
for side,sign in (("left",-1),("right",1)):
    ob = next(o for o in scene.objects if o.get("v2_region") == "wing."+side)
    points = np.array([tuple(v.co) for v in ob.data.vertices]).reshape(-1,64,3)
    envelope = []
    for ring in points:
        z = float(ring[:,2].mean())
        hits = []
        for y in ring[:,1]:
            hit,location,normal,index = body.ray_cast(Vector((translation[0]+sign*3,float(y),z)),
                                                    Vector((-sign,0,0)),distance=6)
            if hit:
                hits.append(sign*(location.x-translation[0])/scale)
        base = .28+.04*((z-translation[2])/scale-.585)/.715
        envelope.append(max([base]+hits))
    envelope = np.array(envelope)
    smooth = envelope.copy()
    for _ in range(18):
        next_curve = smooth.copy()
        next_curve[1:-1] += .35*(.5*(smooth[:-2]+smooth[2:])-smooth[1:-1])
        smooth = next_curve
    contact = np.maximum(envelope,smooth)
    for i,ring in enumerate(points):
        for j,p in enumerate(ring):
            jj = 63-j if sign < 0 else j
            x = sign*(contact[i]+.014+.025*(1+math.sin(jj*math.tau/64)))
            p[0] = scale*x+translation[0]
    for v,p in zip(ob.data.vertices,points.reshape(-1,3)):
        v.co = p
    ob.data.update()
    wings[side] = {"maximumContactStandOff":float(np.max(contact-envelope)*scale),
                   "tipZ":float(points[:,:,2].min()),"shoulderZ":float(points[:,:,2].max()),
                   "method":"United-body ray envelope; faired section centers, same YZ outline"}


def coordinate_hash(ob):
    values = np.empty(len(ob.data.vertices)*3,dtype=np.float32)
    ob.data.vertices.foreach_get("co",values)
    return hashlib.sha256(values.tobytes()).hexdigest()


assert all(coordinate_hash(bpy.data.objects[name]) == pin for name,pin in prior["lockedMeshes"].items())
objects = [o for o in scene.objects if o.type == "MESH"]
scene["v2_stage"] = "08d bounded fairing correction; owner gate NOT CLEARED"
bpy.context.view_layer.update()
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(OUT / "primary-08d-smooth.blend"),compress=True)
bpy.ops.object.select_all(action="DESELECT")
for ob in objects:
    ob.select_set(True)
bpy.context.view_layer.objects.active = body
bpy.ops.export_scene.gltf(filepath=str(OUT / "primary-08d-smooth.glb"),export_format="GLB",use_selection=True,
    export_animations=False,export_cameras=False,export_lights=False,export_extras=True,export_apply=True,
    export_copyright="MurderBird © OverKill Hill P³. All rights reserved.")
files = [{"path":str((OUT / ("primary-08d-smooth"+s)).relative_to(ROOT)),
          "bytes":(OUT / ("primary-08d-smooth"+s)).stat().st_size,
          "sha256":sha(OUT / ("primary-08d-smooth"+s))} for s in (".blend",".glb")]
candidate = {"schemaVersion":1,"id":"forms-primary-08d-smooth","label":"08d faired upright torso — NOT ACCEPTED",
             "era":"builder",**files[1],"source":"v2/model/blockout/build-primary-08d-smooth.py",
             "transform":"identity","pose":"Same fixed alignment; original head/neck/legs/hip/feet coordinates locked"}
(OUT.parent / "primary-08d-smooth.json").write_text(json.dumps(candidate,indent=2)+"\n")
receipt = {"status":"UNREVIEWED / owner gate NOT CLEARED","files":files,
           "sourceSha256":sha(Path(__file__)),"donorSha256":prior["donorSha256"],
           "parentInput":{"path":str(PARENT.relative_to(ROOT)),"sha256":prior["files"][0]["sha256"]},
           "helperInput":{"path":str(helper.relative_to(ROOT)),"sha256":sha(helper)},
           "parentReceiptInput":{"path":str(prior_path.relative_to(ROOT)),"sha256":sha(prior_path)},
           "similarity":prior["similarity"],"meshCount":len(objects),
           "lockedMeshes":prior["lockedMeshes"],"lockedNeckVertices":1984,
           "parentNeckStartIndex":boundary,"torsoCoreAxisAfterFairingBeforeUnion":pre_union_axis,
           "coreFairingMaxShift":float(np.linalg.norm(core-before,axis=2).max()),
           "posteriorCover":prior["posteriorCover"],"wings":wings,
           "preserved":["540 head/leg/hip meshes exact","1984 neck points exact after union",
                        "All ground, camera, trace, alignment and prior artifacts"],
           "neckJoin":"Continuous main surface; original tangent neighborhood pinned; rear covering Boolean-united",
           "limitations":["Core pose measured separately from compound posterior covering",
                          "Boolean/normal continuity and silhouette need visible and topology checks",
                          "No further blind iterations; no layers, finish, rigging or acceptance"]}
(OUT / "primary-08d-smooth-build.json").write_text(json.dumps(receipt,indent=2)+"\n")
print("FAIRING_RECEIPT_WRITTEN",OUT / "primary-08d-smooth-build.json",flush=True)
