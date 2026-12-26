// Track order: the client portal (phase 3). A person signs in with a 6-digit code sent to the email
// or WhatsApp number on their order (staff add them) or on a request they sent by email, then sees
// their requests that are not orders yet, and their client's orders:
// where each is, the decision waiting on them, the stage photos and the approval log. Approve, Ask
// for changes and Request a photo go to checked database functions that write the log. Approving
// does not move the stage (docs/adr/0005): the order says so until staff move it on.
import { provide } from '../core/lifecycle';
import { $, byId, focusHeading, markInvalid, rm, toast, vib } from '../core/util';
import { ARCS, STAGES, TRACK_HELP, stageAt, stageShares } from '../../data/site';
import { paintArcs } from '../core/mark-arcs';
import { bindPhoto, isLoaded } from '../shell/images';
import { humanToken } from '../core/turnstile';
import { readContact } from '../../../supabase/functions/_shared/forms';
import { sampleLineOf } from '../../../supabase/functions/_shared/sample';
import { ar, dates, t } from '../core/i18n';
import * as api from '../core/portal';

/** Which view is shown, the order open, the sign-in steps and what the server last sent. */
const portal = {
  view: (api.signedIn() ? 'orders' : 'login') as 'login' | 'orders' | 'order',
  data: null as api.Portal | null,
  /** the order open, by id (the data is replaced on every reload) */
  cur: null as number | null,
  codeStep: false,
  id: '',
  who: null as api.Who | null,
  code: '',
  /** when the last code was sent (ms): a new one can be asked for a minute later */
  sentAt: 0,
  tab: 'photos',
  /** the sign-in error line, kept when the page comes back, and the field it is about */
  err: '',
  bad: [] as string[],
  /** log rows added by the last reload (they keep their entrance animation) */
  fresh: 0,
  /** a call to the server is under way: the buttons wait */
  busy: false,
  /** the orders could not be loaded: the list says so, with a way to try again */
  failed: false,
};
const LOGIN_LEAD = 'Sign in with the email or WhatsApp on your order, or the email on your request.';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const stage = stageAt;
const order = () => portal.data?.orders.find((o) => o.id === portal.cur) ?? null;
/** Full Circle runs on Cairo time (the booking page says so too): the log's dates and times are Cairo's, wherever the client is. */
const TZ = 'Africa/Cairo';
const day = (iso: string) => new Date(iso).toLocaleDateString(dates, { day: '2-digit', month: 'short', timeZone: TZ });
const stamp = (iso: string) => day(iso) + ' ' + new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: TZ });
/** How long after a code is sent a new one can be asked for (Auth refuses sooner). */
const RESEND_MS = 60_000;
const resendLeft = () => Math.max(0, Math.ceil((portal.sentAt + RESEND_MS - Date.now()) / 1000));

/** Where a request is before it becomes an order the person can see. */
const REQUEST_LINE: Record<api.Request['status'], string> = { new: 'Received / we reply quickly', replied: 'In talks / first call', converted: 'Order opening' };

/**
 * What the order needs from the client: the open decision; or the last one, answered at this stage
 * and not yet followed by a move (approved: waiting on Full Circle; changes asked: a revised version
 * is coming); or nothing.
 */
type Need = { kind: 'open' | 'approved' | 'changes'; d: api.Decision } | { kind: 'none' };
function need(o: api.Order): Need {
  const open = o.order_decisions.find((d) => d.status === 'open');
  if (open) return { kind: 'open', d: open };
  const answered = o.order_events.filter((e) => (e.kind === 'approved' || e.kind === 'changes_asked') && e.decision_id).sort((a, b) => b.id - a.id)[0];
  if (!answered || o.order_events.some((e) => e.kind === 'stage_moved' && e.id > answered.id)) return { kind: 'none' };
  const d = o.order_decisions.find((x) => x.id === answered.decision_id);
  return d ? { kind: answered.kind === 'approved' ? 'approved' : 'changes', d } : { kind: 'none' };
}
const needLine = (o: api.Order) => {
  const n = need(o);
  if (n.kind === 'open') return n.d.title;
  if (n.kind === 'approved') return t('Approved / waiting on us');
  if (n.kind === 'changes') return t('Changes asked / revision coming');
  return t(o.status === 'delivered' ? 'Delivered' : 'None / on track');
};

/** A stage as the page names it: its part and its step. */
const stageName = (n: number) => { const g = stageAt(n); return `${t(ARCS[g.part].n)} / ${t(g.step)}`; };
function logLine(e: api.LogEntry) {
  const at = (n: number | null) => n ? stageName(n) : '';
  const title = e.title ?? t('Decision');
  switch (e.kind) {
    case 'order_opened': return `${t('Order opened')} / ${at(e.stage)}`;
    case 'decision_opened': return `${title} / ${t('sent to you')}`;
    case 'approved': return `${title} / ${t('approved')}`;
    case 'changes_asked': return `${title} / ${t('changes requested')}${e.note ? ': ' + e.note : ''}`;
    case 'decision_withdrawn': return `${title} / ${t('withdrawn')}`;
    case 'photo_asked': return `${t('Photo requested')} / ${stageName(e.stage ?? 1)}`;
    case 'photo_added': return `${t('Photo added')} / ${stageName(e.stage ?? 1)}`;
    case 'stage_moved': return `${t('Moved to')} ${at(e.to_stage)}${e.note ? ' / ' + e.note : ''}`;
  }
}
const logBy = (e: api.LogEntry) => e.side === 'staff' ? 'Full Circle' : e.actor_id && e.actor_id === api.me() ? t('You') : e.actor_label;

function tView(doc: Document) {
  const g = byId(doc), v = portal.view, o = order();
  g('tLogin').hidden = v !== 'login'; g('tOrders').hidden = v !== 'orders'; g('tOrder').hidden = v !== 'order';
  g('tTitle').textContent = v === 'login' ? t('Track your order.') : v === 'orders' ? t('Your orders.') : o!.code + '.';
  g('tLead').textContent = v === 'login' ? t(LOGIN_LEAD) : v === 'orders' ? t('Every order, where it is, and what we need from you.') : o!.name + ' / ' + stageName(o!.stage);
}

function renderLogin(doc: Document) {
  const g = byId(doc);
  g('tA').hidden = portal.codeStep; g('tB').hidden = !portal.codeStep;
  g('tStep').textContent = t(portal.codeStep ? 'Step 2 of 2' : 'Step 1 of 2'); g('tLoginH').textContent = t(portal.codeStep ? 'Enter the code' : 'Sign in');
  g<HTMLInputElement>('tId').value = portal.id; g<HTMLInputElement>('tCode').value = portal.code;
  g('tErr').textContent = t(portal.err); markInvalid(doc, ['tId', 'tCode'], portal.bad, 'tErr');
  for (const id of ['tSendCode', 'tVerify']) g<HTMLButtonElement>(id).disabled = portal.busy;
  renderResend(doc);
  g<HTMLAnchorElement>('tHelp').href = TRACK_HELP(portal.id);
}

/** "Resend code", or how long until it can be asked for. */
function renderResend(doc: Document) {
  const b = doc.getElementById('tResend') as HTMLButtonElement, left = resendLeft();
  b.disabled = portal.busy || left > 0;
  b.textContent = left ? t('Resend code in {n}s', { n: left }) : t('Resend code');
}

function renderList(doc: Document) {
  const g = byId(doc), d = portal.data;
  g('tWho').textContent = d?.brand ? `${t('Signed in')} / ${d.brand}` : t('Signed in');
  g('tList').innerHTML = !d && portal.failed ? '<p class="dim" style="margin:0;padding:18px 0">' + t('Could not load your orders.') + ' <button class="btn" id="tRetry" style="padding:0;min-height:0;text-decoration:underline;text-underline-offset:4px">' + t('Try again') + '</button></p>'
    : !d ? '<p class="mono dim" style="margin:0;padding:18px 0">' + t('Loading your orders') + '</p>'
    : !d.orders.length && !d.requests.length ? '<p class="dim" style="margin:0;padding:18px 0">' + t('No orders on this account yet. Once we start one, it shows here.') + '</p>'
    : d.requests.map((r) => `<div class="ord req"><span class="code">${esc(r.code)}</span><span>${esc(r.sample ? r.sample.pieces.map((s) => t(s.piece)).join(' + ') : t(r.product))}<br><span class="mono dim">${t('Sample request')}</span></span><span class="mono">${t('Sent {day}', { day: day(r.created_at) })}</span><span class="mono dim">${esc(t(REQUEST_LINE[r.status] ?? ''))}</span><span></span>${r.sample ? `<ul class="req-d">${r.sample.pieces.map((s) => `<li>${esc(sampleLineOf(s, t))}</li>`).join('')}</ul>` : ''}</div>`).join('')
    + d.orders.map((o) => `<button class="ord" data-o="${o.id}"><span class="code">${esc(o.code)}</span><span>${esc(o.name)}<br><span class="mono dim">${esc(o.summary ?? o.product)}</span></span><span class="mono">${stageName(o.stage)}</span><span class="mono ${need(o).kind === 'open' ? 'need' : 'dim'}">${esc(needLine(o))}</span><span class="arrow" aria-hidden="true">→</span></button>`).join('');
  g('tUpd').hidden = !d?.whatsapp;
  g<HTMLInputElement>('tUpdates').checked = !!d?.updates;
}

const photoTile = (p: api.Photo, k: number, instant: boolean) => {
  const url = portal.data!.urls[p.object_path], g = stage(p.stage);
  const img = url ? `<img src="${esc(url)}" alt="${esc(p.caption ?? '')}" class="fill${instant && isLoaded(url) ? ' ok' : ''}" loading="lazy" decoding="async">` : '';
  return `<div class="ph" style="--tone:radial-gradient(70% 60% at ${30 + (k % 3) * 20}% 40%,${g.tone},#1b1b18 72%)">${img}<div class="cap mono"><span>${t(g.step)}</span><span>${k === 0 ? t('Latest') : ''}</span></div></div>`;
};

/** instant: a page coming back shows photos already seen without fading them in again */
function renderOrder(doc: Document, instant = false) {
  const o = order(); if (!o) return;
  const s = o.stage - 1, g = byId(doc), n = need(o);
  // the arcs as far as the order has gone, its part and step in the middle, and the steps behind it in the rail
  paintArcs(doc.getElementById('oMark') as SVGSVGElement | null, stageShares(o.stage), doc.getElementById('oDot'));
  g('oNum').textContent = t(ARCS[STAGES[s].part].n); g('oSub').textContent = t(STAGES[s].step);
  [...g('oRail').querySelectorAll('i')].forEach((i, k) => { i.className = k < s ? 'on' : k === s ? 'cur' : ''; });
  [...g('oRail').children].forEach((d, p) => d.classList.toggle('here', p === STAGES[s].part));
  g('oMeta').textContent = o.code + ' / ' + (o.summary ?? o.product); g('oName').textContent = o.name;
  const open = n.kind === 'open';
  g('tChip').classList.toggle('ok', open); g('tChipT').textContent = t(open ? 'Waiting on you' : o.status === 'delivered' ? 'Delivered' : 'On track');
  g('oDecision').classList.toggle('done', !open);
  g('oDecT').textContent = t(open ? 'Your decision' : n.kind === 'approved' ? 'Approved' : n.kind === 'changes' ? 'Changes asked' : 'Next decision');
  // the red dot means "needs you", so it shows only while a decision is waiting (as in the list)
  g('oDecT').classList.toggle('need', open); g('oDecT').classList.toggle('dim', !open);
  g('oDecH').textContent = n.kind === 'none' ? t(STAGES[s].ok) : n.d.title;
  g('oDecP').textContent = open ? n.d.body ?? ''
    : n.kind === 'approved' ? t('Approved. Waiting on Full Circle to move the order on; we will message you when the next decision is ready.')
    : n.kind === 'changes' ? t('We are making the changes and will send a revised version for you to approve.')
    : t('Nothing needed from you right now. We will message you when the next decision is ready.');
  g('oDecBtns').hidden = !open;
  for (const id of ['oApprove', 'oChanges']) g<HTMLButtonElement>(id).disabled = portal.busy;
  const photos = [...o.stage_photos].sort((a, b) => b.id - a.id);
  g('oPhotos').innerHTML = photos.length ? photos.map((p, k) => photoTile(p, k, instant)).join('')
    : '<p class="dim" style="grid-column:1/-1;margin:0">' + t('No photos yet. We add them as the order moves through each stage.') + '</p>';
  g<HTMLButtonElement>('oPhoto').disabled = portal.busy || o.photo_requests.some((r) => r.stage === o.stage && !r.answered_at);
  const specs = [...o.order_specs].sort((a, b) => a.position - b.position || a.key.localeCompare(b.key)).map((r) => [r.key, r.value]);
  if (o.qty && !specs.some(([k]) => k === 'Quantity')) specs.push([t('Quantity'), t('{n} pcs', { n: o.qty })]);
  g('oSpecs').innerHTML = specs.map(([a, b]) => `<tr><th>${esc(a)}</th><td>${esc(b)}</td></tr>`).join('');
  const log = [...o.order_events].sort((a, b) => b.id - a.id);
  g('oLog').innerHTML = log.map((e, k) => `<tr${k < portal.fresh ? ' class="new"' : ''}><td>${stamp(e.created_at)}</td><td>${esc(logLine(e))}</td><td>${esc(logBy(e))}</td></tr>`).join('');
}

function renderTabs(doc: Document) {
  // one tab stop for the row (arrow keys move between tabs), on the tab that is shown
  doc.querySelectorAll<HTMLElement>('.tabs2 [role=tab]').forEach((x) => { const on = x.dataset.tab === portal.tab; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1; });
  doc.querySelectorAll<HTMLElement>('[data-panel]').forEach((p) => p.hidden = p.dataset.panel !== portal.tab);
}

function restore(doc: Document) {
  if (!doc.getElementById('tLogin')) return;
  if (portal.view === 'order' && !order()) portal.view = api.signedIn() ? 'orders' : 'login';
  renderLogin(doc);
  if (portal.view !== 'login') renderList(doc);
  if (order()) renderOrder(doc, true);
  renderTabs(doc);
  tView(doc);
}

export const trackFeature = provide('track', {
  prepare: restore,
  mount(signal) {
    if (!document.getElementById('tLogin')) return;
    restore(document);
    const live = () => !signal.aborted;
    const bindPhotos = () => $('oPhotos').querySelectorAll<HTMLImageElement>('img').forEach(bindPhoto);
    const bindList = () => {
      $('tList').querySelectorAll<HTMLElement>('.ord[data-o]').forEach((b) => b.addEventListener('click', () => openOrder(+b.dataset.o!), { signal }));
      document.getElementById('tRetry')?.addEventListener('click', () => { portal.failed = false; renderList(document); bindList(); reload(); }, { signal });
    };
    bindList(); bindPhotos();
    const busy = (on: boolean) => { portal.busy = on; if (live()) { renderLogin(document); if (order()) { for (const id of ['oApprove', 'oChanges']) $<HTMLButtonElement>(id).disabled = on; } } };

    /** Back to the sign-in, with a line saying why (the session ended). */
    const toLogin = (msg = '') => {
      api.signOut(); portal.data = null; portal.failed = false; portal.cur = null; portal.view = 'login'; portal.codeStep = false; portal.code = ''; portal.err = msg; portal.bad = [];
      if (!live()) return;
      renderLogin(document); tView(document); focusHeading($('tTitle'));
    };
    /**
     * Fetches everything again and redraws the view shown. Log rows that were not there before keep
     * their entrance. False when it could not (the reason is on screen).
     */
    async function reload() {
      const before = new Set(order()?.order_events.map((e) => e.id) ?? []);
      try {
        portal.data = await api.load();
      } catch (e) {
        if (e instanceof api.SignedOut) { toLogin(api.AUTH_ERRORS.signedOut); return false; }
        portal.failed = true;
        if (live()) { toast(t('Could not reach Full Circle. Try again')); if (!portal.data) { renderList(document); bindList(); } }
        return false;
      }
      portal.failed = false;
      const o = order();
      portal.fresh = o && before.size ? o.order_events.filter((e) => !before.has(e.id)).length : 0;
      if (portal.view === 'order' && !o) portal.view = 'orders';
      if (!live()) return true;
      renderList(document); bindList();
      if (o) { renderOrder(document); bindPhotos(); }
      tView(document);
      return true;
    }
    // each change of view puts focus on the page title, which names the new view
    const showList = () => { renderList(document); bindList(); portal.view = 'orders'; tView(document); focusHeading($('tTitle')); };
    function openOrder(id: number) {
      portal.cur = id; portal.fresh = 0; renderOrder(document); bindPhotos(); portal.view = 'order'; tView(document);
      scrollTo({ top: 0, behavior: rm ? 'auto' : 'smooth' }); focusHeading($('tTitle'));
    }
    // a session kept from an earlier visit: show its orders
    if (api.signedIn() && !portal.data) reload();

    /** Runs a client action, then shows the order as the server now has it. */
    async function act(fn: Parameters<typeof api.act>[0], args: object, done: string) {
      if (portal.busy) return false;
      vib(); busy(true);
      let problem;
      try { problem = await api.act(fn, args); } catch { busy(false); toLogin(api.AUTH_ERRORS.signedOut); return false; }
      if (problem) { busy(false); if (live()) toast(t(problem.error)); await reload(); return false; }
      await reload(); busy(false);
      if (live()) { renderOrder(document); bindPhotos(); toast(done); }
      return true;
    }
    $('oApprove').addEventListener('click', async () => {
      const o = order(), n = o && need(o); if (!o || n?.kind !== 'open') return;
      // the buttons are gone; focus goes to the heading that replaced them
      if (await act('approve_decision', { p_decision: n.d.id }, `${o.code} / ${t('approved')}`) && live()) focusHeading($('oDecH'));
    }, { signal });
    $('oChanges').addEventListener('click', async () => {
      const o = order(), n = o && need(o); if (!o || n?.kind !== 'open') return;
      if (await act('request_changes', { p_decision: n.d.id }, t('Changes sent to the team')) && live()) focusHeading($('oDecH'));
    }, { signal });
    $('oPhoto').addEventListener('click', () => {
      const o = order(); if (!o) return;
      act('request_photo', { p_order: o.id }, t('Photo requested / floor notified'));
    }, { signal });
    $('tUpdates').addEventListener('change', async (e) => {
      const box = e.target as HTMLInputElement, on = box.checked;
      box.disabled = true;
      let problem;
      // the session ended meanwhile: the box is left as it was, and usable after the next sign-in
      try { problem = await api.setUpdates(on); } catch { box.disabled = false; box.checked = !on; toLogin(api.AUTH_ERRORS.signedOut); return; }
      box.disabled = false;
      if (problem) { box.checked = !on; toast(t(problem.error)); return; }
      if (portal.data) portal.data.updates = on;
      toast(t(on ? 'Order updates on WhatsApp: on' : 'Order updates on WhatsApp: off'));
    }, { signal });

    const tabs = [...document.querySelectorAll<HTMLElement>('.tabs2 [role=tab]')];
    tabs.forEach((x) => x.addEventListener('click', () => { portal.tab = x.dataset.tab!; renderTabs(document); }, { signal }));
    document.querySelector<HTMLElement>('.tabs2')!.addEventListener('keydown', (e) => {
      const i = tabs.findIndex((x) => x.dataset.tab === portal.tab), on = ar ? -1 : 1;
      const to = ({ ArrowRight: i + on, ArrowLeft: i - on, Home: 0, End: tabs.length - 1 } as Record<string, number>)[e.key];
      if (to === undefined) return;
      e.preventDefault(); const next = tabs[(to + tabs.length) % tabs.length]; portal.tab = next.dataset.tab!; renderTabs(document); next.focus();
    }, { signal });

    $('tId').addEventListener('input', (e) => { portal.id = (e.target as HTMLInputElement).value; }, { signal });
    $('tCode').addEventListener('input', (e) => { portal.code = (e.target as HTMLInputElement).value; }, { signal });
    // the error line is tied to the field it is about, which gets focus
    const setErr = (msg: string, field?: string) => {
      portal.err = msg; portal.bad = field ? [field] : [];
      if (!live()) return;
      $('tErr').textContent = t(msg); markInvalid(document, ['tId', 'tCode'], portal.bad, 'tErr');
      if (field) $(field).focus();
    };
    const send = async () => {
      if (portal.busy) return;
      const c = readContact(portal.id = $<HTMLInputElement>('tId').value);
      if (!c) return setErr(api.AUTH_ERRORS.id, 'tId');
      if (c.channel === 'whatsapp' && !c.whatsapp) return setErr(api.AUTH_ERRORS.country, 'tId');
      const who: api.Who = c.channel === 'email' ? { email: c.email } : { phone: c.whatsapp! };
      setErr(''); busy(true);
      let captcha: string;
      try { captcha = await humanToken($('tTs')); } catch { busy(false); return setErr(api.AUTH_ERRORS.robot); }
      const problem = await api.sendCode(who, captcha);
      busy(false);
      if (problem) return setErr(problem.error, 'tId');
      portal.who = who; portal.codeStep = true; portal.code = ''; portal.sentAt = Date.now();
      if (!live()) return;
      renderLogin(document); $('tCode').focus(); toast(t('Code sent'));
    };
    // the code did not come: the same email or number gets a new one, once a minute
    const resend = async () => {
      if (portal.busy || !portal.who || resendLeft()) return;
      vib(); setErr(''); busy(true);
      let captcha: string;
      try { captcha = await humanToken($('tTs')); } catch { busy(false); return setErr(api.AUTH_ERRORS.robot); }
      const problem = await api.sendCode(portal.who, captcha);
      if (!problem) { portal.sentAt = Date.now(); portal.code = ''; }
      busy(false);
      if (problem) return setErr(problem.error);
      if (!live()) return;
      renderLogin(document); $('tCode').focus(); toast(t('New code sent'));
    };
    $('tResend').addEventListener('click', resend, { signal });
    const tick = setInterval(() => { if (portal.codeStep && portal.sentAt) renderResend(document); }, 1000);
    signal.addEventListener('abort', () => clearInterval(tick), { once: true });
    $('tSendCode').addEventListener('click', send, { signal });
    $('tId').addEventListener('keydown', (e) => { if (e.key === 'Enter') send(); }, { signal });
    const verify = async () => {
      if (portal.busy || !portal.who) return;
      const code = $<HTMLInputElement>('tCode').value.trim();
      if (!/^\d{6}$/.test(code)) return setErr(api.AUTH_ERRORS.code, 'tCode');
      setErr(''); busy(true);
      const problem = await api.verifyCode(portal.who, code);
      if (problem) { busy(false); return setErr(problem.error, 'tCode'); }
      portal.codeStep = false; portal.code = ''; portal.data = null; portal.failed = false; portal.view = 'orders';
      busy(false);
      if (!live()) return;
      showList(); toast(t('Signed in'));
      await reload();
    };
    $('tVerify').addEventListener('click', verify, { signal });
    $('tCode').addEventListener('keydown', (e) => { if (e.key === 'Enter') verify(); }, { signal });
    const back = () => { portal.codeStep = false; portal.err = ''; portal.bad = []; renderLogin(document); };
    $('tBack').addEventListener('click', () => { back(); $('tId').focus(); }, { signal });
    $('tOut').addEventListener('click', () => toLogin(), { signal });
    $('tAll').addEventListener('click', showList, { signal });
  },
});

