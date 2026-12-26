// The Fabrics page: everything a brand can pick for its piece (Fares, 26 Dec 2026: the factory has all of it). The
// names are Design your sample's own (supabase/functions/_shared/sample.ts), so the two pages can never differ.
// The swatches are drawn here at build time, close enough to see how each fabric is made, until Mazen's own
// close-up photos take their place (docs/placeholders.md).
import { IMPORTED, SAMPLE_PIECES } from '../../supabase/functions/_shared/sample';
import { hexOf, metalOf } from './builder';

export type Fabric = { n: string; weave: WeaveKey; hex: string; good: string; min: string; samp: string; /** the piece "Design with it" opens on */ piece?: string };

export const FABRICS: Fabric[] = [
  { n: 'Rigid denim', weave: 'denim', hex: '#2c4270', good: 'Jeans, denim jackets', min: 'From 150 / colour', samp: 'Up to 25 days', piece: 'jeans' },
  { n: 'Stretch denim', weave: 'denimFine', hex: '#3d5a86', good: 'Slim and skinny jeans', min: 'From 150 / colour', samp: 'Up to 25 days', piece: 'jeans' },
  { n: 'Heavyweight fleece', weave: 'fleece', hex: '#8e8b84', good: 'Hoodies, sweatpants', min: 'From 60 pcs', samp: 'From 7 days', piece: 'hoodie' },
  { n: 'French terry', weave: 'terry', hex: '#b9ad99', good: 'Sweatshirts, shorts', min: 'From 60 pcs', samp: 'From 7 days', piece: 'sweatshirt' },
  { n: 'Jersey', weave: 'jersey', hex: '#ddd5c7', good: 'T-shirts, tank tops', min: 'From 60 / colour', samp: 'From 7 days', piece: 'tee' },
  { n: 'Heavy jersey', weave: 'jerseyHeavy', hex: '#3b3a37', good: 'Boxy and oversized tees', min: 'From 60 / colour', samp: 'From 7 days', piece: 'tee' },
  { n: 'Pique', weave: 'pique', hex: '#5f6b58', good: 'Polos', min: 'From 60 pcs', samp: 'From 7 days', piece: 'polo' },
  { n: 'Cotton twill', weave: 'twill', hex: '#7b7a5e', good: 'Jackets, cargo and tailored pants', min: 'From 100 pcs', samp: 'From 7 days', piece: 'jacket' },
  { n: 'Cotton poplin', weave: 'poplin', hex: '#c9d3dd', good: 'Shirts', min: 'From 80 pcs', samp: 'From 7 days', piece: 'shirt' },
  { n: 'Linen', weave: 'linen', hex: '#cbb998', good: 'Shirts, tailored pants', min: 'From 80 pcs', samp: 'From 7 days', piece: 'shirt' },
  { n: 'Nylon', weave: 'nylon', hex: '#33413f', good: 'Windbreakers, puffers, shorts', min: 'From 60 pcs', samp: 'From 7 days', piece: 'jacket' },
  { n: 'Leather', weave: 'leather', hex: '#5c3e2b', good: 'Jackets, patches', min: 'From 100 pcs', samp: '7–25 days', piece: 'jacket' },
];
export const isImported = (n: string) => IMPORTED.includes(n);

/** The options of one question, as Design your sample asks it of a piece. */
const optionsOf = (piece: string, k: string) => {
  const p = SAMPLE_PIECES.find((x) => x.key === piece)!;
  return (k === 'colour' ? p.colours : [...Object.values(p.ask).flat()].find((q) => q.k === k)!).opts;
};
/** Denim's washes, less a brand's own Pantone, which is not a wash. */
export const WASHES = optionsOf('jeans', 'colour').slice(0, -1);
/** Dyes and finishes for the cotton knits; the denim list has the two washes they share. */
export const DYES = optionsOf('hoodie', 'finish').filter((d) => !WASHES.includes(d));
export const METALS = optionsOf('jeans', 'metal');
export const ZIPS = optionsOf('ziphoodie', 'zip');
export const CORDS = optionsOf('hoodie', 'cord').filter((c) => c !== 'No cord');
export const LABELS = [...optionsOf('hoodie', 'label'), 'Hang tag'];
export const LOGOS = optionsOf('hoodie', 'logo').filter((l) => l !== 'No logo');

// ---- the swatches ----

type WeaveKey = 'denim' | 'denimFine' | 'twill' | 'poplin' | 'linen' | 'nylon' | 'jersey' | 'jerseyHeavy' | 'terry' | 'fleece' | 'pique' | 'leather';

const rnd = (seed: number) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const f1 = (n: number) => +n.toFixed(1);
/** A colour lighter (k > 0) or darker (k < 0). */
const shade = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16), to = k > 0 ? 255 : 0, m = Math.abs(k);
  return `#${[n >> 16, (n >> 8) & 255, n & 255].map((c) => Math.round(c + (to - c) * m).toString(16).padStart(2, '0')).join('')}`;
};

/** A 3/1 twill, warp over: each warp yarn floats over three wefts and goes under one, one step along each time. */
function twill(hex: string, weft: string, u: number, slope: 1 | -1, seed: number) {
  const n = 8, r = rnd(seed), w = u * n; let s = `<rect width="${w}" height="${w}" fill="${shade(weft, -0.12)}"/>`;
  for (let y = 0; y < n; y++) s += `<rect x="0" y="${f1(y * u + u * 0.1)}" width="${w}" height="${f1(u * 0.8)}" rx="${f1(u * 0.35)}" fill="${shade(weft, r() * 0.14 - 0.05)}"/>`;
  for (let x = 0; x < n; x++) for (let k = -1; k < n / 4 + 1; k++) {
    const y0 = (((x * slope) % 4) + 4) % 4 + k * 4, c = shade(hex, r() * 0.16 - 0.08), X = f1(x * u + u * 0.06), W = f1(u * 0.88);
    s += `<rect x="${X}" y="${f1(y0 * u + u * 0.42)}" width="${W}" height="${f1(u * 3.18)}" rx="${f1(u * 0.42)}" fill="${c}"/><rect x="${f1(x * u + u * 0.22)}" y="${f1(y0 * u + u * 0.8)}" width="${f1(u * 0.2)}" height="${f1(u * 2.3)}" rx="${f1(u * 0.1)}" fill="${shade(hex, 0.26)}" opacity=".5"/>`;
  }
  return { w, h: w, s };
}

/** A plain weave, one over one under; `wild` makes the yarns uneven, as linen's are; `rip` thickens a yarn in each repeat (ripstop). */
function plain(hex: string, u: number, n: number, wild: number, seed: number, rip = 0) {
  const r = rnd(seed), size = u * n, th = Array.from({ length: n }, () => 1 + (r() - 0.5) * wild), tv = Array.from({ length: n }, () => 1 + (r() - 0.5) * wild);
  if (rip) { th[0] = tv[0] = 1 + rip; }
  let s = `<rect width="${size}" height="${size}" fill="${shade(hex, -0.42)}"/>`;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const over = (x + y) % 2 === 0, c = shade(hex, (over ? 0.08 : -0.1) + (r() - 0.5) * (0.06 + wild * 0.12));
    const W = over ? u * 0.84 * tv[x] : u * 1.16, H = over ? u * 1.16 : u * 0.84 * th[y];
    s += `<rect x="${f1(x * u + (u - W) / 2)}" y="${f1(y * u + (u - H) / 2)}" width="${f1(W)}" height="${f1(H)}" rx="${f1(u * 0.3)}" fill="${c}"/>`;
  }
  return { w: size, h: size, s };
}

/** A knit's right side: columns of stitches, each a V. */
function knit(hex: string, u: number, seed: number) {
  const n = 6, r = rnd(seed), w = u * n, h = u * n * 0.8, v = u * 0.8; let s = `<rect width="${f1(w)}" height="${f1(h)}" fill="${shade(hex, -0.38)}"/>`;
  for (let y = -1; y <= n; y++) for (let x = 0; x < n; x++) {
    const X = x * u, Y = y * v, c = shade(hex, r() * 0.1 - 0.04), hi = shade(hex, 0.22);
    for (const side of [1, -1]) {
      const cx = X + u / 2, a = cx + side * u * 0.46, b = cx + side * u * 0.05;
      s += `<path d="M${f1(a)} ${f1(Y)}Q${f1(a - side * u * 0.02)} ${f1(Y + v * 0.75)} ${f1(b)} ${f1(Y + v * 1.3)}Q${f1(b + side * u * 0.02)} ${f1(Y + v * 0.62)} ${f1(a)} ${f1(Y)}Z" fill="${c}"/><path d="M${f1(a - side * u * 0.08)} ${f1(Y + v * 0.3)}Q${f1(a - side * u * 0.12)} ${f1(Y + v * 0.7)} ${f1(b + side * u * 0.07)} ${f1(Y + v * 1.05)}" fill="none" stroke="${hi}" stroke-width="${f1(u * 0.05)}" opacity=".55"/>`;
    }
  }
  return { w: f1(w), h: f1(h), s };
}

/** Loops in rows, French terry's inside. */
function loops(hex: string, u: number, seed: number) {
  const n = 6, r = rnd(seed), w = u * n, h = u * n * 0.7, v = u * 0.7; let s = `<rect width="${f1(w)}" height="${f1(h)}" fill="${shade(hex, -0.45)}"/>`;
  for (let y = -1; y <= n; y++) for (let x = -1; x <= n; x++) {
    const X = x * u + (y % 2 ? u / 2 : 0) + (r() - 0.5) * u * 0.1, Y = y * v, c = shade(hex, r() * 0.16 - 0.06);
    s += `<path d="M${f1(X)} ${f1(Y)}C${f1(X)} ${f1(Y + v * 1.5)} ${f1(X + u * 0.92)} ${f1(Y + v * 1.5)} ${f1(X + u * 0.92)} ${f1(Y)}" fill="none" stroke="${c}" stroke-width="${f1(u * 0.3)}" stroke-linecap="round"/><path d="M${f1(X + u * 0.03)} ${f1(Y + v * 0.2)}C${f1(X + u * 0.08)} ${f1(Y + v * 1.38)} ${f1(X + u * 0.84)} ${f1(Y + v * 1.38)} ${f1(X + u * 0.88)} ${f1(Y + v * 0.2)}" fill="none" stroke="${shade(hex, 0.25)}" stroke-width="${f1(u * 0.06)}" opacity=".6"/>`;
  }
  return { w: f1(w), h: f1(h), s };
}

/** Brushed fibres every way, fleece's inside. A fibre that leaves the tile comes back in on its other side. */
function fuzz(hex: string, seed: number) {
  const size = 132, r = rnd(seed); let s = `<rect width="${size}" height="${size}" fill="${shade(hex, -0.16)}"/>`;
  for (let i = 0; i < 430; i++) {
    const x = r() * size, y = r() * size, a = r() * Math.PI * 2, l = 4 + r() * 7, bx = Math.cos(a) * l, by = Math.sin(a) * l, bend = (r() - 0.5) * 1.1, cx = bx / 2 - by * bend, cy = by / 2 + bx * bend;
    // dark ones first, light ones over them, as a nap catches the light
    const c = shade(hex, i < 170 ? -0.3 + r() * 0.16 : -0.08 + r() * 0.3), w = f1(1.5 + r() * 1.7);
    for (const dx of x + bx > size || x + bx < 0 ? [0, x + bx > size ? -size : size] : [0]) for (const dy of y + by > size || y + by < 0 ? [0, y + by > size ? -size : size] : [0])
      s += `<path d="M${f1(x + dx)} ${f1(y + dy)}q${f1(cx)} ${f1(cy)} ${f1(bx)} ${f1(by)}" stroke="${c}" stroke-width="${w}" opacity=".62"/>`;
  }
  return { w: size, h: size, s: `<g fill="none" stroke-linecap="round">${s}</g>` };
}

/** Raised cells in a diamond grid, pique's honeycomb. */
function honeycomb(hex: string, u: number) {
  const h = u * 1.1; let s = `<rect width="${u}" height="${f1(h)}" fill="${shade(hex, 0.02)}"/>`;
  for (const [x, y] of [[0, 0], [u, 0], [0, h], [u, h], [u / 2, h / 2]]) s += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(u * 0.3)}" ry="${f1(h * 0.27)}" fill="${shade(hex, -0.5)}"/><ellipse cx="${f1(x)}" cy="${f1(y + h * 0.05)}" rx="${f1(u * 0.21)}" ry="${f1(h * 0.18)}" fill="${shade(hex, -0.3)}"/><path d="M${f1(x - u * 0.27)} ${f1(y + h * 0.17)}Q${f1(x)} ${f1(y + h * 0.36)} ${f1(x + u * 0.27)} ${f1(y + h * 0.17)}" fill="none" stroke="${shade(hex, 0.3)}" stroke-width="${f1(u * 0.05)}" opacity=".7"/>`;
  return { w: u, h: f1(h), s };
}

/** Leather's grain: cells of a jittered grid, each a soft pebble, repeating across the tile. */
function grain(hex: string, seed: number) {
  const n = 9, u = 13, size = n * u, r = rnd(seed), pts = Array.from({ length: n * n }, () => [(r() - 0.5) * 0.75, (r() - 0.5) * 0.75]);
  const at = (x: number, y: number) => { const [a, b] = pts[((y % n) + n) % n * n + ((x % n) + n) % n]; return [(x + 0.5 + a) * u, (y + 0.5 + b) * u]; };
  let s = `<rect width="${size}" height="${size}" fill="${shade(hex, -0.5)}"/>`;
  for (let y = -1; y <= n; y++) for (let x = -1; x <= n; x++) {
    // the cell around a point: halfway to its neighbours, rounded
    const [cx, cy] = at(x, y), ring = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]].map(([dx, dy]) => { const [a, b] = at(x + dx, y + dy), k = dx && dy ? 0.38 : 0.47; return [cx + (a - cx) * k, cy + (b - cy) * k]; });
    const mid = ring.map((p, i) => { const q = ring[(i + 1) % 8]; return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; }), c = shade(hex, r() * 0.12 - 0.05);
    s += `<path d="M${f1(mid[7][0])} ${f1(mid[7][1])}${ring.map((p, i) => `Q${f1(p[0])} ${f1(p[1])} ${f1(mid[i][0])} ${f1(mid[i][1])}`).join('')}Z" fill="${c}"/><ellipse cx="${f1(cx - 1.6)}" cy="${f1(cy - 1.8)}" rx="2.6" ry="1.5" fill="${shade(hex, 0.34)}" opacity=".32"/>`;
  }
  return { w: size, h: size, s };
}

const WEAVE: Record<WeaveKey, (hex: string) => { w: number; h: number; s: string }> = {
  denim: (c) => twill(c, '#d9d4c8', 9, 1, 11), denimFine: (c) => twill(c, '#dcd8cf', 5.4, 1, 12), twill: (c) => twill(c, shade(c, -0.16), 6.6, -1, 13),
  poplin: (c) => plain(c, 4.6, 12, 0.12, 21), linen: (c) => plain(c, 8, 16, 0.85, 22), nylon: (c) => plain(c, 3.6, 16, 0.05, 23, 0.55),
  jersey: (c) => knit(c, 11, 31), jerseyHeavy: (c) => knit(c, 17, 32), terry: (c) => loops(c, 15, 33), fleece: (c) => fuzz(c, 34),
  pique: (c) => honeycomb(c, 15), leather: (c) => grain(c, 41),
};

let made = 0;
/** A swatch: the weave repeated, with a soft fold of light over it. Each is a file of its own (swatchFiles). */
function swatchSvg(weave: WeaveKey, hex: string, o: { fade?: boolean; acid?: boolean; w?: number; h?: number } = {}): string {
  const id = 'sw', W = o.w ?? 400, H = o.h ?? 300, t = WEAVE[weave](hex);
  const r = rnd(47), acid = o.acid ? Array.from({ length: 16 }, () => `<circle cx="${Math.round(r() * W)}" cy="${Math.round(r() * H)}" r="${Math.round(18 + r() * 50)}" fill="url(#${id}f)"/>`).join('') : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs><pattern id="${id}" width="${t.w}" height="${t.h}" patternUnits="userSpaceOnUse">${t.s}</pattern>`
    + `<linearGradient id="${id}l" x1="0" y1="0" x2="1" y2=".55"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".3" stop-color="#000" stop-opacity=".12"/><stop offset=".46" stop-color="#fff" stop-opacity=".12"/><stop offset=".7" stop-color="#000" stop-opacity=".26"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></linearGradient>`
    + `${o.fade || o.acid ? `<radialGradient id="${id}f"><stop offset="0" stop-color="#fff" stop-opacity="${o.acid ? 0.42 : 0.34}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>` : ''}</defs>`
    + `<rect width="${W}" height="${H}" fill="url(#${id})"/>${o.fade ? `<ellipse cx="${W * 0.42}" cy="${H * 0.46}" rx="${W * 0.42}" ry="${H * 0.4}" fill="url(#${id}f)"/>` : ''}${acid}<rect width="${W}" height="${H}" fill="url(#${id}l)"/></svg>`;
}

/** A denim wash, on the same denim: the colour, and how far it is taken down. */
const washSvg = (n: string) => swatchSvg('denim', hexOf(n) === '#1d1d1b' ? '#26262a' : hexOf(n), { w: 200, h: 200, fade: /Stone|Vintage|Light|Bleach|Washed/.test(n), acid: /Acid/.test(n) });
/** A dye or a finish, on cotton. */
const dyeSvg = (n: string) => swatchSvg('jersey', n === 'Pigment dye' ? '#8a6f63' : n === 'Garment dye' ? '#6f7560' : '#33415c', { w: 200, h: 200, fade: n === 'Pigment dye' });

/**
 * Every fabric, wash and dye as a picture of its own, so the page stays light and a swatch loads as it is scrolled
 * to: /swatch/rigid-denim.svg (src/pages/swatch/[name].svg.ts). A yarn-by-yarn drawing is up to 40 KB of markup.
 */
const slug = (n: string) => n.toLowerCase().replace(/[^a-z]+/g, '-');
export const swatchHref = (n: string) => `/swatch/${slug(n)}.svg`;
/** The photo that takes a drawing's place once Mazen has it: fabric-rigid-denim, registered in data/photos.ts. */
export const swatchSlot = (n: string) => `fabric-${slug(n)}`;
export const swatchFiles = () => [
  ...FABRICS.map((f) => [f.n, swatchSvg(f.weave, f.hex)]), ...WASHES.map((w) => [w, washSvg(w)]), ...DYES.map((d) => [d, dyeSvg(d)]),
].map(([n, svg]) => ({ name: slug(n), svg }));

/** A jeans button in a metal, lit from the top left. */
export function buttonSvg(metal: string): string {
  const id = `bt${++made}`, c = metalOf(metal), matte = metal === 'Matte silver';
  return `<svg viewBox="0 0 120 120" aria-hidden="true"><defs><radialGradient id="${id}" cx=".34" cy=".28" r=".85"><stop offset="0" stop-color="${shade(c, matte ? 0.3 : 0.7)}"/><stop offset=".42" stop-color="${c}"/><stop offset="1" stop-color="${shade(c, -0.6)}"/></radialGradient><path id="${id}t" d="M60 22a38 38 0 1 1-.1 0"/></defs>`
    + `<circle cx="60" cy="63" r="52" fill="#000" opacity=".35"/><circle cx="60" cy="60" r="52" fill="url(#${id})"/><circle cx="60" cy="60" r="45" fill="none" stroke="${shade(c, -0.5)}" stroke-width="1.6" opacity=".75"/><circle cx="60" cy="60" r="27" fill="none" stroke="${shade(c, -0.45)}" stroke-width="1.4" opacity=".6"/>`
    + `<text fill="${shade(c, -0.62)}" class="bt-t"><textPath href="#${id}t" textLength="236">YOUR BRAND · YOUR BRAND · </textPath></text><circle cx="60" cy="60" r="9" fill="${shade(c, -0.35)}" opacity=".55"/><ellipse cx="44" cy="36" rx="17" ry="8" fill="#fff" opacity="${matte ? 0.12 : 0.3}" transform="rotate(-34 44 36)"/></svg>`;
}

/** A zip: its tape, its teeth by kind, and its slider. */
export function zipSvg(kind: string): string {
  const chunky = kind === 'Chunky zip', coil = kind === 'Coil zip', two = kind === 'Two-way zip', step = chunky ? 9 : coil ? 3.4 : 5.4, tw = chunky ? 9 : coil ? 5 : 7, c = coil ? '#4a4a45' : chunky ? '#dcd4c6' : '#c9c9c4';
  let teeth = ''; for (let y = 4; y < 150; y += step) teeth += `<rect x="${60 - tw}" y="${f1(y)}" width="${tw + 1}" height="${f1(step * 0.5)}" rx="${f1(step * 0.2)}" fill="${c}"/><rect x="59" y="${f1(y + step / 2)}" width="${tw + 1}" height="${f1(step * 0.5)}" rx="${f1(step * 0.2)}" fill="${shade(c, -0.16)}"/>`;
  const slider = (y: number, up: boolean) => `<g transform="translate(60 ${y})${up ? ' scale(1 -1)' : ''}"><path d="M-10-9h20l3 7-6 14h-14l-6-14z" fill="${shade('#c9c9c4', -0.05)}" stroke="#55554f" stroke-width=".8"/><path d="M-4 5h8l2 25a6 6 0 0 1-12 0z" fill="#b5b5ae" stroke="#55554f" stroke-width=".8"/><circle cy="29" r="2.6" fill="#26261f"/></g>`;
  return `<svg viewBox="0 0 120 150" aria-hidden="true"><rect x="24" width="72" height="150" fill="#2b2b27"/><path d="M34 0V150M86 0V150" stroke="rgba(232,226,216,.22)" stroke-dasharray="3 3"/>${teeth}${slider(two ? 46 : 62, false)}${two ? slider(110, true) : ''}</svg>`;
}

/** A drawcord with its tip. */
export function cordSvg(kind: string): string {
  const w = kind === 'Flat cord' ? 15 : kind === 'Waxed cord' ? 6 : 10, d = 'M22-4C30 40 96 34 92 78S60 100 62 118', c = kind === 'Waxed cord' ? '#8a6a45' : '#e3dccf';
  return `<svg viewBox="0 0 120 150" aria-hidden="true"><path d="${d}" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="${w}" transform="translate(3 4)"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/><path d="${d}" fill="none" stroke="${shade(c, -0.28)}" stroke-width="${w}" stroke-dasharray="${kind === 'Waxed cord' ? '1.5 6' : kind === 'Flat cord' ? '2 3' : '3 4'}" opacity=".55"/><rect x="${62 - w / 2 - 1.5}" y="114" width="${w + 3}" height="24" rx="2.5" fill="#c9c9c4"/><rect x="${62 - w / 2}" y="116" width="2" height="20" rx="1" fill="#fff" opacity=".6"/></svg>`;
}

/** The brand's label, one way or another. The words stand in for the brand's own. */
export function labelSvg(kind: string): string {
  const id = `lb${++made}`, txt = (fill: string, size = 10.5, y = 78) => `<text x="80" y="${y}" class="lb-t" fill="${fill}" style="font-size:${size}px">YOUR BRAND</text>`;
  const stitch = (x: number, y: number, w: number, h: number, c: string, r = 3) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="none" stroke="${c}" stroke-width="1.3" stroke-dasharray="5 3.2"/>`;
  const body: Record<string, string> = {
    'Woven label': `<defs><pattern id="${id}" width="3" height="3" patternUnits="userSpaceOnUse"><rect width="3" height="3" fill="#e8e2d8"/><path d="M0 1.500h3" stroke="#cfc6b7" stroke-width=".7"/></pattern></defs><rect x="22" y="50" width="116" height="48" rx="2" fill="url(#${id})"/><path d="M27 50v48M133 50v48" stroke="#8a8274" stroke-dasharray="3 3"/>${txt('#11110f')}`,
    'Printed label': `<rect x="22" y="50" width="116" height="48" rx="2" fill="#f3efe7"/>${txt('#11110f', 10.5, 73)}<text x="80" y="88" class="lb-s" fill="#55514a">100% COTTON / EGYPT</text>`,
    'Heat transfer': `<rect x="8" y="32" width="144" height="84" rx="6" fill="#3a3a35"/>${txt('#e8e2d8', 12, 72)}<text x="80" y="88" class="lb-s" fill="#cfc6b7">M / MADE IN EGYPT</text>`,
    'Rubber patch': `<rect x="24" y="44" width="112" height="60" rx="12" fill="#1b1b18"/><rect x="24" y="44" width="112" height="60" rx="12" fill="none" stroke="#4d4d47" stroke-width="2.5"/><rect x="31" y="51" width="98" height="46" rx="8" fill="none" stroke="#c5322b" stroke-width="2"/>${txt('#e8e2d8', 9)}`,
    'Leather patch': `<rect x="20" y="42" width="120" height="66" rx="4" fill="#8a5a36"/><rect x="20" y="42" width="120" height="66" rx="4" fill="#000" opacity=".08"/>${stitch(26, 48, 108, 54, '#e3cfa8')}${txt('#4a2c17', 10, 79)}`,
    'Embroidered patch': `<circle cx="80" cy="75" r="43" fill="#243e8f"/><circle cx="80" cy="75" r="43" fill="none" stroke="#e8e2d8" stroke-width="5"/><circle cx="80" cy="75" r="43" fill="none" stroke="#11110f" stroke-opacity=".25" stroke-width="5" stroke-dasharray="1.6 1.8"/><text x="80" y="73" class="lb-t" fill="#e8e2d8" style="font-size:10.5px">YOUR</text><text x="80" y="88" class="lb-t" fill="#e8e2d8" style="font-size:10.5px">BRAND</text>`,
    'Hang tag': `<path d="M46 34l12-12h44l12 12v88H46z" fill="#e8e2d8"/><circle cx="80" cy="38" r="5" fill="#11110f"/><path d="M80 38C84 18 104 20 112 4" fill="none" stroke="#c9b99a" stroke-width="2"/>${`<text x="80" y="82" class="lb-t" fill="#11110f" style="font-size:6.6px">YOUR BRAND</text>`}<path d="M60 96h40M60 102h26" stroke="#8a8274" stroke-width="1.4"/>`,
  };
  return `<svg viewBox="0 0 160 150" aria-hidden="true">${body[kind]}</svg>`;
}

/** The word LOGO on cloth, made each way a logo can be put on a piece. The cloth is drawn once, by the first (`cloth`). */
export function logoSvg(kind: string, cloth: boolean): string {
  const id = `lg${++made}`, W = 240, H = 160, T = (extra: string, dy = 0) => `<text x="120" y="${96 + dy}" class="lg-t" ${extra}>LOGO</text>`, ink = '#e8e2d8';
  const ground = WEAVE.jerseyHeavy('#33322f');
  const defs = !cloth ? '' : `<pattern id="lgCloth" width="${ground.w}" height="${ground.h}" patternUnits="userSpaceOnUse" patternTransform="scale(.62)">${ground.s}</pattern>`;
  const threads = `<pattern id="${id}p" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><rect width="3" height="3" fill="${ink}"/><path d="M0 .6h3" stroke="#a79e8f" stroke-width=".9"/><path d="M0 1.900h3" stroke="#fff" stroke-width=".5"/></pattern>`;
  const tufts = (() => { const r = rnd(5); let s = `<rect width="16" height="16" fill="#cfc6b7"/>`; for (let i = 0; i < 34; i++) s += `<circle cx="${f1(r() * 16)}" cy="${f1(r() * 16)}" r="${f1(1 + r() * 1.3)}" fill="${shade('#d8d0c3', r() * 0.5 - 0.22)}"/>`; return `<pattern id="${id}p" width="16" height="16" patternUnits="userSpaceOnUse">${s}</pattern>`; })();
  const how: Record<string, [string, string]> = {
    Embroidery: [threads, `${T('fill="#000" opacity=".5"', 2.5)}${T(`fill="url(#${id}p)" stroke="${shade(ink, -0.12)}" stroke-width="2.2" stroke-dasharray="1.3 .9"`)}`],
    'Screen print': [`<pattern id="${id}p" width="5" height="5" patternUnits="userSpaceOnUse"><rect width="5" height="5" fill="${ink}"/><circle cx="2.5" cy="2.5" r=".55" fill="#33322f" opacity=".45"/></pattern>`, T(`fill="url(#${id}p)"`)],
    'Puff print': [`<linearGradient id="${id}p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="${ink}"/><stop offset="1" stop-color="#a79e8f"/></linearGradient>`, `${T('fill="#000" stroke="#000" stroke-width="6" stroke-linejoin="round" opacity=".45"', 5)}${T(`fill="url(#${id}p)" stroke="url(#${id}p)" stroke-width="4" stroke-linejoin="round"`)}`],
    'DTF print': [`<linearGradient id="${id}p" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e8b04a"/><stop offset=".4" stop-color="#c5322b"/><stop offset=".72" stop-color="#7a3a8a"/><stop offset="1" stop-color="#3a63c4"/></linearGradient>`, T(`fill="url(#${id}p)"`)],
    'Heat transfer': [`<linearGradient id="${id}p" x1="0" y1="0" x2="1" y2=".5"><stop offset="0" stop-color="#f6f2ea"/><stop offset=".45" stop-color="#bdb5a7"/><stop offset=".55" stop-color="#fbf8f2"/><stop offset="1" stop-color="#cfc6b7"/></linearGradient>`, T(`fill="url(#${id}p)"`)],
    Applique: ['', `${T('fill="#000" stroke="#000" stroke-width="8" stroke-linejoin="round" opacity=".4"', 3)}${T('fill="#c96832" stroke="#c96832" stroke-width="7" stroke-linejoin="round"')}${T('fill="none" stroke="#f0d9b8" stroke-width="1.5" stroke-dasharray="4 2.6"')}`],
    Chenille: [tufts, `${T('fill="#11110f" stroke="#11110f" stroke-width="11" stroke-linejoin="round"', 2)}${T('fill="#243e8f" stroke="#243e8f" stroke-width="9" stroke-linejoin="round"')}${T(`fill="url(#${id}p)" stroke="url(#${id}p)" stroke-width="1.5" stroke-linejoin="round"`)}`],
  };
  const [d, art] = how[kind];
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>${defs}${d}</defs><rect width="${W}" height="${H}" fill="url(#lgCloth)"/><rect width="${W}" height="${H}" fill="#11110f" opacity=".22"/>${art}</svg>`;
}
