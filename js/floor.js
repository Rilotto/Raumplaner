/* Raumplaner – Gesamtansicht (Startseite).
   Grundsatz: Räume sind die Hauptsache. Der erste Raum liegt fest (Anker). Jeder weitere Raum hängt
   an genau einem Raum, am liebsten über eine gemeinsame Tür. Seine Lage wird nur aus dieser einen
   Verbindung berechnet, nie ausgeglichen. Weitere Berührungen werden nur geprüft. */
const T_IN = 11.5, T_OUT = 30; /* geschätzte Wanddicken, solange nichts gemessen ist */
const tIn = () => +S.tIn || T_IN, tOut = r => +r?.tOut || +S.tOut || T_OUT;

function floors() {
  if (!Array.isArray(S.floors) || !S.floors.length) S.floors = [{ id: 'eg', name: 'Erdgeschoss' }];
  for (const r of S.rooms) if (!S.floors.some(f => f.id === r.floor)) r.floor = S.floors[0].id;
  return S.floors;
}
const floorRooms = () => S.rooms.filter(r => r.floor === UI.floor);
const rotP = (p, a) => a ? { x: p.x * Math.cos(a) - p.y * Math.sin(a), y: p.x * Math.sin(a) + p.y * Math.cos(a) } : { x: p.x, y: p.y };
const toFloor = (r, p) => { const q = rotP(p, r.pa || 0); return { x: q.x + r.pos.x, y: q.y + r.pos.y } };
const wpts = r => r.pts.map(p => toFloor(r, p));
const tintOf = () => 'var(--floor)';
const linkParent = r => r.link && S.rooms.find(x => x.id === r.link.to);
const roomName = id => S.rooms.find(r => r.id === id)?.name || 'Raum';

/* freie Räume ohne Lage nebeneinander stellen */
function ensurePos(fid) {
  const rs = S.rooms.filter(r => r.floor === fid); let x = 0;
  for (const r of rs) if (r.pos) { const b = bbox(wpts(r)); x = Math.max(x, b.maxX + 150) }
  for (const r of rs) if (!r.pos && !r.link) { const b = bbox(r.pts); r.pa = r.pa || 0; r.pos = { x: x - b.minX, y: -b.minY }; x += b.maxX - b.minX + 150; r._np = true }
}

/* ---------- Lage aus den Verbindungen ---------- */
function placeRoom(r, p) {
  const L = r.link, PP = { pts: wpts(p) }, PW = walls(PP);
  let pw, cw, sP = 0, cc = 0;
  if (L.door) {
    const pd = p.openings.find(o => o.id === L.door[0]), cd = r.openings.find(o => o.id === L.door[1]);
    if (!pd || !cd) return false;
    pw = pd.wall; cw = cd.wall; sP = pd.off + pd.w / 2; cc = cd.off + cd.w / 2;
  } else { pw = L.wall; cw = L.my }
  const A = PW[pw], lw = walls(r)[cw]; if (!A || !lw) return false;
  const n = inNormal(PP, A), out = { x: -n.x, y: -n.y }, u = { x: A.ux, y: A.uy }, t = L.t ?? tIn();
  const snap = a => { a = Math.atan2(Math.sin(a), Math.cos(a)); const q = Math.round(a / (Math.PI / 2)) * Math.PI / 2; return Math.abs(a - q) < .01 ? q : a };
  /* Kindwand läuft der Elternwand entgegen; passt die Drehrichtung des Umrisses nicht, gleichläufig */
  let th = snap(Math.atan2(-u.y, -u.x) - Math.atan2(lw.uy, lw.ux)), rev = true;
  const nc = rotP(inNormal(r, lw), th); if (nc.x * out.x + nc.y * out.y < 0) { th = snap(Math.atan2(u.y, u.x) - Math.atan2(lw.uy, lw.ux)); rev = false }
  const s = L.door ? (rev ? sP + cc : sP - cc) : (rev ? L.off + lw.len : L.off);
  const a2 = { x: A.a.x + u.x * s + out.x * t, y: A.a.y + u.y * s + out.y * t }, ra = rotP(lw.a, th);
  r.pa = th; r.pos = { x: a2.x - ra.x, y: a2.y - ra.y };
  return true;
}
function layoutFloor(fid = UI.floor) {
  const rs = S.rooms.filter(r => r.floor === fid), ok = new Set(), moved = [];
  ensurePos(fid);
  for (const r of rs) if (!r.link || !rs.some(p => p.id === r.link.to)) { if (r.link) r.link = null; ok.add(r.id) }
  for (let go = true; go;) {
    go = false;
    for (const r of rs) if (!ok.has(r.id) && ok.has(r.link.to)) {
      const before = r.pos && !r.fresh && { ...r.pos }; delete r.fresh;
      if (!placeRoom(r, S.rooms.find(p => p.id === r.link.to))) r.link = null;
      else if (before && Math.hypot(before.x - r.pos.x, before.y - r.pos.y) > .5) moved.push(r);
      ok.add(r.id); go = true;
    }
  }
  for (const r of rs) if (!ok.has(r.id)) r.link = null; /* Kreis: lösen */
  /* neu dazugekommene Gruppe (z. B. übernommen) samt angehängten Räumen rechts neben die anderen stellen */
  const nr = rs.filter(r => r._np);
  if (nr.length) {
    for (const root of nr) {
      delete root._np; const sub = [root]; for (let i = 0; i < sub.length; i++) for (const c of rs) if (c.link?.to === sub[i].id) sub.push(c);
      const others = rs.filter(r => !sub.includes(r) && r.pos && !r._np); if (!others.length) continue;
      const bb = bbox(sub.flatMap(wpts)), ob = bbox(others.flatMap(wpts)), dx = ob.maxX + 150 - bb.minX, dy = ob.minY - bb.minY;
      root.pos = { x: root.pos.x + dx, y: root.pos.y + dy }; for (const c of sub) if (c !== root) c.fresh = true;
    }
    return layoutFloor(fid);
  }
  return moved;
}

/* ---------- Wände: Berührungen, Nischen, Wandstücke ---------- */
function contacts(rs) {
  const W = new Map(rs.map(r => { const R = { pts: wpts(r) }; return [r.id, walls(R).map(w => ({ ...w, n: inNormal(R, w) }))] }));
  const C = new Map(rs.map(r => [r.id, W.get(r.id).map(() => [])])), pairs = [];
  for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
    const r = rs[i], o = rs[j];
    for (const a of W.get(r.id)) for (const b of W.get(o.id)) {
      if (a.ux * b.ux + a.uy * b.uy > -.995) continue;
      const out = { x: -a.n.x, y: -a.n.y }, d = (b.a.x - a.a.x) * out.x + (b.a.y - a.a.y) * out.y;
      if (d < -25 || d > 45) continue;
      const pr = p => (p.x - a.a.x) * a.ux + (p.y - a.a.y) * a.uy, pb = [pr(b.a), pr(b.b)].sort((x, y) => x - y);
      const s0 = Math.max(0, pb[0]), s1 = Math.min(a.len, pb[1]); if (s1 - s0 < 8) continue;
      const q = p => (p.x - b.a.x) * b.ux + (p.y - b.a.y) * b.uy, P0 = { x: a.a.x + a.ux * s0, y: a.a.y + a.uy * s0 }, P1 = { x: a.a.x + a.ux * s1, y: a.a.y + a.uy * s1 }, sb = [q(P0), q(P1)].sort((x, y) => x - y);
      C.get(r.id)[a.i].push({ o, d, s0, s1 }); C.get(o.id)[b.i].push({ o: r, d, s0: sb[0], s1: sb[1] });
      pairs.push({ r, o, d, a, s0, s1, out });
    }
  }
  return { C, pairs };
}
/* Nische: drei kurze Wände, die aus einer geraden Wand nach außen springen */
function niches(R) {
  const W = walls(R), n = W.length, out = []; if (n < 7) return out;
  for (let k = 0; k < n; k++) {
    const p = W[(k + n - 1) % n], a = W[k], b = W[(k + 1) % n], c = W[(k + 2) % n], q = W[(k + 3) % n];
    if (p.ux * q.ux + p.uy * q.uy < .999 || b.ux * p.ux + b.uy * p.uy < .999) continue;
    const N = inNormal(R, p); if (Math.abs((q.a.x - p.a.x) * N.x + (q.a.y - p.a.y) * N.y) > .5) continue;
    if (a.ux * -N.x + a.uy * -N.y < .99 || c.ux * N.x + c.uy * N.y < .99 || a.len > 60 || Math.abs(a.len - c.len) > .5) continue;
    out.push({ k, dep: a.len, p: p.i, q: q.i, A: a.a, B: c.b, N });
  }
  return out;
}
/* Für einen Raum: Wandbänder (Polygone), freie Wandstücke und Dicke an jeder Stelle */
function wallModel(r, C) {
  const R = { pts: wpts(r) }, W = walls(R), n = W.length, T = tOut(r), nn = niches(R), skip = new Map(), over = {};
  for (const x of nn) { const te = Math.max(T, x.dep + 8); for (const k of [x.k, (x.k + 1) % n, (x.k + 2) % n]) skip.set(k, x); over[x.p] = over[x.q] = te; x.te = te }
  const segs = W.map(w => {
    if (skip.has(w.i)) return [];
    const Tw = over[w.i] ?? T, cs = (C.get(r.id)[w.i] || []).slice().sort((a, b) => a.s0 - b.s0), out = []; let s = 0;
    for (const c of cs) { if (c.s0 > s + .5) out.push({ s0: s, s1: c.s0, t: Tw, free: true }); out.push({ s0: Math.max(s, c.s0), s1: c.s1, t: Math.max(c.d, 0), free: false, c }); s = Math.max(s, c.s1) }
    if (s < w.len - .5) out.push({ s0: s, s1: w.len, t: Tw, free: true });
    return out.filter(x => x.s1 - x.s0 > .3);
  });
  const tAt = (i, end) => { const g = segs[i]; if (!g.length) return skip.has(i) ? 0 : T; return end ? g[g.length - 1].t : g[0].t };
  const bands = [];
  W.forEach((w, i) => {
    const N = inNormal(R, w), out = { x: -N.x, y: -N.y }, prev = W[(i + n - 1) % n], next = W[(i + 1) % n], g = segs[i], Np = inNormal(R, prev);
    const convS = w.ux * Np.x + w.uy * Np.y > .5, convE = next.ux * N.x + next.uy * N.y > .5;
    g.forEach((sg, k) => {
      let s0 = sg.s0, s1 = sg.s1;
      if (k === 0 && s0 < .5 && convS) s0 -= tAt(prev.i, true);
      if (k === g.length - 1 && s1 > w.len - .5 && convE) s1 += tAt(next.i, false);
      const P = s => ({ x: w.a.x + w.ux * s, y: w.a.y + w.uy * s });
      bands.push([P(s0), P(s1), { x: P(s1).x + out.x * sg.t, y: P(s1).y + out.y * sg.t }, { x: P(s0).x + out.x * sg.t, y: P(s0).y + out.y * sg.t }]);
    });
  });
  /* über der Nische nur der Rest der Wand hinter der Nische: die Nische selbst bleibt frei */
  for (const x of nn) { const o = { x: -x.N.x, y: -x.N.y }, P = (p, d) => ({ x: p.x + o.x * d, y: p.y + o.y * d }); bands.push([P(x.A, x.dep), P(x.B, x.dep), P(x.B, x.te), P(x.A, x.te)]) }
  /* Dicke der Wand an einer Stelle (für Türen und Fenster) */
  const thick = (i, s) => { const x = skip.get(i); if (x) return i === (x.k + 1) % n ? x.te - x.dep : x.te; const sg = segs[i].find(g => s >= g.s0 - .5 && s <= g.s1 + .5); return sg ? sg.t : T };
  return { R, W, segs, bands, thick, skip, nn };
}

/* ---------- Zeichnen ---------- */
function pairedDoors() {
  const m = new Map(); for (const r of S.rooms) { if (r.link?.door) { m.set(r.link.door[0], r); m.set(r.link.door[1], r) } for (const o of r.openings) if (o.pair) m.set(o.id, r) } return m;
}
function floorSvg() {
  const v = UI.fv, s = v.s, px = n => n / s, rs = floorRooms(); layoutFloor();
  const { C, pairs } = contacts(rs), PD = pairedDoors(), M = new Map(rs.map(r => [r.id, wallModel(r, C)]));
  let fl = '', items = '', wallsH = '', ops = '', top = '', chips = ''; const plus = [], dims = [];
  for (const r of rs) {
    const m = M.get(r.id), P = m.R.pts, b = bbox(P), sel = UI.fsel === r.id;
    fl += `<polygon data-room="${r.id}" points="${pts(P)}" fill="url(#${r.floorMat === 'fliesen' ? 'pFl' : 'pPk'})" style="cursor:pointer"/>`;
    const its = [...layout(r).items].sort((a, c) => (a.elev || 0) - (c.elev || 0));
    items += `<g pointer-events="none" transform="translate(${r.pos.x} ${r.pos.y}) rotate(${(r.pa || 0) * 180 / Math.PI})">${its.map(it => realSvg(it)).join('')}</g>`;
    wallsH += m.bands.map(q => `<polygon points="${pts(q)}"/>`).join('');
    /* Öffnungen: Lücke durch die ganze Wanddicke, Fenster mit Glaslinien */
    const RR = { ...r, pts: P };
    for (const o of r.openings) {
      const g = opGeom(RR, o); if (!g) continue;
      const tb = m.thick(o.wall, o.off + o.w / 2), no = { x: -g.n.x, y: -g.n.y }, off = (p, d) => ({ x: p.x + no.x * d, y: p.y + no.y * d });
      ops += `<polygon class="fgap" points="${pts([off(g.A, -.6), off(g.B, -.6), off(g.B, tb + .6), off(g.A, tb + .6)])}"/>`;
      if (o.type === 'window') { for (const k of [.2, .5, .8]) ops += ln('fwin', off(g.A2, tb * k), off(g.B2, tb * k)); ops += ln('fwin', g.A2, off(g.A2, tb)) + ln('fwin', g.B2, off(g.B2, tb)) }
      else ops += ln('fdoor', off(g.A2, tb), off(g.B2, tb)) + ln('fdoor', g.A2, g.B2);
    }
    /* gemeinsame Tür nur einmal zeichnen: die Seite, in die sie aufschlägt */
    const hide = new Set(r.openings.filter(o => PD.get(o.id) && o.type === 'door' && o.swing === 'out').map(o => o.id));
    top += `<g pointer-events="none">${openingsSvg({ ...RR, openings: r.openings.filter(o => !hide.has(o.id)) }, s, px, null).top}</g>`;
    /* Name, Fläche, Status */
    const c = labelPt(P), big = (b.maxX - b.minX) * s > 90 && (b.maxY - b.minY) * s > 54;
    if (big) {
      top += `<g pointer-events="none" transform="translate(${c.x} ${c.y})"><text class="rn" text-anchor="middle" y="${-px(2)}" font-size="${px(15)}" stroke-width="${px(4)}">${esc(r.name)}</text><text class="ra" text-anchor="middle" y="${px(15)}" font-size="${px(12.5)}" stroke-width="${px(4)}">${fmt1(Math.abs(polyArea(r.pts)) / 1e4)} m²</text></g>`;
      if (!r.done) chips += chip(c.x, c.y + px(38), 'Entwurf · fertig?', 'draft', `data-done="${r.id}"`, px);
    }
    if (sel) top += `<polygon points="${pts(P)}" fill="none" stroke="var(--accent)" stroke-width="3" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
    /* Plus an Türen und freien Wandstücken, Maße an freien Wänden */
    m.W.forEach((w, i) => {
      if (m.skip.has(i)) return;
      const N = inNormal(m.R, w), o = { x: -N.x, y: -N.y }, at = (sv, d) => ({ x: w.a.x + w.ux * sv + o.x * d, y: w.a.y + w.uy * sv + o.y * d });
      const fr = m.segs[i].filter(g => g.free);
      if (fr.length === 1 && fr[0].s1 - fr[0].s0 > w.len - 1 && w.len * s > 46 && !m.nn.some(x => x.p === i || x.q === i)) dims.push({ ...at(w.len / 2, fr[0].t + px(14)), t: fmt(w.len), a: w });
      if (!r.done || UI.fanim) return;
      for (const g of fr) {
        if (g.s1 - g.s0 < 40) continue;
        const doors = r.openings.filter(op => op.wall === i && op.type === 'door' && !PD.get(op.id) && op.off + op.w / 2 > g.s0 && op.off + op.w / 2 < g.s1);
        for (const d of doors) plus.push({ ...at(d.off + d.w / 2, g.t + px(30)), k: `door:${r.id}:${d.id}`, door: true });
        let cut = [[g.s0, g.s1]];
        for (const d of r.openings.filter(op => op.wall === i && op.type === 'door')) cut = cut.flatMap(([a, z]) => [[a, Math.min(z, d.off - 10)], [Math.max(a, d.off + d.w + 10), z]]).filter(([a, z]) => z - a > 0);
        for (const [a, z] of cut) if (z - a >= 80 && (z - a) * s > 46) plus.push({ ...at((a + z) / 2, g.t + px(34)), k: `wall:${r.id}:${i}:${Math.round(a * 10) / 10}:${Math.round(z * 10) / 10}` });
      }
    });
  }
  /* Beschriftung der Wände zwischen Räumen: Dicke oder Prüfergebnis */
  let issues = 0;
  for (const p of pairs) {
    const lk = p.r.link?.to === p.o.id ? p.r : p.o.link?.to === p.r.id ? p.o : null, mid = (p.s0 + p.s1) / 2;
    const at = { x: p.a.a.x + p.a.ux * mid + p.out.x * p.d / 2, y: p.a.a.y + p.a.uy * mid + p.out.y * p.d / 2 };
    if ((p.s1 - p.s0) * s < 30) continue;
    const small = s < .5;
    if (lk) { if (!small) chips += chip(at.x, at.y, fmt1(p.d), lk.link.tm ? 'meas' : 'est', `data-link="${lk.id}"`, px) }
    else {
      const diff = p.d - tIn(), k = `data-chk="${p.r.id}:${p.o.id}:${fmt1(p.d)}"`;
      if (p.d < -.5) { issues++; chips += chip(at.x, at.y, `überlappt ${fmt(-p.d)} cm`, 'bad', k, px) }
      else if (Math.abs(diff) <= 5) { if (!small) chips += chip(at.x, at.y, Math.abs(diff) < .6 ? 'passt' : `passt (${diff > 0 ? '+' : '−'}${fmt1(Math.abs(diff))})`, 'ok', k, px) }
      else { issues++; chips += chip(at.x, at.y, `Maß prüfen: ${diff > 0 ? '+' : '−'}${fmt1(Math.abs(diff))} cm`, 'warn', k, px) }
    }
  }
  for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
    const A = M.get(rs[i].id).R.pts, B = M.get(rs[j].id).R.pts;
    if (probe(A).some(q => inside(q, B)) || probe(B).some(q => inside(q, A))) { issues++; for (const X of [A, B]) top += `<polygon points="${pts(X)}" fill="rgb(191 82 56/.12)" stroke="var(--warn)" stroke-width="2" vector-effect="non-scaling-stroke" pointer-events="none"/>` }
  }
  UI.fissues = issues;
  let h = fl + items + `<g class="fwall">${wallsH}</g>` + ops + top;
  for (const d of dims) {
    let a = Math.atan2(d.a.uy, d.a.ux) * 180 / Math.PI; if (a > 90) a -= 180; if (a < -90) a += 180;
    h += `<g transform="translate(${d.x} ${d.y}) rotate(${a})" pointer-events="none"><text text-anchor="middle" dominant-baseline="central" font-size="${px(12)}" class="fdim">${d.t}</text></g>`;
  }
  h += chips;
  if (UI.fdim) { const D = M.get(UI.fdim.id); if (D) h += `<path d="M-1e5 -1e5H1e5V1e5H-1e5Z M${pts(D.R.pts).replace(/ /g, ' L')}Z" fill-rule="evenodd" fill="var(--bg)" opacity="${UI.fdim.k}" pointer-events="none"/>` }
  const allP = rs.map(r => M.get(r.id).R.pts), keep = [];
  for (const p of plus) if (!allP.some(P => inside(p, P)) && !keep.some(q => Math.hypot(q.x - p.x, q.y - p.y) * s < 40)) keep.push(p);
  for (const p of keep) h += `<g data-plus="${p.k}" transform="translate(${p.x} ${p.y})" style="cursor:pointer"><circle r="${px(26)}" fill="transparent"/><circle r="${px(p.door ? 17 : 14)}" fill="${p.door ? 'var(--accent)' : 'var(--surface)'}" stroke="var(--accent)" stroke-width="2" vector-effect="non-scaling-stroke"/><path d="M${-px(6.5)} 0H${px(6.5)}M0 ${-px(6.5)}V${px(6.5)}" stroke="${p.door ? 'var(--accent-ink)' : 'var(--accent)'}" stroke-width="2.2" stroke-linecap="round" vector-effect="non-scaling-stroke"/></g>`;
  return h;
}
/* Prüfpunkte 2 cm innerhalb eines Raums: Wandmitten und Ecken (Berühren ist kein Überlappen) */
function probe(P) {
  const R = { pts: P }, out = [];
  for (const w of walls(R)) { const n = inNormal(R, w); out.push({ x: (w.a.x + w.b.x) / 2 + n.x * 2, y: (w.a.y + w.b.y) / 2 + n.y * 2 }) }
  P.forEach((p, i) => { for (const f of [.02, .98]) { const q = P[(i + 1) % P.length], m = { x: p.x + (q.x - p.x) * f, y: p.y + (q.y - p.y) * f }, n = inNormal(R, walls(R)[i]); out.push({ x: m.x + n.x * 2, y: m.y + n.y * 2 }) } });
  return out;
}
function chip(x, y, t, cls, attr, px) {
  const w = px(t.length * 6.6 + 16);
  return `<g class="fchip ${cls}" ${attr} transform="translate(${x} ${y})" style="cursor:pointer"><rect x="${-w / 2}" y="${-px(11)}" width="${w}" height="${px(22)}" rx="${px(11)}"/><text text-anchor="middle" dominant-baseline="central" font-size="${px(11.5)}">${esc(t)}</text></g>`;
}
/* Beschriftung an die Stelle mit dem meisten Platz */
function labelPt(P) {
  const b = bbox(P), c = { x: (b.minX + b.maxX) / 2, y: (b.minY + b.maxY) / 2 }, W = walls({ pts: P });
  if (inside(c, P) && Math.min(...W.map(w => segDist(c, w))) > 60) return c;
  let best = c, bd = -1;
  for (let i = 1; i < 10; i++) for (let j = 1; j < 10; j++) { const q = { x: b.minX + (b.maxX - b.minX) * i / 10, y: b.minY + (b.maxY - b.minY) * j / 10 }; if (!inside(q, P)) continue; const d = Math.min(...W.map(w => segDist(q, w))); if (d > bd + 5) { bd = d; best = q } }
  return best;
}
function segDist(p, w) { const t = clamp(((p.x - w.a.x) * w.ux + (p.y - w.a.y) * w.uy), 0, w.len); return Math.hypot(p.x - (w.a.x + w.ux * t), p.y - (w.a.y + w.uy * t)) }

/* Möbel in der Übersicht: eher wie ein Foto von oben als wie ein Symbol */
function realSvg(it) {
  const w = it.w, d = it.d, x0 = -w / 2, y0 = -d / 2, col = itemColor(it), dk = darker(col, .78), lt = mixW(col, .22), wood = it.finish === 'eiche' || it.finish === 'nussbaum';
  const hang = (it.elev || 0) >= 80 || it.kind === 'Hängeschrank', ns = 'vector-effect="non-scaling-stroke"';
  const R = (x, y, ww, hh, rx, f, extra = '') => `<rect x="${x}" y="${y}" width="${Math.max(0, ww)}" height="${Math.max(0, hh)}" rx="${rx}" fill="${f}" ${extra}/>`;
  const sh = hang ? '' : R(x0 + 2.5, y0 + 4, w, d, 4, 'rgb(20 25 30/.13)');
  let b = '';
  switch (it.kind) {
    case 'Bett': {
      const n = w >= 120 ? 2 : 1, pw = (w - 8 - 6 * (n - 1)) / n;
      b = R(x0, y0, w, d, 4, col) + (wood ? R(x0, y0, w, d, 4, 'url(#grain)') : '') + R(x0 + 4, y0 + 4, w - 8, d - 8, 6, '#F7F5F0');
      for (let k = 0; k < n; k++) b += R(x0 + 4 + k * (pw + 6), y0 + 7, pw, Math.min(42, d * .2), 9, '#FFFFFF', `stroke="#DAD6CE" stroke-width="1" ${ns}`);
      const dy = y0 + d * .34; b += R(x0 + 3, dy, w - 6, y0 + d - 3 - dy, 6, '#DCE3E7') + R(x0 + 3, dy, w - 6, Math.min(18, d * .09), 5, '#EEF2F4') + `<path d="M${x0 + w * .2} ${dy + d * .3}q${w * .3} ${-d * .06} ${w * .6} 0" fill="none" stroke="#C3CDD3" stroke-width="1.2" ${ns}/>`;
      break;
    }
    case 'Sofa': case 'Sessel': {
      const bk = Math.min(22, d * .26), ar = Math.min(17, w * .14), n = it.kind === 'Sessel' ? 1 : w > 170 ? 3 : 2, cw = (w - 2 * ar) / n;
      b = R(x0, y0, w, d, 7, dk) + R(x0 + ar, y0 + bk, w - 2 * ar, d - bk - 2, 4, col);
      for (let k = 0; k < n; k++) b += R(x0 + ar + k * cw + 1.5, y0 + bk + 2, cw - 3, d - bk - 6, 6, lt) + R(x0 + ar + k * cw + 2, y0 + 3, cw - 4, bk - 5, 6, col);
      break;
    }
    case 'Tisch': case 'Schreibtisch':
      b = R(x0, y0, w, d, 3, col) + (wood ? R(x0, y0, w, d, 3, 'url(#grain)') : '') + R(x0 + 2, y0 + 2, w - 4, d - 4, 2, 'none', `stroke="${mixW(col, .35)}" stroke-width="1" ${ns}`);
      if (it.kind === 'Schreibtisch') b += R(-w * .18, y0 + d * .14, w * .36, d * .1, 2, '#2E3236') + R(-w * .2, y0 + d * .5, w * .32, d * .16, 2, '#E9E9E6');
      break;
    case 'Stuhl':
      b = R(x0 + 3, y0 + 4, w - 6, d - 6, 7, col) + (wood ? R(x0 + 3, y0 + 4, w - 6, d - 6, 7, 'url(#grain)') : '') + R(x0 + 2, y0, w - 4, Math.min(8, d * .18), 4, dk);
      break;
    case 'Heizkörper': b = R(x0, y0, w, d, 2, '#F6F6F4', `stroke="#C9CCCD" stroke-width="1" ${ns}`); break;
    case 'Bad':
      if (it.name.match(/WC/)) b = R(x0 + 2, y0, w - 4, d * .3, 4, '#FBFBFA', `stroke="#CDD1D3" stroke-width="1" ${ns}`) + `<ellipse cx="0" cy="${y0 + d * .63}" rx="${w * .4}" ry="${d * .33}" fill="#FFFFFF" stroke="#CDD1D3" stroke-width="1" ${ns}/><ellipse cx="0" cy="${y0 + d * .65}" rx="${w * .24}" ry="${d * .2}" fill="#E8EEF1"/>`;
      else if (it.name.match(/Dusche/)) b = R(x0, y0, w, d, 2, '#EEF3F5', `stroke="#BCC8CE" stroke-width="1" ${ns}`) + `<circle r="${Math.min(w, d) * .05}" fill="#9FB0B8"/>`;
      else if (it.name.match(/Wanne/)) b = R(x0, y0, w, d, 8, '#FFFFFF', `stroke="#CDD1D3" stroke-width="1" ${ns}`) + R(x0 + 7, y0 + 7, w - 14, d - 14, Math.min(w, d) * .3, '#E5EDF0');
      else b = R(x0, y0, w, d, 4, '#FFFFFF', `stroke="#CDD1D3" stroke-width="1" ${ns}`) + R(x0 + w * .2, y0 + d * .25, w * .6, d * .55, 10, '#E8EEF1');
      break;
    default: {
      b = R(x0, y0, w, d, 2.5, col) + (wood ? R(x0, y0, w, d, 2.5, 'url(#grain)') : '') + R(x0 + 2, y0 + 2, w - 4, d - 4, 1.5, 'none', `stroke="${mixW(col, .3)}" stroke-width="1" ${ns}`);
      if (it.front && it.front.kind && it.front.kind !== 'none') b += `<line x1="${x0 + 2}" y1="${-y0 - 1.2}" x2="${-x0 - 2}" y2="${-y0 - 1.2}" stroke="${dk}" stroke-width="2" ${ns}/>`;
      if (it.name.match(/Herd|Kochfeld/)) for (const [cx, cy] of [[-.22, -.2], [.22, -.2], [-.22, .2], [.22, .2]]) b += `<circle cx="${cx * w}" cy="${cy * d}" r="${Math.min(w, d) * .15}" fill="none" stroke="#1C1F22" stroke-width="2" ${ns}/>`;
      if (it.name.match(/Spüle/)) b += R(-w * .3, y0 + d * .18, w * .6, d * .5, 6, '#C9D0D4');
    }
  }
  return `<g transform="translate(${it.x} ${it.y}) rotate(${it.rot || 0})"${hang ? ' opacity=".55"' : ''}>${sh}${b}</g>`;
}
function mixW(c, k) { const m = /^#?([0-9a-f]{6})$/i.exec(String(c)); if (!m) return c; const n = parseInt(m[1], 16), f = v => Math.round(v + (255 - v) * k); return `rgb(${f(n >> 16)} ${f((n >> 8) & 255)} ${f(n & 255)})` }

function fitView(rs, pad) {
  const el = $('#fwrap'), W = el.clientWidth || 800, H = el.clientHeight || 600; pad = pad ?? Math.min(72, Math.max(60, W * .07));
  if (!rs.length) return { s: .5, tx: W / 2, ty: H / 2 };
  const b = bbox(rs.flatMap(wpts)), m = 45, bw = Math.max(b.maxX - b.minX, 1) + 2 * m, bh = Math.max(b.maxY - b.minY, 1) + 2 * m;
  const s = clamp(Math.min((W - 2 * pad) / bw, (H - 2 * pad) / bh), .05, 6);
  return { s, tx: (W - bw * s) / 2 - (b.minX - m) * s, ty: (H - bh * s) / 2 - (b.minY - m) * s };
}
function floorFit() { layoutFloor(); UI.fv = fitView(floorRooms()) }
function drawFloor() {
  const g = $('#fworld'); if (!g || !UI.fv) return; g.innerHTML = floorSvg(); g.setAttribute('transform', `translate(${UI.fv.tx} ${UI.fv.ty}) scale(${UI.fv.s})`);
  factBar();
  const hn = $('#fhint'); if (hn) { const n = UI.fissues || 0; hn.hidden = !n; hn.textContent = n === 1 ? '1 Stelle prüfen' : `${n} Stellen prüfen` }
}
function animFloor(to, ms, done, dim) {
  const from = { ...UI.fv }, t0 = performance.now(), ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) ms = 1;
  UI.fanim = true;
  const step = now => {
    const t = Math.min(1, (now - t0) / ms), e = ease(t);
    UI.fv = { s: from.s * (to.s / from.s) ** e, tx: from.tx + (to.tx - from.tx) * e, ty: from.ty + (to.ty - from.ty) * e };
    if (dim) UI.fdim = { id: dim.id, k: dim.k0 + (dim.k1 - dim.k0) * e };
    drawFloor(); if (t < 1) requestAnimationFrame(step); else { UI.fanim = false; if (dim && !dim.k1) UI.fdim = null; drawFloor(); done?.() }
  };
  requestAnimationFrame(step);
}
/* Übergang Übersicht ↔ Raum: Die Übersicht zoomt genau dorthin, wo der Raum im Bearbeiten steht,
   die übrigen Räume blassen aus, dann wird unsichtbar umgeschaltet. Zurück dasselbe rückwärts. */
function editorView(r) { /* Ansicht der Übersicht, bei der der Raum deckungsgleich mit dem Bearbeiten liegt */
  const fs = $('#fsvg').getBoundingClientRect(), st = $('#stage').getBoundingClientRect(), v = UI.v;
  return { s: v.s, tx: st.left - fs.left + v.tx - v.s * r.pos.x, ty: st.top - fs.top + v.ty - v.s * r.pos.y };
}
function openFromFloor(r) {
  if (UI.fanim) return; UI.fsel = null; layoutFloor();
  const ed = $('#editor'); ed.classList.add('veil');
  openRoom(r.id); $('#rooms').hidden = false; fit(); /* Bearbeiten unsichtbar aufbauen, um Lage und Maßstab zu kennen */
  const to = editorView(r);
  animFloor(to, 420, () => {
    ed.classList.remove('veil'); ed.classList.add('reveal', 'enter'); $('#rooms').hidden = true; UI.fdim = null;
    setTimeout(() => ed.classList.remove('reveal', 'enter'), 400);
  }, { id: r.id, k0: 0, k1: .9 });
}
function backToFloor(r) {
  const same = r && UI.screen === 'editor' && !(UI.vaOff % 360) && UI.v;
  const st = same && $('#stage').getBoundingClientRect(), v = same && { ...UI.v };
  if (r) UI.floor = r.floor; if (UI.rv === '3d' && r) V3.focus = r.id;
  showRooms();
  if (UI.rv !== 'plan' || !r) return;
  layoutFloor(); UI.fsel = null;
  if (same) { const fs = $('#fsvg').getBoundingClientRect(); UI.fv = { s: v.s, tx: st.left - fs.left + v.tx - v.s * r.pos.x, ty: st.top - fs.top + v.ty - v.s * r.pos.y } }
  else UI.fv = fitView([r], 30);
  UI.fdim = { id: r.id, k: .9 }; drawFloor();
  requestAnimationFrame(() => animFloor(fitView(floorRooms()), 460, null, { id: r.id, k0: .9, k1: 0 }));
}
function renderFloor() {
  const fl = floors(); if (!fl.some(f => f.id === UI.floor)) UI.floor = fl[0].id;
  const moved = layoutFloor();
  if (moved.length) toast(moved.length === 1 ? `„${moved[0].name}“ ist mitgewandert.` : `${moved.map(r => r.name).join(', ')} sind mitgewandert.`);
  const rs = floorRooms(), area = rs.reduce((a, r) => a + Math.abs(polyArea(r.pts)), 0) / 1e4;
  $('#floorBar').innerHTML = `<div class="chips">${fl.map(f => `<button data-fl="${f.id}" aria-pressed="${f.id === UI.floor}">${esc(f.name)}</button>`).join('')}<button data-fl="+">+ Etage</button></div><button class="b q hb" id="fhint" hidden></button><span class="hint">${rs.length} ${rs.length === 1 ? 'Raum' : 'Räume'} · ${fmt1(area)} m²</span>`;
  if (UI.rv === 'plan') $('#fnote').textContent = 'Raum antippen öffnet ihn, lange drücken wählt ihn aus (drehen, löschen). Die Plus an Türen und freien Wänden legen einen angrenzenden Raum an. Die Zahl in einer Wand zwischen zwei Räumen ist ihre Dicke; antippen ändert die Verbindung.';
  if (UI.rv !== '3d') compassTurn(northDeg());
  requestAnimationFrame(() => { if (!UI.fv) floorFit(); drawFloor() });
}

/* ---------- Anlegen über Plus, Verbindung bearbeiten ---------- */
function freeRoomsFor(host) {
  const desc = id => S.rooms.filter(x => x.link?.to === id).flatMap(x => [x.id, ...desc(x.id)]);
  const anc = []; for (let p = host; p; p = linkParent(p)) anc.push(p.id);
  return floorRooms().filter(r => r.id !== host.id && !r.link && !anc.includes(r.id) && !desc(r.id).includes(host.id));
}
function plusDialog(key) {
  const [kind, rid, a, b, c] = key.split(':'), host = S.rooms.find(r => r.id === rid); if (!host) return;
  const hd = kind === 'door' ? host.openings.find(o => o.id === a) : null, wi = hd ? hd.wall : +a;
  const span = hd ? null : [+b, +c], free = freeRoomsFor(host), st = { mode: 'neu' };
  const wDef = hd ? Math.max(200, Math.round(hd.w + 120)) : Math.round(Math.min(span[1] - span[0], 450)), oDef = hd ? Math.round((wDef - hd.w) / 2) : 0;
  const { el, close } = dlg(`<h2>${hd ? 'Raum hinter dieser Tür' : 'Raum an dieser Wand'}</h2>
    ${free.length ? `<div class="seg" id="pm"><button data-pm="neu" aria-pressed="true">Neuer Raum</button><button data-pm="alt" aria-pressed="false">Vorhandener Raum</button></div>` : ''}
    <div id="pf"></div>
    <div class="g2">${field('Wanddicke', 't', tIn())}<label class="fl chk"><input type="checkbox" name="tm"> gemessen</label></div>
    <p class="hint">${hd ? 'Die Wanddicke misst du am einfachsten in der Türlaibung. Ohne Messung gelten 11,5 cm als Schätzung.' : 'Ohne Tür fehlt ein gemeinsamer Bezugspunkt. Der neue Raum sitzt bündig am Anfang des freien Wandstücks; den Versatz änderst du danach über die Zahl in der Wand.'}</p>
    <p class="msg" id="pmsg"></p>`, {
    ok: 'Anlegen', onOk: m => {
      const t = numIn(m, 't'), tm = m.querySelector('[name=tm]').checked, msg = x => { m.querySelector('#pmsg').textContent = x; return false };
      if (!(t >= 0 && t <= 100)) return msg('Bitte eine Wanddicke zwischen 0 und 100 cm eingeben.');
      let r;
      if (st.mode === 'alt') {
        r = S.rooms.find(x => x.id === m.querySelector('[name=ex]').value); const sel = m.querySelector('[name=exw]').value; if (!r) return false;
        if (hd) { const cd = r.openings.find(o => o.id === sel); if (!cd) return msg('Der Raum braucht eine Tür, die zu dieser passt.'); r.link = { to: host.id, door: [hd.id, cd.id], t, tm } }
        else r.link = { to: host.id, wall: wi, my: +sel, off: span[0], t, tm };
      } else {
        const w = numIn(m, 'w'), d = numIn(m, 'd'), od = hd ? numIn(m, 'od') : 0;
        if (!(w >= 50 && d >= 50)) return msg('Breite und Tiefe müssen mindestens 50 cm sein.');
        if (hd && !(od >= 0 && od + hd.w <= w)) return msg(`Die Tür (${fmt(hd.w)} cm) muss in die Wand passen: Abstand 0 bis ${fmt(w - hd.w)} cm.`);
        r = newRoom(m.querySelector('[name=n]').value.trim() || 'Raum', rectPts(w, d), roomH(host)); r.floor = host.floor;
        if (hd) {
          const cd = door(0, od, { w: hd.w, frame: hd.frame, h: hd.h, hinge: hd.hinge === 'l' ? 'r' : 'l', swing: hd.swing === 'in' ? 'out' : 'in' });
          r.openings.push(cd); r.link = { to: host.id, door: [hd.id, cd.id], t, tm };
        } else r.link = { to: host.id, wall: wi, my: 0, off: span[0], t, tm };
        S.rooms.push(r);
      }
      commit(); close(); UI.fsel = r.id; layoutFloor(); animFloor(fitView(floorRooms()), 420);
      toast(st.mode === 'alt' ? `„${r.name}“ verbunden.` : `„${r.name}“ angelegt. Öffne ihn für Fenster und Möbel, dann „Aufmaß fertig“.`);
      return false;
    }
  });
  const pf = el.querySelector('#pf');
  const form = () => {
    if (st.mode === 'neu') pf.innerHTML = `<label class="fl">Name<input name="n" id="d-n" value="Raum ${S.rooms.length + 1}"></label>
      <div class="g2">${field(hd ? 'Breite (Wand mit der Tür)' : 'Breite entlang der Wand', 'w', wDef)}${field('Tiefe', 'd', 300)}${hd ? field('Tür ab linker Ecke', 'od', oDef) : ''}</div>
      ${hd ? '<p class="hint">„Linke Ecke“ vom neuen Raum aus gesehen, mit Blick auf die Tür, gemessen bis zur Zarge.</p>' : ''}`;
    else {
      pf.innerHTML = `<div class="g2"><label class="fl">Raum<select name="ex">${free.map(r => `<option value="${r.id}">${esc(r.name)}</option>`).join('')}</select></label><label class="fl">${hd ? 'Seine Tür' : 'Seine Wand'}<select name="exw"></select></label></div>`;
      const upd = () => { const r = S.rooms.find(x => x.id === pf.querySelector('[name=ex]').value); pf.querySelector('[name=exw]').innerHTML = hd ? (r.openings.filter(o => o.type === 'door').map(o => `<option value="${o.id}">Tür an Wand ${o.wall + 1}, ${fmt(o.w)} cm</option>`).join('') || '<option value="">keine Tür</option>') : walls(r).map(w => `<option value="${w.i}">Wand ${w.i + 1} (${fmt(w.len)} cm)</option>`).join('') };
      pf.querySelector('[name=ex]').onchange = upd; upd();
    }
  };
  el.addEventListener('click', e => { const bt = e.target.closest('[data-pm]'); if (!bt) return; st.mode = bt.dataset.pm; el.querySelectorAll('[data-pm]').forEach(x => x.setAttribute('aria-pressed', x === bt)); form() });
  form();
}
function linkDialog(r) {
  const L = r?.link, p = r && linkParent(r); if (!L || !p) return;
  const cd = L.door && r.openings.find(o => o.id === L.door[1]), lw = walls(r)[cd ? cd.wall : L.my], saved = JSON.stringify({ L, cdOff: cd?.off });
  let kept = false;
  const { el, close } = dlg(`<h2>${esc(p.name)} – ${esc(r.name)}</h2>
    <p class="hint">${L.door ? 'Die beiden Räume liegen über die gemeinsame Tür fest.' : 'Verbindung ohne Tür: Die Lage ergibt sich aus dem Versatz entlang der Wand und ist geschätzt.'} Änderungen siehst du sofort im Plan.</p>
    <div class="g2">${field('Wanddicke', 't', L.t ?? tIn())}<label class="fl chk"><input type="checkbox" name="tm"${L.tm ? ' checked' : ''}> gemessen</label>
    ${cd ? field(`Tür in „${esc(r.name)}“ ab Wandanfang`, 'od', Math.round(cd.off * 10) / 10) : field('Versatz entlang der Wand', 'off', Math.round(L.off * 10) / 10)}</div>
    ${cd ? `<p class="hint">Wand ${cd.wall + 1} von „${esc(r.name)}“ ist ${fmt(lw.len)} cm lang, die Tür ${fmt(cd.w)} cm breit.</p>` : `<div class="g2"><button class="b" data-al="a">Bündig an einem Ende</button><button class="b" data-al="b">Bündig am anderen</button></div>`}
    <button class="b q" data-un>Verbindung lösen</button>`, {
    ok: 'Übernehmen', onOk: () => { kept = true; commit(); drawFloor(); return true }
  });
  const live = () => {
    const t = numIn(el, 't'); if (t >= 0 && t <= 100) L.t = t; L.tm = el.querySelector('[name=tm]').checked;
    if (cd) { const o = numIn(el, 'od'); if (o >= 0 && o + cd.w <= lw.len) cd.off = o } else { const o = numIn(el, 'off'); if (isFinite(o)) L.off = o }
    layoutFloor(); drawFloor();
  };
  el.addEventListener('input', live); el.addEventListener('change', live);
  el.addEventListener('click', e => {
    const al = e.target.closest('[data-al]');
    if (al) { const PW = walls({ pts: wpts(p) })[L.wall]; L.off = al.dataset.al === 'a' ? 0 : Math.round((PW.len - lw.len) * 10) / 10; el.querySelector('[name=off]').value = L.off; layoutFloor(); drawFloor() }
    if (e.target.closest('[data-un]')) { kept = true; r.link = null; commit(); close(); drawFloor(); toast(`„${r.name}“ steht jetzt frei. Du kannst ihn verschieben oder über ein Plus neu verbinden.`) }
  });
  /* Abbrechen stellt den alten Stand wieder her */
  const mo = new MutationObserver(() => { if ($('#dlg').classList.contains('open')) return; mo.disconnect(); if (kept) return; const B = JSON.parse(saved); r.link = B.L; if (cd) cd.off = B.cdOff; layoutFloor(); drawFloor() });
  mo.observe($('#dlg'), { attributes: true, attributeFilter: ['class'] });
}

/* ---------- Aktionen für einen ausgewählten Raum (lange drücken oder ziehen) ---------- */
function factBar() {
  const bar = $('#fact'), r = UI.fsel && S.rooms.find(x => x.id === UI.fsel && x.floor === UI.floor);
  if (!bar) return; if (!r || UI.fanim || UI.rv !== 'plan' || !UI.fv) { bar.hidden = true; return }
  const b = bbox(wpts(r)), v = UI.fv, W = $('#fwrap').clientWidth;
  bar.innerHTML = `<b>${esc(r.name)}</b><button class="b q" data-fa="rot" ${r.link ? 'disabled' : ''} aria-label="90 Grad drehen">${ic('rot')}<span>Drehen</span></button><button class="b q" data-fa="open">${ic('room')}<span>Öffnen</span></button><button class="b q d" data-fa="del" aria-label="Löschen">${ic('del')}</button>`;
  bar.hidden = false;
  const x = clamp(((b.minX + b.maxX) / 2) * v.s + v.tx, 10 + bar.offsetWidth / 2, W - 10 - bar.offsetWidth / 2), y = Math.max(8, b.minY * v.s + v.ty - bar.offsetHeight - 14);
  bar.style.transform = `translate(${x - bar.offsetWidth / 2}px, ${y}px)`;
}
/* freien Raum um seine Mitte drehen; angehängte Räume drehen mit */
function rotateRoom(r, deg) {
  if (r.link) { toast(`„${r.name}“ liegt über die Verbindung zu „${roomName(r.link.to)}“ fest und dreht sich mit ihm.`); return }
  const b = bbox(r.pts), lc = { x: (b.minX + b.maxX) / 2, y: (b.minY + b.maxY) / 2 }, c = toFloor(r, lc);
  r.pa = Math.atan2(Math.sin((r.pa || 0) + deg * Math.PI / 180), Math.cos((r.pa || 0) + deg * Math.PI / 180));
  const q = rotP(lc, r.pa); r.pos = { x: c.x - q.x, y: c.y - q.y };
  layoutFloor(); const m = pairSync(r); commit(); drawFloor(); if (m.length) setTimeout(() => toast(m.join(' ')), 1200);
}

/* ---------- Nordrichtung (je Etage): Grad im Uhrzeigersinn von „oben im Plan“ ---------- */
const curFloor = () => floors().find(f => f.id === UI.floor) || floors()[0];
const northDeg = () => +curFloor().north || 0;
function compassTurn(deg) { const n = $('#cneedle'); if (n) n.setAttribute('transform', `rotate(${deg})`) }
function northDialog() {
  const f = curFloor(), old = f.north || 0;
  const NAMES = [[0, 'Oben'], [90, 'Rechts'], [180, 'Unten'], [270, 'Links']];
  const { el } = dlg(`<h2>Wo ist Norden?</h2>
    <p class="hint">Gilt für „${esc(f.name)}“. Die Sonne in der 3D-Ansicht richtet sich danach: morgens Osten, mittags Süden, abends Westen.</p>
    <div class="ncomp"><svg viewBox="-60 -60 120 120"><rect x="-30" y="-22" width="60" height="44" rx="3" class="nplan"/><text y="4" text-anchor="middle" class="nlab">Plan</text><g id="nneedle"><path d="M0-52L7-30H-7Z" class="cn"/><text y="-54" text-anchor="middle" class="nlab">N</text></g></svg></div>
    <p class="hint" style="text-align:center">Welche Seite des Plans zeigt nach Norden?</p>
    <div class="seg" id="nside">${NAMES.map(([d, n]) => `<button data-n="${d}" aria-pressed="${old === d}">${n}</button>`).join('')}</div>
    <label class="fl">Genau einstellen: <b id="nval">${old}°</b><input type="range" id="nrange" min="0" max="359" step="1" value="${old}"></label>
    <label class="fl">Oder mit der Kompass-App: Blick zur Wand, die im Plan oben liegt, zeigt<span class="row" style="gap:8px;align-items:center"><input type="number" id="nhead" inputmode="numeric" min="0" max="359" placeholder="z. B. 30" style="max-width:120px"> Grad</span></label>
    <p class="hint">Stell dich in den Raum, halte das Handy flach vor dich und schau zur oberen Wand. Die Zahl, die die Kompass-App anzeigt, trägst du hier ein.</p>`, {
    ok: 'Übernehmen', onOk: () => { commit(); renderRooms(); toast(`Norden: ${f.north || 0}°`) }
  });
  const set = d => { d = ((Math.round(d) % 360) + 360) % 360; f.north = d; el.querySelector('#nval').textContent = d + '°'; el.querySelector('#nrange').value = d; el.querySelector('#nneedle').setAttribute('transform', `rotate(${d})`); el.querySelectorAll('[data-n]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.n === d)); compassTurn(d); if (window.T3) { applyLight(); req() } };
  set(old);
  el.addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (b) set(+b.dataset.n) });
  el.querySelector('#nrange').addEventListener('input', e => set(+e.target.value));
  el.querySelector('#nhead').addEventListener('input', e => { const h = parseFloat(String(e.target.value).replace(',', '.')); if (isFinite(h)) set(360 - h) });
  const mo = new MutationObserver(() => { if ($('#dlg').classList.contains('open')) return; mo.disconnect(); if (!S.floors.includes(f)) return; const saved = JSON.parse(hist[hp]).floors?.find(x => x.id === f.id)?.north || 0; if (f.north !== saved) { f.north = saved; compassTurn(UI.rv === '3d' && window.T3 ? saved + T3.cam.yaw * 180 / Math.PI : saved); if (window.T3) { applyLight(); req() } } });
  mo.observe($('#dlg'), { attributes: true, attributeFilter: ['class'] });
}

/* ---------- Bedienung ---------- */
(() => {
  const el = $('#fsvg'); let D = null; const ptr = new Map(); let pinch = null;
  const toF = (cx, cy) => { const b = el.getBoundingClientRect(), v = UI.fv; return { x: (cx - b.left - v.tx) / v.s, y: (cy - b.top - v.ty) / v.s } };
  el.addEventListener('pointerdown', e => {
    if (UI.fanim) return;
    el.setPointerCapture(e.pointerId); ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), s0: UI.fv.s, w: toF((a.x + b.x) / 2, (a.y + b.y) / 2) }; D = null; return }
    const hit = e.target.closest('[data-plus],[data-link],[data-chk],[data-done]');
    if (hit) { D = { hit, sx: e.clientX, sy: e.clientY }; return }
    const g = e.target.closest('[data-room]'), w = toF(e.clientX, e.clientY);
    if (g) { const r = S.rooms.find(x => x.id === g.dataset.room); D = { r, sx: e.clientX, sy: e.clientY, ox: w.x - r.pos.x, oy: w.y - r.pos.y, moved: false }; const dd = D; D.lp = setTimeout(() => { if (D === dd && !dd.moved && !dd.warned) { dd.held = true; UI.fsel = r.id; drawFloor(); navigator.vibrate?.(15) } }, 450) }
    else D = { pan: true, sx: e.clientX, sy: e.clientY, tx: UI.fv.tx, ty: UI.fv.ty, moved: false };
  });
  el.addEventListener('pointermove', e => {
    if (!ptr.has(e.pointerId)) return; ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && ptr.size >= 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y), m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, bx = el.getBoundingClientRect(); UI.fv.s = clamp(pinch.s0 * d / pinch.d, .05, 6); UI.fv.tx = m.x - bx.left - pinch.w.x * UI.fv.s; UI.fv.ty = m.y - bx.top - pinch.w.y * UI.fv.s; drawFloor(); return }
    if (!D || D.hit) return; if (!D.moved && Math.hypot(e.clientX - D.sx, e.clientY - D.sy) < 7) return; clearTimeout(D.lp);
    if (D.r && D.r.link) { if (!D.warned) { D.warned = true; toast(`„${D.r.name}“ liegt über die Verbindung zu „${roomName(D.r.link.to)}“ fest. Zum Ändern die Zahl in der Wand antippen.`) } return }
    D.moved = true;
    if (D.pan) { UI.fv.tx = D.tx + e.clientX - D.sx; UI.fv.ty = D.ty + e.clientY - D.sy }
    else { const w = toF(e.clientX, e.clientY); UI.fsel = D.r.id; D.r.pos = { x: w.x - D.ox, y: w.y - D.oy } }
    drawFloor();
  });
  const up = e => {
    if (!ptr.has(e.pointerId)) return; ptr.delete(e.pointerId); if (pinch) { if (ptr.size < 2) pinch = null; D = null; return }
    const d = D; D = null; if (!d) return; clearTimeout(d.lp);
    if (d.hit) {
      const h = d.hit.dataset;
      if (h.plus) plusDialog(h.plus);
      else if (h.link) linkDialog(S.rooms.find(r => r.id === h.link));
      else if (h.done) { const r = S.rooms.find(x => x.id === h.done); r.done = true; commit(); drawFloor(); toast(`„${r.name}“: Aufmaß fertig. Jetzt erscheinen die Plus zum Anbauen.`) }
      else if (h.chk) { const [a, b, dd] = h.chk.split(':'), v = parseFloat(dd.replace(',', '.')); toast(v < 0 ? `„${roomName(a)}“ und „${roomName(b)}“ überlappen um ${fmt1(-v)} cm. Ein Maß stimmt nicht.` : `Zwischen „${roomName(a)}“ und „${roomName(b)}“ bleiben ${dd} cm Wand, erwartet etwa ${fmt1(tIn())} cm.`) }
      return;
    }
    if (d.held) return;
    if (d.r && !d.moved && !d.warned) { openFromFloor(d.r); return }
    if (d.r && d.moved) { const m = pairSync(d.r); commit(); if (m.length) toast(m.join(' ')) }
    if (d.pan && !d.moved && UI.fsel) UI.fsel = null;
    drawFloor();
  };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('wheel', e => { e.preventDefault(); const b = el.getBoundingClientRect(), w = toF(e.clientX, e.clientY), v = UI.fv; v.s = clamp(v.s * Math.exp(-e.deltaY * .0015), .05, 6); v.tx = e.clientX - b.left - w.x * v.s; v.ty = e.clientY - b.top - w.y * v.s; drawFloor() }, { passive: false });
  $('#floorBar').addEventListener('click', e => {
    if (e.target.closest('#fhint')) { toast('Orange oder rot markierte Wände: Dort passen die Maße zweier Räume nicht zusammen. Antippen zeigt die Differenz.'); return }
    const b = e.target.closest('[data-fl]'); if (!b) return;
    if (b.dataset.fl === '+') {
      dlg(`<h2>Neue Etage</h2><label class="fl">Name<input name="n" id="d-fn" value="${['Obergeschoss', 'Dachgeschoss', 'Keller'][S.floors.length - 1] || 'Etage ' + (S.floors.length + 1)}"></label><p class="hint">Räume verschiebst du über die Raumliste („…“ an der Karte) in eine andere Etage oder legst sie mit + neu an.</p>`, {
        ok: 'Anlegen', onOk: m => { const f = { id: uid(), name: m.querySelector('[name=n]').value.trim() || 'Etage' }; S.floors.push(f); UI.floor = f.id; UI.fv = null; commit(); renderRooms() }
      });
    } else { UI.floor = b.dataset.fl; UI.fv = null; UI.fsel = null; renderRooms() }
  });
  $('#fitFloor').onclick = () => { if (UI.rv === '3d') { if (T3) V3.focus ? focusRoom(null) : fly(camFor(null), 600); return } animFloor(fitView(floorRooms()), 300) };
  $('#addFree').onclick = () => roomDialog();
  $('#compass').onclick = northDialog;
  el.addEventListener('contextmenu', e => e.preventDefault());
  $('#fact').addEventListener('click', e => {
    const a = e.target.closest('[data-fa]')?.dataset.fa, r = S.rooms.find(x => x.id === UI.fsel); if (!a || !r) return;
    if (a === 'rot') rotateRoom(r, 90); if (a === 'open') openFromFloor(r); if (a === 'del') delRoomDialog(r);
  });
  let rz; new ResizeObserver(() => { clearTimeout(rz); rz = setTimeout(() => { if (UI.screen === 'rooms' && UI.rv === 'plan') { floorFit(); drawFloor() } }, 80) }).observe(el);
})();
