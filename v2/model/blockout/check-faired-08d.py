"""Read-only neck/hip/feet locks and single-body continuity after fairing."""
import hashlib
import json
from collections import Counter
from pathlib import Path

import bmesh
import bpy
import numpy as np

OUT = Path(__file__).resolve().parent / "outputs"
assert Path(bpy.data.filepath).resolve() == OUT / "primary-08d-smooth.blend"
r = json.loads((OUT / "primary-08d-smooth-build.json").read_text())
current = {o.name:o for o in bpy.context.scene.objects if o.type == "MESH"}
for name,pin in r["lockedMeshes"].items():
    values = np.empty(len(current[name].data.vertices)*3,dtype=np.float32)
    current[name].data.vertices.foreach_get("co",values)
    assert hashlib.sha256(values.tobytes()).hexdigest() == pin, name
assert len(r["lockedMeshes"]) == 540
body = next(o for o in current.values() if o.get("v2_regions") == "breast,neck,pelvis,rear-bustle")
with bpy.data.libraries.load(str(OUT / "primary-08d.blend"),link=False) as (src,dst):
    dst.objects = list(src.objects)
old = next(o for o in dst.objects if o and o.get("v2_regions") == "breast,neck")
start = r["parentNeckStartIndex"]
locked_neck = Counter(tuple(v.co) for v in old.data.vertices[start:])
actual = Counter(tuple(v.co) for v in body.data.vertices)
assert sum(locked_neck.values()) == 1984 and not locked_neck-actual
tangent_neighborhood = Counter(tuple(v.co) for v in old.data.vertices[start-128:start+128])
assert not tangent_neighborhood-actual
bm = bmesh.new();bm.from_mesh(body.data)
unseen = set(bm.verts);components = 0
while unseen:
    components += 1;todo = [unseen.pop()]
    while todo:
        vertex = todo.pop()
        for edge in vertex.link_edges:
            other = edge.other_vert(vertex)
            if other in unseen:
                unseen.remove(other);todo.append(other)
assert components == 1, components
assert all(e.is_manifold for e in bm.edges)
bm.free()
feet = {};disc_tops = {};wing_tip_above_disc = {}
for side in ("left","right"):
    obs = [o for o in current.values() if o.get("v2_region") == "legs-feet" and o.get("anatomical_side") == side]
    feet[side] = min(v.co.z for o in obs for v in o.data.vertices)
    assert feet[side] == 0
    disc_tops[side] = max(v.co.z for o in obs if "hock concentric hinge" in o.name.lower() for v in o.data.vertices)
    wing_tip_above_disc[side] = r["wings"][side]["tipZ"] > disc_tops[side]
    assert wing_tip_above_disc[side]
assert 65 <= r["torsoCoreAxisAfterFairingBeforeUnion"] <= 75
result = {"status":"PASS all coordinate locks, grounded feet, pinned neck transition and one closed connected body",
          "lockedHeadLegHipMeshes":540,"lockedNeckVertices":1984,
          "continuousMainBodyComponents":components,"feetMinimumZ":feet,
          "wingTipsAboveAnkleDiscTop":wing_tip_above_disc,"ankleDiscTopZ":disc_tops,
          "coreAxisAfterFairingBeforePosteriorUnion":r["torsoCoreAxisAfterFairingBeforeUnion"],
          "limits":["Core angle is not a principal-axis claim for the entire compound body/neck",
                    "Pixel coverage and visual likeness still need frozen-camera evidence"],
          "scriptSha256":hashlib.sha256(Path(__file__).read_bytes()).hexdigest()}
(OUT / "primary-08d-smooth-regional-check.json").write_text(json.dumps(result,indent=2)+"\n")
print("FAIRING_CHECK_WRITTEN",OUT / "primary-08d-smooth-regional-check.json",flush=True)
