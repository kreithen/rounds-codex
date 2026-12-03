#!/usr/bin/env node
/* verify_viewer_hint.js <tree-root> [--only <substring>] [--verbose]
 *
 * The guard for scripts/fix_viewer_hint.js. In the full-screen gallery viewer the hint pill
 * ("Double-tap to zoom . swipe to browse") must not sit on the bottom bar -- not on its row of
 * dots and not on its thumbnails -- and a touch that lands on the hint must reach the page.
 *
 * RUN IT AGAINST THE LIVE v153 TREE AND IT FAILS: 188 of 353 checks, in all sixteen windows, on a
 * tree that every other suite in this repo passes. On the fixed tree, 353 of 353. Against a
 * native payload built from v153 it fails 168 of 353 -- fourteen in each of the twelve phone-sized
 * windows and none in the four large ones, because from 600px a payload has a viewer tier of its
 * own that already kept the hint off its panel -- and against a payload built from the fixed tree
 * it passes 353 of 353. All four measured 2026-12-03 with the checks as they stand. A guard that
 * passes on the broken build is decoration; those numbers are why this one is not.
 *
 * WHY IT IS NOT ONE ASSERTION, though the report was one sentence ("the hint sits on the dots").
 * Each of these is a way the simple check passes on a build that is still wrong, and each was
 * MEASURED on the way to the fix rather than imagined:
 *
 *   THE BOTTOM INSET. `.vbot` carries env(safe-area-inset-bottom); the shipped `.zhint` did not.
 *     With 34px there (an iPhone running the site from its home screen) the dots move up to
 *     138..144px and the old hint at 96..138 no longer touches a single one -- it lies across the
 *     THUMBNAILS instead. "Hint and dots do not intersect" is TRUE on that broken build. So every
 *     window runs twice, with no inset and with 34px, and the hint is checked against the whole
 *     bar as well as the dots. A fix of a bare `bottom:132px` passes the first run and fails the
 *     second, which is the point of the second.
 *   THE CAPTION CHANGES. There are three, 224, 260 and 269px wide, and the app swaps them as the
 *     reader zooms. They are produced here by real double-taps, never typed into this file, so a
 *     reworded caption is measured as it ships.
 *   ONE LINE. The shipped pill was two lines on every phone (an auto width at left:50% is capped
 *     at half the window), which made it 42px tall instead of 28. Raised clear of the bar, a
 *     two-line pill covers 25-32px of the artwork on phones where a one-line pill covers 0-18.
 *   A TOUCH ON THE HINT. Its .hide is opacity alone, so the shipped hint swallowed every swipe,
 *     double-tap and tap that began on it, showing or faded, and that mattered little while it sat
 *     under the page. Above the bar it lies across the lower edge of the artwork.
 *
 * THE HARNESS IS CHECKED BEFORE THE PRODUCT, because each of these would otherwise read as a
 * clean pass on a broken build or as a failure of a good one. Every such line starts HARNESS:
 *   - the emulated inset must actually reach the page (read back through an element of our own);
 *   - the thumbnails must have loaded, or the bar is not its real height and the dots are not
 *     where a reader sees them;
 *   - a finger in the middle of the screen must be touching the viewer's page, not the medical
 *     disclaimer or anything else laid over it;
 *   - a control swipe there, nowhere near the hint, must turn the page. If that fails, touch is
 *     broken in the harness and nothing below it means anything;
 *   - a double-tap must ARRIVE as one. The viewer wants two touches under 300ms apart by its own
 *     clock, and on a busy machine two touches sent 60ms apart can arrive further apart than
 *     that. The page records when each touch reached it; a pair that came too slowly is sent
 *     again, and four slow pairs in a row is a failure of the harness, by name. Exercised with
 *     the CPU throttled: at 8x the suite still passes, at 30x it fails on these lines and says
 *     the machine is too busy, which is the right answer to give there.
 *
 * Touch is REAL touch over CDP (Input.dispatchTouchEvent). Chromium's mouse emulation ends a drag
 * with pointercancel and no pointerup, which measures a different code path -- see
 * verify_gallery_gestures.js. The insets are Emulation.setSafeAreaInsetsOverride, which resolves
 * env() for real -- see verify_safe_area.js.
 *
 * Any tree: the web clone or a native payload. Own sim on 8921. About a minute.
 */
'use strict';
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');

const HERE = __dirname;
const ROOT = process.argv[2];
if (!ROOT) { console.error('usage: verify_viewer_hint.js <tree-root> [--only <substring>] [--verbose]'); process.exit(2); }
const oAt = process.argv.indexOf('--only');
const ONLY = oAt > -1 ? process.argv[oAt + 1] : null;
const VERBOSE = process.argv.includes('--verbose');

let pw;
try { pw = require(path.join(HERE, 'lib', 'pw.js')); } catch (e) { console.error(e.message); process.exit(2); }
let chromium;
try { ({ chromium } = pw.load()); } catch (e) { console.error(e.message); process.exit(2); }
const { seedAuth } = require(path.join(HERE, 'rc_test_auth.js'));

const PORT = 8921;
const GALLERY = 'dvt';          // ten pages; the walk below starts on the fourth and turns three

/* Phones first: the four sizes the fix was specified against, the tightest common one (375x667,
   where the page is limited by HEIGHT and the bar already overlaps its lower edge), and the
   smallest phone still in use. Then two large windows, because the website's viewer has ONE
   arrangement at every width and had the same overlap on a desktop. */
const WINDOWS = [[360, 800], [375, 667], [375, 812], [393, 852], [440, 956], [320, 568], [768, 1024], [1280, 800]];
const INSETS = [0, 34];         // none, and an iPhone's home indicator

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

let pass = 0, fail = 0, resent = 0;
const failures = [];
const tally = (out, good, what, detail) => {
  if (good) pass++; else { fail++; failures.push(what + (detail ? '   ' + detail : '')); }
  if (!good || VERBOSE) out.push(`  ${good ? 'ok  ' : 'FAIL'} ${what}${detail ? '   ' + detail : ''}`);
};
const r1 = v => Math.round(v * 10) / 10;

(async () => {
  console.log('--- verify_viewer_hint.js ---');
  console.log(`  ${ROOT}`);
  if (!(await portFree(PORT))) { console.error(`port ${PORT} is already serving something`); process.exit(2); }
  const sim = spawn(process.execPath, [path.join(HERE, 'netlifysim.js'), ROOT, String(PORT)], { stdio: 'ignore' });
  let browser;
  const allErrs = [];

  async function run(W, H, inset) {
    const name = `${W}x${H}${inset ? `, ${inset}px bottom inset` : ''}`;
    const out = ['', name];
    let bad0 = 0;
    const ok = (good, what, detail) => { if (!good) bad0++; tally(out, good, `${name}: ${what}`, detail); };

    const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: W < 600 });
    await seedAuth(ctx);              // the web tree has a login wall; a payload has none and ignores this
    /* The page's own record of when each touch arrived -- see dtap() below for why it is needed.
       Capture phase on the document, so it runs before the viewer's handler in the same dispatch
       and sees every touch, whatever it landed on. */
    await ctx.addInitScript(() => { window.__rcDowns = []; document.addEventListener('pointerdown', () => { window.__rcDowns.push(Date.now()); }, true); });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', e => errs.push(String(e)));
    const cdp = await ctx.newCDPSession(page);
    const insets = { top: 0, right: 0, bottom: inset, left: 0 };
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle' });
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets });
    await page.evaluate(() => { const g = document.getElementById('rc-gate-ok'); if (g) g.click(); });
    await page.waitForFunction(() => typeof go === 'function' && typeof byId === 'object' && Object.keys(byId).length > 100, null, { timeout: 30000 });
    await page.waitForTimeout(350);
    await page.evaluate(id => { window.scrollTo(0, 0); root('library'); go('detail', id); go('gallery', id); openViewer(id, 3); }, GALLERY);
    await page.waitForFunction(() => { const t = [...document.querySelectorAll('#vstrip img')].slice(0, 4);
      return t.length > 0 && t.every(i => i.complete && i.naturalWidth > 0); }, null, { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(300);

    const state = () => page.evaluate(() => ({ i: gcur, zoom: gzoom, hidden: document.getElementById('vtop').classList.contains('hide'),
      text: (document.getElementById('zhint') || {}).textContent }));
    const show = async () => { await page.evaluate(() => gShow()); await page.waitForTimeout(380); };
    const faded = async () => { await page.waitForFunction(() => document.getElementById('vtop').classList.contains('hide'), null, { timeout: 7000 }); await page.waitForTimeout(420); };
    const swipe = async (x0, x1, y) => {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y }] });
      for (let k = 1; k <= 6; k++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + (x1 - x0) * k / 6, y }] }); await new Promise(r => setTimeout(r, 20)); }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.waitForTimeout(380);
    };
    const tap = async (x, y) => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
    /* A DOUBLE-TAP IS TWO TOUCHES UNDER 300ms APART BY THE PAGE'S OWN CLOCK -- gWire() compares
       Date.now() inside its pointerdown handler -- and on a busy machine two touches SENT 60ms
       apart can ARRIVE further apart than that. It happened on the first run of this suite against
       a native payload: one window of sixteen (440x956, page zoomed, four browser contexts at
       work) lost a double-tap in the middle of the page, where nothing is in the way, and the
       suite reported a harness failure on a build with nothing wrong where it was looking.
       So each pair is checked against what the page saw (the init script above). A pair that
       arrived too slowly to be a double-tap, and that the page did nothing with, is SENT AGAIN:
       it was two single taps, which change neither the page nor the zoom, so it says nothing
       about the product either way. A pair that arrived in time is never repeated, whatever the
       page then did with it -- that is the thing under test. Four slow pairs in a row is reported
       as a failure of the harness, by name: a check that could not run has not passed. */
    const dtap = async (x, y) => {
      const gaps = [];
      for (let attempt = 1; ; attempt++) {
        const b4 = await page.evaluate(() => ({ n: window.__rcDowns.length, zoom: gzoom, i: gcur }));
        await tap(x, y); await page.waitForTimeout(60); await tap(x, y); await page.waitForTimeout(380);
        const now = await page.evaluate(n => ({ d: window.__rcDowns.slice(n), zoom: gzoom, i: gcur }), b4.n);
        const gap = now.d.length === 2 ? now.d[1] - now.d[0] : NaN;
        if (gap < 280 || now.zoom !== b4.zoom || now.i !== b4.i) return;      // in time, or the page acted on it anyway
        gaps.push(Math.round(gap));
        if (attempt === 4) { ok(false, 'HARNESS a double-tap could be delivered',
          `four pairs in a row arrived ${gaps.join(', ')}ms apart and the viewer wants under 300 -- the machine is too busy for this suite; run it alone`); return; }
        resent++;
        await page.waitForTimeout(350);
      }
    };
    /* Everything is read off the rendered boxes. Nothing here is worked out from the stylesheet. */
    const geom = () => page.evaluate(() => {
      const R = e => { const b = e.getBoundingClientRect(); return { x0: b.left, x1: b.right, y0: b.top, y1: b.bottom }; };
      const hint = document.getElementById('zhint'), bar = document.getElementById('vbot'), strip = document.getElementById('vstrip');
      const dots = [...document.querySelectorAll('#vdots i')].map(R);
      if (!hint || !bar || !strip || !dots.length) return null;
      const h = R(hint), th = strip.querySelector('.vth');
      const rg = document.createRange(); rg.selectNodeContents(hint);
      return { text: hint.textContent, h, bar: R(bar), n: dots.length,
        under: dots.filter(d => d.x0 < h.x1 && d.x1 > h.x0 && d.y0 < h.y1 && d.y1 > h.y0).length,
        dotsTop: Math.min(...dots.map(d => d.y0)), dotsBottom: Math.max(...dots.map(d => d.y1)),
        lines: new Set([...rg.getClientRects()].map(q => Math.round(q.top))).size,
        room: document.getElementById('viewer').clientWidth, H: innerHeight, thumb: th ? R(th) : null };
    });
    /* The bars slide as well as fade (.vbot.hide is translateY(12px), .3s), so a box read while
       that is still running is up to 12px from where a reader sees it. Read until two reads in a
       row agree instead of trusting a fixed wait: enough on an idle machine is not enough on a
       busy one. */
    const settled = async () => { let a = await geom(); for (let k = 0; k < 14; k++) { await page.waitForTimeout(70); const b = await geom(); if (JSON.stringify(a) === JSON.stringify(b)) return b; a = b; } return a; };
    const up = (g, y) => r1(g.H - y);     // "px up from the bottom of the window", the way the fix is written

    /* ---- the harness, before the product --------------------------------------------------- */
    await show();
    const g0 = await geom();
    if (!g0) { ok(false, 'HARNESS the viewer opened with a hint, a bar and its dots', 'one of #zhint, #vbot, #vstrip, #vdots i is missing'); await ctx.close(); return out; }
    /* Read back through an element of our own, so this says nothing about the app's stylesheet:
       if the override did not take, the "34px" runs below are 0px runs and prove nothing. */
    const seen = await page.evaluate(() => { const p = document.createElement('div');
      p.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding-bottom:env(safe-area-inset-bottom,0px)';
      document.body.appendChild(p); const v = parseFloat(getComputedStyle(p).paddingBottom) || 0; p.remove(); return v; });
    ok(Math.abs(seen - inset) <= 0.5, `HARNESS env(safe-area-inset-bottom) is ${inset}px inside the page`, `it reads ${seen}px`);
    ok(!!g0.thumb && (g0.thumb.y1 - g0.thumb.y0) >= (g0.thumb.x1 - g0.thumb.x0) * 1.3,
       'HARNESS the thumbnails are drawn, so the bar is its real height',
       g0.thumb ? `a thumbnail is ${r1(g0.thumb.x1 - g0.thumb.x0)} x ${r1(g0.thumb.y1 - g0.thumb.y0)}px` : 'no thumbnail');
    const midY = Math.round(H * 0.4);
    /* What a finger in the middle of the screen would actually touch. The medical disclaimer
       covers everything and takes every touch until it is accepted; it is accepted above, but the
       app BUILDS it a moment after boot, and if that moment ever comes after the click meant for
       it, every gesture below would be swallowed and read as fourteen failures of the product.
       Accept it here if it is in the way, and say what is there if it is not the page. */
    const under = () => page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); if (!e) return 'nothing';
      if (e.closest('#stage')) return 'page'; const g = e.closest('#rc-gate'); if (g) { const b = document.getElementById('rc-gate-ok'); if (b) b.click(); return 'the disclaimer'; }
      return e.id ? '#' + e.id : e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className ? '.' + e.className.split(' ')[0] : ''); }, [W / 2, midY]);
    let top = await under();
    for (let k = 0; k < 10 && top !== 'page'; k++) { await page.waitForTimeout(250); top = await under(); }
    ok(top === 'page', 'HARNESS a finger in the middle of the screen touches the viewer\'s page', `it touches ${top}`);
    await swipe(W / 2 + 60, W / 2 - 130, midY);
    let s = await state();
    ok(s.i === 4, 'HARNESS a control swipe in the middle of the page turns it', `page 4 -> ${s.i + 1}`);

    /* ---- the geometry, once per caption ---------------------------------------------------- */
    /* The three captions are produced by double-taps in the MIDDLE OF THE PAGE, which works on
       every build, so what is measured here does not depend on the touch checks further down. An
       earlier draft zoomed by tapping the hint itself; on the broken build that tap never arrives,
       the third caption was never shown, and a third of the geometry went unmeasured without a
       word. A check that does not run is not a check that passed. */
    const captions = [];
    const measure = async () => {
      await show();
      const g = await settled();
      if (!g || captions.some(c => c.text === g.text)) return g;
      captions.push(g);
      const label = `"${g.text.split(/\s+/).slice(0, 3).join(' ')}..."`;
      const where = `the hint runs ${up(g, g.h.y1)}..${up(g, g.h.y0)}px up, the dots ${up(g, g.dotsBottom)}..${up(g, g.dotsTop)}, the bar starts at ${up(g, g.bar.y0)}`;
      ok(g.under === 0, `the hint is not on the row of dots  ${label}`, `${g.under} of ${g.n} dots are under it; ${where}`);
      ok(g.h.y1 <= g.bar.y0 - 4, `the hint is clear of the whole bottom bar  ${label}`, where);
      ok(g.lines === 1, `the hint is on one line  ${label}`, `${g.lines} lines, ${r1(g.h.x1 - g.h.x0)} x ${r1(g.h.y1 - g.h.y0)}px in ${g.room}px of room`);
      ok(g.h.x0 >= 11.5 && g.h.x1 <= W - 11.5, `the hint is inside the window with room each side  ${label}`, `${r1(g.h.x0)}..${r1(g.h.x1)} of ${W}`);
      return g;
    };
    await measure();
    await dtap(W / 2, midY); await measure();        // zoomed: "...drag to explore"
    await dtap(W / 2, midY); await measure();        // back to 1: "...double-tap to zoom"
    s = await state();
    ok(captions.length === 3 && s.zoom === 1, 'HARNESS a double-tap in the middle of the page zooms and resets, and all three captions were measured',
       `${captions.length}: ${captions.map(c => JSON.stringify(c.text)).join(', ')}; zoom ${s.zoom}`);

    /* ---- a touch that lands on the hint ---------------------------------------------------- */
    /* Each gesture BEGINS inside the hint's own rectangle, which is re-read every time because
       the caption (and so the pill's width) changes with the zoom. Every claim is EXACT -- the
       page moves by one or does not move at all -- because on the broken build a tap on the hint
       is not lost, it goes to whatever part of the bar lies across it: with a 34px inset that is
       a thumbnail, which jumps to another page and resets the zoom on the way; with none,
       Chromium's touch adjustment hands it to the nearest thing that can be pressed, the dot for
       the page already showing, which re-renders that page at zoom 1. Traced, not guessed:
       pointerdown and click both arrive at `.vdots i.on`. So "the zoom is back at 1" is TRUE on
       the broken build, 15 windows in 16, for a reason that has nothing to do with the gesture.
       What tells them apart is the caption: a double-tap the viewer really received swaps it,
       and a page re-rendered behind the reader's back leaves "double-tap to reset" on a page
       that is no longer zoomed. The captions compared against are the ones measured above. */
    const hint = async () => { await show(); const g = await settled(); return { x: (g.h.x0 + g.h.x1) / 2, y: (g.h.y0 + g.h.y1) / 2 }; };
    const toZoom1 = async () => { if ((await state()).zoom !== 1) await dtap(W / 2, midY); };
    let h, b;

    await toZoom1(); h = await hint(); b = await state();
    await swipe(h.x + 40, h.x - 150, h.y); s = await state();
    ok(s.i === b.i + 1 && s.zoom === 1, 'a swipe that starts on the hint turns the page, by one', `page ${b.i + 1} -> ${s.i + 1}`);

    await toZoom1(); h = await hint(); b = await state();
    await dtap(h.x, h.y); s = await state();
    const says = t => `"${String(t).split(/\s+/).slice(0, 4).join(' ')}..."`;
    ok(s.zoom > 1 && s.i === b.i && captions.length === 3 && s.text === captions[1].text, 'a double-tap on the hint zooms the page it is on, and the caption follows',
       `zoom ${b.zoom} -> ${s.zoom}, page ${b.i + 1} -> ${s.i + 1}, the hint says ${says(s.text)}`);

    /* zoomed from the middle if that did not do it, so this claim stands on its own */
    if ((await state()).zoom === 1) await dtap(W / 2, midY);
    h = await hint(); b = await state();
    await dtap(h.x, h.y); s = await state();
    ok(b.zoom > 1 && s.zoom === 1 && s.i === b.i && captions.length === 3 && s.text === captions[2].text, 'a double-tap on the hint resets a zoomed page, stays on it, and the caption follows',
       `zoom ${b.zoom} -> ${s.zoom}, page ${b.i + 1} -> ${s.i + 1}, the hint says ${says(s.text)}`);

    /* ...and once it has faded. Its .hide is opacity alone: an invisible hint is still there. */
    await toZoom1(); h = await hint(); b = await state();
    await faded();
    await tap(h.x, h.y); await page.waitForTimeout(300); s = await state();
    ok(!s.hidden && s.i === b.i && s.zoom === 1, 'faded: a tap where the hint was brings the bars back, and nothing else', `the bars are ${s.hidden ? 'still hidden' : 'showing'}, page ${b.i + 1} -> ${s.i + 1}`);

    await toZoom1(); h = await hint(); b = await state();
    await faded();
    await swipe(h.x + 40, h.x - 150, h.y); s = await state();
    ok(s.i === b.i + 1, 'faded: a swipe that starts where the hint was turns the page, by one', `page ${b.i + 1} -> ${s.i + 1}`);

    allErrs.push(...errs.map(e => `${name}: ${e}`));
    await ctx.close();
    if (!bad0) out.push('  all clear');
    return out;
  }

  try {
    await waitFor(PORT);
    browser = await chromium.launch({ executablePath: pw.CHROME, args: ['--no-sandbox'] });
    const jobs = [];
    for (const inset of INSETS) for (const [W, H] of WINDOWS) {
      if (ONLY && !`${W}x${H}${inset ? `, ${inset}px bottom inset` : ''}`.includes(ONLY)) continue;
      jobs.push(() => run(W, H, inset));
    }
    /* Four at a time. Each job owns its own browser context, so they do not see each other. */
    const results = new Array(jobs.length);
    let next = 0;
    const worker = async () => { for (;;) { const i = next++; if (i >= jobs.length) return;
      try { results[i] = await jobs[i](); } catch (e) { fail++; failures.push(`a run threw: ${e.message.split('\n')[0]}`); results[i] = ['', `a run threw: ${e.message}`]; } } };
    await Promise.all(Array.from({ length: Math.min(4, jobs.length) }, worker));
    for (const r of results) for (const line of r) console.log(line);
  } finally {
    if (browser) await browser.close();
    sim.kill();
  }

  console.log('');
  tally({ push: l => console.log(l) }, allErrs.length === 0, 'zero page errors', allErrs.slice(0, 3).join(' | '));
  console.log(`\n${pass} passed, ${fail} failed`);
  if (resent) console.log(`(${resent} double-tap${resent === 1 ? '' : 's'} arrived too slowly to be one and ${resent === 1 ? 'was' : 'were'} sent again -- the machine was busy)`);
  if (fail) {
    console.log('\nfailures:');
    for (const f of failures.slice(0, 40)) console.log('  ' + f);
    if (failures.length > 40) console.log(`  ... and ${failures.length - 40} more`);
  }
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
