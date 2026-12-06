// About's figures (site.ts ABOUT_STATS, Mazen fills them): only the filled ones show, the years count from the year
// Full Circle started, and a figure is written with its thousands grouped.
import { expect, test } from '@playwright/test';
import { ABOUT_STATS, aboutFigureList, aboutFigures, figure } from '../../src/data/site';

test('About shows only the figures that are filled, and none while all are empty', () => {
  const saved = { ...ABOUT_STATS };
  try {
    expect(Object.values(ABOUT_STATS).every((v) => v === null), 'shipped empty, so the block stays hidden').toBe(true);
    expect(aboutFigures()).toEqual([]);
    Object.assign(ABOUT_STATS, { machines: 42, piecesPerMonth: null, since: 2019, team: 0 });
    expect(aboutFigureList(2026).map((f) => f.value)).toEqual([42, null, 7, 0]);
    // an empty or zero figure is left out; the years are the years since
    Object.assign(ABOUT_STATS, { since: new Date().getFullYear() - 7 });
    expect(aboutFigures()).toEqual([{ label: 'Machines on the floor', value: 42 }, { label: 'Years making clothes', value: 7 }]);
  } finally {
    Object.assign(ABOUT_STATS, saved);
  }
});

test('a figure groups its thousands and is not padded', () => {
  expect(figure(20000)).toBe('20,000');
  expect(figure(7)).toBe('7');
  expect(figure(1250000)).toBe('1,250,000');
});
