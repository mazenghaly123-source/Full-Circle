# Placeholders: real data still to come

Every value Mazen still has to supply is in one file, [`src/data/placeholders.ts`](../src/data/placeholders.ts)
(the Meet link is in `supabase/functions/_shared/booking.ts`, which the Edge Function can import). A value
still waiting is a string that starts with `[PLACEHOLDER` (or `null`). The code reads each one through `real()`,
which leaves it out while it is a placeholder: **nothing shows on the site, in the structured data, the sitemap or
an email until the value is real.** To fill one in, replace the string, rebuild, and check the page; for the
structured data, also Google's Rich Results Test.

Find them all: `grep -rn "\[PLACEHOLDER" src supabase`.

| Constant | Where it shows once real | What to supply | Format |
|---|---|---|---|
| `GOOGLE_BUSINESS_URL` | Structured data on every page (`sameAs`, `hasMap`); a **Map ↗** link on Contact's *Where* row and in `/contact.md` | The Google Business Profile's share link (Maps → the profile → Share → Copy link) | `https://maps.app.goo.gl/…` |
| `FLOOR_GEO.latitude`, `FLOOR_GEO.longitude` | Structured data: `geo` (GeoCoordinates) of the business | The floor's map pin (Google Maps: long-press the building) | Decimal degrees as strings: `'30.1234567'`, `'31.3456789'` (both or neither) |
| `STREET_LINE` | Structured data: `streetAddress` becomes "*this*, Gisr El Suez" (the pages keep "Gisr El Suez, Cairo") | Building number and street of the floor | `12 Example Street` |
| `POSTAL_CODE` | Structured data: the address's `postalCode` | The floor's postal code | `11811` |
| `LINKEDIN_URL` | Structured data: `sameAs` | Full Circle's LinkedIn company page | `https://www.linkedin.com/company/…` |
| `FACEBOOK_URL` | Structured data: `sameAs` | Full Circle's Facebook page | `https://www.facebook.com/…` |
| `FOUNDING_YEAR` | Structured data: `foundingDate` | The year Full Circle started | `'2021'` |
| `TEAM_SIZE` | Structured data: `numberOfEmployees` | People on the team, floor included | A whole number as a string: `'40'` |
| `MEET_URL` (`_shared/booking.ts`) | Online meetings: the invite (`.ics`), the client's and staff's emails, and the page after booking ("The video link is in the invite") | A fixed Google Meet room | `'https://meet.google.com/abc-defg-hij'` (replace `null`). Then also update the *Online meeting* line in `BOOKING` (`src/data/site.ts`), which says the link comes on WhatsApp, and redeploy `book-call` |
| `PENDING.aboutFloorPhoto` | About's hero (slot `about-floor`; today its tinted placeholder) | A **real** photo of the floor (not AI) | JPG, 1600×900 or larger: add `src/assets/photos/about-floor.jpg` and register it in `PHOTOS` (`src/data/photos.ts`) |
| Photos `fabric-….jpg` and `trim-….jpg` (`src/assets/photos/`) | Fabrics and Design your sample's options: today close-ups made in Canva, one per fabric, wash, metal, zip, cord, label and logo (56) | **Real** close-ups of the factory's own fabrics and trims, filling the frame, in daylight, no hand and no ruler | JPG, 1200×900 or larger, under the same file name; then `python3 scripts/studio/decals.py` makes the builder's small ones ([turntables.md](./turntables.md)) |
| `PENDING.clientLogos` | Nowhere yet: no section shows them (a proposal waiting on Mazen) | Client logos, each with the brand's written consent | `{ name, logo, consent }` |
| `PENDING.proofFigures` | Nowhere yet: no section shows them (a proposal waiting on Mazen) | Figures Mazen can stand behind (brands served, pieces made, markets) | `{ figure, label }` |

Off the site, from the same list in [HANDOFF.md](./HANDOFF.md): Bing Places, Apple Business Connect and Egyptian/B2B
directories, all with the same name, address line and phone as the site.
