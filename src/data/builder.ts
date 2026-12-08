// Design your sample (mock, 8 Dec 2026): the piece a brand builds on the page, from the fabric up, on the
// three parts of the circle. Each piece is drawn as a technical flat (front view) in a 200 × 220 box: an
// outline, its seams and stitches, its rib bands and its metal. The same outline is inflated into the 3D
// stand-in until real models arrive. Options marked `tbc` are placeholders for Mazen to confirm.
import type { AlsoOption, OptionOf } from '../../supabase/functions/_shared/forms';

type P = [number, number, number?];

/** A closed outline from its right half (top centre, clockwise, to bottom centre), mirrored, each corner rounded by its r. */
function outline(right: P[]): string {
  const left = right.slice(1, -1).reverse().map(([x, y, r]) => [200 - x, y, r] as P);
  return roundPath([...right, ...left]);
}

function roundPath(pts: P[]): string {
  const n = pts.length, f = (v: number) => +v.toFixed(1);
  let d = '';
  for (let i = 0; i < n; i++) {
    const [x, y, r = 0] = pts[i];
    const a = pts[(i - 1 + n) % n], c = pts[(i + 1) % n];
    const la = Math.hypot(a[0] - x, a[1] - y), lc = Math.hypot(c[0] - x, c[1] - y);
    const k = Math.min(r, la / 2, lc / 2);
    if (k < 0.5) { d += `${i ? 'L' : 'M'}${f(x)} ${f(y)}`; continue; }
    const p1 = [x + ((a[0] - x) / la) * k, y + ((a[1] - y) / la) * k], p2 = [x + ((c[0] - x) / lc) * k, y + ((c[1] - y) / lc) * k];
    d += `${i ? 'L' : 'M'}${f(p1[0])} ${f(p1[1])}Q${f(x)} ${f(y)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d + 'Z';
}

/** A path and its mirror image across the centre line. */
const both = (d: string) => d + mirror(d);
const mirror = (d: string) => d.replace(/(-?\d+\.?\d*)[ ,]+(-?\d+\.?\d*)/g, (_, x, y) => `${+(200 - +x).toFixed(1)} ${y}`);

export type Line = { d: string; k: 'seam' | 'stitch' | 'fill' | 'rib' | 'cord'; when?: string };
export type Dot = { x: number; y: number; r: number; k: 'metal' | 'cord' | 'eyelet'; when?: string };
export type Measure = { d: string; t: string; x: number; y: number; v?: boolean };

export type Garment = {
  outline: string;
  lines: Line[];
  dots: Dot[];
  measures: Measure[];
  /** Where a label sits, by placement. */
  label: Record<string, [number, number]>;
  pants?: boolean;
};

const DOT = (x: number, y: number, r: number, k: Dot['k'], when?: string): Dot[] => [{ x, y, r, k, when }, { x: 200 - x, y, r, k, when }];

export const GARMENTS: Record<string, Garment> = {
  tee: {
    outline: outline([[100, 23], [112, 24], [121, 26, 3], [157, 37, 4], [184, 75, 4], [162, 89, 3], [151, 83, 6], [152, 206, 3], [100, 206]]),
    lines: [
      { d: 'M79 26Q100 56 121 26', k: 'seam' },
      { d: 'M85 28Q100 64 115 28', k: 'stitch' },
      { d: both('M157 37Q146 60 151 83'), k: 'seam' },
      { d: both('M181.2 70.8L159.2 84.8'), k: 'stitch' },
      { d: 'M48 199L152 199', k: 'stitch' },
      { d: 'M122 84L142 84L142 106L122 106Z', k: 'seam', when: 'pocket' },
      { d: 'M122 87L142 87', k: 'stitch', when: 'pocket' },
    ],
    dots: [],
    measures: [
      { d: 'M49 96L151 96', t: 'Chest', x: 100, y: 92 },
      { d: 'M196 23L196 206', t: 'Length', x: 200, y: 118, v: true },
      { d: 'M162 31L189 69', t: 'Sleeve', x: 184, y: 44 },
    ],
    label: { 'Back neck': [100, 30], Chest: [132, 92], Hem: [140, 194], Sleeve: [168, 72] },
  },
  hoodie: {
    outline: outline([[100, 4], [117, 7, 6], [128, 18, 6], [131, 34, 4], [158, 44, 5], [178, 96, 6], [186, 176, 2], [188, 196, 2], [166, 198, 2], [165, 178, 2], [152, 98, 7], [153, 186], [153, 206, 2], [100, 206]]),
    lines: [
      { d: 'M86 40C86 20 114 20 114 40Q100 58 86 40Z', k: 'fill' },
      { d: 'M100 4L100 22', k: 'seam' },
      { d: both('M158 44Q147 72 152 98'), k: 'seam' },
      { d: 'M47 186L153 186L153 206L47 206Z', k: 'rib' },
      { d: both('M165 178L186 176L188 196L166 198Z'), k: 'rib' },
      { d: 'M64 138L136 138Q140 160 146 182L54 182Q60 160 64 138Z', k: 'seam', when: 'pocket' },
      { d: 'M67 142L133 142', k: 'stitch', when: 'pocket' },
      { d: both('M107 52L109 98'), k: 'cord', when: 'cord' },
    ],
    dots: [...DOT(107, 51, 1.6, 'eyelet'), ...DOT(109, 100, 2, 'cord', 'cord')],
    measures: [
      { d: 'M49 110L151 110', t: 'Chest', x: 100, y: 106 },
      { d: 'M198 30L198 206', t: 'Length', x: 202, y: 118, v: true },
      { d: 'M163 40L194 172', t: 'Sleeve', x: 192, y: 90 },
    ],
    label: { 'Back neck': [100, 30], Chest: [130, 110], Hem: [138, 196], Sleeve: [170, 120] },
  },
  sweatpants: {
    outline: outline([[100, 14], [146, 14, 2], [148, 32, 2], [153, 70, 12], [150, 120], [139, 186], [140, 206, 2], [108, 206, 2], [108, 186], [101, 86, 3], [100, 86]]),
    lines: [
      { d: 'M52 14L148 14L148 32L52 32Z', k: 'rib' },
      { d: 'M100 32L100 86', k: 'seam' },
      { d: both('M148 40Q134 52 141 74'), k: 'seam' },
      { d: both('M108 186L139 186L140 206L108 206Z'), k: 'rib', when: 'cuff' },
      { d: both('M104 22L107 52'), k: 'cord', when: 'cord' },
    ],
    dots: [...DOT(107, 54, 2, 'cord', 'cord')],
    measures: [
      { d: 'M52 6L148 6', t: 'Waist', x: 100, y: 2 },
      { d: 'M110 90L117 200', t: 'Inseam', x: 126, y: 150 },
      { d: 'M162 14L162 206', t: 'Length', x: 166, y: 110, v: true },
    ],
    label: { 'Back neck': [134, 23], Chest: [134, 23], Hem: [124, 196], Sleeve: [150, 92] },
    pants: true,
  },
  jeans: {
    outline: outline([[100, 12], [149, 12, 1], [150, 26], [155, 66, 14], [151, 208, 1], [104, 208, 1], [101, 92, 3], [100, 92]]),
    lines: [
      { d: 'M51 26L149 26', k: 'seam' },
      { d: 'M92 26L92 70Q92 84 100 88', k: 'stitch' },
      { d: both('M126 26Q130 47 153 51'), k: 'seam' },
      { d: both('M131 30L145 30L145 42L132 43'), k: 'stitch' },
      { d: both('M118 10L118 30M140 10L140 30'), k: 'seam' },
      { d: 'M100 10L100 30', k: 'seam' },
      { d: both('M105 201L150.4 201'), k: 'stitch', when: 'hem' },
    ],
    dots: [{ x: 100, y: 19, r: 2.6, k: 'metal' }, ...DOT(126.5, 28, 1.4, 'metal'), ...DOT(152, 50, 1.4, 'metal')],
    measures: [
      { d: 'M51 4L149 4', t: 'Waist', x: 100, y: 0 },
      { d: 'M109 98L113 202', t: 'Inseam', x: 124, y: 150 },
      { d: 'M104 216L151 216', t: 'Leg', x: 128, y: 226 },
    ],
    label: { 'Back neck': [130, 19], Chest: [130, 19], Hem: [128, 196], Sleeve: [150, 90] },
    pants: true,
  },
  jacket: {
    outline: outline([[100, 14], [118, 16, 4], [129, 26, 3], [160, 40, 5], [181, 96, 6], [188, 180, 2], [189, 198, 2], [168, 200, 2], [167, 182, 2], [155, 98, 7], [156, 200, 3], [100, 200]]),
    lines: [
      { d: both('M100 24Q118 20 127 26L117 54L101 32'), k: 'fill' },
      { d: 'M95 34L95 200M105 34L105 200', k: 'stitch' },
      { d: both('M160 40Q150 70 155 98'), k: 'seam' },
      { d: 'M44 188L156 188', k: 'seam' },
      { d: both('M167 182L188 180'), k: 'seam' },
      { d: both('M116 78L144 78L144 110L116 110Z'), k: 'seam', when: 'pockets' },
      { d: both('M115 76L145 76L145 88L115 88Z'), k: 'fill', when: 'pockets' },
      { d: both('M140 132L148 162'), k: 'seam' },
    ],
    dots: [...[60, 92, 124, 156, 182].map((y): Dot => ({ x: 100, y, r: 2.4, k: 'metal' })), ...DOT(130, 82, 1.6, 'metal', 'pockets')],
    measures: [
      { d: 'M46 112L154 112', t: 'Chest', x: 100, y: 108 },
      { d: 'M200 24L200 200', t: 'Length', x: 204, y: 118, v: true },
      { d: 'M165 36L194 172', t: 'Sleeve', x: 192, y: 90 },
    ],
    label: { 'Back neck': [100, 30], Chest: [130, 120], Hem: [136, 194], Sleeve: [172, 120] },
  },
};

/** A fit reshapes the flat: wider (sx), shorter from the top (sy), or flared toward the hem for trousers. */
export type Fit = { n: string; sx?: number; sy?: number; flare?: number };

export function warp(d: string, fit: Fit, g: Garment): string {
  const sx = fit.sx ?? 1, sy = fit.sy ?? 1, fl = fit.flare ?? 0;
  return d.replace(/(-?\d+\.?\d*)[ ,]+(-?\d+\.?\d*)/g, (_, xs, ys) => {
    const [x, y] = warpPoint(+xs, +ys, sx, sy, fl, !!g.pants);
    return `${+x.toFixed(1)} ${+y.toFixed(1)}`;
  });
}

export function warpPoint(x: number, y: number, sx: number, sy: number, fl: number, pants: boolean): [number, number] {
  const t = pants ? Math.min(1, Math.max(0, (y - 70) / 140)) : 0;
  return [100 + (x - 100) * sx * (1 + fl * t), pants ? y : 4 + (y - 4) * sy];
}

export type Fabric = { n: string; tex: 'denim' | 'fleece' | 'terry' | 'jersey' | 'twill' | 'nylon'; imported?: boolean; tbc?: boolean };
export type Colour = { n: string; hex: string };
export type Choice = { n: string; tbc?: boolean };

export type Piece = {
  key: string;
  n: string;
  /** The request form's product for it. */
  product: OptionOf<'product'>;
  /** The What we make category it belongs to (its photo and its minimum). */
  cat: string;
  min: number;
  perColour: boolean;
  samp: string;
  fits: Fit[];
  fabrics: Fabric[];
  colours: Colour[];
  trims: { q: string; opts: Choice[]; on?: string; metal?: boolean };
  details: { q: string; opts: Choice[]; on: string };
};

const SOLIDS: Colour[] = [
  { n: 'Black', hex: '#1d1d1b' }, { n: 'Bone', hex: '#e3dccf' }, { n: 'Charcoal', hex: '#3c3c38' },
  { n: 'Olive', hex: '#5d5f45' }, { n: 'Brown', hex: '#5b4333' }, { n: 'Grey', hex: '#8e8c86' },
];
const DENIMS: Colour[] = [
  { n: 'Raw indigo', hex: '#24365a' }, { n: 'Mid blue', hex: '#4b6890' }, { n: 'Light blue', hex: '#8ea5c3' }, { n: 'Black', hex: '#26272b' },
];
const METAL: Choice[] = [{ n: 'Silver', tbc: true }, { n: 'Gunmetal', tbc: true }, { n: 'Brass', tbc: true }];
export const METAL_HEX: Record<string, string> = { Silver: '#c9c9c4', Gunmetal: '#5a5c60', Brass: '#b8924a' };

export const PIECES: Piece[] = [
  {
    key: 'jeans', n: 'Jeans', product: 'Denim', cat: 'denim', min: 150, perColour: true, samp: 'Up to 25 days (denim takes longest)',
    fits: [{ n: 'Straight' }, { n: 'Wide', sx: 1.04, flare: 0.3 }, { n: 'Tapered', flare: -0.2 }, { n: 'Baggy', sx: 1.1, flare: 0.22 }],
    fabrics: [{ n: 'Denim 12 oz', tex: 'denim', imported: true }, { n: 'Stretch denim', tex: 'denim', tbc: true }],
    colours: DENIMS,
    trims: { q: 'Buttons + rivets', opts: METAL, metal: true },
    details: { q: 'Hem', opts: [{ n: 'Clean hem' }, { n: 'Raw hem', tbc: true }], on: 'hem' },
  },
  {
    key: 'hoodie', n: 'Hoodie', product: 'Hoodies', cat: 'hoodies', min: 60, perColour: false, samp: 'From 7 days',
    fits: [{ n: 'Regular' }, { n: 'Oversized', sx: 1.12 }, { n: 'Boxy', sx: 1.1, sy: 0.9 }],
    fabrics: [{ n: 'Fleece 380 gsm', tex: 'fleece' }, { n: 'French terry', tex: 'terry', tbc: true }],
    colours: SOLIDS,
    trims: { q: 'Drawcord', opts: [{ n: 'Flat cord', tbc: true }, { n: 'Round cord', tbc: true }, { n: 'No cord' }], on: 'cord' },
    details: { q: 'Pocket', opts: [{ n: 'Kangaroo pocket' }, { n: 'No pocket' }], on: 'pocket' },
  },
  {
    key: 'tee', n: 'T-shirt', product: 'Tees', cat: 'tees', min: 60, perColour: true, samp: 'From 7 days',
    fits: [{ n: 'Regular' }, { n: 'Oversized', sx: 1.12 }, { n: 'Boxy', sx: 1.1, sy: 0.9 }],
    fabrics: [{ n: 'Jersey 220 gsm', tex: 'jersey' }, { n: 'Heavy jersey', tex: 'jersey', tbc: true }],
    colours: SOLIDS,
    trims: { q: 'Neck tape', opts: [{ n: 'Self tape', tbc: true }, { n: 'Contrast tape', tbc: true }] },
    details: { q: 'Pocket', opts: [{ n: 'No pocket' }, { n: 'Chest pocket' }], on: 'pocket' },
  },
  {
    key: 'sweatpants', n: 'Sweatpants', product: 'Hoodies', cat: 'hoodies', min: 60, perColour: false, samp: 'From 7 days',
    fits: [{ n: 'Regular' }, { n: 'Relaxed', sx: 1.06, flare: 0.12 }, { n: 'Slim', sx: 0.95, flare: -0.12 }],
    fabrics: [{ n: 'Fleece 380 gsm', tex: 'fleece' }, { n: 'French terry', tex: 'terry', tbc: true }],
    colours: SOLIDS,
    trims: { q: 'Drawcord', opts: [{ n: 'Flat cord', tbc: true }, { n: 'Round cord', tbc: true }, { n: 'No cord' }], on: 'cord' },
    details: { q: 'Leg opening', opts: [{ n: 'Rib cuff' }, { n: 'Open hem' }], on: 'cuff' },
  },
  {
    key: 'jacket', n: 'Jacket', product: 'Jackets', cat: 'outerwear', min: 100, perColour: false, samp: '7–25 days',
    fits: [{ n: 'Regular' }, { n: 'Boxy', sx: 1.1, sy: 0.92 }],
    fabrics: [{ n: 'Cotton twill', tex: 'twill', imported: true }, { n: 'Denim 12 oz', tex: 'denim', imported: true }, { n: 'Nylon', tex: 'nylon', tbc: true }],
    colours: [...SOLIDS.slice(0, 5), ...DENIMS.slice(0, 1)],
    trims: { q: 'Snaps', opts: METAL, metal: true },
    details: { q: 'Chest pockets', opts: [{ n: 'Two pockets' }, { n: 'No pockets' }], on: 'pockets' },
  },
];

export const LABEL_KINDS: Choice[] = [{ n: 'Woven label' }, { n: 'Printed label' }, { n: 'Embroidery' }];
export const LABEL_PLACES = ['Back neck', 'Chest', 'Hem', 'Sleeve'];
export const SHIP_TO = ['Egypt', 'Gulf', 'Turkey', 'China', 'Elsewhere'] as const;
export const BUILDER_ALSO: AlsoOption[] = ['Product photos', 'Ad creatives', 'Online store (Shopify)', 'Branding'];

/**
 * The steps, on the three parts: Design (the product, its fit, your label), Build (fabric and colour, trims,
 * details, quantity), Launch (where it goes, photos and ads). `view` is how the piece shows at that step.
 */
export const STEPS = [
  { part: 0, k: 'product', q: 'What are we making?', view: 'sketch' },
  { part: 0, k: 'fit', q: 'The fit', view: 'flat' },
  { part: 0, k: 'label', q: 'Your label', view: 'flat' },
  { part: 1, k: 'fabric', q: 'Fabric + colour', view: '3d' },
  { part: 1, k: 'trims', q: 'Trims', view: '3d' },
  { part: 1, k: 'details', q: 'Details', view: '3d' },
  { part: 1, k: 'qty', q: 'How many', view: '3d' },
  { part: 2, k: 'ship', q: 'Where it sells', view: 'photo' },
  { part: 2, k: 'also', q: 'Launch it', view: 'photo' },
] as const;
export type StepKey = (typeof STEPS)[number]['k'];
export type View = 'sketch' | 'flat' | '3d' | 'photo';

/** The flat as SVG markup: outline, lines, dots, and (in the flat view) the measurements. */
export function flatSvg(p: Piece, sel: { fit: number; on: Record<string, boolean>; metal?: string; label?: string; labelKind?: string }, view: View): string {
  const g = GARMENTS[p.key], fit = p.fits[sel.fit] ?? p.fits[0];
  const W = (d: string) => warp(d, fit, g);
  const show = (when?: string) => !when || sel.on[when] !== false;
  const sketch = view === 'sketch';
  let s = `<path class="fo${sketch ? ' sk' : ''}" d="${W(g.outline)}"/>`;
  for (const l of g.lines) if (show(l.when)) s += `<path class="fl ${l.k}${sketch ? ' sk' : ''}" d="${W(l.d)}"/>`;
  const metal = METAL_HEX[sel.metal ?? ''] ?? '#c9c9c4';
  for (const d of g.dots) if (show(d.when)) {
    const [x, y] = warpPoint(d.x, d.y, fit.sx ?? 1, fit.sy ?? 1, fit.flare ?? 0, !!g.pants);
    s += `<circle class="fd ${d.k}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${d.r}"${d.k === 'metal' ? ` style="fill:${metal}"` : ''}/>`;
  }
  if (sel.label && !sketch) {
    const [lx, ly] = g.label[sel.label] ?? g.label.Chest;
    const [x, y] = warpPoint(lx, ly, fit.sx ?? 1, fit.sy ?? 1, fit.flare ?? 0, !!g.pants);
    s += `<g class="flab"><rect x="${(x - 9).toFixed(1)}" y="${(y - 4).toFixed(1)}" width="18" height="8" rx="1.5"/><circle cx="${(x + 13).toFixed(1)}" cy="${y.toFixed(1)}" r="2.2"/></g>`;
  }
  if (view === 'flat') for (const m of g.measures) {
    const [tx, ty] = warpPoint(m.x, m.y, fit.sx ?? 1, fit.sy ?? 1, fit.flare ?? 0, !!g.pants);
    s += `<path class="fm" d="${W(m.d)}"/><text class="ft" x="${tx.toFixed(1)}" y="${ty.toFixed(1)}"${m.v ? ` transform="rotate(90 ${tx.toFixed(1)} ${ty.toFixed(1)})"` : ''}>${m.t}</text>`;
  }
  return s;
}
