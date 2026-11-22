# Figures for the conjugate directions note: f(x) = 1/2 x'Ax - b'x with
# A = [[3, 2], [2, 6]] and b = (2, -8), so x* = (2, -2), from x0 = (-2, -2) as in
# the steepest descent note. The first direction d0 is at 30 degrees; d1 is the
# direction conjugate to it, and the two steps of the method end at x*.
#   stretch.svg        the plane of x: elliptical contours, a faint square grid,
#                      the two conjugate steps and the angle between them (113 deg)
#   stretch-round.svg  the same after the change of variables y = A^(1/2) x: the
#                      contours are circles, the grid is sheared, the angle is 90 deg
# stretch.js beside them is the moving version: a slider stretches space from one
# picture to the other. Both use the same view, so the pictures match its ends.
import math, sys
from plot import *

A=((3.0,2.0),(2.0,6.0)); B=(2.0,-8.0); XS=(2.0,-2.0); X0=(-2.0,-2.0); PHI=30
LAM=(2.0,7.0); V=((-2/math.sqrt(5),1/math.sqrt(5)),(1/math.sqrt(5),2/math.sqrt(5)))   # eigenpairs of A
def mul(M,v): return (M[0][0]*v[0]+M[0][1]*v[1],M[1][0]*v[0]+M[1][1]*v[1])
def dot(u,v): return u[0]*v[0]+u[1]*v[1]
def add(u,v,s=1.0): return (u[0]+s*v[0],u[1]+s*v[1])

def stretch(s):
    """A^(s/2) scaled to keep areas: at s = 1 it is A^(1/2) / det(A)^(1/4)"""
    g=[(l**0.5/(LAM[0]*LAM[1])**0.25)**s for l in LAM]
    return tuple(tuple(sum(g[k]*V[k][i]*V[k][j] for k in range(2)) for j in range(2)) for i in range(2))

d0=(math.cos(math.radians(PHI)),math.sin(math.radians(PHI)))
r0=add(B,mul(A,X0),-1); X1=add(X0,d0,dot(d0,r0)/dot(d0,mul(A,d0))); d1=add(XS,X1,-1)
energy=lambda x: dot(add(x,XS,-1),mul(A,add(x,XS,-1)))          # e'Ae = 2 (f(x) - f(x*))
print(f'x1 = ({X1[0]:.3f}, {X1[1]:.3f})  d0\'Ad1 = {dot(d0,mul(A,d1)):.1e}  e0\'Ae0 = {energy(X0):.1f}')

W,H=340,300; CX,CY,K=226,164,36; BOX=(10,32,330,288)
def corner_angle(M):
    a=mul(M,add(X0,X1,-1)); b=mul(M,add(XS,X1,-1))
    return math.degrees(math.acos(dot(a,b)/math.hypot(*a)/math.hypot(*b)))

def draw(s,name,title,note,labels):
    M=stretch(s)
    P=lambda x: (CX+K*mul(M,add(x,XS,-1))[0],CY-K*mul(M,add(x,XS,-1))[1])
    fig=Figure(W,H,title)
    fig.o.append(f'<defs><marker id="ag" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M2 1L8 5L2 9" fill="none" stroke="{GOAL}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker>'
                 f'<clipPath id="c"><rect x="{BOX[0]}" y="{BOX[1]}" width="{BOX[2]-BOX[0]}" height="{BOX[3]-BOX[1]}"/></clipPath></defs><g clip-path="url(#c)">')
    for k in range(-10,15):                                       # the square grid of x, carried along
        for a,b in (((k,-14),(k,12)),((-10,k-12),(14,k-12))):
            (x1,y1),(x2,y2)=P(a),P(b)
            fig.o.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{RULE}" stroke-width="0.7" opacity="0.55"/>')
    def contour(c,col,width):
        pts=[]
        for i in range(121):
            t=2*math.pi*i/120; u=(math.sqrt(c/LAM[0])*math.cos(t),math.sqrt(c/LAM[1])*math.sin(t))
            pts.append(P(add(XS,(u[0]*V[0][0]+u[1]*V[1][0],u[0]*V[0][1]+u[1]*V[1][1]))))
        fig.o.append(f'<path d="M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in pts)+f'Z" fill="none" stroke="{col}" stroke-width="{width}"/>')
    for k in (1,2,3,4,5): contour(48*(k/4)**2,RULE,1.2)
    contour(energy(X1),INK,1.3)
    a,b=P(add(X0,d0,-3)),P(add(X0,d0,9))                          # the line of d0
    fig.o.append(f'<line x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{b[0]:.1f}" y2="{b[1]:.1f}" stroke="{MUTED}" stroke-width="1.1" stroke-dasharray="4 4"/></g>')
    def arrow(p,q,stop):
        (x1,y1),(x2,y2)=P(p),P(q); n=math.hypot(x2-x1,y2-y1); x2-=stop*(x2-x1)/n; y2-=stop*(y2-y1)/n
        fig.o.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{GOAL}" stroke-width="2.4" stroke-linecap="round" marker-end="url(#ag)"/>')
    arrow(X0,X1,6); arrow(X1,XS,7)
    ang=corner_angle(M); p=P(X1); u=mul(M,add(X0,X1,-1)); v=mul(M,add(XS,X1,-1))
    u=(u[0]/math.hypot(*u),-u[1]/math.hypot(*u)); v=(v[0]/math.hypot(*v),-v[1]/math.hypot(*v))
    if abs(ang-90)<0.5:
        r=11; fig.o.append(f'<path d="M{p[0]+r*u[0]:.1f} {p[1]+r*u[1]:.1f}L{p[0]+r*(u[0]+v[0]):.1f} {p[1]+r*(u[1]+v[1]):.1f}L{p[0]+r*v[0]:.1f} {p[1]+r*v[1]:.1f}" fill="none" stroke="{INK}" stroke-width="1.2"/>')
    else:
        r=16; fig.o.append(f'<path d="M{p[0]+r*u[0]:.1f} {p[1]+r*u[1]:.1f}A{r} {r} 0 0 {1 if u[0]*v[1]-u[1]*v[0]>0 else 0} {p[0]+r*v[0]:.1f} {p[1]+r*v[1]:.1f}" fill="none" stroke="{INK}" stroke-width="1.2"/>')
    m=(u[0]+v[0],u[1]+v[1]); n=math.hypot(*m)
    fig.text(p[0]+36*m[0]/n,p[1]+36*m[1]/n+4,f'{ang:.0f}°',anchor='middle',fill=INK,weight=600)
    for x,col,r in ((X0,PAPER,4.5),(X1,PAPER,4.5),(XS,GOAL,5)):
        q=P(x); fig.o.append(f'<circle cx="{q[0]:.1f}" cy="{q[1]:.1f}" r="{r}" fill="{col}" stroke="{INK}" stroke-width="1.5"/>')
    sub=lambda t: f'<tspan baseline-shift="sub" font-size="9">{t}</tspan>'
    q=P(X0); w=P(X1); s_=P(XS); l=math.hypot(w[0]-q[0],w[1]-q[1]); side=((w[1]-q[1])/l,-(w[0]-q[0])/l)   # x0's name off the search line,
    if side[0]*(s_[0]-q[0])+side[1]*(s_[1]-q[1])>0: side=(-side[0],-side[1])                         # on the side away from x*
    fig.text(q[0]+16*side[0],q[1]+16*side[1]+4,f'{labels}{sub(0)}',anchor='middle',fill=INK,weight=600)
    q=P(X1); fig.text(q[0]-4,q[1]-12,f'{labels}{sub(1)}',anchor='end',fill=INK,weight=600)
    q=P(XS); fig.text(q[0]+10,q[1]+16,f'{labels}*',fill=GOAL,weight=600)
    fig.text(12,H-2,note,halo=False)
    fig.title(title)
    fig.save(sys.argv[1]+'/'+name)
    print(name,f'angle at x1 = {ang:.1f}')

draw(0,'stretch.svg','The plane of x','ellipses: the steps meet at 113°, not 90°','x')
draw(1,'stretch-round.svg','Stretched: y = A<tspan baseline-shift="super" font-size="9">1/2</tspan>x','circles: the same steps meet at a right angle','y')
