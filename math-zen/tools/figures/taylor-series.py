# Figures for the Taylor series note: ln x with its Taylor polynomials of
# orders 1, 2 and 3 at a = 1, and the level sets of a function of two variables
# next to those of its second-order expansion at a stationary point.
import math, sys
from plot import *

# --- One variable: f(x) = ln x at a = 1, where f^(k)(1) = (-1)^(k+1) (k-1)! ---
def taylor(n): return lambda x: sum((-1)**(k+1)*(x-1)**k/k for k in range(1,n+1))

fig=Figure(440,300,'The function ln x and its Taylor polynomials of orders 1, 2 and 3 at a = 1')
box=(40,34,424,262); p=Plot(fig,box,(0,3),(-2.4,1.6))
x0,y0,x1,y1=box
fig.o.append(f'<rect x="{p.X(2):.1f}" y="{y0}" width="{x1-p.X(2):.1f}" height="{y1-y0}" fill="{RULE}" fill-opacity="0.35"/>')
p.axis(xticks=(1,2,3),yticks=(-2,-1,1),yaxis=0)
fig.o.append(f'<clipPath id="plot"><rect x="{x0}" y="{y0}" width="{x1-x0}" height="{y1-y0}"/></clipPath><g clip-path="url(#plot)">')
xs=grid(0.02,3,600)
STYLE={1:(LINE,'7 5'),2:(MUTED,'2 4'),3:(GOAL,None)}
WIDTH={1:2,2:2,3:1.8}
for n in (1,2,3):
    col,dash=STYLE[n]; p.curve([(x,taylor(n)(x)) for x in xs],col,width=WIDTH[n],dash=dash)
p.curve([(x,math.log(x)) for x in xs if x>0.08],INK,width=2.8)
fig.o.append('</g>')
p.dot(1,0,col=PAPER)
p.label(1,0,'a = 1',dx=12,dy=20,fill=INK)
p.label(0.2,math.log(0.2),'ln x',dx=8,dy=4,fill=INK,weight=600)
p.label(1.68,taylor(1)(1.68),'order 1',dx=-6,dy=-2,anchor='end',fill=LINE,weight=600)
p.label(2.45,taylor(2)(2.45),'order 2',dx=-4,dy=16,anchor='end',fill=MUTED,weight=600)
p.label(2.25,taylor(3)(2.25),'order 3',dx=10,dy=4,fill=GOAL,weight=600)
p.label(2.5,-2.4,'the series diverges',dy=-10,anchor='middle',halo=False)
fig.title('ln x and its Taylor polynomials at 1')
fig.save(sys.argv[1]+'/approximations.svg')

# --- Two variables: f(x, y) = x²/2 + y² + x²y at its stationary point 0 ---
# There the gradient is 0 and the Hessian is diag(1, 2), so the second-order
# expansion is q(h) = h1²/2 + h2².
f=lambda x,y: x*x/2+y*y+x*x*y
q=lambda x,y: x*x/2+y*y

def contour(F,c,xr,yr,n=220):
    """the level set F = c by marching squares, as a list of segments"""
    m=round(n*(yr[1]-yr[0])/(xr[1]-xr[0]))
    X=[xr[0]+(xr[1]-xr[0])*i/n for i in range(n+1)]; Y=[yr[0]+(yr[1]-yr[0])*j/m for j in range(m+1)]
    V=[[F(x,y)-c for x in X] for y in Y]
    segs=[]
    for j in range(m):
        for i in range(n):
            corners=[(X[i],Y[j],V[j][i]),(X[i+1],Y[j],V[j][i+1]),(X[i+1],Y[j+1],V[j+1][i+1]),(X[i],Y[j+1],V[j+1][i])]
            pts=[]
            for k in range(4):
                (xa,ya,va),(xb,yb,vb)=corners[k],corners[(k+1)%4]
                if (va<0)!=(vb<0):
                    t=va/(va-vb); pts.append((xa+t*(xb-xa),ya+t*(yb-ya)))
            for k in range(0,len(pts)-1,2): segs.append((pts[k],pts[k+1]))
    return chain(segs)

def chain(segs):
    """join segments that share an end into polylines, so that a dash pattern runs along the curve"""
    key=lambda pt: (round(pt[0],9),round(pt[1],9))
    ends={}
    for i,(a,b) in enumerate(segs):
        ends.setdefault(key(a),[]).append(i); ends.setdefault(key(b),[]).append(i)
    used=set(); lines=[]
    for i in range(len(segs)):
        if i in used: continue
        used.add(i); line=list(segs[i])
        for _ in range(2):                      # grow at the tail, then turn round and grow again
            while True:
                nxt=[j for j in ends[key(line[-1])] if j not in used]
                if not nxt: break
                j=nxt[0]; used.add(j); a,b=segs[j]
                line.append(b if key(a)==key(line[-1]) else a)
            line.reverse()
        lines.append(line)
    return lines

W,H=440,300
fig=Figure(W,H,'Level sets of a function of two variables and of its second-order expansion at a stationary point')
box=(20,34,420,262); xr=(-0.7,0.7)
s=(box[2]-box[0])/(xr[1]-xr[0]); yc=-0.02; half=(box[3]-box[1])/s/2
p=Plot(fig,box,xr,(yc-half,yc+half))
LEVELS=(0.01,0.035,0.07,0.12)
for F,col,dash,width in ((q,LINE,'5 4',1.6),(f,GOAL,None,2)):
    for c in LEVELS:
        d=''.join('M'+'L'.join(f'{p.X(x):.1f} {p.Y(y):.1f}' for x,y in line) for line in contour(F,c,xr,p.yr))
        fig.o.append(f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{width}" stroke-linecap="round"'+(f' stroke-dasharray="{dash}"' if dash else '')+'/>')
p.dot(0,0,col=INK,r=2.5)
p.label(0,0,'x',dx=5,dy=4,fill=INK,weight=600,size=11)
y=box[3]+22
fig.o.append(f'<line x1="24" y1="{y-4}" x2="42" y2="{y-4}" stroke="{GOAL}" stroke-width="2"/>')
fig.text(48,y,'f(x + h)',halo=False)
fig.o.append(f'<line x1="130" y1="{y-4}" x2="148" y2="{y-4}" stroke="{LINE}" stroke-width="1.6" stroke-dasharray="5 4"/>')
fig.text(154,y,'f(x) + ½ hᵀ∇²f(x) h',halo=False)
fig.title('Level sets near a stationary point x')
fig.save(sys.argv[1]+'/quadratic-model.svg')
