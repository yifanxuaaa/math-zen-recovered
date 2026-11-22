# Figures for the quadratic forms note.
#   shape.svg     the surface z = ½ xᵀAx over the unit disc for four matrices
#                 with the same eigenvectors q1, q2 (q1 at 30° from the x axis)
#                 and the eigenvalues
#                   bowl    (1.6, 0.8)   positive definite
#                   trough  (1.6, 0)     positive semidefinite, singular
#                   saddle  (1.6, -1.2)  indefinite
#                   cap     (-1, -1.6)   negative definite
#                 The curves along q1 and q2 are drawn on each surface, green
#                 where it curves up, rust where it curves down, ink where flat.
#                 This is the plain version of shape.js, which moves the two
#                 eigenvalues.
#   ellipses.svg  the example f(x) = ½ xᵀAx − bᵀx with A = [[3, 2], [2, 6]],
#                 b = (2, −8): its level sets around x* = (2, −2), the two
#                 eigenvectors as the axes of the ellipses, and the gradient
#                 Ax − b at points of one level set, pointing away from x*
import math, sys
from plot import *

out=sys.argv[1]

def mix(a,b,t): return '#%02x%02x%02x'%tuple(round(a[k]+(b[k]-a[k])*t) for k in range(3))
FLAT=(250,249,242); UP=(120,176,140); DOWN=(214,150,124)
def tint(z):
    t=max(-1,min(1,z/0.9))
    return mix(FLAT,UP,t) if t>=0 else mix(FLAT,DOWN,-t)

def markers(fig):
    m=''.join(f'<marker id="a{k}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M2 1L8 5L2 9" fill="none" stroke="{c}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker>' for k,c in (('g',GOAL),('l',LINE),('m',MUTED)))
    fig.o.append(f'<defs>{m}</defs>')

# --- shape.svg: four surfaces ----------------------------------------------------
# The camera is the one of shape.js, so the plain picture and the moving one agree.
# It looks along neither eigenvector, so both curves show their bend.
AZ=math.radians(-75); EL=math.radians(30); ZS=0.7; TILT=math.radians(30)
Q1=(math.cos(TILT),math.sin(TILT)); Q2=(-math.sin(TILT),math.cos(TILT))
def proj(x,y,z):
    xr=x*math.cos(AZ)-y*math.sin(AZ); yr=x*math.sin(AZ)+y*math.cos(AZ)
    return xr, -(ZS*z*math.cos(EL)+yr*math.sin(EL)), yr*math.cos(EL)-ZS*z*math.sin(EL)

def hidden(q,x,y,z):
    """is this point of the surface hidden by the surface? Walk from it towards
    the camera and see whether the line of sight passes under the surface."""
    dx=-math.cos(EL)*math.sin(AZ); dy=-math.cos(EL)*math.cos(AZ); dz=math.sin(EL)/ZS
    t=0.03
    while t<3:
        px,py=x+t*dx,y+t*dy
        if px*px+py*py<=1 and q(px,py)>z+t*dz+0.004: return True
        t+=0.02
    return False

CW,CH,SC=230,224,82                                  # one cell, and pixels per unit
def colour(l): return GOAL if l>0.05 else (LINE if l<-0.05 else INK)
def cell(fig,ox,oy,l1,l2,head):
    q=lambda x,y: 0.5*(l1*(x*Q1[0]+y*Q1[1])**2+l2*(x*Q2[0]+y*Q2[1])**2)
    X=lambda p: ox+CW/2+SC*p[0]; Y=lambda p: oy+CH/2+22+SC*p[1]
    items=[]; NR,NT=8,48
    for i in range(NR):
        for j in range(NT):
            rs=(i/NR,(i+1)/NR); ts=(2*math.pi*j/NT,2*math.pi*(j+1)/NT)
            cs=[(r*math.cos(t),r*math.sin(t)) for r,t in ((rs[0],ts[0]),(rs[1],ts[0]),(rs[1],ts[1]),(rs[0],ts[1]))]
            P=[proj(x,y,q(x,y)) for x,y in cs]
            items.append((sum(p[2] for p in P)/4,P,tint(sum(q(x,y) for x,y in cs)/4)))
    for d,P,col in sorted(items,key=lambda it:-it[0]):
        fig.o.append('<path d="M'+'L'.join(f'{X(p):.1f} {Y(p):.1f}' for p in P)+f'Z" fill="{col}" stroke="#c9d2c2" stroke-width="0.5" stroke-linejoin="round"/>')
    N=48
    for (ux,uy),lam,name in ((Q1,l1,'q₁'),(Q2,l2,'q₂')):
        col=colour(lam)
        for k in range(N):
            a,b,m=-1+2*k/N,-1+2*(k+1)/N,-1+2*(k+0.5)/N
            A=proj(a*ux,a*uy,q(a*ux,a*uy)); B=proj(b*ux,b*uy,q(b*ux,b*uy))
            hid=hidden(q,m*ux,m*uy,q(m*ux,m*uy))
            fig.o.append(f'<line x1="{X(A):.1f}" y1="{Y(A):.1f}" x2="{X(B):.1f}" y2="{Y(B):.1f}" stroke="{col}" stroke-width="{1.2 if hid else 2.4}" stroke-linecap="round"'+(' opacity="0.45" stroke-dasharray="3 4"' if hid else '')+'/>')
        # the name goes beyond whichever end of the curve lies farther from the middle on screen, as in shape.js
        D=proj(0,0,0)
        P=max((proj(k*ux,k*uy,q(k*ux,k*uy)) for k in (1,-1)),key=lambda P:math.hypot(X(P)-X(D),Y(P)-Y(D)))
        dx,dy=X(P)-X(D),Y(P)-Y(D); n=math.hypot(dx,dy)
        fig.text(X(P)+12*dx/n,Y(P)+12*dy/n+4,name,anchor='middle',fill=col,weight=600)
    O=proj(0,0,0)
    fig.o.append(f'<circle cx="{X(O):.1f}" cy="{Y(O):.1f}" r="3" fill="{INK}"'+(' opacity="0.5"' if hidden(q,0,0,0) else '')+'/>')
    fig.text(ox+12,oy+22,head,fill=INK,weight=600,size=13,halo=False)
    fig.text(ox+12,oy+40,f'λ₁ = {l1:g}, λ₂ = {l2:g}'.replace('-','−'),halo=False)

fig=Figure(2*CW,2*CH,'The surface z = ½xᵀAx for four symmetric matrices with the same eigenvectors: a bowl, a trough, a saddle and a cap')
for (cx,cy),(l1,l2),head in (((0,0),(1.6,0.8),'Bowl: positive definite'),((1,0),(1.6,0),'Trough: semidefinite'),
                             ((0,1),(1.6,-1.2),'Saddle: indefinite'),((1,1),(-1,-1.6),'Cap: negative definite')):
    cell(fig,cx*CW,cy*CH,l1,l2,head)
fig.o.append(f'<line x1="{CW}" y1="12" x2="{CW}" y2="{2*CH-12}" stroke="{RULE}" stroke-width="1"/>')
fig.o.append(f'<line x1="12" y1="{CH}" x2="{2*CW-12}" y2="{CH}" stroke="{RULE}" stroke-width="1"/>')
fig.save(f'{out}/shape.svg')

# --- ellipses.svg: the example -----------------------------------------------------
A=((3.0,2.0),(2.0,6.0)); B=(2.0,-8.0); XS=(2.0,-2.0); FS=-10.0
VMAX=(1/math.sqrt(5),2/math.sqrt(5)); VMIN=(-2/math.sqrt(5),1/math.sqrt(5)); LMAX,LMIN=7.0,2.0
def mul(M,v): return (M[0][0]*v[0]+M[0][1]*v[1],M[1][0]*v[0]+M[1][1]*v[1])
def f(x): Ax=mul(A,x); return 0.5*(x[0]*Ax[0]+x[1]*Ax[1])-(B[0]*x[0]+B[1]*x[1])
def grad(x): Ax=mul(A,x); return (Ax[0]-B[0],Ax[1]-B[1])
assert abs(f(XS)-FS)<1e-12 and grad(XS)==(0.0,0.0)
def on(k,t):
    """the point at parameter t of the level set f = f(x*) + k"""
    a,b=math.sqrt(2*k/LMAX)*math.cos(t),math.sqrt(2*k/LMIN)*math.sin(t)
    return (XS[0]+a*VMAX[0]+b*VMIN[0],XS[1]+a*VMAX[1]+b*VMIN[1])

fig=Figure(340,376,'Level sets of f(x) = ½xᵀAx − bᵀx for A = [[3, 2], [2, 6]] and b = (2, −8): ellipses around x* = (2, −2) whose axes are the eigenvectors of A, with the gradient pointing outwards')
markers(fig)
BOX=(20,40,320,320)
p=Plot(fig,BOX,(-1.0,5.0),(-5.0,1.0))
x0,y0,x1,y1=BOX
fig.o.append(f'<clipPath id="c"><rect x="{x0}" y="{y0}" width="{x1-x0}" height="{y1-y0}"/></clipPath><g clip-path="url(#c)">')
for gx in range(0,5): p.vline(gx,-5,1,col=RULE,dash=None,width=0.6)
for gy in range(-4,1): p.hline(gy,col=RULE,dash=None,width=0.6)
LEVELS=(1,4,9)
for k in LEVELS: p.curve([on(k,t) for t in grid(0,2*math.pi,160)],MUTED,width=1.3)
for u,col in ((VMAX,GOAL),(VMIN,LINE)):
    p.curve([(XS[0]-9*u[0],XS[1]-9*u[1]),(XS[0]+9*u[0],XS[1]+9*u[1])],col,width=1,dash='4 4')
# the semi-axes of the middle ellipse, f = f(x*) + 4: √(8/7) along q1 and 2 along q2
for u,lam,col,k in ((VMAX,LMAX,GOAL,'g'),(VMIN,LMIN,LINE,'l')):
    s=math.sqrt(2*4/lam)
    fig.o.append(f'<line x1="{p.X(XS[0]):.1f}" y1="{p.Y(XS[1]):.1f}" x2="{p.X(XS[0]+s*u[0]):.1f}" y2="{p.Y(XS[1]+s*u[1]):.1f}" stroke="{col}" stroke-width="2.4" stroke-linecap="round"/>')
# the gradient at points of the outer ellipse, scaled
K=0.07
for t in grid(0,2*math.pi,12)[:-1]:
    x=on(9,t+0.2); g=grad(x)
    fig.o.append(f'<line x1="{p.X(x[0]):.1f}" y1="{p.Y(x[1]):.1f}" x2="{p.X(x[0]+K*g[0]):.1f}" y2="{p.Y(x[1]+K*g[1]):.1f}" stroke="{INK}" stroke-width="1.4" stroke-linecap="round" marker-end="url(#am)" opacity="0.75"/>')
fig.o.append('</g>')
fig.o.append(f'<rect x="{x0}" y="{y0}" width="{x1-x0}" height="{y1-y0}" fill="none" stroke="{RULE}" stroke-width="1"/>')
p.label(XS[0]+2.9*VMAX[0],XS[1]+2.9*VMAX[1],'q₁',dx=-8,dy=4,anchor='end',fill=GOAL,weight=600)
p.label(XS[0]+3.35*VMIN[0],XS[1]+3.35*VMIN[1],'q₂',dx=0,dy=-8,anchor='middle',fill=LINE,weight=600)
p.dot(*XS,col=INK,r=4)
p.label(*XS,'x*',dx=7,dy=22,fill=INK,weight=600)
fig.text(20,342,'q₁: λ = 7, the short axis.  q₂: λ = 2, the long axis.',halo=False)
fig.text(20,362,'Level sets f = −9, −6, −1. Arrows: ∇f = Ax − b.',halo=False)
fig.title('The bowl of f, seen from above',x=20,y=24)
fig.save(f'{out}/ellipses.svg')
print('f(x*) =',f(XS),' semi-axes at k = 4:',math.sqrt(8/7),2.0)
