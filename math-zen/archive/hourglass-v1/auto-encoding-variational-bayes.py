# Figures for the Auto-Encoding Variational Bayes page.
# hourglass.svg: the opening picture. The network as an hourglass: two shapes
#   go in, the encoder squeezes each down to a spot in the bottleneck (a small
#   map, with a region for each kind of shape around the dashed circle, the
#   standard normal distribution), and the decoder draws from the spot halfway
#   between the two. assets/hourglass.js is its moving version, with six pairs.
import sys
from plot import *
from characters import character
GREEN='#318454'; RED='#c34f4b'; BLUE='#3275b4'; VIOLET='#7c61a8'; ORANGE='#cf7b26'
TRIANGLE='M0 -22L25 20H-25Z'; RECTANGLE='M-23 -18H23V18H-23Z'; BETWEEN='M-12 -20H12L24 19H-24Z'

def hourglass(fname):
    fig=Figure(560,268,'A network shaped like an hourglass. A triangle and a rectangle go in on the left. The encoder squeezes each down to a spot in the bottleneck, a small map on which triangles, rectangles and circles each have a region around a dashed circle. The decoder draws from the spot halfway between the two, and a shape between a triangle and a rectangle comes out.')
    o=fig.o; mx,my=280,130
    o.append(f'<defs><linearGradient id="between" gradientUnits="userSpaceOnUse" x1="-24" y1="0" x2="24" y2="0"><stop offset="0" stop-color="{GREEN}"/><stop offset="1" stop-color="{RED}"/></linearGradient></defs>')
    def shape(d,x,y,col): o.append(f'<path d="{d}" transform="translate({x} {y})" fill="{col}" fill-opacity="0.16" stroke="{col}" stroke-width="2" stroke-linejoin="round"/>')
    for x,y in ((43,82),(43,178),(514,130)): o.append(f'<rect x="{x-31}" y="{y-31}" width="62" height="62" rx="6" fill="{PAPER}" stroke="{RULE}"/>')
    for x in (82,470): o.append(f'<path d="M{x} 130h9m-4 -4l4 4l-4 4" fill="none" stroke="{MUTED}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>')
    for pts in ('98,30 198,80 198,180 98,230','362,80 462,30 462,230 362,180'): o.append(f'<polygon points="{pts}" fill="#fbfaf3" stroke="{MUTED}" stroke-width="1.2" stroke-linejoin="round"/>')
    # the bottleneck as a map
    o.append(f'<path d="M{mx-68} {my}h136M{mx} {my-68}v136" fill="none" stroke="{RULE}" stroke-width="1"/>')
    for (dx,dy),col in (((-20,-17),GREEN),((20,-17),RED),((0,22),BLUE)):
        o.append(f'<ellipse cx="{mx+dx}" cy="{my+dy}" rx="30" ry="27" fill="{col}" fill-opacity="{0.16 if col==BLUE else 0.3}" stroke="{col}" stroke-opacity="0.6"/>')
    o.append(f'<circle cx="{mx}" cy="{my}" r="57" fill="none" stroke="{INK}" stroke-width="1.5" stroke-dasharray="5 4"/>')
    a=(mx-20,my-17); b=(mx+20,my-17)
    o.append(f'<line x1="{a[0]}" y1="{a[1]}" x2="{b[0]}" y2="{b[1]}" stroke="{INK}" stroke-width="1.2"/>')
    for (x,y),col in ((a,GREEN),(b,RED)):
        o.append(f'<circle cx="{x}" cy="{y}" r="9" fill="{col}" fill-opacity="0.3"/><circle cx="{x}" cy="{y}" r="3.5" fill="{col}"/>')
    o.append(f'<circle cx="{mx}" cy="{my-17}" r="4.5" fill="{INK}" stroke="{PAPER}" stroke-width="1.5"/>')
    shape(TRIANGLE,43,82,GREEN); shape(RECTANGLE,43,178,RED)
    o.append(f'<path d="{BETWEEN}" transform="translate(514 130)" fill="url(#between)" fill-opacity="0.16" stroke="url(#between)" stroke-width="2" stroke-linejoin="round"/>')
    character(o,146,152,4,VIOLET,'lens',-1,2); character(o,414,152,4,ORANGE,'brush',1,2)
    for x,y,name in ((148,179,'Encoder'),(412,179,'Decoder'),(280,50,'Bottleneck')): fig.text(x,y,name,anchor='middle',fill=INK,weight=600,size=13,halo=False)
    fig.text(12,246,'two shapes go in',halo=False,size=11); fig.text(548,246,'a blend comes out',anchor='end',halo=False,size=11)
    fig.text(280,246,'dashed: the standard normal distribution',anchor='middle',halo=False,size=11)
    fig.save(fname)

out=sys.argv[1]; hourglass(out+'/hourglass.svg')
