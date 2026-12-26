import type { AlsoOption, OptionOf } from '../../supabase/functions/_shared/forms';
import type { BookingKind } from '../../supabase/functions/_shared/booking';
import type { IconName } from './icons';

// Site content, copied from prototype/index.html. Pages render it at build time; the browser
// scripts import the same data, so there is one copy of every stage, category and question.

/** A WhatsApp chat with Full Circle, opened with a message ready to send. */
export const whatsappLink = (text: string) => `https://wa.me/201011435406?text=${encodeURIComponent(text)}`;

/**
 * WhatsApp opens in Arabic, with where the visitor came from and what about (Mazen, 5 Dec 2026), so the reply can
 * start from there: "أهلاً Full Circle، وصلتلكم من الموقع وعايز أعرف عن خدمة التك باك." Every link goes through waLink.
 */
export const WA_HELLO = 'أهلاً Full Circle، وصلتلكم من الموقع';
export const waLink = (about?: string) => whatsappLink(about ? `${WA_HELLO} وعايز أعرف عن ${about}.` : `${WA_HELLO}.`);
/** What a page's WhatsApp links ask about; a page left out sends the plain hello. */
export const WA_ABOUT: Partial<Record<PageKey, string>> = {
  how: 'طريقة الشغل',
  make: 'التصنيع',
  start: 'طلب عينة',
  book: 'حجز مكالمة',
  track: 'متابعة طلبي',
  services: 'الخدمات',
  egypt: 'التصنيع',
  jeans: 'تصنيع الجينز',
  privatelabel: 'البرايفت ليبل',
  hoodies: 'تصنيع الهوديز',
};
/** A page's own WhatsApp link. */
export const waPage = (p: PageKey) => waLink(WA_ABOUT[p]);
export const WHATSAPP_URL = waLink();
export const WHATSAPP = '+20 101 143 5406';
/** Track's sign-in, for someone whose code does not come: a WhatsApp message with the email or number they typed. */
export const TRACK_HELP = (id: string) => whatsappLink(`أهلاً Full Circle، مش عارف أدخل على صفحة متابعة الطلب${id.trim() ? ` (${id.trim()})` : ''}.`);
export const PHONE = '+20 2 2698 7277';
export const PHONE_URL = 'tel:+20226987277';
export const EMAIL = 'fullcircleworks.co@gmail.com';
export const INSTAGRAM = '@fullcircle_eg';
export const INSTAGRAM_URL = 'https://www.instagram.com/fullcircle_eg/';

export type PageKey = 'home' | 'how' | 'services' | 'make' | 'about' | 'start' | 'track' | 'contact' | 'book' | 'design' | 'fabrics' | 'privacy' | 'notfound' | LandingKey;

/** The search pages (Mazen, 9 Nov 2026): one per search a brand makes, built from LANDINGS below. */
export type LandingKey = 'egypt' | 'jeans' | 'privatelabel' | 'hoodies';

/** Real URLs for the prototype's hash pages (#how → /how-it-works). */
export const ROUTES = {
  home: '/',
  how: '/how-it-works',
  services: '/services',
  make: '/what-we-make',
  about: '/about',
  start: '/request-a-sample',
  track: '/track',
  contact: '/contact',
  book: '/book-a-call',
  design: '/design-your-sample',
  fabrics: '/fabrics',
} as const;

/** What Full Circle is, in one plain line under the headline (Mazen, 9 Nov 2026): Home, What we make, About. */
export const PLAIN_LINE = 'Clothing development and manufacturing in Cairo, from design to delivery.';

/** Who Full Circle is, said once for the structured data (structured-data.ts), llms.txt and ai.txt. */
export const SITE = {
  name: 'Full Circle',
  description: 'Clothing development and manufacturing in Cairo, for brands that are starting or scaling.',
  /** Who Full Circle is in a few sentences, for agents and search (llms.txt, ai.txt, the Organization). */
  summary: 'Full Circle is a clothing development and manufacturing partner in Cairo, Egypt, for brands that are starting or scaling. One team takes a brand full circle in three parts: design (brand identity, product design, tech packs), build (fabric, patterns, sampling, bulk production and QC) and launch (delivery, product photos, ad creatives, online stores on Shopify). Each service can be requested on its own or as part of a full production run. What the brand approves in sampling is what ships, and every order can be followed on a tracking page.',
  address: { street: 'Gisr El Suez', city: 'Cairo', country: 'EG' },
  hours: 'Sunday – Thursday, 9:00 – 17:00',
  /** The same hours for machines (schema.org openingHoursSpecification), Cairo time. */
  open: { days: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'], opens: '09:00', closes: '17:00' },
};

/**
 * Booking a call (Mazen, 8 Nov 2026): in person at the floor, a phone call or an online meeting, 30 minutes
 * in working hours. Since 9 Nov the page books on the spot, in the site's own calendar (the book-call function:
 * working hours less the calls already booked), and emails the invite; each kind's button opens WhatsApp with the
 * request ready if the calendar cannot be reached.
 */
export const BOOKING = [
  { kind: 'visit', n: 'At the floor', icon: 'pin', line: 'Come to Gisr El Suez, Cairo. See the cutting room, the fabrics and real samples.', go: 'Book a visit', ask: 'زيارة للمصنع' },
  { kind: 'phone', n: 'Phone call', icon: 'phone', line: 'We call you at the time you pick.', go: 'Book a call', ask: 'مكالمة تليفون' },
  { kind: 'online', n: 'Online meeting', icon: 'video', line: 'A video call, wherever you are. We send the link on WhatsApp before the call.', go: 'Book a meeting', ask: 'ميتينج أونلاين' },
] as const satisfies readonly { kind: BookingKind; n: string; icon: IconName; line: string; go: string; /** the kind, in the WhatsApp message (Arabic) */ ask: string }[];
export const BOOKING_LENGTH = '30 minutes';

/** A kind's WhatsApp booking, with the request ready, for when the calendar cannot be reached. */
export const bookingHref = (b: { ask: string }) => whatsappLink(`${WA_HELLO} وعايز أحجز ${b.ask} (نص ساعة). البراند: `);

/** The WhatsApp message after a request is sent or a call booked: what it was, and its code or time. */
export const waSent = (what: string, brand: string) => whatsappLink(`أهلاً Full Circle، ${what}${brand ? ` (${brand})` : ''}.`);

/** Paths kept out of search and AI crawlers: robots.txt disallows them and ai.txt excludes them. */
export const PRIVATE_PATHS = ['/admin'];

/**
 * Each page's search title and description, and, for the main pages, a summary written for AI
 * agents (the `ai-summary` tag; elsewhere the description stands in).
 */
export const PAGES: Record<PageKey, { title: string; description: string; summary?: string; /** kept out of search (the portal's sign-in) */ noindex?: boolean }> = {
  design: {
    title: 'Design your sample / Full Circle',
    description: 'Build your piece from the fabric up: fit, fabric, colour, trims, details and your label. Get its spec sheet and send it as your sample request.',
  },
  fabrics: {
    title: 'Fabrics / Imported fabrics and denim / Full Circle',
    description: 'The fabrics we make with, close up: imported fabrics you will not find in the local market, and our denim. See them at the floor.',
  },
  home: {
    title: 'Full Circle / Clothing manufacturer in Cairo, Egypt',
    description: 'Branding, design, denim and bulk production in Cairo, then product photos and ads, for clothing brands starting or scaling. From 60 pieces per colour.',
    summary: 'Home page of Full Circle, a clothing development and manufacturing partner in Cairo, Egypt: what it makes and from how many pieces, its work in three parts (design, build, launch), the tool to design a sample online, and how bulk is checked against the approved sample.',
  },
  how: {
    title: 'How it works / Design, build, launch / Full Circle',
    description: 'One partner for the whole circle: design, build, launch. Follow a demo order from brand identity to product photos, with the sample gate in the middle.',
    summary: 'How Full Circle works, in three parts: design (brand identity, product design, tech pack), build (fabric and trims, patterns, sample, production, QC) and launch (delivery, product photos, ad creatives), with what the client receives and approves at each step, shown as a demo order.',
  },
  services: {
    title: 'Services / Brand, design, production, launch / Full Circle',
    description: 'Brand identity, tech packs, patterns, samples and bulk production in Cairo, then product photos, ads and a Shopify store. One service, or the whole circle.',
    summary: 'The services Full Circle offers clothing brands, in three parts: design (brand identity, product design, tech pack), build (fabric and trims, pattern making, sampling, bulk production and QC) and launch (delivery, product photos, ad creatives, an online store on Shopify). Each can be requested on its own or as part of a full production run.',
  },
  make: {
    title: 'Denim, tees, hoodies and more, made in Cairo / Full Circle',
    description: 'Denim, tees, hoodies, jackets, shirts and knitwear, made in Cairo with imported fabrics and trims. From 60 pieces per colour; samples in 7 to 25 days.',
    summary: 'The six clothing categories Full Circle makes in Cairo (denim, tees and tops, hoodies and sweats, shirts and tailoring, jackets, knitwear), with minimum orders and sampling times.',
  },
  about: {
    title: 'About / Clothing development partner in Cairo / Full Circle',
    description: 'A development and manufacturing partner for clothing brands, based in Cairo. One team holds the whole chain, from the first sketch to the launch.',
  },
  start: {
    title: 'Request a clothing sample in Cairo / Full Circle',
    description: 'Four quick picks and your contact. Full Circle replies with a first call, a price range and the next decision. From 60 pieces, no commitment.',
  },
  track: {
    title: 'Track your order / Full Circle',
    description: 'Sign in with the email or WhatsApp number on your order to see every order, its stage, the next decision, photos and the full approval log.',
    noindex: true,
  },
  contact: {
    title: 'Contact Full Circle / WhatsApp, phone, email / Cairo',
    description: 'WhatsApp is the fastest way to reach Full Circle in Cairo. Phone, email and Instagram are here too. To start production, request a sample.',
  },
  book: {
    title: 'Book a call / In person, phone or online / Full Circle',
    description: 'Book 30 minutes with Full Circle: at our floor in Cairo, a phone call or an online meeting. The first call is free, with no commitment.',
  },
  privacy: {
    title: 'Privacy notice / Full Circle',
    description: 'What Full Circle collects when you request a sample, send a message or follow an order, why, where it is kept, and what you can ask for.',
  },
  notfound: { title: 'Not found / Full Circle', description: 'This page does not exist.' },
  egypt: {
    title: 'Clothing manufacturer in Egypt, Cairo factory / Full Circle',
    description: 'A clothing manufacturer in Cairo for brands starting or scaling: denim, hoodies, tees, jackets and more. From 60 pieces per colour, samples in 7 to 25 days.',
    summary: 'Full Circle as a clothing manufacturer in Egypt: what it makes in its Cairo factory and from how many pieces, sampling times, denim and imported fabrics, how an order runs, and who it makes for.',
  },
  jeans: {
    title: 'Jeans manufacturer in Egypt / Denim in Cairo / Full Circle',
    description: 'Jeans and denim jackets made in Cairo, from pattern to wash, in imported denims you will not find in the local market. From 150 pieces per colour.',
    summary: 'Full Circle as a jeans and denim manufacturer in Cairo, Egypt: imported denims and trims, the minimum order (150 per colour), sampling time, and how a jeans order runs from pattern to QC.',
  },
  privatelabel: {
    title: 'Private label clothing manufacturer in Cairo / Full Circle',
    description: 'Your clothing, made in Cairo under your own label: design, tech pack, patterns, samples and bulk, with your labels, tags and packaging. From 60 pieces.',
    summary: 'Private label clothing by Full Circle in Cairo, Egypt: the brand designs or brings a reference, Full Circle develops and makes it under the brand\'s own label, tags and packaging, and the brand owns its patterns.',
  },
  hoodies: {
    title: 'Hoodie manufacturer in Egypt / Made in Cairo / Full Circle',
    description: 'Heavyweight hoodies, sweatpants and shorts made in Cairo for your brand, with imported trims. From 60 pieces, samples from 7 days.',
    summary: 'Full Circle as a hoodie manufacturer in Cairo, Egypt: heavyweight hoodies, sweatpants and shorts, the minimum order (60), sampling time, and how bulk is checked against the approved sample.',
  },
};

export type Stage = {
  n: string; s: string; line: string; get: string; ok: string; tone: string;
  /** The part of the work the stage is in (ARCS) and its step there, as the site shows it (5 Dec 2026). */
  part: number; step: string;
  /** Typical time for the stage, where it is known (How it works shows it only then). */
  time?: string;
  /** How it works words some of these its own way, as the prototype did. */
  demo?: { get?: string; ok?: string };
};

export const STAGES: Stage[] = [
  { n: 'Research', part: 0, step: 'Product design', s: 'Research', line: 'We study the brand, the customer and the market the product is going into.', get: 'Brief, category, target price', ok: 'The brief', tone: '#6b5644' },
  { n: 'Design support', part: 0, step: 'Tech pack', s: 'Design', line: 'Sketches become technical drawings with measurements, trims and construction notes.', get: 'Tech pack', ok: 'Tech pack sign-off', tone: '#8a7f6c' },
  { n: 'Sourcing', part: 1, step: 'Fabric + trims', s: 'Source', line: 'Fabric and trims are sourced against the brief, with swatches sent to you.', get: 'Swatches and trim cards', ok: 'Fabric selection', tone: '#3d3d38', demo: { get: 'Swatches + trim cards' } },
  { n: 'Development', part: 1, step: 'Patterns', s: 'Develop', line: 'Patterns are cut and graded, and construction questions are answered.', get: 'Base-size pattern, fit notes', ok: 'Pattern sign-off', tone: '#7a6450', demo: { get: 'Base-size pattern + fit notes' } },
  { n: 'Sampling', part: 1, step: 'Sample', s: 'Sample', line: 'Samples are made, fitted and revised until you sign one off. The signed sample becomes the reference for bulk.', get: 'A physical sample', ok: 'Sample approval', tone: '#3b4f7a', time: '7–25 days, denim longest', demo: { get: 'A physical sample, fitted' } },
  { n: 'Production', part: 1, step: 'Production', s: 'Produce', line: 'Bulk runs against the approved sample, checked along the line.', get: 'Progress at each checkpoint', ok: 'Quantity and delivery date', tone: '#55554d', demo: { ok: 'Quantity + delivery date' } },
  { n: 'QC', part: 1, step: 'QC', s: 'QC', line: 'Measurements, seams, colour, labels and packing count are inspected before anything is packed.', get: 'Inspection record', ok: 'QC result', tone: '#5b4a3c' },
  { n: 'Delivery', part: 2, step: 'Delivery', s: 'Deliver', line: 'Finished goods are packed, documented and shipped to you.', get: 'Goods and documents', ok: 'Receipt, next run', tone: '#7a5a44' },
];

/**
 * How it works on Home: the work in three parts, one per arc of the mark (Mazen, 27 Oct 2026). The
 * eight stages above stay what an order moves through: Design holds 01–02, Build 03–07, Launch 08,
 * plus the branding and the launch content that Mazen does himself.
 */
export type Arc = { n: string; sub: string; line: string; steps: string[]; photo: string; /** the step the client approves */ gate?: number };

export const ARCS: Arc[] = [
  { n: 'Design', sub: 'Brand + product', line: 'Your brand and your product, drawn before anything is cut.', steps: ['Brand identity', 'Product design', 'Tech pack'], photo: 'stage-01' },
  { n: 'Build', sub: 'Our Cairo factory', line: 'Made in our Cairo factory. You approve the sample, and bulk matches it.', steps: ['Fabric + trims', 'Patterns', 'Sample: you approve', 'Production', 'QC'], photo: 'stage-05', gate: 2 },
  { n: 'Launch', sub: 'Ready to sell', line: 'It reaches you packed, shot and ready to sell.', steps: ['Delivery', 'Product photos', 'Ad creatives'], photo: 'stage-08' },
];

/**
 * One process model (5 Dec 2026): an order still moves through the eight stages above, stored as 1–8, and the site
 * shows each on the three parts: Design holds 01–02, Build 03–07, Launch 08 ("Build / Sample").
 */
export const stageAt = (n: number) => STAGES[Math.min(Math.max(n, 1), 8) - 1];
export const stageLabel = (n: number) => `${ARCS[stageAt(n).part].n} / ${stageAt(n).step}`;
/** How many of the eight stages each part holds. */
export const STAGE_SPLIT = ARCS.map((_, p) => STAGES.filter((s) => s.part === p).length);
/** How much of each arc is drawn for an order at stage n: the parts behind it, and half of the stage it is at. */
export const stageShares = (n: number) => {
  const g = stageAt(n), k = STAGES.slice(0, STAGES.indexOf(g)).filter((s) => s.part === g.part).length;
  return ARCS.map((_, p) => (p < g.part ? 1 : p > g.part ? 0 : (k + 0.5) / STAGE_SPLIT[p]));
};

/**
 * The services (Mazen, 5 Dec 2026): the whole circle of a clothing brand, on the three parts. Each can be requested
 * on its own or as part of a full production run. The words are the site's own (How it works, the path cards, the
 * FAQ). `cta` is its button, which opens the request form with `?want=<key>`: the form picks the brand stage, what
 * the brand has and the "Also want" option the service gives (WANT_PICKS). `img` is its photo slot (photos.ts); one
 * Mazen has not sent yet is named by `asset`, the ID in his asset request. `wa` is what its WhatsApp message asks about.
 */
export type Service = {
  key: string; part: number; n: string; get: string; who: string; cta: string;
  path?: OptionOf<'path'>; have?: OptionOf<'have'>; also?: AlsoOption;
  img: string; asset?: string; wa: string;
};

export const SERVICES: Service[] = [
  { key: 'brand', part: 0, n: 'Brand identity', get: 'Name, logo, labels, tags and packaging, built with you.', who: 'An idea, with no name or logo yet.', cta: 'Start a brand', path: 'Starting', also: 'Branding', img: 'svc-brand', asset: 'SVC-BRAND-01', wa: 'خدمة البراندينج' },
  { key: 'design', part: 0, n: 'Product design', get: 'Sketches first, so you see the product before anything is cut.', who: 'An idea, a reference garment or a mood board.', cta: 'Design a product', have: 'An idea', img: 'stage-02', wa: 'خدمة تصميم المنتج' },
  { key: 'techpack', part: 0, n: 'Tech pack', get: 'Measurements, trims and construction notes. The tech pack is what the factory builds from.', who: 'A sketch or a reference garment.', cta: 'Request a tech pack', also: 'Tech pack', img: 'svc-techpack', asset: 'SVC-TECHPACK-01', wa: 'خدمة التك باك' },
  { key: 'fabric', part: 1, n: 'Fabric + trims', get: 'Swatches and trim cards, including imported fabrics you will not find in the local market.', who: 'Every product, before its sample.', cta: 'Source your fabric', img: 'stage-03', wa: 'توفير الخامات والإكسسوارات' },
  { key: 'patterns', part: 1, n: 'Pattern making', get: 'Every piece drawn, cut in paper and graded before fabric is touched.', who: 'A tech pack, or a garment you already sell.', cta: 'Request patterns', also: 'Patterns', img: 'stage-04', wa: 'خدمة الباترون' },
  { key: 'sample', part: 1, n: 'Sampling', get: 'A physical sample, fitted, in 7–25 days. The one you sign is the reference for bulk.', who: 'Every product, before bulk.', cta: 'Request a sample', img: 'stage-05', wa: 'عمل عينة' },
  { key: 'production', part: 1, n: 'Bulk production + QC', get: 'Bulk made against your signed sample, then checked: chest, length, sleeve, stitch, colour.', who: 'A brand selling already. Bulk must match.', cta: 'Move production to us', path: 'Scaling', img: 'stage-06', wa: 'التصنيع' },
  { key: 'delivery', part: 2, n: 'Delivery', get: 'Counted, packed and documented, then shipped to you.', who: 'Brands in Egypt, the Gulf and the Middle East, Turkey or China.', cta: 'Start an order', img: 'stage-08', wa: 'التغليف والشحن' },
  { key: 'photos', part: 2, n: 'Product photos', get: 'Your product shot, ready to post.', who: 'A drop that is ready to launch.', cta: 'Request photos', also: 'Product photos', img: 'svc-photos', asset: 'SVC-PHOTOS-01', wa: 'تصوير المنتجات' },
  { key: 'ads', part: 2, n: 'Ad creatives', get: 'The ads made from your product shots, ready to post.', who: 'A brand ready to advertise.', cta: 'Request ad creatives', also: 'Ad creatives', img: 'svc-ads', asset: 'SVC-ADS-01', wa: 'تصميم الإعلانات' },
  { key: 'store', part: 2, n: 'Online store', get: 'Your online store, built on Shopify.', who: 'A brand ready to sell online.', cta: 'Request a store', also: 'Online store (Shopify)', img: 'svc-store', asset: 'SVC-STORE-01', wa: 'عمل متجر أونلاين على Shopify' },
];

/** A service's button: the request form, opened with what the service picks. */
export const serviceHref = (s: Service) => `${ROUTES.start}?want=${s.key}`;
/** What `?want=<key>` picks on the request form, by the service's key. */
export const WANT_PICKS = Object.fromEntries(SERVICES.map((s) => [s.key, { path: s.path, have: s.have, also: s.also }]));

export type Category = {
  id: string; n: string; sub: string; line: string; items: string;
  /** HTML: one line per garment, separated by <br> */
  moq: string;
  samp: string; tone: string;
  /** The product name this category maps to in the sample request. */
  product: string;
};

export const MAKE: Category[] = [
  { id: 'denim', n: 'Denim', sub: 'From 150 pcs / colour', line: 'Our speciality. Jeans and denim jackets, from pattern to wash, in denims we import that you will not find in the local market.', items: 'Jeans in every fit, denim jackets', moq: 'Jeans: 150 / colour<br>Denim jackets: 150', samp: 'Up to 25 days (denim takes longest)', tone: 'radial-gradient(70% 60% at 50% 40%,#3b4f7a,#1d2638 72%)', product: 'Denim' },
  { id: 'tees', n: 'Tees + tops', sub: 'From 60 pcs / colour', line: 'Everyday jersey with a clean neckline and a hand that survives the wash.', items: 'T-shirts, polos, tank tops, tops', moq: 'T-shirts: 60 / colour<br>Tops: 60–100', samp: 'From 7 days', tone: 'radial-gradient(70% 60% at 40% 35%,#9c917f,#3a352e 72%)', product: 'Tees' },
  { id: 'hoodies', n: 'Hoodies + sweats', sub: 'From 60 pcs', line: 'Heavyweight fleece cut to hold its shape, plus the pieces that go with it.', items: 'Hoodies, zip hoodies, sweatshirts, sweatpants, shorts', moq: 'Hoodies: 60<br>Sweatpants: 60<br>Shorts: 60', samp: 'From 7 days', tone: 'radial-gradient(70% 60% at 50% 40%,#55554d,#1e1e1b 72%)', product: 'Hoodies' },
  { id: 'shirts', n: 'Shirts + tailoring', sub: 'From 80 pcs', line: 'Wovens with proper collars, plackets and cuffs, and trousers cut to a pattern.', items: 'Shirts, tailored pants, cargo pants', moq: 'Shirts: 80–100<br>Tailored pants: 100', samp: 'From 7 days', tone: 'radial-gradient(70% 60% at 40% 40%,#7b7c66,#2c2c24 72%)', product: 'Shirts' },
  { id: 'outerwear', n: 'Jackets', sub: 'From 100 pcs', line: 'Light layers built for repeat wear, lined or unlined.', items: 'Work, coach, bomber and varsity jackets, windbreakers, puffers, overshirts, and leather where you need it', moq: 'Jackets: 100<br>Leather: 100', samp: '7–25 days', tone: 'radial-gradient(70% 60% at 45% 35%,#7a5a44,#2b2119 72%)', product: 'Jackets' },
  { id: 'knit', n: 'Knitwear', sub: 'By order', line: 'Knitted pieces are quoted per order: yarn, gauge and quantity decide the minimum.', items: 'Knitted tops and sweaters', moq: 'By order', samp: 'Quoted per order', tone: 'radial-gradient(70% 60% at 50% 40%,#6b6656,#24221d 72%)', product: 'Knitwear' },
];

export const FAQ: [string, string][] = [
  ['Do I need a tech pack to start?', 'No. Bring a sketch, a reference garment or a mood board. We turn it into a tech pack.'],
  // the services (5 Dec 2026)
  ['Do you only make the clothes?', 'No. We also do brand identity, product design and tech packs before production, and product photos, ad creatives and online stores on Shopify after it.'],
  ['Can I take just one service?', 'Yes. Each service can be requested on its own, or as part of a full production run.'],
  ['What is the minimum order?', 'From 60 pieces per colour for most products, and 150 per colour for denim. Knitwear is quoted per order.'],
  ['Who owns my designs and patterns?', 'You do. Your patterns and tech packs are never reused for anyone else.'],
  ['How long does a sample take?', 'Between 7 and 25 days. Cotton is the fastest, denim takes the longest.'],
  ['Do you work with brands outside Egypt?', 'Yes. Egypt is our main market, and we also work with brands in the Gulf and the Middle East, Turkey and China. You follow every stage on the tracking page.'],
  ['Can I visit the floor?', 'Yes. Book a visit to the floor in Gisr El Suez, Sunday to Thursday.'],
];

/** The questions on the Services page: the two about the services, then the two every brand asks first. */
export const SERVICE_FAQ = ['Do you only make the clothes?', 'Can I take just one service?', 'Do I need a tech pack to start?', 'Who owns my designs and patterns?']
  .map((q) => FAQ.find(([x]) => x === q)!);

/**
 * About's "The floor" (Mazen, 5 Dec 2026): the real floor, so visitors see the place. Real photos only, his to
 * shoot (`asset` is the ID in his asset request): the wide one first, then the three tall ones. The section shows
 * once they are all in, or once a figure below is filled.
 */
export const ABOUT_FLOOR = [
  { img: 'about-line', asset: 'ABOUT-FLOOR-01', cap: 'Production', spec: '3:2 photo / real, from Mazen' },
  { img: 'about-cutting', asset: 'ABOUT-FLOOR-02', cap: 'Cutting', spec: '4:5 photo / real, from Mazen' },
  { img: 'about-sampling', asset: 'ABOUT-FLOOR-03', cap: 'Sampling', spec: '4:5 photo / real, from Mazen' },
  { img: 'about-qc', asset: 'ABOUT-FLOOR-04', cap: 'QC', spec: '4:5 photo / real, from Mazen' },
];
export const FLOOR_LINE = 'Our floor in Cairo.';

/**
 * About's figures, for Mazen to fill with true, current numbers. One left empty (null) is not shown, and the block
 * is hidden while all are. `since` is the year Full Circle started: the page shows the years since, so it never
 * goes stale.
 */
export const ABOUT_STATS = {
  machines: null as number | null,
  piecesPerMonth: null as number | null,
  since: null as number | null,
  team: null as number | null,
};
/** Every figure About can show, with its value (null while empty), in order. */
export const aboutFigureList = (year = new Date().getFullYear()) => [
  { label: 'Machines on the floor', value: ABOUT_STATS.machines },
  { label: 'Pieces a month', value: ABOUT_STATS.piecesPerMonth },
  { label: 'Years making clothes', value: ABOUT_STATS.since ? year - ABOUT_STATS.since : null },
  { label: 'People on the team', value: ABOUT_STATS.team },
];
/** The figures About shows: the filled ones. */
export const aboutFigures = () => aboutFigureList().filter((f): f is { label: string; value: number } => f.value != null && f.value > 0);
/** A figure as the page writes it, thousands grouped (the count-up runs in the same form: data-fig). */
export const figure = (n: number) => n.toLocaleString('en-US');

/**
 * The search pages (Mazen chose four, 9 Nov 2026), each one search a brand makes. Every fact is one the site
 * already states (CLAUDE.md, confirmed content): no prices, no bulk lead times, no fabric weights.
 */
export type Landing = {
  key: LandingKey;
  path: string;
  /** The H1 and the crumb. */
  h1: string;
  crumb: string;
  lead: string;
  /** The hero's background photo slot. */
  photo: string;
  /** The sample request's product, when the page is about one. */
  product?: ProductOption;
  facts: [IconName, string][];
  /** The page's first section: a heading and a few short paragraphs. */
  intro: { h: string; p: string[] };
  /** Three icon cards. */
  cards: { h: string; items: [IconName, string, string][] };
  faq: [string, string][];
  related: LandingKey[];
};

/** One of the FAQ's answers, by its question. */
const faqOf = (q: string) => FAQ.find(([x]) => x === q)!;
const FAQ_TECHPACK = faqOf('Do I need a tech pack to start?');
const FAQ_OWN = faqOf('Who owns my designs and patterns?');
const FAQ_ABROAD = faqOf('Do you work with brands outside Egypt?');
const FAQ_MIN = faqOf('What is the minimum order?');

export const LANDINGS: Landing[] = [
  {
    key: 'egypt', path: '/clothing-manufacturer-egypt', h1: 'Clothing manufacturer in Egypt.', crumb: 'Clothing manufacturer in Egypt',
    lead: PLAIN_LINE, photo: 'stage-06',
    facts: [['pieces', 'From 60 pcs / colour'], ['clock', 'Samples in 7–25 days'], ['denim', 'Denim speciality'], ['ring', 'Live order tracking']],
    intro: {
      h: 'Made in Cairo',
      p: [
        'Full Circle is a clothing development and manufacturing partner in Gisr El Suez, Cairo. One team takes a brand from the first sketch to the launch: design, patterns, fabric, samples, production and quality control under one roof, then delivery, product photos and ads.',
        'Brands come to us at two points. Starting: an idea, no factory yet. Scaling: selling already, and bulk must match the sample.',
      ],
    },
    cards: {
      h: 'Why brands make with us',
      items: [
        ['denim', 'Denim speciality', 'Jeans and denim jackets, from pattern to wash.'],
        ['source', 'Imported fabrics + trims', 'Fabrics you will not find in the local market, at a competitive price.'],
        ['qc', 'What you approve is what ships', 'Bulk is checked against your signed sample: chest, length, sleeve, stitch, colour.'],
      ],
    },
    faq: [FAQ_MIN, FAQ_TECHPACK, FAQ_OWN, ['Can I visit the factory?', 'Yes. Our floor is in Gisr El Suez, Cairo. Book a visit, Sunday to Thursday, 9:00 to 17:00.']],
    related: ['jeans', 'hoodies', 'privatelabel'],
  },
  {
    key: 'jeans', path: '/jeans-manufacturer-egypt', h1: 'Jeans manufacturer in Egypt.', crumb: 'Jeans manufacturer in Egypt',
    lead: 'Denim is our speciality: jeans and denim jackets, from pattern to wash, made in Cairo.', photo: 'cat-denim', product: 'Denim',
    facts: [['pieces', 'From 150 pcs / colour'], ['clock', 'Samples up to 25 days'], ['source', 'Imported denims'], ['trims', 'Imported trims']],
    intro: {
      h: 'Denim, start to finish',
      p: [
        'Jeans and denim jackets, from pattern to wash, in denims we import that you will not find in the local market.',
        'Buttons, rivets, zips and labels come from abroad too. Jeans start at 150 pieces per colour, and denim jackets at 150.',
      ],
    },
    cards: {
      h: 'How a jeans order runs',
      items: [
        ['pattern', 'Paper first', 'Every piece is drawn, cut in paper and graded before the denim is touched.'],
        ['sample', 'You approve the sample', 'Up to 25 days for denim. Bulk waits for your approval.'],
        ['qc', 'Checked before packed', 'Every piece is checked against your signed sample.'],
      ],
    },
    faq: [
      ['What is the minimum for jeans?', '150 pieces per colour. Denim jackets start at 150 too.'],
      ['How long does a denim sample take?', 'Up to 25 days. Denim takes the longest of everything we make.'],
      FAQ_TECHPACK, FAQ_ABROAD,
    ],
    related: ['egypt', 'privatelabel', 'hoodies'],
  },
  {
    key: 'privatelabel', path: '/private-label-clothing', h1: 'Private label clothing.', crumb: 'Private label clothing',
    lead: 'Your designs and your label, made in our Cairo factory, from design to delivery.', photo: 'path-starting',
    facts: [['pieces', 'From 60 pcs / colour'], ['tag', 'Your labels + tags'], ['clock', 'Samples in 7–25 days'], ['techpack', 'You own the patterns']],
    intro: {
      h: 'Your brand on every piece',
      p: [
        'Private label means the clothes carry your brand, not ours. We develop and make them; you sell them.',
        'Bring a sketch, a reference garment or a mood board. We turn it into a tech pack, make the patterns and the sample, and run bulk once you approve it. A new brand gets its name, logo, labels, tags and packaging with us too.',
      ],
    },
    cards: {
      h: 'Design, build, launch',
      items: [
        ['design', 'Design', 'Brand identity, product design and the tech pack.'],
        ['produce', 'Build', 'Fabric and trims, patterns, the sample you approve, production and QC.'],
        ['camera', 'Launch', 'Delivery, product photos and ad creatives.'],
      ],
    },
    faq: [FAQ_OWN, FAQ_TECHPACK, FAQ_MIN, FAQ_ABROAD],
    related: ['egypt', 'jeans', 'hoodies'],
  },
  {
    key: 'hoodies', path: '/hoodie-manufacturer-egypt', h1: 'Hoodie manufacturer in Egypt.', crumb: 'Hoodie manufacturer in Egypt',
    lead: 'Heavyweight hoodies, sweatpants and shorts, made in our Cairo factory.', photo: 'cat-hoodies', product: 'Hoodies',
    facts: [['pieces', 'From 60 pcs'], ['clock', 'Samples from 7 days'], ['trims', 'Imported trims'], ['qc', 'Checked against your sample']],
    intro: {
      h: 'Fleece that holds its shape',
      p: [
        'Heavyweight fleece cut to hold its shape, plus the pieces that go with it.',
        'Hoodies, sweatpants and shorts start at 60 pieces each, with trims from abroad. Samples from 7 days.',
      ],
    },
    cards: {
      h: 'What you approve is what ships',
      items: [
        ['sample', 'The sample', 'Fitted and revised until you sign one off.'],
        ['bulk', 'The bulk run', 'Made against the approved sample, checked along the line.'],
        ['qc', 'Five checks', 'Chest, length, sleeve, stitch and colour, on every bulk piece.'],
      ],
    },
    faq: [
      ['What is the minimum for hoodies?', '60 pieces. Sweatpants and shorts start at 60 too.'],
      ['How long does a hoodie sample take?', 'From 7 days. Across everything we make, samples take 7 to 25 days: cotton is the fastest, denim the longest.'],
      FAQ_TECHPACK, FAQ_ABROAD,
    ],
    related: ['egypt', 'privatelabel', 'jeans'],
  },
];

/** The search page about a category of What we make, where there is one (its card links to it). */
export const CATEGORY_LANDING: Record<string, LandingKey> = { denim: 'jeans', hoodies: 'hoodies' };

/** A search page by its key. */
export const landing = (k: LandingKey) => LANDINGS.find((l) => l.key === k)!;

// The request form's questions and its minimum-order rule live with the functions that receive the
// form (supabase/functions/_shared/forms.ts), so the site and the server check the same options.
export { REQUEST_QUESTIONS, belowMinimum, type RequestKey } from '../../supabase/functions/_shared/forms';
type ProductOption = OptionOf<'product'>;

/**
 * How it works: the demo order's steps, the three parts' steps as the page walks them (Mazen approved the mock,
 * 7 Nov 2026). Launch's photos and ads are one step there. `s` is the garment's look at the step (the
 * .yo-gar[data-s] rules); the page's last station, "Full circle", is not a step.
 */
export type DemoStep = { part: number; n: string; get: string; ok: string; time?: string; s: number };

export const DEMO_STEPS: DemoStep[] = [
  { part: 0, n: 'Brand identity', get: 'Brand board', ok: 'Brand identity', s: 1 },
  { part: 0, n: 'Product design', get: 'Sketches', ok: 'Product design', s: 1 },
  { part: 0, n: 'Tech pack', get: 'Tech pack', ok: 'Tech pack sign-off', s: 2 },
  { part: 1, n: 'Fabric + trims', get: 'Swatches + trim cards', ok: 'Fabric selection', s: 3 },
  { part: 1, n: 'Patterns', get: 'Base-size pattern + fit notes', ok: 'Pattern sign-off', s: 4 },
  { part: 1, n: 'Sample', get: 'A physical sample, fitted', ok: 'Sample approval', time: '7–25 days, denim longest', s: 5 },
  { part: 1, n: 'Production', get: 'Progress at each checkpoint', ok: 'Quantity + delivery date', s: 6 },
  { part: 1, n: 'QC', get: 'Inspection record', ok: 'QC result', s: 7 },
  { part: 2, n: 'Delivery', get: 'Goods + documents', ok: 'Receipt', s: 8 },
  { part: 2, n: 'Photos + ads', get: 'Photos + ad creatives', ok: 'The final set', s: 9 },
];
/** The station of the sample: production waits there until the sample is approved. */
export const DEMO_GATE = DEMO_STEPS.findIndex((d) => d.n === 'Sample');

/**
 * The products in the How it works demo, denim first (the first is picked to begin with): the sample
 * request's name for each, the piece it shows (Design your sample's, data/builder.ts) and the fabric it starts on.
 */
export const DEMO_PRODUCTS = [
  { label: 'Denim', product: 'Denim', garment: 'jeans', fab: 'denim' },
  { label: 'Hoodies', product: 'Hoodies', garment: 'hoodie', fab: 'fleece' },
  { label: 'Tees', product: 'Tees', garment: 'tee', fab: 'jersey' },
  { label: 'Jackets', product: 'Jackets', garment: 'jacket', fab: 'twill' },
  { label: 'Shirts', product: 'Shirts', garment: 'shirt', fab: 'twill' },
] as const satisfies readonly { label: string; product: ProductOption; garment: string; fab: string }[];

/** The demo's fabrics; the ones marked imported say so on the swatch. No weights (Mazen, 21 Dec 2026). `photo` is Fabrics' own. */
export const DEMO_FABRICS = [
  { fab: 'denim', name: 'Denim', short: 'Denim', photo: 'Stone wash', imported: true },
  { fab: 'fleece', name: 'Fleece', short: 'Fleece', photo: 'Heavyweight fleece' },
  { fab: 'jersey', name: 'Jersey', short: 'Jersey', photo: 'Jersey' },
  { fab: 'twill', name: 'Cotton twill', short: 'Twill', photo: 'Cotton twill', imported: true },
] as const;

/** What the demo offers at launch, both picked to begin with. */
export const DEMO_LAUNCH = ['Product photos', 'Ad creatives'] as const satisfies readonly AlsoOption[];

export const pad = (n: number) => String(n).padStart(2, '0');

/** A category's sampling time as the short line on Home ("Samples from 7 days"): drops any note in brackets. */
export const sampleLine = (samp: string) => { const s = samp.replace(/ \(.*\)$/, ''); return `Samples ${s.charAt(0).toLowerCase()}${s.slice(1)}`; };

/** A point on a circle, starting at 12 o'clock and running clockwise (f = 0..1). */
export const ring = (cx: number, cy: number, r: number, f: number): [number, number] => {
  const a = (f * 360 - 90) * Math.PI / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
};
