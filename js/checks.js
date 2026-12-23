/* Raumplaner – Fronten (Türen, Schubladen) und Prüfungen mit Höhen */

const vOverlap = (a0, a1, b0, b1) => a0 < b1 - 0.5 && b0 < a1 - 0.5;
const span = it => [it.elev || 0, (it.elev || 0) + it.h];

/* Öffnungsbereich der Fronten in Weltkoordinaten. +y lokal = Vorderseite */
function frontGeom(it) {
  const f = it.front || { kind: 'none' }, hw = it.w / 2, hd = it.d / 2, out = { kind: f.kind, zones: [], arcs: [], drawer: null, splits: [] };
  const fwd = (() => { const a = toWorld(it, 0, 0), b = toWorld(it, 0, 1); return { x: b.x - a.x, y: b.y - a.y } })();
  const n = Math.max(1, f.n || 1), dw = it.w / n;
  for (let k = 1; k < n; k++) out.splits.push([toWorld(it, -hw + dw * k, hd - Math.min(6, it.d * .15)), toWorld(it, -hw + dw * k, hd)]);
  if (f.kind === 'tueren') {
    for (let k = 0; k < n; k++) {
      const x0 = -hw + dw * k, x1 = x0 + dw, hinge = n === 1 ? f.hinge : (k % 2 ? 'r' : 'l');
      const H = toWorld(it, hinge === 'l' ? x0 : x1, hd), O = toWorld(it, hinge === 'l' ? x1 : x0, hd), arc = swingArc(H, O, dw, fwd, 8);
      out.arcs.push({ H, L: arc[0], arc }); out.zones.push([H, ...arc]);
    }
  } else if (f.kind === 'schubladen') {
    const dep = Math.max(20, it.d - 5); out.drawer = zone(it, -hw + 2, hd, hw - 2, hd + dep); out.zones.push(out.drawer);
  }
  return out;
}

/* Alle Hinweise eines Raums: Map Möbel-id → Liste von Texten */
function checkRoom(r, its) {
  const out = new Map(), add = (id, m) => { if (!out.has(id)) out.set(id, []); const L = out.get(id); if (!L.includes(m)) L.push(m) };
  const polys = its.map(it => corners(it)), H = roomH(r);
  const doors = r.openings.filter(o => o.type === 'door').map(o => ({ o, g: opGeom(r, o) })).filter(x => x.g);
  const wins = r.openings.filter(o => o.type === 'window').map(o => ({ o, g: opGeom(r, o), z: winZone(r, o, 20) })).filter(x => x.g);
  const heats = its.filter(h => h.kind === 'Heizkörper').map(h => ({ id: h.id, P: zone(h, -h.w / 2, h.d / 2, h.w / 2, h.d / 2 + 30), Q: zone(h, -h.w / 2, -h.d / 2 - 30, h.w / 2, -h.d / 2), s: span(h) }));
  its.forEach((it, i) => {
    const [e0, e1] = span(it), P = polys[i];
    if (corners(it, 0.5).some(p => !inside(p, r.pts)) || r.pts.some(p => inside(p, corners(it, 0.5)))) add(it.id, 'Ragt über eine Wand');
    if (e1 > H + 0.5) add(it.id, `Höher als der Raum (${fmt(e1)} von ${fmt(H)} cm)`);
    its.forEach((o, j) => { if (j !== i && sat(P, polys[j]) && vOverlap(e0, e1, ...span(o))) add(it.id, `Überschneidet sich mit „${o.name}“`) });
    if (doors.some(d => e0 < heightOf(d.o) && sat(P, d.g.sector))) add(it.id, 'Steht im Schwenkbereich der Tür');
    if (it.kind !== 'Heizkörper') {
      let blocked = false;
      for (const w of wins) {
        const s0 = sillOf(w.o), s1 = s0 + heightOf(w.o);
        if (vOverlap(e0, e1, s0, s1) && sat(P, w.z)) { add(it.id, isFloor(w.o) ? 'Steht vor einem bodentiefen Fenster' : 'Verdeckt ein Fenster'); blocked = true }
      }
      if (!blocked) for (const w of wins) {
        const s0 = sillOf(w.o), s1 = s0 + heightOf(w.o);
        if (vOverlap(e0, e1, s0, s1) && w.g.sash.some(z => z.sector && sat(P, z.sector))) add(it.id, 'Steht im Öffnungsbereich eines Fensterflügels');
      }
      for (const h of heats) if (h.id !== it.id && vOverlap(e0, e1, h.s[0], h.s[1] + 40) && (sat(P, h.P) || sat(P, h.Q))) add(it.id, 'Steht direkt vor dem Heizkörper');
    }
    const fg = frontGeom(it);
    for (const z of fg.zones) {
      const c = z.reduce((a, p) => ({ x: a.x + p.x / z.length, y: a.y + p.y / z.length }), { x: 0, y: 0 }), zi = z.map(p => { const l = dist(p, c) || 1; return { x: p.x + (c.x - p.x) / l * 1.5, y: p.y + (c.y - p.y) / l * 1.5 } });
      const outside = !polyIn(zi, r);
      const hit = its.find((o, j) => j !== i && vOverlap(e0, e1, ...span(o)) && sat(z, polys[j]));
      if (outside || hit) add(it.id, fg.kind === 'schubladen'
        ? (hit ? `Schubladen stoßen an „${hit.name}“` : 'Schubladen stoßen an die Wand')
        : (hit ? `Türen stoßen an „${hit.name}“` : 'Türen stoßen an die Wand'));
    }
  });
  return out;
}

Object.assign(RP, { vOverlap, span, frontGeom, checkRoom });
