/* ================= paper blocks: arrows inked round the surface of a box ================= */
/* Six directions in space; d ^ 1 is the opposite of d. A cell is one unit square of the surface. Stepping off the
   edge of a face carries on down the neighbouring face, so an arrow's body can wrap round the block. Its way out
   does not: an arrow leaves by sliding straight on across its own face and off that face's edge. */
const AX3 = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

/* A solid is a set of unit cubes. Its surface is every cube side with nothing in front of it; sides in one plane with
   the same facing form a sheet, which is what gets drawn as one flat piece. A step off a cell goes one of three ways:
   on across the flat (kind 0), round an outside edge onto the next side (1), or up an inside corner onto a wall (2). */
function makeSolid(X, Y, Z, has) {
  const dims = [X, Y, Z], solid = new Uint8Array(X * Y * Z);
  const at3 = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < X && y < Y && z < Z && solid[x + X * (y + Y * z)] === 1;
  let cubes = 0; const ctr = [0, 0, 0];
  for (let z = 0; z < Z; z++) for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) {
    if (!has || has(x, y, z, X, Y, Z)) { solid[x + X * (y + Y * z)] = 1; cubes++; ctr[0] += x + 0.5; ctr[1] += y + 0.5; ctr[2] += z + 0.5; }
  }
  for (let k = 0; k < 3; k++) ctr[k] /= cubes || 1;
  const cells = [], sheets = [], sheetAt = new Map(), cellAt = new Int32Array(X * Y * Z * 6).fill(-1);
  for (let z = 0; z < Z; z++) for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) {
    if (!at3(x, y, z)) continue;
    for (let n = 0; n < 6; n++) {
      const a = AX3[n];
      if (at3(x + a[0], y + a[1], z + a[2])) continue;
      const ax = n >> 1, ua = ax === 0 ? 1 : 0, va = ax === 2 ? 1 : 2, c = [x, y, z];
      const p = [2 * x + 1 + a[0], 2 * y + 1 + a[1], 2 * z + 1 + a[2]], sk = n * 1000 + p[ax];
      let f = sheetAt.get(sk);
      if (f === undefined) {
        const O = [0, 0, 0]; O[ax] = p[ax] / 2;
        f = sheets.length; sheetAt.set(sk, f);
        sheets.push({ n, ua, va, w: dims[ua], h: dims[va], O, cells: new Int32Array(dims[ua] * dims[va]).fill(-1) });
      }
      sheets[f].cells[c[va] * dims[ua] + c[ua]] = cells.length;
      cellAt[(x + X * (y + Y * z)) * 6 + n] = cells.length;
      cells.push({ p, n, f, u: c[ua], v: c[va], c });
    }
  }
  for (const sh of sheets) {                              // the part of each sheet's rectangle that is actually there
    let u0 = 1e9, v0 = 1e9, u1 = -1, v1 = -1;
    for (let v = 0; v < sh.h; v++) for (let u = 0; u < sh.w; u++) if (sh.cells[v * sh.w + u] >= 0) { if (u < u0) u0 = u; if (v < v0) v0 = v; if (u > u1) u1 = u; if (v > v1) v1 = v; }
    sh.b = [u0, v0, u1 + 1, v1 + 1];
  }
  const N = cells.length, nb = new Int32Array(N * 6).fill(-1), nd = new Int8Array(N * 6).fill(-1), kind = new Int8Array(N * 6).fill(-1);
  const cube = (x, y, z, n) => cellAt[(x + X * (y + Y * z)) * 6 + n];
  for (let i = 0; i < N; i++) {
    const { c, n } = cells[i], m = AX3[n];
    for (let d = 0; d < 6; d++) {
      if (d >> 1 === n >> 1) continue;
      const a = AX3[d], x1 = c[0] + a[0], y1 = c[1] + a[1], z1 = c[2] + a[2], k = i * 6 + d;
      if (at3(x1 + m[0], y1 + m[1], z1 + m[2])) { nb[k] = cube(x1 + m[0], y1 + m[1], z1 + m[2], d ^ 1); nd[k] = n; kind[k] = 2; }
      else if (at3(x1, y1, z1)) { nb[k] = cube(x1, y1, z1, n); nd[k] = d; kind[k] = 0; }
      else { nb[k] = cube(c[0], c[1], c[2], d); nd[k] = n ^ 1; kind[k] = 1; }
    }
  }
  return { X, Y, Z, dims, cells, sheets, N, nb, nd, kind, ctr, cubes, tape: new Uint8Array(N * 6) };
}
const SHAPES3 = {
  box: () => true,
  ell: (x, y, z, X, Y, Z) => !(x >= Math.ceil(X / 2) && z >= Math.ceil(Z / 2)),
  steps: (x, y, z, X, Y, Z) => z < Z - Math.floor((x * 3) / X) * (Z / 3),
  ring: (x, y, z, X, Y, Z) => { const a = X >= 6 ? 2 : 1; return !(x >= a && x < X - a && z >= a && z < Z - a); },
  arch: (x, y, z, X, Y, Z) => { const a = Math.max(1, Math.floor(X / 3)); return z >= Z - Math.ceil(Z / 3) || x < a || x >= X - a; },
  tee: (x, y, z, X, Y, Z) => { const a = Math.max(1, Math.floor(X / 3)); return z >= Z - Math.ceil(Z / 3) || (x >= a && x < X - a); },
  // more shapes for ordinary blocks; z is height, (cx, cy) the middle of the floor
  menger: (x, y, z, X, Y, Z) => { const m = (t, T) => t >= Math.floor(T / 3) && t < T - Math.floor(T / 3); return (m(x, X) ? 1 : 0) + (m(y, Y) ? 1 : 0) + (m(z, Z) ? 1 : 0) < 2; },
  zig: (x, y, z, X, Y, Z) => Math.min(x, y, X - 1 - x, Y - 1 - y) >= z * Math.max(1, Math.floor(Math.min(X, Y) / (2 * Z + 1))),
  tower: (x, y, z, X, Y) => Math.pow((x - (X - 1) / 2) / (X / 2), 2) + Math.pow((y - (Y - 1) / 2) / (Y / 2), 2) <= 1,
  ball: (x, y, z, X, Y, Z) => Math.pow((x - (X - 1) / 2) / (X / 2), 2) + Math.pow((y - (Y - 1) / 2) / (Y / 2), 2) + Math.pow((z - (Z - 1) / 2) / (Z / 2), 2) <= 1,
  donut: (x, y, z, X, Y, Z) => { const r = Z / 2, R = X / 2 - r, d = Math.hypot(x - (X - 1) / 2, (y - (Y - 1) / 2) * (X / Y)); return Math.pow(d - R, 2) + Math.pow(z - (Z - 1) / 2, 2) <= r * r; },
  jack: (x, y, z, X, Y, Z) => { const t = Math.max(2, Math.round(X / 3)), c = (u, U) => Math.abs(u - (U - 1) / 2) < t / 2; return (c(x, X) && c(y, Y)) || (c(y, Y) && c(z, Z)) || (c(x, X) && c(z, Z)); },
  house: (x, y, z, X, Y, Z) => { const b = Math.ceil(Z * 0.5); return z < b || Math.abs(y - (Y - 1) / 2) + 0.5 <= ((Z - z) * (Y / 2)) / (Z - b); },
  glass: (x, y, z, X, Y, Z) => Math.hypot(x - (X - 1) / 2, y - (Y - 1) / 2) <= (X / 2) * (0.3 + 0.7 * Math.abs(z - (Z - 1) / 2) / (Z / 2)),
  heart3: (x, y, z, X, Y, Z) => { const u = ((x - (X - 1) / 2) / (X / 2)) * 1.2, v = ((z - (Z - 1) / 2) / (Z / 2)) * 1.12 + 0.12, q = u * u + v * v - 1; return q * q * q - u * u * v * v * v <= 0; },
  star3: (x, y, z, X, Y, Z) => { const u = (x - (X - 1) / 2) / (X / 2), v = ((z - (Z - 1) / 2) / (Z / 2)) * 0.98 - 0.12, r = Math.hypot(u, v), n = Math.PI / 5, m = ((Math.atan2(u, v) % (2 * n)) + 2 * n) % (2 * n), t = m <= n ? m : 2 * n - m;
    return r <= (0.5 * Math.sin(n)) / (0.5 * Math.sin(n - t) + Math.sin(t)); },
  table: (x, y, z, X, Y, Z) => { const top = Z >= 6 ? 2 : 1, ex = Math.min(x, X - 1 - x), ey = Math.min(y, Y - 1 - y); return z >= Z - top || (ex < 2 && ey < 2); },
  snow: (x, y, z, X, Y, Z) => { const cx = (X - 1) / 2, cy = (Y - 1) / 2, r1 = X / 2, r2 = r1 * 0.72, r3 = r1 * 0.5, z1 = r1 - 0.5, z2 = z1 + r1 + r2 - 1.2, z3 = z2 + r2 + r3 - 1;
    const b = (zc, r) => Math.pow(x - cx, 2) + Math.pow(y - cy, 2) + Math.pow(z - zc, 2) <= r * r; return b(z1, r1) || b(z2, r2) || b(z3, r3); },
  shroom: (x, y, z, X, Y, Z) => { const cx = (X - 1) / 2, cy = (Y - 1) / 2, d = Math.hypot(x - cx, y - cy), cap = Math.floor(Z * 0.45);
    return z < cap ? d <= Math.max(1.2, X * 0.2) : Math.pow(d / (X / 2), 2) + Math.pow((z - cap + 0.5) / (Z - cap), 2) <= 1; },
  cone: (x, y, z, X, Y, Z) => Math.hypot(x - (X - 1) / 2, y - (Y - 1) / 2) <= (X / 2) * (1 - z / Z) + 0.35,
  octa: (x, y, z, X, Y, Z) => Math.abs(x - (X - 1) / 2) / (X / 2) + Math.abs(y - (Y - 1) / 2) / (Y / 2) + Math.abs(z - (Z - 1) / 2) / (Z / 2) <= 1.05,
  gate: (x, y, z, X, Y, Z) => { const a = Math.max(1, Math.round(X / 6)); return z >= Z - 2 || ((x >= a && x < a + 2) || (x < X - a && x >= X - a - 2)); },     // no second beam: the slot under it would hide arrows
  ushape: (x, y, z, X, Y, Z) => !(x >= Math.floor(X / 3) && x < X - Math.floor(X / 3) && z >= Math.ceil(Z / 3)),
  hshape: (x, y, z, X, Y, Z) => !(x >= Math.floor(X / 3) && x < X - Math.floor(X / 3) && (z < Math.floor(Z / 3) || z >= Z - Math.floor(Z / 3))),
  cup3: (x, y, z, X, Y, Z) => { const cy = (Y - 1) / 2, R = Y / 2, cx = R - 0.5, d = Math.hypot(x - cx, y - cy);
    if (d <= R) return z < Z - 1 || d >= R - 1.6;                              // solid, with a shallow dish on top: a deep inside would hide its arrows
    return x > cx + R - 0.5 && Math.abs(y - cy) < 1 && Math.pow(x - (cx + R), 2) + Math.pow(z - (Z - 1) / 2, 2) <= Math.pow(Z * 0.36, 2) && Math.pow(x - (cx + R), 2) + Math.pow(z - (Z - 1) / 2, 2) >= Math.pow(Z * 0.36 - 1.6, 2); },
  chair: (x, y, z, X, Y, Z) => { const seat = Math.floor(Z * 0.45), ex = Math.min(x, X - 1 - x), ey = Math.min(y, Y - 1 - y);
    return (z >= seat && z < seat + 2) || (y < 2 && z >= seat) || (z < seat && ex < 2 && ey < 2); },
  // monuments: big sculptures built from cubes
  temple: (x, y, z, X, Y, Z) => {
    const ex = Math.min(x, X - 1 - x), ey = Math.min(y, Y - 1 - y), roof = Z - 3, ent = roof - 2;
    if (z === 0) return true;                                                // the lower step
    if (z === 1) return ex >= 1 && ey >= 1;                                  // the upper step
    if (z < ent) {                                                           // the columns, round, on a ring round the cella
      if (ex >= 4 && ey >= 4) return ex >= 5 && ey >= 5 ? false : true;      // the cella's walls
      const cxm = ((x - 2) % 3 + 3) % 3, cym = ((y - 2) % 3 + 3) % 3;
      return (ex === 2 || ey === 2) && ex >= 2 && ey >= 2 && (ex === 2 ? cym === 0 : cxm === 0);
    }
    if (z < roof) return ex >= 1 && ey >= 1;                                 // the entablature
    return ex >= 1 && Math.abs(y - (Y - 1) / 2) + 0.5 <= ((Z - z) * ((Y - 2) / 2)) / 3;     // the gable roof
  },
  ship: (x, y, z, X, Y, Z) => {
    const cy = (Y - 1) / 2, deck = 5, mx = Math.round(X * 0.45), u = x / (X - 1);
    if (z < deck) {                                                          // the hull: narrower low down, pointed at the bow
      const half = (Y / 2) * (0.55 + 0.45 * (z / deck)) * Math.min(1, (1 - u) / 0.28) * Math.min(1, (u + 0.08) / 0.12);
      return Math.abs(y - cy) + 0.5 <= half;
    }
    if (z === deck) return x < 4 && Math.abs(y - cy) <= Y / 2 - 1.5;         // the stern cabin
    if (Math.hypot(x - mx, y - cy) <= 0.9) return z < Z - 1;                 // the mast
    const sail = Math.abs(y - cy) < 1 && z >= deck + 2 && z <= Z - 3, w = (Z - 2 - z) * 0.55 + 2;
    return sail && x > mx && x <= mx + w;                                    // the sail, swelling towards the boom
  },
  rocket: (x, y, z, X, Y, Z) => {
    const cx = (X - 1) / 2, cy = (Y - 1) / 2, r = Math.hypot(x - cx, y - cy), R = X / 2 - 2.2, body = Math.floor(Z * 0.7);
    if (z < 3) return r <= R * 0.6;                                          // the nozzle
    if (z < 9 && (Math.abs(x - cx) < 1 || Math.abs(y - cy) < 1) && r <= X / 2 - 0.3 - Math.max(0, z - 6) * 0.6) return true;      // four fins
    if (z < body) return r <= R && !(z >= body - 6 && z <= body - 4 && r > R - 1 && Math.abs(y - cy) < 1.2 && x > cx);           // the body, with a porthole
    return r <= R * Math.sqrt(Math.max(0, 1 - (z - body) / (Z - body))) + 0.2;                                                    // the nose
  },
  windmill: (x, y0, z, X, Y, Z) => {
    const y = Y - 1 - y0;                                                    // the sails face the way the block arrives
    const cx = (X - 1) / 2, cy = Y - 5.5, hub = Z - 8, r = Math.hypot(x - cx, y - cy);
    if (Math.abs(x - cx) <= 1 && Math.abs(z - hub) <= 1 && y >= 1 && y <= cy) return true;           // the axle, holding the sails to the tower
    if (z < hub + 2 && y >= 2) return r <= 4.6 - (z / hub) * 1.6;            // the tower, tapering
    if (z >= hub + 2 && z < hub + 4 && y >= 2) return r <= 3.4;              // the cap
    if (y >= 1 && y <= 2) {                                                  // the sails, a cross turned a little
      const u = x - cx, v = z - hub;
      const arm = (p, q) => Math.abs(p) <= 7.8 && (Math.abs(q) <= 0.8 || (Math.abs(p) >= 2.5 && q >= 0.4 && q <= 2.8));
      return arm(u, v) || arm(v, -u);
    }
    return false;
  },
  tortoise: (x, y, z, X, Y, Z) => {
    const cx = X * 0.46, cy = (Y - 1) / 2, sx = X * 0.33, sy = Y * 0.45;
    const shell = Math.pow((x - cx) / sx, 2) + Math.pow((y - cy) / sy, 2) + Math.pow((z - 2) / (Z - 2.5), 2) <= 1 && z >= 2;
    if (shell) return true;
    if (z < 2 && Math.pow((x - cx) / (sx * 0.9), 2) + Math.pow((y - cy) / (sy * 0.85), 2) <= 1) return true;   // the plastron
    for (const [lx, ly] of [[cx - sx * 0.62, cy - sy * 0.78], [cx + sx * 0.62, cy - sy * 0.78], [cx - sx * 0.62, cy + sy * 0.78], [cx + sx * 0.62, cy + sy * 0.78]])
      if (z < 3 && Math.hypot(x - lx, y - ly) <= 1.7) return true;           // the legs
    const hx = X - 3.2;
    if (Math.pow((x - hx) / 2.4, 2) + Math.pow((y - cy) / 1.8, 2) + Math.pow((z - 2.5) / 1.8, 2) <= 1) return true;      // the head
    if (x > cx + sx - 1 && x < hx && Math.abs(y - cy) <= 1 && z >= 1 && z <= 3) return true;                            // the neck
    return x < cx - sx + 1 && x >= 1 && Math.abs(y - cy) <= 0.6 && z === 1;                                              // the tail
  },
  teapot: (x, y, z, X, Y, Z) => {
    const cx = (X - 1) / 2, cy = (Y - 1) / 2, rb = Y / 2, bz = Z * 0.42;
    if (Math.pow((x - cx) / rb, 2) + Math.pow((y - cy) / rb, 2) + Math.pow((z - bz) / (Z * 0.42), 2) <= 1) return true;     // the body
    if (z >= Z - 3 && Math.hypot(x - cx, y - cy) <= (z === Z - 1 ? 1.2 : rb * 0.45)) return true;                         // the lid and knob
    if (Math.abs(y - cy) < 1.1) {
      const t = (x - (cx + rb - 1)) / (X - 1 - (cx + rb - 1));                  // the spout, rising to the right
      if (t >= 0 && t <= 1 && Math.abs(z - (bz - 1 + t * Z * 0.42)) <= 1.4 - t * 0.5) return true;
      const hx = cx - rb, hz = bz + 0.5, d = Math.hypot(x - hx, (z - hz) * 0.8);  // the handle, a loop on the left
      if (x < cx - rb + 1.5 && d <= Z * 0.3 && d >= Z * 0.3 - 1.7) return true;
    }
    return false;
  },
  pyramid: (x, y, z, X, Y) => Math.min(x, y, X - 1 - x, Y - 1 - y) >= z,
  keep: (x, y, z, X, Y, Z) => {
    const ex = Math.min(x, X - 1 - x), ey = Math.min(y, Y - 1 - y), tower = ex < 3 && ey < 3, wall = ex < 2 || ey < 2;
    if (!tower && ey < 2 && Math.abs(x - (X - 1) / 2) <= 1 && z >= 2 && z <= 4 && y < Y / 2) return false;      // the gate
    if (tower) return z < Z - 1 || (z === Z - 1 && (ex + ey) % 2 === 0 && (ex === 0 || ey === 0 || ex === 2 || ey === 2));
    if (wall) return z < Z - 4 || (z === Z - 4 && (x + y) % 2 === 0 && (ex === 0 || ey === 0));
    return z < 2;
  },
  bridge: (x, y, z, X, Y, Z) => {
    const deck = Z - 3, m = x % 6;
    if (z === Z - 1) return (y === 0 || y === Y - 1) && x % 2 === 0;        // posts along the parapet
    if (z === Z - 2) return y === 0 || y === Y - 1;                          // the parapet
    if (z === deck) return true;
    if (m <= 1) return z < deck;                                             // piers
    return z === deck - 1 && (m === 2 || m === 5);                           // the haunches of each arch
  },
  whale: (x, y, z, X, Y, Z) => {
    const cy = (Y - 1) / 2, cz = (Z - 1) / 2 - 0.5, bx = X * 0.4, u = (x - bx) / (X * 0.42), v = (y - cy) / (Y * 0.5), w = (z - cz) / (Z * 0.46);
    if (u * u + v * v + w * w <= 1) return true;                             // the body
    if (x > bx && x < X - 2) return Math.abs(y - cy) <= 1.2 && Math.abs(z - cz) <= 1 + (X - 2 - x) * 0.12;      // the tail stock
    if (x >= X - 2) return Math.abs(y - cy) <= Y * 0.45 && Math.abs(z - cz) <= 0.6;                             // the fluke
    return false;
  },
  lighthouse: (x, y, z, X, Y, Z) => {
    const r = Math.hypot(x - (X - 1) / 2, y - (Y - 1) / 2), top = Z - 5;
    if (z < 2) return r <= X / 2 + 0.2;                                      // the rock it stands on
    const R = X / 2 - 1.4;
    if (z < top) return r <= R - (z - 2) * ((R * 0.36) / top) + 0.2;         // the tower, tapering
    if (z === top) return r <= R + 0.9;                                      // the gallery
    if (z < Z - 1) return r <= R * 0.55;                                     // the lantern
    return r <= R * 0.25;
  },
  tree: (x, y, z, X, Y, Z) => {
    const cx = (X - 1) / 2, cy = (Y - 1) / 2, r = Math.hypot(x - cx, y - cy), h = Math.floor(Z * 0.34);
    if (z < h) return r <= X * 0.14 || (z === 0 && r <= X * 0.21);           // the trunk and its foot
    const w = (z - (h + (Z - h) * 0.46)) / ((Z - h) * 0.56);
    return (r / (X * 0.5)) * (r / (X * 0.5)) + w * w <= 1;                   // the crown
  },
  cross: (x, y, z, X, Y, Z) => { const a = Math.max(1, Math.floor(X / 3)), b = Math.max(1, Math.floor(Z / 3)); return (x >= a && x < X - a) || (z >= b && z < Z - b); },
};

/* the cells ahead of a head, as far as the outside edge of its own side; null if that way runs into a wall */
function lane3(B, cell, d) {
  const out = [];
  for (let c = cell, guard = B.N * 2; ;) {
    const i = c * 6 + d, k = B.kind[i];
    if (k === 2 || !guard--) return null;                 // a wall, or taped edges that lead round for ever
    if (k === 1 && !B.tape[i]) { out.dir = d; return out; }
    c = B.nb[i]; d = B.nd[i]; out.push(c);                // on across the flat, or round a taped fold onto the next side
  }
}
/* Tape some of the solid's outside edges: an arrow that reaches a taped edge carries on round it instead of leaving. */
function tapeSolid(B, want, rnd) {
  const groups = new Map();
  for (let c = 0; c < B.N; c++) for (let d = 0; d < 6; d++) {
    const k = c * 6 + d;
    if (B.kind[k] !== 1) continue;
    const f1 = B.cells[c].f, f2 = B.cells[B.nb[k]].f, key = Math.min(f1, f2) * 1000 + Math.max(f1, f2);
    (groups.get(key) || groups.set(key, []).get(key)).push(k);
  }
  const keys = [...groups.keys()].sort((a, b) => a - b);
  for (let i = keys.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [keys[i], keys[j]] = [keys[j], keys[i]]; }
  const stuck = () => { let n = 0; for (let c = 0; c < B.N; c++) for (let d = 0; d < 6; d++) if (B.nb[c * 6 + d] >= 0 && !lane3(B, c, d)) n++; return n; };
  let base = stuck(), placed = 0;
  for (const key of keys) {
    if (placed >= want) break;
    const ks = groups.get(key);
    for (const k of ks) B.tape[k] = 1;
    const now = stuck();
    if (now > base + B.N * 0.3) for (const k of ks) B.tape[k] = 0;      // it would close too many ways out into loops
    else { base = now; placed++; }
  }
  return placed;
}
/* what stops an arrow leaving: { hit: -1 | arrow index, clear: free cells before it, lane } */
function laneOf3(B, occ, A) {
  const lane = lane3(B, A.cells[A.cells.length - 1], A.dir);
  for (let j = 0; j < lane.length; j++) if (occ[lane[j]] >= 0) return { hit: occ[lane[j]], clear: j, lane };
  return { hit: -1, clear: lane.length, lane };
}

/* Arrows go on in the reverse of the order they will leave: each new one needs a clear way out past everything
   already there, so taking them off again in the opposite order always works. */
function buildSolid(B, spec, rnd, ban) {
  const N = B.N, occ = new Int16Array(N).fill(-1), inLane = new Uint8Array(N), arrows = [];
  if (ban) for (const c of ban) occ[c] = -2;             // kept clear for a seal: nothing may lie there, though ways out may cross it
  const lo = spec.minLen || 2, lowFloor = Math.min(lo, 3);
  let floor = lo;                                        // nothing shorter than this goes down (it drops for the last pockets)
  const grow = (h, d) => {
    const ln = lane3(B, h, d);
    if (!ln) return null;                                      // pointing at a wall: it could never leave
    for (const c of ln) if (occ[c] >= 0) return null;
    const mine = new Set(ln); mine.add(h);
    let c = B.nb[h * 6 + (d ^ 1)], bd = B.nd[h * 6 + (d ^ 1)];            // the neck sits straight behind the head
    if (occ[c] !== -1 || mine.has(c)) return null;
    const cells = [h, c]; mine.add(c);
    let blocks = inLane[h] + inLane[c], wraps = bd !== (d ^ 1) ? 1 : 0;
    const want = Math.max(floor, lo + Math.floor(Math.pow(rnd(), 0.9) * (spec.maxLen - lo + 1)));
    while (cells.length < want) {
      let sum = 0; const opt = [];
      for (let e = 0; e < 6; e++) {
        const i = c * 6 + e, q = B.nb[i];
        if (q < 0 || occ[q] !== -1 || mine.has(q)) continue;
        const w = (e === bd ? spec.straight : 1) * (inLane[q] ? spec.cross : 1) * (B.nd[i] !== e ? spec.wrap : 1);
        opt.push([q, B.nd[i], w, B.nd[i] !== e]); sum += w;
      }
      if (!opt.length) break;
      let r = rnd() * sum, o = opt[opt.length - 1];
      for (const x of opt) { r -= x[2]; if (r <= 0) { o = x; break; } }
      c = o[0]; bd = o[1]; cells.push(c); mine.add(c);
      blocks += inLane[c]; if (o[3]) wraps++;
    }
    cells.reverse();
    return { cells, dir: d, lane: ln, blocks, wraps };
  };
  const place = a => {
    for (const c of a.cells) occ[c] = arrows.length;
    for (const c of a.lane) inLane[c]++;
    arrows.push({ cells: a.cells, dir: a.dir });
  };
  const dirsOf = c => { const n = B.cells[c].n >> 1, out = []; for (let d = 0; d < 6; d++) if (d >> 1 !== n) out.push(d); return out; };
  let dry = 0;
  for (;;) {
    // of a few dozen tries the best goes down: one that lies across others' ways out, wraps round an edge, and runs long
    let best = null, bs = -1e9;
    for (let t = 0; t < (N > 500 ? 70 : 40); t++) {
      const h = Math.floor(rnd() * N);
      if (occ[h] !== -1) continue;
      const ds = dirsOf(h), a = grow(h, ds[Math.floor(rnd() * 4)]);
      if (!a || !a.lane.length || a.cells.length < floor) continue;       // (an arrow already at the edge is free whatever happens)
      const s = a.blocks * 2.6 + a.wraps * 1.6 + a.cells.length * 1.15 + Math.min(a.lane.length, 6) * 0.7 + rnd() * 1.6;      // a long way out can be lain across later; a short one cannot
      if (s > bs) { bs = s; best = a; }
    }
    if (best) { place(best); dry = 0; continue; }
    if (++dry < 20) continue;
    if (floor > lowFloor) { floor--; dry = 0; continue; }
    break;
  }
  // then whatever still fits in the pockets that are left, but never a stub of two (unless the block is too small for anything else)
  for (let again = true; again;) {
    again = false;
    for (let h = 0; h < N; h++) {
      if (occ[h] !== -1) continue;
      let best = null;
      for (const d of dirsOf(h)) for (let t = 0; t < 4; t++) {
        const a = grow(h, d), v = a ? a.blocks * 3 + a.cells.length * 2 + (a.lane.length ? 4 : 0) : 0;
        if (a && a.cells.length >= lowFloor && (!best || v > best.v)) { best = a; best.v = v; }
      }
      if (best) { place(best); again = true; }
    }
  }
  return { arrows, occ };
}

/* take the free arrows off in rounds; returns how many rounds it took, or -1 if some never come free */
function peel3(B, arrows) {
  const occ = new Int16Array(B.N).fill(-1), gone = new Uint8Array(arrows.length);
  arrows.forEach((A, i) => { for (const c of A.cells) occ[c] = i; });
  let left = arrows.length, rounds = 0, first = 0;
  const order = [];
  while (left) {
    const free = [];
    for (let i = 0; i < arrows.length; i++) if (!gone[i] && laneOf3(B, occ, arrows[i]).hit < 0) free.push(i);
    if (!free.length) return { rounds: -1, first, order };
    if (!rounds) first = free.length;
    for (const i of free) { gone[i] = 1; order.push(i); for (const c of arrows[i].cells) occ[c] = -1; }
    left -= free.length; rounds++;
  }
  return { rounds, first, order };
}

/* Pin down arrows that start out free: let a neighbour's tail grow into their way out, or drop a short arrow there.
   Every change is kept only if the whole block can still be cleared. */
function tighten3(B, arrows, spec, rnd, ban) {
  const occ = new Int16Array(B.N).fill(-1);
  arrows.forEach((A, i) => { for (const c of A.cells) occ[c] = i; });
  if (ban) for (const c of ban) occ[c] = -2;
  const solvable = () => peel3(B, arrows).rounds > 0, minPlug = Math.min(3, spec.minLen || 2);
  const selfOk = X => { const ln = lane3(B, X.cells[X.cells.length - 1], X.dir); return !!ln && !ln.some(c => X.cells.includes(c)); };      // its own way out must not cross its own body
  const stepDir = (a, b) => { for (let d = 0; d < 6; d++) if (B.nb[a * 6 + d] === b) return B.nd[a * 6 + d]; return -1; };
  for (let pass = 0; pass < 4; pass++) {
    let changed = false;
    for (let ai = 0; ai < arrows.length; ai++) {
      const A = arrows[ai], ln = laneOf3(B, occ, A);
      if (ln.hit >= 0) continue;
      let done = false;
      const cellsHere = ln.lane.slice().sort(() => rnd() - 0.5);      // (none, for an arrow whose head is already at an edge: that one can only be turned round)
      for (const e of cellsHere) {
        if (done) break;
        if (occ[e] !== -1) continue;
        for (let dd = 0; dd < 6 && !done; dd++) {                       // a neighbour's tail steps in
          const q = B.nb[e * 6 + dd]; if (q < 0) continue;
          const xi = occ[q]; if (xi < 0 || xi === ai) continue;
          const X = arrows[xi];
          if (X.cells[0] !== q || X.cells.length > spec.maxLen + 2) continue;
          X.cells.unshift(e); occ[e] = xi;
          if (selfOk(X) && solvable()) done = true; else { X.cells.shift(); occ[e] = -1; }
        }
        for (let dd = 0; dd < 6 && !done; dd++) {                       // or a new two-cell arrow lies across it
          const f = B.nb[e * 6 + dd]; if (f < 0 || occ[f] !== -1) continue;
          for (const cells of [[f, e], [e, f]]) {
            const dir = stepDir(cells[0], cells[1]), N2 = { cells, dir };
            const l2 = lane3(B, cells[1], dir);
            if (!l2 || l2.includes(cells[0])) continue;
            arrows.push(N2); occ[e] = occ[f] = arrows.length - 1;
            if (solvable()) {
              for (let more = 0; more < 3; more++) {               // a plug is a real arrow, not a stub: it grows backwards while the block still clears
                let grew = false;
                for (let d2 = 0; d2 < 6 && !grew; d2++) {
                  const g = B.nb[N2.cells[0] * 6 + d2];
                  if (g < 0 || occ[g] !== -1) continue;
                  N2.cells.unshift(g); occ[g] = arrows.length - 1;
                  if (selfOk(N2) && solvable()) grew = true; else { N2.cells.shift(); occ[g] = -1; }
                }
                if (!grew) break;
              }
              if (N2.cells.length >= minPlug) { done = true; break; }
            }
            for (const c of N2.cells) occ[c] = -1;
            arrows.pop();
          }
        }
      }
      if (!done && A.cells.length >= 2) {                                 // or the arrow is turned end for end, if that way it is held in
        const d0 = stepDir(A.cells[1], A.cells[0]), wasC = A.cells, wasD = A.dir;
        if (d0 >= 0) {
          A.cells = wasC.slice().reverse(); A.dir = d0;
          const l2 = selfOk(A) ? laneOf3(B, occ, A) : null;              // (selfOk is false when it would point at a wall)
          if (l2 && l2.lane.length && l2.hit >= 0 && solvable()) done = true; else { A.cells = wasC; A.dir = wasD; }
        }
      }
      if (done) changed = true;
    }
    if (!changed) break;
  }
  // then close the gaps: any empty cell beside an arrow's tail is taken up by that tail, if the block still clears
  const order = [];
  for (let e = 0; e < B.N; e++) if (occ[e] === -1) order.push(e);
  order.sort(() => rnd() - 0.5);
  for (let pass = 0; pass < 2; pass++) for (const e of order) {
    if (occ[e] !== -1) continue;
    for (let dd = 0; dd < 6; dd++) {
      const q = B.nb[e * 6 + dd]; if (q < 0) continue;
      const xi = occ[q]; if (xi < 0) continue;
      const X = arrows[xi];
      if (X.cells[0] !== q || X.cells.length > spec.maxLen + 3) continue;
      X.cells.unshift(e); occ[e] = xi;
      if (selfOk(X) && solvable()) break;
      X.cells.shift(); occ[e] = -1;
    }
  }
  // and join the short ones on to a neighbour where they meet end to tail: fewer, longer lines
  const near = (a, b) => { for (let d = 0; d < 6; d++) if (B.nb[a * 6 + d] === b) return true; return false; };
  for (let pass = 0; pass < 3; pass++) {
    let changed = false;
    for (const S of arrows.filter(A => A.cells.length <= 3).sort((a, b) => a.cells.length - b.cells.length)) {
      const si = arrows.indexOf(S);
      if (si < 0) continue;
      for (const X of arrows) {
        if (X === S || X.cells.length + S.cells.length > spec.maxLen + 4) continue;
        const k = S.cells.length, pre = near(S.cells[k - 1], X.cells[0]) ? S.cells.slice() : near(S.cells[0], X.cells[0]) ? S.cells.slice().reverse() : null;
        if (!pre) continue;
        const was = X.cells;
        X.cells = pre.concat(was); arrows.splice(si, 1);
        if (selfOk(X) && solvable()) { changed = true; break; }
        arrows.splice(si, 0, S); X.cells = was;
      }
    }
    if (!changed) break;
  }
  return arrows;
}

/* The blocks come in volumes of ten: nine blocks that share a material and a rule, then a monument. A block entry is
   [shape, X, Y, Z, flags]: d dense (fine grid, short arrows), t taped edges, s shells inside (each [X, Y, Z]),
   g seals, w share of two-headed arrows, c countdowns. */
const VOLUMES3 = [
  { name: 'First Folds', sub: 'Plain shapes, to get the turn of them', theme: 'black', mono: ['pyramid', 21, 21, 11, 'The Pyramid'],
    blocks: [['box', 3, 3, 3], ['steps', 4, 3, 3], ['ell', 5, 4, 5], ['tee', 6, 4, 5], ['tower', 6, 6, 5], ['zig', 8, 8, 4], ['house', 7, 6, 7], ['ball', 7, 7, 7], ['jack', 8, 8, 8, { d: 1 }]] },
  { name: 'Walls', sub: 'Shapes with inside corners and holes', theme: 'blue', mono: ['keep', 15, 15, 11, 'The Keep'],
    blocks: [['ring', 5, 4, 5], ['arch', 7, 4, 6], ['ushape', 7, 4, 7], ['tee', 7, 4, 6], ['menger', 6, 6, 6], ['hshape', 8, 4, 8], ['gate', 11, 3, 8], ['cross', 8, 4, 8], ['table', 8, 8, 6, { d: 1 }]] },
  { name: 'Tape', sub: 'Taped edges carry an arrow round the corner', theme: 'kraft', mono: ['bridge', 25, 7, 10, 'The Bridge'],
    blocks: [['box', 5, 5, 5, { t: 1 }], ['house', 8, 7, 8, { t: 2 }], ['glass', 8, 8, 9, { t: 1 }], ['ell', 7, 5, 7, { t: 2 }], ['donut', 11, 11, 4, { t: 2 }], ['tower', 8, 8, 9, { d: 1, t: 2 }],
             ['steps', 9, 5, 6, { t: 2 }], ['arch', 9, 5, 7, { t: 3 }], ['chair', 8, 8, 11, { t: 3 }]] },
  { name: 'Shells', sub: 'Blocks inside blocks', theme: 'forest', mono: ['lighthouse', 13, 13, 22, 'The Lighthouse'],
    blocks: [['box', 6, 6, 6, { s: [[4, 4, 4]] }], ['ball', 9, 9, 9, { t: 1 }], ['house', 9, 8, 9, { s: [[6, 6, 6, 'ball']] }], ['octa', 11, 11, 11, { t: 1 }], ['tower', 9, 9, 10, { s: [[7, 7, 8, 'cone'], [4, 4, 4]] }],
             ['snow', 8, 8, 15, { d: 1, t: 2 }], ['glass', 9, 9, 10, { d: 1, s: [[6, 6, 6, 'jack']] }], ['shroom', 11, 11, 9, { t: 2 }], ['table', 10, 10, 8, { d: 1, s: [[6, 6, 6, 'octa'], [4, 4, 4]], t: 2 }]] },
  { name: 'Seals', sub: 'Red seals, and arrows with two heads', theme: 'blueprint', mono: ['whale', 27, 13, 11, 'The Whale'],
    blocks: [['arch', 8, 5, 7, { g: 2 }], ['heart3', 11, 4, 10, { g: 2, w: 0.15 }], ['zig', 10, 10, 4, { g: 3, w: 0.2 }], ['star3', 13, 4, 13, { g: 3, t: 1 }], ['menger', 8, 8, 8, { g: 3, w: 0.2 }],
             ['cup3', 12, 8, 8, { d: 1, g: 4, w: 0.15 }], ['hshape', 9, 5, 9, { g: 3, t: 2, w: 0.2 }], ['house', 9, 8, 10, { g: 4, w: 0.15 }], ['jack', 11, 11, 11, { d: 1, g: 5, t: 2, w: 0.2 }]] },
  { name: 'Deadlines', sub: 'Arrows that carry pips must leave in that many moves, and every rule at once', theme: 'chalk', mono: ['tree', 15, 15, 20, 'The Tree'],
    blocks: [['cone', 9, 9, 9, { c: 3 }], ['glass', 9, 9, 11, { c: 3, t: 1 }], ['gate', 13, 4, 10, { c: 4, w: 0.15 }], ['donut', 13, 13, 5, { c: 4, g: 2 }], ['chair', 9, 9, 12, { c: 4, t: 1, w: 0.2 }],
             ['ball', 11, 11, 11, { d: 1, c: 5, g: 3 }], ['table', 11, 9, 8, { c: 5, g: 3, t: 2 }], ['snow', 9, 9, 17, { c: 5, g: 3, w: 0.15 }], ['octa', 13, 13, 13, { d: 1, c: 6, g: 4, t: 3, w: 0.2 }]] },
];
/* the monuments that end each volume: the six above, then six more; after twelve they come round again a size up */
const MONUMENTS3 = [['pyramid', 21, 21, 11, 'The Pyramid'], ['keep', 15, 15, 11, 'The Keep'], ['bridge', 25, 7, 10, 'The Bridge'], ['lighthouse', 13, 13, 22, 'The Lighthouse'],
  ['whale', 27, 13, 11, 'The Whale'], ['tree', 15, 15, 20, 'The Tree'], ['temple', 19, 13, 11, 'The Temple'], ['ship', 29, 11, 17, 'The Ship'], ['rocket', 15, 15, 28, 'The Rocket'],
  ['windmill', 21, 13, 26, 'The Windmill'], ['tortoise', 25, 19, 9, 'The Tortoise'], ['teapot', 25, 13, 15, 'The Teapot']];
/* when the monuments come round again they are built another way: longer, taller or squatter, about the same size of job */
const MONUMENTS_II3 = [['pyramid', 27, 15, 8], ['keep', 19, 13, 12], ['bridge', 29, 7, 11], ['lighthouse', 11, 11, 27], ['whale', 31, 11, 12], ['tree', 17, 17, 18],
  ['temple', 21, 11, 12], ['ship', 33, 11, 16], ['rocket', 13, 13, 33], ['windmill', 19, 13, 30], ['tortoise', 29, 21, 8], ['teapot', 27, 15, 14]];
/* After the six hand-made volumes, each new one is put together from the whole shape library: nine different shapes, a
   rule to lean on, growing a size every two volumes. */
const LIB3 = [['ball', 1, 1, 1], ['tower', 1, 1, 1.1], ['donut', 1.25, 1.25, 0.42], ['zig', 1.2, 1.2, 0.45], ['menger', 1, 1, 1], ['jack', 1, 1, 1], ['house', 1, 0.9, 1], ['glass', 0.9, 0.9, 1.15],
  ['heart3', 1.2, 0.4, 1.1], ['star3', 1.3, 0.4, 1.3], ['table', 1.1, 0.9, 0.75], ['snow', 0.85, 0.85, 1.8], ['shroom', 1.2, 1.2, 1], ['cone', 1, 1, 1], ['octa', 1.2, 1.2, 1.2], ['gate', 1.4, 0.4, 1],
  ['ushape', 1, 0.5, 1], ['hshape', 1, 0.55, 1], ['cup3', 1.4, 0.9, 0.9], ['chair', 1, 1, 1.35], ['ring', 1, 0.7, 1], ['arch', 1.1, 0.6, 0.85], ['cross', 1, 0.5, 1], ['steps', 1.1, 0.6, 0.8], ['ell', 1, 0.75, 1], ['tee', 1, 0.6, 0.85]];
const VOL_NAMES3 = ['Round Things', 'Furniture', 'Holes', 'Odd Shapes', 'Towers', 'Hearts and Stars', 'The Workshop', 'Sculpture Garden', 'Knots', 'Heavy Paper', 'The Attic', 'Grand Folds'];
const VOL_RULES3 = [{ sub: 'Arrows tied in pairs leave together', f: k => ({ y: 2 + (k % 3), t: k % 2 }) },
  { sub: 'Taped edges and red seals', f: k => ({ t: 1 + (k % 3), g: k > 2 ? 2 + (k % 3) : 0 }) },
  { sub: 'Blocks inside blocks, and tape', f: k => (k % 3 === 1 ? { s: 1, t: 1 } : { t: 1 + (k % 2) }) },
  { sub: 'Seals and arrows with two heads', f: k => ({ g: 2 + (k % 4), w: 0.12 + 0.02 * (k % 4) }) },
  { sub: 'Countdowns, seals and tape', f: k => ({ c: 3 + (k % 3), g: 1 + (k % 3), t: k % 2 ? 2 : 0 }) },
  { sub: 'Every rule at once', f: k => ({ c: k % 2 ? 4 + (k % 3) : 0, g: 2 + (k % 3), w: 0.15, t: 1 + (k % 3), s: k === 4 ? 1 : 0, y: 1 + (k % 2) }) }];
/* After the hand-made volumes, shapes are dealt from one deck that runs on from volume to volume: a shape comes back only
   once most of the others have had their turn (never within twelve blocks of its last), and each time it comes back it
   has a different build and size, so no two blocks are ever the same shape at the same size. */
const BUILDS3 = [[1, 1, 1], [1.18, 1.18, 0.82], [0.84, 0.84, 1.3], [1.28, 0.92, 0.92], [0.9, 1.22, 1.05], [1.1, 1.1, 1.12]];
const INSIDE3 = ['box', 'ball', 'cone', 'octa', 'jack', 'tower'];
const DEAL3 = { upTo: VOLUMES3.length - 1, vols: [], recent: [], seen: new Map(), used: new Set(), queue: [] };
(() => { for (const V of VOLUMES3) for (const b of V.blocks) { DEAL3.recent.push(b[0]); DEAL3.used.add(b[0] + ':' + b[1] + 'x' + b[2] + 'x' + b[3]); } DEAL3.recent = DEAL3.recent.slice(-12); })();
function deal3(v) {                                      // the volumes are dealt in order, so any one is always dealt the same
  const D = DEAL3;
  while (D.upTo < v) {
    const w = ++D.upTo, g = w - VOLUMES3.length, r = rngFrom(0x2f6b + w * 7919), out = [];
    for (let k = 0; k < 9; k++) {
      if (D.queue.length < 12) { const more = LIB3.map(e => e[0]); for (let i = more.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [more[i], more[j]] = [more[j], more[i]]; } D.queue.push(...more); }
      let at = D.queue.findIndex(sh => !D.recent.includes(sh) && !out.includes(sh));
      if (at < 0) at = D.queue.findIndex(sh => !out.includes(sh));
      const sh = D.queue.splice(at, 1)[0], times = D.seen.get(sh) || 0;
      D.seen.set(sh, times + 1); D.recent.push(sh); if (D.recent.length > 12) D.recent.shift();
      const e = LIB3.find(q => q[0] === sh);
      const thin = sh === 'heart3' || sh === 'star3' || sh === 'gate' || sh === 'ushape' || sh === 'hshape' || sh === 'cross';
      const sz0 = Math.min(sh === 'menger' ? 9 : 15, 8 + Math.floor(k / 2) + Math.min(5, Math.floor(g / 2)) + Math.floor(r() * 3) - 1);
      let dims, key;
      for (let tries = 0; tries < 18; tries++) {                // another build, then a size up or down, until it is one not seen before
        const bd = BUILDS3[(times + w + tries) % BUILDS3.length], sz = Math.max(6, sz0 + [0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, -1, -1, -1, -1, -1, -1][tries]);
        dims = [0, 1, 2].map(a => sz * e[1 + a] * (thin && a === 1 ? 1 : bd[a]));
        const fit = Math.min(1, 18 / Math.max(...dims));                         // never so big that its cells get too small to tap
        dims = dims.map((q, a) => Math.max(thin && a === 1 ? 3 : 4, Math.round(q * fit)));
        key = sh + ':' + dims.join('x');
        if (!D.used.has(key)) break;
      }
      D.used.add(key);
      out.push([sh, dims]);
    }
    D.vols[w] = out;
  }
  return D.vols[v];
}
function volume3(v) {
  if (v < VOLUMES3.length) return VOLUMES3[v];
  const g = v - VOLUMES3.length, lap = Math.floor(v / MONUMENTS3.length), r = rngFrom(0x2f6b + v * 7919);
  const m = MONUMENTS3[v % MONUMENTS3.length], b = lap % 2 ? MONUMENTS_II3[v % MONUMENTS3.length] : m;
  const mono = [b[0], b[1], b[2], b[3], m[4] + (lap ? ' ' + ROMAN3[Math.min(lap, ROMAN3.length - 1)] : '')];
  const rule = VOL_RULES3[g % VOL_RULES3.length];
  const blocks = [], dealt = deal3(v);
  for (let k = 0; k < 9; k++) {
    const [sh, dims] = dealt[k], f = rule.f(k);
    // a block with another inside: the inside is a plainer shape, a size or two smaller every way
    const inner = f.s && Math.min(...dims) >= 8 ? [[Math.min(...dims) - 3, Math.min(...dims) - 3, Math.min(...dims) - 3, INSIDE3[(v + k) % INSIDE3.length]]] : undefined;      // (a thin shape has no room inside)
    blocks.push([sh, dims[0], dims[1], dims[2], Object.assign({}, f, { d: k === 5 || k === 8 ? 1 : 0, s: inner })]);
  }
  return { name: VOL_NAMES3[g % VOL_NAMES3.length] + (g >= VOL_NAMES3.length ? ' ' + ROMAN3[Math.min(Math.floor(g / VOL_NAMES3.length), ROMAN3.length - 1)] : ''),
           sub: rule.sub, theme: SOLID_THEMES[(v * 5 + 3) % SOLID_THEMES.length], mono, blocks };
}
const ROMAN3 = ['', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
const SOLID_THEMES = ['black', 'blue', 'kraft', 'forest', 'blueprint', 'chalk', 'teal', 'oxblood', 'sepia', 'violet', 'night'];
function solidSpec(n) {
  const i = Math.max(0, n - 1), v = Math.floor(i / 10), k = i % 10, vol = volume3(v);
  const seed = (0x51ed270b ^ Math.imul(n, 0x9e3779b1)) >>> 0, theme = vol.theme;
  if (k === 9) {
    const m = vol.mono;
    return { n, vol: v, mono: true, name: m[4], shape: m[0], X: m[1], Y: m[2], Z: m[3], dense: true, tapes: 0, shells: null, gates: 0, twoway: 0, clocks: 0,
             minLen: 4, maxLen: 10, straight: 1.9, cross: 3.6, wrap: 1.6, theme, seed };
  }
  const e = vol.blocks[k], f = e[4] || {}, gold = k === 7, dense = !!f.d && !gold, hard = v * 9 + k, big = Math.max(e[1], e[2], e[3]);
  const longest = clampN(6 + Math.floor(hard / 5), 6, 12) + (big >= 12 ? 4 : big >= 9 ? 2 : 0);          // bigger blocks carry longer arrows
  // the eighth block of every volume has a gold arrow to free; it keeps its shape and tape, but none of the other rules
  if (gold) return { n, vol: v, mono: false, name: '', gold: true, par: [4 + Math.min(3, v), 7 + Math.min(3, v)], shape: e[0], X: e[1], Y: e[2], Z: e[3], dense: false, tapes: f.t || 0, shells: null, gates: 0, twoway: 0, clocks: 0,
                     minLen: 4, maxLen: longest, straight: 2.1, cross: 3.2, wrap: 1.6, theme, seed };
  return { n, vol: v, mono: false, name: '', shape: e[0], X: e[1], Y: e[2], Z: e[3], dense, tapes: f.t || 0, shells: f.s || null, gates: f.g || 0, twoway: f.w || 0, clocks: f.c || 0, ties: f.y || 0,
           minLen: hard < 2 || dense ? 3 : 4, maxLen: dense ? 6 + (big >= 10 ? 1 : 0) : longest,              // a dense block has more, shorter arrows; never stubs
           straight: dense ? 1.7 : 2.1, cross: dense ? 4 : 3.2, wrap: 1.6, theme, seed };
}
/* The extra rules, laid over a block that already clears in a known order (so it still does):
   - seals: a kept-clear cell that stops every way out across it until its key arrow has left. The key is always an arrow
     that leaves before the first arrow needing that cell, so the known order never meets a closed seal.
   - two heads: an arrow whose tail end also has a way off may leave by either end. One more way out never hurts.
   - countdowns: an arrow that must be gone within so many moves. The number is what its own blockers need, plus a
     little, and the hint order is rebuilt to clear those arrows first, earliest deadline first. */
function dress3(B, spec, G, ban, rnd) {
  const arrows = G.arrows, n = arrows.length, pos = new Int32Array(n), occ = new Int16Array(B.N).fill(-1);
  G.order.forEach((i, k) => { pos[i] = k; });
  arrows.forEach((A, i) => { for (const c of A.cells) occ[c] = i; });
  const lanes = arrows.map(A => lane3(B, A.cells[A.cells.length - 1], A.dir));
  const gates = [];
  if (spec.gates) {
    // A seal needs an empty cell that ways out cross. Any arrow of three cells or more can give up its tail cell for
    // one (taking a cell away never makes a block harder to clear), so there are always places to choose from.
    const cand = [];
    for (let g = 0; g < B.N; g++) {
      const own = occ[g];
      if (own >= 0 && (arrows[own].cells[0] !== g || arrows[own].cells.length < 4)) continue;
      let first = n, users = 0;
      for (let i = 0; i < n; i++) if (i !== own && lanes[i].includes(g)) { users++; if (pos[i] < first) first = pos[i]; }
      if (users && first >= 1) cand.push({ g, own, first, users, r: rnd() });
    }
    cand.sort((a, b) => b.users * Math.min(b.first, 8) + b.r - (a.users * Math.min(a.first, 8) + a.r));
    const used = new Set(), cut = new Set();
    for (let loose = 0; loose < 2; loose++) for (const c of cand) {       // (a second, less choosy go if the first came up short)
      if (gates.length >= Math.min(spec.gates, 4)) break;                 // there are four marks to tell them apart by
      if (c.own >= 0 && cut.has(c.own)) continue;                         // one tail cell from any one arrow
      let near = false;
      for (const q of gates) { if (q.cell === c.g) near = true; for (let d = 0; d < 6; d++) if (B.nb[c.g * 6 + d] === q.cell) near = true; }
      if (near || occ[c.g] !== c.own) continue;
      const lo = loose ? 0 : Math.floor(c.first * 0.4), keys = [];
      for (let i = 0; i < n; i++) if (pos[i] < c.first && pos[i] >= lo && !used.has(i) && !arrows[i].cells.includes(c.g)) keys.push(i);
      if (!keys.length) continue;
      const key = keys[Math.floor(rnd() * keys.length)];
      used.add(key);
      if (c.own >= 0) { arrows[c.own].cells.shift(); occ[c.g] = -1; cut.add(c.own); }
      gates.push({ cell: c.g, key, sym: gates.length % 4 });
    }
  }
  const gateAt = new Map(gates.map(g => [g.cell, g]));
  const isKey = new Set(gates.map(g => g.key));
  if (spec.twoway) for (let i = 0; i < n; i++) {
    const A = arrows[i];
    if (isKey.has(i) || rnd() >= spec.twoway) continue;              // (a key arrow carries its mark where the second head would be)
    let d0 = -1;
    for (let e = 0; e < 6; e++) if (B.nb[A.cells[1] * 6 + e] === A.cells[0]) d0 = B.nd[A.cells[1] * 6 + e];
    const back = d0 < 0 ? null : lane3(B, A.cells[0], d0);
    if (!back || back.some(c => A.cells.includes(c))) continue;       // its other end points at a wall, or back across itself
    A.two = true; A.dir0 = d0;
  }
  let order = G.order;
  if (spec.clocks) {
    // what has to leave before each arrow can: whatever lies in its way, the keys of seals in its way, and theirs in turn
    const memo = new Array(n).fill(null);
    const closure = i => {
      if (memo[i]) return memo[i];
      const set = new Set();
      for (const c of lanes[i]) {
        const j = occ[c] >= 0 ? occ[c] : gateAt.has(c) ? gateAt.get(c).key : -1;
        if (j < 0 || j === i || set.has(j)) continue;
        set.add(j);
        for (const k of closure(j)) set.add(k);
      }
      return (memo[i] = set);
    };
    const cand = [];
    for (let i = 0; i < n; i++) { const k = closure(i).size; if (k >= 2 && k <= 7 && !isKey.has(i) && !arrows[i].two) cand.push(i); }
    for (let i = cand.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [cand[i], cand[j]] = [cand[j], cand[i]]; }
    const picked = cand.slice(0, spec.clocks).map(i => ({ i, t: closure(i).size + 1 + 1 + Math.floor(rnd() * 2) })).sort((a, b) => a.t - b.t);
    const gone = new Set(), seq = [];
    for (const p of picked) {
      if (gone.has(p.i)) { p.t = 0; continue; }                         // already swept up on the way to an earlier one: no number
      const need = [...closure(p.i)].filter(j => !gone.has(j)).sort((a, b) => pos[a] - pos[b]);
      for (const j of need) { gone.add(j); seq.push(j); }
      gone.add(p.i); seq.push(p.i);
      if (seq.length + 1 > p.t) p.t = seq.length + 1;                   // deadlines pile up: give it the moves it really takes, and one over
      if (p.t > 9) p.t = 0;                                             // more than nine pips cannot be read
    }
    for (const p of picked) if (p.t > 0) arrows[p.i].timer = p.t;
    order = seq.concat(G.order.filter(i => !gone.has(i)));
  }
  return { gates, order };
}
/* Play a dressed block through by its own rules in the given order: true if it clears with every seal lifted in
   time and every countdown met. (Used by the generator as a last check, and by the tests.) */
function proves3(B, arrows, gates, order) {
  const occ = new Int16Array(B.N).fill(-1), shut = new Map(gates.map(g => [g.cell, g.key])), timer = arrows.map(A => A.timer || 0);
  arrows.forEach((A, i) => { for (const c of A.cells) occ[c] = i; });
  for (const i of order) {
    const ln = laneOf3(B, occ, arrows[i]);
    if (ln.hit >= 0 || ln.lane.some(c => shut.has(c))) return false;
    for (const c of arrows[i].cells) occ[c] = -1;
    for (const [c, k] of shut) if (k === i) shut.delete(c);
    timer[i] = 0;
    for (let j = 0; j < timer.length; j++) if (timer[j] > 0 && --timer[j] === 0) return false;
  }
  return order.length === arrows.length;
}
/* Tied arrows: two arrows on one side, tied tail to tail, that leave together and only when both have a clear way out.
   Walking a known order, the arrow leaving at each step may be tied to one that is already free at that moment, close by on
   the same side; that one then leaves with it. Taking an arrow off sooner only clears ways for the rest, so the block
   still clears in the new order, and from any position the next pair in it is free. Not keys, countdowns or two heads. */
function tie3(B, arrows, gates, order, want, rnd) {
  const n = arrows.length, occ = new Int16Array(B.N).fill(-1), shut = new Map(gates.map(g => [g.cell, g.key])), keys = new Set(gates.map(g => g.key));
  arrows.forEach((A, i) => { A.tie = -1; for (const c of A.cells) occ[c] = i; });
  const free = i => { const ln = laneOf3(B, occ, arrows[i]); return ln.hit < 0 && !ln.lane.some(c => shut.has(c)); };
  const ok = i => { const A = arrows[i]; return !A.two && !(A.timer > 0) && !keys.has(i) && A.cells.length >= 3; };
  const done = new Uint8Array(n), out = [], gap = Math.max(2, Math.floor(n / (want + 1) * 0.55));
  let made = 0, last = -1e9;
  const take = i => { done[i] = 1; out.push(i); for (const c of arrows[i].cells) occ[c] = -1; for (const [c, k] of shut) if (k === i) shut.delete(c); };
  for (let s = 0; s < order.length; s++) {
    const a = order[s];
    if (done[a]) continue;
    let b = -1;
    if (made < want && s - last >= gap && ok(a) && rnd() < 0.7) {
      const ta = B.cells[arrows[a].cells[0]];
      let bd = 1e9;
      for (let t = s + 1; t < order.length; t++) {
        const j = order[t];
        if (done[j] || !ok(j)) continue;
        const tb = B.cells[arrows[j].cells[0]];
        if (tb.f !== ta.f) continue;
        const d = Math.abs(tb.u - ta.u) + Math.abs(tb.v - ta.v);
        if (d < 2 || d > 5 || d >= bd) continue;
        if (!free(j)) continue;
        bd = d; b = j;
      }
    }
    take(a);
    if (b >= 0) { take(b); arrows[a].tie = b; arrows[b].tie = a; made++; last = s; }
  }
  return { order: out, made };
}
/* A gold block: the fewest arrows that must leave so that arrow t can, and an order that works. Blocks have no
   deflectors, so what stands in an arrow's way never changes. Exact for these sizes; null past `cap` steps. */
function rescue3(B, arrows, t, cap) {
  const occ = new Int16Array(B.N).fill(-1);
  arrows.forEach((A, i) => { for (const c of A.cells) occ[c] = i; });
  const blk = arrows.map((A, i) => { const ln = lane3(B, A.cells[A.cells.length - 1], A.dir), s = new Set(); if (!ln) return null; for (const c of ln) if (occ[c] >= 0 && occ[c] !== i) s.add(occ[c]); return s; });
  let best = null, steps = 0;
  const S = new Set([t]);
  const order = () => {
    const left = new Set(S), out = [];
    while (left.size) {
      let moved = false;
      for (const a of left) { let ok = true; for (const x of blk[a]) if (left.has(x)) { ok = false; break; } if (ok) { out.push(a); left.delete(a); moved = true; } }
      if (!moved) return null;
    }
    return out;
  };
  const go = todo => {
    if (++steps > cap) return;
    if (best && S.size >= best.par) return;
    if (!todo.length) { const o = order(); if (o) best = { par: S.size, order: o }; return; }
    const a = todo[todo.length - 1], rest = todo.slice(0, -1), b = blk[a];
    if (!b) return;
    const added = [];
    for (const x of b) if (!S.has(x)) { S.add(x); added.push(x); }
    go(rest.concat(added));
    for (const x of added) S.delete(x);
  };
  go([t]);
  return steps > cap && !best ? null : best && { par: best.par, order: best.order, blk };
}
/* pick the arrow to free: well buried (par within the band), and with arrows free to go that are no help to it */
function pickGold3(B, arrows, lo, hi, rnd) {
  const occ = new Int16Array(B.N).fill(-1), n = arrows.length;
  arrows.forEach((A, i) => { for (const c of A.cells) occ[c] = i; });
  let best = null;
  for (let t = 0; t < n; t++) {
    if (laneOf3(B, occ, arrows[t]).hit < 0) continue;
    const p = rescue3(B, arrows, t, 3000);
    if (!p || p.par < lo || p.par > hi || p.par > n * 0.5) continue;
    const inPlan = new Set(p.order);
    let first = 0;
    for (let b = 0; b < n; b++) if (!inPlan.has(b) && laneOf3(B, occ, arrows[b]).hit < 0) first++;
    if (first < 1) continue;
    const score = -Math.abs(p.par - (lo + hi) / 2) + Math.min(arrows[t].cells.length, 9) * 0.35 + Math.min(first, 4) * 0.5 + rnd() * 0.6;      // a long gold arrow is easy to find and good to watch go
    if (!best || score > best.score) best = { score, t, par: p.par, order: p.order, decoys: first };
  }
  return best;
}
function generateSolid(spec) {
  const B = makeSolid(spec.X, spec.Y, spec.Z, SHAPES3[spec.shape] || SHAPES3.box);
  const taped = spec.tapes ? tapeSolid(B, spec.tapes, rngFrom((spec.seed ^ 0x7a9e31) >>> 0)) : 0;
  const ban = null;
  let best = null;
  const tries = B.N > 500 ? 4 : B.N > 220 ? 8 : 14;
  for (let k = 0; k < tries; k++) {
    const rnd = rngFrom((spec.seed + k * 7919) >>> 0), g = buildSolid(B, spec, rnd, ban);
    tighten3(B, g.arrows, spec, rnd, ban);
    const p = peel3(B, g.arrows);
    if (p.rounds < 0) continue;                                            // cannot happen by construction; never ship one
    let used = 0, wrapped = 0;
    for (const A of g.arrows) {
      used += A.cells.length;
      for (let j = 1; j < A.cells.length; j++) if (B.cells[A.cells[j]].f !== B.cells[A.cells[j - 1]].f) { wrapped++; break; }
    }
    const fill = used / B.N, n = g.arrows.length, stubs = g.arrows.filter(A => A.cells.length <= 3).length;
    const score = fill * 60 + p.rounds * 2.2 - (p.first / n) * 70 + (wrapped / n) * 14 + Math.min(used / n, 9) * 3 - (stubs / n) * 40;
    const cand = { score, arrows: g.arrows, order: p.order, fill, rounds: p.rounds, first: p.first, wrapped };
    if (spec.gold) {                                                      // a gold block takes the best try that has a fair arrow to free
      const pick = pickGold3(B, g.arrows, spec.par[0], spec.par[1], rngFrom((spec.seed ^ (k * 0x2545)) >>> 0));
      if (pick && (!best || !best.gold || score > best.score)) { cand.gold = pick; best = cand; }
      else if (!best || (!best.gold && score > best.score)) best = cand;
      continue;
    }
    if (!best || score > best.score) best = cand;
  }
  let gates = [], order = best.order;
  if (spec.gates || spec.twoway || spec.clocks) {
    const D = dress3(B, spec, best, ban, rngFrom((spec.seed ^ 0xd2e55) >>> 0));
    if (proves3(B, best.arrows, D.gates, D.order)) { gates = D.gates; order = D.order; }
    else for (const A of best.arrows) { A.timer = 0; }                    // (never seen; if it ever were, the block goes out plain rather than unfair)
  }
  let ties = 0;
  if (spec.ties && !spec.gold) {
    const T = tie3(B, best.arrows, gates, order, spec.ties, rngFrom((spec.seed ^ 0x71e5) >>> 0));
    if (proves3(B, best.arrows, gates, T.order)) { order = T.order; ties = T.made; } else for (const A of best.arrows) A.tie = -1;
  }
  if (spec.gold && !best.gold)                                            // no try had a gold arrow in the band: take the nearest fair one
    best.gold = pickGold3(B, best.arrows, Math.max(3, spec.par[0] - 3), spec.par[1] + 5, rngFrom((spec.seed ^ 0x51) >>> 0));
  const out = { box: B, taped, ties, arrows: best.arrows, order, gates, fill: best.fill, rounds: best.rounds, first: best.first, wrapped: best.wrapped };
  if (best.gold) { out.target = best.gold.t; out.par = best.gold.par; out.plan = best.gold.order; out.decoys = best.gold.decoys; }
  return out;
}
/* ================= end paper blocks ================= */
