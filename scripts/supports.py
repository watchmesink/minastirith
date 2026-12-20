"""Survey the high residential envelopes against the actual fixed works.

Test every triangle in the exported walls, courts and landmarks. A positive
gap on any normal certifies separation. We use a conservative prism around
each building, including its widest projections, up to the highest flue.
"""

import numpy as np
from spatial import pieces

ASSETS=('structure','defences','courts','landmarks','landscape-near')
CURB=.15   # Start above the street, ignoring the plinth and paving joints.
LIMIT=.4   # Report a lower bound. Further faces need no fine pass.


def intervals(folder,heights):
    names,faces,labels=[],[],[]
    for stem in ASSETS:
        for node,material,tri in pieces(folder/(stem+'.glb'),labelled=True):
            labels.append(np.full(len(tri),len(names),dtype=np.int16))
            names.append((node,material))
            faces.append(tri)
    points=np.concatenate(faces)
    tags=np.concatenate(labels)
    del faces,labels
    low,high=points.min(axis=1),points.max(axis=1)
    for bottom,top in zip(heights,heights[1:]):
        use=(low[:,1]<top+LIMIT)&(high[:,1]>bottom+CURB)
        yield Section(points[use],low[use],high[use],tags[use],names,bottom,top)


def axes(poly):
    sides=np.roll(poly,1,axis=-2)-poly
    normals=sides[...,::-1]*[1,-1]
    return normals/np.maximum(np.linalg.norm(normals,axis=-1,keepdims=True),1.e-10)


def separation(outline,triangles):
    """Signed distance on axes of both plans. A triangle viewed edge-on
    can reduce to a segment or point, so ignore zero projected axes.
    """
    directions=axes(outline).T
    house=outline@directions
    walls=triangles@directions
    gap=np.maximum(walls.min(1)-house.max(0),house.min(0)-walls.max(1)).max(1)
    use=np.flatnonzero(gap<LIMIT)
    if use.size:
        t=triangles[use]
        directions=axes(t).swapaxes(1,2)
        house=outline@directions
        walls=t@directions
        other=np.maximum(walls.min(1)-house.max(1),house.min(1)-walls.max(1))
        other[np.linalg.norm(directions,axis=1)<.5]=-np.inf
        gap[use]=np.maximum(gap[use],other.max(1))
    return gap


class Section:
    def __init__(self,tri,lo,hi,labels,names,bottom,top):
        self.tri=tri
        self.low=lo.T.copy()
        self.high=hi.T.copy()
        self.tags=labels
        self.names=names
        self.bottom=bottom
        self.top=top

    def clearance(self,shell):
        polygon,h,a,b=shell
        roof=self.bottom+h
        if roof>=self.top:raise ValueError('Increase the vertical search interval')
        lo,hi=self.low,self.high
        ix=np.flatnonzero((lo[0]<b[0]+LIMIT)&(hi[0]>a[0]-LIMIT)&
                          (lo[2]<b[1]+LIMIT)&(hi[2]>a[1]-LIMIT)&(lo[1]<roof+LIMIT))
        if not len(ix):return LIMIT,None
        # Project all three vertices of each face, even when one of them
        # is below the pavement or above the roof. This cannot hide a hit.
        gap=np.maximum(separation(polygon,self.tri[ix][:,:,(0,2)].astype(float)),lo[1,ix]-roof)
        j=gap.argmin()
        return min(LIMIT,float(gap[j])),self.names[self.tags[ix[j]]]
