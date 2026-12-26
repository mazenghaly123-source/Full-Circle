// The markdown version of every public page, written from the same data the pages render
// (src/data/site.ts, the forms' questions) and in the words the pages show; tests/md.spec.ts checks
// that every sentence here is on the HTML page too. The .md files (src/pages/[page].md.ts),
// llms.txt, llms-full.txt and the catalog all come from this list, so a new page needs one entry
// here and nothing else. Pages left out on purpose are in MARKDOWN_SKIPPED.
import { execFileSync } from 'node:child_process';
import { BRAND_FIELD, DENIM_NOTE, NOTICE, REQUEST_ALSO } from '../../supabase/functions/_shared/forms';
import { PIECES, STEPS } from '../data/builder';
import { CORDS, DYES, FABRICS, LABELS, LOGOS, METALS, WASHES, ZIPS, isImported } from '../data/library';
import {
  ARCS, BOOKING, BOOKING_LENGTH, DEMO_GATE, DEMO_LAUNCH, DEMO_PRODUCTS, DEMO_STEPS, EMAIL, FAQ, INSTAGRAM, INSTAGRAM_URL, LANDINGS, MAKE, PAGES, PHONE,
  FLOOR_LINE, PLAIN_LINE, REQUEST_QUESTIONS, ROUTES, SERVICES, SITE, TRACK_HELP, WHATSAPP, WHATSAPP_URL, aboutFigures, bookingHref, figure, waPage, landing, sampleLine, serviceHref, STAGES, type Landing, type PageKey,
} from '../data/site';
import { abs, b, day, h2, h3, link, list, ordered, page, table } from './format';
import { GOOGLE_BUSINESS_URL, real } from '../data/placeholders';
import type { Lang } from '../i18n/lang';

export type MarkdownRoute = {
  key: PageKey;
  /** The HTML page's path. */
  path: string;
  /** Its short name in llms.txt and the catalog. */
  name: string;
  /** Where llms.txt and llms-full.txt list it. */
  section: 'core' | 'optional';
  /** The files its words and facts come from, for its "Last updated" date. */
  sources: string[];
  body: (site: URL) => string[];
  related: PageKey[];
};

const DATA = ['src/data/site.ts'];
const NAMES: Partial<Record<PageKey, string>> = {
  home: 'Home', how: 'How it works', services: 'Services', design: 'Design your sample', fabrics: 'Fabrics', make: 'What we make', about: 'About', start: 'Request a sample',
  track: 'Track order', contact: 'Contact', book: 'Book a call', privacy: 'Privacy notice',
  egypt: 'Clothing manufacturer in Egypt', jeans: 'Jeans manufacturer in Egypt', privatelabel: 'Private label clothing', hoodies: 'Hoodie manufacturer in Egypt',
};

/** A page's path by its key. */
const pathOf = (k: PageKey) => (k === 'privacy' ? '/privacy' : k in ROUTES ? ROUTES[k as keyof typeof ROUTES] : landing(k as Landing['key']).path);

/** A search page (LANDINGS in site.ts), in the order the page shows it. */
const landingRoute = (l: Landing): MarkdownRoute => ({
  key: l.key, path: l.path, name: NAMES[l.key]!, section: 'core', sources: ['src/components/Landing.astro', ...DATA],
  related: [...l.related, 'make', 'start'],
  body: (site) => {
    const start = abs(site, l.product ? `${ROUTES.start}?product=${encodeURIComponent(l.product)}` : ROUTES.start);
    return [
      `${b(l.h1)} ${l.lead}`,
      list(l.facts.map(([, t]) => t)),
      `${link('Request a sample', start)} / ${link('Book a call', abs(site, ROUTES.book))}`,
      h2(l.intro.h),
      l.intro.p.join('\n\n'),
      ...(l.key === 'egypt' ? [h2('What we make'), table(['Category', 'Items', 'Minimum'], MAKE.map((m) => [m.n, m.items, m.sub]))] : []),
      h2(l.cards.h),
      list(l.cards.items.map(([, t, x]) => `${b(t)}: ${x}`)),
      h2('Questions'),
      l.faq.map(([q, a]) => `${h3(q)}\n${a}`).join('\n\n'),
      h2('Request a sample.'),
      `Four picks, under a minute. No account needed. ${link('Start the request', start)}`,
    ];
  },
});
/** What sets the factory apart, on What we make and Services. */
const APART = [`${b('Denim speciality')}: Pattern to wash, from 150 pcs / colour.`, `${b('Imported fabrics + leather')}: Fabrics not sold in Cairo, and leather, at a competitive price.`, `${b('Imported trims')}: Buttons, rivets, zips and labels from abroad.`];
const contacts = (): [string, string][] => [
  ['WhatsApp', link(WHATSAPP, WHATSAPP_URL)],
  ['Phone', PHONE],
  ['Email', link(EMAIL, `mailto:${EMAIL}`)],
  ['Instagram', link(INSTAGRAM, INSTAGRAM_URL)],
];

const ROUTE_LIST: MarkdownRoute[] = [
  {
    key: 'home', path: ROUTES.home, name: 'Home', section: 'core', sources: ['src/pages/index.astro', ...DATA],
    related: ['how', 'services', 'design', 'make', 'start', 'contact'],
    body: (site) => [
      `${b('Idea to product. Full circle.')} ${PLAIN_LINE} What you approve in sampling is what ships.`,
      list(['From 60 pcs', '7–25 day samples', 'Denim + imports', 'Live tracking', 'Free first call / we reply quickly']),
      h2('Eleven jobs. One circle.'),
      'Design, build, launch. One team does every one of them.',
      ordered(ARCS.map((a) => `${b(a.n)}: ${a.line} ${a.steps.join(' / ')}`)),
      `${link('All services', abs(site, ROUTES.services))} / ${link('The full process', abs(site, ROUTES.how))}`,
      h2('Design your sample.'),
      `Pick a piece and build it from the fabric up: fit, fabric, colour, trims, your label. It goes to us as your request. ${link('Design your sample', abs(site, ROUTES.design))}`,
      h2('What we make'),
      'Denim first. Imported fabrics and trims.',
      table(['Category', 'Minimum', 'Samples'], MAKE.map((m) => [m.n, m.sub, sampleLine(m.samp)])),
      link('Everything we make', abs(site, ROUTES.make)),
      h2('What you approve is what ships.'),
      'Every bulk piece is checked against your signed sample.',
      list(['Chest', 'Length', 'Sleeve', 'Stitch', 'Colour']),
      h2('Request a sample.'),
      `Four picks, under a minute. No account needed. ${link('Start the request', abs(site, ROUTES.start))} / ${link('Book a call', abs(site, ROUTES.book))}`,
    ],
  },
  {
    key: 'how', path: ROUTES.how, name: 'How it works', section: 'core', sources: ['src/pages/how-it-works.astro', 'src/components/StageTerms.astro', ...DATA],
    related: ['design', 'start', 'track', 'make'],
    body: (site) => {
      const terms = (i: number, extra: string[] = []) => {
        const g = DEMO_STEPS[i];
        return list([...extra, `You receive: ${g.get}`, `You approve: ${g.ok}`, ...(g.time ? [`Typical time: ${g.time}`] : [])]);
      };
      const step = (i: number, text: string[], extra: string[] = []) => `${h3(`${ARCS[DEMO_STEPS[i].part].n} / ${DEMO_STEPS[i].n}`)}\n${text.join(' ')}\n\n${terms(i, extra)}`;
      return [
        `${b('Three parts. One circle.')} Design, build, launch. Find where you are on the circle, or walk a demo order all the way round.`,
        h2('Where are you on the circle?'),
        list([
          `${b('I have an idea.')} No sketch or name yet. We design the brand and the piece with you. ${link('Design your sample', abs(site, ROUTES.design))}`,
          `${b('I have a sample or a tech pack.')} We make it in our Cairo factory. You approve the sample, and bulk matches it. ${link('Request a sample', abs(site, ROUTES.start))}`,
          `${b('I have the product.')} We shoot the product photos and make the ads. ${link('Book a call', abs(site, ROUTES.book))}`,
        ]),
        h2('Design'),
        'Your brand and your product, drawn before anything is cut.',
        step(0, ['Where is the brand?', 'Starting: an idea. No name, no logo yet.', 'Scaling: already selling. You have the brand.', 'We start from wherever the brand is.\n\n' + list(['Name + logo', 'Labels + tags', 'Packaging'])]),
        step(1, ['Pick the product: ' + DEMO_PRODUCTS.map((p) => p.label).join(', ') + '.', 'We sketch it first, so you see the product before anything is cut.']),
        step(2, ['On paper.', 'Measurements, trims and construction notes. The tech pack is what the factory builds from.'], ['Base size: M']),
        h2('Build'),
        'Made in our Cairo factory. Scaling brands enter here.',
        step(3, ['Including imported fabrics you will not find in the local market. You approve the swatches before anything is cut.']),
        step(4, ['Paper first.', 'Every piece is drawn, cut in paper and graded before fabric is touched.'], ['Grade: XS / S / M / L / XL']),
        step(DEMO_GATE, ['Approve the sample. Bulk waits for this.', 'The sample you sign is the reference. Bulk is measured against it, piece by piece. Production does not move until you approve.']),
        step(6, ['Then it repeats.']),
        step(7, ['Checked before packed.\n\n' + list(['Chest: ±0.5 cm', 'Length: ±1 cm', 'Sleeve: ±0.5 cm', 'Stitch: Pass', 'Colour: Match'])]),
        h2('Launch'),
        'It reaches you packed, shot and ready to sell.',
        step(8, ['Packed and shipped.', 'Counted, packed and documented, then shipped to you.', 'In Egypt, the Gulf and the Middle East, Turkey or China.']),
        step(9, ['Ready to sell.', 'Your product shot, and the ads made from it, so the drop is ready to post. Take both, one, or neither.\n\n' + list([...DEMO_LAUNCH])]),
        h2('Where you enter'),
        'You do not have to start at the beginning. We start from wherever the brand is.',
        `${h3('Starting a brand: from Design')}\nFrom an idea or a mood board. We build the brand, the product and the tech pack with you. ${link('Start a brand', abs(site, `${ROUTES.start}?path=Starting`))}`,
        `${h3('Scaling a brand: from Build')}\nFrom a garment you already sell. We rebuild the pattern, lock the sample and move to bulk. ${link('Move production to us', abs(site, `${ROUTES.start}?path=Scaling`))}`,
        h2('See it on your order.'),
        'Every client gets a tracking page with the stage, the next decision and photos on request.',
      ];
    },
  },
  {
    key: 'services', path: ROUTES.services, name: 'Services', section: 'core', sources: ['src/pages/services.astro', ...DATA],
    related: ['how', 'start', 'make'],
    body: (site) => [
      `${b('Services.')} Everything a clothing brand needs, from the name to the ads. Take one service, or the whole circle.`,
      ...ARCS.flatMap((a, p) => [
        h2(a.n),
        a.line,
        list(SERVICES.filter((s) => s.part === p).map((s) => `${b(s.n)}: ${s.get} ${link(s.cta, abs(site, serviceHref(s)))}`)),
      ]),
      h2('What we make'),
      'Denim first. Imported fabrics and trims.',
      table(['Category', 'Minimum', 'Samples', 'Items'], MAKE.map((m) => [m.n, m.sub, sampleLine(m.samp), m.items])),
      list(APART),
      h2('Not sure what you need?'),
      `Book a call. The first call is free, with no commitment. ${link('Request a sample', abs(site, ROUTES.start))} / ${link('Book a call', abs(site, ROUTES.book))}`,
    ],
  },
  {
    key: 'design', path: ROUTES.design, name: 'Design your sample', section: 'core', sources: ['src/pages/design-your-sample.astro', 'src/data/builder.ts', 'supabase/functions/_shared/sample.ts'],
    related: ['fabrics', 'start', 'make'],
    body: (site) => [
      `${b('Design your sample.')} Build the piece from the fabric up. You get its spec sheet, and it goes to us as your sample request. No account needed.`,
      h2(STEPS[0].q),
      table(['Piece', 'Minimum'], PIECES.map((p) => [p.n, p.perColour ? `From ${p.min} / colour` : `From ${p.min} pcs`])),
      h2('Then, step by step'),
      ordered(STEPS.slice(1).map((s) => s.q)),
      link('Start designing', abs(site, ROUTES.design)),
    ],
  },
  {
    key: 'fabrics', path: ROUTES.fabrics, name: 'Fabrics', section: 'core', sources: ['src/pages/fabrics.astro', 'src/data/library.ts'],
    related: ['design', 'make', 'book'],
    body: (site) => [
      `${b('Fabrics the local market doesn’t have.')} Every fabric, wash and trim we work with, close enough to see how it is made. Pick one to design with, or come and touch it.`,
      h2('Fabrics'),
      'Swatches come to you before the sample.',
      table(['Fabric', 'For', 'Minimum', 'Samples'], FABRICS.map((f) => [isImported(f.n) ? `${f.n} (imported)` : f.n, f.good, f.min, f.samp])),
      h2('Washes + dyes'),
      'Denim from raw to bleached, and dyes for cotton.',
      list([...WASHES, ...DYES]),
      h2('Trims'),
      'Buttons, rivets, zips, cords and labels. Imported trims too.',
      ...([['Buttons + rivets', METALS], ['Zips', ZIPS], ['Drawcords', CORDS], ['Labels + tags', LABELS]] as const).map(([n, l]) => `${h3(n)}\n${list([...l])}`),
      h2('Logo + print'),
      'Every way your logo can go on the piece.',
      list([...LOGOS]),
      h2('Touch it first.'),
      `Book a visit and see it all at the floor, or start with your piece. ${link('Design your sample', abs(site, ROUTES.design))} / ${link('Book a call', abs(site, ROUTES.book))}`,
    ],
  },
  {
    key: 'make', path: ROUTES.make, name: 'What we make', section: 'core', sources: ['src/pages/what-we-make.astro', ...DATA],
    related: ['fabrics', 'design', 'start', 'how'],
    body: (site) => [
      `${PLAIN_LINE} Six categories, denim first.`,
      table(['Category', 'Minimum', 'Samples', 'Items'], MAKE.map((m) => [m.n, m.sub, sampleLine(m.samp), m.items])),
      list(MAKE.map((m) => `${b(m.n)}: ${m.line}`)),
      list(LANDINGS.filter((l) => l.product).map((l) => link(l.crumb, abs(site, l.path)))),
      list(MAKE.map((m) => `${m.n}: ${link('Request a sample', abs(site, `${ROUTES.start}?product=${encodeURIComponent(m.product)}`))}`)),
      h2('What sets us apart'),
      list(APART),
      h2('Not on the list?'),
      'Send us a photo or a piece you like. We make it.',
    ],
  },
  {
    key: 'about', path: ROUTES.about, name: 'About', section: 'core', sources: ['src/pages/about.astro', ...DATA],
    related: ['how', 'contact', 'start'],
    body: () => [
      `${b('Fashion culture leads. Process proves it.')} ${PLAIN_LINE}`,
      h2('Why one partner'),
      `${b('The usual way')}: Designer / gap / Pattern maker / gap / Fabric supplier / gap / Factory. Four suppliers, and a bulk run that does not match the sample.`,
      `${b('With Full Circle')}: One team. The sample you approve is what ships.`,
      // The floor's figures, once filled (the page shows the section then; its photos have no words to carry here)
      ...(aboutFigures().length ? [h2('The floor'), FLOOR_LINE, list(aboutFigures().map((f) => `${b(figure(f.value))} ${f.label}`))] : []),
      h2('How we work with you'),
      list([`${b('Every stage has an output')}: You see it before we move on.`, `${b('Every decision is yours')}: Nothing moves without your approval.`, `${b('Nothing ships unseen')}: Ask for a photo of any stage.`]),
      h2('Where our brands sell'),
      list(['Egypt', 'Gulf + Middle East', 'Turkey', 'China']),
      h2('Come and see.'),
      'A first call, or a visit to the floor in Cairo.',
    ],
  },
  {
    key: 'start', path: ROUTES.start, name: 'Request a sample', section: 'core', sources: ['src/pages/request-a-sample.astro', 'supabase/functions/_shared/forms.ts'],
    related: ['design', 'how', 'make', 'privacy'],
    body: (site) => [
      `Four picks and your contact. No commitment. ${link('Not sure yet? Design it first', abs(site, ROUTES.design))}`,
      h2('The four picks'),
      REQUEST_QUESTIONS.map((q) => `${h3(`${q.label} (${q.hint})`)}\n${list([...q.options])}${q.k === 'qty' ? `\n\n${DENIM_NOTE}` : ''}`).join('\n\n'),
      `${h3(`${REQUEST_ALSO.label} (${REQUEST_ALSO.hint})`)}\n${list([...REQUEST_ALSO.options])}`,
      h2('Your contact'),
      list([BRAND_FIELD.label, 'Email or WhatsApp', 'Notes (optional)']),
      `${NOTICE.request} ${link('Privacy notice', abs(site, '/privacy'))}`,
      h2('What happens next'),
      'After you send the request.',
      list([`${b('First call')}: The product, the quantity, where you are now.`, `${b('Price range')}: A sample price and a bulk range, before you commit.`, `${b('Your order code')}: Your order opens on the tracking page.`]),
    ],
  },
  {
    key: 'track', path: ROUTES.track, name: 'Track order', section: 'core', sources: ['src/pages/track.astro'],
    related: ['how', 'start'],
    body: (site) => [
      'Sign in with the email or WhatsApp on your order, or the email on your request.',
      h2('Sign in'),
      ordered(['Email or WhatsApp number: Send me a code', '6-digit code: Sign in']),
      `Resend code. Trouble? ${link('WhatsApp us', TRACK_HELP(''))}`,
      `No order yet? ${link('Request a sample', abs(site, ROUTES.start))}`,
      h2('A demo order.'),
      'Your order on the circle, with a photo at every stage.',
      'Your sample is on the table. Heavyweight fleece, black, oversized. Check it against the spec, then approve it or ask for changes.',
      ordered(STAGES.map((g) => `${ARCS[g.part].n} / ${g.step}: ${g.get}`)),
    ],
  },
  {
    key: 'contact', path: ROUTES.contact, name: 'Contact', section: 'core', sources: ['src/pages/contact.astro', ...DATA],
    related: ['start', 'about'],
    body: (site) => [
      'WhatsApp is the fastest way to reach us.',
      list([['Book a call', link('At the floor, by phone or online', abs(site, ROUTES.book))], ...contacts(), ['Where', `${SITE.address.street}, Cairo / visits by appointment${real(GOOGLE_BUSINESS_URL) ? ` (${link('Map', real(GOOGLE_BUSINESS_URL)!)})` : ''}`], ['Hours', 'Sunday – Thursday / 9:00 – 17:00'], ['Markets', 'Egypt / Gulf + Middle East / Turkey / China'], ['Other', 'Press, partnerships and careers: email us.']].map(([k, v]) => `${k}: ${v}`)),
      h2('Send a message'),
      list(['Your name', 'Email or WhatsApp', 'Message']),
      `${NOTICE.contact} ${link('Privacy notice', abs(site, '/privacy'))}`,
      `Production enquiry? ${link('Request a sample', abs(site, ROUTES.start))}`,
      h2('Questions'),
      FAQ.map(([q, a]) => `${h3(q)}\n${a}`).join('\n\n'),
    ],
  },
  {
    key: 'book', path: ROUTES.book, name: 'Book a call', section: 'core', sources: ['src/pages/book-a-call.astro', ...DATA],
    related: ['start', 'contact'],
    body: (site) => [
      'Thirty minutes with us, at the floor, on the phone or online. The first call is free.',
      ...BOOKING.map((k) => `${h2(k.n)}\n${k.line} ${link(k.go, bookingHref(k))}`),
      list([`Length: ${BOOKING_LENGTH}`, `Hours: ${SITE.hours}, Cairo time`, 'Bring: Sketches, references or a garment you sell']),
      `Rather write? ${link('Request a sample', abs(site, ROUTES.start))} or ${link('message us on WhatsApp', waPage('book'))}.`,
    ],
  },
  {
    key: 'privacy', path: '/privacy', name: 'Privacy notice', section: 'optional', sources: ['src/pages/privacy.astro', ...DATA],
    related: ['contact'],
    body: (site) => [
      'What we collect when you contact us or work with us, why, where it is kept, and what you can ask for.',
      h2('Who we are'),
      `Full Circle develops and manufactures clothing for brands, in Cairo, Egypt. Registered name: Full Circle. Address: ${SITE.address.street}, Cairo, Egypt.`,
      `Questions about your data: ${link(EMAIL, `mailto:${EMAIL}`)}, or WhatsApp ${link(WHATSAPP, WHATSAPP_URL)}.`,
      h2('What we collect'),
      list([
        `${b('When you request a sample:')} your brand name, your email or WhatsApp number, your picks (product, quantity, what you have, and anything else you want from us, such as branding or photos), the pieces you designed on the site, if any, and your notes; and, if you answer them after sending, how you heard of us and where you sell. We do not take files through the site: sketches and photos come later, on WhatsApp. With an email, we also open a sign-in for it, so you can follow the request on the tracking page.`,
        `${b('When you send a message:')} your name, your email or WhatsApp number and your message.`,
        `${b('When you book a call:')} your name, your WhatsApp number, your email, your brand, what the call is about, and the time you pick.`,
        `${b('With any of them:')} the first page you opened on the site and the site or ad that sent you (for example Instagram), so we know which posts bring brands to us.`,
        `${b('If you accept analytics cookies:')} how you use the site (the pages you open, the WhatsApp button, whether a form was sent), your device and your rough location, through Google Analytics. Not your name or contact.`,
        `${b('When you become a client:')} your sign-in to the tracking page, your orders, the decisions you approve or ask to change, and photos of your order at each stage.`,
      ]),
      'We do not take payments through the site.',
      h2('Why'),
      list([
        'To reply to your request or message and give you a price.',
        'To develop, make and deliver your order, and show you where it stands.',
        'To keep a record of what you approved, which protects you and us.',
        'To send you updates on your order by email, and on WhatsApp if you ticked the box for it.',
        'To keep the forms free of robots and abuse.',
        'To see which pages and posts bring brands to us, if you accept analytics cookies.',
      ]),
      h2('Who handles it for us'),
      list([
        `${b('Supabase:')} our database, in Frankfurt, Germany.`,
        `${b('Cloudflare:')} hosts the site and checks that a form comes from a person. That check looks at your browser and IP address; we do not keep them.`,
        `${b('Resend:')} sends our emails (United States).`,
        `${b('Meta:')} carries our WhatsApp messages (United States and elsewhere).`,
        `${b('Google:')} Google Analytics counts visits, only if you accept its cookies (United States and elsewhere).`,
      ]),
      'They use your data only to provide their service to us.',
      h2('Where it is kept'),
      'Mainly in Frankfurt, Germany. Some of the providers above also process it in the United States and elsewhere.',
      h2('How long'),
      list([
        'Requests and messages that do not lead to an order, and a sign-in opened only for a request: one year, then deleted. A booked call: one year after the call, then deleted.',
        'Orders and their approval records: five years.',
        'Google Analytics’ visit-by-visit data: two months. Its summary reports, which name no one, are kept longer.',
        'The record that you asked for WhatsApp updates, and the words you agreed to: for as long as we send them, and one year after.',
      ]),
      h2('What you can ask for'),
      'A copy of the data we hold about you, a correction, or its deletion (except records we must keep, such as an order’s). Ask us by email or WhatsApp; we reply as soon as we can.',
      `WhatsApp updates are off unless you tick the box for them. To stop them, tell us on WhatsApp or by email; you will also be able to switch them off on the ${link('tracking page', abs(site, ROUTES.track))}.`,
      h2('Cookies'),
      'The site sets no advertising cookies. Google Analytics’ cookies, which count visits, are set only if you accept them in the bar at the bottom of the page; if you decline, none are set and nothing is sent to Google. Your choice is kept in your browser, and you can change it at any time.',
      'A piece you design on the site is kept in your browser only, for a month or until you send it.',
      'When you sign in to the tracking page, your browser keeps your session so you stay signed in. The site serves its own fonts and scripts; only the robot check comes from Cloudflare, and Google Analytics’ script once you accept it.',
      h2('Security'),
      'Everything travels encrypted, and only Full Circle staff can read what you send us. If a breach affects your data, we tell you and the authorities as the law requires.',
      h2('Changes'),
      'Last updated 26 December 2026. Every change is dated here.',
    ],
  },
];
// the search pages after the main ones (llms.txt lists them in this order)
ROUTE_LIST.push(...LANDINGS.map(landingRoute));

/** Public pages with no markdown version, and why. tests/md.spec.ts fails on a page in neither list. */
export const MARKDOWN_SKIPPED: Record<string, string> = {
  '/admin': 'staff only, signed in, and kept out of search',
  '/404': 'the not-found page (noindex)',
};

/** Every page with a markdown version, in llms.txt's order: the core pages, then the optional ones. */
export const listMarkdownRoutes = () => [...ROUTE_LIST].sort((x, y) => Number(x.section === 'optional') - Number(y.section === 'optional'));

/** The .md file name for a page path: /about → about, / → index. */
export const mdFile = (path: string) => (path === '/' ? 'index' : path.slice(1));

/**
 * The date the files behind a page last changed in git, or null where git cannot tell. In a shallow
 * clone every file seems to change in its one commit, so that date is not trusted (the build first
 * tries to fetch the whole history: scripts/unshallow.mjs). A page not committed yet is dated today.
 */
export function updated(sources: string[]) {
  const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  try {
    if (git('rev-parse', '--is-shallow-repository') === 'true') return null;
    const d = git('log', '-1', '--format=%cs', '--', ...sources);
    return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : day(new Date());
  } catch {
    return null;
  }
}

/** Where the Arabic words are: an Arabic page changes with its page's files or with these. */
const ARABIC = ['src/i18n/ar.ts', 'supabase/functions/_shared/ar.ts'];
/** The date a page's words last changed, in the language it is read in. */
export const updatedIn = (lang: Lang, sources: string[]) => updated(lang === 'ar' ? [...sources, ...ARABIC] : sources);

/** A page's markdown version. */
export function renderMarkdown(r: MarkdownRoute, site: URL) {
  return page({
    title: PAGES[r.key].title,
    summary: PAGES[r.key].description,
    canonical: abs(site, r.path),
    updated: updated(r.sources),
    body: r.body(site),
    related: r.related.map((k) => [NAMES[k]!, abs(site, pathOf(k))]),
  });
}

/** The markdown version of a path, or null where there is none. */
export function markdownFor(path: string, site: URL) {
  const r = ROUTE_LIST.find((x) => x.path === path);
  return r ? renderMarkdown(r, site) : null;
}
