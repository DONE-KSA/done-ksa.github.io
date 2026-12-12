/* DONE | تمّ — service calculators (one shared window):
   - kitchen:   countertop plan (shape, sides, depth, walls, sink/gas cutouts) — same inputs as the Makarem calculator
   - sink:      custom sink (type, length, basin positions, faucet) — same inputs as the Makarem calculator
   - table:     table top (shape, type, size) — same sizes/types as the Makarem calculator
   - porcelain: porcelain slab installation (slab size, room areas) with the admin's price per m²
   Drawings for kitchen + sink come from kitchen-plan.js. No prices except porcelain (set in the admin page).
   "Order with these measurements" opens the normal request with the service ticked and the details in the notes. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const EN = () => document.documentElement.lang === 'en';
  const T = (ar, en) => (EN() ? en : ar);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const num = (v) => { const x = parseFloat(String(v).replace(',', '.')); return isFinite(x) && x > 0 ? x : 0; };
  const r1 = (v) => Math.round(v * 10) / 10;
  const r2 = (v) => Math.round(v * 100) / 100;
  const fmt = (v, d = 2) => Number(v || 0).toLocaleString('en', { maximumFractionDigits: d });
  const chips = (list, cur, attr) => `<div class="kc-chips">${list.map(([k, ar, en]) => `<button type="button" class="kc-chip ${cur === k ? 'on' : ''}" ${attr}="${esc(k)}">${T(ar, en)}</button>`).join('')}</div>`;
  const field = (label, inner) => `<label class="kc-field"><span>${label}</span>${inner}</label>`;
  const numInput = (attrs, v) => `<input class="input" type="number" inputmode="decimal" min="0" step="any" ${attrs} value="${v === 0 || v ? v : ''}">`;
  const select = (attrs, opts, cur) => `<select class="input" ${attrs}>${opts.map(([v, txt]) => `<option value="${esc(v)}" ${String(cur) === String(v) ? 'selected' : ''}>${esc(txt)}</option>`).join('')}</select>`;

  // sale prices (public, from the admin's price page), cost prices (admin page only), and admin mode
  let SALE = PRICING.withDefaults({}), COST = null, ADMIN = false, loaded = false;   // Makarem labour prices until the saved ones load
  async function loadSale() {
    if (loaded || typeof DoneAPI === 'undefined' || !DoneAPI.getSettings) return;   // DoneAPI is a global const, not on window
    const s = await DoneAPI.getSettings(); loaded = true;
    SALE = PRICING.withDefaults(s.prices);
    // the first version kept one porcelain price on its own
    if (Number(s.porcelainPrice) > 0 && !(SALE.simple && SALE.simple.porcelain >= 0)) SALE = { ...SALE, simple: { ...(SALE.simple || {}), porcelain: Number(s.porcelainPrice) } };
  }

  /* ================= kitchen countertops ================= */
  const kitchen = (() => {
    const DEF = { straight: [300], L: [300, 200], U: [200, 300, 200], pieces: [200, 150] };
    const SHAPES = [['straight', 'مستقيم', 'Straight'], ['L', 'حرف L', 'L-shape'], ['U', 'حرف U', 'U-shape'], ['pieces', 'قطع منفصلة', 'Separate pieces']];
    const SIDE_EN = { 'السطح': 'Top', 'الضلع الخلفي': 'Back side', 'الضلع اليسار': 'Left side', 'الضلع اليمين': 'Right side' };
    const sideLabel = (nm) => (EN() ? (SIDE_EN[nm] || nm.replace('قطعة', 'Piece')) : nm);
    const P = { shape: 'straight', corner: 'left', sides: [300], depth: 62, edge: 5, walls: false, wallH: 60, cutouts: [] };
    const fromBack = (si) => (P.shape === 'L' && si === 1) || (P.shape === 'U' && si !== 1);
    return {
      service: 'kitchen',
      title: () => T('حاسبة أسطح المطابخ', 'Kitchen Countertop Calculator'),
      sub: () => T('ارسم سطحك بالمقاسات وشوف الطول المطلوب بالمتر الطولي، ثم اطلب بنفس المقاسات.', 'Draw your countertop to size and see the total length in linear metres, then order with the same measurements.'),
      form() {
        const names = window.kitchenPlanSideNames(P);
        const sides = P.sides.map((len, i) => field(`${esc(sideLabel(names[i]))} (${T('سم', 'cm')})`,
          `<span class="kc-inline">${numInput(`data-k-side="${i}"`, len)}${P.shape === 'pieces' && P.sides.length > 1 ? `<button type="button" class="kc-x" data-k-rmside="${i}" aria-label="${T('حذف', 'Remove')}">×</button>` : ''}</span>`)).join('');
        const sideOpts = names.map((nm, i) => [i, sideLabel(nm)]);
        // the cutout sizes come from the admin's price page; the customer only picks one
        const cuts = P.cutouts.map((c, i) => {
          const sizes = PRICING.cutSizes(SALE, c.kind);
          // the admin's sizes are a shortcut; the customer can also type the size below
          const sizeChips = `<div class="kc-chips">${sizes.map(([w, d], k) => `<button type="button" class="kc-chip ${c.w === w && c.d === d ? 'on' : ''}" data-k-cutsize="${i}:${k}"><span dir="ltr">${w}×${d}</span> ${T('سم', 'cm')}</button>`).join('')}</div>`;
          return `
          <div class="kc-cut"><div class="kc-cut__head"><b>${c.kind === 'gas' ? T('فتحة غاز', 'Hob cutout') : T('فتحة حوض', 'Sink cutout')}</b>
            <button type="button" class="kc-x" data-k-rmcut="${i}" aria-label="${T('حذف', 'Remove')}">×</button></div>
            <span class="kc-cut__lbl">${T('مقاس الفتحة — اختر مقاس جاهز أو اكتب مقاسك تحت', 'Cutout size — pick one or type your own below')}</span>${sizeChips}
            <div class="kc-cut__grid">
              ${P.sides.length > 1 ? field(T('على', 'On'), select(`data-k-cut="${i}" data-f="side"`, sideOpts, c.side)) : ''}
              ${field(fromBack(c.side) ? T('المسافة من الجدار الخلفي (سم)', 'From back wall (cm)') : T('المسافة من اليسار (سم)', 'From the left (cm)'), numInput(`data-k-cut="${i}" data-f="from"`, c.from))}
              ${field(T('طول الفتحة (سم)', 'Cutout length (cm)'), numInput(`data-k-cut="${i}" data-f="w"`, c.w))}
              ${field(T('عرض الفتحة (سم)', 'Cutout width (cm)'), numInput(`data-k-cut="${i}" data-f="d"`, c.d))}
            </div></div>`;
        }).join('');
        return `
          <div class="kc-label">${T('شكل السطح', 'Countertop shape')}</div>${chips(SHAPES, P.shape, 'data-k-shape')}
          <div class="kc-row">
            ${field(T('عمق السطح', 'Depth'), select('data-k-depth', [60, 61, 62].map((d) => [d, `${d} ${T('سم', 'cm')}`]), P.depth))}
            ${P.shape === 'L' ? field(T('الزاوية', 'Corner'), select('data-k-corner', [['left', T('على اليسار', 'On the left')], ['right', T('على اليمين', 'On the right')]], P.corner)) : ''}
          </div>
          <p class="kc-hint">${T('+ حافة أمامية 5 سم', '+ 5 cm front edge')}</p>
          <div class="kc-label">${T('الأطوال', 'Lengths')}</div><div class="kc-sides">${sides}</div>
          ${P.shape === 'pieces' ? `<button type="button" class="kc-add" data-k-addside>+ ${T('قطعة', 'Piece')}</button>` : ''}
          ${P.shape === 'L' || P.shape === 'U' ? `<p class="kc-hint">${T('كل ضلع بطوله الكامل (الزاوية محسوبة على الضلعين).', 'Each side at its full length (the corner counts on both sides).')}</p>` : ''}
          <div class="kc-label">${T('جدران المطبخ', 'Kitchen walls')}</div>
          ${chips([['0', 'بدون جدران', 'No walls'], ['1', 'مع جدران (60 سم)', 'With walls (60 cm)']], P.walls ? '1' : '0', 'data-k-walls')}
          <div class="kc-label">${T('الفتحات', 'Cutouts')}</div>${cuts}
          <div class="kc-adds"><button type="button" class="kc-add" data-k-addcut="sink">+ ${T('فتحة حوض', 'Sink cutout')}</button>
            <button type="button" class="kc-add" data-k-addcut="gas">+ ${T('فتحة غاز', 'Hob cutout')}</button></div>`;
      },
      lines: (t) => PRICING.kitchenLines(t, { meters: P.sides.reduce((a, b) => a + (b || 0), 0) / 100, walls: P.walls,
        gas: P.cutouts.filter((c) => c.kind === 'gas').length, sinkCut: P.cutouts.filter((c) => c.kind === 'sink').length }),
      // marble: price per m² of the top (+ walls)
      stone(t) {
        const a = PRICING.MARBLE_AREA.kitchen(P.sides.reduce((x, y) => x + (y || 0), 0) / 100, P.depth, P.walls);
        return PRICING.stoneLines(t, [['رخام السطح (مع الحافة الأمامية)', 'Marble top (with front edge)', a.top], ['رخام الجدران (60 سم)', 'Marble walls (60 cm)', a.walls]]);
      },
      svg: () => window.kitchenPlanSvg(P),
      issues: () => window.kitchenPlanIssues(P),
      sum: () => {
        const g = P.cutouts.filter((c) => c.kind === 'gas').length, s = P.cutouts.length - g;
        return [[T('الطول الإجمالي', 'Total length'), `${fmt(P.sides.reduce((a, b) => a + (b || 0), 0) / 100)} ${T('متر طولي', 'linear m')}`], [T('عدد الأضلاع / القطع', 'Sides / pieces'), P.sides.length]]
          .concat(g ? [[T('فتحات الغاز', 'Hob cutouts'), g]] : [], s ? [[T('فتحات الحوض', 'Sink cutouts'), s]] : []);
      },
      note: () => T('السعر أجور العمل فقط. السعر النهائي يتأكد بعد رفع المقاسات في الموقع.', 'The price is labour only. The final price is confirmed after measuring on site.'),
      text: () => window.kitchenPlanText(P),
      click(el) {
        if (el.dataset.kShape) {
          const first = P.sides[0];
          P.shape = el.dataset.kShape; P.sides = DEF[P.shape].slice();
          if (P.shape === 'straight' && first) P.sides[0] = first;
          P.cutouts = P.cutouts.filter((c) => c.side < P.sides.length);
        } else if (el.dataset.kWalls) P.walls = el.dataset.kWalls === '1';
        else if (el.hasAttribute('data-k-addside')) P.sides.push(150);
        else if (el.dataset.kRmside) {
          const i = +el.dataset.kRmside; P.sides.splice(i, 1);
          P.cutouts = P.cutouts.filter((c) => c.side !== i).map((c) => (c.side > i ? { ...c, side: c.side - 1 } : c));
        } else if (el.dataset.kAddcut) {
          const kind = el.dataset.kAddcut, side = P.shape === 'U' ? 1 : 0, same = P.cutouts.filter((c) => c.side === side);
          const from = same.length ? same.reduce((a, c) => Math.max(a, c.from + c.w), 0) + 30 : (P.shape === 'U' || (P.shape === 'L' && P.corner === 'left') ? 80 : 40);
          const [w, d] = PRICING.cutSizes(SALE, kind)[0];
          P.cutouts.push({ side, kind, from, w, d });
        } else if (el.dataset.kCutsize) {
          const [i, k] = el.dataset.kCutsize.split(':').map(Number), c = P.cutouts[i];
          const sz = c && PRICING.cutSizes(SALE, c.kind)[k];
          if (sz) { c.w = sz[0]; c.d = sz[1]; }
        } else if (el.dataset.kRmcut) P.cutouts.splice(+el.dataset.kRmcut, 1);
        else return false;
        return true;
      },
      input(el) {
        if (el.dataset.kSide != null) P.sides[+el.dataset.kSide] = num(el.value);
        else if (el.dataset.kCut != null && el.dataset.f !== 'side') {
          const c = P.cutouts[+el.dataset.kCut];
          c[el.dataset.f] = num(el.value);
          // typed size: light up the ready-size chip only if it matches
          const box = el.closest('.kc-cut');
          if (box) box.querySelectorAll('[data-k-cutsize]').forEach((b) => {
            const sz = PRICING.cutSizes(SALE, c.kind)[+b.dataset.kCutsize.split(':')[1]];
            b.classList.toggle('on', !!sz && sz[0] === c.w && sz[1] === c.d);
          });
        }
        else return false;
        return 'out';
      },
      change(el) {
        if (el.hasAttribute('data-k-depth')) P.depth = +el.value;
        else if (el.hasAttribute('data-k-corner')) P.corner = el.value;
        else if (el.dataset.kCut != null && el.dataset.f === 'side') P.cutouts[+el.dataset.kCut].side = +el.value;
        else return false;
        return 'all';
      },
    };
  })();

  /* ================= custom sinks ================= */
  const sink = (() => {
    // the type text is read by the drawing: "داخلي" = inner basin, "مع رف" = shelf, "حوضين" = two basins
    const TYPES = [
      ['حوض داخلي - بدون رف', 'حوض داخلي - بدون رف', 'Inner basin - no shelf'], ['حوض داخلي - مع رف', 'حوض داخلي - مع رف', 'Inner basin - with shelf'],
      ['حوض خارجي - بدون رف', 'حوض خارجي - بدون رف', 'Bowl on top - no shelf'], ['حوض خارجي - مع رف', 'حوض خارجي - مع رف', 'Bowl on top - with shelf'],
      ['حوضين داخلي - بدون رف', 'حوضين داخلي - بدون رف', 'Two inner basins - no shelf'], ['حوضين داخلي - مع رف', 'حوضين داخلي - مع رف', 'Two inner basins - with shelf'],
      ['حوضين خارجي - بدون رف', 'حوضين خارجي - بدون رف', 'Two bowls on top - no shelf'], ['حوضين خارجي - مع رف', 'حوضين خارجي - مع رف', 'Two bowls on top - with shelf'],
    ];
    const LENGTHS = [60, 80, 90, 100, 120, 140, 160, 180, 200, 220, 240, 260, 280, 300];
    const S = { kind: 'sink', type: 'حوض داخلي - بدون رف', length: 120, depth: 55, height: 25, faucet: 'top', basins: [] };
    const inner = () => S.type.includes('داخلي');
    const count = () => (S.type.includes('حوضين') ? 2 : 1);
    const bw = () => (inner() ? 45 : 42);
    function posC(pos, i, n) {
      const L = S.length, w = bw(), m = Math.min(10, (L - w) / 2);
      if (pos === 'left') return m + w / 2;
      if (pos === 'right') return L - m - w / 2;
      if (pos === 'center') return L / 2;
      return n === 1 ? L / 2 : (i === 0 ? L / 4 : (3 * L) / 4);
    }
    function sync() {
      const n = count();
      while (S.basins.length < n) S.basins.push({ pos: 'auto', c: 0 });
      S.basins.length = n;
      S.basins.forEach((b, i) => { if (b.pos !== 'custom') b.c = posC(b.pos, i, n); });
    }
    sync();
    const posOpts = () => (count() === 1
      ? [['auto', T('بالنص', 'Centred')], ['left', T('على اليسار', 'On the left')], ['right', T('على اليمين', 'On the right')], ['custom', T('مسافة خاصة', 'Custom distance')]]
      : [['auto', T('متوزعين بالتساوي', 'Evenly spread')], ['left', T('على اليسار', 'On the left')], ['center', T('بالنص', 'Centred')], ['right', T('على اليمين', 'On the right')], ['custom', T('مسافة خاصة', 'Custom distance')]]);
    return {
      service: 'sink',
      title: () => T('حاسبة تفصيل المغاسل', 'Custom Sink Calculator'),
      sub: () => T('اختر نوع المغسلة وطولها ومكان الحوض، وشوف رسمها بالمقاسات، ثم اطلب بنفس المقاسات.', 'Pick the sink type, length and basin position, see it drawn to size, then order with the same measurements.'),
      form() {
        const w = bw();
        const basins = S.basins.map((b, i) => `
          <div class="kc-cut"><div class="kc-cut__head"><b>${inner() ? T('الحوض', 'Basin') : T('الحوض الخارجي', 'Bowl')}${S.basins.length > 1 ? ' ' + (i + 1) : ''}</b>
            <small class="muted">${inner() ? '45×35 ' + T('سم', 'cm') : T('تقريباً 42×34 سم', 'about 42×34 cm')}</small></div>
            <div class="kc-cut__grid">
              ${field(T('المكان', 'Position'), select(`data-s-pos="${i}"`, posOpts(), b.pos))}
              ${field(T('من اليسار (سم)', 'From the left (cm)'), numInput(`data-s-left="${i}"`, r1(b.c - w / 2)))}
              ${field(T('من اليمين (سم)', 'From the right (cm)'), numInput(`data-s-right="${i}"`, r1(S.length - b.c - w / 2)))}
            </div></div>`).join('');
        return `
          <div class="kc-label">${T('نوع المغسلة', 'Sink type')}</div>${chips(TYPES, S.type, 'data-s-type')}
          <div class="kc-row">${field(T('طول المغسلة', 'Sink length'), select('data-s-len', LENGTHS.map((l) => [l, `${l} × 55 × 25 ${T('سم', 'cm')}`]), S.length))}</div>
          <p class="kc-hint">${T('العمق 55 سم والارتفاع 25 سم.', 'Depth 55 cm, height 25 cm.')}</p>
          <div class="kc-label">${T('مكان الحوض', 'Basin position')}</div>${basins}
          <div class="kc-row">${field(T('الخلاط', 'Faucet'), select('data-s-faucet', [['top', T('فتحة خلاط على السطح (ورا الحوض)', 'Tap hole on the top (behind the basin)')], ['wall', T('الخلاط من الجدار (بدون فتحة)', 'Wall-mounted tap (no hole)')]], S.faucet))}</div>`;
      },
      lines: (t) => PRICING.sinkLines(t, { length: S.length, type: S.type }),
      // marble: price per m² — top, front, sides (+ shelf), and each inner basin on its own line
      stone(t) {
        const a = PRICING.MARBLE_AREA.sink(S.length, S.type, S.depth, S.height), shelf = S.type.includes('مع رف');
        return PRICING.stoneLines(t, [
          [`رخام المغسلة (السطح والواجهة والجوانب${shelf ? ' والرف' : ''})`, `Sink marble (top, front, sides${shelf ? ', shelf' : ''})`, a.body],
          [a.basins === 2 ? 'رخام الحوضين' : 'رخام الحوض', a.basins === 2 ? 'Marble for the two basins' : 'Marble for the basin', a.basin]]);
      },
      svg: () => window.sinkPlanSvg(S),
      issues: () => window.sinkPlanIssues(S),
      sum: () => [[T('المقاس', 'Size'), `${S.length} × 55 × 25 ${T('سم', 'cm')}`], [T('عدد الأحواض', 'Basins'), count()], [T('الرف', 'Shelf'), S.type.includes('مع رف') ? T('مع رف', 'Yes') : T('بدون رف', 'No')]],
      note: () => T('مع ألواح الفوم أو المارموكس لدعم قوة المغسلة. السعر أجور العمل فقط.', 'Backed with foam or Marmox boards. The price is labour only.'),
      text: () => window.sinkPlanText(S),
      click(el) {
        if (!el.dataset.sType) return false;
        S.type = el.dataset.sType; sync(); return true;
      },
      input(el) {
        const w = bw();
        if (el.dataset.sLeft != null) { const b = S.basins[+el.dataset.sLeft]; b.pos = 'custom'; b.c = num(el.value) + w / 2; }
        else if (el.dataset.sRight != null) { const b = S.basins[+el.dataset.sRight]; b.pos = 'custom'; b.c = S.length - num(el.value) - w / 2; }
        else return false;
        // keep the opposite distance field in step without rebuilding the form
        const i = +(el.dataset.sLeft ?? el.dataset.sRight), b = S.basins[i];
        const other = el.dataset.sLeft != null ? $(`[data-s-right="${i}"]`) : $(`[data-s-left="${i}"]`);
        if (other) other.value = r1(el.dataset.sLeft != null ? S.length - b.c - w / 2 : b.c - w / 2);
        const sel = $(`[data-s-pos="${i}"]`); if (sel) sel.value = 'custom';
        return 'out';
      },
      change(el) {
        if (el.hasAttribute('data-s-len')) { S.length = +el.value; sync(); }
        else if (el.hasAttribute('data-s-faucet')) S.faucet = el.value;
        else if (el.dataset.sPos != null) { const b = S.basins[+el.dataset.sPos]; b.pos = el.value; sync(); }
        else if (el.dataset.sLeft != null || el.dataset.sRight != null) return 'all';
        else return false;
        return 'all';
      },
    };
  })();

  /* ================= table tops ================= */
  const table = (() => {
    const SHAPES = [['rect', 'مستطيل', 'Rectangle'], ['rounded', 'منحني الأطراف', 'Rounded corners'], ['oval', 'بيضاوي', 'Oval'], ['round', 'دائري', 'Round']];
    const SIZES = [[180, 90], [200, 100], [220, 110], [240, 110], [240, 120], [260, 120], [280, 120]];
    const S = { shape: 'rect', type: 'thick', size: 0, L: 0, W: 0, support: 'wood' };
    const types = () => (S.shape === 'rect'
      ? [['thick', 'مع خشب سماكة 5 سم', 'With wood, 5 cm thick look'], ['wood', 'مع خشب', 'With wood']]
      : [['wood', 'مع خشب', 'With wood']]);
    const dims = () => {
      if (S.shape === 'round') return [120, 120];
      if (S.L > 0 && S.W > 0) return [Math.max(S.L, S.W), Math.min(S.L, S.W)];
      return SIZES[S.size];
    };
    const shapeName = () => T(...SHAPES.find((s) => s[0] === S.shape).slice(1));
    const typeName = () => T(...types().find((t) => t[0] === S.type).slice(1));
    const area = () => {
      const [L, W] = dims();
      let a = S.shape === 'oval' || S.shape === 'round' ? (Math.PI * L * W) / 4 : L * W;
      if (S.type === 'thick') a += 2 * 4.5 * L + 2 * 4.5 * W;   // 4.5 cm edge strips all round
      return a / 10000;
    };
    function svgTop() {
      const [L, W] = dims(), fs = Math.max(8, L / 22), pad = fs * 3;
      let shape;
      if (S.shape === 'oval') shape = `<ellipse cx="${L / 2}" cy="${W / 2}" rx="${L / 2}" ry="${W / 2}"`;
      else if (S.shape === 'round') shape = `<circle cx="${L / 2}" cy="${W / 2}" r="${L / 2}"`;
      else shape = `<rect x="0" y="0" width="${L}" height="${W}" rx="${S.shape === 'rounded' ? Math.min(W * 0.18, 25) : 1.5}"`;
      const line = 'stroke="#7a6a5a" stroke-width="' + r2(fs / 14) + '"';
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-pad} ${-pad} ${L + pad * 2} ${W + pad * 2.2}" font-family="Tajawal,Tahoma,Arial,sans-serif" style="width:100%;height:auto;display:block;max-height:360px" role="img" aria-label="${T('رسم الطاولة', 'Table drawing')}">
        ${shape} fill="#efe7dc" stroke="#6d2023" stroke-width="${r2(fs / 7)}"/>
        ${S.type === 'thick' && S.shape === 'rect' ? `<rect x="4.5" y="4.5" width="${L - 9}" height="${W - 9}" fill="none" stroke="#6d2023" stroke-width="${r2(fs / 12)}" stroke-dasharray="${fs / 2} ${fs / 3}"/>` : ''}
        <line x1="0" y1="${-fs * 1.4}" x2="${L}" y2="${-fs * 1.4}" ${line}/><text x="${L / 2}" y="${-fs * 2}" font-size="${fs}" text-anchor="middle" fill="#4a3b2e">${T('الطول', 'Length')} ${L} ${T('سم', 'cm')}</text>
        <line x1="${L + fs * 1.4}" y1="0" x2="${L + fs * 1.4}" y2="${W}" ${line}/><text x="${L + fs * 2.3}" y="${W / 2}" font-size="${fs}" text-anchor="middle" fill="#4a3b2e" transform="rotate(-90 ${L + fs * 2.3} ${W / 2})">${T('العرض', 'Width')} ${W} ${T('سم', 'cm')}</text>
        <text x="${L / 2}" y="${W + fs * 1.9}" font-size="${fs * 0.8}" text-anchor="middle" fill="#8a7b6c">${esc(shapeName())} · ${esc(typeName())}</text>
      </svg>`;
    }
    return {
      service: 'table',
      title: () => T('حاسبة أسطح الطاولات', 'Table Top Calculator'),
      sub: () => T('اختر شكل الطاولة ونوعها ومقاسها، وشوف رسمها ومساحتها، ثم اطلب بنفس المقاسات.', 'Pick the table shape, type and size, see it drawn with its area, then order with the same measurements.'),
      form() {
        return `
          <div class="kc-label">${T('شكل التوب', 'Top shape')}</div>${chips(SHAPES, S.shape, 'data-t-shape')}
          ${S.shape === 'oval' ? `<p class="kc-hint">${T('البيضاوي: الطول والعرض هم أطول وأعرض نقطة فيه.', 'Oval: length and width are its longest and widest points.')}</p>` : ''}
          <div class="kc-label">${T('نوع التوب', 'Top type')}</div>${chips(types(), S.type, 'data-t-type')}
          <div class="kc-label">${T('ألواح الدعم', 'Support boards')}</div>${chips([['wood', 'ألواح خشب', 'Wood boards'], ['marmox', 'مارموكس', 'Marmox']], S.support, 'data-t-support')}
          ${S.shape === 'round' ? `<p class="kc-hint">${T('الطاولة الدائرية مقاسها 120 سم.', 'The round table is 120 cm.')}</p>` : `
            <div class="kc-row">${field(T('مقاس التوب', 'Top size'), select('data-t-size', SIZES.map(([l, w], i) => [i, `${l} × ${w} ${T('سم', 'cm')}`]), S.size))}</div>
            <div class="kc-row">
              ${field(T('مقاس خاص: الطول (اختياري)', 'Custom length (optional)'), numInput('data-t-l placeholder="190"', S.L || ''))}
              ${field(T('مقاس خاص: العرض (اختياري)', 'Custom width (optional)'), numInput('data-t-w placeholder="100"', S.W || ''))}
            </div>`}`;
      },
      lines: (t) => { const [L, W] = dims(); return PRICING.tableLines(t, { shape: S.shape, type: S.type, L, W }); },
      stone: (t) => PRICING.stoneLines(t, [[`رخام سطح الطاولة${S.type === 'thick' ? ' (مع حواف 4.5 سم)' : ''}`, 'Marble table top', area()]]),
      svg: svgTop,
      issues() {
        if (S.shape === 'round') return [];
        if ((S.L > 0) !== (S.W > 0)) return [T('للمقاس الخاص اكتب الطول والعرض الاثنين.', 'For a custom size, enter both length and width.')];
        const [L, W] = dims();
        if (!SIZES.some(([l, w]) => l >= L && w >= W)) return [T('التوب أكبر من أكبر مقاس (280 × 120 سم).', 'The top is bigger than the largest size (280 × 120 cm).')];
        return [];
      },
      sum() {
        const [L, W] = dims();
        return [[T('المقاس النهائي', 'Final size'), `${L} × ${W}${S.type === 'thick' ? ' × 4.5' : ''} ${T('سم', 'cm')}`], [T('المساحة', 'Area'), `${fmt(area())} ${T('م²', 'm²')}`]];
      },
      note: () => T('السعر أجور العمل فقط، والخامة (رخام أو بورسلان) حسب اختيارك.', 'The price is labour only; the material (marble or porcelain) is up to you.'),
      text() {
        const [L, W] = dims();
        return `مقاس الطاولة: ${shapeName()} · ${typeName()} · دعم ${S.support === 'wood' ? 'ألواح خشب' : 'مارموكس'}\nالمقاس: ${L} × ${W}${S.type === 'thick' ? ' × 4.5' : ''} سم · المساحة ${fmt(area())} م²`;
      },
      click(el) {
        if (el.dataset.tShape) { S.shape = el.dataset.tShape; if (!types().some((t) => t[0] === S.type)) S.type = types()[0][0]; }
        else if (el.dataset.tType) S.type = el.dataset.tType;
        else if (el.dataset.tSupport) S.support = el.dataset.tSupport;
        else return false;
        return true;
      },
      input(el) {
        if (el.hasAttribute('data-t-l')) S.L = num(el.value);
        else if (el.hasAttribute('data-t-w')) S.W = num(el.value);
        else return false;
        return 'out';
      },
      change(el) {
        if (!el.hasAttribute('data-t-size')) return false;
        S.size = +el.value; S.L = 0; S.W = 0; return 'all';
      },
    };
  })();

  /* ================= slab installation: porcelain (preset slab sizes) / marble (the customer types the slab size) ================= */
  function slabCalc(o) {
    const SLABS = o.slabs || [];
    const WASTE = 0.10;   // cutting allowance for the slab count only (the price uses the real area)
    const S = { slab: SLABS.length ? '120x240' : 'custom', cw: 0, cl: 0, rooms: [{ L: 4, W: 3 }] };
    const slabDims = () => (S.slab === 'custom' ? [S.cw, S.cl] : S.slab.split('x').map(Number));
    const area = () => S.rooms.reduce((a, r) => a + (r.L || 0) * (r.W || 0), 0);
    const slabs = () => { const [w, l] = slabDims(); return w > 0 && l > 0 ? Math.ceil((area() * (1 + WASTE)) / ((w * l) / 10000)) : 0; };
    function svgRooms() {
      const [sw, sl] = slabDims(), out = [];
      const maxL = Math.max(1, ...S.rooms.map((r) => r.L || 0)), gap = 0.6;
      let y = 0;
      const fs = Math.max(0.18, maxL / 22);
      S.rooms.forEach((r, i) => {
        if (!(r.L > 0 && r.W > 0)) return;
        out.push(`<rect x="0" y="${y}" width="${r.L}" height="${r.W}" fill="#efe7dc" stroke="#6d2023" stroke-width="${fs / 7}"/>`);
        if (sw > 0 && sl > 0) {   // slab grid, long side along the room length
          const a = sl / 100, b = sw / 100;
          for (let x = a; x < r.L - 0.001; x += a) out.push(`<line x1="${x}" y1="${y}" x2="${x}" y2="${y + r.W}" stroke="#b49f80" stroke-width="${fs / 16}"/>`);
          for (let yy = b; yy < r.W - 0.001; yy += b) out.push(`<line x1="0" y1="${y + yy}" x2="${r.L}" y2="${y + yy}" stroke="#b49f80" stroke-width="${fs / 16}"/>`);
        }
        out.push(`<text x="${r.L / 2}" y="${y + r.W / 2}" font-size="${fs}" text-anchor="middle" dominant-baseline="middle" fill="#4a3b2e" font-weight="700">${S.rooms.length > 1 ? T('مساحة', 'Area') + ' ' + (i + 1) + ' · ' : ''}${fmt(r.L)} × ${fmt(r.W)} ${T('م', 'm')}</text>`);
        y += r.W + gap;
      });
      if (!out.length) return '';
      const pad = fs * 1.2, vw = maxL + pad * 2, vh = y - gap + pad * 2.4;
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-pad} ${-pad} ${vw} ${vh}" font-family="Tajawal,Tahoma,Arial,sans-serif" style="width:100%;height:auto;display:block;max-height:360px" role="img" aria-label="${T('رسم المساحة', 'Area drawing')}">${out.join('')}
        <text x="${maxL / 2}" y="${y - gap + fs * 1.4}" font-size="${fs * 0.75}" text-anchor="middle" fill="#8a7b6c">${T(`الخطوط = ${o.countAr}`, 'Lines = ' + o.pieceEn.toLowerCase() + 's')} ${sw}×${sl} ${T('سم', 'cm')}</text></svg>`;
    }
    return {
      service: o.id,
      title: o.title,
      sub: o.sub,
      form() {
        const rooms = S.rooms.map((r, i) => `
          <div class="kc-cut"><div class="kc-cut__head"><b>${T('المكان', 'Space')}${S.rooms.length > 1 ? ' ' + (i + 1) : ''}</b>
            ${S.rooms.length > 1 ? `<button type="button" class="kc-x" data-p-rmroom="${i}" aria-label="${T('حذف', 'Remove')}">×</button>` : ''}</div>
            <div class="kc-cut__grid">
              ${field(T('الطول (متر)', 'Length (m)'), numInput(`data-p-room="${i}" data-f="L"`, r.L))}
              ${field(T('العرض (متر)', 'Width (m)'), numInput(`data-p-room="${i}" data-f="W"`, r.W))}
            </div></div>`).join('');
        return `
          <div class="kc-label">${T(`مقاس ${o.pieceAr}`, `${o.pieceEn} size`)}</div>
          ${SLABS.length ? chips([...SLABS.map(([w, l]) => [`${w}x${l}`, `${w} × ${l}`, `${w} × ${l}`]), ['custom', 'مقاس آخر', 'Other size']], S.slab, 'data-p-slab') : ''}
          ${S.slab === 'custom' ? `<div class="kc-row">
            ${field(T(`عرض ${o.pieceAr} (سم)`, `${o.pieceEn} width (cm)`), numInput('data-p-cw', S.cw))}
            ${field(T(`طول ${o.pieceAr} (سم)`, `${o.pieceEn} length (cm)`), numInput('data-p-cl', S.cl))}</div>` : ''}
          <div class="kc-label">${T('المكان', 'The space')}</div>${rooms}
          <button type="button" class="kc-add" data-p-addroom>+ ${T('مساحة ثانية', 'Another area')}</button>`;
      },
      lines: (t) => PRICING.simpleLines(t, o.id, area(), 'm2', `تركيب ${o.nameAr}`, `${o.nameAr === 'رخام' ? 'Marble' : 'Porcelain'} installation`),
      svg: svgRooms,
      issues() {
        const [w, l] = slabDims(), out = [];
        if (!(w > 0 && l > 0)) out.push(T(`اكتب عرض وطول ${o.pieceAr} بالسنتيمتر.`, `Enter the ${o.pieceEn.toLowerCase()} width and length in cm.`));
        if (!(area() > 0)) out.push(T('اكتب طول وعرض المكان بالمتر.', 'Enter the length and width of the space in metres.'));
        return out;
      },
      sum: () => [[T('المساحة', 'Area'), `${fmt(area())} ${T('م²', 'm²')}`], [T(`عدد ${o.countAr} تقريباً`, o.pieceEn + 's (approx.)'), slabs() ? `${slabs()} ${T(o.unitAr, o.pieceEn.toLowerCase() + 's')}` : '—']],
      note: () => T(`عدد ${o.countAr} فيه زيادة 10% للقص. السعر النهائي يتأكد بعد رفع المقاسات في الموقع.`, 'The ' + o.pieceEn.toLowerCase() + ' count includes 10% for cutting. The final price is confirmed after measuring on site.'),
      text() {
        const [w, l] = slabDims();
        const lines = [`تركيب ألواح ${o.nameAr} — مقاس ${o.pieceAr} ${w}×${l} سم`];
        S.rooms.forEach((r, i) => { if (r.L > 0 && r.W > 0) lines.push(`   ${S.rooms.length > 1 ? 'مساحة ' + (i + 1) : 'المكان'}: ${fmt(r.L)} × ${fmt(r.W)} م = ${fmt(r.L * r.W)} م²`); });
        lines.push(`المساحة الإجمالية: ${fmt(area())} م² · عدد ${o.countAr} تقريباً ${slabs()}`);
        return lines.join('\n');
      },
      click(el) {
        if (el.dataset.pSlab) S.slab = el.dataset.pSlab;
        else if (el.hasAttribute('data-p-addroom')) S.rooms.push({ L: null, W: null });
        else if (el.dataset.pRmroom) S.rooms.splice(+el.dataset.pRmroom, 1);
        else return false;
        return true;
      },
      input(el) {
        if (el.dataset.pRoom != null) S.rooms[+el.dataset.pRoom][el.dataset.f] = num(el.value);
        else if (el.hasAttribute('data-p-cw')) S.cw = num(el.value);
        else if (el.hasAttribute('data-p-cl')) S.cl = num(el.value);
        else return false;
        return 'out';
      },
      change: () => false,
    };
  }
  const porcelain = slabCalc({
    id: 'porcelain', nameAr: 'بورسلان', pieceAr: 'اللوح', pieceEn: 'Slab', countAr: 'الألواح', unitAr: 'لوح',
    slabs: [[60, 60], [60, 120], [80, 80], [80, 160], [100, 100], [120, 120], [120, 240], [120, 260], [120, 280], [160, 320]],
    title: () => T('حاسبة تركيب ألواح البورسلان', 'Porcelain Slab Installation Calculator'),
    sub: () => T('اختر مقاس اللوح، واكتب طول وعرض المكان بالمتر، وشوف المساحة وعدد الألواح والسعر.', 'Pick the slab size, enter the length and width of the space in metres, and see the area, slab count and price.'),
  });
  // marble: no preset sizes, the customer types the tile size
  const marble = slabCalc({
    id: 'marble', nameAr: 'رخام', pieceAr: 'البلاطة', pieceEn: 'Tile', countAr: 'البلاطات', unitAr: 'بلاطة',
    title: () => T('حاسبة تركيب ألواح الرخام', 'Marble Installation Calculator'),
    sub: () => T('اكتب مقاس البلاطة بالسنتيمتر، وطول وعرض المكان بالمتر، وشوف المساحة وعدد البلاطات والسعر.', 'Enter the tile size in cm and the length and width of the space in metres, and see the area, tile count and price.'),
  });

  // the site's "porcelain & marble" card: one calculator, the material picked at the top.
  // the request is always the merged service (porcelain); the material goes in the notes text
  const slabs = (() => {
    let m = 'porcelain';
    const c = () => (m === 'marble' ? marble : porcelain);
    return {
      service: 'porcelain',
      title: () => T('حاسبة تركيب ألواح البورسلان والرخام', 'Porcelain & Marble Installation Calculator'),
      sub: () => (m === 'marble'
        ? T('اكتب مقاس البلاطة بالسنتيمتر، وطول وعرض المكان بالمتر، وشوف المساحة وعدد البلاطات والسعر.', 'Enter the tile size in cm and the size of the space in metres, and see the area, tile count and price.')
        : T('اختر مقاس اللوح، واكتب طول وعرض المكان بالمتر، وشوف المساحة وعدد الألواح والسعر.', 'Pick the slab size, enter the size of the space in metres, and see the area, slab count and price.')),
      form: () => `<div class="kc-label">${T('الخامة', 'Material')}</div>${chips([['porcelain', 'بورسلان', 'Porcelain'], ['marble', 'رخام', 'Marble']], m, 'data-p-mat')}${c().form()}`,
      lines: (t) => c().lines(t),
      svg: () => c().svg(),
      issues: () => c().issues(),
      sum: () => c().sum(),
      note: () => c().note(),
      text: () => c().text(),
      click(el) { if (el.dataset.pMat) { m = el.dataset.pMat; return true; } return c().click(el); },
      input: (el) => c().input(el),
      change: (el) => c().change(el),
    };
  })();

  /* ================= any other product: one price per unit (m² / linear m / piece) ================= */
  function generic(p) {
    const S = { rooms: [{ L: null, W: null }], len: 0, qty: 1 };
    const unitTxt = () => (EN() ? PRICING.UNIT_EN[p.unit] : PRICING.UNITS[p.unit]);
    const qty = () => (p.unit === 'm2' ? S.rooms.reduce((a, r) => a + (r.L || 0) * (r.W || 0), 0) : p.unit === 'lm' ? S.len : S.qty);
    return {
      service: p.id,
      title: () => (EN() ? p.en || p.name : p.name),
      sub: () => T(`السعر حسب ${PRICING.UNITS[p.unit]}.`, `Priced per ${PRICING.UNIT_EN[p.unit]}.`),
      form() {
        if (p.unit === 'lm') return `<div class="kc-row">${field(T('الطول (متر)', 'Length (m)'), numInput('data-g-len', S.len))}</div>`;
        if (p.unit === 'pc') return `<div class="kc-row">${field(T('العدد', 'Quantity'), numInput('data-g-qty step="1"', S.qty))}</div>`;
        return `${S.rooms.map((r, i) => `
          <div class="kc-cut"><div class="kc-cut__head"><b>${T('المساحة', 'Area')}${S.rooms.length > 1 ? ' ' + (i + 1) : ''}</b>
            ${S.rooms.length > 1 ? `<button type="button" class="kc-x" data-g-rm="${i}" aria-label="${T('حذف', 'Remove')}">×</button>` : ''}</div>
            <div class="kc-cut__grid">${field(T('الطول (متر)', 'Length (m)'), numInput(`data-g-room="${i}" data-f="L"`, r.L))}${field(T('العرض (متر)', 'Width (m)'), numInput(`data-g-room="${i}" data-f="W"`, r.W))}</div></div>`).join('')}
          <button type="button" class="kc-add" data-g-add>+ ${T('مساحة ثانية', 'Another area')}</button>`;
      },
      lines: (t) => PRICING.simpleLines(t, p.id, qty(), p.unit, p.name, p.en),
      svg: () => '',
      issues: () => (qty() > 0 ? [] : [T('اكتب الكمية.', 'Enter the quantity.')]),
      sum: () => [[T('الكمية', 'Quantity'), `${fmt(qty())} ${unitTxt()}`]],
      note: () => '',
      text: () => `${p.name}: ${fmt(qty())} ${PRICING.UNITS[p.unit]}`,
      click(el) {
        if (el.hasAttribute('data-g-add')) S.rooms.push({ L: null, W: null });
        else if (el.dataset.gRm) S.rooms.splice(+el.dataset.gRm, 1);
        else return false;
        return true;
      },
      input(el) {
        if (el.hasAttribute('data-g-len')) S.len = num(el.value);
        else if (el.hasAttribute('data-g-qty')) S.qty = num(el.value);
        else if (el.dataset.gRoom != null) S.rooms[+el.dataset.gRoom][el.dataset.f] = num(el.value);
        else return false;
        return 'out';
      },
      change: () => false,
    };
  }

  /* ================= area + type: flooring (parquet / carpet / LVT / vinyl …) and grass (field / garden / wall) =================
     room areas, price per m² by type (PRICING.TYPED) */
  function areaTypeCalc(o) {
    const WASTE = 0.10;   // extra material for cutting (quantity only; the price uses the real area)
    const TYPES = PRICING.TYPED[o.id].types;
    const S = { type: TYPES[0][0], rooms: [{ L: 4, W: 3 }] };
    const typeName = (en) => { const x = TYPES.find((t) => t[0] === S.type); return x ? x[en ? 2 : 1] : ''; };
    const area = () => S.rooms.reduce((a, r) => a + (r.L || 0) * (r.W || 0), 0);
    function svgRooms() {
      const out = [], maxL = Math.max(1, ...S.rooms.map((r) => r.L || 0)), gap = 0.6, fs = Math.max(0.18, maxL / 22);
      let y = 0;
      S.rooms.forEach((r, i) => {
        if (!(r.L > 0 && r.W > 0)) return;
        out.push(`<rect x="0" y="${y}" width="${r.L}" height="${r.W}" fill="${o.fill || '#efe7dc'}" stroke="#6d2023" stroke-width="${fs / 7}"/>`);
        // light texture: planks for parquet / LVT / vinyl, none for carpet; grass is green
        if (o.planks && S.type !== 'carpet') for (let yy = 0.2; yy < r.W - 0.001; yy += 0.2) out.push(`<line x1="0" y1="${y + yy}" x2="${r.L}" y2="${y + yy}" stroke="#c9b79c" stroke-width="${fs / 20}"/>`);
        out.push(`<text x="${r.L / 2}" y="${y + r.W / 2}" font-size="${fs}" text-anchor="middle" dominant-baseline="middle" fill="#4a3b2e" font-weight="700">${S.rooms.length > 1 ? T('مساحة', 'Area') + ' ' + (i + 1) + ' · ' : ''}${fmt(r.L)} × ${fmt(r.W)} ${T('م', 'm')}</text>`);
        y += r.W + gap;
      });
      if (!out.length) return '';
      const pad = fs * 1.2;
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-pad} ${-pad} ${maxL + pad * 2} ${y - gap + pad * 2}" font-family="Tajawal,Tahoma,Arial,sans-serif" style="width:100%;height:auto;display:block;max-height:360px" role="img" aria-label="${T('رسم المساحة', 'Area drawing')}">${out.join('')}</svg>`;
    }
    return {
      service: o.id,
      title: o.title,
      sub: o.sub,
      form() {
        const rooms = S.rooms.map((r, i) => `
          <div class="kc-cut"><div class="kc-cut__head"><b>${T('المكان', 'Space')}${S.rooms.length > 1 ? ' ' + (i + 1) : ''}</b>
            ${S.rooms.length > 1 ? `<button type="button" class="kc-x" data-f-rmroom="${i}" aria-label="${T('حذف', 'Remove')}">×</button>` : ''}</div>
            <div class="kc-cut__grid">
              ${field(T('الطول (متر)', 'Length (m)'), numInput(`data-f-room="${i}" data-f="L"`, r.L))}
              ${field(T('العرض (متر)', 'Width (m)'), numInput(`data-f-room="${i}" data-f="W"`, r.W))}
            </div></div>`).join('');
        return `
          <div class="kc-label">${T(o.typeAr, o.typeEn)}</div>${chips(TYPES, S.type, 'data-f-type')}
          <div class="kc-label">${T('المكان', 'The space')}</div>${rooms}
          <button type="button" class="kc-add" data-f-addroom>+ ${T('مساحة ثانية', 'Another area')}</button>`;
      },
      lines: (t) => PRICING.typedLines(t, o.id, S.type, area(), typeName(false), typeName(true)),
      svg: svgRooms,
      issues: () => (area() > 0 ? [] : [T('اكتب طول وعرض المكان بالمتر.', 'Enter the length and width of the space in metres.')]),
      sum: () => [[T(o.typeAr, o.typeEn), typeName(EN())], [T('المساحة', 'Area'), `${fmt(area())} ${T('م²', 'm²')}`],
        [T('الكمية مع زيادة القص', 'Quantity incl. cutting'), `${fmt(Math.ceil(area() * (1 + WASTE) * 10) / 10)} ${T('م²', 'm²')}`]],
      note: () => T('الكمية فيها زيادة 10% للقص. السعر النهائي يتأكد بعد رفع المقاسات في الموقع.', 'The quantity includes 10% for cutting. The final price is confirmed after measuring on site.'),
      text() {
        const lines = [`${o.textAr}: ${typeName(false)}`];
        S.rooms.forEach((r, i) => { if (r.L > 0 && r.W > 0) lines.push(`   ${S.rooms.length > 1 ? 'مساحة ' + (i + 1) : 'المكان'}: ${fmt(r.L)} × ${fmt(r.W)} م = ${fmt(r.L * r.W)} م²`); });
        lines.push(`المساحة الإجمالية: ${fmt(area())} م²`);
        return lines.join('\n');
      },
      click(el) {
        if (el.dataset.fType) S.type = el.dataset.fType;
        else if (el.hasAttribute('data-f-addroom')) S.rooms.push({ L: null, W: null });
        else if (el.dataset.fRmroom) S.rooms.splice(+el.dataset.fRmroom, 1);
        else return false;
        return true;
      },
      input(el) {
        if (el.dataset.fRoom == null) return false;
        S.rooms[+el.dataset.fRoom][el.dataset.f] = num(el.value);
        return 'out';
      },
      change: () => false,
    };
  }
  const floor = areaTypeCalc({
    id: 'carpet', planks: true, typeAr: 'نوع الأرضية', typeEn: 'Flooring type', textAr: 'تركيب أرضيات',
    title: () => T('حاسبة تركيب الأرضيات الداخلية', 'Indoor Flooring Calculator'),
    sub: () => T('اختر نوع الأرضية، واكتب طول وعرض المكان بالمتر، وشوف المساحة والكمية والسعر.', 'Pick the flooring type, enter the length and width of the space in metres, and see the area, quantity and price.'),
  });
  const grass = areaTypeCalc({
    id: 'grass', fill: '#cfe3b8', typeAr: 'نوع العشب', typeEn: 'Grass type', textAr: 'تركيب عشب',
    title: () => T('حاسبة تركيب العشب', 'Grass Installation Calculator'),
    sub: () => T('اختر نوع العشب، واكتب طول وعرض المكان (أو الجدار) بالمتر، وشوف المساحة والكمية والسعر.', 'Pick the grass type, enter the length and width of the area (or wall) in metres, and see the area, quantity and price.'),
  });

  // the site's "sinks, kitchen countertops & table tops" card: one calculator, the type picked at the top.
  // the request ticks the service of the type picked (sink / kitchen / table)
  // material for sinks / countertops / table tops: porcelain = the labour prices, marble = price per m² of marble
  const MAT = { v: 'porcelain' };
  const matChips = () => `<div class="kc-label">${T('الخامة', 'Material')}</div>${chips([['porcelain', 'بورسلان', 'Porcelain'], ['marble', 'رخام', 'Marble']], MAT.v, 'data-top-mat')}`;
  const matLines = (calc, t) => (MAT.v === 'marble' ? calc.stone(t) : calc.lines(t));
  const matText = (calc) => `الخامة: ${MAT.v === 'marble' ? 'رخام' : 'بورسلان'}\n${calc.text()}`;
  const matNote = (calc) => (MAT.v === 'marble'
    ? T('الرخام بينحسب بالمتر المربع حسب مساحة القطع. السعر النهائي يتأكد بعد رفع المقاسات في الموقع.', 'Marble is priced per m² of the pieces. The final price is confirmed after measuring on site.')
    : calc.note());
  const matClick = (el) => { if (!el.dataset.topMat) return false; MAT.v = el.dataset.topMat; return true; };
  // admin page: sink and table alone, with the same material choice
  const withMat = (calc) => ({ ...calc, form: () => matChips() + calc.form(), lines: (t) => matLines(calc, t), text: () => matText(calc), note: () => matNote(calc),
    click: (el) => matClick(el) || calc.click(el) });

  const tops = (() => {
    let m = 'kitchen';
    const ALL = { sink, kitchen, table };
    const c = () => ALL[m];
    return {
      get service() { return c().service; },
      title: () => T('حاسبة المغاسل وأسطح المطابخ والطاولات', 'Sinks, Countertops & Table Tops Calculator'),
      sub: () => c().sub(),
      form: () => `<div class="kc-label">${T('شو بدك تفصّل؟', 'What are you ordering?')}</div>${chips([['sink', 'مغسلة', 'Sink'], ['kitchen', 'سطح مطبخ', 'Kitchen countertop'], ['table', 'سطح طاولة', 'Table top']], m, 'data-top-type')}${matChips()}${c().form()}`,
      lines: (t) => matLines(c(), t),
      svg: () => c().svg(),
      issues: () => c().issues(),
      sum: () => c().sum(),
      note: () => matNote(c()),
      text: () => matText(c()),
      click(el) { if (el.dataset.topType) { m = el.dataset.topType; return true; } return matClick(el) || c().click(el); },
      input: (el) => c().input(el),
      change: (el) => c().change(el),
    };
  })();

  /* ================= glass & mirrors — same inputs and prices as the Makarem glass calculator =================
     partition = fixed panels only; hinged / sliding = a shower (straight / L / U) of fixed panels + doors of that kind;
     mirrors = width × height. Each piece is priced per m² (PRICING.GLASS, sale doc "glass"). Drawing: glass-plan.js */
  const glass = (() => {
    const G = PRICING.GLASS;
    const MODES = [['partition', 'بارتشن شاور', 'Shower partition'], ['hinged', 'أبواب مفصلات', 'Hinged doors'], ['sliding', 'أبواب سحاب', 'Sliding doors'],
      ['rect', 'مراية مستطيل / مربع', 'Rectangular / square mirror'], ['round', 'مراية دائري / بيضاوي', 'Round / oval mirror']];
    const ACC = [['فضي', 'فضي', 'Silver'], ['أسود', 'أسود', 'Black'], ['ذهبي', 'ذهبي', 'Gold']];
    const SHAPES = [['straight', 'مستقيم بين جدارين', 'Straight, wall to wall'], ['L', 'زاوية L', 'L corner'], ['U', 'حرف U', 'U shape']];
    const SIDES = { straight: [['front', 'الواجهة', 'Front']], L: [['front', 'الواجهة', 'Front'], ['left', 'الجنب اليسار', 'Left side'], ['right', 'الجنب اليمين', 'Right side']] };
    SIDES.U = SIDES.L;
    const WHAT = { partition: ['بارتشن شاور', 'Shower partition'], hinged: ['شاور أبواب مفصلات', 'Shower with hinged doors'], sliding: ['شاور أبواب سحاب', 'Shower with sliding doors'] };
    const S = { mode: 'partition', colour: 0, acc: '', shape: 'straight', height: 200, panels: [{ w: 90 }],
      pieces: [{ t: 'fixed', w: 70, side: 'front' }, { t: 'hinged', w: 60, side: 'front' }], mw: 80, mh: 100, qty: 1 };
    const isMirror = () => S.mode === 'rect' || S.mode === 'round';
    const isDoor = () => S.mode === 'hinged' || S.mode === 'sliding';
    const list = () => (isDoor() ? S.pieces : S.panels);
    const colourName = (en) => G.colours[S.colour][en ? 1 : 0];
    const sideName = (k, en) => ((SIDES[S.shape].find((x) => x[0] === k) || [])[en ? 2 : 1] || '');
    const qty = () => Math.max(1, Math.floor(S.qty) || 1);
    const plan = () => (isMirror() ? { kind: 'glass', mirror: S.mode, w: S.mw || 0, h: S.mh || 0 }
      : { kind: 'glass', shape: isDoor() ? S.shape : 'flat', height: S.height || 200, colour: colourName(false), acc: S.acc,
        pieces: list().map((p) => ({ t: isDoor() ? p.t : 'fixed', w: p.w || 0, side: isDoor() ? p.side : 'front' })) });
    // the priced pieces: [{ g, colour, label, en, m2 }] (m2 × quantity)
    function pieces() {
      const q = qty(), times = q > 1 ? ` × ${q}` : '';
      if (isMirror()) {
        const [ar, en] = G.mirror[S.mode];
        return [{ g: S.mode, colour: 0, label: `${ar} ${fmt(S.mw)}×${fmt(S.mh)} سم${times}`, en: `${en} ${fmt(S.mw)}×${fmt(S.mh)} cm${times}`,
          m2: (((S.mw || 0) * (S.mh || 0)) / 10000) * q }];
      }
      const H = S.height || 0, many = list().length > 1;
      return list().map((p, i) => {
        const t = isDoor() ? p.t : 'fixed', g = t === 'fixed' ? ((p.w || 0) <= G.smallMax ? 'small' : 'big') : t;
        const side = isDoor() && S.shape !== 'straight' ? p.side : '';
        const tail = (en) => `${fmt(p.w)}×${fmt(H)} ${en ? 'cm' : 'سم'}${side ? ' · ' + sideName(side, en) : ''}${times}`;
        const no = many ? `${i + 1}. ` : '';
        return { g, colour: S.colour, label: `${no}${G.groups[g][0]} ${tail(false)}`, en: `${no}${G.groups[g][1]} ${tail(true)}`, m2: (((p.w || 0) * H) / 10000) * q };
      });
    }
    const area = () => pieces().reduce((a, x) => a + x.m2, 0);
    function issues() {
      if (isMirror()) return S.mw > 0 && S.mh > 0 ? [] : [T('اكتب عرض وارتفاع المراية بالسم.', 'Enter the mirror width and height in cm.')];
      const out = [];
      if (!S.acc) out.push(T('اختار لون الأكسسوارات.', 'Pick the fittings colour.'));
      if (!(S.height > 0)) out.push(isDoor() ? T('اكتب ارتفاع الشاور.', 'Enter the shower height.') : T('اكتب ارتفاع البارتشن.', 'Enter the partition height.'));
      list().forEach((p, i) => {
        if (!(p.w > 0)) out.push(list().length > 1 ? T(`اكتب عرض القطعة ${i + 1}.`, `Enter the width of piece ${i + 1}.`) : T('اكتب عرض اللوح.', 'Enter the panel width.'));
      });
      return out;
    }
    // advice only (doesn't stop the order): a fixed panel wider than 100 cm, height outside 200–300 cm
    const warns = () => (isMirror() || !window.glassPlanIssues ? [] : window.glassPlanIssues(plan()).filter((t) => /أعرض|الارتفاع بالجدول/.test(t)));
    const shapeName = (en) => (SHAPES.find((x) => x[0] === S.shape) || [])[en ? 2 : 1];
    const what = (en) => (isMirror() ? G.mirror[S.mode][en ? 1 : 0] : WHAT[S.mode][en ? 1 : 0] + (isDoor() ? ` (${shapeName(en)})` : ''));
    const accName = () => (S.acc ? T(S.acc, (ACC.find((a) => a[0] === S.acc) || [])[2]) : '—');
    return {
      service: 'glass',
      title: () => T('حاسبة الزجاج والمرايا', 'Glass & Mirrors Calculator'),
      sub: () => T('اختر النوع واللون، واكتب المقاسات بالسم، وشوف الرسم والسعر بالمتر المربع، ثم اطلب بنفس المقاسات.',
        'Pick the type and colour, enter the sizes in cm, and see the drawing and the price per m², then order with the same sizes.'),
      form() {
        let h = `<div class="kc-label">${T('النوع', 'Type')}</div>${chips(MODES, S.mode, 'data-gl-mode')}`;
        if (isMirror()) {
          const how = S.mode === 'round'
            ? T('الدائري والبيضاوي بينحسب بالمتر المربع على مقاس المربع اللي بيطلع منه: العرض × الارتفاع.', 'Round and oval mirrors are priced per m² of the square they are cut from: width × height.')
            : T('المراية بتنحسب بالمتر المربع: العرض × الارتفاع.', 'The mirror is priced per m²: width × height.');
          h += `<div class="kc-label">${T('مقاس المراية', 'Mirror size')}</div>
            <div class="kc-cut__grid">${field(T('العرض (سم)', 'Width (cm)'), numInput('data-gl-mw', S.mw))}${field(T('الارتفاع (سم)', 'Height (cm)'), numInput('data-gl-mh', S.mh))}</div>
            <p class="kc-hint">${how} ${T('مراية 6 ملم غارديان أمريكي.', '6 mm Guardian (USA) mirror.')}</p>`;
        } else {
          const colours = G.colours.map((c, i) => [String(i), c[0], c[1]]).filter((_, i) => !G.off.includes(i));
          const sides = SIDES[S.shape], one = !isDoor() || sides.length === 1;
          const types = [['fixed', T('ثابت', 'Fixed')], [S.mode, isDoor() ? T(G.groups[S.mode][0], G.groups[S.mode][1]) : '']];
          const word = isDoor() ? T('القطعة', 'Piece') : T('اللوح', 'Panel');
          const rows = list().map((p, i) => `
            <div class="kc-cut"><div class="kc-cut__head"><b>${word} ${i + 1}</b>
              ${list().length > 1 ? `<button type="button" class="kc-x" data-gl-rm="${i}" aria-label="${T('حذف', 'Remove')}">×</button>` : ''}</div>
              <div class="kc-cut__grid">
                ${isDoor() ? field(T('النوع', 'Type'), select(`data-gl-t="${i}"`, types, p.t)) : ''}
                ${field(T('العرض (سم)', 'Width (cm)'), numInput(`data-gl-w="${i}"`, p.w))}
                ${one ? '' : field(T('المكان', 'Position'), select(`data-gl-side="${i}"`, sides.map((x) => [x[0], T(x[1], x[2])]), p.side))}
              </div></div>`).join('');
          const hint = (isDoor()
            ? T(`كل قطعة بتنحسب بمساحتها (العرض × الارتفاع) بسعر المتر تبع نوعها، والباب بسعر متر ${S.mode === 'hinged' ? 'أبواب المفصلات' : 'أبواب السحاب'}. قطع الجنب بتنكتب من الزاوية لعند الجدار. `,
              'Each piece is priced by its area (width × height) at its type’s price per m². Side pieces are measured from the corner to the wall. ')
            : T('البارتشن زجاج ثابت بس، كل لوح بينحسب بمساحته (العرض × الارتفاع). ', 'A partition is fixed glass only; each panel is priced by its area (width × height). '))
            + T('الثابت لحد 75 سم بياخد سعر عرض 60–70، والأعرض بياخد سعر 80–100.', 'A fixed panel up to 75 cm takes the 60–70 cm price; wider takes the 80–100 cm price.');
          h += `<div class="kc-label">${T('لون الزجاج (10 ملم)', 'Glass colour (10 mm)')}</div>${chips(colours, String(S.colour), 'data-gl-col')}
            <div class="kc-label">${T('لون الأكسسوارات', 'Fittings colour')} *</div>${chips(ACC, S.acc, 'data-gl-acc')}
            ${isDoor() ? `<div class="kc-label">${T('شكل الشاور', 'Shower shape')}</div>${chips(SHAPES, S.shape, 'data-gl-shape')}` : ''}
            ${field(T('الارتفاع (سم)', 'Height (cm)'), numInput('data-gl-h', S.height))}
            <div class="kc-label">${isDoor() ? T('القطع', 'Pieces') : T('الألواح', 'Panels')}</div>${rows}
            ${list().length < 12 ? `<button type="button" class="kc-add" data-gl-add>+ ${word}</button>` : ''}
            <p class="kc-hint">${hint}</p>`;
        }
        const qLabel = isMirror() ? T('عدد المرايات', 'Number of mirrors')
          : S.mode === 'partition' ? T('عدد البارتشنات (بنفس المقاس)', 'Number of partitions (same size)') : T('عدد الشاورات (بنفس المقاس)', 'Number of showers (same size)');
        return h + field(qLabel, `<input class="input" type="number" inputmode="numeric" min="1" step="1" data-gl-qty value="${qty()}">`);
      },
      lines: (t) => (issues().length ? null : PRICING.glassLines(t, pieces())),
      svg: () => (window.glassPlanSvg ? window.glassPlanSvg(plan()) : ''),
      issues,
      sum() {
        const out = [[T('النوع', 'Type'), what(EN())]];
        if (!isMirror()) out.push([T('الزجاج', 'Glass'), `${T(colourName(false), colourName(true))} 10 ${T('ملم', 'mm')}`], [T('الأكسسوارات', 'Fittings'), accName()],
          [T('الارتفاع', 'Height'), `${fmt(S.height)} ${T('سم', 'cm')}`]);
        out.push([T('المساحة', 'Area'), `${fmt(area())} ${T('م²', 'm²')}`], [T('الكمية', 'Quantity'), String(qty())]);
        return out;
      },
      note: () => [...warns().map((w) => '⚠️ ' + w), T(G.service[0], G.service[1]) + '.', T('السعر النهائي يتأكد بعد رفع المقاسات في الموقع.', 'The final price is confirmed after measuring on site.')].join(' '),
      text() {
        const head = isMirror() ? `زجاج ومرايا: ${G.mirror[S.mode][0]} 6 ملم غارديان أمريكي`
          : `زجاج ومرايا: ${what(false)} – زجاج ${colourName(false)} 10 ملم، أكسسوارات ${S.acc}، الارتفاع ${fmt(S.height)} سم`;
        return [head, window.glassPlanText ? window.glassPlanText(plan()) : '', `الكمية: ${qty()}`, `المساحة الإجمالية: ${fmt(area())} م²`, G.service[0]].filter(Boolean).join('\n');
      },
      click(el) {
        const d = el.dataset;
        if (d.glMode) { S.mode = d.glMode; if (isDoor()) S.pieces.forEach((p) => { if (p.t !== 'fixed') p.t = S.mode; }); }
        else if (d.glCol != null) S.colour = +d.glCol;
        else if (d.glAcc) S.acc = d.glAcc;
        else if (d.glShape) { S.shape = d.glShape; S.pieces.forEach((p) => { if (!SIDES[S.shape].some((x) => x[0] === p.side)) p.side = 'front'; }); }
        else if (el.hasAttribute('data-gl-add')) { if (list().length < 12) list().push(isDoor() ? { t: 'fixed', w: null, side: 'front' } : { w: null }); }
        else if (d.glRm != null) { if (list().length > 1) list().splice(+d.glRm, 1); }
        else return false;
        return true;
      },
      input(el) {
        const d = el.dataset, v = num(el.value);
        if (d.glW != null) { const p = list()[+d.glW]; if (p) p.w = v; }
        else if (el.hasAttribute('data-gl-h')) S.height = v;
        else if (el.hasAttribute('data-gl-mw')) S.mw = v;
        else if (el.hasAttribute('data-gl-mh')) S.mh = v;
        else if (el.hasAttribute('data-gl-qty')) S.qty = v;
        else return false;
        return 'out';
      },
      change(el) {
        const d = el.dataset;
        if (d.glT != null) { const p = S.pieces[+d.glT]; if (p) p.t = el.value; return 'out'; }
        if (d.glSide != null) { const p = S.pieces[+d.glSide]; if (p) p.side = el.value; return 'out'; }
        return false;
      },
    };
  })();

  /* ================= mosaic — same as the Makarem calculator: 30×30 cm sheets, labour per sheet by pattern =================
     the customer gives the area (length × width in metres → sheets) or the number of sheets straight away */
  const mosaic = (() => {
    const M = PRICING.MOSAIC, SHEET = (M.size * M.size) / 10000;
    const S = { type: M.types[0][0], by: 'area', rooms: [{ L: 2, W: 1.5 }], sheets: 20 };
    const ty = () => M.types.find((t) => t[0] === S.type) || M.types[0];
    const area = () => S.rooms.reduce((a, r) => a + (r.L || 0) * (r.W || 0), 0);
    const sheets = () => (S.by === 'area' ? Math.ceil(area() / SHEET - 1e-9) : Math.max(0, Math.floor(S.sheets) || 0));
    const pic = (t) => `assets/img/mosaic/${t[0]}.${t[3]}`;
    function svg() {
      // a 30×30 sheet of the pattern picked, next to the count
      const n = sheets();
      if (!n) return '';
      return `<div class="mz-prev"><img src="${pic(ty())}" alt=""><div><b>${n}</b><span>${T('حبة 30×30 سم', 'sheets of 30×30 cm')}</span><small>${fmt(n * SHEET)} ${T('م²', 'm²')}</small></div></div>`;
    }
    return {
      service: 'mosaic',
      title: () => T('حاسبة تفصيل الموزاييك', 'Mosaic Calculator'),
      sub: () => T('اختر شكل الموزاييك، واكتب المساحة أو عدد الحبات، وشوف السعر. الحبة 30×30 سم.', 'Pick the mosaic pattern, enter the area or the number of sheets, and see the price. Each sheet is 30×30 cm.'),
      form() {
        const tiles = M.types.map((t) => `<button type="button" class="mz-tile ${S.type === t[0] ? 'on' : ''}" data-mz-type="${t[0]}"><img src="${pic(t)}" alt="" loading="lazy"><span>${T(t[1], t[2])}</span></button>`).join('');
        let h = `<div class="kc-label">${T('شكل الموزاييك', 'Mosaic pattern')}</div><div class="mz-tiles">${tiles}</div>
          <div class="kc-label">${T('الكمية', 'Quantity')}</div>${chips([['area', 'بالمساحة', 'By area'], ['sheets', 'بعدد الحبات', 'By sheets']], S.by, 'data-mz-by')}`;
        if (S.by === 'area') {
          h += S.rooms.map((r, i) => `
            <div class="kc-cut"><div class="kc-cut__head"><b>${T('المساحة', 'Area')}${S.rooms.length > 1 ? ' ' + (i + 1) : ''}</b>
              ${S.rooms.length > 1 ? `<button type="button" class="kc-x" data-mz-rm="${i}" aria-label="${T('حذف', 'Remove')}">×</button>` : ''}</div>
              <div class="kc-cut__grid">${field(T('الطول (متر)', 'Length (m)'), numInput(`data-mz-room="${i}" data-f="L"`, r.L))}${field(T('العرض (متر)', 'Width (m)'), numInput(`data-mz-room="${i}" data-f="W"`, r.W))}</div></div>`).join('')
            + `<button type="button" class="kc-add" data-mz-add>+ ${T('مساحة ثانية', 'Another area')}</button>`;
        } else h += field(T('عدد الحبات (30×30 سم)', 'Number of sheets (30×30 cm)'), `<input class="input" type="number" inputmode="numeric" min="1" step="1" data-mz-sheets value="${S.sheets || ''}">`);
        return h;
      },
      lines: (t) => PRICING.mosaicLines(t, S.type, sheets()),
      svg,
      issues: () => (sheets() > 0 ? [] : [S.by === 'area' ? T('اكتب طول وعرض المساحة بالمتر.', 'Enter the length and width in metres.') : T('اكتب عدد الحبات.', 'Enter the number of sheets.')]),
      sum: () => [[T('الشكل', 'Pattern'), T(ty()[1], ty()[2])], [T('مقاس الحبة', 'Sheet size'), '30×30 ' + T('سم', 'cm')],
        ...(S.by === 'area' ? [[T('المساحة', 'Area'), `${fmt(area())} ${T('م²', 'm²')}`]] : []), [T('عدد الحبات', 'Sheets'), String(sheets())]],
      note: () => T('الموزاييك بينحسب بالحبة 30×30 سم (المساحة ÷ 0.09 م²، مقرّبة لفوق). السعر أجور التفصيل؛ السعر النهائي يتأكد بعد رفع المقاسات.', 'Mosaic is priced per 30×30 cm sheet (area ÷ 0.09 m², rounded up). The price is the cutting labour; the final price is confirmed after measuring.'),
      text() {
        const out = [`تفصيل موزاييك: ${ty()[1]} (حبة 30×30 سم)`];
        if (S.by === 'area') S.rooms.forEach((r, i) => { if (r.L > 0 && r.W > 0) out.push(`   ${S.rooms.length > 1 ? 'مساحة ' + (i + 1) : 'المساحة'}: ${fmt(r.L)} × ${fmt(r.W)} م = ${fmt(r.L * r.W)} م²`); });
        out.push(`عدد الحبات: ${sheets()}`);
        return out.join('\n');
      },
      click(el) {
        const d = el.dataset;
        if (d.mzType) S.type = d.mzType;
        else if (d.mzBy) S.by = d.mzBy;
        else if (el.hasAttribute('data-mz-add')) S.rooms.push({ L: null, W: null });
        else if (d.mzRm != null) S.rooms.splice(+d.mzRm, 1);
        else return false;
        return true;
      },
      input(el) {
        if (el.dataset.mzRoom != null) S.rooms[+el.dataset.mzRoom][el.dataset.f] = num(el.value);
        else if (el.hasAttribute('data-mz-sheets')) S.sheets = num(el.value);
        else return false;
        return 'out';
      },
      change: () => false,
    };
  })();

  /* ================= advertising & promotional: photo tiles per item; price per item when the admin has set one ================= */
  const ads = (() => {
    const ITEMS = () => (typeof ADS_ITEMS !== 'undefined' ? ADS_ITEMS : []);
    const U = PRICING.ADS_UNITS;
    const S = { picks: {}, details: '' };            // picks: { posters: qty, … }
    const picked = () => ITEMS().filter(([k]) => S.picks[k] != null);
    const qLabel = (k) => (U[k] === 'm2' ? T('المساحة (م²)', 'Area (m²)') : U[k] === 'job' ? T('العدد (إيفنت / جلسة)', 'How many (events / sessions)') : T('العدد (قطعة)', 'Quantity (pieces)'));
    const name = (it) => T(it[1], it[2]);
    return {
      service: 'ads',
      formFirst: true,
      orderLabel: () => T('اطلب الآن', 'Order now'),
      noPrice: () => T('ابعت الطلب وبنتواصل معك بالسعر.', 'Send the request and we will contact you with the price.'),
      title: () => T('المواد الإعلانية والدعائية', 'Advertising & Promotional'),
      sub: () => T('اختر شو بدك (واحد أو أكتر)، واكتب الكمية والتفاصيل، وابعت الطلب.', 'Pick what you need (one or more), add the quantity and details, and send the request.'),
      form() {
        const tiles = ITEMS().map((it) => `<button type="button" class="ad-tile ${S.picks[it[0]] != null ? 'on' : ''}" data-ad-pick="${it[0]}" aria-pressed="${S.picks[it[0]] != null}">
          <img src="assets/img/ads/${it[0]}.jpg" alt="" loading="lazy"><span class="ad-tile__ok">✓</span><b>${name(it)}</b></button>`).join('');
        const rows = picked().map((it) => `<div class="ad-row"><b>${name(it)}</b>${field(qLabel(it[0]), numInput(`data-ad-q="${it[0]}"`, S.picks[it[0]]))}</div>`).join('');
        return `<div class="kc-label">${T('شو بدك؟', 'What do you need?')}</div><div class="ad-tiles">${tiles}</div>
          ${rows ? `<div class="kc-label">${T('الكميات', 'Quantities')}</div>${rows}` : ''}
          ${field(T('تفاصيل (المقاسات، التصميم، مكان التركيب، موعد الإيفنت…)', 'Details (sizes, design, where to fit, event date…)'), `<textarea class="input" rows="3" data-ad-details>${esc(S.details)}</textarea>`)}`;
      },
      adsItems: () => picked().map((it) => it[0]),
      lines: (t) => PRICING.adsLines(t, picked().map((it) => ({ k: it[0], q: S.picks[it[0]] }))),
      svg: () => '',
      issues: () => (!picked().length ? [T('اختر شي واحد على الأقل.', 'Pick at least one item.')]
        : picked().some((it) => !(S.picks[it[0]] > 0)) ? [T('اكتب الكمية لكل شي اخترته.', 'Enter the quantity for each item you picked.')] : []),
      sum: () => picked().map((it) => [name(it), `${fmt(S.picks[it[0]])} ${T(PRICING.UNITS[U[it[0]]], PRICING.UNIT_EN[U[it[0]]])}`]),
      note() {
        const L = this.lines(SALE) || [], none = L.filter((x) => x.p == null).map((x) => (EN() ? x.en : x.k));
        return none.length ? T(`سعر (${none.join('، ')}) بيتحدد بعد ما نشوف التفاصيل — ابعت الطلب وبنتواصل معك.`, `The price for (${none.join(', ')}) is set once we see the details — send the request and we will contact you.`)
          : T('السعر تقديري؛ السعر النهائي بيتأكد بعد التصميم والمقاسات.', 'This is an estimate; the final price is confirmed after the design and sizes.');
      },
      text() {
        const out = ['مواد إعلانية ودعائية:'];
        picked().forEach((it) => out.push(`   ${it[1]}: ${fmt(S.picks[it[0]] || 0)} ${PRICING.UNITS[U[it[0]]]}`));
        if (S.details.trim()) out.push('التفاصيل: ' + S.details.trim());
        return out.join('\n');
      },
      click(el) {
        const k = el.dataset.adPick;
        if (!k) return false;
        if (S.picks[k] != null) delete S.picks[k]; else S.picks[k] = 1;
        return true;
      },
      input(el) {
        if (el.dataset.adQ) { S.picks[el.dataset.adQ] = num(el.value); return 'out'; }
        if (el.hasAttribute('data-ad-details')) { S.details = el.value; return false; }
        return false;
      },
      change: () => false,
    };
  })();

  // merged cards: kitchen → sinks/countertops/tables, porcelain → porcelain/marble.
  // sink, table and marble alone stay for the admin page (one calculator per price)
  const CALCS = { kitchen: tops, sink: withMat(sink), table: withMat(table), porcelain: slabs, marble, carpet: floor, grass, glass, mosaic, ads };
  const generics = {};
  const calcFor = (id) => CALCS[id] || generics[id] || (() => {
    const p = PRICING.products(SALE).find((x) => x.id === id);
    return p ? (generics[id] = generic(p)) : null;
  })();
  window.DONE_CALCS = Object.keys(CALCS);
  let cur = null;

  // modal on the site, or inline on the admin page (same element ids, no #kCalc there)
  const visible = () => { const m = $('#kCalc'); return m ? !m.hidden : !!$('#kcForm'); };

  /* ---- price ticket (same layout as the Makarem calculator, labour only — no item code):
     sale price per unit, the labour lines, then total excl. VAT / VAT / total incl. VAT.
     The admin also gets the cost vs sale comparison under it. ---- */
  const lines = (t) => (cur && cur.lines && t ? cur.lines(t) : null);
  const PER = { m2: ['للمتر المربع', 'per m²'], lm: ['للمتر الطولي', 'per linear m'], pc: ['للقطعة', 'per piece'], job: ['للخدمة', 'per job'] };
  const unitShort = (u) => T(PRICING.UNITS[u] || '', PRICING.UNIT_EN[u] || '');
  const sar = (v) => `${fmt(v)} ${T('ر.س', 'SAR')}`;
  const lineName = (x) => (EN() ? x.en : x.k);
  const qtyTxt = (x) => `${fmt(x.q)} ${unitShort(x.u)}`;
  const pctTxt = (p, s) => (s > 0 ? `${Math.round((p / s) * 100)}%` : '');

  function ticket() {
    if (!cur.lines) return '';
    const L0 = lines(SALE), L = L0 && L0.some((x) => x.p != null) ? L0 : null;
    if (!L) {
      // no sale price yet (or no quantity): the customer sees nothing, the admin a hint
      return ADMIN ? `<div class="kt kt--empty">${T('ما في سعر بيع محفوظ لهالبند، أو ما انكتبت الكمية.', 'No sale price saved for this item, or no quantity yet.')}</div>`
        : `<div class="kt kt--empty">${cur.noPrice ? cur.noPrice() : T('سعر هالخدمة بيتحدد بعد رفع المقاسات — اطلبها وبنتواصل معك بالسعر.', 'The price for this is set after measuring — order it and we will send you the price.')}</div>`;
    }
    const ex = PRICING.linesTotal(L), vat = ex * PRICING.VAT, main = L.find((x) => x.p != null);
    return `<div class="kt" aria-live="polite">
      <div class="kt__head"><span>${T('سعر البيع (غير شامل الضريبة)', 'Sale price (excl. VAT)')}</span><b>${sar(main.p)}</b>
        <small>${T(PER[main.u][0], PER[main.u][1])} · ${main.stone ? T('رخام', 'marble') : main.glass ? T('زجاج ومرايا', 'glass & mirrors') : main.ads ? T('مواد إعلانية', 'advertising') : T('أجور العمل', 'labour')}</small></div>
      <dl class="kt__lines">${L.filter((x) => x.p != null).map((x) => `<div><dt>${esc(lineName(x))}<small>${esc(qtyTxt(x))} × ${esc(sar(x.p))}</small></dt><dd>${esc(sar(x.q * x.p))}</dd></div>`).join('')}</dl>
      <div class="kt__tot">
        <div><span>${T('الإجمالي (غير شامل الضريبة)', 'Total (excl. VAT)')}</span><b>${sar(ex)}</b></div>
        <div><span>${T('ضريبة القيمة المضافة', 'VAT')} ${PRICING.VAT * 100}%</span><b>${sar(vat)}</b></div>
        <div class="big"><span>${T('الإجمالي شامل الضريبة', 'Total incl. VAT')}</span><b>${sar(ex + vat)}</b></div>
      </div></div>`;
  }

  // admin only: each labour line with its sale and cost, per unit and for the quantity
  function compare() {
    if (!ADMIN || !cur.lines) return '';
    const S = lines(SALE), C = COST ? lines(COST) : null, base = S || C;
    if (!base) return '';
    const cell = (v, cls = '') => `<td class="${cls}${v != null && v < 0 ? ' neg' : ''}">${v == null ? '–' : fmt(v)}</td>`;
    let tS = 0, tC = 0, okS = !!S, okC = !!C;
    const rows = base.map((_, i) => {
      const s = S && S[i], c = C && C[i], q = (s || c).q;
      const sp = s ? s.p : null, cp = c ? c.p : null;
      if (sp != null) tS += q * sp; else okS = false;
      if (cp != null) tC += q * cp; else okC = false;
      const up = sp != null && cp != null ? sp - cp : null, tp = up != null ? up * q : null;
      return `<tr><th>${esc(lineName(s || c))}</th><td>${esc(qtyTxt(s || c))}</td>${cell(sp)}${cell(cp)}${cell(up, 'pf')}
        ${cell(sp != null ? sp * q : null)}${cell(cp != null ? cp * q : null)}${cell(tp, 'pf')}<td class="pf">${up != null ? pctTxt(up, sp) : ''}</td></tr>`;
    }).join('');
    const tp = okS && okC ? tS - tC : null;
    const cls = tp == null ? '' : tp < 0 ? 'neg' : tS && tp / tS < 0.15 ? 'low' : 'ok';
    return `<div class="kt-cmp">
      <h4>${T('المقارنة بين الكلفة وسعر البيع', 'Cost vs sale price')}</h4>
      <div class="kt-cmp__scroll"><table>
        <thead><tr class="grp"><th colspan="2"></th><th colspan="3">${T('للوحدة', 'Per unit')}</th><th colspan="4">${T('للكمية', 'For the quantity')}</th></tr>
          <tr><th>${T('البند', 'Item')}</th><th>${T('الكمية', 'Qty')}</th><th>${T('البيع', 'Sale')}</th><th>${T('الكلفة', 'Cost')}</th><th>${T('الربح', 'Profit')}</th>
          <th>${T('البيع', 'Sale')}</th><th>${T('الكلفة', 'Cost')}</th><th>${T('الربح', 'Profit')}</th><th>%</th></tr></thead>
        <tbody>${rows}</tbody>
        <tfoot><tr><th colspan="5">${T('الإجمالي (غير شامل الضريبة)', 'Total (excl. VAT)')}</th>${cell(okS ? tS : null)}${cell(okC ? tC : null)}${cell(tp, 'pf')}<td class="pf">${tp != null ? pctTxt(tp, tS) : ''}</td></tr></tfoot>
      </table></div>
      <div class="kt-cmp__sum ${cls}">${tp == null
        ? esc(!okS ? T('ناقص سعر البيع لبند أو أكثر — حطه بجدول الأسعار.', 'A sale price is missing — set it in the price table.') : T('ناقص الكلفة لبند أو أكثر — حطها بجدول الأسعار.', 'A cost is missing — set it in the price table.'))
        : `${T('الربح', 'Profit')}: <b>${esc(sar(tp))}</b> · ${pctTxt(tp, tS)} ${T('من سعر البيع', 'of the sale price')}`}</div>
    </div>`;
  }

  // the price as text, for the request notes
  function priceText() {
    const L = lines(SALE);
    if (!L || !L.some((x) => x.p != null)) return '';
    const ex = PRICING.linesTotal(L), vat = ex * PRICING.VAT;
    return ['', L[0].stone ? 'السعر (رخام بالمتر المربع، غير شامل الضريبة):' : L[0].glass ? 'السعر (زجاج ومرايا بالمتر المربع، غير شامل الضريبة):' : L[0].ads ? 'السعر (مواد إعلانية، غير شامل الضريبة):' : 'السعر (أجور العمل، غير شامل الضريبة):',
      ...L.filter((x) => x.p != null).map((x) => `   ${x.k}: ${fmt(x.q)} ${PRICING.UNITS[x.u]} × ${fmt(x.p)} = ${fmt(x.q * x.p)} ر.س`),
      `الإجمالي غير شامل الضريبة: ${fmt(ex)} ر.س`, `ضريبة القيمة المضافة ${PRICING.VAT * 100}%: ${fmt(vat)} ر.س`, `الإجمالي شامل الضريبة: ${fmt(ex + vat)} ر.س`].join('\n');
  }

  function renderOut() {
    $('#kcSvg').innerHTML = cur.svg() || '';
    $('#kcSvg').hidden = !$('#kcSvg').innerHTML;
    const issues = cur.issues();
    $('#kcWarn').innerHTML = issues.map((s) => `<li>${esc(s)}</li>`).join('');
    $('#kcSum').innerHTML = cur.sum().map(([k, v, cls]) => `<div class="${cls || ''}"><small>${esc(k)}</small><b>${esc(v)}</b></div>`).join('');
    let tk = $('#kcTicket');
    if (!tk) { tk = document.createElement('div'); tk.id = 'kcTicket'; $('#kcSum').after(tk); }
    tk.innerHTML = issues.length ? '' : ticket() + compare();
    $('#kcNote').textContent = cur.note();
    const o = $('#kcOrder'); if (o) o.classList.toggle('is-disabled', issues.length > 0);
  }
  function renderAll() {
    $('#kcTitle').textContent = cur.title();
    $('#kcSub').textContent = cur.sub();
    $('#kcForm').innerHTML = cur.form();
    const o = $('#kcOrder'); if (o) o.dataset.service = cur.service;   // a merged calculator can change its service
    const g = $('.kc__grid'); if (g) g.classList.toggle('kc__grid--formfirst', !!cur.formFirst);
    const ol = o && o.querySelector('[data-i18n="kc.order"]'); if (ol) ol.textContent = cur.orderLabel ? cur.orderLabel() : T('اطلب بهذه المقاسات', 'Order with these measurements');
    renderOut();
  }
  async function open(id) {
    cur = calcFor(id); if (!cur) return;
    showDone(null);
    renderAll();
    $('#kCalc').hidden = false;
    document.body.classList.add('no-scroll');
    $('.kc__card').scrollTop = 0;
    if (!loaded) { await loadSale(); if (visible()) renderOut(); }
  }
  function close() { $('#kCalc').hidden = true; document.body.classList.remove('no-scroll'); }

  /* ---- send the request from the calculator: name + mobile from the sign-in, location from the last request (if any) ---- */
  let sending = false;
  function showDone(req) {
    const d = $('#kcDone'), g = $('#kCalc .kc__grid'), s = $('#kcSub');
    if (!d || !g) return;
    d.hidden = !req; g.hidden = !!req; if (s) s.hidden = !!req;
    if (!req) return;
    d.innerHTML = `
      <div class="kc-done__ico">✓</div>
      <h3>${T('تم إرسال الطلب', 'Request sent')}</h3>
      <p class="kc-done__id" dir="ltr">#${esc(req.id)}</p>
      <p>${T('وصلنا طلبك بهالمقاسات. رح نبعتلك عرض السعر (ملف PDF) بالمحادثة، وفيك تسألنا هونيك أي شي.', 'We have your request with these measurements. We will send the quotation (PDF) in the chat, and you can ask us anything there.')}</p>
      <div class="kc-done__btns">
        <button type="button" class="btn btn--primary" data-open-chat="${esc(req.id)}">${T('افتح المحادثة', 'Open the chat')}</button>
        <button type="button" class="btn btn--ghost" data-kc-again>${T('حسبة جديدة', 'New calculation')}</button>
      </div>`;
    $('.kc__card').scrollTop = 0;
  }
  async function sendOrder() {
    const sess = DoneAPI.customerSession();
    if (!sess) { if (window.doneRequireSignIn) window.doneRequireSignIn(() => sendOrder()); return; }
    const det = DoneAPI.savedDetails(sess.phone) || {};
    const L0 = lines(SALE), L = L0 && L0.some((x) => x.p != null) ? L0.filter((x) => x.p != null) : null, ex = PRICING.linesTotal(L);
    const data = {
      services: [cur.service], property: '', area: null, material: '', needDesign: false, cabinetType: '', adsItems: cur.adsItems ? cur.adsItems() : [],
      notes: cur.text() + priceText(), photos: [],
      city: det.city || '', district: det.district || '', address: det.address || '', date: '', slot: '',
      name: sess.name || '', phone: '+966' + DoneAPI.normPhone(sess.phone), email: '', contact: det.contact || 'whatsapp',
      source: 'calc',
      quote: L ? { lines: L.map((x) => ({ k: x.k, q: x.q, u: x.u, p: x.p })), ex, vat: ex * PRICING.VAT, inc: ex * (1 + PRICING.VAT) } : null,
    };
    const b = $('#kcOrder'), html = b.innerHTML;
    sending = true; b.classList.add('is-disabled'); b.textContent = T('جاري الإرسال…', 'Sending…');
    try {
      const req = await DoneAPI.createRequest(data);
      showDone(req);
      document.dispatchEvent(new CustomEvent('done:request-sent', { detail: req }));
    } catch (err) {
      console.error(err);
      alert(T('تعذّر إرسال الطلب، تحقق من الإنترنت وحاول مرة أخرى.', 'Could not send the request. Check your connection and try again.'));
    } finally { sending = false; b.innerHTML = html; b.classList.toggle('is-disabled', cur.issues().length > 0); }
  }

  /* admin page: DoneCalc.setPrices(sale, cost) then DoneCalc.show(productId) into its inline calculator */
  window.DoneCalc = {
    setPrices(sale, cost) { SALE = PRICING.withDefaults(sale); COST = PRICING.withDefaults(cost, PRICING.DEFAULT_COST); ADMIN = true; loaded = true; Object.keys(generics).forEach((k) => delete generics[k]); if (cur && $('#kcForm')) renderOut(); },
    show(id) { cur = calcFor(id); if (cur) renderAll(); },
  };

  document.addEventListener('click', (e) => {
    const opener = e.target.closest('[data-open-calc]');
    if (opener) {
      e.preventDefault();
      const id = opener.dataset.openCalc;
      // like every other service: the customer registers name + mobile first
      if (window.doneRequireSignIn) window.doneRequireSignIn(() => open(id)); else open(id);
      return;
    }
    if (!cur || !visible()) return;
    if (e.target.closest('[data-close-calc]')) { close(); return; }   // only the × closes it
    // "Order with these measurements": the request goes straight away (no request form); the admin answers
    // with the quotation in the request's chat
    const ord = e.target.closest('#kcOrder');
    if (ord) { e.preventDefault(); if (!ord.classList.contains('is-disabled') && !sending) sendOrder(); return; }
    if (e.target.closest('[data-kc-again]')) { showDone(null); return; }
    const el = e.target.closest('#kcForm button');
    if (el && cur.click(el)) renderAll();
  });
  // typing: update drawing + summary without rebuilding the form (keeps the cursor in place)
  document.addEventListener('input', (e) => {
    if (!cur || !e.target.closest || !e.target.closest('#kcForm')) return;
    if (cur.input(e.target) === 'out') renderOut();
  });
  document.addEventListener('change', (e) => {
    if (!cur || !e.target.closest || !e.target.closest('#kcForm')) return;
    const r = cur.change(e.target);
    if (r === 'all') renderAll(); else if (r === 'out') renderOut();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && cur && $('#kCalc') && !$('#kCalc').hidden) close(); });
})();
