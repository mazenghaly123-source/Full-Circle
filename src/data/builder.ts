// Design your sample: what the page shows. The pieces and their options are in supabase/functions/_shared/sample.ts,
// which the server checks too. Here: the photographed garment a design wears (scripts/pages/turntable.ts turns it), the
// colour it is dyed in, and the photo beside an option. Nothing is drawn: the garments, the fabrics, the trims and the
// logos are all photos (docs/turntables.md).
import { NO_LOGO, OWN_COLOUR, SAMPLE_PIECES, UNSURE, isAsked, questionsOf, samplePiece, type AskStep, type SamplePiece } from '../../supabase/functions/_shared/sample';
import { ARCS, pad, waLink } from './site';
import type { Cloth, Decal } from '../scripts/pages/turntable';

/** Where the photos are. The number changes with them, so a browser may keep them for good (public/_headers). */
export const STUDIO = '/studio/1';

/** The answers about a piece, by question. */
export type Picks = Record<string, string>;
/** A piece as it opens: the first option of each question. */
export const firstOf = (p: SamplePiece): Picks => {
  const picks: Picks = {};
  for (const q of questionsOf(p)) if (isAsked(q, picks)) picks[q.k] = q.opts[0];
  return picks;
};
/** How each jacket usually closes: picked with its style until the brand picks a closing of its own. */
export const STYLE_CLOSING: Record<string, string> = {
  'Work jacket': 'Snaps', 'Coach jacket': 'Snaps', Bomber: 'Metal zip', Varsity: 'Snaps', Windbreaker: 'Two-way zip', Puffer: 'Metal zip', Overshirt: 'Buttons',
};

// ---- colours ----

const HEX: Record<string, string> = {
  Black: '#1d1d1b', White: '#efebe3', Bone: '#e3dccf', Grey: '#8e8c86', Charcoal: '#3c3c38', Navy: '#1f2a44', Olive: '#5d5f45', Brown: '#5b4333', Burgundy: '#5a1f2a', Sand: '#c2ae8d',
  Raw: '#24365a', 'Dark rinse': '#1b2740', 'Stone wash': '#4b6890', 'Vintage wash': '#6d84a0', 'Light wash': '#8ea5c3', 'Bleach wash': '#b9c7d8', 'Acid wash': '#7d95b4', 'Washed black': '#45474b', Ecru: '#ddd2bd',
};
/** A colour as its chip; the brand's own Pantone is not known here, so the piece stays a plain grey. */
export const hexOf = (colour: string) => HEX[colour] ?? '#6f6d66';
/** The colour is light, so what goes on it is dark. */
export const isLight = (hex: string) => { const n = parseInt(hex.slice(1), 16); return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 150; };
/** The colour a piece opens in, and is shown in where nothing is picked yet. */
const SHOWN: Record<string, string> = {
  jeans: 'Stone wash', denimjacket: 'Light wash', hoodie: 'Grey', ziphoodie: 'Charcoal', sweatshirt: 'Bone', tee: 'White', polo: 'Navy', tank: 'Black', shirt: 'White',
  sweatpants: 'Grey', shorts: 'Olive', trousers: 'Sand', cargo: 'Olive', jacket: 'Brown',
};
export const shownIn = (p: SamplePiece) => SHOWN[p.key];

const METAL: Record<string, string> = {
  Silver: '#c9c9c4', 'Matte silver': '#a7a8a5', Gunmetal: '#5a5c60', Black: '#2b2b2d', Brass: '#b8924a', 'Antique brass': '#7d6437', Copper: '#a9683f', Gold: '#cda349',
};
/** The metal of a piece's buttons, snaps, zip and tips: silver where it is not asked. */
export const metalOf = (metal?: string) => METAL[metal ?? ''] ?? METAL.Silver;

/** Denim by its wash: the colour, the colour it wears to and how far, and its stitching. */
const WASH: Record<string, Pick<Cloth, 'colour' | 'pale' | 'fade' | 'cloud' | 'trim'>> = {
  Raw: { colour: '#1a2236', pale: '#71819d', fade: 0.12 }, 'Dark rinse': { colour: '#212c44', pale: '#8a9cb9', fade: 0.38 }, 'Stone wash': { colour: '#455f86', pale: '#c6d1dd', fade: 0.68 },
  'Vintage wash': { colour: '#58708c', pale: '#d3d8d3', fade: 0.95 }, 'Light wash': { colour: '#87a1bf', pale: '#dfe6ec', fade: 0.68 }, 'Bleach wash': { colour: '#b8c6d5', pale: '#f0f1f0', fade: 0.6, trim: '#d9d2c0' },
  'Acid wash': { colour: '#405a82', pale: '#bccada', fade: 0.3, cloud: 0.62 }, 'Washed black': { colour: '#2a2b2d', pale: '#85878b', fade: 0.85, trim: '#3a3a3c' }, Black: { colour: '#161617', pale: '#55565a', fade: 0.05, trim: '#212123' },
  Ecru: { colour: '#e0d6c4', trim: '#cbb791' },
};
/** How far each finish takes a cotton knit toward its paler self, in clouds. */
const FINISH: Record<string, number> = { 'Garment dye': 0.16, 'Pigment dye': 0.42, 'Vintage wash': 0.5, 'Acid wash': 0.85 };
/** A colour under the studio's light: a photo reads a little lighter and louder than its chip. */
const tame = (hex: string, up = 0) => {
  const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255], l = 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2], k = isLight(hex) ? 1 : 0.9;
  return `#${c.map((v) => { const m = (v + (l - v) * 0.16) * k; return Math.round(m + (255 - m) * up).toString(16).padStart(2, '0'); }).join('')}`;
};

// ---- the garment ----

type Fit = [sx: number, sy?: number];
const TOP_FIT: Record<string, Fit> = { Oversized: [1.08, 1.02], Boxy: [1.09, 0.95], Cropped: [1.02, 0.88], Slim: [0.94] };
const LEG_FIT: Record<string, Fit> = { Slim: [0.93], Relaxed: [1.06], Wide: [1.12], Baggy: [1.14], Tapered: [0.97] };
/** Jeans have a leg of their own for each cut; the rest are the nearest one, a little wider or narrower. */
const JEANS: Record<string, [spin: string, ...Fit]> = {
  Straight: ['jeans-straight', 1], Slim: ['jeans-straight', 0.93], Skinny: ['jeans-skinny', 1], Tapered: ['jeans-tapered', 1], Relaxed: ['jeans-straight', 1.07], Wide: ['jeans-wide', 1],
  Baggy: ['jeans-baggy', 1], Bootcut: ['jeans-bootcut', 1], Flare: ['jeans-flare', 1], Carpenter: ['jeans-straight', 1.07],
};
const JACKETS: Record<string, string> = {
  'Work jacket': 'jacket-work', 'Coach jacket': 'jacket-coach', Bomber: 'jacket-bomber', Varsity: 'jacket-varsity', Windbreaker: 'jacket-windbreaker', Puffer: 'jacket-puffer', Overshirt: 'shirt-pockets',
};
const LEGS = ['jeans', 'sweatpants', 'shorts', 'trousers', 'cargo'];
/** The photographed garment a design wears, and how far its fit stretches it. */
export function spinOf(p: SamplePiece, picks: Picks): [spin: string, ...Fit] {
  if (p.key === 'jeans') return JEANS[picks.fit] ?? JEANS.Straight;
  const fit = (LEGS.includes(p.key) ? LEG_FIT : TOP_FIT)[picks.fit] ?? [1];
  const spin = p.key === 'jacket' ? JACKETS[picks.style] : p.key === 'cargo' ? (picks.cargo === 'Four pockets' ? 'cargo-four' : 'cargo-two') : p.key === 'shirt' && picks.pocket === 'Two pockets' ? 'shirt-pockets' : p.key;
  return [spin, ...fit];
}
/** Every garment photographed, by the folder of its photos. */
/** The hoodies are not among them: they are live in 3D, sewn from a real pattern (Mazen, 27 Dec 2026; scripts/pages/sewn.ts). */
export const SEWN = ['hoodie', 'ziphoodie'];
export const SPINS = [...new Set([
  ...Object.values(JEANS).map(([s]) => s), ...Object.values(JACKETS), 'cargo-two', 'cargo-four',
  ...SAMPLE_PIECES.map((p) => p.key).filter((k) => !['jeans', 'jacket', 'cargo', ...SEWN].includes(k)),
])];

/** Photographed in a smooth shell cloth, so a dull one shows less of its shine. */
const SHELLS = ['jacket-coach', 'jacket-bomber', 'jacket-windbreaker', 'jacket-puffer'];
const SHINE: Record<string, number> = { 'Cotton twill': 0.8, Nylon: 2, Leather: 2.6, 'Cotton poplin': 0.8, Linen: 0.4, 'Rigid denim': 0.45, 'Stretch denim': 0.5 };
const shineOf = (spin: string, fabric: string) => (SHELLS.includes(spin) ? { Nylon: 0.5, Leather: 1.3 }[fabric] ?? 0.2 : SHINE[fabric] ?? 0.6);

const slug = (n: string) => n.toLowerCase().replace(/[^a-z]+/g, '-');
/** Logos printed or sewn in one colour: dark on a light cloth. The others keep the colours they were made in. */
const ONE_INK = ['Embroidery', 'Screen print', 'Puff print', 'Heat transfer'];
/** The label's width in the place kept for it: a patch is bigger than a neck label. */
const LABEL_SIZE: Record<string, number> = { 'Embroidered patch': 0.52, 'Printed label': 0.66, 'Heat transfer': 0.8 };
/** Where the piece is turned to show a logo there: its angle. */
export const placeAt = (place?: string) => (place === 'Back' || place === 'Back pocket' ? 195 : place === 'Sleeve' || place === 'Side leg' ? 60 : 15);
/** The brand's label sits at the back of the waist on trousers, and inside the neck on the rest. */
export const labelAt = (p: SamplePiece) => (LEGS.includes(p.key) ? 195 : 0);

/** A design as cloth: which garment, dyed how, with what on it. `brand` puts the logo and the label on. */
export function clothOf(p: SamplePiece, picks: Picks, colour: string, brand = true): Cloth {
  const [spin, sx, sy] = spinOf(p, picks), denim = p.colours.q === 'Wash', chip = hexOf(colour), light = isLight(chip);
  const wash = denim ? WASH[colour] : undefined, clouds = FINISH[picks.finish] ?? 0;
  const dye: Pick<Cloth, 'colour' | 'pale' | 'fade' | 'cloud' | 'trim'> = wash
    ? { trim: '#b98549', ...wash, fade: (wash.fade ?? 0) * (picks.wear === 'Heavy' ? 1.5 : picks.wear === 'Light' ? 1.2 : 1) }
    : { colour: tame(chip), pale: tame(chip, light ? 0.45 : 0.5), cloud: clouds };
  const cord = { 'Flat cord': '#ded5c6', 'Round cord': '#ded5c6', 'Waxed cord': '#8f6640' }[picks.cord], cloth = dye.colour;
  const trim = denim ? dye.trim : picks.cord ? cord ?? cloth
    : picks.buttons ? { 'Contrast buttons': light ? '#3b342c' : '#e4dccd', 'Metal snaps': '#b7b7b2' }[picks.buttons] ?? tame(chip, light ? 0 : 0.16) : cloth;
  const metal = picks.tips === 'Plastic tips' ? '#26262a' : picks.tips === 'Knotted' ? cord ?? cloth : metalOf(picks.metal);
  // a varsity's sleeves are a second cloth, light on a dark body and dark on a light one
  const second = spin === 'jacket-varsity' ? (light ? '#26262a' : '#ddd5c6') : undefined;
  const on: Decal[] = [], under = second && picks.place === 'Sleeve' ? isLight(second) : light;
  if (brand && picks.label) on.push({ src: `${STUDIO}/label/${slug(picks.label)}.webp`, place: 'Label', size: LABEL_SIZE[picks.label] ?? 1, ...(picks.label === 'Heat transfer' && light ? { ink: '#1b1b19' } : {}) });
  if (brand && picks.logo && picks.logo !== NO_LOGO) on.push({ src: `${STUDIO}/logo/${slug(picks.logo)}.webp`, place: picks.place, ...(under && ONE_INK.includes(picks.logo) ? { ink: '#1b1b19' } : {}) });
  if (SEWN.includes(p.key)) { const { logo, label, ...plain } = picks; return { spin, colour: chip, sewn: { picks: brand ? picks : plain, colour: chip, metal: metalOf(picks.metal) } }; }
  return { spin, sx, sy, ...dye, trim, metal, shine: shineOf(spin, picks.fabric), second, on };
}

/** How it works' demo: a piece in one of its four fabrics, as the swatches there look. Its logo and label go on with the sample. */
const DEMO: Record<string, [colour: string, fabric: string]> = { denim: ['Stone wash', 'Rigid denim'], fleece: ['Grey', 'Heavyweight fleece'], jersey: ['Bone', 'Jersey'], twill: ['Olive', 'Cotton twill'] };
export function demoCloth(key: string, fab: string, brand: boolean, sketch: boolean): Cloth {
  const p = SAMPLE_PIECES.find((x) => x.key === key)!, [colour, fabric] = DEMO[fab];
  return { ...clothOf(p, { ...firstOf(p), fabric }, colour, brand), sketch };
}

// ---- pictures ----

/** A piece on its own, cut out: small for a card, large for the stage before it can turn, or as a pencil sketch. */
export const stillOf = (key: string, as: '' | 'large' | 'sketch' = '') => `${STUDIO}/piece/${key}${as && `-${as[0]}`}.webp`;
/** A piece's own cutting pattern (How it works). */
export const patternOf = (key: string) => `${STUDIO}/pattern/${key}.svg`;
/** The questions whose options have a photo, and what their photos are filed under. */
const PICTURED: Record<string, string> = { fabric: 'fabric', finish: 'fabric', wash: 'fabric', metal: 'trim-metal', zip: 'trim-zip', cord: 'trim-cord', label: 'trim-label', logo: 'trim-logo' };
const NO_PHOTO = [UNSURE, OWN_COLOUR, 'No cord', NO_LOGO];
/** The small photo of an option, or of a denim's wash (question `wash`); none where there is nothing to photograph. */
export const photoOf = (k: string, v: string) => {
  // a vintage or an acid wash looks another way on a knit than on denim
  const kind = k === 'finish' && / wash$/.test(v) ? 'fabric-knit' : PICTURED[k];
  return kind && !NO_PHOTO.includes(v) ? `${STUDIO}/pick/${kind}-${slug(v)}.webp` : '';
};

// ---- the steps ----

/**
 * The steps, on the three parts: Design (the product, its fit, your logo and label), Build (fabric and colour,
 * trims, details, quantity), Launch (how it is packed and where it sells, photos and ads). `ask` is the step's
 * questions about the piece.
 */
export const STEPS: readonly { part: number; k: string; q: string; ask?: AskStep }[] = [
  { part: 0, k: 'product', q: 'What are we making?' },
  { part: 0, k: 'fit', q: 'The fit', ask: 'fit' },
  { part: 0, k: 'logo', q: 'Your logo + label', ask: 'logo' },
  { part: 1, k: 'fabric', q: 'Fabric + colour', ask: 'fabric' },
  { part: 1, k: 'trims', q: 'Trims', ask: 'trims' },
  { part: 1, k: 'details', q: 'Details', ask: 'details' },
  { part: 1, k: 'qty', q: 'How many', ask: 'qty' },
  { part: 2, k: 'ship', q: 'Packing + delivery' },
  { part: 2, k: 'also', q: 'Launch it' },
];

export const PIECES = SAMPLE_PIECES;
export { samplePiece };

/** The page's words, and its scripts': English, or its Arabic, with {blanks} filled. */
type Words = (s: string, vars?: Record<string, string | number>) => string;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** A step's heading: its place in the count (or the way back to the sheet, once every step is answered) and its question. */
export function stepHead(i: number, t: Words, answered = false) {
  const st = STEPS[i];
  const place = answered ? `<button type="button" class="linkline" data-sheet>${esc(t('Back to the sheet'))}</button>` : `<span class="mono dim">${esc(t('Step {i} of {n}', { i: i + 1, n: STEPS.length }))}</span>`;
  return `<div class="dys-h"><span class="mono">${pad(i + 1)} / ${esc(t(ARCS[st.part].n))}</span>${place}</div><h2 class="camp" id="dysQ">${esc(t(st.q))}</h2>`;
}

/** The first step's answers: every piece, with its minimum. The page is built with it, so it is there before any script. */
export const piecesHtml = (t: Words, on: SamplePiece = PIECES[0]) => `<div class="dys-pieces" role="group" aria-labelledby="dysQ">${PIECES.map((q, i) => `<button type="button" class="dys-pc" data-piece="${q.key}" aria-pressed="${q === on}"><img src="${stillOf(q.key)}" width="200" height="240" alt="" decoding="async"${i > 7 ? ' loading="lazy"' : ''}><b>${esc(t(q.n))}</b><span class="mono dim">${esc(t(q.perColour ? 'From {n} / colour' : 'From {n} pcs', { n: q.min }))}</span></button>`).join('')}
        <a class="dys-pc dys-other" href="${waLink('قطعة مش موجودة في Design your sample')}" target="_blank" rel="noopener"><span class="plus" aria-hidden="true"></span><b>${esc(t('Something else'))}</b><span class="mono dim">${esc(t('Ask on WhatsApp'))}</span></a></div>`;
