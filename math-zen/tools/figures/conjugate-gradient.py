# Figures for the conjugate gradient note.
#   paths.svg        f(x) = ½xᵀAx − bᵀx with A = [[5, 2], [2, 2]], b = (7, 4), from
#                    x₀ = (−1, 3): conjugate gradient reaches x* = (1, 1) in two
#                    steps, steepest descent zigzags towards it
#   second-step.svg  the second step of conjugate gradient at x₁: the residual r₁,
#                    at a right angle to d₀, plus β₁d₀ gives d₁, which points at x*
#   error.svg        the energy-norm error against the step, for conjugate
#                    gradient and steepest descent on a system with n = 10
import math, sys
from plot import *

def mv(A,x): return [sum(a*b for a,b in zip(row,x)) for row in A]
def dot(a,b): return sum(x*y for x,y in zip(a,b))
def axpy(a,x,y): return [a*xi+yi for xi,yi in zip(x,y)]          # a x + y

def cg(A,b,x,steps):
    """the iterates and residuals of conjugate gradient"""
    r=axpy(-1,mv(A,x),b); d=r[:]; xs=[x]; rs=[r]; rr=dot(r,r)
    for _ in range(steps):
        if rr==0: break
        Ad=mv(A,d); a=rr/dot(d,Ad)
        x=axpy(a,d,x); r=axpy(-a,Ad,r); rr,old=dot(r,r),rr
        d=axpy(rr/old,d,r); xs.append(x); rs.append(r)
    return xs,rs

def sd(A,b,x,steps):
    """the iterates and residuals of steepest descent with exact line search"""
    r=axpy(-1,mv(A,x),b); xs=[x]; rs=[r]
    for _ in range(steps):
        rr=dot(r,r)
        if rr==0: break
        Ar=mv(A,r); a=rr/dot(r,Ar)
        x=axpy(a,r,x); r=axpy(-a,Ar,r); xs.append(x); rs.append(r)
    return xs,rs

# --- the two-dimensional example ---------------------------------------------
A=[[5.0,2.0],[2.0,2.0]]; XS=[1.0,1.0]; b=mv(A,XS); X0=[-1.0,3.0]
cx,cr=cg(A,b,X0,2); sx,sr=sd(A,b,X0,40)
d0=cr[0]; beta=dot(cr[1],cr[1])/dot(cr[0],cr[0]); d1=axpy(beta,d0,cr[1])
print('b =',b,' CG iterates',[[round(v,6) for v in x] for x in cx],' beta_1 =',beta,' d_1 =',d1)
near=next(i for i,x in enumerate(sx) if math.dist(x,XS)<1e-2)
print(f'steepest descent: within 0.01 of x* after {near} steps')
LAM=(6.0,1.0); VEC=((2/math.sqrt(5),1/math.sqrt(5)),(1/math.sqrt(5),-2/math.sqrt(5)))   # eigenpairs of A
def ellipse(c,n=120):
    """the level set f − f(x*) = c, an ellipse around x*"""
    u,v=math.sqrt(2*c/LAM[0]),math.sqrt(2*c/LAM[1])
    return [(XS[0]+u*math.cos(t)*VEC[0][0]+v*math.sin(t)*VEC[1][0],XS[1]+u*math.cos(t)*VEC[0][1]+v*math.sin(t)*VEC[1][1]) for t in grid(0,2*math.pi,n)]
def gap(x): e=axpy(-1,XS,x); return dot(e,mv(A,e))/2              # f(x) − f(x*)

def markers(fig):
    m=''.join(f'<marker id="a{k}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M2 1L8 5L2 9" fill="none" stroke="{c}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker>' for k,c in (('g',GOAL),('l',LINE),('i',INK)))
    fig.o.append(f'<defs>{m}</defs>')
def arrow(p,a,b,col,k,width=2,dash=None,short=0):
    """an arrow from a to b in data units, stopped short pixels before b"""
    x1,y1,x2,y2=p.X(a[0]),p.Y(a[1]),p.X(b[0]),p.Y(b[1]); L=math.hypot(x2-x1,y2-y1)
    x2,y2=x2-short*(x2-x1)/L,y2-short*(y2-y1)/L
    p.f.o.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{col}" stroke-width="{width}" stroke-linecap="round" marker-end="url(#a{k})"'+(f' stroke-dasharray="{dash}"' if dash else '')+'/>')
def frame(fig,box,xr,yc):
    """a plot with equal scales on both axes, so that right angles stay right"""
    s=(box[2]-box[0])/(xr[1]-xr[0]); half=(box[3]-box[1])/s/2
    return Plot(fig,box,xr,(yc-half,yc+half))
def clip(fig,p,name):
    fig.o.append(f'<clipPath id="{name}"><rect x="{p.x0}" y="{p.y0}" width="{p.x1-p.x0}" height="{p.y1-p.y0}"/></clipPath><g clip-path="url(#{name})">')
def corner(p,at,a,b,s=8):
    """a right-angle mark at the point at, between the data directions a and b"""
    ua=(a[0]/math.hypot(*a),-a[1]/math.hypot(*a)); ub=(b[0]/math.hypot(*b),-b[1]/math.hypot(*b))
    x,y=p.X(at[0]),p.Y(at[1])
    p.f.o.append(f'<path d="M{x+s*ua[0]:.1f} {y+s*ua[1]:.1f}L{x+s*(ua[0]+ub[0]):.1f} {y+s*(ua[1]+ub[1]):.1f}L{x+s*ub[0]:.1f} {y+s*ub[1]:.1f}" fill="none" stroke="{INK}" stroke-width="1.2"/>')
SUB=lambda t: f'<tspan baseline-shift="sub" font-size="9">{t}</tspan>'

# --- paths.svg ----------------------------------------------------------------
fig=Figure(340,300,'Conjugate gradient and steepest descent from the same start on the same elliptical level curves')
markers(fig)
p=frame(fig,(16,40,324,252),(-1.75,2.65),1.75)
clip(fig,p,'paths')
for c in (0.25,1,gap(cx[1]),gap(X0),10):
    p.curve(ellipse(c),RULE,width=1.2)
fig.o.append('</g>')
p.curve(sx[:near+1],LINE,width=1.4)
for x in sx[1:near+1]: p.dot(*x,col=LINE,r=2)
arrow(p,cx[0],cx[1],GOAL,'g',width=2.4,short=5); arrow(p,cx[1],cx[2],GOAL,'g',width=2.4,short=6)
p.dot(*X0,col=PAPER,r=4.5); p.dot(*cx[1],col=GOAL,r=4); p.dot(*XS,col=INK,r=4.5)
p.label(*X0,f'x{SUB(0)}',dx=-8,dy=4,anchor='end',fill=INK,weight=600)
p.label(*cx[1],f'x{SUB(1)}',dx=8,dy=-6,fill=GOAL,weight=600)
p.label(*XS,'x*',dx=9,dy=4,fill=INK,weight=600)
y=p.y1+24
fig.o.append(f'<line x1="22" y1="{y-4}" x2="42" y2="{y-4}" stroke="{GOAL}" stroke-width="2.4"/>')
fig.text(48,y,'conjugate gradient: 2 steps',halo=False)
fig.o.append(f'<line x1="22" y1="{y+14}" x2="42" y2="{y+14}" stroke="{LINE}" stroke-width="1.4"/>')
fig.text(48,y+18,f'steepest descent: {near} steps to come within 0.01',halo=False)
fig.title('Two steps against a zigzag')
fig.save(sys.argv[1]+'/paths.svg')

# --- second-step.svg ------------------------------------------------------------
fig=Figure(340,320,'The second step of conjugate gradient: the residual plus a multiple of the old direction')
markers(fig)
p=frame(fig,(16,40,324,280),(-1.55,2.35),1.8)
x1=cx[1]; r1=cr[1]; tip_r=axpy(1,r1,x1); tip_d=axpy(1,d1,x1)
clip(fig,p,'step')
for c in (0.25,1,gap(x1)):
    p.curve(ellipse(c),RULE,width=1.2)
p.curve([(x1[0]-3*d0[0],x1[1]),(x1[0]+3*d0[0],x1[1])],MUTED,width=1.1,dash='5 4')
fig.o.append('</g>')
arrow(p,(x1[0]-1.2,x1[1]),x1,GOAL,'g',width=2,short=5)
arrow(p,x1,tip_r,INK,'i',width=1.8,short=1)
arrow(p,tip_r,tip_d,GOAL,'g',width=1.6,dash='4 3',short=1)
arrow(p,x1,tip_d,GOAL,'g',width=2.4,short=1)
corner(p,x1,(-1,0),(0,-1))
p.dot(*x1,col=GOAL,r=4); p.dot(*XS,col=INK,r=4.5)
p.label(x1[0]-0.6,x1[1],f'd{SUB(0)}',dy=-9,anchor='middle',fill=GOAL,weight=600)
p.label(x1[0]+0.45,x1[1],f'line of d{SUB(0)}',dy=-8,fill=MUTED)
p.label(*x1,f'x{SUB(1)}',dx=-8,dy=18,anchor='end',fill=GOAL,weight=600)
p.label(*tip_r,f'r{SUB(1)}',dx=-8,dy=4,anchor='end',fill=INK,weight=600)
p.label((tip_r[0]+tip_d[0])/2,tip_r[1],f'β{SUB(1)}d{SUB(0)}',dy=16,anchor='middle',fill=GOAL,weight=600)
p.label(*tip_d,f'd{SUB(1)}',dx=8,dy=4,fill=GOAL,weight=600)
p.label(*XS,'x*',dx=10,dy=4,fill=INK,weight=600)
fig.text(12,308,f'd{SUB(1)} = r{SUB(1)} + β{SUB(1)}d{SUB(0)} points at x*: x{SUB(2)} = x{SUB(1)} + α{SUB(1)}d{SUB(1)} = x*',halo=False)
fig.title('The second step')
fig.save(sys.argv[1]+'/second-step.svg')

# --- error.svg -------------------------------------------------------------------
# A is the second-difference matrix tridiag(−1, 2, −1) with n = 10, b = (1, 2, ..., 10)
# and x₀ = 0. Its eigenvalues are 2 − 2cos(kπ/11), so its condition number is about 48.
N=10; T=[[2.0 if i==j else -1.0 if abs(i-j)==1 else 0.0 for j in range(N)] for i in range(N)]
rhs=[float(i+1) for i in range(N)]; x0=[0.0]*N
def solve(M,y):
    """x with M x = y, by elimination down the tridiagonal M"""
    c=[0.0]*N; z=[0.0]*N; x=[0.0]*N
    for i in range(N):
        m=M[i][i]-(M[i][i-1]*c[i-1] if i else 0.0)
        c[i]=(M[i][i+1] if i<N-1 else 0.0)/m; z[i]=(y[i]-(M[i][i-1]*z[i-1] if i else 0.0))/m
    for i in reversed(range(N)): x[i]=z[i]-(c[i]*x[i+1] if i<N-1 else 0.0)
    return x
xst=solve(T,rhs)
def energy(xs):
    """log10 of the energy-norm error ‖x_i − x*‖_A relative to the start"""
    e=[math.sqrt(max(dot(axpy(-1,xst,x),mv(T,axpy(-1,xst,x))),0.0)) for x in xs]
    return [math.log10(max(v/e[0],1e-300)) for v in e]
cgx,_=cg(T,rhs,x0,N); sdx,_=sd(T,rhs,x0,30)
cgl,sdl=energy(cgx),energy(sdx)
kappa=(2-2*math.cos(10*math.pi/11))/(2-2*math.cos(math.pi/11))
print(f'kappa = {kappa:.1f}  CG log10 error:',[round(v,1) for v in cgl],' SD after 30 steps:',round(10**sdl[-1],3))
FLOOR=-16
fig=Figure(440,300,'The energy-norm error against the step for conjugate gradient and steepest descent on a system with n = 10')
p=Plot(fig,(56,40,424,240),(0,30),(FLOOR,0.6))
for t in (-4,-8,-12): p.hline(t,col=RULE,dash=None,width=1)
SUP=str.maketrans('-0123456789','⁻⁰¹²³⁴⁵⁶⁷⁸⁹')
p.axis(at=FLOOR,xticks=(0,5,10,15,20,25,30),yaxis=0)
for t in (0,-4,-8,-12,-16):
    fig.o.append(f'<line x1="{p.x0-4}" y1="{p.Y(t):.1f}" x2="{p.x0}" y2="{p.Y(t):.1f}" stroke="{MUTED}" stroke-width="1"/>')
    fig.text(p.x0-7,p.Y(t)+4,'1' if t==0 else '10'+str(t).translate(SUP),anchor='end',halo=False)
p.vline(N,FLOOR,0.6,col=MUTED)
p.curve(list(enumerate(sdl)),LINE,width=1.8)
p.curve(list(enumerate(cgl)),GOAL,width=2.2)
for i,v in enumerate(cgl): p.dot(i,v,col=GOAL,r=3)
p.label(N,-6,'n = 10',dx=6)
p.label(N,cgl[N],f'step {N}: rounding error only',dx=8,dy=4,fill=GOAL,weight=600)
p.label(30,sdl[-1],'steepest descent',dy=-10,anchor='end',fill=LINE,weight=600)
p.label(1,cgl[1],'conjugate gradient',dx=4,dy=44,fill=GOAL,weight=600)
p.label(15,FLOOR,'step i',dy=34,anchor='middle',halo=False)
fig.title('‖x<tspan baseline-shift="sub" font-size="9">i</tspan> − x*‖<tspan baseline-shift="sub" font-size="9">A</tspan> / ‖x₀ − x*‖<tspan baseline-shift="sub" font-size="9">A</tspan> for n = 10')
fig.save(sys.argv[1]+'/error.svg')
