"""Checkpoint 08: whole-body proportions, preserving the exact head and neck.

Static silhouette only. The lower posterior flank is not the raised front
belly/keel; both bounds are reported rather than conflated.
"""
import hashlib
import json
import math
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parents[3]
OUT = Path(__file__).resolve().parent / "outputs"
PARENT = OUT / "primary-07.blend"
PARENT_PIN = "13b32df56ada6491ff3ac7d6e973019ec88d25eed5ee08cdc25913cd3869b0a0"
ART_PIN = "bdeb8dae5034609a502d737afaf6e648bf6e95d95f3121b031b657c6595b84ef"
DONOR_PIN = "019949c70a8aaff3314244b5fc222d9332dcaf23a24ff208576d52791395ae95"
if Path(bpy.data.filepath).resolve() != PARENT or hashlib.sha256(PARENT.read_bytes()).hexdigest() != PARENT_PIN:
    raise RuntimeError("Requires exact preserved primary-07 native")
if hashlib.sha256((ROOT / "public/social-preview.png").read_bytes()).hexdigest() != ART_PIN:
    raise RuntimeError("Owner art changed")
if any((OUT / ("primary-08"+s)).exists() for s in (".blend", ".glb")):
    raise RuntimeError("Never overwrite a checkpoint")
scene = bpy.context.scene
old_body = next(o for o in scene.objects if o.get("v2_regions") == "breast,neck")
dark = old_body.data.materials[0]
clay = next(o for o in scene.objects if o.get("v2_region") == "head").data.materials[0]
# Preserve the existing neck and junction rings exactly, not a recreated loft.
neck_rings = []
for i in range(0, len(old_body.data.vertices), 64):
    ring = [tuple(v.co) for v in old_body.data.vertices[i:i+64]]
    if ring[0][2] >= 1.38-1e-6:
        neck_rings.append(ring)
previous = json.loads((OUT / "primary-07-build.json").read_text())
retired_upper = {r["name"] for r in previous["transformedObjects"]}
retired = []
for ob in list(scene.objects):
    if (ob == old_body or ob.name in retired_upper or
            ob.get("v2_region") in ("wing.left", "wing.right", "pelvis", "rear-bustle")):
        retired.append(ob.name)
        bpy.data.objects.remove(ob, do_unlink=True)


def samples(rows, steps=6):
    result = []
    for i, (a, b) in enumerate(zip(rows[:-1], rows[1:])):
        h = b[0]-a[0]
        slopes = []
        for k in range(1, len(a)):
            d = (b[k]-a[k])/h
            prev = (a[k]-rows[i-1][k])/(a[0]-rows[i-1][0]) if i else d
            nxt = ((rows[i+2][k]-b[k])/(rows[i+2][0]-b[0]) if i+2 < len(rows) else d)
            slopes.append((2*prev*d/(prev+d) if prev*d > 0 else 0,
                           2*nxt*d/(nxt+d) if nxt*d > 0 else 0))
        for j in range(steps):
            t = j/steps
            result.append([a[0]+h*t]+[
                (2*t**3-3*t*t+1)*a[k]+(t**3-2*t*t+t)*h*slopes[k-1][0]+
                (-2*t**3+3*t*t)*b[k]+(t**3-t*t)*h*slopes[k-1][1]
                for k in range(1, len(a))])
    return result+[rows[-1]]


def shell(name, region, rings, material, side=None):
    vertices = [v for ring in rings for v in ring]
    n = len(rings[0])
    faces = []
    for i in range(len(rings)-1):
        for j in range(n):
            a, b = i*n+j, i*n+(j+1) % n
            faces.append((a, b, b+n, a+n))
    faces.extend((tuple(reversed(range(n))), tuple(range(len(vertices)-n, len(vertices)))))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    ob = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(ob)
    mesh.materials.append(material)
    for p in mesh.polygons:
        p.use_smooth = True
    ob["v2_region"] = region
    if side:
        ob["anatomical_side"] = side
    return ob


# Broad upper chest, tapered lower front. Only the compact posterior covering
# continues below the hip: front/keel (Y<=0) starts above the pivot.
profile = [(.78, .13, .27, .07), (.88, .12, .30, .13),
           (.99, .10, .32, .18), (1.04, .055, .33, .23),
           (1.09, -.26, .32, .28), (1.18, -.46, .30, .35),
           (1.27, -.53, .28, .39), (1.33, -.45, .28, .33),
           (1.38, -.35, .28, .25)]
body_rings = []
for z, front, back, rx in samples(profile)[:-1]:
    cy, ry = (front+back)/2, (back-front)/2
    body_rings.append([(rx*math.sin(j*math.tau/64), cy-ry*math.cos(j*math.tau/64), z)
                       for j in range(64)])
body = shell("V2 primary | upper-chest taper and raised keel", "breast",
             body_rings+neck_rings, dark)
body["v2_regions"] = "breast,neck,pelvis,rear-bustle"
body["neck_boundary_z"] = 1.40
regions = body.data.attributes.new(name="v2_neck_region", type="INT", domain="FACE")
for p in body.data.polygons:
    regions.data[p.index].value = int(sum(body.data.vertices[i].co.z for i in p.vertices)/len(p.vertices) > 1.40)


def leg_map(z):
    if z <= .105:
        return z, 0
    if z <= .285:
        t = (z-.105)/(.285-.105)
        return .105+t*(.50-.105), -.07*t
    t = (z-.285)/(.59-.285)
    return .50+t*(.83-.50), -.07-.16*t


lower_names = []
for ob in scene.objects:
    if ob.type != "MESH" or ob.get("v2_region") != "legs-feet":
        continue
    side = -1 if "left" in str(ob.get("source_object", "")).lower() else 1
    if not any(s in str(ob.get("source_object", "")).lower() for s in ("left", "right")):
        raise RuntimeError("Unidentified inherited leg side")
    for v in ob.data.vertices:
        new_z, dy = leg_map(v.co.z)
        v.co.x += side*.103
        v.co.y += dy
        v.co.z = new_z
    ob.data.update()
    ob["anatomical_side"] = "left" if side < 0 else "right"
    lower_names.append(ob.name)


def cylinder(name, start, end, radius, side, subregion):
    a, b = Vector(start), Vector(end)
    axis = b-a
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=radius, depth=axis.length,
                                      location=(a+b)/2)
    ob = bpy.context.object
    ob.name = name
    ob.rotation_euler = axis.to_track_quat("Z", "Y").to_euler()
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    ob.data.materials.append(clay)
    for p in ob.data.polygons:
        p.use_smooth = len(p.vertices) == 4
    ob["v2_region"] = "legs-feet"
    ob["anatomical_side"] = side
    ob["v2_leg_subregion"] = subregion
    ob["visual_only"] = "Static mass proxy; not functional piston or articulation"
    return ob


pivots = {}
for label, sign in (("left", -1), ("right", 1)):
    hip, knee = Vector((sign*.28, .14, 1.03)), Vector((sign*.27, -.22, .83))
    pivots[label] = {"hip": list(hip), "knee": list(knee),
                     "ankle": [sign*(.175+.103), .005, .50]}
    for offset, radius, depth in ((0, .10, .055), (.026, .087, .012), (.033, .051, .015)):
        center = hip+Vector((sign*offset, 0, 0))
        cylinder("V2 primary | "+label+" tucked hip "+str(offset),
                 center-Vector((depth/2, 0, 0)), center+Vector((depth/2, 0, 0)),
                 radius, label, "hip")
    axis = (knee-hip).normalized()
    u = Vector((1, 0, 0))
    u = (u-axis*u.dot(axis)).normalized()
    v = axis.cross(u).normalized()
    cylinder("V2 primary | "+label+" thigh core", hip, knee, .078, label, "thigh")
    for j in range(4):
        offset = .08*(math.cos(j*math.tau/4)*u+math.sin(j*math.tau/4)*v)
        cylinder("V2 primary | "+label+" thigh bundle "+str(j),
                 hip+offset, knee+offset, .05, label, "thigh")
    # Scalloped outer contour only; no feather/shingle surfaces before the gate.
    guides = [(.55, .30, .006, .015, .26), (.62, .27, .025, .045, .30),
              (.75, .19, .065, .11, .33), (.91, .10, .08, .20, .35),
              (1.10, .015, .10, .27, .35), (1.26, -.03, .095, .29, .32),
              (1.36, -.03, .06, .23, .28), (1.43, -.01, .012, .07, .24)]
    rings = []
    for z, cy, rx, ry, cx in samples(guides):
        ring = []
        amp = .014*math.sin(math.pi*(z-.55)/(1.43-.55))**2
        for j in range(64):
            a = j*math.tau/64
            scallop = amp*(.5+.5*math.cos((z-.55)*math.tau/.105))*max(0, -math.cos(a))**4
            ring.append((sign*cx+rx*math.sin(a), cy-ry*math.cos(a)+scallop, z))
        rings.append(ring)
    shell("V2 primary | "+label+" scalloped down-back shield", "wing."+label, rings, clay, label)

for ob in scene.objects:
    if ob.type == "MESH":
        ob["v2_stage"] = "primary-08: whole-body silhouette; NOT ACCEPTED"
scene["v2_stage"] = "primary-08: UNREVIEWED; torso/hips/thighs/legs/wings unfrozen"
scene["v2_owner_direction"] = "Checkpoint 08: match public/social-preview.png silhouette; head/beak/neck fixed"
bpy.context.view_layer.update()
objects = [o for o in scene.objects if o.type == "MESH"]
head = [o for o in objects if o.get("v2_region") == "head"]
total_height = max(v.co.z for o in objects for v in o.data.vertices)
front_keel_min = min(v.co.z for v in body.data.vertices if v.co.y <= 0 and v.co.z < 1.4)
metrics = {"totalHeight": total_height, "frontKeelMinimumZ": front_keel_min,
           "posteriorFlankMinimumZ": .78, "hipPivotZ": 1.03,
           "frontKeelToToeFraction": front_keel_min/total_height,
           "wholeBodyMinimumToToeFraction": .78/total_height,
           "hipDownTorsoFraction": (1.40-1.03)/(1.40-.78),
           "torsoMaxWidth": .78, "thighBundleDiameter": .26,
           "thighToTorsoWidth": .26/.78, "ankleZ": .50, "wingTipZ": .55}
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(OUT / "primary-08.blend"), compress=True)
bpy.ops.object.select_all(action="DESELECT")
for ob in objects:
    ob.select_set(True)
bpy.context.view_layer.objects.active = body
bpy.ops.export_scene.gltf(
    filepath=str(OUT / "primary-08.glb"), export_format="GLB", use_selection=True,
    export_animations=False, export_cameras=False, export_lights=False,
    export_extras=True, export_apply=True,
    export_copyright="MurderBird © OverKill Hill P³. All rights reserved.")
files = []
for p in (OUT / "primary-08.blend", OUT / "primary-08.glb"):
    files.append({"path": str(p.relative_to(ROOT)), "bytes": p.stat().st_size,
                  "sha256": hashlib.sha256(p.read_bytes()).hexdigest()})
candidate = {"schemaVersion": 1, "id": "forms-primary-08",
             "label": "Whole-body proportion checkpoint 08 — UNREVIEWED / NOT ACCEPTED",
             "era": "builder", **files[1], "source": "v2/model/blockout/build-primary-08.py",
             "transform": "identity", "pose": "Static native default frame 0; no animation"}
(OUT.parent / "primary-08.json").write_text(json.dumps(candidate, indent=2)+"\n")
receipt = {"status": "UNREVIEWED / silhouette gate NOT CLEARED", "files": files,
           "donorSha256": DONOR_PIN,
           "parentInput": {"path": str(PARENT.relative_to(ROOT)), "sha256": PARENT_PIN},
           "visualAuthority": {"path": "public/social-preview.png", "sha256": ART_PIN},
           "sourceSha256": hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
           "meshCount": len(objects), "nativeFrame": scene.frame_current, "metrics": metrics,
           "pivots": pivots, "torsoGuides": profile, "retiredObjects": retired,
           "remappedLowerLegObjects": lower_names,
           "preserved": ["Exact head/beak", "Exact original neck rings at/above 1.38",
                         "Foot shape below Z=.105, translated laterally only",
                         "Diagnostic materials", "No tail", "Identity roots", "Frozen cameras"],
           "limitations": ["Front keel and lowest posterior flank have different heights; both are reported",
                           "Hip containment must be judged in fixed views, not assumed from anchors",
                           "New thigh bundle is a static mass proxy, not a working mechanism",
                           "Scalloped wing outline only, no layered surfaces or finish"]}
(OUT / "primary-08-build.json").write_text(json.dumps(receipt, indent=2)+"\n")
print("PRIMARY_RECEIPT_WRITTEN", OUT / "primary-08-build.json", flush=True)
