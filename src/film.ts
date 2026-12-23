// Films (public/film/): the HEXIS pitch page's reel. The static assets answer every request with the
// whole file, and Safari plays no video from a server without byte ranges, so the Worker (src/worker.ts)
// serves these files and answers a Range request with just that part.

/** Each film and its size in bytes: the assets don't say how long a file is, and a partial answer has to. */
export const FILMS: Record<string, number> = { '/film/hexis-one-light.mp4': 8_401_728 };

/** The part a Range header asks for: null for none (or one we don't read), 'outside' when the file is shorter. */
export function rangeOf(header: string | null, size: number): { start: number; end: number } | 'outside' | null {
  const m = /^bytes=(\d*)-(\d*)$/.exec(header?.trim() ?? '');
  if (!m || (!m[1] && !m[2])) return null;
  const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]));
  const end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  if (start >= size || (!m[1] && Number(m[2]) === 0)) return 'outside';
  return start > end ? null : { start, end };
}

/** Lets through only the bytes from start to end, then stops reading. */
function only(start: number, end: number) {
  let at = 0;
  return new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, out) {
      const from = Math.max(0, start - at), to = Math.min(chunk.length, end + 1 - at);
      if (to > from) out.enqueue(chunk.subarray(from, to));
      at += chunk.length;
      if (at > end) out.terminate();
    },
  });
}

/** Workers only: a stream that states its length, so the answer carries Content-Length (Safari wants it). */
declare const FixedLengthStream: undefined | (new (length: number) => TransformStream<Uint8Array, Uint8Array>);

export async function film(request: Request, assets: { fetch(input: URL): Promise<Response> }): Promise<Response> {
  const url = new URL(request.url);
  const size = FILMS[url.pathname];
  const res = await assets.fetch(new URL(url.pathname, url));
  if (!size || res.status !== 200 || !res.body) return res;

  const headers = new Headers(res.headers);
  headers.set('Accept-Ranges', 'bytes');
  headers.set('Cache-Control', 'public, max-age=86400');
  headers.set('X-Robots-Tag', 'noindex');
  headers.set('ETag', `"${size}"`); // a strong one: Safari drops a film whose parts carry weak ones
  const range = rangeOf(request.headers.get('Range'), size);
  if (range === 'outside') {
    void res.body.cancel();
    headers.set('Content-Range', `bytes */${size}`);
    return new Response(null, { status: 416, headers });
  }
  const { start, end } = range ?? { start: 0, end: size - 1 };
  const length = end - start + 1;
  headers.set('Content-Length', String(length));
  if (range) headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
  const status = range ? 206 : 200;
  if (request.method === 'HEAD') {
    void res.body.cancel();
    return new Response(null, { status, headers });
  }
  let body: ReadableStream<Uint8Array> = length === size ? res.body : res.body.pipeThrough(only(start, end));
  if (typeof FixedLengthStream !== 'undefined') {
    const sized = new FixedLengthStream(length);
    void body.pipeTo(sized.writable).catch(() => {}); // the viewer closed the page
    body = sized.readable;
  }
  return new Response(body, { status, headers });
}
