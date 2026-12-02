/* DONE | تمّ — kitchen countertop calculator (measurements + drawing, no prices).
   Same plan inputs as the Makarem sales calculator: shape, depth, corner, side lengths, walls, sink / gas cutouts.
   The drawing comes from kitchen-plan.js. "Order with these measurements" opens the normal request form
   with the countertop service ticked and the plan written into the notes. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const T = (ar, en) => (document.documentElement.lang === 'en' ? en : ar);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const num = (v) => { const x = parseFloat(String(v).replace(',', '.')); return isFinite(x) && x > 0 ? x : 0; };

  const DEFAULT_SIDES = { straight: [300], L: [300, 200], U: [200, 300, 200], pieces: [200, 150] };
  const SHAPES = [
    ['straight', 'مستقيم', 'Straight'], ['L', 'حرف L', 'L-shape'], ['U', 'حرف U', 'U-shape'], ['pieces', 'قطع منفصلة', 'Separate pieces'],
  ];
  const SIDE_EN = { 'السطح': 'Top', 'الضلع الخلفي': 'Back side', 'الضلع اليسار': 'Left side', 'الضلع اليمين': 'Right side' };
  const sideLabel = (name) => (document.documentElement.lang === 'en' ? (SIDE_EN[name] || name.replace('قطعة', 'Piece')) : name);

  let P = { shape: 'straight', corner: 'left', sides: [300], depth: 62, edge: 5, walls: false, wallH: 60, cutouts: [] };

  // On an L (left arm) and on the U arms, a cutout is measured from the back wall; elsewhere from the left end
  const fromBack = (si) => (P.shape === 'L' && si === 1) || (P.shape === 'U' && si !== 1);

  function setShape(shape) {
    const first = P.sides[0];
    P.shape = shape;
    P.sides = DEFAULT_SIDES[shape].slice();
    if (shape === 'straight' && first) P.sides[0] = first;
    P.cutouts = P.cutouts.filter((c) => c.side < P.sides.length);
  }

  function addCutout(kind) {
    const side = P.shape === 'U' ? 1 : 0;
    const same = P.cutouts.filter((c) => c.side === side);
    const last = same.length ? same.reduce((a, c) => Math.max(a, c.from + c.w), 0) : null;
    const from = last != null ? last + 30 : (P.shape === 'U' || (P.shape === 'L' && P.corner === 'left') ? 80 : 40);
    P.cutouts.push(kind === 'gas' ? { side, kind, from, w: 60, d: 48 } : { side, kind, from, w: 80 });
  }

  function renderForm() {
    const names = window.kitchenPlanSideNames(P);
    const sides = P.sides.map((len, i) => `
      <label class="kc-field">
        <span>${esc(sideLabel(names[i]))} (${T('سم', 'cm')})</span>
        <span class="kc-inline">
          <input class="input" type="number" inputmode="decimal" min="0" step="1" data-side="${i}" value="${len || ''}">
          ${P.shape === 'pieces' && P.sides.length > 1 ? `<button type="button" class="kc-x" data-rm-side="${i}" aria-label="${T('حذف', 'Remove')}">×</button>` : ''}
        </span>
      </label>`).join('');

    const sideOpts = (sel) => names.map((nm, i) => `<option value="${i}" ${i === sel ? 'selected' : ''}>${esc(sideLabel(nm))}</option>`).join('');
    const cuts = P.cutouts.map((c, i) => `
      <div class="kc-cut">
        <div class="kc-cut__head"><b>${c.kind === 'gas' ? T('فتحة غاز', 'Hob cutout') : T('فتحة مجلى', 'Sink cutout')}</b>
          <button type="button" class="kc-x" data-rm-cut="${i}" aria-label="${T('حذف', 'Remove')}">×</button></div>
        <div class="kc-cut__grid">
          ${P.sides.length > 1 ? `<label class="kc-field"><span>${T('على', 'On')}</span><select class="input" data-cut="${i}" data-k="side">${sideOpts(c.side)}</select></label>` : ''}
          <label class="kc-field"><span>${fromBack(c.side) ? T('المسافة من الجدار الخلفي (سم)', 'From back wall (cm)') : T('المسافة من اليسار (سم)', 'From the left (cm)')}</span>
            <input class="input" type="number" inputmode="decimal" min="0" data-cut="${i}" data-k="from" value="${c.from}"></label>
          <label class="kc-field"><span>${c.kind === 'gas' ? T('طول الفتحة (سم)', 'Cutout length (cm)') : T('عرض الفتحة (سم)', 'Cutout width (cm)')}</span>
            <input class="input" type="number" inputmode="decimal" min="0" data-cut="${i}" data-k="w" value="${c.w}"></label>
          ${c.kind === 'gas' ? `<label class="kc-field"><span>${T('عرض الفتحة (سم)', 'Cutout width (cm)')}</span>
            <input class="input" type="number" inputmode="decimal" min="0" data-cut="${i}" data-k="d" value="${c.d}"></label>` : ''}
        </div>
      </div>`).join('');

    $('#kcForm').innerHTML = `
      <div class="kc-label">${T('شكل السطح', 'Countertop shape')}</div>
      <div class="kc-chips">${SHAPES.map(([k, ar, en]) => `<button type="button" class="kc-chip ${P.shape === k ? 'on' : ''}" data-shape="${k}">${T(ar, en)}</button>`).join('')}</div>

      <div class="kc-row">
        <label class="kc-field"><span>${T('عمق السطح', 'Depth')}</span>
          <select class="input" data-depth>${[60, 61, 62].map((d) => `<option value="${d}" ${P.depth === d ? 'selected' : ''}>${d} ${T('سم', 'cm')}</option>`).join('')}</select></label>
        ${P.shape === 'L' ? `<label class="kc-field"><span>${T('الزاوية', 'Corner')}</span>
          <select class="input" data-corner><option value="left" ${P.corner === 'left' ? 'selected' : ''}>${T('على اليسار', 'On the left')}</option><option value="right" ${P.corner === 'right' ? 'selected' : ''}>${T('على اليمين', 'On the right')}</option></select></label>` : ''}
      </div>
      <p class="kc-hint">${T('+ حافة أمامية 5 سم', '+ 5 cm front edge')}</p>

      <div class="kc-label">${T('الأطوال', 'Lengths')}</div>
      <div class="kc-sides">${sides}</div>
      ${P.shape === 'pieces' ? `<button type="button" class="kc-add" data-add-side>+ ${T('قطعة', 'Piece')}</button>` : ''}
      ${P.shape === 'L' || P.shape === 'U' ? `<p class="kc-hint">${T('كل ضلع بطوله الكامل (الزاوية محسوبة على الضلعين).', 'Each side at its full length (the corner counts on both sides).')}</p>` : ''}

      <div class="kc-label">${T('جدران المطبخ', 'Kitchen walls')}</div>
      <div class="kc-chips">
        <button type="button" class="kc-chip ${!P.walls ? 'on' : ''}" data-walls="0">${T('بدون جدران', 'No walls')}</button>
        <button type="button" class="kc-chip ${P.walls ? 'on' : ''}" data-walls="1">${T('مع جدران (60 سم)', 'With walls (60 cm)')}</button>
      </div>

      <div class="kc-label">${T('الفتحات', 'Cutouts')}</div>
      ${cuts}
      <div class="kc-adds">
        <button type="button" class="kc-add" data-add-cut="sink">+ ${T('فتحة مجلى', 'Sink cutout')}</button>
        <button type="button" class="kc-add" data-add-cut="gas">+ ${T('فتحة غاز', 'Hob cutout')}</button>
      </div>`;
  }

  function renderOut() {
    $('#kcSvg').innerHTML = window.kitchenPlanSvg(P);
    const issues = window.kitchenPlanIssues(P);
    $('#kcWarn').innerHTML = issues.map((s) => `<li>${esc(s)}</li>`).join('');
    const total = P.sides.reduce((a, b) => a + (b || 0), 0);
    $('#kcTotal').textContent = (Math.round(total) / 100).toLocaleString('en', { maximumFractionDigits: 2 });
    $('#kcCount').textContent = P.sides.length;
    $('#kcOrder').classList.toggle('is-disabled', issues.length > 0);
  }

  const renderAll = () => { renderForm(); renderOut(); };

  function open() {
    renderAll();
    $('#kCalc').hidden = false;
    document.body.classList.add('no-scroll');
  }
  function close() {
    $('#kCalc').hidden = true;
    document.body.classList.remove('no-scroll');
  }

  document.addEventListener('click', (e) => {
    // like every other service: the customer registers name + mobile before using the calculator
    if (e.target.closest('[data-open-calc]')) {
      e.preventDefault();
      if (window.doneRequireSignIn) window.doneRequireSignIn(open); else open();
      return;
    }
    if (!$('#kCalc') || $('#kCalc').hidden) return;
    // only the × button closes it — a tap beside a field on a phone must not throw the measurements away
    if (e.target.closest('[data-close-calc]')) { close(); return; }

    const sh = e.target.closest('[data-shape]');
    if (sh) { setShape(sh.dataset.shape); return renderAll(); }
    const w = e.target.closest('[data-walls]');
    if (w) { P.walls = w.dataset.walls === '1'; return renderAll(); }
    if (e.target.closest('[data-add-side]')) { P.sides.push(150); return renderAll(); }
    const rs = e.target.closest('[data-rm-side]');
    if (rs) {
      const i = +rs.dataset.rmSide;
      P.sides.splice(i, 1);
      P.cutouts = P.cutouts.filter((c) => c.side !== i).map((c) => (c.side > i ? { ...c, side: c.side - 1 } : c));
      return renderAll();
    }
    const ac = e.target.closest('[data-add-cut]');
    if (ac) { addCutout(ac.dataset.addCut); return renderAll(); }
    const rc = e.target.closest('[data-rm-cut]');
    if (rc) { P.cutouts.splice(+rc.dataset.rmCut, 1); return renderAll(); }

    // "Order with these measurements": app.js has already reset the form, ticked the service and opened the request;
    // this listener runs after it, so the plan goes into the notes.
    if (e.target.closest('#kcOrder')) {
      const text = window.kitchenPlanText(P);
      close();
      const notes = document.getElementById('notes');
      if (notes) notes.value = text;
    }
  });

  // typing: update the drawing without rebuilding the form (keeps the cursor in the field)
  document.addEventListener('input', (e) => {
    if (!e.target.closest || !e.target.closest('#kcForm')) return;
    const el = e.target;
    if (el.dataset.side != null) P.sides[+el.dataset.side] = num(el.value);
    else if (el.dataset.cut != null) {
      const c = P.cutouts[+el.dataset.cut];
      if (c && el.dataset.k !== 'side') c[el.dataset.k] = num(el.value);
    } else return;
    renderOut();
  });
  document.addEventListener('change', (e) => {
    if (!e.target.closest || !e.target.closest('#kcForm')) return;
    const el = e.target;
    if (el.hasAttribute('data-depth')) P.depth = +el.value;
    else if (el.hasAttribute('data-corner')) P.corner = el.value;
    else if (el.dataset.cut != null && el.dataset.k === 'side') {
      const c = P.cutouts[+el.dataset.cut];
      c.side = +el.value;
    } else return;
    renderAll();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('#kCalc') && !$('#kCalc').hidden) close(); });
})();
