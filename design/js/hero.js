/* واجهة الصفحة الرئيسية: صور تتبدل بتلاشٍ ناعم وحركة بطيئة.
   لإضافة صورة: ضعها في assets وأضف سطراً هنا. at = موضع القص، o = مركز التكبير، dx/dy = اتجاه الحركة. */
window.DMHero = (function () {
  const SLIDES = [
    { src: 'vanity-l.jpg', name: 'مغسلة', css: '--at:50% 50%;--o:50% 45%;--dx:1.5%' },
    { src: 'kitchen-l.jpg', name: 'مطبخ', css: '--at:50% 50%;--o:55% 45%;--dx:-1.5%' },
    { src: 'marble-l.jpg', name: 'رخام', css: '--at:50% 40%;--o:50% 30%;--dx:1%;--dy:1%' },
    { src: 'table-l.jpg', name: 'طاولة', css: '--at:50% 50%;--o:45% 55%;--dx:-1%;--dy:-1%' }
  ];
  const HOLD = 7000, FADE = 2000;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const PAUSE = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2h3v12H4zM9 2h3v12H9z"/></svg>', PLAY = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2l10 6-10 6z"/></svg>';
  let root = null, at = 0, paused = false, timer = 0, rest = 0;

  function html() {
    return `<section class="hero" aria-label="صمم بنفسك"><div class="slides" aria-hidden="true">${SLIDES.map((s, i) => `<div class="${s.cls || ''}${i === at ? ' on' : ''}"><img ${i === at ? '' : 'data-'}src="../assets/img/hero/${s.src}" alt="" style="${s.css}"></div>`).join('')}</div>
      <div class="herotxt"><div class="lockup"><img src="../assets/img/logo-light.svg" alt="تمّ DONE" width="760" height="200"><span>صمم بنفسك</span></div><h1>صمّم مكانك بنفسك<br>والتنفيذ علينا بـ <span class="tm">تمّ</span></h1><p>اختر نوع المكان وأدخل مقاساته، ثم اختر اللون والشكل اللي يليق فيك، وشوف السعر فوراً.<br>والتنفيذ؟ لا تشيل همّ… قلنالك <b class="tm">تمّ</b></p><button class="btn gold" data-hero="start">ابدأ التصميم</button></div>
      <div class="heronav">${SLIDES.map((s, i) => `<button data-hero="${i}" aria-label="صورة ${i + 1}: ${s.name}"><i></i></button>`).join('')}<button data-hero="pause"></button></div></section>`;
  }
  const slides = () => Array.from(root.querySelectorAll('.slides>div'));
  function load(i) { const m = slides()[i].firstElementChild; if (m.dataset.src) { m.src = m.dataset.src; m.removeAttribute('data-src'); } return m.decode().catch(() => { }); }
  function playing() { return !paused && !calm.matches && !document.hidden; }

  function paint() {
    const go = playing();
    slides().forEach((d, i) => { d.classList.toggle('on', i === at); d.classList.toggle('move', go && i === at); });
    root.querySelectorAll('.heronav button').forEach((b, i) => { if (i === at) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    const b = root.querySelector('[data-hero=pause]'); b.hidden = calm.matches; b.innerHTML = paused ? PLAY : PAUSE; b.setAttribute('aria-label', paused ? 'تشغيل حركة الصور' : 'إيقاف حركة الصور');
  }
  /* لا تتبدل الصورة إلا بعد اكتمال تحميلها، والسابقة تكمل حركتها حتى تختفي */
  async function to(i) {
    clearTimeout(timer); const el = root; await load(i); if (root !== el) return;
    const old = slides()[at]; at = i; paint();
    if (playing() && old !== slides()[at]) { old.classList.add('move'); clearTimeout(rest); rest = setTimeout(() => { if (root === el && !old.classList.contains('on')) old.classList.remove('move'); }, FADE); }
    queue();
  }
  function queue() { clearTimeout(timer); if (root && playing()) { const n = (at + 1) % SLIDES.length; load(n); timer = setTimeout(() => to(n), HOLD); } }
  function refresh() { if (root) { paint(); queue(); } }

  function mount(home) {
    root = home.querySelector('.hero');
    root.addEventListener('click', e => {
      const b = e.target.closest('[data-hero]'); if (!b) return; const v = b.dataset.hero;
      if (v === 'start') { const h = document.getElementById('places'); h.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' }); h.focus({ preventScroll: true }); }
      else if (v === 'pause') { paused = !paused; refresh(); } else to(+v);
    });
    refresh();
  }
  function stop() { clearTimeout(timer); clearTimeout(rest); root = null; }
  document.addEventListener('visibilitychange', refresh); calm.addEventListener('change', refresh);
  return { html, mount, stop };
})();
