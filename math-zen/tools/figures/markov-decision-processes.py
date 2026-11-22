# Figures for the Markov Decision Processes note, on the cliff world of the
# TRPO page: 4 rows x 12 columns, start S bottom-left, goal G bottom-right, the
# cliff between them. Moves up/right/down/left, deterministic, a wall keeps the
# cell. Every step costs 1, stepping into the cliff costs 100 and ends the walk,
# reaching G ends it. gamma = 0.95.
# The walker's habit is a softmax with temperature T over the scores Q*(s, a),
# the value of a move followed by the best walk (T = inf is the random walk).
# Everything is exact: V_pi from the linear system (I - gamma P_pi) V = r_pi,
# rho_pi from (I - gamma P_pi)^T rho = mu, Q* by value iteration.
#   walker.svg       the plain picture that assets/walker.js replaces: values
#                    V_pi as shades, the habit pi as arrows, T = 1
#   routes.svg       three walks from S and their discounted returns
#   bellman.svg      the brink cell b and its four neighbours: Q = r + gamma V(s'),
#                    V(b) the pi-weighted average
#   advantage.svg    the four Q values of b on a line, weighted by pi; V(b) is
#                    their balance point and A = Q - V the arms
#   rho-random.svg   discounted footprints rho_pi of the random walk
#   rho-habit.svg    the same for T = 1
# It prints every number the note quotes.
import math, sys
from plot import *

WALKER='#6f4045'   # --color-reinforcement-ink
CLIFFC='#c34f4b'   # --color-plot-red
ACCENT='#285c40'   # --color-accent
ROWS,COLS=4,12; GAMMA=0.95
MOVES=[(-1,0),(0,1),(1,0),(0,-1)]; NAMES=['up','right','down','left']; ARROWS=['↑','→','↓','←']
N=ROWS*COLS
def cell(r,c): return r*COLS+c
CLIFF={cell(3,c) for c in range(1,11)}; GOAL=cell(3,11); START=cell(3,0)
BRINK=cell(2,5)
LIVE=[s not in CLIFF and s!=GOAL for s in range(N)]

def move(s,a):
    r,c=divmod(s,COLS); nr,nc=r+MOVES[a][0],c+MOVES[a][1]
    if not (0<=nr<ROWS and 0<=nc<COLS): nr,nc=r,c
    n=cell(nr,nc)
    return n,(-100.0 if n in CLIFF else -1.0)
NEXT=[[move(s,a)[0] for a in range(4)] for s in range(N)]
REW=[[move(s,a)[1] for a in range(4)] for s in range(N)]

def qvalues(V): return [[REW[s][a]+GAMMA*(V[NEXT[s][a]] if LIVE[NEXT[s][a]] else 0.0) for a in range(4)] for s in range(N)]
def qstar():
    V=[0.0]*N
    while True:
        Q=qvalues(V); W=[max(Q[s]) if LIVE[s] else 0.0 for s in range(N)]
        if max(abs(a-b) for a,b in zip(V,W))<1e-14: return Q
        V=W
QSTAR=qstar()
def habit(T):
    if T is None: return [[0.25]*4 for _ in range(N)]
    out=[]
    for s in range(N):
        m=max(QSTAR[s]); e=[math.exp((q-m)/T) for q in QSTAR[s]]; z=sum(e); out.append([v/z for v in e])
    return out

def solve(M,b):
    n=len(b); M=[row[:]+[b[i]] for i,row in enumerate(M)]
    for i in range(n):
        p=max(range(i,n),key=lambda r: abs(M[r][i])); M[i],M[p]=M[p],M[i]
        for r in range(n):
            if r!=i and M[r][i]!=0:
                f=M[r][i]/M[i][i]; M[r]=[x-f*y for x,y in zip(M[r],M[i])]
    return [M[i][n]/M[i][i] for i in range(n)]

def evaluate(pi):
    """V, Q, A, rho, eta for the habit pi, exactly"""
    K=[[0.0]*N for _ in range(N)]; rpi=[0.0]*N
    for s in range(N):
        K[s][s]=1.0
        if not LIVE[s]: continue
        for a in range(4):
            rpi[s]+=pi[s][a]*REW[s][a]
            n=NEXT[s][a]
            if LIVE[n]: K[s][n]-=GAMMA*pi[s][a]
    V=solve(K,rpi)
    Q=qvalues(V); A=[[Q[s][a]-V[s] for a in range(4)] for s in range(N)]
    mu=[1.0 if s==START else 0.0 for s in range(N)]
    rho=solve([[K[j][i] for j in range(N)] for i in range(N)],mu)
    rho=[x if LIVE[s] else 0.0 for s,x in enumerate(rho)]
    return dict(pi=pi,V=V,Q=Q,A=A,rho=rho,eta=V[START],rpi=rpi)

# ---- drawing ----
X0,Y0,U=14,34,26
def cx(c): return X0+c*U+U/2
def cy(r): return Y0+r*U+U/2
def vshade(v): return 0.06+0.6*(1-math.log(1+abs(v))/math.log(101))
def rshade(p): return 0.75*math.log(1+3*p)/math.log(16) if p>0 else 0
def character(o,x,y,u,col=WALKER):
    """the blocky walker, feet at (x, y): the GAN page's character without a tool"""
    def block(bx,w,top,h,fill=col): o.append(f'<rect x="{x+bx*u:.1f}" y="{y-top*u:.1f}" width="{w*u:.1f}" height="{h*u:.1f}" fill="{fill}"/>')
    block(-4.5,9,7,5); block(-5.5,1,5,2); block(4.5,1,5,2)
    for leg in (-3.5,-1.5,0.5,2.5): block(leg,1,2,2)
    block(-2.5,1,6,2,INK); block(1.5,1,6,2,INK)

def board(fig,shade=None,col=ACCENT,pi=None,mark=None,cliff_label=True,skip=None):
    o=fig.o
    for s in range(N):
        r,c=divmod(s,COLS); x,y=X0+c*U,Y0+r*U
        if s in CLIFF: o.append(f'<rect x="{x}" y="{y}" width="{U}" height="{U}" fill="{CLIFFC}" fill-opacity="0.16"/>')
        elif s==GOAL: o.append(f'<rect x="{x}" y="{y}" width="{U}" height="{U}" fill="{ACCENT}" fill-opacity="0.28"/>')
        elif shade: o.append(f'<rect x="{x}" y="{y}" width="{U}" height="{U}" fill="{col}" fill-opacity="{shade(s):.3f}"/>')
    for i in range(COLS+1): o.append(f'<line x1="{X0+i*U}" y1="{Y0}" x2="{X0+i*U}" y2="{Y0+ROWS*U}" stroke="{RULE}" stroke-width="1"/>')
    for j in range(ROWS+1): o.append(f'<line x1="{X0}" y1="{Y0+j*U}" x2="{X0+COLS*U}" y2="{Y0+j*U}" stroke="{RULE}" stroke-width="1"/>')
    # hatch the cliff, so that it reads apart from footprints shaded in the Walker's colour
    o.append(f'<defs><pattern id="cliff-hatch" patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="{CLIFFC}" stroke-width="1.4" stroke-opacity="0.4"/></pattern></defs>')
    o.append(f'<rect x="{X0+U}" y="{Y0+3*U}" width="{10*U}" height="{U}" fill="url(#cliff-hatch)"/>')
    if cliff_label: fig.text((cx(1)+cx(10))/2,cy(3)+4,'cliff  −100',anchor='middle',fill=CLIFFC)
    fig.text(cx(11),cy(3)+4,'G',anchor='middle',fill=INK,weight=600,halo=False)
    if pi:
        o.append(f'<defs><marker id="walker-tip" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="2.6" markerHeight="2.6" orient="auto"><path d="M1 1L7 5L1 9" fill="none" stroke="{WALKER}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></marker></defs>')
        for s in range(N):
            if not LIVE[s] or s==skip: continue
            r,c=divmod(s,COLS)
            o.append(f'<circle cx="{cx(c):.1f}" cy="{cy(r):.1f}" r="1.7" fill="{WALKER}"/>')
            for a,(dr,dc) in enumerate(MOVES):
                L=11*pi[s][a]
                if L<0.4: continue
                o.append(f'<line x1="{cx(c):.1f}" y1="{cy(r):.1f}" x2="{cx(c)+dc*L:.1f}" y2="{cy(r)+dr*L:.1f}" stroke="{WALKER}" stroke-width="1.6" stroke-linecap="round"'+(' marker-end="url(#walker-tip)"' if L>=4 else '')+'/>')
    if mark is not None:
        r,c=divmod(mark,COLS)
        o.append(f'<rect x="{X0+c*U+1}" y="{Y0+r*U+1}" width="{U-2}" height="{U-2}" fill="none" stroke="{INK}" stroke-width="2"/>')

def scale(fig,y,shade,col,values,label):
    fig.text(X0,y+11,label,fill=MUTED,halo=False)
    x=X0+(96 if label else 0)
    for v in values:
        fig.o.append(f'<rect x="{x}" y="{y}" width="14" height="14" fill="{col}" fill-opacity="{shade(v):.3f}" stroke="{RULE}" stroke-width="1"/>')
        fig.text(x+18,y+11,f'{v:g}'.replace('-','−'),fill=MUTED,halo=False); x+=48

def fmt(v,d=2): return f'{v:.{d}f}'.replace('-','−')

def walker_svg(path,run,T):
    fig=Figure(340,176,'The cliff world under the habit with temperature T = 1. Each cell is shaded by its value: pale near the start, where about 16 steps are still ahead, dark green next to the goal. Short arrows from the centre of each cell show the habit: near the start the walker still tries every move, along the cliff edge it mostly goes right, and it practically never steps into the cliff. The brink cell b, above the middle of the cliff, is outlined.')
    fig.title(f'Values under the habit π, T = {T:g}')
    board(fig,shade=lambda s: vshade(run['V'][s]),pi=run['pi'],mark=BRINK,skip=START)
    character(fig.o,cx(0),Y0+3*U+U-3,1.9)
    fig.text(cx(5),Y0+2*U-4,'b',anchor='middle',fill=INK,weight=600)
    scale(fig,152,vshade,ACCENT,[-80,-20,-10,-5,-2],'value V(s)')
    fig.save(path)

def routes_svg(path):
    fig=Figure(340,214,'Three walks from S. Along the cliff edge: up, eleven steps right and down into G, 13 steps, return −9.73. Along the top row: 17 steps, return −11.64. A fall: up, right, then down into the cliff, return −1 − 0.95 − 0.95² × 100 = −92.20.')
    fig.title('Three walks and their returns, γ = 0.95')
    board(fig)
    fig.text(cx(0),cy(3)+4,'S',anchor='middle',fill=INK,weight=600,halo=False)
    def line(cells,col,dash=None,off=0):
        d='M'+'L'.join(f'{cx(c)+off:.1f} {cy(r)+off:.1f}' for r,c in cells)
        fig.o.append(f'<path d="{d}" fill="none" stroke="{col}" stroke-width="2.2" stroke-linejoin="round"'+(f' stroke-dasharray="{dash}"' if dash else '')+'/>')
    edge=[(3,0),(2,0),(2,11),(3,11)]; top=[(3,0),(0,0),(0,11),(3,11)]; fall=[(3,0),(2,0),(2,1),(3,1)]
    line(top,WALKER,'5 4',off=-3); line(edge,WALKER); line(fall,CLIFFC,off=3)
    ret=lambda rs: sum(GAMMA**t*r for t,r in enumerate(rs))
    g_edge=ret([-1]*13); g_top=ret([-1]*17); g_fall=ret([-1,-1,-100])
    print(f'routes: edge {g_edge:.4f}  top {g_top:.4f}  fall {g_fall:.4f}  best eta* = V*(S) = {max(QSTAR[START]):.4f}')
    y=160
    for col,dash,t in [(WALKER,None,f'along the edge: 13 steps, G = {fmt(g_edge)}'),(WALKER,'5 4',f'along the top: 17 steps, G = {fmt(g_top)}'),(CLIFFC,None,f'a fall at step 3: G = {fmt(g_fall)}')]:
        fig.o.append(f'<line x1="{X0}" y1="{y-4}" x2="{X0+22}" y2="{y-4}" stroke="{col}" stroke-width="2.2"'+(f' stroke-dasharray="{dash}"' if dash else '')+'/>')
        fig.text(X0+30,y,t,fill=INK,halo=False); y+=20
    fig.save(path)

def bellman_svg(path,run):
    s=BRINK; V,Q,pi=run['V'],run['Q'],run['pi']
    fig=Figure(340,314,f'The brink cell b and its four neighbours, under the habit T = 1. Each arrow is one move, as thick as its probability, labelled with Q = r + γ V(next): up {fmt(Q[s][0])}, right {fmt(Q[s][1])}, down into the cliff −100, left {fmt(Q[s][3])}. The value of b, {fmt(V[s])}, is their average weighted by the habit.')
    fig.title('This step plus the discounted rest')
    C=(170,172); S=72; h=S/2; GAP=24
    def box(x,y,fill,op,lines):
        fig.o.append(f'<rect x="{x-h:.1f}" y="{y-h:.1f}" width="{S}" height="{S}" rx="4" fill="{fill}" fill-opacity="{op:.3f}" stroke="{RULE}" stroke-width="1"/>')
        for i,(t,col,w) in enumerate(lines): fig.text(x,y-14+17*i+(8.5 if len(lines)==2 else 0),t,anchor='middle',fill=col,weight=w,halo=False,size=11.5)
    box(*C,ACCENT,vshade(V[s]),[('b',INK,600),(f'V = {fmt(V[s])}',INK,600)])
    for a,(dr,dc) in enumerate(MOVES):
        n=NEXT[s][a]; x,y=C[0]+dc*(S+GAP),C[1]+dr*(S+GAP)
        p=f'{pi[s][a]:.2f}' if pi[s][a]>=0.005 else '≈ 0'
        head=(f'{ARROWS[a]} π {p}',WALKER,600)
        if n in CLIFF: box(x,y,CLIFFC,0.16,[head,('cliff, ends',CLIFFC,None),(f'Q = {fmt(Q[s][a],0)}',INK,600)])
        else: box(x,y,ACCENT,vshade(V[n]),[head,(f'V = {fmt(V[n])}',MUTED,None),(f'Q = {fmt(Q[s][a])}',INK,600)])
        w=1+9*pi[s][a]
        x1,y1=C[0]+dc*(h+4),C[1]+dr*(h+4); x2,y2=x-dc*(h+4),y-dr*(h+4)
        fig.o.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{WALKER}" stroke-width="{w:.1f}" stroke-linecap="round"'+(' stroke-dasharray="3 4"' if pi[s][a]<0.005 else '')+'/>')
    fig.text(338,C[1]+S+GAP+4,'Q = r + γ V(next)',anchor='end',fill=MUTED,halo=False)
    fig.text(338,C[1]+S+GAP+22,'V(b) = Σ π · Q',anchor='end',fill=MUTED,halo=False)
    fig.save(path)

def advantage_svg(path,run):
    s=BRINK; V,Q,A,pi=run['V'][s],run['Q'][s],run['A'][s],run['pi'][s]
    fig=Figure(340,190,f'The four moves at the brink cell b, placed by their Q values on a line and drawn as weights as heavy as their probabilities: up {fmt(Q[0])}, right {fmt(Q[1])}, left {fmt(Q[3])}, and down {fmt(Q[2])} far to the left behind a break, with no weight. V(b) = {fmt(V)} is the balance point under them. The arms A = Q − V are right +{fmt(A[1])}, up {fmt(A[0])}, left {fmt(A[3])}, down {fmt(A[2])}.')
    fig.title('Advantages: arms around the balance point')
    p=Plot(fig,(92,40,326,150),(-12.6,-9.4),(0,1)); y=118
    # the line, and the far-away cliff move behind a break
    fig.o.append(f'<line x1="{p.x0}" y1="{y}" x2="{p.x1}" y2="{y}" stroke="{MUTED}" stroke-width="1.2"/>')
    fig.o.append(f'<line x1="22" y1="{y}" x2="62" y2="{y}" stroke="{MUTED}" stroke-width="1.2"/>')
    for bx in (70,78): fig.o.append(f'<line x1="{bx-3}" y1="{y+6}" x2="{bx+3}" y2="{y-6}" stroke="{MUTED}" stroke-width="1.2"/>')
    for t in (-12,-11,-10):
        fig.o.append(f'<line x1="{p.X(t):.1f}" y1="{y}" x2="{p.X(t):.1f}" y2="{y+4}" stroke="{MUTED}" stroke-width="1"/>')
        fig.text(p.X(t),y+17,f'{t}'.replace('-','−'),anchor='middle',halo=False)
    fig.text(34,y+17,'−100',anchor='middle',halo=False)
    # the fulcrum at V
    xv=p.X(V); fig.o.append(f'<path d="M{xv:.1f} {y+1}L{xv-8:.1f} {y+14}L{xv+8:.1f} {y+14}Z" fill="{ACCENT}"/>')
    fig.text(xv,y+32,f'V(b) = {fmt(V)}',anchor='middle',fill=ACCENT,weight=600,halo=False)
    rows={0:62,1:62,3:62}
    for a in (0,1,3):
        xq=p.X(Q[a]); r=3+16*math.sqrt(pi[a])
        fig.o.append(f'<line x1="{xq:.1f}" y1="{y}" x2="{xq:.1f}" y2="{y-r-2:.1f}" stroke="{WALKER}" stroke-width="1"/>')
        fig.o.append(f'<circle cx="{xq:.1f}" cy="{y-r-2:.1f}" r="{r:.1f}" fill="{WALKER}" fill-opacity="0.85"/>')
        fig.text(xq,y-2*r-8,f'{ARROWS[a]} {pi[a]:.2f}',anchor='middle',fill=WALKER,size=11)
    xd=34; fig.o.append(f'<circle cx="{xd}" cy="{y-6}" r="4" fill="{PAPER}" stroke="{CLIFFC}" stroke-width="1.5"/>')
    fig.text(xd,y-16,'↓ 0.00',anchor='middle',fill=CLIFFC,size=11)
    # the arms A = Q - V, under the line
    fig.text(14,y+52,'A = Q − V:\u00a0\u00a0'+'\u00a0\u00a0\u00a0'.join([f'↓ {fmt(A[2],1)}',f'← {fmt(A[3])}',f'↑ {fmt(A[0])}',f'→ +{fmt(A[1])}']),fill=INK,halo=False)
    fig.text(14,y+68,f'weighted by π they add up to 0',fill=MUTED,halo=False)
    fig.save(path)

def rho_svg(path,run,name,alt):
    fig=Figure(340,190,alt)
    tot=sum(run['rho'])
    fig.title(f'Footprints ρ, {name}')
    board(fig,shade=lambda s: rshade(run['rho'][s]),col=WALKER)
    fig.text(cx(0),cy(3)+4,f"{run['rho'][START]:.2f}",anchor='middle',fill=INK,weight=600,size=10)
    fig.text(X0,154,f"Σ ρ = {tot:.2f}\u00a0\u00a0·\u00a0\u00a0η = {fmt(run['eta'])}",fill=INK,halo=False)
    scale(fig,164,rshade,WALKER,[0.05,0.2,0.5,1,2],'footprints ρ(s)')
    fig.save(path)

def report(run,T):
    s=BRINK; V,Q,A,pi,rho=run['V'],run['Q'],run['A'],run['pi'],run['rho']
    fall=sum(rho[x]*sum(pi[x][a] for a in range(4) if NEXT[x][a] in CLIFF) for x in range(N) if LIVE[x])
    check=sum(rho[x]*sum(pi[x][a]*REW[x][a] for a in range(4)) for x in range(N) if LIVE[x])
    eps,ex,ea=max((abs(A[x][a]),x,a) for x in range(N) if LIVE[x] for a in range(4))
    bal=max(abs(sum(pi[x][a]*A[x][a] for a in range(4))) for x in range(N) if LIVE[x])
    print(f'T = {T}: eta = V(S) = {run["eta"]:.4f}   sum rho = {sum(rho):.4f}   discounted fall F = {fall:.4f}   -sum rho - 99 F = {-sum(rho)-99*fall:.4f}   sum rho r_pi = {check:.4f}')
    # undiscounted: the chance of ever falling, and the expected number of steps
    K=[[(1.0 if i==j else 0.0) for j in range(N)] for i in range(N)]; f=[0.0]*N; one=[1.0 if LIVE[i] else 0.0 for i in range(N)]
    for x in range(N):
        if not LIVE[x]: continue
        for a in range(4):
            n=NEXT[x][a]
            if LIVE[n]: K[x][n]-=pi[x][a]
            elif n in CLIFF: f[x]+=pi[x][a]
    print(f'   P(ever fall) = {solve(K,f)[START]:.4f}   expected steps = {solve(K,one)[START]:.1f}')
    print(f'   epsilon = max|A| = {eps:.3f} at {divmod(ex,COLS)} {NAMES[ea]}   max_s |E_pi A| = {bal:.1e}   rho(S) = {rho[START]:.4f}   rho(b) = {rho[s]:.4f}')
    print(f'   b: V = {V[s]:.4f}   ' + '   '.join(f'{NAMES[a]}: pi {pi[s][a]:.4f} Q {Q[s][a]:.4f} A {A[s][a]:.4f}' for a in range(4)))
    print(f'   S: V = {V[START]:.4f}   ' + '   '.join(f'{NAMES[a]}: pi {pi[START][a]:.4f} Q {Q[START][a]:.4f} A {A[START][a]:.4f}' for a in range(4)))
    up=NEXT[s][0]; right=NEXT[s][1]; left=NEXT[s][3]
    print(f'   neighbours of b: up V {V[up]:.4f}  right V {V[right]:.4f}  left V {V[left]:.4f}')

if __name__=='__main__':
    out=sys.argv[1] if len(sys.argv)>1 else '.'
    runs={T:evaluate(habit(T)) for T in (None,30,10,3,1,0.3,0.1)}
    for T,run in runs.items(): report(run,'random' if T is None else T)
    walker_svg(f'{out}/walker.svg',runs[1],1)
    routes_svg(f'{out}/routes.svg')
    bellman_svg(f'{out}/bellman.svg',runs[1])
    advantage_svg(f'{out}/advantage.svg',runs[1])
    r=runs[None]; h=runs[1]
    rho_svg(f'{out}/rho-random.svg',r,'random walk',f'Discounted footprints of the random walk. The walker spends ρ(S) = {r["rho"][START]:.2f} at the start and a little in the cells around it, and almost none further on: it usually falls into the cliff within a few steps. In total Σ ρ = {sum(r["rho"]):.2f}, and η = {fmt(r["eta"])}.')
    rho_svg(f'{out}/rho-habit.svg',h,'T = 1',f'Discounted footprints of the habit with T = 1. The walker spends ρ(S) = {h["rho"][START]:.2f} at the start, then most of its time along the row above the cliff, less and less towards the goal, and little in the top two rows. In total Σ ρ = {sum(h["rho"]):.2f}, and η = {fmt(h["eta"])}.')
