// The piece in the middle, on Design your sample and in How it works' ring: the hoodies live in 3D (sewn.ts), every other
// garment photographed all the way round (turntable.ts). Each draws on a canvas of its own, made the first time it is needed; the page asks
// for a cloth and an angle and need not know which it gets.
import type { Cloth } from './turntable';
import type { Sewn } from './sewn';
import type { Turntable } from './turntable';

type Options = { turned?: () => void; mouse?: boolean; /** how close the sewn ones are drawn */ near?: number };

/** `canvas` is the photographs'; the sewn hoodies get a copy of it, beside it. */
export function piece(canvas: HTMLCanvasElement, opts: Options = {}) {
  let photos: Turntable | null = null, live: Promise<Sewn> | null = null, sewing: Sewn | null = null, here: Turntable | Sewn | null = null;
  let at = 15, wanted: Cloth | null = null, over = false;
  const other = canvas.cloneNode() as HTMLCanvasElement; other.removeAttribute('id'); other.dataset.sewn = '';
  const photosOf = async () => { const { turntable } = await import('./turntable'); if (over) throw new Error('gone'); return (photos ??= turntable(canvas, opts)); };
  const sewnOf = () => {
    if (!live) {
      canvas.after(other);
      live = import('./sewn').then((m) => m.sewn(other, opts)).then((s) => { sewing = s; if (over) s.dispose(); return s; });
      live.catch(() => { live = null; });
    }
    return live;
  };
  const front = (sewn: boolean) => { canvas.style.visibility = sewn ? 'hidden' : ''; other.style.visibility = sewn ? '' : 'hidden'; };
  return {
    /** Dresses it. The piece on show stays until the new one is ready; false if another was asked for meanwhile. */
    async show(c: Cloth): Promise<boolean> {
      wanted = c;
      const table = c.sewn ? await sewnOf() : await photosOf();
      if (over || wanted !== c) return false;
      if (table !== here) { table.resize(); table.turn(at, true); }
      const done = c.sewn ? await (table as Sewn).show(c.sewn) : await (table as Turntable).show(c);
      if (!done || over || wanted !== c) return false;
      if (table !== here) { here = table; table.turn(at, true); front(!!c.sewn); opts.turned?.(); }
      return true;
    },
    turn(deg: number, now = false) { at = deg; here?.turn(deg, now); },
    behind: () => !!here?.behind(),
    resize() { photos?.resize(); sewing?.resize(); },
    /** A still, as a picture for the spec sheet: drawn off the page, on canvases of this one's size. */
    async still(c: Cloth, deg: number): Promise<string> {
      if (!c.sewn) return (await photosOf()).still(c, deg);
      other.width = canvas.width; other.height = canvas.height;
      return (await sewnOf()).still(c.sewn, deg);
    },
    dispose() { over = true; photos?.dispose(); sewing?.dispose(); },
  };
}
export type Piece = ReturnType<typeof piece>;
