// Real data Mazen still has to supply (docs/HANDOFF.md, "Mazen's to do"), kept in one place so each value is
// replaced once. docs/placeholders.md lists every one: where it shows, what to supply and in what format.
//
// The rule: a value still waiting is a string starting with `[PLACEHOLDER` (grep for it), or null where a string
// would not fit. Code that ships a value publicly (structured data, the sitemap, a link on a page, an email) reads
// it through `real()`, which turns a placeholder into null, so the value is simply left out until it is real. Never
// print one of these without `real()`.
//
// To fill one in: replace the string with the real value, rebuild, and check the page (and, for the structured data,
// Google's Rich Results Test). Nothing else needs to change.

export { MEET_URL } from '../../supabase/functions/_shared/booking';

/** Whether a value is still a placeholder (a string starting with `[PLACEHOLDER`). */
export const isPlaceholder = (v: unknown): boolean => typeof v === 'string' && v.startsWith('[PLACEHOLDER');

/** The value, or null while it is still a placeholder (or empty). */
export const real = <T>(v: T | null | undefined): T | null => (v == null || v === '' || isPlaceholder(v) ? null : v);

/**
 * The Google Business Profile's share link (Google Maps → the profile → Share → Copy link). Goes in the business's
 * `sameAs` and `hasMap` (structured data) and as a "Map" link on Contact's "Where" row.
 */
export const GOOGLE_BUSINESS_URL: string = '[PLACEHOLDER: Google Business Profile link, e.g. https://maps.app.goo.gl/AbCdEf123]';

/**
 * The floor's map pin, in decimal degrees (Google Maps: long-press the building, copy the two numbers). Goes in the
 * business's `geo` (structured data). Write them as strings: '30.1234567'.
 */
export const FLOOR_GEO: { latitude: string; longitude: string } = {
  latitude: '[PLACEHOLDER: latitude of the floor, e.g. 30.1234567]',
  longitude: '[PLACEHOLDER: longitude of the floor, e.g. 31.3456789]',
};

/**
 * The building and street of the floor, before "Gisr El Suez" (structured data only; the pages keep saying
 * "Gisr El Suez, Cairo"). With it, the schema's streetAddress becomes "<this>, Gisr El Suez".
 */
export const STREET_LINE: string = '[PLACEHOLDER: building number and street of the floor, e.g. 12 Example Street]';

/** The floor's postal code (structured data: the address's postalCode). */
export const POSTAL_CODE: string = '[PLACEHOLDER: postal code of the floor, e.g. 11811]';

/** Full Circle's LinkedIn company page (structured data: sameAs). */
export const LINKEDIN_URL: string = '[PLACEHOLDER: LinkedIn company page, e.g. https://www.linkedin.com/company/your-page]';

/** Full Circle's Facebook page (structured data: sameAs). */
export const FACEBOOK_URL: string = '[PLACEHOLDER: Facebook page, e.g. https://www.facebook.com/your-page]';

/** The year Full Circle started (structured data: foundingDate). Four digits: '2021'. */
export const FOUNDING_YEAR: string = '[PLACEHOLDER: founding year, e.g. 2021]';

/** How many people work at Full Circle, floor included (structured data: numberOfEmployees). A number as a string. */
export const TEAM_SIZE: string = '[PLACEHOLDER: number of people on the team, e.g. 40]';

/**
 * Real data the site has no slot for yet, so nothing reads it: it waits for Mazen's decision on where it goes
 * (docs/placeholders.md). Listed here so the inventory stays in one file.
 */
export const PENDING = {
  /** The real photo of the floor for About's hero: add src/assets/photos/about-floor.jpg and register it in
   * PHOTOS (src/data/photos.ts). Until then the slot shows its tinted placeholder. Must be a real photo, not AI. */
  aboutFloorPhoto: '[PLACEHOLDER: real photo of the floor for About, 1600×900 or larger, JPG]',
  /** Client logos, each with the brand's written consent to be named. No section shows them yet. */
  clientLogos: [] as { name: string; logo: string; consent: string }[],
  /** Proof figures (brands served, pieces made, markets), each one Mazen can stand behind. No section shows them yet. */
  proofFigures: [] as { figure: string; label: string }[],
} as const;
