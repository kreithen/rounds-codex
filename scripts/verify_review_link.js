#!/usr/bin/env node
/* verify_review_link.js <site-root>
 *
 * The regression guard for scripts/fix_review_link.js.
 *
 * RUN IT AGAINST THE PRE-FIX TREE AND IT FAILS -- "opened 0 store links", on every platform. That
 * is the point of writing it. For four months the About page's "Leave us a review" button answered
 * a tap with a toast saying the app was not in the store yet, in the website and in both store
 * builds, and nothing noticed, because a control whose whole behaviour is a toast looks exactly
 * like a control that works. So this never asks "did something happen". It CLICKS THE REAL BUTTON
 * and records where the page actually tried to send the reader:
 *
 *   window.open(url, target, features)   wrapped before any page script runs
 *   a top-level navigation               caught at the network layer and answered with 204, which
 *                                        is what the Android shell amounts to: the navigation is
 *                                        refused and the app stays where it is
 *
 * and then compares the URL with native/store-ids.json -- the one place the two ids live.
 *
 * SIX PLATFORMS, because the fix is a routing table and each row can be wrong on its own:
 *
 *   1  iPhone, Safari            UA says iPhone, no bridge          App Store, new window
 *   2  Android, Chrome           UA says Android, no bridge         Play, new window
 *   3  desktop                   neither                            App Store, new window
 *   4  the iOS APP ON AN iPAD    bridge says ios, UA SAYS MACINTOSH App Store, new window
 *   5  the ANDROID APP           bridge says android, UA says Mac   Play, TOP-LEVEL NAVIGATION
 *   6  a bridge that says 'web'  with an Android UA                 Play, new window
 *
 * Rows 4 and 5 lie about the user-agent on purpose. An iPad's WKWebView really does call itself a
 * Macintosh, so row 4 is the real case; row 5 gives the Android shell a desktop UA to prove the
 * BRIDGE decides and the user-agent is only the fallback. A fix that sniffed the UA alone passes
 * rows 1-3 and fails both of these.
 *
 * Row 5 also asserts the HOW, not just the where: Capacitor's Android WebView client implements no
 * onCreateWindow, and what it does handle is a top-level navigation (shouldOverrideUrlLoading ->
 * launchIntent -> ACTION_VIEW). So there the page must navigate and must NOT call window.open --
 * and the app must still be alive afterwards.
 *
 * ALSO CHECKED, each because it is a way this fix could be right in the page and wrong in fact:
 *   - nothing is toasted. The stub's only output was a toast; the fix has none.
 *   - the stale sentence is gone from the bytes, not just unreachable.
 *   - store-ids.json agrees with the Capacitor appId and with the App Store URL the live landing
 *     page links to. Two independent records of each id, so a typo in one file is caught.
 *   - the tap reaches the handler THROUGH the real button, with a trusted click, on a page a real
 *     visitor could be on -- not by calling rcReview() from the console.
 *
 * WHAT THIS CANNOT SHOW: that the App Store app opens on its review sheet, or that Play opens from
 * inside the Android shell. No iOS, no WebKit and no Android device exist in a session. This
 * proves the page asks for the right address in the way each shell's source says it handles.
 *
 * No request leaves the machine: both store hosts are intercepted.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');

const HERE = __dirname;
const ROOT = process.argv[2];
if (!ROOT) { console.error('usage: verify_review_link.js <site-root>'); process.exit(2); }

let pw;
try { pw = require(path.join(HERE, 'lib', 'pw.js')); } catch (e) { console.error(e.message); process.exit(2); }
let chromium;
try { ({ chromium } = pw.load()); } catch (e) { console.error(e.message); process.exit(2); }
const { seedAuth } = require(path.join(HERE, 'rc_test_auth.js'));

const PORT = 8971;
const IDS = JSON.parse(fs.readFileSync(path.join(HERE, '..', 'native', 'store-ids.json'), 'utf8'));
const IOS_URL = `https://apps.apple.com/app/id${IDS.appStoreId}?action=write-review`;
const ANDROID_URL = `https://play.google.com/store/apps/details?id=${IDS.playPackage}`;

const UA = {
  iphone:  'Mozilla/5.0 (iPhone; CPU iPhone OS 26_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.5 Mobile/15E148 Safari/604.1',
  android: 'Mozilla/5.0 (Linux; Android 16; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36',
  mac:     'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.5 Safari/605.1.15',
  windows: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36',
};
/* [label, user-agent, what window.Capacitor.getPlatform() returns (null = no bridge),
    expected URL, expected mechanism] */
const CASES = [
  ['iPhone, Safari',                         UA.iphone,  null,      IOS_URL,     'open'],
  ['Android, Chrome',                        UA.android, null,      ANDROID_URL, 'open'],
  ['desktop browser',                        UA.windows, null,      IOS_URL,     'open'],
  ['the iOS app on an iPad (UA: Macintosh)', UA.mac,     'ios',     IOS_URL,     'open'],
  ['the Android app (UA: Macintosh)',        UA.mac,     'android', ANDROID_URL, 'navigate'],
  ["a bridge reporting 'web', Android UA",   UA.android, 'web',     ANDROID_URL, 'open'],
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
        .on('error', () => (++tries > 60 ? rej(new Error('sim did not start')) : setTimeout(tick, 150)));
    };
    tick();
  });
}

let pass = 0, fail = 0;
const ok = (good, what, detail) => {
  if (good) pass++; else fail++;
  console.log(`  ${good ? 'ok  ' : 'FAIL'} ${what}${detail ? '   ' + detail : ''}`);
};

(async () => {
  console.log('--- verify_review_link.js ---');
  console.log(`  ${ROOT}\n`);

  /* ---- the bytes, and the two ids against their second record --------------------------------- */
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  ok(!html.includes('reaches the App Store'), 'the pre-launch sentence is gone from the bytes');
  ok(html.split('onclick="rcReview()"').length - 1 === 1, 'one button calls rcReview()');

  const capCfg = path.join(HERE, '..', 'native', 'ios-project', 'capacitor.config.json');
  if (fs.existsSync(capCfg)) {
    const appId = JSON.parse(fs.readFileSync(capCfg, 'utf8')).appId;
    ok(appId === IDS.playPackage, 'the Play package is the Capacitor appId', `${IDS.playPackage} / ${appId}`);
  }
  const landing = path.join(HERE, '..', 'landing', 'index.html');
  if (fs.existsSync(landing)) {
    const m = fs.readFileSync(landing, 'utf8').match(/RC_APPSTORE_URL\s*=\s*"([^"]+)"/);
    const id = m && (m[1].match(/\/id(\d+)/) || [])[1];
    ok(id === IDS.appStoreId, 'the App Store id is the one the live landing page links to',
       `${IDS.appStoreId} / ${id || 'not found in landing/index.html'}`);
    const pm = fs.readFileSync(landing, 'utf8').match(/play\.google\.com\/store\/apps\/details\?id=([A-Za-z0-9_.]+)/);
    if (pm) ok(pm[1] === IDS.playPackage, 'the Play package is the one the live landing page links to', `${IDS.playPackage} / ${pm[1]}`);
  } else {
    console.log('  --   landing/index.html is not on this checkout; the App Store id has no second record here');
  }

  if (!(await portFree(PORT))) { console.error(`port ${PORT} is already serving something`); process.exit(2); }
  const sim = spawn(process.execPath, [path.join(HERE, 'netlifysim.js'), ROOT, String(PORT)], { stdio: 'ignore' });
  let browser;
  const allErrs = [];
  try {
    await waitFor(PORT);
    browser = await chromium.launch({ executablePath: pw.CHROME, args: ['--no-sandbox'] });

    for (const [label, ua, bridge, wantUrl, wantHow] of CASES) {
      const ctx = await browser.newContext({
        viewport: { width: 390, height: 844 }, userAgent: ua, reducedMotion: 'reduce',
      });
      await seedAuth(ctx);
      /* Before any page script: record window.open instead of opening anything, and stand in for
         the native bridge exactly as far as the page reads it -- one function. */
      await ctx.addInitScript(b => {
        window.__opened = [];
        window.open = function (url, target, features) {
          window.__opened.push({ url: String(url), target: target === undefined ? null : String(target),
                                 features: features === undefined ? null : String(features) });
          return null;
        };
        if (b) window.Capacitor = { getPlatform: function () { return b; }, isNativePlatform: function () { return b !== 'web'; } };
      }, bridge);

      const page = await ctx.newPage();
      const errs = [];
      page.on('pageerror', e => errs.push(String(e)));
      /* Nothing reaches a store. A top-level navigation is answered 204 -- "no content, stay on
         the page you are on" -- which is the observable behaviour of the Android shell refusing
         the navigation after starting the intent. */
      const navs = [];
      await page.route(/^https:\/\/(apps\.apple\.com|play\.google\.com)\//, route => {
        const r = route.request();
        if (r.isNavigationRequest() && r.frame() === page.mainFrame()) navs.push(r.url());
        route.fulfill({ status: 204, body: '' });
      });

      await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle' });
      const gate = await page.$('#rc-gate-ok'); if (gate) await gate.click();
      await page.waitForFunction(() => typeof go === 'function' && typeof byId === 'object' && Object.keys(byId).length > 100,
                                 null, { timeout: 20000 });
      await page.evaluate(() => go('about'));
      await page.waitForSelector('.ab-review', { timeout: 5000 });
      await page.waitForTimeout(250);

      /* What is under the button's centre must be the button: an overlay eating the tap is how
         months of seeded-session runs missed the login wall swallowing every touch. */
      const hit = await page.evaluate(() => {
        const b = document.querySelector('.ab-review'); b.scrollIntoView({ block: 'center' });
        const r = b.getBoundingClientRect();
        const e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        return !!(e && (e === b || b.contains(e)));
      });
      await page.click('.ab-review');           // a real, trusted click
      await page.waitForTimeout(500);

      const state = await page.evaluate(() => ({
        opened: window.__opened,
        toast: (function () { const t = document.getElementById('toast'); return t && t.classList.contains('show') ? t.textContent : ''; })(),
        alive: typeof go === 'function' && !!document.querySelector('.ab-review'),
        platform: typeof rcStorePlatform === 'function' ? rcStorePlatform() : '(no rcStorePlatform)',
      })).catch(e => ({ opened: [], toast: '', alive: false, platform: '(page gone: ' + e.message.split('\n')[0] + ')' }));

      const total = state.opened.length + navs.length;
      const got = wantHow === 'open' ? (state.opened[0] || {}).url : navs[0];
      const viaRight = wantHow === 'open'
        ? state.opened.length === 1 && navs.length === 0
        : navs.length === 1 && state.opened.length === 0;
      const detail = total === 0
        ? `opened 0 store links${state.toast ? `; it toasted "${state.toast.slice(0, 60)}"` : ''}`
        : `${wantHow === 'open' ? 'window.open' : 'navigation'} -> ${got || '(nothing by that route)'}`
          + (viaRight ? '' : `   [window.open x${state.opened.length}, navigation x${navs.length}]`);

      ok(hit && total === 1 && viaRight && got === wantUrl, `${label}`, detail + `   (${state.platform})`);
      if (wantHow === 'open' && state.opened[0]) {
        ok(state.opened[0].target === '_blank' && /noopener/.test(state.opened[0].features || ''),
           `   ...in a new window, with no handle back to the app`, `${state.opened[0].target} ${state.opened[0].features}`);
      }
      if (wantHow === 'navigate') ok(state.alive, '   ...and the app is still there afterwards');
      ok(!state.toast, '   ...and nothing was toasted', state.toast ? `"${state.toast.slice(0, 70)}"` : '');
      if (errs.length) allErrs.push(...errs.map(e => `${label}: ${e}`));
      await ctx.close();
    }
  } finally {
    if (browser) await browser.close();
    sim.kill();
  }

  ok(allErrs.length === 0, 'zero page errors', allErrs.slice(0, 3).join(' | '));
  console.log(`\n${pass} passed, ${fail} failed`);
  console.log(`  iOS      ${IOS_URL}`);
  console.log(`  Android  ${ANDROID_URL}`);
  if (!fail) console.log('NOT shown here: the App Store app opening on its review sheet, and Play opening from the\nAndroid shell. Tap the button once on each phone after the build ships.');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
