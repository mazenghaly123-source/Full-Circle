// Home hero: the real logo, extruded in 3D (three.js). One settle on load, then a gentle tilt toward
// the pointer (finger-drag on phones, turning further and following closer than the mouse, as Mazen
// asked on 14 Oct 2026). It never spins. If WebGL is missing, or three.js does not
// arrive within 2.6s, the flat mark draws itself in a 360° sweep instead.
//
// The mesh is extruded in a worker (hero-mesh.worker.ts), so the page keeps responding meanwhile.
// In the prototype that build held the main thread, so once three.js had arrived the 3D mark always
// came up, however long the build took; it still does: the 2.6s limit is for three.js arriving.
//
// The canvas and its WebGL context are made once and moved into each new home page, so coming back
// to Home shows the mark as you left it (no second settle, no fade), as in the prototype.
import type { Feature } from '../core/lifecycle';
import { later } from '../core/lifecycle';
import { fine, rm } from '../core/util';
import { arrival } from '../core/nav';
import { WIPE_CLEAR_MS } from '../shell/wipe';
import type { MeshData } from './hero-mesh.worker';

/** Whether the browser can draw WebGL, asked once and only on Home (a test context is costly to set up, and
 *  the other pages have no use for it). */
let glFound: boolean | undefined;
function hasGL() {
  if (glFound === undefined) {
    glFound = false;
    try { const c = document.createElement('canvas'); glFound = !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { /* no WebGL */ }
  }
  return glFound;
}

let ready = false, failed = false, started = false, building: Promise<void> | null = null;
let canvas: HTMLCanvasElement | null = null, rw: HTMLElement | null = null;
let io: IntersectionObserver | null = null, loop: () => void = () => {};
/** Starts the canvas's resize and pointer listeners for the home page on screen, until it is left. */
let listen: (signal: AbortSignal) => void = () => {};

function ensureBuilt() {
  if (!hasGL()) return Promise.resolve();
  building ??= build().catch((err) => { console.warn('[hero mark] 3D unavailable, showing the flat mark', err); failed = true; });
  return building;
}

async function build() {
  const sym = document.getElementById('fc-mark');
  if (!sym) return;
  const worker = mesher();
  try { await setUp(sym, worker.extrude); } finally { worker.stop(); }
}

async function setUp(sym: HTMLElement, extrude: (shapes: unknown[]) => Promise<MeshData>) {
  const THREE = await import('three');
  const { SVGLoader } = await import('three/addons/loaders/SVGLoader.js');
  const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');
  started = true;
  await breathe();
  // geometry from the real logo, extruded in a worker while the scene is set up here
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${sym.getAttribute('viewBox')}">${sym.innerHTML.replace(/currentColor/g, '#000')}</svg>`;
  const shapes: InstanceType<typeof THREE.Shape>[] = []; new SVGLoader().parse(svg).paths.forEach((p) => SVGLoader.createShapes(p).forEach((sh) => shapes.push(sh)));
  const extruded = extrude(shapes.map((sh) => sh.toJSON()));
  await breathe();
  const cv = canvas ?? document.createElement('canvas');
  cv.className = 'mark3'; cv.id = 'mark3'; cv.setAttribute('aria-hidden', 'true');
  canvas = cv;

  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.92;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  await breathe();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  await breathe();
  const camera = new THREE.PerspectiveCamera(26, 1, 10, 5000); camera.position.set(0, 0, 1010);
  // the mesh's attributes stay empty until the worker sends them, so the shaders can compile meanwhile
  const geo = new THREE.BufferGeometry();
  for (const [name, itemSize] of ATTRIBUTES) geo.setAttribute(name, new THREE.BufferAttribute(new Float32Array(0), itemSize));
  const face = new THREE.MeshPhysicalMaterial({ color: 0xE3DCD0, roughness: 0.48, metalness: 0.0, clearcoat: 0.35, clearcoatRoughness: 0.32, envMapIntensity: 0.32 });
  const side = new THREE.MeshPhysicalMaterial({ color: 0x8F8578, roughness: 0.3, metalness: 0.35, clearcoat: 0.9, clearcoatRoughness: 0.15, envMapIntensity: 1.0 });
  const mesh = new THREE.Mesh(geo, [face, side]); mesh.rotation.x = Math.PI; // SVG y runs down
  const pivot = new THREE.Group(); pivot.add(mesh); scene.add(pivot);
  // light: warm key that follows the pointer, burnt orange + indigo rims from the hero's own lights
  const key = new THREE.DirectionalLight(0xFFF2E2, 2.6); key.position.set(-480, 520, 380); scene.add(key);
  const rimO = new THREE.DirectionalLight(0xC96832, 3.2); rimO.position.set(560, 260, -260); scene.add(rimO);
  const rimI = new THREE.DirectionalLight(0x3B5BC4, 2.4); rimI.position.set(-560, -320, -200); scene.add(rimI);
  scene.add(new THREE.AmbientLight(0xffffff, 0.12));
  let dirty = true;
  function size() { const w = cv.clientWidth || 1, h = cv.clientHeight || 1; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); dirty = true; }
  // motion: one settle on entry, then a gentle tilt toward the pointer (or a finger), never a spin
  let tx = 0, ty = 0, cx = 0, cy = 0, t0 = 0, intro = !rm, drag: { x: number; y: number; x0: number; y0: number } | null = null;
  // a finger turns it 1.7× as far as the mouse, over 90px of travel (the mouse: the prototype's tilt)
  const reach = fine ? 1 : 1.7, DRAG_PX = 90;
  const move = (e: PointerEvent) => {
    loop();
    if (drag) { tx = Math.max(-1, Math.min(1, drag.x0 + (e.clientX - drag.x) / DRAG_PX)); ty = Math.max(-1, Math.min(1, drag.y0 + (e.clientY - drag.y) / DRAG_PX)); return; }
    if (!fine || !rw) return; const r = rw.getBoundingClientRect();
    tx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (innerWidth * 0.45)));
    ty = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (innerHeight * 0.55)));
  };
  const endDrag = () => { if (drag) { drag = null; tx = 0; ty = 0; } loop(); };
  // the canvas is kept across pages, but it follows the pointer and its size only while Home is shown
  listen = (signal) => {
    const o = { passive: true, signal };
    const ro = new ResizeObserver(() => { size(); loop(); }); ro.observe(cv);
    addEventListener('pointermove', move, o);
    cv.addEventListener('pointerdown', (e) => { if (fine) return; drag = { x: e.clientX, y: e.clientY, x0: tx, y0: ty }; }, o);
    addEventListener('pointerup', endDrag, o); addEventListener('pointercancel', endDrag, o);
    document.addEventListener('mouseleave', () => { tx = 0; ty = 0; }, o);
    signal.addEventListener('abort', () => { ro.disconnect(); io?.disconnect(); endDrag(); }, { once: true });
  };
  let visible = true;
  io = new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) loop(); }, { threshold: 0 });
  let raf = 0;
  loop = () => { if (!raf) raf = requestAnimationFrame(tick); };
  function tick(now: number) {
    raf = 0; if (!visible || document.hidden || !cv.isConnected || !cv.offsetParent) return;
    if (!t0) t0 = now;
    const k = rm ? 1 : drag ? 0.16 : 0.06; cx += (tx - cx) * k; cy += (ty - cy) * k;
    let iy = 0, ix = 0, iz = 0;
    if (intro) { const q = Math.min(1, (now - t0) / 1900), e = 1 - Math.pow(1 - q, 4); iy = -0.55 * (1 - e); ix = 0.22 * (1 - e); iz = -260 * (1 - e); if (q >= 1) intro = false; }
    pivot.rotation.y = 0.24 + cx * 0.5 * reach + iy; pivot.rotation.x = -0.16 + cy * 0.34 * reach + ix; pivot.position.z = iz;
    key.position.set(-480 + cx * 520, 520 - cy * 360, 380);
    renderer.render(scene, camera);
    const moving = intro || Math.abs(tx - cx) > 0.0005 || Math.abs(ty - cy) > 0.0005;
    if (moving || dirty) { dirty = false; raf = requestAnimationFrame(tick); }
  }
  // compiled without holding the main thread where the browser can (KHR_parallel_shader_compile, most
  // phones): otherwise the first render waits for the shaders and the page stops answering meanwhile
  const compiled = renderer.compileAsync(scene, camera);
  const data = await extruded;
  await compiled;
  for (const [name, itemSize] of ATTRIBUTES) geo.setAttribute(name, new THREE.BufferAttribute(data[name], itemSize));
  for (const g of data.groups) geo.addGroup(g.start, g.count, g.materialIndex);
  size();
  renderer.render(scene, camera);
  ready = true;
}

const ATTRIBUTES = [['position', 3], ['normal', 3], ['uv', 2]] as const;

/**
 * Hands the main thread back between the set-up's heavy steps (SEO audit, 9 Nov 2026: in one block they held it
 * for seconds on slow phones, so the hero photo painted late and taps waited). After the next frame, or 50ms
 * in a hidden tab, where frames stop.
 */
const breathe = () => new Promise<void>((resolve) => {
  let done = false;
  const go = () => { if (!done) { done = true; resolve(); } };
  requestAnimationFrame(() => setTimeout(go, 0));
  setTimeout(go, 50);
});

/** Runs fn when the browser is idle after the page's first paint, and within `ms` at the latest. */
const whenIdle = (fn: () => void, ms: number) => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: ms }) : setTimeout(fn, Math.min(ms, 200)));

/**
 * Starts the worker that extrudes the mesh (hero-mesh.worker.ts), so its script loads alongside
 * three.js. `extrude` sends it the logo's shapes and resolves with the mesh's arrays.
 */
function mesher() {
  const worker = new Worker(new URL('./hero-mesh.worker.ts', import.meta.url), { type: 'module' });
  const reply = new Promise<MeshData>((resolve, reject) => {
    worker.onmessage = (e: MessageEvent<MeshData>) => resolve(e.data);
    worker.onerror = (e) => reject(new Error(`mesh worker: ${e.message || 'failed to load'}`));
    worker.onmessageerror = () => reject(new Error('mesh worker: unreadable reply'));
  });
  reply.catch(() => {}); // a worker that failed before it was asked is reported when it is asked
  return {
    extrude: (shapes: unknown[]) => { worker.postMessage(shapes); return reply; },
    stop: () => worker.terminate(),
  };
}

/** Puts the (one) 3D canvas into the home page on screen and starts watching it until it is left. */
function attach(wrap: HTMLElement, signal: AbortSignal) {
  rw = wrap;
  const slot = wrap.querySelector('canvas.mark3');
  if (canvas && slot && slot !== canvas) slot.replaceWith(canvas);
  io?.disconnect(); io?.observe(wrap);
  listen(signal);
  wrap.classList.add('m3on');
  loop();
}

export const heroMarkFeature: Feature = {
  prepare(doc) {
    const wrap = doc.querySelector<HTMLElement>('.hero .ringwrap'); if (!wrap) return;
    if (ready) wrap.classList.add('m3on');
  },
  mount(signal) {
    const wrap = document.querySelector<HTMLElement>('.hero .ringwrap');
    if (!wrap) return;
    if (ready) { attach(wrap, signal); return; }
    // no WebGL, or the 3D mark already failed: the flat mark draws itself (again on each visit,
    // as the prototype's CSS sweep restarted whenever Home came back)
    if (!hasGL() || failed) { wrap.classList.remove('m3wait'); return; }
    // wait briefly for three.js, otherwise draw the flat mark; once it has arrived, wait for the build
    if (!canvas) canvas = wrap.querySelector('canvas.mark3');
    wrap.classList.add('m3wait');
    let expired = false;
    const flat = () => { if (!wrap.classList.contains('m3on')) wrap.classList.remove('m3wait'); };
    // setting up the scene still takes the main thread, so after a page change it waits for the wipe
    const delay = arrival === 'load' ? 0 : WIPE_CLEAR_MS;
    later(signal, () => { expired = true; if (!started || failed) flat(); }, 2600 + delay);
    // and on a first load it waits for the browser to be idle (within 800ms), so the hero photo paints first
    const start = () => ensureBuilt().then(() => {
      if (signal.aborted || !wrap.isConnected || !wrap.classList.contains('m3wait')) return;
      if (ready) attach(wrap, signal); else if (expired) flat();
    });
    later(signal, () => (arrival === 'load' && !building ? whenIdle(() => { if (!signal.aborted) start(); }, 800) : start()), delay);
  },
};
