# Figures for the Coping with NP-Hardness note: the vertex-cover 2-approximation
# on a small graph, and the metric TSP 2-approximation by doubling a minimum
# spanning tree (the tree, the walk around it, and the shortcut tour).
import math, sys, itertools
from plot import *
out=sys.argv[1] if len(sys.argv)>1 else '.'

def marker_defs():
    return (f'<defs><marker id="al" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto">'
            f'<path d="M2 1L8 5L2 9" fill="none" stroke="{LINE}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker></defs>')

# ---------------------------------------------------------------- vertex cover
def vertex_cover(fname):
    P={'a':(0,0),'b':(1,0),'c':(2,0),'d':(3,0),'e':(4,0),'f':(1,-1),'g':(3,-1)}
    E=[('a','b'),('b','c'),('c','d'),('d','e'),('b','f'),('d','g')]   # in the order the algorithm reads them
    M=[]; used=set()
    for u,v in E:
        if u not in used and v not in used: M.append((u,v)); used|={u,v}
    best=min((S for k in range(len(P)+1) for S in itertools.combinations(P,k) if all(u in S or v in S for u,v in E)),key=len)
    print(f'vertex cover: matching {M}, cover {sorted(used)} ({len(used)}), optimum {best} ({len(best)})')
    W,H=440,270; X=lambda p: 60+80*p[0]; Y=lambda p: 88-86*p[1]
    fig=Figure(W,H,'A maximal matching and the vertex cover made of its endpoints, next to an optimal vertex cover')
    fig.title('Matching edges give the cover')
    for u,v in E:
        m=(u,v) in M
        fig.o.append(f'<line x1="{X(P[u])}" y1="{Y(P[u])}" x2="{X(P[v])}" y2="{Y(P[v])}" stroke="{GOAL if m else MUTED}" stroke-width="{4 if m else 1.5}" stroke-linecap="round"/>')
    for k,(u,v) in enumerate(E):
        mx=(X(P[u])+X(P[v]))/2; my=(Y(P[u])+Y(P[v]))/2
        fig.text(mx+(0 if P[u][1]==P[v][1] else 9),my+(-9 if P[u][1]==P[v][1] else 4),f'{k+1}',anchor='middle',size=11)
    for v,p in P.items():
        if v in best: fig.o.append(f'<circle cx="{X(p)}" cy="{Y(p)}" r="16" fill="none" stroke="{LINE}" stroke-width="2"/>')
        fig.o.append(f'<circle cx="{X(p)}" cy="{Y(p)}" r="11" fill="{PAPER}" stroke="{INK}" stroke-width="1.5"/>')
        if v in used: fig.o.append(f'<circle cx="{X(p)}" cy="{Y(p)}" r="11" fill="{GOAL}" fill-opacity="0.22" stroke="{INK}" stroke-width="1.5"/>')
        fig.text(X(p),Y(p)+4,v,anchor='middle',fill=INK,halo=False)
    y=H-36
    fig.o.append(f'<line x1="20" y1="{y-4}" x2="40" y2="{y-4}" stroke="{GOAL}" stroke-width="4" stroke-linecap="round"/>')
    fig.text(48,y,'matching M, read in the edge order 1 to 6',halo=False)
    fig.o.append(f'<circle cx="30" cy="{y+16}" r="7" fill="{GOAL}" fill-opacity="0.22" stroke="{INK}" stroke-width="1.5"/>')
    fig.text(48,y+20,f'cover C, {len(used)} vertices',halo=False)
    fig.o.append(f'<circle cx="250" cy="{y+16}" r="9" fill="none" stroke="{LINE}" stroke-width="2"/>')
    fig.text(266,y+20,f'optimal cover, {len(best)} vertices',halo=False)
    fig.save(f'{out}/{fname}')

# ---------------------------------------------------------------- metric TSP
PTS={'r':(0.0,0.0),'a':(1.3,0.5),'b':(2.5,0.0),'c':(1.4,1.7),'d':(0.3,2.5),'e':(2.6,2.6),'f':(3.4,1.3),'g':(-0.8,1.3)}
dist=lambda u,v: math.dist(PTS[u],PTS[v])

def prim(root):
    inT={root}; parent={}
    while len(inT)<len(PTS):
        u,v=min(((u,v) for u in sorted(inT) for v in PTS if v not in inT),key=lambda e: dist(*e))  # sorted: ties (ef, rg) break the same way every run
        parent[v]=u; inT.add(v)
    return parent

def doubling():
    root='r'; parent=prim(root)
    kids={v:[] for v in PTS}
    for v,u in parent.items(): kids[u].append(v)
    for u in kids:   # children counter-clockwise from the parent's direction, so the walk reads as one loop
        base=math.atan2(*(reversed([PTS[parent[u]][k]-PTS[u][k] for k in (0,1)]))) if u in parent else -math.pi/2
        kids[u].sort(key=lambda v: (math.atan2(PTS[v][1]-PTS[u][1],PTS[v][0]-PTS[u][0])-base)%(2*math.pi))
    walk=[]
    def go(v):
        walk.append(v)
        for c in kids[v]: go(c); walk.append(v)
    go(root)
    order=list(dict.fromkeys(walk)); tour=order+[root]
    wT=sum(dist(v,u) for v,u in parent.items())
    wW=sum(dist(walk[i],walk[i+1]) for i in range(len(walk)-1))
    wH=sum(dist(tour[i],tour[i+1]) for i in range(len(tour)-1))
    others=[v for v in PTS if v!=root]
    opt=min(([root,*p,root] for p in itertools.permutations(others)),key=lambda t: sum(dist(t[i],t[i+1]) for i in range(len(t)-1)))
    wO=sum(dist(opt[i],opt[i+1]) for i in range(len(opt)-1))
    print(f'MST w(T) = {wT:.2f}; walk {"".join(walk)}, w(W) = {wW:.2f}; tour {"".join(tour)}, w(H) = {wH:.2f}; optimum {"".join(opt)}, OPT = {wO:.2f}')
    return parent,walk,tour,(wT,wW,wH,wO)

def mst_doubling(fname):
    parent,walk,tour,(wT,wW,wH,wO)=doubling()
    W,H=600,222; S=40; PW=200
    fig=Figure(W,H,'Metric TSP by doubling a tree: the minimum spanning tree, the walk that goes around it, and the tour made by skipping repeated vertices')
    fig.o.append(marker_defs())
    def XY(k,v): x,y=PTS[v]; return (PW*k+16+S*(x+0.8), 58+S*(2.6-y))
    def vertices(k,labels=None,root_mark=True):
        for v in PTS:
            x,y=XY(k,v)
            fig.o.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{6 if v=="r" else 5}" fill="{GOAL if v=="r" else PAPER}" stroke="{INK}" stroke-width="1.5"/>')
            if labels: fig.text(x+9,y-8,labels[v],fill=INK,size=11)
    def seg(k,u,v,col,width=2,dash=None):
        (x1,y1),(x2,y2)=XY(k,u),XY(k,v)
        fig.o.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{col}" stroke-width="{width}" stroke-linecap="round"'+(f' stroke-dasharray="{dash}"' if dash else '')+'/>')
    # panel 1: the tree
    for v,u in parent.items(): seg(0,u,v,LINE,2.2)
    vertices(0,{v:v for v in PTS})
    fig.text(14,24,'1. Minimum spanning tree T',fill=INK,weight=600,size=13,halo=False)
    fig.text(14,H-18,f'w(T) = {wT:.2f}  ≤  OPT = {wO:.2f}',halo=False)
    # panel 2: the walk, each step drawn on its right-hand side, so the two passes of an edge sit apart
    for v,u in parent.items(): seg(1,u,v,RULE,1.2)
    for i in range(len(walk)-1):
        (x1,y1),(x2,y2)=XY(1,walk[i]),XY(1,walk[i+1]); L=math.hypot(x2-x1,y2-y1); dx,dy=(x2-x1)/L,(y2-y1)/L
        nx,ny=-dy,dx; o=4.5; sh=8
        a=(x1+o*nx+sh*dx,y1+o*ny+sh*dy); b=(x2+o*nx-sh*dx,y2+o*ny-sh*dy); m=((a[0]+b[0])/2,(a[1]+b[1])/2)
        fig.o.append(f'<polyline points="{a[0]:.1f},{a[1]:.1f} {m[0]:.1f},{m[1]:.1f} {b[0]:.1f},{b[1]:.1f}" fill="none" stroke="{LINE}" stroke-width="1.6" marker-mid="url(#al)"/>')
    vertices(1)
    fig.text(PW+14,24,'2. Walk W around T',fill=INK,weight=600,size=13,halo=False)
    fig.text(PW+14,H-18,f'w(W) = 2 w(T) = {wW:.2f}',halo=False)
    # panel 3: the tour, numbered in the order of first visits
    for v,u in parent.items(): seg(2,u,v,RULE,1.2)
    for i in range(len(tour)-1):
        u,v=tour[i],tour[i+1]; shortcut=parent.get(v)!=u and parent.get(u)!=v
        seg(2,u,v,GOAL,2.2,'6 4' if shortcut else None)
    vertices(2,{v:str(i+1) for i,v in enumerate(tour[:-1])})
    fig.text(2*PW+14,24,'3. Tour H: skip repeats',fill=INK,weight=600,size=13,halo=False)
    fig.text(2*PW+14,H-18,f'w(H) = {wH:.2f}  ≤  w(W)',halo=False)
    fig.text(2*PW+14,H-36,'dashed: a shortcut',halo=False)
    fig.save(f'{out}/{fname}')

vertex_cover('vertex-cover.svg')
mst_doubling('mst-doubling.svg')
