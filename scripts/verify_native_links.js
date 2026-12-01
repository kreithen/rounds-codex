#!/usr/bin/env node
/* verify_native_links.js <payload-dir>
 *
 * In the app builds, a Rounds Codex link the system hands over must land on the page it names.
 * This is the guard for scripts/add_native_links.js, and it runs against a PAYLOAD only: the block
 * it checks is written by the native chain, and the website has no use for it.
 *
 * WHAT IT STANDS IN FOR. In the apps the link arrives through Capacitor's App plugin, as an
 * `appUrlOpen` event that the native side RETAINS until a listener attaches, with getLaunchUrl()
 * as a second way to ask. Neither shell exists in a session, so this plants a `window.Capacitor`
 * that behaves the way the two were READ to behave (the 8.5.x core and @capacitor/app 8.1.2
 * sources) and then drives the real page. What that proves: given the event, the app goes to the
 * right page by its own router. What it cannot prove: that the event arrives. That is one tap on
 * a real phone, and native/MAC-RUNBOOK.md says which tap.
 *
 *   1  WARM. The app is up and a link arrives: every kind of route the app has -- a condition, a
 *      section, a gallery, the gallery index, a guidelines year, Clinical Updates, a calculator,
 *      the calculator index -- lands where the same link lands on the website, with the same
 *      history behind it so Back is not a dead end.
 *   2  ...including when a quiz or the full-screen viewer is in the way.
 *   3  COLD, by the retained event: the link that launched the app is delivered the moment the
 *      page listens, usually before the content has loaded. The router must still honour it.
 *   4  COLD, by getLaunchUrl() alone, if no event ever comes.
 *   5  Both at once is one navigation, and the fallback is not even asked.
 *   6  A RELOAD does not replay the launch link. The native side keeps its last URL for the life
 *      of the process; a page reloaded after a content-process crash must not jump to a link
 *      from hours ago. Nor does a second load in the same session.
 *   7  What is NOT ours is ignored: another host, a path that is not a route, another scheme,
 *      junk. And an id that does not exist changes nothing and throws nothing.
 *   8  Every host the two projects claim is accepted -- read from the same two files the patcher
 *      reads, so a host added to one and not the other fails here.
 *   9  WITHOUT THE PLUGIN nothing registers and the app is exactly as it was. That is the way
 *      back if the plugin has to come out of a build.
 *  10  The same link twice inside a second and a half is one link.
 *  11  Zero page errors.
 *
 * RUN IT AGAINST A PAYLOAD BUILT WITHOUT THE STEP AND IT FAILS: checks 1-5, 8 and 10 all need the
 * app to move, and it does not. Calibration is recorded in app-integration-queue.md.
 *
 * Own sim on 8951.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');

const HERE = __dirname;
const ROOT = process.argv[2];
if (!ROOT) { console.error('usage: verify_native_links.js <payload-dir>'); process.exit(2); }

let pw;
try { pw = require(path.join(HERE, 'lib', 'pw.js')); } catch (e) { console.error(e.message); process.exit(2); }
let chromium;
try { ({ chromium } = pw.load()); } catch (e) { console.error(e.message); process.exit(2); }
const { seedAuth } = require(path.join(HERE, 'rc_test_auth.js'));

const PORT = 8951;
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const SHARE = (html.match(/RC_SHARE_ORIGIN='(https:\/\/[a-z0-9.-]+)'/) || [])[1];
if (!SHARE) { console.error('FAIL: RC_SHARE_ORIGIN not found in the payload'); process.exit(1); }
const strip = xml => xml.replace(/<!--[\s\S]*?-->/g, '');
const iosHosts = [...strip(fs.readFileSync(path.join(HERE, '..', 'native', 'ios-project', 'App.entitlements'), 'utf8')).matchAll(/<string>applinks:([a-z0-9.-]+)<\/string>/g)].map(m => m[1]);
const andHosts = [...strip(fs.readFileSync(path.join(HERE, '..', 'native', 'android', 'intent-filters.xml'), 'utf8')).matchAll(/android:host\s*=\s*"([a-z0-9.-]+)"/g)].map(m => m[1]);
const CLAIMED = [...new Set([...iosHosts, ...andHosts])];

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

/* The stand-in for the bridge. `plugin:false` is a shell with no App plugin; `bridge:false` is a
   plain browser. `retained` are links the native side is holding for the first listener;
   `launch` is what getLaunchUrl() answers. */
const STUB = o => `(function(o){
  var rc = window.__rc = { listeners: [], launchCalls: 0, adds: 0 };
  if (o.bridge === false) return;
  var retained = (o.retained || []).slice();
  var App = {
    addListener: function (ev, cb) {
      rc.adds++;
      if (ev === 'appUrlOpen') {
        rc.listeners.push(cb);
        var r = retained.splice(0);
        r.forEach(function (u) { setTimeout(function () { cb({ url: u }); }, 0); });
      }
      return { remove: function () {} };
    },
    getLaunchUrl: function () { rc.launchCalls++; return Promise.resolve(o.launch ? { url: o.launch } : undefined); }
  };
  window.Capacitor = { getPlatform: function () { return o.platform || 'ios'; }, isNativePlatform: function () { return true; },
                       Plugins: o.plugin === false ? {} : { App: App } };
  window.__emit = function (u) { rc.listeners.forEach(function (cb) { cb({ url: u }); }); return rc.listeners.length; };
})(${JSON.stringify(o || {})});`;

let pass = 0, fail = 0;
const ok = (good, what, detail) => {
  if (good) pass++; else fail++;
  console.log(`  ${good ? 'ok  ' : 'FAIL'} ${what}${detail ? '   ' + detail : ''}`);
};

(async () => {
  console.log('--- verify_native_links.js ---');
  console.log(`  ${ROOT}\n  links are shared on ${SHARE}; the projects claim ${CLAIMED.join(', ')}\n`);

  const has = html.includes('<script id="rc-native-links">');
  ok(has, 'the link handler is in the payload', has ? '' : 'no rc-native-links block -- this payload was built without add_native_links.js');
  ok(CLAIMED.includes(SHARE.replace('https://', '')), 'both projects\' claim files include the host links are shared on', CLAIMED.join(', '));

  if (!(await portFree(PORT))) { console.error(`port ${PORT} is already serving something`); process.exit(2); }
  const sim = spawn(process.execPath, [path.join(HERE, 'netlifysim.js'), ROOT, String(PORT)], { stdio: 'ignore' });
  let browser;
  const allErrs = [];
  const open = async (stub, opts) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    await seedAuth(ctx);
    await ctx.addInitScript(STUB(stub));
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', e => errs.push(String(e)));
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle' });
    await page.evaluate(() => { const g = document.getElementById('rc-gate-ok'); if (g) g.click(); });
    await page.waitForFunction(() => typeof go === 'function' && typeof byId === 'object' && Object.keys(byId).length > 100 && window.RC_READY === true, null, { timeout: 30000 });
    await page.waitForTimeout((opts && opts.settle) || 300);
    return { ctx, page, errs };
  };
  const state = page => page.evaluate(() => {
    const t = stack[stack.length - 1], v = document.getElementById('viewer');
    return { top: t.v + (t.id ? ':' + t.id : ''), trail: stack.map(x => x.v).join('>'), depth: stack.length,
             mode: document.documentElement.getAttribute('data-mode'), spec: (typeof libSpec !== 'undefined' ? libSpec : null),
             viewer: !!(v && v.classList.contains('open')), launchCalls: window.__rc ? window.__rc.launchCalls : null,
             adds: window.__rc ? window.__rc.adds : null, fn: typeof window.rcOpenLink };
  });
  const emit = async (page, url, wait) => { const n = await page.evaluate(u => (window.__emit ? window.__emit(u) : -1), url); await page.waitForTimeout(wait || 450); return n; };

  try {
    await waitFor(PORT);
    browser = await chromium.launch({ executablePath: pw.CHROME, args: ['--no-sandbox'] });

    /* ---- 1: warm, every kind of route ------------------------------------------------------- */
    {
      const { ctx, page, errs } = await open({});
      const first = await state(page);
      ok(first.fn === 'function' && first.adds >= 1, 'with the plugin present the app listens for links', `rcOpenLink is a ${first.fn}, ${first.adds} listener(s) added`);
      const ROUTES = [
        ['/c/chf',        s => s.top === 'detail:chf' && s.trail === 'library>detail',                       'a condition, with the library behind it'],
        ['/s/cardiac',    s => s.top === 'library' && s.spec === 'Cardiac',                                  'a section: the library filtered to it'],
        ['/g/dvt',        s => s.top === 'gallery:dvt' && s.trail === 'library>detail>gallery',              'a gallery, with its condition behind it'],
        ['/g/',           s => s.top === 'galleries' && s.trail === 'library>galleries',                     'the gallery index'],
        ['/r/anes-2025',  s => s.top === 'resguide:anes|2025' && s.mode === 'resident' && s.depth === 3,     'a guidelines year, in resident mode'],
        ['/u/',           s => s.top === 'clinupd' && s.trail === 'library>clinupd',                         'Clinical Updates'],
        ['/x/bmi-bsa',    s => s.top === 'calcone:bmi-bsa' && s.trail === 'library>calc>calcone',            'one calculator, with the index behind it'],
        ['/x/',           s => s.top === 'calc' && s.trail === 'library>calc',                               'the calculator index'],
      ];
      for (const [p, good, what] of ROUTES) {
        await page.evaluate(() => { root('about'); });            // somewhere else first, so arriving is visible
        await page.waitForTimeout(1600);                          // and outside the duplicate window
        await emit(page, SHARE + p);
        const s = await state(page);
        ok(good(s), `warm: ${p} lands on ${what}`, `${s.top}  [${s.trail}]${s.spec ? '  section ' + s.spec : ''}`);
      }

      /* ---- 2: with something in the way ----------------------------------------------------- */
      await page.evaluate(() => { setMode('nursing'); root('library'); go('detail', 'dvt'); go('quiz', 'dvt'); });
      await page.waitForTimeout(1600);
      await emit(page, SHARE + '/c/copd');
      let s = await state(page);
      ok(s.top === 'detail:copd' && s.trail === 'library>detail', 'warm: a link arriving during a quiz leaves the quiz for the page it names', `${s.top}  [${s.trail}]`);
      await page.evaluate(() => { root('library'); go('detail', 'dvt'); go('gallery', 'dvt'); openViewer('dvt', 2); });
      await page.waitForTimeout(1600);
      const wasOpen = (await state(page)).viewer;
      await emit(page, SHARE + '/c/asthma');
      s = await state(page);
      ok(wasOpen && s.top === 'detail:asthma' && !s.viewer, 'warm: a link arriving over the full-screen viewer closes it and lands', `viewer was open: ${wasOpen}; now ${s.top}, viewer open: ${s.viewer}`);

      /* ---- 7: what is not ours ---------------------------------------------------------------- */
      await page.evaluate(() => { root('rx'); }); await page.waitForTimeout(300);
      const REJECT = ['https://example.com/c/chf', SHARE + '/about', SHARE + '/', 'roundscodex://c/chf', 'not a url', SHARE.replace('https://', 'ftp://') + '/c/chf', 'https://rounds-codex.netlify.app.evil.example/c/chf'];
      const ret = await page.evaluate(list => list.map(u => window.rcOpenLink ? window.rcOpenLink(u) : null), REJECT);
      await page.waitForTimeout(400);
      s = await state(page);
      ok(ret.every(r => r === false) && s.top === 'rx', 'a link that is not ours is refused and nothing moves', `${REJECT.length} tried: ${JSON.stringify(ret)}; still on ${s.top}`);
      await page.waitForTimeout(1600);
      await emit(page, SHARE + '/c/no-such-condition-zz');
      s = await state(page);
      ok(s.top === 'rx' && errs.length === 0, 'a route with an id that does not exist changes nothing and throws nothing', `on ${s.top}, ${errs.length} page error(s)`);

      /* ---- 8: every claimed host -------------------------------------------------------------- */
      for (const h of CLAIMED) {
        await page.evaluate(() => { root('about'); }); await page.waitForTimeout(1600);
        await emit(page, `https://${h}/c/chf`);
        s = await state(page);
        ok(s.top === 'detail:chf', `a link on ${h} (claimed by a project) is accepted`, s.top);
      }

      /* ---- 10: one link delivered twice ------------------------------------------------------- */
      await page.evaluate(() => { root('about'); }); await page.waitForTimeout(1600);
      await emit(page, SHARE + '/c/chf', 250);
      await page.evaluate(() => { root('rx'); });                 // the reader moved on at once
      await emit(page, SHARE + '/c/chf', 400);                    // ...and the same link is delivered again
      s = await state(page);
      const dupIgnored = s.top === 'rx';
      await page.waitForTimeout(1700);
      await emit(page, SHARE + '/c/chf');
      const s2 = await state(page);
      ok(dupIgnored && s2.top === 'detail:chf', 'the same link twice inside 1.5s is one link; later it is a new tap', `after the duplicate: ${s.top}; after 1.7s: ${s2.top}`);

      allErrs.push(...errs.map(e => `warm: ${e}`));
      await ctx.close();
    }

    /* ---- 3: cold, by the retained event ------------------------------------------------------- */
    {
      const { ctx, page, errs } = await open({ retained: [SHARE + '/c/chf'] }, { settle: 700 });
      const s = await state(page);
      ok(s.top === 'detail:chf' && s.trail === 'library>detail', 'cold: the link that launched the app, retained until the page listens, lands', `${s.top}  [${s.trail}]`);
      ok(s.launchCalls === 0, 'cold: with the event delivered the fallback is never asked', `getLaunchUrl called ${s.launchCalls} time(s)`);
      allErrs.push(...errs.map(e => `cold/event: ${e}`));
      await ctx.close();
    }
    {
      const { ctx, page, errs } = await open({ retained: [SHARE + '/g/dvt'], platform: 'android' }, { settle: 700 });
      const s = await state(page);
      ok(s.top === 'gallery:dvt' && s.trail === 'library>detail>gallery', 'cold: a gallery link, on the Android shell', `${s.top}  [${s.trail}]`);
      allErrs.push(...errs.map(e => `cold/android: ${e}`));
      await ctx.close();
    }

    /* ---- 4-6: cold by getLaunchUrl, both at once, and no replay --------------------------------- */
    {
      const { ctx, page, errs } = await open({ launch: SHARE + '/c/chf' }, { settle: 1900 });
      let s = await state(page);
      ok(s.top === 'detail:chf' && s.launchCalls === 1, 'cold: with no event, getLaunchUrl() is asked once and the link lands', `${s.top}, asked ${s.launchCalls} time(s)`);
      /* 6a: a reload. The reader has gone back to the library first, and that matters to the
         test: the app keeps the address bar on the page it shows, so a reload taken ON the
         condition comes back to the condition by the ordinary route and proves nothing about
         replay. (The first version of this check did exactly that and "failed" on a working
         build -- the fallback had not been asked at all.) From the library, the only thing that
         could bring the condition back is the launch link. */
      await page.evaluate(() => { root('library'); });
      await page.waitForTimeout(400);
      await page.reload({ waitUntil: 'networkidle' });
      await page.waitForFunction(() => window.RC_READY === true, null, { timeout: 30000 });
      await page.waitForTimeout(1900);
      s = await state(page);
      ok(s.top === 'library' && s.launchCalls === 0, 'a RELOAD does not replay the launch link', `${s.top}, asked ${s.launchCalls} time(s) after the reload`);
      /* 6b: a second, ordinary load in the same session */
      await page.goto(`http://127.0.0.1:${PORT}/?again=1`, { waitUntil: 'networkidle' });
      await page.waitForFunction(() => window.RC_READY === true, null, { timeout: 30000 });
      await page.waitForTimeout(1900);
      s = await state(page);
      ok(s.top === 'library', 'nor does a second load in the same session', `${s.top}, asked ${s.launchCalls} time(s)`);
      allErrs.push(...errs.map(e => `cold/launch: ${e}`));
      await ctx.close();
    }
    {
      const { ctx, page, errs } = await open({ retained: [SHARE + '/c/chf'], launch: SHARE + '/c/chf' }, { settle: 1900 });
      const s = await state(page);
      ok(s.top === 'detail:chf' && s.trail === 'library>detail' && s.launchCalls === 0, 'cold: delivered both ways it is one navigation', `${s.top}  [${s.trail}], getLaunchUrl asked ${s.launchCalls} time(s)`);
      allErrs.push(...errs.map(e => `cold/both: ${e}`));
      await ctx.close();
    }

    /* ---- 9: no plugin, and no bridge ------------------------------------------------------------ */
    for (const [stub, label] of [[{ plugin: false }, 'a shell with no App plugin'], [{ bridge: false }, 'a plain browser']]) {
      const { ctx, page, errs } = await open(stub, { settle: 1700 });
      const s = await state(page);
      const n = await page.evaluate(() => (window.__rc ? window.__rc.listeners.length : 0));
      ok(s.top === 'library' && n === 0 && s.launchCalls === 0 && errs.length === 0, `${label}: nothing registers and the app is as it was`,
         `${s.top}, ${n} listener(s), getLaunchUrl asked ${s.launchCalls} time(s), ${errs.length} page error(s)`);
      allErrs.push(...errs.map(e => `${label}: ${e}`));
      await ctx.close();
    }
  } finally {
    if (browser) await browser.close();
    sim.kill();
  }

  ok(allErrs.length === 0, 'zero page errors', allErrs.slice(0, 3).join(' | '));
  console.log(`\n${pass} passed, ${fail} failed`);
  console.log('What this cannot show is that the event ARRIVES: that needs the App plugin in a real build and');
  console.log('one tap on a real phone -- native/MAC-RUNBOOK.md, step 5 of the 1.1 section.');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
