// Request a sample: four picks, an optional fifth (the rest of the circle: branding, a tech pack, patterns,
// photos, ads, an online store), a live summary and contact details. Other pages send picks along in the URL
// (/request-a-sample?path=Scaling&product=Denim&also=Branding,Product%20photos), and a service's button its key
// (?want=techpack), which picks what that service gives (WANT_PICKS in site.ts).
//
// Sending posts the request to the submit-request Edge Function, which saves it, issues its code
// (FC-####) and tells the team. The form checks the same rules first (supabase/functions/_shared/forms.ts).
// A piece designed on Design your sample comes along (core/design.ts): it stands in the place of the product and
// the quantity, and its spec sheet goes with the request.
// Once sent, a button opens WhatsApp with the code, as the conversation carries on there, and two
// optional questions (how they heard of us, where they sell) are sent on their own as they are tapped.
import { provide } from '../core/lifecycle';
import { $, byId, focusHeading, markInvalid, rm, toast, vib } from '../core/util';
import { picked, request } from '../core/state';
import { dropDesign, keptDesign } from '../core/design';
import { lang, t, val } from '../core/i18n';
import { arrival } from '../core/nav';
import { source } from '../core/source';
import { track } from '../shell/analytics';
import { isProblem, sendFollowUp, submit } from '../core/send';
import { REQUEST_QUESTIONS, WANT_PICKS, waSent, type RequestKey } from '../../data/site';
import { ERRORS, LIMITS, NOTICE, REQUEST_ALSO, belowMinimum, cleanAlso, isOption, readContact, type RequestData } from '../../../supabase/functions/_shared/forms';
import { sampleLineOf, samplePicks, sampleTotal } from '../../../supabase/functions/_shared/sample';
import { updGo } from '../shell/mbar';

const SEND = 'Request a sample', SENDING = 'Sending…';
/** What an error line can be about: the two required option groups and the two required fields. */
const CHECKED = ['opts-path', 'opts-product', 'fBrand', 'fContact'] as const;
/** The field an answer from the server is about. */
const FIELD: Record<string, string[]> = { brand: ['fBrand'], contact: ['fContact'] };
/** Said when "Email or WhatsApp" is left with something that is neither (as on Contact). */
const REACH_HINT = 'Check the email or WhatsApp number';

/** The contact reads as a WhatsApp number: say so, and offer order updates there. */
const onWhatsApp = () => readContact(request.contact)?.channel === 'whatsapp';

/**
 * The summary once the request is sent: its code, the sent look, WhatsApp ready with the code, and
 * for an email, the way to follow it on Track.
 * The form goes away (the prototype's .is-sent rule meant to hide it, but the box's inline display
 * won) and the picks can no longer change, so a request is never sent twice.
 */
function showSent(doc: Document) {
  const g = byId(doc);
  g('sentCode').textContent = request.code; g('reqCode').textContent = request.code; g('summary').classList.add('is-sent');
  (g('sentWa') as HTMLAnchorElement).href = waSent(`لسه باعتلكم طلب عينة ${request.code}`, request.brand.trim());
  // the server opened a sign-in for the email, so it can be followed on Track from today
  g('sentTrack').hidden = !request.track;
  // the questions after sending, once the server has given the key that goes with them
  g('after').hidden = !request.followUp;
  doc.querySelectorAll<HTMLElement>('#after .aq').forEach((q) => q.querySelectorAll('.opt').forEach((o) => o.setAttribute('aria-pressed', String(val(o) === request.after[q.dataset.f!]))));
  g('afterThanks').hidden = !Object.keys(request.after).length;
  g('summary').querySelector<HTMLElement>('.form-box')!.hidden = true;
  g('qs').inert = true;
}

/** A question's answer as the summary says it; a design says its pieces and how many of each. */
const answerOf = (k: RequestKey) => {
  const d = request.design, v = request.sel[k];
  if (d && k === 'product') return d.pieces.map((s) => t(s.piece)).join(' + ');
  if (d && k === 'qty') return d.pieces.map((s) => t('{n} pcs', { n: sampleTotal(s) })).join(' + ');
  return v && t(v);
};

/** The design in the place of questions 02 and 03, or the questions. */
function renderDesign(doc: Document) {
  const d = request.design, g = byId(doc);
  g('qDesign').hidden = !d;
  for (const k of ['product', 'qty']) doc.querySelector<HTMLElement>(`.q[data-k="${k}"]`)!.hidden = !!d;
  g('dsList').replaceChildren(...(d?.pieces ?? []).map((s) => { const li = doc.createElement('li'); li.textContent = sampleLineOf(s, t); return li; }));
}

function renderSummary(doc: Document) {
  const rows = [...REQUEST_QUESTIONS.map((q) => [t(q.summary), answerOf(q.k)] as const), [t(REQUEST_ALSO.summary), request.also.map((a) => t(a)).join(' + ') || null] as const].map(([summary, v]) => {
    const row = doc.createElement('div'), label = doc.createElement('span'), value = doc.createElement('span');
    row.className = 'srow'; label.className = 'dim'; label.textContent = summary;
    value.className = v ? '' : 'empty'; value.textContent = v || '—';
    row.append(label, value);
    return row;
  });
  doc.getElementById('srows')!.replaceChildren(...rows);
  const n = picked();
  [...doc.getElementById('meter')!.children].forEach((m, i) => m.classList.toggle('on', i < n));
  // Denim starts at 150 per colour: "60–150" is off while it is picked, with the note under the options
  doc.querySelectorAll<HTMLButtonElement>('.q[data-k="qty"] .opt').forEach((o) => { o.disabled = belowMinimum(val(o), request.sel.product); });
  doc.getElementById('qtyWarn')!.classList.toggle('show', request.sel.product === 'Denim');
}

/** The send button while the request is on its way. */
function showSending(doc: Document) {
  const b = doc.getElementById('send')!;
  b.textContent = t(request.sending ? SENDING : SEND); b.setAttribute('aria-disabled', String(request.sending));
}

function restore(doc: Document) {
  if (!doc.getElementById('qs')) return;
  doc.querySelectorAll<HTMLElement>('.q[data-k]').forEach((q) => q.querySelectorAll('.opt').forEach((o) => o.setAttribute('aria-pressed', String(val(o) === request.sel[q.dataset.k as RequestKey]))));
  doc.querySelectorAll('#opts-also .opt').forEach((o) => o.setAttribute('aria-pressed', String((request.also as string[]).includes(val(o)))));
  (doc.getElementById('fBrand') as HTMLInputElement).value = request.brand;
  (doc.getElementById('fContact') as HTMLInputElement).value = request.contact;
  (doc.getElementById('fNote') as HTMLTextAreaElement).value = request.note;
  (doc.getElementById('fWaUpdates') as HTMLInputElement).checked = request.waUpdates;
  doc.getElementById('waOpt')!.hidden = !onWhatsApp();
  doc.getElementById('err')!.textContent = t(request.err); markInvalid(doc, CHECKED, request.bad, 'err');
  showSending(doc); renderDesign(doc);
  if (request.sent) showSent(doc);
  renderSummary(doc);
}

function choose(k: RequestKey, v: string) {
  request.sel[k] = v;
  // a quantity under the new product's minimum is dropped (denim at 60–150)
  if (k === 'product' && request.sel.qty && belowMinimum(request.sel.qty, v)) {
    request.sel.qty = null;
    document.querySelectorAll('.q[data-k="qty"] .opt').forEach((o) => o.setAttribute('aria-pressed', 'false'));
  }
  document.querySelectorAll(`.q[data-k="${k}"] .opt`).forEach((o) => o.setAttribute('aria-pressed', String(val(o) === v)));
  renderSummary(document); updGo();
}

/** Question 05: any number of the extras, kept in the form's order. */
function toggleAlso(v: string) {
  request.also = cleanAlso(request.also.includes(v) ? request.also.filter((x) => x !== v) : [...request.also, v]);
  document.querySelectorAll('#opts-also .opt').forEach((o) => o.setAttribute('aria-pressed', String((request.also as string[]).includes(val(o)))));
  renderSummary(document);
}

/** Takes the finished design along, or lets it go (it stays on Design your sample). */
function setDesign(d: typeof request.design) {
  const p = d && samplePicks(d);
  request.design = d; request.sel.product = p?.product ?? null; request.sel.qty = p?.qty ?? null;
}

/** The request as the server takes it. */
const payload = (turnstile: string): string => JSON.stringify({
  path: request.sel.path!, product: request.sel.product!, qty: request.sel.qty, have: request.sel.have, also: request.also,
  brand: request.brand, contact: request.contact, note: request.note,
  whatsappUpdates: onWhatsApp() ? request.waUpdates : undefined,
  sample: request.design ?? undefined, lang,
  notice: NOTICE.version, source, turnstile,
} satisfies RequestData);

export const requestFeature = provide('request', {
  prepare: restore,
  mount(signal) {
    if (!document.getElementById('qs')) return;
    // picks carried over from another page (not on back/forward, which would undo a later pick)
    if (arrival !== 'traverse' && !request.sent) {
      const params = new URLSearchParams(location.search), d = keptDesign();
      // a finished design comes along, unless a link asked for another product or it was left out here before
      if (params.has('design')) request.noDesign = false;
      if (params.get('product')) { if (request.design) setDesign(null); }
      else if (d?.done && !request.noDesign) { setDesign(d.order); request.also = cleanAlso([...request.also, ...d.also]); }
      for (const k of ['path', 'product'] as const) { const v = params.get(k); if (v && isOption(k, v)) request.sel[k] = v; }
      if (belowMinimum(request.sel.qty, request.sel.product)) request.sel.qty = null;
      const also = params.get('also'); if (also) request.also = cleanAlso(also.split(','));
      const want = Object.hasOwn(WANT_PICKS, params.get('want') ?? '') ? WANT_PICKS[params.get('want')!] : null;
      if (want?.path) request.sel.path = want.path;
      if (want?.have) request.sel.have = want.have;
      if (want?.also) request.also = cleanAlso([...request.also, want.also]);
    }
    restore(document);
    document.querySelectorAll<HTMLElement>('.q[data-k]').forEach((q) => q.addEventListener('click', (e) => { const o = (e.target as Element).closest('.opt'); if (o) { vib(); choose(q.dataset.k as RequestKey, val(o)); } }, { signal }));
    $('opts-also').addEventListener('click', (e) => { const o = (e.target as Element).closest('.opt'); if (o) { vib(); toggleAlso(val(o)); } }, { signal });
    $('dsDrop').addEventListener('click', () => { vib(); request.noDesign = true; setDesign(null); restore(document); updGo(); $('opts-product').querySelector('button')!.focus({ preventScroll: true }); }, { signal });
    // the questions after sending: each tap is saved on its own; an answer that cannot be saved is
    // simply not thanked for, as they are optional
    $('after').addEventListener('click', async (e) => {
      const o = (e.target as Element).closest('.opt'), q = o?.closest<HTMLElement>('.aq');
      if (!o || !q || !request.followUp) return;
      vib(); request.after[q.dataset.f!] = val(o);
      q.querySelectorAll('.opt').forEach((x) => x.setAttribute('aria-pressed', String(x === o)));
      const saved = await sendFollowUp({ code: request.code, key: request.followUp, ...request.after });
      const t = document.getElementById('afterThanks'); if (t) t.hidden = !saved;
    }, { signal });
    $('fBrand').addEventListener('input', (e) => { request.brand = (e.target as HTMLInputElement).value; }, { signal });
    const showErr = () => { $('err').textContent = t(request.err); markInvalid(document, CHECKED, request.bad, 'err'); };
    $('fContact').addEventListener('input', (e) => {
      request.contact = (e.target as HTMLInputElement).value; $('waOpt').hidden = !onWhatsApp();
      // fixed: its mark goes, and the line with it
      if (request.bad.includes('fContact') && readContact(request.contact)) {
        request.bad = request.bad.filter((id) => id !== 'fContact');
        if (request.err === REACH_HINT || !request.bad.length) request.err = '';
        showErr();
      }
    }, { signal });
    // one field type cannot suit both an email and a number, so what is typed is checked when the field is left
    $('fContact').addEventListener('blur', () => {
      if (!request.contact.trim() || readContact(request.contact) || request.sending || request.sent) return;
      if (!request.bad.includes('fContact')) request.bad = [...request.bad, 'fContact'];
      request.err = REACH_HINT; showErr();
    }, { signal });
    $('fWaUpdates').addEventListener('change', (e) => { request.waUpdates = (e.target as HTMLInputElement).checked; }, { signal });
    $('fNote').addEventListener('input', (e) => { request.note = (e.target as HTMLTextAreaElement).value; }, { signal });
    // the error line is tied to the fields it is about, and focus goes to the first of them (a
    // missing pick: its first option, with the question scrolled to the middle of the screen)
    const fail = (msg: string, bad: string[]) => {
      request.err = msg; request.bad = bad; $('err').textContent = t(msg); markInvalid(document, CHECKED, bad, 'err');
      if (!bad.length) return;
      const first = $(bad[0]);
      if (!first.matches('.opts')) { first.focus(); return; }
      first.querySelector('button')!.focus({ preventScroll: true }); first.closest('.q')!.scrollIntoView({ behavior: rm ? 'auto' : 'smooth', block: 'center' });
    };
    const missingPicks = () => (['path', 'product'] as const).filter((k) => !request.sel[k]).map((k) => `opts-${k}`);
    $('send').addEventListener('click', async () => {
      if (request.sending || request.sent) return;
      vib();
      if (!request.sel.path || !request.sel.product) return fail(ERRORS.picks, missingPicks());
      if (request.brand.trim().length > LIMITS.brand) return fail(ERRORS.brand, ['fBrand']);
      if (!readContact(request.contact)) return fail(ERRORS.contact, ['fContact']);
      request.sending = true; request.err = ''; request.bad = []; $('err').textContent = ''; markInvalid(document, CHECKED, [], 'err'); showSending(document);
      const out = await submit<{ code: string; track?: boolean; followUp?: string }>('submit-request', $('rTs'), payload);
      request.sending = false;
      // the visitor may have gone to another page meanwhile: the state is kept, and shown when they come back
      const here = !!document.getElementById('qs');
      if (here) showSending(document);
      if (isProblem(out)) {
        const bad = out.field === 'picks' ? missingPicks() : FIELD[out.field ?? ''] ?? [];
        if (here) fail(out.error, bad); else { request.err = out.error; request.bad = bad; }
        return;
      }
      request.sent = true; request.code = out.code; request.track = out.track === true; request.followUp = out.followUp ?? '';
      track('generate_lead', { form: 'sample_request', product: request.sel.product ?? '', design: request.design ? 1 : 0 });
      if (request.design) dropDesign();
      toast(t('{code} / request received', { code: out.code })); updGo();
      if (!here) return;
      // the phone bar reads "Request sent" and slides away on the next scroll, as in the prototype
      showSent(document);
      focusHeading($('sentH'));
    }, { signal });
  },
});
