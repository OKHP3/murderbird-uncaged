"""Offline PBR laboratory, NOT character or frozen-camera comparison evidence.

Creates temporary test spheres only. Never opens or edits character geometry.
Uses a single unchanged test camera/layout for the two lighting samples.
"""
import importlib.util
import json
import math
from pathlib import Path

import bpy
from mathutils import Vector

HERE = Path(__file__).resolve().parent
OUT = HERE / "outputs"


def load(name):
    spec = importlib.util.spec_from_file_location(name, HERE / f"{name}.py")
    result = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(result)
    return result


def main():
    shaders, maps = load("shaders"), load("maps")
    config = json.loads((HERE / "surface-spec.json").read_text())
    contract = json.loads((HERE.parents[2] / "v2/compare/contract.json").read_text())
    targets = [OUT / f"swatches-{lighting}.png" for lighting in ("neutral", "exhibit")]
    if any(p.exists() for p in targets):
        raise FileExistsError("Preserve the existing laboratory renders")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 12
    scene.cycles.use_denoising = False
    scene.view_settings.view_transform = "AgX"
    scene.render.resolution_x = 1440
    scene.render.resolution_y = 640
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    regions = list(config["regions"])
    eras = list(config["eras"])
    for row, era in enumerate(eras):
        for column, region in enumerate(regions):
            bpy.ops.mesh.primitive_uv_sphere_add(
                segments=32, ring_count=16, radius=.145,
                location=((column-3.5)*.39, 0, (1-row)*.43))
            ob = bpy.context.object
            ob.name = f"TEST SPHERE ONLY | {era} | {region}"
            ob.data.materials.append(shaders.make_material(era, region, OUT / "maps-01"))
            for face in ob.data.polygons:
                face.use_smooth = True
            # Sphere UVs repeat 4x2; editable height never displaces the sphere.
            for uv in ob.data.uv_layers.active.data:
                uv.uv.x *= 4
                uv.uv.y *= 2
    bpy.ops.object.camera_add(location=(0, -5, 0), rotation=(math.pi/2, 0, 0))
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = 3.35
    scene.camera = camera
    lights = []
    for name in ("key", "fill"):
        data = bpy.data.lights.new(name, "SUN")
        data.angle = .15
        ob = bpy.data.objects.new(name, data)
        scene.collection.objects.link(ob)
        lights.append(ob)
    scene.world = bpy.data.worlds.new("Swatch laboratory world")
    scene.world.use_nodes = True
    files = []
    for lighting, path in zip(("neutral", "exhibit"), targets):
        cfg = contract["lights"][lighting]
        # The named W2 palette is reused, not its renderer calibration:
        # Blender sun/world is NOT Three directional + hemisphere equivalence.
        background = scene.world.node_tree.nodes.get("Background")
        background.inputs["Color"].default_value = (*[shaders.srgb_linear(v) for v in (55, 61, 65)], 1)
        background.inputs["Strength"].default_value = .65 if lighting == "neutral" else .28
        for ob, name in zip(lights, ("key", "fill")):
            color, power, x, y, z = cfg[name]
            rgb = [int(color[i:i+2], 16) for i in (1, 3, 5)]
            ob.data.color = [shaders.srgb_linear(v) for v in rgb]
            ob.data.energy = power
            direction = Vector((x, -z, y))
            ob.rotation_euler = (-direction).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = str(path)
        bpy.ops.render.render(write_still=True)
        files.append({"path": str(path.relative_to(HERE.parents[2])), "sha256": maps.sha(path),
                      "bytes": path.stat().st_size})
    receipt = {
        "status": "LABORATORY SWATCHES ONLY; no bird, likeness or frozen-camera gain evidence",
        "rows": eras, "columns": regions,
        "camera": {"type": "ORTHO", "scale": 3.35, "location": [0, -5, 0]},
        "files": files, "sourceSha256": maps.sha(__file__),
        "mapsReceiptSha256": maps.sha(OUT / "maps-01/maps-receipt.json"),
        "shaderSha256": maps.sha(HERE / "shaders.py"),
        "limits": ["Temporary UV spheres are fixtures, not replacement character geometry",
                   "Lighting borrows the W2 palette, not cross-renderer exposure calibration",
                   "Normals/roughness are inspectable here; character coverage remains untested"],
    }
    with (OUT / "swatches-receipt.json").open("x") as f:
        f.write(json.dumps(receipt, indent=2)+"\n")
    print("SWATCH_RECEIPT_WRITTEN", flush=True)


if __name__ == "__main__":
    main()
