# Figure for the Verification and the Class NP note: the classes P, NP and EXP,
# nested. The boundary between P and NP is dashed because it may not exist.
# Problems are placed only where their place is known.
import sys
from plot import *
out=sys.argv[1] if len(sys.argv)>1 else '.'

W,H=440,300
fig=Figure(W,H,'The classes P, NP and EXP drawn as nested regions, with P inside NP inside EXP')
o=fig.o
def region(x,y,w,h,col,dash=None,opacity=0.08):
    d=f' stroke-dasharray="{dash}"' if dash else ''
    o.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="18" fill="{col}" fill-opacity="{opacity}" stroke="{col}" stroke-width="1.8"{d}/>')

region(14,14,412,272,MUTED,opacity=0.05)
region(34,58,372,180,LINE,opacity=0.07)
region(54,128,180,92,GOAL,dash='6 4',opacity=0.12)

fig.text(30,40,'EXP',fill=INK,weight=600,size=14,halo=False)
fig.text(84,40,'time 2 to a polynomial; contains NP (Theorem 3)',halo=False)
fig.text(50,84,'NP',fill=LINE,weight=600,size=14,halo=False)
fig.text(84,84,'SAT, HAMILTONIAN-CYCLE',fill=INK,halo=False)
fig.text(84,102,'have verifiers; not known to be in P',halo=False)
fig.text(70,152,'P',fill=GOAL,weight=600,size=14,halo=False)
fig.text(70,176,'PATH',fill=INK,halo=False)
fig.text(70,196,'COMPOSITES',fill=INK,halo=False)
fig.text(250,160,'P ⊆ NP (Theorem 1)',fill=INK,halo=False)
fig.text(250,180,'is the dashed line',halo=False)
fig.text(250,198,'really there?',halo=False)
fig.text(30,264,'P ≠ EXP is known, so at least one inclusion is strict.',halo=False)
fig.save(out+'/classes.svg')
