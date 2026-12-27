// How it works: the garment in the middle of the demo ring. It is the product picked, as it is at each step: a pencil
// sketch while it is being designed, its cutting pattern, then the real piece in the fabric picked, photographed all
// round (turntable.ts). It turns toward the pointer; on phones a sideways drag turns it, and it stays where the finger
// leaves it.
import { provide } from '../core/lifecycle';
import { opened } from '../shell/wipe';
import { demoCloth, patternOf, stillOf } from '../../data/builder';
import type { Piece } from './piece';

/** The step's look: 1-2 a sketch, 4 the pattern, and from 5, the sample, with its logo and label on. */
export type Figure = { key: string; fab: string; s: number; locked: boolean };
/** Sets the figure in a page (the live one or the one coming in). */
export function setGarment(doc: Document, { key, fab, s, locked }: Figure) {
  const el = doc.getElementById('yoPiece');
  if (!el) return;
  Object.assign(el.dataset, { g: key, fab, s: String(s) }); el.classList.toggle('locked', locked);
  for (const [sel, src] of [['.yo-still', stillOf(key, s <= 2 ? 'sketch' : 'large')], ['.yo-pattern', patternOf(key)]]) { const img = el.querySelector(sel)!; if (img.getAttribute('src') !== src) img.setAttribute('src', src); }
}

const REST = 15, REACH = 42;

export const garmentFeature = provide('garment', {
  mount(signal) {
    const inst = document.querySelector<HTMLElement>('.yo-inst'), el = document.getElementById('yoPiece'), cv = el?.querySelector('canvas');
    if (!inst || !el || !cv) return;
    let table: Piece | null = null, worn = '', run = 0;
    const dress = async () => {
      if (!table) return;
      const { g, fab, s } = el.dataset as { g: string; fab: string; s: string };
      const mine = ++run, cloth = demoCloth(g, fab, +s >= 5, +s <= 2);
      // the hoodie's sketch is its still
      if (worn !== g || (cloth.sewn && cloth.sketch)) el.classList.remove('on');
      if (cloth.sewn && cloth.sketch) { worn = ''; return; }
      try { if (await table.show(cloth) && mine === run) { worn = g; el.classList.add('on'); } } catch { /* the still stays */ }
    };
    // the photos are asked for as the ring comes near, once the page has opened
    const open = opened(signal);
    const near = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting) return;
      near.disconnect(); await open;
      try {
        const { piece } = await import('./piece'); if (signal.aborted) return;
        table = piece(cv, { mouse: false, near: 1.2 }); table.turn(REST, true); size.observe(cv); void dress();
      } catch { /* no WebGL here */ }
    }, { rootMargin: '500px' });
    const size = new ResizeObserver(() => table?.resize()), look = new MutationObserver(() => void dress());
    near.observe(inst); look.observe(el, { attributes: true, attributeFilter: ['data-g', 'data-fab', 'data-s'] });
    signal.addEventListener('abort', () => { near.disconnect(); size.disconnect(); look.disconnect(); table?.dispose(); }, { once: true });

    inst.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return; // the canvas follows the finger itself
      const r = inst.getBoundingClientRect();
      table?.turn(REST - Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1)) * REACH);
    }, { signal });
    inst.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') table?.turn(REST); }, { signal });
  },
});
