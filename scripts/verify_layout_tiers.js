#!/usr/bin/env node
/* verify_layout_tiers.js <site-root> [--before <unpatched-root>]
 *
 * The regression guard for scripts/lower_layout_breakpoints.js: the large-screen layout starts at
 * 600px and its wide tier at 900px, so that an unfolded iPhone Duo (about 669pt wide in portrait,
 * 951 in landscape) gets a layout instead of a phone column with dead space beside it.
 *
 * RUN IT AGAINST THE PRE-FIX TREE AND IT FAILS: at 669 the container is 468 with 101px of nothing
 * on each side, and at 951 it is 680 with 135. Thirteen of checks 1-8 fail on v150.
 *
 * WHAT IT CHECKS, AND WHY EACH ONE IS HERE
 *
 *   1  THE TIERS, at the widths either side of each boundary -- 599/600 and 899/900 -- and at the
 *      two widths the change exists for, 669 and 951. A media query that does not match produces
 *      no error anywhere, so "the rule is in the file" is not evidence that it applies.
 *   2  THE CARDS REFLOW. A wider container with the same two columns is the naive version of this
 *      change and it is worse than what it replaces: at 669 the library must be THREE cards
 *      across, and at 951 FOUR.
 *   3  THE READING COLUMN DOES NOT WIDEN. 520px, on a condition page, at every new width. The
 *      whole point of Level 1 was that the container widens and the prose does not.
 *   4  THE RAIL DID NOT COME DOWN WITH THE CONTAINER. The condition page's side rail is keyed to
 *      its own 1024px query. Lowering the container tier to 900 must leave a condition at 951 as
 *      a single 520px column, and still give it the rail at 1024. This is a coupling nobody would
 *      see in a diff: both rules say `.app[data-view="detail"]`.
 *   5  NOTHING OVERFLOWS SIDEWAYS, on four screens at each new width.
 *   6  A FOLD IN THE MIDDLE OF A SESSION. Closed (466) -> open (669) -> turned (951) -> back. The
 *      container follows at every step, the reader is still on the same condition, and the mode
 *      toggle's sliding thumb is still under its button -- that thumb is positioned by script and
 *      was found unwired from `resize` the last time anyone tested a resize (large-screen-plan.md).
 *   7  WITH --before: NOTHING OUTSIDE THE TWO BANDS MOVED. Every element of every screen is in the
 *      same place, to the pixel, at 320 / 375 / 390 / 430 / 599 (phones), at 720 / 834 / 899 (the
 *      680 tier as shipped) and at 1024 / 1180 / 1366 (the 880 tier, the rail and the two panes).
 *      That is the check that lets a reviewer believe this is safe for everyone who is not holding
 *      a foldable. It is reported as SKIP without a second tree, never as a pass.
 *   8  ...and the comparison CAN see a difference: at 669 and 951 the two trees must NOT match.
 *      A comparison that reports "identical" for everything is a comparison of nothing.
 *   9  Zero page errors.
 *
 * AND, SINCE v152, THE WIDE-AND-SHORT TIER (scripts/add_short_wide_rail.js). An iPhone Duo opened
 * like a book is about 951 x 669, and with the tab bar along the bottom the library showed no
 * complete condition card there. In a window 900-1023 wide and 500-720 tall the bar becomes the
 * side rail and the library drops its logo block. Checked here:
 *
 *   10  THE BOX, on nine window shapes: three inside it and six just outside, one pixel past each
 *       edge. The physician chose "Duo-shaped windows only", so the edges ARE the feature: an
 *       iPhone on its side (956 x 440) and a tall window of the same width (951 x 951) must be
 *       exactly as they were.
 *   11  WHAT IT IS FOR, measured and not inferred from the rules: at 951 x 669 at least three
 *       condition cards are completely visible, clear of the rail, where v151 shows none.
 *   12  THE RAIL IS LEVEL 2's RAIL. Its rules are copied out of the 1180px stylesheet by the
 *       patcher, and a copy is only the same until one side changes -- so the two rails' computed
 *       styles are compared directly.
 *   13  The content clears the rail, a condition is still a 520px column, nothing overflows.
 *   14  THE SCREENS WITH NO TAB BAR GET THE RAIL'S 200px BACK. The quiz, a gallery and the review
 *       session hide the bar, and the gutter is reserved on <body>, which cannot tell. The first
 *       build of the tier left them with an empty gutter and their content 100px off-centre --
 *       found in the first real screenshots, not by any check. So: on EVERY screen where the bar
 *       is hidden, whichever those are, the content must sit centred in the window; and a gallery
 *       must be four pages across, not three. Asserting the outcome rather than the list of views
 *       is what makes a fourth immersive view fail here instead of shipping with a gutter.
 *   15  ...AND WHERE THE BAR IS LEVEL 2's SIDEBAR (added with v153). Level 2 had the same empty
 *       band on those screens from v146: on an iPad in landscape the quiz sat 523px from the left
 *       and 323 from the right. fix_l2_immersive_gutter.js removed it, and this is check 14's
 *       outcome at four large windows -- with one more assertion beside it, that a screen which
 *       DOES show the sidebar still starts clear of it, so the rule cannot have leaked.
 *   The fold check (6) now passes THROUGH the tier: bar, bar, rail, bar, bar, with the stack intact.
 *   And the before/after comparison (7-8) works out for itself what should have moved, from which
 *   of the three changes each tree carries, so it is right against v150, v151 and v152. The third
 *   is expected PER SCREEN, not per window: from 1180px it moves the screens with no tab bar and
 *   nothing else, so a condition page that moved there is still reported as a stray.
 *
 * CALIBRATED 2026-12-01, each row measured with this file as it stands (55 checks):
 *
 *   v150  neither change                               28 fail -- the 13 above and 15 of the tier's
 *   v151  the breakpoints, no tier                     14 fail -- the tier's (the bar is still along
 *                                                                 the bottom at 951 x 669)
 *   v152 with check 14's one rule taken out             2 fail -- a gallery three across, and the
 *         (the tier's first build)                                quiz, gallery and review off-centre
 *   v152                                                0 fail
 *
 * The third row is the one that matters most: check 14 was written AFTER the defect was seen in a
 * screenshot, so it had never been watched failing until the rule was removed from a copy to make it.
 *
 * Harness traps already handled, as in verify_large_screen.js: the disclaimer is dismissed, the
 * login wall is stepped around with a seeded session, motion is reduced and each view is given
 * time to settle, `library` is left out of the pixel comparison because its lazy images race, and
 * the ports are checked before anything is served on them.
 */
'use strict';
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');

const HERE = __dirname;
const ROOT = process.argv[2];
if (!ROOT) { console.error('usage: verify_layout_tiers.js <site-root> [--before <unpatched-root>]'); process.exit(2); }
const bAt = process.argv.indexOf('--before');
const BEFORE = bAt > -1 ? process.argv[bAt + 1] : null;
/* Which of the three layout changes a tree carries, read off its stylesheet. The before/after
   comparison uses this to work out what SHOULD differ, so the same command is right whether the
   older tree is v150 (none), v151 (the tiers), v152 (the tiers and the box) or v153 (all three). */
const features = root => {
  const h = require('fs').readFileSync(path.join(root, 'index.html'), 'utf8');
  const q = (h.match(/<style id="rc-short-wide">[\s\S]*?\n(@media [^{\n]+)\{/) || [])[1] || null;
  const n = k => q ? Number((q.match(new RegExp('\\(' + k + ':([\\d.]+)px\\)')) || [])[1]) : NaN;
  /* Level 2's own width, and the views on which the app hides its tab bar -- both from the tree. */
  const l2 = (h.match(/<style id="rc-large-screen-l2">[\s\S]*?\n@media \(min-width:(\d+)px\)\{/) || [])[1];
  const im = (h.match(/IMMERSIVE=\[([^\]]*)\]/) || [])[1] || '';
  return { tiers: /@media \(min-width:600px\)/.test(h),
           box: q ? { w0: n('min-width'), w1: n('max-width'), h0: n('min-height'), h1: n('max-height'), query: q.trim() } : null,
           l2min: l2 ? Number(l2) : null,
           l2imm: h.includes('<style id="rc-l2-immersive">'),
           immersive: im.split(',').map(x => x.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean) };
};
const FEAT = features(ROOT), FEAT_B = BEFORE ? features(BEFORE) : null;
const inBox = (f, W, H) => !!(f && f.box && W >= f.box.w0 && W <= f.box.w1 && H >= f.box.h0 && H <= f.box.h1);
const inBand = W => (W >= 600 && W < 720) || (W >= 900 && W < 1024);

let pw;
try { pw = require(path.join(HERE, 'lib', 'pw.js')); } catch (e) { console.error(e.message); process.exit(2); }
let chromium;
try { ({ chromium } = pw.load()); } catch (e) { console.error(e.message); process.exit(2); }
const { seedAuth } = require(path.join(HERE, 'rc_test_auth.js'));

const PORT = 8991, PORT_B = 8992;

/* width -> what the layout must be there. cards = columns of the library grid. */
const TIERS = [
  [599,  { app: 468, nav: 440, cards: 2, note: 'the last phone width' }],
  [600,  { app: 600, nav: 560, cards: 2, note: 'the first width of the tier: fluid, edge to edge' }],
  [669,  { app: 669, nav: 560, cards: 3, note: 'iPhone Duo, open, portrait' }],
  [720,  { app: 680, nav: 560, cards: 3, note: 'the 680 cap, where the tier used to begin' }],
  [899,  { app: 680, nav: 560, cards: 3, note: 'the last width of the 680 tier' }],
  [900,  { app: 880, nav: 560, cards: 4, note: 'the first width an 880 container fits in' }],
  [951,  { app: 880, nav: 560, cards: 4, note: 'a 951px window that is TALL -- the unfolded Duo is 951 x 669 and has its own tier, below' }],
  [1024, { app: 880, nav: 560, cards: 4, note: 'unchanged: iPad 13-inch portrait' }],
];
/* Window shapes for the before/after comparison. Tall ones first (the tiers are about width), then
   the short ones round the wide-and-short box. Which of them should differ is computed, not listed. */
const SHAPES = [[320, 951], [375, 951], [390, 951], [430, 951], [599, 951], [669, 951], [720, 951], [834, 951], [899, 951],
                [951, 951], [1024, 951], [1180, 951], [1366, 951],
                [951, 669], [900, 500], [1023, 720], [956, 440], [899, 669], [1024, 669]];
/* The box, from outside: one pixel past each edge, and the two real devices it must not touch. */
const BOX_SHAPES = [
  [951, 669,  'iPhone Duo, open'],
  [900, 500,  'the smallest window in the box'],
  [1023, 720, 'the largest'],
  [951, 951,  'the same width, tall'],
  [956, 440,  'an iPhone 17 Pro Max on its side'],
  [899, 669,  'one pixel too narrow'],
  [1024, 669, 'one pixel too wide -- the condition page has a rail of its own from here'],
  [951, 721,  'one pixel too tall'],
  [951, 499,  'one pixel too short'],
];
const VIEWS = ['detail', 'quiz', 'gallery', 'galleries', 'rx', 'rxdrug', 'calc', 'calcone', 'res', 'resspec', 'clinupd', 'or', 'about', 'account', 'terms', 'privacy', 'review'];
/* Level 2's width: the sidebar. The first is swept over every view; the rest over the views that
   hide the bar there, which is what the sweep is for finding. */
const L2_SHAPES = [
  [1366, 1024, 'iPad 13-inch, landscape'],
  [1210, 834,  'iPad Pro 11-inch, landscape'],
  [1180, 820,  'iPad Air 11-inch, landscape -- the first width with a sidebar'],
  [1440, 900,  'a laptop'],
];

function portFree(port) {
  return new Promise(res => {
    const req = http.get({ host: '127.0.0.1', port, path: '/', timeout: 1500 }, r => { r.resume(); res(false); });
    req.on('error', () => res(true));
    req.on('timeout', () => { req.destroy(); res(true); });
  });
}
function waitFor(port) {
  return new Promise((res, rej) => {
    let tries = 0;
    const tick = () => {
      http.get({ host: '127.0.0.1', port, path: '/' }, r => { r.resume(); res(); })
        .on('error', () => (++tries > 80 ? rej(new Error('sim did not start')) : setTimeout(tick, 150)));
    };
    tick();
  });
}
const serve = (root, port) => spawn(process.execPath, [path.join(HERE, 'netlifysim.js'), root, String(port)], { stdio: 'ignore' });

async function show(page, view) {
  if (view === 'rxdrug') {
    await page.evaluate(() => root('rx')); await page.waitForTimeout(250);
    await page.evaluate(() => { const c = document.querySelector('#screen .rxcard'); if (c) c.click(); });
  } else if (view === 'detail' || view === 'quiz' || view === 'gallery') {
    await page.evaluate(v => { root('library'); go('detail', 'dvt'); if (v !== 'detail') go(v, 'dvt'); }, view);
  } else if (view === 'resspec') {
    await page.evaluate(() => { root('res'); go('resspec', 'em'); });
  } else if (view === 'calcone') {
    await page.evaluate(() => { root('calc'); go('calcone', 'bmi'); });
  } else if (view === 'library' || view === 'rx' || view === 'calc' || view === 'res' || view === 'or') {
    await page.evaluate(v => root(v), view);
  } else {
    await page.evaluate(v => { root('library'); go(v); }, view);
  }
  await page.waitForTimeout(650);
}
/* Every box under .app and the tab bar: position and size. The same layout gives the same string.

   THE LIBRARY IS LEFT OUT WHEREVER IT APPEARS, which from 1180px includes the left pane of a
   condition page. Its cards race their own entrance and lazy images, and a CONTROL RUN -- the same
   tree served twice and compared with itself -- reports that pane as differing every time
   (DIV.card 308x138 against 299x134, a card caught mid-transition), while the right pane is
   identical. Measured 2026-12-01, twice at 1180 and twice at 1366. So a difference there is the
   harness, and comparing it would fail a correct build at random. The library has its own checks
   above (container, tab bar, columns); what is compared here is everything else. */
const GEOM = `(function(){
  const g=[];
  const lib=document.querySelector('#screen #q') ? document.getElementById('screen') : null;
  document.querySelectorAll('.app *, .nav').forEach(e=>{
    if(lib && lib.contains(e)) return;
    const r=e.getBoundingClientRect();
    g.push(Math.round(r.x)+','+Math.round(r.y)+','+Math.round(r.width)+','+Math.round(r.height));});
  return g.join('|');
})()`;

/* The geometry once it has STOPPED MOVING: read until three consecutive reads agree. A fixed wait
   is right until the machine is busy -- the comparison runs several widths at once, and with a
   flat 650ms seven screens "differed" between two trees that are the same at those widths, because
   one page had finished loading a thumbnail and the other had not. A wait that is long enough on
   an idle machine is a wait that is too short on a loaded one. */
async function settled(page) {
  /* Network first: an image still in flight is a layout change that has not happened yet, and a
     page can sit perfectly still for half a second while one loads. Three agreeing reads were not
     enough on their own -- detail@1024 "differed" in the full run and was identical three times
     out of three when run alone, against itself and against the other tree. */
  await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
  let last = await page.evaluate(GEOM), same = 0;
  for (let i = 0; i < 40 && same < 3; i++) {
    await page.waitForTimeout(160);
    const now = await page.evaluate(GEOM);
    if (now === last) same++; else { same = 0; last = now; }
  }
  return last;
}

let pass = 0, fail = 0, skip = 0;
const ok = (good, what, detail) => {
  if (good === null) { skip++; console.log(`  skip ${what}${detail ? '   ' + detail : ''}`); return; }
  if (good) pass++; else fail++;
  console.log(`  ${good ? 'ok  ' : 'FAIL'} ${what}${detail ? '   ' + detail : ''}`);
};

(async () => {
  for (const [p, name] of [[PORT, 'main'], ...(BEFORE ? [[PORT_B, 'before']] : [])]) {
    if (!(await portFree(p))) { console.error(`port ${p} is already serving something (${name})`); process.exit(2); }
  }
  const sims = [serve(ROOT, PORT)];
  if (BEFORE) sims.push(serve(BEFORE, PORT_B));
  let browser;
  const allErrs = [];
  const openApp = async (port, width, height) => {
    const ctx = await browser.newContext({ viewport: { width, height: height || 951 }, reducedMotion: 'reduce' });
    await seedAuth(ctx);
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', e => errs.push(String(e)));
    await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'networkidle' });
    await page.evaluate(() => { const g = document.getElementById('rc-gate-ok'); if (g) g.click(); });
    await page.waitForFunction(() => typeof go === 'function' && typeof byId === 'object' && Object.keys(byId).length > 100, null, { timeout: 30000 });
    await page.waitForTimeout(350);
    return { ctx, page, errs };
  };

  console.log('--- verify_layout_tiers.js ---');
  console.log(`  ${ROOT}${BEFORE ? '\n  before: ' + BEFORE : ''}\n`);
  try {
    await waitFor(PORT); if (BEFORE) await waitFor(PORT_B);
    browser = await chromium.launch({ executablePath: pw.CHROME, args: ['--no-sandbox'] });

    /* ---- 1-5 ---------------------------------------------------------------------------------- */
    for (const [W, want] of TIERS) {
      const { ctx, page, errs } = await openApp(PORT, W);
      await show(page, 'library');
      const lib = await page.evaluate(() => ({
        app: Math.round(document.querySelector('.app').getBoundingClientRect().width),
        nav: Math.round(document.querySelector('.nav').getBoundingClientRect().width),
        cards: getComputedStyle(document.querySelector('.grid')).gridTemplateColumns.split(' ').length,
        sw: document.documentElement.scrollWidth, iw: innerWidth }));
      ok(lib.app === want.app && lib.nav === want.nav, `${W}px: container ${want.app}, tab bar ${want.nav}`,
         `.app ${lib.app}  .nav ${lib.nav}   (${want.note})`);
      ok(lib.cards === want.cards, `${W}px: the library is ${want.cards} cards across`, `${lib.cards}`);
      let over = lib.sw > lib.iw + 0.5 ? [`library ${lib.sw}/${lib.iw}`] : [];

      await show(page, 'detail');
      const d = await page.evaluate(() => { const a = document.querySelector('.app').getBoundingClientRect(), m = document.querySelector('.d-main'),
        p = document.querySelector('#screen .pad') || document.querySelector('.pad'), rail = document.querySelector('.d-rail');
        return { app: Math.round(a.width), left: Math.round(a.left), main: m ? Math.round(m.getBoundingClientRect().width) : null,
                 padGrid: p ? getComputedStyle(p).display === 'grid' : false,
                 railBeside: !!(rail && m && rail.getBoundingClientRect().left >= m.getBoundingClientRect().right - 1),
                 sw: document.documentElement.scrollWidth, iw: innerWidth }; });
      if (d.sw > d.iw + 0.5) over.push(`detail ${d.sw}/${d.iw}`);
      if (W >= 600 && W < 1024) {
        ok(d.app === 520 && !d.railBeside, `${W}px: a condition is one 520px reading column, no rail`,
           `.app ${d.app}, ${d.left}px margin, rail beside the text: ${d.railBeside}`);
      } else if (W >= 1024) {
        ok(d.app === 880 && d.railBeside, `${W}px: a condition has its side rail`, `.app ${d.app}, rail beside the text: ${d.railBeside}`);
      } else {
        ok(d.app === 468 && !d.railBeside, `${W}px: a condition is the phone column`, `.app ${d.app}`);
      }
      for (const v of ['gallery', 'rx']) {
        await show(page, v);
        const o = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
        if (o[0] > o[1] + 0.5) over.push(`${v} ${o.join('/')}`);
      }
      ok(over.length === 0, `${W}px: nothing overflows sideways`, over.join(', '));
      if (W === 669 || W === 951) {
        await show(page, 'gallery');
        const gg = await page.evaluate(() => getComputedStyle(document.querySelector('.ggrid')).gridTemplateColumns.split(' ').length);
        await show(page, 'rx');
        const rg = await page.evaluate(() => getComputedStyle(document.querySelector('.rxgrid')).gridTemplateColumns.split(' ').length);
        const n = W === 669 ? 3 : 4;
        ok(gg >= n && rg >= n, `${W}px: gallery and drug grids are ${n} across`, `.ggrid ${gg}, .rxgrid ${rg}`);
      }
      allErrs.push(...errs.map(e => `${W}: ${e}`));
      await ctx.close();
    }

    /* ---- 6: a fold in the middle of a session -------------------------------------------------- */
    {
      const { ctx, page, errs } = await openApp(PORT, 466, 678);
      await show(page, 'detail');
      const read = () => page.evaluate(() => {
        const t = document.querySelector('.toggle[data-toggle]');
        let thumb = null;
        if (t) { const mode = document.documentElement.getAttribute('data-mode') || 'nursing';
          const cls = mode === 'nursing' ? 'n' : mode === 'medical' ? 'm' : 'r';
          const b = t.querySelector('button.' + cls), th = t.querySelector('.thumb');
          if (b && th) thumb = Math.abs(b.offsetLeft - (parseFloat(th.style.left) || 0)) <= 1 && Math.abs(b.offsetWidth - (parseFloat(th.style.width) || 0)) <= 1; }
        return { app: Math.round(document.querySelector('.app').getBoundingClientRect().width),
                 top: stack[stack.length - 1].v + ':' + stack[stack.length - 1].id, depth: stack.length, thumb,
                 nav: getComputedStyle(document.querySelector('.nav')).flexDirection,
                 sw: document.documentElement.scrollWidth, iw: innerWidth }; });
      const steps = [[466, 678, 466, 'closed'], [669, 951, 520, 'open, upright'], [951, 669, 520, 'open, as it unfolds'], [669, 951, 520, 'open, upright again'], [466, 678, 466, 'closed again']];
      const first = await read();
      const trail = [];
      let good = true;
      for (const [w, h, wantApp, label] of steps) {
        await page.setViewportSize({ width: w, height: h });
        await page.waitForTimeout(650);
        const m = await read();
        /* The bar must be a rail exactly while the window is in the box, and a bar again the
           moment it leaves -- nothing here is script, so nothing can be left behind, and this is
           the assertion that says so. */
        const wantNav = inBox(FEAT, w, h) ? 'column' : 'row';
        const stepOk = m.app === wantApp && m.top === first.top && m.depth === first.depth && m.thumb !== false && m.sw <= m.iw + 0.5 && m.nav === wantNav;
        if (!stepOk) good = false;
        trail.push(`${label} ${m.app}/${m.nav === 'column' ? 'rail' : 'bar'}${stepOk ? '' : ' <- ' + JSON.stringify(m)}`);
      }
      ok(good, 'a fold mid-session: the layout follows, the page and the stack do not change', trail.join(' -> '));
      /* and a list screen across the same fold: the cards must re-flow both ways */
      await show(page, 'library');
      const cols = [];
      for (const [w, h] of [[466, 678], [669, 951], [951, 669], [466, 678]]) {
        await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(500);
        cols.push(await page.evaluate(() => getComputedStyle(document.querySelector('.grid')).gridTemplateColumns.split(' ').length));
      }
      /* Open as it unfolds: three across beside the rail (v152), four across with no rail (v151). */
      const wantCols = inBox(FEAT, 951, 669) ? '2,3,3,2' : '2,3,4,2';
      ok(cols.join(',') === wantCols, `a fold mid-session: the library goes ${wantCols.split(',').join(' -> ')} cards across`, cols.join(','));
      allErrs.push(...errs.map(e => `fold: ${e}`));
      await ctx.close();
    }

    /* ---- 10-13: the wide-and-short tier --------------------------------------------------------- */
    {
      ok(!!FEAT.box, 'the wide-and-short tier is installed', FEAT.box ? FEAT.box.query : 'no rc-short-wide stylesheet in this tree');
      const libState = page => page.evaluate(() => {
        const n = document.querySelector('.nav'), nr = n.getBoundingClientRect(), a = document.querySelector('.app').getBoundingClientRect();
        const hero = document.querySelector('#screen .hero'), pad = document.querySelector('#screen .pad');
        const cards = [...document.querySelectorAll('#screen .card')];
        const clear = r => !(nr.top < r.bottom && nr.bottom > r.top && nr.left < r.right && nr.right > r.left);
        const full = cards.filter(e => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && clear(r); }).length;
        const cs = getComputedStyle(n), b = n.querySelector('button'), bs = b ? getComputedStyle(b) : null;
        return { dir: cs.flexDirection, navL: Math.round(nr.left), navR: Math.round(nr.right), navH: Math.round(nr.height),
                 appL: Math.round(a.left), appW: Math.round(a.width), hero: hero ? getComputedStyle(hero).display : null,
                 padB: pad ? getComputedStyle(pad).paddingBottom : null, full,
                 first: cards[0] ? Math.round(cards[0].getBoundingClientRect().top) : null,
                 rail: [cs.width, cs.flexDirection, cs.gap, cs.padding, cs.borderRadius, bs && bs.padding, bs && bs.fontSize, bs && bs.flexDirection, bs && bs.gap].join(' | '),
                 sw: document.documentElement.scrollWidth, iw: innerWidth }; });

      /* 10: the box */
      for (const [W, H, note] of BOX_SHAPES) {
        const { ctx, page, errs } = await openApp(PORT, W, H);
        await show(page, 'library');
        const m = await libState(page);
        const want = inBox(FEAT, W, H);
        const isRail = m.dir === 'column' && m.hero === 'none' && m.padB === '40px' && m.appL >= 200;
        const isBar = m.dir === 'row' && m.hero !== 'none' && m.padB === '112px';
        ok(FEAT.box ? (want ? isRail : isBar) : false,
           `${W} x ${H}: ${FEAT.box ? (want ? 'side rail, no logo block' : 'unchanged -- tab bar along the bottom') : 'tier missing'}`,
           `${m.dir === 'column' ? 'rail' : 'bar'}, logo ${m.hero}, .pad ${m.padB}   (${note})`);
        allErrs.push(...errs.map(e => `${W}x${H}: ${e}`));
        await ctx.close();
      }

      /* 11-13: the shape it exists for */
      {
        const { ctx, page, errs } = await openApp(PORT, 951, 669);
        await show(page, 'library');
        const m = await libState(page);
        ok(m.full >= 3, '951 x 669: at least three condition cards are completely visible', `${m.full} (the first starts at ${m.first}px of 669)`);
        ok(m.dir === 'column' && m.appL >= m.navR + 8 && m.sw <= m.iw + 0.5, '951 x 669: the content clears the rail and nothing overflows',
           `rail ${m.navL}..${m.navR}, content from ${m.appL}, ${m.appW} wide, ${m.sw}/${m.iw}`);
        await show(page, 'detail');
        const d = await page.evaluate(() => { const a = document.querySelector('.app').getBoundingClientRect(), n = document.querySelector('.nav').getBoundingClientRect();
          return { w: Math.round(a.width), l: Math.round(a.left), navR: Math.round(n.right), sw: document.documentElement.scrollWidth, iw: innerWidth }; });
        ok(d.w === 520 && d.l >= d.navR + 8 && d.sw <= d.iw + 0.5, '951 x 669: a condition is still a 520px reading column, clear of the rail',
           `.app ${d.w} from ${d.l}, rail ends at ${d.navR}`);
        /* 12: against the rail Level 2 builds at 1180px */
        const big = await openApp(PORT, 1366, 900);
        await show(big.page, 'library');
        const l2 = await libState(big.page);
        ok(m.rail === l2.rail && m.navH === l2.navH, '951 x 669: the rail is the same rail an iPad gets',
           m.rail === l2.rail ? `${m.navH}px tall, ${m.rail.split(' | ')[0]} wide` : `${m.rail}   vs   ${l2.rail}`);
        /* 14: every screen that hides the bar */
        const offCentre = [], seen = [];
        for (const v of [...new Set(['quiz', 'gallery', 'review'].concat(VIEWS))]) {
          await show(page, v);
          const g = await page.evaluate(() => { const n = document.querySelector('.nav'), a = document.querySelector('.app').getBoundingClientRect();
            const gg = document.querySelector('.ggrid');
            return { hidden: getComputedStyle(n).display === 'none', l: Math.round(a.left), r: Math.round(innerWidth - a.right), w: Math.round(a.width),
                     gg: gg ? getComputedStyle(gg).gridTemplateColumns.split(' ').length : null, sw: document.documentElement.scrollWidth, iw: innerWidth }; });
          if (!g.hidden) continue;
          if (!seen.includes(v)) seen.push(v);
          if (Math.abs(g.l - g.r) > 1 || g.l < 0 || g.sw > g.iw + 0.5) offCentre.push(`${v}: ${g.l}px left, ${g.r}px right`);
          if (v === 'gallery') ok(g.gg >= 4, '951 x 669: a gallery is four pages across', `.ggrid ${g.gg}, container ${g.w}px`);
        }
        ok(seen.length >= 3 && offCentre.length === 0, '951 x 669: every screen with no tab bar is centred in the window, with no empty gutter',
           offCentre.length ? offCentre.join('; ') : `${seen.join(', ')}`);
        allErrs.push(...errs.map(e => `tier: ${e}`), ...big.errs.map(e => `tier/1366: ${e}`));
        await big.ctx.close(); await ctx.close();
      }
    }

    /* ---- 15: the same thing where the bar is Level 2's sidebar --------------------------------- */
    {
      const where = page => page.evaluate(() => { const n = document.querySelector('.nav'), a = document.querySelector('.app').getBoundingClientRect(), nr = n.getBoundingClientRect();
        return { hidden: getComputedStyle(n).display === 'none', l: Math.round(a.left), r: Math.round(innerWidth - a.right), w: Math.round(a.width),
                 navR: Math.round(nr.right), dir: getComputedStyle(n).flexDirection, sw: document.documentElement.scrollWidth, iw: innerWidth }; });
      let sweep = true;
      for (const [W, H, note] of L2_SHAPES) {
        const { ctx, page, errs } = await openApp(PORT, W, H);
        const offCentre = [], seen = [];
        for (const v of (sweep ? [...new Set(['quiz', 'gallery', 'review'].concat(VIEWS))] : ['quiz', 'gallery', 'review'])) {
          await show(page, v);
          const g = await where(page);
          if (!g.hidden) continue;
          if (!seen.includes(v)) seen.push(v);
          if (Math.abs(g.l - g.r) > 1 || g.l < 0 || g.sw > g.iw + 0.5) offCentre.push(`${v}: ${g.l}px left, ${g.r}px right`);
        }
        ok(seen.length >= 3 && offCentre.length === 0, `${W} x ${H}: every screen with no tab bar is centred in the window, with no empty band where the sidebar would be`,
           (offCentre.length ? offCentre.join('; ') : seen.join(', ')) + `   (${note})`);
        /* ...and a screen that DOES show the sidebar has not followed them into the gutter. */
        await show(page, 'detail');
        const d = await where(page);
        ok(!d.hidden && d.dir === 'column' && d.l >= d.navR + 8 && d.sw <= d.iw + 0.5, `${W} x ${H}: a condition still starts clear of the sidebar`,
           `sidebar ends at ${d.navR}, content from ${d.l}`);
        allErrs.push(...errs.map(e => `L2 ${W}x${H}: ${e}`));
        await ctx.close();
        sweep = false;
      }
    }

    /* ---- 7-8: against the unpatched tree ------------------------------------------------------- */
    if (!BEFORE) {
      ok(null, 'nothing moved except where the layout was changed', 'pass --before <older-root>');
      ok(null, 'the comparison can see a difference where it was', 'pass --before <older-root>');
    } else {
      /* WHAT SHOULD DIFFER, worked out from what each tree carries rather than listed by hand:
         the 600 and 900 tiers move every window whose WIDTH is in one of the two bands, at any
         height; the wide-and-short tier moves every window inside its box. Anything else that
         differs is a regression. */
      const shouldMove = (W, H) => (FEAT.tiers !== FEAT_B.tiers && inBand(W)) || (inBox(FEAT, W, H) !== inBox(FEAT_B, W, H));
      /* The third change is narrower than a window shape: from Level 2's width it moves the
         screens that hide the tab bar and NOTHING else, so it is expected per screen. A condition
         page that moved at 1366px would be a stray like any other. */
      const shouldMoveView = (W, v) => FEAT.l2imm !== FEAT_B.l2imm && !!FEAT.l2min && W >= FEAT.l2min && FEAT.immersive.includes(v);
      const partial = (W, H) => !shouldMove(W, H) && VIEWS.some(v => shouldMoveView(W, v));
      const stray = [], moved = [], silent = [];
      const one = async ([W, H]) => {
        const A = await openApp(PORT_B, W, H), B = await openApp(PORT, W, H);
        const expect = shouldMove(W, H);
        let nDiff = 0;
        const quiet = [];
        for (const v of VIEWS) {
          await show(A.page, v); await show(B.page, v);
          let ga = await settled(A.page), gb = await settled(B.page);
          /* A REAL difference is deterministic: it is there every time. A race is not. So a
             mismatch is re-shown and re-read, and only one that survives three readings counts.
             Without this the full run failed about one time in two on a different screen each
             time (detail@1366 and quiz@1180 once, detail@1024 another) while every one of those
             was identical when run alone. This does not hide a real change -- where the layout
             DID change, the screens still differ after the retries. */
          for (let t = 0; t < 2 && ga !== gb; t++) {
            await show(A.page, v); await show(B.page, v);
            ga = await settled(A.page); gb = await settled(B.page);
          }
          if (ga !== gb) {
            nDiff++;
            if (!expect && !shouldMoveView(W, v)) {
              const x = ga.split('|'), y = gb.split('|');
              let first = `${x.length} boxes vs ${y.length}`;
              for (let i = 0; i < Math.min(x.length, y.length); i++) if (x[i] !== y[i]) { first = `box ${i}: ${x[i]} vs ${y[i]}`; break; }
              stray.push(`${v}@${W}x${H} (${first})`);
            }
          } else if (!expect && shouldMoveView(W, v)) quiet.push(v);
        }
        if (expect) (nDiff ? moved : silent).push(`${W}x${H}: ${nDiff} of ${VIEWS.length}`);
        else if (partial(W, H)) (quiet.length ? silent : moved).push(quiet.length ? `${W}x${H}: ${quiet.join(', ')}` : `${W}x${H}: ${nDiff} of ${VIEWS.length}`);
        allErrs.push(...A.errs.map(e => `before@${W}x${H}: ${e}`), ...B.errs.map(e => `after@${W}x${H}: ${e}`));
        await A.ctx.close(); await B.ctx.close();
      };
      /* four shapes at a time; each owns its two contexts */
      let next = 0;
      await Promise.all(Array.from({ length: 4 }, async () => { for (;;) { const i = next++; if (i >= SHAPES.length) return; await one(SHAPES[i]); } }));
      stray.sort(); moved.sort(); silent.sort();
      const nPart = SHAPES.filter(([W, H]) => partial(W, H)).length;
      const nSame = SHAPES.filter(([W, H]) => !shouldMove(W, H)).length - nPart;
      const nKept = VIEWS.filter(v => !FEAT.immersive.includes(v)).length;
      ok(stray.length === 0, `nothing moved except where the layout was changed (${nSame + nPart} window shapes)`,
         stray.length ? `geometry differs: ${stray.slice(0, 8).join(', ')}`
                      : `${nSame} shapes x ${VIEWS.length} screens${nPart ? `, and ${nKept} of ${VIEWS.length} screens at ${nPart} more (the rest are the ones meant to move)` : ''}, pixel-identical`);
      if (moved.length + silent.length === 0) {
        ok(null, 'the comparison can see a difference where it was', 'the two trees carry the same layout changes -- nothing is expected to differ');
      } else {
        ok(silent.length === 0, 'the comparison can see a difference where it was',
           silent.length ? `NOTHING differs at ${silent.join('; ')}` : `screens that differ -- ${moved.join('; ')}`);
      }
    }
  } finally {
    if (browser) await browser.close();
    sims.forEach(s => s.kill());
  }

  ok(allErrs.length === 0, 'zero page errors', allErrs.slice(0, 3).join(' | '));
  console.log(`\n${pass} passed, ${fail} failed, ${skip} skipped`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
