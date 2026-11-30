"""Read-only checkpoint-08 scope and measured proportion verification."""
import hashlib
import json
from pathlib import Path

import bpy

ROOT = Path(__file__).resolve().parents[3]
OUT = Path(__file__).resolve().parent / "outputs"
receipt = json.loads((OUT / "primary-08-build.json").read_text())
parent = ROOT / receipt["parentInput"]["path"]
assert hashlib.sha256(parent.read_bytes()).hexdigest() == receipt["parentInput"]["sha256"]
assert Path(bpy.data.filepath).resolve() == OUT / "primary-08.blend"
current = {o.name: o for o in bpy.context.scene.objects if o.type == "MESH"}
with bpy.data.libraries.load(str(parent), link=False) as (src, dst):
    names = list(src.objects)
    dst.objects = names.copy()
old_objects = dict(zip(names, dst.objects))
head_count = 0
for name, ob in current.items():
    if ob.get("v2_region") != "head":
        continue
    old = old_objects[name]
    assert len(old.data.vertices) == len(ob.data.vertices)
    assert ob.matrix_world == old.matrix_world
    for a, b in zip(old.data.vertices, ob.data.vertices):
        assert (a.co-b.co).length == 0, (name, a.index)
    head_count += 1
assert head_count == 98
old_body = next(o for o in old_objects.values() if o and o.get("v2_regions") == "breast,neck")
body = next(o for o in current.values() if o.get("v2_region") == "breast")
neck_points = lambda ob: [tuple(v.co) for v in ob.data.vertices if v.co.z >= 1.38-1e-6]
assert neck_points(old_body) == neck_points(body), "Neck or junction changed"
def mapping(z):
    if z <= .105:
        return z, 0
    if z <= .285:
        t = (z-.105)/.18
        return .105+.395*t, -.07*t
    t = (z-.285)/.305
    return .50+.33*t, -.07-.16*t
for name in receipt["remappedLowerLegObjects"]:
    old, new = old_objects[name], current[name]
    assert len(old.data.vertices) == len(new.data.vertices)
    assert [tuple(p.vertices) for p in old.data.polygons] == [
        tuple(p.vertices) for p in new.data.polygons]
    sign = -1 if new["anatomical_side"] == "left" else 1
    for a, b in zip(old.data.vertices, new.data.vertices):
        z, dy = mapping(a.co.z)
        expected = a.co.copy()
        expected.x += sign*.103
        expected.y += dy
        expected.z = z
        assert (b.co-expected).length < 1e-6, (name, a.index)
points = [v.co for v in body.data.vertices if v.co.z < 1.38]
widest = max(points, key=lambda v: abs(v.x))
assert 1.24 < widest.z < 1.30
keel = min(v.z for v in points if v.y <= 0)
assert keel >= 1.03
assert not any(o.get("v2_region") == "tail" or "tail" in o.name.lower() for o in current.values())
wing_tips = {}
for side in ("left", "right"):
    ob = next(o for o in current.values() if o.get("v2_region") == "wing."+side)
    wing_tips[side] = min(v.co.z for v in ob.data.vertices)
    assert abs(wing_tips[side]-.55) < 1e-6
    assert ob["anatomical_side"] == side
    hip = receipt["pivots"][side]["hip"]
    knee = receipt["pivots"][side]["knee"]
    assert hip[1] > knee[1] and hip[2] > knee[2]
feet = [v.co.z for o in current.values() if o.get("v2_region") == "legs-feet"
        for v in o.data.vertices]
assert 0 <= min(feet) < .002
lower_outer = max(abs(v.co.x) for name in receipt["remappedLowerLegObjects"]
                  for v in current[name].data.vertices if .15 < v.co.z < .83)
result = {"status": "PASS declared geometry changes, not likeness or engineering",
          "exactPreservedHeadMeshes": head_count,
          "exactPreservedNeckVertices": len(neck_points(body)),
          "checkedRemappedLegMeshes": len(receipt["remappedLowerLegObjects"]),
          "widestChestZ": widest.z, "measuredFrontKeelMinZ": keel,
          "posteriorFlankMinZ": min(v.z for v in points),
          "lowerLegOuterHalfWidth": lower_outer, "torsoWidestHalfWidth": .39,
          "lowerLegToTorsoWidthRatio": lower_outer/.39,
          "wingTips": wing_tips, "minimumFootZ": min(feet),
          "hipProjectionContainment": "Separate supplemental render check required",
          "scriptSha256": hashlib.sha256(Path(__file__).read_bytes()).hexdigest()}
(OUT / "primary-08-regional-check.json").write_text(json.dumps(result, indent=2)+"\n")
print("REGIONAL_CHECK_WRITTEN", OUT / "primary-08-regional-check.json", flush=True)
