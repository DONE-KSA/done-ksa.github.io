/* واجهة «صمم بنفسك»: نفس خلفية موقع تمّ الرئيسي، صور من شغلنا تتبدل ببطء خلف الصفحة كلها.
   لإضافة صورة: ضعها في assets/img/hero بنسختين (-l للشاشات العريضة، -s للجوال) وأضف اسمها في IDS. */
window.DMHero = (function () {
  const IDS = ['vanity', 'kitchen', 'marble', 'table', 'glass', 'cabinets', 'parquet', 'aluminium', 'grass'];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let box = null, dots = null, slides = [], at = -1, timer = 0;

  function bg() {
    if (box) return;
    box = document.createElement('div'); box.className = 'bg-slides'; box.setAttribute('aria-hidden', 'true');
    document.body.prepend(box);
    const size = matchMedia('(max-width: 760px)').matches ? 's' : 'l';
    const src = id => `../assets/img/hero/${id}-${size}.jpg`;
    slides = IDS.map(id => { const d = document.createElement('div'); d.className = 'bg-slide'; d.dataset.src = src(id); box.appendChild(d); return d; });
    dots = document.createElement('div'); dots.className = 'bg-dots'; dots.setAttribute('aria-hidden', 'true');
    dots.innerHTML = IDS.map(() => '<i></i>').join(''); document.body.appendChild(dots);
    slides[0].classList.add('first');
    show(0).then(() => setTimeout(() => slides[0].classList.remove('first'), 50));
  }
  const load = k => new Promise(res => {
    const s = slides[k]; if (s.dataset.ok) return res();
    const im = new Image(); im.onload = () => { s.style.backgroundImage = `url("${s.dataset.src}")`; s.dataset.ok = 1; res(); }; im.onerror = res; im.src = s.dataset.src;
  });
  async function show(k) {
    await load(k); if (!slides[k].dataset.ok) return;
    slides.forEach((s, j) => { if (j !== k) s.classList.remove('on'); });
    slides[k].classList.remove('on'); void slides[k].offsetWidth; slides[k].classList.add('on');
    [...dots.children].forEach((d, j) => d.classList.toggle('on', j === k));
    at = k; load((k + 1) % IDS.length);
  }
  function run() { clearInterval(timer); if (!calm.matches) timer = setInterval(() => { if (!document.hidden && document.body.dataset.page === 'home') show((at + 1) % IDS.length); }, 7000); }

  function html() {
    return `<section class="hero" aria-label="صمم بنفسك">
      <div class="herotxt"><div class="lockup"><img src="../assets/img/logo.svg" alt="تمّ DONE" width="760" height="200"><span>صمم بنفسك</span></div><h1>صمّم مكانك بنفسك<br>والتنفيذ علينا بـ <span class="tm">تمّ</span></h1><p>اختر نوع المكان وأدخل مقاساته، ثم اختر اللون والشكل اللي يليق فيك، وشوف السعر فوراً.<br>والتنفيذ؟ لا تشيل همّ… قلنالك <b class="tm">تمّ</b></p><button class="btn gold" data-hero="start">ابدأ التصميم</button></div></section>`;
  }
  function mount(home) {
    bg(); run();
    home.querySelector('.hero').addEventListener('click', e => {
      if (!e.target.closest('[data-hero=start]')) return;
      const h = document.getElementById('places'); h.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' }); h.focus({ preventScroll: true });
    });
  }
  function stop() { }
  return { html, mount, stop };
})();
