/* ---------- paper blocks: arrows inked round a solid you can turn ---------- */
/* Every flat piece of the surface (a sheet) is drawn as an ordinary flat page: its dots and ink go on a small canvas of
   its own. With WebGL those canvases become the textures of a lit paper solid seen in perspective; without it the same
   drawing is laid straight on screen in parallel projection (boxes only). View space: x right, y up, z towards the eye. */
let S3 = null, blockNo = 1, GL3 = null, glTried = false;
const FLY3 = 5, TURN3 = 0.0085;                       // cells an arrow flies clear; radians of turn per pixel dragged
const m3mul = (a, b) => {
  const o = new Array(9);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j];
  return o;
};
const m3t = a => [a[0], a[3], a[6], a[1], a[4], a[7], a[2], a[5], a[8]];
const m3vec = (R, v) => [R[0] * v[0] + R[1] * v[1] + R[2] * v[2], R[3] * v[0] + R[4] * v[1] + R[5] * v[2], R[6] * v[0] + R[7] * v[1] + R[8] * v[2]];
const rotX3 = t => { const c = Math.cos(t), s = Math.sin(t); return [1, 0, 0, 0, c, -s, 0, s, c]; };
const rotY3 = t => { const c = Math.cos(t), s = Math.sin(t); return [c, 0, s, 0, 1, 0, -s, 0, c]; };
function rotAxis3(a, t) {
  const c = Math.cos(t), s = Math.sin(t), k = 1 - c, x = a[0], y = a[1], z = a[2];
  return [c + x * x * k, x * y * k - z * s, x * z * k + y * s, y * x * k + z * s, c + y * y * k, y * z * k - x * s, z * x * k - y * s, z * y * k + x * s, c + z * z * k];
}
function ortho3(R) {                                   // keep the turning matrix a true rotation after many small turns
  const n = v => { const m = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / m, v[1] / m, v[2] / m]; };
  const a = n([R[0], R[1], R[2]]);
  let b = [R[3], R[4], R[5]];
  const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  b = n([b[0] - d * a[0], b[1] - d * a[1], b[2] - d * a[2]]);
  const c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  return [a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]];
}
/* 24 clean views, a corner towards the eye and three sides showing. The hint and the side map turn the block to one of
   these; a drag never does: the block stays wherever it is left. */
const TILT3 = m3mul(rotX3(0.52), rotY3(-0.66));
const VIEWS3 = (() => {
  const out = [];
  for (const pm of [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]) for (let sg = 0; sg < 8; sg++) {
    const Q = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (let r = 0; r < 3; r++) Q[r * 3 + pm[r]] = sg & (1 << r) ? -1 : 1;
    const det = Q[0] * (Q[4] * Q[8] - Q[5] * Q[7]) - Q[1] * (Q[3] * Q[8] - Q[5] * Q[6]) + Q[2] * (Q[3] * Q[7] - Q[4] * Q[6]);
    if (det > 0) out.push(m3mul(TILT3, Q));
  }
  return out;
})();
const HOME3 = () => m3mul(TILT3, [1, 0, 0, 0, 0, 1, 0, -1, 0]);              // z up, with the top, the front and the right side showing
/* Flat shapes (a heart, a star, a gate) arrive facing you, so you see what they are; round ones with a hole or a hollow
   (a donut, a cup, a ziggurat) arrive seen from higher up. Everything else comes corner on. */
const FRONT3 = new Set(['heart3', 'star3', 'gate', 'ushape', 'hshape', 'cross', 'arch', 'tee', 'windmill', 'ship', 'teapot', 'whale', 'cup3']), ABOVE3 = new Set(['donut', 'zig', 'ring']);
const homeFor3 = shape => FRONT3.has(shape) ? m3mul(m3mul(rotX3(0.3), rotY3(-0.42)), [1, 0, 0, 0, 0, 1, 0, -1, 0])
                       : ABOVE3.has(shape) ? m3mul(m3mul(rotX3(0.92), rotY3(-0.5)), [1, 0, 0, 0, 0, 1, 0, -1, 0]) : HOME3();
const near3 = (A, B) => A[0] * B[0] + A[1] * B[1] + A[2] * B[2] + A[3] * B[3] + A[4] * B[4] + A[5] * B[5] + A[6] * B[6] + A[7] * B[7] + A[8] * B[8];
function nearestView3(R, ok) {
  let best = null, bs = -1e9;
  for (const V of VIEWS3) { if (ok && !ok(V)) continue; const s = near3(V, R); if (s > bs) { bs = s; best = V; } }
  return best;
}
/* turn from where it is to a given view; spring = settle with a little overshoot */
function spinTo3(Rt, now, mode) {
  const T = S3, Q = m3mul(Rt, m3t(T.R)), ang = Math.acos(clamp((Q[0] + Q[4] + Q[8] - 1) / 2, -1, 1));
  T.vx = T.vy = 0;
  if (ang < 0.003) { T.R = Rt.slice(); T.anim = null; return; }
  let ax = [Q[7] - Q[5], Q[2] - Q[6], Q[3] - Q[1]], m = Math.hypot(ax[0], ax[1], ax[2]);
  if (m < 1e-4) { ax = [Math.sqrt(Math.max(0, (Q[0] + 1) / 2)), Math.sqrt(Math.max(0, (Q[4] + 1) / 2)), Math.sqrt(Math.max(0, (Q[8] + 1) / 2))]; m = Math.hypot(ax[0], ax[1], ax[2]) || 1; }
  T.anim = { t0: now, dur: calm ? 1 : clamp(250 + ang * 230, 270, 660), R0: T.R, ax: [ax[0] / m, ax[1] / m, ax[2] / m], ang, mode: mode || 'back', Rt };
}
function spin3(now) {                                   // advance whatever is turning the block; returns the matrix to draw with
  const T = S3;
  let busy = false;
  if (T.anim) {
    const a = T.anim, p = clamp((now - a.t0) / a.dur, 0, 1), q = p - 1;
    const e = a.mode === 'io' ? (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2) : a.mode === 'back' ? 1 + 2.3 * q * q * q + 1.3 * q * q : 1 - Math.pow(1 - p, 3);
    T.R = m3mul(rotAxis3(a.ax, a.ang * e), a.R0);
    if (p >= 1) { T.R = a.Rt ? a.Rt.slice() : ortho3(T.R); T.anim = null; drawNet3(); } else busy = true;
  } else if (!T.drag && (T.vx || T.vy)) {                // coasting after a flick, slowing quickly
    const dt = clamp(now - T.last, 0, 40);
    T.R = ortho3(m3mul(m3mul(rotY3(T.vx * dt), rotX3(T.vy * dt)), T.R));
    const k = Math.exp(-dt / 140); T.vx *= k; T.vy *= k;
    if (Math.hypot(T.vx, T.vy) < 0.0003) { T.vx = T.vy = 0; drawNet3(); } else busy = true;
  }
  T.last = now;
  if (T.zan) {                                           // gliding in to a place, or back out
    const a = T.zan, p = calm ? 1 : clamp((now - a.t0) / a.dur, 0, 1), e = 1 - Math.pow(1 - p, 3);
    T.zoom = a.z0 + (a.z1 - a.z0) * e; T.px = a.px0 + (a.px1 - a.px0) * e; T.py = a.py0 + (a.py1 - a.py0) * e;
    if (p >= 1) { T.zan = null; clampPan3(); zoomEnd3(); } else { busy = true; netShow3(); }
  }
  let R = T.R;
  if (T.kick && !calm) {                                // a knock: it rocks and settles
    const e = now - T.kick.t0;
    if (e >= 0 && e < 620) { R = m3mul(rotAxis3(T.kick.ax, T.kick.amp * Math.exp(-e / 150) * Math.sin(e / 34)), R); busy = true; }
    else if (e >= 620) T.kick = null; else busy = true;
  }
  const pe = calm ? 1 : clamp((now - T.bornAt) / 560, 0, 1), pq = pe - 1;      // it arrives a little small and springs up to size
  T.pp = 0.8 + 0.2 * (1 + 2.6 * pq * pq * pq + 1.6 * pq * pq);
  if (pe < 1) busy = true;
  T.busy = busy;
  if (hint >= 0 && now - hintFrom > 3000) hint = -1;
  return R;
}

/* ---------- geometry of one arrow ---------- */
function headInto3(p, x, y, ux, uy, k, b) {             // k: overall size; b: how broad the barbs are (bold arrows have broader heads)
  const w = 0.21 * k * b;
  p.moveTo(x + ux * 0.47 * k, y + uy * 0.47 * k);
  p.lineTo(x - ux * 0.07 * k - uy * w, y - uy * 0.07 * k + ux * w);
  p.lineTo(x + ux * 0.06 * k, y + uy * 0.06 * k);
  p.lineTo(x - ux * 0.07 * k + uy * w, y - uy * 0.07 * k - ux * w);
  p.closePath();
}
/* An arrow's pen weight goes with its length: short ones are fine strokes, the long ones that snake round the block are bold. */
/* On paper, a block's arrows are strips of coloured card like the pages', a little narrower since a block's cells are smaller; long ones are broader. */
const SW3 = wk => clamp(0.34 * wk, 0.3, 0.46);
function headStrip3(p, x, y, ux, uy, sw) {
  const f = clamp(sw / 0.5, 0.72, 1), px = -uy, py = ux;
  p.moveTo(x + ux * 0.47 * f, y + uy * 0.47 * f);
  p.lineTo(x - ux * 0.12 * f + px * 0.38 * f, y - uy * 0.12 * f + py * 0.38 * f);
  p.lineTo(x - ux * 0.12 * f - px * 0.38 * f, y - uy * 0.12 * f - py * 0.38 * f);
  p.closePath();
}
function colourArrows3(list, seed) {                     // neighbours on the block (round its folds too) never share a colour where it can be helped
  const B = S3.box, P = theme.stripC.length, nb = list.map(() => new Set());
  list.forEach((A, i) => {
    A.ci = -1;
    for (const c of A.cells) for (let d = 0; d < 6; d++) { const o = B.nb[c * 6 + d]; if (o >= 0) { const j = S3.occ[o]; if (j >= 0 && j !== i) nb[i].add(j); } }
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
const weight3 = k => (k <= 1 ? 0.8 : k <= 3 ? 0.94 : k <= 5 ? 1.08 : k <= 8 ? 1.22 : 1.36);
const headK3 = wk => clamp(0.84 + (wk - 0.8) * 0.45, 0.84, 1.03), headB3 = wk => clamp(wk, 0.92, 1.34);
/* The line an arrow follows, as points in space: through the centres of its cells, with a fold point wherever it goes
   over an edge. With a lane it carries on along its way out; with exit, off the edge and into the air. */
function way3(A, lane, exit) {
  const B = S3.box, C = B.cells, P = [], F = [], S = [0];
  const centre = c => { const p = C[c].p; return [p[0] / 2, p[1] / 2, p[2] / 2]; };
  const cells = lane && lane.length ? A.cells.concat(lane) : A.cells;
  let prev = cells[0];
  P.push(centre(prev));
  for (let j = 1; j < cells.length; j++) {
    const c = cells[j], top = S[S.length - 1];
    if (C[c].f !== C[prev].f) {
      const a = P[P.length - 1];
      let d = -1;
      for (let e = 0; e < 6; e++) if (B.nb[prev * 6 + e] === c) d = e;
      const v = AX3[d];
      F.push(C[prev].f); P.push([a[0] + v[0] * 0.5, a[1] + v[1] * 0.5, a[2] + v[2] * 0.5]); S.push(top + 0.5);
      F.push(C[c].f); P.push(centre(c)); S.push(top + 1);
    } else { F.push(C[c].f); P.push(centre(c)); S.push(top + 1); }
    prev = c;
  }
  if (exit) {
    const out = lane && lane.dir !== undefined ? lane.dir : A.dir;        // a taped fold may have turned it on the way
    const a = P[P.length - 1], v = AX3[out], hf = C[prev].f, top = S[S.length - 1], far = 0.5 + FLY3 + A.k;
    F.push(hf); P.push([a[0] + v[0] * 0.5, a[1] + v[1] * 0.5, a[2] + v[2] * 0.5]); S.push(top + 0.5);
    const fly = F.length;
    F.push(hf); P.push([a[0] + v[0] * far, a[1] + v[1] * far, a[2] + v[2] * far]); S.push(top + far);
    return { P, F, S, cells, two: !!A.two, fly, flyB: { E: P[P.length - 2], d: out, n: C[prev].n } };
  }
  return { P, F, S, cells, two: !!A.two, fly: -1, flyB: null };
}
/* The stretch of a way between two distances along it, as drawing for each sheet it touches. */
function cut3(Wy, a0, a1, wk) {
  wk = wk || 1;
  const P = Wy.P, F = Wy.F, S = Wy.S, sheets = S3.box.sheets, end = S[S.length - 1], runs = [], hk = S3.hk;
  a0 = clamp(a0, 0, end); a1 = clamp(a1, 0, end);
  if (a1 - a0 < 0.03) return null;
  let cur = null, tail = null, ti = -1, hi = -1, hx = 0, hy = 0;
  const dirOf = i => { if (Wy.fly >= 0 && i >= Wy.fly) return [1, 0]; const fc = sheets[F[i]], x = P[i + 1][fc.ua] - P[i][fc.ua], y = P[i + 1][fc.va] - P[i][fc.va], m = Math.hypot(x, y) || 1; return [x / m, y / m]; };
  for (let i = 0; i < F.length; i++) {
    const s0 = S[i], s1 = S[i + 1];
    if (s1 <= a0 || s0 >= a1) continue;
    const f = F[i], fc = sheets[f], fly = Wy.fly >= 0 && i >= Wy.fly, len = s1 - s0;
    // once in the air an arrow is measured along its own line of flight, from the edge it left by
    const ax = fly ? 0 : P[i][fc.ua], ay = fly ? 0 : P[i][fc.va], bx = fly ? len : P[i + 1][fc.ua], by = fly ? 0 : P[i + 1][fc.va];
    const t0 = Math.max(0, (a0 - s0) / len), t1 = Math.min(1, (a1 - s0) / len);
    const x0 = ax + (bx - ax) * t0, y0 = ay + (by - ay) * t0, x1 = ax + (bx - ax) * t1, y1 = ay + (by - ay) * t1;
    if (!cur || cur.f !== f || cur.fly !== fly) { cur = { f, fly, pts: [{ x: x0, y: y0 }], path: null }; runs.push(cur); }
    cur.pts.push({ x: x1, y: y1 });
    if (!tail) { tail = { f, fly, x: x0, y: y0 }; ti = i; }
    hi = i; hx = x1; hy = y1;
  }
  if (hi < 0) return null;
  for (const r of runs) { r.path = new Path2D(); stemInto(r.path, r.pts); }
  // the head swings through a turn on the page instead of snapping; over a fold it simply follows the new side
  let [ux, uy] = dirOf(hi);
  const into = a1 - S[hi], togo = S[hi + 1] - a1, air = Wy.fly >= 0 && hi + 1 >= Wy.fly;
  if (air) {}
  else if (into < 0.3 && hi > 0 && F[hi - 1] === F[hi]) { const [px, py] = dirOf(hi - 1), t = 0.5 + into / 0.6; ux = px + (ux - px) * t; uy = py + (uy - py) * t; }
  else if (togo < 0.3 && hi + 1 < F.length && F[hi + 1] === F[hi]) { const [qx, qy] = dirOf(hi + 1), t = (0.3 - togo) / 0.6; ux += (qx - ux) * t; uy += (qy - uy) * t; }
  const um = Math.hypot(ux, uy) || 1, head = new Path2D(), dot = new Path2D();
  const strip = !!PEN.finish, sw = SW3(wk);
  if (strip) headStrip3(head, hx, hy, ux / um, uy / um, sw); else headInto3(head, hx, hy, ux / um, uy / um, hk * headK3(wk), headB3(wk));
  dot.arc(tail.x, tail.y, strip ? sw / 2 : 0.105 * hk * wk, 0, TAU);
  let back = null;
  if (Wy.two && !tail.fly) { const [bx, by] = dirOf(ti); back = new Path2D(); if (strip) headStrip3(back, tail.x, tail.y, -bx, -by, sw); else headInto3(back, tail.x, tail.y, -bx, -by, hk * headK3(wk), headB3(wk)); }      // a second head, at the other end
  return { runs, head: { f: F[hi], fly: Wy.fly >= 0 && hi >= Wy.fly, path: head, x: hx, y: hy }, dot: { f: tail.f, fly: tail.fly, path: dot, x: tail.x, y: tail.y, back }, flyB: Wy.flyB };
}

function fit3() {
  const T = S3, B = T.box, vh = view.y1 - view.y0, diag = Math.hypot(B.X, B.Y, B.Z);
  T.persp = !!GL3;
  T.D = diag * 3.4;
  let fit = 1e9;                                         // as big as shows whole in every one of the set views (it may run a little over while it is turned between them)
  const C = B.cells, step = Math.max(1, Math.floor(B.N / 500));
  for (const V of VIEWS3) {
    let mx = 0, my = 0;
    for (let i = 0; i < B.N; i += step) {
      const p = C[i].p, v = m3vec(V, [p[0] / 2 - B.ctr[0], p[1] / 2 - B.ctr[1], p[2] / 2 - B.ctr[2]]), w = T.persp ? (T.D - v[2]) / T.D : 1;
      mx = Math.max(mx, Math.abs(v[0]) / w); my = Math.max(my, Math.abs(v[1]) / w);
    }
    fit = Math.min(fit, (W - 12) / (2 * mx + 1.9), (vh - 50) / (2 * my + 1.9));
  }
  T.s = clamp(fit, 5, Math.min(46, T.cap || 46));        // a cell is never bigger than this, so a small block looks small (and one found inside another keeps its shell's scale)
  T.zmax = clamp(42 / T.s, 2.6, 6);                      // zoomed right in, a cell is about as big as on the smallest block
  T.cx = (view.x0 + view.x1) / 2; T.cy = (view.y0 + view.y1) / 2 + 6;
  T.lw = Math.min(LW, 5.4 / T.s);                       // the same pen on every block: a stroke is never fatter than this on screen
  T.hk = clamp(Math.pow(T.lw / LW, 0.72), 0.6, 1);
  for (const A of T.arrows) A.g0 = null;
  cam.s = 30; cam.x = T.cx % 30; cam.y = T.cy % 30; cam.anim = null;          // the page's own dot grid stays put behind the block
  syncPaper();
  if (GL3) glSize3();
  T.redraw = true;
  const nv = $('net'); nv.style.top = Math.round(view.y0 + 2) + 'px'; netShow3();
  drawNet3();
}

function openSolid(num) {
  epoch++;
  mode = 'solid'; blockNo = num = Math.max(0, num | 0); runId = 'B' + num;
  const daily = num === 0;                               // block 0 is the daily one: new each day, always hard
  if (!daily) save.block = num;
  save.last = 'solid';
  if (!glTried) glInit3();
  const spec = daily ? dailySolidSpec(dateNum(today())) : solidSpec(num);
  if (!GL3) spec.shape = 'box';                         // the plain renderer can only do boxes
  setTheme(spec.theme);
  $('tabK').textContent = daily ? 'Daily block' : spec.mono ? 'Monument' : spec.gold ? 'Gold block' : spec.dense ? 'Dense block' : 'Block'; $('levelNum').textContent = daily ? new Date().getDate() : num;
  $('levelBtn').setAttribute('aria-label', (daily ? 'Daily block' : 'Paper block ' + num) + '. Open the contents.');
  const tip = $('tip');
  tip.textContent = num === 1 ? 'Drag to turn the block. Tap an arrow to slide it off the edge of its side.'
    : num === 2 ? 'An arrow leaves across its own side only. Anything lying in that path blocks it.'
    : num === 3 ? 'An arrow pointing at a wall would be stuck, so there are none. The small map shows every side; tap one to turn to it.'
    : num === 4 ? 'Rest a finger on an arrow to see its way out; slide off to cancel. Pinch with two fingers to zoom.'
    : num === 21 ? 'A highlighted edge is taped down: an arrow that reaches it carries on round the corner.'
    : num === 31 ? 'There is another block inside this one. Clear the shell to get to it.'
    : num === 41 ? 'A red seal stops any arrow that would cross it. It lifts when the arrow carrying the same mark leaves.'
    : num === 42 ? 'An arrow with a head at each end may leave by either one.'
    : num === 51 ? 'An arrow that carries pips must be gone in that many moves. Every arrow that leaves is one move.'
    : num === 61 ? 'Two arrows tied with string leave together, so both need a clear way out.' : '';
  tip.hidden = !tip.textContent || daily;
  const told = { 21: 't_tape', 31: 't_shell', 41: 't_seal', 42: 't_two', 51: 't_pips', 61: 't_tie' }[num];       // said under the block, so not said again in a note
  if (told && !daily) save.seen[told] = 1;
  hideToast();
  // a block may have others inside it: every shell is made now, so the count on the page is for the lot
  const specs = [spec];
  (spec.shells || []).forEach((d, i) => specs.push(Object.assign({}, spec, { shape: d[3] || 'box', X: d[0], Y: d[1], Z: d[2], shells: null, tapes: Math.min(spec.tapes | 0, 1), gates: Math.min(spec.gates | 0, 2), ties: Math.min(spec.ties | 0, 1), clocks: 0, seed: (spec.seed ^ Math.imul(i + 1, 0x9e3779b1)) >>> 0 })));
  const now = performance.now();
  run3 = { specs, gens: specs.map(generateSolid), k: 0 };
  ghost3 = null;
  glFree3();
  L = null; arrows = []; gates = []; occ = null;
  stage3(0, now, null);
  if (!S3.gold && $('tabK').textContent === 'Gold block') $('tabK').textContent = 'Block';
  const G = run3.gens[0], n = G.arrows.length;
  total = left = run3.gens.reduce((a, g) => a + g.arrows.length, 0); hearts = 3; mistakes = 0; moves = 0; lateList = []; combo = 0; lastGo = 0;
  over = false; hinted = false; banked = 0; playFrom = 0; hint = -1; winAt = -1; pressed = -1; marks = [];
  clearTimeout(holdT); if (pull) clearTimeout(pull.t); pull = null; bestPull = 0; $('pull').hidden = true;
  const run = spec.mono && save.mruns ? save.mruns[num] : null;       // a monument is picked up where it was left
  if (run && run.sig === S3.sig && Array.isArray(run.gone) && run.gone.length < n) {
    for (const i of run.gone) { const A = S3.arrows[i]; if (!A || A.state !== 'idle') continue; A.state = 'gone'; A.live = false; for (const c of A.cells) S3.occ[c] = -1; left--; S3.rem--; }
    mistakes = run.miss | 0; banked = run.ms | 0;
  }
  if (!calm) {                                          // it arrives with a quarter turn, which also shows that it turns
    const R1 = S3.R;
    S3.R = m3mul(rotY3(-1.25), R1);
    S3.anim = { t0: now + lead, dur: 1050, R0: S3.R, ax: [0, 1, 0], ang: 1.25, mode: 'out', Rt: R1 };
  }
  persist();
  measure();
  $('gl').hidden = !GL3; $('net').hidden = false;
  document.documentElement.classList.add('solid');
  fit3(); syncFit(); hud(); syncUndo(); kick(INTRO + 1500 + lead);
  if (S3.gold) {                                          // a gold block comes to rest with its gold arrow in view
    const Rt = S3.anim ? S3.anim.Rt : S3.R, V = nearestView3(Rt, v => { const q = spot3(S3.gold.target, v, true); return q && q.head; }) || nearestView3(Rt, v => !!spot3(S3.gold.target, v, true));
    if (V && V !== Rt) { if (S3.anim) { S3.anim.Rt = V; S3.anim.R0 = S3.R = m3mul(rotY3(-1.25), V); } else S3.R = V.slice(); }
  }
  if (S3.gold) toastOnce('gold3', 'A gold block: free the gold arrow in as few moves as you can. Everything else can stay.');
  else if (spec.mono) toastOnce('mono', 'A monument. Tap or pinch to zoom in, drag to turn it. Your place is kept if you leave.');
  else if (daily) {}
  else if (specs.length > 1 && !save.seen.t_shell) toastOnce('shell', 'There is another block inside this one. Clear the shell to get to it.');
  else if (G.gates.length && !save.seen.t_seal) toastOnce('seal', 'A red seal stops any arrow that would cross it. It lifts when the arrow carrying the same mark leaves.');
  else if (S3.arrows.some(A => A.timer > 0) && !save.seen.t_pips) toastOnce('pips', 'An arrow that carries pips must be gone within that many moves. Every arrow that leaves is one move.');
  else if (S3.arrows.some(A => A.two) && !save.seen.t_two) toastOnce('two', 'An arrow with a head at each end may leave by either one.');
  else if (G.taped) toastOnce('tape', 'Highlighted edges are taped down: an arrow that reaches one carries on round the corner.');
  else if (S3.ties && !save.seen.t_tie) toastOnce('tie', 'Two arrows tied with string leave together, so both need a clear way out.');
  else if (spec.dense) toastOnce('dense', 'A dense block: shorter arrows, and many more of them.');
  else if (!daily) toastOnce('tools', 'New: tools. The Lantern lights every arrow that can move, the Eraser lifts any one arrow off. Earn more with runs of ten and clean blocks.');
}
/* One shell of the block being played (0 is the outside). A block found inside another starts as its shell stood. */
let run3 = null, ghost3 = null;
function stage3(k, now, from) {
  const G = run3.gens[k], spec = run3.specs[k], n = G.arrows.length, num = blockNo, C = G.box.cells;
  S3 = { fx: [], sweep: {}, n: num, box: G.box, order: G.order, arrows: [], occ: new Int16Array(G.box.N).fill(-1), R: from ? from.R : homeFor3(spec.shape), anim: null, kick: null, vx: 0, vy: 0, drag: false, moveAt: 0, last: now, busy: false,
         s: 30, D: 30, cx: 0, cy: 0, persp: false, lw: LW, hk: 1, M: [], fz: [], marks: [], shake: null, zoom: 1, pp: 1, bornAt: now + (from ? 0 : lead), px: 0, py: 0, prev: null, pv: null, pvLast: null, taped: G.taped, dense: !!spec.dense, big: !!spec.mono, name: spec.name || '', zmax: 2.6, sig: 'm2:' + G.box.N + ':' + n, focus: null, redraw: true, tex: null, tiles: null, verts: [], net: null, air: true,
         rem: n, cap: from ? from.s : 0, gates: [], gateAt: new Int16Array(G.box.N).fill(-1) };
  S3.gates = (G.gates || []).map((g, gi) => { S3.gateAt[g.cell] = gi; return { cell: g.cell, key: g.key, sym: g.sym, f: C[g.cell].f, u: C[g.cell].u, v: C[g.cell].v, open: false, openAt: 0, hitAt: -1e9, live: true }; });
  S3.arrows = G.arrows.map((a, i) => {
    const sheets = new Set();
    for (const c of a.cells) { S3.occ[c] = i; sheets.add(C[c].f); }
    return { i, tie: a.tie >= 0 ? a.tie : -1, cells: a.cells.slice(), dir: a.dir, two: !!a.two, dir0: a.two ? a.dir0 : -1, timer: a.timer | 0, late: false, tickAt: -1e9, keyFor: -1, sym: -1, k: a.cells.length - 1, wk: weight3(a.cells.length - 1), state: 'idle',
             born: calm || n > 150 ? -1e9 : from ? now + 140 + (i / n) * 300 : now + 260 + lead + (i / n) * 460, rest: null, g0: null, way: null, sheets: [...sheets], live: true,
             t: 0, T: 1, D: 1, laneLen: 0, reach: 0, T1: 1, T2: 1, redAt: -1e9, hitAt: -1e9, pulseAt: -1e9 };
  });
  S3.gates.forEach((g, gi) => { const K = S3.arrows[g.key]; K.keyFor = gi; K.sym = g.sym; });
  for (const A of S3.arrows) A.rest = way3(A, null, false);
  S3.gold = G.target !== undefined && G.target >= 0 ? { target: G.target, par: G.par, plan: G.plan, taps: 0 } : null;      // a gold block: free that one arrow
  if (S3.gold) S3.arrows[G.target].gold = true;
  S3.ties = S3.arrows.some(A => A.tie >= 0);
  S3.clocks = S3.arrows.some(A => A.timer > 0); S3.hist = [];
  colourArrows3(S3.arrows, num | 0);
}
/* A shell is cleared: it comes apart, and what was inside is there. */
function shellOut3() {
  const T = S3, now = performance.now();
  T.zan = null; T.vx = T.vy = 0;
  T.fin = { kind: 'apart', shell: true, t0: now + (calm ? 0 : 300), dur: calm ? 1 : 520, z0: T.zoom, z1: T.zoom * 1.22, px0: T.px, py0: T.py, px1: T.px * 0.5, py1: T.py * 0.5 };
  buzz([10, 40, 16]);
  kick(1400);
}
function shellNext3(snap) {
  const old = S3, now = performance.now();
  ghost3 = snap ? { cv: snap, t0: now, cx: old.cx, cy: old.cy } : null;
  glFree3();
  run3.k++;
  stage3(run3.k, now, { R: old.anim && old.anim.Rt ? old.anim.Rt : old.R, s: old.s });
  hint = -1; pressed = -1;
  fit3(); syncFit(); hud(); kick(1600);
  if (S3.gates.length) toastOnce('seal', 'A red seal stops any arrow that would cross it. It lifts when the arrow carrying the same mark leaves.');
}
function glFree3() { if (S3 && S3.tiles && GL3) for (const t of S3.tiles) GL3.deleteTexture(t.tex); if (S3) S3.tiles = S3.tex = null; }
function closeSolid3() { glFree3(); run3 = null; ghost3 = null; $('gl').hidden = true; $('net').hidden = true; document.documentElement.classList.remove('solid'); }

/* ---------- where things are on screen ---------- */
function proj3(R, p) {                                  // a point of the solid -> [x, y, scale] on screen
  const T = S3, c = T.box.ctr, v = m3vec(R, [p[0] - c[0], p[1] - c[1], p[2] - c[2]]), w = T.persp ? (T.D - v[2]) / T.D : 1;
  return [T.cx + T.px + (T.s * T.zoom * T.pp * v[0]) / w, T.cy + T.py - (T.s * T.zoom * T.pp * v[1]) / w, 1 / w];
}
/* which cell of the surface is under a point on screen, seen with the block turned by R; -1 if none */
function cellAt3(R, px, py) {
  const T = S3, B = T.box, c = B.ctr, Rt = m3t(R);
  const x0 = (px - T.cx - T.px) / (T.s * T.zoom * T.pp), y0 = -(py - T.cy - T.py) / (T.s * T.zoom * T.pp);
  // the ray of sight through that point, taken into the solid's own space
  const o = T.persp ? m3vec(Rt, [0, 0, T.D]) : m3vec(Rt, [x0, y0, 1000]), d = T.persp ? m3vec(Rt, [x0, y0, -T.D]) : m3vec(Rt, [0, 0, -1]);
  let best = -1, bt = 1e9, bu = 0, bv = 0;
  for (const sh of B.sheets) {
    const a = sh.n >> 1, sg = sh.n & 1 ? -1 : 1;
    if (d[a] * sg > -1e-6) continue;                    // that sheet faces away
    const t = (sh.O[a] - c[a] - o[a]) / d[a];
    if (t <= 0 || t >= bt) continue;
    const u = o[sh.ua] + d[sh.ua] * t + c[sh.ua], v = o[sh.va] + d[sh.va] * t + c[sh.va];
    if (u < 0 || v < 0 || u >= sh.w || v >= sh.h) continue;
    const ci = sh.cells[Math.floor(v) * sh.w + Math.floor(u)];
    if (ci < 0) continue;
    best = ci; bt = t; bu = u; bv = v;
  }
  return best < 0 ? null : { cell: best, u: bu, v: bv };
}
function pick3(px, py, R) {
  const T = S3, B = T.box, hit = cellAt3(R || T.R, px, py);
  if (!hit) return -1;
  const sh = B.sheets[B.cells[hit.cell].f], cu = Math.floor(hit.u), cv = Math.floor(hit.v);
  let best = -1, bd = 0.85;
  for (let dv = -1; dv <= 1; dv++) for (let du = -1; du <= 1; du++) {
    const a = cu + du, b = cv + dv;
    if (a < 0 || b < 0 || a >= sh.w || b >= sh.h) continue;
    const ci = sh.cells[b * sh.w + a], i = ci < 0 ? -1 : T.occ[ci];
    if (i < 0 || T.arrows[i].state !== 'idle') continue;
    const d = Math.max(Math.abs(hit.u - a - 0.5), Math.abs(hit.v - b - 0.5));
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}
function underNet3(x, y) { const nv = $('net'); if (nv.hidden || nv.style.visibility === 'hidden') return false; const r = nv.getBoundingClientRect(); return x > r.left - 6 && x < r.right + 6 && y > r.top - 6 && y < r.bottom + 6; }
/* a point on screen where arrow i can be tapped with the block turned by R, or null if none of it shows */
function spot3(i, R, anywhere) {                       // anywhere: it need not be on screen, only facing us and not hidden
  const T = S3, A = T.arrows[i], C = T.box.cells;
  R = R || T.R;
  for (let j = A.cells.length - 1; j >= 0; j--) {
    const p = C[A.cells[j]].p, q = proj3(R, [p[0] / 2, p[1] / 2, p[2] / 2]), h = cellAt3(R, q[0], q[1]);
    if (h && h.cell === A.cells[j] && (anywhere || (q[0] > 8 && q[0] < W - 8 && q[1] > view.y0 && q[1] < view.y1 && !underNet3(q[0], q[1])))) return { x: q[0], y: q[1], head: j === A.cells.length - 1 };
  }
  return null;
}

/* ---------- zoom: two fingers pinch and carry the block; the fit button puts it back ---------- */
function clampPan3() {
  const T = S3, B = T.box, lim = T.zoom > 1.001 ? T.zoom * T.s * Math.hypot(B.X, B.Y, B.Z) * 0.6 : 0;
  T.px = clamp(T.px, -lim, lim); T.py = clamp(T.py, -lim, lim);
}
function pinch3(g, d, mx, my) {
  const T = S3, z = clamp((T.zoom * d) / g.d, 1, T.zmax), k = z / T.zoom;
  T.zan = null;
  T.px = mx - (g.mx - T.cx - T.px) * k - T.cx; T.py = my - (g.my - T.cy - T.py) * k - T.cy;   // what was under the fingers stays under them
  T.zoom = z; clampPan3(); syncFit(); netShow3();
}
function zoomEnd3() {
  const T = S3;
  if (T.zoom < 1.05) { T.zoom = 1; T.px = T.py = 0; }
  if (GL3) glRes3(false);                                // sharper ink for the new size, a few tiles a frame
  syncFit(); netShow3(); kick(0);
}
const netShow3 = () => { $('net').style.visibility = S3 && (S3.zoom > 1.05 || S3.fin) ? 'hidden' : ''; };
/* glide to zoom z; (x, y) on screen stays where it is, or with mid set ends up in the middle of the view */
function zoomAt3(x, y, z, mid) {
  const T = S3, k = (z = clamp(z, 1, T.zmax)) / T.zoom, tx = mid ? (view.x0 + view.x1) / 2 : x, ty = mid ? (view.y0 + view.y1) / 2 : y;
  T.zan = { t0: performance.now(), dur: 340, z0: T.zoom, z1: z, px0: T.px, py0: T.py, px1: z <= 1 ? 0 : tx - (x - T.cx - T.px) * k - T.cx, py1: z <= 1 ? 0 : ty - (y - T.cy - T.py) * k - T.cy };
  kick(700);
}
const small3 = () => !!(S3 && S3.big && S3.s * S3.zoom < 17);          // a monument seen whole: its arrows are too small to tap
function zoomTo3(z) { const T = S3; T.zoom = z; if (z <= 1) T.px = T.py = 0; clampPan3(); zoomEnd3(); }
/* While a finger rests on an arrow, its way out is dotted in: where it would go, not whether it can. */
function wayOut3(now) {
  const T = S3;
  if (pressed < 0 || now - pressAt < 150) { T.prev = null; return null; }
  const A = T.arrows[pressed];
  if (!A || A.state !== 'idle') { T.prev = null; return null; }
  if (!T.prev || T.prev.i !== pressed) {
    const ln = lane3(T.box, A.cells[A.k], A.dir);
    T.prev = { i: pressed, geo: ln ? cut3(way3(A, ln, true), A.k + 0.42 * T.hk + 0.12, A.k + ln.length + 0.5, A.wk) : null };
  }
  return T.prev.geo;
}

/* ---------- the end of a block: a box unfolds flat into the sheet it was folded from; any other shape comes apart ---------- */
const I3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
function finale3() {
  if (!calm) burst3(performance.now() + 140);
  const T = S3, B = T.box, now = performance.now(), base = T.anim && T.anim.Rt ? T.anim.Rt : T.R, vh = view.y1 - view.y0;
  T.vx = T.vy = 0; T.R = base; T.anim = null; T.zan = null;
  const box = B.sheets.length === 6 && B.N === 2 * (B.X * B.Y + B.Y * B.Z + B.X * B.Z);
  if (!GL3) { T.anim = { t0: now + 200, dur: 1500, R0: base, ax: [0, 1, 0], ang: TAU, mode: 'io', Rt: base }; return; }      // the plain renderer: a lap of honour
  if (box) {                                             // the net lies flat, its top to the front, sized to fit the page
    const w = (T.D - B.Z / 2) / T.D, z1 = Math.min(T.zoom, 1, (Math.min((W - 30) / (B.X + 2 * B.Z), (vh - 24) / (2 * B.Y + 2 * B.Z)) * w) / T.s);      // (it lies nearer the eye than the block's middle did)
    T.fin = { kind: 'unfold', t0: now + 260, dur: 1050, z0: T.zoom, z1, px0: T.px, py0: T.py, px1: 0, py1: -(T.s * z1 * B.Y * 0.5) / w - 6 };
    spinTo3(I3, now, 'io');
    if (T.anim) { T.anim.t0 = now + 260; T.anim.dur = 1050; }
  } else {
    T.fin = { kind: 'apart', t0: now + 260, dur: T.big ? 1500 : 1100, z0: T.zoom, z1: Math.min(T.zoom, 1) * (T.big ? 0.8 : 0.86), px0: T.px, py0: T.py, px1: 0, py1: 0 };
    T.anim = { t0: now + 200, dur: T.big ? 2100 : 1500, R0: base, ax: [0, 1, 0], ang: TAU, mode: 'io', Rt: base };
  }
  netShow3();
}
/* Where each sheet is at this moment of the finale, as a turn and a shift of its own; null before it starts. */
function finPose3(now) {
  const T = S3, F = T.fin;
  if (!F) return null;
  const p = clamp((now - F.t0) / F.dur, 0, 1);
  if (p <= 0) return null;
  const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2, B = T.box, out = [];
  T.zoom = F.z0 + (F.z1 - F.z0) * e; T.px = F.px0 + (F.px1 - F.px0) * e; T.py = F.py0 + (F.py1 - F.py0) * e;
  if (p < 1) T.busy = true;
  if (F.kind === 'unfold') {                             // the four sides swing up level with the top; the bottom follows the front round
    const hx = B.X / 2, hy = B.Y / 2, hz = B.Z / 2, a = (Math.PI / 2) * e;
    const hinge = (M, h) => { const r = m3vec(M, h); return { M, T: [h[0] - r[0], h[1] - r[1], h[2] - r[2]] }; };
    const front = hinge(rotX3(-a), [0, -hy, hz]);
    for (const sh of B.sheets) {
      const n = sh.n;
      if (n === 4) out.push({ M: I3, T: [0, 0, 0] });
      else if (n === 0) out.push(hinge(rotAxis3([0, 1, 0], -a), [hx, 0, hz]));
      else if (n === 1) out.push(hinge(rotAxis3([0, 1, 0], a), [-hx, 0, hz]));
      else if (n === 2) out.push(hinge(rotX3(a), [0, hy, hz]));
      else if (n === 3) out.push(front);
      else { const b1 = hinge(rotX3(-a), [0, -hy, -hz]), r = m3vec(front.M, b1.T); out.push({ M: m3mul(front.M, b1.M), T: [r[0] + front.T[0], r[1] + front.T[1], r[2] + front.T[2]] }); }
    }
  } else {                                               // every sheet moves off along the way it faces, no two quite the same distance
    const d = e * (F.shell ? 2.4 : T.big ? 1.7 : 0.95);
    B.sheets.forEach((sh, f) => { const n = AX3[sh.n], k = d * (1 + 0.4 * ((f * 7) % 5) / 4); out.push({ M: I3, T: [n[0] * k, n[1] * k, n[2] * k] }); });
  }
  return out;
}

/* ---------- rules ---------- */
/* An arrow's way out by its head, or with back by its other end. A closed seal in the way stops it as an arrow would (hit -2). */
function laneX3(A, back) {
  const T = S3, ln = laneOf3(T.box, T.occ, back ? { cells: A.cells.slice().reverse(), dir: A.dir0 } : A), lim = ln.hit >= 0 ? ln.clear : ln.lane.length;
  for (let j = 0; j < lim; j++) { const g = T.gateAt[ln.lane[j]]; if (g >= 0 && !T.gates[g].open) return { hit: -2, gate: g, clear: j, lane: ln.lane }; }
  return ln;
}
const exit3 = A => {
  const P = A.tie >= 0 ? S3.arrows[A.tie] : null;
  if (P && P.state === 'idle' && laneX3(P, false).hit !== -1) return -1;      // tied: its partner has to be free as well
  return laneX3(A, false).hit === -1 ? 0 : A.two && laneX3(A, true).hit === -1 ? 1 : -1;
};      // which end it can leave by: 0 head, 1 the other, -1 neither
const open3 = () => { const out = []; S3.arrows.forEach((A, i) => { if (A.state === 'idle' && exit3(A) >= 0) out.push(i); }); return out; };
function flip3(A) {                                      // a two-headed arrow turned end for end: what was its tail now leads
  A.cells.reverse(); const d = A.dir; A.dir = A.dir0; A.dir0 = d;
  A.rest = way3(A, null, false); A.g0 = null;
}
/* ---------- the feel of a move ---------- */
let fxSlow = 1;                                          // > 1 slows the block's effects down, for looking at them
const inkOf3 = A => (A.gold ? goldC() : theme.stripC[(A.ci | 0) % theme.stripC.length]);
// when the head of a leaving arrow crosses the edge of the block
function edgeAt3(A) {
  const Wy = A.way, off = Wy && Wy.fly > 0 ? Wy.S[Wy.fly - 1] - A.k : 0, x = Math.max(0, off) / A.D;
  return A.t + ((-0.16 + Math.sqrt(0.0256 + 3.36 * x)) / 1.68) * A.T;
}
function juice3(A, now, before, run) {
  const T = S3;
  // 1. ink flicked off the edge it leaves by
  const fb = A.way && A.way.flyB;
  if (fb) {
    const t0 = edgeAt3(A);
    T.fx.push({ kind: 'splash', P: fb.E.slice(), d: fb.d, n: fb.n, t0, col: rgb(inkOf3(A)), seed: A.i * 13 + moves, big: run >= 4 });
  }
  // 2. arrows this move has set free give a small nod, one after another
  if (before) {
    let k = 0;
    for (const j of open3()) if (!before.has(j) && j !== A.i) { T.arrows[j].pulseAt = now + A.T * 0.42 + 70 * k++; if (k >= 8) break; }
  }
  // 3. a side with nothing left on it gets a sweep of highlighter
  for (const f of A.sheets) {
    if (T.arrows.some(B => B !== A && (B.state === 'idle' || B.state === 'bump') && B.sheets.includes(f))) continue;
    T.sweep[f] = { t0: now + A.T * 0.55 };
  }
  // 4. the run counter, as on the pages
  streakFx(run + 1);
  if (T.fx.length > 30) T.fx.splice(0, T.fx.length - 30);
  kick(A.T + 900);
}
/* ---------- tools ---------- */
// the lantern: for a few seconds every arrow that can move right now is lit, on every side
function lantern3() {
  const T = S3, now = performance.now();
  if (!T || over || T.fin || !(save.tools.lantern > 0)) return;
  if (T.lamp && now < T.lamp.until) return;
  const set = new Set(open3());
  if (!set.size) { showToast('Nothing can move just now.', 2200); return; }
  save.tools.lantern--; persist();
  hinted = true; T.erasing = false;
  T.lamp = { t0: now, until: now + 6000, set };
  for (const i of set) T.arrows[i].lampAt = now;
  buzz(12); sfx.lift(0.12); syncTools(); kick(6800);
  setTimeout(() => { if (S3 === T) { for (const i of T.lamp ? T.lamp.set : []) T.arrows[i].lampAt = performance.now(); syncTools(); kick(800); } }, 6000);
}
function relight3(now) {                                  // after a move, what the lantern lights is brought up to date
  const T = S3, L3 = T.lamp;
  if (!L3 || now >= L3.until) return;
  const set = new Set(open3());
  for (const i of set) if (!L3.set.has(i)) T.arrows[i].lampAt = now;
  for (const i of L3.set) if (!set.has(i)) T.arrows[i].lampAt = now;
  L3.set = set;
}
// the eraser: armed, the next arrow touched is lifted off the block, wherever it is stuck
function eraserArm3() {
  const T = S3;
  if (!T || over || T.fin || !(save.tools.eraser > 0)) return;
  T.erasing = !T.erasing;
  if (T.erasing) { showToast('Tap any arrow to lift it off the block.', 3200); buzz(8); }
  else hideToast();
  syncTools();
}
// rewind: the last move is taken back; the arrows (both of a tied pair) come back where they were and the countdowns are as they were
function rewind3() {
  const T = S3, now = performance.now();
  if (!T || over || T.fin || !(save.tools.rewind > 0) || !T.hist || !T.hist.length) return;
  const e = T.hist.pop();
  save.tools.rewind--; persist();
  hinted = true; hint = -1; T.erasing = false; T.rewound = true;
  for (const i of e.ids) {
    const A = T.arrows[i];
    A.state = 'idle'; A.way = null; A.dw = null; A.born = calm ? -1e9 : now - INTRO * 0.3; A.live = true; A.pulseAt = now + 200;
    for (const c of A.cells) T.occ[c] = i;
    if (A.keyFor >= 0) { const g = T.gates[A.keyFor]; g.open = false; g.openAt = -1e9; }
    left++; T.rem++;
  }
  moves--; if (T.gold) T.gold.taps--;
  T.arrows.forEach((B, k) => { if (B.state === 'idle') { B.timer = e.timers[k]; B.late = e.late[k]; } });
  combo = 0; lastGo = 0; streakFx(0);
  T.fx = T.fx.filter(f => f.kind === 'burst');
  T.redraw = true;
  buzz([8, 30, 8]); sfx.lift(0.1);
  hud(); drawNet3(); relight3(now); syncTools(); kick(INTRO + 900);
}
function erase3(i, now) {
  const T = S3, A = T.arrows[i];
  if (T.gold && i === T.gold.target) { showToast('The gold arrow has to find its own way out.', 2600); return; }
  T.erasing = false;
  save.tools.eraser--; persist();
  if (A.tie >= 0) { T.arrows[A.tie].tie = -1; if (T.tex) T.tex[T.box.cells[A.cells[0]].f].dirty = true; A.tie = -1; }      // its string is cut
  hinted = true; hint = -1;
  for (const c of A.cells) T.occ[c] = -1;
  A.state = 'lift'; A.t = now; A.T = calm ? 1 : 560;
  left--; moves++; T.rem--;
  if (T.gold) T.gold.taps++;
  if (A.keyFor >= 0) { const g = T.gates[A.keyFor]; g.open = true; g.openAt = now + 200; sfx.lift(0.2); }
  A.timer = 0; A.late = false;
  if (!calm) {
    const mid = A.rest.P[Math.min(A.rest.P.length - 1, A.k)], C = T.box.cells[A.cells[A.k >> 1]], n = C.n;
    T.fx.push({ kind: 'crumbs', P: (A.rest.P[A.k] ? A.rest.P[A.k >> 1] || mid : mid).slice(), n, t0: now, col: rgb(inkOf3(A)), seed: i * 17 + moves });
  }
  buzz([10, 30, 10]); sfx.lift(0.1);
  hud(); drawNet3(); relight3(now); syncTools();
  if (T.big && left > 0) saveMono3();
  if (left === 0 || (T.gold && i === T.gold.target)) finish();
  else if (T.rem === 0) shellOut3();
  kick(1400);
}
/* the finished block goes up in a burst of its own inks */
function burst3(now) {
  const T = S3, cols = [...new Set(T.arrows.map(A => rgb(inkOf3(A))))];
  T.fx.push({ kind: 'burst', t0: now, cols: cols.length ? cols : [theme.ink], seed: (T.n | 0) * 31 + 7, n: T.big ? 90 : 64 });
  kick(1700 * fxSlow);
}
/* the splashes and bursts, drawn flat over the block; returns true while any is still going */
function drawFx3(c, R, now) {
  const T = S3;
  if (!T || !T.fx || !T.fx.length) return false;
  let live = false;
  const s = T.s * T.zoom * T.pp;
  for (const f of T.fx) {
    if (f.kind === 'splash') {
      const e = (now - f.t0) / (560 * fxSlow);
      if (e >= 1) continue;
      live = true;
      if (e < 0) continue;
      if (m3vec(R, AX3[f.n])[2] < -0.1) continue;                 // left from a side turned away
      const d = AX3[f.d], n = AX3[f.n], w = [0, 0, 0];
      w[3 - (f.d >> 1) - (f.n >> 1)] = 1;
      const q = 1 - Math.pow(1 - e, 3), fade = 1 - e * e, k = f.big ? 1.35 : 1;
      let r = f.seed * 9301 + 49297;
      const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
      c.fillStyle = f.col;
      const o = proj3(R, f.P);
      c.globalAlpha = 0.7 * (1 - e) * (1 - e);                   // a drop where it broke off
      c.beginPath(); c.arc(o[0] + T.ox, o[1] + T.oy, (0.09 + 0.07 * q) * k * s * o[2], 0, TAU); c.fill();
      c.globalAlpha = 0.9 * fade; c.beginPath();
      const m = f.big ? 10 : 7;
      for (let i = 0; i < m; i++) {
        const go = (0.45 + rnd() * 1.2) * q * k, up = (rnd() * 0.9) * go - 1.1 * e * e * k, side = (rnd() - 0.5) * 1.1 * go;
        const P = [f.P[0] + d[0] * go + n[0] * up + w[0] * side, f.P[1] + d[1] * go + n[1] * up + w[1] * side, f.P[2] + d[2] * go + n[2] * up + w[2] * side];
        const p = proj3(R, P), rad = (0.05 + rnd() * 0.08) * k * (1 - 0.6 * e) * s * p[2];
        c.moveTo(p[0] + T.ox + rad, p[1] + T.oy); c.arc(p[0] + T.ox, p[1] + T.oy, rad, 0, TAU);
      }
      c.fill();
    } else if (f.kind === 'crumbs') {                        // eraser crumbs, brushed up off the paper
      const e = (now - f.t0) / (650 * fxSlow);
      if (e >= 1) continue;
      live = true;
      if (e < 0 || m3vec(R, AX3[f.n])[2] < -0.1) continue;
      const n = AX3[f.n], q = 1 - Math.pow(1 - e, 2);
      let r = f.seed * 9301 + 49297;
      const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
      for (let i = 0; i < 12; i++) {
        const a = rnd() * TAU, go = (0.3 + rnd() * 1.1) * q, rise = (0.4 + rnd() * 0.9) * q - 0.9 * e * e;
        const t1 = [n[1], n[2], n[0]], t2 = [n[2], n[0], n[1]];
        const P = [0, 1, 2].map(k => f.P[k] + Math.cos(a) * go * t1[k] + Math.sin(a) * go * t2[k] + rise * n[k]);
        const p = proj3(R, P), rad = (0.045 + rnd() * 0.06) * s * p[2] * (1 - 0.5 * e);
        c.globalAlpha = 0.85 * (1 - e); c.fillStyle = i % 3 ? 'rgb(232,154,160)' : f.col;
        c.beginPath(); c.ellipse(p[0] + T.ox, p[1] + T.oy, rad * 1.5, rad, a, 0, TAU); c.fill();
      }
    } else if (f.kind === 'burst') {
      const t = (now - f.t0) / (1000 * fxSlow);
      if (t >= 1.5) continue;
      live = true;
      if (t < 0) continue;
      const cx = T.cx + T.px, cy = T.cy + T.py, R0 = Math.max(40, Math.min(W, view.y1 - view.y0) * 0.18);
      let r = f.seed * 9301 + 49297;
      const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
      for (let i = 0; i < f.n; i++) {
        const a = rnd() * TAU, v = 150 + rnd() * 330, rad = 3 + rnd() * 5.5, born = rnd() * 0.15, col = f.cols[i % f.cols.length];
        const tt = t - born;
        if (tt <= 0) continue;
        const x = cx + Math.cos(a) * (R0 * 0.5 + v * tt * (1 - 0.3 * tt)), y = cy + Math.sin(a) * (R0 * 0.5 + v * tt * (1 - 0.3 * tt)) + 260 * tt * tt;
        c.globalAlpha = clamp(1.4 - tt, 0, 1) * 0.95; c.fillStyle = col;
        c.beginPath(); c.arc(x, y, rad * (1 - 0.3 * tt), 0, TAU); c.fill();
      }
    }
  }
  c.globalAlpha = 1;
  if (!live) T.fx = [];
  return live;
}
function knock3(dir, amp, now) {                        // the block rocks about the axis lying across a push
  const T = S3, v = m3vec(T.R, AX3[dir]), m = Math.hypot(v[0], v[1]);
  if (m < 0.05) return;
  T.kick = { t0: now, ax: [-v[1] / m, v[0] / m, 0], amp };
}
function tap3(i, x, y) {
  const T = S3, A = T.arrows[i];
  if (over || !A || A.state !== 'idle' || T.fin) return;
  const now = performance.now();
  if (!playFrom) playFrom = now;
  if (T.erasing) { erase3(i, now); return; }
  if (hint === i) hint = -1;
  if (!$('toast').hidden && now - toastAt > 1600) hideToast();
  if (A.two) {                                           // two heads: it goes by the end that was touched if that is free, else by the other if that is
    let want = 0;
    if (x !== undefined) { const h = cellAt3(T.R, x, y), j = h ? A.cells.indexOf(h.cell) : -1; if (j >= 0 && j < A.cells.length / 2) want = 1; }
    const f0 = laneX3(A, false).hit === -1, f1 = laneX3(A, true).hit === -1;
    if (want ? f1 || !f0 : !f0 && f1) flip3(A);
  }
  const ln = laneX3(A, false), P = A.tie >= 0 && T.arrows[A.tie].state === 'idle' ? T.arrows[A.tie] : null;
  if (ln.hit !== -1) { bump3(A, ln, now); return; }
  if (P) {                                               // tied: the other one has to have a way out too, or neither goes
    const lp = laneX3(P, false);
    if (lp.hit !== -1) { A.pulseAt = now; bump3(P, lp, now); toastOnce('tied', 'Tied arrows leave together: both need a clear way out.'); return; }
  }
  go3(A, ln, now, P);
}
function bump3(A, ln, now) {
  const T = S3;
  {
    mistakes++; combo = 0; lastGo = 0; streakFx(0);
    A.way = way3(A, ln.lane.slice(0, ln.clear + 1), false);
    A.reach = ln.clear + (ln.hit === -2 ? 0.3 : 0.46);
    A.T1 = calm ? 1 : clamp(70 + A.reach * 30, 90, 300); A.T2 = calm ? 1 : 300;
    A.t = now; A.state = 'bump'; A.redAt = now + A.T1 - 40;
    if (ln.hit === -2) { T.gates[ln.gate].hitAt = now + A.T1; toastOnce('seal', 'A red seal stops any arrow that would cross it. It lifts when the arrow carrying the same mark leaves.'); }
    else T.arrows[ln.hit].hitAt = now + A.T1;
    const g = cut3(A.way, A.reach, A.k + A.reach + 0.5, A.wk), v = m3vec(T.R, AX3[A.dir]), vm = Math.hypot(v[0], v[1]) || 1;
    if (g) T.marks.push({ f: g.head.f, x: g.head.x, y: g.head.y, t: now + A.T1 });        // a red-pen cross where it hit
    T.shake = { t: now + A.T1, x: v[0] / vm, y: -v[1] / vm };
    knock3(A.dir, 0.05, now + A.T1);
    sfx.thud(A.T1 / 1000);
    const my = epoch;
    let dead = false;
    if (save.hearts && !T.big) { hearts--; dead = hearts <= 0; }
    setTimeout(() => { if (my !== epoch) return; buzz(dead ? [30, 50, 70] : 28); hud(true); }, A.T1);
    if (dead) lose(A.T1 + 560);
    if (T.big) saveMono3();
    kick(A.T1 + A.T2 + 800);
  }
}
function send3(A, ln, now) {                             // one arrow off along its way out
  const T = S3;
  for (const c of A.cells) T.occ[c] = -1;
  A.way = way3(A, ln.lane, true);
  A.laneLen = ln.lane.length;
  A.D = A.k + A.laneLen + 0.5 + FLY3;
  A.T = calm ? 1 : clamp(190 + A.D * 19, 260, 760);
  A.t = now; A.state = 'out';
  if (A.keyFor >= 0) { const g = T.gates[A.keyFor]; g.open = true; g.openAt = now + 140; sfx.lift(0.14); }      // its seal lifts
  if (A.tie >= 0 && T.tex) T.tex[T.box.cells[A.cells[0]].f].dirty = true;          // the string goes with them
}
function go3(A, ln, now, P) {
  const T = S3, i = A.i;
  const freeBefore = calm ? null : new Set(open3());       // to see which arrows this move sets free
  const lp = P ? laneX3(P, false) : null;
  T.hist.push({ ids: P ? [A.i, P.i] : [A.i], timers: T.arrows.map(B => B.timer), late: T.arrows.map(B => B.late), combo, lastGo });
  if (T.hist.length > 40) T.hist.shift();
  send3(A, ln, now);
  if (P) { send3(P, lp, now + 50); left--; T.rem--; }    // a tied pair goes as one move
  left--; moves++; T.rem--;
  if (T.gold) T.gold.taps++;
  if (!T.kick) knock3(A.dir, -0.013, now + 60);         // the faintest recoil as it goes
  combo = now - lastGo < 1500 ? combo + 1 : 0; lastGo = now;
  sfx.go(combo); buzz(10);
  if (!calm) { juice3(A, now, freeBefore, combo); if (P) juice3(P, now + 50, null, combo); }
  if (combo + 1 >= 10 && (combo + 1) % 10 === 0) giveTool('lantern', 1);     // every ten in a row earns a lantern
  let late = 0, close = false;                           // every arrow that leaves is a move off each countdown
  A.timer = 0;
  if (P) P.timer = 0;
  for (const B of T.arrows) {
    if (B.timer <= 0 || B.state === 'out' || B.state === 'gone') continue;
    B.timer--; B.tickAt = now;
    if (B.timer === 0) { late++; B.late = true; B.redAt = now + 60; } else if (B.timer <= 2) close = true;
  }
  let dead = false;
  if (late) {
    mistakes += late; combo = 0; lastGo = 0;
    sfx.late(); buzz([40, 40, 40]);
    if (save.hearts && !T.big) { hearts = Math.max(0, hearts - late); dead = hearts <= 0; }
    toastOnce('late', 'Too late. That countdown ran out.');
  } else if (close) sfx.tick();
  hud(late > 0);
  drawNet3();
  relight3(now); syncTools();
  if (T.big && left > 0) saveMono3();
  if (dead && left > 0) lose(700);
  else if (left === 0 || (T.gold && i === T.gold.target)) finish();
  else if (T.rem === 0) shellOut3();
  kick(A.T + 700);
}
function saveMono3() {
  const T = S3, gone = [];
  T.arrows.forEach((A, i) => { if (A.state === 'out' || A.state === 'gone' || A.state === 'lift') gone.push(i); });
  if (!save.mruns || typeof save.mruns !== 'object') save.mruns = {};
  save.mruns[blockNo] = { sig: T.sig, gone, total: T.arrows.length, miss: mistakes, ms: Math.round(playMs()) };
  persist();
}
function hint3() {
  const T = S3;
  if (over) return;
  audio();
  let a = -1;
  for (const i of T.gold ? T.gold.plan : T.order) if (T.arrows[i].state === 'idle') { a = i; break; }
  if (a < 0) return;
  if (exit3(T.arrows[a]) < 0) { a = open3()[0]; if (a === undefined) return; }
  const now = performance.now(), Rnow = T.anim && T.anim.Rt ? T.anim.Rt : T.R, zoomed = T.zoom > 1.05;
  if ((T.big || zoomed) && !T.gold) {                   // on a big block, one that is already in front of you if there is one
    const mx = (view.x0 + view.x1) / 2, my = (view.y0 + view.y1) / 2;
    let best = -1, bd = 1e9;
    for (const i of open3()) { const q = spot3(i, Rnow); if (q && q.head) { const d = Math.hypot(q.x - mx, q.y - my); if (d < bd) { bd = d; best = i; } } }
    if (best >= 0) a = best;
  }
  hint = a; hintFrom = now; buzz(8);
  // if it cannot be seen from here, the block turns to the nearest view that shows it, its head for preference; zoomed in, it is then slid to the middle
  let sp = spot3(a, Rnow, zoomed), Rto = Rnow;
  if (!sp || !sp.head) {
    const V = nearestView3(Rnow, v => { const s = spot3(a, v, zoomed); return s && s.head; }) || nearestView3(Rnow, v => !!spot3(a, v, zoomed));
    if (V && V !== Rnow && (near3(V, Rnow) < 2.999 || !sp)) { spinTo3(V, now, 'io'); hintFrom = now + (calm ? 0 : T.anim ? T.anim.dur * 0.7 : 0); Rto = V; }
  }
  if (zoomed || small3()) {
    sp = spot3(a, Rto, true);
    const z = small3() ? 27 / T.s : T.zoom;
    if (sp && (z !== T.zoom || sp.x < 40 || sp.x > W - 40 || sp.y < view.y0 + 40 || sp.y > view.y1 - 40 || Rto !== Rnow)) zoomAt3(sp.x, sp.y, z, true);
  }
  kick(3800);
}
/* Zoomed in, the block turns about whatever is in the middle of the screen, so the part being looked at stays put. */
function focus3() {
  const T = S3;
  T.focus = null;
  if (T.zoom < 1.2) return;
  const x = (view.x0 + view.x1) / 2, y = (view.y0 + view.y1) / 2, h = cellAt3(T.R, x, y);
  if (!h) return;
  const sh = T.box.sheets[T.box.cells[h.cell].f], P = [sh.O[0], sh.O[1], sh.O[2]];
  P[sh.ua] += h.u; P[sh.va] += h.v;
  T.focus = { P, x, y };
}
function turn3(dx, dy, now) {
  const T = S3, dt = Math.max(4, now - T.moveAt);
  T.anim = null;
  T.R = ortho3(m3mul(m3mul(rotY3(dx * TURN3), rotX3(dy * TURN3)), T.R));
  if (T.focus) { const q = proj3(T.R, T.focus.P); T.px += T.focus.x - q[0]; T.py += T.focus.y - q[1]; }
  const k = dt > 120 ? 1 : 0.55;                         // a fresh drag forgets the old speed
  T.vx += ((dx * TURN3) / dt - T.vx) * k; T.vy += ((dy * TURN3) / dt - T.vy) * k;
  T.moveAt = now;
}
function release3() {                                    // let go: the block stays exactly where it was put; only a real flick carries on a little
  const T = S3, now = performance.now(), v = Math.hypot(T.vx, T.vy), FLICK = 0.0038;
  T.drag = false;
  if (now - T.moveAt > 70 || v < FLICK) T.vx = T.vy = 0;
  else { const k = (Math.min(v, 0.014) - FLICK) / v; T.vx *= k; T.vy *= k; }      // and never more than about a quarter turn
  T.last = now;
  drawNet3(); kick(700);
}
function viewTo3(n) {                                    // bring one side to the front
  const T = S3, now = performance.now(), Rnow = T.anim && T.anim.Rt ? T.anim.Rt : T.R;
  const V = nearestView3(Rnow, v => m3vec(v, AX3[n])[2] > 0.6);
  if (V) { spinTo3(V, now, 'io'); kick(900); }
}

/* ---------- how each arrow looks this frame ---------- */
function look3(A, idx, now) {
  if (A.state === 'gone') { A.live = false; return null; }
  let off = 0, grow = 1, lw = S3.lw * A.wk, col = A.gold ? goldC() : theme.stripC[(A.ci | 0) % theme.stripC.length],      // each arrow in its own ink
      glow = 0, alpha = 1, stopped = 0, live = false, air = 0;
  if (A.state === 'idle') {
    const e = now - A.born;
    if (e < 0) { A.live = true; return null; }
    if (e < INTRO) { const q = e / INTRO; grow = 1 - Math.pow(1 - q, 3); live = true; }
  } else if (A.state === 'out') {
    const p = (now - A.t) / A.T;
    if (p >= 1) { A.state = 'gone'; A.way = null; A.live = false; return null; }
    off = A.D * (0.16 * p + 0.84 * p * p);
    const clear = A.k + A.laneLen + 0.5;                              // from here on its tail is off the block too
    air = Math.max(0, off + A.k - A.laneLen - 0.5);                   // how far its head is past the edge
    if (off > clear) alpha = clamp(1 - (off - clear) / (FLY3 * 0.9), 0, 1);
    live = true;
  } else if (A.state === 'lift') {                        // rubbed out: it swells a little and fades from the paper
    const p = (now - A.t) / A.T;
    if (p >= 1) { A.state = 'gone'; A.live = false; return null; }
    alpha = 1 - p * p; lw *= 1 + 0.5 * p; live = true;
  } else if (A.state === 'bump') {
    const e = now - A.t;
    if (e < A.T1) { const q = e / A.T1; off = A.reach * q * q; }
    else if (e < A.T1 + A.T2) { const q = (e - A.T1) / A.T2, r = 1 - q; off = Math.max(0, A.reach * r * r * r + 0.07 * Math.sin(q * TAU * 2) * r); }
    else { A.state = 'idle'; A.way = null; }
    live = true;
  }
  const nod = now - A.pulseAt;                           // set free by the last move: it swells once
  if (nod >= 0 && nod < 520) { lw *= 1 + 0.6 * Math.sin((Math.PI * nod) / 520); live = true; } else if (nod < 0 && nod > -900) live = true;
  const red = now - A.redAt;
  if (red >= 0 && red < 700) { stopped = red < 420 ? 1 : 1 - (red - 420) / 280; live = true; }
  const hit = now - A.hitAt;
  if (hit >= 0 && hit < 360) { const f = Math.sin((Math.PI * hit) / 360); lw *= 1 + 0.55 * f; stopped = Math.max(stopped, 0.7 * f); live = true; }
  else if (hit < 0 && hit > -400) live = true;
  if (stopped > 0) col = blend(col, RED, stopped);
  if (A.timer > 0 || A.late) { const tk = now - A.tickAt; if (tk > -30 && tk < 280) live = true; }
  if (idx === hint) { live = true; if (now >= hintFrom) glow = 0.6 + 0.4 * Math.sin((now - hintFrom) / 130); }
  const lamp = S3.lamp;
  if (lamp && A.state === 'idle' && now < lamp.until + 120) {          // in the lantern's light: a steady wash of highlighter
    if (lamp.set.has(idx)) glow = Math.max(glow, 0.62 * clamp((now - lamp.t0) / 260, 0, 1) * clamp((lamp.until - now) / 500, 0, 1));
    if (now - (A.lampAt || -1e9) < 280 || now - lamp.t0 < 300 || lamp.until - now < 520) live = true;
  }
  if (idx === pressed) { lw *= 1.4; live = true; }
  A.live = live;
  let geo;
  if (A.state === 'idle' && grow === 1) geo = A.g0 || (A.g0 = cut3(A.rest, 0, A.k, A.wk));
  else geo = cut3(A.way || A.rest, off, off + A.k * grow, A.wk);
  if (!geo || alpha <= 0) return null;
  const fx = A.fx || (A.fx = {});
  if (PEN.finish) lw = SW3(A.wk) * (0.88 + 0.12 * (lw / (S3.lw * A.wk)));       // a strip only thickens a touch when pressed or knocked
  fx.A = A; fx.geo = geo; fx.col = rgb(col); fx.colA = col; fx.gold = !!A.gold; fx.lw = lw; fx.glow = glow; fx.alpha = alpha; fx.air = air;
  fx.fly = geo.head.fly;
  return fx;
}
function hull2(pts) {                                    // convex outline of a few points, for the block's shadow
  const P = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
  for (const p of P) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  lo.pop(); up.pop();
  return lo.concat(up);
}
/* everything inked on one sheet, in that sheet's own flat coordinates */
function inkSheet3(c, f, list, now, clip, part) {
  const T = S3, sh = T.box.sheets[f], r0 = clamp(1.3 / (T.s * T.zoom), 0.042, 0.085);
  const u0 = part ? part.u0 : 0, v0 = part ? part.v0 : 0, u1 = part ? part.u1 : sh.w, v1 = part ? part.v1 : sh.h;       // a tile of the sheet, or all of it
  c.lineCap = 'round'; c.lineJoin = 'round';
  if (T.taped) {                                          // highlighter along every taped edge of this sheet
    const B = T.box, tw = 0.15, up = sh.ua * 2, vp = sh.va * 2;
    c.fillStyle = HI_CSS; c.globalAlpha = theme.dark ? 0.8 : 0.92; c.beginPath();
    for (let v = v0; v < v1; v++) for (let u = u0; u < u1; u++) {
      const ci = sh.cells[v * sh.w + u];
      if (ci < 0) continue;
      if (B.tape[ci * 6 + up]) c.rect(u + 1 - tw, v, tw, 1);
      if (B.tape[ci * 6 + up + 1]) c.rect(u, v, tw, 1);
      if (B.tape[ci * 6 + vp]) c.rect(u, v + 1 - tw, 1, tw);
      if (B.tape[ci * 6 + vp + 1]) c.rect(u, v, 1, tw);
    }
    c.fill(); c.globalAlpha = 1;
  }
  if (theme.grid) {                                       // squared paper: a fine line round every cell
    c.strokeStyle = rgb(theme.dotC); c.globalAlpha = 0.55; c.lineWidth = Math.max(0.022, 0.9 / (T.s * T.zoom)); c.beginPath();
    for (let v = v0; v < v1; v++) for (let u = u0; u < u1; u++) if (sh.cells[v * sh.w + u] >= 0) c.rect(u, v, 1, 1);
    c.stroke(); c.globalAlpha = 1;
  } else if (!PEN.finish) {
    c.fillStyle = rgb(theme.dotC); c.beginPath();
    for (let v = v0; v < v1; v++) for (let u = u0; u < u1; u++) if (sh.cells[v * sh.w + u] >= 0) { c.moveTo(u + 0.5 + r0, v + 0.5); c.arc(u + 0.5, v + 0.5, r0, 0, TAU); }
    c.fill();
  }
  for (const g of T.gates) {                              // seals: a red wafer with its mark cut out of it
    if (g.f !== f || g.u < u0 || g.u >= u1 || g.v < v0 || g.v >= v1) continue;
    const fade = g.open ? clamp((now - g.openAt) / 300, 0, 1) : 0;
    if (fade >= 1) continue;
    const hit = now - g.hitAt, pulse = hit >= 0 && hit < 360 ? Math.sin((Math.PI * hit) / 360) : 0;
    const x = g.u + 0.5, y = g.v + 0.5, r = 0.34 * (1 + 0.18 * pulse) * (1 + 0.4 * fade), paper = rgb(theme.boardC);
    c.globalAlpha = 1 - fade;
    c.fillStyle = rgb(RED); c.beginPath();
    for (let k = 0; k <= 64; k++) { const a = (k / 64) * TAU, rr = r * (1 + 0.04 * Math.cos(a * 10)); c[k ? 'lineTo' : 'moveTo'](x + rr * Math.cos(a), y + rr * Math.sin(a)); }
    c.fill();
    c.fillStyle = paper; drawSym(c, x, y, g.sym, r * 0.52);
    c.globalAlpha = 1;
  }
  if (clip) { c.save(); c.beginPath(); c.rect(0, 0, sh.w, sh.h); c.clip(); }
  const strip = !!PEN.finish, fold = 'rgba(255,255,255,' + (theme.dark ? 0.2 : 0.3) + ')';
  for (const g of list) {
    const head = !g.geo.head.fly && g.geo.head.f === f ? g.geo.head.path : null, d = g.geo.dot, tail = !d.fly && d.f === f ? d : null;
    if (strip) {                                          // each strip lies on the sheet with a little shadow under it, as on the pages
      c.save(); c.translate(0.025, 0.04); c.globalAlpha = g.alpha; c.strokeStyle = c.fillStyle = theme.shadow; c.lineWidth = g.lw;
      for (const r of g.geo.runs) if (!r.fly && r.f === f) c.stroke(r.path);
      if (head) c.fill(head);
      if (tail) { c.fill(tail.path); if (tail.back) c.fill(tail.back); }
      c.restore();
    }
    for (const r of g.geo.runs) {
      if (r.fly || r.f !== f) continue;
      if (g.glow > 0) { c.globalAlpha = (0.55 + 0.35 * g.glow) * g.alpha; c.strokeStyle = HI_CSS; c.lineWidth = strip ? g.lw + 0.3 : Math.max(0.42, T.lw * 3.6); c.stroke(r.path); }
      if (g.gold && !strip) { c.globalAlpha = (theme.dark ? 0.3 : 0.24) * g.alpha; c.strokeStyle = rgb(goldC()); c.lineWidth = Math.max(g.lw * 3.4, 0.5); c.stroke(r.path); }
      c.globalAlpha = g.alpha; c.strokeStyle = g.col; c.lineWidth = g.lw; c.stroke(r.path);
      if (strip) { c.strokeStyle = fold; c.lineWidth = 0.035; c.stroke(r.path); }
    }
  }
  if (clip) c.restore();
  for (const g of list) {
    c.globalAlpha = g.alpha; c.fillStyle = c.strokeStyle = g.col;
    if (!g.geo.head.fly && g.geo.head.f === f) { c.lineWidth = 0.035 * T.hk; c.fill(g.geo.head.path); c.stroke(g.geo.head.path); }
    const d = g.geo.dot, A = g.A;
    if (d.fly || d.f !== f) continue;
    if (d.back) { c.lineWidth = 0.035 * T.hk; c.fill(d.back); c.stroke(d.back); }                 // two heads
    else if (A.keyFor >= 0) { const kr = 0.25 * Math.max(T.hk, 0.8); c.fillStyle = rgb(theme.boardC); drawSym(c, d.x, d.y, A.sym, kr * 1.3); c.fillStyle = rgb(RED); drawSym(c, d.x, d.y, A.sym, kr); }      // a key: its seal's mark, in the seal's red, with a little paper round it
    else if (A.timer > 0 || A.late) pips3(c, d.x, d.y, A, now);
    else if (A.gold) { const st = new Path2D(); starInto(st, d.x, d.y, strip ? g.lw * 0.42 : 0.27 * Math.max(T.hk, 0.8)); if (strip) { c.fill(d.path); c.fillStyle = 'rgba(255,255,255,0.94)'; } c.fill(st); }
    else c.fill(d.path);
  }
  if (T.ties) for (const A of T.arrows) {                 // tied pairs: a loop of twine from tail to tail
    if (A.tie < A.i || (A.state !== 'idle' && A.state !== 'bump')) continue;
    const Bt = T.arrows[A.tie];
    if (Bt.state !== 'idle' && Bt.state !== 'bump') continue;
    const ga = A.g0 || (A.g0 = cut3(A.rest, 0, A.k, A.wk)), gb = Bt.g0 || (Bt.g0 = cut3(Bt.rest, 0, Bt.k, Bt.wk));
    if (!ga || !gb || ga.dot.f !== f || gb.dot.f !== f) continue;
    const x1 = ga.dot.x, y1 = ga.dot.y, x2 = gb.dot.x, y2 = gb.dot.y, mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1, L2 = Math.hypot(dx, dy) || 1;
    const sag = 0.32 + 0.06 * L2, cx = mx - (dy / L2) * sag, cy = my + (dx / L2) * sag;
    const tw = theme.dark ? 'rgb(230,196,140)' : 'rgb(132,88,44)';
    c.globalAlpha = 1; c.strokeStyle = tw; c.lineCap = 'round';
    c.strokeStyle = theme.dark ? 'rgba(0,0,0,0.4)' : 'rgba(58,40,16,0.22)'; c.lineWidth = Math.max(0.15, T.lw * 1.15);      // its shadow
    c.beginPath(); c.moveTo(x1 + 0.03, y1 + 0.05); c.quadraticCurveTo(cx + 0.03, cy + 0.05, x2 + 0.03, y2 + 0.05); c.stroke();
    c.strokeStyle = tw; c.lineWidth = Math.max(0.12, T.lw * 0.9);
    c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo(cx, cy, x2, y2); c.stroke();
    c.setLineDash([0.07, 0.11]); c.strokeStyle = theme.dark ? 'rgba(0,0,0,0.35)' : 'rgba(255,255,255,0.55)'; c.lineWidth = Math.max(0.03, T.lw * 0.22);
    c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo(cx, cy, x2, y2); c.stroke(); c.setLineDash([]);
    c.fillStyle = tw;
    for (const [x, y] of [[x1, y1], [x2, y2]]) { c.beginPath(); c.arc(x, y, Math.max(0.15, T.lw * 1.2), 0, TAU); c.fill(); }      // the knots
  }
  if (T.pv) for (const r of T.pv.runs) {                  // the pressed arrow's way out, as a row of dots
    if (r.fly || r.f !== f) continue;
    if (!clip) { c.globalCompositeOperation = 'destination-out'; c.lineWidth = strip ? 0.52 : T.lw * 2.6; c.stroke(r.path); c.globalCompositeOperation = 'source-over'; }
    c.setLineDash([0.001, 0.27]); c.strokeStyle = theme.ink; c.globalAlpha = 0.9; c.lineWidth = Math.max(0.085, T.lw * 0.95); c.stroke(r.path); c.setLineDash([]);
  }
  c.globalAlpha = 1;
  c.strokeStyle = rgb(RED); c.lineWidth = Math.max(0.05, T.lw * 0.6);
  for (const m of T.marks) {
    const e = now - m.t;
    if (m.f !== f || e < 0 || e > 760) continue;
    const r = 0.14 * T.hk * Math.min(1, 0.4 + e / 90);
    c.globalAlpha = e < 480 ? 1 : 1 - (e - 480) / 280;
    c.beginPath(); c.moveTo(m.x - r, m.y - r); c.lineTo(m.x + r, m.y + r); c.moveTo(m.x + r, m.y - r); c.lineTo(m.x - r, m.y + r); c.stroke();
  }
  c.globalAlpha = 1;
  const sw = T.sweep && T.sweep[f];
  if (sw) {                                               // this side is clear: a stroke of highlighter goes across it
    const e = (now - sw.t0) / (650 * fxSlow), D = sh.w + sh.h;
    if (e > 0 && e < 1) {
      const pos = (-0.15 + 1.3 * e) * D, g = c.createLinearGradient(pos / 2 - 1.6, pos / 2 - 1.6, pos / 2 + 1.6, pos / 2 + 1.6);
      g.addColorStop(0, 'rgba(255,226,90,0)'); g.addColorStop(0.5, theme.dark ? 'rgba(255,226,90,0.42)' : 'rgba(255,226,90,0.7)'); g.addColorStop(1, 'rgba(255,226,90,0)');
      c.fillStyle = g; c.fillRect(u0, v0, u1 - u0, v1 - v0);
    }
  }
}
/* A countdown is a counter at the arrow's tail with a pip for every move it has left: readable whichever way up the block is. */
const PIPS3 = [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
  [[-1, -1], [1, -1], [-1, 0], [0, 0], [1, 0], [-1, 1], [1, 1]], [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]], [[-1, -1], [0, -1], [1, -1], [-1, 0], [0, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]];
function pips3(c, x, y, A, now) {
  const hk = Math.max(S3.hk, 0.8), tk = now - A.tickAt, pop = tk >= 0 && tk < 240 ? 1 + 0.2 * Math.sin((Math.PI * tk) / 240) : 1, r = 0.36 * hk * pop, s = 0.16 * hk * pop, paper = rgb(theme.boardC);
  c.fillStyle = rgb(A.late || A.timer <= 2 ? RED : theme.inkC);
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  if (A.late) { c.strokeStyle = paper; c.lineWidth = 0.07 * hk; c.beginPath(); c.moveTo(x - s, y - s); c.lineTo(x + s, y + s); c.moveTo(x + s, y - s); c.lineTo(x - s, y + s); c.stroke(); return; }
  c.fillStyle = paper; c.beginPath();
  for (const [px, py] of PIPS3[Math.min(9, A.timer)]) { c.moveTo(x + px * s + 0.052 * hk, y + py * s); c.arc(x + px * s, y + py * s, 0.052 * hk, 0, TAU); }
  c.fill();
}
/* the plain renderer: parallel projection straight onto the page (used only when WebGL is not there) */
function draw3(now) {
  const T = S3, B = T.box, c = ctx, R = spin3(now);
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, W, H);
  let sx = 0, sy = 0;
  if (T.shake && !calm) { const se = now - T.shake.t; if (se >= 0 && se < 220) { const m = (1 - se / 220) * 3.2 * Math.cos(se * 0.075); sx = T.shake.x * m; sy = T.shake.y * m; } }
  const s = T.s * T.zoom, cx = T.cx + T.px + sx, cy = T.cy + T.py + sy, ctr = B.ctr;
  T.pv = wayOut3(now);
  const scr = p => { const v = m3vec(R, [p[0] - ctr[0], p[1] - ctr[1], p[2] - ctr[2]]); return [cx + s * v[0], cy - s * v[1]]; };
  const vis = [], lamp = [-0.39, 0.78, 0.49];
  B.sheets.forEach((fc, f) => {
    const nv = m3vec(R, AX3[fc.n]), U = [0, 0, 0], V = [0, 0, 0];
    U[fc.ua] = 1; V[fc.va] = 1;
    const ru = m3vec(R, U), rv = m3vec(R, V), o = scr(fc.O);
    T.fz[f] = nv[2];
    T.M[f] = [s * ru[0], -s * ru[1], s * rv[0], -s * rv[1], o[0], o[1]];
    if (nv[2] > 0.02) vis.push({ f, fc, lit: clamp(nv[0] * lamp[0] + nv[1] * lamp[1] + nv[2] * lamp[2], 0, 1) });
  });
  const useM = f => { const M = T.M[f]; c.setTransform(dpr * M[0], dpr * M[1], dpr * M[2], dpr * M[3], dpr * M[4], dpr * M[5]); };
  const list = [];
  for (let i = 0; i < T.arrows.length; i++) { const g = look3(T.arrows[i], i, now); if (g) list.push(g); }
  c.lineCap = 'round'; c.lineJoin = 'round';
  const flying = front => {                              // the part of a leaving arrow that is already in the air
    for (const g of list) {
      if (!g.fly) continue;
      for (const r of g.geo.runs) {
        if (!r.fly || T.fz[r.f] > 0 !== front) continue;
        const fb = g.geo.flyB, d = AX3[fb.d], wv = [0, 0, 0];
        wv[3 - (fb.d >> 1) - (fb.n >> 1)] = 1;
        const rd = m3vec(R, d), rw = m3vec(R, wv), o = scr(fb.E);
        if (Math.abs(rd[0] * rw[1] - rd[1] * rw[0]) < 0.02) continue;                   // seen exactly end on
        c.setTransform(dpr * s * rd[0], -dpr * s * rd[1], dpr * s * rw[0], -dpr * s * rw[1], dpr * o[0], dpr * o[1]);
        c.globalAlpha = g.alpha; c.strokeStyle = c.fillStyle = g.col; c.lineWidth = g.lw; c.stroke(r.path);
        if (g.geo.head.fly) { c.lineWidth = 0.035; c.fill(g.geo.head.path); c.stroke(g.geo.head.path); }
        if (g.geo.dot.fly) c.fill(g.geo.dot.path);
      }
    }
    c.globalAlpha = 1;
  };
  const corners = [];
  for (let i = 0; i < 8; i++) corners.push(scr([i & 1 ? B.X : 0, i & 2 ? B.Y : 0, i & 4 ? B.Z : 0]));
  const hull = hull2(corners);
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.save();
  c.shadowColor = theme.dark ? 'rgba(0,0,0,0.5)' : 'rgba(58,42,16,0.26)'; c.shadowBlur = Math.min(s * 0.62, 20) * dpr; c.shadowOffsetX = s * 0.16 * dpr; c.shadowOffsetY = s * 0.42 * dpr;
  c.fillStyle = theme.paper;
  c.beginPath(); hull.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.fill();
  c.restore();
  flying(false);
  for (const { f, fc, lit } of vis) {
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const q = [scr(fc.O), null, null, null], M = T.M[f];
    q[1] = [q[0][0] + M[0] * fc.w, q[0][1] + M[1] * fc.w]; q[2] = [q[1][0] + M[2] * fc.h, q[1][1] + M[3] * fc.h]; q[3] = [q[0][0] + M[2] * fc.h, q[0][1] + M[3] * fc.h];
    c.fillStyle = rgb(theme.dark ? blend(theme.boardC, WHITE, 0.012 + 0.075 * lit) : blend(theme.boardC, theme.inkC, 0.105 * (1 - lit)));
    c.strokeStyle = rgb(theme.frameC); c.lineWidth = 1.25;
    c.beginPath(); c.moveTo(q[0][0], q[0][1]); c.lineTo(q[1][0], q[1][1]); c.lineTo(q[2][0], q[2][1]); c.lineTo(q[3][0], q[3][1]); c.closePath(); c.fill(); c.stroke();
    useM(f);
    inkSheet3(c, f, list, now, true);
  }
  flying(true);
  if (T.marks.length && now - T.marks[0].t > 800) T.marks.shift();
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  T.ox = T.ox || 0; T.oy = T.oy || 0;
  drawFx3(c, R, now);
  if (T.fin && T.fin.shell && now >= T.fin.t0 + T.fin.dur) shellNext3(null);
}

/*__GL3__*/

/* ---------- the map of sides: the block unfolded flat, so nothing is out of sight ---------- */
function netLayout3() {
  const T = S3, B = T.box, X = B.X, Y = B.Y, Z = B.Z;
  // for each facing: where its tile sits in the unfolded cross, and which way its own axes run there
  const t = [[X, Y + Z, 1, -1], [2 * X + 2 * Y, Y + Z, -1, -1], [2 * X + Y, Y + Z, -1, -1], [0, Y + Z, 1, -1], [0, Y, 1, -1], [0, Y + Z, 1, 1]];
  const q = Math.min(8, 132 / (2 * X + 2 * Y), 100 / (2 * Y + Z));
  return { t, q, w: Math.ceil((2 * X + 2 * Y) * q) + 4, h: Math.ceil((2 * Y + Z) * q) + 4 };
}
function drawNet3() {
  const T = S3, cv = $('net');
  if (!T || !cv || !T.arrows.length || !T.s) return;
  const B = T.box, Ly = netLayout3(), q = Ly.q, d = Math.min(window.devicePixelRatio || 1, 3), c = cv.getContext('2d');
  if (cv.width !== Math.round(Ly.w * d) || cv.height !== Math.round(Ly.h * d)) { cv.width = Math.round(Ly.w * d); cv.height = Math.round(Ly.h * d); cv.style.width = Ly.w + 'px'; cv.style.height = Ly.h + 'px'; }
  c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, Ly.w, Ly.h);
  const Rnow = T.anim && T.anim.Rt ? T.anim.Rt : T.R, busy = new Uint8Array(6);
  for (const A of T.arrows) if (A.state === 'idle' || A.state === 'bump') for (const f of A.sheets) busy[B.sheets[f].n] = 1;
  T.net = [];
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (let n = 0; n < 6; n++) {
    const [ox, oy, sx, sy] = Ly.t[n], ax = n >> 1, ua = ax === 0 ? 1 : 0, va = ax === 2 ? 1 : 2, w = B.dims[ua], h = B.dims[va];
    const facing = m3vec(Rnow, AX3[n])[2] > 0.3, x0 = 2 + q * Math.min(ox, ox + sx * w), y0 = 2 + q * Math.min(oy, oy + sy * h);
    T.net.push({ n, x: x0, y: y0, w: q * w, h: q * h });
    // the sheets that face this way, farthest first, so nearer ones cover what is behind them
    const mine = B.sheets.map((sh, f) => ({ sh, f })).filter(o => o.sh.n === n).sort((a, b) => (n & 1 ? b.sh.O[ax] - a.sh.O[ax] : a.sh.O[ax] - b.sh.O[ax]));
    c.setTransform(d * q * sx, 0, 0, d * q * sy, d * (2 + q * ox), d * (2 + q * oy));
    // each tile is that side seen square on: paper where there is surface, a bold line wherever an arrow still lies
    for (const { sh, f } of mine) {
      c.globalAlpha = facing ? 1 : 0.62;
      c.fillStyle = theme.dark ? rgb(blend(theme.boardC, WHITE, 0.06)) : rgb(theme.boardC); c.beginPath();
      for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) if (sh.cells[v * w + u] >= 0) c.rect(u - 0.03, v - 0.03, 1.06, 1.06);
      c.fill();
      c.globalAlpha = facing ? 1 : 0.42;
      c.lineWidth = 0.42;
      for (const A of T.arrows) {
        if ((A.state !== 'idle' && A.state !== 'bump') || !A.sheets.includes(f)) continue;
        c.strokeStyle = rgb(inkOf3(A));
        const g = A.g0 || (A.g0 = cut3(A.rest, 0, A.k, A.wk));
        if (g) for (const r of g.runs) if (r.f === f) c.stroke(r.path);
      }
    }
    c.setTransform(d, 0, 0, d, 0, 0);
    c.globalAlpha = facing ? 0.95 : 0.5; c.strokeStyle = facing ? theme.ink : rgb(theme.softC); c.lineWidth = facing ? 1.1 : 0.8;
    c.strokeRect(x0, y0, q * w, q * h);
    if (!busy[n]) {                                      // nothing left on this side: stamp it
      const r = Math.min(q * w, q * h) * 0.3, mx = x0 + (q * w) / 2, my = y0 + (q * h) / 2;
      c.globalAlpha = 0.9; c.fillStyle = theme.ink; c.beginPath();
      for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 - 0.2 + (k * Math.PI) / 5, rr = k % 2 ? r * 0.45 : r; c[k ? 'lineTo' : 'moveTo'](mx + Math.cos(a) * rr, my + Math.sin(a) * rr); }
      c.closePath(); c.fill();
    }
  }
  c.globalAlpha = 1;
}
function netTap3(x, y) {
  const T = S3;
  if (!T || !T.net) return;
  let best = -1, bd = 14;
  for (const t of T.net) {
    const dx = Math.max(t.x - x, 0, x - t.x - t.w), dy = Math.max(t.y - y, 0, y - t.y - t.h), d = Math.hypot(dx, dy);
    if (d < bd) { bd = d; best = t.n; }
  }
  if (best >= 0) { buzz(6); viewTo3(best); }
}
