# Figures for the eigenvalues and eigenvectors note.
#   shrink.svg   an eigenvector v with eigenvalue -1/2: v, Av, A²v, A³v flip and
#                shrink towards 0 (the author's first sketch, redrawn)
#   grow.svg     an eigenvector v with eigenvalue 3/2: v, Av, A²v, A³v grow
#                (the author's second sketch, redrawn)
#   mixed.svg    A = [[5/4, -3/4], [0, 1/2]], eigenvectors v1 = (1, 0) with
#                eigenvalue 5/4 and v2 = (1, 1) with eigenvalue 1/2; the iterates
#                x_k = A^k x_0 of x_0 = 0.15 v1 + 2 v2 first fall towards 0, then
#                turn and leave along v1
#   ellipse.svg  the symmetric A = [[5/4, 3/4], [3/4, 5/4]], eigenvalues 2 and 1/2
#                on q1 = (1, 1)/sqrt 2 and q2 = (1, -1)/sqrt 2: the unit circle and
#                its image, an ellipse with axes 2 q1 and q2 / 2; for u = (1, 0),
#                Au = (5/4, 3/4) and its shadow u^T A u = 5/4 on u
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

# --- shrink.svg and grow.svg -------------------------------------------------
# Four small panels in a row; in panel k the arrow is A^k v = lam^k v.
def powers(name,lam,v,title,note,lengths):
    fig=Figure(560,176,title)
    markers(fig)
    R=1.3                                               # each panel shows -R <= x, y <= R
    names=['v','Av',f'A{SUP(2)}v',f'A{SUP(3)}v']
    for k in range(4):
        x0=8+138*k
        p=Plot(fig,(x0,30,x0+124,154),(-R,R),(-R,R))
        line(fig,p.X(-R),p.Y(0),p.X(R),p.Y(0),RULE,width=1)
        line(fig,p.X(0),p.Y(-R),p.X(0),p.Y(R),RULE,width=1)
        line(fig,p.X(-R*v[0]/max(abs(v[0]),abs(v[1]))),p.Y(-R*v[1]/max(abs(v[0]),abs(v[1]))),
             p.X(R*v[0]/max(abs(v[0]),abs(v[1]))),p.Y(R*v[1]/max(abs(v[0]),abs(v[1]))),GOAL,width=1,dash='3 4',extra=' opacity="0.6"')
        s=lam**k; w=(s*v[0],s*v[1])
        arrow(fig,p,(0,0),w,INK,'i')
        p.dot(0,0,col=INK,r=2.5)
        n=math.hypot(*w)
        side=1 if w[0]>=0 else -1                       # put the name beside the tip, away from the line
        p.label(w[0],w[1],names[k],dx=8*side if side>0 else -8,dy=16 if w[1]<0 else -6,anchor='start' if side>0 else 'end',fill=INK,weight=600)
        p.label(0,-R,'length '+lengths[k],dy=16,anchor='middle',halo=False,size=11)
    fig.title(note)
    fig.save(sys.argv[1]+f'/{name}.svg')

powers('shrink',-0.5,(1.0,1.0),'An eigenvector v with eigenvalue −1/2 and its images Av, A²v, A³v, which flip and shrink',
       'λ = −1/2: each step flips v and halves it',['|v|','|v|/2','|v|/4','|v|/8'])
powers('grow',1.5,(-0.22,0.36),'An eigenvector v with eigenvalue 3/2 and its images Av, A²v, A³v, which grow',
       'λ = 3/2: each step stretches v by half again',['|v|','1.5 |v|','2.25 |v|','3.375 |v|'])

# --- mixed.svg ---------------------------------------------------------------
L1,L2=1.25,0.5
V1,V2=(1.0,0.0),(1.0,1.0)
C1,C2=0.15,2.0
def pt(k): a,b=C1*L1**k,C2*L2**k; return (a*V1[0]+b*V2[0],a*V1[1]+b*V2[1])
K=12
fig=Figure(360,364,'The iterates x_k = A^k x_0 of a matrix with eigenvalues 5/4 and 1/2: they fall towards the origin, then turn and leave along the eigenvector of 5/4')
markers(fig)
XR=(-0.45,2.55); YR=(-0.55,2.45)                       # equal scales: 3 units on both
p=Plot(fig,(30,34,330,334),XR,YR)
x0,y0,x1,y1=30,34,330,334
fig.o.append(f'<clipPath id="clip-mix"><rect x="{x0}" y="{y0}" width="{x1-x0}" height="{y1-y0}"/></clipPath>')
for d,col,k,text,(dx,dy) in ((V1,GOAL,'g','v₁, λ₁ = 5/4',(-4,-10)),(V2,LINE,'l','v₂, λ₂ = 1/2',(-8,-4))):
    line(fig,p.X(-3*d[0]),p.Y(-3*d[1]),p.X(3*d[0]),p.Y(3*d[1]),col,width=1,dash='4 4',extra=f' opacity="0.7" clip-path="url(#clip-mix)"')
    arrow(fig,p,(0,0),(0.6*d[0],0.6*d[1]),col,k)
    tip=(2.5,0) if d==V1 else (1.45,1.45)
    p.label(tip[0],tip[1],text,dx=dx,dy=dy,anchor='end',fill=col,weight=600)
pts=[pt(k) for k in range(K+1)]
fig.o.append(f'<path d="{p.path(pts)}" fill="none" stroke="{MUTED}" stroke-width="1.2" stroke-dasharray="2 4"/>')
for k,(x,y) in enumerate(pts):
    p.dot(x,y,col=INK if k in (0,K) else PAPER,r=4 if k in (0,K) else 3.5)
p.dot(0,0,col=INK,r=2.5); p.label(0,0,'0',dx=-6,dy=14,anchor='end')
for k,(dx,dy,anc) in {0:(10,4,'start'),1:(10,4,'start'),2:(10,2,'start'),3:(10,-2,'start'),K:(0,18,'middle')}.items():
    sub=f'<tspan baseline-shift="sub" font-size="9">{k}</tspan>'
    p.label(*pts[k],f'x{sub}',dx=dx,dy=dy,anchor=anc,fill=INK,weight=600)
p.label(0.55,0.04,'x₄ … x₁₁',dy=22,anchor='middle',size=11)
fig.text(12,356,'x₀ = 0.15 v₁ + 2 v₂,   xₖ = 0.15 (5/4)ᵏ v₁ + 2 (1/2)ᵏ v₂',halo=False)
fig.title('Two eigenvalues: the larger in size wins')
fig.save(sys.argv[1]+'/mixed.svg')

# --- ellipse.svg -------------------------------------------------------------
A=((1.25,0.75),(0.75,1.25))
def mul(v): return (A[0][0]*v[0]+A[0][1]*v[1],A[1][0]*v[0]+A[1][1]*v[1])
R2=math.sqrt(2); Q1=(1/R2,1/R2); Q2=(1/R2,-1/R2)
L=2.3
fig=Figure(360,352,'The unit circle and its image under a symmetric matrix, an ellipse whose axes lie along the two orthogonal eigenvectors')
markers(fig)
box=(30,34,330,334)
p=Plot(fig,box,(-L,L),(-L,L))
x0,y0,x1,y1=box
fig.o.append(f'<clipPath id="clip-ell"><rect x="{x0}" y="{y0}" width="{x1-x0}" height="{y1-y0}"/></clipPath>')
line(fig,p.X(-L),p.Y(0),p.X(L),p.Y(0),RULE,width=1); line(fig,p.X(0),p.Y(-L),p.X(0),p.Y(L),RULE,width=1)
for d in (Q1,Q2):
    line(fig,p.X(-4*d[0]),p.Y(-4*d[1]),p.X(4*d[0]),p.Y(4*d[1]),GOAL,width=1,dash='4 4',extra=' opacity="0.6" clip-path="url(#clip-ell)"')
ts=grid(0,2*math.pi,200)
fig.o.append(f'<path d="{p.path([(math.cos(t),math.sin(t)) for t in ts])}Z" fill="none" stroke="{MUTED}" stroke-width="1.4" stroke-dasharray="5 4"/>')
fig.o.append(f'<path d="{p.path([mul((math.cos(t),math.sin(t))) for t in ts])}Z" fill="{GOAL}" fill-opacity="0.06" stroke="{INK}" stroke-width="1.8"/>')
# the eigenvectors and their images: they stay on their lines
arrow(fig,p,(0,0),(2*Q1[0],2*Q1[1]),GOAL,'g',width=2.4)
arrow(fig,p,(0,0),(0.5*Q2[0],0.5*Q2[1]),GOAL,'g',width=2.4)
p.label(2*Q1[0],2*Q1[1],'Aq₁ = 2q₁',dx=-8,dy=-8,anchor='end',fill=GOAL,weight=600)
p.label(0.5*Q2[0],0.5*Q2[1],'Aq₂ = q₂/2',dx=-10,dy=14,anchor='end',fill=GOAL,weight=600)
p.dot(Q1[0],Q1[1],col=GOAL,r=3.5); p.label(Q1[0],Q1[1],'q₁',dx=-8,dy=-6,anchor='end',fill=GOAL,weight=600)
p.dot(Q2[0],Q2[1],col=GOAL,r=3.5); p.label(Q2[0],Q2[1],'q₂',dx=8,dy=14,fill=GOAL,weight=600)
# a unit vector that is not an eigenvector is turned
u=(1.0,0.0); Au=mul(u); s=Au[0]*u[0]+Au[1]*u[1]
line(fig,p.X(Au[0]),p.Y(Au[1]),p.X(s*u[0]),p.Y(s*u[1]),MUTED,width=1.1,dash='3 3')
fig.o.append(f'<line x1="{p.X(0):.1f}" y1="{p.Y(0)+0.5:.1f}" x2="{p.X(s):.1f}" y2="{p.Y(0)+0.5:.1f}" stroke="{LINE}" stroke-width="5" stroke-opacity="0.35" stroke-linecap="round"/>')
arrow(fig,p,(0,0),Au,INK,'i')
arrow(fig,p,(0,0),u,MUTED,'m',width=1.8)
p.label(0.8,0,'u',dy=-7,anchor='middle',fill=MUTED,weight=600)
p.label(Au[0],Au[1],'Au',dx=8,dy=-2,fill=INK,weight=600)
p.label(s,0,'uᵀAu = 5/4',dx=-2,dy=18,anchor='start',fill=LINE,weight=600)
p.dot(0,0,col=INK,r=2.5)
fig.text(12,346,'dashed: unit vectors u;  solid: their images Au',halo=False)
fig.title('Symmetric A: the circle becomes an ellipse')
fig.save(sys.argv[1]+'/ellipse.svg')
print('mixed: |x_k| =',[round(math.hypot(*pt(k)),3) for k in range(K+1)])
print('ellipse: Au =',Au,' u^T A u =',s)
