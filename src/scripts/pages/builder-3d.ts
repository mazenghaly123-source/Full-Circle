// Design your sample: the piece in 3D, lit as the hero's mark is (warm key, burnt orange and indigo rims). The
// hoodies are sewn garments (builder-cloth.ts). For every other piece the flat's outline is inflated into a soft
// front and back, dressed in a drawn fabric, the piece's seams, rib, zip, metal, logo and label. It turns with a
// drag, all the way round, and never on its own; it turns itself only to show a logo that goes on the back.
import { fine, rm } from '../core/util';
import type { Picks, Weave } from '../../data/builder';
import { UH, UW, X0, Y0, black, details, mulberry, toUnits, white, type At, type Side } from './builder-paint';
import type { Garment, Three } from './builder-cloth';
import regular from '../../assets/models/hoodie-regular.fcm?url';
import oversized from '../../assets/models/hoodie-oversized.fcm?url';
import boxy from '../../assets/models/hoodie-boxy.fcm?url';
import straight from '../../assets/models/jeans-straight.fcm?url';
import wide from '../../assets/models/jeans-wide.fcm?url';

export type Look = { key: string; picks: Picks; front: Side; back: Side; /** the same, front and back, in the regular fit: a sewn garment is fitted itself */ plain: [front: Side, back: Side]; weave: Weave; colour: string; /** the denim's wash or the fabric's finish */ wash: string; pants: boolean };

/** The pieces that are sewn garments: who sews them, and the model of each fit that has its own (the first for the rest). */
const HOODIE = { sew: () => import('./builder-hoodie').then((m) => m.sewHoodie), models: { Regular: regular, Oversized: oversized, Boxy: boxy } as Record<string, string> };
const piece = (models: Record<string, string>) => ({ sew: () => import('./builder-sewn').then((m) => m.sewPiece), models });
const SEWN: Record<string, { sew: () => Promise<(THREE: Three, bytes: ArrayBuffer, face: string) => Promise<Garment>>; models: Record<string, string> }> = {
  hoodie: HOODIE, ziphoodie: HOODIE, jeans: piece({ Straight: straight, Wide: wide, Baggy: wide }),
};
/** The model a look wears; none where the piece is drawn, or the browser cannot open one. */
const sewnOf = (l: Look) => { const s = SEWN[l.key]; return s && 'DecompressionStream' in window ? s.models[l.picks.fit] ?? Object.values(s.models)[0] : ''; };

/** One of the flat's units in the scene, where its outline is inflated. */
const WORLD = 0.01;
const TEX = 1024, HM = 256;
/** How it stands: turned a little to its side, seen from the front or from behind. */
const REST = -0.36;

/** `arrived` is called when a sewn garment that `set` was waiting for is on the stage. */
export async function create3d(canvas: HTMLCanvasElement, arrived: () => void) {
  const THREE = await import('three');
  const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');
  // the logo is painted in the page's headline face, so the face has to be in first
  const face = getComputedStyle(document.querySelector('.dys-top h1') ?? document.body).fontFamily;
  await document.fonts?.load(`700 40px ${face}`, 'LOGO').catch(() => { /* painted in the fallback */ });

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 50); camera.position.set(0, 0, 6.4);
  const key = new THREE.DirectionalLight(0xfff2e2, 2.4); key.position.set(-4.8, 5.2, 3.8); scene.add(key);
  const fill = new THREE.DirectionalLight(0xfff6ec, 0.7); fill.position.set(2, 0.5, 5); scene.add(fill);
  const rimO = new THREE.DirectionalLight(0xc96832, 3.0); rimO.position.set(5.6, 2.6, -2.6); scene.add(rimO);
  const rimI = new THREE.DirectionalLight(0x3b5bc4, 2.4); rimI.position.set(-5.6, -3.2, -2); scene.add(rimI);
  const ambient = new THREE.AmbientLight(0xffffff, 0.18); scene.add(ambient);
  // a sewn garment has real folds, so its key light throws real shadows into them
  const small = matchMedia('(max-width: 900px)').matches;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  key.shadow.mapSize.setScalar(small ? 1024 : 2048); key.shadow.bias = small ? -0.0014 : -0.001; key.shadow.normalBias = small ? 0.005 : 0.003; key.shadow.radius = small ? 4 : 6;
  Object.assign(key.shadow.camera, { left: -1.4, bottom: -1.4, right: 1.4, top: 1.4, near: 3, far: 12 });
  const light = (sewn: boolean) => {
    if (sewn) key.position.set(-4.2, 5, 4.4); else key.position.set(-4.8, 5.2, 3.8);
    key.castShadow = sewn; key.intensity = sewn ? 2.6 : 2.4; fill.intensity = sewn ? 0.6 : 0.7; rimO.intensity = sewn ? 3.5 : 3; rimI.intensity = sewn ? 2.85 : 2.4; ambient.intensity = sewn ? 0.1 : 0.18;
  };

  const pivot = new THREE.Group(); scene.add(pivot);
  const geo = new THREE.PlaneGeometry(UW * WORLD, UH * WORLD, 160, 160);
  const base = geo.attributes.position.array.slice() as Float32Array;
  const mk = () => new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0, alphaTest: 0.5, envMapIntensity: 0.35, side: THREE.FrontSide });
  const frontMat = mk(), backMat = mk();
  const front = new THREE.Mesh(geo, frontMat), back = new THREE.Mesh(geo, backMat);
  back.scale.z = -1;
  const stand = new THREE.Group(); stand.add(front, back); pivot.add(stand);
  let shaped = '';

  // ---- drawing ----
  const cv = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const maskC = cv(TEX, TEX), hmC = cv(HM, HM);
  const tex = (c: HTMLCanvasElement, srgb = false) => { const x = new THREE.CanvasTexture(c); if (srgb) x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4; return x; };
  const maskT = tex(maskC);
  /** One face's colour and height, painted on its own canvases. */
  const faces = [{ mat: frontMat, back: false }, { mat: backMat, back: true }].map(({ mat, back }) => {
    const colour = cv(TEX, TEX), bump = cv(TEX, TEX), colourT = tex(colour, true), bumpT = tex(bump);
    mat.map = colourT; mat.bumpMap = bumpT; mat.alphaMap = maskT; mat.bumpScale = 2.2;
    return { mat, back, colour, bump, colourT, bumpT };
  });

  function fabric(ctx: CanvasRenderingContext2D, l: Look, grey: boolean) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = grey ? '#808080' : l.colour; ctx.fillRect(0, 0, TEX, TEX);
    const rnd = mulberry(7), kind = l.weave, a = (soft: number, high: number) => (grey ? high : soft);
    const specks = (n: number, s: number, soft: number, high: number) => { for (let i = 0; i < n; i++) { ctx.fillStyle = rnd() > 0.5 ? white(a(soft, high)) : black(a(soft, high)); ctx.fillRect(rnd() * TEX, rnd() * TEX, s, s); } };
    const diagonal = (step: number, slope: number, soft: number) => {
      ctx.lineWidth = 1.1; ctx.strokeStyle = white(a(soft, 0.35));
      for (let k = -TEX; k < TEX * 2; k += step) { ctx.beginPath(); ctx.moveTo(k, 0); ctx.lineTo(k + TEX * slope, TEX); ctx.stroke(); }
    };
    if (kind === 'denim') {
      diagonal(3.2, 0.75, 0.09);
      for (let i = 0; i < 900; i++) { ctx.fillStyle = white(0.04 + rnd() * 0.05); ctx.fillRect(rnd() * TEX, rnd() * TEX, 6 + rnd() * 26, 1.2); }
    } else if (kind === 'twill') diagonal(2.4, -0.55, 0.07);
    else if (kind === 'jersey') for (let x = 0; x < TEX; x += 2.6) { ctx.fillStyle = (Math.round(x / 2.6) % 2 ? white : black)(a(0.05, 0.25)); ctx.fillRect(x, 0, 1.3, TEX); }
    else if (kind === 'pique') for (let y = 0, r = 0; y < TEX; y += 5, r++) for (let x = r % 2 ? 3 : 0; x < TEX; x += 6) { ctx.fillStyle = black(a(0.13, 0.5)); ctx.fillRect(x, y, 2.6, 2.6); }
    else if (kind === 'plain' || kind === 'linen') {
      const step = kind === 'linen' ? 4.4 : 2.6, soft = kind === 'linen' ? 0.07 : 0.035;
      for (let k = 0; k < TEX; k += step) { const v = kind === 'linen' ? rnd() * soft * 2 : soft; ctx.fillStyle = white(a(v, 0.1 + v * 3)); ctx.fillRect(k, 0, step / 2, TEX); ctx.fillStyle = black(a(v, 0.1 + v * 3)); ctx.fillRect(0, k, TEX, step / 2); }
      if (kind === 'linen') for (let i = 0; i < 420; i++) { ctx.fillStyle = white(a(0.08, 0.3)); const long = 20 + rnd() * 70; if (rnd() > 0.5) ctx.fillRect(rnd() * TEX, rnd() * TEX, long, 1.6); else ctx.fillRect(rnd() * TEX, rnd() * TEX, 1.6, long); }
    } else if (kind === 'leather') {
      for (let i = 0; i < 9000; i++) { ctx.strokeStyle = black(a(0.05, 0.28)); ctx.lineWidth = 0.9; const x = rnd() * TEX, y = rnd() * TEX, r = 2 + rnd() * 3.4; ctx.beginPath(); ctx.arc(x, y, r, rnd() * 6.3, rnd() * 6.3 + 2.4); ctx.stroke(); }
    } else if (kind === 'nylon') { const g = ctx.createLinearGradient(0, 0, TEX, TEX); g.addColorStop(0, white(0.06)); g.addColorStop(1, black(0.08)); ctx.fillStyle = g; ctx.fillRect(0, 0, TEX, TEX); }
    else specks(26000, kind === 'terry' ? 1.6 : 2.2, 0.05, 0.3);
    if (grey) return;
    // the wash or the finish: faded where it wears, or mottled
    if (/Stone|Vintage|Light|Bleach|Washed/.test(l.wash)) {
      toUnits(ctx, { size: TEX });
      const spots: [number, number, number, number][] = l.pants ? [[74, 92, 24, 60], [126, 92, 24, 60], [74, 150, 16, 22], [126, 150, 16, 22]] : [[100, 110, 58, 60], [40, 110, 14, 40], [160, 110, 14, 40]];
      for (const [x, y, rx, ry] of spots) { ctx.save(); ctx.translate(x, y); ctx.scale(rx, ry); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, white(0.2)); g.addColorStop(1, white(0)); ctx.fillStyle = g; ctx.fillRect(-1, -1, 2, 2); ctx.restore(); }
    } else if (/Acid/.test(l.wash)) for (let i = 0; i < 260; i++) { const x = rnd() * TEX, y = rnd() * TEX, r = 12 + rnd() * 46, g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, white(0.05 + rnd() * 0.16)); g.addColorStop(1, white(0)); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
    else if (/Pigment/.test(l.wash)) specks(5000, 5, 0.035, 0);
  }

  // height: soft, rounded edges and a low dome, a few gentle folds; flat outside the outline
  function heights(d: string): Float32Array {
    const ctx = hmC.getContext('2d', { willReadFrequently: true })!;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, HM, HM);
    toUnits(ctx, { size: HM }); ctx.fillStyle = '#fff'; ctx.fill(new Path2D(d));
    const px = ctx.getImageData(0, 0, HM, HM).data, n = HM * HM, D = new Float32Array(n), BIG = 1e6;
    for (let i = 0; i < n; i++) D[i] = px[i * 4] > 127 ? BIG : 0;
    // chamfer distance (3-4), two passes
    for (let y = 0; y < HM; y++) for (let x = 0; x < HM; x++) {
      const i = y * HM + x; if (!D[i]) continue;
      let v = D[i];
      if (x > 0) v = Math.min(v, D[i - 1] + 3);
      if (y > 0) { v = Math.min(v, D[i - HM] + 3); if (x > 0) v = Math.min(v, D[i - HM - 1] + 4); if (x < HM - 1) v = Math.min(v, D[i - HM + 1] + 4); }
      D[i] = v;
    }
    for (let y = HM - 1; y >= 0; y--) for (let x = HM - 1; x >= 0; x--) {
      const i = y * HM + x; if (!D[i]) continue;
      let v = D[i];
      if (x < HM - 1) v = Math.min(v, D[i + 1] + 3);
      if (y < HM - 1) { v = Math.min(v, D[i + HM] + 3); if (x < HM - 1) v = Math.min(v, D[i + HM + 1] + 4); if (x > 0) v = Math.min(v, D[i + HM - 1] + 4); }
      D[i] = v;
    }
    const perUnit = HM / UW, H = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const d = D[i] / 3 / perUnit; // in flat units
      if (d <= 0) { H[i] = 0; continue; }
      const e = Math.min(d / 9, 1), x = (i % HM) / HM, y = Math.floor(i / HM) / HM;
      H[i] = 0.075 * (1 - (1 - e) ** 2) + 0.05 * Math.sqrt(Math.min(d, 40) / 40) + e * 0.007 * Math.sin(x * 31 + y * 9) * Math.sin(y * 23 - x * 5);
    }
    return H;
  }

  function shape(d: string) {
    const H = heights(d), pos = geo.attributes.position;
    for (let k = 0; k < pos.count; k++) {
      const x = base[k * 3], y = base[k * 3 + 1];
      const u = ((x / WORLD + UW / 2) / UW) * (HM - 1), v = ((UH / 2 - y / WORLD) / UH) * (HM - 1);
      const x0 = Math.max(0, Math.floor(u)), y0 = Math.max(0, Math.floor(v)), fx = Math.max(0, u - x0), fy = Math.max(0, v - y0), at = (xx: number, yy: number) => H[Math.min(HM - 1, yy) * HM + Math.min(HM - 1, xx)];
      const h = at(x0, y0) * (1 - fx) * (1 - fy) + at(x0 + 1, y0) * fx * (1 - fy) + at(x0, y0 + 1) * (1 - fx) * fy + at(x0 + 1, y0 + 1) * fx * fy;
      pos.setZ(k, h);
    }
    pos.needsUpdate = true; geo.computeVertexNormals();
    // centre the piece on its own box
    const { x, y } = boxCentre(d);
    stand.position.set(-(x - (X0 + UW / 2)) * WORLD, (y - (Y0 + UH / 2)) * WORLD, 0);
    const m = maskC.getContext('2d')!;
    m.setTransform(1, 0, 0, 1, 0, 0); m.fillStyle = '#000'; m.fillRect(0, 0, TEX, TEX); toUnits(m, { size: TEX }); m.fillStyle = '#fff'; m.fill(new Path2D(d));
    maskT.needsUpdate = true;
  }

  function paint(l: Look) {
    // a dark piece on the dark stage is lit more, so its folds still read
    const c = parseInt(l.colour.slice(1), 16), lum = 0.299 * (c >> 16) + 0.587 * ((c >> 8) & 255) + 0.114 * (c & 255);
    renderer.toneMappingExposure = 1 + 0.85 * Math.max(0, 1 - lum / 70);
    for (const f of faces) {
      const s = f.back ? l.back : l.front, at: At = { size: TEX, mirrored: f.back };
      for (const [c, grey] of [[f.colour, false], [f.bump, true]] as const) { const ctx = c.getContext('2d')!; fabric(ctx, l, grey); details(ctx, face, l, s, grey, at); }
      f.colourT.needsUpdate = f.bumpT.needsUpdate = true;
      f.mat.roughness = l.weave === 'nylon' ? 0.42 : l.weave === 'leather' ? 0.48 : l.weave === 'denim' ? 0.86 : 0.94;
      f.mat.envMapIntensity = l.weave === 'nylon' || l.weave === 'leather' ? 0.6 : 0.35;
    }
  }

  // ---- motion: a drag turns it, all the way round; it stays where it is left ----
  let yaw = REST - 0.1, pitch = 0.08, ty = REST, tp = 0.06, raf = 0, drag: { x: number; y: number; a: number; b: number } | null = null, behind = false;
  // a device that draws it slowly turns it in fewer pixels, and draws it whole again once it is still
  const sharp = Math.min(devicePixelRatio, 2); let ratio = sharp, before = 0, slow = 0;
  const pixels = (r: number) => { if (r !== ratio) { ratio = r; renderer.setPixelRatio(r); } };
  const frame = (now = 0) => {
    raf = 0;
    const k = rm ? 1 : 0.14;
    yaw += (ty - yaw) * k; pitch += (tp - pitch) * k;
    const turning = Math.abs(ty - yaw) > 2e-3 || Math.abs(tp - pitch) > 2e-3;
    if (turning) { if (before && now - before > 45) slow++; else if (before) slow = Math.max(0, slow - 1); before = now; } else before = 0;
    pixels(turning && slow > 4 ? Math.max(0.75, sharp * 0.5) : sharp);
    pivot.rotation.set(pitch, yaw, 0);
    renderer.render(scene, camera);
    if (turning) raf = requestAnimationFrame(frame);
  };
  const go = () => { if (!raf) raf = requestAnimationFrame(frame); };
  /** Turns to the front or the back by the shorter way. */
  const face3 = (back: boolean) => { const goal = back ? Math.PI + REST : REST, turn = Math.PI * 2; ty = goal + Math.round((yaw - goal) / turn) * turn; tp = 0.06; };
  const down = (e: PointerEvent) => { drag = { x: e.clientX, y: e.clientY, a: ty, b: tp }; canvas.setPointerCapture(e.pointerId); };
  const move = (e: PointerEvent) => {
    if (!drag) return;
    ty = drag.a + (e.clientX - drag.x) * (fine ? 0.008 : 0.014);
    tp = Math.max(-0.35, Math.min(0.35, drag.b + (e.clientY - drag.y) * 0.004));
    go();
  };
  const up = () => { drag = null; };
  const keys = (e: KeyboardEvent) => { const d = e.key === 'ArrowLeft' ? -0.3 : e.key === 'ArrowRight' ? 0.3 : 0; if (d) { ty += d; e.preventDefault(); go(); } };
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('keydown', keys);
  canvas.style.touchAction = 'pan-y'; canvas.tabIndex = 0;
  const size = () => { const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); go(); };
  const ro = new ResizeObserver(size); ro.observe(canvas); size();

  // ---- the sewn garments: each model is asked for once, the first time a look needs it ----
  const models = new Map<string, Garment | null>(), coming = new Set<string>();
  let now: Look | null = null, worn: Garment | null = null, wornBy = '', over = false;
  async function fetchModel(url: string, key: string) {
    coming.add(url);
    try {
      const [sew, res] = await Promise.all([SEWN[key].sew(), fetch(url)]);
      if (!res.ok) throw new Error(url);
      models.set(url, await sew(THREE, await res.arrayBuffer(), face));
    } catch { models.set(url, null); /* the drawn one stands in */ }
    coming.delete(url);
    if (over) { models.get(url)?.dispose(); return; }
    if (now && sewnOf(now) === url) { put(now); go(); arrived(); }
  }
  /** Puts a look on the stage; false while its garment is still on the way. */
  function put(l: Look): boolean {
    now = l;
    const url = sewnOf(l), model = url ? models.get(url) : null;
    if (url && model === undefined && !coming.has(url)) void fetchModel(url, l.key);
    // another fit of the piece stays on until its own model is here
    const g = model ?? (url && model === undefined && SEWN[wornBy]?.sew === SEWN[l.key].sew && (wornBy === l.key || SEWN[wornBy] === SEWN[l.key]) ? worn : null);
    if (url && model === undefined && !g) return false;
    if (worn !== g) { if (worn) pivot.remove(worn.group); if (g) pivot.add(g.group); worn = g; light(!!g); }
    if (g) wornBy = l.key;
    stand.visible = !g;
    if (g) { g.dress(l); return true; }
    if (shaped !== l.front.outline) { shaped = l.front.outline; shape(shaped); }
    paint(l);
    return true;
  }

  return {
    set(l: Look, back: boolean) {
      if (back !== behind) { behind = back; face3(back); }
      const drawn = put(l); if (drawn) go();
      return drawn;
    },
    resize: size,
    dispose() {
      over = true; for (const g of models.values()) g?.dispose();
      cancelAnimationFrame(raf); ro.disconnect();
      canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up); canvas.removeEventListener('keydown', keys);
      for (const x of [maskT, ...faces.flatMap((f) => [f.colourT, f.bumpT])]) x.dispose();
      geo.dispose(); frontMat.dispose(); backMat.dispose(); pm.dispose(); renderer.dispose();
    },
  };
}

function boxCentre(d: string) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const m of d.matchAll(/(-?\d+\.?\d*)[ ,]+(-?\d+\.?\d*)/g)) { const x = +m[1], y = +m[2]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  return { x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
}
