# The blocky characters and the 7 x 7 pictures of the opening figures, shared
# by the pages that use them. They mirror character() and picture() in the
# pages' scripts (duel.js on the GAN page, hourglass.js on the VAE page).
from plot import *
BLUSH='#f9c5cb'
PICTURE=('0110110','1111111','1111111','0111110','0011100','0001000','0000000')
def character(o,cx,y,u,col,tool,d,level):
    """the same blocks as character() in duel.js"""
    def block(x,w,top,h,fill=col): o.append(f'<rect x="{cx+x*u:.1f}" y="{y-top*u:.1f}" width="{w*u:.1f}" height="{h*u:.1f}" fill="{fill}"/>')
    block(-4.5,9,7,5); block(-5.5,1,5,2); block(4.5,1,5,2)
    for leg in (-3.5,-1.5,0.5,2.5): block(leg,1,2,2)
    block(-2.5+d*0.4,1,6,2,INK); block(1.5+d*0.4,1,6,2,INK)
    if level>=3: block(-3.8,1,3.6,0.7,BLUSH); block(2.8,1,3.6,0.7,BLUSH)
    if level>=2 and tool=='brush': block(-3.5,6,8,1,INK); block(-2.5,3,9,1,INK); block(0.5,1,10,1,INK)
    if level>=2 and tool=='lens': block(-5,10,8,1,INK); block(-3,6,10,2,INK)
    tx,ty=d*7,4.6
    if tool=='brush': block(tx-0.5,1,ty+3,3.2,MUTED); block(tx-0.8,1.6,ty+4.6,1.8)
    else:
        block(tx-0.3,0.6,ty+0.4,2,MUTED)
        o.append(f'<circle cx="{cx+tx*u:.1f}" cy="{y-(ty+2)*u:.1f}" r="{(1.2+level*0.3)*u:.1f}" fill="none" stroke="{MUTED}" stroke-width="{0.5*u:.1f}"/>')
def picture(o,x,y,size,noise,col,rows=PICTURE):
    o.append(f'<rect x="{x-5}" y="{y-5}" width="{size+10}" height="{size+10}" rx="6" fill="{PAPER}" stroke="{RULE}"/>')
    c=size/7; seed=11
    for j,row in enumerate(rows):
        for i,bit in enumerate(row):
            seed=(seed*1664525+1013904223)%4294967296
            on=(bit=='1')!=(noise>seed/4294967296)
            if on: o.append(f'<rect x="{x+i*c+0.5:.1f}" y="{y+j*c+0.5:.1f}" width="{c-1:.1f}" height="{c-1:.1f}" fill="{col}"/>')
