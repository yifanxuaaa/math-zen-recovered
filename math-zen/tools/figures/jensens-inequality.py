# Figures for the Jensen's inequality note.
#   convex.svg   phi(x) = x^2 and X = 0, 1, 4 with probabilities 1/4, 1/2, 1/4:
#                the points of the graph, their centre E[(X, phi(X))] above the
#                graph, and the supporting line at the mean, below every point
#   concave.svg  log x and X = 1, 4 with probability 1/2 each: the log of the
#                average above the average of the logs, and the tangent above
import math, sys
from plot import *

def seg(p,xa,ya,xb,yb,col=MUTED,width=1.3,dash=None):
    p.f.o.append(f'<line x1="{p.X(xa):.1f}" y1="{p.Y(ya):.1f}" x2="{p.X(xb):.1f}" y2="{p.Y(yb):.1f}" stroke="{col}" stroke-width="{width}"'+(f' stroke-dasharray="{dash}"' if dash else '')+'/>')
def ring(p,x,y,col=INK,r=5):
    p.f.o.append(f'<circle cx="{p.X(x):.1f}" cy="{p.Y(y):.1f}" r="{r}" fill="{PAPER}" stroke="{col}" stroke-width="2"/>')

# --- convex.svg -------------------------------------------------------------
phi=lambda x: x*x
xs_=(0,1,4); ws=(0.25,0.5,0.25); wl=('¼','½','¼')
mu=sum(w*x for w,x in zip(ws,xs_)); Ephi=sum(w*phi(x) for w,x in zip(ws,xs_))
b=2*mu; line=lambda x: phi(mu)+b*(x-mu)
gaps=[phi(x)-line(x) for x in xs_]
print(f'convex: mu = {mu}  phi(mu) = {phi(mu)}  E phi(X) = {Ephi}  gaps = {gaps}  mean gap = {sum(w*g for w,g in zip(ws,gaps))}')

fig=Figure(340,300,'The convex function x squared, the three points of X on its graph, their centre above the graph, and the supporting line at the mean below it')
p=Plot(fig,(34,34,318,272),(-0.6,4.6),(-3,17))
p.f.o.append('<path d="'+p.path([(x,phi(x)) for x in xs_])+'Z" fill="'+GOAL+'" fill-opacity="0.08" stroke="'+GOAL+'" stroke-opacity="0.35" stroke-width="1"/>')
p.curve([(x,phi(x)) for x in grid(-0.6,4.1,200)],GOAL)
lo=(-3-phi(mu))/b+mu
p.curve([(lo,-3),(4.6,line(4.6))],LINE,width=1.6,dash='6 4')
for x in xs_: seg(p,x,line(x),x,phi(x),col=LINE,width=1.2)
p.axis(xticks=(0,1,2,3,4),yaxis=None)
p.vline(mu,0,Ephi)
for x,w in zip(xs_,wl): p.dot(x,phi(x),r=5)
p.label(0,phi(0),'¼',dx=-9,dy=-6,anchor='end',fill=GOAL,weight=600)
p.label(1,phi(1),'½',dx=-6,dy=-9,anchor='end',fill=GOAL,weight=600)
p.label(4,phi(4),'¼',dx=-10,dy=4,anchor='end',fill=GOAL,weight=600)
p.dot(mu,phi(mu),col=GOAL,r=4)
ring(p,mu,Ephi)
p.label(mu,Ephi,'E[φ(X)] = 4.5',dx=-9,dy=-8,anchor='end',fill=INK,weight=600)
p.label(mu,phi(mu),'φ(E[X]) = 2.25',dx=10,dy=14,fill=GOAL,weight=600)
p.label(mu,0,'E[X]',dy=30,anchor='middle',fill=INK)
p.label(2.7,line(2.7),'supporting line',dx=8,dy=14,fill=LINE)
fig.title('φ(x) = x², X = 0, 1, 4')
fig.save(sys.argv[1]+'/convex.svg')

# --- concave.svg ------------------------------------------------------------
xa,xb=1.0,4.0; m=(xa+xb)/2
avg_log=(math.log(xa)+math.log(xb))/2; log_avg=math.log(m)
tan=lambda x: log_avg+(x-m)/m
print(f'concave: log E[X] = {log_avg:.4f}  E[log X] = {avg_log:.4f}  geometric mean = {math.exp(avg_log):.4f}')

fig=Figure(340,300,'The concave function log x, the chord between x = 1 and x = 4, the average of the logs on the chord below the log of the average on the curve, and the tangent at the mean above the curve')
p=Plot(fig,(34,34,318,272),(0,5.2),(-1.2,2.1))
p.curve([(x,math.log(x)) for x in grid(0.3,5.2,200)],GOAL)
p.curve([(0.3,tan(0.3)),(5.2,tan(5.2))],LINE,width=1.6,dash='6 4')
seg(p,xa,0,xb,math.log(xb),col=INK,width=1.4)
p.axis(xticks=(1,2,3,4,5),yticks=(-1,1,2),yaxis=0)
p.vline(m,0,log_avg)
p.dot(xa,0,r=5); p.dot(xb,math.log(xb),r=5)
p.label(xa,0,'½',dx=-9,dy=-5,anchor='end',fill=GOAL,weight=600)
p.label(xb,math.log(xb),'½',dx=4,dy=18,fill=GOAL,weight=600)
p.dot(m,log_avg,col=GOAL,r=4)
ring(p,m,avg_log)
p.label(m,log_avg,f'log E[X] = {log_avg:.2f}',dx=-10,dy=-12,anchor='end',fill=GOAL,weight=600)
p.label(m,avg_log,f'E[log X] = {avg_log:.2f}',dx=10,dy=16,fill=INK,weight=600)
p.label(m,0,'E[X]',dy=30,anchor='middle',fill=INK)
p.label(5.2,tan(5.2),'tangent',dx=-4,dy=-8,anchor='end',fill=LINE)
fig.title('ψ(x) = log x, X = 1, 4')
fig.save(sys.argv[1]+'/concave.svg')
