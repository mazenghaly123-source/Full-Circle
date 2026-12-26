// The emails the functions send: an alert to staff for each request and message, a receipt to a
// brand that gave an email, the messages about orders (notify) and the invitations to sign in
// (invite). Plain functions of their inputs, so the tests can read them too. What a client gets is in the
// language its form was sent in (26 Dec 2026); staff read English, whatever the client's language.
import { SHARED_AR, ltr } from './ar.ts';
import { NO_BRAND, REQUEST_QUESTIONS, type Contact, type Lang, type Source } from './forms.ts';
import { sampleLineOf, sampleMinOk, samplePiece, sampleRows, sampleTotal, type SampleOrder } from './sample.ts';

const SITE = { whatsapp: '+20 101 143 5406', whatsappUrl: 'https://wa.me/201011435406', email: 'fullcircleworks.co@gmail.com' };

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** When something arrived, in Cairo time. */
export const cairoTime = (d: Date) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(d) + ' (Cairo)';

/** How to reach someone back: a mailto or wa.me link, or the number as typed when its country is unclear. */
export function reachLink(typed: string, reach: Contact): { label: string; href?: string } {
  if (reach.channel === 'email') return { label: reach.email, href: `mailto:${reach.email}` };
  if (reach.whatsapp) return { label: `${reach.whatsapp} on WhatsApp`, href: `https://wa.me/${reach.whatsapp.slice(1)}` };
  return { label: `${typed} (WhatsApp; check the country code)` };
}

type Row = [label: string, value: string, href?: string];
/** A word of the forms or the pieces, in Arabic. */
const arabic = (s: string) => SHARED_AR[s] ?? s;

/** The site's look in an email (as the sign-in code email, supabase/templates/sign-in-code.html): dark,
 * the logo, one card. Table layout and inline styles so it holds up in Gmail, Outlook and Apple Mail. */
const LOOK = {
  bg: '#11110F', card: '#1B1B18', line: '#2E2D29', bone: '#E8E2D8', cotton: '#D8D0C3', dim: '#A39C90', faint: '#7E786D', red: '#BC2F29',
  sans: "'Helvetica Neue',Helvetica,Arial,sans-serif", mono: "'IBM Plex Mono',Menlo,Consolas,monospace",
  // the faces mail apps have for Arabic (they load no web fonts)
  arabic: "'SF Arabic','Segoe UI',Tahoma,Arial,sans-serif",
  img: 'https://fullcircle-co.com/email',
};

/**
 * A plain-text and an HTML version of the same rows. A row whose value is its own link (an address to
 * open) shows as a button.
 */
function render(title: string, intro: string, rows: Row[], outro: string[] = [], lang: Lang = 'en') {
  const ar = lang === 'ar', home = `https://fullcircle-co.com${ar ? '/ar' : ''}`, cairo = ar ? 'القاهرة' : 'Cairo';
  const text = [title, '', intro, '', ...rows.map(([l, v, h]) => `${l}: ${v}${h && !v.includes(h) ? ` (${h})` : ''}`), ...(outro.length ? ['', ...outro] : []), '', `Full Circle / ${cairo} / fullcircle-co.com`].join('\n');
  // Arabic runs from the right, in the faces mail apps have for it, with no capitals and no letter-spacing
  const L = ar ? { ...LOOK, sans: LOOK.arabic, mono: LOOK.arabic } : LOOK, side = ar ? 'right' : 'left';
  const caps = (spacing: string) => (ar ? '' : `letter-spacing:${spacing};text-transform:uppercase;`), lines = (en: number, arabic: number) => `line-height:${ar ? arabic : en}px`;
  const button = (label: string, href: string, last: boolean) =>
    `<tr><td style="padding:22px 0 ${last ? 0 : 22}px;"><a href="${esc(href)}" style="display:inline-block;background:${L.red};color:#ffffff;font-family:${L.sans};font-size:${ar ? 15 : 13}px;${lines(16, 20)};font-weight:600;${caps('1px')}text-decoration:none;padding:14px 22px;border-radius:10px;">${esc(label)}</a></td></tr>`;
  const row = ([l, v, h]: Row, i: number) => h && h === v && /^https?:/.test(h)
    ? button(l, h, i === rows.length - 1)
    : `<tr><td style="padding:14px 0;border-top:1px solid ${L.line};"><div style="font-family:${L.mono};font-size:${ar ? 13 : 11}px;${lines(16, 20)};${caps('1.5px')}color:${L.dim};padding-bottom:4px;">${esc(l)}</div><div style="font-family:${L.sans};font-size:15px;${lines(22, 26)};color:${L.bone};">${h ? `<a href="${esc(h)}" style="color:${L.bone};text-decoration:underline;">${esc(v)}</a>` : esc(v).replace(/\n/g, '<br>')}</div></td></tr>`;
  const html = `<!doctype html><html lang="${lang}"${ar ? ' dir="rtl"' : ''}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark"><title>${esc(title)}</title></head>
<body style="margin:0;padding:0;background:${L.bg};"${ar ? ' dir="rtl"' : ''}>
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${L.bg};">${esc(intro)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${L.bg};"><tr><td align="center" style="padding:40px 16px 48px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"${ar ? ' dir="rtl"' : ''} style="max-width:560px;text-align:${side};">
<tr><td style="padding:0 4px 28px;"><a href="${home}" style="text-decoration:none;"><img src="${L.img}/logo.png" width="180" height="30" alt="Full Circle" style="display:block;border:0;width:180px;height:auto;"></a></td></tr>
<tr><td style="background:${L.card};border:1px solid ${L.line};border-radius:16px;padding:36px 32px 32px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"${ar ? ' dir="rtl"' : ''} style="text-align:${side};">
<tr><td style="font-family:${L.sans};font-size:24px;${lines(29, 36)};font-weight:800;${caps('.5px')}color:${L.bone};padding-bottom:12px;">${esc(title)}</td></tr>
<tr><td style="font-family:${L.sans};font-size:15px;${lines(23, 27)};color:${L.cotton};padding-bottom:22px;">${esc(intro)}</td></tr>
${rows.map(row).join('\n')}
${outro.map((p) => `<tr><td style="font-family:${L.sans};font-size:13px;${lines(20, 24)};color:${L.dim};padding-top:20px;">${esc(p)}</td></tr>`).join('\n')}
</table></td></tr>
<tr><td style="padding:28px 4px 0;"><table role="presentation" cellpadding="0" cellspacing="0" border="0"${ar ? ' dir="rtl"' : ''}><tr><td style="padding-${ar ? 'left' : 'right'}:12px;vertical-align:middle;"><img src="${L.img}/mark.png" width="22" height="22" alt="" style="display:block;border:0;width:22px;height:auto;"></td><td style="font-family:${L.sans};font-size:12px;line-height:18px;color:${L.faint};vertical-align:middle;">Full Circle / ${cairo} / <a href="${home}" style="color:${L.dim};text-decoration:none;">fullcircle-co.com</a></td></tr></table></td></tr>
</table></td></tr></table>
</body></html>`;
  return { text, html };
}

const sourceLine = (s: Source) => Object.entries(s).filter(([k]) => k !== 'landing').map(([k, v]) => `${k.replace('utm_', '')}: ${v}`).join(', ');

export type RequestMail = {
  code: string; at: Date; brand: string; picks: Record<string, string | null>; also?: string[]; belowMinimum: boolean;
  typed: string; reach: Contact; whatsappUpdates?: boolean; note: string; source: Source;
  /** the pieces designed on the site, if any, and the language the form was sent in */
  sample?: SampleOrder | null; lang?: Lang;
};

/** A design as rows: one per piece, with every answer, then how it is packed and where it sells. */
const designRows = (o: SampleOrder): Row[] => [
  ...o.pieces.map((s, i): Row => {
    const p = samplePiece(s.piece), under = p && s.colours.length && !sampleMinOk(p, s) ? ` (under the minimum, ${p.min}${p.perColour ? ' per colour' : ''})` : '';
    return [`Piece ${i + 1} / ${s.piece}`, [...sampleRows(s).map(([q, a]) => `${q}: ${a}`), `Total: ${sampleTotal(s)} pcs${under}`].join('\n')];
  }),
  ...(o.pack ? [['Packing', o.pack] as Row] : []),
  ...(o.ship.length ? [['Sells in', o.ship.join(', ')] as Row] : []),
];

/** The alert staff get for a new request. */
export function staffRequestEmail(r: RequestMail) {
  const reach = reachLink(r.typed, r.reach);
  const rows: Row[] = [
    ['Brand', r.brand || NO_BRAND],
    ...REQUEST_QUESTIONS.map((q): Row => [q.k === 'path' ? 'The brand is' : q.summary, (r.picks[q.k] ?? '—') + (q.k === 'qty' && r.belowMinimum ? ' (below the minimum)' : '')]),
    ...(r.sample ? designRows(r.sample) : []),
    ...(r.also?.length ? [['Also wants', r.also.join(', ')] as Row] : []),
    ['Contact', reach.label, reach.href],
  ];
  if (r.lang === 'ar') rows.push(['Language', 'Arabic: reply in Arabic']);
  if (r.whatsappUpdates !== undefined) rows.push(['Order updates on WhatsApp', r.whatsappUpdates ? 'Yes, opted in' : 'No']);
  if (r.note) rows.push(['Notes', r.note]);
  const from = sourceLine(r.source);
  if (from) rows.push(['Came from', from]);
  if (r.source.landing) rows.push(['First page', r.source.landing]);
  rows.push(['Received', cairoTime(r.at)]);
  const products = [r.picks.product, r.picks.path].filter(Boolean).join(', ');
  return {
    subject: `${r.code} / New sample request: ${r.brand || NO_BRAND.toLowerCase()} (${products})`,
    ...render(`New sample request ${r.code}`, `${r.brand || 'A brand with no name yet'} asked for a sample${r.sample ? ', and designed it on the site' : ''}. Reply on the contact below to book the first call.`, rows),
  };
}

/** The receipt a brand gets when it gave an email. */
export function clientReceiptEmail(r: { code: string; brand: string; track?: string; sample?: SampleOrder | null; lang?: Lang }) {
  if (r.lang === 'ar') return {
    subject: `طلب العينة ${r.code} / Full Circle`,
    ...render('وصلنا طلبك.', `شكرًا لك${r.brand ? `، ${r.brand}` : ''}. كود طلبك ${r.code}. احتفظ به، فهو يبقى مع الطلب حتى التسليم.`, [
      ...(r.sample ? [['تصميمك', r.sample.pieces.map((s) => sampleLineOf(s, arabic)).join('\n')] as Row] : []),
      ['المكالمة الأولى', 'سنراسلك لنحدد موعدها. نتكلم فيها عن المنتج والكمية وأين وصلت.'],
      ['نطاق السعر', 'سعر العينة ونطاق سعر الكمية، قبل أن تلتزم بشيء.'],
      ['كود الطلب', 'حين توافق، يُفتح طلبك على صفحة المتابعة، من المرحلة التي تبدأ عندها.'],
      ...(r.track ? [['تابع طلبك', r.track, r.track], ['الدخول', 'بهذا الإيميل. نرسل لك كودًا من 6 أرقام في كل مرة.']] as Row[] : []),
    ], [`لأي سؤال، رد على هذا الإيميل، أو راسلنا على واتساب: ${ltr(SITE.whatsapp)} (${ltr(SITE.whatsappUrl)}).`], 'ar'),
    replyTo: SITE.email,
  };
  const rows: Row[] = [
    ...(r.sample ? [['Your design', r.sample.pieces.map((s) => sampleLineOf(s)).join('\n')] as Row] : []),
    ['First call', 'We will message you to book it. We go through the product, the quantity and where you are now.'],
    ['Price range', 'A sample price and a range for bulk, before you commit to anything.'],
    ['Your order code', 'Once you approve, your order opens on the tracking page, at the stage where you enter.'],
  ];
  // the brand has a sign-in account: it can follow the request from today
  if (r.track) rows.push(['Follow it at', r.track, r.track], ['Sign in with', 'this email address; we send you a 6-digit code each time']);
  return {
    subject: `Your sample request ${r.code} / Full Circle`,
    ...render('Received.', `Thank you${r.brand ? `, ${r.brand}` : ''}. Your request code is ${r.code}. Keep it: it stays with your order.`, rows, [`Questions? Reply to this email, or message us on WhatsApp: ${SITE.whatsapp} (${SITE.whatsappUrl}).`]),
    replyTo: SITE.email,
  };
}

export type MessageMail = { at: Date; name: string; typed: string; reach: Contact; text: string; source: Source; via?: 'contact' | 'whatsapp'; lang?: Lang };

/** The alert staff get for a contact message, or for a reply to the WhatsApp number. */
export function staffMessageEmail(m: MessageMail) {
  const reach = reachLink(m.typed, m.reach);
  const rows: Row[] = [['From', m.name], ['Contact', reach.label, reach.href], ['Message', m.text], ...(m.lang === 'ar' ? [['Language', 'Arabic: reply in Arabic'] as Row] : [])];
  const from = sourceLine(m.source);
  if (from) rows.push(['Came from', from]);
  rows.push(['Received', cairoTime(m.at)]);
  return m.via === 'whatsapp'
    ? { subject: `WhatsApp reply from ${m.name}`, ...render(`WhatsApp from ${m.name}`, `Sent to the number that sends order updates. Answer from the main WhatsApp line (${SITE.whatsapp}); it is in the admin's inbox.`, rows) }
    : { subject: `New message from ${m.name}`, ...render(`Message from ${m.name}`, 'Sent from the contact page.', rows) };
}

export type BookingMail = {
  kind: 'visit' | 'phone' | 'online'; when: string; name: string; brand: string; phone: string; whatsapp: string | null; email: string;
  note: string; meet: string | null; at: Date; source: Source;
  /** the language the booking was made in */
  lang?: Lang;
};
const KIND_WORDS = { visit: 'Visit at the floor', phone: 'Phone call', online: 'Online meeting' } as const;

/** The alert staff get for a call booked on the site, with the invite to add it to the calendar. */
export function staffBookingEmail(b: BookingMail) {
  const rows: Row[] = [
    ['When', `${b.when} (Cairo), 30 minutes`], ['Kind', KIND_WORDS[b.kind]], ['Brand', b.brand || NO_BRAND], ['Name', b.name],
    b.whatsapp ? ['WhatsApp', b.whatsapp, `https://wa.me/${b.whatsapp.slice(1)}`] : ['Phone', `${b.phone} (check the country code)`],
    ['Email', b.email, `mailto:${b.email}`],
  ];
  if (b.lang === 'ar') rows.push(['Language', 'Arabic: speak Arabic']);
  if (b.meet) rows.push(['Video link', b.meet, b.meet]);
  if (b.note) rows.push(['About', b.note]);
  const from = sourceLine(b.source);
  if (from) rows.push(['Came from', from]);
  rows.push(['Booked', cairoTime(b.at)]);
  const todo = b.kind === 'online' && !b.meet ? ' Send them the video link on WhatsApp before the call.' : b.kind === 'phone' ? ' Call them on the number below.' : '';
  return { subject: `${KIND_WORDS[b.kind]} booked: ${b.brand || b.name}, ${b.when}`, ...render(`${KIND_WORDS[b.kind]} booked`, `${b.name}${b.brand ? ` from ${b.brand}` : ''} booked it on the site, and was sent the invite. Open the attached invite to add it to your calendar.${todo}`, rows) };
}

/** The confirmation a client gets for a call they booked, with the invite to add it to their calendar. */
export function clientBookingEmail(b: Pick<BookingMail, 'kind' | 'when' | 'name' | 'phone' | 'whatsapp' | 'meet'> & { lang?: Lang }) {
  if (b.lang === 'ar') {
    const kind = arabic(KIND_WORDS[b.kind]), rows: Row[] = [['متى', `${b.when} بتوقيت القاهرة (30 دقيقة)`], ['كيف', kind]];
    if (b.kind === 'visit') rows.push(['العنوان', 'Full Circle، جسر السويس، القاهرة']);
    if (b.kind === 'phone') rows.push(['نتصل بك على', ltr(b.whatsapp ?? b.phone)]);
    if (b.kind === 'online') rows.push(b.meet ? ['انضم إلى المكالمة', b.meet, b.meet] : ['رابط الفيديو', 'نرسله لك على واتساب قبل الموعد']);
    rows.push(['لتغيير الموعد', `راسلنا على واتساب ${ltr(SITE.whatsapp)}`, SITE.whatsappUrl]);
    return { subject: `موعدك محجوز: ${kind} مع Full Circle، ${b.when}`, ...render('موعدك محجوز.', `أهلًا ${b.name}، شكرًا لك. افتح الدعوة المرفقة لتضيفها إلى تقويمك.`, rows, [], 'ar') };
  }
  const rows: Row[] = [['When', `${b.when}, Cairo time (30 minutes)`], ['How', KIND_WORDS[b.kind]]];
  if (b.kind === 'visit') rows.push(['Where', 'Full Circle, Gisr El Suez, Cairo']);
  if (b.kind === 'phone') rows.push(['We call you on', b.whatsapp ?? b.phone]);
  if (b.kind === 'online') rows.push(b.meet ? ['Join the call', b.meet, b.meet] : ['Video link', 'We send it on WhatsApp before the call']);
  rows.push(['To change the time', `Message us on WhatsApp, ${SITE.whatsapp}`, SITE.whatsappUrl]);
  return { subject: `Booked: ${KIND_WORDS[b.kind].toLowerCase()} with Full Circle, ${b.when}`, ...render('Your call is booked', `Hello ${b.name}, thank you. Open the attached invite to add it to your calendar.`, rows) };
}

/** The eight stages, as the site names them (src/data/site.ts). */
export const STAGE_NAMES = ['Research', 'Design support', 'Sourcing', 'Development', 'Sampling', 'Production', 'QC', 'Delivery'] as const;
const stageName = (n: number) => `${String(n).padStart(2, '0')} ${STAGE_NAMES[Math.min(Math.max(n, 1), 8) - 1]}`;

/** An order as the notify function reads it, with what the messages about it need. */
export type OrderMail = {
  id: number; code: string; name: string; stage: number; brand: string;
  /** the latest decision, and the latest client note or photo request, if any */
  decision?: string; note?: string; photoStage?: number;
  /** the client's language: its request's (an order opened without one is in English) */
  lang?: Lang;
};
export type OrderEvent = 'decision_opened' | 'stage_moved' | 'photo_added' | 'decision_approved' | 'changes_asked' | 'photo_asked';

/** The events staff hear of; the client's people hear of the rest. */
const STAFF_EVENTS: readonly OrderEvent[] = ['decision_approved', 'changes_asked', 'photo_asked'];
/** The stages in Arabic, as the site names an order's steps. */
const STAGES_AR = ['تصميم المنتج', 'التيك باك', 'القماش والإكسسوارات', 'الباترون', 'العينة', 'الإنتاج', 'مراقبة الجودة', 'التسليم'] as const;

/** The client's emails about an order, in Arabic. */
function orderEmailAr(event: OrderEvent, o: OrderMail, portal: string, count: number) {
  // a subject opens with Arabic, so mail apps set the whole line right to left
  const order: Row = ['الطلب', `${o.code} / ${o.name}`], stage = STAGES_AR[Math.min(Math.max(o.stage, 1), 8) - 1];
  const signIn = ['ادخل بهذا الإيميل، ونرسل لك كودًا من 6 أرقام.'];
  if (event === 'decision_opened') return {
    subject: `قرارك: ${o.decision ?? 'في انتظارك'} / ${o.code}`,
    ...render('قرار في انتظارك.', `${o.brand}، نحتاج ردّك على ${o.name} لنكمل.`, [order, ['القرار', o.decision ?? '—'], ['افتح القرار', portal, portal]], signIn, 'ar'),
  };
  if (event === 'stage_moved') return {
    subject: `وصل ${o.name} إلى مرحلة: ${stage} / ${o.code}`,
    ...render(`المرحلة الآن: ${stage}.`, `${o.brand}، انتقل طلبك إلى مرحلته القادمة.`, [order, ['المرحلة', stage], ['تابع الطلب', portal, portal]], signIn, 'ar'),
  };
  // one photo, two, a few (3 to 10), many: Arabic counts them differently
  const photos = count === 1 ? 'صورة جديدة' : count === 2 ? 'صورتان جديدتان' : count <= 10 ? `${count} صور جديدة` : `${count} صورة جديدة`;
  return {
    subject: `${photos} لطلبك / ${o.code}`,
    ...render(`${photos}.`, `${o.brand}، أضفنا إلى صفحة طلبك ${photos.replace('صورتان جديدتان', 'صورتين جديدتين')}: ${o.name}.`, [order, ['شاهد الصور', portal, portal]], signIn, 'ar'),
  };
}

/**
 * The email for one event on an order. The client's people get the first three, with a link to the
 * portal; staff get the last three, with a link to the order in the admin. `count` groups several
 * photos added at once into one email.
 */
export function orderEmail(event: OrderEvent, o: OrderMail, site: string, count = 1) {
  if (o.lang === 'ar' && !STAFF_EVENTS.includes(event)) return orderEmailAr(event, o, `${site}/ar/track`, count);
  const portal = `${site}/track`, admin = `${site}/admin#/order/${o.id}`;
  const order: Row = ['Order', `${o.code} / ${o.name}`];
  const signIn = 'Sign in with this email address; we send you a 6-digit code.';
  switch (event) {
    case 'decision_opened': return {
      subject: `${o.code} / Your decision: ${o.decision ?? 'waiting for you'}`,
      ...render('A decision is waiting for you.', `${o.brand}, we need your answer on ${o.name} before it moves on.`,
        [order, ['Decision', o.decision ?? '—'], ['Open it', portal, portal]], [signIn]),
    };
    case 'stage_moved': return {
      subject: `${o.code} / ${o.name} is at ${stageName(o.stage)}`,
      ...render(`Now at ${stageName(o.stage)}.`, `${o.brand}, your order moved to its next stage.`,
        [order, ['Stage', stageName(o.stage)], ['Follow it', portal, portal]], [signIn]),
    };
    case 'photo_added': return {
      subject: `${o.code} / ${count > 1 ? `${count} new photos` : 'A new photo'} of ${o.name}`,
      ...render(count > 1 ? `${count} new photos.` : 'A new photo.', `${o.brand}, there ${count > 1 ? 'are new photos' : 'is a new photo'} of ${o.name} on your order page.`,
        [order, ['See them', portal, portal]], [signIn]),
    };
    case 'decision_approved': return {
      subject: `${o.code} / ${o.brand} approved: ${o.decision ?? 'a decision'}`,
      ...render(`${o.brand} approved.`, 'The order waits for you to move it on (approving does not move the stage).',
        [order, ['Approved', o.decision ?? '—'], ['Stage', stageName(o.stage)], ['Open the order', admin, admin]]),
    };
    case 'changes_asked': return {
      subject: `${o.code} / ${o.brand} asked for changes: ${o.decision ?? 'a decision'}`,
      ...render(`${o.brand} asked for changes.`, 'Make the changes, then open the revised version as a new decision.',
        [order, ['Decision', o.decision ?? '—'], ...(o.note ? [['Their note', o.note] as Row] : []), ['Open the order', admin, admin]]),
    };
    case 'photo_asked': return {
      subject: `${o.code} / ${o.brand} asked for a photo of ${stageName(o.photoStage ?? o.stage)}`,
      ...render(`${o.brand} asked for a photo.`, 'Add one to the order; adding a photo of that stage answers the request.',
        [order, ['Stage', stageName(o.photoStage ?? o.stage)], ...(o.note ? [['Their note', o.note] as Row] : []), ['Open the order', admin, admin]]),
    };
  }
}

/** The email someone gets when staff add them: a client's person (to the portal) or staff (to the admin). */
export function inviteEmail(i: { kind: 'client' | 'staff'; name: string; brand?: string; url: string; by: string }) {
  return i.kind === 'client'
    ? {
      subject: `Follow your orders with Full Circle`,
      ...render(`Hello ${i.name}.`, `${i.by} at Full Circle added you to ${i.brand}. You can now follow its orders: each stage, the decisions waiting for you, photos and the approval log.`,
        [['Sign in at', i.url, i.url], ['With', 'this email address; we send you a 6-digit code each time']]),
    }
    : {
      subject: 'You are on the Full Circle team',
      ...render(`Hello ${i.name}.`, `${i.by} added you to Full Circle's admin.`,
        [['Sign in at', i.url, i.url], ['With', 'this email address; we send you a 6-digit code each time']]),
    };
}
