# Figure for the KL divergence note: P = N(0, 1) and Q = N(1, 1.5²), and below
# them the integrand P log(P/Q), whose positive area outweighs its negative area.
import math, sys
from plot import *
P=lambda x: normal(x,0,1); Q=lambda x: normal(x,1,1.5)
g=lambda x: P(x)*math.log(P(x)/Q(x))
xs=grid(-4,6,400)
pos=integral(lambda x: max(g(x),0),-10,12); neg=integral(lambda x: min(g(x),0),-10,12)
rev=integral(lambda x: Q(x)*math.log(Q(x)/P(x)),-14,16)
print(f'positive {pos:.3f}  negative {neg:.3f}  D(P||Q) {pos+neg:.4f}  D(Q||P) {rev:.4f}')

fig=Figure(440,300,'Two densities P and Q, and the integrand of the KL divergence from P to Q')
top=Plot(fig,(30,30,420,116),(-4,6),(0,0.45))
top.area([(x,P(x)) for x in xs],GOAL,opacity=0.10)
top.curve([(x,Q(x)) for x in xs],LINE); top.curve([(x,P(x)) for x in xs],GOAL)
top.axis(xticks=range(-4,7,2))
top.label(-0.75,0.33,'P',dx=-8,fill=GOAL,weight=600); top.label(2.9,0.15,'Q',dx=8,fill=LINE,weight=600)
fig.title('Densities')

bot=Plot(fig,(30,168,420,286),(-4,6),(-0.09,0.27))
# split the integrand where it changes sign, so that each piece is one colour
runs=[]; cur=[]
for x in xs:
    y=g(x)
    if cur and (y>=0)!=(cur[-1][1]>=0): runs.append(cur); cur=[]
    cur.append((x,y))
runs.append(cur)
for run in runs: bot.area(run,GOAL if run[len(run)//2][1]>=0 else LINE,opacity=0.3)
bot.curve([(x,g(x)) for x in xs],INK,width=1.6)
bot.axis()
bot.label(-1.1,0.1,f'+{pos:.2f}',dx=-8,anchor='end',fill=GOAL,weight=600)
bot.label(2.7,-0.045,f'−{abs(neg):.2f}',dx=8,dy=4,fill=LINE,weight=600)
fig.title('Integrand P(x) log P(x)/Q(x)',y=158)
fig.save(sys.argv[1]+'/integrand.svg')
