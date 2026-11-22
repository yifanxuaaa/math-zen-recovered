# "Which part catches which change": the second movable picture of
# "CAS, CDC and Delta Encoding Together in LayerFS".
#
#   python3 tools/figures/cas-cdc-and-delta-together-in-layerfs-lenses.py ../find-peace-in-math/notes/cas-cdc-and-delta-together-in-layerfs/assets
#
# (Python 3.14, for compression.zstd.) One small project of study notes is
# saved six times. The same six saves are then stored three ways, one
# mechanism added at a time:
#   whole  each saved file is one object, named by the hash of its bytes
#          (identical files are stored once) and compressed;
#   cdc    + files of 128 KiB or more are cut by the content-defined chunker,
#          so pieces already stored are reused;
#   delta  + a new piece that has a base (the old piece at the same place in an
#          edited file, or the file a rename replaced) is also tried as changes
#          against it, and kept as changes only if strictly smaller.
#
# Every rule and constant comes from the model of LayerFS in
# tools/figures/cas-cdc-and-delta-together-in-layerfs.py, imported read-only:
# the 128 KiB cutoff, the Gear chunker, zstd FULL / STORED / PREFIX records,
# the Aligner stand-in and SHA-256 standing in for the object ID.
#
# The texts are real notes of this repository at fixed commits, so the edits
# are the author's own edits:
#   p-vs-np.md   the seven P vs NP chapters in one file (folder order);
#   save 2       the NP-hardness chapter revised (a282b44 -> ecbc64d);
#   save 3       a figure paragraph added to the first chapter (ecbc64d -> 8feaa08);
#   save 4       lagrange-multipliers.md revised, saved by renaming (5594b5c -> 38e2960);
#   save 5       a backup copy of p-vs-np.md;
#   save 6       deep-learning.md, the paper readings and training notes, brand new.
# The storage-machine picture (machine.js) replays the very same six saves, so
# the totals of the last lens here are its totals.
#
# The script rewrites the DATA block of lenses.js and writes lenses.svg, the
# last frame of the picture in its phone layout: the version without
# JavaScript, and the one shown in the side panel.
import bisect, difflib, importlib.util, json, re, subprocess, sys, textwrap
from pathlib import Path

HERE = Path(__file__).resolve().parent  # math-zen/tools/figures
SITE = HERE.parents[1]                  # math-zen
ROOT = SITE.parent                      # the math-zen-recovered checkout
MODEL = HERE / 'cas-cdc-and-delta-together-in-layerfs.py'
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / 'find-peace-in-math/notes/cas-cdc-and-delta-together-in-layerfs/assets'

spec = importlib.util.spec_from_file_location('layerfs_model', MODEL)
M = importlib.util.module_from_spec(spec)
spec.loader.exec_module(M)

W = 'find-peace-in-math/notes'


def show(commit, path):
    return subprocess.run(['git', '-C', str(ROOT), 'show', f'{commit}:{path}'], check=True, capture_output=True).stdout


def note(name, commit):
    return show(commit, f'{W}/{name}/index.md')


CHAPTERS = ['classic-np-complete-problems', 'coping-with-np-hardness', 'np-completeness-and-cook-levin',
            'np-intermediate-problems', 'polynomial-time-and-p', 'polynomial-time-reductions', 'verification-and-np']


def book(at):
    """p-vs-np.md: the chapters joined, each at the commit `at` gives it."""
    return b'\n\n'.join(note(c, at.get(c, 'ecbc64d')) for c in CHAPTERS)


def deep_learning():
    """A brand-new, unrelated file: the paper readings and the training notes."""
    out = b''
    for d in sorted(subprocess.run(['git', '-C', str(ROOT), 'ls-tree', '--name-only', '78cd726', 'find-peace-in-math/papers/'],
                                   check=True, capture_output=True, text=True).stdout.split()):
        out += show('78cd726', f'{d}/index.md') + b'\n\n'
    for n in ['adaptive-learning-rates', 'batch-size', 'momentum', 'softmax-and-cross-entropy']:
        out += note(n, 'dbca1f4') + b'\n\n'
        if len(out) > 170_000:
            break
    return out


V1 = book({'coping-with-np-hardness': 'a282b44'})
V2 = book({})
V3 = book({'classic-np-complete-problems': '8feaa08'})
LAG1, LAG2 = note('lagrange-multipliers', '5594b5c'), note('lagrange-multipliers', '38e2960')
KL = note('kl-divergence', 'dbca1f4')
DL = deep_learning()


def edit_map(old, new):
    """old_of (new offset -> old offset, None inside changed bytes) and the
    changed ranges in new coordinates, from a line diff: the edit the Aligner sees."""
    a, b = old.splitlines(keepends=True), new.splitlines(keepends=True)
    ao, bo = [0], [0]
    for l in a: ao.append(ao[-1] + len(l))
    for l in b: bo.append(bo[-1] + len(l))
    eq, changed = [], []
    for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if tag == 'equal':
            eq.append((bo[j1], bo[j2], ao[i1]))
        else:
            changed.append([bo[j1], bo[j2]])
    starts = [s for s, _, _ in eq]

    def old_of(i):
        k = bisect.bisect_right(starts, i) - 1
        if k >= 0 and eq[k][0] <= i < eq[k][1]:
            return eq[k][2] + i - eq[k][0]
        return None
    return old_of, changed


SAVES = [
    {'title': 'First save', 'short': 'First save', 'what': 'three new notes files',
     'writes': [{'path': 'p-vs-np.md', 'data': V1, 'how': 'new'},
                {'path': 'lagrange-multipliers.md', 'data': LAG1, 'how': 'new'},
                {'path': 'kl-divergence.md', 'data': KL, 'how': 'new'}]},
    {'title': 'A chapter revised', 'short': 'Chapter revised', 'what': 'nine lines reworded in one chapter',
     'writes': [{'path': 'p-vs-np.md', 'data': V2, 'how': 'edit', 'old': V1}]},
    {'title': 'A paragraph added near the top', 'short': 'Paragraph added', 'what': 'a figure paragraph near the top',
     'writes': [{'path': 'p-vs-np.md', 'data': V3, 'how': 'insert', 'old': V2}]},
    {'title': 'Saved via temp file + rename', 'short': 'Saved via temp file + rename', 'what': 'lagrange-multipliers.md edited',
     'writes': [{'path': 'lagrange-multipliers.md', 'data': LAG2, 'how': 'rename', 'old': LAG1}]},
    {'title': 'A backup copy', 'short': 'Backup copy', 'what': 'p-vs-np.md copied to backup/',
     'writes': [{'path': 'backup/p-vs-np.md', 'data': V3, 'how': 'copy', 'from': 'p-vs-np.md'}]},
    {'title': 'A brand-new file', 'short': 'Brand-new file', 'what': 'deep-learning.md, like nothing stored',
     'writes': [{'path': 'deep-learning.md', 'data': DL, 'how': 'new'}]},
]

ID = lambda b: M.ident(b)[:12]  # as the storage-machine picture: 12 hex digits


def run(mode):
    store, out = {}, []
    for s, save in enumerate(SAVES):
        writes = []
        for w in save['writes']:
            new, old = w['data'], w.get('old')
            old_of = edit_map(old, new)[0] if old is not None and w['how'] in ('edit', 'insert') else None
            whole = mode == 'whole' or len(new) < M.CUTOFF
            parts = [(0, new)] if whole else M.chunks(new)
            old_pieces = M.chunks(old) if old_of and not whole else []
            pieces = []
            for at, p in parts:
                pid = ID(p)
                wl = 18 if whole and len(p) < M.CUTOFF else 20  # as the model: whole files 18, chunks 20
                form, full = M.independent(p, wl)
                piece = {'off': at, 'len': len(p), 'id': pid, 'full': full}
                if pid in store:
                    piece.update(bin='reuse', stored=0)
                else:
                    base = None
                    if mode == 'delta':
                        if whole and w['how'] == 'rename':
                            base = old
                        elif old_pieces:
                            k = M.aligned(at, len(p), old_pieces, old_of)
                            base = old_pieces[k][1] if k is not None else None
                    if base is not None:
                        trial = M.prefix(p, base, wl)
                        piece.update(base=ID(base), baseLen=len(base))
                        if trial < full:
                            piece.update(bin='delta', stored=trial)
                        else:
                            piece.update(bin=form, stored=full)
                    else:
                        piece.update(bin=form, stored=full)
                    store[pid] = piece['stored']
                pieces.append(piece)
            writes.append({'pieces': pieces})
        out.append({'writes': writes, 'stored': sum(p['stored'] for w in writes for p in w['pieces'])})
    return {'saves': out, 'total': sum(store.values())}


def fixed_blocks(data, size=16_384):
    return [(at, data[at:at + size]) for at in range(0, len(data), size)]


def kib(b):
    return f'{round(b)} B' if b < 1024 else f'{b / 1024:.1f} KiB'


def build():
    acts = {m: run(m) for m in ('whole', 'cdc', 'delta')}
    saves = []
    for s, save in enumerate(SAVES):
        writes = []
        for w in save['writes']:
            item = {'path': w['path'], 'len': len(w['data'])}
            if 'old' in w and w['how'] in ('edit', 'insert', 'rename'):
                item['changed'] = edit_map(w['old'], w['data'])[1]
            writes.append(item)
        saves.append({'short': save['short'], 'what': save['what'], 'writes': writes,
                      'written': sum(len(w['data']) for w in save['writes'])})

    # Fixed 16 KiB cuts on save 3, against every fixed block of saves 1 and 2.
    seen = {ID(b) for d in (V1, V2) for _, b in fixed_blocks(d)}
    fixed = [{'off': at, 'len': len(b), 'id': ID(b), 'new': ID(b) not in seen} for at, b in fixed_blocks(V3)]
    cdc3 = acts['cdc']['saves'][2]['writes'][0]['pieces']

    written = sum(s['written'] for s in saves)
    S = {m: acts[m]['total'] for m in acts}
    same_file = sum(p['len'] for sv in acts['whole']['saves'] for w in sv['writes'] for p in w['pieces'] if p['bin'] == 'reuse')
    return {
        'saves': saves,
        'acts': {m: {'saves': a['saves'], 'total': a['total']} for m, a in acts.items()},
        'fixed': {'blocks': fixed, 'new': sum(b['new'] for b in fixed), 'count': len(fixed),
                  'cdcNew': sum(p['bin'] != 'reuse' for p in cdc3), 'cdcCount': len(cdc3)},
        'totals': {'written': written, 'whole': S['whole'], 'cdc': S['cdc'], 'delta': S['delta'],
                   'sameFile': same_file, 'compression': written - same_file - S['whole'],
                   'chunks': S['whole'] - S['cdc'], 'changes': S['cdc'] - S['delta']},
    }


# --- the picture without JavaScript: the last frame, phone layout ------------
# Coordinates follow the narrow layout of lenses.js (340 wide).

INK, MUTED, RULE, FAINT = '#26392f', '#5d6b60', '#d3d9c6', '#e7ebdf'
GREEN, GREEN2, ORANGE, BLUE = '#2d6a4f', '#5f9a7c', '#c4872f', '#3275b4'
BODY, DISPLAY = "'DM Sans', 'Trebuchet MS', sans-serif", "Fraunces, Georgia, serif"


def esc(s):
    return s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


def caught(v):
    """Which mechanism caught a save's change, read from its three lenses."""
    if v[0] == 0:
        return [('names', GREEN)]
    out = []
    if v[1] < v[0] * 0.5:
        out.append(('pieces', GREEN))
    if v[2] < v[1] * 0.5:
        out.append(('changes', BLUE))
    return out or [('compression only', ORANGE)]


def svg(D):
    """The last frame in the phone layout of lenses.js (340 wide): solid is
    stored, pale and hatched in a mechanism's colour is what it saved."""
    Wd, H = 340, 584
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{Wd + 20}" height="{H + 12}" viewBox="-10 -6 {Wd + 20} {H + 12}" '
         f'font-family="{BODY}" role="img" aria-label="Which part catches which change: six saves stored as whole files, '
         f'then cut into pieces, then with changes. Compression shrinks what is new; names catch copies, pieces catch '
         f'unchanged text, changes catch edits.">',
         '<defs>']
    for name, c, alt in [('compression', ORANGE, 0), ('names', GREEN, 0), ('pieces', GREEN2, 1), ('changes', BLUE, 0)]:
        line = '<path d="M0 0L4 4" stroke-width="1.1"' if alt else '<path d="M0 4L4 0" stroke-width="1.1"'
        o.append(f'<pattern id="ln-{name}" width="4" height="4" patternUnits="userSpaceOnUse">'
                 f'<rect width="4" height="4" fill="{c}" fill-opacity="0.16"/>{line} stroke="{c}" stroke-opacity="0.8"/></pattern>')
    o.append('</defs>')
    o.append(f'<rect x="-10" y="-6" width="{Wd + 20}" height="{H + 12}" fill="#ffffff"/>')
    t = lambda x, y, s, size=13, fill=MUTED, weight=400, anchor='start', font=None: o.append(
        f'<text x="{x:.1f}" y="{y:.1f}" font-size="{size}" fill="{fill}" font-weight="{weight}"'
        + (f' text-anchor="{anchor}"' if anchor != 'start' else '') + (f' font-family="{font}"' if font else '') + f'>{esc(s)}</text>')
    r = lambda x, y, w, h, fill, extra='': o.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{max(w, 0):.1f}" height="{h}" fill="{fill}" {extra}/>')
    saved = lambda x, y, w, h, key: r(x, y, w, h, f'url(#ln-{key})')
    T = D['totals']
    t(0, 22, 'Which part catches which change?', 18, INK, 600, font=DISPLAY)
    t(0, 42, 'All three lenses, side by side')
    o.append(f'<line x1="0" y1="52.5" x2="{Wd}" y2="52.5" stroke="{RULE}"/>')
    t(0, 78, f"{kib(T['written'])} written → {kib(T['delta'])} stored", 17, INK, 600, font=DISPLAY)
    split = [('saved by compression', T['compression'], 'compression'), ('saved by names', T['sameFile'], 'names'),
             ('saved by pieces', T['chunks'], 'pieces'), ('saved by changes', T['changes'], 'changes'), ('stored', T['delta'], None)]
    x, k = 0, Wd / T['written']
    for i, (label, v, key) in enumerate(split):
        (saved(x, 88, v * k - 1, 12, key) if key else r(x, 88, v * k - 1, 12, INK))
        x += v * k
        ly = 118 + i * 17
        (saved(0, ly - 10, 12, 11, key) if key else r(0, ly - 10, 12, 11, INK))
        o.append(f'<text x="18" y="{ly}" font-size="13" fill="{MUTED}">{esc(label)} <tspan fill="{INK}" font-weight="600">{kib(v)}</tspan></text>')
    heads = [('Lens 1', 'whole files'), ('Lens 2', '+ pieces'), ('Lens 3', '+ changes')]
    cols = [120, 194, 268]
    t(0, 208, 'Save', 13.5, INK, 600)
    t(0, 224, 'caught by')
    for (h1, h2), cx in zip(heads, cols):
        t(cx, 208, h1, 13.5, INK, 600)
        t(cx, 224, h2)
    modes = ['whole', 'cdc', 'delta']
    cell = max(sv['stored'] for m in modes for sv in D['acts'][m]['saves'])
    sc = 64 / cell
    y = 236
    for s, save in enumerate(D['saves']):
        lines = textwrap.wrap(save['short'], 15)  # the 112 px label column at 13.5 px
        h = 38 + (len(lines) - 1) * 14
        if s:
            o.append(f'<line x1="0" y1="{y:.1f}" x2="{Wd}" y2="{y:.1f}" stroke="{FAINT}"/>')
        for i, ln in enumerate(lines):
            t(0, y + 15 + i * 14, ln, 13.5, INK, 600)
        v = [D['acts'][m]['saves'][s]['stored'] for m in modes]
        segs = caught(v)
        parts = []
        for i, (word, c) in enumerate(segs):
            if i:
                parts.append(f'<tspan fill="{MUTED}"> + </tspan>')
            parts.append(f'<tspan fill="{c}" font-weight="600">{esc(word.replace(" only", ""))}</tspan>')
        o.append(f'<text x="0" y="{y + 31 + (len(lines) - 1) * 14:.1f}" font-size="13">{"".join(parts)}</text>')
        for b, cx in enumerate(cols):
            val = v[b]
            pieces = [p for w in D['acts'][modes[b]]['saves'][s]['writes'] for p in w['pieces']]
            orange = sum(p['stored'] for p in pieces if p['bin'] not in ('reuse', 'delta'))
            blue = sum(p['stored'] for p in pieces if p['bin'] == 'delta')
            t(cx, y + 15, kib(val), 13, GREEN if val == 0 else INK, 600)
            if b and v[b - 1] > val:
                saved(cx + val * sc, y + 21, (v[b - 1] - val) * sc, 8, 'pieces' if b == 1 else 'changes')
            elif b and v[b - 1] < val:
                r(cx + v[b - 1] * sc, y + 19, 1, 12, MUTED)
            if orange:
                r(cx, y + 21, max(orange * sc, 1.5), 8, ORANGE, 'rx="1.5"')
            if blue:
                r(cx + orange * sc, y + 21, max(blue * sc, 2.5), 8, BLUE, 'rx="1"')
            c = None
            if b == 0 and v[0] == 0:
                c = GREEN
            elif b == 1 and v[0] and v[1] < v[0] * 0.5:
                c = GREEN
            elif b == 2 and v[0] and v[2] < v[1] * 0.5:
                c = BLUE
            if c:
                o.append(f'<rect x="{cx - 5}" y="{y + 2}" width="70" height="{h - 4}" rx="6" fill="none" stroke="{c}" stroke-width="1.6"/>')
        if segs[0][0] == 'compression only':
            o.append(f'<rect x="{cols[0] - 5}" y="{y + 2}" width="{cols[2] + 70 - cols[0]}" height="{h - 4}" rx="6" fill="none" stroke="{ORANGE}" stroke-width="1.2" stroke-dasharray="4 3"/>')
        y += h
    tl = y + 4
    o.append(f'<line x1="0" y1="{tl + 0.5}" x2="{Wd}" y2="{tl + 0.5}" stroke="{RULE}"/>')
    t(0, tl + 18, 'Total stored', 13.5, INK, 600)
    t(0, tl + 34, f"{kib(T['written'])} written")
    tots = [D['acts'][m]['total'] for m in modes]
    for b, cx in enumerate(cols):
        t(cx, tl + 18, kib(tots[b]), 13, INK, 600)
        r(cx, tl + 24, tots[b] * 64 / tots[0], 8, INK, 'rx="1.5"')
    close = 'Compression shrinks what is new; names catch copies, pieces catch unchanged text, changes catch edits.'
    for i, ln in enumerate(textwrap.wrap(close, 44)):
        t(0, 542 + i * 17, ln, 13.5, INK, 600)
    o.append('</svg>')
    return '\n'.join(o) + '\n'


def main():
    D = build()
    js = OUT / 'lenses.js'
    block = ('// DATA:start (written by tools/figures/cas-cdc-and-delta-together-in-layerfs-lenses.py)\nconst D = '
             + json.dumps(D, separators=(',', ':')) + ';\n// DATA:end')
    text = js.read_text()
    if '// DATA:start' not in text:
        sys.exit(f'{js}: no DATA block')
    js.write_text(re.sub(r'// DATA:start.*?// DATA:end', lambda m: block, text, flags=re.S))
    (OUT / 'lenses.svg').write_text(svg(D))

    T, A = D['totals'], D['acts']
    print(f"written {T['written']:,} B over {len(D['saves'])} saves")
    print('| Save | Written | Whole files | + pieces | + changes |')
    for s, sv in enumerate(D['saves']):
        print(f"| {s + 1} {sv['short']} | {sv['written']:,} | " + ' | '.join(f"{A[m]['saves'][s]['stored']:,}" for m in A) + ' |')
    print('| Total |', f"{T['written']:,}", '|', ' | '.join(f"{A[m]['total']:,}" for m in A), '|')
    print('saved by: same file', f"{T['sameFile']:,}", 'compression', f"{T['compression']:,}",
          'chunk reuse', f"{T['chunks']:,}", 'changes', f"{T['changes']:,}")
    print('fixed cuts save 3:', D['fixed']['new'], 'of', D['fixed']['count'], 'new; content cuts:',
          D['fixed']['cdcNew'], 'of', D['fixed']['cdcCount'])


if __name__ == '__main__':
    main()
