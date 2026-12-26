// The Arabic pages' stylesheet: the site's own (src/styles/global.css) mirrored for reading right to left, with
// src/styles/ar.css (the Arabic type, and the few things a mirror gets wrong) after it. It is made as the site
// builds, so a rule changed in global.css changes on both sides and the English stylesheet stays as written.
// A rule that must not turn round (it is set by a script in screen coordinates, or belongs to a drawing) says
// so in global.css: /*rtl:ignore*/ right before it.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import rtlcss from 'rtlcss';

const file = (/** @type {string} */ path) => fileURLToPath(new URL(path, import.meta.url));
const SITE = file('../src/styles/global.css'), ARABIC = file('../src/styles/ar.css');

/** Light and shade turn round too: where a radial light sits, and which way a linear shade runs. */
export const mirrorGradients = (/** @type {string} */ css) => css
  .replace(/(radial-gradient\([^()]*?\bat )([\d.]+)%/g, (_, a, x) => `${a}${+(100 - x).toFixed(2)}%`)
  .replace(/linear-gradient\(\s*([\d.]+)deg/g, (_, d) => `linear-gradient(${(360 - d) % 360}deg`);

export const arabicCss = () => `${mirrorGradients(rtlcss.process(readFileSync(SITE, 'utf8')))}\n${readFileSync(ARABIC, 'utf8')}`;

/** @returns {import('vite').Plugin} */
export const arabicStyles = () => ({
  name: 'arabic-styles',
  enforce: 'pre',
  load(id) {
    // ar.css?url is Vite's to answer, with the address of the file it makes from what this returns
    if (id.split('?')[0] !== ARABIC || /[?&]url\b/.test(id)) return;
    this.addWatchFile(SITE); this.addWatchFile(ARABIC);
    return arabicCss();
  },
});
