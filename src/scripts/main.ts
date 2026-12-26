// Browser entry: loaded once, then every feature mounts on each page (see core/lifecycle.ts).
// The features of the form, Track and How it works pages are split out (loaded with their page), so
// Home, the landing page of most visits, downloads about half the script.
import { start, type Lazy } from './core/lifecycle';
// read on the first page opened, whichever it is (where the visitor came from)
import './core/source';
import { pointerFeature } from './shell/pointer';
import { headerFeature } from './shell/header';
import './shell/wipe';
import { heroRingFeature } from './pages/hero-ring';
import { heroMarkFeature } from './pages/hero-mark';
import { howScrollFeature } from './pages/how-scroll';
import { faqFeature } from './pages/faq';
import { makeFeature } from './pages/make';
import { makeRowFeature } from './pages/make-row';
import { revealFeature } from './shell/reveal';
import { dotsFeature } from './shell/dots';
import { imagesFeature } from './shell/images';
import { mbarFeature } from './shell/mbar';
import { analyticsFeature } from './shell/analytics';
import { initPrefetch } from './shell/prefetch';
import { ROUTES, type PageKey } from '../data/site';
import { decode } from './core/util';
import { loadWords } from './core/i18n';

const lazy = (name: string, pages: PageKey[], load: () => Promise<unknown>): Lazy => ({ lazy: name, pages, load });

// Links from the single-file prototype (/#how, /#cat-denim) land on the real pages.
const old = decode(location.hash.slice(1));
if (location.pathname === '/' && old) {
  if (Object.hasOwn(ROUTES, old)) location.replace(ROUTES[old as keyof typeof ROUTES]);
  else if (old.startsWith('cat-')) location.replace(`${ROUTES.make}#${old}`);
}

const boot = () => initPrefetch(start([
  pointerFeature,
  headerFeature,
  heroRingFeature,
  heroMarkFeature,
  howScrollFeature,
  faqFeature,
  lazy('demo-order', ['how'], () => import('./pages/demo-order')),
  lazy('garment', ['how'], () => import('./pages/garment')),
  makeFeature,
  makeRowFeature,
  lazy('request', ['start'], () => import('./pages/request')),
  lazy('track', ['track'], () => import('./pages/track')),
  lazy('contact', ['contact'], () => import('./pages/contact')),
  lazy('book', ['book'], () => import('./pages/book')),
  lazy('builder', ['design'], () => import('./pages/builder')),
  lazy('track-demo', ['track'], () => import('./pages/track-demo')),
  revealFeature,
  dotsFeature,
  imagesFeature,
  mbarFeature,
  analyticsFeature,
]));
// the Arabic pages wait for the scripts' Arabic first (a file of its own); if it cannot be fetched they run without it
const words = loadWords();
if (words) words.then(boot, boot); else boot();
