// Design your sample: the drawings. Each piece (its options are in supabase/functions/_shared/sample.ts, which the
// server checks too) is drawn as a technical flat, front and back, in a 200 × 220 box: an outline, its seams and
// stitches, its rib bands, its zip, buttons and metal. The same outline is inflated into the 3D piece
// (scripts/pages/builder-3d.ts). A line or a dot with `when` shows only while an option that has it is picked (SHOWS).
import { SAMPLE_PIECES, NO_LOGO, isAsked, questionsOf, samplePiece, type AskStep, type SamplePiece } from '../../supabase/functions/_shared/sample';
import { ARCS, pad, waLink } from './site';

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

/** `open` is the inside of the piece seen through its neck or collar; `rib2` a contrast band. */
export type LineKind = 'seam' | 'stitch' | 'fill' | 'open' | 'rib' | 'rib2' | 'cord' | 'zip' | 'fray';
/** `sewn` marks what a sewn 3D garment has of its own (a real seam, a belt loop, a button), so it is not painted on it too. */
export type Line = { d: string; k: LineKind; when?: string; /** stroke width, for a cord */ w?: number; sewn?: boolean };
export type Dot = { x: number; y: number; r: number; k: 'metal' | 'cord' | 'eyelet' | 'button'; when?: string; sewn?: boolean };
export type Measure = { d: string; t: string; x: number; y: number; v?: boolean };
/** Where the logo sits and how wide it is. */
type Spot = [x: number, y: number, w: number];

export type Garment = {
  outline: string;
  /** Closed shapes an option adds to the outline (a stand collar). */
  adds?: { d: string; when: string }[];
  lines: Line[];
  dots: Dot[];
  /** The back view's own lines; the rib bands show on both. */
  back: Line[];
  measures: Measure[];
  /** Where the logo goes, by place: on the front, and on the back. */
  logo: Record<string, Spot>;
  logoBack?: Record<string, Spot>;
  /** Where the brand's label sits, on the front or the back. */
  label: { x: number; y: number; back?: boolean };
  pants?: boolean;
};

const DOT = (x: number, y: number, r: number, k: Dot['k'], when?: string): Dot[] => [{ x, y, r, k, when }, { x: 200 - x, y, r, k, when }];
/** Dots a sewn garment has of its own. */
const sewn = (dots: Dot[]): Dot[] => dots.map((d) => ({ ...d, sewn: true }));
const COLUMN = (ys: number[], r: number, k: Dot['k'], when?: string): Dot[] => ys.map((y) => ({ x: 100, y, r, k, when }));
/** A drawcord hanging from both sides of the front: flat, waxed or round, and its tips. */
const cords = (x0: number, y0: number, x1: number, y1: number): { lines: Line[]; dots: Dot[] } => {
  const d = both(`M${x0} ${y0}L${x1} ${y1}`);
  return {
    lines: [{ d, k: 'cord', when: 'flat', w: 3 }, { d, k: 'cord', when: 'round' }, { d, k: 'cord', when: 'waxed', w: 1.1 }, { d: both(`M${x1} ${y1 - 2}L${x1 + 0.4} ${y1 + 5}`), k: 'zip', when: 'mtips', w: 2.6 }],
    dots: [...DOT(x1, y1 + 2, 2.4, 'cord', 'knots'), ...DOT(x1 + 0.2, y1 + 3, 1.8, 'button', 'ptips')],
  };
};

const HOOD: P[] = [[100, 4], [117, 7, 6], [128, 18, 6], [131, 34, 4], [158, 44, 5], [178, 96, 6], [186, 176, 2], [188, 196, 2], [166, 198, 2], [165, 178, 2], [152, 98, 7], [153, 186], [153, 206, 2], [100, 206]];
const TEE: P[] = [[100, 23], [112, 24], [121, 26, 3], [157, 37, 4], [184, 75, 4], [162, 89, 3], [151, 83, 6], [152, 206, 3], [100, 206]];
const CREW: P[] = [[100, 24], [112, 25], [122, 27, 3], [158, 42, 5], [178, 96, 6], [186, 176, 2], [188, 196, 2], [166, 198, 2], [165, 178, 2], [152, 98, 7], [153, 186], [153, 206, 2], [100, 206]];
const JACKET: P[] = [[100, 16], [118, 18, 4], [129, 27, 3], [160, 40, 5], [181, 96, 6], [188, 180, 2], [189, 198, 2], [168, 200, 2], [167, 182, 2], [155, 98, 7], [156, 200, 3], [100, 200]];

const TOP_MEASURES = (chest: number, x1: number, sleeve: string): Measure[] => [
  { d: `M${200 - x1} ${chest}L${x1} ${chest}`, t: 'Chest', x: 100, y: chest - 4 },
  { d: 'M198 26L198 204', t: 'Length', x: 202, y: 118, v: true },
  { d: sleeve, t: 'Sleeve', x: 190, y: 88 },
];
const SHORT_MEASURES: Measure[] = [
  { d: 'M49 112L151 112', t: 'Chest', x: 100, y: 108 },
  { d: 'M196 23L196 206', t: 'Length', x: 200, y: 118, v: true },
  { d: 'M162 31L189 69', t: 'Sleeve', x: 184, y: 44 },
];

/** A round neck's rib: the band between the opening and its seam; and the inside seen above it. */
const neck = (x: number, dip: number, band: number, when?: string): Line[] => {
  const a = 100 - x, b = 100 + x, w = band * 0.55;
  return [
    { d: `M${a} 26Q100 21 ${b} 26Q100 ${26 + dip * 2} ${a} 26Z`, k: 'open', when },
    { d: `M${a} 26Q100 ${26 + dip * 2} ${b} 26L${b + w} ${26 + w * 0.35}Q100 ${26 + (dip + band) * 2} ${a - w} ${26 + w * 0.35}Z`, k: 'rib', when },
  ];
};
const VNECK: Line[] = [
  { d: 'M81 26Q100 21 119 26L100 56Z', k: 'open', when: 'vneck' },
  { d: 'M81 26L100 56L119 26L123 27.4L100 64L77 27.4Z', k: 'rib', when: 'vneck' },
];
const MOCK = { d: 'M82 27L85 13Q100 17 115 13L118 27Q100 36 82 27Z', when: 'mock' };
const BACK_NECK: Line[] = [{ d: 'M78 26.8Q100 35 122 26.8', k: 'seam' }];

const HOODED: Line[] = [
  { d: 'M86 40C86 20 114 20 114 40Q100 58 86 40Z', k: 'open' },
  { d: 'M88.6 39.5C88.6 24 111.4 24 111.4 39.5Q100 53 88.6 39.5Z', k: 'rib2', when: 'liner' },
  { d: 'M83.500 40.500C83.500 16.5 116.5 16.5 116.5 40.5', k: 'stitch', when: 'double' },
  { d: 'M100 4L100 22', k: 'seam' },
  { d: both('M158 44Q147 72 152 98'), k: 'seam' },
  { d: 'M47 186L153 186L153 206L47 206Z', k: 'rib' },
  { d: both('M165 178L186 176L188 196L166 198Z'), k: 'rib' },
];
const HOOD_BACK: Line[] = [{ d: 'M100 4L100 46', k: 'seam' }, { d: 'M70 36Q100 58 130 36', k: 'seam' }, { d: both('M158 44Q147 72 152 98'), k: 'seam' }];
const SIDE_POCKETS: Line = { d: both('M147 128Q142 142 145 158'), k: 'seam', when: 'sides' };

const hoodCord = cords(107, 52, 109, 96), zipCord = cords(109, 51, 111, 90), waistCord = cords(104, 24, 107, 56), shortCord = cords(104, 54, 107, 84);
const TOP_LOGOS: Record<string, Spot> = { 'Left chest': [129, 84, 20], 'Centre chest': [100, 92, 58], Sleeve: [167, 116, 13], Hem: [134, 176, 14] };
const LEG_LOGOS: Record<string, Spot> = { 'Left thigh': [128, 72, 22], 'Side leg': [145, 118, 13], Hem: [128, 180, 14] };
/** Frayed yarns, light then heavy. */
const frays = (light: string, heavy: string): Line[] => [{ d: light, k: 'fray', when: 'worn' }, { d: heavy, k: 'fray', when: 'ripped' }];

export const GARMENTS: Record<string, Garment> = {
  jeans: {
    outline: outline([[100, 12], [149, 12, 1], [150, 26], [155, 66, 14], [151, 208, 1], [104, 208, 1], [101, 92, 3], [100, 92]]),
    lines: [
      { d: 'M51 26L149 26', k: 'seam', sewn: true },
      { d: 'M92 26L92 70Q92 84 100 88', k: 'stitch' },
      { d: both('M126 26Q130 47 153 51'), k: 'seam' }, { d: both('M123.6 26.4Q127.8 49.4 152.8 53.8'), k: 'stitch' },
      { d: both('M131 30L145 30L145 42L132 43'), k: 'stitch' },
      { d: both('M118 10L118 30M140 10L140 30'), k: 'seam', sewn: true },
      { d: 'M100 10L100 30', k: 'seam' },
      { d: both('M105 201L150.4 201'), k: 'stitch', when: 'hem' },
      { d: both('M103.8 190L151.8 190L151 208L104 208Z'), k: 'fill', when: 'turnup' },
      { d: both('M147 208L147.600 184'), k: 'seam', when: 'split' },
      { d: 'M148 96L154 98L153.500 126L147 126Z', k: 'seam', when: 'carpenter' },
      { d: 'M46 108L58 104M46 111L58 107', k: 'seam', when: 'carpenter' },
      ...frays('M118 112L132 112M120 116L130 116M66 130L78 130M68 133L76 133', 'M112 138L142 138M114 142L140 142M116 146L141 146M113 150L139 150M62 96L84 96M64 100L82 100M60 160L88 160M63 164L86 164'),
    ],
    dots: [{ x: 100, y: 19, r: 2.6, k: 'metal', sewn: true }, ...sewn(DOT(126.5, 28, 1.4, 'metal')), ...sewn(DOT(152, 50, 1.4, 'metal')), ...[36, 47, 58].map((y): Dot => ({ x: 96, y, r: 1.5, k: 'metal', when: 'bfly' }))],
    back: [
      { d: 'M51 26L149 26', k: 'seam', sewn: true }, { d: 'M100 26L100 92', k: 'seam', sewn: true }, { d: both('M151 40L100 56'), k: 'seam' }, { d: both('M151.500 43L100 59'), k: 'stitch' },
      { d: both('M111 64L141 62L142 90L127 97L112 91Z'), k: 'seam' }, { d: both('M111.300 68L141.200 66'), k: 'stitch' }, { d: both('M112.8 68L113.4 90L127 95L140.6 89L139.6 66'), k: 'stitch' },
      { d: both('M118 10L118 30M140 10L140 30'), k: 'seam', sewn: true }, { d: 'M100 10L100 30', k: 'seam', sewn: true },
    ],
    measures: [
      { d: 'M51 4L149 4', t: 'Waist', x: 100, y: 0 },
      { d: 'M109 98L113 202', t: 'Inseam', x: 126, y: 172 },
      { d: 'M104 216L151 216', t: 'Leg', x: 128, y: 226 },
    ],
    logo: LEG_LOGOS, logoBack: { 'Back pocket': [127, 80, 16] }, label: { x: 130, y: 19, back: true }, pants: true,
  },
  denimjacket: {
    outline: outline([[100, 16], [118, 18, 4], [129, 27, 3], [160, 40, 5], [181, 96, 6], [188, 180, 2], [189, 198, 2], [168, 200, 2], [167, 182, 2], [155, 98, 7], [153, 180], [154, 196, 2], [100, 196]]),
    lines: [
      { d: 'M84 24Q100 18 116 24L101 46L99 46Z', k: 'open' },
      { d: 'M92 24L103 40M100 22L106 32M88 26L99 43M108 23L97 40M113 26L101 44', k: 'stitch', when: 'quiltin' },
      { d: both('M100 25Q118 20 127 26L117 54L101 33Z'), k: 'fill' },
      { d: 'M95 44L95 196M105 44L105 196', k: 'stitch' },
      { d: both('M160 40Q150 70 155 98'), k: 'seam' },
      { d: both('M105 72L152 74'), k: 'seam' },
      { d: both('M112 73L143 74L143 85L127.5 93L112 85Z'), k: 'fill' },
      { d: both('M115 92L124 180'), k: 'seam' },
      { d: both('M140 90L133 180'), k: 'seam' },
      { d: 'M46.6 180L153.4 180', k: 'seam' },
      { d: both('M167 182L188 180'), k: 'seam' },
      ...frays('M120 150L134 150M122 154L131 154', 'M66 128L84 128M68 132L82 132M64 164L78 164M118 116L130 116M120 120L128 120M170 120L178 118M171 124L178 122'),
    ],
    dots: [...COLUMN([54, 79, 104, 129, 154, 188], 2.4, 'metal'), ...DOT(127.5, 87, 1.6, 'metal')],
    back: [
      { d: 'M74 26Q100 40 126 26L122 34Q100 48 78 34Z', k: 'rib' }, { d: both('M160 40Q150 70 155 98'), k: 'seam' }, { d: 'M48 74Q100 80 152 74', k: 'seam' },
      { d: both('M124 78L118 180'), k: 'seam' }, { d: 'M46.6 180L153.4 180', k: 'seam' }, { d: both('M167 182L188 180'), k: 'seam' },
    ],
    measures: TOP_MEASURES(122, 154, 'M165 36L194 172'),
    logo: { 'Left chest': [127.5, 80, 18], 'Centre chest': [100, 104, 58], Sleeve: [170, 116, 13], Hem: [138, 188, 13] }, logoBack: { Back: [100, 120, 62] }, label: { x: 100, y: 29 },
  },
  hoodie: {
    outline: outline(HOOD),
    lines: [
      ...HOODED,
      { d: 'M64 138L136 138Q140 160 146 182L54 182Q60 160 64 138Z', k: 'seam', when: 'kangaroo' },
      { d: 'M67 142L133 142', k: 'stitch', when: 'kangaroo' },
      { d: both('M104 138L136 138Q140 160 146 182L104 182Z'), k: 'seam', when: 'splitp' },
      { d: both('M107 142L133 142'), k: 'stitch', when: 'splitp' },
      SIDE_POCKETS,
      ...hoodCord.lines,
    ],
    dots: [...DOT(107, 51, 1.6, 'eyelet'), ...hoodCord.dots],
    back: HOOD_BACK, measures: TOP_MEASURES(120, 151, 'M163 40L194 172'),
    logo: { ...TOP_LOGOS, 'Centre chest': [100, 116, 58], 'Left chest': [130, 92, 20] }, logoBack: { Back: [100, 104, 64] }, label: { x: 100, y: 33 },
  },
  ziphoodie: {
    outline: outline(HOOD),
    lines: [
      ...HOODED,
      { d: both('M106 138L134 138Q139 160 145 182L106 182Z'), k: 'seam', when: 'splitp' },
      { d: both('M130 142L140.6 180'), k: 'stitch', when: 'splitp' },
      SIDE_POCKETS,
      { d: 'M96.500 50L96.500 206M103.500 50L103.500 206', k: 'stitch' },
      { d: 'M100 49L100 206', k: 'zip', when: 'fine', w: 1.7 }, { d: 'M100 49L100 206', k: 'zip', when: 'chunky', w: 3.4 },
      ...zipCord.lines.filter((l) => l.when !== 'mtips'),
    ],
    dots: [...DOT(109, 50, 1.6, 'eyelet'), { x: 100, y: 58, r: 2.6, k: 'metal' }, { x: 100, y: 200, r: 2.6, k: 'metal', when: 'twoway' }],
    back: HOOD_BACK, measures: TOP_MEASURES(120, 151, 'M163 40L194 172'),
    logo: { ...TOP_LOGOS, 'Left chest': [130, 92, 20] }, logoBack: { Back: [100, 104, 64] }, label: { x: 100, y: 33 },
  },
  sweatshirt: {
    outline: outline(CREW), adds: [MOCK],
    lines: [
      ...neck(20, 13, 5, 'crew'),
      { d: 'M90 50L100 65L110 50', k: 'rib', when: 'vee' },
      { d: both('M158 42Q147 72 152 98'), k: 'seam' },
      { d: 'M47 186L153 186L153 206L47 206Z', k: 'rib', when: 'ribhem' }, { d: 'M47 186L153 186L153 206L47 206Z', k: 'rib2', when: 'ribhem2' },
      { d: both('M165 178L186 176L188 196L166 198Z'), k: 'rib', when: 'tonal' }, { d: both('M165 178L186 176L188 196L166 198Z'), k: 'rib2', when: 'contrast' },
    ],
    dots: [], back: [...BACK_NECK, { d: both('M158 42Q147 72 152 98'), k: 'seam' }], measures: TOP_MEASURES(120, 151, 'M163 38L194 172'),
    logo: { ...TOP_LOGOS, 'Centre chest': [100, 98, 60] }, logoBack: { Back: [100, 96, 64] }, label: { x: 100, y: 31 },
  },
  tee: {
    outline: outline(TEE), adds: [MOCK],
    lines: [
      ...neck(19, 11, 3.4, 'crew'), ...neck(18, 11, 8, 'wide'), ...VNECK,
      { d: 'M81.500 26Q100 33 118.5 26', k: 'cord', when: 'tape', w: 2.4 },
      { d: both('M157 37Q146 60 151 83'), k: 'seam' },
      { d: both('M181.2 70.8L159.2 84.8'), k: 'stitch', when: 'hem' },
      { d: 'M48 199L152 199', k: 'stitch', when: 'hem' },
      { d: 'M122 78L142 78L142 100L122 100Z', k: 'seam', when: 'pocket' },
      { d: 'M122 81L142 81', k: 'stitch', when: 'pocket' },
    ],
    dots: [], back: [...BACK_NECK, { d: both('M157 37Q146 60 151 83'), k: 'seam' }, { d: 'M48 199L152 199', k: 'stitch', when: 'hem' }], measures: SHORT_MEASURES,
    logo: { ...TOP_LOGOS, 'Left chest': [131, 72, 18], 'Centre chest': [100, 90, 62], Sleeve: [167, 66, 13], Hem: [138, 190, 13] }, logoBack: { Back: [100, 88, 66] }, label: { x: 100, y: 30 },
  },
  polo: {
    outline: outline(TEE),
    lines: [
      { d: 'M88 24Q100 20 112 24L100 42Z', k: 'open' },
      { d: 'M95 42L95 86L105 86L105 42', k: 'seam' },
      { d: both('M100 40L112 22Q122 23 127 30L115 53Z'), k: 'fill' },
      { d: both('M157 37Q146 60 151 83'), k: 'seam' },
      { d: both('M184 75L162 89L158.4 83.6L180.4 69.4Z'), k: 'rib', when: 'cuffs' },
      { d: both('M181.2 70.8L159.2 84.8'), k: 'stitch', when: 'plain' },
      { d: 'M48 199L152 199', k: 'stitch' },
      { d: both('M151.8 190L146 206'), k: 'seam' },
    ],
    dots: [...COLUMN([52, 64, 76], 1.8, 'button', 'buttons'), ...COLUMN([52, 64, 76], 2.1, 'metal', 'snaps')],
    back: [{ d: 'M73 29Q100 42 127 29L122 36Q100 48 78 36Z', k: 'rib' }, { d: both('M157 37Q146 60 151 83'), k: 'seam' }, { d: 'M48 199L152 199', k: 'stitch' }],
    measures: SHORT_MEASURES,
    logo: { 'Left chest': [130, 78, 18], Sleeve: [167, 64, 13], Hem: [138, 190, 13] }, logoBack: { Back: [100, 88, 66] }, label: { x: 100, y: 28 },
  },
  tank: {
    outline: outline([[100, 38], [110, 34, 8], [114, 20, 1], [130, 22, 1], [131, 54, 16], [150, 84, 6], [151, 206, 3], [100, 206]]),
    lines: [
      { d: 'M86 21Q88 37 100 37.500Q112 37 114 21L115 24Q113 66 100 66Q87 66 85 24Z', k: 'open' },
      { d: 'M83 21L86 20.500Q88 64 100 64Q112 64 114 20.500L117 21Q115 69 100 69Q85 69 83 21Z', k: 'rib', when: 'tonal' }, { d: 'M83 21L86 20.500Q88 64 100 64Q112 64 114 20.500L117 21Q115 69 100 69Q85 69 83 21Z', k: 'rib2', when: 'contrast' },
      { d: both('M127 22L130 22Q130 68 150 84L148.500 87Q126 70 127 22Z'), k: 'rib', when: 'tonal' }, { d: both('M127 22L130 22Q130 68 150 84L148.500 87Q126 70 127 22Z'), k: 'rib2', when: 'contrast' },
      { d: 'M49 199L151 199', k: 'stitch', when: 'hem' },
    ],
    dots: [], back: [{ d: 'M86 24Q90 40 100 40Q110 40 114 24', k: 'seam' }, { d: both('M127 22Q126 70 148.5 87'), k: 'seam' }, { d: 'M49 199L151 199', k: 'stitch', when: 'hem' }],
    measures: [{ d: 'M50 112L150 112', t: 'Chest', x: 100, y: 108 }, { d: 'M172 20L172 206', t: 'Length', x: 176, y: 118, v: true }],
    logo: { 'Centre chest': [100, 94, 58], 'Left chest': [130, 92, 17], Hem: [138, 190, 13] }, logoBack: { Back: [100, 92, 60] }, label: { x: 100, y: 44 },
  },
  shirt: {
    outline: outline([[100, 20], [113, 18], [126, 25, 3], [158, 40, 5], [178, 96, 6], [186, 178, 2], [188, 196, 2], [168, 198, 2], [167, 180, 2], [153, 98, 7], [153, 186, 10], [138, 205, 14], [116, 199, 8], [100, 203]]),
    lines: [
      { d: 'M87 22Q100 17 113 22L101 40L99 40Z', k: 'open', when: 'classic' }, { d: 'M84 22Q100 16 116 22L100 62Z', k: 'open', when: 'camp' }, { d: 'M86 23Q100 17 114 23Q100 40 86 23Z', k: 'open', when: 'band' },
      { d: 'M95 46L95 201M105 46L105 201', k: 'stitch' },
      { d: both('M100 39L113 19L127 26L117 53Z'), k: 'fill', when: 'classic' },
      { d: both('M100 62L115 21L129 28L132 50L119 48L122 57Z'), k: 'fill', when: 'camp' },
      { d: 'M83 24L86 22Q100 41 114 22L117 24Q100 50 83 24Z', k: 'fill', when: 'band' },
      { d: both('M158 40Q148 70 153 98'), k: 'seam' },
      { d: both('M167 180L186 178'), k: 'seam' },
      { d: both('M172 180L171 160'), k: 'seam' },
      { d: 'M116 82L140 82L140 104L128 111L116 104Z', k: 'seam', when: 'pocket' }, { d: 'M116 87L140 87', k: 'stitch', when: 'pocket' },
      { d: both('M116 82L140 82L140 104L128 111L116 104Z'), k: 'seam', when: 'pockets' }, { d: both('M116 87L140 87'), k: 'stitch', when: 'pockets' },
    ],
    dots: [...COLUMN([70, 92, 114, 136, 158, 180], 1.8, 'button', 'buttons'), ...COLUMN([70, 92, 114, 136, 158, 180], 2.1, 'metal', 'snaps'), ...DOT(178, 188, 1.5, 'button', 'buttons'), ...DOT(178, 188, 1.7, 'metal', 'snaps')],
    back: [{ d: 'M73 26Q100 40 127 26L122 34Q100 47 78 34Z', k: 'rib' }, { d: 'M46 62Q100 68 154 62', k: 'seam' }, { d: 'M97 66L97 202M103 66L103 202', k: 'stitch' }, { d: both('M158 40Q148 70 153 98'), k: 'seam' }, { d: both('M167 180L186 178'), k: 'seam' }],
    measures: TOP_MEASURES(122, 152, 'M163 36L192 172'),
    logo: { 'Left chest': [128, 74, 18], Sleeve: [168, 116, 13], Hem: [134, 186, 13] }, logoBack: { Back: [100, 104, 62] }, label: { x: 100, y: 27 },
  },
  sweatpants: {
    outline: outline([[100, 14], [146, 14, 2], [148, 32, 2], [153, 70, 12], [150, 120], [139, 186], [140, 206, 2], [108, 206, 2], [108, 186], [101, 86, 3], [100, 86]]),
    lines: [
      { d: 'M52 14L148 14L148 32L52 32Z', k: 'rib' },
      { d: 'M100 32L100 86', k: 'seam' },
      { d: both('M148 40Q134 52 141 74'), k: 'seam' },
      { d: both('M108 186L139 186L140 206L108 206Z'), k: 'rib', when: 'cuff' },
      { d: both('M108 199L139.6 199'), k: 'stitch', when: 'open' },
      { d: both('M108 194L139.4 194L140 206L108 206Z'), k: 'rib', when: 'toggle' },
      ...waistCord.lines,
    ],
    dots: [...waistCord.dots, ...DOT(140, 200, 2.6, 'cord', 'toggle')],
    back: [{ d: 'M100 32L100 86', k: 'seam' }, { d: 'M112 54L138 54L138 80L112 80Z', k: 'seam' }, { d: 'M112 58L138 58', k: 'stitch' }],
    measures: [
      { d: 'M52 6L148 6', t: 'Waist', x: 100, y: 2 },
      { d: 'M110 90L117 200', t: 'Inseam', x: 128, y: 160 },
      { d: 'M164 14L164 206', t: 'Length', x: 168, y: 110, v: true },
    ],
    logo: { ...LEG_LOGOS, 'Left thigh': [128, 80, 22], 'Side leg': [143, 122, 13], Hem: [124, 178, 13] }, logoBack: { 'Back pocket': [125, 69, 15] }, label: { x: 100, y: 23, back: true }, pants: true,
  },
  shorts: {
    outline: outline([[100, 42], [146, 42, 2], [148, 60, 2], [157, 102, 14], [162, 168, 2], [108, 174, 2], [101, 116, 3], [100, 116]]),
    lines: [
      { d: 'M52 42L148 42L148 60L52 60Z', k: 'rib' },
      { d: 'M100 60L100 116', k: 'seam' },
      { d: both('M149 68Q136 80 143 104'), k: 'seam' },
      { d: both('M108.5 167L161.6 161'), k: 'stitch', when: 'hem' },
      ...shortCord.lines,
    ],
    dots: shortCord.dots,
    back: [{ d: 'M100 60L100 116', k: 'seam' }, { d: 'M112 78L140 78L140 106L112 106Z', k: 'seam' }, { d: 'M112 82L140 82', k: 'stitch' }],
    measures: [
      { d: 'M52 34L148 34', t: 'Waist', x: 100, y: 30 },
      { d: 'M106 122L111 172', t: 'Inseam', x: 122, y: 156 },
      { d: 'M178 42L178 168', t: 'Length', x: 182, y: 106, v: true },
    ],
    logo: { 'Left thigh': [130, 122, 22], 'Side leg': [150, 134, 12], Hem: [140, 154, 13] }, logoBack: { 'Back pocket': [126, 94, 15] }, label: { x: 100, y: 51, back: true }, pants: true,
  },
  trousers: {
    outline: outline([[100, 12], [145, 12, 1], [146, 27], [152, 64, 14], [147, 208, 1], [106, 208, 1], [101, 92, 3], [100, 92]]),
    lines: [
      { d: 'M54 27L146 27', k: 'seam' },
      { d: 'M93 27L93 72Q93 84 100 88', k: 'stitch' },
      { d: 'M100 27L100 90', k: 'seam' },
      { d: both('M137 27L150 60'), k: 'seam' },
      { d: both('M122 27L121 58M130 27L129 50'), k: 'seam', when: 'pleat' },
      { d: both('M126 62L126.5 207'), k: 'stitch' },
      { d: both('M118 10L118 30'), k: 'seam' },
      { d: both('M106 192L147.500 192L147 208L106 208Z'), k: 'fill', when: 'turnup' },
    ],
    dots: [{ x: 100, y: 19, r: 2.2, k: 'button', when: 'button' }],
    back: [{ d: 'M54 27L146 27', k: 'seam' }, { d: 'M100 27L100 92', k: 'seam' }, { d: both('M112 58L138 57M112 61L138 60'), k: 'seam' }, { d: both('M126 72L126.5 207'), k: 'stitch' }, { d: both('M124 27L124.500 46'), k: 'seam' }],
    measures: [
      { d: 'M55 4L145 4', t: 'Waist', x: 100, y: 0 },
      { d: 'M108 98L112 202', t: 'Inseam', x: 124, y: 172 },
      { d: 'M106 216L147 216', t: 'Leg', x: 127, y: 226 },
    ],
    logo: { ...LEG_LOGOS, 'Side leg': [144, 116, 12] }, logoBack: { 'Back pocket': [125, 68, 15] }, label: { x: 100, y: 19, back: true }, pants: true,
  },
  cargo: {
    outline: outline([[100, 12], [146, 12, 1], [147, 27], [157, 66, 14], [153, 208, 1], [105, 208, 1], [101, 94, 3], [100, 94]]),
    lines: [
      { d: 'M53 27L147 27', k: 'seam' },
      { d: 'M93 27L93 72Q93 84 100 90', k: 'stitch' },
      { d: 'M100 27L100 92', k: 'seam' },
      { d: both('M134 27L153 56'), k: 'seam' },
      { d: both('M118 10L118 30M138 10L138 30'), k: 'seam' },
      { d: both('M129 98L154.500 97L154 134L129 135Z'), k: 'seam' }, { d: both('M128 97L155 96L155 108L128 109Z'), k: 'fill' }, { d: both('M141.500 109L141.500 135'), k: 'stitch' },
      { d: both('M129 152L151 151L150.500 180L129 181Z'), k: 'seam', when: 'four' }, { d: both('M128 151L152 150L152 160L128 161Z'), k: 'fill', when: 'four' },
      { d: both('M105 201L153.200 201'), k: 'stitch', when: 'open' },
      { d: both('M105 196L153.400 196L153 208L105 208Z'), k: 'rib', when: 'toggle' },
    ],
    dots: [{ x: 100, y: 19, r: 2.4, k: 'metal' }, ...DOT(133, 104, 1.5, 'metal'), ...DOT(150, 103, 1.5, 'metal'), ...DOT(140, 156, 1.5, 'metal', 'four'), ...DOT(152, 202, 2.6, 'cord', 'toggle')],
    back: [{ d: 'M53 27L147 27', k: 'seam' }, { d: 'M100 27L100 94', k: 'seam' }, { d: both('M111 58L140 57L140 86L111 87Z'), k: 'seam' }, { d: both('M110 57L141 56L141 66L110 67Z'), k: 'fill' }, { d: both('M150 97L154.500 97L154 134L150 134'), k: 'seam' }],
    measures: [
      { d: 'M54 4L146 4', t: 'Waist', x: 100, y: 0 },
      { d: 'M108 100L112 202', t: 'Inseam', x: 120, y: 190 },
      { d: 'M105 216L153 216', t: 'Leg', x: 129, y: 226 },
    ],
    logo: { 'Left thigh': [124, 80, 20], 'Side leg': [141.5, 122, 13], Hem: [128, 190, 13] }, logoBack: { 'Back pocket': [125.5, 76, 15] }, label: { x: 100, y: 19, back: true }, pants: true,
  },
  jacket: {
    outline: outline(JACKET), adds: [{ d: 'M80 27L85 9Q100 13 115 9L120 27Q100 38 80 27Z', when: 'stand' }],
    lines: [
      // the neck and what closes it, by style
      { d: 'M85 23Q100 17 115 23L101 44L99 44Z', k: 'open', when: 'collar' }, { d: both('M100 25Q118 20 127 26L117 54L101 32Z'), k: 'fill', when: 'collar' },
      { d: 'M83 24Q100 18 117 24Q100 48 83 24Z', k: 'open', when: 'ribs' }, { d: 'M83 24Q100 48 117 24L124 26Q100 62 76 26Z', k: 'rib', when: 'ribs' },
      { d: 'M85 11Q100 15 115 11', k: 'stitch', when: 'stand' }, { d: 'M80 27Q100 38 120 27', k: 'seam', when: 'stand' },
      { d: 'M95 46L95 200M105 46L105 200', k: 'stitch', when: 'placket' },
      { d: 'M96.500 40L96.500 200M103.500 40L103.500 200', k: 'stitch', when: 'zipped' }, { d: 'M100 40L100 200', k: 'zip', when: 'zipped', w: 2.4 },
      { d: both('M160 40Q150 70 155 98'), k: 'seam' },
      { d: 'M44 188L156 188', k: 'seam', when: 'hemmed' }, { d: both('M167 182L188 180'), k: 'seam', when: 'hemmed' },
      { d: 'M44 184L156 184L156 200L44 200Z', k: 'rib', when: 'ribs' }, { d: both('M167 180L188 178L189 198L168 200Z'), k: 'rib', when: 'ribs' },
      { d: 'M44 190L156 190M44 194L156 194', k: 'cord', when: 'stripes', w: 1.3 }, { d: both('M167.400 187L188.400 185M167.700 191L188.700 189'), k: 'cord', when: 'stripes', w: 1.3 },
      { d: both('M116 78L144 78L144 110L116 110Z'), k: 'seam', when: 'chest' }, { d: both('M115 76L145 76L145 88L115 88Z'), k: 'fill', when: 'chest' },
      { d: both('M134 132L146 164M137 131L149 163'), k: 'seam', when: 'welt' },
      { d: 'M46 70Q73 78 100 70Q127 78 154 70', k: 'seam', when: 'storm' }, { d: 'M44 192L156 192', k: 'stitch', when: 'storm' },
      { d: 'M46 66Q100 74 154 66M45.500 90Q100 98 154.5 90M45 114Q100 122 155 114M45 138Q100 146 155 138M45 162Q100 170 155 162', k: 'seam', when: 'quilt' },
      { d: both('M156 64Q164 64 169 58M157 86Q168 86 176 80M158 110Q172 110 182 104M160 134Q174 134 184.5 128M163 158Q176 158 186.5 152'), k: 'seam', when: 'quilt' },
    ],
    dots: [
      ...COLUMN([60, 88, 116, 144, 172], 2.4, 'metal', 'snaps'), ...COLUMN([60, 88, 116, 144, 172], 2.2, 'button', 'buttons'),
      { x: 100, y: 48, r: 2.8, k: 'metal', when: 'zipped' }, { x: 100, y: 196, r: 2.6, k: 'metal', when: 'twoway' }, ...DOT(130, 82, 1.6, 'metal', 'chest'),
    ],
    back: [
      { d: 'M73 26Q100 40 127 26L122 35Q100 48 78 35Z', k: 'rib', when: 'collar' }, { d: 'M76 26Q100 38 124 26', k: 'seam', when: 'ribs' }, { d: 'M80 27Q100 34 120 27', k: 'seam', when: 'stand' },
      { d: both('M160 40Q150 70 155 98'), k: 'seam' }, { d: 'M44 188L156 188', k: 'seam', when: 'hemmed' }, { d: 'M46 74Q100 84 154 74', k: 'seam', when: 'storm' },
      { d: 'M46 66Q100 74 154 66M45.500 90Q100 98 154.5 90M45 114Q100 122 155 114M45 138Q100 146 155 138M45 162Q100 170 155 162', k: 'seam', when: 'quilt' },
    ],
    measures: TOP_MEASURES(126, 154, 'M165 36L194 172'),
    logo: { 'Left chest': [130, 98, 20], 'Centre chest': [100, 108, 58], Sleeve: [170, 118, 13], Hem: [136, 178, 13] }, logoBack: { Back: [100, 110, 64] }, label: { x: 100, y: 29 },
  },
};

/** What an answer adds to the drawing: the `when` of the lines, dots and shapes it shows. */
const SHOWS: Record<string, string[]> = {
  'Flat cord': ['flat'], 'Round cord': ['round'], 'Waxed cord': ['waxed'], 'Metal tips': ['mtips'], 'Plastic tips': ['ptips'], Knotted: ['knots'],
  'Clean hem': ['hem'], Cuffed: ['turnup'], 'Split hem': ['hem', 'split'], 'Rib hem': ['ribhem'], Carpenter: ['carpenter'], 'Button fly': ['bfly'], Light: ['worn'], Heavy: ['worn', 'ripped'],
  'Quilted lining': ['quiltin'], 'Double hood': ['double'], 'Contrast lining': ['liner'],
  'Kangaroo pocket': ['kangaroo'], 'Split pocket': ['splitp'], 'Side pockets': ['sides'], 'Chest pocket': ['pocket'], 'Two pockets': ['pockets'], 'Four pockets': ['four'],
  'Metal zip': ['fine', 'zipped'], 'Coil zip': ['fine'], 'Chunky zip': ['chunky'], 'Two-way zip': ['fine', 'twoway', 'zipped'],
  'Crew neck': ['crew'], 'Wide rib': ['wide'], 'V-neck': ['vneck'], 'V insert': ['crew', 'vee'], 'Mock neck': ['mock'], 'Contrast tape': ['tape'],
  'Tonal rib': ['tonal'], 'Contrast rib': ['contrast'], 'Tonal binding': ['tonal'], 'Contrast binding': ['contrast'],
  'Rib cuffs': ['cuffs'], 'Plain cuffs': ['plain'], 'Rib cuff': ['cuff'], 'Open hem': ['open'], 'Elastic + toggle': ['toggle'],
  'Tonal buttons': ['buttons'], 'Contrast buttons': ['buttons'], 'Metal snaps': ['snaps'], Snaps: ['snaps', 'placket'], Buttons: ['buttons', 'placket'], 'Button + zip': ['button'], Pleated: ['pleat'],
  'Classic collar': ['classic'], 'Camp collar': ['camp'], 'Band collar': ['band'],
  'Work jacket': ['collar', 'chest', 'hemmed'], 'Coach jacket': ['collar', 'welt', 'hemmed'], Bomber: ['ribs', 'welt'], Varsity: ['ribs', 'welt', 'stripes'],
  Windbreaker: ['stand', 'storm', 'welt'], Puffer: ['stand', 'quilt', 'welt'], Overshirt: ['collar', 'chest'],
};
/** How each jacket usually closes: picked with its style until the brand picks a closing of its own. */
export const STYLE_CLOSING: Record<string, string> = {
  'Work jacket': 'Snaps', 'Coach jacket': 'Snaps', Bomber: 'Metal zip', Varsity: 'Snaps', Windbreaker: 'Two-way zip', Puffer: 'Metal zip', Overshirt: 'Buttons',
};

/** A fit reshapes the flat: wider (sx), shorter from the top (sy), flared toward the hem or cut higher at the waist. */
export type Fit = { sx?: number; sy?: number; flare?: number; rise?: number };
const TOP_FITS: Record<string, Fit> = { Oversized: { sx: 1.12 }, Boxy: { sx: 1.1, sy: 0.9 }, Cropped: { sy: 0.84 }, Slim: { sx: 0.93 } };
const LEG_FITS: Record<string, Fit> = {
  Slim: { sx: 0.95, flare: -0.1 }, Skinny: { sx: 0.92, flare: -0.26 }, Tapered: { flare: -0.2 }, Relaxed: { sx: 1.06, flare: 0.1 },
  Wide: { sx: 1.04, flare: 0.3 }, Baggy: { sx: 1.1, flare: 0.22 }, Bootcut: { flare: 0.12 }, Flare: { sx: 0.96, flare: 0.42 }, Carpenter: { sx: 1.05, flare: 0.12 },
};
const RISES: Record<string, number> = { 'High rise': -8, 'Low rise': 9 };
export const fitOf = (p: SamplePiece, picks: Picks): Fit =>
  GARMENTS[p.key].pants ? { ...LEG_FITS[picks.fit], rise: RISES[picks.rise] } : TOP_FITS[picks.fit] ?? {};

export function warp(d: string, fit: Fit, pants: boolean): string {
  return d.replace(/(-?\d+\.?\d*)[ ,]+(-?\d+\.?\d*)/g, (_, xs, ys) => {
    const [x, y] = warpPoint(+xs, +ys, fit, pants);
    return `${+x.toFixed(1)} ${+y.toFixed(1)}`;
  });
}

export function warpPoint(x: number, y: number, { sx = 1, sy = 1, flare = 0, rise = 0 }: Fit, pants: boolean): [number, number] {
  if (!pants) return [100 + (x - 100) * sx, 4 + (y - 4) * sy];
  const t = Math.min(1, Math.max(0, (y - 70) / 140)), up = Math.min(1, Math.max(0, (72 - y) / 44));
  return [100 + (x - 100) * sx * (1 + flare * t), y + rise * up];
}

/** The weave a fabric is drawn in; one the brand has not settled on wears the piece's usual fabric. */
export type Weave = 'denim' | 'fleece' | 'terry' | 'jersey' | 'pique' | 'plain' | 'twill' | 'linen' | 'nylon' | 'leather';
const WEAVES: Record<string, Weave> = {
  'Rigid denim': 'denim', 'Stretch denim': 'denim', 'Heavyweight fleece': 'fleece', 'French terry': 'terry', Jersey: 'jersey', 'Heavy jersey': 'jersey',
  Pique: 'pique', 'Cotton poplin': 'plain', 'Cotton twill': 'twill', Linen: 'linen', Nylon: 'nylon', Leather: 'leather',
};
export const weaveOf = (p: SamplePiece, fabric: string): Weave => WEAVES[fabric] ?? WEAVES[p.ask.fabric[0].opts[0]];

const HEX: Record<string, string> = {
  Black: '#1d1d1b', White: '#efebe3', Bone: '#e3dccf', Grey: '#8e8c86', Charcoal: '#3c3c38', Navy: '#1f2a44', Olive: '#5d5f45', Brown: '#5b4333', Burgundy: '#5a1f2a', Sand: '#c2ae8d',
  Raw: '#24365a', 'Dark rinse': '#1b2740', 'Stone wash': '#4b6890', 'Vintage wash': '#6d84a0', 'Light wash': '#8ea5c3', 'Bleach wash': '#b9c7d8', 'Acid wash': '#7d95b4', 'Washed black': '#45474b', Ecru: '#ddd2bd',
};
/** A colour as drawn; the brand's own Pantone is not known here, so the piece stays a plain grey. */
export const hexOf = (colour: string) => HEX[colour] ?? '#6f6d66';
/** The colour is light, so what is drawn on it turns dark. */
export const isLight = (hex: string) => { const n = parseInt(hex.slice(1), 16); return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 150; };

const METAL: Record<string, string> = {
  Silver: '#c9c9c4', 'Matte silver': '#a7a8a5', Gunmetal: '#5a5c60', Black: '#2b2b2d', Brass: '#b8924a', 'Antique brass': '#7d6437', Copper: '#a9683f', Gold: '#cda349',
};
/** The metal of a piece's buttons, snaps, zip and tips: silver where it is not asked. */
export const metalOf = (metal?: string) => METAL[metal ?? ''] ?? METAL.Silver;
/** Buttons in a contrast colour, or near the piece's own. */
const buttonOf = (picks: Picks) => (picks.buttons === 'Contrast buttons' ? '#e8e2d8' : '#8b867b');

/** The answers about a piece, by question. */
export type Picks = Record<string, string>;
/** A piece as it opens: the first option of each question. */
export const firstOf = (p: SamplePiece): Picks => {
  const picks: Picks = {};
  for (const q of questionsOf(p)) if (isAsked(q, picks)) picks[q.k] = q.opts[0];
  return picks;
};

/** The logo is on the back, so the piece turns round to show it. */
export const onBack = (p: SamplePiece, picks: Picks) => !!picks.place && picks.logo !== NO_LOGO && !!GARMENTS[p.key].logoBack?.[picks.place];

/** One side of a garment as picked: its parts already in its fit, its logo and its label. */
export function side(p: SamplePiece, picks: Picks, back = false) {
  const g = GARMENTS[p.key], fit = fitOf(p, picks), pants = !!g.pants, on = new Set(Object.values(picks).flatMap((v) => SHOWS[v] ?? []));
  // a contrast rib is on the hem too, unless the hem is raw
  if (on.has('ribhem') && on.has('contrast')) { on.delete('ribhem'); on.add('ribhem2'); }
  const at = (x: number, y: number) => warpPoint(x, y, fit, pants), shown = (o: { when?: string }) => !o.when || on.has(o.when);
  const spot = picks.logo && picks.logo !== NO_LOGO ? (back ? g.logoBack : g.logo)?.[picks.place] : undefined;
  const lines = back ? [...g.back, ...g.lines.filter((l) => l.k === 'rib' || l.k === 'rib2').filter((l) => isBand(l.d))] : g.lines;
  return {
    fit, at,
    outline: [g.outline, ...(g.adds ?? []).filter(shown).map((a) => a.d)].map((d) => warp(d, fit, pants)).join(''),
    lines: lines.filter(shown).map((l) => ({ ...l, d: warp(l.d, fit, pants) })),
    dots: back ? [] : g.dots.filter(shown).map((d) => { const [x, y] = at(d.x, d.y); return { ...d, x, y }; }),
    logo: spot ? { x: at(spot[0], spot[1])[0], y: at(spot[0], spot[1])[1], w: spot[2], how: picks.logo } : null,
    label: !!g.label.back === back ? at(g.label.x, g.label.y) : null,
    metal: metalOf(picks.metal), button: buttonOf(picks),
  };
}
/** Both sides in the regular fit, with all else as picked: what a sewn 3D garment, which is fitted itself, is painted with. */
export const plainSides = (p: SamplePiece, picks: Picks): [ReturnType<typeof side>, ReturnType<typeof side>] => {
  const plain = { ...picks, fit: '', rise: '', shape: picks.fit };
  return [side(p, plain), side(p, plain, true)];
};
/** A rib band that goes all the way round (a hem, a cuff, a waistband), so it shows on the back too; a neck's does not. */
const isBand = (d: string) => !/Q/.test(d);

/**
 * The steps, on the three parts: Design (the product, its fit, your logo and label), Build (fabric and colour,
 * trims, details, quantity), Launch (how it is packed and where it sells, photos and ads). `view` is how the piece
 * shows at that step; `ask` is the step's questions about the piece.
 */
export const STEPS: readonly { part: number; k: string; q: string; view: View; ask?: AskStep }[] = [
  { part: 0, k: 'product', q: 'What are we making?', view: 'sketch' },
  { part: 0, k: 'fit', q: 'The fit', view: 'flat', ask: 'fit' },
  { part: 0, k: 'logo', q: 'Your logo + label', view: 'flat', ask: 'logo' },
  { part: 1, k: 'fabric', q: 'Fabric + colour', view: '3d', ask: 'fabric' },
  { part: 1, k: 'trims', q: 'Trims', view: '3d', ask: 'trims' },
  { part: 1, k: 'details', q: 'Details', view: '3d', ask: 'details' },
  { part: 1, k: 'qty', q: 'How many', view: '3d', ask: 'qty' },
  { part: 2, k: 'ship', q: 'Packing + delivery', view: 'photo' },
  { part: 2, k: 'also', q: 'Launch it', view: 'photo' },
];
export type View = 'sketch' | 'flat' | '3d' | 'photo';

export const PIECES = SAMPLE_PIECES;
export { samplePiece };

/**
 * The flat as SVG markup: outline, lines, dots, the logo and the label and, in the flat view, the measurements,
 * their names in the page's language (`t`). `mark` is the word that stands for the brand's logo.
 */
export function flatSvg(p: SamplePiece, picks: Picks, view: 'sketch' | 'flat', opts: { back?: boolean; brand?: boolean; plain?: boolean; t?: (s: string) => string } = {}): string {
  const s = side(p, picks, opts.back), sk = view === 'sketch' ? ' sk' : '', t = opts.t ?? ((x: string) => x), n = (v: number) => v.toFixed(1);
  let out = `<path class="fo${sk}" d="${s.outline}"/>`;
  for (const l of s.lines) out += `<path class="fl ${l.k}${sk}" d="${l.d}"${l.w || l.k === 'zip' ? ` style="${l.w ? `stroke-width:${l.w}` : ''}${l.k === 'zip' ? `;stroke:${s.metal}` : ''}"` : ''}/>`;
  for (const d of s.dots) out += `<circle class="fd ${d.k}" cx="${n(d.x)}" cy="${n(d.y)}" r="${d.r}"${d.k === 'metal' ? ` style="fill:${s.metal}"` : d.k === 'button' ? ` style="fill:${s.button}"` : ''}/>`;
  if (opts.brand && s.label) out += `<g class="flab"><rect x="${n(s.label[0] - 6)}" y="${n(s.label[1] - 2.6)}" width="12" height="5.2" rx="1"/></g>`;
  if (opts.brand && s.logo) {
    const { x, y, w } = s.logo, h = Math.max(6, w * 0.3);
    out += `<g class="flogo"><rect x="${n(x - w / 2)}" y="${n(y - h / 2)}" width="${n(w)}" height="${n(h)}" rx="${n(Math.min(2.4, h / 4))}"/><text x="${n(x)}" y="${n(y + h * 0.2)}" style="font-size:${n(h * 0.56)}px">LOGO</text></g>`;
  }
  if (view === 'flat' && !opts.back && !opts.plain) for (const m of GARMENTS[p.key].measures) {
    // a length runs straight down, whatever the leg does
    const fit = m.v ? { ...s.fit, flare: 0 } : s.fit, pants = !!GARMENTS[p.key].pants, [tx, ty] = warpPoint(m.x, m.y, fit, pants);
    out += `<path class="fm" d="${warp(m.d, fit, pants)}"/><text class="ft" x="${n(tx)}" y="${n(ty)}"${m.v ? ` transform="rotate(90 ${n(tx)} ${n(ty)})"` : ''}>${t(m.t)}</text>`;
  }
  return out;
}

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
export const piecesHtml = (t: Words, on: SamplePiece = PIECES[0]) => `<div class="dys-pieces" role="group" aria-labelledby="dysQ">${PIECES.map((q) => `<button type="button" class="dys-pc" data-piece="${q.key}" aria-pressed="${q === on}"><svg viewBox="-10 -4 220 220" aria-hidden="true">${flatSvg(q, firstOf(q), 'flat', { plain: true })}</svg><b>${esc(t(q.n))}</b><span class="mono dim">${esc(t(q.perColour ? 'From {n} / colour' : 'From {n} pcs', { n: q.min }))}</span></button>`).join('')}
        <a class="dys-pc dys-other" href="${waLink('قطعة مش موجودة في Design your sample')}" target="_blank" rel="noopener"><span class="plus" aria-hidden="true"></span><b>${esc(t('Something else'))}</b><span class="mono dim">${esc(t('Ask on WhatsApp'))}</span></a></div>`;
