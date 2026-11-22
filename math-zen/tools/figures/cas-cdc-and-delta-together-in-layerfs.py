# The model of LayerFS storage behind "CAS, CDC and Delta Encoding Together in
# LayerFS": LayerFS's own cutoff, chunker and record forms, as functions the two
# animations on that page import (cas-cdc-and-delta-together-in-layerfs-machine.py
# and -lenses.py run them over six saves of this site's notes).
#
#   python3 tools/figures/cas-cdc-and-delta-together-in-layerfs.py ../find-peace-in-math/notes/cas-cdc-and-delta-together-in-layerfs/assets
#
# Run on its own, it writes history.svg (LayerFS's own before/after numbers,
# quoted in the page's Cost section).
#
# Each new piece goes through the pipeline once: whole file below the cutoff or
# CDC chunks above it; an ID already stored is reused; otherwise the independent
# record is prepared, one base is offered, one PREFIX trial is made, and PREFIX
# is kept only if its record is strictly smaller.
#
# Taken from LayerFS 2.0 (origin/layerfs_v2_0_0, read with `git show`, never run):
#   cutoff 131,072 B (exclusive), contract/policy.rs;
#   the frozen two-byte GEAR scanner, its masks and table, file/cdc/gear.rs;
#   records FULL [0][zstd frame], STORED [2][raw], PREFIX [1][base ID 32 B][frame
#   compressed with the base as a raw prefix]; zstd level 3, window log 20 for
#   chunks and 18 for whole files, checksum and content size on, no dictionary id;
#   the 1 KiB probe that stores a payload raw when it saves at most 1/32,
#   encoding/codec.rs and full.rs; one trial, PREFIX only if strictly smaller,
#   encoding/delta/select.rs.
# Simplified here: the Aligner (file/mapping/align.rs) is modelled as "the old
# chunk sharing the most bytes with the new one, through the known edit"; ObjectIds
# are BLAKE3 over an envelope, here SHA-256 of the payload stands in (only
# equality matters); mapping pages, inode values and pack overhead are not counted.
#
# Inputs are read with `git show` from commit 78cd726 of this repository, so the
# numbers do not change when the notes do. Needs Python 3.14 (compression.zstd).
import hashlib, re, sys
from pathlib import Path
from compression import zstd

OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else Path('.')

# --- LayerFS constants -------------------------------------------------------

CUTOFF = 131_072
MIN, TARGET, MAX = 8_192, 16_384, 32_768
SHIFT = 2
SMALL_MASK, LARGE_MASK = 0x0000_d903_0353_7000, 0x0000_d901_0353_0000
SHIFTED_SMALL_MASK, SHIFTED_LARGE_MASK = 0x0001_b206_06a6_e000, 0x0001_b202_06a6_0000
M64 = (1 << 64) - 1
PROBE, PROBE_NUM, PROBE_DEN = 1024, 1, 32
BASE_ID = 32


def scan(data):
    """Chunk lengths of `data` under the frozen scanner, fed as one buffer."""
    out, start, n = [], 0, len(data)
    while start < n:
        rest = n - start
        pos, h, cut = MIN, 0, None  # the first MIN bytes are copied unhashed
        while pos + 1 < rest and pos < MAX:
            a, b = data[start + pos], data[start + pos + 1]
            small = pos < TARGET
            h = ((h << SHIFT) + (GEAR[a] << 1)) & M64
            if h & (SHIFTED_SMALL_MASK if small else SHIFTED_LARGE_MASK) == 0:
                cut = pos  # the chunk ends before a
                break
            h = (h + GEAR[b]) & M64
            if h & (SMALL_MASK if small else LARGE_MASK) == 0:
                cut = pos + 1  # the chunk ends with a
                break
            pos += 2
        if cut is None:
            cut = MAX if pos >= MAX else rest
        out.append(cut)
        start += cut
    return out


def chunks(data):
    out, at = [], 0
    for length in scan(data):
        out.append((at, data[at:at + length]))
        at += length
    return out


# --- records -----------------------------------------------------------------

def options(window_log):
    P = zstd.CompressionParameter
    return {P.compression_level: 3, P.window_log: window_log, P.checksum_flag: 1,
            P.content_size_flag: 1, P.dict_id_flag: 0}


def independent(payload, window_log):
    """(form, record bytes) of the FULL or STORED record."""
    if len(payload) > PROBE:
        sample = zstd.compress(payload[:PROBE], options=options(window_log))
        if PROBE - len(sample) <= PROBE * PROBE_NUM // PROBE_DEN:
            return 'stored', 1 + len(payload)
    frame = zstd.compress(payload, options=options(window_log))
    return ('stored', 1 + len(payload)) if len(frame) >= len(payload) else ('full', 1 + len(frame))


def prefix(payload, base, window_log):
    frame = zstd.compress(payload, options=options(window_log), zstd_dict=zstd.ZstdDict(base, is_raw=True).as_prefix)
    return 1 + BASE_ID + len(frame)


def ident(b):
    return hashlib.sha256(b).hexdigest()


# --- the save ----------------------------------------------------------------

def aligned(at, length, old_pieces, old_of):
    """The old chunk sharing the most bytes with new[at:at+length] through the edit."""
    best, best_n = None, 0
    hits = {}
    for i in range(at, at + length, 64):
        o = old_of(i)
        if o is None:
            continue
        for k, (s, q) in enumerate(old_pieces):
            if s <= o < s + len(q):
                hits[k] = hits.get(k, 0) + 1
                break
    for k, n in hits.items():
        if n > best_n:
            best, best_n = k, n
    return best


# --- the five changes ----------------------------------------------------------

INK = '#26392f'; MUTED = '#5d6b60'
HEAD = 'font-family="\'DM Sans\', system-ui, sans-serif" font-size="11" fill="#5d6b60"'


def esc(t):
    return t.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


class Svg:
    def __init__(self, w, h, title):
        self.o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" {HEAD}>', f'<title>{esc(title)}</title>',
                  ]

    def text(self, x, y, t, fill=MUTED, anchor='start', weight=None, size=None):
        extra = (f' font-weight="{weight}"' if weight else '') + (f' font-size="{size}"' if size else '')
        self.o.append(f'<text x="{x:.1f}" y="{y:.1f}" text-anchor="{anchor}" fill="{fill}"{extra}>{esc(t)}</text>')

    def rect(self, x, y, w, h, fill, stroke, sw=1, rx=0, opacity=1):
        self.o.append(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{rx}" fill="{fill}" fill-opacity="{opacity}" stroke="{stroke}" stroke-width="{sw}"/>')

    def save(self, name):
        self.o.append('</svg>')
        (OUT / name).write_text('\n'.join(self.o) + '\n')


# LayerFS's own before/after: payload bytes of three fs-storage-quick cases,
# Phase 0 b4fa173e40 and final 7691ac20b0 (layerfs-benchmark e628da3,
# result/2026-11-06/fs-storage-quick/<commit>/report.md, "Per-Commit attribution").
HISTORY = [('Rewritten in place', 606_688, 436_551), ('Saved by renaming', 808_429, 436_551), ('A new name each time', 808_429, 449_377)]


def history_svg():
    X0, MAXW, BAR = 12, 220, 13
    top = max(b for _, b, _ in HISTORY)
    H = 30 + len(HISTORY) * 54 + 22
    f = Svg(340, H, 'Bytes of file content LayerFS stored before and after its storage round')
    f.text(X0, 16, 'File bytes stored, before and after', fill=INK, weight=600, size=12)
    for i, (label, before, after) in enumerate(HISTORY):
        y = 30 + i * 54
        f.text(X0, y + 10, label, fill=INK, weight=600, size=12)
        for k, (v, col, op) in enumerate(((before, MUTED, 0.35), (after, INK, 0.75))):
            by = y + 16 + k * (BAR + 3)
            w = v / top * MAXW
            f.rect(X0, by, w, BAR, col, col, 0.6, opacity=op)
            note = f'{v:,} B' + (f' (−{(before - after) / before:.0%})' if k else '')
            f.text(X0 + w + 5, by + 10.5, note, fill=INK if k else MUTED, weight=600 if k else None)
    ky = H - 8
    f.rect(X0, ky - 9, 12, 10, MUTED, MUTED, 0.6, opacity=0.35)
    f.text(X0 + 16, ky, 'before')
    f.rect(X0 + 70, ky - 9, 12, 10, INK, INK, 0.6, opacity=0.75)
    f.text(X0 + 86, ky, 'after')
    f.save('history.svg')


def main():
    history_svg()


# The frozen 256-entry GEAR table of file/cdc/gear.rs.
GEAR = [int(x, 16) for x in '''
    3b5d3c7d207e37dc 784d68ba91123086 cd52880f882e7298 eacf8e4e19fdcca7
    c31f385dfbd1632b 1d5f27001e25abe6 83130bde3c9ad991 c4b225676e9b7649
    aa329b29e08eb499 b67fcbd21e577d58 0027baaada2acf6b e3ef2d5ac73c2226
    0890f24d6ed312b7 a809e036851d7c7e f0a6fe5e0013d81b 1d026304452cec14
    03864632648e248f cdaacf3dcd92b9b4 f5e012e63c187856 8862f9d3821c00b6
    a82f7338750f6f8a 1e583dc6c1cb0b6f 7a3145b69743a7f1 abb20fee404807eb
    b14b3cfe07b83a5d b9dc27898adb9a0f 3703f5e91baa62be cf0bb866815f7d98
    3d9867c41ea9dcd3 1be1fa65442bf22c 14300da4c55631d9 e698e9cbc6545c99
    4763107ec64e92a5 c65821fc65696a24 76196c064822f0b7 485be841f3525e01
    f652bc9c85974ff5 cad8352face9e3e9 2a6ed1dceb35e98e c6f483badc11680f
    3cfd8c17e9cf12f1 89b83c5e2ea56471 ae665cfd24e392a9 ec33c4e504cb8915
    3fb9b15fc9fe7451 d7fd1fd1945f2195 31ade0853443efd8 255efc9863e1e2d2
    10eab6008d5642cf 46f04863257ac804 a52dc42a789a27d3 daaadf9ce77af565
    6b479cd53d87febb 6309e2d3f93db72f c5738ffbaa1ff9d6 6bd57f3f25af7968
    67605486d90d0a4a e14d0b9663bfbdae b7bbd8d816eb0414 def8a4f16b35a116
    e7932d85aaaffed6 08161cbae90cfd48 855507beb294f08b 91234ea6ffd399b2
    ad70cf4b2435f302 d289a97565bc2d27 8e558437ffca99de 96d2704b7115c040
    0889bbcdfc660e41 5e0d4e67dc92128d 72a9f8917063ed97 438b69d409e016e3
    df4fed8a5d8a4397 00f41dcf41d403f7 4814eb038e52603f 9dafbacc58e2d651
    fe2f458e4be170af 4457ec414df6a940 06e62f1451123314 bd1014d173ba92cc
    def318e25ed57760 9fea0de9dfca8525 459de1e76c20624b aeec189617e2d666
    126a2c06ab5a83cb b1321532360f6132 65421503dbb40123 2d67c287ea089ab3
    6c93bff5a56bd6b6 4ffb2036cab6d98d ce7b785b1be7ad4f edb42ef6189fd163
    dc905288703988f6 365f9c1d2c691884 c640583680d99bfe 3cd4624c07593ec6
    7f1ea8d85d7c5805 014842d480b57149 0b649bcb5a828688 bcd5708ed79b18f0
    e987c862fbd2f2f0 982731671f0cd82c baf13e8b16d8c063 8ea3109cbd951bba
    d141045bfb385cad 2acbc1a0af1f7d30 e6444d89df03bfdf a18cc771b8188ff9
    9834429db01c39bb 214add07fe086a1f 8f07c19b1f6b3ff9 56a297b1bf4ffe55
    94d558e493c54fc7 40bfc24c764552cb 931a706f8a8520cb 32229d322935bd52
    2560d0f5dc4fefaf 9dbcc48355969bb6 0fd81c3985c0b56a e03817e1560f2bda
    c1bb4f81d892b2d5 b0c4864f4e28d2d7 3ecc49f9d9d6c263 51307e99b52ba65e
    8af2b688da84a752 f5d72523b91b20b6 6d95ff1ff4634806 562f21555458339a
    c0ce47f889336346 487823e5089b40d8 e4727c7ebc6d9592 5a8f7277e94970ba
    fca2f406b1c8bb50 5b1f8a95f1791070 d304af9fc9028605 5440ab7fc930e748
    312d25fbca2ab5a1 10f4a4b234a4d575 90301d55047e7473 3b6372886c61591e
    293402b77c444e06 451f34a4d3e97dd7 3158d814d81bc57b 034942425b9bda69
    e2032ff9e532d9bb 62ae066b8b2179e5 9545e10c2f8d71d8 7ff7483eb2d23fc0
    00945fcebdc98d86 8764bbbe99b26ca2 1b1ec62284c0bfc3 58e0fcc4f0aa362b
    5f4abefa878d458d fd74ac2f9607c519 a4e3fb37df8cbfa9 bf697e43cac574e5
    86f14a3f68f4cd53 24a23d076f1ce522 e725cd8048868cc8 bf3c729eb2464362
    d8f6cd57b3cc1ed8 6329e52425541577 62aa688ad5ae1ac0 0a242566269bf845
    168b1a4753aca74b f789afefff2e7e3c 6c3362093b6fccdb 4ce8f50bd28c09b2
    006a2db95ae8aa93 975b0d623c3d1a8c 18605d3935338c5b 5bb6f6136cad3c71
    0f53a20701f8d8a6 ab8c5ad2e7e93c67 40b5ac5127acaa29 8c7bf63c2075895f
    78bd9f7e014a805c b2c9e9f4f9c8c032 efd6049827eb91f3 2be459f482c16fbd
    d92ce0c5745aaa8c 0aaa8fb298d965b9 2b37f92c6c803b15 8c54a5e94e0f0e78
    95f9b6e90c0a3032 e7939faa436c7874 d16bfe8f6a8a40c9 44982b86263fd2fa
    e285fb39f984e583 779a8df72d7619d3 f2d79a8de8d5dd1e d1037354d66684e2
    004c82a4e668a8e5 31d40a7668b044e6 d70578538bd02c11 db45431078c5f482
    977121bb7f6a51ad 73d5ccbd34eff8dd e437a07d356e17cd 47b2782043c95627
    9fb251413e41d49a ccd70b60652513d3 1c95b31e8a1b49b2 cae73dfd1bcb4c1b
    34d98331b1f5b70f 784e39f22338d92f 18613d4a064df420 f1d8dae25f0bcebe
    33f77c15ae855efc 3c88b3b912eb109c 956a2ec96bafeea5 1aa005b5e0ad0e87
    5500d70527c4bb8e e36c57196421cc44 13c4d286cc36ee39 5654a23d818b2a81
    77b1dc13d161abdc 734f44de5f8d5eb5 60717e174a6c89a2 d47d9649266a211e
    5b13a4322bb69e90 f7669609f8b5fc3c 21e6ac55bedcdac9 9b56b62b61166dea
    f48f66b939797e9c 35f332f9c0e6ae9a cc733f6a9a878db0 3da161e41cc108c2
    b7d74ae535914d51 4d493b0b11d36469 ce264d1dfba9741a a9d1f2dc7436dc06
    70738016604c2a27 231d36e96e93f3d5 7666881197838d19 4a2a83090aaad40c
    f1e761591668b35d 7363236497f730a7 301080e37379dd4d 502dea2971827042
    c2c5eb858f32625f 786afb9edfafbdff daee0d868490b2a4 617366b3268609f6
    ae0e35a0fe46173e d1a07de93e824f11 079b8b115ea4cca8 93a99274558faebb
    fb1e6e22e08a03b3 ea635fdba3698dd0 cf53659328503a5c cde3b31e6fd5d780
    8e3e4221d3614413 ef14d0d86bf1a22c e1d830d3f16c5ddb aabd2b2a451504e1
'''.split()]
assert len(GEAR) == 256

if __name__ == '__main__':
    main()
