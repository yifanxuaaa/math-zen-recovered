# Figures for the spectral radius note: the plain versions of spiral.js.
#   spiral.svg   the iterates x_{k+1} = B x_k, k = 0..30, of the "turning" matrix
#                B = rho * S R(35 deg) S^-1 with S = diag(1.8, 1) and rho = 0.9:
#                complex eigenvalues 0.9 e^{+-35i}; from x0 = (2, 0) they spiral in
#   lengths.svg  |x_k| on a log scale for the same run and for the "skewed" matrix
#                B = V diag(rho, rho/2) V^-1, eigenvectors (1, 0) and
#                (cos 8 deg, sin 8 deg), rho = 0.9, from x0 = (0, 0.6): its length
#                first grows to more than four times the start, then falls; both end
#                parallel to the dashed line |x0| rho^k
# spiral.js computes the same runs; keep the two in step.
import math, sys
from plot import *

K=30; RHO=0.9
def mul(M,v): return (M[0][0]*v[0]+M[0][1]*v[1],M[1][0]*v[0]+M[1][1]*v[1])
def orbit(B,x,n):
    xs=[x]
    for _ in range(n): x=mul(B,x); xs.append(x)
    return xs
def turning(rho,t=math.radians(35),s=1.8):
    return ((rho*math.cos(t),-rho*s*math.sin(t)),(rho*math.sin(t)/s,rho*math.cos(t)))
W=math.radians(8)
def skewed(rho):
    # V diag(rho, rho/2) V^-1 with V = [[1, cos W], [0, sin W]]
    a,b=rho,rho/2; c,s=math.cos(W),math.sin(W)
    return ((a,(b-a)*c/s),(0.0,b))
X_TURN=(2.0,0.0); X_SKEW=(0.0,0.6)

# --- spiral.svg: the frame of the left view of spiral.js, 340 x 300 --------------
CX,CY,S=170,166,52
fig=Figure(340,300,'The iterates x, Bx, B²x, … of a matrix with complex eigenvalues of size 0.9. Each step turns the point by about 35 degrees and shrinks it, so the points spiral in to 0.')
L=170/S
p=Plot(fig,(CX-170,CY-170,CX+170,CY+170),(-L,L),(-L,L))
fig.o.append('<clipPath id="clip-spiral"><rect x="0" y="30" width="340" height="270"/></clipPath><g clip-path="url(#clip-spiral)">')
fig.o.append(f'<line x1="0" y1="{CY}" x2="340" y2="{CY}" stroke="{RULE}" stroke-width="1"/><line x1="{CX}" y1="30" x2="{CX}" y2="300" stroke="{RULE}" stroke-width="1"/>')
xs=orbit(turning(RHO),X_TURN,K)
fig.o.append(f'<path d="{p.path(xs)}" fill="none" stroke="{GOAL}" stroke-width="1.4" stroke-linejoin="round" opacity="0.6"/>')
fig.o.append('</g>')
for i,x in enumerate(xs): p.dot(*x,col=PAPER if i==0 else GOAL,r=4.5 if i==0 else (3.5 if i<12 else 2.2))
p.dot(0,0,col=INK,r=2.5)
p.label(*xs[0],'x',dx=0,dy=20,anchor='middle',fill=INK,weight=600)
p.label(*xs[1],'Bx',dx=8,dy=-6,fill=INK,weight=600)
p.label(*xs[2],'B²x',dx=0,dy=-10,anchor='middle',fill=INK,weight=600)
fig.title('Turning: ρ(B) = 0.9')
fig.save(sys.argv[1]+'/spiral.svg')
print('turning: |x_k| =',[round(math.hypot(*x),3) for x in xs[:8]])

# --- lengths.svg: the frame of the right view of spiral.js -------------------------
fig=Figure(340,300,'The length of x_k on a log scale for k from 0 to 30, for two matrices with spectral radius 0.9. The turning matrix shrinks with a small wobble along the dashed line 0.9 to the k. The skewed matrix first grows to more than four times its start, then falls along a line parallel to the dashed one.')
p=Plot(fig,(46,40,326,252),(0,K),(-3,2))
for e in range(-3,3):
    p.hline(e,col=RULE,dash=None,width=1)
    p.label(0,e,['0.001','0.01','0.1','1','10','100'][e+3],dx=-6,dy=4,anchor='end',halo=False,size=11)
p.axis(at=-3,xticks=(0,10,20,30))
p.label(K,-3,'step k',dy=30,anchor='end',halo=False)
lt=[math.log10(math.hypot(*x)) for x in xs]
ls=[math.log10(math.hypot(*x)) for x in orbit(skewed(RHO),X_SKEW,K)]
p.curve([(0,math.log10(2)),(K,math.log10(2*RHO**K))],MUTED,width=1.2,dash='4 4')
p.curve([(0,math.log10(X_SKEW[1])),(K,math.log10(X_SKEW[1]*RHO**K))],MUTED,width=1.2,dash='4 4')
p.curve(list(enumerate(lt)),GOAL,width=2)
p.curve(list(enumerate(ls)),LINE,width=2)
peak=max(range(K+1),key=lambda k:ls[k])
p.dot(peak,ls[peak],col=LINE,r=3.5)
p.label(peak,ls[peak],'skewed',dx=8,dy=-8,fill=LINE,weight=600)
p.label(12,lt[12],'turning',dx=0,dy=22,anchor='middle',fill=GOAL,weight=600)
p.label(30,math.log10(X_SKEW[1]*RHO**30),'0.9ᵏ',dx=-4,dy=16,anchor='end',fill=MUTED)
fig.title('Length of xₖ, ρ = 0.9 for both')
fig.text(46,292,'dashed: the start shrunk by ρ = 0.9 per step',halo=False,size=11)
fig.save(sys.argv[1]+'/lengths.svg')
print('skewed: |x_k| =',[round(10**v,3) for v in ls[:8]],' peak at',peak)
