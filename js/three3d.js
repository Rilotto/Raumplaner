/* Raumplaner – 3D-Ansicht (Puppenhaus). three.js wird erst geladen, wenn jemand auf „3D“ tippt.
   Sparsam: gezeichnet wird nur, wenn sich etwas bewegt; Schatten nur, wenn Licht an ist;
   Räume außerhalb des Fokus sind durchsichtig und unbeleuchtet. */
const V3 = {
  on: false, focus: null, light: true, time: 15, q: 'spar', anim: null, raf: 0,
  get prefs() { try { return JSON.parse(localStorage.getItem('raumplaner.3d') || '{}') } catch { return {} } },
  save() { try { localStorage.setItem('raumplaner.3d', JSON.stringify({ light: V3.light, time: V3.time, q: V3.q })) } catch { } },
  stop() { stop3D() }
};
Object.assign(V3, (() => { const p = V3.prefs; return { light: p.light ?? true, time: p.time ?? 15, q: p.q || 'spar' } })());

const WOOD = { eiche: 1, nussbaum: 1 };
let T3 = null; /* alles, was zur laufenden Szene gehört */

function loadThree() {
  if (window.THREE) return Promise.resolve();
  /* feste Version vom CDN; lokale Kopie nur als Ersatz beim Entwickeln */
  const src = ['https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js', 'vendor/three.min.js'];
  const one = u => new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.crossOrigin = 'anonymous'; s.onload = () => window.THREE ? ok() : no(); s.onerror = () => { s.remove(); no() }; document.head.appendChild(s) });
  return V3.loading ||= one(src[0]).catch(() => one(src[1])).catch(e => { V3.loading = null; throw new Error('three') });
}
function hasGL() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')) } catch { return false } }

/* ---------- Oberfläche ---------- */
function hud3() {
  const box = $('#v3d');
  if (!box.dataset.ready) {
    box.dataset.ready = 1;
    box.innerHTML = `<div class="v3host" id="v3host"></div><div class="v3labels" id="v3labels"></div>
      <div class="v3top" id="v3top"></div>
      <div class="v3light" id="v3light"></div>
      <div class="v3msg" id="v3msg" hidden></div>`;
    box.addEventListener('click', onHud3);
    box.addEventListener('input', e => { if (e.target.id === 'v3time') { V3.time = +e.target.value; $('#v3clock').textContent = clock(V3.time); V3.save(); if (T3) { applyLight(); req() } } });
  }
  const r = V3.focus && S.rooms.find(x => x.id === V3.focus), rs = floorRooms(), i = r ? rs.indexOf(r) : -1;
  $('#v3top').innerHTML = r
    ? `<button class="b ic q" data-v="over" aria-label="Zur Übersicht">${ic('back')}</button>
       <div class="v3name"><b>${esc(r.name)}</b><small>${(Math.abs(polyArea(r.pts)) / 1e4).toFixed(1).replace('.', ',')} m² · Raum ${i + 1} von ${rs.length}</small></div>
       <button class="b ic q" data-v="prev" aria-label="Vorheriger Raum"${rs.length < 2 ? ' disabled' : ''}>${ic('back')}</button>
       <button class="b ic q flip" data-v="next" aria-label="Nächster Raum"${rs.length < 2 ? ' disabled' : ''}>${ic('back')}</button>
       <button class="b p" data-v="edit">Bearbeiten</button>`
    : `<div class="v3name"><b>${esc(floors().find(f => f.id === UI.floor)?.name || 'Etage')}</b><small>Raum antippen zum Hineinzoomen</small></div>
       <div class="seg sm" role="group" aria-label="Qualität"><button data-v="q:spar" aria-pressed="${V3.q === 'spar'}">Sparsam</button><button data-v="q:schoen" aria-pressed="${V3.q === 'schoen'}">Schön</button></div>`;
  const lit = r || V3.light;
  $('#v3light').innerHTML = `${r ? '' : `<button class="sw" data-v="light" role="switch" aria-checked="${V3.light}"><i></i>Licht</button>`}
    ${lit ? `<label class="v3t"><span>${ic('sun')}</span><input type="range" id="v3time" min="5" max="22" step="0.25" value="${V3.time}" aria-label="Tageszeit"><b id="v3clock">${clock(V3.time)}</b></label>` : '<small>Licht aus: schneller und sparsamer</small>'}`;
}
const clock = t => `${Math.floor(t)}:${String(Math.round((t % 1) * 60)).padStart(2, '0')}`;

function onHud3(e) {
  const b = e.target.closest('[data-v]'); if (!b) { const l = e.target.closest('[data-room3]'); if (l) focusRoom(l.dataset.room3); return }
  const v = b.dataset.v, rs = floorRooms();
  if (v === 'over') focusRoom(null);
  else if (v === 'prev' || v === 'next') { const i = rs.findIndex(r => r.id === V3.focus); focusRoom(rs[(i + (v === 'next' ? 1 : -1) + rs.length) % rs.length].id) }
  else if (v === 'edit') edit3(V3.focus);
  else if (v === 'light') { V3.light = !V3.light; V3.save(); hud3(); if (T3) { applyLook(); req() } }
  else if (v.startsWith('q:')) { V3.q = v.slice(2); V3.save(); hud3(); rebuild3() }
}
function edit3(roomId, itemId) {
  stop3D(); openRoom(roomId);
  if (itemId) { UI.sel = { kind: 'item', id: itemId }; renderSheet(); render() }
}

/* Einstieg aus renderRooms() */
function open3D() {
  V3.on = true; hud3();
  $('#addFree').hidden = true;
  $('#fnote').textContent = 'Ziehen dreht, zwei Finger zoomen und schieben. Raum antippen zoomt hinein, Möbel antippen öffnet sie zum Bearbeiten.';
  const msg = $('#v3msg');
  if (!hasGL()) { msg.hidden = false; msg.textContent = 'Dieses Gerät kann keine 3D-Grafik anzeigen.'; return }
  if (!window.THREE) { msg.hidden = false; msg.innerHTML = '<span class="spin"></span>3D wird geladen…' }
  loadThree().then(() => { if (!V3.on || UI.rv !== '3d') return; msg.hidden = true; rebuild3(true) })
    .catch(() => { msg.hidden = false; msg.textContent = '3D konnte nicht geladen werden.' });
}
function stop3D() {
  V3.on = false; cancelAnimationFrame(V3.raf); V3.raf = 0; V3.anim = null;
  const a = $('#addFree'); if (a) a.hidden = false;
  if (!T3) return;
  T3.ro?.disconnect();
  T3.scene.traverse(o => { o.geometry?.dispose(); [].concat(o.material || []).forEach(m => m.dispose()) });
  Object.values(T3.tex).forEach(t => t.dispose());
  T3.renderer.dispose(); T3.renderer.forceContextLoss?.(); T3.renderer.domElement.remove();
  $('#v3labels').innerHTML = ''; T3 = null;
}

/* ---------- Texturen (einmal pro Szene, klein) ---------- */
function canvasTex(size, draw, rep) {
  const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rep) t.repeat.set(1 / rep, 1 / rep);
  t.anisotropy = 4; return t;
}
function rnd(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647 }
function makeTextures(q) {
  const N = q === 'schoen' ? 512 : 256, R = rnd(7);
  const grain = (g, n) => { /* helle Holzmaserung, wird mit der Holzfarbe multipliziert */
    g.fillStyle = '#fff'; g.fillRect(0, 0, n, n);
    for (let i = 0; i < n * .9; i++) { const y = R() * n, a = .03 + R() * .07; g.strokeStyle = `rgba(90,60,30,${a})`; g.lineWidth = .5 + R() * 1.6; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= n; x += n / 8) g.lineTo(x, y + Math.sin(x / n * 6.28 * (1 + R())) * 2.5); g.stroke() }
  };
  return {
    grain: canvasTex(N, grain),
    parkett: canvasTex(N * 2, (g, n) => { /* Dielen 20 cm breit, Kachel 160 cm, nahtlos */
      const rows = 8, h = n / rows; g.fillStyle = '#E0C9A2'; g.fillRect(0, 0, n, n);
      for (let r = 0; r < rows; r++) {
        let x = R() * n * .5; const start = x;
        while (x < start + n) {
          const len = n * (.45 + R() * .4), tone = .93 + R() * .1, c = `rgb(${226 * tone | 0},${203 * tone | 0},${165 * tone | 0})`;
          for (const ox of [0, -n]) {
            const X = x + ox; g.fillStyle = c; g.fillRect(X, r * h, len, h);
            g.save(); g.beginPath(); g.rect(X, r * h, len, h); g.clip();
            for (let k = 0; k < 9; k++) { const y = r * h + R() * h; g.strokeStyle = `rgba(125,88,48,${.05 + R() * .07})`; g.lineWidth = .6 + R(); g.beginPath(); g.moveTo(X, y); g.bezierCurveTo(X + len * .3, y + R() * 3 - 1.5, X + len * .6, y + R() * 3 - 1.5, X + len, y + R() * 2 - 1); g.stroke() }
            g.restore(); g.fillStyle = 'rgba(90,62,34,.32)'; g.fillRect(X, r * h, 1.5, h);
          }
          x += len;
        }
        g.fillStyle = 'rgba(90,62,34,.28)'; g.fillRect(0, r * h, n, 1.5);
      }
    }, 160),
    fliesen: canvasTex(N, (g, n) => { /* 60er Fliesen, Kachel 120 cm */
      const h = n / 2; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const t = 236 + R() * 8 | 0; g.fillStyle = `rgb(${t},${t - 2},${t - 6})`; g.fillRect(i * h, j * h, h, h) }
      g.fillStyle = 'rgba(150,145,135,.55)'; g.fillRect(0, 0, n, 2); g.fillRect(0, h - 1, n, 2); g.fillRect(0, 0, 2, n); g.fillRect(h - 1, 0, 2, n);
    }, 120)
  };
}

/* ---------- Szene ---------- */
function mat(color, o = {}) {
  const M = V3.q === 'schoen' ? THREE.MeshStandardMaterial : THREE.MeshLambertMaterial, p = { color: new THREE.Color(color), ...o };
  if (V3.q === 'schoen') Object.assign(p, { roughness: o.roughness ?? .85, metalness: 0 }); else delete p.roughness;
  return new M(p);
}
function ghostOf(m) { /* durchsichtig, unbeleuchtet */
  const c = (m.color || new THREE.Color('#ccc')).clone().lerp(new THREE.Color('#ffffff'), .35);
  return new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .16, depthWrite: false });
}
function addMesh(parent, geo, m, pos, info) {
  const me = new THREE.Mesh(geo, m); if (pos) me.position.set(pos[0], pos[1], pos[2]);
  me.castShadow = me.receiveShadow = true; me.userData = { ...info }; parent.add(me); return me;
}

function rebuild3(first) {
  const keepCam = T3 && !first ? { ...T3.cam } : null; stop3Dscene();
  const host = $('#v3host'); if (!host) return;
  const R = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power', alpha: true });
  R.setPixelRatio(1);
  R.shadowMap.enabled = true; R.shadowMap.type = V3.q === 'schoen' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap; R.shadowMap.autoUpdate = true;
  host.appendChild(R.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, 10, 40000);
  T3 = { renderer: R, scene, camera, rooms: {}, tex: makeTextures(V3.q), cam: null, labels: [], pr: 1 };
  /* Licht */
  T3.hemi = new THREE.HemisphereLight(0xffffff, 0xd9d3c7, 1); scene.add(T3.hemi);
  T3.sun = new THREE.DirectionalLight(0xfff4e2, 1); T3.sun.castShadow = true;
  const sm = 2048; T3.sun.shadow.mapSize.set(sm, sm); T3.sun.shadow.bias = -0.0006; T3.sun.shadow.normalBias = 1.5;
  scene.add(T3.sun, T3.sun.target);
  T3.lamp = new THREE.PointLight(0xffd7a3, 0, 900, 1.6); scene.add(T3.lamp);
  /* Räume */
  layoutFloor(); const rs = floorRooms(), { C } = contacts(rs);
  /* Wanddicke je Wand: zwischen zwei Räumen je die Hälfte, außen die Außenwand (gedeckelt, Nischen dünner) */
  T3.nmap = {};
  T3.thick = Object.fromEntries(rs.map(r => { const m = wallModel(r, C); T3.nmap[r.id] = Object.fromEntries([...m.skip].map(([i, x]) => [i, x.p])); return [r.id, m.W.map((w, i) => { if (m.skip.has(i)) return 12; const sg = m.segs[i], cl = sg.filter(x => !x.free).reduce((a, x) => a + x.s1 - x.s0, 0); return cl > w.len / 2 ? Math.max(2, sg.find(x => !x.free).t / 2) : Math.min(24, tOut(r)) })] }));
  for (const r of rs) T3.rooms[r.id] = buildRoom(r);
  const b = bbox(rs.flatMap(wpts)); T3.bb = b;
  /* Bodenplatte unter dem Haus als ruhiger Hintergrund */
  const pad = 400, gw = b.maxX - b.minX + pad * 2, gd = b.maxY - b.minY + pad * 2;
  T3.ground = addMesh(scene, new THREE.PlaneGeometry(gw, gd).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: .12 }), [(b.minX + b.maxX) / 2, -1, (b.minY + b.maxY) / 2]);
  T3.ground.castShadow = false;
  /* Bedienung */
  bind3(R.domElement);
  T3.ro = new ResizeObserver(() => { size3(); req() }); T3.ro.observe(host);
  size3();
  /* Kamera: aus dem Editor zurück → im Raum starten */
  const f = V3.focus && T3.rooms[V3.focus] ? V3.focus : null; V3.focus = f;
  T3.cam = keepCam || camFor(f);
  if (first && V3.zoomOutFrom && T3.rooms[V3.zoomOutFrom]) { T3.cam = camFor(V3.zoomOutFrom); V3.focus = null; V3.zoomOutFrom = null; hud3(); fly(camFor(null), 900) }
  applyLook(); labels3(); hud3(); req();
}
function stop3Dscene() {
  if (!T3) return; const host = $('#v3host'); cancelAnimationFrame(V3.raf); V3.raf = 0; T3.ro?.disconnect();
  T3.scene.traverse(o => { o.geometry?.dispose(); [].concat(o.material || []).forEach(m => m.dispose()) });
  Object.values(T3.tex).forEach(t => t.dispose()); T3.renderer.dispose(); T3.renderer.domElement.remove(); if (host) host.innerHTML = ''; T3 = null;
}
/* Scharf im Stand, gröber nur während Bewegung: spart Strom, ohne pixelig zu wirken */
function setPR(hi) {
  const d = devicePixelRatio || 1, want = hi ? Math.min(d, V3.q === 'schoen' ? 2 : 1.75) : Math.min(d, V3.q === 'schoen' ? 1.25 : 1);
  if (T3.pr !== want) { T3.pr = want; T3.renderer.setPixelRatio(want); size3() }
}
function moving3() { V3.moving = true; clearTimeout(V3.idleT); V3.idleT = setTimeout(() => { V3.moving = false; req() }, 160) }
function size3() { const h = $('#v3host'); if (!T3 || !h) return; const w = h.clientWidth || 1, hh = h.clientHeight || 1; T3.renderer.setSize(w, hh, false); T3.camera.aspect = w / hh; T3.camera.updateProjectionMatrix() }

function buildRoom(r) {
  const g = new THREE.Group(), P = wpts(r), R = { ...r, pts: P }, H = roomH(r), W = walls(R), th = T3.thick[r.id], out = { group: g, walls: [], cuts: [], lit: [], room: r };
  g.userData.room = r.id; T3.scene.add(g);
  /* Boden */
  const sh = new THREE.Shape(P.map(p => new THREE.Vector2(p.x, -p.y))), fg = new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2);
  const ft = T3.tex[r.floorMat === 'fliesen' ? 'fliesen' : 'parkett'];
  const floor = addMesh(g, fg, mat('#ffffff', { map: ft, roughness: r.floorMat === 'fliesen' ? .5 : .75 }), null, { room: r.id, floor: true }); floor.castShadow = false;
  /* Decke, die nur Schatten wirft: so fällt Licht nur durch die Fenster */
  const ceil = addMesh(g, fg.clone(), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }), [0, H - .5, 0], { room: r.id, ceil: true });
  ceil.receiveShadow = false; ceil.renderOrder = -1; out.ceil = ceil;
  /* Wände: nach außen dick, gemeinsame Wände je Raum halb so dick */
  const capM = mat('#3A3F43'), outM = mat('#EDEDEA');
  W.forEach((w, i) => {
    const n = inNormal(R, w), t = th[i], nx = W[(i + 1) % W.length];
    const pv = W[(i + W.length - 1) % W.length], np = inNormal(R, pv), convexEnd = nx.ux * n.x + nx.uy * n.y > .5, convexStart = w.ux * np.x + w.uy * np.y > .5, tNext = th[nx.i];
    const inner = mat(wallColor(r, i)), seg = [], ops = r.openings.filter(o => o.wall === i).sort((a, b) => a.off - b.off);
    /* an Innenecken (z. B. Nischen) minimal kürzer, damit sich keine Flächen überlagern und flimmern */
    let s0 = convexStart ? 0 : .6; const end = convexEnd ? w.len + tNext : w.len - .6;
    for (const o of ops) { seg.push([s0, o.off, 0, H]); const sl = sillOf(o), top = Math.min(H, sl + heightOf(o)); if (sl > 0) seg.push([o.off, o.off + o.w, 0, sl]); if (top < H) seg.push([o.off, o.off + o.w, top, H]); s0 = o.off + o.w }
    seg.push([s0, end, 0, H]);
    const rot = Math.atan2(-w.uy, w.ux), innerIsPlusZ = (-w.uy * n.x + w.ux * n.y) > 0;
    const mats = [capM, capM, capM, capM, innerIsPlusZ ? inner : outM, innerIsPlusZ ? outM : inner];
    const wg = new THREE.Group(); g.add(wg); wg.userData = { room: r.id, wall: i, n };
    for (const [a, b, y0, y1] of seg) {
      if (b - a < .5 || y1 - y0 < .5) continue;
      const cx = w.a.x + w.ux * (a + b) / 2 - n.x * t / 2, cz = w.a.y + w.uy * (a + b) / 2 - n.y * t / 2;
      const m = addMesh(wg, new THREE.BoxGeometry(b - a, y1 - y0, t), mats, [cx, (y0 + y1) / 2, cz], { room: r.id, wall: i }); m.rotation.y = rot;
    }
    /* niedriger Sockel, der sichtbar bleibt, wenn die Wand für den Blick ausgeblendet wird */
    const stub = addMesh(g, new THREE.BoxGeometry(end, 10, t), mats, [w.a.x + w.ux * end / 2 - n.x * t / 2, 5, w.a.y + w.uy * end / 2 - n.y * t / 2], { room: r.id }); stub.rotation.y = rot; stub.visible = false;
    /* Glas und Rahmen der Fenster */
    for (const o of ops) {
      if (o.type !== 'window') continue;
      const sl = sillOf(o), hh = Math.min(heightOf(o), H - sl), mid = o.off + o.w / 2, cx = w.a.x + w.ux * mid - n.x * t / 2, cz = w.a.y + w.uy * mid - n.y * t / 2;
      const glass = addMesh(wg, new THREE.PlaneGeometry(o.w - 10, hh - 10), new THREE.MeshBasicMaterial({ color: 0xcfe3ee, transparent: true, opacity: .22, depthWrite: false, side: THREE.DoubleSide }), [cx, sl + hh / 2, cz], { room: r.id, glass: true });
      glass.rotation.y = rot; glass.castShadow = false; glass.receiveShadow = false;
      const fm = mat('#FAFAF8'), fr = [[o.w, 5, 0, sl + 2.5], [o.w, 5, 0, sl + hh - 2.5], [5, hh, -o.w / 2 + 2.5, sl + hh / 2], [5, hh, o.w / 2 - 2.5, sl + hh / 2]];
      const S = sashes(o); for (let k = 1; k < S.length; k++) fr.push([5, hh, -o.w / 2 + o.w * k / S.length, sl + hh / 2]);
      for (const [bw, bh, dx, y] of fr) { const m = addMesh(wg, new THREE.BoxGeometry(bw, bh, 6), fm, [cx + w.ux * dx, y, cz + w.uy * dx], { room: r.id }); m.rotation.y = rot }
    }
    out.walls.push({ g: wg, stub, n, i });
  });
  /* Möbel */
  for (const it of layout(r).items) buildItem(g, it, r);
  g.traverse(o => { if (o.isMesh && !o.userData.ceil) { o.userData.litM = o.material; o.userData.ghostM = [].concat(o.material).map(m => m.isShadowMaterial ? m : ghostOf(m)); if (!Array.isArray(o.material)) o.userData.ghostM = o.userData.ghostM[0] } });
  return out;
}

function buildItem(parent, it, r) {
  const g = new THREE.Group(), col = itemColor(it), wood = WOOD[it.finish];
  const H = Math.max(2, +it.h || 75), E = +it.elev || 0, w = it.w, d = it.d, info = { room: r.id, item: it.id };
  const fp = toFloor(r, it); g.position.set(fp.x, E, fp.y); g.rotation.y = -((it.rot || 0) * Math.PI / 180 + (r.pa || 0)); g.userData = info; parent.add(g);
  const M = wood ? mat(col, { map: T3.tex.grain, roughness: .7 }) : mat(col);
  const box = (bw, bh, bd, x, y, z, m = M) => addMesh(g, new THREE.BoxGeometry(bw, bh, bd), m, [x, y, z], info);
  const k = it.kind, front = d / 2; /* Front zeigt nach lokal +y = +z */
  if (k === 'Bett') {
    const base = Math.min(30, H * .6); box(w, base, d, 0, base / 2, 0);
    const mt = mat('#F5F3EE'); box(w - 6, H - base + 8, d - 8, 0, base + (H - base + 8) / 2 - 4, 2, mt);
    box(w, 85, 6, 0, 42.5, -d / 2 + 3); /* Kopfteil */
    const pw = w > 120 ? (w - 24) / 2 : w - 16; for (let p = 0; p < (w > 120 ? 2 : 1); p++) box(pw, 12, 40, w > 120 ? (p ? 1 : -1) * (pw / 2 + 4) : 0, H + 8, -d / 2 + 32, mt);
    box(w - 4, 6, d * .55, 0, H + 5, d * .2, mat('#DCE3E6'));
  } else if (k === 'Sofa' || k === 'Sessel') {
    const seat = 44, arm = Math.min(16, w * .15), back = Math.min(20, d * .25);
    box(w, seat - 10, d, 0, (seat - 10) / 2, 0); box(w - 2 * arm, 12, d - back - 4, 0, seat - 4, back / 2 + 2, mat(new THREE.Color(col).lerp(new THREE.Color('#ffffff'), .12)));
    box(w, H, back, 0, H / 2, -d / 2 + back / 2); box(arm, 62, d, -w / 2 + arm / 2, 31, 0); box(arm, 62, d, w / 2 - arm / 2, 31, 0);
  } else if (k === 'Tisch' || k === 'Schreibtisch') {
    box(w, 4, d, 0, H - 2, 0); const l = 5, ix = w / 2 - 6, iz = d / 2 - 6, lm = k === 'Schreibtisch' && !wood ? mat('#3A3F43') : M;
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(l, H - 4, l, sx * ix, (H - 4) / 2, sz * iz, lm);
  } else if (k === 'Stuhl') {
    const s = 46; box(w * .9, 4, d * .9, 0, s, 0); box(w * .9, H - s, 4, 0, s + (H - s) / 2, -d * .45 + 2);
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(3.5, s, 3.5, sx * (w * .45 - 2), s / 2, sz * (d * .45 - 2));
  } else if (k === 'Regal') {
    const t = 2.5, n = Math.max(2, Math.round(H / 38)); box(t, H, d, -w / 2 + t / 2, H / 2, 0); box(t, H, d, w / 2 - t / 2, H / 2, 0); box(w, H, 1.5, 0, H / 2, -d / 2 + .75);
    for (let i = 0; i <= n; i++) box(w - 2 * t, t, d - 1.5, 0, Math.min(H - t / 2, t / 2 + i * (H - t) / n), .75);
  } else if (k === 'Heizkörper') {
    box(w, H, d, 0, H / 2, 0, mat('#F7F7F5'));
  } else if (it.name === 'Dusche') {
    box(w, 4, d, 0, 2, 0, mat('#F4F4F2')); const gl = new THREE.MeshBasicMaterial({ color: 0xd6e6ee, transparent: true, opacity: .28, depthWrite: false });
    const a = box(1, H, d, w / 2, H / 2, 0, gl), b = box(w, H, 1, 0, H / 2, d / 2, gl); a.castShadow = b.castShadow = false;
  } else {
    box(w, H, d, 0, H / 2, 0);
    /* Fronten andeuten: Fugen und Griffe */
    const f = it.front, n = Math.max(1, f?.n || 1), dark = mat('#2E3236');
    if (f && f.kind && f.kind !== 'none') {
      const fug = mat(new THREE.Color(col).multiplyScalar(.72));
      if (f.kind === 'schubladen') for (let i = 1; i < n; i++) box(w - 4, .8, .6, 0, H * i / n, front + .3, fug);
      else for (let i = 1; i < n; i++) box(.8, H - 4, .6, -w / 2 + w * i / n, H / 2, front + .3, fug);
      for (let i = 0; i < n; i++) {
        if (f.kind === 'schubladen') box(Math.min(16, w * .4), 1.6, 1.6, 0, H * (i + .5) / n + H / n * .3, front + 1, dark);
        else { const cx = -w / 2 + w * (i + .5) / n, side = n === 1 ? (f.hinge === 'r' ? -1 : 1) : (i % 2 ? -1 : 1); box(1.6, Math.min(18, H * .3), 1.6, cx + side * (w / n / 2 - 5), H * (E > 0 ? .25 : .6), front + 1, dark) }
      }
    }
    if (it.name?.includes('Herd') || it.name?.includes('Kochfeld')) box(w * .8, .6, d * .7, 0, H + .3, 0, mat('#1F2326'));
  }
}

/* ---------- Licht und Fokus ---------- */
function sunDir(t) {
  const az = (90 + (t - 6) / 14 * 180 + northDeg()) * Math.PI / 180, alt = Math.max(0, Math.sin(Math.PI * (t - 6) / 14)) * 52 * Math.PI / 180;
  return { x: Math.sin(az) * Math.cos(alt), y: Math.sin(alt), z: -Math.cos(az) * Math.cos(alt), alt };
}
function applyLight() {
  const lit = !!V3.focus || V3.light, t = V3.time, d = sunDir(t), day = t > 6.2 && t < 19.8;
  const warm = Math.max(0, 1 - Math.sin(Math.PI * (t - 6) / 14) * 1.6), dusk = clamp((Math.abs(t - 13) - 5) / 2, 0, 1);
  const fr = V3.focus ? [T3.rooms[V3.focus]] : Object.values(T3.rooms);
  const b = bbox(fr.flatMap(o => wpts(o.room))), cx = (b.minX + b.maxX) / 2, cz = (b.minY + b.maxY) / 2, rad = Math.hypot(b.maxX - b.minX, b.maxY - b.minY) / 2 + 60;
  T3.sun.visible = lit && day; T3.sun.castShadow = lit && day;
  T3.sun.color.setRGB(1, .93 - warm * .2, .84 - warm * .4); T3.sun.intensity = lit ? (V3.q === 'schoen' ? .95 : .85) * (1 - dusk * .5) : 0;
  T3.sun.position.set(cx + d.x * 2000, Math.max(d.y, .05) * 2000, cz + d.z * 2000); T3.sun.target.position.set(cx, 0, cz); T3.sun.target.updateMatrixWorld();
  const sc = T3.sun.shadow.camera; sc.left = sc.bottom = -rad; sc.right = sc.top = rad; sc.near = 100; sc.far = 4500; sc.updateProjectionMatrix();
  /* Himmel: tagsüber hell, abends blau und dunkler; Licht aus = gleichmäßig hell */
  if (!lit) { T3.hemi.intensity = 1.05; T3.hemi.color.set(0xffffff); T3.hemi.groundColor.set(0xd9d3c7) }
  else { T3.hemi.intensity = day ? .9 - dusk * .3 : .32; T3.hemi.color.setRGB(day ? 1 : .62, day ? 1 : .7, 1); T3.hemi.groundColor.set(day ? 0xd4cbbd : 0x3a3f4a) }
  /* abends brennt im fokussierten Raum Licht */
  const night = lit && (t < 7 || t > 19);
  if (night && V3.focus) { const r = T3.rooms[V3.focus].room; T3.lamp.position.set(cx, roomH(r) - 25, cz); T3.lamp.intensity = t > 19 ? clamp((t - 19) / 1.5, 0, 1) * 1.1 : clamp((7 - t) / 1.5, 0, 1) * 1.1; T3.lamp.distance = rad * 2.6 }
  else T3.lamp.intensity = 0;
  for (const o of Object.values(T3.rooms)) o.ceil.visible = lit && (!V3.focus || o.room.id === V3.focus);
  T3.renderer.setClearColor(0x000000, 0);
}
function applyLook() {
  for (const [id, o] of Object.entries(T3.rooms)) {
    const ghost = V3.focus && id !== V3.focus;
    o.group.traverse(m => { if (!m.isMesh || m.userData.ceil) return; m.material = ghost ? m.userData.ghostM : m.userData.litM; m.castShadow = !ghost && !m.userData.glass && !m.userData.floor; m.receiveShadow = !ghost });
  }
  applyLight(); cutaway();
}
/* Wände, die zwischen Kamera und Raum stehen, werden zum niedrigen Sockel */
function cutaway() {
  if (!T3) return; const c = T3.camera.position, tg = T3.cam.target;
  const vx = c.x - tg.x, vz = c.z - tg.z, l = Math.hypot(vx, vz) || 1, steep = T3.cam.pitch > 1.25;
  for (const [id, o] of Object.entries(T3.rooms)) {
    const ghost = V3.focus && id !== V3.focus;
    for (const w of o.walls) {
      const pi = T3.nmap?.[id]?.[w.i], nn = pi != null ? (o.walls.find(q => q.i === pi)?.n || w.n) : w.n; /* Nischenwände folgen ihrer Hauptwand */
      const cut = !ghost && !steep && (-nn.x * vx + -nn.y * vz) / l > .3;
      w.g.children.forEach(m => { if (m.userData.glass) { m.visible = !cut; return } m.material = cut ? (T3.shadowOnly ||= new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })) : (ghost ? m.userData.ghostM : m.userData.litM) });
      w.stub.visible = cut;
    }
  }
}

/* ---------- Kamera ---------- */
function camFor(id) {
  const rs = id ? [T3.rooms[id].room] : floorRooms(), b = bbox(rs.flatMap(wpts)), w = b.maxX - b.minX, d = b.maxY - b.minY;
  const asp = T3.camera.aspect || 1, fov = T3.camera.fov * Math.PI / 180, dg = Math.hypot(w, d), span = Math.max(dg * (id ? 1 : .92), dg * (id ? .86 : 1.08) / asp) + (id ? 60 : 120);
  const pitch = id ? .95 : 1.02, dist = span / 2 / Math.tan(fov / 2) * (id ? 1.0 : 1.0);
  return { target: { x: (b.minX + b.maxX) / 2, y: id ? 40 : 70, z: (b.minY + b.maxY) / 2 }, yaw: T3.cam?.yaw ?? -.42, pitch, dist };
}
function placeCam() {
  const c = T3.cam, cp = Math.cos(c.pitch);
  T3.camera.position.set(c.target.x + c.dist * cp * Math.sin(c.yaw), c.target.y + c.dist * Math.sin(c.pitch), c.target.z + c.dist * cp * Math.cos(c.yaw));
  T3.camera.lookAt(c.target.x, c.target.y, c.target.z);
}
const ease3 = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
/* Flug zwischen zwei Kamerastellungen; hop > 0 hebt die Kamera unterwegs an (Nachbarraum) */
function fly(to, ms, hop = 0, mid) {
  const from = JSON.parse(JSON.stringify(T3.cam)); let dy = to.yaw - from.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) ms = 1;
  V3.anim = { t0: performance.now(), ms, step: e => {
    const L = (a, b) => a + (b - a) * e, bump = Math.sin(Math.PI * e) * hop;
    T3.cam = { target: { x: L(from.target.x, to.target.x), y: L(from.target.y, to.target.y), z: L(from.target.z, to.target.z) }, yaw: from.yaw + dy * e, pitch: L(from.pitch, to.pitch) + bump * .25, dist: from.dist * (to.dist / from.dist) ** e * (1 + bump) };
  }, mid, midDone: false };
  req();
}
function focusRoom(id) {
  if (!T3) return; const was = V3.focus; if (was === id) return;
  V3.focus = id || null; hud3();
  const neighbor = was && id, to = camFor(V3.focus);
  if (neighbor) to.yaw = T3.cam.yaw;
  fly(to, neighbor ? 1100 : 850, neighbor ? .55 : 0, () => { applyLook(); labels3() });
  if (!id) labels3();
}

function req() { if (!V3.raf && T3) V3.raf = requestAnimationFrame(frame3) }
function frame3(now) {
  V3.raf = 0; if (!T3) return;
  const a = V3.anim;
  if (a) {
    const t = Math.min(1, (now - a.t0) / a.ms); a.step(ease3(t));
    if (!a.midDone && t >= .5) { a.midDone = true; a.mid?.() }
    if (t >= 1) V3.anim = null;
  }
  setPR(!V3.anim && !V3.moving); placeCam(); compassTurn(northDeg() + T3.cam.yaw * 180 / Math.PI); cutaway(); T3.renderer.render(T3.scene, T3.camera); pos3labels();
  if (V3.anim) req(); else if (!V3.moving && T3.pr < Math.min(devicePixelRatio || 1, V3.q === 'schoen' ? 2 : 1.75)) req();
}

/* ---------- Beschriftungen ---------- */
function labels3() {
  const box = $('#v3labels'); if (!box || !T3) return;
  const rs = V3.focus ? [] : floorRooms();
  box.innerHTML = rs.map(r => `<button class="l3" data-room3="${r.id}"><b>${esc(r.name)}</b><small>${(Math.abs(polyArea(r.pts)) / 1e4).toFixed(1).replace('.', ',')} m²</small></button>`).join('');
  T3.labels = rs.map(r => { const b = bbox(wpts(r)); return { el: box.querySelector(`[data-room3="${r.id}"]`), p: new THREE.Vector3((b.minX + b.maxX) / 2, roomH(r) + 10, (b.minY + b.maxY) / 2) } });
  pos3labels();
}
function pos3labels() {
  if (!T3) return; const h = $('#v3host'), W = h.clientWidth, H = h.clientHeight, v = new THREE.Vector3();
  for (const l of T3.labels) { v.copy(l.p).project(T3.camera); l.el.style.transform = `translate(${(v.x + 1) / 2 * W}px, ${(1 - v.y) / 2 * H}px) translate(-50%,-50%)`; l.el.style.opacity = V3.anim ? .4 : 1 }
}

/* ---------- Bedienung: drehen, zoomen, schieben, antippen ---------- */
function bind3(el) {
  const P = new Map(); let start = null, moved = 0;
  el.style.touchAction = 'none';
  el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); P.set(e.pointerId, { x: e.clientX, y: e.clientY }); start = { x: e.clientX, y: e.clientY, t: performance.now(), pan: e.button === 2 || e.shiftKey }; moved = 0; V3.anim = null });
  el.addEventListener('pointermove', e => {
    const p = P.get(e.pointerId); if (!p || !T3) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y; moved += Math.abs(dx) + Math.abs(dy);
    if (P.size === 2) {
      const [a, b] = [...P.values()], d0 = Math.hypot(a.x - b.x, a.y - b.y);
      p.x = e.clientX; p.y = e.clientY;
      const [a2, b2] = [...P.values()], d1 = Math.hypot(a2.x - b2.x, a2.y - b2.y);
      if (d0 > 0) zoom3(d0 / d1); pan3(dx / 2, dy / 2);
    } else {
      p.x = e.clientX; p.y = e.clientY;
      if (start?.pan) pan3(dx, dy);
      else { T3.cam.yaw -= dx * .006; T3.cam.pitch = clamp(T3.cam.pitch + dy * .005, .25, 1.45) }
    }
    moving3(); req();
  });
  const up = e => {
    const had = P.has(e.pointerId); P.delete(e.pointerId);
    if (had && P.size === 0 && start && moved < 8 && performance.now() - start.t < 400) tap3(e);
    if (P.size === 0) start = null;
  };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('contextmenu', e => e.preventDefault());
  el.addEventListener('wheel', e => { e.preventDefault(); if (!T3) return; V3.anim = null; zoom3(Math.exp(e.deltaY * .0012)); moving3(); req() }, { passive: false });
}
function zoom3(f) { T3.cam.dist = clamp(T3.cam.dist * f, 150, 9000) }
function pan3(dx, dy) {
  const c = T3.cam, s = c.dist * .0012, cy = Math.cos(c.yaw), sy = Math.sin(c.yaw);
  c.target.x += (-dx * cy - dy * sy) * s; c.target.z += (dx * sy - dy * cy) * s;
}
function tap3(e) {
  const el = T3.renderer.domElement, rc = el.getBoundingClientRect(), ray = new THREE.Raycaster();
  ray.setFromCamera({ x: (e.clientX - rc.left) / rc.width * 2 - 1, y: -(e.clientY - rc.top) / rc.height * 2 + 1 }, T3.camera);
  const hits = ray.intersectObjects(Object.values(T3.rooms).map(o => o.group), true).filter(h => h.object.visible && !h.object.userData.ceil && !h.object.userData.glass && h.object.material !== T3.shadowOnly);
  if (!hits.length) return;
  /* im Fokus zählen zuerst Treffer im eigenen Raum */
  const hit = (V3.focus && hits.find(h => h.object.userData.room === V3.focus)) || hits[0], info = hit.object.userData;
  if (!V3.focus || info.room !== V3.focus) { focusRoom(info.room); return }
  if (info.item) edit3(info.room, info.item);
}
