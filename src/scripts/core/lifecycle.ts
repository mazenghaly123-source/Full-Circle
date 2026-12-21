// Pages are swapped in place by Astro's ClientRouter, so the browser scripts load once and every
// feature sets itself up again on each page it finds.
//
// - prepare(doc) runs on the incoming page before it is swapped in. Features use it to write their
//   current state into the new page, so state carries over (as it did when the prototype was one
//   document) without replaying transitions.
// - mount(signal) runs on the live page after the swap (and once on first load). Listeners and
//   timers it adds must stop when the signal aborts, which happens when the next page swaps in.
//
// A feature only one page uses can be split out of the main script (a `Lazy` entry), so the other pages
// do not download it. Its module registers itself with provide(). It is loaded with the page that needs it:
// on a page change, before the swap (so its prepare and mount run in their usual place, and its state
// carries over as before); on a first load, by the page's own script (see how-it-works.astro), so it is
// there when the page mounts.

export type Feature = {
  prepare?: (doc: Document) => void;
  mount?: (signal: AbortSignal) => void;
};

/** A feature in a module of its own, loaded on the pages (body data-page) that use it. */
export type Lazy = { lazy: string; pages: readonly string[]; load: () => Promise<unknown> };

const provided = new Map<string, Feature>();

/** Registers a split-out feature (called by its own module when it loads). */
export function provide(name: string, feature: Feature): Feature {
  provided.set(name, feature);
  return feature;
}

/** Starts the features; returns warm(page), which fetches a page's split-out features ahead of a visit. */
export function start(entries: (Feature | Lazy)[]): (page: string) => void {
  let ac = new AbortController();
  const isLazy = (e: Feature | Lazy): e is Lazy => 'lazy' in e;
  // the features loaded so far, in the order given (the order they always prepare and mount in)
  const live = () => entries.flatMap((e) => (isLazy(e) ? (provided.has(e.lazy) ? [provided.get(e.lazy)!] : []) : [e]));
  const missingOn = (page: string) => entries.filter((e): e is Lazy => isLazy(e) && !provided.has(e.lazy) && e.pages.includes(page));
  const missing = (doc: Document) => missingOn(doc.body?.dataset.page ?? '');
  const warm = (page: string) => { for (const l of missingOn(page)) l.load().catch(() => { /* fetched again on the visit */ }); };
  const mountAll = () => {
    for (const f of live()) f.mount?.(ac.signal);
  };
  let mounted = false;

  document.addEventListener('astro:before-preparation', (e) => {
    const load = e.loader;
    e.loader = async () => {
      await load();
      if (e.defaultPrevented || e.signal.aborted) return;
      // the incoming page's own features, before it is swapped in; if one cannot be fetched (a new deploy,
      // offline), the page is opened in full instead
      try { await Promise.all(missing(e.newDocument).map((l) => l.load())); } catch { e.preventDefault(); }
    };
  });
  document.addEventListener('astro:before-swap', (e) => {
    ac.abort();
    for (const f of live()) f.prepare?.(e.newDocument);
  });
  document.addEventListener('astro:after-swap', () => {
    mounted = true;
    ac = new AbortController();
    mountAll();
  });

  // First load. A page whose split-out features are not in yet (its own script runs after this one) mounts
  // when the document is parsed and every script has run, or else once they have been fetched here.
  const first = () => {
    if (mounted) return;
    mounted = true;
    mountAll();
  };
  const wanted = missing(document);
  if (!wanted.length) first();
  else {
    document.addEventListener('DOMContentLoaded', () => { if (!missing(document).length) first(); }, { once: true });
    Promise.allSettled(wanted.map((l) => l.load())).then(first);
  }
  return warm;
}

/** setTimeout that is cancelled when the signal aborts. */
export const later = (signal: AbortSignal, fn: () => void, ms: number) => {
  const t = window.setTimeout(fn, ms);
  signal.addEventListener('abort', () => clearTimeout(t), { once: true });
};
