/* DONE | تمّ — static data (services, icons, translations)
   Kept separate from UI so the same data can feed a future mobile app or API. */

const ICONS = {
  whatsapp: '<path d="M4.2 19.8l1.1-3.9A8.4 8.4 0 1 1 8.4 19z"/><path d="M9 8.6c.2-.5.5-.6.8-.6h.5c.2 0 .4.1.5.4l.7 1.6c.1.3 0 .5-.1.7l-.5.6c.6 1.2 1.6 2.1 2.8 2.7l.6-.6c.2-.2.5-.2.7-.1l1.6.8c.3.1.4.3.4.5v.5c0 .4-.2.7-.6.9-.6.3-1.5.4-2.6 0A8.3 8.3 0 0 1 9.2 11c-.4-1-.4-1.8-.2-2.4z"/>',
  chat: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4A2.5 2.5 0 0 1 4 13.5z"/><path d="M8 8.5h8M8 11.5h5"/>',
  measure: '<path d="M3 17.5V7a2 2 0 0 1 2-2h11.5"/><rect x="3" y="5" width="12" height="12" rx="3"/><circle cx="9" cy="11" r="2.4"/><path d="M15 13h6v4h-6M17.5 13v1.6M19.5 13v1.6"/>',
  porcelain: '<rect x="3" y="3" width="8" height="8" rx="1.2"/><rect x="13" y="3" width="8" height="8" rx="1.2"/><rect x="3" y="13" width="8" height="8" rx="1.2"/><rect x="13" y="13" width="8" height="8" rx="1.2"/><path d="M5.2 8.6 8.8 5.4M15.2 18.6l3.6-3.2"/>',
  sink: '<path d="M3 12h18v.5A6.5 6.5 0 0 1 14.5 19h-5A6.5 6.5 0 0 1 3 12.5z"/><path d="M12 12V6.5A2.5 2.5 0 0 1 14.5 4H17M17 4v2.2"/><path d="M10 19v2h4v-2"/>',
  parquet: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9.3h18M3 14.6h18M10 4v5.3M16 9.3v5.3M7 14.6V20M14.5 14.6V20"/>',
  table: '<path d="M2.5 8.5h19v3h-19z"/><path d="M5.5 11.5V20M18.5 11.5V20M5.5 16h13"/><path d="M8 10l2.5-1.5M14 10.5l2-1.5" opacity=".6"/>',
  kitchen: '<rect x="2" y="9" width="20" height="2.6" rx=".8"/><path d="M3.5 11.6V20h17v-8.4M12 11.6V20M8.5 15H10M14 15h1.5"/><path d="M15 9V5.6a1.6 1.6 0 0 1 3.2 0V6"/>',
  mosaic: '<path d="M3 3h4v4H3zM9 3h4v4H9zM15 3h6v4h-6zM3 9h6v4H3zM11 9h4v4h-4zM17 9h4v4h-4z"/><path d="M2 17.5c1.7 0 1.7 1.5 3.3 1.5s1.7-1.5 3.4-1.5 1.7 1.5 3.3 1.5 1.7-1.5 3.3-1.5 1.7 1.5 3.4 1.5 1.6-1.5 3.3-1.5"/>',
  design: '<path d="M12 2.5l8.5 4.75v9.5L12 21.5 3.5 16.75v-9.5z"/><path d="M12 12l8.5-4.75M12 12 3.5 7.25M12 12v9.5"/>',
  aluminium: '<rect x="4" y="2.5" width="16" height="19" rx="1.5"/><path d="M12 2.5v19M4 12h16M10 9.5v3M14 9.5v3"/>',
  cabinets: '<rect x="3" y="3" width="18" height="6.5" rx="1"/><path d="M12 3v6.5M10 6.5h.01M14 6.5h.01"/><rect x="3" y="13" width="18" height="8" rx="1"/><path d="M3 15.5h18M12 15.5V21M10 18.2h.01M14 18.2h.01"/>',
  marble: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9.5c2.5.8 4-1.8 6.8-1s3 3.6 6 2.6 3.6-1.8 5.2-1.3M7.5 21c.8-2.6 2.6-3.8 4.6-4.3s3-1.8 3.9-4"/>',
  carpet: '<circle cx="7" cy="12" r="4"/><circle cx="7" cy="12" r="1.4"/><path d="M7 8h10.5A3.5 3.5 0 0 1 21 11.5V16H7"/><path d="M11 16v4M15 16v4M19 16v4"/>',
  glass: '<rect x="5" y="2.5" width="14" height="19" rx="1.5"/><path d="M8.5 9 13 4.5M8.5 13.5 15.5 6.5"/><path d="M5 18h14"/>',
  ads: '<path d="M3.5 10v4a1 1 0 0 0 1 1H7l7 4V5L7 9H4.5a1 1 0 0 0-1 1z"/><path d="M7 15l1.2 4.5h2.3L9.6 15.6M17.5 9.5a3.5 3.5 0 0 1 0 5M19.5 7a7 7 0 0 1 0 10"/>',
  grass: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M6.5 21v-4.5M9.5 21v-7M12.5 21v-9M15.5 21v-6M18 21v-8"/><path d="M6 9.5c1.4-1.2 3-1.2 4.4 0M13 7.5c1.4-1.2 3-1.2 4.4 0"/>',
  // UI
  check: '<path d="M4.5 12.5l5 5L19.5 7"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  phone: '<path d="M5 4h3.5l1.8 4.5-2.3 1.4a11 11 0 0 0 6.1 6.1l1.4-2.3L20 15.5V19a1.5 1.5 0 0 1-1.6 1.5A16.5 16.5 0 0 1 3.5 5.6 1.5 1.5 0 0 1 5 4z"/>',
  pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  upload: '<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5"/><path d="M4 15v3.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V15"/>',
  shield: '<path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.3-7.5 9.5-4.3-1.2-7.5-4.9-7.5-9.5V6z"/><path d="M8.8 12.2l2.2 2.2 4.3-4.4"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  team: '<circle cx="9" cy="8" r="3.2"/><path d="M3 19.5c.6-3.3 3-5.2 6-5.2s5.4 1.9 6 5.2"/><circle cx="17" cy="9" r="2.4"/><path d="M16.5 14.3c2.4.2 4 1.8 4.5 4.2"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.2"/><circle cx="4.5" cy="12" r="1.2"/><circle cx="4.5" cy="18" r="1.2"/>',
  home: '<path d="M3.5 11 12 4l8.5 7"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5h4v5"/>',
  grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  star: '<path d="M12 3.2l2.7 5.5 6 .9-4.35 4.25 1.03 6L12 17l-5.38 2.85 1.03-6L3.3 9.6l6-.9z"/>',
  chev: '<path d="M6.5 9.5 12 15l5.5-5.5"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  user: '<circle cx="12" cy="8" r="3.6"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/>',
  logout: '<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 16l-4-4 4-4M6 12h10"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.4 3.5 5.3 3.5 8.5s-1.1 6.1-3.5 8.5c-2.4-2.4-3.5-5.3-3.5-8.5s1.1-6.1 3.5-8.5z"/>',
  ruler: '<path d="M3 16.5 16.5 3 21 7.5 7.5 21z"/><path d="M7 12.5l2 2M10 9.5l1.5 1.5M13 6.5l2 2"/>',
  pen: '<path d="M4 20l4.5-1L19 8.5 15.5 5 5 15.5z"/><path d="M13.5 7l3.5 3.5"/>',
  hammer: '<path d="M12.5 4.5 15 2l6 6-2.5 2.5z"/><path d="M13.7 8.3 4.2 17.8a1.9 1.9 0 0 0 2.7 2.7l9.5-9.5"/>',
  sparkle: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
  trash: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>',
};

const svg = (name, cls = '') =>
  `<svg class="ico ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;

const SERVICES = [
  // merged card: site measurement + (optional) design before build, ticked inside the request
  { id: 'measure', icon: 'measure', tone: 'gold', ownName: 'رفع مقاسات الموقع',
    ar: { a: 'اطلب رفع مقاسات أو تصميم', t: 'رفع المقاسات والتصميم', d: 'رفع مقاسات دقيق بأجهزة ليزر لأي منتج تريد تركيبه، ومع طلب التصميم نصمّم موقعك قبل التنفيذ لتعتمده.' },
    en: { a: 'Book measurement or design', t: 'Measurement & Design', d: 'Precise laser measurements for anything you plan to install, plus an optional design of your space before the build, for your approval.' } },
  { id: 'design', icon: 'design', hidden: true, mergedInto: 'measure',
    ar: { a: 'اطلب تصميماً لموقعك', t: 'التصميم قبل التنفيذ', d: 'نصمّم موقعك قبل التركيب لتعتمده، ثم ننفّذ مطابقاً للتصميم تماماً.' },
    en: { a: 'Get a design for your space', t: 'Design Before Build', d: 'We design your space before installation for your approval, then execute it exactly as designed.' } },
  { id: 'sink', icon: 'sink', hidden: true, mergedInto: 'kitchen',
    ar: { a: 'اطلب تفصيل مغسلة', t: 'تفصيل مغاسل (رخام - بورسلان)', n: 'مع ألواح الفوم أو المارموكس لدعم قوة المغسلة', d: 'تفصيل مغاسل من الرخام أو البورسلان، مع ألواح الفوم أو المارموكس لدعم قوة المغسلة.' },
    en: { a: 'Order a custom sink', t: 'Custom Sinks (Marble - Porcelain)', n: 'With foam or Marmox boards to reinforce the sink', d: 'Custom marble or porcelain sinks, backed with foam or Marmox boards to reinforce the sink.' } },
  // merged card: sinks + kitchen countertops + table tops (its calculator has a switch for the three)
  { id: 'kitchen', icon: 'kitchen', ownName: 'تفصيل أسطح مطابخ + جزيرة',
    ar: { a: 'اطلب مغسلة أو سطح', t: 'تفصيل مغاسل وأسطح مطابخ وأسطح طاولات', n: 'رخام أو بورسلان، مع ألواح الفوم أو المارموكس أو الخشب لدعم القوة', d: 'تفصيل مغاسل وأسطح مطابخ وجزر وأسطح طاولات من الرخام أو البورسلان، مع ألواح دعم لقوة السطح.' },
    en: { a: 'Order a sink or a top', t: 'Sinks, Kitchen Countertops & Table Tops', n: 'Marble or porcelain, reinforced with foam, Marmox or wood boards', d: 'Custom sinks, kitchen countertops, islands and table tops in marble or porcelain, with support boards for strength.' } },
  { id: 'table', icon: 'table', hidden: true, mergedInto: 'kitchen',
    ar: { a: 'اطلب سطح طاولة', t: 'أسطح طاولات (رخام - بورسلان)', n: 'مع ألواح خشب أو المارموكس لدعم قوة السطح', d: 'تفصيل أسطح طاولات من الرخام أو البورسلان، مع ألواح خشب أو المارموكس لدعم قوة السطح.' },
    en: { a: 'Order a table top', t: 'Table Tops (Marble - Porcelain)', n: 'With wood or Marmox boards to reinforce the top', d: 'Marble or porcelain table tops, backed with wood or Marmox boards to reinforce the top.' } },
  { id: 'cabinets', icon: 'cabinets',
    ar: { a: 'اطلب تفصيل مطبخ', t: 'تفصيل مطابخ (ألمنيوم - ألمنيوم مع صاج - خشب)', d: 'تفصيل وتركيب مطابخ من الألمنيوم، أو الألمنيوم مع الصاج، أو الخشب، حسب المقاس والتصميم.' },
    en: { a: 'Order a custom kitchen', t: 'Custom Kitchens (Aluminium - Aluminium & Sheet Metal - Wood)', d: 'Kitchens made and fitted in aluminium, aluminium with sheet metal, or wood, to your size and design.' } },
  { id: 'aluminium', icon: 'aluminium',
    ar: { a: 'اطلب ألمنيوم ونوافذ', t: 'ألمنيوم ونوافذ', d: 'تفصيل وتركيب نوافذ وأبواب وواجهات ألمنيوم مع الزجاج، حسب المقاس.' },
    en: { a: 'Order aluminium & windows', t: 'Aluminium & Windows', d: 'Aluminium windows, doors and facades with glazing, made and fitted to size.' } },
  { id: 'glass', icon: 'glass',
    ar: { a: 'احسب الزجاج والمرايا', t: 'زجاج ومرايا (شاورات - بارتشن - مرايا)', d: 'بارتشن وشاورات زجاج 10 ملم بأبواب مفصلات أو سحاب، ومرايا مستطيلة ودائرية، مع التوصيل والتركيب.' },
    en: { a: 'Price glass & mirrors', t: 'Glass & Mirrors (Showers - Partitions - Mirrors)', d: '10 mm glass partitions and showers with hinged or sliding doors, and rectangular or round mirrors, delivered and fitted.' } },
  { id: 'mosaic', icon: 'mosaic',
    ar: { a: 'احسب الموزاييك', t: 'تفصيل موزاييك (بورسلان - رخام)', d: 'تفصيل موزاييك من البورسلان أو الرخام بأشكال: سلة متداخلة، باركيه، شيفرون، سداسي، مربعات وغيرها — حبة 30×30 سم جاهزة للتركيب.' },
    en: { a: 'Price mosaic', t: 'Custom Mosaic (Porcelain - Marble)', d: 'Mosaic cut from porcelain or marble in basket weave, parquet, chevron, hexagon, squares and more — 30×30 cm sheets ready to fit.' } },
  { id: 'porcelain', icon: 'porcelain',
    priceName: 'تركيب ألواح بورسلان',
    ar: { a: 'اطلب تركيب ألواح بورسلان أو رخام', t: 'تركيب ألواح بورسلان ورخام', d: 'تركيب ألواح البورسلان والرخام للأرضيات والجدران بمستويات دقيقة وفواصل منتظمة وتشطيب نظيف.' },
    en: { a: 'Book porcelain or marble installation', t: 'Porcelain & Marble Slab Installation', d: 'Porcelain and marble slabs for floors and walls, laid level with even joints and a clean finish.' } },
  // merged into the porcelain card on the site (its calculator has a porcelain / marble switch);
  // kept here for its own price per m², the admin lists and older requests
  { id: 'marble', icon: 'marble', hidden: true, mergedInto: 'porcelain',
    ar: { a: 'اطلب تركيب ألواح رخام', t: 'تركيب ألواح رخام', d: 'تركيب ألواح الرخام للأرضيات والجدران بمستويات دقيقة وتشطيب نظيف.' },
    en: { a: 'Book marble slab installation', t: 'Marble Slab Installation', d: 'Marble slabs for floors and walls, laid level with a clean finish.' } },
  { id: 'carpet', icon: 'carpet',
    ar: { a: 'اطلب تركيب باركيه أو موكيت أو أرضيات', t: 'تركيب باركيه وموكيت وأرضيات داخلية', d: 'تركيب باركيه وموكيت وأرضيات داخلية مع تجهيز الأرضية والوزرات.' },
    en: { a: 'Book parquet, carpet or flooring', t: 'Parquet, Carpet & Indoor Flooring', d: 'Parquet, carpet and indoor flooring, including floor preparation and skirting.' } },
  { id: 'grass', icon: 'grass',
    ar: { a: 'اطلب تركيب عشب', t: 'تركيب عشب', d: 'تركيب عشب الملاعب والحدائق والعشب الجداري للأسوار والجلسات الخارجية.' },
    en: { a: 'Book grass installation', t: 'Grass Installation', d: 'Sports field turf, garden grass and green wall grass for fences and outdoor seating areas.' } },
  { id: 'ads', icon: 'ads',
    ar: { a: 'اطلب مواد إعلانية', t: 'مواد إعلانية ودعائية', n: 'بوسترات · ستيكرات · رول أب · بوب أب · لوحات · إيفنت · تصوير', d: 'بوسترات وستيكرات داخلية وخارجية، رول أب وبوب أب، لوحات إعلانية داخلية وخارجية بمساحات كبيرة، تنسيق أعمال الإيفنت، وتصوير احترافي.' },
    en: { a: 'Order advertising materials', t: 'Advertising & Promotional Materials', n: 'Posters · stickers · roll-ups · pop-ups · billboards · events · photography', d: 'Indoor and outdoor posters and stickers, roll-up and pop-up stands, large indoor and outdoor billboards, event setup, and professional photography.' } },
];

// Photo per service: real photos from Unsplash (Unsplash License: free for commercial use, no attribution needed),
// kept inside the site (assets/img/photos) so they load on any network. The Unsplash id of each is noted next to it.
// Best: replace them with photos of your own projects (same file name, about 900×600).
const PHOTOS = {
  measure: 'assets/img/photos/measure.jpg', // photo-1670511146782-8f52c5a7bd08
  design: 'assets/img/photos/design.jpg', // photo-1646617747553-7d7ba714d80d
  kitchen: 'assets/img/photos/kitchen.jpg', // photo-1772567732996-bc693c4a016c
  sink: 'assets/img/photos/sink.jpg', // photo-1756079664354-34944e001f6d
  table: 'assets/img/photos/table.jpg', // photo-1730104231026-46e3cf7c3141
  cabinets: 'assets/img/photos/cabinets.jpg', // photo-1588854337236-6889d631faa8
  aluminium: 'assets/img/photos/aluminium.jpg', // photo-1783125127082-3fb6c1bccd72
  glass: 'assets/img/photos/glass.jpg', // photo-1584622650111-993a426fbf0a
  porcelain: 'assets/img/photos/porcelain.jpg', // photo-1787539386490-4eeca293c066
  marble: 'assets/img/photos/marble.jpg', // photo-1786673211682-3653b8a424e5
  carpet: 'assets/img/photos/carpet.jpg', // photo-1761053130711-2515ef532bb5
  parquet: 'assets/img/photos/parquet.jpg', // photo-1761053133165-0f3acdaf1770
  mosaic: 'assets/img/photos/mosaic.jpg', // photo-1708919268852-7e55fa1a6f42
  grass: 'assets/img/photos/grass.jpg', // photo-1715934750401-64a6159a9913
  ads: 'assets/img/photos/ads.jpg', // photo-1765987968690-2ef26409ee18
};
// New services reuse the closest existing drawing as their offline fallback
const FALLBACK_SVG = { glass: 'aluminium', cabinets: 'kitchen', marble: 'porcelain', carpet: 'parquet', grass: 'mosaic', ads: 'design' };
const photoUrl = (u, w = 640) => (u.startsWith('http') ? `${u}?w=${w}&q=72&auto=format&fit=crop` : u);
SERVICES.forEach((s) => {
  s.fallback = `assets/img/services/${FALLBACK_SVG[s.id] || s.id}.svg`; // drawing, used if the photo can't load
  s.img = s.img || (PHOTOS[s.id] ? photoUrl(PHOTOS[s.id]) : s.fallback);
});

const STATUSES = [
  { ar: 'تم استلام الطلب', en: 'Request received', icon: 'check' },
  { ar: 'موعد رفع المقاسات', en: 'Measurement scheduled', icon: 'ruler' },
  { ar: 'التصميم والاعتماد', en: 'Design & approval', icon: 'pen' },
  { ar: 'قيد التنفيذ', en: 'In progress', icon: 'hammer' },
  { ar: 'تمّ', en: 'Done', icon: 'sparkle' },
];

/* Company WhatsApp number (international format, digits only, e.g. '9665XXXXXXXX').
   While empty, the "Send on WhatsApp" button after a request stays hidden. */
/* advertising & promotional: what the customer wants (picked in the request form) */
const ADS_ITEMS = [["posters","بوسترات داخلية وخارجية","Indoor & outdoor posters"],["stickers","ستيكرات داخلية وخارجية","Indoor & outdoor stickers"],["rollup","رول أب","Roll-up banners"],["popup","بوب أب","Pop-up stands"],["boards","لوحات إعلانية داخلية وخارجية بمساحات كبيرة","Large indoor & outdoor billboards"],["events","تنسيق أعمال الإيفنت","Event setup & styling"],["photo","تصوير احترافي","Professional photography"]];
const COMPANY = { whatsapp: '966509984939' };   // fallback; the admin page sets the live one (settings key "whatsapp")

/* Database (Supabase). Project URL + publishable/anon key from: Project Settings → API.
   The anon key is meant to be public — security comes from the rules in supabase/schema.sql.
   While empty, everything is stored in the browser only. */
const BACKEND = { url: 'https://khiklyyrdgcvplckzfoo.supabase.co', key: 'sb_publishable_iKq5VH0oF-8lrD0eSrpmyA_zo6D8N21' };

const CITIES = {
  ar: ['جدة', 'مكة المكرمة'],
  en: ['Jeddah', 'Makkah'],
};

const I18N = {
  ar: {
    'nav.services': 'الخدمات', 'nav.how': 'كيف نعمل', 'nav.why': 'لماذا تمّ', 'nav.faq': 'الأسئلة', 'nav.orders': 'طلباتي', 'nav.design': 'صمم بنفسك', 'dy.t': 'صمم بنفسك', 'dy.n': 'صمّم مكانك بالأبعاد الثلاثية وشوف السعر فوراً', 'dy.open': 'ابدأ التصميم',
    'cta.request': 'اطلب خدمة', 'cta.contact': 'تواصل معنا', 'wa.hello': 'مرحباً تمّ DONE، عندي استفسار:', 'cta.explore': 'استكشف الخدمات', 'lang': 'EN',
    'hero.badge': 'منصة خدمات التشطيب والتركيب',
    'hero.t1': 'من المقاس…', 'hero.t2': 'إلى', 'hero.t3': 'تمّ.',
    'hero.sub': 'اطلب رفع المقاسات، شاهد تصميم موقعك قبل التنفيذ، ودع فريقنا يفصّل ويركّب المغاسل والأسطح والمطابخ وألواح الرخام والبورسلان — مطابقاً للتصميم تماماً.',
    'hero.p1': 'تنفيذ مطابق للتصميم', 'hero.p2': 'مواعيد ملتزمة', 'hero.p3': 'تتبّع طلبك خطوة بخطوة',
    'card.order': 'طلب', 'card.status': 'قيد التنفيذ', 'card.service': 'سطح مطبخ رخام + مغسلة',
    'services.kicker': 'خدماتنا', 'services.title': 'كل ما يحتاجه موقعك، في طلب واحد',
    'services.sub': 'اختر خدمة أو أكثر، ونتولّى الباقي من القياس حتى التسليم.',
    'service.order': 'اطلب الآن', 'service.featured': 'الأكثر طلباً',
    'design.kicker': 'شاهد قبل أن تبني', 'design.title': 'تصميم تعتمده… وتنفيذ يطابقه تماماً',
    'design.sub': 'قبل أي تركيب، نحوّل مقاسات موقعك إلى تصميم واضح يُظهر الخامات والألوان والتوزيع. لا نبدأ التنفيذ إلا بعد موافقتك، ونلتزم بالتصميم حتى آخر قطعة.',
    'design.b1': 'مخطط دقيق مبني على مقاسات موقعك الفعلية', 'design.b2': 'تعديلات حتى تصل للتصميم الذي يرضيك', 'design.b3': 'التنفيذ مطابق للتصميم المعتمد 100٪',
    'design.cta': 'اطلب خدمة التصميم', 'design.approved': 'معتمد', 'design.label': 'تصميم المطبخ — نسخة 2',
    'how.kicker': 'كيف نعمل', 'how.title': 'خمس خطوات… ثم تمّ',
    'how.s1': 'اطلب الخدمة', 'how.s1d': 'اختر الخدمات وحدّد موقعك وموعدك المناسب.',
    'how.s2': 'رفع المقاسات', 'how.s2d': 'يزورك فنيّنا ويرفع مقاسات الموقع بدقة.',
    'how.s3': 'التصميم والاعتماد', 'how.s3d': 'نعرض عليك التصميم والعرض، وتعتمده.',
    'how.s4': 'التفصيل والتنفيذ', 'how.s4d': 'نفصّل ونركّب مطابقاً للتصميم تماماً.',
    'how.s5': 'تمّ', 'how.s5d': 'نسلّمك الموقع نظيفاً وجاهزاً.',
    'why.kicker': 'لماذا تمّ', 'why.title': 'جودة تراها في التفاصيل',
    'why.f1': 'مطابقة للتصميم', 'why.f1d': 'ما تعتمده في التصميم هو ما تستلمه في الواقع.',
    'why.f2': 'فنيون متخصصون', 'why.f2d': 'لكل خامة فريقها: رخام، بورسلان، مطابخ، أرضيات، عشب جداري.',
    'why.f3': 'التزام بالمواعيد', 'why.f3d': 'جدول واضح لكل مرحلة من القياس حتى التسليم.',
    'why.f4': 'متابعة لحظية', 'why.f4d': 'تابع حالة طلبك من صفحة «طلباتي» في أي وقت.',
    'req.kicker': 'طلب خدمة', 'req.title': 'ابدأ طلبك في دقيقتين',
    'req.sub': 'املأ التفاصيل، وسيتواصل معك فريقنا لتأكيد موعد رفع المقاسات.',
    'step.1': 'الخدمات', 'step.2': 'الموقع والموعد', 'step.3': 'طريقة التواصل',
    'f.services': 'ما الخدمات التي تحتاجها؟', 'f.servicesHint': 'يمكنك اختيار أكثر من خدمة',
    'f.property': 'نوع العقار', 'p.villa': 'فيلا', 'p.apartment': 'شقة', 'p.commercial': 'تجاري', 'p.other': 'أخرى',
    'f.area': 'المساحة التقريبية (م²)', 'f.areaPh': 'مثال: 120', 'f.areaUnknown': 'لا أعرف — تحتاج رفع مقاسات',
    'f.material': 'الخامة المفضلة', 'm.marble': 'رخام طبيعي', 'm.porcelain': 'بورسلان', 'm.wood': 'خشب', 'm.aluminium': 'ألمنيوم', 'm.undecided': 'لم أقرر بعد',
    'f.design': 'أرغب برؤية تصميم واعتماده قبل التنفيذ', 'f.designHint': 'موصى به — يضمن أن النتيجة مطابقة لتوقعاتك',
    'f.notes': 'وصف المشروع', 'f.notesPh': 'أخبرنا بما تريد تنفيذه، الألوان، الملاحظات…',
    'f.photos': 'صور الموقع (اختياري)', 'f.photosHint': 'اسحب الصور هنا أو اضغط للاختيار',
    'f.city': 'المدينة', 'f.cityPh': 'اختر المدينة', 'f.district': 'الحي', 'f.districtPh': 'اسم الحي',
    'f.address': 'العنوان أو رابط الموقع على الخريطة', 'f.addressPh': 'الشارع، رقم المبنى، أو رابط خرائط Google',
    'f.date': 'التاريخ المفضل لرفع المقاسات', 'f.slot': 'الفترة',
    's.morning': 'صباحاً 8–12', 's.afternoon': 'ظهراً 12–4', 's.evening': 'مساءً 4–9',
    'f.name': 'الاسم الكامل', 'f.namePh': 'اسمك', 'f.phone': 'رقم الجوال', 'f.phonePh': '5XXXXXXXX',
    'f.email': 'البريد الإلكتروني (اختياري)', 'f.contact': 'طريقة التواصل المفضلة', 'c.call': 'اتصال', 'c.whatsapp': 'واتساب',
    'f.agree': 'أوافق على أن يتواصل معي فريق تمّ بخصوص هذا الطلب',
    'btn.next': 'التالي', 'btn.back': 'السابق', 'btn.submit': 'إرسال الطلب', 'btn.edit': 'تعديل', 'btn.change': 'تغيير', 'f.cabType': 'نوع المطبخ', 'cab.aluminium': 'ألمنيوم', 'cab.aluSheet': 'ألمنيوم وصاج', 'cab.wood': 'خشب', 'err.cabType': 'اختر نوع المطبخ.', 'f.adsItems': 'شو بدك من المواد الإعلانية؟ (اختر واحد أو أكتر)', 'err.adsItems': 'اختر شي واحد على الأقل من المواد الإعلانية.','f.addDesign': 'أضف طلب تصميم قبل التنفيذ', 'f.addDesignSub': 'نصمّم موقعك بعد رفع المقاسات لتعتمده قبل التركيب.','f.savedLoc': 'نفس موقعك وطريقة تواصلك السابقة',
    'rev.services': 'الخدمات', 'rev.project': 'المشروع', 'rev.location': 'الموقع والموعد', 'rev.contact': 'التواصل',
    'rev.designYes': 'مع تصميم قبل التنفيذ', 'rev.photos': 'صور',
    'err.services': 'اختر خدمة واحدة على الأقل', 'err.property': 'اختر نوع العقار', 'err.city': 'اختر المدينة',
    'err.date': 'اختر التاريخ', 'err.name': 'أدخل اسمك', 'err.phone': 'أدخل رقم جوال صحيح يبدأ بـ 5 (9 أرقام)', 'err.agree': 'يجب الموافقة للمتابعة',
    'ok.title': 'تمّ استلام طلبك!', 'ok.sub': 'رقم طلبك', 'ok.text': 'سيتواصل معك فريقنا قريباً لتأكيد موعد رفع المقاسات. تابع حالة طلبك في أي وقت من «طلباتي».',
    'ok.wa': 'أرسل تفاصيل طلبك على واتساب', 'ok.waHint': 'اضغط الزر لإرسال الطلب لنا على واتساب، وسنرد عليك هناك مباشرة.',
    'gate.title': 'ابدأ طلبك', 'gate.sub': 'أولاً، سجّل اسمك ورقم جوالك ليرتبط الطلب بك وتتابعه من «طلباتي».', 'gate.btn': 'متابعة لاختيار الخدمة',
    'gate.titleOrders': 'طلباتي', 'gate.subOrders': 'أدخل اسمك ورقم جوالك لعرض طلباتك.', 'gate.btnOrders': 'عرض طلباتي',
    'gate.note': 'نستخدم رقمك فقط للتواصل معك بخصوص طلباتك.', 'gate.errName': 'أدخل اسمك الكامل',
    'gate.login': 'دخول', 'gate.welcome': 'أهلاً بعودتك', 'gate.welcomeNoName': 'هذا الرقم مسجّل لدينا', 'gate.notMe': 'ليس أنا',
    'orders.new': 'طلب خدمة جديدة', 'orders.continue': 'متابعة إلى ما اخترته', 'orders.active': 'لديك طلبات قيد التنفيذ، تابعها من هنا أو اطلب خدمة جديدة.',
    'kc.title': 'حاسبة أسطح المطابخ', 'kc.sub': 'ارسم سطحك بالمقاسات وشوف الطول المطلوب بالمتر الطولي، ثم اطلب بنفس المقاسات.', 'kc.total': 'الطول الإجمالي', 'kc.lm': 'متر طولي', 'kc.parts': 'عدد الأضلاع / القطع', 'kc.note': 'السعر يتحدد بعد اختيار الخامة ورفع المقاسات في الموقع.', 'kc.order': 'اطلب بهذه المقاسات', 'kc.open': 'افتح الحاسبة',
    'quick.title': 'ماذا تريد أن تطلب اليوم؟', 'quick.sub': 'اختر الخدمة وأكمل طلبك في دقيقتين.',
    'f.lockedHint': 'الطلب مسجّل باسمك ورقم جوالك.',
    'login.title': 'تابع طلباتك', 'login.sub': 'أدخل رقم جوالك ورقم أي طلب من طلباتك لعرض جميع طلباتك.',
    'login.reqNo': 'رقم الطلب', 'login.btn': 'عرض طلباتي', 'login.err': 'رقم الجوال أو رقم الطلب غير صحيح',
    'login.errId': 'أدخل رقم الطلب', 'login.hint': 'تجد رقم الطلب في رسالة التأكيد بعد إرسال طلبك.', 'login.logout': 'خروج',
    'ok.track': 'تتبّع طلبي', 'ok.new': 'طلب جديد',
    'orders.title': 'طلباتي', 'orders.empty': 'لا توجد طلبات بعد', 'orders.emptySub': 'عندما ترسل طلباً سيظهر هنا مع حالته.',
    'orders.date': 'تاريخ الطلب', 'orders.visit': 'موعد الزيارة', 'orders.delete': 'حذف',
    'faq.kicker': 'الأسئلة الشائعة', 'faq.title': 'لديك سؤال؟',
    'faq.q1': 'هل يمكن طلب رفع المقاسات فقط دون تركيب؟', 'faq.a1': 'نعم. خدمة رفع المقاسات مستقلة، وتحصل على مخطط دقيق يمكنك استخدامه لأي منتج أو مورّد.',
    'faq.q2': 'كيف تضمنون أن التنفيذ مطابق للتصميم؟', 'faq.a2': 'التصميم مبني على مقاساتك الفعلية، ولا يبدأ التنفيذ إلا بعد اعتمادك. يُراجع مشرفنا كل مرحلة مقابل التصميم المعتمد.',
    'faq.q3': 'هل أوفّر الخامات بنفسي؟', 'faq.a3': 'كلا الخيارين متاح: يمكنك توفير الخامات، أو نساعدك في اختيارها وتوريدها حسب التصميم.',
    'faq.q4': 'متى أحصل على عرض السعر؟', 'faq.a4': 'بعد رفع المقاسات نرسل لك عرض سعر مفصّلاً حسب الخامات والمساحات والتصميم المعتمد.',
    'footer.tag': 'من المقاس إلى التمام. خدمات قياس وتصميم وتركيب تُنجز كما اتفقنا.',
    'footer.services': 'الخدمات', 'footer.company': 'تمّ', 'footer.app': 'قريباً تطبيق تمّ', 'footer.appSub': 'على iOS و Android',
    'footer.rights': 'جميع الحقوق محفوظة',
    'tab.home': 'الرئيسية', 'tab.services': 'الخدمات', 'tab.request': 'اطلب', 'tab.orders': 'طلباتي',
    'promo.sub': 'نصمّم موقعك قبل التركيب لتعتمده — وننفّذ مطابقاً للتصميم تماماً.',
    'rate.title': 'كيف كانت تجربتك مع تمّ؟', 'rate.sub': 'تم الانتهاء من طلبك', 'rate.notePh': 'ملاحظاتك (اختياري)',
    'rate.send': 'إرسال التقييم', 'rate.later': 'لاحقاً', 'rate.thanks': 'شكراً لتقييمك!', 'rate.thanksSub': 'رأيك يساعدنا نكون أفضل في كل مشروع.',
    'rate.close': 'إغلاق', 'rate.btn': 'قيّم الخدمة', 'rate.your': 'تقييمك',
    'rate.l1': 'سيئ', 'rate.l2': 'مقبول', 'rate.l3': 'جيد', 'rate.l4': 'جيد جداً', 'rate.l5': 'ممتاز',
  },
  en: {
    'nav.services': 'Services', 'nav.how': 'How it works', 'nav.why': 'Why DONE', 'nav.faq': 'FAQ', 'nav.orders': 'My requests', 'nav.design': 'Design it yourself', 'dy.t': 'Design it yourself', 'dy.n': 'Design your space in 3D and see the price right away', 'dy.open': 'Start designing',
    'cta.request': 'Request a service', 'cta.contact': 'Contact us', 'wa.hello': 'Hello DONE, I have a question:', 'cta.explore': 'Explore services', 'lang': 'ع',
    'hero.badge': 'Finishing & installation services platform',
    'hero.t1': 'From measure…', 'hero.t2': 'to', 'hero.t3': 'DONE.',
    'hero.sub': 'Book a site measurement, see your space designed before work begins, and let our team make and install sinks, countertops, kitchens and marble or porcelain slabs — exactly as designed.',
    'hero.p1': 'Built exactly as designed', 'hero.p2': 'On-time scheduling', 'hero.p3': 'Track every step',
    'card.order': 'Request', 'card.status': 'In progress', 'card.service': 'Marble countertop + sink',
    'services.kicker': 'Our services', 'services.title': 'Everything your space needs, in one request',
    'services.sub': 'Pick one service or several — we handle the rest, from measuring to handover.',
    'service.order': 'Request now', 'service.featured': 'Most requested',
    'design.kicker': 'See it before it’s built', 'design.title': 'A design you approve. A build that matches it.',
    'design.sub': 'Before any installation, we turn your site measurements into a clear design showing materials, colours and layout. Work starts only after you approve — and we stick to it down to the last piece.',
    'design.b1': 'Accurate plan based on your real site measurements', 'design.b2': 'Revisions until the design feels right', 'design.b3': 'Execution matches the approved design 100%',
    'design.cta': 'Request design service', 'design.approved': 'Approved', 'design.label': 'Kitchen design — v2',
    'how.kicker': 'How it works', 'how.title': 'Five steps… then DONE',
    'how.s1': 'Request', 'how.s1d': 'Choose services, set your location and a convenient time.',
    'how.s2': 'Measure', 'how.s2d': 'Our technician visits and measures your site precisely.',
    'how.s3': 'Design & approve', 'how.s3d': 'We present the design and quote for your approval.',
    'how.s4': 'Fabricate & install', 'how.s4d': 'We cut and install exactly to the approved design.',
    'how.s5': 'DONE', 'how.s5d': 'Your space is handed over clean and ready.',
    'why.kicker': 'Why DONE', 'why.title': 'Quality you can see in the details',
    'why.f1': 'Design-true results', 'why.f1d': 'What you approve on screen is what you get on site.',
    'why.f2': 'Specialist crews', 'why.f2d': 'A dedicated team per material: marble, porcelain, kitchens, flooring, green walls.',
    'why.f3': 'Reliable timing', 'why.f3d': 'A clear schedule for every stage, from measuring to handover.',
    'why.f4': 'Live tracking', 'why.f4d': 'Follow your request status anytime from “My requests”.',
    'req.kicker': 'Request a service', 'req.title': 'Start your request in two minutes',
    'req.sub': 'Fill in the details and our team will contact you to confirm the measurement visit.',
    'step.1': 'Services', 'step.2': 'Location & time', 'step.3': 'Contact method',
    'f.services': 'Which services do you need?', 'f.servicesHint': 'You can select more than one',
    'f.property': 'Property type', 'p.villa': 'Villa', 'p.apartment': 'Apartment', 'p.commercial': 'Commercial', 'p.other': 'Other',
    'f.area': 'Approximate area (m²)', 'f.areaPh': 'e.g. 120', 'f.areaUnknown': 'Not sure — needs measuring',
    'f.material': 'Preferred material', 'm.marble': 'Natural marble', 'm.porcelain': 'Porcelain', 'm.wood': 'Wood', 'm.aluminium': 'Aluminium', 'm.undecided': 'Not decided yet',
    'f.design': 'I’d like to see and approve a design before installation', 'f.designHint': 'Recommended — ensures the result matches your expectations',
    'f.notes': 'Project description', 'f.notesPh': 'Tell us what you’d like done, colours, notes…',
    'f.photos': 'Site photos (optional)', 'f.photosHint': 'Drag photos here or click to choose',
    'f.city': 'City', 'f.cityPh': 'Choose a city', 'f.district': 'District', 'f.districtPh': 'District name',
    'f.address': 'Address or map link', 'f.addressPh': 'Street, building no., or a Google Maps link',
    'f.date': 'Preferred measurement date', 'f.slot': 'Time window',
    's.morning': 'Morning 8–12', 's.afternoon': 'Afternoon 12–4', 's.evening': 'Evening 4–9',
    'f.name': 'Full name', 'f.namePh': 'Your name', 'f.phone': 'Mobile number', 'f.phonePh': '5XXXXXXXX',
    'f.email': 'Email (optional)', 'f.contact': 'Preferred contact', 'c.call': 'Call', 'c.whatsapp': 'WhatsApp',
    'f.agree': 'I agree to be contacted by the DONE team about this request',
    'btn.next': 'Next', 'btn.back': 'Back', 'btn.submit': 'Submit request', 'btn.edit': 'Edit', 'btn.change': 'Change', 'f.cabType': 'Kitchen type', 'cab.aluminium': 'Aluminium', 'cab.aluSheet': 'Aluminium & sheet metal', 'cab.wood': 'Wood', 'err.cabType': 'Choose the kitchen type.', 'f.adsItems': 'What do you need? (pick one or more)', 'err.adsItems': 'Pick at least one advertising item.','f.addDesign': 'Add design before build', 'f.addDesignSub': 'We design your space after measuring, for your approval before installation.','f.savedLoc': 'Your saved location & contact method',
    'rev.services': 'Services', 'rev.project': 'Project', 'rev.location': 'Location & time', 'rev.contact': 'Contact',
    'rev.designYes': 'with design before build', 'rev.photos': 'photos',
    'err.services': 'Select at least one service', 'err.property': 'Choose a property type', 'err.city': 'Choose a city',
    'err.date': 'Choose a date', 'err.name': 'Enter your name', 'err.phone': 'Enter a valid mobile starting with 5 (9 digits)', 'err.agree': 'Please agree to continue',
    'ok.title': 'Request received!', 'ok.sub': 'Your request number', 'ok.text': 'Our team will contact you shortly to confirm the measurement visit. Follow your request anytime from “My requests”.',
    'ok.wa': 'Send your request on WhatsApp', 'ok.waHint': 'Tap the button to send us your request on WhatsApp — we’ll reply to you there.',
    'gate.title': 'Start your request', 'gate.sub': 'First, enter your name and mobile so the request is linked to you and you can follow it in “My requests”.', 'gate.btn': 'Continue to choose a service',
    'gate.titleOrders': 'My requests', 'gate.subOrders': 'Enter your name and mobile number to see your requests.', 'gate.btnOrders': 'Show my requests',
    'gate.note': 'We only use your number to contact you about your requests.', 'gate.errName': 'Enter your full name',
    'gate.login': 'Sign in', 'gate.welcome': 'Welcome back', 'gate.welcomeNoName': 'This number is already registered', 'gate.notMe': 'Not me',
    'orders.new': 'Request a new service', 'orders.continue': 'Continue to what you chose', 'orders.active': 'You have requests in progress. Follow them here or request a new service.',
    'kc.title': 'Kitchen Countertop Calculator', 'kc.sub': 'Draw your countertop to size and see the total length in linear metres, then order with the same measurements.', 'kc.total': 'Total length', 'kc.lm': 'linear m', 'kc.parts': 'Sides / pieces', 'kc.note': 'The price is set once the material is chosen and the site is measured.', 'kc.order': 'Order with these measurements', 'kc.open': 'Open the calculator',
    'quick.title': 'What would you like to request today?', 'quick.sub': 'Pick a service and finish your request in two minutes.',
    'f.lockedHint': 'This request is registered to your name and mobile.',
    'login.title': 'Track your requests', 'login.sub': 'Enter your mobile number and any one of your request numbers to see all your requests.',
    'login.reqNo': 'Request number', 'login.btn': 'Show my requests', 'login.err': 'Mobile number or request number is incorrect',
    'login.errId': 'Enter your request number', 'login.hint': 'Your request number is shown in the confirmation after you submit.', 'login.logout': 'Sign out',
    'ok.track': 'Track my request', 'ok.new': 'New request',
    'orders.title': 'My requests', 'orders.empty': 'No requests yet', 'orders.emptySub': 'Once you submit a request it will appear here with its status.',
    'orders.date': 'Requested on', 'orders.visit': 'Visit', 'orders.delete': 'Delete',
    'faq.kicker': 'FAQ', 'faq.title': 'Got a question?',
    'faq.q1': 'Can I book measurement only, without installation?', 'faq.a1': 'Yes. Measurement is a standalone service and you receive an accurate plan you can use with any product or supplier.',
    'faq.q2': 'How do you make sure the build matches the design?', 'faq.a2': 'The design is based on your real measurements, and work starts only after your approval. Our supervisor checks every stage against the approved design.',
    'faq.q3': 'Do I supply the materials myself?', 'faq.a3': 'Either way works: supply your own, or we help you choose and source them to match the design.',
    'faq.q4': 'When do I get a quote?', 'faq.a4': 'After measuring, we send a detailed quote based on materials, areas and the approved design.',
    'footer.tag': 'From measure to DONE. Measuring, design and installation, delivered as agreed.',
    'footer.services': 'Services', 'footer.company': 'DONE', 'footer.app': 'DONE app — coming soon', 'footer.appSub': 'on iOS & Android',
    'footer.rights': 'All rights reserved',
    'tab.home': 'Home', 'tab.services': 'Services', 'tab.request': 'Request', 'tab.orders': 'Requests',
    'promo.sub': 'We design your space before installation for your approval — then build it exactly as designed.',
    'rate.title': 'How was your experience with DONE?', 'rate.sub': 'Your request is complete', 'rate.notePh': 'Your comments (optional)',
    'rate.send': 'Submit rating', 'rate.later': 'Later', 'rate.thanks': 'Thanks for your rating!', 'rate.thanksSub': 'Your feedback helps us do better on every project.',
    'rate.close': 'Close', 'rate.btn': 'Rate the service', 'rate.your': 'Your rating',
    'rate.l1': 'Poor', 'rate.l2': 'Fair', 'rate.l3': 'Good', 'rate.l4': 'Very good', 'rate.l5': 'Excellent',
  },
};
