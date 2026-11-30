"""Editable head-only forms for checkpoint 09, using the frozen reference view.
No donor edits or whole-head scaling. Body and leg geometry are not touched.
"""
import math
import bpy
import bmesh
import numpy as np
from mathutils import Vector
from mathutils.geometry import tessellate_polygon

A,E = map(math.radians,(-65,7))
R = np.array([math.cos(A),math.sin(A),0.])
H = np.array([math.sin(A),-math.cos(A),0.])
U = -H*math.sin(E)+np.array([0.,0.,math.cos(E)])
B = H*math.cos(E)+np.array([0.,0.,math.sin(E)])
C = np.array([0.,-.07,.99])+B*4.8
K = 360/math.tan(math.radians(15))
LEFT = [(327,21),(300,29),(274,36),(250,50),(235,70),(225,92),
        (224,111),(228,128),(235,152),(242,160),(250,180),(265,198)]


def project(p):
    q=np.array(p)-C;d=-q@B
    return np.array([300+K*(q@R)/d,360-K*(q@U)/d])


def from_pixel(px,py,x):
    direction=-B+(px-300)/K*R+(360-py)/K*U
    return C+direction*((x-C[0])/direction[0])


def object_mesh(name,vertices,faces,material):
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(vertices,[],faces);mesh.update()
    bm=bmesh.new();bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(mesh);bm.free()
    ob=bpy.data.objects.new("V2 primary | 09 "+name,mesh)
    bpy.context.scene.collection.objects.link(ob);mesh.materials.append(material)
    ob["v2_region"]="head";ob["v2_stage"]="09 one attempt / NOT ACCEPTED"
    for face in mesh.polygons:face.use_smooth=True
    return ob


def primitive(name,kind,location,scale,material,radius=1):
    if kind=="sphere":
        bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=20,radius=radius,location=location)
    else:
        bpy.ops.mesh.primitive_cylinder_add(vertices=12,radius=radius,depth=1,location=location,
                                           rotation=(0,math.pi/2,0))
    ob=bpy.context.object;ob.name="V2 primary | 09 "+name;ob.scale=scale
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    ob.data.materials.append(material);ob["v2_region"]="head"
    for face in ob.data.polygons:face.use_smooth=True
    return ob


def silhouette_solid(name,pixels,width,material,cx):
    flat=[from_pixel(px,py,cx) for px,py in pixels]
    n=len(flat);vertices=[]
    for sign in (-1,1):
        for p,(px,py) in zip(flat,pixels):
            q=p.copy();q[0]+=sign*width(px,py);vertices.append(tuple(q))
    vectors=[Vector((0,float(p[1]),float(p[2]))) for p in flat]
    lookup={tuple(p):i for i,p in enumerate(vectors)}
    triangles=tessellate_polygon([vectors]);faces=[]
    for triangle in triangles:
        ids=list(triangle) if isinstance(triangle[0],int) else [lookup[tuple(v)] for v in triangle]
        faces.extend([tuple(reversed(ids)),tuple(i+n for i in ids)])
    faces += [(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    return object_mesh(name,vertices,faces,material)


def rebuild_head(cx,clay,dark):
    old=[o for o in bpy.context.scene.objects if o.get("v2_region")=="head"]
    retired=[]
    remove_terms=("CGH05","CGO13","continuous deep hooked blade","nasal bridge",
                  "cast mandible spar","lateral mandibular cover","upturned mandibular toe",
                  "recessed nasal cup","orbital mounting crescent","orbital brow return",
                  "nasal orbital fender","upper saddle of brow","forward orbital hood",
                  "sloped nasal brow return")
    for ob in old:
        if any(term.lower() in ob.name.lower() for term in remove_terms):
            retired.append(ob.name);bpy.data.objects.remove(ob,do_unlink=True)
    # Pull only skull/feather overhangs toward the fixed rear trace. A 90% warp
    # retains plate thickness instead of collapsing donor-derived pieces.
    moved=0
    back_sorted=sorted((y,x) for x,y in LEFT)
    for ob in [o for o in bpy.context.scene.objects if o.get("v2_region")=="head"]:
        for vertex in ob.data.vertices:
            p=np.array(vertex.co);px,py=project(p)
            if not 25 <= py <= 198:continue
            target=float(np.interp(py,[a for a,b in back_sorted],[b for a,b in back_sorted]))+1.5
            if px < target:
                eps=1e-5;q=p.copy();q[1]+=eps
                derivative=(project(q)[0]-px)/eps
                p[1]+=.90*(target-px)/derivative
                vertex.co=p;moved+=1
        ob.data.update()
    upper=[(402,80),(438,78),(463,108),(480,139),(491,168),(489,187),
           (477,206),(457,218),(466,196),(463,183),(435,177),(411,163),
           (389,153),(372,140),(375,111)]
    jaw=[(372,140),(389,153),(411,163),(435,177),(463,183),
         (450,195),(432,188),(409,176),(386,165),(365,150)]

    def width(px,py):
        return float(np.interp(py,[78,130,168,183,196,218],[.13,.115,.062,.043,.023,.003]))

    silhouette_solid("deep closed upper mandible and overhanging hook",upper,width,clay,cx)
    silhouette_solid("tucked closed lower mandible",jaw,lambda x,y:width(x,y)*.86,clay,cx)
    # Upper and lower polygons share their mouth edge: no open gape. Closed
    # solids touch along that edge; they are intentionally not a rigged joint.
    center=from_pixel(398,99,cx-.155);ey=float(center[1]);ez=float(center[2])
    cut_count=0
    for sign,side in [(-1,"left"),(1,"right")]:
        # A real cavity in the underlying main casting, backed by a dark cup.
        cutter=primitive("temporary socket cutter","sphere",(cx+sign*.205,ey,ez),(.145,.077,.077),dark)
        for ob in list(bpy.context.scene.objects):
            if ob==cutter or ob.get("v2_region")!="head":continue
            if not any(t in ob.name for t in ("dark orbital and occipital bed","frontal casting under the brow","orbital cheek return")):continue
            p=np.array([tuple(v.co) for v in ob.data.vertices])
            if p[:,1].max()<ey-.077 or p[:,1].min()>ey+.077:continue
            bpy.context.view_layer.objects.active=ob
            mod=ob.modifiers.new("09 recessed orbital cavity","BOOLEAN");mod.operation="DIFFERENCE"
            mod.solver="EXACT";mod.object=cutter
            bpy.ops.object.modifier_apply(modifier=mod.name);cut_count+=1
        bpy.data.objects.remove(cutter,do_unlink=True)
        verts=[];faces=[];rows=[(.125,.009),(.135,.025),(.16,.051),(.195,.071),(.211,.074)]
        for depth,radius in rows:
            verts += [(cx+sign*depth,ey+radius*math.cos(j*math.tau/64),
                       ez+radius*math.sin(j*math.tau/64)) for j in range(64)]
        # Closed annular socket: outer wall returns to a smaller rear shell.
        for depth,radius in reversed(rows):
            verts += [(cx+sign*(depth-.004),ey+(radius+.005)*math.cos(j*math.tau/64),
                       ez+(radius+.005)*math.sin(j*math.tau/64)) for j in range(64)]
        for i in range(len(rows)*2):
            for j in range(64):
                a=i*64+j;b=i*64+(j+1)%64;c=((i+1)%(len(rows)*2))*64
                faces.append((a,b,c+(j+1)%64,c+j))
        object_mesh(side+" deep dark orbital cup",verts,faces,dark)
        primitive(side+" recessed spherical eye","sphere",(cx+sign*.155,ey,ez),(.028,.028,.028),clay)
        # Thick crown-to-bill side plate, not a flush optical disc.
        path=[(340,45,.045),(355,53,.13),(374,67,.21),(395,85,.24),
              (412,100,.235),(430,118,.17),(440,132,.125)]
        vertices=[];faces=[]
        for px,py,span in path:
            p=from_pixel(px,py,cx-span);p[0]=cx+sign*span
            for dx,dz in [(-.012,-.023),(.012,-.023),(.012,.023),(-.012,.023)]:
                vertices.append((p[0]+dx,float(p[1]),float(p[2]+dz)))
        for i in range(len(path)-1):
            for j in range(4):
                a=i*4+j;b=i*4+(j+1)%4;faces.append((a,b,b+4,a+4))
        faces += [(3,2,1,0),tuple(range(len(vertices)-4,len(vertices)))]
        object_mesh(side+" thick crown to beak brow plate",vertices,faces,clay)
        for i,(px,py,span) in enumerate(path):
            p=from_pixel(px,py,cx-span);p[0]=cx+sign*(span+.016)
            primitive(side+" brow rivet "+str(i),"bolt",tuple(p),(.006,.006,.006),dark)
    # Low swept-back ragged crown plates, safely below the original crown top.
    for i in range(5):
        y=-.22+i*.046;z=2.127-i*.009;w=.047-i*.005;length=.09+(i%2)*.018
        points=[(cx-w,y-.025,z-.008),(cx+w,y-.025,z-.008),
                (cx+w*.5,y+.032,z+.012),(cx+.012*(i%2-.5),y+length,z-.035),
                (cx-w*.5,y+.032,z+.012)]
        vertices=points+[(x,y,z-.007) for x,y,z in points]
        faces=[tuple(range(5)),tuple(reversed(range(5,10)))]
        faces += [(j,(j+1)%5,(j+1)%5+5,j+5) for j in range(5)]
        ob=object_mesh("low swept ragged crest "+str(i),vertices,faces,clay)
    return {"retiredHeadObjects":retired,"skullVerticesPulledIn":moved,
            "socketBooleanCuts":cut_count,"eyeCenterNativeYZ":[ey,ez],
            "eyeRadius":.028,"eyeOuterDepth":.183,"orbitalRimDepth":.211,
            "eyeRecessBehindRim":.028,"upperHookPixel":[457,218],
            "lowerMandiblePixel":[450,195],"headUniformScale":1.,
            "mouth":"Both closed mandibles share their exact sagittal mouth-edge controls",
            "limits":["Head contours are approximate 3D extrusion of traced controls",
                      "Brow geometrically overhangs the eye; no change to frozen light/shadow settings",
                      "Separate closed mouth solids touch; no articulation or watertight whole-head union"]}
