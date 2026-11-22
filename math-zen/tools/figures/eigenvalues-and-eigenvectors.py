# Figures for the eigenvalues and eigenvectors note.
#   turn.svg    the plain version of turn.js: the symmetric A = [[5/4, 3/4], [3/4, 5/4]]
#               maps the unit circle to an ellipse. A unit vector u at 20 degrees
#               is turned (Au points elsewhere); along the two eigen-directions
#               q1 = (1, 1)/sqrt 2 and q2 = (1, -1)/sqrt 2, Au stays on the line
#               of u and is only stretched, by 2 and by 1/2
#   powers-1.svg, powers-2.svg  (a pair) x = 0.55 v1 + 1.2 v2 and its images Ax, A^2 x, A^3 x for a matrix
#               with eigenvalue 3/2 on v1 (at 15 degrees) and -1/2 on v2 (at 115
#               degrees): in each panel the v1-part grows by half again and the
#               v2-part flips and halves (the author's two sketches, in one vector)
import math, sys
from plot import *

def markers(fig):
    m=''.join(f'<marker id="a{k}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M2 1L8 5L2 9" fill="none" stroke="{c}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker>' for k,c in (('g',GOAL),('l',LINE),('i',INK),('m',MUTED)))
    fig.o.append(f'<defs>{m}</defs>')
def line(fig,x1,y1,x2,y2,col,width=1.3,dash=None,extra=''):
    fig.o.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{col}" stroke-width="{width}" stroke-linecap="round"'+(f' stroke-dasharray="{dash}"' if dash else '')+f'{extra}/>')
def arrow(fig,p,a,b,col,k,width=2.2):
    line(fig,p.X(a[0]),p.Y(a[1]),p.X(b[0]),p.Y(b[1]),col,width=width,extra=f' marker-end="url(#a{k})"')
SUP=lambda n: f'<tspan baseline-shift="super" font-size="9">{n}</tspan>'

# --- turn.svg ----------------------------------------------------------------
# The same frame as turn.js: 340 x 320, centre (170, 176), 56 px per unit.
A=((1.25,0.75),(0.75,1.25))
def mul(v): return (A[0][0]*v[0]+A[0][1]*v[1],A[1][0]*v[0]+A[1][1]*v[1])
R2=math.sqrt(2); Q1=(1/R2,1/R2); Q2=(1/R2,-1/R2)
fig=Figure(340,320,'A unit vector u and its image Au under a symmetric matrix. The circle of all unit vectors is mapped to an ellipse. Along the two dashed eigen-directions Au stays on the line of u; elsewhere it is turned.')
markers(fig)
S=56; L=170/S
p=Plot(fig,(0,176-170,340,176+170),(-L,L),(-L,L))
fig.o.append('<clipPath id="clip-turn"><rect x="0" y="30" width="340" height="266"/></clipPath><g clip-path="url(#clip-turn)">')
line(fig,p.X(-L),p.Y(0),p.X(L),p.Y(0),RULE,width=1); line(fig,p.X(0),p.Y(-L),p.X(0),p.Y(L),RULE,width=1)
for d in (Q1,Q2):
    line(fig,p.X(-4*d[0]),p.Y(-4*d[1]),p.X(4*d[0]),p.Y(4*d[1]),LINE,width=1.1,dash='4 4',extra=' opacity="0.75"')
fig.o.append('</g>')
ts=grid(0,2*math.pi,200)
fig.o.append(f'<path d="{p.path([(math.cos(t),math.sin(t)) for t in ts])}Z" fill="none" stroke="{MUTED}" stroke-width="1.3" stroke-dasharray="5 4"/>')
fig.o.append(f'<path d="{p.path([mul((math.cos(t),math.sin(t))) for t in ts])}Z" fill="{GOAL}" fill-opacity="0.05" stroke="{GOAL}" stroke-width="2"/>')
# the eigenvectors: q and Aq on one line
arrow(fig,p,(0,0),(2*Q1[0],2*Q1[1]),GOAL,'g',width=2.2)
arrow(fig,p,(0,0),(0.5*Q2[0],0.5*Q2[1]),GOAL,'g',width=2.2)
p.dot(Q1[0],Q1[1],col=PAPER,r=3.5); p.dot(Q2[0],Q2[1],col=PAPER,r=3.5)
p.label(2*Q1[0],2*Q1[1],'Aq₁ = 2q₁',dx=-10,dy=-4,anchor='end',fill=GOAL,weight=600)
p.label(Q1[0],Q1[1],'q₁',dx=9,dy=10,fill=INK,weight=600)
p.label(Q2[0],Q2[1],'q₂',dx=9,dy=-4,fill=INK,weight=600)
p.label(1.3*Q2[0],1.3*Q2[1],'Aq₂ = q₂/2',dx=8,dy=16,fill=GOAL,weight=600)
# a unit vector that is not an eigenvector is turned
a=math.radians(160); u=(math.cos(a),math.sin(a)); Au=mul(u)
arrow(fig,p,(0,0),u,INK,'i',width=1.8)
arrow(fig,p,(0,0),Au,GOAL,'g')
p.label(*u,'u',dx=-6,dy=-6,anchor='end',fill=INK,weight=600)
p.label(*Au,'Au',dx=-8,dy=14,anchor='end',fill=GOAL,weight=600)
p.dot(0,0,col=INK,r=2.5)
fig.title('A turns most vectors, but not all')
fig.text(12,314,'dashed circle: unit vectors u;  green: their images Au',halo=False)
fig.save(sys.argv[1]+'/turn.svg')
print('turn: u =',u,' Au =',Au)

# --- powers-1.svg and powers-2.svg ---------------------------------------------
# A pair: x and Ax, then A^2 x and A^3 x. Side by side on a wide page, stacked on a phone.
L1,L2=1.5,-0.5
V1=(math.cos(math.radians(15)),math.sin(math.radians(15)))
V2=(math.cos(math.radians(115)),math.sin(math.radians(115)))
C1,C2=0.55,1.2
names=['x','Ax',f'A{SUP(2)}x',f'A{SUP(3)}x']
XR=(-1.25,2.25); YR=(-1.3,2.2)
ALT=['A vector x drawn as its part along the eigenvector v1, eigenvalue 3/2, plus its part along the eigenvector v2, eigenvalue -1/2; and its image Ax, where the v1 part is half again as long and the v2 part is flipped and halved.',
     'A squared x and A cubed x: the v1 part keeps growing by half again, the v2 part keeps flipping and halving, and almost only the v1 part is left.']
for half in (0,1):
    fig=Figure(360,232,ALT[half])
    markers(fig)
    for col in (0,1):
        k=2*half+col
        bx,by=12+176*col,40
        p=Plot(fig,(bx,by+10,bx+160,by+170),XR,YR)
        fig.o.append(f'<clipPath id="clip-p{k}"><rect x="{bx}" y="{by+10}" width="160" height="160"/></clipPath><g clip-path="url(#clip-p{k})">')
        line(fig,p.X(XR[0]),p.Y(0),p.X(XR[1]),p.Y(0),RULE,width=1); line(fig,p.X(0),p.Y(YR[0]),p.X(0),p.Y(YR[1]),RULE,width=1)
        for d,c in ((V1,GOAL),(V2,LINE)):
            line(fig,p.X(-4*d[0]),p.Y(-4*d[1]),p.X(4*d[0]),p.Y(4*d[1]),c,width=1,dash='3 4',extra=' opacity="0.55"')
        fig.o.append('</g>')
        a,b=C1*L1**k,C2*L2**k
        P1=(a*V1[0],a*V1[1]); X=(P1[0]+b*V2[0],P1[1]+b*V2[1])
        arrow(fig,p,(0,0),P1,GOAL,'g',width=2)
        if abs(b)>0.35: arrow(fig,p,P1,X,LINE,'l',width=2)
        else: line(fig,p.X(P1[0]),p.Y(P1[1]),p.X(X[0]),p.Y(X[1]),LINE,width=2)
        if k==0:
            p.label(2.0*V1[0],2.0*V1[1],'v₁',dx=0,dy=-8,anchor='middle',fill=GOAL,weight=600)
            p.label(-1.05*V2[0],-1.05*V2[1],'v₂',dx=8,dy=4,fill=LINE,weight=600)
        line(fig,p.X(0),p.Y(0),p.X(X[0]),p.Y(X[1]),INK,width=1.2,dash='2 3')
        p.dot(*X,col=INK,r=3.5)
        p.dot(0,0,col=INK,r=2)
        fig.text(bx+4,by+8,names[k],fill=INK,weight=600,halo=False,size=13)
    if half==0: fig.title('Each part follows its own eigenvalue')
    else: fig.title('Two more steps')
    fig.text(12,226,'v₁-part (green) × 3/2,  v₂-part (rust) × (−1/2)' if half==0 else 'each step multiplies the parts again',halo=False,size=11)
    fig.save(sys.argv[1]+f'/powers-{half+1}.svg')
