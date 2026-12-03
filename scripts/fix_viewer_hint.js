#!/usr/bin/env node
/**
 * fix_viewer_hint.js -- in the gallery viewer, the hint no longer sits on the row of dots.
 *
 *   node scripts/fix_viewer_hint.js <site-root> [--check]
 *
 * WHAT WAS WRONG. In the full-screen viewer three things show for 2.8 seconds after each touch:
 * the title bar, a hint pill ("Double-tap to zoom . swipe to browse") and a bottom bar holding a
 * row of dots above a strip of thumbnails. The hint is `bottom:96px`. The bar is 122px tall --
 *
 *     12 padding + 6 dots + 10 margin + 80 strip + 14 padding      (plus the bottom inset)
 *
 * -- so the hint has always started 26px INSIDE the bar, at the height of the dots (104..110px
 * up), and because #vbot comes after #zhint in the markup at the same z-index the dots are
 * painted over the hint's words. It shipped that way with the viewer and nobody reported it; it
 * was noticed on 2026-12-02 while the viewer was being enlarged for large screens.
 *
 * MEASURED 2026-12-03 on the live v153 tree at 360, 375, 393 and 440 wide (getBoundingClientRect,
 * not arithmetic):
 *
 *     hint   96..138px up -- HALF THE WINDOW wide and 42px tall: TWO lines, not one
 *     dots   104..110px up, all ten of them under the hint and drawn on top of it
 *     bar    its box starts 122px up
 *
 * Two things in that are not in the description this fix was written from, and each changes it.
 *
 * 1. THE PILL IS TWO LINES. It is `left:50%` with no width, and an absolutely positioned box with
 *    an auto width shrinks to fit the room between its left edge and the right edge of its
 *    containing block -- half the window. The caption needs 224px, so anywhere under about 450px
 *    it wraps and orphans its last word. Raising it clear of the bar was arithmetic for a 28px
 *    pill; a 42px one reaches 174px up and lands 25-32px ONTO the artwork on a 360x800, 375x812
 *    or 393x852 phone, where today the hint does not touch the page at all.
 *
 * 2. A BARE 132px IS RIGHT ONLY WHERE THE BOTTOM INSET IS ZERO. `.vbot` carries
 *    env(safe-area-inset-bottom) in its padding; `.zhint` carried none. The site is
 *    installable (a manifest, apple-mobile-web-app-capable, viewport-fit=cover), and opened from
 *    the home screen an iPhone reports 34px there: the bar grows to 156px, the dots move up to
 *    138..144, and a hint at a bare 132..160 is back on top of all ten. Measured with the inset
 *    emulated over CDP (Emulation.setSafeAreaInsetsOverride), which resolves env() for real.
 *
 * THE FIX is the one rule. Five declarations:
 *
 *   bottom: calc(132px + env(safe-area-inset-bottom))
 *       132 is the bar's 122 plus 10 clear of it, and the inset is the bar's own, so the two move
 *       together. Both numbers are worked out below from the shipped stylesheet, not typed.
 *   width: max-content;  max-width: calc(100% - 24px)
 *       One line wherever there is room for one -- the longest of the three captions is 269px, so
 *       every phone -- and a wrap, not an overflow, where there is not (under about 293px).
 *   pointer-events: none
 *       It is a caption and has never had anything to press, but its `.hide` is `opacity:0` and
 *       nothing more, so it has ALWAYS swallowed the touch that lands on it, showing or faded.
 *       Measured on v153 with real touch over CDP: a swipe, a double-tap and a single tap begun
 *       on the hint's rectangle do nothing at all, and a tap on the faded hint does not bring
 *       the bars back. That went unnoticed while the hint sat in the black band under the page.
 *       Above the bar it lies across the lower edge of the artwork on most phones, which is where
 *       a thumb starts a swipe. The large-window tier in the native payload has carried this
 *       same declaration since 2026-12-02, for this same reason (add_safe_area.js).
 *   background: rgba(6,10,20,.9)                                   (it was rgba(10,16,30,.7))
 *       Clear of the bar, the hint is ON THE ARTWORK, and that is not a choice: a phone has no
 *       free band between the page and the bar. Measured in a native payload with an iPhone's
 *       insets (59 above, 34 below): from 375 to 402 wide the bar itself overlaps the foot of the
 *       page by 2-14px and the whole 28px pill lies on the page; on an iPhone 17 Pro Max, 26px of
 *       it. (The old two-line pill was on the page there too, by 4-30px, as well as on the dots.)
 *       The foot of every page is a row of small print -- image title, category, source, the
 *       copyright line -- and at 70% it showed through the caption, word over word. This is the
 *       backing the large-window tier gave this same hint on 2026-12-02 for this same reason; it
 *       is READ from add_safe_area.js below, not retyped, so a phone and an iPad show one pill.
 *
 * WHAT IS NOT CHANGED. The hint's colour, type, border and fade; the markup; the script; the bar.
 * And one thing it cannot change: in a SHORT window (375x667, anything on its side) the page is
 * limited by height, the bar overlaps the lower edge of the artwork by design (fix_viewer_scale.js
 * and its 132px budget) and the hint was already entirely over the artwork. No position clear of
 * the bar avoids that. What this controls there is that the hint is 28px tall instead of 42 and
 * no longer takes the touch.
 *
 * THIS IS THE WEB TREE, ALL WIDTHS. The website's viewer has one arrangement at every size, so a
 * desktop window had the same overlap (a one-line hint across the dots) and gets the same fix.
 *
 * THE NATIVE PAYLOAD MUST MOVE WITH IT. scripts/add_safe_area.js restated this rule with the
 * inset at 96px, which would put a fixed hint straight back on the dots; it now reads which form
 * the tree carries and restates only the old one. From 600px the payload has a viewer tier of its
 * own (hint at 126px above a floating panel). That tier's CSS is not touched, and it sets the
 * hint's bottom, backing and pointer-events itself. What does reach it from this rule is the two
 * width declarations, and they draw the same box. Measured 2026-12-03 between a payload built from
 * v153 and one built from the fixed tree, on eleven windows from 600px: 56 elements of the viewer
 * in five states (bars showing, faded, the next page, each of the two longer captions) -- no box
 * differs, nothing but the hint differs in any of 39 computed properties, and the one that
 * differs on the hint is max-width (none -> calc(100% - 24px)), which changes nothing it draws.
 * That was a one-off comparison, not a standing check. What stands guard from 600px is section H
 * of verify_safe_area.js (the tier's own claims) and the large windows of verify_viewer_hint.js.
 *
 * Guarded by scripts/verify_viewer_hint.js (any tree) and section H of verify_safe_area.js (a
 * payload). Both fail on v153.
 *
 * Idempotent. One declared edit: the rule's own line, and a comment line above it.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const RC = require('./lib/pure_insertion').tracker(__filename);

const ROOT = process.argv[2];
const CHECK = process.argv.includes('--check');
if (!ROOT) { console.error('usage: fix_viewer_hint.js <site-root> [--check]'); process.exit(2); }

const FILE = path.join(ROOT, 'index.html');
let s = fs.readFileSync(FILE, 'utf8');
const RC_BEFORE = s;
const count = (hay, needle) => hay.split(needle).length - 1;
const die = msg => { console.error('FAIL: ' + msg); process.exit(1); };

/* ---- the bar the hint has to clear, read out of the shipped stylesheet ------------------------
 * Every number the 132 rests on is taken from the rule that sets it. If the bar is redesigned this
 * stops here and says which part moved, instead of pinning a hint to a bar that is no longer that
 * tall. The thumbnails are 2:3, like every page in the app (1024x1536 is the standard). */
const num = (re, what) => { const m = s.match(re); if (!m) die(`could not read ${what} from the stylesheet -- the bottom bar's design moved`); return m.slice(1).map(Number); };
const [PAD_TOP, PAD_BOTTOM] = num(/\.vbot\{position:absolute;bottom:0;left:0;right:0;z-index:5;padding:(\d+)px \d+px calc\((\d+)px \+ env\(safe-area-inset-bottom\)\);/, '.vbot\'s padding and its bottom inset');
const [DOT_MARGIN, DOT] = num(/\.vdots\{display:flex;gap:\d+px;justify-content:center;margin-bottom:(\d+)px;\}\.vdots i\{width:\d+px;height:(\d+)px;/, 'the dots\' height and margin');
const [STRIP_PAD] = num(/\.vstrip\{display:flex;gap:\d+px;overflow-x:auto;[^}]*padding:(\d+)px;\}/, '.vstrip\'s padding');
const [THUMB_W, THUMB_BORDER] = num(/\.vth\{flex:none;width:(\d+)px;[^}]*border:(\d+)px solid transparent;/, 'the thumbnail\'s width and border');
if (!/\*\{box-sizing:border-box;/.test(s)) die('the stylesheet no longer sets box-sizing:border-box on everything -- a 52px thumbnail is then not 48px of picture');
const STRIP = 2 * STRIP_PAD + 2 * THUMB_BORDER + (THUMB_W - 2 * THUMB_BORDER) * 1.5;
const BAR = PAD_TOP + DOT + DOT_MARGIN + STRIP + PAD_BOTTOM;
const GAP = 10;
const HINT = BAR + GAP;
if (!(Number.isInteger(HINT) && BAR >= 60 && BAR <= 240)) die(`implausible bar height ${BAR}px worked out from the stylesheet`);

/* ---- the rule ---------------------------------------------------------------------------------- */
/* The backing, read from the one place that already decided it: the large-window tier that
   add_safe_area.js writes into a native payload gives this same hint a nearly solid ground,
   because it lies on the artwork there. Above the bar it lies on the artwork on a phone too. */
const TIER_HINT = fs.readFileSync(path.join(__dirname, 'add_safe_area.js'), 'utf8')
  .match(/\n  \.zhint\{bottom:calc\(\d+px \+ env\(safe-area-inset-bottom\)\);(background:rgba\(\d+,\d+,\d+,\.\d+\);)pointer-events:none;\}\n/);
if (!TIER_HINT) die('could not read the large-window hint\'s backing from scripts/add_safe_area.js -- that tier\'s .zhint rule moved');
const BACK_OLD = 'background:rgba(10,16,30,.7);';
const BACK_NEW = TIER_HINT[1];
if (BACK_NEW === BACK_OLD) die('the large-window tier gives the hint the backing it shipped with -- nothing to match');
const shared = back => 'left:50%;transform:translateX(-50%);z-index:5;font-size:11px;color:var(--muted);' + back +
                       'border:1px solid var(--line-2);padding:6px 12px;border-radius:20px;transition:.3s;';
const HIDE = '.zhint.hide{opacity:0;}';
const OLD_RULE = '.zhint{position:absolute;bottom:96px;' + shared(BACK_OLD) + '}';
const NEW_RULE = `.zhint{position:absolute;bottom:calc(${HINT}px + env(safe-area-inset-bottom));` + shared(BACK_NEW) +
                 'width:max-content;max-width:calc(100% - 24px);pointer-events:none;}';
const NOTE = `/* The hint sits ABOVE the bottom bar, never on it. The bar is ${PAD_TOP} + dots ${DOT} + ${DOT_MARGIN} + strip ${STRIP} + ${PAD_BOTTOM} = ${BAR}px ` +
             `tall plus the bottom inset; the hint starts ${GAP}px clear of that and carries the same inset. width:max-content keeps it on one ` +
             'line (left is 50%, so an auto width is capped at half the window and it wrapped on every phone). It is a caption and takes no ' +
             'taps: .hide is opacity alone. Up there it lies on the foot of the artwork on most phones, so it has the nearly solid backing ' +
             'the large-screen viewer gives it. scripts/fix_viewer_hint.js */';

/* Both forms are matched as WHOLE LINES. The rule has always had a line to itself, and a whole
   line is what makes the edit below one clean replacement with nothing else on it. */
const FROM = '\n' + OLD_RULE + HIDE + '\n';
const TO   = '\n' + NOTE + '\n' + NEW_RULE + HIDE + '\n';

if (count(s, '.zhint{') !== 1 || count(s, '.zhint.hide{') !== 1 || count(s, '.zhint') !== 2) {
  die(`expected exactly one .zhint rule and one .zhint.hide rule in the tree, found ${count(s, '.zhint{')} and ${count(s, '.zhint.hide{')} ` +
      `(${count(s, '.zhint')} uses of the selector) -- a second rule for the hint would out-rank or undo this one`);
}
if (count(s, TO) === 1 && count(s, FROM) === 0) {
  console.log(`  --  the hint already sits ${HINT}px up, clear of the ${BAR}px bar, on one line`);
  process.exit(0);
}
if (count(s, FROM) !== 1) {
  die('the shipped hint rule was not found as a line of its own. Expected exactly:\n      ' + OLD_RULE + HIDE +
      '\n      The tree carries:\n      ' + ((s.match(/\n(\.zhint\{[^\n]*)\n/) || [])[1] || '(no line starting .zhint{)'));
}
for (const [what, text] of [['the comment', NOTE], ['the rule', NEW_RULE]]) {
  /* audit_font_coverage.py reads index.html raw, comments included */
  if (/[^\x00-\x7f]/.test(text)) die(`${what} this script writes contains a non-ASCII character`);
  if (text.includes('\n')) die(`${what} this script writes spans more than one line`);
}
if (NOTE.slice(2, -2).includes('*/') || NOTE.slice(2, -2).includes('/*')) die('the comment would close itself early');

RC.step('the viewer hint: above the bottom bar, one line, no taps', FROM, TO);
s = s.replace(FROM, TO);

/* ---- post-conditions --------------------------------------------------------------------------- */
let bad = 0;
const HEAD_CLOSE = '</style></head>\n<body>';
const rule = (s.match(/\n(\.zhint\{[^}]*\})/) || [])[1] || '';
const decl = rule.slice('.zhint{'.length, -1).split(';').filter(Boolean);
const was = OLD_RULE.slice('.zhint{'.length, -1).split(';').filter(Boolean);
const kept = was.filter(d => !d.startsWith('bottom:') && !d.startsWith('background:'));
const post = [
  ['one .zhint rule, and it is the new one',                 count(s, '.zhint{') === 1 && rule === NEW_RULE],
  ['.zhint.hide still follows it on the same line',          count(s, NEW_RULE + HIDE + '\n') === 1 && count(s, '.zhint.hide{') === 1],
  [`it starts ${HINT}px up: the ${BAR}px bar and ${GAP}px clear`, rule.includes(`bottom:calc(${BAR + GAP}px + env(safe-area-inset-bottom));`)],
  ['it carries the same bottom inset the bar does',          count(rule, 'env(safe-area-inset-bottom)') === 1 && /\.vbot\{[^}]*env\(safe-area-inset-bottom\)/.test(s)],
  ['every other shipped declaration is still there, in order', kept.length === was.length - 2 && kept.every(d => decl.includes(d)) &&
                                                             JSON.stringify(decl.filter(d => was.includes(d))) === JSON.stringify(kept)],
  ['exactly five declarations differ: two replaced, three added', decl.filter(d => !was.includes(d)).length === 5 && was.filter(d => !decl.includes(d)).length === 2],
  ['its backing is the large-screen viewer\'s, in the place the old one was', decl.includes(BACK_NEW.slice(0, -1)) && !decl.includes(BACK_OLD.slice(0, -1)) &&
                                                             decl.indexOf(BACK_NEW.slice(0, -1)) === was.indexOf(BACK_OLD.slice(0, -1))],
  ['the comment is one line, directly above the rule',       count(s, '\n' + NOTE + '\n' + NEW_RULE) === 1],
  ['nothing else in the file moved',                         s.length === RC_BEFORE.length + (TO.length - FROM.length) &&
                                                             s.replace(TO, FROM) === RC_BEFORE],
  ['the head-close anchor add_safe_area.js needs is still there, once', count(s, HEAD_CLOSE) === 1 && count(RC_BEFORE, HEAD_CLOSE) === 1],
  ['every inline <script> still parses',                     (() => { try { for (const m of s.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)) { if (/type="application\/(ld\+)?json"/.test(m[0])) continue; new Function(m[1]); } return true; } catch (e) { return false; } })()],
];
for (const [what, ok] of post) { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++; }
if (bad) { console.error(`\n${bad} post-condition(s) failed -- nothing written`); process.exit(1); }

RC.assert(RC_BEFORE, s);
if (CHECK) { console.log('\n(--check: nothing written)'); process.exit(0); }
fs.writeFileSync(FILE, s);
console.log(`\nwrote ${path.relative(process.cwd(), FILE)}  (+${s.length - RC_BEFORE.length} bytes)`);
console.log(`  the bar: ${PAD_TOP} + ${DOT} + ${DOT_MARGIN} + ${STRIP} + ${PAD_BOTTOM} = ${BAR}px (+ the bottom inset); the hint: ${HINT}px (+ the same inset), one line, no taps, ${BACK_NEW.slice(0, -1)}`);
console.log('index.html is in the service worker\'s CORE: bump CACHE in sw.js before deploying.');
console.log('A native payload needs scripts/add_safe_area.js from the same commit as this script:');
console.log('an older one expects the hint at 96px and stops the payload build (by design).');
