"""Read-only 08d coordinate locks, neck boundary and hip covering checks."""
import hashlib
import json
from pathlib import Path

import bpy
import numpy as np

OUT = Path(__file__).resolve().parent / "outputs"
assert Path(bpy.data.filepath).resolve() == OUT / "primary-08d.blend"
r = json.loads((OUT / "primary-08d-build.json").read_text())
scale = r["similarity"]["scale"]
translation = np.array(r["similarity"]["translationNativeXYZ"])
unfit = lambda p: (np.array(p)-translation)/scale
current = {o.name:o for o in bpy.context.scene.objects if o.type == "MESH"}
for name,pin in r["lockedMeshes"].items():
    data = np.empty(len(current[name].data.vertices)*3,dtype=np.float32)
    current[name].data.vertices.foreach_get("co",data)
    assert hashlib.sha256(data.tobytes()).hexdigest() == pin, name
assert len(r["lockedMeshes"]) == 540
body = next(o for o in current.values() if o.get("v2_regions") == "breast,neck")
start = r["firstNeckVertex"]
with bpy.data.libraries.load(str(OUT / "primary-08c-clear.blend"),link=False) as (src,dst):
    dst.objects = list(src.objects)
old_neck = next(o for o in dst.objects if o and o.get("v2_region") == "neck")
assert [tuple(v.co) for v in body.data.vertices[start:]] == [tuple(v.co) for v in old_neck.data.vertices]
assert len(body.data.vertices)-start == 1984
assert not any(all(i >= start and i < start+64 for i in p.vertices) for p in body.data.polygons), "No internal neck cap"
a = np.array([tuple(v.co) for v in body.data.vertices[start-64:start]])
b = np.array([tuple(v.co) for v in body.data.vertices[start:start+64]])
c = np.array([tuple(v.co) for v in body.data.vertices[start+64:start+128]])
tangent_error = float(np.abs((b-a)-(c-b)).max())
assert tangent_error < 1e-6, tangent_error
core_sections = [np.array([unfit(v.co) for v in body.data.vertices[i:i+64]]) for i in range(0,start+64,64)]
helper = OUT.parent / "torso-08d.py"
assert hashlib.sha256(helper.read_bytes()).hexdigest() == r["helperInput"]["sha256"]
exec(compile(helper.read_text(),str(helper),"exec"),globals())
angle,axis,eigenvalues = volume_axis(core_sections)
assert 65 <= angle <= 75 and axis[0] < 0, (angle,axis)
cover = r["posteriorCover"];center = np.array(cover["center"]);radii = np.array(cover["radii"])
hip = np.array([unfit(v.co) for o in current.values()
                if o.get("v2_leg_subregion") == "hip" for v in o.data.vertices])
max_hip = float(np.sum(((hip-center)/radii)**2,axis=1).max())
assert max_hip < .9
feet = {}
disc_top = {}
for side in ("left","right"):
    obs = [o for o in current.values() if o.get("v2_region") == "legs-feet" and o.get("anatomical_side") == side]
    feet[side] = min(v.co.z for o in obs for v in o.data.vertices)
    assert feet[side] == 0
    disc = [o for o in obs if "hock concentric hinge" in o.name.lower()]
    assert len(disc) == 1
    disc_top[side] = max(v.co.z for o in disc for v in o.data.vertices)
result = {"status":"PASS coordinate locks, upright core, shared tangent neck boundary, grounded feet and analytic hip enclosure",
          "lockedHeadLegHipMeshes":540,"lockedNeckVertices":1984,
          "sagittalCoreVolumeAxisDegrees":float(angle),"neckTangentMaxCoordinateError":tangent_error,
          "maximumHipEllipsoidEquation":max_hip,"feetMinimumZ":feet,
          "ankleDiscTopZ":disc_top,"wingTips":r["wings"],
          "wingTipAboveDiscTop":{side:r["wings"][side]["tipZ"]>disc_top[side] for side in ("left","right")},
          "scriptSha256":hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
          "limits":["Axis excludes separate posterior covering and frozen neck",
                    "Analytic enclosure also needs projected all-angle coverage evidence",
                    "Visible silhouette/join quality is not proved by hash/tangent checks alone"]}
(OUT / "primary-08d-regional-check.json").write_text(json.dumps(result,indent=2)+"\n")
print("UPRIGHT_CHECK_WRITTEN",OUT / "primary-08d-regional-check.json",flush=True)
