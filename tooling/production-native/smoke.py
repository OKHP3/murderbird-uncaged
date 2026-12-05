"""Check locked executables by exporting a GLB, composing a sheet and encoding H.264."""
import argparse
import json
from pathlib import Path
import subprocess
import tempfile

HERE = Path(__file__).resolve().parent


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("prefix", type=Path)
    args = cli.parse_args()
    binaries = args.prefix.resolve() / "bin"
    pins = json.loads((HERE / "versions.json").read_text())
    with tempfile.TemporaryDirectory() as tmp:
        def run(binary, *args):
            return subprocess.check_output([binaries / binary, *args], text=True, cwd=tmp)
        for binary, option, label, tool in [
            ("ffmpeg", "-version", "ffmpeg version ", "ffmpeg"),
            ("ffprobe", "-version", "ffprobe version ", "ffmpeg"),
            ("blender", "--version", "Blender ", "blender"),
            ("magick", "-version", "Version: ImageMagick ", "imagemagick"),
        ]:
            first = run(binary, option).splitlines()[0]
            version = first.removeprefix(label).split()[0]
            if version != pins[tool]["version"]:
                raise ValueError(f"{binary} reported {first!r}; expected {pins[tool]['version']}")

        run("blender", "--background", "--factory-startup", "--python-exit-code", "1",
            "--python-expr", "import bpy; bpy.ops.export_scene.gltf(filepath='fixture.glb', export_format='GLB')")
        if (Path(tmp) / "fixture.glb").read_bytes()[:4] != b"glTF":
            raise ValueError("Blender produced an invalid GLB header")
        run("magick", "-size", "16x16", "xc:navy", "tile.png")
        run("magick", "montage", "tile.png", "tile.png", "-tile", "2x1", "-geometry", "+0+0", "sheet.png")
        if run("magick", "identify", "-format", "%wx%h", "sheet.png") != "32x16":
            raise ValueError("ImageMagick produced the wrong montage dimensions")
        run("ffmpeg", "-v", "error", "-loop", "1", "-framerate", "24", "-i", "sheet.png",
            "-frames:v", "3", "-c:v", "libx264", "-pix_fmt", "yuv420p", "fixture.mp4")
        result = run("ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                     "stream=codec_name,width,height,nb_frames", "-of", "json", "fixture.mp4")
        [stream] = json.loads(result)["streams"]
        if (stream["codec_name"], stream["width"], stream["height"], stream["nb_frames"]) != ("h264", 32, 16, "3"):
            raise ValueError(f"Unexpected encoded stream {stream}")
    print("Verified Blender GLB export, ImageMagick montage and a three-frame FFmpeg H.264 round trip.")


if __name__ == "__main__":
    main()
