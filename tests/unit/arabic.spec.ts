// The site's Arabic (src/i18n). The build itself stops when a page asks for a text with no Arabic; this covers what
// the build cannot see, the words the scripts write in the browser, and holds the voice: real Arabic, with Western
// digits and Arabic punctuation, none of the stock phrases a machine reaches for.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import ts from 'typescript';
import { SHARED_AR } from '../../supabase/functions/_shared/ar';
import { BOOK_ERRORS, BOOKING_NOTICE, KIND_TITLES } from '../../supabase/functions/_shared/booking';
import { DENIM_NOTE, ERRORS, FOLLOW_UP, NOTICE, REQUEST_ALSO, REQUEST_QUESTIONS } from '../../supabase/functions/_shared/forms';
import { PACKING, SAMPLE_PIECES, SHIP_TO, questionsOf } from '../../supabase/functions/_shared/sample';
import { AR } from '../../src/i18n/ar';
import { WORDS } from '../../src/i18n/ar-scripts';
import { fill } from '../../src/i18n/lang';
import { STEPS } from '../../src/data/builder';
import { ABOUT_FLOOR, ARCS, DEMO_FABRICS, DEMO_LAUNCH, DEMO_PRODUCTS, DEMO_STEPS, FLOOR_LINE, STAGES, aboutFigureList } from '../../src/data/site';

const scripts = (dir: string): string[] => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? (/admin|vendor/.test(f) ? [] : scripts(p)) : p.endsWith('.ts') ? [p] : [];
});

/** Every text written in a script's t(…), and in the constants a script hands to t() by name. */
function written(file: string): string[] {
  const src = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true), out: string[] = [];
  const literals = (n: ts.Node) => { if (ts.isStringLiteralLike(n)) out.push(n.text); ts.forEachChild(n, literals); };
  /** The texts an expression can come to: 'a', x ? 'a' : 'b', x || 'a'. Not what decides between them. */
  const said = (n: ts.Node): void => {
    if (ts.isStringLiteralLike(n)) out.push(n.text);
    else if (ts.isConditionalExpression(n)) { said(n.whenTrue); said(n.whenFalse); }
    else if (ts.isBinaryExpression(n)) said(n.right);
    else if (ts.isParenthesizedExpression(n)) said(n.expression);
  };
  const walk = (n: ts.Node) => {
    if (ts.isCallExpression(n) && n.expression.getText() === 't' && n.arguments[0]) said(n.arguments[0]);
    if (ts.isVariableDeclaration(n) && /^(SEND|SENDING|REQUEST_LINE|PATH_LINE|AUTH_ERRORS)$/.test(n.name.getText()) && n.initializer) literals(n.initializer);
    // anything else that reads as a line of English ("Fewer? Book a call"), wherever it is handed on from; an
    // Error's own message is for the console
    if (ts.isNewExpression(n) && n.expression.getText() === 'Error') return;
    if (ts.isStringLiteralLike(n) && n.text !== 'Full Circle' && /^[A-Z][a-z’'?]*( [\w’'?+,.:/()–…-]+)+$/.test(n.text)) out.push(n.text);
    ts.forEachChild(n, walk);
  };
  walk(src);
  return out.filter(Boolean);
}

test('everything the scripts write has its Arabic', () => {
  const need = new Set([...scripts('src/scripts'), 'src/data/builder.ts'].flatMap(written));
  // the callouts on How it works' garments, of a measure ("Chest 56.0 ✓") only the word
  for (const [, s] of readFileSync('src/data/garments.ts', 'utf8').matchAll(/(?:\bt: |\d, )'([A-Z][a-z][^']*)'/g)) need.add(s.replace(/ [\d.]+ ✓$/, ''));
  for (const p of SAMPLE_PIECES) for (const s of [p.n, p.samp, p.product, p.colours.q, ...p.colours.opts, ...questionsOf(p).flatMap((q) => [q.q, ...q.opts])]) need.add(s);
  for (const s of [PACKING.q, ...PACKING.opts, ...SHIP_TO, ...STEPS.map((x) => x.q), DENIM_NOTE]) need.add(s);
  for (const q of [...REQUEST_QUESTIONS, REQUEST_ALSO]) for (const s of [q.label, q.hint, q.summary, ...q.options]) need.add(s);
  for (const q of FOLLOW_UP) for (const s of [q.label, ...q.options]) need.add(s);
  for (const s of [...Object.values(ERRORS), ...Object.values(BOOK_ERRORS), ...Object.values(KIND_TITLES), NOTICE.request, NOTICE.contact, NOTICE.whatsappReply, NOTICE.whatsappUpdates, BOOKING_NOTICE.text]) need.add(s);
  for (const a of ARCS) for (const s of [a.n, a.sub]) need.add(s);
  for (const s of STAGES.flatMap((g) => [g.step, g.ok])) need.add(s);
  for (const s of [...DEMO_STEPS.flatMap((d) => [d.n, d.ok]), ...DEMO_PRODUCTS.map((p) => p.label), ...DEMO_FABRICS.map((f) => f.name), ...DEMO_LAUNCH]) need.add(s);
  expect([...need].filter((s) => !Object.hasOwn(WORDS, s))).toEqual([]);
  // enough was found for the check to mean something
  expect(need.size).toBeGreaterThan(400);
});

test('the server has the Arabic of every word it saves and sends back', () => {
  const need = SAMPLE_PIECES.flatMap((p) => [p.n, p.colours.q, ...p.colours.opts, ...questionsOf(p).flatMap((q) => [q.q, ...q.opts])]);
  expect([...new Set([...need, PACKING.q, ...PACKING.opts, ...SHIP_TO, ...REQUEST_QUESTIONS.flatMap((q) => [q.summary, ...q.options]), REQUEST_ALSO.summary, ...REQUEST_ALSO.options, NOTICE.whatsappUpdates])].filter((s) => !Object.hasOwn(SHARED_AR, s))).toEqual([]);
});

test('what waits for Mazen (About\'s floor, its figures) has its Arabic ready, so adding it never stops the build', () => {
  expect(['The floor', FLOOR_LINE, ...ABOUT_FLOOR.map((f) => f.cap), ...aboutFigureList().map((f) => f.label)].filter((s) => !Object.hasOwn(AR, s))).toEqual([]);
});

test('the Arabic reads as Arabic', () => {
  const blanks = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
  const problems: string[] = [];
  for (const [en, ar] of Object.entries(AR)) {
    const say = (why: string) => problems.push(`${why}: ${ar}`);
    if (!ar.trim()) say(`empty for "${en}"`);
    if (blanks(en) !== blanks(ar)) say(`other blanks than "${en}"`);
    if (/[٠-٩]/.test(ar)) say('Arabic-Indic digits');
    if (/[\u0600-\u06FF]\s*[,;?]/.test(ar)) say('Latin punctuation');
    if (/\s[،؛؟.:]/.test(ar)) say('space before punctuation');
    if (/ـ(?=[\u0600-\u06FF])/.test(ar)) say('a stretched word');
    // what gives a machine's Arabic away: "is being done", "yours truly", journeys, passions and solutions
    if (/(^|\s)(يتم|تم|سيتم|يتمّ)(\s|$)|الخاص(ة)? (بك|بنا|بكم)|(^|\s)[وفبل]?رحلت|شغف|حلول متكاملة|شريك(ك)? الموثوق|ليس فقط|نقد[ّ]?م لك|نفخر|بكل سهولة|لا تتردد|من خلال|عالم من|ارتق/.test(ar)) say('a stock phrase');
  }
  expect(problems).toEqual([]);
});

test('a word with two meanings shows neither its mark nor the other meaning', () => {
  expect(fill('Length##call')).toBe('Length');
  expect(fill('From {n} pcs', { n: 60 })).toBe('From 60 pcs');
  expect(AR['Length##call']).not.toBe(AR.Length);
  expect(Object.values(AR).filter((s) => s.includes('##'))).toEqual([]);
});
