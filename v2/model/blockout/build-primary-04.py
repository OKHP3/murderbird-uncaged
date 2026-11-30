"""Owner-directed S-neck, forward barrel and compact rump silhouette checkpoint.

Open the pinned primary-03 native with --disable-autoexec --python-exit-code 1.
Never changes donors, previous candidates, camera locks or root model files.
"""
import hashlib
import json
import math
from pathlib import Path

import bpy

ROOT = Path(__file__).resolve().parents[3]
OUT = Path(__file__).resolve().parent / "outputs"
PARENT = OUT / "primary-03.blend"
PARENT_PIN = "b56affa40a01078faeee6b0676b8c43a09afd50428fa4a62a39c59a063ba6d69"
DONOR_PIN = "019949c70a8aaff3314244b5fc222d9332dcaf23a24ff208576d52791395ae95"
if Path(bpy.data.filepath).resolve() != PARENT or hashlib.sha256(PARENT.read_bytes()).hexdigest() != PARENT_PIN:
    raise RuntimeError("Requires exact preserved primary-03 native")
if any((OUT / ("primary-04" + suffix)).exists() for suffix in (".blend", ".glb")):
    raise RuntimeError("Preserve the existing iteration; do not overwrite")
scene = bpy.context.scene
body = next(o for o in scene.objects if o.get("v2_regions") == "breast,neck")
dark = body.data.materials[0]
clay = next(o for o in scene.objects if o.get("v2_region") == "head").data.materials[0]
bpy.data.objects.remove(body, do_unlink=True)


def samples(rows, steps=6):
    result = []
    for i, (a, b) in enumerate(zip(rows[:-1], rows[1:])):
        h = b[0] - a[0]
        slopes = []
        for k in range(1, len(a)):
            d = (b[k] - a[k]) / h
            prev = (a[k] - rows[i-1][k]) / (a[0] - rows[i-1][0]) if i else d
            nxt = ((rows[i+2][k] - b[k]) / (rows[i+2][0] - b[0])
                   if i+2 < len(rows) else d)
            slopes.append((2*prev*d/(prev+d) if prev*d > 0 else 0,
                           2*nxt*d/(nxt+d) if nxt*d > 0 else 0))
        for j in range(steps):
            t = j / steps
            result.append([a[0]+h*t] + [
                (2*t**3-3*t*t+1)*a[k] + (t**3-2*t*t+t)*h*slopes[k-1][0] +
                (-2*t**3+3*t*t)*b[k] + (t**3-t*t)*h*slopes[k-1][1]
                for k in range(1, len(a))])
    return result+[rows[-1]]


def loft(name, region, guides, material):
    rows = samples(guides)
    segments = 64
    vertices, faces = [], []
    for z, y, rx, ry in rows:
        for j in range(segments):
            a = j*math.tau/segments
            vertices.append((rx*math.sin(a), y-ry*math.cos(a), z))
    for i in range(len(rows)-1):
        for j in range(segments):
            a = i*segments+j
            b = i*segments+(j+1) % segments
            faces.append((a, b, b+segments, a+segments))
    faces.extend((tuple(reversed(range(segments))),
                  tuple(range(len(vertices)-segments, len(vertices)))))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    ob = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(ob)
    mesh.materials.append(material)
    for p in mesh.polygons:
        p.use_smooth = True
    ob["v2_region"] = region
    return ob


# Increasing height: fuller posterior low in the body, forward upper chest,
# then a rearward cervical sweep and forward return beneath the skull.
guides = [
    (.59, .07, .065, .10), (.68, .09, .215, .27),
    (.82, .09, .31, .38), (.98, .045, .37, .44),
    (1.13, -.04, .38, .45), (1.27, -.11, .34, .43),
    (1.36, -.15, .26, .34), (1.43, -.10, .20, .25),
    (1.53, .005, .157, .18), (1.63, .025, .145, .16),
    (1.73, -.005, .14, .16), (1.84, -.105, .138, .155),
    (1.95, -.185, .14, .15)]
body = loft("V2 primary | forward barrel and compound S neck", "breast", guides, dark)
body["v2_regions"] = "breast,neck"
body["neck_boundary_z"] = 1.40
regions = body.data.attributes.new(name="v2_neck_region", type="INT", domain="FACE")
for p in body.data.polygons:
    regions.data[p.index].value = int(
        sum(body.data.vertices[i].co.z for i in p.vertices)/len(p.vertices) > 1.40)

# A short birdlike caudal mass, not a long dinosaur tail or a feather layer.
tail_guides = [(.70, .61, .025, .04), (.77, .52, .13, .12),
               (.88, .41, .21, .18), (.99, .32, .22, .17),
               (1.06, .27, .12, .12)]
loft("V2 primary | compact rump and tail blockout", "tail", tail_guides, clay)

head_count = 0
for ob in scene.objects:
    region = ob.get("v2_region", "")
    if region == "head":
        head_count += 1
        for v in ob.data.vertices:
            # Preserve the hooked donor geometry; recover some distal reach.
            v.co.y -= .06 + .08*max(0, -.40-v.co.y)
            v.co.z += .08
        ob.data.update()
    elif region.startswith("wing."):
        side = -1 if ob["anatomical_side"] == "left" else 1
        for v in ob.data.vertices:
            v.co.x += side*.04
            v.co.y -= .025
        ob.data.update()
    if ob.type == "MESH":
        ob["v2_stage"] = "primary-04: silhouette only; NOT ACCEPTED"
if head_count != 98:
    raise RuntimeError("Unexpected inherited head inventory")
scene["v2_stage"] = "primary-04: UNREVIEWED; compound S neck and whole-body correction"
scene["v2_owner_direction"] = "Longer compound S neck; fuller forward barrel chest; compact rear counterbalance"
bpy.context.view_layer.update()
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(OUT / "primary-04.blend"), compress=True)
bpy.ops.object.select_all(action="DESELECT")
objects = [o for o in scene.objects if o.type == "MESH"]
for ob in objects:
    ob.select_set(True)
bpy.context.view_layer.objects.active = body
bpy.ops.export_scene.gltf(
    filepath=str(OUT / "primary-04.glb"), export_format="GLB", use_selection=True,
    export_animations=False, export_cameras=False, export_lights=False,
    export_extras=True, export_apply=True,
    export_copyright="MurderBird © OverKill Hill P³. All rights reserved.")
files = []
for p in (OUT / "primary-04.blend", OUT / "primary-04.glb"):
    files.append({"path": str(p.relative_to(ROOT)), "bytes": p.stat().st_size,
                  "sha256": hashlib.sha256(p.read_bytes()).hexdigest()})
candidate = {"schemaVersion": 1, "id": "forms-primary-04",
             "label": "Compound S neck and barrel 04 — UNREVIEWED / NOT ACCEPTED",
             "era": "builder", **files[1], "source": "v2/model/blockout/build-primary-04.py",
             "transform": "identity", "pose": "Static native default frame 0; no animation"}
(OUT.parent / "primary-04.json").write_text(json.dumps(candidate, indent=2)+"\n")
receipt = {
    "status": "UNREVIEWED / silhouette continuation gate NOT CLEARED",
    "files": files, "donorSha256": DONOR_PIN,
    "parentInput": {"path": str(PARENT.relative_to(ROOT)), "sha256": PARENT_PIN},
    "sourceSha256": hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
    "meshCount": len(objects), "nativeFrame": scene.frame_current,
    "bodyGuides": guides, "tailGuides": tail_guides,
    "correction": {"headRise": .08, "headForward": .06, "distalBillStretch": .08,
                   "billStretchThresholdY": -.40, "wingLateral": .04, "wingForward": .025},
    "preserved": ["Legs and feet exactly unchanged", "Diagnostic materials",
                  "Anatomical wing identities", "Frozen camera contract", "Native identity roots"],
    "limitations": ["Visible mass only, not verified physical balance",
                    "No layers, repair seam, rigging, era finish or final likeness approval",
                    "Total height increases without fitting or camera edits"]}
(OUT / "primary-04-build.json").write_text(json.dumps(receipt, indent=2)+"\n")
print("PRIMARY_RECEIPT_WRITTEN", OUT / "primary-04-build.json", flush=True)
