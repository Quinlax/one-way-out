/* ================= core: levels and rules (no DOM) ================= */
const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
const clampN = (v, a, b) => Math.max(a, Math.min(b, v));

function rngFrom(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* Board outlines, as road-sign silhouettes. u, v run -1..1 across the grid. */
const SHAPES = {
  panel: () => true,
  disc: (u, v) => u * u + v * v <= 1.03,
  ring: (u, v) => { const r = u * u + v * v; return r <= 1.03 && r >= 0.14; },
  octagon: (u, v) => Math.abs(u) + Math.abs(v) <= 1.42,
  diamond: (u, v) => Math.abs(u) + Math.abs(v) <= 1.04,
  warning: (u, v) => Math.abs(u) <= (v + 1) * 0.5 + 0.08,
  yield: (u, v) => Math.abs(u) <= (1 - v) * 0.5 + 0.08,
  arrow: (u, v) => (v < -0.05 ? Math.abs(u) <= (v + 1) * 1.05 + 0.06 : Math.abs(u) <= 0.42),
  cross: (u, v) => Math.abs(u) <= 0.38 || Math.abs(v) <= 0.38,
  hourglass: (u, v) => Math.abs(u) <= 0.22 + 0.8 * Math.abs(v),
  heart: (u, v) => {
    if (v < -0.4) { const a = Math.abs(u) - 0.5, b = v + 0.4; return a * a + b * b <= 0.2704; }
    return Math.abs(u) <= (1 - v) * 0.74 + 0.05;
  },
};
/* a = height / width, f = share of the bounding box the outline fills, turn = looks the same upside down */
const SHAPE_INFO = {
  panel: { a: 1.42, f: 1, turn: 1 }, disc: { a: 1, f: 0.81, turn: 1 }, ring: { a: 1, f: 0.7, turn: 1 }, octagon: { a: 1, f: 0.83, turn: 1 },
  diamond: { a: 1.15, f: 0.54, turn: 1 }, warning: { a: 0.92, f: 0.56 }, yield: { a: 0.92, f: 0.56 }, arrow: { a: 1.45, f: 0.5 },
  cross: { a: 1, f: 0.62, turn: 1 }, hourglass: { a: 1.3, f: 0.6, turn: 1 }, heart: { a: 0.95, f: 0.62 },
};
const SHAPE_CYCLE = ['disc', 'diamond', 'arrow', 'octagon', 'cross', 'ring', 'warning', 'heart', 'hourglass', 'yield'];

/* Picture pages: each chapter ends on a board shaped like a small ink sketch. Same -1..1 box; a = height / width. */
const inTri = (u, v, ax, ay, bx, by, cx, cy) => {
  const d1 = (u - bx) * (ay - by) - (ax - bx) * (v - by), d2 = (u - cx) * (by - cy) - (bx - cx) * (v - cy), d3 = (u - ax) * (cy - ay) - (cx - ax) * (v - ay);
  return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
};
const inDisc = (u, v, x, y, r) => (u - x) * (u - x) + (v - y) * (v - y) <= r * r;
const PICS = [
  { key: 'drop', name: 'Ink drop', a: 1.3, sym: 1, f: (u, v) => Math.abs(u) <= (v >= 0.1 ? 0.92 * Math.sqrt(Math.max(0, 1 - Math.pow((v - 0.1) / 0.9, 2))) : 0.92 * Math.pow((v + 1) / 1.1, 1.15)) },
  { key: 'nib', name: 'Pen nib', a: 1.5, sym: 1, f: (u, v) => !inDisc(u, v, 0, -0.1, 0.17) && Math.abs(u) <= (v < -0.45 ? 0.62 : v < -0.2 ? 0.62 + (v + 0.45) * 1.2 : 0.92 * Math.pow(Math.max(0, (1 - v) / 1.2), 0.8)) },
  { key: 'key', name: 'Key', a: 1.7, sym: 0, f: (u, v) => (inDisc(u, v, 0, -0.52, 0.78) && !inDisc(u, v, 0, -0.52, 0.3) && v <= 0.02) || (Math.abs(u) <= 0.2 && v >= -0.1) || (u > 0 && u <= 0.72 && ((v >= 0.42 && v <= 0.62) || (v >= 0.78))) },
  { key: 'fish', name: 'Fish', a: 0.62, sym: 0, f: (u, v) => Math.pow((u + 0.2) / 0.8, 2) + v * v <= 1 || (u >= 0.42 && Math.abs(v) <= (u - 0.36) * 1.45) },
  { key: 'moon', name: 'Crescent', a: 1, sym: 0, f: (u, v) => inDisc(u, v, 0, 0, 1) && !inDisc(u, v, 0.5, -0.12, 0.84) },
  { key: 'leaf', name: 'Leaf', a: 1.7, sym: 1, f: (u, v) => { const x = u * 0.66, y = (v + 0.12) / 0.88; return (inDisc(x, y, 0.45, 0, 1.0966) && inDisc(x, y, -0.45, 0, 1.0966)) || (Math.abs(u) <= 0.09 && v > 0.7); } },
  { key: 'cat', name: 'Cat', a: 0.98, sym: 1, f: (u, v) => Math.pow(u / 0.94, 2) + Math.pow((v - 0.2) / 0.8, 2) <= 1 || inTri(Math.abs(u), v, 0.2, -0.36, 0.7, -1, 0.94, -0.12) },
  { key: 'mushroom', name: 'Mushroom', a: 1.05, sym: 1, f: (u, v) => (v <= 0.02 && u * u + Math.pow((v - 0.02) / 1.02, 2) <= 1) || (v > 0.02 && Math.abs(u) <= 0.3 + Math.max(0, v - 0.55) * 0.3) },
  { key: 'star', name: 'Star', a: 0.96, sym: 1, f: (u, v) => {
      const r = Math.hypot(u, v + 0.05) / 1.05, n = Math.PI / 5, m = ((Math.atan2(u, -(v + 0.05)) % (2 * n)) + 2 * n) % (2 * n), t = m <= n ? m : 2 * n - m;
      return r <= (0.46 * Math.sin(n)) / (0.46 * Math.sin(n - t) + Math.sin(t)); } },
  { key: 'cloud', name: 'Cloud', a: 0.64, sym: 0, f: (u, v) => inDisc(u, v, -0.5, 0.25, 0.5) || inDisc(u, v, -0.05, -0.2, 0.78) || inDisc(u, v, 0.55, 0.3, 0.45) || (Math.abs(u) <= 0.62 && v >= 0.2 && v <= 0.76) },
  { key: 'plane', name: 'Paper plane', a: 0.86, sym: 0, f: (u, v) => inTri(u, v, -1, -0.2, 1, -1, -0.12, 0.3) || inTri(u, v, -0.12, 0.3, 1, -1, 0.3, 1) },
  { key: 'house', name: 'House', a: 1.02, sym: 1, f: (u, v) => inTri(u, v, 0, -1, -1.02, -0.08, 1.02, -0.08) || (Math.abs(u) <= 0.74 && v >= -0.1) },
  { key: 'bottle', name: 'Ink bottle', a: 1.28, sym: 1, f: (u, v) => (v <= -0.68 && Math.abs(u) <= 0.5) || (v > -0.68 && v <= -0.3 && Math.abs(u) <= 0.34) || (v > -0.3 && Math.pow(Math.abs(u) / 0.96, 4) + Math.pow(Math.abs(v - 0.35) / 0.66, 4) <= 1) },
  { key: 'apple', name: 'Apple', a: 1.05, sym: 1, f: (u, v) => (inDisc(u, v, -0.4, 0.12, 0.62) || inDisc(u, v, 0.4, 0.12, 0.62) || inDisc(u, v, 0, 0.34, 0.62)) && !inDisc(u, v, 0, -0.62, 0.2) || (Math.abs(u) <= 0.07 && v < -0.4 && v > -0.95) },
  { key: 'umbrella', name: 'Umbrella', a: 1.15, sym: 0, f: (u, v) => (v <= 0.02 && inDisc(u, v, 0, 0.08, 1) && !(v > -0.14 && (inDisc(u, v, -0.5, 0.08, 0.2) || inDisc(u, v, 0.5, 0.08, 0.2)))) ||
      (Math.abs(u) <= 0.1 && v > 0 && v < 0.8) || (v >= 0.62 && u <= 0.1 && inDisc(u, v, -0.24, 0.66, 0.34) && !inDisc(u, v, -0.24, 0.66, 0.15) && v >= 0.66) },
  { key: 'crown', name: 'Crown', a: 0.78, sym: 1, f: (u, v) => (v >= 0.2 && v <= 1 && Math.abs(u) <= 0.94) || inTri(u, v, -1, 0.3, -0.62, 0.3, -0.84, -0.78) || inTri(u, v, -0.52, 0.3, 0.52, 0.3, 0, -1) || inTri(u, v, 1, 0.3, 0.62, 0.3, 0.84, -0.78) },
  { key: 'rocket', name: 'Rocket', a: 1.55, sym: 1, f: (u, v) => { const au = Math.abs(u);
      if (inDisc(u, v, 0, -0.12, 0.15)) return false;                                            // the porthole
      return (v >= -1 && v < -0.35 && au <= 0.36 * Math.sqrt((v + 1) / 0.65)) || (v >= -0.35 && v <= 0.6 && au <= 0.36) ||
             (v >= 0.2 && v <= 0.9 && au > 0.3 && au <= 0.36 + (v - 0.2) * 0.85) || (v > 0.6 && v <= 1 && au <= 0.2); } },
  { key: 'bell', name: 'Bell', a: 1.1, sym: 1, f: (u, v) => (v >= -0.72 && v <= 0.62 && Math.abs(u) <= 0.36 + 0.5 * Math.pow((v + 0.72) / 1.34, 1.6)) || (v > 0.62 && v <= 0.76 && Math.abs(u) <= 0.98) || inDisc(u, v, 0, 0.86, 0.15) || inDisc(u, v, 0, -0.82, 0.16) },
  { key: 'cup', name: 'Teacup', a: 0.8, sym: 0, f: (u, v) => (v >= -0.62 && v <= 0.56 && u >= -0.92 && u <= 0.46 && Math.abs(u + 0.23) <= 0.69 - Math.max(0, v) * 0.32) ||
      (u > 0.38 && inDisc(u, v, 0.5, -0.12, 0.42) && !inDisc(u, v, 0.5, -0.12, 0.2)) || (v >= 0.7 && v <= 0.94 && u >= -1 && u <= 0.62) },
  { key: 'tree', name: 'Tree', a: 1.32, sym: 1, f: (u, v) => Math.pow(u / 0.96, 2) + Math.pow((v + 0.32) / 0.68, 2) <= 1 || (Math.abs(u) <= 0.17 && v > 0.2) },
];
for (const P of PICS) {
  let hit = 0;
  for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) if (P.f(((x + 0.5) / 40) * 2 - 1, ((y + 0.5) / 40) * 2 - 1)) hit++;
  SHAPES[P.key] = P.f; SHAPE_INFO[P.key] = { a: P.a, f: hit / 1600, pic: P };
}
const FIRST = [[4, 5], [5, 7], [6, 8], [7, 10], [8, 11], [8, 11], [9, 13], [10, 14], [11, 16], [13, 19]];
/* How each board is composed: scatter = loose mix, thread = almost everything pinned behind one loose end,
   spiral / trunks / weave = built around those figures, mirror / turn = symmetric. */
const WAVE = [0, 1, -2, 2, 1, 3, -1, 2, 4, 6];        // size offsets across a chapter's ten pages
const FIRST_STYLES = ['scatter', 'scatter', 'thread', 'mirror', 'spiral', 'trunks', 'mirror', 'thread', 'turn', 'mirror'];
const STYLE_CYCLE = ['scatter', 'mirror', 'thread', 'spiral', 'turn', 'weave', 'scatter', 'trunks', 'thread', 'mirror'];
/* What each page of a chapter asks of you, so that no two pages in a row feel alike: clear the page, free the gold
   arrow in as few moves as you can, a quick small page for breath, or a page of swinging slashes where order is all. */
const FIRST_KINDS = ['clear', 'clear', 'clear', 'clear', 'rescue', 'quick', 'clear', 'rescue', 'clear', 'clear'];
const PAGE_KINDS = ['clear', 'clear', 'quick', 'rescue', 'clear', 'swing', 'rescue', 'clear', 'swing', 'clear'];
const swingsFrom = 26;                                     // the second half of Ricochet, where slashes are already known

const CHAPTERS = [
  { name: 'First Strokes', theme: 'black', mech: '', sub: 'Send every arrow off the page' },
  { name: 'Crossings', theme: 'blue', mech: 'cross', sub: 'Lines that jump over one another' },
  { name: 'Ricochet', theme: 'teal', mech: 'mirrors', sub: 'Slashes turn an arrow as it leaves' },
  { name: 'Sealed', theme: 'oxblood', mech: 'gates', sub: 'Red seals lift when their arrow leaves' },
  { name: 'Deadlines', theme: 'sepia', mech: 'timers', sub: 'Numbered arrows must leave in time' },
  { name: 'Both Ways', theme: 'forest', mech: 'twoway', sub: 'Two-headed arrows leave by either end' },
  { name: 'Night Pages', theme: 'night', mech: 'all', sub: 'Every rule at once, on bigger pages' },
  { name: 'Long Hand', theme: 'violet', mech: 'all', sub: 'Long tangles for patient hands' },
  // from here on every chapter has its own idea, so the game does not start over with the same chapters
  { name: 'Gold Rush', theme: 'kraft', mech: 'gold', sub: 'A gold arrow on every other page', kinds: ['clear', 'rescue', 'quick', 'rescue', 'clear', 'rescue', 'swing', 'rescue', 'clear', 'rescue'] },
  { name: 'Pendulum', theme: 'blueprint', mech: 'swing', sub: 'Swinging slashes on page after page', kinds: ['swing', 'clear', 'swing', 'rescue', 'clear', 'swing', 'quick', 'swing', 'swing', 'clear'] },
  { name: 'Thin Ice', theme: 'chalk', mech: 'all', rule: 'onelife', sub: 'One mistake and the page starts again' },
  { name: 'Clockwork', theme: 'sepia', mech: 'clock', sub: 'Countdowns on every page, tighter than before', kinds: ['clear', 'clear', 'quick', 'rescue', 'clear', 'clear', 'quick', 'clear', 'swing', 'clear'] },
  { name: 'Hall of Mirrors', theme: 'teal', mech: 'mirrors', sub: 'More slashes than you can count, some of them swinging', kinds: ['clear', 'swing', 'quick', 'rescue', 'clear', 'swing', 'clear', 'swing', 'rescue', 'clear'] },
  { name: 'Knots', theme: 'violet', mech: 'knots', sub: 'Lines woven over and under, and over again' },
  { name: 'Without a Net', theme: 'oxblood', mech: 'all', rule: 'nohint', sub: 'No hints in this chapter. You are on your own' },
  { name: 'Grand Hand', theme: 'night', mech: 'grand', sub: 'The biggest pages in the book, every rule' },
];
const ROMAN = ['', ' II', ' III', ' IV', ' V', ' VI', ' VII', ' VIII', ' IX', ' X'];
/* Past the last chapter the book goes round again from the second, harder: every rule, plus that chapter's own idea. */
function chapterInfo(c) {
  const n = CHAPTERS.length, lap = c < n ? 0 : 1 + Math.floor((c - n) / (n - 1)), base = c < n ? CHAPTERS[c] : CHAPTERS[1 + ((c - n) % (n - 1))];
  return { index: c, first: c * 10 + 1, theme: base.theme, name: base.name + (lap < ROMAN.length ? ROMAN[lap] : ' ' + (lap + 1)),
           mech: lap && (base.mech === 'cross' || base.mech === 'gates' || base.mech === 'twoway' || base.mech === 'timers' || base.mech === '') ? 'all' : base.mech,
           rule: base.rule || '', kinds: base.kinds || null, lap,
           sub: lap ? base.sub.replace(/\.$/, '') + '. Every rule at once' : base.sub };
}

function sizeFor(shape, w, h) {
  if (shape === 'panel') return [w, h];
  const s = SHAPE_INFO[shape];
  let sw = clampN(Math.round(Math.sqrt((w * h * 0.85) / (s.f * s.a))), s.pic ? 13 : 7, 26);
  if (sw * s.a > 38) sw = Math.floor(38 / s.a);             // tall pictures still have to fit a phone
  return [sw, Math.round(sw * s.a)];
}
function withStyle(spec) {
  const info = SHAPE_INFO[spec.shape];
  if (spec.style === 'turn' && !info.turn) spec.style = 'mirror';
  if (spec.style === 'weave' && !(spec.cross > 0)) spec.style = 'scatter';
  spec.sym = spec.style === 'mirror' || (spec.style === 'spiral' && spec.w >= 10) ? 1 : spec.style === 'turn' ? 2 : 0;
  if (spec.sym === 1 && spec.w % 2) { spec.w++; if (spec.shape !== 'panel') spec.h = Math.round(spec.w * info.a); }
  if (spec.style === 'weave') spec.cross = Math.max(spec.cross, 0.5);
  return spec;
}

/* which picture, if any, sits on page i of chapter c; and the first level each picture turns up on */
/* the first chapter ends on a picture; after that pictures sit on pages 5 and 9, and page 10 is the chapter's grand page */
function picIndex(c, i) {
  if (c === 0) return i === 9 ? 0 : -1;
  return i === 4 ? (c * 2 - 1) % PICS.length : i === 8 ? (c * 2) % PICS.length : -1;
}
const picLevel = k => (k === 0 ? 10 : k % 2 ? Math.ceil(k / 2) * 10 + 5 : (k / 2) * 10 + 9);
/* the picture hidden under a page: they come round in turn, a new colouring each chapter */
/* pages are made the shape of the screen they are played on (the game sets PAGE_ASPECT); 1.6 elsewhere */
const ASPECT = () => (typeof PAGE_ASPECT === 'number' && PAGE_ASPECT > 1 ? PAGE_ASPECT : 1.6);
const pageArt = n => PICS[(Math.max(1, n) - 1) % PICS.length].key;
const GRAND_STYLES = ['spiral', 'weave', 'thread', 'trunks', 'scatter', 'spiral', 'thread', 'weave'];

function levelSpec(level) {
  const r = rngFrom(level * 7919 + 13);
  const c = Math.floor((level - 1) / 10), i = (level - 1) % 10, boss = i === 9, ch = chapterInfo(c), mech = ch.mech;
  let kind = c === 0 ? FIRST_KINDS[i] : (ch.kinds || PAGE_KINDS)[i];
  if (kind === 'swing' && level < swingsFrom) kind = 'clear';
  let w, h;
  if (c === 0) { [w, h] = FIRST[kind === 'quick' ? i - 2 : i]; if (i >= 3) h = Math.max(h, Math.round(w * ASPECT())); }
  else {
    // Pages keep growing through the book: each chapter swells in a wave and ends on its biggest page.
    const base = Math.min(24, 13 + 1.4 * c) + (mech === 'grand' ? 2 : 0);
    w = Math.round(base + WAVE[i]);
    if (kind === 'quick') w = Math.min(14, 9 + Math.floor(c / 2));
    else if (kind === 'swing') w = Math.min(16, Math.round(base - 2 + WAVE[i] * 0.4));       // the swing solver has to search every page
    else if (kind === 'rescue') w = Math.round(base + WAVE[i] * 0.6);
    w = clampN(w, 9, 29);
    h = Math.round(w * ASPECT());                          // as tall as the screen it is played on, so cells stay as big as they can
  }
  let shape = 'panel';
  const grand = c > 0 && i === 9;
  if (grand) { w = Math.min(28, w); h = Math.round(w * ASPECT()); }
  // Every page is a full sheet; under its arrows there is a picture, uncovered as they leave.
  const pic = null, art = pageArt(level);
  const tier = c >= 8 ? 7 : c, cells = w * h * SHAPE_INFO[shape].f;
  const spec = { w, h, shape, style: pic ? (pic.sym ? 'mirror' : c % 2 ? 'thread' : 'scatter') : c === 0 ? FIRST_STYLES[i] : STYLE_CYCLE[(i + c * 3) % 10],
    maxLen: level <= 2 ? 4 : c === 0 ? clampN(4 + Math.floor(level / 2), 5, 10) : clampN(Math.round(w * (c % 8 === 7 ? 0.95 : 0.72)), 9, 24), minLen: level <= 2 ? 2 : level <= 5 ? 3 : 4, free: level <= 10 ? 0.3 : Math.max(0.1, 0.25 - 0.03 * c), cross: 0, mirrors: 0, gates: 0, timers: 0, twoway: 0, slack: 4, seed: level * 100003 };
  spec.kind = kind; spec.grand = grand; spec.art = art;
  if (grand && kind === 'clear') { spec.style = GRAND_STYLES[c % GRAND_STYLES.length]; if (spec.style === 'weave' && !(spec.cross > 0)) spec.style = 'thread'; }
  if (level <= 2) spec.gentle = true;
  if (tier >= 1) spec.cross = tier === 1 ? 0.22 + 0.02 * i : 0.1 + r() * 0.16;
  if (tier === 2) spec.mirrors = clampN(Math.round(cells * 0.03) + Math.floor(i / 3), 2, 10);
  else if (tier === 3) { spec.gates = 1 + Math.floor(i / 3); if (i % 2) spec.mirrors = Math.round(cells * 0.015); }
  else if (tier === 4) { spec.timers = 1 + Math.floor(i / 4); spec.gates = i % 2 ? (i > 5 ? 2 : 1) : 0; if (i % 3 === 0) spec.mirrors = Math.round(cells * 0.015); }
  else if (tier === 5) { spec.twoway = 0.14 + 0.01 * i; spec.timers = i > 4 ? 2 : 1; spec.gates = i % 2 ? 2 : 1; if (i % 3 === 1) spec.mirrors = Math.round(cells * 0.015); }
  else if (tier >= 6) { spec.gates = 2 + Math.floor(r() * 3); spec.timers = 2 + Math.floor(r() * 3); spec.twoway = 0.1 + r() * 0.1; spec.mirrors = Math.round(cells * (0.008 + r() * 0.014)); spec.slack = tier > 6 ? 3 : 4; }
  // each later chapter leans on its own idea
  if (mech === 'gold' || mech === 'swing') spec.timers = 0;
  if (mech === 'swing') { spec.gates = Math.max(spec.gates, 1); spec.twoway = 0.12; }
  if (mech === 'clock') { spec.timers = 3 + Math.floor(r() * 3); spec.slack = 2; spec.twoway = 0.18; spec.gates = 1; spec.mirrors = Math.round(cells * 0.01); }
  if (mech === 'mirrors') { spec.mirrors = clampN(Math.round(cells * 0.065), 6, 16); spec.cross = 0.08; spec.timers = Math.min(spec.timers, 1); spec.gates = Math.min(spec.gates, 1); if (kind === 'clear' && !pic) spec.style = i % 2 ? 'turn' : 'mirror'; }
  if (mech === 'knots') { spec.cross = 0.5; spec.timers = Math.min(spec.timers, 1); if (kind === 'clear' && !pic) spec.style = i % 3 === 2 ? 'trunks' : 'weave'; }
  if (ch.rule === 'onelife') { spec.timers = Math.min(spec.timers, 2); spec.slack = 4; }
  if (mech === 'grand') spec.maxLen = clampN(Math.round(w * 0.9), 14, 26);
  if (kind === 'rescue') {                                 // how deep the gold arrow is buried
    const lo = c === 0 ? 3 : Math.min(8, 4 + Math.floor(c / 2) + (i === 6 ? 1 : 0));
    spec.par = [lo, lo + (c === 0 ? (i < 6 ? 1 : 2) : 3)]; spec.timers = 0;
    if (spec.style === 'mirror' || spec.style === 'turn') spec.style = 'scatter';
  } else if (kind === 'swing') {                           // slashes that flip each time an arrow passes
    spec.timers = 0; spec.gates = Math.min(spec.gates, 1);
    spec.mirrors = Math.max(spec.mirrors, clampN(Math.round(cells * 0.035), 4, 9));
    spec.swings = level < 30 ? 1 : clampN(2 + ((i === 8 && c >= 4) || mech === 'swing' || mech === 'mirrors' ? 1 : 0), 1, 3);
    if (spec.style === 'mirror' || spec.style === 'turn' || spec.style === 'spiral') spec.style = 'scatter';
  } else if (kind === 'quick') { spec.timers = Math.min(spec.timers, 1); spec.gates = Math.min(spec.gates, 1); spec.free = Math.max(spec.free || 0, 0.2); }
  return withStyle(spec);
}

/* tier = how many chapters' rules the player has met (0..5) */
function dailySpec(dateInt, tier) {
  const r = rngFrom(dateInt * 31 + 7);
  let w = 15 + Math.floor(r() * 4) + Math.min(3, tier), h = Math.round(w * ASPECT()), shape = 'panel';
  r();                                                       // (was the shape; the draw is kept so the rest of the page stays as it was)
  const style = STYLE_CYCLE[Math.floor(r() * STYLE_CYCLE.length)];
  const sp = withStyle({ w, h, shape, style, maxLen: clampN(Math.round(w * 0.75), 11, 18), minLen: 4, free: 0.12, cross: tier >= 1 ? 0.2 : 0, mirrors: tier >= 2 ? Math.round(w * h * SHAPE_INFO[shape].f * 0.018) : 0,
                     gates: tier >= 3 ? 2 : 0, timers: tier >= 4 ? 2 : 0, twoway: tier >= 5 ? 0.15 : 0, slack: 3, seed: dateInt * 7 + tier });
  const k = dateInt % 3;                                   // the daily page takes turns: clear it, free the gold arrow, swing
  sp.kind = k === 1 ? 'rescue' : k === 2 && tier >= 2 ? 'swing' : 'clear'; sp.art = PICS[(dateInt * 7) % PICS.length].key;
  if (sp.kind === 'rescue') { sp.par = [5, 9]; sp.timers = 0; if (sp.sym) { sp.style = 'scatter'; sp.sym = 0; } }
  if (sp.kind === 'swing') { sp.w = Math.min(sp.w, 16, Math.floor(Math.sqrt(420 / ASPECT()))); sp.h = Math.round(sp.w * ASPECT());      // about as many cells as the swing solver handles quickly, whatever the screen shape
    if (sp.shape !== 'panel') { sp.shape = 'panel'; } sp.timers = 0; sp.gates = Math.min(sp.gates, 1); sp.mirrors = Math.max(sp.mirrors, 6); sp.swings = 2; if (sp.sym) { sp.style = 'scatter'; sp.sym = 0; } }
  return sp;
}

function makeMask(w, h, shape) {
  const f = SHAPES[shape] || SHAPES.panel, m = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    m[y * w + x] = f(((x + 0.5) / w) * 2 - 1, ((y + 0.5) / h) * 2 - 1) ? 1 : 0;
  }
  return m;
}

/* A deflector turns whatever runs into it: 1 is a '/' slash, 2 is a '\' slash. Directions: 0 right, 1 down, 2 left, 3 up. */
const TURN = [null, [3, 2, 1, 0], [1, 0, 3, 2]];
/* The way out from a head: every cell it passes, the direction of travel on entering each one, and the
   final heading. Deflectors bend it. null if it would circle for ever. */
function lanePath(w, h, mir, from, dir) {
  const cells = [], dirs = [];
  let x = from % w, y = Math.floor(from / w), d = dir, guard = 4 * w * h + 8;
  for (;;) {
    x += DX[d]; y += DY[d];
    if (x < 0 || y < 0 || x >= w || y >= h) return { cells, dirs, out: d };
    if (!guard--) return null;
    const c = y * w + x;
    cells.push(c); dirs.push(d);
    if (mir && mir[c]) d = TURN[mir[c]][d];
  }
}
/* How an arrow runs through its j-th cell: 0 straight across, 1 straight up-down, -1 a bend or an end. */
function passAxis(cells, j) {
  if (j <= 0 || j >= cells.length - 1) return -1;
  const a = cells[j] - cells[j - 1], b = cells[j + 1] - cells[j];
  return a !== b ? -1 : a === 1 || a === -1 ? 0 : 1;
}

/* ---- figures a board can be built around; each returns arrows in the order they must be placed ---- */
function spiralPath(bw, bh, corner, cw) {
  const seen = new Uint8Array(bw * bh), out = [];
  let x = corner & 1 ? bw - 1 : 0, y = corner & 2 ? bh - 1 : 0, d = cw ? [0, 1, 3, 2][corner] : [1, 2, 0, 3][corner];
  const blocked = (px, py) => px < 0 || py < 0 || px >= bw || py >= bh || seen[py * bw + px];
  for (;;) {
    seen[y * bw + x] = 1; out.push([x, y]);
    if (blocked(x + DX[d], y + DY[d])) { d = (d + (cw ? 1 : 3)) % 4; if (blocked(x + DX[d], y + DY[d])) break; }
    x += DX[d]; y += DY[d];
  }
  return out;                                         // outer corner first, winding inwards
}
function figSpiral(bw, bh, rng, maxLen) {
  const p = spiralPath(bw, bh, Math.floor(rng() * 4), rng() < 0.5).reverse(), out = [];   // centre first
  let s = 0;
  while (s < p.length) {
    let n = 5 + Math.floor(rng() * Math.max(1, Math.min(9, maxLen - 4)));
    if (p.length - s - n < 2) n = p.length - s;
    out.push(p.slice(s, s + n)); s += n;
  }
  return { bw, bh, arrows: out };                     // the centre arrow is placed first, so it leaves last
}
function figComb(k, tl, rng) {
  const out = [];
  for (let j = 0; j < k; j++) { const t = []; for (let y = tl; y >= 1; y--) t.push([j, y]); out.push(t); }
  const trunk = []; for (let x = 0; x < k; x++) trunk.push([x, 0]);
  out.push(rng() < 0.5 ? trunk : trunk.reverse());    // the trunk lies across every tooth's lane
  return { bw: k, bh: tl + 1, arrows: out };
}
function figWeave(m, n) {
  const out = [];
  for (let i = 0; i < m; i++) { const a = []; for (let x = 0; x <= n + 1; x++) a.push([x, i + 1]); out.push(i % 2 ? a.reverse() : a); }
  for (let j = 0; j < n; j++) { const a = []; for (let y = 0; y <= m + 1; y++) a.push([j + 1, y]); out.push(j % 2 ? a : a.reverse()); }
  return { bw: n + 2, bh: m + 2, arrows: out };
}
function figCurl(big) {
  return big
    ? { bw: 4, bh: 4, arrows: [[[0, 1], [1, 1], [2, 1], [3, 1], [3, 2], [3, 3], [2, 3], [1, 3], [1, 2], [1, 1], [1, 0]]] }
    : { bw: 3, bh: 3, arrows: [[[0, 1], [1, 1], [2, 1], [2, 2], [1, 2], [1, 1], [1, 0]]] };
}

/* Everything goes down in reverse solving order: a new arrow needs a clear lane past all that is
   already there, so playing the placement backwards always clears the board. Every arrow, whether
   it comes from a figure or from the free-hand filler, passes through place(), which enforces that. */
function buildBoard(w, h, mask, maskCount, rng, spec) {
  const N = w * h, oh = new Int16Array(N).fill(-1), ov = new Int16Array(N).fill(-1);
  const bridge = new Uint8Array(N), rayCnt = new Uint16Array(N), mir = new Uint8Array(N), items = [];
  const sym = spec.sym | 0, tight = spec.style === 'thread', maxLen = spec.maxLen, minLen = spec.minLen || 2, lowFloor = Math.min(minLen, 3);
  let floor = minLen;                                // nothing shorter than this goes down (it drops by one for the last pockets)
  let filled = 0, figures = 0, turns = 0;

  const T = c => (sym === 1 ? c - (c % w) + (w - 1 - (c % w)) : sym === 2 ? N - 1 - c : c);
  const Td = d => (sym === 1 ? (d === 0 ? 2 : d === 2 ? 0 : d) : sym === 2 ? (d + 2) % 4 : d);
  const step = (c, d) => { const x = (c % w) + DX[d], y = (c - (c % w)) / w + DY[d]; return x < 0 || y < 0 || x >= w || y >= h ? -1 : y * w + x; };
  const isFree = c => c >= 0 && mask[c] === 1 && oh[c] === -1 && ov[c] === -1 && !mir[c];
  /* the cells a head would pass on its way out (deflectors bend the route; they are not counted, nothing can sit on them) */
  const rayOf = (from, d) => { const lp = lanePath(w, h, mir, from, d); return lp ? lp.cells.filter(c => !mir[c]) : []; };
  /* length of that route if nothing already placed is in it, else -1; also counts the bends in `turns` */
  const laneLen = (from, d) => {
    let c = step(from, d), n = 0, guard = 4 * N + 8;
    turns = 0;
    while (c >= 0) {
      if (!guard--) return -1;
      if (mir[c]) { d = TURN[mir[c]][d]; turns++; }
      else { if ((d & 1 ? ov : oh)[c] !== -1) return -1; n++; }
      c = step(c, d);
    }
    return n;
  };
  /* can a new body run straight through occupied cell c along axis ax? only over a single straight stretch going the other way */
  const crossable = (c, ax) => {
    if (c < 0 || !mask[c] || bridge[c]) return false;
    const o = oh[c];
    if (o < 0 || o !== ov[c] || items[o].gate) return false;
    const pa = passAxis(items[o].cells, items[o].cells.indexOf(c));
    return pa >= 0 && pa !== ax;
  };
  const snap = () => ({ oh: oh.slice(), ov: ov.slice(), br: bridge.slice(), rc: rayCnt.slice(), n: items.length, filled });
  const restore = s => { oh.set(s.oh); ov.set(s.ov); bridge.set(s.br); rayCnt.set(s.rc); items.length = s.n; filled = s.filled; };

  function place(cells, dir) {                        // cells run tail -> head
    const n = cells.length;
    if (n < 2) return -1;
    const head = cells[n - 1];
    if (!isFree(head) || !isFree(cells[0]) || step(cells[n - 2], dir) !== head) return -1;
    for (let j = 0; j < n; j++) {
      const c = cells[j];
      if (c < 0 || !mask[c]) return -1;
      if (j) { const dd = Math.abs((c % w) - (cells[j - 1] % w)) + Math.abs(Math.floor(c / w) - Math.floor(cells[j - 1] / w)); if (dd !== 1) return -1; }
      const first = cells.indexOf(c), last = cells.lastIndexOf(c), pa = passAxis(cells, j);
      if (first !== last) {                           // loops over itself: twice only, straight both times, on different axes
        if (pa < 0 || cells.indexOf(c, first + 1) !== last || !isFree(c)) return -1;
        const other = passAxis(cells, j === first ? last : first);
        if (other < 0 || other === pa) return -1;
      } else if (!isFree(c) && (pa < 0 || !crossable(c, pa))) return -1;
    }
    if (laneLen(head, dir) < 0) return -1;
    const ray = rayOf(head, dir);
    for (const r of ray) if (cells.includes(r)) return -1;
    const id = items.length;
    for (let j = 0; j < n; j++) {
      const c = cells[j], pa = passAxis(cells, j);
      if (pa >= 0 && (oh[c] !== -1 || ov[c] !== -1 || cells.indexOf(c) !== cells.lastIndexOf(c))) {
        bridge[c] = 1; if (pa === 0) oh[c] = id; else ov[c] = id;
      } else { oh[c] = id; ov[c] = id; filled++; }
    }
    for (const r of ray) if (rayCnt[r] < 60000) rayCnt[r]++;
    items.push({ cells, dir });
    return id;
  }
  /* on symmetric boards an arrow goes down together with its reflection, or not at all */
  function placePair(cells, dir) {
    if (!sym) return place(cells, dir) >= 0;
    for (const c of cells) { const t = T(c); if (t === c || cells.includes(t)) return false; }
    const s = snap(), a = place(cells, dir);
    if (a < 0) return false;
    const b = place(cells.map(T), Td(dir));
    if (b < 0) { restore(s); return false; }
    items[a].twin = b; items[b].twin = a;
    return true;
  }
  function stamp(fig, x0, y0, quarter, flip) {
    const s = snap();
    let bw = fig.bw, bh = fig.bh;
    const map = q => {
      let x = flip ? bw - 1 - q[0] : q[0], y = q[1], cw = bw, ch = bh;
      for (let r = 0; r < quarter; r++) { const nx = ch - 1 - y; y = x; x = nx; const t = cw; cw = ch; ch = t; }
      x += x0; y += y0;
      return x < 0 || y < 0 || x >= w || y >= h ? -1 : y * w + x;
    };
    for (const pts of fig.arrows) {
      const cells = pts.map(map), n = cells.length;
      if (cells.includes(-1)) { restore(s); return false; }
      const dx = (cells[n - 1] % w) - (cells[n - 2] % w), dy = Math.floor(cells[n - 1] / w) - Math.floor(cells[n - 2] / w);
      if (!placePair(cells, dx === 1 ? 0 : dy === 1 ? 1 : dx === -1 ? 2 : 3)) { restore(s); return false; }
    }
    figures++;
    return true;
  }
  function scatterFigures(make, count, tries) {
    let done = 0;
    for (let t = 0; t < tries && done < count; t++) {
      const fig = make(), quarter = Math.floor(rng() * 4), bw = quarter & 1 ? fig.bh : fig.bw, bh = quarter & 1 ? fig.bw : fig.bh;
      if (bw > w || bh > h) continue;
      if (stamp(fig, Math.floor(rng() * (w - bw + 1)), Math.floor(rng() * (h - bh + 1)), quarter, rng() < 0.5)) done++;
    }
    return done;
  }
  const side = hi => { const top = Math.max(4, Math.min(hi, 8)); return Math.max(4, top - Math.floor(rng() * 3)); };
  if (spec.style === 'spiral') {
    const lim = sym === 1 ? Math.floor(w / 2) : w, n = N < 90 ? 1 : N < 280 ? 2 : 3;
    if (N < 90) scatterFigures(() => figSpiral(Math.min(w, 6), Math.min(h, 6 + Math.floor(rng() * 2)), rng, maxLen), 1, 30);
    else scatterFigures(() => figSpiral(side(lim), side(h), rng, maxLen), sym ? Math.ceil(n / 2) : n, 60);
  } else if (spec.style === 'trunks') {
    scatterFigures(() => figComb(3 + Math.floor(rng() * Math.min(4, w - 3)), (h >= 9 ? 4 : 3) + Math.floor(rng() * (h >= 12 ? 4 : 2)), rng), 2 + Math.floor(N / 90), 80);
  } else if (spec.style === 'weave') {
    scatterFigures(() => figWeave(2 + Math.floor(rng() * 3), 2 + Math.floor(rng() * 3)), 1 + Math.floor(N / 130), 80);
    scatterFigures(() => figCurl(rng() < 0.4), 1 + Math.floor(N / 110), 60);
  } else if (spec.cross > 0 && N >= 60) {
    scatterFigures(() => figCurl(rng() < 0.4), Math.floor(rng() * 2.4), 20);
  }

  for (let k = 0, tries = 0; k < (spec.mirrors | 0) && tries < 400; tries++) {
    const c = Math.floor(rng() * N), tc = T(c);
    if (!isFree(c) || rayCnt[c]) continue;
    if (sym && (tc === c || !isFree(tc) || rayCnt[tc] || (Math.abs((tc % w) - (c % w)) <= 1 && Math.abs(Math.floor(tc / w) - Math.floor(c / w)) <= 1))) continue;
    const x = c % w, y = (c - x) / w;
    let near = false;
    for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < w && ny < h && mir[ny * w + nx]) near = true;
    }
    if (near) continue;
    const kind = rng() < 0.5 ? 1 : 2;
    mir[c] = kind; filled++; k++;
    if (sym) { mir[tc] = sym === 1 ? 3 - kind : kind; filled++; k++; }
  }

  /* free-hand filler: grow a body backwards from a head whose lane is clear */
  function grow(head, dir, want) {
    const ray = new Set(rayOf(head, dir)), cells = [head];
    let back = (dir + 2) % 4, cur = step(head, back), guard = 0, run = 1;
    cells.push(cur);
    const okSym = c => !sym || (T(c) !== c && !cells.includes(T(c)));
    const ownCross = (t, ax) => {
      const j = cells.indexOf(t);
      if (j < 1 || j >= cells.length - 1 || cells.lastIndexOf(t) !== j) return false;
      const pa = passAxis(cells, j);
      return pa >= 0 && pa !== ax;
    };
    while (cells.length < want && guard++ < 80) {
      const opts = [];
      let tot = 0;
      for (let d = 0; d < 4; d++) {
        if (d === (back + 2) % 4) continue;
        const n1 = step(cur, d);
        if (n1 < 0 || !mask[n1]) continue;
        if (isFree(n1) && !cells.includes(n1)) {
          if (ray.has(n1) || !okSym(n1)) continue;
          let touch = 0;                              // keep bodies legible: discourage folding back on itself
          for (let e = 0; e < 4; e++) { const t = step(n1, e); if (t >= 0 && t !== cur && cells.includes(t)) touch++; }
          // clean lines: long straight runs, and never a turn straight after a turn (that is what makes a wiggle)
          let wt = d === back ? (run >= 8 ? 1.6 : 4.2) : run < 2 ? 0.08 : 1;
          if (touch) wt *= 0.22;
          if (tight) wt *= open[n1] ? 6 : 1 + Math.min(2, rayCnt[n1]);   // loose-end boards: lie across lanes that are still open
          opts.push([wt, d, [n1]]); tot += wt;
        } else if (spec.cross > 0) {
          const ax = d & 1, chain = [];
          let t = n1;
          while (t >= 0 && chain.length < 3 && !ray.has(t) && okSym(t) && !chain.includes(t) && ((crossable(t, ax) && !cells.includes(t)) || (isFree(t) && ownCross(t, ax)))) { chain.push(t); t = step(t, d); }
          if (chain.length && isFree(t) && !cells.includes(t) && !ray.has(t) && okSym(t)) { const wt = spec.cross * 7; opts.push([wt, d, chain.concat(t)]); tot += wt; }
        }
      }
      if (!opts.length) break;
      // boxed in straight after a turn: end the arrow here rather than wiggle, if it is long enough already
      if (run < 2 && cells.length >= Math.max(3, floor) && !opts.some(q => q[1] === back)) break;
      let pick = rng() * tot, o = opts[opts.length - 1];
      for (const q of opts) { pick -= q[0]; if (pick <= 0) { o = q; break; } }
      for (const c of o[2]) cells.push(c);
      run = o[1] === back ? run + o[2].length : o[2].length;
      cur = o[2][o[2].length - 1]; back = o[1];
    }
    return cells.reverse();
  }
  /* several goes at it, keeping the longest: a short body is usually a walk that boxed itself in */
  const growLong = (head, dir, want) => { let best = null; for (let k = 0; k < 7; k++) { const g = grow(head, dir, want); if (!best || g.length > best.length) best = g; if (best.length >= want) break; } return best; };

  const placeGate = () => {
    const cands = [];
    for (let i = 0; i < N; i++) {
      if (!isFree(i) || !rayCnt[i]) continue;
      const ti = T(i);
      if (sym && (ti === i || !isFree(ti))) continue;
      const x = i % w, y = (i - x) / w;
      let near = sym > 0 && Math.abs((ti % w) - x) <= 2 && Math.abs(Math.floor(ti / w) - y) <= 2;   // keep a barrier clear of its own reflection
      for (const G of items) {
        if (!G.gate) continue;
        const gx = G.cells[0] % w, gy = (G.cells[0] - gx) / w;
        if (Math.abs(gx - x) <= 2 && Math.abs(gy - y) <= 2) near = true;
      }
      if (!near) cands.push([rayCnt[i] + rng() * 0.5, i]);
    }
    if (!cands.length) return 0;
    cands.sort((a, b) => b[0] - a[0]);
    const g = cands[Math.floor(rng() * Math.min(4, cands.length))][1];
    oh[g] = ov[g] = items.length; items.push({ gate: true, cells: [g], dir: -1 }); filled++;
    if (!sym) return 1;
    const tg = T(g);
    oh[tg] = ov[tg] = items.length; items.push({ gate: true, cells: [tg], dir: -1, twin: items.length - 1 }); filled++;
    items[items.length - 2].twin = items.length - 1;
    return 2;
  };

  const roomOn = (from, d) => rayOf(from, d).some(isFree);
  const coverable = A => {                            // could a future arrow start or end on a free cell of A's lane?
    for (const c of rayOf(A.cells[A.cells.length - 1], A.dir)) {
      if (!isFree(c)) continue;
      for (let d = 0; d < 4; d++) {
        const bk = step(c, (d + 2) % 4), fw = step(c, d);
        if (isFree(bk) && laneLen(c, d) >= 0 && roomOn(c, d)) return true;
        if (isFree(fw) && laneLen(fw, d) >= 0 && roomOn(fw, d)) return true;
      }
    }
    return false;
  };
  const dead = new Set(), open = new Uint8Array(N);
  let gatesIn = 0, gateTries = 0;
  for (;;) {
    if (gatesIn < spec.gates && gateTries < spec.gates + 2 && filled / maskCount >= ((gateTries + 1) / (spec.gates + 1.5)) * 0.85) { gateTries++; gatesIn += placeGate(); }
    const cands = [];
    let total = 0;
    if (tight) {                                      // loose-end boards: the next arrow should lie across a lane that is still open
      open.fill(0);
      for (const A of items) {
        if (A.gate) continue;
        const hd = A.cells[A.cells.length - 1];
        if (laneLen(hd, A.dir) >= 0) for (const c of rayOf(hd, A.dir)) if (isFree(c)) open[c] = 1;
      }
    }
    for (let i = 0; i < N; i++) {
      if (!isFree(i)) continue;
      if (sym) { const ti = T(i); if (ti === i || (sym === 2 ? i > ti : (i % w) * 2 >= w)) continue; }
      for (let d = 0; d < 4; d++) {
        const bk = step(i, (d + 2) % 4);
        if ((sym === 1 && d === 0) || dead.has(i * 4 + d) || !isFree(bk)) continue;
        const len = laneLen(i, d);
        if (len < 0) continue;
        let wt = (1 + len * len * 0.5) * (1 + 2.5 * turns);   // deep heads first: they get buried. Routes that bend are worth having.
        if (tight) {
          let room = 0;                               // a head with nothing left to cover its lane stays free for good
          for (const c of rayOf(i, d)) if (isFree(c)) room++;
          if (!room && items.length) continue;
          wt = (1 + room) * (open[i] || open[bk] ? 400 : 1) * (1 + turns);
        }
        total += wt; cands.push(i, d, wt);
      }
    }
    if (!cands.length) { if (floor > lowFloor) { floor--; dead.clear(); continue; } break; }
    // loose-end boards look one move ahead: an arrow only goes down if something could later be laid across its lane
    for (let k = 0, n = tight ? 7 : 1; k < n; k++) {
      let pick = rng() * total, ci = 0;
      for (; ci < cands.length - 3; ci += 3) { pick -= cands[ci + 2]; if (pick <= 0) break; }
      const head = cands[ci], dir = cands[ci + 1];
      if (dead.has(head * 4 + dir)) continue;
      const want = Math.max(floor, minLen + Math.floor(Math.pow(rng(), 0.95) * (maxLen - minLen + 1)));
      const s = tight ? snap() : null, body = growLong(head, dir, want);
      if (body.length < floor || !placePair(body, dir)) { dead.add(head * 4 + dir); continue; }
      if (!tight || k === n - 1 || coverable(items[items.length - 1])) break;
      restore(s);
    }
  }

  /* Close gaps: grow tails (and heads) into leftover cells when that cannot block an arrow that leaves earlier. */
  const blocksLater = (id, cell) => {
    for (let b = id + 1; b < items.length; b++) {
      const B = items[b];
      if (!B.gate && rayOf(B.cells[B.cells.length - 1], B.dir).includes(cell)) return true;
    }
    return false;
  };
  const kindOf = (a, cell, ni) => {                    // 1 = grow the tail into cell, 2 = push the head into it
    const A = items[a], headCell = A.cells[A.cells.length - 1];
    if (A.cells.length >= maxLen + 4) return 0;
    if (A.cells[0] === ni && !rayOf(headCell, A.dir).includes(cell)) return blocksLater(a, cell) ? 0 : 1;
    if (!tight && headCell === ni && step(headCell, A.dir) === cell) return blocksLater(a, cell) ? 0 : 2;   // would free a pinned arrow
    return 0;
  };
  const extend = (a, cell, kind) => { if (kind === 1) items[a].cells.unshift(cell); else items[a].cells.push(cell); oh[cell] = ov[cell] = a; filled++; };
  let changed = true, guard = 0;
  while (changed && guard++ < 40) {
    changed = false;
    for (let i = 0; i < N; i++) {
      if (!isFree(i)) continue;
      const ti = T(i);
      if (sym && (ti === i || !isFree(ti))) continue;
      const order = [0, 1, 2, 3].sort(() => rng() - 0.5);
      for (const d of order) {
        const ni = step(i, d);
        if (ni < 0) continue;
        const a = oh[ni];
        if (a < 0 || a !== ov[ni] || bridge[ni] || items[a].gate) continue;
        const kind = kindOf(a, i, ni);
        if (!kind) continue;
        if (sym) {
          const b = items[a].twin;
          if (b == null || kindOf(b, ti, T(ni)) !== kind) continue;
          extend(b, ti, kind);
        }
        extend(a, i, kind); changed = true; break;
      }
    }
  }
  bridge.mir = mir;                                   // deflectors travel with the crossing map, so every rule check sees them
  return { items, bridge, figures };
}

/* Split placeholders out: each barrier gets a switch arrow that was placed after it, so the switch
   always leaves before any arrow that needs the lane. */
function finalize(items, rng) {
  const map = new Int32Array(items.length).fill(-1), arrows = [], gates = [], taken = new Set(), keyOf = new Map();
  items.forEach((it, j) => { if (!it.gate) { map[j] = arrows.length; arrows.push({ cells: it.cells, dir: it.dir }); } });
  items.forEach((it, j) => {
    if (!it.gate) return;
    let kb = keyOf.has(j) ? keyOf.get(j) : -1;
    if (kb < 0) {
      const later = [];
      for (let b = Math.max(j, it.twin == null ? j : it.twin) + 1; b < items.length; b++) if (!items[b].gate && !taken.has(b)) later.push(b);
      if (!later.length) return;
      kb = later[Math.floor(rng() * Math.ceil(later.length / 2))];
      const tw = items[kb].twin;
      if (it.twin != null && tw != null && !taken.has(tw)) { keyOf.set(it.twin, tw); taken.add(tw); }
    }
    taken.add(kb);
    gates.push({ cell: it.cells[0], key: map[kb], sym: gates.length % 4 });
  });
  return { arrows, gates };
}

/* Live grid, one layer per axis so that an overpass can carry two arrows: index, -1 empty, -2 closed barrier. */
function makeOcc(w, h, arrows, gates, bridge) {
  const occ = { h: new Int16Array(w * h).fill(-1), v: new Int16Array(w * h).fill(-1), m: bridge.mir || null };
  arrows.forEach((A, i) => setArrow(occ, bridge, A, i));
  gates.forEach(G => { occ.h[G.cell] = occ.v[G.cell] = -2; });
  return occ;
}
function setArrow(occ, bridge, A, val) {
  for (let j = 0; j < A.cells.length; j++) {
    const c = A.cells[j];
    if (bridge[c]) { if (passAxis(A.cells, j) === 0) occ.h[c] = val; else occ.v[c] = val; }
    else { occ.h[c] = val; occ.v[c] = val; }
  }
}

/* What is in the way of arrow A leaving by its head (end 0) or its tail (end 1), following any deflectors.
   path = the free cells it would travel before that; out = its heading at the end. */
function laneOf(w, h, occ, A, end) {
  const from = end ? A.cells[0] : A.cells[A.cells.length - 1], mir = occ.m, path = [];
  let d = end ? A.dir2 : A.dir, x = from % w, y = Math.floor(from / w), guard = 4 * w * h + 8;
  for (;;) {
    x += DX[d]; y += DY[d];
    if (x < 0 || y < 0 || x >= w || y >= h) return { hit: '', who: -1, cell: -1, clear: path.length, path, out: d };
    const c = y * w + x;
    if (!guard--) return { hit: 'loop', who: -1, cell: c, clear: 0, path: [], out: d };
    const q = (d & 1 ? occ.v : occ.h)[c];
    if (q !== -1) return { hit: q === -2 ? 'gate' : 'arrow', who: q, cell: c, clear: path.length, path, out: d };
    path.push(c);
    if (mir && mir[c]) d = TURN[mir[c]][d];
  }
}

/* Peel free arrows in rounds (heads only). -1 if it ever gets stuck. */
function peelRounds(w, h, arrows, gates, bridge) {
  const occ = makeOcc(w, h, arrows, gates, bridge), alive = arrows.map(() => true);
  let left = arrows.length, rounds = 0, firstFree = 0;
  while (left > 0) {
    const free = [];
    for (let a = 0; a < arrows.length; a++) if (alive[a] && !laneOf(w, h, occ, arrows[a], 0).hit) free.push(a);
    if (!free.length) return { rounds: -1, firstFree };
    if (!rounds) firstFree = free.length;
    for (const a of free) {
      alive[a] = false; setArrow(occ, bridge, arrows[a], -1);
      for (const G of gates) if (G.key === a) occ.h[G.cell] = occ.v[G.cell] = -1;
    }
    left -= free.length; rounds++;
  }
  return { rounds, firstFree };
}

/* A full solving order (heads only), or null if the board cannot be cleared. */
function peelOrder(w, h, arrows, gates, bridge) {
  const occ = makeOcc(w, h, arrows, gates, bridge), alive = arrows.map(() => true), order = [];
  let left = arrows.length;
  while (left > 0) {
    const free = [];
    for (let a = 0; a < arrows.length; a++) if (alive[a] && !laneOf(w, h, occ, arrows[a], 0).hit) free.push(a);
    if (!free.length) return null;
    for (const a of free) {
      alive[a] = false; order.push(a); setArrow(occ, bridge, arrows[a], -1);
      for (const G of gates) if (G.key === a) occ.h[G.cell] = occ.v[G.cell] = -1;
    }
    left -= free.length;
  }
  return order;
}

/* Loose-end boards. Everything here is checked by actually solving the board, so it may break the
   placement order; renumber() restores one afterwards. For each arrow that starts free it tries to
   (1) plug its lane with a short arrow that points into the tangle, (2) grow a neighbour's tail across
   the lane, or (3) turn the arrow around - keeping a change only if the board can still be cleared.
   Then it fills leftover gaps the same way. Leaves about `target` arrows free. */
function tighten(w, h, mask, arrows, gates, bridge, rng, target, minPlug, sym) {
  const N = w * h, occ = makeOcc(w, h, arrows, gates, bridge);
  const stepC = (c, d) => { const x = (c % w) + DX[d], y = Math.floor(c / w) + DY[d]; return x < 0 || y < 0 || x >= w || y >= h ? -1 : y * w + x; };
  const mir = bridge.mir, laneCells = (from, d) => { const lp = lanePath(w, h, mir, from, d); return lp ? lp.cells : []; };
  const empty = c => c >= 0 && mask[c] === 1 && occ.h[c] === -1 && occ.v[c] === -1 && !(mir && mir[c]);
  const dirOf = (a, b) => { const dx = (b % w) - (a % w); return dx === 1 ? 0 : dx === -1 ? 2 : b > a ? 1 : 3; };
  const pinned = A => !!laneOf(w, h, occ, A, 0).hit;
  const solvable = () => peelOrder(w, h, arrows, gates, bridge) !== null;
  const shuffled = list => list.map(v => [rng(), v]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
  const selfClear = A => !laneOf(w, h, makeOcc(w, h, [A], [], bridge), A, 0).hit;
  /* On a mirrored page every change is made on both sides or not at all, so the page stays mirrored. */
  const T = c => (sym === 1 ? c - (c % w) + (w - 1 - (c % w)) : sym === 2 ? N - 1 - c : c);
  const twinOf = A => { const t = A.cells.map(T).sort((p, q) => p - q).join(','); for (const B of arrows) if (B !== A && B.cells.length === A.cells.length && B.cells.slice().sort((p, q) => p - q).join(',') === t) return B; return null; };
  const addCell = (A, c) => { A.cells.unshift(c); occ.h[c] = occ.v[c] = arrows.indexOf(A); };
  const dropCell = A => { const c = A.cells.shift(); occ.h[c] = occ.v[c] = -1; };
  /* lengthen arrow A (and its twin) backwards by one cell if the page still clears */
  const growTail = (A, A2) => {
    // carry on straight first; turn only where the tail has run straight for two cells, so tails do not wiggle
    const C = A.cells, td = C.length > 1 ? dirOf(C[1], C[0]) : -1, straight = C.length < 3 || dirOf(C[2], C[1]) === td;
    const order = td < 0 ? shuffled([0, 1, 2, 3]) : [td].concat(straight ? shuffled([(td + 1) % 4, (td + 3) % 4]) : []);
    for (const d of order) {
      const e = stepC(A.cells[0], d), e2 = sym ? T(e) : -1;
      if (!empty(e) || (sym && (e2 === e || !empty(e2) || !A2))) continue;
      addCell(A, e); if (sym) addCell(A2, e2);
      if (selfClear(A) && (!sym || selfClear(A2)) && solvable()) return true;
      if (sym) dropCell(A2); dropCell(A);
    }
    return false;
  };
  const tryPlug = (c, c2) => {
    if (sym && (T(c) === c || T(c2) === c2 || !empty(T(c)) || !empty(T(c2)) || T(c) === c2)) return false;
    for (const [tl, hd] of rng() < 0.5 ? [[c, c2], [c2, c]] : [[c2, c], [c, c2]]) {
      const G = { cells: [tl, hd], dir: dirOf(tl, hd) }, G2 = sym ? { cells: [T(tl), T(hd)], dir: dirOf(T(tl), T(hd)) } : null;
      arrows.push(G); setArrow(occ, bridge, G, arrows.length - 1);
      if (sym) { arrows.push(G2); setArrow(occ, bridge, G2, arrows.length - 1); }
      if (pinned(G) && (!sym || pinned(G2)) && solvable()) {
        for (let more = 0; more < 4 && growTail(G, G2); more++);     // a plug is a real arrow, not a stub: it grows backwards while the page still clears
        if (G.cells.length >= minPlug) return true;
      }
      if (sym) { arrows.pop(); setArrow(occ, bridge, G2, -1); }
      arrows.pop(); setArrow(occ, bridge, G, -1);
    }
    return false;
  };
  const tryGrow = c => {
    const c2 = sym ? T(c) : -1;
    if (sym && (c2 === c || !empty(c2))) return false;
    for (const d of shuffled([0, 1, 2, 3])) {
      const nb = stepC(c, d);
      if (nb < 0 || bridge[nb]) continue;
      const a = occ.h[nb];
      if (a < 0 || a !== occ.v[nb] || arrows[a].cells[0] !== nb || arrows[a].cells.length > 13) continue;
      const A = arrows[a], A2 = sym ? twinOf(A) : null;
      if (sym && (!A2 || A2.cells[0] !== T(nb) || bridge[T(nb)])) continue;
      addCell(A, c); if (sym) addCell(A2, c2);
      if (selfClear(A) && (!sym || selfClear(A2)) && solvable()) return true;
      if (sym) dropCell(A2); dropCell(A);
    }
    return false;
  };
  const flip = A => { const was = A.cells, wasDir = A.dir; A.cells = was.slice().reverse(); A.dir = dirOf(was[1], was[0]); return () => { A.cells = was; A.dir = wasDir; }; };
  const tryFlip = A => {
    const A2 = sym ? twinOf(A) : null;
    if (sym && !A2) return false;
    const undo = flip(A), undo2 = sym ? flip(A2) : null;
    if (selfClear(A) && pinned(A) && (!sym || (selfClear(A2) && pinned(A2))) && solvable()) return true;
    if (sym) undo2(); undo();
    return false;
  };
  for (let pass = 0; pass < 5; pass++) {
    const free = shuffled(arrows.filter(A => !pinned(A)));
    let count = free.length, changed = false;
    if (count <= target) break;
    for (const F of free) {
      if (count <= target) break;
      if (!arrows.includes(F)) continue;
      if (pinned(F)) { count--; continue; }
      let ok = false;
      for (const c of laneCells(F.cells[F.cells.length - 1], F.dir)) {
        if (!empty(c)) continue;
        ok = tryGrow(c);                                       // a neighbour's tail across the lane first: no new arrow at all
        if (!ok) for (const d of shuffled([0, 1, 2, 3])) { const c2 = stepC(c, d); if (empty(c2) && tryPlug(c, c2)) { ok = true; break; } }
        if (ok) break;
      }
      if (!ok) ok = tryFlip(F);
      if (ok) { count--; changed = true; }
    }
    if (!changed) break;
  }
  const cells = [];
  for (let c = 0; c < w * h; c++) if (empty(c)) cells.push(c);
  for (const c of shuffled(cells)) {
    if (!empty(c)) continue;
    if (tryGrow(c)) continue;
    for (const d of shuffled([0, 1, 2, 3])) { const c2 = stepC(c, d); if (empty(c2) && tryPlug(c, c2)) break; }
  }
}
/* Short arrows are joined on to a neighbour where they meet end to tail, as long as the page still clears: fewer,
   longer lines. On mirrored pages a join is made on both sides or not at all. Checked by solving, like tighten. */
function mergeShort(w, h, arrows, gates, bridge, spec) {
  const N = w * h, sym = spec.sym | 0, cap = spec.maxLen + 4, upTo = Math.max(3, (spec.minLen || 2));
  const T = c => (sym === 1 ? c - (c % w) + (w - 1 - (c % w)) : sym === 2 ? N - 1 - c : c);
  const adj = (a, b) => Math.abs((a % w) - (b % w)) + Math.abs(Math.floor(a / w) - Math.floor(b / w)) === 1;
  const solvable = () => peelOrder(w, h, arrows, gates, bridge) !== null;
  const selfClear = A => !laneOf(w, h, makeOcc(w, h, [A], [], bridge), A, 0).hit;
  const isKey = A => gates.some(g => arrows[g.key] === A);
  const plain = A => A.cells.every(c => !bridge[c]) && new Set(A.cells).size === A.cells.length;
  const twinOf = A => { if (!sym) return null; const t = A.cells.map(T).sort((a, b) => a - b).join(','); for (const B of arrows) if (B !== A && B.cells.length === A.cells.length && B.cells.slice().sort((a, b) => a - b).join(',') === t) return B; return null; };
  const take = A => { const i = arrows.indexOf(A); arrows.splice(i, 1); for (const g of gates) if (g.key > i) g.key--; return i; };
  const put = (A, i) => { arrows.splice(i, 0, A); for (const g of gates) if (g.key >= i) g.key++; };
  /* the cells S would add in front of X's tail, in order, or null if they do not meet end to tail */
  const lead = (S, X) => { const k = S.cells.length; return adj(S.cells[k - 1], X.cells[0]) ? S.cells.slice() : adj(S.cells[0], X.cells[0]) ? S.cells.slice().reverse() : null; };
  for (let pass = 0; pass < 4; pass++) {
    let changed = false;
    const short = arrows.filter(A => A.cells.length <= upTo).sort((a, b) => a.cells.length - b.cells.length);
    for (const S of short) {
      if (!arrows.includes(S) || isKey(S) || !plain(S)) continue;
      const S2 = sym ? twinOf(S) : null;
      if (sym && (!S2 || isKey(S2) || !plain(S2))) continue;
      for (const X of arrows) {
        if (X === S || X === S2 || X.cells.length + S.cells.length > cap) continue;
        const pre = lead(S, X);
        if (!pre) continue;
        const X2 = sym ? twinOf(X) : null;
        if (sym && (!X2 || X2 === S || X2 === S2)) continue;
        const pre2 = sym ? lead(S2, X2) : null;
        if (sym && !pre2) continue;
        const was = X.cells, was2 = X2 ? X2.cells : null;
        X.cells = pre.concat(was); const i = take(S);
        let i2 = -1;
        if (sym) { X2.cells = pre2.concat(was2); i2 = take(S2); }
        if (selfClear(X) && (!sym || selfClear(X2)) && solvable()) { changed = true; break; }
        if (sym) { put(S2, i2); X2.cells = was2; }
        put(S, i); X.cells = was;
      }
    }
    if (!changed) break;
  }
}

/* Renumber arrows so that a valid solving order is simply highest index first. */
function renumber(w, h, arrows, gates, bridge) {
  const ord = peelOrder(w, h, arrows, gates, bridge);
  if (!ord) return null;
  const n = arrows.length, at = new Int32Array(n), out = new Array(n);
  ord.forEach((a, k) => { at[a] = n - 1 - k; out[n - 1 - k] = arrows[a]; });
  return { arrows: out, gates: gates.map(G => ({ cell: G.cell, key: at[G.key], sym: G.sym })) };
}

/* Two-way heads, countdowns, and the move order the hint button follows. */
function decorate(w, h, arrows, gates, bridge, spec, rng) {
  const n = arrows.length, occ = makeOcc(w, h, arrows, gates, bridge);
  const gateAt = new Map(gates.map(G => [G.cell, G])), isKey = new Set(gates.map(G => G.key));
  arrows.forEach(A => { A.two = false; A.dir2 = -1; A.timer = 0; });

  if (spec.twoway > 0) {
    for (const A of arrows) {
      if (rng() >= spec.twoway) continue;
      const c0 = A.cells[0], c1 = A.cells[1], dx = (c0 % w) - (c1 % w), dy = Math.floor(c0 / w) - Math.floor(c1 / w);
      const d2 = dx === 1 ? 0 : dy === 1 ? 1 : dx === -1 ? 2 : 3;
      const back = lanePath(w, h, bridge.mir, c0, d2);
      if (!back || back.cells.some(c => A.cells.includes(c))) continue;
      A.two = true; A.dir2 = d2;
    }
  }

  // who has to leave before whom (head lane only, so it stays a safe upper bound)
  const deps = arrows.map((A, a) => {
    const s = new Set(), lp = lanePath(w, h, bridge.mir, A.cells[A.cells.length - 1], A.dir);
    for (let k = 0; lp && k < lp.cells.length; k++) {
      const c = lp.cells[k], q = (lp.dirs[k] & 1 ? occ.v : occ.h)[c];
      if (q >= 0 && q !== a) s.add(q); else if (q === -2) s.add(gateAt.get(c).key);
    }
    return s;
  });
  const before = a => {
    const seen = new Set(), st = [a];
    while (st.length) for (const d of deps[st.pop()]) if (!seen.has(d)) { seen.add(d); st.push(d); }
    return seen;
  };

  let order = [];
  for (let a = n - 1; a >= 0; a--) order.push(a);
  if (spec.timers > 0) {
    const cands = [];
    for (let a = 0; a < n; a++) {
      if (isKey.has(a)) continue;
      const need = before(a).size + 1;
      if (need >= 3 && need <= 12) cands.push([rng(), a, need]);
    }
    cands.sort((x, y) => x[0] - y[0]);
    const chosen = cands.slice(0, spec.timers).sort((x, y) => x[2] - y[2]);
    const done = new Uint8Array(n), seq = [];
    const push = a => { if (!done[a]) { done[a] = 1; seq.push(a); } };
    for (const [, a] of chosen) {
      const anc = before(a);
      for (let b = n - 1; b >= 0; b--) if (anc.has(b)) push(b);
      push(a);
    }
    for (let b = n - 1; b >= 0; b--) push(b);
    order = seq;
    for (const [, a] of chosen) { const t = order.indexOf(a) + 1 + spec.slack; if (t <= 45) arrows[a].timer = t; }
  }
  return order;
}

function generateBase(spec) {
  const { w, h } = spec, mask = makeMask(w, h, spec.shape), N = w * h, tight = spec.style === 'thread';
  let maskCount = 0;
  for (let i = 0; i < N; i++) maskCount += mask[i];
  const tries = tight ? (N > 300 ? 3 : N > 120 ? 5 : 8) : N > 220 ? 8 : 12;
  let best = null;
  for (let t = 0; t < tries; t++) {
    const rng = rngFrom(spec.seed + t * 977 + w * 31 + h);
    const b = buildBoard(w, h, mask, maskCount, rng, spec);
    let fin = finalize(b.items, rng);
    if (fin.arrows.length < 2) continue;
    // every page is tightened now, not only the loose-end ones: fewer arrows free at the start means more to work out
    if (tight || !spec.gentle) tighten(w, h, mask, fin.arrows, fin.gates, b.bridge, rng, tight ? (fin.arrows.length < 45 ? 1 : 2) : Math.max(2, Math.round(fin.arrows.length * (spec.free || 0.2))), Math.min(3, spec.minLen || 2), spec.sym | 0);
    if (!spec.gentle) mergeShort(w, h, fin.arrows, fin.gates, b.bridge, spec);
    // a seal that no way out crosses any more (the arrows round it were joined up or turned) is taken off
    fin.gates = fin.gates.filter(G => fin.arrows.some(A => { const lp = lanePath(w, h, b.bridge.mir, A.cells[A.cells.length - 1], A.dir); return lp && lp.cells.includes(G.cell); }));
    fin = renumber(w, h, fin.arrows, fin.gates, b.bridge);
    if (!fin || fin.arrows.length < 2) continue;
    const s = peelRounds(w, h, fin.arrows, fin.gates, b.bridge);
    if (s.rounds < 0) continue;
    let filled = fin.gates.length, bridges = 0, bent = 0;
    for (let i = 0; i < N; i++) if (b.bridge.mir[i]) filled++;
    for (const A of fin.arrows) { const lp = lanePath(w, h, b.bridge.mir, A.cells[A.cells.length - 1], A.dir); if (lp && lp.cells.some(c => b.bridge.mir[c])) bent++; }
    for (let i = 0; i < N; i++) { if (b.bridge[i]) bridges++; }
    const seenCell = new Uint8Array(N);
    for (const A of fin.arrows) for (const c of A.cells) if (!seenCell[c]) { seenCell[c] = 1; filled++; }
    const fill = filled / maskCount, share = s.firstFree / fin.arrows.length;
    let cellsIn = 0, stubs = 0;
    for (const A of fin.arrows) { cellsIn += A.cells.length; if (A.cells.length <= 3) stubs++; }
    const meanLen = cellsIn / fin.arrows.length, stubShare = stubs / fin.arrows.length;
    const score = fill * 2.4 + Math.min(meanLen, 10) * 0.2 - (spec.gentle ? 0 : stubShare * 2.5)                     // long lines, few stubs
                + (spec.gentle ? share * 3 - s.rounds * 0.2 : Math.min(s.rounds, 18) * (tight ? 0.14 : 0.1) - share * (tight ? 6 : 3.2)) + fin.gates.length * 0.15
                + b.figures * 0.35 + (spec.cross > 0 ? Math.min(bridges, 12) * 0.03 : 0) + (spec.mirrors ? Math.min(bent, 12) * 0.08 : 0);
    if (!best || score > best.score) best = { score, fill, rounds: s.rounds, firstFree: s.firstFree, arrows: fin.arrows, gates: fin.gates, bridge: b.bridge, figures: b.figures, bent };
  }
  const order = decorate(w, h, best.arrows, best.gates, best.bridge, spec, rngFrom((spec.seed ^ 0x5bd1e995) >>> 0));
  return { w, h, shape: spec.shape, style: spec.style, sym: spec.sym, mask, arrows: best.arrows, gates: best.gates, bridge: best.bridge, mir: best.bridge.mir, bent: best.bent, order,
           fill: best.fill, rounds: best.rounds, firstFree: best.firstFree, figures: best.figures };
}

/* ================= choices that matter: gold arrows and swinging slashes ================= */

/* Everything standing in the way of arrow a leaving by end e, at the start: arrows on its way out, and the keys of
   seals on it. null if that end runs round in a loop. */
function blockersOf(w, h, arrows, gates, bridge, occ, a, e) {
  const A = arrows[a], lp = lanePath(w, h, bridge.mir, e ? A.cells[0] : A.cells[A.cells.length - 1], e ? A.dir2 : A.dir);
  if (!lp) return null;
  const s = new Set();
  for (let k = 0; k < lp.cells.length; k++) {
    const c = lp.cells[k], q = (lp.dirs[k] & 1 ? occ.v : occ.h)[c];
    if (q >= 0 && q !== a) s.add(q);
    else if (q === -2) { const G = gates.find(g => g.cell === c); if (G && G.key !== a) s.add(G.key); }
  }
  return s;
}
/* The fewest arrows that must leave so that arrow t can (t included), choosing ends where an arrow has two, and an
   order to send them in. Exact for the sizes the game uses; gives up (null) past `cap` steps of search. */
function rescuePlan(w, h, arrows, gates, bridge, t, cap) {
  const occ = makeOcc(w, h, arrows, gates, bridge), memo = new Map();
  const blk = (a, e) => { const k = a * 2 + e; if (!memo.has(k)) memo.set(k, blockersOf(w, h, arrows, gates, bridge, occ, a, e)); return memo.get(k); };
  const ends = a => (arrows[a].two ? [0, 1] : [0]);
  let best = null, steps = 0;
  const S = new Set([t]), choice = new Map();
  const order = () => {                                   // send them in an order that works, or find there is none (two block each other)
    const left = new Set(S), out = [];
    while (left.size) {
      let moved = false;
      for (const a of left) {
        const b = blk(a, choice.get(a));
        let ok = true;
        for (const x of b) if (left.has(x)) { ok = false; break; }
        if (ok) { out.push([a, choice.get(a)]); left.delete(a); moved = true; }
      }
      if (!moved) return null;
    }
    return out;
  };
  const go = todo => {
    if (++steps > cap) return;
    if (best && S.size >= best.par) return;
    if (!todo.length) { const o = order(); if (o) best = { par: S.size, order: o }; return; }
    const a = todo[todo.length - 1], rest = todo.slice(0, -1);
    for (const e of ends(a)) {
      const b = blk(a, e);
      if (!b) continue;
      const added = [];
      for (const x of b) if (!S.has(x)) { S.add(x); added.push(x); }
      choice.set(a, e);
      go(rest.concat(added));
      choice.delete(a);
      for (const x of added) S.delete(x);
    }
  };
  go([t]);
  return steps > cap && !best ? null : best;
}
/* A gold-arrow page: pick the arrow to free. It must be properly buried (par in [lo, hi]), and most of the page has
   to be in no way in its way, so that clearing everything is the wrong idea. */
function pickRescue(w, h, arrows, gates, bridge, lo, hi, rng) {
  const n = arrows.length, occ = makeOcc(w, h, arrows, gates, bridge);
  let best = null;
  for (let t = 0; t < n; t++) {
    if (!laneOf(w, h, occ, arrows[t], 0).hit || (arrows[t].two && !laneOf(w, h, occ, arrows[t], 1).hit)) continue;
    const p = rescuePlan(w, h, arrows, gates, bridge, t, 4000);
    if (!p || p.par < lo || p.par > hi || p.par > n * 0.55) continue;
    // decoys: arrows that are free to go but are no help, at the start and on the way. Without them it is just tapping.
    const inPlan = new Set(p.order.map(m => m[0])), o2 = makeOcc(w, h, arrows, gates, bridge);
    let decoys = 0, first = 0;
    p.order.forEach(([a2], k) => {
      let d = 0;
      for (let b = 0; b < n; b++) if (!inPlan.has(b) && (!laneOf(w, h, o2, arrows[b], 0).hit || (arrows[b].two && !laneOf(w, h, o2, arrows[b], 1).hit))) d++;
      if (!k) first = d;
      decoys += Math.min(d, 4);
      setArrow(o2, bridge, arrows[a2], -1);
      for (const G of gates) if (G.key === a2) o2.h[G.cell] = o2.v[G.cell] = -1;
    });
    if (first < (n > 2 * p.par ? 1 : 0)) continue;
    const mid = (lo + hi) / 2, score = -Math.abs(p.par - mid) + arrows[t].cells.length * 0.08 + (decoys / p.par) * 0.9 + Math.min(first, 3) * 0.4 + rng() * 0.6;
    if (!best || score > best.score) best = { score, t, par: p.par, order: p.order, decoys: first };
  }
  return best;
}

/* Swinging slashes flip, / to \ and back, each time an arrow passes over them, so the way out of every arrow that
   runs through one depends on what went before. The page state is the arrows still on it plus how each swing lies. */
function swingPass(w, h, mir, swing, A, e) {
  const lp = lanePath(w, h, mir, e ? A.cells[0] : A.cells[A.cells.length - 1], e ? A.dir2 : A.dir);
  if (!lp) return null;
  const odd = [];
  for (const c of lp.cells) if (swing[c]) { const i = odd.indexOf(c); if (i < 0) odd.push(c); else odd.splice(i, 1); }
  return odd;
}
/* Can the page still be finished? Depth first, with two short cuts: a free arrow that passes no swing can always go
   at once (it only takes a body away, which never hurts), and a position once found hopeless is not tried again.
   Returns { moves: [[arrow, end], ...] } if it can, null if it cannot, undefined if it ran out of `cap` before knowing. */
function solveSwing(w, h, arrows, gates, bridge, mir0, swing, alive0, cap) {
  const n = arrows.length, mir = Uint8Array.from(mir0), alive = Uint8Array.from(alive0), swings = [];
  for (let c = 0; c < swing.length; c++) if (swing[c]) swings.push(c);
  const occ = { h: new Int16Array(w * h).fill(-1), v: new Int16Array(w * h).fill(-1), m: mir };
  arrows.forEach((A, i) => { if (alive[i]) setArrow(occ, bridge, A, i); });
  for (const G of gates) if (alive[G.key]) occ.h[G.cell] = occ.v[G.cell] = -2;
  const seen = new Set(), seq = [];
  let nodes = 0, out = false, left = 0;
  for (let i = 0; i < n; i++) left += alive[i];
  const take = (i, e, flips) => {
    alive[i] = 0; left--; setArrow(occ, bridge, arrows[i], -1);
    for (const G of gates) if (G.key === i) occ.h[G.cell] = occ.v[G.cell] = -1;
    for (const c of flips) mir[c] = 3 - mir[c];
    seq.push([i, e, flips]);
  };
  const undo = () => {
    const [i, , flips] = seq.pop();
    for (const c of flips) mir[c] = 3 - mir[c];
    for (const G of gates) if (G.key === i) occ.h[G.cell] = occ.v[G.cell] = -2;
    setArrow(occ, bridge, arrows[i], i); alive[i] = 1; left++;
  };
  const freeEnds = i => {
    const A = arrows[i], r = [];
    if (!laneOf(w, h, occ, A, 0).hit) r.push(0);
    if (A.two && !laneOf(w, h, occ, A, 1).hit) r.push(1);
    return r;
  };
  const dfs = () => {
    const mark = seq.length;
    for (let again = true; again;) {                      // the safe moves first, all of them
      again = false;
      for (let i = 0; i < n; i++) {
        if (!alive[i]) continue;
        for (const e of freeEnds(i)) { const f = swingPass(w, h, mir, swing, arrows[i], e); if (f && !f.length) { take(i, e, f); again = true; break; } }
      }
    }
    if (!left) return true;
    let key = '';
    for (let i = 0; i < n; i++) key += alive[i];
    for (const c of swings) key += mir[c];
    if (!seen.has(key) && ++nodes <= cap) {
      seen.add(key);
      for (let i = 0; i < n; i++) {
        if (!alive[i]) continue;
        for (const e of freeEnds(i)) {
          const f = swingPass(w, h, mir, swing, arrows[i], e);
          if (!f) continue;
          take(i, e, f);
          if (dfs()) return true;
          undo();
        }
      }
    } else if (nodes > cap) out = true;
    while (seq.length > mark) undo();
    return false;
  };
  if (dfs()) return { moves: seq.map(m => [m[0], m[1]]) };
  return out ? undefined : null;
}
/* How often someone tapping free arrows at random gets stuck: the measure of whether the order really matters. */
function swingStuck(w, h, arrows, gates, bridge, mir0, swing, tries, rng) {
  let stuck = 0;
  for (let t = 0; t < tries; t++) {
    const mir = Uint8Array.from(mir0), occ = makeOcc(w, h, arrows, gates, bridge);
    occ.m = mir;
    const alive = arrows.map(() => true);
    let left = arrows.length;
    while (left) {
      const moves = [];
      for (let i = 0; i < arrows.length; i++) {
        if (!alive[i]) continue;
        if (!laneOf(w, h, occ, arrows[i], 0).hit) moves.push([i, 0]);
        if (arrows[i].two && !laneOf(w, h, occ, arrows[i], 1).hit) moves.push([i, 1]);
      }
      if (!moves.length) { stuck++; break; }
      const [i, e] = moves[Math.floor(rng() * moves.length)], f = swingPass(w, h, mir, swing, arrows[i], e);
      alive[i] = false; left--; setArrow(occ, bridge, arrows[i], -1);
      for (const G of gates) if (G.key === i) occ.h[G.cell] = occ.v[G.cell] = -1;
      for (const c of f) mir[c] = 3 - mir[c];
    }
  }
  return stuck / tries;
}
/* Put swings where many ways out cross: on a slash already there, on an empty cell, or on the tail cell of a long
   arrow (which is trimmed by one). Of the sets tried, keep one that still has a way through and that most often
   catches out someone who does not think ahead. */
function swingify(G, spec, rng) {
  const { w, h, gates, bridge, mask } = G, N = w * h, mir = bridge.mir, arrows = G.arrows;
  const occ = makeOcc(w, h, arrows, gates, bridge), traffic = new Int16Array(N), keys = new Set(gates.map(g => g.key)), gateCell = new Set(gates.map(g => g.cell));
  for (const A of arrows) for (const e of A.two ? [0, 1] : [0]) {
    const lp = lanePath(w, h, mir, e ? A.cells[0] : A.cells[A.cells.length - 1], e ? A.dir2 : A.dir);
    if (lp) for (const c of new Set(lp.cells)) traffic[c]++;
  }
  const pool = [];
  for (let c = 0; c < N; c++) {
    if (!mask[c] || bridge[c] || gateCell.has(c) || traffic[c] < 2) continue;
    const a = occ.h[c];
    if (mir[c]) pool.push({ c, a: -1, t: traffic[c] + 1 });
    else if (a === -1 && occ.v[c] === -1) pool.push({ c, a: -1, t: traffic[c] });
    else if (a >= 0 && a === occ.v[c] && arrows[a].cells[0] === c && arrows[a].cells.length >= 4 && !arrows[a].two && !keys.has(a) && !bridge[arrows[a].cells[1]]) pool.push({ c, a, t: traffic[c] });      // (its new tail must not sit on a crossing)
  }
  if (!pool.length) return null;
  pool.sort((p, q) => q.t - p.t);
  const top = pool.slice(0, 14), k = Math.min(spec.swings || 1, top.length), alive = new Uint8Array(arrows.length).fill(1);
  let best = null;
  for (let t = 0; t < 40; t++) {
    const pick = [], used = new Set();
    for (let g = 0; g < 30 && pick.length < k; g++) {
      const q = top[Math.floor(Math.pow(rng(), 1.6) * top.length)];          // busier cells more often
      if (pick.includes(q) || (q.a >= 0 && used.has(q.a))) continue;
      let near = false;
      for (const p of pick) if (Math.abs((p.c % w) - (q.c % w)) + Math.abs(Math.floor(p.c / w) - Math.floor(q.c / w)) < 2) near = true;
      if (near) continue;
      pick.push(q); if (q.a >= 0) used.add(q.a);
    }
    if (pick.length < k) continue;
    const arr = arrows.map(A => (used.has(arrows.indexOf(A)) ? Object.assign({}, A, { cells: A.cells.slice(1) }) : A));
    const sw = new Uint8Array(N), m0 = Uint8Array.from(mir);
    for (const p of pick) { sw[p.c] = 1; m0[p.c] = mir[p.c] ? (rng() < 0.5 ? mir[p.c] : 3 - mir[p.c]) : rng() < 0.5 ? 1 : 2; }
    const br = Object.create(bridge); br.mir = m0;
    const sol = solveSwing(w, h, arr, gates, br, m0, sw, alive, 8000);
    if (!sol) continue;
    const stuck = swingStuck(w, h, arr, gates, br, m0, sw, 30, rng);
    const score = -Math.abs(stuck - 0.6) + pick.reduce((s2, p) => s2 + p.t, 0) * 0.01;
    if (!best || score > best.score) best = { score, arrows: arr, swing: sw, mir: m0, moves: sol.moves, stuck };
    if (stuck >= 0.4 && stuck <= 0.8) break;
  }
  return best;
}

/* A page, with whatever its kind asks for. A gold-arrow or swing page that will not come out right on one seed is
   tried on the next. */
function generateLevel(spec) {
  for (let r = 0, tries = spec.kind === 'swing' ? 12 : 6; r < tries; r++) {
    const sp = r ? Object.assign({}, spec, { seed: spec.seed + r * 7717 }) : spec, G = generateBase(sp);
    G.kind = spec.kind || 'clear';
    if (G.kind === 'rescue') {
      const lo = spec.par ? spec.par[0] : 4, hi = spec.par ? spec.par[1] : 8;
      const p = pickRescue(G.w, G.h, G.arrows, G.gates, G.bridge, lo, hi, rngFrom(sp.seed ^ 0x2545f491)) || (r >= 3 ? pickRescue(G.w, G.h, G.arrows, G.gates, G.bridge, 3, hi + 3, rngFrom(sp.seed)) : null);
      if (!p) continue;
      G.target = p.t; G.par = p.par; G.plan = p.order; G.order = p.order.map(m => m[0]); G.decoys = p.decoys;
      return G;
    }
    if (G.kind === 'swing') {
      const sw = swingify(G, spec, rngFrom(sp.seed ^ 0x68e31da4));
      if (!sw || (sw.stuck < 0.3 && r < 5)) continue;
      G.arrows = sw.arrows; G.swing = sw.swing; G.mir = sw.mir; G.bridge.mir = sw.mir; G.plan = sw.moves; G.order = sw.moves.map(m => m[0]); G.stuck = sw.stuck;
      // a seal that no way out crosses, whichever way the swings lie, is taken off (its key is then just an arrow)
      const alt = Uint8Array.from(sw.mir);
      for (let c = 0; c < alt.length; c++) if (sw.swing[c]) alt[c] = 3 - alt[c];
      G.gates = G.gates.filter(g => G.arrows.some(A => [sw.mir, alt].some(m => [0, 1].some(e => { if (e && !A.two) return false; const lp = lanePath(G.w, G.h, m, e ? A.cells[0] : A.cells[A.cells.length - 1], e ? A.dir2 : A.dir); return lp && lp.cells.includes(g.cell); }))));
      return G;
    }
    return G;
  }
  const G = generateBase(Object.assign({}, spec, { kind: 'clear' })); G.kind = 'clear';     // never seen in the tests; a plain page rather than nothing
  return G;
}
/* Rush: small pages, a little bigger as you go, now and then a gold arrow; only rules already met, and no countdowns
   (the clock is pressure enough). Zen: roomy, calm pages with no countdowns. */
function rushSpec(k, seed, tier) {
  const r = rngFrom(seed + k * 7907), w = Math.min(9, 6 + Math.floor(k / 3)), h = Math.round(w * ASPECT()), kind = k % 4 === 3 ? 'rescue' : 'clear';
  const style = ['scatter', 'thread', 'trunks', 'weave', 'spiral', 'scatter'][Math.floor(r() * 6)];
  const sp = withStyle({ w, h, shape: 'panel', style, maxLen: 8, minLen: 3, free: 0.25, cross: tier >= 1 ? 0.15 : 0, mirrors: tier >= 2 && r() < 0.5 ? 3 : 0,
                         gates: tier >= 3 && r() < 0.5 ? 1 : 0, timers: 0, twoway: tier >= 5 ? 0.12 : 0, slack: 4, seed: seed + k * 31337 });
  sp.kind = kind; if (kind === 'rescue') { sp.par = [3, 5]; if (sp.sym) { sp.style = 'scatter'; sp.sym = 0; } }
  sp.art = PICS[(seed + k * 5) % PICS.length].key;
  return sp;
}
function zenSpec(k, seed, tier) {
  const r = rngFrom(seed + k * 4421), w = 12 + Math.floor(r() * 6) + Math.min(4, tier);
  const shape = 'panel', sw = w, sh = Math.round(w * ASPECT());
  r();
  const sp = withStyle({ w: sw, h: sh, shape, style: STYLE_CYCLE[Math.floor(r() * STYLE_CYCLE.length)], maxLen: clampN(Math.round(sw * 0.75), 10, 18), minLen: 4, free: 0.2, cross: tier >= 1 ? 0.2 : 0,
                         mirrors: tier >= 2 ? Math.round(sw * sh * 0.02) : 0, gates: tier >= 3 ? 1 : 0, timers: 0, twoway: tier >= 5 ? 0.12 : 0, slack: 4, seed: seed + k * 7717 });
  sp.kind = 'clear'; sp.art = PICS[(seed + k * 3) % PICS.length].key;
  return sp;
}
/* ================= end core ================= */
