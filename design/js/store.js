/* الأصناف والتصاميم المحفوظة: قاعدة بيانات المتصفح (IndexedDB) على هذا الجهاز فقط.
   أصناف البداية في data/ ، وكل ما يضيفه المستخدم يُحفظ هنا ويغلب عليها. */
(function (root) {
  'use strict';
  const C = root.DMCore; let db = null; const items = new Map(), designs = new Map();
  const S = { items, designs, persistent: true };
  const req = r => new Promise((a, b) => { r.onsuccess = () => a(r.result); r.onerror = () => b(r.error); });
  const tx = (s, f) => { if (!db) return Promise.resolve(); const t = db.transaction(s, 'readwrite'); f(t.objectStore(s)); return new Promise((a, b) => { t.oncomplete = () => a(); t.onerror = t.onabort = () => b(t.error); }); };

  S.open = async () => {
    (root.DM_CATALOG || []).forEach(i => items.set(C.codeKey(i.code), Object.assign({ base: true }, i)));
    try {
      const r = indexedDB.open('done-design', 1);
      r.onupgradeneeded = () => { r.result.createObjectStore('items', { keyPath: 'key' }); r.result.createObjectStore('designs', { keyPath: 'id' }); };
      db = await req(r);
      (await req(db.transaction('items').objectStore('items').getAll())).forEach(x => x.hidden ? items.delete(x.key) : items.set(x.key, x.item));
      (await req(db.transaction('designs').objectStore('designs').getAll())).forEach(d => designs.set(d.id, C.upgrade(d)));
    } catch (e) { S.persistent = false; db = null; }
  };
  S.find = code => (code && items.get(C.codeKey(code))) || null;
  S.img = it => (it && (it.img || (root.DM_IMAGES || {})[it.code] || (it.photo ? 'data/tiles/' + it.code + '.jpg' : ''))) || '';
  /* صور البورسلان مجمّعة في ملفات data/tiles/pack-NN.js. المسار data/tiles/<الرقم>.jpg اسم داخلي فقط، ونحمّل ملف الصورة عند أول حاجة إليها */
  const tiles = {}, waiting = {}, tileCode = src => (/^data\/tiles\/(.+)\.jpg$/.exec(src) || [])[1];
  root.DM_TILES = map => Object.assign(tiles, map);
  S.src = src => { const c = tileCode(src); return c ? tiles[c] || '' : src; };
  S.texture = (src, done) => {
    const c = tileCode(src); if (!c) return done(src); if (tiles[c]) return done(tiles[c]);
    const p = (root.DM_PACKS || {})[c]; if (!p) return;
    const run = () => tiles[c] && done(tiles[c]); if (waiting[p]) return waiting[p].push(run); waiting[p] = [run];
    const s = document.createElement('script'), end = () => { const w = waiting[p]; delete waiting[p]; s.remove(); w.forEach(f => f()); };
    s.src = 'data/tiles/pack-' + String(p).padStart(2, '0') + '.js'; s.onload = s.onerror = end; document.head.appendChild(s);
  };
  /* الصور الموجودة في الصفحة وملفها لم يُحمّل بعد. في قائمة الأصناف نحمّل ما يقترب من الشاشة فقط */
  if (typeof document !== 'undefined') {
    const fill = im => S.texture(im.dataset.tile, u => { im.src = u; im.removeAttribute('data-tile'); });
    const near = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { near.unobserve(e.target); fill(e.target); } }), { rootMargin: '300px' });
    const scan = n => { if (n.nodeType !== 1) return; (n.matches('img[data-tile]') ? [n] : Array.from(n.querySelectorAll('img[data-tile]'))).forEach(im => im.closest('.gi') ? near.observe(im) : fill(im)); };
    new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(scan))).observe(document, { childList: true, subtree: true });
  }
  /* الأصناف الحقيقية أولاً، ثم الجاهز منها: له صورة وسعر */
  const ready = i => (S.img(i) ? 2 : 0) + (C.num(i.price) != null ? 1 : 0);
  S.list = cat => Array.from(items.values()).filter(i => !cat || i.cat === cat).sort((a, b) => (a.demo - b.demo) || ready(b) - ready(a) || a.code.localeCompare(b.code));
  S.putItems = async list => { const recs = list.map(i => { const it = Object.assign({}, i, { code: C.codeKey(i.code) }); delete it.base; return { key: it.code, item: it }; }); await tx('items', s => recs.forEach(r => s.put(r))); recs.forEach(r => items.set(r.key, r.item)); };
  S.removeItems = async codes => { const ks = codes.map(C.codeKey); await tx('items', s => ks.forEach(k => s.put({ key: k, hidden: true }))); ks.forEach(k => items.delete(k)); };
  S.saveDesign = async d => { d.updated = Date.now(); const c = JSON.parse(JSON.stringify(d)); designs.set(c.id, c); await tx('designs', s => s.put(c)); };
  S.removeDesign = async id => { await tx('designs', s => s.delete(id)); designs.delete(id); };
  S.backup = () => JSON.stringify({ app: 'done-design', v: 1, at: new Date().toISOString(), items: Array.from(items.values()).filter(i => !i.base), designs: Array.from(designs.values()) });
  S.restore = async text => { const j = JSON.parse(text); if (j.app !== 'done-design') throw new Error('الملف ليس نسخة احتياطية من هذا الموقع'); await S.putItems(j.items || []); for (const d of j.designs || []) { C.upgrade(d); await tx('designs', s => s.put(d)); designs.set(d.id, d); } return { items: (j.items || []).length, designs: (j.designs || []).length }; };

  /* ---------- الصور ---------- */
  /* تصغير الصورة، ولغير البلاط: لون القطعة، وإزالة الخلفية إذا كانت بيضاء موحّدة */
  S.readImage = (blob, tile) => new Promise((ok, no) => {
    const u = URL.createObjectURL(blob), im = new Image();
    im.onerror = () => { URL.revokeObjectURL(u); no(new Error('صيغة الصورة غير مدعومة')); };
    im.onload = () => {
      const k = Math.min(1, 1024 / Math.max(im.width, im.height)), w = Math.max(1, Math.round(im.width * k)), h = Math.max(1, Math.round(im.height * k)), c = document.createElement('canvas'); c.width = w; c.height = h;
      const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, w, h); URL.revokeObjectURL(u);
      if (tile) return ok({ img: c.toDataURL('image/jpeg', .84), ratio: im.width / im.height });
      const D = g.getImageData(0, 0, w, h), p = D.data, at = (x, y) => (y * w + x) * 4; let r = 0, gg = 0, b = 0, n = 0;
      for (let y = Math.round(h * .35); y < h * .6; y += 3) for (let x = Math.round(w * .38); x < w * .62; x += 3) { const i = at(x, y); if (p[i + 3] > 200) { r += p[i]; gg += p[i + 1]; b += p[i + 2]; n++; } }
      const hex = v => Math.round(v / Math.max(1, n)).toString(16).padStart(2, '0'), color = n ? '#' + hex(r) + hex(gg) + hex(b) : null;
      let trans = 0, white = 0, edge = 0; const E = []; for (let x = 0; x < w; x++) E.push([x, 0], [x, h - 1]); for (let y = 0; y < h; y++) E.push([0, y], [w - 1, y]);
      E.forEach(q => { const i = at(q[0], q[1]); edge++; if (p[i + 3] < 30) trans++; else if (Math.min(p[i], p[i + 1], p[i + 2]) > 236) white++; });
      let cut = trans / edge > .6;
      if (!cut && white / edge > .94) {
        const seen = new Uint8Array(w * h), st = E.map(q => q[1] * w + q[0]);
        while (st.length) { const v = st.pop(); if (seen[v]) continue; const i = v * 4; if (Math.min(p[i], p[i + 1], p[i + 2]) < 232) continue; seen[v] = 1; p[i + 3] = 0; const x = v % w, y = (v / w) | 0; if (x) st.push(v - 1); if (x < w - 1) st.push(v + 1); if (y) st.push(v - w); if (y < h - 1) st.push(v + w); }
        g.putImageData(D, 0, 0); cut = true;
      }
      if (!cut) return ok({ img: c.toDataURL('image/jpeg', .84), color, cut: false });
      let x0 = w, x1 = 0, y0 = h, y1 = 0; const q = g.getImageData(0, 0, w, h).data; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (q[at(x, y) + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      if (x1 <= x0 || y1 <= y0) return ok({ img: c.toDataURL('image/png'), color, cut: false });
      const o = document.createElement('canvas'); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1; o.getContext('2d').drawImage(c, -x0, -y0); ok({ img: o.toDataURL('image/png'), color, cut: true });
    };
    im.src = u;
  });

  /* ---------- قراءة Excel و CSV بدون مكتبات ---------- */
  async function unzip(buf) {
    const v = new DataView(buf), u8 = new Uint8Array(buf), out = {}; let e = buf.byteLength - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('ملف Excel غير صالح');
    let p = v.getUint32(e + 16, true); const n = v.getUint16(e + 10, true), td = new TextDecoder();
    for (let i = 0; i < n; i++) { const m = v.getUint16(p + 10, true), cs = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), lo = v.getUint32(p + 42, true), name = td.decode(u8.subarray(p + 46, p + 46 + nl)); const s = lo + 30 + v.getUint16(lo + 26, true) + v.getUint16(lo + 28, true), raw = u8.slice(s, s + cs);
      out[name] = async () => m === 0 ? td.decode(raw) : new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text(); p += 46 + nl + xl + cl; }
    return out;
  }
  async function xlsx(buf) {
    const z = await unzip(buf), xml = t => new DOMParser().parseFromString(t, 'application/xml'), all = (n, t) => Array.from(n.getElementsByTagNameNS('*', t));
    const ss = z['xl/sharedStrings.xml'] ? all(xml(await z['xl/sharedStrings.xml']()), 'si').map(s => all(s, 't').map(t => t.textContent).join('')) : [];
    const sheet = Object.keys(z).filter(k => /^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort((a, b) => a.match(/\d+/) - b.match(/\d+/))[0]; if (!sheet) throw new Error('لا توجد ورقة في الملف');
    return all(xml(await z[sheet]()), 'row').map(r => { const o = []; all(r, 'c').forEach(c => { const col = c.getAttribute('r').replace(/\d/g, '').split('').reduce((a, ch) => a * 26 + ch.charCodeAt(0) - 64, 0) - 1, t = c.getAttribute('t'), x = all(c, 'v')[0]; o[col] = t === 's' ? ss[+x.textContent] : t === 'inlineStr' ? all(c, 't').map(q => q.textContent).join('') : x ? x.textContent : ''; }); return Array.from(o, q => q == null ? '' : q); });
  }
  function csv(t) {
    t = t.replace(/^\ufeff/, ''); const l = t.split('\n')[0], sep = ['\t', ';', ','].sort((a, b) => l.split(b).length - l.split(a).length)[0], rows = [[]]; let q = false, c = '';
    for (let i = 0; i < t.length; i++) { const ch = t[i]; if (q) { if (ch === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch; } else if (ch === '"' && c === '') q = true; else if (ch === sep) { rows[rows.length - 1].push(c); c = ''; } else if (ch === '\n') { rows[rows.length - 1].push(c.replace(/\r$/, '')); c = ''; rows.push([]); } else c += ch; }
    rows[rows.length - 1].push(c.replace(/\r$/, '')); return rows.filter(r => r.some(x => String(x).trim()));
  }
  const HEAD = [['code', /^(رقم الصنف|رقم|كود|الكود|كود الصنف|code|item ?(code|no|number)?|sku)$/i], ['name', /^(الاسم|اسم الصنف|الوصف|الصنف|name|description)$/i], ['cat', /^(النوع|الفئة|القسم|type|category)$/i], ['price', /^(السعر|سعر|سعر المتر|سعر البيع|السعر \(ر\.س\)|price)$/i], ['unit', /^(الوحدة|unit)$/i], ['w', /^(العرض|width|w)( \(?سم\)?)?$/i], ['h', /^(الطول|الارتفاع|الطول أو الارتفاع|height|length|h)( \(?سم\)?)?$/i], ['d', /^(العمق|depth|d)( \(?سم\)?)?$/i], ['size', /^(المقاس|size)$/i], ['box', /^(م² في الكرتون|متر الكرتون|الكرتون|box)$/i]];
  function catOf(t) { t = String(t || '').trim(); if (!t) return null; if (C.CATS[t]) return t; for (const k in C.CATS) if (C.CATS[k].name === t) return k; const f = [[/بلاط|بورسلان|سيراميك|موزاييك|tile/i, 'tile'], [/نعل|وزر|skirt/i, 'skirting'], [/خلاط.*شاور/i, 'mixer'], [/خلاط/i, 'faucet'], [/مغسل/i, 'basin'], [/مرا|مرآ/i, 'mirror'], [/شاور|كابين/i, 'shower'], [/كرسي.*حمام|مرحاض|toilet/i, 'toilet'], [/قاعد/i, 'tbase'], [/كرسي|كراسي|chair/i, 'chair'], [/طاول/i, 'table'], [/ديكور/i, 'decor']].find(x => x[0].test(t)); return f ? f[1] : 'other'; }
  /* يرجع أصنافاً جاهزة للحفظ، والصفوف التي لم تُقبل مع السبب. الأعمدة الغائبة لا تمسح القيم السابقة */
  S.parseTable = async (file, text) => {
    const rows = file && /\.xlsx$/i.test(file.name) ? await xlsx(await file.arrayBuffer()) : csv(file ? await file.text() : text);
    let hi = -1, map = {}; for (let i = 0; i < Math.min(rows.length, 15) && hi < 0; i++) { const m = {}; rows[i].forEach((c, j) => { const k = HEAD.find(h => h[1].test(String(c).trim())); if (k && m[k[0]] == null) m[k[0]] = j; }); if (m.code != null && Object.keys(m).length > 1) { hi = i; map = m; } }
    if (hi < 0) throw new Error('لم أجد عمود «رقم الصنف» مع عمود آخر مثل «السعر»');
    const out = new Map(), bad = [];
    rows.slice(hi + 1).forEach((r, i) => {
      const get = k => map[k] == null ? '' : String(r[map[k]] == null ? '' : r[map[k]]).trim(), code = C.codeKey(get('code')), line = hi + i + 2; if (!code) { if (r.some(x => String(x).trim())) bad.push(`سطر ${line}: بدون رقم صنف`); return; }
      if (out.has(code)) bad.push(`سطر ${line}: الرقم ${code} مكرر، اعتُمد آخر سطر`);
      const old = S.find(code) || {}, it = Object.assign({ name: '', cat: null, price: null, w: null, h: null, d: null, box: null }, old, { code, demo: false }); delete it.base; if (old.demo) it.price = null;
      if (get('name')) it.name = get('name'); it.cat = catOf(get('cat')) || old.cat || C.parseFile(code).cat || 'other';
      if (get('price')) { const p = C.num(get('price')); if (p == null || p < 0) bad.push(`سطر ${line}: سعر غير مفهوم «${get('price')}»`); else it.price = p; }
      ['w', 'h', 'd', 'box'].forEach(k => { const v = C.num(get(k)); if (v > 0) it[k] = v; }); const z = C.parseFile(get('size')).size; if (z) { it.w = z.w; it.h = z.h; }
      const u = get('unit'); it.unit = /م\.?ط|طول|^m$/.test(u) ? 'm' : /م²|م2|مربع|m2/i.test(u) ? 'm2' : C.CATS[it.cat].unit; out.set(code, it);
    });
    return { items: Array.from(out.values()), bad };
  };
  S.template = () => { const f = v => /[",\n]/.test(v = v == null ? '' : String(v)) ? '"' + v.replace(/"/g, '""') + '"' : v; return '\ufeff' + [['رقم الصنف', 'الاسم', 'النوع', 'السعر', 'الوحدة', 'العرض سم', 'الطول أو الارتفاع', 'العمق سم', 'م² في الكرتون']].concat(S.list().filter(i => !i.demo).map(i => [i.code, i.name, C.CATS[i.cat].name, i.price, C.UNITS[i.unit], i.w, i.h, i.d, i.box])).map(r => r.map(f).join(',')).join('\r\n'); };
  root.DMStore = S;
})(window);
