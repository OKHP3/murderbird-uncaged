"""Read-only native inventory; run Blender with --disable-autoexec."""
import json
import sys
from collections import defaultdict
from pathlib import Path

import bpy
from mathutils import Vector

groups = defaultdict(list)
objects = []
for ob in bpy.context.scene.objects:
    if ob.type != "MESH" or ob.hide_render or not ob.visible_get():
        continue
    corners = [ob.matrix_world @ Vector(c) for c in ob.bound_box]
    tag = str(ob.get("first_choice_region") or ob.get("fc_region") or
              ob.get("cg1cRegion") or "untagged")
    row = {
        "name": ob.name, "region": tag,
        "lo": [min(c[i] for c in corners) for i in range(3)],
        "hi": [max(c[i] for c in corners) for i in range(3)],
        "vertices": len(ob.data.vertices),
        "parent": ob.parent.name if ob.parent else None,
    }
    objects.append(row)
    groups[tag].append(row)
summary = {}
for tag, rows in groups.items():
    summary[tag] = {
        "objects": len(rows),
        "lo": [min(r["lo"][i] for r in rows) for i in range(3)],
        "hi": [max(r["hi"][i] for r in rows) for i in range(3)],
    }
out = Path(sys.argv[sys.argv.index("--") + 1])
out.write_text(json.dumps({"source": bpy.data.filepath, "frame": bpy.context.scene.frame_current,
                           "summary": summary, "objects": objects}, indent=2))
print("DONOR_INVENTORY_WRITTEN", out, flush=True)
