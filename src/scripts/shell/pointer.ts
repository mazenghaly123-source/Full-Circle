// Custom cursor ring (desktop), and the atmospheric lights leaning toward the pointer on top of
// their CSS drift. Also remembers the last click, where the next page wipe starts from.
import type { Feature } from '../core/lifecycle';
import { $, fine, rm } from '../core/util';

export const pointer = { mx: innerWidth * 0.6, my: innerHeight * 0.5, lx: innerWidth / 2, ly: innerHeight / 2 };
let rx = pointer.mx, ry = pointer.my, hot = false;

addEventListener('pointermove', (e) => {
  pointer.mx = e.clientX; pointer.my = e.clientY;
  const t = e.target as Element | null;
  hot = !!(t && t.closest && t.closest('a,button,input,textarea,summary,label,.cat,.mark3,.ph'));
  wake();
}, { passive: true });
document.addEventListener('click', (e) => { pointer.lx = e.clientX || innerWidth / 2; pointer.ly = e.clientY || innerHeight / 2; }, true);

const cursorOn = fine && !rm, cR = $('cRing'), cD = $('cDot');
document.addEventListener('mouseleave', () => { cR.style.opacity = cD.style.opacity = '0'; });
document.addEventListener('mouseenter', () => { cR.style.opacity = cD.style.opacity = '1'; });

type Light = { el: HTMLElement; sec: HTMLElement | null; x: number; y: number; r: DOMRect | null };
let lights: Light[] = [];

// Runs only with a mouse and motion allowed: on a touch screen, or with reduced motion, nothing here
// moves (the lights lean only toward a mouse), so no frame is spent on it. And only while something is
// still moving: it sleeps once the ring has caught up with the pointer and the lights have settled, and the
// pointer, a scroll or a resize wakes it. The sections' boxes are read again only after a scroll or a
// resize, all at once before anything is written (no layout read per light per frame).
let raf = 0, dirty = true, vh = innerHeight, size = 0, dot = '';
const EPS = 0.05;
function wake() { if (cursorOn && !raf) raf = requestAnimationFrame(frame); }
function frame() {
  raf = 0;
  let moving = false;
  if (dirty) {
    dirty = false; vh = innerHeight;
    for (const L of lights) L.r = L.sec && L.sec.offsetParent ? L.sec.getBoundingClientRect() : null;
  }
  rx += (pointer.mx - rx) * 0.2; ry += (pointer.my - ry) * 0.2;
  if (Math.abs(pointer.mx - rx) < EPS && Math.abs(pointer.my - ry) < EPS) { rx = pointer.mx; ry = pointer.my; } else moving = true;
  const sz = hot ? 64 : 34;
  if (sz !== size) { size = sz; cR.style.width = cR.style.height = sz + 'px'; }
  cR.style.transform = `translate(${rx}px,${ry}px) translate(-50%,-50%)`;
  const d = `translate(${pointer.mx}px,${pointer.my}px) translate(-50%,-50%)`;
  if (d !== dot) { dot = d; cD.style.transform = d; }
  for (const L of lights) {
    const r = L.r; if (!r || r.bottom < 0 || r.top > vh) continue;
    const tx = ((pointer.mx - (r.left + r.width / 2)) / r.width) * 90, ty = ((pointer.my - (r.top + r.height / 2)) / r.height) * 70;
    if (Math.abs(tx - L.x) < EPS && Math.abs(ty - L.y) < EPS) continue;
    moving = true;
    L.x += (tx - L.x) * 0.04; L.y += (ty - L.y) * 0.04; L.el.style.translate = `${L.x.toFixed(1)}px ${L.y.toFixed(1)}px`;
  }
  if (moving) wake();
}
const relayout = () => { dirty = true; wake(); };
const sections = typeof ResizeObserver === 'function' ? new ResizeObserver(relayout) : null;
if (cursorOn) {
  addEventListener('scroll', relayout, { passive: true });
  addEventListener('resize', relayout);
  wake();
}

export const pointerFeature: Feature = {
  mount() {
    if (cursorOn) { cR.hidden = cD.hidden = false; document.body.classList.add('cursor-on'); }
    lights = [...document.querySelectorAll<HTMLElement>('.light')].map((el) => ({ el, sec: el.parentElement, x: 0, y: 0, r: null }));
    if (!cursorOn) return;
    sections?.disconnect();
    // the page's height too: something above a section that grows moves it without resizing it
    sections?.observe(document.body);
    for (const L of lights) if (L.sec) sections?.observe(L.sec);
    relayout();
  },
};
