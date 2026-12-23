/* مجسمات القطع. كل مجسم مبني من مقاسات الصنف نفسها.
   الإطار المحلي: x على طول الجدار، y للأعلى، z من الجدار للداخل، والأصل عند الجدار على الأرض. */
(function (root) {
  'use strict';
  const T = root.THREE, M = {};
  T.ColorManagement.legacyMode = false;
  const cache = {};
  const std = (k, o) => cache[k] || (cache[k] = new T.MeshStandardMaterial(Object.assign({ envMapIntensity: o.metalness ? 1 : .34 }, o)));
  const mats = {
    white: () => std('white', { color: 0xf7f5f1, roughness: .18 }),
    chrome: () => std('chrome', { color: 0xdfe3e6, metalness: 1, roughness: .12 }),
    black: () => std('black', { color: 0x1d1a1a, metalness: .5, roughness: .4 }),
    gold: () => std('gold', { color: 0xc59a5a, metalness: .95, roughness: .28 }),
    wood: () => std('wood', { map: M.woodMap(), color: 0xffffff, roughness: .55 }),
    dark: () => std('dark', { color: 0x3a2b26, roughness: .7 }),
    beige: () => std('beige', { color: 0xd9c8b2, roughness: .95 }),
    cream: () => std('cream', { color: 0xf3ece1, roughness: .95 }),
    wine: () => std('wine', { color: 0x74282d, roughness: .85 }),
    leaf: () => std('leaf', { color: 0x5f7a45, roughness: .8, side: T.DoubleSide }),
    leaf2: () => std('leaf2', { color: 0x7d9657, roughness: .8, side: T.DoubleSide }),
    soil: () => std('soil', { color: 0x4a3527, roughness: 1 }),
    glass: () => cache.glass || (cache.glass = new T.MeshPhysicalMaterial({ color: 0xe6f2f0, transparent: true, opacity: .2, roughness: .03, metalness: 0, depthWrite: false, side: T.DoubleSide })),
    glow: () => cache.glow || (cache.glow = new T.MeshBasicMaterial({ color: 0xffe9c4 })),
    mirror: () => cache.mirror || (cache.mirror = new T.MeshStandardMaterial({ color: 0xe9eef0, metalness: 1, roughness: .03, envMapIntensity: 1.15 }))
  };
  M.mats = mats;
  M.woodMap = () => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
    g.fillStyle = '#a87850'; g.fillRect(0, 0, 256, 256);
    let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${rnd() > .5 ? '92,56,32' : '206,160,116'},${.05 + rnd() * .13})`; g.fillRect(rnd() * 256, 0, .6 + rnd() * 3, 256); }
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; return t;
  };
  const add = (g, geo, m, x, y, z, noShadow) => { const e = new T.Mesh(geo, typeof m === 'string' ? mats[m]() : m); e.position.set(x || 0, y || 0, z || 0); e.castShadow = !noShadow; e.receiveShadow = true; g.add(e); return e; };
  const B = (w, h, d) => new T.BoxGeometry(w, h, d);
  const Cy = (r, h, r2, n) => new T.CylinderGeometry(r, r2 == null ? r : r2, h, n || 32);
  /* صندوق بحواف ناعمة، مركزه في الأصل */
  function R(w, h, d, r) {
    r = Math.min(r, w / 2.01, h / 2.01, d / 2.01);
    const s = new T.Shape(), x = w / 2 - r, y = h / 2 - r;
    s.absarc(x, y, .0001, 0, Math.PI / 2); s.absarc(-x, y, .0001, Math.PI / 2, Math.PI); s.absarc(-x, -y, .0001, Math.PI, 1.5 * Math.PI); s.absarc(x, -y, .0001, 1.5 * Math.PI, 2 * Math.PI);
    const g = new T.ExtrudeGeometry(s, { depth: Math.max(.0005, d - 2 * r), bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 4, curveSegments: 4 });
    g.translate(0, 0, -(d - 2 * r) / 2); return g;
  }
  /* سطح مرفوع من حلقات على شكل D: لكراسي الحمام */
  function loft(rings, n) {
    n = n || 40; const p = [], idx = [];
    const D = (w, d, k) => { const a = k / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), q = s > 0 ? 2 : 5; return [Math.sign(c) * Math.pow(Math.abs(c), 2 / (s > 0 ? 2.1 : 6)) * w / 2, Math.sign(s) * Math.pow(Math.abs(s), 2 / q) * d / 2]; };
    rings.forEach(r => { for (let k = 0; k < n; k++) { const [x, z] = D(r.w, r.d, k); p.push(x, r.y, z + r.z); } });
    for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < n; k++) { const a = i * n + k, b = i * n + (k + 1) % n, c = a + n, d = b + n; idx.push(a, c, b, b, c, d); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const metal = f => mats[f === 'black' ? 'black' : f === 'gold' ? 'gold' : 'chrome']();

  /* حوض مفرغ: إطار من أربع جهات وقاع. slope = شلال */
  function sink(g, m, w, d, h, top, o) {
    const rim = o.rim || .035, back = o.back || .12, n = o.bowls || 1, bw = (w - rim * (n + 1)) / n, bd = d - rim - back, deep = Math.max(.03, Math.min(h - .02, o.deep || h - .03)), y = top - h / 2;
    add(g, B(w, h, back), m, 0, y, back / 2); add(g, B(w, h, rim), m, 0, y, d - rim / 2);
    for (let i = 0; i <= n; i++) add(g, B(rim, h, bd), m, -w / 2 + rim / 2 + i * (bw + rim), y, back + bd / 2);
    for (let i = 0; i < n; i++) {
      const cx = -w / 2 + rim + bw / 2 + i * (bw + rim);
      if (o.slope) {
        const f = add(g, B(bw, .012, Math.hypot(bd, deep * .75)), m, cx, top - deep * .62, back + bd / 2); f.rotation.x = -Math.atan2(deep * .75, bd);
        add(g, B(bw * .92, .004, .014), 'black', cx, top - deep + .012, back + .014, true);
        add(g, B(bw, .012, bd), m, cx, top - h + .006, back + bd / 2);
      } else { add(g, B(bw, .015, bd), m, cx, top - deep, back + bd / 2); add(g, Cy(.022, .006), 'chrome', cx, top - deep + .011, back + bd / 2, true); }
    }
  }
  function drawers(g, w, h, d, x, y, z, nx, ny, m, handle) {
    add(g, B(w, h, d), m, x, y, z);
    const gap = .006, cw = w / nx, ch = h / ny;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      add(g, B(cw - gap * 2, ch - gap * 2, .018), m, x - w / 2 + cw * (i + .5), y - h / 2 + ch * (j + .5), z + d / 2 + .009);
      add(g, B(Math.min(.22, cw * .4), .012, .016), handle || 'gold', x - w / 2 + cw * (i + .5), y - h / 2 + ch * (j + 1) - .05, z + d / 2 + .024);
    }
  }

  const build = {
    basin(g, z, it, ob, ctx) {
      const { w, d, h } = z;
      if (ob && ob.custom) {
        const m = ctx.tileMat(ob.custom.mat, w, d) || mats.white();
        sink(g, m, w, d, h, .86, { slope: ob.custom.style === 'waterfall', bowls: ob.custom.bowls, rim: .04, back: .13 }); return;
      }
      const sh = it && it.shape;
      if (sh === 'cabinet' || sh === 'vessel') {
        drawers(g, w - .02, h * .5, d - .02, 0, h - .06 - h * .25 - (sh === 'vessel' ? .12 : 0), d / 2 - .01, w > 1.1 ? 2 : 1, 2, mats.wood(), 'black');
        if (sh === 'cabinet') sink(g, mats.white(), w, d, .07, h, { rim: .03, back: .11, deep: .05 });
        else { add(g, B(w, .03, d), ctx.tileMat('DEMO-107', w, d) || mats.white(), 0, h - .165, d / 2); const b = add(g, loft([{ y: 0, w: .34, d: .26, z: 0 }, { y: .06, w: .43, d: .34, z: 0 }, { y: .14, w: .48, d: .38, z: 0 }, { y: .14, w: .45, d: .35, z: 0 }, { y: .05, w: .36, d: .27, z: 0 }, { y: .04, w: .01, d: .01, z: 0 }]), 'white', 0, h - .15, d / 2 + .03); b.material = mats.white(); }
      } else { sink(g, mats.white(), w, d, .15, h, { rim: .03, back: .11, deep: .11 }); add(g, R(w * .3, .3, d * .5, .03), 'white', 0, h - .28, d * .27); }
    },
    faucet(g, z, it) {
      const m = metal(it && it.finish), { h } = z, reach = Math.max(.1, z.d);
      add(g, Cy(.024, .008), m, 0, .004, .055); add(g, Cy(.017, h), m, 0, h / 2, .055);
      add(g, R(.026, .02, reach, .006), m, 0, h - .012, .055 + reach / 2 - .01); const l = add(g, R(.016, .01, .075, .004), m, 0, h + .012, .06); l.rotation.x = -.25;
    },
    mirror(g, z, it) {
      const { w, h } = z, sh = (it && it.shape) || 'rect', fin = it && it.finish, y0 = 0;
      const shape = k => { const s = new T.Shape(), a = w / 2 + k, b = h + k;
        if (sh === 'round') s.absellipse(0, h / 2, w / 2 + k, h / 2 + k, 0, Math.PI * 2);
        else if (sh === 'arch') { s.moveTo(-a, -k); s.lineTo(a, -k); s.lineTo(a, h - w / 2); s.absarc(0, h - w / 2, a, 0, Math.PI); s.lineTo(-a, -k); }
        else { const r = .03; s.moveTo(-a + r, -k); s.lineTo(a - r, -k); s.quadraticCurveTo(a, -k, a, -k + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -k + r); s.quadraticCurveTo(-a, -k, -a + r, -k); }
        return s; };
      const led = fin === 'led';
      add(g, new T.ExtrudeGeometry(shape(led ? .018 : .012), { depth: .02, bevelEnabled: false, curveSegments: 40 }), led ? mats.glow() : metal(fin), 0, y0, .002, led);
      const mm = add(g, new T.ShapeGeometry(shape(0), 40), 'mirror', 0, y0, .026, true); mm.userData.mirror = true;
    },
    shower(g, z, it, ob, ctx) {
      const { w, d, h } = z, m = metal(it && it.finish);
      add(g, B(w, .035, d), 'white', 0, .0175, d / 2); add(g, B(.3, .004, .07), m, 0, .037, .14, true);
      const free = ctx.freeSides || { l: true, r: true, f: true };
      const pane = (pw, x, zz, rot) => { const p = add(g, B(pw, h - .04, .008), 'glass', x, h / 2 + .02, zz, true); p.rotation.y = rot ? Math.PI / 2 : 0; p.castShadow = false; p.receiveShadow = false; const t = add(g, B(pw, .022, .022), m, x, h, zz); t.rotation.y = p.rotation.y; };
      const post = (x, zz) => add(g, B(.02, h, .02), m, x, h / 2, zz);
      if (it && it.shape === 'walkin') { if (free.f) { pane(w * .62, -w * .19, d - .01); post(-w * .5 + .01, d - .01); post(w * .12, d - .01); } if (!free.f || (free.l && free.r)) { pane(d, -w / 2 + .01, d / 2, 1); } }
      else { if (free.f) { pane(w * .48, -w * .255, d - .01); pane(w * .48, w * .25, d - .03); add(g, B(.014, .4, .03), m, .04, 1.05, d); } if (free.l) pane(d, -w / 2 + .01, d / 2, 1); if (free.r) pane(d, w / 2 - .01, d / 2, 1); [[-1, free.l], [1, free.r]].forEach(q => { if (free.f || q[1]) post(q[0] * (w / 2 - .01), d - .01); }); }
    },
    mixer(g, z, it) {
      const m = metal(it && it.finish), { h } = z, top = 1 + h, r = .11, reach = Math.min(z.d, .5) - .04;
      if (it && it.shape === 'hidden') { add(g, R(.17, .17, .012, .005), m, 0, 1.1, .006); add(g, Cy(.03, .05), m, 0, 1.1, .035).rotation.x = Math.PI / 2; }
      else { add(g, Cy(.011, h), m, 0, 1 + h / 2, .06); add(g, R(.27, .045, .05, .012), m, 0, 1.02, .055); add(g, Cy(.022, .19), m, .09, 1.55, .09).rotation.x = -.3; add(g, Cy(.045, .015), m, .09, 1.64, .1).rotation.x = 1.1; }
      add(g, Cy(.011, reach), m, 0, top, reach / 2 + .02).rotation.x = Math.PI / 2; add(g, Cy(r, .012), m, 0, top - .035, reach); add(g, Cy(.014, .04), m, 0, top - .015, reach);
    },
    toilet(g, z, it) {
      const { w, d } = z, hung = !(it && it.shape === 'tank'), m = mats.white(), s = hung ? .42 : .43, tk = hung ? 0 : .17, dd = d - tk, c = tk + dd / 2;
      const y0 = hung ? .1 : 0;
      const k = hung ? [[y0, .55, .5, -.2], [y0 + .06, .78, .78, -.1], [s - .1, .97, .97, 0], [s - .02, 1, 1, 0]] : [[0, .62, .72, -.12], [.05, .6, .7, -.12], [.2, .72, .8, -.08], [.34, .98, .98, 0], [s - .02, 1, 1, 0]];
      add(g, loft(k.map(q => ({ y: q[0], w: w * q[1], d: dd * q[2], z: c + q[3] * dd * .5 })).concat([{ y: s - .02, w: .01, d: .01, z: c }])), m);
      if (hung) add(g, loft([{ y: y0, w: .01, d: .01, z: c - .1 * dd }, { y: y0, w: w * .55, d: dd * .5, z: c - .1 * dd }]), m);
      add(g, loft([{ y: s - .018, w: w, d: dd * .96, z: c + .01 }, { y: s + .012, w: w, d: dd * .96, z: c + .01 }, { y: s + .022, w: w * .95, d: dd * .92, z: c + .01 }, { y: s + .024, w: .01, d: .01, z: c }]), m);
      if (hung) { add(g, R(.24, .16, .012, .004), 'chrome', 0, 1.02, .006); add(g, R(.1, .11, .01, .003), 'white', -.055, 1.02, .013); add(g, R(.1, .11, .01, .003), 'white', .055, 1.02, .013); }
      else { add(g, R(w * .98, .38, tk, .02), m, 0, s + .17, tk / 2 + .005); add(g, R(w, .03, tk + .015, .01), m, 0, s + .375, tk / 2 + .008); add(g, Cy(.025, .012), 'chrome', 0, s + .394, tk / 2); }
    },
    bed(g, z) {
      const { w, d, h } = z; add(g, R(w, h, .1, .03), 'beige', 0, h / 2, .05);
      for (let i = 1; i < 6; i++) add(g, B(.006, h * .55, .004), 'dark', -w / 2 + w * i / 6, h * .68, .101, true).material = std('seam', { color: 0xb8a48b, roughness: 1 });
      add(g, R(w, .24, d - .1, .03), 'beige', 0, .2, .1 + (d - .1) / 2); add(g, R(w - .06, .24, d - .16, .06), 'cream', 0, .42, .1 + (d - .14) / 2);
      add(g, R(w - .01, .1, (d - .1) * .62, .045), 'wine', 0, .52, d - (d - .1) * .31 - .02); add(g, R(w - .03, .06, (d - .1) * .14, .028), 'cream', 0, .565, .1 + (d - .1) * .36);
      [-1, 1].forEach(s => { const p = add(g, R(w * .4, .14, .42, .065), 'cream', s * w * .23, .62, .34); p.rotation.x = -.35; const q = add(g, R(w * .3, .12, .32, .055), 'beige', s * w * .2, .67, .5); q.rotation.x = -.5; });
    },
    side(g, z) { const { w, d, h } = z; drawers(g, w, h - .1, d - .02, 0, .1 + (h - .1) / 2, d / 2 - .01, 1, 2, mats.wood()); [-1, 1].forEach(a => [.06, d - .08].forEach(b => add(g, Cy(.012, .1), 'gold', a * (w / 2 - .05), .05, b)));
      add(g, Cy(.06, .02), 'gold', 0, h + .01, d / 2); add(g, Cy(.008, .22), 'gold', 0, h + .12, d / 2); const l = add(g, new T.CylinderGeometry(.08, .12, .17, 28, 1, true), std('shade', { color: 0xfff0d6, emissive: 0xffd9a0, emissiveIntensity: .55, side: T.DoubleSide }), 0, h + .3, d / 2, true); l.castShadow = false; },
    wardrobe(g, z, it) {
      const { w, d, h } = z, n = Math.max(1, Math.round(w / .5));
      if (it && it.shape === 'open') {
        const m = mats.wood(), t = .022, k = Math.max(1, Math.round(w / 1)); add(g, B(w, h, .015), m, 0, h / 2, .008); add(g, B(w, t, d), m, 0, h - t / 2, d / 2); add(g, B(w, .08, d - .03), m, 0, .04, d / 2);
        for (let i = 0; i <= k; i++) add(g, B(t, h, d), m, -w / 2 + t / 2 + (w - t) * i / k, h / 2, d / 2);
        const cw = (w - t) / k; const cl = ['wine', 'cream', 'beige', 'dark'];
        for (let i = 0; i < k; i++) { const x = -w / 2 + t / 2 + cw * (i + .5);
          add(g, B(cw - t, t, d - .02), m, x, h - .36, d / 2); add(g, B(cw - t, .01, .01), 'glow', x, h - .38, d - .05, true);
          if (i % 2) { for (let j = 0; j < 4; j++) { const yy = .56 + j * .36; add(g, B(cw - t, t, d - .02), m, x, yy, d / 2); for (let q = 0; q < 3; q++) add(g, R(.24, .05 + .025 * ((q + j) % 3), .3, .02), cl[(q + j) % 4], x + (q - 1) * cw * .3, yy + .045 + .0125 * ((q + j) % 3), d / 2); } drawers(g, cw - t, .44, d - .04, x, .3, d / 2 - .01, 1, 2, m); }
          else { add(g, Cy(.012, cw - t), 'gold', x, h - .46, d / 2).rotation.z = Math.PI / 2; const c = Math.floor((cw - .15) / .075); for (let q = 0; q < c; q++) add(g, R(.045, .8 + .12 * ((q * 7) % 3), d * .7, .02), cl[(q * 5 + i) % 4], x - (c - 1) * .0375 + q * .075, h - .9 - .06 * ((q * 7) % 3), d / 2); drawers(g, cw - t, .44, d - .04, x, .3, d / 2 - .01, 1, 2, m); }
        } return;
      }
      add(g, B(w, h, d - .02), 'wood', 0, h / 2, d / 2 - .01);
      for (let i = 0; i < n; i++) { const c = w / n, x = -w / 2 + c * (i + .5); add(g, B(c - .008, h - .1, .02), 'wood', x, h / 2 + .03, d - .01); add(g, B(.014, .5, .02), 'gold', x + (i % 2 ? -1 : 1) * (c / 2 - .05), h * .47, d + .01); }
    },
    island(g, z, it, ob, ctx) { const { w, d, h } = z; drawers(g, w - .04, h - .1, d - .06, 0, .06 + (h - .1) / 2, d / 2, 2, 3, mats.wood()); add(g, B(w - .1, .06, d - .12), 'dark', 0, .03, d / 2); add(g, B(w, .04, d), ctx.tileMat('DEMO-107', w, d) || mats.white(), 0, h - .02, d / 2); },
    seat(g, z, it) {
      const { w, d, h } = z, sh = it && it.shape;
      if (sh === 'bench') { add(g, R(w, .14, d, .05), 'wine', 0, h - .07, d / 2); [-1, 1].forEach(a => [.07, d - .07].forEach(b => add(g, Cy(.013, h - .13), 'gold', a * (w / 2 - .08), (h - .13) / 2, b))); return; }
      const out = sh === 'outdoor', body = out ? 'wood' : 'beige', cu = out ? 'cream' : 'beige', aw = out ? .06 : .17, n = Math.max(1, Math.round((w - aw * 2) / .7)), cw = (w - aw * 2) / n;
      add(g, R(w, out ? .08 : .24, d, .03), body, 0, out ? .24 : .2, d / 2); add(g, R(w, h - .1, out ? .06 : .2, .05), body, 0, .1 + (h - .1) / 2 - .02, out ? .03 : .1);
      [-1, 1].forEach(a => { add(g, R(aw, out ? .5 : .5, d, .05), body, a * (w / 2 - aw / 2), .33, d / 2); [.08, d - .08].forEach(b => add(g, Cy(.016, .2), out ? 'wood' : 'gold', a * (w / 2 - .1), .1, b)); });
      const bz = out ? .06 : .19;
      for (let i = 0; i < n; i++) { const x = -w / 2 + aw + cw * (i + .5); add(g, R(cw - .01, .16, d - bz - .01, .05), cu, x, .39, bz + (d - bz) / 2); const b = add(g, R(cw - .02, .36, .16, .06), cu, x, .63, bz + .09); b.rotation.x = -.14; }
      [-1, 1].forEach(a => { const c = add(g, R(.42, .4, .12, .055), 'wine', a * (w / 2 - aw - .24), .66, bz + .25); c.rotation.set(-.3, a * -.15, a * .08); });
    },
    chair(g, z, it) {
      const { w, d, h } = z, m = it && it.color ? new T.MeshStandardMaterial({ color: new T.Color(it.color), roughness: .95, envMapIntensity: .34 }) : mats.beige(), f = metal(it && it.finish), s = h * .57;
      add(g, R(w, .1, d * .88, .045), m, 0, s - .05, d * .54);
      const n = 14, sh = new T.Shape(); sh.moveTo(-w * .4, 0); sh.bezierCurveTo(-w * .62, h * .28, -w * .4, h - s + .04, 0, h - s + .04); sh.bezierCurveTo(w * .4, h - s + .04, w * .62, h * .28, w * .4, 0); sh.lineTo(-w * .4, 0);
      const bg = new T.ExtrudeGeometry(sh, { depth: .035, bevelEnabled: true, bevelSize: .015, bevelThickness: .02, bevelSegments: 4, curveSegments: n }), p = bg.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + Math.pow(Math.abs(p.getX(i)) / (w / 2), 2) * .11); bg.computeVertexNormals();
      const b = add(g, bg, m, 0, s - .06, .07); b.rotation.x = -.1;
      [[-1, .14], [1, .14], [-1, d - .1], [1, d - .1]].forEach(q => { const l = add(g, new T.CylinderGeometry(.013, .008, s - .08, 14), f, q[0] * (w / 2 - .06), (s - .08) / 2, q[1]); l.rotation.z = q[0] * .08; l.rotation.x = q[1] > d / 2 ? -.07 : .07; });
    },
    tbase(g, z, it, ob, ctx) {
      const { w, d, h } = z, f = metal(it && it.finish), top = ob && ob.top, tm = top ? ctx.tileMat(top, w, d) || mats.white() : null;
      if (top) add(g, B(w, .03, d), tm, 0, h - .015, d / 2); const y = h - .03;
      if (w / d > 1.35) [-1, 1].forEach(a => { const x = a * w * .28; [-1, 1].forEach(q => { const l = add(g, B(.09, y * 1.03, .025), f, x, y / 2, d / 2 + q * d * .17); l.rotation.x = q * -.28; }); add(g, B(.09, .02, d * .62), f, x, y - .01, d / 2); });
      else { const st = new T.Shape(), n = 8; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, r = i % 2 ? .1 : .3; st[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } const e = add(g, new T.ExtrudeGeometry(st, { depth: y, bevelEnabled: false }), f, 0, y, d / 2); e.rotation.x = Math.PI / 2; }
    },
    decor(g, z) { const { w, h, d } = z, pts = [[.3, 0], [.46, .12], [.5, .35], [.38, .6], [.2, .78], [.18, .9], [.26, 1]].map(p => new T.Vector2(p[0] * Math.min(w, d), p[1] * h)); const v = add(g, new T.LatheGeometry(pts, 40), 'cream', 0, 0, d / 2); v.material = std('vase', { color: 0xd8c7b2, roughness: .8, side: T.DoubleSide }); },
    table(g, z, it, ob, ctx) {
      const { w, d, h } = z, m = ctx.tileMat('DEMO-104', w, d) || mats.dark(), f = metal(it && it.finish);
      if (it && it.shape === 'round') { add(g, Cy(w / 2, .03, null, 56), ctx.tileMat('DEMO-107', w, d) || mats.white(), 0, h - .015, d / 2); add(g, Cy(.05, h - .03), f, 0, h / 2, d / 2); add(g, Cy(w * .24, .02), f, 0, .01, d / 2); }
      else { add(g, B(w, .035, d), m, 0, h - .018, d / 2); [-1, 1].forEach(a => { const p = add(g, new T.CylinderGeometry(.16, .09, h - .035, 32), f, a * w * .24, (h - .035) / 2, d / 2); p.scale.z = Math.min(1, d / .5); }); }
      add(g, Cy(.12, .04, .08), 'white', w * .12, h + .02, d / 2); build.plant(g, w * -.18, h, d / 2, .24, 5);
    },
    media(g, z) { const { w, d, h } = z; drawers(g, w, h - .15, d - .02, 0, .2 + (h - .15) / 2, d / 2 - .01, 3, 1, mats.wood()); add(g, B(w - .04, .008, .01), 'glow', 0, .196, .03, true);
      const tw = Math.min(w * .72, 1.65), th = tw * .56; add(g, R(tw, th, .035, .008), 'black', 0, 1.42, .03); add(g, B(tw - .02, th - .02, .002), std('screen', { color: 0x15161a, roughness: .12, metalness: .3 }), 0, 1.42, .05); build.plant(g, w * .43, .2 + h - .15, d / 2, .32, 9); },
    planter(g, z) { const { w, d, h } = z; add(g, R(w, h, d, .025), 'white', 0, h / 2, d / 2); add(g, B(w - .06, .01, d - .06), 'soil', 0, h + .001, d / 2, true); const n = Math.max(1, Math.round(w / .3)); for (let i = 0; i < n; i++) build.plant(g, -w / 2 + w * (i + .5) / n, h, d / 2, .55 + .15 * (i % 2), 22 + i, true); },
    other(g, z) { add(g, R(z.w, z.h, z.d, .02), 'cream', 0, z.h / 2, z.d / 2); },
    plant(g, x, y, z, s, seed, noPot) {
      let k = seed * 7919 + 13; const rnd = () => (k = (k * 16807) % 2147483647) / 2147483647;
      if (!noPot) { add(g, Cy(s * .22, s * .4, s * .16), 'white', x, y + s * .2, z); y += s * .38; }
      const lg = new T.SphereGeometry(1, 6, 4), N = noPot ? 70 : 26;
      ['leaf', 'leaf2'].forEach((mm, q) => { const im = new T.InstancedMesh(lg, mats[mm](), N), o = new T.Object3D();
        for (let i = 0; i < N; i++) { const a = rnd() * 6.28, t = Math.sqrt(rnd()), hh = rnd(); o.position.set(x + Math.cos(a) * t * s * .34 * (1.2 - hh * .7), y + s * (.08 + hh * .85), z + Math.sin(a) * t * s * .3 * (1.2 - hh * .7)); o.rotation.set(rnd() * 3, a, rnd() * 3); const u = s * (.05 + rnd() * .05); o.scale.set(u, u * .22, u * 1.9); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }
        im.castShadow = true; g.add(im); });
    }
  };
  /* ctx.tileMat(code,w,d): خامة من بلاطة، ctx.freeSides: جوانب الشاور غير الملتصقة بجدار */
  M.make = (cat, z, item, ob, ctx) => { const g = new T.Group(); (build[cat] || build.other)(g, z, item, ob, Object.assign({ tileMat: () => null }, ctx)); return g; };
  M.defaultY = (cat, z) => cat === 'mirror' ? (z.h > 1.5 ? .12 : 1.12) : 0;
  root.DMModels = M;
})(window);
