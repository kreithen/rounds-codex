#!/usr/bin/env node
/* verify_layout_tiers.js <site-root> [--before <unpatched-root>]
 *
 * The regression guard for scripts/lower_layout_breakpoints.js: the large-screen layout starts at
 * 600px and its wide tier at 900px, so that an unfolded iPhone Duo (about 669pt wide in portrait,
 * 951 in landscape) gets a layout instead of a phone column with dead space beside it.
 *
 * RUN IT AGAINST THE PRE-FIX TREE AND IT FAILS: at 669 the container is 468 with 101px of nothing
 * on each side, and at 951 it is 680 with 135. Eleven of the checks below fail on v150.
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
  [951,  { app: 880, nav: 560, cards: 4, note: 'iPhone Duo, open, landscape' }],
  [1024, { app: 880, nav: 560, cards: 4, note: 'unchanged: iPad 13-inch portrait' }],
];
const SAME_WIDTHS = [320, 375, 390, 430, 599, 720, 834, 899, 1024, 1180, 1366];
const MOVED_WIDTHS = [669, 951];
const VIEWS = ['detail', 'quiz', 'gallery', 'galleries', 'rx', 'rxdrug', 'calc', 'calcone', 'res', 'resspec', 'clinupd', 'or', 'about', 'account', 'terms', 'privacy', 'review'];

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
                 sw: document.documentElement.scrollWidth, iw: innerWidth }; });
      const steps = [[466, 678, 466, 'closed'], [669, 951, 520, 'open, portrait'], [951, 669, 520, 'open, landscape'], [669, 951, 520, 'open, portrait again'], [466, 678, 466, 'closed again']];
      const first = await read();
      const trail = [];
      let good = true;
      for (const [w, h, wantApp, label] of steps) {
        await page.setViewportSize({ width: w, height: h });
        await page.waitForTimeout(650);
        const m = await read();
        const stepOk = m.app === wantApp && m.top === first.top && m.depth === first.depth && m.thumb !== false && m.sw <= m.iw + 0.5;
        if (!stepOk) good = false;
        trail.push(`${label} ${m.app}${stepOk ? '' : ' <- ' + JSON.stringify(m)}`);
      }
      ok(good, 'a fold mid-session: the layout follows, the page and the stack do not change', trail.join(' -> '));
      /* and a list screen across the same fold: the cards must re-flow both ways */
      await show(page, 'library');
      const cols = [];
      for (const [w, h] of [[466, 678], [669, 951], [951, 669], [466, 678]]) {
        await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(500);
        cols.push(await page.evaluate(() => getComputedStyle(document.querySelector('.grid')).gridTemplateColumns.split(' ').length));
      }
      ok(cols.join(',') === '2,3,4,2', 'a fold mid-session: the library goes 2 -> 3 -> 4 -> 2 cards across', cols.join(','));
      allErrs.push(...errs.map(e => `fold: ${e}`));
      await ctx.close();
    }

    /* ---- 7-8: against the unpatched tree ------------------------------------------------------- */
    if (!BEFORE) {
      ok(null, 'nothing outside the two bands moved', 'pass --before <unpatched-root>');
      ok(null, 'the comparison can see a difference at 669 and 951', 'pass --before <unpatched-root>');
    } else {
      const differ = [], same = [];
      const widths = SAME_WIDTHS.concat(MOVED_WIDTHS);
      const one = async W => {
        const A = await openApp(PORT_B, W), B = await openApp(PORT, W);
        let nDiff = 0;
        for (const v of VIEWS) {
          await show(A.page, v); await show(B.page, v);
          let ga = await settled(A.page), gb = await settled(B.page);
          /* A REAL difference is deterministic: it is there every time. A race is not. So a
             mismatch is re-shown and re-read, and only one that survives three readings counts.
             Without this the full run failed about one time in two on a different screen each
             time (detail@1366 and quiz@1180 once, detail@1024 another) while every one of those
             was identical when run alone. This does not hide a real change -- at 669 and 951, where
             the layout DID change, all 17 and 7 screens still differ after the retries. */
          for (let t = 0; t < 2 && ga !== gb; t++) {
            await show(A.page, v); await show(B.page, v);
            ga = await settled(A.page); gb = await settled(B.page);
          }
          if (ga !== gb) {
            nDiff++;
            if (SAME_WIDTHS.includes(W)) {
              const x = ga.split('|'), y = gb.split('|');
              let first = `${x.length} boxes vs ${y.length}`;
              for (let i = 0; i < Math.min(x.length, y.length); i++) if (x[i] !== y[i]) { first = `box ${i}: ${x[i]} vs ${y[i]}`; break; }
              differ.push(`${v}@${W} (${first})`);
            }
          }
        }
        if (MOVED_WIDTHS.includes(W)) same.push(`${W}: ${nDiff} of ${VIEWS.length} screens differ`);
        if (MOVED_WIDTHS.includes(W) && nDiff === 0) differ.push(`NOTHING differs at ${W}`);
        allErrs.push(...A.errs.map(e => `before@${W}: ${e}`), ...B.errs.map(e => `after@${W}: ${e}`));
        await A.ctx.close(); await B.ctx.close();
      };
      /* four widths at a time; each owns its two contexts */
      let next = 0;
      await Promise.all(Array.from({ length: 4 }, async () => { for (;;) { const i = next++; if (i >= widths.length) return; await one(widths[i]); } }));
      differ.sort(); same.sort();
      const moved = differ.filter(d => !d.startsWith('NOTHING'));
      ok(moved.length === 0, `nothing outside the two bands moved (${SAME_WIDTHS.join('/')})`,
         moved.length ? `geometry differs: ${moved.slice(0, 8).join(', ')}` : `${SAME_WIDTHS.length} widths x ${VIEWS.length} screens, pixel-identical`);
      ok(!differ.some(d => d.startsWith('NOTHING')), 'the comparison can see a difference at 669 and 951', same.join('; '));
    }
  } finally {
    if (browser) await browser.close();
    sims.forEach(s => s.kill());
  }

  ok(allErrs.length === 0, 'zero page errors', allErrs.slice(0, 3).join(' | '));
  console.log(`\n${pass} passed, ${fail} failed, ${skip} skipped`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
