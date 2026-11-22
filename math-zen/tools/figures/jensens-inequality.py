# Figures for the Jensen's inequality note: the plain pictures that the moving
# version, assets/convex.js, replaces. Same layout and default points as there.
#   convex.svg   phi(x) = x^2 and X = -1.5, 0.5, 2 with probabilities 1/2, 1/4, 1/4:
#                the points of the graph, sized by weight, their centre of mass
#                above the curve, and the tangent at the mean below every point
#   concave.svg  log x and X = 0.5, 1.5, 4 with probabilities 1/4, 1/4, 1/2:
#                the centre of mass below the curve, the tangent above it
import math, sys
from plot import *

def seg(p,xa,ya,xb,yb,col=MUTED,width=1.3,dash=None):
    p.f.o.append(f'<line x1="{p.X(xa):.1f}" y1="{p.Y(ya):.1f}" x2="{p.X(xb):.1f}" y2="{p.Y(yb):.1f}" stroke="{col}" stroke-width="{width}"'+(f' stroke-dasharray="{dash}"' if dash else '')+'/>')
def ring(p,x,y,r=6):
    p.f.o.append(f'<circle cx="{p.X(x):.1f}" cy="{p.Y(y):.1f}" r="{r}" fill="{PAPER}" stroke="{INK}" stroke-width="2"/>')

BOX=(34,40,322,236)
def draw(name,phi,dphi,xr,yr,xs,ws,wl,ticks,yaxis,title,alt,concave):
    mu=sum(w*x for w,x in zip(ws,xs)); Ephi=sum(w*phi(x) for w,x in zip(ws,xs))
    tan=lambda x: phi(mu)+dphi(mu)*(x-mu)
    print(f'{name}: E[X] = {mu:.4f}  phi(E[X]) = {phi(mu):.4f}  E[phi(X)] = {Ephi:.4f}  gap = {Ephi-phi(mu):.4f}')
    fig=Figure(340,280,alt)
    fig.o.append(f'<defs><clipPath id="{name}-clip"><rect x="{BOX[0]}" y="{BOX[1]}" width="{BOX[2]-BOX[0]}" height="{BOX[3]-BOX[1]}"/></clipPath></defs>')
    p=Plot(fig,BOX,xr,yr)
    base=0 if concave else yr[0]+0.15
    p.axis(at=base,xticks=ticks,yaxis=None)
    if yaxis is not None: seg(p,yaxis,yr[0],yaxis,yr[1],width=1)
    fig.o.append(f'<g clip-path="url(#{name}-clip)">')
    fig.o.append('<path d="'+p.path([(x,phi(x)) for x in xs])+f'Z" fill="{GOAL}" fill-opacity="0.08" stroke="{GOAL}" stroke-opacity="0.35" stroke-width="1"/>')
    lo=xr[0]+0.02 if not concave else 0.08
    p.curve([(x,phi(x)) for x in grid(lo,xr[1],240)],GOAL)
    p.curve([(xr[0],tan(xr[0])),(xr[1],tan(xr[1]))],LINE,width=1.6,dash='6 4')
    fig.o.append('</g>')
    p.vline(mu,base,phi(mu))
    seg(p,mu,phi(mu),mu,Ephi,col=INK,width=1.6)
    for x,w,l in zip(xs,ws,wl):
        p.dot(x,phi(x),r=3+10*math.sqrt(w))
        p.label(x,phi(x),l,dx=0,dy=(26 if concave else -16),anchor='middle',fill=GOAL,weight=600)
    p.dot(mu,phi(mu),col=GOAL,r=3.5)
    ring(p,mu,Ephi)
    up,down=('E[φ(X)]','φ(E[X])') if not concave else ('log E[X]','E[log X]')
    hi,lo_=(Ephi,phi(mu)) if not concave else (phi(mu),Ephi)
    if concave:
        p.label(mu,hi,f'{up} = {hi:.2f}',dx=-12,dy=-6,anchor='end',fill=INK,weight=600)
        p.label(mu,lo_,f'{down} = {lo_:.2f}',dx=12,dy=14,fill=INK,weight=600)
    else:
        p.label(mu,hi,f'{up} = {hi:.2f}',dx=12,dy=4,fill=INK,weight=600)
        p.label(mu,lo_,f'{down} = {lo_:.2f}',dx=-10,dy=-8,anchor='end',fill=INK,weight=600)
    p.label(mu,base,'E[X]',dy=30,anchor='middle',fill=INK)
    fig.title(title)
    fig.save(sys.argv[1]+f'/{name}.svg')

draw('convex',lambda x:x*x,lambda x:2*x,(-2.3,2.3),(-1.0,4.6),(-1.5,0.5,2),(0.5,0.25,0.25),('½','¼','¼'),(-2,-1,0,1,2),None,
     'φ(x) = x²: the centre of mass is above',
     'The convex curve x squared with three points on it, at x = -1.5, 0.5 and 2, weighted 1/2, 1/4 and 1/4. Their centre of mass, a ring at E[X] = -0.13 and height E[φ(X)] = 2.19, lies above the curve point φ(E[X]) = 0.02. The dashed tangent at the mean runs below the curve and below every point.',False)
draw('concave',math.log,lambda x:1/x,(0,4.8),(-1.6,1.9),(0.5,1.5,4),(0.25,0.25,0.5),('¼','¼','½'),(1,2,3,4),0,
     'ψ(x) = log x: the centre of mass is below',
     'The concave curve log x with three points on it, at x = 0.5, 1.5 and 4, weighted 1/4, 1/4 and 1/2. Their centre of mass, a ring at E[X] = 2.5 and height E[log X] = 0.62, lies below the curve point log E[X] = 0.92. The dashed tangent at the mean runs above the curve.',True)
