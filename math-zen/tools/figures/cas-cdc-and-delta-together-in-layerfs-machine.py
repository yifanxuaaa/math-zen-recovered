# Data for "The storage machine", the animation on the note
# "CAS, CDC and Delta Encoding Together in LayerFS".
#
#   python3.14 tools/figures/cas-cdc-and-delta-together-in-layerfs-machine.py \
#       ../find-peace-in-math/notes/cas-cdc-and-delta-together-in-layerfs/assets
#
# One small project of study notes is saved six times through a model of the
# LayerFS write path. The script writes the result into the DATA block of
# machine.js in that folder, then asks machine.js (run by node) to draw its own
# final frame as machine.svg, the picture shown without JavaScript.
#
# Every rule and constant comes from the page's model of LayerFS,
# tools/figures/cas-cdc-and-delta-together-in-layerfs.py, imported read-only:
# the 128 KiB cutoff, the frozen Gear chunker, zstd FULL / STORED / PREFIX
# records, one try as changes kept only if strictly smaller, the Aligner
# stand-in, and SHA-256 standing in for the object ID. Only the history around
# it is new here: one store shared by every save, so an ID stored by any earlier
# save (or earlier in the same save) is reused.
#
# The six saves are the ones of the page's second figure ("Three lenses"), made
# from real notes of this repository at fixed commits, so the edits are the
# author's own:
#   save 1  p-vs-np.md (the seven P vs NP chapters in one file),
#           lagrange-multipliers.md and kl-divergence.md, all new;
#   save 2  the NP-hardness chapter revised (a282b44 -> ecbc64d);
#   save 3  a figure paragraph added to the first chapter (ecbc64d -> 8feaa08);
#   save 4  lagrange-multipliers.md revised (5594b5c -> 38e2960), saved by
#           an editor that writes a temp file and renames it over the old one;
#   save 5  a backup copy of p-vs-np.md;
#   save 6  deep-learning.md, the paper readings and training notes, brand new.
import bisect, difflib, importlib.util, json, re, subprocess, sys
from pathlib import Path

SITE = Path(__file__).resolve().parents[2]  # math-zen
ROOT = SITE.parent                           # the math-zen-recovered checkout
MODEL = SITE / 'tools/figures/cas-cdc-and-delta-together-in-layerfs.py'
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else Path('.')

spec = importlib.util.spec_from_file_location('layerfs_model', MODEL)
M = importlib.util.module_from_spec(spec)
_argv, sys.argv = sys.argv, [str(MODEL)]
spec.loader.exec_module(M)
sys.argv = _argv

FIXED = 16_384

# --- the six saves (as in the "Three lenses" figure) ----------------------------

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


def diff(old, new):
    """Line diff of old -> new: the equal blocks (new start, new end, old start)
    and the changed ranges in new coordinates."""
    a, b = old.splitlines(keepends=True), new.splitlines(keepends=True)
    ao, bo = [0], [0]
    for l in a: ao.append(ao[-1] + len(l))
    for l in b: bo.append(bo[-1] + len(l))
    eq, changed = [], []
    for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if tag == 'equal':
            eq.append((bo[j1], bo[j2], ao[i1]))
        elif j2 > j1:
            changed.append([bo[j1], bo[j2]])
    return eq, changed


def edit_map(old, new):
    """old_of (new offset -> old offset, None inside changed bytes): the edit the Aligner sees."""
    eq, changed = diff(old, new)
    starts = [s for s, _, _ in eq]

    def old_of(i):
        k = bisect.bisect_right(starts, i) - 1
        if k >= 0 and eq[k][0] <= i < eq[k][1]:
            return eq[k][2] + i - eq[k][0]
        return None
    return old_of, changed


SAVES = [
    {'key': 'v1', 'title': 'First save',
     'writes': [{'path': 'p-vs-np.md', 'data': V1, 'how': 'new'},
                {'path': 'lagrange-multipliers.md', 'data': LAG1, 'how': 'new'},
                {'path': 'kl-divergence.md', 'data': KL, 'how': 'new'}]},
    {'key': 'v2', 'title': 'Chapter revised',
     'writes': [{'path': 'p-vs-np.md', 'data': V2, 'how': 'edit', 'old': V1}]},
    {'key': 'v3', 'title': 'Paragraph added',
     'writes': [{'path': 'p-vs-np.md', 'data': V3, 'how': 'insert', 'old': V2}]},
    {'key': 'v4', 'title': 'Saved via temp file + rename',
     'writes': [{'path': 'lagrange-multipliers.md', 'data': LAG2, 'how': 'rename', 'old': LAG1}]},
    {'key': 'v5', 'title': 'Backup copy',
     'writes': [{'path': 'backup/p-vs-np.md', 'data': V3, 'how': 'copy', 'from': 'p-vs-np.md'}]},
    {'key': 'v6', 'title': 'Brand-new file',
     'writes': [{'path': 'deep-learning.md', 'data': DL, 'how': 'new'}]},
]

ID = lambda b: M.ident(b)[:12]  # fp(id) in machine.js colours a piece by these hex digits

# --- the run: one store shared by every save ------------------------------------------


def run():
    store, records, versions = {}, [], []
    tree, segs = {}, {}   # path -> pieces of its current version; path -> content segments
    fresh = 0
    for s, save in enumerate(SAVES):
        batch = set()     # names first stored by this save: the Index learns them when it is published
        written = []
        for w in save['writes']:
            new, old = w['data'], w.get('old')
            edit = w['how'] in ('edit', 'insert')
            old_of = edit_map(old, new)[0] if edit else None
            whole = len(new) < M.CUTOFF
            parts = [(0, new)] if whole else M.chunks(new)
            old_pieces = M.chunks(old) if edit and not whole else []
            wl = 18 if whole else 20
            pieces = []
            for at, p in parts:
                pid = ID(p)
                form, full = M.independent(p, wl)
                piece = {'id': pid, 'off': at, 'len': len(p), 'full': full}
                if pid in store:
                    piece.update(bin='reuse', stored=0)
                    if pid in batch:
                        piece['batch'] = True   # caught against this save's own batch, not the Index
                else:
                    base = None
                    if whole and w['how'] == 'rename':
                        base = old
                    elif old_pieces:
                        k = M.aligned(at, len(p), old_pieces, old_of)
                        base = old_pieces[k][1] if k is not None else None
                    if base is not None:
                        trial = M.prefix(p, base, wl)
                        piece.update(base=ID(base), baseLen=len(base), prefix=trial)
                        piece.update(bin='delta', stored=trial) if trial < full else piece.update(bin=form, stored=full)
                    else:
                        piece.update(bin=form, stored=full)
                    store[pid] = piece
                    batch.add(pid)
                    records.append({'id': pid, 'len': len(p), 'full': full, 'stored': piece['stored'],
                                    'form': piece['bin'], 'save': s, **({'base': piece['base']} if 'base' in piece else {})})
                pieces.append(piece)
            # content segments [start, end, key]: equal text keeps its key, so the
            # little text marks drawn on a file ride with their bytes after an edit
            if w['how'] == 'copy':
                segs[w['path']] = segs[w['from']]
            elif old is not None:
                eq, _ = diff(old, new)
                prev, out = segs[w['path']], []
                for n0, n1, o0 in eq:
                    for a0, a1, k0 in prev:
                        lo, hi = max(a0, o0), min(a1, o0 + n1 - n0)
                        if lo < hi:
                            out.append([n0 + lo - o0, n0 + hi - o0, k0 + lo - a0])
                out.sort()
                filled, at = [], 0
                for seg in out:
                    if seg[0] > at:
                        fresh += 1
                        filled.append([at, seg[0], 10_000_000 * fresh])
                    filled.append(seg)
                    at = seg[1]
                if at < len(new):
                    fresh += 1
                    filled.append([at, len(new), 10_000_000 * fresh])
                segs[w['path']] = filled
            else:
                fresh += 1
                segs[w['path']] = [[0, len(new), 10_000_000 * fresh]]
            tree[w['path']] = pieces
            item = {'path': w['path'], 'pieces': pieces, 'how': w['how']}
            if old is not None:
                item['changed'] = diff(old, new)[1]
                item['oldLen'] = len(old)
            if 'from' in w:
                item['from'] = w['from']
            written.append(item)
        files = []
        for path, pieces in tree.items():
            wr = next((x for x in written if x['path'] == path), None)
            f = {'path': path, 'len': sum(p['len'] for p in pieces), 'written': wr is not None, 'segs': segs[path]}
            if wr:
                f.update({k: v for k, v in wr.items() if k != 'path'})
            else:
                f['pieces'] = [{'id': p['id'], 'off': p['off'], 'len': p['len'], 'bin': 'kept'} for p in pieces]
            files.append(f)
        tot = {'written': 0, 'stored': 0, 'reuse': 0, 'compress': 0, 'delta': 0, 'newNames': len(batch)}
        for f in files:
            if not f['written']:
                continue
            tot['written'] += f['len']
            for p in f['pieces']:
                tot['stored'] += p['stored']
                if p['bin'] == 'reuse':
                    tot['reuse'] += p['len']
                else:
                    tot['compress'] += p['len'] - p['full']
                    tot['delta'] += p['full'] - p['stored']
        assert tot['written'] == tot['stored'] + tot['reuse'] + tot['compress'] + tot['delta'], save['key']
        versions.append({'key': save['key'], 'title': save['title'], 'files': files, 'totals': tot})
    return versions, records


def fixed_blocks(data):
    return [data[at:at + FIXED] for at in range(0, len(data), FIXED)]


def main():
    versions, records = run()
    # Fixed 16 KiB cuts on save 3, against every fixed block of saves 1 and 2.
    seen = {ID(b) for d in (V1, V2) for b in fixed_blocks(d)}
    fx = fixed_blocks(V3)
    cdc3 = versions[2]['files'][0]['pieces']
    versions[2]['fixed'] = {'size': FIXED, 'count': len(fx), 'new': sum(ID(b) not in seen for b in fx),
                            'cdcCount': len(cdc3), 'cdcNew': sum(p['bin'] != 'reuse' for p in cdc3)}
    # Save 6 compressed as one whole file instead of in pieces (the cost of cutting a brand-new file).
    versions[5]['wholeStored'] = M.independent(DL, 20)[1]
    tot = {k: sum(v['totals'][k] for v in versions) for k in ('written', 'stored', 'reuse', 'compress', 'delta')}
    data = {'cutoff': M.CUTOFF, 'versions': versions, 'records': records, 'totals': tot}

    js = OUT / 'machine.js'
    block = ('// DATA:start (written by tools/figures/cas-cdc-and-delta-together-in-layerfs-machine.py)\nconst DATA = '
             + json.dumps(data, separators=(',', ':')) + ';\n// DATA:end')
    text = js.read_text()
    text = re.sub(r'// DATA:start.*?// DATA:end', lambda m: block, text, flags=re.S)
    js.write_text(text)
    # the still final frame, drawn by machine.js itself
    svg = subprocess.run(['node', '--input-type=module', '-e',
                          f'import {{ svgFrame }} from {json.dumps(js.resolve().as_uri())}; process.stdout.write(svgFrame());'],
                         check=True, capture_output=True, text=True).stdout
    (OUT / 'machine.svg').write_text(svg)

    for v in versions:
        t = v['totals']
        ps = [p for f in v['files'] if f['written'] for p in f['pieces']]
        print(f"{v['key']} {v['title']:<36} written {t['written']:>8,}  stored {t['stored']:>7,}  reuse {t['reuse']:>8,}"
              f"  compression {t['compress']:>7,}  deltas {t['delta']:>6,}  new names {t['newNames']}  pieces {len(ps)}")
        for p in ps:
            if 'prefix' in p:
                print(f"    changed piece {p['len']:,} B: alone {p['full']:,} B, as changes {p['prefix']:,} B -> {p['bin']}")
            if p.get('batch'):
                print(f"    piece {p['id'][:8]} repeated inside the save")
    print('fixed-cut comparison, save 3:', versions[2]['fixed'])
    print('save 6 as one whole file:', versions[5]['wholeStored'], 'B; in pieces:', versions[5]['totals']['stored'], 'B')
    print('total', tot, 'records', len(records))


if __name__ == '__main__':
    main()
