# Figures and numbers for the Activation Functions note. The plain pictures are
# the versions without JavaScript of the three movable ones beside them:
#   curves.svg  sigmoid, tanh and ReLU on one axis, and their slopes under them
#               (curves.js adds a switch and a point that walks along x)
#   depth.svg   the size of the gradient that each layer of a 10-layer network
#               passes down, for each of the three (depth.js: depth slider,
#               switch, Play sends the gradient back layer by layer)
#   hinges.svg  sin(x + 1) on [-pi, pi] followed by a sum of 8 ReLUs, one straight
#               piece each (hinges.js: 1 to 16 units, Play adds them one by one)
# It also prints the tables of the note: the slopes of sigmoid and tanh side by
# side, and the numbers of the comparison matrix.
#
# The network of depth.svg is the one depth.js computes, with the same random
# numbers (mulberry32 and Box-Muller, ported below): 96 units per layer, no
# biases, weights drawn N(0, gain/96) with gain 1 for sigmoid and tanh (Xavier)
# and 2 for ReLU (He), one random input and one random gradient at the output.
import math, sys
from plot import *

BLUE='#3275b4'
sig=lambda x: 1/(1+math.exp(-x))
FUNCS={  # name: (function, slope, colour, weight gain)
    'sigmoid': (sig, lambda x: sig(x)*(1-sig(x)), GOAL, 1),
    'tanh': (math.tanh, lambda x: 1-math.tanh(x)**2, BLUE, 1),
    'ReLU': (lambda x: max(0.0,x), lambda x: 1.0 if x>0 else 0.0, LINE, 2),
}
Phi=lambda x: 0.5*(1+math.erf(x/math.sqrt(2)))
phi=lambda x: math.exp(-x*x/2)/math.sqrt(2*math.pi)
gelu=lambda x: x*Phi(x)
dgelu=lambda x: Phi(x)+x*phi(x)
leaky=lambda x: x if x>0 else 0.01*x
dleaky=lambda x: 1.0 if x>0 else 0.01
fmt=lambda v: f'{v:.2g}' if abs(v)>=0.01 or v==0 else f'{v:.1e}'

# --- Tables ------------------------------------------------------------------
print('Slopes of sigmoid and tanh (the author\'s table, recomputed):')
print('| x | sigmoid′(x) | tanh′(x) |')
for x in (0,1,2,5,10):
    s=FUNCS['sigmoid'][1](x); t=FUNCS['tanh'][1](x)
    print(f'| {"±"+str(x) if x else "0"} | {s:.3g} | {t:.3g} |')
cross=next(x/1000 for x in range(1,10000) if FUNCS['tanh'][1](x/1000)<FUNCS['sigmoid'][1](x/1000))
print(f'tanh′ drops below sigmoid′ at |x| = {cross:.3f}')
print(f'(1/4)^10 = {0.25**10:.3e}')
print()
print('Comparison matrix numbers:')
xs=[i/1000 for i in range(-8000,8001)]
for name,f,df in (('sigmoid',*FUNCS['sigmoid'][:2]),('tanh',*FUNCS['tanh'][:2]),('ReLU',*FUNCS['ReLU'][:2]),('leaky ReLU',leaky,dleaky),('GELU',gelu,dgelu)):
    m=max(xs,key=df)
    print(f'{name:11s} max slope {df(m):.4f} at x = {m:+.3f}; slope at -3, 3: {df(-3):.3g}, {df(3):.3g}; '
          f'min value {min(f(x) for x in xs):.4f}; slope at 0: {df(0) if name!="ReLU" else "0 or 1"}')

# --- curves.svg --------------------------------------------------------------
W,H=340,330
fig=Figure(W,H,'Sigmoid, tanh and ReLU, and their slopes')
top=Plot(fig,(34,34,326,176),(-4.5,4.5),(-1.3,2.3))
bot=Plot(fig,(34,214,326,292),(-4.5,4.5),(-0.08,1.12))
top.axis(xticks=(-4,-2,2,4),yticks=(-1,1,2),yaxis=0,fmt='{:g}')
bot.axis(xticks=(-4,-2,2,4),yticks=(),yaxis=0)
fig.o.append(f'<line x1="{bot.X(0)-4:.1f}" y1="{bot.Y(1):.1f}" x2="{bot.X(0):.1f}" y2="{bot.Y(1):.1f}" stroke="{MUTED}" stroke-width="1"/>')
bot.label(0,1,'1',dx=-7,dy=4,anchor='end',halo=False)
bot.hline(0.25,col=MUTED,dash='3 4',width=1)
bot.label(4.5,0.25,'¼',dy=-5,anchor='end',halo=False)
fig.o.append(f'<clipPath id="curves-top"><rect x="34" y="34" width="292" height="142"/></clipPath><g clip-path="url(#curves-top)">')
g=grid(-4.5,4.5,600)
for name,(f,df,col,_) in FUNCS.items():
    top.curve([(x,f(x)) for x in g],col,width=2.4)
fig.o.append('</g>')
for name,(f,df,col,_) in FUNCS.items():
    if name=='ReLU':        # the slope of ReLU jumps at 0: draw its two pieces
        bot.curve([(-4.5,0),(0,0)],col,width=2.4); bot.curve([(0,1),(4.5,1)],col,width=2.4)
    else: bot.curve([(x,df(x)) for x in g],col,width=2.4)
top.label(3.0,sig(3.0),'σ(x)',dy=-9,anchor='middle',fill=GOAL,weight=600)
top.label(-2.9,-1,'tanh x',dy=17,anchor='middle',fill=BLUE,weight=600)
top.label(1.75,1.75,'ReLU',dx=-8,anchor='end',fill=LINE,weight=600)
bot.label(2.6,1,'ReLU′',dy=-7,anchor='middle',fill=LINE,weight=600)
bot.label(1.25,FUNCS['tanh'][1](1.25),'tanh′',dx=8,dy=-2,fill=BLUE,weight=600)
bot.label(-2.6,FUNCS['sigmoid'][1](-2.6),'σ′',dy=-8,anchor='middle',fill=GOAL,weight=600)
fig.text(34,204,'their slopes',fill=INK,halo=False)
fig.text(12,322,'σ′ is never above ¼; tanh′ peaks at 1; ReLU′ is 0 or 1.',halo=False)
fig.title('Three activations and their slopes')
fig.save(sys.argv[1]+'/curves.svg')

# --- The network of depth.js --------------------------------------------------
def imul(x,y): return (x*y)&0xffffffff
def mulberry32(seed):
    a=seed&0xffffffff
    def r():
        nonlocal a
        a=(a+0x6D2B79F5)&0xffffffff
        t=imul(a^(a>>15),1|a)
        t=((t+imul(t^(t>>7),61|t))^t)&0xffffffff
        return ((t^(t>>14))&0xffffffff)/4294967296
    return r
def normals(seed,n):
    r=mulberry32(seed); out=[]
    while len(out)<n:
        u=1-r(); v=r(); out.append(math.sqrt(-2*math.log(u))*math.cos(2*math.pi*v))
    return out
WIDTH=96; LAYERS=20; WSEED=7; GSEED=99; INPUT=1
WN=normals(WSEED,LAYERS*WIDTH*WIDTH)                  # weight k, row i, column j at (k*W+i)*W+j
def backprop(name,n,inp=INPUT):
    """sizes[k]: the gradient layer k+1 passes down, relative to the one at the output; off[k]: its units with slope 0"""
    f,df,_,gain=FUNCS[name]; s=math.sqrt(gain/WIDTH)
    a=normals(1000+inp,WIDTH); zs=[]
    for k in range(n):
        base=k*WIDTH*WIDTH
        z=[s*sum(WN[base+i*WIDTH+j]*a[j] for j in range(WIDTH)) for i in range(WIDTH)]
        zs.append(z); a=[f(v) for v in z]
    ga=normals(GSEED,WIDTH); n0=math.sqrt(sum(v*v for v in ga))
    sizes=[0.0]*n; off=[0]*n
    for k in range(n-1,-1,-1):
        d=[ga[i]*df(zs[k][i]) for i in range(WIDTH)]
        base=k*WIDTH*WIDTH
        ga=[s*sum(WN[base+i*WIDTH+j]*d[i] for i in range(WIDTH)) for j in range(WIDTH)]
        sizes[k]=math.sqrt(sum(v*v for v in ga))/n0
        off[k]=sum(1 for v in zs[k] if df(v)==0)
    return sizes,off

print()
print('Gradient reaching the input, relative to the output (depth.js network):')
runs={}
for name in FUNCS:
    for n in (10,20):
        sizes,off=backprop(name,n)
        if n==10: runs[name]=(sizes,off)
        print(f'  {name:8s} depth {n:2d}: {sizes[0]:.2e}   units off per layer: {min(off)}..{max(off)} of {WIDTH}')

# --- depth.svg: three small bar charts, depth 10 ------------------------------
N=10; W,H=340,372
fig=Figure(W,H,'The size of the gradient at each layer of a 10-layer network, for sigmoid, tanh and ReLU')
LOG=(-8,0.3)
for r,name in enumerate(FUNCS):
    col=FUNCS[name][2]; sizes,off=runs[name]
    y0=56+r*100; p=Plot(fig,(52,y0,326,y0+66),(0.5,N+0.5),LOG)
    fig.text(52,y0-8,name,fill=col,weight=600,halo=False)
    fig.text(326,y0-8,f'at layer 1: {sizes[0]:.1g}'.replace('e-0','×10⁻').replace('-','−'),anchor='end',fill=INK,halo=False)
    for t,l in ((0,'1'),(-4,'10⁻⁴'),(-8,'10⁻⁸')):
        fig.o.append(f'<line x1="52" y1="{p.Y(t):.1f}" x2="326" y2="{p.Y(t):.1f}" stroke="{RULE}" stroke-width="1"/>')
        fig.text(46,p.Y(t)+4,l,anchor='end',halo=False,size=11)
    for k in range(N):
        v=max(LOG[0],math.log10(sizes[k])); x=p.X(k+1)
        fig.o.append(f'<rect x="{x-9:.1f}" y="{p.Y(v):.1f}" width="18" height="{p.Y(LOG[0])-p.Y(v):.1f}" rx="2" fill="{col}" fill-opacity="0.85"/>')
    if r==2:
        for k in range(N): fig.text(p.X(k+1),y0+82,str(k+1),anchor='middle',halo=False,size=11)
fig.text(52,H-20,'layer 1 (input side)',halo=False)
fig.text(326,H-20,'layer 10 (output) ←',anchor='end',halo=False)
fig.text(12,H-4,'Bar: the gradient that layer passes down (log scale).',halo=False)
fig.title('A gradient travelling back through 10 layers')
fig.save(sys.argv[1]+'/depth.svg')

# --- Hinges: sin(x + 1) followed by a sum of ReLUs (the same fit as hinges.js) -----
# The fit joins points of the curve by straight pieces. Written as units, it is
# f(-pi) + sum of c_i ReLU(x - x_i): c_0 is the slope of the first piece and
# each later c_i the change of slope at the kink x_i. A new unit splits the
# widest piece at its middle (the leftmost of equal ones), so at 2, 4, 8 and 16
# units the pieces are equal. The target is sin(x + 1) rather than sin x: sin x
# is odd, so a kink at 0 (or at any point where the curve crosses its chord)
# gets weight 0 and the first units would change nothing.
A,B=-math.pi,math.pi; NG=2000
XS=[A+(B-A)*i/NG for i in range(NG+1)]
target=lambda x: math.sin(x+1)
def fit(knots):
    ys=[target(x) for x in knots]
    slopes=[(ys[i+1]-ys[i])/(knots[i+1]-knots[i]) for i in range(len(knots)-1)]
    c=[slopes[0]]+[slopes[i]-slopes[i-1] for i in range(1,len(slopes))]
    g=lambda x: ys[0]+sum(ci*max(0.0,x-xi) for ci,xi in zip(c,knots))
    return g,c
def grow(units):
    knots=[A,B]
    while len(knots)-1<units:
        widths=[knots[i+1]-knots[i] for i in range(len(knots)-1)]
        i=next(i for i,w in enumerate(widths) if w>max(widths)-1e-9)
        knots=sorted(knots+[(knots[i]+knots[i+1])/2])
    return knots
print()
print('Hinges: largest error of the fit to sin(x + 1) on [−π, π]:')
for m in range(1,17):
    g,c=fit(grow(m)); print(f'  {m:2d} units: {max(abs(target(x)-g(x)) for x in XS):.4f}   weights {", ".join(f"{v:.2f}" for v in c)}')

M=8; knots=grow(M); g,c=fit(knots)
W,H=340,272
fig=Figure(W,H,f'The curve sin(x + 1) on minus pi to pi, dashed, and a sum of {M} ReLU units that follows it with {M} straight pieces. Under the plot, each unit is drawn as a small hinge at its kink, rising for a positive weight and falling for a negative one.')
p=Plot(fig,(34,34,326,196),(A-0.25,B+0.25),(-1.3,1.3))
p.axis(xticks=(-3,-2,-1,1,2,3),yticks=(-1,1),yaxis=0)
p.curve([(x,target(x)) for x in grid(A,B,400)],INK,width=1.6,dash='5 4')
p.curve([(x,g(x)) for x in knots],GOAL,width=2.6)
for x in knots[:-1]: p.dot(x,g(x),col=PAPER,r=3.5)
base=236; k=14                                       # the units, drawn as small hinges under the plot
fig.text(12,base-22,'the units, c·ReLU(x − kink):',fill=INK,halo=False)
for ci,xi in zip(c,knots):
    x=p.X(xi); col=GOAL if ci>=0 else LINE; d=max(-14,min(14,ci*k))
    fig.o.append(f'<polyline points="{x-8:.1f},{base} {x:.1f},{base} {x+8:.1f},{base-d:.1f}" fill="none" stroke="{col}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>')
fig.text(12,H-6,f'{M} units, {M} straight pieces. Dashed: sin(x + 1).',halo=False)
fig.title(f'sin(x + 1) followed by {M} ReLUs')
fig.save(sys.argv[1]+'/hinges.svg')
