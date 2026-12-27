// Design your sample: the hoodie and the zip hoodie, sewn (the cloth itself is in sewn-cloth.ts). A real pattern,
// with a pocket of its own, drawcords, eyelets, tips and a neck label. Its zip, split and side pockets, lining and
// stitching are drawn on the pattern by the cloth's shaders.
import { isLight } from '../../data/builder';
import { fabricOf, unpack, type Garment, type Place, type Three } from './sewn-cloth';
import type { Look } from './sewn';

/** The pattern pieces, as they are numbered in the hoodie's models. */
const FRONT = 1, BACK = 2, SLEEVE = 3, FRONT_RIB = 7, BODY = [1, 2, 7, 8, 9, 11];
/** One centimetre of the pattern, in the model's units. */
const CM = 0.0243;
/** Where the logo goes. The hem's is measured up from the hem, and the back is cut from the same side as the front. */
const PLACES: Record<string, Place & { up?: boolean }> = {
  'Left chest': { piece: FRONT, x: 12.5, y: -20.5, w: 11, units: 20, way: 1 }, 'Centre chest': { piece: FRONT, x: 0, y: -27, w: 29, units: 58, way: 1 },
  Back: { piece: BACK, x: 0, y: -24, w: 32, units: 64, way: -1 }, Sleeve: { piece: SLEEVE, x: -4.5, y: -23, w: 9, units: 13, way: 1 }, Hem: { piece: FRONT, x: 23.2, y: 5.5, w: 7.6, units: 14, way: 1, up: true },
};
const HOODS = ['Double hood', 'Single hood', 'Contrast lining'];
/** A zip's teeth: half their width and their pitch in centimetres, and whether they are metal. */
const ZIPS: Record<string, [half: number, pitch: number, metal: number]> = { 'Metal zip': [0.3, 0.3, 1], 'Coil zip': [0.24, 0.2, 0.25], 'Chunky zip': [0.42, 0.46, 0.35], 'Two-way zip': [0.3, 0.3, 1] };

export async function sewHoodie(THREE: Three, bytes: ArrayBuffer, face: string): Promise<Garment> {
  const { parts } = await unpack(bytes), fabric = fabricOf(THREE, face), { colour } = fabric;
  const U = { ...fabric.U, uHood: { value: 0 }, uSplit: { value: 0 }, uSides: { value: 0 }, uZip: { value: new THREE.Vector2() }, uMetal: { value: colour() }, uLining: { value: colour() } };
  // the cord is drawn by the same hand as the cloth, with none of the garment's own answers
  const cordU = { ...U, uPocket: { value: 1 }, uTerry: { value: 0 }, uMelange: { value: 0.05 }, uLeak: { value: 1 }, uFuzz: { value: 0 }, uSheen: { value: 0.35 }, uExp: { value: U.uExp.value }, uFinish: { value: 0 }, uHood: { value: 1 }, uSplit: { value: 0 }, uSides: { value: 0 }, uZip: { value: new THREE.Vector2() }, uLogoHow: { value: new THREE.Vector4(-1, 1, 0, 1) } };
  const mats = {
    cloth: fabric.cloth({ roughness: 0.92, envMapIntensity: 0.55 }, U), cord: fabric.cloth({ roughness: 0.8, envMapIntensity: 0.5 }, cordU),
    metal: fabric.metal, tips: fabric.plain({ metalness: 0.9, roughness: 0.34, envMapIntensity: 0.8 }),
  };
  fabric.label.color.set(0x9c9890);                                             // it sits inside the hood, out of the light

  for (const p of parts) if (p.kind === 'cord') { const N = p.attributes.position[0].length / 3; p.attributes.aSeam = [new Float32Array(N * 4).fill(9), 4]; p.attributes.aInfo = [new Float32Array(N * 3).map((_, i) => (i % 3 === 2 ? 3 : 1)), 3]; }
  const { group, by, base } = fabric.assemble(parts, (p) => (p.kind === 'cloth' ? mats.cloth : p.kind === 'cord' ? mats.cord : p.kind === 'label' ? fabric.label : p.name.includes('aglets') ? mats.tips : mats.metal));
  // a split pocket's shadow is split too
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  depth.onBeforeCompile = (s) => {
    s.uniforms.uSplit = U.uSplit;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aCm; varying float vAcross;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAcross = aCm.x;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSplit; varying float vAcross;').replace('void main() {', 'void main() {\nif (abs(vAcross) < uSplit) discard;');
  };
  by.get('pocket')!.customDepthMaterial = depth;

  const front = base.find((b) => b.mesh.name === 'cloth')!, across = front.cm!, about = front.info!;
  const pieceOf = (i: number, info: Float32Array) => Math.floor(info[i * 3 + 2] / 4);
  /** The bottom of the front, where the rib is sewn on, in pattern centimetres. */
  let foot = 0; for (let i = 0; i < across.length / 2; i++) if (pieceOf(i, about) === FRONT) foot = Math.min(foot, across[i * 2 + 1]);

  // ---- what is made here: the knots of the cord, and the zip's sliders ----
  const knotG = knot(THREE), knots = [0, 1].map(() => { const m = new THREE.Mesh(knotG, mats.cord); m.castShadow = m.receiveShadow = true; group.add(m); return m; });
  const boxG = new THREE.BoxGeometry(1, 1, 1), sliders = [0, 1].map(() => {
    const s = new THREE.Group(), add = (w: number, h: number, d: number, x: number, y: number, z: number, tilt = 0) => { const m = new THREE.Mesh(boxG, mats.metal); m.scale.set(w * CM, h * CM, d * CM); m.position.set(x * CM, y * CM, z * CM); m.rotation.x = tilt; m.castShadow = m.receiveShadow = true; s.add(m); };
    add(1.05, 0.85, 0.42, 0, 0.2, 0.2); add(0.8, 0.5, 0.42, 0, -0.42, 0.2); add(0.28, 0.9, 0.2, 0, 0, 0.5); add(0.62, 2.1, 0.13, 0, -1.25, 0.58, -0.06);
    group.add(s); return s;
  });
  /** A point of the front (or of its rib), by its place on the pattern, and the way the cloth faces there. */
  function onFront(x: number, y: number, near = 1.5) {
    const p = front.mesh.geometry.attributes.position.array, n = front.mesh.geometry.attributes.normal.array, at = new THREE.Vector3(), way = new THREE.Vector3(); let sum = 0;
    for (let i = 0; i < across.length / 2; i++) {
      const d = (across[i * 2] - x) ** 2 + (across[i * 2 + 1] - y) ** 2; if (d > 6 / near) continue;
      const piece = pieceOf(i, about); if (piece !== FRONT && !(piece === FRONT_RIB && n[i * 3 + 2] > 0)) continue;
      const w = Math.exp(-d * near); sum += w; at.x += p[i * 3] * w; at.y += p[i * 3 + 1] * w; at.z += p[i * 3 + 2] * w; way.x += n[i * 3] * w; way.y += n[i * 3 + 1] * w; way.z += n[i * 3 + 2] * w;
    }
    return { at: at.multiplyScalar(1 / (sum || 1)), way: way.normalize(), found: sum > 0 };
  }

  // ---- the fit ----
  let shape = '', fitted = '';
  /** Slim is the regular pattern taken in; cropped is its body cut 10 cm shorter, between the armhole and the rib. */
  function fitTo(fit: string, split: number) {
    if (fitted === `${fit}${split}`) return;
    fitted = `${fit}${split}`; shape = fit;
    const CUT = 10 * CM, TOP = -24, long = (TOP - foot) * CM, squash = 1 - CUT / long, soft = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
    for (const { mesh, pos, nor, cm, info } of base) {
      const P = mesh.geometry.attributes.position, Q = mesh.geometry.attributes.normal, p = P.array as Float32Array, q = Q.array as Float32Array, sewn = !!info && !!cm && mesh.material === mats.cloth;
      for (let i = 0; i < pos.length / 3; i++) {
        let x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], a = nor[i * 3], b = nor[i * 3 + 1], c = nor[i * 3 + 2];
        if (shape === 'Slim') { const f = 0.93 + 0.07 * soft(0.58, 0.8, y); x *= f; z *= f; a /= f; c /= f; }
        else if (shape === 'Cropped') {
          // the body by its place on the pattern; the cords, which hang in front of it, by their height
          const body = sewn ? BODY.includes(pieceOf(i, info)) : true, s = !body ? 0 : Math.min(1, Math.max(0, sewn ? ((TOP - cm[i * 2 + 1]) * CM) / long : (0.19 - y) / long));
          y += CUT * s; if (s > 0 && s < 1) b /= squash;
        }
        const l = Math.hypot(a, b, c) || 1;
        p[i * 3] = x; p[i * 3 + 1] = y; p[i * 3 + 2] = z; q[i * 3] = a / l; q[i * 3 + 1] = b / l; q[i * 3 + 2] = c / l;
      }
      // a split pocket is sewn down along the middle, where a whole one stands off the body
      if (split && mesh.name === 'pocket') for (let i = 0; i < pos.length / 3; i++) {
        const x = cm![i * 2], open = Math.abs(x) - split, down = 1 - soft(0.3, 5, open); if (!down) continue;
        const { at, way, found } = onFront(x, cm![i * 2 + 1], 0.6); if (!found) continue;
        way.multiplyScalar(0.16 * CM); at.add(way);
        [at.x, at.y, at.z].forEach((v, k) => { p[i * 3 + k] += (v - p[i * 3 + k]) * down; });
      }
      P.needsUpdate = Q.needsUpdate = true;
    }
    // it turns about its own middle
    const lo = [9, 9, 9], hi = [-9, -9, -9], p = front.mesh.geometry.attributes.position.array;
    for (let i = 0; i < p.length; i++) { lo[i % 3] = Math.min(lo[i % 3], p[i]); hi[i % 3] = Math.max(hi[i % 3], p[i]); }
    const c = lo.map((v, k) => (v + hi[k]) / 2), put = (o: { position: { set(x: number, y: number, z: number): unknown } }, x = 0, y = 0, z = 0) => o.position.set(x - c[0], y - c[1], z - c[2]);
    for (const m of by.values()) put(m);
    // the knots, at the ends of the cords
    const cord = by.get('cord_round')!.geometry.attributes.position.array;
    knots.forEach((k, n) => {
      let low = 9; const at = [0, 0, 0]; let sum = 0;
      for (let i = 0; i < cord.length; i += 3) if (cord[i] > 0 === !!n) low = Math.min(low, cord[i + 1]);
      for (let i = 0; i < cord.length; i += 3) if (cord[i] > 0 === !!n && cord[i + 1] < low + 0.8 * CM) { at[0] += cord[i]; at[1] += cord[i + 1]; at[2] += cord[i + 2]; sum++; }
      put(k, at[0] / sum, at[1] / sum + 0.5 * CM, at[2] / sum); k.rotation.set(0.3, n ? 0.5 : -0.4, n ? 0.25 : -0.2);
    });
    // the sliders, at the top of the zip and at its foot
    sliders.forEach((s, n) => {
      const y = n ? foot - 5.4 : -10.6, { at, way } = onFront(0, y), down = onFront(0, y - 1.4).at.sub(onFront(0, y + 1.4).at).normalize();
      put(s, at.x, at.y, at.z);
      s.rotation.set(Math.atan2(-down.z, -down.y), Math.atan2(way.x, way.z), 0, 'YXZ'); if (n) s.scale.set(1, -1, 1);
    });
  }

  return {
    group,
    dress(l: Look) {
      const p = l.picks, light = isLight(l.colour), pocket = p.pocket, zip = ZIPS[p.zip];
      fabric.dye(mats.cloth, l); U.uMetal.value.set(l.metal); U.uHood.value = Math.max(0, HOODS.indexOf(p.hood));
      U.uLining.value.set(light ? '#1d1d1b' : '#e3dccf');
      const kangaroo = pocket === 'Kangaroo pocket' || pocket === 'Split pocket';
      U.uPocket.value = kangaroo ? 1 : 0; U.uSplit.value = pocket === 'Split pocket' ? (zip ? 2.4 : 1.5) : 0; fitTo(p.fit, U.uSplit.value); U.uSides.value = pocket === 'Side pockets' ? foot : 0;
      by.get('pocket')!.visible = kangaroo;
      U.uZip.value.set(zip?.[0] ?? 0, zip?.[1] ?? 1); U.uTeeth.value = zip?.[2] ?? 0;
      sliders[0].visible = !!zip; sliders[1].visible = p.zip === 'Two-way zip';
      // the cord and its tips
      const cord = p.cord === 'Flat cord' ? 'flat' : p.cord && p.cord !== 'No cord' ? 'round' : '', waxed = p.cord === 'Waxed cord', knotted = p.tips === 'Knotted';
      mats.cord.color.set(light ? '#6b675e' : '#e3dccf'); mats.cord.roughness = waxed ? 0.42 : 0.8;
      by.get('metal_eyelets')!.visible = !!cord;
      for (const [n, m] of by) if (/^(cord|metal_aglets)_/.test(n)) m.visible = !!cord && n.endsWith(cord) && !(n.startsWith('metal') && (knotted || !p.tips));
      for (const k of knots) k.visible = !!cord && knotted;
      const plastic = p.tips === 'Plastic tips'; mats.tips.color.set(plastic ? '#8b867b' : l.metal); mats.tips.metalness = plastic ? 0 : 0.9;
      const at = PLACES[p.place]; fabric.brand(l, light, at && { ...at, y: at.up ? foot + at.y : at.y });
      by.get('label_neck')!.visible = !!p.label; if (p.label) fabric.tag(p.label, light);
    },
    dispose() {
      for (const m of by.values()) m.geometry.dispose();
      for (const x of [knotG, boxG, depth, mats.cloth, mats.cord, mats.tips, fabric]) x.dispose();
    },
  };
}

/** A cord tied on itself: a tube along a trefoil, with the cord's own braid. */
function knot(THREE: Three) {
  const R = 0.2 * CM * 1.15, r = 0.3 * CM, LONG = 72, ROUND = 8, pos: number[] = [], nor: number[] = [], cm: number[] = [], index: number[] = [];
  const at = (t: number) => new THREE.Vector3((2 + Math.cos(3 * t)) * Math.cos(2 * t), (2 + Math.cos(3 * t)) * Math.sin(2 * t) * 0.92, Math.sin(3 * t) * 1.2).multiplyScalar(R);
  for (let i = 0; i <= LONG; i++) {
    const t = (i / LONG) * Math.PI * 2, c = at(t), along = at(t + 0.01).sub(at(t - 0.01)).normalize(), out = c.clone().sub(along.clone().multiplyScalar(c.dot(along))).normalize(), up = along.clone().cross(out);
    for (let j = 0; j <= ROUND; j++) {
      const a = (j / ROUND) * Math.PI * 2, n = out.clone().multiplyScalar(Math.cos(a)).add(up.clone().multiplyScalar(Math.sin(a)));
      pos.push(c.x + n.x * r, c.y + n.y * r, c.z + n.z * r); nor.push(n.x, n.y, n.z); cm.push((j / ROUND) * 1.8, (i / LONG) * 9);
      if (i < LONG && j < ROUND) { const k = i * (ROUND + 1) + j; index.push(k, k + 1, k + ROUND + 1, k + 1, k + ROUND + 2, k + ROUND + 1); }
    }
  }
  const g = new THREE.BufferGeometry(), n = pos.length / 3, set = (k: string, d: ArrayLike<number>, s: number) => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(d), s));
  set('position', pos, 3); set('normal', nor, 3); set('aCm', cm, 2); set('aSeam', new Float32Array(n * 4).fill(9), 4); set('aInfo', new Float32Array(n * 3).map((_, i) => (i % 3 === 2 ? 3 : 1)), 3);
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(index), 1));
  return g;
}
