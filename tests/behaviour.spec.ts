// Behaviour of the production build: navigation, motion that carries meaning, the phone
// experience, the demos and the forms. Runs at 1440×900, 390×844 and 375×667.
import { expect, test, type Locator, type Page } from '@playwright/test';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';
import { FOLLOW_UP_KEY, PAGES, isPhone, mockBackend, mockCalendar, mockPortal, postedData, signInPortal, watchErrors } from './helpers';
import { ERRORS, LIMITS, NOTICE } from '../supabase/functions/_shared/forms';
import { BOOKING_NOTICE, BOOK_ERRORS, dayShort } from '../supabase/functions/_shared/booking';
import { DYES, FABRICS, WASHES, isImported } from '../src/data/library';
import { ARCS, FAQ, LANDINGS, MAKE, SERVICES, WA_HELLO } from '../src/data/site';

// Software WebGL in headless Chromium needs seconds to draw the 3D hero mark and blocks the page
// meanwhile, so tests that are not about it get the flat-mark fallback (three.js refuses to load).
test.beforeEach(async ({ page }, info) => {
  // no test reaches the real backend: the forms' functions and Turnstile are stood in for
  await mockBackend(page);
  if (/3D/.test(info.title)) return;
  await page.route(/\/_astro\/three\.module[^/]*\.js$/, (route) => route.fulfill({ body: 'throw new Error("3D off in this test")', contentType: 'text/javascript' }));
});

const scrollToY = (page: Page, y: number) => page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y);

/** Scrolls in steps, so scroll listeners see a real scroll. */
/**
 * Scrolls in steps, each seen by the page as a scroll of its own. A step waits for the frame that
 * reports it: on a busy machine frames come late, and steps taken between two frames reach the page
 * as one scroll event (down 450px and back up 300px reads as a scroll down).
 */
async function scrollBy(page: Page, dy: number, steps = 8) {
  for (let i = 0; i < steps; i++) {
    await page.evaluate((d) => new Promise((done) => { window.scrollBy({ top: d, behavior: 'instant' }); requestAnimationFrame(() => requestAnimationFrame(done)); }), dy / steps);
    await page.waitForTimeout(40);
  }
}

/**
 * Clicks an element once it is still: centred (clear of the phone bar) and done with the motion
 * that scrolling it into view sets off (the reveal rise, the bars sliding). Clicking mid-motion can
 * press one element and release on another, and the click then goes to their shared parent.
 */
async function clickStill(target: Locator) {
  await target.evaluate(async (el) => {
    el.scrollIntoView({ block: 'center', behavior: 'instant' });
    await new Promise((r) => setTimeout(r, 120));
    const finite = document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity);
    await Promise.all(finite.map((a) => a.finished.catch(() => {})));
  });
  await target.click();
}

async function openNav(page: Page, href: string, phone: boolean) {
  if (phone) { await page.locator('#burger').click(); await expect(page.locator('#hdr')).toHaveClass(/open/); await page.locator(`.mmenu a[href="${href}"]`).click(); }
  else await page.locator(`header .nav a[href="${href}"], header a.track-link[href="${href}"]`).first().click();
}

/** Every public page: the prototype's, and those the site has gained since. */
const EVERY = [...PAGES, { key: 'services', route: '/services' }, { key: 'design', route: '/design-your-sample' }, { key: 'fabrics', route: '/fabrics' }, { key: 'book', route: '/book-a-call' }, { key: 'privacy', route: '/privacy' }];

test.describe('every page', () => {
  for (const { key, route } of EVERY) {
    test(`${key}: loads without errors, fonts, or sideways scroll`, async ({ page }) => {
      const errors = watchErrors(page);
      await page.goto(route);
      await page.waitForTimeout(800);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
      const families = await page.evaluate(async () => { await document.fonts.ready; return [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family).join('|'); });
      // the display faces: the logo's face for titles (24 Oct 2026), Saira Condensed for card titles where a page has them
      expect(families).toMatch(/Microgramma D Extended|Saira Condensed/);
      expect(families).toContain('Geist');
      expect(families).toContain('IBM Plex Mono');
      expect(errors).toEqual([]);
    });
  }
});

// The preloads lean on astro.config.mjs recording each file's subset (localWithSubsets): without it Astro
// silently preloads nothing, or every subset again.
test('the first screen preloads its latin faces only', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'the same markup at every size; run once');
  await page.goto('/');
  const preloads = await page.evaluate(() => {
    const faces = [...document.styleSheets].flatMap((s) => [...s.cssRules]).filter((r): r is CSSFontFaceRule => r instanceof CSSFontFaceRule);
    return [...document.querySelectorAll<HTMLLinkElement>('link[rel=preload][as=font]')].map((l) => {
      const face = faces.find((f) => f.style.getPropertyValue('src').includes(new URL(l.href).pathname));
      const range = face?.style.getPropertyValue('unicode-range') ?? '?';
      return `${face?.style.getPropertyValue('font-family').replace(/"/g, '').replace(/-[0-9a-f]{16}$/, '')} ${face?.style.getPropertyValue('font-weight')} ${!range ? 'all' : /U\+0-FF\b|U\+0000-00FF/i.test(range) ? 'latin' : range}`;
    }).sort();
  });
  expect(preloads).toEqual(['Geist 400 latin', 'Geist 500 latin', 'IBM Plex Mono 400 latin', 'Microgramma D Extended 700 all']);
});

test('client-side navigation runs the ring wipe, keeps the shell and updates the page', async ({ page }, info) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await page.evaluate(() => {
    (window as any).__sameDocument = true;
    const t: Record<string, number> = ((window as any).__t = {});
    document.addEventListener('astro:before-preparation', () => { t.start = performance.now(); });
    document.addEventListener('astro:after-swap', () => { t.swap = performance.now(); });
  });
  await openNav(page, '/how-it-works', isPhone(info));
  await expect(page.locator('#wipe')).toHaveClass(/cover/);
  await page.waitForURL('**/how-it-works');
  await expect(page.locator('#wipe')).toHaveClass(/^wipe$/, { timeout: 4000 });
  // the page swaps once the wipe has covered the screen (480ms), as in the prototype
  const t = await page.evaluate(() => (window as any).__t as { start: number; swap: number });
  expect(t.swap - t.start).toBeGreaterThanOrEqual(470);
  expect(t.swap - t.start).toBeLessThan(1200);
  expect(await page.evaluate(() => (window as any).__sameDocument)).toBe(true);
  await expect(page).toHaveTitle('How it works / Design, build, launch / Full Circle');
  await expect(page.locator('#hdr')).not.toHaveClass(/open/);
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('');
  if (!isPhone(info)) await expect(page.locator('header .nav a[href="/how-it-works"]')).toHaveClass(/on/);
  // back button returns home in the same document
  await page.goBack();
  await page.waitForURL((u) => u.pathname === '/');
  await expect(page.locator('.hero')).toBeVisible();
  expect(await page.evaluate(() => (window as any).__sameDocument)).toBe(true);
  expect(errors).toEqual([]);
});

test('a link to the page you are on does nothing, as in the prototype', async ({ page }) => {
  await page.goto('/request-a-sample?product=Denim');
  await scrollToY(page, 600);
  await page.locator('footer a[href="/request-a-sample"]').click();
  await page.waitForTimeout(700);
  await expect(page.locator('#wipe')).toHaveClass(/^wipe$/);
  expect(await page.evaluate(() => Math.round(scrollY))).toBeGreaterThan(400);
});

test('a link to an anchor on another page lands on it', async ({ page }) => {
  await page.goto('/about');
  await page.locator('footer a[href="/contact#faq"]').click();
  await page.waitForURL('**/contact#faq');
  await expect.poll(() => page.evaluate(() => Math.round(document.getElementById('faq')!.getBoundingClientRect().top)), { timeout: 4000 }).toBeLessThan(120);
});

test('header hides on scroll down and comes back on scroll up', async ({ page }) => {
  await page.goto('/about');
  await scrollBy(page, 900);
  await expect(page.locator('#hdr')).toHaveClass(/up/);
  await scrollBy(page, -300);
  await expect(page.locator('#hdr')).not.toHaveClass(/up/);
});

test('phone: full-screen menu opens, closes with Escape, and the bottom bar shows', async ({ page }, info) => {
  test.skip(!isPhone(info), 'phone only');
  await page.goto('/');
  await expect(page.locator('#mbar')).toHaveClass(/show/);
  await page.locator('#burger').click();
  await expect(page.locator('#hdr')).toHaveClass(/open/);
  await expect(page.locator('#burger')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#mbar')).not.toHaveClass(/show/);
  await page.keyboard.press('Escape');
  await expect(page.locator('#hdr')).not.toHaveClass(/open/);
  await expect(page.locator('#mbar')).toHaveClass(/show/);
});

test('phone: the menu offers Request a sample, Book a call and WhatsApp as buttons of the usual size', async ({ page }, info) => {
  test.skip(!isPhone(info), 'phone only');
  await page.goto('/about');
  await page.locator('#burger').click();
  for (const name of ['Request a sample', 'Book a call', 'WhatsApp']) {
    const btn = page.locator('.mmenu .mfoot a', { hasText: name });
    await expect(btn).toBeVisible();
    expect(parseFloat(await btn.evaluate((el) => getComputedStyle(el).fontSize))).toBeLessThanOrEqual(13);
    expect((await btn.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
});

test('tablet: the phone menu\'s buttons are the size they are on phones', async ({ page }, info) => {
  test.skip(isPhone(info), 'a tablet width, set here');
  await page.setViewportSize({ width: 900, height: 1100 });
  await page.goto('/about');
  await page.locator('#burger').click();
  for (const name of ['Request a sample', 'Book a call', 'WhatsApp']) {
    const btn = page.locator('.mmenu .mfoot a', { hasText: name });
    await expect(btn).toBeVisible();
    expect(await btn.evaluate((el) => getComputedStyle(el).fontSize)).toBe('13px');
    expect((await btn.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
});

test('phone: the bottom bar steps aside while a field is typed in', async ({ page }, info) => {
  test.skip(!isPhone(info), 'phone only');
  // on the request, whose bar stays beside its form (Contact's and Track's steps aside for the whole form, below)
  await page.goto('/request-a-sample');
  await expect(page.locator('#mbar')).toHaveClass(/show/);
  const below = () => page.locator('#mbar').evaluate((el) => el.getBoundingClientRect().top >= innerHeight);
  await page.locator('#fBrand').focus();
  await expect(page.locator('#mbar')).toHaveClass(/typing/);
  await expect.poll(below).toBe(true);
  await page.locator('#fBrand').blur();
  await expect(page.locator('#mbar')).not.toHaveClass(/typing/);
  await expect.poll(below).toBe(false);
});

test('phone: the bottom bar comes back on the next page when a field had the focus as the page changed', async ({ page }, info) => {
  test.skip(!isPhone(info), 'phone only');
  await page.goto('/contact');
  await page.locator('#cName').focus();
  await expect(page.locator('#mbar')).toHaveClass(/typing/);
  // as on iOS, where a tapped link takes no focus: the field goes with the old page, and a browser need not
  // send a focusout for a field taken out of the page (none is let through here)
  await page.evaluate(() => {
    addEventListener('focusout', (e) => e.stopImmediatePropagation(), true);
    (document.querySelector('.foot a[href="/about"]') as HTMLElement).click();
  });
  await expect(page).toHaveURL(/\/about$/);
  await expect(page.locator('#mbar')).toHaveClass(/show/);
  await expect(page.locator('#mbar')).not.toHaveClass(/typing/);
});

// 360px is the narrowest common Android width; nothing may stick out past the screen's edge (the body clips
// sideways, so it would be cut off rather than scroll). Runs once, from the 390 project.
test('phone: nothing runs off the side at 360 wide, on any page', async ({ browser }, info) => {
  test.skip(info.project.name !== 'phone-390', 'once, on the phone project');
  test.setTimeout(480_000);
  const ctx = await browser.newContext({ viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  const english = [...EVERY.map((p) => p.route), ...LANDINGS.map((l) => l.path), '/no-such-page'];
  const routes = [...english, ...english.map((p) => (p === '/' ? '/ar' : `/ar${p}`))];
  for (const route of routes) {
    const page = await ctx.newPage();
    await mockBackend(page);
    await page.route(/\/_astro\/three\.module[^/]*\.js$/, (r) => r.fulfill({ body: 'throw new Error("3D off in this test")', contentType: 'text/javascript' }));
    await page.goto(route);
    await page.evaluate(() => document.fonts.ready);
    const out = await page.evaluate(() => {
      const vw = document.documentElement.clientWidth;
      // inside a box that clips or scrolls sideways (a carousel, a photo) is fine; only the body's clip is not
      const held = (el: Element) => { for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) if (/hidden|clip|auto|scroll/.test(getComputedStyle(a).overflowX)) return true; return false; };
      return [...document.querySelectorAll('body *')].filter((el) => {
        const s = getComputedStyle(el), b = el.getBoundingClientRect();
        return s.display !== 'none' && s.position !== 'fixed' && b.width > 0 && (b.right > vw + 1 || b.left < -1) && !held(el);
      }).map((el) => `${el.tagName.toLowerCase()}.${el.getAttribute('class') ?? ''}`);
    });
    expect(out, route).toEqual([]);
    await page.close();
  }
  await ctx.close();
});

test('desktop: the bottom bar stays out of the way', async ({ page }, info) => {
  test.skip(isPhone(info), 'desktop only');
  await page.goto('/');
  await expect(page.locator('#mbar')).toBeHidden();
});

test('home: What we make, the photo you point at grows and the others step back (pointer), the middle card is the big one (phone)', async ({ page }, info) => {
  await page.goto('/');
  const cards = page.locator('#makeGrid .cat');
  await cards.first().scrollIntoViewIfNeeded();
  if (isPhone(info)) {
    await page.locator('#makeGrid').evaluate((r) => { r.scrollLeft = (r.children[2] as HTMLElement).offsetLeft - (r.clientWidth - (r.children[2] as HTMLElement).offsetWidth) / 2; });
    await expect(cards.nth(2)).toHaveClass(/\bon\b/);
    await expect(cards.first()).not.toHaveClass(/\bon\b/);
    expect(Number(await cards.nth(2).evaluate((e) => (e as HTMLElement).style.getPropertyValue('--s')))).toBeGreaterThan(0.99);
    expect(Number(await cards.first().evaluate((e) => (e as HTMLElement).style.getPropertyValue('--s')))).toBeLessThan(0.9);
    return;
  }
  const w = (i: number) => cards.nth(i).evaluate((e) => e.getBoundingClientRect().width);
  const rest = await w(0);
  expect(Math.abs((await w(5)) - rest)).toBeLessThan(2);
  await cards.nth(2).hover();
  await expect.poll(() => w(2), { timeout: 5000 }).toBeGreaterThan(rest * 2);
  await expect.poll(() => w(0), { timeout: 5000 }).toBeLessThan(rest);
  await page.mouse.move(5, 5);
  await expect.poll(() => w(2), { timeout: 5000 }).toBeLessThan(rest * 1.1);
  // a card with keyboard focus is the one open once the mouse leaves the row
  await cards.nth(1).focus();
  await cards.nth(4).hover();
  await expect(cards.nth(4)).toHaveClass(/\bon\b/);
  await page.mouse.move(5, 5);
  await expect(cards.nth(1)).toHaveClass(/\bon\b/);
  await expect(cards.nth(4)).not.toHaveClass(/\bon\b/);
});

test('home: How it works draws the mark arc by arc with scroll and closes it', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const pinned = await page.evaluate(() => getComputedStyle(document.getElementById('howPin')!).position === 'sticky');
  test.skip(!pinned, 'short screens use the click-through fallback');
  const at = (f: number) => page.evaluate((frac) => {
    const t = document.getElementById('howScroll')!, pin = document.getElementById('howPin')!;
    window.scrollTo({ top: t.getBoundingClientRect().top + scrollY + (t.offsetHeight - pin.offsetHeight) * frac, behavior: 'instant' });
  }, f);
  // the ring eases toward the scroll position frame by frame; software rendering in CI is slow
  const slow = { timeout: 20_000 };
  await expect(page.locator('#steps .step')).toHaveCount(3);
  await at(0.5);
  await expect(page.locator('#arcNum')).toHaveText('02 / 03', slow);
  await expect(page.locator('#arcLbl')).toHaveText('Build');
  await expect(page.locator('#steps .step').nth(1)).toHaveClass(/on/);
  // Design is drawn whole, Build half way, Launch not yet
  const drawn = () => page.locator('#h-how mask circle').evaluateAll((cs) => cs.map((c) => parseFloat((c as SVGElement).style.strokeDasharray) || 0));
  await expect.poll(async () => { const [d, b, l] = await drawn(); return d > 200 && b > 50 && b < 230 && l === 0; }, slow).toBe(true);
  // the photo of the part sits behind the mark, and goes when the circle closes
  await expect(page.locator('#howPin .hbgs .bgimg.on')).toHaveAttribute('data-img', 'stage-05', slow);
  await expect(page.locator('#howPin .hbgs .bgimg.on')).toHaveCount(1);
  await at(1);
  await expect(page.locator('#h-how .howring')).toHaveClass(/done/, slow);
  await expect(page.locator('#arcLbl')).toHaveText('Full circle');
});

test('home: 3D mark appears and is kept when you come back', async ({ page }, info) => {
  test.skip(isPhone(info), 'checked once, on desktop');
  test.setTimeout(120_000);
  const errors = watchErrors(page);
  const worker = page.waitForEvent('worker');
  await page.goto('/');
  // the mesh is extruded off the main thread
  expect((await worker).url()).toMatch(/\/_astro\/hero-mesh\.worker[^/]*\.js$/);
  await expect(page.locator('.hero .ringwrap')).toHaveClass(/m3on/, { timeout: 60_000 });
  await page.evaluate(() => { (document.getElementById('mark3') as any).__kept = true; });
  await openNav(page, '/about', false);
  await page.waitForURL('**/about');
  await page.locator('header a.word').click();
  await page.waitForURL((u) => u.pathname === '/');
  await expect(page.locator('.hero .ringwrap')).toHaveClass(/m3on/);
  expect(await page.evaluate(() => (document.getElementById('mark3') as any).__kept)).toBe(true);
  expect(errors).toEqual([]);
});

/** Records every class the hero's ring wrapper takes, from the first one. */
async function recordMarkStates(page: Page) {
  await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => {
    const w = document.querySelector('.hero .ringwrap')!, seen = ((window as any).__marks = [w.className]);
    new MutationObserver(() => seen.push(w.className)).observe(w, { attributes: true, attributeFilter: ['class'] });
  }));
  return () => page.evaluate(() => (window as any).__marks as string[]);
}

test('home: once three.js is in, the 3D mark waits for a slow mesh build instead of falling back', async ({ page }, info) => {
  test.skip(isPhone(info), 'checked once, on desktop');
  test.setTimeout(120_000);
  const states = await recordMarkStates(page);
  // the worker's script arrives only after the 2.6s limit has passed (and the page is free to notice)
  await page.route(/\/_astro\/hero-mesh\.worker[^/]*\.js$/, async (route) => {
    await page.waitForFunction(() => performance.now() > 4000, null, { timeout: 60_000, polling: 100 });
    await route.continue();
  });
  await page.goto('/');
  await expect(page.locator('.hero .ringwrap')).toHaveClass(/m3on/, { timeout: 60_000 });
  // from the moment it started waiting, the flat mark never showed (the wrapper was never without both)
  const seen = await states();
  const from = seen.findIndex((c) => /\bm3wait\b/.test(c));
  expect(from).toBeGreaterThanOrEqual(0);
  expect(seen.slice(from).filter((c) => !/\bm3(wait|on)\b/.test(c))).toEqual([]);
});

/** A screenshot of the element once it has stopped changing (the 3D mark eases toward its tilt). */
async function stillShot(target: Locator) {
  let last = await target.screenshot();
  for (let i = 0; i < 40; i++) {
    await target.page().waitForTimeout(400);
    const next = await target.screenshot();
    if (next.equals(last)) return PNG.sync.read(next);
    last = next;
  }
  throw new Error('the element never stopped changing');
}

/** Share of pixels that differ between two screenshots of the same size. */
const differ = (a: PNG, b: PNG) => pixelmatch(a.data, b.data, undefined, a.width, a.height, { threshold: 0.1 }) / (a.width * a.height);

test('home: on a phone a finger turns the 3D mark sideways, and it settles back when let go', async ({ page, context }, info) => {
  test.skip(info.project.name !== 'phone-390', 'checked once, on a phone');
  test.setTimeout(180_000);
  await page.goto('/');
  await expect(page.locator('.hero .ringwrap')).toHaveClass(/m3on/, { timeout: 90_000 });
  // only the mark: the grain and the lights behind it never stop moving
  await page.addStyleTag({ content: '*{visibility:hidden!important} canvas.mark3{visibility:visible!important}' });
  const mark = page.locator('canvas.mark3');
  const rest = await stillShot(mark);
  const box = (await mark.boundingBox())!;
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  const cdp = await context.newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', dx = 0) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: x + dx, y }] });
  await touch('touchStart');
  for (let dx = 5; dx <= 60; dx += 5) await touch('touchMove', dx);
  const turned = await stillShot(mark);
  // a sideways drag turns the mark (well past a slight tilt) and leaves the page where it was
  expect(differ(rest, turned)).toBeGreaterThan(0.1);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await touch('touchEnd');
  expect(differ(rest, await stillShot(mark))).toBeLessThan(0.005);
});

test('home: if the 3D mesh worker fails, the flat mark draws itself', async ({ page }) => {
  await page.route(/\/_astro\/hero-mesh\.worker[^/]*\.js$/, (route) => route.fulfill({ body: 'throw new Error("mesh worker off in this test")', contentType: 'text/javascript' }));
  await page.goto('/');
  await expect(page.locator('.hero .ringwrap')).not.toHaveClass(/m3wait/, { timeout: 60_000 });
  await expect(page.locator('.hero .ringwrap')).not.toHaveClass(/m3on/);
  await expect(page.locator('.hero svg.heromark')).toBeVisible();
});

test('home: without three.js the flat mark draws itself instead', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.hero .ringwrap')).not.toHaveClass(/m3wait/, { timeout: 5000 });
  await expect(page.locator('.hero svg.heromark')).toBeVisible();
});

test('track: the demo order waits at its sample, and approving it moves it to production', async ({ page }) => {
  await page.goto('/track');
  const demo = page.locator('#tDemo'), stage = (i: number) => page.locator('#dLog li').nth(i);
  await expect(demo.locator('#dNum')).toHaveText('Build');
  await expect(demo.locator('#dSub')).toHaveText('Sample');
  await expect(stage(4)).toHaveClass(/now/);
  // its dates are recent ones, whatever the day
  await expect(stage(0).locator('.td-d')).toHaveText(/^\d{1,2} \w{3}$|^\w{3} \d{1,2}$/);
  // asking for changes says what happens, and moves nothing
  await clickStill(page.locator('#dChanges'));
  await expect(page.locator('#dP')).toHaveText('Here you write what to change, and the sample goes back to the table.');
  await expect(stage(4)).toHaveClass(/now/);
  await clickStill(page.locator('#dApprove'));
  await expect(page.locator('#dH')).toHaveText('Approved. Bulk is cut against it.');
  await expect(page.locator('#dH')).toBeFocused();
  await expect(page.locator('#dSub')).toHaveText('Production');
  await expect(stage(4).locator('.st')).toHaveText('Approved');
  await expect(stage(5)).toHaveClass(/now/);
  await expect(page.locator('#dBtns')).toBeHidden();
});

test('how it works: where you are on the circle opens the page that starts it there', async ({ page }) => {
  await page.goto('/how-it-works');
  const doors = page.locator('.door');
  await expect(doors.locator('b')).toHaveText(['I have an idea.', 'I have a sample or a tech pack.', 'I have the product.']);
  expect(await doors.evaluateAll((els) => els.map((e) => e.getAttribute('href')))).toEqual(['/design-your-sample', '/request-a-sample', '/book-a-call']);
  // or the demo order, further down
  await clickStill(page.locator('.door-or a'));
  await expect.poll(() => page.evaluate(() => Math.round(document.getElementById('yo')!.getBoundingClientRect().top)), { timeout: 6000 }).toBeLessThan(120);
});

test('home: Design your sample opens on the piece you pick', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.dysband-pcs a')).toHaveCount(5);
  await clickStill(page.locator('.dysband-pcs a', { hasText: 'Hoodie' }));
  await page.waitForURL('**/design-your-sample?piece=hoodie');
  await expect(page.locator('[data-piece="hoodie"]')).toHaveAttribute('aria-pressed', 'true');
});

test('fabrics: every swatch is a picture that loads, and a fabric opens the builder on its piece', async ({ page }) => {
  await page.goto('/fabrics');
  await expect(page.locator('.fab-c')).toHaveCount(FABRICS.length);
  await expect(page.locator('.fab-sw .imp')).toHaveCount(FABRICS.filter((f) => isImported(f.n)).length);
  await expect(page.locator('#washes li')).toHaveCount(WASHES.length + DYES.length);
  // all of them, the ones further down too
  await page.evaluate(() => document.querySelectorAll('img').forEach((i) => { i.loading = 'eager'; }));
  await expect.poll(() => page.evaluate(() => [...document.querySelectorAll<HTMLImageElement>('.lib img')].filter((i) => !i.naturalWidth).map((i) => i.src))).toEqual([]);
  await clickStill(page.locator('.fab-c', { hasText: 'Pique' }).locator('a'));
  await page.waitForURL('**/design-your-sample?piece=polo');
  await expect(page.locator('[data-piece="polo"]')).toHaveAttribute('aria-pressed', 'true');
});

test('how it works: the sample gate holds production until you approve', async ({ page }, info) => {
  await page.goto('/how-it-works');
  // production sits a little above the line that picks the current station (the count-up runs only
  // there); aligned to the top, a short station on a phone could hand over to QC
  await page.locator('.yo-st[data-i="6"]').evaluate((el) => scrollTo({ top: scrollY + el.getBoundingClientRect().top - innerHeight * 0.4, behavior: 'instant' }));
  await scrollBy(page, 60, 2);
  await expect(page.locator('#toast')).toHaveText('Production is waiting on your approval');
  // the order waits at the sample: Build is the part it is in, and the sample its current step
  await expect(page.locator('#yoRail > button').nth(1)).toHaveClass(/here/);
  await expect(page.locator('#yoSegs i').nth(5)).toHaveClass('cur');
  await expect(page.locator('#yoStage')).toHaveText('Build / Sample (waiting)');
  await expect(page.locator('#yoPiece')).toHaveClass(/locked/);
  await expect(page.locator('#yoGate')).toBeVisible();
  await expect(page.locator('#yoNext')).toHaveText('Approve sample 03');
  await expect(page.locator('#yoTicket')).toHaveClass(/show/);
  if (isPhone(info)) await expect(page.locator('#mbar')).not.toHaveClass(/show/);
  await page.locator('[data-yoapprove]').click();
  await expect(page.locator('#yoGate')).toBeHidden();
  await expect(page.locator('#yoStage')).toHaveText('Build / Production');
  await expect(page.locator('#yoSegs i').nth(6)).toHaveClass('cur');
  await expect(page.locator('#yoUnits')).toHaveText('300', { timeout: 5000 });
});

test('how it works: the order goes full circle and the arcs close into the mark', async ({ page }) => {
  await page.goto('/how-it-works');
  await page.locator('[data-yopath="Starting"]').click();
  await expect(page.locator('#yoKit')).not.toHaveClass(/off/);
  // the order rides the arcs: some of Design is drawn at the start, none of Build or Launch
  const drawn = () => page.locator('#yoMark mask circle').evaluateAll((cs) => cs.map((c) => parseFloat(c.getAttribute('stroke-dasharray')!)));
  await expect.poll(async () => (await drawn()).map((d) => d > 0)).toEqual([true, false, false]);
  await page.locator('#yoLaunch .opt', { hasText: 'Ad creatives' }).click();
  // past the gate without approving, the circle does not close
  await page.locator('.yo-st[data-i="10"]').scrollIntoViewIfNeeded();
  await expect(page.locator('#yoStage')).toHaveText('Build / Sample (waiting)');
  await expect(page.locator('#yoMark')).not.toHaveClass(/done/);
  await page.locator('#yoReal').evaluate(() => document.querySelector<HTMLElement>('[data-yoapprove]')!.click());
  await expect(page.locator('#yoMark')).toHaveClass(/done/);
  await expect(page.locator('#yoStage')).toHaveText('Full circle');
  await expect(page.locator('#yoNext')).toHaveText('Send the request');
  await expect.poll(drawn, { timeout: 10_000 }).toEqual([219, 273, 265]);
  await expect(page.locator('#yoReceipt')).toContainText('Designed with us');
  await expect(page.locator('#yoReceipt')).toContainText('Product photos');
  await expect(page.locator('#yoReceipt')).not.toContainText('Ad creatives');
});

test('how it works on a phone: the ring shrinks into a slim strip, never over the steps', async ({ page }, info) => {
  test.skip(!isPhone(info), 'phones only');
  await page.goto('/how-it-works');
  const at = () => page.evaluate(() => {
    const ring = document.getElementById('yoInst')!.getBoundingClientRect(), strip = document.querySelector('.yo-viz')!.getBoundingClientRect();
    const first = document.querySelector('.yo-stations')!.firstElementChild!.getBoundingClientRect();
    return { ring, strip, first: first.top, vh: innerHeight };
  });
  const top = await page.evaluate(() => document.getElementById('yo')!.getBoundingClientRect().top + scrollY);
  // big under the strip as the section comes in, then smaller step by step as the first step comes up
  const widths: number[] = [];
  for (let y = top - 200; y <= top + 700; y += 25) {
    await scrollToY(page, y);
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const m = await at();
    expect(m.ring.bottom).toBeLessThanOrEqual(Math.max(m.first, m.strip.bottom) + 1);
    widths.push(m.ring.width);
  }
  expect(widths[0]).toBeGreaterThan(200);
  expect(widths.every((w, i) => i === 0 || w <= widths[i - 1] + 0.5)).toBe(true);
  // in its place: inside the strip, a quarter of the screen at most, beside the current step
  const m = await at();
  expect(m.strip.height).toBeLessThanOrEqual(m.vh * 0.25);
  expect(m.ring.top).toBeGreaterThanOrEqual(m.strip.top);
  expect(m.ring.bottom).toBeLessThanOrEqual(m.strip.bottom);
  await expect(page.locator('#yoNow')).toBeVisible();
  await expect(page.locator('#yoNow')).toContainText('Design');
});

test('how it works: the garment is the product picked, in the fabric picked; it turns toward the pointer (a finger drags it)', async ({ page }, info) => {
  await page.goto('/how-it-works');
  const piece = page.locator('#yoPiece'), cv = piece.locator('canvas'), side = () => cv.getAttribute('data-side').then(Number);
  await expect(piece).toHaveAttribute('data-g', 'jeans');
  for (const [label, key, fab] of [['Hoodies', 'hoodie', 'fleece'], ['Jackets', 'jacket', 'twill'], ['Tees', 'tee', 'jersey']]) {
    await page.locator('#yoProducts .opt', { hasText: label }).click();
    await expect(piece).toHaveAttribute('data-g', key);
    // a product starts on its own fabric
    await expect(page.locator(`#yoFabrics [data-fab="${fab}"]`)).toHaveAttribute('aria-pressed', 'true');
    await expect(piece).toHaveAttribute('data-fab', fab);
  }
  await page.locator('.yo-inst').scrollIntoViewIfNeeded();
  if (!isPhone(info)) await page.mouse.move(2, 2); // the pointer off the figure, which then rests
  // the photos are asked for as the ring comes near; at rest it stands a little to its side
  await expect(piece).toHaveClass(/\bon\b/, { timeout: 30_000 });
  await expect.poll(side, { timeout: 10_000 }).toBe(1);
  const box = (await page.locator('.yo-inst').boundingBox())!;
  if (isPhone(info)) {
    const cdp = await page.context().newCDPSession(page);
    const at = (x: number) => [{ x, y: box.y + box.height / 2 }];
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(box.x + box.width * 0.35) });
    for (let k = 1; k <= 6; k++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(box.x + box.width * (0.35 + k * 0.05)) });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  } else await page.mouse.move(box.x + box.width * 0.95, box.y + box.height * 0.5);
  await expect.poll(side).not.toBe(1);
  // the turn sticks after the finger lifts; a mouse leaving lets it settle back
  if (isPhone(info)) { await page.waitForTimeout(1500); expect(await side()).not.toBe(1); }
  else { await page.mouse.move(2, 2); await expect.poll(side, { timeout: 10_000 }).toBe(1); }
});

test('how it works: your demo choices carry over to the sample request', async ({ page }) => {
  await page.goto('/how-it-works');
  await page.locator('[data-yopath="Scaling"]').click();
  await page.locator('#yoProducts .opt', { hasText: 'Jackets' }).click();
  // get there first (passing the gate shows its own toast), then ask for the real request
  await page.locator('#yoReal').scrollIntoViewIfNeeded();
  await page.waitForTimeout(600);
  await page.locator('#yoReal').click();
  await page.waitForURL((u) => u.pathname === '/request-a-sample');
  await expect(page.locator('.q[data-k="path"] .opt', { hasText: 'Scaling' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.q[data-k="product"] .opt', { hasText: 'Jackets' })).toHaveAttribute('aria-pressed', 'true');
  // the demo's launch picks become question 05 (a Scaling brand brings its own branding)
  await expect(page.locator('#opts-also .opt[aria-pressed="true"]')).toHaveText(['Product photos', 'Ad creatives']);
  await expect(page.locator('#toast')).toHaveText('Your choices are carried over');
});

test('request a sample: back and forward keep a pick changed after arriving', async ({ page }, info) => {
  await page.goto('/what-we-make');
  await clickStill(page.locator('#cat-hoodies a', { hasText: 'Request a sample' }));
  await page.waitForURL((u) => u.pathname === '/request-a-sample');
  await expect(page.locator('.q[data-k="product"] .opt', { hasText: 'Hoodies' })).toHaveAttribute('aria-pressed', 'true');
  await clickStill(page.locator('.q[data-k="product"] .opt', { hasText: 'Tees' }));
  await expect(page.locator('.q[data-k="product"] .opt', { hasText: 'Tees' })).toHaveAttribute('aria-pressed', 'true');
  await openNav(page, '/about', isPhone(info));
  await page.waitForURL('**/about');
  await page.goBack();
  await page.waitForURL((u) => u.pathname === '/request-a-sample');
  await expect(page.locator('.q[data-k="product"] .opt', { hasText: 'Tees' })).toHaveAttribute('aria-pressed', 'true');
});

test('services and what we make: a category starts the request with its product picked', async ({ page }) => {
  await page.goto('/services');
  await clickStill(page.locator('#cat-hoodies .mfoot a').first());
  await page.waitForURL((u) => u.pathname === '/request-a-sample');
  await expect(page.locator('.q[data-k="product"] .opt', { hasText: 'Hoodies' })).toHaveAttribute('aria-pressed', 'true');
  await page.goto('/what-we-make');
  await page.locator('#cat-denim a', { hasText: 'Request a sample' }).click();
  await page.waitForURL((u) => u.pathname === '/request-a-sample');
  await expect(page.locator('.q[data-k="product"] .opt', { hasText: 'Denim' })).toHaveAttribute('aria-pressed', 'true');
});

test('what we make: category buttons jump to their panel', async ({ page }) => {
  await page.goto('/what-we-make');
  await page.locator('#catNav [data-cat="knit"]').click();
  await expect.poll(() => page.evaluate(() => Math.round(document.getElementById('cat-knit')!.getBoundingClientRect().top)), { timeout: 4000 }).toBeLessThan(140);
});

test('request a sample: checks, counts picks, and confirms with a code', async ({ page }, info) => {
  await page.goto('/request-a-sample');
  if (isPhone(info)) await expect(page.locator('#mbarGo')).toHaveText('Continue / 0 of 4 picked');
  await page.locator('#send').click();
  await expect(page.locator('#err')).toHaveText('Pick the brand stage and a product');
  // denim starts at 150 per colour: a quantity of 60–150 picked first is dropped, and the option is off with a note
  await clickStill(page.locator('.q[data-k="qty"] .opt', { hasText: '60–150' }));
  await clickStill(page.locator('.q[data-k="product"] .opt', { hasText: 'Denim' }));
  await expect(page.locator('.q[data-k="qty"] .opt', { hasText: '60–150' })).toBeDisabled();
  await expect(page.locator('.q[data-k="qty"] .opt', { hasText: '60–150' })).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#qtyWarn')).toHaveText('Denim starts at 150 pieces per colour.');
  await expect(page.locator('#qtyWarn')).toBeVisible();
  await clickStill(page.locator('.q[data-k="product"] .opt', { hasText: 'Tees' }));
  await expect(page.locator('.q[data-k="qty"] .opt', { hasText: '60–150' })).toBeEnabled();
  await expect(page.locator('#qtyWarn')).toBeHidden();
  for (const [k, v] of [['path', 'Starting'], ['product', 'Denim'], ['qty', '150–500'], ['have', 'A sketch']]) await clickStill(page.locator(`.q[data-k="${k}"] .opt`, { hasText: v }));
  await expect(page.locator('#meter i.on')).toHaveCount(4);
  if (isPhone(info)) await expect(page.locator('#mbarGo')).toHaveText('Add your details');
  await page.locator('#send').click();
  // the brand name is optional: what is missing is the contact
  await expect(page.locator('#err')).toHaveText(ERRORS.contact);
  await page.locator('#fBrand').fill('Acme Studio');
  await page.locator('#fContact').fill('hello@acme.test');
  // clicked once still: a scroll after sending hides the phone bar
  await clickStill(page.locator('#send'));
  await expect(page.locator('.sent-box')).toBeVisible();
  await expect(page.locator('#sentCode')).toHaveText(/^FC-\d{4}$/);
  // sent by email, it can be followed on Track from today
  await expect(page.locator('#sentTrack')).toBeVisible();
  await expect(page.locator('#sentTrack')).toHaveAttribute('href', '/track');
  if (isPhone(info)) {
    // the bar reads "Request sent" until the next scroll, then slides away
    await expect(page.locator('#mbarGo')).toHaveText('Request sent');
    await expect(page.locator('#mbar')).toHaveClass(/show/);
    await scrollBy(page, 120, 3);
    await expect(page.locator('#mbar')).not.toHaveClass(/show/);
  }
});

test('request a sample: an email or number typed wrong is said when the field is left, and the line goes once it is fixed', async ({ page }) => {
  await page.goto('/request-a-sample');
  const reach = page.locator('#fContact');
  // left empty: nothing said yet
  await reach.focus();
  await page.locator('#fNote').focus();
  await expect(page.locator('#err')).toHaveText('');
  await reach.fill('sara@kind');
  await page.locator('#fNote').focus();
  await expect(page.locator('#err')).toHaveText('Check the email or WhatsApp number');
  await expect(reach).toHaveAttribute('aria-invalid', 'true');
  await expect(reach).toHaveAttribute('aria-describedby', 'err');
  // the focus stays where the visitor went
  await expect(page.locator('#fNote')).toBeFocused();
  await reach.fill('sara@kind.studio');
  await expect(page.locator('#err')).toHaveText('');
  await expect(reach).not.toHaveAttribute('aria-invalid', /./);
  // a number is fine too
  await reach.fill('0101 143 5406');
  await page.locator('#fBrand').focus();
  await expect(page.locator('#err')).toHaveText('');
});

test('request a sample: only real options are taken from the link', async ({ page }) => {
  let dialog = false;
  page.on('dialog', (d) => { dialog = true; d.dismiss(); });
  await page.goto('/request-a-sample?product=%3Cimg%20src%3Dx%20onerror%3D%22alert(1)%22%3E&path=Martian&also=%3Cb%3Ex%3C%2Fb%3E');
  await page.waitForTimeout(800);
  expect(dialog).toBe(false);
  // the four picks and question 05 stay empty
  await expect(page.locator('#srows .srow .empty')).toHaveCount(5);
  await expect(page.locator('#srows img')).toHaveCount(0);
  await page.goto('/request-a-sample?path=Scaling&product=Knitwear&also=Ad%20creatives,Logo,Branding');
  await expect(page.locator('#srows')).toContainText('Scaling');
  await expect(page.locator('#srows')).toContainText('Knitwear');
  await expect(page.locator('#srows')).toContainText('Branding + Ad creatives');
});

test('request a sample: picks and typing survive a trip to another page', async ({ page }, info) => {
  await page.goto('/request-a-sample');
  await page.locator('.q[data-k="path"] .opt', { hasText: 'Starting' }).click();
  await page.locator('#fBrand').fill('Acme Studio');
  await openNav(page, '/about', isPhone(info));
  await page.waitForURL('**/about');
  if (isPhone(info)) await page.locator('#mbarGo').click(); else await page.locator('header .hdr-r a.btn-red').click();
  await page.waitForURL((u) => u.pathname === '/request-a-sample');
  await expect(page.locator('.q[data-k="path"] .opt', { hasText: 'Starting' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#fBrand')).toHaveValue('Acme Studio');
});

test('track: sign-in by code, order view and approval', async ({ page }) => {
  const { calls } = await mockPortal(page);
  await page.goto('/track');
  await page.locator('#tSendCode').click();
  await expect(page.locator('#tErr')).toHaveText('Add the email or WhatsApp number on your order');
  await page.locator('#tId').fill('Laila@Demo.test');
  await page.locator('#tSendCode').click();
  await expect(page.locator('#tLoginH')).toHaveText('Enter the code');
  // the code goes to existing people only, and the page does not say whether the email is known
  expect(calls.find((c) => c.fn === 'auth/otp')!.body).toMatchObject({ email: 'laila@demo.test', create_user: false });
  await page.locator('#tCode').fill('12345');
  await page.locator('#tVerify').click();
  await expect(page.locator('#tErr')).toHaveText('Enter the 6 digits from the message');
  await page.locator('#tCode').fill('000000');
  await page.locator('#tVerify').click();
  await expect(page.locator('#tErr')).toHaveText('That code is wrong or has expired. Check it, or send a new one');
  await page.locator('#tCode').fill('123456');
  await page.locator('#tVerify').click();
  await expect(page.locator('#tOrders')).toBeVisible();
  await expect(page.locator('#tWho')).toHaveText('Signed in / Demo Studio');
  await expect(page.locator('#tList .ord')).toHaveCount(3);
  await expect(page.locator('#tList .ord').first()).toContainText('Approve sample 03');
  await page.locator('#tList .ord').first().click();
  await expect(page.locator('#tTitle')).toHaveText('FC-2418.');
  await expect(page.locator('#oPhotos .ph')).toHaveCount(3);
  await expect(page.locator('#oPhotos img.ok')).toHaveCount(3);
  await page.locator('#oApprove').click();
  await expect(page.locator('#oDecision')).toHaveClass(/done/);
  expect(calls.find((c) => c.fn === 'approve_decision')!.body).toEqual({ p_decision: 11 });
  await expect(page.locator('#oDecT')).toHaveText('Approved');
  // approving does not move the stage: staff do (docs/adr/0005)
  await expect(page.locator('#oNum')).toHaveText('Build');
  await expect(page.locator('#oSub')).toHaveText('Sample');
  await page.locator('.tabs2 [data-tab="log"]').click();
  await expect(page.locator('#oLog tr').first()).toContainText('Approve sample 03 / approved');
  await expect(page.locator('#oLog tr').first()).toContainText('You');
  await page.locator('#tAll').click();
  await expect(page.locator('#tList .ord').first()).toContainText('Approved / waiting on us');
});

test('track: a brand that sent a request by email follows it there before it becomes an order', async ({ page }) => {
  await mockPortal(page, { requests: [
    { code: 'FC-2510', product: 'Denim', status: 'new', created_at: '2026-10-27T09:00:00Z' },
    { code: 'FC-2509', product: 'Hoodies', status: 'replied', created_at: '2026-10-25T09:00:00Z' },
  ] });
  await page.goto('/track');
  await expect(page.locator('#tLead')).toHaveText('Sign in with the email or WhatsApp on your order, or the email on your request.');
  await signInPortal(page);
  await expect(page.locator('#tList .ord')).toHaveCount(5);
  const req = page.locator('#tList .ord.req');
  await expect(req).toHaveCount(2);
  await expect(req.first()).toContainText('FC-2510');
  await expect(req.first()).toContainText('Sent 27 Oct');
  await expect(req.first()).toContainText('Received / we reply quickly');
  await expect(req.nth(1)).toContainText('In talks / first call');
  // a request is not a link: the list stays
  await req.first().click();
  await expect(page.locator('#tOrders')).toBeVisible();
  await page.locator('#tList .ord[data-o]').first().click();
  await expect(page.locator('#tTitle')).toHaveText('FC-2418.');
});

test('track: a session is kept, order updates on WhatsApp can be turned on, and sign-out ends it', async ({ page }) => {
  const { calls } = await mockPortal(page);
  await page.goto('/track');
  await signInPortal(page);
  await page.reload();
  await expect(page.locator('#tList .ord')).toHaveCount(3);
  await page.locator('#tUpdates').check();
  await expect.poll(() => calls.find((c) => c.fn === 'set_updates_consent')?.body).toEqual({ p_channel: 'whatsapp', p_opted_in: true, p_wording: NOTICE.whatsappUpdates, p_version: NOTICE.version });
  await page.locator('#tOut').click();
  await expect(page.locator('#tLogin')).toBeVisible();
  await page.reload();
  await expect(page.locator('#tLogin')).toBeVisible();
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
});

test('track: a session that ends while turning on WhatsApp updates leaves the box usable after signing in again', async ({ page }) => {
  await mockPortal(page);
  let refuse = true;
  await page.route(/\/rest\/v1\/rpc\/set_updates_consent$/, (route) => (refuse ? route.fulfill({ status: 401, json: { message: 'JWT expired' } }) : route.fallback()));
  await page.goto('/track');
  await signInPortal(page);
  await page.locator('#tUpdates').check();
  await expect(page.locator('#tErr')).toHaveText('You were signed out. Sign in again');
  refuse = false;
  await signInPortal(page);
  await expect(page.locator('#tUpdates')).toBeEnabled();
  await expect(page.locator('#tUpdates')).not.toBeChecked();
});

test('track: orders that cannot be loaded say so and can be tried again; an account with none says that', async ({ page }, info) => {
  await mockPortal(page);
  let down = true, none = false;
  await page.route(/\/rest\/v1\/orders\?/, (route) => (down ? route.fulfill({ status: 503, json: {} }) : none ? route.fulfill({ json: [] }) : route.fallback()));
  const signIn = async () => {
    await page.locator('#tId').fill('laila@demo.test');
    await page.locator('#tSendCode').click();
    await page.locator('#tCode').fill('123456');
    await page.locator('#tVerify').click();
  };
  await page.goto('/track');
  await signIn();
  // never "Loading" for good: the list says it could not, with a way to try again
  await expect(page.locator('#tList')).toContainText('Could not load your orders.');
  // a text link to look at, with a 44px touch area around it on phones
  const retry = page.locator('#tRetry');
  expect((await retry.boundingBox())!.height).toBeLessThan(30);
  if (isPhone(info)) expect(await retry.evaluate((el) => getComputedStyle(el, '::after').height)).toBe('44px');
  down = false;
  await page.locator('#tRetry').click();
  await expect(page.locator('#tList .ord')).toHaveCount(3);
  none = true;
  await page.locator('#tOut').click();
  await signIn();
  await expect(page.locator('#tList')).toHaveText('No orders on this account yet. Once we start one, it shows here.');
});

test('track: a WhatsApp number asks for its code on WhatsApp, and says so when that is not switched on or does not go', async ({ page }) => {
  await mockPortal(page);
  // this route comes after mockPortal's, so it answers every code request: it keeps what was asked
  const asked: Record<string, unknown>[] = [];
  await page.route(/\/auth\/v1\/otp$/, (route) => {
    asked.push(route.request().postDataJSON());
    return route.fulfill(asked.length === 1
      ? { status: 400, json: { code: 400, error_code: 'phone_provider_disabled', msg: 'Unsupported phone provider' } }
      : { status: 422, json: { code: 422, msg: 'whatsapp_send_failed: WhatsApp did not take the message' } });
  });
  await page.goto('/track');
  await page.locator('#tId').fill('0101 143 5406');
  await page.locator('#tSendCode').click();
  await expect(page.locator('#tErr')).toHaveText('Codes on WhatsApp are not switched on yet. Use the email on your order');
  expect(asked).toHaveLength(1);
  expect(asked[0]).toMatchObject({ phone: '+201011435406', channel: 'whatsapp', create_user: false });
  // switched on, but WhatsApp would not take it (the send-sms function's answer, through Auth)
  await page.locator('#tSendCode').click();
  await expect(page.locator('#tErr')).toHaveText('Could not send a code on WhatsApp. Check the number, or use the email on your order');
  // too short to be a number: nothing is asked
  await page.locator('#tId').fill('5406');
  await page.locator('#tSendCode').click();
  await expect(page.locator('#tErr')).toHaveText('Add the email or WhatsApp number on your order');
  expect(asked).toHaveLength(2);
});

test('track: the code can be sent again after a minute, and WhatsApp is there for trouble', async ({ page }) => {
  const { calls } = await mockPortal(page);
  const codes = () => calls.filter((c) => c.fn === 'auth/otp');
  await page.clock.install();
  await page.goto('/track');
  await page.locator('#tId').fill('laila@demo.test');
  await page.locator('#tSendCode').click();
  await expect(page.locator('#tLoginH')).toHaveText('Enter the code');
  const resend = page.locator('#tResend');
  await expect(resend).toBeDisabled();
  await expect(resend).toHaveText(/^Resend code in \d+s$/);
  const help = page.locator('#tHelp');
  await expect(help).toBeVisible();
  await expect(help).toHaveAttribute('target', '_blank');
  expect(decodeURIComponent((await help.getAttribute('href'))!.split('text=')[1])).toBe('أهلاً Full Circle، مش عارف أدخل على صفحة متابعة الطلب (laila@demo.test).');
  // the clock jumps a minute on (setSystemTime, not fastForward, whose jump a busy machine can lose)
  await page.clock.setSystemTime(Date.now() + 61_000);
  await expect(resend).toHaveText('Resend code');
  await expect(resend).toBeEnabled();
  await page.locator('#tCode').fill('12');
  await resend.click();
  await expect.poll(() => codes().length).toBe(2);
  expect(codes()[1].body).toMatchObject({ email: 'laila@demo.test', create_user: false });
  await expect(page.locator('#tCode')).toBeFocused();
  await expect(page.locator('#tCode')).toHaveValue('');
  await expect(resend).toBeDisabled();
  // the new code signs in
  await page.locator('#tCode').fill('123456');
  await page.locator('#tVerify').click();
  await expect(page.locator('#tOrders')).toBeVisible();
});

test.describe('track, from New York', () => {
  test.use({ timezoneId: 'America/New_York' });
  test('track: the log reads in Cairo time, wherever the client is', async ({ page }) => {
    await mockPortal(page);
    await page.goto('/track');
    await signInPortal(page);
    await page.locator('#tList .ord').first().click();
    await page.locator('.tabs2 [data-tab="log"]').click();
    await expect(page.locator('.log2 thead th').first()).toHaveText('Cairo time');
    // the first entry, 2 October at 10:00 UTC: 13:00 in Cairo (summer time), 06:00 in New York
    await expect(page.locator('#oLog tr').last().locator('td').first()).toHaveText('02 Oct 13:00');
  });
});

test('contact: an email or number typed wrong is said when the field is left, and the line goes once it is fixed', async ({ page }) => {
  await page.goto('/contact');
  const reach = page.locator('#cReach');
  // left empty: nothing said yet
  await reach.focus();
  await page.locator('#cMsg').focus();
  await expect(page.locator('#cErr')).toHaveText('');
  await reach.fill('sara@kind');
  await page.locator('#cMsg').focus();
  await expect(page.locator('#cErr')).toHaveText('Check the email or WhatsApp number');
  await expect(reach).toHaveAttribute('aria-invalid', 'true');
  await expect(reach).toHaveAttribute('aria-describedby', 'cErr');
  // the focus stays where the visitor went
  await expect(page.locator('#cMsg')).toBeFocused();
  await reach.fill('sara@kind.studio');
  await expect(page.locator('#cErr')).toHaveText('');
  await expect(reach).not.toHaveAttribute('aria-invalid', /./);
  // a number is fine too
  await reach.fill('0101 143 5406');
  await page.locator('#cName').focus();
  await expect(page.locator('#cErr')).toHaveText('');
});

test('contact: copy, and the form checks before sending', async ({ page }) => {
  await page.goto('/contact');
  await page.locator('#cForm button[type=submit]').click();
  await expect(page.locator('#cErr')).toHaveText('Fill in your name, contact and message');
  await page.locator('#cName').fill('Sara');
  await page.locator('#cReach').fill('+20 100 000 0000');
  await page.locator('#cMsg').fill('Hello');
  await page.locator('#cForm button[type=submit]').click();
  await expect(page.locator('#cDone')).toBeVisible();
  await expect(page.locator('#cForm')).toBeHidden();
});

test('phone bar: Book a call counts its own picks, and a form on the screen sends the bar aside', async ({ page }, info) => {
  test.skip(!isPhone(info), 'the bar is the phone layout');
  await mockCalendar(page);
  const go = page.locator('#mbarGo'), bar = page.locator('#mbar');
  await page.goto('/book-a-call');
  // the first free day comes picked: how and the time are left
  await expect(go).toHaveText('Book it / 1 of 3 picked');
  await expect(bar).toHaveClass(/show/);
  await go.click();
  await expect(page.locator('#bookKinds')).toBeInViewport();
  await page.locator('#bookKinds [data-kind="phone"] .cal-go').click();
  await expect(go).toHaveText('Book it / 2 of 3 picked');
  await page.locator('#bkTimes .opt').nth(1).click();
  await expect(go).toHaveText('Add your details');
  // the bar takes you to the details, then steps aside while they are on the screen (a tall phone may show them
  // already, once the time is picked: from the top of the page it is always there)
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await expect(bar).toHaveClass(/show/);
  await go.click();
  await expect(page.locator('#bName')).toBeFocused();
  await expect(bar).not.toHaveClass(/show/);
  // Contact and Track: the same for their forms
  for (const [route, form] of [['/contact', '#cForm'], ['/track', '#tLogin']]) {
    await page.goto(route);
    await page.locator(form).scrollIntoViewIfNeeded();
    await scrollBy(page, 10, 1);
    await expect(bar).not.toHaveClass(/show/);
    await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
    await expect(bar).toHaveClass(/show/);
  }
});

test('book a call: at the floor, by phone or online, from the Home hero, the header and Contact', async ({ page }, info) => {
  // the calendar is not linked yet: each kind books on WhatsApp
  await mockCalendar(page, { calendar: false });
  await page.goto('/');
  await page.locator('.hero .cta a', { hasText: 'Book a call' }).click();
  await page.waitForURL('**/book-a-call');
  await expect(page.locator('h1')).toHaveText('Book a call.');
  if (!isPhone(info)) await expect(page.locator('header a.book-link')).toHaveClass(/on/);
  const kinds = page.locator('#bookKinds a[data-book]');
  await expect(kinds).toHaveText(['Book a visit', 'Book a call', 'Book a meeting']);
  for (const [i, ask] of [[0, 'زيارة للمصنع'], [1, 'مكالمة تليفون'], [2, 'ميتينج أونلاين']] as const) {
    const href = (await kinds.nth(i).getAttribute('href'))!;
    expect(href.startsWith('https://wa.me/201011435406?text=')).toBe(true);
    expect(decodeURIComponent(href.split('text=')[1])).toBe(`${WA_HELLO} وعايز أحجز ${ask} (نص ساعة). البراند: `);
    await expect(kinds.nth(i)).toHaveAttribute('target', '_blank');
  }
  await expect(page.locator('.book-how')).toHaveText('You pick the time with us on WhatsApp.');
  await expect(page.locator('#bookCal')).toBeHidden();
  await openNav(page, '/contact', isPhone(info));
  await page.waitForURL('**/contact');
  await expect(page.locator('.ccards a[href="/book-a-call"]').first()).toBeVisible();
  // the phone menu and the footer list it too
  await expect(page.locator('.mmenu a[href="/book-a-call"]')).toHaveCount(1);
  await expect(page.locator('footer a[href="/book-a-call"]')).toHaveCount(1);
});

/** Waits until the page stops scrolling (an error line may bring its picks into view). */
const settled = (page: Page) => page.waitForFunction(() => new Promise<boolean>((done) => {
  const y = scrollY; setTimeout(() => done(scrollY === y), 150);
}));

test('book a call on the page: how, the day, a free time and the details go into the calendar', async ({ page }) => {
  const errors = watchErrors(page);
  const { sent, days } = await mockCalendar(page);
  await page.goto('/book-a-call');
  // the free times came: the kinds are a choice, nothing opens WhatsApp
  await expect(page.locator('#bookCal')).toBeVisible();
  await expect(page.locator('.book-how')).toHaveText('Pick a time: it is booked on the spot, and the invite comes by email.');
  await expect(page.locator('#bookKinds a[data-book]').first()).toBeHidden();
  await expect(page.locator('#bkDays .opt')).toHaveCount(2);
  await expect(page.locator('#bkDays .opt').first()).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#bkTimes .opt')).toHaveText(['09:00', '09:30', '10:00', '10:30']);

  // nothing picked: the line says what is missing, and points at it
  await page.locator('#bSend').click();
  await expect(page.locator('#bErr')).toHaveText(BOOK_ERRORS.kind);
  await settled(page);
  await page.locator('#bookKinds [data-kind="online"]').click();
  await expect(page.locator('#bookKinds [data-kind="online"] .cal-go')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#bkKind')).toHaveText('Online meeting');
  await page.locator('#bSend').click();
  await expect(page.locator('#bErr')).toHaveText(BOOK_ERRORS.slot);
  await settled(page);
  await page.locator('#bkDays .opt').nth(1).click();
  await page.locator('#bkTimes .opt', { hasText: '10:30' }).click();
  await expect(page.locator('#bkWhen')).toHaveText(`${dayShort(days[1].date)}, 10:30`);
  await page.locator('#bName').fill('Sara');
  await page.locator('#bPhone').fill('0101 143 5406');
  await page.locator('#bEmail').fill('sara@kind');
  await page.locator('#bBrand').fill('Kind');
  await page.locator('#bSend').click();
  await expect(page.locator('#bErr')).toHaveText(BOOK_ERRORS.email);
  await expect(page.locator('#bEmail')).toBeFocused();
  expect(sent).toHaveLength(0);

  await page.locator('#bEmail').fill('Sara@Kind.Studio');
  await page.locator('#bSend').click();
  await expect(page.locator('#bSentH')).toBeVisible();
  await expect(page.locator('#bSentLine')).toHaveText('Monday 16 November, 10:30, Cairo time. The invite is on its way to sara@kind.studio. We send the video link on WhatsApp before the call.');
  expect(postedData(sent[0])).toMatchObject({ kind: 'online', start: days[1].slots[3], name: 'Sara', phone: '0101 143 5406', email: 'Sara@Kind.Studio', brand: 'Kind', notice: BOOKING_NOTICE.version, turnstile: 'XXXX.DUMMY.TOKEN.XXXX' });
  // WhatsApp carries on in Arabic, with the booking ready to send
  await expect(page.locator('#bSentWa')).toHaveAttribute('href', `https://wa.me/201011435406?text=${encodeURIComponent('أهلاً Full Circle، لسه حاجز ميتينج أونلاين: Monday 16 November, 10:30 (Kind).')}`);
  expect(errors).toEqual([]);
});

test('WhatsApp opens in Arabic, saying where the visitor came from and what about', async ({ page }) => {
  const text = async (sel: string) => decodeURIComponent((await page.locator(sel).first().getAttribute('href'))!.split('text=')[1]);
  await page.goto('/jeans-manufacturer-egypt');
  expect(await text('#mbarWa')).toBe(`${WA_HELLO} وعايز أعرف عن تصنيع الجينز.`);
  expect(await text('footer a[href^="https://wa.me/"]')).toBe(`${WA_HELLO} وعايز أعرف عن تصنيع الجينز.`);
  expect(await text('#hdr .mfoot a[href^="https://wa.me/"]')).toBe(`${WA_HELLO} وعايز أعرف عن تصنيع الجينز.`);
  // the phone bar stays from page to page: its message follows the page
  await page.locator('footer a', { hasText: 'Contact' }).click();
  await page.waitForURL('**/contact');
  await expect(page.locator('#mbarWa')).toHaveAttribute('href', `https://wa.me/201011435406?text=${encodeURIComponent(`${WA_HELLO}.`)}`);
  expect(await text('.cv[href^="https://wa.me/"]')).toBe(`${WA_HELLO}.`);
});

test('a time taken meanwhile is said so, and the free times come again without it', async ({ page }) => {
  const { sent } = await mockCalendar(page, { answer: (n) => n === 1 ? { status: 409, json: { error: BOOK_ERRORS.taken, field: 'slot' } } : {} });
  await page.goto('/book-a-call');
  await page.locator('#bookKinds [data-kind="visit"]').click();
  await page.locator('#bkTimes .opt').first().click();
  for (const [id, v] of [['bName', 'Sara'], ['bPhone', '0101 143 5406'], ['bEmail', 'sara@kind.studio'], ['bBrand', 'Kind']]) await page.locator(`#${id}`).fill(v);
  await page.locator('#bSend').click();
  await expect(page.locator('#bErr')).toHaveText(BOOK_ERRORS.taken);
  await expect(page.locator('#bkTimes .opt[aria-pressed="true"]')).toHaveCount(0);
  await settled(page);
  await page.locator('#bkTimes .opt').nth(1).click();
  await expect(page.locator('#bkTimes .opt').nth(1)).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#bSend').click();
  await expect(page.locator('#bSentLine')).toContainText('See you at the floor in Gisr El Suez.');
  expect(sent).toHaveLength(2);
});

test('a time taken while you leave the page: no error, and it is said so when you come back', async ({ page }) => {
  const errors = watchErrors(page);
  const { days } = await mockCalendar(page, { answer: () => ({ status: 409, json: { error: BOOK_ERRORS.taken, field: 'slot' } }) });
  // the free times asked for again after the refusal come slowly, and without the time taken
  let asked = 0;
  await page.route(/\/functions\/v1\/book-call$/, async (route) => {
    if (!JSON.parse(route.request().postData() ?? '{}').slots || ++asked === 1) return route.fallback();
    await new Promise((r) => setTimeout(r, 1500));
    await route.fulfill({ json: { calendar: true, days: [{ ...days[0], slots: days[0].slots.slice(1) }, days[1]] } });
  });
  await page.goto('/book-a-call');
  await page.locator('#bookKinds [data-kind="visit"]').click();
  await page.locator('#bkTimes .opt').first().click();
  for (const [id, v] of [['bName', 'Sara'], ['bPhone', '0101 143 5406'], ['bEmail', 'sara@kind.studio'], ['bBrand', 'Kind']]) await page.locator(`#${id}`).fill(v);
  await page.locator('#bSend').click();
  await expect.poll(() => asked).toBe(2);
  await page.locator('footer a[href="/what-we-make"]').click();
  await page.waitForURL('**/what-we-make');
  await page.waitForTimeout(2000);
  await page.goBack();
  await page.waitForURL('**/book-a-call');
  await expect(page.locator('#bErr')).toHaveText(BOOK_ERRORS.taken);
  await expect(page.locator('#bkTimes .opt[aria-pressed="true"]')).toHaveCount(0);
  await expect(page.locator('#bkTimes .opt')).toHaveCount(days[0].slots.length - 1);
  // the refusal itself is logged by the browser as a 409; nothing else is
  expect(errors.filter((e) => !e.includes('409 (Conflict)'))).toEqual([]);
});

test('book a call: laid out as the calendar while the free times come, so nothing moves when they do', async ({ page }) => {
  await mockCalendar(page);
  // the free times are held until the page has been measured
  let release!: () => void;
  const held = new Promise<void>((r) => { release = r; });
  await page.route(/\/functions\/v1\/book-call$/, async (route) => {
    if (JSON.parse(route.request().postData() ?? '{}').slots) await held;
    await route.fallback();
  });
  await page.goto('/book-a-call');
  await expect(page.locator('#book')).toHaveAttribute('data-cal', 'wait');
  await expect(page.locator('#bookKinds a[data-book]').first()).toBeHidden();
  await expect(page.locator('#bookCal')).toHaveAttribute('aria-busy', 'true');
  await expect(page.locator('#bkTimes .opt.sk')).toHaveCount(16);
  await expect(page.locator('.book-how')).toHaveText('Pick a time: it is booked on the spot, and the invite comes by email.');
  // a kind can be picked already
  await page.locator('#bookKinds [data-kind="phone"]').click();
  await expect(page.locator('#bkKind')).toHaveText('Phone call');
  const boxes = async () => Promise.all(['#bookKinds', '#bookHow', '#bookCal'].map((s) => page.locator(s).boundingBox()));
  const [kinds, how, cal] = await boxes();
  release();
  await expect(page.locator('#book')).toHaveAttribute('data-cal', 'on');
  await expect(page.locator('#bkTimes .opt')).toHaveText(['09:00', '09:30', '10:00', '10:30']);
  await expect(page.locator('#bookCal')).not.toHaveAttribute('aria-busy', /./);
  const [kinds2, how2, cal2] = await boxes();
  expect(kinds2).toEqual(kinds);
  expect(how2).toEqual(how);
  expect(cal2!.y).toBe(cal!.y);
  await expect(page.locator('#bookKinds [data-kind="phone"] .cal-go')).toHaveAttribute('aria-pressed', 'true');
});

/** Free times like the function's, the first `minutes` past the 3 hours' notice from now (the real clock). */
function soonDays(minutes: number) {
  const first = Date.now() + 3 * 3600_000 + minutes * 60_000;
  const slots = [0, 1, 2].map((i) => new Date(first + i * 30 * 60_000).toISOString());
  return [{ date: slots[0].slice(0, 10), slots }];
}

test('a time that falls inside the 3 hours while the page sits open is called too soon, not taken', async ({ page }) => {
  const { sent } = await mockCalendar(page);
  const days = soonDays(10);
  let asked = 0;
  await page.route(/\/functions\/v1\/book-call$/, async (route) => {
    if (!JSON.parse(route.request().postData() ?? '{}').slots) return route.fallback();
    asked++;
    await route.fulfill({ json: { calendar: true, days } });
  });
  await page.clock.install();
  await page.goto('/book-a-call');
  await page.locator('#bookKinds [data-kind="visit"]').click();
  await page.locator('#bkTimes .opt').first().click();
  for (const [id, v] of [['bName', 'Sara'], ['bPhone', '0101 143 5406'], ['bEmail', 'sara@kind.studio'], ['bBrand', 'Kind']]) await page.locator(`#${id}`).fill(v);
  // twenty minutes later the first time is inside the notice (the function still offers it, as a stale page would have it)
  await page.clock.setSystemTime(Date.now() + 20 * 60_000);
  await page.locator('#bSend').click();
  await expect(page.locator('#bErr')).toHaveText(BOOK_ERRORS.soon);
  await expect(page.locator('#bkTimes .opt[aria-pressed="true"]')).toHaveCount(0);
  expect(sent).toHaveLength(0);
  // and the free times were asked for again
  expect(asked).toBeGreaterThan(1);
});

test('a page left open asks for the free times again when the visitor is back, and says why a picked time has gone', async ({ page }) => {
  await mockCalendar(page);
  const days = soonDays(10);
  let asked = 0;
  await page.route(/\/functions\/v1\/book-call$/, async (route) => {
    if (!JSON.parse(route.request().postData() ?? '{}').slots) return route.fallback();
    // after the first time, the function leaves out the time that is now too soon
    const now = ++asked === 1 ? days : [{ ...days[0], slots: days[0].slots.slice(1) }];
    await route.fulfill({ json: { calendar: true, days: now } });
  });
  await page.clock.install();
  await page.goto('/book-a-call');
  await page.locator('#bkTimes .opt').first().click();
  await expect(page.locator('#bkTimes .opt').first()).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#bName').focus();
  await page.clock.setSystemTime(Date.now() + 20 * 60_000);
  // no timer asks while the page sits idle
  await page.waitForTimeout(300);
  expect(asked).toBe(1);
  // a key typed after that asks again, once
  await page.locator('#bName').press('S');
  await expect.poll(() => asked).toBe(2);
  await expect(page.locator('#bErr')).toHaveText(BOOK_ERRORS.soon);
  await expect(page.locator('#bkTimes .opt')).toHaveCount(2);
  await expect(page.locator('#bkTimes .opt[aria-pressed="true"]')).toHaveCount(0);
  // said without taking the focus from the field being filled
  await expect(page.locator('#bName')).toBeFocused();
  // fresh times are not asked for again on the next key
  await page.locator('#bName').press('a');
  await page.waitForTimeout(300);
  expect(asked).toBe(2);
});

test('links from the prototype (/#how) land on the real pages', async ({ page }) => {
  await page.goto('/#how');
  await page.waitForURL('**/how-it-works');
  await page.goto('/#cat-denim');
  await page.waitForURL('**/what-we-make#cat-denim');
});

test('reduced motion: no wipe, and the hero ring is shown complete', async ({ browser }, info) => {
  test.skip(isPhone(info), 'checked once, on desktop');
  const ctx = await browser.newContext({ viewport: info.project.use.viewport, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto(`${info.project.use.baseURL}/`);
  await expect(page.locator('#heroArc')).toHaveCSS('stroke-dashoffset', '14px');
  await expect(page.locator('#heroLabels .st.on')).toHaveCount(3);
  // the dot is back at the top, where the circle closes
  await expect(page.locator('#heroDot')).toHaveAttribute('cx', '200');
  await expect(page.locator('#heroDot')).toHaveAttribute('cy', '50');
  await page.locator('header .nav a[href="/about"]').click();
  await page.waitForURL('**/about');
  await expect(page.locator('#wipe')).toBeHidden();
  await ctx.close();
});

test.describe('pages you come back to (the prototype was one document)', () => {
  test('home is drawn at the first stage before any script runs', async ({ browser }, info) => {
    const ctx = await browser.newContext({ viewport: info.project.use.viewport, javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto(`${info.project.use.baseURL}/`);
    await expect(page.locator('#heroArc')).toHaveCSS('stroke-dashoffset', '66.667px');
    await expect(page.locator('#heroLabels .st.on')).toHaveCount(1);
    await ctx.close();
  });

  test('the flat mark shows straight away on a return when three.js is unavailable', async ({ page }, info) => {
    await page.goto('/');
    await expect(page.locator('.hero .ringwrap')).not.toHaveClass(/m3wait/, { timeout: 6000 });
    await openNav(page, '/about', isPhone(info));
    await page.waitForURL('**/about');
    await page.locator('header a.word').click();
    await page.waitForURL((u) => u.pathname === '/');
    await expect(page.locator('.hero .ringwrap')).not.toHaveClass(/m3wait/, { timeout: 1500 });
  });

  test('reveals replay, FAQ answers stay open, carousels keep their place', async ({ page }, info) => {
    await page.goto('/');
    const fact = page.locator('.facts > div').first();
    await fact.scrollIntoViewIfNeeded();
    await expect(fact).toHaveClass(/rv in/);
    if (isPhone(info)) await page.locator('#makeGrid').evaluate((r) => { r.scrollLeft = 300; });
    await page.waitForTimeout(300);
    await openNav(page, '/contact', isPhone(info));
    await page.waitForURL('**/contact');
    await clickStill(page.locator('#faqList summary').nth(1));
    await expect(page.locator('#faqList details').nth(1)).toHaveAttribute('open', '');
    await scrollToY(page, 0);
    await page.locator('header a.word').click();
    await page.waitForURL((u) => u.pathname === '/');
    await expect(fact).toHaveClass(/rv in/);
    if (isPhone(info)) expect(await page.locator('#makeGrid').evaluate((r) => r.scrollLeft)).toBeGreaterThan(150);
    await page.goBack();
    await page.waitForURL('**/contact');
    await expect(page.locator('#faqList details').nth(1)).toHaveAttribute('open', '');
  });

  test('the demo count-up finishes even if you leave mid-way', async ({ page }, info) => {
    await page.goto('/how-it-works');
    await page.locator('#yoApprove').click();
    // stage 06 is current when its top is above the middle of the screen and stage 07's is not
    await page.locator('.yo-st[data-i="6"]').evaluate((el) => window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - innerHeight * 0.45, behavior: 'instant' }));
    await scrollBy(page, 20, 2);
    await expect(page.locator('#yoStage')).toHaveText('Build / Production');
    await expect(page.locator('#yoUnits')).not.toHaveText('000');
    await openNav(page, '/about', isPhone(info));
    await page.waitForURL('**/about');
    await page.goBack();
    await page.waitForURL('**/how-it-works');
    await expect(page.locator('#yoUnits')).toHaveText('300', { timeout: 6000 });
  });

  test('a reload starts at the top, without scrolling through the page', async ({ page }) => {
    await page.goto('/how-it-works');
    await page.locator('.yo-st[data-i="7"]').evaluate((el) => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
    await page.waitForTimeout(800);
    await page.reload();
    await page.waitForTimeout(1500);
    expect(await page.evaluate(() => scrollY)).toBeLessThan(5);
    await expect(page.locator('#toast')).not.toHaveClass(/show/);
  });
});

test('request and track: errors and a pending photo survive a trip to another page', async ({ page }, info) => {
  await page.goto('/request-a-sample');
  await page.locator('#send').click();
  await expect(page.locator('#err')).toHaveText('Pick the brand stage and a product');
  await openNav(page, '/about', isPhone(info));
  await page.waitForURL('**/about');
  await page.goBack();
  await page.waitForURL((u) => u.pathname === '/request-a-sample');
  await expect(page.locator('#err')).toHaveText('Pick the brand stage and a product');

  await mockPortal(page);
  await page.goto('/track');
  await signInPortal(page);
  await page.locator('#tList .ord').first().click();
  await page.locator('#oPhoto').click();
  await expect(page.locator('#oPhoto')).toBeDisabled();
  await openNav(page, '/about', isPhone(info));
  await page.waitForURL('**/about');
  await page.goBack();
  await page.waitForURL('**/track');
  // still on the order, and the photo is still on its way (staff answer it from the admin)
  await expect(page.locator('#tTitle')).toHaveText('FC-2418.');
  await expect(page.locator('#oPhoto')).toBeDisabled();
  await expect(page.locator('#oLog tr').first()).toContainText('Photo requested / Build / Sample');
});

test('links back to the page you are on: from an anchor, and on Home, go to the top', async ({ page }, info) => {
  await page.goto('/');
  await clickStill(page.locator('#makeGrid a.cat').nth(3));
  await page.waitForURL('**/services#cat-shirts');
  await expect.poll(() => page.evaluate(() => scrollY), { timeout: 4000 }).toBeGreaterThan(300);
  await page.locator('footer a[href="/services"]').click();
  await expect.poll(() => page.evaluate(() => scrollY), { timeout: 10_000 }).toBeLessThan(5);
  expect(new URL(page.url()).hash).toBe('');
  await expect(page.locator('#wipe')).toHaveClass(/^wipe$/);
  await page.goto('/');
  await scrollToY(page, 1800);
  if (isPhone(info)) { await page.locator('#burger').click(); await page.locator('.mmenu a[href="/"]').click(); }
  else await page.locator('footer a.word').click();
  await expect.poll(() => page.evaluate(() => scrollY), { timeout: 10_000 }).toBeLessThan(5);
});

test('a page opened while a smooth scroll is running starts at the top', async ({ page }, info) => {
  test.skip(isPhone(info), 'checked once, on desktop');
  await page.goto('/what-we-make');
  await page.locator('#catNav [data-cat="knit"]').click();
  await page.waitForTimeout(120);
  await page.locator('header .hdr-r a.btn-red').click();
  await page.waitForURL((u) => u.pathname === '/request-a-sample');
  await expect(page.locator('#wipe')).toHaveClass(/^wipe$/, { timeout: 4000 });
  expect(await page.evaluate(() => scrollY)).toBeLessThan(5);
});

test('a new page can be scrolled at once, while the wipe is still going', async ({ page }, info) => {
  test.skip(isPhone(info), 'checked once, on desktop');
  await page.goto('/what-we-make');
  await page.locator('header .hdr-r a.btn-red').click();
  await page.waitForURL((u) => u.pathname === '/request-a-sample');
  await expect(page.locator('#wipe')).toHaveClass(/ring/);
  await page.mouse.wheel(0, 400);
  await expect(page.locator('#wipe')).toHaveClass(/^wipe$/, { timeout: 4000 });
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(100);
});

test('a stray % in the address does not stop the page', async ({ page }, info) => {
  const errors = watchErrors(page);
  await page.goto('/about#%');
  await page.waitForTimeout(500);
  if (isPhone(info)) { await page.locator('#burger').click(); await expect(page.locator('#hdr')).toHaveClass(/open/); }
  expect(errors).toEqual([]);
});

test('contact: the error line is kept when you come back', async ({ page }, info) => {
  await page.goto('/contact');
  await page.locator('#cName').fill('Sara');
  await page.locator('#cForm button[type=submit]').click();
  await expect(page.locator('#cErr')).toHaveText('Fill in your name, contact and message');
  await openNav(page, '/about', isPhone(info));
  await page.waitForURL('**/about');
  await page.goBack();
  await page.waitForURL('**/contact');
  await expect(page.locator('#cErr')).toHaveText('Fill in your name, contact and message');
  await expect(page.locator('#cName')).toHaveValue('Sara');
});

test('a photo slot reads "Photo" until its photo has loaded', async ({ page }) => {
  let release!: () => void;
  const gate = new Promise<void>((r) => { release = r; });
  await page.route(/\/_astro\/cat-denim[^/]*\.(avif|webp|jpg)$/, async (route) => { await gate; await route.continue(); });
  await page.goto('/what-we-make', { waitUntil: 'domcontentloaded' });
  const cap = page.locator('#cat-denim .cap span', { hasText: 'Photo' });
  await expect(cap).toBeVisible();
  release();
  await expect(cap).toBeHidden({ timeout: 10_000 });
});

// Accessibility fixes from the site audit (docs/audits/2026-10-08-site-audit.md, fix plan A).
test.describe('accessibility', () => {
  test('a skip link appears on the first Tab and moves past the header', async ({ page }) => {
    await page.goto('/about');
    const skip = page.locator('a.skip');
    expect(await skip.evaluate((el) => el.getBoundingClientRect().bottom)).toBeLessThanOrEqual(0);
    await page.keyboard.press('Tab');
    await expect(skip).toBeFocused();
    // it slides in (the buttons' transform transition)
    await expect.poll(() => skip.evaluate((el) => el.getBoundingClientRect().top)).toBeGreaterThanOrEqual(0);
    await page.keyboard.press('Enter');
    await expect(page.locator('main')).toBeFocused();
  });

  test('phone: the open menu shuts out the page behind it, and Escape returns to the burger', async ({ page }, info) => {
    test.skip(!isPhone(info), 'phone only');
    await page.goto('/');
    await page.locator('#burger').click();
    await expect(page.locator('#hdr')).toHaveClass(/open/);
    for (const sel of ['main', 'footer', '#mbar']) expect(await page.locator(sel).evaluate((el) => (el as HTMLElement).inert)).toBe(true);
    await expect(page.locator('.mmenu')).toHaveCSS('overflow-y', 'auto');
    await page.keyboard.press('Escape');
    await expect(page.locator('#burger')).toBeFocused();
    for (const sel of ['main', 'footer', '#mbar']) expect(await page.locator(sel).evaluate((el) => (el as HTMLElement).inert)).toBe(false);
  });

  test('request a sample: questions are named groups, and errors point at their fields', async ({ page }) => {
    await page.goto('/request-a-sample');
    await expect(page.getByRole('group', { name: '01 / The brand is' })).toBeVisible();
    await expect(page.getByRole('group', { name: '02 / Product' }).getByRole('button')).toHaveCount(7);
    await page.locator('#send').click();
    // a missing pick: focus on its first option, the group described by the error line
    await expect(page.locator('#opts-path .opt').first()).toBeFocused();
    await expect(page.locator('#opts-path')).toHaveAttribute('aria-describedby', 'err');
    await expect(page.locator('#opts-product')).toHaveAttribute('aria-describedby', 'err');
    await clickStill(page.locator('#opts-path .opt', { hasText: 'Starting' }));
    await clickStill(page.locator('#opts-product .opt', { hasText: 'Tees' }));
    await clickStill(page.locator('#send'));
    // the brand name is optional (5 Dec 2026): the field missing next is the contact
    await expect(page.locator('#fContact')).toBeFocused();
    await expect(page.locator('#fContact')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#fContact')).toHaveAttribute('aria-describedby', 'err');
    await expect(page.locator('#fBrand')).not.toHaveAttribute('aria-invalid');
    await expect(page.locator('#opts-path')).not.toHaveAttribute('aria-describedby');
    await page.locator('#fContact').fill('hello@acme.test');
    await clickStill(page.locator('#send'));
    await expect(page.locator('#sentH')).toBeFocused();
    await expect(page.locator('#fContact')).not.toHaveAttribute('aria-invalid');
  });

  test('contact: every missing field is marked, focus goes to the first, then to "Sent."', async ({ page }) => {
    await page.goto('/contact');
    await page.locator('#cName').fill('Sara');
    await page.locator('#cForm button[type=submit]').click();
    await expect(page.locator('#cReach')).toBeFocused();
    for (const id of ['cReach', 'cMsg']) await expect(page.locator(`#${id}`)).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#cName')).not.toHaveAttribute('aria-invalid');
    await page.locator('#cReach').fill('+20 100 000 0000');
    await page.locator('#cMsg').fill('Hello');
    await page.locator('#cForm button[type=submit]').click();
    await expect(page.locator('#cDoneH')).toBeFocused();
  });

  test('track: focus follows the view, and the tabs work with arrow keys', async ({ page }) => {
    await mockPortal(page);
    await page.goto('/track');
    await page.locator('#tSendCode').click();
    await expect(page.locator('#tId')).toBeFocused();
    await expect(page.locator('#tId')).toHaveAttribute('aria-invalid', 'true');
    await page.locator('#tId').fill('laila@demo.test');
    await page.locator('#tSendCode').click();
    await expect(page.locator('#tCode')).toBeFocused();
    await page.locator('#tCode').fill('123456');
    await page.keyboard.press('Enter');
    await expect(page.locator('#tTitle')).toBeFocused();
    await page.locator('#tList .ord').first().waitFor();
    await page.locator('#tList .ord').first().click();
    await expect(page.locator('#tTitle')).toBeFocused();
    await page.locator('#oApprove').click();
    await expect(page.locator('#oDecH')).toBeFocused();
    const tab = (name: string) => page.getByRole('tab', { name });
    await tab('Photos').focus();
    await page.keyboard.press('ArrowRight');
    await expect(tab('Specs')).toBeFocused();
    await expect(tab('Specs')).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tabpanel', { name: 'Specs' })).toBeVisible();
    await page.keyboard.press('End');
    await expect(tab('Approval log')).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(tab('Photos')).toBeFocused();
    await expect(page.getByRole('tabpanel', { name: 'Photos' })).toBeVisible();
    await expect(page.locator('.tabs2 [tabindex="0"]')).toHaveCount(1);
  });

  test('book a call: the kinds say what they pick, and a day or time picked from the keyboard keeps the focus', async ({ page }) => {
    await mockCalendar(page);
    await page.goto('/book-a-call');
    await expect(page.locator('#bookCal')).toBeVisible();
    // the button's name starts with the word it shows (voice control), then what it picks
    await page.getByRole('button', { name: 'Pick Online meeting', exact: true }).focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#bookKinds [data-kind="online"] .cal-go')).toHaveAttribute('aria-pressed', 'true');
    // the days and times are drawn anew on each pick: the picked one still has the focus
    const day = page.locator('#bkDays .opt').nth(1);
    await day.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#bkDays .opt').nth(1)).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#bkDays .opt').nth(1)).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#bkTimes .opt').first()).toBeFocused();
    await page.keyboard.press('Space');
    await expect(page.locator('#bkTimes .opt').first()).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#bkTimes .opt').first()).toBeFocused();
  });

  test('numbered buttons are read with a space, and the demo rail marks the part the order is in', async ({ page }) => {
    await page.goto('/what-we-make');
    await expect(page.getByRole('button', { name: '01 Denim', exact: true })).toBeVisible();
    await page.goto('/how-it-works');
    const rail = page.getByRole('group', { name: 'Go to a part' }).getByRole('button');
    await expect(rail).toHaveCount(3);
    await expect(rail.first()).toHaveAccessibleName(/^(01 )?Design$/);
    await expect(rail.first()).toHaveAttribute('aria-current', 'step');
    await expect(page.locator('#yoRail [aria-current]')).toHaveCount(1);
  });

  test('track: what the demo order\'s buttons change is read out', async ({ page }) => {
    await page.goto('/track');
    await expect(page.locator('#dP')).toHaveAttribute('aria-live', 'polite');
    // the circle beside it says the same in a picture, so it stays out of a screen reader's way
    await expect(page.locator('#tDemo .op-ring')).toHaveAttribute('aria-hidden', 'true');
  });

  test('phone: small links and buttons answer a finger within 44px, in both languages', async ({ page }, info) => {
    test.skip(!isPhone(info), 'phone only');
    // the points 21px above and below the control's centre still land on it
    const misses = (sel: string) => page.locator(sel).evaluateAll((els) => els.filter((el) => {
      el.scrollIntoView({ block: 'center', behavior: 'instant' });
      const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      return ![y - 21, y + 21].every((py) => { const hit = document.elementFromPoint(x, py); return !!hit && (hit === el || el.contains(hit)); });
    }).map((el) => el.textContent!.trim()));
    for (const [path, sels] of [
      ['/', ['.hdr .word', '.hdr-lang', '.howlinks a', '.pf-match .linkline', '.foot-lang a']],
      ['/about', ['.crumb a']],
      ['/how-it-works', ['.door-or a']],
      ['/fabrics', ['.fab-b .linkline']],
      ['/request-a-sample', ['.phero-alt']],
      ['/contact', ['button.copy']],
    ] as const) for (const lang of ['', '/ar']) {
      await page.goto(path === '/' && lang ? lang : `${lang}${path}`);
      await page.evaluate(() => document.fonts.ready);
      for (const sel of sels) {
        await expect(page.locator(sel).first(), `${lang}${path} ${sel}`).toBeAttached();
        expect(await misses(sel), `${lang}${path} ${sel}`).toEqual([]);
      }
    }
  });
});

// Mazen's decisions on the site audit, part B (docs/audits/2026-10-08-site-audit.md). The parity
// suite covers how they look; these cover how they behave.
test.describe('approved changes', () => {
  test('home: the hero ring fills once and rests on the full circle', async ({ page }) => {
    await page.clock.install();
    await page.goto('/');
    await page.clock.runFor(3 * 1500);
    await expect(page.locator('#heroLabels .st.on')).toHaveCount(3);
    await expect(page.locator('#heroArc')).toHaveCSS('stroke-dashoffset', '0px');
    await expect(page.locator('#heroDot')).toHaveAttribute('cy', '50');
    // and it does not start again
    await page.clock.runFor(5000);
    await expect(page.locator('#heroLabels .st.on')).toHaveCount(3);
  });

  test('every field has a visible label above it', async ({ page }) => {
    for (const [route, names] of [
      ['/request-a-sample', ['Brand name (optional)', 'Email or WhatsApp', 'Notes (optional)']],
      ['/contact', ['Your name', 'Email or WhatsApp', 'Message']],
      ['/track', ['Email or WhatsApp number']],
    ] as const) {
      await page.goto(route);
      for (const name of names) {
        await expect(page.getByLabel(name, { exact: true })).toBeVisible();
        await expect(page.locator('label.flabel', { hasText: name })).toBeVisible();
      }
    }
  });

  test('phone: option buttons are at least 44px tall', async ({ page }, info) => {
    test.skip(!isPhone(info), 'phone only');
    await page.goto('/request-a-sample');
    // the laid-out height: a box measured while the page's entrance still moves it can read 43.99997
    expect(await page.locator('.opt').first().evaluate((e) => parseFloat(getComputedStyle(e).height))).toBeGreaterThanOrEqual(44);
  });

  test('an error line is Bone with a red dot, and the dot shows only with a message', async ({ page }) => {
    await page.goto('/request-a-sample');
    const err = page.locator('#err');
    expect(await err.evaluate((e) => getComputedStyle(e, '::before').content)).toBe('none');
    await page.locator('#send').click();
    await expect(err).toHaveText('Pick the brand stage and a product');
    await expect(err).toHaveCSS('color', 'rgb(232, 226, 216)');
    expect(await err.evaluate((e) => getComputedStyle(e, '::before').backgroundColor)).toBe('rgb(197, 50, 43)');
  });

  test('no small red text: About\'s gaps and Home\'s open step are Bone with the red dot', async ({ page }) => {
    await page.goto('/about');
    const gap = page.locator('.links i').first();
    await expect(gap).toHaveCSS('color', 'rgb(232, 226, 216)');
    expect(await gap.evaluate((e) => getComputedStyle(e, '::before').backgroundColor)).toBe('rgb(197, 50, 43)');
    await page.goto('/');
    const n = page.locator('#steps .step.on .n');
    await expect(n).toHaveCSS('color', 'rgb(232, 226, 216)');
    expect(await n.evaluate((e) => getComputedStyle(e, '::before').backgroundColor)).toBe('rgb(197, 50, 43)');
  });

  test('track: the decision label carries the red dot only while a decision is waiting', async ({ page }) => {
    await mockPortal(page);
    await page.goto('/track');
    await signInPortal(page);
    await page.locator('#tList .ord').first().click();
    await expect(page.locator('#oDecT')).toHaveClass(/\bneed\b/);
    await page.locator('#oApprove').click();
    await expect(page.locator('#oDecT')).toHaveText('Approved');
    await expect(page.locator('#oDecT')).not.toHaveClass(/\bneed\b/);
    await page.locator('#tAll').click();
    await page.locator('#tList .ord').nth(1).click();
    await expect(page.locator('#oDecT')).toHaveText('Next decision');
    await expect(page.locator('#oDecT')).not.toHaveClass(/\bneed\b/);
  });

  test('search titles, and every photo on Home described', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle('Full Circle / Clothing manufacturer in Cairo, Egypt');
    await expect(page.locator('.pf-pics img').first()).toHaveAttribute('alt', /black hoodie sample/);
    // the hero, the photo of each part behind the mark, the two in the proof and the six categories (5 Dec 2026)
    await expect(page.locator('.hero .bgimg img')).toHaveAttribute('alt', /FULL CIRCLE sign/);
    await expect(page.locator('#makeGrid img')).toHaveCount(6);
    for (const img of await page.locator('.hbgs img, .pf-pics img, #makeGrid img').all()) expect((await img.getAttribute('alt'))!.length).toBeGreaterThan(20);
    await page.goto('/what-we-make');
    await expect(page.locator('#cat-denim img')).toHaveAttribute('alt', /washed wide-leg jeans/);
  });

  test('search engines and shares: the address on the domain, the share card, the business and the page, the sitemap', async ({ page, request }) => {
    await page.goto('/about');
    const head = (sel: string, attr = 'content') => page.locator(`head ${sel}`).getAttribute(attr);
    expect(await head('link[rel=canonical]', 'href')).toBe('https://fullcircle-co.com/about');
    expect(await head('meta[property="og:url"]')).toBe('https://fullcircle-co.com/about');
    expect(await head('meta[property="og:title"]')).toBe(await page.title());
    expect(await head('meta[property="og:description"]')).toBe(await head('meta[name=description]'));
    expect(await head('meta[property="og:image"]')).toBe('https://fullcircle-co.com/og.jpg');
    expect((await request.get('/og.jpg')).headers()['content-type']).toBe('image/jpeg');
    // every page says what it is (SEO audit, 9 Nov 2026): About is an AboutPage, under Home in its breadcrumb
    const ld = async () => JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!)['@graph'];
    const about = await ld();
    expect(about.find((n: any) => n['@type'] === 'AboutPage')).toMatchObject({ url: 'https://fullcircle-co.com/about', name: await page.title() });
    expect(about.find((n: any) => n['@type'] === 'BreadcrumbList').itemListElement.map((i: any) => i.name)).toEqual(['Home', 'About']);
    expect((await request.get('/logo.png')).headers()['content-type']).toBe('image/png');
    // the business, on Home
    await page.goto('/');
    const [org] = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!)['@graph'];
    const graph = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!)['@graph'];
    expect(org).toMatchObject({ '@type': ['Organization', 'LocalBusiness'], name: 'Full Circle', url: 'https://fullcircle-co.com/', logo: 'https://fullcircle-co.com/logo.png', telephone: '+20226987277', address: { streetAddress: 'Gisr El Suez', addressLocality: 'Cairo', addressCountry: 'EG' } });
    expect(org.openingHoursSpecification[0]).toMatchObject({ dayOfWeek: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'], opens: '09:00', closes: '17:00' });
    // its services (5 Dec 2026): one catalog per part of the mark, each service an offer with its own address on /services
    expect(org.hasOfferCatalog.itemListElement.map((c: any) => c.name)).toEqual(['Design', 'Build', 'Launch']);
    expect(org.hasOfferCatalog.itemListElement.flatMap((c: any) => c.itemListElement.map((o: any) => o.itemOffered.name))).toEqual(SERVICES.map((s) => s.n));
    expect(org.hasOfferCatalog.itemListElement[2].itemListElement[3].url).toBe('https://fullcircle-co.com/services#svc-store');
    expect(graph.some((n: any) => n['@type'] === 'FAQPage')).toBe(false);
    expect(await head('link[rel=canonical]', 'href')).toBe('https://fullcircle-co.com/');
    // both languages name each other (26 Dec 2026), and English is the one for everybody else
    expect(await page.locator('head link[rel=alternate][hreflang]').evaluateAll((ls) => ls.map((l) => [l.getAttribute('hreflang'), l.getAttribute('href')])))
      .toEqual([['en', 'https://fullcircle-co.com/'], ['ar', 'https://fullcircle-co.com/ar'], ['x-default', 'https://fullcircle-co.com/']]);
    // moving to another page without a reload swaps them too
    await clickStill(page.locator('footer a[href="/about"]').first());
    await page.waitForURL('**/about');
    await expect.poll(() => head('link[rel=canonical]', 'href')).toBe('https://fullcircle-co.com/about');
    await expect.poll(async () => (await ld()).some((n: any) => n['@type'] === 'AboutPage')).toBe(true);
    // the FAQ is on Contact (7 Dec 2026), as the page shows it
    await page.goto('/contact');
    const faq = (await ld()).find((n: any) => n['@type'] === 'FAQPage');
    const shown = await page.locator('#faqList details').evaluateAll((ds) => ds.map((d) => [d.querySelector('h3')!.textContent, d.querySelector('.ans')!.textContent]));
    expect(shown).toEqual(FAQ);
    expect(faq.mainEntity.map((q: any) => [q.name, q.acceptedAnswer.text])).toEqual(shown);
    // What we make: the making as a service, one offer per category card, with its minimum
    await page.goto('/what-we-make');
    const service = (await ld()).find((n: any) => n['@type'] === 'Service');
    expect(service).toMatchObject({ '@type': 'Service', provider: { '@id': 'https://fullcircle-co.com/#organization' } });
    const offers = service.hasOfferCatalog.itemListElement;
    expect(offers.map((o: any) => o.itemOffered.name)).toEqual(await page.locator('.mcat h2').allTextContents());
    expect(offers.map((o: any) => o.eligibleQuantity?.minValue)).toEqual([150, 60, 60, 80, 100, undefined]);
    // a missing page is not indexed
    await page.goto('/no-such-page');
    expect(await head('meta[name=robots]')).toBe('noindex');
    await expect(page.locator('head link[rel=canonical]')).toHaveCount(0);
    // every page in the menu is in the sitemap; the admin is kept out of search
    const sitemap = await (await request.get('/sitemap.xml')).text();
    for (const p of ['/', '/how-it-works', '/services', '/design-your-sample', '/fabrics', '/what-we-make', '/about', '/request-a-sample', '/contact', '/book-a-call', '/privacy', ...LANDINGS.map((l) => l.path)]) {
      const ar = `https://fullcircle-co.com${p === '/' ? '/ar' : `/ar${p}`}`;
      expect(sitemap).toContain(`<loc>https://fullcircle-co.com${p}</loc>`);
      expect(sitemap).toContain(`<loc>${ar}</loc>`);
      // each address names both, twice: once from either language
      expect(sitemap.split(`hreflang="ar" href="${ar}"/>`)).toHaveLength(3);
    }
    expect(sitemap).not.toContain('admin');
    // the portal's sign-in is kept out of search (9 Nov 2026), and out of the sitemap
    expect(sitemap).not.toContain('/track<');
    await page.goto('/track');
    expect(await head('meta[name=robots]')).toBe('noindex, follow');
    const robots = await (await request.get('/robots.txt')).text();
    expect(robots).toContain('Disallow: /admin');
    expect(robots).toContain('Sitemap: https://fullcircle-co.com/sitemap.xml');
  });
});

test.describe('the search pages (9 Nov 2026)', () => {
  for (const l of LANDINGS) {
    test(`${l.path}: its title, facts and buttons fit the screen, and it says what it is`, async ({ page }) => {
      const errors = watchErrors(page);
      await page.goto(l.path);
      await expect(page.locator('h1')).toHaveText(l.h1);
      await expect(page.locator('.phero .lead')).toHaveText(l.lead);
      // nothing wider than the screen (the titles hold long words)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      const box = await page.locator('h1').boundingBox();
      expect(box!.x + box!.width).toBeLessThanOrEqual(page.viewportSize()!.width);
      // the request opens with the page's product picked
      const href = await page.locator('.lcta .btn-red').getAttribute('href');
      expect(href).toBe(l.product ? `/request-a-sample?product=${encodeURIComponent(l.product)}` : '/request-a-sample');
      // the page, its breadcrumb and the making as a service, for search engines
      const graph = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!)['@graph'];
      expect(graph.find((n: any) => n['@type'] === 'WebPage')).toMatchObject({ url: `https://fullcircle-co.com${l.path}` });
      expect(graph.find((n: any) => n['@type'] === 'BreadcrumbList').itemListElement.map((i: any) => i.name)).toEqual(['Home', l.crumb]);
      expect(graph.find((n: any) => n['@type'] === 'Service')).toBeTruthy();
      // every search page links to the others, and the footer lists them all
      for (const k of l.related) await expect(page.locator(`.lrel a[href="${LANDINGS.find((x) => x.key === k)!.path}"]`)).toHaveCount(1);
      await expect(page.locator('footer a[href^="/"]').filter({ hasText: /manufacturer|Private label/ })).toHaveCount(LANDINGS.length);
      expect(errors).toEqual([]);
    });
  }
});

test.describe('the forms send to the backend', () => {
  /** Fills the request form: four picks, the brand and a contact. */
  async function fillRequest(page: Page, contact: string) {
    for (const [k, v] of [['path', 'Scaling'], ['product', 'Denim'], ['qty', '150–500'], ['have', 'A sketch']]) await clickStill(page.locator(`.q[data-k="${k}"] .opt`, { hasText: v }));
    await page.locator('#fBrand').fill('Acme Studio');
    await page.locator('#fContact').fill(contact);
  }

  test('request and booking: a brand with no name yet sends without one', async ({ page }) => {
    const sent = await mockBackend(page);
    await page.goto('/request-a-sample');
    await expect(page.locator('label[for="fBrand"]')).toHaveText('Brand name (optional)');
    await expect(page.locator('#fBrand')).toHaveAttribute('placeholder', 'No name yet? Leave it empty.');
    for (const [k, v] of [['path', 'Starting'], ['product', 'Hoodies']]) await clickStill(page.locator(`.q[data-k="${k}"] .opt`, { hasText: v }));
    await page.locator('#fContact').fill('hello@acme.test');
    await clickStill(page.locator('#send'));
    await expect(page.locator('#sentCode')).toHaveText('FC-2501');
    expect(postedData(sent[0])).toMatchObject({ path: 'Starting', product: 'Hoodies', brand: '' });
    await expect(page.locator('#sentWa')).toHaveAttribute('href', `https://wa.me/201011435406?text=${encodeURIComponent('أهلاً Full Circle، لسه باعتلكم طلب عينة FC-2501.')}`);
    await page.goto('/book-a-call');
    await expect(page.locator('label[for="bBrand"]')).toHaveText('Brand name (optional)');
    await expect(page.locator('#bBrand')).toHaveAttribute('placeholder', 'No name yet? Leave it empty.');
  });

  test('request: the picks, contact, opt-in and source go to the function, its code shows, and WhatsApp opens with it', async ({ page }) => {
    const sent = await mockBackend(page);
    await page.goto('/request-a-sample');
    await fillRequest(page, 'hello@acme.test');
    // an email: no WhatsApp line or opt-in
    await expect(page.locator('#waOpt')).toBeHidden();
    await page.locator('#fContact').fill('0101 143 5406');
    await expect(page.locator('#waOpt')).toBeVisible();
    await expect(page.locator('#waOpt')).toContainText(NOTICE.whatsappReply);
    await expect(page.locator('#fWaUpdates')).not.toBeChecked();
    await page.locator('#fWaUpdates').check();
    await page.locator('#fNote').fill('Raw selvedge');
    // requests take no files: they come later, on WhatsApp
    await expect(page.locator('input[type=file]')).toHaveCount(0);
    await expect(page.locator('#sentWa')).toBeHidden();
    await clickStill(page.locator('#send'));
    await expect(page.locator('#sentCode')).toHaveText('FC-2501');
    await expect(page.locator('#reqCode')).toHaveText('FC-2501');
    expect(sent).toHaveLength(1);
    const data = postedData(sent[0]);
    expect(data).toMatchObject({
      path: 'Scaling', product: 'Denim', qty: '150–500', have: 'A sketch', brand: 'Acme Studio', contact: '0101 143 5406', note: 'Raw selvedge',
      whatsappUpdates: true, notice: NOTICE.version, turnstile: 'XXXX.DUMMY.TOKEN.XXXX',
    });
    // where the visitor came from: here, straight to the form
    expect(data.source).toEqual({ landing: '/request-a-sample' });
    // once sent, the conversation carries on on WhatsApp, with the code ready to send
    await expect(page.locator('#sentWa')).toBeVisible();
    await expect(page.locator('#sentWa')).toHaveText('Continue on WhatsApp');
    await expect(page.locator('#sentWa')).toHaveAttribute('href', `https://wa.me/201011435406?text=${encodeURIComponent('أهلاً Full Circle، لسه باعتلكم طلب عينة FC-2501 (Acme Studio).')}`);
    await expect(page.locator('#sentWa')).toHaveAttribute('target', '_blank');
    await expect(page.locator('#sentBook')).toBeVisible();
    await expect(page.locator('#sentBook')).toHaveAttribute('href', '/book-a-call');
    // a number cannot sign in to Track yet, so the way there is not offered
    await expect(page.locator('#sentTrack')).toBeHidden();
    // once sent, the picks cannot change and the request is not sent twice
    expect(await page.locator('#qs').evaluate((e) => (e as HTMLElement).inert)).toBe(true);
    await expect(page.locator('#send')).toBeHidden();
  });

  test('request: question 05 goes with the request, and the two questions after sending are saved with its key', async ({ page }) => {
    const sent = await mockBackend(page);
    await page.goto('/request-a-sample');
    await fillRequest(page, 'hello@acme.test');
    // any number of extras, kept in the form's order
    await clickStill(page.locator('#opts-also .opt', { hasText: 'Product photos' }));
    await clickStill(page.locator('#opts-also .opt', { hasText: 'Branding' }));
    await expect(page.locator('#opts-also .opt', { hasText: 'Branding' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#srows .srow').last()).toHaveText(/Also\s*Branding \+ Product photos/);
    await clickStill(page.locator('#send'));
    await expect(page.locator('#sentCode')).toHaveText('FC-2501');
    expect(postedData(sent[0]).also).toEqual(['Branding', 'Product photos']);
    // after sending: two optional questions, each saved as it is tapped, with the request's code and key
    await expect(page.locator('#after')).toBeVisible();
    await expect(page.locator('#afterThanks')).toBeHidden();
    await page.locator('#after .aq[data-f="heard"] .opt', { hasText: 'Instagram' }).click();
    await expect(page.locator('#afterThanks')).toBeVisible();
    await page.locator('#after .aq[data-f="sells"] .opt', { hasText: 'Gulf' }).click();
    await expect.poll(() => sent.length).toBe(3);
    expect(postedData(sent[1])).toEqual({ followUp: { code: 'FC-2501', key: FOLLOW_UP_KEY, heard: 'Instagram' } });
    expect(postedData(sent[2])).toEqual({ followUp: { code: 'FC-2501', key: FOLLOW_UP_KEY, heard: 'Instagram', sells: 'Gulf' } });
    await expect(page.locator('#after .aq[data-f="sells"] .opt', { hasText: 'Gulf' })).toHaveAttribute('aria-pressed', 'true');
  });

  test('request: ad tags from the first page travel with the request', async ({ page }, info) => {
    const sent = await mockBackend(page);
    await page.goto('/what-we-make?utm_source=instagram&utm_campaign=denim-drop');
    // to the form without a full load, as a visitor would
    if (isPhone(info)) await page.locator('#mbarGo').click(); else await page.locator('header .hdr-r a.btn-red').click();
    await page.waitForURL((u) => u.pathname === '/request-a-sample');
    await fillRequest(page, 'hello@acme.test');
    await clickStill(page.locator('#send'));
    await expect(page.locator('#sentCode')).toHaveText('FC-2501');
    expect(postedData(sent[0]).source).toEqual({ utm_source: 'instagram', utm_campaign: 'denim-drop', landing: '/what-we-make' });
    expect(postedData(sent[0]).whatsappUpdates).toBeUndefined();
  });

  test('request: the Track link shows only when the server opened a sign-in for the email', async ({ page }) => {
    await mockBackend(page, () => ({ json: { code: 'FC-2501', track: false } }));
    await page.goto('/request-a-sample');
    await fillRequest(page, 'hello@acme.test');
    await clickStill(page.locator('#send'));
    await expect(page.locator('#sentCode')).toHaveText('FC-2501');
    await expect(page.locator('#sentTrack')).toBeHidden();
  });

  test('request: the server can turn it away, and a failed send can be tried again', async ({ page }) => {
    let n = 0;
    await mockBackend(page, () => (++n === 1 ? { status: 400, json: { error: ERRORS.contact, field: 'contact' } } : n === 2 ? { abort: true } : { delayMs: 600 }));
    await page.goto('/request-a-sample');
    await fillRequest(page, 'hello@acme.test');
    await clickStill(page.locator('#send'));
    await expect(page.locator('#err')).toHaveText(ERRORS.contact);
    await expect(page.locator('#fContact')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#fContact')).toBeFocused();
    await clickStill(page.locator('#send'));
    await expect(page.locator('#err')).toHaveText(ERRORS.failed);
    await expect(page.locator('#send')).toHaveText('Request a sample');
    // while it is on its way, the button says so and a second press does nothing
    await page.locator('#send').click();
    await expect(page.locator('#send')).toHaveText('Sending…');
    await expect(page.locator('#send')).toHaveAttribute('aria-disabled', 'true');
    await page.locator('#send').click({ force: true });
    await expect(page.locator('#sentCode')).toHaveText('FC-2501');
    expect(n).toBe(3);
    await expect(page.locator('#err')).toHaveText('');
  });

  test('request: a contact that is neither an email nor a number is caught', async ({ page }) => {
    await page.goto('/request-a-sample');
    await fillRequest(page, 'call me maybe');
    await clickStill(page.locator('#send'));
    await expect(page.locator('#err')).toHaveText(ERRORS.contact);
  });

  test('a send that ends after leaving the page shows on the way back', async ({ page }, info) => {
    await mockBackend(page, () => ({ delayMs: 1500 }));
    await page.goto('/request-a-sample');
    await fillRequest(page, 'hello@acme.test');
    await clickStill(page.locator('#send'));
    await expect(page.locator('#send')).toHaveText('Sending…');
    await openNav(page, '/about', isPhone(info));
    await page.waitForURL('**/about');
    await expect(page.locator('#toast')).toHaveText('FC-2501 / request received', { timeout: 5000 });
    await page.goBack();
    await page.waitForURL((u) => u.pathname === '/request-a-sample');
    await expect(page.locator('#sentCode')).toHaveText('FC-2501');
    await expect(page.locator('.sent-box')).toBeVisible();
    await expect(page.locator('#sentWa')).toHaveAttribute('href', `https://wa.me/201011435406?text=${encodeURIComponent('أهلاً Full Circle، لسه باعتلكم طلب عينة FC-2501 (Acme Studio).')}`);
  });

  test('contact: the message goes to the function, with a WhatsApp line for a number', async ({ page }) => {
    const sent = await mockBackend(page);
    await page.goto('/contact');
    await page.locator('#cName').fill('Sara');
    await page.locator('#cReach').fill('sara@brand.test');
    await expect(page.locator('#cWaLine')).toBeHidden();
    await page.locator('#cReach').fill('+966 50 123 4567');
    await expect(page.locator('#cWaLine')).toHaveText(NOTICE.whatsappReply);
    await page.locator('#cMsg').fill('Hello');
    await page.locator('#cForm button[type=submit]').click();
    await expect(page.locator('#cDone')).toBeVisible();
    expect(postedData(sent[0])).toMatchObject({ name: 'Sara', contact: '+966 50 123 4567', text: 'Hello', notice: NOTICE.version, turnstile: 'XXXX.DUMMY.TOKEN.XXXX' });
  });

  test('contact: a failed send keeps the message and says so', async ({ page }) => {
    await mockBackend(page, () => ({ status: 500, json: { error: ERRORS.failed } }));
    await page.goto('/contact');
    await page.locator('#cName').fill('Sara');
    await page.locator('#cReach').fill('sara@brand.test');
    await page.locator('#cMsg').fill('Hello');
    await page.locator('#cForm button[type=submit]').click();
    await expect(page.locator('#cErr')).toHaveText(ERRORS.failed);
    await expect(page.locator('#cForm')).toBeVisible();
    await expect(page.locator('#cMsg')).toHaveValue('Hello');
  });

  test('no field takes more than the function accepts, so a long answer is never turned away with the wrong line', async ({ page }) => {
    const fields: [string, string[]][] = [
      ['/request-a-sample', ['fBrand:brand', 'fContact:contact', 'fNote:note']],
      ['/contact', ['cName:name', 'cReach:contact', 'cMsg:message']],
      ['/track', ['tId:contact']],
      ['/book-a-call', ['bName:name', 'bPhone:contact', 'bEmail:contact', 'bBrand:brand', 'bNote:note']],
    ];
    for (const [route, ids] of fields) {
      await page.goto(route);
      for (const f of ids) {
        const [id, limit] = f.split(':') as [string, keyof typeof LIMITS];
        await expect(page.locator(`#${id}`), id).toHaveAttribute('maxlength', String(LIMITS[limit]));
      }
    }
    // typed or pasted past the limit, the field keeps what the function takes, emoji and Arabic included
    await page.goto('/request-a-sample');
    await page.locator('#fBrand').fill('ليلى & Co 🧵 '.repeat(30));
    expect((await page.locator('#fBrand').inputValue()).length).toBeLessThanOrEqual(LIMITS.brand);
  });

  test('both forms carry the privacy line, and the privacy notice opens', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/request-a-sample');
    await expect(page.locator('#summary .notice', { hasText: NOTICE.request })).toBeVisible();
    await page.goto('/contact');
    await expect(page.locator('#cForm .notice', { hasText: NOTICE.contact })).toBeVisible();
    await page.locator('#cForm .notice a').click();
    await page.waitForURL('**/privacy');
    await expect(page.locator('h1')).toHaveText('Privacy notice.');
    await expect(page).toHaveTitle('Privacy notice / Full Circle');
    expect(errors).toEqual([]);
  });
});

test.describe('the services (one page since the simpler site, Dec 2026)', () => {
  test('/services: every service on its part, with what you get and the request that starts it, then what we make', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/services');
    await expect(page.locator('h1')).toHaveText('Services.');
    await expect(page.locator('.svc-part h2')).toHaveText(ARCS.map((a) => a.n));
    for (const [p, id] of ['design', 'build', 'launch'].entries()) {
      await expect(page.locator(`#${id} .svc-row b`)).toHaveText(SERVICES.filter((s) => s.part === p).map((s) => s.n));
    }
    for (const s of SERVICES) {
      const row = page.locator(`#svc-${s.key}`);
      await expect(row.locator('.t > span')).toHaveText(s.get);
      await expect(row.locator('.go')).toContainText(s.cta);
      await expect(row).toHaveAttribute('href', `/request-a-sample?want=${s.key}`);
    }
    await expect(page.locator('.svc-make .mcat h3')).toHaveText(MAKE.map((m) => m.n));
    await expect(page.locator('.wait')).toHaveCount(0);
    // the page in the header, and every service on the business's catalog for search engines
    await expect(page.locator('.nav a[aria-current="page"]')).toHaveText('Services');
    const graph = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!)['@graph'];
    const catalog = graph.find((n: any) => n['@type'] === 'Service').hasOfferCatalog;
    expect(catalog.itemListElement.map((c: any) => c.name)).toEqual(ARCS.map((a) => a.n));
    expect(catalog.itemListElement.flatMap((c: any) => c.itemListElement.map((o: any) => o.itemOffered.name))).toEqual(SERVICES.map((s) => s.n));
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(errors).toEqual([]);
  });

  test('a service opens the request with what it picks, and it goes with the request', async ({ page }) => {
    const sent = await mockBackend(page);
    await page.goto('/services');
    await clickStill(page.locator('#svc-brand'));
    await expect(page).toHaveURL(/\/request-a-sample\?want=brand$/);
    await expect(page.locator('#opts-path .opt[aria-pressed="true"]')).toHaveText('Starting');
    await expect(page.locator('#opts-also .opt[aria-pressed="true"]')).toHaveText(['Branding']);
    await page.goto('/request-a-sample?want=design');
    await expect(page.locator('#opts-have .opt[aria-pressed="true"]')).toHaveText('An idea');
    await page.goto('/request-a-sample?want=production');
    await expect(page.locator('#opts-path .opt[aria-pressed="true"]')).toHaveText('Scaling');
    // the new options of question 05, sent as the form shows them
    await page.goto('/request-a-sample?want=store');
    await expect(page.locator('#opts-also .opt')).toHaveText(['Branding', 'Tech pack', 'Patterns', 'Product photos', 'Ad creatives', 'Online store (Shopify)']);
    await clickStill(page.locator('#opts-also .opt', { hasText: 'Tech pack' }));
    await expect(page.locator('#srows .srow').last()).toHaveText(/Also\s*Tech pack \+ Online store \(Shopify\)/);
    for (const [k, v] of [['path', 'Starting'], ['product', 'Tees']]) await clickStill(page.locator(`.q[data-k="${k}"] .opt`, { hasText: v }));
    await page.locator('#fContact').fill('hello@acme.test');
    await clickStill(page.locator('#send'));
    await expect(page.locator('#sentCode')).toHaveText('FC-2501');
    expect(postedData(sent[0]).also).toEqual(['Tech pack', 'Online store (Shopify)']);
    // an unknown service picks nothing
    await page.goto('/services');
    await page.goto('/request-a-sample?want=__proto__');
    await expect(page.locator('#qs .opt[aria-pressed="true"]')).toHaveCount(0);
  });

  test('Home: eleven jobs on the three parts, and a link to every service', async ({ page }) => {
    await page.goto('/');
    expect(ARCS.flatMap((a) => a.steps)).toHaveLength(11);
    await expect(page.locator('#h-how h2')).toHaveText('Eleven jobs. One circle.');
    await expect(page.locator('#steps .chips li')).toHaveText(ARCS.flatMap((a) => a.steps));
    await expect(page.locator('.howlinks a')).toHaveText(['All services', 'The full process']);
    await page.goto('/services#svc-store');
    await expect(page.locator('#svc-store')).toBeInViewport();
  });
});

test('About: the floor waits, hidden, until its real photos are in or a figure is filled (5 Dec 2026)', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/about');
  // a build that is not a Cloudflare preview shows nothing that is still to come
  await expect(page.locator('.floor')).toHaveCount(0);
  await expect(page.locator('.wait, .figs-wait')).toHaveCount(0);
  await expect(page.locator('.phero .bgimg img')).toHaveCount(0);
  expect(await (await page.request.get('/about.md')).text()).not.toContain('The floor');
  expect(errors).toEqual([]);
});

