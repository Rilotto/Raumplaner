/* Raumplaner – Wandansicht: eine Wand von innen gesehen, mit Möbeln, Fenstern und Türen in echter Höhe */

function elevModel(r, wi) {
  const W = walls(r)[wi]; if (!W) return null;
  const n = inNormal(r, W), right = { x: n.y, y: -n.x }, dot = (p, v) => p.x * v.x + p.y * v.y;
  const ta = dot(W.a, right), tb = dot(W.b, right), t0 = Math.min(ta, tb), L = Math.abs(tb - ta);
  const T = p => dot(p, right) - t0, D = p => (p.x - W.a.x) * n.x + (p.y - W.a.y) * n.y;
  const its = [];
  for (const it of items()) {
    const c = corners(it), ts = c.map(T), ds = c.map(D), depth = Math.min(...ds), x0 = Math.min(...ts), x1 = Math.max(...ts);
    if (depth > 90 || depth < -2 || x1 < 1 || x0 > L - 1) continue;
    const fw = (() => { const a = toWorld(it, 0, 0), b = toWorld(it, 0, 1); return { x: b.x - a.x, y: b.y - a.y } })();
    const lx = (() => { const a = toWorld(it, 0, 0), b = toWorld(it, 1, 0); return dot({ x: b.x - a.x, y: b.y - a.y }, right) })();
    its.push({ it, x0: clamp(x0, 0, L), x1: clamp(x1, 0, L), depth, facing: dot(fw, n) > 0.7, mirror: lx < 0 });
  }
  its.sort((a, b) => b.depth - a.depth);
  const ops = r.openings.filter(o => o.wall === wi).map(o => { const g = opGeom(r, o); return { o, g, x0: Math.min(T(g.A), T(g.B)), x1: Math.max(T(g.A), T(g.B)), f: g.f, flip: T(g.A) > T(g.B) } });
  return { W, n, right, L, H: roomH(r), its, ops, T };
}

function elevSvg(wi, pxW, pxH = 400) {
  const r = room(), M = elevModel(r, wi); if (!M) return '';
  const pad = 46, k = Math.max(0.3, Math.min((pxW - 2 * pad) / M.L, (pxH - 60) / M.H, 2.2)), H = M.H, VW = M.L + 2 * pad / k, VH = H + 70 / k, ox = pad / k, oy = 26 / k;
  const X = t => ox + t, Y = y => oy + H - y, px = n => n / k, F = n => `font-size="${px(n)}"`;
  let s = `<svg id="elev" viewBox="0 0 ${VW.toFixed(1)} ${VH.toFixed(1)}" role="img" aria-label="Wandansicht">`;
  /* Raster alle 50 cm, Boden, Decke */
  for (let y = 50; y < H; y += 50) s += `<line x1="${X(0)}" x2="${X(M.L)}" y1="${Y(y)}" y2="${Y(y)}" stroke="var(--grid)" stroke-width="${px(1)}"/>`;
  s += `<rect x="${X(0)}" y="${Y(H)}" width="${M.L}" height="${H}" fill="${esc(wallColor(r, wi))}"/>`;
  for (let y = 50; y < H; y += 50) s += `<line x1="${X(0)}" x2="${X(M.L)}" y1="${Y(y)}" y2="${Y(y)}" stroke="var(--grid)" stroke-width="${px(1)}"/><text x="${X(0) - px(6)}" y="${Y(y)}" ${F(11)} text-anchor="end" dominant-baseline="middle" fill="var(--muted)">${y}</text>`;
  s += `<line x1="${X(0)}" x2="${X(M.L)}" y1="${Y(0)}" y2="${Y(0)}" stroke="var(--wall)" stroke-width="${px(3)}"/>`;
  s += `<line x1="${X(0)}" x2="${X(M.L)}" y1="${Y(H)}" y2="${Y(H)}" stroke="var(--wall)" stroke-width="${px(1.5)}" stroke-dasharray="${px(6)} ${px(4)}"/>`;
  s += `<line x1="${X(0)}" x2="${X(0)}" y1="${Y(0)}" y2="${Y(H)}" stroke="var(--wall)" stroke-width="${px(3)}"/><line x1="${X(M.L)}" x2="${X(M.L)}" y1="${Y(0)}" y2="${Y(H)}" stroke="var(--wall)" stroke-width="${px(3)}"/>`;
  /* Fenster und Türen */
  for (const p of M.ops) {
    const o = p.o, s0 = sillOf(o), hh = heightOf(o), f = p.f, x0 = p.x0, w = p.x1 - p.x0;
    const ix = x0 + f, iw = w - 2 * f, iy0 = s0, iy1 = s0 + hh - f;
    s += `<rect x="${X(x0)}" y="${Y(s0 + hh)}" width="${w}" height="${hh}" fill="var(--surface2)" stroke="var(--wall)" stroke-width="${px(1.2)}"/>`;
    if (f > 0) s += `<rect x="${X(ix)}" y="${Y(iy1)}" width="${iw}" height="${iy1 - iy0}" fill="none" stroke="var(--wall)" stroke-width="${px(1)}"/>`;
    if (o.type === 'door') {
      const hingeLeft = (o.hinge === 'r') === p.flip, hx = hingeLeft ? X(ix + iw - 8) : X(ix + 8);
      s += `<line x1="${hx}" x2="${hx}" y1="${Y(108)}" y2="${Y(96)}" stroke="var(--wall)" stroke-width="${px(3)}" stroke-linecap="round"/>`;
    } else {
      const S = sashes(o), sw = iw / S.length;
      s += `<rect x="${X(ix)}" y="${Y(iy1)}" width="${iw}" height="${iy1 - iy0}" fill="var(--accent-soft)" opacity=".55"/>`;
      S.forEach((z0, kk) => {
        const k2 = p.flip ? S.length - 1 - kk : kk, z = S[k2], a = ix + sw * kk, b = a + sw, kind = z.kind || 'fix';
        if (kk) s += `<line x1="${X(a)}" x2="${X(a)}" y1="${Y(iy0)}" y2="${Y(iy1)}" stroke="var(--wall)" stroke-width="${px(1)}"/>`;
        const hl = ((z.hinge || 'l') === 'l') !== p.flip, st = `stroke="var(--muted)" stroke-width="${px(1)}" stroke-dasharray="${px(5)} ${px(3)}" fill="none"`;
        if (OPENABLE.includes(kind)) { const hxp = hl ? a : b, ox2 = hl ? b : a; s += `<polyline points="${X(ox2)},${Y(iy1)} ${X(hxp)},${Y((iy0 + iy1) / 2)} ${X(ox2)},${Y(iy0)}" ${st}/>` }
        if (kind === 'drehkipp') s += `<polyline points="${X(a)},${Y(iy1)} ${X((a + b) / 2)},${Y(iy0)} ${X(b)},${Y(iy1)}" ${st}/>`;
        if (kind === 'schiebe') s += `<line x1="${X(a + sw * .2)}" x2="${X(b - sw * .2)}" y1="${Y((iy0 + iy1) / 2)}" y2="${Y((iy0 + iy1) / 2)}" stroke="var(--muted)" stroke-width="${px(1.2)}"/>`;
      });
      if (w * k > 60) s += `<text x="${X(x0 + w / 2)}" y="${Y(s0) + px(14)}" ${F(11)} text-anchor="middle" fill="var(--muted)">${isFloor(o) ? 'bodentief' : 'BRH ' + fmt(s0)}</text>`;
    }
  }
  /* Möbel, hintere zuerst */
  for (const e of M.its) {
    const it = e.it, y0 = it.elev || 0, y1 = y0 + it.h, w = e.x1 - e.x0, col = itemColor(it), st = darker(col, .6), sel = UI.sel?.kind === 'item' && UI.sel.id === it.id;
    const op = clamp(1 - e.depth / 140, .35, 1), bad = UI.cf?.has(it.id);
    s += `<g data-ek="${it.id}" opacity="${op.toFixed(2)}"><rect x="${X(e.x0)}" y="${Y(y1)}" width="${w}" height="${it.h}" rx="${px(2)}" fill="${esc(col)}" stroke="${bad ? 'var(--warn)' : st}" stroke-width="${px(bad ? 2.2 : 1.2)}"/>`;
    const f = it.front || {}, n = Math.max(1, f.n || 1);
    if (e.facing && f.kind && f.kind !== 'none') {
      const line = (xa, ya, xb, yb, wd = 1) => `<line x1="${X(xa)}" y1="${Y(ya)}" x2="${X(xb)}" y2="${Y(yb)}" stroke="${st}" stroke-width="${px(wd)}" stroke-linecap="round"/>`;
      const hy = it.kind === 'Hängeschrank' ? y0 + 8 : it.h > 120 ? y0 + Math.min(105, it.h * .5) : y1 - 8;
      if (f.kind === 'tueren' || f.kind === 'schiebe' || f.kind === 'klappen') {
        const dw = w / n;
        for (let j = 1; j < n; j++) s += line(e.x0 + dw * j, y0 + 1, e.x0 + dw * j, y1 - 1);
        for (let j = 0; j < n; j++) {
          const a = e.x0 + dw * j, b = a + dw;
          if (f.kind === 'tueren') { const hinge = n === 1 ? f.hinge : (j % 2 ? 'r' : 'l'), left = (hinge === 'l') !== e.mirror, hx = left ? b - 5 : a + 5; s += line(hx, hy - 6, hx, hy + 6, 2.4) }
          else if (f.kind === 'klappen') s += line(a + dw * .35, y1 - 6, b - dw * .35, y1 - 6, 2.4);
          else s += line((a + b) / 2, y0 + it.h * .45, (a + b) / 2, y0 + it.h * .55, 2.4);
        }
      } else if (f.kind === 'schubladen') {
        const dh = it.h / n;
        for (let j = 1; j < n; j++) s += line(e.x0 + 1, y0 + dh * j, e.x1 - 1, y0 + dh * j);
        for (let j = 0; j < n; j++) { const cy = y0 + dh * (j + .7); s += line(e.x0 + w * .38, cy, e.x1 - w * .38, cy, 2.4) }
      } else if (f.kind === 'offen') {
        for (let y = y0 + 35; y < y1 - 10; y += 35) s += line(e.x0 + 2, y, e.x1 - 2, y);
      }
    }
    if (w * k > 54 && it.h * k > 16) s += `<text x="${X(e.x0 + w / 2)}" y="${Y((y0 + y1) / 2)}" ${F(12)} text-anchor="middle" dominant-baseline="middle" fill="${textOn(col)}" font-weight="600" pointer-events="none">${esc(it.name.length > Math.floor(w * k / 7) ? it.name.slice(0, Math.max(3, Math.floor(w * k / 7) - 1)) + '…' : it.name)}</text>`;
    if (sel) {
      s += `<rect x="${X(e.x0) - px(3)}" y="${Y(y1) - px(3)}" width="${w + px(6)}" height="${it.h + px(6)}" fill="none" stroke="var(--accent)" stroke-width="${px(2)}" rx="${px(3)}"/>`;
      const lx = X(e.x1) + px(8);
      s += `<text x="${lx}" y="${Y(y1)}" ${F(12)} dominant-baseline="middle" fill="var(--accent)" font-weight="650">OK ${fmt(y1)}</text>`;
      if (y0 > 0) s += `<text x="${lx}" y="${Y(y0)}" ${F(12)} dominant-baseline="middle" fill="var(--accent)" font-weight="650">UK ${fmt(y0)}</text>`;
    }
    s += '</g>';
  }
  /* Maße */
  s += `<text x="${X(M.L / 2)}" y="${Y(0) + px(22)}" ${F(13)} text-anchor="middle" fill="var(--muted)" font-weight="600">${fmt(M.L)} cm</text>`;
  s += `<text x="${X(0) + px(6)}" y="${Y(H) + px(14)}" ${F(12)} fill="var(--muted)">Decke ${fmt(H)}</text>`;
  s += '</svg>';
  UI.elev = { k, ox, oy, H, M, wi };
  return s;
}

/* Ziehen in der Wandansicht: hoch/runter = Montagehöhe, seitlich = entlang der Wand */
function bindElev(el) {
  let D = null;
  el.addEventListener('pointerdown', e => {
    const g = e.target.closest('[data-ek]'); if (!g) { if (UI.sel) { select(null) } return }
    const it = items().find(i => i.id === g.dataset.ek); if (!it) return;
    if (UI.sel?.id !== it.id) { UI.sel = { kind: 'item', id: it.id }; render() }
    el.setPointerCapture(e.pointerId);
    const vb = el.viewBox.baseVal, rc = el.getBoundingClientRect(), sc = vb.width / rc.width;
    D = { it, sx: e.clientX, sy: e.clientY, e0: it.elev || 0, x0: it.x, y0: it.y, sc, moved: false };
  });
  el.addEventListener('pointermove', e => {
    if (!D) return; if (!D.moved && Math.hypot(e.clientX - D.sx, e.clientY - D.sy) < 6) return;
    if (D.it.locked) { if (!D.moved) toast('Dieses Möbel ist fixiert.'); D.moved = true; return }
    D.moved = true;
    const dx = (e.clientX - D.sx) * D.sc, dy = -(e.clientY - D.sy) * D.sc, g = S.settings.snap ? 5 : 1, R = UI.elev.M.right;
    D.it.elev = Math.max(0, Math.round((D.e0 + dy) / g) * g);
    const m = Math.round(dx / g) * g; D.it.x = D.x0 + R.x * m; D.it.y = D.y0 + R.y * m;
    drawElev(); render();
  });
  const up = () => { if (D?.moved && !D.it.locked) { commit(); renderSheet() } else if (D) renderSheet(); D = null };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
}
function drawElev() {
  const host = $('#elevHost'); if (!host) return;
  const avail = $('#body').getBoundingClientRect().bottom - host.getBoundingClientRect().top - 20;
  host.innerHTML = elevSvg(UI.wv, host.clientWidth || 600, Math.max(220, avail));
  const el = host.querySelector('#elev'); if (el) bindElev(el);
}
