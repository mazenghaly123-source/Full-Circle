# Arabic under /ar, from the same pages

The site is in two languages (Mazen, 26 Dec 2026): English at `/`, Arabic at `/ar`, every page under the
same name (`/about`, `/ar/about`). Both come from one page file. The English line in the page is the key of
its Arabic (`t('Request a sample')`), and one stylesheet is written for English and mirrored for Arabic at
build time.

## Why

- **One page file, not two.** A copy of each page in Arabic drifts from the English one within weeks. Here a
  section added to a page is in both languages or the build stops.
- **The English line as the key, not `home.hero.title`.** The page still reads as a page, the prototype's
  words stay where they were, and changing an English line drops its old Arabic instead of leaving it stale.
- **A missing Arabic line stops the build.** Half-Arabic pages read as machine work, which is the one thing
  Mazen ruled out.
- **A path, not a subdomain or a cookie.** Search engines index both, a link opens in the language it was
  copied in, and the static assets need no code to choose.
- **A mirrored stylesheet, not logical properties everywhere.** The prototype's CSS is kept rule by rule for
  parity; rewriting 2,000 lines of `left`/`right` would have put that at risk.

## Consequences

- A visitor is never moved to a language by their browser or country; the header and the footer offer the
  other one, and the switch loads the page in full so the scripts start again in it.
- The Arabic is written for the page and may say a line differently from the English. It is reviewed as
  Arabic, not against the English.
- The forms save what they always saved, in English, plus the language. Staff read one language; the client
  is answered in theirs.
- `/admin`, the markdown versions and `llms.txt` stay in English.
- Words live in three files by who needs them: `src/i18n/ar.ts` (pages), `src/i18n/ar-scripts.ts` (scripts,
  fetched on Arabic pages only) and `supabase/functions/_shared/ar.ts` (shared with the Edge Functions).
