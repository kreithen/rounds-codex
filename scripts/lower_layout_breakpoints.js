#!/usr/bin/env node
/* lower_layout_breakpoints.js <site-root> [--check]
 *
 * The large-screen layout starts at 600px instead of 720, and its wide tier at 900 instead of 1024.
 *
 * WHY, IN ONE SENTENCE. iPhone Duo's inner display is about 669 points wide in portrait and 951 in
 * landscape, and both numbers fall just short of a breakpoint: 669 landed in the band where the app
 * is still a 468px phone column with a hundred pixels of nothing on each side, and 951 got the
 * 680px container with 135px a side.
 *
 * THIS WAS PREDICTED, AND THE PLAN SAID WHAT TO DO. large-screen-plan.md, written before the
 * device existed: "When the hardware is real: Level 2 will already have done most of the work.
 * Re-measure then." The hardware is real. This is the re-measure.
 *
 * WHERE THE NUMBERS COME FROM -- and which of them are Apple's:
 *
 *   669 x 951 and 466 x 678   Apple's own screenshot specification for iPhone Duo lists
 *                             2007 x 2853 for the inner display and 1398 x 2034 for the outer
 *                             (App Store Connect, "Screenshot specifications", read 2026-12-01).
 *                             Those are 3x, so the displays are 669 x 951 and 466 x 678 points.
 *                             A DIVISION, not a quotation: Apple publishes no point sizes.
 *   the gap itself            measured, in the table below. NOT what the photographs of a
 *                             friend's Duo showed in November, and the difference matters: that
 *                             was Apple's COMPATIBILITY MODE, in which an app built with an SDK
 *                             older than the device is shown at a familiar phone size on purpose
 *                             (window <= 468px, so the app was behaving correctly). The gap is
 *                             what the app would do once it IS built with the iOS 27.1 SDK and is
 *                             handed the whole inner display -- a problem the rebuild creates.
 *
 * WHY 600. Not because 669 has to be above it -- anything up to 669 would do that. Because 600 is
 * where the Level 1 rules START TO BE TRUE. Below it they are worse than the phone layout:
 *
 *     .app{max-width:680px}  +  reading views capped at 520px
 *
 * at 520px wide the "wider" container is 520 and the reading cap is the whole screen, so the only
 * thing the tier does is turn a two-column card grid into a two-column card grid with fatter
 * cards. At 600 the reading column gets real margins (40px a side), and the tab bar reaches its
 * 560px cap with room around it.
 *
 * MEASURED, both trees, headless Chromium, 2026-12-01 (cards = columns x card width; "read" is the
 * condition page's column and its margin each side; 62 and 71 are characters per line):
 *
 *     width    before                              after
 *     599      468px column, 66px dead a side      unchanged -- still the phone
 *     600      468px column, 66px dead a side      600px, cards 2 x 278, read 520 / 40, 71 cpl
 *     640      468px column, 86px dead a side      640px, cards 2 x 298, galleries 3 x 195
 *     669      468px column, 101px dead a side     669px, cards 3 x 204, read 520 / 75    <- Duo, open
 *     719      468px column, 126px dead a side     680px, cards 3 x 207
 *     720-899  680px, cards 3 x 207                unchanged
 *     900      680px, cards 3 x 207                880px, cards 4 x 202
 *     951      680px, 135px dead a side            880px, cards 4 x 202, read 520         <- Duo, landscape
 *              (true of a TALL 951px window. The Duo itself is 951 x 669, and since v152 that shape
 *              has a tier of its own -- add_short_wide_rail.js -- with a side rail and 3 cards.)
 *     1024     880px, cards 4 x 202, rail          unchanged
 *
 * The reading column is 520px and 71 characters a line in every "after" row, which is what Level 1
 * already measured as the largest cap that keeps prose under ~84. The width goes to the grids.
 * It is also the number the rest of the industry draws this line at -- Android's compact/medium
 * window class boundary is 600dp -- so a layout that changes there changes where a reader's other
 * apps do.
 *
 * WHY 900. An 880px container needs 880px. At 900 it has ten pixels a side; below that it would
 * be clipped by the viewport and is simply the 680 tier wearing a bigger number. So 900 is the
 * first width at which the rule can be honoured, which is the same reasoning 1180 was chosen by.
 * 1024 was "iPad 13-inch portrait"; nothing between 900 and 1023 was a real full-screen iPad
 * width, so nothing that shipped moves -- and 951 gets four columns of cards instead of three.
 *
 * WHAT DOES NOT CHANGE, and scripts/verify_layout_tiers.js --before proves each line:
 *
 *   320 - 599    the phone layout, including every iPhone in portrait and the Duo's outer display
 *   720 - 899    already the 680 tier; iPad mini and 11-inch portrait
 *   1024 up      already the 880 tier; the condition-page rail (still 1024) and the sidebar and
 *                two panes (still 1180) are untouched, because neither fits in 951
 *
 * THE CONDITION PAGE'S RAIL STAYS AT 1024 ON PURPOSE. It needs 520 + 360 = 880 for one page, and
 * add_detail_rail.js keys it to its own media query. Lowering the CONTAINER tier to 900 does not
 * drag the rail with it: between 900 and 1023 a condition is still the 520px reading column.
 * verify_layout_tiers.js asserts that directly, because it is the kind of coupling that is
 * invisible in a diff.
 *
 * WHAT WAS DELIBERATELY NOT DONE: two panes on the unfolded display in landscape. They need
 * 340 + 20 + 520 = 880 plus the sidebar's 200, which is 1080 before margins, and the display is
 * 951. A narrower two-pane with the tab bar kept at the bottom would fit, and it would also change
 * how the app is navigated on a 13-inch iPad in portrait, which the physician decided on
 * 2026-09-16 should stay single-pane. That is a product decision, so it is raised rather than made.
 *
 * AN UPGRADER, NOT AN INSTALLER. scripts/add_large_screen.js installed the block at 720 / 1024 and
 * refuses to run twice. This rewrites the block that script wrote, in place, and anchors on its
 * text byte for byte -- so a rebuild from scratch is add_large_screen.js and then this.
 * The comments inside the shipped stylesheet are rewritten too. They state the breakpoints and
 * the reason for them, and a comment that says 720 above a rule that says 600 is how the next
 * person gets it wrong.
 *
 * Idempotent. Every edit is declared, and the pure-insertion post-condition proves nothing else in
 * index.html moved.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const RC = require('./lib/pure_insertion').tracker(__filename);

const ROOT = process.argv[2];
const CHECK = process.argv.includes('--check');
if (!ROOT) { console.error('usage: lower_layout_breakpoints.js <site-root> [--check]'); process.exit(2); }

const FILE = path.join(ROOT, 'index.html');
let s = fs.readFileSync(FILE, 'utf8');
const RC_BEFORE = s;
const count = (hay, needle) => hay.split(needle).length - 1;

/* Everything below is scoped to the Level 1 block. The same media queries exist elsewhere --
   the rail is at 1024 too -- and those must not move. */
const OPEN = '<style id="rc-large-screen">';
if (count(s, OPEN) !== 1) { console.error(`FAIL: expected exactly one ${OPEN}, found ${count(s, OPEN)}`); process.exit(1); }
const b0 = s.indexOf(OPEN);
const b1 = s.indexOf('</style>', b0);
const block = () => s.slice(s.indexOf(OPEN), s.indexOf('</style>', s.indexOf(OPEN)));

const MARK = 'Lowered 2026-12-01 by scripts/lower_layout_breakpoints.js';
if (block().includes(MARK)) {
  const ok = count(block(), '@media (min-width:600px){') === 5 && count(block(), '@media (min-width:900px){') === 1
          && count(block(), '@media (min-width:720px){') === 0 && count(block(), '@media (min-width:1024px){') === 0;
  console.log(ok ? '  --  breakpoints already at 600 / 900' : 'FAIL: the block is marked as lowered but its media queries are not 600 x5 and 900 x1');
  process.exit(ok ? 0 : 1);
}

/* The shipped state this upgrades FROM, asserted before anything is touched. */
const pre = [
  ['five 720px queries in the Level 1 block', count(block(), '@media (min-width:720px){') === 5],
  ['one 1024px query in the Level 1 block',   count(block(), '@media (min-width:1024px){') === 1],
  ['720px appears nowhere else in the file',  count(s, '@media (min-width:720px){') === 5],
  /* the rail's own 1024 is the second one in the file and must still be there afterwards */
  ['1024px appears exactly twice in the file (this block and the rail)', count(s, '@media (min-width:1024px)') === 2],
];
let bad = 0;
for (const [what, ok] of pre) if (!ok) { console.error(`FAIL: expected ${what} -- the stylesheet moved under this script`); bad++; }
if (bad) process.exit(1);

function sub(what, from, to, mode) {
  const n = count(s, from);
  const want = mode === 'all' ? 5 : 1;
  if (n !== want) { console.error(`FAIL: ${what}\n      anchor found ${n} time(s), expected ${want}:\n      ${from.split('\n')[0]}`); process.exit(1); }
  RC.step(what, from, to, mode === 'all' ? 'all' : undefined);
  s = mode === 'all' ? s.split(from).join(to) : s.replace(from, to);
  console.log(`  ok  ${what}`);
}

/* 1. the two comments that state the breakpoints */
sub('header comment: "Below 720px" -> 600',
`   Everything is min-width. Below 720px nothing here matches and the phone layout is untouched. */`,
`   Everything is min-width. Below 600px nothing here matches and the phone layout is untouched.

   ${MARK}: 720 -> 600 and 1024 -> 900.
   The unfolded iPhone Duo is about 669pt wide in portrait and 951 in landscape, and both fell just
   short of a tier -- 669 was still a phone column with dead space either side. See that script. */`);

sub('container comment: why 600 and 900',
`/* 1. The container. 720 catches every iPad in portrait (mini 744, 11" 820, 13" 1024); 1024 catches
      the 11" and 13" in landscape. Not device widths -- breakpoints, which is what actually
      decides the layout, and which pays off on a screen nobody has announced yet. */`,
`/* 1. The container. 600 is where these rules start to be true: below it the 520px reading cap is
      the whole screen and the wider container buys nothing. It catches an unfolded phone (669),
      every iPad in portrait (mini 744, 11" 820) and half an iPad in Split View. 900 is the first
      width an 880px container fits in; it catches an unfolded phone in landscape (951) and every
      iPad from 13" portrait up. Not device widths -- breakpoints, which is what actually decides
      the layout. The condition page's rail keeps its own query at 1024 and the two panes theirs at
      1180: neither fits in 951. */`);

sub('reading-column comment: "holds at 1024" -> the 880 tier',
`      rules above, so this cap holds at 1024 as well without being repeated.`,
`      rules above, so this cap holds in the 880 tier as well without being repeated.`);

/* 2. the queries themselves */
sub('the wide tier: 1024px -> 900px (this block only; the rail keeps 1024)',
`@media (min-width:1024px){
  .app{max-width:880px;}
}`,
`@media (min-width:900px){
  .app{max-width:880px;}
}`);

sub('Level 1 starts at 600px: five queries', '@media (min-width:720px){', '@media (min-width:600px){', 'all');

/* Post-conditions on the result. */
const post = [
  ['five 600px queries in the block',            count(block(), '@media (min-width:600px){') === 5],
  ['one 900px query in the block',               count(block(), '@media (min-width:900px){') === 1],
  ['no 720px query left anywhere',               count(s, '@media (min-width:720px)') === 0],
  ['the rail still has its 1024px query',        count(s, '@media (min-width:1024px)') === 1 && !block().includes('@media (min-width:1024px)')],
  ['the two-pane queries are untouched',         count(s, '@media (min-width:1180px){') === count(RC_BEFORE, '@media (min-width:1180px){')],
  ['every rule the block had is still in it',    ['.app{max-width:680px;}', '.nav{max-width:560px;}', '.app{max-width:880px;}', '{max-width:520px;}',
                                                  'minmax(196px,1fr)', 'minmax(190px,1fr)', 'minmax(200px,1fr)', 'minmax(250px,1fr)', 'max-width:64ch', '.pdfbtn{max-width:420px']
                                                   .every(r => count(block(), r) === 1)],
  ['the block is ASCII',                         !/[^\x00-\x7f]/.test(block())],
];
for (const [what, ok] of post) { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++; }
if (bad) { console.error(`\n${bad} post-condition(s) failed -- nothing written`); process.exit(1); }

RC.assert(RC_BEFORE, s);
if (CHECK) { console.log('\n(--check: nothing written)'); process.exit(0); }
fs.writeFileSync(FILE, s);
console.log(`\nwrote ${path.relative(process.cwd(), FILE)}  (+${s.length - RC_BEFORE.length} bytes)`);
console.log('index.html is in the service worker\'s CORE: bump CACHE in sw.js before deploying.');
