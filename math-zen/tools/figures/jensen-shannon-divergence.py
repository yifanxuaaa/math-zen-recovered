# Figures for the JS divergence note: P, Q and their mixture M, and the JS
# divergence between N(0, 1) and N(d, 1) as d grows, which levels off at log 2.
import math, sys
from plot import *
def js(d):
    P=lambda x: normal(x,0,1); Q=lambda x: normal(x,d,1); M=lambda x: (P(x)+Q(x))/2
    kl=lambda A: integral(lambda x: A(x)*math.log(A(x)/M(x)) if A(x)>1e-300 else 0.0,-12,d+12,6000)
    return (kl(P)+kl(Q))/2
print('  '.join(f'd={d}: {js(d):.3f}' for d in (0,1,2,4,6,8)),f' log 2 = {math.log(2):.3f}')

fig=Figure(340,300,'Two densities P and Q and their mixture M')
p=Plot(fig,(24,50,318,262),(-4,7),(0,0.45)); xs=grid(-4,7,330)
P=lambda x: normal(x,0,1); Q=lambda x: normal(x,3,1)
p.area([(x,(P(x)+Q(x))/2) for x in xs],MUTED,opacity=0.14)
p.curve([(x,P(x)) for x in xs],GOAL); p.curve([(x,Q(x)) for x in xs],LINE)
p.curve([(x,(P(x)+Q(x))/2) for x in xs],INK,width=1.6,dash='5 4')
p.axis(xticks=range(-4,8,2))
p.label(0,0.4,'P',dy=-8,anchor='middle',fill=GOAL,weight=600); p.label(3,0.4,'Q',dy=-8,anchor='middle',fill=LINE,weight=600)
p.label(1.5,0.05,'M = (P + Q)/2',anchor='middle',fill=INK)
fig.title('Each is compared with the mixture')
fig.save(sys.argv[1]+'/mixture.svg')

fig=Figure(340,300,'The JS divergence between two normal distributions as their means move apart')
p=Plot(fig,(44,60,322,262),(0,8),(0,0.8)); ds=grid(0,8,64)
p.hline(math.log(2),col=LINE)
p.curve([(d,js(d)) for d in ds],GOAL,width=2.4)
p.axis(xticks=range(0,9,2),yticks=(0,0.2,0.4,0.6),yaxis=0)
for d in (1,2,4,8): p.dot(d,js(d),r=4.5)
p.label(8,math.log(2),'log 2 ≈ 0.693',dy=-8,anchor='end',fill=LINE,weight=600)
p.label(4,0,'distance d between the means',dy=36,anchor='middle',halo=False)
fig.title('JS divergence of N(0, 1) and N(d, 1)')
fig.save(sys.argv[1]+'/saturation.svg')
