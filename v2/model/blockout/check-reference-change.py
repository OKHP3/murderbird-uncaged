"""Read-only regional checks and actual body containment of concealed proxies."""
import hashlib
import json
from pathlib import Path

import bmesh
import bpy
from mathutils.bvhtree import BVHTree

ROOT = Path(__file__).resolve().parents[3]
OUT = Path(__file__).resolve().parent / "outputs"
receipt = json.loads((OUT / "primary-06-build.json").read_text())
parent = ROOT / receipt["parentInput"]["path"]
assert hashlib.sha256(parent.read_bytes()).hexdigest() == receipt["parentInput"]["sha256"]
art = receipt["visualAuthority"]
assert hashlib.sha256((ROOT / art["path"]).read_bytes()).hexdigest() == art["sha256"]
assert Path(bpy.data.filepath).resolve() == OUT / "primary-06.blend"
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
    if region in ("breast", "pelvis", "rear-bustle"):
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
            expected.y -= .24
            expected.z -= .10
        assert (b.co-expected).length < 1e-6, (name, a.index)
assert counts == {"head": 98, "legs-feet": 598, "wings": 2}
body = next(o for o in current.values() if o.get("v2_regions") == "breast,neck")
bm = bmesh.new()
bm.from_mesh(body.data)
bm.normal_update()
tree = BVHTree.FromBMesh(bm)
containment = {}
for region in ("pelvis", "rear-bustle"):
    ob = next(o for o in current.values() if o.get("v2_region") == region)
    distances = []
    for v in ob.data.vertices:
        point, normal, _, distance = tree.find_nearest(v.co)
        signed = (v.co-point).dot(normal)
        assert signed < -1e-5, (region, v.index, signed)
        distances.append(distance)
    containment[region] = {"allVerticesInsideBody": True, "minimumInset": min(distances)}
bm.free()
rows = []
for i in range(0, len(body.data.vertices), 64):
    ring = body.data.vertices[i:i+64]
    rows.append({"z": sum(v.co.z for v in ring)/64,
                 "front": min(v.co.y for v in ring), "back": max(v.co.y for v in ring),
                 "center": sum(v.co.y for v in ring)/64})
assert all(abs(r["back"]-.28) < 1e-6 for r in rows if .98-1e-6 <= r["z"] <= 1.38+1e-6)
near = lambda z: min(rows, key=lambda r: abs(r["z"]-z))
assert near(1.63)["center"] > near(1.45)["center"]
assert near(1.81)["center"] < near(1.63)["center"]
assert max(r["back"] for r in rows) < .381
result = {"status": "PASS regional and proxy containment checks; not engineering or likeness",
          "inheritedCounts": counts, "noTailObjectsInScene": True,
          "unchangedRegions": ["wing.left", "wing.right", "legs-feet"],
          "concealedProxies": containment, "bodyStations": rows,
          "scriptSha256": hashlib.sha256(Path(__file__).read_bytes()).hexdigest()}
(OUT / "primary-06-regional-check.json").write_text(json.dumps(result, indent=2)+"\n")
print("REGIONAL_CHECK_WRITTEN", OUT / "primary-06-regional-check.json", flush=True)
