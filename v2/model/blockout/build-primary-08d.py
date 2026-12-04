"""Checkpoint 08d: upright egg, continuous neck join, low rear covering,
long narrow scalloped wings. All pre-existing head/neck/leg/hip points locked.
"""
import ast
import hashlib
import json
import math
from pathlib import Path

import bpy
import numpy as np

ROOT = Path(__file__).resolve().parents[3]
OUT = Path(__file__).resolve().parent / "outputs"
PARENT = OUT / "primary-08c-clear.blend"
PIN = "3159d8159210fa714ad9568328c889a4e8b74a6027f07768c8a5fe60c2c080c8"
sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
assert Path(bpy.data.filepath).resolve() == PARENT and sha(PARENT) == PIN
assert not any((OUT / ("primary-08d"+s)).exists() for s in (".blend",".glb"))
old_receipt = json.loads((OUT / "primary-08c-clear-build.json").read_text())
scale = old_receipt["similarity"]["scale"]
translation = np.array(old_receipt["similarity"]["translationNativeXYZ"])
fitted = lambda p: tuple(scale*np.array(p)+translation)
unfitted = lambda p: (np.array(p)-translation)/scale
scene = bpy.context.scene
old_neck = next(o for o in scene.objects if o.get("v2_region") == "neck")
neck_exact = [tuple(v.co) for v in old_neck.data.vertices]
neck_source = [unfitted(p) for p in neck_exact]
neck_rings = [neck_source[i:i+64] for i in range(0,len(neck_source),64)]
dark = old_neck.data.materials[0]
clay = next(o for o in scene.objects if o.get("v2_region") == "wing.left").data.materials[0]
HELPER = OUT.parent / "torso-08d.py"
exec(compile(HELPER.read_text(),str(HELPER),"exec"),globals())
SHELL_HELPER = OUT.parent / "build-primary-08.py"
assert sha(SHELL_HELPER) == "ef08a071e58c16d1a267270bdea8426b9ff9529a642f8621d9e92a9af3c32707"
defs = [n for n in ast.parse(SHELL_HELPER.read_text()).body
        if isinstance(n,ast.FunctionDef) and n.name == "shell"]
exec(compile(ast.Module(body=defs,type_ignores=[]),str(SHELL_HELPER),"exec"),globals())


def coordinates_hash(ob):
    data = np.empty(len(ob.data.vertices)*3,dtype=np.float32)
    ob.data.vertices.foreach_get("co",data)
    return hashlib.sha256(data.tobytes()).hexdigest()


locked = {o.name:coordinates_hash(o) for o in scene.objects if o.type == "MESH"
          and o.get("v2_region") in ("head","legs-feet")}
for ob in list(scene.objects):
    if ob == old_neck or ob.get("v2_region") == "breast" or str(ob.get("v2_region","")).startswith("wing."):
        bpy.data.objects.remove(ob,do_unlink=True)
core,metrics = upright_torso(neck_rings)
world_rings = [[fitted(p) for p in ring] for ring in core]
first_neck_index = len(world_rings)*64
world_rings += [neck_exact[i:i+64] for i in range(0,len(neck_exact),64)]
body = shell("V2 primary | upright egg and continuous locked neck","breast",world_rings,dark)
body["v2_regions"] = "breast,neck"
body["neck_first_vertex"] = first_neck_index
body["neck_boundary_z"] = float(neck_exact[0][2])
body["v2_stage"] = "08d silhouette, owner gate NOT CLEARED"
attribute = body.data.attributes.new(name="v2_neck_region",type="INT",domain="FACE")
for face in body.data.polygons:
    attribute.data[face.index].value = int(all(i >= first_neck_index for i in face.vertices))

# Low rigid rear body covering, not a tail. Size encloses every existing hip
# vertex, with margin; the actual hip meshes/anchors are never modified.
hip_points = np.array([unfitted(v.co) for o in scene.objects
                       if o.get("v2_leg_subregion") == "hip" for v in o.data.vertices])
cover_center = np.array([0.,.40,1.00])
cover_radii = np.array([.46,.26,.24])
containment = np.sum(((hip_points-cover_center)/cover_radii)**2,axis=1).max()
assert containment < .90, containment
cover_rings = []
for phi in np.linspace(-math.pi/2+.025,math.pi/2-.025,41):
    cover_rings.append([fitted(cover_center+cover_radii*np.array([
        math.cos(phi)*math.sin(j*math.tau/96),
        -math.cos(phi)*math.cos(j*math.tau/96),math.sin(phi)])) for j in range(96)])
cover = shell("V2 primary | low concealed posterior covering","breast",cover_rings,dark)
cover["v2_regions"] = "breast,pelvis,rear-bustle"
cover["visual_only"] = "Compact body covering around locked hip pivots; no tail"

core_source = core+[np.array(neck_rings[0])]


def surface_x(y,z):
    result = 0.
    if .80 <= z <= core_source[-1][0][2]:
        for a,b in zip(core_source[:-1],core_source[1:]):
            za,zb = a[:,2].mean(),b[:,2].mean()
            if za <= z <= zb:
                t = (z-za)/(zb-za)
                ring = a*(1-t)+b*t
                rx = np.ptp(ring[:,0])/2;ry = np.ptp(ring[:,1])/2
                cy = (ring[:,1].min()+ring[:,1].max())/2
                residual = 1-((y-cy)/ry)**2
                if residual > 0:
                    result = rx*math.sqrt(residual)
                break
    residual = 1-((y-cover_center[1])/cover_radii[1])**2-((z-cover_center[2])/cover_radii[2])**2
    if residual > 0:
        result = max(result,cover_radii[0]*math.sqrt(residual))
    return result


# Fixed geometric controls in native bird coordinates, not a camera card.
wing_rows = [(.585,.51,.004),(.68,.48,.055),(.83,.43,.080),
             (.98,.36,.10),(1.12,.28,.115),(1.24,.18,.11),(1.30,.08,.012)]
wings = {}
for label,sign in (("left",-1),("right",1)):
    rings = []
    for a,b in zip(wing_rows[:-1],wing_rows[1:]):
        for f in np.linspace(0,1,9)[:-1]:
            z,cy,ry = np.array(a)*(1-f)+np.array(b)*f
            scallop = 1+.09*math.sin((z-.585)/(1.30-.585)*math.tau*4)
            ring = []
            for j in range(64):
                theta = j*math.tau/64
                y = cy-ry*scallop*math.cos(theta)
                flank = max(surface_x(y,z),.28+.04*(z-.585)/.715)
                x = sign*(flank+.014+.025*(1+math.sin(theta)))
                ring.append(fitted((x,y,z)))
            rings.append(ring)
    z,cy,ry = wing_rows[-1]
    rings.append([fitted((sign*(max(surface_x(cy-ry*math.cos(j*math.tau/64),z),.32)
                           +.014+.025*(1+math.sin(j*math.tau/64))),
                          cy-ry*math.cos(j*math.tau/64),z)) for j in range(64)])
    # Reverse both loops for anatomical left so every shell faces outward.
    if sign < 0:
        rings = [list(reversed(ring)) for ring in rings]
    wing = shell("V2 primary | "+label+" long narrow scalloped flank wing",
                 "wing."+label,rings,clay,label)
    wings[label] = {"tipZ":fitted((0,0,.585))[2],"shoulderZ":fitted((0,0,1.30))[2],
                    "maximumGuideWidth":.23*scale,"length":.715*scale,
                    "ankleZ":json.loads((OUT / "primary-08c-build.json").read_text())["pivots"][label]["ankle"][2]}
assert all(coordinates_hash(bpy.data.objects[name]) == pin for name,pin in locked.items())
assert [tuple(v.co) for v in body.data.vertices[first_neck_index:]] == neck_exact
objects = [o for o in scene.objects if o.type == "MESH"]
scene["v2_stage"] = "08d upright body, owner silhouette gate NOT CLEARED"
bpy.context.view_layer.update()
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(OUT / "primary-08d.blend"),compress=True)
bpy.ops.object.select_all(action="DESELECT")
for ob in objects:
    ob.select_set(True)
bpy.context.view_layer.objects.active = body
bpy.ops.export_scene.gltf(filepath=str(OUT / "primary-08d.glb"),export_format="GLB",use_selection=True,
    export_animations=False,export_cameras=False,export_lights=False,export_extras=True,export_apply=True,
    export_copyright="MurderBird © OverKill Hill P³. All rights reserved.")
files = [{"path":str((OUT / ("primary-08d"+s)).relative_to(ROOT)),
          "bytes":(OUT / ("primary-08d"+s)).stat().st_size,
          "sha256":sha(OUT / ("primary-08d"+s))} for s in (".blend",".glb")]
candidate = {"schemaVersion":1,"id":"forms-primary-08d","label":"08d upright egg and narrow wings — NOT ACCEPTED",
             "era":"builder",**files[1],"source":"v2/model/blockout/build-primary-08d.py",
             "transform":"identity","pose":"Same baked 08c alignment; hips/legs/feet/head/neck coordinates locked"}
(OUT.parent / "primary-08d.json").write_text(json.dumps(candidate,indent=2)+"\n")
receipt = {"status":"UNREVIEWED / owner gate NOT CLEARED","files":files,
           "sourceSha256":sha(Path(__file__)),"donorSha256":old_receipt["donorSha256"],
           "parentInput":{"path":str(PARENT.relative_to(ROOT)),"sha256":PIN},
           "helperInput":{"path":str(HELPER.relative_to(ROOT)),"sha256":sha(HELPER)},
           "shellHelper":{"path":str(SHELL_HELPER.relative_to(ROOT)),"sha256":sha(SHELL_HELPER)},
           "similarity":old_receipt["similarity"],"meshCount":len(objects),
           "lockedMeshes":locked,"lockedNeckVertices":len(neck_exact),
           "firstNeckVertex":first_neck_index,"torsoMetrics":metrics,
           "posteriorCover":{"center":cover_center.tolist(),"radii":cover_radii.tolist(),
                             "maxHipEllipsoidEquation":float(containment)},
           "wings":wings,"neckJoin":"One shared mesh boundary, no internal neck cap; matched frozen tangent",
           "limitations":["Rear covering is separate overlapping visual shell; not an engineered union",
                          "Torso axis is sagittal core volume quadrature, excluding posterior cover and locked neck",
                          "No silhouette acceptance, layers or finish; compare complete fixed-camera evidence"]}
(OUT / "primary-08d-build.json").write_text(json.dumps(receipt,indent=2)+"\n")
print("UPRIGHT_RECEIPT_WRITTEN",json.dumps(metrics),flush=True)
