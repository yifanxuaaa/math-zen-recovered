# Figures for the Policy Gradients and Advantage Estimation note, on the cliff
# world of the Markov Decision Processes note and the TRPO and PPO pages:
# 4 rows x 12 columns, start S bottom-left, goal G bottom-right, the cliff
# between them. Moves up/right/down/left, deterministic, a wall keeps the cell.
# Every step costs 1, stepping into the cliff costs 100 and ends the walk,
# reaching G ends it. gamma = 0.95.
#
# The Walker's habit is the Markov Decision Processes note's: a softmax of the
# scores theta[s, a] = Q*(s, a) / T with T = 1 (eta = -15.68). Everything exact
# is a linear solve: V, Q, A, the discounted visits rho, and the policy
# gradient d eta / d theta[s, b] = rho(s) pi(b | s) A(s, b).
#
# The sampled estimates. One walk from S gives
#     g_hat[s, b] = sum_t gamma^t (1[a_t = b] - pi(b | s_t)) Psi_t   (s = s_t)
# with Psi_t the return G_t (no baseline), G_t - V(s_t), the TD residual
# delta_t or GAE(lambda) = sum_l (gamma lambda)^l delta_{t+l}. The weight
# gamma^t is the one rho gives a visit at step t, so that every estimate whose
# Psi averages to A (or to Q, or to A plus a function of the state) has
# exactly the policy gradient as its mean.
# The critic V is either exact (V_pi) or learned from ten walks (seed
# CRITIC_SEED): each cell's mean discounted return over its visits, and the
# mean of those cell values for a cell no walk reached. Its bias is exact: the
# expected GAE given (s, a) solves a linear system, U = d_pi + gamma lambda
# P_pi U. The spread is measured over WALKS single-walk estimates (seed
# CLOUD_SEED), the same walks for every lambda.
#
#   push.svg       the exact gradient on the board: which moves the gradient
#                  makes more likely, and how hard
#   baseline.svg   400 one-walk estimates of two of the scores' gradients,
#                  without a baseline and with V_pi, on the same scale
#   lambda.svg     the plain picture that assets/lambda.js replaces: one walk
#                  whose steps fade with (gamma lambda)^l, its TD residuals,
#                  and the cloud of estimates at lambda = 0.95
#   tradeoff.svg   bias, spread and error of the GAE estimate against lambda
#
# Usage: python3 tools/figures/policy-gradients-and-advantage-estimation.py ../find-peace-in-math/notes/policy-gradients-and-advantage-estimation/assets
# It prints every number the note quotes.
import math, sys
from plot import *

WALKER='#6f4045'   # --color-reinforcement-ink
CLIFFC='#c34f4b'   # --color-plot-red
ACCENT='#285c40'   # --color-accent
BLUE='#3f6fa8'     # --color-plot-blue
GREEN='#2d6a4f'    # --color-plot-goal (plot.py's GOAL; the name is taken by the goal cell below)
ROWS,COLS=4,12; GAMMA=0.95; TEMP=1.0
MOVES=[(-1,0),(0,1),(1,0),(0,-1)]; NAMES=['up','right','down','left']; ARROWS=['↑','→','↓','←']
N=ROWS*COLS
def cell(r,c): return r*COLS+c
CLIFF={cell(3,c) for c in range(1,11)}; GOAL=cell(3,11); START=cell(3,0)
ABOVE=cell(2,0)    # the cell above S
LIVE=[s not in CLIFF and s!=GOAL for s in range(N)]
HORIZON=100        # a walk stops after this many steps (0.95^100 < 0.006), as on the TRPO page
CRITIC_WALKS=10; CRITIC_SEED=1
BATCH=10; BATCHES=400; CLOUD_SEED=2   # each dot of a cloud is one estimate from ten walks
SHOW=0             # the walk drawn in lambda.svg: the first walk of the first batch
LAMBDAS=[i/20 for i in range(21)]
XC=(START,0); YC=(ABOVE,0)   # the two gradient entries in the clouds: up at S, up above S
POW=[1.0]
for _ in range(HORIZON): POW.append(POW[-1]*GAMMA)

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
    """V, Q, A, rho, eta and the exact gradient for the habit pi"""
    K=[[0.0]*N for _ in range(N)]; rpi=[0.0]*N
    for s in range(N):
        K[s][s]=1.0
        if not LIVE[s]: continue
        for a in range(4):
            rpi[s]+=pi[s][a]*REW[s][a]
            n=NEXT[s][a]
            if LIVE[n]: K[s][n]-=GAMMA*pi[s][a]
    V=solve(K,rpi)
    V=[v if LIVE[s] else 0.0 for s,v in enumerate(V)]
    Q=qvalues(V); A=[[Q[s][a]-V[s] for a in range(4)] for s in range(N)]
    mu=[1.0 if s==START else 0.0 for s in range(N)]
    rho=solve([[K[j][i] for j in range(N)] for i in range(N)],mu)
    rho=[x if LIVE[s] else 0.0 for s,x in enumerate(rho)]
    grad=[[rho[s]*pi[s][a]*A[s][a] if LIVE[s] else 0.0 for a in range(4)] for s in range(N)]
    return dict(pi=pi,V=V,Q=Q,A=A,rho=rho,eta=V[START],grad=grad)

def mulberry32(seed):
    """the seeded generator of the TRPO page's gridworld.js"""
    a=seed&0xffffffff
    def next_():
        nonlocal a
        a=(a+0x6d2b79f5)&0xffffffff
        t=a
        t=((t^(t>>15))*(t|1))&0xffffffff
        t=(t^((t+(((t^(t>>7))*(t|61))&0xffffffff))&0xffffffff))&0xffffffff
        return ((t^(t>>14))&0xffffffff)/4294967296
    return next_

def sample(pi,rng,k):
    walks=[]
    for _ in range(k):
        s=START; cells=[s]; moves=[]; rewards=[]
        while len(moves)<HORIZON:
            u=rng(); a=0; acc=pi[s][0]
            while a<3 and u>=acc: a+=1; acc+=pi[s][a]
            s,r=NEXT[s][a],REW[s][a]
            moves.append(a); rewards.append(r); cells.append(s)
            if not LIVE[s]: break
        walks.append(dict(cells=cells,moves=moves,rewards=rewards))
    return walks

def returns(w):
    G=[0.0]*len(w['moves']); acc=0.0
    for t in range(len(w['moves'])-1,-1,-1): acc=w['rewards'][t]+GAMMA*acc; G[t]=acc
    return G

def learn_critic(walks):
    """each cell's mean discounted return over its visits; unvisited cells get the mean of the others"""
    tot=[0.0]*N; n=[0]*N
    for w in walks:
        for s,g in zip(w['cells'],returns(w)): tot[s]+=g; n[s]+=1
    seen=[tot[s]/n[s] for s in range(N) if n[s]]; fill=sum(seen)/len(seen)
    V=[(tot[s]/n[s] if n[s] else fill) if LIVE[s] else 0.0 for s in range(N)]
    return V,n,fill

def deltas(w,V):
    return [r+GAMMA*V[w['cells'][t+1]]-V[w['cells'][t]] for t,r in enumerate(w['rewards'])]   # V = 0 where the walk ends

def gae(w,V,lam):
    d=deltas(w,V); A=[0.0]*len(d); acc=0.0
    for t in range(len(d)-1,-1,-1): acc=d[t]+GAMMA*lam*acc; A[t]=acc
    return A

def estimate(ws,psis,pi):
    """the one-walk estimates of the walks ws, averaged:
    g[s][b] = mean over walks of sum_t gamma^t (1[a_t = b] - pi(b|s_t)) psi_t"""
    d=[[0.0]*4 for _ in range(N)]; c=[0.0]*N
    for w,psi in zip(ws,psis):
        for t,(s,a) in enumerate(zip(w['cells'],w['moves'])):
            x=POW[t]*psi[t]; d[s][a]+=x; c[s]+=x
    k=len(ws)
    return [[(d[s][b]-c[s]*pi[s][b])/k for b in range(4)] for s in range(N)]
def batches_of(walks,psi_of,pi):
    return [estimate(walks[i:i+BATCH],[psi_of(w) for w in walks[i:i+BATCH]],pi) for i in range(0,len(walks),BATCH)]

def expected_gae(V,lam,pi):
    """E[GAE | s_t = s, a_t = a] for a fixed critic V, exactly"""
    K=[[0.0]*N for _ in range(N)]; d=[[0.0]*4 for _ in range(N)]; dpi=[0.0]*N
    for s in range(N):
        K[s][s]=1.0
        if not LIVE[s]: continue
        for a in range(4):
            n=NEXT[s][a]; d[s][a]=REW[s][a]+GAMMA*(V[n] if LIVE[n] else 0.0)-V[s]
            dpi[s]+=pi[s][a]*d[s][a]
            if LIVE[n]: K[s][n]-=GAMMA*lam*pi[s][a]
    U=solve(K,dpi)
    return [[d[s][a]+GAMMA*lam*(U[NEXT[s][a]] if LIVE[NEXT[s][a]] else 0.0) for a in range(4)] for s in range(N)]

def mean_gradient(Ahat,run):
    """sum_s rho(s) sum_a pi(a|s) (e_a - pi(.|s)) Ahat(s, a): the mean of the estimates"""
    pi,rho=run['pi'],run['rho']
    return [[rho[s]*pi[s][b]*(Ahat[s][b]-sum(pi[s][a]*Ahat[s][a] for a in range(4))) if LIVE[s] else 0.0 for b in range(4)] for s in range(N)]

def dist(x,y): return math.sqrt(sum((a-b)**2 for r1,r2 in zip(x,y) for a,b in zip(r1,r2)))
def dot(x,y): return sum(a*b for r1,r2 in zip(x,y) for a,b in zip(r1,r2))
def cloud_stats(ests,truth):
    n=len(ests); mean=[[sum(e[s][a] for e in ests)/n for a in range(4)] for s in range(N)]
    spread=math.sqrt(sum(dist(e,mean)**2 for e in ests)/n)
    uphill=sum(1 for e in ests if dot(e,truth)>0)/n
    return dict(mean=mean,spread=spread,uphill=uphill,mc_bias=dist(mean,truth))

def expected_nstep(V,k,pi):
    """E[sum_{l<k} gamma^l delta_{t+l} | s_t = s, a_t = a] for a fixed critic V, exactly"""
    d=[[REW[s][a]+GAMMA*(V[NEXT[s][a]] if LIVE[NEXT[s][a]] else 0.0)-V[s] if LIVE[s] else 0.0 for a in range(4)] for s in range(N)]
    E=[[0.0]*4 for _ in range(N)]
    for _ in range(k):
        U=[sum(pi[s][a]*E[s][a] for a in range(4)) for s in range(N)]
        E=[[d[s][a]+GAMMA*(U[NEXT[s][a]] if LIVE[NEXT[s][a]] else 0.0) if LIVE[s] else 0.0 for a in range(4)] for s in range(N)]
    return E

def nstep(w,V,k):
    d=deltas(w,V)
    return [sum(GAMMA**l*d[t+l] for l in range(min(k,len(d)-t))) for t in range(len(d))]

def fmt(v,d=2): return f'{v:.{d}f}'.replace('-','−')

# ---- drawing: the board of the Markov Decision Processes note ----
X0,U=14,26
def board(fig,y0,labels=True):
    o=fig.o; x0=X0; u=U
    for s in range(N):
        r,c=divmod(s,COLS); x,y=x0+c*u,y0+r*u
        if s in CLIFF: o.append(f'<rect x="{x}" y="{y}" width="{u}" height="{u}" fill="{CLIFFC}" fill-opacity="0.16"/>')
        elif s==GOAL: o.append(f'<rect x="{x}" y="{y}" width="{u}" height="{u}" fill="{ACCENT}" fill-opacity="0.28"/>')
    for i in range(COLS+1): o.append(f'<line x1="{x0+i*u}" y1="{y0}" x2="{x0+i*u}" y2="{y0+ROWS*u}" stroke="{RULE}" stroke-width="1"/>')
    for j in range(ROWS+1): o.append(f'<line x1="{x0}" y1="{y0+j*u}" x2="{x0+COLS*u}" y2="{y0+j*u}" stroke="{RULE}" stroke-width="1"/>')
    o.append(f'<defs><pattern id="cliff-hatch" patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="{CLIFFC}" stroke-width="1.4" stroke-opacity="0.4"/></pattern></defs>')
    o.append(f'<rect x="{x0+u}" y="{y0+3*u}" width="{10*u}" height="{u}" fill="url(#cliff-hatch)"/>')
    if labels:
        fig.text(x0+6*u,y0+3.5*u+4,'cliff  −100',anchor='middle',fill=CLIFFC)
        fig.text(x0+11.5*u,y0+3.5*u+4,'G',anchor='middle',fill=INK,weight=600,halo=False)
        fig.text(x0+3,y0+3*u+11,'S',fill=INK,weight=600,halo=False,size=10)
def cx(c): return X0+c*U+U/2
def cy(r,y0): return y0+r*U+U/2

def push_svg(path,run):
    g=run['grad']; top=max(max(row) for row in g); Y0=44
    order=sorted(((g[s][a],s,a) for s in range(N) if LIVE[s] for a in range(4)),reverse=True)
    fig=Figure(340,212,f'The cliff world under the habit with temperature T = 1. In every cell, green arrows point along the moves that the policy gradient makes more likely, as long as the square root of the push; grey strokes the moves it makes less likely. The strongest pushes run along the row above the cliff, towards G: right, one cell above S, {order[0][0]:.2f}; right in the next cells, {order[1][0]:.2f} and {order[2][0]:.2f}; and up at S, {g[START][0]:.2f}. In the top rows, where the walker rarely goes, the pushes are tiny.')
    fig.title('The push on each score')
    fig.text(12,37,f'∂η/∂θ[s, a] = ρ(s) π(a | s) A(s, a),  habit T = {TEMP:g}',fill=MUTED,halo=False)
    board(fig,Y0)
    o=fig.o
    o.append(f'<defs><marker id="push-tip" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="2.6" markerHeight="2.6" orient="auto"><path d="M1 1L7 5L1 9" fill="none" stroke="{ACCENT}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></marker></defs>')
    for s in range(N):
        if not LIVE[s]: continue
        r,c=divmod(s,COLS)
        for a,(dr,dc) in enumerate(MOVES):
            v=g[s][a]; L=12*math.sqrt(abs(v)/top)
            if L<1.2: continue
            x1,y1,x2,y2=cx(c),cy(r,Y0),cx(c)+dc*L,cy(r,Y0)+dr*L
            if v>0: o.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{ACCENT}" stroke-width="1.8" stroke-linecap="round"'+(' marker-end="url(#push-tip)"' if L>=4 else '')+'/>')
            else: o.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{MUTED}" stroke-width="1.2" stroke-linecap="round" stroke-opacity="0.6"/>')
        o.append(f'<circle cx="{cx(c):.1f}" cy="{cy(r,Y0):.1f}" r="1.5" fill="{INK}"/>')
    y=172
    o.append(f'<line x1="{X0}" y1="{y-4}" x2="{X0+20}" y2="{y-4}" stroke="{ACCENT}" stroke-width="1.8"/>')
    fig.text(X0+26,y,'more likely',fill=INK,halo=False)
    o.append(f'<line x1="{X0+104}" y1="{y-4}" x2="{X0+124}" y2="{y-4}" stroke="{MUTED}" stroke-width="1.2"/>')
    fig.text(X0+130,y,'less likely',fill=INK,halo=False)
    fig.text(X0+204,y,'length ∝ √push',fill=MUTED,halo=False)
    fig.text(X0,y+20,f'η = {fmt(run["eta"])};  each cell’s pushes add up to 0',fill=MUTED,halo=False)
    fig.save(path)

def scatter(fig,box,lim,ests,truth,mean,col=WALKER,highlight=None,ticks=()):
    x0,y0,x1,y1=box; lo,hi=lim
    p=Plot(fig,box,(lo,hi),(lo,hi)); o=fig.o
    o.append(f'<rect x="{x0}" y="{y0}" width="{x1-x0}" height="{y1-y0}" fill="none" stroke="{RULE}" stroke-width="1"/>')
    o.append(f'<line x1="{p.X(0):.1f}" y1="{y0}" x2="{p.X(0):.1f}" y2="{y1}" stroke="{RULE}" stroke-width="1"/>')
    o.append(f'<line x1="{x0}" y1="{p.Y(0):.1f}" x2="{x1}" y2="{p.Y(0):.1f}" stroke="{RULE}" stroke-width="1"/>')
    for t in ticks:
        fig.text(p.X(t),y1+13,f'{t:g}'.replace('-','−'),anchor='middle',halo=False,size=10)
        fig.text(x0-4,p.Y(t)+3,f'{t:g}'.replace('-','−'),anchor='end',halo=False,size=10)
    clamp=lambda v: min(hi,max(lo,v))
    for e in ests:
        o.append(f'<circle cx="{p.X(clamp(e[XC[0]][XC[1]])):.1f}" cy="{p.Y(clamp(e[YC[0]][YC[1]])):.1f}" r="1.7" fill="{col}" fill-opacity="0.35"/>')
    if highlight is not None:
        o.append(f'<circle cx="{p.X(clamp(highlight[XC[0]][XC[1]])):.1f}" cy="{p.Y(clamp(highlight[YC[0]][YC[1]])):.1f}" r="3.8" fill="{col}" stroke="{PAPER}" stroke-width="1.2"/>')
    mx,my=p.X(clamp(mean[XC[0]][XC[1]])),p.Y(clamp(mean[YC[0]][YC[1]]))
    o.append(f'<circle cx="{mx:.1f}" cy="{my:.1f}" r="5" fill="none" stroke="{BLUE}" stroke-width="1.8"/>')
    tx,ty=p.X(truth[XC[0]][XC[1]]),p.Y(truth[YC[0]][YC[1]])
    o.append(f'<path d="M{tx-6:.1f} {ty:.1f}H{tx+6:.1f}M{tx:.1f} {ty-6:.1f}V{ty+6:.1f}" stroke="{PAPER}" stroke-width="4"/><path d="M{tx-6:.1f} {ty:.1f}H{tx+6:.1f}M{tx:.1f} {ty-6:.1f}V{ty+6:.1f}" stroke="{INK}" stroke-width="1.8"/>')
    return p

def key(fig,y):
    o=fig.o
    o.append(f'<path d="M{X0+2} {y-4}H{X0+12}M{X0+7} {y-9}V{y+1}" stroke="{INK}" stroke-width="1.8"/>')
    fig.text(X0+18,y,'true gradient',fill=MUTED,halo=False)
    o.append(f'<circle cx="{X0+112}" cy="{y-4}" r="4.5" fill="none" stroke="{BLUE}" stroke-width="1.8"/>')
    fig.text(X0+121,y,'mean of the dots',fill=MUTED,halo=False)
    o.append(f'<circle cx="{X0+232}" cy="{y-4}" r="2" fill="{WALKER}" fill-opacity="0.5"/>')
    fig.text(X0+239,y,'ten walks',fill=MUTED,halo=False)

def baseline_svg(path,run,ests_none,ests_v,st_none,st_v,lim):
    truth=run['grad']
    fig=Figure(340,262,f'Two clouds of {BATCHES} gradient estimates, each from ten walks, drawn on the same scale. Across: the push on up at S; up: the push on up, one cell above S. Left, with the return alone: the dots spread far in every direction, and only {st_none["uphill"]*100:.0f}% of the estimates point uphill. Right, with the value V as a baseline: the cloud shrinks to a small blob around the true gradient, and {st_v["uphill"]*100:.0f}% point uphill. Both clouds are centred on the true gradient.')
    fig.title('The same gradient, with and without a baseline')
    t=lim[1]*2/3; t=round(t) if t>=1 else t
    for i,(name,ests,st) in enumerate([('weight G',ests_none,st_none),('weight G − V(s)',ests_v,st_v)]):
        x0=40+i*158
        scatter(fig,(x0,50,x0+128,178),lim,ests,truth,st['mean'],ticks=(-t,0,t))
        fig.text(x0+64,44,name,anchor='middle',fill=INK,weight=600,halo=False)
        fig.text(x0+64,208,f'uphill {st["uphill"]*100:.0f}%  ·  spread {st["spread"]:.1f}',anchor='middle',fill=INK,halo=False)
    fig.text(X0,230,'across: push on ↑ at S;  up: push on ↑ above S',fill=MUTED,halo=False)
    key(fig,250)
    fig.save(path)

CLOUD_LIM=(-2,2)
def lambda_svg(path,run,walk,Vc,lam,ests,st,bias):
    """board with the walk fading by (gamma lambda)^l, the TD residuals, the cloud"""
    truth=run['grad']; d=deltas(walk,Vc); A=gae(walk,Vc,lam); a0=walk['moves'][0]; Y0=30
    fig=Figure(340,566,f'One walk of the Walker on the cliff, {len(walk["moves"])} steps from S to G, drawn with each step fading by its weight (γλ)^l at λ = {lam:g}. Below it, the TD residual δ of each step with the critic learned from ten walks, as outlined bars, mostly smaller than 1.5 in size; the filled part of each bar is the weighted δ. They add up to this walk’s estimate for its first move, {ARROWS[a0]}, {fmt(A[0])}, against the true advantage {fmt(run["A"][START][a0])}. At the bottom, the cloud of {BATCHES} gradient estimates, each from ten walks, at λ = {lam:g}: bias {bias:.2f}, spread {st["spread"]:.2f}.')
    fig.title(f'GAE along one walk, λ = {lam:g}')
    board(fig,Y0)
    o=fig.o; w=lam*GAMMA
    for t in range(len(walk['moves'])):
        (r1,c1),(r2,c2)=divmod(walk['cells'][t],COLS),divmod(walk['cells'][t+1],COLS)
        o.append(f'<line x1="{cx(c1):.1f}" y1="{cy(r1,Y0):.1f}" x2="{cx(c2):.1f}" y2="{cy(r2,Y0):.1f}" stroke="{WALKER}" stroke-width="3.2" stroke-linecap="round" stroke-opacity="{max(0.06,w**t):.3f}"/>')
    L=len(d); top=170; h=34; mid=top+h; x0,x1=40,326; bw=(x1-x0)/max(L,24)
    fig.text(12,158,'δ of each step;  filled: (γλ)ˡ δ',fill=INK,weight=600,halo=False)
    lim=2.0
    o.append(f'<line x1="{x0}" y1="{mid}" x2="{x1}" y2="{mid}" stroke="{MUTED}" stroke-width="1"/>')
    for l,v in enumerate(d):
        x=x0+l*bw; v=max(-lim,min(lim,v)); hh=h*v/lim; ww=hh*w**l
        o.append(f'<rect x="{x+0.5:.1f}" y="{min(mid,mid-hh):.1f}" width="{bw-1:.1f}" height="{abs(hh):.1f}" fill="none" stroke="{WALKER}" stroke-width="0.8" stroke-opacity="0.6"/>')
        o.append(f'<rect x="{x+0.5:.1f}" y="{min(mid,mid-ww):.1f}" width="{bw-1:.1f}" height="{abs(ww):.1f}" fill="{WALKER}"/>')
    fig.text(x0-4,mid-h+8,f'+{lim:g}',anchor='end',halo=False,size=10)
    fig.text(x0-4,mid+4,'0',anchor='end',halo=False,size=10)
    fig.text(x0-4,mid+h,f'−{lim:g}',anchor='end',halo=False,size=10)
    fig.text(X0,mid+h+22,f'First move {ARROWS[a0]}:  Â = {fmt(A[0])} from this walk,  A = {fmt(run["A"][START][a0])}',fill=INK,halo=False)
    fig.text(12,290,f'{BATCHES} estimates, ten walks each',fill=INK,weight=600,halo=False)
    scatter(fig,(80,302,300,522),CLOUD_LIM,ests,truth,st['mean'],highlight=ests[0],ticks=(-2,-1,0,1,2))
    fig.text(190,546,'across: push on ↑ at S;  up: push on ↑ above S',anchor='middle',fill=MUTED,halo=False)
    fig.text(190,562,f'bias {bias:.2f}  ·  spread {st["spread"]:.2f}  ·  uphill {st["uphill"]*100:.0f}%',anchor='middle',fill=INK,halo=False)
    fig.save(path)

def tradeoff_svg(path,rows,best):
    fig=Figure(340,248,f'Bias, spread and error of the gradient estimate from ten walks, against λ, with the critic learned from ten walks. The bias falls from {rows[0]["bias"]:.2f} at λ = 0 to 0 at λ = 1; the spread rises from {rows[0]["spread"]:.2f} to {rows[-1]["spread"]:.2f}. The error, which combines them, is smallest, {best["error"]:.2f}, at λ = {best["lam"]:g}.')
    fig.title('Bias against spread, ten walks per estimate')
    hi=math.ceil(max(r['error'] for r in rows)*2)/2
    p=Plot(fig,(46,40,320,190),(0,1),(0,hi))
    p.axis(at=0,xticks=(0,0.25,0.5,0.75,1),yticks=[i/2 for i in range(int(hi*2)+1)],yaxis=0)
    p.curve([(r['lam'],r['bias']) for r in rows],LINE)
    p.curve([(r['lam'],r['spread']) for r in rows],GREEN)
    p.curve([(r['lam'],r['error']) for r in rows],INK,dash='5 4')
    p.dot(best['lam'],best['error'],col=PAPER,r=4)
    p.label(0,rows[0]['bias'],'bias',dx=6,dy=-6,fill=LINE)
    p.label(0,rows[0]['spread'],'spread',dx=6,dy=16,fill=GREEN)
    p.label(best['lam'],best['error'],f'error {best["error"]:.2f}',dy=-10,anchor='middle',fill=INK)
    fig.text(183,222,'λ',anchor='middle',fill=INK,halo=False)
    fig.text(46,242,'error² = bias² + spread²  (all 148 scores)',fill=MUTED,halo=False)
    fig.save(path)

if __name__=='__main__':
    args=[a for a in sys.argv[1:] if not a.startswith('--')]
    out=args[0] if args else '.'
    pi=habit(TEMP); run=evaluate(pi); truth=run['grad']
    norm_g=math.sqrt(dot(truth,truth))
    print(f'habit T = {TEMP:g}: eta = {run["eta"]:.4f}   |grad eta| = {norm_g:.4f}   (148 scores: 37 cells x 4 moves)')
    order=sorted(((truth[s][a],s,a) for s in range(N) if LIVE[s] for a in range(4)),reverse=True)
    for v,s,a in order[:6]: print(f'   push {v:.4f} at {divmod(s,COLS)} {NAMES[a]}: rho {run["rho"][s]:.4f} pi {pi[s][a]:.4f} A {run["A"][s][a]:.4f}')
    for v,s,a in order[-3:]: print(f'   push {v:.4f} at {divmod(s,COLS)} {NAMES[a]}: rho {run["rho"][s]:.4f} pi {pi[s][a]:.4f} A {run["A"][s][a]:.4f}')
    print(f'   max over cells of |sum_a push| = {max(abs(sum(truth[s])) for s in range(N)):.1e}')
    for name,s in (('S',START),('above S',ABOVE)):
        print(f'   {name}: V {run["V"][s]:.4f}  rho {run["rho"][s]:.4f}  ' + '  '.join(f'{NAMES[a]} pi {pi[s][a]:.4f} A {run["A"][s][a]:.4f} push {truth[s][a]:.4f}' for a in range(4)))

    cw=sample(pi,mulberry32(CRITIC_SEED),CRITIC_WALKS)
    Vc,nvis,fill=learn_critic(cw)
    unseen=[divmod(s,COLS) for s in range(N) if LIVE[s] and nvis[s]==0]
    err=[Vc[s]-run['V'][s] for s in range(N) if LIVE[s]]
    print(f'critic: {CRITIC_WALKS} walks, seed {CRITIC_SEED}, lengths {[len(w["moves"]) for w in cw]}; unseen cells {unseen} (they would get {fill:.4f})')
    print(f'   V_c(S) = {Vc[START]:.4f} (true {run["V"][START]:.4f}),  V_c(above S) = {Vc[ABOVE]:.4f} (true {run["V"][ABOVE]:.4f}),  rms error over the 37 cells {math.sqrt(sum(e*e for e in err)/len(err)):.4f}, max |error| {max(abs(e) for e in err):.4f}')
    print(f'   delta for up at S with the critic: {-1+GAMMA*Vc[ABOVE]-Vc[START]:.4f}; with V_pi: {-1+GAMMA*run["V"][ABOVE]-run["V"][START]:.4f} = A(S, up)')

    walks=sample(pi,mulberry32(CLOUD_SEED),BATCH*BATCHES)
    lens=sorted(len(w['moves']) for w in walks)
    print(f'cloud: {BATCHES} batches of {BATCH} walks, seed {CLOUD_SEED}: lengths min {lens[0]}, median {lens[len(lens)//2]}, mean {sum(lens)/len(lens):.1f}, max {lens[-1]}; falls {sum(1 for w in walks if w["cells"][-1] in CLIFF)}, stopped at the step limit {sum(1 for w in walks if LIVE[w["cells"][-1]])}')
    one=lambda psi_of: cloud_stats([estimate([w],[psi_of(w)],pi) for w in walks[:BATCHES]],truth)
    ret=lambda w: returns(w)
    retv=lambda w: [g-run['V'][s] for g,s in zip(returns(w),w['cells'])]
    ests_none=batches_of(walks,ret,pi); ests_v=batches_of(walks,retv,pi)
    st_none=cloud_stats(ests_none,truth); st_v=cloud_stats(ests_v,truth)
    print('ten-walk estimates (spread = rms distance from their own mean over all 148 scores; uphill = share with a positive dot product with the true gradient):')
    table=[('return G, no baseline',ret,None),('G - V_pi',retv,0.0),('TD residual, V_pi',lambda w: gae(w,run['V'],0.0),0.0),
           ('TD residual, learned',lambda w: gae(w,Vc,0.0),dist(mean_gradient(expected_gae(Vc,0.0,pi),run),truth)),
           ('3-step, learned',lambda w: nstep(w,Vc,3),dist(mean_gradient(expected_nstep(Vc,3,pi),run),truth)),
           ('10-step, learned',lambda w: nstep(w,Vc,10),dist(mean_gradient(expected_nstep(Vc,10,pi),run),truth)),
           ('GAE 0.95, learned',lambda w: gae(w,Vc,0.95),dist(mean_gradient(expected_gae(Vc,0.95,pi),run),truth)),
           ('G - V, learned',lambda w: gae(w,Vc,1.0),dist(mean_gradient(expected_gae(Vc,1.0,pi),run),truth))]
    for name,f,b in table:
        st=cloud_stats(batches_of(walks,f,pi),truth); o1=one(f)
        print(f'   {name:24s} bias {"0 (unbiased)" if b is None or b<1e-9 else f"{b:.4f}":>12s}  spread {st["spread"]:.4f}  uphill {st["uphill"]*100:6.2f}%  |mean - truth| {st["mc_bias"]:.4f}   | one walk: spread {o1["spread"]:.4f} uphill {o1["uphill"]*100:.2f}%')
    print(f'   spread ratio, no baseline / V_pi baseline: {st_none["spread"]/st_v["spread"]:.2f}')
    print(f'   max |delta - A| along the walks with V_pi: {max(abs(dl-run["A"][w["cells"][t]][w["moves"][t]]) for w in walks for t,dl in enumerate(deltas(w,run["V"]))):.1e}')

    rows=[]
    for lam in LAMBDAS:
        ests=batches_of(walks,lambda w: gae(w,Vc,lam),pi)
        st=cloud_stats(ests,truth)
        bias=dist(mean_gradient(expected_gae(Vc,lam,pi),run),truth)
        rows.append(dict(lam=lam,bias=bias,spread=st['spread'],error=math.sqrt(bias*bias+st['spread']**2),uphill=st['uphill'],ests=ests,st=st))
    print('GAE with the learned critic, ten walks per estimate (bias exact, spread over the 400 estimates):')
    for r in rows: print(f'   lambda {r["lam"]:.2f}: bias {r["bias"]:.4f}  spread {r["spread"]:.4f}  error {r["error"]:.4f}  uphill {r["uphill"]*100:.2f}%   mean ({r["st"]["mean"][XC[0]][XC[1]]:.3f}, {r["st"]["mean"][YC[0]][YC[1]]:.3f})')
    best=min(rows,key=lambda r: r['error'])
    print(f'   smallest error at lambda {best["lam"]:.2f}: {best["error"]:.4f};  cloud entries, truth ({truth[XC[0]][XC[1]]:.3f}, {truth[YC[0]][YC[1]]:.3f})')
    one_rows=[(lam,math.sqrt(r['bias']**2+one(lambda w: gae(w,Vc,lam))['spread']**2)) for lam,r in zip(LAMBDAS,rows)]
    ob=min(one_rows,key=lambda x: x[1])
    print(f'   one walk per estimate (first 400 walks): smallest error at lambda {ob[0]:.2f}: {ob[1]:.4f}; at 1: {one_rows[-1][1]:.4f}; at 0: {one_rows[0][1]:.4f}')
    ex=[]
    for lam in (0.0,0.5,0.95,1.0):
        st=cloud_stats(batches_of(walks,lambda w: gae(w,run['V'],lam),pi),truth)
        ex.append(f'lambda {lam:g}: bias {dist(mean_gradient(expected_gae(run["V"],lam,pi),run),truth):.0e} spread {st["spread"]:.4f}')
    print('GAE with the exact critic V_pi: ' + ';  '.join(ex))

    if '--typical' in sys.argv:
        typ=[]
        for seed in range(1,21):
            Vs,_,_=learn_critic(sample(pi,mulberry32(seed),CRITIC_WALKS))
            rs=[]
            for lam in LAMBDAS:
                b=dist(mean_gradient(expected_gae(Vs,lam,pi),run),truth)
                sp=cloud_stats(batches_of(walks,lambda w: gae(w,Vs,lam),pi),truth)['spread']
                rs.append((math.sqrt(b*b+sp*sp),lam,b,sp))
            e,lam,b,sp=min(rs); typ.append(lam)
            mono=all(rs[i][2]>=rs[i+1][2]-1e-12 for i in range(len(rs)-1))
            print(f'   critic seed {seed:2d}: bias at lambda 0 {rs[0][2]:.3f}; smallest error {e:.3f} at lambda {lam:.2f}; bias falls with lambda: {mono}; error at 0 {rs[0][0]:.3f}, 0.95 {rs[19][0]:.3f}, 1 {rs[20][0]:.3f}')
        print(f'   best lambda over critic seeds 1-20: min {min(typ):.2f}, median {sorted(typ)[10]:.2f}, max {max(typ):.2f}')

    w=walks[SHOW]
    print(f'walk {SHOW}: {len(w["moves"])} steps, moves {"".join(ARROWS[a] for a in w["moves"])}, return {returns(w)[0]:.4f}')
    print(f'   deltas (learned critic): {", ".join(f"{v:.3f}" for v in deltas(w,Vc))}')
    print('   first move: ' + '  '.join(f'lambda {lam:g}: {gae(w,Vc,lam)[0]:.4f}' for lam in (0,0.5,0.95,1)) + f'   true A(S, {NAMES[w["moves"][0]]}) = {run["A"][START][w["moves"][0]]:.4f}')
    print(f'   weights (gamma lambda)^l at lambda 0.95: l=5 {(GAMMA*0.95)**5:.3f}, l=10 {(GAMMA*0.95)**10:.3f}, l=20 {(GAMMA*0.95)**20:.3f}; 1/(1 - gamma lambda) = {1/(1-GAMMA*0.95):.2f}; 1/(1 - gamma) = {1/(1-GAMMA):.0f}')
    print(f'   PPO settings gamma 0.99, lambda 0.95: gamma lambda = {0.99*0.95:.4f}, 1/(1 - gamma lambda) = {1/(1-0.99*0.95):.2f}; 1/(1 - gamma) = {1/(1-0.99):.0f}')

    push_svg(f'{out}/push.svg',run)
    lim=(-12,12)
    print(f'   baseline.svg limits {lim}: no-baseline dots outside {sum(1 for e in ests_none if max(abs(e[XC[0]][XC[1]]),abs(e[YC[0]][YC[1]]))>lim[1])}, with V {sum(1 for e in ests_v if max(abs(e[XC[0]][XC[1]]),abs(e[YC[0]][YC[1]]))>lim[1])}')
    baseline_svg(f'{out}/baseline.svg',run,ests_none,ests_v,st_none,st_v,lim)
    r95=rows[19]
    print(f'   lambda.svg dots outside {CLOUD_LIM} at 0.95: {sum(1 for e in r95["ests"] if max(abs(e[XC[0]][XC[1]]),abs(e[YC[0]][YC[1]]))>CLOUD_LIM[1])}; at 1: {sum(1 for e in rows[20]["ests"] if max(abs(e[XC[0]][XC[1]]),abs(e[YC[0]][YC[1]]))>CLOUD_LIM[1])}; at 0: {sum(1 for e in rows[0]["ests"] if max(abs(e[XC[0]][XC[1]]),abs(e[YC[0]][YC[1]]))>CLOUD_LIM[1])}')
    lambda_svg(f'{out}/lambda.svg',run,w,Vc,0.95,r95['ests'],r95['st'],r95['bias'])
    tradeoff_svg(f'{out}/tradeoff.svg',rows,best)
