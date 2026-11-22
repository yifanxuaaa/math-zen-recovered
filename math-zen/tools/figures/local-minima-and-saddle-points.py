# Figures for the local minima and saddle points note: two quadratics with a
# stationary point at the origin and the same eigenvectors q1 = (1, 1)/sqrt 2,
# q2 = (1, -1)/sqrt 2 of their Hessians,
#   f(x, y) = x² + xy + y²    Hessian [[2, 1], [1, 2]], eigenvalues 3 and 1
#   g(x, y) = x² + 4xy + y²   Hessian [[2, 4], [4, 2]], eigenvalues 6 and -2
# In the coordinates c1, c2 along q1, q2: f = (3 c1² + c2²)/2, g = 3 c1² - c2².
#   minimum.svg    level curves of f, ellipses, with the eigen-directions
#   saddle.svg     level curves of g, hyperbolas, with the eigen-directions and
#                  the region g < 0 between the two lines g = 0
#   curvature.svg  the curvature u^T H u of f and of g against the angle of u
import math, sys
from plot import *

R2=math.sqrt(2)
def xy(c1,c2): return ((c1+c2)/R2,(c1-c2)/R2)          # eigen-coordinates to (x, y)

def markers(fig):
    m=''.join(f'<marker id="a{k}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M2 1L8 5L2 9" fill="none" stroke="{c}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker>' for k,c in (('g',GOAL),('l',LINE)))
    fig.o.append(f'<defs>{m}</defs>')

L=1.6                                                   # the plot shows -L <= x, y <= L
def panel(name,title):
    fig=Figure(340,304,title)
    markers(fig)
    box=(30,34,276,280)                                 # square, so right angles stay right
    p=Plot(fig,box,(-L,L),(-L,L))
    x0,y0,x1,y1=box
    fig.o.append(f'<clipPath id="clip-{name}"><rect x="{x0}" y="{y0}" width="{x1-x0}" height="{y1-y0}"/></clipPath>')
    for (ax,ay),(bx,by),t,dx,dy in (((-L,0),(L,0),'x',-2,-6),((0,-L),(0,L),'y',8,12)):
        fig.o.append(f'<line x1="{p.X(ax):.1f}" y1="{p.Y(ay):.1f}" x2="{p.X(bx):.1f}" y2="{p.Y(by):.1f}" stroke="{RULE}" stroke-width="1"/>')
        p.label(bx,by,t,dx=dx,dy=dy,anchor='end' if t=='x' else 'start')
    return fig,p

def strokes(fig,p,name,lines,col,width,dash=None):
    d=''.join('M'+'L'.join(f'{p.X(x):.1f} {p.Y(y):.1f}' for x,y in line) for line in lines)
    fig.o.append(f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{width}" stroke-linecap="round" clip-path="url(#clip-{name})"'+(f' stroke-dasharray="{dash}"' if dash else '')+'/>')

def eigen(fig,p,name,rows):
    """the two eigenvector lines, dashed, and an arrow both ways along each"""
    for (c1,c2),col,k,text,(dx,dy) in rows:
        a,b=xy(3*c1,3*c2)
        fig.o.append(f'<line x1="{p.X(-a):.1f}" y1="{p.Y(-b):.1f}" x2="{p.X(a):.1f}" y2="{p.Y(b):.1f}" stroke="{col}" stroke-width="1" stroke-dasharray="4 4" opacity="0.6" clip-path="url(#clip-{name})"/>')
        a,b=xy(1.05*c1,1.05*c2)
        for s in (1,-1):
            fig.o.append(f'<line x1="{p.X(0):.1f}" y1="{p.Y(0):.1f}" x2="{p.X(s*a):.1f}" y2="{p.Y(s*b):.1f}" stroke="{col}" stroke-width="2.2" stroke-linecap="round" marker-end="url(#a{k})"/>')
        p.label(a,b,text,dx=dx,dy=dy,fill=col,weight=600)
    p.dot(0,0,col=INK,r=3.5)

# --- minimum.svg ---------------------------------------------------------------
fig,p=panel('min','Level curves of f(x, y) = x² + xy + y², ellipses around a minimum at the origin')
LEVELS=(0.125,0.5,1.125)                                # semi-axes 0.5, 1, 1.5 along q2
ts=grid(0,2*math.pi,160)
for k in LEVELS:
    strokes(fig,p,'min',[[xy(math.sqrt(2*k/3)*math.cos(t),math.sqrt(2*k)*math.sin(t)) for t in ts]],MUTED,1.4)
eigen(fig,p,'min',[((1,0),GOAL,'g','q₁, λ₁ = 3',(4,-6)),((0,1),GOAL,'g','q₂, λ₂ = 1',(6,12))])
fig.text(12,294,'level curves f = 0.125, 0.5, 1.125',halo=False)
fig.title('Minimum: f = x² + xy + y²')
fig.save(sys.argv[1]+'/minimum.svg')

# --- saddle.svg ----------------------------------------------------------------
fig,p=panel('sad','Level curves of g(x, y) = x² + 4xy + y², hyperbolas around a saddle point at the origin')
Z=math.sqrt(3)                                          # g = 0 on the lines c2 = ±sqrt 3 c1
far=6
for s in (1,-1):                                        # the region g < 0: the double cone around q2
    a=xy(far,s*far*Z); b=xy(-far,s*far*Z)
    d=f'M{p.X(0):.1f} {p.Y(0):.1f}L{p.X(a[0]):.1f} {p.Y(a[1]):.1f}L{p.X(b[0]):.1f} {p.Y(b[1]):.1f}Z'
    fig.o.append(f'<path d="{d}" fill="{LINE}" fill-opacity="0.09" stroke="none" clip-path="url(#clip-sad)"/>')
ss=grid(-2.5,2.5,120)
for v in (0.5,1,1.5):                                   # vertices at distance v from the origin
    k=3*v*v                                             # g = k > 0: branches around q1
    strokes(fig,p,'sad',[[xy(sg*v*math.cosh(t),math.sqrt(k)*math.sinh(t)) for t in ss] for sg in (1,-1)],MUTED,1.4)
    strokes(fig,p,'sad',[[xy(v/Z*math.sinh(t),sg*v*math.cosh(t)) for t in ss] for sg in (1,-1)],MUTED,1.4)  # g = -v²
for s in (1,-1):
    a=xy(far,s*far*Z)
    strokes(fig,p,'sad',[[(-a[0],-a[1]),a]],INK,1.2,dash='5 4')
x,y=xy(0.8,0.8*Z); p.label(x,y,'g = 0',dx=-2,dy=-7,anchor='end',fill=INK,size=11)
p.label(-1.25,0.45,'g &lt; 0',anchor='middle',fill=LINE,weight=600)
p.label(-0.55,-1.25,'g &gt; 0',anchor='middle',fill=INK,weight=600)
eigen(fig,p,'sad',[((1,0),GOAL,'g','q₁, λ₁ = 6',(4,-6)),((0,1),LINE,'l','q₂, λ₂ = −2',(6,12))])
fig.text(12,294,'level curves g = 0.75, 3, 6.75 and −0.25, −1, −2.25',halo=False)
fig.title('Saddle: g = x² + 4xy + y²')
fig.save(sys.argv[1]+'/saddle.svg')

# --- curvature.svg -------------------------------------------------------------
# For u = (cos θ, sin θ): u^T H_f u = 2 + sin 2θ and u^T H_g u = 2 + 4 sin 2θ.
fig=Figure(440,300,'The curvature of f and of g in the direction of a unit vector u, against the angle of u')
p=Plot(fig,(44,40,424,240),(0,180),(-3,7))
x0,y0,x1,y1=40,40,424,240
fig.o.append(f'<rect x="{p.X(0):.1f}" y="{p.Y(0):.1f}" width="{p.X(180)-p.X(0):.1f}" height="{p.Y(-3)-p.Y(0):.1f}" fill="{LINE}" fill-opacity="0.09"/>')
ts=grid(0,180,360)
p.hline(0,col=RULE,dash=None,width=1)
for t in (90,):
    p.vline(t,-3,7,col=RULE,dash='3 4',width=1)
p.curve([(t,2+math.sin(math.radians(2*t))) for t in ts],MUTED,width=2,dash='6 4')
p.curve([(t,2+4*math.sin(math.radians(2*t))) for t in ts],INK,width=2.4)
p.axis(at=-3,xticks=(0,45,90,135,180),yticks=(-2,0,2,4,6),yaxis=0)
p.dot(45,6,col=GOAL); p.dot(135,-2,col=LINE)
p.dot(45,3,col=GOAL,r=4); p.dot(135,1,col=GOAL,r=4)
p.dot(0,2,col=PAPER,r=4); p.dot(90,2,col=PAPER,r=4); p.dot(180,2,col=PAPER,r=4)
p.label(45,6,'q₁: λ₁ = 6',dx=10,dy=4,fill=GOAL,weight=600)
p.label(135,-2,'q₂: λ₂ = −2',dx=10,dy=4,fill=LINE,weight=600)
p.label(45,3,'3',dx=0,dy=-10,anchor='middle',fill=GOAL)
p.label(135,1,'1',dx=0,dy=-10,anchor='middle',fill=GOAL)
p.label(90,2,'the axes: 2',dx=-8,dy=18,anchor='end')
p.label(160,2+4*math.sin(math.radians(320)),'g',dx=8,dy=-8,fill=INK,weight=600)
p.label(168,2+math.sin(math.radians(336)),'f',dx=0,dy=-10,fill=MUTED,weight=600)
p.label(4,-2.6,'g curves down',fill=LINE,halo=False,size=11)
p.label(90,-3,'angle θ of u from the x axis, in degrees',dy=34,anchor='middle',halo=False)
fig.title('Curvature uᵀHu in the direction u = (cos θ, sin θ)')
fig.save(sys.argv[1]+'/curvature.svg')
print('f: eigenvalues 3, 1   g: eigenvalues 6, -2   g = 0 at θ =',
      [round(math.degrees(math.atan(m))%180,1) for m in (-2+math.sqrt(3),-2-math.sqrt(3))])
