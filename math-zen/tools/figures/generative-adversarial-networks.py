# Figures for the GAN paper page: the two models and how they are wired
# (game.svg), and three moments of an idealized training run in one dimension
# (game-training.svg). The run is the same one that assets/game.js animates:
# the data is N(1.3, 0.6²), the generator is G(z) = mu + sd z, each round sets
# the discriminator to its optimum and then moves the generator one gradient step.
import math, sys
from plot import *
MU_D,SD_D=1.3,0.6; START=(-1.4,0.9); RATE=(1.4,0.5); ROUNDS=15
def logit(x,mu,sd): return math.log(sd/SD_D)-(x-MU_D)**2/(2*SD_D**2)+(x-mu)**2/(2*sd**2)
def sigmoid(s): return 1/(1+math.exp(-max(-50,min(50,s))))
def run():
    Z=[-5+10*i/200 for i in range(201)]; w=[normal(z)*0.05 for z in Z]
    mu,sd=START; out=[(mu,sd)]
    for r in range(ROUNDS):
        gm=gs=0
        for z,wz in zip(Z,w):
            x=mu+sd*z; g=-sigmoid(logit(x,mu,sd))*(-(x-MU_D)/SD_D**2+(x-mu)/sd**2)
            gm+=wz*g; gs+=wz*g*sd*z
        mu-=RATE[0]*gm; sd=math.exp(math.log(sd)-RATE[1]*gs); out.append((mu,sd))
    return out
states=run(); print(' '.join(f'({m:.2f},{s:.2f})' for m,s in states))

def arrow(o,pts,col,dash=False,mid='am'):
    d='M'+'L'.join(f'{x} {y}' for x,y in pts)
    o.append(f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{1.5 if dash else 1.8}" stroke-linejoin="round"'+(' stroke-dasharray="5 4"' if dash else '')+f' marker-end="url(#{mid})"/>')
def box(o,x,y,w,h,col,lines,tint=0.1):
    o.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="8" fill="{col}" fill-opacity="{tint}" stroke="{col}" stroke-width="1.8"/>')
    for i,(t,weight,fill) in enumerate(lines):
        o.append(f'<text x="{x+w/2}" y="{y+h/2+4+(i-(len(lines)-1)/2)*15:.1f}" text-anchor="middle" fill="{fill}"'+(f' font-weight="{weight}"' if weight else '')+f'>{t}</text>')

def models(fname):
    fig=Figure(340,310,'The two models of a GAN: noise goes through the generator to make a fake sample; the discriminator receives fake and real samples and outputs the probability that a sample is real; its answer trains both networks')
    o=fig.o
    o.append('<defs>'+''.join(f'<marker id="{i}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M2 1L8 5L2 9" fill="none" stroke="{c}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker>' for i,c in (('am',MUTED),('ag',GOAL),('al',LINE)))+'</defs>')
    arrow(o,[(78,84),(110,84)],MUTED); arrow(o,[(208,84),(274,84),(274,148)],MUTED); arrow(o,[(98,182),(220,182)],MUTED); arrow(o,[(262,214),(262,250)],MUTED)
    arrow(o,[(240,150),(240,130),(160,130),(160,116)],GOAL,dash=True,mid='ag'); arrow(o,[(292,250),(292,218)],LINE,dash=True,mid='al')
    box(o,14,64,64,40,MUTED,[('noise z',None,INK)],tint=0.06)
    box(o,112,54,96,60,GOAL,[('Generator',600,INK),('G',600,GOAL)])
    box(o,14,162,84,40,MUTED,[('data',None,INK)],tint=0.06)
    box(o,222,150,104,64,LINE,[('Discriminator',600,INK),('D',600,LINE)])
    fig.text(241,76,'fake G(z)',anchor='middle'); fig.text(160,174,'real x',anchor='middle')
    fig.text(274,268,'D(x): probability real',anchor='middle')
    fig.text(150,146,'trains G',anchor='end',fill=GOAL); fig.text(300,238,'trains D',fill=LINE)
    fig.title('The two models')
    fig.save(fname)

def training(fname):
    fig=Figure(340,310,'Three moments of training in one dimension: the generator distribution moves onto the data distribution, and the discriminator ends at one half everywhere')
    xs=grid(-4.5,4.5,270); rows=((0,'start'),(4,'after 4 rounds'),(ROUNDS,f'after {ROUNDS} rounds'))
    for n,(r,name) in enumerate(rows):
        y0=44+86*n; mu,sd=states[r]
        p=Plot(fig,(16,y0,324,y0+62),(-4.5,4.5),(0,0.72))
        d=Plot(fig,(16,y0,324,y0+62),(-4.5,4.5),(0,1.05))
        p.area([(x,normal(x,mu,sd)) for x in xs],GOAL,opacity=0.14)
        d.hline(0.5,col=RULE,dash='2 3',width=1)
        # D is drawn only where there is data or samples: elsewhere its value does not matter
        seen=[x for x in xs if normal(x,MU_D,SD_D)+normal(x,mu,sd)>0.004]
        d.curve([(x,0.5 if r==0 else sigmoid(logit(x,mu,sd))) for x in seen],LINE,width=1.8)
        p.curve([(x,normal(x,MU_D,SD_D)) for x in xs],INK,width=1.6,dash='5 4')
        p.curve([(x,normal(x,mu,sd)) for x in xs],GOAL)
        p.axis()
        fig.text(16,y0-6,name,fill=INK,weight=600)
        if n==0:
            p.label(MU_D,0.66,'data',dx=30,fill=INK); p.label(mu,0.45,'samples of G',dx=-38,dy=-4,anchor='end',fill=GOAL); d.label(seen[-1],0.5,'D = ½',dx=8,dy=-6,fill=LINE)
        if n==1: d.label(MU_D,1.0,'D',dx=34,dy=8,fill=LINE)
        if n==2: d.label(seen[-1],0.5,'D = ½ again',dx=8,dy=4,fill=LINE)
    fig.title('What training does to them')
    fig.save(fname)

out=sys.argv[1]; models(out+'/game.svg'); training(out+'/game-training.svg')
