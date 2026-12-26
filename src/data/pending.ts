// Photo slots still waiting for Mazen's asset (he makes every photo, 5 Dec 2026: nothing is sourced, generated or
// reused where it does not truly fit). Build time only: never import this from a browser script.
//
// On Cloudflare's preview builds of a branch other than main, such a slot shows, marked with its asset's ID, so the
// layout can be approved before the photo exists. Everywhere else (main, local builds, the test suites) it is left
// out, and a main build that would still need one fails (assertNoPending), so a marked slot can never go live.
import { PHOTOS } from './photos';

// Workers Builds sets these on every build it runs (WORKERS_CI=1, and the branch it builds)
const ci = process.env.WORKERS_CI === '1', branch = process.env.WORKERS_CI_BRANCH ?? '';

/** The marked slots show on this build: a Cloudflare preview of a branch other than main. */
export const SHOW_PENDING = ci && branch !== '' && branch !== 'main';

/** A slot still waits for its photo. */
export const isPending = (slot: string) => !PHOTOS[slot];

/** On a main build, stops the build while any of these slots still waits for its photo. */
export function assertNoPending(page: string, slots: { slot: string; asset?: string }[]) {
  const left = slots.filter((s) => isPending(s.slot));
  if (ci && branch === 'main' && left.length) {
    throw new Error(`${page} still waits for ${left.map((s) => s.asset ?? s.slot).join(', ')}: add the photos (src/data/photos.ts) before it goes live`);
  }
}
