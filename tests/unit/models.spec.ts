// The sewn garments' models (src/assets/models): each opens, and has the pieces the drawing on it asks for
// (scripts/pages/builder-cloth.ts).
import { expect, test } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';
import { unpack } from '../../src/scripts/pages/builder-cloth';

const DIR = 'src/assets/models';

for (const file of readdirSync(DIR)) test(`${file} is a whole garment`, async () => {
  const b = readFileSync(`${DIR}/${file}`), parts = await unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
  // light enough for a phone
  expect(b.length).toBeLessThan(420_000);
  expect(parts.map((p) => p.name)).toEqual(expect.arrayContaining(['cloth', 'pocket', 'metal_eyelets', 'cord_flat', 'cord_round', 'metal_aglets_flat', 'metal_aglets_round', 'label_neck']));
  for (const p of parts) {
    const points = p.attributes.position[0].length / 3;
    expect(p.index.length).toBeGreaterThan(0);
    expect(p.index.reduce((a, v) => Math.max(a, v), 0)).toBeLessThan(points);
    for (const [d, size] of Object.values(p.attributes)) expect(d.length).toBe(points * size);
  }
  const info = parts.find((p) => p.name === 'cloth')!.attributes.aInfo[0], pieces = new Set<number>();
  for (let i = 2; i < info.length; i += 3) pieces.add(Math.floor(info[i] / 4));
  expect([...pieces].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 9, 10, 11]);
});
