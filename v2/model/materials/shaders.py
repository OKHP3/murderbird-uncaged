"""Blender/glTF-compatible materials. No mesh construction or displacement."""
import json
from pathlib import Path

import bpy

HERE = Path(__file__).resolve().parent


def srgb_linear(value):
    x = value / 255
    return x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4


def make_material(era, region, directory):
    spec = json.loads((HERE / "surface-spec.json").read_text())
    mat = bpy.data.materials.new(f"history.{era}.{region}")
    mat.use_nodes = True
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    nodes.clear()
    output = nodes.new("ShaderNodeOutputMaterial")
    output.location = (650, 0)
    p = nodes.new("ShaderNodeBsdfPrincipled")
    p.location = (350, 0)
    p.inputs["Emission Strength"].default_value = 0
    links.new(p.outputs["BSDF"], output.inputs["Surface"])
    mat["era"] = era
    mat["surface_region"] = region
    mat["status"] = "PROPOSAL; no artistic acceptance"
    if region == "optic":
        cfg = spec["eras"][era]
        rgba = (*[srgb_linear(v) for v in cfg["opticSrgb"]], 1)
        p.inputs["Base Color"].default_value = rgba
        p.inputs["Metallic"].default_value = .25
        p.inputs["Roughness"].default_value = .24
        p.inputs["Emission Color"].default_value = rgba
        p.inputs["Emission Strength"].default_value = cfg["opticEmission"]
        mat.diffuse_color = rgba
        return mat
    textures = {}
    for row, channel in enumerate(("base-color", "normal", "orm")):
        path = Path(directory) / era / f"{region}-{channel}.png"
        if not path.is_file():
            raise FileNotFoundError(path)
        texture = nodes.new("ShaderNodeTexImage")
        texture.name = channel
        texture.location = (-650, 200-row*300)
        texture.image = bpy.data.images.load(str(path), check_existing=True)
        texture.image.colorspace_settings.name = "sRGB" if channel == "base-color" else "Non-Color"
        texture.extension = "REPEAT"
        texture.interpolation = "Linear"
        textures[channel] = texture
    links.new(textures["base-color"].outputs["Color"], p.inputs["Base Color"])
    normal = nodes.new("ShaderNodeNormalMap")
    normal.location = (-50, -150)
    normal.space = "TANGENT"
    normal.inputs["Strength"].default_value = spec["normalStrength"]
    links.new(textures["normal"].outputs["Color"], normal.inputs["Color"])
    links.new(normal.outputs["Normal"], p.inputs["Normal"])
    split = nodes.new("ShaderNodeSeparateColor")
    split.mode = "RGB"
    split.location = (-250, -450)
    links.new(textures["orm"].outputs["Color"], split.inputs["Color"])
    links.new(split.outputs["Green"], p.inputs["Roughness"])
    links.new(split.outputs["Blue"], p.inputs["Metallic"])
    # Recognized by Blender's stock glTF exporter; avoids baking AO into albedo.
    group = bpy.data.node_groups.get("glTF Material Output")
    if group is None:
        group = bpy.data.node_groups.new("glTF Material Output", "ShaderNodeTree")
        group.interface.new_socket(name="Occlusion", in_out="INPUT", socket_type="NodeSocketFloat")
        group.nodes.new("NodeGroupInput")
    ao = nodes.new("ShaderNodeGroup")
    ao.node_tree = group
    ao.location = (100, -450)
    links.new(split.outputs["Red"], ao.inputs["Occlusion"])
    return mat
