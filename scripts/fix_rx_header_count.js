#!/usr/bin/env node
/* fix_rx_header_count.js <site-root> [--check]
 *
 * The Rx tab's header said "The 200 essential drugs" above a list of 300. Noticed 2026-12-02 on a
 * mock-up of the iOS 1.1 build; it had been on every device since the drug list grew.
 *
 * WHAT WAS WRONG. One line of rxHTML():
 *
 *     The 200 essential drugs -- uses, dosing, half-life, major side effects & interactions.
 *     <b>All 300 essential drugs live.</b>
 *
 * Two numbers for one list, in one sentence pair, and the first is wrong.
 *
 * HOW IT GOT THAT WAY, read from the handoff bundle that is still in the web tree (rx/). The first
 * sentence was the module's TARGET and the bold one was a BUILD-PHASE STATUS: rx/rx-logic.js has
 * the original, "The 200 essential drugs -- ... <b>Phase 1: 50 drugs live.</b>". The Tier 3
 * expansion took the list from 200 to 300 with rx/apply-300.js, whose own header says it "replaces
 * ONLY the embedded RX_DATA array". The status sentence was brought up to "All 300 essential drugs
 * live." by hand; the target beside it was not. A count written down next to the data it counts is
 * correct until the data moves, and then nothing fails.
 *
 * WHAT IT SAYS NOW. One sentence, one number, and the number is not written down:
 *
 *     The <RX_DATA.length> essential drugs -- uses, dosing, half-life, major side effects &
 *     interactions.
 *
 * The status sentence is dropped: "All N drugs live" answered a question from when the list was
 * being filled in batches, and with the count in the first sentence it only repeats it.
 * The wording is the physician's decision, not this script's: asked with a picture of the live
 * header beside three candidates on 2026-12-02, answered 2026-12-05 ("The 300 essential drugs").
 *
 * WHY RX_DATA.length. It is how the app already counts drugs everywhere else it says the number:
 * the About page writes '<b>'+RX_DATA.length+' drugs</b>', and the count under the search box is
 * rows.length out of rxRender(). The About page's own comment gives the reason for a neighbouring
 * count: "every hard-coded copy of it has gone stale in turn". rxHTML() runs at paint time, after
 * the content loader has filled RX_DATA, so the number is the list on screen.
 *
 * THE STATE A DERIVED NUMBER ADDS, AND WHAT IS DONE ABOUT IT. A literal can be wrong; a derived
 * count can be ZERO. The tab bar is static markup and answers a tap before content/drugs.json has
 * arrived, and it still answers after a failed load ("Content didn't load"). Painted then, the
 * naive version reads "The 0 essential drugs". So with nothing loaded the sentence states no
 * number at all -- "Essential drugs -- uses, dosing, ..." -- and the loader's own paint() replaces
 * it the moment the list arrives. scripts/verify_rx_header.js drives both: a drug file that is
 * late, and one that never comes.
 *
 * THE SECOND EDIT, WHICH NOBODY CAN SEE. The count under the search box starts life as a literal
 * too -- '<b id="rxcnt">300</b> drugs' -- and rxInit() -> rxRender() overwrites it synchronously
 * in the same task as the innerHTML write, so the 300 is never painted. It is still a drug count
 * written into the shell, and it is the only other one. It becomes RX_DATA.length for the same
 * reason, which leaves a property that can be checked from the bytes: rxHTML() contains no number
 * beside the word "drugs".
 *
 * WHAT IS NOT TOUCHED. The rx/ folder in the web tree (the July handoff bundle, identical to rx/
 * in this repo) still says 200 in three files. They are records of the 200 -> 300 expansion and
 * nothing loads them; the native payload builder already drops the folder as unreachable.
 *
 * Idempotent. Carries the pure-insertion post-condition: two declared intra-line rewrites, and
 * every other line of index.html must survive whole and in order.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const RC = require('./lib/pure_insertion').tracker(__filename);

const ROOT = process.argv[2];
const CHECK = process.argv.includes('--check');
if (!ROOT) { console.error('usage: fix_rx_header_count.js <site-root> [--check]'); process.exit(2); }

const FILE = path.join(ROOT, 'index.html');
const DRUGS = path.join(ROOT, 'content', 'drugs.json');

/* The em dash is the real character in index.html, not an escape; it is written here as an escape
   so that this file stays ASCII and cannot be re-encoded into something that no longer matches. */
const DASH = '—';
const TAIL = ` ${DASH} uses, dosing, half-life, major side effects &amp; interactions.`;

/* Whole lines, byte for byte, as they stand in the shipped file. */
const OLD_HEAD = ` +'<div class="rxh-s">The 200 essential drugs${TAIL} <b>All 300 essential drugs live.</b></div></div>'`;
const NEW_HEAD = ` +'<div class="rxh-s">'+(RX_DATA.length?'The '+RX_DATA.length+' essential drugs':'Essential drugs')+'${TAIL}</div></div>'`;
const OLD_CNT = ` +'<div class="count"><b id="rxcnt">300</b> drugs</div><div id="rxlist"></div></div>';}`;
const NEW_CNT = ` +'<div class="count"><b id="rxcnt">'+RX_DATA.length+'</b> drugs</div><div id="rxlist"></div></div>';}`;

/* What the reader is meant to see, for each number of drugs loaded. Used to read the patched
   function back below, and printed so the wording is in the log of every run. */
const sentence = n => (n ? `The ${n} essential drugs` : 'Essential drugs') +
  ` ${DASH} uses, dosing, half-life, major side effects & interactions.`;

let s = fs.readFileSync(FILE, 'utf8');
const RC_BEFORE = s;
const count = (hay, needle) => hay.split(needle).length - 1;

/* The number the header is being corrected TO is read from the content, never typed here. It is
   only used to say what the page will read; the page itself counts RX_DATA. */
let shipped;
try { shipped = JSON.parse(fs.readFileSync(DRUGS, 'utf8')).length; } catch (e) {
  console.error(`FAIL: cannot read ${path.relative(process.cwd(), DRUGS)}: ${e.message}`); process.exit(1);
}
if (!Number.isInteger(shipped) || shipped < 1) {
  console.error(`FAIL: content/drugs.json is not a non-empty array (length ${shipped})`); process.exit(1);
}

const done = count(s, NEW_HEAD) === 1 && count(s, NEW_CNT) === 1 &&
             count(s, OLD_HEAD) === 0 && count(s, OLD_CNT) === 0;
if (done) {
  console.log(`  --  ${path.relative(process.cwd(), FILE)}: the Rx header already counts the drug list`);
  console.log(`      reads: ${sentence(shipped)}`);
  process.exit(0);
}
if (count(s, OLD_HEAD) !== 1 || count(s, OLD_CNT) !== 1) {
  console.error(`FAIL: the shipped header line was found ${count(s, OLD_HEAD)} time(s) and the count line ` +
                `${count(s, OLD_CNT)} time(s); expected exactly 1 of each.`);
  console.error('      Both are whole lines of rxHTML() byte for byte. If either moved, or one edit has');
  console.error('      been applied without the other, read the file rather than loosening the match.');
  process.exit(1);
}

const sub = (label, from, to) => {
  RC.step(label, from, to);
  s = s.replace(from, to);
};
sub('rxHTML: "The 200 essential drugs ... All 300 essential drugs live." -> one sentence, counted', OLD_HEAD, NEW_HEAD);
sub('rxHTML: the #rxcnt placeholder 300 -> RX_DATA.length', OLD_CNT, NEW_CNT);

/* ---- read the patched function back -----------------------------------------------------------
   Lift rxHTML() out of the result and run it against lists of several sizes. This is the check a
   declared edit otherwise never gets: the post-condition at the bottom replays these two rewrites
   with the very strings above, so a slip INSIDE one of them is invisible to it. */
const fnAt = s.indexOf('function rxHTML(){');
const fnEnd = s.indexOf('\nfunction rxInit(){', fnAt);
const fnSrc = fnAt >= 0 && fnEnd > fnAt ? s.slice(fnAt, fnEnd) : '';
let render = null;
try { render = new Function('RX_DATA', fnSrc + '\nreturn rxHTML();'); } catch (e) { render = null; }
const head = n => {
  const html = render(new Array(n).fill(0));
  const m = html.match(/<div class="rxh-s">([\s\S]*?)<\/div>/);
  return m ? m[1].replace(/&amp;/g, '&') : null;
};
const cnt = n => (render(new Array(n).fill(0)).match(/<b id="rxcnt">([^<]*)<\/b> drugs/) || [])[1];

const checks = [
  ['rxHTML() was found and still parses',                    !!render],
  ['the stale "200" is gone from the file',                  count(s, '200 essential drugs') === 0],
  ['the status sentence is gone from the file',              count(s, 'drugs live') === 0],
  ['one header and one count line, as before',               count(s, 'class="rxh-s"') === 1 && count(s, 'id="rxcnt"') === 1],
  ['rxHTML() writes no number beside "drugs"',               !!fnSrc && !/\d[\d,]*\s*(?:<\/b>\s*)?(?:essential\s+)?drugs/i.test(fnSrc)],
  [`with ${shipped} drugs loaded it reads as approved`,       !!render && head(shipped) === sentence(shipped)],
  ['with a different list it follows the list (7, 1234)',    !!render && head(7) === sentence(7) && head(1234) === sentence(1234)],
  ['with nothing loaded it states no number',                !!render && head(0) === sentence(0) && !/\d/.test(head(0))],
  ['the count under the search box starts at the same number', !!render && cnt(shipped) === String(shipped) && cnt(0) === '0'],
  ['the About page still counts the same array',             count(s, "'<b>'+RX_DATA.length+' drugs</b>'") === 1],
  ['every inline <script> still parses',                     (() => { try { for (const m of s.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)) { if (/type="application\/(ld\+)?json"/.test(m[0])) continue; new Function(m[1]); } return true; } catch (e) { return false; } })()],
];
let bad = 0;
for (const [what, ok] of checks) { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++; }
if (bad) { console.error(`\n${bad} post-condition(s) failed -- nothing written`); process.exit(1); }

RC.assert(RC_BEFORE, s);

console.log(`\n  reads: ${sentence(shipped)}`);
if (CHECK) { console.log('\n(--check: nothing written)'); process.exit(0); }
fs.writeFileSync(FILE, s);
console.log(`\nwrote ${path.relative(process.cwd(), FILE)}  (${s.length - RC_BEFORE.length >= 0 ? '+' : ''}${s.length - RC_BEFORE.length} bytes)`);
console.log('next: RC_PW=<dir> node scripts/verify_rx_header.js <site-root>');
console.log('index.html is in the service worker\'s CORE: bump CACHE in sw.js before deploying.');
