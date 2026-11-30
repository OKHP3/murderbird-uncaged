"""Camera-constrained 3D elliptical loft; no camera or whole-model fitting.

Body controls use the frozen reference polygon. Chords deliberately absorb
the lower-neck indentation and bridge the wing/leg portions of the contour.
These are disclosed body-segmentation inferences, not a new reference mask.
"""
import math
import numpy as np

BACK = [(235,152),(217,207),(191,215),(166,231),(139,258),(121,289),
        (105,321),(92,350),(88,377),(96,392),(108,400),(210,448),(235,451)]
FRONT = [(372,171),(388,201),(404,228),(414,263),(426,292),(424,320),
         (415,350),(402,379),(386,401),(363,420),(267,450),(235,451)]
A,E = map(math.radians,(-65,7))
RIGHT = np.array([math.cos(A),math.sin(A),0.])
H = np.array([math.sin(A),-math.cos(A),0.])
UP = -H*math.sin(E)+np.array([0.,0.,math.cos(E)])
BACKWARD = H*math.cos(E)+np.array([0.,0.,math.sin(E)])
CAMERA = np.array([0.,-.07,.99])+BACKWARD*4.8
FOCAL = 360/math.tan(math.radians(15))
THETA = np.linspace(0,math.tau,512,endpoint=False)
SKEW = .85
NORMAL = float(np.max(np.sin(THETA)*(1-SKEW*np.cos(THETA))))


def make_ring(cx,cy,rx,ry,z,count=64):
    theta = np.linspace(0,math.tau,count,endpoint=False)
    # Broad rear flanks and a narrower anterior keel. Normalize to retain the
    # stated frontal-width/side-depth ratio, not a hidden width enlargement.
    return np.column_stack((cx+rx*np.sin(theta)*(1-SKEW*np.cos(theta))/NORMAL,
                            cy-ry*np.cos(theta),np.full(count,z)))


def half_width(q,rx):
    if abs(q) >= 1:
        return 0.
    return rx*math.sqrt(1-q*q)*(1+SKEW*q)/NORMAL


def interpolate(rows,x):
    """Shape-preserving cubic with nonzero derivatives between radius guides."""
    p = np.array(rows,dtype=float)
    i = max(0,min(len(p)-2,int(np.searchsorted(p[:,0],x)-1)))
    h = p[i+1,0]-p[i,0];t = np.clip((x-p[i,0])/h,0,1)
    d = np.diff(p[:,1:],axis=0)/np.diff(p[:,0])[:,None]
    m = np.zeros_like(p[:,1:]);m[0]=d[0];m[-1]=d[-1]
    for j in range(1,len(p)-1):
        for k in range(d.shape[1]):
            if d[j-1,k]*d[j,k] > 0:
                m[j,k]=2*d[j-1,k]*d[j,k]/(d[j-1,k]+d[j,k])
    return ((2*t**3-3*t*t+1)*p[i,1:]+(t**3-2*t*t+t)*h*m[i]
            +(-2*t**3+3*t*t)*p[i+1,1:]+(t**3-t*t)*h*m[i+1])


def edge(points,y):
    return float(interpolate([(b,a) for a,b in points],y)[0])


def project(points):
    q = np.array(points)-CAMERA
    depth = -(q@BACKWARD)
    return np.column_stack((300+FOCAL*(q@RIGHT)/depth,360-FOCAL*(q@UP)/depth))


def ratio(z,amplitude):
    # A small lower-flank allowance encloses the already locked hip housings.
    # The central body remains approximately 60% as wide as its sagittal depth.
    return .60+amplitude*math.exp(-((z-1.131616594)/.085)**4)


def residual(parameters,y,cx,amplitude):
    cy,ry,z = parameters
    rx = ry*ratio(z,amplitude)
    p = make_ring(cx,cy,rx,ry,z,512)
    screen = project(p);left=screen[screen[:,0].argmin()];right=screen[screen[:,0].argmax()]
    return np.array([left[0]-edge(BACK,left[1]),right[0]-edge(FRONT,right[1]),
                     (left[1]+right[1])/2-y])


def solve_section(y,cx,amplitude):
    px = (edge(BACK,y)+edge(FRONT,y))/2
    direction = -BACKWARD+(px-300)/FOCAL*RIGHT+(360-y)/FOCAL*UP
    center = CAMERA+direction*((cx-CAMERA[0])/direction[0])
    depth = -np.dot(center-CAMERA,BACKWARD)
    ry = (edge(FRONT,y)-edge(BACK,y))*depth/(2*FOCAL*math.sqrt(RIGHT[1]**2+(.6*RIGHT[0])**2))
    v = np.array([center[1],max(.02,ry),center[2]])
    for _ in range(24):
        error = residual(v,y,cx,amplitude)
        if max(abs(error)) < .015:
            break
        jac = np.column_stack([(residual(v+np.eye(3)[i]*1e-5,y,cx,amplitude)-error)/1e-5 for i in range(3)])
        step = np.linalg.lstsq(jac,-error,rcond=None)[0]
        accepted = False
        for damping in (1,.5,.25,.125,.0625,.03125):
            trial = v+step*damping
            if trial[1] > .003 and np.linalg.norm(residual(trial,y,cx,amplitude)) < np.linalg.norm(error):
                v=trial;accepted=True;break
        if not accepted:
            break
    error = float(max(abs(residual(v,y,cx,amplitude))))
    if error > .2:
        raise RuntimeError(f"Trace section did not converge: row={y}, residual={error}")
    cy,ry,z = v
    return [float(z),float(cy),float(ry*ratio(z,amplitude)),float(ry)],error


def fit_profile(hips,cx):
    diagnostics = []
    for amplitude in np.linspace(0,.24,25):
        solved = [solve_section(float(y),cx,float(amplitude)) for y in np.linspace(175,445,55)]
        rows = sorted(v for v,error in solved)
        equations = []
        for x,y,z in hips:
            cy,rx,ry = interpolate(rows,float(z))
            width = half_width((y-cy)/ry,rx)
            equations.append(((x-cx)/width)**2 if width > 0 else float("inf"))
        excess = float(max(equations))
        diagnostics.append({"hipRatioAllowance":float(amplitude),"maximumHipEquation":excess})
        if excess < .985:
            break
    else:
        raise RuntimeError("No body profile encloses locked hips within the disclosed width allowance")
    z,cy,rx,ry = rows[0]
    rows = [[z-.035,cy+.03,.002,.0033],[z-.026,cy+.018,rx*.48,ry*.48],
            [z-.013,cy+.007,rx*.82,ry*.82]]+rows
    return rows,{"backTraceControls":BACK,"frontTraceControls":FRONT,
        "crossSection":"Rear-biased oval (skew .85), normalized actual width; one continuous loft, no rear pod",
        "hipEquationDefinition":"Squared X occupancy of rear-biased cross-section at each hip vertex YZ",
        "maximumSectionResidualPixels":max(error for v,error in solved),
        "selectedHipRatioAllowance":float(amplitude),"maximumHipEquation":excess,
        "constructionParameterTrials":diagnostics,
        "inferredChords":["Back-of-skull to shoulder absorbs lower-neck indentation",
                          "Lower rear body closes across wing/leg portion of frozen exterior trace",
                          "Small rounded bottom closes below last fitted row 445"],
        "camera":"Frozen -65 degrees, elevation 7, distance 4.8, 600x720, FOV30"}
