// Mock (8 Dec 2026): the 360° sample on Made here. The frames come from a phone video of one full turn of the
// sample: the browser reads 36 frames out of it, and a sideways drag (finger or mouse) turns the sample, one full
// turn across the box. "Try your video" reads a video from the visitor's own device; nothing is uploaded.
import type { Feature } from '../core/lifecycle';

const N = 36;

export const spinFeature: Feature = {
  mount(signal) {
    const root = document.getElementById('spin');
    if (!root) return;
    const cv = root.querySelector('canvas')!, ctx = cv.getContext('2d')!;
    const input = document.getElementById('spinFile') as HTMLInputElement, msg = root.querySelector('.spin-msg')!;
    let frames: ImageBitmap[] = [], idx = 0;
    const show = (i: number) => {
      if (!frames.length) return;
      idx = ((i % N) + N) % N;
      const f = frames[idx];
      if (cv.width !== f.width) { cv.width = f.width; cv.height = f.height; }
      ctx.drawImage(f, 0, 0);
    };
    input.addEventListener('change', async () => {
      const file = input.files?.[0];
      if (!file) return;
      msg.textContent = 'Reading the video…';
      const v = document.createElement('video');
      v.muted = true; v.playsInline = true; v.preload = 'auto';
      v.src = URL.createObjectURL(file);
      try {
        await new Promise((ok, no) => { v.addEventListener('loadeddata', ok, { once: true }); v.addEventListener('error', no, { once: true }); });
        const w = Math.min(1000, v.videoWidth), h = Math.round((v.videoHeight * w) / v.videoWidth);
        const oc = document.createElement('canvas'); oc.width = w; oc.height = h;
        const octx = oc.getContext('2d')!, out: ImageBitmap[] = [];
        for (let i = 0; i < N; i++) {
          v.currentTime = Math.min(v.duration - 0.05, (v.duration * i) / N);
          await new Promise((ok) => v.addEventListener('seeked', ok, { once: true }));
          octx.drawImage(v, 0, 0, w, h);
          out.push(await createImageBitmap(oc));
          msg.textContent = `Reading the video… ${Math.round(((i + 1) / N) * 100)}%`;
        }
        frames = out;
        root.classList.add('on');
        msg.textContent = 'Drag to turn.';
        show(0);
      } catch {
        msg.textContent = 'This video could not be read here. Try an MP4.';
      } finally {
        URL.revokeObjectURL(v.src);
      }
    }, { signal });
    let x0 = 0, i0 = 0, down = false;
    cv.addEventListener('pointerdown', (e) => { if (!frames.length) return; down = true; x0 = e.clientX; i0 = idx; cv.setPointerCapture(e.pointerId); }, { signal });
    cv.addEventListener('pointermove', (e) => { if (down) show(i0 + Math.round(((x0 - e.clientX) / cv.clientWidth) * N)); }, { signal });
    const up = () => { down = false; };
    cv.addEventListener('pointerup', up, { signal });
    cv.addEventListener('pointercancel', up, { signal });
  },
};
