// Browser entry: loaded once, then every feature mounts on each page (see core/lifecycle.ts).
import { start } from './core/lifecycle';
import { pointerFeature } from './shell/pointer';
import { headerFeature } from './shell/header';
import './shell/wipe';
import { heroRingFeature } from './pages/hero-ring';
import { heroMarkFeature } from './pages/hero-mark';
import { howScrollFeature } from './pages/how-scroll';
import { portalDemoFeature } from './pages/portal-demo';
import { faqFeature } from './pages/faq';
import { demoOrderFeature } from './pages/demo-order';
import { garmentFeature } from './pages/garment';
import { makeFeature } from './pages/make';
import { makeRowFeature } from './pages/make-row';
import { requestFeature } from './pages/request';
import { trackFeature } from './pages/track';
import { contactFeature } from './pages/contact';
import { bookFeature } from './pages/book';
import { builderFeature } from './pages/builder';
import { trackDemoFeature } from './pages/track-demo';
import { spinFeature } from './pages/spin';
import { revealFeature } from './shell/reveal';
import { dotsFeature } from './shell/dots';
import { imagesFeature } from './shell/images';
import { mbarFeature } from './shell/mbar';
import { analyticsFeature } from './shell/analytics';
import { ROUTES } from '../data/site';
import { decode } from './core/util';

// Links from the single-file prototype (/#how, /#cat-denim) land on the real pages.
const old = decode(location.hash.slice(1));
if (location.pathname === '/' && old) {
  if (Object.hasOwn(ROUTES, old)) location.replace(ROUTES[old as keyof typeof ROUTES]);
  else if (old.startsWith('cat-')) location.replace(`${ROUTES.make}#${old}`);
}

start([
  pointerFeature,
  headerFeature,
  heroRingFeature,
  heroMarkFeature,
  howScrollFeature,
  portalDemoFeature,
  faqFeature,
  demoOrderFeature,
  garmentFeature,
  makeFeature,
  makeRowFeature,
  requestFeature,
  trackFeature,
  contactFeature,
  bookFeature,
  builderFeature,
  trackDemoFeature,
  spinFeature,
  revealFeature,
  dotsFeature,
  imagesFeature,
  mbarFeature,
  analyticsFeature,
]);
