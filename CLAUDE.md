# Full Circle

Starting a new session? Read docs/HANDOFF.md first.

See [AGENTS.md](./AGENTS.md) for this repository's agent instructions, including the
`## Agent skills` configuration (issue tracker, triage labels, and domain docs).

Full Circle is a Cairo end-to-end clothing development and manufacturing partner
(design support → patterns → sourcing → sampling → bulk → QC → delivery) for brands
that are starting or scaling. Owner of the site work: Mazen (design lead).

The production build plan (decisions, phases, open questions) is in
[docs/production-plan.md](./docs/production-plan.md); decisions that are hard to reverse are
in [docs/adr/](./docs/adr/), and the domain vocabulary in [CONTEXT.md](./CONTEXT.md).

## What's in this repo
- `prototype/index.html`: the approved, fully working prototype (single file, 7 pages
  via hash router: home, how, make, about, start, track, contact). This is the visual
  and content source of truth. **Never edit it**; the production build is checked against it.
  Live preview: https://claude.ai/artifact/F2GMqLkJkCS9HhVW2wDXHx
- `prototype/img/`: the compressed web photos the prototype loads (slot name = file name).
- `assets/logos/`: real logo SVGs (horizontal, mark, stacked; bone + carbon).
- `assets/photos-raw/`: full-size originals of the photos.
- The production site (Astro, static): `src/` and `tests/`, described under *Site code* below.
  Deploying: [docs/deploy.md](./docs/deploy.md).
- The backend (Supabase): `supabase/` (migrations, database tests, the form Edge Functions),
  described under *Backend* below.

## Design system (V4.1 "Raw Editorial"): do not drift
- Colours: Obsidian #11110F (bg), Bone #E8E2D8 (text), Charcoal #292925, Raw Cotton #D8D0C3,
  Signal Red #C5322B (the only accent: primary CTA, live dot, approvals). Red button fills use
  #BC2F29 so their text passes contrast; red is never small text (use Bone with a red dot).
  Atmospheric light only (never UI): Indigo #243E8F, Burnt Orange #C96832, Faded Red #A63F3F.
- Type: Microgramma D Extended Bold, the logo's own face, for headlines only (23 Oct 2026: the Home
  hero, section headings, the closing call-to-action band, and the part's name inside Home's How it works
  mark; self-hosted from `src/assets/fonts/`).
  Saira Condensed (stand-in for Eurostile Bold Condensed) for card titles, figures and other
  display text, Geist (for Suisse Intl) for body, IBM Plex Mono (for Suisse Mono) for labels.
  Arabic: Alexandria for headlines and card titles, IBM Plex Sans Arabic for body and labels.
  Mazen is buying Microgramma's web licence: don't raise it again.
- Rounded corners everywhere, never a mix with square boxes (23 Oct 2026): 6px chips and tags,
  10px buttons, options and fields (fields are boxed), 16px cards, photos and panels
  (`--r-s`, `--r-m`, `--r-l`).
- **Real or ready-made, never drawn in code (Mazen, 26 Dec 2026, a rule for most of our work, websites above all).**
  What made the site look AI-generated was the small things generated in code: fabrics, zips, buttons, labels, garments in
  3D. For anything a visitor reads as a thing, look for what exists first: real photos, scanned fabrics (Poly Haven),
  models people made in CLO (Sketchfab, Mint), a professional icon set, stock, sounds. Then a picture made in Canva or
  ChatGPT, and best of all Mazen's own photo. Check the licence and credit it where it asks. No credits or money spent
  without his word, and nothing that takes an hour of modelling. Code lays out, lights, dyes and moves; it does not
  draw a thing.
- Line icons (`src/data/icons.ts`): ready-made, Hugeicons' free set (MIT), 24px, 1.5px stroke, round caps and joins, one
  detail of each in Signal Red. They stand in for text. A new one comes from the same set.
- Dark only. Grain + slow drifting light blobs. Circle motif = the mark's three arcs: Design, Build,
  Launch (27 Oct 2026). An order still moves through the 8 stages (Track, the admin, the database).

## Decisions already made
- **The new version (26 Dec 2026, Mazen):** the simpler site, Design your sample with everything the factory
  makes, and the whole site in Arabic, released together. Fares: "we make everything, nothing is missing here", so
  the site never says something is not for us.
  - The header: Services, Design your sample, How it works, About, Contact, then the other language, Book a call and
    Request a sample. Track order is in the footer and the phone menu.
  - Home: the hero, the eleven jobs on the mark (How it works), Design your sample, What we make, the approved
    sample beside bulk, one call to action. The questions are on Contact; the tracking demo is on Track.
  - Services is one page: the three parts, their services as rows that open the request (`?want=`), then what we make.
  - How it works opens with "Where are you on the circle?" (an idea, a sample or a tech pack, the product), then the
    demo order.
  - **Design your sample** (`/design-your-sample`): 14 pieces built from the fabric up on the three parts; at the end the
    circle closes into a spec sheet that goes with the sample request (or WhatsApp, or paper). No account. Its options
    are the factory's whole list, in `_shared/sample.ts`. The piece in the middle is a photographed garment: a
    ready-made model, 24 photos all the way round, dyed and branded as it is picked and turned with a drag
    (`scripts/pages/turntable.ts`, [docs/turntables.md](./docs/turntables.md)). It replaced the 3D made in code, which Mazen turned
    down twice; never go back to that. **Except the hoodie and the zip hoodie:** Mazen preferred the ones sewn in code and had
    them brought back (27 Dec 2026), live in 3D (`scripts/pages/sewn.ts`; `piece.ts` picks between the two). Leave them.
  - **Fabrics** (`/fabrics`): every fabric, wash, trim and logo method, under the builder's own names, each a close-up
    photo made in Canva until the factory's own takes its place ([docs/placeholders.md](./docs/placeholders.md)).
- **Arabic (26 Dec 2026, Mazen):** real, premium Arabic, never an AI's or a translation's. Written for the page: light
  modern standard Arabic with the trade's own words (باترون، ميلتون، سنجل جيرسي), Western digits, short.
  Not a word-for-word mirror of the English. `tests/unit/arabic.spec.ts` holds the phrases it must never use. The
  request, booking and order emails answer in the client's language; staff emails and `/admin` stay in English.
- Home + inner pages. Clarity first (benchmark: brandsfactory), design moments second.
- One primary action everywhere: **Request a sample**. WhatsApp is secondary.
- Full Circle = the whole circle of a clothing brand, not only making it (Mazen, 27 Oct 2026): a brand
  should need no one else. The work is three parts, one per arc of the mark: **Design** (brand
  identity, product design, tech pack: stages 01–02), **Build** (fabric + trims, patterns, sample,
  production, QC: 03–07) and **Launch** (delivery, product photos, ad creatives: 08). Mazen does the
  branding and the launch content himself. No prices on them yet (maybe later): they are by request.
  The words differ from Factory 21's design studio on purpose; don't copy its menu.
- Home "How it works" is scroll-driven: the section pins and the mark draws itself arc by arc (one
  per part, its photo behind it), and at 100% the arcs have closed into the mark ("Full circle").
  The hero ring names the three parts. Mazen approved the mock (27 Oct 2026):
  https://claude.ai/artifact/3pEMxPmiymqqYwmfF9AQ9s. Design and Launch still use stage photos until
  Mazen makes their own (a branding shot, a product shoot).
- How it works page = "you are the order" on the three parts (Mazen approved the mock, 7 Nov 2026:
  https://claude.ai/artifact/NtY8B87hniCt7qBFrF2BnZ): a demo order walks Design (brand identity, product
  design, tech pack), Build (fabric + trims, patterns, sample, production, QC) and Launch (delivery,
  photos + ads) on the mark's own arcs, whole, never cut into segments (the steps show in the rail under
  it). Production waits at the sample gate until it is approved; at the end the arcs close into the mark.
  Steps in `DEMO_STEPS` (`site.ts`), script `scripts/pages/demo-order.ts`. It is out of the parity suite
  (`REBUILT` in `tests/helpers.ts`); its behaviour tests hold it.
- Hero: real 3D extruded logo (three.js, SVGLoader + ExtrudeGeometry, bone ceramic face,
  darker glossy sides, warm key + orange/indigo rim lights). It does NOT rotate: one settle
  on load, then gentle tilt toward the pointer (finger-drag tilt on phones). Flat-mark
  fallback with a 360° sweep reveal if WebGL fails. On phones (14 Oct 2026) the mark is 1.25×
  bigger inside its ring, and a finger turns it 1.7× as far as the mouse (full turn over 90px),
  following closer. Tilt by gyroscope was considered and dropped: keep it touch only.
  The Home hero fills the screen under the header at every size (Mazen, 23 Oct 2026).
- Mazen REJECTED: the old stacked-layers 3D logo, continuous rotation, magnetic red buttons.
  Keep: custom cursor ring (desktop), photo zoom/card lift, nav underline, row shift with
  red dot, ring-wipe page transitions, count-up numbers, reveal-on-scroll.
- Phone: bottom bar (Request a sample + WhatsApp), header hides on scroll down, full-screen
  menu, snap carousels with dots, animated orange/indigo hero light, labelled hero ring.
  Phone quality matters a lot: test at 390×844 and 375×667.
- Starting/Scaling: the doors on How it works (they were a split section on Home); dedicated ad landing pages later.
- Book a call (Mazen, 8 Nov 2026, "very important"): `/book-a-call`, 30 minutes at the floor, by phone or
  online (`BOOKING` in `site.ts`). In the header, the phone menu, the footer, first on
  Contact, as the Home hero's second button, and after a request is sent. Secondary to Request a sample.
  It books on the page itself, as Factory 21's `/book` does (Mazen, 9 Nov 2026: no outside booking pages, never
  Cal.com or the like, and no Google setup for him to do): how, the day, a free time, the details, "Book it". The
  site keeps its own calendar: the free times are Sunday – Thursday, 9:00 – 17:00 Cairo, 30 minutes, less the calls
  already booked (one booking per time; a closed one frees it). The `book-call` function saves it and emails the
  client and staff, each with a calendar invite (`.ics`) to add in one tap (`_shared/booking.ts`). It does not see
  Mazen's own calendar; the video link of an online meeting goes on WhatsApp. Bookings land in the admin's inbox. If
  the function cannot be reached, each kind opens WhatsApp with the request ready.
- The request form's question 05, "Also want" (Mazen, 8 Nov 2026): optional, any of Branding, Tech pack, Patterns,
  Product photos, Ad creatives, Online store (`REQUEST_ALSO` in `_shared/forms.ts`); How it works carries its picks over (`?also=`). After sending, two
  optional one-tap questions, "How did you hear about us?" and "Where do you sell?" (`FOLLOW_UP`), saved through
  `submit-request` with the request's code and the `follow_up` key it returned (requests' `also`, `heard`, `sells`).
  The Brand + launch page (mock https://claude.ai/artifact/DwvxCoqgJerDn6XAk2knSM) is on hold: Mazen parked it.
- The request form starts at 60–150 pieces (Mazen, 27 Oct 2026): no "Under 60" option. The minimum line under the
  quantity shows only for denim at 60–150, as a small quiet note (no red, it must not look like an error).
- The site takes no files (Mazen, 15 Oct 2026): the request form has no upload, and sketches,
  tech packs and photos come on WhatsApp after the first contact. A sent request shows
  "Continue on WhatsApp", which opens a chat with its code ready to send.
- The legal review of the forms and the privacy notice is done (Mazen, 15 Oct 2026). Don't raise
  it again.
- Tracking portal is part of the build.
- Analytics (Mazen, 26 Oct 2026): Google Analytics 4 (`G-XNT9FPB5RQ`, `src/data/analytics.ts`) behind a
  slim consent bar at the bottom, on the live domain only. Nothing reaches Google before Accept; the
  privacy notice says so and has a Cookie settings button. Search Console is verified by DNS.
- Atelier, floor and team photos must be REAL photos (not AI). Everything else may be AI.
- Fewer shirts (Mazen, 23 Oct 2026): nobody makes or wears them now, so photos, demo orders and
  figures show hoodies, jeans and other products. AI photos must look like our own cutting room
  (white walls with a grey lower band, terrazzo floor, fluorescent tubes, white tables, the FULL
  CIRCLE sign), tidier than it is, and like a phone photo, not a styled shoot. The hero, sample,
  bulk, tracking-card and stage photos were replaced that way on 24 Oct.
- Image generation: never use Higgsfield Nano Banana / GPT Image; give Mazen prompts.
- Site audit part B (13 Oct 2026), all approved: the button red above, Bone + red dot for small
  red text, a scrim over the hero, a gradient behind photo captions, the hero ring stops after one
  circle, labels above form fields, 44px option buttons and tabs on phones, search titles and
  descriptions, described product photos.
- Redesign (Mazen, 23 Oct 2026), to set Full Circle apart from Factory 21 (factory21.co, the
  closest competitor: same promise, light and orange, condensed type, technical labels, loud
  tone): the headline face, the corners and the icons above; Home cut to half its words, icons in
  place of text, fewer mono labels, denim first, the five checks behind "What you approve is what
  ships" (chest, length, sleeve, stitch, colour); the atelier section on Home and the team
  section on About removed (Mazen, 24 Oct 2026). No pop-ups, tickers or slang. Inner pages get the
  same treatment, one page at a time, each as a mock for Mazen first (24 Oct 2026). Done: What we make
  (equal category cards with icon facts, three icon cards, no limits block), then About, Contact, Request
  a sample and Track straight on the preview without mocks (Mazen): titles in the logo's face, one-line
  leads, icon cards (`.three`). How it works was rebuilt on the three parts (7 Nov 2026, above).
- How it works' demo garment (since 27 Dec 2026) is the product picked, as it is at each step: a pencil sketch of the
  photographed garment, its own cutting pattern, then the real piece in the fabric picked, with its logo on from the sample. It
  turns toward the pointer and, on phones, with a sideways drag (`scripts/pages/garment.ts`, on the same turntable).
  It took the place of the line figures of 29 Oct (the Hairline skill), which were drawn in code.

## Confirmed content
- MOQ: tees 60/colour, hoodies 60, tops 60–100, sweatpants 60, shorts 60, shirts 80–100,
  tailored pants 100, jackets 100, leather 100, denim jeans 150/colour, denim jackets 150, knitwear by order.
- Sampling: 7–25 days (cotton fastest, denim longest).
- Sets apart: denim speciality; imported fabrics not in the local market; imported trims.
- Leather and imported fabrics (Mazen, 27 Oct 2026): we have leather for whoever needs it, at the
  jackets' minimum (100) and sampling time (7–25 days). Never say real or faux, and don't list
  leather products. Imported fabrics are distinctive and at a competitive price. No laser work.
- Where they sell: Egypt first (5 Dec 2026), then the Gulf + Middle East, Turkey, China (made in Cairo).
- WhatsApp: +20 101 143 5406 (https://wa.me/201011435406), assumed to be the WhatsApp line.
- Phone: +20 2 2698 7277 · Email: fullcircleworks.co@gmail.com · Instagram: @fullcircle_eg

- Hours: Sunday – Thursday, 9:00 – 17:00. Replies: "we reply quickly" (no promised time).
- Registered name: Full Circle, Gisr El Suez, Cairo. Kept: requests that don't become orders one
  year, orders five years.

## Less text, nothing TBC (Mazen, 15 Oct 2026)
Keep the site's words short; details are not needed for everything. Removed and not to come back
unless Mazen asks: fabrics/weights per category, bulk lead times, the techniques list, the "not in
scope" list, the sample-price FAQ, stage times other than sampling's. No TBC tag is left on the
site. The atelier and team sections are gone (24 Oct 2026); the fabric weights left How it works' demo too
(21 Dec 2026). The domain is **fullcircle-co.com** (20 Oct
2026). Still to come: a real photo of the floor for About (`about-floor`); About gets its own pass later.

## Site code
- **Parity is the bar.** `tests/parity.spec.ts` screenshots each page next to the prototype at
  1440×900, 390×844 and 375×667; a change that moves pixels the prototype did not is a regression.
  Pages rebuilt past the prototype with Mazen's approval are left out (`REBUILT`: How it works, Home, Track), and
  the header and the footer, rebuilt too, are taken from the build on both sides (`chromeOf`). The English pages are
  what parity holds; `tests/arabic.spec.ts` holds the Arabic ones.
  Run the parity, behaviour and CSS suites (`package.json` scripts) after any visual or script change.
- An approved visual departure from the prototype goes in the marked *approved changes* block at
  the end of `src/styles/global.css`, with any markup it needs mirrored in `approvePrototype`
  (`tests/helpers.ts`); the parity suite applies both to the prototype before comparing.
- `src/styles/global.css` is the prototype's CSS in its original order (later blocks override
  earlier ones). Edit rules in place and append new ones under *production additions*. Write
  `-webkit-backdrop-filter` before `backdrop-filter`; `tests/css.spec.ts` checks the minifier kept
  every rule.
- **Two languages** (`src/i18n/`, [ADR 0007](./docs/adr/0007-arabic-from-the-same-pages.md)): English at `/`, Arabic at `/ar`, the same page files (`src/pages/ar/[...page].astro`
  renders each one again). A page writes its English inside `t('…')` and its links inside `to('…')`
  (`useLang(Astro.url)`); the English line is the key, its Arabic is in `src/i18n/ar.ts` (pages),
  `src/i18n/ar-scripts.ts` (scripts, `core/i18n.ts`) or `supabase/functions/_shared/ar.ts` (words shared with the
  functions). **A line with no Arabic stops the build**, so a change to an English line is always followed by its
  Arabic (`ARABIC_DRAFT=1 npx astro build` lists what is missing in `ar-missing.json` instead). An English word Arabic
  says in two ways carries its meaning after `##` (`'Length##call'`), which nobody sees.
- **One stylesheet, mirrored:** `scripts/arabic-css.mjs` turns `global.css` round for Arabic (rtlcss) and adds
  `src/styles/ar.css` (faces, line heights, what stays left to right). Write new CSS in `global.css` as for English;
  put `/*rtl:ignore*/` before a rule that must not turn (a figure that rotates or follows the pointer).
- Browser scripts load once (Astro ClientRouter). Each feature in `src/scripts/` is a `Feature`
  (`core/lifecycle.ts`): `mount(signal)` binds to the live page and stops when the signal aborts;
  `prepare(doc)` writes carried-over state into the incoming page before it shows. The prototype
  was one document: a page you come back to keeps its state (picks, demo progress, open FAQ,
  carousel positions, errors) and replays its CSS entrances, but no transition jumps.
  A feature only one page uses is split out (21 Dec 2026): a one-line `<script>` on its page imports it, it
  registers with `provide()`, and `main.ts` lists it as `lazy` for page changes; `tests/speed-access.spec.ts`
  knows the chunks by name.
- Content (stages, categories, FAQ, contacts) lives once in `src/data/site.ts`; photos are
  registered by slot in `src/data/photos.ts`. The request form's questions, the form rules and the
  words shown with the forms live in `supabase/functions/_shared/forms.ts`, which the site and the
  Edge Functions both import (site.ts re-exports the questions).
- Real data still to come (map link, address line, floor photo…) is a `[PLACEHOLDER: …]` string in
  `src/data/placeholders.ts`, read through `real()`, so it shows nowhere until it is real (21 Dec 2026). The list
  for Mazen: [docs/placeholders.md](./docs/placeholders.md); keep the two in step.
- `Base.astro` writes each page's canonical address, share tags and structured data
  (`src/data/structured-data.ts`, 9 Nov 2026: on every page the business (Organization + LocalBusiness, hours,
  `public/logo.png`), the site, the page (AboutPage, ContactPage or WebPage) and its breadcrumb; Contact adds the FAQ,
  What we make and the search pages the making as a service with its minimums); titles, descriptions, the
  `ai-summary` tag and `noindex` (Track) come from `PAGES` in `src/data/site.ts`. The share cards are
  `public/og.jpg` and `public/og-ar.jpg`, rendered by `scripts/og-image.mjs`. `sitemap.xml` is an endpoint in
  `src/pages/`: every page with a markdown version but Track, in both languages, with its git date as `<lastmod>`.
- One address per page (9 Nov 2026, `src/canonical.ts`): the Worker sends www, plain http, its workers.dev
  address, a trailing slash and `.html` to `https://fullcircle-co.com/<page>` with a 301 (`run_worker_first`
  lists `/*/` and `/*.html` for that). IndexNow: the key file is `public/<key>.txt`, and
  `.github/workflows/indexnow.yml` submits the changed pages after each deploy of main.
- The search pages (Mazen chose four, 9 Nov 2026): `/clothing-manufacturer-egypt`, `/jeans-manufacturer-egypt`,
  `/private-label-clothing`, `/hoodie-manufacturer-egypt`, all from `LANDINGS` in `site.ts` through
  `src/components/Landing.astro`, in the footer's *Made in Cairo* column. Confirmed facts only: no prices, no bulk
  times, no fabric weights. The plain line under the headline on Home, What we make and About is `PLAIN_LINE`
  ("Clothing development and manufacturing in Cairo, from design to delivery.").
- Every public page has a markdown version for AI agents (26 Oct 2026): `/about.md`, `/about` with
  `Accept: text/markdown`, and `/api/md/about`, written in `src/md/registry.ts` from the same data and
  in the page's own words. The one Worker, `src/worker.ts` ([ADR 0006](./docs/adr/0006-a-worker-for-markdown.md)),
  serves them on the paths `run_worker_first` lists in `wrangler.jsonc`. `tests/md.spec.ts` fails when
  the markdown says something its page does not, so **a change to a page's words is mirrored in the
  registry**; a new page needs an entry there and in `run_worker_first`. `robots.txt`, `llms.txt`,
  `llms-full.txt` and `ai.txt` are built together in `src/md/agents.ts` (training crawlers allowed,
  Mazen, 26 Oct 2026).
- Films (23 Dec 2026, `public/film/`: so far the reel on the private HEXIS pitch page, `public/hexis/`): the
  Worker serves `/film/*` with byte ranges (`src/film.ts`), because the static assets ignore them and Safari
  plays no video without them. A new film goes in `FILMS` with its size (`tests/unit/film.spec.ts`).
- No test reaches the real backend: `mockBackend` (`tests/helpers.ts`) stands in for Turnstile and
  the form functions in the browser suites.
- three.js is pinned to 0.160.0 (the prototype's version) so the 3D mark renders identically. Its mesh
  is extruded in a Web Worker (`hero-mesh.worker.ts`, importing three's `src/` modules so the worker
  stays small); the parity suite checks the mark against the prototype's at full size. `three` resolves to
  `src/scripts/vendor/three.module.ts` (an alias in `astro.config.mjs`, 21 Dec 2026), which exports only the
  names the hero uses: add a new name there, or the build fails. Fonts
  come from the `@fontsource` packages (and Microgramma from `src/assets/fonts/`) through Astro's
  local font provider, so builds need no network; `approvePrototype` hands the prototype Microgramma
  inline, and mirrors the redesigned hero, so the 3D mark is still held to the prototype's on Home.

## Backend
- One Supabase project, `full-circle-staging` (Frankfurt, free plan), and since 30 Oct 2026 it holds
  **real data** (Mazen): the test data was cleared, codes restart at FC-2501, and it moves to Pro (same
  project, no move) once orders run on the portal. Send no test requests to it. A Worker cron calls
  `public.alive()` twice a day so the free plan never pauses it (`src/keep-awake.ts`). Every build sends to
  it unless `PUBLIC_SUPABASE_URL` says otherwise (`src/data/project.ts`, `src/data/backend.ts`).
- Row-level security on every table, and the publishable key reaches none of them: the forms
  write through the `submit-request`, `submit-contact` and `book-call` Edge Functions, which check a Turnstile
  token. `supabase/tests/database/` holds who-can-reach-what tests; run `supabase test db`, or
  `scripts/test-db-local.sh` where there is no Docker (a cloud session).
- The portal (`/track`, phase 3) signs in through Supabase Auth with a 6-digit code and reads the
  client's orders under row-level security, and the person's requests that are not orders yet
  (`my_requests`: a request sent with an email opens a sign-in for it, Mazen, 27 Oct 2026) (`src/scripts/core/portal.ts`, no library). Clients and
  staff change orders only through database functions that write the append-only approval log
  (migrations `20261020221044`, `20261021002550` and `20261021022945`); the browser tests stand in for Supabase with
  `mockPortal`.
- The admin (`/admin`, phase 4) is a separate page with its own layout and stylesheet
  (`src/layouts/Admin.astro`, `src/styles/admin.css`: the Studio OS design, not the site's), no
  ClientRouter and no parity check; screens are hash routes (`#/overview`, `#/order/12`) in
  `src/scripts/admin/`. Staff sign in with the same code flow as the portal (`core/auth.ts`, a
  session of its own) and act through the same database functions. Adding people goes through the
  `invite` function (owners and developers add staff; a developer, Mazen since 30 Oct 2026, has every right an
  owner has; they also delete a cancelled order, `delete_order`), and every action asks `notify` to send what it queued (email now, WhatsApp
  after Meta). Its tests are `tests/admin.spec.ts`, on `mockAdmin`.
- WhatsApp goes from a system number through Meta's Cloud API (`_shared/whatsapp.ts`, templates
  only, to numbers that opted in; [docs/whatsapp.md](./docs/whatsapp.md)): portal codes through Auth's
  Send SMS hook (`send-sms`), replies and receipts through `whatsapp-webhook`. Off, and logged as
  skipped, until Meta's secrets are set.
- The functions have no dependencies (a few REST calls in `_shared/server.ts`); type-check them
  with `deno check`. `tests/unit/backend.spec.ts` runs them end to end on a local stack
  (`supabase start`); the CI *backend* job does all three.
- Migrations reach staging through the Supabase MCP (`apply_migration`); keep each local file
  named with the version the project records, so the two histories match. Statements the MCP
  counts as destructive (DROP, DELETE, TRUNCATE, even inside a transaction that rolls back) wait
  for a confirmation that never reaches a cloud session and time out: give Mazen that SQL to run in
  the dashboard's SQL editor, with an insert into `supabase_migrations.schema_migrations` recording
  the local file's version.

## Work rules
- Confirm the plan with Mazen before large builds; don't build unrequested versions.
- A new page or a changed line is finished only in both languages.
