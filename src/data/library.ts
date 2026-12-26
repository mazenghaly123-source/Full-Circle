// The Fabrics page: everything a brand can pick for its piece (Fares, 26 Dec 2026: the factory has all of it). The
// names are Design your sample's own (supabase/functions/_shared/sample.ts), so the two pages can never differ. Each has
// a close-up photo, by its slot: src/assets/photos/fabric-linen.jpg (data/photos.ts picks them up by name).
import { IMPORTED, SAMPLE_PIECES } from '../../supabase/functions/_shared/sample';

export type Fabric = { n: string; good: string; min: string; samp: string; /** the piece "Design with it" opens on */ piece: string };

export const FABRICS: Fabric[] = [
  { n: 'Rigid denim', good: 'Jeans, denim jackets', min: 'From 150 / colour', samp: 'Up to 25 days', piece: 'jeans' },
  { n: 'Stretch denim', good: 'Slim and skinny jeans', min: 'From 150 / colour', samp: 'Up to 25 days', piece: 'jeans' },
  { n: 'Heavyweight fleece', good: 'Hoodies, sweatpants', min: 'From 60 pcs', samp: 'From 7 days', piece: 'hoodie' },
  { n: 'French terry', good: 'Sweatshirts, shorts', min: 'From 60 pcs', samp: 'From 7 days', piece: 'sweatshirt' },
  { n: 'Jersey', good: 'T-shirts, tank tops', min: 'From 60 / colour', samp: 'From 7 days', piece: 'tee' },
  { n: 'Heavy jersey', good: 'Boxy and oversized tees', min: 'From 60 / colour', samp: 'From 7 days', piece: 'tee' },
  { n: 'Pique', good: 'Polos', min: 'From 60 pcs', samp: 'From 7 days', piece: 'polo' },
  { n: 'Cotton twill', good: 'Jackets, cargo and tailored pants', min: 'From 100 pcs', samp: 'From 7 days', piece: 'jacket' },
  { n: 'Cotton poplin', good: 'Shirts', min: 'From 80 pcs', samp: 'From 7 days', piece: 'shirt' },
  { n: 'Linen', good: 'Shirts, tailored pants', min: 'From 80 pcs', samp: 'From 7 days', piece: 'shirt' },
  { n: 'Nylon', good: 'Windbreakers, puffers, shorts', min: 'From 60 pcs', samp: 'From 7 days', piece: 'jacket' },
  { n: 'Leather', good: 'Jackets, patches', min: 'From 100 pcs', samp: '7–25 days', piece: 'jacket' },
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

/** The photo slot of a fabric, a wash or a dye (`fabric`), or of a trim: slotOf('trim-zip', 'Coil zip') is trim-zip-coil-zip. */
export const slotOf = (kind: 'fabric' | 'trim-metal' | 'trim-zip' | 'trim-cord' | 'trim-label' | 'trim-logo', n: string) => `${kind}-${n.toLowerCase().replace(/[^a-z]+/g, '-')}`;
