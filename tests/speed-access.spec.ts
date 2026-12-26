// Speed and access details of the production build: pages fetched ahead, each page's own script split out
// of the main one, the cursor loop sleeping when nothing moves, and what screen readers and keyboards get.
// Runs at 1440×900, 390×844 and 375×667.
import { expect, test, type Page } from '@playwright/test';
import { isPhone, mockBackend } from './helpers';

test.beforeEach(async ({ page }) => {
  // no test reaches the real backend; the 3D mark is not what these are about (it falls back to the flat mark)
  await mockBackend(page);
  await page.route(/\/_astro\/three\.module[^/]*\.js$/, (route) => route.fulfill({ body: 'throw new Error("3D off in this test")', contentType: 'text/javascript' }));
});

/** The page features split out of the main script, by the chunk names the build gives them. */
const SPLIT = /\/_astro\/(request|track|track-demo|book|contact|demo-order|garment|builder|builder-3d|ar-scripts)\.[\w-]+\.js$/;

/** Every script the page fetches, as it fetches it. */
function scriptsOf(page: Page) {
  const seen: string[] = [];
  page.on('request', (r) => { if (r.resourceType() === 'script') seen.push(new URL(r.url()).pathname); });
  return seen;
}

test.describe('loading', () => {
  test('Home fetches none of the other pages\' scripts, nor the Arabic words; a page opened straight away is ready on load', async ({ page }) => {
    const seen = scriptsOf(page);
    await page.goto('/');
    await page.waitForTimeout(1500);
    expect(seen.filter((s) => SPLIT.test(s))).toEqual([]);
    // opened directly, a page's own script has mounted by the time the page has loaded (no click goes unheard)
    await page.goto('/request-a-sample?product=Denim');
    expect(await page.locator('#opts-product .opt', { hasText: 'Denim' }).getAttribute('aria-pressed')).toBe('true');
    await page.goto('/contact');
    await page.locator('#cForm button[type=submit]').click();
    await expect(page.locator('#cErr')).not.toBeEmpty();
    expect(page.url()).toMatch(/\/contact$/);
  });

  test('a split-out page works on its first visit by a link, and keeps its state when you come back', async ({ page }, info) => {
    await page.goto('/about');
    const go = isPhone(info) ? page.locator('#mbarGo') : page.locator('header a.btn-red[href="/request-a-sample"]').first();
    if (isPhone(info)) await page.evaluate(() => window.scrollTo(0, 400));
    await go.click();
    await page.waitForURL('**/request-a-sample');
    const hoodies = page.locator('#opts-product .opt', { hasText: 'Hoodies' });
    await hoodies.click();
    await expect(hoodies).toHaveAttribute('aria-pressed', 'true');
    await page.goBack();
    await page.waitForURL('**/about');
    await page.goForward();
    await page.waitForURL('**/request-a-sample');
    await expect(page.locator('#opts-product .opt', { hasText: 'Hoodies' })).toHaveAttribute('aria-pressed', 'true');
  });

  test('desktop: a link the mouse rests on is fetched ahead, with its page\'s own script', async ({ page }, info) => {
    test.skip(isPhone(info), 'a mouse');
    await page.goto('/about');
    await page.waitForTimeout(1000);
    const script = page.waitForRequest((r) => SPLIT.test(new URL(r.url()).pathname) && /\/request\./.test(r.url()));
    await page.locator('header a.btn-red[href="/request-a-sample"]').first().hover();
    await script;
    await expect(page.locator('head link[rel=prefetch][href$="/request-a-sample"]')).toHaveCount(1);
  });

  test('phone: a link a finger touches is fetched ahead, with its page\'s own script', async ({ page }, info) => {
    test.skip(!isPhone(info), 'a finger');
    await page.goto('/about');
    await page.waitForTimeout(1000);
    const script = page.waitForRequest((r) => /\/_astro\/contact\.[\w-]+\.js$/.test(r.url()));
    // the footer's link, touched as the start of a tap (the click is not needed for the fetch)
    await page.locator('footer a[href="/contact"]').first().dispatchEvent('touchstart');
    await script;
    await expect(page.locator('head link[rel=prefetch][href$="/contact"]')).toHaveCount(1);
  });

  test('desktop: the cursor loop sleeps once the pointer is still, and wakes when it moves', async ({ page }, info) => {
    test.skip(isPhone(info), 'the cursor ring is for a mouse');
    await page.addInitScript(() => {
      const w = window as unknown as { __frames: number };
      w.__frames = 0;
      const raf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (cb) => raf((t) => { w.__frames++; cb(t); });
    });
    await page.goto('/about');
    await page.mouse.move(700, 300);
    await page.mouse.move(900, 500, { steps: 5 });
    const frames = () => page.evaluate(() => (window as unknown as { __frames: number }).__frames);
    // the ring catches up and the lights settle within a few seconds; then it asks for no frames (a running
    // loop asks for about 60 a second)
    await expect.poll(async () => { const a = await frames(); await page.waitForTimeout(1000); return (await frames()) - a; }, { timeout: 20_000 }).toBeLessThanOrEqual(2);
    const before = await frames();
    await page.mouse.move(400, 400, { steps: 3 });
    await expect.poll(frames).toBeGreaterThan(before);
  });
});

test.describe('access', () => {
  test('what we make: each category\'s Request a sample says which category it is for', async ({ page }) => {
    await page.goto('/what-we-make');
    for (const n of ['Denim', 'Tees + tops', 'Hoodies + sweats', 'Shirts + tailoring', 'Jackets', 'Knitwear']) {
      await expect(page.getByRole('link', { name: `Request a sample for ${n}`, exact: true })).toHaveCount(1);
    }
    // the words added are for screen readers only: the button looks the same
    expect(await page.locator('.mcat .mfoot .btn-red .vh').first().evaluate((el) => el.getBoundingClientRect().width)).toBeLessThanOrEqual(1);
  });

  test('home: a screen reader hears the final figure while it counts up', async ({ page }) => {
    await page.goto('/');
    const fact = page.locator('.facts .fi b').first();
    for (let i = 0; i < 12; i++) {
      await expect(fact).toMatchAriaSnapshot('- text: From 60 pcs');
      await page.waitForTimeout(80);
    }
    await expect(fact.locator('[data-count]')).not.toHaveAttribute('aria-hidden', 'true');
    await expect(fact.locator('.vh')).toHaveCount(0);
    await expect(fact).toHaveText('From 60 pcs');
  });

  test('phone: a control that takes focus is kept clear of the bottom bar', async ({ page }, info) => {
    test.skip(!isPhone(info), 'the bottom bar is on phones');
    await page.goto('/what-we-make');
    await expect(page.locator('#mbar')).toHaveClass(/show/);
    // the button sits in the screen but under the bar: focus brings it up above the bar (a smooth scroll; the
    // bar's place is where it rests, as it may still be sliding in)
    const btn = page.locator('.mcat .mfoot .btn-red').nth(1);
    await btn.evaluate((el) => window.scrollTo({ top: scrollY + el.getBoundingClientRect().bottom - innerHeight + 16, behavior: 'instant' }));
    expect(await btn.evaluate((el) => el.getBoundingClientRect().bottom > document.getElementById('mbar')!.offsetTop)).toBe(true);
    await btn.focus();
    await expect.poll(() => btn.evaluate((el) => document.getElementById('mbar')!.offsetTop - el.getBoundingClientRect().bottom)).toBeGreaterThanOrEqual(0);
  });
});
