// The scripts' words in the page's language. English is written where it is used and needs nothing more; on the
// Arabic pages main.ts waits for the scripts' Arabic (src/i18n/ar-scripts.ts, a file of its own, so an English
// visitor never downloads it) before anything mounts. Changing language loads the page in full, so the language
// never changes under a running script.
import { fill, inLang, langOf } from '../../i18n/lang';

export const lang = langOf(location.pathname);
export const ar = lang === 'ar';

let words: Record<string, string> = {};
/** The Arabic words, once; null in English, where there is nothing to wait for. */
export const loadWords = (): Promise<void> | null => (ar ? import('../../i18n/ar-scripts').then((m) => { words = m.WORDS; }) : null);

/** A text in the page's language, its {blanks} filled. */
export const t = (s: string, vars?: Record<string, string | number>) => fill(ar ? words[s] ?? s : s, vars);
/** How dates are written: the page's language, with the digits the rest of the site uses. */
export const dates = ar ? 'ar-EG-u-nu-latn' : 'en-GB';
/** One of the site's paths in the page's language. */
export const to = (path: string) => inLang(lang, path);
/** What an option stands for (its data-v, the word the server knows), whatever language it is shown in. */
export const val = (o: Element) => (o as HTMLElement).dataset.v ?? o.textContent ?? '';
