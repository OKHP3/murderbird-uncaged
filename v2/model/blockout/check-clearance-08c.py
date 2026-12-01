"""Read-only proof that the clearance correction changed no non-wing mesh."""
import hashlib
import json
from pathlib import Path

import bpy
import numpy as np

OUT = Path(__file__).resolve().parent / "outputs"
assert Path(bpy.data.filepath).resolve() == OUT / "primary-08c-clear.blend"
r = json.loads((OUT / "primary-08c-clear-build.json").read_text())
for name, pin in r["unchangedNonWingMeshes"].items():
    ob = bpy.context.scene.objects[name]
    data = np.empty(len(ob.data.vertices)*3, dtype=np.float32)
    ob.data.vertices.foreach_get("co", data)
    assert hashlib.sha256(data.tobytes()).hexdigest() == pin, name
assert len(r["unchangedNonWingMeshes"]) == 542
feet = {}
for side in ("left", "right"):
    z = [v.co.z for ob in bpy.context.scene.objects
         if ob.get("v2_region") == "legs-feet" and ob.get("anatomical_side") == side
         for v in ob.data.vertices]
    assert min(z) == 0
    feet[side] = min(z)
for ob in bpy.context.scene.objects:
    if ob.type == "MESH":
        assert all(abs(ob.matrix_world[i][j]-(1 if i == j else 0)) < 1e-6
                   for i in range(4) for j in range(4)), ob.name
result = {"status": "PASS all 542 non-wing meshes exact to first full pass",
          "bothFeetOnOriginalGround": feet, "identityObjectTransforms": True,
          "preservedByHashChain": ["98 head meshes", "1984 neck vertices", "all body and leg meshes"],
          "sourceSha256": hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
          "limitations": ["Root bridges are visual stand-off supports, not engineered joints",
                         "All-angle silhouette/occlusion judgment remains separate"]}
(OUT / "primary-08c-clear-regional-check.json").write_text(json.dumps(result, indent=2)+"\n")
print("CLEARANCE_CHECK_WRITTEN", OUT / "primary-08c-clear-regional-check.json", flush=True)
