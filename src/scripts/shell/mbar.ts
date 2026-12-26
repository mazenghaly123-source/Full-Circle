// Phone bar: Request a sample + WhatsApp. On the request page the main button walks you through it.
import { navigate } from 'astro:transitions/client';
import type { Feature } from '../core/lifecycle';
import { $, page, rm, vib } from '../core/util';
import { picked, request, yo } from '../core/state';
import { REQUEST_QUESTIONS, ROUTES } from '../../data/site';

const mbar = $('mbar'), goBtn = $<HTMLButtonElement>('mbarGo');

export function updGo() {
  const n = picked();
  const all = REQUEST_QUESTIONS.length;
  if (page() === 'start') goBtn.textContent = request.sent ? 'Request sent' : n < all ? `Continue / ${n} of ${all} picked` : 'Add your details';
  else goBtn.textContent = 'Request a sample';
}

export function updBar() {
  const p = page(), hdr = document.getElementById('hdr'), hero = document.querySelector('.hero');
  const past = p !== 'home' || innerWidth <= 760 || !hero || hero.getBoundingClientRect().bottom < 80;
  mbar.classList.toggle('show', past && !hdr?.classList.contains('open') && !(p === 'start' && request.sent) && !(p === 'how' && yo.visible));
}
// While a text field has focus the keyboard is up, and the bar riding on it would cover the field being typed
// in: it steps down until the field lets go (a class of its own, so what the bar shows and says is kept).
const typing = () => mbar.classList.toggle('typing', !!document.activeElement?.matches('input:not([type=checkbox],[type=radio],[type=button],[type=submit]),textarea,select'));
document.addEventListener('focusin', typing);
// focus has not moved on yet while it leaves, so the check waits for the move to be done
document.addEventListener('focusout', () => setTimeout(typing));

goBtn.addEventListener('click', () => {
  vib();
  if (page() !== 'start') { navigate(ROUTES.start); return; }
  const missing = [...document.querySelectorAll<HTMLElement>('.q')].find((q) => !request.sel[q.dataset.k as keyof typeof request.sel]);
  if (missing) missing.scrollIntoView({ behavior: rm ? 'auto' : 'smooth', block: 'center' });
  else { $('summary').scrollIntoView({ behavior: rm ? 'auto' : 'smooth', block: 'center' }); setTimeout(() => $('fBrand')?.focus({ preventScroll: true }), 450); }
});

export const mbarFeature: Feature = {
  // typing is checked again on each page: a field that leaves with its page need not send a focusout (iOS,
  // where a tapped link takes no focus)
  mount() { typing(); updGo(); updBar(); },
};
