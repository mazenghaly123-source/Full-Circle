import { pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Page, TestInfo } from '@playwright/test';
import { BRAND_FIELD, NOTICE, REQUEST_ALSO } from '../supabase/functions/_shared/forms';
import { ARCS, CATEGORY_LANDING, FAQ, LANDINGS, MAKE, PLAIN_LINE, SERVICES, SITE, STAGES, STAGE_SPLIT, ring, sampleLine, stageLabel } from '../src/data/site';
import { ARC_PAD, MARK_ARCS, MARK_C, markArcPaths, minimark } from '../src/data/mark';
import { ICONS, iconSvg, type IconName } from '../src/data/icons';
import { GOOGLE_BUSINESS_URL, real } from '../src/data/placeholders';

export const PROTOTYPE = pathToFileURL(resolve('prototype/index.html')).href;

/** Prototype hash page → production route. */
export const PAGES = [
  { key: 'home', route: '/' },
  { key: 'how', route: '/how-it-works' },
  { key: 'make', route: '/what-we-make' },
  { key: 'about', route: '/about' },
  { key: 'start', route: '/request-a-sample' },
  { key: 'track', route: '/track' },
  { key: 'contact', route: '/contact' },
] as const;

/**
 * Pages rebuilt past the prototype, which the parity suite no longer compares (their behaviour tests hold them):
 * How it works on the three parts, Design, Build and Launch (Mazen approved the mock, 7 Nov 2026).
 */
export const REBUILT = new Set<string>(['how']);

export const isPhone = (info: TestInfo) => (info.project.use.viewport?.width ?? 1440) <= 760;

/** Context options matching the current project (viewport, touch). */
export const contextFor = (info: TestInfo) => ({
  viewport: info.project.use.viewport,
  isMobile: info.project.use.isMobile,
  hasTouch: info.project.use.hasTouch,
  deviceScaleFactor: 1,
});

/** Messages from the headless browser itself, not from the site. */
const NOISE = [/swiftshader/i, /GPU stall/i, /GroupMarkerNotSet/i, /WebGL/i];

/** Collects page errors and console errors so a test can assert there were none. */
export function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !NOISE.some((n) => n.test(m.text()))) errors.push('console: ' + m.text()); });
  return errors;
}

/** Deterministic demo codes, and a handle on intervals so the hero ring can be stopped. */
export async function freeze(page: Page) {
  await page.addInitScript(() => {
    Math.random = () => 0.5;
    const ids: number[] = [];
    const si = window.setInterval.bind(window);
    (window as any).__intervals = ids;
    window.setInterval = ((f: TimerHandler, t?: number, ...a: unknown[]) => { const id = si(f, t, ...a); ids.push(id); return id; }) as typeof setInterval;
  });
}

/**
 * The prototype loads three.js from jsdelivr. Serve the same version (0.160.0, pinned in
 * package.json) from node_modules, so a slow CDN cannot push the prototype onto its flat fallback.
 */
export async function serveThreeLocally(page: Page) {
  await page.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**', (route) => {
    const path = new URL(route.request().url()).pathname.replace('/npm/three@0.160.0/', '');
    route.fulfill({ body: readFileSync(resolve('node_modules/three', path)), contentType: 'text/javascript' });
  });
}

/**
 * The approved departures from the prototype (site audit part B, then as dated): the CSS between the
 * markers at the end of src/styles/global.css, and the markup the build uses for them. The parity
 * suite applies them to the prototype, so the build is compared with the prototype as approved.
 */
const APPROVED_CSS = (() => {
  const css = readFileSync(resolve('src/styles/global.css'), 'utf8');
  const m = css.match(/\/\* ===== approved changes[\s\S]*?\*\/([\s\S]*?)\/\* ===== end approved changes ===== \*\//);
  if (!m) throw new Error('the approved changes block is missing from src/styles/global.css');
  return m[1];
})();

/** Field labels the build shows above its fields (B6), by field id. */
const FIELD_LABELS: [string, string][] = [
  ['fBrand', BRAND_FIELD.label], ['fContact', 'Email or WhatsApp'], ['fNote', 'Notes (optional)'],
  ['cName', 'Your name'], ['cReach', 'Email or WhatsApp'], ['cMsg', 'Message'],
  ['tId', 'Email or WhatsApp number'], ['tCode', '6-digit code'],
];

/** The form lines (approved 15 Oct 2026): what shows under each form's button. */
const FORM_LINES = { request: NOTICE.request, contact: NOTICE.contact };

/**
 * The redesign (23 Oct 2026): the headline face, which the prototype gets inline (the build serves it
 * through Astro's fonts), the icons as the build draws them, and the words and arcs of How it works.
 */
const REDESIGN = {
  font: `data:font/woff2;base64,${readFileSync(resolve('src/assets/fonts/microgramma-d-extended-bold.woff2')).toString('base64')}`,
  icon: Object.fromEntries((Object.keys(ICONS) as IconName[]).map((k) => [k, iconSvg(k)])) as Record<IconName, string>,
  make: MAKE.map((m) => ({ n: m.n, items: m.items, line: m.line, sub: m.sub, samp: sampleLine(m.samp) })),
  // after the SEO audit (9 Nov 2026): the plain line, the address, the footer's search pages
  plain: PLAIN_LINE,
  street: SITE.address.street,
  // Contact's Map link, once the Google Business Profile is real (src/data/placeholders.ts)
  map: real(GOOGLE_BUSINESS_URL),
  tagline: SITE.description,
  landings: LANDINGS.map((l) => ({ path: l.path, crumb: l.crumb })),
  // What we make's cards that link to their search page (9 Nov 2026), by card
  catLinks: MAKE.map((m) => (CATEGORY_LANDING[m.id] ? LANDINGS.find((l) => l.key === CATEGORY_LANDING[m.id])! : null)).map((l) => (l ? { path: l.path, crumb: l.crumb } : null)),
  // How it works in three parts, one per arc of the mark (27 Oct 2026), and the hero ring's labels for them
  arcs: ARCS,
  arcPaths: markArcPaths(readFileSync(resolve('src/components/sprite.svg'), 'utf8')),
  arcTurns: MARK_ARCS.map((a) => a.start - ARC_PAD),
  markC: MARK_C,
  // the request form's question 05 (8 Nov 2026)
  also: REQUEST_ALSO,
  // Home's tracking demo on the three parts (5 Dec 2026), as it opens: at the sample, in Build
  rail: {
    cols: STAGE_SPLIT.map((n) => `${n}fr`).join(' '), stage: stageLabel(5),
    html: ARCS.map((a, p) => `<div class="${p === 1 ? 'here' : ''}"><div class="segs" style="opacity: ${p > 1 ? '0.45' : '1'};">${STAGES.map((g, k) => ({ g, k })).filter(({ g }) => g.part === p).map(({ k }) => `<i class="${k <= 4 ? 'done' : ''}">${k === 4 ? '<b></b>' : ''}</i>`).join('')}</div><span>${a.n}</span></div>`).join(''),
  },
  // the services (5 Dec 2026): Home's strip under the two path cards, and the header's, the phone menu's and the
  // footer's link to the page
  svcStrip: (() => {
    const paths = markArcPaths(readFileSync(resolve('src/components/sprite.svg'), 'utf8'));
    return '<nav class="svc-strip" aria-labelledby="svcStripH"><div class="svc-strip-h"><h3 class="camp" id="svcStripH">Every service, one team.</h3><p>Take one on its own, or the whole circle.</p><a class="linkline" href="/services">All services</a></div>'
      + ARCS.map((a, p) => `<div class="svc-strip-p"><div class="t">${minimark(paths, p)}<b>${a.n}</b></div><ul>${SERVICES.filter((x) => x.part === p).map((x) => `<li><a href="/services#svc-${x.key}">${x.n}</a></li>`).join('')}</ul></div>`).join('') + '</nav>';
  })(),
  heroLabels: ARCS.map((a, i) => {
    const [x, y] = ring(200, 200, 186, (i + 0.5) / ARCS.length);
    return { x, y, cls: 'st' + (x > 300 ? ' sr' : x < 100 ? ' sl' : '') + (i < 1 ? ' on' : ''), t: a.n };
  }),
};

/**
 * Call before the prototype is opened. The CSS goes in as soon as the document is parsed, before the
 * prototype's scripts run, as the build has it from the start: the phone size of the 3D mark would
 * otherwise resize its canvas after the mark is drawn, and the prototype does not redraw on a resize,
 * so the mark would vanish. The markup goes in once the page has loaded.
 */
export async function approvePrototype(page: Page) {
  await page.addInitScript(([css, labels, lines, faq, re, brandHint]) => {
    document.addEventListener('readystatechange', () => {
      if (document.readyState !== 'interactive') return;
      // last in the document, as the block is last in global.css (the prototype's own styles sit in <body>)
      const style = document.createElement('style');
      style.textContent = `@font-face{font-family:'Microgramma D Extended';src:url(${re.font}) format('woff2');font-weight:700;font-style:normal;font-display:block}` + css;
      document.body.append(style);
    });
    addEventListener('load', () => {
      // B2: error lines and the red labels become Bone with a red dot
      for (const id of ['err', 'cErr', 'tErr']) { const e = document.getElementById(id)!; e.removeAttribute('style'); e.classList.add('errline'); }
      for (const e of document.querySelectorAll('.yo-top span[style="color:var(--red)"], #oDecT')) { e.removeAttribute('style'); e.classList.add('need'); }
      // B3: the scrim over the hero
      document.querySelector('.hero > .light')!.insertAdjacentHTML('afterend', '<div class="scrim" aria-hidden="true"></div>');
      // B6: a label above each field
      for (const [id, text] of labels) {
        const l = document.createElement('label'); l.className = 'mono dim flabel'; l.htmlFor = id; l.textContent = text;
        document.getElementById(id)!.before(l);
      }
      // the brand name is optional (5 Dec 2026): its placeholder says what to do without one
      (document.getElementById('fBrand') as HTMLInputElement).placeholder = brandHint;
      // the phone bar steps aside while Contact's or Track's form is on the screen (5 Dec 2026)
      const bar = document.getElementById('mbar')!;
      const formInView = () => ['cForm', 'tLogin'].some((id) => {
        const r = document.getElementById(id)!.getBoundingClientRect();
        return r.height > 0 && r.top < innerHeight - 84 && r.bottom > 60;
      });
      const aside = () => { if (bar.classList.contains('show') && formInView()) bar.classList.remove('show'); };
      new MutationObserver(aside).observe(bar, { attributes: true, attributeFilter: ['class'] });
      addEventListener('scroll', aside, { passive: true }); addEventListener('load', aside); aside();
      // the form lines: the privacy line under each form's button (the WhatsApp line, the opt-in and
      // the Turnstile slot stay hidden until used, so they are not added)
      const notice = (text: string, link: boolean) => {
        const p = document.createElement('p'); p.className = 'notice'; p.textContent = text;
        if (link) { const a = document.createElement('a'); a.href = '/privacy'; a.textContent = 'Privacy notice'; p.append(' ', a); }
        return p;
      };
      document.getElementById('err')!.after(notice(lines.request, true));
      document.getElementById('cErr')!.after(notice(lines.contact, true));
      // requests take no files (15 Oct 2026), and a sent request offers WhatsApp with its code
      document.getElementById('fFile')!.closest('label')!.remove();
      document.querySelector('.sent-box')!.insertAdjacentHTML('beforeend', '<a class="btn btn-line" id="sentWa" target="_blank" rel="noopener">Continue on WhatsApp</a>');
      // less text, no TBC left (15 Oct 2026): fabrics, bulk lead times, techniques, the scope list and
      // the sample price go; stage times show only where known; the team section is gone (24 Oct 2026)
      const byText = (sel: string, start: string) => [...document.querySelectorAll(sel)].find((e) => e.textContent!.trim().startsWith(start))!;
      for (const tr of document.querySelectorAll('.spec2 tr')) if (['Fabrics', 'Bulk lead time'].includes(tr.querySelector('th')!.textContent!)) tr.remove();
      for (const dt of document.querySelectorAll('.kv2 dt')) if (dt.textContent === 'Typical time' && dt.nextElementSibling!.querySelector('.tbc')) { dt.nextElementSibling!.remove(); dt.remove(); }
      const techs = byText('.sh', 'Techniques').nextElementSibling!;
      techs.previousElementSibling!.remove(); techs.nextElementSibling!.removeAttribute('style'); techs.remove();
      byText('.limits > div', 'Not in scope').remove();
      document.querySelector('.team')!.closest('section')!.remove();
      byText('p.note', 'Free first call').textContent = 'Free first call / we reply quickly';
      byText('.make-foot span', 'Minimums per category').remove();
      byText('span.mono', '01 / Within one working day').textContent = '01 / We reply quickly';
      byText('b', 'Sunday – Thursday').textContent = 'Sunday – Thursday / 9:00 – 17:00';
      // phase 3 (20 Oct 2026): the real portal replaces Track's demo, and its note goes
      document.querySelector('#tLogin .demo-note')!.remove();
      // the redesign (23 Oct 2026), on Home: headlines in the logo's face, half the words, icons in their
      // place. Elements the prototype's scripts already hold (reveal, count-up, the steps' clicks) are
      // edited in place, never replaced.
      const home = document.querySelector('[data-page="home"]')!;
      const $h = <T extends Element = HTMLElement>(sel: string) => home.querySelector<T>(sel)!;
      $h('.hero .wrap > div > div.mono.dim').remove();
      const h1 = $h('.hero h1'); h1.classList.add('wide'); h1.innerHTML = '<span class="l1">Idea to product.</span> <span class="l2">Full circle.</span>';
      $h('.hero .lead').textContent = `${re.plain} What you approve in sampling is what ships.`;
      // the hero ring names the three parts of the work (27 Oct 2026)
      $h('#heroLabels').innerHTML = re.heroLabels.map((l) => `<text x="${l.x}" y="${l.y}" text-anchor="middle" class="${l.cls}">${l.t}</text>`).join('');
      const facts: [string, string | null][] = [['pieces', null], ['clock', '7–25 day samples'], ['denim', 'Denim + imports'], ['ring', null]];
      home.querySelectorAll('.facts > div').forEach((d, i) => {
        d.classList.add('fi'); d.querySelector('span.mono')!.remove();
        if (facts[i][1]) d.querySelector('b')!.textContent = facts[i][1];
        d.insertAdjacentHTML('afterbegin', re.icon[facts[i][0] as keyof typeof re.icon]);
      });
      const wide = (sel: string) => $h(sel).classList.add('wide');
      wide('#who .sh h2'); $h('#who .sh p').remove();
      const who: [string, string, string[], string[]][] = [
        ['Starting.', 'An idea, no factory yet.', ['design', 'techpack', 'sample'], ['Design', 'Tech pack', 'First samples']],
        ['Scaling.', 'Selling already. Bulk must match.', ['pattern', 'bulk', 'qc'], ['Pattern review', 'Bulk samples', 'QC every run']],
      ];
      home.querySelectorAll('.who-card').forEach((card, i) => {
        const [h3, line, icons, labels] = who[i];
        card.querySelector(':scope > .mono.dim')!.remove();
        const t = card.querySelector('h3')!.parentElement!;
        t.removeAttribute('style'); t.className = 'who-t';
        t.innerHTML = `<h3 class="camp">${h3}</h3><p>${line}</p>`;
        t.insertAdjacentHTML('afterend', `<div class="icrow">${icons.map((k, n) => `<span>${re.icon[k as keyof typeof re.icon]}${labels[n]}</span>`).join('')}</div>`);
        const cta = card.querySelector('.btn')!.parentElement!;
        cta.removeAttribute('style'); cta.querySelector('span.mono')!.remove();
        // "Start a brand" (5 Dec 2026, with the services)
        if (i === 0) cta.querySelector('.btn')!.textContent = 'Start a brand';
      });
      $h('.dots[data-for="whoRow"]').insertAdjacentHTML('afterend', re.svcStrip);
      wide('#h-make .sh h2'); $h('#h-make .sh p').textContent = 'Denim first. Imported fabrics and trims.';
      // What we make (24 Oct 2026): a row where the photo you are on grows; no lead card
      const row = $h('#makeGrid'); row.classList.add('acc');
      [...row.querySelectorAll('.cat')].forEach((a, i) => {
        a.querySelector('.cap')!.remove();
        const h3 = a.querySelector('h3')!; a.querySelector('span.mono')!.remove();
        a.querySelector('.ph')!.insertAdjacentHTML('afterend', `<span class="num mono">${i === 0 ? 'Our speciality' : String(i + 1).padStart(2, '0')}</span><span class="v" aria-hidden="true">${h3.textContent}</span><div class="t"></div>`);
        a.querySelector('.t')!.append(h3);
        h3.insertAdjacentHTML('afterend', `<div class="meta"><span>${re.icon.pieces}${re.make[i].sub}</span><span>${re.icon.clock}${re.make[i].samp}</span></div><span class="go mono">See details</span>`);
        if (i === 0) a.classList.add('on');
      });
      // the new knitwear photo (24 Oct 2026) is centred: no crop focus
      document.querySelectorAll<HTMLImageElement>('[data-img="cat-knit"] img').forEach((im) => { im.style.objectPosition = ''; });
      // phones get the tall versions of the full-width photos (24 Oct 2026)
      const tallHow = matchMedia('(max-width: 860px)').matches;
      if (matchMedia('(max-width: 760px)').matches) document.querySelector<HTMLImageElement>('.hero .bgimg img')!.src = 'img/hero-phone.jpg';
      // How it works: the photo of the part behind the mark, the first one showing at rest
      $h('#howPin').insertAdjacentHTML('afterbegin', `<div class="hbgs" aria-hidden="true">${re.arcs.map((a, i) => `<div class="bgimg${i === 0 ? ' on' : ''}" data-img="${a.photo}"><img src="img/${a.photo}${tallHow ? '-phone' : ''}.jpg" alt="" class="ok"></div>`).join('')}</div>`);
      wide('#h-how .sh h2'); $h('#h-how .sh p').textContent = 'Design, build, launch. One team, one circle.';
      // in three parts, one per arc of the mark, drawn through masks (27 Oct 2026). The prototype's ring stays,
      // hidden, for its own script, and the steps beyond the third go.
      const howRing = $h('#h-how .howring'), [cx, cy] = re.markC;
      howRing.classList.add('arcs'); howRing.querySelector('svg')!.style.display = 'none';
      howRing.insertAdjacentHTML('beforeend', `<svg viewBox="-6 -6 268.86 274.3"><defs>${re.arcTurns.map((r, i) => `<mask id="howM${i}" maskUnits="userSpaceOnUse" x="-20" y="-20" width="300" height="310"><circle cx="${cx}" cy="${cy}" r="112" fill="none" stroke="#fff" stroke-width="112" pathLength="360" stroke-dasharray="0 400" transform="rotate(${r} ${cx} ${cy})"></circle></mask>`).join('')}</defs>${re.arcPaths.map((d) => `<path class="trk" d="${d}"></path>`).join('')}${re.arcPaths.map((d, i) => `<path class="arc" mask="url(#howM${i})" d="${d}"></path>`).join('')}</svg><div class="ctr"><span class="num">01 / 03</span><span class="lbl">${re.arcs[0].n}</span><span class="sub">${re.arcs[0].sub}</span></div>`);
      home.querySelectorAll('#steps .step').forEach((li, i) => {
        const a = re.arcs[i];
        if (!a) { li.remove(); return; }
        li.querySelector('.a')!.textContent = `${a.steps.length} steps`;
        li.querySelector('.body > div')!.innerHTML = `<p>${a.line}</p><ul class="chips">${a.steps.map((st, k) => `<li${k === a.gate ? ' class="ok"' : ''}>${st}</li>`).join('')}</ul>`;
        li.querySelector('.t')!.textContent = a.n;
      });
      $h('#howNext').textContent = `Next / 02 ${re.arcs[1].n}`;
      $h('.promise .mono.dim').remove(); wide('.promise h2');
      const promise = $h('.promise .wrap > div > p'); promise.textContent = 'Every bulk piece is checked against your signed sample.';
      promise.insertAdjacentHTML('afterend', `<ul class="checks" aria-label="Checked against the sample">${(['chest', 'length', 'sleeve', 'stitch', 'colour'] as const).map((k) => `<li>${re.icon[k]}${k}</li>`).join('')}</ul>`);
      wide('#h-track .sh h2'); $h('.track > div > p').textContent = 'Every order gets a code and a page.';
      const ul = $h('.track > div > ul'); ul.className = 'iclist';
      ul.innerHTML = ([['phone', 'Approve from your phone'], ['camera', 'Ask for a photo of any stage'], ['log', 'Every decision on record']] as const).map(([k, t]) => `<li>${re.icon[k]}${t}</li>`).join('');
      const trackCta = $h('.track > div > div'); trackCta.setAttribute('style', 'margin-top:28px'); trackCta.querySelector('span.mono')!.remove();
      $h('.portal .prow > span:first-child').textContent = 'FC-2418 / Denim jeans';
      const rail = $h('#pRail'); rail.style.gridTemplateColumns = re.rail.cols; rail.innerHTML = re.rail.html; $h('#pStage').textContent = re.rail.stage;
      $h('#proof').remove(); // the atelier is gone until there are real photos (Mazen, 24 Oct 2026)
      $h('.ctaband p').textContent = 'Four picks, under a minute. No account needed.';
      wide('#faq .sh h2');
      document.getElementById('faqList')!.innerHTML =faq.map(([q, a], i) => `<details><summary><span class="mono dim">${String(i + 1).padStart(2, '0')}</span><h3>${q}</h3><span class="plus"></span></summary><p class="ans">${a}</p></details>`).join('');
      // What we make (24 Oct 2026): the title in the logo's face, one line under it, equal category cards with icon
      // facts, what sets us apart as three icon cards, and no limits block
      const make = document.querySelector('[data-page="make"]')!;
      const $m = <T extends Element = HTMLElement>(sel: string) => make.querySelector<T>(sel)!;
      const two = (i: number) => String(i + 1).padStart(2, '0');
      $m('.phero h1').classList.add('wide');
      $m('.phero .lead').textContent = `${re.plain} Six categories, denim first.`;
      $m('#catNav').querySelectorAll('.opt').forEach((b, i) => b.insertAdjacentHTML('afterbegin', `<b>${two(i)}</b>`));
      const panels = $m('#catPanels'); panels.classList.add('mcats');
      [...panels.querySelectorAll('.catpanel')].forEach((art, i) => {
        const ph = art.querySelector('.ph')!, m = re.make[i];
        ph.querySelector('.cap span')!.textContent = i === 0 ? 'Our speciality' : two(i);
        art.className = 'mcat'; art.replaceChildren(ph);
        ph.insertAdjacentHTML('afterend', `<div class="body"><h2 class="camp">${m.n}</h2><div class="mfacts"><span>${re.icon.pieces}${m.sub}</span><span>${re.icon.clock}${m.samp}</span></div><p class="line">${m.line}</p><p class="items">${m.items}</p><div class="mfoot"><a class="btn btn-red">Request a sample</a>${re.catLinks[i] ? `<a class="linkline" href="${re.catLinks[i].path}">${re.catLinks[i].crumb}</a>` : ''}</div></div>`);
      });
      const why = [...make.querySelectorAll('.sh')].find((e) => e.textContent!.trim().startsWith('What sets us apart'))!;
      why.parentElement!.removeAttribute('style'); why.parentElement!.classList.add('why');
      why.querySelector('h2')!.classList.add('wide'); why.querySelector('p')!.remove();
      why.nextElementSibling!.outerHTML = `<div class="three">${([['denim', 'Denim speciality', 'Pattern to wash, from 150 pcs / colour.'], ['source', 'Imported fabrics + leather', 'Fabrics not sold in Cairo, and leather, at a competitive price.'], ['trims', 'Imported trims', 'Buttons, rivets, zips and labels from abroad.']] as const).map(([k, b, t]) => `<div>${re.icon[k]}<b>${b}</b><span>${t}</span></div>`).join('')}</div>`;
      $m('.limits').closest('section')!.remove();
      $m('.ctaband p').textContent = 'Tell us. If it is not for us, we say so.';
      // the other inner pages (24 Oct 2026): titles in the logo's face, one-line leads, icons in place of text
      const pg = (k: string) => document.querySelector(`[data-page="${k}"]`)!;
      const head = (k: string, lead: string) => { pg(k).querySelector('.phero h1')!.classList.add('wide'); pg(k).querySelector('.phero .lead')!.textContent = lead; };
      const sh = (root: Element, start: string) => [...root.querySelectorAll('.sh')].find((e) => e.textContent!.trim().startsWith(start))!;
      const cards = (rows: (readonly [keyof typeof re.icon, string, string])[]) => rows.map(([k, b, t]) => `<div>${re.icon[k]}<b>${b}</b><span>${t}</span></div>`).join('');
      head('about', re.plain);
      const about = pg('about');
      for (const t of ['Why one partner', 'How we work with you', 'Where we sell']) { const h = sh(about, t); h.querySelector('h2')!.classList.add('wide'); h.querySelector('p')?.remove(); }
      const chainP = about.querySelectorAll('.chain p');
      chainP[0].textContent = 'Four suppliers, and a bulk run that does not match the sample.';
      chainP[1].textContent = 'One team. The sample you approve is what ships.';
      sh(about, 'Where we sell').querySelector('h2')!.textContent = 'Where our brands sell';
      [...about.querySelectorAll('p.mono.dim')].find((e) => e.textContent!.trim().startsWith('Coming next'))?.remove();
      about.querySelector('.rules')!.outerHTML = `<div class="three">${cards([['techpack', 'Every stage has an output', 'You see it before we move on.'], ['qc', 'Every decision is yours', 'Nothing moves without your approval.'], ['camera', 'Nothing ships unseen', 'Ask for a photo of any stage.']])}</div>`;
      about.querySelector('.contact')!.innerHTML = ([['pin', 'Egypt'], ['globe', 'Gulf + Middle East'], ['globe', 'Turkey'], ['globe', 'China']] as const).map(([k, b]) => `<div>${re.icon[k]}<b>${b}</b></div>`).join('');
      about.querySelector('.ctaband p')!.textContent = 'A first call, or a visit to the floor in Cairo.';
      head('contact', 'WhatsApp is the fastest way to reach us.');
      const icons: Record<string, keyof typeof re.icon> = { WhatsApp: 'chat', Phone: 'phone', Instagram: 'camera', Email: 'mail', Where: 'pin', Hours: 'clock', Markets: 'globe', Other: 'log' };
      for (const l of pg('contact').querySelectorAll('.ccards > div > .mono')) l.insertAdjacentHTML('afterbegin', re.icon[icons[l.textContent!.trim()]]);
      [...pg('contact').querySelectorAll('.ccards > div')].at(-1)!.lastElementChild!.textContent = 'Press, partnerships and careers: email us.';
      // Egypt first among the markets (5 Dec 2026)
      byText('.ccards b', 'Gulf + Middle East').textContent = 'Egypt / Gulf + Middle East / Turkey / China';
      head('start', 'Four picks and your contact. No commitment.');
      // nothing under 60 pieces, and no minimum warning (Mazen, 27 Oct 2026)
      // (the prototype's warning stays, hidden, for its own script)
      [...pg('start').querySelectorAll('.q[data-k="qty"] .opt')].find((o) => o.textContent === 'Under 60')!.remove();
      const next3 = pg('start').querySelector('.next3')!;
      next3.className = 'three next3';
      // with a heading, so a first visit reads the cards as what happens after sending (27 Oct 2026)
      next3.insertAdjacentHTML('beforebegin', '<div class="next-h"><h2 class="camp">What happens next</h2><p>After you send the request.</p></div>');
      next3.innerHTML = cards([['phone', 'First call', 'The product, the quantity, where you are now.'], ['tag', 'Price range', 'A sample price and a bulk range, before you commit.'], ['log', 'Your order code', 'Your order opens on the tracking page.']]);
      head('track', 'Sign in with the email or WhatsApp on your order, or the email on your request.');
      // Book a call (8 Nov 2026): beside Track order, in the phone menu and the footer, first on Contact, and the
      // Home hero's second button
      document.querySelector('.hdr-r a.track-link')!.insertAdjacentHTML('beforebegin', '<a href="#book" class="mono track-link book-link">Book a call</a>');
      document.querySelector('.mmenu .mfoot')!.insertAdjacentHTML('beforebegin', '<a href="#book">Book a call<span class="mono dim">06</span></a>');
      document.querySelector('.foot-grid a[href="#start"]')!.parentElement!.insertAdjacentHTML('afterend', '<li><a href="#book">Book a call</a></li>');
      // Services (5 Dec 2026): after How it works in the header, the phone menu and the footer
      document.querySelector('.nav a[data-nav="how"]')!.insertAdjacentHTML('afterend', '<a href="#services" data-nav="services">Services</a>');
      document.querySelector('.mmenu a[href="#how"]')!.insertAdjacentHTML('afterend', '<a href="#services">Services<span class="mono dim">02</span></a>');
      [...document.querySelectorAll('.mmenu > a')].forEach((a, i) => { a.querySelector('span')!.textContent = String(i).padStart(2, '0'); });
      document.querySelector('.foot-grid a[href="#how"]')!.parentElement!.insertAdjacentHTML('afterend', '<li><a href="#services">Services</a></li>');
      pg('contact').querySelector('.ccards')!.insertAdjacentHTML('afterbegin', `<div><span class="mono dim">${re.icon.video}Book a call</span><span><a class="cv" href="#book"><b>At the floor, by phone or online</b></a><a class="copy" href="#book">Pick <span aria-hidden="true">→</span></a></span></div>`);
      const heroLine = $h('.hero .cta .btn-line'); heroLine.textContent = 'Book a call'; heroLine.setAttribute('href', '#book');
      // the request form's question 05, "Also want", and its row in the summary (8 Nov 2026)
      pg('start').querySelector('#qs')!.insertAdjacentHTML('beforeend', `<div class="q q-also"><div class="q-h"><span class="mono" id="q-also">${re.also.label}</span><span class="mono dim">${re.also.hint}</span></div><div class="opts" id="opts-also" role="group" aria-labelledby="q-also">${re.also.options.map((o) => `<button class="opt" aria-pressed="false"><span class="tk"></span>${o}</button>`).join('')}</div></div>`);
      pg('start').querySelector('#srows')!.insertAdjacentHTML('beforeend', `<div class="srow"><span class="dim">${re.also.summary}</span><span class="empty">—</span></div>`);
      // after the SEO audit (9 Nov 2026): the floor's address where the site names the city, the footer's line from
      // SITE.description, and a footer column for the search pages
      const byB = (root: Element, start: string) => [...root.querySelectorAll('b')].find((e) => e.textContent!.startsWith(start))!;
      [...home.querySelectorAll('.contact > div')].find((d) => d.textContent!.includes('Studio + floor'))!.querySelector('b')!.textContent = `${re.street}, Cairo`;
      byB(pg('contact'), 'Cairo, Egypt / visits').textContent = `${re.street}, Cairo / visits by appointment`;
      if (re.map) {
        const where = byB(pg('contact'), `${re.street}, Cairo / visits`);
        where.outerHTML = `<span>${where.outerHTML}<a class="copy" href="${re.map}" target="_blank" rel="noopener">Map <span aria-hidden="true">↗</span></a></span>`;
      }
      document.querySelector('.foot-grid > div:first-child p')!.textContent = re.tagline;
      document.querySelector('.foot-bottom span')!.textContent = `Full Circle / ${re.street}, Cairo, Egypt`;
      [...document.querySelectorAll('.foot-grid > div')].find((d) => d.querySelector('span.mono')?.textContent === 'Clients')!
        .insertAdjacentHTML('afterend', `<div><span class="mono dim">Made in Cairo</span><ul>${re.landings.map((l) => `<li><a href="${l.path}">${l.crumb}</a></li>`).join('')}</ul></div>`);
      // the UX review (21 Dec 2026): a next step where a page left the visitor without one. About's closing band
      // books the call it promises, Track's sign-in offers a sample request to someone with no order yet, and the
      // footer links the privacy notice.
      pg('about').querySelector('.ctaband .btn-red')!.outerHTML = '<div style="display:flex;gap:10px;flex-wrap:wrap"><a href="#start" class="btn btn-red" style="padding:16px 22px">Request a sample</a><a href="#book" class="btn btn-line" style="padding:16px 22px">Book a call</a></div>';
      document.getElementById('tSendCode')!.insertAdjacentHTML('afterend', '<p class="t-none">No order yet? <a href="#start">Request a sample</a></p>');
      [...document.querySelectorAll('.foot-grid > div')].find((d) => d.querySelector('span.mono')?.textContent === 'Company')!
        .querySelector('ul')!.insertAdjacentHTML('beforeend', '<li><a href="/privacy">Privacy</a></li>');
    });
  }, [APPROVED_CSS, FIELD_LABELS, FORM_LINES, FAQ, REDESIGN, BRAND_FIELD.hint] as const);
}

/** Waits for fonts, photos, the 3D mark, intros and count-ups, then stops the hero ring at a fixed stage. */
export async function settle(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => document.querySelectorAll<HTMLImageElement>('img[loading=lazy]').forEach((i) => { i.loading = 'eager'; }));
  // every photo loaded, decoded and faded in (both sides mark a loaded photo with .ok). Generous:
  // on Home the software-WebGL 3D build holds the main thread, and the load handlers wait behind it.
  await page.waitForFunction(() => [...document.images].every((i) => i.complete && (!i.naturalWidth || i.classList.contains('ok'))), null, { timeout: 90_000 });
  await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {}))));
  // the 3D hero mark is up (or has given up and drawn the flat mark)
  await page.waitForFunction(() => { const w = document.querySelector('.hero .ringwrap'); return !w || w.classList.contains('m3on') || !w.classList.contains('m3wait'); }, null, { timeout: 90_000 });
  await page.waitForTimeout(4000);
  // Chromium's full-page capture on a phone can lay the page out narrower for a moment. That resizes
  // the 3D canvas, and resizing a WebGL canvas clears it (the build redraws a frame later, the
  // prototype not at all), so the capture could miss the mark. Pin the canvas at its laid-out size.
  await page.evaluate(() => {
    const c = document.querySelector<HTMLCanvasElement>('.ringwrap canvas.mark3'); if (!c) return;
    const { width, height } = getComputedStyle(c); c.style.width = width; c.style.height = height;
  });
  await page.evaluate(() => {
    ((window as any).__intervals as number[]).forEach((id) => clearInterval(id));
    const arc = document.getElementById('heroArc'), dot = document.getElementById('heroDot'), labels = document.getElementById('heroLabels');
    if (arc && dot && labels) {
      arc.style.transition = 'none'; arc.style.strokeDashoffset = '50';
      dot.setAttribute('cx', '350'); dot.setAttribute('cy', '200');
      [...labels.children].forEach((t, k) => t.classList.toggle('on', k < 4));
    }
  });
  await page.waitForTimeout(200);
}

/** What a mocked form function received, and how it should answer. */
export type Sent = { url: string; body: Buffer | null };

/**
 * Stands in for the forms' backend: Cloudflare's Turnstile script (answers at once with its test
 * token) and the submit-request and submit-contact Edge Functions. `answer` decides each reply;
 * by default a request gets FC-2501 (followable on Track when sent by email) and a message is taken.
 * Returns what was posted.
 */
export async function mockBackend(page: Page, answer: (fn: 'submit-request' | 'submit-contact', n: number) => { status?: number; json?: object; abort?: boolean; delayMs?: number } = () => ({})) {
  const sent: Sent[] = [];
  await page.route('https://challenges.cloudflare.com/turnstile/**', (route) => route.fulfill({
    contentType: 'text/javascript',
    body: 'window.turnstile = { render(el, o) { setTimeout(() => o.callback("XXXX.DUMMY.TOKEN.XXXX"), 10); return "w"; }, remove() {} };',
  }));
  await page.route(/\/functions\/v1\/submit-(request|contact)$/, async (route) => {
    const req = route.request(), fn = req.url().endsWith('submit-request') ? 'submit-request' : 'submit-contact';
    sent.push({ url: req.url(), body: req.postDataBuffer() });
    // the answers after sending go to the same function, keyed by the request's code
    if ('followUp' in postedData(sent.at(-1)!)) return route.fulfill({ contentType: 'application/json', json: { ok: true } });
    const a = answer(fn, sent.filter((s) => s.url.endsWith(fn) && !('followUp' in postedData(s))).length);
    if (a.delayMs) await new Promise((r) => setTimeout(r, a.delayMs));
    if (a.abort) return route.abort('failed');
    // like the function, a request sent by email can be followed on Track
    const track = fn === 'submit-request' && String(postedData(sent.at(-1)!).contact ?? '').includes('@');
    await route.fulfill({ status: a.status ?? 200, contentType: 'application/json', json: a.json ?? (fn === 'submit-request' ? { code: 'FC-2501', track, followUp: FOLLOW_UP_KEY } : { ok: true }) });
  });
  return sent;
}

/**
 * Stands in for the book-call function: the free times (none, with `calendar: false`) and the answer to a
 * booking. The free times are two days ahead of the real clock, 9:00 to 10:30 Cairo time.
 */
export async function mockCalendar(page: Page, o: { calendar?: boolean; answer?: (n: number) => { status?: number; json?: object } } = {}) {
  const sent: Sent[] = [];
  await page.route('https://challenges.cloudflare.com/turnstile/**', (route) => route.fulfill({
    contentType: 'text/javascript',
    body: 'window.turnstile = { render(el, o) { setTimeout(() => o.callback("XXXX.DUMMY.TOKEN.XXXX"), 10); return "w"; }, remove() {} };',
  }));
  const days = calendarDays();
  await page.route(/\/functions\/v1\/book-call$/, async (route) => {
    const body = JSON.parse(route.request().postData() ?? '{}');
    if (body.slots) return route.fulfill({ contentType: 'application/json', json: o.calendar === false ? { calendar: false } : { calendar: true, days } });
    sent.push({ url: route.request().url(), body: route.request().postDataBuffer() });
    const a = o.answer?.(sent.length) ?? {};
    await route.fulfill({ status: a.status ?? 200, contentType: 'application/json', json: a.json ?? { ok: true, when: 'Monday 16 November, 10:30', meet: null } });
  });
  return { sent, days };
}

/** Two days of free times, as the function answers them. */
export function calendarDays() {
  const day = (n: number) => { const d = new Date(Date.now() + n * 86400_000); return d.toISOString().slice(0, 10); };
  return [1, 2].map((n) => ({ date: day(n), slots: [0, 30, 60, 90].map((m) => new Date(`${day(n)}T07:00:00Z`).getTime() + m * 60000).map((t) => new Date(t).toISOString()) }));
}

/** The key the stand-in gives a sent request, for the answers after sending. */
export const FOLLOW_UP_KEY = '0e1a8f2c-5b7d-4c3e-9a61-2f4b8d0c7e15';

/** The JSON a mocked form function received. */
export const postedData = (s: Sent): Record<string, unknown> => JSON.parse(s.body?.toString('utf8') ?? '');

/** An order as the portal reads it from the database (src/scripts/core/portal.ts). */
type PortalOrder = Record<string, any> & { id: number; code: string; stage: number; order_decisions: any[]; order_events: any[]; stage_photos: any[]; photo_requests: any[] };

/** The prototype's three demo orders, as the database would hold them. */
function portalOrders(): PortalOrder[] {
  let ev = 100;
  const log = (order: number, rows: [string, string, number?][]) => rows.map(([kind, title, stage]) =>
    ({ id: ++ev, kind, side: kind === 'approved' || kind === 'changes_asked' ? 'client' : 'staff', actor_id: 'me', actor_label: 'Laila', stage: stage ?? null, to_stage: null, decision_id: null, title, note: null, created_at: `2026-10-${String(ev - 99).padStart(2, '0')}T10:00:00Z`, order }));
  const decision = (id: number, stage: number, title: string, body: string) => ({ id, stage, title, body, status: 'open', opened_at: '2026-10-14T09:00:00Z', closed_at: null });
  return [
    { id: 1, code: 'FC-2418', name: 'Overshirt', product: 'Shirts', summary: 'Sample 03 / denim 12 oz / 300 pcs', qty: 300, stage: 5, status: 'active', created_at: '2026-10-03T09:00:00Z',
      order_specs: [['Fabric', 'Denim 12 oz, rinse'], ['Sizes', 'S / M / L / XL'], ['Chest (M)', '56.0 cm'], ['Body length (M)', '74.0 cm']].map(([key, value], position) => ({ key, value, position })),
      order_decisions: [decision(11, 5, 'Approve sample 03', 'Fit and fabric are revised from your notes on sample 02. Once you approve, this sample becomes the reference for bulk cutting.')],
      stage_photos: [3, 4, 5].map((stage, k) => ({ id: 21 + k, stage, object_path: `1/stage-${stage}.jpg`, caption: null, created_at: `2026-10-1${k}T09:00:00Z` })),
      order_events: log(1, [['approved', 'Brief'], ['approved', 'Tech pack'], ['approved', 'Fabric / denim 12 oz'], ['approved', 'Pattern'], ['changes_asked', 'Sample 02'], ['decision_opened', 'Approve sample 03', 5]]),
      photo_requests: [] },
    { id: 2, code: 'FC-2431', name: 'Heavy hoodie', product: 'Hoodies', summary: 'Fleece 400 gsm / 500 pcs', qty: 500, stage: 6, status: 'active', created_at: '2026-10-02T09:00:00Z',
      order_specs: [{ key: 'Fabric', value: 'Fleece 400 gsm, loopback', position: 0 }], order_decisions: [], stage_photos: [],
      order_events: log(2, [['approved', 'Brief'], ['approved', 'Sample 02']]), photo_requests: [] },
    { id: 3, code: 'FC-2455', name: 'Boxy tee', product: 'Tees', summary: 'Jersey 240 gsm / 400 pcs', qty: 400, stage: 3, status: 'active', created_at: '2026-10-01T09:00:00Z',
      order_specs: [{ key: 'Fabric', value: 'Jersey 240 gsm, 3 options', position: 0 }],
      order_decisions: [decision(31, 3, 'Choose the fabric', 'Three jersey swatches were sent on Monday. Pick one so we can cut the first pattern.')], stage_photos: [],
      order_events: log(3, [['approved', 'Brief'], ['decision_opened', 'Choose the fabric', 3]]), photo_requests: [] },
  ];
}

const SUPABASE = 'https://kmsrzeqxgufrodefclty\\.supabase\\.co';
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');

/**
 * Stands in for Supabase on the portal: sign-in codes (123456 is right, anything else wrong), the
 * client's three orders, signed photo links and the client's actions, which change the orders as
 * the database functions would (approving closes the decision and logs it; the stage stays).
 * Returns the calls made, as { fn, body }.
 */
export async function mockPortal(page: Page, opts: { requests?: object[]; designs?: object[] } = {}) {
  const calls: { fn: string; body: any }[] = [];
  const requests = opts.requests ?? [];
  const orders = portalOrders();
  let updates = false, next = 500;
  const now = () => new Date().toISOString();
  const logRow = (o: PortalOrder, kind: string, extra: object) => o.order_events.push({ id: ++next, kind, side: 'client', actor_id: 'me', actor_label: 'Laila', stage: o.stage, to_stage: null, decision_id: null, title: null, note: null, created_at: now(), ...extra });
  const rpcs: Record<string, (b: any) => { status: number; json?: object }> = {
    my_updates_consent: () => ({ status: 200, json: updates ? [{ channel: 'whatsapp', opted_in: true }] : [] }),
    my_requests: () => ({ status: 200, json: requests }),
    my_designs: () => ({ status: 200, json: opts.designs ?? [] }),
    set_updates_consent: (b) => { updates = b.p_opted_in; return { status: 200 }; },
    approve_decision: (b) => {
      const o = orders.find((x) => x.order_decisions.some((d) => d.id === b.p_decision))!, d = o.order_decisions.find((x) => x.id === b.p_decision);
      if (d.status !== 'open') return { status: 400, json: { code: '55000', message: 'This decision is already closed' } };
      Object.assign(d, { status: 'approved', closed_at: now() }); logRow(o, 'approved', { decision_id: d.id, title: d.title, stage: d.stage });
      return { status: 200 };
    },
    request_changes: (b) => {
      const o = orders.find((x) => x.order_decisions.some((d) => d.id === b.p_decision))!, d = o.order_decisions.find((x) => x.id === b.p_decision);
      Object.assign(d, { status: 'changes_asked', closed_at: now() }); logRow(o, 'changes_asked', { decision_id: d.id, title: d.title, stage: d.stage });
      return { status: 200 };
    },
    request_photo: (b) => {
      const o = orders.find((x) => x.id === b.p_order)!;
      if (o.photo_requests.some((r) => r.stage === o.stage && !r.answered_at)) return { status: 400, json: { code: '55000', message: 'A photo of this stage is already on its way' } };
      o.photo_requests.push({ stage: o.stage, answered_at: null }); logRow(o, 'photo_asked', {});
      return { status: 200 };
    },
  };
  await page.route(new RegExp(`^${SUPABASE}/auth/v1/`), async (route) => {
    const req = route.request(), fn = new URL(req.url()).pathname.split('/').pop()!, body = req.postDataJSON?.() ?? null;
    calls.push({ fn: `auth/${fn}`, body });
    if (fn === 'verify') {
      return body.token === '123456'
        ? route.fulfill({ json: { access_token: 'token', refresh_token: 'refresh', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: 'me' } } })
        : route.fulfill({ status: 403, json: { code: 403, error_code: 'otp_expired', msg: 'Token has expired or is invalid' } });
    }
    return route.fulfill({ status: fn === 'logout' ? 204 : 200, json: {} });
  });
  await page.route(new RegExp(`^${SUPABASE}/rest/v1/`), async (route) => {
    const req = route.request(), path = new URL(req.url()).pathname.replace('/rest/v1/', '');
    if (path.startsWith('rpc/')) {
      const fn = path.slice(4), body = req.postDataJSON?.() ?? {};
      calls.push({ fn, body });
      const a = rpcs[fn]?.(body) ?? { status: 404 };
      return route.fulfill({ status: a.status, json: a.json ?? null });
    }
    calls.push({ fn: path, body: null });
    if (path === 'clients') return route.fulfill({ json: [{ brand: 'Demo Studio' }] });
    if (path === 'client_members') return route.fulfill({ json: [{ whatsapp: '+201011435406' }] });
    if (path === 'orders') return route.fulfill({ json: JSON.parse(JSON.stringify(orders)) });
    return route.fulfill({ status: 404, json: {} });
  });
  await page.route(new RegExp(`^${SUPABASE}/functions/v1/notify$`), (route) => { calls.push({ fn: 'notify', body: null }); return route.fulfill({ json: { sent: 0 } }); });
  await page.route(new RegExp(`^${SUPABASE}/storage/v1/object/sign/`), async (route) => {
    const req = route.request();
    if (req.method() === 'GET') return route.fulfill({ contentType: 'image/png', body: PIXEL });
    const { paths } = req.postDataJSON();
    return route.fulfill({ json: paths.map((p: string) => ({ path: p, signedURL: `/object/sign/stage-photos/${p}?token=t`, error: null })) });
  });
  return { calls, orders };
}

/** Signs in to the mocked portal (mockPortal) with the right code. */
export async function signInPortal(page: Page, id = 'laila@demo.test') {
  await page.locator('#tId').fill(id);
  await page.locator('#tSendCode').click();
  await page.locator('#tCode').fill('123456');
  await page.locator('#tVerify').click();
  await page.locator('#tList .ord').first().waitFor();
}

/**
 * Stands in for Supabase on the admin (/admin): staff sign-in (123456 is the right code; the
 * account is an owner, a developer with `{ role: 'developer' }`, or not on the team with `{ staff: false }`), the inbox, orders, clients and
 * team, and the staff's database functions, which change the data as the real ones would (the
 * sample gate included). Returns the calls made and the data, which the tests can look into.
 */
export async function mockAdmin(page: Page, o: { staff?: boolean; role?: 'owner' | 'developer' | 'staff' } = {}) {
  const calls: { fn: string; method: string; body: any }[] = [];
  const now = () => new Date().toISOString();
  const ago = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();
  let next = 1000;
  const staff = o.staff === false ? [] : [{ user_id: 'me', name: 'Mazen', role: o.role ?? 'owner', created_at: ago(400) }];
  const requests: any[] = [
    { id: 1, code: 'FC-2510', path: 'Scaling', product: 'Denim', qty: '150–300', have: 'A tech pack', brand: 'Atelier Sahel', contact: 'laila@sahel.test', contact_channel: 'email', email: 'laila@sahel.test', whatsapp: null, note: 'Raw selvedge, two washes', status: 'new', source: { utm_source: 'instagram' }, created_at: ago(5), orders: [] },
    { id: 2, code: 'FC-2511', path: 'Starting', product: 'Tees', qty: '60–150', have: 'A sketch', brand: 'Nile Club', contact: '0101 143 5406', contact_channel: 'whatsapp', email: null, whatsapp: '+201011435406', note: null, status: 'new', source: {}, created_at: ago(30), orders: [] },
    { id: 3, code: 'FC-2509', path: 'Starting', product: 'Hoodies', qty: null, have: null, brand: 'Rawda', contact: 'hi@rawda.test', contact_channel: 'email', email: 'hi@rawda.test', whatsapp: null, note: null, status: 'replied', source: {}, created_at: ago(80), orders: [] },
    { id: 4, code: 'FC-2390', path: 'Scaling', product: 'Jackets', qty: '150–500', have: 'A garment', brand: 'Demo Studio', contact: 'laila@demo.test', contact_channel: 'email', email: 'laila@demo.test', whatsapp: null, note: null, status: 'converted', source: { referrer: 'https://www.google.com/' }, also: ['Tech pack', 'Online store (Shopify)'], created_at: ago(24 * 45), orders: [{ id: 4, code: 'FC-2390' }] },
  ];
  const messages: any[] = [{ id: 1, name: 'Sara', contact: 'sara@x.test', contact_channel: 'email', email: 'sara@x.test', whatsapp: null, text: 'Do you make swimwear?', status: 'new', created_at: ago(2), via: 'contact' }];
  const bookings: any[] = [];
  const clients: any[] = [{ id: 1, brand: 'Demo Studio', notes: null, created_at: ago(500), client_members: [{ id: 1, name: 'Laila', email: 'laila@demo.test', whatsapp: '+201011435406', created_at: ago(480) }] }];
  const ev = (order: any, kind: string, extra: object = {}) => order.order_events.push({ id: ++next, kind, side: ['approved', 'changes_asked', 'photo_asked'].includes(kind) ? 'client' : 'staff', actor_id: 'me', actor_label: ['approved', 'changes_asked', 'photo_asked'].includes(kind) ? 'Laila' : 'Mazen', stage: order.stage, to_stage: null, decision_id: null, title: null, note: null, created_at: now(), ...extra });
  const blank = (id: number, code: string, client_id: number, name: string, product: string, stage: number): any => ({
    id, code, client_id, request_id: null, name, product, summary: null, fabric: null, qty: null, stage, status: 'active', due_on: null, created_at: now(),
    order_specs: [], order_decisions: [], stage_photos: [], photo_requests: [], order_events: [], order_notifications: [],
  });
  const orders: any[] = [];
  const o1 = blank(1, 'FC-2418', 1, 'Overshirt', 'Shirts', 5); o1.summary = 'Sample 03 / denim 12 oz / 300 pcs'; o1.qty = 300;
  // due in 60 days, so it is never late: a fixed date here turned it late as the calendar passed it
  o1.due_on = new Date(Date.now() + 60 * 86_400_000).toISOString().slice(0, 10);
  ev(o1, 'order_opened', { stage: 4, to_stage: 4 }); ev(o1, 'stage_moved', { stage: 5, to_stage: 5 });
  o1.order_decisions.push({ id: 11, stage: 5, title: 'Approve sample 03', body: 'Fit revised', photo_ids: [], status: 'approved', note: null, opened_label: 'Mazen', opened_at: ago(30), closed_label: 'Laila', closed_at: ago(3) });
  ev(o1, 'decision_opened', { decision_id: 11, title: 'Approve sample 03' }); ev(o1, 'approved', { decision_id: 11, title: 'Approve sample 03' });
  const o2 = blank(2, 'FC-2455', 1, 'Boxy tee', 'Tees', 3);
  o2.order_decisions.push({ id: 12, stage: 3, title: 'Choose the fabric', body: null, photo_ids: [], status: 'open', note: null, opened_label: 'Mazen', opened_at: ago(20), closed_label: null, closed_at: null });
  ev(o2, 'decision_opened', { decision_id: 12, title: 'Choose the fabric' });
  const o3 = blank(3, 'FC-2440', 1, 'Heavy hoodie', 'Hoodies', 2);
  o3.photo_requests.push({ id: 21, stage: 2, note: 'The collar', asked_label: 'Laila', created_at: ago(6), answered_at: null });
  ev(o3, 'photo_asked', { note: 'The collar' });
  // past its delivery date, and one delivered
  const o4 = blank(4, 'FC-2390', 1, 'Raw denim jacket', 'Jackets', 6); o4.qty = 150; o4.due_on = '2026-01-15'; o4.request_id = 4;
  ev(o4, 'order_opened', { stage: 4, to_stage: 4, created_at: ago(24 * 40) }); ev(o4, 'stage_moved', { stage: 6, to_stage: 6, created_at: ago(24 * 9) });
  o4.order_decisions.push({ id: 13, stage: 5, title: 'Approve sample 01', body: null, photo_ids: [], status: 'changes_asked', note: 'Shorter sleeves', opened_label: 'Mazen', opened_at: ago(24 * 20), closed_label: 'Laila', closed_at: ago(24 * 18) },
    { id: 14, stage: 5, title: 'Approve sample 02', body: null, photo_ids: [], status: 'approved', note: null, opened_label: 'Mazen', opened_at: ago(24 * 14), closed_label: 'Laila', closed_at: ago(24 * 12) });
  const o5 = blank(5, 'FC-2301', 1, 'Logo tee', 'Tees', 8); o5.qty = 60; o5.status = 'delivered';
  ev(o5, 'order_opened', { stage: 6, to_stage: 6, created_at: ago(24 * 90) });
  orders.push(o1, o2, o3, o4, o5);
  const shapeOrder = (x: any) => ({
    ...x, clients: (() => { const c = clients.find((cc) => cc.id === x.client_id); return c ? { id: c.id, brand: c.brand, client_members: c.client_members } : null; })(),
    requests: (() => { const r = requests.find((y) => y.id === x.request_id); return r ? { code: r.code, also: r.also ?? [] } : null; })(),
  });
  const shapeClient = (c: any) => ({ ...c, orders: orders.filter((x) => x.client_id === c.id).map((x) => ({ id: x.id, code: x.code, name: x.name, stage: x.stage, status: x.status })) });
  const fail = (message: string) => ({ status: 400, json: { code: '55000', message } });

  const rpcs: Record<string, (b: any) => { status?: number; json?: any }> = {
    create_order: (b) => {
      const r = requests.find((x) => x.id === b.p_request);
      const code = r ? (orders.some((x) => x.code === r.code) ? `${r.code}-B` : r.code) : `FC-${2600 + orders.length}`;
      const x = blank(++next, code, b.p_client, b.p_name, b.p_product, b.p_entry_stage ?? (r?.path === 'Scaling' ? 4 : 1));
      Object.assign(x, { request_id: r?.id ?? null, summary: b.p_summary, fabric: b.p_fabric, qty: b.p_qty, due_on: b.p_due_on });
      ev(x, 'order_opened', { to_stage: x.stage }); orders.unshift(x);
      if (r) { r.status = 'converted'; r.orders = [{ id: x.id, code }]; }
      return { json: x.id };
    },
    move_stage: (b) => {
      const x = orders.find((y) => y.id === b.p_order);
      // as move_stage: the latest sample decision at 05, withdrawn ones aside, must be approved
      const sample = x.order_decisions.filter((d: any) => d.stage === 5 && d.status !== 'withdrawn').sort((a: any, c: any) => c.opened_at.localeCompare(a.opened_at) || c.id - a.id)[0];
      if (x.stage <= 5 && b.p_to >= 6 && sample?.status !== 'approved') return fail('The client has not approved a sample yet');
      const from = x.stage; x.stage = b.p_to; ev(x, 'stage_moved', { stage: b.p_to, to_stage: b.p_to, note: b.p_note });
      x.order_notifications.push({ id: ++next, event: 'stage_moved', audience: 'client', channel: 'email', recipient: 'laila@demo.test', status: 'queued', detail: null, created_at: now() });
      return { json: null, from } as any;
    },
    open_decision: (b) => {
      const x = orders.find((y) => y.id === b.p_order);
      if (x.order_decisions.some((d: any) => d.status === 'open')) return fail('This order already has a decision open');
      const d = { id: ++next, stage: x.stage, title: b.p_title, body: b.p_body, photo_ids: b.p_photo_ids, status: 'open', note: null, opened_label: 'Mazen', opened_at: now(), closed_label: null, closed_at: null };
      x.order_decisions.push(d); ev(x, 'decision_opened', { decision_id: d.id, title: d.title });
      return { json: d.id };
    },
    withdraw_decision: (b) => {
      const x = orders.find((y) => y.order_decisions.some((d: any) => d.id === b.p_decision)), d = x.order_decisions.find((dd: any) => dd.id === b.p_decision);
      Object.assign(d, { status: 'withdrawn', closed_at: now(), closed_label: 'Mazen' }); ev(x, 'decision_withdrawn', { decision_id: d.id, title: d.title });
      return { json: null };
    },
    delete_order: (b) => {
      // as delete_order: owners and developers, cancelled orders only; the request goes back to the inbox
      const x = orders.find((y) => y.id === b.p_order);
      if (staff[0]?.role === 'staff') return { status: 403, json: { code: '42501', message: 'Only an owner or a developer deletes orders' } };
      if (x.status !== 'cancelled') return fail('Cancel the order first');
      orders.splice(orders.indexOf(x), 1);
      const r = requests.find((y) => y.id === x.request_id);
      if (r && !orders.some((y) => y.request_id === r.id)) { r.status = 'replied'; r.orders = []; }
      return { json: x.stage_photos.map((p: any) => p.object_path) };
    },
    add_stage_photo: (b) => {
      const x = orders.find((y) => y.id === b.p_order), p = { id: ++next, stage: b.p_stage, object_path: b.p_object_path, caption: b.p_caption, created_at: now() };
      x.stage_photos.push(p); ev(x, 'photo_added', { stage: b.p_stage, note: b.p_caption });
      x.photo_requests.filter((r: any) => r.stage === b.p_stage).forEach((r: any) => { r.answered_at = now(); });
      return { json: p.id };
    },
  };

  await page.route(new RegExp(`^${SUPABASE}/auth/v1/`), async (route) => {
    const req = route.request(), fn = new URL(req.url()).pathname.split('/').pop()!, body = req.postDataJSON?.() ?? null;
    calls.push({ fn: `auth/${fn}`, method: req.method(), body });
    if (fn === 'verify') return body.token === '123456'
      ? route.fulfill({ json: { access_token: 'staff-token', refresh_token: 'r', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: 'me' } } })
      : route.fulfill({ status: 403, json: { error_code: 'otp_expired', msg: 'Token has expired or is invalid' } });
    return route.fulfill({ status: fn === 'logout' ? 204 : 200, json: {} });
  });
  await page.route(new RegExp(`^${SUPABASE}/rest/v1/`), async (route) => {
    const req = route.request(), url = new URL(req.url()), path = url.pathname.replace('/rest/v1/', ''), method = req.method();
    const body = method === 'GET' || method === 'DELETE' ? null : req.postDataJSON();
    const eq = (k: string) => url.searchParams.get(k)?.replace(/^eq\./, '');
    calls.push({ fn: path, method, body });
    if (path.startsWith('rpc/')) {
      const a = rpcs[path.slice(4)]?.(body) ?? { status: 404, json: { message: 'no such function' } };
      return route.fulfill({ status: a.status ?? 200, json: a.json ?? null });
    }
    if (path === 'staff') {
      if (method === 'GET') return route.fulfill({ json: eq('user_id') ? staff.filter((s) => s.user_id === eq('user_id')) : staff });
    }
    if (path === 'requests' || path === 'messages' || path === 'bookings') {
      const list = path === 'requests' ? requests : path === 'messages' ? messages : bookings;
      if (method === 'PATCH') { const x = list.find((y) => y.id === Number(eq('id'))); Object.assign(x, body); return route.fulfill({ status: 204, body: '' }); }
      return route.fulfill({ json: list });
    }
    if (path === 'orders') {
      if (method === 'PATCH') { const x = orders.find((y) => y.id === Number(eq('id'))); Object.assign(x, body); return route.fulfill({ status: 204, body: '' }); }
      const id = eq('id');
      return route.fulfill({ json: (id ? orders.filter((x) => x.id === Number(id)) : orders).map(shapeOrder) });
    }
    if (path === 'order_specs') {
      const x = orders.find((y) => y.id === Number(eq('order_id') ?? body?.[0]?.order_id));
      if (method === 'DELETE') { if (x) x.order_specs = []; return route.fulfill({ status: 204, body: '' }); }
      for (const r of body) orders.find((y) => y.id === r.order_id).order_specs.push({ id: ++next, ...r });
      return route.fulfill({ status: 201, body: '' });
    }
    if (path === 'clients') {
      if (method === 'POST') { const c = { id: ++next, brand: body.brand, notes: null, created_at: now(), client_members: [] }; clients.push(c); return route.fulfill({ status: 201, json: [{ id: c.id }] }); }
      return route.fulfill({ json: clients.map(shapeClient) });
    }
    return route.fulfill({ status: 404, json: { message: `not mocked: ${method} ${path}` } });
  });
  await page.route(new RegExp(`^${SUPABASE}/functions/v1/(invite|notify)$`), async (route) => {
    const req = route.request(), fn = req.url().endsWith('invite') ? 'invite' : 'notify', body = req.postDataJSON?.() ?? null;
    calls.push({ fn, method: 'POST', body });
    if (fn === 'notify') return route.fulfill({ json: { sent: 0 } });
    if (body.kind === 'staff') { staff.push({ user_id: `u${++next}`, name: body.name, role: body.role, created_at: now() }); return route.fulfill({ json: { ok: true, email: 'sent' } }); }
    const c = clients.find((x) => x.id === body.client_id);
    if (c.client_members.some((m: any) => m.email === body.email)) return route.fulfill({ status: 409, json: { error: 'They are already on this client', field: 'email' } });
    c.client_members.push({ id: ++next, name: body.name, email: body.email, whatsapp: body.whatsapp ?? null, created_at: now() });
    return route.fulfill({ json: { ok: true, email: 'sent' } });
  });
  await page.route(new RegExp(`^${SUPABASE}/storage/v1/object/`), async (route) => {
    const req = route.request(), path = new URL(req.url()).pathname;
    if (path.includes('/object/sign/')) {
      if (req.method() === 'GET') return route.fulfill({ contentType: 'image/png', body: PIXEL });
      const { paths } = req.postDataJSON();
      return route.fulfill({ json: paths.map((p: string) => ({ path: p, signedURL: `/object/sign/stage-photos/${p}?token=t`, error: null })) });
    }
    if (req.method() === 'DELETE') { calls.push({ fn: 'remove', method: 'DELETE', body: req.postDataJSON() }); return route.fulfill({ json: [] }); }
    calls.push({ fn: 'upload', method: req.method(), body: path });
    return route.fulfill({ json: { Key: path } });
  });
  return { calls, requests, messages, bookings, orders, clients, staff };
}

/** Signs in to the mocked admin (mockAdmin) with the right code. */
export async function signInAdmin(page: Page) {
  await page.locator('#si-e').fill('mazen@fullcircle.test');
  await page.getByRole('button', { name: 'Send me a code' }).click();
  await page.locator('#si-c').fill('123456');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.locator('#main h1').waitFor();
}
