# Figure for the local minima and saddle points note: two valleys and a pass,
#   f(x, y) = ¼(x² − 1)² + ½y²,   ∇f = (x³ − x, y),   H = diag(3x² − 1, 1)
# with local minima at (±1, 0), where H = diag(2, 1), and a saddle point at the
# origin, where H = diag(−1, 1).
#   roll.svg   the level sets seen from above, the three stationary points,
#              the eigen-directions of H at the pass (up along y, down along x),
#              and three runs of gradient descent with step 0.1: from beside a
#              valley, from just beside the ridge x = 0 (it passes close to the
#              saddle and leaves along x), and from exactly on the ridge (it ends
#              at the saddle). This is the plain version of roll.js.
import math, sys
from plot import *

def f(x,y): return 0.25*(x*x-1)**2+0.5*y*y
def grad(x,y): return (x**3-x,y)
ETA=0.1
STARTS=(((1.55,0.95),'near a valley'),((0.02,1.05),'beside the ridge'),((0.0,-1.05),'on the ridge'))
def run(x,y,n=400):
    pts=[(x,y)]
    for _ in range(n):
        gx,gy=grad(x,y); x,y=x-ETA*gx,y-ETA*gy; pts.append((x,y))
        if math.hypot(gx,gy)<1e-4: break
    return pts

XR=(-1.7,1.7); YR=(-1.15,1.15)
fig=Figure(340,292,'Level sets of f(x, y) = ¼(x² − 1)² + ½y²: two valleys at (±1, 0) and a pass at the origin, with three runs of gradient descent')
m=''.join(f'<marker id="a{k}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M2 1L8 5L2 9" fill="none" stroke="{c}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker>' for k,c in (('g',GOAL),('l',LINE),('i',INK)))
fig.o.append(f'<defs>{m}</defs>')
BOX=(20,36,320,239)
p=Plot(fig,BOX,XR,YR)
x0,y0,x1,y1=BOX
fig.o.append(f'<clipPath id="c"><rect x="{x0}" y="{y0}" width="{x1-x0}" height="{y1-y0}"/></clipPath><g clip-path="url(#c)">')

# level sets by marching squares
def levels(level,N=120):
    xs=grid(*XR,N); ys=grid(*YR,int(N*0.68))
    segs=[]
    for i in range(len(xs)-1):
        for j in range(len(ys)-1):
            c=[(xs[i],ys[j]),(xs[i+1],ys[j]),(xs[i+1],ys[j+1]),(xs[i],ys[j+1])]
            v=[f(*q)-level for q in c]
            pts=[]
            for e in range(4):
                a,b=v[e],v[(e+1)%4]
                if (a>0)!=(b>0):
                    s=a/(a-b); P,Q=c[e],c[(e+1)%4]
                    pts.append((P[0]+s*(Q[0]-P[0]),P[1]+s*(Q[1]-P[1])))
            if len(pts)==2: segs.append(pts)
            elif len(pts)==4: segs+= [pts[:2],pts[2:]]
    return ''.join(f'M{p.X(a[0]):.1f} {p.Y(a[1]):.1f}L{p.X(b[0]):.1f} {p.Y(b[1]):.1f}' for a,b in segs)
for k in (0.03,0.1,0.45,0.7,1.0):
    fig.o.append(f'<path d="{levels(k)}" fill="none" stroke="{RULE}" stroke-width="1.2" stroke-linecap="round"/>')
fig.o.append(f'<path d="{levels(0.25)}" fill="none" stroke="{MUTED}" stroke-width="1.1" stroke-linecap="round"/>')
fig.o.append('</g>')
fig.o.append(f'<rect x="{x0}" y="{y0}" width="{x1-x0}" height="{y1-y0}" fill="none" stroke="{RULE}" stroke-width="1"/>')

# the eigen-directions of H at the pass
for (dx,dy),col,k in (((1,0),LINE,'l'),((0,1),GOAL,'g')):
    for s in (1,-1):
        fig.o.append(f'<line x1="{p.X(0.06*s*dx):.1f}" y1="{p.Y(0.06*s*dy):.1f}" x2="{p.X(0.34*s*dx):.1f}" y2="{p.Y(0.34*s*dy):.1f}" stroke="{col}" stroke-width="2.2" stroke-linecap="round" marker-end="url(#a{k})"/>')

# the three runs
for ((sx,sy),name),dash in zip(STARTS,(None,None,'2 4')):
    pts=run(sx,sy)
    p.curve(pts,INK,width=1.6,dash=dash)
    fig.o.append(f'<circle cx="{p.X(sx):.1f}" cy="{p.Y(sy):.1f}" r="3.5" fill="{PAPER}" stroke="{INK}" stroke-width="1.3"/>')
    print(f'{name}: {len(pts)-1} steps, ends at ({pts[-1][0]:.3f}, {pts[-1][1]:.3f})')

for sx in (1,-1):
    fig.o.append(f'<circle cx="{p.X(sx):.1f}" cy="{p.Y(0):.1f}" r="4.5" fill="{GOAL}" stroke="{INK}" stroke-width="1.2"/>')
fig.o.append(f'<circle cx="{p.X(0):.1f}" cy="{p.Y(0):.1f}" r="4.5" fill="{PAPER}" stroke="{INK}" stroke-width="1.2"/>')
p.label(-1,0,'minimum',dy=20,anchor='middle',fill=INK)
p.label(1,0,'minimum',dy=20,anchor='middle',fill=INK)
p.label(0,0,'saddle',dx=8,dy=18,fill=INK)
p.label(-0.3,0,'λ = −1',dx=0,dy=19,anchor='middle',fill=LINE,weight=600,size=11)
p.label(0,0.3,'λ = 1',dx=-8,dy=4,anchor='end',fill=GOAL,weight=600,size=11)
fig.title('Two valleys and a pass',x=20,y=24)
fig.text(20,258,'Gradient descent, step 0.1, from three starts (circles):',halo=False)
fig.text(20,276,'near a valley, beside the ridge x = 0, and on it (dotted).',halo=False)
fig.save(sys.argv[1]+'/roll.svg')
