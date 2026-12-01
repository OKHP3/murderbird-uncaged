"""Focused map and shader checks using Blender's existing Python runtime."""
import importlib.util
import json
import struct
import sys
import tempfile
import zlib
from pathlib import Path
from types import SimpleNamespace

import bpy
import numpy as np

HERE = Path(__file__).resolve().parent


def module(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    result = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(result)
    return result


maps = module("history_maps", HERE / "maps.py")
shaders = module("history_shaders", HERE / "shaders.py")
apply = module("history_apply", HERE / "apply-surfaces.py")


def decode_png(path):
    data = path.read_bytes()
    assert data[:8] == b"\x89PNG\r\n\x1a\n"
    width, height, depth, channels = struct.unpack(">IIBB", data[16:26])
    assert depth == 8 and channels == 2
    cursor, chunks = 8, []
    while cursor < len(data):
        length = struct.unpack(">I", data[cursor:cursor+4])[0]
        kind, value = data[cursor+4:cursor+8], data[cursor+8:cursor+8+length]
        crc = struct.unpack(">I", data[cursor+8+length:cursor+12+length])[0]
        assert zlib.crc32(kind + value) & 0xffffffff == crc
        if kind == b"IDAT":
            chunks.append(value)
        cursor += length + 12
    raw = np.frombuffer(zlib.decompress(b"".join(chunks)), dtype=np.uint8).reshape(height, width*3+1)
    assert np.all(raw[:, 0] == 0)
    return raw[:, 1:].reshape(height, width, 3)


def check():
    cfg = json.loads((HERE / "surface-spec.json").read_text())
    output = HERE / "outputs/maps-01"
    receipt_path = output / "maps-receipt.json"
    receipt = json.loads(receipt_path.read_text())
    assert receipt["sourceSha256"] == maps.sha(HERE / "maps.py")
    assert receipt["specSha256"] == maps.sha(HERE / "surface-spec.json")
    assert receipt["lookBibleSha256"] == maps.sha(HERE.parents[2] / "v2/reference/look-bible.md")
    assert receipt["cameraContractSha256"] == maps.sha(HERE.parents[2] / "v2/compare/contract.json")
    assert len(receipt["files"]) == 168
    seen = set()
    for file in receipt["files"]:
        assert file["path"] not in seen
        seen.add(file["path"])
        path = HERE.parents[2] / file["path"]
        assert maps.sha(path) == file["sha256"] and path.stat().st_size == file["bytes"]
        pixels = decode_png(path)
        assert pixels.shape == (receipt["size"], receipt["size"], 3)
        assert file["colorSpace"] == ("sRGB" if file["channel"] == "base-color" else "Non-Color")
    checked = 0
    for era in cfg["eras"]:
        for region in cfg["regions"]:
            sample = maps.generate(64, region, era, cfg)
            repeated = maps.generate(64, region, era, cfg)
            assert all(np.array_equal(sample[c], repeated[c]) for c in sample)
            assert set(sample) == set(maps.CHANNELS)
            assert int(sample["base-color"].max()) < 155, "No pale albedo reset"
            assert np.std(sample["height"]) > 1
            assert np.std(sample["roughness"]) > 1
            vector = sample["normal"].astype(float)/255*2-1
            assert np.max(np.abs(np.linalg.norm(vector, axis=2)-1)) < .015
            assert np.min(sample["normal"][:, :, 2]) >= 128
            for channel, index in (("ao", 0), ("roughness", 1), ("metallic", 2)):
                assert np.array_equal(sample["orm"][:, :, index], sample[channel][:, :, 0])
            mat = shaders.make_material(era, region, output)
            p = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
            assert p.inputs["Emission Strength"].default_value == 0
            assert all(n.type != "DISPLACEMENT" for n in mat.node_tree.nodes)
            assert p.inputs["Base Color"].is_linked
            assert p.inputs["Normal"].is_linked and p.inputs["Roughness"].is_linked and p.inputs["Metallic"].is_linked
            textures = [n for n in mat.node_tree.nodes if n.type == "TEX_IMAGE"]
            assert len(textures) == 3
            for texture in textures:
                assert texture.image.colorspace_settings.name == ("sRGB" if texture.name == "base-color" else "Non-Color")
            checked += 1
        optic = shaders.make_material(era, "optic", output)
        p = next(n for n in optic.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        emission = p.inputs["Emission Strength"].default_value
        assert emission == 0 if era != "builder" else 0 < emission < .5
    # All inherited map bytes must remain identical in Advanced.
    for region in ("head", "neck", "breast", "wings", "legs", "feet", "repair"):
        for channel in maps.CHANNELS:
            assert (output / f"mechanic/{region}-{channel}.png").read_bytes() == (
                output / f"builder/{region}-{channel}.png").read_bytes()
    repair = maps.generate(64, "repair", "mechanic", cfg)
    inherited = maps.generate(64, "wings", "mechanic", cfg)
    assert repair["roughness"].mean() > inherited["roughness"].mean()
    assert repair["metallic"].mean() < inherited["metallic"].mean()
    # Assert dark optics and left-only repair mapping on bounded fixtures,
    # without implying the missing native was inspected.
    class Object(dict):
        name = "left recessed spherical eye"
    eye = Object(v2_region="head")
    assert apply.region_for(eye, None, "maker") == "optic"
    repair_ob = Object(repair_seam_id="inherited-left-shoulder", anatomical_side="left")
    assert apply.region_for(repair_ob, None, "maker") == "wings"
    assert apply.region_for(repair_ob, None, "mechanic") == "repair"
    repair_ob["anatomical_side"] = "right"
    try:
        apply.region_for(repair_ob, None, "builder")
    except ValueError:
        pass
    else:
        raise AssertionError("Mirrored repair accepted")
    unknown = Object(v2_region="unknown")
    try:
        apply.region_for(unknown, None, "maker")
    except ValueError:
        pass
    else:
        raise AssertionError("Unknown region accepted")
    # Write-once generation and invalid dimensions must fail.
    with tempfile.TemporaryDirectory() as temp:
        existing = Path(temp)
        try:
            maps.build(64, existing)
        except FileExistsError:
            pass
        else:
            raise AssertionError("Existing map outputs overwritten")
        for size in (0, 63, 65, 4096):
            try:
                maps.build(size, existing / "never")
            except ValueError:
                pass
            else:
                raise AssertionError("Invalid map size accepted")
    result = {
        "status": "PASS map and shader tests; character application BLOCKED",
        "mapFilesVerified": len(receipt["files"]), "shaderSetsVerified": checked,
        "opticErasVerified": 3, "inheritedMapByteIdentity": True,
        "negativeCases": ["overwrite", "invalid sizes", "mirrored repair", "unknown region"],
        "sourceSha256": maps.sha(__file__), "mapsReceiptSha256": maps.sha(receipt_path),
        "shaderSha256": maps.sha(HERE / "shaders.py"),
        "applicationSha256": maps.sha(HERE / "apply-surfaces.py"),
        "limits": ["Shader tests use bounded fixtures, not the missing frozen bird",
                   "No exported whole-bird triangle or appearance equivalence established"],
    }
    path = HERE / "outputs/material-check.json"
    with path.open("x") as f:
        f.write(json.dumps(result, indent=2)+"\n")
    print("MATERIAL_CHECK_RECEIPT_WRITTEN", path, flush=True)


if __name__ == "__main__":
    check()
