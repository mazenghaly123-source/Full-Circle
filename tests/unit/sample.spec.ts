// Design your sample's options and drawings: what the site offers is what the server takes, and every answer draws.
import { expect, test } from '@playwright/test';
import { SAMPLE_PIECES, cleanSample, isAsked, qtyBand, questionsOf, sampleMinOk, samplePicks, sampleRows, type SampleSpec } from '../../supabase/functions/_shared/sample';
import { isOption, belowMinimum } from '../../supabase/functions/_shared/forms';
import { clientBookingEmail, clientReceiptEmail, orderEmail, staffRequestEmail } from '../../supabase/functions/_shared/emails';
import { whenText } from '../../supabase/functions/_shared/booking';
import { GARMENTS, STYLE_CLOSING, firstOf, flatSvg, hexOf } from '../../src/data/builder';

const spec = (i: number, k = 0): SampleSpec => {
  const p = SAMPLE_PIECES[i], picks: Record<string, string> = {};
  for (const q of questionsOf(p)) if (isAsked(q, picks)) picks[q.k] = q.opts[k % q.opts.length];
  return { piece: p.n, picks, colours: [{ n: p.colours.opts[0], qty: p.min }] };
};

test('every piece draws with every answer, front and back', () => {
  for (const p of SAMPLE_PIECES) {
    const first = firstOf(p);
    expect(GARMENTS[p.key], p.key).toBeTruthy();
    for (const c of p.colours.opts) expect(hexOf(c)).toMatch(/^#[0-9a-f]{6}$/);
    for (const q of questionsOf(p)) {
      expect(new Set(q.opts).size, `${p.n} / ${q.q}`).toBe(q.opts.length);
      for (const v of q.opts) for (const back of [false, true]) {
        const svg = flatSvg(p, { ...first, [q.k]: v }, 'flat', { back, brand: true });
        expect(svg, `${p.n} / ${v}`).not.toMatch(/NaN|undefined/);
      }
    }
    // every place a logo can go is drawn on one side or the other
    const places = questionsOf(p).find((q) => q.k === 'place')!.opts, g = GARMENTS[p.key];
    for (const place of places) expect(!!g.logo[place] !== !!g.logoBack?.[place], `${p.n} / ${place}`).toBe(true);
  }
  const jacket = SAMPLE_PIECES.find((p) => p.key === 'jacket')!, [style] = jacket.ask.fit, [closing] = jacket.ask.trims;
  for (const s of style.opts) expect(closing.opts).toContain(STYLE_CLOSING[s]);
});

test('the server keeps only what the site offers', () => {
  const order = { pieces: SAMPLE_PIECES.slice(0, 6).map((_, i) => spec(i, i)), pack: 'Polybag', ship: ['Gulf'] };
  expect(cleanSample(order)).toEqual(order);
  expect(cleanSample({ ...order, pieces: SAMPLE_PIECES.map((_, i) => spec(i)) })!.pieces).toHaveLength(6);
  for (const bad of [null, 'x', {}, { pieces: 'x' }, { pieces: [] }, { pieces: [{ piece: 'Socks' }] }, { pieces: [null] }]) expect(cleanSample(bad)).toBeNull();
  expect(cleanSample({ pieces: [{ piece: 'T-shirt', picks: { fit: '<b>', neck: 'V-neck', evil: 'x' }, colours: [{ n: 'Black', qty: '60' }, { n: 'Black', qty: 5 }, { n: 'Mud', qty: 5 }, { n: 'White', qty: -1 }] }], pack: 'Bin', ship: ['Mars', 'Egypt'] }))
    .toEqual({ pieces: [{ piece: 'T-shirt', picks: { neck: 'V-neck' }, colours: [{ n: 'Black', qty: 60 }] }], pack: '', ship: ['Egypt'] });
  // an answer to a question that is not asked is dropped: no logo, no place for it
  const none = cleanSample({ pieces: [{ piece: 'Hoodie', picks: { logo: 'No logo', place: 'Back', cord: 'No cord', tips: 'Knotted' }, colours: [] }] })!.pieces[0].picks;
  expect(none).toEqual({ logo: 'No logo', cord: 'No cord' });
});

test('a design answers the request form, within the minimums', () => {
  SAMPLE_PIECES.forEach((p, i) => {
    const s = spec(i), picks = samplePicks({ pieces: [s], pack: '', ship: [] });
    expect(sampleMinOk(p, s), p.n).toBe(true);
    expect(isOption('product', picks.product) && isOption('qty', picks.qty), p.n).toBe(true);
    // a denim at its own minimum is not in the band the form turns off for denim
    expect(belowMinimum(picks.qty, picks.product), p.n).toBe(false);
  });
  expect([60, 149, 150, 499, 500].map(qtyBand)).toEqual(['60–150', '60–150', '150–500', '150–500', '500+']);
  const jeans = SAMPLE_PIECES[0];
  expect(sampleMinOk(jeans, { piece: 'Jeans', picks: {}, colours: [{ n: 'Raw', qty: 150 }, { n: 'Black', qty: 100 }] })).toBe(false);
});

test('the spec sheet reads the same in the emails', () => {
  const s = { ...spec(2), colours: [{ n: 'Black', qty: 40 }, { n: 'Bone', qty: 40 }] }, sample = { pieces: [s], pack: 'Branded box', ship: ['Gulf'] };
  expect(sampleRows(s).slice(0, 5)).toEqual([['Fit', 'Regular'], ['Your logo', 'Embroidery / Left chest'], ['Your label', 'Woven label'], ['Fabric', 'Heavyweight fleece'], ['Colour', 'Black × 40 + Bone × 40']]);
  const mail = staffRequestEmail({
    code: 'FC-2501', at: new Date('2026-12-26T09:30:00Z'), brand: 'Acme', picks: { path: 'Starting', product: 'Hoodies', qty: '60–150', have: null }, belowMinimum: false,
    typed: 'a@b.co', reach: { channel: 'email', email: 'a@b.co' }, note: '', source: {}, sample, lang: 'ar',
  });
  expect(mail.text).toContain('Piece 1 / Hoodie: Fit: Regular\nYour logo: Embroidery / Left chest');
  expect(mail.text).toContain('Total: 80 pcs');
  expect(mail.text).toContain('Packing: Branded box');
  expect(mail.text).toContain('Language: Arabic');
  expect(clientReceiptEmail({ code: 'FC-2501', brand: 'Acme', sample }).text).toContain('Your design: Hoodie / Regular / Heavyweight fleece / Black × 40 + Bone × 40');
});

test('a client who wrote in Arabic is answered in Arabic, and staff in English', () => {
  const s = { ...spec(2), colours: [{ n: 'Black', qty: 40 }, { n: 'Bone', qty: 40 }] }, sample = { pieces: [s], pack: 'Branded box', ship: ['Gulf'] };
  const receipt = clientReceiptEmail({ code: 'FC-2501', brand: 'Acme', sample, track: 'https://fullcircle-co.com/ar/track', lang: 'ar' });
  expect(receipt.subject).toBe('طلب العينة FC-2501 / Full Circle');
  expect(receipt.html).toContain('<html lang="ar" dir="rtl">');
  expect(receipt.text).toContain('تصميمك: هودي / ريجولر / ميلتون ثقيل / أسود × 40 + سكري × 40');
  expect(receipt.text).toContain('https://fullcircle-co.com/ar/track');

  const when = whenText('2026-12-28T08:00:00Z', undefined, 'ar');
  expect(when).toBe('الاثنين 28 ديسمبر، 10:00');
  const call = clientBookingEmail({ kind: 'visit', when, name: 'لينا', phone: '01011435406', whatsapp: '+201011435406', meet: null, lang: 'ar' });
  expect(call.subject).toBe(`موعدك محجوز: زيارة المصنع مع Full Circle، ${when}`);
  expect(call.text).toContain('جسر السويس، القاهرة');

  const order = { id: 1, code: 'FC-2501', name: 'Oversized hoodie', stage: 5, brand: 'Acme', decision: 'Approve sample 02', lang: 'ar' as const }, site = 'https://fullcircle-co.com';
  expect(orderEmail('stage_moved', order, site).text).toContain('المرحلة: العينة');
  expect(orderEmail('photo_added', order, site, 3).subject).toBe('3 صور جديدة لطلبك / FC-2501');
  for (const e of ['decision_opened', 'stage_moved', 'photo_added'] as const) expect(orderEmail(e, order, site).text).toContain(`${site}/ar/track`);
  // what staff get stays in English, and opens the admin
  for (const e of ['decision_approved', 'changes_asked', 'photo_asked'] as const) expect(orderEmail(e, order, site).html).toContain('<html lang="en">');

  // nothing in English is left but names, codes and addresses
  for (const m of [receipt, call, orderEmail('decision_opened', { ...order, decision: undefined }, site)])
    expect(m.text.replace(/https?:\/\/\S+|Full Circle|fullcircle-co\.com|FC-2501|Acme|Oversized hoodie/g, '')).not.toMatch(/[A-Za-z]{2,}/);
});
