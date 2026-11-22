# Figure for the Cook–Levin note.
#   tableau.svg  the run of the verifier as a grid: one row per step, one column
#                per tape cell. Row 0 is the start row, with the certificate cells
#                free; one window of three cells fixes the cell below it; the last
#                row holds the accepting state.
import sys
from plot import *

out=sys.argv[1]
SUB=lambda base,s: f'{base}<tspan baseline-shift="sub" font-size="8.5">{s}</tspan>'
CW,CH=38,28                 # one cell
X0,Y0=116,54                 # top-left corner of column 1, row 0
NC=12                       # columns 1..12 drawn, the 12th is W
DOTS={3,8,11}               # columns that stand for many columns
COLS=['1','2','⋯','','','','','⋯','','','⋯','W']

def cx(c): return X0+(c-1)*CW          # left edge of column c (0 and NC+1 are the borders)
def cell(fig,c,y,text,fill=None,opacity=0.16,ink=INK,size=None,stroke=RULE,dash=None):
    if fill: fig.o.append(f'<rect x="{cx(c)}" y="{y}" width="{CW}" height="{CH}" fill="{fill}" fill-opacity="{opacity}" stroke="none"/>')
    fig.o.append(f'<rect x="{cx(c)}" y="{y}" width="{CW}" height="{CH}" fill="none" stroke="{stroke}" stroke-width="1"'+(f' stroke-dasharray="{dash}"' if dash else '')+'/>')
    if text: fig.text(cx(c)+CW/2,y+CH/2+4,text,anchor='middle',fill=ink,halo=False,size=size)
def row(fig,y,label,cells,marks={}):
    fig.text(cx(0)-10,y+CH/2+4,label,anchor='end',fill=INK,halo=False)
    cell(fig,0,y,'▷',ink=MUTED,dash='3 3'); cell(fig,NC+1,y,'▷',ink=MUTED,dash='3 3')
    for c,t in enumerate(cells,1):
        fill,ink=marks.get(c,(None,INK))
        cell(fig,c,y,t,fill=fill,ink=MUTED if c in DOTS else ink,size=10.5 if ',' in t else None)
def gap(fig,y):
    for c in range(1,NC+1): fig.text(cx(c)+CW/2,y+4,'⋮',anchor='middle',fill=MUTED,halo=False)

fig=Figure(cx(NC+2)+12,300,'The tableau of the verifier: one row per step, one column per tape cell')
fig.title('The run of the verifier as a grid',y=18)
for c in range(1,NC+1): fig.text(cx(c)+CW/2,Y0-9,COLS[c-1],anchor='middle',halo=False)
fig.text(cx(0)+CW/2,Y0-9,'0',anchor='middle',halo=False); fig.text(cx(NC+1)+CW/2,Y0-9,'W+1',anchor='middle',halo=False)

# row 0: the start row; the certificate cells are the only free choice
y=Y0; G=(GOAL,INK)
row(fig,y,'row 0',[SUB('q','0')+','+SUB('u','1'),SUB('u','2'),'⋯','#',SUB('c','1'),SUB('c','2'),SUB('c','3'),'⋯',SUB('c','q'),'⊔','⋯','⊔'],
    {c:G for c in (5,6,7,8,9)})
fig.o.append(f'<path d="M{cx(5)+2} {y+CH+5}L{cx(5)+2} {y+CH+10}L{cx(10)-2} {y+CH+10}L{cx(10)-2} {y+CH+5}" fill="none" stroke="{GOAL}" stroke-width="1.3"/>')
fig.text((cx(5)+cx(10))/2,y+CH+24,'certificate: each cell 0 or 1, free',anchor='middle',fill=GOAL,weight=600)
fig.text((cx(1)+cx(5))/2,y+CH+24,'x and # fixed',anchor='middle',fill=INK)

gap(fig,Y0+CH+40)

# rows i and i+1, with one window; delta(q, 0) = (q', 1, R)
yi=Y0+CH+50; yj=yi+CH
row(fig,yi,'row i',['0','1','⋯','1','q,0','1','0','⋯','0','⊔','⋯','⊔'])
row(fig,yj,'row i+1',['0','1','⋯','1','1',"q′,1",'0','⋯','0','⊔','⋯','⊔'],{6:(LINE,INK)})
fig.o.append(f'<rect x="{cx(5)}" y="{yi}" width="{3*CW}" height="{CH}" fill="none" stroke="{LINE}" stroke-width="2.4"/>')
fig.o.append(f'<rect x="{cx(6)}" y="{yj}" width="{CW}" height="{CH}" fill="none" stroke="{LINE}" stroke-width="2.4"/>')
fig.text(cx(5)+1.5*CW,yj+CH+16,'the three cells above fix the cell below',anchor='middle',fill=LINE,weight=600)
fig.text(cx(5)+1.5*CW,yj+CH+30,'here δ(q, 0) = (q′, 1, R): the head moves right',anchor='middle',fill=INK)

gap(fig,yj+CH+47)

# the last row: the accepting state is somewhere in it
yT=yj+CH+58
row(fig,yT,'row T',['1','1','⋯',SUB('q','acc')+',1','0','1','0','⋯','0','⊔','⋯','⊔'],{4:G})
fig.text(cx(1),yT+CH+17,'accept: some cell of the last row holds the state '+SUB('q','acc'),fill=GOAL,weight=600)
fig.save(out+'/tableau.svg')
