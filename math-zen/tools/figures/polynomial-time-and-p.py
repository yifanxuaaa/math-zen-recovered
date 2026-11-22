# Figure for the Polynomial Time and the Class P note: running times n^2, n^3
# and 2^n on log-log axes, with a budget of 10^12 steps and a machine 1000 times
# faster (10^15 steps). A polynomial is a straight line whose slope is its
# degree; 2^n is a wall. The marks are the largest n that fits each budget.
import math, sys
from plot import *
out=sys.argv[1] if len(sys.argv)>1 else '.'

W,H=440,320
fig=Figure(W,H,'Running times n squared, n cubed and 2 to the n on logarithmic axes, with the largest input that fits in 10^12 and in 10^15 steps')
pl=Plot(fig,(52,34,420,272),(0,8),(0,18))
SUP=str.maketrans('0123456789','⁰¹²³⁴⁵⁶⁷⁸⁹')
pow10=lambda k: '1' if k==0 else ('10' if k==1 else '10'+str(k).translate(SUP))
# axes with powers of ten as labels
o=fig.o
o.append(f'<line x1="{pl.x0}" y1="{pl.y1}" x2="{pl.x1}" y2="{pl.y1}" stroke="{MUTED}" stroke-width="1"/>')
o.append(f'<line x1="{pl.x0}" y1="{pl.y0}" x2="{pl.x0}" y2="{pl.y1}" stroke="{MUTED}" stroke-width="1"/>')
for k in range(0,9):
    o.append(f'<line x1="{pl.X(k):.1f}" y1="{pl.y1}" x2="{pl.X(k):.1f}" y2="{pl.y1+4}" stroke="{MUTED}" stroke-width="1"/>')
    fig.text(pl.X(k),pl.y1+17,pow10(k),anchor='middle',halo=False)
for k in range(0,19,3):
    o.append(f'<line x1="{pl.x0-4}" y1="{pl.Y(k):.1f}" x2="{pl.x0}" y2="{pl.Y(k):.1f}" stroke="{MUTED}" stroke-width="1"/>')
    fig.text(pl.x0-7,pl.Y(k)+4,pow10(k),anchor='end',halo=False)
fig.text((pl.x0+pl.x1)/2,H-8,'input size n',anchor='middle',halo=False)
fig.text(12,20,'steps',fill=INK,weight=600,size=13,halo=False)

budgets=[(12,'10¹² steps'),(15,'10¹⁵ steps')]
for b,name in budgets:
    pl.hline(b,col=MUTED)
    pl.label(0,b,name,dx=4,dy=-6)

xs=[i/100 for i in range(0,801)]
pl.curve([(x,2*x) for x in xs if 2*x<=18],GOAL)
pl.curve([(x,3*x) for x in xs if 3*x<=18],GOAL,dash='7 4')
ex=[x for x in xs if 10**x*math.log10(2)<=18]
pl.curve([(x,10**x*math.log10(2)) for x in ex],LINE)
pl.label(5.2,10.4,'n²',dx=2,dy=14,fill=GOAL,weight=600)
pl.label(3.9,12.6,'n³',dx=-14,fill=GOAL,weight=600)
pl.label(1.4,7.5,'2ⁿ',dx=8,fill=LINE,weight=600)

# the largest n inside each budget, and how far the faster machine moves it
for b,_ in budgets:
    for x,col in ((b/2,GOAL),(b/3,GOAL),(math.log10(b/math.log10(2)),LINE)):
        pl.dot(x,b,col=col,r=4)
n2=(10**6,10**7.5); n3=(10**4,10**5); ne=(math.floor(12/math.log10(2)),math.floor(15/math.log10(2)))
print(f'largest n for 10^12 / 10^15 steps: n^2 {n2[0]:.0f} / {n2[1]:.0f}, n^3 {n3[0]:.0f} / {n3[1]:.0f}, 2^n {ne[0]} / {ne[1]}')
fig.save(out+'/growth.svg')
