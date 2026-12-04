"""Reference-led gentle neck and concealed bustle; static silhouette only."""
import hashlib
import json
import math
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[3]
OUT = Path(__file__).resolve().parent / "outputs"
PARENT = OUT / "primary-05.blend"
PARENT_PIN = "8f90494796001b55bab3299398d029a9f6fcad6e31604380e95ecb492a48d262"
DONOR_PIN = "019949c70a8aaff3314244b5fc222d9332dcaf23a24ff208576d52791395ae95"
ART = ROOT / "public/social-preview.png"
ART_PIN = "bdeb8dae5034609a502d737afaf6e648bf6e95d95f3121b031b657c6595b84ef"
if Path(bpy.data.filepath).resolve() != PARENT or hashlib.sha256(PARENT.read_bytes()).hexdigest() != PARENT_PIN:
    raise RuntimeError("Requires exact preserved primary-05 native")
if hashlib.sha256(ART.read_bytes()).hexdigest() != ART_PIN:
    raise RuntimeError("Owner source-of-truth image changed")
if any((OUT / ("primary-06"+s)).exists() for s in (".blend", ".glb")):
    raise RuntimeError("Preserve the existing iteration; do not overwrite")
scene = bpy.context.scene
old_body = next(o for o in scene.objects if o.get("v2_regions") == "breast,neck")
dark = old_body.data.materials[0]
bpy.data.objects.remove(old_body, do_unlink=True)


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


# The rear mass is an integral lower-body contour, not an external appendage.
# Chest spine stays flat; neck has a gentle rear sweep and forward return.
profile = [(.59, -.10, .20, .10), (.70, -.25, .38, .28),
           (.84, -.39, .34, .34), (.98, -.49, .28, .36),
           (1.13, -.52, .28, .37), (1.27, -.49, .28, .34),
           (1.38, -.35, .28, .25), (1.45, -.265, .28, .205),
           (1.54, -.185, .245, .175), (1.63, -.135, .215, .155),
           (1.72, -.165, .175, .15), (1.81, -.175, .125, .145)]
rows = samples(profile)
vertices, faces = [], []
for z, front, back, rx in rows:
    center, ry = (front+back)/2, (back-front)/2
    for j in range(64):
        angle = j*math.tau/64
        vertices.append((rx*math.sin(angle), center-ry*math.cos(angle), z))
for i in range(len(rows)-1):
    for j in range(64):
        a, b = i*64+j, i*64+(j+1) % 64
        faces.append((a, b, b+64, a+64))
faces.extend((tuple(reversed(range(64))), tuple(range(len(vertices)-64, len(vertices)))))
mesh = bpy.data.meshes.new("V2 primary | reference D chest and gentle S neck")
mesh.from_pydata(vertices, [], faces)
mesh.update()
body = bpy.data.objects.new("V2 primary | reference D chest and gentle S neck", mesh)
scene.collection.objects.link(body)
mesh.materials.append(dark)
for p in mesh.polygons:
    p.use_smooth = True
body["v2_region"] = "breast"
body["v2_regions"] = "breast,neck"
body["neck_boundary_z"] = 1.40
regions = mesh.attributes.new(name="v2_neck_region", type="INT", domain="FACE")
for p in mesh.polygons:
    regions.data[p.index].value = int(sum(mesh.vertices[i].co.z for i in p.vertices)/len(p.vertices) > 1.40)

head = [o for o in scene.objects if o.get("v2_region") == "head"]
assert len(head) == 98
for ob in head:
    for v in ob.data.vertices:
        v.co.y -= .24
        v.co.z -= .10
    ob.data.update()

# Retain only concealed generic mass proxies, not exposed suitcases or machines.
housing_specs = {
    "pelvis": ((0, .10, .84), (.68, .50, .32), (0, .06, .87), (.42, .28, .20)),
    "rear-bustle": ((0, .38, .77), (.58, .28, .26), (0, .22, .79), (.30, .12, .16))}
for ob in scene.objects:
    region = ob.get("v2_region")
    if region in housing_specs:
        old_center, old_size, center, size = housing_specs[region]
        for v in ob.data.vertices:
            v.co = Vector(tuple((v.co[i]-old_center[i])*size[i]/old_size[i]+center[i]
                                for i in range(3)))
        ob.data.update()
        ob["visual_intent"] = "Concealed mass proxy beneath continuous rear body; no engineered internals"
    if ob.type == "MESH":
        ob["v2_stage"] = "primary-06: reference-led silhouette only; NOT ACCEPTED"
scene["v2_stage"] = "primary-06: UNREVIEWED; image over prose, gentle S and concealed bustle"
scene["v2_owner_direction"] = "public/social-preview.png wins over text; short thick gentle S neck, hidden bustle, no tail"
scene["v2_reference_art_sha256"] = ART_PIN
bpy.context.view_layer.update()
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(OUT / "primary-06.blend"), compress=True)
bpy.ops.object.select_all(action="DESELECT")
objects = [o for o in scene.objects if o.type == "MESH"]
for ob in objects:
    ob.select_set(True)
bpy.context.view_layer.objects.active = body
bpy.ops.export_scene.gltf(
    filepath=str(OUT / "primary-06.glb"), export_format="GLB", use_selection=True,
    export_animations=False, export_cameras=False, export_lights=False,
    export_extras=True, export_apply=True,
    export_copyright="MurderBird © OverKill Hill P³. All rights reserved.")
files = []
for p in (OUT / "primary-06.blend", OUT / "primary-06.glb"):
    files.append({"path": str(p.relative_to(ROOT)), "bytes": p.stat().st_size,
                  "sha256": hashlib.sha256(p.read_bytes()).hexdigest()})
candidate = {"schemaVersion": 1, "id": "forms-primary-06",
             "label": "Reference gentle S and hidden bustle 06 — UNREVIEWED / NOT ACCEPTED",
             "era": "builder", **files[1], "source": "v2/model/blockout/build-primary-06.py",
             "transform": "identity", "pose": "Static native default frame 0; no animation"}
(OUT.parent / "primary-06.json").write_text(json.dumps(candidate, indent=2)+"\n")
receipt = {
    "status": "UNREVIEWED / silhouette continuation gate NOT CLEARED",
    "files": files, "donorSha256": DONOR_PIN,
    "parentInput": {"path": str(PARENT.relative_to(ROOT)), "sha256": PARENT_PIN},
    "visualAuthority": {"path": "public/social-preview.png", "sha256": ART_PIN,
                        "precedence": "Image wins over text"},
    "sourceSha256": hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
    "meshCount": len(objects), "nativeFrame": scene.frame_current,
    "bodyProfileZFrontBackHalfWidth": profile,
    "correction": {"headForward": .24, "headLowering": .10, "housingSpecs": housing_specs},
    "preserved": ["No tail", "Bill/head shape", "Wings and anatomical side identities",
                  "Legs/feet", "Diagnostic materials", "Frozen camera contract", "Identity roots"],
    "limitations": ["No layers, seam, material finish or acceptance",
                    "No active control, strike rig, propulsion or engineering",
                    "Internal housings are generic mass proxies only",
                    "Text head/wing ratios not forced over the source image"]}
(OUT / "primary-06-build.json").write_text(json.dumps(receipt, indent=2)+"\n")
print("PRIMARY_RECEIPT_WRITTEN", OUT / "primary-06-build.json", flush=True)
