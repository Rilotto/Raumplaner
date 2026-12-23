/* Raumplaner – Datenmodell, Möbelkatalog, Beispielräume, Speichern */

/* Möbelarten: bestimmen Standardhöhe, Regeln und Symbol */
const KINDS = {
  Bett: { h: 45 }, Sofa: { h: 85 }, Sessel: { h: 90 }, Tisch: { h: 75 }, Schreibtisch: { h: 75 }, Stuhl: { h: 90 },
  Schrank: { h: 220 }, Kommode: { h: 85 }, Regal: { h: 180 }, Unterschrank: { h: 90 }, Hochschrank: { h: 200 },
  Hängeschrank: { h: 70, elev: 145 }, Bad: { h: 85 }, Heizkörper: { h: 60, elev: 15 }, Sonstiges: { h: 75 }
};
const FRONTS = [['none', 'Keine'], ['tueren', 'Drehtüren'], ['schiebe', 'Schiebetüren'], ['schubladen', 'Schubladen'], ['klappen', 'Klappen'], ['offen', 'Offen']];
const FIXED_KINDS = ['Heizkörper'];
const FINISHES = [['eiche', 'Eiche hell', '#E3CEA9'], ['nussbaum', 'Nussbaum', '#8B5E42'], ['weiss', 'Weiß matt', '#F2F1ED'], ['anthrazit', 'Anthrazit', '#4B5055']];
const PALETTE = [
  ['#B5C3B0', 'Salbei'], ['#AABACA', 'Taubenblau'], ['#DCCDB6', 'Sand'], ['#DDBEB5', 'Rosé'], ['#D7B866', 'Senf'],
  ['#E9E4DA', 'Leinen'], ['#8F9B78', 'Moos'], ['#6A7075', 'Graphit']
];
const WALL_COLORS = [['#F4F3EE', 'Weiß'], ['#E3E2DC', 'Kalkgrau'], ['#CED7C9', 'Salbei'], ['#C9D2DC', 'Taubenblau'], ['#E8DECF', 'Sand'], ['#E7D2CB', 'Altrosa'], ['#5F6468', 'Anthrazit']];
const FLOORS = [['parkett', 'Parkett Eiche'], ['fliesen', 'Fliesen hell']];
const finishColor = f => (FINISHES.find(x => x[0] === f) || [])[2];
const itemColor = it => finishColor(it.finish) || it.color || '#E3CEA9';
const wallColor = (r, i) => (r.wallColors && r.wallColors[i]) || r.wallColor || WALL_COLORS[0][0];

/* Vorlagen im Katalog. f = Fronten {kind, n, hinge} */
const CATALOG = [
  { cat: 'Schlafen', name: 'Bett 140', kind: 'Bett', w: 140, d: 200, fin: 'eiche' },
  { cat: 'Schlafen', name: 'Bett 180', kind: 'Bett', w: 180, d: 200, fin: 'eiche' },
  { cat: 'Schlafen', name: 'Nachttisch', kind: 'Kommode', w: 45, d: 40, h: 50, fin: 'nussbaum', f: { kind: 'schubladen', n: 2 } },
  { cat: 'Schlafen', name: 'Kleiderschrank', kind: 'Schrank', w: 150, d: 60, fin: 'weiss', f: { kind: 'tueren', n: 3 } },
  { cat: 'Schlafen', name: 'Schwebetürenschrank', kind: 'Schrank', w: 200, d: 65, fin: 'weiss', f: { kind: 'schiebe', n: 2 } },
  { cat: 'Schlafen', name: 'Kommode', kind: 'Kommode', w: 100, d: 45, fin: 'nussbaum', f: { kind: 'schubladen', n: 3 } },
  { cat: 'Wohnen', name: 'Sofa 3-Sitzer', kind: 'Sofa', w: 210, d: 90, color: '#B5C3B0' },
  { cat: 'Wohnen', name: 'Sessel', kind: 'Sessel', w: 80, d: 80, color: '#B5C3B0' },
  { cat: 'Wohnen', name: 'Couchtisch', kind: 'Tisch', w: 100, d: 60, h: 45, fin: 'nussbaum' },
  { cat: 'Wohnen', name: 'TV-Board', kind: 'Kommode', w: 160, d: 40, h: 50, fin: 'anthrazit', f: { kind: 'klappen', n: 2 } },
  { cat: 'Wohnen', name: 'Regal', kind: 'Regal', w: 80, d: 35, fin: 'eiche', f: { kind: 'offen', n: 1 } },
  { cat: 'Wohnen', name: 'Vitrine', kind: 'Schrank', w: 60, d: 40, h: 190, fin: 'weiss', f: { kind: 'tueren', n: 1, hinge: 'l' } },
  { cat: 'Essen & Küche', name: 'Esstisch', kind: 'Tisch', w: 160, d: 90, fin: 'eiche' },
  { cat: 'Essen & Küche', name: 'Stuhl', kind: 'Stuhl', w: 45, d: 50, fin: 'nussbaum' },
  { cat: 'Essen & Küche', name: 'Unterschrank Tür', kind: 'Unterschrank', w: 60, d: 60, fin: 'weiss', f: { kind: 'tueren', n: 1, hinge: 'l' } },
  { cat: 'Essen & Küche', name: 'Unterschrank Schubladen', kind: 'Unterschrank', w: 60, d: 60, fin: 'weiss', f: { kind: 'schubladen', n: 3 } },
  { cat: 'Essen & Küche', name: 'Spülenschrank', kind: 'Unterschrank', w: 80, d: 60, fin: 'weiss', f: { kind: 'tueren', n: 2 } },
  { cat: 'Essen & Küche', name: 'Herd mit Backofen', kind: 'Unterschrank', w: 60, d: 60, fin: 'anthrazit', f: { kind: 'klappen', n: 1 } },
  { cat: 'Essen & Küche', name: 'Hängeschrank', kind: 'Hängeschrank', w: 60, d: 35, fin: 'weiss', f: { kind: 'tueren', n: 1, hinge: 'l' } },
  { cat: 'Essen & Küche', name: 'Kühlschrank hoch', kind: 'Hochschrank', w: 60, d: 65, fin: 'weiss', f: { kind: 'tueren', n: 1, hinge: 'r' } },
  { cat: 'Arbeiten', name: 'Schreibtisch', kind: 'Schreibtisch', w: 140, d: 70, fin: 'eiche' },
  { cat: 'Arbeiten', name: 'Bürostuhl', kind: 'Stuhl', w: 60, d: 60, h: 110, fin: 'anthrazit' },
  { cat: 'Arbeiten', name: 'Rollcontainer', kind: 'Kommode', w: 40, d: 55, h: 60, fin: 'weiss', f: { kind: 'schubladen', n: 3 } },
  { cat: 'Arbeiten', name: 'Aktenschrank', kind: 'Schrank', w: 100, d: 40, h: 200, fin: 'weiss', f: { kind: 'tueren', n: 2 } },
  { cat: 'Bad', name: 'Waschtisch', kind: 'Bad', w: 80, d: 50, fin: 'weiss', f: { kind: 'schubladen', n: 2 } },
  { cat: 'Bad', name: 'Spiegelschrank', kind: 'Hängeschrank', w: 80, d: 15, h: 70, elev: 120, fin: 'weiss', f: { kind: 'tueren', n: 2 } },
  { cat: 'Bad', name: 'WC', kind: 'Bad', w: 40, d: 60, h: 80, fin: 'weiss' },
  { cat: 'Bad', name: 'Dusche', kind: 'Bad', w: 90, d: 90, h: 200, color: '#C7D5DE' },
  { cat: 'Bad', name: 'Badewanne', kind: 'Bad', w: 170, d: 75, h: 60, fin: 'weiss' },
  { cat: 'Technik', name: 'Heizkörper', kind: 'Heizkörper', w: 100, d: 10, fin: 'weiss' },
  { cat: 'Technik', name: 'Waschmaschine', kind: 'Sonstiges', w: 60, d: 60, h: 85, fin: 'weiss', f: { kind: 'klappen', n: 1 } }
];
const CATS = ['Schlafen', 'Wohnen', 'Essen & Küche', 'Arbeiten', 'Bad', 'Technik'];

function normFront(f) { const k = f && FRONTS.some(x => x[0] === f.kind) ? f.kind : 'none'; return { kind: k, n: Math.max(1, Math.min(8, +(f && f.n) || 1)), hinge: f && f.hinge === 'r' ? 'r' : 'l' } }
function itemFrom(p, x, y, rot = 0) {
  const k = KINDS[p.kind] || KINDS.Sonstiges;
  return { id: uid(), name: p.name, kind: p.kind || 'Sonstiges', w: p.w, d: p.d, h: p.h ?? k.h, elev: p.elev ?? k.elev ?? 0, x, y, rot, finish: p.fin || p.finish || 'farbe', color: p.color || finishColor(p.fin) || PALETTE[0][0], front: normFront(p.f || p.front), locked: FIXED_KINDS.includes(p.kind) || undefined };
}
const preset = name => CATALOG.find(p => p.name === name);
const put = (name, x, y, rot = 0, extra = {}) => Object.assign(itemFrom(preset(name), x, y, rot), extra);

/* ---------- Beispielräume ---------- */
function rectPts(w, l) { return [{ x: 0, y: 0 }, { x: w, y: 0 }, { x: w, y: l }, { x: 0, y: l }] }
function newRoom(name, pts, height = 250) {
  const lay = { id: uid(), name: 'Variante A', items: [] };
  return { id: uid(), name, height, pts, openings: [], layouts: [lay], activeLayout: lay.id, updated: Date.now(), floorMat: 'parkett', wallColor: WALL_COLORS[0][0], wallColors: {} };
}
const door = (wall, off, extra = {}) => Object.assign({ id: uid(), type: 'door', wall, off, w: 95, frame: 5, h: 200, hinge: 'l', swing: 'in' }, extra);
const win = (wall, off, w, extra = {}) => Object.assign({ id: uid(), type: 'window', wall, off, w, frame: 5, sill: 90, h: 135, sashes: [{ kind: 'drehkipp', hinge: 'l' }] }, extra);

function sampleRooms() {
  /* Kleine Wohnung: Flur als Anker, alle anderen Räume hängen über ihre Tür am Flur.
     Absichtlich drin: Nische mit Fenstertür (Schlafzimmer), 3 cm Messfehler (Arbeitszimmer/Küche),
     eine freie Haustür mit Plus. */
  const ln = (p, pd, c, cd) => { c.link = { to: p.id, door: [pd.id, cd.id], t: 11.5, tm: false } };
  const f = newRoom('Flur', rectPts(520, 130));
  const fW = door(0, 60, { swing: 'out' }), fK = door(0, 400, { w: 85, swing: 'out' }), fA = door(1, 25, { w: 85, swing: 'out' }), fB = door(2, 20, { w: 80, swing: 'out' }), fS = door(2, 330, { w: 90, swing: 'out' });
  f.openings = [fW, fK, fA, fB, fS, door(3, 15, { w: 100, frame: 8, name: 'Haustür' })];
  f.layouts[0].items = [put('Kommode', 305, 110, 180, { name: 'Schuhschrank', w: 100, d: 40 })];
  /* Wohnzimmer */
  const w = newRoom('Wohnzimmer', rectPts(360, 420), 255), wD = door(2, 205, { hinge: 'r' });
  w.openings = [win(0, 110, 200, { sill: 0, h: 215, sashes: [{ kind: 'drehkipp', hinge: 'l' }, { kind: 'dreh', hinge: 'r' }] }), win(3, 10, 100), wD];
  w.layouts[0].items = [
    put('Sofa 3-Sitzer', 45, 150, 270), put('Couchtisch', 170, 150, 90), put('TV-Board', 340, 120, 90),
    put('Esstisch', 260, 320), put('Stuhl', 215, 245), put('Stuhl', 305, 245), put('Stuhl', 215, 390, 180), put('Stuhl', 305, 390, 180)
  ];
  /* Küche */
  const k = newRoom('Küche', rectPts(320, 260)), kD = door(2, 206.5, { w: 85, hinge: 'r' });
  k.openings = [win(0, 100, 100, { sill: 110, h: 120 }), kD];
  k.layouts[0].items = [
    put('Kühlschrank hoch', 30, 32.5), put('Unterschrank Schubladen', 90, 30), put('Spülenschrank', 160, 30),
    put('Unterschrank Schubladen', 230, 30), put('Herd mit Backofen', 290, 30), put('Hängeschrank', 230, 17.5), put('Hängeschrank', 290, 17.5),
    put('Esstisch', 250, 215, 0, { w: 80, d: 80, name: 'Küchentisch' }), put('Stuhl', 250, 147), put('Stuhl', 185, 215, 270)
  ];
  /* Arbeitszimmer: liegt 3 cm tiefer, als es zur Küche passen würde */
  const a = newRoom('Arbeitszimmer', rectPts(300, 280), 245), aD = door(3, 173, { w: 85, hinge: 'r' });
  a.openings = [win(1, 80, 120, { sashes: [{ kind: 'dreh', hinge: 'l' }, { kind: 'drehkipp', hinge: 'r' }] }), aD];
  a.layouts[0].items = [put('Schreibtisch', 265, 140, 90), put('Bürostuhl', 195, 140, 270), put('Rollcontainer', 272.5, 240, 90), put('Aktenschrank', 140, 20, 0), put('Regal', 110, 262.5, 180)];
  /* Schlafzimmer mit Fenstertür in einer Nische */
  const s = newRoom('Schlafzimmer', rectPts(380, 400)), sD = door(0, 100, { w: 90, hinge: 'r' });
  s.openings = [sD, win(2, 130, 120, { sill: 0, h: 215 })];
  insertNiche(s, 2, 120, 140, 30);
  s.layouts[0].items = [put('Bett 180', 280, 220, 90), put('Nachttisch', 360, 107.5, 90), put('Nachttisch', 360, 332.5, 90), put('Kleiderschrank', 30, 250, 270, { w: 200, front: normFront({ kind: 'tueren', n: 4 }) })];
  /* WC */
  const b = newRoom('WC', rectPts(128, 200)), bD = door(0, 28.5, { w: 80, hinge: 'r' });
  b.openings = [bD, win(2, 34, 60, { sill: 150, h: 60, sashes: [{ kind: 'drehkipp', hinge: 'l' }] })];
  b.layouts[0].items = [put('WC', 40, 170, 180), put('Waschtisch', 110.5, 120, 90, { name: 'Handwaschbecken', w: 50, d: 35, front: normFront({ kind: 'none' }) })];
  ln(f, fW, w, wD); ln(f, fK, k, kD); ln(f, fA, a, aD); ln(f, fS, s, sD); ln(f, fB, b, bD);
  s.wallColors = { 1: '#CED7C9' }; w.wallColor = '#E8DECF'; k.floorMat = 'fliesen'; b.floorMat = 'fliesen'; a.wallColors = { 0: '#C9D2DC' };
  f.pos = { x: 0, y: 0 }; f.pa = 0;
  for (const r of [f, w, k, a, s, b]) { r.floor = 'eg'; r.done = true }
  return [f, w, k, a, s, b];
}

/* ---------- Zustand, Speichern, Rückgängig ---------- */
const STORE_KEY = 'raumplaner.v2', OLD_KEY = 'raumplaner.v1';
function defaultState() { const rooms = sampleRooms(); return { v: 2, rooms, floors: [{ id: 'eg', name: 'Erdgeschoss' }], tIn: 11.5, tOut: 30, custom: [], settings: { grid: 5, snap: true, resize: false, fronts: 'auswahl' } } }
function validState(s) { return s && Array.isArray(s.rooms) && s.rooms.every(r => Array.isArray(r.pts) && r.pts.length >= 3 && Array.isArray(r.layouts) && r.layouts.length) }
/* Pläne aus der bisherigen App übernehmen (library → custom, Möbel bekommen Höhe und Fronten) */
function migrate(s) {
  s.v = 2; s.custom = s.custom || (s.library || []).map(l => ({ cat: 'Eigene', name: l.name, kind: l.type || 'Sonstiges', w: l.w, d: l.d, color: l.color }));
  delete s.library;
  s.settings = Object.assign({ grid: 5, snap: true, resize: false, fronts: 'auswahl' }, s.settings || {});
  for (const r of s.rooms) {
    r.openings = r.openings || []; r.height = r.height || 250; r.updated = r.updated || Date.now(); r.floorMat = r.floorMat || 'parkett'; r.wallColor = r.wallColor || WALL_COLORS[0][0]; r.wallColors = r.wallColors || {};
    for (const l of r.layouts) for (const it of l.items) {
      it.kind = it.kind || it.type || 'Sonstiges'; delete it.type;
      const k = KINDS[it.kind] || KINDS.Sonstiges;
      if (it.h == null) it.h = k.h; if (it.elev == null) it.elev = k.elev || 0; it.front = normFront(it.front);
      if (!it.finish) { const c = String(it.color || '').toUpperCase(); it.finish = { '#D7B98E': 'eiche', '#9C6E4E': 'nussbaum', '#E8DFCF': 'weiss', '#F2EEE6': 'weiss', '#737B83': 'anthrazit', '#C9CFD3': 'weiss' }[c] || 'farbe' }
    }
  }
  return s;
}
function loadState() {
  try { const j = localStorage.getItem(STORE_KEY); if (j) { const s = JSON.parse(j); if (validState(s)) return migrate(s) } } catch (e) { }
  /* erster Start der neuen Version: Räume aus der bisherigen Version übernehmen (die bleibt unverändert) */
  try {
    const j = localStorage.getItem(OLD_KEY);
    if (j) { const s = JSON.parse(j); if (validState(s) && s.rooms.length) { const m = migrate(s); for (const r of m.rooms) r.done = r.done ?? true; m.fromOld = true; return m } }
  } catch (e) { }
  return defaultState();
}

Object.assign(RP, { FINISHES, WALL_COLORS, FLOORS, finishColor, itemColor, wallColor, KINDS, FRONTS, FIXED_KINDS, PALETTE, CATALOG, CATS, normFront, itemFrom, rectPts, newRoom, door, win, sampleRooms, STORE_KEY, defaultState, validState, migrate, loadState });
