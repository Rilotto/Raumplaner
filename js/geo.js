/* Raumplaner – Geometrie. Reine Funktionen ohne Oberfläche. Einheit: cm. */
const RP = window.RP = {};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const round = (v, g) => Math.round(v / g) * g;
const fmt = v => String(Math.round(v));
const fmt1 = v => (Math.round(v * 10) / 10).toString().replace('.', ',');
const uid = () => Math.random().toString(36).slice(2, 10);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/* Wände eines Raums: Polygon im Uhrzeigersinn oder gegen, egal */
function walls(r) {
  const p = r.pts, n = p.length;
  return p.map((a, i) => {
    const b = p[(i + 1) % n], dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
    return { a, b, i, len, ux: dx / len, uy: dy / len };
  });
}
function inside(pt, pts) {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i], b = pts[j];
    if ((a.y > pt.y) !== (b.y > pt.y) && pt.x < (b.x - a.x) * (pt.y - a.y) / (b.y - a.y) + a.x) c = !c;
  }
  return c;
}
/* Normale einer Wand, die in den Raum zeigt */
function inNormal(r, w) {
  let nx = -w.uy, ny = w.ux;
  const m = { x: (w.a.x + w.b.x) / 2 + nx * 2, y: (w.a.y + w.b.y) / 2 + ny * 2 };
  if (!inside(m, r.pts)) { nx = -nx; ny = -ny }
  return { x: nx, y: ny };
}
function polyArea(p) {
  let s = 0;
  for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a.x * b.y - b.x * a.y }
  return Math.abs(s) / 2;
}
function bbox(pts) {
  const a = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  for (const p of pts) { a.minX = Math.min(a.minX, p.x); a.maxX = Math.max(a.maxX, p.x); a.minY = Math.min(a.minY, p.y); a.maxY = Math.max(a.maxY, p.y) }
  return a;
}
/* Rechteck eines Möbels in lokalen Koordinaten (x0..x1 quer, y0..y1 tief; +y = Vorderseite) */
function zone(it, x0, y0, x1, y1) {
  const t = it.rot * Math.PI / 180, c = Math.cos(t), s = Math.sin(t);
  return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([lx, ly]) => ({ x: it.x + lx * c - ly * s, y: it.y + lx * s + ly * c }));
}
const toWorld = (it, lx, ly) => { const t = it.rot * Math.PI / 180, c = Math.cos(t), s = Math.sin(t); return { x: it.x + lx * c - ly * s, y: it.y + lx * s + ly * c } };
function corners(it, shrink = 0) { return zone(it, -it.w / 2 + shrink, -it.d / 2 + shrink, it.w / 2 - shrink, it.d / 2 - shrink) }
/* Überschneidung zweier konvexer Polygone (Trennachsen) */
function sat(A, B) {
  for (const P of [A, B]) for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], nx = a.y - b.y, ny = b.x - a.x, l = Math.hypot(nx, ny) || 1;
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (const p of A) { const v = (p.x * nx + p.y * ny) / l; a0 = Math.min(a0, v); a1 = Math.max(a1, v) }
    for (const p of B) { const v = (p.x * nx + p.y * ny) / l; b0 = Math.min(b0, v); b1 = Math.max(b1, v) }
    if (a1 <= b0 + 0.5 || b1 <= a0 + 0.5) return false;
  }
  return true;
}
const polyIn = (P, r) => P.every(p => inside(p, r.pts)) && !r.pts.some(q => inside(q, P));
function rayHit(o, d, segs, min = 0.01) {
  let best = Infinity;
  for (const [a, b] of segs) {
    const ex = b.x - a.x, ey = b.y - a.y, den = d.x * ey - d.y * ex;
    if (Math.abs(den) < 1e-9) continue;
    const ax = a.x - o.x, ay = a.y - o.y, t = (ax * ey - ay * ex) / den, u = (ax * d.y - ay * d.x) / den;
    if (t > min && u >= -1e-6 && u <= 1 + 1e-6) best = Math.min(best, t);
  }
  return best;
}
function swingArc(H, O, len, nrm, steps = 12) {
  const v2 = { x: (O.x - H.x) / len, y: (O.y - H.y) / len }, arc = [];
  for (let k = 0; k <= steps; k++) {
    const t = k / steps * Math.PI / 2;
    arc.push({ x: H.x + len * (nrm.x * Math.cos(t) + v2.x * Math.sin(t)), y: H.y + len * (nrm.y * Math.cos(t) + v2.y * Math.sin(t)) });
  }
  return arc;
}

/* ---------- Öffnungen: Türen, Fenster, Fenstertüren ---------- */
const OPENABLE = ['dreh', 'drehkipp'];
const SASH_KINDS = [['fix', 'Fest'], ['dreh', 'Dreh'], ['drehkipp', 'Drehkipp'], ['schiebe', 'Schiebe']];
const sashes = o => Array.isArray(o.sashes) && o.sashes.length ? o.sashes : [{ kind: 'fix' }];
const sillOf = o => o.type === 'window' ? (o.sill ?? 90) : 0;
const heightOf = o => +o.h || (o.type === 'door' ? 200 : (sillOf(o) < 30 ? 210 : 120));
const isFloor = o => o.type === 'window' && sillOf(o) < 30;
const opName = o => o.type === 'door' ? 'Tür' : isFloor(o) ? 'Fenstertür' : 'Fenster';
const opFrame = o => clamp(+o.frame || 0, 0, Math.max(0, o.w / 2 - 10));
const roomH = r => +r.height || 250;

function opGeom(r, o) {
  const W = walls(r)[o.wall]; if (!W) return null;
  const n = inNormal(r, W), u = { x: W.ux, y: W.uy };
  const A = { x: W.a.x + u.x * o.off, y: W.a.y + u.y * o.off }, B = { x: W.a.x + u.x * (o.off + o.w), y: W.a.y + u.y * (o.off + o.w) };
  const f = opFrame(o), lw = o.w - 2 * f, A2 = { x: A.x + u.x * f, y: A.y + u.y * f }, B2 = { x: B.x - u.x * f, y: B.y - u.y * f };
  const g = { W, n, u, A, B, f, lw, A2, B2 };
  if (o.type === 'door') {
    const H = o.hinge === 'r' ? B2 : A2, O = o.hinge === 'r' ? A2 : B2, sg = o.swing === 'out' ? -1 : 1, arc = swingArc(H, O, lw, { x: n.x * sg, y: n.y * sg });
    Object.assign(g, { H, O, L: arc[0], arc, sector: [H, ...arc] });
  } else {
    const S = sashes(o), sw = lw / S.length;
    g.sash = S.map((sh, k) => {
      const P = { x: A2.x + u.x * sw * k, y: A2.y + u.y * sw * k }, Q = { x: A2.x + u.x * sw * (k + 1), y: A2.y + u.y * sw * (k + 1) }, z = { kind: sh.kind || 'fix', hinge: sh.hinge || 'l', P, Q, w: sw };
      if (OPENABLE.includes(z.kind)) { const H = z.hinge === 'r' ? Q : P, O = z.hinge === 'r' ? P : Q, arc = swingArc(H, O, sw, n); Object.assign(z, { H, L: arc[0], arc, sector: [H, ...arc] }) }
      return z;
    });
  }
  return g;
}
function winZone(r, o, dep) {
  const g = opGeom(r, o); if (!g) return null;
  return [g.A, g.B, { x: g.B.x + g.n.x * dep, y: g.B.y + g.n.y * dep }, { x: g.A.x + g.n.x * dep, y: g.A.y + g.n.y * dep }];
}
function clampOpenings(r) {
  const W = walls(r);
  r.openings = r.openings.filter(o => W[o.wall]);
  for (const o of r.openings) { const L = W[o.wall].len; o.w = clamp(o.w, 10, L); o.off = clamp(o.off, 0, L - o.w) }
}

/* ---------- Grundriss bearbeiten ---------- */
function setWallLength(r, i, L) {
  const W = walls(r)[i], d = L - W.len, e = 0.01;
  if (Math.abs(d) < e) return;
  const b = W.b;
  if (Math.abs(W.uy) < 1e-6) { const dir = Math.sign(W.ux), t = b.x; for (const p of r.pts) if (dir > 0 ? p.x >= t - e : p.x <= t + e) p.x += dir * d }
  else if (Math.abs(W.ux) < 1e-6) { const dir = Math.sign(W.uy), t = b.y; for (const p of r.pts) if (dir > 0 ? p.y >= t - e : p.y <= t + e) p.y += dir * d }
  else { b.x = W.a.x + W.ux * L; b.y = W.a.y + W.uy * L }
  clampOpenings(r);
}
function insertVertex(r, i) {
  const W = walls(r)[i], h = W.len / 2;
  r.pts.splice(i + 1, 0, { x: (W.a.x + W.b.x) / 2, y: (W.a.y + W.b.y) / 2 });
  for (const o of r.openings) { if (o.wall > i) o.wall++; else if (o.wall === i && o.off >= h) { o.wall = i + 1; o.off -= h } }
  clampOpenings(r);
}
function deleteVertex(r, k) {
  const n = r.pts.length; if (n <= 3) return;
  const W = walls(r), prev = (k - 1 + n) % n;
  for (const o of r.openings) if (o.wall === k) { o.wall = prev; o.off += W[prev].len }
  r.pts.splice(k, 1);
  for (const o of r.openings) if (o.wall > k) o.wall--;
  clampOpenings(r);
}
/* Nische in einer geraden Wand: geht nach außen, Öffnungen im Bereich wandern an die Rückwand */
function insertNiche(r, i, off, w, dep) {
  const W = walls(r)[i]; if (!W) return 'Wand nicht gefunden.';
  const L = W.len;
  if (!(w >= 10)) return 'Die Nische muss mindestens 10 cm breit sein.';
  if (!(dep >= 1)) return 'Bitte eine Tiefe von mindestens 1 cm eingeben.';
  if (!(off >= 1 && off + w <= L - 1)) return `Die Nische passt nicht in die Wand (${fmt(L)} cm). Links und rechts muss mindestens 1 cm Wand bleiben.`;
  const n = inNormal(r, W), o = { x: -n.x, y: -n.y }, u = { x: W.ux, y: W.uy }, a = W.a;
  const P1 = { x: a.x + u.x * off, y: a.y + u.y * off }, P4 = { x: a.x + u.x * (off + w), y: a.y + u.y * (off + w) };
  const P2 = { x: P1.x + o.x * dep, y: P1.y + o.y * dep }, P3 = { x: P4.x + o.x * dep, y: P4.y + o.y * dep };
  for (const op of r.openings) {
    if (op.wall > i) { op.wall += 4; continue }
    if (op.wall !== i) continue;
    if (op.off + op.w <= off + 0.01) continue;
    if (op.off >= off + w - 0.01) { op.wall = i + 4; op.off -= off + w; continue }
    op.wall = i + 2; if (op.w > w) op.w = w; op.off = clamp(op.off - off, 0, w - op.w);
  }
  if (r.wallColors) { const wc = {}, base = r.wallColors[i]; for (const k in r.wallColors) { const n = +k; wc[n > i ? n + 4 : n] = r.wallColors[k] } if (base) for (let k = 1; k <= 4; k++) wc[i + k] = base; r.wallColors = wc }
  r.pts.splice(i + 1, 0, P1, P2, P3, P4);
  clampOpenings(r);
  return true;
}
/* Raum aus einer Wandfolge: Längen + Abbiegen (r/l, 90°). Die letzte Wand schließt automatisch. */
function ptsFromWalls(list) {
  let x = 0, y = 0, dx = 1, dy = 0; const pts = [{ x, y }];
  list.forEach((w, k) => {
    x += dx * w.len; y += dy * w.len; pts.push({ x, y });
    if (w.turn === 'l') [dx, dy] = [dy, -dx]; else[dx, dy] = [-dy, dx];
  });
  const close = Math.hypot(x, y);
  if (close < 0.5) pts.pop();
  return { pts, close };
}
/* Polygon so verschieben, dass die linke obere Ecke bei 0/0 liegt */
function normalizePts(pts) { const b = bbox(pts); return pts.map(p => ({ x: Math.round((p.x - b.minX) * 10) / 10, y: Math.round((p.y - b.minY) * 10) / 10 })) }
function selfIntersects(pts) {
  const n = pts.length, seg = i => [pts[i], pts[(i + 1) % n]];
  const cross = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
    if (i === 0 && j === n - 1) continue;
    const [a, b] = seg(i), [c, d] = seg(j);
    if (cross(a, b, c) * cross(a, b, d) < -1e-6 && cross(c, d, a) * cross(c, d, b) < -1e-6) return true;
  }
  return false;
}

Object.assign(RP, { clamp, round, fmt, fmt1, uid, esc, dist, walls, inside, inNormal, polyArea, bbox, zone, toWorld, corners, sat, polyIn, rayHit, swingArc,
  OPENABLE, SASH_KINDS, sashes, sillOf, heightOf, isFloor, opName, opFrame, roomH, opGeom, winZone, clampOpenings,
  setWallLength, insertVertex, deleteVertex, insertNiche, ptsFromWalls, normalizePts, selfIntersects });
