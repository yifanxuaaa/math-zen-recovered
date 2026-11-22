# Figures for the gradient note: f(x, y) = xy at the point P = (2, 1/2) on the
# level curve f = 1, where the gradient is (1/2, 2).
#   level-curves.svg  level curves of f with gradient arrows, and at P the
#                     tangent of the level curve at a right angle to the gradient
#   directions.svg    the unit circle of directions at P: the directional
#                     derivative is the shadow of the gradient on u
#   rate.svg          the directional derivative against the angle to the gradient
import math, sys
from plot import *

f=lambda x,y: x*y
grad=lambda x,y: (y,x)
PX,PY=2.0,0.5
GX,GY=grad(PX,PY); GN=math.hypot(GX,GY)               # |grad f(P)| = sqrt(17)/2
TH=50                                                  # the sample direction u, degrees from grad f
print(f'grad f(P) = ({GX}, {GY})  |grad f(P)| = {GN:.4f}  D_u f at {TH} deg = {GN*math.cos(math.radians(TH)):.4f}')

def markers(fig):
    m=''.join(f'<marker id="a{k}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M2 1L8 5L2 9" fill="none" stroke="{c}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker>' for k,c in (('g',GOAL),('l',LINE),('i',INK)))
    fig.o.append(f'<defs>{m}</defs>')
def arrow(fig,x1,y1,x2,y2,col,k,width=2,opacity=None):
    op=f' opacity="{opacity}"' if opacity else ''
    fig.o.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{col}" stroke-width="{width}" stroke-linecap="round" marker-end="url(#a{k})"{op}/>')
def line(fig,x1,y1,x2,y2,col,width=1.3,dash=None):
    fig.o.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{col}" stroke-width="{width}"'+(f' stroke-dasharray="{dash}"' if dash else '')+'/>')
def corner(fig,x,y,a,b,s=9):
    """a right-angle mark at (x, y) between the screen directions a and b"""
    fig.o.append(f'<path d="M{x+s*a[0]:.1f} {y+s*a[1]:.1f}L{x+s*(a[0]+b[0]):.1f} {y+s*(a[1]+b[1]):.1f}L{x+s*b[0]:.1f} {y+s*b[1]:.1f}" fill="none" stroke="{INK}" stroke-width="1.2"/>')
def unit(v): n=math.hypot(*v); return (v[0]/n,v[1]/n)
SUB_U='<tspan baseline-shift="sub" font-size="9">u</tspan>'

# --- level-curves.svg -------------------------------------------------------
fig=Figure(340,300,'Level curves of f(x, y) = xy with gradient arrows at right angles to them')
markers(fig)
x0,y0,x1,y1=34,34,288,270; XM=3.6; YM=XM*(y1-y0)/(x1-x0)      # equal scales, so right angles stay right
p=Plot(fig,(x0,y0,x1,y1),(0,XM),(0,YM))
for c in (1,2,3,4,5):
    xs=[c/YM*(XM*YM/c)**(i/80) for i in range(81)]                 # from the top edge to the right edge
    p.curve([(x,c/x) for x in xs],INK if c==1 else MUTED,width=2 if c==1 else 1.3)
    p.label(XM,c/XM,f'f = {c}',dx=6,dy=4,fill=INK if c==1 else MUTED)
p.axis(xticks=(1,2,3),yticks=(1,2),yaxis=0)
K=0.3                                                              # data units per unit of gradient
for x,y in ((1,1),(1,2),(2,1.5),(3,4/3)):
    gx,gy=grad(x,y)
    arrow(fig,p.X(x),p.Y(y),p.X(x+K*gx),p.Y(y+K*gy),GOAL,'g',width=1.6,opacity=0.75)
    p.dot(x,y,col=PAPER,r=3)
tx,ty=unit((1,-1/PX**2))                                           # r(t) = (t, 1/t), r'(2) = (1, -1/4)
arrow(fig,p.X(PX),p.Y(PY),p.X(PX+0.75*tx),p.Y(PY+0.75*ty),LINE,'l')
arrow(fig,p.X(PX),p.Y(PY),p.X(PX+K*GX),p.Y(PY+K*GY),GOAL,'g')
gu=unit((GX,-GY)); tu=(tx,-ty)                                     # screen directions (y points down)
corner(fig,p.X(PX),p.Y(PY),gu,tu)
p.dot(PX,PY,col=GOAL,r=5)
p.label(PX+K*GX,PY+K*GY,'∇f',dx=-8,dy=2,anchor='end',fill=GOAL,weight=600)
p.label(PX+0.75*tx,PY+0.75*ty,'r′(t₀)',dx=2,dy=18,anchor='middle',fill=LINE,weight=600)
p.label(PX,PY,'P',dx=-9,dy=14,anchor='end',fill=INK,weight=600)
fig.title('Level curves of f(x, y) = xy')
fig.save(sys.argv[1]+'/level-curves.svg')

# --- directions.svg ---------------------------------------------------------
fig=Figure(340,300,'The unit circle of directions at P, the gradient, and the shadow of the gradient on a direction u')
markers(fig)
cx,cy,R=140,178,52                                                 # R pixels for one unit
G=(GX/GN,-GY/GN)                                                   # screen direction of grad f
T=(G[1],-G[0])                                                     # along the level curve
th=math.atan2(GY,GX)-math.radians(TH); U=(math.cos(th),-math.sin(th))
sh=GN*math.cos(math.radians(TH))                                   # D_u f, the shadow of grad f on u
line(fig,cx-150*T[0],cy-150*T[1],cx+150*T[0],cy+150*T[1],LINE,dash='5 4')
fig.o.append(f'<circle cx="{cx}" cy="{cy}" r="{R}" fill="none" stroke="{MUTED}" stroke-width="1.3"/>')
fig.o.append(f'<line x1="{cx}" y1="{cy}" x2="{cx+R*sh*U[0]:.1f}" y2="{cy+R*sh*U[1]:.1f}" stroke="{GOAL}" stroke-width="7" stroke-opacity="0.28" stroke-linecap="round"/>')
gx,gy=cx+R*GN*G[0],cy+R*GN*G[1]
line(fig,gx,gy,cx+R*sh*U[0],cy+R*sh*U[1],GOAL,width=1.2,dash='3 3')
corner(fig,cx+R*sh*U[0],cy+R*sh*U[1],(-U[0],-U[1]),unit((gx-cx-R*sh*U[0],gy-cy-R*sh*U[1])),s=7)
a0=math.atan2(-G[1],G[0]); a1=math.atan2(-U[1],U[0]); r=24        # the arc for the angle between u and grad f
fig.o.append(f'<path d="M{cx+r*math.cos(a0):.1f} {cy-r*math.sin(a0):.1f}A{r} {r} 0 0 1 {cx+r*math.cos(a1):.1f} {cy-r*math.sin(a1):.1f}" fill="none" stroke="{INK}" stroke-width="1.1"/>')
am=(a0+a1)/2; fig.text(cx+(r+9)*math.cos(am),cy-(r+9)*math.sin(am)+4,'θ',anchor='middle',fill=INK)
arrow(fig,cx,cy,gx,gy,GOAL,'g')
arrow(fig,cx,cy,cx+R*U[0],cy+R*U[1],INK,'i',width=1.8)
fig.o.append(f'<circle cx="{cx+R*G[0]:.1f}" cy="{cy+R*G[1]:.1f}" r="4.5" fill="{GOAL}" stroke="{INK}" stroke-width="1.5"/>')
fig.o.append(f'<circle cx="{cx-R*G[0]:.1f}" cy="{cy-R*G[1]:.1f}" r="4.5" fill="{PAPER}" stroke="{INK}" stroke-width="1.5"/>')
fig.o.append(f'<circle cx="{cx}" cy="{cy}" r="4" fill="{INK}"/>')
fig.text(gx+8,gy+4,'∇f',fill=GOAL,weight=600)
fig.text(cx+R*G[0]-8,cy+R*G[1]+2,'largest',anchor='end',fill=GOAL)
fig.text(cx-R*G[0]+9,cy-R*G[1]+14,'smallest',fill=INK)
fig.text(cx+R*U[0]-2,cy+R*U[1]+18,'u',anchor='middle',fill=INK,weight=600)
fig.text(cx+R*sh*U[0]+10,cy+R*sh*U[1]+10,'∇f · u',fill=GOAL)
fig.text(cx-R-6,cy-R+10,'‖u‖ = 1',anchor='end')
fig.text(cx-150*T[0]+4,cy-150*T[1]+18,f'D{SUB_U}f = 0',fill=LINE)
fig.text(cx-12,cy+10,'P',anchor='end',fill=INK,weight=600)
fig.text(12,288,f'D{SUB_U}f = ∇f · u, the shadow of ∇f on u',halo=False)
fig.title('Directions at P')
fig.save(sys.argv[1]+'/directions.svg')

# --- rate.svg ---------------------------------------------------------------
fig=Figure(340,300,'The directional derivative at P against the angle between the direction and the gradient')
p=Plot(fig,(44,52,322,244),(-180,180),(-3,2.6))
ts=grid(-180,180,360)
p.hline(0,col=RULE,dash=None,width=1)
p.curve([(t,GN*math.cos(math.radians(t))) for t in ts],GOAL,width=2.2)
p.axis(at=-3,xticks=(-180,-90,0,90,180),yticks=(-2,0,2),yaxis=-180,fmt='{:g}')
p.vline(TH,0,GN*math.cos(math.radians(TH)),col=MUTED)
p.dot(TH,GN*math.cos(math.radians(TH)),col=INK,r=3.5)
p.dot(0,GN,col=GOAL); p.dot(90,0,col=LINE,r=4.5); p.dot(-90,0,col=LINE,r=4.5)
p.dot(180,-GN,col=PAPER); p.dot(-180,-GN,col=PAPER)
p.label(0,GN,f'‖∇f‖ ≈ {GN:.2f}',dy=-10,anchor='middle',fill=GOAL,weight=600)
p.label(TH,GN*math.cos(math.radians(TH)),'u',dx=7,dy=-3,fill=INK,weight=600)
p.label(90,0,'along the',dx=8,dy=-24)
p.label(90,0,'level curve',dx=8,dy=-10)
p.label(180,-GN,f'−‖∇f‖',dy=20,anchor='end')
p.label(0,-3,'angle θ between u and ∇f, in degrees',dy=34,anchor='middle',halo=False)
fig.title(f'D{SUB_U}f = ‖∇f‖ cos θ at P')
fig.save(sys.argv[1]+'/rate.svg')
