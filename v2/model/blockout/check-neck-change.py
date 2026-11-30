"""Read-only comparison proving that the requested neck edit stayed regional."""
import json
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[3]
parent = ROOT / "v2/model/blockout/outputs/primary-02.blend"
current = {o.name: o for o in bpy.context.scene.objects if o.type == "MESH"}
with bpy.data.libraries.load(str(parent), link=False) as (src, dst):
    names = list(src.objects)
    # Blender replaces this assigned list's strings with loaded object handles.
    # Keep a separate name list to match the preexisting candidate objects.
    dst.objects = names.copy()
rows = []
for name, old in zip(names, dst.objects):
    if old.type != "MESH":
        continue
    new = current[name]
    assert len(new.data.vertices) == len(old.data.vertices), name
    assert len(new.data.polygons) == len(old.data.polygons), name
    region = new.get("v2_region")
    changed = 0
    max_error = 0
    for a, b in zip(old.data.vertices, new.data.vertices):
        if region == "head":
            expected = Vector((0, -.035, .18))
        elif region == "breast":
            t = max(0, min(1, (a.co.z - 1.34) / (1.69 - 1.34)))
            w = t*t*(3 - 2*t)
            expected = Vector((0, -.035*w, .18*w))
        else:
            expected = Vector((0, 0, 0))
        actual = b.co - a.co
        error = (actual - expected).length
        max_error = max(max_error, error)
        assert error < 1e-6, (name, error)
        changed += actual.length > 1e-7
    rows.append({"name": name, "region": region, "changedVertices": changed,
                 "maxExpectedDeltaError": max_error})
out = Path(sys.argv[sys.argv.index("--") + 1])
out.write_text(json.dumps({
    "status": "PASS targeted neck/head translation; not likeness acceptance",
    "parent": str(parent.relative_to(ROOT)),
    "unchangedRegions": ["wing.left", "wing.right", "legs-feet"],
    "objects": rows,
}, indent=2) + "\n")
print("NECK_CHANGE_CHECK_WRITTEN", out, flush=True)
