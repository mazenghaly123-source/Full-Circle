// Design your sample: one step at a time on the three parts of the circle. Each answer fills its part's arc and
// changes the piece in the middle: a real garment, photographed from every side (turntable.ts), dyed, trimmed and
// branded as it is picked. At the end the circle closes and the spec sheet is ready: it goes with the sample request
// (core/design.ts keeps it in this browser until then), to WhatsApp, or on paper. The options are in
// _shared/sample.ts, and what each does to the piece in data/builder.ts.
import { provide } from '../core/lifecycle';
import { opened } from '../shell/wipe';
import { focusHeading, rm, vib } from '../core/util';
import { t, to } from '../core/i18n';
import { keepDesign, keptDesign } from '../core/design';
import { ARCS, ROUTES, WA_HELLO, pad, ring, whatsappLink } from '../../data/site';
import { PIECES, STEPS, STYLE_CLOSING, clothOf, firstOf, hexOf, labelAt, photoOf, piecesHtml, placeAt, samplePiece, shownIn, stepHead, stillOf, type Picks } from '../../data/builder';
import {
  IMPORTED, OWN_COLOUR, PACKING, SAMPLE_LIMITS, SHIP_TO, isAsked, questionsOf, sampleLineOf, sampleMinOk, sampleRows, sampleTotal,
  type Question, type SamplePiece, type SampleSpec,
} from '../../../supabase/functions/_shared/sample';
import { REQUEST_ALSO, type AlsoOption } from '../../../supabase/functions/_shared/forms';
import type { Piece } from './piece';

/** A piece on the page: its answers, its colours in the order picked, and the quantities typed (the rest follow the minimum). */
type Sel = { p: SamplePiece; picks: Picks; colours: string[]; qty: Record<string, number> };

/** What the last step offers: the launch content and the branding. The other extras come before a design, not after it. */
const ALSO = REQUEST_ALSO.options.filter((o) => o !== 'Tech pack' && o !== 'Patterns');
const GAP = 7;
/** The hoodies in the sheet's photos are drawn as close as the other pieces are photographed. */
const NEAR = 1.25;

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const fresh = (p: SamplePiece): Sel => ({ p, picks: firstOf(p), colours: [shownIn(p)], qty: {} });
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
/** A design's cloth; the logo and the label go on from their own step. */
const wear = (s: Sel, brand = true) => clothOf(s.p, s.picks, s.colours[0], brand);

const opt = (k: string, v: string, on: boolean, extra = '') => {
  const photo = photoOf(k, v);
  return `<button type="button" class="opt" data-k="${k}" data-v="${esc(v)}" aria-pressed="${on}">${photo ? `<img src="${photo}" width="120" height="120" alt="" loading="lazy" decoding="async">` : ''}<span class="tk"></span><span>${esc(t(v))}${extra}</span></button>`;
};
const group = (q: Question, now: string | string[] | undefined) => {
  const id = `dq-${q.k}`, on = (v: string) => (Array.isArray(now) ? now.includes(v) : now === v), pics = q.opts.some((v) => photoOf(q.k, v));
  return `<p class="dys-q mono" id="${id}">${esc(t(q.q))}</p><div class="opts${pics ? ' pics' : ''}" role="group" aria-labelledby="${id}">${q.opts.map((v) => opt(q.k, v, on(v), IMPORTED.includes(v) ? ` <span class="imp">${esc(t('Imported'))}</span>` : '')).join('')}</div>`;
};
/** A colour's chip: a denim's wash as its photo, a colour as itself. */
const chip = (p: SamplePiece, c: string) => {
  const photo = p.colours.q === 'Wash' ? photoOf('wash', c) : '';
  return `<i style="${photo ? `background-image:url(${photo})` : `background:${c === OWN_COLOUR ? 'conic-gradient(#c5322b,#c96832,#5d5f45,#243e8f,#5a1f2a,#c5322b)' : hexOf(c)}`}"></i>`;
};
const ans = (html: string) => `<p class="dys-ans"><span class="rd"></span><span>${html}</span></p>`;
const link = (href: string, words: string, blank = false) => `<a class="linkline" href="${href}"${blank ? ' target="_blank" rel="noopener"' : ''}>${esc(t(words))}</a>`;

/** The answer under each step: what happens with it at the factory. */
const NOTES: Record<string, () => string> = {
  fit: () => esc(t('The fit goes into the pattern before anything is cut.')),
  logo: () => esc(t('No logo yet? Pick Branding at the end, and we design it with you.')),
  fabric: () => `${esc(t('You see and touch the swatches before the sample.'))} ${link(to(ROUTES.fabrics), 'See the fabrics')}`,
  trims: () => esc(t('Trim cards come with the swatches. Imported trims too.')),
  details: () => esc(t('The small details go on the spec sheet, and every one is checked on the sample before bulk.')),
  ship: () => esc(t('Made in Cairo, shipped to you wherever you sell.')),
  also: () => esc(t('By request. Pick any, or none.')),
};

type Order = { pack: string; ship: string[]; also: AlsoOption[] };

function stepHtml(i: number, s: Sel, o: Order, seen: boolean): string {
  const st = STEPS[i], p = s.p;
  const head = stepHead(i, t, seen);
  const asked = (st.ask ? p.ask[st.ask] : []).filter((q) => isAsked(q, s.picks)), note = NOTES[st.k] ? ans(NOTES[st.k]()) : '';
  const groups = asked.map((q) => group(q, s.picks[q.k]));
  switch (st.k) {
    case 'product':
      return head + piecesHtml(t, p);
    case 'fabric': {
      const full = s.colours.length >= SAMPLE_LIMITS.colours;
      return head + groups[0]
        + `<p class="dys-q mono" id="dq-colour">${esc(t(p.colours.q))} <span class="dim">/ ${esc(t('up to {n}', { n: SAMPLE_LIMITS.colours }))}</span></p><div class="dys-sw" role="group" aria-labelledby="dq-colour">${p.colours.opts.map((c) => { const on = s.colours.includes(c); return `<button type="button" class="sw" data-colour="${esc(c)}" aria-pressed="${on}"${full && !on ? ' disabled' : ''}>${chip(p, c)}<span>${esc(t(c))}</span></button>`; }).join('')}</div>`
        + groups.slice(1).join('') + note;
    }
    case 'qty': {
      const spec = specOf(s), ok = sampleMinOk(p, spec);
      return head + `<div class="dys-qty">${s.colours.map((c) => `<div class="qrow">${chip(p, c)}<span>${esc(t(c))}</span><div class="step" dir="ltr"><button type="button" data-qty="${esc(c)}" data-d="-10" aria-label="${esc(t('Ten fewer'))}">−</button><input inputmode="numeric" data-qin="${esc(c)}" value="${qtyOf(s, c)}" aria-label="${esc(t('Pieces in {c}', { c: t(c) }))}"><button type="button" data-qty="${esc(c)}" data-d="10" aria-label="${esc(t('Ten more'))}">+</button></div></div>`).join('')}
        <div class="qtot"><span class="mono dim">${esc(t('Total'))}</span><b>${esc(t('{n} pcs', { n: sampleTotal(spec) }))}</b></div></div>`
        + `<p class="dys-min${ok ? '' : ' low'}" role="status">${ok ? esc(t('Meets the minimum: {min}.', { min: minText(p) })) : `${esc(t('The minimum here is {min}.', { min: minText(p) }))} ${link(to(ROUTES.book), 'Fewer? Book a call')}`}</p>`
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

/** A piece's photo on the sheet, front or back: the piece as it is, until its own is taken (photograph). */
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
const sheetPhoto = (s: Sel, n: number, back: boolean) => `<img src="${back ? BLANK : stillOf(s.p.key, 'large')}" data-still="${n}" data-back="${back ? 1 : ''}" width="400" height="480" alt="${esc(t(back ? 'Your {piece}, from behind' : 'Your {piece}, from the front', { piece: t(s.p.n) }))}">`;

function sheetHtml(list: Sel[], o: Order): string {
  const date = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }), many = list.length > 1;
  const rows = list.map((s, n) => {
    const spec = specOf(s), ok = sampleMinOk(s.p, spec);
    const dl: [string, string][] = [...sampleRows(spec, t), [t('Total'), `${t('{n} pcs', { n: sampleTotal(spec) })} (${ok ? t('meets the minimum') : t('the minimum is {min}', { min: minText(s.p) })})`], [t('Sample'), t(s.p.samp)]];
    return `<article class="sh-pc"><div class="sh-fig"><span class="mono">${pad(n + 1)}</span>${sheetPhoto(s, n, false)}${sheetPhoto(s, n, true)}</div>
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
    const stage = document.getElementById('dysStage')!, body = document.getElementById('dysBody')!;
    const cv = document.getElementById('dys3d') as HTMLCanvasElement, still = document.getElementById('dysStill') as HTMLImageElement;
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
    let step = resumed ? Math.min(kept!.step, STEPS.length - 1) : 0, done = resumed && kept!.done;
    /** Every step has been answered once: a change goes straight back to the sheet. */
    let seen = done;
    const s = () => list[cur];
    /** A second piece shares the order's packing, delivery and launch, so its steps end at the quantity. */
    const lastStep = () => (seen ? STEPS.findIndex((x) => x.k === 'qty') : STEPS.length - 1);
    const keep = () => keepDesign({ order: { pieces: list.map(specOf), pack: order.pack, ship: order.ship }, also: order.also, step, done });

    // ---- the piece ----
    let table: Piece | null = null, opening = false, worn = '';
    const ready = opened(signal);
    /** The side the step is about: where the logo is while it is picked, the front for the rest. */
    const facing = () => (!done && STEPS[step].k === 'logo' ? placeAt(s().picks.place) : placeAt());
    const sides = () => root.querySelectorAll<HTMLButtonElement>('.dys-views button').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.v === 'back') === !!table?.behind())));
    /** Puts the design on the piece; another piece shows as its still photo until its own are here. */
    const dress = async () => {
      if (!table) return;
      const p = s().p.key;
      if (worn !== p) stage.classList.remove('has3d');
      try { if (await table.show(wear(s(), step >= 2 || done || seen))) { worn = p; stage.classList.add('has3d'); } } catch { /* the still stays */ }
    };
    const open = async () => {
      if (opening || !cv.clientWidth) return;
      opening = true; await ready;
      try {
        const { piece } = await import('./piece'); if (signal.aborted) return;
        table = piece(cv, { turned: sides }); table.resize(); table.turn(facing(), true); void dress();
      } catch { /* no WebGL here: the still photo stays */ }
    };
    const size = new ResizeObserver(() => { table?.resize(); void open(); }); size.observe(cv);
    signal.addEventListener('abort', () => { size.disconnect(); table?.dispose(); }, { once: true });

    /** Takes the sheet's photos, front and back, one after another. */
    let taking = 0;
    async function photograph() {
      const run = ++taking, imgs = [...card.querySelectorAll<HTMLImageElement>('img[data-still]')], c = document.createElement('canvas');
      c.width = 600; c.height = 720;
      let own: Piece | null = null;
      await ready;
      try {
        const { piece } = await import('./piece'); own = piece(c, { near: NEAR });
        for (const img of imgs) { if (run !== taking || signal.aborted) break; const src = await own.still(wear(list[+img.dataset.still!]), img.dataset.back ? 195 : 15); if (run === taking) img.src = src; }
      } catch { /* the piece's own still stays */ }
      own?.dispose();
    }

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
      const p = s().p, src = stillOf(p.key, 'large');
      if (still.getAttribute('src') !== src) still.src = src;
      still.alt = t('Your {piece}, from the front', { piece: t(p.n) });
      void open(); void dress();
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
      done = seen = true; cur = list.length - 1;
      sheet.hidden = false; card.innerHTML = sheetHtml(list, order); keep(); all(); table?.turn(facing()); void photograph();
    }
    const go = (i: number) => {
      done = false; sheet.hidden = true;
      step = Math.max(0, Math.min(STEPS.length - 1, i)); keep(); all(); table?.turn(facing());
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
    root.querySelector('.dys-views')!.addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLButtonElement>('button[data-v]'); if (b) table?.turn(placeAt(b.dataset.v === 'back' ? 'Back' : '')); }, o);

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
      else if (d.k) {
        answer(c, d.k, d.v!);
        // it turns to show what was just put on it
        if (d.k === 'logo' || d.k === 'place') table?.turn(facing()); else if (d.k === 'label') table?.turn(labelAt(c.p));
      }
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
    if (done) { sheet.hidden = false; card.innerHTML = sheetHtml(list, order); void photograph(); }
    all();
  },
});
