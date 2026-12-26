// Design your sample: one step at a time on the three parts of the circle. Each answer fills its part's arc; the
// piece in the middle grows from a sketch to a flat with its measurements, to 3D in its fabric, to a launch photo.
// At the end the circle closes and the spec sheet is ready: it goes with the sample request (core/design.ts keeps
// it in this browser until then), to WhatsApp, or on paper. The options are in _shared/sample.ts, the drawings in
// data/builder.ts, the 3D in builder-3d.ts, loaded the first time 3D is shown.
import { provide } from '../core/lifecycle';
import { focusHeading, rm, vib } from '../core/util';
import { t, to } from '../core/i18n';
import { keepDesign, keptDesign } from '../core/design';
import { ARCS, ROUTES, WA_HELLO, pad, ring, waLink, whatsappLink } from '../../data/site';
import { PIECES, STEPS, STYLE_CLOSING, firstOf, flatSvg, hexOf, isLight, onBack, samplePiece, side, weaveOf, type Picks, type View } from '../../data/builder';
import {
  IMPORTED, PACKING, SAMPLE_LIMITS, SHIP_TO, isAsked, questionsOf, sampleLineOf, sampleMinOk, sampleRows, sampleTotal,
  type Question, type SamplePiece, type SampleSpec,
} from '../../../supabase/functions/_shared/sample';
import { REQUEST_ALSO, type AlsoOption } from '../../../supabase/functions/_shared/forms';
import type { Look } from './builder-3d';

/** A piece on the page: its answers, its colours in the order picked, and the quantities typed (the rest follow the minimum). */
type Sel = { p: SamplePiece; picks: Picks; colours: string[]; qty: Record<string, number> };

/** What the last step offers: the launch content and the branding. The other extras come before a design, not after it. */
const ALSO = REQUEST_ALSO.options.filter((o) => o !== 'Tech pack' && o !== 'Patterns');
const GAP = 7;

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const fresh = (p: SamplePiece): Sel => ({ p, picks: firstOf(p), colours: [p.colours.opts[0]], qty: {} });
const qtyOf = (s: Sel, c: string) => s.qty[c] ?? (s.p.perColour ? s.p.min : Math.ceil(s.p.min / s.colours.length / 10) * 10);
const specOf = (s: Sel): SampleSpec => ({ piece: s.p.n, picks: s.picks, colours: s.colours.map((n) => ({ n, qty: qtyOf(s, n) })) });
/** A kept piece, back on the page: a question it has no answer for takes its first option again. */
const selOf = (x: SampleSpec): Sel => {
  const p = samplePiece(x.piece)!, picks: Picks = {};
  for (const q of questionsOf(p)) if (isAsked(q, picks)) picks[q.k] = x.picks[q.k] ?? q.opts[0];
  return { p, picks, colours: x.colours.length ? x.colours.map((c) => c.n) : [p.colours.opts[0]], qty: Object.fromEntries(x.colours.map((c) => [c.n, c.qty])) };
};
/** Sets an answer, and keeps the others in step: a question it switches on gets its first option, one it switches off goes. */
function answer(s: Sel, k: string, v: string) {
  const picks: Picks = {};
  for (const q of questionsOf(s.p)) {
    const val = q.k === k ? v : k === 'style' && q.k === 'closing' && STYLE_CLOSING[s.picks.style] === s.picks.closing ? STYLE_CLOSING[v] : s.picks[q.k];
    if (isAsked(q, picks)) picks[q.k] = val ?? q.opts[0];
  }
  s.picks = picks;
}

const minText = (p: SamplePiece) => t(p.perColour ? '{n} per colour' : '{n} pieces', { n: p.min });
const look = (s: Sel): Look => ({ front: side(s.p, s.picks), back: side(s.p, s.picks, true), weave: weaveOf(s.p, s.picks.fabric), colour: hexOf(s.colours[0]), wash: s.p.colours.q === 'Wash' ? s.colours[0] : s.picks.finish ?? '', pants: !!s.picks.rise || ['sweatpants', 'shorts'].includes(s.p.key) });

const opt = (k: string, v: string, on: boolean, extra = '') => `<button type="button" class="opt" data-k="${k}" data-v="${esc(v)}" aria-pressed="${on}"><span class="tk"></span>${esc(t(v))}${extra}</button>`;
const group = (q: Question, now: string | string[] | undefined) => {
  const id = `dq-${q.k}`, on = (v: string) => (Array.isArray(now) ? now.includes(v) : now === v);
  return `<p class="dys-q mono" id="${id}">${esc(t(q.q))}</p><div class="opts" role="group" aria-labelledby="${id}">${q.opts.map((v) => opt(q.k, v, on(v), IMPORTED.includes(v) ? `<span class="imp">${esc(t('Imported'))}</span>` : '')).join('')}</div>`;
};
const ans = (html: string) => `<p class="dys-ans"><span class="rd"></span><span>${html}</span></p>`;
const link = (href: string, words: string, blank = false) => `<a class="linkline" href="${href}"${blank ? ' target="_blank" rel="noopener"' : ''}>${esc(t(words))}</a>`;

/** The answer under each step: what happens with it at the factory. */
const NOTES: Record<string, () => string> = {
  fit: () => esc(t('The fit goes into the pattern before anything is cut.')),
  logo: () => esc(t('No logo yet? Pick Branding at the end, and we design it with you.')),
  fabric: () => `${esc(t('You see and touch the swatches before the sample.'))} ${link(to(ROUTES.fabrics), 'See the fabrics')}`,
  trims: () => esc(t('Trim cards come with the swatches. Imported trims too.')),
  details: () => esc(t('Every detail is checked on the sample before bulk.')),
  ship: () => esc(t('Made in Cairo, shipped to you wherever you sell.')),
  also: () => esc(t('By request. Pick any, or none.')),
};

type Order = { pack: string; ship: string[]; also: AlsoOption[] };

function stepHtml(i: number, s: Sel, o: Order, seen: boolean): string {
  const st = STEPS[i], p = s.p;
  const head = `<div class="dys-h"><span class="mono">${pad(i + 1)} / ${esc(t(ARCS[st.part].n))}</span>${seen ? `<button type="button" class="linkline" data-sheet>${esc(t('Back to the sheet'))}</button>` : `<span class="mono dim">${esc(t('Step {i} of {n}', { i: i + 1, n: STEPS.length }))}</span>`}</div><h2 class="camp" id="dysQ">${esc(t(st.q))}</h2>`;
  const asked = (st.ask ? p.ask[st.ask] : []).filter((q) => isAsked(q, s.picks)), note = NOTES[st.k] ? ans(NOTES[st.k]()) : '';
  const groups = asked.map((q) => group(q, s.picks[q.k]));
  switch (st.k) {
    case 'product':
      return head + `<div class="dys-pieces" role="group" aria-labelledby="dysQ">${PIECES.map((q) => `<button type="button" class="dys-pc" data-piece="${q.key}" aria-pressed="${q === p}"><svg viewBox="-10 -4 220 220" aria-hidden="true">${flatSvg(q, firstOf(q), 'flat', { plain: true })}</svg><b>${esc(t(q.n))}</b><span class="mono dim">${esc(t(q.perColour ? 'From {n} / colour' : 'From {n} pcs', { n: q.min }))}</span></button>`).join('')}
        <a class="dys-pc dys-other" href="${waLink('قطعة مش موجودة في Design your sample')}" target="_blank" rel="noopener"><span class="plus" aria-hidden="true"></span><b>${esc(t('Something else'))}</b><span class="mono dim">${esc(t('Ask on WhatsApp'))}</span></a></div>`;
    case 'fabric': {
      const full = s.colours.length >= SAMPLE_LIMITS.colours;
      return head + groups[0]
        + `<p class="dys-q mono" id="dq-colour">${esc(t(p.colours.q))} <span class="dim">/ ${esc(t('up to {n}', { n: SAMPLE_LIMITS.colours }))}</span></p><div class="dys-sw" role="group" aria-labelledby="dq-colour">${p.colours.opts.map((c) => { const on = s.colours.includes(c); return `<button type="button" class="sw" data-colour="${esc(c)}" aria-pressed="${on}"${full && !on ? ' disabled' : ''}><i style="background:${c === 'Your Pantone' ? 'conic-gradient(#c5322b,#c96832,#5d5f45,#243e8f,#5a1f2a,#c5322b)' : hexOf(c)}"></i><span>${esc(t(c))}</span></button>`; }).join('')}</div>`
        + groups.slice(1).join('') + note;
    }
    case 'qty': {
      const spec = specOf(s), ok = sampleMinOk(p, spec);
      return head + `<div class="dys-qty">${s.colours.map((c) => `<div class="qrow"><i style="background:${hexOf(c)}"></i><span>${esc(t(c))}</span><div class="step" dir="ltr"><button type="button" data-qty="${esc(c)}" data-d="-10" aria-label="${esc(t('Ten fewer'))}">−</button><input inputmode="numeric" data-qin="${esc(c)}" value="${qtyOf(s, c)}" aria-label="${esc(t('Pieces in {c}', { c: t(c) }))}"><button type="button" data-qty="${esc(c)}" data-d="10" aria-label="${esc(t('Ten more'))}">+</button></div></div>`).join('')}
        <div class="qtot"><span class="mono dim">${esc(t('Total'))}</span><b>${esc(t('{n} pcs', { n: sampleTotal(spec) }))}</b></div></div>`
        + `<p class="dys-min${ok ? '' : ' low'}" role="status">${ok ? esc(t('Above the minimum: {min}.', { min: minText(p) })) : `${esc(t('The minimum here is {min}.', { min: minText(p) }))} ${link(to(ROUTES.book), 'Fewer? Book a call')}`}</p>`
        + groups.join('') + ans(`${esc(t('Sample'))}: ${esc(t(p.samp))}. ${esc(t('Bulk is made against the sample you approve.'))}`);
    }
    case 'ship':
      return head + group(PACKING, o.pack) + group({ k: 'ship', q: 'Where it sells', opts: SHIP_TO }, o.ship) + note;
    case 'also':
      return head + `<div class="opts" role="group" aria-labelledby="dysQ">${ALSO.map((a) => opt('also', a, o.also.includes(a))).join('')}</div>` + note;
    default:
      return head + groups.join('') + note;
  }
}

/** A flat for the sheet, front or back, in the piece's first colour. */
const sheetFlat = (s: Sel, back: boolean) => { const hex = hexOf(s.colours[0]); return `<svg viewBox="-14 -10 236 245" aria-hidden="true" class="${isLight(hex) ? 'lt' : ''}" style="--pc:${hex}">${flatSvg(s.p, s.picks, 'flat', { back, brand: true, t })}</svg>`; };

function sheetHtml(list: Sel[], o: Order): string {
  const date = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }), many = list.length > 1;
  const rows = list.map((s, n) => {
    const spec = specOf(s), ok = sampleMinOk(s.p, spec);
    const dl: [string, string][] = [...sampleRows(spec, t), [t('Total'), `${t('{n} pcs', { n: sampleTotal(spec) })} (${ok ? t('above the minimum') : t('the minimum is {min}', { min: minText(s.p) })})`], [t('Sample'), t(s.p.samp)]];
    return `<article class="sh-pc"><div class="sh-fig"><span class="mono">${pad(n + 1)}</span>${sheetFlat(s, false)}${sheetFlat(s, true)}</div>
      <div><div class="sh-h"><h3 class="camp">${esc(t(s.p.n))}</h3><span class="sh-ed"><button type="button" class="linkline" data-edit="${n}">${esc(t('Change'))}</button>${many ? `<button type="button" class="linkline" data-del="${n}">${esc(t('Remove'))}</button>` : ''}</span></div>
      <dl>${dl.map(([k, v]) => `<div><dt class="mono">${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></div></article>`;
  }).join('');
  const also = o.also.map((a) => t(a)).join(' + '), ship = o.ship.map((x) => t(x)).join(' + ');
  const text = `${WA_HELLO}، صممت ${many ? 'القطع دي' : 'القطعة دي'} وعايز عينة:\n${list.map((s) => `- ${sampleLineOf(specOf(s), t)}`).join('\n')}`;
  return `<div class="sh-top"><span class="mono">${esc(t('Spec sheet'))}</span><span class="mono dim" dir="ltr">${date}</span></div>
    <h2 class="camp wide" id="dysSheetH" tabindex="-1">${esc(t('Full circle.'))}</h2><p class="sh-lead">${esc(many ? t('{n} pieces, ready to send as your sample request.', { n: list.length }) : t('Your piece, ready to send as your sample request.'))}</p>
    ${rows}
    <dl class="sh-foot"><div><dt class="mono">${esc(t('Packing'))}</dt><dd>${esc(t(o.pack))}</dd></div><div><dt class="mono">${esc(t('Sells in'))}</dt><dd>${esc(ship || t('To decide'))}</dd></div><div><dt class="mono">${esc(t('Also'))}</dt><dd>${esc(also || t('Nothing else'))}</dd></div></dl>
    <div class="sh-act"><a class="btn btn-red" href="${to(ROUTES.start)}?design=1">${esc(many ? t('Request these samples') : t('Request this sample'))}</a>${list.length < SAMPLE_LIMITS.pieces ? `<button type="button" class="btn btn-line" id="dysAdd">${esc(t('Add another piece'))}</button>` : ''}<button type="button" class="btn btn-line" id="dysPrint">${esc(t('Save as PDF'))}</button></div>
    <p class="sh-note">${esc(t('The sheet goes with your request. It is free, with no commitment.'))} <a class="linkline" href="${whatsappLink(text)}" target="_blank" rel="noopener">${esc(t('Or send it on WhatsApp'))}</a></p>`;
}

export const builderFeature = provide('builder', {
  mount(signal) {
    const root = document.getElementById('dys');
    if (!root) return;
    const stage = document.getElementById('dysStage')!, body = document.getElementById('dysBody')!, flatG = document.getElementById('dysFlatG')!;
    const flatSvgEl = document.getElementById('dysFlat')!, cv = document.getElementById('dys3d') as HTMLCanvasElement;
    const next = document.getElementById('dysNext') as HTMLButtonElement, back = document.getElementById('dysBack') as HTMLButtonElement;
    const sheet = document.getElementById('dysSheet')!, card = document.getElementById('dysSheetCard')!;
    const o = { signal }, smooth: ScrollBehavior = rm ? 'auto' : 'smooth';

    // what was left here last time comes back; a link to a piece (?piece=hoodie) starts that piece instead,
    // unless it is the one already in hand
    const kept = keptDesign(), want = PIECES.find((p) => p.key === new URLSearchParams(location.search).get('piece'));
    const list: Sel[] = kept && (!want || kept.order.pieces.some((x) => x.piece === want.n)) ? kept.order.pieces.map(selOf) : [fresh(want ?? PIECES[0])];
    const resumed = !!kept && !(want && !kept.order.pieces.some((x) => x.piece === want.n));
    const order: Order = resumed ? { pack: kept!.order.pack || PACKING.opts[0], ship: kept!.order.ship, also: kept!.also } : { pack: PACKING.opts[0], ship: [], also: [] };
    let cur = want ? Math.max(0, list.findIndex((s) => s.p === want)) : list.length - 1;
    let step = resumed ? Math.min(kept!.step, STEPS.length - 1) : 0, done = resumed && kept!.done, view: View | null = null;
    /** Every step has been answered once: a change goes straight back to the sheet. */
    let seen = done;
    const s = () => list[cur];
    /** A second piece shares the order's packing, delivery and launch, so its steps end at the quantity. */
    const lastStep = () => (seen ? STEPS.findIndex((x) => x.k === 'qty') : STEPS.length - 1);
    const keep = () => keepDesign({ order: { pieces: list.map(specOf), pack: order.pack, ship: order.ship }, also: order.also, step, done });

    let three: Awaited<ReturnType<typeof import('./builder-3d').create3d>> | null = null, loading = false, failed = false;
    const facing = () => !done && STEPS[step].k === 'logo' && onBack(s().p, s().picks);
    const ensure3d = async () => {
      if (three || loading || failed) return;
      loading = true;
      try {
        const { create3d } = await import('./builder-3d'); if (signal.aborted) return;
        three = await create3d(cv); if (signal.aborted) { three.dispose(); return; }
        three.set(look(s()), facing()); stage.classList.add('has3d');
      } catch { failed = true; stage.classList.add('no3d'); }
      loading = false;
    };
    signal.addEventListener('abort', () => three?.dispose(), { once: true });

    const shown = (): View => view ?? (done ? '3d' : STEPS[step].view);

    function drawRing() {
      const part = done ? 3 : STEPS[step].part;
      ARCS.forEach((_, p) => {
        const inPart = STEPS.map((st, i) => ({ st, i })).filter((x) => x.st.part === p);
        const f = done || p < part ? 1 : p > part ? (seen ? 1 : 0) : inPart.filter((x) => x.i < step).length / inPart.length + 0.5 / inPart.length;
        const arc = document.getElementById(`dysArc${p}`)!; arc.style.strokeDasharray = `${(f * 100).toFixed(1)} 100`; arc.style.opacity = f > 0 ? '1' : '0';
        document.getElementById(`dysLbl${p}`)!.classList.toggle('on', p <= part || seen);
      });
      const pf = done ? 1 : (() => { const inPart = STEPS.filter((x) => x.part === part).length, k = STEPS.slice(0, step).filter((x) => x.part === part).length; return (part + (k + 0.5) / inPart) / 3; })();
      const a = done ? 0.999 : (Math.floor(pf * 3) * 120 + GAP / 2 + ((pf * 3) % 1) * (120 - GAP)) / 360;
      const [x, y] = ring(200, 200, 166, a);
      const dot = document.getElementById('dysDot')!; dot.setAttribute('cx', x.toFixed(1)); dot.setAttribute('cy', y.toFixed(1));
      root!.querySelectorAll<HTMLButtonElement>('#dysRail button').forEach((b) => { const i = +b.dataset.i!; b.classList.toggle('past', done || seen || i < step); b.setAttribute('aria-current', !done && i === step ? 'step' : 'false'); });
      stage.classList.toggle('done', done);
    }

    function drawPiece() {
      const v = shown(), c = s(), hex = hexOf(c.colours[0]);
      stage.dataset.view = v;
      root!.querySelectorAll<HTMLButtonElement>('.dys-views button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
      const coloured = done || seen || step >= 3;
      flatSvgEl.style.setProperty('--pc', coloured ? hex : ''); flatSvgEl.classList.toggle('lt', coloured && isLight(hex));
      flatSvgEl.setAttribute('aria-label', t('Your {piece}, drawn', { piece: t(c.p.n) }));
      flatG.innerHTML = flatSvg(c.p, c.picks, v === 'sketch' ? 'sketch' : 'flat', { back: facing(), brand: step >= 2 || done || seen, t });
      root!.querySelectorAll<HTMLElement>('#dysPhoto figure').forEach((f) => f.classList.toggle('on', f.dataset.cat === c.p.cat));
      if (v === '3d') { void ensure3d(); three?.set(look(c), facing()); three?.resize(); }
    }

    function drawStep() {
      // a pick redraws the step, so focus goes back to the button it was on
      const a = document.activeElement as HTMLElement | null, had = a && body.contains(a) ? a : null;
      const again = had && (['k', 'piece', 'colour', 'qty', 'qin'] as const).find((k) => had.dataset[k]);
      const find = again ? `[data-${again}="${CSS.escape(had!.dataset[again]!)}"]${had!.dataset.v ? `[data-v="${CSS.escape(had!.dataset.v)}"]` : ''}${had!.dataset.d ? `[data-d="${had!.dataset.d}"]` : ''}` : '';
      body.innerHTML = done
        ? `<div class="dys-h"><span class="mono">${esc(t('Full circle'))}</span></div><h2 class="camp" id="dysQ">${esc(t('Your spec sheet is ready.'))}</h2><p class="dys-lead">${esc(t('Check it below, then send it as your sample request.'))}</p>`
        : stepHtml(step, s(), order, seen);
      if (find) body.querySelector<HTMLElement>(find)?.focus({ preventScroll: true });
      back.disabled = step === 0 && !done;
      next.textContent = done ? t('See the spec sheet') : step >= lastStep() ? (seen ? t('Back to the sheet') : t('Close the circle')) : t('Next');
      root!.dataset.step = done ? 'done' : STEPS[step].k;
    }

    const toStage = () => stage.scrollIntoView({ behavior: smooth, block: 'start' });
    const toSheet = () => { sheet.scrollIntoView({ behavior: smooth, block: 'start' }); document.getElementById('dysSheetH')?.focus({ preventScroll: true }); };
    function all() { drawRing(); drawPiece(); drawStep(); }
    function finish() {
      done = seen = true; view = null; cur = list.length - 1;
      sheet.hidden = false; card.innerHTML = sheetHtml(list, order); keep(); all();
    }
    const go = (i: number) => {
      done = false; sheet.hidden = true; view = null;
      step = Math.max(0, Math.min(STEPS.length - 1, i)); keep(); all();
      // on a phone the piece stays at the top of the screen, and each step starts right under it
      if (matchMedia('(max-width: 900px)').matches) {
        const y = body.getBoundingClientRect().top, under = step === 0 ? 0 : stage.getBoundingClientRect().height;
        if (y < under || y > innerHeight * 0.7) body.scrollIntoView({ block: 'start', behavior: smooth });
      }
      focusHeading(document.getElementById('dysQ')!);
    };

    next.addEventListener('click', () => {
      vib();
      if (done) toSheet(); else if (step >= lastStep()) { finish(); toSheet(); } else go(step + 1);
    }, o);
    back.addEventListener('click', () => { go(done ? lastStep() : step - 1); }, o);
    root.querySelector('#dysRail')!.addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLButtonElement>('button[data-i]'); if (b) go(+b.dataset.i!); }, o);
    root.querySelector('.dys-views')!.addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLButtonElement>('button[data-v]'); if (!b) return; view = b.dataset.v as View; drawPiece(); }, o);

    const toggle = <T extends string>(l: T[], v: T) => (l.includes(v) ? l.filter((x) => x !== v) : [...l, v]);
    body.addEventListener('click', (e) => {
      const b = (e.target as Element).closest<HTMLButtonElement>('button');
      if (!b) return;
      const d = b.dataset, c = s();
      if ('sheet' in d) { finish(); toSheet(); return; }
      if (d.piece) { const p = PIECES.find((x) => x.key === d.piece)!; if (p !== c.p) list[cur] = fresh(p); }
      else if (d.colour) {
        if (!c.colours.includes(d.colour)) c.colours = [...c.colours, d.colour].slice(0, SAMPLE_LIMITS.colours);
        else if (c.colours.length > 1) c.colours = c.colours.filter((x) => x !== d.colour);
      }
      else if (d.qty) c.qty[d.qty] = Math.max(10, qtyOf(c, d.qty) + +d.d!);
      else if (d.k === 'pack') order.pack = d.v!;
      else if (d.k === 'ship') order.ship = SHIP_TO.filter((x) => toggle(order.ship, d.v!).includes(x));
      else if (d.k === 'also') order.also = ALSO.filter((x) => toggle(order.also as string[], d.v!).includes(x));
      else if (d.k) answer(c, d.k, d.v!);
      else return;
      vib(); keep(); drawStep(); drawPiece();
    }, o);
    body.addEventListener('change', (e) => {
      const i = e.target as HTMLInputElement, c = i.dataset.qin;
      if (c) { s().qty[c] = Math.min(SAMPLE_LIMITS.qty, Math.max(1, parseInt(i.value.replace(/[^\d]/g, ''), 10) || s().p.min)); keep(); drawStep(); }
    }, o);
    card.addEventListener('click', (e) => {
      const b = (e.target as Element).closest<HTMLElement>('button');
      if (!b) return;
      if (b.id === 'dysAdd') { list.push(fresh(PIECES[(PIECES.indexOf(s().p) + 2) % PIECES.length])); cur = list.length - 1; go(0); toStage(); }
      else if (b.id === 'dysPrint') window.print();
      else if (b.dataset.edit) { cur = +b.dataset.edit; go(1); toStage(); }
      else if (b.dataset.del) { list.splice(+b.dataset.del, 1); finish(); }
    }, o);
    if (done) { sheet.hidden = false; card.innerHTML = sheetHtml(list, order); }
    all();
  },
});
