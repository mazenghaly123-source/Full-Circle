// The sewn garments' models (src/assets/models): each opens, is light enough for a phone, and has what the drawing on
// it asks for (scripts/pages/builder-hoodie.ts, builder-sewn.ts).
import { expect, test } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';
import { unpack } from '../../src/scripts/pages/builder-cloth';

const DIR = 'src/assets/models', HOODIE = ['cloth', 'pocket', 'metal_eyelets', 'cord_flat', 'cord_round', 'metal_aglets_flat', 'metal_aglets_round', 'label_neck'];

for (const file of readdirSync(DIR)) test(`${file} is a whole garment`, async () => {
  const b = readFileSync(`${DIR}/${file}`), { head, parts } = await unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
  expect(b.length).toBeLessThan(420_000);
  for (const p of parts) {
    const points = p.attributes.position[0].length / 3;
    expect(p.index.length).toBeGreaterThan(0);
    expect(p.index.reduce((a, v) => Math.max(a, v), 0)).toBeLessThan(points);
    for (const [d, size] of Object.values(p.attributes)) expect(d.length).toBe(points * size);
  }
  const info = parts.find((p) => p.name === 'cloth')!.attributes.aInfo[0], pieces = new Set<number>();
  for (let i = 2; i < info.length; i += 3) pieces.add(Math.floor(info[i] / 4));
  if (file.startsWith('hoodie')) {
    expect(parts.map((p) => p.name)).toEqual(expect.arrayContaining(HOODIE));
    expect([...pieces].sort((x, y) => x - y)).toEqual([1, 2, 3, 4, 5, 6, 7, 9, 10, 11]);
    return;
  }
  // every piece is on the flat, front or back, and its centimetres are known
  expect(head.cm).toBeGreaterThan(0);
  expect(Object.keys(head.map!).map(Number).sort((x, y) => x - y)).toEqual([...pieces].sort((x, y) => x - y));
  expect(head.back!.every((p) => pieces.has(p))).toBe(true);
  for (const rows of Object.values(head.map!)) for (const [, , , fy, fi, fo] of rows) for (const [v, max] of [[fy, 216], [fi, 210], [fo, 210]]) { expect(v).toBeGreaterThan(-10); expect(v).toBeLessThan(max); }
});
