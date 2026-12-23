/* Raumplaner – Oberfläche: Raumübersicht, Editor, Blatt mit Reitern, Eigenschaften, Dialoge */

/* ---------- Symbole ---------- */
const ICONS = {
  back: '<path d="M15 18l-6-6 6-6"/>', undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>', redo: '<path d="m15 14 5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>',
  ruler: '<path d="M3 15 15 3l6 6L9 21z"/><path d="m7 11 2 2M10 8l2 2M13 5l2 2"/>', more: '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>', rot: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>', dup: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', del: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  fit: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', close: '<path d="M6 6l12 12M18 6 6 18"/>', search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  warn: '<path d="M12 3 2 21h20z"/><path d="M12 10v5M12 18v.5"/>', room: '<path d="M4 4h16v16H4z"/><path d="M4 14h6v6"/>', sofa: '<path d="M4 11V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3"/><path d="M2 12a2 2 0 0 1 4 0v3h12v-3a2 2 0 0 1 4 0v5H2z"/><path d="M5 17v2M19 17v2"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', door: '<path d="M6 21V4h9v17"/><path d="M3 21h18M12 12h.5"/>', window: '<rect x="4" y="4" width="16" height="16" rx="1"/><path d="M12 4v16M4 12h16"/>',
  fwin: '<rect x="5" y="3" width="14" height="18" rx="1"/><path d="M12 3v18"/><path d="M3 21h18"/>', niche: '<path d="M3 7h6v6h6V7h6"/><path d="M3 17h18" stroke-dasharray="2 2"/>',
  chevL: '<path d="M15 18l-6-6 6-6"/>', chevR: '<path d="m9 18 6-6-6-6"/>', image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1A1.7 1.7 0 0 0 7 19.4a1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3.6 14H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 9 4.6V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.7 1.7 0 0 0 19.4 9 1.7 1.7 0 0 0 21 10h.1a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.6 1z"/>',
  save: '<path d="M5 3h11l3 3v15H5z"/><path d="M8 3v5h8V3M8 21v-7h8v7"/>', layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>', wand: '<path d="M15 4V2M15 10V8M11 6H9M21 6h-2M3 21 14 10"/>'
};
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;

/* ---------- Zustand ---------- */
let S = loadState(); const FROM_OLD = !!S.fromOld; delete S.fromOld;
let hist = [JSON.stringify(S)], hp = 0;
if (FROM_OLD) setTimeout(() => { save(); toast('Deine Räume aus der bisherigen Version sind übernommen.') }, 700);
const UI = { rv: 'plan', floor: null, fv: null, fsel: null, fsnap: null, screen: 'rooms', roomId: null, tab: 'einrichten', sel: null, tool: null, meas: null, v: { s: 1, tx: 0, ty: 0 }, wv: 0, cat: 'Alle', q: '', cf: new Map(), drag: null, fitted: false };
const room = () => S.rooms.find(r => r.id === UI.roomId) || S.rooms[0];
const layout = (r = room()) => r.layouts.find(l => l.id === r.activeLayout) || r.layouts[0];
const items = () => layout().items;
const selItem = () => UI.sel?.kind === 'item' ? items().find(i => i.id === UI.sel.id) : null;
const selOp = () => UI.sel?.kind === 'op' ? room().openings.find(o => o.id === UI.sel.id) : null;
let savedT;
function save() {
  try { localStorage.setItem(STORE_KEY, hist[hp]) } catch (e) { }
  const el = $('#saved'); el.textContent = 'Speichert …'; clearTimeout(savedT); savedT = setTimeout(() => el.textContent = 'Gespeichert', 500);
}
function commit() {
  if (UI.screen === 'editor' && room()) { room().updated = Date.now(); const m = pairSync(room(), UI.newOps || []); UI.newOps = []; if (m.length) setTimeout(() => toast(m.join(' ')), 40) }
  const j = JSON.stringify(S); if (j === hist[hp]) return;
  hist = hist.slice(0, hp + 1); hist.push(j); if (hist.length > 150) hist.shift(); hp = hist.length - 1; save(); updBar();
}
function restore() {
  S = JSON.parse(hist[hp]); save();
  if (!S.rooms.some(r => r.id === UI.roomId)) { showRooms(); return }
  if (UI.sel?.kind === 'item' && !selItem()) UI.sel = null;
  if (UI.sel?.kind === 'op' && !selOp()) UI.sel = null;
  if ((UI.sel?.kind === 'wall' || UI.sel?.kind === 'vtx') && UI.sel.i >= room().pts.length) UI.sel = null;
  if (UI.screen === 'editor') { renderSheet(); render() } else renderRooms();
}
const undo = () => { if (hp > 0) { hp--; restore(); toast('Rückgängig') } };
const redo = () => { if (hp < hist.length - 1) { hp++; restore() } };

let toastT;
function toast(t, act) {
  const el = $('#toast'); el.textContent = t; el.hidden = false; el.classList.toggle('act', !!act); clearTimeout(toastT);
  if (act) { const b = document.createElement('button'); b.textContent = 'Rückgängig'; b.onclick = () => { el.hidden = true; act() }; el.append(b) }
  toastT = setTimeout(() => el.hidden = true, act ? 6000 : 2600);
}

/* ---------- Raumübersicht ---------- */
function miniSvg(r, cls = '') {
  const bb = bbox(r.pts), pad = Math.max(bb.maxX - bb.minX, bb.maxY - bb.minY) * .05, its = layout(r).items;
  return `<svg class="${cls}" viewBox="${bb.minX - pad} ${bb.minY - pad} ${bb.maxX - bb.minX + 2 * pad} ${bb.maxY - bb.minY + 2 * pad}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">` +
    `<polygon points="${pts(r.pts)}" fill="var(--floor)" stroke="var(--wall)" stroke-width="${pad * .18}" stroke-linejoin="miter"/>` +
    its.map(it => `<polygon points="${pts(corners(it))}" fill="${esc(itemColor(it))}" ${(it.elev || 0) >= 30 ? 'fill-opacity=".5"' : ''} stroke="${darker(itemColor(it), .62)}" stroke-width="${pad * .05}"/>`).join('') + '</svg>';
}
function renderRooms() {
  $('#listView').hidden = UI.rv !== 'liste'; $('#floorView').hidden = UI.rv === 'liste';
  $('#fsvg').style.display = UI.rv === '3d' ? 'none' : ''; $('#v3d').hidden = UI.rv !== '3d';
  if (UI.rv !== '3d' && window.V3) V3.stop();
  document.querySelectorAll('#rview button').forEach(b => b.setAttribute('aria-pressed', b.dataset.rv === UI.rv));
  if (UI.rv === 'plan') { renderFloor(); return }
  if (UI.rv === '3d') { renderFloor(); open3D(); return }
  $('#cards').innerHTML = S.rooms.map(r => {
    const n = layout(r).items.length, cf = checkRoom(r, layout(r).items), bad = [...cf.values()].length;
    return `<div class="card"><button class="pv" data-open="${r.id}" aria-label="${esc(r.name)} öffnen">${miniSvg(r)}</button>
      <div class="meta"><div><b>${esc(r.name)}</b><small>${fmt1(polyArea(r.pts) / 1e4)} m² · ${n} Möbel${bad ? '' : ''}</small>${bad ? `<div class="badge">${ic('warn')} ${bad} ${bad === 1 ? 'Hinweis' : 'Hinweise'}</div>` : ''}</div>
      <button class="b ic q" data-rm="${r.id}" aria-label="Optionen für ${esc(r.name)}">${ic('more')}</button></div></div>`;
  }).join('') + `<button class="card new" id="newCard">${ic('plus')} Neuer Raum</button>`;
}
function showRooms() {
  UI.screen = 'rooms'; UI.sel = null; UI.tool = null; UI.meas = null;
  $('#editor').hidden = true; $('#rooms').hidden = false; renderRooms();
}
function openRoom(id, tab) {
  UI.roomId = id; UI.vaOff = 0; { const rr = S.rooms.find(x => x.id === id); if (rr) UI.floor = rr.floor } UI.screen = 'editor'; UI.sel = null; UI.tool = null; UI.meas = null; UI.wv = 0; if (tab) UI.tab = tab;
  $('#rooms').hidden = true; $('#editor').hidden = false; applySheetDefault(); renderSheet(); requestAnimationFrame(fit);
}

/* ---------- Leiste oben ---------- */
function updBar() {
  if (UI.screen !== 'editor') return;
  const r = room(), n = [...UI.cf.values()].length;
  $('#tName').textContent = r.name;
  $('#tSub').textContent = `${r.layouts.length > 1 ? layout().name + ' · ' : ''}${fmt1(polyArea(r.pts) / 1e4)} m² · Höhe ${fmt(roomH(r))} cm`;
  $('#undo').disabled = $('#undo2').disabled = hp <= 0; $('#redo').disabled = hp >= hist.length - 1;
  const hb = $('#hints'); hb.hidden = !n; hb.innerHTML = `${ic('warn')}<span>${n}</span>`; hb.setAttribute('aria-label', `${n} Hinweise anzeigen`);
  $('#meas').setAttribute('aria-pressed', UI.tool === 'meas');
}

/* ---------- Blatt (unten) bzw. Seitenpanel ---------- */
const sideLayout = () => matchMedia('(min-width:1000px) and (orientation:landscape),(min-width:1200px)').matches;
function applySheetDefault() {
  if (sideLayout()) return;
  const h = innerHeight, phone = innerWidth < 600;
  setSheet(phone ? Math.round(h * .36) : Math.round(h * .42));
}
function setSheet(px) { const max = $('#editor').clientHeight - 140; document.documentElement.style.setProperty('--sheetH', clamp(px, 150, Math.max(160, max)) + 'px') }
function ensureSheet(min) { if (sideLayout()) return; const cur = $('#sheet').clientHeight; if (cur < min) setSheet(min) }
(() => {
  const g = $('#grip'); let st = null;
  g.addEventListener('pointerdown', e => { g.setPointerCapture(e.pointerId); st = { y: e.clientY, h: $('#sheet').clientHeight } });
  g.addEventListener('pointermove', e => { if (st) setSheet(st.h + st.y - e.clientY) });
  const end = () => { if (!st) return; st = null; requestAnimationFrame(render) };
  g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end);
})();

const num = (label, f, val, sc, u = 'cm', extra = '') => `<label class="fl u" data-u="${u}">${label}<input type="number" inputmode="decimal" id="f-${sc}-${f}" data-f="${f}" data-s="${sc}" value="${Math.round(val * 10) / 10}" ${extra}></label>`;
const seg = (act, opts, cur, extra = '') => `<div class="seg">${opts.map(([v, l]) => `<button data-a="${act}" data-v="${v}" ${extra} aria-pressed="${String(cur) === String(v)}">${l}</button>`).join('')}</div>`;

function renderSheet() {
  if (UI.screen !== 'editor') return;
  document.querySelectorAll('.tabs button').forEach(b => { const t = b.dataset.tab; b.setAttribute('aria-selected', t === UI.tab); b.innerHTML = ic({ raum: 'room', einrichten: 'sofa', ansicht: 'eye' }[t]) + `<span>${{ raum: 'Raum', einrichten: 'Einrichten', ansicht: 'Ansicht' }[t]}</span>` });
  $('#work').classList.toggle('wide', UI.tab === 'ansicht');
  const b = $('#body'), it = selItem();
  let h = '';
  if (UI.tab === 'ansicht') h = viewPanel();
  else if (it && UI.tab === 'einrichten') h = itemPanel(it);
  else if (UI.tab === 'raum' && UI.sel?.kind === 'wall') h = wallPanel();
  else if (UI.tab === 'raum' && UI.sel?.kind === 'vtx') h = vtxPanel();
  else if (UI.tab === 'raum' && selOp()) h = opPanel(selOp());
  else h = UI.tab === 'raum' ? roomPanel() : libPanel();
  b.innerHTML = h;
  if (UI.tab === 'ansicht') requestAnimationFrame(drawElev);
  updBar();
}

/* Reiter „Raum“ ohne Auswahl */
function roomPanel() {
  const r = room(), place = UI.tool?.place;
  const btn = (k, l) => `<button class="b" data-a="place" data-v="${k}" aria-pressed="${place === k}">${ic(k === 'fwin' ? 'fwin' : k)}${l}</button>`;
  return `<div class="sec"><button class="sw" data-a="done" role="switch" aria-checked="${!!r.done}"><i></i>Aufmaß fertig</button><p class="hint">${r.done ? 'In der Übersicht erscheinen an Türen und freien Wänden Plus zum Anbauen.' : 'Wenn alle Wände, Türen und Fenster stimmen, einschalten. Erst dann kann man in der Übersicht Räume anbauen.'}</p></div>
  <div class="sec"><div class="g2"><label class="fl">Raumname<input id="f-room-name" data-f="name" data-s="room" value="${esc(r.name)}"></label>${num('Raumhöhe', 'height', roomH(r), 'room')}</div></div>
  <div class="sec"><h3>Einsetzen</h3><div class="g2">${btn('door', 'Tür')}${btn('window', 'Fenster')}${btn('fwin', 'Fenstertür')}${btn('niche', 'Nische')}</div>
    <p class="hint">${place ? 'Tippe jetzt im Grundriss auf die Wand, an der es sitzen soll.' : 'Wähle, was du einsetzen willst, und tippe dann auf die Wand.'}</p></div>
  <div class="sec"><h3>Form</h3><p class="hint">Ecken und Wände im Grundriss ziehen. Eine Wand antippen, um ihre Länge einzugeben oder eine Ecke einzufügen.</p>
    <div class="row"><button class="b" data-a="reshape">${ic('room')}Form neu aus Maßen</button></div></div>
  <div class="sec"><h3>Boden</h3>${seg('floor', FLOORS, r.floorMat || 'parkett')}
    <h3>Wandfarbe</h3><div class="swatches">${WALL_COLORS.map(([c, n]) => `<button data-a="wallc" data-v="${c}" style="background:${c}" aria-label="${n}" aria-pressed="${c === (r.wallColor || WALL_COLORS[0][0])}"></button>`).join('')}</div>
    <p class="hint">Einzelne Wände färbst du über „Wand antippen“. Boden und Farben siehst du in der Wandansicht und in 3D.</p></div>`;
}
function wallPanel() {
  const r = room(), W = walls(r)[UI.sel.i]; if (!W) return roomPanel();
  return `<div class="hd"><h2>Wand ${UI.sel.i + 1}</h2><button class="b ic q" data-a="desel" aria-label="Schließen">${ic('close')}</button></div>
  <div class="sec">${num('Länge', 'len', W.len, 'wall')}<p class="hint">Ziehen verschiebt die Wand parallel. Die gegenüberliegende Seite bleibt stehen.</p></div>
  <div class="sec"><h3>Auf dieser Wand einsetzen</h3><div class="g2">
    <button class="b" data-a="addOn" data-v="door">${ic('door')}Tür</button><button class="b" data-a="addOn" data-v="window">${ic('window')}Fenster</button>
    <button class="b" data-a="addOn" data-v="fwin">${ic('fwin')}Fenstertür</button><button class="b" data-a="addOn" data-v="niche">${ic('niche')}Nische</button></div></div>
  <div class="sec"><h3>Farbe dieser Wand</h3><div class="swatches">${WALL_COLORS.map(([c, n]) => `<button data-a="wallc1" data-v="${c}" style="background:${c}" aria-label="${n}" aria-pressed="${c === wallColor(r, UI.sel.i)}"></button>`).join('')}</div>
    ${r.wallColors && r.wallColors[UI.sel.i] ? '<div class="row"><button class="b" data-a="wallc1" data-v="raum">Wie der Raum</button></div>' : ''}</div>
  <div class="sec"><div class="row"><button class="b" data-a="insVtx">${ic('plus')}Ecke in der Mitte</button><button class="b" data-a="toView">${ic('eye')}Wandansicht</button></div></div>`;
}
function vtxPanel() {
  const r = room(), q = r.pts[UI.sel.i]; if (!q) return roomPanel();
  return `<div class="hd"><h2>Ecke ${UI.sel.i + 1}</h2><button class="b ic q" data-a="desel" aria-label="Schließen">${ic('close')}</button></div>
  <div class="sec"><div class="g2">${num('X', 'x', q.x, 'vtx')}${num('Y', 'y', q.y, 'vtx')}</div><p class="hint">Ecken rasten am Raster und an den Nachbarecken ein.</p></div>
  <div class="sec"><div class="row"><button class="b d" data-a="delVtx" ${r.pts.length <= 3 ? 'disabled' : ''}>${ic('del')}Ecke entfernen</button></div></div>`;
}
function opPanel(o) {
  const r = room(), d = o.type === 'door', S2 = sashes(o), top = sillOf(o) + heightOf(o), nm = opName(o);
  return `<div class="hd"><h2>${nm}</h2><button class="b ic q" data-a="desel" aria-label="Schließen">${ic('close')}</button></div>
  ${o.pair && findOp(o.pair.room, o.pair.op) ? `<div class="infol">${ic('door')}Gemeinsam mit „${esc(findOp(o.pair.room, o.pair.op).r.name)}“. Änderungen gelten in beiden Räumen.</div>` : ''}
  ${top > roomH(r) ? `<div class="warnl">${ic('warn')}Oberkante ${fmt(top)} cm liegt über der Raumhöhe (${fmt(roomH(r))} cm).</div>` : ''}
  <div class="sec"><h3>Maße (außen über den Rahmen)</h3>
    <div class="g2">${num('Breite', 'w', o.w, 'op')}${num('Abstand vom Wandanfang', 'off', o.off, 'op')}${num('Rahmen je Seite', 'frame', +o.frame || 0, 'op')}<label class="fl">${d ? 'Lichter Durchgang' : 'Lichtes Maß'}<input disabled value="${fmt(o.w - 2 * opFrame(o))} cm"></label>
    ${num('Höhe', 'h', heightOf(o), 'op')}${d ? '' : num('Brüstungshöhe', 'sill', sillOf(o), 'op')}</div>
    ${d ? '' : '<p class="hint">Brüstungshöhe 0 bedeutet bodentief.</p>'}</div>
  ${d ? `<div class="sec"><h3>Anschlag</h3>${seg('hinge', [['l', 'Links'], ['r', 'Rechts']], o.hinge === 'r' ? 'r' : 'l')}<h3>Öffnet nach</h3>${seg('swing', [['in', 'Innen'], ['out', 'Außen']], o.swing === 'out' ? 'out' : 'in')}</div>`
      : `<div class="sec"><h3>Flügel</h3>${seg('nsash', [[1, '1'], [2, '2'], [3, '3']], S2.length)}
      ${S2.map((z, k) => `<h3>${S2.length > 1 ? 'Flügel ' + (k + 1) : 'Öffnungsart'}</h3>${seg('skind', SASH_KINDS, z.kind || 'fix', `data-k="${k}"`)}
      ${OPENABLE.includes(z.kind) ? seg('shinge', [['l', 'Anschlag links'], ['r', 'Anschlag rechts']], z.hinge === 'r' ? 'r' : 'l', `data-k="${k}"`) : ''}`).join('')}</div>`}
  <div class="sec"><div class="row"><button class="b" data-a="nicheOp">${ic('niche')}In Nische setzen</button><button class="b d" data-a="delOp">${ic('del')}Entfernen</button></div></div>`;
}

/* Reiter „Einrichten“: Katalog */
function catalog() { return [...CATALOG, ...(S.custom || []).map(c => ({ ...c, cat: 'Eigene', custom: true }))] }
function libPanel() {
  const r = room(), q = UI.q.trim().toLowerCase(), all = catalog(), cats = ['Im Raum', 'Alle', ...CATS, ...(S.custom?.length ? ['Eigene'] : [])];
  let body;
  if (UI.cat === 'Im Raum') {
    const its = items(), cf = UI.cf;
    body = its.length ? `<div class="list">${its.filter(i => !q || i.name.toLowerCase().includes(q)).map(i => `<button data-a="pick" data-v="${i.id}"><span class="sw" style="background:${esc(itemColor(i))}"></span><span>${esc(i.name)}<br><small>${fmt(i.w)} × ${fmt(i.d)} × ${fmt(i.h)} cm${i.elev ? ' · ab ' + fmt(i.elev) : ''}</small></span>${cf.has(i.id) ? `<span class="badge">${ic('warn')}</span>` : ''}${i.locked ? ic('lock') : ''}</button>`).join('')}</div>`
      : '<p class="hint">Noch nichts im Raum. Wähle „Alle“ und tippe ein Möbel an.</p>';
  } else {
    const list = all.map((p, i) => ({ p, i })).filter(({ p }) => (UI.cat === 'Alle' || p.cat === UI.cat) && (!q || (p.name + ' ' + p.kind).toLowerCase().includes(q)));
    body = list.length ? `<div class="lib" id="lib">${list.map(({ p, i }) => `<button class="li" data-p="${i}">${libIcon(p)}<b>${esc(p.name)}</b><small>${fmt(p.w)} × ${fmt(p.d)} cm</small></button>`).join('')}</div>`
      : '<p class="hint">Nichts gefunden. Lege es als eigenes Möbel an.</p>';
  }
  return `<div class="sec" style="gap:8px">
    ${r.layouts.length > 1 || true ? `<div class="row" style="justify-content:space-between"><div class="seg" role="group" aria-label="Variante">${r.layouts.map(l => `<button data-a="lay" data-v="${l.id}" aria-pressed="${l.id === layout().id}">${esc(l.name)}</button>`).join('')}<button data-a="layAdd" aria-label="Variante hinzufügen">+</button></div>
      <div class="row"><button class="b" data-a="auto" title="Möbel automatisch anordnen">${ic('wand')}<span class="hide-s">Vorschlag</span></button><button class="b" data-a="custom">${ic('plus')}Eigenes</button></div></div>` : ''}
    <label class="fl search">${ic('search')}<input id="f-q" placeholder="Möbel suchen" value="${esc(UI.q)}" data-a="q" aria-label="Möbel suchen"></label>
    <div class="chips">${cats.map(c => `<button data-a="cat" data-v="${esc(c)}" aria-pressed="${UI.cat === c}">${esc(c)}${c === 'Im Raum' ? ' ' + items().length : ''}</button>`).join('')}</div></div>
    ${body}
    ${UI.cat !== 'Im Raum' ? '<p class="hint" style="margin-top:10px">Antippen stellt das Möbel auf einen freien Platz. Zum Ziehen gedrückt halten und auf den Grundriss ziehen. In Wandnähe legt es sich mit dem Rücken an die Wand.</p>' : ''}`;
}
function libIcon(p) {
  const it = itemFrom(p, 0, 0, 0), m = Math.max(it.w, it.d), pad = m * .08, k = 1;
  const fake = { ...it, x: 0, y: 0 }; const px = n => n * m / 54;
  return `<svg class="m" viewBox="${-it.w / 2 - pad} ${-it.d / 2 - pad} ${it.w + 2 * pad} ${it.d + 2 * pad}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${itemSvg(fake, 54 / m, px, { noText: true })}</svg>`;
}

/* Eigenschaften eines Möbels */
function itemPanel(it) {
  const cf = UI.cf.get(it.id) || [], g = gaps(it), lk = it.locked ? 'disabled' : '', f = it.front || normFront();
  const L = { gl: 'Links', gr: 'Rechts', gt: 'Oben', gb: 'Unten' };
  return `<div class="hd"><h2>${esc(it.name)}</h2><button class="b ic q" data-a="desel" aria-label="Fertig">${ic('close')}</button></div>
  ${cf.map(m => `<div class="warnl" style="margin-bottom:6px">${ic('warn')}<span>${esc(m)}</span></div>`).join('')}
  ${it.locked ? '<p class="hint">Fixiert: Lage, Größe und Drehung sind gesperrt.</p>' : ''}
  <div class="sec"><h3>Maße</h3><div class="g2">${num('Breite', 'w', it.w, 'item', 'cm', lk)}${num('Tiefe', 'd', it.d, 'item', 'cm', lk)}${num('Höhe', 'h', it.h, 'item', 'cm', lk)}${num('Abstand zum Boden', 'elev', it.elev || 0, 'item', 'cm', lk)}</div>
    <div class="row">${num('Drehung', 'rot', it.rot, 'item', '°', lk).replace('class="fl u"', 'class="fl u" style="flex:1"')}<button class="b" data-a="rot" data-v="-90" ${lk} style="align-self:flex-end">−90°</button><button class="b" data-a="rot" data-v="90" ${lk} style="align-self:flex-end">+90°</button></div></div>
  <div class="sec"><h3>Fronten</h3>${seg('fkind', FRONTS, f.kind)}
    ${f.kind !== 'none' ? `<div class="row"><span class="hint" style="flex:1">${{ tueren: 'Türen', schiebe: 'Türen', schubladen: 'Schubladen', klappen: 'Klappen', offen: 'Fächer' }[f.kind]}</span><button class="b ic" data-a="fn" data-v="-1" aria-label="Weniger">−</button><b style="min-width:2ch;text-align:center">${f.n}</b><button class="b ic" data-a="fn" data-v="1" aria-label="Mehr">+</button></div>` : ''}
    ${f.kind === 'tueren' && f.n === 1 ? seg('fhinge', [['l', 'Anschlag links'], ['r', 'Anschlag rechts']], f.hinge) : ''}
    ${f.kind === 'tueren' || f.kind === 'schubladen' ? '<p class="hint">Der Öffnungsbereich wird gestrichelt gezeigt und geprüft.</p>' : ''}</div>
  <div class="sec"><h3>Abstand zur Wand oder zum nächsten Möbel</h3><div class="g2">${['gl', 'gr', 'gt', 'gb'].map(k => g[k].t === null ? `<label class="fl">${L[k]}<input disabled value="–"></label>` : num(L[k], k, g[k].t, 'gap', 'cm', lk)).join('')}</div></div>
  <div class="sec"><h3>Aussehen</h3><div class="g2"><label class="fl">Name<input id="f-item-name" data-f="name" data-s="item" value="${esc(it.name)}"></label>
    <label class="fl">Art<select id="f-item-kind" data-f="kind" data-s="item">${Object.keys(KINDS).map(k => `<option${k === it.kind ? ' selected' : ''}>${k}</option>`).join('')}</select></label></div>
    <h3>Oberfläche</h3>${seg('finish', [...FINISHES.map(f => [f[0], f[1]]), ['farbe', 'Eigene Farbe']], it.finish || 'farbe')}
    ${it.finish === 'farbe' || !it.finish ? `<div class="swatches">${PALETTE.map(([c, n]) => `<button data-a="color" data-v="${c}" style="background:${c}" aria-label="${n}" aria-pressed="${c.toLowerCase() === String(it.color).toLowerCase()}"></button>`).join('')}<input type="color" id="f-item-color" data-f="color" data-s="item" value="${esc(it.color || '#B5C3B0')}" aria-label="Eigene Farbe"></div>` : ''}</div>
  <div class="sec"><div class="row"><button class="b" data-a="dup">${ic('dup')}Duplizieren</button><button class="b" data-a="lock" aria-pressed="${!!it.locked}">${ic('lock')}${it.locked ? 'Fixiert' : 'Fixieren'}</button>
    <button class="b" data-a="tolib">${ic('save')}Als eigenes merken</button><button class="b d" data-a="del">${ic('del')}Löschen</button></div></div>`;
}

/* Reiter „Ansicht“ */
function viewPanel() {
  const r = room(), W = walls(r), w = W[UI.wv] || W[0], it = selItem();
  if (!W[UI.wv]) UI.wv = 0;
  return `<div class="row" style="padding:2px 0 8px"><button class="b ic" data-a="wv" data-v="-1" aria-label="Vorige Wand">${ic('chevL')}</button>
    <div style="flex:1;text-align:center"><b>Wand ${UI.wv + 1} von ${W.length}</b><br><small class="hint">${fmt(w.len)} cm · Raumhöhe ${fmt(roomH(r))} cm</small></div>
    <button class="b ic" data-a="wv" data-v="1" aria-label="Nächste Wand">${ic('chevR')}</button></div>
  <div id="elevHost" style="background:var(--bg);border-radius:var(--r);padding:6px 0"></div>
  ${it ? `<div class="sec" style="margin-top:10px"><div class="hd" style="padding:0"><h2>${esc(it.name)}</h2><button class="b ic q" data-a="desel" aria-label="Schließen">${ic('close')}</button></div>
    ${(UI.cf.get(it.id) || []).map(m => `<div class="warnl">${ic('warn')}<span>${esc(m)}</span></div>`).join('')}
    <div class="g2">${num('Höhe', 'h', it.h, 'item', 'cm', it.locked ? 'disabled' : '')}${num('Abstand zum Boden', 'elev', it.elev || 0, 'item', 'cm', it.locked ? 'disabled' : '')}</div>
    <button class="b" data-a="toItem">Alle Eigenschaften</button></div>`
      : `<p class="hint" style="margin-top:10px">Tippe im Grundriss auf eine Wand, um sie von innen zu sehen. Möbel in der Ansicht hoch oder runter ziehen ändert den Abstand zum Boden, seitlich ziehen verschiebt sie an der Wand.</p>`}
  <div class="sec" style="margin-top:6px"><h3>Öffnungsbereiche von Türen und Schubladen im Grundriss</h3>${seg('fronts', [['auswahl', 'Nur beim Auswählen'], ['immer', 'Immer']], S.settings.fronts)}</div>`;
}

/* ---------- Eingaben ---------- */
function applyField(el, final) {
  const f = el.dataset.f, sc = el.dataset.s, r = room();
  let v = el.type === 'number' ? parseFloat(String(el.value).replace(',', '.')) : el.value;
  if (el.type === 'number' && !isFinite(v)) return;
  if (sc === 'item') {
    const it = selItem(); if (!it) return;
    if (f === 'rot') v = ((v % 360) + 360) % 360;
    if (['w', 'd', 'h'].includes(f)) v = Math.max(1, v);
    if (f === 'elev') v = Math.max(0, v);
    if (f === 'kind') { it.kind = v; const k = KINDS[v]; if (k && final) { /* Standardhöhe nur übernehmen, wenn noch die alte Standardhöhe drin ist */ } }
    else it[f] = v;
    if (f === 'color') markColor(v);
  } else if (sc === 'room') { if (f === 'height') { if (!final) return; r.height = clamp(v, 100, 1000) } else r.name = v }
  else if (sc === 'wall') { if (!final) return; setWallLength(r, UI.sel.i, Math.max(1, v)) }
  else if (sc === 'vtx') { r.pts[UI.sel.i][f] = v; clampOpenings(r) }
  else if (sc === 'op') { const o = selOp(); if (!o) return; o[f] = ['frame', 'sill', 'h'].includes(f) ? Math.max(0, v) : v; if (final) clampOpenings(r) }
  else if (sc === 'gap') {
    if (!final) return; const it = selItem(); if (!it) return; const cur = gaps(it)[f].t; if (cur === null) return; const dv = cur - Math.max(0, v);
    if (f === 'gl') it.x -= dv; else if (f === 'gr') it.x += dv; else if (f === 'gt') it.y -= dv; else it.y += dv;
  }
  render();
  if (final) { commit(); refreshPanel() }
}
function markColor(c) { document.querySelectorAll('#body .swatches [data-a=color]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v.toLowerCase() === c.toLowerCase())) }
/* Panel neu zeichnen, ohne den Fokus zu verlieren */
function refreshPanel() {
  const a = document.activeElement, id = a?.id, top = $('#body').scrollTop;
  renderSheet(); $('#body').scrollTop = top;
  if (id) { const e = document.getElementById(id); if (e && e.type !== 'color') e.focus() }
}
const body = $('#body');
body.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.a === 'q') { UI.q = t.value; const pos = t.selectionStart; renderSheet(); const n = $('#f-q'); n.focus(); n.setSelectionRange(pos, pos); return }
  if (t.dataset.f) applyField(t, t.tagName === 'SELECT' || t.type === 'color');
});
body.addEventListener('change', e => { if (e.target.dataset.f) applyField(e.target, true) });
body.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.f) e.target.blur() });

/* ---------- Aktionen ---------- */
function addLayout() { const r = room(), cur = layout(), n = { id: uid(), name: 'Variante ' + String.fromCharCode(65 + r.layouts.length), items: cur.items.map(i => ({ ...i, id: uid(), front: { ...i.front } })) }; r.layouts.push(n); r.activeLayout = n.id; UI.sel = null; commit(); renderSheet(); render(); toast(`${n.name} als Kopie von ${cur.name} angelegt`) }
function select(sel) {
  UI.sel = sel;
  if (sel?.kind === 'item' && UI.tab === 'raum') UI.tab = 'einrichten';
  if (sel && UI.tab !== 'ansicht') ensureSheet(Math.round(innerHeight * .42));
  renderSheet(); render();
}
function deleteSel() {
  const r = room(), s = UI.sel; if (!s) return;
  if (s.kind === 'item') { const it = selItem(); if (!it) return; layout().items = items().filter(i => i.id !== s.id); toast(`„${it.name}“ gelöscht. Rückgängig mit dem Pfeil.`) }
  else if (s.kind === 'op') { const o = selOp(); if (o?.pair) { delPairedOp(r, o, ok => { if (!ok) return; r.openings = r.openings.filter(x => x !== o); UI.sel = null; commit(); renderSheet(); render() }); return } r.openings = r.openings.filter(o => o.id !== s.id) }
  else if (s.kind === 'vtx') deleteVertex(r, s.i); else return;
  UI.sel = null; commit(); renderSheet(); render();
}
function duplicate(it) { const c = { ...it, id: uid(), front: { ...it.front }, locked: undefined }; c.x += 20; c.y += 20; items().push(c); UI.sel = { kind: 'item', id: c.id }; commit(); renderSheet(); render() }
function rotate(it, d) { if (it.locked) return; it.rot = ((it.rot + d) % 360 + 360) % 360; snapItem(it); commit(); renderSheet(); render() }
function toggleLock(it) { it.locked = !it.locked || undefined; commit(); renderSheet(); render(); toast(it.locked ? 'Fixiert' : 'Nicht mehr fixiert') }

body.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled || b.dataset.a === 'q') return;
  const a = b.dataset.a, v = b.dataset.v, r = room(), it = selItem(), o = selOp();
  switch (a) {
    case 'desel': select(null); break;
    case 'place': UI.tool = UI.tool?.place === v ? null : { place: v }; UI.sel = null; renderSheet(); render(); if (UI.tool) toast('Tippe auf die Wand, an der es sitzen soll.'); break;
    case 'addOn': {
      const W = walls(r)[UI.sel.i]; if (!W) break;
      if (v === 'niche') { nicheDialog(W.i, W.len / 2); break }
      const wd = Math.min(v === 'door' ? 95 : v === 'fwin' ? 100 : 120, W.len), n = v === 'door' ? door(W.i, 0) : win(W.i, 0, wd, v === 'fwin' ? { sill: 0, h: 215 } : {});
      n.w = wd; n.off = Math.max(0, (W.len - wd) / 2); r.openings.push(n); UI.newOps = [...(UI.newOps || []), n.id]; UI.sel = { kind: 'op', id: n.id }; commit(); renderSheet(); render(); break;
    }
    case 'insVtx': insertVertex(r, UI.sel.i); UI.sel = { kind: 'vtx', i: UI.sel.i + 1 }; commit(); renderSheet(); render(); break;
    case 'delVtx': deleteSel(); break;
    case 'toView': UI.wv = UI.sel.i; UI.sel = null; UI.tab = 'ansicht'; ensureSheet(Math.round(innerHeight * .55)); renderSheet(); render(); break;
    case 'reshape': roomDialog(r); break;
    case 'delOp': deleteSel(); break;
    case 'nicheOp': if (o) nicheDialog(o.wall, o.off + o.w / 2, o); break;
    case 'hinge': case 'swing': if (o) { o[a] = v; commit(); renderSheet(); render() } break;
    case 'nsash': if (o) {
      const n = +v, cur = sashes(o).map(z => ({ ...z }));
      o.sashes = n === cur.length ? cur : n === 2 && cur.length === 1 ? [{ kind: cur[0].kind, hinge: 'l' }, { kind: OPENABLE.includes(cur[0].kind) ? 'dreh' : cur[0].kind, hinge: 'r' }] : Array.from({ length: n }, (_, k) => cur[k] ? cur[k] : { ...cur.at(-1) });
      commit(); renderSheet(); render();
    } break;
    case 'skind': case 'shinge': if (o) {
      o.sashes = sashes(o).map(z => ({ ...z })); const z = o.sashes[+b.dataset.k];
      if (z) { if (a === 'skind') { z.kind = v; if (OPENABLE.includes(z.kind) && !z.hinge) z.hinge = 'l' } else z.hinge = v }
      commit(); renderSheet(); render();
    } break;
    case 'done': r.done = !r.done; commit(); renderSheet(); toast(r.done ? 'Aufmaß fertig. In der Übersicht kannst du jetzt anbauen.' : 'Wieder Entwurf.'); break;
    case 'cat': UI.cat = v; renderSheet(); break;
    case 'pick': UI.sel = { kind: 'item', id: v }; renderSheet(); render(); break;
    case 'lay': r.activeLayout = v; UI.sel = null; commit(); renderSheet(); render(); break;
    case 'layAdd': addLayout(); break;
    case 'custom': customDialog(); break;
    case 'auto': autoArrange(); break;
    case 'rot': if (it) rotate(it, +v); break;
    case 'fkind': if (it && !it.locked) { it.front = normFront({ ...it.front, kind: v }); commit(); renderSheet(); render() } break;
    case 'fn': if (it && !it.locked) { it.front = normFront({ ...it.front, n: (it.front.n || 1) + +v }); commit(); renderSheet(); render() } break;
    case 'fhinge': if (it && !it.locked) { it.front = normFront({ ...it.front, hinge: v }); commit(); renderSheet(); render() } break;
    case 'color': if (it) { it.color = v; it.finish = 'farbe'; markColor(v); commit(); render() } break;
    case 'finish': if (it) { it.finish = v; if (v === 'farbe' && (!it.color || FINISHES.some(f => f[2] === it.color))) it.color = PALETTE[0][0]; commit(); renderSheet(); render() } break;
    case 'floor': r.floorMat = v; commit(); renderSheet(); render(); break;
    case 'wallc': r.wallColor = v; commit(); renderSheet(); render(); break;
    case 'wallc1': if (UI.sel?.kind === 'wall') { r.wallColors = r.wallColors || {}; if (v === 'raum') delete r.wallColors[UI.sel.i]; else r.wallColors[UI.sel.i] = v; commit(); renderSheet(); render() } break;
    case 'dup': if (it) duplicate(it); break;
    case 'lock': if (it) toggleLock(it); break;
    case 'del': deleteSel(); break;
    case 'tolib': if (it) { S.custom = S.custom || []; S.custom.push({ name: it.name, kind: it.kind, w: it.w, d: it.d, h: it.h, elev: it.elev, color: it.color, fin: it.finish, f: { ...it.front } }); commit(); toast(`„${it.name}“ unter „Eigene“ gemerkt`) } break;
    case 'wv': { const n = walls(r).length; UI.wv = (UI.wv + +v + n) % n; UI.sel = null; renderSheet(); render(); break }
    case 'toItem': UI.tab = 'einrichten'; renderSheet(); render(); break;
    case 'fronts': S.settings.fronts = v; commit(); renderSheet(); render(); break;
  }
});

/* Katalog: antippen = abstellen, gedrückt halten (Finger) bzw. ziehen (Maus) = auf den Grundriss ziehen */
(() => {
  let P = null, ghost = null, timer = null;
  const start = () => {
    if (!P) return; P.drag = true; if (navigator.vibrate) try { navigator.vibrate(12) } catch (e) { }
    ghost = document.createElement('div'); ghost.className = 'ghost';
    const p = catalog()[P.idx], s = UI.v.s; ghost.style.width = Math.max(40, p.w * s) + 'px'; ghost.style.height = Math.max(30, p.d * s) + 'px';
    ghost.innerHTML = `<div style="width:100%;height:100%;background:${esc(finishColor(p.fin) || p.color)};border:2px solid var(--accent);border-radius:4px"></div>`;
    document.body.appendChild(ghost); move(P.x, P.y);
  };
  const move = (x, y) => { if (ghost) { ghost.style.left = x + 'px'; ghost.style.top = y + 'px' } };
  body.addEventListener('pointerdown', e => {
    const c = e.target.closest('.li'); if (!c) return;
    P = { idx: +c.dataset.p, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, drag: false, mouse: e.pointerType === 'mouse', id: e.pointerId, el: c };
    if (!P.mouse) timer = setTimeout(start, 320);
  });
  body.addEventListener('touchmove', e => { if (P?.drag) e.preventDefault() }, { passive: false });
  addEventListener('pointermove', e => {
    if (!P || e.pointerId !== P.id) return; P.x = e.clientX; P.y = e.clientY;
    const far = Math.hypot(P.x - P.sx, P.y - P.sy) > 8;
    if (!P.drag && far) { if (P.mouse) start(); else { clearTimeout(timer); P = null; return } }
    if (P.drag) move(P.x, P.y);
  });
  const end = e => {
    clearTimeout(timer); if (!P || e.pointerId !== P.id) return;
    const p = catalog()[P.idx], st = stage.getBoundingClientRect();
    if (P.drag) {
      ghost?.remove(); ghost = null;
      if (e.type === 'pointerup' && P.x > st.left && P.x < st.right && P.y > st.top && P.y < st.bottom) placePreset(p, toW(P.x, P.y));
    } else if (e.type === 'pointerup') { placePreset(p); toast(`„${p.name}“ platziert`) }
    P = null;
  };
  addEventListener('pointerup', end); addEventListener('pointercancel', end);
  body.addEventListener('contextmenu', e => { if (e.target.closest('.li')) e.preventDefault() });
})();

/* ---------- Dialoge ---------- */
function dlg(html, opt = {}) {
  const m = $('#dlg');
  m.innerHTML = `<div class="box">${html}<div class="foot">${opt.ok ? `<button class="b q" data-m="x">Abbrechen</button><button class="b ${opt.danger ? 'd' : 'p'}" data-m="ok">${opt.ok}</button>` : '<button class="b" data-m="x">Schließen</button>'}</div></div>`;
  m.classList.add('open');
  const box = m.firstElementChild, close = () => { if (box.isConnected) { m.classList.remove('open'); m.innerHTML = '' } };
  const t0 = performance.now(); /* ein Tipp, der den Dialog öffnet, darf ihn nicht gleich wieder schließen */
  m.onclick = e => { const b = e.target.closest('[data-m]'); if (e.target === m && performance.now() - t0 < 500) return; if (e.target === m || b?.dataset.m === 'x') close(); else if (b?.dataset.m === 'ok') { if (opt.onOk?.(box) !== false) close() } };
  return { el: box, close };
}
const numIn = (m, n) => parseFloat(String(m.querySelector(`[name=${n}]`)?.value ?? '').replace(',', '.'));
const field = (label, name, val, u = 'cm') => `<label class="fl u" data-u="${u}">${label}<input type="number" inputmode="decimal" name="${name}" id="d-${name}" value="${val}"></label>`;

function nicheDialog(wi, center, op) {
  const r = room(), W = walls(r)[wi]; if (!W) return;
  const w0 = op ? op.w : Math.max(10, Math.min(120, W.len - 20)), off0 = op ? op.off : clamp(center - w0 / 2, 1, W.len - w0 - 1);
  const { el } = dlg(`<h2>${op ? opName(op) + ' in Nische setzen' : 'Nische einsetzen'}</h2>
    <p class="hint">Die Nische geht nach außen in die Wand (${fmt(W.len)} cm). ${op ? 'Das ' + opName(op) + ' sitzt danach an ihrer Rückwand.' : 'Türen und Fenster in diesem Bereich wandern an die Rückwand.'}</p>
    <div class="g2">${op ? field('Rand je Seite', 'e', 0) : field('Breite', 'w', fmt(w0))}${field('Tiefe', 'd', 25)}</div>${op ? '' : `<div class="g2">${field('Abstand vom Wandanfang', 'o', fmt(off0))}</div>`}<p class="msg" id="nmsg"></p>`, {
    ok: 'Nische einsetzen', onOk: m => {
      const e = Math.max(0, numIn(m, 'e') || 0), res = op ? insertNiche(r, wi, op.off - e, op.w + 2 * e, numIn(m, 'd')) : insertNiche(r, wi, numIn(m, 'o'), numIn(m, 'w'), numIn(m, 'd'));
      if (res !== true) { m.querySelector('#nmsg').textContent = res; return false }
      UI.sel = op ? { kind: 'op', id: op.id } : { kind: 'wall', i: wi + 2 }; commit(); renderSheet(); render();
    }
  });
}

/* Neuer Raum: Rechteck, L-Form oder Wand für Wand */
function roomDialog(existing, attach) {
  const st = { mode: 'rect', walls: [{ len: 400, turn: 'r' }, { len: 300, turn: 'r' }, { len: 400, turn: 'r' }] };
  let aw = 400, al = 300;
  if (attach) { const W = walls({ pts: wpts(attach.host) })[attach.wi]; if (Math.abs(W.uy) > .99) { aw = 300; al = Math.round(W.len) } else { aw = Math.round(W.len); al = 300 } }
  const { el, close } = dlg(`<h2>${existing ? 'Form neu aus Maßen' : 'Neuer Raum'}</h2>
    ${existing ? '<p class="hint">Möbel bleiben stehen, Türen und Fenster werden entfernt.</p>' : `<div class="g2"><label class="fl">Name<input name="n" id="d-n" value="Raum ${S.rooms.length + 1}"></label>${field('Raumhöhe', 'rh', 250)}</div>`}
    <div class="seg" id="mode">${[['rect', 'Rechteck'], ['L', 'L-Form'], ['walls', 'Wand für Wand']].map(([v, l]) => `<button data-mode="${v}" aria-pressed="${v === 'rect'}">${l}</button>`).join('')}</div>
    <div id="mf"></div><svg class="pv2" id="pv"></svg><p class="msg" id="rmsg"></p>`, {
    ok: existing ? 'Form übernehmen' : 'Raum anlegen', onOk: m => {
      const res = build(); if (!res.ok) { m.querySelector('#rmsg').textContent = res.msg || 'Bitte die Maße prüfen.'; return false }
      if (existing) { existing.pts = res.pts; existing.openings = []; UI.sel = null; commit(); renderSheet(); fit(); return }
      const r = newRoom(m.querySelector('[name=n]').value.trim() || 'Raum', res.pts, clamp(numIn(m, 'rh') || 250, 100, 1000)); r.floor = UI.floor || floors()[0].id;
      S.rooms.push(r); commit(); close();
      if (attach && UI.screen === 'rooms' && UI.rv !== 'liste') { UI.floor = r.floor; UI.fsel = r.id; renderRooms(); animFloor(fitView(floorRooms()), 400); toast(attach ? `„${r.name}“ angebaut. Antippen zum Einrichten.` : `„${r.name}“ angelegt. Antippen zum Einrichten.`) }
      else { openRoom(r.id, 'raum'); toast('Raum angelegt. Jetzt Türen und Fenster einsetzen.') }
      return false;
    }
  });
  const mf = el.querySelector('#mf');
  const form = () => {
    if (st.mode === 'rect') mf.innerHTML = `<div class="g2">${field('Breite', 'w', aw)}${field('Länge', 'l', al)}</div>${attach ? '<p class="hint">Vorgeschlagen: so lang wie die Wand, an die angebaut wird.</p>' : ''}`;
    else if (st.mode === 'L') mf.innerHTML = `<div class="g2">${field('Breite gesamt', 'w', 500)}${field('Länge gesamt', 'l', 400)}${field('Ausschnitt Breite', 'cw', 200)}${field('Ausschnitt Länge', 'cl', 150)}</div><p class="hint">Der Ausschnitt sitzt unten rechts. Drehen kannst du den Raum später nicht, das ist für die Planung aber egal.</p>`;
    else mf.innerHTML = `<p class="hint">Miss reihum an der Wand entlang. Nach jeder Wand sagst du, ob es rechts oder links weitergeht. Die letzte Wand schließt der Planer selbst.</p>
      <div style="display:flex;flex-direction:column;gap:8px" id="wl">${st.walls.map((w, k) => `<div class="wl-row"><span class="n">${k + 1}</span><label class="fl u" data-u="cm"><input type="number" inputmode="decimal" data-wl="${k}" value="${w.len}" aria-label="Länge Wand ${k + 1}"></label>
        <div class="seg">${[['r', 'rechts'], ['l', 'links']].map(([v, l]) => `<button data-turn="${k}" data-v="${v}" aria-pressed="${w.turn === v}">${l}</button>`).join('')}</div><button class="b ic q" data-wdel="${k}" aria-label="Wand ${k + 1} entfernen">${ic('close')}</button></div>`).join('')}</div>
      <button class="b" data-wadd>${ic('plus')}Wand hinzufügen</button>`;
    preview();
  };
  const build = () => {
    const g = n => numIn(el, n);
    if (st.mode === 'rect') { const w = g('w'), l = g('l'); return w >= 50 && l >= 50 ? { ok: true, pts: rectPts(w, l) } : { ok: false, msg: 'Breite und Länge mindestens 50 cm.' } }
    if (st.mode === 'L') {
      const w = g('w'), l = g('l'), cw = g('cw'), cl = g('cl');
      if (!(w >= 50 && l >= 50 && cw > 0 && cl > 0 && cw < w && cl < l)) return { ok: false, msg: 'Der Ausschnitt muss kleiner als der Raum sein.' };
      return { ok: true, pts: [{ x: 0, y: 0 }, { x: w, y: 0 }, { x: w, y: l - cl }, { x: w - cw, y: l - cl }, { x: w - cw, y: l }, { x: 0, y: l }] };
    }
    const list = st.walls.filter(w => w.len > 0);
    if (list.length < 2) return { ok: false, msg: 'Mindestens zwei Wände eingeben.' };
    const { pts: P, close: c } = ptsFromWalls(list);
    if (P.length < 3) return { ok: false, msg: 'Zu wenige Ecken.' };
    if (selfIntersects(P)) return { ok: false, msg: 'Die Wände kreuzen sich. Prüfe rechts und links.' };
    return { ok: true, pts: normalizePts(P), close: c, last: c };
  };
  const preview = () => {
    const res = build(), pv = el.querySelector('#pv'), msg = el.querySelector('#rmsg');
    msg.textContent = res.ok ? (res.last > 0.5 ? `Die letzte Wand wird ${fmt(res.last)} cm lang.` : '') : res.msg; msg.style.color = res.ok ? 'var(--muted)' : '';
    if (!res.ok) { pv.innerHTML = ''; return }
    const b = bbox(res.pts), pad = Math.max(b.maxX - b.minX, b.maxY - b.minY) * .12;
    pv.setAttribute('viewBox', `${b.minX - pad} ${b.minY - pad} ${b.maxX - b.minX + 2 * pad} ${b.maxY - b.minY + 2 * pad}`);
    pv.innerHTML = `<polygon points="${pts(res.pts)}" fill="var(--floor)" stroke="var(--wall)" stroke-width="${pad * .12}"/>` + walls({ pts: res.pts }).map(w => { const m = { x: (w.a.x + w.b.x) / 2, y: (w.a.y + w.b.y) / 2 }; return `<text x="${m.x}" y="${m.y}" font-size="${pad * .42}" text-anchor="middle" dominant-baseline="middle" fill="var(--muted)" font-family="var(--f)" paint-order="stroke" stroke="var(--bg)" stroke-width="${pad * .12}">${fmt(w.len)}</text>` }).join('');
  };
  el.querySelector('#mode').addEventListener('click', e => { const b = e.target.closest('[data-mode]'); if (!b) return; st.mode = b.dataset.mode; el.querySelectorAll('#mode button').forEach(x => x.setAttribute('aria-pressed', x === b)); form() });
  mf.addEventListener('input', e => { const k = e.target.dataset.wl; if (k != null) st.walls[+k].len = parseFloat(e.target.value.replace(',', '.')) || 0; preview() });
  mf.addEventListener('click', e => {
    const t = e.target.closest('[data-turn],[data-wdel],[data-wadd]'); if (!t) return;
    if (t.dataset.turn != null) st.walls[+t.dataset.turn].turn = t.dataset.v;
    else if (t.dataset.wdel != null) st.walls.splice(+t.dataset.wdel, 1);
    else { st.walls.push({ len: 100, turn: 'r' }) }
    form(); if (t.dataset.wadd != null) { const ins = mf.querySelectorAll('[data-wl]'); ins[ins.length - 1]?.focus() }
  });
  form();
}

function customDialog() {
  let color = PALETTE[0][0], fk = 'none';
  const { el } = dlg(`<h2>Eigenes Möbel</h2>
    <div class="g2"><label class="fl">Name<input name="n" id="d-cn" placeholder="z. B. Sideboard"></label><label class="fl">Art<select name="k" id="d-ck">${Object.keys(KINDS).map(k => `<option${k === 'Sonstiges' ? ' selected' : ''}>${k}</option>`).join('')}</select></label>
    ${field('Breite', 'w', 100)}${field('Tiefe', 'd', 50)}${field('Höhe', 'h', 80)}${field('Abstand zum Boden', 'e', 0)}</div>
    <h3>Fronten</h3><div class="seg" id="cf">${FRONTS.map(([v, l]) => `<button data-v="${v}" aria-pressed="${v === 'none'}">${l}</button>`).join('')}</div>${field('Anzahl Türen, Schubladen oder Klappen', 'fn', 2, '')}
    <h3>Farbe</h3><div class="swatches" id="cs">${PALETTE.map(([c, n]) => `<button data-v="${c}" style="background:${c}" aria-label="${n}" aria-pressed="${c === color}"></button>`).join('')}</div><p class="msg" id="cmsg"></p>`, {
    ok: 'Anlegen und platzieren', onOk: m => {
      const w = numIn(m, 'w'), d = numIn(m, 'd'), h = numIn(m, 'h'), e = Math.max(0, numIn(m, 'e') || 0);
      if (!(w > 0 && d > 0 && h > 0)) { m.querySelector('#cmsg').textContent = 'Bitte Breite, Tiefe und Höhe eingeben.'; return false }
      const p = { cat: 'Eigene', name: m.querySelector('[name=n]').value.trim() || 'Möbel', kind: m.querySelector('[name=k]').value, w, d, h, elev: e, color, f: { kind: fk, n: numIn(m, 'fn') || 1 } };
      S.custom = S.custom || []; S.custom.push(p); placePreset(p); toast(`„${p.name}“ angelegt und unter „Eigene“ gemerkt`);
    }
  });
  el.querySelector('#cf').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b) return; fk = b.dataset.v; el.querySelectorAll('#cf button').forEach(x => x.setAttribute('aria-pressed', x === b)) });
  el.querySelector('#cs').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b) return; color = b.dataset.v; el.querySelectorAll('#cs button').forEach(x => x.setAttribute('aria-pressed', x === b)) });
}

function titleDialog() {
  const r = room();
  const { el, close } = dlg(`<h2>${esc(r.name)}</h2>
    <div class="g2"><label class="fl">Raumname<input name="n" id="d-tn" value="${esc(r.name)}"></label>${field('Raumhöhe', 'rh', roomH(r))}</div>
    <h3>Varianten</h3><div class="list">${r.layouts.map(l => `<button data-lv="${l.id}"><span>${esc(l.name)}<br><small>${l.items.length} Möbel</small></span>${l.id === layout().id ? '<b style="color:var(--accent)">aktiv</b>' : ''}</button>`).join('')}</div>
    <div class="row"><button class="b" data-x="copy">${ic('dup')}Variante kopieren</button><button class="b d" data-x="delLay" ${r.layouts.length < 2 ? 'disabled' : ''}>${ic('del')}Aktive Variante löschen</button></div>`, {
    ok: 'Übernehmen', onOk: m => { r.name = m.querySelector('[name=n]').value.trim() || r.name; r.height = clamp(numIn(m, 'rh') || 250, 100, 1000); commit(); renderSheet(); render() }
  });
  el.addEventListener('click', e => {
    const lv = e.target.closest('[data-lv]'), x = e.target.closest('[data-x]');
    if (lv) { r.activeLayout = lv.dataset.lv; UI.sel = null; commit(); close(); renderSheet(); render() }
    if (x?.dataset.x === 'copy') { close(); addLayout() }
    if (x?.dataset.x === 'delLay') { const l = layout(); r.layouts = r.layouts.filter(y => y !== l); r.activeLayout = r.layouts[0].id; UI.sel = null; commit(); close(); renderSheet(); render(); toast(`${l.name} gelöscht`) }
  });
}

function hintsDialog() {
  const list = [...UI.cf.entries()].flatMap(([id, ms]) => { const it = items().find(i => i.id === id); return it ? ms.map(m => ({ it, m })) : [] });
  const { el, close } = dlg(`<h2>${list.length} Hinweise</h2><div class="list">${list.map(({ it, m }) => `<button data-hid="${it.id}"><span class="sw" style="background:${esc(itemColor(it))}"></span><span><b>${esc(it.name)}</b><br><small>${esc(m)}</small></span>${ic('chevR')}</button>`).join('')}</div>`);
  el.addEventListener('click', e => { const b = e.target.closest('[data-hid]'); if (!b) return; close(); UI.tab = UI.tab === 'raum' ? 'einrichten' : UI.tab; select({ kind: 'item', id: b.dataset.hid }) });
}

function settingsDialog() {
  const st = S.settings;
  const { el } = dlg(`<h2>Einstellungen</h2>
    <div class="g2"><label class="fl">Raster<select id="d-grid">${[1, 5, 10, 25].map(g => `<option value="${g}"${g === st.grid ? ' selected' : ''}>${g} cm</option>`).join('')}</select></label>
    <label class="fl">Einrasten<select id="d-snap"><option value="1"${st.snap ? ' selected' : ''}>An</option><option value="0"${!st.snap ? ' selected' : ''}>Aus</option></select></label>
    <label class="fl">Größe durch Ziehen<select id="d-rs"><option value="0"${!st.resize ? ' selected' : ''}>Aus</option><option value="1"${st.resize ? ' selected' : ''}>An</option></select></label>
    <label class="fl">Öffnungsbereiche<select id="d-fr"><option value="auswahl"${st.fronts !== 'immer' ? ' selected' : ''}>Beim Auswählen</option><option value="immer"${st.fronts === 'immer' ? ' selected' : ''}>Immer</option></select></label></div>
    <p class="hint">Tastenkürzel am PC: Entf löschen, R drehen, D duplizieren, M Maßband, Pfeile verschieben (mit Umschalt 10 cm), Strg+Z rückgängig, Esc abwählen.</p>`);
  el.addEventListener('change', e => {
    const t = e.target; if (t.id === 'd-grid') st.grid = +t.value; if (t.id === 'd-snap') st.snap = t.value === '1'; if (t.id === 'd-rs') st.resize = t.value === '1'; if (t.id === 'd-fr') st.fronts = t.value;
    commit(); if (UI.screen === 'editor') { renderSheet(); render() }
  });
}

/* Räume aus einer Sicherung (auch aus der bisherigen App) übernehmen: hinzufügen oder alles ersetzen */
function importDialog(s) {
  const { el, close } = dlg(`<h2>Räume übernehmen</h2>
    <p class="hint">${s.rooms.length} ${s.rooms.length === 1 ? 'Raum' : 'Räume'} in der Sicherung. Wähle, was übernommen werden soll.</p>
    <div class="ilist">${s.rooms.map((r, i) => `<label class="fl chk"><input type="checkbox" name="r${i}" checked> ${esc(r.name || 'Raum')} <span class="hint">${fmt1(Math.abs(polyArea(r.pts)) / 1e4)} m² · ${r.layouts.reduce((a, l) => a + l.items.length, 0)} Möbel</span></label>`).join('')}</div>
    <div class="seg" id="imode"><button data-im="add" aria-pressed="true">Zu den Beispielräumen</button><button data-im="rep" aria-pressed="false">Beispiele ersetzen</button></div>
    <p class="hint">Übernommene Räume stehen erst frei neben den anderen. Über ein Plus mit „Vorhandener Raum“ verbindest du sie, zum Beispiel über eine gemeinsame Tür.</p><p class="msg" id="imsg"></p>`, {
    ok: 'Übernehmen', onOk: m => {
      const pick = s.rooms.filter((r, i) => m.querySelector(`[name=r${i}]`).checked);
      if (!pick.length) { m.querySelector('#imsg').textContent = 'Bitte mindestens einen Raum auswählen.'; return false }
      const rep = m.querySelector('[data-im=rep]').getAttribute('aria-pressed') === 'true';
      if (rep) { S.rooms = []; for (const f of s.floors || []) { const g = floors().find(x => x.id === f.id); if (g && f.north != null) g.north = f.north } }
      const fid = floors().some(f => f.id === UI.floor) ? UI.floor : floors()[0].id, ids = new Set(S.rooms.map(r => r.id));
      const idMap = {}; for (const r of pick) { const o = r.id; if (ids.has(r.id)) r.id = uid(); idMap[o] = r.id }
      for (const r of pick) {
        /* Verbindungen bleiben, wenn der andere Raum mitkommt; Drehung bleibt, Lage nur beim Ersetzen */
        r.link = r.link && idMap[r.link.to] ? { ...r.link, to: idMap[r.link.to] } : null;
        r.floor = fid; if (!rep) r.pos = null; r.pa = r.pa || 0; r.done = r.done ?? true; S.rooms.push(r);
      }
      for (const c of s.custom || []) if (!S.custom.some(x => x.name === c.name)) S.custom.push(c);
      commit(); close(); $('#dlg').classList.remove('open'); UI.rv = 'plan'; UI.fv = null; UI.fsel = pick[0].id; showRooms();
      toast(pick.length === 1 ? `„${pick[0].name}“ übernommen.` : `${pick.length} Räume übernommen.`);
      return false;
    }
  });
  el.addEventListener('click', e => { const b = e.target.closest('[data-im]'); if (b) el.querySelectorAll('[data-im]').forEach(x => x.setAttribute('aria-pressed', x === b)) });
}
function backupDialog() {
  const json = JSON.stringify(S);
  const { el } = dlg(`<h2>Sicherung</h2>
    <p class="hint">Speichere die Sicherung als Datei, zum Beispiel in OneDrive, oder kopiere sie als Text. Auch eine Sicherung aus der alten Version lässt sich hier laden; du wählst dann, welche Räume dazukommen.</p>
    <div class="row"><button class="b p" data-x="dl">${ic('save')}Als Datei speichern</button><button class="b" data-x="copy">${ic('dup')}Als Text kopieren</button><button class="b" data-x="file">Datei laden</button></div>
    <label class="fl">Sicherung einfügen<textarea id="d-paste" rows="4" style="border:1px solid var(--line);border-radius:var(--rs);background:var(--surface);padding:10px;font-size:14px"></textarea></label>
    <div class="row"><button class="b" data-x="import">Eingefügte Sicherung laden</button></div><p class="msg" id="bmsg"></p>`);
  const load = txt => {
    let s; try { s = JSON.parse(txt); if (!validState(s)) throw 0; s = migrate(s) }
    catch (e) { el.querySelector('#bmsg').textContent = 'Das ist keine gültige Raumplaner-Sicherung.'; return }
    importDialog(s);
  };
  el.addEventListener('click', async e => {
    const x = e.target.closest('[data-x]')?.dataset.x; if (!x) return;
    if (x === 'copy') { try { await navigator.clipboard.writeText(json); toast('Sicherung kopiert') } catch (er) { el.querySelector('#d-paste').value = json; el.querySelector('#d-paste').select(); el.querySelector('#bmsg').textContent = 'Kopieren nicht erlaubt. Der Text steht unten markiert.' } }
    if (x === 'dl') { const d = new Date(), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' })); a.download = `raumplaner-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('Sicherung gespeichert') }
    if (x === 'import') load(el.querySelector('#d-paste').value);
    if (x === 'file') { const f = $('#fileIn'); f.onchange = () => { const file = f.files[0]; if (!file) return; const rd = new FileReader(); rd.onload = () => load(rd.result); rd.readAsText(file); f.value = '' }; f.click() }
  });
}

function imageDialog() {
  const r = room(), bb = bbox(r.pts), bw = Math.max(bb.maxX - bb.minX, 1), bh = Math.max(bb.maxY - bb.minY, 1);
  const sc = Math.min(1100 / bw, 800 / bh, 3), pad = 70, W = Math.round(bw * sc + 2 * pad), H = Math.round(bh * sc + 2 * pad + 60);
  const v = { s: sc, tx: pad - bb.minX * sc, ty: pad + 60 - bb.minY * sc };
  const css = getComputedStyle(document.documentElement), vars = ['--bg', '--floor', '--wall', '--muted', '--accent', '--accent-ink', '--warn', '--surface', '--ink'];
  const style = `<style>${[...document.styleSheets].flatMap(s => { try { return [...s.cssRules].map(r => r.cssText) } catch (e) { return [] } }).filter(t => /^\.(wall|floor|gap|frame|win|dl|da|wl|it|fz|fe|dim)/.test(t)).join('')}:root{${vars.map(k => `${k}:${css.getPropertyValue(k)}`).join(';')};--f:Figtree,Arial,sans-serif}</style>`;
  const svgTxt = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${style}<rect width="${W}" height="${H}" fill="${css.getPropertyValue('--bg')}"/>` +
    `<text x="${pad}" y="48" font-family="Figtree,Arial,sans-serif" font-size="28" font-weight="700" fill="${css.getPropertyValue('--ink')}">${esc(r.name)} · ${esc(layout().name)}</text>` +
    `<g transform="translate(${v.tx} ${v.ty}) scale(${sc})">${scene(v, W, H, { exp: true })}</g></svg>`;
  const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgTxt);
  dlg(`<h2>Plan als Bild</h2><p class="hint">Bild lange drücken oder mit Rechtsklick speichern, oder hier herunterladen.</p><div class="row"><a class="b p" href="${url}" download="${esc(r.name)}.svg">Als Bild herunterladen</a></div><img src="${url}" alt="Grundriss ${esc(r.name)}" style="width:100%;border-radius:var(--rs)">`);
}

function moreMenu() {
  const inEd = UI.screen === 'editor';
  const { el, close } = dlg(`<h2>${inEd ? esc(room().name) : 'Mehr'}</h2><div class="list">
    ${inEd ? `<button data-x="title">${ic('layers')}<span>Raum und Varianten</span></button><button data-x="image">${ic('image')}<span>Plan als Bild</span></button><button data-x="dupRoom">${ic('dup')}<span>Raum duplizieren</span></button><button data-x="delRoom">${ic('del')}<span>Raum löschen</span></button>` : ''}
    <button data-x="settings">${ic('gear')}<span>Einstellungen</span></button><button data-x="backup">${ic('save')}<span>Sicherung</span></button><button data-x="old">${ic('back')}<span>Alte Version</span></button>
    ${inEd ? '' : `<button data-x="reset">${ic('undo')}<span>Beispielräume wiederherstellen</span></button>`}</div>`);
  el.addEventListener('click', e => {
    const x = e.target.closest('[data-x]')?.dataset.x; if (!x) return; close();
    if (x === 'title') titleDialog(); if (x === 'image') imageDialog(); if (x === 'settings') settingsDialog(); if (x === 'backup') backupDialog();
    if (x === 'dupRoom') { const c = JSON.parse(JSON.stringify(room())); c.id = uid(); c.name += ' (Kopie)'; S.rooms.push(c); commit(); openRoom(c.id); toast('Raum dupliziert') }
    if (x === 'old') location.href = 'alt/';
    if (x === 'delRoom') delRoomDialog(room());
    if (x === 'reset') { S.rooms = [...S.rooms.filter(r => !['Flur', 'WC', 'Schlafzimmer', 'Wohnzimmer', 'Küche', 'Arbeitszimmer'].includes(r.name)), ...sampleRooms()]; commit(); renderRooms(); toast('Beispielräume wiederhergestellt') }
  });
}
/* Raum löschen: mit Rückfrage; daran hängende Räume bleiben, wo sie sind, und stehen danach frei */
function delRoomDialog(r) {
  if (!r) return;
  const kids = S.rooms.filter(x => x.link?.to === r.id);
  dlg(`<h2>„${esc(r.name)}“ löschen?</h2><p class="hint">${kids.length ? `${kids.map(k => '„' + esc(k.name) + '“').join(', ')} ${kids.length === 1 ? 'hängt' : 'hängen'} an diesem Raum. ${kids.length === 1 ? 'Er bleibt' : 'Sie bleiben'} an ${kids.length === 1 ? 'seiner' : 'ihrer'} Stelle und ${kids.length === 1 ? 'steht' : 'stehen'} danach frei. ` : ''}Rückgängig geht danach über den Pfeil im Raum oder „Rückgängig“ in der Meldung.</p>`, {
    ok: 'Löschen', onOk: () => {
      for (const k of kids) k.link = null;
      S.rooms = S.rooms.filter(y => y !== r); commit(); UI.fsel = null; showRooms();
      toast(`„${r.name}“ gelöscht.`, () => { undo(); showRooms() });
    }
  });
}
function roomCardMenu(id) {
  const r = S.rooms.find(x => x.id === id); if (!r) return;
  const { el, close } = dlg(`<h2>${esc(r.name)}</h2><div class="g2"><label class="fl">Name<input name="n" id="d-rn" value="${esc(r.name)}"></label><label class="fl">Etage<select name="f" id="d-rf">${floors().map(f => `<option value="${f.id}"${f.id === r.floor ? ' selected' : ''}>${esc(f.name)}</option>`).join('')}</select></label></div>
    <div class="row"><button class="b" data-x="dup">${ic('dup')}Duplizieren</button><button class="b d" data-x="del" ${S.rooms.length < 2 ? 'disabled' : ''}>${ic('del')}Löschen</button></div>`, {
    ok: 'Speichern', onOk: m => { r.name = m.querySelector('[name=n]').value.trim() || r.name; const f = m.querySelector('[name=f]').value; if (f !== r.floor) { r.floor = f; r.pos = null } commit(); renderRooms() }
  });
  el.addEventListener('click', e => {
    const x = e.target.closest('[data-x]')?.dataset.x; if (!x) return;
    if (x === 'dup') { const c = JSON.parse(JSON.stringify(r)); c.id = uid(); c.name += ' (Kopie)'; S.rooms.push(c); commit(); close(); renderRooms() }
    if (x === 'del') { close(); delRoomDialog(r) }
  });
}

/* ---------- Verdrahten ---------- */
$('#newRoom').innerHTML = ic('plus') + '<span>Neuer Raum</span>';
$('#roomsMenu').innerHTML = ic('more');
for (const [id, n] of [['back', 'back'], ['undo', 'undo'], ['redo', 'redo'], ['undo2', 'undo'], ['meas', 'ruler'], ['more', 'more'], ['fit', 'fit']]) $('#' + id).innerHTML = ic(n);
document.querySelectorAll('#ctx [data-c]').forEach(b => b.innerHTML = ic(b.dataset.c));
$('#newRoom').onclick = () => roomDialog(); $('#roomsMenu').onclick = moreMenu; $('#fitFloor').innerHTML = ic('fit'); $('#addFree').insertAdjacentHTML('afterbegin', ic('plus'));
$('#rview').addEventListener('click', e => { const b = e.target.closest('[data-rv]'); if (!b) return; UI.rv = b.dataset.rv; UI.fv = null; renderRooms() });
$('#cards').addEventListener('click', e => { const o = e.target.closest('[data-open]'), m = e.target.closest('[data-rm]'); if (o) openRoom(o.dataset.open); if (m) roomCardMenu(m.dataset.rm); if (e.target.closest('#newCard')) roomDialog() });
$('#back').onclick = () => backToFloor(room());
$('#vrot').innerHTML = ic('rot');
$('#vrot').onclick = () => {
  const r = room();
  if (!r.link) { rotateRoom(r, 90); toast(`„${r.name}“ um 90° gedreht, auch in der Übersicht.`) }
  else { UI.vaOff = ((UI.vaOff || 0) + 90) % 360; toast(`Nur die Ansicht gedreht. „${r.name}“ liegt über die Tür zu „${roomName(r.link.to)}“ fest.`) }
  fit();
};
$('#to3d').onclick = () => { const r = room(); UI.rv = '3d'; UI.floor = r.floor; V3.focus = r.id; showRooms() }; $('#title').onclick = titleDialog; $('#more').onclick = moreMenu; $('#hints').onclick = hintsDialog;
$('#undo').onclick = undo; $('#undo2').onclick = undo; $('#redo').onclick = redo; $('#fit').onclick = fit;
$('#meas').onclick = () => { UI.tool = UI.tool === 'meas' ? null : 'meas'; if (!UI.tool) UI.meas = null; else { UI.sel = null; renderSheet(); toast('Linie ziehen, um zu messen. Kurz tippen löscht sie.') } render() };
document.querySelector('.tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (!b) return; UI.tab = b.dataset.tab; if (UI.tab === 'ansicht') ensureSheet(Math.round(innerHeight * .55)); UI.sel = null; UI.tool = UI.tool === 'meas' ? 'meas' : null; renderSheet(); render() });
$('#ctx').addEventListener('click', e => { const b = e.target.closest('[data-c]'), it = selItem(); if (!b || !it || b.disabled) return; ({ rot: () => rotate(it, 90), dup: () => duplicate(it), lock: () => toggleLock(it), del: deleteSel })[b.dataset.c]() });
document.addEventListener('keydown', e => {
  const tag = e.target.tagName; if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || $('#dlg').classList.contains('open') || UI.screen !== 'editor') return;
  const it = selItem(), k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo() }
  else if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); redo() }
  else if (e.key === 'Delete' || e.key === 'Backspace') deleteSel();
  else if (k === 'r' && it) rotate(it, 90);
  else if (k === 'd' && it) duplicate(it);
  else if (k === 'm') $('#meas').click();
  else if (e.key === 'Escape') { if (UI.tool) { UI.tool = null; UI.meas = null; renderSheet(); render() } else select(null) }
  else if (e.key.startsWith('Arrow') && it && !it.locked) { e.preventDefault(); const st = e.shiftKey ? 10 : 1, mv = rotV({ x: k === 'arrowleft' ? -st : k === 'arrowright' ? st : 0, y: k === 'arrowup' ? -st : k === 'arrowdown' ? st : 0 }, -vaR()); it.x = Math.round((it.x + mv.x) * 10) / 10; it.y = Math.round((it.y + mv.y) * 10) / 10; commit(); renderSheet(); render() }
});
let rzT, lastSz = ''; new ResizeObserver(() => { clearTimeout(rzT); rzT = setTimeout(() => { if (UI.screen !== 'editor') return; const sz = stage.clientWidth + 'x' + stage.clientHeight; if (sz !== lastSz) { lastSz = sz; fit() } else render(); if (UI.tab === 'ansicht') drawElev() }, 60) }).observe(stage);
const elevRO = new ResizeObserver(() => { if (UI.tab === 'ansicht' && UI.screen === 'editor') drawElev() }); elevRO.observe($('#sheet'));

/* Start: Raumübersicht. Für Tests: #raum-<name> öffnet direkt einen Raum */
renderRooms();
