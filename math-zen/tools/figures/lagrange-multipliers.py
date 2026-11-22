# Figures for the Lagrange multipliers note: f(x, y) = xy + 1 on the unit circle.
import math, sys
INK='#26392f'; MUTED='#5d6b60'; RULE='#d3d9c6'; GOAL='#2d6a4f'; LINE='#b2573f'; PAPER='#ffffff'
R=76; S=34
def head(W,H,title):
    return [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" font-family="\'DM Sans\', system-ui, sans-serif" font-size="12" fill="{MUTED}">',
            f'<title>{title}</title>',
            f'<defs><marker id="ag" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M2 1L8 5L2 9" fill="none" stroke="{GOAL}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker><marker id="al" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M2 1L8 5L2 9" fill="none" stroke="{LINE}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker><marker id="am" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M2 1L8 5L2 9" fill="none" stroke="{MUTED}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker></defs>']
def halo(x,y,t,weight=None,anchor='start',fill=INK):
    w=f' font-weight="{weight}"' if weight else ''
    return f'<text x="{x:.0f}" y="{y:.0f}" text-anchor="{anchor}" paint-order="stroke" stroke="{PAPER}" stroke-width="4" stroke-linejoin="round" fill="{fill}"{w}>{t}</text>'
def hyper(k,cx,cy,lim=2.6,n=48):
    """the level set xy = k as SVG path data (both branches)"""
    if abs(k)<4e-3:
        return f'M{cx-R*lim:.1f} {cy}H{cx+R*lim:.1f}M{cx} {cy-R*lim:.1f}V{cy+R*lim:.1f}'
    a=abs(k); sg=1 if k>0 else -1; lo=a/lim
    xs=[lo*(lim/lo)**(i/n) for i in range(n+1)]
    d=''
    for flip in (1,-1):
        d+='M'+'L'.join(f'{cx+R*flip*x:.1f} {cy-R*flip*sg*a/x:.1f}' for x in xs)
    return d
def scene(cx,cy,deg,clip,vectors=True):
    th=math.radians(deg); c,s=math.cos(th),math.sin(th); px,py=cx+R*c,cy-R*s
    o=[]; x0,y0,x1,y1=clip
    o.append(f'<clipPath id="clip"><rect x="{x0}" y="{y0}" width="{x1-x0}" height="{y1-y0}"/></clipPath><g clip-path="url(#clip)">')
    for i in range(-4,5):
        o.append(f'<path d="{hyper(i*0.25,cx,cy)}" fill="none" stroke="{RULE}" stroke-width="1"/>')
    if vectors:
        o.append(f'<path d="{hyper(c*s,cx,cy)}" fill="none" stroke="{GOAL}" stroke-width="2"/>')
        o.append(f'<line x1="{px+120*s:.1f}" y1="{py+120*c:.1f}" x2="{px-120*s:.1f}" y2="{py-120*c:.1f}" stroke="{LINE}" stroke-width="1.3" stroke-dasharray="5 4"/>')
    o.append('</g>')
    o.append(f'<circle cx="{cx}" cy="{cy}" r="{R}" fill="none" stroke="{LINE}" stroke-width="2"/>')
    if vectors:
        tang=math.cos(2*th)                       # grad f . t, t = (-sin, cos)
        aligned=abs(tang)<1e-6
        nx,ny=-s,-c                                # screen offset, perpendicular to the radius
        off=3 if aligned else 0
        o.append(f'<line x1="{px+off*nx:.1f}" y1="{py+off*ny:.1f}" x2="{px+off*nx+2*S*c:.1f}" y2="{py+off*ny-2*S*s:.1f}" stroke="{LINE}" stroke-width="2" marker-end="url(#al)"/>')
        o.append(f'<line x1="{px-off*nx:.1f}" y1="{py-off*ny:.1f}" x2="{px-off*nx+S*s:.1f}" y2="{py-off*ny-S*c:.1f}" stroke="{GOAL}" stroke-width="2" marker-end="url(#ag)"/>')
        if not aligned:
            o.append(f'<line x1="{px:.1f}" y1="{py:.1f}" x2="{px-S*tang*s:.1f}" y2="{py-S*tang*c:.1f}" stroke="{GOAL}" stroke-width="2" stroke-dasharray="5 4" marker-end="url(#ag)"/>')
        o.append(f'<circle cx="{px:.1f}" cy="{py:.1f}" r="5.5" fill="{GOAL if aligned else PAPER}" stroke="{INK}" stroke-width="1.5"/>')
    return o,(px,py)
def key(x,y,rows):
    o=[]
    for i,(kind,label) in enumerate(rows):
        yy=y+18*i
        col=GOAL if kind in('f','level','tang') else LINE
        dash=' stroke-dasharray="5 4"' if kind in('tang','tline') else ''
        arrow=f' marker-end="url(#{"ag" if col==GOAL else "al"})"' if kind in('f','g','tang') else ''
        x2=x+16 if arrow else x+18
        o.append(f'<line x1="{x}" y1="{yy-4}" x2="{x2}" y2="{yy-4}" stroke="{col}" stroke-width="{1.3 if kind=="tline" else 2}"{dash}{arrow}/><text x="{x+24}" y="{yy}">{label}</text>')
    return o
def title(t): return f'<text x="12" y="20" fill="{INK}" font-weight="600" font-size="13">{t}</text>'

def panel(deg,name,fname):
    W,H=340,300; cx,cy=150,172
    th=math.radians(deg); c,s=math.cos(th),math.sin(th)
    o=head(W,H,name)
    body,(px,py)=scene(cx,cy,deg,(0,30,W,H)); o+=body; o.append(title(name))
    if abs(math.cos(2*th))>1e-6:
        o.append(halo(px+2*S*c+8,py-2*S*s+6,'∇g'))
        o.append(halo(px+S*s+8,py-S*c-2,'∇f'))
        tg=math.cos(2*th)
        o.append(halo(px-S*tg*s+10,py-S*tg*c+16,'projection of ∇f'))
        o.append(halo(12,H-12,'the level set of f crosses g = 0',fill=MUTED))
    else:
        o.append(halo(px+2*S*c+8,py-2*S*s+4,'∇g'))
        o.append(halo(px+S*s-30,py-S*c-8,'∇f'))
        o.append(halo(px+84,py+74,'one tangent line',anchor='middle'))
        o.append(halo(12,H-12,'the level set of f touches g = 0',fill=MUTED))
    o.append('</svg>'); open(fname,'w').write('\n'.join(o)+'\n')

def contours(fname):
    W,H=340,310; cx,cy=170,172
    o=head(W,H,'Level sets of f = xy + 1 and the constraint circle')
    body,_=scene(cx,cy,0,(0,30,W,H),vectors=False); o+=body
    o.append(f'<clipPath id="c2"><rect x="0" y="30" width="{W}" height="{H-30}"/></clipPath><g clip-path="url(#c2)">')
    o.append(f'<path d="{hyper(0.5,cx,cy)}" fill="none" stroke="{GOAL}" stroke-width="2"/>')
    o.append(f'<path d="{hyper(-0.5,cx,cy)}" fill="none" stroke="{GOAL}" stroke-width="2" stroke-dasharray="5 4"/></g>')
    o.append(f'<circle cx="{cx}" cy="{cy}" r="{R}" fill="none" stroke="{LINE}" stroke-width="2"/>')
    q=math.sqrt(0.5)
    for sx,sy,mx in ((1,1,True),(-1,-1,True),(1,-1,False),(-1,1,False)):
        o.append(f'<circle cx="{cx+R*q*sx:.1f}" cy="{cy-R*q*sy:.1f}" r="5.5" fill="{GOAL if mx else PAPER}" stroke="{INK}" stroke-width="1.5"/>')
    o.append(title('From above'))
    o.append(halo(cx+R*q+12,cy-R*q-8,'max, f = 1.5'))
    o.append(halo(cx+R*q+12,cy+R*q+18,'min, f = 0.5'))
    o.append(halo(cx-R*q-12,cy-R*q-8,'min',anchor='end'))
    o.append(halo(cx-R*q-12,cy+R*q+18,'max',anchor='end'))
    o.append(halo(cx,cy+4,'g = 0',anchor='middle',fill=LINE))
    o.append('</svg>'); open(fname,'w').write('\n'.join(o)+'\n')

AZ=math.radians(-58); EL=math.radians(27); ZS=1.35; RMAX=1.2
fxy=lambda x,y: x*y+1
def proj(x,y,z):
    xr=x*math.cos(AZ)-y*math.sin(AZ); yr=x*math.sin(AZ)+y*math.cos(AZ)
    return xr, -(ZS*z*math.cos(EL)+yr*math.sin(EL)), yr*math.cos(EL)-ZS*z*math.sin(EL)
def hidden(x,y,z):
    """is the point (x, y, z) hidden by the surface, seen from the camera?
    A point on the surface is hidden when the line of sight dips under the
    surface; a point under it (the foot of an axis) when it comes out on top."""
    dx=-math.cos(EL)*math.sin(AZ); dy=-math.cos(EL)*math.cos(AZ); dz=math.sin(EL)/ZS
    inside=lambda px,py: px*px+py*py<=RMAX*RMAX
    under=(fxy(x,y)>z+0.01) if inside(x,y) else None
    k=1
    while k*0.04<3:
        t=k*0.04; qx=x+t*dx; qy=y+t*dy; k+=1
        if not inside(qx,qy): continue
        below=fxy(qx,qy)>z+t*dz+0.01
        if under is None: under=below
        elif below!=under: return True
    return False
AXES=(('x',(1.4,0,0)),('y',(0,1.4,0)),('z',(0,0,1.9)))
def surface(fname,H=310,name='On the surface'):
    W=340
    items=[]; NR,NT=9,56
    for i in range(NR):
        for j in range(NT):
            rs=[RMAX*i/NR,RMAX*(i+1)/NR]; ts=[2*math.pi*j/NT,2*math.pi*(j+1)/NT]
            corners=[(rs[0]*math.cos(ts[0]),rs[0]*math.sin(ts[0])),(rs[1]*math.cos(ts[0]),rs[1]*math.sin(ts[0])),(rs[1]*math.cos(ts[1]),rs[1]*math.sin(ts[1])),(rs[0]*math.cos(ts[1]),rs[0]*math.sin(ts[1]))]
            P=[proj(x,y,fxy(x,y)) for x,y in corners]
            zm=sum(fxy(x,y) for x,y in corners)/4; t=max(0,min(1,(zm-0.28)/1.44))
            lo=(248,245,231); hi=(132,186,146); col='#%02x%02x%02x'%tuple(round(lo[k]+(hi[k]-lo[k])*t) for k in range(3))
            items.append((sum(p[2] for p in P)/4,P,col))
    allp=[p for it in items for p in it[1]]+[proj(*tip) for _,tip in AXES]
    minx=min(p[0] for p in allp); maxx=max(p[0] for p in allp); miny=min(p[1] for p in allp); maxy=max(p[1] for p in allp)
    sc=min(300/(maxx-minx),(H-62)/(maxy-miny))
    X=lambda p: W/2+sc*(p[0]-(minx+maxx)/2); Y=lambda p: 34+(H-62)/2+sc*(p[1]-(miny+maxy)/2)
    o=head(W,H,'The surface z = xy + 1 over the x, y and z axes, with the constraint circle lifted onto it')
    for d,P,col in sorted(items,key=lambda it:-it[0]):
        o.append('<path d="M'+'L'.join(f'{X(p):.1f} {Y(p):.1f}' for p in P)+f'Z" fill="{col}" stroke="#bfcab8" stroke-width="0.5" stroke-linejoin="round"/>')
    O=proj(0,0,0); N=19
    for axis,tip in AXES:
        for i in range(N):
            a,b,m=[tuple(v*n/N for v in tip) for n in (i,i+1,i+0.5)]; hid=hidden(*m); A=proj(*a); B=proj(*b)
            o.append(f'<line x1="{X(A):.1f}" y1="{Y(A):.1f}" x2="{X(B):.1f}" y2="{Y(B):.1f}" stroke="{MUTED}" stroke-width="1.2"'+(' opacity="0.4" stroke-dasharray="3 4"' if hid else '')+(' marker-end="url(#am)"' if i==N-1 else '')+'/>')
        T=proj(*tip); ln=math.hypot(X(T)-X(O),Y(T)-Y(O))
        o.append(halo(X(T)+11*(X(T)-X(O))/ln,Y(T)+11*(Y(T)-Y(O))/ln+4,axis,anchor='middle',fill=MUTED))
    def strokes(pts,col,width):
        for a,b in zip(pts,pts[1:]):
            m=[(a[k]+b[k])/2 for k in range(3)]; hid=hidden(*m); A=proj(*a); B=proj(*b)
            o.append(f'<line x1="{X(A):.1f}" y1="{Y(A):.1f}" x2="{X(B):.1f}" y2="{Y(B):.1f}" stroke="{col}" stroke-width="{1.2 if hid else width}" stroke-linecap="round"'+(' opacity="0.4" stroke-dasharray="3 4"' if hid else '')+'/>')
    def dot(x,y,filled,r=5.5):
        hid=hidden(x,y,fxy(x,y)); P=proj(x,y,fxy(x,y))
        o.append(f'<circle cx="{X(P):.1f}" cy="{Y(P):.1f}" r="{r}" fill="{GOAL if filled else PAPER}" stroke="{INK}" stroke-width="1.5"'+(' opacity="0.6" stroke-dasharray="2 2"' if hid else '')+'/>')
        return P
    M=180; circle3=[(math.cos(2*math.pi*i/M),math.sin(2*math.pi*i/M),fxy(math.cos(2*math.pi*i/M),math.sin(2*math.pi*i/M))) for i in range(M+1)]
    q=math.sqrt(0.5)
    strokes(circle3,LINE,2.4)
    places=((12,-8,'start'),(-12,-8,'end'),(-12,14,'end'),(0,-12,'middle'))
    for (sx,sy,mx),(dx,dy,anchor) in zip(((1,1,True),(-1,-1,True),(1,-1,False),(-1,1,False)),places):
        P=dot(q*sx,q*sy,mx); o.append(halo(X(P)+dx,Y(P)+dy,'max' if mx else 'min',anchor=anchor))
    o.append(halo(12,H-12,'the curve is f on the constraint g = 0',fill=MUTED))
    o.append(title(name))
    o.append('</svg>'); open(fname,'w').write('\n'.join(o)+'\n')

out=sys.argv[1]
surface(out+'/walk.svg'); contours(out+'/walk-contours.svg')
panel(70,'Not aligned',out+'/crossing.svg'); panel(45,'Aligned',out+'/touching.svg')
