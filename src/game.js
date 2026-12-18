/* ================= game client ================= */
const $ = id => document.getElementById(id);
const canvas = $('board'), ctx = canvas.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const TAU = Math.PI * 2, INTRO = 420, LW = 0.15;
let lwNow = LW;                                       // the pen for this page: never a hairline on a big grid, never a club on a small one
/* ---------- papers: each rank comes with a paper of its own, the card the arrows are cut from. It changes how they
   look, never the puzzle. (Saved under the old pen names, so nobody loses the one they picked.) ---------- */
const PENS = [
  { id: 'drawing', name: 'Drawing pen', what: 'The pen the book was drawn with' },
  { id: 'ball', name: 'Ballpoint', what: 'A finer line, a blob where it starts' },
  { id: 'liner', name: 'Fine liner', what: 'Thin and even, with open heads' },
  { id: 'fountain', name: 'Fountain pen', what: 'A small nib: thin across, thicker down' },
  { id: 'ruling', name: 'Ruling pen', what: 'Square corners, long sharp heads' },
  { id: 'burin', name: 'Burin', what: 'Every line cut as a groove' },
  { id: 'broad', name: 'Broad nib', what: 'A wide nib, held almost flat' },
  { id: 'brush', name: 'Brush', what: 'Goes down fine, swells to the head' },
];                                                    // PENS[i] comes with RANKS[i]
const PEN_INK = {
  drawing: { w: 1, r: 0.34, head: headDraft, dot: dotRound },
  ball: { w: 0.72, r: 0.3, head: headSmall, dot: dotBlob },
  liner: { w: 0.58, r: 0.24, head: headOpen, open: true, dot: dotRing, ring: 0.85 },
  fountain: { w: 1, r: 0.34, head: headDraft, dot: dotPool, nib: [1.55, 0.7, -25] },
  ruling: { w: 0.85, r: 0.015, head: headLong, dot: dotTick, ring: 1, cap: 'butt', join: 'miter' },
  burin: { w: 1.55, r: 0.34, head: headDraft, dot: dotRingL, ring: 0.42, groove: 0.36 },
  broad: { w: 1, r: 0.3, head: headWedge, dot: null, nib: [2.6, 0.55, -12] },
  brush: { w: 1.35, r: 0.42, head: headBrush, dot: null, taper: true },
};
let drops = [];                                         // ink flicked off the edge of the sheet by arrows leaving it
let manyInk = true, inkBold = 1;                        // trial switches for the ink look
const STRIP_W = 0.5;                                    // (paper strips: kept for a later trial, not used by any pen)
let PEN = PEN_INK.drawing;
function usePen(id) { PEN = PEN_INK[id] || PEN_INK.drawing; }
const pensOpen = () => (typeof rankOf === 'function' ? rankOf(starsAll()).i : 0) + 1;
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const rgb = c => 'rgb(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ')';
const blend = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const WHITE = [255, 255, 255], RED = hex('#DD4A2C'), HI_CSS = 'rgb(255,226,90)', HI = [255, 226, 90];

/* ---------- inks: one per chapter, on notebook paper ---------- */
const THEMES = {
  black:   { paper: '#F3EFE6', card: '#FBF8F1', ink: '#1B1B1F' },
  blue:    { paper: '#F1EFE9', card: '#FAF8F3', ink: '#1F3C92' },
  teal:    { paper: '#EFF0EA', card: '#F8F9F5', ink: '#0F5A60' },
  oxblood: { paper: '#F4EEE6', card: '#FCF8F2', ink: '#74202C' },
  sepia:   { paper: '#F4EDDF', card: '#FCF7EC', ink: '#5A3A1C' },
  forest:  { paper: '#F0EFE6', card: '#F9F8F1', ink: '#1C4A38' },
  night:   { paper: '#1D1E24', card: '#292A31', ink: '#EFE9DC', dark: true },
  violet:  { paper: '#F2EEEA', card: '#FBF8F5', ink: '#48297A' },
  kraft:     { paper: '#CFB48D', card: '#E2CBA8', ink: '#2F1D0E', grain: 0.1 },                 // brown card
  blueprint: { paper: '#17365F', card: '#21467A', ink: '#E7F0FC', dark: true, grid: true },    // white line on blue
  chalk:     { paper: '#26332E', card: '#31413A', ink: '#F0ECDF', dark: true, grid: true },    // a blackboard
};
const THEME_KEYS = Object.keys(THEMES);
/* the colours of card the arrows are cut from, for each paper. Neighbours never share one. */
const STRIPS = {
  black: ['#E4572E', '#2D7DD2', '#F2A541', '#3BA86B', '#7B61B8', '#2A2D34'], blue: ['#1F3C92', '#3E8ED0', '#F2B134', '#E5685A', '#4FAE9A', '#9B6FC6'],
  teal: ['#0F5A60', '#2A9D8F', '#E9C46A', '#F4A261', '#E76F51', '#3D5A80'], oxblood: ['#74202C', '#C8443A', '#E38B2F', '#C9A26B', '#6D597A', '#355070'],
  sepia: ['#5A3A1C', '#B0613A', '#D99A4E', '#6B8F71', '#B5838D', '#3D5A80'], forest: ['#1C4A38', '#E9A23B', '#4A6FA5', '#C9625F', '#8DBF62', '#8A6BB8'],
  night: ['#F2D16B', '#7FB7E6', '#F08A7E', '#8FD6A8', '#C3A6F0', '#EFE9DC'], violet: ['#48297A', '#8E5BD8', '#E08DBD', '#F2B65C', '#4FB0A9', '#2E3A87'],
  kraft: ['#2F1D0E', '#A8402D', '#2F5D8A', '#C9762B', '#4E7F52', '#7A4E8C'], blueprint: ['#F2F7FF', '#8EC5FF', '#FFD27A', '#FF9E8A', '#9FE3C1', '#C9B6FF'],
  chalk: ['#F0ECDF', '#F6C9A0', '#A8D8EA', '#F7E58B', '#C8E6A0', '#F2A7B6'],
};
for (const k of THEME_KEYS) {
  const t = THEMES[k];
  t.paperC = hex(t.paper); t.cardC = hex(t.card); t.inkC = hex(t.ink);
  t.boardC = t.dark ? blend(t.paperC, WHITE, 0.045) : blend(t.paperC, WHITE, 0.55);     // the lighter area the puzzle is drawn on
  t.frameC = blend(t.paperC, t.inkC, 0.4); t.dotC = blend(t.boardC, t.inkC, 0.27); t.softC = blend(t.paperC, t.inkC, 0.52);
  t.pageDot = rgb(blend(t.paperC, t.inkC, t.dark ? 0.2 : 0.15));
  t.stripC = (STRIPS[k] || STRIPS.black).map(hex);
  { const L2 = q => 0.3 * q[0] + 0.59 * q[1] + 0.11 * q[2], b0 = L2(t.boardC), keep = t.stripC.filter(q => Math.abs(L2(q) - b0) > 42);      // no strip the colour of its own paper
    if (keep.length >= 4) t.stripC = keep; } t.shadow = t.dark ? 'rgba(0,0,0,0.45)' : 'rgba(58,40,16,0.22)';
}
let theme = THEMES.black, paperKey = '', grain = '';
function setTheme(k) {
  theme = THEMES[k] || THEMES.black;
  const st = document.documentElement.style, i = theme.inkC;
  st.setProperty('--paper', theme.paper); st.setProperty('--card', theme.card); st.setProperty('--ink', theme.ink);
  st.setProperty('--soft', rgb(theme.softC));
  st.setProperty('--line', 'rgba(' + i[0] + ',' + i[1] + ',' + i[2] + ',' + (theme.dark ? 0.28 : 0.2) + ')');
  st.colorScheme = theme.dark ? 'dark' : 'light';
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = theme.paper;
  paperKey = '';
}
/* The page behind the canvas: paper grain, and a dot grid that stays lined up with the board as it moves. */
function paperTile() {
  const n = 180, c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = c.height = n;
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 1500; i++) {
    x.fillStyle = rnd() < 0.6 ? 'rgba(70,52,22,' + (0.016 + rnd() * 0.03) + ')' : 'rgba(255,255,255,' + (0.04 + rnd() * 0.08) + ')';
    x.fillRect(rnd() * n, rnd() * n, 1 + rnd() * 2.4, 0.6 + rnd() * 0.5);
  }
  try { return c.toDataURL('image/png'); } catch (e) { return ''; }
}
function syncPaper() {
  const S = cam.s, key = theme.paper + '|' + S.toFixed(2) + '|' + cam.x.toFixed(1) + '|' + cam.y.toFixed(1);
  if (key === paperKey) return;
  paperKey = key;
  if (!grain) grain = paperTile() || 'none';
  const r = clamp(S * 0.05, 0.7, 1.7), st = $('paper').style, d = theme.pageDot;
  if (PEN.finish) { st.backgroundImage = grain === 'none' ? 'none' : 'url(' + grain + ')'; st.backgroundSize = '180px 180px'; st.backgroundPosition = '0 0'; return; }
  st.backgroundImage = (grain === 'none' ? 'none' : 'url(' + grain + ')') + ', radial-gradient(circle, ' + d + ' 0, ' + d + ' ' + r.toFixed(2) + 'px, transparent ' + (r + 0.7).toFixed(2) + 'px)';
  st.backgroundSize = '180px 180px, ' + S + 'px ' + S + 'px';
  st.backgroundPosition = '0 0, ' + cam.x + 'px ' + cam.y + 'px';
}

/* ---------- saved progress ---------- */
const KEY = 'one-way-out-v2', OLD_KEY = 'one-way-out-v1';
const fresh = () => ({ v: 3, best: 1, level: 1, stars: {}, pics: {}, blocks: {}, block: 1, blockBest: 1, last: 'flat', sound: true, buzz: true, hearts: true, seen: {}, run: null, dailyRun: null,
                       daily: { date: '', tier: 0, stars: 0, ms: 0 }, streak: 0, lastDaily: '' });
let save = fresh();
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };
function loadSave(hot) {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
  if (!s) {
    try {
      const o = JSON.parse(localStorage.getItem(OLD_KEY) || 'null');
      if (o) s = { v: 3, best: o.best | 0, level: o.level | 0, sound: o.sound !== false, buzz: o.buzz !== false, hearts: o.hearts !== false };
    } catch (e) {}
  }
  if (s && (s.v | 0) < 3) {                              // the Ricochet chapter now sits at 21-30; what was 21 and up moves ten on
    const st = {};
    for (const k in s.stars || {}) st[+k > 20 ? +k + 10 : +k] = s.stars[k];
    s.stars = st;
    if ((s.best | 0) > 20) { s.best = (s.best | 0) + 10; s.level = 21; s.news = 1; }
    s.run = null; s.dailyRun = null; s.v = 3;
  }
  save = Object.assign(fresh(), s || {}, hot && hot.v === 3 ? hot : {});
  save.best = clamp(save.best | 0, 1, 99999); save.level = clamp(save.level | 0, 1, save.best);
  if (!save.stars || typeof save.stars !== 'object') save.stars = {};
  if (!save.seen || typeof save.seen !== 'object') save.seen = {};
  if (!save.pics || typeof save.pics !== 'object') save.pics = {};
  if (!save.blocks || typeof save.blocks !== 'object') save.blocks = {};
  save.blockBest = clamp(save.blockBest | 0, 1, 9999); save.block = clamp(save.block | 0, 1, Math.max(save.blockBest, 10));
  if (!save.daily || typeof save.daily !== 'object') save.daily = fresh().daily;
}
const two = n => String(n).padStart(2, '0');
const dayKey = d => d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate());
const today = () => dayKey(new Date());
const dayBefore = k => { const d = new Date(k + 'T12:00:00'); d.setDate(d.getDate() - 1); return dayKey(d); };
const dateNum = k => +k.replace(/-/g, '');
const dayLabel = k => new Date(k + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
const liveStreak = () => (save.lastDaily === today() || save.lastDaily === dayBefore(today()) ? save.streak | 0 : 0);
const clock = ms => { const s = Math.max(1, Math.round(ms / 1000)); return Math.floor(s / 60) + ':' + two(s % 60); };

/* ---------- sound and touch feedback ---------- */
let ac = null, master = null, noise = null;
function audio() {
  if (!save.sound) return null;
  try {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ac = new AC(); master = ac.createGain(); master.gain.value = 0.9; master.connect(ac.destination);
    }
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    return ac;
  } catch (e) { return null; }
}
function blip(freq, at, dur, type, vol, slideTo) {
  const a = audio(); if (!a) return;
  try {
    const t = a.currentTime + at, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.03);
  } catch (e) {}
}
function whoosh(vol) {
  const a = audio(); if (!a) return;
  try {
    if (!noise) {
      noise = a.createBuffer(1, Math.floor(a.sampleRate * 0.3), a.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const t = a.currentTime, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = noise; f.type = 'bandpass'; f.Q.value = 0.8;
    f.frequency.setValueAtTime(600, t); f.frequency.exponentialRampToValueAtTime(3400, t + 0.2);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
    s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + 0.27);
  } catch (e) {}
}
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const note = s => 330 * Math.pow(2, s / 12);
const sfx = {
  go(n) { const f = note(SCALE[Math.min(n, SCALE.length - 1)]); blip(f, 0, 0.17, 'triangle', 0.2); blip(f * 2, 0, 0.09, 'sine', 0.05); whoosh(0.05); },
  thud(at) { blip(160, at, 0.2, 'sine', 0.42, 55); blip(92, at, 0.06, 'square', 0.05); },
  lift(at) { blip(note(7), at, 0.14, 'sine', 0.16); blip(note(14), at + 0.08, 0.22, 'sine', 0.16); },
  tick() { blip(1240, 0, 0.05, 'square', 0.035); },
  late() { blip(196, 0, 0.16, 'sawtooth', 0.11); blip(147, 0.14, 0.3, 'sawtooth', 0.11); },
  star(i) { blip(note(12 + [0, 4, 7][i]), 0, 0.26, 'triangle', 0.17); },
  win() { [0, 4, 7, 12].forEach((s, i) => blip(392 * Math.pow(2, s / 12), i * 0.09, 0.3, 'triangle', 0.16)); },
  lose() { blip(233, 0, 0.26, 'triangle', 0.18); blip(175, 0.2, 0.42, 'triangle', 0.18); },
};
function buzz(p) { if (!save.buzz) return; try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }

/* ---------- state ---------- */
let L = null, arrows = [], gates = [], occ = null, popAt = null;
let total = 0, left = 0, hearts = 3, mistakes = 0, moves = 0, lateList = [];
let mode = 'level', current = 1, runId = '';
let combo = 0, lastGo = 0, over = false, playFrom = 0, banked = 0, epoch = 0;
let W = 0, H = 0, dpr = 1, view = { x0: 18, y0: 90, x1: 300, y1: 500 };
const cam = { s: 30, x: 0, y: 0, fit: 30, max: 56, anim: null };
let VS = { S: 30, X: 0, Y: 0, dpr: 1 };
let hintWay = null;                                     // the end a hinted two-headed arrow should leave by, where that matters
let pressed = -1, hint = -1, hintFrom = 0, animUntil = 0, raf = 0, shakeAt = -1e9, shakeDir = 0, winAt = -1, frameNo = 0, marks = [];
let pull = null, bestPull = 0, holdT = 0, lead = 0, turning = false, pressAt = 0;
let hist = [], L_board = null;
const goldNow = () => (S3 ? S3.gold || null : L && L.kind === 'rescue' ? L : null);       // the gold arrow being freed, on a page or a block
let rush = null, zen = null;                          // the two endless modes, while one is being played
const endless = () => mode === 'rush' || mode === 'zen';                                         // moves that can be taken back on pages where the order matters
const goldC = () => (theme.dark ? hex('#EBC15A') : hex('#B9861A'));      // the gold arrow's ink
const playMs = () => banked + (playFrom ? performance.now() - playFrom : 0);
const onBoard = A => A.state === 'idle' || A.state === 'bump';

/* ---------- geometry ---------- */
function stemInto(p, P, rr) {
  const R = rr === undefined ? 0.34 : rr;
  const n = P.length;
  p.moveTo(P[0].x, P[0].y);
  for (let i = 1; i < n - 1; i++) {
    const d1 = Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y) * (i === 1 ? 1 : 0.5);
    const d2 = Math.hypot(P[i + 1].x - P[i].x, P[i + 1].y - P[i].y) * (i === n - 2 ? 1 : 0.5);
    p.arcTo(P[i].x, P[i].y, P[i + 1].x, P[i + 1].y, Math.min(R, d1, d2));
  }
  p.lineTo(P[n - 1].x, P[n - 1].y);
}
/* the arrowhead belongs to the pen in use */
function headInto(p, x, y, ux, uy) { PEN.head(p, x, y, ux, uy); }
function headSmall(p, x, y, ux, uy) {                // ballpoint: a small plain triangle
  p.moveTo(x + ux * 0.4, y + uy * 0.4);
  p.lineTo(x - ux * 0.04 - uy * 0.17, y - uy * 0.04 + ux * 0.17);
  p.lineTo(x - ux * 0.04 + uy * 0.17, y - uy * 0.04 - ux * 0.17);
  p.closePath();
}
function headOpen(p, x, y, ux, uy) {                 // fine liner: the line runs on into an open chevron
  p.moveTo(x, y); p.lineTo(x + ux * 0.42, y + uy * 0.42);
  p.moveTo(x + ux * 0.14 - uy * 0.2, y + uy * 0.14 + ux * 0.2);
  p.lineTo(x + ux * 0.42, y + uy * 0.42);
  p.lineTo(x + ux * 0.14 + uy * 0.2, y + uy * 0.14 - ux * 0.2);
}
function headLong(p, x, y, ux, uy) {                 // ruling pen: a long, narrow, drafted head
  p.moveTo(x + ux * 0.56, y + uy * 0.56);
  p.lineTo(x - ux * 0.16 - uy * 0.14, y - uy * 0.16 + ux * 0.14);
  p.lineTo(x - ux * 0.1, y - uy * 0.1);
  p.lineTo(x - ux * 0.16 + uy * 0.14, y - uy * 0.16 - ux * 0.14);
  p.closePath();
}
function headWedge(p, x, y, ux, uy) {                // broad nib: a broad wedge, wide enough to sit on a thick down-stroke
  p.moveTo(x + ux * 0.54, y + uy * 0.54);
  p.lineTo(x - ux * 0.1 - uy * 0.26, y - uy * 0.1 + ux * 0.26);
  p.lineTo(x + ux * 0.06, y + uy * 0.06);
  p.lineTo(x - ux * 0.1 + uy * 0.26, y - uy * 0.1 - ux * 0.26);
  p.closePath();
}
function headBrush(p, x, y, ux, uy) {                // brush: a full, soft-shouldered head
  p.moveTo(x + ux * 0.5, y + uy * 0.5);
  p.quadraticCurveTo(x + ux * 0.1 - uy * 0.26, y + uy * 0.1 + ux * 0.26, x - ux * 0.1 - uy * 0.25, y - uy * 0.1 + ux * 0.25);
  p.lineTo(x + ux * 0.08, y + uy * 0.08);
  p.lineTo(x - ux * 0.1 + uy * 0.25, y - uy * 0.1 - ux * 0.25);
  p.quadraticCurveTo(x + ux * 0.1 + uy * 0.26, y + uy * 0.1 - ux * 0.26, x + ux * 0.5, y + uy * 0.5);
  p.closePath();
}
/* where the pen touched down; (tx, ty) is the way the line sets off */
function dotRound(p, x, y) { p.moveTo(x + 0.105, y); p.arc(x, y, 0.105, 0, TAU); }
function dotBlob(p, x, y, tx, ty) { const m = Math.hypot(tx, ty) || 1; p.moveTo(x + 0.13, y); p.arc(x - (tx / m) * 0.02, y - (ty / m) * 0.02, 0.13, 0, TAU); }
function dotRing(p, x, y) { p.moveTo(x + 0.12, y); p.arc(x, y, 0.12, 0, TAU); }
function dotRingL(p, x, y) { p.moveTo(x + 0.15, y); p.arc(x, y, 0.15, 0, TAU); }
function dotPool(p, x, y) { p.moveTo(x + 0.12, y); p.arc(x, y, 0.12, 0, TAU); }
function dotTick(p, x, y, tx, ty) { const m = Math.hypot(tx, ty) || 1, ux = tx / m, uy = ty / m; p.moveTo(x - uy * 0.2, y + ux * 0.2); p.lineTo(x + uy * 0.2, y - ux * 0.2); }
/* the head of a paper arrow: a broad point cut from the same strip */
function headStrip(p, x, y, ux, uy) {
  const px = -uy, py = ux;
  p.moveTo(x + ux * 0.47, y + uy * 0.47);
  p.lineTo(x - ux * 0.12 + px * 0.38, y - uy * 0.12 + py * 0.38);
  p.lineTo(x - ux * 0.12 - px * 0.38, y - uy * 0.12 - py * 0.38);
  p.closePath();
}
/* a drafted arrowhead: sharp tip, swept-back barbs, notched base */
function headDraft(p, x, y, ux, uy) {
  p.moveTo(x + ux * 0.47, y + uy * 0.47);
  p.lineTo(x - ux * 0.07 - uy * 0.21, y - uy * 0.07 + ux * 0.21);
  p.lineTo(x + ux * 0.06, y + uy * 0.06);
  p.lineTo(x - ux * 0.07 + uy * 0.21, y - uy * 0.07 - ux * 0.21);
  p.closePath();
}
function makeArrow(a, i, w, born, bridge) {
  const pts = a.cells.map(c => ({ x: (c % w) + 0.5, y: Math.floor(c / w) + 0.5 })), k = pts.length - 1, h = pts[k];
  const A = { i, cells: a.cells, dir: a.dir, two: !!a.two, dir2: a.dir2, timer: a.timer || 0, keyFor: -1, sym: -1,
    pts, rpts: a.two ? pts.slice().reverse() : null, k, mid: k >> 1, overs: null, fx: null, shown: -1, state: 'idle', end: 0, t: 0, D: 0, T: 0, reach: 0, T1: 0, T2: 0,
    born, redAt: -1e9, hitAt: -1e9, pulseAt: -1e9, tickAt: -1e9, lateAt: -1e9, stem: new Path2D(), heads: new Path2D(), dot: null, bb: null };
  shapeArrow(A);
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const q of pts) { x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y); }
  A.bb = [x0 - 0.6, y0 - 0.6, x1 + 0.6, y1 + 0.6];
  if (bridge) for (let r = 0; r <= k; r++) {            // keep the badge off an overpass, where it could end up under the deck
    if (A.mid - r >= 0 && !bridge[a.cells[A.mid - r]]) { A.mid -= r; break; }
    if (A.mid + r <= k && !bridge[a.cells[A.mid + r]]) { A.mid += r; break; }
  }
  return A;
}
/* the arrow's ink at rest: its line, its head(s), and the mark where the pen touched down */
function shapeArrow(A) {
  const pts = A.pts, k = A.k, h = pts[k];
  A.stem = new Path2D(); A.heads = new Path2D(); A.dot = null; A.star = null; A.starDone = false; A.fx = null;
  stemInto(A.stem, pts, PEN.r);
  headInto(A.heads, h.x, h.y, DX[A.dir], DY[A.dir]);
  if (A.two) headInto(A.heads, pts[0].x, pts[0].y, DX[A.dir2], DY[A.dir2]);
  else if (PEN.dot) { const q = pts[1] || { x: pts[0].x - DX[A.dir], y: pts[0].y - DY[A.dir] }; A.dot = new Path2D(); PEN.dot(A.dot, pts[0].x, pts[0].y, q.x - pts[0].x, q.y - pts[0].y); }
}
/* Point at arc distance a along a track: a list of cell centres, then straight on in direction d past the last one. */
function pointOn(P, n, d, a) {
  if (a >= n) return { x: P[n].x + DX[d] * (a - n), y: P[n].y + DY[d] * (a - n) };
  if (a <= 0) return P[0];
  const i = Math.floor(a), f = a - i;
  return { x: P[i].x + (P[i + 1].x - P[i].x) * f, y: P[i].y + (P[i + 1].y - P[i].y) * f };
}
/* Which way the head points there, eased through each bend so it swings round and does not snap. */
function headingAt(P, n, d, a) {
  const seg = i => (i >= n ? [DX[d], DY[d]] : [P[i + 1].x - P[i].x, P[i + 1].y - P[i].y]);
  const i = Math.max(0, Math.min(Math.floor(a), n + 1)), f = a - i;
  let [x, y] = seg(i);
  if (f < 0.3 && i > 0) { const [px, py] = seg(i - 1), t = 0.5 + f / 0.6; x = px + (x - px) * t; y = py + (y - py) * t; }
  else if (f > 0.7 && i < n) { const [qx, qy] = seg(i + 1), t = (f - 0.7) / 0.6; x += (qx - x) * t; y += (qy - y) * t; }
  const m = Math.hypot(x, y) || 1;
  return [x / m, y / m];
}

/* The outline of a picture, traced from the drawing itself: sample it finely, let it swell just enough to hold every
   cell in play, soften it, then follow the edge. Returns closed loops of [x, y] in board units. */
function picOutline(shape, w, h, mask) {
  const f = SHAPES[shape], r = 6, pad = 2, gw = (w + 2 * pad) * r, gh = (h + 2 * pad) * r;
  let F = new Float32Array(gw * gh), T = new Float32Array(gw * gh);
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
    const bx = (x + 0.5) / r - pad, by = (y + 0.5) / r - pad, u = (bx / w) * 2 - 1, v = (by / h) * 2 - 1;
    let on = Math.abs(u) <= 1 && Math.abs(v) <= 1 && f(u, v);
    if (!on) {
      const cx = Math.floor(bx), cy = Math.floor(by);
      if (cx >= 0 && cy >= 0 && cx < w && cy < h && mask[cy * w + cx] && Math.hypot(bx - cx - 0.5, by - cy - 0.5) < 0.34) on = true;
    }
    F[y * gw + x] = on ? 1 : 0;
  }
  const pass = (src, dst, dx, dy, k, max) => {            // a small separable filter: widest value, or the mean
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
      let acc = 0, n = 0;
      for (let i = -k; i <= k; i++) {
        const xx = x + i * dx, yy = y + i * dy;
        if (xx < 0 || yy < 0 || xx >= gw || yy >= gh) continue;
        const q = src[yy * gw + xx];
        if (max) { if (q > acc) acc = q; } else { acc += q; n++; }
      }
      dst[y * gw + x] = max ? acc : acc / n;
    }
  };
  pass(F, T, 1, 0, 2, true); pass(T, F, 0, 1, 2, true);
  pass(F, T, 1, 0, 2, false); pass(T, F, 0, 1, 2, false);
  pass(F, T, 1, 0, 1, false); pass(T, F, 0, 1, 1, false);
  // marching squares at one half; each crossing point is keyed by the grid edge it sits on
  const iso = 0.5, link = new Map(), pt = new Map();
  const edge = (x, y, vert) => {
    const key = (y * gw + x) * 2 + vert;
    if (!pt.has(key)) {
      const a = F[y * gw + x], q = vert ? F[(y + 1) * gw + x] : F[y * gw + x + 1], t = (iso - a) / (q - a || 1e-9);
      pt.set(key, [(x + (vert ? 0 : t) + 0.5) / r - pad, (y + (vert ? t : 0) + 0.5) / r - pad]);
    }
    return key;
  };
  const join = (a, b) => { (link.get(a) || link.set(a, []).get(a)).push(b); (link.get(b) || link.set(b, []).get(b)).push(a); };
  for (let y = 0; y < gh - 1; y++) for (let x = 0; x < gw - 1; x++) {
    const k = (F[y * gw + x] > iso ? 1 : 0) | (F[y * gw + x + 1] > iso ? 2 : 0) | (F[(y + 1) * gw + x + 1] > iso ? 4 : 0) | (F[(y + 1) * gw + x] > iso ? 8 : 0);
    if (k === 0 || k === 15) continue;
    const Tp = () => edge(x, y, 0), B = () => edge(x, y + 1, 0), Lf = () => edge(x, y, 1), R = () => edge(x + 1, y, 1);
    if (k === 1 || k === 14) join(Lf(), Tp());
    else if (k === 2 || k === 13) join(Tp(), R());
    else if (k === 3 || k === 12) join(Lf(), R());
    else if (k === 4 || k === 11) join(R(), B());
    else if (k === 6 || k === 9) join(Tp(), B());
    else if (k === 7 || k === 8) join(Lf(), B());
    else if (k === 5) { join(Lf(), Tp()); join(R(), B()); }
    else { join(Tp(), R()); join(Lf(), B()); }
  }
  const loops = [], seen = new Set();
  for (const start of link.keys()) {
    if (seen.has(start)) continue;
    const P = [];
    let cur = start, prev = -1;
    while (cur !== undefined && !seen.has(cur)) {
      seen.add(cur); P.push(pt.get(cur));
      const nb = link.get(cur) || [], nx = nb[0] !== prev && !seen.has(nb[0]) ? nb[0] : nb.find(q => q !== prev && !seen.has(q));
      prev = cur; cur = nx;
    }
    if (P.length >= 12) loops.push(P.filter((q, i) => i % 2 === 0));
  }
  return loops;
}

/* ---------- the picture under the page ----------
   A drawing printed on the sheet, under the strips: glimpsed through the gaps, uncovered as the arrows leave, and
   coloured in when the last one goes. */
function buildArt() {
  const key = L.art, info = key && SHAPE_INFO[key];
  if (!info || !SHAPES[key]) return null;
  const a = info.a || 1, m = Math.max(1, Math.min(L.w, L.h) * 0.07);
  let pw = Math.floor(Math.min(L.w - 2 * m, (L.h - 2 * m) / a)), ph = Math.round(pw * a);
  if (pw < 3 || ph < 3) return null;
  const ox = (L.w - pw) / 2, oy = (L.h - ph) / 2, loops = picOutline(key, pw, ph, new Uint8Array(pw * ph));
  if (!loops.length) return null;
  const p = new Path2D();
  for (const P of loops) {
    const n = P.length, mid = (i, j) => [ox + (P[i][0] + P[j][0]) / 2, oy + (P[i][1] + P[j][1]) / 2];
    let q = mid(n - 1, 0);
    p.moveTo(q[0], q[1]);
    for (let i = 0; i < n; i++) { q = mid(i, (i + 1) % n); p.quadraticCurveTo(ox + P[i][0], oy + P[i][1], q[0], q[1]); }
    p.closePath();
  }
  const rays = new Path2D(), cx = L.w / 2, cy = L.h / 2, R = Math.hypot(L.w, L.h), k = 32;
  for (let j = 0; j < k; j += 2) {
    const a0 = (j / k) * TAU, a1 = ((j + 1) / k) * TAU;
    rays.moveTo(cx, cy); rays.lineTo(cx + R * Math.cos(a0), cy + R * Math.sin(a0)); rays.lineTo(cx + R * Math.cos(a1), cy + R * Math.sin(a1)); rays.closePath();
  }
  // the picture takes one of the strip colours, never the darkest or palest (those read as a heavy ring or vanish)
  const lum = q => 0.3 * q[0] + 0.59 * q[1] + 0.11 * q[2], bl = lum(theme.boardC);
  const pool = theme.stripC.filter(q => Math.abs(lum(q) - bl) > 50 && lum(q) > 60 && lum(q) < 215);
  const use = pool.length ? pool : theme.stripC;
  const acc = use[(current | 0) % use.length] || theme.inkC;
  return { p, rays, acc, cx: ox + pw / 2, cy: oy + ph / 2, name: info.pic ? info.pic.name : '' };
}
function drawArt(c, now) {
  if (L.artP === null && L.artAt !== -2) { L.artP = buildArt() || false; L.artAt = -2; }
  const A = L.artP;
  if (!A) return;
  const t = winAt >= 0 ? clamp((now - winAt) / 900, 0, 1) : 0, e = 1 - Math.pow(1 - t, 3);
  c.save();
  for (const p of L.plate.paths) c.clip(p, L.plate.rule);
  c.fillStyle = rgb(blend(theme.boardC, A.acc, theme.dark ? 0.08 : 0.05)); c.fill(A.rays);
  if (e > 0) { const sc = 1 + 0.05 * Math.sin(Math.PI * e); c.translate(A.cx, A.cy); c.scale(sc, sc); c.translate(-A.cx, -A.cy); }
  c.fillStyle = rgb(blend(blend(theme.boardC, A.acc, theme.dark ? 0.3 : 0.2), A.acc, e));
  c.fill(A.p, 'evenodd');
  c.strokeStyle = rgb(blend(theme.boardC, A.acc, 0.6 + 0.4 * e)); c.lineWidth = Math.min(0.14, 1.8 / Math.max(1, cam.s)); c.lineJoin = 'round'; c.stroke(A.p);
  c.restore();
}

/* a splash of ink at the edge of the sheet: a blot that spreads and a few drops thrown on out, all gone in under half a second */
function drawDrops(c, now) {
  let live = 0;
  for (const d of drops) {
    const e = (now - d.t0) / 520;
    if (e < 0) { live++; continue; }
    if (e >= 1) continue;
    live++;
    const q = 1 - Math.pow(1 - e, 3), fade = 1 - e * e, k = d.big ? 1.35 : 1;
    c.fillStyle = d.col; c.globalAlpha = 0.85 * fade;
    c.beginPath(); c.arc(d.x, d.y, (0.12 + 0.24 * q) * k * (1 - 0.55 * e), 0, TAU); c.fill();
    let r = d.seed * 9301 + 49297;
    const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
    const base = Math.atan2(d.uy, d.ux), n = d.big ? 9 : 6;
    c.beginPath();
    for (let i = 0; i < n; i++) {
      const a = base + (rnd() - 0.5) * 2.2, go = (0.4 + rnd() * 1.1) * q * k, rad = (0.06 + rnd() * 0.09) * k * (1 - 0.65 * e);
      const x = d.x + Math.cos(a) * go, y = d.y + Math.sin(a) * go;
      c.moveTo(x + rad, y); c.arc(x, y, rad, 0, TAU);
    }
    c.fill();
  }
  c.globalAlpha = 1;
  if (!live) drops = [];
}

/* The sign plate behind the grid, as a true outline rather than a staircase of cells. */
function plateFor(shape, w, h, mask) {
  const paths = [], b = { x0: -0.4, y0: -0.4, x1: w + 0.4, y1: h + 0.4 };
  const U = u => ((u + 1) * w) / 2, V = v => ((v + 1) * h) / 2, iw = 1 / w, ih = 1 / h;
  const grow = (x, y, r) => { b.x0 = Math.min(b.x0, x - r); b.y0 = Math.min(b.y0, y - r); b.x1 = Math.max(b.x1, x + r); b.y1 = Math.max(b.y1, y + r); };
  const poly = pts => {
    const p = new Path2D();
    pts.forEach((q, i) => { const x = U(q[0]), y = V(q[1]); if (i) p.lineTo(x, y); else p.moveTo(x, y); grow(x, y, 0.4); });
    p.closePath(); paths.push(p);
  };
  const oval = (cx, cy, rx, ry) => { const p = new Path2D(); p.ellipse(cx, cy, rx, ry, 0, 0, TAU); grow(cx, cy, Math.max(rx, ry) + 0.4); paths.push(p); return p; };
  const edge = (n, lim) => { let m = 0; for (let i = 0; i < n; i++) { const c = Math.abs(((i + 0.5) / n) * 2 - 1); if (c <= lim) m = Math.max(m, c + 1 / n); } return m; };
  let rule = 'nonzero';
  if (SHAPE_INFO[shape] && SHAPE_INFO[shape].pic) {      // a picture: its true outline, drawn as a curve and not as grid steps
    b.x0 = 1e9; b.y0 = 1e9; b.x1 = -1e9; b.y1 = -1e9;
    const loops = picOutline(shape, w, h, mask);
    if (loops.length) {
      const p = new Path2D();
      for (const P of loops) {
        const n = P.length, mid = (i, j) => [(P[i][0] + P[j][0]) / 2, (P[i][1] + P[j][1]) / 2];
        let m = mid(n - 1, 0);
        p.moveTo(m[0], m[1]);
        for (let i = 0; i < n; i++) { m = mid(i, (i + 1) % n); p.quadraticCurveTo(P[i][0], P[i][1], m[0], m[1]); grow(P[i][0], P[i][1], 0.6); }
        p.closePath();
      }
      paths.push(p); rule = 'evenodd';
    } else {
      const p = new Path2D();
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (!mask[y * w + x]) continue;
        let e = x; while (e + 1 < w && mask[y * w + e + 1]) e++;
        p.rect(x, y, e - x + 1, 1); grow(x, y, 0.6); grow(e + 1, y + 1, 0.6);
        x = e;
      }
      paths.push(p);
    }
  } else if (shape === 'disc' || shape === 'ring') {
    const k = Math.sqrt(1.03), p = oval(w / 2, h / 2, (k * w) / 2 + 0.5, (k * h) / 2 + 0.5);
    const ri = (Math.sqrt(0.14) * w) / 2 - 0.5;
    if (shape === 'ring' && ri > 0.9) { p.moveTo(w / 2 + ri, h / 2); p.ellipse(w / 2, h / 2, ri, (ri * h) / w, 0, 0, TAU); rule = 'evenodd'; }
  } else if (shape === 'octagon') {
    const c = 0.42 + iw + ih;
    poly([[c, -1], [1, -c], [1, c], [c, 1], [-c, 1], [-1, c], [-1, -c], [-c, -1]]);
  } else if (shape === 'diamond') {
    const c = 1.04 + iw + ih;
    poly([[0, -c], [c, 0], [0, c], [-c, 0]]);
  } else if (shape === 'warning' || shape === 'yield') {
    const e = 0.08 + iw + 0.5 * ih, s = shape === 'warning' ? 1 : -1;
    poly([[-e, -s], [e, -s], [1, s * (1 - 2 * e)], [1, s], [-1, s], [-1, s * (1 - 2 * e)]]);
  } else if (shape === 'arrow') {
    const e = 0.06 + iw + 1.05 * ih, st = edge(w, 0.42), vs = (1 - e) / 1.05 - 1;
    let yh = 0;
    for (let y = 0; y < h; y++) if (((y + 0.5) / h) * 2 - 1 < -0.05) yh = y;
    const vb = ((yh + 1) / h) * 2 - 1;
    if (vs < vb) poly([[-e, -1], [e, -1], [1, vs], [1, vb], [st, vb], [st, 1], [-st, 1], [-st, vb], [-1, vb], [-1, vs]]);
    else { const uw = Math.min(1, (vb + 1) * 1.05 + e); poly([[-e, -1], [e, -1], [uw, vb], [st, vb], [st, 1], [-st, 1], [-st, vb], [-uw, vb]]); }
  } else if (shape === 'cross') {
    const a = edge(w, 0.38), c = edge(h, 0.38);
    poly([[-a, -1], [a, -1], [a, -c], [1, -c], [1, c], [a, c], [a, 1], [-a, 1], [-a, c], [-1, c], [-1, -c], [-a, -c]]);
  } else if (shape === 'hourglass') {
    const e = 0.22 + iw + 0.8 * ih, vs = (1 - e) / 0.8;
    poly([[-1, -1], [1, -1], [1, -vs], [e, 0], [1, vs], [1, 1], [-1, 1], [-1, vs], [-e, 0], [-1, -vs]]);
  } else if (shape === 'heart') {
    const e = 0.05 + iw + 0.74 * ih, vs = 1 - (1 - e) / 0.74;
    let yt = 0;
    for (let y = h - 1; y >= 0; y--) if (((y + 0.5) / h) * 2 - 1 >= -0.4) yt = y;
    const vt = (yt / h) * 2 - 1;
    oval(U(-0.5), V(-0.4), (0.52 * w) / 2 + 0.45, (0.52 * h) / 2 + 0.45);
    oval(U(0.5), V(-0.4), (0.52 * w) / 2 + 0.45, (0.52 * h) / 2 + 0.45);
    poly([[-1, vt], [1, vt], [1, vs], [e, 1], [-e, 1], [-1, vs]]);
  } else {
    const p = new Path2D(); p.rect(-0.2, -0.2, w + 0.4, h + 0.4); paths.push(p); grow(0, 0, 0.6); grow(w, h, 0.6);
  }
  return { paths, rule, x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y1 };
}

/* ---------- camera ---------- */
function measure() {
  const r = canvas.getBoundingClientRect();
  W = r.width; H = r.height; dpr = Math.min(window.devicePixelRatio || 1, 3);
  const cw = Math.max(1, Math.round(W * dpr)), ch = Math.max(1, Math.round(H * dpr));
  if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
  const top = $('top').getBoundingClientRect().bottom + 12, bot = $('bottom').getBoundingClientRect().top - 12;
  view = { x0: 18, x1: Math.max(120, W - 18), y0: top, y1: Math.max(top + 120, bot) };
  // pages are made the shape of this screen, measured once and kept, so a page is always the same page on this device
  if (!globalThis.PAGE_ASPECT && typeof save === 'object' && save) {
    const vw = view.x1 - view.x0, vh = view.y1 - view.y0, asp = clamp(Math.round(((vh - 8) / Math.max(1, vw - 8)) * 10) / 10, 1.3, 1.9);
    if (!(save.aspect >= 1.3 && save.aspect <= 1.9) && vh > 300 && vw > 200) save.aspect = asp;
    globalThis.PAGE_ASPECT = save.aspect || 1.6;
  }
}
function fitTarget() {
  const b = L.plate, bw = b.x1 - b.x0, bh = b.y1 - b.y0, vw = view.x1 - view.x0, vh = view.y1 - view.y0;
  const s = Math.min(vw / bw, vh / bh, 72);
  lwNow = clamp(LW * s, s < 16 ? 2.5 : 3.3, 8.6) / s;          // on a big page the line thins a little, so the tangle stays legible
  return { s, x: view.x0 + (vw - bw * s) / 2 - b.x0 * s, y: view.y0 + (vh - bh * s) / 2 - b.y0 * s };
}
function clampCam(c) {
  const b = L.plate, vw = view.x1 - view.x0, vh = view.y1 - view.y0, bw = (b.x1 - b.x0) * c.s, bh = (b.y1 - b.y0) * c.s;
  c.x = bw <= vw ? view.x0 + (vw - bw) / 2 - b.x0 * c.s : clamp(c.x, view.x1 - b.x1 * c.s, view.x0 - b.x0 * c.s);
  c.y = bh <= vh ? view.y0 + (vh - bh) / 2 - b.y0 * c.s : clamp(c.y, view.y1 - b.y1 * c.s, view.y0 - b.y0 * c.s);
  return c;
}
const syncFit = () => { $('fitBtn').hidden = S3 ? !(S3.zoom > 1.03) : !(L && cam.s > cam.fit * 1.03); };
function resetCamera() {
  const t = fitTarget();
  cam.fit = t.s; cam.max = Math.max(t.s, 56); cam.s = t.s; cam.x = t.x; cam.y = t.y; cam.anim = null; syncFit();
}
function zoomAt(px, py, s) {
  s = clamp(s, cam.fit, cam.max);
  const wx = (px - cam.x) / cam.s, wy = (py - cam.y) / cam.s;
  cam.s = s; cam.x = px - wx * s; cam.y = py - wy * s; cam.anim = null; clampCam(cam); syncFit();
}
function camTo(t, ms) {
  t.s = clamp(t.s, cam.fit, cam.max); clampCam(t);
  cam.anim = { s0: cam.s, x0: cam.x, y0: cam.y, s1: t.s, x1: t.x, y1: t.y, t0: performance.now(), T: calm ? 1 : ms };
  kick(ms + 60);
}

/* ---------- level lifecycle ---------- */
function openLevel(kind, num, run) {
  clearTimeout(streakT); $('streak').hidden = true; $('streak').classList.remove('mile', 'fade');
  { const hb = $('hintBtn'); hb.disabled = false; hb.textContent = 'Hint'; $('hearts').classList.remove('one'); }
  if (kind === 'solid') return openSolid(num);
  if (S3) closeSolid3();
  S3 = null; save.last = 'flat';
  epoch++;
  mode = kind;
  let spec, themeKey;
  if (kind === 'daily') {
    const t = today();
    if (save.daily.date !== t) { save.daily = { date: t, tier: Math.min(5, Math.floor((save.best - 1) / 10)), stars: 0, ms: 0 }; save.dailyRun = null; run = null; }
    spec = dailySpec(dateNum(t), save.daily.tier); themeKey = THEME_KEYS[dateNum(t) % THEME_KEYS.length]; runId = 'D' + t;
    $('tabK').textContent = 'Daily'; $('levelNum').textContent = new Date(t + 'T12:00:00').getDate();
    $('levelBtn').setAttribute('aria-label', 'Daily page for ' + dayLabel(t) + '. Open the contents.');
  } else if (kind === 'rush' || kind === 'zen') {
    const R = kind === 'rush' ? rush : zen;
    spec = (kind === 'rush' ? rushSpec : zenSpec)(num, R.seed, R.tier); themeKey = R.themes[num % R.themes.length]; runId = (kind === 'rush' ? 'R' : 'Z') + R.seed + ':' + num;
    $('tabK').textContent = kind === 'rush' ? 'Rush' : 'Zen'; $('levelNum').textContent = num + 1;
    $('levelBtn').setAttribute('aria-label', (kind === 'rush' ? 'Rush' : 'Zen') + ', page ' + (num + 1) + '. Open the contents.');
  } else {
    current = num; save.level = num; if (num > save.best) save.best = num;
    spec = levelSpec(num); themeKey = chapterInfo(Math.floor((num - 1) / 10)).theme; runId = 'L' + num;
    $('tabK').textContent = ({ rescue: 'Gold', swing: 'Swing', quick: 'Quick' })[spec.kind] || (spec.grand ? 'Grand' : 'No.'); $('levelNum').textContent = num;
    $('levelBtn').setAttribute('aria-label', 'Level ' + num + '. Open the contents.');
  }
  setTheme(themeKey);
  const tip = $('tip'), first = kind === 'level' && num <= 4;
  tip.textContent = !first ? '' : num === 1 ? 'Tap an arrow to send it off the page. It only leaves if nothing is in its way.'
    : num === 2 ? 'A blocked arrow bumps back and costs a heart. Clear what is in front of it first.'
    : num === 3 ? 'Hold an arrow instead of tapping it, and the ones it frees follow on their own.'
    : 'Rest a finger on an arrow to see its way out. Slide off to cancel.';
  tip.hidden = !first;
  hideToast();

  const bkey = runId + '|' + (spec.kind || 'clear') + '|' + spec.seed + '|' + spec.w + 'x' + spec.h;
  let B = run && run.id === runId && run.board && run.board.key === bkey ? run.board : boards.get(bkey);
  if (!B) { B = packBoard(generateLevel(spec)); B.key = bkey; }
  boards.set(bkey, B);
  const G = unpackBoard(B), now = performance.now();
  L_board = B;
  L = { art: spec && spec.art, w: G.w, h: G.h, shape: G.shape, style: G.style, mask: G.mask, order: G.order, bridge: G.bridge, mir: G.mir, over: new Uint8Array(G.w * G.h), bridges: [],
        mirrors: [], mirAt: new Map(), plate: plateFor(G.shape, G.w, G.h, G.mask),
        kind: G.kind || 'clear', target: G.kind === 'rescue' ? G.target : -1, par: G.par || 0, plan: G.plan || null, swing: G.swing || null, taps: 0, undo: false,
        rule: kind === 'level' ? chapterInfo(Math.floor((num - 1) / 10)).rule : '', grand: kind === 'level' && !!(spec && spec.grand) };
  if (kind === 'daily') $('tabK').textContent = ({ rescue: 'Gold', swing: 'Swing' })[L.kind] || 'Daily';
  if (kind === 'rush' && L.kind === 'rescue') $('tabK').textContent = 'Gold';
  for (let c = 0; c < G.mir.length; c++) {
    if (!G.mir[c]) continue;
    const m = { cell: c, x: (c % G.w) + 0.5, y: Math.floor(c / G.w) + 0.5, kind: G.mir[c], hitAt: -1e9, swing: !!(L.swing && L.swing[c]), from: G.mir[c], flipAt: -1e9 };
    L.mirrors.push(m); L.mirAt.set(c, m);
  }
  for (let c = 0; c < G.bridge.length; c++) {
    if (!G.bridge[c]) continue;
    const x = c % G.w, y = Math.floor(c / G.w);
    L.over[c] = (x + y) & 1;                          // chequered, so strands go over, under, over like a weave
    L.bridges.push({ cell: c, x: x + 0.5, y: y + 0.5, over: L.over[c] });
  }
  arrows = G.arrows.map((a, i) => {
    const hd = a.cells[a.cells.length - 1], hx = hd % G.w, hy = Math.floor(hd / G.w);
    return makeArrow(a, i, G.w, calm ? -1e9 : now + 40 + lead + ((hx + hy) / (G.w + G.h)) * 380, G.bridge);
  });
  colourArrows(arrows, G.w, num | 0);
  gates = G.gates.map(g => ({ cell: g.cell, key: g.key, sym: g.sym, x: (g.cell % G.w) + 0.5, y: Math.floor(g.cell / G.w) + 0.5, open: false, openAt: -1e9, hitAt: -1e9 }));
  gates.forEach((g, gi) => { arrows[g.key].keyFor = gi; arrows[g.key].sym = g.sym; });
  occ = makeOcc(L.w, L.h, arrows, gates, L.bridge);
  L.artP = null; L.artAt = -1; drops = [];
  popAt = new Float64Array(L.w * L.h).fill(-1e9);
  hist = []; L.undo = !!L.swing || arrows.some(A => A.timer > 0);
  const lives = L.rule === 'onelife' && save.hearts ? 1 : 3;                 // Thin Ice: one mistake starts the page again
  total = left = arrows.length; hearts = lives; mistakes = 0; moves = 0; lateList = []; combo = 0; lastGo = 0;
  $('hearts').classList.toggle('one', lives === 1);
  if (L.rule === 'nohint') { $('hintBtn').disabled = true; $('hintBtn').textContent = 'No hints'; }
  over = false; hinted = false; banked = 0; playFrom = 0; hint = -1; hintWay = null; winAt = -1; pressed = -1; marks = [];
  clearTimeout(holdT); if (pull) clearTimeout(pull.t); pull = null; bestPull = 0; $('pull').hidden = true;

  const sig = 'v10:' + L.kind + ':' + L.w + 'x' + L.h + ':' + total;
  if (run && run.id === runId && run.sig === sig && Array.isArray(run.gone) && run.gone.length < total) {
    for (const i of run.gone) {
      const A = arrows[i]; if (!A || A.state !== 'idle') continue;
      A.state = 'gone'; setArrow(occ, L.bridge, A, -1); left--; moves++;
      if (A.keyFor >= 0) { const g = gates[A.keyFor]; g.open = true; occ.h[g.cell] = occ.v[g.cell] = -1; }
    }
    lateList = Array.isArray(run.late) ? run.late.slice() : [];
    for (const A of arrows) {
      if (!A.timer || A.state !== 'idle') continue;
      A.timer = lateList.includes(A.i) ? 0 : A.timer - moves;
      if (A.timer < 0) A.timer = 0;
    }
    mistakes = run.mistakes | 0; hearts = clamp(lives - mistakes, 1, lives); banked = +run.ms || 0;
    L.taps = run.taps | 0;
    if (L.swing && Array.isArray(run.sw)) for (const [c, k] of run.sw) {          // how each swing lay when the page was left
      if (!L.swing[c] || (k !== 1 && k !== 2)) continue;
      L.mir[c] = k; const m = L.mirAt.get(c); if (m) { m.kind = m.from = k; }
    }
  } else {
    const slot = kind === 'daily' ? 'dailyRun' : 'run';      // a restart clears this board's saved run, never another board's
    if (save[slot] && save[slot].id === runId) save[slot] = null;
  }
  persist();
  measure(); resetCamera(); hud(); syncUndo(); kick(INTRO + 600 + lead);
  queueIntros();
  rushHud();
  if (!introQueue.length && !endless()) {
    if (first) {}                                                     // the first pages carry their own tip
    else if (cam.s < 17 && !save.seen.t_zoom) toastOnce('zoom', 'A big page. Pinch to zoom in and drag to look around. The corners button by Hint brings the whole page back.');
    else if (L.grand && !save.seen.t_grand) toastOnce('grand', 'A grand page: the biggest of the chapter. Take your time.');
    else if (L.style === 'thread' && L.kind !== 'rescue' && (save.seen.n_pull | 0) < 3) {    // explain the first few, then let the board speak for itself
      save.seen.n_pull = (save.seen.n_pull | 0) + 1; persist();
      showToast('Loose ends. Find an arrow that can move, then hold it to pull the thread.', 5600);
    }
    else if (L.style === 'spiral') toastOnce('spiral', 'Spirals unwind from the outside in.');
    else if (L.art && !save.seen.t_art) toastOnce('art', 'There is a picture under every page. Clear the arrows to uncover it and stamp it into your sketchbook.');
    else if (SHAPE_INFO[L.shape].pic && !save.pics[L.shape]) toastOnce('pic', 'A picture page. Clear it to stamp it into your sketchbook.');
  }
}

/* Every page is kept exactly as it was first made: going back to it, playing it again, or picking up a half-done
   page after the app was closed always gives the same page. (Chrome's optimiser can make the generator's very
   first page of a session come out differently from later ones, so the layout itself is stored, not just its seed.) */
const boards = new Map();
const digits = a => Array.from(a, v => String.fromCharCode(48 + v)).join('');
const undigits = s => Uint8Array.from(s, ch => ch.charCodeAt(0) - 48);
function packBoard(G) {
  return { w: G.w, h: G.h, shape: G.shape, style: G.style, kind: G.kind || 'clear', mask: digits(G.mask), bridge: digits(G.bridge), mir: digits(G.mir), swing: G.swing ? digits(G.swing) : '',
           arrows: G.arrows.map(A => [A.cells.slice(), A.dir, A.two ? A.dir2 : -1, A.timer | 0]), gates: G.gates.map(g => [g.cell, g.key, g.sym]), order: G.order.slice(),
           target: G.target == null ? -1 : G.target, par: G.par || 0, plan: G.plan ? G.plan.map(m => m.slice()) : null };
}
function unpackBoard(B) {
  const bridge = undigits(B.bridge), mir = undigits(B.mir);
  bridge.mir = mir;
  return { w: B.w, h: B.h, shape: B.shape, style: B.style, kind: B.kind, mask: undigits(B.mask), bridge, mir, swing: B.swing ? undigits(B.swing) : null,
           arrows: B.arrows.map(([cells, dir, d2, t]) => ({ cells: cells.slice(), dir, two: d2 >= 0, dir2: d2, timer: t })), gates: B.gates.map(([cell, key, sym]) => ({ cell, key, sym })),
           order: B.order.slice(), target: B.target, par: B.par, plan: B.plan ? B.plan.map(m => m.slice()) : null };
}

/* Change page with a turn: a blank leaf comes across, the new puzzle is set up behind it, then it is inked on. */
function go(kind, num, run) {
  if (turning) return;
  if (calm) { openLevel(kind, num, run); return; }
  turning = true;
  const leaf = $('turn');
  const R = kind === 'rush' ? rush : kind === 'zen' ? zen : null;
  const th = THEMES[R ? R.themes[num % R.themes.length] : kind === 'solid' ? (num ? solidSpec(num) : dailySolidSpec(dateNum(today()))).theme : kind === 'daily' ? THEME_KEYS[dateNum(today()) % THEME_KEYS.length] : chapterInfo(Math.floor((num - 1) / 10)).theme] || THEMES.black;
  leaf.style.backgroundColor = th.paper;
  leaf.style.backgroundImage = grain && grain !== 'none' ? 'url(' + grain + ')' : 'none';
  leaf.className = ''; leaf.hidden = false;
  void leaf.offsetWidth;
  leaf.className = 'in';
  setTimeout(() => {
    lead = 150;
    try { openLevel(kind, num, run); } finally { lead = 0; }
    requestAnimationFrame(() => {
      leaf.className = 'out';
      setTimeout(() => { leaf.hidden = true; leaf.className = ''; turning = false; }, 230);
    });
  }, 290);
}

function saveRun() {
  if (S3 || endless()) return;                                        // a block is short enough to start again
  const gone = [];
  arrows.forEach(A => { if (A.state === 'out' || A.state === 'gone') gone.push(A.i); });
  const run = { id: runId, sig: 'v10:' + L.kind + ':' + L.w + 'x' + L.h + ':' + total, gone, late: lateList, mistakes, ms: Math.round(playMs()), taps: L.taps };
  if (L.swing) run.sw = L.mirrors.filter(m => m.swing).map(m => [m.cell, L.mir[m.cell]]);
  run.board = L_board;
  if (mode === 'daily') save.dailyRun = run; else save.run = run;
  persist();
}

function hud(heartHit) {
  const box = $('hearts');
  box.hidden = !save.hearts || !!(S3 && S3.big) || endless();
  box.setAttribute('aria-label', hearts + (hearts === 1 ? ' heart left' : ' hearts left'));
  [...box.children].forEach((el, i) => {
    el.classList.toggle('lost', i >= hearts);
    el.classList.remove('hit');
    if (heartHit && i === hearts) { void el.getBoundingClientRect(); el.classList.add('hit'); }
  });
  const cn = $('count'), was = cn.textContent, gold = goldNow();
  if (gold) { cn.textContent = gold.taps; $('countOf').textContent = S3 ? '/ ' + gold.par + ' moves' : (gold.taps === 1 ? 'move' : 'moves') + ' \u00b7 it can be done in ' + gold.par; }      // (on a block the tools need the room)
  else { cn.textContent = total - left; $('countOf').textContent = 'of ' + total + ' cleared'; }
  if (was !== cn.textContent && (gold ? gold.taps > 0 : left < total) && !calm) { cn.classList.remove('tick'); void cn.offsetWidth; cn.classList.add('tick'); }
  $('fill').style.width = (gold ? Math.min(1, gold.taps / gold.par) * 100 : total ? ((total - left) / total) * 100 : 0) + '%';
  $('fill').classList.toggle('over', !!gold && gold.taps > gold.par);
}

/* ---------- rules ---------- */
function tapArrow(i, wx, wy, auto) {
  if (S3) return tap3(i);
  const A = arrows[i];
  if (over || !A || A.state !== 'idle') return;
  const now = performance.now();
  if (!playFrom) playFrom = now;
  if (hint === i) hint = -1;
  if (!$('toast').hidden && now - toastAt > 1600) hideToast();      // it has been read; get it off the board
  let end = 0;
  const way = hintWay && hintWay.i === i ? hintWay.end : -1;
  hintWay = null;
  if (A.two) {
    // which end the finger was nearer; a tap in the middle (or a pull) takes whichever end is open
    let f = 0.5;
    if (!auto) {
      let bt = A.k, bd = 1e9;
      for (let j = 0; j < A.k; j++) {
        const a = A.pts[j], b = A.pts[j + 1], vx = b.x - a.x, vy = b.y - a.y;
        const t = clamp((wx - a.x) * vx + (wy - a.y) * vy, 0, 1), d = Math.hypot(wx - a.x - vx * t, wy - a.y - vy * t);
        if (d < bd) { bd = d; bt = j + t; }
      }
      f = bt / A.k;
    }
    if (f < 0.34) end = 1;
    else if (f <= 0.66) end = !laneOf(L.w, L.h, occ, A, 0).hit ? 0 : !laneOf(L.w, L.h, occ, A, 1).hit ? 1 : 0;
    // a hinted arrow on a swing page leaves the way the hint worked out, unless the finger clearly picked an end
    if (way >= 0 && f >= 0.2 && f <= 0.8 && !laneOf(L.w, L.h, occ, A, way).hit) end = way;
  }
  const ln = laneOf(L.w, L.h, occ, A, end);
  if (ln.hit) bump(A, end, ln, now); else depart(A, end, ln, now);
}

/* The route an arrow on the move follows: its own body, then every cell of its way out, bends included. */
function setTrack(A, end, ln) {
  const cell = c => ({ x: (c % L.w) + 0.5, y: Math.floor(c / L.w) + 0.5 });
  A.end = end; A.out = ln.out;
  A.trk = (end ? A.rpts : A.pts).concat(ln.path.map(cell));
  // crossings it passes on the upper level, so it is drawn over what lies beneath
  const over = new Set();
  for (let j = 1; j < A.cells.length - 1; j++) { const c = A.cells[j]; if (L.bridge[c] && passAxis(A.cells, j) === L.over[c]) over.add(c); }
  if (L.bridges.length) {
    const lp = lanePath(L.w, L.h, L.mir, end ? A.cells[0] : A.cells[A.k], end ? A.dir2 : A.dir);
    for (let k = 0; lp && k < ln.path.length; k++) { const c = lp.cells[k]; if (L.bridge[c] && L.over[c] === (lp.dirs[k] & 1)) over.add(c); }
  }
  A.overs = over;
}
/* when, in ms, the head has travelled `dist` cells (inverse of the ease used for leaving) */
const leaveTime = (A, dist) => ((-0.18 + Math.sqrt(0.0324 + (3.28 * dist) / A.D)) / 1.64) * A.T;

function depart(A, end, ln, now) {
  hist.push({ i: A.i, left, moves, late: lateList.length, tm: arrows.map(B => B.timer), flips: [] });
  setArrow(occ, L.bridge, A, -1);
  setTrack(A, end, ln);
  // a swinging slash it passes flips once it has gone over (the way out it took was worked out before)
  const flips = L.swing ? swingPass(L.w, L.h, L.mir, L.swing, A, end) || [] : [];
  left--; moves++;
  if (L.kind === 'rescue') L.taps++;
  const last = A.trk[A.trk.length - 1], px = cam.x + last.x * cam.s, py = cam.y + last.y * cam.s;
  A.D = ln.path.length + Math.max(1.5, [W - px, view.y1 + 10 - py, px, py - view.y0 + 10][A.out] / cam.s) + A.k + 1.2;
  const bends = ln.path.reduce((n, c) => n + (L.mir[c] ? 1 : 0), 0);
  A.T = calm ? 1 : clamp(150 + A.D * 17 + bends * 70, 220, 780);          // a little slower round bends, so the eye can follow
  A.t = now; A.state = 'out';
  if (!calm && L.w) {                                     // where it crosses the edge of the sheet it flicks a little of its ink
    const from = ln.path.length ? ln.path[ln.path.length - 1] : end ? A.cells[0] : A.cells[A.k], D4 = [[1, 0], [0, 1], [-1, 0], [0, -1]][A.out] || [0, 0];
    const ex = (from % L.w) + 0.5 + D4[0] * 0.5, ey = Math.floor(from / L.w) + 0.5 + D4[1] * 0.5, at = now + leaveTime(A, ln.path.length + 0.5);
    const gold = L.kind === 'rescue' && A.i === L.target;
    drops.push({ x: ex, y: ey, ux: D4[0], uy: D4[1], t0: at, col: rgb(gold ? goldC() : manyInk ? stripOf(A) : theme.inkC), seed: A.i * 7 + moves, big: combo >= 4 });
    if (drops.length > 40) drops.splice(0, drops.length - 40);
    kick(at - now + 600);
  }
  if (!calm) {
    // each vacated cell's dot pops as the tail passes over it, and each deflector twitches as the head turns on it
    for (let j = 0; j <= A.k; j++) {
      const c = end ? A.cells[A.k - j] : A.cells[j];
      if (!L.bridge[c]) popAt[c] = now + leaveTime(A, j + 0.4);
    }
    ln.path.forEach((c, j) => { const m = L.mirAt.get(c); if (m) m.hitAt = now + leaveTime(A, j + 1); });
  }
  for (const c of flips) {
    L.mir[c] = 3 - L.mir[c];
    const m = L.mirAt.get(c);
    if (m) { m.from = m.kind; m.kind = L.mir[c]; m.flipAt = now + (calm ? 0 : leaveTime(A, ln.path.indexOf(c) + 1)); }
  }
  hist[hist.length - 1].flips = flips;
  combo = now - lastGo < 1500 ? combo + 1 : 0; lastGo = now;
  sfx.go(combo); buzz(10); streakFx(combo + 1);
  if (A.keyFor >= 0) {
    const g = gates[A.keyFor];
    g.open = true; g.openAt = now + 140; occ.h[g.cell] = occ.v[g.cell] = -1; sfx.lift(0.14);
  }
  let late = 0, close = false;
  A.timer = 0;
  for (const B of arrows) {
    if (B.timer <= 0 || !onBoard(B)) continue;
    B.timer--; B.tickAt = now;
    if (B.timer === 0) { late++; B.lateAt = now; lateList.push(B.i); } else if (B.timer <= 2) close = true;
  }
  let dead = false;
  if (late) {
    mistakes += late; combo = 0; lastGo = 0; shakeAt = now + 60; shakeDir = 1;
    sfx.late(); buzz([40, 40, 40]);
    if (save.hearts) { hearts = Math.max(0, hearts - late); dead = hearts <= 0; }
    toastOnce('late', 'Too late. That countdown ran out.');
  } else if (close) sfx.tick();
  hud(late > 0);
  if (dead && left > 0) lose(700);
  else if (left === 0 || (L.kind === 'rescue' && A.i === L.target)) finish();
  else {
    saveRun();
    if (L.swing && !openArrows().length) setTimeout(() => { if (!over && L && L.swing && !openArrows().length) stuckNow(false); }, calm ? 0 : A.T);
  }
  syncUndo();
  kick(A.T + 700);
}
/* ---------- tools on the blocks ---------- */
const TOOLS = { lantern: { name: 'Lantern', btn: 'lanternBtn', n: 'lanternN' }, eraser: { name: 'Eraser', btn: 'eraserBtn', n: 'eraserN' }, rewind: { name: 'Rewind', btn: 'rewindBtn', n: 'rewindN' } };
function syncTools() {
  const on = !!S3 && mode === 'solid', t = save.tools || {};
  for (const k in TOOLS) {
    const b = $(TOOLS[k].btn), n = t[k] | 0;
    b.hidden = !on || (k === 'rewind' && !(S3.gold || S3.clocks));      // rewinding only matters where the order of moves does
    $(TOOLS[k].n).textContent = n;
    b.disabled = !on || over || n <= 0 || (k === 'rewind' && !(S3.hist && S3.hist.length));
    b.classList.toggle('on', on && ((k === 'eraser' && !!S3.erasing) || (k === 'lantern' && !!S3.lamp && performance.now() < S3.lamp.until)));
  }
}
function giveTool(k, n, quiet) {
  if (!save.tools) save.tools = {};
  const was = save.tools[k] | 0, now = Math.min(9, was + n);
  if (now === was) return 0;
  save.tools[k] = now; persist(); syncTools();
  const b = $(TOOLS[k].btn); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
  if (!quiet) showToast('You earned ' + (now - was === 1 ? 'a ' + TOOLS[k].name : (now - was) + ' ' + TOOLS[k].name + 's') + '.', 2600);
  return now - was;
}
$('lanternBtn').addEventListener('click', () => { audio(); if (S3) lantern3(); });
$('eraserBtn').addEventListener('click', () => { audio(); if (S3) eraserArm3(); });
$('rewindBtn').addEventListener('click', () => { audio(); if (S3) rewind3(); });

/* ---------- taking a move back, on pages where the order matters ---------- */
function syncUndo() {
  const b = $('undoBtn');
  b.hidden = !!S3 || !L || !L.undo;
  b.disabled = over || !hist.length;
  syncTools();
}
function undoMove() {
  if (over || S3 || !L || !hist.length) return;
  const e = hist.pop(), A = arrows[e.i], now = performance.now();
  if (pull) endPull();
  A.state = 'idle'; A.trk = null; A.end = 0; A.t = 0; A.born = calm ? -1e9 : now - INTRO * 0.4;
  setArrow(occ, L.bridge, A, A.i);
  if (A.keyFor >= 0) { const g = gates[A.keyFor]; g.open = false; g.openAt = -1e9; occ.h[g.cell] = occ.v[g.cell] = -2; }
  for (const c of e.flips) {
    L.mir[c] = 3 - L.mir[c];
    const m = L.mirAt.get(c);
    if (m) { m.from = m.kind; m.kind = L.mir[c]; m.flipAt = now; }
  }
  arrows.forEach((B, k) => { B.timer = e.tm[k]; });
  lateList.length = e.late;
  left = e.left; moves = e.moves;
  hint = -1; combo = 0; lastGo = 0;
  $('undoBtn').classList.remove('nudge');
  buzz(8); sfx.lift(0.08);
  hud(); saveRun(); syncUndo(); kick(INTRO + 500);
}
/* nothing can leave, or (asked for a hint) nothing that is left can be done in an order that works */
function stuckNow(fromHint) {
  showToast(fromHint ? 'There is no way to finish from here. Undo, and try another order.' : 'No arrow can leave now. Undo, and try another order.', 5200);
  const b = $('undoBtn'); b.classList.remove('nudge'); void b.offsetWidth; b.classList.add('nudge');
  buzz([20, 40, 20]);
}

function bump(A, end, ln, now) {
  mistakes++; combo = 0; lastGo = 0; streakFx(0);
  setTrack(A, end, ln);
  A.reach = ln.clear + (ln.hit === 'gate' ? 0.3 : ln.hit === 'loop' ? 0.2 : 0.46);
  A.T1 = calm ? 1 : clamp(70 + A.reach * 30, 90, 300); A.T2 = calm ? 1 : 300;
  A.t = now; A.state = 'bump'; A.redAt = now + A.T1 - 40;
  if (ln.hit === 'gate') { const g = gates.find(q => q.cell === ln.cell); if (g) g.hitAt = now + A.T1; }
  else if (arrows[ln.who]) arrows[ln.who].hitAt = now + A.T1;
  shakeAt = now + A.T1; shakeDir = A.out;
  { const hp = pointOn(A.trk, A.trk.length - 1, A.out, A.k + A.reach + 0.52); marks.push({ x: hp.x, y: hp.y, t: now + A.T1 }); }   // a red-pen cross where it hit
  if (!calm) ln.path.forEach((c, j) => { const m = L.mirAt.get(c); if (m) m.hitAt = now + A.T1 * Math.sqrt((j + 1) / Math.max(1, A.reach)); });
  sfx.thud(A.T1 / 1000);
  const my = epoch;
  let dead = false;
  if (save.hearts && !endless()) { hearts--; dead = hearts <= 0; }
  if (mode === 'rush' && rush) { rush.left -= 5000; rush.miss++; rush.hitAt = performance.now(); rushHud(); const rc = $('rushClock'); rc.classList.remove('hit'); void rc.offsetWidth; rc.classList.add('hit'); }
  setTimeout(() => { if (my !== epoch) return; buzz(dead ? [30, 50, 70] : 28); hud(true); }, A.T1);
  if (ln.hit === 'gate') toastOnce('gate', 'That seal lifts when the arrow carrying the same mark leaves.');
  if (dead) lose(A.T1 + 560); else saveRun();
  kick(A.T1 + A.T2 + 800);
}

/* ---------- pull the thread: hold an arrow and it keeps going while there is only one way to carry on ---------- */
function openArrows() {
  if (S3) return open3();
  const out = [];
  for (let i = 0; i < arrows.length; i++) {
    const A = arrows[i];
    if (A.state === 'idle' && (!laneOf(L.w, L.h, occ, A, 0).hit || (A.two && !laneOf(L.w, L.h, occ, A, 1).hit))) out.push(i);
  }
  return out;
}
function startPull(i) {
  const A = S3 ? S3.arrows[i] : arrows[i];
  if (over || !A || A.state !== 'idle') return;
  pull = { n: 0, held: true, my: epoch, t: 0 };
  pullStep(i);
}
function pullStep(i) {
  if (!pull || pull.my !== epoch || over) return endPull();
  const before = openArrows();
  if (!before.includes(i)) return endPull();
  pull.n++;
  if (pull.n > bestPull) bestPull = pull.n;
  if (pull.n >= 2) {
    const el = $('pull'); $('pullN').textContent = pull.n; el.hidden = false;
    el.classList.remove('tick'); void el.offsetWidth; el.classList.add('tick');
  }
  tapArrow(i, 0, 0, true);                              // may finish the page, which ends the pull
  if (over || !pull) return endPull();
  const now = openArrows(), fresh = now.filter(j => !before.includes(j));
  let next = fresh.length === 1 ? fresh[0] : now.length === 1 ? now[0] : -1;
  if (next >= 0 && (S3 ? S3.arrows.some(B => B.i !== next && B.timer === 1 && B.state === 'idle') : arrows.some(B => B.i !== next && B.timer === 1 && onBoard(B)))) next = -1;     // one more move would run a countdown out: leave that to the player
  if (next >= 0 && pull.held) pull.t = setTimeout(() => pullStep(next), calm ? 60 : Math.max(55, 165 - pull.n * 8));
  else endPull();
}
function endPull() {
  if (!pull) return;
  clearTimeout(pull.t);
  const my = epoch; pull = null;
  setTimeout(() => { if (my === epoch && !pull) $('pull').hidden = true; }, 1100);
}

function lose(delay) {
  over = true;
  const my = epoch;
  if (mode === 'daily') save.dailyRun = null; else if (mode === 'level') save.run = null;
  save.st.clean = 0;
  persist();
  setTimeout(() => {
    if (my !== epoch) return;
    sfx.lose();
    $('loseKicker').textContent = mode === 'daily' ? 'Daily page' : mode === 'solid' ? (blockNo ? 'Block ' + blockNo : 'Daily block') : 'No. ' + current;
    openSheet('loseSheet');
  }, delay);
}

function finish() {
  if (endless()) return pageDone();
  over = true;
  const ms = playMs(), my = epoch, miss = mistakes, count = total, longest = bestPull;
  // a monument is judged by its size: a couple of slips in several hundred arrows is still a clean job
  const G0 = goldNow(), resc = !!G0, extra = resc ? G0.taps - G0.par + miss : 0;          // a gold arrow is judged by how few moves it took
  const stars = S3 && S3.big ? (miss <= Math.max(2, count * 0.012) ? 3 : miss <= count * 0.04 ? 2 : 1) : resc ? (extra <= 0 ? 3 : extra <= 2 ? 2 : 1) : clamp(3 - miss, 1, 3);
  const freed = !resc ? '' : (G0.taps === G0.par ? 'Freed in ' + G0.par + ' moves, the fewest it can be done in.' : 'Freed in ' + G0.taps + ' moves. It can be done in ' + G0.par + '.') + (miss ? (miss === 1 ? ' One mistake.' : ' ' + miss + ' mistakes.') : '');
  syncUndo();
  if (resc && mode !== 'solid' && !calm) {                  // the rest of the page peels away, so the picture under it is seen whole
    const t0 = performance.now() + 200, G = arrows[L.target], gx = G ? G.pts[0].x : L.w / 2, gy = G ? G.pts[0].y : L.h / 2;
    const rest = arrows.filter(A => A.state === 'idle');
    const dist = A => Math.hypot(A.pts[A.mid].x - gx, A.pts[A.mid].y - gy);
    rest.sort((a, b) => dist(a) - dist(b)).forEach((A, i) => { A.peelAt = t0 + Math.min(700, i * (700 / Math.max(1, rest.length))); });
    kick(1600);
  } else if (resc && mode !== 'solid') arrows.forEach(A => { if (A.state === 'idle') A.state = 'gone'; });
  let kicker, noteText, nextText, stampKey = '';
  if (pull) { clearTimeout(pull.t); pull = null; }
  if (mode === 'daily') {
    const t = today();
    markDay(t);
    if (save.daily.date === t && stars >= (save.daily.stars | 0)) { save.daily.stars = stars; save.daily.ms = Math.round(ms); }
    save.dailyRun = null;
    kicker = 'Daily page · ' + dayLabel(t);
    noteText = (freed ? freed + ' ' : '') + (save.streak > 1 ? save.streak + ' days in a row.' : 'First day of a new streak.');
    nextText = 'Back to the levels';
  } else if (mode === 'solid') {
    const n = blockNo;
    if (n === 0) {                                          // the daily block
      const t = today();
      markDay(t);
      if (save.dblock.date !== t || stars >= (save.dblock.stars | 0)) save.dblock = { date: t, stars, ms: Math.round(ms) };
      kicker = 'Daily block · ' + dayLabel(t);
      noteText = save.streak > 1 ? save.streak + ' days in a row.' : 'First day of a new streak.';
      nextText = 'Back to the blocks';
    } else {
      save.blocks[n] = Math.max(save.blocks[n] | 0, stars);
      if (n <= (save.blockBest | 0)) {
        save.block = n + 1; if (save.block > (save.blockBest | 0)) save.blockBest = save.block;
        if (n % 10 === 9 && save.blockBest < n + 2) save.blockBest = n + 2;       // the ninth block opens the monument and the next volume too: a monument is never in the way
      }      // a monument opened early does not unlock what follows
      kicker = S3.big ? S3.name : (S3.gold ? 'Gold block ' : S3.dense ? 'Dense block ' : 'Block ') + n;
      if (S3.big && save.mruns) delete save.mruns[n];
      noteText = freed || (miss === 0 ? 'Not one mistake.' : miss === 1 ? 'One mistake on the way.' : miss + ' mistakes on the way.');
      if (S3.big) { const got = giveTool('lantern', 3, true); if (got) noteText += ' Earned ' + got + (got === 1 ? ' Lantern.' : ' Lanterns.'); }
      if (miss === 0 && !hinted) { const got = giveTool('eraser', 1, true); if (got) noteText += ' Done clean with no help: you earned an Eraser.'; }
      if (S3.gold && !S3.rewound && G0 && G0.taps <= G0.par && miss === 0) { const got = giveTool('rewind', 1, true); if (got) noteText += ' Freed in the fewest moves: you earned a Rewind.'; }
      nextText = 'Next block';
    }
    if (!calm) finale3();                                 // it unfolds, or comes apart
    drawNet3();
  } else {
    const n = current;
    save.stars[n] = Math.max(save.stars[n] | 0, stars);
    save.level = n + 1; if (save.level > save.best) save.best = save.level;
    save.run = null;
    kicker = 'No. ' + n;
    noteText = freed || (miss === 0 ? 'Not one mistake.' : miss === 1 ? 'One mistake on the way.' : miss + ' mistakes on the way.');
    if (n % 10 === 0) noteText = 'Chapter finished. Next: ' + chapterInfo(n / 10).name + '.';
    nextText = 'Next level';
    const pic = (L.art && SHAPE_INFO[L.art] && SHAPE_INFO[L.art].pic) || SHAPE_INFO[L.shape].pic;
    if (pic) {
      stampKey = pic.key;
      if (!save.pics[pic.key]) { save.pics[pic.key] = n; noteText = 'Uncovered and stamped into your sketchbook: ' + pic.name + '.' + (n % 10 === 0 ? ' Next chapter: ' + chapterInfo(n / 10).name + '.' : ''); }
    }
  }
  const gain = recordWin({ miss, count: resc ? G0.taps : count, ms, longest, solid: mode === 'solid', dense: mode === 'solid' && S3.dense, key: mode === 'solid' ? (blockNo ? 'B' + blockNo : '') : mode === 'daily' ? '' : 'L' + current });
  if (gain.best) noteText += ' A new best time.';
  if (gain.rankUp) {                                   // a new rank brings its pen, and the next page is drawn with it
    const np = PENS[Math.min(PENS.length - 1, rankOf(starsAll()).i)];
    noteText += ' New rank: ' + gain.rankUp + ', with a new pen: the ' + np.name.toLowerCase() + '.';
    save.pen = np.id; usePen(np.id); persist();
  }
  persist();
  winAt = performance.now() + (calm ? 0 : 240);
  const fin = !calm && mode === 'solid' && S3.fin ? (S3.big ? 2150 : S3.fin.kind === 'unfold' ? 1500 : 1450) : 0;       // the block has its moment before the card comes up
  kick(fin ? fin + 900 : 1800);
  setTimeout(() => { if (my === epoch) sfx.win(); }, 240);
  setTimeout(() => {
    if (my !== epoch) return;
    $('winKicker').textContent = kicker;
    $('winStars').hidden = false; $('againBtn').textContent = 'Play this one again';
    $('winTitle').textContent = resc ? (extra <= 0 ? 'Perfect rescue' : 'Freed') : miss === 0 ? 'Clean sheet' : 'All clear';
    $('winTime').textContent = clock(ms);
    $('winArrows').textContent = resc ? G0.taps : count;
    $('winArrowsBox').querySelector('dt').textContent = resc ? 'Moves' : 'Arrows';
    $('winMiss').textContent = miss;
    $('winNote').textContent = noteText;
    $('nextLabel').textContent = nextText;
    $('winPullBox').hidden = resc || longest < 3; $('winPull').textContent = longest; $('winArrowsBox').hidden = !resc && longest >= 3;
    $('pull').hidden = true;
    const st = [...$('winStars').children], card = $('winSheet').firstElementChild, wp = $('winPic');
    st.forEach(el => el.classList.remove('on'));
    wp.classList.remove('on'); wp.hidden = true;
    $('winStars').setAttribute('aria-label', stars + ' of 3 stars');
    openSheet('winSheet');
    showGains(gain, my);
    const thud = () => { try { if (!calm) card.animate([{ transform: 'none' }, { transform: 'translateY(2.5px)' }, { transform: 'none' }], { duration: 150, easing: 'ease-out' }); } catch (e) {} };
    st.forEach((el, i) => { if (i < stars) setTimeout(() => { if (my !== epoch) return; el.classList.add('on'); thud(); sfx.star(i); buzz(12); }, calm ? 0 : 520 + i * 230); });
    if (stampKey) setTimeout(() => {
      if (my !== epoch) return;
      wp.hidden = false; stampInto(wp, stampKey, true, theme.inkC); wp.classList.add('on'); thud(); buzz(18);
    }, calm ? 0 : 560 + stars * 230);
  }, calm ? 250 : fin || (mode !== 'solid' && L.artP && !endless() ? 1750 : 1050));      // a page first shows off the picture it uncovered
}

/* ---------- a run of quick, clean moves is counted out at the top of the page; every fifth gets a swash ---------- */
let streakT = 0;
function streakFx(n) {
  const box = $('streak');
  clearTimeout(streakT);
  if (n < 4) { if (!box.hidden) { box.classList.add('fade'); streakT = setTimeout(() => { box.hidden = true; }, 350); } return; }
  $('streakN').textContent = n;
  box.hidden = false; box.classList.remove('fade', 'pop');
  const mile = n % 5 === 0;
  if (mile) { box.classList.remove('mile'); void box.offsetWidth; box.classList.add('mile'); buzz([8, 40, 14]); }
  else { void box.offsetWidth; box.classList.add('pop'); }
  if (n === 5) box.classList.add('mile');
  streakT = setTimeout(() => { box.classList.add('fade'); streakT = setTimeout(() => { box.hidden = true; box.classList.remove('mile'); }, 350); }, 1500);
}

/* ---------- the pen case, under Stamps: every rank's pen, the one in use marked ---------- */
function buildPens(box) {
  const sec = el('section', 'book pens'), head = el('div', 'book-h'), grid = el('div', 'pen-grid'), open = pensOpen();
  head.appendChild(el('h2', '', 'Pens')); head.appendChild(el('p', 'book-n', open + ' of ' + PENS.length));
  sec.appendChild(head);
  PENS.forEach((pd, i) => {
    const on = i < open, cur = save.pen === pd.id || (!save.pen && i === 0), b = el('button', 'pen' + (on ? '' : ' shut') + (cur ? ' cur' : ''));
    b.type = 'button'; b.disabled = !on;
    const cv = document.createElement('canvas'); cv.className = 'pen-pic'; cv.setAttribute('aria-hidden', 'true');
    b.appendChild(cv);
    b.appendChild(el('b', '', pd.name));
    b.appendChild(el('span', '', on ? (cur ? 'In use' : pd.what) : RANKS[i][1] + ' rank · ' + RANKS[i][0] + ' stars'));
    b.setAttribute('aria-label', pd.name + (on ? (cur ? ', in use' : ', ' + pd.what) : ', locked. Reach ' + RANKS[i][1] + ' at ' + RANKS[i][0] + ' stars.'));
    if (cur) b.setAttribute('aria-pressed', 'true');
    b.addEventListener('click', () => {
      if (!on || save.pen === pd.id) return;
      save.pen = pd.id; persist(); usePen(pd.id);
      for (const A of arrows) if (A.state !== 'gone') shapeArrow(A);
      [...grid.children].forEach((x, j) => { x.classList.toggle('cur', j === i); x.querySelector('span').textContent = j < open ? (j === i ? 'In use' : PENS[j].what) : x.querySelector('span').textContent; });
      buzz(10); kick(300);
    });
    grid.appendChild(b);
    requestAnimationFrame(() => penPic(cv, pd.id, on));
  });
  sec.appendChild(grid);
  box.appendChild(sec);
}
/* a sample stroke in a given pen: one bent arrow and one straight, on the page's own paper */
function penPic(cv, id, on) {
  const r = cv.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 3), w = r.width || 140, h = r.height || 54;
  cv.width = Math.round(w * d); cv.height = Math.round(h * d);
  const c = cv.getContext('2d'), keep = PEN, keepT = theme, gw = 6, gh = 2, S = Math.min(w / (gw + 0.4), h / (gh + 0.5));
  usePen(id); theme = THEMES.black;                    // the contents are always on light paper, whatever page is open
  c.fillStyle = rgb(theme.boardC); rrect(c, 0, 0, cv.width, cv.height, 4 * d); c.fill();
  const far = performance.now() + 1e7, cell = (x, y) => y * gw + x;
  const mk = (cells, dir) => makeArrow({ cells: cells.map(q => cell(q[0], q[1])), dir, two: false, dir2: -1, timer: 0 }, 0, gw, -1e9, null);
  const list = [mk([[0, 1], [0, 0], [1, 0], [2, 0], [3, 0]], 0), mk([[2, 1], [3, 1], [4, 1]], 0)];
  list[0].ci = 1; list[1].ci = 0;
  c.setTransform(d * S, 0, 0, d * S, d * (w - gw * S) / 2, d * (h - gh * S) / 2);
  c.lineCap = 'round'; c.lineJoin = 'round';
  const v = { S, X: 0, Y: 0, dpr: d };
  const lw0 = lwNow; lwNow = clamp(LW * S, 3.3, 8.6) / S;
  c.globalAlpha = on ? 1 : 0.32;
  for (const A of list) { const fx = look(A, -2, far); fx.badge = false; paint(c, v, A, fx, far); }
  c.globalAlpha = 1;
  lwNow = lw0; PEN = keep; theme = keepT;
}

/* ---------- the endless modes ---------- */
function shuffledThemes(seed) { const r = rngFrom(seed), k = THEME_KEYS.slice(); for (let i = k.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [k[i], k[j]] = [k[j], k[i]]; } return k; }
const tierNow = () => Math.min(5, Math.floor((save.best - 1) / 10));
function startRush() {
  const seed = (Date.now() % 1000003) + 1;
  rush = { seed, tier: tierNow(), k: 0, pages: 0, arrows: 0, miss: 0, left: 180000, last: performance.now(), done: false, hitAt: -1e9, themes: shuffledThemes(seed), t: 0 };
  zen = null;
  if (!save.rush || typeof save.rush !== 'object') save.rush = { best: 0, plays: 0 };
  save.rush.plays++; persist();
  go('rush', 0, null);
  clearTimeout(rushT); rushT = setTimeout(rushTick, 400);
}
function startZen() {
  const seed = (Date.now() % 1000003) + 7;
  zen = { seed, tier: tierNow(), k: 0, pages: 0, themes: shuffledThemes(seed) };
  rush = null;
  go('zen', 0, null);
}
let rushT = 0;
/* the clock runs only while a Rush page is on screen: it stops for the menu, the contents, a rule card or another app */
function rushTick() {
  if (!rush || rush.done) return;
  if (mode !== 'rush') { rush = null; rushHud(); return; }
  const now = performance.now(), paused = document.hidden || turning || !$('menuSheet').hidden || !$('introSheet').hidden || !$('map').hidden;
  if (!paused) rush.left -= now - rush.last;
  rush.last = now;
  rushHud();
  if (rush.left <= 0) { rushOver(); return; }
  rushT = setTimeout(rushTick, 200);
}
function rushHud() {
  const el2 = $('rushClock'), on = mode === 'rush' && !!rush;
  el2.hidden = !on;
  if (!on) return;
  const t = Math.max(0, Math.ceil(rush.left / 1000));
  el2.textContent = Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
  el2.classList.toggle('low', t <= 20);
  if (performance.now() - rush.hitAt > 700) el2.classList.remove('hit');
}
/* a page of Rush or Zen is done: no card, straight on to the next */
function pageDone() {
  over = true;
  const my = epoch, R = mode === 'rush' ? rush : zen;
  if (pull) { clearTimeout(pull.t); pull = null; }
  R.pages++;
  if (mode === 'rush') rush.arrows += L.kind === 'rescue' ? L.taps : total;
  winAt = performance.now(); sfx.star(Math.min(2, R.pages % 3)); buzz(14); kick(1000);
  showToast(mode === 'rush' ? R.pages + (R.pages === 1 ? ' page' : ' pages') : 'Page ' + R.pages + ' done.', 1100);
  setTimeout(() => {
    if (my !== epoch || (mode === 'rush' && (!rush || rush.done))) return;
    R.k++;
    go(mode, R.k, null);
  }, mode === 'rush' ? 380 : 950);
}
function rushOver() {
  rush.done = true; over = true;
  const my = epoch, best = save.rush.best | 0, got = rush.pages, isBest = got > best && got > 0;
  if (isBest) save.rush.best = got;
  persist();
  sfx.win(); buzz([20, 60, 20]);
  setTimeout(() => {
    if (my !== epoch) return;
    $('winKicker').textContent = 'Rush · three minutes';
    $('winTitle').textContent = got + (got === 1 ? ' page' : ' pages');
    $('winNote').textContent = isBest ? (best ? 'A new best. The old one was ' + best + '.' : 'Your first Rush. Beat it next time.') : 'Your best is ' + best + (best === 1 ? ' page.' : ' pages.');
    $('winTime').textContent = '3:00'; $('winArrows').textContent = rush.arrows; $('winMiss').textContent = rush.miss;
    $('winArrowsBox').querySelector('dt').textContent = 'Arrows'; $('winArrowsBox').hidden = false; $('winPullBox').hidden = true;
    $('winStars').hidden = true; $('winPic').hidden = true; $('winEarn').hidden = true; $('winGoal').hidden = true;
    $('nextLabel').textContent = 'Rush again'; $('againBtn').textContent = 'Back to the pages';
    openSheet('winSheet');
  }, calm ? 100 : 500);
}

/* ---------- drawing ---------- */
function drawSym(c, x, y, sym, r) {
  c.beginPath();
  if (sym === 0) c.arc(x, y, r * 0.86, 0, TAU);
  else if (sym === 1) c.rect(x - r * 0.76, y - r * 0.76, r * 1.52, r * 1.52);
  else if (sym === 2) { c.moveTo(x, y - r); c.lineTo(x + r * 0.95, y + r * 0.72); c.lineTo(x - r * 0.95, y + r * 0.72); c.closePath(); }
  else { c.moveTo(x, y - r * 1.08); c.lineTo(x + r * 0.86, y); c.lineTo(x, y + r * 1.08); c.lineTo(x - r * 0.86, y); c.closePath(); }
  c.fill();
}
function drawNumber(c, v, x, y, n, col) {
  c.save();
  c.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
  c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = 'italic 700 ' + ((n > 9 ? 0.5 : 0.64) * v.S).toFixed(1) + 'px "Fraunces","Iowan Old Style",Georgia,serif';
  c.fillText(String(n), x * v.S + v.X - 0.02 * v.S, y * v.S + v.Y + 0.04 * v.S);
  c.restore();
}
function drawBadges(c, v, A, x, y, now) {
  if (A.keyFor >= 0) {                                 // the mark that lifts the matching seal
    c.fillStyle = rgb(RED); c.beginPath(); c.arc(x, y, 0.34, 0, TAU); c.fill();
    c.fillStyle = rgb(theme.boardC); drawSym(c, x, y, A.sym, 0.17);
    return;
  }
  const lateFor = now - A.lateAt;
  if (A.timer > 0 || (lateFor >= 0 && lateFor < 700)) {  // a countdown: a ringed numeral
    const urgent = A.timer <= 2, tick = now - A.tickAt, col = rgb(urgent ? RED : theme.inkC);
    let r = 0.44, alpha = 1;
    if (tick >= 0 && tick < 240) r *= 1 + 0.3 * Math.sin((Math.PI * tick) / 240);
    if (A.timer <= 0) { alpha = 1 - lateFor / 700; r *= 1 + 0.5 * (lateFor / 700); }
    else if (urgent && !calm) r *= 1 + 0.07 * Math.sin(now / 110);
    c.globalAlpha = alpha;
    c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();           // a solid counter with the number cut out of it: it has to be read at a glance
    c.strokeStyle = rgb(theme.boardC); c.lineWidth = 0.045; c.stroke();
    if (A.timer > 0) drawNumber(c, v, x, y, A.timer, rgb(theme.boardC));
    c.globalAlpha = 1;
  }
}

/* Work out how an arrow looks this frame (path, colour, effects). Returns null if it is not drawn. */
/* Each arrow gets a colour of card from the page's set, never the same as an arrow it touches, and the colours used
   about equally often. */
function colourArrows(list, w, seed) {
  const at = new Map(), P = theme.stripC.length;
  list.forEach((A, i) => { A.ci = -1; for (const c of A.cells) at.set(c, i); });
  const nb = list.map(() => new Set());
  list.forEach((A, i) => {
    for (const c of A.cells) {
      const x = c % w;
      for (const d of [x > 0 ? c - 1 : -1, x < w - 1 ? c + 1 : -1, c - w, c + w]) { const j = d >= 0 ? at.get(d) : undefined; if (j !== undefined && j !== i) nb[i].add(j); }
    }
  });
  const used = new Array(P).fill(0), order = list.map((A, i) => i).sort((a, b) => nb[b].size - nb[a].size || a - b);
  for (const i of order) {
    const bad = new Set();
    for (const j of nb[i]) if (list[j].ci >= 0) bad.add(list[j].ci);
    let best = -1;
    for (let q = 0; q < P; q++) { const k = (q + seed) % P; if (!bad.has(k) && (best < 0 || used[k] < used[best])) best = k; }
    if (best < 0) best = (i + seed) % P;
    list[i].ci = best; used[best]++;
  }
}
const stripOf = A => theme.stripC[((A.ci | 0) % theme.stripC.length + theme.stripC.length) % theme.stripC.length];
/* a five-pointed star, for the tail of the gold arrow */
function starInto(p, x, y, r) {
  for (let j = 0; j < 10; j++) { const a = -Math.PI / 2 + (j * Math.PI) / 5, q = j & 1 ? r * 0.45 : r; p[j ? 'lineTo' : 'moveTo'](x + q * Math.cos(a), y + q * Math.sin(a)); }
  p.closePath();
}
function look(A, idx, now) {
  if (A.state === 'gone') return null;
  const k = A.k, gold = !!A.gold || (!!L && !S3 && L.kind === 'rescue' && idx === L.target);
  let off = 0, grow = 1, lw = lwNow * inkBold, col = gold ? goldC() : manyInk ? stripOf(A) : theme.inkC, glow = 0, stopped = 0;
  let peel = 0;
  if (A.state === 'idle') {
    const e = now - A.born;
    if (e < 0) return null;
    if (e < INTRO) { const q = e / INTRO; grow = 1 - Math.pow(1 - q, 3); }
    if (A.peelAt > 0 && now > A.peelAt) { peel = (now - A.peelAt) / 460; if (peel >= 1) { A.state = 'gone'; return null; } }
  } else if (A.state === 'out') {
    const p = (now - A.t) / A.T;
    if (p >= 1) { A.state = 'gone'; return null; }
    off = A.D * (0.18 * p + 0.82 * p * p);
  } else if (A.state === 'bump') {
    const e = now - A.t;
    if (e < A.T1) { const q = e / A.T1; off = A.reach * q * q; }
    else if (e < A.T1 + A.T2) { const q = (e - A.T1) / A.T2, r = 1 - q; off = Math.max(0, A.reach * r * r * r + 0.07 * Math.sin(q * TAU * 2) * r); }
    else { A.state = 'idle'; A.end = 0; A.trk = null; }
  }
  const moving = A.state !== 'idle' && A.trk;                       // on the move it follows its whole route, bends and all
  const P = moving ? A.trk : A.pts, n = P.length - 1, d = moving ? A.out : A.dir;
  const red = now - A.redAt;
  if (red >= 0 && red < 700) stopped = red < 420 ? 1 : 1 - (red - 420) / 280;
  const hit = now - A.hitAt;
  if (hit >= 0 && hit < 360) { const f = Math.sin((Math.PI * hit) / 360); lw *= 1 + 0.55 * f; stopped = Math.max(stopped, 0.7 * f); }
  if (stopped > 0) col = blend(col, RED, stopped);
  let hi = null;
  if (idx === hint) {
    glow = 0.6 + 0.4 * Math.sin((now - hintFrom) / 130);
    const p = (now - hintFrom) / 300;                               // the highlighter is drawn along the arrow, tail to head
    if (p < 1 && k * p > 0.05) {
      const Q = [A.pts[0]], a1 = k * p;
      for (let i = 1; i < a1; i++) Q.push(A.pts[i]);
      Q.push(pointOn(A.pts, k, A.dir, a1));
      hi = new Path2D(); stemInto(hi, Q, PEN.r);
    } else if (p < 1) glow = 0;
  }
  const pulse = now - A.pulseAt;
  if (pulse >= 0 && pulse < 900) glow = Math.max(glow, Math.sin((Math.PI * pulse) / 900));
  if (idx === pressed) lw *= 1.4;

  let stem = A.stem, heads = A.heads, dot = A.dot, bx = A.pts[A.mid].x, by = A.pts[A.mid].y, len = A.k, Qv = A.pts;
  if (gold && !A.two) { dot = A.star || (A.star = new Path2D()); if (!A.starDone) { starInto(dot, A.pts[0].x, A.pts[0].y, 0.27); A.starDone = true; } }
  if (off > 0 || grow < 1 || moving) {
    const a0 = off, a1 = off + k * grow;
    if (a1 - a0 < 0.04) return null;
    const Q = [pointOn(P, n, d, a0)];
    for (let i = Math.floor(a0) + 1; i < a1 && i <= n; i++) Q.push(P[i]);
    Q.push(pointOn(P, n, d, a1));
    const m = Q.length;
    stem = new Path2D(); heads = new Path2D(); dot = null;
    stemInto(stem, Q, PEN.r); len = a1 - a0; Qv = Q;
    const [ux, uy] = headingAt(P, n, d, a1);
    headInto(heads, Q[m - 1].x, Q[m - 1].y, ux, uy);
    if (A.two) {
      const [bx2, by2] = headingAt(P, n, d, a0);
      headInto(heads, Q[0].x, Q[0].y, -bx2, -by2);
    } else if (gold) { dot = new Path2D(); starInto(dot, Q[0].x, Q[0].y, 0.27); }
    else if (PEN.dot) { const [tx, ty] = headingAt(P, n, d, a0); dot = new Path2D(); PEN.dot(dot, Q[0].x, Q[0].y, tx, ty); }
    const bp = pointOn(P, n, d, off + (moving && A.end ? k - A.mid : A.mid));
    bx = bp.x; by = bp.y;
  }
  const fx = A.fx || (A.fx = {});
  fx.peel = peel;
  fx.stem = stem; fx.heads = heads; fx.dot = dot; fx.hi = hi; fx.col = rgb(col); fx.lw = lw; fx.glow = glow; fx.bx = bx; fx.by = by; fx.badge = grow === 1; fx.gold = gold; fx.len = len; fx.two = A.two; fx.star = gold && !A.two; fx.Q = Qv; fx.lift = A.state === 'out' ? Math.min(1, off * 0.8) : 0;
  return fx;
}
function paint(c, v, A, fx, now) {
  if (PEN.finish) return paintStrip(c, v, A, fx, now);
  if (fx.glow > 0) {                                   // a hint is a stroke of highlighter under the ink
    c.globalAlpha = 0.55 + 0.35 * fx.glow; c.strokeStyle = HI_CSS; c.lineWidth = 0.58; c.stroke(fx.hi || fx.stem); c.globalAlpha = 1;
  }
  if (fx.gold) {                                       // the gold arrow sits in a wash of its own colour, so it is found at a glance
    c.globalAlpha = theme.dark ? 0.3 : 0.24; c.strokeStyle = rgb(goldC()); c.lineWidth = Math.max(fx.lw * 3.4, 0.5); c.stroke(fx.stem); c.globalAlpha = 1;
  }
  c.strokeStyle = c.fillStyle = fx.col;
  const pn = PEN, lw = fx.lw * pn.w;
  if (pn.cap) { c.lineCap = pn.cap; c.lineJoin = pn.join; }
  if (pn.nib && nibOK) {                              // a nib: the line is stroked through an oval pen held at a slant, thick down and thin across
    if (!pn.M) { pn.M = new DOMMatrix().rotateSelf(pn.nib[2]).scaleSelf(pn.nib[0], pn.nib[1]); pn.I = pn.M.inverse(); }
    if (fx.nSrc !== fx.stem) { fx.nP = new Path2D(); fx.nP.addPath(fx.stem, pn.I); fx.nSrc = fx.stem; }
    c.save(); c.transform(pn.M.a, pn.M.b, pn.M.c, pn.M.d, 0, 0); c.lineWidth = lw; c.stroke(fx.nP); c.restore();
  } else if (pn.taper) {                               // a brush: it goes down fine and swells towards the head
    if (fx.bSrc !== fx.stem || fx.bLw !== lw) { fx.bP = brushPath(fx.Q, pn.r, lw, fx.two); fx.bSrc = fx.stem; fx.bLw = lw; }
    c.fill(fx.bP);
  } else { c.lineWidth = lw; c.stroke(fx.stem); }
  if (pn.groove) { c.strokeStyle = rgb(theme.boardC); c.lineWidth = lw * pn.groove; c.stroke(fx.stem); c.strokeStyle = fx.col; }
  if (pn.open) { c.lineWidth = lw; c.stroke(fx.heads); }
  else { c.lineWidth = 0.035; c.fill(fx.heads); c.stroke(fx.heads); }
  if (fx.dot) { if (pn.ring && !fx.star) { c.lineWidth = lw * pn.ring; c.stroke(fx.dot); } else c.fill(fx.dot); }
  if (pn.cap) { c.lineCap = 'round'; c.lineJoin = 'round'; }
  if (fx.badge) drawBadges(c, v, A, fx.bx, fx.by, now);
}
/* An arrow as a strip of card cut to a point: its shadow on the page (further off while it is lifted and moving),
   the strip, the paper's finish, and a fold of light down its middle. */
function paintStrip(c, v, A, fx, now) {
  const sw = STRIP_W * (0.88 + 0.12 * (fx.lw / lwNow)), tail = !fx.two && fx.Q ? fx.Q[0] : null, lift = fx.lift || 0;
  if (fx.glow > 0) { c.globalAlpha = 0.55 + 0.4 * fx.glow; c.strokeStyle = HI_CSS; c.lineWidth = sw + 0.36; c.lineCap = 'round'; c.stroke(fx.hi || fx.stem); c.globalAlpha = 1; }
  c.lineCap = 'butt'; c.lineJoin = 'round';
  c.save(); c.translate(0.03 + 0.1 * lift, 0.05 + 0.18 * lift); c.globalAlpha = 1 - 0.4 * lift;
  c.fillStyle = c.strokeStyle = theme.shadow; stripShape(c, fx, sw, tail); c.restore();
  c.fillStyle = c.strokeStyle = fx.col; stripShape(c, fx, sw, tail);
  paperFinish(c, fx, sw, tail);
  c.strokeStyle = 'rgba(255,255,255,' + (theme.dark ? 0.2 : 0.3) + ')'; c.lineWidth = 0.04; c.lineCap = 'round'; c.stroke(fx.stem);
  if (fx.dot) { c.fillStyle = 'rgba(255,255,255,0.94)'; c.fill(fx.dot); }
  c.lineCap = 'round';
  if (fx.badge) drawBadges(c, v, A, fx.bx, fx.by, now);
}
function stripShape(c, fx, sw, tail) {
  c.lineWidth = sw; c.stroke(fx.stem); c.fill(fx.heads);
  if (tail) { c.beginPath(); c.arc(tail.x, tail.y, sw / 2, 0, TAU); c.fill(); }
}
/* the paper finishes, as small tiles laid over the strip */
const FINISH = {};
function finishTile(kind) {
  if (FINISH[kind] !== undefined) return FINISH[kind];
  const n = 64, cv = document.createElement('canvas'), x = cv.getContext('2d');
  cv.width = cv.height = n;
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  if (kind === 'kraft') { for (let i = 0; i < 260; i++) { x.fillStyle = rnd() < 0.6 ? 'rgba(60,35,10,' + (0.12 + rnd() * 0.18) + ')' : 'rgba(255,240,210,' + (0.15 + rnd() * 0.2) + ')'; x.fillRect(rnd() * n, rnd() * n, 1 + rnd() * 3, 0.8 + rnd()); } }
  else if (kind === 'linen') { x.strokeStyle = 'rgba(255,255,255,0.22)'; x.lineWidth = 1; for (let i = 0; i < n; i += 4) { x.beginPath(); x.moveTo(i + 0.5, 0); x.lineTo(i + 0.5, n); x.moveTo(0, i + 2.5); x.lineTo(n, i + 2.5); x.stroke(); } x.strokeStyle = 'rgba(0,0,0,0.08)'; for (let i = 2; i < n; i += 4) { x.beginPath(); x.moveTo(i + 0.5, 0); x.lineTo(i + 0.5, n); x.stroke(); } }
  else if (kind === 'washi') { x.fillStyle = 'rgba(255,255,255,0.42)'; for (let yy = 0; yy < 4; yy++) for (let xx = 0; xx < 4; xx++) { const cx2 = xx * 16 + (yy % 2 ? 8 : 0) + 4, cy2 = yy * 16 + 6; x.beginPath(); x.arc(cx2 % n, cy2, 2.6, 0, TAU); x.fill(); } }
  else if (kind === 'graph') { x.strokeStyle = 'rgba(255,255,255,0.32)'; x.lineWidth = 1; for (let i = 0; i <= n; i += 8) { x.beginPath(); x.moveTo(i + 0.5, 0); x.lineTo(i + 0.5, n); x.moveTo(0, i + 0.5); x.lineTo(n, i + 0.5); x.stroke(); } }
  else if (kind === 'marble') { x.lineWidth = 1.6; for (let k = 0; k < 5; k++) { x.strokeStyle = k % 2 ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.13)'; x.beginPath(); for (let i = 0; i <= n; i += 2) { const yy = (k * 13 + 6 + 5 * Math.sin((i / n) * TAU * 2 + k) + 3 * Math.sin((i / n) * TAU * 5 + k * 2)) % n; i ? x.lineTo(i, yy) : x.moveTo(i, yy); } x.stroke(); } }
  else { FINISH[kind] = null; return null; }
  let pat = null;
  try { pat = ctx.createPattern(cv, 'repeat'); if (pat && pat.setTransform && typeof DOMMatrix === 'function') pat.setTransform(new DOMMatrix().scale(1 / 48)); else pat = null; } catch (e) { pat = null; }
  FINISH[kind] = pat;
  return pat;
}
let sheenG = null, sheenFor = '';
function paperFinish(c, fx, sw, tail) {
  const k = PEN.finish;
  if (k === 'plain') return;
  if (k === 'origami') {                                // a fold: the far half of the strip a shade darker
    c.save(); c.translate(sw * 0.25, sw * 0.25); c.strokeStyle = 'rgba(0,0,0,0.13)'; c.lineWidth = sw * 0.5; c.lineCap = 'butt'; c.stroke(fx.stem); c.restore();
    return;
  }
  if (k === 'gold') {                                   // bands of light across the whole page, as on beaten metal
    const key2 = (L ? L.w + 'x' + L.h : '') + theme.ink;
    if (!sheenG || sheenFor !== key2) {
      const W2 = L ? L.w : 8, H2 = L ? L.h : 8;
      sheenG = c.createLinearGradient(0, 0, W2, H2); sheenFor = key2;
      for (let i = 0; i <= 12; i++) sheenG.addColorStop(i / 12, i % 2 ? 'rgba(255,236,170,0.55)' : 'rgba(255,255,255,0)');
    }
    c.save(); c.strokeStyle = c.fillStyle = sheenG; stripShape(c, fx, sw, tail);
    c.strokeStyle = 'rgba(214,170,60,0.9)'; c.lineWidth = 0.045; c.stroke(fx.heads); c.restore();
    return;
  }
  const pat = finishTile(k);
  if (!pat) return;
  c.save(); c.strokeStyle = c.fillStyle = pat; stripShape(c, fx, sw, tail); c.restore();
}
/* how wide the pen's line can get, so a crossing cuts a wide enough gap under it */
const penSpan = lw => lw * PEN.w * (PEN.nib ? Math.max(PEN.nib[0], PEN.nib[1]) : 1);
const nibOK = typeof DOMMatrix === 'function' && typeof Path2D === 'function' && !!Path2D.prototype.addPath;
/* A brush stroke as a filled outline: the centre line follows the same rounded corners as the pen line, and the width
   swells from a fine start to full near the head (or to the middle, on a two-way arrow). */
function brushPath(Q, R, lw, two) {
  const pts = [], n = Q.length;
  const push = (x, y) => {
    const l = pts[pts.length - 1];
    if (l) { const d = Math.hypot(x - l.x, y - l.y); if (d < 1e-4) return; const k = Math.floor(d / 0.4); for (let i = 1; i <= k; i++) { const t = i / (k + 1); pts.push({ x: l.x + (x - l.x) * t, y: l.y + (y - l.y) * t }); } }
    pts.push({ x, y });
  };
  push(Q[0].x, Q[0].y);
  for (let i = 1; i < n - 1; i++) {
    const a = Q[i - 1], b = Q[i], e = Q[i + 1], l1 = Math.hypot(b.x - a.x, b.y - a.y), l2 = Math.hypot(e.x - b.x, e.y - b.y);
    if (l1 < 1e-6 || l2 < 1e-6) continue;
    const u1x = (b.x - a.x) / l1, u1y = (b.y - a.y) / l1, u2x = (e.x - b.x) / l2, u2y = (e.y - b.y) / l2;
    if (Math.abs(u1x * u2y - u1y * u2x) < 1e-6) { push(b.x, b.y); continue; }
    const rho = Math.min(R, l1 * (i === 1 ? 1 : 0.5), l2 * (i === n - 2 ? 1 : 0.5));
    const p1x = b.x - u1x * rho, p1y = b.y - u1y * rho, p2x = b.x + u2x * rho, p2y = b.y + u2y * rho;
    push(p1x, p1y);
    for (let k = 1; k < 6; k++) { const t = k / 6, w0 = (1 - t) * (1 - t), w1 = 2 * (1 - t) * t, w2 = t * t; pts.push({ x: w0 * p1x + w1 * b.x + w2 * p2x, y: w0 * p1y + w1 * b.y + w2 * p2y }); }
    pts.push({ x: p2x, y: p2y });
  }
  push(Q[n - 1].x, Q[n - 1].y);
  const m = pts.length, S = [0];
  for (let i = 1; i < m; i++) S.push(S[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  const T = S[m - 1] || 1, Lp = [], Rp = [];
  const wAt = t => { const u = two ? 1 - Math.abs(2 * t - 1) : Math.min(1, t / 0.82), e = 1 - (1 - u) * (1 - u); return lw * (two ? 0.62 + 0.38 * e : 0.56 + 0.44 * e); };      // fine at the tail, never a broken hairline
  for (let i = 0; i < m; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(m - 1, i + 1)], tl = Math.hypot(b.x - a.x, b.y - a.y) || 1, tx = (b.x - a.x) / tl, ty = (b.y - a.y) / tl, h = wAt(S[i] / T) / 2;
    Lp.push(pts[i].x - ty * h, pts[i].y + tx * h); Rp.push(pts[i].x + ty * h, pts[i].y - tx * h);
  }
  const p = new Path2D();
  p.moveTo(Lp[0], Lp[1]);
  for (let i = 1; i < m; i++) p.lineTo(Lp[2 * i], Lp[2 * i + 1]);
  for (let i = m - 1; i >= 0; i--) p.lineTo(Rp[2 * i], Rp[2 * i + 1]);
  const t0x = pts[1] ? pts[1].x - pts[0].x : 1, t0y = pts[1] ? pts[1].y - pts[0].y : 0, aL = Math.atan2(t0x, -t0y);
  p.arc(pts[0].x, pts[0].y, wAt(0) / 2, aL + Math.PI, aL, true);           // a round start, where the brush touched down
  p.closePath();
  return p;
}
/* Where two lines cross, the upper one is redrawn over a gap cut in the lower one, as in a knot diagram. */
function crossOver(c, v, b, list, now) {
  if (!list.length) return;
  c.save(); c.beginPath(); c.rect(b.x - 0.5, b.y - 0.5, 1, 1); c.clip();
  c.strokeStyle = rgb(theme.boardC);
  if (!PEN.finish) for (const A of list) { c.lineWidth = penSpan(A.fx.lw) + 0.32; c.stroke(A.fx.stem); }
  for (const A of list) paint(c, v, A, A.fx, now);
  c.restore();
}

function rrect(c, x, y, w, h, r) {
  c.beginPath();
  if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h);
}
/* a seal: a red chop stamp with its mark cut out */
function drawGate(c, g, now) {
  let sc = 1, alpha = 1;
  if (g.open) {
    const e = now - g.openAt;
    if (e >= 340) return;
    if (e > 0) { const q = e / 340; sc = 1 + 0.25 * q; alpha = 1 - q; }
  }
  const hit = now - g.hitAt;
  if (hit >= 0 && hit < 360) sc *= 1 + 0.16 * Math.sin((Math.PI * hit) / 360);
  const r = 0.39 * sc;
  c.globalAlpha = alpha;
  c.fillStyle = rgb(RED); rrect(c, g.x - r, g.y - r, 2 * r, 2 * r, 0.08); c.fill();
  c.strokeStyle = rgb(theme.boardC); c.lineWidth = 0.035; rrect(c, g.x - r + 0.075, g.y - r + 0.075, 2 * r - 0.15, 2 * r - 0.15, 0.04); c.stroke();
  c.fillStyle = rgb(theme.boardC); drawSym(c, g.x, g.y, g.sym, 0.15 * sc);
  c.globalAlpha = 1;
}
/* a deflector: a short double stroke across the cell, in pencil; it darkens for a moment when an arrow turns on it */
function drawMirror(c, m, now) {
  if (m.swing) return drawSwing(c, m, now);
  const e = now - m.hitAt, f = e >= 0 && e < 320 ? Math.sin((Math.PI * e) / 320) : 0;
  if (PEN.finish) {                                    // a small mirror tile set into the sheet: a bright bar in a dark square
    const s = m.kind === 1 ? -1 : 1, r = 0.4 * (1 + 0.08 * f), q = 0.27;
    c.fillStyle = theme.shadow; rrect(c, m.x - r + 0.03, m.y - r + 0.06, 2 * r, 2 * r, 0.12); c.fill();
    c.fillStyle = rgb(blend(theme.inkC, theme.boardC, theme.dark ? 0.55 : 0.12)); rrect(c, m.x - r, m.y - r, 2 * r, 2 * r, 0.12); c.fill();
    c.strokeStyle = rgb(blend(theme.boardC, HI, 0.15 + 0.6 * f)); c.lineWidth = 0.13; c.lineCap = 'round';
    c.beginPath(); c.moveTo(m.x - q, m.y - s * q); c.lineTo(m.x + q, m.y + s * q); c.stroke();
    return;
  }
  const s = m.kind === 1 ? -1 : 1, r = 0.3 * (1 + 0.2 * f), o = 0.058;       // '/' rises to the right, '\' falls
  c.strokeStyle = rgb(blend(theme.softC, theme.inkC, 0.5 + 0.5 * f)); c.lineWidth = 0.062 * (1 + 0.45 * f);
  c.beginPath();
  c.moveTo(m.x - r - s * o, m.y - s * r + o); c.lineTo(m.x + r - s * o, m.y + s * r + o);
  c.moveTo(m.x - r + s * o, m.y - s * r - o); c.lineTo(m.x + r + s * o, m.y + s * r - o);
  c.stroke();
}
/* a swinging slash: a solid bar of ink on a pin, with a quarter-circle tick showing it can turn; it swings round
   through a right angle as an arrow passes over it */
function drawSwing(c, m, now) {
  const at = k => (k === 1 ? -Math.PI / 4 : Math.PI / 4), e = now - m.flipAt;
  let a = at(m.kind);
  if (m.from !== m.kind) {
    if (e < 0) a = at(m.from);
    else if (e < 260) { const q = e / 260, s2 = 1 - Math.pow(1 - q, 3) + Math.sin(q * Math.PI) * 0.12; a = at(m.from) + (at(m.kind) - at(m.from)) * s2; }
  }
  const r = 0.44, ux = Math.cos(a) * r, uy = Math.sin(a) * r, ink = rgb(theme.inkC), hit = now - m.hitAt, f = hit >= 0 && hit < 320 ? Math.sin((Math.PI * hit) / 320) : 0;
  const px = cam && cam.s > 0 && !m.art ? 1 / cam.s : 0;              // on a big page, where a cell is small on screen, the bar and pin keep a readable size
  c.fillStyle = rgb(blend(theme.boardC, theme.inkC, theme.dark ? 0.1 : 0.06));               // a little disc of shade, so it reads as a thing on the page
  c.beginPath(); c.arc(m.x, m.y, 0.42, 0, TAU); c.fill();
  c.strokeStyle = rgb(blend(theme.softC, theme.inkC, 0.25)); c.lineWidth = Math.max(0.04, 1.3 * px);              // the arc it swings through
  c.beginPath(); c.arc(m.x, m.y, 0.33, at(1) + Math.PI / 2 - 0.3, at(2) + Math.PI / 2 + 0.3, true); c.stroke();
  c.strokeStyle = ink; c.lineWidth = Math.max(0.13, 3.4 * px) * (1 + 0.3 * f); c.lineCap = 'round';
  c.beginPath(); c.moveTo(m.x - ux, m.y - uy); c.lineTo(m.x + ux, m.y + uy); c.stroke();
  const pr = Math.min(0.17, Math.max(0.095, 3 * px));
  c.fillStyle = rgb(theme.boardC); c.beginPath(); c.arc(m.x, m.y, pr, 0, TAU); c.fill();
  c.strokeStyle = ink; c.lineWidth = Math.max(0.05, 1.5 * px); c.stroke();
}
/* The puzzle sits on a slightly lighter area of the page, ruled off with one fine pen line. */
function drawFrame(c, plate, S) {
  if (PEN.finish) {                                    // a sheet of card lying on the page
    c.save(); c.translate(0.08, 0.16); c.fillStyle = theme.shadow; c.globalAlpha = 0.55;
    for (const p of plate.paths) c.fill(p, plate.rule);
    c.restore();
    c.fillStyle = rgb(theme.boardC);
    for (const p of plate.paths) c.fill(p, plate.rule);
    return;
  }
  const t = Math.max(1.3 / S, 0.04), wide = 0.9;
  c.strokeStyle = rgb(theme.frameC); c.lineWidth = wide;
  for (const p of plate.paths) c.stroke(p);
  c.fillStyle = c.strokeStyle = rgb(theme.boardC); c.lineWidth = wide - 2 * t;
  for (const p of plate.paths) { c.fill(p, plate.rule); c.stroke(p); }
}

function draw(now) {
  if (cam.anim) {
    const a = cam.anim, p = clamp((now - a.t0) / a.T, 0, 1), e = 1 - Math.pow(1 - p, 3);
    cam.s = a.s0 + (a.s1 - a.s0) * e; cam.x = a.x0 + (a.x1 - a.x0) * e; cam.y = a.y0 + (a.y1 - a.y0) * e;
    if (p >= 1) cam.anim = null;
    syncFit();
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  if (!L) return;
  if (hint >= 0 && now - hintFrom > 2600) hint = -1;
  let sx = 0, sy = 0;
  const se = now - shakeAt;
  if (!calm && se >= 0 && se < 220) { const m = (1 - se / 220) * 3.4 * Math.cos(se * 0.075); sx = DX[shakeDir] * m; sy = DY[shakeDir] * m; }
  const S = cam.s, X = cam.x + sx, Y = cam.y + sy;
  VS = { S, X, Y, dpr };
  syncPaper();
  ctx.save();
  ctx.beginPath(); ctx.rect(0, view.y0 - 10, W, view.y1 - view.y0 + 20); ctx.clip();   // the board never runs under the controls
  ctx.setTransform(dpr * S, 0, 0, dpr * S, dpr * X, dpr * Y);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  drawFrame(ctx, L.plate, S);
  drawArt(ctx, now);
  // the dot grid of the page; a dot pops as an arrow's tail passes over it
  if (!PEN.finish) {
  const r0 = Math.max(1.4 / S, 0.055), wp = winAt >= 0 && !calm ? (now - winAt) / 900 : -1, rip = wp >= 0 && wp < 1.5;
  const cx = L.w / 2, cy = L.h / 2, far = Math.hypot(cx, cy);
  ctx.fillStyle = rgb(theme.dotC);
  ctx.beginPath();
  const lively = [];
  for (let i = 0; i < L.mask.length; i++) {
    if (!L.mask[i] || occ.h[i] === -2 || L.mir[i]) continue;
    const pop = now - popAt[i];
    if (rip || (pop >= 0 && pop < 320)) { lively.push(i); continue; }
    const x = (i % L.w) + 0.5, y = Math.floor(i / L.w) + 0.5;
    ctx.moveTo(x + r0, y); ctx.arc(x, y, r0, 0, TAU);
  }
  ctx.fill();
  for (const i of lively) {
    const x = (i % L.w) + 0.5, y = Math.floor(i / L.w) + 0.5, pop = now - popAt[i];
    let amp = pop >= 0 && pop < 320 ? Math.sin((Math.PI * pop) / 320) : 0;
    if (rip) amp = Math.max(amp, 1 - Math.abs(Math.hypot(x - cx, y - cy) / far - wp * 1.2) / 0.26);
    amp = Math.max(0, amp);
    ctx.fillStyle = rgb(blend(theme.dotC, theme.inkC, amp));
    ctx.beginPath(); ctx.arc(x, y, r0 * (1 + 1.9 * amp), 0, TAU); ctx.fill();
  }
  }
  for (const g of gates) drawGate(ctx, g, now);
  for (const m of L.mirrors) drawMirror(ctx, m, now);

  // a faint trace lingers for a moment where an arrow has just been lifted off the page
  ctx.strokeStyle = rgb(theme.inkC); ctx.lineWidth = lwNow;
  if (!PEN.finish) for (const A of arrows) {
    if ((A.state !== 'out' && A.state !== 'gone') || !A.t) continue;
    const e = now - A.t;
    if (e < 0 || e >= 620) continue;
    ctx.globalAlpha = 0.2 * (1 - e / 620); ctx.stroke(A.stem);
  }
  ctx.globalAlpha = 1;

  const wx0 = -X / S - 1, wy0 = -Y / S - 1, wx1 = (W - X) / S + 1, wy1 = (H - Y) / S + 1;
  const seen = A => A.bb[2] > wx0 && A.bb[0] < wx1 && A.bb[3] > wy0 && A.bb[1] < wy1;
  frameNo++;
  const moving = [];
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < arrows.length; i++) {
    const A = arrows[i];
    if (pass ? A.state === 'idle' || A.state === 'gone' : A.state !== 'idle' || !seen(A)) continue;
    const fx = look(A, i, now);
    if (!fx) continue;
    A.shown = frameNo;
    if (fx.peel > 0) {                                     // peeled off the sheet: lifts, drifts up and fades
      const q = fx.peel, e2 = q * q;
      ctx.save(); ctx.globalAlpha = 1 - e2; ctx.translate(fx.bx, fx.by - 0.7 * e2); ctx.rotate((A.i % 2 ? 1 : -1) * 0.12 * e2); ctx.scale(1 + 0.08 * q, 1 + 0.08 * q); ctx.translate(-fx.bx, -fx.by);
      fx.lift = Math.min(1, q * 2.2); paint(ctx, VS, A, fx, now); ctx.restore();
    } else paint(ctx, VS, A, fx, now);
    if (pass && A.overs && A.overs.size) moving.push(A);
  }
  if (drops.length) drawDrops(ctx, now);
  for (const b of L.bridges) {
    if (b.x < wx0 || b.x > wx1 || b.y < wy0 || b.y > wy1) continue;
    const o = (b.over ? occ.v : occ.h)[b.cell], top = [];
    if (o >= 0 && arrows[o].shown === frameNo) top.push(arrows[o]);
    for (const A of moving) if (A.shown === frameNo && A.overs.has(b.cell) && A !== arrows[o]) top.push(A);
    crossOver(ctx, VS, b, top, now);
  }
  // while a finger rests on an arrow, its way out is dotted in: where it would go, not whether it can
  if (pressed >= 0 && now - pressAt > 150 && arrows[pressed] && arrows[pressed].state === 'idle') {
    const A = arrows[pressed], ends = A.two ? [0, 1] : [0];
    for (const end of ends) {
      const from = end ? A.cells[0] : A.cells[A.k], lp = lanePath(L.w, L.h, L.mir, from, end ? A.dir2 : A.dir);
      if (!lp) continue;
      const P = [{ x: (from % L.w) + 0.5, y: Math.floor(from / L.w) + 0.5 }];
      for (const cc of lp.cells) P.push({ x: (cc % L.w) + 0.5, y: Math.floor(cc / L.w) + 0.5 });
      const q = P[P.length - 1];
      P.push({ x: q.x + DX[lp.out] * 0.75, y: q.y + DY[lp.out] * 0.75 });
      const hd = P[0], nx = P[1];                          // start just clear of the arrow's own head
      const m = Math.hypot(nx.x - hd.x, nx.y - hd.y) || 1;
      P[0] = { x: hd.x + ((nx.x - hd.x) / m) * 0.56, y: hd.y + ((nx.y - hd.y) / m) * 0.56 };
      const path = new Path2D(); stemInto(path, P);
      ctx.strokeStyle = rgb(theme.boardC); ctx.lineWidth = 0.3; ctx.globalAlpha = 0.85; ctx.stroke(path);
      ctx.setLineDash([0.001, 0.27]); ctx.strokeStyle = theme.ink; ctx.globalAlpha = 0.9; ctx.lineWidth = 0.1; ctx.stroke(path); ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }
  }
  // a red-pen cross where a blocked arrow hit something
  ctx.strokeStyle = rgb(RED); ctx.lineWidth = 0.06;
  for (const m of marks) {
    const e = now - m.t;
    if (e < 0 || e > 760) continue;
    const r = 0.14 * Math.min(1, 0.4 + e / 90);
    ctx.globalAlpha = e < 480 ? 1 : 1 - (e - 480) / 280;
    ctx.beginPath(); ctx.moveTo(m.x - r, m.y - r); ctx.lineTo(m.x + r, m.y + r); ctx.moveTo(m.x + r, m.y - r); ctx.lineTo(m.x - r, m.y + r); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // let a zoomed-in board fade out just before it reaches the controls
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.globalCompositeOperation = 'destination-out';
  let g = ctx.createLinearGradient(0, view.y0 - 10, 0, view.y0 + 6);
  g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, view.y0 - 11, W, 17);
  g = ctx.createLinearGradient(0, view.y1 - 6, 0, view.y1 + 10);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)');
  ctx.fillStyle = g; ctx.fillRect(0, view.y1 - 6, W, 17);
  ctx.globalCompositeOperation = 'source-over';
}

function frame(now) {
  raf = 0;
  if (S3) (GL3 ? drawGL3 : draw3)(now); else draw(now);
  if (!raf && (now < animUntil || cam.anim || urgentTimers() || (S3 && S3.busy))) raf = requestAnimationFrame(frame);      // (something drawn this frame may already have asked for the next)
}
const urgentTimers = () => !calm && !over && arrows.some(A => A.timer > 0 && A.timer <= 2 && A.state === 'idle');
function kick(ms) {
  animUntil = Math.max(animUntil, performance.now() + (ms || 0));
  if (!raf) raf = requestAnimationFrame(frame);
}

/* ---------- input: tap, drag to pan, pinch or wheel to zoom ---------- */
function segDist(x, y, a, b) {
  const vx = b.x - a.x, vy = b.y - a.y, l2 = vx * vx + vy * vy;
  const t = l2 ? clamp(((x - a.x) * vx + (y - a.y) * vy) / l2, 0, 1) : 0;
  return Math.hypot(x - a.x - vx * t, y - a.y - vy * t);
}
function pick(px, py) {
  if (!L) return -1;
  const x = (px - cam.x) / cam.s, y = (py - cam.y) / cam.s;
  let best = -1, bd = Math.max(0.8, 24 / cam.s);
  const near = [];
  for (let i = 0; i < arrows.length; i++) {
    const A = arrows[i];
    if (A.state !== 'idle' || x < A.bb[0] - bd || x > A.bb[2] + bd || y < A.bb[1] - bd || y > A.bb[3] + bd) continue;
    const P = A.pts, h = P[A.k];
    let d = segDist(x, y, h, { x: h.x + DX[A.dir] * 0.42, y: h.y + DY[A.dir] * 0.42 });
    if (A.two) d = Math.min(d, segDist(x, y, P[0], { x: P[0].x + DX[A.dir2] * 0.42, y: P[0].y + DY[A.dir2] * 0.42 }));
    for (let j = 0; j < A.k && d > 0; j++) d = Math.min(d, segDist(x, y, P[j], P[j + 1]));
    if (d < bd) { bd = d; best = i; }
    if (d < 0.5 + 22 / cam.s) near.push([i, d]);
  }
  /* On a big page a fingertip covers several cells. If the nearest arrow can't move but another one under the
     same fingertip, almost as near, can, the finger meant that one. */
  if (best >= 0 && cam.s < 30 && near.length > 1) {
    const occ2 = occ, blocked = j => { const A = arrows[j], a = laneOf(L.w, L.h, occ2, A, 0).hit; return a && !(A.two && !laneOf(L.w, L.h, occ2, A, 1).hit); };
    if (blocked(best)) {
      const lim = bd + Math.min(0.9, 9 / cam.s);
      let alt = -1, ad = 1e9;
      for (const [j, d] of near) if (j !== best && d < lim && d < ad && !blocked(j)) { alt = j; ad = d; }
      if (alt >= 0) return alt;
    }
  }
  return best;
}
const ptrs = new Map();
let gest = null;
const local = e => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
canvas.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
  const p = local(e);
  ptrs.set(e.pointerId, p);
  if (ptrs.size === 1) {
    const pk = over ? -1 : S3 ? (small3() ? -1 : pick3(p.x, p.y)) : pick(p.x, p.y), id = e.pointerId;
    if (S3) { S3.vx = S3.vy = 0; S3.drag = false; }
    gest = { type: 'tap', id, x: p.x, y: p.y, lx: p.x, ly: p.y, pk };
    pressed = pk; pressAt = performance.now(); kick(pk >= 0 ? 420 : 60);
    clearTimeout(holdT);
    if (pk >= 0) holdT = setTimeout(() => {              // held, not tapped: pull the thread from here
      if (!gest || gest.type !== 'tap' || gest.id !== id || over || goldNow() || !openArrows().includes(pk)) return;
      gest.type = 'pull'; pressed = -1; buzz(14); startPull(pk); kick(60);
    }, 340);
  } else if (ptrs.size === 2) {
    const [a, b] = [...ptrs.values()];
    gest = { type: 'pinch', d: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
    pressed = -1; cam.anim = null; clearTimeout(holdT); if (pull) pull.held = false; kick(60);
    if (S3) { S3.drag = false; S3.vx = S3.vy = 0; }
  }
});
canvas.addEventListener('pointermove', e => {
  const p = ptrs.get(e.pointerId);
  if (!p || !gest || (!L && !S3)) return;
  const q = local(e); p.x = q.x; p.y = q.y;
  if (gest.type === 'tap' && e.pointerId === gest.id && Math.hypot(p.x - gest.x, p.y - gest.y) > 10) {
    gest.type = 'pan'; gest.lx = p.x; gest.ly = p.y; pressed = -1; cam.anim = null; clearTimeout(holdT);
    if (S3) { S3.drag = true; S3.moveAt = performance.now() - 16; focus3(); }
  }
  if (S3) {                                             // on a block a drag turns it; two fingers do nothing
    if (gest.type === 'pan' && e.pointerId === gest.id) { turn3(p.x - gest.lx, p.y - gest.ly, performance.now()); gest.lx = p.x; gest.ly = p.y; kick(0); }
    else if (gest.type === 'pinch' && ptrs.size >= 2) {
      const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y) || 1, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      pinch3(gest, d, mx, my); gest.d = d; gest.mx = mx; gest.my = my; kick(0);
    }
    return;
  }
  if (gest.type === 'pan' && e.pointerId === gest.id) {
    cam.x += p.x - gest.lx; cam.y += p.y - gest.ly; gest.lx = p.x; gest.ly = p.y; clampCam(cam); kick(0);
  } else if (gest.type === 'pinch' && ptrs.size >= 2) {
    const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y) || 1, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    const wx = (gest.mx - cam.x) / cam.s, wy = (gest.my - cam.y) / cam.s, s = clamp((cam.s * d) / gest.d, cam.fit, cam.max);
    cam.s = s; cam.x = mx - wx * s; cam.y = my - wy * s; gest.d = d; gest.mx = mx; gest.my = my;
    clampCam(cam); syncFit(); kick(0);
  }
});
function endPointer(e, cancelled) {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.delete(e.pointerId);
  if (!gest) return;
  if (gest.type === 'pull' && e.pointerId === gest.id) {
    gest = null; if (pull) pull.held = false;            // letting go stops the pull after the arrow already moving
  } else if (gest.type === 'tap' && e.pointerId === gest.id) {
    const g = gest; gest = null; pressed = -1; clearTimeout(holdT);
    if (!cancelled) onTap(g.x, g.y, g.pk);
    kick(60);
  } else if (gest.type === 'pinch' && ptrs.size === 1) {
    const [id, p] = [...ptrs.entries()][0];
    if (S3) { zoomEnd3(); gest = { type: 'idle', id }; }       // after a pinch the finger left behind does not turn the block
    else gest = { type: 'pan', id, lx: p.x, ly: p.y };
  } else if (ptrs.size === 0) gest = null;
  if (S3 && ptrs.size === 0 && S3.drag) release3();
}
canvas.addEventListener('pointerup', e => endPointer(e, false));
canvas.addEventListener('pointercancel', e => endPointer(e, true));
canvas.addEventListener('wheel', e => {
  if (!L) return;
  e.preventDefault();
  const p = local(e);
  zoomAt(p.x, p.y, cam.s * Math.exp(-e.deltaY * 0.0016)); kick(0);
}, { passive: false });
function onTap(x, y, pk) {
  if (S3) {
    if (over) return;
    if (small3()) zoomAt3(x, y, 27 / S3.s, false);        // a monument seen whole: a tap takes you in to that place
    else if (pk >= 0) tap3(pk, x, y);
    return;
  }
  if (over || !L) return;
  if (pk >= 0) tapArrow(pk, (x - cam.x) / cam.s, (y - cam.y) / cam.s);
}

/* ---------- toasts, sheets, controls ---------- */
let toastT = 0, toastAt = 0;
function showToast(text, ms) {
  const el = $('toast'); el.textContent = text; el.hidden = false; toastAt = performance.now();
  clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; }, ms || 3600);
}
function hideToast() { clearTimeout(toastT); $('toast').hidden = true; }
function toastOnce(key, text) { if (save.seen['t_' + key]) return; save.seen['t_' + key] = 1; persist(); showToast(text, 4200); }
const openSheet = id => { $(id).hidden = false; };
const closeSheet = id => { $(id).hidden = true; };

const INTROS = {
  cross: { title: 'Crossings', text: 'Where one line jumps over another, the two do not block each other. Only something in the same lane does.' },
  mirrors: { title: 'Slashes', text: 'A slash on the page turns any arrow that runs into it. Follow the bend to see where the arrow really ends up.' },
  gates: { title: 'Seals', text: 'A red seal blocks its lane. It lifts when the arrow carrying the same mark leaves the page.' },
  timers: { title: 'Countdowns', text: 'A numbered arrow has to leave within that many moves. Every arrow you send off counts as one move. Miss it and you lose a heart.' },
  twoway: { title: 'Two-way arrows', text: 'An arrow with a head at each end can leave by either one. Tap near the head you want to lead.' },
  onelife: { title: 'Thin ice', text: 'In this chapter one mistake starts the page again. Look before you tap: rest a finger on an arrow to see where it would go.' },
  rush: { title: 'Rush', text: 'Three minutes. Clear as many pages as you can. A wrong tap costs five seconds, and the clock waits while a page turns.' },
  zen: { title: 'Zen', text: 'No hearts, no stars, no clock. A new page comes when you finish one. Leave whenever you like from the contents.' },
  nohint: { title: 'Without a net', text: 'No hints in this chapter. You have seen every rule by now; trust your eye.' },
  rescue: { title: 'The gold arrow', text: 'Get the gold arrow off the page. Send off only what stands in its way: the fewer moves you take, the more stars.' },
  swing: { title: 'Swinging slashes', text: 'A slash on a pin flips, / to \\, each time an arrow passes over it. Now the order matters: the wrong one can leave an arrow with no way out. Undo takes a move back.' },
};
let introQueue = [], laterToast = '';
function queueIntros() {
  introQueue = [];
  if (L.bridges.length && !save.seen.cross) introQueue.push('cross');
  if (L.mirrors.length && !save.seen.mirrors) introQueue.push('mirrors');
  if (gates.length && !save.seen.gates) introQueue.push('gates');
  if (arrows.some(A => A.timer > 0) && !save.seen.timers) introQueue.push('timers');
  if (arrows.some(A => A.two) && !save.seen.twoway) introQueue.push('twoway');
  if (L.kind === 'rescue' && !save.seen.rescue) introQueue.push('rescue');
  if (L.rule === 'onelife' && save.hearts && !save.seen.onelife) introQueue.push('onelife');
  if (L.rule === 'nohint' && !save.seen.nohint) introQueue.push('nohint');
  if (L.swing && !save.seen.swing) introQueue.push('swing');
  if (mode === 'rush' && !save.seen.rush) introQueue.unshift('rush');
  if (mode === 'zen' && !save.seen.zen) introQueue.unshift('zen');
  const my = epoch;
  if (introQueue.length) setTimeout(() => { if (my === epoch) nextIntro(); }, calm ? 50 : 700);
}
function nextIntro() {
  const key = introQueue.shift();
  if (!key) { closeSheet('introSheet'); if (laterToast) { showToast(laterToast, 6500); laterToast = ''; } return; }
  save.seen[key] = 1; persist();
  $('introTitle').textContent = INTROS[key].title;
  $('introText').textContent = INTROS[key].text;
  openSheet('introSheet');
  drawIntroArt(key);
}
function drawIntroArt(key) {
  const cv = $('introArt'), r = cv.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 3);
  cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d);
  const c = cv.getContext('2d'), gw = 7, gh = 3, S = Math.min(r.width / (gw + 0.6), r.height / (gh + 0.6));
  const v = { S, X: (r.width - gw * S) / 2, Y: (r.height - gh * S) / 2, dpr: d };
  const cell = (x, y) => y * gw + x, far = performance.now() + 1e7;
  let made = 0;
  const mk = (cells, dir, extra) => { const A = makeArrow(Object.assign({ cells: cells.map(q => cell(q[0], q[1])), dir, two: false, dir2: -1, timer: 0 }, extra || {}), 0, gw, -1e9, null); if (extra && extra.gold) A.gold = true; A.ci = (made++ * 2 + 1) % 6; return A; };
  let list = [], g = null, deck = null, slash = null;
  if (key === 'cross') {
    list = [mk([[0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [5, 1]], 0), mk([[3, 2], [3, 1], [3, 0]], 3)];
    deck = { x: 3.5, y: 1.5, over: 1 };
  } else if (key === 'mirrors') {
    list = [mk([[0, 2], [1, 2], [2, 2]], 0), mk([[6, 0], [6, 1], [6, 2]], 1)];
    slash = { x: 4.5, y: 2.5, kind: 1, hitAt: -1e9 };
  } else if (key === 'gates') {
    const k = mk([[6, 2], [6, 1], [6, 0]], 3); k.keyFor = 0; k.sym = 0;
    list = [mk([[0, 1], [1, 1], [2, 1]], 0), k];
    g = { x: 4.5, y: 1.5, sym: 0, open: false, openAt: 0, hitAt: -1e9 };
  } else if (key === 'timers') {
    list = [mk([[0, 1], [1, 1], [2, 1], [3, 1]], 0, { timer: 3 }), mk([[5, 2], [5, 1], [5, 0]], 3)];
  } else if (key === 'onelife' || key === 'nohint' || key === 'rush' || key === 'zen') {
    list = [mk([[0, 1], [1, 1], [2, 1], [3, 1], [3, 2]], 1), mk([[6, 2], [5, 2], [5, 1], [5, 0]], 3)];
  } else if (key === 'rescue') {
    list = [mk([[0, 1], [1, 1], [2, 1], [3, 1]], 0, { gold: true }), mk([[5, 2], [5, 1], [5, 0]], 3), mk([[6, 0], [6, 1], [6, 2]], 1)];
  } else if (key === 'swing') {
    list = [mk([[0, 2], [1, 2], [2, 2]], 0), mk([[6, 0], [6, 1], [6, 2]], 1)];
    slash = { x: 4.5, y: 2.5, kind: 1, hitAt: -1e9, swing: true, from: 1, flipAt: -1e9, art: true };
  } else {
    list = [mk([[1, 2], [1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [5, 0]], 3, { two: true, dir2: 1 })];
  }
  c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, r.width, r.height);
  c.setTransform(d * S, 0, 0, d * S, d * v.X, d * v.Y);
  c.lineCap = 'round'; c.lineJoin = 'round';
  cv.style.background = rgb(theme.boardC);
  if (!PEN.finish) {
    c.fillStyle = rgb(theme.dotC); c.beginPath();
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { c.moveTo(x + 0.56, y + 0.5); c.arc(x + 0.5, y + 0.5, 0.055, 0, TAU); }
    c.fill();
  }
  if (g) drawGate(c, g, 0);
  if (slash) {                                               // the way out, dotted: along to the slash, then up and off
    c.strokeStyle = rgb(theme.softC); c.lineWidth = 0.06; c.setLineDash([0.02, 0.2]);
    c.beginPath(); c.moveTo(3.25, 2.5); c.lineTo(4.5, 2.5); c.lineTo(4.5, 0.05); c.stroke(); c.setLineDash([]);
    c.fillStyle = rgb(theme.softC); c.beginPath(); c.moveTo(4.5, -0.12); c.lineTo(4.68, 0.2); c.lineTo(4.32, 0.2); c.closePath(); c.fill();
    drawMirror(c, slash, 0);
  }
  for (const A of list) paint(c, v, A, look(A, -2, far), far);
  if (deck) crossOver(c, v, deck, [list[1]], far);
}

$('introDone').addEventListener('click', () => { audio(); nextIntro(); });
for (const id of ['menuSheet']) $(id).addEventListener('click', e => { if (e.target === e.currentTarget) closeSheet(id); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeSheet('menuSheet'); closeMap(); } });

$('hintBtn').addEventListener('click', () => {
  if (!over) hinted = true;
  if (S3) { hint3(); return; }
  if (over || !L) return;
  audio();
  let a = -1;
  if (L.swing) {                                         // where swings are, the hint works out a way from here, or says there is none
    const on = Uint8Array.from(arrows.map(B => (onBoard(B) ? 1 : 0)));
    let sol = solveSwing(L.w, L.h, arrows, gates, L.bridge, L.mir, L.swing, on, 40000);
    if (sol === undefined) sol = solveSwing(L.w, L.h, arrows, gates, L.bridge, L.mir, L.swing, on, 250000);
    if (sol === null) { stuckNow(true); return; }
    if (sol && sol.moves.length) { a = sol.moves[0][0]; hintWay = { i: a, end: sol.moves[0][1] | 0 }; }
    else {                                               // too many ways to search: offer a move that turns no slash, which can never hurt
      const free = arrows.map((B, i) => i).filter(i => arrows[i].state === 'idle' && !laneOf(L.w, L.h, occ, arrows[i], 0).hit);
      a = free.find(i => { const sp = swingPass(L.w, L.h, L.mir, L.swing, arrows[i], 0); return sp && !sp.length; });
      if (a === undefined) a = free.length ? free[0] : -1;
    }
  } else if (L.plan) { for (const [i] of L.plan) if (onBoard(arrows[i])) { a = i; break; } }
  else for (const i of L.order) if (arrows[i].state === 'idle') { a = i; break; }
  if (a < 0) return;
  const A = arrows[a];
  if (laneOf(L.w, L.h, occ, A, 0).hit && !(A.two && !laneOf(L.w, L.h, occ, A, 1).hit)) {   // should not happen; fall back to any open arrow
    a = arrows.findIndex(B => B.state === 'idle' && (!laneOf(L.w, L.h, occ, B, 0).hit || (B.two && !laneOf(L.w, L.h, occ, B, 1).hit)));
    if (a < 0) return;
  }
  hint = a; hintFrom = performance.now(); buzz(8);
  // the camera moves only as far as it takes to bring the whole arrow on screen, and it never changes the zoom
  const B = arrows[a], hd = B.pts[B.k];
  const slide = (lo, hi, v0, v1, head) => {               // how far to shift along one axis
    const a0 = cam.s * lo, a1 = cam.s * hi;
    if (a1 - a0 > v1 - v0 - 16) return (v0 + v1) / 2 - cam.s * head;            // longer than the view: centre on its head
    return a0 < v0 + 8 ? v0 + 8 - a0 : a1 > v1 - 8 ? v1 - 8 - a1 : 0;
  };
  const dx = slide(B.bb[0], B.bb[2], view.x0 - cam.x, view.x1 - cam.x, hd.x), dy = slide(B.bb[1], B.bb[3], view.y0 - cam.y, view.y1 - cam.y, hd.y);
  if (dx || dy) camTo({ s: cam.s, x: cam.x + dx, y: cam.y + dy }, 320);
  kick(2700);
});
$('undoBtn').addEventListener('click', () => { audio(); undoMove(); });
$('fitBtn').addEventListener('click', () => { if (S3) zoomAt3(0, 0, 1, false); else if (L) camTo(fitTarget(), 300); });

$('nextBtn').addEventListener('click', () => {
  closeSheet('winSheet');
  if (mode === 'rush') { startRush(); return; }
  if (mode === 'solid') go('solid', !blockNo ? save.block : blockNo + 1 <= (save.blockBest | 0) ? blockNo + 1 : save.blockBest, null); else if (mode === 'daily') go('level', save.level, save.run); else go('level', current + 1, null);
});
const here = () => (mode === 'solid' ? blockNo : mode === 'rush' && rush ? rush.k : mode === 'zen' && zen ? zen.k : current);
$('againBtn').addEventListener('click', () => { closeSheet('winSheet'); if (mode === 'rush') { rush = null; go('level', save.level, save.run); return; } go(mode, here(), null); });
$('retryBtn').addEventListener('click', () => { closeSheet('loseSheet'); go(mode, here(), null); });
$('relaxBtn').addEventListener('click', () => {
  save.hearts = false; $('optHearts').checked = false; over = false; hearts = 3;
  closeSheet('loseSheet'); hud(); saveRun(); kick(100);
});
$('menuBtn').addEventListener('click', () => openSheet('menuSheet'));
$('menuDone').addEventListener('click', () => closeSheet('menuSheet'));
$('restartBtn').addEventListener('click', () => { closeSheet('menuSheet'); go(mode, here(), null); });
/* Progress as a code, to carry it from one device (or from the chat page) to another. */
const packSave = () => 'OWO1.' + btoa(unescape(encodeURIComponent(JSON.stringify(save))));
function unpackSave(t) {
  t = String(t || '').replace(/\s+/g, '');
  if (t.slice(0, 5) !== 'OWO1.') return null;
  try { const o = JSON.parse(decodeURIComponent(escape(atob(t.slice(5))))); return o && typeof o === 'object' && typeof o.best === 'number' && o.v === 3 ? o : null; } catch (e) { return null; }
}
$('saveOut').addEventListener('click', () => {
  const code = packSave(), box = $('saveText');
  $('saveBox').hidden = false; $('saveLoad').hidden = true; box.readOnly = true; box.value = code;
  $('saveNote').textContent = 'Select all of it and copy, then use Load progress on the other device.';
  try { box.focus(); box.select(); } catch (e) {}
  try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(() => { $('saveNote').textContent = 'Copied. Use Load progress on the other device and paste it there.'; }, () => {}); } catch (e) {}
});
$('saveIn').addEventListener('click', () => {
  const box = $('saveText');
  $('saveBox').hidden = false; $('saveLoad').hidden = false; box.readOnly = false; box.value = '';
  $('saveNote').textContent = 'Paste a code copied from another device. It replaces the progress here.';
  try { box.focus(); } catch (e) {}
});
$('saveLoad').addEventListener('click', () => {
  const o = unpackSave($('saveText').value);
  if (!o) { $('saveNote').textContent = 'That is not a progress code. Copy all of it, from OWO1 to the end.'; return; }
  o.run = null; o.dailyRun = null;
  loadSave(o); goalsInit(); delete save.redrawn; persist();
  $('optSound').checked = !!save.sound; $('optBuzz').checked = !!save.buzz; $('optHearts').checked = !!save.hearts;
  $('saveBox').hidden = true; closeSheet('menuSheet');
  if (save.last === 'solid') go('solid', save.block, null); else go('level', save.level, null);
  showToast('Progress loaded: ' + starsAll() + ' stars.', 4200);
});
$('menuMap').addEventListener('click', () => { closeSheet('menuSheet'); openMap(); });
$('optSound').addEventListener('change', e => { save.sound = e.target.checked; persist(); if (save.sound) sfx.go(2); });
$('optBuzz').addEventListener('change', e => { save.buzz = e.target.checked; persist(); buzz(20); });
$('optHearts').addEventListener('change', e => {
  save.hearts = e.target.checked; if (save.hearts && !over) hearts = clamp(3 - mistakes, 1, 3);
  hud(); persist();
});

/*__GOALS__*/

/*__BLOCK__*/

/* ---------- level map ---------- */
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.85 5.9 6.45.9-4.7 4.5 1.15 6.4L12 17.45 6.25 20.5l1.15-6.4-4.7-4.5 6.45-.9z"/></svg>';
function el(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
/* A picture as an ink stamp: the true silhouette, not its grid cells. Not yet collected, it is only pencilled in as dots. */
function stampInto(cv, key, on, inkC) {
  const P = SHAPE_INFO[key].pic, f = SHAPES[key], d = Math.min(window.devicePixelRatio || 1, 3);
  const bw = 74, bh = 92, W2 = Math.round(bw * d), H2 = Math.round(bh * d);
  cv.width = W2; cv.height = H2;
  const c = cv.getContext('2d'), a = P.a, pw = Math.min(bw - 10, (bh - 10) / a), ph = pw * a, ox = (bw - pw) / 2, oy = (bh - ph) / 2;
  if (!on) {
    c.fillStyle = 'rgba(' + inkC[0] + ',' + inkC[1] + ',' + inkC[2] + ',0.34)';
    const step = 5.2;
    c.beginPath();
    for (let y = step / 2; y < bh; y += step) for (let x = step / 2; x < bw; x += step) {
      const u = ((x - ox) / pw) * 2 - 1, v = ((y - oy) / ph) * 2 - 1;
      if (Math.abs(u) <= 1 && Math.abs(v) <= 1 && f(u, v)) { c.moveTo(x * d + 0.95 * d, y * d); c.arc(x * d, y * d, 0.95 * d, 0, TAU); }
    }
    c.fill();
    return;
  }
  const img = c.createImageData(W2, H2), D = img.data, sub = [0.25, 0.75];
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
    let n = 0;
    for (const sy of sub) for (const sx of sub) {
      const u = (((x + sx) / d - ox) / pw) * 2 - 1, v = (((y + sy) / d - oy) / ph) * 2 - 1;
      if (Math.abs(u) <= 1 && Math.abs(v) <= 1 && f(u, v)) n++;
    }
    if (!n) continue;
    const i = (y * W2 + x) * 4;
    D[i] = inkC[0]; D[i + 1] = inkC[1]; D[i + 2] = inkC[2]; D[i + 3] = Math.round((n / 4) * 235);
  }
  c.putImageData(img, 0, 0);
}
function buildBook(box) {
  const sec = el('section', 'book'), head = el('div', 'book-h'), strip = el('div', 'book-strip');
  let got = 0;
  for (const P of PICS) if (save.pics[P.key]) got++;
  head.appendChild(el('h2', '', 'Sketchbook'));
  const cnt = el('p', 'book-n', got + ' of ' + PICS.length); cnt.setAttribute('aria-label', got + ' of ' + PICS.length + ' pictures collected');
  head.appendChild(cnt); sec.appendChild(head);
  PICS.forEach((P, k) => {
    const on = !!save.pics[P.key], fig = el('figure', 'pic' + (on ? ' on' : '')), cv = document.createElement('canvas');
    const th = THEMES[chapterInfo(Math.floor((picLevel(k) - 1) / 10)).theme];
    fig.appendChild(cv);
    fig.appendChild(el('figcaption', '', on ? P.name : 'No. ' + picLevel(k)));
    if (!on) fig.setAttribute('aria-label', 'Not collected yet. Found on level ' + picLevel(k) + '.');
    strip.appendChild(fig);
    stampInto(cv, P.key, on, on ? (th.dark ? THEMES.black.inkC : th.inkC) : THEMES.black.inkC);
  });
  sec.appendChild(strip);
  box.appendChild(sec);
}
/* the 3D pages: a row of blocks, opened one after another */
/* A small picture of a block from its home corner: top, front and right side, in three tones of its own paper. */
const icons3 = new Map();
function icon3(shape, X, Y, Z, th, w, h) {
  const key = [shape, X, Y, Z, th.ink, th.paper, w, h].join('|');
  let src = icons3.get(key);
  if (!src) {
    const has = SHAPES3[shape] || SHAPES3.box, at = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < X && y < Y && z < Z && !!has(x, y, z, X, Y, Z);
    const k = Math.min(3, window.devicePixelRatio || 1), C30 = 0.866, pr = (x, y, z) => [(x + y) * C30, (x - y) * 0.5 - z];
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const c of [[0, 0, 0], [X, 0, 0], [0, Y, 0], [X, Y, 0], [0, 0, Z], [X, 0, Z], [0, Y, Z], [X, Y, Z]]) { const q = pr(c[0], c[1], c[2]); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
    const u = Math.min((w - 2) / (x1 - x0), (h - 2) / (y1 - y0)), ox = (w - (x1 - x0) * u) / 2 - x0 * u, oy = (h - (y1 - y0) * u) / 2 - y0 * u;
    src = document.createElement('canvas'); src.width = Math.round(w * k); src.height = Math.round(h * k);
    const c = src.getContext('2d'), paper = th.dark ? blend(th.paperC, WHITE, 0.16) : th.grain ? th.cardC : hex('#FFFFFF');
    const tone = [rgb(paper), rgb(blend(paper, th.inkC, th.dark ? 0.2 : 0.16)), rgb(blend(paper, th.inkC, th.dark ? 0.42 : 0.36))];
    c.setTransform(k, 0, 0, k, 0, 0); c.lineJoin = 'round';
    const face = (pts, t) => { c.beginPath(); pts.forEach((q, i) => { const s2 = pr(q[0], q[1], q[2]); c[i ? 'lineTo' : 'moveTo'](ox + s2[0] * u, oy + s2[1] * u); }); c.closePath(); c.fillStyle = c.strokeStyle = tone[t]; c.fill(); c.lineWidth = 0.6; c.stroke(); };
    for (let d = -Y; d <= X + Z; d++) for (let z = 0; z < Z; z++) for (let x = 0; x < X; x++) {                // far to near
      const y = x + z - d;
      if (!at(x, y, z)) continue;
      if (!at(x, y, z + 1)) face([[x, y, z + 1], [x + 1, y, z + 1], [x + 1, y + 1, z + 1], [x, y + 1, z + 1]], 0);
      if (!at(x, y - 1, z)) face([[x, y, z], [x + 1, y, z], [x + 1, y, z + 1], [x, y, z + 1]], 1);
      if (!at(x + 1, y, z)) face([[x + 1, y, z], [x + 1, y + 1, z], [x + 1, y + 1, z + 1], [x + 1, y, z + 1]], 2);
    }
    icons3.set(key, src);
  }
  const cv = document.createElement('canvas'); cv.width = src.width; cv.height = src.height; cv.style.width = w + 'px'; cv.style.height = h + 'px';
  cv.getContext('2d').drawImage(src, 0, 0); cv.setAttribute('aria-hidden', 'true');
  return cv;
}
/* The blocks are bound in volumes: nine blocks that teach one idea, and a monument to finish on. */
function buildBlocks(box) {
  const best = clamp(save.blockBest | 0, 1, 9999), card = el('section', 'chap blocks');
  card.style.setProperty('--c-ink', THEMES.black.ink); card.style.setProperty('--c-paper', '#F3EFE6');
  const head = el('div', 'chap-h'), hl = el('div');
  hl.appendChild(el('p', 'chap-k', 'In three dimensions'));
  hl.appendChild(el('h2', '', 'Paper Blocks'));
  head.appendChild(hl);
  let got = 0, cnt = 0;
  for (const k in save.blocks) { got += save.blocks[k] | 0; cnt++; }
  if (cnt) { const cs = el('p', 'chap-s'); cs.innerHTML = STAR; cs.appendChild(document.createTextNode(String(got))); cs.setAttribute('aria-label', got + ' stars'); head.appendChild(cs); }
  card.appendChild(head);
  card.appendChild(el('p', 'chap-sub', 'Arrows wrap round a block. Turn it to find the ones that can leave. Each volume ends on a monument.'));
  const play = n => () => { closeMap(); if (mode === 'solid' && blockNo === n && !over) return; go('solid', n, null); };
  // the shelf: every block cleared so far, in its own paper, to pick up again
  const kept = Object.keys(save.blocks).map(Number).filter(n => n > 0 && (save.blocks[n] | 0) > 0).sort((x, y) => x - y);
  if (kept.length) {
    const shelf = el('div', 'shelf'), row = el('div', 'shelf-row');
    shelf.appendChild(el('p', 'shelf-k', 'On the shelf \u00b7 ' + kept.length));
    for (const n of kept) {
      const sp = solidSpec(n), th = THEMES[sp.theme] || THEMES.black, b = el('button', 'tro'), big = sp.mono;
      b.type = 'button';
      b.appendChild(icon3(sp.shape, sp.X, sp.Y, sp.Z, th, big ? 70 : 42, big ? 56 : 38));
      b.appendChild(el('span', '', n));
      b.setAttribute('aria-label', (big ? sp.name : 'Block ' + n) + ', play again');
      b.addEventListener('click', play(n));
      row.appendChild(b);
    }
    shelf.appendChild(row);
    card.appendChild(shelf);
    setTimeout(() => { row.scrollLeft = row.scrollWidth; }, 0);
  }
  box.appendChild(card);
  let cur = null;
  const stars = (st, cls) => { const row = el('span', cls); row.innerHTML = STAR.repeat(3); [...row.children].forEach((x, i) => { if (i >= st) x.classList.add('off'); }); return row; };
  const vAt = Math.floor((Math.max(best, save.block | 0, 1) - 1) / 10);          // the volume being worked on
  for (let v = 0; v <= vAt + 1; v++) {
    const vol = volume3(v), spec = solidSpec(v * 10 + 1), th = THEMES[spec.theme] || THEMES.black, shut = v > vAt;
    const sec = el('section', 'chap vol' + (th.dark || th.grain ? ' night' : '') + (shut ? ' shut' : ''));
    sec.style.setProperty('--c-ink', th.ink); sec.style.setProperty('--c-paper', th.dark || th.grain ? th.paper : '#F3EFE6');
    const vh = el('div', 'chap-h'), vl = el('div');
    vl.appendChild(el('p', 'chap-k', 'Volume ' + (v + 1)));
    vl.appendChild(el('h3', '', vol.name));
    vh.appendChild(vl);
    let vs = 0;
    for (let k = 1; k <= 10; k++) vs += save.blocks[v * 10 + k] | 0;
    if (!shut && vs) { const cs = el('p', 'chap-s'); cs.innerHTML = STAR; cs.appendChild(document.createTextNode(vs + ' of 30')); cs.setAttribute('aria-label', vs + ' of 30 stars'); vh.appendChild(cs); }
    sec.appendChild(vh);
    sec.appendChild(el('p', 'chap-sub', shut ? vol.sub + '. Opens when block ' + (v * 10 - 1) + ' is cleared.' : vol.sub + '.'));
    if (!shut) {
      const grid = el('div', 'nodes');
      for (let k = 1; k <= 9; k++) {
        const n = v * 10 + k, b = el('button', 'node' + (k === 8 ? ' k-rescue' : '')), open = n <= best, st = save.blocks[n] | 0;
        b.type = 'button';
        b.appendChild(el('b', '', n));
        b.appendChild(stars(st, 'st'));
        b.setAttribute('aria-label', (k === 8 ? 'Gold block ' : 'Paper block ') + n + (open ? ', ' + st + ' of 3 stars' : ', locked'));
        if (!open) b.disabled = true;
        if (st > 0) b.classList.add('done');
        if (n === save.block) { b.classList.add('cur'); b.setAttribute('aria-current', 'true'); cur = b; }
        b.addEventListener('click', play(n));
        grid.appendChild(b);
      }
      sec.appendChild(grid);
      // the monument
      const n = v * 10 + 10, m = solidSpec(n), open = n <= best || n === 10, st = save.blocks[n] | 0, run = save.mruns && save.mruns[n];
      const mb = el('button', 'mono'), tx = el('span', 'mt');
      mb.type = 'button';
      mb.appendChild(icon3(m.shape, m.X, m.Y, m.Z, th, 76, 60));
      tx.appendChild(el('small', '', run && run.gone && run.total ? 'In hand: ' + run.gone.length + ' of ' + run.total : 'Monument ' + n));
      tx.appendChild(el('b', '', m.name));
      mb.appendChild(tx);
      mb.appendChild(stars(st, 'st'));
      mb.setAttribute('aria-label', m.name + ', monument ' + n + (open ? ', ' + st + ' of 3 stars' : ', locked'));
      if (!open) mb.disabled = true;
      if (st > 0) mb.classList.add('done');
      if (n === save.block) { mb.classList.add('cur'); mb.setAttribute('aria-current', 'true'); cur = mb; }
      mb.addEventListener('click', play(n));
      sec.appendChild(mb);
    }
    box.appendChild(sec);
  }
  box.appendChild(el('p', 'vol-more', 'Then ' + volume3(vAt + 2).name + ', ' + volume3(vAt + 3).name + ', and more.'));
  return cur;
}
/* The contents are in four parts, so nothing is a long scroll away: the pages, the blocks, today's two, and what has been earned. */
const TABS = [['pages', 'Pages'], ['blocks', 'Blocks'], ['daily', 'Daily'], ['you', 'Stamps']];
let mapTab = '';
function pickTab(k) {
  mapTab = k;
  for (const b of document.querySelectorAll('#mapBody .tabs button')) b.setAttribute('aria-selected', b.dataset.tab === k ? 'true' : 'false');
  for (const p of document.querySelectorAll('#mapBody .pane')) p.hidden = p.dataset.pane !== k;
}
function buildMap(want) {
  const top = $('mapBody'); top.textContent = '';
  $('mapStars').textContent = starsAll();
  buildRank(top);
  const bar = el('div', 'tabs'), panes = {};
  bar.setAttribute('role', 'tablist');
  for (const [k, label] of TABS) {
    const b = el('button', '', label); b.type = 'button'; b.dataset.tab = k; b.setAttribute('role', 'tab');
    b.addEventListener('click', () => { pickTab(k); const m = $('map'), y = bar.offsetTop - 6; if (m.scrollTop > y) m.scrollTop = y; });
    bar.appendChild(b);
    panes[k] = el('div', 'pane'); panes[k].dataset.pane = k;
  }
  top.appendChild(bar);
  for (const k in panes) top.appendChild(panes[k]);
  let box = panes.daily;

  // daily sign
  const t = today(), done = save.daily.date === t && save.daily.stars > 0, going = !done && save.dailyRun && save.dailyRun.id === 'D' + t;
  const d = el('button', 'daily'); d.type = 'button';
  const dl = el('span', 'daily-l');
  dl.appendChild(el('span', 'daily-k', 'Daily page · ' + dayLabel(t)));
  const dk = dailySpec(dateNum(t), save.daily.date === t ? save.daily.tier : Math.min(5, Math.floor((save.best - 1) / 10))).kind;
  dl.appendChild(el('span', 'daily-t', done ? 'Cleared in ' + clock(save.daily.ms) : going ? 'In progress' : ({ rescue: 'Free the gold arrow', swing: 'Swinging slashes' })[dk] || 'Clear the page'));
  const sk = liveStreak();
  dl.appendChild(el('span', 'daily-s', sk > 1 ? sk + ' days in a row' : sk === 1 ? '1 day so far. Come back tomorrow.' : 'Clear it to start a streak'));
  d.appendChild(dl);
  const dr = el('span', 'daily-r');
  if (done) { dr.classList.add('st'); dr.innerHTML = STAR.repeat(3); [...dr.children].forEach((s, i) => { if (i >= save.daily.stars) s.classList.add('off'); }); }
  else dr.textContent = going ? 'Resume' : 'Play';
  d.appendChild(dr);
  d.addEventListener('click', () => {
    closeMap();
    if (mode === 'daily' && runId === 'D' + t && !over) return;
    go('daily', 0, save.dailyRun);
  });
  box.appendChild(d);
  buildDailyBlock(box);
  buildModes(box);
  const blockCur = buildBlocks(panes.blocks);
  buildPens(panes.you);
  buildStamps(panes.you);
  buildBook(panes.you);
  box = panes.pages;

  const lastCh = Math.floor((save.best - 1) / 10);
  let curNode = null;
  for (let c = 0; c <= lastCh + 1; c++) {
    const info = chapterInfo(c), th = THEMES[info.theme], openCh = c <= lastCh;
    const card = el('section', 'chap' + (openCh ? '' : ' shut') + (th.dark ? ' night' : ''));
    card.style.setProperty('--c-ink', th.ink); card.style.setProperty('--c-paper', th.dark ? th.paper : '#F3EFE6');
    const head = el('div', 'chap-h');
    const hl = el('div');
    hl.appendChild(el('p', 'chap-k', 'Chapter ' + (c + 1)));
    hl.appendChild(el('h2', '', info.name));
    head.appendChild(hl);
    if (openCh) {
      let got = 0;
      for (let n = info.first; n < info.first + 10; n++) got += save.stars[n] | 0;
      const cs = el('p', 'chap-s'); cs.innerHTML = STAR; cs.appendChild(document.createTextNode(got + '/30'));
      cs.setAttribute('aria-label', got + ' of 30 stars'); head.appendChild(cs);
    }
    card.appendChild(head);
    card.appendChild(el('p', 'chap-sub', openCh ? info.sub : 'Opens after level ' + (info.first - 1)));
    if (openCh) {
      const grid = el('div', 'nodes');
      for (let n = info.first; n < info.first + 10; n++) {
        const kd = levelSpec(n).kind, b = el('button', 'node' + (kd === 'clear' ? '' : ' k-' + kd)); b.type = 'button';
        const open = n <= save.best, st = save.stars[n] | 0;
        b.appendChild(el('b', '', n));
        const row = el('span', 'st'); row.innerHTML = STAR.repeat(3);
        [...row.children].forEach((s, i) => { if (i >= st) s.classList.add('off'); });
        b.appendChild(row);
        b.setAttribute('aria-label', 'Level ' + n + ({ rescue: ', gold arrow', swing: ', swinging slashes', quick: ', quick page' }[kd] || '') + (open ? ', ' + st + ' of 3 stars' : ', locked'));
        if (!open) b.disabled = true;
        if (st > 0) b.classList.add('done');
        if (n === save.level) { b.classList.add('cur'); b.setAttribute('aria-current', 'true'); curNode = b; }
        b.addEventListener('click', () => {
          closeMap();
          if (mode === 'level' && current === n && !over) return;
          go('level', n, save.run);
        });
        grid.appendChild(b);
      }
      card.appendChild(grid);
    }
    box.appendChild(card);
  }
  pickTab(want || (mode === 'solid' ? 'blocks' : mode === 'daily' || endless() ? 'daily' : 'pages'));
  return mapTab === 'blocks' ? blockCur : mapTab === 'pages' ? curNode : null;
}
function openMap(want) {
  const cur = buildMap(typeof want === 'string' ? want : ''), m = $('map');
  m.hidden = false;
  m.scrollTop = cur ? Math.max(0, cur.getBoundingClientRect().top - m.getBoundingClientRect().top + m.scrollTop - 220) : 0;
}
function closeMap() { $('map').hidden = true; }
$('levelBtn').addEventListener('click', openMap);
$('mapBack').addEventListener('click', closeMap);

/* ---------- the cover: what the game opens on ---------- */
/* Its picture is a real page, a different one each day, drawn in as you watch. */
function coverArt() {
  let Lc = null;
  try { Lc = generateLevel(withStyle({ w: 8, h: 8, shape: 'panel', style: 'mirror', maxLen: 10, minLen: 4, free: 0.25, cross: 0, mirrors: 0, gates: 0, timers: 0, twoway: 0, slack: 4, seed: 7000 + dateNum(today()) })); } catch (e) { Lc = null; }
  if (!Lc) return;
  const u = 40, r = 13, P = c => [((c % Lc.w) + 0.5) * u, (Math.floor(c / Lc.w) + 0.5) * u];
  let out = '';
  Lc.arrows.forEach((A, i) => {
    const pts = A.cells.map(P), n = pts.length;
    let d = 'M' + pts[0][0] + ' ' + pts[0][1];
    for (let j = 1; j < n; j++) {
      const q = pts[j], a = pts[j - 1], b = pts[j + 1];
      if (b && (b[0] - q[0] !== q[0] - a[0] || b[1] - q[1] !== q[1] - a[1])) {
        const ux = Math.sign(q[0] - a[0]), uy = Math.sign(q[1] - a[1]), vx = Math.sign(b[0] - q[0]), vy = Math.sign(b[1] - q[1]);
        d += 'L' + (q[0] - ux * r) + ' ' + (q[1] - uy * r) + 'Q' + q[0] + ' ' + q[1] + ' ' + (q[0] + vx * r) + ' ' + (q[1] + vy * r);
      } else d += 'L' + q[0] + ' ' + q[1];
    }
    const h = pts[n - 1], dx = DX[A.dir], dy = DY[A.dir];
    const tri = [[h[0] + dx * 16, h[1] + dy * 16], [h[0] - dx * 5 - dy * 10.5, h[1] - dy * 5 + dx * 10.5], [h[0] - dx * 5 + dy * 10.5, h[1] - dy * 5 - dx * 10.5]];
    out += '<g style="--n:' + ((n - 1) * u + 4) + ';--d:' + (0.15 + i * 0.055).toFixed(2) + 's"><path d="' + d + '"/><polygon points="' + tri.map(q => q.join(',')).join(' ') + '"/><circle cx="' + pts[0][0] + '" cy="' + pts[0][1] + '" r="5.2"/></g>';
  });
  $('coverArt').innerHTML = '<svg viewBox="0 0 ' + Lc.w * u + ' ' + Lc.h * u + '" stroke-width="6.6" aria-hidden="true">' + out + '</svg>';
}
function hideCover() {
  const cv = $('cover');
  if (cv.hidden || cv.classList.contains('out')) return;
  const done = () => { cv.hidden = true; cv.classList.remove('out'); if (laterToast && !introQueue.length && $('introSheet').hidden) { showToast(laterToast, 8000); laterToast = ''; } };
  if (calm) { done(); return; }
  cv.classList.add('out'); setTimeout(done, 440);
}
function showCover() {
  const cv = $('cover'), solidLast = save.last === 'solid', fresh = save.best <= 1 && !Object.keys(save.stars).length && !Object.keys(save.blocks).length, t = today();
  coverArt();
  const set = (id, label, sub, fn) => {
    const b = $(id); b.textContent = '';
    b.appendChild(el('span', '', label)); b.appendChild(el('small', '', sub));
    b.onclick = () => { hideCover(); fn(); };
  };
  const blockName = n => (n % 10 === 0 ? solidSpec(n).name : 'Block ' + n);
  if (fresh) set('coverMain', 'Begin', 'No. 1', () => {});
  else set('coverMain', 'Continue', solidLast ? blockName(save.block) : 'No. ' + save.level, () => {});
  if (solidLast) set('coverAlt', 'Pages', 'No. ' + save.level, () => go('level', save.level, save.run));
  else set('coverAlt', 'Paper Blocks', blockName(save.block), () => go('solid', save.block, null));
  const done = save.daily.date === t && save.daily.stars > 0, sk = liveStreak();
  set('coverDaily', 'Today · ' + dayLabel(t), done ? 'Cleared' + (sk > 1 ? ' · ' + sk + ' days' : '') : sk > 1 ? sk + ' days in a row' : 'Play', () => { if (done) openMap('daily'); else go('daily', 0, save.dailyRun); });
  const rb = (save.rush && save.rush.best) | 0;
  $('coverModes').hidden = fresh;
  $('coverRush').querySelector('small').textContent = rb ? 'best ' + rb : '3 min';
  $('coverRush').onclick = () => { hideCover(); startRush(); };
  $('coverZen').onclick = () => { hideCover(); startZen(); };
  const n = starsAll();
  $('coverRank').textContent = n ? rankOf(n).name + ' · ' + n + ' stars' : 'No ads. No timers on your attention.';
  $('coverMap').onclick = () => { hideCover(); openMap(); };
  cv.hidden = false;
}

/* ---------- resize ---------- */
function onResize() {
  if (S3) { measure(); fit3(); kick(0); return; }
  if (!L) return;
  const atFit = cam.s <= cam.fit * 1.03;
  measure();
  const t = fitTarget();
  cam.fit = t.s; cam.max = Math.max(t.s, 56); cam.anim = null;
  if (atFit) { cam.s = t.s; cam.x = t.x; cam.y = t.y; } else { cam.s = clamp(cam.s, cam.fit, cam.max); clampCam(cam); }
  syncFit(); kick(0);
}
window.addEventListener('resize', onResize);
if (window.ResizeObserver) { const ro = new ResizeObserver(onResize); ro.observe($('top')); ro.observe($('bottom')); }
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => kick(0)).catch(() => {});

/* ---------- boot ---------- */
function start(data) {
  loadSave(data);
  goalsInit();
  if (PENS.findIndex(q => q.id === save.pen) >= pensOpen()) save.pen = 'drawing';
  usePen(save.pen);
  $('optSound').checked = !!save.sound; $('optBuzz').checked = !!save.buzz; $('optHearts').checked = !!save.hearts;
  const redrawn = save.redrawn; delete save.redrawn;
  measure();                                             // the page shape is known before the first page is made
  if (save.last === 'solid') openLevel('solid', save.block, null); else openLevel('level', save.level, save.run);
  if (location.hash.indexOf('nocover') < 0) showCover();
  if (redrawn) laterToast = 'Every page and block has been redrawn with longer arrows. Your stars are kept; anything half done starts again.';
  if (!save.seen.blocksNews) {
    save.seen.blocksNews = 1; persist();
    if (save.best > 3 && mode !== 'solid') laterToast = 'New: Paper Blocks, arrows in 3D. Tap the level number to find them.';
    if (laterToast && !save.news && !introQueue.length && $('introSheet').hidden && $('cover').hidden) { showToast(laterToast, 7000); laterToast = ''; }
  }
  if (!save.seen.s1News) {                               // the pages learned new tricks
    save.seen.s1News = 1; persist();
    if ((save.best | 0) > 4) laterToast = 'New: gold-arrow pages, swinging slashes and Undo. Every chapter now mixes them in.';
  }
  if (!save.seen.volNews) {                              // blocks became volumes: tell someone who has been playing them
    const played = Object.keys(save.blocks || {}).length > 0 || (save.blockBest | 0) > 1;
    save.seen.volNews = 1; persist();
    if (played) laterToast = 'New: the blocks are bound in volumes now, and each ends on a monument. The Pyramid is open: find it under the level number.';
    if (laterToast && !save.news && !introQueue.length && $('introSheet').hidden && $('cover').hidden) { showToast(laterToast, 8000); laterToast = ''; }
  }
  if (!save.seen.s2News) {                               // stages 2 to 4: chapters with ideas of their own, Rush and Zen, pens
    save.seen.s2News = 1; persist();
    if ((save.best | 0) > 4) laterToast = 'New: Rush and Zen on the cover, eight new chapters, and a pen for every rank. Pick pens under Stamps in the contents.';
    if (laterToast && !save.news && !introQueue.length && $('introSheet').hidden && $('cover').hidden) { showToast(laterToast, 8000); laterToast = ''; }
  }
  if (!save.seen.s3News) {                               // the pages were remade in paper
    save.seen.s3News = 1; if ((save.best | 0) > 4) save.seen.t_art = 1; persist();
    if ((save.best | 0) > 4) laterToast = 'The pages are redrawn: every arrow in its own ink, sheets the size of your screen, and a picture hidden under every page.' + (save.redo ? ' A page you had half done starts again.' : '');
    delete save.redo;
    if (laterToast && !save.news && !introQueue.length && $('introSheet').hidden && $('cover').hidden) { showToast(laterToast, 8000); laterToast = ''; }
  }
  if (save.news) {
    delete save.news; persist();
    laterToast = 'New chapter: Ricochet. Your later levels moved up ten numbers.';
    if (!introQueue.length && $('introSheet').hidden && $('cover').hidden) { showToast(laterToast, 6500); laterToast = ''; }
  }
  if (laterToast && $('cover').hidden && !introQueue.length && $('introSheet').hidden) { showToast(laterToast, 8000); laterToast = ''; }
}
try { if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => save); } catch (e) {}
if (window.claude && window.claude.hot && window.claude.hot.ready) window.claude.hot.ready(start);
else start((window.claude && window.claude.hot && window.claude.hot.data) || {});
/*__DEBUG__*/
/* ================= end game client ================= */
