# UX review: sitemap, navigation and visitor journeys

21 Dec 2026. Mazen asked for agents to research modern sites and improve the look and ease of use: the UI, the
sitemap and the visitor's journey through the site. This review covers the information architecture and the
journeys. It was done on the built site at 1440×900 and 390×844.

Each item is marked **small** (safe to build: it moves no pixel the parity suite checks, or it is mirrored in
`approvePrototype`) or **decision** (visual or structural: it needs Mazen, and a mock first).

## 1. Research

**Sources.** Two sites were read on 21 Dec 2026: factory21.co and bommestudio.com. The session's network blocked
indiesource.com and leftyproduction.com. A search found no site called "brandsfactory". Everything else here is
general practice for B2B service sites and editorial sites, as known up to mid-2026, not new research.

**Factory 21** (Cairo, the closest competitor; for contrast, not to copy):
- Menu: What we do, How it works, Our work, About, Contact, plus Log in and Sign up.
- Three actions in the hero: Start your order, Request a sample, Book a meeting.
- Proof everywhere: 600+ brands, 500M+ EGP in sales, a wall of 76+ brand logos, a gallery of made garments.
- Footer columns: System, Guides (Clothing manufacturer, Private label, Start a brand, FAQ), Company, Account,
  and Legal (Privacy, Terms).
- Its lesson for Full Circle is proof, not a longer menu. Full Circle keeps one primary action, which is clearer
  than Factory 21's three.

**BOMME Studio** (NY, development and manufacturing):
- Two menus: by service (private label, full package, cut-make-trim) and by product.
- Clear entry points by size, such as "Under 150 units?".
- Proof: press logos, client logos, years in the trade.
- The process is published with times, and the minimums are given per programme.

**Patterns that hold across strong B2B manufacturer and studio sites in 2025–2026:**
1. **One primary action, always in reach.** It stays in the sticky header on desktop and in a thumb-zone bar on
   phones. The open phone menu repeats it.
2. **Paths by situation, not only by product.** Examples are "starting a brand" vs "moving production", and
   "under N units". Full Circle already does this with Starting / Scaling.
3. **Proof next to the decision.** This means real work, brands made for, numbers, a face and a place. It is the
   biggest driver of trust for a first-time founder, and the area where Full Circle is thinnest.
4. **Expectations before commitment.** The page says what happens after you send, how fast the reply comes, and
   what it costs (at least a range or how pricing works). Full Circle covers what happens next. Cost is left out on
   purpose.
5. **Short forms in steps, with a summary.** The visitor keeps their progress and gets a clear success state with
   a next step. Full Circle does this well on Request a sample.
6. **Booking on the page.** The visitor picks the kind, the day and the time, and the invite comes by email. This
   is done.
7. **Editorial look.** Big type, a few strong photos, chapters you can jump to, motion that explains rather than
   decorates. This is in place: the arcs on Home and the demo order on How it works.
8. **No dead ends.** Every page and every success state ends with a next step.

## 2. Sitemap

### Current

```
/                          Home: hero, Where is your brand?, What we make, How it works, promise, tracking demo, CTA, FAQ, contacts
├── /how-it-works          the demo order (Design, Build, Launch), Where you enter, CTA
├── /what-we-make          six categories (each with Request a sample), what sets us apart, CTA
├── /about                 why one partner, how we work, where our brands sell, CTA
├── /contact               Book a call first, then WhatsApp, phone, Instagram, email, hours; message form
├── /request-a-sample      primary action: 4 picks + "Also want", contact, what happens next
├── /book-a-call           at the floor / phone / online; day, time, details
├── /track                 client sign-in (noindex); orders, decisions, photos, log
├── /privacy               reached from the forms, the cookie bar and (now) the footer
├── search pages (footer "Made in Cairo" column)
│   ├── /clothing-manufacturer-egypt
│   ├── /jeans-manufacturer-egypt      ← linked from What we make › Denim
│   ├── /hoodie-manufacturer-egypt     ← linked from What we make › Hoodies
│   └── /private-label-clothing
├── /404
└── /admin                 staff only (outside the public map)
```

- Header (desktop): How it works, What we make, About, Contact | Book a call, Track order, **Request a sample**.
- Phone: burger menu (7 links, then Request a sample + WhatsApp), and a bottom bar (Request a sample + WhatsApp).
- Footer: Company, Clients, Made in Cairo, Reach us.

### Proposed (for Mazen: nothing here is built)

```
/
├── /how-it-works
├── /what-we-make
│   └── (category anchors; the search pages stay the deep pages for denim and hoodies)
├── /work                  NEW, decision: real pieces made, brands made for (placeholders until real)
├── /about
├── /contact
├── /request-a-sample      primary
├── /book-a-call           secondary
├── /track                 + a no-sign-in preview for visitors (decision)
├── /start-a-brand         planned ad landing page (Starting), already in CLAUDE.md as "later"
├── /move-production       planned ad landing page (Scaling)
├── /brand-and-launch      parked by Mazen; keep parked
├── /privacy
└── search pages (unchanged)
```

The map is already small and clear. The one structural gap is **proof** (`/work`, or a section on Home). The
two ad pages are already planned.

## 3. Findings

| # | Where | Finding | Status |
|---|---|---|---|
| F1 | Phone menu | The open menu had no **Request a sample**. The rule that hides the header's red button on phones also hid the menu's, and the bottom bar hides while the menu is open. The WhatsApp button took the menu links' 37px type. The prototype has the same bug. | **Fixed** (small) |
| F2 | About | The closing band says "A first call, or a visit to the floor", but its only button is Request a sample. (The prototype's own text was "Book a first call…".) | **Fixed** (small): + Book a call |
| F3 | Track | A visitor with no order reaches a sign-in wall with no way on. How it works sends visitors there twice ("See the portal", "See the client portal"). | **Fixed** (small): "No order yet? Request a sample" under the sign-in. The bigger fix is P3. |
| F4 | Contact | "Sent." was a dead end. | **Fixed** (small): "Ready to start? Request a sample or book a call." |
| F5 | FAQ (Home, search pages) | "Can I visit the floor?" said "Book a visit when we schedule your first call", but a visit can now be booked directly. | **Fixed** (small): "Yes. Book a call and pick a visit to the floor." |
| F6 | Footer | No link to the privacy notice. | **Fixed** (small): Privacy under Company. |
| F7 | Whole site | No proof: no brands made for, no counts, no testimonials, no gallery of finished work. Factory 21 leads with all four. | **Decision** (P1) |
| F8 | Header | **Book a call** ("very important", Mazen) and Track order are small, letter-spaced mono links: easy to miss next to the red button. | **Decision** (P2) |
| F9 | Jargon | A first-time founder may not know *tech pack*, *bulk*, *QC*, *grade*, *trims*. They appear on Home (Starting card: "Tech pack"; Scaling: "Bulk must match", "Bulk samples", "QC every run") before they are explained. | **Decision** (P4): a plain word alongside, or a short glossary in the FAQ |
| F10 | Cost | Nothing says how pricing works until the first call. This is a deliberate choice (the sample-price FAQ was removed on 15 Oct). It is still the most common question a founder has. | **Decision** (P5), only if Mazen wants it back |
| F11 | Search pages | They are good entry pages: clear H1, facts, both actions in the hero, related links. They have no proof (see F7), and the breadcrumb is flat (Home / page). | Proof: P1. Breadcrumb: minor |
| F12 | What we make | "Not on the list? Tell us." sends the visitor to the request form. The form has an "Other" product, so this works, but "Tell us" reads like a chat. A WhatsApp button beside it would match the words. | **Decision** (minor) |
| F13 | How it works | The phone ticket's button says only "Request". Its target is clear, but the other buttons on the site say "Request a sample". | Minor |
| F14 | Navigation labels | The menus are clear: verbs for actions, nouns for pages, same labels everywhere. The phone menu numbers its links 00–06; the numbers add nothing for a visitor, but they are part of the look. | Keep |

## 4. Visitor journeys

### (a) A first-time founder from Instagram lands on Home (phone)

1. Hero: "Idea to product. Full circle." with Request a sample / Book a call; the bottom bar shows at once.
2. **Where is your brand?** → Starting → "Start a new brand" (the form opens with *Starting* picked).
3. Or they scroll on: What we make → How it works (the arcs) → promise → tracking demo → FAQ.
4. Request a sample: 4 picks, contact, sent → Continue on WhatsApp / Book a call / Track.

**Friction**
- Nothing on the way shows that other brands trust Full Circle (F7). An Instagram visitor checks Instagram and the
  site for proof before writing.
- "Tech pack", "bulk" and "QC" appear before they are explained (F9).
- Founders often have fewer than 60 pieces. The form starts at 60–150, which is honest, and the FAQ states the
  minimum. That is fine.

**Drop-off risk:** high at the first scroll if the visitor sees no proof. Medium on the form; it is short and
works well.

**Fixes:** P1 (proof), P4 (plain words). Later, the planned Starting ad page (P6).

### (b) A scaling brand from Google lands on /jeans-manufacturer-egypt

1. H1 matches the search. Facts: 150 pcs / colour, samples up to 25 days, imported denims and trims.
2. Request a sample (the form opens with *Denim* picked) or Book a call, both in the hero.
3. Intro, how a jeans order runs, FAQ, related pages, closing band.

**Friction**
- No proof of denim work: no finished jeans, washes or fits shown beyond the hero photo (F11).
- A scaling brand wants to know about capacity and repeat runs ("then it repeats" is told on How it works, not
  here).

**Drop-off risk:** medium. The page answers "can they" but not "have they".

**Fixes:** P1 (a few real denim pieces with their minimums). A link from the closing band to How it works' Build
part is a small follow-up.

### (c) Someone ready to talk (Book a call / WhatsApp)

1. Reached from the header (desktop), the hero's second button, the phone menu, the footer, first on Contact, and
   after sending a request.
2. /book-a-call: pick a kind → day → time → details → Booked (email invite). If the calendar cannot be reached,
   each kind opens WhatsApp with the request ready.
3. WhatsApp is one tap from the bottom bar on every phone page.

**Friction**
- On desktop, Book a call in the header is small mono text (F8).
- Before this review, the phone menu showed WhatsApp but not Request a sample (F1, fixed).
- About promised "a visit to the floor" without a way to book it (F2, fixed).

**Drop-off risk:** low. This is the best-served journey.

### (d) A returning client checks an order on Track

1. Header "Track order" (desktop) or the menu (phone) → sign in with email or WhatsApp → 6-digit code → orders →
   the order: stage ring, next decision (Approve / Ask for changes), photos, specs, approval log.

**Friction**
- The code can be slow, or not arrive. The step-2 screen offers "Use a different email or number" but no resend
  or help line (a WhatsApp link). Worth checking with the portal's owner.
- A first-time visitor clicking "See the portal" from How it works also lands here (F3, fixed in part).

**Drop-off risk:** low for clients, who are motivated. High for curious visitors, until P3.

## 5. Prioritised improvements

### Built in this pass (small, safe)

1. Phone menu: Request a sample shows again beside WhatsApp, both at button size (F1). The CSS is in the
   *approved changes* block.
2. About's closing band: + Book a call (F2). Mirrored in `approvePrototype`.
3. Track sign-in: "No order yet? Request a sample" (F3). Mirrored in `approvePrototype` and in the Track markdown.
4. Contact's sent state: "Ready to start? Request a sample or book a call." (F4)
5. FAQ: a visit to the floor is booked through Book a call (F5). Home, the search pages, the markdown and the
   structured data all read from the same FAQ data.
6. Footer: Privacy under Company (F6). Mirrored in `approvePrototype`.

### Proposals for Mazen (most valuable first)

- **P1. Proof (decision, needs real data).** Add a strip on Home under "Where is your brand?" and on each search
  page: 4–6 real finished pieces (made for brands, with permission), and a line of brand names or logos. It could
  grow into a `/work` page. Use placeholders until the real ones come: `[PLACEHOLDER: brand logo]`,
  `[PLACEHOLDER: finished piece photo + product + quantity]`, `[PLACEHOLDER: number of brands made for]`. Keep
  it quieter than Factory 21: no counters wall, no ticker.
- **P2. Book a call in the header (decision, visual).** Make it an outlined button (btn-line) beside the red
  Request a sample on desktop, and keep Track order as the small mono link. This matches "secondary to Request a
  sample" while making it visible.
- **P3. A preview on Track for visitors (decision, structural).** Under the sign-in, show the demo order card that
  Home already has ("FC-2418 / Denim jeans", approve, request a photo). Or point "See the portal" on How it works
  to Home's demo (`/#h-track`). Then the portal sells itself instead of showing a locked door.
- **P4. Plain words for trade terms (decision, content).** Pair the first use of a trade term with a plain word:
  "Tech pack (the build sheet)", "Bulk (the full run)", "QC (checks)". Or add a FAQ entry, "What is a tech
  pack?".
- **P5. How pricing works (decision, only if wanted).** One FAQ line on how the price is built (per piece, by
  fabric and quantity; a sample price first), with no figures. It was removed on 15 Oct, so it comes back only if
  Mazen asks.
- **P6. The Starting / Scaling ad pages (already planned).** For Instagram ads, one page each, with the request
  form's first pick already made. They would reuse the search pages' template.
- **P7. Track step 2: "Resend code" and "Trouble? WhatsApp us" (small, but in the portal script).** Leave it to
  whoever owns the portal.
- **P8. What we make's closing band: + WhatsApp (decision, minor)**, so "Tell us" can mean a chat.
- **P9. Breadcrumbs on the search pages (minor):** Home / What we make / Jeans manufacturer in Egypt for the two
  category pages, in the markup and the structured data.
