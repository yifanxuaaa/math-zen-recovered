# Figures for the Taylor series note: sin x with its Taylor polynomials at 0
# (hug.svg, the still version of hug.js), and the level sets of a function of
# two variables next to those of its second-order expansion at a stationary
# point (quadratic-model.svg).
import math, sys
from plot import *

# --- One variable: sin x at a = 0, the still version of hug.js -------------
# The Taylor polynomials of degrees 1, 3, 5, 7 and 9, darker as the degree
# rises; each one stays on the curve a little further out.
def taylor(n): return lambda x: sum([0,1,0,-1][k%4]*x**k/math.factorial(k) for k in range(n+1))

fig=Figure(340,262,'The function sin x and its Taylor polynomials of degrees 1, 3, 5, 7 and 9 at 0')
box=(34,46,326,222); x0,y0,x1,y1=box; p=Plot(fig,box,(-7.2,7.2),(-2.4,2.4))
p.axis(xticks=(-6,-3,3,6),yticks=(-2,-1,1),yaxis=0,fmt='{:g}')
fig.o.append(f'<clipPath id="plot"><rect x="{x0}" y="{y0}" width="{x1-x0}" height="{y1-y0}"/></clipPath><g clip-path="url(#plot)">')
xs=grid(-7.2,7.2,700)
clamp=lambda y: max(-3,min(3,y))
DEGREES=(1,3,5,7,9)
for i,n in enumerate(DEGREES):
    fig.o.append(f'<g opacity="{0.3+0.7*i/(len(DEGREES)-1):.2f}">')
    p.curve([(x,clamp(taylor(n)(x))) for x in xs],GOAL,width=2)
    fig.o.append('</g>')
p.curve([(x,math.sin(x)) for x in xs],INK,width=2.6)
fig.o.append('</g>')
for n in DEGREES:                                   # the degree, where the curve leaves the plot on the right
    e=next(x for x in xs if x>0 and abs(taylor(n)(x))>2.4)
    top=taylor(n)(e)>0
    p.label(e,2.4 if top else -2.4,str(n),dy=-5 if top else 14,anchor='middle',fill=GOAL,weight=600,halo=False)
p.dot(0,0,col=PAPER,r=4.5)
p.label(0,0,'a = 0',dx=8,dy=18,fill=INK)
p.label(-4.71,1,'sin x',dy=-9,anchor='middle',fill=INK,weight=600)
fig.text(12,254,'Numbers: the degree n. Each stays on sin x further out.',halo=False)
fig.title('sin x and its Taylor polynomials at 0')
fig.save(sys.argv[1]+'/hug.svg')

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

W,H=340,262
fig=Figure(W,H,'Level sets of a function of two variables and of its second-order expansion at a stationary point')
box=(14,32,326,222); xr=(-0.7,0.7)
s=(box[2]-box[0])/(xr[1]-xr[0]); yc=-0.02; half=(box[3]-box[1])/s/2
p=Plot(fig,box,xr,(yc-half,yc+half))
LEVELS=(0.01,0.035,0.07,0.12)
for F,col,dash,width in ((q,LINE,'5 4',1.6),(f,GOAL,None,2)):
    for c in LEVELS:
        d=''.join('M'+'L'.join(f'{p.X(x):.1f} {p.Y(y):.1f}' for x,y in line) for line in contour(F,c,xr,p.yr))
        fig.o.append(f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{width}" stroke-linecap="round"'+(f' stroke-dasharray="{dash}"' if dash else '')+'/>')
p.dot(0,0,col=INK,r=2.5)
p.label(0,0,'x*',dx=6,dy=4,fill=INK,weight=600)
y=box[3]+28
fig.o.append(f'<line x1="14" y1="{y-4}" x2="32" y2="{y-4}" stroke="{GOAL}" stroke-width="2"/>')
fig.text(38,y,'f',fill=INK,halo=False)
fig.o.append(f'<line x1="70" y1="{y-4}" x2="88" y2="{y-4}" stroke="{LINE}" stroke-width="1.6" stroke-dasharray="5 4"/>')
fig.text(94,y,'its quadratic f(x*) + ½ hᵀ∇²f(x*) h',fill=INK,halo=False)
fig.title('Level sets near a stationary point x*')
fig.save(sys.argv[1]+'/quadratic-model.svg')
