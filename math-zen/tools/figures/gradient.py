# Figures for the gradient note: a hill f(x, y) = 3 - x²/2 - y², seen as a
# map of its contours, and the point P = (1, 1/√2) on the contour f = 2, where
# the gradient is (-1, -√2) and its length is √3.
#   level-curves.svg  the contour map with gradient arrows: each points uphill
#                     and crosses its contour at a right angle
#   turn.svg          the still version of turn.js, the map near P: a unit
#                     direction u at 50° from the gradient, and the shadow of
#                     the gradient on u, which is the slope along u
#   turn-rate.svg     its second half: the slope along u against the angle θ,
#                     the curve ‖∇f‖ cos θ
# turn.js draws the same two views with the same numbers; keep them in step.
import math, sys
from plot import *

f=lambda x,y: 3-x*x/2-y*y
grad=lambda x,y: (-x,-2*y)
PX,PY=1.0,math.sqrt(0.5)
GX,GY=grad(PX,PY); GN=math.hypot(GX,GY)               # |grad f(P)| = sqrt 3
TH=50                                                  # the direction u of the still picture, degrees from grad f
print(f'grad f(P) = ({GX:.3f}, {GY:.3f})  |grad f(P)| = {GN:.4f}  slope at {TH} deg = {GN*math.cos(math.radians(TH)):.4f}')

def markers(fig):
    m=''.join(f'<marker id="a{k}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M2 1L8 5L2 9" fill="none" stroke="{c}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker>' for k,c in (('g',GOAL),('l',LINE),('i',INK)))
    fig.o.append(f'<defs>{m}</defs>')
def arrow(fig,x1,y1,x2,y2,col,k,width=2):
    fig.o.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{col}" stroke-width="{width}" stroke-linecap="round" marker-end="url(#a{k})"/>')
def line(fig,x1,y1,x2,y2,col,width=1.3,dash=None,opacity=None):
    fig.o.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{col}" stroke-width="{width}"'+(f' stroke-dasharray="{dash}"' if dash else '')+(f' stroke-opacity="{opacity}"' if opacity else '')+'/>')
def corner(fig,x,y,a,b,s=8):
    """a right-angle mark at (x, y) between the screen directions a and b"""
    fig.o.append(f'<path d="M{x+s*a[0]:.1f} {y+s*a[1]:.1f}L{x+s*(a[0]+b[0]):.1f} {y+s*(a[1]+b[1]):.1f}L{x+s*b[0]:.1f} {y+s*b[1]:.1f}" fill="none" stroke="{INK}" stroke-width="1.1"/>')
def ellipse(fig,cx,cy,k,scale,col,width,clip=None):
    """the contour x²/2 + y² = k, that is f = 3 - k, around the top at (cx, cy)"""
    c=f' clip-path="url(#{clip})"' if clip else ''
    fig.o.append(f'<ellipse cx="{cx:.1f}" cy="{cy:.1f}" rx="{scale*math.sqrt(2*k):.1f}" ry="{scale*math.sqrt(k):.1f}" fill="none" stroke="{col}" stroke-width="{width}"{c}/>')

# --- level-curves.svg: the whole hill -----------------------------------------
fig=Figure(340,280,'A contour map of a hill with gradient arrows, each crossing its contour at a right angle')
markers(fig)
S=58; cx,cy=170,150                                      # pixels per unit, and where the top is
X=lambda x: cx+S*x; Y=lambda y: cy-S*y
for k in (0.5,1.5,2,2.5,3):
    ellipse(fig,cx,cy,k,S,MUTED,1)
ellipse(fig,cx,cy,1,S,INK,1.8)                         # the contour through P, f = 2
K=0.2                                                    # data units per unit of gradient
# on the contour through P (beside P itself) and on an outer one, at staggered angles
on=lambda k,a: (math.sqrt(2*k)*math.cos(math.radians(a)),math.sqrt(k)*math.sin(math.radians(a)))
pts=[on(1,a) for a in (135,225,315)]+[on(2.5,a) for a in (0,90,180,240,300)]
for x,y in pts:
    gx,gy=grad(x,y)
    arrow(fig,X(x),Y(y),X(x+K*gx),Y(y+K*gy),GOAL,'g',width=1.6)
    fig.o.append(f'<circle cx="{X(x):.1f}" cy="{Y(y):.1f}" r="2.4" fill="{GOAL}"/>')
tx,ty=-GY/GN,GX/GN                                       # along the contour at P, the direction (√2, -1)/√3
line(fig,X(PX-0.7*tx),Y(PY-0.7*ty),X(PX+0.7*tx),Y(PY+0.7*ty),LINE,width=1.6,dash='5 4')
arrow(fig,X(PX),Y(PY),X(PX+K*GX),Y(PY+K*GY),GOAL,'g',width=2.2)
corner(fig,X(PX),Y(PY),(GX/GN,-GY/GN),(tx,-ty))
fig.o.append(f'<circle cx="{X(PX):.1f}" cy="{Y(PY):.1f}" r="4.5" fill="{GOAL}" stroke="{INK}" stroke-width="1.5"/>')
fig.text(X(PX)+9,Y(PY)-6,'P',fill=INK,weight=600)
fig.text(X(PX+K*GX)-4,Y(PY+K*GY)+16,'∇f',anchor='end',fill=GOAL,weight=600)
fig.o.append(f'<path d="M{cx-5} {cy+4}L{cx} {cy-5}L{cx+5} {cy+4}Z" fill="{INK}"/>')
fig.text(cx,cy+18,'top',anchor='middle',fill=INK)
fig.text(X(0),Y(-0.86)+4,'f = 2',anchor='middle',fill=INK)
fig.text(12,272,'Green arrows: ∇f. Dashed: the contour’s tangent at P.',halo=False)
fig.title('A hill seen from above')
fig.save(sys.argv[1]+'/level-curves.svg')

# --- turn.svg: the map near P, with u at TH degrees from the gradient ---------
# The same numbers as turn.js: 100 pixels per unit, P drawn at (205, 150), the
# unit circle of directions 46 pixels across its radius.
fig=Figure(340,300,'Near P: the gradient, a unit direction u at 50 degrees from it, and the shadow of the gradient on u')
markers(fig)
S=100; PXs,PYs=205,150; R=46
X=lambda x: PXs+S*(x-PX); Y=lambda y: PYs-S*(y-PY)
fig.o.append('<clipPath id="map"><rect x="0" y="30" width="340" height="270"/></clipPath>')
for k in (0.5,1.5,2,2.5,3,3.5,4):
    ellipse(fig,X(0),Y(0),k,S,RULE,1.2,clip='map')
ellipse(fig,X(0),Y(0),1,S,INK,1.6,clip='map')
g=(GX/GN,-GY/GN)                                          # screen direction of grad f
t=(-g[1],g[0])                                            # along the contour
ga=math.atan2(GY,GX); ua=ga+math.radians(TH)              # math angles of grad f and u
u=(math.cos(ua),-math.sin(ua))
sh=GN*math.cos(math.radians(TH))
line(fig,PXs-140*t[0],PYs-140*t[1],PXs+140*t[0],PYs+140*t[1],LINE,width=1.5,dash='5 4')
fig.o.append(f'<circle cx="{PXs}" cy="{PYs}" r="{R}" fill="none" stroke="{MUTED}" stroke-width="1" stroke-dasharray="2 3"/>')
line(fig,PXs-130*u[0],PYs-130*u[1],PXs+130*u[0],PYs+130*u[1],MUTED,width=1,dash='1 3')
fig.o.append(f'<line x1="{PXs}" y1="{PYs}" x2="{PXs+R*sh*u[0]:.1f}" y2="{PYs+R*sh*u[1]:.1f}" stroke="{GOAL}" stroke-width="10" stroke-opacity="0.35" stroke-linecap="round"/>')
gx,gy=PXs+R*GN*g[0],PYs+R*GN*g[1]
line(fig,gx,gy,PXs+R*sh*u[0],PYs+R*sh*u[1],GOAL,width=1.2,dash='3 3')
r=20; a0=-ga; a1=-ua                                      # the arc for θ, in screen angles
fig.o.append(f'<path d="M{PXs+r*math.cos(a0):.1f} {PYs+r*math.sin(a0):.1f}A{r} {r} 0 0 0 {PXs+r*math.cos(a1):.1f} {PYs+r*math.sin(a1):.1f}" fill="none" stroke="{INK}" stroke-width="1.1"/>')
am=(a0+a1)/2; fig.text(PXs+(r+10)*math.cos(am),PYs+(r+10)*math.sin(am)+4,'θ',anchor='middle',fill=INK)
arrow(fig,PXs,PYs,gx,gy,GOAL,'g',width=2.2)
arrow(fig,PXs,PYs,PXs+R*u[0],PYs+R*u[1],INK,'i',width=2)
fig.o.append(f'<circle cx="{PXs}" cy="{PYs}" r="5" fill="{PAPER}" stroke="{INK}" stroke-width="1.5"/>')
fig.text(gx-6,gy+16,'∇f',anchor='end',fill=GOAL,weight=600,size=13)
fig.text(PXs+(R+12)*u[0],PYs+(R+12)*u[1]+4,'u',anchor='middle',fill=INK,weight=600,size=13)
fig.text(PXs+10,PYs-10,'P',fill=INK,weight=600)
fig.o.append(f'<path d="M{X(0)-5:.1f} {Y(0)+4:.1f}L{X(0):.1f} {Y(0)-5:.1f}L{X(0)+5:.1f} {Y(0)+4:.1f}Z" fill="{INK}"/>')
fig.text(X(0),Y(0)+18,'top',anchor='middle',fill=INK)
fig.text(PXs+118*t[0],PYs+118*t[1]-8,'tangent',anchor='middle',fill=LINE)
fig.title('Near P: directions u')
fig.save(sys.argv[1]+'/turn.svg')

# --- turn-rate.svg: the slope along u against θ --------------------------------
fig=Figure(340,300,'The slope along u against the angle θ between u and the gradient: the curve ‖∇f‖ cos θ')
p=Plot(fig,(46,52,322,244),(-180,180),(-2.1,2.1))
ts=grid(-180,180,360)
p.axis(at=0,xticks=(),yaxis=-180)
for t in (-180,-90,0,90,180):
    fig.o.append(f'<line x1="{p.X(t):.1f}" y1="{p.y1}" x2="{p.X(t):.1f}" y2="{p.y1+4}" stroke="{MUTED}" stroke-width="1"/>')
    fig.text(p.X(t),p.y1+17,f'{t}°'.replace('-','−'),anchor='middle',halo=False)
fig.o.append(f'<line x1="{p.x0}" y1="{p.y1}" x2="{p.x1}" y2="{p.y1}" stroke="{MUTED}" stroke-width="1"/>')
for v in (-GN,0,GN):
    fig.o.append(f'<line x1="{p.X(-180)-4:.1f}" y1="{p.Y(v):.1f}" x2="{p.X(-180):.1f}" y2="{p.Y(v):.1f}" stroke="{MUTED}" stroke-width="1"/>')
    fig.text(p.X(-180)-7,p.Y(v)+4,(f'{v:.2f}' if v else '0').replace('-','−'),anchor='end',halo=False)
p.curve([(t,GN*math.cos(math.radians(t))) for t in ts],GOAL,width=2.4)
p.vline(TH,0,GN*math.cos(math.radians(TH)),col=MUTED)
p.dot(TH,GN*math.cos(math.radians(TH)),col=PAPER,r=5)
p.label(TH,GN*math.cos(math.radians(TH)),'u',dx=8,dy=-4,fill=INK,weight=600)
p.label(0,GN,f'‖∇f‖ = {GN:.2f}',dy=-10,anchor='middle',fill=GOAL,weight=600)
p.label(90,0,'along the',dx=6,dy=-24,fill=LINE,weight=600)
p.label(90,0,'contour',dx=6,dy=-9,fill=LINE,weight=600)
p.dot(90,0,col=LINE,r=3.5); p.dot(-90,0,col=LINE,r=3.5)
fig.text(184,286,'angle θ between u and ∇f',anchor='middle',halo=False)
fig.title('Slope along u = ‖∇f‖ cos θ')
fig.save(sys.argv[1]+'/turn-rate.svg')
