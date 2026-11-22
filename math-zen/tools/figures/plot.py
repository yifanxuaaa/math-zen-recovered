# Shared drawing helpers for the plotted figures of the notes: a plot area with
# axes, curves, filled areas and labels, written out as one SVG.
import math
INK='#26392f'; MUTED='#5d6b60'; RULE='#d3d9c6'; GOAL='#2d6a4f'; LINE='#b2573f'; PAPER='#ffffff'

def normal(x,mu=0.0,sd=1.0): return math.exp(-(x-mu)**2/(2*sd*sd))/(sd*math.sqrt(2*math.pi))
def grid(lo,hi,n): return [lo+(hi-lo)*i/n for i in range(n+1)]
def integral(f,lo,hi,n=4000):
    h=(hi-lo)/n; return h*(sum(f(lo+h*i) for i in range(1,n))+(f(lo)+f(hi))/2)

class Figure:
    def __init__(self,W,H,title):
        self.W=W; self.H=H
        self.o=[f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" font-family="\'DM Sans\', system-ui, sans-serif" font-size="12" fill="{MUTED}">',f'<title>{title}</title>']
    def text(self,x,y,t,anchor='start',fill=MUTED,weight=None,halo=True,size=None):
        extra=(f' font-weight="{weight}"' if weight else '')+(f' font-size="{size}"' if size else '')
        h=f' paint-order="stroke" stroke="{PAPER}" stroke-width="4" stroke-linejoin="round"' if halo else ''
        self.o.append(f'<text x="{x:.1f}" y="{y:.1f}" text-anchor="{anchor}"{h} fill="{fill}"{extra}>{t}</text>')
    def title(self,t,x=12,y=20): self.text(x,y,t,fill=INK,weight=600,size=13,halo=False)
    def save(self,fname):
        self.o.append('</svg>'); open(fname,'w').write('\n'.join(self.o)+'\n')

class Plot:
    """a rectangle of the figure with its own data ranges"""
    def __init__(self,fig,box,xr,yr):
        self.f=fig; self.x0,self.y0,self.x1,self.y1=box; self.xr=xr; self.yr=yr
    def X(self,x): return self.x0+(x-self.xr[0])/(self.xr[1]-self.xr[0])*(self.x1-self.x0)
    def Y(self,y): return self.y1-(y-self.yr[0])/(self.yr[1]-self.yr[0])*(self.y1-self.y0)
    def axis(self,at=0.0,xticks=(),yticks=(),fmt='{:g}',yaxis=None):
        o=self.f.o; y=self.Y(at)
        o.append(f'<line x1="{self.x0}" y1="{y:.1f}" x2="{self.x1}" y2="{y:.1f}" stroke="{MUTED}" stroke-width="1"/>')
        for t in xticks:
            o.append(f'<line x1="{self.X(t):.1f}" y1="{y:.1f}" x2="{self.X(t):.1f}" y2="{y+4:.1f}" stroke="{MUTED}" stroke-width="1"/>')
            self.f.text(self.X(t),y+16,fmt.format(t),anchor='middle',halo=False)
        if yaxis is not None:
            x=self.X(yaxis); o.append(f'<line x1="{x:.1f}" y1="{self.y0}" x2="{x:.1f}" y2="{self.y1}" stroke="{MUTED}" stroke-width="1"/>')
            for t in yticks:
                o.append(f'<line x1="{x-4:.1f}" y1="{self.Y(t):.1f}" x2="{x:.1f}" y2="{self.Y(t):.1f}" stroke="{MUTED}" stroke-width="1"/>')
                self.f.text(x-7,self.Y(t)+4,fmt.format(t),anchor='end',halo=False)
    def path(self,pts): return 'M'+'L'.join(f'{self.X(x):.1f} {self.Y(y):.1f}' for x,y in pts)
    def curve(self,pts,col,width=2,dash=None):
        self.f.o.append(f'<path d="{self.path(pts)}" fill="none" stroke="{col}" stroke-width="{width}" stroke-linejoin="round"'+(f' stroke-dasharray="{dash}"' if dash else '')+'/>')
    def area(self,pts,col,base=0.0,opacity=0.22):
        d=self.path(pts)+f'L{self.X(pts[-1][0]):.1f} {self.Y(base):.1f}L{self.X(pts[0][0]):.1f} {self.Y(base):.1f}Z'
        self.f.o.append(f'<path d="{d}" fill="{col}" fill-opacity="{opacity}" stroke="none"/>')
    def hline(self,y,col=MUTED,dash='5 4',width=1.3):
        self.f.o.append(f'<line x1="{self.x0}" y1="{self.Y(y):.1f}" x2="{self.x1}" y2="{self.Y(y):.1f}" stroke="{col}" stroke-width="{width}" stroke-dasharray="{dash}"/>')
    def vline(self,x,ya,yb,col=MUTED,dash='5 4',width=1.3):
        self.f.o.append(f'<line x1="{self.X(x):.1f}" y1="{self.Y(ya):.1f}" x2="{self.X(x):.1f}" y2="{self.Y(yb):.1f}" stroke="{col}" stroke-width="{width}" stroke-dasharray="{dash}"/>')
    def dot(self,x,y,col=GOAL,r=5):
        self.f.o.append(f'<circle cx="{self.X(x):.1f}" cy="{self.Y(y):.1f}" r="{r}" fill="{col}" stroke="{INK}" stroke-width="1.5"/>')
    def label(self,x,y,t,dx=0,dy=0,**kw): self.f.text(self.X(x)+dx,self.Y(y)+dy,t,**kw)
