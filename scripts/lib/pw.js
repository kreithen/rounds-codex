/* pw.js -- find playwright-core and the browser wherever THIS environment keeps them.
 *
 * WHY THIS EXISTS. Three guards loaded Playwright from one absolute path inside a global install
 * (/opt/node22/lib/node_modules/playwright/node_modules/playwright-core) and twenty-four launched
 * Chromium from one versioned directory (/opt/pw-browsers/chromium-1194/...). Both were true of
 * the container image those scripts were written in. On 2026-11-24 the image moved: the browser
 * directory became chromium-1243 and the nested module path stopped existing. Nothing errored
 * until a guard was run, and then EVERY browser suite failed at require() -- which reads as "the
 * app is broken" in a preflight summary and is nothing of the kind.
 *
 * A path that names a version is a path with an expiry date. The image maintains one stable name
 * for the browser, /opt/pw-browsers/chromium (a symlink to whatever build is installed), and that
 * is the default now; RC_CHROME overrides it. For the module, RC_PW is tried first because it is
 * what the rest of the suite already takes, then ordinary resolution, then the global locations.
 *
 * On failure it says WHAT IT TRIED. "Cannot find module" with one path in it sends the reader to
 * that path; a list of the places looked sends them to the actual question, which is where
 * Playwright lives on this machine.
 */
'use strict';
const path = require('path');
const fs = require('fs');

const CHROME = process.env.RC_CHROME || '/opt/pw-browsers/chromium';

function candidates() {
  const c = [];
  if (process.env.RC_PW) c.push(path.join(process.env.RC_PW, 'node_modules', 'playwright-core'));
  c.push('playwright-core');                                   // ordinary resolution, if installed
  c.push(path.join(process.cwd(), 'node_modules', 'playwright-core'));
  c.push('/opt/node22/lib/node_modules/playwright-core');
  c.push('/opt/node22/lib/node_modules/playwright/node_modules/playwright-core');
  c.push('/opt/node22/lib/node_modules/playwright');           // the full package re-exports it
  return c;
}

function load() {
  const tried = [];
  for (const c of candidates()) {
    try { return require(c); } catch (e) {
      if (e && e.code !== 'MODULE_NOT_FOUND') throw e;         // a real error inside the module
      tried.push(c);
    }
  }
  const msg = 'playwright-core was not found. Looked in:\n  ' + tried.join('\n  ') +
    '\nSet RC_PW to a directory containing node_modules/playwright-core, e.g.\n' +
    '  mkdir -p /tmp/pw && cd /tmp/pw && PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm i playwright-core';
  const err = new Error(msg); err.code = 'RC_NO_PLAYWRIGHT';
  throw err;
}

function browserPresent() { try { return fs.existsSync(CHROME); } catch (e) { return false; } }

module.exports = { load, CHROME, browserPresent, candidates };
