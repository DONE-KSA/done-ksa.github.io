/* صمم بنفسك ↔ موقع تمّ:
   - أسعار البيع من صفحة المدير (settings.prices.design = { رقم الصنف: السعر }) تحل محل الأسعار التجريبية
   - المدير يفتح تصميم طلب: design/#req=DN-123456 */
window.DoneLink = (function () {
  const has = () => typeof DoneAPI !== 'undefined';
  /* only a signed-in admin (same browser as the admin page) can add, edit or delete items */
  const admin = (() => { try { return !!JSON.parse(localStorage.getItem('done.auth')); } catch (e) { return false; } })();
  if (admin) document.documentElement.classList.add('is-admin');
  const within = (p, ms, def) => Promise.race([p, new Promise(r => setTimeout(() => r(def), ms))]);

  async function prices() {
    if (!has()) return;
    try {
      const s = await within(DoneAPI.getSettings(), 5000, {});
      const p = (s && s.prices && s.prices.design) || {};
      (window.DM_CATALOG || []).forEach(i => {
        const raw = p[i.code];
        if (raw == null || raw === '') return;
        const v = Number(raw);
        if (isFinite(v) && v >= 0) { i.price = v; i.demo = false; }
      });
    } catch (e) { console.warn(e); }
  }

  const reqId = () => { const m = location.hash.match(/req=([\w-]+)/); return m ? m[1] : null; };

  /* the admin opens a customer's design from the request page */
  async function fromHash() {
    const id = reqId();
    if (!id || !has()) return null;
    try {
      const r = await DoneAPI.getRequest(id);
      const dz = r && r.data && r.data.design;
      if (!dz || !dz.doc) return { error: 'هذا الطلب ما فيه تصميم' };
      return { id, name: r.data.name || '', doc: dz.doc, items: dz.items || [] };
    } catch (e) { console.warn(e); return { error: 'ما قدرنا نفتح الطلب. سجّل دخولك بصفحة المدير وجرّب.' }; }
  }

  return { prices, fromHash, reqId, admin };
})();
