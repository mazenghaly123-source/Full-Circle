// Films (src/film.ts, public/film/): the Worker answers byte ranges, or no iPhone plays them.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import worker from '../../src/worker';
import { FILMS, rangeOf } from '../../src/film';

const PATH = '/film/hexis-one-light.mp4';
const bytes = readFileSync(`public${PATH}`);
const size = bytes.length;
/** The assets as Cloudflare serves them: always the whole file, in chunks, with no length. */
const ASSETS = {
  async fetch(input: Request | URL | string) {
    const file = new URL(input instanceof Request ? input.url : input).pathname;
    if (file !== PATH) return new Response('not found', { status: 404 });
    let at = 0;
    return new Response(new ReadableStream<Uint8Array>({
      pull(c) { if (at >= size) c.close(); else { c.enqueue(new Uint8Array(bytes.subarray(at, at + 65_536))); at += 65_536; } },
    }), { headers: { 'Content-Type': 'video/mp4', 'X-Content-Type-Options': 'nosniff' } });
  },
};
const get = (range?: string, init: RequestInit = {}, host = 'www.fullcircle-co.com') =>
  worker.fetch(new Request(`https://${host}${PATH}`, { ...init, headers: range ? { Range: range } : {} }), { ASSETS });

test('every film in public/film is listed with its real size, and runs through the Worker', () => {
  expect(readdirSync('public/film').map((f) => `/film/${f}`).sort()).toEqual(Object.keys(FILMS).sort());
  for (const [path, n] of Object.entries(FILMS)) expect(statSync(`public${path}`).size, path).toBe(n);
  const wrangler = JSON.parse(readFileSync('wrangler.jsonc', 'utf8').replace(/^\s*\/\/.*$/gm, ''));
  expect(wrangler.assets.run_worker_first).toContain('/film/*');
});

test('a range gets that part of the film and nothing else', async () => {
  // Safari's first question, then the kinds it and Chrome send next
  for (const [range, start, end] of [['bytes=0-1', 0, 1], ['bytes=0-', 0, size - 1], [`bytes=0-${size - 1}`, 0, size - 1], ['bytes=65535-65536', 65_535, 65_536], ['bytes=7000000-', 7_000_000, size - 1], ['bytes=-500', size - 500, size - 1], [`bytes=100-${size + 999}`, 100, size - 1]] as const) {
    const res = await get(range);
    expect(res.status, range).toBe(206);
    expect(res.headers.get('Content-Range'), range).toBe(`bytes ${start}-${end}/${size}`);
    expect(res.headers.get('Content-Length'), range).toBe(String(end - start + 1));
    expect(res.headers.get('Content-Type')).toBe('video/mp4');
    expect(Buffer.from(await res.arrayBuffer()).equals(bytes.subarray(start, end + 1)), range).toBe(true);
  }
});

test('no range gets the whole film, one past the end is refused, HEAD has no body', async () => {
  const whole = await get();
  expect(whole.status).toBe(200);
  expect(whole.headers.get('Accept-Ranges')).toBe('bytes');
  expect(Buffer.from(await whole.arrayBuffer()).equals(bytes)).toBe(true);
  const past = await get(`bytes=${size}-`);
  expect([past.status, past.headers.get('Content-Range')]).toEqual([416, `bytes */${size}`]);
  const head = await get('bytes=0-1', { method: 'HEAD' });
  expect([head.status, head.headers.get('Content-Length'), await head.text()]).toEqual([206, '2', '']);
  // lists of ranges and nonsense are read as no range
  for (const h of ['bytes=0-1,5-6', 'bytes=-', 'lines=1-2', 'bytes=9-3', null]) expect(rangeOf(h, size), String(h)).toBeNull();
});

test('the www address plays it as is, and a film that is not there is a 404', async () => {
  expect((await get('bytes=0-1')).status).toBe(206);
  expect((await get('bytes=0-1', {}, 'fullcircle-co.com')).status).toBe(206);
  expect((await worker.fetch(new Request('https://fullcircle-co.com/film/none.mp4'), { ASSETS })).status).toBe(404);
});
