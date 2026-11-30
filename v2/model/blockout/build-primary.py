"""Static look-first derivative; never saves over the donor.

blender --background --disable-autoexec atelier/delivery/first-choice.blend \
  --python-exit-code 1 --python v2/model/blockout/build-primary.py

Native geometry is Z-up, forward -Y. The standard glTF exporter converts to
Y-up. No camera fitting, root normalization, rigging or finishing is performed.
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
OUT.mkdir(parents=True, exist_ok=True)
if (OUT / "primary-01.blend").exists() or (OUT / "primary-01.glb").exists():
    raise RuntimeError("Iteration exists; preserve it rather than overwrite")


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
# Evaluate the donor's recorded default rest frame, not an animation sample.
frame = scene.frame_current
bpy.context.view_layer.update()
dg = bpy.context.evaluated_depsgraph_get()
kept, retired = [], []
for ob in list(scene.objects):
    if ob.type != "MESH" or ob.hide_render or not ob.visible_get():
        continue
    region = str(ob.get("first_choice_region") or ob.get("fc_region") or
                 ob.get("cg1cRegion") or "untagged")
    # Keep the authored head identity and planted legs/feet. New common masses
    # replace all prior torso/wing/neck surfaces in this derivative only.
    if region not in ("head", "ground"):
        retired.append({"name": ob.name, "region": region})
        continue
    mesh = bpy.data.meshes.new_from_object(ob.evaluated_get(dg), depsgraph=dg)
    mesh.transform(ob.matrix_world)
    new = bpy.data.objects.new("V2 primary | " + ob.name, mesh)
    scene.collection.objects.link(new)
    new["v2_region"] = "head" if region == "head" else "legs-feet"
    new["source_object"] = ob.name
    new.data.materials.clear()
    new.data.materials.append(CLAY)
    for poly in mesh.polygons:
        poly.material_index = 0
    if region == "head":
        # Flatten the high crown slightly; lower the entire heavy head. Stretch
        # only the forward bill zone continuously to avoid detached trim.
        for v in mesh.vertices:
            x, y, z = v.co
            v.co.x = 1.08 * x
            v.co.y = y - .025 - .27 * max(0, -.33 - y)
            v.co.z = 1.65 + .94 * (z - 1.65) - .055
    kept.append(new)
# Remove originals, their animation/parents and all fixture objects only from
# the in-memory derivative; no donor is saved or its data modified.
for ob in list(bpy.data.objects):
    if ob not in kept:
        bpy.data.objects.remove(ob, do_unlink=True)
for ob in kept:
    ob.matrix_world = Matrix.Identity(4)


def loft(name, region, stations, material, cx=0, segments=64):
    """Editable closed ring loft: station=(height, centreY, halfX, halfY)."""
    vs, fs = [], []
    for z, y, rx, ry in stations:
        for j in range(segments):
            a = j * math.tau / segments
            vs.append((cx + rx * math.sin(a), y - ry * math.cos(a), z))
    for i in range(len(stations) - 1):
        for j in range(segments):
            a = i * segments + j
            b = i * segments + (j + 1) % segments
            fs.append((a, b, b + segments, a + segments))
    fs.extend((tuple(reversed(range(segments))),
               tuple(range(len(vs) - segments, len(vs)))))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vs, [], fs)
    mesh.update()
    ob = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(ob)
    mesh.materials.append(material)
    for p in mesh.polygons:
        p.use_smooth = True
    ob["v2_region"] = region
    ob["v2_stage"] = "primary silhouette only; NOT ACCEPTED"
    kept.append(ob)
    return ob


# Barrel stations are deliberately not a sphere or a lattice of breast bricks.
# The broad upper breast flows down into a substantial belly above the legs.
loft("V2 primary | continuous barrel underbody", "breast",
     [(.57, .025, .06, .10), (.64, .005, .19, .23),
      (.76, -.015, .28, .32), (.94, -.045, .325, .385),
      (1.12, -.065, .34, .415), (1.29, -.065, .31, .395),
      (1.40, -.07, .245, .31), (1.47, -.095, .14, .20)], DARK)
loft("V2 primary | short curved collar", "neck",
     [(1.31, -.17, .18, .20), (1.39, -.18, .175, .195),
      (1.47, -.16, .17, .18), (1.54, -.145, .16, .165),
      (1.61, -.13, .15, .145), (1.65, -.12, .125, .12)], CLAY)
# Compact forward shields: tip remains beside the belly, not a rear train.
for side, label in ((-1, "left"), (1, "right")):
    wing = loft("V2 primary | " + label + " compact shield", "wing." + label,
                [(.83, .15, .022, .045), (.91, .10, .07, .12),
                 (1.03, .035, .108, .205), (1.18, -.03, .12, .25),
                 (1.31, -.055, .105, .235), (1.40, -.06, .07, .17),
                 (1.44, -.06, .025, .07)], CLAY, cx=side * .305)
    wing["anatomical_side"] = label
    wing["left_repair"] = "not detailed; topology/location remains a proposal"

scene["v2_stage"] = "primary-01: UNREVIEWED silhouette checkpoint"
scene["v2_donor_sha256"] = PIN
scene["v2_scope"] = "static visible forms only; no materials, rigging or engineering acceptance"
scene["v2_coordinate_policy"] = "native positions, glTF standard Y-up conversion; no fit/recenter"
bpy.context.view_layer.update()
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(OUT / "primary-01.blend"), compress=True)
bpy.ops.object.select_all(action="DESELECT")
for ob in kept:
    ob.select_set(True)
bpy.context.view_layer.objects.active = kept[0]
bpy.ops.export_scene.gltf(
    filepath=str(OUT / "primary-01.glb"), export_format="GLB",
    use_selection=True, export_animations=False, export_cameras=False,
    export_lights=False, export_extras=True, export_apply=True,
    export_copyright="MurderBird © OverKill Hill P³. All rights reserved.")
files = []
for p in (OUT / "primary-01.blend", OUT / "primary-01.glb"):
    files.append({"path": str(p.relative_to(ROOT)), "bytes": p.stat().st_size,
                  "sha256": hashlib.sha256(p.read_bytes()).hexdigest()})
glb = files[1]
candidate = {"schemaVersion": 1, "id": "forms-primary-01",
             "label": "Primary silhouette 01 — UNREVIEWED / NOT ACCEPTED",
             "era": "builder", **glb, "source": "v2/model/blockout/build-primary.py",
             "transform": "identity", "pose": f"Static native default frame {frame}; no animation"}
(OUT.parent / "primary-01.json").write_text(json.dumps(candidate, indent=2) + "\n")
receipt = {"status": "UNREVIEWED / silhouette continuation gate NOT CLEARED",
           "files": files, "donorSha256": PIN, "nativeFrame": frame,
           "sourceSha256": hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
           "retiredObjects": retired, "meshCount": len(kept),
           "materialPolicy": "Untextured diagnostic clay and dark underbody; not material finishing",
           "limitations": ["Donor fixtures removed explicitly; this changes the non-bird silhouette",
                           "Head/feet retain donor secondary detail; new torso/neck/wing are blockouts",
                           "No automatic likeness score or owner approval",
                           "No mechanical fit, articulation or real stability claim"]}
(OUT / "primary-01-build.json").write_text(json.dumps(receipt, indent=2) + "\n")
print("PRIMARY_RECEIPT_WRITTEN", OUT / "primary-01-build.json", flush=True)
