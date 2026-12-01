#!/usr/bin/env node
/**
 * fix_l2_immersive_gutter.js -- on a large screen, the screens with no tab bar sit in the middle.
 *
 *   node scripts/fix_l2_immersive_gutter.js <site-root> [--check]
 *
 * WHAT WAS WRONG. From 1180px Level 2 (add_large_screen_l2.js, v146) turns the tab bar into a
 * sidebar and reserves 200px for it with `body{padding-left:200px}`. Three views hide the bar
 * altogether -- the quiz, a gallery and the review session; paint() sets it to display:none for
 * the views in IMMERSIVE -- but the gutter is on <body>, which cannot tell which view is showing.
 * So on those three the 200px stood empty and the content sat 100px right of centre.
 * Measured 2026-12-01 on the v152 payload at 1366 x 1024 (iPad 13-inch, landscape):
 *
 *   quiz     520px column     523px on its left, 323 on its right
 *   gallery  880px container  343px                143
 *   review   880px container  343px                143
 *
 * It shipped that way in v146 and was on the web, and in the Android build, from September. It
 * was found on 2026-12-01 only because the same defect turned up in the first build of the
 * wide-and-short tier (add_short_wide_rail.js), where it cost a column and so could not be missed.
 * That tier was fixed the same day and Level 2 deliberately left alone, because the physician had
 * chosen "Duo-shaped windows only". THEY THEN CHOSE THIS FIX TOO, BEFORE THE 1.1 ARCHIVE: 1.1 is
 * the first App Store build with the iPad layout, and this is what an iPad shows when a student
 * opens a quiz.
 *
 * THE FIX is the rule the wide-and-short tier already carries, under Level 2's own query:
 *
 *   .app[data-view="quiz"], ...{margin-left:-200px;width:calc(100% + 200px);}
 *
 * <body> is a flex container that centres .app. A negative left margin takes 200px out of the
 * box's margin width, so body centres what is left and the border box lands 100px further left --
 * the middle of the window. In the app builds the same arithmetic holds with a safe-area inset
 * down either side, because add_safe_area.js adds the inset to body's padding and the 200 is still
 * the only part that belongs to the rail: the box ends up centred in the SAFE width.
 * `width:calc(100% + 200px)` does nothing here that max-width does not already cap (every window
 * this wide has room for the 880 container); it is kept so the two tiers carry ONE declaration.
 *
 * NOTHING IS RETYPED. The query and the 200 are read out of the shipped Level 2 stylesheet, and
 * the view names out of the app's own IMMERSIVE array -- with the same assertion the tier's
 * patcher makes, that paint() still hides the bar by that array. A fourth such view added later
 * is covered by re-running nothing: verify_layout_tiers.js checks the OUTCOME on every screen
 * where the bar is hidden, so it fails there instead of shipping off-centre.
 *
 * WHERE IT GOES. Its own <style id="rc-l2-immersive">, on the lines after Level 2's closing
 * </style>. Not inside Level 2's element: add_short_wide_rail.js reads that element and asserts
 * it is untouched, and the installer is still the one description of what Level 2 installs.
 * fix_large_screen_taps.js set the precedent for upgrading Level 2 from outside it.
 * The two media queries cannot both match (the tier stops at 1023.98px), so the order of the two
 * stylesheets decides nothing.
 *
 * NO JAVASCRIPT CHANGES, and nothing here applies below 1180px.
 *
 * Idempotent. Whole lines only, so it is a pure insertion with no declared edit.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const RC = require('./lib/pure_insertion').tracker(__filename);

const ROOT = process.argv[2];
const CHECK = process.argv.includes('--check');
if (!ROOT) { console.error('usage: fix_l2_immersive_gutter.js <site-root> [--check]'); process.exit(2); }

const FILE = path.join(ROOT, 'index.html');
let s = fs.readFileSync(FILE, 'utf8');
const RC_BEFORE = s;
const count = (hay, needle) => hay.split(needle).length - 1;

const MARK = 'rc-l2-immersive';
const OPEN = `<style id="${MARK}">`;

/* ---- what Level 2 reserves, read out of Level 2 ----------------------------------------------- */
const L2_OPEN = '<style id="rc-large-screen-l2">';
if (count(s, L2_OPEN) !== 1) { console.error(`FAIL: expected exactly one ${L2_OPEN}`); process.exit(1); }
const l2Start = s.indexOf(L2_OPEN);
const l2Close = s.indexOf('</style>', l2Start);
const l2 = s.slice(l2Start, l2Close);
const q = l2.match(/\n(@media \(min-width:(\d+)px\))\{\n\s*body\{padding-left:(\d+)px;\}/);
if (!q) { console.error('FAIL: Level 2 no longer opens with `@media (min-width:Npx){ body{padding-left:Npx;}` -- the gutter this script gives back'); process.exit(1); }
const QUERY = q[1], MIN = Number(q[2]), GUTTER = Number(q[3]);
if (!(MIN >= 1024 && GUTTER >= 100 && GUTTER <= 400)) { console.error(`FAIL: implausible values read from Level 2: min-width ${MIN}, gutter ${GUTTER}`); process.exit(1); }
if (!/display:flex;justify-content:center;/.test((s.match(/\nbody\{[^}]*\}/) || [''])[0])) {
  console.error('FAIL: <body> no longer centres .app with display:flex;justify-content:center -- the negative margin relies on it'); process.exit(1);
}

/* ---- the views on which the app hides its tab bar, from the app itself ------------------------ */
const im = s.match(/IMMERSIVE=\[([^\]]*)\]/);
if (!im || count(s, 'IMMERSIVE=[') !== 1) { console.error('FAIL: expected exactly one IMMERSIVE=[...] array in the app'); process.exit(1); }
const IMMERSIVE = im[1].split(',').map(x => x.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean);
if (IMMERSIVE.length < 1 || !IMMERSIVE.every(v => /^[a-z]+$/.test(v))) { console.error('FAIL: could not read the IMMERSIVE view names: ' + im[1]); process.exit(1); }
if (!s.includes("nav.style.display=IMMERSIVE.includes(r.v)?'none':'flex'")) {
  console.error('FAIL: paint() no longer hides the tab bar by IMMERSIVE -- this rule would be releasing the gutter for the wrong screens'); process.exit(1);
}
const RULE = IMMERSIVE.map(v => `.app[data-view="${v}"]`).join(',\n  ') + `{margin-left:-${GUTTER}px;width:calc(100% + ${GUTTER}px);}`;

if (s.includes(OPEN)) {
  const ok = count(s, OPEN) === 1 && s.includes(`${QUERY}{\n  ${RULE}\n}\n</style>`);
  console.log(ok ? '  --  the screens with no tab bar are already centred on a large screen'
                 : `FAIL: a ${MARK} block exists but is not the one this script writes for this tree (the IMMERSIVE list or Level 2's gutter changed)`);
  process.exit(ok ? 0 : 1);
}

const BLOCK = `${OPEN}
/* Level 2, continued: the screens with no tab bar give the sidebar's ${GUTTER}px back.
   Added by scripts/fix_l2_immersive_gutter.js -- see that file for the measurements.

   The quiz, a gallery and the review session hide the bar altogether (the app's IMMERSIVE list),
   but Level 2 reserves the sidebar's gutter on body, which cannot tell which view is showing. So
   from v146 until this those screens sat ${GUTTER / 2}px right of centre beside an empty band. The negative
   margin takes the gutter out of the box's margin width; body centres .app, so it centres what
   is left, and the box lands in the middle of the window. rc-short-wide carries the same rule for
   the same reason.

   The query and the ${GUTTER} are read out of rc-large-screen-l2 by the script, and the view names
   out of the app's own IMMERSIVE array. */
${QUERY}{
  ${RULE}
}
</style>
`;
if (/[^\x00-\x7f]/.test(BLOCK)) { console.error('FAIL: the block contains a non-ASCII character'); process.exit(1); }
if (BLOCK.includes('`')) { console.error('FAIL: a backtick in the block'); process.exit(1); }

/* Whole lines, after the line that closes Level 2. If that </style> shared its line with anything
   this would be an intra-line edit, which the post-condition below would rightly reject. */
const after = l2Close + '</style>'.length;
if (s[after] !== '\n') { console.error('FAIL: Level 2\'s closing </style> is not at the end of its line -- insert point is not a line boundary'); process.exit(1); }
s = s.slice(0, after + 1) + BLOCK + s.slice(after + 1);

let bad = 0;
const HEAD_CLOSE = '</style></head>\n<body>';
const sw = h => { const i = h.indexOf('<style id="rc-short-wide">'); return i < 0 ? null : h.slice(i, h.indexOf('</style>', i)); };
const post = [
  ['one rc-l2-immersive block',                              count(s, OPEN) === 1],
  ['it is in the head, straight after Level 2',              s.indexOf(OPEN) === after + 1 && s.indexOf(OPEN) < s.indexOf('</head>\n<body>')],
  ['Level 2 itself is untouched',                            s.slice(s.indexOf(L2_OPEN), s.indexOf('</style>', s.indexOf(L2_OPEN))) === l2],
  ['the wide-and-short tier is untouched',                   sw(s) === sw(RC_BEFORE)],
  ['the head-close anchor add_safe_area.js needs is still there, once', count(s, HEAD_CLOSE) === count(RC_BEFORE, HEAD_CLOSE) && count(s, HEAD_CLOSE) === 1],
  ['it uses Level 2\'s own query and gutter',                s.includes(`${QUERY}{\n  .app[data-view="${IMMERSIVE[0]}"]`) && BLOCK.includes(`margin-left:-${GUTTER}px;width:calc(100% + ${GUTTER}px);`)],
  ['one selector per immersive view',                        IMMERSIVE.every(v => count(BLOCK, `.app[data-view="${v}"]`) === 1)],
  ['every inline <script> still parses',                     (() => { try { for (const m of s.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)) { if (/type="application\/(ld\+)?json"/.test(m[0])) continue; new Function(m[1]); } return true; } catch (e) { return false; } })()],
];
for (const [what, ok] of post) { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++; }
if (bad) { console.error(`\n${bad} post-condition(s) failed -- nothing written`); process.exit(1); }

RC.assert(RC_BEFORE, s);
if (CHECK) { console.log('\n(--check: nothing written)'); process.exit(0); }
fs.writeFileSync(FILE, s);
console.log(`\nwrote ${path.relative(process.cwd(), FILE)}  (+${s.length - RC_BEFORE.length} bytes)`);
console.log(`  ${QUERY}: ${IMMERSIVE.join(', ')} give back ${GUTTER}px`);
console.log('index.html is in the service worker\'s CORE: bump CACHE in sw.js before deploying.');
