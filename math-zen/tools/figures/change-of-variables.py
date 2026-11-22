# Figures for the change of variables note. The moving versions are
# assets/mass.js and assets/polar.js; these are the plain pictures they replace.
#   mass.svg    X ~ N(0, 1) cut into eight bands of equal mass (1/8 each), and
#               the same bands after y = e^x carried them: squeezed bands rise,
#               stretched bands sink, each keeps its area. Lines join each band
#               edge x to its image g(x).
#   polar.svg   polar coordinates: two equal cells dr x dθ become pieces of ring
#               of area about r dr dθ.
import math, sys
from plot import *

out=sys.argv[1]
SUB=lambda s: f'p<tspan baseline-shift="sub" font-size="10">{s}</tspan>'
def Phi(x): return 0.5*(1+math.erf(x/math.sqrt(2)))
def poly(fig,pts,fill,opacity=0.3,stroke=None,width=1.5):
    d='M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in pts)+'Z'
    s=f' stroke="{stroke}" stroke-width="{width}" stroke-linejoin="round"' if stroke else ' stroke="none"'
    fig.o.append(f'<path d="{d}" fill="{fill}" fill-opacity="{opacity}"{s}/>')
def line(fig,a,b,col=MUTED,width=1,dash=None):
    fig.o.append(f'<line x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{b[0]:.1f}" y2="{b[1]:.1f}" stroke="{col}" stroke-width="{width}"'+(f' stroke-dasharray="{dash}"' if dash else '')+'/>')

# ---- mass.svg -------------------------------------------------------------
# The same layout as mass.js at the end of its run: x from -3 to 5 on both
# lines, density scale 100 px per unit.
Q=[-1.15035,-0.67449,-0.31864,0.0,0.31864,0.67449,1.15035]  # the eighths of N(0, 1)
EDGES=[-4.5]+Q+[4.5]
HI=1                                                          # the band drawn in rust
g=math.exp; dg=math.exp
X0,X1,XR=24,328,(-3.0,5.0)
TOP,BOT,SCALE=118,262,100
X=lambda x: X0+(x-XR[0])/(XR[1]-XR[0])*(X1-X0)
fig=Figure(340,300,'Above, the standard normal density of X cut into eight bands of equal probability. Below, the density of Y = e^X with the same bands carried over: lines join each band edge x to e^x. Bands on the left are squeezed towards 0 and rise; bands on the right are stretched and sink. Each band keeps its probability, 1/8.')
fig.o.append(f'<defs><clipPath id="m-clip"><rect x="{X0}" y="0" width="{X1-X0}" height="300"/></clipPath></defs><g clip-path="url(#m-clip)">')
for k in range(8):
    a,b=EDGES[k],EDGES[k+1]; xs=grid(a,b,120)
    col,op=(LINE,0.4) if k==HI else (GOAL,0.1 if k%2 else 0.22)
    poly(fig,[(X(x),TOP-SCALE*normal(x)) for x in xs]+[(X(b),TOP),(X(a),TOP)],col,opacity=op)
    poly(fig,[(X(g(x)),BOT-SCALE*normal(x)/dg(x)) for x in xs]+[(X(g(b)),BOT),(X(g(a)),BOT)],col,opacity=op)
xs=grid(-4.5,4.5,600)
fig.o.append('<path d="M'+'L'.join(f'{X(x):.1f} {TOP-SCALE*normal(x):.1f}' for x in xs)+f'" fill="none" stroke="{INK}" stroke-width="1.6"/>')
fig.o.append('<path d="M'+'L'.join(f'{X(g(x)):.1f} {BOT-SCALE*normal(x)/dg(x):.1f}' for x in xs if g(x)<6)+f'" fill="none" stroke="{INK}" stroke-width="1.6"/>')
for x in Q: line(fig,(X(x),TOP+6),(X(g(x)),BOT-92),col=RULE,width=1.2)
fig.o.append('</g>')
for y in (TOP,BOT): line(fig,(X0,y),(X1,y))
for t in range(-2,5,2):
    for y in (TOP,BOT): line(fig,(X(t),y),(X(t),y+4))
    fig.text(X(t),BOT+16,str(t).replace('-','−'),anchor='middle',halo=False)
fig.text(X1,TOP+16,'x',anchor='end',halo=False); fig.text(X1,BOT+16,'y',anchor='end',halo=False)
fig.text(X(-2.75),TOP-28,SUB('X'),fill=INK,weight=600)
fig.text(X(1.7),BOT-48,SUB('Y'),fill=INK,weight=600)
a,b=EDGES[HI],EDGES[HI+1]
print(f'band {HI}: x in [{a}, {b}] width {b-a:.3f} -> y in [{g(a):.3f}, {g(b):.3f}] width {g(b)-g(a):.3f}; mass {Phi(b)-Phi(a):.4f}')
fig.text(X(-1.3),TOP-34,'⅛',anchor='middle',fill=LINE,weight=600)
fig.text(X(0.41),BOT-73,'⅛',anchor='middle',fill=LINE,weight=600)
fig.title('Through y = eˣ, each band keeps its ⅛')
fig.save(out+'/mass.svg')

# ---- polar.svg ------------------------------------------------------------
DR=0.2; DT=math.pi/16; RMAX=2.0; TMAX=math.pi/2
CELLS=((0.4,4*DT,GOAL),(1.4,4*DT,LINE))
fig=Figure(340,232,'Left: a grid of equal cells in the r, θ plane, two of them marked, each of area dr dθ. Right: the grid under polar coordinates, a quarter disc of rings and rays. The inner cell becomes a small piece of ring of area 0.5 dr dθ, the outer one a piece three times larger, 1.5 dr dθ.')
rp=Plot(fig,(190,44,328,182),(0,RMAX),(0,RMAX))
lp=Plot(fig,(22,182-126*TMAX/RMAX,148,182),(0,RMAX),(0,TMAX))
for i in range(int(RMAX/DR)+1): line(fig,(lp.X(i*DR),lp.Y(0)),(lp.X(i*DR),lp.Y(TMAX)),col=RULE)
for j in range(9): line(fig,(lp.X(0),lp.Y(j*DT)),(lp.X(RMAX),lp.Y(j*DT)),col=RULE)
pol=lambda r,t:(r*math.cos(t),r*math.sin(t))
for i in range(1,int(RMAX/DR)+1):
    fig.o.append('<path d="'+rp.path([pol(i*DR,t) for t in grid(0,TMAX,40)])+f'" fill="none" stroke="{RULE}" stroke-width="1"/>')
for j in range(9):
    a=pol(RMAX,j*DT); line(fig,(rp.X(0),rp.Y(0)),(rp.X(a[0]),rp.Y(a[1])),col=RULE)
for r,t,col in CELLS:
    poly(fig,[(lp.X(r),lp.Y(t)),(lp.X(r+DR),lp.Y(t)),(lp.X(r+DR),lp.Y(t+DT)),(lp.X(r),lp.Y(t+DT))],col,opacity=0.4,stroke=col)
    pts=[pol(r,s) for s in grid(t,t+DT,12)]+[pol(r+DR,s) for s in grid(t+DT,t,12)]
    poly(fig,[(rp.X(x),rp.Y(y)) for x,y in pts],col,opacity=0.4,stroke=col)
    print(f'cell r in [{r:.1f}, {r+DR:.1f}]: area {((r+DR)**2-r**2)/2*DT/(DR*DT):.2f} dr dθ')
for P in (lp,rp):
    line(fig,(P.x0,P.y1),(P.x1,P.y1)); line(fig,(P.x0,P.y0),(P.x0,P.y1))
lp.label(RMAX,0,'r',dy=16,anchor='end',halo=False); lp.label(0,TMAX,'θ',dx=-5,dy=4,anchor='end',halo=False)
rp.label(RMAX,0,'x',dy=16,anchor='end',halo=False); rp.label(0,RMAX,'y',dx=-5,dy=4,anchor='end',halo=False)
lp.label(0.5,5*DT,'dr dθ',dy=-6,anchor='middle',fill=GOAL,weight=600)
lp.label(1.5,5*DT,'dr dθ',dy=-6,anchor='middle',fill=LINE,weight=600)
m=pol(0.45,5*DT+0.12); rp.label(*m,'0.5 dr dθ',dy=-4,anchor='end',fill=GOAL,weight=600)
m=pol(1.72,4.5*DT); rp.label(*m,'1.5 dr dθ',dx=2,dy=4,fill=LINE,weight=600)
fig.text(169,118,'g',anchor='middle',fill=INK,weight=600,halo=False)
line(fig,(156,126),(182,126),width=1.3)
fig.o.append(f'<path d="M177 122L182 126L177 130" fill="none" stroke="{MUTED}" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>')
fig.title('Polar coordinates: a cell at radius r has area r dr dθ')
fig.text(12,224,'g(r, θ) = (r cos θ, r sin θ)',halo=False)
fig.save(out+'/polar.svg')
