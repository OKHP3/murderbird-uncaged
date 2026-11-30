"""Normal-only body fairing and a thin conformal longer wing.
Approved body positions/topology stay exact, including the chest-front outline.
"""
import math
import bpy
import numpy as np
from mathutils import Vector


def fair_normals(body):
    mesh=body.data
    original=np.array([tuple(v.normal) for v in mesh.vertices]).reshape(-1,64,3)
    filtered=original.copy()
    for _ in range(120):
        v=filtered.copy()
        v[1:-1] += .45*(.5*(filtered[:-2]+filtered[2:])-filtered[1:-1])
        filtered=v
    for _ in range(32):
        filtered += .35*(.5*(np.roll(filtered,1,axis=1)+np.roll(filtered,-1,axis=1))-filtered)
    filtered /= np.maximum(1e-12,np.linalg.norm(filtered,axis=2))[:,:,None]
    z=np.array([v.co.z for v in mesh.vertices]).reshape(-1,64).mean(axis=1)
    blend=np.clip((1.81-z)/.10,0,1)[:,None,None]
    normals=filtered*blend+original*(1-blend)
    normals /= np.maximum(1e-12,np.linalg.norm(normals,axis=2))[:,:,None]
    mesh.normals_split_custom_set_from_vertices(normals.reshape(-1,3).tolist())
    mesh.update()
    return normals.reshape(-1,3),{
        "method":"Custom normal field only; every body vertex and face remains exact",
        "rmsVerticalNormalStepBefore":float(np.sqrt(np.mean(np.diff(original,axis=0)**2))),
        "rmsVerticalNormalStepAfter":float(np.sqrt(np.mean(np.diff(normals,axis=0)**2))),
        "frontNormalJumpBefore":float(np.linalg.norm(original[:,1]-original[:,-1],axis=1).mean()),
        "frontNormalJumpAfter":float(np.linalg.norm(normals[:,1]-normals[:,-1],axis=1).mean()),
        "limits":["Smooths the visible shading, not the underlying waviness/keel curvature",
                  "Does not move or recess any locked hip/knee housing"]}


def conformal_wings(body,normals,clay,cx,profile,interpolate):
    scene=bpy.context.scene
    for ob in list(scene.objects):
        if str(ob.get("v2_region","")).startswith("wing."):
            bpy.data.objects.remove(ob,do_unlink=True)
    results={}
    shoulder=1.585;tip=.6362962075334768;nz=121;ny=19
    body_bottom=min(v.co.z for v in body.data.vertices)
    for sign,side in [(-1,"left"),(1,"right")]:
        vertices=[];vertex_normals=[];misses=0
        for layer in range(2):
            for i,z in enumerate(np.linspace(tip,shoulder,nz)):
                t=i/(nz-1)
                sample_z=float(max(z,body_bottom+.001))
                cy,rx,ry=interpolate(profile,sample_z)
                center=cy+.47*ry
                half=min(.125*max(.001,math.sin(math.pi*t))**.65*
                         (1+.055*math.sin(t*math.tau*5)),.40*ry)
                for j in range(ny):
                    y=center+half*(2*j/(ny-1)-1)
                    origin=Vector((cx+sign*3,float(y),sample_z))
                    hit,p,normal,index=body.ray_cast(origin,Vector((-sign,0,0)),distance=6)
                    if not hit:
                        raise RuntimeError("Conformal wing ray missed the locked body")
                    if z<body_bottom:
                        taper=max(.12,(z-tip+.001)/(body_bottom-tip+.001))
                        p.x=cx+(p.x-cx)*taper;misses+=1
                    # 0.7mm outer skin, 2mm embedded return. No 5cm proud flange.
                    x=p.x+sign*(.0007 if layer==0 else -.002)
                    vertices.append((float(x),float(y),float(z)))
                    n=normals[list(body.data.polygons[index].vertices)].mean(axis=0)
                    n/=max(1e-12,np.linalg.norm(n))
                    vertex_normals.append((n if layer==0 else -n).tolist())
        count=nz*ny;faces=[]
        for i in range(nz-1):
            for j in range(ny-1):
                a=i*ny+j;b=a+1;c=a+ny
                faces += [(a,b,c+1,c),(count+c,count+c+1,count+b,count+a)]
        perimeter=list(range(ny))+[i*ny+ny-1 for i in range(1,nz)]
        perimeter += [(nz-1)*ny+j for j in reversed(range(ny-1))]
        perimeter += [i*ny for i in reversed(range(1,nz-1))]
        faces += [(a,b,b+count,a+count) for a,b in zip(perimeter,perimeter[1:]+perimeter[:1])]
        mesh=bpy.data.meshes.new(side+" thin conformal wing")
        mesh.from_pydata(vertices,[],faces);mesh.update()
        import bmesh
        bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
        bm.to_mesh(mesh);bm.free();mesh.update()
        for p in mesh.polygons:p.use_smooth=True
        mesh.normals_split_custom_set_from_vertices(vertex_normals)
        ob=bpy.data.objects.new("V2 primary | 09 "+side+" long flush scalloped wing",mesh)
        scene.collection.objects.link(ob);mesh.materials.append(clay)
        ob["v2_region"]="wing."+side;ob["anatomical_side"]=side
        results[side]={"shoulderZ":shoulder,"tipZ":tip,"length":shoulder-tip,
                       "outerStandOff":.0007,"embeddedReturn":.002,
                       "belowBodyExtrapolatedVertices":misses,
                       "limits":["Tiny pointed overhang below body; inspect rear masks for any remaining edge pixels"]}
    return results
