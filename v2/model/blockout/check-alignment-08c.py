"""Read-only similarity proof and exact post-alignment head/neck freeze."""
import hashlib
import json
from pathlib import Path

import bpy
import numpy as np

ROOT = Path(__file__).resolve().parents[3]
OUT = Path(__file__).resolve().parent / "outputs"
assert Path(bpy.data.filepath).resolve() == OUT / "primary-08c.blend"
fit = json.loads((OUT / "primary-08c-fit-build.json").read_text())
full = json.loads((OUT / "primary-08c-build.json").read_text())
assert full["similarity"] == fit["similarity"]
assert hashlib.sha256((OUT / "silhouette-08c-fit-overlap.json").read_bytes()).hexdigest() == full["alignmentOnlyMeasurementSha256"]
current = {o.name: o for o in bpy.context.scene.objects if o.type == "MESH"}


def load(path):
    with bpy.data.libraries.load(str(path), link=False) as (src, dst):
        names = list(src.objects);dst.objects = names.copy()
    return {name: ob for name, ob in zip(names, dst.objects) if ob and ob.type == "MESH"}


def vertices(ob):
    points = np.empty(len(ob.data.vertices)*3)
    ob.data.vertices.foreach_get("co", points)
    return points.reshape(-1, 3)


aligned = load(OUT / "primary-08c-fit.blend")
original = load(OUT / "primary-08.blend")
scale = fit["similarity"]["scale"]
translation = np.array(fit["similarity"]["translationNativeXYZ"])
assert len(original) == len(aligned) == 543
max_error = 0.
for name, ob in original.items():
    a, b = vertices(ob), vertices(aligned[name])
    assert a.shape == b.shape
    error = float(np.max(np.abs(a*scale+translation-b)))
    max_error = max(max_error, error)
    assert error < 1e-6, (name, error)
    assert [tuple(p.vertices) for p in ob.data.polygons] == [tuple(p.vertices) for p in aligned[name].data.polygons]
head_count = 0
for name, ob in current.items():
    if ob.get("v2_region") == "head":
        assert np.array_equal(vertices(ob), vertices(aligned[name])), name
        head_count += 1
assert head_count == 98
old_body = next(o for o in aligned.values() if o.get("v2_region") == "breast")
a = vertices(old_body)
expected = a[((a-translation)/scale)[:, 2] >= 1.38-1e-6]
neck = next(o for o in current.values() if o.get("v2_region") == "neck")
assert len(expected) == 1984 and np.array_equal(expected, vertices(neck))
feet = {}
for side in ("left", "right"):
    obs = [current[name] for name in full["enlargedFootObjects"] if current[name]["anatomical_side"] == side]
    points = np.concatenate([vertices(o) for o in obs])
    assert len(obs) > 0 and float(points[:, 2].min()) == 0.
    feet[side] = {"objects": len(obs), "minimumFootZ": float(points[:, 2].min())}
assert full["metrics"]["forwardKeelMinimumZ"] >= full["metrics"]["hipPivotZ"]
result = {"status": "PASS similarity-only alignment, exact local head/neck freeze and both grounded feet",
          "alignedMeshes": len(aligned), "maxSimilarityVertexError": max_error,
          "unchangedHeadMeshesAfterAlignment": head_count, "unchangedNeckVerticesAfterAlignment": len(expected),
          "feet": feet, "forwardKeelAtOrAboveHip": True,
          "similarity": fit["similarity"], "metrics": full["metrics"],
          "scriptSha256": hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
          "limits": ["Vertex/topology checks are not artistic approval or functioning mechanics",
                     "Raised body can occlude frozen lower neck; inspect the full views"]}
(OUT / "primary-08c-alignment-check.json").write_text(json.dumps(result, indent=2)+"\n")
print("ALIGNMENT_CHECK_WRITTEN", OUT / "primary-08c-alignment-check.json", flush=True)
