/* المسقط الأفقي: رسم SVG بالسنتيمتر، والقطع تُسحب مباشرة */
(function (root) {
  'use strict';
  const C = root.DMCore, esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const f = n => +(n * 100).toFixed(1);
  const inner = {
    basin: (w, d, e) => { const n = e.ob.custom ? e.ob.custom.bowls : 1; let s = ''; for (let i = 0; i < n; i++) { const b = w / n; s += `<rect x="${-w / 2 + b * i + b * .12}" y="${d * .28}" width="${b * .76}" height="${d * .58}" rx="${d * .12}"/>`; } return s; },
    shower: (w, d) => `<path d="M${-w / 2} 0L${w / 2} ${d}M${w / 2} 0L${-w / 2} ${d}" opacity=".35"/><circle cx="0" cy="${d * .32}" r="9"/>`,
    toilet: (w, d) => `<rect x="${-w / 2}" y="0" width="${w}" height="${d * .26}" rx="3"/><ellipse cx="0" cy="${d * .62}" rx="${w * .42}" ry="${d * .35}"/>`,
    bed: (w, d) => `<rect x="${-w * .44}" y="${d * .08}" width="${w * .4}" height="${d * .17}" rx="6"/><rect x="${w * .04}" y="${d * .08}" width="${w * .4}" height="${d * .17}" rx="6"/><path d="M${-w / 2} ${d * .38}H${w / 2}"/>`,
    seat: (w, d) => `<path d="M${-w / 2} ${d * .25}H${w / 2}M${-w * .42} ${d * .25}V${d}M${w * .42} ${d * .25}V${d}"/>`,
    chair: (w, d) => `<path d="M${-w * .42} ${d * .2}Q0 ${-d * .04} ${w * .42} ${d * .2}"/>`,
    wardrobe: (w, d) => `<path d="M${-w / 2} ${d * .5}H${w / 2}" stroke-dasharray="6 5"/>`
  };
  function svg(design, find, o) {
    o = o || {}; const R = design.room, L = f(R.L), W = f(R.W), pad = Math.max(62, Math.max(L, W) * .13), t = 10, fs = Math.max(L, W) * (o.id ? .05 : .036), wine = '#6f2226';
    let s = `<svg xmlns="http://www.w3.org/2000/svg" class="plan" viewBox="${-pad} ${-pad} ${L + pad * 2} ${W + pad * 2}" font-family="IBM Plex Sans Arabic,sans-serif" direction="rtl" role="img" aria-label="المسقط الأفقي">`;
    const it = find(design.surf.floor), im = it && root.DMStore && root.DMStore.img(it), tw = (it && it.w) || 60, th = (it && it.h) || 60, pid = 'fl' + (o.id || '');
    s += `<defs><pattern id="${pid}" width="${tw}" height="${th}" patternUnits="userSpaceOnUse"><rect width="${tw}" height="${th}" fill="#f4eee5"/><path d="M0 0H${tw}V${th}" fill="none" stroke="#cbbba8" stroke-width="1"/></pattern></defs><rect width="${L}" height="${W}" fill="#fffdf9"/><rect width="${L}" height="${W}" fill="url(#${pid})"/>`;
    const seg = { N: [0, -t, L, t], S: [0, W, L, t], W: [-t, 0, t, W], E: [L, 0, t, W] };
    C.WALLS.forEach(w => { const q = seg[w], m = R.walls[w]; s += m === 'none' ? `<rect x="${q[0]}" y="${q[1]}" width="${q[2]}" height="${q[3]}" fill="none" stroke="#b9a68f" stroke-dasharray="8 7"/>` : `<rect x="${q[0] - (w === 'N' || w === 'S' ? t : 0)}" y="${q[1]}" width="${q[2] + (w === 'N' || w === 'S' ? t * 2 : 0)}" height="${q[3]}" fill="${m === 'accent' ? '#b87840' : m === 'main' ? '#4e181b' : '#8f6858'}"/>`; });
    R.openings.forEach(q => { const g = C.footprint({ wall: q.wall, pos: q.pos, off: 0 }, { w: q.w, d: .1 }, R), p = f(q.pos), w = f(q.w), hor = q.wall === 'N' || q.wall === 'S', at = seg[q.wall]; s += hor ? `<rect x="${p - w / 2}" y="${at[1]}" width="${w}" height="${t}" fill="#fffdf9" stroke="#8f6858"/>` : `<rect x="${at[0]}" y="${p - w / 2}" width="${t}" height="${w}" fill="#fffdf9" stroke="#8f6858"/>`;
      if (q.type === 'door') { const k = { N: [p - w / 2, 0, `L${p - w / 2} ${w}A${w} ${w} 0 0 0 ${p + w / 2} 0`], S: [p - w / 2, W, `L${p - w / 2} ${W - w}A${w} ${w} 0 0 1 ${p + w / 2} ${W}`], W: [0, p - w / 2, `L${w} ${p - w / 2}A${w} ${w} 0 0 1 0 ${p + w / 2}`], E: [L, p - w / 2, `L${L - w} ${p - w / 2}A${w} ${w} 0 0 0 ${L} ${p + w / 2}`] }[q.wall]; s += `<path d="M${k[0]} ${k[1]}${k[2]}" fill="none" stroke="#b9a68f" stroke-dasharray="5 5"/>`; } });
    const list = C.resolve(design, find).slice().sort((a, b) => (a.cat.mount === 'wall') - (b.cat.mount === 'wall'));
    const rot = { N: 0, S: 180, W: -90, E: 90 };
    list.forEach((e, i) => {
      if (e.ob.cat === 'faucet') return; const wall = e.cat.mount === 'wall', w = f(e.dm.w), d = wall ? 7 : f(e.dm.d), p = f(e.pos), n = f(e.off || 0) + (wall && e.ob.cat === 'mixer' ? 1 : 0), at = { N: [p, n], S: [p, W - n], W: [n, p], E: [L - n, p] }[e.wall], sel = o.sel === e.ob.id;
      s += `<g class="ob" data-id="${esc(e.ob.id)}" transform="translate(${at[0]} ${at[1]}) rotate(${rot[e.wall]})" style="cursor:grab"><g ${e.ob.rot ? `transform="rotate(${-e.ob.rot * 90} 0 ${d / 2})"` : ''}><rect x="${-w / 2}" y="0" width="${w}" height="${d}" rx="${e.item && e.item.shape === 'round' ? w / 2 : 4}" fill="${wall ? (e.ob.cat === 'mirror' ? '#8fb4c2' : '#6d6a68') : sel ? '#f3dfd0' : '#fff'}" stroke="${sel ? '#cf7a2e' : wine}" stroke-width="${sel ? 3.5 : 2}"/><g fill="none" stroke="${wine}" stroke-width="1.4" pointer-events="none">${!wall && inner[e.ob.cat] ? inner[e.ob.cat](w, d, e) : ''}</g></g>${wall ? `<rect x="${-w / 2}" y="-6" width="${w}" height="26" fill="transparent"/>` : ''}</g>`;
      if (!wall) { const c = C.footprint({ wall: e.wall, pos: e.pos, off: e.off }, e.dm, R), x = f((c.x0 + c.x1) / 2), y = f((c.y0 + c.y1) / 2), no = o.nums && o.nums[e.ob.id]; if (no) s += `<g pointer-events="none"><circle cx="${x}" cy="${y}" r="${fs * .72}" fill="${wine}"/><text x="${x}" y="${y + fs * .32}" font-size="${fs * .9}" fill="#fff" text-anchor="middle" direction="ltr" font-weight="700">${no}</text></g>`; }
    });
    const dim = (x1, y1, x2, y2, txt, v) => `<g stroke="#8f6858" stroke-width="1.5"><path d="M${x1} ${y1}L${x2} ${y2}" fill="none"/>${v ? `<path d="M${x1 - 7} ${y1}h14M${x2 - 7} ${y2}h14"/>` : `<path d="M${x1} ${y1 - 7}v14M${x2} ${y2 - 7}v14"/>`}</g><text x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2}" font-size="${fs}" font-weight="700" fill="${wine}" text-anchor="middle" direction="ltr" stroke="#fbf7f1" stroke-width="7" paint-order="stroke" dominant-baseline="middle" ${v ? `transform="rotate(-90 ${(x1 + x2) / 2} ${(y1 + y2) / 2})"` : ''}>${txt}</text>`;
    s += dim(0, -pad * .55, L, -pad * .55, R.L + ' m') + dim(-pad * .55, 0, -pad * .55, W, R.W + ' m', true); return s + '</svg>';
  }
  function bind(host, api) {
    let id = null, off = null, moved = false;
    const pt = e => { const s = host.querySelector('svg'), m = s.getScreenCTM().inverse(), p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m); return [p.x / 100, p.y / 100]; };
    host.addEventListener('pointerdown', e => { const g = e.target.closest('.ob'); if (!g) { api.select(null); return; } id = g.dataset.id; moved = false; const c = api.center(id), p = pt(e); off = [c[0] - p[0], c[1] - p[1]]; host.setPointerCapture(e.pointerId); api.select(id); e.preventDefault(); });
    host.addEventListener('pointermove', e => { if (!id) return; const p = pt(e); moved = true; api.move(id, p[0] + off[0], p[1] + off[1]); });
    const end = () => { if (id && moved) api.done(id); id = null; }; host.addEventListener('pointerup', end); host.addEventListener('pointercancel', end);
  }
  root.DMPlan = { svg, bind };
})(window);
