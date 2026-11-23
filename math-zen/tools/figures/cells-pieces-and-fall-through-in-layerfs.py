# Figures and numbers for "Bytes in the Overlay: Cells, Pieces and Fall-Through in LayerFS".
#
#   python3 tools/figures/cells-pieces-and-fall-through-in-layerfs.py \
#       ../find-peace-in-math/notes/cells-pieces-and-fall-through-in-layerfs/assets [--model]
#
# calls.svg      the plain version of calls.js ("One line, call after call"), at call 5:
#                overlayfs copies big.txt up again, LayerFS writes one cell row.
# edit.svg       the plain version of edit.js ("One call, up close"), the last step of
#                "Write the line": one masked cell, and a read that falls through.
# staircase.svg  the plain version of staircase.js, its last step.
#                These three stills are drawn by their pictures' own draw() at one step:
#                node runs the .js against a small stand-in for the DOM (RENDER_JS below)
#                and the colour tokens of math-zen/tokens.css are resolved here.
# layer.svg      a read looking down through one layer: a masked cell, a dense run,
#                holes, a piece pointing into the Base, and the cutoff.
# copied.svg     bytes the one-line change leaves stored, LayerFS against overlayfs, for
#                four file sizes (log scale).
# With --model it runs the model and prints every number the page quotes, the step data
# of edit.js, and the model's CPU time and peak RSS.
#
# The model copies, in Python, the payload algorithms of LayerFS 2.0 (branch
# layerfs_v2_0_0 at 8676948f10), engine/crates/layerfs-overlay/src/:
#   payload/cells.rs    Stored::valid, expand, Window::set, cut, trim;
#   payload/runs.rs     Shape, slot, covering, shapes, part, carve, keep;
#   payload/stream.rs   write_cells, write_whole, write_part, compose_layers (the
#                       decided map, settle, the dense-row fold, the cutoff);
#   payload/layers.rs   stale (binary search), shrink (one row, the piece cut, the
#                       staircase search and step), the layer of put_inode
#                       (namespace/inode.rs: a fresh layer's cutoff is the lower length);
#   payload/pieces/rows.rs  write_claimed, claim, clear_cells, compose_pieces;
#   database/statements.rs  the statements are counted by name (CELL_COVER, CELL_PUT,
#                       STEP_GET, ...), so a "statement" here is one SQL statement of the
#                       real code path, not a measured SQLite cost.
# and, from engine/crates/layerfs-workspace/src/operations/file/:
#   read.rs             file_window: one Base range over the inherited span, then the
#                       reference ranges from committed content;
#   recognize.rs        WriteRun, simplified: chunks are compared at shift 0 only (the
#                       search for another shift is not modelled), a chunk that crosses
#                       the end of a request is carried and completed by the next one
#                       (complete(): the claim reaches back to the cell the last claim
#                       ended in), FOLLOW_MISSES consecutive misses end a run.
# The Base file is random bytes cut into chunks of exactly 19,418 bytes (8 MiB / 432, the
# mean chunk of LayerFS's own 8 MiB test file, as on "Files as Ropes and Trees"), so chunk
# edges are illustrative. Kernel writes are 128 KiB, the FUSE max_write
# (layerfs-fuse/src/mount/profile.rs sets it to READ_WINDOW). Every composed read is
# checked against a plain reference byte array. The model times nothing in LayerFS.
import bisect, json, math, os, random, re, resource, shutil, subprocess, sys, time
from collections import Counter
from functools import lru_cache
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from plot import Figure, INK, MUTED, RULE, PAPER

# ---------- constants (contract/types.rs unless said) ----------
CELL = 4096                       # CELL_BYTES
RUN = 32 * 1024                   # RUN_BYTES
MASK_BYTES = CELL // 8            # 512
READ_WINDOW = 128 * 1024
WRITE_WINDOW = 256 * 1024
WRITE_CLAIMS = WRITE_WINDOW // 8192 + 2       # 34
READ_REFERENCES = READ_WINDOW // CELL + 1     # 33
WINDOW_ROWS = READ_WINDOW // CELL + 2         # 34, pieces/rows.rs
LAYERS_LIMIT = 4                  # statements.rs LAYERS ... LIMIT 4: a bound in the query
KERNEL_WRITE = READ_WINDOW        # FUSE max_write
RECOGNIZE_BYTES = 8192            # recognize.rs, one minimum chunk
FOLLOW_MISSES = 2                 # recognize.rs
PIECE = 19_418                    # illustrative piece size, as on the storage page
MiB = 1 << 20

STATS = Counter()

def slot(cell): return cell - cell % RUN
def floor_cell(x): return x - x % CELL
def ceil_cell(x): return -(-x // CELL) * CELL


class Row:
    """one fs_data row: (inode, generation, cell_offset) -> epoch, data, validity"""
    __slots__ = ('offset', 'epoch', 'data', 'mask')
    def __init__(self, offset, epoch, data, mask=None):
        self.offset, self.epoch, self.data, self.mask = offset, epoch, bytearray(data), mask
    @property
    def length(self): return len(self.data)
    @property
    def wide(self): return len(self.data) > CELL
    @property
    def masked(self): return self.mask is not None
    @property
    def end(self): return self.offset + max(len(self.data), CELL)
    def valid(self, i):
        if self.mask is None: return i < len(self.data)
        return i // 8 < len(self.mask) and self.mask[i // 8] >> (i % 8) & 1 == 1


class Window:
    """one cell expanded to 4,096 bytes and its 512-byte mask"""
    def __init__(self, row=None):
        self.data = bytearray(CELL); self.mask = bytearray(MASK_BYTES)
        if row is not None:
            self.data[:row.length] = row.data
            if row.mask is not None: self.mask[:len(row.mask)] = row.mask
            else: self.set(0, row.length)
    def set(self, a, b):
        for bit in range(a, b): self.mask[bit // 8] |= 1 << (bit % 8)
    def cut(self, a):
        for bit in range(a, CELL): self.mask[bit // 8] &= ~(1 << (bit % 8)) & 0xFF
    def trim(self):
        last = next((b for b in range(CELL - 1, -1, -1) if self.mask[b // 8] >> (b % 8) & 1), None)
        if last is None: return None
        n = last + 1; data = bytearray(self.data[:n]); dense = True
        for i in range(n):
            if not self.mask[i // 8] >> (i % 8) & 1: data[i] = 0; dense = False
        mask = None
        if not dense:
            mask = bytearray(self.mask[:(n + 7) // 8])
            if n % 8: mask[-1] &= (1 << (n % 8)) - 1
        return data, mask


class Piece:
    """one fs_data_ref row: (generation, inode, file_offset) -> length, epoch, source, source_offset"""
    __slots__ = ('offset', 'length', 'epoch', 'source_offset')
    def __init__(self, offset, length, epoch, source_offset):
        self.offset, self.length, self.epoch, self.source_offset = offset, length, epoch, source_offset
    @property
    def end(self): return self.offset + self.length
    def names(self, at, source_offset): return self.source_offset + (at - self.offset) == source_offset


class Layer:
    """one live fs_inode row of a file as a payload layer, with its rows"""
    def __init__(self, gen, size, cutoff):
        self.gen, self.size, self.cutoff = gen, size, cutoff
        self.epoch = 0; self.height = 0; self.referenced = False
        self.rows = {}; self.keys = []        # fs_data, by cell_offset
        self.steps = {}                       # fs_truncate, depth -> (boundary, epoch)
        self.pieces = {}; self.pkeys = []     # fs_data_ref, by file_offset

    # --- rows ---
    def put(self, offset, epoch, data, mask):
        STATS['CELL_PUT'] += 1
        if offset not in self.rows: bisect.insort(self.keys, offset)
        self.rows[offset] = Row(offset, epoch, data, mask)
    def drop(self, offset):
        del self.rows[offset]; self.keys.remove(offset)
    def drop_range(self, a, b):
        STATS['CELLS_DROP'] += 1
        i, j = bisect.bisect_left(self.keys, a), bisect.bisect_left(self.keys, b)
        for k in self.keys[i:j]: del self.rows[k]
        del self.keys[i:j]
    def covering(self, cell):
        STATS['CELL_COVER'] += 1
        i = bisect.bisect_right(self.keys, cell) - 1
        if i < 0 or self.keys[i] < slot(cell): return None
        row = self.rows[self.keys[i]]
        return row if row.end > cell else None
    def shapes(self, a, b):
        STATS['CELL_SHAPES'] += 1
        i, j = bisect.bisect_left(self.keys, slot(a)), bisect.bisect_left(self.keys, b)
        return [self.rows[k] for k in self.keys[i:j] if self.rows[k].end > a]
    def cell_range(self, start, end):
        STATS['CELL_RANGE'] += 1
        i, j = bisect.bisect_left(self.keys, start - start % RUN), bisect.bisect_left(self.keys, end)
        return [self.rows[k] for k in self.keys[i:j] if k + self.rows[k].length > start]
    def in_place(self, row, at, src):
        STATS['IN_PLACE'] += 1
        row.data[at:at + len(src)] = src
    def part(self, row, at, length):
        STATS['ROW_SLICE'] += 1
        self.put(at, row.epoch, row.data[at - row.offset:at - row.offset + length], None)
    def keep(self, row, length):
        STATS['ROW_KEEP'] += 1
        del row.data[length:]
    def carve(self, row, a, b):
        end = row.offset + row.length
        if b < end: self.part(row, b, end - b)
        if a > row.offset: self.keep(row, a - row.offset)
        else: STATS['ROW_DROP'] += 1; self.drop(row.offset)

    # --- the staircase ---
    def step(self, depth):
        STATS['STEP_GET'] += 1
        return self.steps[depth]
    def stale(self, cell, stamp):
        if stamp == self.epoch: return False
        low, high, newest = 1, self.height, 0
        while low <= high:
            mid = low + (high - low) // 2
            boundary, epoch = self.step(mid)
            if boundary <= cell: newest = epoch; low = mid + 1
            else: high = mid - 1
        return stamp < newest

    def store(self, cell, epoch, stored):
        if stored is None:
            STATS['CELL_DROP'] += 1
            if cell in self.rows: self.drop(cell)
        else: self.put(cell, epoch, stored[0], stored[1])

    # --- writes ---
    def write_cells(self, offset, data, appended=False):
        end = offset + len(data); ahead, ahead_to = [], 0
        read_ahead = max(len(data), READ_WINDOW)
        unshaped = appended and self.height == 0
        at = offset
        while at < end:
            cell = floor_cell(at)
            whole = at == cell and end - at >= CELL
            if whole:
                stop = min(end, slot(cell) + RUN); to = floor_cell(stop)
            else:
                to = min(end, cell + CELL)
            src = data[at - offset:to - offset]
            if whole:
                if not unshaped and at >= ahead_to:
                    ahead_to = min(floor_cell(end), slot(at) + read_ahead)
                    ahead = self.shapes(at, ahead_to)
                self.write_whole(at, src, ahead)
            else:
                self.write_part(cell, at - cell, src)
            at = to

    def write_whole(self, frm, src, ahead):
        to = frm + len(src); low, high = frm, to; inside, same = 0, None
        start = slot(frm)
        for sh in [s for s in ahead if start <= s.offset < to and s.end > frm and s.offset in self.rows and self.rows[s.offset] is s]:
            live = not self.stale(sh.offset, sh.epoch)
            if sh.offset < frm:
                if live:
                    low = min(sh.end, to); self.in_place(sh, frm - sh.offset, src[:low - frm])
                else: STATS['ROW_DROP'] += 1; self.drop(sh.offset)
            elif live and sh.wide and sh.end > to:
                high = sh.offset; self.in_place(sh, 0, src[high - frm:])
            else:
                inside += 1; same = sh if (live and not sh.masked) else None
        if low >= high: return
        if same is not None and inside == 1 and same.offset == low and same.length == high - low:
            self.in_place(same, 0, src[low - frm:high - frm]); return
        if inside: self.drop_range(low, high)
        self.put(low, self.epoch, src[low - frm:high - frm], None)

    def write_part(self, cell, low, src):
        old = None
        sh = self.covering(cell)
        if sh is not None:
            live = not self.stale(sh.offset, sh.epoch)
            if sh.wide:
                if live: self.in_place(sh, cell - sh.offset + low, src); return
                STATS['ROW_DROP'] += 1; self.drop(sh.offset)
            elif live: old = sh
        w = Window(old)
        w.data[low:low + len(src)] = src; w.set(low, low + len(src))
        self.store(cell, self.epoch, w.trim())

    def shrink(self, to):
        inside = to % CELL
        if to % RUN:
            cell = to - inside
            sh = self.covering(cell)
            if sh is not None and not (inside != 0 or sh.offset < cell): sh = None
            if sh is not None:
                stale = self.stale(sh.offset, sh.epoch)
                has_bytes = sh.offset == cell and not sh.wide
                if has_bytes and sh.masked and not stale:
                    w = Window(sh); w.cut(inside); self.store(cell, sh.epoch, w.trim())
                elif stale and not sh.wide: STATS['ROW_DROP'] += 1; self.drop(sh.offset)
                elif stale: pass
                elif to - sh.offset >= sh.length: pass
                elif sh.offset < cell:
                    if inside: self.part(sh, cell, inside)
                    self.keep(sh, cell - sh.offset)
                else: self.keep(sh, inside)
        if self.referenced: self.cut_piece(to)
        boundary = ceil_cell(to)
        low, high, first = 1, self.height, self.height + 1
        while low <= high:
            mid = low + (high - low) // 2
            if self.step(mid)[0] >= boundary: first = mid; high = mid - 1
            else: low = mid + 1
        self.epoch += 1; self.height = first
        STATS['STEP_PUT'] += 1; self.steps[first] = (boundary, self.epoch)
        self.cutoff = min(self.cutoff, to)

    # --- pieces ---
    def put_piece(self, offset, length, epoch, source_offset):
        STATS['PIECE_PUT'] += 1
        if offset not in self.pieces: bisect.insort(self.pkeys, offset)
        self.pieces[offset] = Piece(offset, length, epoch, source_offset)
    def take_pieces(self, a, b):
        STATS['PIECES_TAKE'] += 1
        i, j = bisect.bisect_left(self.pkeys, a), bisect.bisect_left(self.pkeys, b)
        out = [self.pieces.pop(k) for k in self.pkeys[i:j]]
        del self.pkeys[i:j]
        return out
    def piece_cover(self, at):
        STATS['PIECE_COVER'] += 1
        i = bisect.bisect_right(self.pkeys, at) - 1
        return self.pieces[self.pkeys[i]] if i >= 0 else None
    def cut_piece(self, to):
        STATS['PIECE_CUT'] += 1
        i = bisect.bisect_left(self.pkeys, to) - 1
        if i >= 0:
            p = self.pieces[self.pkeys[i]]
            if p.end > to: p.length = to - p.offset
    def clear_cells(self, a, b):
        if a % RUN:
            sh = self.covering(a)
            if sh is not None and sh.offset < a:
                if self.stale(sh.offset, sh.epoch): STATS['ROW_DROP'] += 1; self.drop(sh.offset)
                else: self.carve(sh, a, min(sh.end, b))
        if b % RUN:
            sh = self.covering(b - CELL)
            if sh is not None and sh.end > b:
                if self.stale(sh.offset, sh.epoch): STATS['ROW_DROP'] += 1; self.drop(sh.offset)
                else: self.carve(sh, sh.offset, b)
        self.drop_range(a, b)
    def claim(self, a, b, source_offset):
        self.clear_cells(a, b)
        if not self.referenced:
            STATS['LAYER_REFERENCED'] += 1; self.referenced = True
            self.put_piece(a, b - a, self.epoch, source_offset); return
        extended, tail = None, None
        before = self.piece_cover(a - 1) if a > 0 else None
        if before is not None and before.end >= a:
            old = (before.offset, before.length, before.epoch, before.source_offset)
            live = not self.stale(before.offset, before.epoch)
            if live and before.names(a, source_offset):
                extended = before.offset
                if before.end < b: STATS['PIECE_LENGTH'] += 1; before.length = b - before.offset
            elif before.end > a:
                STATS['PIECE_LENGTH'] += 1; before.length = a - before.offset
                if live and old[0] + old[1] > b: tail = Piece(*old)
        taken = self.take_pieces(a, b)
        if taken:
            last = max(taken, key=lambda p: p.end)
            if last.end > b and not self.stale(last.offset, last.epoch): tail = last
        end = b
        nxt = self.piece_cover(b) if tail is None else None
        if nxt is not None and nxt.offset == b and nxt.names(b, source_offset + (b - a)) \
                and not self.stale(nxt.offset, nxt.epoch):
            self.take_pieces(b, b + 1); end = nxt.end
        if extended is not None:
            if end > b: STATS['PIECE_LENGTH'] += 1; self.pieces[extended].length = end - extended
        else:
            self.put_piece(a, end - a, self.epoch, source_offset)
        if tail is not None:
            self.put_piece(b, tail.end - b, self.epoch, tail.source_offset + (b - tail.offset))

    def write_claimed(self, offset, data, claims, appended=False):
        end = offset + len(data); at = offset
        for (r_off, r_len, r_src) in claims:
            a, b, src = r_off, r_off + r_len, r_src
            # carried: every claim here is honoured (sequential writes, nothing in between)
            first, last = ceil_cell(a), floor_cell(b)
            if first >= last: continue
            if at < min(first, end):
                self.write_cells(at, data[at - offset:min(first, end) - offset], appended)
            self.claim(first, last, src + (first - a))
            at = max(at, min(last, end))
        if at < end: self.write_cells(at, data[at - offset:], appended)

    def piece_window(self, start, end):
        STATS['PIECE_WINDOW'] += 1
        i = bisect.bisect_right(self.pkeys, start) - 1
        lo = self.pkeys[i] if i >= 0 else start
        a, b = bisect.bisect_left(self.pkeys, lo), bisect.bisect_left(self.pkeys, end)
        return [self.pieces[k] for k in self.pkeys[a:b]]


def compose(layers, offset, length):
    """compose_layers: the local bytes of one window, the inherited mask, the references"""
    assert length <= READ_WINDOW
    first = layers[0]
    start = min(offset, first.size); end = min(offset + length, first.size)
    n = end - start
    data = bytearray(n); decided = bytearray(n); refs = []
    out = {'start': start, 'end': end, 'data': data, 'refs': refs, 'decided': decided}
    if n == 0: return out
    state = {'open': n}
    def settle(a, b):
        a = min(max(a, start), end) - start; b = min(max(b, start), end) - start
        if a >= b: return
        seg = decided[a:b]; free = seg.count(0)
        state['open'] -= free
        if free == len(seg): decided[a:b] = b'\x01' * len(seg)
        elif free: decided[a:b] = seg.replace(b'\x00', b'\x01')
    for depth, layer in enumerate(layers):
        if depth: settle(layer.size, end)
        if state['open'] == 0: break
        for row in layer.cell_range(start, end):
            if layer.stale(row.offset, row.epoch): continue
            a = max(start, row.offset); b = min(end, row.offset + row.length)
            if a >= b: continue
            sa, sb = a - start, b - start
            if row.mask is None and (state['open'] == n or decided[sa:sb].count(0) == sb - sa):
                data[sa:sb] = row.data[a - row.offset:b - row.offset]
                decided[sa:sb] = b'\x01' * (sb - sa); state['open'] -= sb - sa
                continue
            for x in range(a, b):
                s, i = x - start, x - row.offset
                if decided[s] == 0 and row.valid(i):
                    data[s] = row.data[i]; decided[s] = 1; state['open'] -= 1
        if layer.referenced and state['open']:
            state['open'] -= compose_pieces(layer, start, end, decided, refs)
        settle(layer.cutoff, end)
        if state['open'] == 0: break
    return out


def compose_pieces(layer, start, end, decided, refs):
    rows = layer.piece_window(start, end)
    assert len(rows) < WINDOW_ROWS
    taken = 0
    for p in rows:
        a = max(start, p.offset); b = min(end, p.end)
        if a >= b or layer.stale(p.offset, p.epoch): continue
        at, run = a, None
        while at < b:
            nxt = min(b, floor_cell(at) + CELL)
            seg = decided[at - start:nxt - start]
            if seg.count(0) == 0: at, run = nxt, None; continue
            if run is None:
                assert len(refs) < READ_REFERENCES
                refs.append([at, 0, p.source_offset + (at - p.offset)]); run = at
            tag = len(refs) + 1
            zeros = seg.count(0); taken += zeros
            decided[at - start:nxt - start] = seg.replace(b'\x00', bytes([tag]))
            refs[-1][1] = nxt - refs[-1][0]
            at = nxt
    return taken


class Base:
    """the committed file: random bytes, in pieces of PIECE bytes (the last one shorter)"""
    BLOCK = 1 << 17
    def __init__(self, size, seed=1):
        self.size, self.seed = size, seed
        self.block = lru_cache(maxsize=16)(self._block)
    def _block(self, k): return random.Random(self.seed * 1_000_003 + k).randbytes(self.BLOCK)
    def read(self, off, n):
        n = max(0, min(n, self.size - off)); out = bytearray()
        while n:
            k, i = divmod(off, self.BLOCK); take = min(n, self.BLOCK - i)
            out += self.block(k)[i:i + take]; off += take; n -= take
        return out
    def chunks_from(self, off):
        j = off // PIECE
        while j * PIECE < self.size:
            yield j * PIECE, min(PIECE, self.size - j * PIECE)
            j += 1


def file_window(base, read):
    """read.rs file_window: inherited bytes from one Base range, then reference ranges"""
    data, decided, start = read['data'], read['decided'], read['start']
    zeros = [i for i in (decided.find(0),) if i >= 0]
    base_read = 0
    if zeros:
        lo = decided.find(0); hi = decided.rfind(0) + 1
        span = base.read(start + lo, hi - lo); base_read = hi - lo
        STATS['BASE_RANGE'] += 1
        for s in range(lo, hi):
            if decided[s] == 0:
                k = s - lo
                data[s] = span[k] if k < len(span) else 0
    for (off, length, src) in read['refs']:
        STATS['REFERENCE_READ'] += 1
        got = base.read(src, length)
        for k in range(length):
            if decided[off - start + k] > 1: data[off - start + k] = got[k]
    return bytes(data), base_read


class WriteRun:
    """recognize.rs, simplified: shift 0, carry across request ends, FOLLOW_MISSES"""
    def __init__(self, base):
        self.base = base; self.delta = None; self.file_start = self.file_end = self.source_end = 0
        self.carry = None   # (stored_start, stored_end, chunk_offset, chunk_length, first bytes)
        self.hashed = 0
    def recognize(self, off, data):
        if len(data) < RECOGNIZE_BYTES: return []
        ranges = []; end = off + len(data)
        def claim(file, length, source):
            if ranges and ranges[-1][0] + ranges[-1][1] == file and ranges[-1][2] + ranges[-1][1] == source:
                ranges[-1][1] += length; return True
            if len(ranges) == WRITE_CLAIMS: return False
            ranges.append([file, length, source]); return True
        at = off
        carry, self.carry = self.carry, None
        if carry is not None:
            s0, s1, c_off, c_len, head = carry
            rest = c_off + c_len - off
            if s1 == off and rest <= len(data):
                self.hashed += rest
                if head + data[:rest] == self.base.read(c_off, c_len):
                    frm = c_off
                    if self.file_end == c_off and self.source_end == c_off:
                        frm = max(floor_cell(frm), self.file_start)
                    frm = max(frm, s0, off - RUN)
                    ranges.append([frm, off + rest - frm, frm]); at = off + rest
        if self.delta is None:
            # the search: the first committed piece wholly inside the bytes, at shift 0
            for c_off, c_len in self.base.chunks_from(off):
                if c_off < off: continue
                if c_off + c_len > end: break
                self.hashed += c_len
                if data[c_off - off:c_off - off + c_len] == self.base.read(c_off, c_len):
                    self.delta = 0; at = c_off; break
        crossing = None
        if self.delta is not None:
            misses = 0
            for c_off, c_len in self.base.chunks_from(at):
                if c_off < at: continue
                if c_off + c_len > end:
                    if c_off < end and misses == 0: crossing = (c_off, c_len)
                    break
                self.hashed += c_len
                if data[c_off - off:c_off - off + c_len] == self.base.read(c_off, c_len):
                    if not claim(c_off, c_len, c_off): break
                    misses = 0
                else:
                    misses += 1
                    if misses == FOLLOW_MISSES: break
        if crossing is not None:
            c_off, c_len = crossing
            self.hashed += end - c_off
            self.carry = (off, end, c_off, c_len, bytes(data[c_off - off:]))
        if ranges:
            last = ranges[-1]
            self.file_start, self.file_end, self.source_end = last[0], last[0] + last[1], last[2] + last[1]
        return [tuple(r) for r in ranges]


# ---------- the story ----------
EDIT_AT = {8 * MiB: 3_000_000, 24 * MiB: 9_000_000, 256 * MiB: 96_000_000, 1024 * MiB: 384_000_000}
LINE = 40

def edited(base, at):
    old = base.read(at, LINE)
    return bytes(b ^ 0x5A for b in old)   # every byte differs, same length

def expected_window(base, at, line, off, n):
    out = bytearray(base.read(off, n))
    a, b = max(off, at), min(off + n, at + LINE)
    if a < b: out[a - off:b - off] = line[a - at:b - at]
    return bytes(out)

def payload(layer):
    rows = len(layer.rows)
    data = sum(r.length for r in layer.rows.values())
    masks = sum(len(r.mask) for r in layer.rows.values() if r.mask is not None)
    return rows, data, masks, len(layer.pieces)

def story_in_place(F):
    base = Base(F); at = EDIT_AT[F]; line = edited(base, at)
    STATS.clear()
    layer = Layer(gen=1, size=F, cutoff=F)       # put_inode: the lower length
    layer.write_cells(at, line)
    write_stats = dict(STATS)
    STATS.clear()
    w0 = at - at % READ_WINDOW
    r = compose([layer], w0, READ_WINDOW)
    local = sum(1 for d in r['decided'] if d == 1)
    got, base_read = file_window(base, r)
    assert got == expected_window(base, at, line, w0, READ_WINDOW)
    read_stats = dict(STATS)
    return dict(base=base, at=at, layer=layer, write_stats=write_stats, read_stats=read_stats,
                window=w0, local=local, base_read=base_read, refs=len(r['refs']))

def story_rewrite(F, check_all=False, keep_states=()):
    base = Base(F); at = EDIT_AT[F]; line = edited(base, at)
    STATS.clear()
    layer = Layer(gen=1, size=F, cutoff=F)
    layer.shrink(0); layer.size = 0                # O_TRUNC: setattr size 0
    truncate_stats = dict(STATS)
    run = WriteRun(base); states = {}
    STATS.clear()
    peak_rows = 0
    for k in range(F // KERNEL_WRITE):
        off = k * KERNEL_WRITE
        data = expected_window(base, at, line, off, KERNEL_WRITE)
        claims = run.recognize(off, data)
        if claims: layer.write_claimed(off, data, claims, appended=True)
        else: layer.write_cells(off, data, appended=True)
        layer.size = max(layer.size, off + len(data))
        peak_rows = max(peak_rows, len(layer.rows))
        if k + 1 in keep_states:
            states[k + 1] = dict(pieces=[(p.offset, p.end) for p in sorted(layer.pieces.values(), key=lambda p: p.offset)],
                                 rows=[(r.offset, r.length) for r in sorted(layer.rows.values(), key=lambda r: r.offset)])
    write_stats = dict(STATS)
    STATS.clear()
    w0 = at - at % READ_WINDOW
    r = compose([layer], w0, READ_WINDOW)
    got, base_read = file_window(base, r)
    assert got == expected_window(base, at, line, w0, READ_WINDOW)
    read_refs = [tuple(x) for x in r['refs']]
    read_stats = dict(STATS)
    windows = range(0, F, READ_WINDOW) if check_all else \
        sorted(set([0, w0 - READ_WINDOW, w0, w0 + READ_WINDOW, F - READ_WINDOW] +
                   [random.Random(5).randrange(F // READ_WINDOW) * READ_WINDOW for _ in range(32)]))
    for w in windows:
        g, _ = file_window(base, compose([layer], w, READ_WINDOW))
        assert g == expected_window(base, at, line, w, READ_WINDOW), w
    return dict(base=base, at=at, layer=layer, truncate_stats=truncate_stats, write_stats=write_stats,
                read_stats=read_stats, read_refs=read_refs, base_read=base_read, states=states,
                hashed=run.hashed, peak_rows=peak_rows, checked=len(windows))


# ---------- a random test against a reference byte array ----------
def random_check(ops=3000, seed=7, debug=False):
    rnd = random.Random(seed); log = []
    F = 256 * 1024
    base = Base(F, seed=3)
    expect = bytearray(base.read(0, F))
    layers = []             # newest first
    def top():
        if not layers or layers[0].gen < gen[0]:
            lower = layers[0].size if layers else F
            layers.insert(0, Layer(gen[0], lower, lower)); del layers[LAYERS_LIMIT:]
        return layers[0]
    gen = [1]; reads = 0
    for _ in range(ops):
        op = rnd.random()
        if op < 0.40:
            off = rnd.randrange(0, F + 20_000); n = rnd.choice([1, 7, 100, 4096, 5000, 40_000, 70_000])
            data = bytes(rnd.randrange(256) for _ in range(min(n, 300))) * (n // 300 + 1)
            data = data[:n]
            if rnd.random() < 0.15: data = bytes(n)       # written zeros
            L = top(); old = L.size
            L.write_cells(off, data, appended=off >= old)
            L.size = max(old, off + n); log.append(('write', off, n))
            if len(expect) < off: expect += bytes(off - len(expect))
            expect[off:off + n] = data
        elif op < 0.52:
            # bytes equal to the Base at the same place, claimed: whole cells become a piece
            off = rnd.randrange(0, F - 1); n = min(rnd.choice([9000, 30_000, 100_000]), F - off)
            data = base.read(off, n)
            L = top(); old = L.size
            L.write_claimed(off, data, [(off, n, off)], appended=off >= old)
            L.size = max(old, off + n); log.append(('claimed', off, n))
            if len(expect) < off: expect += bytes(off - len(expect))
            expect[off:off + n] = data
        elif op < 0.66:
            to = rnd.randrange(0, len(expect) + 1)
            L = top()
            if to < L.size: L.shrink(to)
            L.size = to; del expect[to:]; log.append(('shrink', to))
        elif op < 0.74:
            to = len(expect) + rnd.randrange(0, 50_000)
            L = top(); L.size = to; expect += bytes(to - len(expect)); log.append(('regrow', to))   # regrow: zeros
        elif op < 0.80:
            # capture: a new live page. No install or fold is modelled, so up to
            # LAYERS_LIMIT generations stack up. LayerFS's view never holds more than two
            # (an unlinked open file, three: lifetime/orphan.rs); the test goes to the
            # query's bound of four to exercise the composition harder than it is used.
            if gen[0] < LAYERS_LIMIT: gen[0] += 1; log.append(('capture',))
        else:
            if not layers: continue
            off = rnd.randrange(0, len(expect) + 10); n = rnd.choice([1, 100, 4096, 70_000, READ_WINDOW])
            got, _ = file_window(base, compose(layers, off, n))
            assert got == bytes(expect[off:off + n]), ('mismatch', off, n)
            reads += 1
        if debug and layers:
            for w in range(0, len(expect), 65536):
                got, _ = file_window(base, compose(layers, w, 65536))
                if got != bytes(expect[w:w + 65536]):
                    bad = next(i for i in range(len(got)) if got[i] != expect[w + i]) if len(got) == len(expect[w:w+65536]) else -1
                    print(log[-6:], 'first bad byte', w + bad, len(got), len(expect[w:w+65536]))
                    x = w + bad
                    r = compose(layers, w, 65536)
                    print('decided', r['decided'][bad], 'got', got[bad], 'want', expect[x], 'base', base.read(x, 1))
                    for L in layers:
                        rr = [ (k, L.rows[k].length, L.rows[k].epoch, L.rows[k].masked) for k in L.keys if k <= x < L.rows[k].end]
                        print('layer gen', L.gen, 'size', L.size, 'cutoff', L.cutoff, 'epoch', L.epoch, 'height', L.height, 'steps', {d: L.steps[d] for d in range(1, L.height+1)}, 'rows', rr,
                              'pieces', [(p.offset, p.end, p.epoch) for p in L.pieces.values() if p.offset <= x < p.end])
                    return None
    return reads, gen[0], max(len(l.steps) for l in layers)


# ---------- the staircase, as payload.rs's tall-staircase test ----------
def staircase(steps=1500):
    layer = Layer(gen=1, size=0, cutoff=0)
    pattern = lambda n, s: bytes((i * 31 + s) % 251 for i in range(n))
    layer.write_cells(0, pattern(8 * CELL, 6)); layer.size = 8 * CELL
    for extra in range(steps // 32 + 2):
        off = (8 + extra * 32) * CELL
        layer.write_cells(off, pattern(WRITE_WINDOW, extra)); layer.size = max(layer.size, off + WRITE_WINDOW)
    cost = []
    for s in range(steps):
        boundary = (8 + s) * CELL + 100
        top = layer.size
        STATS.clear(); layer.shrink(boundary); layer.size = boundary
        cost.append(STATS['STEP_GET'])
        layer.size = top; layer.write_cells(top - 1, b'\x07')
    STATS.clear(); layer.shrink(3 * CELL + 1); collapse = STATS['STEP_GET']
    return cost[1], cost[-1], max(cost), collapse, layer.height, math.ceil(math.log2(steps)) + 1


def fmt(n): return f'{n:,}'

def model():
    t0 = time.process_time()
    out = {}
    print('constants: CELL', CELL, 'MASK_BYTES', MASK_BYTES, 'RUN', RUN, 'READ_WINDOW', READ_WINDOW,
          'WRITE_WINDOW', WRITE_WINDOW, 'WRITE_CLAIMS', WRITE_CLAIMS, 'READ_REFERENCES', READ_REFERENCES,
          'WINDOW_ROWS', WINDOW_ROWS)
    reads, gens, steps = random_check()
    print(f'random check: 3,000 operations over a 256 KiB Base, {reads} composed reads equal the reference, '
          f'{gens} generations, up to {steps} steps in one layer')
    for F in EDIT_AT:
        ip = story_in_place(F)
        rows, data, masks, pieces = payload(ip['layer'])
        rw = story_rewrite(F, check_all=F <= 24 * MiB, keep_states=(1, 68, 69, F // KERNEL_WRITE))
        rrows, rdata, rmasks, rpieces = payload(rw['layer'])
        out[F] = (data + masks, rdata + rmasks)
        print(f'\n== {F // MiB} MiB, line at byte {fmt(ip["at"])} (cell {fmt(ip["at"] // CELL)}, '
              f'{fmt(ip["at"] % CELL)} bytes into it; slot {fmt(ip["at"] // RUN)})')
        print(f'  in place: rows {rows}, data {fmt(data)} B, mask {fmt(masks)} B, pieces {pieces}; '
              f'write statements {ip["write_stats"]}')
        print(f'  in place read of window {fmt(ip["window"])}: local bytes {fmt(ip["local"])}, '
              f'one Base range of {fmt(ip["base_read"])} B, references {ip["refs"]}; statements {ip["read_stats"]}')
        print(f'  rewrite: truncate statements {rw["truncate_stats"]}')
        print(f'  rewrite: {F // KERNEL_WRITE} writes; statements {rw["write_stats"]}; hashed {fmt(rw["hashed"])} B; '
              f'most rows at once {rw["peak_rows"]}')
        print(f'  rewrite end: rows {rrows} ({[(fmt(r.offset), fmt(r.length)) for r in rw["layer"].rows.values()]}), '
              f'data {fmt(rdata)} B, pieces {rpieces}: '
              f'{[(fmt(p.offset), fmt(p.end), fmt(p.source_offset)) for p in sorted(rw["layer"].pieces.values(), key=lambda p: p.offset)]}')
        print(f'  rewrite read of the window: references {[(fmt(a), fmt(b)) for a, b, _ in rw["read_refs"]]}, '
              f'Base range {fmt(rw["base_read"])} B; statements {rw["read_stats"]}; windows checked {rw["checked"]}')
        if F == 24 * MiB:
            for k, s in rw['states'].items():
                print(f'  after write {k}: pieces {[(fmt(a), fmt(b)) for a, b in s["pieces"]]} rows {[(fmt(a), fmt(b)) for a, b in s["rows"]]}')
        print(f'  overlayfs copy-up: {fmt(F)} B; LayerFS stored in place {fmt(data + masks)} B '
              f'({F / (data + masks):,.0f}x less), after a rewrite {fmt(rdata)} B ({F / rdata:,.0f}x less)')
    # call after call (the Overlay story): calls 1 and 5 to 130 edit the line again, each in a
    # fresh Notebook; what a call's commit stores (54,761 B) is chapter 1's modelled upper bound
    # (layerfs-overlay-layerfs.py --model), quoted, not computed here
    row = out[24 * MiB][0]; edits = 1 + (130 - 4); commit = 54_761
    print(f'\ncall after call: {edits} edits by call 130; overlayfs copies {fmt(24 * MiB)} B each, '
          f'{fmt(edits * 24 * MiB)} B in all; LayerFS writes {fmt(row)} B each, {fmt(edits * row)} B in all; '
          f'commits at most {fmt(edits * commit)} B; copy / commit {24 * MiB / commit:.0f}x, copy / row {24 * MiB / row:,.0f}x')
    first, last, most, collapse, height, bound = staircase()
    print(f'\nstaircase: 1,500 shrinks; step reads per shrink {first} (second) to {last} (last), at most {most}; '
          f'collapse {collapse}; final height {height}; log2 bound {bound}')
    cpu = time.process_time() - t0
    rss = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
    rss = rss / (1 << 20) if sys.platform == 'darwin' else rss / 1024
    print(f'\nmodel: {cpu:.1f} s CPU, peak RSS {rss:.0f} MiB (Python {sys.version.split()[0]})')
    return out


# ---------- pictures ----------
def oklab(L, C, h):
    return L, C * math.cos(math.radians(h)), C * math.sin(math.radians(h))

def srgb(L, a, b):
    l_ = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
    m_ = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
    s_ = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3
    rgb = (4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
           -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
           -0.0041960863 * l_ - 0.7034186147 * m_ + 1.7076147010 * s_)
    def g(x):
        x = min(1, max(0, x)); return 12.92 * x if x <= 0.0031308 else 1.055 * x ** (1 / 2.4) - 0.055
    return '#' + ''.join(f'{round(g(x) * 255):02x}' for x in rgb)

def oklch(L, C, h): return srgb(*oklab(L, C, h))

# the site's light colour tokens (math-zen/tokens.css), as oklch
TOKENS = {
    'color-surface': (0.994, 0.005, 95), 'color-ink': (0.29, 0.037, 156), 'color-muted': (0.48, 0.023, 147),
    'color-rule': (0.88, 0.021, 125), 'color-figure': (1.0, 0, 0),
    'color-language-soft': (0.935, 0.024, 295), 'color-language-ink': (0.44, 0.067, 295),
    'color-plot-red': (0.58, 0.15, 25), 'color-plot-blue': (0.55, 0.12, 250),
    'color-plot-green': (0.55, 0.11, 155), 'color-plot-orange': (0.66, 0.14, 60),
}
ORANGE = oklch(*TOKENS['color-plot-orange'])   # the live page
GREEN = oklch(*TOKENS['color-plot-green'])     # a piece: shared, no bytes copied
RED = oklch(*TOKENS['color-plot-red'])         # overlayfs
SURFACE = oklch(*TOKENS['color-surface'])      # the Base
INK_T, MUTED_T, RULE_T = (oklch(*TOKENS[k]) for k in ('color-ink', 'color-muted', 'color-rule'))

def mixed(name, p):
    """color-mix(in oklab, var(--name) p%, var(--color-figure))"""
    L, a, b = oklab(*TOKENS[name]); q = p / 100
    return srgb(L * q + 1.0 * (1 - q), a * q, b * q)

def resolve(text):
    text = re.sub(r'color-mix\(in oklab, var\(--([a-z-]+)\) ([\d.]+)%, var\(--color-figure\)\)',
                  lambda m: mixed(m.group(1), float(m.group(2))), text)
    return re.sub(r'var\(--([a-z-]+)\)', lambda m: oklch(*TOKENS[m.group(1)]), text)


# The stills of the three movable pictures are drawn by their own scripts: node runs the
# picture's draw() at one step against a tiny stand-in for the DOM, and the colour tokens
# are resolved here, so a still always matches its live version.
RENDER_JS = r'''
const fs = require('fs'); const vm = require('vm');
const [file, call] = process.argv.slice(-2);
class El {
  constructor(tag) { this.tag = tag; this.attrs = {}; this.kids = []; this.style = {}; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  append(...ns) { for (const n of ns) this.kids.push(typeof n === 'string' ? { str: n } : n); }
  replaceChildren() { this.kids = []; }
  set textContent(v) { this.kids = [{ str: String(v) }]; }
}
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const out = (n) => n.str != null ? esc(n.str)
  : `<${n.tag}${Object.entries(n.attrs).map(([k, v]) => ` ${k}="${esc(v)}"`).join('')}>${n.kids.map(out).join('')}</${n.tag}>`;
const ctx = {
  document: { createElementNS: (ns, t) => new El(t), createElement: (t) => new El(t),
              createTextNode: (s) => ({ str: s }), querySelectorAll: () => [] },
  matchMedia: () => ({ matches: true }), performance: { now: () => 0 },
  requestAnimationFrame() {}, cancelAnimationFrame() {}, setTimeout() {}, clearTimeout() {},
};
vm.runInNewContext(fs.readFileSync(file, 'utf8') +
  `\n;globalThis.__g = svg('g', { style: 'stroke: none' }); draw(__g, ${call}); globalThis.__wh = [W, H];`, ctx);
process.stdout.write(JSON.stringify({ wh: ctx.__wh, body: out(ctx.__g) }));
'''

def node():
    for cand in (shutil.which('node'), os.path.expanduser('~/.nvm/versions/node/v24.21.0/bin/node')):
        if cand and os.path.exists(cand): return cand
    sys.exit('node is needed to draw the stills of the movable pictures')

def still(outdir, name, call, title):
    js = os.path.join(outdir, f'{name}.js')
    res = json.loads(subprocess.run([node(), '-e', RENDER_JS, js, call], check=True, capture_output=True, text=True).stdout)
    W, H = res['wh']
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" '
           f'font-family="\'DM Sans\', system-ui, sans-serif" font-size="12" fill="{MUTED_T}">\n<title>{title}</title>\n'
           f'{resolve(res["body"])}\n</svg>\n')
    open(os.path.join(outdir, f'{name}.svg'), 'w').write(svg)


def rect(o, x, y, w, h, fill=PAPER, stroke=INK, sw=1, dash=None, rx=2, opacity=1):
    o.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{max(0, w):.1f}" height="{h:.1f}" rx="{rx}" fill="{fill}" stroke="{stroke}" '
             f'stroke-width="{sw}"' + (f' stroke-dasharray="{dash}"' if dash else '') + (f' opacity="{opacity}"' if opacity != 1 else '') + '/>')

def line(o, x1, y1, x2, y2, col=MUTED, sw=1, dash=None):
    o.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{col}" stroke-width="{sw}"' +
             (f' stroke-dasharray="{dash}"' if dash else '') + '/>')

def arrow(o, x, y1, y2, col, sw=1.1, dash='3 2'):
    line(o, x, y1, x, y2, col, sw, dash)
    o.append(f'<path d="M{x - 3:.1f} {y2 - 4:.1f} L{x:.1f} {y2:.1f} L{x + 3:.1f} {y2 - 4:.1f}" fill="none" stroke="{col}" stroke-width="{sw}"/>')

def marker(o, f, x, y, n):
    o.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="7.5" fill="{PAPER}" stroke="{INK}" stroke-width="1"/>')
    f.text(x, y + 4, str(n), anchor='middle', fill=INK, weight=600, size=11, halo=False)


def layer_svg(fname):
    """a read looking down through one layer of a file, 64 KiB: what decides each byte"""
    W, H = 360, 314
    f = Figure(W, H, 'A read looking down through one layer of a file: written bytes stop it, a piece points into the Base, '
                     'everything else falls through, and past the cutoff nothing does')
    o = f.o
    f.title('A read looks down through one layer (64 KiB shown)', 12, 18)
    x0, x1 = 12, W - 12
    X = lambda b: x0 + (x1 - x0) * b / (64 * 1024)
    cut = 12 * CELL + 1500
    yl, yb, h = 62, 130, 24
    f.text(x0, 36, 'this layer (the live page), over the Base', fill=INK, size=11)
    rect(o, X(0), yl, X(64 * 1024) - X(0), h, PAPER, ORANGE, 1.1, '3 2')
    for c in range(1, 16):
        line(o, X(c * CELL), yl + h - 4, X(c * CELL), yl + h, RULE, 1)
    # 1: masked cell 0, bytes 1,500..2,999 written, stored prefix 0..2,999
    rect(o, X(0), yl, X(3000) - X(0), h, PAPER, MUTED, 0.8, '2 2')
    rect(o, X(1500), yl, X(3000) - X(1500), h, ORANGE, INK, 0.6, rx=0)
    # 2: dense run, cells 2..5
    rect(o, X(2 * CELL), yl, X(6 * CELL) - X(2 * CELL), h, ORANGE, INK, 0.6)
    for c in range(3, 6): line(o, X(c * CELL), yl, X(c * CELL), yl + h, INK, 0.5)
    # 4: piece, cells 7..10
    rect(o, X(7 * CELL), yl, X(11 * CELL) - X(7 * CELL), h, mixed('color-plot-green', 28), GREEN, 1.2)
    # the Base, hidden past the cutoff
    rect(o, X(0), yb, X(64 * 1024) - X(0), h, SURFACE, RULE)
    rect(o, X(cut), yl + h + 2, X(64 * 1024) - X(cut), yb + h - yl - h - 2, mixed('color-muted', 11), 'none', 0, rx=0)
    f.text(X(5.5 * CELL), yb + 16, 'the Base', anchor='middle', size=11, fill=MUTED)
    f.text((X(cut) + X(64 * 1024)) / 2, yb + 16, 'zeros', anchor='middle', size=11, fill=INK, weight=600)
    # what decides each byte
    for b in (500, 1100, 1.5 * CELL, 6.5 * CELL, 11.5 * CELL):            # falls through
        arrow(o, X(b), yl + h + 3, yb - 3, MUTED)
    for b in (7.5 * CELL, 8.5 * CELL, 9.5 * CELL, 10.5 * CELL):            # a piece points into the Base
        arrow(o, X(b), yl + h + 3, yb - 3, GREEN, 1.5, None)
    for b in (2250, 3 * CELL, 4.5 * CELL):                                  # decided here
        line(o, X(b) - 4, yl + h + 5, X(b) + 4, yl + h + 5, INK, 2)
    line(o, X(cut), yl - 8, X(cut), yb + h + 4, INK, 2)
    f.text(X(cut) - 4, yb + h + 16, 'cutoff', anchor='end', fill=INK, weight=600, size=11)
    for n, b in ((1, 1500), (2, 4 * CELL), (3, 6.5 * CELL), (4, 9 * CELL), (5, 14.2 * CELL)):
        marker(o, f, X(b), yl - 12, n)
    notes = [
        (0, '1  a masked cell: 3,000 B and a 375 B mask; 1,500 bytes', INK),
        (1, 'written (they stop the read), 1,500 fall through', MUTED),
        (0, '2  a dense run of 4 cells, 16 KiB: decided here, no mask', INK),
        (0, '3  holes, no row: the Base shows through', INK),
        (0, '4  a piece over 4 cells: green arrows to the committed', INK),
        (1, 'bytes it names; 16 KiB read, 0 B stored', MUTED),
        (0, '5  past the cutoff the Base is hidden: an undecided byte', INK),
        (1, 'reads as zero, even where the Base has bytes', MUTED),
    ]
    for k, (ind, t, col) in enumerate(notes):
        f.text(x0 + 14 * ind, 196 + 14 * k, t, size=11, fill=col)
    f.save(fname)


def copied_svg(fname, out):
    W, H = 360, 284
    f = Figure(W, H, 'Bytes a one-line change leaves stored: LayerFS against overlayfs, by file size')
    o = f.o
    f.title('Bytes stored for one changed 40-byte line (log scale)', 12, 18)
    for k, (col, t) in enumerate([(ORANGE, 'LayerFS, line written in place'), (GREEN, 'LayerFS, file rewritten'),
                                  (RED, 'overlayfs, copy-up')]):
        x, y = (12, 28) if k == 0 else (200, 28) if k == 1 else (12, 44)
        rect(o, x, y, 10, 10, col, 'none', 0, rx=1)
        f.text(x + 14, y + 9, t, size=11)
    x0, x1 = 58, W - 76
    lo, hi = 1, 10
    X = lambda v: x0 + (x1 - x0) * (math.log10(v) - lo) / (hi - lo)
    sup = '⁰¹²³⁴⁵⁶⁷⁸⁹'
    for e in range(lo, hi + 1, 3):
        line(o, X(10 ** e), 62, X(10 ** e), H - 24, RULE, 1)
        f.text(X(10 ** e), H - 10, '10' + ''.join(sup[int(d)] for d in str(e)), anchor='middle', size=11, halo=False)
    y = 66
    for F, (inplace, rewrite) in out.items():
        name = f'{F // MiB} MiB' if F < 1024 * MiB else '1 GiB'
        f.text(10, y + 21, name, fill=INK, weight=600, size=11)
        for k, (v, col) in enumerate([(inplace, ORANGE), (rewrite, GREEN), (F, RED)]):
            yy = y + k * 14
            rect(o, x0, yy, X(v) - x0, 10, col, 'none', 0, rx=1)
            f.text(X(v) + 4, yy + 9, fmt(v), size=11)
        y += 49
    f.save(fname)


if __name__ == '__main__':
    outdir = next((a for a in sys.argv[1:] if not a.startswith('--')), '.')
    os.makedirs(outdir, exist_ok=True)
    if '--model' in sys.argv:
        out = model()
    else:
        out = {}
        for F in EDIT_AT:
            ip = story_in_place(F)
            r, d, m, _ = payload(ip['layer'])
            rw = story_rewrite(F)
            _, rd, rm, _ = payload(rw['layer'])
            out[F] = (d + m, rd + rm)
    layer_svg(os.path.join(outdir, 'layer.svg'))
    copied_svg(os.path.join(outdir, 'copied.svg'), out)
    still(outdir, 'calls', 'stateAt(7, 1)',
          'Call 5 edits big.txt again: overlayfs copies all 25,165,824 bytes up once more, while LayerFS writes one '
          '1,269-byte cell row and every other byte falls through to the Base; after two edits overlayfs has copied '
          '50,331,648 bytes and LayerFS has written 2,538')
    still(outdir, 'edit', "stateAt('line', 4, 1)",
          'The 40-byte line written in place: one cell row in the Notebook, and a read of the 128 KiB around it '
          'that takes 40 bytes from the row and the rest from the Base in one range of 131,072 bytes')
    still(outdir, 'staircase', 'stateAt(7, 1)',
          'The shrink staircase after three shrinks: steps at cell 6 (epoch 2) and cell 8 (epoch 3); rows under the '
          'staircase are stale, and the row at cell 13, stamped 1, is stale under the step at 8')
