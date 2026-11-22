// The storage machine: six saves of one notes project through a model of the
// LayerFS write path (Chunker, Namer, Index, Base finder, Encoder, Packs).
//
// The whole picture is a pure function of the time t, built once from DATA as
// keyframe tracks, so play, scrub, speed and chapter jumps are all the same
// operation: draw the frame at t. Nothing moves until the reader presses Play.
//
// The page's build turns ![...](assets/machine.svg) into <img data-live="machine">
// and loads this module; the module replaces the picture (or its paragraph)
// with the moving figure. machine.svg is this module's own final frame, drawn
// by svgFrame() below, and stays as the picture without JavaScript.
//
// DATA comes from tools/figures/cas-cdc-and-delta-together-in-layerfs-machine.py:
// pieces, names (SHA-256 standing in for the object ID) and record sizes from a
// model of LayerFS (128 KiB cutoff, its frozen Gear chunker, zstd FULL / STORED /
// PREFIX records) run over real commits of this site's notes.
//
// Colours keep one meaning each, shared with the page's other figure: green =
// already stored, costs 0 B; orange = compression; blue = changes (delta);
// red = only the fixed-size-cut comparison. A piece is filled with the colour
// of its name, fp(id), so the same bytes look the same everywhere.

// DATA:start (written by tools/figures/cas-cdc-and-delta-together-in-layerfs-machine.py)
const DATA = {"cutoff":131072,"versions":[{"key":"v1","title":"First save","files":[{"path":"p-vs-np.md","len":174546,"written":true,"segs":[[0,174546,10000000]],"pieces":[{"id":"d93640c78e07","off":0,"len":16698,"full":5901,"bin":"full","stored":5901},{"id":"541e7da7c165","off":16698,"len":12552,"full":4488,"bin":"full","stored":4488},{"id":"c8412ed114ab","off":29250,"len":19011,"full":7221,"bin":"full","stored":7221},{"id":"84cd1318af52","off":48261,"len":17255,"full":7066,"bin":"full","stored":7066},{"id":"cd8477e8347e","off":65516,"len":17842,"full":6487,"bin":"full","stored":6487},{"id":"a671e33eb51b","off":83358,"len":16413,"full":6111,"bin":"full","stored":6111},{"id":"8121b8100308","off":99771,"len":20466,"full":7869,"bin":"full","stored":7869},{"id":"b25c9c973699","off":120237,"len":22253,"full":8700,"bin":"full","stored":8700},{"id":"e06184f05d4a","off":142490,"len":19514,"full":6888,"bin":"full","stored":6888},{"id":"b8667f1c9001","off":162004,"len":12542,"full":5093,"bin":"full","stored":5093}],"how":"new"},{"path":"lagrange-multipliers.md","len":8160,"written":true,"segs":[[0,8160,20000000]],"pieces":[{"id":"36bfd59c4c5e","off":0,"len":8160,"full":3275,"bin":"full","stored":3275}],"how":"new"},{"path":"kl-divergence.md","len":7193,"written":true,"segs":[[0,7193,30000000]],"pieces":[{"id":"da0587bb5035","off":0,"len":7193,"full":2959,"bin":"full","stored":2959}],"how":"new"}],"totals":{"written":189899,"stored":72058,"reuse":0,"compress":117841,"delta":0,"newNames":12}},{"key":"v2","title":"Chapter revised","files":[{"path":"p-vs-np.md","len":174933,"written":true,"segs":[[0,45071,10000000],[45071,45823,40000000],[45823,46067,10045767],[46067,46385,50000000],[46385,54675,10046268],[54675,55203,60000000],[55203,56165,10054916],[56165,56409,70000000],[56409,57351,10056083],[57351,57458,80000000],[57458,57819,10057128],[57819,57979,90000000],[57979,58572,10057652],[58572,59159,100000000],[59159,59232,10058757],[59232,60235,110000000],[60235,174933,10059848]],"pieces":[{"id":"d93640c78e07","off":0,"len":16698,"full":5901,"bin":"reuse","stored":0},{"id":"541e7da7c165","off":16698,"len":12552,"full":4488,"bin":"reuse","stored":0},{"id":"9a3c82d57103","off":29250,"len":19128,"full":7254,"base":"c8412ed114ab","baseLen":19011,"prefix":159,"bin":"delta","stored":159},{"id":"cb1a9ed8bba0","off":48378,"len":17525,"full":7164,"base":"84cd1318af52","baseLen":17255,"prefix":347,"bin":"delta","stored":347},{"id":"cd8477e8347e","off":65903,"len":17842,"full":6487,"bin":"reuse","stored":0},{"id":"a671e33eb51b","off":83745,"len":16413,"full":6111,"bin":"reuse","stored":0},{"id":"8121b8100308","off":100158,"len":20466,"full":7869,"bin":"reuse","stored":0},{"id":"b25c9c973699","off":120624,"len":22253,"full":8700,"bin":"reuse","stored":0},{"id":"e06184f05d4a","off":142877,"len":19514,"full":6888,"bin":"reuse","stored":0},{"id":"b8667f1c9001","off":162391,"len":12542,"full":5093,"bin":"reuse","stored":0}],"how":"edit","changed":[[45071,45823],[46067,46385],[54675,55203],[56165,56409],[57351,57458],[57819,57979],[58572,59159],[59232,60235]],"oldLen":174546},{"path":"lagrange-multipliers.md","len":8160,"written":false,"segs":[[0,8160,20000000]],"pieces":[{"id":"36bfd59c4c5e","off":0,"len":8160,"bin":"kept"}]},{"path":"kl-divergence.md","len":7193,"written":false,"segs":[[0,7193,30000000]],"pieces":[{"id":"da0587bb5035","off":0,"len":7193,"bin":"kept"}]}],"totals":{"written":174933,"stored":506,"reuse":138280,"compress":22235,"delta":13912,"newNames":2}},{"key":"v3","title":"Paragraph added","files":[{"path":"p-vs-np.md","len":175635,"written":true,"segs":[[0,9844,10000000],[9844,10546,120000000],[10546,45773,10009844],[45773,46525,40000000],[46525,46769,10045767],[46769,47087,50000000],[47087,55377,10046268],[55377,55905,60000000],[55905,56867,10054916],[56867,57111,70000000],[57111,58053,10056083],[58053,58160,80000000],[58160,58521,10057128],[58521,58681,90000000],[58681,59274,10057652],[59274,59861,100000000],[59861,59934,10058757],[59934,60937,110000000],[60937,175635,10059848]],"pieces":[{"id":"05ec13052e56","off":0,"len":17400,"full":6163,"base":"d93640c78e07","baseLen":16698,"prefix":390,"bin":"delta","stored":390},{"id":"541e7da7c165","off":17400,"len":12552,"full":4488,"bin":"reuse","stored":0},{"id":"9a3c82d57103","off":29952,"len":19128,"full":7254,"bin":"reuse","stored":0},{"id":"cb1a9ed8bba0","off":49080,"len":17525,"full":7164,"bin":"reuse","stored":0},{"id":"cd8477e8347e","off":66605,"len":17842,"full":6487,"bin":"reuse","stored":0},{"id":"a671e33eb51b","off":84447,"len":16413,"full":6111,"bin":"reuse","stored":0},{"id":"8121b8100308","off":100860,"len":20466,"full":7869,"bin":"reuse","stored":0},{"id":"b25c9c973699","off":121326,"len":22253,"full":8700,"bin":"reuse","stored":0},{"id":"e06184f05d4a","off":143579,"len":19514,"full":6888,"bin":"reuse","stored":0},{"id":"b8667f1c9001","off":163093,"len":12542,"full":5093,"bin":"reuse","stored":0}],"how":"insert","changed":[[9844,10546]],"oldLen":174933},{"path":"lagrange-multipliers.md","len":8160,"written":false,"segs":[[0,8160,20000000]],"pieces":[{"id":"36bfd59c4c5e","off":0,"len":8160,"bin":"kept"}]},{"path":"kl-divergence.md","len":7193,"written":false,"segs":[[0,7193,30000000]],"pieces":[{"id":"da0587bb5035","off":0,"len":7193,"bin":"kept"}]}],"totals":{"written":175635,"stored":390,"reuse":158235,"compress":11237,"delta":5773,"newNames":1},"fixed":{"size":16384,"count":11,"new":11,"cdcCount":10,"cdcNew":1}},{"key":"v4","title":"Saved via temp file + rename","files":[{"path":"p-vs-np.md","len":175635,"written":false,"segs":[[0,9844,10000000],[9844,10546,120000000],[10546,45773,10009844],[45773,46525,40000000],[46525,46769,10045767],[46769,47087,50000000],[47087,55377,10046268],[55377,55905,60000000],[55905,56867,10054916],[56867,57111,70000000],[57111,58053,10056083],[58053,58160,80000000],[58160,58521,10057128],[58521,58681,90000000],[58681,59274,10057652],[59274,59861,100000000],[59861,59934,10058757],[59934,60937,110000000],[60937,175635,10059848]],"pieces":[{"id":"05ec13052e56","off":0,"len":17400,"bin":"kept"},{"id":"541e7da7c165","off":17400,"len":12552,"bin":"kept"},{"id":"9a3c82d57103","off":29952,"len":19128,"bin":"kept"},{"id":"cb1a9ed8bba0","off":49080,"len":17525,"bin":"kept"},{"id":"cd8477e8347e","off":66605,"len":17842,"bin":"kept"},{"id":"a671e33eb51b","off":84447,"len":16413,"bin":"kept"},{"id":"8121b8100308","off":100860,"len":20466,"bin":"kept"},{"id":"b25c9c973699","off":121326,"len":22253,"bin":"kept"},{"id":"e06184f05d4a","off":143579,"len":19514,"bin":"kept"},{"id":"b8667f1c9001","off":163093,"len":12542,"bin":"kept"}]},{"path":"lagrange-multipliers.md","len":8221,"written":true,"segs":[[0,6271,20000000],[6271,6573,130000000],[6573,8221,20006512]],"pieces":[{"id":"db78f7d437a0","off":0,"len":8221,"full":3300,"base":"36bfd59c4c5e","baseLen":8160,"prefix":106,"bin":"delta","stored":106}],"how":"rename","changed":[[6271,6573]],"oldLen":8160},{"path":"kl-divergence.md","len":7193,"written":false,"segs":[[0,7193,30000000]],"pieces":[{"id":"da0587bb5035","off":0,"len":7193,"bin":"kept"}]}],"totals":{"written":8221,"stored":106,"reuse":0,"compress":4921,"delta":3194,"newNames":1}},{"key":"v5","title":"Backup copy","files":[{"path":"p-vs-np.md","len":175635,"written":false,"segs":[[0,9844,10000000],[9844,10546,120000000],[10546,45773,10009844],[45773,46525,40000000],[46525,46769,10045767],[46769,47087,50000000],[47087,55377,10046268],[55377,55905,60000000],[55905,56867,10054916],[56867,57111,70000000],[57111,58053,10056083],[58053,58160,80000000],[58160,58521,10057128],[58521,58681,90000000],[58681,59274,10057652],[59274,59861,100000000],[59861,59934,10058757],[59934,60937,110000000],[60937,175635,10059848]],"pieces":[{"id":"05ec13052e56","off":0,"len":17400,"bin":"kept"},{"id":"541e7da7c165","off":17400,"len":12552,"bin":"kept"},{"id":"9a3c82d57103","off":29952,"len":19128,"bin":"kept"},{"id":"cb1a9ed8bba0","off":49080,"len":17525,"bin":"kept"},{"id":"cd8477e8347e","off":66605,"len":17842,"bin":"kept"},{"id":"a671e33eb51b","off":84447,"len":16413,"bin":"kept"},{"id":"8121b8100308","off":100860,"len":20466,"bin":"kept"},{"id":"b25c9c973699","off":121326,"len":22253,"bin":"kept"},{"id":"e06184f05d4a","off":143579,"len":19514,"bin":"kept"},{"id":"b8667f1c9001","off":163093,"len":12542,"bin":"kept"}]},{"path":"lagrange-multipliers.md","len":8221,"written":false,"segs":[[0,6271,20000000],[6271,6573,130000000],[6573,8221,20006512]],"pieces":[{"id":"db78f7d437a0","off":0,"len":8221,"bin":"kept"}]},{"path":"kl-divergence.md","len":7193,"written":false,"segs":[[0,7193,30000000]],"pieces":[{"id":"da0587bb5035","off":0,"len":7193,"bin":"kept"}]},{"path":"backup/p-vs-np.md","len":175635,"written":true,"segs":[[0,9844,10000000],[9844,10546,120000000],[10546,45773,10009844],[45773,46525,40000000],[46525,46769,10045767],[46769,47087,50000000],[47087,55377,10046268],[55377,55905,60000000],[55905,56867,10054916],[56867,57111,70000000],[57111,58053,10056083],[58053,58160,80000000],[58160,58521,10057128],[58521,58681,90000000],[58681,59274,10057652],[59274,59861,100000000],[59861,59934,10058757],[59934,60937,110000000],[60937,175635,10059848]],"pieces":[{"id":"05ec13052e56","off":0,"len":17400,"full":6163,"bin":"reuse","stored":0},{"id":"541e7da7c165","off":17400,"len":12552,"full":4488,"bin":"reuse","stored":0},{"id":"9a3c82d57103","off":29952,"len":19128,"full":7254,"bin":"reuse","stored":0},{"id":"cb1a9ed8bba0","off":49080,"len":17525,"full":7164,"bin":"reuse","stored":0},{"id":"cd8477e8347e","off":66605,"len":17842,"full":6487,"bin":"reuse","stored":0},{"id":"a671e33eb51b","off":84447,"len":16413,"full":6111,"bin":"reuse","stored":0},{"id":"8121b8100308","off":100860,"len":20466,"full":7869,"bin":"reuse","stored":0},{"id":"b25c9c973699","off":121326,"len":22253,"full":8700,"bin":"reuse","stored":0},{"id":"e06184f05d4a","off":143579,"len":19514,"full":6888,"bin":"reuse","stored":0},{"id":"b8667f1c9001","off":163093,"len":12542,"full":5093,"bin":"reuse","stored":0}],"how":"copy","from":"p-vs-np.md"}],"totals":{"written":175635,"stored":0,"reuse":175635,"compress":0,"delta":0,"newNames":0}},{"key":"v6","title":"Brand-new file","files":[{"path":"p-vs-np.md","len":175635,"written":false,"segs":[[0,9844,10000000],[9844,10546,120000000],[10546,45773,10009844],[45773,46525,40000000],[46525,46769,10045767],[46769,47087,50000000],[47087,55377,10046268],[55377,55905,60000000],[55905,56867,10054916],[56867,57111,70000000],[57111,58053,10056083],[58053,58160,80000000],[58160,58521,10057128],[58521,58681,90000000],[58681,59274,10057652],[59274,59861,100000000],[59861,59934,10058757],[59934,60937,110000000],[60937,175635,10059848]],"pieces":[{"id":"05ec13052e56","off":0,"len":17400,"bin":"kept"},{"id":"541e7da7c165","off":17400,"len":12552,"bin":"kept"},{"id":"9a3c82d57103","off":29952,"len":19128,"bin":"kept"},{"id":"cb1a9ed8bba0","off":49080,"len":17525,"bin":"kept"},{"id":"cd8477e8347e","off":66605,"len":17842,"bin":"kept"},{"id":"a671e33eb51b","off":84447,"len":16413,"bin":"kept"},{"id":"8121b8100308","off":100860,"len":20466,"bin":"kept"},{"id":"b25c9c973699","off":121326,"len":22253,"bin":"kept"},{"id":"e06184f05d4a","off":143579,"len":19514,"bin":"kept"},{"id":"b8667f1c9001","off":163093,"len":12542,"bin":"kept"}]},{"path":"lagrange-multipliers.md","len":8221,"written":false,"segs":[[0,6271,20000000],[6271,6573,130000000],[6573,8221,20006512]],"pieces":[{"id":"db78f7d437a0","off":0,"len":8221,"bin":"kept"}]},{"path":"kl-divergence.md","len":7193,"written":false,"segs":[[0,7193,30000000]],"pieces":[{"id":"da0587bb5035","off":0,"len":7193,"bin":"kept"}]},{"path":"backup/p-vs-np.md","len":175635,"written":false,"segs":[[0,9844,10000000],[9844,10546,120000000],[10546,45773,10009844],[45773,46525,40000000],[46525,46769,10045767],[46769,47087,50000000],[47087,55377,10046268],[55377,55905,60000000],[55905,56867,10054916],[56867,57111,70000000],[57111,58053,10056083],[58053,58160,80000000],[58160,58521,10057128],[58521,58681,90000000],[58681,59274,10057652],[59274,59861,100000000],[59861,59934,10058757],[59934,60937,110000000],[60937,175635,10059848]],"pieces":[{"id":"05ec13052e56","off":0,"len":17400,"bin":"kept"},{"id":"541e7da7c165","off":17400,"len":12552,"bin":"kept"},{"id":"9a3c82d57103","off":29952,"len":19128,"bin":"kept"},{"id":"cb1a9ed8bba0","off":49080,"len":17525,"bin":"kept"},{"id":"cd8477e8347e","off":66605,"len":17842,"bin":"kept"},{"id":"a671e33eb51b","off":84447,"len":16413,"bin":"kept"},{"id":"8121b8100308","off":100860,"len":20466,"bin":"kept"},{"id":"b25c9c973699","off":121326,"len":22253,"bin":"kept"},{"id":"e06184f05d4a","off":143579,"len":19514,"bin":"kept"},{"id":"b8667f1c9001","off":163093,"len":12542,"bin":"kept"}]},{"path":"deep-learning.md","len":181116,"written":true,"segs":[[0,181116,140000000]],"pieces":[{"id":"3be024a18134","off":0,"len":16404,"full":6042,"bin":"full","stored":6042},{"id":"8ae67cdd337b","off":16404,"len":17937,"full":6737,"bin":"full","stored":6737},{"id":"730a0e373e05","off":34341,"len":20838,"full":7762,"bin":"full","stored":7762},{"id":"2bb39329395b","off":55179,"len":21557,"full":8118,"bin":"full","stored":8118},{"id":"2490d347d387","off":76736,"len":26720,"full":7824,"bin":"full","stored":7824},{"id":"641a5840d181","off":103456,"len":27376,"full":8435,"bin":"full","stored":8435},{"id":"afa8af87fa1c","off":130832,"len":16701,"full":7007,"bin":"full","stored":7007},{"id":"faa04bdda0e4","off":147533,"len":16413,"full":6936,"bin":"full","stored":6936},{"id":"4fe05d6b0f23","off":163946,"len":17170,"full":7053,"bin":"full","stored":7053}],"how":"new"}],"totals":{"written":181116,"stored":65914,"reuse":0,"compress":115202,"delta":0,"newNames":9},"wholeStored":55170}],"records":[{"id":"d93640c78e07","len":16698,"full":5901,"stored":5901,"form":"full","save":0},{"id":"541e7da7c165","len":12552,"full":4488,"stored":4488,"form":"full","save":0},{"id":"c8412ed114ab","len":19011,"full":7221,"stored":7221,"form":"full","save":0},{"id":"84cd1318af52","len":17255,"full":7066,"stored":7066,"form":"full","save":0},{"id":"cd8477e8347e","len":17842,"full":6487,"stored":6487,"form":"full","save":0},{"id":"a671e33eb51b","len":16413,"full":6111,"stored":6111,"form":"full","save":0},{"id":"8121b8100308","len":20466,"full":7869,"stored":7869,"form":"full","save":0},{"id":"b25c9c973699","len":22253,"full":8700,"stored":8700,"form":"full","save":0},{"id":"e06184f05d4a","len":19514,"full":6888,"stored":6888,"form":"full","save":0},{"id":"b8667f1c9001","len":12542,"full":5093,"stored":5093,"form":"full","save":0},{"id":"36bfd59c4c5e","len":8160,"full":3275,"stored":3275,"form":"full","save":0},{"id":"da0587bb5035","len":7193,"full":2959,"stored":2959,"form":"full","save":0},{"id":"9a3c82d57103","len":19128,"full":7254,"stored":159,"form":"delta","save":1,"base":"c8412ed114ab"},{"id":"cb1a9ed8bba0","len":17525,"full":7164,"stored":347,"form":"delta","save":1,"base":"84cd1318af52"},{"id":"05ec13052e56","len":17400,"full":6163,"stored":390,"form":"delta","save":2,"base":"d93640c78e07"},{"id":"db78f7d437a0","len":8221,"full":3300,"stored":106,"form":"delta","save":3,"base":"36bfd59c4c5e"},{"id":"3be024a18134","len":16404,"full":6042,"stored":6042,"form":"full","save":5},{"id":"8ae67cdd337b","len":17937,"full":6737,"stored":6737,"form":"full","save":5},{"id":"730a0e373e05","len":20838,"full":7762,"stored":7762,"form":"full","save":5},{"id":"2bb39329395b","len":21557,"full":8118,"stored":8118,"form":"full","save":5},{"id":"2490d347d387","len":26720,"full":7824,"stored":7824,"form":"full","save":5},{"id":"641a5840d181","len":27376,"full":8435,"stored":8435,"form":"full","save":5},{"id":"afa8af87fa1c","len":16701,"full":7007,"stored":7007,"form":"full","save":5},{"id":"faa04bdda0e4","len":16413,"full":6936,"stored":6936,"form":"full","save":5},{"id":"4fe05d6b0f23","len":17170,"full":7053,"stored":7053,"form":"full","save":5}],"totals":{"written":905439,"stored":138974,"reuse":472150,"compress":271436,"delta":22879}};
// DATA:end

const KiB = 1024;
const C = {
  surface: '#fdfdf9', sheet: '#fffefb', ink: '#26392f', muted: '#5d6b60', rule: '#d3d9c6', faint: '#e7ebdf',
  green: '#2d6a4f', red: '#b2573f', blue: '#3275b4', orange: '#c4872f',
  belt: '#43534a', hood: '#f6f7f1', glow: '#e9ede0', edit: '#ece8da',
};
const SANS = '"DM Sans", system-ui, sans-serif', SERIF = 'Fraunces, Georgia, serif', MONO = 'ui-monospace, "SF Mono", Menlo, monospace';
const E = {
  io: u => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2),
  out: u => 1 - Math.pow(1 - u, 3),
  lin: u => u,
};
const nf = new Intl.NumberFormat('en-US');
const nB = b => `${nf.format(Math.round(b))} B`;
const kB = b => (b < 1024 ? nB(b) : `${(b / 1024).toFixed(1)} KiB`);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ramp = (t, a, d) => clamp((t - a) / d);

// --- keyframe tracks ---------------------------------------------------------

class Track {
  constructor(t, p) { this.k = [{ t, p: { ...p }, e: null }]; }
  get end() { return this.k[this.k.length - 1].t; }
  get last() { return this.k[this.k.length - 1].p; }
  to(t, p = {}, e = E.io) {
    const L = this.k[this.k.length - 1];
    this.k.push({ t: Math.max(t, L.t), p: { ...L.p, ...p }, e });
    return this;
  }
  wait(t) { return this.to(t, {}, E.lin); }
  set(t, p) { this.wait(t); this.k.push({ t: this.end, p: { ...this.last, ...p }, e: null }); return this; }
  at(t) {
    const k = this.k;
    if (t < k[0].t) return null;
    if (t >= k[k.length - 1].t) return k[k.length - 1].p;
    let lo = 0, hi = k.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (k[m].t <= t) lo = m; else hi = m; }
    const a = k[lo], b = k[hi], d = b.t - a.t;
    if (d <= 0 || !b.e) return a.p;
    const u = b.e((t - a.t) / d), o = {};
    for (const key in b.p) {
      const x = a.p[key], y = b.p[key];
      o[key] = typeof y === 'number' && typeof x === 'number' ? x + (y - x) * u : (u < 1 ? x : y);
    }
    return o;
  }
}

// --- fingerprint colours: the same bytes always look the same ------------------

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

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2)));
}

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

// pale and hatched in a mechanism's colour: bytes that mechanism saved (solid means stored)
function saved(ctx, x, y, w, h, color) {
  if (w <= 0) return;
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.globalAlpha *= 0.2; ctx.fillStyle = color; ctx.fillRect(x, y, w, h);
  ctx.globalAlpha *= 3.6; ctx.strokeStyle = color; ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let d = -h; d < w + h; d += 6) { ctx.moveTo(x + d, y + h); ctx.lineTo(x + d + h, y); }
  ctx.stroke();
  ctx.restore();
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, Math.max(0, w - 1), h - 1); ctx.restore();
}

// Text-like marks keyed by where the bytes came from, so they ride with content.
const WORD = 900;
function h32(n) {
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b); n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return (n ^ (n >>> 16)) >>> 0;
}
function texture(ctx, x, y, w, h, off, len, segs, alpha) {
  if (alpha <= 0 || w < 2) return;
  const ppb = w / len, rows = h >= 24 ? 3 : 2, rowH = h / (rows + 1);
  ctx.save();
  ctx.fillStyle = `rgba(38,57,47,${0.34 * alpha})`;
  for (const [o0, o1, k0] of segs) {
    const a = Math.max(o0, off), b = Math.min(o1, off + len);
    if (a >= b) continue;
    const kA = k0 + (a - o0), kB2 = k0 + (b - o0);
    for (let kk = Math.ceil(kA / WORD) * WORD; kk < kB2; kk += WORD) {
      const hv = h32(kk / WORD | 0);
      if (hv % 9 === 0) continue;
      const o = o0 + (kk - k0);
      const row = hv % rows, frac = 0.4 + ((hv >>> 5) % 55) / 100;
      const x0 = x + (o - off) * ppb;
      const x1 = x + (Math.min(o + WORD * frac, off + len) - off) * ppb;
      if (x1 - x0 > 0.3) ctx.fillRect(x0, y + rowH * (row + 1) - 0.8, x1 - x0, 1.6);
    }
  }
  ctx.restore();
}

// p: {x, y, w, h, c (colour 0..1), sep, tex, mk}; info: {id, off, len, segs, isNew, delta}
function drawPiece(ctx, p, info) {
  const { x, y, w, h } = p;
  if (w <= 0) return;
  const A = ctx.globalAlpha;
  const r = Math.min(3, w / 3);
  if (p.c < 1) {
    rr(ctx, x, y, w, h, r);
    ctx.fillStyle = C.sheet; ctx.fill();
    texture(ctx, x, y, w, h, info.off, info.len, info.segs, p.tex);
  }
  if (p.c > 0) {
    const s = fp(info.id);
    const cw = w * p.c;
    ctx.save();
    if (p.c < 1) { ctx.beginPath(); ctx.rect(x, y - 1, cw, h + 2); ctx.clip(); }
    rr(ctx, x, y, w, h, r);
    ctx.fillStyle = s.fill; ctx.fill();
    pattern(ctx, s, x, y, w, h, variantOf(info.id));
    ctx.restore();
  }
  if (info.form && p.rec > 0) {
    ctx.globalAlpha = A * p.rec;
    rr(ctx, x + 0.9, y + 0.9, Math.max(0.5, w - 1.8), Math.max(0.5, h - 1.8), r);
    ctx.strokeStyle = info.form === 'delta' ? C.blue : C.orange;
    ctx.lineWidth = 1.8; ctx.stroke();
    ctx.globalAlpha = A;
  } else if (p.sep > 0) {
    ctx.globalAlpha = A * p.sep;
    rr(ctx, x + 0.5, y + 0.5, Math.max(0.5, w - 1), h - 1, r);
    ctx.strokeStyle = p.c > 0.5 ? fp(info.id).dark : C.muted;
    ctx.lineWidth = 1; ctx.stroke();
    ctx.globalAlpha = A;
  }
  if (p.mk > 0) {
    ctx.globalAlpha = A * p.mk;
    if (info.isNew) { ctx.fillStyle = C.ink; ctx.fillRect(x, y + h + 1.5, Math.max(2, w), 2.5); }
    if (info.delta && w >= 9) {
      ctx.fillStyle = C.blue; ctx.font = `700 ${Math.max(13, Math.min(15, h))}px ${SANS}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('Δ', x + w / 2, y + h / 2 + 0.5);
      ctx.textBaseline = 'alphabetic';
    }
    ctx.globalAlpha = A;
  }
}

function text(ctx, s, x, y, font, color, align = 'left') {
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.fillText(s, x, y);
}
function tw(ctx, s, font) { ctx.font = font; return ctx.measureText(s).width; }
// Words wrapped to lines no wider than w.
function wrap(ctx, s, font, w) {
  const out = [];
  let line = '';
  for (const word of s.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && tw(ctx, next, font) > w) { out.push(line); line = word; } else line = next;
  }
  if (line) out.push(line);
  return out;
}

// --- layouts -------------------------------------------------------------------
// Logical sizes; the canvas is scaled to its box. Wide is drawn at 720-840 CSS px
// (text >= 14 logical px, so >= 12 CSS px); tall at about 340-360 CSS px
// (text >= 13 logical px).

function wideLayout() {
  const F = {
    title: `600 22px ${SERIF}`, big: `600 31px ${SERIF}`, close: `600 19px ${SERIF}`, label: `700 15px ${SANS}`, text: `500 15px ${SANS}`,
    small: `500 14px ${SANS}`, bold: `700 14px ${SANS}`, mono: `600 14px ${MONO}`, pill: `700 14px ${SANS}`,
  };
  const L = {
    name: 'wide', W: 840, H: 600, F, titleY: 34, minW: 8, pieceH: 24, beltS: 1.5 / KiB,
    bench: { lx: 16, ly: 82, sub: 'cuts by content', subY: 100, x0: 124, x1: 824, y: 76, h: 26, gap: 5, fileGap: 16, labelY: 62, noteY: [136, 155], fixY: 106, fixH: 10, ext: 7 },
    laneY: 124,
    belt: { x0: 20, x1: 736, y: 300 }, pieceY: 274,
    st: { entry: 40, namer: 128, index: 290, base: 463, enc: 635 },
    hoods: {
      namer: { x: 70, y: 164, w: 116, h: 98, label: 'Namer' }, index: { x: 200, y: 164, w: 180, h: 98, label: 'Index' },
      base: { x: 394, y: 164, w: 138, h: 98, label: 'Base finder' }, enc: { x: 546, y: 164, w: 178, h: 98, label: 'Encoder' },
    },
    jobs: { namer: 'hash of bytes', index: '', base: '', enc: 'alone or changes' },
    namerText: [128, 238], namerSwatch: true,
    indexStatus: [370, 184], cells: { x: 210, y: 194, cw: 11, p: 12.8, cols: 13, rowP: 14 }, pendNote: [210, 252, 'dashed: until published'],
    baseStatus: [404, 252], baseWords: { piece: 'the old piece', file: 'replaced file', none: 'nothing similar' },
    ghostBase: w => ({ x: 463 - w / 2, y: 206, w, h: 22 }), ghostEnc: w => ({ x: 635 - w / 2, y: 206, w, h: 22 }),
    enc: { lx: 600, x: 606, y: [318, 348], h: 22, kept: true },
    tray: { x: 200, y: 316, w: 180, h: 36, label: [200, 372, 'already stored · costs 0 B'] },
    trayRect: k => ({ x: 207 + k * 17, y: 325, w: 12, h: 18 }),
    pack: { x: 748, y: 164, w: 76, h: 228, sx: 754, sw: 64, bottom: 386, space: 150 },
    rows: { hx: 16, hy: 420, x0: 50, x1: 610, y0: 448, pitch: 22, h: 15, gap: 6, lx: 16, colY: 440 },
    meter: { x0: 640, x1: 824, y: 440, gap: 46 },
    sum: {
      lx: 16, x0: 244, x1: 824, colY: 66, y0: 76, pitch: 38, h: 22, gap: 6, legendY: [312],
      barY: 330, barH: 26, stripY: 392, stripH: 28, keyY: 450, keyX: [16, 222, 428, 634], closeY: [520, 544], hintY: 578,
    },
  };
  L.beltRect = (st, w, h) => ({ x: L.st[st] - w / 2, y: L.pieceY, w, h });
  L.drop = (r, bw, bh) => [{ ...r, y: L.laneY }, { x: L.st.entry - bw / 2, y: L.laneY, w: bw, h: bh }, L.beltRect('entry', bw, bh)];
  L.cell = k => ({ x: L.cells.x + (k % L.cells.cols) * L.cells.p, y: L.cells.y + Math.floor(k / L.cells.cols) * L.cells.rowP, w: L.cells.cw, h: L.cells.cw });
  L.packSlot = (cum, s, Sp) => { const hh = Math.max(2.5, s * Sp); return { r: { x: L.pack.sx, y: L.pack.bottom - cum - hh, w: L.pack.sw, h: hh }, size: hh + 1 }; };
  return L;
}

function tallLayout() {
  const F = {
    title: `600 17px ${SERIF}`, big: `600 23px ${SERIF}`, close: `600 15px ${SERIF}`, label: `700 13px ${SANS}`, text: `500 14px ${SANS}`,
    small: `500 13px ${SANS}`, bold: `700 13px ${SANS}`, mono: `600 13px ${MONO}`, pill: `700 13px ${SANS}`,
  };
  const L = {
    name: 'tall', W: 360, H: 580, F, titleY: 26, minW: 6, pieceH: 16, beltS: 1.25 / KiB,
    bench: { lx: 4, ly: 45, x0: 4, x1: 356, y: 60, h: 20, gap: 3, fileGap: 8, labelX: 66, labelY: 45, noteY: [111, 127], fixY: 84, fixH: 8, ext: 4 },
    laneY: 102,
    belt: { x0: 0, x1: 360, y: 140 }, pieceY: 122,
    st: { entry: 21, namer: 41, index: 129, base: 224, enc: 314 },
    hoods: {
      namer: { x: 4, y: 146, w: 74, h: 68, label: 'Namer' }, index: { x: 82, y: 146, w: 94, h: 68, label: 'Index' },
      base: { x: 180, y: 146, w: 88, h: 68, label: 'Base finder' }, enc: { x: 272, y: 146, w: 84, h: 68, label: 'Encoder' },
    },
    jobs: {},
    namerText: [41, 204], namerSwatch: false,
    indexStatus: [170, 162], cells: { x: 89, y: 171, cw: 8, p: 9.6, cols: 9, rowP: 10 }, pendNote: null,
    baseStatus: [186, 206], baseWords: { piece: 'old piece', file: 'old file', none: 'nothing' },
    ghostBase: w => ({ x: 224 - w / 2, y: 180, w, h: 14 }), ghostEnc: w => ({ x: 314 - w / 2, y: 180, w, h: 14 }),
    enc: { lx: 250, x: 256, y: [224, 246], h: 14, kept: false },
    tray: { x: 82, y: 222, w: 94, h: 30, label: [82, 268, 'known · 0 B'] },
    trayRect: k => ({ x: 87 + k * 9, y: 229, w: 7, h: 16 }),
    pack: { x: 4, y: 292, w: 352, h: 20, space: 300 },
    rows: { hx: 4, hy: 340, x0: 30, x1: 356, y0: 352, pitch: 28, h: 15, gap: 4, lx: 4 },
    sum: {
      x0: 4, x1: 356, y0: 64, pitch: 34, h: 14, gap: 4, colY: 268, legendY: [290, 308],
      barY: 334, barH: 20, stripY: 378, stripH: 22, keyY: 444, keyX: [4, 184], closeY: [517, 534, 551], hintY: 573,
    },
  };
  L.beltRect = (st, w, h) => ({ x: L.st[st] - w / 2, y: L.pieceY, w, h });
  L.drop = (r, bw, bh) => [{ ...r, y: L.laneY }, { x: L.st.entry - bw / 2, y: L.laneY, w: bw, h: bh }, L.beltRect('entry', bw, bh)];
  L.cell = k => ({ x: L.cells.x + (k % L.cells.cols) * L.cells.p, y: L.cells.y + Math.floor(k / L.cells.cols) * L.cells.rowP, w: L.cells.cw, h: L.cells.cw });
  L.packSlot = (cum, s, Sp) => { const ww = Math.max(2.5, s * Sp); return { r: { x: L.pack.x + 2 + cum, y: L.pack.y + 3, w: ww, h: L.pack.h - 6 }, size: ww + 1 }; };
  return L;
}

// --- the story -----------------------------------------------------------------

const OPENING = 'One project, six saves: what does each save cost?';
const CLOSING = 'Compression shrinks what is new; names catch copies, pieces catch unchanged text, changes catch edits.';

// What the subtitle says at each beat of each save. Numbers are filled in from DATA.
function beatsFor(v, vi, D) {
  const t = v.totals, w = v.files.filter(f => f.written);
  const ps = w.flatMap(f => f.pieces), known = ps.filter(p => p.bin === 'reuse').length;
  const f0 = w[0];
  const big = w.find(f => f.len >= D.cutoff);
  const insLen = f0.how === 'insert' ? f0.changed[0][1] - f0.changed[0][0] : 0;
  const B = {
    v1: {
      intro: 'First save: three new files. The Chunker cuts the big one where its content says; small files stay whole.',
      namer: 'The Namer names each piece by a hash of its bytes. The Index has never seen these names.',
      enc: 'Nothing similar is stored yet, so the Encoder just compresses each piece; the Packs append it.',
      later: ['New names wait in this save\'s batch (dashed) and reach the Index only when the save is published.'],
    },
    v2: {
      intro: 'Chapter revised: nine lines reworded in p-vs-np.md. Same text, same cuts, except around the edits.',
      known: `${known} of ${ps.length} names are already known: those pieces cost 0 B.`,
      fresh: 'A new name: this piece holds reworded lines.',
      base: 'The Base finder offers the old piece from the same place in the file.',
    },
    v3: {
      intro: `Paragraph added: a ${nB(insLen)} figure paragraph near the top of p-vs-np.md. Everything after it shifts right.`,
      fixed: 'Fixed 16 KiB cuts (red) stay put, so all 11 blocks change; content-defined cuts (dashed) ride along.',
      fresh: `${known} of ${ps.length} names are known; only the first piece grew.`,
      base: 'Its base: the old first piece, from the same place.',
    },
    v4: {
      intro: 'Saved via temp file + rename: the editor writes a temp file, then renames it over lagrange-multipliers.md.',
      fresh: 'Under 128 KiB, so the file is one whole piece, and its name is new: a few lines changed.',
      base: 'The rename was recorded, so the Base finder offers the file it replaced.',
    },
    v5: {
      intro: 'Backup copy: p-vs-np.md copied to backup/. Same bytes give the same cuts and the same names.',
      known: `Every name is known: the ${kB(t.written)} copy costs 0 B.`,
      laterKnown: 'Names catch copies: whatever the copy is called, its pieces are already stored.',
    },
    v6: {
      intro: `Brand-new file: deep-learning.md, ${kB(t.written)} of text the store has never seen.`,
      fresh: 'No name is known, and there is no old piece to compare with.',
      enc: `Only compression helps: ${kB(t.written)} becomes ${kB(t.stored)}.`,
      later: v.wholeStored ? [`In pieces it compresses a little worse than as one whole file (${kB(v.wholeStored)}): the price of finding repeats.`] : [],
    },
  };
  return B[v.key] || {};
}

function build(D, L) {
  const actors = [], subs = [], chapters = [], titles = [], wEv = [], sEv = [];
  const cells = new Map();
  const busy = { bench: [], namer: [], index: [], base: [], enc: [] };
  const rowShow = [], colShow = {}, rowActors = [], records = [], pubs = [];
  const add = (z, tr, draw, tag = {}) => { const a = { z, tr, draw, n: actors.length, ...tag }; actors.push(a); return a; };
  const say = (t, s) => { if (s) subs.push({ t, s }); };
  const tot = D.totals, B = L.bench, F = L.F;
  const packSp = L.pack.space / tot.stored;
  let packCum = 0, cellN = 0, firstLand = null;

  // columns of the version rows: big files first, in order of appearance
  const allPaths = [];
  for (const v of D.versions) for (const f of v.files) if (!allPaths.includes(f.path)) allPaths.push(f.path);
  const lenOf = p => Math.max(...D.versions.flatMap(v => v.files.filter(f => f.path === p).map(f => f.len)));
  const cols = [...allPaths.filter(p => lenOf(p) >= D.cutoff), ...allPaths.filter(p => lenOf(p) < D.cutoff)];
  const colLen = cols.map(lenOf);
  const colGeo = g => {
    const S = (g.x1 - g.x0 - g.gap * (cols.length - 1)) / colLen.reduce((a, b) => a + b, 0);
    let x = g.x0; const xs = colLen.map(n => { const a = x; x += n * S + g.gap; return a; });
    return { S, xs };
  };
  const runCols = colGeo(L.rows), sumCols = colGeo(L.sum);

  // one bench scale for every save, so sizes compare
  const benchS = Math.min(...D.versions.map(v => {
    const wf = v.files.filter(f => f.written);
    const gaps = wf.reduce((a, f) => a + (f.len >= D.cutoff ? (f.pieces.length - 1) * B.gap : 0), 0) + (wf.length - 1) * B.fileGap;
    return (B.x1 - B.x0 - gaps) / wf.reduce((a, f) => a + f.len, 0);
  }));

  titles.push({ t: 0, pill: '', text: '' });
  say(0, 'One notes project, saved six times. Press Play and watch what each save really costs.');
  let t = 0.7;

  D.versions.forEach((v, vi) => {
    const T = t, beats = beatsFor(v, vi, D);
    chapters.push({ t: vi === 0 ? 0.65 : T, key: String(vi + 1), label: v.title });
    titles.push({ t: T, pill: L.name === 'wide' ? `Save ${vi + 1}` : String(vi + 1), text: v.title });
    say(T, beats.intro);
    const wf = v.files.filter(f => f.written);
    const ins = wf.find(f => f.how === 'insert');
    const insAt = ins ? ins.changed[0][0] : 0, insLen = ins ? ins.changed[0][1] - ins.changed[0][0] : 0;
    let bx = B.x0;
    const fr = wf.map(f => {
      const chunked = f.len >= D.cutoff;
      const r = { f, chunked, x: bx, w: f.len * benchS };
      bx += r.w + B.fileGap + (chunked ? (f.pieces.length - 1) * B.gap : 0);
      return r;
    });
    const chunked = fr.filter(r => r.chunked), small = fr.filter(r => !r.chunked);
    const smallGroup = small.length > 1 && chunked.length > 0;
    const rename = wf.find(f => f.how === 'rename');
    const S0 = T + (ins ? 4.6 : vi === 0 ? 0.6 : rename ? 1.6 : 1.4);
    const scanDur = chunked.length ? (vi === 0 ? 1.1 : 1.5) : 0;
    const SP = chunked.length ? S0 + scanDur + 0.1 : S0 + 1.2;
    const fixedEnd = SP + 3.6;
    const D0 = ins ? fixedEnd + 0.2 : SP + (vi === 0 ? 0.5 : 0.6);
    busy.bench.push([T + 0.3, SP + 0.4]);

    // file strips on the Chunker bench
    for (const r of fr) {
      const isIns = r.f === ins;
      const tr = new Track(T, { x: r.x - 40, y: B.y, w: r.w, h: B.h, a: 0, g: isIns ? 0 : 1 });
      tr.to(T + 0.6, { x: r.x, a: 1 }, E.out);
      if (isIns) tr.wait(T + 1.2).to(T + 2.6, { g: 1 });
      tr.set(SP, { a: 0 });
      add(1, tr, (ctx, p) => {
        const len = r.f.len, segs = r.f.segs;
        ctx.globalAlpha = p.a;
        if (isIns) {
          const kw = insLen * benchS * p.g, w1 = insAt * benchS, w2 = (len - insAt - insLen) * benchS;
          rr(ctx, p.x, p.y, w1 + kw + w2, p.h, 3); ctx.fillStyle = C.sheet; ctx.fill();
          ctx.strokeStyle = C.rule; ctx.lineWidth = 1; ctx.stroke();
          texture(ctx, p.x, p.y, w1, p.h, 0, insAt, segs, 1);
          if (kw > 0.5) {
            ctx.fillStyle = C.edit; ctx.fillRect(p.x + w1, p.y, kw, p.h);
            ctx.strokeStyle = C.ink; ctx.lineWidth = 1.5; ctx.strokeRect(p.x + w1, p.y + 0.75, kw, p.h - 1.5);
            texture(ctx, p.x + w1, p.y, kw, p.h, insAt, insLen, segs, 1);
          }
          texture(ctx, p.x + w1 + kw, p.y, w2, p.h, insAt + insLen, len - insAt - insLen, segs, 1);
        } else {
          rr(ctx, p.x, p.y, p.w, p.h, 3); ctx.fillStyle = C.sheet; ctx.fill();
          ctx.strokeStyle = C.rule; ctx.lineWidth = 1; ctx.stroke();
          texture(ctx, p.x, p.y, p.w, p.h, 0, len, segs, 1);
        }
      });
    }

    // the edits, marked where they happened (save 2)
    for (const r of fr) {
      if (r.f.how !== 'edit') continue;
      const tr = new Track(T + 0.6, { a: 0 }).to(T + 1.0, { a: 1 }).wait(SP + 0.2).to(SP + 0.6, { a: 0 });
      add(3, tr, (ctx, p) => {
        ctx.globalAlpha = p.a * 0.5; ctx.fillStyle = C.ink;
        let x0 = Infinity, x1 = 0;
        for (const [a, b] of r.f.changed) {
          const x = r.x + a * benchS, w = Math.max(2.5, (b - a) * benchS);
          ctx.fillRect(x, B.y + 2, w, B.h - 4);
          x0 = Math.min(x0, x); x1 = Math.max(x1, x + w);
        }
        ctx.globalAlpha = p.a;
        ctx.fillRect(x0, B.y + B.h + 5, x1 - x0, 2); ctx.fillRect(x0, B.y + B.h + 1, 1.5, 6); ctx.fillRect(x1 - 1.5, B.y + B.h + 1, 1.5, 6);
        text(ctx, 'nine lines reworded here', (x0 + x1) / 2, B.y + B.h + 22, F.bold, C.ink, 'center');
      });
    }

    // save 3: old cuts ride with the text, fixed cuts stay put
    if (ins) {
      const r = fr.find(q => q.f === ins);
      const prevPieces = D.versions[vi - 1].files.find(f => f.path === ins.path).pieces;
      const grow = new Track(T + 1.2, { g: 0 }).to(T + 2.6, { g: 1 });
      const gAt = tt => { const q = grow.at(tt); return q ? q.g : 0; };
      for (const op of prevPieces.slice(1)) {
        const o = op.off;
        const passT = S0 + ((o + insLen) / r.f.len) * scanDur;
        const tr = new Track(T + 0.6, { a: 0 }).to(T + 1.0, { a: 1 }).wait(passT).to(passT + 0.25, { a: 0 });
        add(2, tr, (ctx, p, tt) => {
          const x = r.x + (o < insAt ? o : o + insLen * gAt(tt)) * benchS;
          ctx.globalAlpha = p.a; ctx.strokeStyle = C.ink; ctx.lineWidth = 2; ctx.setLineDash([4, 3]);
          ctx.beginPath(); ctx.moveTo(x, B.y - B.ext); ctx.lineTo(x, B.y + B.h + B.ext); ctx.stroke(); ctx.setLineDash([]);
        });
      }
      const fx = v.fixed, nFix = Math.ceil(r.f.len / fx.size), tNew = T + 2.8;
      for (let m = 1; m < nFix; m++) {
        const x = r.x + m * fx.size * benchS;
        const tr = new Track(T + 0.6, { a: 0 }).to(T + 1.0, { a: 1 }).wait(SP).to(SP + 0.3, { a: 0 });
        add(2, tr, (ctx, p) => {
          ctx.globalAlpha = p.a; ctx.strokeStyle = C.red; ctx.lineWidth = 2; ctx.setLineDash([2, 3]);
          ctx.beginPath(); ctx.moveTo(x, B.y - B.ext - 2); ctx.lineTo(x, B.y + B.h + B.ext + 2); ctx.stroke(); ctx.setLineDash([]);
        });
      }
      // the 11 fixed blocks, under the strip; once the text shifts, every one is new (red underline)
      const blocks = new Track(T + 0.6, { a: 0, n: 0 }).to(T + 1.0, { a: 1 }).wait(tNew).to(tNew + 0.6, { n: 1 }, E.lin).wait(fixedEnd).to(fixedEnd + 0.3, { a: 0 });
      add(7, blocks, (ctx, p) => {
        ctx.globalAlpha = p.a;
        for (let m = 0; m < nFix; m++) {
          const x = r.x + m * fx.size * benchS + 1, w = Math.min(fx.size, r.f.len - m * fx.size) * benchS - 2;
          ctx.fillStyle = 'rgba(178,87,63,0.22)'; ctx.fillRect(x, B.fixY, w, B.fixH);
          ctx.strokeStyle = C.red; ctx.lineWidth = 1.4; ctx.strokeRect(x + 0.7, B.fixY + 0.7, w - 1.4, B.fixH - 1.4);
          if (p.n * nFix > m) { ctx.fillStyle = C.red; ctx.fillRect(x, B.fixY + B.fixH + 1.5, w, 3); }
        }
      });
      // legend, drawn the way the canvas draws the cuts
      const sample = (ctx, kind, xr, y, label, font, color) => {
        const w = tw(ctx, label, font), x = xr - w - 10;
        ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.setLineDash(kind === 'cdc' ? [4, 3] : [2, 3]);
        ctx.beginPath(); ctx.moveTo(x, y - 12); ctx.lineTo(x, y + 3); ctx.stroke(); ctx.setLineDash([]);
        text(ctx, label, xr, y, font, color, 'right');
      };
      const leg1 = new Track(T + 0.6, { a: 0 }).to(T + 1.0, { a: 1 }).wait(SP - 0.2).to(SP, { a: 0 });
      add(3, leg1, (ctx, p) => { ctx.globalAlpha = p.a; sample(ctx, 'cdc', B.x1, B.noteY[0], 'content-defined cuts', F.small, C.ink); });
      const leg2 = new Track(T + 0.6, { a: 0 }).to(T + 1.0, { a: 1 }).wait(tNew - 0.2).to(tNew, { a: 0 });
      add(3, leg2, (ctx, p) => { ctx.globalAlpha = p.a; sample(ctx, 'fixed', B.x1, B.noteY[1], 'fixed 16 KiB cuts', F.small, C.red); });
      const call = new Track(T + 1.2, { a: 0 }).to(T + 1.6, { a: 1 }).wait(S0 - 0.1).to(S0 + 0.2, { a: 0 });
      add(3, call, ctx => {
        const x = r.x + (insAt + insLen / 2) * benchS, y = B.fixY + B.fixH + 5;
        ctx.fillStyle = C.ink; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 6); ctx.lineTo(x + 5, y + 6); ctx.closePath(); ctx.fill();
        text(ctx, `+${nB(insLen)} paragraph`, Math.max(B.x0, x - 8), B.noteY[0], F.bold, C.ink);
      });
      const fixedCount = new Track(tNew + 0.4, { a: 0 }).to(tNew + 0.8, { a: 1 }).wait(fixedEnd).to(fixedEnd + 0.3, { a: 0 });
      add(7, fixedCount, (ctx, p) => { ctx.globalAlpha = p.a; text(ctx, `fixed 16 KiB cuts: ${fx.new} of ${fx.count} new`, B.x0, B.noteY[1], F.bold, C.red); });
      // the content-defined verdict, once the Chunker has rescanned
      const pieces = ins.pieces;
      const verdict = new Track(SP + 0.2, { a: 0 }).to(SP + 0.6, { a: 1 }).wait(fixedEnd).to(fixedEnd + 0.3, { a: 0 });
      add(7, verdict, (ctx, p) => {
        ctx.globalAlpha = p.a;
        pieces.forEach((pc, j) => {
          const x = r.x + pc.off * benchS + j * B.gap, w = pc.len * benchS;
          if (pc.bin === 'reuse') { ctx.fillStyle = 'rgba(45,106,79,0.16)'; rr(ctx, x, B.y, w, B.h, 3); ctx.fill(); return; }
          ctx.strokeStyle = C.ink; ctx.lineWidth = 2.5; rr(ctx, x - 2, B.y - 3, w + 4, B.h + 6, 4); ctx.stroke();
        });
        text(ctx, `content-defined cuts: ${fx.cdcNew} of ${fx.cdcCount} new`, B.x0, B.noteY[0], F.bold, C.ink);
      });
      say(T + 2.9, beats.fixed);
      say(SP + 0.2, `Content-defined cuts: ${fx.cdcNew} of ${fx.cdcCount} pieces new. Fixed 16 KiB cuts: ${fx.new} of ${fx.count}.`);
    }

    // the Chunker's scan and its cuts
    for (const r of chunked) {
      const tr = new Track(S0 - 0.2, { x: r.x, a: 0 }).to(S0, { a: 1 }).to(S0 + scanDur, { x: r.x + r.w }, E.lin).to(S0 + scanDur + 0.25, { a: 0 });
      add(4, tr, (ctx, p) => {
        ctx.globalAlpha = p.a;
        ctx.fillStyle = 'rgba(38,57,47,0.14)'; ctx.fillRect(p.x - 10, B.y - 5, 10, B.h + 10);
        ctx.fillStyle = C.ink; ctx.fillRect(p.x - 1, B.y - 5, 2.5, B.h + 10);
        ctx.beginPath(); ctx.moveTo(p.x - 5, B.y - 10); ctx.lineTo(p.x + 5, B.y - 10); ctx.lineTo(p.x, B.y - 4); ctx.fill();
      });
      for (const p of r.f.pieces.slice(1)) {
        const x = r.x + p.off * benchS, tc = S0 + (p.off / r.f.len) * scanDur;
        const tr2 = new Track(tc, { a: 0, s: 0 }).to(tc + 0.15, { a: 1, s: 1 }, E.out).wait(SP).to(SP + 0.25, { a: 0 });
        add(3, tr2, (ctx, q) => {
          ctx.globalAlpha = q.a; ctx.strokeStyle = C.ink; ctx.lineWidth = 2;
          const ext = (B.h / 2 + B.ext) * q.s;
          ctx.beginPath(); ctx.moveTo(x, B.y + B.h / 2 - ext); ctx.lineTo(x, B.y + B.h / 2 + ext); ctx.stroke();
        });
      }
    }
    for (const r of small) {
      const t0 = chunked.length ? S0 + scanDur * 0.5 : S0;
      const tr = new Track(t0, { a: 0 }).to(t0 + 0.3, { a: 1 }).wait(D0 - 0.2).to(D0 + 0.1, { a: 0 });
      add(3, tr, (ctx, p) => {
        ctx.globalAlpha = p.a;
        ctx.strokeStyle = C.ink; ctx.lineWidth = 1.5; rr(ctx, r.x - 3, B.y - 3, r.w + 6, B.h + 6, 4); ctx.stroke();
        if (r === small[0]) {
          const s1 = small.length > 1 ? 'kept whole: under 128 KiB' : 'one whole piece: under 128 KiB';
          if (smallGroup) text(ctx, s1, B.x1, B.noteY[0], F.small, C.ink, 'right');
          else text(ctx, s1, r.x, B.noteY[0], F.small, C.ink);
        }
      });
    }

    // file names over the strips (save 4: the temp file is renamed over the old one)
    const nameTracks = new Map();
    const labelX0 = B.labelX ?? B.x0;
    if (L.name === 'tall') {
      const tr = new Track(T, { a: 0 }).to(T + 0.6, { a: 1 }, E.out);
      nameTracks.set('*', tr);
      add(3, tr, (ctx, p) => { ctx.globalAlpha = p.a; text(ctx, 'Chunker', B.lx, B.ly, F.label, C.ink); });
    }
    fr.forEach(r => {
      const tr = new Track(T, { a: 0, q: 0 }).to(T + 0.6, { a: 1 }, E.out);
      if (r.f.how === 'rename') tr.wait(T + 0.9).to(T + 1.5, { q: 1 });
      nameTracks.set(r.f.path, tr);
      const sz = kB(r.f.len);
      let label = r.f.how === 'copy' ? `${r.f.path} · ${sz} · a copy of ${r.f.from}` : `${r.f.path} · ${sz}`;
      let x = r === fr[0] ? labelX0 : r.x, y = B.labelY, align = 'left';
      if (smallGroup && !r.chunked) {
        if (r !== small[0]) return; // the small files share one label
        label = L.name === 'wide' ? small.map(q => q.f.path).join(' · ') : `+ ${small.length} small files`;
        x = B.x1; align = 'right';
      }
      if (L.name === 'tall' && r.f.how === 'copy') label = `${r.f.path} · ${sz} · a copy`;
      add(3, tr, (ctx, p) => {
        ctx.globalAlpha = p.a;
        if (r.f.how === 'rename') {
          const tmp = `${r.f.path}.tmp`;
          const done = L.name === 'wide' ? `${tmp}  →  renamed over ${r.f.path}` : `temp file  →  ${r.f.path}`;
          ctx.globalAlpha = p.a * (1 - p.q); text(ctx, tmp, x, y, F.small, C.muted, align);
          ctx.globalAlpha = p.a * p.q; text(ctx, done, x, y, F.small, C.ink, align);
        } else text(ctx, label, x, y, F.small, C.muted, align);
      });
    });

    // pieces: schedule each through the stations
    const P = [];
    fr.forEach(r => r.f.pieces.forEach((p, j) => P.push({ p, r, j })));
    const prev = { n: -9, i: -9, b: -9, e: -9 };
    let prevS = -9, seenNew = false, seenKnown = false, seenBase = false, first = true, trayK = 0, lastT = 0, encSay = 0, knownSay = 0;
    const lastDepart = new Map();
    const statusIv = { index: [], base: [] };
    const hop = 0.3, drop = 0.55;
    const hasKnown = P.some(q => q.p.bin === 'reuse'), hasNew = P.some(q => q.p.bin !== 'reuse');
    for (const q of P) {
      const { p, r, j } = q;
      const known = p.bin === 'reuse', hasBase = p.base != null;
      const firstNew = !known && !seenNew, firstKnown = known && !seenKnown;
      const again = hasBase && seenBase;
      let dn = known && vi > 0 ? 0.25 : 0.35, di = known && vi > 0 ? 0.25 : 0.35, db = hasBase ? (again ? 0.8 : 1.9) : 0.25, de = hasBase ? (again ? 3.0 : 3.6) : 0.45;
      if (first && vi === 0) { dn = 0.75; di = 0.6; de = 0.9; }
      else if (first) dn = 0.6;
      if (firstKnown && vi > 0) di = 2.4;
      if (firstNew && vi > 0) { di = hasKnown || beats.fresh ? 2.2 : 0.6; if (!hasBase && beats.enc) de = 2.4; }
      const o = { n: drop + hop };
      o.nl = o.n + dn; o.i = o.nl + hop; o.il = o.i + di;
      if (!known) { o.b = o.il + hop; o.bl = o.b + db; o.e = o.bl + hop; o.el = o.e + de; }
      let s = Math.max(D0, prevS + 0.25, prev.n + 0.12 - o.n, prev.i + 0.12 - o.i);
      if (!known) s = Math.max(s, prev.b + 0.12 - o.b, prev.e + 0.12 - o.e);
      prev.n = s + o.nl; prev.i = s + o.il;
      if (!known) { prev.b = s + o.bl; prev.e = s + o.el; }
      prevS = s;
      lastDepart.set(r.f.path, s + 0.35);

      const info = { id: p.id, off: p.off, len: p.len, segs: r.f.segs };
      const bw = Math.max(L.minW, p.len * L.beltS), bh = L.pieceH;
      const x0 = r.x + p.off * benchS;
      const tr = new Track(SP, { x: x0, y: B.y, w: p.len * benchS, h: B.h, a: 1, c: 0, sep: 0, tex: 1, mk: 0, rec: 0 });
      tr.to(SP + 0.4, { x: x0 + (r.chunked ? j * B.gap : 0), sep: 1 });
      tr.wait(s);
      const [w1, w2, w3] = L.drop({ x: x0 + (r.chunked ? j * B.gap : 0), y: B.y, w: p.len * benchS, h: B.h }, bw, bh);
      tr.to(s + 0.2, w1).to(s + 0.4, w2).to(s + drop, w3);
      wEv.push({ t: s, d: drop, v: p.len }); // the bytes are written as the piece goes in
      const at = st => L.beltRect(st, bw, bh);
      tr.to(s + o.n, at('namer'));
      tr.wait(s + o.n + 0.08).to(s + o.n + Math.min(0.4, dn * 0.7), { c: 1, tex: 0 }, E.out);
      tr.wait(s + o.nl).to(s + o.i, at('index'));
      busy.namer.push([s + o.n, s + o.nl]);
      busy.index.push([s + o.i, s + o.il]);
      if (first && vi === 0) say(s + o.n - 0.3, beats.namer);

      // Namer: the name, written out
      const nt = new Track(s + o.n + 0.1, { a: 0 }).to(s + o.n + 0.3, { a: 1 }).wait(s + o.nl - 0.05).to(s + o.nl + 0.1, { a: 0 });
      add(6, nt, (ctx, q2) => {
        ctx.globalAlpha = q2.a;
        const [tx, ty] = L.namerText;
        const name = p.id.slice(0, 8);
        if (L.namerSwatch) {
          const w = tw(ctx, name, F.mono), sx = tx - w / 2 - 8;
          ctx.fillStyle = fp(p.id).fill; rr(ctx, sx, ty - 11, 10, 12, 2); ctx.fill();
          text(ctx, name, sx + 15, ty, F.mono, C.ink);
        } else text(ctx, name, tx, ty, F.mono, C.ink, 'center');
      });

      // Index: is the name known? (published names, or this save's own batch)
      statusIv.index.push({ a: s + o.i, b: s + o.il, st: known ? (p.batch ? 'batch' : 'known') : 'new' });
      if (known) {
        const cell = cells.get(p.id);
        const lt = new Track(s + o.i + 0.08, { a: 0 }).to(s + o.i + 0.25, { a: 1 }).wait(s + o.il - 0.08).to(s + o.il + 0.08, { a: 0 });
        const pr = at('index');
        add(6, lt, (ctx, q2, tt) => {
          const c = L.cell(cell.k);
          ctx.globalAlpha = q2.a; ctx.strokeStyle = C.green; ctx.lineWidth = 2;
          // a short connector from the piece to the Index, and a ring on the matching name
          const h = L.hoods.index;
          ctx.beginPath();
          if (L.name === 'wide') { ctx.moveTo(pr.x + pr.w / 2, pr.y); ctx.lineTo(pr.x + pr.w / 2, h.y + h.h); }
          else { ctx.moveTo(pr.x + pr.w / 2, pr.y + pr.h); ctx.lineTo(pr.x + pr.w / 2, h.y); }
          ctx.stroke();
          const pulse = 1 + 0.25 * Math.sin((tt - s) * 9);
          ctx.lineWidth = 2.2; rr(ctx, c.x - 2.5 * pulse, c.y - 2.5 * pulse, c.w + 5 * pulse, c.h + 5 * pulse, 3); ctx.stroke();
        });
        const tray = L.trayRect(trayK++);
        tr.wait(s + o.il).to(s + o.il + 0.5, { ...tray, mk: 0 }, E.out);
        q.trayTr = tr; lastT = Math.max(lastT, s + o.il + 0.5);
        if (firstKnown && vi > 0) { say(s + o.i, beats.known); knownSay = s + o.i; }
      } else {
        // a new name joins this save's batch; the Index learns it when the save is published
        if (!cells.has(p.id)) cells.set(p.id, { k: cellN++, tPend: s + o.i + 0.25, tPub: null, save: vi });
        if (firstNew && vi > 0) say(s + o.i, beats.fresh);
      }
      if (!known) {
        tr.wait(s + o.il).to(s + o.b, at('base'));
        busy.base.push([s + o.b, s + o.bl]);
        const word = hasBase ? (r.chunked ? L.baseWords.piece : L.baseWords.file) : L.baseWords.none;
        statusIv.base.push({ a: s + o.b, b: s + o.bl, txt: word, has: hasBase });
        if (hasBase) {
          if (!again) say(s + o.b, beats.base);
          const bc = cells.get(p.base);
          const gw = Math.max(L.minW, p.baseLen * L.beltS);
          const c0 = L.cell(bc.k);
          const g = new Track(s + o.b + 0.1, { x: c0.x, y: c0.y, w: c0.w, h: c0.h, a: 0, c: 1, sep: 1, tex: 0, mk: 0 });
          g.to(s + o.b + 0.3, { a: 1 }).to(s + o.b + 1.2, L.ghostBase(gw)).wait(s + o.bl).to(s + o.e, L.ghostEnc(gw)).wait(s + o.e + 2.7).to(s + o.el, { a: 0 });
          add(5, g, (ctx, q2) => { ctx.globalAlpha = q2.a * 0.95; drawPiece(ctx, q2, { id: p.base, off: 0, len: 1, segs: [] }); });
        }
        tr.wait(s + o.bl).to(s + o.e, at('enc'));
        busy.enc.push([s + o.e, s + o.el]);
        const u0 = s + o.e, u1 = s + o.el;
        const fullW = Math.max(2.5, p.full * L.beltS), preW = hasBase ? Math.max(2.5, p.prefix * L.beltS) : 0;
        const rowA = { x: L.enc.x, y: L.enc.y[0], w: bw, h: L.enc.h }, rowB = { x: L.enc.x, y: L.enc.y[1], w: bw, h: L.enc.h };
        const keepB = p.bin === 'delta';
        const slot = L.packSlot(packCum, p.stored, packSp);
        packCum += slot.size;
        const land = u1 + 0.55;
        sEv.push({ t: land - 0.15, d: 0.3, v: p.stored });
        lastT = Math.max(lastT, land);
        if (firstNew && vi === 0) { say(u0 - 0.2, beats.enc); encSay = u0 - 0.2; firstLand = land; }
        if (firstNew && vi > 0 && !hasBase) encSay = u0;
        if (firstNew && vi > 0 && !hasBase) say(u0, beats.enc);
        if (hasBase) say(u0 + 1.95, again ? `The other changed piece: ${nB(p.full)} alone, ${nB(p.prefix)} as changes.` : `Alone, compressed: ${nB(p.full)}. As changes against the ${r.chunked ? 'old piece' : 'replaced file'}: ${nB(p.prefix)}. The smaller is kept.`);
        const k = de / 0.9;
        const tSq0 = u0 + (hasBase ? 0.8 : 0.25 * Math.min(k, 1.5)), tSq1 = u0 + (hasBase ? 1.9 : 0.75 * Math.min(k, 1.5));
        // copy A: the piece alone, compressed
        tr.to(u0 + (hasBase ? 0.6 : 0.25 * Math.min(k, 1.5)), rowA).wait(tSq0).to(tSq1, { w: fullW });
        let trB = null;
        if (hasBase) {
          trB = new Track(u0, { ...at('enc'), a: 0, c: 1, sep: 1, tex: 0, mk: 0, rec: 0 });
          trB.to(u0 + 0.2, { a: 1 }).to(u0 + 0.6, rowB).wait(tSq0).to(tSq1, { w: preW });
          add(5, trB, (ctx, q2) => { ctx.globalAlpha = q2.a; drawPiece(ctx, q2, info); });
        }
        const winner = keepB ? trB : tr, loser = hasBase ? (keepB ? tr : trB) : null;
        if (loser) loser.wait(u0 + 2.3).to(u0 + 2.7, { a: 0.28 }).wait(u1).to(u1 + 0.3, { a: 0 });
        winner.wait(u1).to(land, { ...slot.r, rec: 1 });
        const rec = { tr: winner, id: p.id, stored: p.stored, delta: keepB, info };
        records.push(rec);
        // labels: what each try costs, counting down as it is squeezed
        const yA = L.enc.y[0] + L.enc.h / 2 + 5, yB = L.enc.y[1] + L.enc.h / 2 + 5;
        const labA = new Track(u0 + 0.2, { a: 0, v: p.len, x: rowA.x + bw + 6 }).to(u0 + 0.45, { a: 1 }).wait(tSq0).to(tSq1, { v: p.full, x: rowA.x + fullW + 6 });
        labA.wait(hasBase ? u0 + 2.3 : u1 - 0.1).to(hasBase ? u0 + 2.7 : u1 + 0.2, { a: hasBase ? (keepB ? 0.4 : 1) : 0 });
        if (hasBase) labA.wait(u1).to(u1 + 0.3, { a: 0 });
        add(6, labA, (ctx, q2) => {
          ctx.globalAlpha = q2.a;
          text(ctx, 'alone', L.enc.lx, yA, F.small, C.orange, 'right');
          const won = hasBase && !keepB && q2.a > 0.9 && q2.v === p.full;
          text(ctx, nB(q2.v), q2.x, yA, won ? F.bold : F.small, C.ink);
          if (won && L.enc.kept) text(ctx, 'kept', q2.x + tw(ctx, nB(q2.v), F.bold) + 6, yA, F.bold, C.orange);
        });
        if (hasBase) {
          const labB = new Track(u0 + 0.2, { a: 0, v: p.len, x: rowB.x + bw + 6, kept: 0 }).to(u0 + 0.45, { a: 1 }).wait(tSq0).to(tSq1, { v: p.prefix, x: rowB.x + preW + 6 });
          labB.wait(u0 + 2.3).to(u0 + 2.7, { a: keepB ? 1 : 0.4, kept: keepB ? 1 : 0 }).wait(u1).to(u1 + 0.3, { a: 0 });
          add(6, labB, (ctx, q2) => {
            ctx.globalAlpha = q2.a;
            text(ctx, 'as changes', L.enc.lx, yB, F.small, C.blue, 'right');
            const f = q2.kept > 0.5 ? F.bold : F.small;
            text(ctx, nB(q2.v), q2.x, yB, f, q2.kept > 0.5 ? C.blue : C.ink);
            if (q2.kept > 0.01 && L.enc.kept) { ctx.globalAlpha = q2.a * q2.kept; text(ctx, 'kept', q2.x + tw(ctx, nB(q2.v), f) + 6, yB, F.bold, C.blue); }
          });
        }
      }
      add(known ? 5 : 4, tr, (ctx, q2) => { ctx.globalAlpha = q2.a; drawPiece(ctx, q2, info); });
      seenNew = seenNew || !known; seenKnown = seenKnown || known; seenBase = seenBase || hasBase;
      first = false;
    }
    void hasNew;
    // file names leave with their last piece
    for (const [path, tr] of nameTracks) {
      const d = path === '*' ? Math.max(...lastDepart.values()) : (lastDepart.get(path) ?? D0);
      tr.wait(d).to(d + 0.3, { a: 0 });
    }
    // merged status texts at the Index and Base finder
    const merge = (list, keyF) => {
      const out = [];
      for (const it of list) {
        const lastIt = out[out.length - 1];
        if (lastIt && keyF(lastIt) === keyF(it) && it.a - lastIt.b < 0.9) lastIt.b = it.b;
        else out.push({ ...it });
      }
      return out;
    };
    for (const iv of merge(statusIv.index, x => x.st)) {
      const tr = new Track(iv.a, { a: 0 }).to(iv.a + 0.2, { a: 1 }).wait(iv.b).to(iv.b + 0.2, { a: 0 });
      add(6, tr, (ctx, q2) => {
        ctx.globalAlpha = q2.a;
        const [x, y] = L.indexStatus;
        const s = iv.st === 'known' ? (L.name === 'wide' ? 'known · 0 B' : 'known') : iv.st === 'batch' ? 'in this save' : 'new';
        text(ctx, s, x, y, F.bold, iv.st === 'new' ? C.ink : C.green, 'right');
      });
    }
    for (const iv of merge(statusIv.base, x => x.txt)) {
      const tr = new Track(iv.a, { a: 0 }).to(iv.a + 0.2, { a: 1 }).wait(iv.b).to(iv.b + 0.2, { a: 0 });
      add(6, tr, (ctx, q2) => {
        ctx.globalAlpha = q2.a;
        const [x, y] = L.baseStatus;
        text(ctx, iv.txt, x, y, iv.has ? F.bold : F.small, iv.has ? C.blue : C.muted);
      });
    }

    // the save is published: the Index learns this save's new names at once
    const Pub = lastT + 0.5;
    if (beats.laterKnown && knownSay + 3.3 < Pub - 1.5) say(knownSay + 3.3, beats.laterKnown);
    if (beats.later) beats.later.forEach((x, i) => { if (encSay + 3.2 * (i + 1) < Pub - 1.5) say(encSay + 3.2 * (i + 1), x); });
    const newIds = [...cells.entries()].filter(([, c]) => c.save === vi);
    newIds.forEach(([, c], i) => { c.tPub = Pub + 0.15 + i * 0.04; });
    pubs.push({ t: Pub, n: newIds.length });
    const cost = `${kB(v.totals.stored)} stored for ${kB(v.totals.written)} written`;
    say(Pub, newIds.length ? `Save published: the Index learns ${newIds.length} new name${newIds.length > 1 ? 's' : ''}. ${cost}.` : `Save published: no new names to learn. ${cost}.`);
    for (const q of P) if (q.trayTr) q.trayTr.wait(Pub + 0.6).to(Pub + 1.0, { a: 0 });
    // the version's row is printed
    const End = Pub + 0.6;
    rowShow.push(End);
    const rows = [];
    v.files.forEach(f => {
      const ci = cols.indexOf(f.path);
      if (colShow[ci] == null) colShow[ci] = End;
      f.pieces.forEach(p => {
        const isNew = f.written && p.bin !== 'reuse';
        const x = runCols.xs[ci] + p.off * runCols.S, w = Math.max(1.5, p.len * runCols.S);
        const y = L.rows.y0 + vi * L.rows.pitch;
        const d = End + ((x - L.rows.x0) / (L.rows.x1 - L.rows.x0)) * 0.6;
        const tr = new Track(d, { x, y: y - 8, w, h: L.rows.h, a: 0, c: 1, sep: 1, tex: 0, mk: 0 }).to(d + 0.35, { y, a: 1, mk: 1 }, E.out);
        const info = { id: p.id, off: p.off, len: p.len, segs: [], isNew, delta: isNew && p.bin === 'delta' };
        const actor = add(2, tr, null, { row: vi, id: p.id });
        actor.draw = (ctx, q2) => { ctx.globalAlpha = q2.a * (actor.dim ?? 1); drawPiece(ctx, q2, info); };
        rows.push({ tr, ci, p, actor });
      });
    });
    rowActors.push(rows);
    chapters[chapters.length - 1].end = Pub + 2.2;
    t = Pub + 2.9;
  });

  // --- the conclusion ----------------------------------------------------------
  const TS = t;
  chapters.push({ t: TS, key: 'All', label: 'all six' });
  titles.push({ t: TS, pill: 'All', text: 'Six saves, one store' });
  const G = L.sum;
  const sumRow = vi => G.y0 + vi * G.pitch;
  const rowGeo = [];
  rowActors.forEach((rows, vi) => {
    rowGeo[vi] = { y: sumRow(vi), h: G.h, pieces: [] };
    for (const { tr, ci, p, actor } of rows) {
      const x = sumCols.xs[ci] + p.off * sumCols.S, w = Math.max(1.5, p.len * sumCols.S);
      tr.wait(TS + 0.4 + vi * 0.07).to(TS + 1.6 + vi * 0.07, { x, y: sumRow(vi), w, h: G.h });
      rowGeo[vi].pieces.push({ x, w, actor, p });
    }
  });
  // the stored records leave the packs and line up as one strip
  const stripW = G.x1 - G.x0, minRec = L.name === 'wide' ? 12 : 11, recGap = 1.5;
  let ws = records.map(r => r.stored);
  const big = ws.filter(w => w * (stripW / tot.stored) >= minRec);
  const fixedW = (ws.length - big.length) * minRec + recGap * (ws.length - 1);
  const sc = (stripW - fixedW) / big.reduce((a, b) => a + b, 0);
  ws = ws.map(w => (w * (stripW / tot.stored) >= minRec ? w * sc : minRec));
  const bsc = (G.x1 - G.x0) / tot.written;
  const segX0 = G.x0 + (tot.reuse + tot.compress + tot.delta) * bsc, segW = tot.stored * bsc;
  const tUnfold = TS + 11.6;
  let sx = G.x0, bx = segX0;
  const recGeo = [];
  records.forEach((r, i) => {
    const t0 = tUnfold + i * 0.03, bw = (r.stored / tot.stored) * segW;
    r.tr.wait(TS + 0.1).to(TS + 0.6, { a: 0 }).set(t0 - 0.05, { x: bx, y: G.barY, w: bw, h: G.barH })
      .to(t0 + 0.2, { a: 1 }).to(t0 + 1.1, { x: sx, y: G.stripY, w: ws[i], h: G.stripH, mk: 1 });
    recGeo.push({ x: sx, w: ws[i], rec: r });
    sx += ws[i] + recGap; bx += bw;
  });
  const segs = [
    { key: 'reuse', name: 'already stored', sub: 'names already known', color: C.green, v: tot.reuse, t: TS + 3.0 },
    { key: 'compress', name: 'saved by compression', sub: 'zstd, piece alone', color: C.orange, v: tot.compress, t: TS + 5.5 },
    { key: 'delta', name: 'saved by changes', sub: 'vs an old piece', color: C.blue, v: tot.delta, t: TS + 8.0 },
    { key: 'stored', name: 'stored', sub: 'records in the Packs', color: C.ink, v: tot.stored, t: TS + 10.5 },
  ];
  say(TS, 'Six saves, one store: each row is one version of the project, piece by piece.');
  say(TS + 3.0, `Same tint, same bytes: ${kB(tot.reuse)} were already stored and cost 0 B (pale green).`);
  say(TS + 5.5, `Compression saved ${kB(tot.compress)} on the new pieces (pale orange).`);
  say(TS + 8.0, `Storing edits as changes against old pieces saved ${kB(tot.delta)} more (pale blue).`);
  say(TS + 10.5, `Solid is what is stored: ${kB(tot.stored)} of ${kB(tot.written)}, in ${records.length} records that rebuild all six versions.`);
  say(TS + 14.2, CLOSING);
  const Tend = TS + 17;
  say(Tend - 0.6, 'Tap or hover a record in the Packs, or a version row, to trace what uses what.');
  chapters[chapters.length - 1].end = Tend;
  actors.sort((a, b) => a.z - b.z || a.n - b.n);
  subs.sort((a, b) => a.t - b.t);
  return { firstLand, actors, subs, chapters, titles, wEv, sEv, cells, busy, rowShow, colShow, cols, runCols, sumCols, segs, TS, Tend, packSp, records, recGeo, rowGeo, pubs, benchS };
}

// --- tracing: which records a version uses, and which versions use a record ------

function traceModel(D) {
  const rec = new Map(D.records.map((r, i) => [r.id, { ...r, i }]));
  const chain = id => { const out = []; let r = rec.get(id); while (r && r.base && rec.has(r.base)) { out.push(r.base); r = rec.get(r.base); } return out; };
  const ver = D.versions.map(v => {
    const direct = new Set(v.files.flatMap(f => f.pieces.map(p => p.id)));
    const bases = new Set();
    for (const id of direct) for (const b of chain(id)) if (!direct.has(b)) bases.add(b);
    return { direct, bases };
  });
  return { rec, ver, chain };
}

// --- static parts of the picture -------------------------------------------------

function glowOf(list, t) {
  let g = 0;
  for (const [a, b] of list) {
    if (t < a - 0.25 || t > b + 0.25) continue;
    g = Math.max(g, Math.min(ramp(t, a - 0.25, 0.25), 1 - ramp(t, b, 0.25)));
  }
  return g;
}
const sumEv = (ev, t) => ev.reduce((s, e) => s + e.v * E.io(ramp(t, e.t, e.d)), 0);

function mix(a, b, u) {
  const pa = hex(a), pb = hex(b);
  return `rgb(${pa.map((x, i) => Math.round(x + (pb[i] - x) * u)).join(',')})`;
}
function hex(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }

function drawOpening(ctx, L, D, t) {
  const a = 1 - ramp(t, 0.3, 0.45);
  if (a <= 0) return;
  const F = L.F, W = L.W, wide = L.name === 'wide';
  ctx.globalAlpha = a;
  const lines = wrap(ctx, OPENING, F.big, wide ? 560 : 300);
  const y0 = wide ? 150 : 118, lh = wide ? 42 : 31;
  lines.forEach((s, i) => text(ctx, s, W / 2, y0 + i * lh, F.big, C.ink, 'center'));
  // the six saves, as a list under the Play button
  const items = D.versions.map((v, i) => [String(i + 1), v.title]);
  const colsN = wide ? 3 : 1, colW = wide ? 250 : 0, x0 = wide ? (W - colsN * colW) / 2 + 10 : 70, yL = wide ? 404 : 370, rowH = wide ? 32 : 25;
  items.forEach(([n, s], i) => {
    const x = x0 + (i % colsN) * colW, y = yL + Math.floor(i / colsN) * rowH;
    ctx.fillStyle = C.ink; rr(ctx, x, y - 15, 22, 21, 10.5); ctx.fill();
    text(ctx, n, x + 11, y + 0.5, F.pill, '#fff', 'center');
    text(ctx, s, x + 30, y, F.text, C.ink);
  });
  const foot = 'Every save goes through the same parts: Chunker, Namer, Index, Base finder, Encoder, Packs.';
  wrap(ctx, foot, F.small, wide ? 640 : 330).forEach((s, i) => text(ctx, s, W / 2, (wide ? 512 : 536) + i * 19, F.small, C.muted, 'center'));
  ctx.globalAlpha = 1;
}

function drawStage(ctx, L, M, D, t) {
  const F = L.F, wide = L.name === 'wide';
  const mA = Math.min(ramp(t, 0.45, 0.5), 1 - ramp(t, M.TS, 0.8));
  // title with a soft crossfade
  let ti = 0;
  for (let i = 0; i < M.titles.length; i++) if (M.titles[i].t <= t) ti = i;
  const drawTitle = (T, a) => {
    if (a <= 0 || !T.text) return;
    ctx.globalAlpha = a;
    let x = wide ? 16 : 4;
    if (T.pill) {
      const pw = tw(ctx, T.pill, F.pill) + 18;
      ctx.fillStyle = C.ink; rr(ctx, x, L.titleY - 17, pw, 23, 11.5); ctx.fill();
      text(ctx, T.pill, x + pw / 2, L.titleY - 1, F.pill, '#fff', 'center');
      x += pw + 9;
    }
    text(ctx, T.text, x, L.titleY, F.title, C.ink);
  };
  const cur = M.titles[ti], u = cur.t === 0 ? 1 : ramp(t, cur.t, 0.6);
  if (ti > 0 && u < 0.5) drawTitle(M.titles[ti - 1], 1 - 2 * u);
  else drawTitle(cur, 2 * u - 1);
  ctx.globalAlpha = 1;
  if (mA <= 0) return;
  ctx.globalAlpha = mA;

  const B = L.bench;
  if (wide) {
    text(ctx, 'Chunker', B.lx, B.ly, F.label, C.ink);
    text(ctx, B.sub, B.lx, B.subY, F.small, C.muted);
    const b = L.belt;
    ctx.fillStyle = C.belt; rr(ctx, b.x0, b.y, b.x1 - b.x0, 9, 4.5); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.4;
    const off = (t * 46) % 18;
    ctx.beginPath();
    for (let x = b.x0 + 6 + off; x < b.x1 - 6; x += 18) { ctx.moveTo(x, b.y + 2); ctx.lineTo(x + 5, b.y + 7); }
    ctx.stroke();
    for (const x of [b.x0 + 4.5, b.x1 - 4.5]) { ctx.fillStyle = C.muted; ctx.beginPath(); ctx.arc(x, b.y + 4.5, 6, 0, 7); ctx.fill(); }
  } else {
    const b = L.belt;
    ctx.fillStyle = C.belt; ctx.fillRect(b.x0, b.y, b.x1 - b.x0, 4);
    ctx.strokeStyle = 'rgba(67,83,74,0.35)'; ctx.lineWidth = 1.2;
  }
  // stations
  for (const key of ['namer', 'index', 'base', 'enc']) {
    const h = L.hoods[key], g = glowOf(M.busy[key], t);
    rr(ctx, h.x, h.y, h.w, h.h, wide ? 10 : 7);
    ctx.fillStyle = g > 0 ? mix(C.hood, C.glow, g) : C.hood; ctx.fill();
    ctx.strokeStyle = g > 0 ? mix(C.rule, C.ink, g * 0.8) : C.rule; ctx.lineWidth = 1 + g; ctx.stroke();
    text(ctx, h.label, h.x + (wide ? 10 : 6), h.y + (wide ? 21 : 16), F.label, C.ink);
    if (wide && L.jobs[key]) text(ctx, L.jobs[key], h.x + 10, h.y + 39, F.small, C.muted);
  }
  // tray for pieces the Index already knows
  const tr = L.tray;
  ctx.setLineDash([4, 4]); ctx.strokeStyle = C.green; ctx.lineWidth = 1.3; rr(ctx, tr.x, tr.y, tr.w, tr.h, wide ? 8 : 6); ctx.stroke(); ctx.setLineDash([]);
  text(ctx, tr.label[2], tr.label[0], tr.label[1], F.small, C.green);
  // packs
  const pk = L.pack;
  if (wide) {
    rr(ctx, pk.x, pk.y, pk.w, pk.h, 10); ctx.fillStyle = C.hood; ctx.fill(); ctx.strokeStyle = C.rule; ctx.lineWidth = 1; ctx.stroke();
    text(ctx, 'Packs', pk.x + 8, pk.y + 21, F.label, C.ink);
  } else {
    text(ctx, 'Packs', pk.x, pk.y - 7, F.label, C.ink);
    rr(ctx, pk.x, pk.y, pk.w, pk.h, 5); ctx.fillStyle = C.hood; ctx.fill(); ctx.strokeStyle = C.rule; ctx.lineWidth = 1; ctx.stroke();
  }
  // index cells: published names are solid; this save's batch is dashed until it is published
  const nSlots = L.cells.cols * (wide ? 2 : 3);
  for (let k = 0; k < nSlots; k++) {
    const c = L.cell(k);
    ctx.strokeStyle = C.faint; ctx.lineWidth = 1; rr(ctx, c.x + 0.5, c.y + 0.5, c.w - 1, c.h - 1, 2); ctx.stroke();
  }
  let pending = 0;
  for (const [id, c] of M.cells) {
    const aP = ramp(t, c.tPend, 0.25);
    if (aP <= 0) continue;
    const r = L.cell(c.k), pub = c.tPub != null ? ramp(t, c.tPub, 0.3) : 0;
    if (pub < 1) {
      pending++;
      ctx.globalAlpha = mA * aP * (1 - pub);
      ctx.fillStyle = fp(id).fill; ctx.globalAlpha *= 0.35; rr(ctx, r.x, r.y, r.w, r.h, 2); ctx.fill();
      ctx.globalAlpha = mA * aP * (1 - pub);
      ctx.setLineDash([2, 1.5]); ctx.strokeStyle = C.ink; ctx.lineWidth = 1; rr(ctx, r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1, 2); ctx.stroke(); ctx.setLineDash([]);
    }
    if (pub > 0) {
      ctx.globalAlpha = mA * pub; ctx.fillStyle = fp(id).fill; rr(ctx, r.x, r.y, r.w, r.h, 2); ctx.fill();
      ctx.strokeStyle = fp(id).dark; ctx.lineWidth = 0.8; ctx.stroke();
    }
  }
  ctx.globalAlpha = mA;
  if (L.pendNote && pending) text(ctx, L.pendNote[2], L.pendNote[0], L.pendNote[1], F.small, C.muted);
  // the moment a save is published
  for (const pb of M.pubs) {
    const a = Math.min(ramp(t, pb.t, 0.2), 1 - ramp(t, pb.t + 1.6, 0.3));
    if (a <= 0) continue;
    const h = L.hoods.index;
    ctx.globalAlpha = mA * a; ctx.strokeStyle = C.ink; ctx.lineWidth = 2.5; rr(ctx, h.x - 3, h.y - 3, h.w + 6, h.h + 6, 12); ctx.stroke();
    if (wide) text(ctx, pb.n ? `published: +${pb.n} name${pb.n > 1 ? 's' : ''}` : 'published: nothing new', L.pendNote[0], L.pendNote[1], F.bold, C.ink);
  }
  ctx.globalAlpha = mA;

  // versions panel
  const R = L.rows;
  text(ctx, 'Versions', R.hx, R.hy, F.label, C.ink);
  if (wide) {
    const names = M.cols.map((c, i) => (i < 3 ? c : null));
    names.forEach((nm, ci) => {
      const t0 = M.colShow[ci];
      if (nm == null || t0 == null) return;
      ctx.globalAlpha = mA * ramp(t, t0, 0.4);
      text(ctx, nm, M.runCols.xs[ci], R.colY, F.small, C.muted);
    });
    if (M.colShow[3] != null) { ctx.globalAlpha = mA * ramp(t, M.colShow[3], 0.4); text(ctx, 'small', R.x1, R.colY, F.small, C.muted, 'right'); }
    ctx.globalAlpha = mA;
  } else text(ctx, 'what each save is made of', R.hx + 66, R.hy, F.small, C.muted);
  M.rowShow.forEach((t0, vi) => {
    const a = ramp(t, t0, 0.4);
    if (a <= 0) return;
    ctx.globalAlpha = mA * a;
    text(ctx, `v${vi + 1}`, R.lx, R.y0 + vi * R.pitch + R.h - 2, F.bold, C.ink);
  });
  ctx.globalAlpha = mA;

  // meter: bytes written vs stored so far
  const Wr = sumEv(M.wEv, t), St = sumEv(M.sEv, t);
  if (!wide) {
    const s2 = `stored ${kB(St)} of ${kB(Wr)} written`;
    text(ctx, s2, pk.x + pk.w, pk.y - 7, F.small, C.ink, 'right');
    ctx.globalAlpha = 1;
    return;
  }
  const m = L.meter, sc = (m.x1 - m.x0) / D.totals.written;
  [['written', Wr, C.muted, 0.5], ['stored', St, C.ink, 1]].forEach(([name, val, col, op], i) => {
    const y = m.y + i * m.gap;
    text(ctx, name, m.x0, y, F.text, C.ink);
    text(ctx, kB(val), m.x1, y, F.text, C.ink, 'right');
    ctx.fillStyle = C.faint; rr(ctx, m.x0, y + 8, m.x1 - m.x0, 12, 6); ctx.fill();
    ctx.globalAlpha = mA * op; ctx.fillStyle = col; rr(ctx, m.x0, y + 8, Math.max(0, val * sc), 12, 6); ctx.fill();
    ctx.globalAlpha = mA;
  });
  if (Wr > 0) text(ctx, `stored ÷ written: ${(100 * St / Wr).toFixed(1)}%`, m.x0, m.y + 2 * m.gap + 2, F.small, C.muted);
  ctx.globalAlpha = 1;
}

function drawSummary(ctx, L, M, D, t, still) {
  if (t < M.TS) return;
  const G = L.sum, F = L.F, tot = D.totals, wide = L.name === 'wide';
  const aL = ramp(t, M.TS + 1.4, 0.6);
  if (aL > 0) {
    ctx.globalAlpha = aL;
    const xs = M.sumCols.xs;
    // file headers: over the rows when wide, under them when tall
    const heads = wide ? [M.cols[0], M.cols[1], M.cols[2]] : [M.cols[0], 'its backup', M.cols[2].replace(/\.md$/, '')];
    heads.forEach((h, i) => text(ctx, h, xs[i], G.colY, F.small, C.muted));
    text(ctx, 'small', G.x1, G.colY, F.small, C.muted, 'right');
    D.versions.forEach((v, vi) => {
      const y = G.y0 + vi * G.pitch;
      const lit = M.hl && M.hl.kind === 'ver' && M.hl.vi === vi;
      if (wide) {
        text(ctx, `${vi + 1} · ${v.title}`, G.lx, y + 10, F.bold, C.ink);
        text(ctx, `+${kB(v.totals.stored)} for ${kB(v.totals.written)}`, G.lx, y + 28, F.small, C.muted);
        if (lit) { ctx.fillStyle = C.ink; ctx.fillRect(G.lx - 10, y - 4, 4, 34); }
      } else {
        const head = `${vi + 1} · ${v.title}`;
        text(ctx, head, G.x0, y - 4, F.bold, C.ink);
        text(ctx, `  +${kB(v.totals.stored)} for ${kB(v.totals.written)}`, G.x0 + tw(ctx, head, F.bold), y - 4, F.small, C.muted);
        if (lit) { ctx.fillStyle = C.ink; ctx.fillRect(G.x0, y + G.h + 6, G.x1 - G.x0, 2); }
      }
    });
    // legend for the rows
    ctx.globalAlpha = aL * ramp(t, M.TS + 2.0, 0.5);
    const items = [['same tint = same bytes, one name', 'swatch', 0], ['new in that save', 'bar', wide ? 0 : 1], ['stored as changes', 'delta', wide ? 0 : 1]];
    let x = G.x0, line = 0;
    for (const [s, kind, ln] of items) {
      if (ln !== line) { line = ln; x = G.x0; }
      const y = G.legendY[ln];
      if (kind === 'swatch') { ctx.fillStyle = 'hsl(290 25% 70%)'; ctx.fillRect(x, y - 11, 9, 12); ctx.fillRect(x + 11, y - 11, 9, 12); }
      else if (kind === 'bar') { ctx.fillStyle = C.ink; ctx.fillRect(x, y - 2, 20, 3); }
      else text(ctx, 'Δ', x + 9, y, `700 15px ${SANS}`, C.blue, 'center');
      text(ctx, s, x + 26, y, F.small, C.muted);
      x += tw(ctx, s, F.small) + 26 + (wide ? 22 : 14);
    }
  }
  // written, split by what happened to every byte
  const bx0 = G.x0, bw = G.x1 - G.x0, sc = bw / tot.written;
  const aB = ramp(t, M.TS + 2.4, 0.5);
  if (aB > 0) {
    ctx.globalAlpha = aB;
    if (wide) {
      text(ctx, 'written', G.lx, G.barY + 12, F.label, C.ink);
      text(ctx, kB(tot.written), G.lx, G.barY + 30, F.small, C.muted);
    } else text(ctx, `Written: ${kB(tot.written)}, and where every byte went`, G.x0, G.barY - 7, F.bold, C.ink);
    ctx.fillStyle = C.faint; rr(ctx, bx0, G.barY, bw, G.barH, 4); ctx.fill();
    let x = bx0;
    for (const s of M.segs) {
      const g = E.io(ramp(t, s.t, 1.0));
      const w = s.v * sc;
      if (g > 0) {
        if (s.key === 'stored') { ctx.fillStyle = s.color; ctx.fillRect(x, G.barY, w * g, G.barH); }
        else saved(ctx, x, G.barY, w * g, G.barH, s.color);
      }
      s.x = x; s.w = w;
      x += w;
    }
    // key with numbers
    M.segs.forEach((s, i) => {
      const a = ramp(t, s.t, 0.5);
      if (a <= 0) return;
      ctx.globalAlpha = aB * a;
      const kx = wide ? G.keyX[i] : G.keyX[i % 2];
      const ky = wide ? G.keyY : G.keyY + Math.floor(i / 2) * 38;
      if (s.key === 'stored') { ctx.fillStyle = s.color; ctx.fillRect(kx, ky - 12, 14, 14); } else saved(ctx, kx, ky - 12, 14, 14, s.color);
      text(ctx, s.name, kx + 20, ky, F.label, C.ink);
      text(ctx, `${kB(s.v)} · ${(100 * s.v / tot.written).toFixed(0)}%`, kx + 20, ky + (wide ? 19 : 17), F.small, C.ink);
      if (wide) text(ctx, s.sub, kx + 20, ky + 37, F.small, C.muted);
    });
  }
  // the zoom from the stored part of the bar to the record strip
  const aZ = ramp(t, M.TS + 11.6, 0.8);
  if (aZ > 0) {
    const st = M.segs[3];
    ctx.globalAlpha = aZ;
    ctx.fillStyle = 'rgba(38,57,47,0.06)';
    ctx.beginPath(); ctx.moveTo(st.x, G.barY + G.barH); ctx.lineTo(st.x + st.w, G.barY + G.barH); ctx.lineTo(G.x1, G.stripY); ctx.lineTo(G.x0, G.stripY); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(38,57,47,0.35)'; ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.moveTo(st.x, G.barY + G.barH); ctx.lineTo(G.x0, G.stripY); ctx.moveTo(st.x + st.w, G.barY + G.barH); ctx.lineTo(G.x1, G.stripY); ctx.stroke(); ctx.setLineDash([]);
    if (wide) {
      text(ctx, 'Packs', G.lx, G.stripY + 13, F.label, C.ink);
      text(ctx, `${M.records.length} records`, G.lx, G.stripY + 31, F.small, C.muted);
    } else text(ctx, `Packs: ${M.records.length} records, ${kB(tot.stored)}`, G.x0, G.stripY + G.stripH + 19, F.bold, C.ink);
  }
  const aC = ramp(t, M.TS + 14.2, 0.8);
  if (aC > 0) {
    ctx.globalAlpha = aC;
    const lines = wrap(ctx, CLOSING, F.close, wide ? 640 : L.W - 20);
    const y0 = G.closeY[Math.max(0, G.closeY.length - lines.length)] ?? G.closeY[0]; // bottom-aligned when it needs fewer lines
    lines.forEach((s, i) => text(ctx, s, L.W / 2, y0 + i * (G.closeY[1] - G.closeY[0]), F.close, C.ink, 'center'));
    if (!still) {
      const info = M.hlText || (wide ? 'Tap or hover a record in the Packs, or a version row, to trace what uses what.' : 'Tap a record or a version row to trace it.');
      const hintLines = wrap(ctx, info, M.hlText ? F.bold : F.small, L.W - 16);
      hintLines.slice(0, 2).forEach((s, i) => text(ctx, s, L.W / 2, G.hintY + i * 17 - (hintLines.length > 1 ? 8 : 0), M.hlText ? F.bold : F.small, M.hlText ? C.ink : C.muted, 'center'));
    }
  }
  ctx.globalAlpha = 1;
}

// highlight drawn over the final frame while tracing
function drawTrace(ctx, L, M, TM) {
  const hl = M.hl;
  if (!hl) return;
  const G = L.sum;
  ctx.globalAlpha = 1;
  const ring = (x, y, w, h, dashed) => {
    ctx.strokeStyle = C.ink; ctx.lineWidth = 2.2; ctx.setLineDash(dashed ? [3, 2] : []);
    rr(ctx, x - 1.5, y - 1.5, w + 3, h + 3, 3); ctx.stroke(); ctx.setLineDash([]);
  };
  if (hl.kind === 'rec') {
    const id = hl.id;
    M.recGeo.forEach(g => { if (g.rec.id === id) ring(g.x, G.stripY, g.w, G.stripH); });
    M.rowGeo.forEach((rg, vi) => {
      for (const pc of rg.pieces) {
        if (pc.p.id === id) ring(pc.x, rg.y, pc.w, rg.h);
        else if (TM.chain(pc.p.id).includes(id)) ring(pc.x, rg.y, pc.w, rg.h, true);
      }
      void vi;
    });
  } else {
    const v = TM.ver[hl.vi];
    const rg = M.rowGeo[hl.vi];
    ring(G.x0, rg.y, G.x1 - G.x0, rg.h);
    M.recGeo.forEach(g => {
      if (v.direct.has(g.rec.id)) ring(g.x, G.stripY, g.w, G.stripH);
      else if (v.bases.has(g.rec.id)) ring(g.x, G.stripY, g.w, G.stripH, true);
    });
  }
}

// which actors are lit while tracing (others are dimmed)
function applyDim(M, TM) {
  const hl = M.hl;
  for (const a of M.actors) {
    if (a.row == null && !a.rec) continue;
    if (!hl) { a.dim = 1; continue; }
    let lit;
    if (a.rec) lit = hl.kind === 'rec' ? a.rec.id === hl.id : (TM.ver[hl.vi].direct.has(a.rec.id) || TM.ver[hl.vi].bases.has(a.rec.id));
    else lit = hl.kind === 'rec' ? (a.id === hl.id || TM.chain(a.id).includes(hl.id)) : a.row === hl.vi;
    a.dim = lit ? 1 : 0.2;
  }
}

function frameAt(ctx, L, M, D, t, still = false) {
  ctx.globalAlpha = 1; ctx.fillStyle = C.surface; ctx.fillRect(0, 0, L.W, L.H);
  drawOpening(ctx, L, D, t);
  drawStage(ctx, L, M, D, t);
  for (const a of M.actors) {
    const p = a.tr.at(t);
    if (!p || p.a <= 0.003) continue;
    ctx.globalAlpha = 1;
    a.draw(ctx, p, t);
  }
  ctx.globalAlpha = 1;
  drawSummary(ctx, L, M, D, t, still);
}

function withRecords(M) {
  // tag record actors so tracing can dim them
  for (const r of M.records) {
    const a = M.actors.find(x => x.tr === r.tr && x.row == null);
    if (a) {
      a.rec = r;
      a.draw = (ctx, p) => { ctx.globalAlpha = p.a * (a.dim ?? 1); drawPiece(ctx, p, { ...r.info, isNew: false, delta: r.delta, form: r.delta ? 'delta' : 'full' }); };
    }
  }
  return M;
}

// --- the still final frame as SVG (the picture without JavaScript) ----------------

const SVG_KEYS = ['fillStyle', 'strokeStyle', 'lineWidth', 'globalAlpha', 'font', 'textAlign', 'textBaseline', '_dash', '_clip'];
const f2 = x => (Math.round(x * 100) / 100).toString();
const xmlEsc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const svgColor = c => String(c).replace(/hsl\((\S+) (\S+) (\S+)\)/, 'hsl($1, $2, $3)');
class SvgCtx {
  constructor() {
    Object.assign(this, { fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, globalAlpha: 1, font: `10px ${SANS}`, textAlign: 'left', textBaseline: 'alphabetic', _dash: [], _clip: null });
    this.body = []; this.defs = []; this.stack = []; this.d = ''; this.n = 0;
  }
  save() { this.stack.push(SVG_KEYS.map(k => this[k])); }
  restore() { const s = this.stack.pop(); if (s) SVG_KEYS.forEach((k, i) => { this[k] = s[i]; }); }
  setTransform() {}
  setLineDash(a) { this._dash = a; }
  beginPath() { this.d = ''; }
  moveTo(x, y) { this.d += `M${f2(x)} ${f2(y)}`; }
  lineTo(x, y) { this.d += `L${f2(x)} ${f2(y)}`; }
  closePath() { this.d += 'Z'; }
  rect(x, y, w, h) { this.d += `M${f2(x)} ${f2(y)}h${f2(w)}v${f2(h)}h${f2(-w)}Z`; }
  roundRect(x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    if (r <= 0.01) { this.rect(x, y, w, h); return; }
    const a = `A${f2(r)} ${f2(r)} 0 0 1 `;
    this.d += `M${f2(x + r)} ${f2(y)}H${f2(x + w - r)}${a}${f2(x + w)} ${f2(y + r)}V${f2(y + h - r)}${a}${f2(x + w - r)} ${f2(y + h)}H${f2(x + r)}${a}${f2(x)} ${f2(y + h - r)}V${f2(y + r)}${a}${f2(x + r)} ${f2(y)}Z`;
  }
  arc(x, y, r) { this.d += `M${f2(x - r)} ${f2(y)}a${f2(r)} ${f2(r)} 0 1 0 ${f2(2 * r)} 0a${f2(r)} ${f2(r)} 0 1 0 ${f2(-2 * r)} 0`; }
  _common() {
    let s = '';
    if (this.globalAlpha < 0.999) s += ` opacity="${f2(this.globalAlpha)}"`;
    if (this._clip) s += ` clip-path="url(#${this._clip})"`;
    return s;
  }
  _push(el) { if (this.globalAlpha > 0.003) this.body.push(el); }
  fill() { if (this.d) this._push(`<path d="${this.d}" fill="${svgColor(this.fillStyle)}"${this._common()}/>`); }
  stroke() {
    if (!this.d) return;
    const dash = this._dash.length ? ` stroke-dasharray="${this._dash.join(' ')}"` : '';
    this._push(`<path d="${this.d}" fill="none" stroke="${svgColor(this.strokeStyle)}" stroke-width="${f2(this.lineWidth)}"${dash}${this._common()}/>`);
  }
  fillRect(x, y, w, h) { this._push(`<rect x="${f2(x)}" y="${f2(y)}" width="${f2(w)}" height="${f2(h)}" fill="${svgColor(this.fillStyle)}"${this._common()}/>`); }
  strokeRect(x, y, w, h) { const d = this.d; this.beginPath(); this.rect(x, y, w, h); this.stroke(); this.d = d; }
  clip() { const id = `c${this.n++}`; this.defs.push(`<clipPath id="${id}"><path d="${this.d}"/></clipPath>`); this._clip = id; }
  _font() {
    const m = this.font.match(/^(\d+)\s+(\d+(?:\.\d+)?)px\s+(.*)$/);
    return m ? { weight: m[1], size: +m[2], family: m[3] } : { weight: '400', size: 12, family: SANS };
  }
  measureText(s) {
    const f = this._font();
    const em = /mono/i.test(f.family) ? 0.6 : /Fraunces/.test(f.family) ? 0.5 : +f.weight >= 700 ? 0.56 : 0.53;
    return { width: [...String(s)].reduce((a, ch) => a + (ch === ' ' ? 0.27 : /[il.,·:'|]/.test(ch) ? 0.28 : /[mwMW]/.test(ch) ? 0.85 : /[A-Z0-9]/.test(ch) ? em * 1.15 : em), 0) * f.size };
  }
  fillText(s, x, y) {
    const f = this._font();
    const anchor = this.textAlign === 'center' ? 'middle' : this.textAlign === 'right' ? 'end' : 'start';
    const base = this.textBaseline === 'middle' ? ' dominant-baseline="central"' : '';
    this._push(`<text x="${f2(x)}" y="${f2(y)}" font-family="${xmlEsc(f.family.replace(/"/g, "'"))}" font-size="${f.size}" font-weight="${f.weight}" fill="${svgColor(this.fillStyle)}" text-anchor="${anchor}"${base}${this._common()}>${xmlEsc(s)}</text>`);
  }
  toString(W, H, title) {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${xmlEsc(title)}">\n<title>${xmlEsc(title)}</title>\n<defs>${this.defs.join('')}</defs>\n${this.body.join('\n')}\n</svg>\n`;
  }
}

// svgFrame() is the final frame of the wide layout; svgFrame('tall', 42) any other frame.
// hl ({kind: 'rec', id} or {kind: 'ver', vi}) draws a traced final frame.
export function svgFrame(name = 'wide', t = null, hl = null) {
  const L = name === 'wide' ? wideLayout() : tallLayout(), M = withRecords(build(DATA, L)), ctx = new SvgCtx();
  const TM = traceModel(DATA);
  M.hl = hl;
  if (hl) M.hlText = 'tracing';
  applyDim(M, TM);
  frameAt(ctx, L, M, DATA, t ?? M.Tend, t == null && !hl);
  if (hl) drawTrace(ctx, L, M, TM);
  return ctx.toString(L.W, L.H, `Six saves of one notes project stored by LayerFS: each version built from shared records, and where every written byte went. ${CLOSING}`);
}

// --- the moving figure -------------------------------------------------------------

const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="mc-icon-play" d="M8 5.5v13l11-6.5z"/><path class="mc-icon-pause" d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>';

function el(tag, cls, attrs = {}, html = '') {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (html) n.innerHTML = html;
  return n;
}

async function mount(img) {
  const D = DATA;
  const fig = el('figure', 'mc');
  const stage = el('div', 'mc-stage');
  const canvas = el('canvas', 'mc-canvas', { role: 'img', 'aria-label': img.alt || 'The storage machine' });
  const hits = el('div', 'mc-hits', { role: 'group', 'aria-label': 'Trace a record or a version' });
  hits.hidden = true;
  const big = el('button', 'mc-bigplay', { type: 'button', 'aria-label': 'Play the animation' }, '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>');
  stage.append(canvas, hits, big);
  const sub = el('p', 'mc-sub', { 'aria-live': 'polite' });
  const controls = el('div', 'mc-controls');
  const playBtn = el('button', 'mc-play', { type: 'button' }, `${PLAY}<span>Play</span>`);
  const scrub = el('div', 'mc-scrub');
  const range = el('input', 'mc-range', { type: 'range', min: '0', max: '100', step: '0.01', value: '0', 'aria-label': 'Timeline' });
  const ticks = el('div', 'mc-ticks', { 'aria-hidden': 'true' });
  scrub.append(range, ticks);
  const timeEl = el('span', 'mc-time', { 'aria-hidden': 'true' }, '0:00');
  const speed = el('div', 'mc-speed', { role: 'group', 'aria-label': 'Speed' },
    [0.5, 1, 2].map(r => `<button type="button" data-rate="${r}" aria-pressed="${r === 1}">${r}×</button>`).join(''));
  controls.append(playBtn, scrub, timeEl, speed);
  const chapNav = el('nav', 'mc-chapters', { 'aria-label': 'Jump to a save' });
  const cap = el('figcaption', 'mc-foot', {}, 'Real saves of one notes project, run through a model of LayerFS (its 128 KiB cutoff, Gear chunker, zstd and delta records). <a href="#where-the-numbers-come-from">Where the numbers come from</a>.');
  fig.append(stage, sub, controls, chapNav, cap);
  (img.closest('p') ?? img).replaceWith(fig);

  const ctx = canvas.getContext('2d');
  const RM = matchMedia('(prefers-reduced-motion: reduce)');
  try { await Promise.all([`700 15px ${SANS}`, `500 14px ${SANS}`, `600 22px ${SERIF}`].map(f => document.fonts.load(f))); } catch { /* draw with fallbacks */ }

  const TM = traceModel(D);
  let L = null, M = null, scale = 1, dpr = 1;
  const S = { t: 0, playing: false, rate: 1, last: 0, pin: null, hover: null };

  function buildHits() {
    hits.innerHTML = '';
    const G = L.sum, pct = (x, W) => `${(100 * x / W).toFixed(3)}%`;
    const place = (b, x, y, w, h) => { Object.assign(b.style, { left: pct(x, L.W), top: pct(y, L.H), width: pct(w, L.W), height: pct(h, L.H) }); };
    D.versions.forEach((v, vi) => {
      const ids = TM.ver[vi];
      const b = el('button', 'mc-hit', { type: 'button', 'data-kind': 'ver', 'data-i': String(vi),
        'aria-label': `Version ${vi + 1}, ${v.title}: ${ids.direct.size} records${ids.bases.size ? `, plus ${ids.bases.size} base record${ids.bases.size > 1 ? 's' : ''} its changes are read against` : ''}` });
      const y = G.y0 + vi * G.pitch;
      if (L.name === 'wide') place(b, 4, y - 8, G.x1 - 4, G.h + 12); else place(b, 0, y - 18, L.W, G.h + 22);
      hits.append(b);
    });
    M.recGeo.forEach((g, i) => {
      const r = TM.rec.get(g.rec.id);
      const users = TM.ver.map((v, vi) => (v.direct.has(r.id) ? vi + 1 : null)).filter(Boolean);
      const via = TM.ver.map((v, vi) => (v.bases.has(r.id) ? vi + 1 : null)).filter(Boolean);
      const how = r.form === 'delta' ? `as changes, ${nB(r.stored)} for a ${nB(r.len)} piece` : `compressed, ${nB(r.stored)} for a ${nB(r.len)} piece`;
      const b = el('button', 'mc-hit', { type: 'button', 'data-kind': 'rec', 'data-i': String(i),
        'aria-label': `Record ${i + 1} of ${M.recGeo.length}: stored by save ${r.save + 1} ${how}; used by version${users.length > 1 ? 's' : ''} ${users.join(', ')}${via.length ? `; base for version${via.length > 1 ? 's' : ''} ${via.join(', ')}` : ''}` });
      place(b, g.x - 0.75, G.stripY - 6, g.w + 1.5, G.stripH + 12);
      hits.append(b);
    });
  }

  function setup() {
    const cssW = stage.clientWidth;
    const want = cssW < 720 ? 'tall' : 'wide';
    if (!L || L.name !== want) {
      L = want === 'wide' ? wideLayout() : tallLayout();
      M = withRecords(build(D, L));
      range.max = M.Tend.toFixed(2);
      ticks.innerHTML = M.chapters.map(c => `<span style="left:${(100 * c.t / M.Tend).toFixed(3)}%"></span>`).join('');
      chapNav.innerHTML = M.chapters.map((c, i) => `<button type="button" data-i="${i}" aria-label="${c.key === 'All' ? 'All six saves together' : `Save ${c.key}: ${c.label}`}"><b>${c.key}</b><span>${c.label}</span></button>`).join('');
      buildHits();
      lastChap = -1;
    }
    dpr = Math.min(2.5, window.devicePixelRatio || 1);
    // the tall layout is not drawn wider than 360 CSS px, so it fits one screen
    const w = L.name === 'tall' ? Math.min(cssW, 360) : cssW;
    scale = w / L.W;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${(L.H * scale).toFixed(1)}px`;
    hits.style.width = `${w}px`; hits.style.height = canvas.style.height;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(L.H * scale * dpr);
    draw();
  }

  let lastSub = null, lastChap = -1;
  const atEnd = () => S.t >= M.Tend - 0.01;
  function draw() {
    const t = S.t;
    const hlKey = atEnd() ? (S.hover ?? S.pin) : null;
    M.hl = null; M.hlText = '';
    if (hlKey) {
      const [kind, i] = hlKey.split(':'), n = +i;
      if (kind === 'ver') {
        const v = TM.ver[n];
        M.hl = { kind, vi: n };
        M.hlText = `Version ${n + 1} is rebuilt from ${v.direct.size} records${v.bases.size ? ` and ${v.bases.size} base${v.bases.size > 1 ? 's' : ''} (dashed) its changes are read against` : ''}.`;
      } else {
        const r = M.recGeo[n].rec, tr = TM.rec.get(r.id);
        const users = TM.ver.map((v, vi) => (v.direct.has(r.id) ? vi + 1 : null)).filter(Boolean);
        const via = TM.ver.map((v, vi) => (v.bases.has(r.id) ? vi + 1 : null)).filter(Boolean);
        M.hl = { kind, id: r.id };
        M.hlText = `Record ${n + 1}, stored by save ${tr.save + 1} ${tr.form === 'delta' ? 'as changes' : 'compressed'} (${nB(tr.stored)}): in version${users.length > 1 ? 's' : ''} ${users.join(', ')}${via.length ? `; base for ${via.join(', ')} (dashed)` : ''}.`;
      }
    }
    applyDim(M, TM);
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
    frameAt(ctx, L, M, D, t);
    if (M.hl) drawTrace(ctx, L, M, TM);
    // subtitle
    let s = M.subs[0];
    for (const x of M.subs) if (x.t <= t + 1e-6) s = x;
    if (s !== lastSub) {
      lastSub = s;
      sub.textContent = s.s;
    }
    // controls
    range.value = t.toFixed(2);
    range.style.setProperty('--fill', `${(100 * t / M.Tend).toFixed(2)}%`);
    const sec = Math.floor(t);
    timeEl.textContent = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
    let ci = -1;
    M.chapters.forEach((c, i) => { if (c.t <= t + 1e-6) ci = i; });
    if (ci !== lastChap) {
      lastChap = ci;
      chapNav.querySelectorAll('button').forEach((b, i) => (i === ci ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')));
    }
    big.hidden = t > 0 || S.playing;
    const showHits = atEnd() && !S.playing;
    if (hits.hidden === showHits) hits.hidden = !showHits;
  }

  function frame(now) {
    if (!S.playing) return;
    const dt = Math.min(0.1, (now - S.last) / 1000);
    S.last = now;
    S.t = Math.min(M.Tend, S.t + dt * S.rate);
    if (S.t >= M.Tend) pause();
    draw();
    if (S.playing) requestAnimationFrame(frame);
  }
  function play() {
    if (RM.matches) { stepChapter(); return; }
    if (atEnd()) S.t = 0;
    S.pin = null; S.hover = null;
    S.playing = true; S.last = performance.now();
    playBtn.dataset.state = 'playing'; playBtn.querySelector('span').textContent = 'Pause';
    requestAnimationFrame(frame);
    draw();
  }
  function pause() {
    S.playing = false;
    playBtn.dataset.state = 'paused';
    playBtn.querySelector('span').textContent = RM.matches ? (atEnd() ? 'Restart' : 'Next') : atEnd() ? 'Replay' : 'Play';
  }
  // reduced motion: Play steps from one still beat (the end of a save) to the next
  const endOf = i => M.chapters[i].end ?? (M.chapters[i + 1] ? M.chapters[i + 1].t - 0.05 : M.Tend);
  function stepChapter() {
    let ci = -1;
    M.chapters.forEach((c, i) => { if (endOf(i) <= S.t + 0.01) ci = i; });
    S.t = atEnd() ? 0 : endOf(Math.min(M.chapters.length - 1, ci + 1));
    pause();
    draw();
  }

  playBtn.addEventListener('click', () => (S.playing ? pause() : play()));
  big.addEventListener('click', () => { play(); playBtn.focus(); });
  range.addEventListener('input', () => { S.t = parseFloat(range.value); if (!atEnd()) S.pin = null; draw(); if (!S.playing) pause(); });
  speed.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    S.rate = parseFloat(b.dataset.rate);
    speed.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  });
  chapNav.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    const i = +b.dataset.i;
    if (RM.matches) { S.t = endOf(i); pause(); draw(); return; }
    S.t = M.chapters[i].t + 0.001;
    draw();
    if (!S.playing) play();
  });
  canvas.addEventListener('click', () => { if (atEnd() && !S.playing) { S.pin = null; draw(); return; } S.playing ? pause() : play(); });
  // tracing on the final frame: hover, focus or tap a version row or a record
  const keyOf = b => `${b.dataset.kind}:${b.dataset.i}`;
  hits.addEventListener('pointerover', e => { const b = e.target.closest('.mc-hit'); if (b && e.pointerType === 'mouse') { S.hover = keyOf(b); draw(); } });
  hits.addEventListener('pointerout', e => { const b = e.target.closest('.mc-hit'); if (b && e.pointerType === 'mouse') { S.hover = null; draw(); } });
  hits.addEventListener('focusin', e => { const b = e.target.closest('.mc-hit'); if (b) { S.hover = keyOf(b); draw(); } });
  hits.addEventListener('focusout', () => { S.hover = null; draw(); });
  hits.addEventListener('click', e => {
    const b = e.target.closest('.mc-hit');
    if (!b) { S.pin = null; draw(); return; }
    const k = keyOf(b);
    S.pin = S.pin === k ? null : k;
    hits.querySelectorAll('.mc-hit').forEach(x => x.setAttribute('aria-pressed', String(keyOf(x) === S.pin)));
    draw();
  });
  hits.addEventListener('keydown', e => { if (e.key === 'Escape') { S.pin = null; S.hover = null; draw(); } });
  const applyRM = () => {
    speed.hidden = RM.matches;
    if (S.playing) pause();
    pause();
  };
  setup();
  RM.addEventListener('change', applyRM);
  applyRM();
  new ResizeObserver(() => setup()).observe(stage);
  addEventListener('resize', () => setup());
  document.addEventListener('visibilitychange', () => { S.last = performance.now(); });
  fig.mcSeek = x => { S.t = x; pause(); draw(); };
}

if (typeof document !== 'undefined') {
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = new URL('machine.css', import.meta.url).href;
  document.head.append(css);
  for (const img of document.querySelectorAll('img[data-live="machine"]')) mount(img);
}
