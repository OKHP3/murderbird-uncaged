"""Read-only projected back guide and knee-height keel evidence."""
import json
import math
import hashlib
from collections import Counter
from pathlib import Path

import bpy
import numpy as np

OUT = Path(__file__).resolve().parent / "outputs"
assert Path(bpy.data.filepath).resolve() == OUT / "primary-08d-smooth.blend"
r = json.loads((OUT / "primary-08d-smooth-build.json").read_text())
base = json.loads((OUT / "primary-08c-build.json").read_text())
s = r["similarity"]["scale"];t = np.array(r["similarity"]["translationNativeXYZ"])
body = next(o for o in bpy.context.scene.objects if o.get("v2_regions") == "breast,neck,pelvis,rear-bustle")
with bpy.data.libraries.load(str(OUT / "primary-08d.blend"),link=False) as (src,dst):
    dst.objects = list(src.objects)
old = next(o for o in dst.objects if o and o.get("v2_regions") == "breast,neck")
frozen = {tuple(v.co) for v in old.data.vertices[r["parentNeckStartIndex"]:]}
new_points = np.array([tuple(v.co) for v in body.data.vertices if tuple(v.co) not in frozen])
neck_points = np.array(list(frozen))
az,el = math.radians(-65),math.radians(7)
right = np.array([math.cos(az),math.sin(az),0.])
toward = np.array([math.sin(az),-math.cos(az),0.])
up = -toward*math.sin(el)+np.array([0.,0.,math.cos(el)])
back = toward*math.cos(el)+np.array([0.,0.,math.sin(el)])
camera = np.array([0.,-.07,.99])+back*4.8
k = 360/math.tan(math.radians(15))
guide = [(88,377),(92,350),(105,321),(121,289),(139,258),(166,231),(191,215),(217,207),(241,203),(261,207)]


def above_guide(points):
    q = points-camera;depth = -(q@back)
    screen = np.column_stack((300+k*(q@right)/depth,360-k*(q@up)/depth))
    differences = [];visible = []
    depsgraph = bpy.context.evaluated_depsgraph_get()
    from mathutils import Vector
    for point,(x,y) in zip(points,screen):
        if not (guide[0][0] <= x <= guide[-1][0] and y < 270):
            continue
        for a,b in zip(guide[:-1],guide[1:]):
            if a[0] <= x <= b[0]:
                guide_y = a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])
                if guide_y-y > 3:
                    sample = (float(x),float(y),float(guide_y-y))
                    differences.append(sample)
                    direction = Vector(point-camera)
                    length = direction.length
                    hit,location,normal,index,ob,matrix = bpy.context.scene.ray_cast(
                        depsgraph,Vector(camera),direction.normalized(),distance=length+.001)
                    if hit and (location-Vector(point)).length < .0005:
                        visible.append(sample)
                break
    return {"verticesMoreThanThreePixelsAbove":len(differences),
            "maximumExcessPixels":max((v[2] for v in differences),default=0),
            "rayVisibleExcessVertices":len(visible),
            "maximumRayVisibleExcessPixels":max((v[2] for v in visible),default=0),
            "worstVisibleSamples":sorted(visible,key=lambda v:-v[2])[:5]}


source = (new_points-t)/s
keel_min = float(new_points[source[:,1] <= 0,2].min())
rear_min = float(new_points[source[:,1] >= .30,2].min())
knee_z = base["pivots"]["left"]["knee"][2]
result = {"status":"Supplemental boundary-vertex diagnostic, not a raster silhouette pass",
          "newTorsoAboveBackGuide":above_guide(new_points),
          "neckExcludedFromBodyBackGuideVertices":len(neck_points),
          "forwardKeelMinimumZ":keel_min,"rearCoveringMinimumZ":rear_min,"lockedKneeZ":knee_z,
          "keelMinusKneeZ":keel_min-knee_z,"rearMinusKneeZ":rear_min-knee_z,
          "limits":["Tests the disclosed upper-back polyline only, X=88..261 and Y<270",
                    "Counts vertices, not visible pixels or exterior-only contour",
                    "Head/neck legitimately rise above the body back guide, so are excluded",
                    "No neck vertices were changed"],
          "scriptSha256":hashlib.sha256(Path(__file__).read_bytes()).hexdigest()}
with (OUT / "primary-08d-smooth-back-guide-check.json").open("x") as f:
    f.write(json.dumps(result,indent=2)+"\n")
print(json.dumps(result,indent=2),flush=True)
