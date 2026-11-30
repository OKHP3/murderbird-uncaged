"""Read-only bounded correction checks, including the intentional lower floor."""
import hashlib
import json
from pathlib import Path

import bpy

ROOT = Path(__file__).resolve().parents[3]
OUT = Path(__file__).resolve().parent / "outputs"
r = json.loads((OUT / "primary-08b-build.json").read_text())
p = ROOT / r["parentInput"]["path"]
assert hashlib.sha256(p.read_bytes()).hexdigest() == r["parentInput"]["sha256"]
assert Path(bpy.data.filepath).resolve() == OUT / "primary-08b.blend"
current = {o.name: o for o in bpy.context.scene.objects if o.type == "MESH"}
with bpy.data.libraries.load(str(p), link=False) as (src, dst):
    names = list(src.objects)
    dst.objects = names.copy()
old = dict(zip(names, dst.objects))
heads = 0
for name, ob in current.items():
    if ob.get("v2_region") == "head":
        a = old[name]
        assert len(a.data.vertices) == len(ob.data.vertices)
        assert [tuple(v.co) for v in a.data.vertices] == [tuple(v.co) for v in ob.data.vertices]
        heads += 1
assert heads == 98
body = next(o for o in current.values() if o.get("v2_region") == "breast")
old_body = next(o for o in old.values() if o and o.get("v2_region") == "breast")
neck = lambda ob: [tuple(v.co) for v in ob.data.vertices if v.co.z >= 1.38-1e-6]
assert neck(body) == neck(old_body)
def zmap(z):
    if z <= .105:
        return z-.20
    if z <= .5:
        return -.095+(z-.105)/.395*.445
    return z-.15
for name in r["remappedLowerLegObjects"]:
    a, b = old[name], current[name]
    assert len(a.data.vertices) == len(b.data.vertices)
    for va, vb in zip(a.data.vertices, b.data.vertices):
        expected = va.co.copy();expected.z = zmap(expected.z)
        assert (vb.co-expected).length < 1e-6
points = [v.co for o in current.values() for v in o.data.vertices]
floor, top = min(v.z for v in points), max(v.z for v in points)
belly = min(v.co.z for v in body.data.vertices)
widest = max(body.data.vertices, key=lambda v: abs(v.co.x)).co
assert abs(belly-.9) < 1e-6
assert .50 < (belly-floor)/(top-floor) < .51
assert -.2 <= floor < -.198 and 1.22 < widest.z < 1.24
assert not any(o.get("v2_region") == "tail" for o in current.values())
result = {"status": "PASS declared correction; NOT a full silhouette acceptance",
          "preservedHeadMeshes": heads, "preservedNeckVertices": len(neck(body)),
          "minimumFootZ": floor, "bellyMinimumZ": belly,
          "bellyToToeFraction": (belly-floor)/(top-floor), "widestChestZ": widest.z,
          "hip60PercentTarget": "NOT MET; hip is at belly height",
          "scriptSha256": hashlib.sha256(Path(__file__).read_bytes()).hexdigest()}
(OUT / "primary-08b-regional-check.json").write_text(json.dumps(result, indent=2)+"\n")
print("REGIONAL_CHECK_WRITTEN", OUT / "primary-08b-regional-check.json", flush=True)
