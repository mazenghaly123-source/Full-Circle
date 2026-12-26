// The pages' words in their language. English is written in the page itself and is the key; its Arabic is in
// ar.ts (written for the site, not translated line by line). A text with no Arabic stops the build (see
// `arabicComplete` in astro.config.mjs), so a change to an English line can never leave a stale or English
// line on the Arabic page. Pages: const { t, to, ar } = useLang(Astro.url).
import { AR } from './ar';
import { fill, inLang, langOf, type Lang } from './lang';

export type { Lang } from './lang';

/** Texts asked for in Arabic that have none, for the build to report together. */
const missing = ((globalThis as { __noArabic?: Set<string> }).__noArabic ??= new Set<string>());

/** The words of a language: English as written, or its Arabic; {blanks} are filled from `vars`. */
export const words = (lang: Lang) => (s: string, vars?: Record<string, string | number>) => {
  if (lang === 'en') return fill(s, vars);
  if (!Object.hasOwn(AR, s)) missing.add(s);
  return fill(AR[s] ?? s, vars);
};

/** A page's language, its words and its links. */
export function useLang(url: URL) {
  const lang = langOf(url.pathname);
  return { lang, ar: lang === 'ar', t: words(lang), to: (path: string) => inLang(lang, path) };
}
