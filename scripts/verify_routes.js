#!/usr/bin/env node
/**
 * verify_routes.js — the six one-segment routes must agree in FIVE places.
 *
 *   node scripts/verify_routes.js <web-clone> [--manifest <AndroidManifest.xml>]
 *
 * ANDROID-RUNBOOK §7 states the invariant and why it matters: "Any new one-segment route has to be
 * added in five places: the RC_ROOT regex, RC_OPEN_ROUTES, _redirects, the AASA and now here. One
 * omission is a dead link on one platform." Nothing enforced it, and every one of the five fails
 * SILENTLY and differently:
 *
 *   RC_ROOT regex    omission -> <base> becomes that folder, every content/*.json 404s, and the app
 *                    boots to "Content didn't load" with no page error because the loader catches it
 *   RC_OPEN_ROUTES   omission -> the login wall eats the share link; the recipient sees a sign-in
 *                    form instead of the condition. This is what forced the v76 wall removal.
 *   _redirects       omission -> Netlify 404s before the app ever loads
 *   AASA             omission -> the iOS app does not claim the link; Safari opens it instead
 *   intent filter    omission -> the Android app does not claim it; Chrome opens it instead
 *
 * So a missing route never throws. It just quietly stops working on ONE surface, which is the
 * hardest kind of breakage to notice and the easiest to ship.
 *
 * By default the Android side is read from native/android/intent-filters.xml, the canonical source
 * in this repo, AND from the real AndroidManifest.xml when the project is beside this repo
 * ($RC_NATIVE_REPO, ../rounds-codex-native, or ../rounds-codex-ios -- the folder's name on the
 * Mac). --manifest <file> checks that one file instead.
 *
 * THE HOST IS PART OF THE INVARIANT -- rewritten 2026-12-01. This script used to assert that the
 * filter named roundscodex.com and nothing else, and it PASSED on a project in which no shared
 * link could open the app: every link the app shares is on RC_SHARE_ORIGIN, which is
 * rounds-codex.netlify.app, and that is where assetlinks.json is served. The guard was enforcing
 * the mistake. It now asserts what the claim is FOR:
 *
 *   - the filter names exactly one host, and it is RC_SHARE_ORIGIN's, read from the web tree;
 *   - that web tree -- which is the site at that host -- carries /.well-known/assetlinks.json
 *     for this package (native/store-ids.json), with at least one SHA-256 fingerprint.
 *
 * One host, because of Android's own rule: on Android 11 and lower "verification fails if even
 * one host cannot be verified" (developer.android.com/training/app-links/add-applinks, read
 * 2026-12-01). A second host is only safe once its site serves the file too.
 *
 * Run against the filter as it stood on 2026-12-01 (roundscodex.com) this fails, naming the host.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = process.argv[2];
const mi = process.argv.indexOf('--manifest');
const REFERENCE = path.join(__dirname, '..', 'native', 'android', 'intent-filters.xml');
const MANIFEST = mi > -1 ? process.argv[mi + 1] : REFERENCE;
if (!ROOT) {
  console.error('usage: verify_routes.js <web-clone> [--manifest <AndroidManifest.xml>]');
  process.exit(2);
}
/* The project's own manifest, when it is on this machine: what ships, not what was meant. */
const REL = ['android', 'app', 'src', 'main', 'AndroidManifest.xml'];
const SHIPPED = mi > -1 ? null : [
  process.env.RC_NATIVE_REPO ? [path.join(process.env.RC_NATIVE_REPO, ...REL), '$RC_NATIVE_REPO'] : null,
  [path.join(__dirname, '..', '..', 'rounds-codex-native', ...REL), '../rounds-codex-native'],
  [path.join(__dirname, '..', '..', 'rounds-codex-ios', ...REL), '../rounds-codex-ios'],
].filter(Boolean).find(([p]) => fs.existsSync(p)) || null;

const read = p => fs.readFileSync(p, 'utf8');
const sorted = set => [...set].sort().join(' ');
let failures = 0;
const sources = {};

function record(name, letters, detail) {
  sources[name] = { set: new Set(letters), detail };
}

/* --- 1 & 2: the two regexes in index.html ------------------------------------------------- */
const html = read(path.join(ROOT, 'index.html'));
const OPEN_RE = /RC_OPEN_ROUTES\s*=\s*\/\^\\\/\(([a-z|]+)\)\\\/\//;
const om = html.match(OPEN_RE);
if (om) record('RC_OPEN_ROUTES', om[1].split('|'), om[0].slice(0, 60));
else { console.error('FAIL: RC_OPEN_ROUTES not found in index.html'); failures++; }

/* RC_ROOT is matched by the SHAPE of its regex literal, not by an assignment to a name: the
   declaration has moved between releases and is minified, so anchoring on "RC_ROOT=" is brittle.
   Both route regexes are the same literal, so take the first that is not the RC_OPEN_ROUTES one. */
const lits = [...html.matchAll(/\/\^\\\/\(([a-z|]+)\)\\\/\//g)].map(m => m[1]);
if (lits.length) record('RC_ROOT regex', lits[0].split('|'), `${lits.length} route literal(s) in file`);
else { console.error('FAIL: no route regex literal found in index.html'); failures++; }

/* --- 3: _redirects ------------------------------------------------------------------------ */
const red = read(path.join(ROOT, '_redirects'));
record('_redirects',
  [...red.matchAll(/^\/([a-z])\/\*\s+\/index\.html\s+200/gm)].map(m => m[1]),
  `${red.split('\n').filter(l => l.trim() && !l.startsWith('#')).length} rule line(s)`);

/* --- 4: the AASA -------------------------------------------------------------------------- */
const aasaPath = path.join(ROOT, '.well-known', 'apple-app-site-association');
const aasa = JSON.parse(read(aasaPath));
const comps = (((aasa.applinks || {}).details || [])[0] || {}).components || [];
record('AASA', comps.map(c => (String(c['/'] || '').match(/^\/([a-z])\/\*$/) || [])[1]).filter(Boolean),
  `${comps.length} component(s)`);

/* --- 5: the Android intent filter --------------------------------------------------------- */
const mani = read(MANIFEST);
record('intent filter',
  [...mani.matchAll(/android:pathPrefix\s*=\s*"\/([a-z])\/"/g)].map(m => m[1]),
  path.basename(MANIFEST));

/* --- the comparison ----------------------------------------------------------------------- */
const names = Object.keys(sources);
const ref = sources[names[0]];
console.log('route sets:');
for (const n of names) console.log(`  ${n.padEnd(16)} ${sorted(sources[n].set).padEnd(14)} (${sources[n].detail})`);

for (const n of names.slice(1)) {
  const a = ref.set, b = sources[n].set;
  const missing = [...a].filter(x => !b.has(x));
  const extra   = [...b].filter(x => !a.has(x));
  if (missing.length || extra.length) {
    failures++;
    console.error(`FAIL: ${n} disagrees with ${names[0]}` +
      (missing.length ? ` -- missing ${missing.join(',')}` : '') +
      (extra.length   ? ` -- unexpected ${extra.join(',')}` : ''));
  }
}

/* Android-specific assertions that are not about the route set. */
const som = html.match(/RC_SHARE_ORIGIN='https:\/\/([a-z0-9.-]+)'/);
const SHARE_HOST = som ? som[1] : null;
if (!SHARE_HOST) { console.error('FAIL: RC_SHARE_ORIGIN not found in index.html -- cannot tell which host shared links use'); failures++; }

function checkAndroid(text, label) {
  const xml = text.replace(/<!--[\s\S]*?-->/g, '');          // prose in a comment is not a claim
  if (!/android:autoVerify\s*=\s*"true"/.test(xml)) {
    console.error(`FAIL: ${label}: no intent filter with android:autoVerify="true" -- links open a chooser dialog`);
    failures++;
  }
  /* hosts of the VERIFIED filter(s) only: a manifest may carry other filters */
  const filters = [...xml.matchAll(/<intent-filter[^>]*android:autoVerify\s*=\s*"true"[^>]*>[\s\S]*?<\/intent-filter>/g)].map(m => m[0]);
  const hosts = [...new Set(filters.flatMap(f => [...f.matchAll(/android:host\s*=\s*"([^"]+)"/g)].map(m => m[1])))];
  if (SHARE_HOST && !(hosts.length === 1 && hosts[0] === SHARE_HOST)) {
    console.error(`FAIL: ${label}: the verified filter names [${hosts.join(', ') || 'no host'}], but every shared link is on ${SHARE_HOST}.` +
      (hosts.includes(SHARE_HOST) ? '\n      A second host is only safe once its own site serves assetlinks.json: on Android 11 and lower one unverifiable host fails them all.'
                                  : '\n      So no shared link can open the app -- Android hands it to the browser.'));
    failures++;
  } else if (SHARE_HOST) {
    console.log(`  ok   ${label}: claims ${hosts[0]}, the host shared links use`);
  }
  const letters = new Set([...xml.matchAll(/android:pathPrefix\s*=\s*"\/([a-z])\/"/g)].map(m => m[1]));
  const want = sources['RC_OPEN_ROUTES'] ? sources['RC_OPEN_ROUTES'].set : new Set();
  const miss = [...want].filter(x => !letters.has(x)), extra = [...letters].filter(x => !want.has(x));
  if (miss.length || extra.length) {
    console.error(`FAIL: ${label}: path prefixes disagree with the app's routes` + (miss.length ? ` -- missing ${miss.join(',')}` : '') + (extra.length ? ` -- unexpected ${extra.join(',')}` : ''));
    failures++;
  }
}
console.log('\nAndroid App Links:');
checkAndroid(mani, path.basename(MANIFEST));
if (SHIPPED) checkAndroid(read(SHIPPED[0]), `the project's manifest (${SHIPPED[1]})`);
else if (mi < 0) console.log('  --   the project\'s own AndroidManifest.xml is not on this machine; only the reference copy was checked');

/* ...and the file that host has to serve. The web tree IS the site at that host. */
{
  const ids = JSON.parse(read(path.join(__dirname, '..', 'native', 'store-ids.json')));
  const pkg = ids.playPackage;
  const al = path.join(ROOT, '.well-known', 'assetlinks.json');
  let entry = null, why = '';
  if (!fs.existsSync(al)) why = 'the web tree has no .well-known/assetlinks.json';
  else {
    try {
      const j = JSON.parse(read(al));
      entry = (Array.isArray(j) ? j : []).find(e => e && e.target && e.target.namespace === 'android_app' && e.target.package_name === pkg
        && (e.relation || []).includes('delegate_permission/common.handle_all_urls'));
      if (!entry) why = `assetlinks.json has no handle_all_urls entry for ${pkg}`;
      else if (!(entry.target.sha256_cert_fingerprints || []).some(f => /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(f))) { why = 'its entry carries no SHA-256 fingerprint in upper-case colon form'; entry = null; }
    } catch (e) { why = 'assetlinks.json is not valid JSON: ' + e.message; }
  }
  if (entry) console.log(`  ok   the site carries assetlinks.json for ${pkg} (${entry.target.sha256_cert_fingerprints.length} fingerprint(s))`);
  else { console.error(`FAIL: ${why} -- Android cannot verify the claim, so links open the browser`); failures++; }
}

if (failures) { console.error(`\n${failures} FAILED`); process.exit(1); }
console.log(`\nall five sources agree on: ${sorted(ref.set)}`);
