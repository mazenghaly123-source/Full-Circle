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
  await page.locator('[data-colour="Bone"]').click(); await page.locator('[data-colour="Black"]').click(); await page.locator('[data-colour="Navy"]').click();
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
  await expect(page.locator('.sh-fig svg')).toHaveCount(2);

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
  expect(await rowsOf(page, 1)).toMatchObject({ Wash: 'Raw × 140', Total: '140 pcs (the minimum is 150 per colour)' });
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
  await expect(page.locator('#dysStage')).toHaveAttribute('data-view', '3d');
  if (isPhone(info)) await expect(page.locator('#mbar')).toBeHidden();
  // a pick keeps the keyboard's place
  await page.locator('#dysBody [data-k="closing"][data-v="Snaps"]').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#dysBody [data-k="closing"][data-v="Snaps"]')).toBeFocused();
});

test('the hoodies are sewn garments: one model for each fit, asked for when 3D needs it', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); // one picture for each change: the tests draw without a graphics card
  const errors = watchErrors(page), models: string[] = [];
  page.on('request', (r) => { const m = r.url().match(/hoodie-(\w+)\.[\w-]+\.fcm$/); if (m) models.push(m[1]); });
  await page.goto('/design-your-sample?piece=hoodie');
  const stage = page.locator('#dysStage');
  await next(page); await onStep(page, 'fit');
  await next(page); await onStep(page, 'logo');
  expect(models).toEqual([]);
  await next(page); await onStep(page, 'fabric');
  await expect(stage).toHaveClass(/has3d/, { timeout: 30_000 });
  await expect(page.locator('#dysFlat')).toHaveCSS('opacity', '0');
  expect(models).toEqual(['regular']);
  // a cropped or a slim one is made from the regular; an oversized one has a model of its own
  await page.locator('#dysRail button[data-i="1"]').click();
  await page.locator('.dys-views button[data-v="3d"]').click();
  await pick(page, 'fit', 'Cropped');
  await pick(page, 'fit', 'Oversized');
  await expect.poll(() => models).toEqual(['regular', 'oversized']);
  await expect(stage).toHaveClass(/has3d/);
  expect(errors).toEqual([]);
});

test('a hoodie whose model does not come is drawn instead', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('**/*.fcm', (r) => r.abort());
  await page.goto('/design-your-sample?piece=ziphoodie');
  for (const k of ['fit', 'logo', 'fabric']) { await next(page); await onStep(page, k); }
  await expect(page.locator('#dysStage')).toHaveClass(/has3d/, { timeout: 30_000 });
  await pick(page, 'fabric', 'French terry');
  await expect(page.locator('#dysStage')).toHaveClass(/has3d/);
});
