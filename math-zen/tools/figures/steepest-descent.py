# Figures for the steepest descent note. The example is f(x) = 1/2 x^T A x - b^T x
# with A = [[3, 2], [2, 6]] and b = (2, -8): x* = (2, -2), eigenvalues 7 and 2,
# kappa = 3.5, and the start x_0 = (-2, -2).
#   line-search.svg   the first search line, with the gradient at points on it;
#                     at x_1 the gradient is at a right angle to the line
#   line-parabola.svg f along the same line as a function of the step alpha
#   zigzag.svg        six steps of steepest descent on the contours of f
#   rate.svg          the factor omega of one step against the direction of the
#                     error, for kappa = 2, 3.5 and 10, with the bound (k-1)/(k+1)
#   slow.svg          ten steps for kappa = 10 from the worst start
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
        r=add(b,mul(M,x),-1); a=dot(r,r)/dot(r,mul(M,r)); x=add(x,r,a); xs.append(x); al.append(a)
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

def ellipse(p,c,vmax,vmin,lmax,lmin,k,col=RULE,width=1.2):
    """the contour of f through the points whose error has energy norm k"""
    pts=[]
    for t in grid(0,2*math.pi,160):
        a,b=k*math.cos(t)/math.sqrt(lmax),k*math.sin(t)/math.sqrt(lmin)
        pts.append((c[0]+a*vmax[0]+b*vmin[0],c[1]+a*vmax[1]+b*vmin[1]))
    p.curve(pts,col,width=width)

def view(fig,box,xr,yr):
    """a plot with equal scales, so that right angles stay right"""
    p=Plot(fig,box,xr,yr)
    sx=(box[2]-box[0])/(xr[1]-xr[0]); sy=(box[3]-box[1])/(yr[1]-yr[0])
    assert abs(sx-sy)<0.02*sx, (sx,sy)
    return p
def frame(fig,box):
    fig.o.append(f'<rect x="{box[0]}" y="{box[1]}" width="{box[2]-box[0]}" height="{box[3]-box[1]}" fill="none" stroke="{RULE}" stroke-width="1"/>')
def clip(fig,box):
    fig.o.append(f'<clipPath id="c"><rect x="{box[0]}" y="{box[1]}" width="{box[2]-box[0]}" height="{box[3]-box[1]}"/></clipPath><g clip-path="url(#c)">')

XR=(-3.2,6.8); BOX=(12,34,328,253)                  # 316 x 219 pixels for 10 x 6.93 units
YR=(-5.6,-5.6+(BOX[3]-BOX[1])*(XR[1]-XR[0])/(BOX[2]-BOX[0]))
LEVELS=[energy(A,add(x,XS,-1)) for x in xs[:7]]

# --- line-search.svg ----------------------------------------------------------
fig=Figure(340,300,'The first search line of steepest descent, with the gradient of f at points on it')
markers(fig)
p=view(fig,BOX,XR,(YR[0]+0.8,YR[1]+0.8))        # a little higher, for the arrows above the line
clip(fig,BOX)
for k in (1.5,3,4.5,6,7.5,9): ellipse(p,XS,VMAX,VMIN,LMAX,LMIN,k)
ellipse(p,XS,VMAX,VMIN,LMAX,LMIN,LEVELS[1],col=INK,width=1.8)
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
p.dot(*X0,col=PAPER); p.dot(*x1,col=GOAL); p.dot(*XS,col=INK,r=3.5)
p.label(*X0,'x₀',dx=-6,dy=18,anchor='end',fill=INK,weight=600)
p.label(X0[0]+0.045*r0[0],X0[1]+0.045*r0[1],'r₀',dx=8,dy=14,fill=LINE,weight=600)
p.label(*x1,'x₁',dx=12,dy=16,fill=GOAL,weight=600)
p.label(x1[0]+K*g1[0],x1[1]+K*g1[1],'∇f',dx=-6,dy=-4,anchor='end',fill=GOAL,weight=600)
p.label(*XS,'x*',dx=8,dy=4,fill=INK,weight=600)
fig.title('The search line from x₀')
fig.text(12,282,'∇f is at a right angle to the line only at x₁',halo=False)
fig.save(sys.argv[1]+'/line-search.svg')

# --- line-parabola.svg --------------------------------------------------------
fig=Figure(340,300,'f along the first search line as a function of the step size alpha, a parabola with its minimum at alpha_0')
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
p.dot(0,phi(0),col=PAPER); p.dot(al[0],phi(al[0]),col=GOAL)
p.label(0,phi(0),'x₀',dx=8,dy=-4,fill=INK,weight=600)
p.label(0.1,10,'dashed: slope −r₀ᵀr₀ at x₀',fill=LINE)
p.label(al[0],phi(al[0]),'x₁, slope 0',dx=10,dy=18,fill=GOAL,weight=600)
p.label(al[0],-8,'α₀',dx=0,dy=30,anchor='middle',fill=INK,weight=600)
p.label(0.4,-8,'step size α',dy=30,anchor='end',halo=False)
fig.title('f(x₀ + α r₀)')
fig.save(sys.argv[1]+'/line-parabola.svg')

# --- zigzag.svg ---------------------------------------------------------------
fig=Figure(340,300,'Six steps of steepest descent on the contours of f; each step turns by a right angle')
markers(fig)
p=view(fig,BOX,XR,YR)
clip(fig,BOX)
p.curve([add(XS,VMIN,-9),add(XS,VMIN,9)],RULE,width=1,dash='3 4')
p.curve([add(XS,VMAX,-9),add(XS,VMAX,9)],RULE,width=1,dash='3 4')
for k in LEVELS: ellipse(p,XS,VMAX,VMIN,LMAX,LMIN,k,col=MUTED,width=1)
for i in range(6):
    a,b=xs[i],xs[i+1]
    p.curve([a,b],GOAL,width=2)
for i in range(1,4):
    a,b,c=xs[i-1],xs[i],xs[i+1]
    s=8 if i<3 else 6
    corner(fig,p.X(b[0]),p.Y(b[1]),screen(add(a,b,-1)),screen(add(c,b,-1)),s=s)
fig.o.append('</g>')
for i,x in enumerate(xs[:7]): p.dot(*x,col=PAPER if i==0 else GOAL,r=4.5 if i<3 else 3)
p.dot(*XS,col=INK,r=3)
p.label(*xs[0],'x₀',dx=-6,dy=18,anchor='end',fill=INK,weight=600)
p.label(*xs[1],'x₁',dx=-8,dy=-6,anchor='end',fill=INK,weight=600)
p.label(*xs[2],'x₂',dx=0,dy=20,anchor='middle',fill=INK,weight=600)
p.label(*XS,'x*',dx=10,dy=4,fill=INK,weight=600)
p.label(XS[0]+3.6*VMIN[0],XS[1]+3.6*VMIN[1],'λ = 2',dx=0,dy=-8,anchor='middle')
p.label(XS[0]+2.1*VMAX[0],XS[1]+2.1*VMAX[1],'λ = 7',dx=8,dy=0)
fig.title('Steepest descent from x₀, κ = 3.5')
fig.text(12,282,'Each step ends on the contour it touches',halo=False)
fig.save(sys.argv[1]+'/zigzag.svg')

# --- rate.svg -----------------------------------------------------------------
def omega(k,t):
    """omega of one step, for eigenvalues k and 1 and the error at angle t from the eigenvector of k"""
    c2,s2=math.cos(t)**2,math.sin(t)**2
    return math.sqrt(max(0.0,1-(k*k*c2+s2)**2/((k**3*c2+s2)*(k*c2+s2))))
fig=Figure(340,300,'The factor omega of one step against the direction of the error, for three condition numbers, with the bound (kappa - 1)/(kappa + 1)')
p=Plot(fig,(44,44,322,244),(0,90),(0,1))
p.axis(at=0,xticks=(0,30,60,90),yticks=(0,0.5,1),yaxis=0)
for k,col,w in ((2,MUTED,1.6),(3.5,GOAL,2.2),(10,LINE,1.8)):
    bound=(k-1)/(k+1)
    p.hline(bound,col=col,dash='5 4',width=1)
    p.curve([(t,omega(k,math.radians(t))) for t in grid(0,90,360)],col,width=w)
    tw=math.degrees(math.atan(k))
    p.dot(tw,bound,col=PAPER,r=3)
    p.label(0,bound,f'κ = {k:g}',dx=6,dy=-6,fill=col,weight=600)
te=math.degrees(math.acos(abs(dot(add(X0,XS,-1),VMAX))/4))
p.dot(te,omega(3.5,math.radians(te)),col=GOAL)
p.label(te,omega(3.5,math.radians(te)),'x₀',dx=-8,dy=4,anchor='end',fill=INK,weight=600)
p.label(45,0,'angle of e from the eigenvector of λ_max, degrees'.replace('λ_max','λmax'),dy=30,anchor='middle',halo=False)
fig.title('ω of one step; dashed: (κ − 1)/(κ + 1)')
fig.save(sys.argv[1]+'/rate.svg')
print('example start angle', te, 'omega', omega(3.5,math.radians(te)))

# --- slow.svg -----------------------------------------------------------------
fig=Figure(340,300,'Ten steps of steepest descent for condition number 10 from the worst start')
A2=((1.0,0.0),(0.0,10.0)); c2=(0.0,0.0); s0=(1.0,0.1)   # e_0 with xi_min / xi_max = kappa
ys,_=run(A2,(0.0,0.0),s0,10)
box=(12,34,328,252)
p=view(fig,box,(-1.18,1.18),(-1.18*218/316,1.18*218/316))
clip(fig,box)
for y in ys[:5]: ellipse(p,c2,(0,1),(1,0),10,1,energy(A2,y),col=MUTED,width=1)
for i in range(10): p.curve([ys[i],ys[i+1]],LINE,width=1.8)
fig.o.append('</g>')
for i,y in enumerate(ys): p.dot(*y,col=PAPER if i==0 else LINE,r=4 if i<4 else 2.5)
p.dot(0,0,col=INK,r=3)
p.label(*ys[0],'x₀',dx=-4,dy=-10,anchor='end',fill=INK,weight=600)
p.label(0,0,'x*',dx=0,dy=-10,anchor='middle',fill=INK,weight=600)
w=energy(A2,ys[1])/energy(A2,ys[0])
fig.title('κ = 10, the worst start')
fig.text(12,282,f'ω = 9/11 ≈ {w:.2f} at every step',halo=False)
fig.save(sys.argv[1]+'/slow.svg')
print('slow ratio',w)
