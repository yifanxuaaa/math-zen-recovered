# Figures for the Jacobi iteration note. The example is the author's:
# A = [[3, 2], [2, 6]], b = (2, -8), so x* = (2, -2), split as A = D + E with
# D = diag(3, 6). Then B = -D^-1 E = [[0, -2/3], [-1/3, 0]], z = D^-1 b = (2/3, -4/3),
# rho(B) = sqrt(2)/3 and ||B||_inf = 2/3. The start x_0 = (-2, -3.5) is off both
# lines and off the level of x*, so that the first hop shows both moves.
#   hop.svg      the iterates hopping between the two lines of Ax = b, and below
#                their distance to x* on a log scale against the line rho(B)^k |e_0|
#                (the plain version of hop.js, which draws the same frame)
#   swapped.svg  the same two lines with the rows swapped, each now solved for the
#                other unknown: rho(B) = sqrt(4.5) > 1 and the iterates fly away
#                (the plane only, so that it stays large as a plain picture)
import math, sys
from plot import *
BLUE='#3d6fa8'

ROWS={'given':((3.0,2.0,2.0),(2.0,6.0,-8.0)),'swapped':((2.0,6.0,-8.0),(3.0,2.0,2.0))}  # (a_i1, a_i2, b_i)
STARTS={'given':(-2.0,-3.5),'swapped':(2.3,-1.75)}
XS=(2.0,-2.0)

def step(rows,x):
    """one Jacobi step: row 1 solved for u, row 2 for v, each with the other coordinate kept"""
    (a11,a12,b1),(a21,a22,b2)=rows
    return ((b1-a12*x[1])/a11,(b2-a21*x[0])/a22)
def rho(rows):
    (a11,a12,_),(a21,a22,_)=rows
    return math.sqrt(abs(a12*a21/(a11*a22)))
def iterates(name,n):
    xs=[STARTS[name]]
    for _ in range(n): xs.append(step(ROWS[name],xs[-1]))
    return xs
for name in ROWS:
    xs=iterates(name,10)
    print(name,'rho',round(rho(ROWS[name]),4),' '.join(f'({x[0]:.3f}, {x[1]:.3f})' for x in xs[:5]))
    print('   |e|',' '.join(f'{math.hypot(x[0]-XS[0],x[1]-XS[1]):.4g}' for x in xs))

# The frame, shared with hop.js: the plane above, equal scales; the error below.
PBOX=(12,34,328,226); UR=(-3.2,5.2)
SC=(PBOX[2]-PBOX[0])/(UR[1]-UR[0]); VR=(-4.2,-4.2+(PBOX[3]-PBOX[1])/SC)
EBOX=(52,266,322,344); KMAX=10; LOG=(-3.0,2.0)

def markers(fig):
    m=''.join(f'<marker id="a{k}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M2 1L8 5L2 9" fill="none" stroke="{c}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker>' for k,c in (('i',INK),('m',MUTED)))
    fig.o.append(f'<defs>{m}</defs>')

def draw(name,title,shown,built,height=380):
    rows=ROWS[name]; (a11,a12,b1),(a21,a22,b2)=rows
    xs=iterates(name,KMAX)
    fig=Figure(340,height,title)
    markers(fig)
    p=Plot(fig,PBOX,UR,VR)
    fig.o.append(f'<rect x="{PBOX[0]}" y="{PBOX[1]}" width="{PBOX[2]-PBOX[0]}" height="{PBOX[3]-PBOX[1]}" fill="none" stroke="{RULE}" stroke-width="1"/>')
    fig.o.append(f'<clipPath id="c"><rect x="{PBOX[0]}" y="{PBOX[1]}" width="{PBOX[2]-PBOX[0]}" height="{PBOX[3]-PBOX[1]}"/></clipPath><g clip-path="url(#c)">')
    ulin=lambda v: (b1-a12*v)/a11                 # the line of row 1, as u at height v
    vlin=lambda u: (b2-a21*u)/a22                 # the line of row 2, as v at abscissa u
    if abs(a12/a11)<1: p.curve([(ulin(v),v) for v in (VR[0]-1,VR[1]+1)],LINE,width=1.8)
    else: p.curve([(u,(b1-a11*u)/a12) for u in (UR[0]-1,UR[1]+1)],LINE,width=1.8)
    if abs(a21/a22)<1: p.curve([(u,vlin(u)) for u in (UR[0]-1,UR[1]+1)],BLUE,width=1.8)
    else: p.curve([((b2-a22*v)/a21,v) for v in (VR[0]-1,VR[1]+1)],BLUE,width=1.8)
    # One step built from both lines: across to the rust line, up or down to the blue one.
    x0,x1=xs[built],xs[built+1]
    hu=(x1[0],x0[1]); hv=(x0[0],x1[1])
    p.curve([x0,hu],MUTED,width=1.2,dash='4 4'); p.curve([x0,hv],MUTED,width=1.2,dash='4 4')
    p.curve([hu,x1],RULE,width=1.2,dash='2 3'); p.curve([hv,x1],RULE,width=1.2,dash='2 3')
    p.dot(*hu,col=PAPER,r=3); p.dot(*hv,col=PAPER,r=3)
    for k in range(shown):
        p.curve([xs[k],xs[k+1]],INK,width=1.1)
    fig.o.append('</g>')
    for k in range(1,shown+1):
        x=xs[k]
        if PBOX[0]<p.X(x[0])<PBOX[2] and PBOX[1]<p.Y(x[1])<PBOX[3]: p.dot(*x,col=INK,r=3.5 if k<4 else 2.5)
    p.dot(*xs[0],col=PAPER,r=5); p.dot(*XS,col=GOAL,r=3.5)
    return fig,p,xs

def labels(fig,p,name,xs):
    rows=ROWS[name]; (a11,a12,b1),(a21,a22,b2)=rows
    eq=lambda a,b,c: f'{a:g}u + {b:g}v = {c:g}'.replace('-','−')
    if name=='given':
        p.label(0.32,0.45,eq(a11,a12,b1)+', for u',dx=4,dy=4,fill=LINE,weight=600)
        p.label(-3.1,(b2-a21*-3.1)/a22,eq(a21,a22,b2)+', for v',dx=0,dy=-9,fill=BLUE,weight=600)
        p.label(*xs[0],'x₀',dx=-9,dy=5,anchor='end',fill=INK,weight=600)
        p.label(*xs[1],'x₁',dx=9,dy=-5,fill=INK,weight=600)
        p.label(*xs[2],'x₂',dx=-8,dy=16,anchor='end',fill=INK,weight=600)
        p.label(*XS,'x*',dx=10,dy=16,fill=INK,weight=600)
    else:
        p.label(-3.1,(b1-a11*-3.1)/a12,eq(a11,a12,b1)+', for u',dx=0,dy=-9,fill=LINE,weight=600)
        p.label(0.32,0.45,eq(a21,a22,b2)+', for v',dx=4,dy=4,fill=BLUE,weight=600)
        p.label(*xs[0],'x₀',dx=9,dy=-5,fill=INK,weight=600)
        p.label(*xs[1],'x₁',dx=-8,dy=15,anchor='end',fill=INK,weight=600)
        p.label(*xs[2],'x₂',dx=9,dy=-5,fill=INK,weight=600)
        p.label(*xs[3],'x₃',dx=-9,dy=5,anchor='end',fill=INK,weight=600)     # left of x3, off the dotted move along the bottom
        p.label(*XS,'x*',dx=10,dy=15,fill=INK,weight=600)

def errors(fig,name,xs):
    """the distance to x* against the step, on a log scale, with the line rho(B)^k |e_0|"""
    e=[math.hypot(x[0]-XS[0],x[1]-XS[1]) for x in xs]
    q=Plot(fig,EBOX,(0,KMAX),LOG)
    for t in range(int(LOG[0]),int(LOG[1])+1): q.hline(t,col=RULE,dash=None,width=1)
    SUP=str.maketrans('-0123456789','⁻⁰¹²³⁴⁵⁶⁷⁸⁹')
    for t in (2,0,-2):
        fig.text(EBOX[0]-7,q.Y(t)+4,{0:'1'}.get(t,'10'+str(t).translate(SUP)),anchor='end',halo=False)
    for k in range(0,KMAX+1,2): fig.text(q.X(k),EBOX[3]+15,str(k),anchor='middle',halo=False)
    fig.text(EBOX[2],EBOX[3]+30,'step k',anchor='end',halo=False)
    fig.text(12,EBOX[1]-12,'distance to x*, log scale',fill=INK,weight=600,halo=False)
    r=rho(ROWS[name])
    top=LOG[1]
    ref=[(k,min(top,math.log10(e[0]*r**k))) for k in range(KMAX+1) if math.log10(e[0]*r**k)<=top+0.5]
    fig.o.append(f'<clipPath id="ce"><rect x="{EBOX[0]}" y="{EBOX[1]}" width="{EBOX[2]-EBOX[0]}" height="{EBOX[3]-EBOX[1]}"/></clipPath><g clip-path="url(#ce)">')
    q.curve([(k,math.log10(e[0]*r**k)) for k in (0,KMAX)],GOAL,width=1.3,dash='5 4')
    pts=[(k,math.log10(v)) for k,v in enumerate(e)]
    q.curve(pts,INK,width=1.2)
    fig.o.append('</g>')
    for k,v in pts:
        if v<=top: q.dot(k,v,col=INK,r=3)
    fig.text(EBOX[2]-4,EBOX[1]+14 if name=='given' else EBOX[3]-8,f'dashed: ρ(B)ᵏ |e₀|, ρ(B) = {r:.2f}',anchor='end',fill=GOAL,weight=600)

fig,p,xs=draw('given','Jacobi iterates of the example hopping between the two lines of Ax = b, with their distance to the solution on a log scale',10,0)
labels(fig,p,'given',xs)
errors(fig,'given',xs)
fig.title('Rows as given: ρ(B) ≈ 0.47')
fig.save(sys.argv[1]+'/hop.svg')

fig,p,xs=draw('swapped','The same two lines with the rows swapped: the Jacobi iterates fly away from the solution and the distance grows',3,2,height=262)
labels(fig,p,'swapped',xs)
fig.text(12,248,'The distance to x* grows: 0.39, 0.87, 1.76, 3.94, …',halo=False)
fig.title('Rows swapped: ρ(B) ≈ 2.12')
fig.save(sys.argv[1]+'/swapped.svg')
