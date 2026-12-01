"""Read-only closed-shell/side/stance checks on a generated primary native."""
import json
import sys
from pathlib import Path

import bmesh
import bpy

midline = float(sys.argv[sys.argv.index("--midline")+1]) if "--midline" in sys.argv else 0

rows = []
for ob in bpy.context.scene.objects:
    if ob.type != "MESH" or "source_object" in ob:
        continue
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    nonmanifold = sum(not e.is_manifold for e in bm.edges)
    volume = bm.calc_volume(signed=True)
    bm.free()
    assert nonmanifold == 0, (ob.name, nonmanifold)
    assert volume > 0, (ob.name, volume)
    side = ob.get("anatomical_side")
    if side == "left":
        assert max(v.co.x for v in ob.data.vertices) < midline
    if side == "right":
        assert min(v.co.x for v in ob.data.vertices) > midline
    rows.append({"name": ob.name, "region": ob.get("v2_region"),
                 "nonmanifoldEdges": nonmanifold, "signedVolume": volume,
                 "side": side})
feet = [v.co.z for ob in bpy.context.scene.objects
        if ob.get("v2_region") == "legs-feet" for v in ob.data.vertices]
floor = float(sys.argv[sys.argv.index("--floor")+1]) if "--floor" in sys.argv else 0
assert feet and floor <= min(feet) < floor+.002, (min(feet), floor)
path = Path(sys.argv[sys.argv.index("--") + 1])
path.write_text(json.dumps({"status": "PASS mechanical checks, not engineering or likeness",
                           "newShells": rows, "minimumFootZ": min(feet),
                           "declaredGeometryFloorZ": floor}, indent=2) + "\n")
print("NATIVE_CHECK_WRITTEN", path, flush=True)
