// The Arabic site (26 Dec 2026): every public page again under /ar, in Arabic, read right to left. What it sends is
// the same as the English site sends (the server's words are English), marked with its language. Its words are
// checked in tests/unit/arabic.spec.ts; no test here reaches the real backend.
import { expect, test, type Page } from '@playwright/test';
import { listMarkdownRoutes } from '../src/md/registry';
import { isPhone, mockBackend, mockCalendar, mockPortal, no3d, postedData, signInPortal, watchErrors } from './helpers';

const PATHS = [...listMarkdownRoutes().map((r) => r.path)];
const arabic = (path: string) => (path === '/' ? '/ar' : `/ar${path}`);

/** Latin that belongs on an Arabic page: names, codes, sizes, and what is printed on the drawn labels and buttons. */
const LATIN = /Sketchfab|CC BY 4\.0|Mint|Poly Haven|Full Circle|FULL CIRCLE|English|Google Analytics|Google|Cloudflare|Supabase|Resend|Meta|Shopify|Private label|DTF|PDF|\bIP\b|\b3D\b|FC-(NEW|\d+)|\b(XS|S|M|L|XL|XXL|4XL)\b|\b0?\d ?V\b|\bV\b|fullcircleworks\.co@gmail\.com|@fullcircle_eg|YOUR|BRAND|LOGO|100% COTTON|MADE IN|EGYPT/g;
/** Every line of text on the page (and the names assistive tech reads) that still has Latin words in it. */
const latinLeft = async (page: Page) => {
  const said = await page.evaluate(() => {
    const out: string[] = [];
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) if (!n.parentElement!.closest('script,style,noscript,[translate=no]')) out.push(n.textContent!.trim());
    for (const el of document.querySelectorAll('[aria-label],[alt],[placeholder],[title]')) for (const a of ['aria-label', 'alt', 'placeholder', 'title']) out.push(el.getAttribute(a) ?? '');
    return [document.title, ...out];
  });
  return [...new Set(said.filter((s) => /[A-Za-z]{2,}/.test(s.replace(LATIN, ''))))];
};

for (const path of PATHS) {
  test(`${arabic(path)}: in Arabic, right to left, and nothing left in English`, async ({ page }) => {
    const errors = watchErrors(page);
    await mockBackend(page); await mockCalendar(page);
    await page.goto(arabic(path));
    await page.waitForTimeout(500);
    const html = page.locator('html');
    await expect(html).toHaveAttribute('lang', 'ar');
    await expect(html).toHaveAttribute('dir', 'rtl');
    expect(await latinLeft(page)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    // its links stay in Arabic, but for the way to English and the files
    const out = await page.evaluate(() => [...document.querySelectorAll<HTMLAnchorElement>('a[href^="/"]')].filter((a) => !/^\/ar(?=[/?#]|$)/.test(a.getAttribute('href')!) && a.lang !== 'en').map((a) => a.getAttribute('href')));
    expect(out).toEqual([]);
    // the two languages point at each other
    const site = 'https://fullcircle-co.com';
    for (const [lang, p] of [['en', path], ['ar', arabic(path)], ['x-default', path]]) await expect(page.locator(`head link[rel=alternate][hreflang="${lang}"]`)).toHaveAttribute('href', site + p);
    await expect(page.locator('head link[rel=canonical]')).toHaveAttribute('href', site + arabic(path));
    expect(errors).toEqual([]);
  });
}

test('the switch goes to the same page in the other language, and back', async ({ page }) => {
  await page.goto('/services');
  const over = page.locator('.hdr-lang');
  await expect(over).toHaveText('العربية');
  await expect(over).toBeVisible();
  await over.click();
  await page.waitForURL((u) => u.pathname === '/ar/services');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('h1')).toHaveText('الخدمات.');
  await expect(page.locator('.hdr-lang')).toHaveText('English');
  await page.locator('.hdr-lang').click();
  await page.waitForURL((u) => u.pathname === '/services');
  await expect(page.locator('html')).not.toHaveAttribute('dir', 'rtl');
  await expect(page.locator('h1')).toHaveText('Services.');
});

test('moving between pages stays in Arabic, and the phone bar and menu with it', async ({ page }, info) => {
  const errors = watchErrors(page);
  await page.goto('/ar');
  await page.evaluate(() => { (window as unknown as { __same: boolean }).__same = true; });
  if (isPhone(info)) {
    await expect(page.locator('#mbarGo')).toHaveText('اطلب عينة');
    await page.locator('#burger').click();
    await expect(page.locator('#burger')).toHaveAttribute('aria-label', 'أغلق القائمة');
    await page.locator('.mmenu a[href="/ar/how-it-works"]').click();
  } else await page.locator('.nav a[href="/ar/how-it-works"]').click();
  await page.waitForURL((u) => u.pathname === '/ar/how-it-works');
  await expect(page.locator('h1')).toHaveText('ثلاث مراحل. دائرة واحدة.');
  // the same document: the stylesheet and the words carry over
  expect(await page.evaluate(() => (window as unknown as { __same?: boolean }).__same)).toBe(true);
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('#yoStage')).toHaveText('تصميم / هوية البراند');
  await page.locator('#yoProducts .opt[data-v="Hoodies"]').click();
  await expect(page.locator('#yoBrief')).toContainText('هوديات / ميلتون');
  expect(errors).toEqual([]);
});

test('a page that does not exist says so in Arabic', async ({ request }) => {
  // Workers answers /ar/… with the nearest 404 page, which is this one (wrangler.jsonc, "404-page")
  const html = await (await request.get('/ar/404')).text();
  expect(html).toContain('<html lang="ar" dir="rtl">');
  expect(html).toContain('خرجت عن الدائرة.');
  expect(html).toContain('<meta name="robots" content="noindex">');
});

test('a piece designed in Arabic is sent in the words the server knows, marked Arabic', async ({ page }) => {
  const errors = watchErrors(page), sent = await mockBackend(page);
  const next = () => page.locator('#dysNext').click(), pick = (k: string, v: string) => page.locator(`#dysBody [data-k="${k}"][data-v="${v}"]`).click();
  await no3d(page);
  await page.goto('/ar/design-your-sample');
  await page.locator('[data-piece="hoodie"]').click(); await next();
  await pick('fit', 'Oversized'); await next();
  await pick('logo', 'Screen print'); await pick('place', 'Back'); await next();
  await pick('fabric', 'French terry'); await page.locator('[data-colour="Bone"]').click(); await page.locator('[data-colour="Grey"]').click();
  expect(await latinLeft(page)).toEqual([]);
  for (let i = 0; i < 4; i++) await next();
  await pick('pack', 'Branded box'); await pick('ship', 'Gulf');
  expect(await latinLeft(page)).toEqual([]);
  await next(); await pick('also', 'Product photos'); await next();
  await expect(page.locator('#dysSheet')).toBeVisible();
  const rows = await page.locator('.sh-pc dl > div').evaluateAll((els) => Object.fromEntries(els.map((e) => [e.querySelector('dt')!.textContent, e.querySelector('dd')!.textContent])));
  expect(rows).toMatchObject({ 'القَصّة': 'أوفرسايز', اللوجو: 'سلك سكرين / الظهر', القماش: 'فرينش تيري', اللون: 'سكري × 60', المجموع: '60 قطعة (يحقق الحد الأدنى)' });
  expect(await latinLeft(page)).toEqual([]);

  await page.locator('.sh-act a.btn-red').click();
  await page.waitForURL((u) => u.pathname === '/ar/request-a-sample');
  await expect(page.locator('#dsList li')).toHaveText(['هودي / أوفرسايز / فرينش تيري / سكري × 60']);
  await page.locator('#send').click();
  await expect(page.locator('#err')).toHaveText('اختر مرحلة البراند والمنتج');
  await page.locator('.q[data-k="path"] .opt[data-v="Scaling"]').click();
  await page.locator('#fContact').fill('01011435406');
  await expect(page.locator('#waOpt')).toContainText('سنرد عليك على واتساب.');
  await page.locator('#fWaUpdates').check();
  expect(await latinLeft(page)).toEqual([]);
  await page.locator('#send').click();
  await expect(page.locator('#sentCode')).toHaveText('FC-2501');
  expect(sent).toHaveLength(1);
  expect(postedData(sent[0])).toMatchObject({
    lang: 'ar', path: 'Scaling', product: 'Hoodies', qty: '60–150', also: ['Product photos'], whatsappUpdates: true,
    sample: { pieces: [{ piece: 'Hoodie', picks: { fit: 'Oversized', logo: 'Screen print', place: 'Back', fabric: 'French terry' }, colours: [{ n: 'Bone', qty: 60 }] }], pack: 'Branded box', ship: ['Gulf'] },
  });
  expect(await latinLeft(page)).toEqual([]);
  // the two questions after it too
  await page.locator('#after .opt[data-v="Instagram"]').click();
  await expect.poll(() => sent.length).toBe(2);
  expect(postedData(sent[1])).toMatchObject({ followUp: { heard: 'Instagram' } });
  expect(errors).toEqual([]);
});

test('a design carries over when the language changes', async ({ page }) => {
  await page.goto('/design-your-sample');
  await page.locator('[data-piece="tee"]').click();
  await page.locator('#dysNext').click();
  await page.locator('#dysBody [data-k="fit"][data-v="Boxy"]').click();
  await page.locator('.hdr-lang').click();
  await page.waitForURL((u) => u.pathname === '/ar/design-your-sample');
  await expect(page.locator('#dys')).toHaveAttribute('data-step', 'fit');
  await expect(page.locator('#dysBody [data-k="fit"][aria-pressed="true"]')).toHaveText('بوكسي');
});

test('a call booked in Arabic: Arabic days, and the same booking', async ({ page }) => {
  const errors = watchErrors(page), { sent, days } = await mockCalendar(page);
  await mockBackend(page);
  await page.goto('/ar/book-a-call');
  await page.locator('[data-pick="phone"]').click();
  await page.locator('#bkDays .opt').nth(1).click();
  await expect(page.locator('#bkDays .opt').nth(1)).toHaveText(/^(الأحد|الاثنين|الثلاثاء|الأربعاء|الخميس) \d{1,2} \p{Script=Arabic}+$/u);
  await page.locator('#bkTimes .opt').first().click();
  await page.locator('#bName').fill('لينا');
  await page.locator('#bPhone').fill('+20 101 143 5406');
  await page.locator('#bSend').click();
  await expect(page.locator('#bErr')).toHaveText('اكتب إيميلك، فالدعوة تصلك عليه');
  await page.locator('#bEmail').fill('lina@brand.test');
  // a number typed on a right-to-left page still reads left to right
  expect(await page.locator('#bPhone').evaluate((el) => getComputedStyle(el).direction)).toBe('ltr');
  await page.locator('#bSend').click();
  await expect(page.locator('#bSentH')).toBeVisible();
  expect(postedData(sent.at(-1)!)).toMatchObject({ kind: 'phone', name: 'لينا', lang: 'ar', start: days[1].slots[0] });
  expect(await latinLeft(page).then((l) => l.filter((s) => !s.includes('lina@brand.test')))).toEqual([]);
  expect(errors).toEqual([]);
});

test('the portal in Arabic', async ({ page }) => {
  const errors = watchErrors(page);
  await mockBackend(page); await mockPortal(page);
  await page.goto('/ar/track');
  await page.locator('#tSendCode').click();
  await expect(page.locator('#tErr')).toHaveText('اكتب الإيميل أو رقم الواتساب المسجّل في طلبك');
  await signInPortal(page);
  await expect(page.locator('#tTitle')).toHaveText('طلباتك.');
  await page.locator('#tList .ord[data-o]').first().click();
  await expect(page.locator('#tChipT')).toHaveText('في انتظارك');
  await expect(page.locator('#oNum')).toHaveText('تصنيع');
  expect(errors).toEqual([]);
});
