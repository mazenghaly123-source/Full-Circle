// The piece a brand designs (Design your sample), kept in this browser until it is sent or a month has passed,
// so it can leave and come back, and Request a sample can take it along. Nothing goes to the server before Send.
import { cleanSample, type SampleOrder } from '../../../supabase/functions/_shared/sample';
import { cleanAlso, type AlsoOption } from '../../../supabase/functions/_shared/forms';

const KEY = 'fc-design', MONTH = 30 * 24 * 60 * 60 * 1000;

export type Design = { order: SampleOrder; also: AlsoOption[]; /** the step it was left at */ step: number; /** the circle was closed: it is ready to send */ done: boolean };

/** The design left here, if there is one; what is no longer offered is dropped from it. */
export function keptDesign(): Design | null {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) ?? 'null'), order = d && Date.now() - d.at < MONTH ? cleanSample(d.order) : null;
    return order && { order, also: cleanAlso(d.also), step: Math.max(0, Math.trunc(Number(d.step)) || 0), done: d.done === true && order.pieces.every((p) => p.colours.length > 0) };
  } catch { return null; }
}
export function keepDesign(d: Design) {
  try { localStorage.setItem(KEY, JSON.stringify({ ...d, at: Date.now() })); } catch { /* private mode: it lives as long as the page */ }
}
export function dropDesign() {
  try { localStorage.removeItem(KEY); } catch { /* nothing kept */ }
}
