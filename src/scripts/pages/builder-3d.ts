// Design your sample: the piece in 3D (mock, 8 Dec 2026). Until real models arrive, the flat's outline is
// inflated into a soft front and back, dressed in a drawn fabric, the piece's seams, rib, metal and label,
// and lit as the hero's mark is (warm key, burnt orange and indigo rims). A .glb dropped in replaces it, so a
// model made in Blender or 3ds Max can be seen here in the same light. It turns with a drag, never on its own.
import { fine, rm } from '../core/util';

export type Look = {
  outline: string;
  lines: { d: string; k: string }[];
  dots: { x: number; y: number; r: number; k: string }[];
  label?: [number, number];
  tex: 'denim' | 'fleece' | 'terry' | 'jersey' | 'twill' | 'nylon';
  colour: string;
  metal: string;
};

// the flat's box (viewBox units) the textures and the height map cover
const X0 = -10, Y0 = -6, UW = 220, UH = 222, WORLD = 0.01;
const TEX = 1024, HM = 256;

export async function create3d(canvas: HTMLCanvasElement) {
  const THREE = await import('three');
  const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');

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
  scene.add(new THREE.AmbientLight(0xffffff, 0.18));

  const pivot = new THREE.Group(); scene.add(pivot);
  const geo = new THREE.PlaneGeometry(UW * WORLD, UH * WORLD, 160, 160);
  const base = geo.attributes.position.array.slice() as Float32Array;
  const mk = () => new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0, alphaTest: 0.5, envMapIntensity: 0.35, side: THREE.FrontSide });
  const frontMat = mk(), backMat = mk();
  const front = new THREE.Mesh(geo, frontMat), back = new THREE.Mesh(geo, backMat);
  back.scale.z = -1;
  const stand = new THREE.Group(); stand.add(front, back); pivot.add(stand);
  let model: InstanceType<typeof THREE.Group> | null = null;
  let look: Look | null = null;

  // ---- drawing ----
  const cv = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const colourC = cv(TEX, TEX), backC = cv(TEX, TEX), bumpC = cv(TEX, TEX), maskC = cv(TEX, TEX), hmC = cv(HM, HM);
  const tex = (c: HTMLCanvasElement, srgb = false) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const colourT = tex(colourC, true), backT = tex(backC, true), bumpT = tex(bumpC), maskT = tex(maskC);
  frontMat.map = colourT; frontMat.bumpMap = bumpT; frontMat.alphaMap = maskT;
  backMat.map = backT; backMat.bumpMap = bumpT; backMat.alphaMap = maskT;
  frontMat.bumpScale = backMat.bumpScale = 2.2;

  const toUnits = (ctx: CanvasRenderingContext2D, size: number) => { const s = size / UW; ctx.setTransform(s, 0, 0, s * (UW / UH), -X0 * s, -Y0 * s * (UW / UH)); };

  function fabric(ctx: CanvasRenderingContext2D, kind: Look['tex'], c: string, grey: boolean) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = grey ? '#808080' : c; ctx.fillRect(0, 0, TEX, TEX);
    const rnd = mulberry(7);
    const light = grey ? 'rgba(255,255,255,' : 'rgba(255,255,255,', dark = 'rgba(0,0,0,';
    if (kind === 'denim' || kind === 'twill') {
      const step = kind === 'denim' ? 3.2 : 2.4, a = kind === 'denim' ? 0.09 : 0.07;
      ctx.lineWidth = 1.1; ctx.strokeStyle = light + (grey ? 0.35 : a) + ')';
      for (let k = -TEX; k < TEX * 2; k += step) { ctx.beginPath(); ctx.moveTo(k, 0); ctx.lineTo(k + TEX * (kind === 'denim' ? 0.75 : -0.55), TEX); ctx.stroke(); }
      if (kind === 'denim') for (let i = 0; i < 900; i++) { ctx.fillStyle = light + (0.04 + rnd() * 0.05) + ')'; ctx.fillRect(rnd() * TEX, rnd() * TEX, 6 + rnd() * 26, 1.2); }
    } else if (kind === 'jersey') {
      for (let x = 0; x < TEX; x += 2.6) { ctx.fillStyle = (Math.round(x / 2.6) % 2 ? light : dark) + (grey ? 0.25 : 0.05) + ')'; ctx.fillRect(x, 0, 1.3, TEX); }
    } else if (kind !== 'nylon') {
      for (let i = 0; i < 26000; i++) { ctx.fillStyle = (rnd() > 0.5 ? light : dark) + (grey ? 0.3 : 0.05) + ')'; const s = kind === 'terry' ? 1.6 : 2.2; ctx.fillRect(rnd() * TEX, rnd() * TEX, s, s); }
    } else {
      const g = ctx.createLinearGradient(0, 0, TEX, TEX); g.addColorStop(0, light + '0.06)'); g.addColorStop(1, dark + '0.08)'); ctx.fillStyle = g; ctx.fillRect(0, 0, TEX, TEX);
    }
  }

  function details(ctx: CanvasRenderingContext2D, l: Look, grey: boolean, backSide: boolean) {
    toUnits(ctx, TEX);
    const stitch = grey ? 'rgba(255,255,255,.6)' : l.tex === 'denim' ? 'rgba(212,160,96,.85)' : 'rgba(255,255,255,.28)';
    for (const line of l.lines) {
      if (backSide && line.k !== 'rib') continue;
      const p = new Path2D(line.d);
      if (line.k === 'rib') {
        ctx.save(); ctx.clip(p); ctx.setTransform(1, 0, 0, 1, 0, 0);
        for (let x = 0; x < TEX; x += 4) { ctx.fillStyle = (Math.round(x / 4) % 2 ? 'rgba(0,0,0,' : 'rgba(255,255,255,') + (grey ? 0.4 : 0.09) + ')'; ctx.fillRect(x, 0, 2, TEX); }
        ctx.restore(); toUnits(ctx, TEX);
        ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 0.5; ctx.stroke(p);
      } else if (line.k === 'fill') {
        ctx.fillStyle = grey ? 'rgba(0,0,0,.3)' : 'rgba(0,0,0,.3)'; ctx.fill(p);
        ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 0.6; ctx.stroke(p);
      } else if (line.k === 'cord') {
        ctx.lineCap = 'round'; ctx.strokeStyle = grey ? '#ffffff' : '#e3dccf'; ctx.lineWidth = 1.8; ctx.stroke(p);
      } else if (line.k === 'stitch') {
        ctx.setLineDash([1.6, 1.1]); ctx.strokeStyle = stitch; ctx.lineWidth = 0.45; ctx.stroke(p); ctx.setLineDash([]);
      } else {
        ctx.strokeStyle = grey ? 'rgba(0,0,0,.9)' : 'rgba(0,0,0,.42)'; ctx.lineWidth = grey ? 0.9 : 0.7; ctx.stroke(p);
        if (!grey) { ctx.save(); ctx.translate(0.5, 0.5); ctx.strokeStyle = 'rgba(255,255,255,.07)'; ctx.lineWidth = 0.5; ctx.stroke(p); ctx.restore(); }
      }
    }
    if (backSide) return;
    for (const d of l.dots) {
      ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      if (d.k === 'eyelet') { ctx.strokeStyle = grey ? '#fff' : l.metal; ctx.lineWidth = 0.6; ctx.stroke(); continue; }
      if (grey) { ctx.fillStyle = '#fff'; ctx.fill(); continue; }
      const g = ctx.createRadialGradient(d.x - d.r * 0.35, d.y - d.r * 0.35, 0, d.x, d.y, d.r);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, d.k === 'cord' ? '#e3dccf' : l.metal); g.addColorStop(1, '#1a1a18');
      ctx.fillStyle = g; ctx.fill();
    }
    if (l.label) {
      const [x, y] = l.label;
      ctx.fillStyle = grey ? '#fff' : '#e8e2d8'; roundRect(ctx, x - 8, y - 3.6, 16, 7.2, 1); ctx.fill();
      if (!grey) { ctx.fillStyle = 'rgba(17,17,15,.75)'; ctx.fillRect(x - 5.5, y - 1.3, 11, 0.8); ctx.fillRect(x - 4, y + 0.6, 8, 0.6); }
    }
  }

  // height: soft, rounded edges and a low dome, a few gentle folds; flat outside the outline
  function heights(l: Look): Float32Array {
    const ctx = hmC.getContext('2d')!;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, HM, HM);
    toUnits(ctx, HM); ctx.fillStyle = '#fff'; ctx.fill(new Path2D(l.outline));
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

  function shape(l: Look) {
    const H = heights(l), pos = geo.attributes.position;
    for (let k = 0; k < pos.count; k++) {
      const x = base[k * 3], y = base[k * 3 + 1];
      const u = ((x / WORLD + UW / 2) / UW) * (HM - 1), v = ((UH / 2 - y / WORLD) / UH) * (HM - 1);
      const x0 = Math.max(0, Math.floor(u)), y0 = Math.max(0, Math.floor(v)), fx = Math.max(0, u - x0), fy = Math.max(0, v - y0), at = (xx: number, yy: number) => H[Math.min(HM - 1, yy) * HM + Math.min(HM - 1, xx)];
      const h = at(x0, y0) * (1 - fx) * (1 - fy) + at(x0 + 1, y0) * fx * (1 - fy) + at(x0, y0 + 1) * (1 - fx) * fy + at(x0 + 1, y0 + 1) * fx * fy;
      pos.setZ(k, h);
    }
    pos.needsUpdate = true; geo.computeVertexNormals();
    // centre the piece on its own box
    const { x, y } = boxCentre(l.outline);
    stand.position.set(-(x - (X0 + UW / 2)) * WORLD, (y - (Y0 + UH / 2)) * WORLD, 0);
  }

  function paint(l: Look) {
    const m = maskC.getContext('2d')!;
    m.setTransform(1, 0, 0, 1, 0, 0); m.fillStyle = '#000'; m.fillRect(0, 0, TEX, TEX); toUnits(m, TEX); m.fillStyle = '#fff'; m.fill(new Path2D(l.outline));
    for (const [c, grey, backSide] of [[colourC, false, false], [backC, false, true], [bumpC, true, false]] as const) {
      const ctx = c.getContext('2d')!;
      fabric(ctx, l.tex, l.colour, grey); details(ctx, l, grey, backSide);
    }
    for (const t of [colourT, backT, bumpT, maskT]) t.needsUpdate = true;
    const r = l.tex === 'nylon' ? 0.42 : l.tex === 'denim' ? 0.86 : 0.94;
    frontMat.roughness = backMat.roughness = r;
  }

  // ---- motion: a drag turns it; it stays where it is left ----
  let yaw = -0.42, pitch = 0.08, ty = -0.32, tp = 0.06, raf = 0, drag: { x: number; y: number; a: number; b: number } | null = null;
  const limit = () => (model ? Infinity : 1.15);
  const frame = () => {
    raf = 0;
    const k = rm ? 1 : 0.14;
    yaw += (ty - yaw) * k; pitch += (tp - pitch) * k;
    pivot.rotation.set(pitch, yaw, 0);
    renderer.render(scene, camera);
    if (Math.abs(ty - yaw) > 1e-4 || Math.abs(tp - pitch) > 1e-4) raf = requestAnimationFrame(frame);
  };
  const go = () => { if (!raf) raf = requestAnimationFrame(frame); };
  const down = (e: PointerEvent) => { drag = { x: e.clientX, y: e.clientY, a: ty, b: tp }; canvas.setPointerCapture(e.pointerId); };
  const move = (e: PointerEvent) => {
    if (!drag) return;
    const L = limit();
    ty = Math.max(-L, Math.min(L, drag.a + (e.clientX - drag.x) * (fine ? 0.008 : 0.012)));
    tp = Math.max(-0.35, Math.min(0.35, drag.b + (e.clientY - drag.y) * 0.004));
    go();
  };
  const up = () => { drag = null; };
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.style.touchAction = 'pan-y';
  const size = () => { const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); go(); };
  const ro = new ResizeObserver(size); ro.observe(canvas); size();

  function tint(l: Look) {
    model?.traverse((o) => {
      const mesh = o as InstanceType<typeof THREE.Mesh>;
      if (!mesh.isMesh) return;
      const mats = (Array.isArray(mesh.material) ? mesh.material : [mesh.material]) as InstanceType<typeof THREE.MeshStandardMaterial>[];
      for (const mat of mats) {
        if (!mat.color) continue;
        const metal = /zip|button|rivet|snap|metal|eyelet|aglet|hardware/i.test(`${mat.name} ${mesh.name}`);
        mat.color.set(metal ? l.metal : l.colour);
        if (metal) { mat.metalness = 0.85; mat.roughness = 0.3; } else { mat.roughness = l.tex === 'nylon' ? 0.42 : 0.9; mat.metalness = 0; }
        mat.needsUpdate = true;
      }
    });
  }

  return {
    set(l: Look) {
      const shapeChanged = !look || look.outline !== l.outline;
      look = l;
      if (model) { tint(l); go(); return; }
      if (shapeChanged) shape(l);
      paint(l); go();
    },
    async glb(file: File) {
      const url = URL.createObjectURL(file);
      try {
        const gltf = await new GLTFLoader().loadAsync(url);
        if (model) pivot.remove(model);
        model = new THREE.Group(); model.add(gltf.scene);
        const box = new THREE.Box3().setFromObject(gltf.scene), sz = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
        gltf.scene.position.sub(c); model.scale.setScalar(2.1 / Math.max(sz.x, sz.y, sz.z));
        pivot.add(model); stand.visible = false;
        if (look) tint(look);
        ty = -0.4; go();
        return true;
      } catch { return false; } finally { URL.revokeObjectURL(url); }
    },
    resize: size,
    dispose() {
      cancelAnimationFrame(raf); ro.disconnect();
      canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move);
      for (const t of [colourT, backT, bumpT, maskT]) t.dispose();
      geo.dispose(); frontMat.dispose(); backMat.dispose(); pm.dispose(); renderer.dispose();
    },
  };
}

function boxCentre(d: string) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const m of d.matchAll(/(-?\d+\.?\d*)[ ,]+(-?\d+\.?\d*)/g)) { const x = +m[1], y = +m[2]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  return { x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function mulberry(a: number) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
