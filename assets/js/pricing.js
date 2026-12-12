/* DONE | تمّ — price model shared by the customer calculators and the admin page.
   The same shape is used twice:
     sale prices  → public table "settings", key "prices"   (customers see them in the calculators)
     cost prices  → admin-only table "admin_settings", key "costs"
   {
     kitchen: { lm, walls, gas, sinkCut, cuts },   // per linear metre; walls = extra per linear metre;
                                                   // gas / sinkCut = per cutout; cuts = allowed cutout sizes (sale doc)
     sink:    { "60": [a,b,c,d], …, double },      // per sink by length; columns = SINK_TYPES; double = 2nd basin extra
     table:   { wood: [7], thick: [7], round },    // per table by size (TABLE_SIZES)
     simple:  { porcelain: n, marble: n, … },      // one price per unit (m² / linear m / piece)
     floor:   { parquet, herringbone, carpet, lvt, vinyl },     // flooring per m² by type (falls back to simple.carpet)
     turf:    { field, garden, wall },             // grass per m² by type (falls back to simple.grass)
     glass:   { small:[7], big:[7], hinged:[7], sliding:[7], mirror:{ rect, round } }   // glass & mirrors per m²; columns = GLASS.colours
     mosaic:  { basket, parquet, … }                 // mosaic labour per 30×30 sheet, by pattern (MOSAIC.types)
     custom:  [{ id, name, unit }]                 // products the admin added (sale doc only)
   }
   Amounts are SAR, excluding VAT. A missing value means "no price" (nothing is shown). */
const PRICING = (() => {
  const VAT = 0.15;
  const SINK_LENGTHS = [60, 80, 90, 100, 120, 140, 160, 180, 200, 220, 240, 260, 280, 300];
  const SINK_TYPES = ['حوض داخلي - بدون رف', 'حوض داخلي - مع رف', 'حوض خارجي - بدون رف', 'حوض خارجي - مع رف'];
  const TABLE_SIZES = [[180, 90], [200, 100], [220, 110], [240, 110], [240, 120], [260, 120], [280, 120]];
  const TABLE_TYPES = [['wood', 'مع خشب'], ['thick', 'مع خشب سماكة 5 سم']];
  const UNITS = { m2: 'م²', lm: 'متر طولي', pc: 'قطعة', job: 'خدمة' };
  const UNIT_EN = { m2: 'm²', lm: 'linear m', pc: 'piece', job: 'job' };
  // services with one price per unit, and their unit
  const SIMPLE_UNITS = { mosaic: 'pc', glass: 'm2', porcelain: 'm2', marble: 'm2', carpet: 'm2', grass: 'm2', aluminium: 'm2', cabinets: 'lm', measure: 'pc', design: 'pc' };

  const val = (v) => (typeof v === 'number' && isFinite(v) && v >= 0 ? v : null);

  /* default labour SALE prices = the Makarem calculator's labour prices (calc.html DATA).
     Used wherever the admin hasn't saved a price; a saved price always wins. */
  const MK_SINK = { 60: [1031, 1378, 953, 1300], 80: [1086, 1474, 1002, 1390], 100: [1298, 1770, 1202, 1674],
    120: [1384, 1998, 1280, 1894], 140: [1947, 2648, 1796, 2497], 160: [2187, 2985, 2015, 2813],
    180: [2429, 3302, 2235, 3109], 200: [2779, 3653, 2570, 3443], 220: [3011, 3906, 2779, 3673],
    240: [3285, 4264, 3025, 4004], 260: [3465, 4643, 3187, 4365], 280: [3858, 5233, 3546, 4921], 300: [4037, 5505, 3707, 5175] };
  const DEFAULT_SALE = {
    kitchen: { lm: 800, walls: 150 },
    sink: { ...MK_SINK, 90: MK_SINK[100], double: 300 },   // Makarem has no 90 cm: it takes the next size up
    stone: { marble: 500 },   // marble sinks / countertops / table tops: per m² of marble
    table: { wood: [737.5, 825, 912.5, 1000, 1137.5, 1612.5, 1750], thick: [700, 700, 1175, 1450, 1575, 2100, 2100], round: 300 },
    // mosaic = the Makarem calculator's labour sale per 30×30 sheet
    mosaic: { basket: 18, parquet: 15, chevron: 21, hexagon: 35, sq5: 15, strips: 17, octagon: 25, sq2: 28 },
    // glass & mirrors = the Makarem glass calculator's sale prices per m² (10 mm glass; mirrors 6 mm)
    glass: { small: [400, 550, 550, 550, 440, 490, 780], big: [370, 500, 500, 500, 420, 470, 725],
      hinged: [570, 715, 715, 715, 600, 670, 1100], sliding: [600, 750, 750, 750, 630, 690, 1100], mirror: { rect: 250, round: 300 } },
  };
  /* glass & mirrors, as in the Makarem calculator: a fixed panel up to 75 cm wide takes the 60–70 cm price, wider the 80–100 cm price;
     doors have their own price. Colours 5 and 6 are not offered now (kept so saved price tables keep their order). */
  /* mosaic, as in the Makarem calculator: 30×30 cm sheets cut from porcelain / marble, labour per sheet by pattern */
  const MOSAIC = { size: 30, types: [['basket', 'سلة متداخلة', 'Basket weave', 'jpg'], ['parquet', 'باركيه', 'Parquet', 'jpg'], ['chevron', 'شيفرون', 'Chevron', 'jpg'],
    ['hexagon', 'سداسي', 'Hexagon', 'jpg'], ['sq5', 'مربعات 5×5', 'Squares 5×5', 'jpg'], ['strips', 'شرائح طولية', 'Long strips', 'jpg'], ['octagon', 'مثمن', 'Octagon', 'jpg'], ['sq2', 'مربعات 2×2', 'Squares 2×2', 'svg']] };
  function mosaicLines(t, type, sheets) {
    const ty = MOSAIC.types.find((x) => x[0] === type);
    if (!ty || !(sheets > 0)) return null;
    return [L(`أجور تفصيل موزاييك ${ty[1]} (حبة 30×30 سم)`, `${ty[2]} mosaic labour (30×30 cm sheet)`, sheets, 'pc', val(t && t.mosaic && t.mosaic[type]))];
  }
  /* advertising & promotional: one price per item (sale doc "ads": { posters, stickers, … }); no price = set after we talk */
  const ADS_UNITS = { posters: 'pc', stickers: 'm2', rollup: 'pc', popup: 'pc', boards: 'm2', events: 'job', photo: 'job' };
  const adsItems = () => (typeof ADS_ITEMS !== 'undefined' ? ADS_ITEMS : []);
  function adsLines(t, picks) {
    const out = (picks || []).filter((x) => x.q > 0).map(({ k, q }) => {
      const it = adsItems().find((i) => i[0] === k); if (!it) return null;
      return { ...L(it[1], it[2], q, ADS_UNITS[k] || 'pc', val(t && t.ads && t.ads[k])), ads: true };
    }).filter(Boolean);
    return out.length ? out : null;
  }
  const GLASS = {
    colours: [['سادة ستاندر', 'Clear standard'], ['أسود', 'Black'], ['أزرق', 'Blue'], ['بني', 'Bronze'], ['مغبش رش رمل', 'Sandblasted frosted'], ['مع رسمة', 'Patterned'], ['ربيت', 'Ribbed']],
    off: [5, 6],
    groups: { small: ['ثابت (عرض 60–70 سم)', 'Fixed panel (60–70 cm)'], big: ['ثابت (عرض 80–100 سم)', 'Fixed panel (80–100 cm)'],
      hinged: ['باب مفصلات', 'Hinged door'], sliding: ['باب سحاب', 'Sliding door'] },
    mirror: { rect: ['مراية مستطيل / مربع', 'Rectangular / square mirror'], round: ['مراية دائري / بيضاوي', 'Round / oval mirror'] },
    smallMax: 75,
    service: ['التوصيل والتركيب يحتاج من 7 أيام إلى 10 أيام عمل', 'Delivery and fitting take 7 to 10 working days'],
  };
  // saved sale prices on top of the defaults (deep, per value; arrays per cell)
  // costs are never in this (public) file: they live only in the admin's cost table
  const DEFAULT_COST = {};
  function withDefaults(sale, defs = DEFAULT_SALE) {
    const merge = (d, s) => {
      if (Array.isArray(d)) return d.map((x, i) => (s && val(s[i]) != null ? s[i] : x));
      if (d && typeof d === 'object') {
        const out = { ...(s && typeof s === 'object' ? s : {}) };
        Object.keys(d).forEach((k) => { out[k] = merge(d[k], s && s[k]); });
        return out;
      }
      return val(s) != null ? s : d;
    };
    return merge(defs, sale || {});
  }

  /* every priced product: the site's services + the admin's own products */
  function products(sale) {
    const list = (typeof SERVICES !== 'undefined' ? SERVICES : []).map((s) => ({
      id: s.id, name: s.priceName || s.ownName || s.ar.t, en: s.en.t,   // priceName: the merged card still has one price per material
      kind: s.id === 'kitchen' || s.id === 'sink' || s.id === 'table' || s.id === 'glass' || s.id === 'mosaic' || s.id === 'ads' ? s.id : s.id === 'carpet' || s.id === 'grass' ? 'typed' : 'simple',
      unit: SIMPLE_UNITS[s.id] || (s.id === 'kitchen' ? 'lm' : 'pc'),
    }));
    ((sale && sale.custom) || []).forEach((c) => list.push({ id: c.id, name: c.name, en: c.name, kind: 'simple', unit: UNITS[c.unit] ? c.unit : 'pc', custom: true }));
    return list;
  }

  /* ---- amount for one job (null = no price set) ---- */
  function kitchen(t, { meters, walls, gas = 0, sinkCut = 0 }) {
    const lm = val(t && t.kitchen && t.kitchen.lm);
    if (lm == null || !(meters > 0)) return null;
    const w = walls ? val(t.kitchen.walls) || 0 : 0;
    return meters * (lm + w) + gas * (val(t.kitchen.gas) || 0) + sinkCut * (val(t.kitchen.sinkCut) || 0);
  }
  // cutout sizes the admin allows (sale doc: kitchen.cuts = { gas: [[w,d],…], sink: [[w,d],…] }), in cm
  const CUT_DEF = { gas: [[60, 48]], sink: [[80, 45]] };
  function cutSizes(t, kind) {
    const l = t && t.kitchen && t.kitchen.cuts && t.kitchen.cuts[kind];
    const ok = Array.isArray(l) ? l.filter((s) => Array.isArray(s) && s[0] > 0 && s[1] > 0) : [];
    return ok.length ? ok : CUT_DEF[kind];
  }
  // "60×48، 90×50" → [[60,48],[90,50]]
  const parseSizes = (txt) => String(txt || '').split(/[,،;\n]+/).map((s) => s.trim().match(/^(\d+(?:\.\d+)?)\s*[×xX*]\s*(\d+(?:\.\d+)?)$/))
    .filter(Boolean).map((m) => [+m[1], +m[2]]);
  const sizesTxt = (l) => (l || []).map(([w, d]) => `${w}×${d}`).join('، ');
  // sink: the next length up; two basins = the same type's price (inner/outer, shelf or not) + the 2nd basin extra
  function sink(t, { length, type }) {
    const L = SINK_LENGTHS.find((l) => l >= length);
    if (!L || !t || !t.sink) return null;
    const dbl = type.includes('حوضين'), shelf = type.includes('مع رف'), outer = !type.includes('داخلي');
    const idx = (outer ? 2 : 0) + (shelf ? 1 : 0);
    const base = val((t.sink[L] || [])[idx]);
    if (base == null) return null;
    return base + (dbl ? val(t.sink.double) || 0 : 0);
  }
  // table: the smallest size row the top fits in; round has its own price
  function table(t, { shape, type, L, W }) {
    if (!t || !t.table) return null;
    if (shape === 'round') return val(t.table.round);
    const i = TABLE_SIZES.findIndex(([l, w]) => l >= L && w >= W);
    if (i < 0) return null;
    return val((t.table[type] || [])[i]);
  }
  // flooring (the "carpet" service): one price per m² for each type; a missing type uses the service's own price
  const FLOOR_TYPES = [['parquet', 'باركيه', 'Parquet'], ['herringbone', 'باركيه هرمي', 'Herringbone parquet'],['carpet', 'موكيت', 'Carpet'], ['lvt', 'LVT', 'LVT'], ['vinyl', 'أرضيات فينيل', 'Vinyl flooring']];
  const GRASS_TYPES = [['field', 'عشب ملاعب', 'Sports field turf'], ['garden', 'عشب حدائق', 'Garden grass'], ['wall', 'عشب حدائق جدران', 'Garden wall grass']];
  // services priced per m² by type: where the prices live (sale/cost doc key) and the types
  const TYPED = { carpet: { key: 'floor', types: FLOOR_TYPES }, grass: { key: 'turf', types: GRASS_TYPES } };
  function typed(t, id, type, m2) {
    const c = TYPED[id];
    if (!c || !(m2 > 0)) return null;
    const p = val(t && t[c.key] && t[c.key][type]);
    return p != null ? p * m2 : simple(t, id, m2);
  }
  const floor = (t, type, m2) => typed(t, 'carpet', type, m2);
  function simple(t, id, qty) {
    const p = val(t && t.simple && t.simple[id]);
    return p == null || !(qty > 0) ? null : p * qty;
  }

  /* ---- the same amounts as price lines (labour only, no item code):
     [{ k, en, q, u, p }] = label, quantity, unit (m2 / lm / pc), price per unit; null = no price set.
     The calculators show them as a price ticket; the admin compares the sale lines with the cost lines. ---- */
  const L = (k, en, q, u, p) => ({ k, en, q, u, p });
  function kitchenLines(t, { meters, walls, gas = 0, sinkCut = 0 }) {
    const lm = val(t && t.kitchen && t.kitchen.lm);
    if (lm == null || !(meters > 0)) return null;
    const out = [L('أجور تفصيل وتركيب السطح', 'Countertop labour', meters, 'lm', lm)];
    if (walls) out.push(L('أجور الجدران', 'Walls labour', meters, 'lm', val(t.kitchen.walls)));
    if (gas) out.push(L('أجور فتحة الغاز', 'Hob cutout labour', gas, 'pc', val(t.kitchen.gas)));
    if (sinkCut) out.push(L('أجور فتحة الحوض', 'Sink cutout labour', sinkCut, 'pc', val(t.kitchen.sinkCut)));
    return out;
  }
  function sinkLines(t, { length, type }) {
    const len = SINK_LENGTHS.find((l) => l >= length);
    if (!len || !t || !t.sink) return null;
    const dbl = type.includes('حوضين'), shelf = type.includes('مع رف'), outer = !type.includes('داخلي');
    const base = val((t.sink[len] || [])[(outer ? 2 : 0) + (shelf ? 1 : 0)]);
    if (base == null) return null;
    const out = [L(`أجور تفصيل مغسلة ${len} سم`, `Sink labour (${len} cm)`, 1, 'pc', base)];
    if (dbl) out.push(L('أجور الحوض الثاني', 'Second basin labour', 1, 'pc', val(t.sink.double)));
    return out;
  }
  function tableLines(t, a) {
    const p = table(t, a);
    return p == null ? null : [L('أجور تفصيل سطح الطاولة', 'Table top labour', 1, 'pc', p)];
  }
  function simpleLines(t, id, qty, unit, name, en) {
    const p = val(t && t.simple && t.simple[id]);
    return p == null || !(qty > 0) ? null : [L(`أجور ${name}`, `${en || name} labour`, qty, unit || SIMPLE_UNITS[id] || 'pc', p)];
  }
  function typedLines(t, id, type, m2, name, en) {
    const c = TYPED[id];
    if (!c || !(m2 > 0)) return null;
    const p = val(t && t[c.key] && t[c.key][type]);
    if (p != null) return [L(`أجور تركيب ${name}`, `${en || name} installation labour`, m2, 'm2', p)];
    return simpleLines(t, id, m2, 'm2', `تركيب ${name}`, `${en || name} installation`);
  }
  /* marble (sinks / countertops / table tops): one price per m² of marble (stone.marble), areas as in the Makarem calculator */
  const MARBLE_AREA = {
    // top + front + two sides (+ shelf as big as the top) + each inner basin (bottom 45×35, walls 15 high = 0.3975 m²)
    sink(length, type, depth = 55, height = 25) {
      const shelf = type.includes('مع رف') ? length * depth : 0;
      const body = (length * depth + length * height + 2 * depth * height + shelf) / 10000;
      const basins = type.includes('داخلي') ? (type.includes('حوضين') ? 2 : 1) : 0;
      return { body, basins, basin: basins * 0.3975 };
    },
    // the top with its 5 cm front edge; walls = 60 cm high along the same length
    kitchen: (meters, depth, walls) => ({ top: (meters * (depth + 5)) / 100, walls: walls ? meters * 0.6 : 0 }),
  };
  // parts: [[labelAr, labelEn, m²], …]
  function stoneLines(t, parts) {
    const p = val(t && t.stone && t.stone.marble);
    const list = parts.filter((x) => x[2] > 0);
    return p == null || !list.length ? null : list.map(([k, en, m2]) => ({ ...L(k, en, Math.round(m2 * 100) / 100, 'm2', p), stone: true }));
  }
  /* glass: pieces = [{ g: 'small'|'big'|'hinged'|'sliding'|'rect'|'round', colour, label, en, m2 }] (m2 already × quantity).
     One line per piece at its price per m² (null = no price). */
  function glassLines(t, pieces) {
    const G = t && t.glass;
    if (!pieces.length || !pieces.every((x) => x.m2 > 0)) return null;
    return pieces.map((x) => ({ ...L(x.label, x.en, Math.round(x.m2 * 100) / 100, 'm2',
      val(G && (x.g === 'rect' || x.g === 'round' ? G.mirror && G.mirror[x.g] : G[x.g] && G[x.g][x.colour]))), glass: true }));
  }
  // an extra line without a price (p = null) counts as 0, like before
  const linesTotal = (l) => (l ? l.reduce((a, x) => a + x.q * (x.p || 0), 0) : null);

  return { ADS_UNITS, adsLines, MOSAIC, mosaicLines, GLASS, glassLines, VAT, DEFAULT_SALE, DEFAULT_COST, withDefaults, stoneLines, MARBLE_AREA, kitchenLines, sinkLines, tableLines, simpleLines, typedLines, linesTotal, SINK_LENGTHS, SINK_TYPES, TABLE_SIZES, TABLE_TYPES, UNITS, UNIT_EN, SIMPLE_UNITS, products, kitchen, cutSizes, parseSizes, sizesTxt, sink, table, simple, val, FLOOR_TYPES, GRASS_TYPES, TYPED, typed, floor };
})();
