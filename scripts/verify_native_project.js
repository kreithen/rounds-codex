#!/usr/bin/env node
/* verify_native_project.js [<native-repo>] [--web <web-clone>]
 *
 * Is the Capacitor project in the state the payload expects? It reads files; it builds nothing.
 *
 * WHY THIS EXISTS. For three months the native project was on one Mac and in no repository, and
 * every statement about it in this repo was an inference. Reading it at last (2026-12-01) found
 * three things in an afternoon, each of which a file-reading check would have caught on day one:
 *
 *   - iOS 1.0 claims applinks:roundscodex.com only, so no shared link opens the app;
 *   - Android 1.0 claims the same wrong host in its intent filter;
 *   - NOTHING HANDS AN OPENED LINK TO THE PAGE. The project has no App plugin, so even with the
 *     claims corrected a tapped link would open the app on whatever page it was last showing --
 *     worse than 1.0, where the same tap opens the browser on the right condition.
 *
 * The payload side of the third is add_native_links.js, and it is INERT without the plugin: it
 * registers nothing and the build looks perfectly healthy. So "is the plugin really in the
 * project, on both platforms, wired the way Capacitor's own tool wires it" has to be asserted
 * somewhere, and the person building cannot be asked to read Package.swift.
 *
 * The project is looked for at <native-repo>, then $RC_NATIVE_REPO, ../rounds-codex-native and
 * ../rounds-codex-ios (the folder's name on the Mac). With none of them present it SKIPS, loudly,
 * rather than passing: exit 0 with a line saying nothing was checked.
 *
 * Run against the project as it stood at 1.1's first preparation (fc2a9b4) it fails 6 checks.
 *
 * AND A FOURTH THING, found 2026-12-02 on the morning of the build, off the physician's terminal:
 * the iOS runtime was 8.5.0, which is INSIDE CVE-2026-103922 (critical). `npm ci` had ended with
 * "2 critical" every time it was run since the advisory was published in August, here and on the
 * Mac, and nobody read past the count -- the other nine findings are in build tools, and that made
 * the tenth easy to file with them. iOS 1.0 shipped on it. Section 1b asserts the runtime is
 * outside the advisory's ranges and that the three places which name its version agree. Against
 * the project as it stood that morning (8b7cf2d) exactly that one check fails.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const HERE = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const wAt = args.indexOf('--web');
const WEB = wAt > -1 ? args[wAt + 1] : null;
const given = args.find((a, i) => !a.startsWith('--') && !(wAt > -1 && i === wAt + 1));
const cand = [
  given ? [given, 'the path given'] : null,
  process.env.RC_NATIVE_REPO ? [process.env.RC_NATIVE_REPO, '$RC_NATIVE_REPO'] : null,
  [path.join(HERE, '..', 'rounds-codex-native'), '../rounds-codex-native'],
  [path.join(HERE, '..', 'rounds-codex-ios'), '../rounds-codex-ios'],
].filter(Boolean).find(([p]) => fs.existsSync(path.join(p, 'capacitor.config.json')));

console.log('--- verify_native_project.js ---');
if (!cand) {
  if (given) { console.error(`FAIL: no capacitor.config.json at ${given}`); process.exit(1); }
  console.log('  SKIPPED: the native project is not on this machine (looked at $RC_NATIVE_REPO, ../rounds-codex-native,');
  console.log('  ../rounds-codex-ios). NOTHING WAS CHECKED. Pass its path to check what will be built.');
  process.exit(0);
}
const [REPO, how] = cand;
console.log(`  ${REPO}   (${how})\n`);

let pass = 0, fail = 0;
const ok = (good, what, detail) => { if (good) pass++; else fail++; console.log(`  ${good ? 'ok  ' : 'FAIL'} ${what}${detail ? '   ' + detail : ''}`); };
const read = rel => { const p = path.join(REPO, rel); return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null; };
const strip = xml => (xml || '').replace(/<!--[\s\S]*?-->/g, '');

/* ---- what the claims are for: the host shared links use -------------------------------------- */
const refFilter = strip(fs.readFileSync(path.join(HERE, 'native', 'android', 'intent-filters.xml'), 'utf8'));
let HOST = (refFilter.match(/android:host\s*=\s*"([a-z0-9.-]+)"/) || [])[1];
if (WEB) {
  const m = fs.readFileSync(path.join(WEB, 'index.html'), 'utf8').match(/RC_SHARE_ORIGIN='https:\/\/([a-z0-9.-]+)'/);
  ok(!!m && m[1] === HOST, 'the reference filter names the host the web tree shares links on', `${HOST} / ${m ? m[1] : 'RC_SHARE_ORIGIN not found'}`);
  if (m) HOST = m[1];
}
const IDS = JSON.parse(fs.readFileSync(path.join(HERE, 'native', 'store-ids.json'), 'utf8'));

/* ---- 1. the plugin that hands a link to the page ---------------------------------------------- */
const pkg = JSON.parse(read('package.json') || '{}');
const deps = pkg.dependencies || {};
const lock = JSON.parse(read('package-lock.json') || '{}');
const locked = name => ((lock.packages || {})['node_modules/' + name] || {}).version || null;
ok(!!deps['@capacitor/app'], 'package.json depends on @capacitor/app, the plugin that delivers an opened link', deps['@capacitor/app'] || 'absent');
const core = locked('@capacitor/core'), app = locked('@capacitor/app');
const iosRt = locked('@capacitor/ios'), andRt = locked('@capacitor/android');
ok(!!app && !!core && app.split('.')[0] === core.split('.')[0], 'the lockfile pins it at the same major version as the core',
   `@capacitor/app ${app || 'not locked'}, @capacitor/core ${core || 'not locked'}`);
const spm = read('ios/App/CapApp-SPM/Package.swift') || '';
ok(/\.package\(name:\s*"CapacitorApp"/.test(spm) && /\.product\(name:\s*"CapacitorApp"/.test(spm),
   'iOS: CapApp-SPM/Package.swift links the plugin (what `npx cap sync ios` writes)', /CapacitorApp/.test(spm) ? '' : 'no CapacitorApp in it -- run: npx cap sync ios');
const settings = read('android/capacitor.settings.gradle') || '', capBuild = read('android/app/capacitor.build.gradle') || '';
ok(/include ':capacitor-app'/.test(settings) && /implementation project\(':capacitor-app'\)/.test(capBuild),
   'Android: the two generated gradle files include the plugin (what `npx cap sync android` writes)',
   /capacitor-app/.test(settings + capBuild) ? '' : 'no :capacitor-app in them -- run: npx cap sync android');
const nm = path.join(REPO, 'node_modules', '@capacitor', 'app', 'package.json');
if (fs.existsSync(path.join(REPO, 'node_modules'))) {
  const inst = fs.existsSync(nm) ? JSON.parse(fs.readFileSync(nm, 'utf8')).version : null;
  ok(inst === app, 'node_modules holds the version the lockfile names', `${inst || 'not installed -- run: npm ci'} / ${app}`);
  const nmIos = path.join(REPO, 'node_modules', '@capacitor', 'ios', 'package.json');
  const instIos = fs.existsSync(nmIos) ? JSON.parse(fs.readFileSync(nmIos, 'utf8')).version : null;
  ok(instIos === iosRt, 'node_modules holds the iOS runtime the lockfile names',
     `${instIos || 'not installed'} / ${iosRt}` + (instIos !== iosRt ? '   -- run: npm ci   (or `npx cap sync ios` will write the OLD version back into Package.swift)' : ''));
} else console.log('  --   node_modules is not installed here (run `npm ci` in the project before building)');

/* ---- 1b. the runtime that is compiled into the app --------------------------------------------- */
/* The iOS runtime does not come out of node_modules: Xcode fetches capacitor-swift-pm at the EXACT
   version `npx cap sync ios` writes into Package.swift, and it writes the version of @capacitor/ios
   that is installed. So the lockfile, node_modules and that pin have to agree, or the project builds
   a runtime nobody chose. The ranges are the advisory's own rows, copied 2026-12-02 from
   github.com/ionic-team/capacitor/security/advisories/GHSA-rvm3-566m-v7fv ("remote content can be
   loaded at the app origin via the internal HTTP proxy path"; the first patched 8.5 is 8.5.1). */
const ADVISORY = { id: 'CVE-2026-103922', ranges: [['6.0.0', '6.2.2'], ['7.0.0', '7.6.9'], ['8.0.0', '8.3.5'], ['8.4.0', '8.4.3'], ['8.5.0', '8.5.1']] };
const cmpV = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number);
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); return 0; };
const affected = v => !!v && ADVISORY.ranges.some(([lo, hi]) => cmpV(v, lo) >= 0 && cmpV(v, hi) < 0);
const pin = (spm.match(/capacitor-swift-pm\.git",\s*exact:\s*"([^"]+)"/) || [])[1] || null;
ok(!!pin && pin === iosRt, 'iOS: Package.swift pins the runtime the lockfile installs',
   `pin ${pin || 'not found'}, @capacitor/ios ${iosRt || 'not locked'}` + (pin && iosRt && pin !== iosRt ? '   -- run: npm ci, then npx cap sync ios' : ''));
const badIos = [pin, iosRt].find(affected);
ok(!!iosRt && !badIos, `iOS: that runtime is outside ${ADVISORY.id}`,
   badIos ? `${badIos} is INSIDE it -- move @capacitor/ios to the next patch release, then npx cap sync ios` : `${iosRt}`);
ok(!!andRt && !affected(andRt), `Android: its runtime is outside ${ADVISORY.id}`, andRt || 'not locked');
const resolved = (() => { try { return JSON.parse(read('ios/App/App.xcodeproj/project.xcworkspace/xcshareddata/swiftpm/Package.resolved') || 'null'); } catch (e) { return null; } })();
const rpin = resolved && (resolved.pins || []).find(x => x.identity === 'capacitor-swift-pm');
if (rpin) ok(rpin.state && rpin.state.version === pin, 'iOS: Package.resolved names the same runtime', `${rpin.state && rpin.state.version} / ${pin}` + (rpin.state && rpin.state.version !== pin ? '   (Xcode rewrites this file when it next resolves packages)' : ''));
else console.log('  --   no Package.resolved entry for the runtime (Xcode writes one when it first resolves packages)');

/* ---- 2. ...without changing what Android's Back button does ----------------------------------- */
const cfg = JSON.parse(read('capacitor.config.json') || '{}');
const appCfg = (cfg.plugins || {}).App || {};
ok(appCfg.disableBackButtonHandler === true, 'capacitor.config.json switches the plugin\'s Back-button handler OFF',
   appCfg.disableBackButtonHandler === true ? 'so Back does what it did in 1.0' :
   'missing: with the plugin installed and no handler, Android\'s Back button would do NOTHING where it used to leave the app');
ok(cfg.appId === IDS.playPackage, 'the app id is the one both stores know', `${cfg.appId} / ${IDS.playPackage}`);

/* ---- 3. the claims ---------------------------------------------------------------------------- */
const ent = strip(read('ios/App/App/App.entitlements'));
const iosHosts = [...ent.matchAll(/<string>applinks:([a-z0-9.-]+)<\/string>/g)].map(m => m[1]);
ok(iosHosts.includes(HOST), `iOS: the entitlement claims ${HOST}, the host shared links use`, iosHosts.join(', ') || 'no applinks at all');
const man = strip(read('android/app/src/main/AndroidManifest.xml'));
const filters = [...man.matchAll(/<intent-filter[^>]*android:autoVerify\s*=\s*"true"[^>]*>[\s\S]*?<\/intent-filter>/g)].map(m => m[0]);
const andHosts = [...new Set(filters.flatMap(f => [...f.matchAll(/android:host\s*=\s*"([^"]+)"/g)].map(m => m[1])))];
ok(andHosts.length === 1 && andHosts[0] === HOST, `Android: the verified intent filter claims ${HOST} and no other host`, andHosts.join(', ') || 'no verified filter');
ok(/android:launchMode="singleTask"/.test(man), 'Android: the activity is singleTask, so a link tapped while the app is open arrives as a new intent');

/* ---- 4. the delegates that pass a link on ------------------------------------------------------ */
const scene = read('ios/App/App/SceneDelegate.swift') || '';
const fwd = ['SceneDelegateProxy.shared.scene(scene, willConnectTo: session, options: connectionOptions)',
             'SceneDelegateProxy.shared.scene(scene, openURLContexts: URLContexts)',
             'SceneDelegateProxy.shared.scene(scene, continue: userActivity)'];
ok(fwd.every(l => scene.includes(l)), 'iOS: SceneDelegate forwards a launch, an opened URL and a universal link to Capacitor',
   fwd.filter(l => !scene.includes(l)).map(l => 'missing: ' + l.slice(0, 60)).join('; '));
const main = (() => { const d = path.join(REPO, 'android', 'app', 'src', 'main', 'java'); let out = '';
  (function walk(x) { if (!fs.existsSync(x)) return; for (const f of fs.readdirSync(x)) { const p = path.join(x, f); if (fs.statSync(p).isDirectory()) walk(p); else if (f === 'MainActivity.java' || f === 'MainActivity.kt') out = fs.readFileSync(p, 'utf8'); } })(d); return out; })();
ok(/extends BridgeActivity/.test(main), 'Android: MainActivity is Capacitor\'s BridgeActivity, which replays the launch link to plugins');

/* ---- 5. the versions, printed so they are read ------------------------------------------------- */
const pbx = read('ios/App/App.xcodeproj/project.pbxproj') || '';
const mv = [...new Set([...pbx.matchAll(/MARKETING_VERSION = ([^;]+);/g)].map(m => m[1]))];
const bv = [...new Set([...pbx.matchAll(/CURRENT_PROJECT_VERSION = ([^;]+);/g)].map(m => m[1]))];
ok(mv.length === 1 && bv.length === 1, 'iOS: every build configuration carries the same version and build', `version ${mv.join(' / ')}, build ${bv.join(' / ')}`);
const gradle = read('android/app/build.gradle') || '';
const vc = (gradle.match(/versionCode (\d+)/) || [])[1], vn = (gradle.match(/versionName "([^"]+)"/) || [])[1];
ok(!!vc && !!vn, 'Android: a version code and a version name are set', `versionName ${vn}, versionCode ${vc}`);
console.log(`\n  WHAT WILL BE BUILT:  iOS ${mv[0]} (${bv[0]})   Android ${vn} (${vc})   links on ${HOST}`);
console.log(`  CAPACITOR RUNTIME:   iOS ${pin || '?'}   Android ${andRt || '?'}`);

console.log(`\n${pass} passed, ${fail} failed`);
console.log('This reads the project; it compiles nothing. Whether it BUILDS, and whether a tapped link really');
console.log('arrives, are the Mac and one real phone: native/MAC-RUNBOOK.md and native/MAC-BUILD-ANDROID.md.');
process.exit(fail ? 1 : 0);
