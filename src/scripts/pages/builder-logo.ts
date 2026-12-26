// Design your sample: the brand's logo and label, painted. The logo stands in as the word LOGO, made the way it was
// picked (stitched, printed, raised, a patch), once in its colours and once as its height, so the light finds it.
// Both 3D garments wear it: the drawn one (builder-3d.ts) in the flat's own units, the sewn one (builder-cloth.ts)
// on the pattern.

export type Logo = { x: number; y: number; w: number; how: string };

const black = (a: number) => `rgba(0,0,0,${a})`;

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

/** Random numbers that come out the same every time, so a repaint never moves the threads. */
export function mulberry(a: number) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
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
