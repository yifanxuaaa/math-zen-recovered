# Figure for the Bernoulli likelihood note: h(y) = a log y + b log(1 - y) for two
# choices of the weights, each with its single maximum at y = a/(a + b).
import math, sys
from plot import *
h=lambda a,b: (lambda y: a*math.log(y)+b*math.log(1-y))
fig=Figure(440,300,'The Bernoulli log-likelihood for two choices of the weights, with its maximum at a over a plus b')
p=Plot(fig,(46,40,424,262),(0,1),(-6,0)); ys=[i/400 for i in range(1,400)]
fig.o.append('<clipPath id="plot"><rect x="46" y="40" width="378" height="222"/></clipPath><g clip-path="url(#plot)">')
for (a,b),col in (((1,1),LINE),((3,1),GOAL)): p.curve([(y,h(a,b)(y)) for y in ys],col,width=2.2)
fig.o.append('</g>')
p.axis(at=-6,xticks=(0,0.25,0.5,0.75,1),yticks=(-6,-4,-2,0),yaxis=0)
for (a,b),col in (((1,1),LINE),((3,1),GOAL)):
    y=a/(a+b); p.vline(y,-6,h(a,b)(y),col=col); p.dot(y,h(a,b)(y),col=col)
p.label(0.5,h(1,1)(0.5),'a = 1, b = 1',dy=-12,anchor='middle',fill=LINE,weight=600)
p.label(0.75,h(3,1)(0.75),'a = 3, b = 1',dx=-12,dy=22,anchor='end',fill=GOAL,weight=600)
p.label(0.5,-6,'y',dy=34,anchor='middle',halo=False)
fig.title('h(y) = a log y + b log(1 − y)')
fig.save(sys.argv[1]+'/likelihood.svg')
