// A garment photographed all the way round: 24 photos, one every 15 degrees (docs/turntables.md says how they are
// made, and from what). A photo is kept as layers, grey, on one sheet: the light on the cloth, its outline, its trims,
// its shine, its metal, a second cloth, where it wears pale, and the clouds of a wash. This dyes the cloth from them,
// lays the logo and the label on it as it folds, and turns it with a drag, a sideways finger or the arrow keys. It
// never turns on its own. WebGL 2, no library.
import { rm } from '../core/util';
import { STUDIO } from '../../data/builder';
import type { Look } from './sewn';

/** What lies on the cloth: a picture cut out of its own photo, at one of the garment's places. */
export type Decal = { src: string; place: string; /** its width there (1 fills the place) */ size?: number; /** printed in this ink, not in its own colour */ ink?: string };
export type Cloth = {
  /** The garment's photos: a folder of `spin`. */
  spin: string;
  /** A fit with no photos of its own: the nearest one, wider or shorter. */
  sx?: number; sy?: number;
  colour: string;
  /** The colour it wears to: `fade` where it rubs (denim), `cloud` in clouds (an acid wash, a pigment dye). */
  pale?: string; fade?: number; cloud?: number;
  /** How much of the photographed shine it has. */
  shine?: number;
  trim?: string; metal?: string; second?: string;
  on?: Decal[];
  /** Before it is cloth: the same piece as a pencil sketch. */
  sketch?: boolean;
  /** A hoodie: it is not one of the photographs but live in 3D, and wears this (sewn.ts). */
  sewn?: Look;
};

/** The size of one photo, how many there are, and a sheet's layout (scripts in docs/turntables.md write it). */
const W = 720, H = 864, N = 24, STEP = 360 / N;
/** How it stands: seen a little from its side. */
const FRONT = STEP;

const VERT = `#version 300 es
in vec2 p;in vec2 q;in float o;uniform vec4 box;out vec2 v;out vec2 t;out float on;
void main(){v=p;t=q;on=o;gl_Position=vec4(box.x+p.x*box.z,box.y-p.y*box.w,0.,1.);}`;
const COMMON = `#version 300 es
precision highp float;
in vec2 v;in vec2 t;in float on;out vec4 px;uniform sampler2D sheet;
float at(vec4 r){return texture(sheet,r.xy+clamp(v,.003,.997)*r.zw,-.4).r;}
float light(){return pow(at(vec4(0.,0.,.5,.5)),2.2)*2.;}
float edge(){return at(vec4(.5,0.,.5,.5));}
float trims(){return at(vec4(0.,.5,.5,.25));}
float gloss(){return pow(at(vec4(.5,.5,.5,.25)),2.2);}
float metals(){return smoothstep(.2,.8,at(vec4(0.,.75,.25,.25)));}
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
// a soft shoulder: a colour stays true until close to white
vec3 film(vec3 c){float p=max(c.r,max(c.g,c.b));if(p>.72){float n=1.-.0784/(p-.44);float g=1.-1./(.2*(p-n)+1.);c=mix(c*n/p,vec3(n),g);}return pow(max(c,0.),vec3(1./2.2));}`;
const CLOTH = `${COMMON}
uniform vec3 colour,pale,trim,metal,second;uniform float fade,cloud,shine,two;uniform bool sketch;
float tone(vec2 d){return texture(sheet,clamp(v+d,.003,.997)*.5,1.7).r;}
float form(vec2 d){return texture(sheet,vec2(.5,0.)+clamp(v+d,.003,.997)*.5,.4).r;}
// a line where the light turns, along the edge and down the stitching; strokes of the pencil where it is dark
vec4 pencil(){
  // a small sketch keeps lines a pixel wide
  vec2 x=vec2(max(.0017,abs(dFdx(v.x))*.9),0.),y=vec2(0.,max(.0014,abs(dFdy(v.y))*.9));float a=edge();
  float l=smoothstep(.034,.13,length(vec2(tone(x)-tone(-x),tone(y)-tone(-y))))*.66;
  float o=smoothstep(.12,.7,length(vec2(form(x*.6)-form(-x*.6),form(y*.6)-form(-y*.6))))*.95;
  float s=max(smoothstep(.02,.16,trims())*.6,metals()*.85),d=1.-tone(vec2(0.)),h=.5+.5*sin((v.x*720.+v.y*864.)*1.25);
  float k=clamp(max(max(max(l,s)*a,o),a*smoothstep(.34,.9,d)*smoothstep(.3,.8,h)*.42),0.,1.);
  return vec4(vec3(.91,.886,.847)*max(k,a*.05),max(k,a*.05));
}
void main(){
  if(sketch){px=pencil();return;}
  float a=edge();if(a<.004)discard;
  float M=metals(),T=trims(),S=smoothstep(.3,.7,at(vec4(.25,.75,.25,.25)));
  float w=clamp(fade*at(vec4(.5,.75,.25,.25))+cloud*smoothstep(.42,.72,at(vec4(.75,.75,.25,.25))),0.,1.);
  vec3 c=mix(sqrt(lin(colour)),sqrt(lin(pale)),w);c*=c;
  c=mix(c,lin(second),S*two);c=mix(c,lin(trim),T);
  float g=gloss();
  px=vec4(film(c*light()+g*shine*(1.-M)+g*lin(metal)*M*1.35)*a,a);
}`;
const DECAL = `${COMMON}
uniform sampler2D art;uniform vec4 ink;uniform vec2 fit;uniform float facing,least;
void main(){
  vec2 q=(t-.5)*fit+.5;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)discard;
  vec4 d=texture(art,q,-.5);if(d.a<.01)discard;
  vec3 c=lin(d.rgb/d.a);
  // in an ink: the picture's own light and dark, on the ink's colour
  c=mix(c,lin(ink.rgb)*(.35+c.g),ink.a);
  float a=d.a*on*facing*edge()*(1.-max(metals(),smoothstep(.2,.6,trims())));
  px=vec4(film(c*max(light(),least)+gloss()*.35)*a,a);
}`;

type Places = { c: number; r: number; at: Record<string, Record<string, [facing: number, shows: string, ...xy: number[]]>> };

const rgb = (hex: string) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255] as const; };
const frameAt = (deg: number) => ((Math.round(deg / STEP) % N) + N) % N;

/** A garment on a canvas. Throws where there is no WebGL 2: the page keeps its still photo. `turned` hears each new side;
 *  `mouse: false` leaves the drag to fingers, where the page turns it with the pointer itself. */
export function turntable(canvas: HTMLCanvasElement, { turned, mouse = true }: { turned?: () => void; mouse?: boolean } = {}) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true })!;
  if (!gl) throw new Error('no WebGL 2');
  const program = (frag: string) => {
    const p = gl.createProgram()!;
    for (const [kind, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]] as const) {
      const s = gl.createShader(kind)!; gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
    }
    ['p', 'q', 'o'].forEach((n, i) => gl.bindAttribLocation(p, i, n));
    gl.linkProgram(p);
    const at = new Map<string, WebGLUniformLocation | null>();
    return { p, u: (n: string) => { if (!at.has(n)) at.set(n, gl.getUniformLocation(p, n)); return at.get(n)!; } };
  };
  const setUp = () => {
    const programs = [program(CLOTH), program(DECAL)] as const;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    // a corner: where it is on the photo, where on the picture laid there, and whether it shows
    [2, 2, 1].forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 20, [0, 8, 16][i]); });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    return programs;
  };
  let [clothP, decalP] = setUp();

  // ---- the photos ----
  const small = matchMedia('(max-width: 900px)').matches, KEEP = small ? 10 : N;
  const sheets = new Map<string, { tex: WebGLTexture; used: number }>(), files = new Map<string, Promise<Blob>>(), opening = new Map<string, Promise<void>>();
  const arts = new Map<string, { tex: WebGLTexture; w: number; h: number } | null>(), places = new Map<string, Places | null>();
  let tick = 0, dead = false;
  const url = (spin: string, i: number) => `${STUDIO}/spin/${spin}/${String(i).padStart(2, '0')}.webp`;
  const file = (u: string) => {
    let f = files.get(u);
    if (!f) { f = fetch(u).then((r) => { if (!r.ok) throw new Error(`${u}: ${r.status}`); return r.blob(); }); f.catch(() => files.delete(u)); files.set(u, f); }
    return f;
  };
  const texture = (img: ImageBitmap, grey: boolean) => {
    const tex = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    if (grey) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, img); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    img.close(); return tex;
  };
  /** One photo, fetched and opened. The least used are let go: a phone keeps ten. */
  const open = (spin: string, i: number): Promise<void> => {
    const u = url(spin, i), s = sheets.get(u);
    if (s) { s.used = ++tick; return Promise.resolve(); }
    let p = opening.get(u);
    if (!p) {
      p = file(u).then((b) => createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })).then((img) => {
        if (dead) return;
        sheets.set(u, { tex: texture(img, true), used: ++tick });
        if (sheets.size > KEEP) { const [k, old] = [...sheets].reduce((a, b) => (b[1].used < a[1].used ? b : a)); gl.deleteTexture(old.tex); sheets.delete(k); }
      }).finally(() => opening.delete(u));
      opening.set(u, p);
    }
    return p;
  };
  const quiet = () => { /* what did not load is left out, and asked for again */ };
  const placesOf = (spin: string) => {
    if (places.has(spin)) return;
    places.set(spin, null);
    fetch(`${STUDIO}/spin/${spin}/places.json`).then((r) => r.json()).then((j: Places) => { places.set(spin, j); ask(); }).catch(() => places.delete(spin));
  };
  const artOf = (src: string) => {
    if (arts.has(src)) return;
    arts.set(src, null);
    fetch(src).then((r) => r.blob()).then((b) => createImageBitmap(b, { premultiplyAlpha: 'premultiply' })).then((img) => { if (dead) return; const { width: w, height: h } = img; arts.set(src, { tex: texture(img, false), w, h }); ask(); }).catch(() => arts.delete(src));
  };

  // ---- drawing ----
  let cloth: Cloth | null = null, angle = FRONT;
  const quad = new Float32Array([0, 0, 0, 0, 1, 1, 0, 0, 0, 1, 0, 1, 0, 0, 1, 1, 1, 0, 0, 1]);
  /** The photo to show: the one at this angle, or the nearest that is open. */
  const nearest = (spin: string, deg: number) => {
    const i = frameAt(deg);
    for (let d = 0; d <= N / 2; d++) for (const k of d ? [i + d, i - d] : [i]) { const f = ((k % N) + N) % N, s = sheets.get(url(spin, f)); if (s) return { f, s }; }
    return null;
  };
  function draw() {
    if (!cloth || dead) return false;
    const c = cloth, hit = nearest(c.spin, angle), cw = canvas.width, ch = canvas.height;
    if (!hit || !cw || !ch) return false;
    hit.s.used = ++tick; canvas.dataset.side = String(hit.f);
    gl.viewport(0, 0, cw, ch); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    const k = Math.min(cw / W, ch / H), bw = (2 * W * k * (c.sx ?? 1)) / cw, bh = (2 * H * k * (c.sy ?? 1)) / ch;
    const box = [-bw / 2, bh / 2, bw, bh] as const;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, hit.s.tex);
    const { p, u } = clothP; gl.useProgram(p);
    gl.uniform4f(u('box'), ...box); gl.uniform1i(u('sheet'), 0);
    for (const [n, v] of [['colour', c.colour], ['pale', c.pale ?? c.colour], ['trim', c.trim ?? c.colour], ['metal', c.metal ?? '#c9c9c4'], ['second', c.second ?? c.colour]] as const) gl.uniform3f(u(n), ...rgb(v));
    gl.uniform1f(u('fade'), c.fade ?? 0); gl.uniform1f(u('cloud'), c.cloud ?? 0); gl.uniform1f(u('shine'), c.shine ?? 1); gl.uniform1f(u('two'), c.second ? 1 : 0); gl.uniform1i(u('sketch'), +!!c.sketch);
    gl.bufferData(gl.ARRAY_BUFFER, quad, gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    for (const d of c.on ?? []) lay(d, c.spin, hit.f, box);
    return true;
  }
  /** A picture laid on the cloth: a small grid of it, each corner where the cloth is on this photo. */
  function lay(d: Decal, spin: string, f: number, box: readonly [number, number, number, number]) {
    placesOf(spin); artOf(d.src);
    const at = places.get(spin), art = arts.get(d.src), here = at?.at[d.place]?.[f];
    if (!at || !art || !here) return;
    const [facing, shows, ...xy] = here, { c, r } = at, v: number[] = [];
    // a label inside the neck shows whole, or not at all
    if (d.place === 'Label' && shows.split('1').length <= shows.length * 0.8) return;
    const corner = (i: number, j: number) => { const k = j * c + i; v.push((xy[k * 2] as number) / W, (xy[k * 2 + 1] as number) / H, i / (c - 1), j / (r - 1), +shows[k]); };
    for (let j = 0; j < r - 1; j++) for (let i = 0; i < c - 1; i++) { corner(i, j); corner(i + 1, j); corner(i, j + 1); corner(i, j + 1); corner(i + 1, j); corner(i + 1, j + 1); }
    const { p, u } = decalP; gl.useProgram(p);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, art.tex); gl.activeTexture(gl.TEXTURE0);
    gl.uniform4f(u('box'), ...box); gl.uniform1i(u('sheet'), 0); gl.uniform1i(u('art'), 1);
    // the grid is 1.08 of the place's width and half as tall
    const s = d.size ?? 1; gl.uniform2f(u('fit'), 1.08 / s, (0.54 / s) * (art.w / art.h));
    gl.uniform4f(u('ink'), ...(d.ink ? rgb(d.ink) : ([0, 0, 0] as const)), d.ink ? 1 : 0);
    // the label inside a hood would be lost in the dark
    gl.uniform1f(u('least'), d.place === 'Label' ? 0.3 : 0);
    gl.uniform1f(u('facing'), Math.min(1, Math.max(0, (facing - 0.1) / 0.22)));
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLES, 0, v.length / 5);
  }

  // ---- turning ----
  let raf = 0, last = 0, vel = 0, goal: number | null = null, held: { x: number; id: number; t: number } | null = null, touched = false, side = frameAt(angle);
  const ask = () => { if (!raf && !dead) { last = performance.now(); raf = requestAnimationFrame(step); } };
  function step(now: number) {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000), moving = !!held || !!vel || goal !== null; last = now;
    if (goal !== null) { const d = goal - angle; if (rm || Math.abs(d) < 0.6) { angle = goal; goal = null; } else angle += d * (1 - Math.exp(-dt / 0.14)); }
    else if (!held && vel) { angle += vel * dt; vel *= Math.exp(-dt / 0.22); if (Math.abs(vel) < 8) vel = 0; }
    if (cloth && moving) for (const k of [0, 1, -1, 2, -2]) open(cloth.spin, frameAt(angle + k * STEP)).then(ask, quiet);
    draw();
    if (frameAt(angle) !== side) { side = frameAt(angle); turned?.(); }
    if (goal !== null || (vel && !held)) raf = requestAnimationFrame(step);
  }
  /** Brings the rest of the photos in, the nearest first: at once when it is turned, or once the page is quiet. A phone
   *  takes two on each side until it is turned. */
  function gather(spin: string) {
    const i = frameAt(angle), order = Array.from({ length: small && !touched ? 5 : N }, (_, k) => (((i + (k % 2 ? 1 : -1) * Math.ceil(k / 2)) % N) + N) % N).slice(1);
    const next = (): Promise<void> => { const f = order.shift(); if (f === undefined || dead || cloth?.spin !== spin) return Promise.resolve(); return (small ? file(url(spin, f)) : open(spin, f)).then(next, next); };
    for (let k = 0; k < 3; k++) void next();
  }
  const thrifty = !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  const on = new AbortController(), o = { signal: on.signal };
  const first = () => { if (!touched && cloth) { touched = true; gather(cloth.spin); } };
  canvas.addEventListener('pointerdown', (e) => { if (e.button || (!mouse && e.pointerType === 'mouse')) return; held = { x: e.clientX, id: e.pointerId, t: e.timeStamp }; goal = null; vel = 0; canvas.setPointerCapture(e.pointerId); first(); }, o);
  canvas.addEventListener('pointermove', (e) => {
    if (!held || e.pointerId !== held.id) return;
    // its whole width and a bit is once round; the cloth goes with the hand
    const d = (-(e.clientX - held.x) * 360) / (canvas.clientWidth * 1.2), dt = Math.max(1, e.timeStamp - held.t) / 1000;
    angle += d; vel = vel * 0.6 + (d / dt) * 0.4; held.x = e.clientX; held.t = e.timeStamp; ask();
  }, o);
  for (const ev of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(ev, (e) => { if (held && e.pointerId === held.id) { if (e.timeStamp - held.t > 90 || rm) vel = 0; held = null; ask(); } }, o);
  canvas.addEventListener('keydown', (e) => {
    const d = e.key === 'ArrowLeft' ? 1 : e.key === 'ArrowRight' ? -1 : 0; if (!d) return;
    e.preventDefault(); first(); vel = 0; goal = (goal ?? angle) + d * STEP; ask();
  }, o);

  // a phone may take the graphics back while the page is away: once it has them again, everything is opened again
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault(), o);
  canvas.addEventListener('webglcontextrestored', () => { sheets.clear(); arts.clear(); [clothP, decalP] = setUp(); if (cloth) open(cloth.spin, frameAt(angle)).then(ask, quiet); }, o);

  // ---- what the page asks of it ----
  let wanted: Cloth | null = null;
  return {
    /** Dresses it. The piece on show stays until the new one's photo is open. */
    async show(c: Cloth): Promise<boolean> {
      wanted = c; c.on?.forEach((d) => { placesOf(c.spin); artOf(d.src); });
      const swap = cloth?.spin !== c.spin;
      await open(c.spin, frameAt(goal ?? angle));
      if (dead || wanted !== c) return false;
      cloth = c; draw();
      if (swap && (touched || !thrifty)) setTimeout(() => { if (!dead && cloth?.spin === c.spin) gather(c.spin); }, touched ? 0 : 900);
      return true;
    },
    /** Turns it to an angle, the shorter way round. */
    turn(deg: number, now = false) {
      const to = angle + ((((deg - angle) % 360) + 540) % 360) - 180;
      if (!now && Math.abs(to - angle) > 2 * STEP) first();
      vel = 0; if (now || rm) { angle = to; goal = null; } else goal = to;
      if (cloth) { void open(cloth.spin, frameAt(to)).then(ask, quiet); ask(); }
    },
    /** True while it is seen from behind. */
    behind: () => { const a = (((goal ?? angle) % 360) + 360) % 360; return a > 90 && a < 270; },
    resize() {
      const k = Math.min(devicePixelRatio || 1, 2), w = Math.round(canvas.clientWidth * k), h = Math.round(canvas.clientHeight * k);
      if (w && h && (w !== canvas.width || h !== canvas.height)) { canvas.width = w; canvas.height = h; draw(); }
    },
    /** A still of a cloth, as a picture for the spec sheet. */
    async still(c: Cloth, deg: number): Promise<string> {
      angle = deg; cloth = wanted = c;
      c.on?.forEach((d) => { placesOf(c.spin); artOf(d.src); });
      await open(c.spin, frameAt(deg));
      for (let k = 0; k < 60 && !dead && c.on?.some((d) => !arts.get(d.src) || !places.get(c.spin)); k++) await new Promise((r) => setTimeout(r, 50));
      if (dead || !draw()) throw new Error('nothing to show');
      return canvas.toDataURL('image/webp', 0.9);
    },
    dispose() { dead = true; on.abort(); cancelAnimationFrame(raf); gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
export type Turntable = ReturnType<typeof turntable>;
