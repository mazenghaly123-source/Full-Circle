// The hoodie and the zip hoodie, live in 3D: a real pattern sewn and hung in a cloth simulation (sewn-hoodie.ts, sewn-cloth.ts).
// Mazen's pick (27 Dec 2026) over the photographed ones every other piece is (turntable.ts). Lit as the hero's mark is, warm
// key with burnt orange and indigo rims. It answers as a turntable does, in the same degrees: 15 is its front, 195 its back.
import { fine, rm } from '../core/util';
import type { Picks } from '../../data/builder';
import { sewHoodie } from './sewn-hoodie';
import type { Garment } from './sewn-cloth';
import regular from '../../assets/models/hoodie-regular.fcm?url';
import oversized from '../../assets/models/hoodie-oversized.fcm?url';
import boxy from '../../assets/models/hoodie-boxy.fcm?url';

export type Look = { picks: Picks; colour: string; metal: string };

/** The fits with a model of their own; slim and cropped are the regular one, taken in or cut shorter. */
const MODELS: Record<string, string> = { Regular: regular, Oversized: oversized, Boxy: boxy };
/** How it stands at 15 degrees: turned a little to its side. */
const FRONT = 15, REST = -0.36, RAD = Math.PI / 180;
const yawAt = (deg: number) => REST - (deg - FRONT) * RAD;

/** `near` draws it closer, to fill a frame of its own as the photographed pieces do. */
export async function sewn(canvas: HTMLCanvasElement, { turned, mouse = true, near = 1 }: { turned?: () => void; mouse?: boolean; near?: number } = {}) {
  const THREE = await import('three');
  const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');
  // the logo is painted in the page's headline face, so the face has to be in first
  const face = getComputedStyle(document.querySelector('.wide') ?? document.body).fontFamily;
  await document.fonts?.load(`700 40px ${face}`, 'LOGO').catch(() => { /* painted in the fallback */ });

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  const sharp = Math.min(devicePixelRatio, 2); let ratio = sharp;
  renderer.setPixelRatio(sharp);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer), surround = () => { scene.environment = pm.fromScene(new RoomEnvironment(renderer), 0.04).texture; };
  surround();
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 50); camera.position.set(0, 0, 6.4); camera.zoom = near;
  const sun = (hex: number, power: number, x: number, y: number, z: number) => { const l = new THREE.DirectionalLight(hex, power); l.position.set(x, y, z); scene.add(l); return l; };
  const key = sun(0xfff2e2, 2.6, -4.2, 5, 4.4);
  sun(0xfff6ec, 0.6, 2, 0.5, 5); sun(0xc96832, 3.5, 5.6, 2.6, -2.6); sun(0x3b5bc4, 2.85, -5.6, -3.2, -2);
  scene.add(new THREE.AmbientLight(0xffffff, 0.1));
  // its folds are real, so the key light throws real shadows into them
  const small = matchMedia('(max-width: 900px)').matches;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; key.castShadow = true;
  key.shadow.mapSize.setScalar(small ? 1024 : 2048); key.shadow.bias = small ? -0.0014 : -0.001; key.shadow.normalBias = small ? 0.005 : 0.003; key.shadow.radius = small ? 4 : 6;
  Object.assign(key.shadow.camera, { left: -1.4, bottom: -1.4, right: 1.4, top: 1.4, near: 3, far: 12 });
  const pivot = new THREE.Group(); scene.add(pivot);

  // ---- turning: a drag, all the way round; it stays where it is left ----
  const on = new AbortController(), o = { signal: on.signal };
  let yaw = REST, ty = REST, pitch = 0.06, tp = 0.06, raf = 0, over = false, held: { x: number; y: number; a: number; b: number } | null = null, before = 0, slow = 0, side = -1;
  const pixels = (r: number) => { if (r !== ratio) { ratio = r; renderer.setPixelRatio(r); } };
  const draw = () => {
    pivot.rotation.set(pitch, yaw, 0); renderer.render(scene, camera);
    const now = ((Math.round((FRONT - (yaw - REST) / RAD) / 15) % 24) + 24) % 24;
    if (worn) canvas.dataset.side = String(now);
    if (now !== side) { side = now; turned?.(); }
  };
  const frame = (now = 0) => {
    raf = 0; if (over) return;
    const k = rm ? 1 : 0.14;
    yaw += (ty - yaw) * k; pitch += (tp - pitch) * k;
    const turning = Math.abs(ty - yaw) > 2e-3 || Math.abs(tp - pitch) > 2e-3;
    // a device that draws it slowly turns it in fewer pixels, and draws it whole again once it is still
    if (turning) { if (before && now - before > 45) slow++; else if (before) slow = Math.max(0, slow - 1); before = now; } else before = 0;
    pixels(turning && slow > 4 ? Math.max(0.75, sharp * 0.5) : sharp);
    draw();
    if (turning) raf = requestAnimationFrame(frame);
  };
  const go = () => { if (!raf && !over) raf = requestAnimationFrame(frame); };
  canvas.addEventListener('pointerdown', (e) => { if (e.button || (!mouse && e.pointerType === 'mouse')) return; held = { x: e.clientX, y: e.clientY, a: ty, b: tp }; canvas.setPointerCapture(e.pointerId); }, o);
  canvas.addEventListener('pointermove', (e) => {
    if (!held) return;
    ty = held.a + (e.clientX - held.x) * (fine ? 0.008 : 0.014); tp = Math.max(-0.35, Math.min(0.35, held.b + (e.clientY - held.y) * 0.004)); go();
  }, o);
  for (const ev of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(ev, () => { held = null; }, o);
  canvas.addEventListener('keydown', (e) => { const d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0; if (d) { ty += d * 15 * RAD; e.preventDefault(); go(); } }, o);
  canvas.addEventListener('webglcontextrestored', () => { surround(); go(); }, o);

  // ---- the models: each is asked for once, the first time a fit needs it ----
  const models = new Map<string, Promise<Garment>>();
  let wanted: Look | null = null, worn: Garment | null = null;
  const modelOf = (fit: string) => {
    const url = MODELS[fit] ?? regular; let m = models.get(url);
    if (!m) { m = fetch(url).then((r) => { if (!r.ok) throw new Error(`${url}: ${r.status}`); return r.arrayBuffer(); }).then((b) => sewHoodie(THREE, b, face)); m.catch(() => models.delete(url)); models.set(url, m); }
    return m;
  };
  const size = (w: number, h: number) => { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  const put = (g: Garment, l: Look) => { if (worn !== g) { if (worn) pivot.remove(worn.group); pivot.add(g.group); worn = g; } g.dress(l); };

  return {
    /** Dresses it. The fit on show stays until the new one's model is here. */
    async show(l: Look): Promise<boolean> {
      wanted = l;
      const g = await modelOf(l.picks.fit);
      if (over || wanted !== l) return false;
      put(g, l); cancelAnimationFrame(raf); raf = 0; draw(); go();
      return true;
    },
    /** Turns it to an angle, the shorter way round. */
    turn(deg: number, now = false) {
      const goal = yawAt(deg), whole = Math.PI * 2;
      ty = goal + Math.round((yaw - goal) / whole) * whole; tp = 0.06;
      if (now || rm) { yaw = ty; pitch = tp; }
      go();
    },
    /** True while it is seen from behind. */
    behind: () => Math.cos(ty) < 0,
    resize() { const w = canvas.clientWidth, h = canvas.clientHeight; if (w && h) { size(w, h); go(); } },
    /** A still of a look, as a picture for the spec sheet. */
    async still(l: Look, deg: number): Promise<string> {
      put(await modelOf(l.picks.fit), l);
      renderer.setPixelRatio(1); size(canvas.width, canvas.height); yaw = ty = yawAt(deg); pitch = tp = 0.06; draw();
      return canvas.toDataURL('image/webp', 0.9);
    },
    dispose() {
      over = true; on.abort(); cancelAnimationFrame(raf);
      for (const m of models.values()) m.then((g) => g.dispose(), () => {});
      pm.dispose(); renderer.dispose(); renderer.forceContextLoss();
    },
  };
}
export type Sewn = Awaited<ReturnType<typeof sewn>>;
