// Which part catches which change: the moving version of lenses.svg.
//
// One notes project is saved six times, and the same six saves are stored
// three times over, with one more mechanism of LayerFS switched on each time:
//   Lens 1  whole files, named by their bytes and compressed (copies are free);
//   Lens 2  + the Chunker: big files are cut by content, known pieces reused;
//   Lens 3  + changes: a new piece with an old version may be stored as changes.
// Each save fills one cell of a table (save by lens), so reading a row across
// shows which lens caught that change. The last frame says what each one saved.
//
// Everything on screen is a pure function of the time t, so playing,
// scrubbing and jumping are the same operation: draw(t). Nothing moves until
// Play is pressed. The numbers come from the DATA block below, written by
// tools/figures/cas-cdc-and-delta-together-in-layerfs-lenses.py, which runs a
// model of LayerFS (its 128 KiB cutoff, chunker and record forms) over real
// texts. The storage-machine picture on the same page replays the same saves.

// DATA:start (written by tools/figures/cas-cdc-and-delta-together-in-layerfs-lenses.py)
const D = {"saves":[{"short":"First save","what":"three new notes files","writes":[{"path":"p-vs-np.md","len":174546},{"path":"lagrange-multipliers.md","len":8160},{"path":"kl-divergence.md","len":7193}],"written":189899},{"short":"Chapter revised","what":"nine lines reworded in one chapter","writes":[{"path":"p-vs-np.md","len":174933,"changed":[[45071,45823],[46067,46385],[54675,55203],[56165,56409],[57351,57458],[57819,57979],[58572,59159],[59232,60235]]}],"written":174933},{"short":"Paragraph added","what":"a figure paragraph near the top","writes":[{"path":"p-vs-np.md","len":175635,"changed":[[9844,10546]]}],"written":175635},{"short":"Saved via temp file + rename","what":"lagrange-multipliers.md edited","writes":[{"path":"lagrange-multipliers.md","len":8221,"changed":[[6271,6573]]}],"written":8221},{"short":"Backup copy","what":"p-vs-np.md copied to backup/","writes":[{"path":"backup/p-vs-np.md","len":175635}],"written":175635},{"short":"Brand-new file","what":"deep-learning.md, like nothing stored","writes":[{"path":"deep-learning.md","len":181116}],"written":181116}],"acts":{"whole":{"saves":[{"writes":[{"pieces":[{"off":0,"len":174546,"id":"e218a935f559","full":54762,"bin":"full","stored":54762}]},{"pieces":[{"off":0,"len":8160,"id":"36bfd59c4c5e","full":3275,"bin":"full","stored":3275}]},{"pieces":[{"off":0,"len":7193,"id":"da0587bb5035","full":2959,"bin":"full","stored":2959}]}],"stored":60996},{"writes":[{"pieces":[{"off":0,"len":174933,"id":"cbded6ba1ea5","full":54884,"bin":"full","stored":54884}]}],"stored":54884},{"writes":[{"pieces":[{"off":0,"len":175635,"id":"ee361e1a807c","full":55069,"bin":"full","stored":55069}]}],"stored":55069},{"writes":[{"pieces":[{"off":0,"len":8221,"id":"db78f7d437a0","full":3300,"bin":"full","stored":3300}]}],"stored":3300},{"writes":[{"pieces":[{"off":0,"len":175635,"id":"ee361e1a807c","full":55069,"bin":"reuse","stored":0}]}],"stored":0},{"writes":[{"pieces":[{"off":0,"len":181116,"id":"4dd1d4ef09ff","full":55170,"bin":"full","stored":55170}]}],"stored":55170}],"total":229419},"cdc":{"saves":[{"writes":[{"pieces":[{"off":0,"len":16698,"id":"d93640c78e07","full":5901,"bin":"full","stored":5901},{"off":16698,"len":12552,"id":"541e7da7c165","full":4488,"bin":"full","stored":4488},{"off":29250,"len":19011,"id":"c8412ed114ab","full":7221,"bin":"full","stored":7221},{"off":48261,"len":17255,"id":"84cd1318af52","full":7066,"bin":"full","stored":7066},{"off":65516,"len":17842,"id":"cd8477e8347e","full":6487,"bin":"full","stored":6487},{"off":83358,"len":16413,"id":"a671e33eb51b","full":6111,"bin":"full","stored":6111},{"off":99771,"len":20466,"id":"8121b8100308","full":7869,"bin":"full","stored":7869},{"off":120237,"len":22253,"id":"b25c9c973699","full":8700,"bin":"full","stored":8700},{"off":142490,"len":19514,"id":"e06184f05d4a","full":6888,"bin":"full","stored":6888},{"off":162004,"len":12542,"id":"b8667f1c9001","full":5093,"bin":"full","stored":5093}]},{"pieces":[{"off":0,"len":8160,"id":"36bfd59c4c5e","full":3275,"bin":"full","stored":3275}]},{"pieces":[{"off":0,"len":7193,"id":"da0587bb5035","full":2959,"bin":"full","stored":2959}]}],"stored":72058},{"writes":[{"pieces":[{"off":0,"len":16698,"id":"d93640c78e07","full":5901,"bin":"reuse","stored":0},{"off":16698,"len":12552,"id":"541e7da7c165","full":4488,"bin":"reuse","stored":0},{"off":29250,"len":19128,"id":"9a3c82d57103","full":7254,"bin":"full","stored":7254},{"off":48378,"len":17525,"id":"cb1a9ed8bba0","full":7164,"bin":"full","stored":7164},{"off":65903,"len":17842,"id":"cd8477e8347e","full":6487,"bin":"reuse","stored":0},{"off":83745,"len":16413,"id":"a671e33eb51b","full":6111,"bin":"reuse","stored":0},{"off":100158,"len":20466,"id":"8121b8100308","full":7869,"bin":"reuse","stored":0},{"off":120624,"len":22253,"id":"b25c9c973699","full":8700,"bin":"reuse","stored":0},{"off":142877,"len":19514,"id":"e06184f05d4a","full":6888,"bin":"reuse","stored":0},{"off":162391,"len":12542,"id":"b8667f1c9001","full":5093,"bin":"reuse","stored":0}]}],"stored":14418},{"writes":[{"pieces":[{"off":0,"len":17400,"id":"05ec13052e56","full":6163,"bin":"full","stored":6163},{"off":17400,"len":12552,"id":"541e7da7c165","full":4488,"bin":"reuse","stored":0},{"off":29952,"len":19128,"id":"9a3c82d57103","full":7254,"bin":"reuse","stored":0},{"off":49080,"len":17525,"id":"cb1a9ed8bba0","full":7164,"bin":"reuse","stored":0},{"off":66605,"len":17842,"id":"cd8477e8347e","full":6487,"bin":"reuse","stored":0},{"off":84447,"len":16413,"id":"a671e33eb51b","full":6111,"bin":"reuse","stored":0},{"off":100860,"len":20466,"id":"8121b8100308","full":7869,"bin":"reuse","stored":0},{"off":121326,"len":22253,"id":"b25c9c973699","full":8700,"bin":"reuse","stored":0},{"off":143579,"len":19514,"id":"e06184f05d4a","full":6888,"bin":"reuse","stored":0},{"off":163093,"len":12542,"id":"b8667f1c9001","full":5093,"bin":"reuse","stored":0}]}],"stored":6163},{"writes":[{"pieces":[{"off":0,"len":8221,"id":"db78f7d437a0","full":3300,"bin":"full","stored":3300}]}],"stored":3300},{"writes":[{"pieces":[{"off":0,"len":17400,"id":"05ec13052e56","full":6163,"bin":"reuse","stored":0},{"off":17400,"len":12552,"id":"541e7da7c165","full":4488,"bin":"reuse","stored":0},{"off":29952,"len":19128,"id":"9a3c82d57103","full":7254,"bin":"reuse","stored":0},{"off":49080,"len":17525,"id":"cb1a9ed8bba0","full":7164,"bin":"reuse","stored":0},{"off":66605,"len":17842,"id":"cd8477e8347e","full":6487,"bin":"reuse","stored":0},{"off":84447,"len":16413,"id":"a671e33eb51b","full":6111,"bin":"reuse","stored":0},{"off":100860,"len":20466,"id":"8121b8100308","full":7869,"bin":"reuse","stored":0},{"off":121326,"len":22253,"id":"b25c9c973699","full":8700,"bin":"reuse","stored":0},{"off":143579,"len":19514,"id":"e06184f05d4a","full":6888,"bin":"reuse","stored":0},{"off":163093,"len":12542,"id":"b8667f1c9001","full":5093,"bin":"reuse","stored":0}]}],"stored":0},{"writes":[{"pieces":[{"off":0,"len":16404,"id":"3be024a18134","full":6042,"bin":"full","stored":6042},{"off":16404,"len":17937,"id":"8ae67cdd337b","full":6737,"bin":"full","stored":6737},{"off":34341,"len":20838,"id":"730a0e373e05","full":7762,"bin":"full","stored":7762},{"off":55179,"len":21557,"id":"2bb39329395b","full":8118,"bin":"full","stored":8118},{"off":76736,"len":26720,"id":"2490d347d387","full":7824,"bin":"full","stored":7824},{"off":103456,"len":27376,"id":"641a5840d181","full":8435,"bin":"full","stored":8435},{"off":130832,"len":16701,"id":"afa8af87fa1c","full":7007,"bin":"full","stored":7007},{"off":147533,"len":16413,"id":"faa04bdda0e4","full":6936,"bin":"full","stored":6936},{"off":163946,"len":17170,"id":"4fe05d6b0f23","full":7053,"bin":"full","stored":7053}]}],"stored":65914}],"total":161853},"delta":{"saves":[{"writes":[{"pieces":[{"off":0,"len":16698,"id":"d93640c78e07","full":5901,"bin":"full","stored":5901},{"off":16698,"len":12552,"id":"541e7da7c165","full":4488,"bin":"full","stored":4488},{"off":29250,"len":19011,"id":"c8412ed114ab","full":7221,"bin":"full","stored":7221},{"off":48261,"len":17255,"id":"84cd1318af52","full":7066,"bin":"full","stored":7066},{"off":65516,"len":17842,"id":"cd8477e8347e","full":6487,"bin":"full","stored":6487},{"off":83358,"len":16413,"id":"a671e33eb51b","full":6111,"bin":"full","stored":6111},{"off":99771,"len":20466,"id":"8121b8100308","full":7869,"bin":"full","stored":7869},{"off":120237,"len":22253,"id":"b25c9c973699","full":8700,"bin":"full","stored":8700},{"off":142490,"len":19514,"id":"e06184f05d4a","full":6888,"bin":"full","stored":6888},{"off":162004,"len":12542,"id":"b8667f1c9001","full":5093,"bin":"full","stored":5093}]},{"pieces":[{"off":0,"len":8160,"id":"36bfd59c4c5e","full":3275,"bin":"full","stored":3275}]},{"pieces":[{"off":0,"len":7193,"id":"da0587bb5035","full":2959,"bin":"full","stored":2959}]}],"stored":72058},{"writes":[{"pieces":[{"off":0,"len":16698,"id":"d93640c78e07","full":5901,"bin":"reuse","stored":0},{"off":16698,"len":12552,"id":"541e7da7c165","full":4488,"bin":"reuse","stored":0},{"off":29250,"len":19128,"id":"9a3c82d57103","full":7254,"base":"c8412ed114ab","baseLen":19011,"bin":"delta","stored":159},{"off":48378,"len":17525,"id":"cb1a9ed8bba0","full":7164,"base":"84cd1318af52","baseLen":17255,"bin":"delta","stored":347},{"off":65903,"len":17842,"id":"cd8477e8347e","full":6487,"bin":"reuse","stored":0},{"off":83745,"len":16413,"id":"a671e33eb51b","full":6111,"bin":"reuse","stored":0},{"off":100158,"len":20466,"id":"8121b8100308","full":7869,"bin":"reuse","stored":0},{"off":120624,"len":22253,"id":"b25c9c973699","full":8700,"bin":"reuse","stored":0},{"off":142877,"len":19514,"id":"e06184f05d4a","full":6888,"bin":"reuse","stored":0},{"off":162391,"len":12542,"id":"b8667f1c9001","full":5093,"bin":"reuse","stored":0}]}],"stored":506},{"writes":[{"pieces":[{"off":0,"len":17400,"id":"05ec13052e56","full":6163,"base":"d93640c78e07","baseLen":16698,"bin":"delta","stored":390},{"off":17400,"len":12552,"id":"541e7da7c165","full":4488,"bin":"reuse","stored":0},{"off":29952,"len":19128,"id":"9a3c82d57103","full":7254,"bin":"reuse","stored":0},{"off":49080,"len":17525,"id":"cb1a9ed8bba0","full":7164,"bin":"reuse","stored":0},{"off":66605,"len":17842,"id":"cd8477e8347e","full":6487,"bin":"reuse","stored":0},{"off":84447,"len":16413,"id":"a671e33eb51b","full":6111,"bin":"reuse","stored":0},{"off":100860,"len":20466,"id":"8121b8100308","full":7869,"bin":"reuse","stored":0},{"off":121326,"len":22253,"id":"b25c9c973699","full":8700,"bin":"reuse","stored":0},{"off":143579,"len":19514,"id":"e06184f05d4a","full":6888,"bin":"reuse","stored":0},{"off":163093,"len":12542,"id":"b8667f1c9001","full":5093,"bin":"reuse","stored":0}]}],"stored":390},{"writes":[{"pieces":[{"off":0,"len":8221,"id":"db78f7d437a0","full":3300,"base":"36bfd59c4c5e","baseLen":8160,"bin":"delta","stored":106}]}],"stored":106},{"writes":[{"pieces":[{"off":0,"len":17400,"id":"05ec13052e56","full":6163,"bin":"reuse","stored":0},{"off":17400,"len":12552,"id":"541e7da7c165","full":4488,"bin":"reuse","stored":0},{"off":29952,"len":19128,"id":"9a3c82d57103","full":7254,"bin":"reuse","stored":0},{"off":49080,"len":17525,"id":"cb1a9ed8bba0","full":7164,"bin":"reuse","stored":0},{"off":66605,"len":17842,"id":"cd8477e8347e","full":6487,"bin":"reuse","stored":0},{"off":84447,"len":16413,"id":"a671e33eb51b","full":6111,"bin":"reuse","stored":0},{"off":100860,"len":20466,"id":"8121b8100308","full":7869,"bin":"reuse","stored":0},{"off":121326,"len":22253,"id":"b25c9c973699","full":8700,"bin":"reuse","stored":0},{"off":143579,"len":19514,"id":"e06184f05d4a","full":6888,"bin":"reuse","stored":0},{"off":163093,"len":12542,"id":"b8667f1c9001","full":5093,"bin":"reuse","stored":0}]}],"stored":0},{"writes":[{"pieces":[{"off":0,"len":16404,"id":"3be024a18134","full":6042,"bin":"full","stored":6042},{"off":16404,"len":17937,"id":"8ae67cdd337b","full":6737,"bin":"full","stored":6737},{"off":34341,"len":20838,"id":"730a0e373e05","full":7762,"bin":"full","stored":7762},{"off":55179,"len":21557,"id":"2bb39329395b","full":8118,"bin":"full","stored":8118},{"off":76736,"len":26720,"id":"2490d347d387","full":7824,"bin":"full","stored":7824},{"off":103456,"len":27376,"id":"641a5840d181","full":8435,"bin":"full","stored":8435},{"off":130832,"len":16701,"id":"afa8af87fa1c","full":7007,"bin":"full","stored":7007},{"off":147533,"len":16413,"id":"faa04bdda0e4","full":6936,"bin":"full","stored":6936},{"off":163946,"len":17170,"id":"4fe05d6b0f23","full":7053,"bin":"full","stored":7053}]}],"stored":65914}],"total":138974}},"fixed":{"blocks":[{"off":0,"len":16384,"id":"c824722ac58a","new":true},{"off":16384,"len":16384,"id":"c8c946f79f96","new":true},{"off":32768,"len":16384,"id":"a39cdb4b29b1","new":true},{"off":49152,"len":16384,"id":"be090e80b1aa","new":true},{"off":65536,"len":16384,"id":"edff3fd9b60a","new":true},{"off":81920,"len":16384,"id":"ef5d3917e51c","new":true},{"off":98304,"len":16384,"id":"29d250dd08e4","new":true},{"off":114688,"len":16384,"id":"d71f025e5af4","new":true},{"off":131072,"len":16384,"id":"52851959722c","new":true},{"off":147456,"len":16384,"id":"50687f2ebce0","new":true},{"off":163840,"len":11795,"id":"7d2480e6f2ac","new":true}],"new":11,"count":11,"cdcNew":1,"cdcCount":10},"totals":{"written":905439,"whole":229419,"cdc":161853,"delta":138974,"sameFile":175635,"compression":500385,"chunks":67566,"changes":22879}};
// DATA:end

// ---------- colour -----------------------------------------------------------

// One rule, shared with the storage-machine picture. Solid means bytes stored:
// orange stored compressed on its own, blue stored as changes, dark ink the
// total stored. Pale and hatched in a mechanism's colour means bytes that
// mechanism saved: orange by compression, green by names, the lighter green by
// pieces, blue by changes. A green outline is a piece or file already stored.
// Red is only the fixed-size comparison. Pieces themselves wear their
// fingerprint colour, violet to magenta, so they never read as one of these.
const C = {
  ink: '#26392f', muted: '#5d6b60', rule: '#d3d9c6', faint: '#e7ebdf', hood: '#f6f7f1', white: '#ffffff',
  green: '#2d6a4f', green2: '#5f9a7c', orange: '#c4872f', blue: '#3275b4', red: '#b2573f',
};
const FONT = { body: '"DM Sans", "Trebuchet MS", system-ui, sans-serif', display: 'Fraunces, Georgia, serif' };

// Fingerprint colours, copied unchanged from the storage-machine picture: the
// same bytes always look the same in both.
const fpCache = new Map();
function fp(id) {
  let s = fpCache.get(id);
  if (s) return s;
  const h = 250 + Math.round((parseInt(id.slice(0, 4), 16) / 65536) * 85); // violet to magenta only: never green, orange, blue or red
  const sat = 18 + (parseInt(id[4], 16) % 4) * 7;
  const lig = 60 + (parseInt(id[5], 16) % 4) * 6;
  s = { fill: `hsl(${h} ${sat}% ${lig}%)`, dark: `hsl(${h} ${sat + 10}% ${lig - 32}%)`, pat: parseInt(id[6], 16) % 4 };
  fpCache.set(id, s);
  return s;
}

// The tints are close, so the texture tells records apart: s.pat picks the kind
// (none, diagonal, dots, lines) and two more hex digits of the name its variant.
const variantOf = id => parseInt(id.slice(7, 9), 16) % 4;

function pattern(ctx, s, x, y, w, h, v = 0) {
  if (w < 5) return;
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.strokeStyle = s.dark; ctx.fillStyle = s.dark;
  ctx.globalAlpha *= 0.42; ctx.lineWidth = 1.3;
  ctx.beginPath();
  const lines = (dx, dy, step) => {
    if (dx === 0) for (let a = x + step / 2; a < x + w; a += step) { ctx.moveTo(a, y); ctx.lineTo(a, y + h); }
    else if (dy === 0) for (let b = y + step / 2; b < y + h; b += step) { ctx.moveTo(x, b); ctx.lineTo(x + w, b); }
    else for (let d = -h; d < w + h; d += step) { ctx.moveTo(x + d, y + (dy > 0 ? 0 : h)); ctx.lineTo(x + d + h, y + (dy > 0 ? h : 0)); }
  };
  const dots = (step, r, shift) => {
    for (let b = y + step / 2, row = 0; b < y + h; b += step, row++) for (let a = x + step / 2 + (shift && row % 2 ? step / 2 : 0); a < x + w; a += step) ctx.rect(a - r, b - r, 2 * r, 2 * r);
  };
  let fill = false;
  if (s.pat === 0) {
    if (v === 1) lines(1, 0, 8);                                 // horizontal stripes, wide apart
    else if (v === 2) { ctx.rect(x + 2.5, y + 2.5, w - 5, h - 5); } // an inner ring
    else if (v === 3) { ctx.rect(x, y, w / 2, h); fill = true; }   // left half shaded
  } else if (s.pat === 1) {
    if (v === 0) lines(1, -1, 7); else if (v === 1) lines(1, 1, 7); else if (v === 2) lines(1, -1, 4); else { lines(1, -1, 7); lines(1, 1, 7); }
  } else if (s.pat === 2) {
    fill = true;
    if (v === 0) dots(6, 0.9, false); else if (v === 1) dots(8, 1.6, false); else if (v === 2) dots(4, 0.7, false); else dots(6, 1.1, true);
  } else {
    if (v === 0) lines(0, 1, 5); else if (v === 1) lines(1, 0, 5); else if (v === 2) lines(0, 1, 9); else { lines(0, 1, 6); lines(1, 0, 6); }
  }
  if (fill) ctx.fill(); else ctx.stroke();
  ctx.restore();
}

// ---------- small helpers ----------------------------------------------------

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const ease = (x) => { x = clamp01(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const easeOut = (x) => 1 - Math.pow(1 - clamp01(x), 3);
const prog = (t, a, b) => (b <= a ? (t >= b ? 1 : 0) : clamp01((t - a) / (b - a)));
const lerp = (a, b, u) => a + (b - a) * u;
const env = (t, a, b, r = 0.4) => ease(prog(t, a, a + r)) * (1 - ease(prog(t, b - r, b)));
const kib = (b) => (b < 1024 ? `${Math.round(b)} B` : `${(b / 1024).toFixed(1)} KiB`);
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// ---------- the data, as the picture uses it ---------------------------------

const MODES = ['whole', 'cdc', 'delta'];
const NS = D.saves.length;
const val = (a, s) => D.acts[MODES[a]].saves[s].stored;
const PIECES = MODES.map((m) => D.acts[m].saves.map((sv) => sv.writes.flatMap((w, wi) => w.pieces.map((p, k) => ({ ...p, wi, k })))));
const fresh = (a, s) => PIECES[a][s].filter((p) => p.bin !== 'reuse');
const reused = (a, s) => PIECES[a][s].filter((p) => p.bin === 'reuse');
const sum = (list, f) => list.reduce((n, p) => n + f(p), 0);
// A cell's bar: compressed records (orange), then changes (blue).
const split = (a, s) => [sum(fresh(a, s).filter((p) => p.bin !== 'delta'), (p) => p.stored), sum(fresh(a, s).filter((p) => p.bin === 'delta'), (p) => p.stored)];
const MAXCELL = Math.max(...[0, 1, 2].flatMap((a) => D.saves.map((_, s) => val(a, s))));
const TOTAL = [0, 1, 2].map((a) => D.acts[MODES[a]].total);
const TT = D.totals, F = D.fixed;
const MAXW = Math.max(...D.saves.map((s) => s.written));
const MAXPIECES = Math.max(...PIECES.flat().map((ps) => ps.length));

// Which lens caught a save's change, read from its three cells.
function caught(s) {
  const v = [0, 1, 2].map((a) => val(a, s));
  if (v[0] === 0) return [['names', C.green]];
  const out = [];
  if (v[1] < v[0] * 0.5) out.push(['pieces', C.green]);
  if (v[2] < v[1] * 0.5) out.push(['changes', C.blue]);
  return out.length ? out : [['compression only', C.orange]];
}
const catchCell = (b, s) => {
  const v = [0, 1, 2].map((a) => val(a, s));
  if (b === 0) return v[0] === 0 ? C.green : null;
  if (!v[0]) return null;
  if (b === 1) return v[1] < v[0] * 0.5 ? C.green : null;
  return v[2] < v[1] * 0.5 ? C.blue : null;
};

// ---------- the story --------------------------------------------------------

const LENS = [
  { card: 'Whole files', line: 'Each saved file is one object, named by its bytes and compressed.', head: ['Whole files', 'names, compression'], phone: ['Lens 1', 'whole files'],
    cue: 'Lens 1: whole files, named by their bytes and compressed.' },
  { card: 'Pieces', line: 'The Chunker cuts big files where the content says. Pieces already stored are reused.', head: ['+ Pieces', 'cut by content'], phone: ['Lens 2', '+ pieces'],
    cue: 'Lens 2: add the Chunker. Pieces already stored are reused.' },
  { card: 'Changes', line: 'A new piece is also tried as changes to its old version, and kept if smaller.', head: ['+ Changes', 'to an old version'], phone: ['Lens 3', '+ changes'],
    cue: 'Lens 3: store edits as changes against an old version.' },
];

const nOf = (a, s) => PIECES[a][s].length;
const SUBS = [
  [
    [['arrive', 'Three new files. Compression keeps about a third.']],
    [['arrive', 'Nine lines reworded: a new file, stored whole again.']],
    [['arrive', 'A paragraph added: the whole file again.']],
    [['arrive', 'A small file, saved via temp file + rename: stored whole.']],
    [['arrive', 'A backup copy. Same bytes, same name: 0 B.']],
    [['arrive', 'A brand-new file. Only compression helps.']],
  ],
  [
    [['arrive', `All new, and pieces compress a little worse: +${kib(val(1, 0) - val(0, 0))}.`]],
    [['arrive', `${reused(1, 1).length} of ${nOf(1, 1)} pieces are already stored.`], ['squeeze', `${kib(val(1, 1))} instead of ${kib(val(0, 1))}.`]],
    [['arrive', `The cuts moved with the text: ${reused(1, 2).length} of ${nOf(1, 2)} reused.`], ['fixed', `Fixed 16 KiB cuts would make all ${F.count} new.`]],
    [['arrive', 'Under 128 KiB a file stays one piece: no change.']],
    [['arrive', 'The copy is still free.']],
    [['arrive', `Nothing to reuse, and pieces cost extra: +${kib(val(1, 5) - val(0, 5))}.`]],
  ],
  [
    [['arrive', 'Nothing older to compare with yet.']],
    [['arrive', `The ${fresh(2, 1).length} edited pieces become ${kib(val(2, 1))} of changes, not ${kib(val(1, 1))}.`]],
    [['arrive', `The grown piece: ${kib(val(2, 2))} of changes, not ${kib(val(1, 2))}.`]],
    [['arrive', `The recorded rename offers the replaced file: ${kib(val(2, 3))}, not ${kib(val(1, 3))}.`]],
    [['arrive', 'The copy is still free.']],
    [['arrive', 'Nothing similar to compare with: only compression.']],
  ],
];
const CLOSE = 'Compression shrinks what is new; names catch copies, pieces catch unchanged text, changes catch edits.';

// ---------- the timeline -----------------------------------------------------

const READ = (txt) => Math.max(3.5, 0.06 * txt.length); // seconds a subtitle stays up
let T = 0;
const INTRO = [], SEG = [[], [], []], cues = [], chapters = [];
for (let a = 0; a < 3; a++) {
  INTRO[a] = { t0: T, t1: T + READ(LENS[a].cue) };
  cues.push({ t: T, text: LENS[a].cue });
  chapters.push({ kind: 'lens', a, label: `Lens ${a + 1}`, t0: T, end: INTRO[a].t1 - 0.5 });
  T = INTRO[a].t1;
  for (let s = 0; s < NS; s++) {
    const nNew = fresh(a, s).length, nReuse = reused(a, s).length, nDelta = fresh(a, s).filter((p) => p.bin === 'delta').length;
    const chunked = a > 0 && nOf(a, s) > D.saves[s].writes.length;
    const plan = [['arrive', 0.55], ['cut', chunked ? (a === 1 && s === 0 ? 1.1 : 0.5) : 0], ['match', nReuse ? 0.8 : 0],
      ['fixed', a === 1 && s === 2 ? 2.8 : 0], ['squeeze', nNew ? 0.8 : 0], ['delta', nDelta ? 1 : 0], ['collect', 0.7]];
    const P = {};
    let u = T, last = null;
    for (const [k, d] of plan) {
      const sub = SUBS[a][s].find((c) => c[0] === k);
      if (sub) {
        if (last) u = Math.max(u, last.t + READ(last.text)); // let the subtitle before it be read
        last = { t: u, text: sub[1] };
        cues.push(last);
      }
      P[k] = [u, u + d];
      u += d;
    }
    const end = Math.max(u + 0.6, last ? last.t + READ(last.text) : 0);
    P.hold = [u, end];
    SEG[a][s] = { a, s, t0: T, t1: end, P, nNew, nReuse, nDelta, chunked };
    chapters.push({ kind: 'save', a, s, t0: T, end: end - 0.01 });
    T = end;
  }
}
const FIN = { t0: T };
const FIN_CUE = `With all three parts: ${kib(TT.written)} written, ${kib(TT.delta)} stored.`;
cues.push({ t: T, text: FIN_CUE });
cues.push({ t: T + READ(FIN_CUE) + 0.6, text: CLOSE });
FIN.t1 = T + READ(FIN_CUE) + 0.6 + READ(CLOSE) + 1.5;
chapters.push({ kind: 'lens', a: 3, label: 'End', t0: T, end: FIN.t1 });
T = FIN.t1;
const landT = (a, s) => SEG[a][s].P.collect[1];

function where(t) {
  if (t >= FIN.t0) return { kind: 'final', a: 3 };
  for (let a = 2; a >= 0; a--) {
    if (t < INTRO[a].t0) continue;
    if (t < INTRO[a].t1) return { kind: 'intro', a };
    for (let s = NS - 1; s >= 0; s--) if (t >= SEG[a][s].t0) return { kind: 'save', a, s, seg: SEG[a][s] };
  }
  return { kind: 'intro', a: 0 };
}

// ---------- layout -----------------------------------------------------------

// Two layouts in logical pixels, drawn at about one logical pixel per CSS
// pixel: 700 wide on a desktop, 340 wide on a phone.
function makeLayout(narrow) {
  return narrow ? {
    W: 340, H: 584, narrow,
    head: { y: 22, size: 18, subY: 42 }, ruleY: 52,
    lane: { l1: 74, l2: 92, y: 100, h: 26, tick: 129, rowY: 136, rowH: 12, out: 168, size: 13 },
    card: { y1: 78, y2: 104, y3: 126, size: 20, line: 13.5 },
    sum: { y: 78, size: 17, barY: 88, barH: 12, legY: 118, step: 17 },
    M: { hy: 208, hy2: 224, y0: 236, rh: 38, colX: [120, 194, 268], colW: 72, bar: 64, l1: 15, l2: 31, by: 21, bh: 8, vs: 13, ls: 13.5 },
    foot: { y: 542, step: 17, size: 13.5 },
  } : {
    W: 700, H: 584, narrow,
    head: { y: 30, size: 22, subY: 30 }, ruleY: 44,
    lane: { l1: 72, l2: null, y: 84, h: 30, tick: 117, rowY: 126, rowH: 14, out: 170, size: 14 },
    card: { y1: 80, y2: 112, y3: 140, size: 26, line: 15 },
    sum: { y: 84, size: 24, barY: 98, barH: 14, legY: 134, closeY: 184, closeSize: 15 },
    M: { hy: 232, hy2: 248, y0: 258, rh: 38, colX: [272, 414, 556], colW: 140, bar: 124, l1: 16, l2: 32, by: 22, bh: 9, vs: 15, ls: 15 },
    foot: { y: 556, step: 18, size: 13 },
  };
}

// ---------- one figure on the page -------------------------------------------

function mount(img) {
  const el = (tag, cls, txt) => { const n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; };
  const figure = el('figure', 'ln');
  figure.tabIndex = -1;
  const stage = el('div', 'ln-stage');
  const canvas = el('canvas', 'ln-canvas');
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', img.alt || 'Which part catches which change');
  stage.append(canvas);
  const sub = el('div', 'ln-sub');
  sub.setAttribute('aria-live', 'polite');
  const bar = el('div', 'ln-bar');
  const playBtn = el('button', 'ln-play');
  playBtn.type = 'button';
  const icon = el('span', 'ln-icon');
  icon.setAttribute('aria-hidden', 'true');
  const playText = el('span', null, 'Play');
  playBtn.append(icon, playText);
  const track = el('div', 'ln-track');
  const scrub = el('input', 'ln-scrub');
  Object.assign(scrub, { type: 'range', min: 0, max: 1000, step: 1, value: 0 });
  scrub.setAttribute('aria-label', 'Position in the animation');
  track.append(scrub);
  const clock = el('span', 'ln-clock');
  bar.append(playBtn, track, clock);
  const jumps = el('div', 'ln-jumps');
  const chapterBtns = [];
  for (const c of chapters.filter((x) => x.kind === 'lens')) {
    const b = el('button', 'ln-jump', c.label);
    b.type = 'button';
    b.addEventListener('click', () => seek(reduced() ? c.end : c.t0 + 0.001));
    jumps.append(b);
    chapterBtns.push([c, b]);
    const tick = el('span', 'ln-tick');
    tick.style.left = `${(c.t0 / T) * 100}%`;
    track.append(tick);
  }
  const SPEEDS = [1, 1.5, 0.5];
  let speed = 1;
  const speedBtn = el('button', 'ln-speed', '1×');
  speedBtn.type = 'button';
  speedBtn.setAttribute('aria-label', 'Speed 1×, press to change');
  speedBtn.addEventListener('click', () => {
    speed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
    speedBtn.textContent = `${speed}×`;
    speedBtn.setAttribute('aria-label', `Speed ${speed}×, press to change`);
  });
  jumps.append(speedBtn);
  const cap = el('figcaption', 'ln-cap');
  cap.append('Real saves of one notes project, run through a model of LayerFS. ');
  const link = el('a', null, 'Where the numbers come from');
  link.href = '#where-the-numbers-come-from';
  cap.append(link, '.');
  figure.append(stage, sub, bar, jumps, cap);

  const ctx = canvas.getContext('2d');
  let L = makeLayout(false), K = 1, sc = 1, scS = 1;

  // ---- drawing primitives ----
  function text(str, x, y, o = {}) {
    ctx.font = `${o.weight || 400} ${o.size || 13}px ${FONT[o.font || 'body']}`;
    ctx.fillStyle = o.color || C.muted;
    ctx.globalAlpha = o.alpha ?? 1;
    ctx.textAlign = o.align || 'left';
    ctx.textBaseline = o.base || 'alphabetic';
    ctx.fillText(str, x, y);
    ctx.globalAlpha = 1;
  }
  const measure = (str, size, weight = 400, font = 'body') => { ctx.font = `${weight} ${size}px ${FONT[font]}`; return ctx.measureText(str).width; };
  // Text in coloured runs: [[text, colour, weight]], left to right.
  function runs(list, x, y, size, alpha = 1) {
    for (const [s, c, w] of list) { text(s, x, y, { size, color: c, weight: w || 400, alpha }); x += measure(s, size, w || 400); }
    return x;
  }
  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, Math.max(0, w), h, Math.max(0, Math.min(r, w / 2, h / 2)));
  }
  function wrap(str, maxW, size, weight = 400) {
    const words = str.split(' '), lines = [];
    let line = '';
    for (const w of words) {
      const next = line ? `${line} ${w}` : w;
      if (line && measure(next, size, weight) > maxW) { lines.push(line); line = w; } else line = next;
    }
    if (line) lines.push(line);
    return lines;
  }
  function piece(x, y, w, h, id, o = {}) {
    const s = fp(id), a = o.alpha ?? 1;
    if (a <= 0) return;
    ctx.globalAlpha = a * (o.pale ? 0.32 : 1);
    ctx.fillStyle = s.fill;
    rr(x, y, Math.max(w, 1), h, 2); ctx.fill();
    pattern(ctx, s, x, y, w, h, variantOf(id));
    ctx.globalAlpha = a * (o.pale ? 0.5 : 1);
    ctx.strokeStyle = s.dark; ctx.lineWidth = 0.8;
    rr(x, y, Math.max(w, 1), h, 2); ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Bytes a mechanism saved: pale and hatched in its colour. `alt` is the
  // second green (pieces): a lighter tint, hatched the other way.
  function savedBox(x, y, w, h, c, alpha = 1, alt = false) {
    if (w <= 0 || alpha <= 0) return;
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.globalAlpha = alpha * 0.16; ctx.fillStyle = c; ctx.fillRect(x, y, w, h);
    ctx.globalAlpha = alpha * 0.8; ctx.strokeStyle = c; ctx.lineWidth = 1.1;
    ctx.beginPath();
    for (let d = -h; d < w + h; d += 4) {
      if (alt) { ctx.moveTo(x + d, y); ctx.lineTo(x + d + h, y + h); } else { ctx.moveTo(x + d, y + h); ctx.lineTo(x + d + h, y); }
    }
    ctx.stroke();
    ctx.restore();
  }
  const SAVED = { compression: [C.orange, false], names: [C.green, false], pieces: [C.green2, true], changes: [C.blue, false] };

  // ---- the lane: the current save, its pieces and what happens to them ----
  function laneGeom(seg, t) {
    const { a, s, P } = seg, out = [];
    let x = 0;
    D.saves[s].writes.forEach((file, wi) => {
      const ps = PIECES[a][s].filter((p) => p.wi === wi);
      let opened = 0;
      const x0 = x;
      ps.forEach((p, k) => {
        if (k > 0) {
          const at = P.cut[0] + (p.off / file.len) * (P.cut[1] - P.cut[0]) * 0.9;
          opened += 2 * easeOut(prog(t, at, at + 0.2));
        }
        out.push({ p, x: x0 + p.off * sc + opened, w: p.len * sc });
      });
      x = x0 + file.len * sc + Math.max(0, ps.length - 1) * 2 + 10;
    });
    return out;
  }
  // Where a byte of a written file sits in the lane (for the edit marks).
  function laneX(seg, geom, wi, off) {
    const its = geom.filter((g) => g.p.wi === wi);
    let g = its[0];
    for (const it of its) if (it.p.off <= off) g = it;
    return g.x + (off - g.p.off) * sc;
  }
  function cellBar(b, s) { const M = L.M; return { x: M.colX[b], y: L.rows[s].y + M.by, h: M.bh }; }

  function drawLane(seg, t) {
    const { a, s, P } = seg, La = L.lane, info = D.saves[s];
    const arrive = easeOut(prog(t, P.arrive[0], P.arrive[1]));
    const yS = La.y - 10 * (1 - arrive);
    // Title of the save.
    const title = [[`Save ${s + 1} · `, C.muted, 600], [info.short, C.ink, 600]];
    const tSize = L.narrow ? 14 : 15, wSize = L.narrow ? 13 : 14, wr = `${kib(info.written)} written`;
    let x = runs(title, 0, La.l1, tSize, arrive);
    if (!L.narrow) x = runs([[`  ${info.what}`, C.muted, 400]], x, La.l1, 14, arrive);
    else text(info.what, 0, La.l2, { size: 13, alpha: arrive });
    // "written" on the title line when it fits, else on the line below (phone).
    const onL1 = x + 12 + measure(wr, wSize) <= L.W;
    text(wr, L.W, onL1 || !L.narrow ? La.l1 : La.l2, { size: wSize, align: 'right', alpha: arrive });

    const geom = laneGeom(seg, t);
    // Where the save changed the file: small ink marks under the strip.
    const markA = arrive * (1 - prog(t, P.collect[0], P.collect[1]));
    if (markA > 0) {
      info.writes.forEach((w, wi) => {
        for (const [c0, c1] of w.changed || []) {
          const x0 = laneX(seg, geom, wi, c0), x1 = laneX(seg, geom, wi, c1);
          ctx.globalAlpha = markA * 0.85; ctx.fillStyle = C.ink;
          ctx.fillRect(x0, La.tick, Math.max(2, x1 - x0), 3);
          ctx.globalAlpha = 1;
        }
      });
    }
    // Fixed 16 KiB cuts, for comparison (lens 2, save 3).
    const fixedA = a === 1 && s === 2 ? env(t, P.fixed[0], P.squeeze[0], 0.4) : 0;
    if (fixedA > 0) {
      F.blocks.forEach((b, k) => {
        const bx = b.off * sc + k * 2;
        piece(bx, La.rowY, b.len * sc, La.rowH, b.id, { alpha: fixedA });
        if (b.new) { ctx.globalAlpha = fixedA; ctx.fillStyle = C.red; ctx.fillRect(bx, La.rowY + La.rowH + 2, b.len * sc, 3); ctx.globalAlpha = 1; }
      });
    }
    // The old versions the Encoder compares with (lens 3).
    const baseA = seg.nDelta ? env(t, P.delta[0] - 0.1, P.collect[0] + 0.2, 0.35) : 0;
    let lastBase = null;

    let j = 0;
    const flying = [];
    let packed = 0;
    for (const g of geom) {
      const p = g.p;
      if (p.bin === 'reuse') {
        const m = ease(prog(t, P.match[0] + (g.x / L.W) * 0.3, P.match[0] + (g.x / L.W) * 0.3 + 0.45));
        piece(g.x, yS, g.w, La.h, p.id, { alpha: arrive, pale: m > 0.5 });
        if (m > 0) {
          ctx.globalAlpha = m * arrive; ctx.strokeStyle = C.green; ctx.lineWidth = 2;
          rr(g.x + 1, yS + 1, g.w - 2, La.h - 2, 2); ctx.stroke(); ctx.globalAlpha = 1;
        }
        continue;
      }
      // A new piece: compressed (orange), maybe changes (blue), then into its cell.
      const q = ease(prog(t, P.squeeze[0], P.squeeze[1]));
      const d = p.bin === 'delta' ? ease(prog(t, P.delta[0] + 0.2, P.delta[1])) : 0;
      let w = lerp(g.w, Math.max(p.full * sc, 2), q);
      w = lerp(w, Math.max(p.stored * sc, 3), d);
      const recCol = p.bin === 'delta' && d > 0.5 ? C.blue : C.orange;
      const c0 = P.collect[0] + j * 0.06, cU = ease(prog(t, c0, P.collect[1]));
      j++;
      if (baseA > 0 && p.base) {
        const bw = (p.baseLen || p.len) * sc;
        piece(g.x, La.rowY, bw, La.rowH, p.base, { alpha: baseA });
        ctx.globalAlpha = baseA; ctx.strokeStyle = C.blue; ctx.lineWidth = 1.5; ctx.setLineDash([3, 3]);
        ctx.beginPath(); ctx.moveTo(g.x + Math.min(bw, w) / 2, La.rowY - 1); ctx.lineTo(g.x + Math.min(bw, w) / 2, yS + La.h + 1); ctx.stroke();
        ctx.setLineDash([]); ctx.globalAlpha = 1;
        lastBase = { x: g.x + bw };
      }
      const tgt = cellBar(a, s);
      const tw = Math.max(p.stored * scS, p.bin === 'delta' ? 2.5 : 1.5);
      const tx = tgt.x + packed;
      packed += p.stored * scS;
      if (cU <= 0) {
        piece(g.x, yS, w, La.h, p.id, { alpha: arrive });
        if (q > 0) { ctx.globalAlpha = q; ctx.fillStyle = recCol; ctx.fillRect(g.x, yS + La.h + 2, w, 4); ctx.globalAlpha = 1; }
      } else if (cU < 1) {
        flying.push(() => {
          const fx = lerp(g.x, tx, cU), fy = lerp(yS, tgt.y, cU) - Math.sin(Math.PI * cU) * 16;
          const fw = lerp(w, tw, cU), fh = lerp(La.h, tgt.h, cU);
          piece(fx, fy, fw, fh, p.id, { alpha: 1 - cU });
          ctx.globalAlpha = cU; ctx.fillStyle = recCol; rr(fx, fy, fw, fh, 1.5); ctx.fill(); ctx.globalAlpha = 1;
        });
      }
    }
    if (lastBase && baseA > 0) {
      const lbl = 'its old version';
      const lw = measure(lbl, 13);
      const lx = lastBase.x + 8 + lw <= L.W ? lastBase.x + 8 : Math.max(0, L.W - lw);
      text(lbl, lx, La.rowY + La.rowH - 1, { size: 13, color: C.blue, weight: 600, alpha: baseA });
    }

    // The outcome, in words, colour by colour.
    const outA = arrive * (1 - fixedA);
    const items = [];
    const nR = seg.nReuse, nN = seg.nNew, n = nOf(a, s);
    const unit = (k) => (a === 0 ? (k > 1 ? 'files' : 'file') : (k > 1 ? 'pieces' : 'piece'));
    const mA = prog(t, P.match[0], P.match[0] + 0.4);
    if (nR && mA > 0) {
      const s1 = a === 0 ? (L.narrow ? 'already stored: 0 B' : 'same name as a stored file: 0 B')
        : (L.narrow ? `${nR} of ${n} stored: 0 B` : `${nR} of ${n} pieces already stored: 0 B`);
      items.push([s1, C.green, mA]);
    }
    const qA = prog(t, P.squeeze[0], P.squeeze[0] + 0.4);
    if (nN && qA > 0) {
      const full = sum(fresh(a, s), (p) => p.full);
      const dA = seg.nDelta ? prog(t, P.delta[0] + 0.3, P.delta[0] + 0.7) : 0;
      if (dA > 0) {
        const txt = L.narrow ? `${nN > 1 ? `${nN} ` : ''}as changes: ${kib(val(a, s))}` : `${nN} new ${unit(nN)} as changes: ${kib(val(a, s))}, not ${kib(full)}`;
        items.push([txt, C.blue, dA]);
      } else {
        const txt = L.narrow ? `${nN} new: ${kib(full)}` : `${nN} new ${unit(nN)}, compressed: ${kib(full)}`;
        items.push([txt, C.orange, qA]);
      }
    }
    let ox = 0;
    items.forEach(([s1, c, al], i) => {
      if (i) ox = runs([['  ·  ', C.muted, 400]], ox, La.out, La.size, outA * al);
      ox = runs([[s1, c, 600]], ox, La.out, La.size, outA * al);
    });
    if (fixedA > 0) {
      const txt = L.narrow ? `Fixed 16 KiB cuts: ${F.new} of ${F.count} new` : `Fixed 16 KiB cuts instead: ${F.new} of ${F.count} pieces new (content cuts: ${F.cdcNew} of ${F.cdcCount})`;
      text(txt, 0, La.out, { size: La.size, color: C.red, weight: 600, alpha: fixedA });
    }
    return flying;
  }

  // ---- the table: one row per save, one column per lens ----
  function cellShow(b, s, t, w) {
    if (w.kind === 'final' || b < w.a) return 1;
    if (b > w.a || w.kind === 'intro') return 0;
    return ease(prog(t, landT(b, s) - 0.1, landT(b, s) + 0.25));
  }
  function drawTable(t, w) {
    const M = L.M, cur = w.a, fin = w.kind === 'final' ? ease(prog(t, FIN.t0 + 2.2, FIN.t0 + 3.2)) : 0;
    // Column heads.
    text('Save', 0, M.hy, { size: 13.5, weight: 600, color: C.ink });
    if (fin > 0) text(L.narrow ? 'caught by' : 'and what caught its change', 0, M.hy2, { size: 13, alpha: fin });
    for (let b = 0; b < 3; b++) {
      const on = b <= cur, now = b === cur;
      const [h1, h2] = L.narrow ? LENS[b].phone : LENS[b].head;
      const pulse = w.kind === 'intro' && now ? 0.5 + 0.5 * Math.cos((t - INTRO[b].t0) * 4) : 0;
      text(h1, M.colX[b], M.hy, { size: L.narrow ? 13.5 : 15, weight: 600, color: now || w.kind === 'final' ? C.ink : C.muted, alpha: on ? 1 : 0.4 });
      text(h2, M.colX[b], M.hy2, { size: 13, alpha: on ? 1 : 0.4 });
      if (now && w.kind !== 'final') {
        ctx.globalAlpha = 0.6 + 0.4 * pulse; ctx.fillStyle = C.ink;
        ctx.fillRect(M.colX[b], M.hy2 + 6, Math.max(measure(h1, L.narrow ? 13.5 : 15, 600), measure(h2, 13)), 2); ctx.globalAlpha = 1;
      }
    }
    for (let s = 0; s < NS; s++) {
      const { y, h, lines } = L.rows[s], more = (lines.length - 1) * 14;
      if (w.kind === 'save' && w.s === s) {
        ctx.fillStyle = C.hood; rr(-6, y + 1, L.W + 12, h - 2, 6); ctx.fill();
      }
      if (s) { ctx.fillStyle = C.faint; ctx.fillRect(0, y, L.W, 1); }
      lines.forEach((ln, i) => text(ln, 0, y + M.l1 + i * 14, { size: M.ls, weight: 600, color: C.ink }));
      text(`${kib(D.saves[s].written)} written`, 0, y + M.l2 + more, { size: 13, alpha: 1 - fin });
      if (fin > 0) {
        const list = [];
        caught(s).forEach(([word, c], i) => { if (i) list.push([' + ', C.muted, 400]); list.push([L.narrow ? word.replace(' only', '') : word, c, 600]); });
        runs(list, 0, y + M.l2 + more, 13, fin);
      }
      for (let b = 0; b < 3; b++) {
        const show = cellShow(b, s, t, w);
        if (show <= 0) continue;
        const v = val(b, s), [o, bl] = split(b, s), x = M.colX[b], by = y + M.by;
        text(kib(v), x, y + M.l1, { size: M.vs, weight: 600, color: v === 0 ? C.green : C.ink, alpha: show });
        // What this lens saved over the one before: pale and hatched in its colour.
        if (b > 0 && val(b - 1, s) > v) {
          const [c, alt] = b === 1 ? SAVED.pieces : SAVED.changes;
          savedBox(x + v * scS, by, (val(b - 1, s) - v) * scS * show, M.bh, c, show, alt);
        } else if (b > 0 && val(b - 1, s) < v) {
          ctx.globalAlpha = show; ctx.fillStyle = C.muted; ctx.fillRect(x + val(b - 1, s) * scS, by - 2, 1, M.bh + 4); ctx.globalAlpha = 1;
        }
        ctx.globalAlpha = show;
        if (o) { ctx.fillStyle = C.orange; rr(x, by, Math.max(o * scS, 1.5), M.bh, 1.5); ctx.fill(); }
        if (bl) { ctx.fillStyle = C.blue; rr(x + o * scS, by, Math.max(bl * scS, 2.5), M.bh, 1); ctx.fill(); }
        ctx.globalAlpha = 1;
        // In the end, ring the cell that caught the change.
        const ring = fin > 0 ? catchCell(b, s) : null;
        if (ring) {
          ctx.globalAlpha = fin; ctx.strokeStyle = ring; ctx.lineWidth = 1.6;
          rr(x - 5, y + 2, M.colW - 2, h - 4, 6); ctx.stroke(); ctx.globalAlpha = 1;
        }
      }
      if (fin > 0 && caught(s)[0][0] === 'compression only') {
        ctx.globalAlpha = fin; ctx.strokeStyle = C.orange; ctx.lineWidth = 1.2; ctx.setLineDash([4, 3]);
        rr(M.colX[0] - 5, y + 2, M.colX[2] + M.colW - 2 - M.colX[0], h - 4, 6); ctx.stroke();
        ctx.setLineDash([]); ctx.globalAlpha = 1;
      }
    }
    // Totals, in solid dark ink: what each lens keeps in all.
    const tl = L.rowsEnd + 4, ty = tl + 18;
    ctx.fillStyle = C.rule; ctx.fillRect(0, tl, L.W, 1);
    text('Total stored', 0, ty, { size: M.ls, weight: 600, color: C.ink });
    text(`${kib(TT.written)} written`, 0, ty + 16, { size: 13 });
    for (let b = 0; b < 3; b++) {
      let v = 0, any = 0;
      for (let s = 0; s < NS; s++) { const sh = cellShow(b, s, t, w); v += val(b, s) * sh; any = Math.max(any, sh); }
      if (!any) continue;
      const x = M.colX[b], k = M.bar / TOTAL[0];
      text(kib(v), x, ty, { size: M.vs, weight: 600, color: C.ink });
      ctx.fillStyle = C.ink; rr(x, ty + 6, v * k, M.bh, 1.5); ctx.fill();
    }
  }

  // ---- the end: where the written bytes went ----
  function drawSummary(t) {
    const S = L.sum, al = ease(prog(t, FIN.t0, FIN.t0 + 0.8));
    let size = S.size;
    const a1 = `${kib(TT.written)} written`, a2 = '  →  ', a3 = `${kib(TT.delta)} stored`;
    while (measure(a1 + a2 + a3, size, 600, 'display') > L.W && size > 14) size -= 0.5;
    let x = 0;
    text(a1, x, S.y, { size, font: 'display', weight: 600, color: C.ink, alpha: al }); x += measure(a1, size, 600, 'display');
    text(a2, x, S.y, { size, color: C.muted, alpha: al }); x += measure(a2, size);
    text(a3, x, S.y, { size, font: 'display', weight: 600, color: C.ink, alpha: al });
    // The written bytes, split into what each mechanism saved and what is stored.
    const parts = [['saved by compression', TT.compression, 'compression'], ['saved by names', TT.sameFile, 'names'],
      ['saved by pieces', TT.chunks, 'pieces'], ['saved by changes', TT.changes, 'changes'], ['stored', TT.delta, null]];
    const swatch = (key, x0, y0, w0, h0, u) => {
      if (key) { const [c, alt] = SAVED[key]; savedBox(x0, y0, w0, h0, c, u, alt); }
      else { ctx.globalAlpha = u; ctx.fillStyle = C.ink; ctx.fillRect(x0, y0, w0, h0); ctx.globalAlpha = 1; }
    };
    const k = L.W / TT.written;
    x = 0;
    let lx = 0;
    parts.forEach(([label, v, key], i) => {
      const u = ease(prog(t, FIN.t0 + 0.5 + i * 0.25, FIN.t0 + 1.1 + i * 0.25));
      swatch(key, x, S.barY, Math.max(1, v * k - 1), S.barH, u);
      x += v * k;
      if (L.narrow) {
        const ly = S.legY + i * S.step;
        swatch(key, 0, ly - 10, 12, 11, u);
        runs([[`${label} `, C.muted, 400], [kib(v), C.ink, 600]], 18, ly, 13, u);
      } else {
        const ly = S.legY;
        swatch(key, lx, ly - 10, 12, 11, u);
        text(label, lx + 18, ly, { size: 13, alpha: u });
        text(kib(v), lx + 18, ly + 19, { size: 15, weight: 600, color: C.ink, alpha: u });
        lx += 18 + Math.max(measure(label, 13), measure(kib(v), 15, 600)) + 20;
      }
    });
    if (!L.narrow) {
      const ca = ease(prog(t, cues[cues.length - 1].t - 0.3, cues[cues.length - 1].t + 0.5));
      wrap(CLOSE, L.W, S.closeSize, 600).forEach((ln, i) => text(ln, 0, S.closeY + i * (S.closeSize + 5), { size: S.closeSize, weight: 600, color: C.ink, alpha: ca }));
    }
  }

  // ---- header, act cards and the key ----
  function drawHeader(w) {
    const H = L.head;
    text('Which part catches which change?', 0, H.y, { size: H.size, font: 'display', weight: 600, color: C.ink });
    const right = w.kind === 'final' ? 'All three lenses, side by side' : `Lens ${w.a + 1} of 3 · ${LENS[w.a].phone[1]}${w.kind === 'save' ? ` · save ${w.s + 1} of ${NS}` : ''}`;
    if (L.narrow) text(right, 0, H.subY, { size: 13 });
    else text(right, L.W, H.subY, { size: 14, align: 'right' });
    ctx.fillStyle = C.rule; ctx.fillRect(0, L.ruleY, L.W, 1);
  }
  function drawCard(t, w) {
    const I = INTRO[w.a], Cd = L.card;
    const al = w.a === 0 ? 1 - ease(prog(t, I.t1 - 0.4, I.t1)) : env(t, I.t0, I.t1, 0.4);
    if (al <= 0) return;
    text(w.a === 0 ? 'Start with' : 'Now add', 0, Cd.y1, { size: 13.5, weight: 600, color: C.muted, alpha: al });
    text(LENS[w.a].card, 0, Cd.y2, { size: Cd.size, font: 'display', weight: 600, color: C.ink, alpha: al });
    wrap(LENS[w.a].line, L.W, Cd.line).forEach((ln, i) => text(ln, 0, Cd.y3 + i * (Cd.line + 5), { size: Cd.line, alpha: al }));
  }
  function drawKey(w, t) {
    const Fo = L.foot, fin = w.kind === 'final' ? ease(prog(t, cues[cues.length - 1].t - 0.3, cues[cues.length - 1].t + 0.5)) : 0;
    if (L.narrow && fin > 0) {
      wrap(CLOSE, L.W, Fo.size, 600).forEach((ln, i) => text(ln, 0, Fo.y + i * Fo.step, { size: Fo.size, weight: 600, color: C.ink, alpha: fin }));
    }
    const al = L.narrow ? 1 - fin : 1;
    if (al <= 0) return;
    const items = [['fill', C.orange, 'stored compressed'], ['fill', C.blue, 'stored as changes']];
    if (w.a >= 1) items.push(['saved', 'pieces', 'saved by pieces']);
    if (w.a >= 2) items.push(['saved', 'changes', 'saved by changes']);
    if (w.kind === 'final') {
      items.push(['ring', C.green, 'caught by names or pieces'], ['ring', C.blue, 'caught by changes'], ['dash', C.orange, 'compression only']);
    } else items.push(['ring', C.green, 'already stored: 0 B']);
    let x = 0, y = Fo.y;
    const gap = L.narrow ? 12 : 18;
    for (const [kind, c, label] of items) {
      const wd = 19 + measure(label, 13);
      if (x > 0 && x + wd > L.W) { x = 0; y += Fo.step; }
      ctx.globalAlpha = al;
      if (kind === 'fill') { ctx.fillStyle = c; rr(x, y - 10, 14, 10, 2); ctx.fill(); }
      else if (kind === 'saved') { const [sc2, alt] = SAVED[c]; savedBox(x, y - 10, 14, 10, sc2, al, alt); }
      else { ctx.strokeStyle = c; ctx.lineWidth = kind === 'dash' ? 1.2 : 2; if (kind === 'dash') ctx.setLineDash([3, 2]); rr(x + 1, y - 9, 12, 8, 2); ctx.stroke(); ctx.setLineDash([]); }
      ctx.globalAlpha = 1;
      text(label, x + 19, y, { size: 13, alpha: al });
      x += wd + gap;
    }
  }

  // ---- one frame ----
  let time = 0;
  function draw() {
    const t = time, w = where(t);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = C.white;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(K, 0, 0, K, 0, 0);
    drawHeader(w);
    let flying = [];
    if (w.kind === 'intro') drawCard(t, w);
    else if (w.kind === 'save') flying = drawLane(w.seg, t);
    else drawSummary(t);
    drawTable(t, w);
    drawKey(w, t);
    for (const f of flying) f();
  }

  function resize() {
    const cw = stage.clientWidth;
    if (!cw) return;
    L = makeLayout(cw < 540);
    sc = (L.W - 20 - MAXPIECES * 2) / MAXW;
    scS = L.M.bar / MAXCELL;
    // Rows of the table: a save name too long for its column wraps (phone).
    L.rows = [];
    let ry = L.M.y0;
    for (let s = 0; s < NS; s++) {
      const lines = wrap(D.saves[s].short, L.M.colX[0] - 8, L.M.ls, 600);
      const h = L.M.rh + (lines.length - 1) * 14;
      L.rows.push({ y: ry, h, lines });
      ry += h;
    }
    L.rowsEnd = ry;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const h = (cw * L.H) / L.W;
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.height = `${h}px`;
    K = (cw / L.W) * dpr;
    draw();
  }

  // ---- the player ----
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = () => mq.matches;
  let playing = false, last = 0, dwell = 0;
  const STOPS = chapters.map((c) => c.end);

  function subtitle() {
    if (time <= 0 && !playing) return 'Six saves of one notes project, stored three ways. Press Play to see which part catches which change.';
    if (reduced()) {
      // Without motion, say everything the current step says.
      const ch = [...chapters].reverse().find((c) => c.t0 <= time + 1e-6) || chapters[0];
      return cues.filter((c) => c.t >= ch.t0 - 1e-6 && c.t <= time + 1e-6).map((c) => c.text).join(' ').replace(/… …/g, ' ').replace(/…/g, ' ');
    }
    let cue = null;
    for (const c of cues) if (time >= c.t - 1e-6) cue = c;
    return cue ? cue.text : '';
  }
  let lastSub = null;
  function update() {
    draw();
    clock.textContent = `${mmss(time)} / ${mmss(T)}`;
    if (!playing) playText.textContent = time >= T - 1e-3 ? 'Replay' : 'Play';
    const s = subtitle();
    if (s !== lastSub) { sub.textContent = s; lastSub = s; }
    const w = where(time);
    for (const [c, b] of chapterBtns) b.setAttribute('aria-current', String(w.a === c.a));
  }
  function seek(t, fromScrub = false) {
    time = Math.max(0, Math.min(T, t));
    if (!fromScrub) scrub.value = String(Math.round((time / T) * 1000));
    update();
  }
  function setPlaying(on) {
    playing = on;
    figure.classList.toggle('is-playing', on);
    playText.textContent = on ? 'Pause' : time >= T - 1e-3 ? 'Replay' : 'Play';
    if (on) { last = performance.now(); dwell = 0; requestAnimationFrame(tick); }
    update();
  }
  function tick(now) {
    if (!playing) return;
    if (!figure.isConnected) { playing = false; return; }
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (reduced()) {
      dwell += dt * speed;
      if (dwell >= 4) {
        dwell = 0;
        const next = STOPS.find((s) => s > time + 1e-3);
        if (next == null) { setPlaying(false); return; }
        seek(next);
        if (next >= T - 1e-3) { setPlaying(false); return; }
      }
    } else {
      seek(time + dt * speed);
      if (time >= T) { setPlaying(false); return; }
    }
    requestAnimationFrame(tick);
  }
  playBtn.addEventListener('click', () => {
    if (!playing && time >= T - 1e-3) seek(0);
    if (!playing && reduced() && !STOPS.some((s) => Math.abs(s - time) < 1e-3)) seek(STOPS.find((s) => s >= time) ?? T);
    setPlaying(!playing);
  });
  scrub.addEventListener('input', () => {
    let t = (Number(scrub.value) / 1000) * T;
    if (reduced()) t = STOPS.reduce((b, s) => (Math.abs(s - t) < Math.abs(b - t) ? s : b), STOPS[0]);
    seek(t, !reduced());
  });
  // Keyboard, inside the figure: space plays, arrows step between saves.
  figure.addEventListener('keydown', (e) => {
    if (e.target.closest('button, a') || e.target.matches('input')) return;
    if (e.key === ' ') { playBtn.click(); e.preventDefault(); }
    else if (e.key === 'ArrowRight') { const n = chapters.find((c) => c.t0 > time + 0.01); if (n) seek(reduced() ? n.end : n.t0 + 0.001); e.preventDefault(); }
    else if (e.key === 'ArrowLeft') { const p = [...chapters].reverse().find((c) => c.t0 < time - 0.5); seek(p ? (reduced() ? p.end : p.t0 + 0.001) : 0); e.preventDefault(); }
  });
  stage.addEventListener('click', () => figure.focus({ preventScroll: true }));

  (img.closest('p') ?? img).replaceWith(figure);
  new ResizeObserver(() => resize()).observe(stage);
  addEventListener('resize', resize);
  cssReady.then(resize);
  resize();
  update();
  document.fonts?.ready.then(() => draw());
  // For checking by hand from the console.
  figure.lenses = { seek, get T() { return T; }, get time() { return time; }, chapters, cues, SEG, INTRO, FIN };
}

// The figure's own stylesheet, beside this script. The figure is measured
// again once it has loaded.
const cssReady = new Promise((done) => {
  if (document.querySelector('link[data-ln-css]')) return done();
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = new URL('lenses.css', import.meta.url).href;
  css.dataset.lnCss = '';
  css.addEventListener('load', done);
  css.addEventListener('error', done);
  document.head.append(css);
});
for (const img of document.querySelectorAll('img[data-live="lenses"]')) mount(img);
