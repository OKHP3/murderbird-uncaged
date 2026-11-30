"""Read-only tailless pose regression checks; not engineering or likeness."""
import hashlib
import json
from pathlib import Path

import bpy

ROOT = Path(__file__).resolve().parents[3]
OUT = Path(__file__).resolve().parent / "outputs"
receipt = json.loads((OUT / "primary-05-build.json").read_text())
parent = ROOT / receipt["parentInput"]["path"]
assert hashlib.sha256(parent.read_bytes()).hexdigest() == receipt["parentInput"]["sha256"]
assert Path(bpy.data.filepath).resolve() == OUT / "primary-05.blend"
current = {o.name: o for o in bpy.context.scene.objects if o.type == "MESH"}
assert not any(o.get("v2_region") == "tail" or "tail" in o.name.lower() for o in current.values())
with bpy.data.libraries.load(str(parent), link=False) as (src, dst):
    names = list(src.objects)
    dst.objects = names.copy()
counts = {"head": 0, "legs-feet": 0, "wings": 0}
for name, old in zip(names, dst.objects):
    if old is None or old.type != "MESH":
        continue
    region = old.get("v2_region", "")
    if region in ("breast", "tail"):
        continue
    new = current[name]
    assert new.matrix_world == old.matrix_world
    assert len(new.data.vertices) == len(old.data.vertices)
    assert [tuple(p.vertices) for p in new.data.polygons] == [
        tuple(p.vertices) for p in old.data.polygons]
    if region == "head":
        counts["head"] += 1
    elif region == "legs-feet":
        counts["legs-feet"] += 1
    elif region.startswith("wing."):
        counts["wings"] += 1
        assert new["anatomical_side"] == old["anatomical_side"]
    else:
        raise AssertionError(region)
    for a, b in zip(old.data.vertices, new.data.vertices):
        expected = a.co.copy()
        if region == "head":
            expected.y += .40
            expected.z -= .04
        assert (b.co-expected).length < 1e-6, (name, a.index)
assert counts == {"head": 98, "legs-feet": 598, "wings": 2}
body = next(o for o in current.values() if o.get("v2_regions") == "breast,neck")
rings = [body.data.vertices[i:i+64] for i in range(0, len(body.data.vertices), 64)]
stations = [{"z": sum(v.co.z for v in ring)/64,
             "front": min(v.co.y for v in ring), "back": max(v.co.y for v in ring),
             "center": sum(v.co.y for v in ring)/64} for ring in rings]
spine = [s for s in stations if .70-1e-6 <= s["z"] <= 1.38+1e-6]
assert spine and all(abs(s["back"]-.30) < 1e-6 for s in spine)
assert min(s["front"] for s in spine) < -.569
nearest = lambda z: min(stations, key=lambda s: abs(s["z"]-z))
assert nearest(1.44)["center"] < .10
assert nearest(1.66)["center"] > .34
assert .20 < nearest(1.91)["center"] < .22
pelvis = next(o for o in current.values() if o.get("v2_region") == "pelvis")
bustle = next(o for o in current.values() if o.get("v2_region") == "rear-bustle")
def bounds(ob):
    return [[min(v.co[i] for v in ob.data.vertices),
             max(v.co[i] for v in ob.data.vertices)] for i in range(3)]
p, b = bounds(pelvis), bounds(bustle)
assert p[0][1]-p[0][0] > .67
assert b[0][1]-b[0][0] > 2*(b[1][1]-b[1][0])
assert b[1][0] < .30 and b[1][1] < .53 and b[2][1] < .91
assert not bpy.context.scene.animation_data
result = {"status": "PASS tailless pose checks; no mechanical balance/likeness claim",
          "inheritedCounts": counts, "unchangedRegions": ["legs-feet", "wing.left", "wing.right"],
          "noTailObjectsInScene": True, "flatChestSpineY": .30,
          "bodyStations": stations, "pelvisBounds": p, "bustleBounds": b,
          "scriptSha256": hashlib.sha256(Path(__file__).read_bytes()).hexdigest()}
(OUT / "primary-05-regional-check.json").write_text(json.dumps(result, indent=2)+"\n")
print("REGIONAL_CHECK_WRITTEN", OUT / "primary-05-regional-check.json", flush=True)
