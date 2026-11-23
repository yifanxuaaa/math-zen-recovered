# Figures and numbers for "Bytes in the Overlay: Cells, Pieces and Fall-Through in LayerFS".
#
#   python3 tools/figures/cells-pieces-and-fall-through-in-layerfs.py \
#       ../find-peace-in-math/notes/cells-pieces-and-fall-through-in-layerfs/assets [--model]
#
# edit.svg       the plain version of edit.js: its last step in "Write the line" mode, the
#                40-byte line written in place in the 24 MiB file, one masked cell, the
#                rest falling through to the Base, and the overlayfs copy-up bar.
# layer.svg      one layer of a file: a masked cell, a dense run inside its 32 KiB slot,
#                a piece, a hole, and the cutoff above which nothing falls through.
# staircase.svg  the shrink staircase: three steps, cells stamped with epochs, the stale
#                ones faded, and the binary search for one cell.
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
import bisect, math, os, random, resource, sys, time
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
    first, last, most, collapse, height, bound = staircase()
    print(f'\nstaircase: 1,500 shrinks; step reads per shrink {first} (second) to {last} (last), at most {most}; '
          f'collapse {collapse}; final height {height}; log2 bound {bound}')
    cpu = time.process_time() - t0
    rss = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
    rss = rss / (1 << 20) if sys.platform == 'darwin' else rss / 1024
    print(f'\nmodel: {cpu:.1f} s CPU, peak RSS {rss:.0f} MiB (Python {sys.version.split()[0]})')
    return out


# ---------- pictures ----------
def oklch(L, C, h):
    a, b = C * math.cos(math.radians(h)), C * math.sin(math.radians(h))
    l_ = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
    m_ = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
    s_ = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3
    rgb = (4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
           -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
           -0.0041960863 * l_ - 0.7034186147 * m_ + 1.7076147010 * s_)
    def g(x):
        x = min(1, max(0, x)); return 12.92 * x if x <= 0.0031308 else 1.055 * x ** (1 / 2.4) - 0.055
    return '#' + ''.join(f'{round(g(x) * 255):02x}' for x in rgb)

ORANGE = oklch(0.66, 0.14, 60)     # --color-plot-orange: the live page
BLUE = oklch(0.55, 0.12, 250)      # --color-plot-blue: the sealed page
GREEN = oklch(0.55, 0.11, 155)     # --color-plot-green: shared, no bytes copied
RED = oklch(0.58, 0.15, 25)        # --color-plot-red: overlayfs
SURFACE = oklch(0.994, 0.005, 95)  # --color-surface: the Base
TONE_SOFT = oklch(0.935, 0.024, 295); TONE_INK = oklch(0.44, 0.067, 295)
def tint(col, a):
    c = [int(col[i:i + 2], 16) for i in (1, 3, 5)]
    return '#' + ''.join(f'{round(255 - (255 - x) * a):02x}' for x in c)

def defs(o):
    o.append('<defs><pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">'
             f'<rect width="5" height="5" fill="{PAPER}"/><line x1="2" y1="0" x2="2" y2="5" stroke="{RULE}" stroke-width="2"/></pattern>'
             f'<pattern id="zero" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="{PAPER}"/>'
             f'<circle cx="3" cy="3" r="0.9" fill="{MUTED}"/></pattern></defs>')

def rect(o, x, y, w, h, fill=PAPER, stroke=INK, sw=1, dash=None, rx=2, opacity=1):
    o.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{max(0, w):.1f}" height="{h:.1f}" rx="{rx}" fill="{fill}" stroke="{stroke}" '
             f'stroke-width="{sw}"' + (f' stroke-dasharray="{dash}"' if dash else '') + (f' opacity="{opacity}"' if opacity != 1 else '') + '/>')

def line(o, x1, y1, x2, y2, col=MUTED, sw=1, dash=None):
    o.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{col}" stroke-width="{sw}"' +
             (f' stroke-dasharray="{dash}"' if dash else '') + '/>')


def marker(o, f, x, y, n):
    o.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="7" fill="{PAPER}" stroke="{INK}" stroke-width="1"/>')
    f.text(x, y + 4, str(n), anchor='middle', fill=INK, weight=600, size=10, halo=False)


def layer_svg(fname):
    """one layer of a file, 64 KiB: a masked cell, a dense run, a hole, a piece, the cutoff"""
    W, H = 360, 274
    f = Figure(W, H, 'One layer of a file: a masked cell, a dense run, a hole, a piece and the cutoff, over the Base')
    o = f.o; defs(o)
    f.title('One layer of a file over the Base (64 KiB shown)', 12, 18)
    x0, x1 = 12, W - 12
    X = lambda b: x0 + (x1 - x0) * b / (64 * 1024)
    cut = 15 * CELL + 1500
    yl, yb, h = 66, 126, 28
    for s_ in (0, 1, 2):
        line(o, X(s_ * RUN), 30, X(s_ * RUN), yb + h, MUTED, 1, '4 3')
    f.text(X(RUN / 2), 40, 'slot 0: cells 0–7', anchor='middle', size=10.5)
    f.text(X(RUN * 1.5), 40, 'slot 1: cells 8–15', anchor='middle', size=10.5)
    rect(o, X(0), yl, X(64 * 1024) - X(0), h, PAPER, RULE, 1, '2 3')
    for c in range(1, 16):
        line(o, X(c * CELL), yl + h - 4, X(c * CELL), yl + h, RULE, 1)
    # 1: masked cell 0, bytes 1,500..2,999 written, stored prefix 0..2,999
    rect(o, X(0), yl, X(3000) - X(0), h, PAPER, MUTED, 0.8, '2 2')
    rect(o, X(1500), yl, X(3000) - X(1500), h, ORANGE, INK, 0.8, rx=0)
    # 2: dense run, cells 2..5
    rect(o, X(2 * CELL), yl, X(6 * CELL) - X(2 * CELL), h, ORANGE, INK, 0.8)
    for c in range(3, 6): line(o, X(c * CELL), yl, X(c * CELL), yl + h, INK, 0.6)
    # 4: piece, cells 8..13
    rect(o, X(8 * CELL), yl, X(14 * CELL) - X(8 * CELL), h, tint(GREEN, 0.3), GREEN, 1.2)
    # the Base, and zeros above the cutoff
    rect(o, X(0), yb, X(cut) - X(0), h, SURFACE, RULE)
    rect(o, X(cut), yb, X(64 * 1024) - X(cut), h, 'url(#zero)', RULE)
    f.text(X(10.5 * CELL), yb + 18, 'the Base', anchor='middle', size=10.5, fill=INK)
    # fall-through arrows where nothing above decides
    for b in (700, 6.5 * CELL, 14.4 * CELL):
        line(o, X(b), yl + h + 4, X(b), yb - 3, MUTED, 1.1, '3 2')
        o.append(f'<path d="M{X(b) - 3:.1f} {yb - 7:.1f} L{X(b):.1f} {yb - 2:.1f} L{X(b) + 3:.1f} {yb - 7:.1f}" fill="none" stroke="{MUTED}" stroke-width="1.1"/>')
    line(o, X(cut), yl - 12, X(cut), yb + h + 4, INK, 1.8)
    f.text(X(cut) - 4, yb + h + 15, 'cutoff', anchor='end', fill=INK, weight=600, size=10.5)
    for n, b in ((1, 1500), (2, 4 * CELL), (3, 6.5 * CELL), (4, 11 * CELL), (5, 15.7 * CELL)):
        marker(o, f, X(b), yl - 12 if n != 2 and n != 4 else yl + h / 2, n)
    notes = [
        ('Top row: this layer (the live page). Bottom: the Base.', MUTED),
        ('1  cell 0: 3,000 B stored + 375 B mask, bytes 1,500–2,999', INK),
        ('    written; bytes 0–1,499 have clear bits and fall through', MUTED),
        ('2  cells 2–5: one dense run of 16 KiB, no mask', INK),
        ('3  cells 1, 6, 7, 14: holes, no row; the Base shows', INK),
        ('4  cells 8–13: a piece, 24 KiB named, 0 B stored', INK),
        ('5  past the cutoff an undecided byte is a zero', INK),
    ]
    for k, (t, col) in enumerate(notes):
        f.text(x0, 184 + 13 * k, t, size=10.5, fill=col)
    f.save(fname)


def staircase_svg(fname):
    """epoch of the newest step at each cell, against the stamps of the cells"""
    W, H = 360, 250
    f = Figure(W, H, 'The shrink staircase: a cell is stale when its stamp is below the step over it')
    o = f.o; defs(o)
    f.title('Three shrinks of one layer: the staircase', 12, 18)
    x0, x1 = 44, W - 10
    cells = 16
    X = lambda c: x0 + (x1 - x0) * c / cells
    Y = lambda e: 186 - 38 * e
    steps = [(3, 1), (7, 2), (11, 3)]           # depth 1..3: (boundary cell, epoch)
    for e in range(4):
        line(o, x0, Y(e), x1, Y(e), RULE, 1)
        f.text(x0 - 6, Y(e) + 4, str(e), anchor='end', size=10.5, halo=False)
    f.text(10, Y(3.6), 'epoch', size=10.5)
    # the staircase: epoch of the newest step whose boundary <= cell
    pts = [(X(0), Y(0))]
    for b, e in steps:
        pts += [(X(b), pts[-1][1]), (X(b), Y(e))]
    pts.append((X(cells), pts[-1][1]))
    o.append('<path d="M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in pts) + f'" fill="none" stroke="{INK}" stroke-width="1.8"/>')
    for d, (b, e) in enumerate(steps, 1):
        f.text(X(b) + 3, Y(e) - 13, f'step {d} · epoch {e}', size=10, fill=INK)
    # cells, each at the height of its stamp
    stamps = [0, 0, 0, 1, 1, 1, 1, 2, 0, 2, 2, 3, 3, 1, 3, 3]
    for c, s in enumerate(stamps):
        newest = max([e for b, e in steps if b <= c], default=0)
        stale = s < newest
        rect(o, X(c) + 2, Y(s) - 8, X(c + 1) - X(c) - 4, 16, 'url(#hatch)' if stale else tint(ORANGE, 0.6),
             MUTED if stale else INK, 0.8, '2 2' if stale else None)
    for c in range(0, cells + 1, 4):
        f.text(X(c), 204, str(c), anchor='middle', size=10, halo=False)
    f.text((x0 + x1) / 2, 218, 'cell', anchor='middle', size=10.5)
    f.text(10, 236, 'Each square is a row at the epoch it was written. Hatched: stale,', size=10.5, fill=INK)
    f.text(10, 248, 'its stamp is below the newest step at or before its cell.', size=10.5, fill=INK)
    f.save(fname)


def copied_svg(fname, out):
    W, H = 360, 276
    f = Figure(W, H, 'Bytes a one-line change leaves stored: LayerFS against overlayfs, by file size')
    o = f.o
    f.title('Bytes stored for one changed 40-byte line (log scale)', 12, 18)
    for k, (col, t) in enumerate([(ORANGE, 'LayerFS, line written in place'), (GREEN, 'LayerFS, file rewritten'),
                                  (RED, 'overlayfs, copy-up')]):
        x, y = (12, 28) if k == 0 else (200, 28) if k == 1 else (12, 44)
        rect(o, x, y, 10, 10, col, 'none', 0, rx=1)
        f.text(x + 14, y + 9, t, size=10.5)
    x0, x1 = 58, W - 72
    lo, hi = 1, 10
    X = lambda v: x0 + (x1 - x0) * (math.log10(v) - lo) / (hi - lo)
    sup = '⁰¹²³⁴⁵⁶⁷⁸⁹'
    for e in range(lo, hi + 1, 3):
        line(o, X(10 ** e), 62, X(10 ** e), H - 24, RULE, 1)
        f.text(X(10 ** e), H - 10, '10' + ''.join(sup[int(d)] for d in str(e)), anchor='middle', size=10.5, halo=False)
    y = 66
    for F, (inplace, rewrite) in out.items():
        name = f'{F // MiB} MiB' if F < 1024 * MiB else '1 GiB'
        f.text(10, y + 20, name, fill=INK, weight=600, size=11)
        for k, (v, col) in enumerate([(inplace, ORANGE), (rewrite, GREEN), (F, RED)]):
            yy = y + k * 13
            rect(o, x0, yy, X(v) - x0, 10, col, 'none', 0, rx=1)
            f.text(X(v) + 4, yy + 9, fmt(v), size=10)
        y += 47
    f.save(fname)


def edit_svg(fname, ip):
    """the last step of edit.js, "Write the line" mode, drawn the same way"""
    W, H = 340, 410
    f = Figure(W, H, 'A 40-byte line written in place in a 24 MiB file: one cell row, the rest read from the Base')
    o = f.o; defs(o)
    F = 24 * MiB; at = ip['at']; cell = at - at % CELL; s0 = slot(at)
    parts = ['Kernel', 'Writer', 'Notebook', 'Lookup', 'Base']
    pw = (W - 8 - 16) / 5
    for j, p in enumerate(parts):
        x = 4 + j * (pw + 4)
        on, asked = p == 'Lookup', p == 'Base'
        rect(o, x, 6, pw, 24, TONE_SOFT if on else PAPER, TONE_INK if on else (INK if asked else RULE),
             1.6 if on or asked else 1, '4 3' if asked else None, rx=12)
        f.text(x + pw / 2, 22, p, anchor='middle', fill=TONE_INK if on else INK, weight=600, size=11.5, halo=False)
    xl, xr = 4 + 3 * (pw + 4) + pw / 2, 4 + 4 * (pw + 4) + pw / 2
    line(o, xl + 6, 38, xr - 8, 38, TONE_INK, 1.5)
    line(o, xr - 6, 45, xl + 8, 45, TONE_INK, 1.5, '4 3')
    f.text(4, 58, 'Lookup → Base: bytes 8,912,896–9,043,968, one range', size=11, fill=INK, halo=False)
    f.text(4, 72, 'Base → Lookup: 131,072 B', size=11, fill=INK, halo=False)
    x0, xw = 4, W - 8
    X = lambda b: x0 + xw * b / F
    y = 132
    f.text(x0, y - 6, f'the file: {fmt(F)} B', size=11, fill=INK)
    f.text(W - 4, y - 6, 'line at 9,000,000', anchor='end', size=11)
    rect(o, x0, y, xw, 18, SURFACE, RULE)
    rect(o, X(cell), y + 1, 2.5, 16, ORANGE, INK, 0.6, rx=1)
    o.append(f'<path d="M {X(at):.1f} {y + 21} l -3.5 5 h 7 z" fill="{INK}"/>')
    rect(o, X(8912896) - 1.5, y - 2, 3 + X(9043968) - X(8912896), 22, 'none', INK, 2, rx=1)
    y = 182
    f.text(x0, y - 6, 'slot 274 (32 KiB): cells 2,192–2,199', size=11, fill=INK)
    cw = xw / 8
    for c in range(8):
        x = x0 + c * cw
        rect(o, x + 1, y, cw - 2, 22, SURFACE, RULE, rx=1)
        if s0 + c * CELL == cell:
            k = (cw - 2) / CELL
            rect(o, x + 1, y, k * 1128, 22, PAPER, MUTED, 0.8, '2 2', rx=1)
            rect(o, x + 1 + k * 1088, y, max(2.5, k * 40), 22, ORANGE, INK, 0.6, rx=0)
        f.text(x + cw / 2, y + 34, fmt(2192 + c), anchor='middle', size=10, fill=INK if s0 + c * CELL == cell else MUTED, halo=False)
    rect(o, x0, y - 2, xw, 26, 'none', INK, 2, rx=1)
    y = 240
    f.text(x0, y - 6, 'cell 2,197: bytes 8,998,912–9,003,008', size=11, fill=INK)
    K = lambda b: x0 + xw * b / CELL
    rect(o, x0, y, xw, 20, SURFACE, RULE)
    rect(o, x0, y, K(1128) - x0, 20, PAPER, MUTED, 0.8, '2 2')
    rect(o, K(1088), y, K(1128) - K(1088), 20, ORANGE, INK, 0.6, rx=0)
    f.text(x0, y + 33, 'stored 0–1,128 (mask bit clear: falls through) · written 1,088–1,128', size=10.5)
    y = 302
    f.text(x0, y - 6, 'the Notebook’s rows for this file', size=11, fill=INK)
    for j, (t, col) in enumerate([(f'fs_inode: size {fmt(F)} · cutoff {fmt(F)} · epoch 0 · height 0', MUTED),
                                  ('fs_data cell 2,197: 1,128 B + mask 141 B (bits 1,088–1,127)', ORANGE)]):
        rect(o, x0, y + j * 13 + 1, 3, 10, col, 'none', 0, rx=0)
        f.text(x0 + 7, y + 9 + j * 13, t, size=10, fill=INK, halo=False)
    y = 380
    f.text(x0, y - 6, 'bytes stored to keep the change (log scale)', size=11, fill=INK)
    L = lambda v: x0 + (W - 150) * math.log10(v) / math.log10(F)
    rect(o, x0, y, L(1269) - x0, 9, ORANGE, 'none', 0, rx=1)
    f.text(L(1269) + 4, y + 8.5, 'LayerFS 1,269', size=10.5, fill=INK)
    rect(o, x0, y + 14, L(F) - x0, 9, RED, 'none', 0, rx=1)
    f.text(L(F) + 4, y + 22.5, f'overlayfs {fmt(F)}', size=10.5, fill=INK)
    f.save(fname)



if __name__ == '__main__':
    outdir = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith('--') else '.'
    os.makedirs(outdir, exist_ok=True)
    if '--model' in sys.argv:
        out = model()
    else:
        out = {F: None for F in EDIT_AT}
        for F in EDIT_AT:
            ip = story_in_place(F)
            r, d, m, _ = payload(ip['layer'])
            rw = story_rewrite(F)
            _, rd, rm, _ = payload(rw['layer'])
            out[F] = (d + m, rd + rm)
    ip = story_in_place(24 * MiB)
    edit_svg(os.path.join(outdir, 'edit.svg'), ip)
    layer_svg(os.path.join(outdir, 'layer.svg'))
    staircase_svg(os.path.join(outdir, 'staircase.svg'))
    copied_svg(os.path.join(outdir, 'copied.svg'), out)
