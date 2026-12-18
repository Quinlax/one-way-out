/* ---------- things to play for: a rank, a book of stamps, records, and a hard block every day ---------- */
let hinted = false;                                     // was a hint used on the page now open
const RANKS = [[0, 'Pencil'], [12, 'Ballpoint'], [30, 'Fine liner'], [60, 'Fountain pen'], [100, 'Draughtsman'], [160, 'Engraver'], [240, 'Calligrapher'], [340, 'Master of ink']];
const starsAll = () => { let n = 0; for (const k in save.stars) n += save.stars[k] | 0; for (const k in save.blocks) n += save.blocks[k] | 0; return n; };
function rankOf(n) { let i = 0; while (i + 1 < RANKS.length && n >= RANKS[i + 1][0]) i++; return { i, name: RANKS[i][1], from: RANKS[i][0], next: RANKS[i + 1] || null }; }
const STAMPS = [
  { id: 'first', mark: '1st', name: 'First page', what: 'Clear a page', goal: 1, at: s => s.clears },
  { id: 'clean5', mark: '5', name: 'Clean hand', what: 'Five clears in a row without a mistake', goal: 5, at: s => s.cleanBest },
  { id: 'clean15', mark: '15', name: 'Steady hand', what: 'Fifteen in a row without a mistake', goal: 15, at: s => s.cleanBest },
  { id: 'pull8', mark: '×8', name: 'Long thread', what: 'Pull eight arrows in one hold', goal: 8, at: s => s.pullBest },
  { id: 'pull15', mark: '×15', name: 'Unravelled', what: 'Pull fifteen arrows in one hold', goal: 15, at: s => s.pullBest },
  { id: 'k1', mark: '1k', name: 'A thousand arrows', what: 'Send off 1,000 arrows', goal: 1000, at: s => s.arrows },
  { id: 'k5', mark: '5k', name: 'Five thousand', what: 'Send off 5,000 arrows', goal: 5000, at: s => s.arrows },
  { id: 'pics5', mark: 'V', name: 'Sketcher', what: 'Five pictures in the sketchbook', goal: 5, at: () => Object.keys(save.pics).length },
  { id: 'pics14', mark: 'XIV', name: 'Full sketchbook', what: 'All fourteen pictures', goal: 14, at: () => Object.keys(save.pics).length },
  { id: 'blocks10', mark: '3D', name: 'Block by block', what: 'Clear ten paper blocks', goal: 10, at: s => s.blocks },
  { id: 'dense', mark: 'D', name: 'Thick of it', what: 'Clear a dense block without a mistake', goal: 1, at: s => s.denseClean },
  { id: 'nohint', mark: 'Ø', name: 'No help needed', what: 'Ten clears in a row without a hint', goal: 10, at: s => s.noHintBest },
  { id: 'quick', mark: '60s', name: 'Quick study', what: 'Clear 40 arrows or more inside a minute', goal: 1, at: s => s.quick },
  { id: 'streak3', mark: 'III', name: 'Regular', what: 'Play a daily three days running', goal: 3, at: s => s.streakBest },
  { id: 'streak7', mark: 'VII', name: 'Devoted', what: 'Play a daily seven days running', goal: 7, at: s => s.streakBest },
];
function goalsInit() {
  if (!save.stamps || typeof save.stamps !== 'object') save.stamps = {};
  if (!save.times || typeof save.times !== 'object') save.times = {};
  if (!save.dblock || typeof save.dblock !== 'object') save.dblock = { date: '', stars: 0, ms: 0 };
  if (!save.mruns || typeof save.mruns !== 'object') save.mruns = {};
  if (!save.tools || typeof save.tools !== 'object') save.tools = { lantern: 1, eraser: 1 };
  if (save.tools.rewind === undefined) save.tools.rewind = 1;          // tools for the blocks, earned and never sold
  if (!(save.gen >= 9)) {                                // every page and block was redrawn with longer arrows: anything half done starts again, and old best times do not compare
    if (save.gen !== undefined || (save.best | 0) > 1 || (save.blockBest | 0) > 1) save.redrawn = 1;       // someone who has been playing is told once
    save.gen = 9; save.run = null; save.dailyRun = null; save.mruns = {}; save.times = {};
  }
  if (save.gen < 10) {                                   // the pages were remade in paper, the shape of the screen: a half-done page starts again (blocks are as they were)
    if (save.run || save.dailyRun) save.redo = 1;
    save.gen = 10; save.run = null; save.dailyRun = null;
    for (const k of Object.keys(save.times)) if (k[0] !== 'B') delete save.times[k];
  }
  if (!save.vol) {                                       // the blocks were renumbered into volumes: every tenth is now a monument nobody has yet cleared
    save.vol = 1;
    for (const k of Object.keys(save.blocks || {})) if (+k % 10 === 0) { delete save.blocks[k]; delete save.times['B' + k]; }
  }
  if (!save.st || typeof save.st !== 'object') {        // someone who has played before starts with what can be known
    const nb = Object.keys(save.blocks || {}).length;
    save.st = { clears: Object.keys(save.stars || {}).length + nb, clean: 0, cleanBest: 0, pullBest: 0, arrows: 0, blocks: nb, denseClean: 0, noHint: 0, noHintBest: 0, quick: 0, streakBest: save.streak | 0, rank: rankOf(starsAll()).i };
  }
}
/* one more day on the streak: either daily counts, once a day */
function markDay(t) {
  if (save.lastDaily === t) return;
  save.streak = save.lastDaily === dayBefore(t) ? (save.streak | 0) + 1 : 1;
  save.lastDaily = t;
}
/* Book a finished page: counters, records, any stamps it earned, and the stamp that is now nearest. */
function recordWin(o) {
  const s = save.st, out = { earned: [], goal: null, rankUp: '', best: false };
  s.clears++; s.arrows += o.count;
  if (o.solid) s.blocks++;
  s.clean = o.miss === 0 ? s.clean + 1 : 0; s.cleanBest = Math.max(s.cleanBest, s.clean);
  s.noHint = hinted ? 0 : s.noHint + 1; s.noHintBest = Math.max(s.noHintBest, s.noHint);
  s.pullBest = Math.max(s.pullBest, o.longest | 0);
  if (o.dense && o.miss === 0) s.denseClean = 1;
  if (o.count >= 40 && o.ms < 60000) s.quick = 1;
  s.streakBest = Math.max(s.streakBest, save.streak | 0);
  if (o.key && o.miss === 0) {
    const prev = save.times[o.key] | 0;
    if (!prev || o.ms < prev) { out.best = prev > 0; save.times[o.key] = Math.round(o.ms); }
  }
  const r = rankOf(starsAll());
  if (r.i > (s.rank | 0)) { s.rank = r.i; out.rankUp = r.name; }
  let br = -1;
  for (const t of STAMPS) {
    if (save.stamps[t.id]) continue;
    const v = t.at(s);
    if (v >= t.goal) { save.stamps[t.id] = today(); out.earned.push(t); }
    else if (v / t.goal > br) { br = v / t.goal; out.goal = { t, v }; }
  }
  return out;
}
const sealEl = (t, on) => { const b = el('span', 'seal' + (on ? ' on' : ''), t.mark); b.setAttribute('aria-hidden', 'true'); return b; };
function showGains(g, my) {                             // on the win card: stamps just earned, and what to aim at next
  const row = $('winEarn'), goal = $('winGoal');
  row.textContent = ''; row.hidden = !g.earned.length;
  g.earned.slice(0, 3).forEach((t, i) => {
    const it = el('span', 'earn'), tx = el('span', 'earn-t');
    const seal = sealEl(t, false);
    it.appendChild(seal);
    tx.appendChild(el('span', 'caps', 'Stamp earned')); tx.appendChild(el('b', '', t.name));
    it.appendChild(tx); row.appendChild(it);
    setTimeout(() => { if (my === epoch) { seal.classList.add('on', 'hit'); buzz(16); } }, calm ? 0 : 1350 + i * 260);
  });
  if (g.goal && !g.earned.length) { goal.hidden = false; goal.textContent = 'Next stamp · ' + g.goal.t.name + ' · ' + g.goal.v + ' of ' + g.goal.t.goal; }
  else goal.hidden = true;
}
/* ---------- contents page: rank, the daily block, the book of stamps ---------- */
function buildRank(box) {
  const n = starsAll(), r = rankOf(n), sec = el('section', 'rank'), bar = el('div', 'rank-bar'), fill = el('i');
  sec.appendChild(el('p', 'caps', 'Your rank'));
  sec.appendChild(el('h2', '', r.name));
  sec.appendChild(el('p', 'rank-n', r.next ? n + ' stars · ' + (r.next[0] - n) + ' more for ' + r.next[1] : n + ' stars · the top rank'));
  fill.style.width = (r.next ? clamp(((n - r.from) / (r.next[0] - r.from)) * 100, 3, 100) : 100) + '%';
  bar.appendChild(fill); sec.appendChild(bar);
  box.appendChild(sec);
}
function buildDailyBlock(box) {
  const t = today(), done = save.dblock.date === t && save.dblock.stars > 0, d = el('button', 'daily'); d.type = 'button';
  const dl = el('span', 'daily-l');
  dl.appendChild(el('span', 'daily-k', 'Daily block · ' + dayLabel(t)));
  dl.appendChild(el('span', 'daily-t', done ? 'Cleared in ' + clock(save.dblock.ms) : 'A hard one'));
  dl.appendChild(el('span', 'daily-s', done ? 'A new block tomorrow' : 'Dense, with taped edges. It counts towards your streak.'));
  d.appendChild(dl);
  const dr = el('span', 'daily-r');
  if (done) { dr.classList.add('st'); dr.innerHTML = STAR.repeat(3); [...dr.children].forEach((x, i) => { if (i >= save.dblock.stars) x.classList.add('off'); }); }
  else dr.textContent = 'Play';
  d.appendChild(dr);
  d.addEventListener('click', () => { closeMap(); if (mode === 'solid' && blockNo === 0 && !over) return; go('solid', 0, null); });
  box.appendChild(d);
}
/* Rush and Zen, below the two daily cards */
function buildModes(box) {
  const rb = (save.rush && save.rush.best) | 0;
  const card = (k, t, sub, go2, cls) => {
    const d = el('button', 'daily mode ' + cls); d.type = 'button';
    const dl = el('span', 'daily-l');
    dl.appendChild(el('span', 'daily-k', k)); dl.appendChild(el('span', 'daily-t', t)); dl.appendChild(el('span', 'daily-s', sub));
    d.appendChild(dl);
    const dr = el('span', 'daily-r'); dr.textContent = 'Play'; d.appendChild(dr);
    d.addEventListener('click', () => { closeMap(); go2(); });
    box.appendChild(d);
  };
  card('Rush · three minutes', rb ? 'Best: ' + rb + (rb === 1 ? ' page' : ' pages') : 'Against the clock', 'Small pages, one after another. A mistake costs five seconds.', () => startRush(), 'm-rush');
  card('Zen · no end', 'Just the pages', 'No hearts, no stars, no clock. Pages keep coming until you stop.', () => startZen(), 'm-zen');
}
function buildStamps(box) {
  const s = save.st, sec = el('section', 'book stamps'), head = el('div', 'book-h'), grid = el('div', 'seals');
  let got = 0;
  for (const t of STAMPS) if (save.stamps[t.id]) got++;
  head.appendChild(el('h2', '', 'Stamps'));
  head.appendChild(el('p', 'book-n', got + ' of ' + STAMPS.length));
  sec.appendChild(head);
  for (const t of STAMPS) {
    const on = !!save.stamps[t.id], it = el('div', 'seal-it' + (on ? ' on' : ''));
    it.appendChild(sealEl(t, on));
    it.appendChild(el('b', '', t.name));
    it.appendChild(el('span', '', on ? t.what : t.what + (t.goal > 1 ? ' · ' + Math.min(t.at(s), t.goal) + ' of ' + t.goal : '')));
    grid.appendChild(it);
  }
  sec.appendChild(grid);
  box.appendChild(sec);
}
function dailySolidSpec(dn) {
  // the daily block: any shape from the library, a good size, taped
  const e = LIB3[(dn * 7) % LIB3.length], sz = 9 + (dn % 3), dims = [e[1], e[2], e[3]].map(q => Math.max(3, Math.round(sz * q)));
  return { n: 0, shape: e[0], X: dims[0], Y: dims[1], Z: dims[2], dense: dn % 2 === 0, tapes: 2 + (dn % 3), minLen: dn % 2 ? 4 : 3, maxLen: dn % 2 ? 12 : 7, straight: 1.9, cross: 3.6, wrap: 1.6,
           theme: SOLID_THEMES[dn % SOLID_THEMES.length], seed: (0x3c6ef372 ^ Math.imul(dn, 0x9e3779b1)) >>> 0 };
}
