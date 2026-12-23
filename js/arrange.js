/* Raumplaner – Vorschlag: Möbel automatisch anordnen (aus der bisherigen App übernommen, jetzt mit Fronten und Höhen) */
const RULES = {
  Bett: { wall: true, front: 40, side: 55, prio: 1, farDoor: 1 },
  Schrank: { wall: true, front: 70, prio: 2, corner: true, farDoor: .6 },
  Sofa: { wall: true, front: 70, prio: 3, open: true },
  Sessel: { wall: true, front: 50, prio: 4 },
  Schreibtisch: { wall: true, front: 80, prio: 4, likeWin: true },
  Kommode: { wall: true, front: 60, prio: 5, corner: true },
  Regal: { wall: true, front: 50, prio: 6, corner: true },
  Tisch: { wall: false, ring: 60, prio: 7 },
  Sonstiges: { wall: true, front: 40, prio: 8 },
  Stuhl: { wall: false, chair: true, prio: 9 }
};
/* Diese bleiben, wo sie sind: fixierte, hängende, Küche und Bad (stehen in Zeilen bzw. an Anschlüssen) */
const KEEP = ['Heizkörper', 'Unterschrank', 'Hochschrank', 'Hängeschrank', 'Bad'];
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
function frontNeed(it) { const f = it.front || {}; return f.kind === 'tueren' ? it.w / Math.max(1, f.n) : f.kind === 'schubladen' ? it.d - 5 : 0 }
function sideGaps(it, bodies, r) {
  const segs = walls(r).map(w => [w.a, w.b]); for (const P of bodies) for (let k = 0; k < P.length; k++) segs.push([P[k], P[(k + 1) % P.length]]);
  const z = (lx, ly, dx, dy) => { const p = toWorld(it, lx, ly), t = it.rot * Math.PI / 180, c = Math.cos(t), sn = Math.sin(t); return rayHit(p, { x: dx * c - dy * sn, y: dx * sn + dy * c }, segs, -0.01) };
  return { l: z(-it.w / 2, 0, -1, 0), r: z(it.w / 2, 0, 1, 0), f: z(0, it.d / 2, 0, 1), b: z(0, -it.d / 2, 0, -1) };
}
function arrange(seed) {
  const r = room(), W = walls(r), rand = rng(seed), noise = seed ? 25 : 0, src = items().map(i => ({ ...i, front: { ...i.front } }));
  const doors = r.openings.filter(o => o.type === 'door').map(o => opGeom(r, o)).filter(Boolean);
  const wins = r.openings.filter(o => o.type === 'window');
  const winsZ = wins.map(o => ({ P: winZone(r, o, 25), sill: sillOf(o) })).filter(z => z.P);
  const winC = wins.map(o => opGeom(r, o)).filter(Boolean).map(g => ({ x: (g.A.x + g.B.x) / 2, y: (g.A.y + g.B.y) / 2 }));
  const doorC = doors.map(g => ({ x: (g.A.x + g.B.x) / 2, y: (g.A.y + g.B.y) / 2 }));
  const bodies = [], reserved = [...doors.map(g => g.sector), ...doors.map(g => [g.A, g.B, { x: g.B.x + g.n.x * 100, y: g.B.y + g.n.y * 100 }, { x: g.A.x + g.n.x * 100, y: g.A.y + g.n.y * 100 }])];
  for (const o of wins) {
    const g = opGeom(r, o); if (!g) continue; const secs = g.sash.filter(z => z.sector).map(z => z.sector);
    if (isFloor(o)) reserved.push(winZone(r, o, 60), ...secs); else winsZ.push(...secs.map(P => ({ P, sill: sillOf(o) })));
  }
  const placed = [], failed = [], near = (p, L) => L.length ? Math.min(...L.map(q => dist(p, q))) : 0, hits = (P, L) => L.some(Q => sat(P, Q));
  const winHit = (P, h) => winsZ.some(z => h > z.sill && sat(P, z.P));
  function deadPenalty(c) { const g = sideGaps(c, bodies, r); let p = 0; for (const k of ['l', 'r', 'b']) if (isFinite(g[k]) && g[k] > 3 && g[k] < 45) p += 40; return { p, g } }
  const keep = i => i.locked || KEEP.includes(i.kind) || (i.elev || 0) >= 80;
  for (const it of src.filter(keep)) { placed.push(it); if ((it.elev || 0) < 80) bodies.push(corners(it)); if (it.kind === 'Heizkörper') winsZ.push({ P: zone(it, -it.w / 2, it.d / 2, it.w / 2, it.d / 2 + 30), sill: 0 }, { P: zone(it, -it.w / 2, -it.d / 2 - 30, it.w / 2, -it.d / 2), sill: 0 }) }
  const order = src.filter(i => !keep(i)).map(it => ({ it, ru: RULES[it.kind] || RULES.Sonstiges })).sort((a, b) => a.ru.prio - b.ru.prio || b.it.w * b.it.d - a.it.w * a.it.d);
  for (const it of src.filter(keep)) reserved.push(...frontGeom(it).zones);
  const doorZ = reserved.slice();
  function bodyOk(c, relax, ignoreRes) { const P = corners(c, 0.5); if (!polyIn(P, r) || hits(P, bodies)) return false; if (!ignoreRes && hits(P, relax ? doorZ : reserved)) return false; if (!relax && winHit(P, c.h)) return false; return true }
  function tryPlace(it, ru, relax) {
    let best = null; const consider = (c, extra, zones) => { const sc = extra + rand() * noise; if (!best || sc < best.sc) best = { c, sc, zones } };
    if (ru.chair) {
      for (const q of placed.filter(q => q.kind === 'Schreibtisch' || q.kind === 'Tisch')) {
        const sides = q.kind === 'Tisch' ? [0, 90, 180, 270] : [0];
        for (const a of sides) { const rot = (q.rot + a + 180) % 360, t = (q.rot + a) * Math.PI / 180, fx = -Math.sin(t), fy = Math.cos(t), L = (a % 180 ? q.w : q.d) / 2 + it.d / 2 + 2; const c = { ...it, rot, x: q.x + fx * L, y: q.y + fy * L }; if (bodyOk(c, true)) consider(c, a ? 5 : 0, []) }
      }
      if (best) return best; ru = RULES.Sonstiges;
    }
    const front = Math.max(ru.front || 0, frontNeed(it));
    if (ru.wall !== false) {
      for (const w of W) {
        if (w.len < it.w - 0.5) continue; const n = inNormal(r, w), rot = ((Math.atan2(-n.x, n.y) * 180 / Math.PI) % 360 + 360) % 360;
        const steps = []; for (let s = it.w / 2; s <= w.len - it.w / 2 + 0.01; s += 5) steps.push(s); steps.push(w.len - it.w / 2);
        for (const s of steps) {
          const c = { ...it, rot, x: w.a.x + w.ux * s + n.x * it.d / 2, y: w.a.y + w.uy * s + n.y * it.d / 2 }; if (!bodyOk(c, relax)) continue;
          const zs = []; let extra = 0;
          if (front && !relax) { const F = zone(c, -it.w / 2 + 1, it.d / 2, it.w / 2 - 1, it.d / 2 + front); if (hits(F, bodies) || !polyIn(F, r)) continue; zs.push(F) }
          if (ru.side && !relax) {
            const L = zone(c, -it.w / 2 - ru.side, -it.d / 2 + 10, -it.w / 2, it.d / 2), R = zone(c, it.w / 2, -it.d / 2 + 10, it.w / 2 + ru.side, it.d / 2);
            const okL = polyIn(L, r) && !hits(L, bodies), okR = polyIn(R, r) && !hits(R, bodies); if (!okL && !okR) continue; if (okL) zs.push(L); if (okR) zs.push(R); if (!(okL && okR)) extra += 15;
          }
          if (ru.side && winHit(zone(c, -it.w / 2, -it.d / 2, it.w / 2, -it.d / 2 + 20), 999)) extra += 40;
          const { p, g } = deadPenalty(c); extra += p;
          if (ru.corner) extra += Math.min(isFinite(g.l) ? g.l : 999, isFinite(g.r) ? g.r : 999) * .15;
          if (ru.farDoor) extra -= near(c, doorC) * .08 * ru.farDoor;
          if (ru.likeWin) extra += near(c, winC) * .15;
          if (ru.open && isFinite(g.f)) extra -= g.f * .05;
          if (relax && isFinite(g.f)) extra -= g.f * .3;
          consider(c, extra, zs);
        }
      }
    }
    if (!best && (ru.wall === false || relax)) {
      const bb = bbox(r.pts), cen = r.pts.reduce((a, p) => ({ x: a.x + p.x / r.pts.length, y: a.y + p.y / r.pts.length }), { x: 0, y: 0 });
      for (const rot of [0, 90]) for (let x = bb.minX; x <= bb.maxX; x += 10) for (let y = bb.minY; y <= bb.maxY; y += 10) {
        const c = { ...it, rot, x, y }; if (!bodyOk(c, relax)) continue;
        const g = relax ? 0 : (ru.ring || 0), Z = zone(c, -it.w / 2 - g, -it.d / 2 - g, it.w / 2 + g, it.d / 2 + g);
        if (g && (hits(Z, bodies) || !polyIn(zone(c, -it.w / 2 - g + 20, -it.d / 2 - g + 20, it.w / 2 + g - 20, it.d / 2 + g - 20), r))) continue;
        consider(c, dist(c, cen) * .1, g ? [Z] : []);
      }
    }
    return best;
  }
  for (const { it, ru } of order) {
    const best = tryPlace(it, ru, false) || tryPlace(it, ru, true);
    if (best) { const c = best.c; c.x = Math.round(c.x * 10) / 10; c.y = Math.round(c.y * 10) / 10; placed.push(c); bodies.push(corners(c)); reserved.push(...best.zones) }
    else failed.push(it);
  }
  return { placed, failed };
}
function autoArrange(again) {
  const r = room(), cur = layout();
  if (!items().length) { dlg('<h2>Noch keine Möbel im Raum</h2><p class="hint">Stell zuerst alle Möbel in den Raum, die hinein sollen. Wo sie stehen, ist egal.</p>'); return }
  UI.seed = (UI.seed || 0); const res = arrange(UI.seed); UI.seed++;
  const n = r.layouts.filter(l => /^Vorschlag/.test(l.name)).length + 1, lay = { id: uid(), name: 'Vorschlag ' + n, items: [...res.placed, ...res.failed].map(i => ({ ...i, id: uid() })) };
  r.layouts.push(lay); r.activeLayout = lay.id; UI.sel = null; commit(); renderSheet(); render();
  const { el, close } = dlg(`<h2>${esc(lay.name)} ist fertig</h2>
    ${res.failed.length ? `<div class="warnl">${ic('warn')}<span>Kein passender Platz für: ${res.failed.map(i => esc(i.name)).join(', ')}. Diese Möbel stehen an ihrer alten Stelle.</span></div>` : ''}
    <p class="hint">Fixierte und hängende Möbel, Küche und Bad bleiben stehen. Betten kommen mit dem Kopfteil an die Wand, Schränke nicht vor Fenster, vor Türen und Schubladen bleibt Platz. Deine Anordnung bleibt als „${esc(cur.name)}“ erhalten.</p>
    <div class="row"><button class="b" id="again">${ic('wand')}Anderen Vorschlag</button></div>`);
  el.querySelector('#again').onclick = () => { close(); r.layouts = r.layouts.filter(l => l !== lay); r.activeLayout = cur.id; autoArrange(true) };
}
