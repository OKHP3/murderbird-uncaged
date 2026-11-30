"""Read-only verification of the single exported 08e candidate."""
import hashlib
import json
from collections import Counter
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Vector

OUT = Path(__file__).resolve().parent / "outputs"
assert Path(bpy.data.filepath).resolve() == OUT / "primary-08e.blend"
r = json.loads((OUT / "primary-08e-build.json").read_text())
objects = [o for o in bpy.context.scene.objects if o.type == "MESH"]
for name,pin in r["lockedMeshes"].items():
    ob = bpy.data.objects[name]
    values = np.empty(len(ob.data.vertices)*3,dtype=np.float32)
    ob.data.vertices.foreach_get("co",values)
    assert hashlib.sha256(values.tobytes()).hexdigest() == pin,name
    assert np.allclose(np.array(ob.matrix_world),np.eye(4),atol=1e-7),name
assert len(r["lockedMeshes"]) == 540
bodies = [o for o in objects if o.get("v2_region") == "breast"]
assert len(bodies) == 1
body = bodies[0]
assert not any(o.get("v2_region") in ("pelvis","rear-bustle") for o in objects)
with bpy.data.libraries.load(str(OUT / "primary-08d.blend"),link=False) as (src,dst):
    dst.objects = list(src.objects)
old = next(o for o in dst.objects if o and o.get("v2_regions") == "breast,neck")
nr = json.loads((OUT / "primary-08d-build.json").read_text())
neck = [tuple(v.co) for v in old.data.vertices[nr["firstNeckVertex"]+20*64:]]
assert len(neck) == 704
assert [tuple(v.co) for v in body.data.vertices[r["firstNeckVertex"]:]] == neck
bm = bmesh.new();bm.from_mesh(body.data)
assert all(edge.is_manifold for edge in bm.edges)
unseen = set(bm.verts);components = 0
while unseen:
    components += 1;pending = [unseen.pop()]
    while pending:
        vertex = pending.pop()
        for edge in vertex.link_edges:
            other = edge.other_vert(vertex)
            if other in unseen:
                unseen.remove(other);pending.append(other)
assert components == 1 and bm.calc_volume(signed=True) > 0
bm.free()
hips = [v.co.copy() for ob in objects if ob.get("v2_leg_subregion") == "hip" for v in ob.data.vertices]
direction = Vector((.873,.231,.429)).normalized()
outside = 0
for point in hips:
    hit,location,normal,index = body.ray_cast(point,direction,distance=10)
    if not hit or normal.dot(direction) <= 0:
        outside += 1
assert outside == 0,("Hip points outside actual envelope",outside,len(hips))
feet = {}
for side in ("left","right"):
    feet[side] = min(v.co.z for ob in objects if ob.get("v2_region") == "legs-feet"
                     and ob.get("anatomical_side") == side for v in ob.data.vertices)
    assert feet[side] == 0
start = r["firstNeckVertex"]
v = np.array([tuple(p.co) for p in body.data.vertices[start-64:start+128]])
tangent_error = float(np.abs((v[64:128]-v[:64])-(v[128:]-v[64:128])).max())
assert tangent_error < 1e-6
result = {"status":"PASS single closed envelope, exact locks, grounded feet and hip containment",
          "lockedHeadLegHipMeshes":540,"lockedUpperNeckPoints":704,"absorbedLowerNeckPoints":1280,
          "bodyConnectedComponents":components,"actualHipPointsTested":len(hips),
          "outsideActualBodyHipPoints":outside,"feetMinimumZ":feet,
          "neckTangentMaxCoordinateError":tangent_error,
          "midHeightWidthDepthRatio":r["midHeightWidthDepthRatio"],"bodyBottomZ":r["bodyBottomZ"],
          "limits":["Not artistic approval, engineering, self-intersection or movement verification",
                    "64-sided cross-sections approximate smooth normalized rear-biased ovals"],
          "scriptSha256":hashlib.sha256(Path(__file__).read_bytes()).hexdigest()}
with (OUT / "primary-08e-regional-check.json").open("x") as f:
    f.write(json.dumps(result,indent=2)+"\n")
print("SINGLE_ENVELOPE_CHECK_WRITTEN",OUT / "primary-08e-regional-check.json",flush=True)
