"""Upright torso construction and a tangent-matched frozen-neck boundary.

The core's sagittal volume-moment axis is measured, not inferred from a label.
Rear covering is a separate low visual mass around the unchanged hip pivots.
"""
import math

import numpy as np


def hermite(a, b, da, db, h, t):
    return ((2*t**3-3*t*t+1)*a+(t**3-2*t*t+t)*h*da
            +(-2*t**3+3*t*t)*b+(t**3-t*t)*h*db)


def core_ring(z, depth, slope):
    rows = [(.80,.035,.04),(.84,.17,.15),(.92,.30,.25),
            (1.04,.40,.31),(1.16,.42,.33),(1.25,.36,.30)]
    i = next((j for j in range(len(rows)-1) if z <= rows[j+1][0]), len(rows)-2)
    a,b = rows[i:i+2]
    t = (z-a[0])/(b[0]-a[0])
    # Smooth easing between radius guides avoids horizontal shelf rings.
    t = t*t*(3-2*t)
    rx = a[1]*(1-t)+b[1]*t
    ry = (a[2]*(1-t)+b[2]*t)*depth
    cy = -.08+(1.25-z)*slope
    return np.array([(rx*math.sin(j*math.tau/64), cy-ry*math.cos(j*math.tau/64), z)
                     for j in range(64)])


def body_rings(neck, depth, slope):
    first, second = np.array(neck[0]), np.array(neck[1])
    z0 = float(first[:,2].mean())
    dz = float(second[:,2].mean())-z0
    derivative = (second-first)/dz
    start_z = 1.25
    start = core_ring(start_z,depth,slope)
    start_derivative = (core_ring(start_z+.00001,depth,slope)-
                        core_ring(start_z-.00001,depth,slope))/.00002
    rings = [core_ring(z,depth,slope) for z in np.linspace(.80,start_z,65)[:-1]]
    # Stop one frozen ring spacing below the original boundary. The last
    # edge and first frozen neck edge have precisely the same tangent.
    end_z = z0-dz
    end = first-derivative*dz
    for t in np.linspace(0,1,20):
        rings.append(hermite(start,end,start_derivative,derivative,end_z-start_z,t))
    return rings, first


def volume_axis(rings):
    """Cross-section quadrature of the core through its neck opening."""
    sums = np.zeros(6)
    for a,b in zip(rings[:-1],rings[1:]):
        z = (a[:,2].mean()+b[:,2].mean())/2
        dz = b[:,2].mean()-a[:,2].mean()
        rx = (np.ptp(a[:,0])+np.ptp(b[:,0]))/4
        ry = (np.ptp(a[:,1])+np.ptp(b[:,1]))/4
        cy = (a[:,1].min()+a[:,1].max()+b[:,1].min()+b[:,1].max())/4
        weight = math.pi*rx*ry*dz
        sums += weight*np.array([1,cy,z,cy*cy+ry*ry/4,z*z,cy*z])
    weight,y,z,yy,zz,yz = sums
    covariance = np.array([[yy/weight-(y/weight)**2,yz/weight-y*z/weight**2],
                           [yz/weight-y*z/weight**2,zz/weight-(z/weight)**2]])
    values,vectors = np.linalg.eigh(covariance)
    axis = vectors[:,-1]
    if axis[1] < 0:
        axis = -axis
    angle = math.degrees(math.atan2(axis[1],abs(axis[0])))
    return angle, axis, values


def upright_torso(neck):
    # Construction-time parameter selection only: no exported/captured
    # variants are generated. Prefer the fullest core that meets 70 degrees.
    options = []
    for slope in (.10,.15,.20,.25,.30,.36,.42):
        for depth in np.linspace(.28,1.10,83):
            rings,first = body_rings(neck,float(depth),slope)
            angle,axis,values = volume_axis(rings+[first])
            if axis[0] < 0 and 69.5 <= angle <= 70.5:
                options.append((float(depth),-abs(angle-70),slope,rings,first,angle,axis,values))
    if not options:
        raise RuntimeError("No upright core meets the measured 70-degree construction target")
    depth,_,slope,rings,first,angle,axis,values = max(options,key=lambda v:(v[0],v[1]))
    # Copy exactly frozen rings into the final continuous surface, rather
    # than re-evaluating their coordinates from the source-space conversion.
    metrics = {"sagittalVolumeAxisDegrees":float(angle),"coreDepthFactor":depth,
               "coreCenterSlope":slope,"sagittalAxisYZ":axis.tolist(),
               "sagittalMomentEigenvalues":values.tolist(),
               "axisScope":"Main torso through neck opening; excludes separate low posterior covering",
               "axisMethod":"Elliptical cross-section volume quadrature, not vertex-count PCA"}
    return rings,metrics
