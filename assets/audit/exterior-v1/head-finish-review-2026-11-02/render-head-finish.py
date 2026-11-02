"""Render the current era-specific head finishes from the combined GLB.

Run from the repository root with Blender 4.4+:
  blender -b --python assets/audit/exterior-v1/head-finish-review-2026-11-02/render-head-finish.py

The script imports the exported exterior without changing geometry or saving a
model. It isolates only the head, bill and optic regions for each era.
"""
import hashlib
import json
from pathlib import Path

import bpy
from mathutils import Vector


ROOT = Path(__file__).resolve().parents[4]
OUT = Path(__file__).resolve().parent
MODEL = ROOT / "assets/models/uncaged-exterior-v1/murderbird-exterior-v1.glb"
REFERENCE = ROOT / "context/threads/assets/murderbird-camera-series-2026-09-05/murderbird-owner-preferred-july-reference.png"
REFERENCE_CROP = OUT / "july-head-only-reference-crop.png"
REGIONS = {"head", "bill", "optic"}
ERAS = ("maker", "mechanic", "builder")


def sha256(path):
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def make_reference_crop():
    """Validate the preserved head-only crop from the earlier owner review."""
    expected_crop_sha256 = (
        "d74420e3d7fedf32a660789b2b987a34a533e5b62f7758df4d566fd4fc1d7d7f"
    )
    if not REFERENCE.exists() or not REFERENCE_CROP.exists():
        raise RuntimeError("The July reference and preserved head crop are required")
    actual_crop_sha256 = sha256(REFERENCE_CROP)
    if actual_crop_sha256 != expected_crop_sha256:
        raise RuntimeError("The preserved July head crop does not match its recorded hash")
    image = bpy.data.images.load(str(REFERENCE_CROP), check_existing=False)
    dimensions = [int(image.size[0]), int(image.size[1])]
    bpy.data.images.remove(image)
    return {
        "path": str(REFERENCE_CROP.relative_to(ROOT)),
        "source": str(REFERENCE.relative_to(ROOT)),
        "sourceSha256": sha256(REFERENCE),
        "cropSha256": actual_crop_sha256,
        "dimensions": dimensions,
        "provenance": "preserved crop from the earlier owner review",
        "scope": "crown, optic, cheek and hooked bill; body, perch and long train excluded",
    }


def add_area_light(scene, name, target, offset, energy, size):
    data = bpy.data.lights.new(name, "AREA")
    data.energy = energy
    data.shape = "DISK"
    data.size = size
    light = bpy.data.objects.new(name, data)
    scene.collection.objects.link(light)
    light.location = target + Vector(offset)
    light.rotation_euler = (target - light.location).to_track_quat("-Z", "Y").to_euler()
    return light


def set_up_render(scene, target):
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 32
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 900
    scene.render.resolution_y = 900
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.film_transparent = False
    scene.view_settings.view_transform = "AgX"

    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes.get("Background")
    background.inputs["Color"].default_value = (0.35, 0.35, 0.35, 1)
    background.inputs["Strength"].default_value = 0.7

    # The same neutral authoring light arrangement used by the exterior PBR
    # proof: broad white key, fill and rear/rim area lights.
    add_area_light(scene, "Neutral large key", target, (-3, -4, 3.2), 700, 4)
    add_area_light(scene, "Neutral large fill", target, (3, -1, 1.8), 450, 3)
    add_area_light(scene, "Neutral rear", target, (1, 3, 3.0), 550, 3)

    camera_data = bpy.data.cameras.new("Head finish comparison camera")
    camera = bpy.data.objects.new("Head finish comparison camera", camera_data)
    scene.collection.objects.link(camera)
    camera_data.type = "ORTHO"
    camera_data.ortho_scale = 0.88
    scene.camera = camera
    return camera


def render_view(scene, camera, target, era, view, offset):
    camera.location = target + Vector(offset)
    camera.rotation_euler = (target - camera.location).to_track_quat("-Z", "Y").to_euler()
    filename = f"{era}-head-finish-{view}.png"
    path = OUT / filename
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)
    return str(path.relative_to(ROOT))


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    crop = make_reference_crop()
    bpy.ops.import_scene.gltf(filepath=str(MODEL))
    scene = bpy.context.scene
    mesh_objects = [obj for obj in scene.objects if obj.type == "MESH"]
    region_objects = [
        obj for obj in mesh_objects if obj.get("region") in REGIONS
    ]
    if not region_objects:
        raise RuntimeError("The exported GLB has no tagged head, bill or optic meshes")

    for obj in scene.objects:
        obj.hide_render = True

    # Fixed crop center is calculated from the current Builder head geometry.
    builder_objects = [
        obj
        for obj in region_objects
        if obj.get("exteriorEras") == "builder"
    ]
    if not builder_objects:
        raise RuntimeError("No Builder head meshes were found in the exported GLB")
    points = [
        obj.matrix_world @ Vector(corner)
        for obj in builder_objects
        for corner in obj.bound_box
    ]
    target = Vector(
        tuple((min(p[i] for p in points) + max(p[i] for p in points)) / 2 for i in range(3))
    )

    camera = set_up_render(scene, target)
    included = {}
    outputs = []
    for era in ERAS:
        era_objects = [
            obj
            for obj in region_objects
            if obj.get("exteriorEras") == era
        ]
        if not era_objects:
            raise RuntimeError(f"No head meshes found for exterior era {era}")
        for obj in era_objects:
            obj.hide_render = False
        included[era] = {
            "meshCount": len(era_objects),
            "regions": sorted({obj.get("region") for obj in era_objects}),
            "meshNames": sorted(obj.name for obj in era_objects),
        }
        for view, offset in (
            ("side", (-4, 0, 0.18)),
            ("three-quarter", (-3.7, -4.4, 0.65)),
        ):
            outputs.append(render_view(scene, camera, target, era, view, offset))
        for obj in era_objects:
            obj.hide_render = True

    receipt = {
        "status": "rendered-from-current-combined-glb; visual assessment recorded separately",
        "sourceModel": str(MODEL.relative_to(ROOT)),
        "sourceModelSha256": sha256(MODEL),
        "sourceReference": crop,
        "render": {
            "blenderVersion": bpy.app.version_string,
            "engine": "Cycles CPU, 32 samples, denoising",
            "resolution": [900, 900],
            "colorManagement": "AgX",
            "lighting": "neutral exterior authoring arrangement: 700/450/550 W white disk area key/fill/rear lights; neutral gray world at 0.7 strength",
            "camera": "orthographic, 0.88 m scale; fixed side and three-quarter head-local offsets",
            "targetWorld": [round(v, 6) for v in target],
            "isolatedRegions": sorted(REGIONS),
        },
        "eras": included,
        "outputs": outputs,
        "geometryDecision": "No source or exported geometry changed; these images assess finish and presentation only.",
        "limits": [
            "The source reference is an illustrated perspective image; comparison is qualitative, not dimensional.",
            "Only the head, bill and optic regions are shown; the neck transition and whole-character context are not assessed.",
            "The exported GLB is the current exterior proposal and does not by itself establish owner acceptance of the complete exterior.",
        ],
    }
    receipt_path = OUT / "render-receipt.json"
    receipt_path.write_text(json.dumps(receipt, indent=2) + "\n")
    print("HEAD_FINISH_REVIEW", json.dumps(receipt, indent=2))


if __name__ == "__main__":
    main()
