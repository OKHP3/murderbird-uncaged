"""Secondary visual armor: irregular physical shingles, not a texture grid.
Coordinates stay in the accepted native Z-up frame. No donor or camera edits.
"""
import math
import bpy
import bmesh
import numpy as np
from mathutils import Vector


def mesh_object(name,vertices,faces,material,region,role,side=None):
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(vertices,[],faces);mesh.update()
    bm=bmesh.new();bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    if bm.calc_volume(signed=True)<0:bmesh.ops.reverse_faces(bm,faces=list(bm.faces))
    assert all(e.is_manifold for e in bm.edges),name
    assert bm.calc_volume(signed=True)>1e-12,name
    bm.to_mesh(mesh);bm.free();mesh.update()
    for face in mesh.polygons:face.use_smooth=True
    ob=bpy.data.objects.new("V2 secondary | "+name,mesh);bpy.context.scene.collection.objects.link(ob)
    mesh.materials.append(material);ob["v2_region"]=region;ob["v2_form_role"]=role
    ob["v2_stage"]="Secondary 01 review candidate; accepted 10 base, new armor NOT ACCEPTED"
    if side:ob["anatomical_side"]=side
    return ob


def closed_plate(name,sampler,material,region,role,side=None,nu=11,nv=11):
    vertices=[]
    for inner in (False,True):
        for v in np.linspace(0,1,nv):
            for u in np.linspace(-1,1,nu):vertices.append(tuple(sampler(float(u),float(v),inner)))
    n=nu*nv;faces=[]
    for i in range(nv-1):
        for j in range(nu-1):
            a=i*nu+j;b=a+1;c=a+nu
            faces.extend([(a,b,c+1,c),(n+c,n+c+1,n+b,n+a)])
    edge=list(range(nu))+[i*nu+nu-1 for i in range(1,nv)]
    edge +=[(nv-1)*nu+j for j in reversed(range(nu-1))]
    edge +=[i*nu for i in reversed(range(1,nv-1))]
    faces.extend([(a,b,n+b,n+a) for a,b in zip(edge,edge[1:]+edge[:1])])
    ob=mesh_object(name,vertices,faces,material,region,role,side)
    return ob


def add_fastener(buffer,sampler,outward,radius=.0032):
    center=Vector(sampler(0,.16,False))
    du=Vector(sampler(.01,.16,False))-Vector(sampler(-.01,.16,False))
    dv=Vector(sampler(0,.17,False))-Vector(sampler(0,.15,False))
    n=du.cross(dv).normalized()
    if n.dot(Vector(outward))<0:n=-n
    a=du.normalized();b=n.cross(a).normalized();start=len(buffer[0]);segments=12
    for height,scale in ((.0005,1),(.003,.72)):
        for j in range(segments):
            p=center+height*n+radius*scale*(math.cos(j*math.tau/segments)*a+math.sin(j*math.tau/segments)*b)
            buffer[0].append(tuple(p))
    buffer[1].extend([(start+j,start+(j+1)%segments,start+segments+(j+1)%segments,start+segments+j)
                      for j in range(segments)])
    buffer[1].extend([tuple(start+j for j in reversed(range(segments))),
                      tuple(start+segments+j for j in range(segments))])


def irregular_cells(lo,hi,count,rng):
    weights=rng.uniform(.73,1.28,count);bounds=np.r_[lo,lo+(hi-lo)*np.cumsum(weights)/weights.sum()]
    return [(float(a),float(b)) for a,b in zip(bounds,bounds[1:])]


class BreastSurface:
    def __init__(self,body,cx,profile,interpolate):
        self.body=body;self.cx=cx;self.profile=profile;self.interpolate=interpolate
        self.zs=np.linspace(.70,1.76,121);self.theta=np.linspace(-1.48,1.48,161);self.maps=[];self.lengths=[]
        for z in self.zs:
            points=[self.ray(float(z),float(t))[0] for t in self.theta]
            cumulative=np.r_[0,np.cumsum(np.linalg.norm(np.diff(points,axis=0),axis=1))]
            self.maps.append(cumulative/cumulative[-1]);self.lengths.append(float(cumulative[-1]))

    def ray(self,z,theta):
        cy,rx,ry=self.interpolate(self.profile,z)
        d=Vector((math.sin(theta),-math.cos(theta),0))
        center=Vector((self.cx,float(cy),z))
        hit,p,n,index=self.body.ray_cast(center+d*3,-d,distance=6)
        if not hit:raise RuntimeError("Breast surface ray missed accepted body")
        return np.array(p,dtype=float),np.array(d,dtype=float)

    def sample(self,z,fraction):
        assert .70<=z<=1.76 and 0<=fraction<=1
        pos=(z-self.zs[0])/(self.zs[-1]-self.zs[0])*(len(self.zs)-1)
        a=min(len(self.zs)-2,int(pos));t=pos-a
        theta=np.interp(fraction,self.maps[a],self.theta)*(1-t)+np.interp(fraction,self.maps[a+1],self.theta)*t
        return self.ray(z,float(theta))

    def length(self,z):return float(np.interp(z,self.zs,self.lengths))


def breast_armor(body,cx,profile,interpolate,clay,dark,rng):
    surface=BreastSurface(body,cx,profile,interpolate)
    plates=[];rows=[];fasteners=([],[])
    for row,nominal_top in enumerate(np.arange(1.69,.83,-.084)):
        length=surface.length(float(nominal_top-.07))
        count=max(5,int(round(.94*length/rng.uniform(.095,.115))))
        cells=irregular_cells(.03,.97,count,rng);row_plates=[]
        for col,(lo,hi) in enumerate(cells):
            top=float(nominal_top+rng.uniform(-.010,.010))
            height=min(float(rng.uniform(.132,.161)),top-.715)
            center=(lo+hi)*.5;half=(hi-lo)*.57
            half=min(half,center-.015,.985-center)
            skew=float(rng.uniform(-.045,.045))*(hi-lo)

            def sampler(u,v,inner,top=top,height=height,center=center,half=half,skew=skew):
                # The rounded bottom corners rise while the middle tip drops.
                width=.84+.17*math.sin(math.pi*v)-.14*v*v
                z=top-height*v+.14*height*v**6*u*u
                f=center+u*half*width+skew*(v-.5)
                p,d=surface.sample(float(z),float(f))
                lift=.008+.016*v**2+.002*abs(u)**4
                return p+d*(lift-(.0035 if inner else 0))

            ob=closed_plate(f"breast shingle {row:02d}-{col:02d}",sampler,clay,"breast","breast-shingle")
            ob["course"]=row;ob["cell"]=col;ob["root_z"]=top;ob["plate_height"]=height
            ob["root_arc_fraction"]=center;ob["plate_thickness"]=.0035;ob["lifted_tip"]=True
            _,direction=surface.sample(top-height*.16,center)
            add_fastener(fasteners,sampler,direction)
            row_plates.append(ob.name);plates.append(ob.name)
        rows.append({"course":row,"count":count,"nominalTopZ":float(nominal_top),"plates":row_plates})
    mesh_object("breast root fasteners",*fasteners,dark,"breast","armor-fasteners")
    return {"plates":plates,"rows":rows,"count":len(plates),"thickness":.0035,
            "tipLift":.024,"method":"Irregular physical arc-length cells and staggered variable-height shield shingles",
            "limits":["Hidden inter-plate overlap is intentional; not a collision-free engineered assembly",
                      "The accepted body, including the deferred crease, is not reshaped"]}


def wing_armor(shell,side,clay,dark,rng):
    sign=-1 if side=="left" else 1
    # Accepted shell remains exact; only its neutral underlayer assignment changes.
    nz,ny=121,33
    vertices=np.array([tuple(v.co) for v in shell.data.vertices]).reshape(2,nz,ny,3)[0]
    shell.data.materials[0]=dark

    def surface(t,u):
        t=max(.002,min(.998,float(t)));u=max(.002,min(.998,float(u)))
        z=t*(nz-1);y=u*(ny-1);i=min(nz-2,int(z));j=min(ny-2,int(y));a=z-i;b=y-j
        return ((vertices[i,j]*(1-b)+vertices[i,j+1]*b)*(1-a)+
                (vertices[i+1,j]*(1-b)+vertices[i+1,j+1]*b)*a)

    plates=[];rows=[];fasteners=([],[]);repair=[]
    for row,top in enumerate(np.linspace(.985,.23,8)):
        center_t=float(top-.08)
        cols=4 if row<2 else 3 if row<5 else 2
        # One non-mirrored repair belongs to anatomical left, not image-left.
        split=.32+.065*row+.027*math.sin(row*1.8)
        repair_course=side=="left" and row<4
        if repair_course:
            cells=irregular_cells(.035,split-.018,max(1,cols//2),rng)
            cells+=irregular_cells(split+.018,.965,max(1,cols-cols//2),rng)
        else:cells=irregular_cells(.035,.965,cols,rng)
        for col,(lo,hi) in enumerate(cells):
            center=(lo+hi)*.5;half=(hi-lo)*(.50 if repair_course else .56)
            half=min(half,center-.012,.988-center)
            h=float(rng.uniform(.176,.201) if row<7 else rng.uniform(.212,.220))
            root=float(top+rng.uniform(-.006,.006))

            def sampler(u,v,inner,center=center,half=half,h=h,root=root):
                width=.86+.16*math.sin(math.pi*v)-.17*v*v
                t=root-h*v+.12*h*v**6*u*u
                p=surface(t,center+u*half*width)
                p[0]+=sign*(.006+.014*v*v+.0015*abs(u)**4-(.003 if inner else 0))
                return p

            ob=closed_plate(f"{side} wing feather {row:02d}-{col:02d}",sampler,clay,"wing."+side,"wing-feather",side,nv=13)
            ob["course"]=row;ob["cell"]=col;ob["plate_thickness"]=.003;ob["lifted_tip"]=True
            plates.append(ob.name);add_fastener(fasteners,sampler,(sign,0,0),.0027)
        rows.append({"course":row,"count":len(cells),"rootT":float(top),"repairSplit":float(split) if repair_course else None})
        if side=="left" and row in (0,2,3):
            def lug(u,v,inner,t=center_t,center=split):
                p=surface(t+.013*(.5-v),center+u*.064)
                p[0]-=.023-(.003 if inner else 0)
                return p
            ob=closed_plate(f"left shoulder repair bridge {row}",lug,clay,"wing.left","repair-bridge","left",nu=7,nv=5)
            ob["repair_seam_id"]="inherited-left-shoulder";repair.append(ob.name)
    mesh_object(side+" wing root fasteners",*fasteners,dark,"wing."+side,"armor-fasteners",side)
    return {"plates":plates,"count":len(plates),"rows":rows,"thickness":.003,
            "repairBridges":repair,"repairSeamId":"inherited-left-shoulder" if side=="left" else None,
            "limits":["Repair path is a disclosed proposal; reference does not certify its hidden topology",
                      "Underlying shell, stance and accepted proportions unchanged"]}
