// What a page tells search engines and AI agents about itself as schema.org data (Base.astro writes it
// as JSON-LD). Every page: the business, the site, the page itself (an AboutPage, a ContactPage or a
// WebPage) and, below Home, its breadcrumb (SEO audit, 9 Nov 2026). The business carries every service, a
// catalog per part of the mark (5 Dec 2026). Contact and the search pages add the FAQ they show; Services the
// whole circle as a service; What we make and the search pages the making as a service, with the minimums the
// page shows. Every value comes from site.ts, in the words the pages show, or from placeholders.ts once it is
// real (a value still starting with `[PLACEHOLDER` is left out).
import { ARCS, EMAIL, FAQ, INSTAGRAM_URL, MAKE, PAGES, PHONE, ROUTES, SERVICES, SITE, WHATSAPP, landing, type LandingKey, type PageKey } from './site';
import { words, type Lang } from '../i18n';
import { inLang } from '../i18n/lang';
import { listMarkdownRoutes, updatedIn } from '../md/registry';
import { FACEBOOK_URL, FLOOR_GEO, FOUNDING_YEAR, GOOGLE_BUSINESS_URL, LINKEDIN_URL, POSTAL_CODE, STREET_LINE, TEAM_SIZE, real } from './placeholders';

const tel = (n: string) => n.replace(/\s/g, '');

/** The real data Mazen still owes (placeholders.ts), each left out while it is a placeholder. */
function pending() {
  const lat = Number(real(FLOOR_GEO.latitude)), lng = Number(real(FLOOR_GEO.longitude));
  const street = real(STREET_LINE), postal = real(POSTAL_CODE), map = real(GOOGLE_BUSINESS_URL);
  const founded = real(FOUNDING_YEAR), team = Number(real(TEAM_SIZE));
  return {
    streetAddress: street ? `${street}, ${SITE.address.street}` : SITE.address.street,
    address: postal ? { postalCode: postal } : {},
    business: {
      ...(lat && lng ? { geo: { '@type': 'GeoCoordinates', latitude: lat, longitude: lng } } : {}),
      ...(map ? { hasMap: map } : {}),
      ...(founded ? { foundingDate: founded } : {}),
      ...(team ? { numberOfEmployees: { '@type': 'QuantitativeValue', value: team } } : {}),
    },
    sameAs: [GOOGLE_BUSINESS_URL, LINKEDIN_URL, FACEBOOK_URL].map((u) => real(u)).filter((u): u is string => !!u),
  };
}

/** Where Full Circle works with brands (the FAQ: Egypt, the Gulf and the Middle East, Turkey and China). */
const AREA_SERVED = [
  { '@type': 'Country', name: 'Egypt' },
  { '@type': 'Place', name: 'Gulf' },
  { '@type': 'Place', name: 'Middle East' },
  { '@type': 'Country', name: 'Turkey' },
  { '@type': 'Country', name: 'China' },
];

/** The fewest pieces a category's card names ("From 150 pcs / colour"), when it names one. */
const fewest = (sub: string) => Number(sub.match(/From (\d+)/)?.[1]) || undefined;

/** The page types schema.org has for some of the pages. */
const PAGE_TYPE: Partial<Record<PageKey, string>> = { about: 'AboutPage', contact: 'ContactPage' };

/** Each page's path and its name in a breadcrumb. */
function pathAndName(page: PageKey): [string, string] {
  if (page === 'privacy') return ['/privacy', 'Privacy notice'];
  if (page in ROUTES) {
    const names: Record<keyof typeof ROUTES, string> = { home: 'Home', how: 'How it works', services: 'Services', make: 'What we make', about: 'About', start: 'Request a sample', track: 'Track order', design: 'Design your sample', fabrics: 'Fabrics', contact: 'Contact', book: 'Book a call' };
    return [ROUTES[page as keyof typeof ROUTES], names[page as keyof typeof ROUTES]];
  }
  const l = landing(page as LandingKey);
  return [l.path, l.crumb];
}

type Words = ReturnType<typeof words>;
/** The making of one or more categories as a service, with each category's minimum. */
function makingService(t: Words, id: string, url: string, name: string, description: string, cats: typeof MAKE, org: object) {
  return {
    '@type': 'Service', '@id': `${url}#service`, url, name,
    serviceType: 'Clothing development and manufacturing',
    description,
    provider: org,
    areaServed: AREA_SERVED,
    hasOfferCatalog: {
      '@type': 'OfferCatalog', name: id,
      itemListElement: cats.map((m) => {
        const min = fewest(m.sub);
        return {
          '@type': 'Offer', itemOffered: { '@type': 'Service', name: t(m.n), description: `${t(m.line)} ${t(m.items)}.` },
          ...(min ? { eligibleQuantity: { '@type': 'QuantitativeValue', minValue: min, unitText: 'pieces' } } : {}),
        };
      }),
    },
  };
}

/**
 * Every service as an offer, a catalog per part of the mark (Services, 5 Dec 2026): what the brand gets and who it is
 * for, in the page's words, each linked to its card. No prices: they are by request.
 */
function serviceCatalog(t: Words, org: object, url: string) {
  return {
    '@type': 'OfferCatalog', name: t('Design, build, launch'), url,
    itemListElement: ARCS.map((a, p) => ({
      '@type': 'OfferCatalog', name: t(a.n), description: t(a.line),
      itemListElement: SERVICES.filter((s) => s.part === p).map((s) => ({
        '@type': 'Offer', url: `${url}#svc-${s.key}`,
        itemOffered: { '@type': 'Service', name: t(s.n), description: `${t(s.get)} ${t('For:')} ${t(s.who)}`, provider: org, areaServed: AREA_SERVED },
      })),
    })),
  };
}

export function structuredData(page: PageKey, site: URL, lang: Lang = 'en') {
  if (page === 'notfound') return null;
  // the business and the site are one, whatever the page's language; the page itself speaks its own
  const t = words(lang), home = new URL('/', site).href, homeHere = new URL(inLang(lang, '/'), site).href;
  const org = { '@id': `${home}#organization` };
  const [path, crumb] = pathAndName(page);
  const url = new URL(inLang(lang, path), site).href;

  const more = pending();
  const business = {
    '@type': ['Organization', 'LocalBusiness'], ...org, name: SITE.name, url: home,
    logo: new URL('/logo.png', site).href, image: new URL('/og.jpg', site).href, description: SITE.summary, email: EMAIL, telephone: tel(PHONE),
    address: { '@type': 'PostalAddress', streetAddress: more.streetAddress, addressLocality: SITE.address.city, ...more.address, addressCountry: SITE.address.country },
    ...more.business,
    openingHoursSpecification: [{ '@type': 'OpeningHoursSpecification', dayOfWeek: SITE.open.days, opens: SITE.open.opens, closes: SITE.open.closes }],
    contactPoint: [{
      '@type': 'ContactPoint', contactType: 'sales', telephone: tel(WHATSAPP), email: EMAIL, areaServed: AREA_SERVED, availableLanguage: ['English', 'Arabic'],
      hoursAvailable: [{ '@type': 'OpeningHoursSpecification', dayOfWeek: SITE.open.days, opens: SITE.open.opens, closes: SITE.open.closes }],
    }],
    areaServed: AREA_SERVED,
    knowsAbout: ['Clothing manufacturing', 'Denim', 'Private label clothing', 'Tech packs', 'Pattern making', 'Garment sampling', 'Quality control'],
    sameAs: [INSTAGRAM_URL, ...more.sameAs],
    // the whole circle: a catalog per arc of the mark, of the services on it (the Services page)
    hasOfferCatalog: serviceCatalog(t, org, new URL(inLang(lang, ROUTES.services), site).href),
  };
  const website = { '@type': 'WebSite', '@id': `${home}#website`, name: SITE.name, url: home, inLanguage: ['en', 'ar'], publisher: org };
  // the date the page's words last changed (git, as in the sitemap and its markdown), where git can tell
  const sources = listMarkdownRoutes().find((r) => r.key === page)?.sources;
  const modified = sources ? updatedIn(lang, sources) : null;
  const webpage = {
    '@type': PAGE_TYPE[page] ?? 'WebPage', '@id': `${url}#webpage`, url, name: t(PAGES[page].title), description: t(PAGES[page].description),
    inLanguage: lang, isPartOf: { '@id': `${home}#website` }, about: org, ...(modified ? { dateModified: modified } : {}),
    ...(page === 'home' ? {} : { breadcrumb: { '@id': `${url}#breadcrumb` } }),
  };
  const breadcrumb = page === 'home' ? [] : [{
    '@type': 'BreadcrumbList', '@id': `${url}#breadcrumb`,
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: t('Home'), item: homeHere },
      { '@type': 'ListItem', position: 2, name: t(crumb), item: url },
    ],
  }];

  const extra: object[] = [];
  const faqPage = (at: string, faq: [string, string][]) => ({
    '@type': 'FAQPage', '@id': `${at}#faq`, url: at, inLanguage: lang,
    mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: t(q), acceptedAnswer: { '@type': 'Answer', text: t(a) } })),
  });
  // the questions are on Contact since the simpler site (7 Dec 2026)
  if (page === 'contact') extra.push(faqPage(url, FAQ));
  // Services: the whole circle as one service, with every service on its catalog
  if (page === 'services') extra.push({
    '@type': 'Service', '@id': `${url}#service`, url, name: t('Clothing brand services in Cairo'),
    serviceType: 'Clothing development and manufacturing', description: lang === 'ar' ? t(PAGES.services.description) : PAGES.services.summary, provider: org, areaServed: AREA_SERVED,
    hasOfferCatalog: serviceCatalog(t, org, url),
  });
  if (page === 'make') extra.push(makingService(t, t('What we make'), url, t('Clothing manufacturing in Cairo'), t('Six categories, made in Cairo, with imported fabrics and trims. Samples in 7 to 25 days.'), MAKE, org));
  const cats: Partial<Record<LandingKey, string[]>> = { egypt: MAKE.map((m) => m.id), jeans: ['denim'], privatelabel: MAKE.map((m) => m.id), hoodies: ['hoodies'] };
  if (page in cats) {
    const l = landing(page as LandingKey);
    extra.push(makingService(t, t(l.crumb), url, t(l.crumb), t(l.lead), MAKE.filter((m) => cats[page as LandingKey]!.includes(m.id)), org));
    // the questions the search page shows
    extra.push(faqPage(url, l.faq));
  }

  return { '@context': 'https://schema.org', '@graph': [business, website, webpage, ...breadcrumb, ...extra] };
}
