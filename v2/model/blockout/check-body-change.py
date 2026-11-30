"""Read-only exact regional regression check for primary 04 against primary 03."""
import hashlib
import json
from pathlib import Path

import bpy

ROOT = Path(__file__).resolve().parents[3]
OUT = Path(__file__).resolve().parent / "outputs"
receipt = json.loads((OUT / "primary-04-build.json").read_text())
parent = ROOT / receipt["parentInput"]["path"]
assert hashlib.sha256(parent.read_bytes()).hexdigest() == receipt["parentInput"]["sha256"]
assert Path(bpy.data.filepath).resolve() == OUT / "primary-04.blend"
current = {o.name: o for o in bpy.context.scene.objects if o.type == "MESH"}
with bpy.data.libraries.load(str(parent), link=False) as (src, dst):
    names = list(src.objects)
    dst.objects = names.copy()
counts = {"head": 0, "legs-feet": 0, "wings": 0}
for name, old in zip(names, dst.objects):
    if old is None or old.type != "MESH":
        continue
    region = old.get("v2_region", "")
    if region == "breast":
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
        raise AssertionError(("Unexpected inherited region", region))
    for a, b in zip(old.data.vertices, new.data.vertices):
        expected = a.co.copy()
        if region == "head":
            expected.y -= .06+.08*max(0, -.40-expected.y)
            expected.z += .08
        elif region.startswith("wing."):
            expected.x += -.04 if old["anatomical_side"] == "left" else .04
            expected.y -= .025
        assert (b.co-expected).length < 1e-6, (name, a.index)
assert counts == {"head": 98, "legs-feet": 598, "wings": 2}
body = next(o for o in current.values() if o.get("v2_regions") == "breast,neck")
stations = []
for i in range(0, len(body.data.vertices), 64):
    ring = body.data.vertices[i:i+64]
    stations.append([sum(v.co.z for v in ring)/64, sum(v.co.y for v in ring)/64])
# Explicit front -> rear -> front changes, not just a translated cylinder.
nearest = lambda z: min(stations, key=lambda r: abs(r[0]-z))[1]
assert nearest(1.36) < -.14 and nearest(1.63) > .02 and nearest(1.95) < -.18
assert max(v.co.x for v in body.data.vertices) > .379
assert min(v.co.y for v in body.data.vertices) < -.539
tail = next(o for o in current.values() if o.get("v2_region") == "tail")
assert .64 < max(v.co.y for v in tail.data.vertices) < .70
assert max(v.co.z for v in tail.data.vertices) < 1.07
assert min(v.co.z for v in tail.data.vertices) > .69
result = {"status": "PASS regional geometry checks; not likeness or physical balance",
          "inheritedCounts": counts, "unchangedRegions": ["legs-feet"],
          "neckCentrelineSamples": stations, "tailCompact": True,
          "scriptSha256": hashlib.sha256(Path(__file__).read_bytes()).hexdigest()}
(OUT / "primary-04-regional-check.json").write_text(json.dumps(result, indent=2)+"\n")
print("REGIONAL_CHECK_WRITTEN", OUT / "primary-04-regional-check.json", flush=True)
