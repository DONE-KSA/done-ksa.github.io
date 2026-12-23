/* DONE | تمّ — Admin panel logic */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const paintIcons = (root = document) => $$('[data-icon]', root).forEach((el) => { if (!el.querySelector('svg')) el.insertAdjacentHTML('afterbegin', svg(el.dataset.icon)); });

  const LOC = 'ar-SA-u-ca-gregory-nu-latn';
  const fmtDate = (d) => d ? new Date(d.length === 10 ? d + 'T00:00' : d).toLocaleDateString(LOC, { weekday: 'short', day: 'numeric', month: 'short' }) : '—';
  const fmtDT = (ts) => new Date(ts).toLocaleString(LOC, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  // merged cards keep their own service name here (e.g. "تفصيل أسطح مطابخ + جزيرة", not the card's long name)
  const svcById = (id) => { const s = SERVICES.find((x) => x.id === id); return s && s.ownName ? { ...s, ar: { ...s.ar, t: s.ownName } } : s; };
  // a merged service counts as its card (sink → kitchen card) when matching the team's services
  const svcRoot = (id) => { const s = SERVICES.find((x) => x.id === id); return (s && s.mergedInto) || id; };
  const city = (i) => (i === '' || i == null) ? '—' : CITIES.ar[i] || i;
  const PROPERTY = { villa: 'فيلا', apartment: 'شقة', commercial: 'تجاري', other: 'أخرى' };
  const CAB_TYPE = { aluminium: 'ألمنيوم', aluSheet: 'ألمنيوم وصاج', wood: 'خشب' };
  const adsAr = (a) => (a || []).map((k) => (ADS_ITEMS.find((i) => i[0] === k) || [k, k])[1]).join('، ');
  const MATERIAL = { marble: 'رخام طبيعي', porcelain: 'بورسلان', wood: 'خشب', aluminium: 'ألمنيوم', undecided: 'لم يقرر' };
  const SLOT = { morning: 'صباحاً 8–12', afternoon: 'ظهراً 12–4', evening: 'مساءً 4–9' };
  const STAT_LABELS = ['جديدة', 'رفع المقاسات', 'التصميم', 'قيد التنفيذ', 'منجزة'];
  const digits = (p) => String(p || '').replace(/\D/g, '');

  let filter = { status: 'all', q: '', service: '', city: '', team: '', quick: '' };
  // quick filters: finished / not finished / not given to a team yet (finished ones left out)
  const QUICK = [['', 'الكل', () => true], ['open', 'غير منتهية', (r) => r.status < 4], ['done', 'منتهية', (r) => r.status === 4], ['none', 'غير موزّعة', (r) => !r.teamId && r.status < 4]];
  let reqs = [], teams = [], customers = [], openId = null;
  let custFilter = { q: '', kind: '' };

  function toast(msg) {
    const t = $('#toast');
    t.innerHTML = svg('check') + esc(msg);
    t.hidden = false;
    clearTimeout(toast.tm);
    toast.tm = setTimeout(() => { t.hidden = true; }, 2400);
  }

  /* ================= AUTH ================= */
  function showLogin() { $('#app').hidden = true; $('#login').hidden = false; $('#lUser').focus(); }
  async function showApp() {
    $('#login').hidden = true; $('#app').hidden = false;
    $('#whoami').textContent = DoneAPI.session().user;
    try { await load(); }
    catch (err) {
      console.error(err);
      // signed out only when the sign-in itself is gone; a dropped connection just retries (every 30 s)
      if (!DoneAPI.session() || /backend 40[13]\b/.test(String(err && err.message))) { DoneAPI.logout(); showLogin(); $('#loginErr').textContent = 'انتهت الجلسة، سجّل الدخول مرة أخرى'; return; }
      toast('تعذّر الاتصال — بنعيد المحاولة تلقائياً');
    }
    setView('requests');
  }
  if (DoneAPI.remote) {
    // database mode: sign in with the admin e-mail; the e-mail itself can't be changed from here
    $('label[for="lUser"]').textContent = 'البريد الإلكتروني';
    $('#lUser').type = 'email';
    $('label[for="cUser"]').textContent = 'البريد الإلكتروني';
    $('#cUser').readOnly = true;
    const n = $('#credForm').nextElementSibling && $('#credForm').nextElementSibling.querySelector('.note');
    if (n) n.innerHTML = '<b>متصل بقاعدة البيانات ✓</b>تصل طلبات العملاء من كل الأجهزة إلى هذه اللوحة مباشرة، وتتحدث تلقائياً كل 30 ثانية.';
    // pick up new customer requests automatically (not while a drawer/modal is open)
    setInterval(() => {
      if (!DoneAPI.session() && !$('#app').hidden) { showLogin(); $('#loginErr').textContent = 'انتهت الجلسة، سجّل الدخول مرة أخرى'; return; }
      if (DoneAPI.session() && !$('#app').hidden && $('#reqDrawer').hidden && $('#teamModal').hidden && document.visibilityState === 'visible') load().catch(() => {});
    }, 30000);
  }

  $('#loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const ok = await DoneAPI.login($('#lUser').value, $('#lPass').value);
    if (ok) { $('#lPass').value = ''; $('#loginErr').textContent = ''; showApp(); }
    else {
      $('#loginErr').textContent = DoneAPI.remote ? 'البريد أو كلمة المرور غير صحيحة' : 'اسم المستخدم أو كلمة المرور غير صحيحة';
      const c = $('.login__card'); c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake');
    }
  });
  $('#eye').addEventListener('click', () => { const p = $('#lPass'); p.type = p.type === 'password' ? 'text' : 'password'; });
  $('#logout').addEventListener('click', () => { DoneAPI.logout(); location.reload(); });

  /* ================= DATA ================= */
  async function load() {
    [reqs, teams] = await Promise.all([DoneAPI.listRequests(), DoneAPI.listTeams()]);
    renderFilters();
    renderStats();
    renderRows();
    renderTeams();
    customers = await DoneAPI.listCustomers();
    renderCustomers();
    $('#custCount').textContent = customers.length; $('#custCount').hidden = !customers.length;
    const n = reqs.filter((r) => r.status === 0 && !r.teamId).length;
    $('#newCount').textContent = n; $('#newCount').hidden = !n;
    if (openId) renderDetail();
  }
  // a customer submitting in another tab of this browser shows up live
  window.addEventListener('storage', (e) => { if (e.key && e.key.startsWith('done.') && DoneAPI.session()) load(); });

  /* ================= VIEWS ================= */
  const TITLES = { requests: 'الطلبات', customers: 'العملاء', teams: 'الفريق', pricing: 'الأسعار والحاسبة', settings: 'الإعدادات' };
  function setView(v) {
    $$('.side__nav button').forEach((b) => b.classList.toggle('active', b.dataset.view === v));
    $$('.view').forEach((s) => { s.hidden = s.dataset.view !== v; });
    $('#viewTitle').textContent = TITLES[v];
    $('#side').classList.remove('open');
    if (v === 'settings') $('#cUser').value = DoneAPI.session().user;
  }
  $$('.side__nav button').forEach((b) => b.addEventListener('click', () => setView(b.dataset.view)));
  $('#sideToggle').addEventListener('click', () => $('#side').classList.toggle('open'));

  /* ================= REQUESTS ================= */
  function renderFilters() {
    const keep = (sel, html) => { const v = sel.value; sel.innerHTML = html; sel.value = v; };
    keep($('#fService'), '<option value="">كل الخدمات</option>' + SERVICES.map((s) => `<option value="${s.id}">${s.ar.t}</option>`).join(''));
    keep($('#fCity'), '<option value="">كل المدن</option>' + CITIES.ar.map((c, i) => `<option value="${i}">${c}</option>`).join(''));
    keep($('#fTeam'), '<option value="">كل الفرق</option><option value="none">غير موزّعة</option>' + teams.map((t) => `<option value="${t.id}">${esc(t.name)}</option>`).join(''));
  }

  function renderStats() {
    const count = (i) => reqs.filter((r) => r.status === i).length;
    const items = [{ k: 'all', label: 'كل الطلبات', icon: 'list', n: reqs.length }]
      .concat(STAT_LABELS.map((l, i) => ({ k: String(i), label: l, icon: STATUSES[i].icon, n: count(i) })));
    const rated = reqs.filter((r) => r.rating);
    const avg = rated.length ? (rated.reduce((a, r) => a + r.rating.stars, 0) / rated.length) : 0;
    $('#stats').innerHTML = items.map((s) => `
      <button class="stat ${s.k === '0' ? 'stat--new' : ''} ${String(filter.status) === s.k ? 'active' : ''}" data-stat="${s.k}">
        <small>${svg(s.icon)}${s.label}</small><b>${s.n}</b>
      </button>`).join('') + `
      <div class="stat stat--rating">
        <small>${svg('star')}متوسط التقييم</small>
        <b>${rated.length ? avg.toFixed(1) : '—'}<span>/5</span></b>
        <em>${rated.length ? `من ${rated.length} تقييم` : 'لا تقييمات بعد'}</em>
      </div>`;
    $('#quickF').innerHTML = QUICK.map(([k, l, f]) => `<button type="button" class="kc-chip ${filter.quick === k ? 'on' : ''}" data-quick="${k}">${l}<b>${reqs.filter(f).length}</b></button>`).join('');
  }

  function filtered() {
    const q = filter.q.trim().toLowerCase();
    return reqs.filter((r) => {
      if (filter.status !== 'all' && r.status !== +filter.status) return false;
      if (filter.quick && !QUICK.find((x) => x[0] === filter.quick)[2](r)) return false;
      if (filter.service && !r.data.services.includes(filter.service)) return false;
      if (filter.city !== '' && r.data.city !== filter.city) return false;
      if (filter.team === 'none' && r.teamId) return false;
      if (filter.team && filter.team !== 'none' && r.teamId !== filter.team) return false;
      if (q) {
        const hay = [r.id, r.data.name, r.data.phone, r.data.district, r.data.address, city(r.data.city)].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  // not given to a team yet: the best team for it (same ranking as the request page) and a one-tap assign
  function suggestCell(r) {
    if (r.status >= 4 || !teams.length) return '';
    const top = rankTeams(r).find((x) => x.match);
    if (!top) return '<small class="t-sug t-sug--none">ما في فريق شغلته هالخدمة</small>';
    return `<div class="t-sug" title="${esc(top.why)}"><small>★ مقترح: <b>${esc(top.t.name)}</b></small><button type="button" class="act act--done" data-quick-assign="${r.id}" data-team="${top.t.id}">${svg('check')}<span>وزّع</span></button></div>`;
  }

  function renderRows() {
    const list = filtered();
    const teamName = (id) => (teams.find((t) => t.id === id) || {}).name;
    $('#rows').innerHTML = list.map((r) => `
      <tr data-open="${r.id}">
        <td class="t-id" dir="ltr">${r.status === 0 && !r.teamId ? '<span class="new-dot"></span>' : ''}#${esc(r.id)}${window.DoneChat && DoneChat.unread(r.id, r.chat, 'a') ? '<b class="chat-new" dir="rtl">رسالة جديدة</b>' : ''}<small dir="rtl">${fmtDT(r.createdAt)}</small></td>
        <td class="t-name"><b>${esc(r.data.name)}</b><small dir="ltr">${esc(r.data.phone)}</small></td>
        <td><div class="t-svcs">${r.data.services.map((id) => { const s = svcById(id); return s ? `<span title="${s.ar.t}">${svg(s.icon)}</span>` : ''; }).join('')}</div></td>
        <td>${esc(city(r.data.city))}${r.data.district ? `<br><small class="muted">${esc(r.data.district)}</small>` : ''}</td>
        <td>${fmtDate(r.schedule || r.data.date)}</td>
        <td class="t-team">${r.teamId && teamName(r.teamId) ? esc(teamName(r.teamId)) : '<span class="t-none">غير موزّع</span>' + suggestCell(r)}</td>
        <td><span class="st st--${r.status}">${STATUSES[r.status].ar}</span></td>
        <td>${r.rating ? starsHTML(r.rating.stars) : r.status === 4 ? '<small class="muted">بانتظار التقييم</small>' : '<small class="muted">—</small>'}</td>
        <td class="t-act">
          ${r.status < 4 ? `<button class="act act--done" data-finish="${r.id}" title="إنهاء الطلب">${svg('check')}<span>إنهاء</span></button>` : `<span class="act act--ok">${svg('check')}<span>منتهي</span></span>`}
          <button class="act act--del" data-delete="${r.id}" title="حذف الطلب">${svg('trash')}<span>حذف</span></button>
        </td>
      </tr>`).join('');
    const empty = $('#rowsEmpty');
    empty.hidden = list.length > 0;
    $('.table').hidden = list.length === 0;
    if (!list.length) {
      empty.innerHTML = reqs.length
        ? `${svg('list')}<b>لا توجد طلبات مطابقة</b>جرّب تغيير الفلاتر.`
        : `${svg('list')}<b>لا توجد طلبات بعد</b>ستظهر هنا طلبات العملاء فور إرسالها. لتجربة اللوحة أضف بيانات تجريبية من «الإعدادات».`;
    }
  }

  $('#stats').addEventListener('click', (e) => {
    const b = e.target.closest('[data-stat]'); if (!b) return;
    filter.status = b.dataset.stat; filter.quick = ''; renderStats(); renderRows();
  });
  $('#quickF').addEventListener('click', (e) => {
    const b = e.target.closest('[data-quick]'); if (!b) return;
    filter.quick = b.dataset.quick; filter.status = 'all'; renderStats(); renderRows();
  });
  $('#q').addEventListener('input', (e) => { filter.q = e.target.value; renderRows(); });
  $('#fService').addEventListener('change', (e) => { filter.service = e.target.value; renderRows(); });
  $('#fCity').addEventListener('change', (e) => { filter.city = e.target.value; renderRows(); });
  $('#fTeam').addEventListener('change', (e) => { filter.team = e.target.value; renderRows(); });
  $('#rows').addEventListener('click', async (e) => {
    const fin = e.target.closest('[data-finish]');
    if (fin) { e.stopPropagation(); return finishRequest(fin.dataset.finish); }
    const qa = e.target.closest('[data-quick-assign]');
    if (qa) {
      e.stopPropagation();
      const r = reqs.find((x) => x.id === qa.dataset.quickAssign), t = teams.find((x) => x.id === qa.dataset.team);
      if (!r || !t) return;
      qa.disabled = true;
      const patch = { teamId: t.id, schedule: r.schedule || r.data.date || null };
      if (r.status === 0) patch.status = 1;
      try { await DoneAPI.updateRequest(r.id, patch, `توزيع على «${t.name}» (مقترح)`); toast(`تم توزيع الطلب #${r.id} على ${t.name}`); }
      catch { toast('ما انحفظ التوزيع — سجّل دخولك من جديد وجرّب'); qa.disabled = false; return; }
      return load();
    }
    const del = e.target.closest('[data-delete]');
    if (del) { e.stopPropagation(); return removeRequest(del.dataset.delete); }
    if (e.target.closest('.act')) return;
    const tr = e.target.closest('[data-open]'); if (tr) openRequest(tr.dataset.open);
  });

  async function finishRequest(id) {
    if (!confirm(`إنهاء الطلب #${id}؟ سيظهر للعميل كمنتهي ويُطلب منه التقييم.`)) return;
    await DoneAPI.completeRequest(id);
    toast('تم الانتهاء من الطلب ✓');
    await load();
  }
  async function removeRequest(id) {
    if (!confirm(`حذف الطلب #${id} نهائياً؟ لا يمكن التراجع.`)) return;
    await DoneAPI.deleteRequest(id);
    if (openId === id) closeRequest();
    toast('تم حذف الطلب');
    await load();
  }
  const starsHTML = (n) => `<span class="stars stars--sm" title="${n} من 5">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= n ? 'on' : ''}">${svg('star')}</i>`).join('')}</span>`;
  const rateLink = (r) => `${location.origin}${location.pathname.replace(/admin\.html$/, '')}index.html#rate=${r.id}`;

  /* ================= REQUEST DETAIL ================= */
  function openRequest(id) {
    openId = id;
    $('#reqDrawer').hidden = false;
    document.body.style.overflow = 'hidden';
    renderDetail();
  }
  function closeRequest() { openId = null; $('#reqDrawer').hidden = true; document.body.style.overflow = ''; }
  $$('#reqDrawer [data-close]').forEach((b) => b.addEventListener('click', closeRequest));
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!$('#teamModal').hidden) closeTeam(); else if (!$('#reqDrawer').hidden) closeRequest();
  });

  function teamMessage(r, team) {
    const d = r.data;
    return [
      `طلب تنفيذ جديد — تمّ DONE`,
      `رقم الطلب: #${r.id}`,
      `الخدمات: ${d.services.map((id) => (svcById(id) || {}).ar?.t).filter(Boolean).join('، ')}`,
      `العميل: ${d.name} — ${d.phone}`,
      `الموقع: ${[city(d.city), d.district, d.address].filter(Boolean).join('، ')}`,
      `الموعد: ${fmtDate(r.schedule || d.date)} — ${SLOT[d.slot] || ''}`,
      d.area ? `المساحة: ${d.area} م²` : '',
      d.cabinetType ? `نوع المطبخ: ${CAB_TYPE[d.cabinetType] || d.cabinetType}` : '',
      d.adsItems && d.adsItems.length ? `المواد الإعلانية: ${adsAr(d.adsItems)}` : '',
      d.needDesign ? 'مطلوب تصميم قبل التنفيذ' : '',
      d.notes ? `ملاحظات العميل: ${d.notes}` : '',
      team ? `الفريق: ${team.name}` : '',
    ].filter(Boolean).join('\n');
  }

  /* who is best for this request: does the services, fewest open jobs, free on that day */
  // distinctive words of a service name ("تركيب ألواح رخام" → رخام), without the material list in brackets
  const GENERIC = ['تركيب', 'تفصيل', 'ألواح', 'الواح', 'حسب', 'الطلب', 'قبل', 'التنفيذ', 'رفع', 'جديد'];
  const svcWords = (id) => { const s = svcById(id); return s ? s.ar.t.split('(')[0].replace(/[+\-–،]/g, ' ').split(/\s+/).filter((w) => w.length >= 3 && !GENERIC.includes(w)) : []; };
  function rankTeams(r) {
    const d = r.data, day = r.schedule || d.date;
    return teams.map((t) => {
      const skills = t.skills || [];
      let match = d.services.filter((s) => skills.includes(s) || skills.map(svcRoot).includes(svcRoot(s))).length;
      // no services ticked for him: guess from his job text ("فني تركيب رخام" → marble)
      if (!match && t.lead) match = d.services.filter((s) => svcWords(s).some((w) => t.lead.includes(w))).length;
      const open = reqs.filter((x) => x.teamId === t.id && x.status < 4 && x.id !== r.id);
      const busy = !!day && open.some((x) => (x.schedule || x.data.date) === day);
      const score = match * 10 - open.length * 2 - (busy ? 6 : 0);
      const why = [match ? 'بيشتغل هالخدمة' : 'مش من تخصصه', open.length ? `عنده ${open.length} طلب جاري` : 'فاضي', busy ? 'عنده موعد بنفس اليوم' : ''].filter(Boolean).join(' · ');
      return { t, match, open: open.length, busy, score, why };
    }).sort((a, b) => b.score - a.score);
  }
  const teamLabel = (t) => `${t.name}${t.lead ? ' — ' + t.lead : ''}`;

  async function loadPhotos(r) {
    const paths = (r.data.photos || []).filter((p) => String(p).includes('/'));
    if (!paths.length) return;
    let urls = [];
    try { urls = await DoneAPI.photoUrls(paths); } catch (e) { console.warn(e); }
    const box = $('#dPhotos');
    if (!box || openId !== r.id) return;
    box.innerHTML = urls.length
      ? urls.map((u, i) => `<a href="${esc(u)}" target="_blank" rel="noopener" title="فتح الصورة ${i + 1} بالحجم الكامل"><img src="${esc(u)}" alt="صورة ${i + 1}" loading="lazy"></a>`).join('')
      : '<b class="muted">تعذّر تحميل الصور</b>';
  }

  function renderDetail() {
    const r = reqs.find((x) => x.id === openId);
    if (!r) { closeRequest(); return; }
    setTimeout(() => { loadPhotos(r); chatSeen(r); renderRows(); designBox(r); });
    const d = r.data;
    const team = teams.find((t) => t.id === r.teamId);
    const sorted = rankTeams(r);
    const top = sorted[0] && sorted[0].match ? sorted[0] : null;
    const custWa = (text) => `https://wa.me/${digits(d.phone)}?text=${encodeURIComponent(text)}`;
    const svcNames = d.services.map((id) => (svcById(id) || {}).ar?.t).filter(Boolean).join('، ');
    const visit = `${fmtDate(r.schedule || d.date)} — ${SLOT[d.slot] || ''}`;
    const waMsgs = [
      { label: 'تأكيد استلام الطلب', text: `مرحباً ${d.name}،\nتم استلام طلبك رقم #${r.id} لدى تمّ DONE ✓\nالخدمات: ${svcNames}\nسنتواصل معك لتأكيد موعد رفع المقاسات.` },
      { label: 'تأكيد موعد الزيارة', text: `مرحباً ${d.name}،\nنؤكد موعد زيارة فريق تمّ لطلبك #${r.id}:\n${visit}\nالموقع: ${city(d.city)}${d.district ? ' — ' + d.district : ''}\nللتعديل يرجى الرد على هذه الرسالة.` },
      { label: 'عرض السعر جاهز', text: `مرحباً ${d.name}،
عرض السعر لطلبك #${r.id} صار جاهز بالمحادثة على موقع تمّ DONE (طلباتي ← المحادثة وعرض السعر):
${location.origin}${location.pathname.replace(/admin.html$/, '')}` },
      { label: 'الطلب جاهز / تم', text: `مرحباً ${d.name}،\nتم الانتهاء من طلبك #${r.id} ✓\nشكراً لثقتك بـ تمّ DONE.` },
    ];
    const isLink = /^https?:\/\//i.test(d.address || '');

    $('#dTitle').textContent = '#' + r.id;
    $('#dCreated').textContent = 'وصل ' + fmtDT(r.createdAt);
    $('#dBody').innerHTML = `
      <div class="dactions">
        ${r.status < 4
          ? `<button class="btn btn--primary" data-finish="${r.id}">${svg('check')}إنهاء الطلب</button>`
          : `<span class="done-badge">${svg('check')}الطلب منتهي${r.completedAt ? ' · ' + fmtDT(r.completedAt) : ''}</span>`}
        <button class="btn btn--ghost danger" data-delete="${r.id}">${svg('trash')}حذف الطلب</button>
      </div>

      ${d.source === 'design' && d.design ? `<section class="dsec dsec--design" id="dDesign"><h4>${svg('design')}صمم بنفسك — ${esc(d.design.placeName || '')} <small dir="ltr">${d.design.room ? `${d.design.room.L} × ${d.design.room.W} × ${d.design.room.H} m` : ''}</small></h4><p class="muted">جاري تحميل الأسعار…</p></section>` : ''}
      <section class="dsec dsec--chat">
        <h4>${svg('chat')}المحادثة مع العميل وعرض السعر${d.source === 'calc' ? '<small class="chat-src">طلب من الحاسبة</small>' : d.source === 'design' ? '<small class="chat-src">طلب من صمم بنفسك</small>' : ''}</h4>
        ${d.quote ? `<div class="quote-sum"><span>${d.source === 'design' ? 'السعر اللي شافه العميل' : 'سعر الحاسبة'}: <b>${sarTxt(d.quote.ex)}</b> غير شامل الضريبة</span><span>شامل الضريبة: <b>${sarTxt(d.quote.inc)}</b></span></div>` : ''}
        <div class="chat__list" id="aChat">${DoneChat.thread(r.chat, 'a', r.id)}</div>
        <div class="chat-admin">
          <textarea class="input" id="aMsg" rows="2" maxlength="2000" placeholder="اكتب رد للعميل…"></textarea>
          <div class="chat-admin__row">
            <label class="btn btn--ghost btn--sm chat-admin__pdf">${svg('plus')}إرفاق عرض سعر PDF<input type="file" id="aPdf" accept="application/pdf,.pdf" hidden></label>
            <span class="chat-admin__file" id="aPdfName"></span>
            <button class="btn btn--primary btn--sm" id="aSend">إرسال للعميل</button>
          </div>
        </div>
      </section>

      ${r.status === 4 ? `
      <section class="dsec dsec--rating">
        <h4>${svg('star')}تقييم العميل</h4>
        ${r.rating
          ? `<div class="rating-big">${starsHTML(r.rating.stars)}<b>${r.rating.stars}/5</b><small class="muted">${fmtDT(r.rating.at)}</small></div>
             ${r.rating.comment ? `<p class="rating-note">«${esc(r.rating.comment)}»</p>` : '<p class="muted" style="font-size:.86rem">بدون ملاحظات.</p>'}`
          : `<p class="muted" style="font-size:.88rem;margin-bottom:.8rem">لم يقيّم العميل بعد. سيظهر له طلب التقييم عند فتح الموقع، أو أرسل له رابط التقييم:</p>
             <a class="btn btn--wa btn--sm" target="_blank" rel="noopener" href="https://wa.me/${digits(d.phone)}?text=${encodeURIComponent(`مرحباً ${d.name}، تم الانتهاء من طلبك #${r.id} لدى تمّ DONE ✓\nيسعدنا تقييمك للخدمة (دقيقة واحدة):\n${rateLink(r)}`)}">${svg('star')}إرسال رابط التقييم واتساب</a>`}
      </section>` : ''}

      <section class="dsec">
        <h4>${svg('sparkle')}حالة الطلب</h4>
        <div class="status-steps">
          ${STATUSES.map((s, i) => `<button data-status="${i}" class="${i < r.status ? 'done' : i === r.status ? 'current' : ''}">${svg(i < r.status ? 'check' : s.icon)}${s.ar}</button>`).join('')}
        </div>
      </section>

      <section class="dsec">
        <h4>${svg('team')}مين يروح للعميل</h4>
        ${teams.length ? `
        ${top ? `<div class="best-pick">
          <div><small>★ الأنسب لهالطلب</small><b>${esc(top.t.name)}</b>
            <span>${esc(top.t.lead || '')}${top.t.phone ? ` · <a dir="ltr" href="tel:${esc(top.t.phone)}">${esc(top.t.phone)}</a>` : ''}</span>
            <em>${esc(top.why)}</em></div>
          ${top.t.id !== r.teamId ? `<button type="button" class="btn btn--ghost btn--sm" data-pick="${top.t.id}">اختاره</button>` : '<span class="done-badge">محدد</span>'}
        </div>` : ''}
        <div class="assign">
          <div>
            <label class="label" for="aTeam">من الفريق</label>
            <select class="input" id="aTeam">
              <option value="">— اختر —</option>
              ${sorted.map((x) => `<option value="${x.t.id}" ${x.t.id === r.teamId ? 'selected' : ''}>${x.match ? '★ ' : ''}${esc(teamLabel(x.t))}${x.open ? ` (${x.open} جاري)` : ''}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="label" for="aDate">موعد الزيارة / التنفيذ</label>
            <input class="input" type="date" id="aDate" value="${esc(r.schedule || d.date || '')}">
          </div>
        </div>
        ${top ? '' : '<p class="suggest">ما في حدا بالفريق شغلته هالخدمة — فيك تختار أي واحد، أو حدد خدماته من صفحة «الفريق».</p>'}
        <div class="assign-actions">
          <button class="btn btn--primary" id="aSave">${svg('check')}حفظ التوزيع</button>
          ${team && team.phone ? `<a class="btn btn--wa" target="_blank" rel="noopener" href="https://wa.me/${digits(team.phone)}?text=${encodeURIComponent(teamMessage(r, team))}">${svg('phone')}إرسال الطلب لـ${esc(team.name)} واتساب</a>` : ''}
        </div>` : `<p class="muted">ما في حدا بالفريق بعد. <button class="btn btn--ghost btn--sm" data-goto-teams>${svg('plus')}إضافة للفريق</button></p>`}
      </section>

      <section class="dsec">
        <h4>${svg('phone')}العميل</h4>
        <div class="kv">
          <div><small>الاسم</small><b>${esc(d.name)}</b></div>
          <div><small>الجوال</small><b dir="ltr">${esc(d.phone)}</b></div>
          <div><small>البريد</small><b dir="ltr">${esc(d.email) || '—'}</b></div>
          <div><small>يفضّل التواصل</small><b>${d.contact === 'call' ? 'اتصال' : 'واتساب'}</b></div>
        </div>
        <div class="contact-btns">
          <a class="btn btn--ghost btn--sm" href="tel:${esc(d.phone)}">${svg('phone')}اتصال</a>
          <a class="btn btn--wa btn--sm" target="_blank" rel="noopener" href="${custWa(`مرحباً ${d.name}، معك فريق تمّ DONE بخصوص طلبك #${r.id}.`)}">واتساب العميل</a>
        </div>
        <div class="wa-templates">
          <small>رسائل جاهزة للعميل على واتساب ${d.contact === 'whatsapp' ? '<b class="wa-pref">العميل يفضّل واتساب</b>' : ''}</small>
          <div>${waMsgs.map((m) => `<a class="act act--done" target="_blank" rel="noopener" href="${custWa(m.text)}">${svg('phone')}<span>${m.label}</span></a>`).join('')}</div>
        </div>
      </section>

      <section class="dsec">
        <h4>${svg('grid')}تفاصيل المشروع</h4>
        <div class="review__tags" style="margin-bottom:.9rem">${d.services.map((id) => { const s = svcById(id); return s ? `<span>${svg(s.icon)}${s.ar.t}</span>` : ''; }).join('')}</div>
        <div class="kv">
          <div><small>نوع العقار</small><b>${PROPERTY[d.property] || '—'}</b></div>
          <div><small>المساحة</small><b>${d.area ? d.area + ' م²' : 'غير محددة'}</b></div>
          <div><small>الخامة</small><b>${MATERIAL[d.material] || '—'}</b></div>
          <div><small>تصميم قبل التنفيذ</small><b>${d.needDesign ? 'نعم' : 'لا'}</b></div>
          ${d.cabinetType ? `<div><small>نوع المطبخ</small><b>${CAB_TYPE[d.cabinetType] || esc(d.cabinetType)}</b></div>` : ''}
          ${d.adsItems && d.adsItems.length ? `<div><small>المواد الإعلانية</small><b>${esc(adsAr(d.adsItems))}</b></div>` : ''}
          ${d.notes ? `<div class="full"><small>وصف العميل</small><b>${esc(d.notes)}</b></div>` : ''}
          ${d.photos && d.photos.length ? `<div class="full"><small>صور الموقع المرفقة (${d.photos.length})</small>${
            d.photos.some((p) => String(p).includes('/'))
              ? `<div class="dphotos" id="dPhotos">${d.photos.map(() => '<span class="dphotos__ph"></span>').join('')}</div>`
              : `<b>${d.photos.length} صورة (أُرسلت قبل تفعيل رفع الصور)</b>`}</div>` : ''}
        </div>
      </section>

      <section class="dsec">
        <h4>${svg('pin')}الموقع والموعد المطلوب</h4>
        <div class="kv">
          <div><small>المدينة</small><b>${esc(city(d.city))}</b></div>
          <div><small>الحي</small><b>${esc(d.district) || '—'}</b></div>
          <div class="full"><small>العنوان</small><b>${d.address ? (isLink ? `<a href="${esc(d.address)}" target="_blank" rel="noopener" style="color:var(--gold-2)">فتح الموقع على الخريطة</a>` : esc(d.address)) : '—'}</b></div>
          <div><small>التاريخ المفضل</small><b>${fmtDate(d.date)}</b></div>
          <div><small>الفترة</small><b>${SLOT[d.slot] || '—'}</b></div>
        </div>
      </section>

      <section class="dsec">
        <h4>${svg('pen')}ملاحظات داخلية</h4>
        <div class="notes-list">${(r.notes || []).map((n) => `<div><small>${fmtDT(n.at)}</small>${esc(n.text)}</div>`).join('') || '<p class="muted" style="font-size:.86rem">لا توجد ملاحظات.</p>'}</div>
        <div class="note-add"><input class="input" id="noteIn" placeholder="أضف ملاحظة للفريق أو للمتابعة…"><button class="btn btn--primary btn--sm" id="noteAdd">إضافة</button></div>
      </section>

      <section class="dsec">
        <h4>${svg('clock')}سجل الطلب</h4>
        <ul class="log">${[...(r.log || [])].reverse().map((l) => `<li><span>${esc(l.text === 'created' ? 'تم إنشاء الطلب' : l.text)}</span><time>${fmtDT(l.at)}</time></li>`).join('')}</ul>
      </section>

    `;
  }

  const sarTxt = (v) => `${Number(v || 0).toLocaleString('en', { maximumFractionDigits: 2 })} ر.س`;
  function chatSeen(r) {
    const box = $('#aChat'); if (box) box.scrollTop = box.scrollHeight;
    DoneChat.seen(r.id, r.chat, 'a');
  }
  // new customer messages while the request is open
  setInterval(async () => {
    if (!openId || $('#reqDrawer').hidden || document.visibilityState !== 'visible' || !DoneAPI.session()) return;
    const id = openId, fresh = await DoneAPI.getRequest(id).catch(() => null);
    const r = reqs.find((x) => x.id === id);
    if (!fresh || !r || openId !== id || JSON.stringify(fresh.chat || []) === JSON.stringify(r.chat || [])) return;
    r.chat = fresh.chat || [];
    $('#aChat').innerHTML = DoneChat.thread(r.chat, 'a', r.id); chatSeen(r);
  }, 15000);
  $('#dBody').addEventListener('change', (e) => {
    if (e.target.id !== 'aPdf') return;
    const f = e.target.files[0];
    if (f && !/pdf$/i.test(f.type || f.name)) { toast('الملف لازم يكون PDF'); e.target.value = ''; }
    else if (f && f.size > 5e6) { toast('الملف أكبر من 5 ميغا — صغّره وجرّب'); e.target.value = ''; }
    $('#aPdfName').textContent = e.target.files[0] ? e.target.files[0].name : '';
  });
  $('#dBody').addEventListener('click', async (e) => {
    const r = reqs.find((x) => x.id === openId); if (!r) return;
    if (e.target.closest('#aSend')) {
      const text = $('#aMsg').value.trim(), file = $('#aPdf').files[0];
      if (!text && !file) return $('#aMsg').focus();
      const b = $('#aSend'); b.disabled = true; b.textContent = file ? 'جاري رفع الملف…' : 'جاري الإرسال…';
      try {
        const up = file ? await DoneAPI.uploadQuote(r.id, file) : null;
        r.chat = await DoneAPI.adminSend(r.id, { text, file: up });
        $('#aMsg').value = ''; $('#aPdf').value = ''; $('#aPdfName').textContent = '';
        $('#aChat').innerHTML = DoneChat.thread(r.chat, 'a', r.id); chatSeen(r);
        if (up && r.status === 0) await DoneAPI.updateRequest(r.id, {}, 'إرسال عرض السعر للعميل');
        toast(up ? 'انبعت عرض السعر للعميل ✓' : 'انبعتت الرسالة ✓');
      } catch (err) {
        console.error(err);
        toast(/chat|column|quote|404|400|403/i.test(String(err)) ? 'المحادثة لسا مش مفعّلة بقاعدة البيانات' : 'ما انبعتت — تحقق من الإنترنت وجرّب');
      } finally { b.disabled = false; b.textContent = 'إرسال للعميل'; }
      return;
    }
    const st = e.target.closest('[data-status]');
    if (st) {
      const s = +st.dataset.status;
      if (s === r.status) return;
      await DoneAPI.updateRequest(r.id, { status: s }, `تغيير الحالة إلى «${STATUSES[s].ar}»`);
      toast('تم تحديث الحالة'); return load();
    }
    const pick = e.target.closest('[data-pick]');
    if (pick) { $('#aTeam').value = pick.dataset.pick; $('#aSave').click(); return; }
    if (e.target.closest('#aSave')) {
      const teamId = $('#aTeam').value || null, schedule = $('#aDate').value || null;
      const t = teams.find((x) => x.id === teamId);
      const patch = { teamId, schedule };
      if (teamId && r.status === 0) patch.status = 1;
      await DoneAPI.updateRequest(r.id, patch, t ? `توزيع على «${t.name}»${schedule ? ' — موعد ' + fmtDate(schedule) : ''}` : 'إلغاء التوزيع');
      toast(t ? 'تم توزيع الطلب على ' + t.name : 'تم إلغاء التوزيع'); return load();
    }
    if (e.target.closest('#noteAdd')) {
      const v = $('#noteIn').value.trim(); if (!v) return;
      await DoneAPI.addNote(r.id, v); toast('تمت إضافة الملاحظة'); return load();
    }
    if (e.target.closest('[data-goto-teams]')) { closeRequest(); setView('teams'); openTeam(); return; }
    if (e.target.closest('[data-finish]')) return finishRequest(r.id);
    if (e.target.closest('[data-delete]')) return removeRequest(r.id);
  });
  $('#dBody').addEventListener('keydown', (e) => { if (e.target.id === 'noteIn' && e.key === 'Enter') { e.preventDefault(); $('#noteAdd').click(); } });

  /* ================= CUSTOMERS ================= */
  const fmtDay = (ts) => new Date(ts).toLocaleDateString(LOC, { day: 'numeric', month: 'short', year: 'numeric' });
  function renderCustomers() {
    const returning = customers.filter((c) => c.count > 1).length;
    const rated = customers.filter((c) => c.avg != null);
    const avg = rated.length ? rated.reduce((a, c) => a + c.avg, 0) / rated.length : null;
    $('#custStats').innerHTML = `
      <div class="stat"><small>${svg('team')}إجمالي العملاء</small><b>${customers.length}</b></div>
      <div class="stat"><small>${svg('sparkle')}عملاء متكررون</small><b>${returning}</b></div>
      <div class="stat"><small>${svg('plus')}مسجّلون بدون طلبات</small><b>${customers.filter((c) => !c.count).length}</b></div>
      <div class="stat stat--rating"><small>${svg('star')}رضا العملاء</small><b>${avg != null ? avg.toFixed(1) : '—'}<span>/5</span></b></div>`;

    const q = custFilter.q.trim().toLowerCase(), qd = q.replace(/\D/g, '');
    const list = customers.filter((c) => {
      if (custFilter.kind === 'returning' && c.count < 2) return false;
      if (custFilter.kind === 'new' && c.count !== 1) return false;
      if (custFilter.kind === 'open' && !c.open) return false;
      if (custFilter.kind === 'none' && c.count !== 0) return false;
      if (q && !(c.name.toLowerCase().includes(q) || (qd && c.phone.replace(/\D/g, '').includes(qd)))) return false;
      return true;
    });
    $('#custRows').innerHTML = list.map((c) => `
      <tr data-cust="${esc(c.phone)}">
        <td class="t-name"><b>${esc(c.name)}</b>${c.count > 1 ? '<span class="tag tag--gold">عميل متكرر</span>' : c.count === 1 ? '<span class="tag">جديد</span>' : '<span class="tag tag--muted">مسجّل — بدون طلبات</span>'}</td>
        <td dir="ltr" style="text-align:end;font-family:var(--font-latin)">${esc(c.phone)}</td>
        <td><b class="num">${c.count}</b></td>
        <td><span class="st st--3">${c.open} جارية</span> <span class="st st--4">${c.done} منتهية</span></td>
        <td>${c.avg != null ? `${starsHTML(Math.round(c.avg))} <small class="muted">${c.avg.toFixed(1)}</small>` : '<small class="muted">—</small>'}</td>
        <td><small>${fmtDay(c.first)}</small></td>
        <td><small>${fmtDay(c.last)}</small></td>
        <td class="t-act">
          <a class="act act--done" target="_blank" rel="noopener" href="https://wa.me/${digits(c.phone)}" title="واتساب">${svg('phone')}<span>واتساب</span></a>
          <button class="act" data-cust-reqs="${esc(c.phone)}">${svg('list')}<span>طلباته</span></button>
        </td>
      </tr>`).join('');
    $('.table--cust').hidden = !list.length;
    const empty = $('#custEmpty');
    empty.hidden = !!list.length;
    if (!list.length) empty.innerHTML = customers.length ? `${svg('team')}<b>لا يوجد عملاء مطابقون</b>جرّب بحثاً آخر.` : `${svg('team')}<b>لا يوجد عملاء بعد</b>يظهر العميل هنا تلقائياً بعد أول طلب، ويُعرَّف برقم جواله.`;
  }
  $('#cq').addEventListener('input', (e) => { custFilter.q = e.target.value; renderCustomers(); });
  $('#cFilter').addEventListener('change', (e) => { custFilter.kind = e.target.value; renderCustomers(); });
  $('#custRows').addEventListener('click', (e) => {
    if (e.target.closest('a')) return;
    const b = e.target.closest('[data-cust-reqs]') || e.target.closest('[data-cust]');
    if (!b) return;
    const phone = b.dataset.custReqs || b.dataset.cust;
    filter = { status: 'all', q: phone.replace('+966', ''), service: '', city: '', team: '' };
    $('#q').value = filter.q; $('#fService').value = ''; $('#fCity').value = ''; $('#fTeam').value = '';
    renderStats(); renderRows(); setView('requests');
  });
  $('#exportCust').addEventListener('click', () => {
    const head = ['الاسم', 'الجوال', 'البريد', 'عدد الطلبات', 'جارية', 'منتهية', 'متوسط التقييم', 'المدن', 'أول طلب', 'آخر طلب', 'أرقام الطلبات'];
    const rows = customers.map((c) => [c.name, c.phone, c.email, c.count, c.open, c.done, c.avg != null ? c.avg.toFixed(1) : '',
      c.cities.map(city).join(' / '), fmtDay(c.first), fmtDay(c.last), c.ids.join(' ')]);
    const csv = '﻿' + [head, ...rows].map((row) => row.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `done-customers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  /* ================= TEAMS ================= */
  const openTeams = new Set();   // team cards opened (kept when the list refreshes)
  function renderTeams() {
    const box = $('#teams');
    if (!teams.length) {
      box.innerHTML = `<div class="empty panel" style="grid-column:1/-1">${svg('team')}<b>ما في حدا بالفريق بعد</b>اكبس «إضافة للفريق» وسجّل الاسم والجوال والشغلة.</div>`;
      return;
    }
    // requests nobody has yet — each card offers them, best match for this member first
    const waiting = reqs.filter((r) => !r.teamId && r.status < 4);
    box.innerHTML = teams.map((t) => {
      const mine = reqs.filter((r) => r.teamId === t.id);
      const active = mine.filter((r) => r.status < 4).length;
      const offer = waiting.map((r) => ({ r, top: (rankTeams(r)[0] || {}).t === t, m: rankTeams(r).find((x) => x.t === t) }))
        .sort((a, b) => b.m.score - a.m.score);
      const give = offer.length ? `
        <div class="team__give">
          <select class="input" data-give-sel="${t.id}">
            <option value="">— أعطيه طلب —</option>
            ${offer.map(({ r, top, m }) => `<option value="${esc(r.id)}">${top ? '★ ' : m.match ? '• ' : ''}#${esc(r.id)} · ${esc(r.data.name || '')} · ${esc(r.data.services.map((id) => (svcById(id) || {}).ar?.t?.split(' (')[0]).filter(Boolean).join('، '))}</option>`).join('')}
          </select>
          <button type="button" class="btn btn--primary btn--sm" data-give="${t.id}">أعطيه</button>
        </div>
        <p class="team__hint">★ = هو الأنسب لهالطلب · • = بيشتغل هالخدمة</p>` : '';
      return `
      <article class="team ${openTeams.has(t.id) ? 'open' : ''}" data-team-card="${t.id}">
        <button type="button" class="team__top" data-team-toggle="${t.id}" aria-expanded="${openTeams.has(t.id)}">
          <span class="team__av">${esc(t.name.replace(/^فريق\s*/, '').replace(/^ال/, '').charAt(0) || 'ف')}</span>
          <span class="team__name"><h3>${esc(t.name)}</h3>${t.lead ? `<small class="team__role">${esc(t.lead)}</small>` : ''}</span>
          ${active ? `<b class="team__badge" title="طلبات جارية">${active}</b>` : ''}
          <span class="team__chev">${svg('chev')}</span>
        </button>
        <div class="team__more">
          ${t.phone ? `<div class="team__info">
            ${t.phone ? `<a class="team__phone" dir="ltr" href="tel:${esc(t.phone)}">${svg('phone')}${esc(t.phone)}</a>` : ''}</div>` : ''}
        <div class="skill-tags">${(t.skills || []).map((id) => { const s = svcById(id); return s ? `<span>${svg(s.icon)}${s.ar.t}</span>` : ''; }).join('')}</div>
        <div class="team__load"><span><b>${active}</b>طلبات جارية</span><span><b>${mine.length - active}</b>منجزة</span></div>
        ${give}
        <div class="team__actions">
          <button class="btn btn--ghost" data-team-filter="${t.id}">${svg('list')}طلباته</button>
          <button class="btn btn--ghost" data-team-edit="${t.id}">${svg('pen')}تعديل</button>
        </div>
        </div>
      </article>`;
    }).join('');
  }

  $('#teams').addEventListener('click', async (e) => {
    const tg = e.target.closest('[data-team-toggle]');
    if (tg) {
      const id = tg.dataset.teamToggle, card = tg.closest('.team'), on = !card.classList.contains('open');
      card.classList.toggle('open', on); tg.setAttribute('aria-expanded', on);
      if (on) { openTeams.add(id); card.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } else openTeams.delete(id);
      return;
    }
    const gv = e.target.closest('[data-give]');
    if (gv) {
      const t = teams.find((x) => x.id === gv.dataset.give), sel = $(`[data-give-sel="${gv.dataset.give}"]`);
      const r = sel && reqs.find((x) => x.id === sel.value);
      if (!r) { sel && sel.focus(); return toast('اختر الطلب أول'); }
      const patch = { teamId: t.id, schedule: r.schedule || r.data.date || null };
      if (r.status === 0) patch.status = 1;
      await DoneAPI.updateRequest(r.id, patch, `توزيع على «${t.name}»`);
      toast(`تم إعطاء الطلب #${r.id} لـ${t.name}`); return load();
    }
    const ed = e.target.closest('[data-team-edit]');
    if (ed) return openTeam(teams.find((t) => t.id === ed.dataset.teamEdit));
    const f = e.target.closest('[data-team-filter]');
    if (f) { filter.team = f.dataset.teamFilter; $('#fTeam').value = filter.team; filter.status = 'all'; renderStats(); renderRows(); setView('requests'); }
  });
  $('#addTeam').addEventListener('click', () => openTeam());

  function openTeam(t = null) {
    $('#teamModalTitle').textContent = t ? 'تعديل' : 'إضافة للفريق';
    $('#tId').value = t ? t.id : '';
    $('#tName').value = t ? t.name : '';
    $('#tLead').value = t ? t.lead || '' : '';
    $('#tPhone').value = t ? t.phone || '' : '';
    $('#tSkills').innerHTML = SERVICES.filter((s) => !s.hidden).map((s) => `<label><input type="checkbox" value="${s.id}" ${t && (t.skills || []).includes(s.id) ? 'checked' : ''}><span>${s.ar.t}</span></label>`).join('');
    $('#tDelete').hidden = !t;
    $('#teamErr').textContent = '';
    $('#teamModal').hidden = false;
    $('#tName').focus();
  }
  function closeTeam() { $('#teamModal').hidden = true; }
  $$('[data-close-team]').forEach((b) => b.addEventListener('click', closeTeam));

  $('#teamForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = $('#tName').value.trim();
    const skills = $$('#tSkills input:checked').map((i) => i.value);
    if (!name) { $('#teamErr').textContent = 'اكتب الاسم'; return; }
    const ph = $('#tPhone').value.replace(/[^\d+]/g, '');
    if (ph && !/^(\+?966|0)?5\d{8}$/.test(ph)) { $('#teamErr').textContent = 'رقم الجوال مش صحيح — مثال: 0512345678'; return; }
    if (!skills.length && !$('#tLead').value.trim()) { $('#teamErr').textContent = 'اكتب شغلته أو اختر الخدمات اللي بيشتغلها'; return; }
    await DoneAPI.saveTeam({ id: $('#tId').value || undefined, name, lead: $('#tLead').value.trim(), phone: $('#tPhone').value.trim(), skills });
    closeTeam(); toast('تم الحفظ'); load();
  });
  $('#tDelete').addEventListener('click', async () => {
    if (!confirm('حذفه من الفريق؟ الطلبات اللي معه بترجع غير موزّعة.')) return;
    await DoneAPI.deleteTeam($('#tId').value); closeTeam(); toast('تم حذف الفريق'); load();
  });

  /* ================= «صمم بنفسك» REQUESTS ================= */
  // sale from the prices page (settings.prices.design), cost from the admin-only costs (costs.design)
  let dPrices = null;
  async function designPrices() {
    if (!dPrices) {
      const [s, c] = await Promise.all([DoneAPI.getSettings(), DoneAPI.getCosts().catch(() => ({}))]);
      dPrices = { sale: (s && s.prices && s.prices.design) || {}, cost: (c && c.design) || {} };
    }
    return dPrices;
  }
  async function designBox(r) {
    const box = document.getElementById('dDesign'), dz = r.data.design;
    if (!box || !dz) return;
    let P = { sale: {}, cost: {} };
    try { P = await designPrices(); } catch (e) { console.warn(e); }
    if (openId !== r.id || !document.getElementById('dDesign')) return;
    const num = (v) => (v == null || v === '' || !isFinite(Number(v)) ? null : Number(v));
    const m2 = (v) => (v == null ? '—' : Number(v).toLocaleString('en', { maximumFractionDigits: 2 }));
    let tSale = 0, tCost = 0, tSaleC = 0, missSale = 0, missCost = 0;
    const rows = (dz.lines || []).map((l) => {
      const q = num(l.qty) || 0, fromCat = l.code && !l.own && !l.custom;
      const sale = fromCat && num(P.sale[l.code]) != null ? num(P.sale[l.code]) : num(l.price);
      const cost = fromCat ? num(P.cost[l.code]) : null;
      const ts = sale == null ? null : sale * q, tc = cost == null ? null : cost * q;
      if (ts == null) missSale++; else tSale += ts;
      if (tc == null) missCost++; else { tCost += tc; if (ts != null) tSaleC += ts; }
      const tag = fromCat && num(P.sale[l.code]) == null && l.demo ? '<em class="d-demo">تجريبي</em>' : '';
      return `<tr><td><b>${esc(l.name)}</b>${tag}<small>${esc(l.label)}${l.code ? ' · <bdi dir="ltr">' + esc(l.code) + '</bdi>' : ''}</small></td><td>${m2(q)} ${D_UNIT[l.unit] || ''}</td><td>${m2(sale)}</td><td>${m2(cost)}</td><td>${m2(ts)}</td><td>${m2(tc)}</td></tr>`;
    }).join('');
    const profit = tSaleC - tCost, pct = tSaleC ? Math.round((profit / tSaleC) * 100) : 0;
    const vat = tSale * PRICING.VAT;
    box.innerHTML = `<h4>${svg('design')}صمم بنفسك — ${esc(dz.placeName || '')} <small dir="ltr">${dz.room ? `${dz.room.L} × ${dz.room.W} × ${dz.room.H} m` : ''}</small></h4>
      <div class="pr-scroll"><table class="pr-table d-table"><thead><tr><th>الصنف</th><th>الكمية</th><th>سعر البيع</th><th>الكلفة</th><th>مجموع البيع</th><th>مجموع الكلفة</th></tr></thead><tbody>${rows}</tbody></table></div>
      <div class="d-sum">
        <span>البيع: <b>${sarTxt(tSale)}</b> <small>+ ضريبة ${sarTxt(vat)} = ${sarTxt(tSale + vat)}</small></span>
        <span>الكلفة: <b>${sarTxt(tCost)}</b></span>
        <span class="${profit < 0 ? 'neg' : 'ok'}">الربح${missCost ? ' (على البنود اللي إلها كلفة)' : ''}: <b>${sarTxt(profit)}</b> <small>${pct}%</small></span>
      </div>
      ${missSale || missCost ? `<p class="muted d-miss">${missSale ? `${missSale} بند بدون سعر بيع. ` : ''}${missCost ? `${missCost} بند بدون كلفة — حطها من «الأسعار والحاسبة» ← صمم بنفسك.` : ''}</p>` : ''}
      <div class="d-acts"><a class="btn btn--primary btn--sm" href="design/#req=${encodeURIComponent(r.id)}" target="_blank" rel="noopener">${svg('design')}افتح التصميم</a>
      <button type="button" class="btn btn--ghost btn--sm" data-design-quote="${esc(r.id)}">${svg('chat')}اكتب السعر بالمحادثة</button></div>`;
  }
  // put a ready price message in the chat box (the admin can edit it before sending)
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-design-quote]'); if (!b) return;
    const r = reqs.find((x) => x.id === b.dataset.designQuote); if (!r) return;
    const P = await designPrices().catch(() => ({ sale: {} }));
    const num = (v) => (v == null || v === '' || !isFinite(Number(v)) ? null : Number(v));
    let t = 0; (r.data.design.lines || []).forEach((l) => { const s = l.code && !l.own && !l.custom && num(P.sale[l.code]) != null ? num(P.sale[l.code]) : num(l.price); if (s != null) t += s * (num(l.qty) || 0); });
    const m = $('#aMsg'); if (!m) return;
    m.value = `مرحباً ${r.data.name}،\nراجعنا تصميمك (${r.data.design.placeName}). السعر النهائي للتوريد والتنفيذ: ${sarTxt(t)} غير شامل الضريبة، و${sarTxt(t * (1 + PRICING.VAT))} شامل الضريبة.\nإذا مناسب لك منحدد موعد التنفيذ. قلنالك تمّ ✓`;
    m.focus(); m.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  /* ================= PRICES & CALCULATOR ================= */
  // sale prices → public settings "prices" (customers see them); costs → admin-only "costs"
  let SALEP = {}, COSTP = {}, prLoaded = false, prDirty = false;
  const prTab = { sink: 0, table: 'wood', glass: 0 };
  const getP = (o, path) => path.reduce((a, k) => (a == null ? undefined : a[k]), o);
  function setP(o, path, v) {
    let a = o;
    path.slice(0, -1).forEach((k, i) => { if (a[k] == null) a[k] = typeof path[i + 1] === 'number' ? [] : {}; a = a[k]; });
    a[path[path.length - 1]] = v;
  }
  const sar = (v) => (v == null ? '—' : Math.round(v).toLocaleString('en'));
  const TABLE_LBL = (i) => `${PRICING.TABLE_SIZES[i][0]} × ${PRICING.TABLE_SIZES[i][1]} سم`;

  // one marble price per m² for sinks, countertops and table tops (the same row shows under each)
  const MARBLE_ROW = { l: 'رخام (للمتر المربع) — مغاسل وأسطح مطابخ وطاولات', path: ['stone', 'marble'] };
  const D_UNIT = { m2: 'م²', m: 'متر طولي', pc: 'قطعة' };
  const designItems = () => (window.DM_CATALOG || []);
  function prRows(p) {
    if (p.kind === 'design') return designItems().map((i) => ({ l: `<bdi dir="ltr">${esc(i.code)}</bdi> ${esc(i.name)} <small class="muted">(لكل ${D_UNIT[i.unit] || 'قطعة'})</small>`, path: ['design', i.code], ph: i.price }));
    if (p.kind === 'kitchen') return [{ l: 'بورسلان: السطح (للمتر الطولي)', path: ['kitchen', 'lm'] }, { l: 'بورسلان: إضافة جدران المطبخ (للمتر الطولي)', path: ['kitchen', 'walls'] },
      { l: 'فتحة غاز (للفتحة)', path: ['kitchen', 'gas'] }, { l: 'فتحة حوض (للفتحة)', path: ['kitchen', 'sinkCut'] }, MARBLE_ROW];
    if (p.kind === 'sink') return [...PRICING.SINK_LENGTHS.map((L) => ({ l: `${L} × 55 × 25 سم`, path: ['sink', String(L), prTab.sink] })), { l: 'الحوض الثاني (إضافة للمغسلة بحوضين)', path: ['sink', 'double'] }, MARBLE_ROW];
    if (p.kind === 'table') return [...PRICING.TABLE_SIZES.map((_, i) => ({ l: TABLE_LBL(i), path: ['table', prTab.table, i] })), { l: 'الطاولة الدائرية (120 سم)', path: ['table', 'round'] }, MARBLE_ROW];
    if (p.kind === 'ads') return (typeof ADS_ITEMS !== 'undefined' ? ADS_ITEMS : []).map(([k, ar]) => ({ l: `${ar} (لكل ${PRICING.UNITS[PRICING.ADS_UNITS[k]]})`, path: ['ads', k] }));
    if (p.kind === 'mosaic') return PRICING.MOSAIC.types.map(([k, ar]) => ({ l: `${ar} (للحبة 30×30 سم)`, path: ['mosaic', k] }));
    // glass & mirrors: per m², one tab per glass colour; the two mirror prices are the same under every tab
    if (p.kind === 'glass') return [...Object.keys(PRICING.GLASS.groups).map((g) => ({ l: `${PRICING.GLASS.groups[g][0]} (للمتر المربع)`, path: ['glass', g, prTab.glass] })),
      ...Object.keys(PRICING.GLASS.mirror).map((k) => ({ l: `${PRICING.GLASS.mirror[k][0]} 6 ملم (للمتر المربع)`, path: ['glass', 'mirror', k] }))];
    if (p.kind === 'typed') { const c = PRICING.TYPED[p.id]; return c.types.map(([k, ar]) => ({ l: `${ar} (للمتر المربع)`, path: [c.key, k] })); }
    return [{ l: `السعر (لكل ${PRICING.UNITS[p.unit]})`, path: ['simple', p.id] }];
  }
  function prMargin(path) {
    const s = PRICING.val(getP(SALEP, path)), c = PRICING.val(getP(COSTP, path));
    if (s == null || c == null) return { txt: '—', pct: '', cls: '' };
    const p = s - c, pct = s ? Math.round((p / s) * 100) : 0;
    return { txt: sar(p), pct: pct + '%', cls: p < 0 ? 'neg' : pct < 15 ? 'low' : 'ok' };
  }
  function prTable(p) {
    const cell = (side, path, ph) => { const v = getP(side === 'sale' ? SALEP : COSTP, path); return `<input class="input pr-in" type="number" inputmode="decimal" min="0" step="any" data-side="${side}" data-path='${JSON.stringify(path)}' value="${v == null ? '' : v}"${ph != null ? ` placeholder="${ph} تجريبي"` : ''}>`; };
    const rows = prRows(p).map((r) => { const m = prMargin(r.path); return `<tr><th>${r.l}</th><td>${cell('cost', r.path)}</td><td>${cell('sale', r.path, r.ph)}</td><td class="pr-m ${m.cls}">${m.txt}</td><td class="pr-pct ${m.cls}">${m.pct}</td></tr>`; }).join('');
    const tabs = p.kind === 'sink'
      ? `<div class="kc-chips pr-sub">${PRICING.SINK_TYPES.map((t, i) => `<button type="button" class="kc-chip ${prTab.sink === i ? 'on' : ''}" data-pr-sink="${i}">${t}</button>`).join('')}</div><p class="muted pr-hint">المغسلة بحوضين (داخلي أو خارجي) = سعر نفس النوع + الحوض الثاني. الطول اللي بين مقاسين ياخذ سعر المقاس الأكبر.</p>`
      : p.kind === 'table'
        ? `<div class="kc-chips pr-sub">${PRICING.TABLE_TYPES.map(([k, t]) => `<button type="button" class="kc-chip ${prTab.table === k ? 'on' : ''}" data-pr-table="${k}">${t}</button>`).join('')}</div><p class="muted pr-hint">المقاس الخاص ياخذ سعر أصغر مقاس يدخل فيه.</p>`
        : p.kind === 'glass'
          ? `<div class="kc-chips pr-sub">${PRICING.GLASS.colours.map((c, i) => (PRICING.GLASS.off.includes(i) ? '' : `<button type="button" class="kc-chip ${prTab.glass === i ? 'on' : ''}" data-pr-glass="${i}">${c[0]}</button>`)).join('')}</div><p class="muted pr-hint">زجاج 10 ملم حسب لونه. الثابت لحد 75 سم بياخد سعر 60–70، والأعرض سعر 80–100. أسعار المرايا نفسها تحت كل الألوان.</p>`
          : '';
    // kitchen: the cutout sizes the customer can pick from (width × depth in cm)
    const cutField = (kind, label) => `<label class="pr-cut"><span>${label}</span>
      <input class="input" data-cut-sizes="${kind}" dir="ltr" placeholder="60×48، 90×50" value="${PRICING.sizesTxt(PRICING.cutSizes(SALEP, kind))}"></label>`;
    const cuts = p.kind === 'kitchen'
      ? `<div class="pr-cuts"><b>مقاسات الفتحات (العميل يختار منها)</b>
          ${cutField('gas', 'فتحة الغاز')}${cutField('sink', 'فتحة الحوض')}
          <p class="muted pr-hint">اكتب كل مقاس طول×عرض بالسنتيمتر، وافصل بين المقاسات بفاصلة. مثال: 60×48، 90×50</p></div>`
      : '';
    return `${tabs}<div class="pr-scroll"><table class="pr-table"><thead><tr><th>البند</th><th>الكلفة</th><th>سعر البيع</th><th>الربح</th><th>%</th></tr></thead><tbody>${rows}</tbody></table></div>${cuts}`;
  }
  function renderPricing(openId) {
    const open = openId != null ? openId : [...document.querySelectorAll('#prList details[open]')].map((d) => d.dataset.id);
    const DESIGN_P = designItems().length ? [{ id: 'selfdesign', name: 'صمم بنفسك (أصناف التصميم)', kind: 'design', unit: 'pc' }] : [];
    $('#prList').innerHTML = [...PRICING.products(SALEP), ...DESIGN_P].map((p) => `
      <details class="panel pr-acc" data-id="${p.id}" ${[].concat(open).includes(p.id) ? 'open' : ''}>
        <summary><b>${p.name}</b><small>${p.kind === 'design' ? 'سعر كل صنف بوحدته — الفاضي بيضل بسعره التجريبي' : p.kind === 'sink' ? 'لكل مغسلة حسب الطول' : p.kind === 'table' ? 'لكل طاولة حسب المقاس' : 'لكل ' + PRICING.UNITS[p.unit]}</small>
          ${p.custom ? `<button type="button" class="kc-x" data-pr-del="${p.id}" title="حذف المنتج">×</button>` : ''}</summary>
        ${prTable(p)}
      </details>`).join('');
    // calculator picker: one picture card per product (same look as the home page cards)
    const UNIT_ICON = { m2: 'grid', lm: 'ruler', pc: 'check' };
    const on = $('#pcProducts .on');
    $('#pcProducts').innerHTML = PRICING.products(SALEP).map((p) => {
      const s = SERVICES.find((x) => x.id === p.id), i = p.name.indexOf('(');
      const name = i > 0 ? `${p.name.slice(0, i).trim()}<small class="quick__sub">${p.name.slice(i)}</small>` : p.name;
      const img = s ? `<img src="${s.img}" onerror="this.onerror=null;this.src='${s.fallback}'" alt="" loading="lazy">` : `<span class="pc-ph">${svg(UNIT_ICON[p.unit] || 'grid')}</span>`;
      return `<button type="button" class="quick__item pc-card" data-pc="${p.id}">
        <span class="quick__img">${img}</span>
        <span class="quick__body"><span class="quick__ico">${svg(s ? s.icon : UNIT_ICON[p.unit] || 'grid')}</span>
          <span class="quick__label">${name}</span><small class="pc-unit">${p.kind === 'sink' ? 'لكل مغسلة' : p.kind === 'table' ? 'لكل طاولة' : 'لكل ' + PRICING.UNITS[p.unit]}</small></span>
      </button>`;
    }).join('');
    if (on) { const b = $(`#pcProducts [data-pc="${on.dataset.pc}"]`); if (b) b.classList.add('on'); }
  }
  async function loadPricing() {
    if (prLoaded) return;
    const [s, c] = await Promise.all([DoneAPI.getSettings(), DoneAPI.getCosts().catch(() => ({}))]);
    SALEP = PRICING.withDefaults(s.prices); COSTP = PRICING.withDefaults(c, PRICING.DEFAULT_COST);   // Makarem labour prices fill what was never saved
    if (Number(s.porcelainPrice) > 0 && getP(SALEP, ['simple', 'porcelain']) == null) setP(SALEP, ['simple', 'porcelain'], Number(s.porcelainPrice));
    prLoaded = true; renderPricing([]);
    window.DoneCalc.setPrices(SALEP, COSTP);
    showCalc('kitchen');
  }
  function showCalc(id) {
    document.querySelectorAll('#pcProducts [data-pc]').forEach((b) => b.classList.toggle('on', b.dataset.pc === id));
    window.DoneCalc.setPrices(SALEP, COSTP);
    window.DoneCalc.show(id);
  }
  document.addEventListener('click', (e) => {
    if (e.target.closest('button[data-view="pricing"]')) loadPricing();
    const tab = e.target.closest('[data-ptab]');
    if (tab) {
      document.querySelectorAll('[data-ptab]').forEach((b) => b.classList.toggle('on', b === tab));
      document.querySelectorAll('[data-ppane]').forEach((p) => { p.hidden = p.dataset.ppane !== tab.dataset.ptab; });
      if (tab.dataset.ptab === 'calc') { window.DoneCalc.setPrices(SALEP, COSTP); const on = $('#pcProducts .on'); showCalc(on ? on.dataset.pc : 'kitchen'); }
    }
    const pc = e.target.closest('[data-pc]');
    if (pc) { showCalc(pc.dataset.pc); $('.kc--inline').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    const st = e.target.closest('[data-pr-sink]'); if (st) { prTab.sink = +st.dataset.prSink; renderPricing(); }
    const tt = e.target.closest('[data-pr-table]'); if (tt) { prTab.table = tt.dataset.prTable; renderPricing(); }
    const gt = e.target.closest('[data-pr-glass]'); if (gt) { prTab.glass = +gt.dataset.prGlass; renderPricing(); }
    const del = e.target.closest('[data-pr-del]');
    if (del) {
      e.preventDefault();
      const id = del.dataset.prDel, p = (SALEP.custom || []).find((x) => x.id === id);
      if (p && confirm(`حذف "${p.name}" وأسعاره؟`)) {
        SALEP.custom = SALEP.custom.filter((x) => x.id !== id);
        if (SALEP.simple) delete SALEP.simple[id]; if (COSTP.simple) delete COSTP.simple[id];
        prDirty = true; renderPricing();
      }
    }
  });
  $('#prList').addEventListener('input', (e) => {
    const cs = e.target.closest('[data-cut-sizes]');
    if (cs) {
      const list = PRICING.parseSizes(cs.value);
      cs.classList.toggle('invalid', !!cs.value.trim() && !list.length);
      setP(SALEP, ['kitchen', 'cuts', cs.dataset.cutSizes], list.length ? list : null);
      prDirty = true; $('#prSave').classList.add('pulse');
      return;
    }
    const el = e.target.closest('.pr-in'); if (!el) return;
    const path = JSON.parse(el.dataset.path);   // e.g. ["sink","120",1] / ["table","wood",3] / ["simple","marble"]
    const raw = el.value.trim();
    setP(el.dataset.side === 'sale' ? SALEP : COSTP, path, raw === '' ? null : Number(raw));
    prDirty = true;
    const m = prMargin(path);
    // the same price can show in more than one table (marble): keep every copy in step
    document.querySelectorAll('#prList .pr-in').forEach((x) => {
      if (x.dataset.path !== el.dataset.path) return;
      if (x !== el && x.dataset.side === el.dataset.side) x.value = el.value;
      const row = x.closest('tr');
      row.querySelector('.pr-m').textContent = m.txt; row.querySelector('.pr-m').className = 'pr-m ' + m.cls;
      row.querySelector('.pr-pct').textContent = m.pct; row.querySelector('.pr-pct').className = 'pr-pct ' + m.cls;
    });
    $('#prSave').classList.add('pulse');
  });
  // new cutout sizes → refresh the calculator preview on this page
  $('#prList').addEventListener('change', (e) => {
    if (!e.target.closest('[data-cut-sizes]')) return;
    const on = $('#pcProducts .on');
    if (on && on.dataset.pc === 'kitchen') showCalc('kitchen'); else window.DoneCalc.setPrices(SALEP, COSTP);
  });
  /* WhatsApp number for the site's "Contact us" button (public settings, key "whatsapp") */
  const waNorm = (v) => { let d = String(v || '').replace(/\D/g, ''); if (d.startsWith('00')) d = d.slice(2); if (d.startsWith('05')) d = '966' + d.slice(1); else if (/^5\d{8}$/.test(d)) d = '966' + d; return d; };
  const waShow = (d) => (/^9665\d{8}$/.test(d) ? '0' + d.slice(3) : d);
  DoneAPI.getSettings().then((s) => { $('#waNum').value = waShow(waNorm((s && s.whatsapp) || COMPANY.whatsapp)); }).catch(() => {});
  $('#waForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const d = waNorm($('#waNum').value);
    if (!/^\d{10,15}$/.test(d) || (d.startsWith('966') && !/^9665\d{8}$/.test(d))) { $('#waErr').textContent = 'اكتب رقم صحيح متل 05XXXXXXXX'; return; }
    $('#waErr').textContent = '';
    try { await DoneAPI.saveSettings({ whatsapp: d }); COMPANY.whatsapp = d; $('#waNum').value = waShow(d); toast('تم حفظ رقم الواتساب'); }
    catch { toast('ما انحفظ الرقم — سجّل دخولك من جديد وجرّب'); }
  });
  $('#prSave').addEventListener('click', async () => {
    try {
      await DoneAPI.saveSettings({ prices: SALEP });
      await DoneAPI.saveCosts(COSTP);
      prDirty = false; dPrices = null; $('#prSave').classList.remove('pulse'); toast('تم حفظ الأسعار والكلف');
      window.DoneCalc.setPrices(SALEP, COSTP);
    } catch { toast('ما انحفظت الأسعار — سجّل دخولك من جديد وجرّب'); }
  });
  $('#prAdd').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = $('#prName').value.trim(); if (name.length < 2) return $('#prName').focus();
    SALEP.custom = [...(SALEP.custom || []), { id: 'p' + Date.now().toString(36), name, unit: $('#prUnit').value }];
    $('#prName').value = ''; prDirty = true; renderPricing(SALEP.custom[SALEP.custom.length - 1].id);
    toast('انضاف المنتج — حط أسعاره واضغط حفظ');
  });
  window.addEventListener('beforeunload', (e) => { if (prDirty) { e.preventDefault(); e.returnValue = ''; } });

  /* ================= SETTINGS ================= */
  $('#credForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('#credErr');
    const u = $('#cUser').value.trim(), p = $('#cPass').value, p2 = $('#cPass2').value;
    if (u.length < 3) return (err.textContent = 'اسم المستخدم 3 أحرف على الأقل');
    if (p.length < 8) return (err.textContent = 'كلمة المرور 8 أحرف على الأقل');
    if (p !== p2) return (err.textContent = 'كلمتا المرور غير متطابقتين');
    const ok = await DoneAPI.changeCredentials($('#cCur').value, u, p);
    if (!ok) return (err.textContent = 'كلمة المرور الحالية غير صحيحة');
    err.textContent = '';
    ['#cCur', '#cPass', '#cPass2'].forEach((s) => { $(s).value = ''; });
    $('#whoami').textContent = u;
    toast('تم تحديث بيانات الدخول');
  });

  $('#exportCsv').addEventListener('click', () => {
    const head = ['رقم الطلب', 'تاريخ الطلب', 'الحالة', 'العميل', 'الجوال', 'البريد', 'الخدمات', 'العقار', 'المساحة', 'الخامة', 'تصميم', 'المدينة', 'الحي', 'العنوان', 'التاريخ المفضل', 'الفترة', 'الفريق', 'موعد الزيارة', 'وصف العميل', 'التقييم', 'ملاحظة التقييم'];
    const rows = reqs.map((r) => {
      const d = r.data;
      return [r.id, new Date(r.createdAt).toLocaleString(LOC), STATUSES[r.status].ar, d.name, d.phone, d.email,
        d.services.map((id) => (svcById(id) || {}).ar?.t).join(' + '), PROPERTY[d.property], d.area || '', MATERIAL[d.material], d.needDesign ? 'نعم' : 'لا',
        city(d.city), d.district, d.address, d.date, SLOT[d.slot], (teams.find((t) => t.id === r.teamId) || {}).name || '', r.schedule || '', d.notes, r.rating ? r.rating.stars : '', r.rating ? r.rating.comment : ''];
    });
    const csv = '﻿' + [head, ...rows].map((row) => row.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `done-requests-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  $('#seedDemo').addEventListener('click', async () => { await DoneAPI.seedDemo(); toast('تمت إضافة بيانات تجريبية'); await load(); setView('requests'); });
  $('#clearAll').addEventListener('click', async () => {
    if (!confirm('حذف كل الطلبات والفرق نهائياً؟ لا يمكن التراجع.')) return;
    await DoneAPI.clearAll(); toast('تم حذف البيانات'); load();
  });

  /* ================= INIT ================= */
  paintIcons();
  if (DoneAPI.session()) showApp(); else showLogin();
})();
