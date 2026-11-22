# Figures and numbers for the note on gradient descent with momentum.
#
# Momentum, in the note's convention: m_t = beta m_{t-1} + eta g_t (m_{-1} = 0),
# theta_{t+1} = theta_t - m_t. beta = 0 is plain gradient descent.
#   ball.svg     the author's picture of a ball rolling over a bump, computed: a
#                loss of one parameter with a shallow dip and a deeper valley
#                behind a bump; plain gradient descent stops in the dip,
#                momentum (beta = 0.9) rolls over the bump
#   weights.svg  the weight of a gradient k steps old in m, beta^k, for beta = 0.9:
#                on a steady slope they add up to 1/(1 - beta), on a slope that
#                flips sign every step to 1/(1 + beta)
#   race.svg     the plain version of race.js: the long valley of the Training
#                series, f = 1/2 (x^2 + 25 y^2) from (-4, 1) with eta = 0.07,
#                plain gradient descent against momentum with beta = 0.5 and 0.9,
#                and the loss against the step
# It also prints the numbers of the note's table.
import math, sys
from plot import *

BLUE='#3275b4'            # --color-plot-blue, momentum
LAMS=(1.0,25.0); ETA=0.07; X0=(-4.0,1.0)
STEPS=200                 # steps that race.js runs at most

def f(p): return 0.5*(LAMS[0]*p[0]**2+LAMS[1]*p[1]**2)
def walk(beta,n=STEPS,eta=ETA):
    p=X0; m=(0.0,0.0); out=[p]
    for _ in range(n):
        g=(LAMS[0]*p[0],LAMS[1]*p[1])
        m=(beta*m[0]+eta*g[0],beta*m[1]+eta*g[1])
        p=(p[0]-m[0],p[1]-m[1]); out.append(p)
    return out
D0=math.hypot(*X0)
def to_one_percent(pts):
    """the first step after which the point stays within 1% of the start's distance"""
    return max(i for i,q in enumerate(pts) if math.hypot(*q)>0.01*D0)+1

# --- the numbers --------------------------------------------------------------
print('beta | steady eta/(1-beta) | flip-flop eta/(1+beta) | max |y| from step 10 | overshoot max x | steps to 1%')
for beta in (0,0.3,0.5,0.6,0.7,0.8,0.9,0.95):
    w=walk(beta,600)
    print(f'{beta:.2f} | {ETA/(1-beta):.3f} | {ETA/(1+beta):.3f} | {max(abs(q[1]) for q in w[10:]):.3f} | {max(0,max(q[0] for q in w)):.2f} | {to_one_percent(w)}'
          f'   (swing factor sqrt(beta) = {math.sqrt(beta):.3f}, ln(0.01)/ln = {math.log(0.01)/math.log(math.sqrt(beta)) if beta>0 else 0:.0f})')
print('largest |y| on any path:',max(abs(q[1]) for b in (0,0.5,0.9,0.95) for q in walk(b,600)))
for beta in (0.5,0.9):
    print(f'noise in m relative to its steady value, beta={beta}: {math.sqrt((1-beta)/(1+beta)):.3f}, like a batch {(1+beta)/(1-beta):.0f} times larger')

# --- ball.svg -----------------------------------------------------------------
def L(w): return 2.6*math.exp(-w/1.3)+0.04*(w-8.6)**2-0.35*math.exp(-(w-5.2)**2/0.35)+0.35*math.exp(-(w-6.5)**2/0.3)
def dL(w,h=1e-6): return (L(w+h)-L(w-h))/(2*h)
def roll(beta,eta=0.1,n=200,w=0.3):
    m=0.0; ws=[w]
    for _ in range(n):
        m=beta*m+eta*dL(w); w-=m; ws.append(w)
    return ws
gd=roll(0.0); mo=roll(0.9)
print(f'ball: plain GD ends at w = {gd[-1]:.2f}, momentum at w = {mo[-1]:.2f}, after reaching w = {max(mo):.2f}')
print('ball: momentum with beta = 0.8 ends at', f'{roll(0.8)[-1]:.2f}')

fig=Figure(340,274,'A loss of one parameter w with a shallow dip and a deeper valley behind a small bump. Plain gradient descent stops in the dip; with momentum the ball rolls over the bump into the deeper valley.')
p=Plot(fig,(16,34,328,214),(0,11.2),(-0.25,5.6))
p.axis(at=-0.25)
p.curve([(w,L(w)) for w in grid(0,11.2,300)],INK,width=2.2)
for w in gd[:60:2]: fig.o.append(f'<circle cx="{p.X(w):.1f}" cy="{p.Y(L(w)):.1f}" r="2.6" fill="{MUTED}"/>')
for w in mo[:60]: fig.o.append(f'<circle cx="{p.X(w):.1f}" cy="{p.Y(L(w)):.1f}" r="4" fill="none" stroke="{BLUE}" stroke-width="1.2"/>')
def ball(w,col):
    """a ball resting at the bottom of a dip, where the curve is flat"""
    r=9; fig.o.append(f'<circle cx="{p.X(w):.1f}" cy="{p.Y(L(w))-r:.1f}" r="{r}" fill="{col}" stroke="{INK}" stroke-width="1.2"/>')
ball(gd[-1],MUTED); ball(mo[-1],BLUE)
p.label(gd[-1],L(gd[-1]),'stops in the dip',dx=-14,dy=-16,anchor='end',fill=MUTED,weight=600)
p.label(mo[-1],L(mo[-1]),'rolls over the bump',dx=4,dy=-36,anchor='middle',fill=BLUE,weight=600)
p.label(0.3,L(0.3),'start',dx=12,dy=4,fill=INK)
p.label(11.2,-0.25,'parameter w',dy=16,anchor='end',halo=False)
fig.title('Rolling over a bump')
fig.text(12,252,'● plain gradient descent, every second step',fill=MUTED,halo=False)
fig.text(12,268,'○ momentum, β = 0.9, every step (both η = 0.1)',fill=BLUE,halo=False)
fig.save(sys.argv[1]+'/ball.svg')

# --- weights.svg --------------------------------------------------------------
BETA=0.9; K=30
fig=Figure(340,300,'The weight of a gradient k steps old in the momentum m is beta^k. With beta = 0.9 the weights add up to 10 on a steady slope, and to about 0.53 when the slope flips sign every step.')
def bars(box,sign,yr,text):
    q=Plot(fig,box,(-0.7,K-0.3),yr)
    q.hline(0,col=MUTED,dash=None,width=1)
    for k in range(K):
        v=BETA**k*(sign**k)
        y0,y1=q.Y(0),q.Y(v); top=min(y0,y1); h=abs(y1-y0)
        fig.o.append(f'<rect x="{q.X(k)-3.2:.1f}" y="{top:.1f}" width="6.4" height="{max(h,0.6):.1f}" fill="{BLUE}" fill-opacity="{0.9 if v>0 else 0.55}"/>')
    fig.text(box[0],box[1]-8,text,fill=INK,weight=600,halo=False)
    return q
q=bars((16,58,328,118),1,(0,1),'Steady slope: 1 + β + β² + … = 1/(1 − β) = 10')
q=bars((16,170,328,262),-1,(-1,1),'Flip-flopping slope: 1 − β + β² − … = 1/(1 + β) ≈ 0.53')
for k in (0,10,20):
    fig.text(q.X(k),280,str(k),anchor='middle',halo=False)
fig.text(328,280,'steps ago',anchor='end',halo=False)
fig.title('Weights of past gradients in m, β = 0.9')
fig.save(sys.argv[1]+'/weights.svg')

# --- race.svg -----------------------------------------------------------------
# The frames of race.js. The valley is drawn for x in [-5, 3], wider than the
# series' [-5, 1], so that the overshoot of a large beta stays in view.
VBOX=(12,34,328,0); VXR=(-5.0,3.0)
SC=(VBOX[2]-VBOX[0])/(VXR[1]-VXR[0])
VBOX=(12,34,328,round(34+3.2*SC,1)); VYR=(-1.6,1.6)
LBOX=(46,VBOX[3]+52,328,VBOX[3]+172)
fig=Figure(340,round(LBOX[3]+46),'Plain gradient descent and momentum with beta = 0.5 and 0.9 on the long valley f = (x^2 + 25 y^2)/2, and their loss against the step on a log scale')
p=Plot(fig,VBOX,VXR,VYR)
fig.o.append(f'<rect x="{VBOX[0]}" y="{VBOX[1]}" width="{VBOX[2]-VBOX[0]}" height="{VBOX[3]-VBOX[1]}" fill="none" stroke="{RULE}" stroke-width="1"/>')
fig.o.append(f'<clipPath id="rv"><rect x="{VBOX[0]}" y="{VBOX[1]}" width="{VBOX[2]-VBOX[0]}" height="{VBOX[3]-VBOX[1]}"/></clipPath><g clip-path="url(#rv)">')
for a in (1,2,3,4,5,6,7,8):
    p.curve([(a*math.cos(t),a/5*math.sin(t)) for t in grid(0,2*math.pi,160)],RULE,width=1.1)
runs=[(0.0,MUTED,1.6,None),(0.9,BLUE,1.2,'4 3'),(0.5,BLUE,2,None)]
for beta,col,width,dash in runs: p.curve(walk(beta,120),col,width=width,dash=dash)
fig.o.append('</g>')
p.dot(*X0,col=PAPER,r=4.5); p.dot(0,0,col=GOAL,r=3)
p.label(*X0,'θ₀',dx=-8,dy=16,anchor='end',fill=INK,weight=600)
over=max(q[0] for q in walk(0.9))
p.label(over,0,'β = 0.9 overshoots',dx=-4,dy=-30,anchor='end',fill=BLUE)
fig.title('The long valley, η = 0.07')
q=Plot(fig,LBOX,(0,STEPS),(-4,2))
fig.o.append(f'<clipPath id="rl"><rect x="{LBOX[0]}" y="{LBOX[1]-2}" width="{LBOX[2]-LBOX[0]}" height="{LBOX[3]-LBOX[1]+2}"/></clipPath>')
q.axis(at=-4,xticks=(0,50,100,150,200),yticks=(-4,-2,0,2),fmt='{:g}',yaxis=0)
fig.o.append('<g clip-path="url(#rl)">')
for beta,col,width,dash in runs:
    q.curve([(t,math.log10(max(1e-9,f(pt)))) for t,pt in enumerate(walk(beta))],col,width=width,dash=dash)
fig.o.append('</g>')
fig.text(LBOX[0]-30,LBOX[1]-14,'log₁₀ f',halo=False)
q.label(200,-4,'step',dy=30,anchor='end',halo=False)
fig.text(VBOX[0],LBOX[1]-28,'Loss against the step',fill=INK,weight=600,size=13,halo=False)
fig.text(12,LBOX[3]+44,'Grey: plain GD. Blue: momentum β = 0.5; dashed: β = 0.9',halo=False)
fig.save(sys.argv[1]+'/race.svg')
