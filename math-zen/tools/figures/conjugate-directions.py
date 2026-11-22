# Figures for the conjugate directions note: f(x) = 1/2 x'Ax - b'x with
# A = [[3, 2], [2, 6]] and b = (2, -8), so x* = (2, -2). The directions come from
# Gram-Schmidt conjugation of the coordinate axes: d0 = (1, 0), d1 = (-2/3, 1).
# The method starts at x0 = (-4, 2), stops at x1 = (-2/3, 2) and then at x2 = x*.
#   two-steps.svg     the contours of f, the two conjugate steps, and steepest
#                     descent from the same start for comparison
#   stretched.svg     the same steps after the change of variables y = A^(1/2) x:
#                     the contours become circles and the two steps meet at a right angle
#   gram-schmidt.svg  d1 = u1 + beta10 d0, and d1 parallel to the tangent of the
#                     ellipse x'Ax = d0'Ad0 at the tip of d0
import math, sys
from plot import *

A=((3.0,2.0),(2.0,6.0)); B=(2.0,-8.0)
def mul(M,v): return (M[0][0]*v[0]+M[0][1]*v[1],M[1][0]*v[0]+M[1][1]*v[1])
def dot(u,v): return u[0]*v[0]+u[1]*v[1]
def add(u,v,s=1.0): return (u[0]+s*v[0],u[1]+s*v[1])
def unit(v): n=math.hypot(*v); return (v[0]/n,v[1]/n)

# the symmetric square root of A from its eigenvectors (eigenvalues 2 and 7)
L=(2.0,7.0); V=(unit((-2.0,1.0)),unit((1.0,2.0)))
H=tuple(tuple(sum(math.sqrt(L[k])*V[k][i]*V[k][j] for k in range(2)) for j in range(2)) for i in range(2))

XS=(2.0,-2.0); X0=(-4.0,2.0)
U=((1.0,0.0),(0.0,1.0))
d0=U[0]; beta=-dot(U[1],mul(A,d0))/dot(d0,mul(A,d0)); d1=add(U[1],d0,beta)
D=(d0,d1)
xs=[X0]
for d in D:                                                    # the method of conjugate directions
    r=add(B,mul(A,xs[-1]),-1); a=dot(d,r)/dot(d,mul(A,d)); xs.append(add(xs[-1],d,a))
sd=[X0]
for _ in range(9):                                             # steepest descent, for comparison
    r=add(B,mul(A,sd[-1]),-1); sd.append(add(sd[-1],r,dot(r,r)/dot(r,mul(A,r))))
energy=lambda x: dot(add(x,XS,-1),mul(A,add(x,XS,-1)))         # e'Ae = 2 (f(x) - f(x*))
print(f'beta10 = {beta:.4f}  d1 = {d1}  x1 = {xs[1]}  x2 = {xs[2]}  d0\'Ad1 = {dot(d0,mul(A,d1)):.2e}')

def markers(fig):
    m=''.join(f'<marker id="a{k}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M2 1L8 5L2 9" fill="none" stroke="{c}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker>' for k,c in (('g',GOAL),('l',LINE),('i',INK),('m',MUTED)))
    fig.o.append(f'<defs>{m}<clipPath id="box"><rect x="14" y="34" width="312" height="236"/></clipPath></defs>')
def arrow(fig,p,a,b,col,k,width=2,dash=None,stop=0):
    """an arrow from a to b, ending stop pixels short of b"""
    x1,y1,x2,y2=p.X(a[0]),p.Y(a[1]),p.X(b[0]),p.Y(b[1]); n=math.hypot(x2-x1,y2-y1); x2-=stop*(x2-x1)/n; y2-=stop*(y2-y1)/n
    fig.o.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{col}" stroke-width="{width}" stroke-linecap="round" marker-end="url(#a{k})"'+(f' stroke-dasharray="{dash}"' if dash else '')+'/>')
def corner(fig,p,at,a,b,s=9):
    """a right-angle mark at the data point at, between the data directions a and b"""
    a=unit((a[0],-a[1])); b=unit((b[0],-b[1])); x,y=p.X(at[0]),p.Y(at[1])
    fig.o.append(f'<path d="M{x+s*a[0]:.1f} {y+s*a[1]:.1f}L{x+s*(a[0]+b[0]):.1f} {y+s*(a[1]+b[1]):.1f}L{x+s*b[0]:.1f} {y+s*b[1]:.1f}" fill="none" stroke="{INK}" stroke-width="1.2"/>')
def ellipse(p,M,centre,c,col,width=1.2):
    """the curve (x - centre)'M(x - centre) = c for a symmetric positive definite M"""
    tr=M[0][0]+M[1][1]; det=M[0][0]*M[1][1]-M[0][1]**2; s=math.sqrt(tr*tr/4-det)
    ls=(tr/2+s,tr/2-s); v=unit((M[0][1],ls[0]-M[0][0])) if abs(M[0][1])>1e-12 else (1.0,0.0); w=(-v[1],v[0])
    pts=[]
    for i in range(121):
        t=2*math.pi*i/120; a,b=math.sqrt(c/ls[0])*math.cos(t),math.sqrt(c/ls[1])*math.sin(t)
        pts.append((centre[0]+a*v[0]+b*w[0],centre[1]+a*v[1]+b*w[1]))
    p.f.o.append(f'<path d="{p.path(pts)}Z" fill="none" stroke="{col}" stroke-width="{width}" clip-path="url(#box)"/>')
def fit(fig,box,pts,margin):
    """a plot with equal scales on both axes that shows all the data points pts"""
    x0,y0,x1,y1=box; lo=[min(q[i] for q in pts)-margin for i in (0,1)]; hi=[max(q[i] for q in pts)+margin for i in (0,1)]
    k=max((hi[0]-lo[0])/(x1-x0),(hi[1]-lo[1])/(y1-y0)); c=((lo[0]+hi[0])/2,(lo[1]+hi[1])/2)
    return Plot(fig,box,(c[0]-k*(x1-x0)/2,c[0]+k*(x1-x0)/2),(c[1]-k*(y1-y0)/2,c[1]+k*(y1-y0)/2))
SUB=lambda t: f'<tspan baseline-shift="sub" font-size="9">{t}</tspan>'
SUP=lambda t: f'<tspan baseline-shift="super" font-size="9">{t}</tspan>'
LEVELS=(5,20,45)                                               # e'Ae of the inner contours

# --- two-steps.svg ----------------------------------------------------------
fig=Figure(340,300,'Two conjugate steps reach the minimum of a quadratic; steepest descent zigzags')
markers(fig)
p=fit(fig,(14,34,326,270),xs,0.7)
for c in LEVELS+(energy(X0),): ellipse(p,A,XS,c,RULE if c!=energy(X0) else MUTED)
ellipse(p,A,XS,energy(xs[1]),INK,width=1.5)
p.curve(sd,MUTED,width=1.3,dash='4 3')
for q in sd[1:-1]: p.dot(*q,col=PAPER,r=2.2)
arrow(fig,p,xs[0],xs[1],GOAL,'g',width=2.4,stop=5)
arrow(fig,p,xs[1],xs[2],GOAL,'g',width=2.4,stop=6)
p.dot(*xs[0],col=PAPER,r=4); p.dot(*xs[1],col=PAPER,r=4); p.dot(*XS,col=GOAL,r=5)
p.label(*xs[0],f'x{SUB(0)}',dx=-8,dy=-6,anchor='end',fill=INK,weight=600)
p.label(*xs[1],f'x{SUB(1)}',dx=4,dy=-9,fill=INK,weight=600)
p.label(*XS,f'x{SUB(2)} = x*',dx=-10,dy=20,anchor='end',fill=GOAL,weight=600)
p.label((xs[0][0]+xs[1][0])/2,2,f'along d{SUB(0)}',dy=-8,anchor='middle',fill=GOAL)
p.label((xs[1][0]+XS[0])/2,(xs[1][1]+XS[1])/2,f'along d{SUB(1)}',dx=8,fill=GOAL)
p.label((sd[0][0]+sd[1][0])/2,(sd[0][1]+sd[1][1])/2,'steepest descent',dx=-8,dy=4,anchor='end')
fig.text(12,290,f'the step along d{SUB(0)} ends where it touches a contour',halo=False)
fig.title('Two conjugate steps')
fig.save(sys.argv[1]+'/two-steps.svg')

# --- stretched.svg ----------------------------------------------------------
fig=Figure(340,300,'The same two steps after stretching space by the square root of A: circles, and a right angle')
markers(fig)
ys=[mul(H,x) for x in xs]; YS=mul(H,XS)
p=fit(fig,(14,34,326,270),ys,1.2)
I=((1.0,0.0),(0.0,1.0))
for c in LEVELS+(energy(X0),): ellipse(p,I,YS,c,RULE if c!=energy(X0) else MUTED)
ellipse(p,I,YS,energy(xs[1]),INK,width=1.5)
p.f.o.append(f'<line x1="{p.X(YS[0]):.1f}" y1="{p.Y(YS[1]):.1f}" x2="{p.X(ys[1][0]):.1f}" y2="{p.Y(ys[1][1]):.1f}" stroke="{GOAL}" stroke-width="7" stroke-opacity="0.18" stroke-linecap="round"/>')
arrow(fig,p,ys[0],ys[1],GOAL,'g',width=2.4,stop=5)
arrow(fig,p,ys[1],ys[2],GOAL,'g',width=2.4,stop=6)
corner(fig,p,ys[1],add(ys[0],ys[1],-1),add(ys[2],ys[1],-1),s=10)
p.dot(*ys[0],col=PAPER,r=4); p.dot(*ys[1],col=PAPER,r=4); p.dot(*YS,col=GOAL,r=5)
p.label(*ys[0],f'y{SUB(0)}',dx=-8,dy=-6,anchor='end',fill=INK,weight=600)
p.label(*ys[1],f'y{SUB(1)}',dx=9,dy=-4,fill=INK,weight=600)
p.label(*YS,'y*',dx=10,dy=4,fill=GOAL,weight=600)
p.label((ys[0][0]+ys[1][0])/2,(ys[0][1]+ys[1][1])/2,f'A{SUP("1/2")}d{SUB(0)}',dx=-10,dy=-8,anchor='end',fill=GOAL)
p.label((ys[1][0]+YS[0])/2,(ys[1][1]+YS[1])/2,f'A{SUP("1/2")}d{SUB(1)}',dx=10,dy=2,fill=GOAL)
fig.text(12,290,f'y = A{SUP("1/2")}x: contours are circles, conjugate is perpendicular',halo=False)
fig.title(f'The same steps in y = A{SUP("1/2")}x')
fig.save(sys.argv[1]+'/stretched.svg')

# --- gram-schmidt.svg -------------------------------------------------------
fig=Figure(340,300,'Gram-Schmidt conjugation: d1 is u1 minus its A-projection on d0, and points along the tangent of the ellipse at d0')
markers(fig)
p=fit(fig,(14,34,326,270),[(-1.15,-0.82),(1.3,1.08)],0.04)
O=(0.0,0.0)
ellipse(p,A,O,dot(d0,mul(A,d0)),MUTED,width=1.3)
t=unit(d1); p.f.o.append(f'<line x1="{p.X(d0[0]-1.2*t[0]):.1f}" y1="{p.Y(d0[1]-1.2*t[1]):.1f}" x2="{p.X(d0[0]+1.3*t[0]):.1f}" y2="{p.Y(d0[1]+1.3*t[1]):.1f}" stroke="{MUTED}" stroke-width="1.2" stroke-dasharray="5 4"/>')
arrow(fig,p,U[1],d1,LINE,'l',width=1.8,dash='4 3')
arrow(fig,p,O,U[1],INK,'i',width=1.6)
arrow(fig,p,O,d0,GOAL,'g',width=2.4)
arrow(fig,p,O,d1,GOAL,'g',width=2.4)
p.dot(0,0,col=INK,r=3)
p.label(d0[0]/2,0,f'd{SUB(0)} = u{SUB(0)}',dy=-9,anchor='middle',fill=GOAL,weight=600)
p.label(*U[1],f'u{SUB(1)}',dx=8,dy=4,fill=INK,weight=600)
p.label(*d1,f'd{SUB(1)}',dx=-8,dy=2,anchor='end',fill=GOAL,weight=600)
p.label((U[1][0]+d1[0])/2,1,f'β{SUB("10")}d{SUB(0)}',dy=-9,anchor='middle',fill=LINE)
p.label(d0[0]+1.15*t[0],d0[1]+1.15*t[1],'tangent',dx=8,dy=4)
p.label(-0.12,-0.45,f'xᵀAx = d{SUB(0)}ᵀAd{SUB(0)}',anchor='middle')
fig.text(12,290,f'd{SUB(1)}ᵀAd{SUB(0)} = 0: d{SUB(1)} is parallel to the tangent at the tip of d{SUB(0)}',halo=False)
fig.title('Gram–Schmidt conjugation')
fig.save(sys.argv[1]+'/gram-schmidt.svg')
