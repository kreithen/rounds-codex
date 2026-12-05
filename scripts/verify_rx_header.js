#!/usr/bin/env node
/* verify_rx_header.js <site-root>
 *
 * The regression guard for scripts/fix_rx_header_count.js: the Rx tab's header states ONE number of
 * drugs, and it is the number of drugs in the list underneath it.
 *
 * RUN IT AGAINST THE PRE-FIX TREE AND IT FAILS -- 10 of its 22 checks, on v153. That tree's header
 * read "The 200 essential drugs ... All 300 essential drugs live." over a list of 300, and it had
 * done since the list grew, because nothing read the sentence: verify_listing_counts.js reads the
 * store listings and the landing page, never the app's own screens, and read_shipped_counts.js
 * derives the truth without checking that anything uses it.
 *
 * CALIBRATED AGAINST TWO WRONG FIXES AS WELL, each built on a scratch copy of v153 (2026-12-02):
 *   the obvious one -- 300 typed in place of 200, status sentence dropped    4 checks fail
 *       (the page looks right today; "counted, not typed" and the two empty-list cases catch it)
 *   counted, but with no thought for an empty list -- "The 0 essential drugs"  exactly 2 fail
 * and the shipped fix passes 22 of 22. A guard that only told v153 from v154 would have passed
 * the first of those, and the first of those is the same defect with a later expiry date.
 *
 * WHY A BROWSER AND NOT A GREP. After the fix there is no number in the bytes to grep for -- the
 * page counts RX_DATA when it paints. So the only thing that can be checked is what a reader is
 * shown, and it is checked FOUR ways, because "the header says 300" is true of a correct build and
 * equally true of a build that has 300 typed into it:
 *
 *   1  the shipped content   the sentence states one number; it is content/drugs.json's length
 *                            (read off disk here, a second record), RX_DATA.length in the page,
 *                            and the count under the search box -- all four agree
 *   2  A DIFFERENT LIST      the same page is served a drug file seven entries shorter, and the
 *                            sentence must say that number. This is the check that separates
 *                            "counted" from "typed": a literal of any value fails it
 *   3  a list that is LATE   the tab bar is static markup and answers a tap before the content
 *                            has arrived. The page painted then must not claim a number of drugs
 *                            it does not have -- not 300, and not 0 -- and must correct itself
 *                            when the file lands, without the reader doing anything
 *   4  a list that NEVER     the loader's "Content didn't load" state. The Rx tab still opens.
 *      comes                 Same rule: no number
 *
 * Cases 2-4 run with service workers blocked. The worker is network-first with a cache fallback,
 * so in a context that has one, a withheld drugs.json is quietly answered from Cache Storage and
 * the state under test never happens (CLAUDE.md, "Beware the service worker when testing failure
 * paths").
 *
 * ALSO CHECKED, each because it is a way this could be right on the page and wrong in fact:
 *   - the stale sentence is gone from the bytes, not merely unreachable;
 *   - rxHTML() writes no number beside the word "drugs" at all -- including the placeholder under
 *     the search box, which rxRender() overwrites before it is ever painted;
 *   - the tap reaches the page THROUGH the real Rx tab, with a trusted click, after a hit-test: an
 *     overlay eating the tap is how months of runs missed the login wall;
 *   - the sentence fits its box at 320, 390 and 430 px;
 *   - a search narrows the count under the box and leaves the sentence alone. The header is the
 *     size of the reference, not of the current filter.
 *
 * WHAT THIS DOES NOT SHOW: how WebKit lays the sentence out. Chromium only, like every guard here.
 *
 * Own sim on 8921. No request leaves the machine.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');

const HERE = __dirname;
const ROOT = process.argv[2];
if (!ROOT) { console.error('usage: verify_rx_header.js <site-root>'); process.exit(2); }

let pw;
try { pw = require(path.join(HERE, 'lib', 'pw.js')); } catch (e) { console.error(e.message); process.exit(2); }
let chromium;
try { ({ chromium } = pw.load()); } catch (e) { console.error(e.message); process.exit(2); }
const { seedAuth } = require(path.join(HERE, 'rc_test_auth.js'));

const PORT = 8921;
const SHORT_BY = 7;            /* how many entries case 2 withholds; any number that is not 0 */
const TAB = '#nav button[data-v="rx"]';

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

/* Every whole number in a sentence, commas removed: "1,234 drugs" is one number, not two. */
const numbersIn = text => (text.match(/\d[\d,]*/g) || []).map(t => Number(t.replace(/,/g, '')));

/* What the reader is shown. Runs in the page. */
const READ = () => {
  const e = document.querySelector('.rxh-s');
  const c = document.getElementById('rxcnt');
  const t = document.getElementById('toast');
  return {
    head: e ? e.textContent.replace(/\s+/g, ' ').trim() : null,
    fits: e ? e.scrollWidth <= e.clientWidth && e.getBoundingClientRect().height > 0 : false,
    lines: e ? Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight)) : 0,
    rxcnt: c ? c.textContent.trim() : null,
    loaded: typeof RX_DATA === 'object' ? RX_DATA.length : -1,
    cards: document.querySelectorAll('#rxlist .rxcard').length,
    toast: t && t.classList.contains('show') ? t.textContent : '',
  };
};

(async () => {
  console.log('--- verify_rx_header.js ---');
  console.log(`  ${ROOT}\n`);

  /* ---- the bytes -------------------------------------------------------------------------------- */
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const drugsRaw = fs.readFileSync(path.join(ROOT, 'content', 'drugs.json'), 'utf8');
  const SHIPPED = JSON.parse(drugsRaw).length;
  ok(Number.isInteger(SHIPPED) && SHIPPED > SHORT_BY, 'content/drugs.json is a list of drugs', `${SHIPPED} entries`);

  ok(!html.includes('200 essential drugs'), 'the stale "200 essential drugs" is gone from the bytes');
  ok(!/drugs live/.test(html), 'the build-phase status sentence is gone from the bytes');
  const at = html.indexOf('function rxHTML(){');
  const end = html.indexOf('\nfunction rxInit(){', at);
  const fn = at >= 0 && end > at ? html.slice(at, end) : '';
  const literal = fn.match(/\d[\d,]*\s*(?:<\/b>\s*)?(?:essential\s+)?drugs/i);
  ok(!!fn && !literal, 'rxHTML() writes no number beside the word "drugs"',
     !fn ? 'rxHTML() not found' : literal ? `it has ${JSON.stringify(literal[0])} typed into it` : '');

  if (!(await portFree(PORT))) { console.error(`port ${PORT} is already serving something`); process.exit(2); }
  const sim = spawn(process.execPath, [path.join(HERE, 'netlifysim.js'), ROOT, String(PORT)], { stdio: 'ignore' });
  let browser;
  const allErrs = [];

  /* A page a real visitor could be on: a session, the disclaimer accepted by clicking it. */
  async function open(opts) {
    const ctx = await browser.newContext(Object.assign(
      { viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }, opts.context || {}));
    await seedAuth(ctx);
    const page = await ctx.newPage();
    page.on('pageerror', e => allErrs.push(`${opts.label}: ${e}`));
    if (opts.route) await page.route('**/content/drugs.json', opts.route);
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: opts.waitUntil || 'networkidle' });
    const gate = await page.waitForSelector('#rc-gate-ok', { timeout: 4000 }).catch(() => null);
    if (gate) await gate.click();
    return { ctx, page };
  }
  /* The real tab, with a trusted click, and only if the tab is what is under the finger. */
  async function tapRx(page) {
    const hit = await page.evaluate(sel => {
      const b = document.querySelector(sel); if (!b) return false;
      const r = b.getBoundingClientRect();
      const e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      return r.width > 0 && !!e && (e === b || b.contains(e));
    }, TAB);
    if (!hit) return false;
    await page.click(TAB);
    await page.waitForSelector('.rxh-s', { timeout: 5000 });
    await page.waitForTimeout(200);
    return true;
  }

  try {
    await waitFor(PORT);
    browser = await chromium.launch({ executablePath: pw.CHROME, args: ['--no-sandbox'] });

    /* ---- 1. the shipped content ------------------------------------------------------------------ */
    console.log('\n  1. the shipped content');
    {
      const { ctx, page } = await open({ label: 'shipped' });
      await page.waitForFunction(() => typeof RX_DATA === 'object' && RX_DATA.length > 0, null, { timeout: 20000 });
      const tapped = await tapRx(page);
      ok(tapped, 'the Rx tab is under the tap and opens the page');
      const s = tapped ? await page.evaluate(READ) : { head: '', rxcnt: null, loaded: -1, cards: 0 };
      console.log(`       reads: ${JSON.stringify(s.head)}`);
      const nums = numbersIn(s.head || '');
      ok(nums.length === 1, 'the sentence states exactly one number',
         nums.length === 1 ? String(nums[0]) : `it states ${nums.length}: ${nums.join(' and ') || 'none'}`);
      ok(nums.length > 0 && nums.every(n => n === SHIPPED), 'every number in it is the number of drugs shipped',
         `sentence ${nums.join(', ') || '-'} / content/drugs.json ${SHIPPED}`);
      ok(s.loaded === SHIPPED && s.rxcnt === String(SHIPPED) && s.cards === SHIPPED,
         'the page loaded that many, lists that many, and the count under the search box agrees',
         `RX_DATA ${s.loaded} / cards ${s.cards} / #rxcnt ${s.rxcnt}`);
      ok(!s.toast, 'nothing was toasted');

      /* A search narrows the list and its count; the header is not a filter readout. */
      if (tapped) {
        await page.fill('#rxq', 'statin');
        await page.waitForTimeout(150);
        const f = await page.evaluate(READ);
        const fn2 = numbersIn(f.head || '');
        ok(Number(f.rxcnt) > 0 && Number(f.rxcnt) < SHIPPED && f.cards === Number(f.rxcnt) &&
           fn2.length === 1 && fn2[0] === SHIPPED,
           'a search narrows the count under the box and leaves the sentence alone',
           `"statin": ${f.rxcnt} listed, sentence still ${fn2.join(', ') || '-'}`);
      }
      await ctx.close();

      /* The sentence fits its box on the narrowest phone, the commonest and the widest. */
      for (const w of [320, 390, 430]) {
        const o = await open({ label: `${w}px`, context: { viewport: { width: w, height: 800 } } });
        await o.page.waitForFunction(() => typeof RX_DATA === 'object' && RX_DATA.length > 0, null, { timeout: 20000 });
        const t = await tapRx(o.page);
        const m = t ? await o.page.evaluate(READ) : { fits: false, lines: 0 };
        ok(t && m.fits && m.lines >= 1 && m.lines <= 3, `at ${w}px the sentence fits its box`, `${m.lines} line(s)`);
        await o.ctx.close();
      }
    }

    /* ---- 2. a different list ---------------------------------------------------------------------- */
    console.log(`\n  2. the same page, given a drug list ${SHORT_BY} entries shorter`);
    {
      const shorter = JSON.parse(drugsRaw).slice(0, SHIPPED - SHORT_BY);
      const { ctx, page } = await open({
        label: 'shorter list', context: { serviceWorkers: 'block' },
        route: route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(shorter) }),
      });
      await page.waitForFunction(() => typeof RX_DATA === 'object' && RX_DATA.length > 0, null, { timeout: 20000 });
      const tapped = await tapRx(page);
      const s = tapped ? await page.evaluate(READ) : { head: '', rxcnt: null, loaded: -1 };
      console.log(`       reads: ${JSON.stringify(s.head)}`);
      const nums = numbersIn(s.head || '');
      ok(s.loaded === SHIPPED - SHORT_BY, `the page really was given ${SHIPPED - SHORT_BY}`, `RX_DATA ${s.loaded}`);
      ok(nums.length === 1 && nums[0] === SHIPPED - SHORT_BY,
         'the sentence follows the list: it is counted, not typed',
         `says ${nums.join(' and ') || 'no number'}, the list has ${s.loaded}`);
      ok(s.rxcnt === String(SHIPPED - SHORT_BY), 'and so does the count under the search box', `#rxcnt ${s.rxcnt}`);
      await ctx.close();
    }

    /* ---- 3. a list that is late ------------------------------------------------------------------- */
    console.log('\n  3. the Rx tab tapped before the drug list has arrived');
    {
      let release; const held = new Promise(r => { release = r; });
      const { ctx, page } = await open({
        label: 'late list', context: { serviceWorkers: 'block' }, waitUntil: 'domcontentloaded',
        route: async route => { await held; route.continue(); },
      });
      const tapped = await tapRx(page);
      const s = tapped ? await page.evaluate(READ) : { head: null, loaded: -1 };
      console.log(`       reads: ${JSON.stringify(s.head)}`);
      ok(tapped && s.loaded === 0, 'the tab opens with nothing loaded yet', `RX_DATA ${s.loaded}`);
      ok(tapped && numbersIn(s.head || '').length === 0, 'the sentence claims no number of drugs it does not have',
         numbersIn(s.head || '').length ? `it says ${numbersIn(s.head).join(' and ')} over an empty list` : '');
      release();
      await page.waitForFunction(() => RX_DATA.length > 0, null, { timeout: 20000 }).catch(() => {});
      await page.waitForTimeout(300);
      const a = await page.evaluate(READ);
      console.log(`       then:  ${JSON.stringify(a.head)}`);
      const an = numbersIn(a.head || '');
      ok(a.loaded === SHIPPED && an.length === 1 && an[0] === SHIPPED && a.rxcnt === String(SHIPPED),
         'when the list lands the page corrects itself, with no tap',
         `sentence ${an.join(', ') || '-'} / #rxcnt ${a.rxcnt} / RX_DATA ${a.loaded}`);
      await ctx.close();
    }

    /* ---- 4. a list that never comes --------------------------------------------------------------- */
    console.log('\n  4. the drug list never arrives');
    {
      const { ctx, page } = await open({
        label: 'no list', context: { serviceWorkers: 'block' }, waitUntil: 'domcontentloaded',
        route: route => route.abort(),
      });
      await page.waitForFunction(() => /Content didn't load/.test(document.getElementById('screen').textContent),
                                 null, { timeout: 20000 }).catch(() => {});
      const said = await page.evaluate(() => /Content didn't load/.test(document.getElementById('screen').textContent));
      ok(said, 'the app says the content did not load');
      const tapped = await tapRx(page);
      const s = tapped ? await page.evaluate(READ) : { head: null, loaded: -1 };
      console.log(`       reads: ${JSON.stringify(s.head)}`);
      ok(tapped && s.loaded === 0 && numbersIn(s.head || '').length === 0,
         'the Rx tab still opens, and its sentence claims no number',
         !tapped ? 'the tab did not open' : numbersIn(s.head || '').length ? `it says ${numbersIn(s.head).join(' and ')} over an empty list` : '');
      await ctx.close();
    }
  } finally {
    if (browser) await browser.close();
    sim.kill();
  }

  console.log('');
  ok(allErrs.length === 0, 'zero page errors', allErrs.slice(0, 3).join(' | '));
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
