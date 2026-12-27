// Design your sample (26 Dec 2026): a piece is built step by step, its spec sheet is kept in the browser, and it
// goes with the sample request. No test here reaches the real backend (mockBackend).
import { expect, test, type Page } from '@playwright/test';
import { isPhone, mockBackend, no3d, postedData, watchErrors } from './helpers';

const next = (page: Page) => page.locator('#dysNext').click();
const pick = (page: Page, k: string, v: string) => page.locator(`#dysBody [data-k="${k}"][data-v="${v}"]`).click();
const onStep = (page: Page, k: string) => expect(page.locator('#dys')).toHaveAttribute('data-step', k);
const rowsOf = (page: Page, n = 0) => page.locator('.sh-pc').nth(n).locator('dl > div').evaluateAll((els) => Object.fromEntries(els.map((e) => [e.querySelector('dt')!.textContent, e.querySelector('dd')!.textContent])));

/** An oversized hoodie with a back print, in two colours, to the end; its 3D has tests of its own. */
async function buildHoodie(page: Page) {
  await no3d(page);
  await page.goto('/design-your-sample');
  await onStep(page, 'product');
  await page.locator('[data-piece="hoodie"]').click();
  await next(page); await onStep(page, 'fit');
  await pick(page, 'fit', 'Oversized');
  await next(page); await onStep(page, 'logo');
  await pick(page, 'logo', 'Screen print'); await pick(page, 'place', 'Back');
  await next(page); await onStep(page, 'fabric');
  await pick(page, 'fabric', 'French terry');
  // it opens in grey: two more go on, and the grey comes off
  await page.locator('[data-colour="Bone"]').click(); await page.locator('[data-colour="Navy"]').click(); await page.locator('[data-colour="Grey"]').click();
  await next(page); await onStep(page, 'trims');
  await pick(page, 'cord', 'No cord');
  // with no cord there are no tips to pick
  await expect(page.locator('#dysBody [data-k="tips"]')).toHaveCount(0);
  await next(page); await onStep(page, 'details');
  await pick(page, 'pocket', 'Split pocket');
  await next(page); await onStep(page, 'qty');
  await page.locator('[data-qin="Bone"]').fill('80'); await page.locator('[data-qin="Bone"]').blur();
  await page.locator('[data-qty="Navy"][data-d="10"]').click();
  await next(page); await onStep(page, 'ship');
  await pick(page, 'pack', 'Branded box'); await pick(page, 'ship', 'Gulf'); await pick(page, 'ship', 'Egypt');
  await next(page); await onStep(page, 'also');
  await pick(page, 'also', 'Product photos');
  await next(page); await onStep(page, 'done');
}

test('a piece built step by step becomes a spec sheet, and goes with the request', async ({ page }) => {
  const errors = watchErrors(page), sent = await mockBackend(page);
  await buildHoodie(page);
  await expect(page.locator('#dysSheet')).toBeVisible();
  const rows = await rowsOf(page);
  expect(rows).toMatchObject({ Fit: 'Oversized', 'Your logo': 'Screen print / Back', Fabric: 'French terry', Colour: 'Bone × 80 + Navy × 40', Drawcord: 'No cord', Pocket: 'Split pocket', Total: '120 pcs (meets the minimum)' });
  expect(rows).not.toHaveProperty('Cord tips');
  await expect(page.locator('.sh-foot')).toContainText('Branded box');
  await expect(page.locator('.sh-foot')).toContainText('Egypt + Gulf');
  // front and back, side by side
  await expect(page.locator('.sh-fig img')).toHaveCount(2);

  // it is still there after leaving and coming back
  await page.reload();
  await onStep(page, 'done');
  expect(await rowsOf(page)).toEqual(rows);

  await page.locator('.sh-act a.btn-red').click();
  await page.waitForURL((u) => u.pathname === '/request-a-sample');
  await expect(page.locator('#qDesign')).toBeVisible();
  await expect(page.locator('#dsList li')).toHaveText(['Hoodie / Oversized / French terry / Bone × 80 + Navy × 40']);
  // it answers the product and the quantity
  for (const k of ['product', 'qty']) await expect(page.locator(`.q[data-k="${k}"]`)).toBeHidden();
  await expect(page.locator('#srows .srow').nth(1)).toContainText('Hoodie');
  await expect(page.locator('#srows .srow').nth(2)).toContainText('120 pcs');
  await expect(page.locator('#opts-also .opt[aria-pressed="true"]')).toHaveText(['Product photos']);

  await page.locator('.q[data-k="path"] .opt', { hasText: 'Starting' }).click();
  await page.locator('#fContact').fill('lina@brand.test');
  await page.locator('#send').click();
  await expect(page.locator('#sentCode')).toHaveText('FC-2501');
  expect(sent).toHaveLength(1);
  expect(postedData(sent[0])).toMatchObject({
    path: 'Starting', product: 'Hoodies', qty: '60–150', also: ['Product photos'], lang: 'en',
    sample: { pieces: [{ piece: 'Hoodie', picks: { fit: 'Oversized', logo: 'Screen print', place: 'Back', cord: 'No cord' }, colours: [{ n: 'Bone', qty: 80 }, { n: 'Navy', qty: 40 }] }], pack: 'Branded box', ship: ['Egypt', 'Gulf'] },
  });
  // sent: the next design starts fresh
  await page.goto('/design-your-sample');
  await onStep(page, 'product');
  expect(errors).toEqual([]);
});

test('a second piece shares the packing and the launch, and either can be changed or removed', async ({ page }) => {
  await buildHoodie(page);
  await page.locator('#dysAdd').click();
  await onStep(page, 'product');
  await page.locator('[data-piece="jeans"]').click();
  for (const k of ['fit', 'logo', 'fabric', 'trims', 'details', 'qty']) { await next(page); await onStep(page, k); }
  // denim's minimum is per colour, and says so when a run is under it
  await expect(page.locator('.dys-min')).toHaveText('Meets the minimum: 150 per colour.');
  await page.locator('[data-qty][data-d="-10"]').click();
  await expect(page.locator('.dys-min')).toContainText('The minimum here is 150 per colour.');
  await next(page); await onStep(page, 'done');
  await expect(page.locator('.sh-pc h3')).toHaveText(['Hoodie', 'Jeans']);
  expect(await rowsOf(page, 1)).toMatchObject({ Wash: 'Stone wash × 140', Total: '140 pcs (the minimum is 150 per colour)' });
  await page.locator('[data-edit="0"]').click();
  await onStep(page, 'fit');
  await pick(page, 'fit', 'Boxy');
  await page.locator('[data-sheet]').click();
  expect(await rowsOf(page)).toMatchObject({ Fit: 'Boxy' });
  await page.locator('[data-del="1"]').click();
  await expect(page.locator('.sh-pc h3')).toHaveText(['Hoodie']);
});

test('the request can go without the design, and a link to another product leaves it behind', async ({ page }) => {
  const sent = await mockBackend(page);
  await buildHoodie(page);
  await page.goto('/request-a-sample');
  await expect(page.locator('#qDesign')).toBeVisible();
  await page.locator('#dsDrop').click();
  await expect(page.locator('#qDesign')).toBeHidden();
  await expect(page.locator('.q[data-k="product"]')).toBeVisible();
  await expect(page.locator('.q[data-k="product"] .opt[aria-pressed="true"]')).toHaveCount(0);
  await page.goto('/request-a-sample?product=Denim');
  await expect(page.locator('#qDesign')).toBeHidden();
  await expect(page.locator('.q[data-k="product"] .opt[aria-pressed="true"]')).toHaveText('Denim');
  await page.locator('.q[data-k="path"] .opt', { hasText: 'Scaling' }).click();
  await page.locator('#fContact').fill('0101 143 5406');
  await page.locator('#send').click();
  await expect(page.locator('#sentCode')).toHaveText('FC-2501');
  expect(postedData(sent[0])).not.toHaveProperty('sample');
});

test('a link to a piece opens on it; on a phone the builder has the one red button', async ({ page }, info) => {
  await page.goto('/design-your-sample?piece=jacket');
  await expect(page.locator('[data-piece="jacket"]')).toHaveAttribute('aria-pressed', 'true');
  await next(page);
  // a jacket's style brings its usual closing, until the brand picks one
  await pick(page, 'style', 'Bomber');
  await page.locator('#dysRail button[data-i="4"]').click();
  await expect(page.locator('#dysBody [data-k="closing"][aria-pressed="true"]')).toHaveText('Metal zip');
  if (isPhone(info)) await expect(page.locator('#mbar')).toBeHidden();
  // a pick keeps the keyboard's place
  await page.locator('#dysBody [data-k="closing"][data-v="Snaps"]').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#dysBody [data-k="closing"][data-v="Snaps"]')).toBeFocused();
});

/** The photo on show, of the 24 taken round the piece. */
const side = (page: Page) => page.locator('#dys3d').getAttribute('data-side').then(Number);
const press = (page: Page, v: 'front' | 'back') => page.locator(`.dys-views button[data-v="${v}"]`).click();

test('the piece is a photographed garment: it turns by its buttons, a drag and the arrow keys, and shows what was just put on it', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); // it turns at once
  const errors = watchErrors(page), spins = new Set<string>();
  page.on('request', (r) => { const m = r.url().match(/\/studio\/\d+\/spin\/([\w-]+)\/\d\d\.webp$/); if (m) spins.add(m[1]); });
  await page.goto('/design-your-sample?piece=sweatshirt');
  const stage = page.locator('#dysStage'), cv = page.locator('#dys3d');
  // on a phone the piece shows from the second step
  await next(page); await onStep(page, 'fit');
  await expect(stage).toHaveClass(/has3d/, { timeout: 30_000 });
  await expect(page.locator('#dysStill')).toHaveCSS('opacity', '0');
  await expect.poll(() => side(page)).toBe(1);
  await press(page, 'back');
  await expect.poll(() => side(page)).toBe(13);
  await expect(page.locator('.dys-views button[data-v="back"]')).toHaveAttribute('aria-pressed', 'true');
  await press(page, 'front');
  await expect.poll(() => side(page)).toBe(1);
  // the arrow keys, a photo at a time
  await cv.focus();
  await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft');
  await expect.poll(() => side(page)).toBe(3);
  await press(page, 'front');
  await expect.poll(() => side(page)).toBe(1);
  // a drag: a mouse, or a finger sideways
  const box = (await cv.boundingBox())!, y = box.y + box.height / 2, from = box.x + box.width * 0.35, to = box.x + box.width * 0.6;
  if (isPhone(info)) {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: from, y }] });
    for (let k = 1; k <= 6; k++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: from + ((to - from) * k) / 6, y }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  } else { await page.mouse.move(from, y); await page.mouse.down(); await page.mouse.move(to, y, { steps: 6 }); await page.mouse.up(); }
  await expect.poll(() => side(page)).not.toBe(1);
  // on the logo step it turns to where the logo goes, and to the neck for the label
  await next(page); await onStep(page, 'logo');
  await pick(page, 'place', 'Back');
  await expect.poll(() => side(page)).toBe(13);
  await pick(page, 'place', 'Sleeve');
  await expect.poll(() => side(page)).toBe(4);
  await pick(page, 'label', 'Leather patch');
  await expect.poll(() => side(page)).toBe(0);
  // a phone takes the graphics back while the page is away: the piece is there again once they return
  await press(page, 'back');
  await expect.poll(() => side(page)).toBe(13);
  await cv.evaluate((c: HTMLCanvasElement) => {
    const graphics = c.getContext('webgl2')!.getExtension('WEBGL_lose_context')!;
    c.addEventListener('webglcontextlost', () => { delete c.dataset.side; setTimeout(() => graphics.restoreContext(), 50); }, { once: true });
    graphics.loseContext();
  });
  await expect(cv).not.toHaveAttribute('data-side', /./);
  await expect.poll(() => side(page)).toBe(13);
  expect([...spins]).toEqual(['sweatshirt']);
  expect(errors).toEqual([]);
});

test('the hoodies are live in 3D: they turn as the others do, and change places with a photographed piece', async ({ page }) => {
  test.slow(); // drawn by the processor here
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = watchErrors(page), stage = page.locator('#dysStage'), live = page.locator('#dysStage canvas[data-sewn]'), at = () => live.getAttribute('data-side').then(Number);
  await page.goto('/design-your-sample?piece=ziphoodie');
  await next(page); await onStep(page, 'fit');
  await expect(stage).toHaveClass(/has3d/, { timeout: 60_000 });
  await expect(live).toBeVisible(); await expect(page.locator('#dys3d')).toBeHidden();
  await expect.poll(at).toBe(1);
  await press(page, 'back');
  await expect.poll(at).toBe(13);
  await expect(page.locator('.dys-views button[data-v="back"]')).toHaveAttribute('aria-pressed', 'true');
  // a fit with a model of its own asks for it
  const boxy = page.waitForRequest(/hoodie-boxy[^/]*\.fcm$/);
  await pick(page, 'fit', 'Boxy');
  await boxy;
  await page.locator('#dysBack').click(); await onStep(page, 'product');
  await page.locator('#dysBody [data-piece="tee"]').click();
  await next(page); await onStep(page, 'fit');
  await expect(page.locator('#dys3d')).toBeVisible({ timeout: 30_000 }); await expect(live).toBeHidden();
  await expect(stage).toHaveClass(/has3d/);
  expect(errors).toEqual([]);
});

test('another cut is another garment; a piece whose photos do not come stays as its still', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const asked: string[] = [];
  await page.route(/\/spin\/jeans-flare\/\d\d\.webp$/, (r) => { asked.push(r.request().url()); return r.abort(); });
  await page.goto('/design-your-sample?piece=jeans');
  await next(page); await onStep(page, 'fit');
  await expect(page.locator('#dysStage')).toHaveClass(/has3d/, { timeout: 30_000 });
  const baggy = page.waitForRequest(/\/spin\/jeans-baggy\/01\.webp$/);
  await pick(page, 'fit', 'Baggy');
  await baggy;
  await pick(page, 'fit', 'Flare');
  await expect.poll(() => asked.length).toBeGreaterThan(0);
  // what was on show stays, and the step goes on
  await expect(page.locator('#dysStage')).toHaveClass(/has3d/);
  await next(page); await onStep(page, 'logo');
});

test('with no 3D the piece is its own still photo, and the sheet has it', async ({ page }) => {
  await buildHoodie(page);
  await expect(page.locator('#dysStage')).not.toHaveClass(/has3d/);
  await expect.poll(() => page.locator('#dysStill').evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(300);
  await expect.poll(() => page.locator('.sh-fig img').first().evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(300);
});
