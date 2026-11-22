# Figures for the NP-intermediate problems note: the inside of NP if P != NP,
# and the language of Ladner's theorem, which agrees with SAT on some input
# lengths and is empty on others.
import sys
from plot import *

def ellipse(fig,cx,cy,rx,ry,stroke,fill=None,opacity=0.14,width=1.6,dash=None):
    f=f'fill="{fill}" fill-opacity="{opacity}"' if fill else 'fill="none"'
    d=f' stroke-dasharray="{dash}"' if dash else ''
    fig.o.append(f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" {f} stroke="{stroke}" stroke-width="{width}"{d}/>')

def rect(fig,x,y,w,h,stroke,fill,opacity,dash=None):
    d=f' stroke-dasharray="{dash}"' if dash else ''
    fig.o.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="3" fill="{fill}" fill-opacity="{opacity}" stroke="{stroke}" stroke-width="1.4"{d}/>')

# The inside of NP, if P != NP: P on the left, the NP-complete languages on the
# right, and between them the NP-intermediate ones, which Ladner's theorem
# says exist. The three candidates are drawn with question marks.
fig=Figure(440,290,'The inside of NP if P is not NP: P, the NP-complete languages, and the NP-intermediate languages between them')
fig.title('Inside NP, if P ≠ NP')
ellipse(fig,220,158,212,112,INK,width=1.4)
fig.text(220,66,'NP',anchor='middle',fill=INK,weight=600,size=13,halo=False)
ellipse(fig,88,158,62,62,GOAL,fill=GOAL)
fig.text(88,148,'P',anchor='middle',fill=GOAL,weight=600,size=13,halo=False)
fig.text(88,168,'PATH',anchor='middle',halo=False)
ellipse(fig,352,158,62,62,LINE,fill=LINE)
fig.text(352,140,'NP-complete',anchor='middle',fill=LINE,weight=600,halo=False)
fig.text(352,160,'SAT, CLIQUE,',anchor='middle',halo=False)
fig.text(352,176,'TSP, …',anchor='middle',halo=False)
fig.text(220,106,'NP-intermediate',anchor='middle',fill=INK,weight=600,halo=False)
fig.o.append(f'<circle cx="160" cy="128" r="4" fill="{INK}"/>')
fig.text(169,132,'Ladner’s language',fill=INK,halo=False)
fig.text(220,162,'candidates, not proved:',anchor='middle',halo=False)
for k,t in enumerate(('factoring ?','graph isomorphism ?','MCSP ?')):
    fig.text(220,182+17*k,t,anchor='middle',fill=INK,halo=False)
fig.save(sys.argv[1]+'/map.svg')

# Ladner's language L = { x in SAT : the stage s(|x|) is odd }. Along the
# input lengths, odd stages copy SAT and even stages leave L empty; each stage
# lasts until it has defeated one machine M_i or one reduction f_i.
fig=Figure(440,236,'Ladner’s language along the input lengths: blocks where it agrees with SAT alternate with blocks where it is empty, and each block ends once it has defeated one machine or one reduction')
fig.title('Ladner’s language, length by length')
x=20; y=50; h=40
stages=[(62,'SAT','M₁'),(76,'∅','f₁'),(96,'SAT','M₂'),(120,'∅','f₂')]
for k,(w,inside,beaten) in enumerate(stages):
    sat=inside=='SAT'
    rect(fig,x,y,w,h,GOAL if sat else LINE,GOAL if sat else LINE,0.18 if sat else 0.06,dash=None if sat else '4 3')
    fig.text(x+w/2,y+25,inside,anchor='middle',fill=GOAL if sat else LINE,weight=600,halo=False)
    fig.text(x+w/2,y+h+18,f'stage {k+1}',anchor='middle',fill=INK,halo=False)
    fig.text(x+w/2,y+h+34,f'beats {beaten}',anchor='middle',halo=False)
    x+=w
fig.text(x+20,y+25,'…',anchor='middle',fill=INK,weight=600,halo=False)
fig.o.append(f'<line x1="20" y1="{y+h+52}" x2="420" y2="{y+h+52}" stroke="{MUTED}" stroke-width="1" marker-end="url(#arrow)"/>')
fig.o.insert(2,f'<defs><marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M2 1L8 5L2 9" fill="none" stroke="{MUTED}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker></defs>')
fig.text(420,y+h+68,'input length n',anchor='end',halo=False)
rect(fig,20,y+h+86,16,12,GOAL,GOAL,0.18)
fig.text(44,y+h+96,'L contains exactly the satisfiable formulas of these lengths',fill=INK,halo=False)
rect(fig,20,y+h+106,16,12,LINE,LINE,0.06,dash='4 3')
fig.text(44,y+h+116,'L contains no string of these lengths',fill=INK,halo=False)
fig.save(sys.argv[1]+'/holes.svg')
