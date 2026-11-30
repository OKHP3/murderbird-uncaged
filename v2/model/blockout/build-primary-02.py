"""Second immutable silhouette iteration: continuous breast/nape, fuller shield.

Run with the pinned First Choice donor, --disable-autoexec and
--python-exit-code 1. This script never overwrites an earlier iteration.
"""
import hashlib
import json
import math
from pathlib import Path

import bpy
from mathutils import Matrix

ROOT = Path(__file__).resolve().parents[3]
OUT = Path(__file__).resolve().parent / "outputs"
DONOR = ROOT / "atelier/delivery/first-choice.blend"
PIN = "019949c70a8aaff3314244b5fc222d9332dcaf23a24ff208576d52791395ae95"
if Path(bpy.data.filepath).resolve() != DONOR or hashlib.sha256(DONOR.read_bytes()).hexdigest() != PIN:
    raise RuntimeError("Requires the immutable pinned First Choice native")
if any((OUT / ("primary-02" + suffix)).exists() for suffix in (".blend", ".glb")):
    raise RuntimeError("Preserve the existing iteration; do not overwrite")
OUT.mkdir(parents=True, exist_ok=True)


def stock(name, color):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*color, 1)
    m.use_nodes = True
    p = m.node_tree.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value = (*color, 1)
    p.inputs["Metallic"].default_value = 0
    p.inputs["Roughness"].default_value = .78
    return m


CLAY = stock("primary neutral clay — not era finish", (.23, .26, .28))
DARK = stock("primary dark underbody — not era finish", (.055, .065, .075))
scene = bpy.context.scene
frame = scene.frame_current
bpy.context.view_layer.update()
dg = bpy.context.evaluated_depsgraph_get()
kept, retired = [], []
for ob in list(scene.objects):
    if ob.type != "MESH" or ob.hide_render or not ob.visible_get():
        continue
    region = str(ob.get("first_choice_region") or ob.get("fc_region") or
                 ob.get("cg1cRegion") or "untagged")
    if region not in ("head", "ground"):
        retired.append({"name": ob.name, "region": region})
        continue
    mesh = bpy.data.meshes.new_from_object(ob.evaluated_get(dg), depsgraph=dg)
    mesh.transform(ob.matrix_world)
    new = bpy.data.objects.new("V2 primary | " + ob.name, mesh)
    scene.collection.objects.link(new)
    new["v2_region"] = "head" if region == "head" else "legs-feet"
    new["source_object"] = ob.name
    mesh.materials.clear()
    mesh.materials.append(CLAY)
    for p in mesh.polygons:
        p.material_index = 0
    if region == "head":
        for v in mesh.vertices:
            x, y, z = v.co
            v.co.x = 1.08 * x
            # Still longer than the donor, less overextended than primary 01.
            v.co.y = y - .01 - .14 * max(0, -.33 - y)
            v.co.z = 1.65 + .94 * (z - 1.65) - .025
    kept.append(new)
for ob in list(bpy.data.objects):
    if ob not in kept:
        bpy.data.objects.remove(ob, do_unlink=True)
for ob in kept:
    ob.matrix_world = Matrix.Identity(4)


def samples(rows, steps=5):
    """Monotone cubic Hermite stations avoid both corners and spline overshoot."""
    result = []
    for i, (a, b) in enumerate(zip(rows[:-1], rows[1:])):
        h = b[0] - a[0]
        slopes = []
        for k in range(1, len(a)):
            d = (b[k] - a[k]) / h
            prev = (a[k] - rows[i-1][k]) / (a[0] - rows[i-1][0]) if i else d
            nxt = ((rows[i+2][k] - b[k]) / (rows[i+2][0] - b[0])
                   if i + 2 < len(rows) else d)
            m0 = 2 * prev * d / (prev + d) if prev * d > 0 else 0
            m1 = 2 * nxt * d / (nxt + d) if nxt * d > 0 else 0
            slopes.append((m0, m1))
        for j in range(steps):
            t = j / steps
            result.append([a[0] + h*t] + [
                (2*t**3-3*t*t+1)*a[k] + (t**3-2*t*t+t)*h*slopes[k-1][0] +
                (-2*t**3+3*t*t)*b[k] + (t**3-t*t)*h*slopes[k-1][1]
                for k in range(1, len(a))])
    return result + [rows[-1]]


def loft(name, region, guides, material, side=0):
    """Station=(z, centreY, halfX, halfY, centreX); continuous closed shell."""
    rows = samples(guides)
    segments = 64
    vs, fs = [], []
    for z, y, rx, ry, cx in rows:
        for j in range(segments):
            a = j * math.tau / segments
            vs.append((cx + rx*math.sin(a), y - ry*math.cos(a), z))
    for i in range(len(rows)-1):
        for j in range(segments):
            a = i*segments+j
            b = i*segments+(j+1) % segments
            fs.append((a, b, b+segments, a+segments))
    fs.extend((tuple(reversed(range(segments))),
               tuple(range(len(vs)-segments, len(vs)))))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vs, [], fs)
    mesh.update()
    ob = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(ob)
    mesh.materials.append(material)
    for p in mesh.polygons:
        p.use_smooth = True
    ob["v2_region"] = region
    ob["v2_stage"] = "primary-02 silhouette only; NOT ACCEPTED"
    if side:
        ob["anatomical_side"] = "left" if side < 0 else "right"
        ob["left_repair"] = "not detailed; unseen location remains a proposal"
    kept.append(ob)
    return ob


# One shell connects the lower barrel, shoulder, curved throat and nape. There
# is no horizontal torso cap or cylindrical collar ring between breast/head.
# Upper width decreases while the centre bends backwards beneath the occiput.
body = loft("V2 primary | continuous barrel and curved nape", "breast",
            [(.59, .03, .065, .10, 0), (.66, .025, .19, .235, 0),
             (.79, .015, .285, .32, 0), (.97, -.015, .33, .375, 0),
             (1.13, -.045, .335, .39, 0), (1.25, -.065, .305, .365, 0),
             (1.34, -.085, .245, .30, 0), (1.41, -.12, .19, .235, 0),
             (1.48, -.155, .16, .20, 0), (1.56, -.155, .15, .185, 0),
             (1.63, -.12, .15, .175, 0), (1.69, -.09, .145, .15, 0)], DARK)
body["v2_regions"] = "breast,neck"
body["neck_boundary_z"] = 1.37
# Named face attribute preserves regional identity without disconnected masses.
regions = body.data.attributes.new(name="v2_neck_region", type="INT", domain="FACE")
for p in body.data.polygons:
    regions.data[p.index].value = int(
        sum(body.data.vertices[i].co.z for i in p.vertices)/len(p.vertices) > 1.37)

# Upper shoulders blend into the trunk; shields become longer vertically and
# fuller at their forward roots, tapering beside (not behind) the lower belly.
for side, label in ((-1, "left"), (1, "right")):
    loft("V2 primary | " + label + " swept shield", "wing." + label,
         [(.76, .17, .018, .032, side*.245),
          (.84, .13, .055, .10, side*.285),
          (.97, .055, .095, .18, side*.32),
          (1.13, -.015, .12, .245, side*.325),
          (1.27, -.04, .12, .26, side*.30),
          (1.37, -.045, .09, .22, side*.265),
          (1.43, -.045, .045, .13, side*.235),
          (1.445, -.045, .012, .055, side*.22)], CLAY, side)

scene["v2_stage"] = "primary-02: UNREVIEWED; owner requested silhouette revision"
scene["v2_donor_sha256"] = PIN
scene["v2_scope"] = "static visible forms only; no era finish, rigging or engineering"
scene["v2_coordinate_policy"] = "native positions; standard Y-up glTF; no fit/recenter"
bpy.context.view_layer.update()
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(OUT / "primary-02.blend"), compress=True)
bpy.ops.object.select_all(action="DESELECT")
for ob in kept:
    ob.select_set(True)
bpy.context.view_layer.objects.active = kept[0]
bpy.ops.export_scene.gltf(
    filepath=str(OUT / "primary-02.glb"), export_format="GLB", use_selection=True,
    export_animations=False, export_cameras=False, export_lights=False,
    export_extras=True, export_apply=True,
    export_copyright="MurderBird © OverKill Hill P³. All rights reserved.")
files = []
for p in (OUT / "primary-02.blend", OUT / "primary-02.glb"):
    files.append({"path": str(p.relative_to(ROOT)), "bytes": p.stat().st_size,
                  "sha256": hashlib.sha256(p.read_bytes()).hexdigest()})
candidate = {"schemaVersion": 1, "id": "forms-primary-02",
             "label": "Revised silhouette 02 — UNREVIEWED / NOT ACCEPTED",
             "era": "builder", **files[1], "source": "v2/model/blockout/build-primary-02.py",
             "transform": "identity", "pose": f"Static native default frame {frame}; no animation"}
(OUT.parent / "primary-02.json").write_text(json.dumps(candidate, indent=2) + "\n")
receipt = {"status": "UNREVIEWED / silhouette continuation gate NOT CLEARED",
           "ownerDirection": "Revise the silhouette first",
           "files": files, "donorSha256": PIN, "nativeFrame": frame,
           "sourceSha256": hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
           "retiredObjects": retired, "meshCount": len(kept),
           "materialPolicy": "Same untextured clay and dark body as primary 01",
           "changes": ["Continuous breast-to-nape shell, no intersecting collar cap",
                       "Smoothed guide stations and flatter barrel",
                       "Head 30 mm higher and bill extension reduced from 27% to 14%",
                       "Swept shoulder roots and lower taper beside belly"],
           "limitations": ["No layers, asymmetric repair seam or era finishing",
                           "Head and feet retain inherited dense detail",
                           "No mechanical, artistic acceptance or performance claim"]}
(OUT / "primary-02-build.json").write_text(json.dumps(receipt, indent=2) + "\n")
print("PRIMARY_RECEIPT_WRITTEN", OUT / "primary-02-build.json", flush=True)
