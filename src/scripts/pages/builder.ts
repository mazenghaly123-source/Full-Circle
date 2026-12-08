// Design your sample (mock, 8 Dec 2026): one step at a time on the three parts of the circle. Each answer fills
// its part's arc; the piece in the middle grows from a sketch to a flat with its measurements, to 3D in its
// fabric, to a launch photo. At the end the circle closes and the spec sheet is ready to send as the request.
// The data is in data/builder.ts; the 3D in builder-3d.ts, loaded the first time 3D is shown.
import type { Feature } from '../core/lifecycle';
import { ARCS, ROUTES, ring, waLink } from '../../data/site';
import {
  BUILDER_ALSO, GARMENTS, LABEL_KINDS, LABEL_PLACES, METAL_HEX, PIECES, SHIP_TO, STEPS,
  flatSvg, warp, warpPoint, type Piece, type View,
} from '../../data/builder';
import type { Look } from './builder-3d';

type Sel = {
  piece: number; fit: number; labelKind: number; labelPlace: string; fabric: number; colours: number[];
  trim: number; detail: number; qty: Record<number, number>; ship: string[]; also: string[];
};

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const fresh = (piece = 0): Sel => ({ piece, fit: 0, labelKind: 0, labelPlace: 'Chest', fabric: 0, colours: [0], trim: 0, detail: 0, qty: {}, ship: [], also: [] });
const off = (n: string) => /^(No |Raw|Open)/.test(n);
const GAP = 7;

/** Which parts of the flat are shown: the detail and the trim picked. */
function ons(p: Piece, s: Sel) {
  const on: Record<string, boolean> = {};
  on[p.details.on] = !off(p.details.opts[s.detail]?.n ?? '');
  if (p.trims.on) on[p.trims.on] = !off(p.trims.opts[s.trim]?.n ?? '');
  return on;
}
const metalOf = (p: Piece, s: Sel) => (p.trims.metal ? p.trims.opts[s.trim]?.n : undefined) ?? 'Silver';
const qtyOf = (p: Piece, s: Sel, c: number) => s.qty[c] ?? (p.perColour ? p.min : Math.ceil(p.min / s.colours.length / 10) * 10);
const total = (p: Piece, s: Sel) => s.colours.reduce((t, c) => t + qtyOf(p, s, c), 0);
const minOk = (p: Piece, s: Sel) => (p.perColour ? s.colours.every((c) => qtyOf(p, s, c) >= p.min) : total(p, s) >= p.min);
const minText = (p: Piece) => `${p.min} ${p.perColour ? 'per colour' : 'pieces'}`;

function look(p: Piece, s: Sel): Look {
  const g = GARMENTS[p.key], fit = p.fits[s.fit] ?? p.fits[0], on = ons(p, s);
  const W = (d: string) => warp(d, fit, g), P = (x: number, y: number) => warpPoint(x, y, fit.sx ?? 1, fit.sy ?? 1, fit.flare ?? 0, !!g.pants);
  const lab = g.label[s.labelPlace] ?? g.label.Chest;
  return {
    outline: W(g.outline),
    lines: g.lines.filter((l) => !l.when || on[l.when] !== false).map((l) => ({ d: W(l.d), k: l.k })),
    dots: g.dots.filter((d) => !d.when || on[d.when] !== false).map((d) => { const [x, y] = P(d.x, d.y); return { x, y, r: d.r, k: d.k }; }),
    label: P(lab[0], lab[1]),
    tex: p.fabrics[s.fabric]?.tex ?? 'jersey',
    colour: p.colours[s.colours[0] ?? 0]?.hex ?? '#3c3c38',
    metal: METAL_HEX[metalOf(p, s)] ?? '#c9c9c4',
  };
}

const opt = (label: string, on: boolean, data: string, tbc?: boolean, extra = '') =>
  `<button class="opt" ${data} aria-pressed="${on}"><span class="tk"></span>${esc(label)}${extra}${tbc ? '<span class="tbc">TBC</span>' : ''}</button>`;
const ans = (html: string) => `<p class="dys-ans"><span class="rd"></span>${html}</p>`;

function stepHtml(i: number, s: Sel): string {
  const st = STEPS[i], p = PIECES[s.piece], head = `<div class="dys-h"><span class="mono">${String(i + 1).padStart(2, '0')} / ${ARCS[st.part].n}</span><span class="mono dim">Step ${i + 1} of ${STEPS.length}</span></div><h2 class="camp">${st.q}</h2>`;
  switch (st.k) {
    case 'product':
      return head + `<div class="dys-pieces">${PIECES.map((q, k) => `<button class="dys-pc" data-piece="${k}" aria-pressed="${k === s.piece}"><svg viewBox="-20 -10 240 245" aria-hidden="true">${flatSvg(q, { fit: 0, on: {} }, 'sketch')}</svg><b>${q.n}</b><span class="mono dim">From ${q.min}${q.perColour ? ' / colour' : ' pcs'}</span></button>`).join('')}</div>`
        + ans(`Something else, like knitwear or shirts? <a class="linkline" href="${waLink('قطعة مش موجودة في Design your sample')}" target="_blank" rel="noopener">Ask on WhatsApp</a>`);
    case 'fit':
      return head + `<div class="opts">${p.fits.map((f, k) => opt(f.n, k === s.fit, `data-fit="${k}"`, k > 0)).join('')}</div>` + ans('The fit goes into the pattern before anything is cut.');
    case 'label':
      return head + `<p class="dys-q mono">Kind</p><div class="opts">${LABEL_KINDS.map((l, k) => opt(l.n, k === s.labelKind, `data-lk="${k}"`, l.tbc)).join('')}</div>`
        + `<p class="dys-q mono">Where</p><div class="opts">${LABEL_PLACES.map((l) => opt(l, l === s.labelPlace, `data-lp="${esc(l)}"`)).join('')}</div>`
        + ans('Labels, tags and packaging come with Branding, if you need them made.');
    case 'fabric':
      return head + `<p class="dys-q mono">Fabric</p><div class="opts">${p.fabrics.map((f, k) => opt(f.n, k === s.fabric, `data-fab="${k}"`, f.tbc, f.imported ? '<span class="imp">Imported</span>' : '')).join('')}</div>`
        + `<p class="dys-q mono">Colour <span class="dim">/ up to 3</span></p><div class="dys-sw">${p.colours.map((c, k) => `<button class="sw" data-col="${k}" aria-pressed="${s.colours.includes(k)}" aria-label="${esc(c.n)}"><i style="background:${c.hex}"></i><span>${esc(c.n)}</span></button>`).join('')}</div>`
        + ans(`Imported fabrics are ones you will not find in the local market. Swatches come before the sample. <a class="linkline" href="${ROUTES.fabrics}">See the fabrics</a>`);
    case 'trims':
      return head + `<p class="dys-q mono">${p.trims.q}</p><div class="opts">${p.trims.opts.map((t, k) => opt(t.n, k === s.trim, `data-trim="${k}"`, t.tbc)).join('')}</div>` + ans('Trim cards come with the swatches. Imported trims too.');
    case 'details':
      return head + `<p class="dys-q mono">${p.details.q}</p><div class="opts">${p.details.opts.map((t, k) => opt(t.n, k === s.detail, `data-det="${k}"`, t.tbc)).join('')}</div>` + ans('Every detail is checked on the sample before bulk.');
    case 'qty':
      return head + `<div class="dys-qty">${s.colours.map((c) => `<div class="qrow"><i style="background:${p.colours[c].hex}"></i><span>${esc(p.colours[c].n)}</span><div class="step"><button data-q="${c}" data-d="-10" aria-label="Ten fewer">−</button><input inputmode="numeric" data-qi="${c}" value="${qtyOf(p, s, c)}" aria-label="Pieces in ${esc(p.colours[c].n)}"><button data-q="${c}" data-d="10" aria-label="Ten more">+</button></div></div>`).join('')}
        <div class="qtot"><span class="mono dim">Total</span><b>${total(p, s)} pcs</b></div></div>`
        + `<p class="dys-min${minOk(p, s) ? '' : ' low'}">${minOk(p, s) ? `Above the minimum: ${minText(p)}.` : `The minimum for ${p.n.toLowerCase()} is ${minText(p)}. Fewer? <a class="linkline" href="${ROUTES.book}">Book a call</a>`}</p>`
        + ans(`Sample: ${p.samp.toLowerCase()}. Bulk is made against the sample you approve.`);
    case 'ship':
      return head + `<div class="opts">${SHIP_TO.map((m) => opt(m, s.ship.includes(m), `data-ship="${m}"`)).join('')}</div>` + ans('Made in Cairo. We ship to Egypt, the Gulf and the Middle East, Turkey and China.');
    case 'also':
      return head + `<div class="opts">${BUILDER_ALSO.map((a) => opt(a, s.also.includes(a), `data-also="${esc(a)}"`)).join('')}</div>` + ans('By request. Pick any, or none.');
  }
}

function sheetHtml(list: Sel[]): string {
  const date = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const rows = list.map((s, n) => {
    const p = PIECES[s.piece], fab = p.fabrics[s.fabric];
    const dl: [string, string][] = [
      ['Fit', p.fits[s.fit].n], ['Label', `${LABEL_KINDS[s.labelKind].n}, ${s.labelPlace.toLowerCase()}`],
      ['Fabric', `${fab.n}${fab.imported ? ' (imported)' : ''}`], ['Colour', s.colours.map((c) => `${p.colours[c].n} × ${qtyOf(p, s, c)}`).join(', ')],
      [p.trims.q, p.trims.opts[s.trim].n], [p.details.q, p.details.opts[s.detail].n],
      ['Pieces', `${total(p, s)} ${minOk(p, s) ? '(above the minimum)' : `(minimum ${minText(p)})`}`], ['Sample', p.samp],
    ];
    return `<article class="sh-pc"><div class="sh-fig"><span class="mono">${String(n + 1).padStart(2, '0')}</span><svg viewBox="-20 -10 240 245" aria-hidden="true" style="--pc:${p.colours[s.colours[0]].hex}"><defs><pattern id="shRib${n}" width="2.4" height="4" patternUnits="userSpaceOnUse"><rect width="2.4" height="4" fill="#24241f"/><line x1="1.2" y1="0" x2="1.2" y2="4" stroke="rgba(232,226,216,.25)" stroke-width=".6"/></pattern></defs>${flatSvg(p, { fit: s.fit, on: ons(p, s), metal: metalOf(p, s), label: s.labelPlace }, 'flat').replaceAll('class="fl rib"', `class="fl rib" style="fill:url(#shRib${n})"`)}</svg></div>
      <div><h3 class="camp">${p.n}</h3><dl>${dl.map(([k, v]) => `<div><dt class="mono">${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></div></article>`;
  }).join('');
  const last = list[list.length - 1], ship = last.ship.length ? last.ship.join(', ') : 'To pick on the call', also = last.also;
  const href = `${ROUTES.start}?product=${encodeURIComponent(PIECES[list[0].piece].product)}${also.length ? `&also=${encodeURIComponent(also.join(','))}` : ''}`;
  return `<div class="sh-top"><span class="mono">Spec sheet</span><span class="mono dim">FC-draft / ${date}</span></div>
    <h2 class="camp wide">Full circle.</h2><p class="sh-lead">${list.length > 1 ? `${list.length} pieces, ready` : 'Your piece, ready'} to send as your sample request.</p>
    ${rows}
    <dl class="sh-foot"><div><dt class="mono">Ships to</dt><dd>${esc(ship)}</dd></div><div><dt class="mono">Also</dt><dd>${esc(also.join(', ') || 'Nothing else')}</dd></div><div><dt class="mono">Price</dt><dd>On the call. Sending this is free.</dd></div></dl>
    <div class="sh-act"><a class="btn btn-red" href="${href}">${list.length > 1 ? 'Request these samples' : 'Request this sample'}</a><button class="btn btn-line" id="dysAdd">Add another piece</button><button class="btn btn-line" id="dysEdit">Change this piece</button></div>
    <p class="mono dim sh-note">Mock: the spec sheet would go with the request, and open again in Track.</p>`;
}

export const builderFeature: Feature = {
  mount(signal) {
    const root = document.getElementById('dys');
    if (!root) return;
    const stage = document.getElementById('dysStage')!, body = document.getElementById('dysBody')!, flatG = document.getElementById('dysFlatG')!;
    const flatSvgEl = document.getElementById('dysFlat')!, cv = document.getElementById('dys3d') as HTMLCanvasElement;
    const next = document.getElementById('dysNext') as HTMLButtonElement, back = document.getElementById('dysBack') as HTMLButtonElement;
    const sheet = document.getElementById('dysSheet')!, card = document.getElementById('dysSheetCard')!;
    const o = { signal };
    const want = PIECES.findIndex((p) => p.key === new URLSearchParams(location.search).get('piece'));
    let s = fresh(Math.max(0, want)), step = 0, view: View | null = null, done = false;
    const saved: Sel[] = [];
    let three: Awaited<ReturnType<typeof import('./builder-3d').create3d>> | null = null, loading = false, failed = false;

    const ensure3d = async () => {
      if (three || loading || failed) return;
      loading = true;
      try { const { create3d } = await import('./builder-3d'); if (signal.aborted) return; three = await create3d(cv); three.set(look(PIECES[s.piece], s)); }
      catch { failed = true; stage.classList.add('no3d'); }
      loading = false;
    };
    signal.addEventListener('abort', () => three?.dispose(), { once: true });

    const shown = (): View => view ?? (done ? '3d' : STEPS[step].view);

    function drawRing() {
      const part = done ? 3 : STEPS[step].part;
      ARCS.forEach((_, p) => {
        const inPart = STEPS.map((st, i) => ({ st, i })).filter((x) => x.st.part === p);
        const f = done || p < part ? 1 : p > part ? 0 : inPart.filter((x) => x.i < step).length / inPart.length + 0.5 / inPart.length;
        const arc = document.getElementById(`dysArc${p}`)!; arc.style.strokeDasharray = `${(f * 100).toFixed(1)} 100`; arc.style.opacity = f > 0 ? '1' : '0';
        document.getElementById(`dysLbl${p}`)!.classList.toggle('on', p <= part);
      });
      const pf = done ? 1 : (() => { const inPart = STEPS.filter((x) => x.part === part).length, k = STEPS.slice(0, step).filter((x) => x.part === part).length; return (part + (k + 0.5) / inPart) / 3; })();
      const a = done ? 0.999 : (Math.floor(pf * 3) * 120 + GAP / 2 + ((pf * 3) % 1) * (120 - GAP)) / 360;
      const [x, y] = ring(200, 200, 166, a);
      const dot = document.getElementById('dysDot')!; dot.setAttribute('cx', x.toFixed(1)); dot.setAttribute('cy', y.toFixed(1));
      root!.querySelectorAll<HTMLButtonElement>('#dysRail button').forEach((b) => { const i = +b.dataset.i!; b.classList.toggle('past', done || i < step); b.setAttribute('aria-current', String(!done && i === step)); });
      stage.classList.toggle('done', done);
    }

    function drawPiece() {
      const p = PIECES[s.piece], v = shown();
      stage.dataset.view = v;
      root!.querySelectorAll<HTMLButtonElement>('.dys-views button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
      const coloured = done || step >= 3;
      flatSvgEl.style.setProperty('--pc', coloured ? p.colours[s.colours[0]].hex : '');
      flatG.innerHTML = flatSvg(p, { fit: s.fit, on: ons(p, s), metal: metalOf(p, s), label: step >= 2 || done ? s.labelPlace : undefined }, v === 'sketch' ? 'sketch' : 'flat');
      root!.querySelectorAll<HTMLElement>('#dysPhoto figure').forEach((f) => f.classList.toggle('on', f.dataset.p === p.key));
      if (v === '3d') { void ensure3d(); three?.set(look(p, s)); three?.resize(); }
    }

    function drawStep() {
      body.innerHTML = done ? `<div class="dys-h"><span class="mono">Full circle</span></div><h2 class="camp">Your spec sheet is ready.</h2><p class="dys-lead">Check it below, then send it as your sample request.</p>` : stepHtml(step, s);
      back.disabled = step === 0 && !done;
      next.textContent = done ? 'See the spec sheet' : step === STEPS.length - 1 ? 'Close the circle' : 'Next';
      root!.dataset.step = String(step);
    }

    function all() { drawRing(); drawPiece(); drawStep(); }
    function finish() {
      done = true; view = null;
      sheet.hidden = false; card.innerHTML = sheetHtml([...saved, s]);
      all();
    }
    const go = (i: number) => {
      done = false; sheet.hidden = true; view = null;
      step = Math.max(0, Math.min(STEPS.length - 1, i)); all();
      if (matchMedia('(max-width: 900px)').matches) { const t = body.getBoundingClientRect().top; if (t < stage.getBoundingClientRect().bottom || t > innerHeight * 0.7) body.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
    };

    next.addEventListener('click', () => {
      if (done) { sheet.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
      if (step === STEPS.length - 1) { finish(); sheet.scrollIntoView({ behavior: 'smooth', block: 'start' }); } else go(step + 1);
    }, o);
    back.addEventListener('click', () => (done ? go(STEPS.length - 1) : go(step - 1)), o);
    root.querySelector('#dysRail')!.addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLButtonElement>('button[data-i]'); if (b) go(+b.dataset.i!); }, o);
    root.querySelector('.dys-views')!.addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLButtonElement>('button[data-v]'); if (!b) return; view = b.dataset.v as View; drawPiece(); }, o);

    body.addEventListener('click', (e) => {
      const b = (e.target as Element).closest<HTMLButtonElement>('button');
      if (!b) return;
      const d = b.dataset, p = PIECES[s.piece];
      if (d.piece) { const k = +d.piece; if (k !== s.piece) s = { ...fresh(k), labelKind: s.labelKind, labelPlace: s.labelPlace }; }
      else if (d.fit) s.fit = +d.fit;
      else if (d.lk) s.labelKind = +d.lk;
      else if (d.lp) s.labelPlace = d.lp;
      else if (d.fab) s.fabric = +d.fab;
      else if (d.col) {
        const k = +d.col, has = s.colours.includes(k);
        if (has && s.colours.length > 1) s.colours = s.colours.filter((c) => c !== k);
        else if (!has) s.colours = [...s.colours, k].slice(-3);
      }
      else if (d.trim) s.trim = +d.trim;
      else if (d.det) s.detail = +d.det;
      else if (d.q) s.qty[+d.q] = Math.max(0, qtyOf(p, s, +d.q) + +d.d!);
      else if (d.ship) s.ship = s.ship.includes(d.ship) ? s.ship.filter((x) => x !== d.ship) : [...s.ship, d.ship];
      else if (d.also) s.also = s.also.includes(d.also) ? s.also.filter((x) => x !== d.also) : [...s.also, d.also];
      else return;
      drawStep(); drawPiece();
    }, o);
    body.addEventListener('change', (e) => {
      const i = e.target as HTMLInputElement;
      if (i.dataset.qi) { s.qty[+i.dataset.qi] = Math.max(0, parseInt(i.value, 10) || 0); drawStep(); }
    }, o);
    card.addEventListener('click', (e) => {
      const b = (e.target as Element).closest('button');
      if (b?.id === 'dysAdd') { saved.push(s); s = { ...fresh((s.piece + 1) % PIECES.length), ship: s.ship, also: s.also }; go(0); stage.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      if (b?.id === 'dysEdit') { go(0); stage.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    }, o);
    document.getElementById('dysGlb')!.addEventListener('change', async (e) => {
      const f = (e.target as HTMLInputElement).files?.[0];
      if (!f) return;
      view = '3d'; drawPiece(); await ensure3d();
      const ok = await three?.glb(f);
      document.getElementById('dys3dNote')!.firstChild!.textContent = ok ? `Your model: ${f.name}. ` : 'That file did not open. ';
    }, o);
    all();
  },
};
