// @ts-check
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, fontProviders } from 'astro/config';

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
      const subset = name.replace(/^.*?-(?=(?:latin|latin-ext|cyrillic|cyrillic-ext|greek|greek-ext|vietnamese)-\d)/, '').replace(/-\d+-normal$/, '');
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

export default defineConfig({
  // the live domain (for the sitemap and canonical URLs)
  site: 'https://fullcircle-co.com',
  prefetch: true,
  // about.html rather than about/index.html: Workers then serves /about without a redirect to /about/
  build: { format: 'file' },
  vite: {
    // three.js as only the parts the hero mark uses (src/scripts/vendor/three.module.ts)
    resolve: { alias: [{ find: /^three$/, replacement: fileURLToPath(new URL('./src/scripts/vendor/three.module.ts', import.meta.url)) }] },
    // Phones on iOS 15–17 are still common and need -webkit-backdrop-filter (header, phone bar,
    // demo ticket). With Vite's default targets (Safari 16.4+) the CSS minifier drops it.
    build: { cssTarget: ['chrome111', 'edge111', 'firefox114', 'safari15', 'ios15'] },
  },
  fonts: [
    { provider: localWithSubsets(), name: 'Saira Condensed', cssVariable: '--font-saira-condensed', fallbacks: ['Arial Narrow', 'sans-serif'], options: fontsource('@fontsource/saira-condensed', [600, 700], SUBSETS) },
    { provider: localWithSubsets(), name: 'Geist', cssVariable: '--font-geist', fallbacks: ['system-ui', 'sans-serif'], options: fontsource('@fontsource/geist', [400, 500, 600], SUBSETS) },
    { provider: localWithSubsets(), name: 'IBM Plex Mono', cssVariable: '--font-plex-mono', fallbacks: ['ui-monospace', 'monospace'], options: fontsource('@fontsource/ibm-plex-mono', [400, 500], SUBSETS) },
    // the logo's own face, for headlines (Mazen, 23 Oct 2026); the web licence is Mazen's to buy
    { provider: fontProviders.local(), name: 'Microgramma D Extended', cssVariable: '--font-microgramma', fallbacks: ['Arial Black', 'sans-serif'], options: { variants: [{ src: ['./src/assets/fonts/microgramma-d-extended-bold.woff2'], weight: 700, style: 'normal' }] } },
  ],
});
