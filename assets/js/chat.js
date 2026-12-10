/* DONE | تمّ — chat between the customer and the admin, one thread per request.
   A message: { at, from: 'c' (customer) | 'a' (admin), text, file?: { name, url } } — the admin sends the quotation PDF as a file.
   - DoneChat.thread(chat, me)   → HTML of the messages (used by the site and the admin page)
   - DoneChat.open(id)           → the customer's chat window for one request (site only)
   - DoneChat.unread(id, chat, me) / DoneChat.seen(id, chat, me) → new messages from the other side (kept on this device) */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const EN = () => document.documentElement.lang === 'en';
  const T = (ar, en) => (EN() ? en : ar);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const SEEN = 'done.chatSeen.v1';
  const readSeen = () => { try { return JSON.parse(localStorage.getItem(SEEN)) || {}; } catch { return {}; } };
  const other = (me) => (me === 'a' ? 'c' : 'a');
  const fromOther = (chat, me) => (chat || []).filter((m) => m.from === other(me)).length;
  const time = (at) => new Date(at).toLocaleString(EN() ? 'en-GB' : 'ar-SA-u-ca-gregory', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
  const safeUrl = (u) => (/^(https:\/\/|data:application\/pdf)/.test(String(u || '')) ? u : '#');

  function thread(chat, me, id = '') {
    if (!chat || !chat.length) return `<p class="chat__empty">${T('لسا ما في رسائل.', 'No messages yet.')}</p>`;
    return chat.map((m) => `
      <div class="chat__msg ${m.from === me ? 'me' : 'them'}">
        <small>${m.from === 'a' ? T('تمّ DONE', 'DONE') : T('العميل', 'Customer')} · ${esc(time(m.at))}</small>
        ${m.text ? `<p>${esc(m.text).replace(/\n/g, '<br>')}</p>` : ''}
        ${m.file ? `<a class="chat__file" ${m.file.quote ? `href="#" data-quote="${esc(m.file.quote)}" data-req="${esc(id)}"` : `href="${esc(safeUrl(m.file.url))}" target="_blank" rel="noopener"`} download="${esc(m.file.name || 'quote.pdf')}">
          <span class="chat__pdf">PDF</span><span><b>${T('عرض السعر', 'Quotation')}</b><small>${esc(m.file.name || '')}</small></span></a>` : ''}
      </div>`).join('');
  }
  const unread = (id, chat, me = 'c') => Math.max(0, fromOther(chat, me) - ((readSeen()[me + ':' + id]) || 0));
  function seen(id, chat, me = 'c') {
    const s = readSeen(); s[me + ':' + id] = fromOther(chat, me);
    try { localStorage.setItem(SEEN, JSON.stringify(s)); } catch {}
  }

  /* ---------- the customer's chat window (site) ---------- */
  let openId = null, timer = null, last = '';
  function modal() {
    let m = $('#chatModal');
    if (m) return m;
    m = document.createElement('div');
    m.className = 'gate chat-modal'; m.id = 'chatModal'; m.hidden = true;
    m.innerHTML = `
      <div class="gate__card chat-card" role="dialog" aria-modal="true" aria-labelledby="chatTitle">
        <button type="button" class="icon-btn gate__close" data-close-chat aria-label="Close">×</button>
        <h2 id="chatTitle"></h2>
        <p class="chat__sub" id="chatSub"></p>
        <div class="chat__list" id="chatList" aria-live="polite"></div>
        <form class="chat__form" id="chatForm">
          <textarea class="input" id="chatText" rows="2" maxlength="2000"></textarea>
          <button class="btn btn--primary" type="submit" id="chatSend"></button>
        </form>
        <p class="chat__err" id="chatErr"></p>
      </div>`;
    document.body.appendChild(m);
    return m;
  }
  async function load() {
    const sess = DoneAPI.customerSession();
    if (!sess || !openId) return;
    let chat = [];
    try { chat = ((await DoneAPI.customerChats(sess.phone)).find((r) => r.id === openId) || {}).chat || []; }
    catch (e) { console.warn(e); $('#chatErr').textContent = T('المحادثة مش متاحة هلق، جرّب بعد شوي.', 'Chat is not available right now, try again later.'); return; }
    $('#chatErr').textContent = '';
    const key = JSON.stringify(chat);
    if (key !== last) {
      last = key;
      const list = $('#chatList');
      list.innerHTML = thread(chat, 'c', openId);
      list.scrollTop = list.scrollHeight;
    }
    seen(openId, chat, 'c');
    document.dispatchEvent(new CustomEvent('done:chat-seen'));
  }
  function open(id) {
    const m = modal();
    openId = id; last = '';
    $('#chatTitle').textContent = T('المحادثة', 'Chat') + ' · #' + id;
    $('#chatSub').textContent = T('هون بيوصلك عرض السعر (PDF) وفيك تسأل أي شي عن طلبك.', 'Your quotation (PDF) arrives here, and you can ask anything about your request.');
    $('#chatText').placeholder = T('اكتب رسالتك…', 'Write your message…');
    $('#chatSend').textContent = T('إرسال', 'Send');
    $('#chatList').innerHTML = `<p class="chat__empty">${T('جاري التحميل…', 'Loading…')}</p>`;
    m.hidden = false;
    document.body.classList.add('no-scroll');
    load();
    clearInterval(timer);
    timer = setInterval(() => { if (!m.hidden && document.visibilityState === 'visible') load(); }, 10000);
  }
  function close() {
    const m = $('#chatModal'); if (!m) return;
    m.hidden = true; openId = null; clearInterval(timer);
    if (!document.querySelector('.gate:not([hidden]):not(#chatModal), .drawer:not([hidden])')) document.body.classList.remove('no-scroll');
  }

  // a quotation PDF kept in the database: fetch it, then open it (a tab opened right away so phones don't block it)
  async function openQuote(a) {
    const w = window.open('', '_blank');
    const small = a.querySelector('small'), was = small ? small.textContent : '';
    if (small) small.textContent = T('جاري فتح الملف…', 'Opening the file…');
    try {
      const sess = DoneAPI.customerSession && DoneAPI.customerSession();
      const f = await DoneAPI.getQuote(a.dataset.req, a.dataset.quote, sess ? sess.phone : '');
      if (!f || !String(f.data).startsWith('data:application/pdf;base64,')) throw new Error('no file');
      const bin = atob(f.data.split(',')[1]), u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      const url = URL.createObjectURL(new Blob([u8], { type: 'application/pdf' }));
      if (w) w.location.href = url;
      else { const d = document.createElement('a'); d.href = url; d.download = f.name || 'quote.pdf'; document.body.appendChild(d); d.click(); d.remove(); }
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (err) {
      console.warn(err); if (w) w.close();
      alert(T('ما قدرنا نفتح الملف، جرّب مرة تانية.', 'Could not open the file, try again.'));
    } finally { if (small) small.textContent = was; }
  }

  document.addEventListener('click', (e) => {
    const qa = e.target.closest('[data-quote]');
    if (qa) { e.preventDefault(); openQuote(qa); return; }
    const o = e.target.closest('[data-open-chat]');
    if (o) { e.preventDefault(); open(o.dataset.openChat); return; }
    if (e.target.closest('[data-close-chat]')) close();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && openId) close(); });
  document.addEventListener('submit', async (e) => {
    if (e.target.id !== 'chatForm') return;
    e.preventDefault();
    const txt = $('#chatText').value.trim(), sess = DoneAPI.customerSession();
    if (!txt || !sess || !openId) return;
    const b = $('#chatSend'); b.disabled = true;
    try { await DoneAPI.customerSend(openId, sess.phone, txt); $('#chatText').value = ''; await load(); }
    catch (err) { console.warn(err); $('#chatErr').textContent = T('ما انبعتت الرسالة، جرّب مرة تانية.', 'The message was not sent, try again.'); }
    finally { b.disabled = false; }
  });

  window.DoneChat = { thread, open, close, unread, seen };
})();
