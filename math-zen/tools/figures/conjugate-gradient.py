# Figures for the conjugate gradient note.
#   race.svg   f(x) = ½xᵀAx − bᵀx with A = [[3, 2], [2, 6]], b = (2, −8), from
#              x₀ = (−2, −2), as in the steepest descent note. Conjugate gradient
#              reaches x* = (2, −2) in two steps; steepest descent zigzags. At x₁
#              the residual r₁ plus the correction β₁d₀ is the new direction d₁,
#              drawn scaled by α₁ so that it ends at x*.
#   error.svg  ‖x_k − x*‖_A / ‖x₀ − x*‖_A against the step k for both methods on a
#              diagonal system with n = 20 eigenvalues spread evenly over [1, 100],
#              b = (1, ..., 1), x₀ = 0. Conjugate gradient drops to rounding
#              error at step n.
# race.js and error.js beside them are the moving versions, with the same views.
import math, sys
from plot import *

def mv(A,x): return [sum(a*b for a,b in zip(row,x)) for row in A]
def dot(a,b): return sum(x*y for x,y in zip(a,b))
def axpy(a,x,y): return [a*xi+yi for xi,yi in zip(x,y)]          # a x + y

def cg(A,b,x,steps):
    """the iterates, residuals, directions, step sizes and corrections of conjugate gradient"""
    r=axpy(-1,mv(A,x),b); d=r[:]; out=dict(x=[x],r=[r],d=[d],a=[],beta=[])
    for _ in range(steps):
        rr=dot(r,r)
        if rr<1e-30: break
        Ad=mv(A,d); a=rr/dot(d,Ad); x=axpy(a,d,x); r=axpy(-a,Ad,r); beta=dot(r,r)/rr; d=axpy(beta,d,r)
        for k,v in (('x',x),('r',r),('d',d),('a',a),('beta',beta)): out[k].append(v)
    return out
def sd(A,b,x,steps):
    """the iterates of steepest descent with exact line search"""
    xs=[x]
    for _ in range(steps):
        r=axpy(-1,mv(A,x),b); rr=dot(r,r)
        if rr<1e-30: break
        x=axpy(rr/dot(r,mv(A,r)),r,x); xs.append(x)
    return xs

# --- race.svg -----------------------------------------------------------------
A=[[3.0,2.0],[2.0,6.0]]; b=[2.0,-8.0]; XS=[2.0,-2.0]; X0=[-2.0,-2.0]
C=cg(A,b,X0,2); S=sd(A,b,X0,9)
x1=C['x'][1]; a1=C['a'][1]; r1=C['r'][1]; d0=C['d'][0]; beta=C['beta'][0]
tipR=axpy(a1,r1,x1); tipD=axpy(a1*beta,d0,tipR)
print('x1 =',[round(v,4) for v in x1],' beta1 =',round(beta,5),' alpha1 =',round(a1,5),' x2 =',[round(v,6) for v in C['x'][2]],' tip =',[round(v,6) for v in tipD])
LAM=(2.0,7.0); V=((-2/math.sqrt(5),1/math.sqrt(5)),(1/math.sqrt(5),2/math.sqrt(5)))
def ellipse(c,n=120):
    """the contour e'Ae = c around x*"""
    return [(XS[0]+math.sqrt(c/LAM[0])*math.cos(t)*V[0][0]+math.sqrt(c/LAM[1])*math.sin(t)*V[1][0],
             XS[1]+math.sqrt(c/LAM[0])*math.cos(t)*V[0][1]+math.sqrt(c/LAM[1])*math.sin(t)*V[1][1]) for t in grid(0,2*math.pi,n)]
energy=lambda x: dot(axpy(-1,XS,x),mv(A,axpy(-1,XS,x)))
SUB=lambda t: f'<tspan baseline-shift="sub" font-size="9">{t}</tspan>'

fig=Figure(340,300,'Conjugate gradient reaches the minimum in two steps; steepest descent zigzags')
K=50; p=Plot(fig,(10,32,330,250),(-160/K,160/K),(-1.5-109/K,-1.5+109/K))
m=''.join(f'<marker id="r{k}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M2 1L8 5L2 9" fill="none" stroke="{c}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker>' for k,c in (('g',GOAL),('l',LINE)))
fig.o.append(f'<defs>{m}<clipPath id="rc"><rect x="10" y="32" width="320" height="218"/></clipPath></defs><g clip-path="url(#rc)">')
for k in (1,2,3,4,5,6): p.curve(ellipse(48*(k/4)**2),RULE,width=1.2)
fig.o.append('</g>')
def arrow(a,q,col,k,width=2,dash=None,stop=0):
    x1_,y1_,x2_,y2_=p.X(a[0]),p.Y(a[1]),p.X(q[0]),p.Y(q[1]); n=math.hypot(x2_-x1_,y2_-y1_); x2_-=stop*(x2_-x1_)/n; y2_-=stop*(y2_-y1_)/n
    fig.o.append(f'<line x1="{x1_:.1f}" y1="{y1_:.1f}" x2="{x2_:.1f}" y2="{y2_:.1f}" stroke="{col}" stroke-width="{width}" stroke-linecap="round" marker-end="url(#r{k})"'+(f' stroke-dasharray="{dash}"' if dash else '')+'/>')
arrow(x1,tipR,LINE,'l',width=1.6,stop=1)
arrow(tipR,tipD,GOAL,'g',width=1.6,dash='4 3',stop=4)
p.curve(S,LINE,width=1.5)
for q in S[2:]: p.dot(*q,col=LINE,r=2.2)
arrow(X0,x1,GOAL,'g',width=2.4,stop=5); arrow(x1,XS,GOAL,'g',width=2.4,stop=6)
p.dot(*X0,col=PAPER,r=4.5); p.dot(*x1,col=PAPER,r=4.5); p.dot(*XS,col=GOAL,r=5)
p.label(*X0,f'x{SUB(0)}',dx=-9,dy=4,anchor='end',fill=INK,weight=600)
p.label(*x1,f'x{SUB(1)}',dx=-2,dy=-11,anchor='middle',fill=INK,weight=600)
p.label(*XS,'x*',dx=10,dy=-6,fill=GOAL,weight=600)
p.label(*tipR,f'α{SUB(1)}r{SUB(1)}',dx=-8,dy=10,anchor='end',fill=LINE,weight=600)
p.label((tipR[0]+tipD[0])/2,(tipR[1]+tipD[1])/2,f'α{SUB(1)}β{SUB(1)}d{SUB(0)}',dx=4,dy=16,fill=GOAL,weight=600)
y=p.y1+24
fig.o.append(f'<line x1="14" y1="{y-4}" x2="34" y2="{y-4}" stroke="{GOAL}" stroke-width="2.4"/>')
fig.text(40,y,'conjugate gradient: x* after 2 steps',halo=False)
fig.o.append(f'<line x1="14" y1="{y+14}" x2="34" y2="{y+14}" stroke="{LINE}" stroke-width="1.5"/>')
fig.text(40,y+18,f'steepest descent: ‖e‖{SUB("A")} = {math.sqrt(energy(S[-1])):.3f} after {len(S)-1} steps',halo=False)
fig.title('The same start, two methods')
fig.save(sys.argv[1]+'/race.svg')
print('SD error after',len(S)-1,'steps:',round(math.sqrt(energy(S[-1])),4))

# --- error.svg ------------------------------------------------------------------
N=20; KAPPA=100.0; FLOOR=-16
lam=[1+(KAPPA-1)*i/(N-1) for i in range(N)]
D=[[lam[i] if i==j else 0.0 for j in range(N)] for i in range(N)]
rhs=[1.0]*N; xst=[1/l for l in lam]; z=[0.0]*N
def errors(xs):
    e=[math.sqrt(max(dot(axpy(-1,xst,x),mv(D,axpy(-1,xst,x))),0.0)) for x in xs]
    return [max(math.log10(max(v/e[0],1e-300)),FLOOR) for v in e]
STEPS=N+5
cgl=errors(cg(D,rhs,z,STEPS)['x']); cgl+= [FLOOR]*(STEPS+1-len(cgl)); sdl=errors(sd(D,rhs,z,STEPS))
print('CG log10 error:',[round(v,1) for v in cgl])
fig=Figure(440,290,'The error against the step for conjugate gradient and steepest descent on a system with n = 20')
p=Plot(fig,(56,40,424,232),(0,STEPS),(FLOOR,0.4))
for t in (-4,-8,-12): p.hline(t,col=RULE,dash=None,width=1)
p.axis(at=FLOOR,xticks=range(0,STEPS+1,5))
fig.o.append(f'<line x1="{p.x0}" y1="{p.y0}" x2="{p.x0}" y2="{p.y1}" stroke="{MUTED}" stroke-width="1"/>')
for t in (0,-4,-8,-12,-16):
    fig.o.append(f'<line x1="{p.x0-4}" y1="{p.Y(t):.1f}" x2="{p.x0}" y2="{p.Y(t):.1f}" stroke="{MUTED}" stroke-width="1"/>')
    fig.text(p.x0-7,p.Y(t)+4,'1' if t==0 else f'10<tspan baseline-shift="super" font-size="9">−{-t}</tspan>',anchor='end',halo=False)
p.vline(N,FLOOR,0.4,col=MUTED)
p.label(N,-5,f'n = {N}',dx=6)
p.curve(list(enumerate(sdl)),LINE,width=1.8)
p.curve(list(enumerate(cgl)),GOAL,width=2.2)
for i,v in enumerate(cgl[:N+1]): p.dot(i,v,col=GOAL,r=2.6)
p.label(STEPS,sdl[-1],'steepest descent',dy=16,anchor='end',fill=LINE,weight=600)
p.label(8,cgl[8],'conjugate gradient',dx=-4,dy=24,anchor='end',fill=GOAL,weight=600)
p.label(STEPS/2,FLOOR,'step k',dy=32,anchor='middle',halo=False)
fig.title('Error in the A-norm, relative to the start, n = 20')
fig.save(sys.argv[1]+'/error.svg')
