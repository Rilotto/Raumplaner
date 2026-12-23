/* Raumplaner – gemeinsame Türen und Fenster.
   Eine Öffnung in einer Wand, hinter der ein Nachbarraum liegt, gibt es physisch nur einmal.
   Beide Räume haben je ein Gegenstück; o.pair = { room, op } zeigt auf das andere.
   Wer zuletzt geändert wurde, gibt vor: Breite, Rahmen, Höhe, Anschlag (gespiegelt), Aufschlag
   (umgekehrt) und – außer bei der Verbindungstür – die Lage, die aus der gemeinsamen Wand folgt. */
const mirH = h => h === 'r' ? 'l' : 'r';
const r1 = v => Math.round(v * 10) / 10;
function findOp(roomId, opId) { const r = S.rooms.find(x => x.id === roomId), o = r?.openings.find(x => x.id === opId); return o ? { r, o } : null }
/* Die Tür, über die ein Raum an einem anderen hängt, ist immer ein Paar */
function ensureLinkPairs() {
  for (const c of S.rooms) {
    if (!c.link?.door) continue; const p = S.rooms.find(x => x.id === c.link.to); if (!p) continue;
    const po = p.openings.find(o => o.id === c.link.door[0]), co = c.openings.find(o => o.id === c.link.door[1]); if (!po || !co) continue;
    po.pair = { room: c.id, op: co.id }; co.pair = { room: p.id, op: po.id };
  }
}
const isLinkDoor = (r, o) => r.link?.door?.[1] === o.id || S.rooms.some(c => c.link?.to === r.id && c.link.door?.[0] === o.id);
/* Wo liegt diese Öffnung im Nachbarraum? (gegenüberliegende Wand, Abstand bis 45 cm) */
function partnerSpot(r, o) {
  if (!r.pos) return null;
  const R = { pts: wpts(r) }, g = opGeom(R, o); if (!g) return null;
  const W = g.W, out = { x: -g.n.x, y: -g.n.y };
  for (const q of S.rooms) {
    if (q === r || q.floor !== r.floor || !q.pos) continue;
    for (const w2 of walls({ pts: wpts(q) })) {
      if (W.ux * w2.ux + W.uy * w2.uy > -.995) continue;
      const d = (w2.a.x - W.a.x) * out.x + (w2.a.y - W.a.y) * out.y; if (d < -2 || d > 45) continue;
      const pr = p => (p.x - w2.a.x) * w2.ux + (p.y - w2.a.y) * w2.uy, a = pr(g.A), b = pr(g.B), off = Math.min(a, b);
      if (off + o.w < 1 || off > w2.len - 1) continue;
      return { q, wi: w2.i, off, len: w2.len, fits: off >= -1 && off + o.w <= w2.len + 1 };
    }
  }
  return null;
}
function copyOp(src, dst) {
  for (const k of ['type', 'w', 'frame', 'h', 'sill', 'name']) { if (src[k] === undefined) delete dst[k]; else dst[k] = src[k] }
  if (src.type === 'door') { dst.hinge = mirH(src.hinge || 'l'); dst.swing = src.swing === 'out' ? 'in' : 'out'; delete dst.sashes }
  else { dst.sashes = (src.sashes || []).slice().reverse().map(z => ({ ...z, ...(z.hinge ? { hinge: mirH(z.hinge) } : {}) })); delete dst.hinge; delete dst.swing }
}
/* Nach einer Änderung in Raum r: Gegenstücke nachziehen, neue Öffnungen ins Nachbarzimmer übernehmen */
function pairSync(r, fresh = []) {
  if (!r) return []; layoutFloor(r.floor); ensureLinkPairs();
  const msg = [];
  for (const o of r.openings) {
    if (o.pair) {
      const P = findOp(o.pair.room, o.pair.op);
      if (!P) { delete o.pair; continue }
      copyOp(o, P.o); P.o.pair = { room: r.id, op: o.id };
      if (isLinkDoor(r, o) || isLinkDoor(P.r, P.o)) continue; /* Verbindungstür: Lage ist Messung, der Raum folgt */
      const sp = partnerSpot(r, o);
      if (sp && sp.q === P.r) { P.o.wall = sp.wi; P.o.off = r1(clamp(sp.off, 0, Math.max(0, sp.len - o.w))) }
      else { delete o.pair; delete P.o.pair; msg.push(`${opName(o)} liegt nicht mehr an der Wand zu „${P.r.name}“ und ist jetzt getrennt.`) }
    } else if (fresh.includes(o.id)) {
      const sp = partnerSpot(r, o); if (!sp) continue;
      if (!sp.fits) { msg.push(`${opName(o)} ragt über die Wand von „${sp.q.name}“ hinaus und wurde dort nicht eingesetzt.`); continue }
      const mid = sp.off + o.w / 2, same = sp.q.openings.filter(x => x.wall === sp.wi);
      const near = same.find(x => !x.pair && x.type === o.type && Math.abs(x.off + x.w / 2 - mid) < 10);
      if (near) { copyOp(o, near); near.off = r1(clamp(sp.off, 0, Math.max(0, sp.len - o.w))); near.pair = { room: r.id, op: o.id }; o.pair = { room: sp.q.id, op: near.id }; msg.push(`Mit der Tür in „${sp.q.name}“ gekoppelt.`); continue }
      if (same.some(x => x.off < sp.off + o.w && x.off + x.w > sp.off)) { msg.push(`In „${sp.q.name}“ liegt an dieser Stelle schon eine Öffnung. Nicht gekoppelt.`); continue }
      const n = { id: uid(), type: o.type, wall: sp.wi, off: r1(clamp(sp.off, 0, Math.max(0, sp.len - o.w))) };
      copyOp(o, n); n.pair = { room: r.id, op: o.id }; o.pair = { room: sp.q.id, op: n.id }; sp.q.openings.push(n);
      msg.push(`${opName(o)} auch in „${sp.q.name}“ eingesetzt.`);
    }
  }
  return msg;
}
/* Löschen einer gekoppelten Öffnung: in beiden Räumen oder nur hier */
function delPairedOp(r, o, done) {
  const P = findOp(o.pair.room, o.pair.op); if (!P) { done(false); return }
  const lk = isLinkDoor(r, o) || isLinkDoor(P.r, P.o);
  const { el, close } = dlg(`<h2>${opName(o)} entfernen</h2><p class="hint">Sie gehört auch zu „${esc(P.r.name)}“.${lk ? ` Über diese Tür hängen die beiden Räume zusammen; ohne sie steht „${esc((r.link?.door ? r : P.r).name)}“ danach frei.` : ''}</p>
    <div class="row"><button class="b d" data-x="both">In beiden Räumen entfernen</button><button class="b" data-x="here">Nur hier</button></div>`);
  el.addEventListener('click', e => {
    const x = e.target.closest('[data-x]')?.dataset.x; if (!x) return; close();
    if (x === 'both') P.r.openings = P.r.openings.filter(y => y !== P.o); else delete P.o.pair;
    done(true);
  });
}
