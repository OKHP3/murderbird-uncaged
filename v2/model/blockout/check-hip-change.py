"""Read-only exact regional check for the lateral hip/thigh correction."""
import hashlib
import json
from pathlib import Path

import bpy
from mathutils import Matrix

ROOT = Path(__file__).resolve().parents[3]
OUT = Path(__file__).resolve().parent / "outputs"
receipt = json.loads((OUT / "primary-07-build.json").read_text())
parent = ROOT / receipt["parentInput"]["path"]
assert hashlib.sha256(parent.read_bytes()).hexdigest() == receipt["parentInput"]["sha256"]
assert Path(bpy.data.filepath).resolve() == OUT / "primary-07.blend"
current = {o.name: o for o in bpy.context.scene.objects if o.type == "MESH"}
assert not any(o.get("v2_region") == "tail" or "tail" in o.name.lower() for o in current.values())
changes = {r["name"]: r for r in receipt["transformedObjects"]}
with bpy.data.libraries.load(str(parent), link=False) as (src, dst):
    names = list(src.objects)
    dst.objects = names.copy()
checked, unchanged, changed = 0, {}, {}
for name, old in zip(names, dst.objects):
    if old is None or old.type != "MESH":
        continue
    new = current[name]
    checked += 1
    assert new.matrix_world == old.matrix_world
    assert len(new.data.vertices) == len(old.data.vertices)
    assert [tuple(p.vertices) for p in new.data.polygons] == [
        tuple(p.vertices) for p in old.data.polygons]
    assert new.get("v2_region") == old.get("v2_region")
    row = changes.get(name)
    matrix = Matrix(row["matrix"]) if row else None
    region = old.get("v2_region")
    if row:
        assert region == "legs-feet"
        assert new["anatomical_side"] == row["side"]
        assert row["kind"] in ("hip", "upper")
        changed[row["side"]+"."+row["kind"]] = changed.get(row["side"]+"."+row["kind"], 0)+1
    else:
        unchanged[region] = unchanged.get(region, 0)+1
    for a, b in zip(old.data.vertices, new.data.vertices):
        expected = matrix @ a.co if matrix else a.co
        assert (b.co-expected).length < 1e-6, (name, a.index)
assert checked == receipt["meshCount"] == len(current)
assert sum(changed.values()) == len(changes)
assert unchanged["head"] == 98 and unchanged["wing.left"] == unchanged["wing.right"] == 1
assert unchanged["breast"] == unchanged["pelvis"] == unchanged["rear-bustle"] == 1
for side in ("left", "right"):
    hip = receipt["pivots"][side]["newHip"]
    knee = receipt["pivots"][side]["kneeUnchanged"]
    assert abs(hip[0]) > .35 and 1.03 < hip[2] < 1.05
    assert hip[1] > knee[1] and hip[2] > knee[2]
    assert changed[side+".hip"] > 0 and changed[side+".upper"] > 0
feet = [v.co.z for o in current.values() if o.get("v2_region") == "legs-feet"
        for v in o.data.vertices]
assert 0 <= min(feet) < .002
result = {"status": "PASS exact regional transforms; not working articulation or likeness",
          "checkedMeshes": checked, "unchangedCountsByRegion": unchanged,
          "changedHipThighCounts": changed, "minimumFootZ": min(feet),
          "hipAboveKneeAndBehindKnee": True, "noTail": True,
          "scriptSha256": hashlib.sha256(Path(__file__).read_bytes()).hexdigest()}
(OUT / "primary-07-regional-check.json").write_text(json.dumps(result, indent=2)+"\n")
print("REGIONAL_CHECK_WRITTEN", OUT / "primary-07-regional-check.json", flush=True)
