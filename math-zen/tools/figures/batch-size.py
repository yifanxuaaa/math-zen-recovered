# Figures and numbers for the note on small and large batches.
#
# The long valley of the Training series: f(x, y) = 1/2 (x^2 + 25 y^2), minimum
# at (0, 0), start (-4, 1), step size eta = 0.07. A "sample gradient" is
# grad f + noise with standard deviation sigma = 4 in each coordinate, so the
# average of B of them is g = grad f + xi with xi ~ N(0, sigma^2/B I).
#   average.svg   one step from the same point: the steps of 40 batches of one
#                 sample and of 40 batches of 16, around the true step
#   sgd.svg       the plain version of sgd.js: 100 updates with B = 1 and B = 16,
#                 plain gradient descent for reference, and the settled clouds
# It also prints the numbers of the note's table, from exact formulas, and
# checks them with a simulation.
#
# The random numbers are mulberry32 and Box-Muller, the same generator as in
# sgd.js, so the paths here are the paths of the moving picture.
import math, sys
from plot import *

ORANGE='#cf7b26'          # --color-plot-orange, SGD
LAMS=(1.0,25.0); ETA=0.07; SIGMA=4.0; X0=(-4.0,1.0)
N=1024                    # samples in one epoch
SEED=7                    # the moving picture's seed
SHOW_UPDATES=100

M32=0xffffffff
def mulberry32(seed):
    s=[seed&M32]
    def rnd():
        s[0]=(s[0]+0x6D2B79F5)&M32; a=s[0]
        t=((a^(a>>15))*(1|a))&M32
        t=((t+(((t^(t>>7))*(61|t))&M32))&M32)^t
        return ((t^(t>>14))&M32)/4294967296
    return rnd
def normals(seed,n):
    """n pairs of standard normals, drawn in the same order as sgd.js"""
    r=mulberry32(seed); out=[]
    for _ in range(n):
        z=[]
        for _ in range(2):
            u1=r(); u2=r(); z.append(math.sqrt(-2*math.log(1-u1))*math.cos(2*math.pi*u2))
        out.append(tuple(z))
    return out

def f(p): return 0.5*(LAMS[0]*p[0]**2+LAMS[1]*p[1]**2)
def walk(B,z,n):
    """SGD with batch size B, B = None for plain gradient descent"""
    s=0.0 if B is None else SIGMA/math.sqrt(B)
    p=X0; out=[p]
    for t in range(n):
        g=(LAMS[0]*p[0]+s*z[t][0],LAMS[1]*p[1]+s*z[t][1])
        p=(p[0]-ETA*g[0],p[1]-ETA*g[1]); out.append(p)
    return out

# --- the numbers --------------------------------------------------------------
# One coordinate with curvature lam moves as c <- (1 - eta lam) c - eta xi. After t
# updates its mean is (1 - eta lam)^t c0 and its variance is a geometric series
# of shrinking echoes, eta^2 sigma^2/B (1 - q^t)/(1 - q) with q = (1 - eta lam)^2.
def expected_loss(B,t):
    total=0.0
    for lam,c0 in zip(LAMS,X0):
        q=(1-ETA*lam)**2
        var=ETA**2*SIGMA**2/B*(1-q**t)/(1-q)
        total+=0.5*lam*(q**t*c0**2+var)
    return total
def settled_loss(B):
    return sum(0.5*lam*ETA*SIGMA**2/(B*lam*(2-ETA*lam)) for lam in LAMS)
def settled_sd(B,lam):
    return math.sqrt(ETA*SIGMA**2/(B*lam*(2-ETA*lam)))

print(f'start loss f(x0) = {f(X0):.2f}, |grad f(x0)| = {math.hypot(X0[0],25*X0[1]):.2f}')
print(f'settled loss = {settled_loss(1):.3f}/B; settled sd x = {settled_sd(1,1):.3f}/sqrt(B), y = {settled_sd(1,25):.3f}/sqrt(B)')
print(f'plain GD: loss after 100 updates {expected_loss(1e18,100):.2e}, after {N} updates {expected_loss(1e18,N):.2e}')
print('B | noise sigma/sqrt(B) | updates per epoch | loss after one epoch | loss after 100 updates | settled')
import random
for B in (1,4,16,64,256):
    k=N//B
    # a check by simulation: 2000 runs with other seeds
    rng=random.Random(B)
    def mc(n):
        tot=0.0
        for _ in range(2000):
            z=[(rng.gauss(0,1),rng.gauss(0,1)) for _ in range(n)]
            tot+=f(walk(B,z,n)[-1])
        return tot/2000
    print(f'{B:4d} | {SIGMA/math.sqrt(B):.2f} | {k:5d} | {expected_loss(B,k):.3f} (sim {mc(k):.3f}) | {expected_loss(B,100):.4f} (sim {mc(100):.4f}) | {settled_loss(B):.4f}')

# --- drawing helpers ------------------------------------------------------------
def view(fig,box,xr,yr):
    p=Plot(fig,box,xr,yr)
    sx=(box[2]-box[0])/(xr[1]-xr[0]); sy=(box[3]-box[1])/(yr[1]-yr[0])
    assert abs(sx-sy)<0.02*sx, (sx,sy)
    return p
def clip(fig,box,name):
    fig.o.append(f'<clipPath id="{name}"><rect x="{box[0]}" y="{box[1]}" width="{box[2]-box[0]}" height="{box[3]-box[1]}"/></clipPath><g clip-path="url(#{name})">')
def frame(fig,box): fig.o.append(f'<rect x="{box[0]}" y="{box[1]}" width="{box[2]-box[0]}" height="{box[3]-box[1]}" fill="none" stroke="{RULE}" stroke-width="1"/>')
def contour(p,a,col=RULE,width=1.1):
    """the level set f = a^2/2: semi-axes a along x and a/5 along y"""
    p.curve([(a*math.cos(t),a/5*math.sin(t)) for t in grid(0,2*math.pi,160)],col,width=width)
def cloud(p,B,col,dash='4 3',width=1.2):
    """two standard deviations of the settled point, in each axis"""
    ax,ay=2*settled_sd(B,1),2*settled_sd(B,25)
    p.curve([(ax*math.cos(t),ay*math.sin(t)) for t in grid(0,2*math.pi,120)],col,width=width,dash=dash)
def polyline(p,pts,col,width,opacity=1.0):
    p.f.o.append(f'<path d="{p.path(pts)}" fill="none" stroke="{col}" stroke-width="{width}" stroke-linejoin="round" stroke-opacity="{opacity}"/>')

# --- average.svg --------------------------------------------------------------
P=(-3.0,0.2)
step=(-ETA*LAMS[0]*P[0],-ETA*LAMS[1]*P[1])          # the true step, -eta grad f
END=(P[0]+step[0],P[1]+step[1])
fig=Figure(340,292,'One step of SGD from the same point, with batches of 1 and of 16 samples: the steps scatter around the true step, sixteen times less widely in variance, four times less in spread')
BOX=(12,34,328,247); XR=(-3.75,-1.95)
SC=(BOX[2]-BOX[0])/(XR[1]-XR[0]); YR=(-0.88,-0.88+(BOX[3]-BOX[1])/SC)
p=view(fig,BOX,XR,YR)
frame(fig,BOX); clip(fig,BOX,'avg')
for a in (2.0,2.4,2.8,3.2,3.6,4.0): contour(p,a)
z=normals(3,80)
s1=ETA*SIGMA; s16=ETA*SIGMA/4
for s in (s1,s16):
    p.curve([(END[0]+2*s*math.cos(t),END[1]+2*s*math.sin(t)) for t in grid(0,2*math.pi,120)],ORANGE,width=1,dash='3 3')
for i in range(40):
    q=(END[0]-s1*z[i][0],END[1]-s1*z[i][1])
    fig.o.append(f'<circle cx="{p.X(q[0]):.1f}" cy="{p.Y(q[1]):.1f}" r="3" fill="{PAPER}" stroke="{ORANGE}" stroke-width="1.2"/>')
for i in range(40,80):
    q=(END[0]-s16*z[i][0],END[1]-s16*z[i][1])
    fig.o.append(f'<circle cx="{p.X(q[0]):.1f}" cy="{p.Y(q[1]):.1f}" r="2.6" fill="{ORANGE}"/>')
fig.o.append('</g>')
fig.o.append(f'<defs><marker id="ai" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M2 1L8 5L2 9" fill="none" stroke="{INK}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker></defs>')
fig.o.append(f'<line x1="{p.X(P[0]):.1f}" y1="{p.Y(P[1]):.1f}" x2="{p.X(END[0]):.1f}" y2="{p.Y(END[1]):.1f}" stroke="{INK}" stroke-width="2" stroke-linecap="round" marker-end="url(#ai)"/>')
p.dot(*P,col=PAPER,r=4.5)
p.label(*P,'θ',dx=-9,dy=4,anchor='end',fill=INK,weight=600)
p.label((P[0]+END[0])/2,(P[1]+END[1])/2,'−η∇f',dx=-8,dy=4,anchor='end',fill=INK,weight=600)
p.label(END[0]+2*s1*0.72,END[1]-2*s1*0.72,'B = 1',dx=6,dy=12,fill=ORANGE,weight=600)
p.label(END[0]+2*s16,END[1],'B = 16',dx=6,dy=4,fill=ORANGE,weight=600)
fig.title('One step from the same point')
fig.text(12,266,f'<tspan fill="{ORANGE}">○</tspan> batches of 1 sample   <tspan fill="{ORANGE}">●</tspan> batches of 16: spread ÷ 4',halo=False)
fig.text(12,284,'Dashed circles: two standard deviations, 2ησ/√B',halo=False)
fig.save(sys.argv[1]+'/average.svg')

# --- sgd.svg ------------------------------------------------------------------
# The frame of sgd.js: x in [-5, 1], y in [-1.6, 1.6], equal scales.
BOX=(12,34,328,203); XR=(-5.0,1.0); YR=(-1.6,1.6)
SC=(BOX[2]-BOX[0])/(XR[1]-XR[0])
BOX=(12,34,328,round(34+3.2*SC,1))
z=normals(SEED,N)
fig=Figure(340,254,'SGD on the long valley f = (x^2 + 25 y^2)/2: 100 updates with batches of 1 and of 16, and plain gradient descent')
p=view(fig,BOX,XR,YR)
frame(fig,BOX); clip(fig,BOX,'sgd')
for a in (1,2,3,4,5,6): contour(p,a)
polyline(p,walk(None,z,SHOW_UPDATES),MUTED,1.4,0.8)
cloud(p,1,ORANGE); cloud(p,16,ORANGE)
polyline(p,walk(1,z,SHOW_UPDATES),ORANGE,1.1,0.45)
w16=walk(16,z,SHOW_UPDATES)
polyline(p,w16,ORANGE,1.8)
fig.o.append('</g>')
p.dot(*X0,col=PAPER,r=4.5)
p.dot(*w16[-1],col=ORANGE,r=3.5)
p.dot(0,0,col=GOAL,r=3)
p.label(*X0,'θ₀',dx=-8,dy=16,anchor='end',fill=INK,weight=600)
p.label(-1.55,0.95,'B = 1',fill=ORANGE,weight=600)
p.label(-0.45,-0.52,'B = 16',anchor='end',fill=ORANGE,weight=600)
fig.title('100 updates of SGD, η = 0.07')
fig.text(12,224,'Grey: plain gradient descent, no noise',halo=False)
fig.text(12,242,'Dashed: two standard deviations of the settled point',halo=False)
fig.save(sys.argv[1]+'/sgd.svg')
