"""Deterministic map authoring; run with Blender's bundled NumPy, no install.

blender -b --factory-startup --python-exit-code 1 --python \
  v2/model/materials/maps.py -- --size 512

Outputs are write-once, ignored and deployment-excluded. This does NOT read,
rebuild or claim to finish the missing frozen character.
"""
import argparse
import hashlib
import json
import struct
import sys
import zlib
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
CHANNELS = ("base-color", "normal", "roughness", "metallic", "ao", "height", "orm")


def sha(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def png_bytes(pixels):
    """Small RGB8 PNG writer, avoiding new imaging dependencies."""
    data = np.ascontiguousarray(pixels, dtype=np.uint8)
    h, w, c = data.shape
    assert c == 3

    def chunk(kind, value):
        return (struct.pack(">I", len(value)) + kind + value
                + struct.pack(">I", zlib.crc32(kind + value) & 0xffffffff))

    scan = b"".join(b"\0" + row.tobytes() for row in data)
    return (b"\x89PNG\r\n\x1a\n"
            + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(scan, 9)) + chunk(b"IEND", b""))


def field(size, seed):
    """Periodic multiscale field; identical seed preserves inherited history."""
    rng = np.random.default_rng(seed)
    y, x = np.mgrid[:size, :size] * (2 * np.pi / size)
    noise = np.zeros((size, size), dtype=np.float64)
    # Integral frequencies make opposite tile boundaries periodic.
    for frequency, weight in ((2, .35), (5, .24), (13, .18), (31, .10)):
        for _ in range(3):
            kx, ky = rng.integers(1, frequency + 1, 2)
            noise += weight / 3 * np.sin(kx*x + ky*y + rng.uniform(0, 2*np.pi))
    return np.clip(.5 + noise, 0, 1)


def generate(size, region, era, spec):
    cfg = spec["regions"][region]
    seed = cfg["seed"]
    grain = field(size, seed)
    mineral = field(size, seed + 100)
    pits = np.clip((.44 - grain) * 3.8, 0, 1)
    # Bounded finish variation, not fake geometric edge masks.
    rub = np.clip((grain - .64) * 3, 0, 1)
    inherited = era != "maker" and region != "upgrade"
    coverage = np.clip((mineral - .26) * 1.65, 0, 1)
    coverage *= spec["eras"][era]["patinaCoverage"] if inherited else 0
    repair = region == "repair" and inherited
    bronze = np.array(cfg["bronze"], dtype=float)
    patina = np.array(cfg["patina"], dtype=float)
    if repair:
        bronze = np.array([44, 43, 39], dtype=float)
        coverage = np.clip(.35 + mineral * .72, 0, .98)
    base = bronze[None, None, :] * (1 - coverage[:, :, None])
    base += patina[None, None, :] * coverage[:, :, None]
    base *= (.85 + grain[:, :, None] * .26)
    base += rub[:, :, None] * np.array([14, 11, 5])
    rough = np.clip(cfg["roughness"] + coverage * .26 + pits * .09 - rub * .10, .25, .96)
    metal = np.clip(.87 - coverage * (.77 if repair else .65) - pits * .06, .04, .95)
    # No constructed cavity/edge line: only micro-pitting relief.
    height = np.clip(.55 + (grain - .5) * .35 - pits * (.32 if inherited else .13), 0, 1)
    ao = np.clip(1 - pits * (.30 if inherited else .12), .60, 1)
    # Image rows increase downward. Green points along +UV V (OpenGL/glTF).
    physical = height * cfg["relief"]
    step = spec["tileMetres"] / size
    dx = (np.roll(physical, -1, 1) - np.roll(physical, 1, 1)) / (2 * step)
    dv = (np.roll(physical, 1, 0) - np.roll(physical, -1, 0)) / (2 * step)
    normal = np.stack((-dx, -dv, np.ones_like(dx)), axis=2)
    normal /= np.linalg.norm(normal, axis=2)[:, :, None]

    def scalar(a):
        return np.repeat(np.rint(a*255).astype(np.uint8)[:, :, None], 3, axis=2)

    maps = {
        "base-color": np.rint(np.clip(base, 0, 255)).astype(np.uint8),
        "normal": np.rint((normal*.5 + .5)*255).astype(np.uint8),
        "roughness": scalar(rough), "metallic": scalar(metal),
        "ao": scalar(ao), "height": scalar(height),
        "orm": np.rint(np.stack((ao, rough, metal), axis=2)*255).astype(np.uint8),
    }
    return maps


def build(size, output):
    if size < 64 or size > 2048 or size & (size - 1):
        raise ValueError("Size must be a power of two from 64 to 2048")
    if output.exists():
        raise FileExistsError(f"Preserve frozen output rather than overwrite: {output}")
    spec_path = HERE / "surface-spec.json"
    spec = json.loads(spec_path.read_text())
    output.mkdir(parents=True)
    files, stats = [], []
    for era in spec["eras"]:
        for region in spec["regions"]:
            maps = generate(size, region, era, spec)
            for channel, pixels in maps.items():
                path = output / era / f"{region}-{channel}.png"
                path.parent.mkdir(exist_ok=True)
                path.write_bytes(png_bytes(pixels))
                files.append({"path": str(path.relative_to(ROOT)), "bytes": path.stat().st_size,
                              "sha256": sha(path), "era": era, "region": region,
                              "channel": channel, "colorSpace": "sRGB" if channel == "base-color" else "Non-Color"})
            stats.append({"era": era, "region": region,
                          "baseSrgbMin": int(maps["base-color"].min()),
                          "baseSrgbMax": int(maps["base-color"].max()),
                          "roughnessMean": float(maps["roughness"][:, :, 0].mean()/255),
                          "metallicMean": float(maps["metallic"][:, :, 0].mean()/255)})
    receipt = {
        "schemaVersion": 1, "status": "MAPS ONLY; frozen character unavailable; no whole-bird gain claimed",
        "size": size, "sourceSha256": sha(__file__), "specSha256": sha(spec_path),
        "lookBibleSha256": sha(ROOT / "v2/reference/look-bible.md"),
        "cameraContractSha256": sha(ROOT / "v2/compare/contract.json"),
        "files": files, "statistics": stats, "limits": spec["limits"],
    }
    (output / "maps-receipt.json").write_text(json.dumps(receipt, indent=2) + "\n")
    print(f"MAP_RECEIPT_WRITTEN {output / 'maps-receipt.json'} ({len(files)} maps)", flush=True)
    return receipt


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else sys.argv[1:]
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--size", type=int, default=512)
    parser.add_argument("--output", type=Path, default=HERE / "outputs/maps-01")
    opts = parser.parse_args(args)
    if not opts.output.resolve().is_relative_to((HERE / "outputs").resolve()):
        parser.error("Output must stay inside the excluded materials outputs leaf")
    build(opts.size, opts.output.resolve())
