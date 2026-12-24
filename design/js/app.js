/* واجهة البائع: المكان ← الأصناف ← المعاينة ← عرض السعر */
(function () {
  'use strict';
  const C = DMCore, S = DMStore, $ = s => document.querySelector(s), esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = n => n == null ? '—' : n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), qty = n => n == null ? '—' : n.toLocaleString('en-US', { maximumFractionDigits: 2 });
  const STEPS = ['المكان والمقاسات', 'الأصناف', 'المعاينة والأماكن', 'الكميات والسعر'];
  let D = null, step = 0, sel = null, scene = null, pins = true, res = null, quick = '';
  const find = S.find, val = v => v == null ? '' : esc(v);
  const ob = id => D.objects.find(x => x.id === id), dimOf = o => C.dims(o, o.custom ? null : find(o.code));

  function toast(t, bad) { const e = $('#toast'); e.textContent = t; e.className = 'toast on' + (bad ? ' bad' : ''); clearTimeout(toast.t); toast.t = setTimeout(() => e.className = 'toast', bad ? 6000 : 3200); }
  function ask(title, body, yes) { return new Promise(ok => { dialog(`<h2>${esc(title)}</h2><p class="lead">${esc(body)}</p><div class="row end"><button class="btn ghost" data-close>إلغاء</button><button class="btn" id="yes">${esc(yes)}</button></div>`, 'small'); $('#yes').onclick = () => { ok(true); $('#dlg').close(); }; $('#dlg').addEventListener('close', () => ok(false), { once: true }); }); }
  function dialog(html, cls) { const d = $('#dlg'); d.className = cls || ''; d.innerHTML = html; if (!d.open) d.showModal(); }

  /* ---------- مكوّنات ---------- */
  const thumb = (it, cls) => { const s = S.img(it); return s ? `<img class="${cls || 'th'}${it.unit === 'pc' && !it.demo ? ' ct' : ''}" loading="lazy" ${S.src(s) ? `src="${esc(S.src(s))}"` : `src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==" data-tile="${esc(s)}"`} alt="${esc(it.name || it.code)}">` : `<span class="${cls || 'th'} noimg">بدون صورة</span>`; };
  const tag = it => it.demo ? '<i class="tag demo">تجريبي</i>' : '';
  const sizeTxt = it => { const u = it.unit === 'pc' ? [it.w, it.d, it.h] : [it.w, it.h]; return u.filter(Boolean).length > 1 ? u.filter(Boolean).join(' × ') + ' سم' : 'المقاس غير مسجل'; };
  const priceTxt = it => C.num(it.price) == null ? '<b class="noprice">السعر غير مدخل</b>' : `<b>${money(C.num(it.price))}</b> ر.س / ${C.UNITS[it.unit]}`;
  const ico = { x: '<svg viewBox="0 0 20 20"><path d="M5 5l10 10M15 5L5 15"/></svg>', turn: '<svg viewBox="0 0 20 20"><path d="M15.5 8A6 6 0 1 0 16 11M16 4v4h-4"/></svg>', edit: '<svg viewBox="0 0 20 20"><path d="M4 16l1-4 8-8 3 3-8 8z"/></svg>' };
  const field = (label, bind, v, o) => { o = o || {}; return `<label class="f${o.cls ? ' ' + o.cls : ''}"><span>${label}</span><span class="in"><input data-bind="${bind}" data-t="${o.t || 'num'}" ${o.t === 'text' ? '' : 'inputmode="decimal"'} value="${val(v)}" ${o.min != null ? `data-min="${o.min}"` : ''} ${o.max != null ? `data-max="${o.max}"` : ''} placeholder="${esc(o.ph || '')}">${o.u ? `<em>${o.u}</em>` : ''}</span></label>`; };
  const seg = (act, list, cur, extra) => `<div class="seg" role="group">${list.map(x => `<button type="button" data-act="${act}" data-v="${x[0]}" ${extra || ''} aria-pressed="${x[0] === cur}">${x[1]}</button>`).join('')}</div>`;

  function resultCard(code, target) {
    if (!code) return '<p class="muted">اكتب رقم الصنف أو اختره من الصور</p>';
    const it = find(code); if (!it) return `<div class="res miss"><p>الرقم <bdi>${esc(code)}</bdi> غير موجود في الأصناف.</p><button class="btn tiny" data-act="new-item" data-code="${esc(code)}" data-target="${target || ''}">إضافته الآن</button></div>`;
    return `<div class="res">${thumb(it)}<div><strong>${esc(it.name || it.code)}</strong>${tag(it)}<small>${sizeTxt(it)}</small><small>${priceTxt(it)}</small></div><button class="ic" data-act="edit-item" data-code="${esc(it.code)}" title="تعديل السعر والمقاس والصورة" aria-label="تعديل الصنف">${ico.edit}</button></div>`;
  }
  const picker = (label, target, code, cat) => `<div class="pick" data-target="${target}" data-cat="${cat}"><div class="pickrow"><label><span>${label}</span><input class="code" dir="ltr" data-code-in value="${val(code)}" placeholder="رقم الصنف" autocomplete="off" spellcheck="false"></label><button type="button" class="btn soft" data-act="browse">اختر بالصور</button></div><div class="out">${resultCard(code, target)}</div></div>`;

  function getTarget(t) { const p = t.split(':'); if (p[0] === 'wall') return p[1] === 'all' ? (tiled().map(w => D.surf.codes[w])[0] || '') : D.surf.codes[p[1]]; if (p[0] === 'surf') return D.surf[p[1]]; const o = ob(p[1]); return p[2] === 'mat' ? o.custom.mat : o[p[2]]; }
  /* يرجع رسالة خطأ إن كان نوع الصنف لا يناسب المكان */
  function setTarget(t, code) {
    D.dirty = true; const p = t.split(':'), it = find(code), need = p[0] === 'wall' ? 'tile' : p[0] === 'surf' ? (p[1] === 'skirting' ? 'skirting' : 'tile') : (p[2] === 'mat' || p[2] === 'top') ? 'tile' : ob(p[1]).cat;
    if (it && it.cat !== need && !(need === 'other')) return `هذا الرقم مسجل كـ«${C.CATS[it.cat].name}» وليس «${C.CATS[need].name}»`;
    if (p[0] === 'wall') (p[1] === 'all' ? tiled() : [p[1]]).forEach(w => { D.surf.codes[w] = code; }); else if (p[0] === 'surf') D.surf[p[1]] = code; else { const o = ob(p[1]); if (p[2] === 'mat') o.custom.mat = code; else { o[p[2]] = code; if (p[2] === 'code') { delete o.price; if (o.cat !== 'tbase') delete o.size; } C.clampObj(o, dimOf(o), D.room); } } return '';
  }

  /* ---------- تحديث ---------- */
  let saveT, buildT;
  function live(now) {
    res = C.compute(D, find); drawPlan(); drawBill(); drawSteps();
    clearTimeout(buildT); if (now) build(); else buildT = setTimeout(build, 90);
    queueSave();
  }
  /* لا يُحفظ تصميم فُتح ولم يُغيَّر فيه شيء */
  function queueSave() { clearTimeout(saveT); if (D && D.dirty) saveT = setTimeout(save, 500); }
  function save() { clearTimeout(saveT); if (D && D.dirty) S.saveDesign(D).catch(() => toast('تعذّر الحفظ على هذا الجهاز', true)); }
  function build() { if (!D || step > 2) return; ensureScene(); if (scene) { scene.build(D, find); scene.select(sel); } }
  function ensureScene() { if (scene !== null) return; try { scene = new DMScene($('#view3d'), S.img); scene.onPick = id => { if (id) pick(id, true); }; scene.onDraw = drawPins; scene.size(); } catch (e) { scene = false; $('#view3d').insertAdjacentHTML('beforeend', '<p class="no3d">هذا المتصفح لا يدعم العرض ثلاثي الأبعاد. المسقط والحسبة يعملان كالمعتاد.</p>'); } }
  function drawPlan() { $('#plan').innerHTML = DMPlan.svg(D, find, { sel }); }
  function drawPins() {
    const h = $('#pins'); if (!pins || !scene || step > 2) { h.innerHTML = ''; return; } const byId = {}; C.resolve(D, find).forEach(e => byId[e.ob.id] = e);
    const seen = {}; h.innerHTML = scene.anchors().filter(a => a.ok && byId[a.id] && byId[a.id].item && S.img(byId[a.id].item) && !byId[a.id].item.cut && !byId[a.id].item.demo && byId[a.id].ob.cat !== 'faucet' && (sel === a.id || !seen[byId[a.id].item.code]) && (seen[byId[a.id].item.code] = 1)).map(a => { const e = byId[a.id]; return `<button class="pin${sel === a.id ? ' on' : ''}" data-act="pin" data-id="${a.id}" style="left:${(a.x * 100).toFixed(2)}%;top:${(a.y * 100).toFixed(2)}%" title="${esc(e.item.name)}">${thumb(e.item, 'pt')}<bdi>${esc(e.item.code)}</bdi></button>`; }).join('');
  }
  function drawBill() {
    const w = C.layoutWarnings(D, find), hard = res.warn.filter(x => !x.soft), all = hard.concat(res.warn.filter(x => x.soft)).map(x => x.t).concat(w);
    $('#bill').innerHTML = `<div class="tot"><span>${res.missing ? 'المجموع حتى الآن' : 'الإجمالي'} ${D.pricing.vatMode === 'none' ? '' : 'مع الضريبة'}</span><strong>${money(res.total)}</strong><span>ر.س</span>${res.demo ? '<i class="tag demo">فيه أسعار تجريبية</i>' : ''}</div>
      <div class="meas"><span>أرضية <b>${qty(res.areas.floor)}</b> م²</span><span>جدران <b>${qty(res.areas.tiled)}</b> م²</span></div>
      ${all.length ? `<details class="alerts"><summary>${all.length} ${all.length > 2 && all.length < 11 ? 'تنبيهات' : 'تنبيه'}</summary><ul>${all.map(t => `<li>${esc(t)}</li>`).join('')}</ul></details>` : '<span class="fine">لا توجد تنبيهات</span>'}
      <button class="btn gold" data-act="next">${step === 2 ? 'عرض الكميات والسعر' : 'التالي: ' + STEPS[step + 1]}</button>`;
  }
  function drawSteps() { $('#steps').innerHTML = D ? STEPS.map((t, i) => `<button data-act="step" data-v="${i}" ${i === step ? 'aria-current="step"' : ''} class="${i < step ? 'done' : ''}"><b>${i + 1}</b><span>${t}</span></button>`).join('') : ''; }
  function pick(id, scroll) { sel = id; if (step !== 2 && id) { go(2); return; } drawPlan(); if (scene) scene.select(id); drawPanel(); if (scroll && id) { const e = document.querySelector('.panel .cur'); if (e) e.scrollIntoView({ block: 'nearest' }); } }

  function show(id) { ['home', 'work', 'quote'].forEach(x => $('#' + x).hidden = x !== id); document.body.dataset.page = id; if (id !== 'home') DMHero.stop(); }
  function go(n) {
    step = n; if (n === 3) { drawQuote(); show('quote'); drawSteps(); scrollTo(0, 0); return; }
    show('work'); $('#work').dataset.step = n; ensureScene(); if (n !== 2) sel = null; live(true); drawPanel(); $('#panel').scrollTop = 0; if (scene) scene.size(); drawView();
  }
  function drawView() { $('#viewbar').innerHTML = [['persp', 'من اليسار'], ['other', 'من اليمين'], ['inside', 'من الداخل'], ['top', 'من الأعلى']].map(x => `<button data-act="view" data-v="${x[0]}">${x[1]}</button>`).join('') + `<button data-act="pins" aria-pressed="${pins}">صور الأصناف</button>`; }

  /* ---------- الرئيسية ---------- */
  function home() {
    save(); D = null; step = 0; drawSteps(); show('home');
    const ds = Array.from(S.designs.values()).sort((a, b) => b.updated - a.updated);
    $('#home').innerHTML = `${DMHero.html()}
      <section class="wrap"><h2 id="places" tabindex="-1">ما المكان الذي نصممه؟</h2><div class="places">${Object.keys(C.PLACES).map(k => { const p = C.PLACES[k]; return `<button class="place" data-act="start" data-v="${k}"><img src="assets/place-${k}.jpg" alt=""><span><strong>${p.name}</strong><small>${p.hint}</small></span></button>`; }).join('')}</div>
      ${ds.length ? `<h2>التصاميم المحفوظة</h2><div class="saved">${ds.map(d => { const r = C.compute(d, find); return `<div class="sv"><button data-act="open" data-id="${d.id}"><strong>${esc(d.customer.name || 'بدون اسم')}</strong><span>${C.PLACES[d.place].name} <bdi dir="ltr">${d.room.L} × ${d.room.W} × ${d.room.H} m</bdi></span><b>${money(r.total)} ر.س</b><small>${new Date(d.updated).toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' })}</small></button><button class="ic" data-act="del-design" data-id="${d.id}" aria-label="حذف التصميم">${ico.x}</button></div>`; }).join('')}</div>` : ''}
      <p class="note">${S.persistent ? 'التصاميم والأصناف محفوظة في هذا المتصفح على هذا الجهاز فقط.' : 'المتصفح يمنع الحفظ حالياً. ستضيع التصاميم عند إغلاق الصفحة.'}</p></section>`;
    DMHero.mount($('#home'));
  }

  /* ---------- اللوحات ---------- */
  function drawPanel() { $('#panel').innerHTML = [panelRoom, panelItems, panelPlace][step](); }

  const tiled = () => C.WALLS.filter(w => D.room.walls[w] === 'tile');
  function wallCard(w) {
    const m = D.room.walls[w], name = `${C.WALL_NAMES[w]} <small dir="ltr">${C.wallLen(D.room, w)} m</small>`;
    return `<div class="wallrow">${m === 'tile' ? picker(name, 'wall:' + w, D.surf.codes[w], 'tile') : `<span>${name}</span>`}<div class="wallopt">${seg('wall', [['tile', 'بلاط'], ['paint', 'دهان'], ['none', 'مفتوح']], m, `data-w="${w}"`)}${m === 'tile' && tiled().length > 1 ? `<button class="btn tiny soft" data-act="wall-all" data-w="${w}">لكل الجدران</button>` : ''}</div></div>`;
  }
  function panelRoom() {
    const R = D.room, out = C.PLACES[D.place].outdoor;
    return `<h2>${C.PLACES[D.place].name}</h2><div class="card"><h3>المقاسات</h3><div class="g3">${field('الطول', 'room.L', R.L, { u: 'م', min: .5, max: 40 })}${field('العرض', 'room.W', R.W, { u: 'م', min: .5, max: 40 })}${field(out ? 'ارتفاع الجدار' : 'الارتفاع', 'room.H', R.H, { u: 'م', min: .3, max: 10 })}</div></div>
    <div class="card"><h3>الجدران</h3><p class="muted">اكتب رقم الصنف لكل جدار، أو اختره بالصور. الجهة المفتوحة لا تُحسب.</p>${C.WALLS.map(wallCard).join('')}
    ${tiled().length ? field('ارتفاع التبليط', 'surf.tileH', D.surf.tileH, { t: 'opt', u: 'م', ph: 'كامل ' + R.H, min: .1, max: 10 }) : ''}</div>
    <div class="card"><h3>الأبواب والنوافذ</h3><p class="muted">تُخصم مساحتها من البلاط.</p>${R.openings.map((q, i) => `<div class="open"><div class="row"><b>${q.type === 'door' ? 'باب' : 'نافذة'}</b><select data-opw="${i}" aria-label="الجدار">${C.WALLS.map(w => `<option value="${w}" ${w === q.wall ? 'selected' : ''}>${C.WALL_NAMES[w]}</option>`).join('')}</select><button class="ic" data-act="del-open" data-i="${i}" aria-label="حذف">${ico.x}</button></div><div class="${q.type === 'door' ? 'g3' : 'g4'}">${field('العرض', `room.openings.${i}.w`, q.w, { u: 'م', min: .2, max: 20 })}${field('الارتفاع', `room.openings.${i}.h`, q.h, { u: 'م', min: .2, max: 10 })}${q.type === 'door' ? '' : field('عن الأرض', `room.openings.${i}.sill`, q.sill, { u: 'م', min: 0, max: 9 })}${field('موضع المركز', `room.openings.${i}.pos`, q.pos, { u: 'م', min: 0, max: 40 })}</div></div>`).join('')}<div class="row"><button class="btn soft" data-act="add-open" data-v="door">إضافة باب</button><button class="btn soft" data-act="add-open" data-v="window">إضافة نافذة</button></div></div>
    <div class="card"><h3>الزبون</h3><div class="g2">${field('الاسم', 'customer.name', D.customer.name, { t: 'text' })}${field('الجوال', 'customer.phone', D.customer.phone, { t: 'text' })}</div></div>`;
  }

  function quickOut() {
    const c = C.codeKey(quick); if (!c) return '<p class="muted">مثال: <button class="link" data-act="try" data-v="DEMO-101">DEMO-101</button> <button class="link" data-act="try" data-v="DEMO-201">DEMO-201</button></p>'; const it = find(c); if (!it) return resultCard(c, '');
    const b = it.cat === 'tile' ? [['floor', 'للأرضية'], ['all', 'لكل الجدران']].concat(C.WALLS.filter(w => D.room.walls[w] !== 'none').map(w => [w, C.WALL_NAMES[w].replace('الجدار ', 'لل').replace('للال', 'لل')])) : it.cat === 'skirting' ? [['skirting', 'للنعلات']] : null;
    return resultCard(c) + `<div class="row">${b ? b.map(x => `<button class="btn tiny" data-act="use" data-v="${x[0]}">${x[1]}</button>`).join('') : `<button class="btn tiny" data-act="use" data-v="add">أضفه للتصميم</button>`}</div>`;
  }
  function panelItems() {
    const A = C.areas(D), groups = C.wallGroups(A), has = m => C.WALLS.some(w => D.room.walls[w] === m);
    return `<h2>الأصناف</h2><div class="card hot"><label class="big"><span>اكتب رقم الصنف</span><input class="code" dir="ltr" id="quick" value="${esc(quick)}" placeholder="DEMO-101" autocomplete="off" spellcheck="false"></label><div id="quickout">${quickOut()}</div></div>
    <div class="card"><h3>البلاط والبورسلان</h3>${picker(`الأرضية <small>${qty(A.floor)} م²</small>`, 'surf:floor', D.surf.floor, 'tile')}
    ${groups.length === 1 ? picker(`${groups[0].label} <small>${qty(A.tiled)} م²</small>`, 'wall:all', groups[0].code, 'tile') : tiled().map(w => picker(`${C.WALL_NAMES[w]} <small>${qty(A.walls[w].net)} م²</small>`, 'wall:' + w, D.surf.codes[w], 'tile')).join('')}
    ${has('paint') ? picker(`النعلات <small>${qty(A.skirting)} م.ط، اختياري</small>`, 'surf:skirting', D.surf.skirting, 'skirting') + `<label class="f color"><span>لون الدهان للمعاينة</span><input type="color" data-paint value="${esc(D.surf.paint)}"></label>` : ''}</div>
    <div class="card"><h3>القطع</h3>${D.objects.length ? '' : '<p class="muted">لم تُضف قطعاً بعد.</p>'}${D.objects.map(objCard).join('')}<div class="add"><span>إضافة:</span>${C.PLACES[D.place].cats.map(c => `<button class="chip" data-act="add" data-v="${c}">${C.CATS[c].name}</button>`).join('')}</div></div>`;
  }
  function objCard(o) {
    const cat = C.CATS[o.cat];
    return `<div class="obj"><div class="row"><b>${cat.name}</b><button class="ic" data-act="del" data-id="${o.id}" aria-label="حذف ${cat.name}">${ico.x}</button></div>
      ${o.cat === 'basin' ? seg('basin-mode', [['cat', 'من الأصناف'], ['custom', 'تصميم خاص']], o.custom ? 'custom' : 'cat', `data-id="${o.id}"`) : ''}
      ${o.custom ? basinForm(o) : picker('الرقم', `ob:${o.id}:code`, o.code, o.cat)}
      ${o.cat === 'tbase' ? `<div class="g3">${['w', 'd', 'h'].map((k, i) => field(['طول السطح', 'عرض السطح', 'الارتفاع'][i], `@${o.id}.size.${k}`, (o.size || {})[k] || Math.round(dimOf(o)[k] * 100), { u: 'سم', min: 20, max: 500 })).join('')}</div>${picker('سطح البورسلان (اختياري)', `ob:${o.id}:top`, o.top, 'tile')}` : ''}
      <label class="ck"><input type="checkbox" data-quote="${o.id}" ${o.quote === false ? '' : 'checked'}> ضمن عرض السعر</label></div>`;
  }
  function basinForm(o) {
    const c = o.custom, a = C.basinArea(c);
    return `<div class="basin"><img src="assets/basin-custom.jpg" alt="مثال مغسلة بورسلان بحوض شلال"><div class="g3">${field('العرض', `@${o.id}.custom.w`, c.w, { u: 'سم', min: 30, max: 400 })}${field('العمق', `@${o.id}.custom.d`, c.d, { u: 'سم', min: 25, max: 120 })}${field('ارتفاع الواجهة', `@${o.id}.custom.h`, c.h, { u: 'سم', min: 8, max: 80 })}</div>
      <div class="two">${seg('bz', [['waterfall', 'شلال'], ['flat', 'حوض مستوٍ']], c.style, `data-id="${o.id}" data-k="style"`)}${seg('bz', [[1, 'حوض'], [2, 'حوضان']], c.bowls, `data-id="${o.id}" data-k="bowls"`)}</div>
      ${picker('خامة المغسلة', `ob:${o.id}:mat`, c.mat, 'tile')}
      ${seg('bz', [['manual', 'أدخل السعر'], ['calc', 'احسبه من الخامة']], c.priceMode, `data-id="${o.id}" data-k="priceMode"`)}
      ${c.priceMode === 'manual' ? field('سعر المغسلة', `@${o.id}.custom.price`, c.price, { t: 'opt', u: 'ر.س', min: 0 }) : `<p class="muted">مساحة الخامة ${qty(a)} م²، تضاف لها نسبة الهدر.</p><div class="g2">${field('سعر متر الخامة', `@${o.id}.custom.perM2`, c.perM2, { t: 'opt', u: 'ر.س', ph: 'من الصنف', min: 0 })}${field('أجرة التصنيع', `@${o.id}.custom.labor`, c.labor, { t: 'opt', u: 'ر.س', min: 0 })}</div>`}</div>`;
  }

  function panelPlace() {
    const w = C.layoutWarnings(D, find), list = C.resolve(D, find);
    return `<h2>المعاينة والأماكن</h2>${w.length ? `<div class="warn">${w.map(x => `<p>${esc(x)}</p>`).join('')}</div>` : ''}<p class="muted">اضغط القطعة في الرسم أو من القائمة، ثم اسحبها على المسقط أو حدّد مكانها هنا.</p>${list.map(e => {
      const o = e.ob, on = sel === o.id, len = C.wallLen(D.room, e.wall), depth = (e.wall === 'N' || e.wall === 'S') ? D.room.W : D.room.L, name = o.custom ? 'مغسلة مصممة' : e.item ? e.item.name : 'بدون صنف';
      return `<div class="obj${on ? ' cur' : ''}"><button class="head" data-act="sel" data-id="${o.id}" aria-expanded="${on}">${e.item ? thumb(e.item) : '<span class="th noimg"></span>'}<span><b>${e.cat.name}</b><small>${esc(name)}</small></span></button>${on ? `
        ${seg('owall', C.WALLS.filter(x => e.cat.mount !== 'wall' || D.room.walls[x] !== 'none').map(x => [x, C.WALL_NAMES[x].replace('الجدار ', '')]), e.wall, `data-id="${o.id}"`)}
        <label class="rng"><span>على طول الجدار</span><input type="range" data-pos="${o.id}" min="${(e.dm.w / 2).toFixed(2)}" max="${Math.max(e.dm.w / 2, len - e.dm.w / 2).toFixed(2)}" step="0.01" value="${e.pos}"><output>${e.pos.toFixed(2)} م</output></label>
        ${e.cat.mount === 'floor' ? `<label class="rng"><span>البعد عن الجدار</span><input type="range" data-off="${o.id}" min="0" max="${Math.max(0, depth - e.dm.d).toFixed(2)}" step="0.01" value="${e.off || 0}"><output>${(e.off || 0).toFixed(2)} م</output></label>` : ''}
        ${o.cat === 'mirror' ? `<label class="rng"><span>الارتفاع عن الأرض</span><input type="range" data-y="${o.id}" min="0" max="${Math.max(0, D.room.H - e.dm.h).toFixed(2)}" step="0.01" value="${o.y != null ? o.y : DMModels.defaultY('mirror', e.dm)}"><output>${(o.y != null ? o.y : DMModels.defaultY('mirror', e.dm)).toFixed(2)} م</output></label>` : ''}
        ${o.custom || o.cat === 'faucet' ? '' : `<div class="g3">${['w', 'd', 'h'].map((k, i) => field(['العرض', 'العمق', 'الارتفاع'][i], `@${o.id}.size.${k}`, Math.round(e.dm[k] * 100), { u: 'سم', min: 1, max: 900 })).join('')}</div>${field('سعر خاص لهذه القطعة', `@${o.id}.price`, o.price, { t: 'opt', u: 'ر.س', ph: e.item && e.item.price != null ? 'سعر الصنف ' + e.item.price : '', min: 0 })}`}
        <div class="row">${e.cat.mount === 'floor' ? `<button class="btn soft" data-act="rot" data-id="${o.id}">${ico.turn} تدوير</button>` : ''}${e.cat.parent && !o.follow && D.objects.some(x => x.cat === e.cat.parent) ? `<button class="btn soft" data-act="follow" data-id="${o.id}">إرجاع فوق ${C.CATS[e.cat.parent].name}</button>` : ''}<button class="btn soft" data-act="dup" data-id="${o.id}">تكرار</button><button class="btn soft bad" data-act="del" data-id="${o.id}">حذف</button></div>` : ''}</div>`;
    }).join('')}<div class="add"><span>إضافة:</span>${C.PLACES[D.place].cats.map(c => `<button class="chip" data-act="add" data-v="${c}">${C.CATS[c].name}</button>`).join('')}</div>`;
  }
  /* عند تحريك قطعة تابعة تنفصل عن أصلها */
  function detach(o) { if (!o.follow) return; const e = C.resolve(D, find).find(x => x.ob.id === o.id); o.wall = e.wall; o.pos = e.pos; o.off = C.CATS[o.cat].mount === 'wall' ? 0 : e.off; o.follow = false; }

  function addObj(cat, code) {
    const parent = C.CATS[cat].parent && D.objects.filter(x => x.cat === C.CATS[cat].parent && !D.objects.some(y => y.cat === cat && y.parentId === x.id)).pop();
    const o = { id: C.uid('f'), cat, code: code || (S.list(cat).find(i => i.demo) || S.list(cat)[0] || {}).code || '', wall: 'N', pos: 0, off: 0 }; if (parent) { o.follow = true; o.parentId = parent.id; }
    const dm = dimOf(o); if (cat === 'tbase') o.size = { w: 180, d: 90, h: 75 };
    /* أول مكان خالٍ بمحاذاة الجدران، ثم وسط المكان */
    let ok = false; const base = C.layoutWarnings(D, find).length; D.objects.push(o);
    if (!o.follow) { const try1 = (w, p, off) => { o.wall = w; o.pos = p; o.off = off; C.clampObj(o, dimOf(o), D.room); return C.layoutWarnings(D, find).length <= base; }, offs = C.CATS[cat].free ? [.9, 1.4, 2, .4, 0] : C.CATS[cat].mount === 'wall' ? [0] : [0, .8, 1.6, 2.4];
      for (const f of offs) { for (const w of ['N', 'E', 'W', 'S']) { if (ok || D.room.walls[w] === 'none' && f === 0) continue; const L = C.wallLen(D.room, w); for (let p = dm.w / 2; p <= L - dm.w / 2 + .01 && !ok; p += .15) ok = try1(w, p, f); } if (ok) break; }
      if (!ok) { try1('N', D.room.L / 2, C.CATS[cat].mount === 'wall' ? 0 : D.room.W / 2 - dm.d / 2); toast('أضيفت القطعة، لكن لا يوجد مكان خالٍ يكفيها. حرّكها من المعاينة.', true); } }
    return o;
  }

  /* ---------- عرض السعر ---------- */
  let shots = null;
  function quoteNo() { if (!D.no) { let n = 1; S.designs.forEach(d => { if (d.no) n = Math.max(n, +String(d.no).split('-').pop() + 1); }); const t = new Date(); D.no = `DM-${String(t.getFullYear()).slice(2)}${String(t.getMonth() + 1).padStart(2, '0')}-${String(n).padStart(3, '0')}`; } return D.no; }
  function drawQuote() {
    ensureScene(); quoteNo(); res = C.compute(D, find); if (scene) { show('work'); scene.build(D, find); shots = { a: scene.snap('persp', 1500, 860), b: scene.snap('other', 900, 620), c: scene.snap('inside', 900, 620) }; } D.dirty = true; save();
    const P = D.pricing; $('#quote').innerHTML = `<aside class="qset"><h2>الكميات والسعر</h2><div class="card"><h3>الحسبة</h3><div class="g2">${field('نسبة الهدر', 'pricing.waste', P.waste, { u: '%', min: 0, max: 60 })}${field('خصم', 'pricing.discount', P.discount, { u: '%', min: 0, max: 100 })}${field('الضريبة', 'pricing.vat', P.vat, { u: '%', min: 0, max: 50 })}${field('تركيب البلاط', 'pricing.install', P.install, { u: 'ر.س/م²', min: 0 })}</div>
      <p class="lbl">أسعار الأصناف</p>${seg('vatmode', [['add', 'بدون الضريبة'], ['incl', 'شاملة الضريبة']], P.vatMode)}<p class="lbl">كمية البلاط</p>${seg('round', [['exact', 'بالمتر بالضبط'], ['tile', 'حبات كاملة'], ['box', 'كراتين كاملة']], P.round)}</div>
      <div class="card"><h3>بنود إضافية</h3>${P.extras.map((x, i) => `<div class="row ext">${field('البند', `pricing.extras.${i}.name`, x.name, { t: 'text' })}${field('السعر', `pricing.extras.${i}.price`, x.price, { t: 'opt', u: 'ر.س' })}<button class="ic" data-act="del-ext" data-i="${i}" aria-label="حذف البند">${ico.x}</button></div>`).join('')}<button class="btn soft" data-act="add-ext">إضافة بند</button></div>
      <div class="card"><h3>الزبون</h3>${field('الاسم', 'customer.name', D.customer.name, { t: 'text' })}${field('الجوال', 'customer.phone', D.customer.phone, { t: 'text' })}${field('ملاحظات تظهر في العرض', 'customer.note', D.customer.note, { t: 'text' })}<label class="ck"><input type="checkbox" data-prices ${P.showPrices ? 'checked' : ''}> إظهار سعر كل صنف للزبون</label></div>
      ${ADMIN_REQ ? `<p class="warn">هذا تصميم طلب <b dir="ltr">#${esc(ADMIN_REQ)}</b>${D.customer.name ? ` — العميل: ${esc(D.customer.name)}` : ''}</p>` : `<button class="btn gold sendbtn" data-act="send">${D.sent ? 'أرسل التعديلات كطلب جديد' : 'أرسل التصميم واطلب التنفيذ من تمّ'}</button>${D.sent ? `<p class="muted">انبعت هذا التصميم بطلب رقم <b dir="ltr">#${esc(D.sent)}</b></p>` : ''}`}<div class="row"><button class="btn" data-act="print">طباعة أو حفظ PDF</button><button class="btn ghost" data-act="step" data-v="2">تعديل التصميم</button></div></aside><div id="sheet"></div>`; drawSheet();
  }
  function drawSheet() {
    res = C.compute(D, find); const P = D.pricing, sp = P.showPrices, A = res.areas, nums = {}; let n = 0; const rows = res.lines.map(l => { n++; if (l.group === 'obj') D.objects.filter(o => o.id === l.key || (!l.custom && !l.own && l.item && C.codeKey(o.code) === l.item.code && l.label !== 'سطح طاولة')).forEach(o => { if (!nums[o.id]) nums[o.id] = n; }); return Object.assign({ n }, l); });
    const hard = res.warn.filter(w => !w.soft);
    $('#sheet').innerHTML = `<article class="sheet"><header><img src="../assets/img/logo.svg" alt="تمّ DONE"><div><h1>تصميم وعرض سعر</h1><p>${C.PLACES[D.place].name} <bdi dir="ltr">${D.room.L} × ${D.room.W} × ${D.room.H} m</bdi></p></div><dl><dt>الرقم</dt><dd dir="ltr">${esc(D.no)}</dd><dt>التاريخ</dt><dd>${new Date().toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { year: 'numeric', month: 'long', day: 'numeric' })}</dd>${D.customer.name ? `<dt>الزبون</dt><dd>${esc(D.customer.name)}</dd>` : ''}${D.customer.phone ? `<dt>الجوال</dt><dd dir="ltr">${esc(D.customer.phone)}</dd>` : ''}</dl></header>
      ${res.demo ? '<p class="stamp">نسخة تجريبية: فيها أصناف أو أسعار تجريبية، ولا تُعتمد كعرض سعر.</p>' : ''}${hard.length ? `<div class="stamp"><b>العرض غير مكتمل:</b> ${hard.map(w => esc(w.t)).join('، ')}</div>` : ''}
      ${shots ? `<img class="main" src="${shots.a}" alt="منظور التصميم"><div class="duo"><img src="${shots.b}" alt="منظور من اليمين"><img src="${shots.c}" alt="منظور من الداخل">` : '<div class="duo">'}<div class="mini">${DMPlan.svg(D, find, { nums, id: 'q' })}</div></div>
      <table><thead><tr><th>#</th><th>الصنف</th><th>المكان</th><th>الكمية</th>${sp ? '<th>السعر</th><th>المجموع</th>' : ''}</tr></thead><tbody>${rows.map(l => `<tr><td>${l.n}</td><td><div class="it">${l.item ? thumb(l.item) : l.custom ? '<img class="th" src="assets/basin-custom.jpg" alt="">' : '<span class="th none"></span>'}<div><strong>${esc(l.name)}</strong>${l.code ? `<bdi>${esc(l.code)}</bdi>` : ''}${l.demo ? '<i class="tag demo">تجريبي</i>' : ''}</div></div></td><td>${esc(l.label)}${l.net != null ? `<small>${qty(l.net)} ${C.UNITS[l.unit]} صافي</small>` : ''}${l.detail ? `<small class="calc">${esc(l.detail)}</small>` : ''}</td><td><b>${qty(l.qty)}</b> ${C.UNITS[l.unit]}${l.pieces ? `<small>${l.pieces} حبة${l.boxes ? `، ${l.boxes} كرتون` : ''}</small>` : ''}</td>${sp ? `<td>${l.price == null ? '<b class="noprice">غير مدخل</b>' : money(l.price)}</td><td><b>${money(l.total)}</b></td>` : ''}</tr>`).join('')}</tbody></table>
      <div class="sum"><p class="muted">الكميات محسوبة من مقاسات المكان بعد خصم الأبواب والنوافذ، مع ${qty(C.num(P.waste) || 0)}% هدر للقص.</p><dl>${sp ? `<dt>المجموع</dt><dd>${money(res.sub)}</dd>${res.disc ? `<dt>خصم ${qty(res.discPct)}%</dt><dd>${money(-res.disc)}</dd>` : ''}<dt>قبل الضريبة</dt><dd>${money(res.before)}</dd><dt>ضريبة القيمة المضافة ${qty(C.num(P.vat) || 0)}%</dt><dd>${money(res.vat)}</dd>` : ''}<dt class="t">${hard.length ? 'المجموع حتى الآن' : 'الإجمالي'}</dt><dd class="t">${money(res.total)} ر.س</dd></dl></div>
      ${D.customer.note ? `<p class="cn">${esc(D.customer.note)}</p>` : ''}<footer>المناظير توضيحية، والأشكال مبنية على مقاسات الأصناف. تُعتمد المقاسات النهائية بعد الرفع من الموقع.</footer></article>`;
  }

  /* ---------- الأصناف ---------- */
  function browse(target, cat) {
    const list = S.list(cat), cur = getTarget(target); let lim = 120;
    dialog(`<div class="dh"><h2>${C.CATS[cat].name}</h2><input id="q" type="search" placeholder="ابحث بالرقم أو الاسم" aria-label="بحث"><button class="ic" data-close aria-label="إغلاق">${ico.x}</button></div><div class="grid" id="gr"></div>`, 'wide');
    const draw = () => { const q = C.codeKey($('#q').value).toLowerCase(), l = list.filter(i => !q || (i.code + i.name).toLowerCase().replace(/\s/g, '').includes(q)); $('#gr').innerHTML = l.slice(0, lim).map(i => `<button class="gi" data-code="${esc(i.code)}" aria-pressed="${i.code === cur}">${thumb(i, 'gt')}<bdi>${esc(i.code)}</bdi><strong>${esc(i.name)}</strong><small>${sizeTxt(i)}</small><small>${priceTxt(i)}</small>${tag(i)}</button>`).join('') + (l.length > lim ? `<p class="muted">يظهر ${lim} من ${l.length}. <button type="button" class="btn tiny soft" data-more>عرض المزيد</button></p>` : '') || '<p class="muted">لا توجد أصناف بهذا البحث.</p>'; };
    draw(); $('#q').oninput = () => { lim = 120; draw(); }; $('#gr').onclick = e => { if (e.target.closest('[data-more]')) { lim += 240; return draw(); } const b = e.target.closest('.gi'); if (!b) return; setTarget(target, b.dataset.code); $('#dlg').close(); live(); drawPanel(); };
  }
  let cf = '';
  function catalog() {
    const all = S.list(), real = all.filter(i => !i.demo), np = real.filter(i => C.num(i.price) == null).length;
    dialog(`<div class="dh"><h2>الأصناف</h2><p class="muted">${real.length} صنف حقيقي${np ? `، منها ${np} بدون سعر` : ''}، و${all.length - real.length} تجريبي</p><button class="ic" data-close aria-label="إغلاق">${ico.x}</button></div>
      <div id="impout"></div>
      <div class="row bar"><input id="q" type="search" placeholder="ابحث بالرقم أو الاسم" aria-label="بحث" value="${esc(cf)}"><button class="btn tiny" data-act="new-item">إضافة صنف</button>${all.length > real.length ? '<button class="btn tiny soft bad" data-act="purge">حذف الأصناف التجريبية</button>' : ''}</div><div class="grid" id="gr"></div>`, 'wide');
    const draw = () => { cf = $('#q').value; const q = C.codeKey(cf).toLowerCase(), l = all.filter(i => !q || (i.code + i.name + C.CATS[i.cat].name).toLowerCase().replace(/\s/g, '').includes(q)); $('#gr').innerHTML = l.slice(0, 200).map(i => `<button class="gi" data-code="${esc(i.code)}">${thumb(i, 'gt')}<bdi>${esc(i.code)}</bdi><strong>${esc(i.name)}</strong><small>${C.CATS[i.cat].name}، ${sizeTxt(i)}</small><small>${priceTxt(i)}</small>${tag(i)}</button>`).join('') + (l.length > 200 ? `<p class="muted">يظهر أول 200 من ${l.length}. استخدم البحث للباقي.</p>` : ''); };
    draw(); $('#q').oninput = draw; $('#gr').onclick = e => { const b = e.target.closest('.gi'); if (b) editItem(b.dataset.code, catalog); };
  }
  const report = (t, bad) => `<div class="warn ok"><p><b>${esc(t)}</b></p>${bad.slice(0, 30).map(b => `<p>${esc(b)}</p>`).join('')}${bad.length > 30 ? `<p>و${bad.length - 30} ملاحظة أخرى</p>` : ''}</div>`;
  function after() { catalog(); if (D && step < 3) { live(); drawPanel(); } else if (D) drawSheet(); else if (!D) home(); }
  async function importImages(files) {
    const fs = files.filter(f => /\.(jpe?g|png|webp|avif|jfif|gif|bmp)$/i.test(f.name)), bad = [], put = new Map(); let added = 0, upd = 0;
    for (let i = 0; i < fs.length; i++) {
      $('#impout').innerHTML = `<div class="warn ok"><p>قراءة الصور ${i + 1} من ${fs.length}</p></div>`; const f = fs[i], p = C.parseFile(f.webkitRelativePath || f.name), known = find(p.codes[0]);
      if (!p.matched && !known) { bad.push(`${f.name}: لا يوجد رقم صنف في اسم الملف`); continue; }
      try { const cat = (known && known.cat) || p.cat || 'other', r = await S.readImage(f, cat === 'tile');
        for (const c of p.codes) { if (put.has(c)) { bad.push(`${c}: له أكثر من صورة، اعتُمدت الأولى`); continue; } const old = find(c); old ? upd++ : added++; const it = Object.assign({ name: p.name || '', cat, unit: C.CATS[cat].unit, w: null, h: null, d: null, price: null, box: null, demo: false }, old, { code: c, img: r.img }); if (cat !== 'tile') { it.color = r.color; it.cut = r.cut; } if (p.size && cat === 'tile' && !it.w) { it.w = p.size.w; it.h = p.size.h; } put.set(c, it); }
      } catch (x) { bad.push(`${f.name}: ${x.message}`); }
      if (put.size >= 40) { await S.putItems(Array.from(put.values()).filter(x => !x._s)); put.forEach(x => { const s = find(x.code); if (s) put.set(x.code, { _s: 1, code: x.code }); }); }
      if (i % 5 === 0) await new Promise(r => setTimeout(r));
    }
    await S.putItems(Array.from(put.values()).filter(x => !x._s)); after(); $('#impout').innerHTML = report(`${added} صنف جديد، و${upd} صنف تحدّثت صورته.`, bad);
  }
  const FIN = [['', 'تلقائي'], ['chrome', 'كروم'], ['gold', 'ذهبي'], ['black', 'أسود']], SHAPES = { basin: [['cabinet', 'مع خزانة'], ['wall', 'معلقة'], ['vessel', 'فوق سطح']], mirror: [['rect', 'مستطيلة'], ['round', 'دائرية'], ['arch', 'بقوس']], shower: [['box', 'كابينة'], ['walkin', 'لوح زجاج']], mixer: [['column', 'عمود'], ['hidden', 'مخفي']], toilet: [['hung', 'معلق'], ['tank', 'مع خزان']], wardrobe: [['closed', 'بأبواب'], ['open', 'مفتوحة']], seat: [['sofa', 'كنبة'], ['outdoor', 'خارجية'], ['bench', 'بنش']], table: [['block', 'مستطيلة'], ['round', 'دائرية']] };
  function editItem(code, back, target) {
    const old = find(code) || {}, p = C.parseFile(code || ''), it = Object.assign({ code: code || '', name: '', cat: p.cat || 'tile', price: null }, old); let img = old.demo ? '' : (old.img || ''), extra = {};
    const inp = (l, k, v, u) => `<label class="f"><span>${l}</span><span class="in"><input id="i-${k}" value="${val(v)}" ${['code', 'name'].includes(k) ? '' : 'inputmode="decimal"'} ${k === 'code' ? 'dir="ltr"' : ''}>${u ? `<em>${u}</em>` : ''}</span></label>`;
    const body = () => { const c = $('#i-cat') ? $('#i-cat').value : it.cat, u = C.CATS[c].unit, sh = SHAPES[c]; $('#i-more').innerHTML = `<div class="g3">${inp('العرض', 'w', it.w, 'سم')}${u === 'pc' ? inp('العمق', 'd', it.d, 'سم') : ''}${inp(u === 'm2' ? 'الطول' : 'الارتفاع', 'h', it.h, 'سم')}${c === 'tile' ? inp('في الكرتون', 'box', it.box, 'م²') : ''}</div><div class="g2">${inp('السعر', 'price', it.price, 'ر.س / ' + C.UNITS[u])}${sh ? `<label class="f"><span>الشكل في المعاينة</span><select id="i-shape">${sh.map(x => `<option value="${x[0]}" ${x[0] === it.shape ? 'selected' : ''}>${x[1]}</option>`).join('')}</select></label>` : ''}${u === 'pc' ? `<label class="f"><span>لون المعدن</span><select id="i-finish">${FIN.map(x => `<option value="${x[0]}" ${x[0] === (it.finish || '') ? 'selected' : ''}>${x[1]}</option>`).join('')}</select></label>` : ''}</div>`; };
    dialog(`<div class="dh"><h2>${old.code ? 'تعديل صنف' : 'صنف جديد'}</h2><button class="ic" data-close aria-label="إغلاق">${ico.x}</button></div>${old.demo ? '<p class="warn">هذا صنف تجريبي. لإدخال صنف حقيقي أضفه برقمه، أو غيّر الرقم هنا.</p>' : ''}<div class="edit"><div><div id="i-img">${old.code ? thumb(old, 'gt') : '<span class="gt noimg">بدون صورة</span>'}</div><span class="btn tiny soft">اختيار صورة<input type="file" id="i-file" accept="image/*"></span></div><div><div class="g2">${inp('رقم الصنف', 'code', it.code)}<label class="f"><span>النوع</span><select id="i-cat">${Object.keys(C.CATS).map(k => `<option value="${k}" ${k === it.cat ? 'selected' : ''}>${C.CATS[k].name}</option>`).join('')}</select></label></div>${inp('الاسم', 'name', it.name)}<div id="i-more"></div><p id="i-err" class="err"></p></div></div><div class="row end">${old.code ? '<button class="btn soft bad" id="i-del">حذف الصنف</button>' : ''}<button class="btn" id="i-save">حفظ</button></div>`, 'mid');
    body(); $('#i-cat').onchange = body; const fin = () => { if (back) back(); else $('#dlg').close(); if (D && step < 3) { live(); drawPanel(); } else if (D) drawSheet(); };
    $('#i-file').onchange = async e => { try { const r = await S.readImage(e.target.files[0], $('#i-cat').value === 'tile'); img = r.img; extra = { color: r.color, cut: r.cut }; $('#i-img').innerHTML = `<img class="gt" src="${img}" alt="">`; } catch (x) { $('#i-err').textContent = x.message; } };
    if (old.code) $('#i-del').onclick = async () => { await S.removeItems([old.code]); fin(); };
    $('#i-save').onclick = async () => {
      const g = k => { const e = $('#i-' + k); return e ? e.value.trim() : ''; }, c = C.codeKey(g('code')), err = t => { $('#i-err').textContent = t; }; if (!c) return err('أدخل رقم الصنف');
      if (c !== it.code && find(c)) return err(`الرقم ${c} مسجل لصنف آخر`); const cat = g('cat'), n = { code: c, cat, unit: C.CATS[cat].unit, name: g('name'), demo: !!old.demo && c === old.code };
      for (const k of ['price', 'w', 'd', 'h', 'box']) { const t = g(k), v = C.num(t); if (t && (v == null || v < 0)) return err('راجع الأرقام: «' + t + '» غير مفهوم'); n[k] = t ? v : null; } n.shape = g('shape') || old.shape; n.finish = g('finish') || undefined;
      const keep = Object.assign({}, old, extra, n); if (img) keep.img = img; else if (c !== old.code) delete keep.img; await S.putItems([keep]); if (target) setTarget(target, c); toast('حُفظ الصنف ' + c); fin();
    };
  }
  function download(name, text, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }

  /* ---------- الأحداث ---------- */
  const setPath = (path, v) => { let o = D, k; if (path[0] === '@') { const i = path.indexOf('.'); o = ob(path.slice(1, i)); path = path.slice(i + 1); } const p = path.split('.'); k = p.pop(); p.forEach(x => { if (!o[x]) { o[x] = {}; if (x === 'size') { const z = dimOf(o); o[x] = { w: Math.round(z.w * 100), d: Math.round(z.d * 100), h: Math.round(z.h * 100) }; } } o = o[x]; }); o[k] = v; D.dirty = true; };
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.dataset.bind) { const k = t.dataset.t; let v = t.value; if (k !== 'text') { v = C.num(v); const bad = (t.value.trim() === '' ? k !== 'opt' : v == null) || (v != null && ((t.dataset.min && v < +t.dataset.min) || (t.dataset.max && v > +t.dataset.max))); t.classList.toggle('bad', !!bad); t.setAttribute('aria-invalid', !!bad); if (bad) return; } setPath(t.dataset.bind, v); if (t.dataset.bind === 'surf.tileH') D.surf.full = {};
      if (/^room|^@/.test(t.dataset.bind)) { D.objects.forEach(o => C.clampObj(o, dimOf(o), D.room)); D.room.openings.forEach(q => { q.pos = C.clamp(q.pos, q.w / 2, C.wallLen(D.room, q.wall) - q.w / 2); }); } if (step === 3) { drawSheet(); queueSave(); } else live(); return; }
    if (t.id === 'quick') { quick = t.value; $('#quickout').innerHTML = quickOut(); return; }
    if ('codeIn' in t.dataset) { const p = t.closest('.pick'), c = C.codeKey(t.value), m = setTarget(p.dataset.target, c); p.querySelector('.out').innerHTML = m ? `<div class="res miss"><p>${esc(m)}</p></div>` : resultCard(c, p.dataset.target); if (!m) live(); return; }
    const r = t.dataset.pos || t.dataset.off || t.dataset.y; if (r) { const o = ob(r), v = +t.value; if (t.dataset.y) o.y = v; else { detach(o); if (t.dataset.pos) o.pos = v; else o.off = v; C.clampObj(o, dimOf(o), D.room); } t.nextElementSibling.textContent = v.toFixed(2) + ' م'; live(); }
    if ('paint' in t.dataset) { D.surf.paint = t.value; live(); }
  });
  document.addEventListener('change', e => {
    const t = e.target; if (D && !t.closest('dialog')) D.dirty = true; if (t.dataset.bind) { if (t.classList.contains('bad')) toast(t.dataset.min ? `القيمة يجب أن تكون بين ${t.dataset.min} و${t.dataset.max || 'أكثر'}` : 'أدخل رقماً صحيحاً', true); else if (step === 0 && /^room\.[LWH]$/.test(t.dataset.bind)) drawPanel(); return; }
    if (t.dataset.opw) { const q = D.room.openings[+t.dataset.opw]; q.wall = t.value; q.pos = C.clamp(q.pos, q.w / 2, C.wallLen(D.room, q.wall) - q.w / 2); live(); drawPanel(); }
    if (t.dataset.quote) { ob(t.dataset.quote).quote = t.checked; live(); } if ('prices' in t.dataset) { D.pricing.showPrices = t.checked; drawSheet(); } if (t.dataset.pos || t.dataset.off) drawPanel();
  });
  document.addEventListener('click', async e => {
    if (e.target.closest('[data-close]')) return $('#dlg').close(); const b = e.target.closest('[data-act]'); if (!b) return; const d = b.dataset, v = d.v, o = d.id && D && ob(d.id);
    if (!DoneLink.admin && /^(catalog|edit-item|new-item|purge|tpl|backup)$/.test(d.act)) return;
    if (D && !/^(home|catalog|step|next|view|pins|pin|sel|browse|print|edit-item|new-item|try|send)$/.test(d.act)) D.dirty = true;
    switch (d.act) {
      case 'home': home(); break; case 'catalog': cf = ''; catalog(); break; case 'step': go(+v); break; case 'next': go(step + 1); break;
      case 'start': D = C.newDesign(v); quick = ''; if (scene) scene.mode = 'persp'; go(0); break; case 'open': D = JSON.parse(JSON.stringify(S.designs.get(d.id))); go(0); break;
      case 'del-design': if (await ask('حذف التصميم؟', 'سيُحذف التصميم نهائياً من هذا الجهاز.', 'حذف')) { await S.removeDesign(d.id); home(); } break;
      case 'view': if (scene) scene.view(v); break; case 'pins': pins = !pins; drawView(); drawPins(); break; case 'pin': case 'sel': pick(sel === d.id && d.act === 'sel' ? null : d.id, true); break;
      case 'wall': D.room.walls[d.w] = v; if (v === 'tile' && !D.surf.codes[d.w]) D.surf.codes[d.w] = tiled().map(w => D.surf.codes[w]).find(Boolean) || ''; D.objects.forEach(x => { if (C.CATS[x.cat].mount === 'wall' && !x.follow && D.room.walls[x.wall] === 'none') { const w = C.WALLS.find(k => D.room.walls[k] !== 'none'); if (w) { x.wall = w; C.clampObj(x, dimOf(x), D.room); } } }); live(); drawPanel(); break;
      case 'wall-all': { const c = D.surf.codes[d.w]; tiled().forEach(w => { D.surf.codes[w] = c; }); live(); drawPanel(); toast(c ? `استُخدم ${c} لكل الجدران المبلّطة` : 'أُفرغ رقم الصنف من كل الجدران'); break; }
      case 'add-open': { const q = v === 'door' ? { type: 'door', wall: 'S', w: .9, h: Math.min(2.1, D.room.H), sill: 0 } : { type: 'window', wall: 'W', w: Math.min(1, D.room.W * .8), h: Math.min(1, D.room.H * .4), sill: C.r2(D.room.H * .4) }; q.id = C.uid('o'); q.pos = C.r2(C.wallLen(D.room, q.wall) / 2); D.room.openings.push(q); live(); drawPanel(); break; }
      case 'del-open': D.room.openings.splice(+d.i, 1); live(); drawPanel(); break;
      case 'try': quick = v; drawPanel(); break;
      case 'use': { const c = C.codeKey(quick); if (v === 'add') { const it = find(c), n = addObj(it.cat, c); toast(`أضيف ${it.name || c}`); quick = ''; live(); drawPanel(); void n; } else { if (v === 'all') { if (!tiled().length) C.WALLS.forEach(w => { if (D.room.walls[w] === 'paint') D.room.walls[w] = 'tile'; }); setTarget('wall:all', c); } else if (C.WALLS.includes(v)) { D.room.walls[v] = 'tile'; D.surf.codes[v] = c; } else D.surf[v] = c; toast('استُخدم الصنف ' + c); quick = ''; live(); drawPanel(); } break; }
      case 'browse': { const p = b.closest('.pick'); browse(p.dataset.target, p.dataset.cat); break; }
      case 'add': { const n = addObj(v); if (step === 2) sel = n.id; live(); drawPanel(); const c = document.querySelector('.cur'); if (c) c.scrollIntoView({ block: 'nearest' }); break; }
      case 'del': D.objects = D.objects.filter(x => x !== o); if (sel === d.id) sel = null; live(); drawPanel(); break;
      case 'dup': { const n = JSON.parse(JSON.stringify(o)); n.id = C.uid('f'); detach(o); n.follow = false; n.wall = o.wall; n.pos = o.pos + dimOf(o).w + .05; n.off = o.off; C.clampObj(n, dimOf(n), D.room); D.objects.push(n); sel = n.id; live(); drawPanel(); break; }
      case 'rot': o.rot = ((o.rot || 0) + 1) % 4; live(); break; case 'follow': o.follow = true; live(); drawPanel(); break;
      case 'owall': detach(o); o.wall = v; o.off = 0; C.clampObj(o, dimOf(o), D.room); live(); drawPanel(); break;
      case 'basin-mode': if (v === 'custom') { o.custom = C.newBasin(); o.custom.w = Math.min(120, Math.round(C.wallLen(D.room, o.wall) * 100)); o.custom.mat = D.surf.codes[o.wall] || tiled().map(w => D.surf.codes[w]).find(Boolean) || ''; } else delete o.custom; C.clampObj(o, dimOf(o), D.room); live(); drawPanel(); break;
      case 'bz': o.custom[d.k] = d.k === 'bowls' ? +v : v; live(); drawPanel(); break;
      case 'vatmode': D.pricing.vatMode = v; drawQuoteSeg(b); break; case 'round': D.pricing.round = v; drawQuoteSeg(b); break;
      case 'add-ext': D.pricing.extras.push({ id: C.uid('x'), name: '', price: null }); drawQuote(); break; case 'del-ext': D.pricing.extras.splice(+d.i, 1); drawQuote(); break;
      case 'send': sendDesign(); break;
      case 'print': print(); break; case 'edit-item': editItem(d.code); break; case 'new-item': editItem(d.code || '', $('#dlg').open ? catalog : null, d.target); break;
      case 'tpl': download('قالب-الأسعار.csv', S.template(), 'text/csv'); break; case 'backup': download('done-design-backup.json', S.backup(), 'application/json'); break;
      case 'purge': if (await ask('حذف الأصناف التجريبية؟', 'التصاميم التي تستخدمها ستطلب منك أصنافاً بديلة.', 'حذف')) { await S.removeItems(S.list().filter(i => i.demo).map(i => i.code)); after(); } else catalog(); break;
    }
  });
  function drawQuoteSeg(b) { b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); drawSheet(); save(); }

  DMPlan.bind($('#plan'), {
    select: id => { if (id !== sel) pick(id); }, center: id => { const e = C.resolve(D, find).find(x => x.ob.id === id), f = C.footprint({ wall: e.wall, pos: e.pos, off: e.off }, e.dm, D.room); return [(f.x0 + f.x1) / 2, (f.y0 + f.y1) / 2]; },
    move: (id, x, y) => { const o = ob(id); if (!o) return; D.dirty = true; detach(o); C.place(o, dimOf(o), D.room, x, y, C.CATS[o.cat].mount === 'wall'); live(); }, done: () => drawPanel()
  });

  /* ===== إرسال التصميم لتمّ: يوصل كطلب لصفحة المدير ===== */
  const UNIT_AR = { m2: 'م²', m: 'م.ط', pc: 'قطعة' };
  function sendDesign() {
    if (typeof DoneAPI === 'undefined') return toast('الإرسال غير متاح حالياً', true);
    const r = C.compute(D, find);
    if (!r.lines.length) return toast('صمّم المكان واختر الأصناف أولاً', true);
    const sess = DoneAPI.customerSession() || {};
    const name0 = sess.name || D.customer.name || '', ph = sess.phone ? '0' + DoneAPI.normPhone(sess.phone) : (D.customer.phone || '');
    const cities = (typeof CITIES !== 'undefined' ? CITIES.ar : []);
    dialog(`<div class="dh"><h2>أرسل تصميمك لتمّ</h2><button class="ic" data-close aria-label="إغلاق">${ico.x}</button></div>
      <p class="lead">بنشوف تصميمك وبنرجعلك بالسعر النهائي وموعد التنفيذ.</p>
      <form id="sendf" class="sendf" novalidate>
        <label class="f"><span>الاسم</span><span class="in"><input id="sName" autocomplete="name" value="${val(name0)}"></span></label>
        <label class="f"><span>رقم الجوال</span><span class="in"><input id="sPhone" type="tel" inputmode="tel" dir="ltr" placeholder="05XXXXXXXX" maxlength="13" value="${val(ph)}"></span></label>
        <label class="f"><span>المدينة</span><select id="sCity"><option value="">اختر المدينة</option>${cities.map((c, i) => `<option value="${i}">${esc(c)}</option>`).join('')}</select></label>
        <label class="f"><span>ملاحظات (اختياري)</span><span class="in"><input id="sNote" value="${val(D.customer.note)}"></span></label>
        <p class="err" id="sErr"></p>
        <div class="row end"><button type="button" class="btn ghost" data-close>إلغاء</button><button class="btn" id="sGo">إرسال الطلب</button></div>
      </form>`, 'small');
    $('#sendf').onsubmit = async ev => {
      ev.preventDefault();
      const name = $('#sName').value.trim(), p = DoneAPI.normPhone($('#sPhone').value), city = $('#sCity').value;
      const err = name.length < 2 ? 'اكتب اسمك' : !/^5\d{8}$/.test(p) ? 'اكتب رقم جوال صحيح يبدأ بـ 05' : city === '' ? 'اختر المدينة' : '';
      $('#sErr').textContent = err; if (err) return;
      const btn = $('#sGo'); btn.disabled = true; btn.textContent = 'جاري الإرسال…';
      try {
        if (!sess.phone || DoneAPI.normPhone(sess.phone) !== p || !sess.name) await DoneAPI.customerRegister(name, p);
        D.customer.name = name; D.customer.phone = '0' + p; D.customer.note = $('#sNote').value.trim();
        const rr = C.compute(D, find), A = rr.areas;
        const lines = rr.lines.map(l => ({ code: l.code || '', name: l.name || '', label: l.label || '', unit: l.unit || 'pc', qty: l.qty, price: l.price, total: l.total, demo: !!l.demo, own: !!l.own, custom: !!l.custom }));
        const items = rr.lines.filter(l => l.item && !l.item.base).map(l => { const it = Object.assign({}, l.item); delete it.img; return it; });
        const doc = JSON.parse(JSON.stringify(D)); delete doc.dirty;
        const place = C.PLACES[D.place].name, size = `${D.room.L} × ${D.room.W} × ${D.room.H} م`;
        const data = {
          services: ['design'], property: '', area: C.r2(A.floor), material: '', needDesign: true, cabinetType: '', adsItems: [],
          notes: `صمم بنفسك: ${place} ${size}` + (D.customer.note ? '\n' + D.customer.note : ''), photos: [],
          city, district: '', address: '', date: '', slot: '', name, phone: '+966' + p, email: '', contact: 'whatsapp', source: 'design',
          quote: { lines: lines.map(l => ({ k: l.name, q: l.qty, u: l.unit, p: l.total })), ex: rr.before, vat: rr.vat, inc: rr.total },
          design: { no: quoteNo(), place: D.place, placeName: place, room: { L: D.room.L, W: D.room.W, H: D.room.H }, lines, items,
            totals: { sub: rr.sub, disc: rr.disc, before: rr.before, vat: rr.vat, total: rr.total }, doc }
        };
        const req = await DoneAPI.createRequest(data);
        D.sent = req.id; D.dirty = true; save();
        dialog(`<div class="sent"><div class="sent__ok">✓</div><h2>وصل طلبك</h2><p class="lead">رقم طلبك <b dir="ltr">#${esc(req.id)}</b>. فريق تمّ رح يراجع التصميم ويتواصل معك بالسعر النهائي.<br>والتنفيذ؟ لا تشيل همّ… قلنالك <b>تمّ</b></p>
          <div class="row end"><a class="btn ghost" href="../">طلباتي على موقع تمّ</a><button class="btn" data-close>تمام</button></div></div>`, 'small');
      } catch (x) {
        console.error(x); btn.disabled = false; btn.textContent = 'إرسال الطلب';
        $('#sErr').textContent = 'ما انبعت الطلب، تأكد من الإنترنت وجرّب مرة ثانية';
      }
    };
  }

  let ADMIN_REQ = null;
  DoneLink.prices().then(() => S.open()).then(async () => {
    const r = await DoneLink.fromHash();
    if (r && r.doc) {
      if (r.items.length) await S.putItems(r.items.filter(i => !S.find(i.code)));
      ADMIN_REQ = r.id; D = C.upgrade(r.doc); D.id = 'req-' + r.id; go(3); toast('فتحت تصميم الطلب #' + r.id);
    } else { home(); if (r && r.error) toast(r.error, true); }
    document.body.classList.add('ready');
  });
  window.DMApp = { get design() { return D; }, get scene() { ensureScene(); return scene; }, get result() { return res; } };
})();
