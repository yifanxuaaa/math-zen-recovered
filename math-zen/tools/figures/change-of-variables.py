# Figures for the change of variables note.
#   mass.svg    X ~ N(0, 1) and Y = e^X: two intervals of the same width dx carry
#               their probability through g onto intervals [y, y + dy] of
#               different widths, so the density of Y is divided by g'(x).
#   linear.svg  a linear map A turns the unit square into a parallelogram of area |det A|.
#   polar.svg   polar coordinates: equal cells (dr, dθ) become sectors of area r dr dθ.
import math, sys
from plot import *

out=sys.argv[1]
SUB=lambda s: f'p<tspan baseline-shift="sub" font-size="10">{s}</tspan>'
def Phi(x): return 0.5*(1+math.erf(x/math.sqrt(2)))
def arrow_defs(fig):
    fig.o.append('<defs>'+''.join(f'<marker id="a{k}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M2 1L8 5L2 9" fill="none" stroke="{c}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker>' for k,c in (('g',GOAL),('l',LINE),('m',MUTED)))+'</defs>')
def poly(fig,pts,fill,opacity=0.3,stroke=None,width=1.5,dash=None):
    d='M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in pts)+'Z'
    s=f' stroke="{stroke}" stroke-width="{width}" stroke-linejoin="round"'+(f' stroke-dasharray="{dash}"' if dash else '') if stroke else ' stroke="none"'
    fig.o.append(f'<path d="{d}" fill="{fill}" fill-opacity="{opacity}"{s}/>')
def line(fig,a,b,col=MUTED,width=1,dash=None,marker=None):
    fig.o.append(f'<line x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{b[0]:.1f}" y2="{b[1]:.1f}" stroke="{col}" stroke-width="{width}"'+(f' stroke-dasharray="{dash}"' if dash else '')+(f' marker-end="url(#a{marker})"' if marker else '')+'/>')

# ---- mass.svg -------------------------------------------------------------
pX=lambda x: normal(x)
g=math.exp; ginv=math.log
pY=lambda y: pX(ginv(y))/y if y>0 else 0.0
XR=(-2.6,1.6); YR=(0,5.0); DMAX_X=0.45; DMAX_Y=0.72
STRIPS=((-1.0,-0.7,GOAL),(0.6,0.9,LINE))
for a,b,_ in STRIPS:
    print(f'x in [{a}, {b}]  ->  y in [{g(a):.3f}, {g(b):.3f}]  dy/dx {(g(b)-g(a))/(b-a):.2f}  mass {Phi(b)-Phi(a):.4f}')
x0=0.5; print(f'at x = {x0}: y = {g(x0):.4f}, p_X = {pX(x0):.4f}, p_Y = {pY(g(x0)):.4f}')

fig=Figure(440,420,'The density of X, the map y = e^x and the density of Y, with two intervals of equal probability')
L,R,T,B=150,428,48,262          # the graph of g
main=Plot(fig,(L,T,R,B),XR,YR)
bot=Plot(fig,(L,292,R,396),XR,(0,DMAX_X))
side=lambda d: L-d/DMAX_Y*(L-22)   # p_Y is drawn to the left of the graph, density growing leftwards
# bands from p_X up to the curve and across to p_Y
for a,b,col in STRIPS:
    xs=grid(a,b,30)
    up=[(main.X(x),main.Y(g(x))) for x in xs]
    poly(fig,[(main.X(a),bot.Y(0))]+[(main.X(x),bot.Y(0)) for x in xs][1:]+up[::-1],col,opacity=0.07)
    poly(fig,up+[(side(0),main.Y(g(b))),(side(0),main.Y(g(a)))],col,opacity=0.07)
# the graph of g
main.f.o.append(f'<line x1="{L}" y1="{B}" x2="{R}" y2="{B}" stroke="{MUTED}" stroke-width="1"/>')
main.f.o.append(f'<line x1="{L}" y1="{T}" x2="{L}" y2="{B}" stroke="{MUTED}" stroke-width="1"/>')
for t in range(1,6):
    line(fig,(L,main.Y(t)),(L+4,main.Y(t)))
    fig.text(L+7,main.Y(t)+4,str(t),halo=True)
main.curve([(x,g(x)) for x in grid(XR[0],math.log(YR[1]),200)],INK,width=2)
main.label(1.05,g(1.05),'y = g(x) = eˣ',dx=-10,dy=-2,anchor='end',fill=INK,weight=600)
# p_X below
bot.area([(x,pX(x)) for x in grid(*XR,300)],MUTED,opacity=0.06)
bot.curve([(x,pX(x)) for x in grid(*XR,300)],INK,width=1.6)
for a,b,col in STRIPS:
    bot.area([(x,pX(x)) for x in grid(a,b,40)],col,opacity=0.45)
bot.axis(xticks=range(-2,2))
bot.label(XR[1],0,'x',dx=0,dy=16,anchor='end',halo=False)
bot.label(-1.8,0.3,SUB('X'),anchor='middle',fill=INK,weight=600)
for a,b,col in STRIPS:
    bot.label((a+b)/2,pX((a+b)/2),f'{Phi(b)-Phi(a):.3f}',dy=-8,anchor='middle',fill=col,weight=600)
# p_Y to the left
ys=[y/1000 for y in range(1,int(YR[1]*1000)+1,4)]
fig.o.append('<path d="M'+'L'.join(f'{side(pY(y)):.1f} {main.Y(y):.1f}' for y in ys)+f'L{side(0):.1f} {main.Y(YR[1]):.1f}L{side(0):.1f} {main.Y(0):.1f}Z" fill="{MUTED}" fill-opacity="0.06" stroke="none"/>')
fig.o.append('<path d="M'+'L'.join(f'{side(pY(y)):.1f} {main.Y(y):.1f}' for y in ys)+f'" fill="none" stroke="{INK}" stroke-width="1.6" stroke-linejoin="round"/>')
for a,b,col in STRIPS:
    yy=grid(g(a),g(b),40)
    poly(fig,[(side(pY(y)),main.Y(y)) for y in yy]+[(side(0),main.Y(g(b))),(side(0),main.Y(g(a)))],col,opacity=0.45)
fig.text(side(0.3),main.Y(3.2),SUB('Y'),anchor='middle',fill=INK,weight=600)
a,b,col=STRIPS[0]; fig.text(side(pY(g(b)))-2,main.Y(g(b))-8,f'{Phi(b)-Phi(a):.3f}',fill=col,weight=600)
a,b,col=STRIPS[1]; fig.text(side(pY(g(b)))-4,main.Y(g(b))-6,f'{Phi(b)-Phi(a):.3f}',anchor='end',fill=col,weight=600)
fig.text(L-4,T-8,'y',anchor='middle',halo=False)
fig.title('Same mass, different widths')
fig.save(out+'/mass.svg')

# ---- linear.svg -----------------------------------------------------------
A=((1.5,0.5),(0.3,1.0)); det=A[0][0]*A[1][1]-A[0][1]*A[1][0]
print(f'det A = {det:.2f}')
fig=Figure(440,240,'The unit square and its image under a linear map A, a parallelogram of area |det A|')
arrow_defs(fig)
left=Plot(fig,(30,40,190,200),(-0.5,2.3),(-0.5,2.3)); right=Plot(fig,(250,40,410,200),(-0.5,2.3),(-0.5,2.3))
Ap=lambda p: (A[0][0]*p[0]+A[0][1]*p[1],A[1][0]*p[0]+A[1][1]*p[1])
def frame(P,f):
    for k in range(0,3):
        for seg in (((k,-0.4),(k,2.2)),((-0.4,k),(2.2,k))):
            a,b=f(seg[0]),f(seg[1])
            line(fig,(P.X(a[0]),P.Y(a[1])),(P.X(b[0]),P.Y(b[1])),col=RULE)
frame(left,lambda p:p); frame(right,Ap)
sq=[(0,0),(1,0),(1,1),(0,1)]
poly(fig,[(left.X(x),left.Y(y)) for x,y in sq],GOAL,opacity=0.18,stroke=GOAL)
poly(fig,[(right.X(x),right.Y(y)) for x,y in map(Ap,sq)],GOAL,opacity=0.18,stroke=GOAL)
for P,e1,e2 in ((left,(1,0),(0,1)),(right,Ap((1,0)),Ap((0,1)))):
    line(fig,(P.X(0),P.Y(0)),(P.X(e1[0]),P.Y(e1[1])),col=LINE,width=2,marker='l')
    line(fig,(P.X(0),P.Y(0)),(P.X(e2[0]),P.Y(e2[1])),col=LINE,width=2,marker='l')
left.label(1,0,'e₁',dx=4,dy=16,anchor='middle',fill=LINE)
left.label(0,1,'e₂',dx=-10,dy=4,anchor='end',fill=LINE)
left.label(0.5,0.5,'area 1',dy=4,anchor='middle',fill=INK)
a1,a2=Ap((1,0)),Ap((0,1))
right.label(*a1,'Ae₁',dx=6,dy=14,fill=LINE)
right.label(*a2,'Ae₂',dx=-8,dy=-4,anchor='end',fill=LINE)
c=Ap((0.5,0.5)); right.label(*c,f'area {det:.2f}',dy=4,anchor='middle',fill=INK)
fig.text(220,124,'A',anchor='middle',fill=INK,weight=600,halo=False)
line(fig,(204,132),(236,132),col=MUTED,width=1.3,marker='m')
fig.title('A linear map scales every area by |det A|')
fig.text(12,232,f'Ae₁ = (1.5, 0.3),  Ae₂ = (0.5, 1.0),  det A = 1.5 · 1.0 − 0.5 · 0.3 = {det:.2f}',halo=False)
fig.save(out+'/linear.svg')

# ---- polar.svg ------------------------------------------------------------
DR=0.2; DT=math.pi/16; RMAX=2.0; TMAX=math.pi/2
CELLS=((0.4,4*DT,GOAL),(1.4,4*DT,LINE))
fig=Figure(440,250,'A grid of equal cells in r and θ, and its image under polar coordinates, where a cell at radius r has area r dr dθ')
lp=Plot(fig,(34,44,194,204),(0,RMAX),(0,TMAX)); rp=Plot(fig,(250,44,410,204),(0,RMAX),(0,RMAX))
for i in range(int(RMAX/DR)+1):
    line(fig,(lp.X(i*DR),lp.Y(0)),(lp.X(i*DR),lp.Y(TMAX)),col=RULE)
for j in range(9):
    line(fig,(lp.X(0),lp.Y(j*DT)),(lp.X(RMAX),lp.Y(j*DT)),col=RULE)
pol=lambda r,t:(r*math.cos(t),r*math.sin(t))
for i in range(1,int(RMAX/DR)+1):
    r=i*DR; pts=[pol(r,t) for t in grid(0,TMAX,40)]
    fig.o.append('<path d="'+rp.path(pts)+f'" fill="none" stroke="{RULE}" stroke-width="1"/>')
for j in range(9):
    a=pol(RMAX,j*DT); line(fig,(rp.X(0),rp.Y(0)),(rp.X(a[0]),rp.Y(a[1])),col=RULE)
for r,t,col in CELLS:
    poly(fig,[(lp.X(r),lp.Y(t)),(lp.X(r+DR),lp.Y(t)),(lp.X(r+DR),lp.Y(t+DT)),(lp.X(r),lp.Y(t+DT))],col,opacity=0.4,stroke=col)
    pts=[pol(r,s) for s in grid(t,t+DT,12)]+[pol(r+DR,s) for s in grid(t+DT,t,12)]
    poly(fig,[(rp.X(x),rp.Y(y)) for x,y in pts],col,opacity=0.4,stroke=col)
    area=((r+DR)**2-r**2)/2*DT
    print(f'cell r in [{r:.1f}, {r+DR:.1f}]: area {area:.4f} = {area/(DR*DT):.2f} dr dθ')
for P in (lp,rp):
    line(fig,(P.x0,P.y1),(P.x1,P.y1),col=MUTED); line(fig,(P.x0,P.y0),(P.x0,P.y1),col=MUTED)
lp.label(RMAX,0,'r',dy=16,anchor='end',halo=False); lp.label(0,TMAX,'θ',dx=-6,dy=4,anchor='end',halo=False)
rp.label(RMAX,0,'x',dy=16,anchor='end',halo=False); rp.label(0,RMAX,'y',dx=-6,dy=4,anchor='end',halo=False)
for r,t,col in CELLS:
    lp.label(r+DR/2,t+DT,'dr dθ',dy=-6,anchor='middle',fill=col,weight=600)
    m=pol(r+DR+0.08,t+DT/2); rp.label(*m,f'{r+DR/2:.1f} dr dθ',dx=2,dy=4,fill=col,weight=600)
fig.text(222,124,'g',anchor='middle',fill=INK,weight=600,halo=False)
arrow_defs(fig); line(fig,(206,132),(238,132),col=MUTED,width=1.3,marker='m')
fig.title('Polar coordinates: |det J| = r')
fig.text(12,242,'g(r, θ) = (r cos θ, r sin θ)',halo=False)
fig.save(out+'/polar.svg')
