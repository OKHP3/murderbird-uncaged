"""One crown-cap and proud closed-wing construction; no camera/stance edits."""
import math
import bpy
import bmesh
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree


def make_mesh(name,vertices,faces,material,region):
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(vertices,[],faces);mesh.update()
    bm=bmesh.new();bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    if bm.calc_volume(signed=True)<0:bmesh.ops.reverse_faces(bm,faces=list(bm.faces))
    assert all(e.is_manifold for e in bm.edges),name
    assert bm.calc_volume(signed=True)>0,name
    bm.to_mesh(mesh);bm.free();mesh.update()
    for f in mesh.polygons:f.use_smooth=True
    ob=bpy.data.objects.new("V2 primary | 10 "+name,mesh);bpy.context.scene.collection.objects.link(ob)
    mesh.materials.append(material);ob["v2_region"]=region;ob["v2_stage"]="10 ONE shape attempt / NOT ACCEPTED"
    return ob


def bvh(objects):
    vertices=[];faces=[]
    for o in objects:
        start=len(vertices);vertices.extend([o.matrix_world@v.co for v in o.data.vertices])
        faces.extend([tuple(start+i for i in p.vertices) for p in o.data.polygons])
    return BVHTree.FromPolygons(vertices,faces,all_triangles=False)


def crown_cap(cx,clay):
    heads=[o for o in bpy.context.scene.objects if o.type=="MESH" and o.get("v2_region")=="head"]
    left=next(o for o in heads if "left thick crown to beak brow plate" in o.name)
    right=next(o for o in heads if "right thick crown to beak brow plate" in o.name)
    L=np.array([tuple(v.co) for v in left.data.vertices]).reshape(7,4,3)
    R=np.array([tuple(v.co) for v in right.data.vertices]).reshape(7,4,3)
    surface=bvh(heads);rows=49;cols=51;top=[];inner=[];bridges=0
    for row in range(rows):
        t=row*(len(L)-1)/(rows-1);i=min(len(L)-2,int(t));f=t-i
        l=L[i,3]*(1-f)+L[i+1,3]*f
        r=R[i,2]*(1-f)+R[i+1,2]*f
        center=surface.ray_cast(Vector((cx,float(l[1]),3)),Vector((0,0,-1)),3)[0]
        if center is None:raise RuntimeError("Crown center missed source head")
        width=r[0]-l[0]
        fractions=sorted(list(np.linspace(-1,1,49))+[-1+.048/width,1-.048/width])
        for j,s in enumerate(fractions):
            x=l[0]+(s+1)*.5*width;y=float(l[1]);edge=float(l[2])
            hit=surface.ray_cast(Vector((float(x),y,3)),Vector((0,0,-1)),3)[0]
            if j in (0,cols-1):z=edge
            elif hit is not None:z=max(edge,float(hit.z))
            else:
                # Explicit bridge across pre-existing inter-part gaps, not an
                # assertion that this proposed point came from the reference.
                z=edge+max(0,float(center.z)-edge)*math.sqrt(max(0,1-s*s));bridges+=1
            thickness=.009+.037*abs(s)**6
            top.append((float(x),y,z));inner.append((float(x),y,z-thickness))
    n=rows*cols;faces=[]
    for i in range(rows-1):
        for j in range(cols-1):
            a=i*cols+j;b=a+1;c=a+cols
            faces.extend([(a,b,c+1,c),(n+c,n+c+1,n+b,n+a)])
    edge=list(range(cols))+[i*cols+cols-1 for i in range(1,rows)]
    edge +=[(rows-1)*cols+j for j in reversed(range(cols-1))]
    edge +=[i*cols for i in reversed(range(1,rows-1))]
    faces.extend([(a,b,n+b,n+a) for a,b in zip(edge,edge[1:]+edge[:1])])
    cap=make_mesh("one wide curved crown and overhanging brow cap",top+inner,faces,clay,"head")
    cap["v2_head_subregion"]="brow-cap"
    cap_bvh=bvh([cap]);sunk=0
    for o in heads:
        if not any(s in o.name for s in ("frontal casting under the brow","poll cap and flared back hem",
                                        "dark orbital and occipital bed")):continue
        for v in o.data.vertices:
            p=cap_bvh.ray_cast(Vector((v.co.x,v.co.y,3)),Vector((0,0,-1)),3)[0]
            if p is not None and p.z-.055<v.co.z<=p.z+.00001:
                v.co.z=min(v.co.z,p.z-.056);sunk+=1
        o.data.update()
    removed=[]
    retired=(left,right)+tuple(o for o in heads if "brow rivet" in o.name)
    remaining=[o for o in heads if o not in retired]
    for o in retired:
        removed.append(o.name);bpy.data.objects.remove(o,do_unlink=True)
    sockets=[];eyes=[]
    for o in remaining:
        if "deep dark orbital cup" in o.name:
            for v in o.data.vertices:v.co.x=cx+(v.co.x-cx)*(.145/.211)
            o.data.update();o.name=o.name.replace("09","10").replace("deep dark orbital cup","inset flush orbital cup")
            sockets.append(o.name)
        if "recessed spherical eye" in o.name:
            sign=-1 if "left" in o.name else 1
            for v in o.data.vertices:v.co.x+=sign*(.100-.155)
            o.data.update();o.name=o.name.replace("09","10")
            eyes.append(o.name)
    return {"name":cap.name,"closedShells":1,"sourceGapBridges":bridges,
            "underlayVerticesSunk":sunk,"retiredStrapsAndRivets":removed,
            "socketMaximumDepth":.145,"eyeFrontDepth":.128,"sockets":sockets,"eyes":eyes,
            "limits":["Outer head-mask check is separate; filling internal eye holes is not an outline change",
                      "No head scaling or beak/crest coordinate edits; no finishing or cast-shadow changes"]}


def wing_shells(body,clay,cx,profile,interpolate):
    for ob in list(bpy.context.scene.objects):
        if str(ob.get("v2_region","")).startswith("wing."):bpy.data.objects.remove(ob,do_unlink=True)
    results={};shoulder=1.585;tip=.6362962075334768;nz=121;ny=33
    bottom=min(v.co.z for v in body.data.vertices)
    for sign,side in [(-1,"left"),(1,"right")]:
        vertices=[];rays=0
        for layer,offset in enumerate((.026,.010)):
            for i,z in enumerate(np.linspace(tip,shoulder,nz)):
                t=i/(nz-1);sample_z=float(max(z,bottom+.001))
                cy,rx,ry=interpolate(profile,sample_z)
                center=cy+.40*ry
                half=min(.125*max(.001,math.sin(math.pi*t))**.65*
                         (1+.11*math.sin(t*math.tau*5)),.40*ry)
                for j in range(ny):
                    y=float(center+half*(2*j/(ny-1)-1))
                    hit,p,normal,index=body.ray_cast(Vector((cx+sign*3,y,sample_z)),
                                                   Vector((-sign,0,0)),distance=6)
                    if not hit:raise RuntimeError("Wing shell missed actual faired body")
                    if z<bottom:p.x=cx+(p.x-cx)*max(.12,(z-tip+.001)/(bottom-tip+.001))
                    vertices.append((float(p.x+sign*offset),y,float(z)));rays+=1
        count=nz*ny;faces=[]
        for i in range(nz-1):
            for j in range(ny-1):
                a=i*ny+j;b=a+1;c=a+ny
                faces.extend([(a,b,c+1,c),(count+c,count+c+1,count+b,count+a)])
        perimeter=list(range(ny))+[i*ny+ny-1 for i in range(1,nz)]
        perimeter +=[(nz-1)*ny+j for j in reversed(range(ny-1))]
        perimeter +=[i*ny for i in reversed(range(1,nz-1))]
        faces.extend([(a,b,b+count,a+count) for a,b in zip(perimeter,perimeter[1:]+perimeter[:1])])
        ob=make_mesh(side+" continuous thick scalloped wing shell",vertices,faces,clay,"wing."+side)
        ob["anatomical_side"]=side
        results[side]={"name":ob.name,"shoulderZ":shoulder,"tipZ":tip,"length":shoulder-tip,
                       "grid":[nz,ny],"outerOffsetX":.026,"innerOffsetX":.010,
                       "edgeThicknessX":.016,"rays":rays,
                       "limits":["Small below-body pointed section extrapolated as disclosed in 09",
                                 "Dense face-sample clearance and visible occlusion are separately checked"]}
    return results
