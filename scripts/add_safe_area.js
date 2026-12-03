#!/usr/bin/env node
/* add_safe_area.js <site-root>
 *
 * The app declares `viewport-fit=cover` and then handles only the BOTTOM safe area, in exactly two
 * places (the gallery viewer's control bar and the Ask input bar). There is no
 * `env(safe-area-inset-top)` anywhere in the shipped CSS.
 *
 * On the website that is invisible: Safari's own toolbar occupies the top strip, so nothing of the
 * page is ever under the clock. In a full-screen WKWebView it is the first thing you see — reported
 * from an iPhone 16 Pro Max on 2026-08-17, the specialty header and the three-mode switch rendered
 * UNDER the Dynamic Island on every cold load, and a downward swipe "fixed" it.
 *
 * The swipe is the tell. Capacitor was set to `contentInset: "always"`, which sets the scroll view's
 * contentInsetAdjustmentBehavior to .always: UIKit adds the safe-area inset to the scroll view, but
 * the initial contentOffset is not moved to match, so the first paint sits scrolled up by exactly
 * the inset and the first scroll snaps it right. Chasing that in Swift is the wrong end of the
 * problem. The fix is to stop UIKit adjusting anything (`contentInset: "never"`, set in
 * capacitor.config.json) and to let the page own its own insets, which is what `viewport-fit=cover`
 * is for.
 *
 * WHY AN APPENDED STYLE BLOCK RATHER THAN EDITING THE RULES. Five rules need insets and they are
 * scattered through a 700 kB single-line stylesheet. Editing each one is five anchors that can each
 * drift; appending one block that overrides them is one anchor, wins on cascade order at equal
 * specificity, and cannot damage a rule it fails to match.
 *
 * MEASURED, NOT ASSUMED (iPhone 17 Pro Max simulator, iOS 26.5, 2026-08-18). With
 * contentInset "never" the page reports .app padding-top 62px and .nav bottom 48px -- i.e. a 62px
 * top inset and 14+34 at the bottom. That settles the one thing I was unsure of: `.never` does NOT
 * zero the env() values WebKit hands the page. Read them off getComputedStyle in Safari's Web
 * Inspector before theorising about them.
 *
 * SAFE ON EVERY OTHER SURFACE. `env(safe-area-inset-*)` resolves to 0px wherever there is no inset
 * — desktop browsers, headless Chromium, an ordinary Safari tab — so every calc() below collapses
 * to the value that shipped. This changes nothing except on a device with an inset.
 *
 * The bottom rules are here because the top fix requires them. With `.never`, UIKit stops reserving
 * the home-indicator strip too, and `.nav` is pinned at `bottom:14px` with no inset of its own —
 * so fixing only the top would trade a clipped header for a tab bar under the home indicator.
 * `.pad` and `.res-wrap` carry the 112px clearance that keeps content off `.nav`, so they move by
 * the same amount or the last item on a page slides under the bar. (Both already had that
 * clearance -- see the note beside the .res-wrap count for a claim of mine that was wrong.)
 *
 * ---- 2026-12-01: LEFT AND RIGHT, and two things the block had been getting wrong ----------------
 *
 * Everything above is about the top and the bottom, because until this autumn that was the whole
 * problem: no iPhone put anything down the side of its screen in portrait. iPhone Duo does. Apple's
 * guidance for it (the prepare page, the HIG page and tech talk 111461, all read 2026-12-01):
 * the outer display is "wider and shorter", so "the system moves controls to the side" -- the
 * status bar, the Dynamic Island and the bars run VERTICALLY down the trailing edge; "vertical bars
 * provide leading and trailing insets"; and "avoid assuming that insets on opposite sides are
 * equal". An app built with the iOS 27.1 SDK is given the whole display and is expected to keep
 * its own content out from under that strip. For a full-screen web view that means exactly one
 * thing: env(safe-area-inset-left) and -right, which this file had never mentioned.
 *
 * FOUR THINGS ARE ADDED, and scripts/verify_safe_area.js fails on the old block for each of them.
 *
 * 1. THE PAGE. <body> is padded by the two side insets. `.app` is centred by body's
 *    justify-content, so it centres in what is left. Backgrounds are untouched: `.bg` is
 *    position:fixed;inset:0 and keeps running under the strip, which is what a backdrop should do.
 *
 * 2. EVERYTHING position:fixed, ONE RULE EACH, because nothing on <body> reaches a fixed box.
 *    There are exactly five in the app that carry content -- the tab bar, the toast, the gallery
 *    viewer, the NCLEX overlay and the medical disclaimer -- counted from the stylesheet rather
 *    than remembered (`#rc-authgate` is the sixth and does not exist in a native payload).
 *    The viewer uses BORDERS, not padding: its top and bottom bars are position:absolute, and an
 *    absolute box is laid out against its containing block's PADDING box -- the same trap this file
 *    already records for .vtop -- so padding would move the picture and leave the buttons under
 *    the strip. A border narrows the padding box itself, takes everything inside with it in one
 *    declaration, and is painted in the viewer's own black so the backdrop still reaches the edge.
 *
 * 3. THE NARROW-SCREEN RULES, and this is the one that is not obvious. A Duo's outer display is
 *    roughly 466 points wide with a strip of roughly 84 down the side, which leaves about 382 to
 *    draw in. The app tightens itself below 405, 400 and 376px -- the mode toggle shrinks, two
 *    audio controls drop so the scrubber keeps its 90px floor -- and it does that with media
 *    queries. A media query reads the VIEWPORT, which is still 466. So with only (1) and (2) the
 *    outer display would get the 466px arrangement squeezed into 382px, and no assertion about
 *    insets would notice, because nothing is under the strip. env() cannot be used inside a media
 *    query, and container queries would put layout containment on an ancestor of five fixed boxes.
 *    So a few lines of script shift every `(max-width:Npx)` rule's threshold by the side insets,
 *    in the CSSOM, at run time: `viewport <= N + insets` is `usable width <= N`, exactly. It
 *    re-reads the insets on resize and rotation, and re-scans when a stylesheet is added -- the
 *    NCLEX engine injects its own, with a 430px rule in it, the first time it opens.
 *    With no side inset the shift is zero and NO rule is touched, so this is inert everywhere it
 *    is not needed, the same way env() is.
 *    min-width rules are deliberately left reading the viewport: every one of them widens a
 *    container that is already capped by `max-width` inside the padded body, so they degrade to
 *    the usable width by themselves, and the 1180px one has to agree with RC_WIDE in the script.
 *    THE TEST FOR THIS IS AN EQUIVALENCE, not a list of properties: seventeen screens at 466px
 *    with an 84px strip must be element-for-element identical to a plain 382px phone.
 *
 * 4. THE SIDEBAR, which is a bug this file introduced and nobody saw. `.nav{bottom:calc(14px +
 *    env(...))}` below has no media query. Level 2 (v146) turns the nav into a rail with
 *    `top:50%;bottom:auto` inside `@media (min-width:1180px)`. This block is appended LAST, so at
 *    equal specificity it wins -- and an absolutely positioned box with top AND bottom set and
 *    height auto is STRETCHED between them. Measured at 1366x1024: 287px of rail in the web tree,
 *    498px in the payload, the five buttons huddled in its top half. It is in the Android build
 *    on Play today and would have gone to iPad with the first iOS build that carries Level 2.
 *    The lesson is the one the header already states, turned round: "appending one block that
 *    overrides wins on cascade order at equal specificity" is true of EVERY later breakpoint as
 *    well as the rules it meant to beat. A rule added here with no media query has to be checked
 *    against each tier. verify_safe_area.js now measures the rail in the payload's own cascade;
 *    verify_large_screen_l2.js could not have caught it, because it is right about the web tree.
 *    The same audit found the two-pane LIST sliding under the iPad status bar once the page
 *    scrolled (`position:sticky;top:0` on a box that starts below the inset), fixed here too.
 *
 * NONE OF THE DUO'S NUMBERS ARE IN THIS FILE, and that is the design rather than an omission.
 * Apple publishes no inset values. The block reads whatever env() reports, on whichever side.
 * What a session cannot show is that WKWebView reports that strip through env() at all -- there is
 * no iOS, no WebKit and no Duo simulator here. If it reads 0 on the device while the app is drawn
 * under the strip, this CSS is inert and the fix is on the native side; native/MAC-RUNBOOK.md has
 * the check and the fallback.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const RC = require('./lib/pure_insertion').tracker(__filename);

const ROOT = process.argv[2];
if (!ROOT) { console.error('usage: add_safe_area.js <site-root> [--platform ios|android]'); process.exit(2); }
/* Affects the closing NOTE and nothing else -- the CSS this script writes is identical on both
   platforms, because env(safe-area-inset-*) is the same mechanism in WebKit and in Android WebView.
   The note is a runbook instruction, and printing iOS's instruction after an Android build is how
   someone ends up setting a config key that does not exist on the platform they are building. */
const pAt = process.argv.indexOf('--platform');
const PLATFORM = pAt > -1 ? process.argv[pAt + 1] : null;

const FILE = path.join(ROOT, 'index.html');
let s = fs.readFileSync(FILE, 'utf8');
const RC_BEFORE = s;

const MARK = 'rc-safe-area';

/* ---- the USMLE module is a SEPARATE DOCUMENT --------------------------------------------------
 * /usmle/ is its own page (kept out of index.html to avoid doubling the big file), so none of the
 * above reaches it. Reported from the simulator: its header sat under the clock while the main app
 * was already fixed.
 *
 * It is a much simpler page -- no fixed, sticky or absolutely positioned elements anywhere in it,
 * checked rather than assumed -- so it needs only two things: `viewport-fit=cover`, without which
 * env() reports nothing, and the inset on <body>. */
{
  const U = path.join(ROOT, 'usmle', 'index.html');
  if (!fs.existsSync(U)) {
    console.log('\n  note: no usmle/index.html in this tree -- skipped');
  } else {
    let u = fs.readFileSync(U, 'utf8');
    const RC_BEFORE_U = u;
    if (u.includes(MARK)) {
      console.log('\n  usmle/index.html already patched');
    } else {
      const VP_FROM = '<meta name="viewport" content="width=device-width, initial-scale=1" />';
      const VP_TO   = '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />';
      const nvp = u.split(VP_FROM).length - 1;
      const nhd = u.split('</head>').length - 1;
      if (nvp !== 1 || nhd !== 1) {
        console.error(`FAIL: usmle/index.html -- viewport tags ${nvp}, </head> ${nhd}, expected 1 and 1`);
        process.exit(1);
      }
      /* The page's own rule is `body{padding:0 15px 15px}`. The first version of this block set
         padding-top and padding-bottom to the bare insets, which quietly replaced the 15px at the
         bottom with 0 wherever there is no home indicator. All four sides are now the shipped
         value PLUS the inset, and the shipped value is asserted so it cannot drift under this. */
      const UBODY = 'body{padding:0 15px 15px}';
      if (u.split(UBODY).length - 1 !== 1) {
        console.error('FAIL: usmle/index.html -- expected exactly one `' + UBODY + '`; the page\'s padding moved');
        process.exit(1);
      }
      const UBLOCK = `<style id="${MARK}">
/* The status bar, the home indicator, and -- on a display that puts its status bar down the side
   -- the left and right. env() is 0 anywhere without an inset, so this is inert on the web. This
   page has no fixed or sticky elements, so the body is the only thing to inset. */
body{padding:env(safe-area-inset-top) calc(15px + env(safe-area-inset-right)) calc(15px + env(safe-area-inset-bottom)) calc(15px + env(safe-area-inset-left));}
</style>
</head>`;
      const ub = u.length;
      RC.step('viewport-fit=cover on the USMLE page', VP_FROM, VP_TO);
      RC.step('body insets before its </head>', '</head>', UBLOCK);
      u = u.replace(VP_FROM, VP_TO).replace('</head>', UBLOCK);
      RC.assert(RC_BEFORE_U, u);
      RC.reset();   // usmle/ is done; index.html's accounting is its own
      fs.writeFileSync(U, u);
      console.log(`\n  usmle/index.html: viewport-fit=cover + body insets  (${ub} -> ${u.length} bytes)`);
    }
  }
}


/* index.html's own guard. It comes AFTER the block above on purpose: an early exit here used to
   skip the USMLE page entirely whenever index.html was already patched, which is a guard that
   silently does half the work. */
if (s.includes(MARK)) { console.log('index.html already patched -- nothing to do'); process.exit(0); }

/* ---- the viewer's hint, in the two forms a web tree can carry it (2026-12-03) -------------------
 * Until scripts/fix_viewer_hint.js the hint was `bottom:96px` with no inset of its own, and this
 * block restated it with one. That kept it exactly where the web put it -- which was ON the
 * bottom bar's row of dots, on every phone, since the viewer shipped: the bar is 122px tall and
 * the hint started 96px up.
 * scripts/fix_viewer_hint.js has the measurements. The fixed rule sits above the bar and carries
 * the bottom inset ITSELF, because the website needs it too (it is installable, and opened from an
 * iPhone's home screen the inset is 34px). So for a fixed tree there is nothing to restate here,
 * and restating the old 96px would put the hint straight back on the dots.
 *
 * BOTH FORMS ARE ACCEPTED, AND ONLY THOSE TWO. Everything else in EXPECT pins one shipped value
 * and stops the build when it moves; this is the one exception, and it is deliberate. The fix
 * reaches the web tree by a deploy and this file by a git pull -- two repositories, two pushes --
 * and a store build was waiting on the Mac the day it was written. With one accepted form,
 * whichever push lands second leaves a payload that will not build in between. With two, this
 * file can land first and changes NOTHING: built from an unfixed tree the payload is byte for
 * byte the one the previous version of this script built (compared, whole tree, 2026-12-03), and
 * the fix arrives when the web tree does.
 * A THIRD form is a design change nobody told this file about, and stops the build as before.
 * The old form can be deleted once nothing is built from a tree that script has not been run on
 * (it was prepared as web v154; the live tree was v153 that day).
 *
 * The 600px tier further down places the hint for a large window by its own arithmetic and is
 * the same in both cases. */
const ZHINT_OLD = /\.zhint\{position:absolute;bottom:96px;left:50%/;
const ZHINT_NEW = /\.zhint\{position:absolute;bottom:calc\(132px \+ env\(safe-area-inset-bottom\)\);left:50%;[^}]*width:max-content;max-width:calc\(100% - 24px\);pointer-events:none;\}/;
const HINT_FIXED = ZHINT_NEW.test(s);
if (HINT_FIXED === ZHINT_OLD.test(s) || s.split('.zhint{').length - 1 !== 1) {
  console.error('FAIL: the viewer hint (.zhint) is in neither form this script knows, or there is more than one rule for it.');
  console.error('      Known: `bottom:96px` (as shipped until web v153) and `bottom:calc(132px + env(safe-area-inset-bottom))`');
  console.error('      with width:max-content;max-width:calc(100% - 24px);pointer-events:none (scripts/fix_viewer_hint.js).');
  console.error('      The tree carries: ' + ((s.match(/\n(\.zhint\{[^}]*\})/) || [])[1] || '(no rule on a line of its own)'));
  process.exit(1);
}
const ZHINT_BASE = HINT_FIXED
  ? `/* The hint is NOT restated here. Its own rule now sits above the bottom bar and carries the
   bottom inset itself (scripts/fix_viewer_hint.js). The 96px this line used to restate, with the
   inset added, kept it on the bar's row of dots. */`
  : '.zhint{bottom:calc(96px + env(safe-area-inset-bottom));}';

/* Assert the shipped values this block overrides, so it fails loudly if the design moved under it
   rather than silently pinning a stale number. */
const EXPECT = [
  ['.nav bottom:14px',      /\.nav\{[^}]*bottom:14px/],
  ['.pad padding-bottom',   /\.pad\{padding-bottom:112px;?\}/],
  ['.app is the container', /\.app\{width:100%;max-width:468px/],
  ['.viewer is fixed',      /\.viewer\{position:fixed;inset:0/],
  ['.vtop is absolute',     /\.vtop\{position:absolute;top:0;[^}]*padding:16px/],
  /* Order-agnostic: .ahead declares its padding BEFORE position, the others after. Matching on
     declaration order once cost a run here. */
  ['.topbar sticky 14px',   /\.topbar\{(?=[^}]*position:sticky;top:0)(?=[^}]*padding:14px 16px 10px)/],
  ['.dtop sticky 12px',     /\.dtop\{(?=[^}]*position:sticky;top:0)(?=[^}]*padding:12px 14px)/],
  ['.qhead sticky 14px',    /\.qhead\{(?=[^}]*position:sticky;top:0)(?=[^}]*padding:14px 16px 12px)/],
  ['.ghead sticky 14px',    /\.ghead\{(?=[^}]*position:sticky;top:0)(?=[^}]*padding:14px 16px)/],
  ['.ahead sticky 14px',    /\.ahead\{(?=[^}]*position:sticky;top:0)(?=[^}]*padding:14px 16px 12px)/],
  ['.rxletter sticky',      /\.rxletter\{(?=[^}]*position:sticky;top:0)/],
  /* Added 2026-12-01 with the side insets. Each is a shipped value the block below restates with
     an inset added, or a rule it has to out-rank; if the design moves, fail here rather than pin
     a stale number over it. */
  ['body centres .app',       /\nbody\{[^}]*display:flex;justify-content:center/],
  ['.nav is centred, 28px',   /\.nav\{position:fixed;left:50%;transform:translateX\(-50%\);bottom:14px;width:calc\(100% - 28px\);/],
  ['.toast is centred, 100px',/\.toast\{position:fixed;left:50%;bottom:100px;/],
  ['.vbot carries the bottom inset', /\.vbot\{position:absolute;bottom:0;left:0;right:0;[^}]*env\(safe-area-inset-bottom\)/],
  HINT_FIXED ? ['.zhint clears the bottom bar and carries its inset', ZHINT_NEW]
             : ['.zhint sits at 96px',     ZHINT_OLD],
  ['.vslide height term',     /\.vslide\{width:min\(94%,calc\(\(100vh - 132px\)\/1\.5\),1024px\);width:min\(94%,calc\(\(100svh - 132px\)\/1\.5\),1024px\);/],
  ['#rc-gate pads 22px',      /#rc-gate\{position:fixed;inset:0;[^}]*padding:22px;/],
  ['.rc-gate-card is 88vh',   /\.rc-gate-card\{[^}]*max-height:88vh;/],
  ['NCLEX overlay is fixed',  /#nclex-root\.nx-open \{\s*display:block;position:fixed;inset:0;|#nclex-root\.nx-open\{[^}]*position:fixed;inset:0;/],
  /* Added 2026-12-02 with the large-window viewer. The tier restyles the viewer's bars as floating
     pieces and places the hint by the HEIGHT of the thumbnail panel, so every shipped value that
     arithmetic rests on is asserted: a 52px thumbnail makes the strip 80px; .vbot.hide animates
     `transform`, which is why the panel is centred with auto margins and not translateX. */
  ['.vstage fills and centres', /\.vstage\{flex:1;display:flex;align-items:center;justify-content:center;overflow:hidden;/],
  ['.vtop .vt is the flexible middle', /\.vtop \.vt\{flex:1;text-align:center;/],
  ['.tb-btn is 50px',         /\.tb-btn\{width:50px;height:50px;/],
  ['.vth is 52px wide',       /\.vth\{flex:none;width:52px;[^}]*border:2px solid transparent;/],
  ['.vstrip pads 2px',        /\.vstrip\{display:flex;gap:8px;overflow-x:auto;[^}]*padding:2px;\}/],
  ['.vdots is 6px + 10px',    /\.vdots\{display:flex;gap:6px;justify-content:center;margin-bottom:10px;\}\.vdots i\{width:6px;height:6px;/],
  ['.vbot.hide uses transform', /\.vbot\.hide\{opacity:0;transform:translateY\(12px\);pointer-events:none;\}/],
  ['Level 2 rail: left 16px', /@media \(min-width:1180px\)\{\s*body\{padding-left:200px;\}\s*\.nav\{\s*left:16px;right:auto;top:50%;bottom:auto;/],
  ['Level 2 list pane sticks',/\.app\[data-pane="two"\] > #screen\{\s*grid-column:1;grid-row:1;min-width:0;[\s\S]{0,1500}?position:sticky;top:0;\s*max-height:100vh;/],
];

/* `.res-wrap` appears TWICE in the file and only the first is real CSS. The second lives inside
   `const RES_CSS = \`...\`` -- a template literal referenced exactly nowhere, left over from the
   resident build -- so it is never injected and never applies.

   Recorded because I got this wrong once and said so out loud: I read the second occurrence as a
   later stylesheet overriding the first, and reported a live bug on the website that does not
   exist. Grep for a variable's USES before concluding that a string of CSS is in the cascade. The
   .res-wrap rule in the block below is still correct -- it adds the bottom inset -- it just is not
   fixing anything that was broken. */
{
  const n = (s.match(/\.res-wrap\{/g) || []).length;
  if (n !== 2) console.log(`  note: expected 2 .res-wrap occurrences (one live, one dead), found ${n}`);
}
let bad = 0;
for (const [what, re] of EXPECT) {
  if (!re.test(s)) { console.error(`FAIL: expected to find ${what} -- the stylesheet moved`); bad++; }
}
if (bad) process.exit(1);

/* ---- the wide-and-short tier (add_short_wide_rail.js, web v152) ---------------------------------
 * In a window about 951 x 669 -- an iPhone Duo, opened -- the web tree turns the tab bar into the
 * side rail under a media query of its own. Three of this block's unscoped rules would out-rank
 * that tier exactly as they out-ranked Level 2's: `.nav{bottom:...}`, `.nav{left:...;width:...}`
 * and `body{padding-left:...}`. So the rail is restated here, under THE SAME QUERY, with the insets
 * added.
 * The query is READ OUT OF THE TREE, not kept as a second copy: there is one place it is written
 * (add_short_wide_rail.js) and a copy here would be a breakpoint that can drift from the layout it
 * is supposed to be protecting. A tree without the tier gets no section, which is correct. */
const SW_QUERY = (() => {
  const m = s.match(/<style id="rc-short-wide">[\s\S]*?\n(@media [^{\n]+)\{/);
  if (!m) return null;
  const q = m[1].trim();
  /* It must be a query this file can restate blind. Anything else is a design change that needs
     reading, not a string to be interpolated into a stylesheet. */
  if (!/^@media \(min-width:\d+px\) and \(max-width:[\d.]+px\) and \(min-height:\d+px\) and \(max-height:\d+px\)$/.test(q)) {
    console.error('FAIL: the rc-short-wide tier has a media query this script does not recognise:\n      ' + q);
    process.exit(1);
  }
  return q;
})();
const SHORT_WIDE = SW_QUERY ? `
/* ---- THE SIDE RAIL IN A WIDE, SHORT WINDOW ------------------------------------------------- */
/* The web tree's rc-short-wide tier, restated with the insets. Same reason as the 1180px section
   above: the unscoped .nav and body rules in this block come later in the cascade and would
   otherwise put a bottom, a centred left and a full width back on the rail. The query is copied
   from the tier itself by scripts/add_safe_area.js. */
${SW_QUERY}{
  body{padding-left:calc(200px + env(safe-area-inset-left));}
  .nav{left:calc(16px + env(safe-area-inset-left));width:168px;bottom:auto;}
}
` : '';

const BLOCK = `<style id="${MARK}">
/* Full-screen insets. env() is 0 wherever there is no inset, so this is inert on the web.
   Added by scripts/add_safe_area.js -- see that file for why it is a block and not a set of edits,
   and for the reasoning behind every rule here. */

/* ---- TOP AND BOTTOM ---------------------------------------------------------------------- */
.app{padding-top:env(safe-area-inset-top);}
/* .vtop, not .viewer. The viewer's control bar is position:absolute;top:0, and an absolutely
   positioned box is laid out against its containing block's PADDING BOX -- whose top edge is above
   the padding -- so padding on .viewer does not move it. Padding the bar itself does. Its shipped
   padding is 16px on all four sides, so only the top is rewritten. */
.vtop{padding-top:calc(16px + env(safe-area-inset-top));}
/* STICKY BARS. A sticky element pins to the top of the SCROLLPORT, which ignores the padding on
   .app -- so the initial paint was right while the scrolled state put the bar back under the clock.
   Reported on the quiz screen after answering a question.

   Each bar keeps top:0 and instead grows upward: a negative margin equal to the inset cancels
   .app's padding so the bar starts at y=0, and the same amount is added to its own padding-top so
   its CONTENT still sits below the clock. Net effect: identical layout below the bar, the bar's
   own background now covers the status bar, and pinned and unpinned look the same. That is how a
   translucent iOS header is supposed to behave.

   .app's padding stays, because it is what protects every view that has no bar of its own. */
.topbar,.dtop,.qhead,.ghead,.ahead{margin-top:calc(-1 * env(safe-area-inset-top));}
.topbar{padding-top:calc(14px + env(safe-area-inset-top));}
.dtop{padding-top:calc(12px + env(safe-area-inset-top));}
.qhead{padding-top:calc(14px + env(safe-area-inset-top));}
.ghead{padding-top:calc(14px + env(safe-area-inset-top));}
.ahead{padding-top:calc(14px + env(safe-area-inset-top));}
/* .rxletter is a section letter inside a list, not a page header -- it should pin BELOW the strip
   rather than cover it, so it takes an offset instead of the grow-upward treatment. */
.rxletter{top:env(safe-area-inset-top);}
.nav{bottom:calc(14px + env(safe-area-inset-bottom));}
.pad{padding-bottom:calc(112px + env(safe-area-inset-bottom));}
.res-wrap{padding-bottom:calc(112px + env(safe-area-inset-bottom));}
/* The toast sits 100px up so that it clears the tab bar. The bar moves up by the bottom inset, so
   the toast has to as well, or it lands on the bar's top edge on every phone with a home
   indicator. */
.toast{bottom:calc(100px + env(safe-area-inset-bottom));}

/* ---- LEFT AND RIGHT ---------------------------------------------------------------------- */
/* A display that puts its status bar and camera down one side reports that strip as a left or
   right inset. The two are NOT assumed equal. .app is centred by body's justify-content, so
   padding the body centres it in what is left; .bg is fixed and keeps running under the strip. */
body{padding-left:env(safe-area-inset-left);padding-right:env(safe-area-inset-right);}
/* Fixed boxes are placed against the viewport, so nothing on body reaches them. The tab bar and
   the toast are centred with left:50% -- of the viewport -- and move by half the DIFFERENCE between
   the two insets, which is what re-centres them in the space that remains. */
.nav{left:calc(50% + (env(safe-area-inset-left) - env(safe-area-inset-right)) / 2);
 width:calc(100% - 28px - env(safe-area-inset-left) - env(safe-area-inset-right));}
.toast{left:calc(50% + (env(safe-area-inset-left) - env(safe-area-inset-right)) / 2);}

/* ---- THE THREE FULL-SCREEN OVERLAYS -------------------------------------------------------- */
/* THE VIEWER TAKES BORDERS, NOT PADDING. Its top and bottom bars are position:absolute, laid out
   against the PADDING box, so padding would move the picture and leave the close button under
   the strip. A border narrows the padding box itself and takes every child with it. It is the
   viewer's own background colour, so the backdrop still reaches the edge of the glass and a tap
   in the strip still lands on the viewer rather than on the page behind it. */
.viewer{border-left:env(safe-area-inset-left) solid #02040a;border-right:env(safe-area-inset-right) solid #02040a;}
/* The page is sized to leave 132px for the two bars. The bars grow by the top and bottom insets,
   so the allowance does too. Both forms, vh then svh, exactly as the shipped rule carries them.
   THE LAST TERM (2026-12-02). The page is centred in the WHOLE screen while its title hangs from
   the TOP inset alone, so the room between them is 8px + (bottom - top)/2 -- and where the top
   inset is much the larger the title sat ON the artwork: 8px over it on the upright iPhone Duo as
   modelled (54 over 21). Shrinking the page by the excess keeps 6px there. The term is ZERO unless
   top exceeds bottom by more than 4px, and it only binds where the page is limited by HEIGHT, so
   an iPhone held upright (limited by width) and an iPad (24 over 20) are exactly as they were. */
.vslide{width:min(94%,calc((100vh - 132px - env(safe-area-inset-top) - env(safe-area-inset-bottom) - max(0px, env(safe-area-inset-top) - env(safe-area-inset-bottom) - 4px))/1.5),1024px);width:min(94%,calc((100svh - 132px - env(safe-area-inset-top) - env(safe-area-inset-bottom) - max(0px, env(safe-area-inset-top) - env(safe-area-inset-bottom) - 4px))/1.5),1024px);}
${ZHINT_BASE}
/* THE VIEWER IN A WINDOW WIDER THAN A PHONE, 600px AND UP (2026-12-02). Asked for from the iPhone
   Duo simulator: the full-screen page floated in the middle of a black screen, 437pt wide with the
   phone open and upright and 335pt as it unfolds. It was already as large as it can be with
   nothing on top of it -- 132px stay free for the two bars, plus the insets, whether or not the
   bars are showing, and they fade 2.8s after every touch. So a larger page means the bars sit OVER
   it while they show. From 600px the page takes the height of the safe area (545pt and 413pt
   there, about a quarter larger each way) and the controls become floating pieces, each with a
   backing of its own. Below 600px none of this applies: an upright phone is limited by its WIDTH
   and would gain nothing.
   PADDING, top and bottom, is right here although the sides take borders. The bars are absolute
   and add their own insets, so padding moves only the stage -- which is the point: the stage
   becomes the safe area exactly, the page is centred in it, the arrows are centred on the page,
   and the zoom's pan limits (gClamp reads the stage) stay symmetrical, so no edge of a zoomed
   page is out of reach. The max() term in the rule above is not needed here and is not repeated.
   .vbot is centred with auto margins, NOT translateX: .vbot.hide animates transform.
   126px for the hint is the panel (6 + dots 6 + 8 + strip 80 + 6, and 2 of border) plus its 8px
   offset and a 10px gap. scripts/add_safe_area.js asserts the 52px thumbnail that makes the strip
   80px, and verify_safe_area.js measures that hint and panel do not touch.
   THE HINT TAKES NO TAPS. Its shipped .hide is opacity alone, which never mattered while it sat
   below the page; over the page an invisible hint swallowed the swipe or double-tap that landed on
   it. It is a caption and has never had anything to press. */
@media (min-width:600px){
  .viewer{padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom);}
  .vslide{width:min(94%,calc((100vh - 16px - env(safe-area-inset-top) - env(safe-area-inset-bottom))/1.5),1024px);width:min(94%,calc((100svh - 16px - env(safe-area-inset-top) - env(safe-area-inset-bottom))/1.5),1024px);}
  .vtop{background:none;padding:calc(8px + env(safe-area-inset-top)) 8px 8px;}
  .vtop .vt{flex:0 1 auto;min-width:0;margin:0 auto;padding:7px 18px;border-radius:14px;border:1px solid var(--line-2);background:rgba(6,10,20,.9);}
  .vbot{left:0;right:0;margin:0 auto;width:max-content;max-width:calc(100% - 16px);bottom:calc(8px + env(safe-area-inset-bottom));padding:6px;border-radius:16px;border:1px solid var(--line-2);background:rgba(6,10,20,.94);}
  .vdots{margin-bottom:8px;}
  .zhint{bottom:calc(126px + env(safe-area-inset-bottom));background:rgba(6,10,20,.9);pointer-events:none;}
}
/* NCLEX scrolls inside itself and has no pinned children, so padding is enough. The selector
   carries the id because the engine's own stylesheet is injected LATER than this block. */
#nclex-root.nx-open{padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);}
/* The medical disclaimer is the first thing a new install shows and its accept button is the
   only way past it. 22px is its shipped padding on every side.
   THE body PREFIX IS LOAD-BEARING. #rc-gate's own rule is not in the head: it is in the about-css
   stylesheet, which sits in the BODY, 5,000 lines after this block -- so at equal specificity it
   wins and this rule did nothing. Measured: the first cut passed on every device with room to
   spare and failed on the two where the strip actually reached the card. "This block is last in
   the cascade" is true of the head and of nothing else. */
body #rc-gate{padding:calc(22px + env(safe-area-inset-top)) calc(22px + env(safe-area-inset-right)) calc(22px + env(safe-area-inset-bottom)) calc(22px + env(safe-area-inset-left));}
body .rc-gate-card{max-height:calc(88vh - env(safe-area-inset-top) - env(safe-area-inset-bottom));}

/* ---- THE SIDEBAR AND THE TWO PANES, 1180px AND UP ------------------------------------------ */
/* EVERY UNSCOPED RULE ABOVE ALSO APPLIES HERE, and this block is last in the cascade, so each one
   beats the Level 2 rule of the same specificity. Three of them must not.
   .nav: Level 2 makes it a rail with top:50% and bottom:auto. The bottom inset above put a bottom
   back on it, and a box with top AND bottom and height auto is stretched between them -- 287px of
   rail measured 498. bottom, left and width are restated here for the rail. */
@media (min-width:1180px){
  body{padding-left:calc(200px + env(safe-area-inset-left));}
  .nav{left:calc(16px + env(safe-area-inset-left));width:168px;bottom:auto;}
  /* The list pane is sticky at top:0 with its own overflow. .app's padding starts it below the
     status bar, but once the page scrolls it pins to the top of the VIEWPORT and its first rows
     slide under the clock. Pin it below the inset, and take the inset off its height. */
  .app[data-pane="two"] > #screen{top:env(safe-area-inset-top);max-height:calc(100vh - env(safe-area-inset-top));}
  /* Inside that pane the grow-upward bars are wrong: the pane is its own scrollport, so a bar
     whose natural position is above it gets pushed DOWN to it and keeps the extra padding as dead
     space. The pane already sits below the inset; its bars go back to their shipped padding. */
  .app[data-pane="two"] > #screen .topbar,
  .app[data-pane="two"] > #screen .dtop,
  .app[data-pane="two"] > #screen .qhead,
  .app[data-pane="two"] > #screen .ghead,
  .app[data-pane="two"] > #screen .ahead{margin-top:0;}
  .app[data-pane="two"] > #screen .topbar{padding-top:14px;}
  .app[data-pane="two"] > #screen .dtop{padding-top:12px;}
  .app[data-pane="two"] > #screen .qhead{padding-top:14px;}
  .app[data-pane="two"] > #screen .ghead{padding-top:14px;}
  .app[data-pane="two"] > #screen .ahead{padding-top:14px;}
  .app[data-pane="two"] > #screen .rxletter{top:0;}
}
${SHORT_WIDE}</style>`;

/* The narrow-screen media queries read the viewport; with an inset down one side the viewport is
   wider than the space there is to draw in. See point 3 of the 2026-12-01 note in the header.
   ASCII only, like everything inlined into index.html: audit_font_coverage.py reads the file raw. */
const SCRIPT = `<script id="${MARK}-js">
/* Added by scripts/add_safe_area.js. A media query reads the VIEWPORT. With a status bar down one
   side of the display the viewport is wider than the room there is to draw in, so the rules that
   tighten the layout on a narrow phone -- (max-width:405px) and its neighbours -- do not fire when
   they should. This shifts each of those thresholds by the left and right insets, in the CSSOM:
   viewport <= N + insets is the same statement as usable width <= N.
   With no side inset the shift is zero and no rule is touched. */
(function(){
  var probe=null, known=[], timer=0;
  var PRISTINE=/^\\s*\\(\\s*max-width\\s*:\\s*(\\d+(?:\\.\\d+)?)px\\s*\\)\\s*$/;
  function read(){
    if(!probe){
      if(!document.body) return null;
      probe=document.createElement('div');
      probe.id='rc-inset-probe';
      probe.setAttribute('aria-hidden','true');
      probe.style.cssText='position:fixed;top:0;left:0;width:0;height:0;visibility:hidden;pointer-events:none;'+
        'padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
      document.body.appendChild(probe);
    }
    var c=getComputedStyle(probe);
    return {top:parseFloat(c.paddingTop)||0,right:parseFloat(c.paddingRight)||0,
            bottom:parseFloat(c.paddingBottom)||0,left:parseFloat(c.paddingLeft)||0};
  }
  function scan(){
    var sheets=document.styleSheets;
    for(var i=0;i<sheets.length;i++){
      var rules=null;
      try{ rules=sheets[i].cssRules; }catch(e){}
      if(!rules) continue;
      for(var j=0;j<rules.length;j++){
        var r=rules[j];
        if(!r.media||!r.cssRules) continue;
        var seen=false;
        for(var k=0;k<known.length;k++){ if(known[k].r===r){ seen=true; break; } }
        if(seen) continue;
        /* Only the untouched form is recognised. A shifted rule carries a second clause, so it
           can never be read back as a new rule and shifted twice. */
        var m=PRISTINE.exec(r.media.mediaText);
        if(m) known.push({r:r,n:parseFloat(m[1]),s:0});
      }
    }
  }
  /* A fold or a rotation fires resize many times over. Walking every rule of every stylesheet on
     each one is wasted work when nothing has changed, so the walk happens only when the insets
     moved or a stylesheet was added (the count is compared; three parts of the app inject one). */
  var lastS=-1, lastSheets=-1;
  function apply(){
    var i=read();
    if(!i) return;
    var s=Math.round(i.left+i.right), n=document.styleSheets.length;
    if(s===lastS&&n===lastSheets) return;
    scan();
    for(var k=0;k<known.length;k++){
      var e=known[k];
      if(e.s===s) continue;
      try{
        e.r.media.mediaText=s?'(max-width:'+(e.n+s)+'px) and (min-width:0px)':'(max-width:'+e.n+'px)';
        e.s=s;
      }catch(x){}
    }
    lastS=s; lastSheets=n;
  }
  function soon(){ apply(); clearTimeout(timer); timer=setTimeout(apply,300); }
  /* One line to read on a device, from Safari's Web Inspector or chrome://inspect: the four insets
     the page was actually given, the room that leaves, and how many rules were moved. */
  window.rcSafeArea=function(){
    var i=read()||{top:0,right:0,bottom:0,left:0}, n=0;
    for(var k=0;k<known.length;k++) if(known[k].s) n++;
    return {top:i.top,right:i.right,bottom:i.bottom,left:i.left,viewport:window.innerWidth,
            usable:window.innerWidth-i.left-i.right,rulesFound:known.length,rulesShifted:n};
  };
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',apply);
  else apply();
  window.addEventListener('load',apply);
  window.addEventListener('pageshow',apply);
  window.addEventListener('resize',soon);
  window.addEventListener('orientationchange',soon);
  try{ if(screen.orientation&&screen.orientation.addEventListener) screen.orientation.addEventListener('change',soon); }catch(e){}
  /* The NCLEX engine injects its own stylesheet the first time it opens, long after load. */
  try{ new MutationObserver(apply).observe(document.head,{childList:true}); }catch(e){}
})();
</script>`;
if (/[^\x00-\x7f]/.test(BLOCK + SCRIPT)) { console.error('FAIL: the safe-area block contains a non-ASCII character'); process.exit(1); }
{
  /* The script must parse. It is the first JavaScript this file has ever written into the page,
     and a syntax error here is an app with no layout fix and a console error on every launch. */
  const body = SCRIPT.replace(/^<script[^>]*>/, '').replace(/<\/script>$/, '');
  try { new Function(body); } catch (e) { console.error('FAIL: the safe-area script does not parse: ' + e.message); process.exit(1); }
}

/* NOT `</head>`: there are two, and the second is inside a JS string array that builds the
   printable report document. Anchor on the real one, which is the only one followed by a newline
   and <body>. */
const ANCHOR = '</style></head>\n<body>';
const n = s.split(ANCHOR).length - 1;
if (n !== 1) { console.error(`expected exactly 1 head-close anchor, found ${n}`); process.exit(1); }

const before = s.length;
/* Declared, because it is an INTRA-LINE edit: the shipped `</style></head>` are on one line and
   the block goes between them, so the line itself changes even though nothing is lost. */
RC.step('the safe-area stylesheet and script before </head>', ANCHOR, '</style>\n' + BLOCK + '\n' + SCRIPT + '\n</head>\n<body>');
s = s.replace(ANCHOR, '</style>\n' + BLOCK + '\n' + SCRIPT + '\n</head>\n<body>');
RC.assert(RC_BEFORE, s);
fs.writeFileSync(FILE, s);

/* capacitor.config.json lives in the Capacitor project, not in this tree, so it cannot be patched
   from here. Say so rather than leaving half the fix implied. */
console.log('--- add_safe_area.js ---');
for (const [what] of EXPECT) console.log(`  ok    ${what}`);
console.log(`  inset rules and the threshold-shifting script appended before </head>`);
console.log(SW_QUERY ? `  wide-and-short tier restated with insets: ${SW_QUERY}` : '  (this tree has no rc-short-wide tier -- nothing to restate)');
console.log(HINT_FIXED ? '  viewer hint: the tree\'s own rule clears the bottom bar and carries the inset -- not restated'
                       : '  viewer hint: the UNFIXED rule (96px), restated with the inset exactly as before. Below 600px it sits\n' +
                         '               on the bar\'s row of dots, and verify_safe_area.js fails on it -- fix_viewer_hint.js');
console.log(`index.html: ${before} -> ${s.length} bytes (+${s.length - before})`);
console.log('');
if (PLATFORM !== 'android') {
  console.log('  NOTE (iOS): this is half the fix. capacitor.config.json must also set');
  console.log('        "ios": { "contentInset": "never" }  -- with "always" UIKit adds an inset the');
  console.log('        page now provides itself, and leaves the first paint scrolled under it.');
  console.log('        MEASURED on an iPhone 17 Pro Max simulator, iOS 26.5: with "never" the page');
  console.log('        reports .app padding-top 62px and .nav bottom 48px.');
}
if (PLATFORM !== 'ios') {
  console.log('  NOTE (Android): this is half the fix there too, and the other half is NOT the same');
  console.log('        key. Targeting API 35+ makes edge-to-edge mandatory, so the WebView draws');
  console.log('        under the status and navigation bars -- but Android WebView only populates');
  console.log('        env(safe-area-inset-*) when the activity opts into display-cutout layout AND');
  console.log('        viewport-fit=cover is set. The app sets viewport-fit=cover; the activity side');
  console.log('        is a Capacitor/Gradle setting, and the exact name and version have NOT been');
  console.log('        verified from a container -- there is no Android SDK here. See');
  console.log('        native/ANDROID-RUNBOOK.md section 3a -- it is version-dependent and the');
  console.log('        answer differs between Capacitor 7 and 8; check `npm ls @capacitor/android`');
  console.log('        for an android.adjustMarginsForEdgeToEdge option and try "auto" first.');
  console.log('        Two-line diagnostic on the device, in chrome://inspect:');
  console.log("          document.getElementById('rc-safe-area') !== null");
  console.log("          getComputedStyle(document.querySelector('.app')).paddingTop");
  console.log('        The first says this patcher ran; the second says whether env() resolved to');
  console.log('        anything. 0px with the header under the status bar is the activity side.');
}
