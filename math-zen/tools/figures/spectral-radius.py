# Figures for the spectral radius note: the iterates x_{k+1} = B x_k of three
# matrices, and the norms of the powers B^k.
#   shrink.svg  B = 0.9 x (a rotation by 35 degrees, stretched): complex
#               eigenvalues 0.9 e^{+-35i}, rho = 0.9; the iterates spiral in
#   grow.svg    B with eigenvalues 1.2 and 0.5 on the dashed eigenvector lines,
#               rho = 1.2; the iterates turn onto the line of 1.2 and grow
#   norms.svg   ||B^k||_2 on a log scale for two matrices with eigenvalues 0.8
#               and 0.7: S = diag(0.8, 0.7), symmetric, and N = [[0.8, 3], [0, 0.7]],
#               not symmetric. ||S^k|| = 0.8^k, a line of slope log 0.8; ||N^k||
#               first grows to about 5, then falls along a line of the same slope
import math, sys
from plot import *

def mul(M,v): return (M[0][0]*v[0]+M[0][1]*v[1],M[1][0]*v[0]+M[1][1]*v[1])
def mm(M,P): return tuple(tuple(sum(M[i][k]*P[k][j] for k in range(2)) for j in range(2)) for i in range(2))
def norm2(M):
    """the largest singular value of a 2 x 2 matrix"""
    a,b,c,d=M[0][0],M[0][1],M[1][0],M[1][1]
    s=a*a+b*b+c*c+d*d; det=a*d-b*c
    return math.sqrt((s+math.sqrt(max(0.0,s*s-4*det*det)))/2)
def orbit(B,x,n):
    xs=[x]
    for _ in range(n): x=mul(B,x); xs.append(x)
    return xs

def panel(name,title,L):
    """a square plot of -L <= x, y <= L with faint axes"""
    fig=Figure(340,304,title)
    box=(30,34,276,280)
    p=Plot(fig,box,(-L,L),(-L,L))
    x0,y0,x1,y1=box
    fig.o.append(f'<clipPath id="clip-{name}"><rect x="{x0}" y="{y0}" width="{x1-x0}" height="{y1-y0}"/></clipPath><g clip-path="url(#clip-{name})">')
    for (ax,ay),(bx,by) in (((-L,0),(L,0)),((0,-L),(0,L))):
        fig.o.append(f'<line x1="{p.X(ax):.1f}" y1="{p.Y(ay):.1f}" x2="{p.X(bx):.1f}" y2="{p.Y(by):.1f}" stroke="{RULE}" stroke-width="1"/>')
    return fig,p

def path(fig,p,xs,col):
    fig.o.append(f'<path d="{p.path(xs)}" fill="none" stroke="{col}" stroke-width="1.6" stroke-linejoin="round" opacity="0.85"/>')

# --- shrink.svg ----------------------------------------------------------------
R,T,S=0.9,math.radians(35),1.8                     # B = R * [[cos T, -S sin T], [sin T / S, cos T]]
B1=((R*math.cos(T),-R*S*math.sin(T)),(R*math.sin(T)/S,R*math.cos(T)))
tr=B1[0][0]+B1[1][1]; det=B1[0][0]*B1[1][1]-B1[0][1]*B1[1][0]
print('shrink: B =',B1,' |lambda| =',math.sqrt(det),' angle =',math.degrees(math.acos(tr/2/math.sqrt(det))))
xs=orbit(B1,(2.0,0.0),40)
fig,p=panel('shrink','The iterates of a matrix with complex eigenvalues of modulus 0.9 spiral in to 0',2.4)
path(fig,p,xs,GOAL)
fig.o.append('</g>')
for i,x in enumerate(xs): p.dot(*x,col=PAPER if i==0 else GOAL,r=4.5 if i==0 else (3.5 if i<12 else 2))
p.dot(0,0,col=INK,r=3)
p.label(*xs[0],'x₀',dx=0,dy=22,anchor='middle',fill=INK,weight=600)
p.label(*xs[1],'x₁',dx=8,dy=-6,fill=INK,weight=600)
p.label(*xs[2],'x₂',dx=0,dy=-10,anchor='middle',fill=INK,weight=600)
fig.title('ρ(B) = 0.9 &lt; 1')
fig.text(12,298,'eigenvalues of modulus 0.9 at angles ±35°: turn and shrink',halo=False)
fig.save(sys.argv[1]+'/shrink.svg')

# --- grow.svg ------------------------------------------------------------------
V1=(math.cos(math.radians(25)),math.sin(math.radians(25)))      # eigenvector of 1.2
V2=(math.cos(math.radians(110)),math.sin(math.radians(110)))    # eigenvector of 0.5
L1,L2=1.2,0.5
det=V1[0]*V2[1]-V2[0]*V1[1]
Vinv=((V2[1]/det,-V2[0]/det),(-V1[1]/det,V1[0]/det))
B2=mm(mm(((V1[0],V2[0]),(V1[1],V2[1])),((L1,0),(0,L2))),Vinv)
print('grow: B =',B2)
x0=(V1[0]*0.08+V2[0]*2.1,V1[1]*0.08+V2[1]*2.1)                  # mostly along the eigenvector of 0.5
xs=orbit(B2,x0,22)
fig,p=panel('grow','The iterates of a matrix with eigenvalues 1.2 and 0.5 turn onto the eigenvector of 1.2 and grow along it',2.4)
for v,t in ((V1,'λ = 1.2'),(V2,'λ = 0.5')):
    p.curve([(-4*v[0],-4*v[1]),(4*v[0],4*v[1])],MUTED,width=1,dash='3 4')
path(fig,p,[x for x in xs if max(abs(x[0]),abs(x[1]))<6],LINE)
fig.o.append('</g>')
for i,x in enumerate(xs):
    if max(abs(x[0]),abs(x[1]))<2.4: p.dot(*x,col=PAPER if i==0 else LINE,r=4.5 if i==0 else 3.5)
p.dot(0,0,col=INK,r=3)
p.label(*xs[0],'x₀',dx=8,dy=4,fill=INK,weight=600)
p.label(*xs[1],'x₁',dx=8,dy=4,fill=INK,weight=600)
p.label(0,0,'0',dx=-6,dy=14,anchor='end',fill=INK,weight=600)
p.label(-2.05*V1[0],-2.05*V1[1],'λ = 1.2',dx=0,dy=-10,anchor='middle',fill=MUTED)
p.label(-2.1*V2[0],-2.1*V2[1],'λ = 0.5',dx=8,dy=0,fill=MUTED)
fig.title('ρ(B) = 1.2 &gt; 1')
fig.text(12,298,'the part along λ = 1.2 is multiplied by 1.2 each step',halo=False)
fig.save(sys.argv[1]+'/grow.svg')

# --- norms.svg -----------------------------------------------------------------
Sm=((0.8,0.0),(0.0,0.7)); Nm=((0.8,3.0),(0.0,0.7))
K=40
def powers(M):
    P=((1.0,0.0),(0.0,1.0)); out=[]
    for k in range(K+1): out.append((k,norm2(P))); P=mm(P,M)
    return out
ns=powers(Sm); nn=powers(Nm)
peak=max(nn,key=lambda t:t[1]); assert peak[0]==3
print('N: ||N|| =',nn[1][1],' peak',peak,' ||N^40|| =',nn[K][1],' 0.8^40 =',0.8**K,' ratio',nn[K][1]/0.8**K)
fig=Figure(340,300,'The norm of B to the power k on a log scale, for a symmetric and a non-symmetric matrix with the same eigenvalues 0.8 and 0.7')
p=Plot(fig,(48,40,322,244),(0,K),(-4,1.2))
for e in range(-4,2):
    p.hline(e,col=RULE,dash=None,width=1 if e else 1.2)
    p.label(0,e,f'10{"⁻" if e<0 else ""}{"⁰¹²³⁴"[abs(e)]}',dx=-7,dy=4,anchor='end',halo=False)
p.axis(at=-4,xticks=(0,10,20,30,40))
p.curve([(k,math.log10(v)) for k,v in ns],GOAL,width=2.2)
p.curve([(k,math.log10(v)) for k,v in nn],LINE,width=2.2)
p.curve([(10,math.log10(30*0.8**10)),(K,math.log10(30*0.8**K))],LINE,width=1,dash='4 4')
p.dot(peak[0],math.log10(peak[1]),col=LINE,r=3.5)
p.label(peak[0],math.log10(peak[1]),f'‖N³‖ ≈ {peak[1]:.1f}',dx=8,dy=-6,fill=LINE,weight=600)
p.label(22,math.log10(0.8**22),'‖Sᵏ‖ = 0.8ᵏ',dx=-4,dy=20,anchor='end',fill=GOAL,weight=600)
p.label(30,math.log10(nn[30][1]),'‖Nᵏ‖',dx=4,dy=-14,fill=LINE,weight=600)
p.label(K,-4,'k',dy=30,anchor='end',halo=False)
fig.title('‖Bᵏ‖₂, same eigenvalues 0.8 and 0.7')
fig.text(48,292,'dashed: 30 · 0.8ᵏ, the same slope log 0.8',halo=False)
fig.save(sys.argv[1]+'/norms.svg')
