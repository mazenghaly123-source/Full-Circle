# Handoff (30 Oct 2026, improvement rounds 21 Dec, the new version in two languages 26 Dec)

For a new Claude session that has none of the earlier chat history (Mazen may continue from another
Claude account). Read this first, then [CLAUDE.md](../CLAUDE.md), [production-plan.md](./production-plan.md)
§2 and §10, [deploy.md](./deploy.md) and [whatsapp.md](./whatsapp.md). Everything below was checked on
23–30 Oct 2026 against GitHub, the Supabase project, the live domain and the PRs. Where something could
not be checked, it says so.

**Working with Mazen:** reply in Arabic (Egyptian), very briefly. He wants finished work merged to `main`
so it goes live, and since his first social post (29 Oct) he wants it fast: "build it and put it on the
site, don't stop to ask me" (29 Oct, for the garment). Still say what you will build in two lines before
a large job. Open a PR from `claude/practical-gauss-hadquv` (restart it from `main` first), wait for CI
(`site` in two halves, about 20 minutes, `backend`, Workers Builds), fix what fails, then merge with a merge commit.
CodeRabbit no longer reviews (the repo has under 10 stars, and Mazen decided not to pay for it, 30 Oct).
**The site's data is real now** (see *Supabase*): never send test requests to it.

**In a cloud session:** the repo pins a Playwright that differs from the pre-installed Chromium. Run the
suites through a local config that is never committed (`pw.local.config.ts`, listed in `.git/info/exclude`):
`import base from './playwright.config'; export default { ...base, use: { ...base.use, launchOptions: { ...base.use?.launchOptions, executablePath: '/opt/pw-browsers/chromium' } } };`
then `npx playwright test -c pw.local.config.ts …`. For `scripts/test-db-local.sh`, first run
`apt-get install -y postgresql-16-pgtap`.

## The new version, in English and Arabic (26 Dec 2026)

Mazen asked for one big step while credits were left, and approved this one: release the simpler site, Design your
sample and the whole site in Arabic together. It is on **`claude/v2-english-arabic`**, not in `main`: he sees the
preview first. Fares (through Mazen): "we make everything, put everything on the site, nothing is missing here".
Mazen: the Arabic must be real and premium, not an AI's.

What is in it:
- The simpler site (Services as one page, Home cut to one line of thought, the doors on How it works, Track's demo
  order) merged with the improvement rounds below.
- **Design your sample** with 14 pieces and everything the factory makes; its spec sheet is saved with the request,
  shown in `/admin`, in the emails and on Track (`_shared/sample.ts` checks it on the server).
  The piece in the middle is a photographed garment that turns (see *Real, not drawn* below); the two hoodies are the sewn 3D
  the reels' v2 files show (https://claude.ai/artifact/E23iqB4qttJhMmUvZDReaB).
- **Fabrics**: every fabric, wash, trim and logo method, each a close-up photo made in Canva, until the factory's own
  photos take their place ([placeholders.md](./placeholders.md)).
- **Arabic at `/ar`**, every public page, the forms, their answers, the emails and the calendar invites. How it works
  in the code: CLAUDE.md, *Site code*, "Two languages". `/admin` stays in English and shows the request's language.
- The markdown versions, `llms.txt`, the sitemap (both languages, hreflang) and the share card (`og-ar.jpg`) follow.

**Real, not drawn (27 Dec 2026).** Mazen, on the first preview: what makes the site look AI-generated is the small details
generated in code (fabrics, zips, trims) and the weak 3D, the trousers above all; find real or ready-made ones, everywhere,
and make that the rule (CLAUDE.md, *Design system*). Replaced:
- Every other 3D piece in the builder: 25 ready-made garments (CLO models under CC BY 4.0 or CC0, credited on the page), photographed
  all the way round in Blender with scanned fabrics, dyed and branded in the browser. No three.js there any more.
  How they are made, and how to add one: [turntables.md](./turntables.md); the scripts are in `scripts/studio/`.
- **The hoodie and the zip hoodie are the sewn ones again (Mazen, 27 Dec, later that day: "they are better")**: live 3D, in
  the builder, its cards and sheet, Home's band and How it works. `sewn.ts` (scene and turning), `sewn-hoodie.ts`, `sewn-cloth.ts`,
  `sewn-paint.ts`, the models in `src/assets/models/`; `piece.ts` puts them and the photographed pieces behind one door. Everything else
  stays photographed.
- Every swatch, wash, button, zip, cord, label and logo: 56 close-ups made in Canva.
- How it works' garment (a sketch, the garment's own cutting pattern, the real piece) and its swatches, Home's band, the
  spec sheet's pictures, and the icons (Hugeicons).
Still ours to draw: the mark and its circle, the hero's 3D mark. Still wanted from Mazen: the factory's own close-ups and the floor's
photo ([placeholders.md](./placeholders.md)). ChatGPT's connector was not in that session; Canva made the pictures.

**To go live, in this order** (nothing below has been done; the first two touch the live project, so they need Mazen's
word):
1. Migrations: `20261205183000_brand_optional` and `20261226150000_design_and_language` (they only add) through the
   MCP; `20261109200000_bookings_retention` holds a DELETE, so Mazen runs it in the SQL editor (any time before Nov 2027).
2. Redeploy `submit-request`, `submit-contact`, `book-call` and `notify` with every `_shared/*.ts` file (`ar.ts` and
   `sample.ts` are new), `verify_jwt: false`. The new functions answer the live site's requests too, so this comes
   before the merge; a request with a design would be refused by the old ones.
3. Merge to `main`.
4. In the Supabase dashboard, paste `supabase/templates/sign-in-code.html` again: the code email is now in both
   languages (Auth sends one template, whatever the page's language).

New gotchas:
- **A missing Arabic line stops the build** and names it. `ARABIC_DRAFT=1 npx astro build` writes them all to
  `ar-missing.json` instead. What shows only on Cloudflare's branch previews (`src/data/pending.ts`) needs its Arabic too:
  check with `WORKERS_CI=1 WORKERS_CI_BRANCH=x npx astro build --outDir /tmp/preview`.
- **`tests/css.spec.ts` compares `global.css` with the built file:** the build now has three stylesheets (`global.*`,
  `ar.*`, `admin.*`).
- The Arabic share card is drawn by `node scripts/og-image.mjs ar` (`CHROMIUM=/opt/pw-browsers/chromium` in a cloud session).

## Improvement rounds (21 Dec 2026)

Mazen asked for agents to review the site and keep improving it, with placeholders where real data is missing.
Three rounds of parallel agents, each in its own worktree, merged on `claude/confident-cori-7amj9h` (not yet in
`main`). No new pages or visible sections; parity, behaviour, CSS and markdown suites green at all three sizes.

What changed:
- **Content and placeholders:** the real data still to come is in `src/data/placeholders.ts`, read through
  `real()`, so a placeholder shows nothing anywhere (pages, structured data, sitemap, emails) until it is real;
  the list for Mazen is [placeholders.md](./placeholders.md). The fabric weights left How it works' demo (Mazen).
  llms.txt gives each category's minimum; the floor-visit FAQ points at Book a call.
- **UX review:** [ux-review.md](./ux-review.md) (sitemap, four visitor journeys, proposals). Built from it: a next
  step on dead-end pages, Request a sample back in the open phone menu.
- **Accessibility:** axe clean; focus kept and named controls for keyboards and screen readers; small red text
  to Bone with the red dot; 44px touch areas on phones that move nothing on screen.
- **Phone:** menu buttons, landscape layout, notch gutters (`viewport-fit=cover`), keyboard hints on fields, the
  bottom bar stepping aside while a field is typed in, the header not coming back on a bounce past the end.
- **Bugs:** the `.ics` invite folded by octets, one-hop redirects for `/x.html/`, fields capped at what the
  functions accept, Track's errors (orders that cannot load, Resend code, a WhatsApp link, Cairo time in the log),
  the admin keeping its session offline, a booking inside the 3 hours' notice refused as too soon, Request a
  sample and Contact checking "Email or WhatsApp" when the field is left.
- **Performance:** first-screen fonts preloaded only; photos shown as they load; the WebGL probe only on Home;
  three.js slimmed to the parts the hero uses (a vendor alias); each form, Track and How it works script split
  out with its own page; the cursor loop sleeps when nothing moves; Book a call asks for free times only when
  they are old and the visitor is back (no timer).
- **Flows:** Book a call laid out as the calendar from the first paint, so nothing jumps when the times come.

Needs Mazen:
- **Deploy `book-call`** through the Supabase MCP (`deploy_edge_function`): `book-call/index.ts` and
  `_shared/booking.ts` changed (the too-soon refusal, the invite folding). Send every `_shared` file with it
  (`booking.ts`, `emails.ts`, `forms.ts`, `server.ts`, `whatsapp.ts`), as they import one another. Until then the
  live function calls a time inside the notice "taken"; the page already says "too soon" itself.
- The values in [placeholders.md](./placeholders.md).
- The open proposals in [ux-review.md](./ux-review.md) §5 (proof strip, Book a call in the header, a portal preview
  on Track, plain words for trade terms, …): decisions, nothing built.

New gotchas:
- **`astro preview` daemonizes in a cloud session,** so Playwright's `webServer` fails with "exited early". Start
  it first (`npx astro preview --port 4321 --host 127.0.0.1`), check it answers, then run Playwright with
  `PORT=4321` so it reuses it. Restart it after every build (`npx astro preview stop` or kill its pid).
- **three.js goes through `src/scripts/vendor/three.module.ts`** (an alias for `three` in `astro.config.mjs`), which
  exports only the names the hero uses. A new three.js name must be added there or the build fails. In dev mode
  the first load can fall back to the flat mark; check the 3D mark on a build.
- **Split page scripts:** each split page (Request a sample, Contact, Book a call, Track, How it works) has a
  one-line `<script>` importing its feature, which registers itself with `provide()` (`core/lifecycle.ts`), plus a
  `Lazy` entry in `main.ts` for page changes. `tests/speed-access.spec.ts` matches the chunk names
  (`request`, `track`, `book`, `contact`, `demo-order`, `garment`): renaming a module renames its chunk.
- **Lighthouse or any browser run** of `/book-a-call`, `/request-a-sample`, `/contact` or `/track` must block
  `*supabase.co*` and Turnstile (or use `mockBackend`), or it reaches the real project.
- **Fonts:** `localWithSubsets()` in `astro.config.mjs` wraps Astro's local font provider so each file records its
  subset; without it Astro preloads nothing or every subset. The test "the first screen preloads its latin faces
  only" (`tests/behaviour.spec.ts`) guards it.

## Branches

| Branch | Holds | State |
|---|---|---|
| `claude/v2-english-arabic` | The new version in two languages (26 Dec), with the improvement rounds of 21 Dec in it | Waiting for Mazen's OK on the preview |
| `main` | **Everything:** phases 1–4, phase 5's search and sharing, WhatsApp from the system number, the redesign (see *In progress*) and the designed emails | Live |
| `claude/practical-gauss-hadquv` | The working branch (29–30 Oct): the Turnstile site key (PR #24), the garment figure (PRs #25, #26), keeping Supabase awake (PR #27) | PR #27 open when this was written; restart it from `main` for new work once merged |
| `claude/tender-rubin-ahjc3t` | Design, Build, Launch on Home (PR #22), the request form's quantity (PR #23) | Merged to `main`, safe to delete |
| `claude/leather-imports` | Leather with the jackets, imported fabrics at a competitive price (PR #21, 27 Oct) | Merged to `main`, safe to delete |
| `claude/phase-3-portal`, `claude/phase-4-admin`, `claude/phase-5-seo`, `claude/phase-4-whatsapp` | Phases 3–5 and WhatsApp (PRs #8 → #11) | Merged to `main` (23 Oct), safe to delete |
| `claude/keen-gates-vu1na0` | One unmerged commit (13 Oct): enables Cloudflare's Claude Code plugin in `.claude/settings.json`. Everything else on it is merged (PRs #1, #2) | Optional, can be dropped |
| `claude/phase-2-requests`, `claude/intelligent-fermi-ddqnas`, `claude/audit-code-cleanup`, `claude/bold-mccarthy-t9fppt`, `claude/trusting-albattani-5sxko8` | Already fully in `main` | Safe to delete |

Mazen asked on 23 Oct for everything to go to `main` so he can try the new site. The stacked PRs
were merged in order, #8 → #9 → #10 → #11 (each next PR's base moved to `main` first), then the
redesign branch. New work starts from `main`.

CI was green on every PR when it was merged (23 Oct): the GitHub `site` and `backend` jobs and Cloudflare's
**Workers Builds: full-circle**. That check had failed on every PR since #6: Wrangler 4.146's
`wrangler preview` refuses to run without a `previews` block in `wrangler.jsonc`, so the block was
added (empty) on `claude/phase-3-portal` and merged up the stack. Build logs are only in the
Cloudflare dashboard (Workers & Pages → `full-circle` → Builds).

## Live vs not

- **Live, from `main` (everything since 23 Oct):**
  - The 7 pages and the 404 at parity with the prototype, with Home redesigned, and `/privacy`.
  - The request and contact forms, which send to the one Supabase project, real data since 30 Oct,
    through the real Turnstile widget (29 Oct).
  - The real portal on Track and `/admin`, signing in against the same project (Mazen is on the team as a developer, see *Supabase*).
  - How it works' garment figure, one per product (29 Oct).
  - Search and sharing. WhatsApp from the system number is in the code but off until Meta's secrets
    are set.
- Cloudflare deploys `main` to **fullcircle-co.com** (+ `www`) and
  **full-circle.mazenghaly123.workers.dev**, a few minutes after a merge. The domain answers from a cloud
  session (checked 29 Oct: every page 200, the share card, the garment live).

## Supabase

- Project **full-circle-staging**, ref **`kmsrzeqxgufrodefclty`**, Frankfurt (eu-central-1), free
  plan. Despite the name it is the live project: Mazen decided on 30 Oct to keep it, on the free plan,
  for the first months, and to upgrade the same project to Pro once orders run on the portal (for the
  backups; the free plan has none). No second project is planned.
- **Migrations applied** (all 17 in `supabase/migrations/`, and the versions match; checked 8 Nov):
  `20261015103850` requests_and_messages, `20261015103905` consents_request_index,
  `20261015140000` requests_without_files, `20261020221044` clients_orders_and_portal,
  `20261021002550` order_code_suffix, `20261021003118` admin_functions_support,
  `20261021022945` sample_gate_latest, `20261021064023` whatsapp.
- `20261026090000` delete_expired (applied by Mazen in the SQL editor, 26 Oct; the MCP counts its
  DELETE as destructive): the nightly clean-up `/privacy` promises. At 01:15 UTC pg_cron deletes
  requests without an order, and messages, a year after they arrived; consent records stay
  (`supabase/tests/database/retention.test.sql`).
- `20261027071333` requests_in_portal (27 Oct, through the MCP): `my_requests()`, the requests the
  portal lists. `20261027074938` my_requests_staff (same day, MCP): staff, who see every order
  on Track, no longer see a converted request of theirs as well. `20261027100100` expired_accounts (the clean-up also deletes the sign-in accounts a
  request opened, a year on): applied by Mazen in the SQL editor on 30 Oct, with the clean-out of the test data.
- `20261108095056` request_also (8 Nov, MCP, adds only): requests' `also` (question 05), `heard` and `sells` (the
  answers after sending) and `follow_up`, the key `submit-request` returns so the sender can send those answers.
- `20261109180942` bookings and `20261109181049` bookings_own_calendar (9 Nov, MCP, add only): calls booked on
  `/book-a-call`, staff read them and move their status; one booking per time (a closed one frees it).
  `20261109200000` bookings_retention (the nightly clean-up also deletes a booked call a year after it) holds a
  DELETE: **not applied yet**; Mazen runs it in the SQL editor with
  `insert into supabase_migrations.schema_migrations (version, name) values ('20261109200000', 'bookings_retention');`
  (it only matters a year on, before November 2027).
- `20261030151642` keep_awake (30 Oct, MCP): `public.alive()`, which anon may call; the Worker calls it
  twice a day so the free plan never pauses the project.
- `20261030153525` developer_role and `20261030153541` developer_is_owner (30 Oct, MCP): a third staff role,
  **developer**, that can do everything an owner can (`private.is_owner()` counts both). Mazen asked to be a
  developer, not the owner, with full rights: his staff row was changed to `developer` the same day.
  The same day Mazen added Okasha, Fares and Malak as owners.
- `20261030170000` delete_order (30 Oct): an owner or a developer deletes a **cancelled** order from its page
  in `/admin` (type its code to confirm), log, photos and messages with it; its request goes back to the inbox.
  The photos' files go through the Storage API (a new delete policy for owners on `stage-photos`). Applied
  by Mazen in the SQL editor on 7 Nov (it holds a DELETE); the project lists it. Mazen's first test
  order (FC-2501, 30 Oct) was cleared by hand in the SQL editor and the code sequence set back to FC-2501.
- **Edge Functions deployed** (all with the JWT check off), matching `main`:
  - `book-call` v1 (9 Nov: Book a call on the page; checked live with { slots: true } and two refused bookings, nothing written),
  - `submit-request` v11 (8 Nov: question 05 and the answers after sending, PR #35; the files deployed were compared with the repo's), `submit-contact` v7, `invite` v8 (30 Oct: developers add staff), `notify` v6 (24–25 Oct, with the designed
    emails of PR #16; the deployed files were compared with the repo's), `send-sms` v1,
    `whatsapp-webhook` v1.
  - The form rules of 27 Oct (no "Under 60") reached the project with v11 on 8 Nov.
  - Deploying through the MCP needs every file a function imports (`<slug>/index.ts` and all four
    `_shared/*.ts`), passed with `verify_jwt: false`.
  - Checked: test request FC-2509 (23 Oct) was saved and logged with the WhatsApp version's wording.
- **Emails** (`_shared/emails.ts`, PR #16): every email the functions send has the site's look (dark,
  the logo, one card), like the sign-in code email (`supabase/templates/sign-in-code.html`, pasted by
  Mazen into Auth → Emails → Magic link). The images load from `https://fullcircle-co.com/email/`.
- **Secrets** (seen in the dashboard, 23 Oct):
  - Set: `RESEND_API_KEY` (20 Oct) and `EMAIL_FROM` = `Full Circle <hello@fullcircle-co.com>`
    (23 Oct). The staff alerts for FC-2508 and FC-2509 went out through Resend (`sent`). The receipt
    to a brand that gives an email has not been tried yet.
  - Supplied by Supabase automatically: `SUPABASE_URL`, `SUPABASE_ANON_KEY`,
    `SUPABASE_SERVICE_ROLE_KEY` and `SUPABASE_SECRET_KEYS`.
  - `TURNSTILE_SECRET_KEY`: the real widget's secret. Mazen said "done" on 29 Oct, after the build with
    the site key went live; it was not checked (a check means sending a request, and the data is real).
    If it is missing, the project falls back to Cloudflare's always-pass test key, which refuses the real
    widget's tokens: every form would fail. Mazen has not yet sent a request from his phone to prove it.
  - Not set: `STAFF_EMAILS` and `SITE_URL` (the defaults are used), `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID`,
    `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN` and `SEND_SMS_HOOK_SECRET`.
- Data (checked 30 Oct, after the clean-out): no requests, orders, clients, messages or consents; one
  Auth user and staff row, Mazen (developer since 30 Oct); the code sequence restarts at FC-2501; one test file left in the
  bucket `stage-photos`.
- Auth settings: sign-ups off, OTP expiry, the code template and SMTP are done (24 Oct, see *Waiting
  on Mazen*); captcha and the phone hook wait for Turnstile and Meta.

## Cloudflare

- Hosting is Workers with static assets ([ADR 0002](./adr/0002-cloudflare-workers-static-assets.md)).
  `wrangler.jsonc` holds the whole configuration. Cloudflare's Git integration builds every push:
  `main` deploys live with `npx wrangler deploy`, and other branches get preview URLs through
  `npx wrangler preview` (which needs the `previews` block in `wrangler.jsonc`).
- The domain is live: the deploy from `main` attached `fullcircle-co.com` and `www` (dashboard,
  23 Oct).
- **Set by hand in the dashboard:**
  - The GitHub connection.
  - Build command `npm run build`, deploy command `npx wrangler deploy`, and preview builds on.
  - workers.dev turned on (Worker → Domains and routes → workers.dev → Enable).
  - The domain's nameservers, moved at GoDaddy to `alfred.ns.cloudflare.com` and
    `eve.ns.cloudflare.com`.
  - The custom domains themselves come from `wrangler.jsonc` (`routes`); no DNS was added by hand.
- **Two cron triggers** (`triggers` in `wrangler.jsonc`, PR #27): the Worker's `scheduled` handler calls
  Supabase twice a day so the free plan never pauses the project.
- **Not done yet:**
  - ~~`"workers_dev": false`~~ Not needed (9 Nov 2026): the Worker sends workers.dev, www and http to the domain with a 301.
  - Turning off Cloudflare Web Analytics on the zone.
  - No build variables are set, and none are needed: the defaults are the one project
    (`src/data/project.ts`).
- **Turnstile (29 Oct, Mazen's first social post):** an Invisible widget for `fullcircle-co.com`, `www` and
  `full-circle.mazenghaly123.workers.dev`. Its site key is the default in `src/data/backend.ts`, its
  secret is the project's `TURNSTILE_SECRET_KEY`. Preview URLs are not on the widget, so their forms are refused.
- **Vercel is still connected.** Its GitHub app builds a preview of every PR
  (`mazen-s-projects2/full-circle`), although hosting is Cloudflare only (PR #6). Advised to
  disconnect it (24 Oct); Mazen's to do.
- AI crawlers can read the site: `robots.txt` only disallows `/admin`. Mazen should check that
  Cloudflare's "Block AI bots" setting is off for the zone.

## In progress

- **Open:** [PR #27](https://github.com/mazenghaly123-source/Full-Circle/pull/27), keeping Supabase awake
  (`public.alive()` is already applied to the project; the PR adds the Worker cron, its test and the docs).
  Merge it once CI is green.
- **The first social post (29 Oct):** Mazen posted (or was about to). The site was checked for it. The bio
  link suggested to him, so GA4 shows the post's visitors:
  `https://fullcircle-co.com/?utm_source=instagram&utm_medium=social&utm_campaign=first_post`. GA counts only
  visitors who accept the consent bar. Resend's free plan sends 100 emails a day (a request sends 2–3), so
  watch it if requests pick up. Mazen asked about a countdown page for the bio link; advised against it
  (the site is live), and no page was built.

- **The one Supabase project holds real data (30 Oct, Mazen):** the free plan for the first months, Pro
  on the same project once orders run on the portal (for the backups; no move needed). Mazen cleared the
  test data in the SQL editor (orders, clients, requests, messages, consents, every account but his
  owner's; codes restart at FC-2501) and applied `20261027100100` expired_accounts with it. **Send no test
  requests to it.** The Worker calls `public.alive()` twice a day (`20261030151642` keep_awake,
  `src/keep-awake.ts`, `triggers` in `wrangler.jsonc`) so the free plan never pauses it. One test photo
  is left in Storage → `stage-photos` for Mazen to delete.

- **How it works' garment (29 Oct, Mazen, built straight on the site, no mock):** the line figure in the demo ring, one per
  product. On `main` still; the new version has the photographed garment in its place (*Real, not drawn* above).

Done on 23–25 Oct: the WhatsApp-era functions are on staging, the Cloudflare preview build is fixed,
`EMAIL_FROM` is set with the staff alert confirmed, the Auth settings are done, and every email has the
site's look.

- **Design, Build, Launch (27 Oct, Mazen):** Full Circle covers a brand's whole circle, branding and
  launch content included (Mazen does those himself, no prices yet). Home's How it works is now three
  parts, one per arc of the mark (`ARCS` in `site.ts`, `src/data/mark.ts`, `how-scroll.ts`), and the hero
  ring names them; mirrored in `approvePrototype`. Mock: https://claude.ai/artifact/3pEMxPmiymqqYwmfF9AQ9s.
  **Done (7 Nov):** the How it works page on the three parts (mock
  https://claude.ai/artifact/NtY8B87hniCt7qBFrF2BnZ, approved; the step cuts across the arcs were taken out
  at Mazen's word, the logo stays whole). It left the parity suite (`REBUILT`). **Next:** the request form
  offering branding and content, and photos for Design and Launch (give Mazen prompts).
- **Requests on Track (27 Oct, Mazen, after comparing the site with Factory 21):** a request sent with
  an email opens a sign-in for that email (`submit-request`), the portal lists the person's requests
  until each becomes an order they can see (`my_requests`), the sent box links to Track, and the
  receipt email says where to sign in. Sign-ups stay off ([ADR 0003](./adr/0003-supabase-backend-with-invite-only-sign-in.md),
  amended). WhatsApp-only requests get no sign-in until codes on WhatsApp are on. Other ideas from
  the comparison wait on Mazen: a Book a meeting button (Google Calendar or Cal.com, in person or a
  call), proof figures and client logos, the sample fee credited to bulk, a "how did you hear about
  us" question. Our own ideas, proposed to Mazen: a Sample Passport (the five checks measured on the
  approved sample and again on bulk), a "can we make it?" checker (MOQ and sampling from the
  picks), a Jeans Builder (fit, imported denim, wash, trims, a leather back patch with the brand's
  logo), a season planner per market, the Circle Floor (a 3D floor with the 8 stations in a ring,
  the real order moving on it), export-ready labels, reorder with the approved spec. **Next:** Mazen
  picks which to mock first; the Sample Passport and the "can we make it?" checker were suggested
  (both use data the site already has). Mazen liked Factory 21's 3D factory floor most: ours is
  the Circle Floor, on Track, not a copy.

- **Book a call on the page (9 Nov, Mazen, after Factory 21's `/book`):** Cal.com was tried and dropped (it opens
  its own page), then Google Calendar (its setup was too much for Mazen). The site keeps its own calendar:
  `book-call` offers Sunday – Thursday 9:00 – 17:00 Cairo, 30 minutes with 15 between, 3 hours to 3 weeks ahead,
  less the calls already booked; it saves the booking and emails the client and staff, each with an `.ics` invite.
  It cannot see Mazen's own appointments: a way to block times from `/admin` is the next step if he wants it. An
  online meeting's video link goes on WhatsApp (a fixed Meet link from Mazen would go in the invite: `meet` in
  `book-call`). Bookings are in the admin's inbox (Calls).
0. **SEO, GEO and analytics** (Mazen, 24 Oct: "start SEO and GEO, and connect Google Analytics").
   - **Analytics (26 Oct):** GA4 `G-XNT9FPB5RQ` behind a consent bar (Mazen's choice), with page views,
     `generate_lead` for a sent request or message, and `whatsapp_click`; the privacy notice now names
     Google (dated 26 Oct). Search Console is verified by DNS; Mazen submits the sitemap there.
   - **Structured data and titles (30 Oct, PR #29):** Home's graph adds the three parts (Design, Build, Launch)
     as services on the Organization, where the brands sell (`areaServed`), and a FAQPage from the FAQ it shows;
     What we make has a Service with one offer per category and its minimum (`src/data/structured-data.ts`).
     Titles and descriptions: How it works, What we make, Request a sample and Track were sharpened (all
     titles under 60 characters, descriptions under 160). Google shows FAQ rich results only for government and
     health sites since 2023, so the FAQPage is for other search engines and AI answers. Next, when Mazen wants:
     check them in Google's Rich Results Test and Search Console once the sitemap is submitted.
   - **SEO audit and fixes (9 Nov 2026):** the claude-seo plugin (`.claude/settings.json`, pinned to v2.5.0) scored
     the live site 70/100. Mazen asked for every fix and chose: the plain line "Clothing development and manufacturing
     in Cairo, from design to delivery." under the headline on Home, What we make and About (`PLAIN_LINE`); four
     search pages built straight on the preview (`LANDINGS`, `Landing.astro`, footer column *Made in Cairo*); a
     compact consent bar on short phones; About without names. Also: one address per page (`src/canonical.ts`,
     301s), Track noindex and out of the sitemap, `<lastmod>`, IndexNow (`scripts/indexnow.mjs`, its workflow),
     `security.txt`, HSTS `includeSubDomains`, a report-only CSP, structured data on every page, the category lines on
     What we make, Gisr El Suez on Contact, Home and the footer, the 3D mark's set-up split into steps and started
     when idle. **Mazen's to do (off the site):** Cloudflare *Always Use HTTPS*; Bing Webmaster Tools (import from
     Search Console) and the sitemap; a Google Business Profile ("Clothing manufacturer", hours, phone, real floor
     photos), then its link in `sameAs` (`structured-data.ts`) and a map link on Contact; LinkedIn, Facebook, Bing
     Places, Apple Business Connect and Egyptian/B2B directories with the same name and line; real client proof with
     consent; an address on the domain; the floor's map pin (coordinates) for the schema. In a cloud session, the
     plugin's scripts refuse the sandbox's loopback proxy: run them with the proxy variables unset (direct egress works).
   - **AI-readable site (26 Oct), live** (PR #18; the GEO checker scores 8/9, the missing one is an MCP
     file, as there is no MCP server). Mazen approved the plan, the Worker
     ([ADR 0006](./adr/0006-a-worker-for-markdown.md)) and allowing every training crawler. Every public
     page has a markdown version (`src/md/registry.ts`; `/about.md`, `Accept: text/markdown`,
     `/api/md/about`, `/api/md/_catalog`), and `llms.txt`, `llms-full.txt`, `ai.txt` and `robots.txt`
     come from `src/md/agents.ts`. Pages carry `ai-summary` and a markdown `alternate` link; Home's
     structured data is an Organization, a WebSite and a FAQPage (see above). `ai.txt` follows ai-visibility.org.uk's current spec (v1.7.0: an H1 and `##` sections;
     the prompt named v1.1.1, whose `[section]` form the spec now calls superseded).
1. **The redesign** (Mazen, 23 Oct), to set the site apart from a competitor, factory21.co, whose
   Home looks like ours. On `main` since 23 Oct:
   - Done on Home: Microgramma D Extended (the logo's face, `src/assets/fonts/`) for the hero and
     section headlines only; rounded corners on every box, button, field and option site-wide
     (`--r-s/m/l` in the *approved changes* block); far fewer words; the facts, the two paths, the
     8 stages, the sample check and the portal shown with line icons (`src/data/icons.ts`,
     `Icon.astro`). The atelier section on Home and the team section on About were removed (24 Oct).
   - The parity, behaviour, CSS, admin and unit suites all pass. `approvePrototype` loads Microgramma
     into the prototype and mirrors Home's new markup, so **a Home text change must be mirrored
     there too**.
   - Inner pages, one at a time, **each as a mock for Mazen first** (24 Oct): What we make is done (mock
     https://claude.ai/artifact/KBD9Mda8zDTzoMPn2VBnB1, mirrored in `approvePrototype`). About, Contact, Request a
     sample and Track followed straight on the preview (Mazen: no mocks for those). How it works stays as it is
     (Mazen approved it unchanged, 24 Oct).
   - Line figures (the Hairline skill, hairline.lucasmarkes.com): at most one per page, factory
     subjects only, the 3D mark stays the hero, and on phones they work by touch (drag sideways,
     the pose holds after the finger lifts). **Parked:** the first test, a shirt that opens into its
     six pattern pieces (https://claude.ai/artifact/3uMMhCdonw82iRABVTGVS3), did not convince Mazen
     (23 Oct), and figures wait until he picks them up again. Nothing of it is in the repo; the
     published page holds its whole code.
   - **Home edits (Mazen, 23–24 Oct)**, on `main` since PRs #12–#16:
     - Done: the hero fills the screen under the header at every size (*approved changes* block).
     - Done, **fewer shirts** (nobody makes or wears them now): the hero, the sample and the bulk,
       the tracking card and the 8 stage photos are new AI photos made to look like our own cutting
       room, tidier (Soul 2; `src/assets/photos/README.md`). The sample and the bulk are black hoodies,
       the tracking card is raw jeans ("FC-2418 / Denim jeans", mirrored in `approvePrototype`). The
       stage photos are the How it works background.
       Four unused photos from the same set are in `assets/photos-raw/` (`…_20261024.jpg`).
     - Done (Mazen approved the mock, 24 Oct): *What we make* is a row where the photo under the
       pointer grows and the others step back (no lead denim card), and on phones a swipe row where the
       card in the middle is full size (`scripts/pages/make-row.ts`). *How it works* shows the photo of
       the stage behind the pinned ring, changing with the stage and fading out when the ring closes
       into the mark (`.hbgs` in `index.astro`, `how-scroll.ts`). Both are in the *approved changes*
       block and mirrored in `approvePrototype`.
     - Phones show tall versions of the hero and the 8 stage photos (Mazen made them, 24 Oct), so a
       wide photo is not cropped to a strip: `PHOTOS_PHONE` and `BgImg`'s `phoneUpTo`.
     - All six category photos and the Starting and Scaling cards were replaced on 24 Oct with Mazen's
       photos in the same style.
     - When line figures come back, the subject is not a shirt.
2. **Phase 4's "done when"** (a test order through all 8 stages from a phone, on staging) has not
   been tried. The Auth settings are done; Mazen said to test orders later (24 Oct).
3. **The email receipt to a brand** has not been tried: both 23 Oct tests gave a WhatsApp number.
   One request with an email as the contact covers it, and shows the new email design.
4. **About** gets its own pass later (Mazen), with the real `about-floor` photo.

## Waiting on Mazen

Decisions:
- The **5 items "decided in the build"** ([production-plan.md](./production-plan.md) §2):
  1. A new code for orders that don't come from a request, and `-B` for a second order from one
     request.
  2. The sample gate is enforced by the database.
  3. No Undo: a stage can be moved back.
  4. A decision can be opened without photos.
  5. When a person is removed, the log keeps their name.
- Keep or drop the Cloudflare plugin commit on `claude/keen-gates-vu1na0`.
- Submitting the sitemap in Search Console (`https://fullcircle-co.com/sitemap.xml`).
- In GA4, turning off Enhanced measurement → "Page changes based on browser history events" (the
  site sends its own page views; see production-plan.md §6).


Small, on Mazen:
- ~~Book a call's calendar through Cal.com~~ (dropped 9 Nov: the page books on its own calendar, see CLAUDE.md).
- Delete the two test photos in Storage → `stage-photos` (`3/…` and `4/…`; their orders are gone).
- Send one request from his phone (it is real data now, and it shows in `/admin`), to prove the
  Turnstile secret is set (see *Supabase*).
- Check where a reply to `hello@fullcircle-co.com` goes (the emails are sent from it). If nowhere,
  Cloudflare Email Routing (free) can forward it to the Gmail inbox.
- Upgrade the Supabase project to Pro once orders run on the portal.

Dashboard and account tasks:
- ~~**Supabase Auth (staging):** sign-ups off, OTP expiry 600 s, `{{ .Token }}` in the Magic Link template,
  SMTP through Resend.~~ Done by Mazen on 24 Oct, with the Site URL set to `https://fullcircle-co.com` and the
  email OTP length set to 6 (Supabase's default had become 8). Confirmed: Mazen signed in to `/admin` as owner.
- **Turnstile:** the widget and the forms are done (29 Oct). Left: turn on captcha in staging's Auth →
  Attack Protection with the same secret (the portal and `/admin` already send a token), and the secret
  on the live project at launch.
- **Meta:**
  - A Business portfolio and a WhatsApp app (business verification uses Full Circle's documents).
  - A **new SIM** for the system number.
  - Submit and approve the **6 templates** in [whatsapp.md](./whatsapp.md).
  - Then set the 5 WhatsApp secrets and the Send SMS hook.
- **A real photo of the floor** for About (`about-floor`). The atelier and team sections were removed
  (24 Oct), and About gets its own pass later.
- The PDPC filings (§7).

## Gotchas

- **The project named full-circle-staging is the live one** (30 Oct). Its data is real: no test
  requests, no test orders, and every migration is tested locally first (`scripts/test-db-local.sh`).
  The sign-in never creates an account (`create_user: false`).
- **CI's runner is slower than a cloud session.** A test that samples an animation mid-way passes here
  and fails there (the garment test did, 29 Oct): compare with exact end states, as
  `tests/behaviour.spec.ts` now does with `figurePaths(…, REST)`.
- **The Turnstile site key and secret change together.** The site key in `src/data/backend.ts` and
  staging's `TURNSTILE_SECRET_KEY` belong to one widget; change one without the other and every form is refused.
- **Supabase MCP and destructive SQL:**
  - DROP, DELETE and TRUNCATE (even inside a transaction that is rolled back) wait for a
    confirmation that never reaches a cloud session, so they time out.
  - Give Mazen the SQL to run in the dashboard's SQL editor, with an insert into
    `supabase_migrations.schema_migrations`.
  - Name each local migration file with the version the project records.
  - Never edit an applied migration; add a new one.
- **Parity is the bar:**
  - `tests/parity.spec.ts` compares every page with `prototype/index.html` at 1440×900, 390×844 and
    375×667.
  - Never edit the prototype.
  - Approved departures go in the *approved changes* block at the end of `src/styles/global.css`,
    mirrored in `approvePrototype` (`tests/helpers.ts`).
  - `/admin` has its own design and no parity check.
- **three.js is pinned to 0.160.0** so the 3D mark renders like the prototype's. The mesh is built
  in a Web Worker. Don't upgrade it.
- **`-webkit-backdrop-filter` goes before `backdrop-filter`.** `tests/css.spec.ts` checks that the
  minifier kept every rule.
- **No test reaches the real backend.** The browser suites use `mockBackend`, `mockPortal` and
  `mockAdmin`. Without Docker (a cloud session), run the database tests with
  `scripts/test-db-local.sh`.
- **The Supabase CLI is pinned** as `npx supabase@2.121.0`. The function tests need
  `SEND_SMS_HOOK_SECRET` set before `supabase start` (see the CI *backend* job).
- **Mazen's rules** (CLAUDE.md):
  - Confirm big builds with him first.
  - No Arabic site until he asks.
  - No AI photos of the atelier, the floor or the team.
  - No Higgsfield Nano Banana / GPT Image; give him prompts instead.
  - Keep the words short, with no TBC.
  - Don't raise the legal review again.
- The repo on GitHub is `mazenghaly123-source/Full-Circle`.
- The gotchas of the improvement rounds (preview server, the three.js vendor file, split scripts, form pages in
  Lighthouse, the font provider) are under *Improvement rounds (21 Dec 2026)* above.

## Next steps

1. ~~Merge PR #27~~ (merged 30 Oct, with #28, the developer role).
2. ~~**SEO and GEO:** FAQPage and Service structured data, titles and descriptions~~ (PR #29, 30 Oct).
3. ~~**The How it works page on the three parts**~~ (7 Nov). Left: the request form offering branding and
   content, and photo prompts for Design and Launch (*In progress*). Ask Mazen which comes first.
4. **Before the first real order:** the order test (phases 2–4) can no longer run on the real project.
   Agree with Mazen how to prove it: a local stack (`supabase start` where Docker exists), or one real
   request of his own that he deletes afterwards.
5. **Launch items left:** Lighthouse on the domain, captcha in Auth → Attack
   Protection, and Pro when orders start.

## Suggested skills for the next session

- `grilling` before a large build Mazen has not specified (one question at a time).
- `diagnosing-bugs` when something on the live site breaks.
- `tdd` for backend changes (database functions, Edge Functions).
- `artifact-design` (through the Artifact tool) when Mazen does want a mock.
- `writing-for-agents` when editing CLAUDE.md or this file.
