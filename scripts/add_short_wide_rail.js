#!/usr/bin/env node
/* add_short_wide_rail.js <site-root> [--check]
 *
 * In a window that is WIDE AND SHORT, the tab bar becomes the side rail and the library drops its
 * logo block. One window is that shape on purpose: an iPhone Duo, opened.
 *
 * WHY. Opened like a book, the Duo's inner display is about 951 points wide and only 669 tall.
 * v151 gave that width a layout -- an 880px container, four cards across -- and the result was
 * measured the same day: the library's logo block, search field, two buttons, the category chips
 * and the count row take 610px, the tab bar sits over the last 90, and NOT ONE CONDITION CARD is
 * completely visible until the reader scrolls. On the posture the device exists for.
 *
 * Apple's answer for its own apps on this device is to move the bars to the side: "toolbars, tab
 * bars, and navigation controls that are typically at the top and bottom of the display move to
 * the side, preserving vertical space for content" (HIG, "Designing for iPhone Duo", read
 * 2026-12-01). This app already has that bar. Level 2 (v146) builds it at 1180px: a 168px rail in a
 * 16px gutter, the icon beside the label. This tier turns the same rail on earlier, when the window
 * is short enough that a bottom bar costs more than it is worth.
 *
 * MEASURED, 951 x 669 with an 84px strip down the right, headless Chromium:
 *
 *                             first card starts at    cards completely in view
 *     v151, as shipped                 610px                     0
 *     this tier                        464px                     3
 *
 * THE PHYSICIAN CHOSE THIS, AND CHOSE ITS SCOPE (2026-12-01, from a mock-up): "Duo-shaped windows
 * only". It changes how the app is navigated, which is why it was a question and not a polish
 * item, and the alternative on offer -- every wide, short window, which includes an iPhone held
 * sideways -- was declined. So the tier is a box, not a threshold:
 *
 *     width   900 - 1023     the 880 container tier, below the condition page's own rail
 *     height  500 - 720      taller than any iPhone on its side, shorter than any iPad
 *
 *   iPhone 17 Pro Max, landscape   956 x 440    OUT  (too short)       unchanged
 *   iPhone Duo, open               951 x 669    IN
 *   iPad mini, landscape          1133 x 744    OUT  (too wide, too tall)
 *   iPad 11-inch, portrait         834 x 1210   OUT
 *   a 951px window that is tall    951 x 951    OUT  (v151's four cards across)
 *
 * WHY IT STOPS AT 1023 AND NOT 1179. From 1024 the condition page has a side rail of its own
 * (add_detail_rail.js): 520 + 360 = 880px of content. Take 200 off a 1024px window for a nav rail
 * and 824 is left. The two rails cannot both fit, Level 2 solves that at 1180 by switching the
 * condition rail off inside its two panes, and repeating that machinery here would be new layout
 * for a window shape no device has. The Duo is 951.
 *
 * THE RAIL'S RULES ARE COPIED FROM LEVEL 2 BY THIS SCRIPT, NOT RETYPED. It reads the first
 * `@media (min-width:1180px)` block of the shipped rc-large-screen-l2 stylesheet -- the body
 * padding, the rail, its buttons, the two bottom paddings -- and re-emits those rules under this
 * tier's query. So the rail in a short window is the rail on an iPad by construction, including
 * the 14px button padding fix_large_screen_taps.js gave it afterwards. verify_layout_tiers.js then
 * compares the two rails' computed styles, because a copy is only the same until one side changes.
 *
 * THE SCREENS WITH NO TAB BAR GIVE THE RAIL'S 200px BACK. The quiz, a gallery and the review
 * session hide the bar altogether -- paint() sets it to display:none for the views in IMMERSIVE.
 * The gutter is reserved on <body>, which cannot see which view is showing, so the first build of
 * this tier left those three screens with 200px of nothing down the left and their content 100px
 * off-centre. NOT VISIBLE IN THE MOCK-UP THE PHYSICIAN APPROVED, which showed the library and a
 * condition; it showed up in the first real screenshots, which is what they are for.
 * Those views now take a -200px margin and 200px of extra width, so a full-width one (a gallery)
 * reaches the left edge of the usable area and a capped one (the quiz, 520px) centres in it.
 * Measured at 951 x 669 with an 84px strip: a gallery goes from 667px and three pages across to
 * 867px and four; the quiz from 274px of margin on the left and 73 on the right to 174 and 173.
 * The three view names are READ FROM THE APP'S OWN IMMERSIVE ARRAY, not listed here, and the guard
 * checks the outcome at run time for every screen where the bar is hidden -- so a fourth
 * immersive view added later fails a test instead of quietly getting the gutter.
 * Level 2 has the same reserved gutter on those screens above 1180px. It is left alone: it has
 * shipped since September on displays wide enough that 200px is not the difference between three
 * columns and four, and changing it is outside what was asked.
 *
 * NO JAVASCRIPT CHANGES. Level 2's script decides when there are two panes; this tier has one.
 * The router, the back stack and the URL are untouched, and paint() already highlights the right
 * tab whatever shape the bar is.
 *
 * THE PAYLOAD NEEDS ITS OTHER HALF. add_safe_area.js appends a stylesheet later in the native
 * chain, and three of its unscoped rules would out-rank this tier's -- the same collision that
 * stretched the iPad sidebar. It reads this tier's media query out of the tree and restates the
 * rail there with the insets added. So the query lives in ONE place: here.
 *
 * WHAT A SESSION CANNOT SHOW: that 951 x 669 is what the device really reports. They are Apple's
 * screenshot sizes divided by three. The box is deliberately generous for that reason, and if the
 * real window falls outside it nothing breaks -- the app shows v151's layout, which works.
 *
 * Idempotent. One declared edit (the head-close line), pure insertion otherwise.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const RC = require('./lib/pure_insertion').tracker(__filename);

const ROOT = process.argv[2];
const CHECK = process.argv.includes('--check');
if (!ROOT) { console.error('usage: add_short_wide_rail.js <site-root> [--check]'); process.exit(2); }

const FILE = path.join(ROOT, 'index.html');
let s = fs.readFileSync(FILE, 'utf8');
const RC_BEFORE = s;
const count = (hay, needle) => hay.split(needle).length - 1;

const MARK = 'rc-short-wide';
/* THE ONE PLACE THIS QUERY IS WRITTEN. add_safe_area.js and verify_layout_tiers.js read it back
   out of the shipped stylesheet rather than keeping a copy. */
const QUERY = '@media (min-width:900px) and (max-width:1023.98px) and (min-height:500px) and (max-height:720px)';

if (s.includes(`<style id="${MARK}">`)) {
  const ok = count(s, `<style id="${MARK}">`) === 1 && s.includes(QUERY + '{');
  console.log(ok ? '  --  the wide-and-short tier is already installed' : `FAIL: a ${MARK} block exists but does not carry this script's media query`);
  process.exit(ok ? 0 : 1);
}

/* ---- the rail, read out of Level 2 ------------------------------------------------------------ */
const L2_OPEN = '<style id="rc-large-screen-l2">';
if (count(s, L2_OPEN) !== 1) { console.error(`FAIL: expected exactly one ${L2_OPEN} -- this tier reuses Level 2's rail`); process.exit(1); }
const l2 = s.slice(s.indexOf(L2_OPEN), s.indexOf('</style>', s.indexOf(L2_OPEN)));
const A_OPEN = '@media (min-width:1180px){';
const a0 = l2.indexOf(A_OPEN);
if (a0 < 0) { console.error('FAIL: Level 2 has no @media (min-width:1180px) block'); process.exit(1); }
let depth = 1, i = a0 + A_OPEN.length;
/* Comment-aware: a brace inside a comment is prose, and there is prose in this block. */
while (i < l2.length && depth > 0) {
  if (l2.startsWith('/*', i)) { i = l2.indexOf('*/', i) + 2; continue; }
  if (l2[i] === '{') depth++; else if (l2[i] === '}') depth--;
  i++;
}
if (depth !== 0) { console.error('FAIL: could not find the end of Level 2\'s sidebar block'); process.exit(1); }
const railRules = l2.slice(a0 + A_OPEN.length, i - 1)
  .replace(/\/\*[\s\S]*?\*\//g, '')                 // their reasoning stays in Level 2
  .split('\n').map(l => l.replace(/\s+$/, '')).filter(l => l.trim()).join('\n');

/* What must have come out, or this is not the block it was written against. */
const want = [
  ['body reserves 200px for the rail',   /(^|\n)\s*body\{padding-left:200px;\}/],
  ['the rail is 168px, in a column',     /\.nav\{[^}]*left:16px;[^}]*bottom:auto;[^}]*width:168px;max-width:168px;[^}]*flex-direction:column;/],
  ['its buttons lay out in a row',       /\.nav button\{[^}]*flex-direction:row;/],
  ['the bottom-bar clearance is released', /body \.pad\{padding-bottom:40px;\}/],
  ['...for resident pages too',          /body \.res-wrap\{padding-bottom:40px;\}/],
];
let bad = 0;
for (const [what, re] of want) if (!re.test(railRules)) { console.error(`FAIL: Level 2's sidebar block no longer has: ${what}`); bad++; }
if (/data-pane|#screen2|grid-template-columns/.test(railRules)) { console.error('FAIL: the extracted block contains two-pane rules -- it took more than the sidebar'); bad++; }
if (bad) process.exit(1);

/* The views on which the app hides its tab bar, from the app itself. */
const im = s.match(/IMMERSIVE=\[([^\]]*)\]/);
if (!im || count(s, 'IMMERSIVE=[') !== 1) { console.error('FAIL: expected exactly one IMMERSIVE=[...] array in the app'); process.exit(1); }
const IMMERSIVE = im[1].split(',').map(x => x.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean);
if (IMMERSIVE.length < 1 || !IMMERSIVE.every(v => /^[a-z]+$/.test(v))) { console.error('FAIL: could not read the IMMERSIVE view names: ' + im[1]); process.exit(1); }
if (!s.includes("nav.style.display=IMMERSIVE.includes(r.v)?'none':'flex'")) {
  console.error('FAIL: paint() no longer hides the tab bar by IMMERSIVE -- the rule below would be releasing the gutter for the wrong screens'); process.exit(1);
}
const IMMERSIVE_SEL = IMMERSIVE.map(v => `.app[data-view="${v}"]`).join(',\n  ');

const BLOCK = `<style id="${MARK}">
/* A window that is WIDE AND SHORT: the tab bar becomes the side rail and the library drops its
   logo block. Added by scripts/add_short_wide_rail.js -- see that file for the measurements and
   for why the tier is a box rather than a threshold.

   The shape is an iPhone Duo, opened: about 951 x 669. With the bar along the bottom the library
   showed no complete condition card there until it was scrolled. Apple moves its own bars to the
   side on this device for the same reason.

   Width 900-1023: the 880 container tier, and below 1024 because from there the condition page has
   a rail of its own and the two cannot share the width. Height 500-720: taller than any iPhone on
   its side (440 at most), shorter than any iPad (744 at least). So neither changes.

   The rules below are Level 2's sidebar, copied out of rc-large-screen-l2 by the script rather
   than retyped, so this rail is that rail. */
${QUERY}{
${railRules}
  /* The library's logo block is 146px of a 669px window, above the search field. Level 2 hides it
     in its list pane for the same reason: when height is scarce it goes to the conditions. */
  #screen .hero{display:none;}
  /* These views hide the tab bar altogether (the app's IMMERSIVE list), so the 200px reserved
     for the rail is given back to them: the margin moves the box into the gutter and the extra
     width fills it. A full-width view reaches the left edge; a capped one centres. */
  ${IMMERSIVE_SEL}{margin-left:-200px;width:calc(100% + 200px);}
}
</style>`;
if (/[^\x00-\x7f]/.test(BLOCK)) { console.error('FAIL: the block contains a non-ASCII character'); process.exit(1); }
if (BLOCK.includes('`')) { console.error('FAIL: a backtick in the block'); process.exit(1); }

/* The head closes on one line, `</style></head>`, and add_safe_area.js anchors on exactly that
   string followed by a newline and <body>. So the block goes BEFORE it and ends with its own
   </style>, which leaves the anchor intact and unique. There are two `</head>` in the file -- the
   other is inside a JavaScript string that builds the printable report. */
const ANCHOR = '</style></head>\n<body>';
if (count(s, ANCHOR) !== 1) { console.error(`FAIL: expected exactly 1 head-close anchor, found ${count(s, ANCHOR)}`); process.exit(1); }
const TO = '</style>\n' + BLOCK + '</head>\n<body>';
RC.step('the wide-and-short stylesheet before </head>', ANCHOR, TO);
s = s.replace(ANCHOR, TO);

const post = [
  ['one rc-short-wide block',                         count(s, `<style id="${MARK}">`) === 1],
  ['it is in the head',                               s.indexOf(`<style id="${MARK}">`) < s.indexOf('</head>\n<body>')],
  ['it comes after Level 2, so it wins at equal specificity', s.indexOf(`<style id="${MARK}">`) > s.indexOf(L2_OPEN)],
  ['the head-close anchor add_safe_area.js needs is still there, once', count(s, ANCHOR) === 1],
  ['Level 2 itself is untouched',                     s.slice(s.indexOf(L2_OPEN), s.indexOf('</style>', s.indexOf(L2_OPEN))) === l2],
  ['every inline <script> still parses',              (() => { try { for (const m of s.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)) { if (/type="application\/(ld\+)?json"/.test(m[0])) continue; new Function(m[1]); } return true; } catch (e) { return false; } })()],
];
for (const [what, ok] of post) { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++; }
if (bad) { console.error(`\n${bad} post-condition(s) failed -- nothing written`); process.exit(1); }

RC.assert(RC_BEFORE, s);
if (CHECK) { console.log('\n(--check: nothing written)'); process.exit(0); }
fs.writeFileSync(FILE, s);
console.log(`\nwrote ${path.relative(process.cwd(), FILE)}  (+${s.length - RC_BEFORE.length} bytes)`);
console.log(`  ${QUERY}`);
console.log('index.html is in the service worker\'s CORE: bump CACHE in sw.js before deploying.');
