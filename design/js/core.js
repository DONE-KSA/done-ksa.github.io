/* القلب الحسابي للموقع: تعريف الأماكن، الهندسة، والكميات والأسعار.
   لا يعتمد على المتصفح، ولذلك يُختبر مباشرة بـ node (انظر tests/core.test.js). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.DMCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const WALLS = ['N', 'E', 'S', 'W'];
  const WALL_NAMES = { N: 'الجدار الخلفي', E: 'الجدار الأيمن', S: 'الجدار الأمامي', W: 'الجدار الأيسر' };

  /* mount: floor = يقف على الأرض، wall = يعلّق على الجدار */
  const CATS = {
    tile:      { name: 'بلاط وبورسلان', unit: 'm2' },
    skirting:  { name: 'نعلات', unit: 'm' },
    basin:     { name: 'مغسلة', unit: 'pc', mount: 'floor' },
    faucet:    { name: 'خلاط مغسلة', unit: 'pc', mount: 'wall', parent: 'basin' },
    mirror:    { name: 'مرآة', unit: 'pc', mount: 'wall', parent: 'basin' },
    shower:    { name: 'شاور', unit: 'pc', mount: 'floor' },
    mixer:     { name: 'خلاط شاور', unit: 'pc', mount: 'wall', parent: 'shower' },
    toilet:    { name: 'كرسي حمام', unit: 'pc', mount: 'floor' },
    bed:       { name: 'سرير', unit: 'pc', mount: 'floor' },
    side:      { name: 'طاولة جانبية', unit: 'pc', mount: 'floor' },
    wardrobe:  { name: 'خزانة ملابس', unit: 'pc', mount: 'floor' },
    island:    { name: 'جزيرة', unit: 'pc', mount: 'floor', free: true },
    chair:     { name: 'كرسي جلوس', unit: 'pc', mount: 'floor', free: true },
    tbase:     { name: 'قاعدة طاولة', unit: 'pc', mount: 'floor', free: true },
    decor:     { name: 'ديكور', unit: 'pc', mount: 'floor' },
    seat:      { name: 'كنبة أو مقعد', unit: 'pc', mount: 'floor' },
    table:     { name: 'طاولة', unit: 'pc', mount: 'floor', free: true },
    media:     { name: 'وحدة تلفزيون', unit: 'pc', mount: 'floor' },
    planter:   { name: 'حوض زراعة', unit: 'pc', mount: 'floor' },
    other:     { name: 'قطعة أخرى', unit: 'pc', mount: 'floor' }
  };
  const UNITS = { m2: 'م²', m: 'م.ط', pc: 'قطعة' };

  const o = (cat, code, wall, pos, off, extra) => Object.assign({ cat, code, wall, pos, off: off || 0 }, extra);

  /* كل نوع مكان: مقاسات بداية، والقطع التي تناسبه، وتوزيع أولي قابل للتغيير بالكامل */
  const PLACES = {
    bath: {
      name: 'حمام', hint: 'بلاط، مغسلة، مرآة، شاور وكرسي',
      L: 3, W: 2.5, H: 3, floor: 'DEMO-102', wall: 'DEMO-101', accent: 'DEMO-106',
      walls: { N: 'main', E: 'main', S: 'main', W: 'main' },
      cats: ['basin', 'faucet', 'mirror', 'shower', 'mixer', 'toilet', 'planter', 'decor', 'other'],
      openings: [{ type: 'door', wall: 'S', pos: 0.7, w: 0.9, h: 2.1, sill: 0 }],
      objects: [o('basin', 'DEMO-201', 'N', 0.95), o('faucet', 'DEMO-251', 'N', 0.95, 0, { follow: true }),
        o('mirror', 'DEMO-301', 'N', 0.95, 0, { follow: true }), o('shower', 'DEMO-401', 'N', 2.5),
        o('mixer', 'DEMO-501', 'N', 2.5, 0, { follow: true }), o('toilet', 'DEMO-601', 'E', 1.75)]
    },
    outdoor: {
      name: 'مكان خارجي', hint: 'أرضيات خارجية، جدران أو أسوار، جلسات وزراعة', outdoor: true,
      L: 6, W: 5, H: 2.2, floor: 'DEMO-102', wall: 'DEMO-107', accent: 'DEMO-103',
      walls: { N: 'accent', E: 'main', S: 'none', W: 'none' },
      cats: ['seat', 'chair', 'tbase', 'table', 'planter', 'basin', 'faucet', 'decor', 'other'], openings: [],
      objects: [o('seat', 'DEMO-802', 'N', 2.6, 0.5), o('table', 'DEMO-812', 'N', 2.6, 1.8),
        o('planter', 'DEMO-901', 'N', 5.2), o('planter', 'DEMO-901', 'E', 3.6)]
    },
    bedroom: {
      name: 'غرفة نوم', hint: 'أرضية، جدار مميز، سرير وخزانة',
      L: 4.5, W: 4, H: 3, floor: 'DEMO-103', wall: 'DEMO-101', accent: 'DEMO-107', skirting: 'DEMO-151',
      walls: { N: 'accent', E: 'paint', S: 'paint', W: 'paint' },
      cats: ['bed', 'side', 'wardrobe', 'mirror', 'seat', 'chair', 'media', 'planter', 'decor', 'other'],
      openings: [{ type: 'door', wall: 'S', pos: 0.8, w: 0.9, h: 2.1, sill: 0 }],
      objects: [o('bed', 'DEMO-701', 'N', 2.2), o('side', 'DEMO-711', 'N', 0.95), o('side', 'DEMO-711', 'N', 3.45),
        o('wardrobe', 'DEMO-721', 'E', 2.6)]
    },
    dressing: {
      name: 'غرفة ملابس', hint: 'خزائن، جزيرة، مرآة ومقعد',
      L: 3.8, W: 3.4, H: 3, floor: 'DEMO-107', wall: 'DEMO-101', accent: 'DEMO-104', skirting: 'DEMO-151',
      walls: { N: 'paint', E: 'paint', S: 'paint', W: 'paint' },
      cats: ['wardrobe', 'island', 'mirror', 'seat', 'chair', 'side', 'planter', 'decor', 'other'],
      openings: [{ type: 'door', wall: 'S', pos: 0.7, w: 0.9, h: 2.1, sill: 0 }],
      objects: [o('wardrobe', 'DEMO-722', 'N', 1.9), o('mirror', 'DEMO-303', 'E', 1.3),
        o('island', 'DEMO-731', 'N', 1.9, 1.35), o('seat', 'DEMO-803', 'E', 2.4)]
    },
    majlis: {
      name: 'مجلس أو صالون', hint: 'أرضية، جدار تلفزيون، كنب وطاولات',
      L: 6, W: 4.8, H: 3.2, floor: 'DEMO-107', wall: 'DEMO-101', accent: 'DEMO-104', skirting: 'DEMO-151',
      walls: { N: 'accent', E: 'paint', S: 'paint', W: 'paint' },
      cats: ['seat', 'chair', 'tbase', 'table', 'media', 'side', 'mirror', 'planter', 'decor', 'other'],
      openings: [{ type: 'door', wall: 'S', pos: 0.9, w: 1, h: 2.2, sill: 0 }],
      objects: [o('media', 'DEMO-821', 'N', 3), o('seat', 'DEMO-801', 'E', 2.5, 0.05), o('seat', 'DEMO-801', 'N', 2.6, 3.5, { rot: 2 }),
        o('table', 'DEMO-811', 'N', 3, 2.1), o('planter', 'DEMO-901', 'N', 5.4)]
    },
    custom: {
      name: 'مكان آخر', hint: 'ابدأ بمساحة فارغة وأضف ما تريد',
      L: 4, W: 4, H: 3, floor: 'DEMO-102', wall: 'DEMO-101', accent: 'DEMO-107',
      walls: { N: 'main', E: 'paint', S: 'paint', W: 'paint' },
      cats: ['basin', 'faucet', 'mirror', 'shower', 'mixer', 'toilet', 'bed', 'side', 'wardrobe', 'island', 'seat', 'chair', 'tbase', 'table', 'media', 'planter', 'decor', 'other'],
      openings: [{ type: 'door', wall: 'S', pos: 0.8, w: 0.9, h: 2.1, sill: 0 }], objects: []
    }
  };

  /* ---------- أرقام ---------- */
  const r2 = n => Math.round((n + Number.EPSILON) * 100) / 100;
  /* يقبل ٣ و٫ و, وما شابه؛ ويرجع null إذا لم يكن رقماً */
  function num(v) {
    if (typeof v === 'number') return isFinite(v) ? v : null;
    if (v == null) return null;
    let s = String(v).trim()
      .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
      .replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
      .replace(/[٬\s\u00a0]/g, '').replace(/٫/g, '.').replace(/(ر\.?س\.?|SAR)/gi, '');
    if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, '');
    else s = s.replace(',', '.');
    if (!/^-?(\d+\.?\d*|\.\d+)$/.test(s)) return null;
    return parseFloat(s);
  }
  const codeKey = c => String(c == null ? '' : c).trim().toUpperCase()
    .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\s+/g, '');
  const clamp = (v, a, b) => Math.max(a, Math.min(b < a ? a : b, v));

  /* اسم ملف الصورة ← أرقام الأصناف والمقاس. أمثلة من الدرايف:
     "MT044.0024 60X120 P TIMELESS GREIGE.webp"، "MT001.0018 MT001.0019 .MK-M48004F.jpg"، "Ch061.014.jpg" */
  const PREFIX = { MT: 'tile', CH: 'chair', TBL: 'tbase', TBLS: 'tbase' };
  function parseFile(path) {
    const parts = String(path).split('/'), file = parts.pop().replace(/(\.(jpe?g|png|webp|avif|jfif|gif|bmp))+$/i, '').trim();
    const re = /(?:^|[^A-Za-z0-9])([A-Za-z]{1,6}-?\d{2,3}\.\d{3,4})(?!\d)/g, codes = []; let m;
    while ((m = re.exec(file))) { codes.push(m[1].toUpperCase()); re.lastIndex = m.index + m[0].length; }
    const uniq = Array.from(new Set(codes));
    const size = t => { const q = /(?:^|[^\d])(\d{2,3})\s*[xX×*]\s*(\d{2,3})(?!\d)/.exec(t); return q ? { w: +q[1], h: +q[2] } : null; };
    let sz = size(file); for (let i = parts.length - 1; !sz && i >= 0; i--) sz = size(parts[i]);
    let name = file; uniq.forEach(c => { name = name.replace(new RegExp(c.replace('.', '\\.'), 'ig'), ' '); }); name = name.replace(/\d{2,3}\s*[xX×*]\s*\d{2,3}/, ' ').replace(/[_\s]+/g, ' ').replace(/^[\s.\-]+|[\s.\-]+$/g, '');
    const pre = uniq.length ? uniq[0].match(/^[A-Z]+/)[0] : '';
    return { codes: uniq.length ? uniq : (file ? [codeKey(file)] : []), matched: uniq.length > 0, size: sz, name, cat: PREFIX[pre] || null };
  }

  let seq = 0;
  const uid = p => (p || 'i') + Date.now().toString(36) + (seq++).toString(36) + Math.floor(Math.random() * 1296).toString(36);

  function newDesign(place) {
    const p = PLACES[place] || PLACES.custom;
    return upgrade({
      v: 1, id: uid('d'), place, updated: Date.now(),
      customer: { name: '', phone: '', note: '' },
      room: { L: p.L, W: p.W, H: p.H, walls: Object.assign({}, p.walls), openings: p.openings.map(x => Object.assign({ id: uid('o') }, x)) },
      surf: { floor: p.floor, wall: p.wall, accent: p.accent, skirting: p.skirting || '', tileH: null, paint: '#efe6da' },
      objects: p.objects.map(x => Object.assign({ id: uid('f') }, x)),
      pricing: { waste: 10, round: 'exact', vat: 15, vatMode: 'add', discount: 0, install: 0, extras: [], showPrices: true }
    });
  }

  const newBasin = () => ({ w: 120, d: 50, h: 18, style: 'waterfall', bowls: 1, mat: '', priceMode: 'manual', price: null, perM2: null, labor: null });

  /* ---------- هندسة ---------- */
  const wallLen = (room, w) => (w === 'N' || w === 'S') ? room.L : room.W;

  /* المقاس الفعلي للقطعة بالمتر: التصميم الخاص، ثم المقاس المعدّل، ثم مقاس الصنف */
  const FALLBACK = { basin: [80, 50, 85], faucet: [5, 15, 20], mirror: [80, 3, 90], shower: [90, 90, 200], mixer: [25, 45, 120], toilet: [38, 60, 80], bed: [180, 210, 120], side: [50, 40, 50], wardrobe: [200, 60, 240], island: [120, 60, 90], seat: [200, 90, 80], table: [110, 70, 40], media: [200, 40, 45], planter: [60, 40, 60], chair: [50, 56, 82], tbase: [180, 90, 75], decor: [40, 30, 60], other: [60, 60, 60] };
  function dims(obj, item) {
    if (obj.custom) return { w: obj.custom.w / 100, d: obj.custom.d / 100, h: obj.custom.h / 100 };
    const f = FALLBACK[obj.cat] || FALLBACK.other, z = obj.size || {}, it = item || {};
    return { w: (z.w || it.w || f[0]) / 100, d: (z.d || it.d || f[1]) / 100, h: (z.h || it.h || f[2]) / 100 };
  }

  /* مستطيل القطعة على المسقط. الأصل = الزاوية الخلفية اليسرى، x لليمين، y للأمام */
  function footprint(obj, dm, room) {
    const { L, W } = room, a = obj.pos - dm.w / 2, b = obj.pos + dm.w / 2, n = obj.off || 0, f = n + dm.d;
    switch (obj.wall) {
      case 'N': return { x0: a, x1: b, y0: n, y1: f };
      case 'S': return { x0: a, x1: b, y0: W - f, y1: W - n };
      case 'W': return { x0: n, x1: f, y0: a, y1: b };
      default: return { x0: L - f, x1: L - n, y0: a, y1: b };
    }
  }
  const hit = (a, b, t) => a.x0 < b.x1 - t && b.x0 < a.x1 - t && a.y0 < b.y1 - t && b.y0 < a.y1 - t;

  function clampObj(obj, dm, room) {
    const len = wallLen(room, obj.wall), depth = (obj.wall === 'N' || obj.wall === 'S') ? room.W : room.L;
    obj.pos = r2(clamp(obj.pos, dm.w / 2, len - dm.w / 2));
    obj.off = r2(clamp(obj.off || 0, 0, depth - dm.d));
    return obj;
  }

  /* من نقطة مركز على المسقط إلى جدار وموضع. mounted = لا تبتعد عن الجدار */
  function place(obj, dm, room, x, y, mounted) {
    const dist = { N: y, S: room.W - y, W: x, E: room.L - x };
    const ok = WALLS.filter(w => !mounted || room.walls[w] !== 'none');
    let best = obj.wall, bd = Infinity;
    for (const w of ok) if (dist[w] < bd) { bd = dist[w]; best = w; }
    const snap = mounted || bd - dm.d / 2 < 0.22;
    if (snap) { obj.wall = best; obj.off = 0; }
    else obj.off = dist[obj.wall] - dm.d / 2;
    obj.pos = (obj.wall === 'N' || obj.wall === 'S') ? x : y;
    return clampObj(obj, dm, room);
  }

  /* القطع التابعة (المرآة والخلاط) تلحق بأصلها ما لم يحركها المستخدم */
  function resolve(design, find) {
    const out = design.objects.map(ob => {
      const item = ob.custom ? null : find(ob.code);
      return { ob, item, dm: dims(ob, item), cat: CATS[ob.cat] || CATS.other, wall: ob.wall, pos: ob.pos, off: ob.off || 0 };
    });
    for (const e of out) {
      if (!e.cat.parent || !e.ob.follow) continue;
      const p = out.find(x => x.ob.id === e.ob.parentId) || out.find(x => x.ob.cat === e.cat.parent);
      if (p) { e.parent = p; e.wall = p.wall; e.pos = p.pos; e.off = p.off; }
    }
    /* خلاط المغسلة يبقى مرتبطاً بمغسلته حتى في الارتفاع */
    for (const e of out) if (e.ob.cat === 'faucet' && !e.parent) e.parent = out.find(x => x.ob.cat === 'basin');
    return out;
  }

  /* التصاميم القديمة كان فيها «بلاط» و«بلاط مميز» لكل الجدران؛ الآن لكل جدار رقم صنفه في surf.codes.
     full = جدار مميز قديم كان يُبلّط كاملاً مع وجود ارتفاع تبليط جزئي، فيبقى سعره كما حُفظ */
  function upgrade(d) {
    if (d.surf.codes) return d;
    const m = d.room.walls, S = d.surf; S.codes = {}; S.full = {};
    for (const w of WALLS) { S.codes[w] = (m[w] === 'accent' ? S.accent : S.wall) || ''; if (m[w] === 'accent' && S.tileH) S.full[w] = true; if (m[w] === 'main' || m[w] === 'accent') m[w] = 'tile'; }
    delete S.wall; delete S.accent; d.v = 2; return d;
  }

  /* ---------- المساحات ---------- */
  function areas(design) {
    const R = design.room, S = design.surf;
    const a = { floor: R.L * R.W, tiled: 0, skirting: 0, walls: {} };
    for (const w of WALLS) {
      const mode = R.walls[w], len = wallLen(R, w);
      const ops = R.openings.filter(x => x.wall === w);
      if (mode === 'tile') {
        const h = tileHeight(design, w);
        const cut = Math.min(len * h, ops.reduce((s, q) => s + q.w * Math.max(0, Math.min(q.sill + q.h, h) - Math.min(q.sill, h)), 0));
        a.walls[w] = { mode, code: codeKey(S.codes[w]), len, h, gross: len * h, cut, net: len * h - cut }; a.tiled += len * h - cut;
      } else if (mode === 'paint') {
        const doors = ops.filter(q => q.sill < 0.1).reduce((s, q) => s + q.w, 0);
        a.skirting += Math.max(0, len - doors);
        a.walls[w] = { mode, len, h: R.H, gross: 0, cut: 0, net: 0 };
      }
    }
    return a;
  }
  const tileHeight = (d, w) => d.surf.full[w] ? d.room.H : Math.min(d.surf.tileH || d.room.H, d.room.H);

  /* الجدران المبلطة مجموعة حسب رقم الصنف، حتى يظهر كل صنف مرة واحدة في العرض */
  function wallGroups(A) {
    const t = WALLS.filter(w => A.walls[w] && A.walls[w].mode === 'tile'), out = [];
    for (const w of t) { let g = out.find(x => x.code === A.walls[w].code); if (!g) out.push(g = { code: A.walls[w].code, walls: [], gross: 0, cut: 0, net: 0 }); g.walls.push(w); ['gross', 'cut', 'net'].forEach(k => { g[k] += A.walls[w][k]; }); }
    for (const g of out) g.label = g.walls.length === t.length && t.length > 1 ? 'الجدران' : g.walls.map((w, i) => i ? WALL_NAMES[w].replace('الجدار ', 'و') : WALL_NAMES[w]).join(' ');
    return out;
  }

  /* مساحة خامة المغسلة المصممة: السطح والواجهة والجانبان وقاع الحوض وجوانبه */
  function basinArea(c) {
    const w = c.w / 100, d = c.d / 100, h = c.h / 100, n = c.bowls || 1;
    const rim = 0.06, back = 0.14, bd = Math.max(0.05, d - rim - back), bw = Math.max(0.1, (w - rim * (n + 1)) / n), deep = Math.max(0.03, h - 0.04);
    return r2(w * d + w * h + 2 * d * h + n * (2 * bw + 2 * bd) * deep);
  }

  /* ---------- التسعير ---------- */
  function compute(design, find) {
    const P = design.pricing, A = areas(design), lines = [], warn = [];
    const waste = Math.max(0, num(P.waste) || 0) / 100;

    const surface = (key, label, code, net, detail) => {
      if (net <= 0.0001) return;
      if (!code) { warn.push({ t: 'بدون رقم صنف: ' + label, key }); return; }
      const it = find(code);
      if (!it) { warn.push({ t: `الصنف ${code} (${label}) غير موجود في الأصناف`, key }); lines.push({ key, group: 'surf', label, code, name: 'صنف غير موجود', unit: 'm2', net, qty: null, price: null, total: null }); return; }
      const linear = it.unit === 'm';
      let qty = net * (1 + waste), pieces = null, boxes = null;
      const pa = it.w && it.h ? (it.w / 100) * (linear ? 1 : it.h / 100) : null;
      if (pa) pieces = Math.ceil(r2(qty / pa * 1000) / 1000 - 1e-9);
      if (it.box) boxes = Math.ceil(qty / it.box - 1e-9);
      if (P.round === 'tile' && pieces) qty = pieces * pa;
      if (P.round === 'box' && boxes) qty = boxes * it.box;
      qty = r2(qty);
      const price = num(it.price);
      if (price == null) warn.push({ t: `الصنف ${it.code} (${label}) بدون سعر`, key, code: it.code });
      if (!pa) warn.push({ t: `الصنف ${it.code} بدون مقاس، عدد القطع غير محسوب`, key, code: it.code, soft: true });
      lines.push({ key, group: 'surf', label, code: it.code, name: it.name, item: it, unit: it.unit, net: r2(net), qty, pieces, boxes, price, total: price == null ? null : r2(qty * price), demo: !!it.demo, detail });
    };

    surface('floor', 'الأرضية', design.surf.floor, A.floor, `${r2(design.room.L)} × ${r2(design.room.W)}`);
    for (const g of wallGroups(A)) surface('wall:' + g.walls.join(''), g.label, g.code, g.net, `${r2(g.gross)}${g.cut > 0 ? ` ناقص فتحات ${r2(g.cut)}` : ''}`);
    if (design.surf.skirting) surface('skirting', 'النعلات', design.surf.skirting, A.skirting, 'محيط الجدران المدهونة بدون الأبواب');

    const list = resolve(design, find), tops = [];
    for (const e of list) {
      const ob = e.ob, label = ob.label || e.cat.name;
      if (ob.quote === false) continue;
      const base = { key: ob.id, group: 'obj', label, unit: 'pc', qty: 1, dm: e.dm, wall: e.wall };
      if (ob.custom) {
        const c = ob.custom, area = basinArea(c);
        let price = null, detail = '';
        if (c.priceMode === 'calc') {
          const mat = find(c.mat), pm = num(c.perM2) != null ? num(c.perM2) : (mat ? num(mat.price) : null);
          if (pm != null) { price = r2(area * (1 + waste) * pm + (num(c.labor) || 0)); detail = `خامة ${r2(area * (1 + waste))} م² × ${pm} + تصنيع ${num(c.labor) || 0}`; }
        } else price = num(c.price);
        if (price == null) warn.push({ t: 'أدخل سعر المغسلة المصممة', key: ob.id });
        const mat = find(c.mat);
        lines.push(Object.assign(base, { code: 'تصميم خاص', name: `مغسلة مصممة ${c.w} × ${c.d} × ${c.h} سم`, custom: true, price, total: price, detail, demo: c.priceMode === 'calc' && num(c.perM2) == null && !!(mat && mat.demo) }));
        continue;
      }
      if (!ob.code) { warn.push({ t: `أدخل رقم صنف: ${label}`, key: ob.id }); continue; }
      if (!e.item) { warn.push({ t: `الصنف ${ob.code} (${label}) غير موجود في الأصناف`, key: ob.id }); lines.push(Object.assign(base, { code: ob.code, name: 'صنف غير موجود', price: null, total: null })); continue; }
      const own = num(ob.price), price = own != null ? own : num(e.item.price);
      if (price == null) warn.push({ t: `الصنف ${e.item.code} (${label}) بدون سعر`, key: ob.id, code: e.item.code });
      if (ob.size && own == null && ob.cat !== 'tbase') warn.push({ t: `${label}: غيّرت المقاس والسعر ما زال سعر المقاس الأصلي`, key: ob.id, soft: true });
      /* سطح بورسلان فوق قاعدة الطاولة، يُحسب بالمتر المربع */
      if (ob.cat === 'tbase' && ob.top) {
        const t = find(ob.top), tq = r2(e.dm.w * e.dm.d * (1 + waste)), tp = t ? num(t.price) : null;
        if (!t) warn.push({ t: `الصنف ${ob.top} (سطح الطاولة) غير موجود في الأصناف`, key: ob.id });
        else if (tp == null) warn.push({ t: `الصنف ${t.code} (سطح الطاولة) بدون سعر`, key: ob.id, code: t.code });
        tops.push({ key: ob.id + '-top', group: 'obj', label: 'سطح طاولة', code: ob.top, name: t ? t.name : 'صنف غير موجود', item: t, unit: 'm2', net: r2(e.dm.w * e.dm.d), qty: tq, price: tp, total: tp == null ? null : r2(tq * tp), demo: !!(t && t.demo), detail: `${r2(e.dm.w)} × ${r2(e.dm.d)}` });
      }
      const same = own == null && (!ob.size || ob.cat === 'tbase') && lines.find(l => l.group === 'obj' && l.code === e.item.code && !l.own);
      if (same) { same.qty++; same.total = same.price == null ? null : r2(same.price * same.qty); continue; }
      lines.push(Object.assign(base, { code: e.item.code, name: e.item.name, item: e.item, price, total: price, own: own != null || (!!ob.size && ob.cat !== 'tbase'), demo: !!e.item.demo && own == null }));
    }

    lines.push(...tops);
    const inst = num(P.install) || 0;
    if (inst > 0) {
      const m2 = r2(A.floor + A.tiled);
      lines.push({ key: 'install', group: 'extra', label: 'تركيب', name: 'أجور تركيب البلاط', unit: 'm2', net: m2, qty: m2, price: inst, total: r2(m2 * inst) });
    }
    for (const x of P.extras || []) {
      const t = num(x.price);
      if (!x.name && t == null) continue;
      if (t == null) warn.push({ t: `البند الإضافي «${x.name}» بدون سعر`, key: 'extras' });
      lines.push({ key: x.id, group: 'extra', label: 'بند إضافي', name: x.name || 'بند إضافي', unit: 'pc', qty: 1, price: t, total: t });
    }

    const sub = r2(lines.reduce((s, l) => s + (l.total || 0), 0));
    const discPct = clamp(num(P.discount) || 0, 0, 100), disc = r2(sub * discPct / 100), after = r2(sub - disc), v = Math.max(0, num(P.vat) || 0) / 100;
    let vat, total, before;
    if (P.vatMode === 'incl') { total = after; before = r2(after / (1 + v)); vat = r2(after - before); }
    else { before = after; vat = r2(after * v); total = r2(after + vat); }
    return { areas: A, lines, sub, discPct, disc, before, vat, total, warn, missing: warn.some(w => !w.soft), demo: lines.some(l => l.demo), list };
  }

  /* ---------- تنبيهات التوزيع ---------- */
  function layoutWarnings(design, find) {
    const R = design.room, out = [], list = resolve(design, find);
    const nm = e => e.ob.label || (e.ob.custom ? 'المغسلة المصممة' : e.cat.name);
    const rect = e => footprint({ wall: e.wall, pos: e.pos, off: e.off }, e.dm, R);
    const fl = list.filter(e => e.cat.mount === 'floor');
    for (const e of list) {
      const len = wallLen(R, e.wall), depth = (e.wall === 'N' || e.wall === 'S') ? R.W : R.L;
      if (e.dm.w > len + 0.001 || (e.cat.mount === 'floor' && e.dm.d > depth + 0.001)) out.push(`${nm(e)} أكبر من المكان المحدد`);
      if (e.cat.mount === 'wall' && e.ob.cat !== 'faucet' && R.walls[e.wall] === 'none') out.push(`${nm(e)} تحتاج جداراً، و${WALL_NAMES[e.wall]} مفتوح`);
    }
    for (let i = 0; i < fl.length; i++) for (let j = i + 1; j < fl.length; j++)
      if (hit(rect(fl[i]), rect(fl[j]), 0.02)) out.push(`${nm(fl[i])} و${nm(fl[j])} متداخلان`);
    for (const q of R.openings) {
      if (q.w > wallLen(R, q.wall)) out.push('عرض الفتحة أكبر من الجدار');
      if (q.sill + q.h > R.H + 0.001) out.push(`${q.type === 'door' ? 'الباب' : 'النافذة'} أعلى من ارتفاع المكان`);
      if (q.type === 'door') {
        const z = footprint({ wall: q.wall, pos: q.pos, off: 0 }, { w: q.w, d: 0.6 }, R);
        for (const e of fl) if (hit(z, rect(e), 0.02)) out.push(`${nm(e)} أمام الباب مباشرة`);
      }
      for (const e of list) if (e.ob.cat === 'mirror' && e.wall === q.wall && Math.abs(e.pos - q.pos) < (e.dm.w + q.w) / 2 - 0.02) out.push(`${nm(e)} فوق ${q.type === 'door' ? 'الباب' : 'النافذة'}`);
    }
    const sh = list.find(e => e.ob.cat === 'shower');
    if (sh) for (const e of list) if (e.ob.cat === 'mixer' && !e.ob.follow) {
      const m = rect(e), s = rect(sh), cx = (m.x0 + m.x1) / 2, cy = (m.y0 + m.y1) / 2;
      if (cx < s.x0 - 0.02 || cx > s.x1 + 0.02 || cy < s.y0 - 0.02 || cy > s.y1 + 0.02) out.push('خلاط الشاور خارج مساحة الشاور');
    }
    return Array.from(new Set(out));
  }

  return { parseFile, WALLS, WALL_NAMES, CATS, UNITS, PLACES, num, r2, codeKey, clamp, uid, newDesign, newBasin, wallLen, dims, footprint, clampObj, place, resolve, upgrade, areas, tileHeight, wallGroups, basinArea, compute, layoutWarnings };
});
