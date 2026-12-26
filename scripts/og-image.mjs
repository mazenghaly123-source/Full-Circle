// Renders the picture shown when a page of the site is shared (public/og.jpg, 1200×630): the
// horizontal logo, the home page's line and the mark with the work's three parts under it (Design, Build, Launch:
// ARCS in src/data/site.ts, 5 Dec 2026), in the site's colours and fonts; and the same card for the Arabic pages
// (public/og-ar.jpg), turned round, with their words (src/i18n/ar.ts). Run it again when one of them changes:
// node scripts/og-image.mjs, or one card alone: node scripts/og-image.mjs ar
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const svg = (name) => readFileSync(`${root}assets/logos/${name}`, 'utf8').replace(/<metadata>[\s\S]*?<\/metadata>/, '');
// inlined: a page set from a string may not load fonts from file:// paths
const font = (pkg, file) => `url(data:font/woff2;base64,${readFileSync(`${root}node_modules/@fontsource/${pkg}/files/${file}`).toString('base64')})`;

const card = ({ label, title, parts, extra = '' }) => `<!doctype html><html><head><style>
@font-face{font-family:Saira;font-weight:700;src:${font('saira-condensed', 'saira-condensed-latin-700-normal.woff2')}}
@font-face{font-family:Plex;font-weight:400;src:${font('ibm-plex-mono', 'ibm-plex-mono-latin-400-normal.woff2')}}
${extra}
*{box-sizing:border-box}html,body{margin:0}
body{width:1200px;height:630px;overflow:hidden;position:relative;background:#11110F;color:#E8E2D8}
.light{position:absolute;inset:0;background:radial-gradient(42% 60% at 88% 18%,rgba(201,104,50,.42),transparent 70%),radial-gradient(40% 55% at 8% 100%,rgba(36,62,143,.55),transparent 72%)}
.grain{position:absolute;inset:0;opacity:.18;mix-blend-mode:overlay}
.logo{position:absolute;left:84px;top:78px;width:300px}.logo svg{width:100%;height:auto;display:block}
.label{position:absolute;left:84px;top:262px;font:400 22px/1 Plex,monospace;letter-spacing:.02em;color:rgba(232,226,216,.72);display:flex;align-items:center;gap:14px}
.label i{width:11px;height:11px;border-radius:50%;background:#C5322B}
h1{position:absolute;left:84px;top:318px;margin:0;font:700 92px/.9 Saira,sans-serif;white-space:nowrap;text-transform:uppercase;letter-spacing:-.005em}
.ring{position:absolute;right:84px;top:124px;width:372px;display:grid;gap:34px;justify-items:center}
.ring .mark{width:300px}.ring .mark svg{width:100%;height:auto;display:block}
.parts{display:grid;grid-template-columns:3fr 5fr 3fr;gap:12px;width:100%}
.parts div{display:grid;gap:12px}
.parts i{display:block;height:3px;border-radius:2px;background:#E8E2D8}
.parts span{font:400 17px/1 Plex,monospace;letter-spacing:.14em;text-transform:uppercase;color:rgba(232,226,216,.72)}
</style></head><body>
<div class="light"></div>
<svg class="grain" width="1200" height="630"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>
<div class="logo">${svg('fullcircle-horizontal-bone.svg')}</div>
<div class="label"><i></i>${label}</div>
<h1>${title}</h1>
<div class="ring">
  <div class="mark">${svg('fullcircle-mark-bone.svg')}</div>
  <div class="parts">${parts.map((n) => `<div><i></i><span>${n}</span></div>`).join('')}</div>
</div>
</body></html>`;

const CARDS = {
  en: { file: 'og.jpg', label: 'Development + manufacturing / Cairo, Egypt', title: 'Idea to product.<br>Full circle.', parts: ['Design', 'Build', 'Launch'] },
  ar: {
    file: 'og-ar.jpg', label: 'تصميم وتصنيع ملابس / القاهرة، مصر', title: '<small>تأتي بفكرة.</small><br>تعود ببراند.', parts: ['تصميم', 'تصنيع', 'إطلاق'],
    extra: `@font-face{font-family:Wide;font-weight:800;src:${font('alexandria', 'alexandria-arabic-800-normal.woff2')}}
@font-face{font-family:Text;font-weight:500;src:${font('ibm-plex-sans-arabic', 'ibm-plex-sans-arabic-arabic-500-normal.woff2')}}
body{direction:rtl;font-family:Text,Plex}
.light{transform:scaleX(-1)}
.logo,.label,h1{left:auto!important;right:84px}.ring{right:auto!important;left:84px}
.label,.parts span{font-family:Text,Plex!important;font-weight:500!important;letter-spacing:0!important}
.label{font-size:25px!important}.parts span{font-size:21px!important}
h1{font:800 88px/1.25 Wide,Saira!important;letter-spacing:0!important;top:286px!important}h1 small{display:inline-block;font-size:.56em;line-height:1.75}`,
  },
};

// CHROMIUM names a browser to use in place of Playwright's own (a cloud session has one of its own)
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const lang of process.argv[2] ? [process.argv[2]] : Object.keys(CARDS)) {
  await page.setContent(card(CARDS[lang]), { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${root}public/${CARDS[lang].file}`, type: 'jpeg', quality: 86 });
  console.log(`public/${CARDS[lang].file} written`);
}
await browser.close();
