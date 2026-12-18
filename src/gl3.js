/* ---------- the WebGL renderer: a paper solid, lit, in perspective ---------- */
const VS3 = `
attribute vec3 aPos; attribute vec2 aUV; attribute vec2 aCell; attribute vec4 aEdge;
uniform mat3 uR; uniform mat3 uM; uniform vec3 uT; uniform vec4 uProj; uniform vec2 uView; uniform float uZr;
varying vec2 vUV; varying vec2 vCell; varying vec4 vEdge; varying float vY;
void main() {
  vec3 v = uR * (uM * aPos + uT);                        // each sheet can be turned and shifted on its own (the finale)
  float w = (uProj.y - v.z) / uProj.y;
  vec2 px = vec2(uProj.z + uProj.x * v.x / w, uProj.w - uProj.x * v.y / w);
  vec2 ndc = vec2(px.x / uView.x * 2.0 - 1.0, 1.0 - px.y / uView.y * 2.0);
  gl_Position = vec4(ndc * w, -v.z / uZr * w, w);
  vUV = aUV; vCell = aCell; vEdge = aEdge; vY = v.y / uZr;
}`;
/* Each cell knows which of its four sides are outside folds (+1) and which are inside corners (-1). Near a fold the
   normal leans over towards the neighbouring side, so light rolls round the edge as it does on folded card; in an
   inside corner the paper darkens a little. Grain is two octaves of value noise stuck to the surface. */
const FS3 = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vUV; varying vec2 vCell; varying vec4 vEdge; varying float vY;
uniform float uGrain;
uniform sampler2D uInk; uniform vec3 uN; uniform vec3 uU; uniform vec3 uV;
uniform vec3 uPaper; uniform vec3 uShade; uniform vec3 uLight; uniform vec4 uGrid;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float bw(float d) { return pow(clamp(1.0 - d / 0.17, 0.0, 1.0), 1.4); }
float cr(float d) { return mix(0.70, 1.0, smoothstep(0.0, 0.62, d)); }
void main() {
  float a0 = vCell.x, a1 = 1.0 - vCell.x, b0 = vCell.y, b1 = 1.0 - vCell.y, bx = 0.0, by = 0.0, ao = 1.0;
  if (vEdge.x > 0.5) bx -= bw(a0); else if (vEdge.x < -0.5) ao *= cr(a0);
  if (vEdge.y > 0.5) bx += bw(a1); else if (vEdge.y < -0.5) ao *= cr(a1);
  if (vEdge.z > 0.5) by -= bw(b0); else if (vEdge.z < -0.5) ao *= cr(b0);
  if (vEdge.w > 0.5) by += bw(b1); else if (vEdge.w < -0.5) ao *= cr(b1);
  vec3 n = normalize(uN + uU * bx + uV * by);
  float dif = max(dot(n, uLight), 0.0);
  float tone = (0.56 + 0.5 * dif) * ao * (1.0 + 0.07 * vY);
  vec2 gp = (vUV * uGrid.xy + uGrid.zw) * 24.0;
  float g = noise(gp) * 0.55 + noise(gp * 3.3 + 7.0) * 0.45;
  vec3 paper = mix(uShade, uPaper, clamp(tone, 0.0, 1.0)) * (1.0 + (g - 0.5) * uGrain);
  paper += vec3(max(tone - 1.0, 0.0) * 0.5 + (abs(bx) + abs(by)) * dif * dif * dif * 0.08);
  vec4 ink = texture2D(uInk, vUV);
  gl_FragColor = vec4(paper * (1.0 - ink.a) + ink.rgb, 1.0);
}`;
const VSS3 = `
attribute vec2 aP; attribute float aT; uniform vec2 uView; varying float vT;
void main() { gl_Position = vec4(aP.x / uView.x * 2.0 - 1.0, 1.0 - aP.y / uView.y * 2.0, 0.0, 1.0); vT = aT; }`;
const FSS3 = `
precision mediump float;
varying float vT; uniform vec4 uCol;
void main() { float a = 1.0 - smoothstep(0.0, 1.0, vT); gl_FragColor = uCol * (a * a); }`;
let glP = null;                                          // programs, locations and buffers
function glSetup3() {
  const gl = GL3;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader'); return s; };
  const prog = (vs, fs) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link'); return p; };
  const blk = prog(VS3, FS3), shd = prog(VSS3, FSS3), U = (p, names) => { const o = {}; for (const n of names) o[n] = gl.getUniformLocation(p, n); return o; };
  glP = { blk, shd, bu: U(blk, ['uR', 'uM', 'uT', 'uProj', 'uView', 'uZr', 'uInk', 'uN', 'uU', 'uV', 'uPaper', 'uShade', 'uLight', 'uGrid', 'uGrain']), su: U(shd, ['uView', 'uCol']),
          ba: ['aPos', 'aUV', 'aCell', 'aEdge'].map(n => gl.getAttribLocation(blk, n)), sa: ['aP', 'aT'].map(n => gl.getAttribLocation(shd, n)),
          vbo: gl.createBuffer(), sbo: gl.createBuffer(), aniso: gl.getExtension('EXT_texture_filter_anisotropic'),
          pool: new Map(), two: typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext };
}
function glInit3() {
  glTried = true;
  if (location.hash === '#plain') return;                 // a way to try the plain renderer
  const cv = $('gl');
  try {
    const opt = { antialias: true, alpha: true, premultipliedAlpha: true, depth: true, powerPreference: 'default' };
    GL3 = cv.getContext('webgl2', opt) || cv.getContext('webgl', opt);
    if (GL3) glSetup3();
  } catch (e) { GL3 = null; }
  if (!GL3) return;
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); glP = null; });
  cv.addEventListener('webglcontextrestored', () => { try { glSetup3(); if (S3) { S3.tex = S3.tiles = null; fit3(); kick(0); } } catch (e) { GL3 = null; if (S3) kick(0); } });
}
function glSize3() {
  const cv = $('gl'), w = Math.round(W * dpr), h = Math.round(H * dpr);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  if (S3.tiles) glRes3(false); else glBuild3();
}
/* The solid as triangles (two per cell). Its ink is kept in tiles: each sheet is cut into pieces a few cells a side
   (whole sheets on an ordinary block, pieces of four on a monument) and only pieces with paper in them get a texture,
   so a ring or a staircase costs what it covers and no more. Nothing is kept on the 2D side: a tile is drawn on a
   shared canvas of its size and handed straight to the GPU. */
const TEXELS3 = 12e6;
function glBuild3() {
  const gl = GL3, T = S3, B = T.box;
  if (!glP) return;
  glFree3();
  const data = [], ctr = B.ctr, seen = new Set();
  T.tiles = []; T.verts = []; T.tileAt = new Int32Array(B.N).fill(-1); T.stamp = new Uint32Array(T.arrows.length); T.stampN = 0;
  T.tex = B.sheets.map(() => ({ dirty: false, tiles: [] }));
  let area = 0;
  const TILE3 = B.N > 500 ? 4 : 8;
  B.sheets.forEach((sh, f) => {
    const U = [0, 0, 0], V = [0, 0, 0];
    U[sh.ua] = 1; V[sh.va] = 1;
    for (let tv = sh.b[1]; tv < sh.b[3]; tv += TILE3) for (let tu = sh.b[0]; tu < sh.b[2]; tu += TILE3) {
      let u0 = 1e9, v0 = 1e9, u1 = -1, v1 = -1;
      const uE = Math.min(tu + TILE3, sh.b[2]), vE = Math.min(tv + TILE3, sh.b[3]);
      for (let v = tv; v < vE; v++) for (let u = tu; u < uE; u++) if (sh.cells[v * sh.w + u] >= 0) { if (u < u0) u0 = u; if (v < v0) v0 = v; if (u > u1) u1 = u; if (v > v1) v1 = v; }
      if (u1 < 0) continue;
      u1++; v1++;
      const qa = u1 - u0, qb = v1 - v0, start = data.length / 11, id = T.tiles.length;
      for (let v = v0; v < v1; v++) for (let u = u0; u < u1; u++) {
        const ci = sh.cells[v * sh.w + u];
        if (ci < 0) continue;
        T.tileAt[ci] = id;
        const flag = d => { const k = B.kind[ci * 6 + d]; return k === 1 ? 1 : k === 2 ? -1 : 0; };
        const e = [flag(sh.ua * 2 + 1), flag(sh.ua * 2), flag(sh.va * 2 + 1), flag(sh.va * 2)];
        const corner = (du, dv) => {
          const p = [sh.O[0] + U[0] * (u + du) + V[0] * (v + dv), sh.O[1] + U[1] * (u + du) + V[1] * (v + dv), sh.O[2] + U[2] * (u + du) + V[2] * (v + dv)];
          const key = p[0] + 31 * p[1] + 961 * p[2];
          if (!seen.has(key)) { seen.add(key); T.verts.push(p); }
          return [p[0] - ctr[0], p[1] - ctr[1], p[2] - ctr[2], (u + du - u0) / qa, (v + dv - v0) / qb, du, dv, e[0], e[1], e[2], e[3]];
        };
        const q = [corner(0, 0), corner(1, 0), corner(1, 1), corner(0, 1)];
        for (const k of [0, 1, 2, 0, 2, 3]) for (const x of q[k]) data.push(x);
      }
      const tex = gl.createTexture(), mu = (u0 + u1) / 2, mv = (v0 + v1) / 2;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (glP.aniso) gl.texParameterf(gl.TEXTURE_2D, glP.aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(4, gl.getParameter(glP.aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT) || 1));
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));      // clear until it is first inked
      T.tex[f].tiles.push(id);
      T.tiles.push({ id, f, u0, v0, u1, v1, qa, qb, start, count: data.length / 11 - start, tex, ppc: 0, px: 0, dirty: true, rank: 0,
                     P: [sh.O[0] + U[0] * mu + V[0] * mv, sh.O[1] + U[1] * mu + V[1] * mv, sh.O[2] + U[2] * mu + V[2] * mv] });
      area += qa * qb;
    }
  });
  gl.bindBuffer(gl.ARRAY_BUFFER, glP.vbo);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
  for (const A of T.arrows) A.tl = A.dt = A.dw = null;
  T.area = area; T.ppcT = 0; T.pending = 0;
  T.zr = Math.hypot(B.X, B.Y, B.Z) / 2 + 1;
  glRes3(true);
}
/* How finely the ink is drawn: to suit the size on screen, within a fixed budget of texture for the whole block.
   When that changes the tiles are redrawn a few a frame, those in view first, and until then the old ones stay up. */
function glRes3(force) {
  const T = S3;
  if (!T || !T.tiles || !glP) return;
  const want = Math.min(Math.max(T.s * T.zoom * dpr * 1.15, 36), 140, Math.sqrt(TEXELS3 / T.area));
  if (!force && want <= T.ppcT * 1.2 && want >= T.ppcT * 0.62) return;
  T.ppcT = want;
  for (const cv of glP.pool.values()) cv.width = cv.height = 0;
  glP.pool.clear();
}
const glPot3 = v => { let p = 8; while (p < v * 0.8 && p < 2048) p *= 2; return p; };
function glInk3(t, now, looks, moving) {
  const gl = GL3, T = S3, sh = T.box.sheets[t.f], ppc = T.ppcT;
  let w = Math.max(8, Math.round(t.qa * ppc)), h = Math.max(8, Math.round(t.qb * ppc));
  if (!glP.two) { w = glPot3(w); h = glPot3(h); }       // WebGL 1 wants powers of two for mipmaps
  const key = w * 8192 + h;
  let cv = glP.pool.get(key);
  if (!cv) { cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.c = cv.getContext('2d'); glP.pool.set(key, cv); }
  // the arrows that lie on this tile, and any that are passing over it
  const sn = ++T.stampN, st = T.stamp, lst = [];
  for (let v = t.v0; v < t.v1; v++) for (let u = t.u0; u < t.u1; u++) {
    const ci = sh.cells[v * sh.w + u], a = ci < 0 ? -1 : T.occ[ci];
    if (a >= 0 && st[a] !== sn) { st[a] = sn; if (looks[a]) lst.push(looks[a]); }
  }
  for (const A of moving) if (st[A.i] !== sn && A.dt.includes(t.id)) { st[A.i] = sn; if (looks[A.i]) lst.push(looks[A.i]); }
  const c = cv.c, kx = w / t.qa, ky = h / t.qb;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h);
  c.setTransform(kx, 0, 0, ky, -t.u0 * kx, -t.v0 * ky);
  inkSheet3(c, t.f, lst, now, false, t);
  gl.bindTexture(gl.TEXTURE_2D, t.tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
  gl.generateMipmap(gl.TEXTURE_2D);
  t.ppc = ppc; t.px = w * h; t.dirty = false;
}
const tl3 = cells => { const s = []; for (const c of cells) { const k = S3.tileAt[c]; if (k >= 0 && !s.includes(k)) s.push(k); } return s; };
/* a soft shadow on the page: the block's outline, dark in the middle and fading outwards */
function glShadow3(R, dx, dy, shrink, spread, alpha, verts) {
  const gl = GL3, T = S3, pts = (verts || T.verts).map(p => { const q = proj3(R, p); return [q[0] + dx, q[1] + dy]; }), H2 = hull2(pts), n = H2.length;
  if (n < 3) return;
  let mx = 0, my = 0;
  for (const p of H2) { mx += p[0] / n; my += p[1] / n; }
  const d = [], ring = k => H2.map(p => { const vx = p[0] - mx, vy = p[1] - my, m = Math.hypot(vx, vy) || 1; return [p[0] + (vx / m) * k, p[1] + (vy / m) * k]; });
  const inn = ring(-shrink), out = ring(spread);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    d.push(mx, my, 0, inn[i][0], inn[i][1], 0, inn[j][0], inn[j][1], 0);
    d.push(inn[i][0], inn[i][1], 0, out[i][0], out[i][1], 1, out[j][0], out[j][1], 1, inn[i][0], inn[i][1], 0, out[j][0], out[j][1], 1, inn[j][0], inn[j][1], 0);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, glP.sbo);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.DYNAMIC_DRAW);
  gl.vertexAttribPointer(glP.sa[0], 2, gl.FLOAT, false, 12, 0); gl.vertexAttribPointer(glP.sa[1], 1, gl.FLOAT, false, 12, 8);
  const k = theme.dark ? [0, 0, 0] : [58 / 255, 42 / 255, 16 / 255];
  gl.uniform4f(glP.su.uCol, k[0] * alpha, k[1] * alpha, k[2] * alpha, alpha);
  gl.drawArrays(gl.TRIANGLES, 0, d.length / 3);
}
function drawGL3(now) {
  const T = S3, gl = GL3, B = T.box, R = spin3(now);
  if (!glP || !T.tex || gl.isContextLost()) return;
  const pose = finPose3(now), apart = !!pose && T.fin.kind === 'apart';
  T.ox = T.oy = 0;
  if (T.shake && !calm) { const se = now - T.shake.t; if (se >= 0 && se < 220) { const m = (1 - se / 220) * 3.2 * Math.cos(se * 0.075); T.ox = T.shake.x * m; T.oy = T.shake.y * m; } }
  // every arrow's look this frame; a tile is redrawn only while something on it is changing
  const list = [], looks = new Array(T.arrows.length), moving = [], tiles = T.tiles;
  for (let i = 0; i < T.arrows.length; i++) {
    const A = T.arrows[i], was = A.live, g = look3(A, i, now);
    if (g) { list.push(g); looks[i] = g; }
    if (A.way && A.dw !== A.way) { A.dw = A.way; A.dt = tl3(A.way.cells); }      // on its way: every tile along the lane
    if (was || A.live) { for (const k of A.dt || A.tl || (A.tl = tl3(A.cells))) tiles[k].dirty = true; }
    if (A.dt) { if (A.way || A.live) moving.push(A); else A.dt = A.dw = null; }
  }
  for (const q of T.gates) {                               // a seal that has just been struck, or is lifting
    const was = q.live, hit = now - q.hitAt, up = now - q.openAt;
    q.live = (hit > -60 && hit < 380) || (q.open && up > -20 && up < 340);
    if (was || q.live) tiles[T.tileAt[q.cell]].dirty = true;
  }
  for (const m of T.marks) {                               // a red cross sits on the join between two cells
    const sh = B.sheets[m.f];
    for (const du of [-0.3, 0.3]) for (const dv of [-0.3, 0.3]) {
      const u = Math.floor(m.x + du), v = Math.floor(m.y + dv), ci = u < 0 || v < 0 || u >= sh.w || v >= sh.h ? -1 : sh.cells[v * sh.w + u];
      if (ci >= 0) tiles[T.tileAt[ci]].dirty = true;
    }
  }
  T.pv = wayOut3(now);
  if (T.pv) for (const r of T.pv.runs) if (!r.fly) T.tex[r.f].dirty = true;
  if (T.pvLast && T.pvLast !== T.pv) for (const r of T.pvLast.runs) if (!r.fly) T.tex[r.f].dirty = true;
  T.pvLast = T.pv;
  if (T.marks.length && now - T.marks[0].t > 800) T.marks.shift();
  for (const f in T.sweep) { const e = now - T.sweep[f].t0; if (e > -40 && e < 700 * fxSlow) T.tex[f].dirty = true; else if (e >= 700 * fxSlow) { T.tex[f].dirty = true; delete T.sweep[f]; } }
  if (T.redraw) { for (const t of tiles) t.dirty = true; T.redraw = false; }
  for (const s of T.tex) if (s.dirty) { s.dirty = false; for (const k of s.tiles) tiles[k].dirty = true; }
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const facing = B.sheets.map((sh, f) => apart || m3vec(R, pose ? m3vec(pose[f].M, AX3[sh.n]) : AX3[sh.n])[2] >= -0.3), later = [];      // sides turned away wait until they come round
  for (const t of tiles) {
    if (facing[t.f] && (t.dirty || !t.ppc)) glInk3(t, now, looks, moving);
    else if (t.ppc !== T.ppcT && (!t.dirty || !t.ppc)) later.push(t);
  }
  T.pending = later.length;
  if (later.length) {                                      // sharpening after a zoom, and getting the far sides ready: a little each frame
    const t0 = performance.now();
    for (const t of later) { const q = proj3(R, t.P); t.rank = (facing[t.f] ? 0 : 2) + (q[0] > -30 && q[0] < W + 30 && q[1] > -30 && q[1] < H + 30 ? 0 : 1); }
    later.sort((a, b) => a.rank - b.rank);
    let k = 0;
    do { glInk3(later[k++], now, looks, moving); } while (k < later.length && performance.now() - t0 < 6);
    T.pending = later.length - k;
    if (T.pending) kick(200);
  }
  const cw = $('gl').width, ch = $('gl').height;
  gl.viewport(0, 0, cw, ch);
  gl.clearColor(0, 0, 0, 0); gl.clearDepth(1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  // shadow first, straight onto the page
  gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.useProgram(glP.shd);
  gl.uniform2f(glP.su.uView, W, H);
  gl.enableVertexAttribArray(glP.sa[0]); gl.enableVertexAttribArray(glP.sa[1]);
  const s = T.s * T.zoom * T.pp;
  let groups = [null];
  if (pose) {                                              // the shadow follows the sheets as they move: one for the lot as it comes apart, one each as it lies down flat
    const all = [];
    groups = [];
    B.sheets.forEach((sh, f) => {
      const P = pose[f], c = B.ctr, mine = apart ? all : [];
      for (const [a, b] of [[sh.b[0], sh.b[1]], [sh.b[2], sh.b[1]], [sh.b[2], sh.b[3]], [sh.b[0], sh.b[3]]]) {
        const p = [sh.O[0] - c[0], sh.O[1] - c[1], sh.O[2] - c[2]];
        p[sh.ua] += a; p[sh.va] += b;
        const r = m3vec(P.M, p);
        mine.push([r[0] + P.T[0] + c[0], r[1] + P.T[1] + c[1], r[2] + P.T[2] + c[2]]);
      }
      if (!apart) groups.push(mine);
    });
    if (apart) groups.push(all);
  }
  const flat = pose && !apart ? 1 - 0.72 * clamp((now - T.fin.t0) / T.fin.dur, 0, 1) : 1;      // a sheet lying flat throws a closer shadow
  for (const sv of groups) glShadow3(R, s * 0.2 * flat + T.ox, s * 0.62 * flat + T.oy, s * 0.5 * flat, s * 1.25 * flat, (theme.dark ? 0.42 : 0.2) * (pose && !apart ? 0.8 : 1), sv);
  for (const sv of groups) glShadow3(R, s * 0.07 + T.ox, s * 0.2 + T.oy, s * 0.1, s * 0.42, theme.dark ? 0.3 : 0.13, sv);
  gl.disableVertexAttribArray(glP.sa[0]); gl.disableVertexAttribArray(glP.sa[1]);
  // the solid
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND);
  gl.useProgram(glP.blk);
  gl.bindBuffer(gl.ARRAY_BUFFER, glP.vbo);
  const a = glP.ba;
  for (const i of a) gl.enableVertexAttribArray(i);
  gl.vertexAttribPointer(a[0], 3, gl.FLOAT, false, 44, 0); gl.vertexAttribPointer(a[1], 2, gl.FLOAT, false, 44, 12);
  gl.vertexAttribPointer(a[2], 2, gl.FLOAT, false, 44, 20); gl.vertexAttribPointer(a[3], 4, gl.FLOAT, false, 44, 28);
  const u = glP.bu, lit = theme.dark ? blend(theme.boardC, WHITE, 0.07) : theme.boardC, dim = theme.dark ? blend(theme.boardC, [0, 0, 0], 0.34) : blend(theme.boardC, theme.inkC, 0.25);
  gl.uniformMatrix3fv(u.uR, false, m3t(R));
  gl.uniform4f(u.uProj, T.s * T.zoom * T.pp, T.D, T.cx + T.px + T.ox, T.cy + T.py + T.oy);
  gl.uniform2f(u.uView, W, H); gl.uniform1f(u.uZr, T.zr * (pose ? 3.2 : 1));
  gl.uniformMatrix3fv(u.uM, false, I3); gl.uniform3f(u.uT, 0, 0, 0);
  gl.uniform3f(u.uPaper, lit[0] / 255, lit[1] / 255, lit[2] / 255); gl.uniform3f(u.uShade, dim[0] / 255, dim[1] / 255, dim[2] / 255);
  gl.uniform3f(u.uLight, -0.39, 0.78, 0.49); gl.uniform1f(u.uGrain, theme.grain || 0.05);
  gl.activeTexture(gl.TEXTURE0); gl.uniform1i(u.uInk, 0);
  let lf = -1;
  for (const t of tiles) {
    if (!facing[t.f]) continue;
    if (t.f !== lf) {
      const sh = B.sheets[lf = t.f], U = [0, 0, 0], V = [0, 0, 0], P = pose ? pose[lf] : null;
      U[sh.ua] = 1; V[sh.va] = 1;
      const nv = m3vec(R, P ? m3vec(P.M, AX3[sh.n]) : AX3[sh.n]), uv = m3vec(R, P ? m3vec(P.M, U) : U), vv = m3vec(R, P ? m3vec(P.M, V) : V);
      if (P) { gl.uniformMatrix3fv(u.uM, false, m3t(P.M)); gl.uniform3f(u.uT, P.T[0], P.T[1], P.T[2]); }
      gl.uniform3f(u.uN, nv[0], nv[1], nv[2]); gl.uniform3f(u.uU, uv[0], uv[1], uv[2]); gl.uniform3f(u.uV, vv[0], vv[1], vv[2]);
    }
    gl.uniform4f(u.uGrid, t.qa, t.qb, t.u0, t.v0);
    gl.bindTexture(gl.TEXTURE_2D, t.tex);
    gl.drawArrays(gl.TRIANGLES, t.start, t.count);
  }
  for (const i of a) gl.disableVertexAttribArray(i);

  // The part of a leaving arrow that is past the edge is drawn over the top. It carries straight on and dissolves:
  // out into the page if it left by an outline edge, almost at once if it would otherwise cross a side that is in view.
  const c = ctx;
  let ink = theme.inkC;
  const rgba = al => 'rgba(' + ink[0] + ',' + ink[1] + ',' + ink[2] + ',' + clamp(al, 0, 1).toFixed(3) + ')';
  let any = false;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (T.air) c.clearRect(0, 0, W, H);
  if (ghost3) {                                            // the shell that has just come apart: it swells past the eye and is gone
    const e = (now - ghost3.t0) / 420;
    if (e >= 1) ghost3 = null;
    else { const k = 1 + 0.6 * e * e; c.clearRect(0, 0, W, H); c.globalAlpha = (1 - e) * (1 - e); c.drawImage(ghost3.cv, ghost3.cx * (1 - k), ghost3.cy * (1 - k), W * k, H * k); c.globalAlpha = 1; any = true; T.busy = true; }
  }
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (const g of list) {
    const fr = g.geo.flyB && g.geo.runs.find(r => r.fly);
    if (!fr) continue;
    ink = g.colA || theme.inkC;                              // an arrow keeps its own ink in the air
    const fb = g.geo.flyB, d = AX3[fb.d], n = AX3[fb.n], E = fb.E, wv = [0, 0, 0];
    if (m3vec(R, n)[2] < -0.15) continue;
    wv[3 - (fb.d >> 1) - (fb.n >> 1)] = 1;
    const reach = m3vec(R, d)[2] > 0.05 ? 1.25 : 4.6, headT = fr.pts[fr.pts.length - 1].x, t0 = fr.pts[0].x, t1 = Math.min(headT, reach);
    if (t0 >= reach) continue;
    const at = t => [E[0] + d[0] * t, E[1] + d[1] * t, E[2] + d[2] * t];
    const qa = proj3(R, at(0)), qb = proj3(R, at(reach)), q0 = proj3(R, at(t0)), q1 = proj3(R, at(t1));
    const grad = c.createLinearGradient(qa[0] + T.ox, qa[1] + T.oy, qb[0] + T.ox, qb[1] + T.oy);
    grad.addColorStop(0, rgba(g.alpha)); grad.addColorStop(1, rgba(0));
    c.strokeStyle = grad; c.lineWidth = g.lw * T.s * T.zoom * (q0[2] + q1[2]) * 0.5;
    c.beginPath(); c.moveTo(q0[0] + T.ox, q0[1] + T.oy); c.lineTo(q1[0] + T.ox, q1[1] + T.oy); c.stroke();
    if (g.geo.head.fly && headT < reach) {
      const P0 = at(headT), hk = T.hk * headK3(g.A.wk), hb = headB3(g.A.wk);
      c.fillStyle = rgba(g.alpha * (1 - headT / reach));
      c.beginPath();
      const sf = clamp(g.lw / 0.5, 0.72, 1), shape = PEN.finish ? [[0.47 * sf, 0], [-0.12 * sf, 0.38 * sf], [-0.12 * sf, -0.38 * sf]] : [[0.47 * hk, 0], [-0.07 * hk, 0.21 * hb * hk], [0.06 * hk, 0], [-0.07 * hk, -0.21 * hb * hk]];
      shape.forEach(([fa, sb], k) => {
        const q = proj3(R, [P0[0] + d[0] * fa + wv[0] * sb, P0[1] + d[1] * fa + wv[1] * sb, P0[2] + d[2] * fa + wv[2] * sb]);
        c[k ? 'lineTo' : 'moveTo'](q[0] + T.ox, q[1] + T.oy);
      });
      c.closePath(); c.fill();
    }
    if (g.geo.dot.fly) { c.fillStyle = rgba(g.alpha * (1 - t0 / reach)); c.beginPath(); c.arc(q0[0] + T.ox, q0[1] + T.oy, (PEN.finish ? g.lw / 2 : 0.105 * T.hk * g.A.wk) * T.s * T.zoom * q0[2], 0, TAU); c.fill(); }
    any = true;
  }
  if (drawFx3(c, R, now)) any = true;
  c.globalAlpha = 1;
  T.air = any;
  if (T.fin && T.fin.shell && now >= T.fin.t0 + T.fin.dur) {       // the shell has come apart: keep a picture of it, and bring on what was inside
    let snap = null;
    if (!calm) try { snap = document.createElement('canvas'); snap.width = cw; snap.height = ch; snap.getContext('2d').drawImage($('gl'), 0, 0); } catch (e) { snap = null; }
    shellNext3(snap);
  }
}
$('net').addEventListener('pointerup', e => { const r = e.currentTarget.getBoundingClientRect(); netTap3(e.clientX - r.left, e.clientY - r.top); });
