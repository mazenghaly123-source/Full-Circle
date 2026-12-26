// Book a call: the page books on the spot (supabase/functions/book-call; the site keeps its own calendar). It
// asks the function for the free times; the page is laid out as the calendar meanwhile (greyed days and times,
// set before the first paint by the page's inline script), so nothing jumps when they come. Then the three kinds
// are a choice, then the day, the time and the details, and "Book it" sends them. The client and staff get the
// invite by email. If the function cannot be reached, the page goes back to its markup: each kind opens WhatsApp
// with the request ready. A page left open asks for the free times again once they are old and the visitor
// comes back to it (a tap, a key, the tab shown again): no timer runs while it sits idle.
import { provide } from '../core/lifecycle';
import { $, byId, focusHeading, markInvalid, rm, toast, vib } from '../core/util';
import { book } from '../core/state';
import { ar, lang, t } from '../core/i18n';
import { source } from '../core/source';
import { track } from '../shell/analytics';
import { updBar, updGo } from '../shell/mbar';
import { isProblem, submit } from '../core/send';
import { BACKEND } from '../../data/backend';
import { BOOKING, waSent } from '../../data/site';
import { BOOKING_NOTICE, BOOK_ERRORS, checkBooking, dayShort, timeShort as timeLabel, tooSoon, whenText, type BookingData, type Day } from '../../../supabase/functions/_shared/booking';

const SEND = 'Book it', SENDING = 'Booking…';
/** The free times are fetched again, on the visitor's next tap or key or return to the tab, once older than this. */
const FRESH_MS = 3 * 60_000;
/** What an error line can be about. */
const CHECKED = ['bookKinds', 'bkTimes', 'bName', 'bPhone', 'bEmail', 'bBrand'] as const;
const FIELD: Record<string, string> = { slot: 'bkTimes', name: 'bName', phone: 'bPhone', email: 'bEmail', brand: 'bBrand' };
const FIELDS = [['bName', 'name'], ['bPhone', 'phone'], ['bEmail', 'email'], ['bBrand', 'brand'], ['bNote', 'note']] as const;

const kindName = (k: string) => t(BOOKING.find((b) => b.kind === k)?.n ?? '');
const dayLabel = (date: string) => dayShort(date, lang);
const dayOf = (date: string): Day | undefined => book.days.find((d) => d.date === date);

/** Asks the function for the free times, once at a time. False when the calendar cannot be used. */
let asking: Promise<boolean> | null = null;
const fetchDays = (): Promise<boolean> => (asking ??= askDays().finally(() => { asking = null; }));
/** A picked time the last ask found gone, for the page to say why (a time picked while it was asking counts too). */
let lost = '';

async function askDays(): Promise<boolean> {
  try {
    const res = await fetch(`${BACKEND.functions}/book-call`, { method: 'POST', body: JSON.stringify({ slots: true }) });
    const out = await res.json();
    if (!res.ok || out.calendar !== true || !Array.isArray(out.days) || !out.days.length) return false;
    book.days = out.days; book.fetched = Date.now();
    // a picked time that has gone since is dropped
    if (book.day && !dayOf(book.day)) book.day = '';
    if (book.start && !book.days.some((d) => d.slots.includes(book.start))) { lost = book.start; book.start = ''; }
    return true;
  } catch {
    return false;
  }
}

function opt(doc: Document, label: string, value: string, on: boolean) {
  const b = doc.createElement('button');
  b.type = 'button'; b.className = 'opt'; b.dataset.v = value; b.textContent = label; b.setAttribute('aria-pressed', String(on));
  return b;
}

/** The kinds and the summary rows, from the state (also while the free times are still coming). */
function renderKinds(doc: Document) {
  const g = byId(doc);
  doc.querySelectorAll<HTMLElement>('#bookKinds [data-kind]').forEach((c) => {
    const on = c.dataset.kind === book.kind;
    c.classList.toggle('on', on); c.querySelector('.cal-go')!.setAttribute('aria-pressed', String(on));
  });
  const k = g('bkKind'), w = g('bkWhen');
  k.textContent = kindName(book.kind) || '—'; k.className = book.kind ? '' : 'empty';
  w.textContent = book.start ? `${dayLabel(book.day)}${lang === 'ar' ? '،' : ','} ${timeLabel(book.start)}` : '—'; w.className = book.start ? '' : 'empty';
  // the phone bar counts the picks on the live page
  if (doc === document) updGo();
}

/** Days, times and the summary rows, from the state. */
function renderPicks(doc: Document) {
  const g = byId(doc);
  if (!book.day && book.days.length) book.day = book.days[0].date;
  // a day or time picked from the keyboard keeps the focus: its button is drawn anew below
  const was = doc.activeElement as HTMLElement | null;
  const keep = was?.matches('#bkDays .opt, #bkTimes .opt') ? `#${was.parentElement!.id} .opt[data-v="${was.dataset.v}"]` : '';
  g('bkDays').replaceChildren(...book.days.map((d) => opt(doc, dayLabel(d.date), d.date, d.date === book.day)));
  g('bkTimes').replaceChildren(...(dayOf(book.day)?.slots ?? []).map((s) => opt(doc, timeLabel(s), s, s === book.start)));
  if (keep) doc.querySelector<HTMLElement>(keep)?.focus({ preventScroll: true });
  renderKinds(doc);
}

/**
 * The page's layout: `wait` while the free times are asked for (the calendar's, greyed), `on` when it books
 * itself, `off` when each kind opens WhatsApp (the markup's own).
 */
function showMode(doc: Document, mode: 'wait' | 'on' | 'off') {
  const g = byId(doc), cal = g('bookCal'), how = g('bookHow');
  g('book').dataset.cal = mode;
  cal.hidden = mode === 'off';
  if (mode === 'wait') cal.setAttribute('aria-busy', 'true'); else cal.removeAttribute('aria-busy');
  how.textContent = (mode === 'off' ? how.dataset.waText : how.dataset.calText) ?? '';
}

/** The calendar is on: the page books itself. */
function showCalendar(doc: Document) {
  showMode(doc, 'on');
  renderPicks(doc);
}

/** The error line, without moving the focus (a refresh found the picked time gone while the visitor typed). */
function say(doc: Document, msg: string, bad: string[]) {
  book.err = msg; book.bad = bad; doc.getElementById('bErr')!.textContent = t(msg); markInvalid(doc, CHECKED, bad, 'bErr');
}

function showSending(doc: Document) {
  const b = doc.getElementById('bSend')!;
  b.textContent = t(book.sending ? SENDING : SEND); b.setAttribute('aria-disabled', String(book.sending));
}

function showSent(doc: Document) {
  const g = byId(doc);
  const where = book.kind === 'visit' ? t('See you at the floor in Gisr El Suez.') : book.kind === 'phone' ? t('We call you on {phone}.', { phone: book.phone.trim() }) : t(book.meet ? 'The video link is in the invite.' : 'We send the video link on WhatsApp before the call.');
  g('bSentLine').textContent = `${t('{when}, Cairo time. The invite is on its way to {email}.', { when: book.when, email: book.email.trim().toLowerCase() })} ${where}`;
  (g('bSentWa') as HTMLAnchorElement).href = waSent(`لسه حاجز ${BOOKING.find((b) => b.kind === book.kind)?.ask ?? 'مكالمة'}: ${book.when}`, book.brand.trim());
  g('bkBox').classList.add('is-sent');
  g('bookKinds').inert = true; doc.querySelector<HTMLElement>('.bk-pick')!.inert = true;
}

function restore(doc: Document) {
  if (!doc.getElementById('bookCal')) return;
  for (const [id, k] of FIELDS) (doc.getElementById(id) as HTMLInputElement).value = book[k];
  doc.getElementById('bErr')!.textContent = t(book.err); markInvalid(doc, CHECKED, book.bad, 'bErr');
  showSending(doc);
  // the page's inline script leaves a page whose calendar is known alone
  if (book.calendar !== null) doc.getElementById('book')!.setAttribute('data-known', '');
  if (book.calendar) showCalendar(doc);
  else { showMode(doc, book.calendar === false ? 'off' : 'wait'); renderKinds(doc); }
  if (book.sent) showSent(doc);
}

/** The booking as the function takes it. */
const payload = (turnstile: string): string => JSON.stringify({
  kind: book.kind, start: book.start, name: book.name, phone: book.phone, email: book.email, brand: book.brand, note: book.note,
  lang, notice: BOOKING_NOTICE.version, source, turnstile,
} satisfies BookingData);

export const bookFeature = provide('book', {
  prepare: restore,
  mount(signal) {
    if (!document.getElementById('bookCal')) return;
    restore(document);
    /** Asks for the free times when there are none yet, or when they are old (the page was left open). */
    const update = () => {
      if (book.sent || book.sending || book.calendar === false) return;
      if (book.calendar && Date.now() - book.fetched <= FRESH_MS) return;
      const first = book.calendar === null;
      lost = '';
      fetchDays().then((ok) => {
        const gone = lost; lost = '';
        // a later ask that fails keeps the times on screen: sending says what is wrong, if anything
        if (first) book.calendar = ok; else if (!ok) return;
        if (signal.aborted) return;
        if (!ok) { showMode(document, 'off'); updGo(); return; }
        showCalendar(document);
        // the picked time has gone meanwhile: said why, the focus left where it is
        if (gone && !book.sending) say(document, tooSoon(gone, new Date()) ? BOOK_ERRORS.soon : BOOK_ERRORS.taken, ['bkTimes']);
      });
    };
    update();
    // old free times are asked for again when the visitor is back: a tap or key on the page (not Book it, which
    // checks the time itself), the window focused, the tab shown again
    const back = (e: Event) => { if (!(e.target as Element | null)?.closest?.('#bSend')) update(); };
    document.addEventListener('pointerdown', back, { signal, passive: true });
    document.addEventListener('keydown', back, { signal, passive: true });
    window.addEventListener('focus', update, { signal });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') update(); }, { signal });

    $('bookKinds').addEventListener('click', (e) => {
      // the whole card picks its kind, already while the free times are coming (not when they cannot come)
      const c = (e.target as Element).closest<HTMLElement>('[data-kind]');
      if (!c || book.calendar === false || book.sent) return;
      vib(); book.kind = c.dataset.kind!;
      if (book.calendar) renderPicks(document); else renderKinds(document);
    }, { signal });
    $('bkDays').addEventListener('click', (e) => {
      const b = (e.target as Element).closest<HTMLElement>('.opt');
      if (!b || book.sent) return;
      vib(); book.day = b.dataset.v!; if (!dayOf(book.day)?.slots.includes(book.start)) book.start = ''; renderPicks(document);
    }, { signal });
    $('bkTimes').addEventListener('click', (e) => {
      const b = (e.target as Element).closest<HTMLElement>('.opt');
      if (!b || book.sent) return;
      vib(); book.start = b.dataset.v!; renderPicks(document);
    }, { signal });
    for (const [id, k] of FIELDS) $(id).addEventListener('input', (e) => { book[k] = (e.target as HTMLInputElement).value; }, { signal });

    const fail = (msg: string, bad: string[]) => {
      book.err = msg; book.bad = bad; $('bErr').textContent = t(msg); markInvalid(document, CHECKED, bad, 'bErr');
      const first = bad[0] && $(bad[0]);
      if (!first) return;
      if (first.matches('input, textarea')) { first.focus(); return; }
      (first.querySelector('button') as HTMLElement | null)?.focus({ preventScroll: true });
      // scrolled to only when it is off the screen, so nothing moves under the finger
      const r = first.getBoundingClientRect();
      if (r.top < 80 || r.bottom > innerHeight - 80) first.scrollIntoView({ behavior: rm ? 'auto' : 'smooth', block: 'center' });
    };
    $('bSend').addEventListener('click', async () => {
      if (book.sending || book.sent) return;
      vib();
      if (!book.kind) return fail(BOOK_ERRORS.kind, ['bookKinds']);
      if (!book.start) return fail(BOOK_ERRORS.slot, ['bkTimes']);
      // the page sat open and the time is now inside the 3 hours' notice: said so, and the free times come again
      if (tooSoon(book.start, new Date())) {
        book.start = ''; renderPicks(document); fail(BOOK_ERRORS.soon, ['bkTimes']);
        if (await fetchDays() && document.getElementById('bookCal')) renderPicks(document);
        return;
      }
      const checked = checkBooking(JSON.parse(payload('')));
      if (!checked.ok) return fail(checked.error, [FIELD[checked.field]]);
      const start = book.start;
      book.sending = true; book.err = ''; book.bad = []; $('bErr').textContent = ''; markInvalid(document, CHECKED, [], 'bErr'); showSending(document);
      const out = await submit<{ ok: true; when: string; meet: string | null }>('book-call', $('bTs'), payload);
      book.sending = false;
      // the visitor may have gone to another page meanwhile: the state is kept, and shown when they come back
      let here = !!document.getElementById('bookCal');
      if (here) showSending(document);
      if (isProblem(out)) {
        const bad = out.field && FIELD[out.field] ? [FIELD[out.field]] : [];
        // a function not yet told about the notice calls a time inside it taken: the page knows better
        if (out.field === 'slot' && tooSoon(start, new Date())) out.error = BOOK_ERRORS.soon;
        book.err = out.error; book.bad = bad;
        // the time was just taken: the free times are fetched again, without it (and the page may change meanwhile)
        if (out.field === 'slot') { book.start = ''; await fetchDays(); here = !!document.getElementById('bookCal'); if (here) renderPicks(document); }
        if (here) fail(out.error, bad);
        return;
      }
      book.sent = true; book.when = ar ? whenText(start, undefined, 'ar') : out.when; book.meet = out.meet;
      track('generate_lead', { form: 'book_call', kind: book.kind });
      toast(t('Booked / {when}', { when: book.when })); updGo();
      if (!here) return;
      updBar();
      showSent(document);
      focusHeading($('bSentH'));
    }, { signal });
  },
});
