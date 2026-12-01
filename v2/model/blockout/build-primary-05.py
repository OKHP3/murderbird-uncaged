"""Tailless silhouette correction from exact primary 04; static visible forms."""
import hashlib
import json
import math
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[3]
OUT = Path(__file__).resolve().parent / "outputs"
PARENT = OUT / "primary-04.blend"
PARENT_PIN = "155788ab25124cf9a6880ab68994688880aa0f9b5c23cb5d5d46153e2b71ee78"
DONOR_PIN = "019949c70a8aaff3314244b5fc222d9332dcaf23a24ff208576d52791395ae95"
if Path(bpy.data.filepath).resolve() != PARENT or hashlib.sha256(PARENT.read_bytes()).hexdigest() != PARENT_PIN:
    raise RuntimeError("Requires exact preserved primary-04 native")
if any((OUT / ("primary-05"+s)).exists() for s in (".blend", ".glb")):
    raise RuntimeError("Preserve the existing iteration; do not overwrite")
scene = bpy.context.scene
tail = [o for o in scene.objects if o.get("v2_region") == "tail"]
if len(tail) != 1:
    raise RuntimeError("Expected one rejected appendage")
for ob in tail:
    mesh = ob.data
    bpy.data.objects.remove(ob, do_unlink=True)
    if mesh.users == 0:
        bpy.data.meshes.remove(mesh)


body = next(o for o in scene.objects if o.get("v2_regions") == "breast,neck")
dark = body.data.materials[0]
bpy.data.objects.remove(body, do_unlink=True)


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


# (z, frontY, backY, halfWidth); constant posterior spine across the chest.
profile = [(.59, -.10, .24, .10), (.70, -.25, .30, .27),
           (.84, -.40, .30, .34), (.98, -.53, .30, .38),
           (1.13, -.57, .30, .39), (1.27, -.52, .30, .35),
           (1.38, -.40, .30, .27), (1.44, -.11, .29, .20),
           (1.56, .09, .41, .15), (1.66, .20, .50, .14),
           (1.77, .19, .49, .14), (1.85, .12, .42, .14),
           (1.91, .065, .365, .14)]
vertices, faces = [], []
for z, front, back, rx in samples(profile):
    center, ry = (front+back)/2, (back-front)/2
    for j in range(64):
        angle = j*math.tau/64
        vertices.append((rx*math.sin(angle), center-ry*math.cos(angle), z))
for i in range(len(vertices)//64-1):
    for j in range(64):
        a, b = i*64+j, i*64+(j+1) % 64
        faces.append((a, b, b+64, a+64))
faces.extend((tuple(reversed(range(64))), tuple(range(len(vertices)-64, len(vertices)))))
mesh = bpy.data.meshes.new("V2 primary | D keel and coiled long neck")
mesh.from_pydata(vertices, [], faces)
mesh.update()
body = bpy.data.objects.new("V2 primary | D keel and coiled long neck", mesh)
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
clay = head[0].data.materials[0]
for ob in head:
    for v in ob.data.vertices:
        v.co.y += .40
        v.co.z -= .04
    ob.data.update()


def housing(name, region, center, dimensions, bevel):
    # Broad blunt solid housing proxy, not an appendage or engineered assembly.
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = Vector(tuple(v.co[i]*dimensions[i]+center[i] for i in range(3)))
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=3, affect="EDGES")
    bm.normal_update()
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    ob = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(ob)
    mesh.materials.append(clay)
    ob["v2_region"] = region
    ob["role"] = "Static visual housing only; no engineering or functional mechanism"
    return ob


pelvis = housing("V2 primary | broad reinforced pelvis blockout", "pelvis",
                 (0, .10, .84), (.68, .50, .32), .035)
bustle = housing("V2 primary | low integrated rear bustle", "rear-bustle",
                 (0, .38, .77), (.58, .28, .26), .035)
bustle["motion_policy"] = "Rigid with pelvis; does not swing; no tail"
pelvis["visual_intent"] = "Dense structural core; plating and bracing deferred until silhouette gate"
for ob in scene.objects:
    if ob.type == "MESH":
        ob["v2_stage"] = "primary-05: tailless silhouette only; NOT ACCEPTED"
scene["v2_stage"] = "primary-05: UNREVIEWED; tailless upright biped"
scene["v2_owner_direction"] = "No tail; low bustle, reinforced pelvis, D chest and long S-coiled neck with head back above hips"
scene["v2_balance_scope"] = "Owner-defined active balance fiction; static study implements no motors, dynamics or thrust"
bpy.context.view_layer.update()
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(OUT / "primary-05.blend"), compress=True)
bpy.ops.object.select_all(action="DESELECT")
objects = [o for o in scene.objects if o.type == "MESH"]
for ob in objects:
    ob.select_set(True)
bpy.context.view_layer.objects.active = body
bpy.ops.export_scene.gltf(
    filepath=str(OUT / "primary-05.glb"), export_format="GLB", use_selection=True,
    export_animations=False, export_cameras=False, export_lights=False,
    export_extras=True, export_apply=True,
    export_copyright="MurderBird © OverKill Hill P³. All rights reserved.")
files = []
for p in (OUT / "primary-05.blend", OUT / "primary-05.glb"):
    files.append({"path": str(p.relative_to(ROOT)), "bytes": p.stat().st_size,
                  "sha256": hashlib.sha256(p.read_bytes()).hexdigest()})
candidate = {"schemaVersion": 1, "id": "forms-primary-05",
             "label": "Tailless upright biped 05 — UNREVIEWED / NOT ACCEPTED",
             "era": "builder", **files[1], "source": "v2/model/blockout/build-primary-05.py",
             "transform": "identity", "pose": "Static native default frame 0; no animation"}
(OUT.parent / "primary-05.json").write_text(json.dumps(candidate, indent=2)+"\n")
receipt = {
    "status": "UNREVIEWED / silhouette continuation gate NOT CLEARED",
    "files": files, "donorSha256": DONOR_PIN,
    "parentInput": {"path": str(PARENT.relative_to(ROOT)), "sha256": PARENT_PIN},
    "sourceSha256": hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
    "meshCount": len(objects), "nativeFrame": scene.frame_current,
    "removedRegions": ["tail"], "addedRegions": ["pelvis", "rear-bustle"],
    "correction": {"bodyProfileZFrontBackHalfWidth": profile,
                   "headRearward": .40, "headLowering": .04,
                   "pelvisCentre": [0, .10, .84], "pelvisDimensions": [.68, .50, .32],
                   "bustleCentre": [0, .38, .77], "bustleDimensions": [.58, .28, .26]},
    "preserved": ["Legs/feet", "Wing shapes and identities", "Bill shape",
                  "Diagnostic materials", "Frozen camera contract", "Identity roots"],
    "limitations": ["Housings imply visible mass, not actual density or load capacity",
                    "No physical balance, motors, propulsion, micro-adjustments or animation",
                    "No layers, asymmetric seam, era finish or final likeness approval"]}
(OUT / "primary-05-build.json").write_text(json.dumps(receipt, indent=2)+"\n")
print("PRIMARY_RECEIPT_WRITTEN", OUT / "primary-05-build.json", flush=True)
