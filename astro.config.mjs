// @ts-check
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, fontProviders } from 'astro/config';
import { arabicStyles } from './scripts/arabic-css.mjs';

/**
 * Local @font-face variants for a Fontsource package (the Google Fonts files, installed from npm and
 * pinned in package-lock.json). Fully local, so a build never depends on reaching a font CDN.
 * @param {string} pkg  e.g. '@fontsource/geist'
 * @param {number[]} weights
 * @param {string[]} subsets  e.g. ['latin', 'latin-ext']
 * @returns {{ variants: [any, ...any[]] }}
 */
function fontsource(pkg, weights, subsets) {
  const variants = [];
  for (const weight of weights) {
    const css = readFileSync(new URL(`./node_modules/${pkg}/${weight}.css`, import.meta.url), 'utf8');
    for (const [, name, body] of css.matchAll(/\/\* ([\w-]+) \*\/\s*@font-face\s*{([^}]*)}/g)) {
      const subset = name.replace(/^.*?-(?=(?:latin|latin-ext|arabic|cyrillic|cyrillic-ext|greek|greek-ext|vietnamese)-\d)/, '').replace(/-\d+-normal$/, '');
      if (!subsets.includes(subset)) continue;
      const file = body.match(/url\(\.\/files\/([^)]+\.woff2)\)/)?.[1];
      const range = body.match(/unicode-range:\s*([^;]+);/)?.[1];
      if (!file || !range) continue;
      variants.push({ src: [`./node_modules/${pkg}/files/${file}`], weight, style: 'normal', subset, unicodeRange: range.split(',').map((r) => r.trim()) });
    }
  }
  if (!variants.length) throw new Error(`No font files found for ${pkg}`);
  return { variants: /** @type {[any, ...any[]]} */ (variants) };
}

const SUBSETS = ['latin', 'latin-ext'];

/**
 * Astro's local font provider, recording each file's subset (the `subset` of its variant above), which the
 * local provider leaves out. With it, `<Font preload>` can ask for the latin file of a weight alone, instead
 * of also preloading its latin-ext file, which an English page never uses.
 * @returns {any}
 */
function localWithSubsets() {
  const local = /** @type {any} */ (fontProviders.local());
  return {
    name: local.name,
    init: (/** @type {any} */ context) => local.init(context),
    async resolveFont(/** @type {any} */ options) {
      const { fonts } = await local.resolveFont(options);
      return { fonts: fonts.map((/** @type {any} */ font, /** @type {number} */ i) => ({ ...font, meta: { ...font.meta, subset: options.options?.variants?.[i]?.subset } })) };
    },
  };
}

/**
 * Every text of the Arabic pages has its Arabic (src/i18n): the pages note what they asked for and did not find,
 * and the build stops with the whole list, so an English line can be neither missed nor left behind by a change.
 * @type {import('astro').AstroIntegration}
 */
const arabicComplete = {
  name: 'arabic-complete',
  hooks: {
    'astro:build:done': () => {
      const missing = [...(/** @type {any} */ (globalThis).__noArabic ?? [])];
      if (missing.length && !process.env.ARABIC_DRAFT) throw new Error(`No Arabic for ${missing.length} texts (src/i18n/ar.ts):\n${missing.map((s) => `- ${s}`).join('\n')}`);
      if (missing.length) writeFileSync('ar-missing.json', JSON.stringify(missing, null, 1));
    },
  },
};

export default defineConfig({
  // the live domain (for the sitemap and canonical URLs)
  site: 'https://fullcircle-co.com',
  // page changes feel instant: a page is fetched when a mouse rests on its link or the link gets focus (the
  // ClientRouter's own default, said here); scripts/shell/prefetch.ts adds a finger's touch
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  integrations: [arabicComplete],
  // about.html rather than about/index.html: Workers then serves /about without a redirect to /about/
  build: { format: 'file' },
  vite: {
    plugins: [arabicStyles()],
    // three.js as only the parts the hero mark uses (src/scripts/vendor/three.module.ts)
    resolve: { alias: [{ find: /^three$/, replacement: fileURLToPath(new URL('./src/scripts/vendor/three.module.ts', import.meta.url)) }] },
    // Phones on iOS 15–17 are still common and need -webkit-backdrop-filter (header, phone bar,
    // demo ticket). With Vite's default targets (Safari 16.4+) the CSS minifier drops it.
    build: {
      cssTarget: ['chrome111', 'edge111', 'firefox114', 'safari15', 'ios15'],
      // The main script's own modules in one file and the data it shares with the admin in another, so a page
      // loads a few files, not one per module (the page features split out are each a file of their own,
      // scripts/core/lifecycle.ts). The admin (which also gets Astro's prefetch script) must never load the shell,
      // whose modules bind the site's own page.
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              { name: 'common', priority: 2, test: /src[\\/]data[\\/](site|project|backend)\.ts|_shared[\\/](forms|booking)\.ts|astro[\\/]dist[\\/](prefetch[\\/]|virtual-modules[\\/]prefetch)/ },
              { name: 'shell', priority: 1, test: /src[\\/]scripts[\\/](shell[\\/]|core[\\/](util|state|nav|lifecycle|source)\.ts)|src[\\/]data[\\/](mark|analytics)\.ts/ },
            ],
          },
        },
      },
    },
  },
  fonts: [
    { provider: localWithSubsets(), name: 'Saira Condensed', cssVariable: '--font-saira-condensed', fallbacks: ['Arial Narrow', 'sans-serif'], options: fontsource('@fontsource/saira-condensed', [600, 700], SUBSETS) },
    { provider: localWithSubsets(), name: 'Geist', cssVariable: '--font-geist', fallbacks: ['system-ui', 'sans-serif'], options: fontsource('@fontsource/geist', [400, 500, 600], SUBSETS) },
    { provider: localWithSubsets(), name: 'IBM Plex Mono', cssVariable: '--font-plex-mono', fallbacks: ['ui-monospace', 'monospace'], options: fontsource('@fontsource/ibm-plex-mono', [400, 500], SUBSETS) },
    // the Arabic pages' faces: Arabic letters only, first in every stack (src/styles/ar.css), so figures and Latin
    // names keep the site's own faces; no fallbacks of their own, which would catch the Latin before those
    { provider: localWithSubsets(), name: 'Alexandria', cssVariable: '--font-ar-wide', fallbacks: [], options: fontsource('@fontsource/alexandria', [700, 800], ['arabic']) },
    { provider: localWithSubsets(), name: 'IBM Plex Sans Arabic', cssVariable: '--font-ar', fallbacks: [], options: fontsource('@fontsource/ibm-plex-sans-arabic', [400, 500, 600], ['arabic']) },
    // the logo's own face, for headlines (Mazen, 23 Oct 2026); the web licence is Mazen's to buy
    { provider: fontProviders.local(), name: 'Microgramma D Extended', cssVariable: '--font-microgramma', fallbacks: ['Arial Black', 'sans-serif'], options: { variants: [{ src: ['./src/assets/fonts/microgramma-d-extended-bold.woff2'], weight: 700, style: 'normal' }] } },
  ],
});
