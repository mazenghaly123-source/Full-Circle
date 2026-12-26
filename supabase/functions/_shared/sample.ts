// Design your sample: every piece a brand can build and every option on it, in one place for both sides. The
// site draws the steps from it (src/data/builder.ts adds the drawings) and sends the finished pieces with the
// request; submit-request checks them against the same lists before saving. Plain TypeScript with no imports,
// so Vite and Deno both load it as it is.
//
// Fares confirmed the whole list on 26 Dec 2026: the factory makes all of it. The minimums and sampling times
// are the site's own (What we make). Fabrics carry no weights (Mazen, 21 Dec 2026).

/** One question about a piece. Its first option is the one picked to begin with. */
export type Question = {
  k: string; q: string; opts: readonly string[];
  /** Not asked while another question has this answer: a place for the logo, on a piece with none. */
  unless?: readonly [k: string, option: string];
};
/** The steps that ask about the piece itself. */
export type AskStep = 'fit' | 'logo' | 'fabric' | 'trims' | 'details' | 'qty';

export type SamplePiece = {
  key: string;
  n: string;
  /** The request form's product for it. */
  product: 'Denim' | 'Tees' | 'Hoodies' | 'Shirts' | 'Jackets';
  /** The What we make category it belongs to (its photo). */
  cat: 'denim' | 'tees' | 'hoodies' | 'shirts' | 'outerwear';
  min: number;
  /** The minimum is per colour, not for the whole run. */
  perColour: boolean;
  samp: string;
  ask: Readonly<Record<AskStep, readonly Question[]>>;
  /** Its colours, or a denim's washes: up to SAMPLE_LIMITS.colours of them, each with its own quantity. */
  colours: Question;
};

/** Said for a fabric the brand has not settled on: the swatches decide it. */
export const UNSURE = 'Show me swatches';
/** A colour matched to the brand's own reference. */
export const OWN_COLOUR = 'Your Pantone';
export const NO_LOGO = 'No logo';
const NO_CORD = 'No cord';

const Q = (k: string, q: string, opts: readonly string[], unless?: Question['unless']): Question => (unless ? { k, q, opts, unless } : { k, q, opts });

const METALS = ['Silver', 'Matte silver', 'Gunmetal', 'Black', 'Brass', 'Antique brass', 'Copper', 'Gold'] as const;
const SOLIDS = Q('colour', 'Colour', ['Black', 'White', 'Bone', 'Grey', 'Charcoal', 'Navy', 'Olive', 'Brown', 'Burgundy', 'Sand', OWN_COLOUR]);
const WASHES = Q('colour', 'Wash', ['Raw', 'Dark rinse', 'Stone wash', 'Vintage wash', 'Light wash', 'Bleach wash', 'Acid wash', 'Washed black', 'Black', 'Ecru', OWN_COLOUR]);
const FINISH = Q('finish', 'Finish', ['Plain dye', 'Garment dye', 'Pigment dye', 'Vintage wash', 'Acid wash']);
const WEAR = Q('wear', 'Distressing', ['None', 'Light', 'Heavy']);

/** The logo on the piece, where it goes, and the brand's label. The first technique and place are the usual ones. */
const LOGOS = ['Embroidery', 'Screen print', 'Puff print', 'DTF print', 'Heat transfer', 'Applique', 'Chenille', NO_LOGO];
const LABELS = ['Woven label', 'Printed label', 'Heat transfer', 'Rubber patch', 'Leather patch', 'Embroidered patch'];
const first = (list: readonly string[], v: string) => [v, ...list.filter((x) => x !== v)];
const logo = (how: string, places: readonly string[], label = LABELS[0]) => [
  Q('logo', 'Your logo', first(LOGOS, how)), Q('place', 'Where', places, ['logo', NO_LOGO]), Q('label', 'Your label', first(LABELS, label)),
];
const ON_TOP = ['Left chest', 'Centre chest', 'Back', 'Sleeve', 'Hem'];
const ON_LEG = ['Left thigh', 'Side leg', 'Back pocket', 'Hem'];

const TOP_FITS = Q('fit', 'Fit', ['Regular', 'Oversized', 'Boxy', 'Cropped', 'Slim']);
const JACKET_FITS = Q('fit', 'Fit', ['Regular', 'Oversized', 'Boxy', 'Cropped']);
const RISE = Q('rise', 'Rise', ['Mid rise', 'High rise', 'Low rise']);
const TOP_SIZES = [Q('sizes', 'Sizes', ['S to XL', 'XS to XXL', 'XS to 4XL', 'One size'])];
const LEG_SIZES = [Q('sizes', 'Sizes', ['28 to 36', '26 to 40', 'S to XL', 'XS to 4XL'])];
const FLEECE = [Q('fabric', 'Fabric', ['Heavyweight fleece', 'French terry', UNSURE]), FINISH];
const CORDS = [Q('cord', 'Drawcord', ['Flat cord', 'Round cord', 'Waxed cord', NO_CORD]), Q('tips', 'Cord tips', ['Metal tips', 'Plastic tips', 'Knotted'], ['cord', NO_CORD])];
const HOOD = Q('hood', 'Hood', ['Double hood', 'Single hood', 'Contrast lining']);
const BUTTONS = [Q('buttons', 'Buttons', ['Tonal buttons', 'Contrast buttons', 'Metal snaps'])];
const DENIM_SAMP = 'Up to 25 days (denim takes longest)', COTTON_SAMP = 'From 7 days', JACKET_SAMP = '7–25 days';

export const SAMPLE_PIECES: readonly SamplePiece[] = [
  {
    key: 'jeans', n: 'Jeans', product: 'Denim', cat: 'denim', min: 150, perColour: true, samp: DENIM_SAMP, colours: WASHES,
    ask: {
      fit: [Q('fit', 'Fit', ['Straight', 'Slim', 'Skinny', 'Tapered', 'Relaxed', 'Wide', 'Baggy', 'Bootcut', 'Flare', 'Carpenter']), RISE],
      logo: logo(NO_LOGO, ['Back pocket', 'Left thigh', 'Side leg', 'Hem'], 'Leather patch'),
      fabric: [Q('fabric', 'Fabric', ['Rigid denim', 'Stretch denim', UNSURE])],
      trims: [Q('metal', 'Buttons + rivets', METALS), Q('fly', 'Fly', ['Zip fly', 'Button fly'])],
      details: [Q('hem', 'Hem', ['Clean hem', 'Raw hem', 'Cuffed', 'Split hem']), WEAR],
      qty: LEG_SIZES,
    },
  },
  {
    key: 'denimjacket', n: 'Denim jacket', product: 'Denim', cat: 'denim', min: 150, perColour: false, samp: DENIM_SAMP, colours: WASHES,
    ask: {
      fit: [JACKET_FITS], logo: logo(NO_LOGO, first(ON_TOP, 'Back')),
      fabric: [Q('fabric', 'Fabric', ['Rigid denim', 'Stretch denim', UNSURE])],
      trims: [Q('metal', 'Buttons', METALS)],
      details: [Q('lining', 'Lining', ['Unlined', 'Lined', 'Quilted lining']), WEAR],
      qty: TOP_SIZES,
    },
  },
  {
    key: 'hoodie', n: 'Hoodie', product: 'Hoodies', cat: 'hoodies', min: 60, perColour: false, samp: COTTON_SAMP, colours: SOLIDS,
    ask: {
      fit: [TOP_FITS], logo: logo('Embroidery', ON_TOP), fabric: FLEECE, trims: CORDS,
      details: [Q('pocket', 'Pocket', ['Kangaroo pocket', 'Split pocket', 'Side pockets', 'No pocket']), HOOD],
      qty: TOP_SIZES,
    },
  },
  {
    key: 'ziphoodie', n: 'Zip hoodie', product: 'Hoodies', cat: 'hoodies', min: 60, perColour: false, samp: COTTON_SAMP, colours: SOLIDS,
    ask: {
      fit: [TOP_FITS], logo: logo('Embroidery', ['Left chest', 'Back', 'Sleeve', 'Hem']), fabric: FLEECE,
      trims: [Q('zip', 'Zip', ['Metal zip', 'Coil zip', 'Chunky zip', 'Two-way zip']), Q('metal', 'Zip colour', METALS), CORDS[0]],
      details: [Q('pocket', 'Pocket', ['Split pocket', 'Side pockets', 'No pocket']), HOOD],
      qty: TOP_SIZES,
    },
  },
  {
    key: 'sweatshirt', n: 'Sweatshirt', product: 'Hoodies', cat: 'hoodies', min: 60, perColour: false, samp: COTTON_SAMP, colours: SOLIDS,
    ask: {
      fit: [TOP_FITS], logo: logo('Embroidery', first(ON_TOP, 'Centre chest')), fabric: FLEECE,
      trims: [Q('rib', 'Rib', ['Tonal rib', 'Contrast rib'])],
      details: [Q('neck', 'Neck', ['Crew neck', 'V insert', 'Mock neck']), Q('hem', 'Hem', ['Rib hem', 'Raw hem'])],
      qty: TOP_SIZES,
    },
  },
  {
    key: 'tee', n: 'T-shirt', product: 'Tees', cat: 'tees', min: 60, perColour: true, samp: COTTON_SAMP, colours: SOLIDS,
    ask: {
      fit: [TOP_FITS], logo: logo('Screen print', first(ON_TOP, 'Centre chest'), 'Printed label'),
      fabric: [Q('fabric', 'Fabric', ['Jersey', 'Heavy jersey', UNSURE]), FINISH],
      trims: [Q('tape', 'Neck tape', ['Self tape', 'Contrast tape'])],
      details: [Q('neck', 'Neck', ['Crew neck', 'Wide rib', 'V-neck', 'Mock neck']), Q('pocket', 'Pocket', ['No pocket', 'Chest pocket']), Q('hem', 'Hem', ['Clean hem', 'Raw hem'])],
      qty: TOP_SIZES,
    },
  },
  {
    key: 'polo', n: 'Polo', product: 'Tees', cat: 'tees', min: 60, perColour: false, samp: COTTON_SAMP, colours: SOLIDS,
    ask: {
      fit: [TOP_FITS], logo: logo('Embroidery', ['Left chest', 'Back', 'Sleeve', 'Hem']),
      fabric: [Q('fabric', 'Fabric', ['Pique', 'Jersey', UNSURE]), FINISH], trims: BUTTONS,
      details: [Q('cuffs', 'Sleeves', ['Rib cuffs', 'Plain cuffs'])],
      qty: TOP_SIZES,
    },
  },
  {
    key: 'tank', n: 'Tank top', product: 'Tees', cat: 'tees', min: 60, perColour: false, samp: COTTON_SAMP, colours: SOLIDS,
    ask: {
      fit: [TOP_FITS], logo: logo('Screen print', ['Centre chest', 'Left chest', 'Back', 'Hem'], 'Printed label'),
      fabric: [Q('fabric', 'Fabric', ['Jersey', 'Heavy jersey', UNSURE]), FINISH],
      trims: [Q('binding', 'Neck + armholes', ['Tonal binding', 'Contrast binding'])],
      details: [Q('hem', 'Hem', ['Clean hem', 'Raw hem'])],
      qty: TOP_SIZES,
    },
  },
  {
    key: 'shirt', n: 'Shirt', product: 'Shirts', cat: 'shirts', min: 80, perColour: false, samp: COTTON_SAMP, colours: SOLIDS,
    ask: {
      fit: [Q('fit', 'Fit', ['Regular', 'Oversized', 'Boxy', 'Slim'])], logo: logo(NO_LOGO, ['Left chest', 'Back', 'Sleeve', 'Hem']),
      fabric: [Q('fabric', 'Fabric', ['Cotton poplin', 'Cotton twill', 'Linen', UNSURE])], trims: BUTTONS,
      details: [Q('collar', 'Collar', ['Classic collar', 'Camp collar', 'Band collar']), Q('pocket', 'Pocket', ['Chest pocket', 'Two pockets', 'No pocket'])],
      qty: TOP_SIZES,
    },
  },
  {
    key: 'sweatpants', n: 'Sweatpants', product: 'Hoodies', cat: 'hoodies', min: 60, perColour: false, samp: COTTON_SAMP, colours: SOLIDS,
    ask: {
      fit: [Q('fit', 'Fit', ['Regular', 'Relaxed', 'Slim', 'Wide', 'Straight'])], logo: logo('Embroidery', ON_LEG), fabric: FLEECE, trims: CORDS,
      details: [Q('leg', 'Leg opening', ['Rib cuff', 'Open hem', 'Elastic + toggle'])],
      qty: [Q('sizes', 'Sizes', TOP_SIZES[0].opts)],
    },
  },
  {
    key: 'shorts', n: 'Shorts', product: 'Hoodies', cat: 'hoodies', min: 60, perColour: false, samp: COTTON_SAMP, colours: SOLIDS,
    ask: {
      fit: [Q('fit', 'Fit', ['Regular', 'Relaxed', 'Slim', 'Wide'])], logo: logo('Embroidery', ON_LEG),
      fabric: [Q('fabric', 'Fabric', ['French terry', 'Heavyweight fleece', 'Cotton twill', 'Nylon', UNSURE]), FINISH], trims: CORDS,
      details: [Q('hem', 'Hem', ['Clean hem', 'Raw hem'])],
      qty: [Q('sizes', 'Sizes', TOP_SIZES[0].opts)],
    },
  },
  {
    key: 'trousers', n: 'Tailored pants', product: 'Shirts', cat: 'shirts', min: 100, perColour: false, samp: COTTON_SAMP, colours: SOLIDS,
    ask: {
      fit: [Q('fit', 'Fit', ['Straight', 'Slim', 'Tapered', 'Relaxed', 'Wide']), RISE], logo: logo(NO_LOGO, ON_LEG),
      fabric: [Q('fabric', 'Fabric', ['Cotton twill', 'Linen', UNSURE])],
      trims: [Q('closure', 'Closure', ['Hook + zip', 'Button + zip'])],
      details: [Q('front', 'Front', ['Pleated', 'Flat front']), Q('hem', 'Hem', ['Clean hem', 'Cuffed'])],
      qty: LEG_SIZES,
    },
  },
  {
    key: 'cargo', n: 'Cargo pants', product: 'Shirts', cat: 'shirts', min: 100, perColour: false, samp: COTTON_SAMP, colours: SOLIDS,
    ask: {
      fit: [Q('fit', 'Fit', ['Relaxed', 'Straight', 'Tapered', 'Wide', 'Baggy']), RISE], logo: logo(NO_LOGO, ON_LEG),
      fabric: [Q('fabric', 'Fabric', ['Cotton twill', 'Nylon', UNSURE]), FINISH],
      trims: [Q('metal', 'Buttons + snaps', METALS)],
      details: [Q('cargo', 'Cargo pockets', ['Two pockets', 'Four pockets']), Q('leg', 'Leg opening', ['Open hem', 'Elastic + toggle'])],
      qty: LEG_SIZES,
    },
  },
  {
    key: 'jacket', n: 'Jacket', product: 'Jackets', cat: 'outerwear', min: 100, perColour: false, samp: JACKET_SAMP, colours: SOLIDS,
    ask: {
      fit: [Q('style', 'Style', ['Work jacket', 'Coach jacket', 'Bomber', 'Varsity', 'Windbreaker', 'Puffer', 'Overshirt']), JACKET_FITS],
      logo: logo('Embroidery', ON_TOP),
      fabric: [Q('fabric', 'Fabric', ['Cotton twill', 'Nylon', 'Leather', UNSURE])],
      trims: [Q('closing', 'Closing', ['Snaps', 'Buttons', 'Metal zip', 'Two-way zip']), Q('metal', 'Metal', METALS)],
      details: [Q('lining', 'Lining', ['Lined', 'Unlined', 'Quilted lining'])],
      qty: TOP_SIZES,
    },
  },
];

/** Fabrics brought in from abroad (Mazen, 27 Oct 2026: imported fabrics and denim), marked on their option. */
export const IMPORTED: readonly string[] = ['Rigid denim', 'Stretch denim', 'Cotton twill'];

/** Asked once for the whole order: how it is packed, and where it sells (any number). */
export const PACKING = Q('pack', 'Packing', ['Polybag', 'Tissue + sticker', 'Branded box']);
export const SHIP_TO = ['Egypt', 'Gulf', 'Turkey', 'China', 'Elsewhere'] as const;

/** The most colours on one piece, pieces in one request, and garments of one colour a request can name. */
export const SAMPLE_LIMITS = { colours: 3, pieces: 6, qty: 100_000 } as const;

/** One finished piece, in the words the brand picked: its answers by question, and its colours. */
export type SampleSpec = { piece: string; picks: Record<string, string>; colours: { n: string; qty: number }[] };
/** What travels with a request: the pieces, how they are packed, and where they will sell. */
export type SampleOrder = { pieces: SampleSpec[]; pack: string; ship: string[] };

export const samplePiece = (n: string) => SAMPLE_PIECES.find((p) => p.n === n);
/** Every question about a piece, in the steps' order. */
export const questionsOf = (p: SamplePiece): Question[] => [...p.ask.fit, ...p.ask.logo, ...p.ask.fabric, ...p.ask.trims, ...p.ask.details, ...p.ask.qty];
/** The question is asked, given the answers so far. */
export const isAsked = (q: Question, picks: Record<string, string>) => !q.unless || picks[q.unless[0]] !== q.unless[1];
/** How many garments a piece adds up to. */
export const sampleTotal = (s: SampleSpec) => s.colours.reduce((t, c) => t + c.qty, 0);
/** The run is at or over the piece's minimum. */
export const sampleMinOk = (p: SamplePiece, s: SampleSpec) => (p.perColour ? s.colours.every((c) => c.qty >= p.min) : sampleTotal(s) >= p.min);

/** The request form's "Pieces per style" for a run of this size (150 of a denim is its minimum, so it is in the next band up). */
export const qtyBand = (total: number) => (total >= 500 ? '500+' : total >= 150 ? '150–500' : '60–150');
/** What a design answers on the request form: its first piece's product, and its largest run. */
export const samplePicks = (o: SampleOrder) => ({ product: samplePiece(o.pieces[0].piece)!.product as string, qty: qtyBand(Math.max(...o.pieces.map(sampleTotal))) });

const rec = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' ? (v as Record<string, unknown>) : {});

/** Reads the pieces sent with a request, keeping only what is on the lists above. Null when none is left. */
export function cleanSample(raw: unknown): SampleOrder | null {
  const o = rec(raw), pieces: SampleSpec[] = [];
  for (const x of Array.isArray(o.pieces) ? o.pieces.slice(0, SAMPLE_LIMITS.pieces) : []) {
    const r = rec(x), p = typeof r.piece === 'string' ? samplePiece(r.piece) : undefined;
    if (!p) continue;
    const given = rec(r.picks), picks: Record<string, string> = {}, colours: SampleSpec['colours'] = [];
    for (const q of questionsOf(p)) { const v = given[q.k]; if (typeof v === 'string' && q.opts.includes(v) && isAsked(q, picks)) picks[q.k] = v; }
    for (const c of Array.isArray(r.colours) ? r.colours : []) {
      const { n, qty: raw } = rec(c), qty = Math.trunc(Number(raw));
      if (colours.length < SAMPLE_LIMITS.colours && typeof n === 'string' && p.colours.opts.includes(n) && !colours.some((k) => k.n === n) && qty > 0 && qty <= SAMPLE_LIMITS.qty) colours.push({ n, qty });
    }
    pieces.push({ piece: p.n, picks, colours });
  }
  if (!pieces.length) return null;
  return {
    pieces, pack: typeof o.pack === 'string' && PACKING.opts.includes(o.pack) ? o.pack : '',
    ship: Array.isArray(o.ship) ? SHIP_TO.filter((s) => (o.ship as unknown[]).includes(s)) : [],
  };
}

/** Words as they are, or in the reader's language (the site and the client's emails pass their own). */
type Words = (s: string) => string;
const same: Words = (s) => s;

/** A piece as question and answer pairs, for the spec sheet, the emails and the admin. */
export function sampleRows(s: SampleSpec, t: Words = same): [string, string][] {
  const p = samplePiece(s.piece);
  if (!p) return [];
  const rows = questionsOf(p).filter((q) => q.k !== 'place' && s.picks[q.k])
    .map((q): [string, string] => [t(q.q), q.k === 'logo' && s.picks.place ? `${t(s.picks.logo)} / ${t(s.picks.place)}` : t(s.picks[q.k])]);
  if (s.colours.length) {
    const after = rows.findIndex(([q]) => q === t(p.ask.fabric[0].q)) + 1;
    rows.splice(after, 0, [t(p.colours.q), s.colours.map((c) => `${t(c.n)} × ${c.qty}`).join(' + ')]);
  }
  return rows;
}

/** A piece in one line: "Hoodie / Oversized / Heavyweight fleece / Black × 60". */
export const sampleLineOf = (s: SampleSpec, t: Words = same) =>
  [s.piece, s.picks.fit, s.picks.fabric].filter(Boolean).map((x) => t(x)).concat(s.colours.length ? s.colours.map((c) => `${t(c.n)} × ${c.qty}`).join(' + ') : []).join(' / ');
