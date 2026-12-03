#!/usr/bin/env node
/* verify_safe_area.js <native-payload-root> [--only <device-substring>] [--verbose]
 *
 * The guard for scripts/add_safe_area.js: nothing a reader can see or tap may sit under a part of
 * the screen the system has claimed -- the status bar, the home indicator, a camera, or (new with
 * iPhone Duo) a VERTICAL strip down one side of the display.
 *
 * RUN IT AGAINST THE PAYLOAD BUILT BEFORE 2026-12-01 AND IT FAILS -- 132 of 1,154 checks, measured
 * against a v150 payload built with the scripts as they stood that morning (50 on each closed-Duo
 * device, 15 on the iPad in landscape, the rest in the viewer, the overlays and the equivalence).
 * In two unrelated ways, which is why it exists:
 *
 *   1. The iPad sidebar is stretched to nearly twice its height. add_safe_area.js sets
 *      `.nav{bottom:calc(14px + env(...))}` with no media query; Level 2 (v146) turns the nav into
 *      a rail with `top:50%;bottom:auto` inside `@media (min-width:1180px)`; the safe-area block is
 *      appended LAST, so at equal specificity it wins, and an absolutely positioned box with top
 *      AND bottom set and height auto is stretched between them. 287px of rail became 498. It is
 *      in the Android build on Play today and would have been in the first iPad build with Level 2.
 *      NOTHING CAUGHT IT because verify_large_screen_l2.js measures the rail's x and width and is
 *      run against the WEB tree's cascade; the payload has one more stylesheet than the web does.
 *   2. With an inset on the left or right, everything renders under it. The block handled top and
 *      bottom only, which was the whole problem on every iPhone until a phone shipped with its
 *      status bar down the side.
 *
 * HOW IT MEASURES. Chromium's DevTools protocol can set the safe-area insets
 * (Emulation.setSafeAreaInsetsOverride), and env(safe-area-inset-*) then resolves to them for real
 * -- measured, 158.0.8127: an override of 11/84/21/7 reads back as 11px 84px 21px 7px through
 * getComputedStyle. So this is the page's own CSS reacting to real env() values, not a copy of the
 * stylesheet with numbers substituted in.
 *
 * WHAT COUNTS AS "SOMETHING A READER CAN SEE". A content leaf: an element that owns text, or is an
 * image, an icon, a form control or a tap target. Each one's rectangle is first clipped by every
 * ancestor that clips (a horizontally scrolling chip row legitimately has children far outside the
 * screen), and what is left must be inside the safe rectangle. Backgrounds are deliberately not
 * leaves: a backdrop SHOULD run under the status bar, and a check that flagged it would train
 * whoever reads this to ignore the output.
 *
 * THE DEVICES. Real numbers where they exist, a MODEL where they do not, and the difference is
 * marked on every line of output:
 *
 *   measured  iPhone 17 Pro Max portrait: the physician read 62px top / 34px bottom off the
 *             simulator on 2026-08-18 (MAC-RUNBOOK 3c).
 *   typical   iPhone landscape and both iPads: the usual UIKit values for those classes.
 *   MODEL     iPhone Duo, all four. Apple publishes NO inset values for it (checked 2026-12-01 --
 *             the prepare page, the HIG page and tech talk 111461 give none). What is published:
 *             screenshot sizes of 1398x2034 (outer) and 2007x2853 (inner), which at 3x are
 *             466x678 and 669x951 points; that the outer display puts the status bar, Dynamic
 *             Island and bars VERTICALLY on the trailing edge; that the inner display keeps
 *             horizontal bars in portrait and side controls in landscape; and "avoid assuming that
 *             insets on opposite sides are equal". The 84px strip is 466 minus the 382px a search
 *             summary attributed to WebKit for Safari's viewport there -- unverified.
 *             SO THE CSS MUST NOT DEPEND ON ANY OF THESE NUMBERS, and the device list is built to
 *             prove that rather than assume it: the strip is tried on the right AND on the left,
 *             and there is a deliberately lopsided device (30 left, 90 right) that is no real
 *             product at all.
 *
 * WHAT IS CHECKED, per device and per screen:
 *
 *   A  nothing overflows sideways (scrollWidth <= innerWidth)
 *   B  no content leaf in the left or right strip
 *   C  at rest, no content leaf in the top strip
 *   D  the tab bar is entirely inside the safe rectangle
 *   E  at the END of a page, the last thing on it is clear of the tab bar. `.res-wrap` once shipped
 *      without that clearance and the final row of every resident page sat under the bar.
 *   F  SCROLLED, a pinned header's contents are still below the top strip. Sticky bars pin to the
 *      scrollport, which ignores the padding that protected them at rest -- reported from a device
 *      on the quiz screen in August.
 *   G  the sidebar hugs its buttons, and the page starts after it. This is failure 1 above. It
 *      applies wherever the bar is a rail: 1180px and up, and since v152 the wide-and-short tier
 *      as well, which is the unfolded iPhone Duo -- so two of the MODEL devices below exercise it
 *      with a strip down either side of the display.
 *   H  the overlays -- gallery viewer, NCLEX, the medical disclaimer -- keep their own contents
 *      inside the safe rectangle. They are position:fixed;inset:0, so nothing on <body> reaches
 *      them and each needs its own rule.
 *      THE VIEWER HAS TWO ARRANGEMENTS, and which is checked depends on the window (2026-12-02):
 *      under 600px the page sits BETWEEN its two bars and the title must be clear of it -- and
 *      (2026-12-03) its hint must be clear of the bottom bar, on one line, and take no touch:
 *      it sat on the bar's row of dots on every phone from the day the viewer shipped, in the
 *      web tree and in both store builds, and four checks here fail on each of the three devices
 *      under 600px against a payload built from web v153. scripts/verify_viewer_hint.js is the
 *      same guard at real phone sizes, with touch, for any tree. From
 *      600px the page takes the height of the safe area and the bars fade in OVER it, so what is
 *      asserted there is that the page is as large as the safe area allows and centred in it, that
 *      the stage is the safe area (the arrows and the zoom's pan limits both rest on that), that
 *      every control lying on the artwork carries its own backing, that a zoomed page can be
 *      panned to each of its edges, and that once the bars fade nothing is left over the page --
 *      to the eye or to a finger. That last one failed on ten devices in the first draft of the
 *      change: the hint's shipped .hide is opacity alone, and an invisible hint swallowed the tap.
 *   I  the USMLE module, which is a separate document with its own <head>.
 *
 *   J  THE EQUIVALENCE, and it is the strongest check here. A 466px display with an 84px strip has
 *      382px to draw in. The app has media queries that adapt it below 405, 400 and 376px -- the
 *      mode toggle tightens, two audio controls drop -- and a media query reads the VIEWPORT, which
 *      is still 466. So without help the outer display gets the 466px layout squeezed into 382.
 *      add_safe_area.js shifts every max-width threshold by the side insets at run time, and this
 *      asserts the consequence directly: the geometry of the screen at (466 wide, 84 strip) is
 *      IDENTICAL, element for element, to a plain 382px phone. Not similar. If one rule were missed
 *      -- in the stylesheet or in CSS injected later by the NCLEX engine -- one rectangle differs.
 *
 *      It also injects a stylesheet AFTER load and asserts its max-width rule is found, shifted
 *      and takes effect -- three parts of this app add their own <style> when first needed.
 *
 *   L  A FOLD IN THE MIDDLE OF A SESSION. Apple, of this device: "Reading the size once at launch
 *      ... isn't enough, because a fold can resize your app in the middle of a session." Closed
 *      with the strip on the right, opened (no strip, ordinary bars), closed again with the strip
 *      on the LEFT: the thresholds must shift, return to exactly where they shipped, and shift
 *      again; the reader must still be on the same condition; nothing may overflow.
 *
 *   K  zero page errors.
 *
 * WHAT THIS CANNOT SHOW. Whether WKWebView on an iPhone Duo reports the side strip through env()
 * at all, and what the numbers are. (ANSWERED 2026-12-02 on the physician's simulator: it does, and
 * the numbers are in the rows marked 'simulator' below.) There is no iOS, no WebKit and no Duo simulator in a session.
 * If it reports 0 while still drawing under the strip, this suite stays green and the app is
 * wrong; step 4 of the 1.1 section in native/MAC-RUNBOOK.md is the check -- rcSafeArea(), typed in
 * Safari's Web Inspector against the simulator in each of four postures -- and what to do if it
 * reads 0.
 *
 * Own sim on 8981. A payload only: the block it checks is written by the payload chain.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');

const HERE = __dirname;
const ROOT = process.argv[2];
if (!ROOT) { console.error('usage: verify_safe_area.js <native-payload-root> [--only <device>] [--verbose]'); process.exit(2); }
const oAt = process.argv.indexOf('--only');
const ONLY = oAt > -1 ? process.argv[oAt + 1] : null;
const VERBOSE = process.argv.includes('--verbose');

let pw;
try { pw = require(path.join(HERE, 'lib', 'pw.js')); } catch (e) { console.error(e.message); process.exit(2); }
let chromium;
try { ({ chromium } = pw.load()); } catch (e) { console.error(e.message); process.exit(2); }
const { seedAuth } = require(path.join(HERE, 'rc_test_auth.js'));

const PORT = 8981;

/* 2026-12-02: THE DUO ROWS MARKED 'simulator' ARE NO LONGER A MODEL. They were read off five
   screenshots of the iPhone Duo simulator (Xcode 27.2, iOS 27.2) running this payload, by measuring
   where the full-bleed NCLEX button, the tab bar and the header sit. That is good to about 2pt and
   is not exact: rcSafeArea() typed into Web Inspector gives the exact figures, and those have not
   been sent yet.
     What the model had right: the 84pt strip on the trailing edge (measured 84.5 closed, 83 open),
     the 466x678 and 951x669 windows, and that the phone unfolds to LANDSCAPE.
     What it had wrong: the bottom inset is about 34 in portrait, not 21; and the open display held
     upright has a top inset of about 79, not 54 -- so the viewer's title would have sat 14pt ON
     the page there, not the 8pt the model predicted (see the title check in section H).
     New: closed and turned on its side, the status bar hides and the camera's band, about 87pt,
     is on the LEFT.
   Rows still marked MODEL are mirror images and the first guess, kept as stress cases.

   LATER THE SAME DAY, TWO OF THOSE FIGURES WERE REFINED, and by a better instrument than the first.
   Two more screenshots showed the gallery viewer with its bars faded, and the page in it is sized
   by a formula this repo wrote -- (100vh - 132px - top - bottom - max(0, top - bottom - 4px)) / 1.5
   -- so its measured width IS the insets, read through env() by the app itself:
     open and upright, the page measured 437.2pt wide. top 84 / bottom 34 gives 436.7; the 79 above
       gives 443.3. So the top inset there is 84 -- the same strip that is 84 wide when it runs down
       the side, which is what one would expect of one strip on one piece of glass.
     open as it unfolds, the page measured 333.8pt wide. bottom 34 gives 335.3; the 21 that was
       carried over from a phone on its side gives 344. So the bottom inset is about 34 in BOTH
       directions on the inner display.
   Both rows are corrected below, and the mirror image with them. */
/* [name, provenance, width, height, {top,right,bottom,left}] */
const DEVICES = [
  ['iPhone 17 Pro Max, portrait',        'measured', 440, 956,  { top: 62, right: 0,  bottom: 34, left: 0 }],
  ['iPhone 17 Pro Max, landscape',       'typical',  956, 440,  { top: 0,  right: 62, bottom: 21, left: 62 }],
  ['iPad 11", portrait',                 'typical',  834, 1210, { top: 24, right: 0,  bottom: 20, left: 0 }],
  ['iPad 13", landscape',                'typical',  1366, 1024, { top: 24, right: 0, bottom: 20, left: 0 }],
  ['iPad 11", landscape',                'typical',  1210, 834,  { top: 24, right: 0, bottom: 20, left: 0 }],
  ['iPhone Duo closed, strip right',     'simulator', 466, 678,  { top: 0,  right: 84, bottom: 34, left: 0 }],
  ['iPhone Duo closed, strip left',      'MODEL',     466, 678,  { top: 0,  right: 0,  bottom: 34, left: 84 }],
  ['iPhone Duo open, portrait',          'simulator', 669, 951,  { top: 84, right: 0,  bottom: 34, left: 0 }],
  ['iPhone Duo open, landscape, right',  'simulator', 951, 669,  { top: 0,  right: 84, bottom: 34, left: 0 }],
  ['iPhone Duo open, landscape, left',   'MODEL',     951, 669,  { top: 0,  right: 0,  bottom: 34, left: 84 }],
  ['iPhone Duo closed, on its side',     'simulator', 678, 466,  { top: 0,  right: 0,  bottom: 34, left: 87 }],
  ['iPhone Duo open, portrait, as first modelled', 'MODEL', 669, 951, { top: 54, right: 0, bottom: 21, left: 0 }],
  ['lopsided (no real device)',          'stress',   700, 800,  { top: 10, right: 90, bottom: 10, left: 30 }],
];

/* How each screen is reached. `detail` uses chf because it carries a narrated-audio bar, and the
   audio bar is the control with the least room to spare: two of its buttons drop at 400px. */
const SCREENS = [
  ['library',   p => p.evaluate(() => root('library'))],
  ['detail',    p => p.evaluate(() => { root('library'); go('detail', 'chf'); })],
  ['quiz',      p => p.evaluate(() => { root('library'); go('detail', 'dvt'); go('quiz', 'dvt'); })],
  ['gallery',   p => p.evaluate(() => { root('library'); go('detail', 'dvt'); go('gallery', 'dvt'); })],
  ['galleries', p => p.evaluate(() => { root('library'); go('galleries'); })],
  ['rx',        p => p.evaluate(() => root('rx'))],
  ['rxdrug',    p => p.evaluate(() => root('rx')).then(() => p.waitForTimeout(300))
                      .then(() => p.evaluate(() => { const c = document.querySelector('#screen .rxcard'); if (c) c.click(); }))],
  ['calc',      p => p.evaluate(() => root('calc'))],
  ['calcone',   p => p.evaluate(() => { root('calc'); go('calcone', 'bmi'); })],
  ['res',       p => p.evaluate(() => root('res'))],
  ['resspec',   p => p.evaluate(() => { root('res'); go('resspec', 'em'); })],
  ['clinupd',   p => p.evaluate(() => { root('library'); go('clinupd'); })],
  ['or',        p => p.evaluate(() => root('or'))],
  ['about',     p => p.evaluate(() => { root('library'); go('about'); })],
  ['account',   p => p.evaluate(() => { root('library'); go('account'); })],
  ['terms',     p => p.evaluate(() => { root('library'); go('terms'); })],
  ['review',    p => p.evaluate(() => { root('library'); go('review'); })],
];

/* ------------------------------------------------------------------------------------------- */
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

/* Runs in the page. Returns every content leaf under `rootSel`, clipped by its clipping ancestors,
   as {s: a short selector, x0,x1,y0,y1, fixed: whether it is inside a fixed/sticky box}. */
const LEAVES = `(function(rootSel){
  var out=[], W=innerWidth, H=innerHeight;
  var rootEl = rootSel ? document.querySelector(rootSel) : document.body;
  if(!rootEl) return out;
  function name(e){
    var s=e.tagName.toLowerCase();
    if(e.id) s+='#'+e.id;
    var c=(typeof e.className==='string'?e.className:(e.className&&e.className.baseVal)||'').trim().split(/\\s+/).filter(Boolean).slice(0,2).join('.');
    if(c) s+='.'+c;
    return s;
  }
  var all=rootEl.querySelectorAll('*');
  for(var i=0;i<all.length;i++){
    var e=all[i];
    if(e.closest('.bg')) continue;                       /* the decorative backdrop */
    if(e.closest('#rc-inset-probe')) continue;
    var tag=e.tagName;
    var own=false;
    for(var n=e.firstChild;n;n=n.nextSibling){ if(n.nodeType===3 && n.textContent.trim()){ own=true; break; } }
    var isSvgRoot = (tag==='svg' || tag==='SVG') && !(e.parentElement && e.parentElement.closest('svg'));
    if(!own && !/^(IMG|CANVAS|VIDEO|INPUT|TEXTAREA|SELECT|BUTTON)$/.test(tag) && !isSvgRoot && !e.hasAttribute('onclick')) continue;
    if(e.closest('svg') && !isSvgRoot) continue;         /* the inside of an icon is the icon */
    var cs=getComputedStyle(e);
    if(cs.display==='none'||cs.visibility!=='visible') continue;
    var r=e.getBoundingClientRect();
    if(r.width<1||r.height<1) continue;
    var x0=r.left,x1=r.right,y0=r.top,y1=r.bottom, hidden=false, pinned=false, a=e;
    while(a && a!==document.documentElement){
      var c=(a===e)?cs:getComputedStyle(a);
      if(parseFloat(c.opacity)<0.05){ hidden=true; break; }
      if(c.position==='fixed'||c.position==='sticky') pinned=true;
      if(a!==e && (c.overflowX!=='visible'||c.overflowY!=='visible')){
        var ar=a.getBoundingClientRect();
        if(c.overflowX!=='visible'){ x0=Math.max(x0,ar.left); x1=Math.min(x1,ar.right); }
        if(c.overflowY!=='visible'){ y0=Math.max(y0,ar.top); y1=Math.min(y1,ar.bottom); }
      }
      if(c.position==='fixed') break;                    /* nothing above a fixed box clips it */
      a=a.parentElement;
    }
    if(hidden) continue;
    if(x1-x0<1||y1-y0<1) continue;
    out.push({s:name(e), x0:x0, x1:x1, y0:y0, y1:y1, pinned:pinned});
  }
  return out;
})`;

/* The geometry of everything under .app and the tab bar, relative to the left edge of the safe
   rectangle, as one string. Two renderings that are the same layout produce the same string. */
const GEOM = `(function(L){
  var rows=[];
  function add(e){
    var cs=getComputedStyle(e);
    if(cs.display==='none') return;
    var r=e.getBoundingClientRect();
    var c=(typeof e.className==='string'?e.className:'').trim().split(/\\s+/).slice(0,2).join('.');
    /* A box that is not rendered reports 0,0,0,0 -- at the ORIGIN, not at the safe edge -- so its
       x must not be measured from L or every hidden element "moves" by the width of the strip. */
    if(r.width===0&&r.height===0){ rows.push(e.tagName+'.'+c+':-'); return; }
    rows.push(e.tagName+'.'+c+':'+Math.round(r.left-L)+','+Math.round(r.top)+','+Math.round(r.width)+','+Math.round(r.height)+','+cs.fontSize+','+cs.paddingLeft+','+cs.paddingTop);
  }
  document.querySelectorAll('.app *, .nav, .nav *').forEach(add);
  return rows.join('|');
})`;

let pass = 0, fail = 0;
const failures = [];
const notRun = [];   // a check that could not find what it measures: counted, never silently dropped
/* Devices run concurrently, so each one writes to its own buffer and is printed whole. */
const tally = (out, good, what, detail) => {
  if (good) pass++; else { fail++; failures.push(what + (detail ? '   ' + detail : '')); }
  if (!good || VERBOSE) out.push(`  ${good ? 'ok  ' : 'FAIL'} ${what}${detail ? '   ' + detail : ''}`);
};
const fmt = v => v.slice(0, 3).map(l => `${l.s} [${Math.round(l.x0)}..${Math.round(l.x1)} x ${Math.round(l.y0)}..${Math.round(l.y1)}]`).join(', ')
  + (v.length > 3 ? ` (+${v.length - 3} more)` : '');

(async () => {
  console.log('--- verify_safe_area.js ---');
  console.log(`  ${ROOT}`);
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  if (!html.includes('id="rc-safe-area"')) {
    console.error('  this tree has no rc-safe-area block: it is a WEB tree, not a native payload.');
    console.error('  Build one first:  node scripts/build_native_payload.js <web-clone> <out> --platform ios');
    process.exit(2);
  }
  if (!(await portFree(PORT))) { console.error(`port ${PORT} is already serving something`); process.exit(2); }
  const sim = spawn(process.execPath, [path.join(HERE, 'netlifysim.js'), ROOT, String(PORT)], { stdio: 'ignore' });
  let browser;
  const allErrs = [];

  async function open(W, H, insets, pathname) {
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, reducedMotion: 'reduce' });
    await seedAuth(ctx);
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', e => errs.push(String(e)));
    const cdp = await ctx.newCDPSession(page);
    const full = Object.assign({ top: 0, right: 0, bottom: 0, left: 0 }, insets || {});
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: full });
    await page.goto(`http://127.0.0.1:${PORT}/${pathname || ''}`, { waitUntil: 'networkidle' });
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: full });
    return { ctx, page, errs, cdp };
  }
  const dismiss = async page => {
    await page.evaluate(() => { const g = document.getElementById('rc-gate-ok'); if (g) g.click(); });
    await page.waitForFunction(() => typeof go === 'function' && typeof byId === 'object' && Object.keys(byId).length > 100, null, { timeout: 30000 });
    await page.waitForTimeout(350);
  };

  /* ---------------------------------------------------------------------------- one device */
  async function runDevice([name, prov, W, H, ins]) {
    const out = ['', `${name} [${prov}] ${W}x${H} t${ins.top} r${ins.right} b${ins.bottom} l${ins.left}`];
    let bad0 = 0;
    const ok = (good, what, detail) => { if (!good) bad0++; tally(out, good, what, detail); };
    const safe = { x0: ins.left, x1: W - ins.right, y0: ins.top, y1: H - ins.bottom };
    const side = l => l.x0 < safe.x0 - 0.75 || l.x1 > safe.x1 + 0.75;

    /* ---- H: the disclaimer, which is the first thing a new install shows --------------------- */
    {
      const { ctx, page, errs } = await open(W, H, ins);
      await page.waitForSelector('#rc-gate', { timeout: 20000 }).catch(() => {});
      await page.waitForTimeout(300);
      const lv = await page.evaluate(`${LEAVES}('#rc-gate')`);
      const bad = lv.filter(l => side(l) || l.y0 < safe.y0 - 0.75 || l.y1 > safe.y1 + 0.75);
      ok(lv.length > 3 && bad.length === 0, `${name}: H the medical disclaimer is inside the safe rectangle`,
         lv.length <= 3 ? `only ${lv.length} leaves found in #rc-gate` : (bad.length ? fmt(bad) : ''));
      /* Scrolled into view first: on a short landscape screen the card scrolls inside itself and
         the button starts below its fold, which is reachable and is not what this is testing. */
      const btn = await page.evaluate(() => { const b = document.getElementById('rc-gate-ok'); if (!b) return null;
        b.scrollIntoView({ block: 'center' });
        const r = b.getBoundingClientRect(); const e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        return { hit: !!(e && (e === b || b.contains(e))), box: [r.left, r.right, r.top, r.bottom] }; });
      ok(!!btn && btn.hit, `${name}: H the disclaimer's accept button can be tapped`);
      if (btn) ok(btn.box[0] >= safe.x0 - 0.75 && btn.box[1] <= safe.x1 + 0.75 && btn.box[2] >= safe.y0 - 0.75 && btn.box[3] <= safe.y1 + 0.75,
         `${name}: H ...and it is inside the safe rectangle`, btn.box.map(Math.round).join(','));
      allErrs.push(...errs.map(e => `${name} gate: ${e}`));
      await ctx.close();
    }

    const { ctx, page, errs } = await open(W, H, ins);
    await dismiss(page);

    /* ---- A-G: every screen ------------------------------------------------------------------- */
    for (const [view, show] of SCREENS) {
      try { await show(page); } catch (e) { ok(false, `${name} / ${view}: opens`, e.message.split('\n')[0]); continue; }
      await page.waitForTimeout(450);
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(100);

      const m = await page.evaluate(() => {
        const n = document.querySelector('.nav'); const nr = n ? n.getBoundingClientRect() : null;
        const btn = n ? [...n.querySelectorAll('button')].map(b => b.getBoundingClientRect()) : [];
        return { sw: document.documentElement.scrollWidth, iw: innerWidth,
          appL: (document.querySelector('.app') || document.body).getBoundingClientRect().left,
          appR: (document.querySelector('.app') || document.body).getBoundingClientRect().right,
          /* the wide-and-short tier: a rail's gutter reserved on <body>, below Level 2's width */
          shortWide: parseFloat(getComputedStyle(document.body).paddingLeft) >= 200 && innerWidth < 1180,
          /* either tier that puts the bar at the side -- that one, or Level 2 from 1180px */
          railTier: parseFloat(getComputedStyle(document.body).paddingLeft) >= 200,
          navHidden: !!n && getComputedStyle(n).display === 'none',
          nav: nr && getComputedStyle(n).display !== 'none' ? { x0: nr.left, x1: nr.right, y0: nr.top, y1: nr.bottom,
            dir: getComputedStyle(n).flexDirection, lastBtn: btn.length ? Math.max(...btn.map(b => b.bottom)) : null,
            firstBtn: btn.length ? Math.min(...btn.map(b => b.top)) : null } : null };
      });
      ok(m.sw <= m.iw + 0.5, `${name} / ${view}: A no sideways overflow`, `${m.sw}/${m.iw}`);

      const lv = await page.evaluate(`${LEAVES}(null)`);
      const sideBad = lv.filter(side);
      ok(sideBad.length === 0, `${name} / ${view}: B nothing in the side strips`, sideBad.length ? fmt(sideBad) : '');
      const topBad = lv.filter(l => l.y0 < safe.y0 - 0.75 && l.y1 > 0);
      ok(topBad.length === 0, `${name} / ${view}: C nothing in the top strip at rest`, topBad.length ? fmt(topBad) : '');

      if (m.nav) {
        const n = m.nav;
        ok(n.x0 >= safe.x0 - 0.75 && n.x1 <= safe.x1 + 0.75 && n.y0 >= safe.y0 - 0.75 && n.y1 <= safe.y1 + 0.75,
           `${name} / ${view}: D the tab bar is inside the safe rectangle`,
           `[${Math.round(n.x0)}..${Math.round(n.x1)} x ${Math.round(n.y0)}..${Math.round(n.y1)}] safe [${safe.x0}..${safe.x1} x ${safe.y0}..${safe.y1}]`);
        if (n.dir === 'column' && n.lastBtn !== null) {
          const slackBelow = n.y1 - n.lastBtn, slackAbove = n.firstBtn - n.y0;
          ok(Math.abs(slackBelow - slackAbove) <= 2 && slackBelow <= 16,
             `${name} / ${view}: G the sidebar hugs its buttons`,
             `${Math.round(slackAbove)}px above the first, ${Math.round(slackBelow)}px below the last, rail ${Math.round(n.y1 - n.y0)}px tall`);
          /* A rail is only a rail if the page starts after it. The web tree reserves 200px on
             <body> for it; this block's own body rule comes later and, unscoped, would take that
             back -- which is the collision the 1180px and wide-and-short sections exist for. */
          ok(m.appL >= n.x1 + 8, `${name} / ${view}: G the content starts after the sidebar`,
             `rail ends at ${Math.round(n.x1)}, content starts at ${Math.round(m.appL)}`);
        }
      }

      /* Wherever the bar is at the side, a screen that hides it gets the rail's 200px back, and
         with an inset down one side "back" has to mean centred in the SAFE width, not in the
         window. The web guard checks this with no insets; this is the same thing with them.
         It was first written for the wide-and-short tier alone. Level 2 had the same empty band
         from v146 -- on an iPad the quiz sat 523px from the left and 323 from the right -- and
         fix_l2_immersive_gutter.js (v153) removed it, so the check now covers both tiers. Run on
         the v152 payload it fails on every iPad-landscape row for the quiz, gallery and review. */
      if (m.railTier && m.navHidden) {
        const gl = m.appL - safe.x0, gr = safe.x1 - m.appR;
        ok(Math.abs(gl - gr) <= 1.5 && gl >= -0.75, `${name} / ${view}: G no tab bar, so no gutter -- the content is centred in the safe width`,
           `${Math.round(gl)}px left, ${Math.round(gr)}px right`);
      }

      /* F: scrolled. Only meaningful where the page is long enough to scroll. */
      const scrolled = await page.evaluate(() => { window.scrollTo(0, 420); return window.scrollY; });
      if (scrolled > 200) {
        await page.waitForTimeout(140);
        const lv2 = await page.evaluate(`${LEAVES}(null)`);
        const pinnedBad = lv2.filter(l => l.pinned && l.y0 < safe.y0 - 0.75 && l.y1 > 0);
        ok(pinnedBad.length === 0, `${name} / ${view}: F pinned headers stay below the top strip when scrolled`,
           pinnedBad.length ? fmt(pinnedBad) : '');
        const side2 = lv2.filter(side);
        ok(side2.length === 0, `${name} / ${view}: B nothing in the side strips, scrolled`, side2.length ? fmt(side2) : '');
      }

      /* E: the end of the page against a bottom tab bar. */
      if (m.nav && m.nav.dir !== 'column') {
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        await page.waitForTimeout(140);
        const END = `(function(){
          var lv=${LEAVES}(null), n=document.querySelector('.nav').getBoundingClientRect();
          var flow=lv.filter(function(l){return !l.pinned && l.y1>0 && l.y0<innerHeight;});
          var low=flow.reduce(function(a,l){return (!a||l.y1>a.y1)?l:a;},null);
          return {navTop:n.top, low:low};
        })()`;
        let end = await page.evaluate(END);
        /* THIS CHECK USED TO SKIP ITSELF IN SILENCE. With nothing found at the end of the page it
           asserted nothing, and the suite's total moved between 1,653 and 1,654 from one run to the
           next -- always the Library on a phone held sideways, a long page that had not settled
           140ms after the scroll. A check that does not run is not a check that passed. It gets a
           second look after a longer wait, and if it still finds nothing it is COUNTED and NAMED
           in the summary instead of vanishing. */
        if (!end.low) {
          await page.waitForTimeout(450);
          await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
          await page.waitForTimeout(300);
          end = await page.evaluate(END);
        }
        if (end.low) ok(end.low.y1 <= end.navTop + 0.75, `${name} / ${view}: E the end of the page clears the tab bar`,
           `${end.low.s} ends at ${Math.round(end.low.y1)}, the bar starts at ${Math.round(end.navTop)}`);
        else notRun.push(`${name} / ${view}: E the end of the page clears the tab bar   (nothing was found at the end of the page, twice)`);
      }
    }

    /* ---- H: the gallery viewer ---------------------------------------------------------------- */
    await page.evaluate(() => { window.scrollTo(0, 0); root('library'); go('detail', 'dvt'); go('gallery', 'dvt'); openViewer('dvt', 0); });
    await page.waitForTimeout(700);
    {
      const lv = await page.evaluate(`${LEAVES}('#viewer')`);
      const bad = lv.filter(l => side(l) || l.y0 < safe.y0 - 0.75 || l.y1 > safe.y1 + 0.75);
      ok(lv.length > 5 && bad.length === 0, `${name}: H the gallery viewer keeps its page and controls inside the safe rectangle`,
         lv.length <= 5 ? `only ${lv.length} leaves in #viewer` : (bad.length ? fmt(bad) : ''));
      /* The page itself must not be hidden behind the two bars, which grow by the insets. */
      const fit = await page.evaluate(() => { const q = s => { const e = document.querySelector(s); return e ? e.getBoundingClientRect() : null; };
        const f = q('#vframe'), t = q('#vtop'), b = q('#vdots'); return f && t && b ? { top: f.top, bottom: f.bottom, barBottom: t.bottom, dotsTop: b.top, w: f.width } : null; });
      ok(!!fit && fit.w > 120, `${name}: H the viewer still shows a usable page`, fit ? `${Math.round(fit.w)}px wide` : 'no frame');
      /* ...and its TITLE must not sit on the page. The page is centred in the whole screen while the
         title hangs from the top inset alone, so the room between them is 8px + (bottom - top)/2:
         a top inset much larger than the bottom one walks the title down onto the artwork. On the
         upright Duo as modelled (54 over 21) it was 8px ON the page until 2026-12-02 -- every leaf
         was inside the safe rectangle, so the check above passed, and it was found by rendering
         that posture for a mock-up. Run against a payload built before that date this fails on
         exactly one device, and names it. */
      /* THAT RULE IS FOR A PHONE. From 600px the viewer is arranged the other way round (2026-12-02,
         asked for from the Duo simulator): the page takes the height of the safe area and the bars
         fade in OVER it, each control on a backing of its own. So below 600 the title must clear
         the page, and from 600 the checks are the ones further down. The tier's query reads the
         VIEWPORT, so this does too. */
      const BIG = W >= 600;
      if (!BIG) {
        const clear = await page.evaluate(() => { const f = document.querySelector('#vframe');
          const t = document.querySelector('#vtop .vt small') || document.querySelector('#vtop .vt');
          if (!f || !t) return null; const fr = f.getBoundingClientRect(), tr = t.getBoundingClientRect();
          return { gap: fr.top - tr.bottom, titleBottom: tr.bottom, pageTop: fr.top }; });
        ok(!!clear && clear.gap >= 4, `${name}: H the viewer's title is clear of the page`,
           clear ? `the title ends at ${Math.round(clear.titleBottom)}, the page starts at ${Math.round(clear.pageTop)}` : 'no title or no page');
        /* ...AND ITS HINT MUST NOT SIT ON THE BOTTOM BAR (2026-12-03, scripts/fix_viewer_hint.js).
           The hint pill was `bottom:96px` and the bar under it is 122px tall, so on every phone
           the hint lay across the bar's row of dots, with the dots painted over its words -- since
           the viewer shipped, in the web tree and in both store builds. Every leaf was inside the
           safe rectangle, so the first check in this section passed. Run against a payload built
           from web v153 these four fail on exactly the three devices under 600px, twelve
           failures, each one named: that is the calibration.
           FOUR CLAIMS, because the one-sentence version is true of a build that is still wrong:
           - not on the DOTS, which is what was reported;
           - clear of the WHOLE BAR. With an inset the bar grows and the dots move up; a hint that
             does not move with them slides off the dots and onto the thumbnails, and "the hint
             and the dots do not intersect" becomes true of it. Measured on the web tree, where
             the hint carried no inset: at 34px that is exactly what the unfixed hint does;
           - on ONE LINE. An auto width at left:50% is capped at half the containing block, so the
             shipped pill was two lines and 42px tall on every phone, and 42px raised clear of the
             bar reaches well onto the artwork. Here the containing block is narrower still: the
             viewer takes borders for a strip down the side;
           - A TOUCH ON IT GOES TO THE PAGE, showing and faded -- the same claim the large-window
             branch below makes in its check 5, for the same reason. Its .hide is opacity alone.
           THE THUMBNAILS HAVE TO BE DRAWN for any of this to mean anything: they are what makes
           the bar 122px tall, and with none the bar is much shorter, the dots sit lower, and an
           unfixed hint clears them. They are in the base module of an Android payload (the asset
           packs take the full-size pages, not gthumbs/), so this runs on both platforms; if a
           tree ever has none it is COUNTED as not run, not passed. */
        await page.waitForFunction(() => { const t = [...document.querySelectorAll('#vstrip img')].slice(0, 4);
          return t.length > 0 && t.every(i => i.complete && i.naturalWidth > 0); }, null, { timeout: 10000 }).catch(() => {});
        await page.evaluate(() => gShow());
        await page.waitForTimeout(420);
        const HB = () => page.evaluate(() => {
          const R = e => { const b = e.getBoundingClientRect(); return { x0: b.left, x1: b.right, y0: b.top, y1: b.bottom }; };
          const hint = document.getElementById('zhint'), bar = document.getElementById('vbot'), th = document.querySelector('#vstrip .vth');
          const dots = [...document.querySelectorAll('#vdots i')].map(R);
          if (!hint || !bar || !dots.length) return null;
          const h = R(hint), rg = document.createRange(); rg.selectNodeContents(hint);
          const e = document.elementFromPoint((h.x0 + h.x1) / 2, (h.y0 + h.y1) / 2);
          return { h, bar: R(bar), n: dots.length, thumb: th ? R(th) : null,
            under: dots.filter(d => d.x0 < h.x1 && d.x1 > h.x0 && d.y0 < h.y1 && d.y1 > h.y0).length,
            dotsTop: Math.min(...dots.map(d => d.y0)), dotsBottom: Math.max(...dots.map(d => d.y1)),
            lines: new Set([...rg.getClientRects()].map(q => Math.round(q.top))).size,
            through: !!(e && e.closest('#stage')), top: e ? (e.id || String(e.className) || e.tagName) : 'nothing' }; });
        const hb = await HB();
        if (!hb) ok(false, `${name}: H the viewer has a hint, a bottom bar and its dots`, 'one of #zhint, #vbot, #vdots i is missing');
        else if (!hb.thumb || (hb.thumb.y1 - hb.thumb.y0) < (hb.thumb.x1 - hb.thumb.x0) * 1.3) {
          notRun.push(`${name}: H the viewer's hint against its bottom bar   (the thumbnails are not drawn, so the bar is not its real height)`);
        } else {
          const where = `the hint runs ${Math.round(hb.h.y0)}..${Math.round(hb.h.y1)}, the dots ${Math.round(hb.dotsTop)}..${Math.round(hb.dotsBottom)}, the bar starts at ${Math.round(hb.bar.y0)}`;
          ok(hb.under === 0, `${name}: H the viewer's hint is not on the row of dots`, `${hb.under} of ${hb.n} dots are under it; ${where}`);
          ok(hb.h.y1 <= hb.bar.y0 - 4, `${name}: H ...and it is clear of the whole bottom bar`, where);
          ok(hb.lines === 1, `${name}: H ...and on one line`, `${hb.lines} lines, ${Math.round(hb.h.x1 - hb.h.x0)} x ${Math.round(hb.h.y1 - hb.h.y0)}pt`);
          await page.waitForFunction(() => { const t = document.getElementById('vtop'); return !!t && t.classList.contains('hide'); }, null, { timeout: 6000 }).catch(() => {});
          await page.waitForTimeout(450);
          const hf = await HB();
          ok(hb.through && !!hf && hf.through, `${name}: H ...and a touch on the hint goes to the page, showing or faded`,
             `under the finger: ${hb.top} while it shows, ${hf ? hf.top : 'nothing'} once it has faded`);
        }
      } else {
        const g = await page.evaluate(() => {
          const r = s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { x0: b.left, x1: b.right, y0: b.top, y1: b.bottom, w: b.width, h: b.height }; };
          const alpha = s => { const e = document.querySelector(s); if (!e) return 0; const m = getComputedStyle(e).backgroundColor.match(/rgba?\(([^)]+)\)/); if (!m) return 0; const p = m[1].split(',').map(parseFloat); return p.length > 3 ? p[3] : 1; };
          return { page: r('#vframe'), stage: r('#stage'), pill: r('#vtop .vt'), panel: r('#vbot'), hint: r('#zhint'), arrL: r('#arrL'), arrR: r('#arrR'),
                   a: { pill: alpha('#vtop .vt'), panel: alpha('#vbot'), hint: alpha('#zhint') } }; });
        const p = g.page, sw = safe.x1 - safe.x0, sh = safe.y1 - safe.y0;
        /* 1. THE PAGE IS AS LARGE AS THE SAFE AREA ALLOWS: 8px off its top and bottom, or -- where the
              window is narrow for its height -- at the 94% width the rule caps it at. Against a
              payload built before 2026-12-02 this fails on every device from 600px, each one named
              with the size it had: that is the calibration. */
        /* THE RULE SETS A WIDTH; the height follows from the artwork, which is 2:3. So the claim
              is made through the width -- 1.5 times it is the safe height less 16 -- and the top and
              bottom edges are measured as well WHEREVER THE ARTWORK IS THERE TO MEASURE. It is not
              always: an Android payload is the base module alone, its 1,153 media files are in the
              asset packs, and a page whose picture did not load is a 20pt box. The first version of
              this check measured the edges unconditionally, passed on iOS, and failed
              `preflight.sh android` ten times an hour after it was pushed -- on a layout that was
              right. A check must not need the pictures to judge the frame they hang in. */
        const drawn = !!p && p.h >= p.w * 1.4;
        const byHeight = !!p && Math.abs(p.w * 1.5 - (sh - 16)) <= 1.5 &&
          (!drawn || (Math.abs(p.y0 - (safe.y0 + 8)) <= 1 && Math.abs(p.y1 - (safe.y1 - 8)) <= 1));
        const byWidth = !!p && (p.w >= 0.94 * sw - 1 || p.w >= 1023);
        ok(byHeight || byWidth, `${name}: H the page takes the height of the safe area`,
           p ? `${Math.round(p.w)} x ${Math.round(drawn ? p.h : p.w * 1.5)}pt${drawn ? '' : ' (from its width: the artwork is not in this tree)'} in a safe area of ${Math.round(sw)} x ${Math.round(sh)}; it runs ${Math.round(p.y0)}..${Math.round(p.y1)}, the safe area ${safe.y0}..${safe.y1}` : 'no page');
        ok(!!p && Math.abs((p.y0 - safe.y0) - (safe.y1 - p.y1)) <= 1 && Math.abs((p.x0 - safe.x0) - (safe.x1 - p.x1)) <= 1,
           `${name}: H ...and it is centred in the safe rectangle, both ways`,
           p ? `left ${Math.round(p.x0 - safe.x0)} right ${Math.round(safe.x1 - p.x1)} top ${Math.round(p.y0 - safe.y0)} bottom ${Math.round(safe.y1 - p.y1)}` : '');
        /* 2. The stage IS the safe area, top to bottom. Everything that follows rests on it: the
              arrows sit at 50% of the stage, and the zoom clamps its panning to the stage. */
        ok(!!g.stage && Math.abs(g.stage.y0 - safe.y0) <= 0.75 && Math.abs(g.stage.y1 - safe.y1) <= 0.75,
           `${name}: H the stage is the safe area, top to bottom`, g.stage ? `${Math.round(g.stage.y0)}..${Math.round(g.stage.y1)} against ${safe.y0}..${safe.y1}` : 'no stage');
        ok(!!g.arrL && !!g.arrR && !!p && Math.abs((g.arrL.y0 + g.arrL.y1) / 2 - (p.y0 + p.y1) / 2) <= 1 && Math.abs((g.arrR.y0 + g.arrR.y1) / 2 - (p.y0 + p.y1) / 2) <= 1,
           `${name}: H the two arrows are level with the middle of the page`);
        /* 3. What sits on the artwork has to be readable on it. The shipped bars are a gradient
              that is nearly clear at the level of their own text; over a black screen that is fine
              and over a page it is white type on white type. */
        ok(g.a.pill >= 0.8 && g.a.panel >= 0.8 && g.a.hint >= 0.8, `${name}: H the title, the thumbnails and the hint each carry their own backing`,
           `alpha ${g.a.pill} / ${g.a.panel} / ${g.a.hint}`);
        ok(!!g.hint && !!g.panel && g.hint.y1 <= g.panel.y0 - 4 && g.hint.y0 >= (g.pill ? g.pill.y1 : 0) + 4,
           `${name}: H the hint touches neither the thumbnails below it nor the title above`,
           g.hint && g.panel ? `the hint ends at ${Math.round(g.hint.y1)}, the thumbnails start at ${Math.round(g.panel.y0)}` : 'missing');
        ok(!!g.panel && Math.abs((g.panel.x0 - safe.x0) - (safe.x1 - g.panel.x1)) <= 1 && g.panel.x0 >= safe.x0 + 7 && g.panel.x1 <= safe.x1 - 7,
           `${name}: H the thumbnails are one panel, centred, inside the safe rectangle`,
           g.panel ? `${Math.round(g.panel.x0)}..${Math.round(g.panel.x1)} of ${safe.x0}..${safe.x1}` : 'no panel');
        /* 4. ZOOMED, NO EDGE OF THE PAGE IS OUT OF REACH. The app clamps panning to the stage and
              assumes the page is centred in it. Moving the page with an offset instead of resizing
              the stage would leave a strip of a zoomed page that cannot be brought into view. */
        const z = await page.evaluate(() => {
          const f = document.getElementById('vframe'), st = document.getElementById('stage').getBoundingClientRect(), o = {};
          const was = f.style.transition; f.style.transition = 'none';
          gzoom = 2.5;
          for (const [k, x, y] of [['top', 0, 1e6], ['bottom', 0, -1e6], ['left', 1e6, 0], ['right', -1e6, 0]]) {
            gpx = x; gpy = y; gClamp(); gApply(); const b = f.getBoundingClientRect();
            /* Where the zoomed page is still narrower than the stage there is nothing to pan, and
               the right answer is "centred", not "at the edge": a phone on its side at 2.5x. */
            const want = (k === 'top' || k === 'bottom') ? Math.max(0, (st.height - b.height) / 2) : Math.max(0, (st.width - b.width) / 2);
            const got = k === 'top' ? b.top - st.top : k === 'bottom' ? st.bottom - b.bottom : k === 'left' ? b.left - st.left : st.right - b.right;
            o[k] = Math.round((got - want) * 10) / 10;
          }
          gzoom = 1; gpx = 0; gpy = 0; gApply(); void f.offsetWidth; f.style.transition = was; return o; });
        ok(['top', 'bottom', 'left', 'right'].every(k => Math.abs(z[k]) <= 1), `${name}: H zoomed, every edge of the page can be brought to the edge of the stage`, JSON.stringify(z));
        /* 5. ONCE THE BARS FADE, THE PAGE IS BARE -- to the eye and to a finger. The hint fades with
              opacity alone in the shipped stylesheet, which never mattered while it sat below the
              page; over the page an invisible hint would still swallow the tap that lands on it. */
        await page.waitForFunction(() => { const t = document.getElementById('vtop'); return !!t && t.classList.contains('hide'); }, null, { timeout: 6000 }).catch(() => {});
        await page.waitForTimeout(450);
        const bare = await page.evaluate(() => {
          const f = document.getElementById('vframe').getBoundingClientRect(), o = {};
          const at = (x, y) => { const e = document.elementFromPoint(x, y); return !!(e && e.closest('#vframe')); };
          o.grid = [[.5, .02], [.5, .98], [.04, .5], [.96, .5], [.5, .5], [.05, .03], [.95, .03], [.05, .97], [.95, .97]].every(([fx, fy]) => at(f.left + f.width * fx, f.top + f.height * fy));
          for (const [k, s] of [['title', '#vtop .vt'], ['thumbnails', '#vbot'], ['hint', '#zhint']]) {
            const e = document.querySelector(s); if (!e) { o[k] = false; continue; }
            const b = e.getBoundingClientRect(), x = (b.left + b.right) / 2, y = (b.top + b.bottom) / 2;
            /* only where that control was over the page in the first place */
            o[k] = (x < f.left || x > f.right || y < f.top || y > f.bottom) ? true : at(x, y);
          }
          return o; });
        ok(bare.grid && bare.title && bare.thumbnails && bare.hint, `${name}: H once the bars fade, nothing is left on top of the page`, JSON.stringify(bare));
      }
      /* and the backdrop still reaches every edge: a viewer that merely shrank shows the page behind it */
      const edges = await page.evaluate(() => [[2, innerHeight / 2], [innerWidth - 3, innerHeight / 2]].map(([x, y]) => {
        const e = document.elementFromPoint(x, y); return !!(e && e.closest('#viewer')); }));
      ok(edges.every(Boolean), `${name}: H the viewer's backdrop still covers both side edges`, JSON.stringify(edges));
      await page.evaluate(() => closeViewer());
    }

    /* ---- H: NCLEX, a full-screen overlay opened from nursing mode ------------------------------ */
    await page.evaluate(() => { root('library'); setMode('nursing'); });
    await page.waitForTimeout(400);
    {
      const opened = await page.evaluate(() => { const b = document.querySelector('#nclex-entry .nclexprep'); if (!b) return false; b.click(); return true; });
      await page.waitForTimeout(700);
      const lv = opened ? await page.evaluate(`${LEAVES}('#nclex-root')`) : [];
      const bad = lv.filter(l => side(l) || (l.y0 < safe.y0 - 0.75 && l.y1 > 0));
      ok(opened && lv.length > 3 && bad.length === 0, `${name}: H the NCLEX overlay is inside the safe rectangle`,
         !opened ? 'no NCLEX entry button' : lv.length <= 3 ? `only ${lv.length} leaves` : (bad.length ? fmt(bad) : ''));
      const sw = await page.evaluate(() => { const r = document.getElementById('nclex-root'); return r ? [r.scrollWidth, r.clientWidth] : [0, 0]; });
      ok(sw[0] <= sw[1] + 0.5, `${name}: H the NCLEX overlay does not overflow sideways`, sw.join('/'));
    }
    allErrs.push(...errs.map(e => `${name}: ${e}`));
    await ctx.close();

    /* ---- I: the USMLE module ------------------------------------------------------------------- */
    {
      const u = await open(W, H, ins, 'usmle/index.html');
      await u.page.waitForTimeout(700);
      const lv = await u.page.evaluate(`${LEAVES}(null)`);
      const bad = lv.filter(l => side(l) || (l.y0 < safe.y0 - 0.75 && l.y1 > 0));
      const sw = await u.page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
      ok(lv.length > 3 && bad.length === 0 && sw[0] <= sw[1] + 0.5, `${name}: I the USMLE module is inside the safe rectangle`,
         lv.length <= 3 ? `only ${lv.length} leaves` : (bad.length ? fmt(bad) : `overflow ${sw.join('/')}`));
      allErrs.push(...u.errs.map(e => `${name} usmle: ${e}`));
      await u.ctx.close();
    }
    if (!bad0) out.push('  all clear');
    return out;
  }

  /* ----------------------------------------------------------------------- J: the equivalence */
  async function runEquivalence([label, ins, L]) {
    const out = ['', `J  466px with an 84px strip ${label}  ==  a plain 382px phone`];
    let bad0 = 0;
    const ok = (good, what, detail) => { if (!good) bad0++; tally(out, good, what, detail); };
    const BOT = 21;
    const A = await open(466, 678, Object.assign({ bottom: BOT }, ins)); await dismiss(A.page);
    const B = await open(382, 678, { bottom: BOT }); await dismiss(B.page);
    /* The script must have found the rules and moved them, or the comparison below is passing for
       some other reason. rcSafeArea() is the page's own account of what it did. */
    const sa = await A.page.evaluate(() => (typeof rcSafeArea === 'function' ? rcSafeArea() : null));
    ok(!!sa && sa.usable === 382 && sa.rulesFound >= 8 && sa.rulesShifted === sa.rulesFound,
       `J ${label}: the page reports 382px usable and every narrow rule shifted`, sa ? JSON.stringify(sa) : 'no rcSafeArea()');
    const sb = await B.page.evaluate(() => (typeof rcSafeArea === 'function' ? rcSafeArea() : null));
    ok(!!sb && sb.rulesShifted === 0, `J ${label}: ...and with no side inset it shifts nothing`, sb ? JSON.stringify(sb) : 'no rcSafeArea()');
    const differ = [];
    for (const [view, show] of SCREENS) {
      if (view === 'library') continue;    /* races its own lazy images; verify_large_screen.js records why */
      await show(A.page); await show(B.page);
      await A.page.waitForTimeout(550); await B.page.waitForTimeout(550);
      const ga = await A.page.evaluate(`${GEOM}(${L})`), gb = await B.page.evaluate(`${GEOM}(0)`);
      if (ga !== gb) {
        const ra = ga.split('|'), rb = gb.split('|');
        let first = ''; for (let i = 0; i < Math.max(ra.length, rb.length); i++) if (ra[i] !== rb[i]) { first = `${ra[i]}  vs  ${rb[i]}`; break; }
        differ.push(`${view}: ${first}`);
      }
    }
    ok(differ.length === 0, `J ${label}: ${SCREENS.length - 1} screens are element-for-element identical to a 382px phone`,
       differ.length ? differ.slice(0, 3).join(' ;; ') + (differ.length > 3 ? ` (+${differ.length - 3} more)` : '') : '');
    /* NCLEX is a separate engine with its own stylesheet, injected by script, with a 430px rule
       and three 620px ones in it. None of that is in the <style> blocks a grep would find. */
    const nx = [];
    for (const P of [A.page, B.page]) {
      await P.evaluate(() => { root('library'); setMode('nursing'); });
      await P.waitForTimeout(350);
      await P.evaluate(() => { const b = document.querySelector('#nclex-entry .nclexprep'); if (b) b.click(); });
      await P.waitForTimeout(800);
      nx.push(await P.evaluate(() => { const rootEl = document.getElementById('nclex-root'); if (!rootEl) return 'no nclex root';
        const rows = []; rootEl.querySelectorAll('*').forEach(e => { const cs = getComputedStyle(e); if (cs.display === 'none') return;
          const r = e.getBoundingClientRect(); if (!r.width && !r.height) return;
          rows.push([e.tagName, Math.round(r.width), Math.round(r.height), cs.fontSize, cs.paddingLeft].join(',')); });
        return rows.length + ' boxes:' + rows.join('|'); }));
    }
    ok(nx[0] === nx[1] && /^\d+ boxes:/.test(nx[0]) && parseInt(nx[0], 10) > 10,
       `J ${label}: the NCLEX overlay matches too, box for box`,
       nx[0] === nx[1] ? nx[0].split(':')[0] : (() => { const a = nx[0].split('|'), b = nx[1].split('|');
         for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) return `${a[i]}  vs  ${b[i]}`; return 'differs'; })());
    /* A STYLESHEET ADDED AFTER LOAD. The NCLEX report and two other pieces of this app inject
       their own <style> when they are first needed, each with max-width rules in it. The first
       version of this check opened NCLEX and expected the rule count to rise; it did not, because
       that particular sheet is injected at boot -- an assertion about someone else's timing. So
       inject one here and assert the mechanism directly: a rule that is FALSE at this viewport
       (444 < 466) must be found, shifted, and TAKE EFFECT (444 + 84 >= 466). */
    const inj = await A.page.evaluate(async () => {
      const before = rcSafeArea().rulesFound;
      const st = document.createElement('style');
      st.textContent = '@media(max-width:444px){#rc-inset-probe{outline:7px solid red}}';
      document.head.appendChild(st);
      await new Promise(r => setTimeout(r, 150));
      const after = rcSafeArea();
      const w = getComputedStyle(document.getElementById('rc-inset-probe')).outlineWidth;
      st.remove();
      return { before, found: after.rulesFound, shifted: after.rulesShifted, w };
    });
    ok(inj.found === inj.before + 1 && inj.shifted === inj.found && inj.w === '7px',
       `J ${label}: a stylesheet injected after load is found, shifted, and takes effect`, JSON.stringify(inj));
    allErrs.push(...A.errs.map(e => `equiv: ${e}`), ...B.errs.map(e => `equiv: ${e}`));
    await A.ctx.close(); await B.ctx.close();
    if (!bad0) out.push('  all clear');
    return out;
  }

  /* ------------------------------------------------------------ L: a fold, in the middle of a session */
  async function runFold() {
    const out = ['', 'L  the insets change while the app is running (a fold, a rotation)'];
    let bad0 = 0;
    const ok = (good, what, detail) => { if (!good) bad0++; tally(out, good, what, detail); };
    const A = await open(466, 678, { right: 84, bottom: 21 }); await dismiss(A.page);
    await A.page.evaluate(() => { root('library'); go('detail', 'chf'); });
    await A.page.waitForTimeout(500);
    const read = () => A.page.evaluate(() => { const a = document.querySelector('.app').getBoundingClientRect(), n = document.querySelector('.nav').getBoundingClientRect();
      return { app: [Math.round(a.left), Math.round(a.right)], nav: [Math.round(n.left), Math.round(n.right)], sa: rcSafeArea(),
               view: stack[stack.length - 1].v + ':' + stack[stack.length - 1].id, sw: document.documentElement.scrollWidth, iw: innerWidth }; });
    const closed = await read();
    ok(closed.app[1] <= 382 && closed.nav[1] <= 382 && closed.sa.rulesShifted > 0, 'L closed: content and tab bar end at the strip',
       `app ${closed.app} nav ${closed.nav} shifted ${closed.sa.rulesShifted}`);
    /* open it: the display becomes 669x951 with ordinary top and bottom bars and no side strip */
    await A.page.setViewportSize({ width: 669, height: 951 });
    await A.cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 54, right: 0, bottom: 21, left: 0 } });
    await A.page.evaluate(() => window.dispatchEvent(new Event('resize')));
    await A.page.waitForTimeout(700);
    const opened = await read();
    ok(opened.sa.rulesShifted === 0 && opened.sa.usable === 669, 'L opened: every threshold is back where it shipped', JSON.stringify(opened.sa));
    ok(opened.view === closed.view, 'L opened: still on the same condition', `${closed.view} -> ${opened.view}`);
    ok(opened.sw <= opened.iw + 0.5, 'L opened: no sideways overflow', `${opened.sw}/${opened.iw}`);
    /* and close it again, with the strip on the OTHER side this time */
    await A.page.setViewportSize({ width: 466, height: 678 });
    await A.cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 0, right: 0, bottom: 21, left: 84 } });
    await A.page.evaluate(() => window.dispatchEvent(new Event('resize')));
    await A.page.waitForTimeout(700);
    const again = await read();
    ok(again.app[0] >= 84 && again.nav[0] >= 84 && again.sa.rulesShifted === again.sa.rulesFound && again.sa.usable === 382,
       'L closed again, strip on the left: content and tab bar start after it', `app ${again.app} nav ${again.nav} ${JSON.stringify(again.sa)}`);
    ok(again.view === closed.view, 'L closed again: still on the same condition', again.view);
    allErrs.push(...A.errs.map(e => `fold: ${e}`));
    await A.ctx.close();
    if (!bad0) out.push('  all clear');
    return out;
  }

  try {
    await waitFor(PORT);
    browser = await chromium.launch({ executablePath: pw.CHROME, args: ['--no-sandbox'] });

    const jobs = [];
    for (const d of DEVICES) if (!ONLY || d[0].toLowerCase().includes(ONLY.toLowerCase())) jobs.push(() => runDevice(d));
    if (!ONLY || /duo|equiv/i.test(ONLY)) {
      jobs.push(() => runEquivalence(['on the right', { right: 84 }, 0]));
      jobs.push(() => runEquivalence(['on the left', { left: 84 }, 84]));
      jobs.push(() => runFold());
    }
    /* Four at a time. Each job owns its own browser contexts, so they do not see each other. */
    const results = new Array(jobs.length);
    let next = 0;
    const worker = async () => { for (;;) { const i = next++; if (i >= jobs.length) return;
      try { results[i] = await jobs[i](); } catch (e) { fail++; failures.push(`job ${i} threw: ${e.message.split('\n')[0]}`); results[i] = ['', `job ${i} threw: ${e.message}`]; } } };
    await Promise.all(Array.from({ length: Math.min(4, jobs.length) }, worker));
    for (const r of results) for (const line of r) console.log(line);
  } finally {
    if (browser) await browser.close();
    sim.kill();
  }

  console.log('');
  tally({ push: l => console.log(l) }, allErrs.length === 0, 'K zero page errors', allErrs.slice(0, 3).join(' | '));
  console.log(`\n${pass} passed, ${fail} failed` + (notRun.length ? `, ${notRun.length} NOT RUN` : ''));
  if (notRun.length) { console.log('\nnot run (these asserted nothing this time -- run again before trusting the total):'); for (const n of notRun) console.log('  ' + n); }
  if (fail) {
    console.log('\nfailures:');
    for (const f of failures.slice(0, 60)) console.log('  ' + f);
    if (failures.length > 60) console.log(`  ... and ${failures.length - 60} more`);
  } else {
    console.log('The iPhone Duo rows are a MODEL: Apple publishes no inset values. What this proves is that the');
    console.log('layout follows whatever insets it is given, on either side. Read the real ones off the');
    console.log('simulator before archiving -- step 4 of the 1.1 section in native/MAC-RUNBOOK.md: rcSafeArea(),');
    console.log('in each of four postures.');
  }
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
