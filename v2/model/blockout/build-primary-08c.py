"""Checkpoint 08c local pass AFTER the separately measured uniform alignment.

Deep rear body, raised chest, trace-guided thick shields and grounded splayed
feet. Head and neck vertices remain exact to the alignment-only native.
"""
import ast
import hashlib
import json
import math
import re
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[3]
OUT = Path(__file__).resolve().parent / "outputs"
PARENT = OUT / "primary-08c-fit.blend"
fit_receipt = json.loads((OUT / "primary-08c-fit-build.json").read_text())
PIN = fit_receipt["files"][0]["sha256"]
sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
assert Path(bpy.data.filepath).resolve() == PARENT and sha(PARENT) == PIN
measurement = OUT / "silhouette-08c-fit-overlap.json"
assert measurement.exists(), "Measure alignment before making local edits"
measured = json.loads(measurement.read_text())
assert measured["candidate"]["sha256"] == fit_receipt["files"][1]["sha256"]
assert measured["canon"]["unclipped"], "Do not build on a clipped alignment"
assert not any((OUT / ("primary-08c"+s)).exists() for s in (".blend", ".glb"))
HELPER = OUT.parent / "build-primary-08.py"
assert sha(HELPER) == "25689d97d1a81f6ab9353813787de34fce4089faf6296c7fb36cac7e9df5a0d1"
scene = bpy.context.scene
old_body = next(o for o in scene.objects if o.get("v2_region") == "breast")
dark = old_body.data.materials[0]
clay = next(o for o in scene.objects if o.get("v2_region") == "head").data.materials[0]
tree = ast.parse(HELPER.read_text())
helpers = [n for n in tree.body if isinstance(n, ast.FunctionDef) and n.name in ("samples", "shell", "cylinder")]
assert len(helpers) == 3
exec(compile(ast.Module(body=helpers, type_ignores=[]), str(HELPER), "exec"), globals())
scale = fit_receipt["similarity"]["scale"]
translation = np.array(fit_receipt["similarity"]["translationNativeXYZ"])


def fitted(p):
    return tuple(scale*np.array(p)+translation)


def unfitted(p):
    return (np.array(p)-translation)/scale


neck_rings = []
for i in range(0, len(old_body.data.vertices), 64):
    ring = [tuple(v.co) for v in old_body.data.vertices[i:i+64]]
    if unfitted(ring[0])[2] >= 1.38-1e-6:
        neck_rings.append(ring)
for ob in list(scene.objects):
    if ob == old_body or str(ob.get("v2_region", "")).startswith("wing.") or ob.get("v2_leg_subregion") in ("hip", "thigh"):
        bpy.data.objects.remove(ob, do_unlink=True)
# Original aligned neck is closed below its frozen junction, hidden inside the
# raised body. No neck ring is moved, scaled again, or recreated.
neck = shell("V2 primary | exact aligned neck, no local edit", "neck", neck_rings, dark)
neck["v2_stage"] = "Exact alignment-only neck; lower collar may be occluded by raised torso"
profile = [(.78, .25, .48, .06), (.88, .18, .67, .22),
           (.99, .13, .73, .32), (1.04, .05, .73, .35),
           (1.09, -.27, .72, .39), (1.20, -.40, .66, .43),
           (1.32, -.36, .53, .42), (1.42, -.25, .39, .33),
           (1.48, -.13, .25, .20), (1.51, .00, .13, .03)]
rings = []
for z, front, back, rx in samples(profile):
    cy, ry = (front+back)/2, (back-front)/2
    rings.append([fitted((rx*math.sin(j*math.tau/64), cy-ry*math.cos(j*math.tau/64), z))
                  for j in range(64)])
body = shell("V2 primary | raised deep D chest and concealed rear covering", "breast", rings, dark)
body["v2_regions"] = "breast,pelvis,rear-bustle"
body["visual_only"] = "Rear volume integrated in body, no tail appendage"

# Camera basis used only to choose local shape/plant control points; never
# changes a camera, trace, model root or the frozen similarity.
contract = json.loads((ROOT / "v2/compare/contract.json").read_text())
view = contract["heroes"]["canon"]
az, el = map(math.radians, (view["azimuth"], view["elevation"]))
right = np.array([math.cos(az), math.sin(az), 0.])
toward = np.array([math.sin(az), -math.cos(az), 0.])
up = -toward*math.sin(el)+np.array([0., 0., math.cos(el)])
back = toward*math.cos(el)+np.array([0., 0., math.sin(el)])
camera = np.array([0., -.07, .99])+back*view["distance"]
k = 360/math.tan(math.radians(contract["projection"]["fov"]/2))


def ray(x, y):
    return -back+(x-300)/k*right-(y-360)/k*up


def ground_plant(x, y):
    d = ray(x, y)
    world = camera+d*(-camera[2]/d[2])
    return unfitted(world)


plants = {"left": ground_plant(161, 651), "right": ground_plant(335, 625)}
foot_names = []
lower_names = json.loads((OUT / "primary-08-build.json").read_text())["remappedLowerLegObjects"]
for name in lower_names:
    ob = bpy.data.objects[name]
    label = ob["anatomical_side"]
    sign = -1 if label == "left" else 1
    root = plants[label]
    is_foot = bool(re.search("plantar|articulated covers|keeled talon", str(ob.get("source_object", name)), re.I))
    if is_foot:
        foot_names.append(name)
    for vertex in ob.data.vertices:
        p = unfitted(vertex.co)
        z = p[2]
        t = max(0., (z-.50)/.33)
        old_center = np.array([sign*(.278-.008*t), .005-.225*t])
        new_center = root[:2]*(1-t)+np.array([sign*.30, -.10])*t
        foot_weight = 1. if is_foot else max(0., min(1., (.22-z)/(.22-.105)))
        d = p[:2]-old_center
        d *= [1+.25*foot_weight, 1+.22*foot_weight]
        angle = math.radians(-5 if label == "left" else -25)*foot_weight
        d = np.array([[math.cos(angle), -math.sin(angle)],
                      [math.sin(angle), math.cos(angle)]])@d
        p[:2] = new_center+d
        if z > .105 and not is_foot:
            p[2] = .105+(z-.105)/.395*.425 if z <= .50 else z+.03
        result = list(fitted(p))
        if abs(result[2]) < 1e-7:
            result[2] = 0.  # roundoff only; feet never lowered below ground
        vertex.co = result
    ob.data.update()
pivots = {}
for label, sign in (("left", -1), ("right", 1)):
    hip, knee = Vector((sign*.30, .43, 1.04)), Vector((sign*.30, -.10, .86))
    pivots[label] = {"hip": fitted(hip), "knee": fitted(knee),
                     "ankle": fitted((*plants[label][:2], .53)),
                     "plant": fitted(plants[label])}
    for offset, radius, depth in ((0, .075, .035), (.018, .063, .010), (.024, .04, .010)):
        c = hip+Vector((sign*offset, 0, 0))
        cylinder("V2 primary | "+label+" covered lateral pivot "+str(offset),
                 fitted(c-Vector((depth/2, 0, 0))), fitted(c+Vector((depth/2, 0, 0))),
                 radius*scale, label, "hip")
    axis = (knee-hip).normalized()
    u = Vector((1, 0, 0));u = (u-axis*u.dot(axis)).normalized()
    v = axis.cross(u).normalized()
    cylinder("V2 primary | "+label+" forward thigh core", fitted(hip), fitted(knee),
             .085*scale, label, "thigh")
    for j in range(4):
        offset = .085*(math.cos(j*math.tau/4)*u+math.sin(j*math.tau/4)*v)
        cylinder("V2 primary | "+label+" thick thigh bundle "+str(j),
                 fitted(hip+offset), fitted(knee+offset), .055*scale, label, "thigh")

# A true thick domed side shield, not an image-plane card. Outline controls
# reference the near-side trace, then are mirrored anatomically before fitting.
wing_pixels = [(242,205),(264,238),(270,278),(253,326),(229,371),
               (200,411),(169,440),(145,458),(140,432),(143,410),
               (147,386),(129,392),(108,400),(96,392),(88,377),
               (92,350),(105,321),(121,289),(139,258),(166,231),
               (191,215),(217,207)]
wing_yz = []
plane_x = fitted((-.34, 0, 0))[0]
for x, y in wing_pixels:
    d = ray(x, y)
    world = camera+d*((plane_x-camera[0])/d[0])
    wing_yz.append(unfitted(world)[1:])
outline = []
for a, b in zip(wing_yz, wing_yz[1:]+wing_yz[:1]):
    outline.extend([a+(b-a)*t/4 for t in range(4)])
center = np.mean(outline, axis=0)
for label, sign in (("left", -1), ("right", 1)):
    rings = []
    for fraction, dome in ((.025,.085),(.42,.078),(.80,.045),(1.,0),(.80,-.018),(.42,-.025),(.025,-.025)):
        rings.append([fitted((sign*(.34+dome), *(center+(yz-center)*fraction))) for yz in outline])
    wing = shell("V2 primary | "+label+" deep scalloped domed shield",
                 "wing."+label, rings, clay, label)
    bm = bmesh.new();bm.from_mesh(wing.data)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(wing.data);bm.free();wing.data.update()
objects = [o for o in scene.objects if o.type == "MESH"]
feet = [v.co.z for o in objects if o.get("v2_region") == "legs-feet" for v in o.data.vertices]
assert min(feet) >= 0 and min(feet) < 1e-6, min(feet)
keel = [unfitted(v.co)[2] for v in body.data.vertices if unfitted(v.co)[1] <= 0]
assert min(keel) >= 1.04, min(keel)
scene["v2_stage"] = "08c local silhouette; owner continuation gate NOT CLEARED"
bpy.context.view_layer.update()
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(OUT / "primary-08c.blend"), compress=True)
bpy.ops.object.select_all(action="DESELECT")
for ob in objects:
    ob.select_set(True)
bpy.context.view_layer.objects.active = body
bpy.ops.export_scene.gltf(
    filepath=str(OUT / "primary-08c.glb"), export_format="GLB", use_selection=True,
    export_animations=False, export_cameras=False, export_lights=False,
    export_extras=True, export_apply=True,
    export_copyright="MurderBird © OverKill Hill P³. All rights reserved.")
files = [{"path": str((OUT / ("primary-08c"+s)).relative_to(ROOT)),
          "bytes": (OUT / ("primary-08c"+s)).stat().st_size,
          "sha256": sha(OUT / ("primary-08c"+s))} for s in (".blend", ".glb")]
candidate = {"schemaVersion": 1, "id": "forms-primary-08c",
             "label": "08c deep body and grounded feet — silhouette gate NOT CLEARED",
             "era": "builder", **files[1], "source": "v2/model/blockout/build-primary-08c.py",
             "transform": "identity", "pose": "Same baked similarity as fit-only; local silhouette edits, ground Z=0"}
(OUT.parent / "primary-08c.json").write_text(json.dumps(candidate, indent=2)+"\n")
receipt = {"status": "UNREVIEWED / silhouette gate NOT CLEARED", "files": files,
           "donorSha256": fit_receipt["donorSha256"],
           "parentInput": {"path": str(PARENT.relative_to(ROOT)), "sha256": PIN},
           "helperInput": {"path": str(HELPER.relative_to(ROOT)), "sha256": sha(HELPER)},
           "sourceSha256": sha(Path(__file__)), "meshCount": len(objects),
           "alignmentOnlyMeasurementSha256": sha(measurement),
           "similarity": fit_receipt["similarity"], "torsoGuidesBeforeSimilarity": profile,
           "pivots": pivots, "wingOutlinePixels": wing_pixels,
           "lowerLegObjects": lower_names, "enlargedFootObjects": foot_names,
           "footChange": {"widthFactor": 1.25, "lengthFactor": 1.22,
                          "yawDegrees": {"left": -5, "right": -25}, "heightFactor": 1},
           "metrics": {"minimumFootZ": min(feet), "forwardKeelMinimumZ": fitted((0,0,min(keel)))[2],
                       "hipPivotZ": fitted((0,0,1.04))[2],
                       "torsoTopZ": fitted((0,0,1.51))[2],
                       "rearCoveringBottomZ": fitted((0,0,.78))[2],
                       "hipFractionDownTorso": (1.51-1.04)/(1.51-.78)},
           "preserved": ["98 exact aligned head meshes", "1984 exact aligned neck vertices",
                         "no change to frozen similarity, camera, ground or trace",
                         "no tail", "anatomical left/right identities"],
           "limitations": ["Torso can occlude the original lower collar without moving neck vertices",
                           "Trace-guided shield has physical curvature/thickness; judge all eight angles",
                           "Leg meshes are static shape proxies, not functioning or fitted machinery",
                           "Asymmetric plants match the authority view; no bilateral stance claim",
                           "No layering, material finish or silhouette acceptance"]}
(OUT / "primary-08c-build.json").write_text(json.dumps(receipt, indent=2)+"\n")
print("LOCAL_RECEIPT_WRITTEN", OUT / "primary-08c-build.json", flush=True)
