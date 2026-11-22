# Figures for the Jacobi iteration note. The example is the author's:
# A = [[3, 2], [2, 6]], b = (2, -8), so x* = (2, -2), split as A = D + E with
# D = diag(3, 6). Then B = -D^-1 E = [[0, -2/3], [-1/3, 0]], z = D^-1 b = (2/3, -4/3),
# rho(B) = sqrt(2)/3 and ||B||_inf = 2/3. The start x_0 = (-2, -2) is the one of
# the steepest descent note.
#   iterates.svg  the iterates in the plane, with the two lines of Ax = b; the
#                 first step is built from both lines
#   error.svg     the error ||e_k|| against k on a log scale, with the lines
#                 rho(B)^k ||e_0|| and the bound ||B||_inf^k ||e_0||_inf
import math, sys
from plot import *

A=((3.0,2.0),(2.0,6.0)); B=(2.0,-8.0); XS=(2.0,-2.0); X0=(-2.0,-2.0)
RHO=math.sqrt(2)/3; Q=2/3

def step(x):
    """one Jacobi step: each coordinate solves its own row with the other coordinate kept"""
    return ((B[0]-A[0][1]*x[1])/A[0][0],(B[1]-A[1][0]*x[0])/A[1][1])
def err(x): return (x[0]-XS[0],x[1]-XS[1])
xs=[X0]
for _ in range(14): xs.append(step(xs[-1]))
for k in range(7):
    e=err(xs[k]); print(f'x_{k} = ({xs[k][0]:.4f}, {xs[k][1]:.4f})  e_{k} = ({e[0]:.4f}, {e[1]:.4f})  |e| = {math.hypot(*e):.5f}')
print(f'rho(B) = {RHO:.4f}  ||B||_inf = {Q:.4f}')

def markers(fig):
    m=''.join(f'<marker id="a{k}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M2 1L8 5L2 9" fill="none" stroke="{c}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker>' for k,c in (('g',GOAL),('m',MUTED)))
    fig.o.append(f'<defs>{m}</defs>')
def arrow(fig,p,a,b,col,k,width=1.8,shorten=7):
    x1,y1,x2,y2=p.X(a[0]),p.Y(a[1]),p.X(b[0]),p.Y(b[1])
    d=math.hypot(x2-x1,y2-y1); s=max(d-shorten,0)/d
    fig.o.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x1+s*(x2-x1):.1f}" y2="{y1+s*(y2-y1):.1f}" stroke="{col}" stroke-width="{width}" stroke-linecap="round" marker-end="url(#a{k})"/>')

# --- iterates.svg -------------------------------------------------------------
XR=(-3.0,4.0); BOX=(12,34,328,250)                    # 316 x 216 pixels, equal scales
YR=(-3.55,-3.55+(BOX[3]-BOX[1])*(XR[1]-XR[0])/(BOX[2]-BOX[0]))
fig=Figure(340,300,'The Jacobi iterates of the example in the plane, converging to the solution where the lines of the two equations cross')
markers(fig)
p=Plot(fig,BOX,XR,YR)
fig.o.append(f'<clipPath id="c"><rect x="{BOX[0]}" y="{BOX[1]}" width="{BOX[2]-BOX[0]}" height="{BOX[3]-BOX[1]}"/></clipPath><g clip-path="url(#c)">')
fig.o.append(f'<rect x="{BOX[0]}" y="{BOX[1]}" width="{BOX[2]-BOX[0]}" height="{BOX[3]-BOX[1]}" fill="none" stroke="{RULE}" stroke-width="1"/>')
row1=lambda v: (B[0]-A[0][1]*v)/A[0][0]               # the first coordinate on row 1 at height v
row2=lambda u: (B[1]-A[1][0]*u)/A[1][1]               # the second coordinate on row 2 at abscissa u
p.curve([(row1(v),v) for v in (YR[0]-1,YR[1]+1)],LINE,width=1.6)
p.curve([(u,row2(u)) for u in (XR[0]-1,XR[1]+1)],LINE,width=1.6)
x0,x1=xs[0],xs[1]
p.curve([x0,(row1(x0[1]),x0[1])],MUTED,width=1.2,dash='4 4')     # along the first axis to row 1
p.curve([x0,(x0[0],row2(x0[0]))],MUTED,width=1.2,dash='4 4')     # along the second axis to row 2
p.curve([(x0[0],x1[1]),x1],RULE,width=1.2,dash='2 3')
p.curve([(x1[0],x0[1]),x1],RULE,width=1.2,dash='2 3')
for k in range(8): arrow(fig,p,xs[k],xs[k+1],GOAL,'g',width=1.8 if k<3 else 1.3,shorten=7 if k<3 else 4)
fig.o.append('</g>')
for k in range(1,9): p.dot(*xs[k],col=GOAL,r=4 if k<4 else 2.5)
p.dot(*X0,col=PAPER); p.dot(*XS,col=INK,r=3.5)
p.label(*X0,'x₀',dx=-8,dy=18,anchor='end',fill=INK,weight=600)
p.label(*xs[1],'x₁',dx=8,dy=-6,fill=GOAL,weight=600)
p.label(*xs[2],'x₂',dx=-8,dy=18,anchor='end',fill=GOAL,weight=600)
p.label(*xs[3],'x₃',dx=10,dy=4,fill=GOAL,weight=600)
p.label(*XS,'x*',dx=10,dy=18,fill=INK,weight=600)
p.label(row1(0.2),0.2,'row 1: 3u + 2v = 2',dx=8,dy=4,fill=LINE,weight=600)
p.label(-2.9,row2(-2.9),'row 2: 2u + 6v = −8',dx=2,dy=-10,fill=LINE,weight=600)
fig.title('Jacobi iterates from x₀ = (−2, −2)')
fig.text(12,272,'x₁ takes u from row 1 at the height of x₀,',halo=False)
fig.text(12,290,'and v from row 2 above x₀',halo=False)
fig.save(sys.argv[1]+'/iterates.svg')

# --- error.svg ----------------------------------------------------------------
K=12; FLOOR=-4.2; TOP=1.0
e=[math.hypot(*err(x)) for x in xs[:K+1]]
fig=Figure(340,300,'The error of the Jacobi iterates against the step on a log scale, with the line of slope rho(B) and the bound from diagonal dominance')
p=Plot(fig,(52,40,322,240),(0,K),(FLOOR,TOP))
for t in (-4,-3,-2,-1,0): p.hline(t,col=RULE,dash=None,width=1)
SUP=str.maketrans('-0123456789','⁻⁰¹²³⁴⁵⁶⁷⁸⁹')
p.axis(at=FLOOR,xticks=(0,2,4,6,8,10,12),yaxis=0)
for t in (1,0,-1,-2,-3,-4):
    fig.o.append(f'<line x1="{p.x0-4}" y1="{p.Y(t):.1f}" x2="{p.x0}" y2="{p.Y(t):.1f}" stroke="{MUTED}" stroke-width="1"/>')
    fig.text(p.x0-7,p.Y(t)+4,{1:'10',0:'1'}.get(t,'10'+str(t).translate(SUP)),anchor='end',halo=False)
L=lambda r: [(k,math.log10(e[0]*r**k)) for k in (0,K)]
p.curve(L(Q),LINE,width=1.4,dash='5 4')
p.curve(L(RHO),GOAL,width=1.4,dash='5 4')
p.curve([(k,math.log10(v)) for k,v in enumerate(e)],INK,width=1.4)
for k,v in enumerate(e): p.dot(k,math.log10(v),col=GOAL if k%2==0 else PAPER,r=3.5)
p.label(K,math.log10(e[0]*Q**K),'bound (2/3)ᵏ · 4',dx=-2,dy=-10,anchor='end',fill=LINE,weight=600)
p.label(0.4,-2.6,'ρ(B)ᵏ · 4, with ρ(B) = √2/3',fill=GOAL,weight=600)
p.label(0.4,-2.6,'filled dots: even k',dy=18,halo=False)
p.label(K/2,FLOOR,'step k',dy=34,anchor='middle',halo=False)
fig.title('‖e<tspan baseline-shift="sub" font-size="9">k</tspan>‖ for the example, log scale')
fig.save(sys.argv[1]+'/error.svg')
