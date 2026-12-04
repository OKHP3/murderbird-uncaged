"""One authorized 08e export. Single trace envelope; lower neck absorbed."""
import ast
import hashlib
import json
import math
from pathlib import Path

import bpy
import numpy as np

ROOT = Path(__file__).resolve().parents[3]
OUT = Path(__file__).resolve().parent / "outputs"
sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
PARENT = OUT / "primary-08d-smooth.blend"
assert Path(bpy.data.filepath).resolve() == PARENT
assert sha(PARENT) == "a5233446ecc2064de04066448ceb39539b088f115a46a940e54e8fa08ccf0dfe"
assert not any((OUT / ("primary-08e"+s)).exists() for s in (".blend",".glb","-build.json"))
assert not (OUT.parent / "primary-08e.json").exists()
prior = json.loads((OUT / "primary-08d-smooth-build.json").read_text())
neck_receipt = json.loads((OUT / "primary-08d-build.json").read_text())
neck_path = OUT / "primary-08d.blend"
assert sha(neck_path) == "0e14e6eecd3ec29d0ec89386f064d35711903fb1dad1e8a301ad161fadf51a8f"
with bpy.data.libraries.load(str(neck_path),link=False) as (src,dst):
    dst.objects = list(src.objects)
old = next(o for o in dst.objects if o and o.get("v2_regions") == "breast,neck")
neck_all = np.array([tuple(v.co) for v in old.data.vertices[neck_receipt["firstNeckVertex"]:]]).reshape(31,64,3)
neck = neck_all[20:].copy()  # Conservatively preserve top third plus its boundary ring.
scene = bpy.context.scene
body_old = next(o for o in scene.objects if o.get("v2_region") == "breast")
dark = body_old.data.materials[0]
cx = prior["similarity"]["translationNativeXYZ"][0]
helper = OUT.parent / "trace-envelope-08e.py"
shell_helper = OUT.parent / "build-primary-08.py"
assert sha(shell_helper) == "ef08a071e58c16d1a267270bdea8426b9ff9529a642f8621d9e92a9af3c32707"
assert sha(ROOT / "v2/compare/contract.json") == "6e236ba98728c4fc1c433c67c8455000863f7d222db7eac5dc3c2f3134e54aae"
exec(compile(helper.read_text(),str(helper),"exec"),globals())
defs = [n for n in ast.parse(shell_helper.read_text()).body if isinstance(n,ast.FunctionDef) and n.name == "shell"]
exec(compile(ast.Module(body=defs,type_ignores=[]),str(shell_helper),"exec"),globals())


def coordinate_hash(ob):
    values = np.empty(len(ob.data.vertices)*3,dtype=np.float32)
    ob.data.vertices.foreach_get("co",values)
    return hashlib.sha256(values.tobytes()).hexdigest()


locked = {o.name:coordinate_hash(o) for o in scene.objects if o.type == "MESH"
          and o.get("v2_region") in ("head","legs-feet")}
assert locked == prior["lockedMeshes"]
hips = np.array([tuple(v.co) for o in scene.objects if o.get("v2_leg_subregion") == "hip" for v in o.data.vertices])
profile,metrics = fit_profile(hips,cx)
body_rings = []
for z in np.linspace(profile[0][0],profile[-1][0],181):
    cy,rx,ry = interpolate(profile,float(z))
    body_rings.append(make_ring(cx,cy,rx,ry,z))
# One tangent-matched neck transition; no separate rear mass or collar cap.
first,second = neck[:2];dz = float(second[0,2]-first[0,2])
derivative = (second-first)/dz
start = body_rings[-1];start_z = float(start[0,2])
start_derivative = (body_rings[-1]-body_rings[-2])/(body_rings[-1][0,2]-body_rings[-2][0,2])
end_z = float(first[0,2]-dz);end = first-derivative*dz
assert end_z > start_z
for f in np.linspace(0,1,33)[1:]:
    body_rings.append((2*f**3-3*f*f+1)*start+(f**3-2*f*f+f)*(end_z-start_z)*start_derivative
                      +(-2*f**3+3*f*f)*end+(f**3-f*f)*(end_z-start_z)*derivative)
first_neck_index = len(body_rings)*64
body_rings += list(neck)
bpy.data.objects.remove(body_old,do_unlink=True)
body = shell("V2 primary | ONE trace envelope and exact upper neck","breast",
             [ring.tolist() for ring in body_rings],dark)
body["v2_regions"] = "breast,neck,pelvis,rear-bustle"
body["v2_stage"] = "08e one attempt; NOT ACCEPTED"
body["neck_first_vertex"] = first_neck_index
body["neck_boundary_z"] = float(first[0,2])
body["internal_bustle"] = "Contained within this envelope; no separate object"
# Preserve the long narrow wing topology and length; place its centers on the
# posterior half. The under-body tip remains a short free armor overhang.
wings = {}
for side,sign in (("left",-1),("right",1)):
    wing = next(o for o in scene.objects if o.get("v2_region") == "wing."+side)
    points = np.array([tuple(v.co) for v in wing.data.vertices]).reshape(-1,64,3)
    for ring in points:
        z = float(ring[:,2].mean())
        cy,rx,ry = interpolate(profile,float(np.clip(z,profile[0][0],profile[-1][0])))
        old_center = float(ring[:,1].mean())
        if z >= profile[0][0]:
            new_center = cy+.47*ry
        else:
            new_center = cy+.47*ry+(profile[0][0]-z)*.30
        ring[:,1] += new_center-old_center
        flank = max(max(half_width(float((y-cy)/ry),float(rx)) for y in ring[:,1]),
                    .30*prior["similarity"]["scale"])
        for j,p in enumerate(ring):
            jj = 63-j if sign < 0 else j
            p[0] = cx+sign*(flank+.012+.025*(1+math.sin(jj*math.tau/64)))
    for vertex,p in zip(wing.data.vertices,points.reshape(-1,3)):
        vertex.co = p
    wing.data.update()
    wings[side] = {"tipZ":float(points[:,:,2].min()),"shoulderZ":float(points[:,:,2].max()),
                   "centerPlacement":"CY + .47*RY: rear half of envelope",
                   "unchanged":"Topology, scallop width and all Z coordinates",
                   "limit":"Below-body pointed armor overhang; no flight/rigging claim"}
assert all(coordinate_hash(bpy.data.objects[name]) == pin for name,pin in locked.items())
assert [tuple(v.co) for v in body.data.vertices[first_neck_index:]] == [tuple(p) for p in neck.reshape(-1,3)]
mid_z = (profile[0][0]+float(first[0,2]))/2
mid_cy,mid_rx,mid_ry = interpolate(profile,mid_z)
objects = [o for o in scene.objects if o.type == "MESH"]
assert len([o for o in objects if o.get("v2_region") == "breast"]) == 1
scene["v2_stage"] = "08e ONE export; stop after evidence; no layers"
bpy.context.view_layer.update()
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(OUT / "primary-08e.blend"),compress=True)
bpy.ops.object.select_all(action="DESELECT")
for ob in objects:
    ob.select_set(True)
bpy.context.view_layer.objects.active = body
bpy.ops.export_scene.gltf(filepath=str(OUT / "primary-08e.glb"),export_format="GLB",use_selection=True,
    export_animations=False,export_cameras=False,export_lights=False,export_extras=True,export_apply=True,
    export_copyright="MurderBird © OverKill Hill P³. All rights reserved.")
files = [{"path":str((OUT / ("primary-08e"+s)).relative_to(ROOT)),
          "bytes":(OUT / ("primary-08e"+s)).stat().st_size,"sha256":sha(OUT / ("primary-08e"+s))} for s in (".blend",".glb")]
candidate = {"schemaVersion":1,"id":"forms-primary-08e","label":"08e single trace envelope — NOT ACCEPTED",
             "era":"builder",**files[1],"source":"v2/model/blockout/build-primary-08e.py",
             "transform":"identity","pose":"Original head/upper neck/hips/legs/feet; trace priority below knees authorized"}
(OUT.parent / "primary-08e.json").write_text(json.dumps(candidate,indent=2)+"\n")
receipt = {"status":"ONE ATTEMPT / stop after evidence / NOT ACCEPTED","files":files,
    "sourceSha256":sha(Path(__file__)),"donorSha256":prior["donorSha256"],
    "parentInput":{"path":str(PARENT.relative_to(ROOT)),"sha256":sha(PARENT)},
    "helperInput":{"path":str(helper.relative_to(ROOT)),"sha256":sha(helper)},
    "shellHelper":{"path":str(shell_helper.relative_to(ROOT)),"sha256":sha(shell_helper)},
    "additionalInputs":[{"path":str(p.relative_to(ROOT)),"sha256":sha(p)} for p in
        [neck_path,OUT / "primary-08d-build.json",ROOT / "v2/model/blockout/silhouette-08-reference.json"]],
    "similarity":prior["similarity"],"lockedMeshes":locked,"firstNeckVertex":first_neck_index,
    "lockedUpperNeckVertices":704,"neckSourceFirstRing":20,"absorbedLowerNeckVertices":1280,
    "traceFit":metrics,"profile":profile,"midHeightWidthDepthRatio":float(mid_rx/mid_ry),
    "midHeightZ":float(mid_z),"bodyBottomZ":float(profile[0][0]),"upperNeckJoinZ":float(first[0,2]),
    "wings":wings,"meshCount":len(objects),
    "ownerClarification":"Reference outline takes priority over locked knee height; body may extend below knees",
    "limitations":["Approximate painting camera; inferred body-only chords in frozen exterior trace",
                   "Construction uses numerical section solving, not multiple exported/rendered candidates",
                   "No plate layers, finish, acceptance, rigging or publication"]}
(OUT / "primary-08e-build.json").write_text(json.dumps(receipt,indent=2)+"\n")
print("SINGLE_ENVELOPE_RECEIPT_WRITTEN",OUT / "primary-08e-build.json",flush=True)
