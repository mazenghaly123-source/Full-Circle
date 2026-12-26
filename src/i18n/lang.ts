// The site's two languages (Mazen, 26 Dec 2026): English at /, Arabic at /ar, the same pages under the same
// names (/about, /ar/about). A page's language is read from its address, by the pages as they are built and by
// the scripts in the browser. No imports, so either side can take it.

export type Lang = 'en' | 'ar';

/** The language of an address: /ar and everything under it is Arabic. */
export const langOf = (path: string): Lang => (/^\/ar(?=[/.?#]|$)/.test(path) ? 'ar' : 'en');

/** A path of the site in a language: /about → /ar/about, / → /ar. Anything that is not a path is left alone. */
export const inLang = (lang: Lang, path: string) => (lang === 'ar' && path.startsWith('/') ? (path === '/' ? '/ar' : path.startsWith('/#') || path.startsWith('/?') ? `/ar${path.slice(1)}` : `/ar${path}`) : path);

/** The page's English path, whatever language it is shown in: /ar/about → /about. */
export const englishPath = (path: string) => (langOf(path) === 'ar' ? path.replace(/^\/ar/, '') || '/' : path);

/**
 * Fills a text's blanks: fill('From {n} pcs', { n: 60 }). An English word that Arabic says in two ways carries its
 * meaning after "##" ('Length##call' beside a garment's 'Length'); the reader never sees it.
 */
export const fill = (s: string, vars?: Record<string, string | number>) => {
  const said = s.replace(/##\w+$/, '');
  return vars ? said.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : said;
};
