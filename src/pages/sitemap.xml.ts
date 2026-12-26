// The site's pages for search engines (robots.txt points here): every page with a markdown version
// (src/md/registry.ts), so a new page is listed once it has one, less the ones kept out of search (the
// portal's sign-in, PAGES[…].noindex). Each page is listed in both languages, and each says where the other
// one is (hreflang, as in the pages' own heads). Each carries the date its words last changed in git, when git
// can tell (the same date as its markdown version's "Last updated").
import type { APIRoute } from 'astro';
import { PAGES } from '../data/site';
import { inLang, type Lang } from '../i18n/lang';
import { listMarkdownRoutes, updatedIn } from '../md/registry';

const LANGS: Lang[] = ['en', 'ar'];

export const GET: APIRoute = ({ site }) => {
  const pages = listMarkdownRoutes().filter((r) => !PAGES[r.key].noindex);
  const at = (lang: Lang, path: string) => new URL(inLang(lang, path), site).href;
  const url = (lang: Lang, r: (typeof pages)[number]) => {
    const d = updatedIn(lang, r.sources);
    const both = [...LANGS.map((l) => [l, at(l, r.path)]), ['x-default', at('en', r.path)]];
    return `  <url><loc>${at(lang, r.path)}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}${both.map(([l, href]) => `<xhtml:link rel="alternate" hreflang="${l}" href="${href}"/>`).join('')}</url>`;
  };
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${LANGS.flatMap((lang) => pages.map((r) => url(lang, r))).join('\n')}
</urlset>
`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
