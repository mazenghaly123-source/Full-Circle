// Design your sample: every sewn garment but the hoodies (the cloth itself is in builder-cloth.ts). The model is the
// real pattern hung in a cloth simulation, with its real seams; what the brand picks (pockets, fly, hems, stitching,
// zips, metal) is painted from the piece's own flat (data/builder.ts) and worn as a skin: the model says where each of
// its pattern pieces is on the drawing.
import { isLight } from '../../data/builder';
import { fabricOf, unpack, type Garment, type Place, type Three } from './builder-cloth';
import { UH, UW, X0, Y0, details } from './builder-paint';
import type { Look } from './builder-3d';

/** One side of the flat on its canvas, in pixels; front and back lie side by side. */
const SIZE = 1024;
const WEAVES = ['fleece', 'denim', 'twill', 'plain', 'linen', 'nylon', 'leather', 'pique'];
/** How matt a fabric is, and how much of the room it mirrors. */
const MATT: Record<string, [rough: number, env: number]> = { nylon: [0.44, 0.7], leather: [0.46, 0.75], plain: [0.86, 0.5], twill: [0.88, 0.5] };
/** How far a denim's wash has worn it pale where it rubs. */
const FADE: Record<string, number> = { 'Dark rinse': 0.16, 'Stone wash': 0.55, 'Vintage wash': 0.8, 'Light wash': 0.55, 'Bleach wash': 0.5, 'Acid wash': 0.3, 'Washed black': 0.55 };

/** A leg's fit, from the model it is made of: narrower or wider all along, and toward the hem (from the knee, where it widens). */
type Leg = { sx?: number; flare?: number };
const LEGS: Record<string, Leg> = {
  Slim: { sx: 0.93, flare: -0.08 }, Skinny: { sx: 0.88, flare: -0.26 }, Tapered: { flare: -0.2 }, Relaxed: { sx: 1.05, flare: 0.05 }, Baggy: { sx: 1.08, flare: -0.1 },
  Bootcut: { sx: 0.97, flare: 0.16 }, Flare: { sx: 0.93, flare: 0.5 }, Carpenter: { sx: 1.04, flare: 0.06 },
};
const RISES: Record<string, number> = { 'High rise': 3.2, 'Low rise': -3.4 };

const soft = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

export async function sewPiece(THREE: Three, bytes: ArrayBuffer, face: string): Promise<Garment> {
  const { parts, head } = await unpack(bytes), fabric = fabricOf(THREE, face), { colour } = fabric, CM = head.cm!;
  const paintC = fabric.canvas(SIZE * 2, SIZE), upC = fabric.canvas(SIZE * 2, SIZE), paintT = fabric.texture(paintC, true), upT = fabric.texture(upC, false);
  const U = {
    ...fabric.U, uPaint: { value: paintT }, uUp: { value: upT }, uBase: { value: colour() }, uThread: { value: colour() }, uPale: { value: new THREE.Vector3() },
    uWeave: { value: 0 }, uFade: { value: 0 }, uLegs: { value: head.legs ? 1 : 0 }, uSewn: { value: 0.28 * CM }, uTall: { value: 1 },
  };
  const cloth = fabric.cloth({ roughness: 0.92, envMapIntensity: 0.5 }, U, true);

  // ---- where each point is on the flat ----
  /** A pattern piece on the drawing: rows of [height, inner edge, outer edge] on the pattern, and the same on the flat. */
  type Row = readonly [y: number, xi: number, xo: number, fy: number, fi: number, fo: number];
  const map = Object.entries(head.map ?? {}).map(([id, rows]) => ({ piece: +id, back: head.back!.includes(+id), rows: rows as unknown as Row[] }));
  const between = (rows: Row[], v: number, k: 0 | 3) => {
    const down = k ? -1 : 1; let j = 0; while (j < rows.length - 2 && (v - rows[j + 1][k]) * down < 0) j++;
    const a = rows[j], b = rows[j + 1], t = (v - a[k]) / (b[k] - a[k] || 1); return a.map((x, i) => x + (b[i] - x) * t) as unknown as Row;
  };
  for (const p of parts) if (p.kind === 'cloth') {
    const n = p.attributes.position[0].length / 3, cm = p.attributes.aCm[0], info = p.attributes.aInfo[0], flat = new Float32Array(n * 2).fill(-1);
    for (let i = 0; i < n; i++) {
      const at = map.find((m) => m.piece === Math.floor(info[i * 3 + 2] / 4)); if (!at) continue;
      const [, xi, xo, fy, fi, fo] = between(at.rows, cm[i * 2 + 1], 0), fx = fi + ((cm[i * 2] - xi) / (xo - xi)) * (fo - fi);
      flat[i * 2] = ((fx - X0) / UW + (at.back ? 1 : 0)) / 2; flat[i * 2 + 1] = 1 - (fy - Y0) / UH;
    }
    p.attributes.aFlat = [flat, 2];
  }
  /** The other way round: a place on the flat, on the pattern. */
  function placeOf(l: Look): Place | undefined {
    const back = !!l.plain[1].logo, s = l.plain[back ? 1 : 0].logo; if (!s) return;
    for (const m of map) if (m.back === back) {
      const r = between(m.rows, s.y, 3), [y, xi, xo, , fi, fo] = r, t = (s.x - fi) / (fo - fi);
      if (t < 0 || t > 1 || s.y < m.rows[0][3] || s.y > m.rows[m.rows.length - 1][3]) continue;
      return { piece: m.piece, x: xi + t * (xo - xi), y, w: (s.w * (xo - xi)) / Math.abs(fo - fi), units: s.w, way: fo > fi ? 1 : -1 };
    }
  }

  const { group, by, base } = fabric.assemble(parts, (p) => (p.kind === 'cloth' ? cloth : p.kind === 'label' ? fabric.label : fabric.metal));

  // ---- the fit ----
  const [waist, crotch, hem] = head.legs ?? [0, 0, 0], BINS = 24, axis = [0, 1].map(() => Array.from({ length: BINS + 1 }, () => [0, 0, 0]));
  if (head.legs) {
    // the middle of each leg, all the way down
    const p = base[0].pos;
    for (let i = 0; i < p.length; i += 3) { const b = Math.round(((crotch - p[i + 1]) / (crotch - hem)) * BINS); if (b < 0 || b > BINS) continue; const a = axis[p[i] > 0 ? 1 : 0][b]; a[0] += p[i]; a[1] += p[i + 2]; a[2]++; }
    for (const s of axis) { for (const a of s) if (a[2]) { a[0] /= a[2]; a[1] /= a[2]; } for (let i = 1; i <= BINS; i++) if (!s[i][2]) s[i] = [...s[i - 1]]; }
  }
  let fitted = '';
  function fitTo(l: Look) {
    const key = `${l.picks.fit}|${l.picks.rise}`; if (key === fitted) return; fitted = key;
    const { sx = 1, flare = 0 } = LEGS[l.picks.fit] ?? {}, rise = (RISES[l.picks.rise] ?? 0) * CM;
    for (const { mesh, pos, nor } of base) {
      const P = mesh.geometry.attributes.position, Q = mesh.geometry.attributes.normal, p = P.array as Float32Array, q = Q.array as Float32Array;
      for (let i = 0; i < pos.length; i += 3) {
        let x = pos[i], y = pos[i + 1], z = pos[i + 2], a = nor[i], b = nor[i + 1], c = nor[i + 2];
        if (head.legs) {
          const t = Math.min(1, Math.max(0, (crotch - y) / (crotch - hem))), f = sx * (1 + flare * (flare > 0 ? soft(0.42, 1, t) : t)), leg = soft(crotch + 0.12, crotch - 0.12, y), s = axis[x > 0 ? 1 : 0];
          const k = t * BINS, j = Math.min(BINS - 1, Math.floor(k)), m = [0, 1].map((n) => s[j][n] + (s[j + 1][n] - s[j][n]) * (k - j));
          // a wider leg opens outward, not into the other one; the hips follow by half, and the waist stays as it is
          const g = 1 + (sx - 1) * 0.5 * soft(waist, crotch, y), out = Math.sign(x) * Math.max(0, f - 1) * 0.045;
          x = x * g * (1 - leg) + (m[0] + (x - m[0]) * f + out) * leg; z = z * g * (1 - leg) + (m[1] + (z - m[1]) * f) * leg;
          const n = g * (1 - leg) + f * leg; a /= n; c /= n;
          y += rise * soft(crotch + (waist - crotch) * 0.25, waist, y);
        }
        const n = Math.hypot(a, b, c) || 1;
        p[i] = x; p[i + 1] = y; p[i + 2] = z; q[i] = a / n; q[i + 1] = b / n; q[i + 2] = c / n;
      }
      P.needsUpdate = Q.needsUpdate = true;
    }
    // it turns about its own middle
    const lo = [9, 9, 9], hi = [-9, -9, -9], p = base[0].mesh.geometry.attributes.position.array;
    for (let i = 0; i < p.length; i++) { lo[i % 3] = Math.min(lo[i % 3], p[i]); hi[i % 3] = Math.max(hi[i % 3], p[i]); }
    for (const m of by.values()) m.position.set(-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -(lo[2] + hi[2]) / 2);
  }

  let painted = '';
  /** Paints the flat's lines, front and back, on the piece's colour; the seams the model already has are left to it. */
  function paint(l: Look) {
    const key = `${l.colour}|${Object.values(l.picks).join()}`; if (key === painted) return; painted = key;
    for (const [c, grey] of [[paintC, false], [upC, true]] as const) {
      const x = c.getContext('2d')!;
      l.plain.forEach((s, i) => {
        x.setTransform(1, 0, 0, 1, 0, 0); x.save(); x.beginPath(); x.rect(i * SIZE, 0, SIZE, SIZE); x.clip();
        x.fillStyle = grey ? '#808080' : l.colour; x.fillRect(i * SIZE, 0, SIZE, SIZE);
        details(x, face, l, { ...s, lines: s.lines.filter((q) => !q.sewn), dots: s.dots.filter((q) => !q.sewn), label: null, logo: null }, grey, { size: SIZE, dx: i * SIZE });
        x.restore();
      });
    }
    paintT.needsUpdate = upT.needsUpdate = true;
  }

  return {
    group,
    dress(l: Look) {
      const light = isLight(l.colour), denim = l.weave === 'denim', [rough, env] = MATT[l.weave] ?? [0.92, 0.5];
      fitTo(l); fabric.dye(cloth, l); paint(l);
      cloth.roughness = rough; cloth.envMapIntensity = env;
      U.uBase.value.set(l.colour); U.uWeave.value = Math.max(0, WEAVES.indexOf(l.weave)); U.uTeeth.value = 1;
      U.uFade.value = denim ? FADE[l.wash] ?? 0 : 0; if (denim && l.wash === 'Acid wash') U.uFinish.value = 4;
      const pale = colour(l.wash === 'Washed black' ? '#c9c7c2' : '#c6d3e0'); U.uPale.value.set(Math.sqrt(pale.r), Math.sqrt(pale.g), Math.sqrt(pale.b));
      if (denim) U.uThread.value.set(light ? '#966838' : '#d0995a'); else U.uThread.value.setRGB(-1, 0, 0);
      fabric.brand(l, light, placeOf(l)); fabric.tag(l.picks.label, light);
      const label = by.get('label'); if (label) label.visible = !!l.picks.label;
    },
    dispose() {
      for (const m of by.values()) m.geometry.dispose();
      for (const x of [cloth, paintT, upT, fabric]) x.dispose();
    },
  };
}
