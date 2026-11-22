# Figures for the steepest descent note. The example is f(x) = 1/2 x^T A x - b^T x
# with A = [[3, 2], [2, 6]] and b = (2, -8): x* = (2, -2), eigenvalues 7 and 2,
# kappa = 3.5, and the start x_0 = (-2, -2).
#   descent.svg       the walk on the contours of f: six steps, each ending where
#                     its line touches a contour (the plain version of descent.js,
#                     which draws the same frame and contour levels)
#   line-search.svg   the first search line, with the gradient at points on it;
#                     at x_1 the gradient is at a right angle to the line
#   line-parabola.svg f along the same line as a function of the step alpha
#   round.svg         kappa = 1: one step from any start
#   slow.svg          kappa = 10 from the worst start: omega = 9/11 at every step
import math, sys
from plot import *

A=((3.0,2.0),(2.0,6.0)); B=(2.0,-8.0); XS=(2.0,-2.0); X0=(-2.0,-2.0)
LMAX,LMIN=7.0,2.0
VMAX=(1/math.sqrt(5),2/math.sqrt(5)); VMIN=(-2/math.sqrt(5),1/math.sqrt(5))

def mul(M,v): return (M[0][0]*v[0]+M[0][1]*v[1],M[1][0]*v[0]+M[1][1]*v[1])
def dot(u,v): return u[0]*v[0]+u[1]*v[1]
def add(u,v,s=1.0): return (u[0]+s*v[0],u[1]+s*v[1])
def energy(M,e): return math.sqrt(dot(e,mul(M,e)))
def run(M,b,x,n):
    """the iterates x_0 .. x_n and the step sizes"""
    xs=[x]; al=[]
    for _ in range(n):
        r=add(b,mul(M,x),-1)
        if dot(r,r)<1e-24: break
        a=dot(r,r)/dot(r,mul(M,r)); x=add(x,r,a); xs.append(x); al.append(a)
    return xs,al

xs,al=run(A,B,X0,8)
r0=add(B,mul(A,X0),-1)
for i in range(7):
    e=add(xs[i],XS,-1); e1=add(xs[i+1],XS,-1)
    print(f'x_{i} = ({xs[i][0]:.4f}, {xs[i][1]:.4f})  alpha = {al[i]:.4f}  |e|_A = {energy(A,e):.4f}  ratio = {energy(A,e1)/energy(A,e):.4f}')
print(f'r_0 = {r0}  bound (k-1)/(k+1) = {(3.5-1)/(3.5+1):.4f}')

def markers(fig):
    m=''.join(f'<marker id="a{k}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M2 1L8 5L2 9" fill="none" stroke="{c}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker>' for k,c in (('g',GOAL),('l',LINE),('i',INK)))
    fig.o.append(f'<defs>{m}</defs>')
def arrow(fig,x1,y1,x2,y2,col,k,width=2,opacity=None):
    op=f' opacity="{opacity}"' if opacity else ''
    fig.o.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{col}" stroke-width="{width}" stroke-linecap="round" marker-end="url(#a{k})"{op}/>')
def unit(v): n=math.hypot(*v); return (v[0]/n,v[1]/n)
def corner(fig,x,y,a,b,s=8):
    """a right-angle mark at the screen point (x, y) between the screen directions a and b"""
    fig.o.append(f'<path d="M{x+s*a[0]:.1f} {y+s*a[1]:.1f}L{x+s*(a[0]+b[0]):.1f} {y+s*(a[1]+b[1]):.1f}L{x+s*b[0]:.1f} {y+s*b[1]:.1f}" fill="none" stroke="{INK}" stroke-width="1.2"/>')
def screen(v): return unit((v[0],-v[1]))          # a data direction on screen (y points down)

def ellipse(p,c,vmax,vmin,lmax,lmin,k,col=RULE,width=1.2,dash=None):
    """the contour of f through the points whose error has energy norm k"""
    pts=[]
    for t in grid(0,2*math.pi,160):
        a,b=k*math.cos(t)/math.sqrt(lmax),k*math.sin(t)/math.sqrt(lmin)
        pts.append((c[0]+a*vmax[0]+b*vmin[0],c[1]+a*vmax[1]+b*vmin[1]))
    p.curve(pts,col,width=width,dash=dash)

def view(fig,box,xr,yr):
    """a plot with equal scales, so that right angles stay right"""
    p=Plot(fig,box,xr,yr)
    sx=(box[2]-box[0])/(xr[1]-xr[0]); sy=(box[3]-box[1])/(yr[1]-yr[0])
    assert abs(sx-sy)<0.02*sx, (sx,sy)
    return p
def clip(fig,box,name='c'):
    fig.o.append(f'<clipPath id="{name}"><rect x="{box[0]}" y="{box[1]}" width="{box[2]-box[0]}" height="{box[3]-box[1]}"/></clipPath><g clip-path="url(#{name})">')

XR=(-3.2,6.8); BOX=(12,34,328,253)                  # 316 x 219 pixels for 10 x 6.93 units
YR=(-5.6,-5.6+(BOX[3]-BOX[1])*(XR[1]-XR[0])/(BOX[2]-BOX[0]))
CONTOURS=[1,2,3.5,5,7,9]                              # energy norms of the drawn contours; descent.js uses the same

# --- descent.svg --------------------------------------------------------------
fig=Figure(340,280,'Steepest descent on the contours of f, kappa = 3.5: each step stops where its line touches a contour and the next one turns by a right angle')
markers(fig)
p=view(fig,BOX,XR,YR)
fig.o.append(f'<rect x="{BOX[0]}" y="{BOX[1]}" width="{BOX[2]-BOX[0]}" height="{BOX[3]-BOX[1]}" fill="none" stroke="{RULE}" stroke-width="1"/>')
clip(fig,BOX)
for k in CONTOURS: ellipse(p,XS,VMAX,VMIN,LMAX,LMIN,k)
# the contour each of the first two steps touches
for i in (1,2): ellipse(p,XS,VMAX,VMIN,LMAX,LMIN,energy(A,add(xs[i],XS,-1)),col=GOAL,width=1.4)
d=unit(r0)
p.curve([add(X0,d,-3),add(X0,d,12)],LINE,width=1.3,dash='6 4')
for i in range(6): p.curve([xs[i],xs[i+1]],INK,width=2)
for i in (1,2):
    a,b,c=xs[i-1],xs[i],xs[i+1]
    corner(fig,p.X(b[0]),p.Y(b[1]),screen(add(a,b,-1)),screen(add(c,b,-1)),s=8)
fig.o.append('</g>')
for i,x in enumerate(xs[:7]): p.dot(*x,col=PAPER if i==0 else INK,r=5 if i==0 else (3.5 if i<3 else 2.5))
p.dot(*XS,col=GOAL,r=3.5)
p.label(*xs[0],'x₀',dx=-8,dy=18,anchor='end',fill=INK,weight=600)
p.label(*xs[1],'x₁',dx=-9,dy=-6,anchor='end',fill=INK,weight=600)
p.label(*xs[2],'x₂',dx=0,dy=20,anchor='middle',fill=INK,weight=600)
p.label(*XS,'x*',dx=10,dy=14,fill=INK,weight=600)
fig.title('Steepest descent, κ = 3.5')
fig.text(12,272,'Each step stops where its line touches a contour (green)',halo=False)
fig.save(sys.argv[1]+'/descent.svg')

# --- line-search.svg ----------------------------------------------------------
fig=Figure(340,300,'The first search line of steepest descent, with the gradient of f at points on it')
markers(fig)
p=view(fig,BOX,XR,(YR[0]+0.8,YR[1]+0.8))        # a little higher, for the arrows above the line
clip(fig,BOX)
for k in (1.5,3,4.5,6,7.5,9): ellipse(p,XS,VMAX,VMIN,LMAX,LMIN,k)
ellipse(p,XS,VMAX,VMIN,LMAX,LMIN,energy(A,add(xs[1],XS,-1)),col=GOAL,width=1.8)
d=unit(r0)
p.curve([add(X0,d,-2),add(X0,d,9)],LINE,width=1.4,dash='6 4')
K=0.11                                               # data units per unit of gradient
for a in (0.06,0.12,al[0],0.23,0.29):
    x=add(X0,r0,a); g=add(mul(A,x),B,-1)             # grad f = Ax - b
    arrow(fig,p.X(x[0]),p.Y(x[1]),p.X(x[0]+K*g[0]),p.Y(x[1]+K*g[1]),GOAL,'g',width=1.6 if a!=al[0] else 2.2,opacity=None if a==al[0] else 0.75)
    if a!=al[0]: p.dot(*x,col=PAPER,r=3)
x1=xs[1]; g1=add(mul(A,x1),B,-1)
corner(fig,p.X(x1[0]),p.Y(x1[1]),screen(g1),screen(r0))
fig.o.append('</g>')
arrow(fig,p.X(X0[0]),p.Y(X0[1]),p.X(X0[0]+0.045*r0[0]),p.Y(X0[1]+0.045*r0[1]),LINE,'l',width=2.2)
p.dot(*X0,col=PAPER); p.dot(*x1,col=INK,r=4.5); p.dot(*XS,col=GOAL,r=3.5)
p.label(*X0,'x₀',dx=-8,dy=-8,anchor='end',fill=INK,weight=600)          # above the search line, not on it
p.label(X0[0]+0.045*r0[0],X0[1]+0.045*r0[1],'r₀',dx=8,dy=14,fill=LINE,weight=600)
p.label(*x1,'x₁',dx=12,dy=16,fill=INK,weight=600)
p.label(x1[0]+K*g1[0],x1[1]+K*g1[1],'∇f',dx=-6,dy=-4,anchor='end',fill=GOAL,weight=600)
p.label(*XS,'x*',dx=8,dy=4,fill=INK,weight=600)
fig.title('Along the line from x₀')
fig.text(12,282,'At x₁, ∇f is at a right angle to the line',halo=False)
fig.save(sys.argv[1]+'/line-search.svg')

# --- line-parabola.svg --------------------------------------------------------
fig=Figure(340,300,'f along the first search line as a function of the step size alpha, a parabola with its lowest point at alpha_0')
f=lambda x: 0.5*dot(x,mul(A,x))-dot(B,x)
phi=lambda a: f(add(X0,r0,a))
rr=dot(r0,r0)
p=Plot(fig,(48,44,322,244),(-0.02,0.4),(-8,22))
p.hline(phi(al[0]),col=RULE,dash='4 4',width=1)
p.curve([(a,phi(a)) for a in grid(-0.02,0.4,200)],GOAL,width=2.2)
p.curve([(a,phi(0)-rr*a) for a in grid(-0.02,0.075,10)],LINE,width=1.3,dash='5 4')
p.axis(at=-8,xticks=(0,0.1,0.2,0.3,0.4),yticks=(-5,0,5,10,15,20),yaxis=-0.02)
for a in (0.06,0.12,0.23,0.29): p.dot(a,phi(a),col=PAPER,r=3)
p.vline(al[0],-8,phi(al[0]),col=MUTED)
p.dot(0,phi(0),col=PAPER); p.dot(al[0],phi(al[0]),col=INK,r=4.5)
p.label(0,phi(0),'x₀',dx=8,dy=-4,fill=INK,weight=600)
p.label(0.1,10,'dashed: slope −r₀ᵀr₀ at x₀',fill=LINE)
p.label(al[0],phi(al[0]),'x₁, slope 0',dx=10,dy=18,fill=INK,weight=600)
p.label(al[0],-8,'α₀',dx=0,dy=30,anchor='middle',fill=INK,weight=600)
p.label(0.4,-8,'step size α',dy=30,anchor='end',halo=False)
fig.title('Seen from the side: f(x₀ + α r₀)')
fig.save(sys.argv[1]+'/line-parabola.svg')

# --- round.svg and slow.svg ---------------------------------------------------
# A = diag(1, kappa) with x* = 0, from the start (1, 0.1). For kappa = 10 it is
# the worst start (the error's coefficients are in the ratio kappa), and every
# step multiplies the energy norm of the error by 9/11.
def bowl(kappa,name,title,note,col):
    fig=Figure(340,272,title)
    M=((1.0,0.0),(0.0,kappa)); s0=(1.0,0.1)
    ys,_=run(M,(0.0,0.0),s0,10)
    box=(12,34,328,235)
    p=view(fig,box,(-1.18,1.18),(-1.18*201/316,1.18*201/316))
    fig.o.append(f'<rect x="{box[0]}" y="{box[1]}" width="{box[2]-box[0]}" height="{box[3]-box[1]}" fill="none" stroke="{RULE}" stroke-width="1"/>')
    clip(fig,box)
    e0=energy(M,s0)
    for t in (0.25,0.5,0.75,1.0,1.3): ellipse(p,(0,0),(0,1),(1,0),kappa,1,t*e0)
    ellipse(p,(0,0),(0,1),(1,0),kappa,1,e0,col=GOAL,width=1.4)
    for i in range(len(ys)-1): p.curve([ys[i],ys[i+1]],col,width=1.8)
    fig.o.append('</g>')
    for i,y in enumerate(ys): p.dot(*y,col=PAPER if i==0 else col,r=4.5 if i==0 else (3.5 if i<4 else 2.5))
    p.dot(0,0,col=GOAL,r=3.5)
    p.label(*ys[0],'x₀',dx=-6,dy=-10,anchor='end',fill=INK,weight=600)
    p.label(0,0,'x*',dx=-8,dy=-8,anchor='end',fill=INK,weight=600)
    fig.title(name)
    fig.text(12,258,note,halo=False)
    fig.save(sys.argv[1]+f'/{"round" if kappa==1 else "slow"}.svg')
    return ys,M
bowl(1,'A round bowl, κ = 1','kappa = 1: the contours are circles and one step from x0 lands on the minimizer','−∇f points straight at x*: one step',INK)
ys,M=bowl(10,'A long valley, κ = 10','kappa = 10 from the worst start: the path zigzags across the valley and creeps along it','Ten steps, each shrinking the error only by 9/11',LINE)
print('slow ratio',energy(M,ys[1])/energy(M,ys[0]))
