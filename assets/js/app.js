/* DONE | تمّ — UI logic */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  let lang = 'ar';
  try { lang = localStorage.getItem('done.lang') || 'ar'; } catch {}
  const t = (k) => (I18N[lang] && I18N[lang][k]) || I18N.ar[k] || k;

  const form = $('#reqForm');
  let step = 1;
  const TOTAL = 3;   // services → location & date → preferred contact
  let photos = []; // { file, url }

  /* ---------- Icons ---------- */
  const paintIcons = (root = document) =>
    $$('[data-icon]', root).forEach((el) => {
      if (!el.querySelector('svg')) el.insertAdjacentHTML('afterbegin', svg(el.dataset.icon));
    });

  /* ---------- Rendering ---------- */
  // "Kitchen tops (Marble - Porcelain)" → name, then the bracket part on its own line
  const splitTitle = (t) => {
    const i = t.indexOf('(');
    return i > 0 ? `${t.slice(0, i).trim()}<small class="quick__sub">${t.slice(i)}</small>` : t;
  };

  // Services with a calculator (calculators.js) open it first; the others go straight to the request
  const CALC_IDS = ['kitchen', 'sink', 'table', 'glass', 'mosaic', 'ads', 'porcelain', 'marble', 'carpet', 'grass'];
  const hasCalc = (s) => CALC_IDS.includes(s.id);
  const svcLink = (s) => (hasCalc(s) ? `href="#calc-${s.id}" data-open-calc="${s.id}"` : `href="#request" data-preselect="${s.id}"`);

  function renderServices() {
    $('#megaGrid').innerHTML = SERVICES.filter((s) => !s.hidden).map((s) => `
      <a ${svcLink(s)} class="mega__item ${s.tone === 'featured' ? 'mega__item--featured' : ''}">
        <img src="${s.img}" onerror="this.onerror=null;this.src='${s.fallback}'" alt="" width="96" height="58">
        <span class="mega__text">
          <b>${s[lang].t}${s.tone === 'featured' ? `<em>${t('service.featured')}</em>` : ''}</b>
          <small>${s[lang].d}</small>
        </span>
      </a>`).join('');

    const picked = getPicked();
    // merged services (sink, table, design, marble) stay in the form so a calculator / the design
    // option can tick them; they only show when ticked
    $('#svcPick').innerHTML = SERVICES.map((s) => `
      <label ${s.hidden && !picked.includes(s.id) ? 'hidden' : ''} ${s.hidden ? 'data-merged' : ''}>
        <input type="checkbox" name="services" value="${s.id}" ${picked.includes(s.id) ? 'checked' : ''}>
        <span class="opt"><img class="opt__img" src="${s.img}" onerror="this.onerror=null;this.src='${s.fallback}'" alt="" width="64" height="40"><span>${s[lang].t}</span></span>
      </label>`).join('');


    const city = $('#city').value;
    $('#city').innerHTML = `<option value="">${t('f.cityPh')}</option>` +
      CITIES.ar.map((c, i) => `<option value="${i}">${CITIES[lang][i]}</option>`).join('');
    $('#city').value = city;

    // clear "Request ..." buttons on the home page
    $('#quickGrid').innerHTML = `
      <a href="design/" class="quick__item quick__item--featured quick__item--design">
        <span class="quick__img"><img src="design/assets/place-majlis.jpg" alt="" loading="lazy"><em class="quick__badge">${svg('design')}${t('dy.open')}</em></span>
        <span class="quick__body">
          <span class="quick__ico">${svg('design')}</span>
          <span class="quick__label">${t('dy.t')}</span>
          <span class="quick__note">${t('dy.n')}</span>
          <span class="quick__chev" aria-hidden="true">${svg('arrow')}</span>
        </span>
      </a>` + SERVICES.filter((s) => !s.hidden).map((s) => `
      <a ${svcLink(s)} class="quick__item ${s.tone === 'featured' ? 'quick__item--featured' : ''}">
        <span class="quick__img"><img src="${s.img}" onerror="this.onerror=null;this.src='${s.fallback}'" alt="" loading="lazy">${hasCalc(s) ? `<em class="quick__badge">${svg('ruler')}${t('kc.open')}</em>` : ''}</span>
        <span class="quick__body">
          <span class="quick__ico">${svg(s.icon)}</span>
          <span class="quick__label">${splitTitle(s[lang].t)}</span>
          ${s[lang].n ? `<span class="quick__note">${s[lang].n}</span>` : ''}
          <span class="quick__chev" aria-hidden="true">${svg('arrow')}</span>
        </span>
      </a>`).join('');

    observeReveal();
  }

  function applyLang() {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title = lang === 'ar' ? 'تمّ | DONE — قياس، تصميم، تركيب' : 'DONE | تمّ — Measure, Design, Install';
    $$('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
    $$('[data-i18n-ph]').forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
    renderServices();
    if (known) applyKnown(known);
    if (!$('#orders').hidden) renderOrders();
    $$('.err').forEach((e) => { if (e.textContent && e.dataset.key) e.textContent = t(e.dataset.key); });
  }

  /* ---------- Wizard ---------- */
  const getPicked = () => $$('input[name="services"]:checked').map((i) => i.value);
  const val = (n) => form.elements[n];

  // measure (+ design): the service is already known, so the request starts at "location & date"
  const DIRECT = ['measure', 'design', 'aluminium', 'cabinets'];
  document.addEventListener('change', (e) => {
    if (e.target.id === 'addDesign') {
      const d = form.querySelector('input[name="services"][value="design"]');
      const m = form.querySelector('input[name="services"][value="measure"]');
      if (d) d.checked = e.target.checked;
      if (m && !m.checked && !e.target.checked) m.checked = true;   // never leave the request with nothing
      syncPicks();
    } else if (e.target.name === 'services') syncPicks();
  });
  let firstStep = 1;
  // a returning customer (same mobile) keeps the location + contact method of the last request:
  // step 2 shows only the date, and step 3 (contact) is skipped
  let lastStep = TOTAL, known = null, locEdited = false;
  function applyKnown(d) {
    known = (d && d.city && !locEdited) ? d : null;
    if (known) {
      val('city').value = known.city;
      val('district').value = known.district || '';
      val('address').value = known.address || '';
      const r = form.querySelector(`input[name="contact"][value="${known.contact}"]`);
      if (r) r.checked = true;
      $('#locKnownTxt').textContent = [CITIES[lang][known.city], known.district, known.address].filter(Boolean).join('، ') +
        ' · ' + t('c.' + (known.contact || 'whatsapp'));
    }
    $('#locKnown').hidden = !known;
    $('#locFields').hidden = !!known;
    lastStep = known ? 2 : TOTAL;
    showStep(step || firstStep);
  }
  const sessDetails = () => { const s = DoneAPI.customerSession(); return s ? DoneAPI.savedDetails(s.phone) : null; };
  // merged services show in the list only when ticked; "measure" gets the design option in step 2
  function syncPicks() {
    $$('#svcPick label[data-merged]').forEach((l) => { l.hidden = !l.querySelector('input').checked; });
    const d = form.querySelector('input[name="services"][value="design"]');
    $('#cabType').hidden = !getPicked().includes('cabinets');
    $('#adsType').hidden = !getPicked().includes('ads');
    const ac = $('#adsChips');
    if (ac && ac.dataset.lang !== lang) {   // the advertising items, in the page language (ticks kept)
      const on = $$('input[name="adsItems"]:checked', ac).map((i) => i.value);
      ac.innerHTML = ADS_ITEMS.map(([k, ar, en]) => `<label><input type="checkbox" name="adsItems" value="${k}" ${on.includes(k) ? 'checked' : ''}><span>${lang === 'ar' ? ar : en}</span></label>`).join('');
      ac.dataset.lang = lang;
    }
    const show = getPicked().some((id) => id === 'measure' || id === 'design');
    $('#designAddon').hidden = !show;
    if (d) $('#addDesign').checked = d.checked;
  }
  function showStep(n) {
    n = Math.min(Math.max(n, firstStep), lastStep);
    step = n;
    syncPicks();
    $$('.wstep').forEach((f) => { f.hidden = +f.dataset.step !== n; });
    $$('#wizProgress li').forEach((li) => {
      const s = +li.dataset.step;
      li.hidden = s < firstStep || s > lastStep;
      li.querySelector('i').textContent = s - firstStep + 1;
      li.classList.toggle('active', s === n);
      li.classList.toggle('done', s < n);
    });
    $('#prevBtn').hidden = n === firstStep;
    $('#nextBtn').hidden = n === lastStep;
    $('#submitBtn').hidden = n !== lastStep;
  }

  function setErr(key, msgKey) {
    const el = $(`[data-err="${key}"]`);
    if (el) { el.textContent = msgKey ? t(msgKey) : ''; el.dataset.key = msgKey || ''; }
  }

  function validate(n) {
    let ok = true;
    const fail = (key, msg, input) => { ok = false; setErr(key, msg); input && input.classList.add('invalid'); };
    $$(`.wstep[data-step="${n}"] .invalid`).forEach((i) => i.classList.remove('invalid'));
    $$(`.wstep[data-step="${n}"] .err`).forEach((e) => { e.textContent = ''; e.dataset.key = ''; });

    if (n === 1 && !getPicked().length) fail('services', 'err.services');
    if (n === 2 && getPicked().includes('cabinets') && !form.querySelector('input[name="cabinetType"]:checked')) fail('cabinetType', 'err.cabType');
    if (n === 2 && getPicked().includes('ads') && !form.querySelector('input[name="adsItems"]:checked')) fail('adsItems', 'err.adsItems');
    if (n === 2) {
      if (!val('city').value) fail('city', 'err.city', val('city'));
      if (!val('date').value) fail('date', 'err.date', val('date'));
    }
    if (!ok) {
      const first = $(`.wstep[data-step="${n}"] .err:not(:empty)`);
      first && first.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    return ok;
  }

  function collect() {
    const radio = (n) => (form.querySelector(`input[name="${n}"]:checked`) || {}).value || '';
    return {
      services: getPicked(),
      property: radio('property'),
      area: val('areaUnknown').checked ? null : (val('area').value || null),
      material: val('material').value,
      needDesign: val('needDesign').checked || getPicked().includes('design'),
      cabinetType: getPicked().includes('cabinets') ? radio('cabinetType') : '',
      adsItems: getPicked().includes('ads') ? $$('input[name="adsItems"]:checked', form).map((i) => i.value) : [],
      notes: val('notes').value.trim(),
      photos: photos.map((p) => p.file.name),
      city: val('city').value,
      district: val('district').value.trim(),
      address: val('address').value.trim(),
      date: val('date').value,
      slot: radio('slot'),
      name: val('name').value.trim(),
      phone: '+966' + val('phone').value.replace(/\D/g, '').replace(/^0/, ''),
      email: val('email').value.trim(),
      contact: radio('contact'),
    };
  }

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const svcTags = (ids) => `<div class="review__tags">${ids.map((id) => {
    const s = SERVICES.find((x) => x.id === id); return s ? `<span>${svg(s.icon)}${s[lang].t}</span>` : '';
  }).join('')}</div>`;
  const fmtDate = (d) => d ? new Date(d + 'T00:00').toLocaleDateString(lang === 'ar' ? 'ar-SA-u-ca-gregory' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }) : '—';

  const adsText = (a) => (a || []).map((k) => { const x = ADS_ITEMS.find((i) => i[0] === k); return x ? (lang === 'ar' ? x[1] : x[2]) : ''; }).filter(Boolean).join('، ');
  function renderReview() {
    const d = collect();
    const block = (title, goto, body) => `
      <section class="review__block">
        <header><h4>${title}</h4><button type="button" data-goto="${goto}">${t('btn.edit')}</button></header>${body}
      </section>`;
    const project = [
      t('p.' + d.property),
      d.area ? `${d.area} ${lang === 'ar' ? 'م²' : 'm²'}` : t('f.areaUnknown'),
      t('m.' + d.material),
      d.needDesign ? t('rev.designYes') : '',
      adsText(d.adsItems),
      photos.length ? `${photos.length} ${t('rev.photos')}` : '',
    ].filter(Boolean).join(' · ');
    $('#review').innerHTML =
      block(t('rev.services'), 1, svcTags(d.services)) +
      block(t('rev.project'), 2, `<p>${esc(project)}</p>${d.notes ? `<p style="margin-top:.4rem">${esc(d.notes)}</p>` : ''}`) +
      block(t('rev.location'), 3, `<p>${esc([CITIES[lang][d.city], d.district, d.address].filter(Boolean).join('، '))}</p><p>${fmtDate(d.date)} · ${t('s.' + d.slot)}</p>`) +
      block(t('rev.contact'), 4, `<p>${esc(d.name)} · <span dir="ltr">${esc(d.phone)}</span>${d.email ? ' · ' + esc(d.email) : ''} · ${t('c.' + d.contact)}</p>`);
  }

  // name + mobile always come from the signed-up customer
  function fillContact() {
    const s = DoneAPI.customerSession();
    if (!s) return;
    val('name').value = s.name || val('name').value;
    val('phone').value = s.phone || '';
  }
  function resetForm() {
    firstStep = 1;
    locEdited = false;
    form.reset();
    fillContact();
    photos.forEach((p) => URL.revokeObjectURL(p.url));
    photos = [];
    renderThumbs();
    $('#success').hidden = true;
    form.hidden = false;
    $('#wizProgress').hidden = false;
    step = 1;
    applyKnown(sessDetails());
    showStep(1);
  }

  /* ---------- Photos ---------- */
  function addFiles(files) {
    [...files].filter((f) => f.type.startsWith('image/')).slice(0, 10 - photos.length)
      .forEach((file) => photos.push({ file, url: URL.createObjectURL(file) }));
    renderThumbs();
  }
  function renderThumbs() {
    $('#thumbs').innerHTML = photos.map((p, i) =>
      `<figure><img src="${p.url}" alt=""><button type="button" data-rm="${i}" aria-label="remove">${svg('close')}</button></figure>`).join('');
  }

  /* ---------- Orders ---------- */
  let afterOrders = null;   // what the customer was opening before signing in (a service / calculator)
  async function renderOrders() {
    const box = $('#ordersList');
    const sess = DoneAPI.customerSession();
    if (!sess) { showGate(() => openOrders(), 'orders'); return; }
    const [list, chats] = await Promise.all([DoneAPI.listCustomerRequests(sess.phone), DoneAPI.customerChats(sess.phone).catch(() => [])]);
    const chatOf = (id) => (chats.find((c) => c.id === id) || {}).chat || [];
    const who = `
      <div class="cwho">
        <span class="cwho__av">${svg('team')}</span>
        <div><b>${esc(sess.name || (list[0] ? list[0].data.name : ''))}</b><small dir="ltr">+966 ${esc(sess.phone)}</small></div>
        <button class="cwho__out" data-cust-logout>${t('login.logout')}</button>
      </div>
      ${list.some((o) => o.status < 4) ? `<p class="orders__hint">${t('orders.active')}</p>` : ''}
      ${afterOrders ? `<button class="btn btn--primary orders__new" data-orders-new>${svg('plus') || ''}${t('orders.continue')}</button>` : ''}
      <div class="ogrid"><b class="ogrid__title">${svg('plus')}${t('orders.new')}</b>
        <div class="ogrid__list">${SERVICES.filter((s) => !s.hidden).map((s) => `
          <a ${svcLink(s)} data-from-orders class="ogrid__item">
            <span class="ogrid__img"><img src="${s.img}" onerror="this.onerror=null;this.src='${s.fallback}'" alt="" loading="lazy"><span class="ogrid__ico">${svg(s.icon)}</span></span>
            <span class="ogrid__name">${s[lang].t}</span>
          </a>`).join('')}</div>
      </div>`;
    if (!list.length) {
      box.innerHTML = who + `<div class="empty">${svg('list')}<b>${t('orders.empty')}</b>${t('orders.emptySub')}</div>`;
      return;
    }
    box.innerHTML = who + list.map((o) => `
      <article class="order">
        <div class="order__top">
          <span class="order__id" dir="ltr">#${o.id}</span>
          <span class="status-chip">${STATUSES[o.status][lang]}</span>
        </div>
        ${svcTags(o.data.services)}
        <div class="order__meta">
          <span>${t('orders.date')}<b>${new Date(o.createdAt).toLocaleDateString(lang === 'ar' ? 'ar-SA-u-ca-gregory' : 'en-GB')}</b></span>
          <span>${t('orders.visit')}<b>${fmtDate(o.schedule || o.data.date)}</b></span>
        </div>
        <button class="btn btn--ghost btn--sm order__chat" data-open-chat="${o.id}">${svg('chat') || ''}${lang === 'ar' ? 'المحادثة وعرض السعر' : 'Chat & quotation'}${(() => { const u = window.DoneChat ? DoneChat.unread(o.id, chatOf(o.id)) : 0; return u ? `<b class="badge-count badge-count--new">${u}</b>` : ''; })()}</button>
        <ol class="mini-steps">
          ${STATUSES.map((s, i) => `<li class="${i < o.status ? 'done' : i === o.status ? 'current' : ''}"><i>${svg(i < o.status ? 'check' : s.icon)}</i>${s[lang]}</li>`).join('')}
        </ol>
        ${o.status === 4 ? (o.rating
          ? `<div class="order__rating"><small>${t('rate.your')}</small>${starsHTML(o.rating.stars)}${o.rating.comment ? `<p>${esc(o.rating.comment)}</p>` : ''}</div>`
          : `<button class="btn btn--gold btn--sm order__rate" data-rate="${o.id}">${svg('star')}${t('rate.btn')}</button>`) : ''}
      </article>`).join('');
  }

  // customer login (mobile + request number)
  document.addEventListener('submit', async (e) => {
    if (e.target.id !== 'custLogin') return;
    e.preventDefault();
    const phone = $('#cPhone').value, id = $('#cReq').value, err = $('#custErr');
    if (!/^5\d{8}$/.test(DoneAPI.normPhone(phone))) { err.textContent = t('err.phone'); $('#cPhone').closest('.phone').classList.add('invalid'); return; }
    if (!id.trim()) { err.textContent = t('login.errId'); $('#cReq').classList.add('invalid'); return; }
    if (await DoneAPI.customerLogin(phone, id)) { renderOrders(); updateCount(); promptRating(); }
    else { err.textContent = t('login.err'); const f = $('#custLogin'); f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); }
  });
  document.addEventListener('input', (e) => {
    if (e.target.id === 'cPhone') { e.target.value = e.target.value.replace(/[^\d]/g, ''); e.target.closest('.phone').classList.remove('invalid'); }
    if (e.target.id === 'cPhone' || e.target.id === 'cReq') { e.target.classList.remove('invalid'); const er = $('#custErr'); if (er) er.textContent = ''; }
  });

  /* ---------- Rating (after the request is done) ---------- */
  const starsHTML = (n) => `<span class="stars stars--sm" aria-label="${n}/5">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= n ? 'on' : ''}">${svg('star')}</i>`).join('')}</span>`;
  let rateId = null, rateStars = 0;
  function setStars(n) {
    rateStars = n;
    $$('#stars [data-star]').forEach((b) => {
      const on = +b.dataset.star <= n;
      b.classList.toggle('on', on);
      b.setAttribute('aria-checked', String(+b.dataset.star === n));
    });
    $('#starsLabel').textContent = n ? t('rate.l' + n) : ' ';
    $('#rateSend').disabled = !n;
  }
  function openRate(id) {
    rateId = id;
    closeOrders(); closeReq(); closePanels();
    $('#rateId').textContent = '#' + id;
    $('#stars').innerHTML = [1, 2, 3, 4, 5].map((i) => `<button type="button" role="radio" data-star="${i}" aria-label="${i}">${svg('star')}</button>`).join('');
    $('#rateNote').value = '';
    setStars(0);
    $('#rateForm').hidden = false; $('#rateThanks').hidden = true;
    $('#rateModal').hidden = false;
    document.body.style.overflow = 'hidden';
  }
  function closeRate() {
    if (rateId && !$('#rateForm').hidden) {
      try { sessionStorage.setItem('done.rateLater.' + rateId, '1'); } catch {}
    }
    rateId = null;
    $('#rateModal').hidden = true;
    document.body.style.overflow = '';
    if (location.hash.startsWith('#rate=')) history.replaceState(null, '', location.pathname + location.search);
  }
  $('#rateSend').addEventListener('click', async () => {
    if (!rateId || !rateStars) return;
    await DoneAPI.rateRequest(rateId, rateStars, $('#rateNote').value);
    $('#rateForm').hidden = true; $('#rateThanks').hidden = false;
  });
  // hover preview on desktop
  $('#stars').addEventListener('mouseover', (e) => {
    const b = e.target.closest('[data-star]'); if (!b) return;
    $$('#stars [data-star]').forEach((x) => x.classList.toggle('hover', +x.dataset.star <= +b.dataset.star));
  });
  $('#stars').addEventListener('mouseleave', () => $$('#stars [data-star]').forEach((x) => x.classList.remove('hover')));

  async function promptRating() {
    const m = location.hash.match(/^#rate=([\w-]+)/);
    // a rating link sent to the customer on WhatsApp carries the request number
    if (m && await DoneAPI.canRate(m[1])) return openRate(m[1]);
    const sess = DoneAPI.customerSession();
    if (!sess) return;
    const list = await DoneAPI.listCustomerRequests(sess.phone);
    const later = (id) => { try { return sessionStorage.getItem('done.rateLater.' + id); } catch { return null; } };
    const due = list.find((r) => r.status === 4 && !r.rating && !later(r.id));
    if (due) setTimeout(() => openRate(due.id), 900);
  }
  async function updateCount() {
    const sess = DoneAPI.customerSession();
    $('#custOut').hidden = !sess;   // "Sign out" shows only while a customer is signed in
    // who is signed in: the name, or the mobile when there is no name
    $('#custWho').hidden = !sess;
    if (sess) {
      const reg = (() => { try { return JSON.parse(localStorage.getItem('done.customers.v1')) || []; } catch { return []; } })();
      const name = sess.name || ((reg.find((c) => c.phone === DoneAPI.normPhone(sess.phone)) || {}).name) || '';
      const phone = '0' + DoneAPI.normPhone(sess.phone);
      $('#custWhoTxt').textContent = name || phone;
      $('#custWhoTxt').dir = name ? 'auto' : 'ltr';
      $('#custWho').title = name ? `${name} · ${phone}` : phone;
    }
    const n = sess ? (await DoneAPI.listCustomerRequests(sess.phone)).length : 0;
    const b = $('[data-orders-count]');
    // new messages from DONE (a quotation…): the badge turns red and shows how many
    let fresh = 0;
    if (sess && window.DoneChat) { try { fresh = (await DoneAPI.customerChats(sess.phone)).reduce((a, r) => a + DoneChat.unread(r.id, r.chat), 0); } catch {} }
    b.classList.toggle('badge-count--new', fresh > 0);
    b.textContent = fresh || n; b.hidden = !n && !fresh;
    b.title = fresh ? (lang === 'ar' ? 'رسائل جديدة' : 'New messages') : '';
  }
  // a request sent from a calculator, a chat just read, and new messages now and then
  document.addEventListener('done:request-sent', (e) => { if (e.detail) DoneAPI.rememberDetails(e.detail.data.phone, e.detail.data); updateCount(); });
  document.addEventListener('done:chat-seen', () => { updateCount(); if (!$('#orders').hidden) renderOrders(); });
  setInterval(() => { if (document.visibilityState === 'visible' && DoneAPI.customerSession()) updateCount(); }, 60000);
  /* ---------- Services menu & request popup ---------- */
  const reqTop = () => { $('.req-modal__card').scrollTo({ top: 0, behavior: 'smooth' }); };
  // Dropdown panels under the top bar: services / how / why / faq
  function togglePanel(name, force) {
    const target = name ? $(`.mega[data-panel="${name}"]`) : null;
    const open = !!target && (force ?? target.hidden);
    $$('.mega').forEach((p) => { p.hidden = !(open && p === target); });
    $$('[data-open-panel]').forEach((b) => b.setAttribute('aria-expanded', String(open && b.dataset.openPanel === name)));
    if (open) $('#nav').classList.remove('open');
  }
  const closePanels = () => togglePanel(null);
  const anyPanelOpen = () => !!$('.mega:not([hidden])');

  async function openReq() {
    closePanels();
    $('#nav').classList.remove('open');
    const sess = DoneAPI.customerSession();
    if (!sess) { showGate(() => openReq(), 'request'); return; }   // name + mobile first, then choose the service
    fillContact();
    // open at once; the saved email (from an earlier request) fills in quietly afterwards
    $('#request').hidden = false;
    document.body.style.overflow = 'hidden';
    $('.req-modal__card').scrollTop = 0;
    if (!known && !locEdited) applyKnown(DoneAPI.savedDetails(sess.phone));
    if (!val('email').value || !known) {
      const list = await DoneAPI.listCustomerRequests(sess.phone).catch(() => []);
      const last = list.slice().sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))[0];
      if (!last) return;
      if (last.data.email && !val('email').value) val('email').value = last.data.email;
      // same mobile on a new device: take the location + contact from their last request
      if (!known && !locEdited && last.data.city && !$('#request').hidden && step < 3) {
        DoneAPI.rememberDetails(sess.phone, last.data);
        applyKnown(DoneAPI.savedDetails(sess.phone));
      }
    }
  }
  // Other pages/tools (the kitchen calculator) use the same rule: name + mobile first, then continue
  window.doneRequireSignIn = (next) => {
    if (DoneAPI.customerSession()) next();
    else showGate(next, 'request');
  };

  function closeReq() {
    $('#request').hidden = true;
    if ($('#orders').hidden) document.body.style.overflow = '';
    if (location.hash === '#request') history.replaceState(null, '', location.pathname + location.search);
  }

  function openOrders() {
    closeReq();
    closePanels();
    $('#nav').classList.remove('open');
    $('#orders').hidden = false;
    document.body.style.overflow = 'hidden';
    renderOrders();
  }
  function closeOrders() {
    $('#orders').hidden = true;
    document.body.style.overflow = '';
  }
  // a service icon inside "My requests": close the drawer first (capture phase), then the normal
  // request / calculator handlers open it as on the home page
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-from-orders]')) { afterOrders = null; closeOrders(); }
  }, true);

  /* ---------- "Contact us": a WhatsApp chat with the manager (number set on the admin page) ---------- */
  const waDigits = () => String(COMPANY.whatsapp || '').replace(/\D/g, '');
  const waContactHref = () => `https://wa.me/${waDigits()}?text=${encodeURIComponent(t('wa.hello'))}`;
  const paintWa = () => $$('[data-wa-contact]').forEach((a) => { a.href = waContactHref(); a.hidden = !waDigits(); });
  document.addEventListener('click', (e) => { const a = e.target.closest('[data-wa-contact]'); if (a) a.href = waContactHref(); }, true);
  if (typeof DoneAPI !== 'undefined' && DoneAPI.getSettings) DoneAPI.getSettings().then((s) => {
    const d = String((s && s.whatsapp) || '').replace(/\D/g, '');
    if (/^\d{9,15}$/.test(d)) COMPANY.whatsapp = d;
    paintWa();
  }).catch(() => {});
  paintWa();

  /* ---------- Reveal on scroll ---------- */
  let io;
  function observeReveal() {
    if (!('IntersectionObserver' in window)) { $$('.reveal').forEach((e) => e.classList.add('in')); return; }
    io = io || new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    $$('.reveal:not(.in)').forEach((e) => io.observe(e));
  }

  /* ---------- Events ---------- */
  document.addEventListener('click', (e) => {
    const panelBtn = e.target.closest('[data-open-panel]');
    if (panelBtn) { e.preventDefault(); togglePanel(panelBtn.dataset.openPanel); return; }
    if (anyPanelOpen() && !e.target.closest('.mega')) closePanels();
    if (e.target.closest('.mega a')) closePanels();

    const star = e.target.closest('[data-star]');
    if (star) setStars(+star.dataset.star);
    const rateBtn = e.target.closest('[data-rate]');
    if (rateBtn) openRate(rateBtn.dataset.rate);
    if (e.target.closest('[data-close-rate]')) closeRate();

    const pre = e.target.closest('[data-preselect]');
    if (pre) {
      resetForm();
      const box = form.querySelector(`input[name="services"][value="${pre.dataset.preselect}"]`);
      if (box) box.checked = true;
      syncPicks();
      if (box && DIRECT.includes(pre.dataset.preselect)) { firstStep = 2; showStep(2); }
    } else if (e.target.closest('a[href="#request"]') && firstStep !== 1) { firstStep = 1; showStep(1); }
    const reqLink = e.target.closest('a[href="#request"]');
    if (reqLink) { e.preventDefault(); openReq(); }
    if (e.target.closest('[data-close-req]')) closeReq();
    if (e.target.closest('[data-open-orders]')) openOrders();
    if (e.target.closest('[data-close-orders]')) { afterOrders = null; closeOrders(); }
    if (e.target.closest('[data-orders-new]')) {
      const next = afterOrders; afterOrders = null;
      closeOrders();
      if (next) next();
      else { const g = $('#quickGrid'); if (g) g.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    }
    if (e.target.closest('[data-cust-logout]')) { DoneAPI.customerLogout(); closeOrders(); updateCount(); resetForm(); }
    if (e.target.closest('[data-close-gate]')) { afterGate = null; hideGate(); }
    if (e.target.closest('[data-lang-toggle]')) toggleLang();
    const go = e.target.closest('[data-goto]');
    if (go) showStep(+go.dataset.goto);
    const rm = e.target.closest('[data-rm]');
    if (rm) { const [p] = photos.splice(+rm.dataset.rm, 1); URL.revokeObjectURL(p.url); renderThumbs(); }
    if (e.target.closest('.nav a')) $('#nav').classList.remove('open');
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!$('#gate').hidden) { afterGate = null; hideGate(); }
    else if (!$('#rateModal').hidden) closeRate();
    else if (!$('#orders').hidden) closeOrders();
    else if (!$('#request').hidden) closeReq();
    else if (anyPanelOpen()) closePanels();
  });

  $('#nextBtn').addEventListener('click', () => {
    if (validate(step)) { showStep(step + 1); reqTop(); }
  });
  $('#prevBtn').addEventListener('click', () => showStep(step - 1));
  // "Change": show the location fields again and bring back the contact step
  $('#locEdit').addEventListener('click', () => { locEdited = true; applyKnown(null); });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    for (let s = 1; s <= 2; s++) if (!validate(s)) { if (s === 2 && known && !val('city').value) { locEdited = true; applyKnown(null); } showStep(s); return; }
    // name + mobile come from the sign-in; if they're missing, ask for them first, then come back here
    fillContact();
    if (val('name').value.trim().length < 2 || !/^5\d{8}$/.test(DoneAPI.normPhone(val('phone').value))) {
      showGate(() => { $('#request').hidden = false; document.body.style.overflow = 'hidden'; fillContact(); showStep(lastStep); }, 'request');
      return;
    }
    const sub = form.querySelector('[type="submit"]');
    const subHTML = sub ? sub.innerHTML : '';
    if (sub) {
      sub.disabled = true;
      if (photos.length && DoneAPI.remote) sub.textContent = lang === 'ar' ? 'جاري رفع الصور…' : 'Uploading photos…';
    }
    let req;
    try { req = await DoneAPI.createRequest(collect(), photos.map((p) => p.file)); }
    catch (err) {
      console.error(err);
      alert(lang === 'ar' ? 'تعذّر إرسال الطلب، تحقق من الإنترنت وحاول مرة أخرى.' : 'Could not send the request. Check your connection and try again.');
      return;
    } finally { if (sub) { sub.disabled = false; sub.innerHTML = subHTML; } }
    DoneAPI.customerSignIn(req.data.phone); // the customer is now "signed in" on this device
    DoneAPI.rememberDetails(req.data.phone, req.data); // next request skips location + contact
    form.hidden = true;
    $('#wizProgress').hidden = true;
    $('#successId').textContent = '#' + req.id;
    // WhatsApp: opens the customer's WhatsApp with the request ready to send to the company number
    const wa = String(COMPANY.whatsapp || '').replace(/\D/g, '');
    $('#waSend').hidden = $('#waHint').hidden = !wa;
    if (wa) {
      const d = req.data;
      const msg = [
        lang === 'ar' ? `مرحباً تمّ، هذا طلبي رقم #${req.id}` : `Hello DONE, this is my request #${req.id}`,
        `${lang === 'ar' ? 'الاسم' : 'Name'}: ${d.name}`,
        `${lang === 'ar' ? 'الجوال' : 'Mobile'}: ${d.phone}`,
        `${lang === 'ar' ? 'الخدمات' : 'Services'}: ${d.services.map((id) => (SERVICES.find((s) => s.id === id) || {})[lang]?.t).filter(Boolean).join('، ')}`,
        d.cabinetType ? `${t('f.cabType')}: ${t('cab.' + d.cabinetType)}` : '',
        d.adsItems && d.adsItems.length ? `${lang === 'ar' ? 'المواد الإعلانية' : 'Advertising'}: ${adsText(d.adsItems)}` : '',
        `${lang === 'ar' ? 'المدينة' : 'City'}: ${CITIES[lang][d.city] || ''}${d.district ? ' — ' + d.district : ''}`,
        `${lang === 'ar' ? 'الموعد المفضل' : 'Preferred date'}: ${d.date} (${t('s.' + d.slot)})`,
        d.notes ? `${lang === 'ar' ? 'ملاحظات' : 'Notes'}: ${d.notes}` : '',
      ].filter(Boolean).join('\n');
      $('#waSend').href = `https://wa.me/${wa}?text=${encodeURIComponent(msg)}`;
    }
    $('#success').hidden = false;
    reqTop();
    updateCount();
  });
  $('#newReq').addEventListener('click', resetForm);

  form.addEventListener('change', (e) => {
    if (e.target.name === 'services') setErr('services');
    if (e.target.name === 'property') setErr('property');
    if (e.target.name === 'cabinetType') setErr('cabinetType');
    if (e.target.name === 'adsItems') setErr('adsItems');
    if (e.target.name === 'agree') setErr('agree');
    if (e.target.name === 'areaUnknown') { val('area').disabled = e.target.checked; if (e.target.checked) val('area').value = ''; }
  });
  form.addEventListener('input', (e) => {
    e.target.classList.remove('invalid');
    if (e.target.name === 'phone') { e.target.value = e.target.value.replace(/[^\d]/g, ''); $('.phone').classList.remove('invalid'); }
  });

  const drop = $('#drop');
  $('#photos').addEventListener('change', (e) => { addFiles(e.target.files); e.target.value = ''; });
  ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('drag'); }));
  ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, () => drop.classList.remove('drag')));
  drop.addEventListener('drop', (e) => { e.preventDefault(); addFiles(e.dataTransfer.files); });

  /* ---------- Name + mobile: first thing when requesting a service ----------
     The home page is open to everyone. The first time a customer requests a service
     (or opens "My requests") we ask for name + mobile, then continue where they were going. */
  let afterGate = null, gateCtx = 'request', gKnown = null, gLookup = 0;
  // mobile first: a number that signed up before → "Welcome back" + "Sign in" (no name needed)
  function setGateMode(known) {
    gKnown = known;
    const k = gateCtx === 'orders' ? { t: 'gate.titleOrders', s: 'gate.subOrders', b: 'gate.btnOrders' } : { t: 'gate.title', s: 'gate.sub', b: 'gate.btn' };
    const b = known ? 'gate.login' : k.b;
    $('#gateTitle').dataset.i18n = k.t; $('#gateTitle').textContent = t(k.t);
    $('#gateSub').dataset.i18n = k.s; $('#gateSub').textContent = t(k.s);
    $('#gateBtn').dataset.i18n = b; $('#gateBtn').textContent = t(b);
    $('#gateSteps').hidden = gateCtx !== 'request' || !!known;
    $('#gateSub').hidden = !!known;
    $('#gNameWrap').hidden = !!known;
    $('#gWelcome').hidden = !known;
    if (known) {
      $('#gWelcomeTxt').textContent = known.name ? `${t('gate.welcome')}، ${known.name}` : t('gate.welcomeNoName');
      if (known.name) $('#gName').value = known.name;
      $('#gNameErr').textContent = ''; $('#gName').classList.remove('invalid');
    }
  }
  async function checkGatePhone() {
    const phone = $('#gPhone').value, my = ++gLookup;
    if (!/^5\d{8}$/.test(DoneAPI.normPhone(phone))) { if (gKnown) setGateMode(null); return; }
    const known = await DoneAPI.customerLookup(phone);
    if (my === gLookup) setGateMode(known);
  }
  function showGate(next, context = 'request') {
    afterGate = next || null;
    gateCtx = context;
    closePanels(); closeReq(); closeOrders();
    if (!$('#gPhone').value) $('#gPhone').value = DoneAPI.rememberedPhone();
    setGateMode(null);
    checkGatePhone();
    $('#gate').hidden = false;
    document.body.style.overflow = 'hidden';
    setTimeout(() => { const n = $('#gPhone'); if (n && !n.value) n.focus(); }, 50);
  }
  function hideGate() {
    $('#gate').hidden = true;
    document.body.style.overflow = '';
  }
  $('#gateForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const phone = $('#gPhone').value;
    const known = gKnown && /^5\d{8}$/.test(DoneAPI.normPhone(phone)) ? gKnown : null;
    const name = known ? (known.name || '') : $('#gName').value.trim();
    let ok = true;
    $('#gNameErr').textContent = ''; $('#gPhoneErr').textContent = '';
    $('#gName').classList.remove('invalid'); $('#gPhone').closest('.phone').classList.remove('invalid');
    if (!known && name.length < 2) { ok = false; $('#gNameErr').textContent = t('gate.errName'); $('#gName').classList.add('invalid'); }
    if (!/^5\d{8}$/.test(DoneAPI.normPhone(phone))) { ok = false; $('#gPhoneErr').textContent = t('err.phone'); $('#gPhone').closest('.phone').classList.add('invalid'); }
    if (!ok) return;
    if (name) await DoneAPI.customerRegister(name, phone);
    else DoneAPI.customerSignIn(phone);
    hideGate();
    fillContact();
    updateCount();
    const next = afterGate, ctx = gateCtx; afterGate = null;
    // a returning customer with requests sees them first (follow up), with a button for a new request
    if (known && ctx !== 'orders') {
      const list = await DoneAPI.listCustomerRequests(phone).catch(() => []);
      if (list.length) { afterOrders = next; openOrders(); promptRating(); return; }
    }
    if (next) next(); else promptRating();
  });
  $('#gPhone').addEventListener('input', (e) => { e.target.value = e.target.value.replace(/[^\d]/g, ''); checkGatePhone(); });
  $('#gNotMe').addEventListener('click', () => {
    $('#gPhone').value = ''; $('#gName').value = '';
    setGateMode(null);
    $('#gPhone').focus();
  });

  function toggleLang() {
    lang = lang === 'ar' ? 'en' : 'ar';
    try { localStorage.setItem('done.lang', lang); } catch {}
    applyLang();
  }
  $('#langBtn').addEventListener('click', () => {
    toggleLang();
  });
  $('#menuBtn').addEventListener('click', () => $('#nav').classList.toggle('open'));

  const header = $('.header');
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Init ---------- */
  const today = new Date(); today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
  $('#date').min = today.toISOString().slice(0, 10);
  $('#year').textContent = new Date().getFullYear();
  paintIcons();
  applyLang();
  showStep(1);
  updateCount();
  onScroll();
  fillContact();                                       // home page is open to everyone
  if (location.hash === '#request') openReq(); else promptRating();

  /* ---------- Page background: photos of our services, one after another ----------
     Large photos on wide screens, portrait crops on phones; each photo is loaded just before it shows. */
  (function bgSlides() {
    const box = document.querySelector('.bg-slides');
    if (!box) return;
    // high-end photos of the kinds of work we do (Unsplash License), kept in assets/img/hero: -l = wide screens, -s = phones
    const IDS = ['kitchen', 'glass', 'aluminium', 'vanity', 'table', 'cabinets', 'grass', 'marble', 'parquet'];
    const size = window.matchMedia('(max-width: 760px)').matches ? 's' : 'l';
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const src = (id) => `assets/img/hero/${id}-${size}.jpg`;
    const slides = IDS.map(() => { const d = document.createElement('div'); d.className = 'bg-slide'; box.appendChild(d); return d; });
    const dots = document.createElement('div'); dots.className = 'bg-dots'; dots.setAttribute('aria-hidden', 'true');
    dots.innerHTML = IDS.map(() => '<i></i>').join(''); document.body.appendChild(dots);
    let i = -1;
    const load = (k) => new Promise((res) => {
      const s = slides[k]; if (s.dataset.ok) { res(); return; }
      const im = new Image(); im.onload = () => { s.style.backgroundImage = `url("${src(IDS[k])}")`; s.dataset.ok = 1; res(); }; im.onerror = res; im.src = src(IDS[k]);
    });
    async function show(k) {
      await load(k);
      if (!slides[k].dataset.ok) return;
      slides.forEach((s, j) => { if (j !== k) s.classList.remove('on'); });
      slides[k].classList.remove('on'); void slides[k].offsetWidth; slides[k].classList.add('on');   // restart the slow zoom
      [...dots.children].forEach((d, j) => d.classList.toggle('on', j === k));
      i = k;
      load((k + 1) % IDS.length);   // get the next one ready
    }
    slides[0].classList.add('first');
    show(0).then(() => setTimeout(() => slides[0].classList.remove('first'), 50));
    if (still) return;
    setInterval(() => { if (!document.hidden) show((i + 1) % IDS.length); }, 7000);
  })();

  /* ---------- PWA ---------- */
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
})();
