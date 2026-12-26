// Phone bar: Request a sample + WhatsApp. On the request page and on Book a call the main button walks you
// through the page's own picks; where a form is on the screen (Contact, Track, the booking's details) it steps aside.
import { navigate } from 'astro:transitions/client';
import type { Feature } from '../core/lifecycle';
import { $, page, rm, vib } from '../core/util';
import { book, bookPicked, picked, request, yo } from '../core/state';
import { t, to } from '../core/i18n';
import { REQUEST_QUESTIONS, ROUTES, waPage, type PageKey } from '../../data/site';

const mbar = $('mbar'), goBtn = $<HTMLButtonElement>('mbarGo');

export function updGo() {
  const n = picked();
  const all = REQUEST_QUESTIONS.length;
  const p = page();
  if (p === 'start') goBtn.textContent = request.sent ? t('Request sent') : n < all ? t('Continue / {n} of {all} picked', { n, all }) : t('Add your details');
  // Book a call (5 Dec 2026): how, day and time, then the details
  else if (p === 'book') goBtn.textContent = book.sent ? t('Booked') : !book.calendar ? t('Book it') : bookPicked() < 3 ? t('Book it / {n} of 3 picked', { n: bookPicked() }) : t('Add your details');
  else goBtn.textContent = t('Request a sample');
}

/** The form a page's bar steps aside for (5 Dec 2026), so it never covers a field or the form's own button. */
const FORMS: Partial<Record<PageKey, string>> = { contact: '#cForm', track: '#tLogin', book: '#bkBox .form-box' };
const formInView = (p: PageKey) => {
  const f = FORMS[p] ? document.querySelector(FORMS[p]!) : null;
  if (!f) return false;
  const r = f.getBoundingClientRect();
  return r.height > 0 && r.top < innerHeight - 84 && r.bottom > 60;
};

export function updBar() {
  const p = page(), hdr = document.getElementById('hdr'), hero = document.querySelector('.hero');
  const past = p !== 'home' || innerWidth <= 760 || !hero || hero.getBoundingClientRect().bottom < 80;
  mbar.classList.toggle('show', past && !hdr?.classList.contains('open') && !(p === 'start' && request.sent) && !(p === 'book' && book.sent)
    && !(p === 'how' && yo.visible) && !formInView(p));
}
// While a text field has focus the keyboard is up, and the bar riding on it would cover the field being typed
// in: it steps down until the field lets go (a class of its own, so what the bar shows and says is kept).
const typing = () => mbar.classList.toggle('typing', !!document.activeElement?.matches('input:not([type=checkbox],[type=radio],[type=button],[type=submit]),textarea,select'));
document.addEventListener('focusin', typing);
// focus has not moved on yet while it leaves, so the check waits for the move to be done
document.addEventListener('focusout', () => setTimeout(typing));

goBtn.addEventListener('click', () => {
  vib();
  const go = (id: string) => $(id).scrollIntoView({ behavior: rm ? 'auto' : 'smooth', block: 'center' });
  if (page() === 'book') {
    // the next pick missing, or the details once all three are made
    if (!book.calendar || !book.kind) go('bookKinds');
    else if (!book.day) go('bkDays');
    else if (!book.start) go('bkTimes');
    else { go('bkBox'); setTimeout(() => $('bName')?.focus({ preventScroll: true }), 450); }
    return;
  }
  if (page() !== 'start') { navigate(to(ROUTES.start)); return; }
  const missing = [...document.querySelectorAll<HTMLElement>('.q[data-k]')].find((q) => !request.sel[q.dataset.k as keyof typeof request.sel]);
  if (missing) missing.scrollIntoView({ behavior: rm ? 'auto' : 'smooth', block: 'center' });
  else { $('summary').scrollIntoView({ behavior: rm ? 'auto' : 'smooth', block: 'center' }); setTimeout(() => $('fBrand')?.focus({ preventScroll: true }), 450); }
});

export const mbarFeature: Feature = {
  mount() {
    // the bar stays from page to page, so its WhatsApp message follows the page
    $<HTMLAnchorElement>('mbarWa').href = waPage(page());
    // typing is checked again on each page: a field that leaves with its page need not send a focusout (iOS,
    // where a tapped link takes no focus)
    typing(); updGo(); updBar();
  },
};
