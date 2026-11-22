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

# Second figure, the plain version of find-vs-check.js: finding a satisfying
# assignment against checking one, on a formula with 4 variables and 5 clauses.
# Search tries the assignments in binary order (x1 the leading bit) and stops at
# the first false clause of each; Check reads the formula once under the given
# certificate, stopping in each clause at the first true literal. Every number
# drawn is counted here, not typed in.
CLAUSES=[[1,2,-3],[2,3],[-2,4],[-2,-4],[-1,2,4]]
NV=4; GIVEN=[1,0,1,1]
SUBS='₀₁₂₃₄₅₆₇₈₉'
def lit_name(l): return ('¬' if l<0 else '')+'x'+SUBS[abs(l)]
def lit_true(l,a): return (a[abs(l)-1]==1)==(l>0)
def read_clause(c,a):
    read=[]
    for l in c:
        read.append(l)
        if lit_true(l,a): return read,True
    return read,False
def bits_of(i): return [(i>>(NV-1-k))&1 for k in range(NV)]

tries=[]; total_read=0; found=None
for i in range(2**NV):
    a=bits_of(i); fail=None
    for j,c in enumerate(CLAUSES):
        read,ok=read_clause(c,a); total_read+=len(read)
        if not ok: fail=j; break
    tries.append(fail)
    if fail is None: found=i; break
check=[read_clause(c,GIVEN) for c in CLAUSES]
check_read=sum(len(r) for r,_ in check)
nlit=sum(len(c) for c in CLAUSES)
assert found is not None and all(ok for _,ok in check)

fv=Figure(440,300,'Search tries the assignments of a four-variable formula in binary order until one satisfies it; Check reads the formula once under a given assignment')
ov=fv.o
SOFT_YES=f'fill="{GOAL}" fill-opacity="0.12" stroke="{GOAL}"'
SOFT_NO=f'fill="{LINE}" fill-opacity="0.1" stroke="{LINE}"'
PLAIN=f'fill="{PAPER}" stroke="{RULE}"'
def box(x,y,w,h,style,extra=''):
    ov.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="5" {style} stroke-width="1.2"{extra}/>')

fv.text(14,24,'Search',fill=INK,weight=600,size=13,halo=False)
fv.text(64,24,'tries them in binary order',halo=False)
for i in range(2**NV):
    x=14+(i%4)*52; y=36+(i//4)*46
    tried=i<len(tries)
    style=PLAIN if not tried else (SOFT_YES if tries[i] is None else SOFT_NO)
    box(x,y,46,40,style,'' if tried else ' opacity="0.5"')
    fv.text(x+23,y+17,''.join(map(str,bits_of(i))),anchor='middle',fill=INK if tried else MUTED,halo=False)
    if tried:
        note='φ true' if tries[i] is None else 'fails C'+SUBS[tries[i]+1]
        fv.text(x+23,y+32,note,anchor='middle',fill=GOAL if tries[i] is None else LINE,size=10,halo=False)
fv.text(14,240,f'{len(tries)} of 2⁴ = {2**NV} assignments tried',fill=INK,halo=False)
fv.text(14,258,f'{total_read} literals read',halo=False)

a_text=''.join(map(str,GIVEN))
fv.text(232,24,'Check',fill=INK,weight=600,size=13,halo=False)
fv.text(278,24,f'is given a = {a_text}',halo=False)
for j,c in enumerate(CLAUSES):
    y=36+j*36; read,_=check[j]
    box(232,y,194,30,SOFT_YES)
    fv.text(242,y+20,'C'+SUBS[j+1],fill=INK,halo=False)
    for k,l in enumerate(c):
        if k: fv.text(306+(k-1)*48,y+20,'∨',anchor='middle',halo=False)
        if k>=len(read): ov.append(f'<text x="{282+k*48}" y="{y+20}" text-anchor="middle" fill="{MUTED}" fill-opacity="0.5">{lit_name(l)}</text>')
        elif lit_true(l,GIVEN): fv.text(282+k*48,y+20,lit_name(l),anchor='middle',fill=GOAL,weight=600,halo=False)
        else: fv.text(282+k*48,y+20,lit_name(l),anchor='middle',fill=LINE,halo=False)
fv.text(232,240,'1 assignment, one pass over φ',fill=INK,halo=False)
fv.text(232,258,f'{check_read} of its {nlit} literals read',halo=False)
fv.text(14,288,'Green: true or accepted. Rust: false or rejected. Pale: never tried or read.',halo=False)
fv.save(out+'/find-vs-check.svg')
