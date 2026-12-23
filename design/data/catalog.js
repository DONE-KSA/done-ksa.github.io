/* أصناف البداية.
   demo: true  = صنف تجريبي، رقمه وسعره مخترعان للتجربة فقط.
   demo: false = رقم وصورة حقيقيان من الكتالوج أو من الدرايف. السعر null يعني: لم يُدخل بعد.
   المقاسات بالسنتيمتر. البلاط: w عرض و h طول. القطع: w عرض، d عمق، h ارتفاع.
   shape و finish يحددان شكل المجسم في العرض ثلاثي الأبعاد. */
(function (root) {
  const t = (code, name, w, h, price, box, extra) => Object.assign({ code, cat: 'tile', unit: 'm2', name, w, h, price, box, demo: true }, extra);
  const p = (code, cat, name, w, d, h, price, shape, finish) => ({ code, cat, unit: 'pc', name, w, d, h, price, shape, finish, demo: true });
  const r = (code, name, w, h, extra) => Object.assign({ code, cat: 'tile', unit: 'm2', name, w, h, price: null, box: null, demo: false, src: 'drive' }, extra);
  const f = (code, cat, name, finish, color) => ({ code, cat, unit: 'pc', name, w: null, d: null, h: null, price: null, finish, color, demo: false, src: 'drive' });
  const list = [
    { code: 'MT042.0006', cat: 'tile', unit: 'm2', name: 'بورسلان أبيض بعروق رمادية', w: null, h: null, price: null, box: null, demo: false },
    r('MT044.0023', 'TIMELESS IVORY AGE MATT', 60, 120, { matte: true }),
    r('MT044.0024', 'TIMELESS GREIGE AGE MATT', 60, 120, { matte: true }),
    r('MT044.0026', 'SARY BLANCO PULIDO', 60, 120),
    r('MT044.0006', 'MADOX BLANCO MATT', 120, 120, { matte: true }),
    r('MT044.0032', 'TOPWOOD ROBLE MATT', 25, 150, { matte: true }),
    f('CH061.016', 'chair', 'كرسي بيج بأرجل ذهبية', 'gold', '#cdbda6'),
    f('CH061.017', 'chair', 'كرسي رمادي بأرجل ذهبية', 'gold', '#8f9498'),
    f('TBL061.002', 'tbase', 'قاعدة طاولة ستيل', 'chrome'),
    f('TBL062.010', 'tbase', 'قاعدة طاولة ذهبية', 'gold'),
    t('DEMO-101', 'بورسلان بيج رخامي', 60, 120, 95, 1.44),
    t('DEMO-102', 'بورسلان رمادي إسمنتي', 60, 60, 70, 1.44, { matte: true }),
    t('DEMO-103', 'بورسلان خشبي', 20, 100, 85, 1.2, { matte: true }),
    t('DEMO-104', 'بورسلان داكن بعروق ذهبية', 60, 120, 140, 1.44),
    t('DEMO-105', 'تيرازو فاتح', 60, 60, 90, 1.44, { matte: true }),
    t('DEMO-106', 'موزاييك خمري', 30, 30, 160, 0.99),
    t('DEMO-107', 'بورسلان أبيض بعروق ذهبية', 120, 60, 130, 1.44),
    { code: 'DEMO-151', cat: 'skirting', unit: 'm', name: 'نعلة بورسلان بيضاء 8 سم', w: 60, h: 8, price: 18, demo: true },
    p('DEMO-201', 'basin', 'مغسلة مع خزانة خشب 100 سم', 100, 48, 85, 1450, 'cabinet', 'wood'),
    p('DEMO-202', 'basin', 'مغسلة معلقة 60 سم', 60, 45, 85, 620, 'wall', 'white'),
    p('DEMO-203', 'basin', 'مغسلة فوق سطح 120 سم', 120, 50, 85, 1980, 'vessel', 'wood'),
    p('DEMO-251', 'faucet', 'خلاط مغسلة كروم', 5, 15, 18, 210, 'low', 'chrome'),
    p('DEMO-252', 'faucet', 'خلاط مغسلة أسود عالي', 5, 17, 30, 290, 'high', 'black'),
    p('DEMO-301', 'mirror', 'مرآة مستطيلة بإضاءة 80×100', 80, 3, 100, 480, 'rect', 'led'),
    p('DEMO-302', 'mirror', 'مرآة دائرية إطار ذهبي 80', 80, 3, 80, 390, 'round', 'gold'),
    p('DEMO-303', 'mirror', 'مرآة طويلة بقوس 70×180', 70, 3, 180, 690, 'arch', 'gold'),
    p('DEMO-401', 'shower', 'كابينة شاور زجاج 90×90', 90, 90, 200, 1650, 'box', 'chrome'),
    p('DEMO-402', 'shower', 'شاور مفتوح بلوح زجاج 120×90', 120, 90, 200, 1350, 'walkin', 'black'),
    p('DEMO-501', 'mixer', 'عمود شاور مطري كروم', 25, 45, 120, 740, 'column', 'chrome'),
    p('DEMO-502', 'mixer', 'خلاط شاور مخفي أسود', 25, 40, 110, 890, 'hidden', 'black'),
    p('DEMO-601', 'toilet', 'كرسي معلق أبيض', 36, 54, 40, 980, 'hung', 'white'),
    p('DEMO-602', 'toilet', 'كرسي أرضي مع خزان', 38, 66, 80, 760, 'tank', 'white'),
    p('DEMO-701', 'bed', 'سرير مزدوج 180 سم', 186, 212, 115, 3200, 'bed', 'beige'),
    p('DEMO-711', 'side', 'طاولة جانبية خشب', 48, 40, 48, 340, 'drawers', 'wood'),
    p('DEMO-721', 'wardrobe', 'خزانة ملابس بأبواب 200 سم', 200, 60, 240, 4100, 'closed', 'wood'),
    p('DEMO-722', 'wardrobe', 'خزانة ملابس مفتوحة 300 سم', 300, 55, 240, 5600, 'open', 'wood'),
    p('DEMO-731', 'island', 'جزيرة أدراج بسطح بورسلان', 130, 65, 90, 2900, 'drawers', 'wood'),
    p('DEMO-801', 'seat', 'كنبة ثلاثية 220 سم', 220, 92, 80, 2700, 'sofa', 'beige'),
    p('DEMO-802', 'seat', 'كنبة خارجية 240 سم', 240, 90, 74, 2400, 'outdoor', 'wood'),
    p('DEMO-803', 'seat', 'مقعد بنش 100 سم', 100, 42, 45, 520, 'bench', 'wine'),
    p('DEMO-811', 'table', 'طاولة وسط بورسلان 120 سم', 120, 70, 38, 1150, 'block', 'gold'),
    p('DEMO-812', 'table', 'طاولة خارجية دائرية 90 سم', 90, 90, 42, 890, 'round', 'black'),
    p('DEMO-821', 'media', 'وحدة تلفزيون معلقة 240 سم', 240, 40, 45, 1900, 'media', 'wood'),
    p('DEMO-901', 'planter', 'حوض زراعة 90 سم', 90, 38, 50, 450, 'box', 'white')
  ];
  if (typeof module === 'object' && module.exports) module.exports = list; else root.DM_CATALOG = list;
})(typeof self !== 'undefined' ? self : this);
