# Figures for the Polynomial-Time Reductions note: a Karp reduction as a map
# that sends yes-instances into B and no-instances outside it, and the reduction
# from HAMILTONIAN-PATH to HAMILTONIAN-CYCLE (add one vertex joined to all).
# The script also checks the reduction on every graph with at most 6 vertices.
import itertools, math, sys
from plot import *
out=sys.argv[1] if len(sys.argv)>1 else '.'

def arrow_defs():
    return (f'<defs><marker id="ai" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">'
            f'<path d="M2 1L8 5L2 9" fill="none" stroke="{INK}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker></defs>')

# ---------------------------------------------------------------- the map
def mapping(fname):
    W,H=440,236
    fig=Figure(W,H,'A Karp reduction f maps every string in A into B and every string outside A outside B')
    o=fig.o; o.append(arrow_defs())
    for x0,name,inner in ((20,'A',GOAL),(250,'B',GOAL)):
        o.append(f'<rect x="{x0}" y="34" width="170" height="182" rx="16" fill="{MUTED}" fill-opacity="0.05" stroke="{MUTED}" stroke-width="1.5"/>')
        fig.text(x0+12,54,'{0,1}*',halo=False)
        o.append(f'<ellipse cx="{x0+85}" cy="104" rx="62" ry="38" fill="{inner}" fill-opacity="0.14" stroke="{inner}" stroke-width="1.8"/>')
        fig.text(x0+85,84,name,anchor='middle',fill=inner,weight=600,size=14,halo=False)
    pts={'x1':(84,106),'x2':(124,116),'x3':(72,180),'x4':(140,190)}
    img={'y1':(334,110),'y2':(302,184),'y3':(380,178)}
    links=[('x1','y1'),('x2','y1'),('x3','y2'),('x4','y3')]
    for a,b in links:
        (ax,ay),(bx,by)=pts[a],img[b]
        mx=(ax+bx)/2; my=min(ay,by)-26
        o.append(f'<path d="M{ax+6} {ay}Q{mx} {my} {bx-7} {by}" fill="none" stroke="{INK}" stroke-width="1.3" marker-end="url(#ai)"/>')
    for name,(x,y) in pts.items():
        col=GOAL if y<150 else LINE
        o.append(f'<circle cx="{x}" cy="{y}" r="4.5" fill="{col}" stroke="{INK}" stroke-width="1.2"/>')
    for name,(x,y) in img.items():
        col=GOAL if y<150 else LINE
        o.append(f'<circle cx="{x}" cy="{y}" r="4.5" fill="{col}" stroke="{INK}" stroke-width="1.2"/>')
    fig.text(215,76,'f',anchor='middle',fill=INK,weight=600,size=14)
    fig.text(105,206,'no-instances of A',anchor='middle',fill=LINE,halo=False)
    fig.text(335,206,'no-instances of B',anchor='middle',fill=LINE,halo=False)
    fig.title('yes-instances to yes-instances, no to no')
    fig.save(f'{out}/{fname}')

# ---------------------------------------------------------------- the gadget
def ham_path(V,E):
    if len(V)==0: return None
    for p in itertools.permutations(V):
        if all(frozenset((p[i],p[i+1])) in E for i in range(len(p)-1)): return p
    return None
def ham_cycle(V,E):
    if len(V)<3: return None
    first=V[0]
    for rest in itertools.permutations(V[1:]):
        p=(first,)+rest
        if all(frozenset((p[i],p[(i+1)%len(p)])) in E for i in range(len(p))): return p
    return None
def reduce(V,E):
    if len(V)==0: return ['a'],set()
    if len(V)==1: return ['a','b','c'],{frozenset(e) for e in (('a','b'),('b','c'),('c','a'))}
    u='u'; return list(V)+[u],set(E)|{frozenset((u,v)) for v in V}
def check(nmax=6):
    total=0
    for n in range(0,nmax+1):
        V=list(range(n)); pairs=list(itertools.combinations(V,2))
        for mask in range(1<<len(pairs)):
            E={frozenset(pairs[i]) for i in range(len(pairs)) if mask>>i&1}
            V2,E2=reduce(V,E)
            assert (ham_path(V,E) is not None)==(ham_cycle(V2,E2) is not None),(n,E)
            total+=1
    print(f'HAMILTONIAN-PATH to HAMILTONIAN-CYCLE: the reduction is right on all {total} graphs with 0 to {nmax} labelled vertices')

def gadget(fname):
    P={'a':(0,0.55),'b':(0.65,1.45),'c':(1.75,1.8),'d':(2.85,1.45),'e':(3.5,0.55)}
    V=list(P); E={frozenset(e) for e in (('a','b'),('b','c'),('c','d'),('d','e'),('a','c'),('b','d'))}
    path=ham_path(['a','b','c','d','e'],E); cyc=ham_cycle(V,E)
    assert cyc is None
    V2,E2=reduce(V,E); P2=dict(P); P2['u']=(1.75,-0.35)
    cycle=ham_cycle(['u']+V,E2)
    print(f'G: Hamiltonian path {"".join(path)}, Hamiltonian cycle {cyc}; G\': Hamiltonian cycle {"".join(cycle)}')
    W,H=480,236; S=56
    fig=Figure(W,H,'A graph with a Hamiltonian path and no Hamiltonian cycle, and the same graph with a new vertex u joined to every vertex, where the path closes into a Hamiltonian cycle through u')
    o=fig.o
    def panel(ox,oy,P,E,tour,closed,new=()):
        X=lambda p: ox+S*p[0]; Y=lambda p: oy-S*p[1]
        on={frozenset((tour[i],tour[(i+1)%len(tour)])) for i in range(len(tour)-(0 if closed else 1))}
        for e in E:
            u,v=tuple(e); fresh=e in new
            col=GOAL if e in on else (LINE if fresh else MUTED)
            w=4 if e in on else 1.5
            dash=' stroke-dasharray="5 4"' if fresh and e not in on else ''
            o.append(f'<line x1="{X(P[u]):.1f}" y1="{Y(P[u]):.1f}" x2="{X(P[v]):.1f}" y2="{Y(P[v]):.1f}" stroke="{col}" stroke-width="{w}" stroke-linecap="round"{dash}/>')
        for v,p in P.items():
            fill=LINE if v=='u' else PAPER
            o.append(f'<circle cx="{X(p):.1f}" cy="{Y(p):.1f}" r="11" fill="{PAPER}"/>')
            o.append(f'<circle cx="{X(p):.1f}" cy="{Y(p):.1f}" r="11" fill="{fill}" fill-opacity="{0.25 if v=="u" else 1}" stroke="{INK}" stroke-width="1.5"/>')
            fig.text(X(p),Y(p)+4,v,anchor='middle',fill=INK,halo=False)
    panel(26,166,P,E,path,False)
    new={frozenset(('u',v)) for v in V}
    panel(262,166,P2,E2,cycle,True,new)
    fig.title('G: a Hamiltonian path',x=12)
    fig.title('G′: add u, joined to every vertex',x=250)
    y=H-12
    o.append(f'<line x1="20" y1="{y-4}" x2="40" y2="{y-4}" stroke="{GOAL}" stroke-width="4" stroke-linecap="round"/>')
    fig.text(48,y,'the path, and the cycle it becomes',halo=False)
    o.append(f'<line x1="280" y1="{y-4}" x2="300" y2="{y-4}" stroke="{LINE}" stroke-width="1.5" stroke-dasharray="5 4"/>')
    fig.text(308,y,'new edges at u',halo=False)
    fig.save(f'{out}/{fname}')

check()
mapping('karp-map.svg')
gadget('path-to-cycle.svg')
