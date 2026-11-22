# Figures for the GAN paper page.
# duel.svg: the opening picture, Red Claude (the generator) and Blue Claude (the
#   discriminator) mid-game. assets/duel.js is its moving version.
# run.svg: three moments of an idealized training run in one dimension, the one
#   that assets/run.js animates. The data is N(1.3, 0.6²), the generator is
#   G(z) = mu + sd z, each round sets the discriminator to its optimum and then
#   moves the generator one gradient step.
# stall.svg: the same run from a far start, with each of the two generator
#   losses. run.js shows it when its switches are set that way.
import math, sys
from plot import *
from characters import character, picture
RED='#c34f4b'; BLUE='#3275b4'
MU_D,SD_D=1.3,0.6; NEAR=(-1.4,0.9); FAR=(-3.2,0.6); RATE=(1.4,0.5); CAP=(0.9,0.5); ROUNDS=15
def logit(x,mu,sd): return math.log(sd/SD_D)-(x-MU_D)**2/(2*SD_D**2)+(x-mu)**2/(2*sd**2)
def sigmoid(s): return 1/(1+math.exp(-max(-50,min(50,s))))
def capped(step,cap): return max(-cap,min(cap,step))
# One run: the generator after each round. loss is 'first' for log(1 - D(G(z)))
# and 'second' for the paper's replacement, -log D(G(z)). A step is capped, as in run.js.
def run(start,loss='first'):
    Z=[-5+10*i/200 for i in range(201)]; w=[normal(z)*0.05 for z in Z]
    mu,sd=start; out=[(mu,sd)]
    for r in range(ROUNDS):
        gm=gs=0
        for z,wz in zip(Z,w):
            x=mu+sd*z; d=sigmoid(logit(x,mu,sd))
            g=-(d if loss=='first' else 1-d)*(-(x-MU_D)/SD_D**2+(x-mu)/sd**2)
            gm+=wz*g; gs+=wz*g*sd*z
        mu+=capped(-RATE[0]*gm,CAP[0]); sd=math.exp(math.log(sd)+capped(-RATE[1]*gs,CAP[1])); out.append((mu,sd))
    return out

# Three moments, one under the other. Each row: the generator (mu, sd), whether
# the discriminator is still untrained, the row's name, and its labels.
def moments(fname,title,alt,rows):
    fig=Figure(340,310,alt)
    xs=grid(-4.5,4.5,270)
    for n,((mu,sd),untrained,name,labels) in enumerate(rows):
        y0=44+86*n
        p=Plot(fig,(16,y0,324,y0+62),(-4.5,4.5),(0,0.72))
        d=Plot(fig,(16,y0,324,y0+62),(-4.5,4.5),(0,1.05))
        p.area([(x,normal(x,mu,sd)) for x in xs],RED,opacity=0.14)
        d.hline(0.5,col=RULE,dash='2 3',width=1)
        # D is drawn only where there is data or samples: elsewhere its value does not matter
        seen=[x for x in xs if normal(x,MU_D,SD_D)+normal(x,mu,sd)>0.004]
        d.curve([(x,0.5 if untrained else sigmoid(logit(x,mu,sd))) for x in seen],BLUE,width=1.8)
        p.curve([(x,normal(x,MU_D,SD_D)) for x in xs],INK,width=1.6,dash='5 4')
        p.curve([(x,normal(x,mu,sd)) for x in xs],RED)
        p.axis()
        fig.text(16,y0-6,name,fill=INK,weight=600)
        labels(p,d,mu,seen)
    fig.title(title)
    fig.save(fname)

def training(fname):
    states=run(NEAR); print(' '.join(f'({m:.2f},{s:.2f})' for m,s in states))
    def first(p,d,mu,seen): p.label(MU_D,0.66,'data',dx=30,fill=INK); p.label(mu,0.45,'samples of G',dx=-38,dy=-4,anchor='end',fill=RED); d.label(seen[-1],0.5,'D = ½',dx=8,dy=-6,fill=BLUE)
    def second(p,d,mu,seen): d.label(MU_D,1.0,'D',dx=34,dy=8,fill=BLUE)
    def third(p,d,mu,seen): d.label(seen[0],0.5,'D = ½ again',dx=-8,dy=4,anchor='end',fill=BLUE)
    moments(fname,'One training run','Three moments of training in one dimension: the generator distribution moves onto the data distribution, and the discriminator ends at one half everywhere',
        ((states[0],True,'start',first),(states[4],False,'after 4 rounds',second),(states[ROUNDS],False,f'after {ROUNDS} rounds',third)))

# stall.svg: the same run from a far start, where the two problems show.
def stall(fname):
    stuck=run(FAR); moved=run(FAR,'second'); print('far:',stuck[-1],moved[-1])
    def first(p,d,mu,seen): p.label(MU_D,0.66,'data',dx=30,fill=INK); p.label(mu,0.54,'samples of G',dx=30,fill=RED); d.label(seen[-1],0.5,'D = ½',dx=8,dy=-6,fill=BLUE)
    def second(p,d,mu,seen): d.label(MU_D,1.0,'D',dx=34,dy=8,fill=BLUE)
    def third(p,d,mu,seen): d.label(seen[0],0.5,'D = ½',dx=-8,dy=4,anchor='end',fill=BLUE)
    moments(fname,'A far start','The same training run started far from the data. With the loss log of one minus D the samples have not moved after fifteen rounds. With the loss log D they have reached the data.',
        ((FAR,True,'start, far from the data',first),(stuck[ROUNDS],False,f'after {ROUNDS} rounds with loss log(1 − D): not moved',second),(moved[ROUNDS],False,f'after {ROUNDS} rounds with loss log D: on the data',third)))

def duel(fname):
    fig=Figure(680,300,'Red Claude, the generator, paints a fake picture. Blue Claude, the discriminator, inspects it and says how sure it is that the picture is fake. Between them are the fake and a real picture, and one score that Blue pushes up and Red pulls down.')
    o=fig.o
    character(o,96,206,11,RED,'brush',1,2); character(o,584,206,11,BLUE,'lens',-1,2)
    for x,name,role in ((108,'Red Claude','the generator: fakes the picture'),(572,'Blue Claude','the discriminator: detects the fake')):
        fig.text(x,236,name,anchor='middle',fill=INK,weight=600,size=15,halo=False); fig.text(x,256,role,anchor='middle',size=13,halo=False)
    o.append(f'<rect x="470" y="22" width="190" height="38" rx="14" fill="{PAPER}" stroke="{BLUE}"/>'); fig.text(565,46,'“Fake, I think. 80%.”',anchor='middle',fill=INK,size=14,halo=False)
    o.append(f'<rect x="30" y="22" width="170" height="38" rx="14" fill="{PAPER}" stroke="{RED}"/>'); fig.text(115,46,'“How about this one?”',anchor='middle',fill=INK,size=14,halo=False)
    picture(o,252,84,78,0.21,RED); picture(o,350,84,78,0,MUTED)
    fig.text(291,188,'Red’s fake',anchor='middle',size=13,halo=False); fig.text(389,188,'a real one',anchor='middle',size=13,halo=False)
    o.append(f'<line x1="232" y1="252" x2="448" y2="252" stroke="{RULE}" stroke-width="6" stroke-linecap="round"/><line x1="340" y1="244" x2="340" y2="260" stroke="{MUTED}"/><circle cx="405" cy="252" r="8" fill="{PAPER}" stroke="{INK}" stroke-width="1.6"/>')
    fig.text(340,236,'one score',anchor='middle',size=13,halo=False)
    fig.text(232,280,'Red fools Blue',fill=RED,size=13,halo=False); fig.text(448,280,'Blue catches Red',anchor='end',fill=BLUE,size=13,halo=False)
    fig.save(fname)

out=sys.argv[1]; duel(out+'/duel.svg'); training(out+'/run.svg'); stall(out+'/stall.svg')
