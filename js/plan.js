/* Raumplaner – Grundriss zeichnen und bedienen (Draufsicht) */
const $ = s => document.querySelector(s);
const svg = $('#svg'), world = $('#world'), stage = $('#stage');

function darker(hex, f) {
  const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(hex || ''); if (!m) return '#555';
  return '#' + [1, 2, 3].map(i => Math.round(parseInt(m[i], 16) * f).toString(16).padStart(2, '0')).join('');
}
const lum = hex => { const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(hex || ''); if (!m) return 1; const [r, g, b] = [1, 2, 3].map(i => parseInt(m[i], 16) / 255); return .2126 * r + .7152 * g + .0722 * b };
const textOn = c => lum(c) < .45 ? '#F4F3EF' : '#22272B';
const pts = L => L.map(p => p.x.toFixed(1) + ',' + p.y.toFixed(1)).join(' ');
const ln = (c, P, Q, extra = '') => `<line class="${c}" vector-effect="non-scaling-stroke" x1="${P.x}" y1="${P.y}" x2="${Q.x}" y2="${Q.y}" ${extra}/>`;

/* ---------- Ansicht ---------- */
/* Ansicht im Raum: gleich gedreht wie in der Übersicht, plus eigene Drehung (UI.vaOff, Grad) */
const vaR = () => UI.va || 0;
const rotV = (p, a) => a ? { x: p.x * Math.cos(a) - p.y * Math.sin(a), y: p.x * Math.sin(a) + p.y * Math.cos(a) } : p;
function fit() {
  UI.va = (room().pa || 0) + (UI.vaOff || 0) * Math.PI / 180;
  const r = room(), bb = bbox(r.pts.map(p => rotV(p, UI.va))), W = stage.clientWidth, H = stage.clientHeight, pad = Math.min(64, Math.min(W, H) * .12);
  const bw = Math.max(bb.maxX - bb.minX, 1), bh = Math.max(bb.maxY - bb.minY, 1), s = clamp(Math.min((W - 2 * pad) / bw, (H - 2 * pad) / bh), 0.05, 20);
  UI.v = { s, tx: (W - bw * s) / 2 - bb.minX * s, ty: (H - bh * s) / 2 - bb.minY * s };
  render();
}
function toW(cx, cy) { const b = svg.getBoundingClientRect(), v = UI.v; return rotV({ x: (cx - b.left - v.tx) / v.s, y: (cy - b.top - v.ty) / v.s }, -vaR()) }
function toS(p) { const v = UI.v, q = rotV(p, vaR()); return { x: q.x * v.s + v.tx, y: q.y * v.s + v.ty } }
function zoomAt(cx, cy, ns) { const b = svg.getBoundingClientRect(), v = UI.v; ns = clamp(ns, 0.05, 20); const w = rotV(toW(cx, cy), vaR()); v.s = ns; v.tx = cx - b.left - w.x * ns; v.ty = cy - b.top - w.y * ns; render() }

/* ---------- Abstände des ausgewählten Möbels ---------- */
function gaps(it) {
  const bb = bbox(corners(it)), segs = walls(room()).map(w => [w.a, w.b]), [e0, e1] = span(it);
  for (const o of items()) if (o.id !== it.id && vOverlap(e0, e1, ...span(o))) { const c = corners(o); for (let k = 0; k < 4; k++) segs.push([c[k], c[(k + 1) % 4]]) }
  const cx = (bb.minX + bb.maxX) / 2, cy = (bb.minY + bb.maxY) / 2, out = {};
  const rays = { gl: [{ x: bb.minX, y: cy }, { x: -1, y: 0 }], gr: [{ x: bb.maxX, y: cy }, { x: 1, y: 0 }], gt: [{ x: cx, y: bb.minY }, { x: 0, y: -1 }], gb: [{ x: cx, y: bb.maxY }, { x: 0, y: 1 }] };
  for (const k in rays) { const [o, d] = rays[k], t = rayHit(o, d, segs, -0.01); out[k] = { o, d, t: isFinite(t) ? Math.max(0, t) : null } }
  return out;
}
function dimsSvg(it, px) {
  let h = '';
  for (const { o, d, t } of Object.values(gaps(it))) {
    if (t === null || t < 0.5) continue;
    const e = { x: o.x + d.x * t, y: o.y + d.y * t }, q = px(5), nx = d.y * q, ny = -d.x * q, short = t * UI.v.s < 34;
    const m = { x: (o.x + e.x) / 2 + (short ? d.y * px(16) : 0), y: (o.y + e.y) / 2 + (short ? -d.x * px(16) : 0) }, lbl = fmt(t), bw = px(lbl.length * 8 + 10), bh = px(19);
    h += ln('dim', o, e) + ln('dim', { x: o.x - nx, y: o.y - ny }, { x: o.x + nx, y: o.y + ny }) + ln('dim', { x: e.x - nx, y: e.y - ny }, { x: e.x + nx, y: e.y + ny }) +
      `<rect class="dimbg" x="${m.x - bw / 2}" y="${m.y - bh / 2}" width="${bw}" height="${bh}" rx="${px(5)}"/><text class="dimt" font-size="${px(14)}" text-anchor="middle" dominant-baseline="central" x="${m.x}" y="${m.y}">${lbl}</text>`;
  }
  return h;
}

/* ---------- Möbel zeichnen ---------- */
function glyph(it, px, stroke) {
  const w = it.w, d = it.d, x0 = -w / 2, y0 = -d / 2, ins = Math.min(6, w * .06, d * .06);
  const r = (x, y, ww, hh, rx, extra = '') => `<rect x="${x}" y="${y}" width="${Math.max(0, ww)}" height="${Math.max(0, hh)}" rx="${rx}" fill="none" stroke="${stroke}" stroke-width="1" vector-effect="non-scaling-stroke" ${extra}/>`;
  switch (it.kind) {
    case 'Bett': { const n = w >= 120 ? 2 : 1, pw = (w - ins * (n + 1)) / n, ph = Math.min(45, d * .22); let s = ''; for (let k = 0; k < n; k++) s += r(x0 + ins + k * (pw + ins), y0 + ins, pw, ph, 6); return s + ln('', { x: x0, y: y0 + ph + ins * 2 + 6 }, { x: x0 + w, y: y0 + ph + ins * 2 + 6 }, `stroke="${stroke}" stroke-width="1"`) }
    case 'Sofa': case 'Sessel': { const b = Math.min(22, d * .25), a = Math.min(18, w * .12); return r(x0, y0, w, b, 4) + r(x0, y0 + b, a, d - b, 4) + r(x0 + w - a, y0 + b, a, d - b, 4) }
    case 'Stuhl': return r(x0 + ins, y0, w - 2 * ins, Math.min(10, d * .2), 3);
    case 'Heizkörper': { let s = ''; const n = Math.max(2, Math.floor(w / 8)); for (let k = 1; k < n; k++) s += ln('', { x: x0 + w * k / n, y: y0 + 1 }, { x: x0 + w * k / n, y: y0 + d - 1 }, `stroke="${stroke}" stroke-width="1"`); return s }
    case 'Bad': return it.name.match(/WC/) ? `<ellipse cx="0" cy="${y0 + d * .62}" rx="${w * .36}" ry="${d * .3}" fill="none" stroke="${stroke}" vector-effect="non-scaling-stroke"/>` + r(x0 + 2, y0 + 2, w - 4, d * .22, 4)
      : it.name.match(/Wanne|Dusche/) ? r(x0 + ins, y0 + ins, w - 2 * ins, d - 2 * ins, Math.min(w, d) * .2) : r(x0 + w * .3, y0 + ins, w * .4, d * .45, 8);
    case 'Tisch': case 'Schreibtisch': return '';
    default: return '';
  }
}
function itemSvg(it, s, px, o) {
  const { warn, dim, sel, showFront, noText } = o, hang = (it.elev || 0) >= 80 || it.kind === 'Hängeschrank', col = itemColor(it), stroke = darker(col, .62), w = it.w, d = it.d;
  const tr = ((it.rot % 360) + 360) % 360, flip = tr > 90 && tr <= 270 ? 180 : 0;
  const sw = w * s, fs = clamp(Math.min(sw / 7.5, d * s / 2.6), 0, 13), show = !noText && (!hang || sel) && sw > 36 && d * s > 18;
  const maxC = Math.max(3, Math.floor(sw / (fs * .56))); let nm = it.name; if (nm.length > maxC) nm = nm.slice(0, maxC - 1) + '…';
  let h = `<g class="it${hang ? ' hang' : ''}${warn ? ' bad' : ''}${dim ? ' dim' : ''}" data-kind="item" data-id="${it.id}" transform="translate(${it.x} ${it.y}) rotate(${it.rot})">` +
    `<rect class="body" x="${-w / 2}" y="${-d / 2}" width="${w}" height="${d}" rx="${px(3)}" fill="${esc(col)}" stroke="${stroke}" vector-effect="non-scaling-stroke"/>` +
    (it.finish === 'eiche' || it.finish === 'nussbaum' ? `<rect x="${-w / 2}" y="${-d / 2}" width="${w}" height="${d}" rx="${px(3)}" fill="url(#grain)" pointer-events="none"/>` : '') + glyph(it, px, stroke);
  const f = it.front || {};
  if (f.kind && f.kind !== 'none') h += `<line class="fe" stroke="${stroke}" vector-effect="non-scaling-stroke" x1="${-w / 2 + px(3)}" y1="${d / 2 - px(1.5)}" x2="${w / 2 - px(3)}" y2="${d / 2 - px(1.5)}"/>`;
  if (show) {
    const two = d * s > 42;
    h += `<g transform="rotate(${flip})" style="fill:${textOn(col)}"><text text-anchor="middle" font-size="${px(fs)}" font-weight="650" y="${two ? -px(fs * .2) : px(fs * .35)}">${esc(nm)}</text>` +
      (two ? `<text text-anchor="middle" font-size="${px(fs * .82)}" y="${px(fs * 1.05)}" opacity=".7">${fmt(w)} × ${fmt(d)}${hang ? ' · ab ' + fmt(it.elev) : ''}</text>` : '') + '</g>';
  }
  if (it.locked && sw > 24 && d * s > 20) h += `<g transform="translate(${-w / 2 + px(10)} ${-d / 2 + px(11)}) scale(${1 / s})" opacity=".7" pointer-events="none"><rect x="-5" y="-1" width="10" height="8" rx="1.5" fill="#2A2420"/><path d="M-3 -1v-2.5a3 3 0 0 1 6 0V-1" fill="none" stroke="#2A2420" stroke-width="1.6"/></g>`;
  h += '</g>';
  if (showFront) {
    const fg = frontGeom(it), c = darker(col, .5);
    for (const a of fg.arcs) h += ln('fz', a.H, a.L, `stroke="${c}"`) + `<polyline class="fz" stroke="${c}" vector-effect="non-scaling-stroke" points="${pts(a.arc)}"/>`;
    if (fg.drawer) h += `<polygon class="fz" stroke="${c}" vector-effect="non-scaling-stroke" points="${pts(fg.drawer)}"/>`;
  }
  for (const sp of frontGeom(it).splits) h += ln('fe', sp[0], sp[1], `stroke="${stroke}" style="stroke-width:1.2"`);
  if (warn && sw > 18) { const c = toWorld(it, w / 2, -d / 2); h += `<g transform="translate(${c.x} ${c.y}) scale(${1 / s})" pointer-events="none"><circle r="9" fill="var(--warn)" stroke="var(--surface)" stroke-width="2"/><text y="4" text-anchor="middle" font-size="12" font-weight="800" fill="#fff" font-family="var(--f)">!</text></g>` }
  return h;
}

/* Türen und Fenster eines Raums: h = in der Wand, top = Bögen und Beschriftungen über den Möbeln */
function openingsSvg(r, s, px, selId) {
  let h = '', top = '';
  for (const o of r.openings) {
    const g = opGeom(r, o); if (!g) continue;
    const no = { x: -g.n.x, y: -g.n.y }, t = px(12), off = (p, dd) => ({ x: p.x + no.x * dd, y: p.y + no.y * dd });
    h += `<polygon class="gap" points="${pts([g.A, g.B, off(g.B, t), off(g.A, t)])}"/>`;
    if (g.f > 0) h += `<polygon class="frame" points="${pts([g.A, g.A2, off(g.A2, t), off(g.A, t)])}"/><polygon class="frame" points="${pts([g.B2, g.B, off(g.B, t), off(g.B2, t)])}"/>`;
    if (o.type === 'window') {
      const q = px(11);
      for (const k of [0, .5, 1]) h += ln('win', off(g.A2, q * k), off(g.B2, q * k));
      h += ln('win', g.A2, off(g.A2, q)) + ln('win', g.B2, off(g.B2, q));
      g.sash.forEach((z, k) => {
        if (k) h += ln('win', z.P, off(z.P, q));
        if (z.sector) top += ln('dl', z.H, z.L) + `<polyline class="da" vector-effect="non-scaling-stroke" points="${pts(z.arc)}"/>`;
        else if (z.kind === 'schiebe') {
          const m = px(7), S = { x: z.P.x + g.u.x * z.w * .2 + g.n.x * m, y: z.P.y + g.u.y * z.w * .2 + g.n.y * m }, E = { x: z.Q.x - g.u.x * z.w * .2 + g.n.x * m, y: z.Q.y - g.u.y * z.w * .2 + g.n.y * m }, c = px(5);
          top += ln('dl', S, E) + ln('dl', E, { x: E.x - g.u.x * c + g.n.x * c, y: E.y - g.u.y * c + g.n.y * c }) + ln('dl', E, { x: E.x - g.u.x * c - g.n.x * c, y: E.y - g.u.y * c - g.n.y * c });
        }
      });
      if (o.w * s > 46) {
        const m = { x: (g.A.x + g.B.x) / 2 + g.n.x * px(13), y: (g.A.y + g.B.y) / 2 + g.n.y * px(13) }; let a = Math.atan2(g.u.y, g.u.x) * 180 / Math.PI; if (a > 90) a -= 180; if (a < -90) a += 180;
        top += `<text class="wl" font-size="${px(11.5)}" text-anchor="middle" dominant-baseline="middle" transform="translate(${m.x} ${m.y}) rotate(${a})">${isFloor(o) ? 'bodentief' : 'BRH ' + fmt(sillOf(o))}</text>`;
      }
    } else top += ln('dl', g.H, g.L) + `<polyline class="da" vector-effect="non-scaling-stroke" points="${pts(g.arc)}"/>`;
    if (selId === o.id) top += ln('opsel', g.A, g.B);
  }
  return { h, top };
}

/* ---------- Ganze Szene als SVG-Text (auch für Bild-Export) ---------- */
function scene(v, VW, VH, opt = {}) {
  const r = room(), s = v.s, px = n => n / s, exp = !!opt.exp, tab = exp ? 'einrichten' : UI.tab, W = walls(r);
  let h = '', top = '';
  if (!exp) {
    const cs = [[0, 0], [VW, 0], [0, VH], [VW, VH]].map(([X, Y]) => rotV({ x: (X - v.tx) / s, y: (Y - v.ty) / s }, -vaR())), gb = bbox(cs);
    const x0 = gb.minX, y0 = gb.minY, x1 = gb.maxX, y1 = gb.maxY, step = s * 10 >= 8 ? 10 : (s * 50 >= 8 ? 50 : 100);
    for (let x = Math.floor(x0 / step) * step; x <= x1; x += step) h += `<line class="gl${x % 100 === 0 ? ' m' : ''}" vector-effect="non-scaling-stroke" x1="${x}" y1="${y0}" x2="${x}" y2="${y1}"/>`;
    for (let y = Math.floor(y0 / step) * step; y <= y1; y += step) h += `<line class="gl${y % 100 === 0 ? ' m' : ''}" vector-effect="non-scaling-stroke" x1="${x0}" y1="${y}" x2="${x1}" y2="${y}"/>`;
  }
  const P = pts(r.pts);
  h += `<polygon class="wall" vector-effect="non-scaling-stroke" points="${P}"/><polygon class="floor" points="${P}"/>`;
  { const os = openingsSvg(r, s, px, !exp && tab === 'raum' && UI.sel?.kind === 'op' ? UI.sel.id : null); h += os.h; top += os.top }
  /* Möbel: erst stehende, dann hängende */
  const its = [...items()].sort((a, b) => (a.elev || 0) - (b.elev || 0)), cf = exp ? new Map() : UI.cf;
  const fr = S.settings.fronts;
  for (const it of its) {
    const sel = !exp && UI.sel?.kind === 'item' && UI.sel.id === it.id;
    h += itemSvg(it, s, px, { warn: cf.has(it.id), dim: !exp && tab === 'raum', sel, showFront: !exp && tab !== 'raum' && (fr === 'immer' || sel) || exp && fr === 'immer' });
  }
  h += top;
  /* Auswahl */
  const si = !exp && tab !== 'raum' && UI.sel?.kind === 'item' && items().find(i => i.id === UI.sel.id);
  if (si) {
    h += `<polygon class="sel" vector-effect="non-scaling-stroke" points="${pts(corners(si, -px(4)))}"/>`;
    if (!si.locked) {
      const hd = toWorld(si, si.w / 2 + px(26), -si.d / 2 - px(26)), c = toWorld(si, si.w / 2, -si.d / 2);
      h += ln('sel', c, hd) + `<circle class="hdl" data-kind="rot" vector-effect="non-scaling-stroke" cx="${hd.x}" cy="${hd.y}" r="${px(14)}"/>` +
        `<path d="M${hd.x - px(5)} ${hd.y + px(1)}a${px(5)} ${px(5)} 0 1 1 ${px(5)} ${px(5)}" fill="none" stroke="var(--accent)" stroke-width="1.8" vector-effect="non-scaling-stroke" pointer-events="none"/>`;
      if (S.settings.resize) for (const [ax, sg, lx, ly] of [['w', 1, si.w / 2, 0], ['w', -1, -si.w / 2, 0], ['d', 1, 0, si.d / 2], ['d', -1, 0, -si.d / 2]]) {
        const p = toWorld(si, lx, ly), long = ax === 'w';
        h += `<rect fill="var(--accent)" stroke="var(--surface)" stroke-width="2" pointer-events="none" x="${p.x - px(long ? 4 : 10)}" y="${p.y - px(long ? 10 : 4)}" width="${px(long ? 8 : 20)}" height="${px(long ? 20 : 8)}" rx="${px(3)}" vector-effect="non-scaling-stroke" transform="rotate(${si.rot} ${p.x} ${p.y})"/>` +
          `<circle fill="transparent" data-kind="rsz" data-ax="${ax}" data-sg="${sg}" cx="${p.x}" cy="${p.y}" r="${px(22)}"/>`;
      }
    }
    h += dimsSvg(si, px);
  }
  /* Wandmaße */
  W.forEach(w => {
    const n = inNormal(r, w), m = { x: (w.a.x + w.b.x) / 2 - n.x * px(22), y: (w.a.y + w.b.y) / 2 - n.y * px(22) }; let a = Math.atan2(w.uy, w.ux) * 180 / Math.PI; if (a > 90) a -= 180; if (a < -90) a += 180;
    const on = !exp && ((UI.sel?.kind === 'wall' && UI.sel.i === w.i && tab === 'raum') || (tab === 'ansicht' && UI.wv === w.i));
    if (w.len * s > 38) h += `<text class="wl${on ? ' on' : ''}" font-size="${px(on ? 14 : 12.5)}" text-anchor="middle" dominant-baseline="middle" transform="translate(${m.x} ${m.y}) rotate(${a})">${fmt(w.len)}</text>`;
  });
  if (!exp) {
    if (tab === 'ansicht' && W[UI.wv]) {
      const w = W[UI.wv], n = inNormal(r, w), mid = { x: (w.a.x + w.b.x) / 2, y: (w.a.y + w.b.y) / 2 }, e0 = { x: mid.x + n.x * px(70), y: mid.y + n.y * px(70) }, e1 = { x: mid.x + n.x * px(20), y: mid.y + n.y * px(20) };
      h += ln('wsel', w.a, w.b) + `<g pointer-events="none"><line x1="${e0.x}" y1="${e0.y}" x2="${e1.x}" y2="${e1.y}" stroke="var(--accent)" stroke-width="2" vector-effect="non-scaling-stroke"/><circle cx="${e0.x}" cy="${e0.y}" r="${px(9)}" fill="var(--accent)"/><circle cx="${e0.x}" cy="${e0.y}" r="${px(3.5)}" fill="var(--surface)"/></g>`;
    }
    if (tab === 'raum' || tab === 'ansicht' || UI.tool?.place) {
      if (tab === 'raum' && UI.sel?.kind === 'wall' && W[UI.sel.i]) h += ln('wsel', W[UI.sel.i].a, W[UI.sel.i].b);
      h += `<g class="${UI.tool?.place ? 'place' : ''}">` + W.map(w => `<line class="hit" data-kind="wall" data-i="${w.i}" vector-effect="non-scaling-stroke" x1="${w.a.x}" y1="${w.a.y}" x2="${w.b.x}" y2="${w.b.y}"/>`).join('') + '</g>';
    }
    if (tab === 'raum' && !UI.tool) {
      for (const o of r.openings) { const g = opGeom(r, o); if (g) h += `<line class="hit" data-kind="op" data-id="${o.id}" vector-effect="non-scaling-stroke" x1="${g.A.x}" y1="${g.A.y}" x2="${g.B.x}" y2="${g.B.y}"/>` }
      r.pts.forEach((p, i) => h += `<circle class="vtx${UI.sel?.kind === 'vtx' && UI.sel.i === i ? ' on' : ''}" data-kind="vtx" data-i="${i}" vector-effect="non-scaling-stroke" cx="${p.x}" cy="${p.y}" r="${px(11)}"/>`);
    }
    const M = UI.meas;
    if (M) {
      const L = dist(M.a, M.b);
      if (L > 0.5) {
        const m = { x: (M.a.x + M.b.x) / 2, y: (M.a.y + M.b.y) / 2 }, lbl = fmt(L) + ' cm', bw = px(lbl.length * 8.5 + 14), bh = px(24);
        h += ln('meas', M.a, M.b) + `<circle class="mend" vector-effect="non-scaling-stroke" cx="${M.a.x}" cy="${M.a.y}" r="${px(6)}"/><circle class="mend" vector-effect="non-scaling-stroke" cx="${M.b.x}" cy="${M.b.y}" r="${px(6)}"/>` +
          `<rect x="${m.x - bw / 2}" y="${m.y - bh / 2 - px(20)}" width="${bw}" height="${bh}" rx="${px(12)}" fill="var(--accent)"/><text class="dimt" style="fill:var(--accent-ink)" font-size="${px(15)}" text-anchor="middle" dominant-baseline="central" x="${m.x}" y="${m.y - px(20)}">${lbl}</text>`;
      }
    }
  }
  return h;
}
function render() {
  if (UI.screen !== 'editor') return;
  const v = UI.v;
  UI.cf = checkRoom(room(), items());
  world.innerHTML = scene(v, stage.clientWidth, stage.clientHeight);
  world.setAttribute('transform', `translate(${v.tx} ${v.ty}) scale(${v.s}) rotate(${vaR() * 180 / Math.PI})`);
  if (vaR()) uprightTexts();
  const en = $('#eneedle'); if (en) en.setAttribute('transform', `rotate(${(+floors().find(f => f.id === room().floor)?.north || 0) + (UI.vaOff || 0)})`);
  stage.classList.toggle('placing', !!UI.tool);
  placeCtx(); updBar();
}
/* Schwebende Werkzeuge über dem ausgewählten Möbel */
/* Beschriftungen nie auf dem Kopf: was durch die Drehung kopfüber steht, wird um 180° gewendet */
function uprightTexts() {
  for (const t of world.querySelectorAll('text')) {
    const m = t.getCTM(); if (!m) continue; const a = Math.atan2(m.b, m.a) * 180 / Math.PI;
    if (a > 91 || a < -89) t.setAttribute('transform', `${t.getAttribute('transform') || ''} rotate(180 ${t.getAttribute('x') || 0} ${t.getAttribute('y') || 0})`);
  }
}
function placeCtx() {
  const c = $('#ctx'), it = UI.tab !== 'raum' && UI.sel?.kind === 'item' && items().find(i => i.id === UI.sel.id);
  if (!it || UI.drag?.moved) { c.hidden = true; return }
  const b = bbox(corners(it).map(toS)); let x = (b.minX + b.maxX) / 2, y = b.minY - 44;
  const W = stage.clientWidth;
  if (y < 64) y = Math.min(b.maxY + 34 + 52, stage.clientHeight - 8);
  c.hidden = false; c.style.left = clamp(x, 110, W - 110) + 'px'; c.style.top = y + 'px';
  c.querySelector('[data-c=lock]').setAttribute('aria-pressed', !!it.locked);
  c.querySelector('[data-c=rot]').disabled = !!it.locked;
}

/* ---------- Einrasten ---------- */
function snapItem(it) {
  if (!S.settings.snap) return;
  const g = S.settings.grid, bb = bbox(corners(it)), hw = (bb.maxX - bb.minX) / 2, hh = (bb.maxY - bb.minY) / 2;
  if (g > 0) { it.x = round(it.x - hw, g) + hw; it.y = round(it.y - hh, g) + hh }
  const thr = Math.min(9 / UI.v.s, 5); let bx = null, by = null;
  const minX = it.x - hw, maxX = it.x + hw, minY = it.y - hh, maxY = it.y + hh, edges = [];
  for (const w of walls(room())) edges.push([w.a, w.b]);
  for (const o of items()) if (o.id !== it.id) { const c = corners(o); for (let k = 0; k < 4; k++) edges.push([c[k], c[(k + 1) % 4]]) }
  for (const [a, b] of edges) {
    if (Math.abs(a.y - b.y) < 0.01) { const x0 = Math.min(a.x, b.x), x1 = Math.max(a.x, b.x); if (Math.min(x1, maxX) - Math.max(x0, minX) > 0) for (const e of [minY, maxY]) { const d = a.y - e; if (Math.abs(d) < thr && (by === null || Math.abs(d) < Math.abs(by))) by = d } }
    else if (Math.abs(a.x - b.x) < 0.01) { const y0 = Math.min(a.y, b.y), y1 = Math.max(a.y, b.y); if (Math.min(y1, maxY) - Math.max(y0, minY) > 0) for (const e of [minX, maxX]) { const d = a.x - e; if (Math.abs(d) < thr && (bx === null || Math.abs(d) < Math.abs(bx))) bx = d } }
  }
  if (bx !== null) it.x += bx; if (by !== null) it.y += by;
}
function snapPt(p, i) {
  const r = room(), n = r.pts.length, g = S.settings.grid;
  if (S.settings.snap && g) { p.x = round(p.x, g); p.y = round(p.y, g) }
  const thr = 14 / UI.v.s;
  for (const j of [(i - 1 + n) % n, (i + 1) % n]) { const q = r.pts[j]; if (Math.abs(p.x - q.x) < thr) p.x = q.x; if (Math.abs(p.y - q.y) < thr) p.y = q.y }
}
function measSnap(p, a) {
  const r = room(), thr = 12 / UI.v.s; let best = null, bd = thr;
  const cand = [...r.pts]; for (const it of items()) cand.push(...corners(it));
  for (const o of r.openings) { const g = opGeom(r, o); if (g) cand.push(g.A, g.B) }
  for (const c of cand) { const d = dist(c, p); if (d < bd) { bd = d; best = c } }
  if (best) return { x: best.x, y: best.y };
  const q = { x: Math.round(p.x), y: Math.round(p.y) };
  if (a) { if (Math.abs(q.x - a.x) < thr) q.x = a.x; if (Math.abs(q.y - a.y) < thr) q.y = a.y }
  return q;
}

/* ---------- Möbel abstellen: an die Wand legen, freien Platz suchen ---------- */
function nearestWall(p) {
  const r = room(); let best = null;
  for (const w of walls(r)) {
    const t = clamp((p.x - w.a.x) * w.ux + (p.y - w.a.y) * w.uy, 0, w.len), q = { x: w.a.x + w.ux * t, y: w.a.y + w.uy * t }, d = dist(p, q);
    if (!best || d < best.d) best = { w, t, q, d };
  }
  return best;
}
function placePreset(p, at) {
  const r = room(), bb = bbox(r.pts);
  let it = itemFrom(p, 0, 0, 0);
  if (at) {
    const nw = nearestWall(at);
    if (nw && nw.d < it.d / 2 + 45 && nw.w.len >= it.w) {
      const n = inNormal(r, nw.w), t = clamp(nw.t, it.w / 2, nw.w.len - it.w / 2);
      it.rot = ((Math.round(Math.atan2(-n.x, n.y) * 180 / Math.PI) % 360) + 360) % 360;
      it.x = nw.w.a.x + nw.w.ux * t + n.x * it.d / 2; it.y = nw.w.a.y + nw.w.uy * t + n.y * it.d / 2;
    } else { it.x = at.x; it.y = at.y }
  } else {
    const c = toW(stage.getBoundingClientRect().left + stage.clientWidth / 2, stage.getBoundingClientRect().top + stage.clientHeight / 2);
    const start = inside(c, r.pts) ? c : { x: (bb.minX + bb.maxX) / 2, y: (bb.minY + bb.maxY) / 2 };
    const free = q => { const t = { ...it, x: q.x, y: q.y }, P = corners(t); return polyIn(corners(t, 0.5), r) && !items().some(o => sat(P, corners(o)) && vOverlap(...span(t), ...span(o))) };
    let spot = null;
    for (let rad = 0; rad < 600 && !spot; rad += 10) for (let a = 0; a < 360 && !spot; a += rad ? Math.max(8, 600 / rad) : 360) {
      const q = { x: start.x + Math.cos(a * Math.PI / 180) * rad, y: start.y + Math.sin(a * Math.PI / 180) * rad }; if (free(q)) spot = q;
    }
    Object.assign(it, spot || start);
  }
  snapItem(it); items().push(it); UI.sel = { kind: 'item', id: it.id }; commit(); renderSheet(); render();
  return it;
}

/* ---------- Bedienung mit Finger, Stift und Maus ---------- */
const ptrs = new Map(); let pinch = null;
function pinchStart() { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, s0: UI.v.s, w: toW((a.x + b.x) / 2, (a.y + b.y) / 2) } }
svg.addEventListener('pointerdown', e => {
  svg.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (ptrs.size === 2) { if (UI.drag?.moved && UI.drag.type !== 'pan') commit(); UI.drag = null; pinchStart(); return }
  if (ptrs.size > 2) return;
  const t = e.target.closest('[data-kind]'), w = toW(e.clientX, e.clientY), r = room(), k = t?.dataset.kind;
  const base = { sx: e.clientX, sy: e.clientY, moved: false };
  UI.drag = { ...base, type: 'pan', tx0: UI.v.tx, ty0: UI.v.ty };
  if (UI.tool?.place) { if (k === 'wall') { UI.drag = null; placeOpening(+t.dataset.i, w) } return }
  if (UI.tool === 'meas') { const p = measSnap(w); UI.drag = { ...base, type: 'meas', a: p }; UI.meas = { a: p, b: p }; return }
  if (!t) return;
  if (k === 'item' && UI.tab !== 'raum') {
    const it = items().find(i => i.id === t.dataset.id); if (!it) return;
    if (UI.sel?.id !== it.id) select({ kind: 'item', id: it.id });
    if (!it.locked) UI.drag = { ...base, type: 'item', it, ox: w.x - it.x, oy: w.y - it.y };
  } else if (k === 'rsz') { const it = selItem(); if (it) UI.drag = { ...base, type: 'rsz', it, ax: t.dataset.ax, sg: +t.dataset.sg, c0: { x: it.x, y: it.y }, w0: it.w, d0: it.d } }
  else if (k === 'rot') { const it = selItem(); if (it) UI.drag = { ...base, type: 'rot', it, r0: it.rot, a0: Math.atan2(w.y - it.y, w.x - it.x) * 180 / Math.PI } }
  else if (k === 'vtx') { const i = +t.dataset.i; select({ kind: 'vtx', i }); UI.drag = { ...base, type: 'vtx', i } }
  else if (k === 'wall') {
    const i = +t.dataset.i;
    if (UI.tab === 'ansicht') { UI.wv = i; UI.sel = null; renderSheet(); render(); return }
    const W = walls(r)[i]; select({ kind: 'wall', i }); const j = (i + 1) % r.pts.length;
    UI.drag = { ...base, type: 'wall', i, j, a0: { ...r.pts[i] }, b0: { ...r.pts[j] }, n: { x: -W.uy, y: W.ux }, w0: w };
  } else if (k === 'op') {
    const o = r.openings.find(x => x.id === t.dataset.id); if (!o) return; select({ kind: 'op', id: o.id }); const W = walls(r)[o.wall];
    UI.drag = { ...base, type: 'op', o, grab: (w.x - W.a.x) * W.ux + (w.y - W.a.y) * W.uy - o.off };
  }
});
svg.addEventListener('pointermove', e => {
  if (!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && ptrs.size >= 2) {
    const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y), m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, bx = svg.getBoundingClientRect(), v = UI.v;
    v.s = clamp(pinch.s0 * d / pinch.d, 0.05, 20); const pw = rotV(pinch.w, vaR()); v.tx = m.x - bx.left - pw.x * v.s; v.ty = m.y - bx.top - pw.y * v.s; render(); return;
  }
  const D = UI.drag; if (!D) return;
  if (!D.moved && Math.hypot(e.clientX - D.sx, e.clientY - D.sy) < 6) return; D.moved = true;
  const w = toW(e.clientX, e.clientY), r = room(), g = S.settings.grid;
  switch (D.type) {
    case 'pan': UI.v.tx = D.tx0 + e.clientX - D.sx; UI.v.ty = D.ty0 + e.clientY - D.sy; break;
    case 'meas': UI.meas = { a: D.a, b: measSnap(w, D.a) }; break;
    case 'item': D.it.x = w.x - D.ox; D.it.y = w.y - D.oy; snapItem(D.it); break;
    case 'rot': { const it = D.it; let a = D.r0 + Math.atan2(w.y - it.y, w.x - it.x) * 180 / Math.PI - D.a0; a = S.settings.snap ? round(a, 15) : Math.round(a); it.rot = ((a % 360) + 360) % 360; break }
    case 'rsz': {
      const it = D.it, t = it.rot * Math.PI / 180, c = Math.cos(t), sn = Math.sin(t), dx = w.x - D.c0.x, dy = w.y - D.c0.y, lx = dx * c + dy * sn, ly = -dx * sn + dy * c, s0 = D.ax === 'w' ? D.w0 : D.d0;
      let size = D.sg * (D.ax === 'w' ? lx : ly) + s0 / 2; if (S.settings.snap && g) size = round(size, g); size = Math.max(5, Math.round(size));
      const off = D.sg * (size - s0) / 2, ox = D.ax === 'w' ? off : 0, oy = D.ax === 'w' ? 0 : off; it[D.ax] = size; it.x = D.c0.x + ox * c - oy * sn; it.y = D.c0.y + ox * sn + oy * c; break;
    }
    case 'vtx': { const p = { x: w.x, y: w.y }; snapPt(p, D.i); Object.assign(r.pts[D.i], p); clampOpenings(r); break }
    case 'wall': {
      let t = (w.x - D.w0.x) * D.n.x + (w.y - D.w0.y) * D.n.y; if (S.settings.snap && g) t = round(t, g);
      r.pts[D.i] = { x: D.a0.x + D.n.x * t, y: D.a0.y + D.n.y * t }; r.pts[D.j] = { x: D.b0.x + D.n.x * t, y: D.b0.y + D.n.y * t }; clampOpenings(r); break;
    }
    case 'op': { const W = walls(r)[D.o.wall]; if (!W) break; let off = (w.x - W.a.x) * W.ux + (w.y - W.a.y) * W.uy - D.grab; if (S.settings.snap && g) off = round(off, g); D.o.off = clamp(off, 0, W.len - D.o.w); break }
  }
  render();
});
function ptrEnd(e) {
  if (!ptrs.has(e.pointerId)) return; ptrs.delete(e.pointerId);
  if (pinch) { if (ptrs.size < 2) pinch = null; UI.drag = null; return }
  const D = UI.drag; UI.drag = null; if (!D) return;
  if (D.type === 'meas') { if (!D.moved) UI.meas = null; render(); return }
  if (D.type === 'pan' && !D.moved && UI.sel) select(null);
  else if (D.moved && D.type !== 'pan') { commit(); renderSheet(); render() }
  else render();
}
svg.addEventListener('pointerup', ptrEnd); svg.addEventListener('pointercancel', ptrEnd);
svg.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.clientX, e.clientY, UI.v.s * Math.exp(-e.deltaY * 0.0015)) }, { passive: false });

/* Öffnung dort einsetzen, wo auf die Wand getippt wurde */
function placeOpening(i, w) {
  const r = room(), W = walls(r)[i], kind = UI.tool.place; if (!W) return;
  const t = clamp((w.x - W.a.x) * W.ux + (w.y - W.a.y) * W.uy, 0, W.len);
  UI.tool = null;
  if (kind === 'niche') { nicheDialog(i, t); render(); return }
  const wd = Math.min(kind === 'door' ? 95 : kind === 'fwin' ? 100 : 120, W.len);
  const o = kind === 'door' ? door(i, 0) : win(i, 0, wd, kind === 'fwin' ? { sill: 0, h: 215 } : {});
  o.w = wd; o.off = clamp(t - wd / 2, 0, W.len - wd);
  r.openings.push(o); UI.newOps = [...(UI.newOps || []), o.id]; UI.sel = { kind: 'op', id: o.id }; commit(); toast(`${opName(o)} eingesetzt. Ziehen verschiebt sie entlang der Wand.`); renderSheet(); render();
}
