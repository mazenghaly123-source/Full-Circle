// Design your sample: what is drawn on a piece in 3D, painted from its flat (data/builder.ts): its seams, stitches,
// ribs, zip, metal, its label and the brand's logo. Each is painted twice, once in its colours and once as its
// height, so the light finds it. The logo stands in as the word LOGO, made the way it was picked (stitched, printed,
// raised, a patch). Every 3D garment wears this: the drawn ones (builder-3d.ts) and the sewn ones (builder-hoodie.ts,
// builder-sewn.ts).
import { isLight, type side } from '../../data/builder';
import type { Look } from './builder-3d';

export type Side = ReturnType<typeof side>;
export type Logo = { x: number; y: number; w: number; how: string };

/** The flat's own box, in its units, that a painting covers. */
export const X0 = -10, Y0 = -6, UW = 220, UH = 222;
/** Metal, in a painting of heights: as high as white, and yellow. */
const METAL = '#ffff00';

export const white = (a: number) => `rgba(255,255,255,${a})`, black = (a: number) => `rgba(0,0,0,${a})`;

/** Where a painting is on its canvas: a square of `size`, `dx` from the left. The drawn garment's back is seen through
 *  its front, so it is painted mirrored. */
export type At = { size: number; dx?: number; mirrored?: boolean };
/** From here on, the canvas is drawn on in the flat's units. */
export function toUnits(ctx: CanvasRenderingContext2D, { size, dx = 0, mirrored }: At) {
  const s = size / UW, k = size / UH;
  if (mirrored) ctx.setTransform(-s, 0, 0, k, dx + (200 - X0) * s, -Y0 * k); else ctx.setTransform(s, 0, 0, k, dx - X0 * s, -Y0 * k);
}

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

/** Random numbers that come out the same every time, so a repaint never moves the threads. */
export function mulberry(a: number) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** One side of a piece, on fabric already laid down: its lines, its dots, its label and its logo. */
export function details(ctx: CanvasRenderingContext2D, face: string, l: Look, s: Side, grey: boolean, at: At) {
  toUnits(ctx, at);
  const light = isLight(l.colour), thread = grey ? white(0.6) : l.weave === 'denim' ? (light ? 'rgba(150,104,56,.8)' : 'rgba(212,160,96,.85)') : light ? black(0.3) : white(0.28);
  for (const line of s.lines) {
    const p = new Path2D(line.d);
    ctx.lineCap = 'round';
    if (line.k === 'rib' || line.k === 'rib2') {
      ctx.save(); ctx.clip(p); ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (line.k === 'rib2' && !grey) { ctx.fillStyle = light ? '#1d1d1b' : '#e3dccf'; ctx.fillRect(at.dx ?? 0, 0, at.size, at.size); }
      for (let x = 0; x < at.size; x += 4) { ctx.fillStyle = (Math.round(x / 4) % 2 ? black : white)(grey ? 0.4 : 0.09); ctx.fillRect((at.dx ?? 0) + x, 0, 2, at.size); }
      ctx.restore(); toUnits(ctx, at);
      ctx.strokeStyle = black(0.35); ctx.lineWidth = 0.5; ctx.stroke(p);
    } else if (line.k === 'open') {
      ctx.fillStyle = black(grey ? 0.8 : 0.62); ctx.fill(p);
    } else if (line.k === 'fill') {
      // a denim's turn-up shows its pale side
        ctx.fillStyle = grey ? white(0.16) : line.when === 'turnup' && l.weave === 'denim' ? white(0.3) : light ? black(0.07) : white(0.05); ctx.fill(p);
      ctx.strokeStyle = black(0.55); ctx.lineWidth = 0.8; ctx.stroke(p);
    } else if (line.k === 'cord') {
      ctx.strokeStyle = grey ? '#ffffff' : light ? '#6b675e' : '#e3dccf'; ctx.lineWidth = line.w ?? 1.8; ctx.stroke(p);
    } else if (line.k === 'zip') {
      const w = line.w ?? 2;
      ctx.lineCap = 'butt';
      ctx.strokeStyle = grey ? white(0.5) : black(0.55); ctx.lineWidth = w + 1.8; ctx.stroke(p);
      ctx.setLineDash([1.1, 0.7]); ctx.strokeStyle = grey ? METAL : s.metal; ctx.lineWidth = w; ctx.stroke(p); ctx.setLineDash([]);
    } else if (line.k === 'fray') {
      // worn through: a pale patch, and across it the white yarns that are left
      const rnd = mulberry(line.d.length);
      for (const [, x0, y0, x1, y1] of line.d.matchAll(/M([\d.-]+) ([\d.-]+)L([\d.-]+) ([\d.-]+)/g)) {
        const w = +x1 - +x0, cx = (+x0 + +x1) / 2, cy = (+y0 + +y1) / 2;
        ctx.save(); ctx.translate(cx, cy); ctx.scale(w * 0.62, 3.4);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, grey ? black(0.45) : white(0.34)); g.addColorStop(1, grey ? black(0) : white(0)); ctx.fillStyle = g; ctx.fillRect(-1, -1, 2, 2); ctx.restore();
        for (let i = 0; i < w * 1.5; i++) {
          const v = (rnd() + rnd() - 1) * 2, long = w * (0.2 + rnd() * 0.75) * (1 - Math.abs(v) * 0.32), from = cx - long / 2 + (rnd() - 0.5) * w * 0.3;
          ctx.strokeStyle = grey ? white(0.35 + rnd() * 0.4) : `rgba(238,234,226,${(0.35 + rnd() * 0.5).toFixed(2)})`; ctx.lineWidth = 0.22; ctx.beginPath(); ctx.moveTo(from, cy + v); ctx.lineTo(from + long, cy + v + (rnd() - 0.5) * 0.5); ctx.stroke();
        }
      }
    } else if (line.k === 'stitch') {
      ctx.setLineDash([1.6, 1.1]); ctx.strokeStyle = thread; ctx.lineWidth = 0.45; ctx.stroke(p); ctx.setLineDash([]);
    } else {
      ctx.strokeStyle = black(grey ? 0.9 : 0.42); ctx.lineWidth = grey ? 0.9 : 0.7; ctx.stroke(p);
      if (!grey) { ctx.save(); ctx.translate(0.5, 0.5); ctx.strokeStyle = white(0.07); ctx.lineWidth = 0.5; ctx.stroke(p); ctx.restore(); }
    }
  }
  for (const d of s.dots) {
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    if (d.k === 'eyelet') { ctx.strokeStyle = grey ? METAL : s.metal; ctx.lineWidth = 0.6; ctx.stroke(); continue; }
    if (grey) { ctx.fillStyle = d.k === 'metal' ? METAL : '#fff'; ctx.fill(); continue; }
    const g = ctx.createRadialGradient(d.x - d.r * 0.35, d.y - d.r * 0.35, 0, d.x, d.y, d.r);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, d.k === 'cord' ? '#e3dccf' : d.k === 'button' ? s.button : s.metal); g.addColorStop(1, '#1a1a18');
    ctx.fillStyle = g; ctx.fill();
  }
  if (s.label) {
    const [x, y] = s.label;
    ctx.fillStyle = grey ? '#fff' : '#e8e2d8'; roundRect(ctx, x - 6, y - 2.8, 12, 5.6, 0.8); ctx.fill();
    if (!grey) { ctx.fillStyle = 'rgba(17,17,15,.75)'; ctx.fillRect(x - 4, y - 1, 8, 0.7); ctx.fillRect(x - 3, y + 0.6, 6, 0.5); }
  }
  if (s.logo) paintLogo(ctx, face, s.logo, grey, light);
}

/** The techniques that stand off the fabric. */
const RAISED = ['Embroidery', 'Puff print', 'Chenille'];

/** `grey` paints its height instead of its colours; `light` is the garment under it. */
export function paintLogo(ctx: CanvasRenderingContext2D, face: string, { x, y, w, how }: Logo, grey: boolean, light: boolean) {
  const ink = light ? '#1d1d1b' : '#e8e2d8', other = light ? '#e8e2d8' : '#1d1d1b', patch = how === 'Applique' || how === 'Chenille';
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `700 10px ${face}`;
  const size = 10 * (w * (patch ? 0.8 : 1)) / Math.max(1, ctx.measureText('LOGO').width), h = size * 1.5;
  if (patch) {
    ctx.fillStyle = grey ? '#d0d0d0' : ink; roundRect(ctx, x - w / 2, y - h / 2, w, h, h * 0.18); ctx.fill();
    ctx.setLineDash([0.9, 0.7]); ctx.strokeStyle = grey ? '#fff' : other; ctx.lineWidth = 0.5; roundRect(ctx, x - w / 2 + 0.9, y - h / 2 + 0.9, w - 1.8, h - 1.8, h * 0.14); ctx.stroke(); ctx.setLineDash([]);
  }
  ctx.font = `700 ${size.toFixed(2)}px ${face}`;
  ctx.fillStyle = grey ? (RAISED.includes(how) ? '#ffffff' : '#9a9a9a') : patch ? other : ink;
  // a raised logo gets a soft shoulder, so its edge catches the light
  if (grey && (how === 'Puff print' || how === 'Embroidery')) { ctx.shadowColor = '#ffffff'; ctx.shadowBlur = how === 'Puff print' ? 7 : 3; }
  ctx.fillText('LOGO', x, y + size * 0.04);
  if (how === 'Embroidery' || how === 'Chenille') {
    // the threads, laid across the letters only
    ctx.shadowBlur = 0; ctx.globalCompositeOperation = 'source-atop';
    const rnd = mulberry(3); ctx.lineWidth = 0.22; ctx.beginPath();
    if (how === 'Embroidery') for (let k = x - w / 2 - h; k < x + w / 2 + h; k += 0.62) { ctx.moveTo(k, y + h / 2); ctx.lineTo(k + h * 0.35, y - h / 2); }
    else for (let i = 0; i < w * 26; i++) { const a = x - w / 2 + rnd() * w, b = y - h / 2 + rnd() * h; ctx.moveTo(a, b); ctx.lineTo(a + 0.5, b + 0.5); }
    ctx.save(); const clip = new Path2D(); clip.rect(x - w / 2, y - size * 0.42, w, size * 0.84); ctx.clip(clip); ctx.strokeStyle = black(grey ? 0.3 : 0.12); ctx.stroke(); ctx.restore();
  }
  ctx.restore();
}

/** The brand's label on its own canvas (512 × 246), of the kind picked. `light` is the garment under it. */
export function paintLabel(x: CanvasRenderingContext2D, kind: string, light: boolean) {
  const W = 512, H = 246, bar = (y: number, w: number, h: number, colour: string) => { x.fillStyle = colour; x.fillRect((W - w) / 2, y, w, h); };
  const ink = light ? 'rgba(29,29,27,.92)' : 'rgba(232,226,216,.92)';
  x.clearRect(0, 0, W, H);
  if (kind === 'Printed label' || kind === 'Heat transfer') { bar(80, 380, 30, ink); bar(144, 252, 20, ink); return; }
  if (kind === 'Rubber patch' || kind === 'Leather patch') {
    const rubber = kind === 'Rubber patch', g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, rubber ? '#3a3a39' : '#9a6a40'); g.addColorStop(1, rubber ? '#1f1f1e' : '#7d5230');
    x.fillStyle = g; roundRect(x, 4, 4, W - 8, H - 8, 26); x.fill();
    bar(92, 300, 26, rubber ? '#8a8883' : 'rgba(58,33,14,.75)'); bar(144, 200, 18, rubber ? '#8a8883' : 'rgba(58,33,14,.75)');
    x.lineWidth = 4; x.strokeStyle = rubber ? '#575654' : 'rgba(226,196,152,.85)'; if (!rubber) x.setLineDash([12, 9]);
    roundRect(x, 20, 20, W - 40, H - 40, 16); x.stroke(); x.setLineDash([]);
    return;
  }
  if (kind === 'Embroidered patch') {
    x.fillStyle = '#d8d0c3'; roundRect(x, 4, 4, W - 8, H - 8, 30); x.fill();
    x.lineWidth = 16; x.strokeStyle = '#1d1d1b'; roundRect(x, 14, 14, W - 28, H - 28, 24); x.stroke();
    bar(88, 300, 34, '#1d1d1b'); bar(144, 210, 22, '#1d1d1b');
    // its threads
    x.save(); roundRect(x, 4, 4, W - 8, H - 8, 30); x.clip(); x.lineWidth = 2; x.strokeStyle = 'rgba(255,255,255,.16)'; x.beginPath();
    for (let i = -H; i < W; i += 7) { x.moveTo(i, H); x.lineTo(i + H * 0.35, 0); }
    x.stroke(); x.restore();
    return;
  }
  // woven: a satin ground, its two lines, and the stitches that hold it
  x.fillStyle = '#ddd6ca'; x.fillRect(0, 0, W, H);
  for (let i = 0; i < H; i += 3) { x.fillStyle = i % 6 ? 'rgba(0,0,0,.035)' : 'rgba(255,255,255,.05)'; x.fillRect(0, i, W, 1.5); }
  bar(92, 280, 22, 'rgba(17,17,15,.82)'); bar(140, 184, 15, 'rgba(17,17,15,.82)');
  x.setLineDash([11, 7]); x.strokeStyle = 'rgba(120,110,95,.75)'; x.lineWidth = 3.2; x.strokeRect(15, 15, W - 30, H - 30); x.setLineDash([]);
}
