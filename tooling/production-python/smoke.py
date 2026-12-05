"""Run the plate producer in a scratch tree with generated pixels and a local ONNX graph."""
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
RECORD = Path("records/living-plates-2026-11-14.json")


def main():
    # The 176-byte ReduceMean fixture averages RGB along the channel axis.
    # Its tensor input and output have the same layout as the production model.
    with tempfile.TemporaryDirectory() as tmp:
        stage = Path(tmp)
        record = json.loads((ROOT / RECORD).read_text())
        (stage / RECORD).parent.mkdir(parents=True)
        (stage / RECORD).write_text(json.dumps(record))
        pixels = np.zeros((120, 160, 3), np.uint8)
        pixels[20:95, 35:120] = [224, 120, 128]
        for source in record["sources"]:
            image = stage / source["path"]
            image.parent.mkdir(parents=True, exist_ok=True)
            Image.fromarray(pixels).save(image)

        output = stage / "layers"
        subprocess.run([
            sys.executable, str(ROOT / "scripts/build-living-plates.py"),
            "--output-dir", str(output), "--model", str(HERE / "fixtures/mean-channels.onnx"),
        ], cwd=stage, env={**os.environ, "HF_HUB_OFFLINE": "1"}, check=True)
        for source in record["sources"]:
            name = source["plate"]
            for layer, suffix, size, mode in [
                ("front", "webp", (160, 120), "RGBA"),
                ("back", "webp", (160, 120), "RGB"),
                ("depth", "png", (1024, 384), "RGB"),
            ]:
                with Image.open(output / f"{name}-{layer}.{suffix}") as image:
                    image.load()
                    if (image.size, image.mode) != (size, mode):
                        raise ValueError(f"{name}-{layer}: {image.size} {image.mode}")
                    if layer == "front" and image.getchannel("A").getextrema()[0] == 255:
                        raise ValueError(f"{name}: expected an occlusion edge")
        print(f"Verified {len(record['sources']) * 3} synthetic layers.")


if __name__ == "__main__":
    main()
