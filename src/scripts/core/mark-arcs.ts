// The mark's three arcs drawn part way (How it works' demo order, Track's order ring): each arc is shown through
// a mask circle as long as its share, and the red dot rides the middle of the band at the tip of the last one
// started. The middle of each band at every degree is worked out at build time (data/mark.ts, the svg's data-mid).
import { ARC_PAD, MARK_ARCS, MARK_C } from '../../data/mark';

// the same mark everywhere: read once
let radii: number[][] | null = null;
/** The middle of arc i at an angle (degrees clockwise from 3 o'clock). */
function mid(svg: SVGSVGElement, i: number, deg: number) {
  radii ??= JSON.parse(svg.dataset.mid ?? 'null');
  for (let d = 0; d < 12; d++) for (const s of [d, -d]) {
    const r = radii?.[i][((Math.round(deg) + s) % 360 + 360) % 360];
    if (r) return r;
  }
  return 110;
}

/** Draws the arcs of `svg` to `f` (a share of each) and puts `dot` at the tip of the last one started. */
export function paintArcs(svg: SVGSVGElement | null, f: number[], dot?: Element | null) {
  if (!svg) return;
  svg.querySelectorAll<SVGCircleElement>('mask circle').forEach((c, i) => c.setAttribute('stroke-dasharray', `${(MARK_ARCS[i].span + ARC_PAD * 2) * f[i]} 400`));
  let i = 2; while (i > 0 && f[i] <= 0.001) i--;
  const deg = MARK_ARCS[i].start + MARK_ARCS[i].span * f[i], r = mid(svg, i, deg), a = (deg * Math.PI) / 180;
  dot?.setAttribute('transform', `translate(${(MARK_C[0] + r * Math.cos(a)).toFixed(2)} ${(MARK_C[1] + r * Math.sin(a)).toFixed(2)})`);
}
