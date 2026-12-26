// Page changes that feel instant. Astro fetches a page ahead when a mouse rests on its link or the link
// gets keyboard focus (astro.config.mjs: prefetch). This adds a finger's touch, which phones give instead of
// hover (it comes about 100 ms before the click), and with each of them the page's own split-out script
// (core/lifecycle.ts), so a first visit to a form page does not wait for it after the click.
// Only the site's own pages: never the admin, an API, a file, or another site. Fetching a page's HTML runs
// none of its scripts, so nothing here reaches the backend.
import { prefetch } from 'astro:prefetch';
import { PRIVATE_PATHS, ROUTES } from '../../data/site';
import { englishPath } from '../../i18n/lang';
import { to } from '../core/i18n';

/** The page a link or button leads to on this site, if it is one of its pages. */
function destination(t: EventTarget | null): URL | null {
  const el = t instanceof Element ? t.closest<HTMLElement>('a[href], #mbarGo') : null;
  if (!el) return null;
  // the phone bar's button goes to the request form
  if (el.id === 'mbarGo') return new URL(to(ROUTES.start), location.href);
  const a = el as HTMLAnchorElement;
  if ((a.target && a.target !== '_self') || a.hasAttribute('download') || a.dataset.astroPrefetch === 'false') return null;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin || /\.\w+$/.test(url.pathname) || url.pathname.startsWith('/api/')) return null;
  if (PRIVATE_PATHS.some((p) => url.pathname === p || url.pathname.startsWith(p + '/'))) return null;
  return url;
}

const pageOf = (url: URL) => Object.entries(ROUTES).find(([, path]) => path === englishPath(url.pathname))?.[0];

export function initPrefetch(warm: (page: string) => void) {
  const ahead = (e: Event, html: boolean) => {
    const url = destination(e.target);
    if (!url) return;
    const k = pageOf(url);
    if (k) warm(k);
    if (html) prefetch(url.href);
  };
  // a mouse or keyboard: Astro fetches the HTML itself; here only the page's script
  document.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse') ahead(e, false); }, { passive: true });
  document.addEventListener('focusin', (e) => ahead(e, false));
  // a finger: both (Astro's own touch prefetch is only for slow connections)
  document.addEventListener('touchstart', (e) => ahead(e, true), { passive: true });
}
