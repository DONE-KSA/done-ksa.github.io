/* المعاينة ثلاثية الأبعاد: تُبنى من التصميم نفسه الذي تُحسب منه الكميات */
(function (root) {
  'use strict';
  const T = root.THREE, C = root.DMCore, M = root.DMModels;

  function Scene(host, getImg) {
    const canvas = document.createElement('canvas'); host.appendChild(canvas);
    const ren = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
    ren.outputEncoding = T.sRGBEncoding; ren.toneMapping = T.NoToneMapping; /* بدون معالجة ألوان حتى يبقى لون البلاط كما في صورته */
    ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap;
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(38, 1, .05, 120);
    const world = new T.Group(); scene.add(world);
    const S = this; S.canvas = canvas; S.onPick = null;

    /* انعكاسات محايدة */
    const pm = new T.PMREMGenerator(ren), es = new T.Scene(); es.background = new T.Color(0xcfc6ba);
    [[0, 4, 0, 5, .1, 5, 0xffffff, 3.2], [-5, 1.5, 0, .1, 3, 4, 0xfff3e0, 2.4], [5, 1.5, 1, .1, 3, 2, 0xffffff, 1.8], [0, -3, 0, 12, .1, 12, 0x8d7f70, .7]].forEach(a => { const m = new T.Mesh(new T.BoxGeometry(a[3], a[4], a[5]), new T.MeshBasicMaterial({ color: new T.Color(a[6]).multiplyScalar(a[7]) })); m.position.set(a[0], a[1], a[2]); es.add(m); });
    const env = pm.fromScene(es, .03).texture; scene.environment = env;

    const hemi = new T.HemisphereLight(0xdcdcdc, 0xffffff, .34), sun = new T.DirectionalLight(0xfffaf4, 1.25), lamp = new T.PointLight(0xfff0dd, .22, 14, 1.6);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; sun.shadow.radius = 5; scene.add(hemi, sun, sun.target, lamp);

    /* ---------- خامات البلاط ---------- */
    const imgs = new Map(), texs = new Map();
    function image(item) {
      const src = getImg(item); if (!src) return null;
      const h = imgs.get(src); if (h) return h.ok ? h.im : null;
      const r = { im: new Image(), ok: false }; imgs.set(src, r);
      r.im.onload = () => { r.ok = true; clearTimeout(S._t); S._t = setTimeout(() => S.last && S.build(S.last.design, S.last.find), 30); }; r.im.src = src; return null;
    }
    S.ready = () => Array.from(imgs.values()).every(r => r.ok);
    /* لوحة 3×3 بلاطات بفواصل، مع قلب البلاطات حتى لا يظهر التكرار */
    function tileTex(item) {
      const im = image(item), key = item.code + '|' + (im ? im.src.length : 0) + '|' + item.w + 'x' + item.h;
      if (texs.has(key)) return texs.get(key);
      const tw = (item.w || 60) / 100, th = (item.h || 120) / 100, n = 3, px = Math.min(512, 1536 / n / Math.max(tw, th)), cw = Math.max(48, Math.round(tw * px)), ch = Math.max(48, Math.round(th * px));
      const c = document.createElement('canvas'); c.width = cw * n; c.height = ch * n; const g = c.getContext('2d'); g.fillStyle = '#d9d2c8'; g.fillRect(0, 0, c.width, c.height);
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        g.save(); g.translate((i + .5) * cw, (j + .5) * ch); g.scale((i + j) % 2 ? -1 : 1, (i * 2 + j) % 3 === 1 ? -1 : 1);
        if (im) { let iw = im.width, ih = im.height; const rot = (iw > ih) !== (cw > ch) && Math.abs(iw / ih - 1) > .1; if (rot) g.rotate(Math.PI / 2); const W = rot ? ch : cw, H = rot ? cw : ch, s = Math.max(W / iw, H / ih); g.beginPath(); g.rect(-W / 2, -H / 2, W, H); g.clip(); g.drawImage(im, -iw * s / 2, -ih * s / 2, iw * s, ih * s); }
        else { g.fillStyle = '#e9e3da'; g.fillRect(-cw / 2, -ch / 2, cw, ch); }
        g.restore(); g.strokeStyle = 'rgba(120,104,90,.55)'; g.lineWidth = Math.max(1, px * .0035); g.strokeRect(i * cw, j * ch, cw, ch);
      }
      const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; t.repeat.set(1 / (tw * n), 1 / (th * n)); texs.set(key, t); return t;
    }
    /* وجه مغطى ببلاطة، إحداثيات UV بالمتر */
    const matFor = (item, rough) => new T.MeshStandardMaterial({ map: tileTex(item), roughness: item.matte ? .75 : rough, envMapIntensity: .26 });
    /* خامة لقطعة (سطح مغسلة مثلاً): الصورة بدون فواصل */
    function slab(code) {
      const it = S.last && S.last.find(code); if (!it) return null; const im = image(it); if (!im) return null;
      const k = 'slab' + it.code + im.src.length; if (!texs.has(k)) { const t = new T.Texture(im); t.encoding = T.sRGBEncoding; t.needsUpdate = true; t.wrapS = t.wrapT = T.RepeatWrapping; texs.set(k, t); }
      return new T.MeshStandardMaterial({ map: texs.get(k), roughness: .25, envMapIntensity: .4 });
    }
    S.slab = slab;

    function wallGeo(len, y0, y1, holes) {
      const s = new T.Shape(); s.moveTo(-len / 2, y0); s.lineTo(len / 2, y0); s.lineTo(len / 2, y1); s.lineTo(-len / 2, y1); s.lineTo(-len / 2, y0);
      for (const h of holes) { const a = Math.max(h.u - h.w / 2, -len / 2 + .001), b = Math.min(h.u + h.w / 2, len / 2 - .001), c = Math.max(h.sill, y0 + .0005), d = Math.min(h.sill + h.h, y1 - .001); if (b - a < .02 || d - c < .02) continue; const p = new T.Path(); p.moveTo(a, c); p.lineTo(a, d); p.lineTo(b, d); p.lineTo(b, c); p.lineTo(a, c); s.holes.push(p); }
      const g = new T.ShapeGeometry(s); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) + len / 2); return g;
    }
    const orient = { N: [0, r => [r.L / 2, 0, 0]], S: [Math.PI, r => [r.L / 2, 0, r.W]], W: [Math.PI / 2, r => [0, 0, r.W / 2]], E: [-Math.PI / 2, r => [r.L, 0, r.W / 2]] };
    const uOf = (w, pos, len) => (w === 'N' || w === 'E' ? 1 : -1) * (pos - len / 2);

    let walls = {}, ceiling = null, room = null, mirrors = [], ring = null;
    /* صورة صنف بدون خلفية: تقف في مكانها بمقاسها وتواجه الكاميرا */
    let boards = [];
    function board(item, im, z) {
      const k = 'cut' + item.code + im.src.length; if (!texs.has(k)) { const t = new T.Texture(im); t.encoding = T.sRGBEncoding; t.needsUpdate = true; texs.set(k, t); }
      const s = Math.min(z.h / im.height, Math.max(z.w, z.d) * 1.15 / im.width), w = im.width * s, h = im.height * s, g = new T.Group(), m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: texs.get(k), transparent: true, alphaTest: .35, side: T.DoubleSide, toneMapped: false }));
      m.position.set(0, h / 2, z.d / 2); m.castShadow = true; m.userData.board = true; g.add(m); boards.push(m); return g;
    }
    function dispose(g) { g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }

    S.build = function (design, find) {
      S.last = { design, find }; dispose(world); world.clear(); walls = {}; mirrors = []; boards = []; ring = null; room = design.room;
      const { L, W, H } = room, P = C.PLACES[design.place] || {}, out = !!P.outdoor, A = C.areas(design), th = .1;
      scene.background = new T.Color(out ? 0xcfe0e8 : 0xeadfd1);
      const mesh = (g, m, x, y, z, cast) => { const e = new T.Mesh(g, m); e.position.set(x || 0, y || 0, z || 0); e.receiveShadow = true; e.castShadow = !!cast; return e; };
      const paint = new T.MeshStandardMaterial({ color: design.surf.paint || '#efe6da', roughness: .95, envMapIntensity: .3 }), cap = new T.MeshStandardMaterial({ color: 0xcdbfae, roughness: 1, envMapIntensity: .3 }), none = new T.MeshStandardMaterial({ color: 0xe3dacd, roughness: 1, envMapIntensity: .3 });
      if (out) { const gr = mesh(new T.PlaneGeometry(60, 60), new T.MeshStandardMaterial({ color: 0xb4b49a, roughness: 1, envMapIntensity: .3 }), L / 2, -.06, W / 2); gr.rotation.x = -Math.PI / 2; world.add(gr); }

      const fi = find(design.surf.floor), fg = new T.PlaneGeometry(L, W), uv = fg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * L, uv.getY(i) * W);
      const fl = mesh(fg, fi ? matFor(fi, .22) : none, L / 2, 0, W / 2); fl.rotation.x = -Math.PI / 2; world.add(fl); world.add(mesh(new T.BoxGeometry(L + th * 2, .055, W + th * 2), cap, L / 2, -.03, W / 2));

      for (const w of C.WALLS) {
        const mode = room.walls[w]; if (mode === 'none') continue;
        const len = C.wallLen(room, w), g = new T.Group(); g.rotation.y = orient[w][0]; g.position.set(...orient[w][1](room));
        const ops = room.openings.filter(q => q.wall === w).map(q => Object.assign({}, q, { u: uOf(w, q.pos, len) }));
        const it = mode === 'main' ? find(design.surf.wall) : mode === 'accent' ? find(design.surf.accent) : null;
        const h = mode === 'paint' ? 0 : mode === 'accent' ? H : Math.min(design.surf.tileH || H, H);
        if (h > 0) g.add(mesh(wallGeo(len, 0, h, ops), it ? matFor(it, .3) : none));
        if (h < H - .001) g.add(mesh(wallGeo(len, h, H, ops), paint));
        const sk = design.surf.skirting && mode === 'paint' && find(design.surf.skirting);
        if (sk) { let segs = [[-len / 2, len / 2]]; ops.filter(q => q.sill < .1).forEach(q => { segs = segs.flatMap(s => [[s[0], Math.min(s[1], q.u - q.w / 2)], [Math.max(s[0], q.u + q.w / 2), s[1]]].filter(x => x[1] - x[0] > .01)); }); segs.forEach(s => g.add(mesh(new T.BoxGeometry(s[1] - s[0], (sk.h || 8) / 100, .014), M.mats.white(), (s[0] + s[1]) / 2, (sk.h || 8) / 200, .007))); }
        /* سماكة الجدار */
        const back = mesh(new T.BoxGeometry(len + th * 2, .02, th), cap, 0, H - .01, -th / 2); g.add(back);
        const blk = mesh(wallGeo(len, 0, H, ops), new T.MeshStandardMaterial({ color: 0xcdbfae, side: T.BackSide }), 0, 0, -.02, true); g.add(blk);
        ops.forEach(q => {
          const fm = q.type === 'door' ? M.mats.wood() : M.mats.white(), t = .045, y = q.sill + q.h / 2;
          if (q.type === 'door') { g.add(mesh(new T.BoxGeometry(q.w - .06, q.h - .03, .04), fm, q.u, q.h / 2, -.05, true)); g.add(mesh(new T.CylinderGeometry(.01, .01, .13, 12), M.mats.gold(), q.u + q.w / 2 - .12, 1.02, .01)).children.slice(-1)[0].rotation.z = Math.PI / 2; }
          else { const gl = mesh(new T.PlaneGeometry(q.w, q.h), new T.MeshBasicMaterial({ color: 0xe4f1f7 }), q.u, y, -.06); g.add(gl); g.add(mesh(new T.BoxGeometry(.03, q.h, .04), fm, q.u, y, -.03)); }
          [-1, 1].forEach(s => g.add(mesh(new T.BoxGeometry(t, q.h, .1), fm, q.u + s * (q.w / 2 - t / 2), y, -.03))); g.add(mesh(new T.BoxGeometry(q.w, t, .1), fm, q.u, q.sill + q.h - t / 2, -.03)); if (q.type === 'window') g.add(mesh(new T.BoxGeometry(q.w + .06, .03, .16), fm, q.u, q.sill, 0));
        });
        walls[w] = g; world.add(g);
      }
      ceiling = null;
      if (!out) { ceiling = mesh(new T.PlaneGeometry(L, W), new T.MeshStandardMaterial({ color: 0xfbf8f3, roughness: 1, emissive: 0xfbf8f3, emissiveIntensity: .25 }), L / 2, H, W / 2); ceiling.rotation.x = Math.PI / 2; world.add(ceiling); }

      const list = C.resolve(design, find);
      for (const e of list) {
        const { ob, item, dm, cat } = e, len = C.wallLen(room, e.wall), ctx = { tileMat: slab };
        if (ob.cat === 'shower') { const f = C.footprint({ wall: e.wall, pos: e.pos, off: e.off }, dm, room), eps = .03; const at = { N: f.y0 < eps && room.walls.N !== 'none', S: f.y1 > W - eps && room.walls.S !== 'none', W: f.x0 < eps && room.walls.W !== 'none', E: f.x1 > L - eps && room.walls.E !== 'none' }; const lr = { N: ['W', 'E', 'S'], S: ['E', 'W', 'N'], W: ['S', 'N', 'E'], E: ['N', 'S', 'W'] }[e.wall]; ctx.freeSides = { l: !at[lr[0]], r: !at[lr[1]], f: !at[lr[2]] }; }
        const cutImg = item && item.cut && !ob.custom && image(item), g = cutImg ? board(item, cutImg, dm) : M.make(ob.cat, dm, item, ob, ctx), outer = new T.Group(); outer.add(g);
        if (ob.rot) { g.position.z = dm.d / 2; g.rotation.y = ob.rot * Math.PI / 2; g.children.forEach(c => c.position.z -= dm.d / 2); }
        let y = ob.y != null ? ob.y : M.defaultY(ob.cat, dm), z = e.off;
        if (ob.cat === 'faucet' && e.parent) { const p = e.parent; y = p.ob.custom ? .86 : (p.item && p.item.shape === 'vessel' ? p.dm.h - .15 : p.dm.h); z = e.off - .015; }
        if (ob.cat === 'mirror') y = Math.min(y, Math.max(0, H - dm.h - .03));
        if (ob.cat === 'mixer') { const mh = Math.min(1, (H - .15) / (1 + dm.h)); g.scale.y = mh; }
        const base = orient[e.wall][1](room); outer.rotation.y = orient[e.wall][0];
        const u = uOf(e.wall, e.pos, len), v = new T.Vector3(u, y, z).applyAxisAngle(new T.Vector3(0, 1, 0), orient[e.wall][0]); outer.position.set(base[0] + v.x, v.y, base[2] + v.z);
        outer.userData = { id: ob.id, wall: cat.mount === 'wall' ? e.wall : null, box: { w: dm.w, d: dm.d } };
        outer.traverse(o => { if (o.userData.mirror) mirrors.push(o); }); world.add(outer);
      }
      const R = Math.hypot(L, W);
      sun.position.set(L / 2 - R * .55, Math.max(H, 2.4) + R * 1.15, W / 2 + R * .75); sun.target.position.set(L / 2, 0, W / 2);
      const sc = sun.shadow.camera; sc.left = sc.bottom = -R; sc.right = sc.top = R; sc.near = .1; sc.far = R * 5 + H * 2; sc.updateProjectionMatrix();
      sun.intensity = out ? .36 : .25; hemi.intensity = out ? .46 : .47; lamp.visible = !out; lamp.position.set(L / 2, H - .4, W / 2);
      if (!S.framed || S.framed !== [design.id, L, W, H].join()) { S.framed = [design.id, L, W, H].join(); if (S.mode !== 'free') S.view(S.mode || 'persp'); }
      S.select(S.selected); cube(); S.draw();
    };

    /* انعكاس المكان داخل المرايا: لقطة واحدة عند كل تغيير */
    const rt = new T.WebGLCubeRenderTarget(256, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }), cc = new T.CubeCamera(.05, 60, rt); let mrt = null;
    function cube() {
      if (!mirrors.length || !room) return; const p = new T.Vector3(); mirrors[0].getWorldPosition(p); const q = mirrors[0].getWorldQuaternion(new T.Quaternion()), n = new T.Vector3(0, 0, 1).applyQuaternion(q);
      cc.position.set(p.x + n.x * .5, 1.5, p.z + n.z * .5); const vis = Object.values(walls).map(g => g.visible); Object.values(walls).forEach(g => g.visible = true); if (ceiling) ceiling.visible = true; mirrors.forEach(m => m.visible = false);
      cc.update(ren, scene); mirrors.forEach(m => m.visible = true); Object.values(walls).forEach((g, i) => g.visible = vis[i]);
      const old = mrt; mrt = pm.fromCubemap(rt.texture); M.mats.mirror().envMap = mrt.texture; M.mats.mirror().needsUpdate = true; if (old) old.dispose();
    }

    /* ---------- الكاميرا ---------- */
    const orb = { th: 0, ph: 1, r: 6, t: new T.Vector3() }; let inside = false;
    function applyCam() {
      orb.ph = C.clamp(orb.ph, .02, 1.52);
      if (inside) { cam.position.copy(orb.t); cam.fov = 68; const d = new T.Vector3(-Math.sin(orb.th), -Math.cos(orb.ph) * 1.1, -Math.cos(orb.th)); cam.lookAt(orb.t.clone().add(d)); }
      else { cam.fov = 38; cam.position.set(orb.t.x + orb.r * Math.sin(orb.ph) * Math.sin(orb.th), orb.t.y + orb.r * Math.cos(orb.ph), orb.t.z + orb.r * Math.sin(orb.ph) * Math.cos(orb.th)); cam.lookAt(orb.t); }
      cam.updateProjectionMatrix();
    }
    S.view = function (m) {
      S.mode = m; if (!room) return; const { L, W, H } = room, fit = Math.max(1, 1.22 / Math.max(.4, cam.aspect)); inside = m === 'inside'; orb.t.set(L / 2, H * .4, W / 2);
      const D = Math.hypot(L, W, H);
      if (m === 'top') { orb.th = 0; orb.ph = .02; orb.r = Math.max(W, L / Math.max(.5, cam.aspect)) * 1.62 + H; orb.t.y = 0; }
      else if (inside) { orb.t.set(L * .16, Math.min(1.62, H * .75), W * .93); orb.th = -.48; orb.ph = 1.35; }
      else { orb.th = m === 'other' ? .62 : -.6; orb.ph = 1.0; orb.r = D * 1.5 * fit; }
      applyCam(); S.draw();
    };
    S.draw = function () {
      if (!room) return; const { L, W, H } = room, p = cam.position;
      const v = { N: p.z > 0, S: p.z < W, W: p.x > 0, E: p.x < L }; for (const w in walls) walls[w].visible = v[w];
      world.children.forEach(o => { if (o.userData.wall) o.visible = v[o.userData.wall]; }); if (ceiling) ceiling.visible = p.y < H;
      boards.forEach(m => { const q = m.parent.getWorldQuaternion(new T.Quaternion()), w = m.getWorldPosition(new T.Vector3()); m.quaternion.copy(q.invert().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.atan2(p.x - w.x, p.z - w.z)))); });
      ren.render(scene, cam); if (S.onDraw) S.onDraw();
    };
    /* مواضع القطع على الشاشة، لتثبيت صور الأصناف فوقها */
    S.anchors = () => world.children.filter(o => o.userData.id && o.visible).map(o => { if (!o.userData.top) { const b = new T.Box3().setFromObject(o); o.userData.top = new T.Vector3((b.min.x + b.max.x) / 2, Math.min(b.max.y, b.min.y + 1.3), (b.min.z + b.max.z) / 2); } const v = o.userData.top.clone().project(cam); return { id: o.userData.id, x: (v.x + 1) / 2, y: (1 - v.y) / 2, ok: v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1 }; });
    S.size = function (w, h) { w = w || host.clientWidth; h = h || host.clientHeight; if (!w || !h) return; ren.setPixelRatio(Math.min(2, root.devicePixelRatio || 1)); ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); if (S.mode && S.mode !== 'free') S.view(S.mode); else S.draw(); };
    new ResizeObserver(() => S.size()).observe(host);

    S.select = function (id) {
      S.selected = id; if (ring) { world.remove(ring); ring = null; } const o = id && world.children.find(x => x.userData.id === id); if (!o) return S.draw();
      const b = new T.Box3().setFromObject(o); ring = new T.Box3Helper(b, 0x9c3a40); world.add(ring); S.draw();
    };
    /* صورة نظيفة بدون إطار التحديد */
    S.snap = function (mode, w, h) {
      const keep = { m: S.mode, o: { th: orb.th, ph: orb.ph, r: orb.r, t: orb.t.clone() }, a: cam.aspect, inside }, pr = ren.getPixelRatio(), sz = ren.getSize(new T.Vector2()); if (ring) ring.visible = false;
      ren.setPixelRatio(1); ren.setSize(w, h, false); cam.aspect = w / h; S.view(mode); const url = canvas.toDataURL('image/jpeg', .9);
      ren.setPixelRatio(pr); ren.setSize(sz.x, sz.y, false); cam.aspect = keep.a; S.mode = keep.m; inside = keep.inside; Object.assign(orb, { th: keep.o.th, ph: keep.o.ph, r: keep.o.r }); orb.t.copy(keep.o.t); if (ring) ring.visible = true; applyCam(); S.draw(); return url;
    };

    /* سحب للدوران، عجلة أو إصبعان للتقريب، ونقرة لاختيار قطعة */
    const pts = new Map(); let moved = 0, pinch = 0;
    canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; pinch = 0; });
    canvas.addEventListener('pointermove', e => {
      const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) { const [a, b] = Array.from(pts.values()), d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) orb.r = C.clamp(orb.r * pinch / d, 1.5, 40); pinch = d; moved = 9; }
      else { moved += Math.abs(dx) + Math.abs(dy); if (moved < 4) return; orb.th -= dx * .006 * (inside ? -.6 : 1); orb.ph -= dy * .006 * (inside ? -.6 : 1); }
      S.mode = 'free'; applyCam(); S.draw();
    });
    const up = e => { if (pts.has(e.pointerId) && moved < 4 && e.type === 'pointerup' && S.onPick) { const r = canvas.getBoundingClientRect(), rc = new T.Raycaster(); rc.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam); let id = null; for (const h of rc.intersectObjects(world.children.filter(o => o.visible && o !== ring), true)) { let o = h.object; while (o && !o.userData.id && o !== world) o = o.parent; if (o && o.userData.id) { id = o.userData.id; break; } if (h.object.material && !h.object.material.transparent) break; } S.onPick(id); } pts.delete(e.pointerId); };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', e => { if (inside) return; e.preventDefault(); orb.r = C.clamp(orb.r * Math.exp(e.deltaY * .001), 1.5, 40); S.mode = 'free'; applyCam(); S.draw(); }, { passive: false });

    /* صورة لصنف واحد: تُستخدم لإنتاج صور الأصناف التجريبية */
    S.thumb = function (item) {
      const keep = S.last; const z = C.dims({ cat: item.cat }, item); S.last = keep || { design: null, find: () => null }; dispose(world); world.clear(); walls = {}; ceiling = null; room = { L: 0, W: 0, H: 0, walls: {}, openings: [] }; scene.background = new T.Color(0xf4ede4);
      const g = M.make(item.cat, z, item, null, { tileMat: slab }); if (item.cat === 'mirror') g.position.y = .1; world.add(g); const b = new T.Box3().setFromObject(g), c = b.getCenter(new T.Vector3()), s = b.getSize(new T.Vector3());
      const wl = new T.Mesh(new T.PlaneGeometry(60, 60), new T.MeshStandardMaterial({ color: 0xeee4d7, roughness: 1, envMapIntensity: .34 })); wl.position.z = -.002; wl.receiveShadow = true; world.add(wl); if (CAT_FLOOR.includes(item.cat)) { const fl = new T.Mesh(new T.PlaneGeometry(60, 60), wl.material); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; world.add(fl); }
      const R = s.length(); sun.position.set(c.x - R, c.y + R * 1.6, c.z + R * 1.6); sun.target.position.copy(c); const sc = sun.shadow.camera; sc.left = sc.bottom = -R; sc.right = sc.top = R; sc.far = R * 6; sc.updateProjectionMatrix(); lamp.visible = false; hemi.intensity = .4; sun.intensity = .36;
      ren.setPixelRatio(1); ren.setSize(480, 360, false); cam.aspect = 4 / 3; cam.fov = 30; cam.position.set(c.x + R * 1.05, c.y + R * .55, c.z + R * 1.75); cam.lookAt(c); cam.updateProjectionMatrix(); ren.render(scene, cam); return canvas.toDataURL('image/jpeg', .86);
    };
    const CAT_FLOOR = ['shower', 'bed', 'side', 'wardrobe', 'island', 'seat', 'table', 'media', 'planter', 'other'];
  }
  root.DMScene = Scene;
})(window);
