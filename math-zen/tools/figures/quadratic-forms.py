# Figures for the quadratic forms note.
#   bowl.svg, cap.svg, saddle.svg, trough.svg
#       the surface z = x^T A x over the unit disc for four diagonal matrices
#       A = diag(l1, l2), one of each kind:
#         positive definite      x² + 2y²   (1, 2)
#         negative definite     -x² - 2y²   (-1, -2)
#         indefinite             x² - 2y²   (1, -2)
#         positive semidefinite  x²         (1, 0), singular
#       Heights are coloured green above zero and rust below, on one scale.
#   field.svg   the example f(x) = 1/2 x^T A x - b^T x with A = [[3, 2], [2, 6]],
#               b = (2, -8): contours around x* = (2, -2) and the gradient Ax - b
#               at points of a grid, pointing away from x*
#   slices.svg  f(x* + t u) - f(x*) = 1/2 t² u^T A u along three lines through x*:
#               the eigenvectors (u^T A u = 7 and 2) and the x1 axis (3)
import math, sys
from plot import *

out=sys.argv[1]

def mix(a,b,t): return '#%02x%02x%02x'%tuple(round(a[k]+(b[k]-a[k])*t) for k in range(3))
FLAT=(248,245,231); UP=(132,186,146); DOWN=(222,160,136)
def tint(z,zmax=2.0):
    t=max(-1,min(1,z/zmax))
    return mix(FLAT,UP,t) if t>=0 else mix(FLAT,DOWN,-t)

def markers(fig):
    m=''.join(f'<marker id="a{k}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M2 1L8 5L2 9" fill="none" stroke="{c}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker>' for k,c in (('g',GOAL),('l',LINE),('m',MUTED)))
    fig.o.append(f'<defs>{m}</defs>')

# --- the four surfaces ---------------------------------------------------------
AZ=math.radians(-35); EL=math.radians(38); ZS=0.36           # ZS: height units per unit of z
def proj(x,y,z):
    xr=x*math.cos(AZ)-y*math.sin(AZ); yr=x*math.sin(AZ)+y*math.cos(AZ)
    return xr, -(ZS*z*math.cos(EL)+yr*math.sin(EL)), yr*math.cos(EL)-ZS*z*math.sin(EL)

W,H=300,262; SC=96; TOP,BOT=52,H-30                # the surface is fitted between TOP and BOT

def hidden(q,x,y,z):
    """is the point (x, y, z) of the surface hidden by the surface? March from it
    towards the camera and see whether the line of sight passes under the surface."""
    dx=-math.cos(EL)*math.sin(AZ); dy=-math.cos(EL)*math.cos(AZ); dz=math.sin(EL)/ZS
    t=0.03
    while t<3:
        px,py=x+t*dx,y+t*dy
        if px*px+py*py<=1 and q(px,py)>z+t*dz+0.005: return True
        t+=0.02
    return False

def surface(fname,l1,l2,head,form,kind,note=None):
    q=lambda x,y: l1*x*x+l2*y*y
    fig=Figure(W,H,f'The surface z = {form} over the unit disc: {kind}')
    markers(fig)
    items=[]; NR,NT=8,48
    for i in range(NR):
        for j in range(NT):
            rs=(i/NR,(i+1)/NR); ts=(2*math.pi*j/NT,2*math.pi*(j+1)/NT)
            cs=[(rs[0]*math.cos(ts[0]),rs[0]*math.sin(ts[0])),(rs[1]*math.cos(ts[0]),rs[1]*math.sin(ts[0])),
                (rs[1]*math.cos(ts[1]),rs[1]*math.sin(ts[1])),(rs[0]*math.cos(ts[1]),rs[0]*math.sin(ts[1]))]
            P=[proj(x,y,q(x,y)) for x,y in cs]
            zm=sum(q(x,y) for x,y in cs)/4
            items.append((sum(p[2] for p in P)/4,P,tint(zm)))
    ys=[p[1] for it in items for p in it[1]]
    cy=(TOP+BOT)/2-SC*(min(ys)+max(ys))/2
    X=lambda p: W/2+SC*p[0]; Y=lambda p: cy+SC*p[1]
    for d,P,col in sorted(items,key=lambda it:-it[0]):
        fig.o.append('<path d="M'+'L'.join(f'{X(p):.1f} {Y(p):.1f}' for p in P)+f'Z" fill="{col}" stroke="#bfcab8" stroke-width="0.5" stroke-linejoin="round"/>')
    # the two axis curves on the surface; the parts behind the surface are dashed and faint
    N=60
    for (dx,dy),lam in (((1,0),l1),((0,1),l2)):
        col=GOAL if lam>0 else (LINE if lam<0 else INK)
        for k in range(N):
            a,b,m=-1+2*k/N,-1+2*(k+1)/N,-1+2*(k+0.5)/N
            A=proj(a*dx,a*dy,q(a*dx,a*dy)); B=proj(b*dx,b*dy,q(b*dx,b*dy))
            hid=hidden(q,m*dx,m*dy,q(m*dx,m*dy))
            fig.o.append(f'<line x1="{X(A):.1f}" y1="{Y(A):.1f}" x2="{X(B):.1f}" y2="{Y(B):.1f}" stroke="{col}" stroke-width="{1.2 if hid else 2.4}" stroke-linecap="round"'+(' opacity="0.45" stroke-dasharray="3 4"' if hid else '')+'/>')
    O=proj(0,0,0)
    fig.o.append(f'<circle cx="{X(O):.1f}" cy="{Y(O):.1f}" r="3.5" fill="{INK}"'+(' opacity="0.5"' if hidden(q,0,0,0) else '')+'/>')
    for (dx,dy),lam,name in (((1,0),l1,'x'),((0,1),l2,'y')):
        s=1.0 if name=='x' else -1.0; P=proj(s*dx,s*dy,q(s*dx,s*dy)); col=GOAL if lam>0 else (LINE if lam<0 else INK)
        off=(9,4,'start') if name=='x' else (-8,6,'end')
        fig.text(X(P)+off[0],Y(P)+off[1],f'{name}: λ = {lam:g}'.replace('-','−'),anchor=off[2],fill=col,weight=600)
    if note: fig.text(12,H-10,note,halo=False)
    fig.title(head)
    fig.text(12,38,form,fill=INK,halo=False)
    fig.save(f'{out}/{fname}')

surface('bowl.svg',1,2,'Positive definite: a bowl','z = x² + 2y²','a bowl, every direction curves up',
        note='every direction curves up')
surface('cap.svg',-1,-2,'Negative definite: a cap','z = −x² − 2y²','a cap, every direction curves down',
        note='every direction curves down')
surface('saddle.svg',1,-2,'Indefinite: a saddle','z = x² − 2y²','a saddle, up along x and down along y',
        note='up along x, down along y')
surface('trough.svg',1,0,'Semidefinite, singular: a trough','z = x²','a trough, flat along y',
        note='flat along y: the whole y axis is lowest')

# --- the example: contours and the gradient field --------------------------------
A=((3.0,2.0),(2.0,6.0)); B=(2.0,-8.0); XS=(2.0,-2.0); FS=-10.0
VMAX=(1/math.sqrt(5),2/math.sqrt(5)); VMIN=(-2/math.sqrt(5),1/math.sqrt(5)); LMAX,LMIN=7.0,2.0
def mul(M,v): return (M[0][0]*v[0]+M[0][1]*v[1],M[1][0]*v[0]+M[1][1]*v[1])
def f(x): Ax=mul(A,x); return 0.5*(x[0]*Ax[0]+x[1]*Ax[1])-(B[0]*x[0]+B[1]*x[1])
def grad(x): Ax=mul(A,x); return (Ax[0]-B[0],Ax[1]-B[1])
assert abs(f(XS)-FS)<1e-12 and grad(XS)==(0.0,0.0)

def ellipse(p,k,col=RULE,width=1.2,dash=None):
    """the contour f = f(x*) + k: semi-axes sqrt(2k/lambda) along the eigenvectors"""
    pts=[]
    for t in grid(0,2*math.pi,160):
        a,b=math.sqrt(2*k/LMAX)*math.cos(t),math.sqrt(2*k/LMIN)*math.sin(t)
        pts.append((XS[0]+a*VMAX[0]+b*VMIN[0],XS[1]+a*VMAX[1]+b*VMIN[1]))
    p.curve(pts,col,width=width,dash=dash)

XR=(-2.0,6.0); YR=(-6.0,2.0); BOX=(14,34,326,346)
LEVELS=(2,8,18,32)
def example_frame(title,desc):
    fig=Figure(340,372,desc)
    markers(fig)
    p=Plot(fig,BOX,XR,YR)
    x0,y0,x1,y1=BOX
    fig.o.append(f'<clipPath id="c"><rect x="{x0}" y="{y0}" width="{x1-x0}" height="{y1-y0}"/></clipPath>')
    fig.o.append(f'<rect x="{x0}" y="{y0}" width="{x1-x0}" height="{y1-y0}" fill="none" stroke="{RULE}" stroke-width="1"/>')
    fig.o.append('<g clip-path="url(#c)">')
    for k in LEVELS: ellipse(p,k,col=MUTED,width=1.2)
    return fig,p

fig,p=example_frame('The gradient points away from the minimum',
    'Contours of f(x) = ½xᵀAx − bᵀx for A = [[3, 2], [2, 6]] and b = (2, −8), with the gradient Ax − b at points of a grid')
K=0.045                                                     # plot units per unit of gradient
for i in range(-1,6):
    for j in range(-5,2):
        x=(i+0.0,j+0.0)
        if x==XS: continue
        g=grad(x); a=(x[0]+K*g[0],x[1]+K*g[1])
        fig.o.append(f'<line x1="{p.X(x[0]):.1f}" y1="{p.Y(x[1]):.1f}" x2="{p.X(a[0]):.1f}" y2="{p.Y(a[1]):.1f}" stroke="{GOAL}" stroke-width="1.6" stroke-linecap="round" marker-end="url(#ag)"/>')
        fig.o.append(f'<circle cx="{p.X(x[0]):.1f}" cy="{p.Y(x[1]):.1f}" r="1.6" fill="{GOAL}"/>')
fig.o.append('</g>')
for k,(dx,dy) in zip(LEVELS,((0,0),(0,0),(0,0),(0,0))):
    t=math.radians(62)                                      # label each contour where it crosses this ray
    a,b=math.sqrt(2*k/LMAX)*math.cos(t),math.sqrt(2*k/LMIN)*math.sin(t)
    pt=(XS[0]+a*VMAX[0]+b*VMIN[0],XS[1]+a*VMAX[1]+b*VMIN[1])
    if XR[0]<pt[0]<XR[1] and YR[0]<pt[1]<YR[1]:
        p.label(*pt,f'{FS+k:g}'.replace('-','−'),dx=0,dy=4,anchor='middle',fill=INK,size=11)
p.dot(*XS,col=INK,r=4)
p.label(*XS,'x*',dx=8,dy=16,fill=INK,weight=600)
fig.text(14,364,'contours f = −8, −2, 8, 22; arrows ∇f = Ax − b, scaled',halo=False)
fig.title('Gradient field of the bowl')
fig.save(f'{out}/field.svg')

# --- slices through the minimum ---------------------------------------------------
fig,p=example_frame('Three lines through the minimum',
    'Contours of the example f with three lines through x*: the two eigenvectors of A and the x1 direction')
LINES=((VMAX,GOAL,None,'λ = 7'),(VMIN,LINE,None,'λ = 2'),((1.0,0.0),MUTED,'6 4','uᵀAu = 3'))
for u,col,dash,_ in LINES:
    p.curve([(XS[0]-12*u[0],XS[1]-12*u[1]),(XS[0]+12*u[0],XS[1]+12*u[1])],col,width=2,dash=dash)
fig.o.append('</g>')
for u,col,dash,text in LINES:
    s=2.6 if col!=MUTED else -3.7
    p.label(XS[0]+s*u[0],XS[1]+s*u[1],text,dx=8,dy=-7,fill=col if col!=MUTED else INK,weight=600)
p.dot(*XS,col=INK,r=4)
p.label(*XS,'x*',dx=-8,dy=18,anchor='end',fill=INK,weight=600)
fig.text(14,364,'u along the eigenvectors of A, and along (1, 0)',halo=False)
fig.title('Lines through x*')
fig.save(f'{out}/lines.svg')

fig=Figure(340,318,'The height of f above its minimum along the three lines through x*, against the distance t along each line')
p=Plot(fig,(44,40,320,250),(-2,2),(0,14))
ts=grid(-2,2,200)
for (u,col,dash,text),lam in zip(LINES,(LMAX,LMIN,3.0)):
    q=u[0]*mul(A,u)[0]+u[1]*mul(A,u)[1]
    assert abs(q-lam)<1e-9
    p.curve([(t,0.5*q*t*t) for t in ts if 0.5*q*t*t<=14.2],col,width=2.2,dash=dash)
p.axis(at=0,xticks=(-2,-1,0,1,2),yticks=(0,2,4,6,8,10,12,14),yaxis=-2)
p.dot(0,0,col=INK,r=4)
p.label(-1.35,0.5*7*1.35**2,'½·7t²',dx=-8,dy=0,anchor='end',fill=GOAL,weight=600)
p.label(1.98,0.5*3*1.98**2,'½·3t²',dx=-4,dy=-8,anchor='end',fill=INK,weight=600)
p.label(1.98,0.5*2*1.98**2,'½·2t²',dx=-2,dy=18,anchor='end',fill=LINE,weight=600)
p.label(0,0,'x*',dx=8,dy=-8,fill=INK,weight=600)
p.label(0,0,'distance t from x* along the line',dy=34,anchor='middle',halo=False)
fig.text(12,308,'f(x* + tu) − f(x*) = ½t² uᵀAu, for unit vectors u',halo=False)
fig.title('f along the three lines')
fig.save(f'{out}/slices.svg')
print('f(x*) =',f(XS),' f(-2,-2) =',f((-2.0,-2.0)),' grad(-2,-2) =',grad((-2.0,-2.0)))
