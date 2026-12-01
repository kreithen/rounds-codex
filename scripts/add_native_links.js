#!/usr/bin/env node
/**
 * add_native_links.js -- in the app builds, a tapped Rounds Codex link lands on the page it names.
 *
 *   node scripts/add_native_links.js <payload-dir> [--check]
 *
 * NATIVE CHAIN ONLY (build_native_payload.js). The website needs none of this: there a link IS the
 * page's address, and the router reads it off `location`.
 *
 * WHAT WAS MISSING, AND HOW LONG. Since August the plan has been "shared links open in the app":
 * an AASA and an assetlinks.json on the site, an entitlement and an intent filter in the projects.
 * All of that decides ONE thing -- whether the operating system opens the app instead of the
 * browser. None of it tells the app WHICH PAGE. HANDOFF-android-app.md and ANDROID-RUNBOOK.md both
 * said so in as many words ("whether the iOS project does anything with Capacitor's appUrlOpen
 * event is unknown until that project is under version control -- find out"). It was read on
 * 2026-12-01, and the answer is that nothing does:
 *
 *   - the project has four dependencies (@capacitor/core, cli, ios, android) and no App plugin;
 *   - neither shell's core hands an opened URL to JavaScript -- read in the 8.5.0 / 8.5.2
 *     tarballs: CAPSceneDelegateProxy posts a notification, Bridge.onNewIntent calls the plugins,
 *     and with no plugin listening both end there;
 *   - the web app has no listener (grep appUrlOpen, getLaunchUrl: 0 in the tree and the payload).
 *
 * So with the claim files corrected and nothing else, tapping a shared link would open the app ON
 * WHATEVER PAGE IT WAS LAST ON -- worse than 1.0, where the same tap opens the browser on the
 * right condition. It never showed, because neither store build has ever claimed the host shared
 * links use (iOS 1.0 claimed roundscodex.com only; so does Android 1.0).
 *
 * THE FIX IS TWO HALVES, and this file is the JavaScript one. The native half is Capacitor's own
 * App plugin (@capacitor/app) in the project: it turns the notification / the intent into an
 * `appUrlOpen` event and RETAINS it until a listener attaches, which is what makes a link that
 * LAUNCHES the app work -- on iOS the scene proxy holds a cold-start link until the plugins have
 * loaded; on Android BridgeActivity.load() replays the launch intent through onNewIntent. Both
 * read in source, neither seen running: there is no iOS and no Android SDK in a session.
 *
 * WHAT THIS INSERTS: one <script id="rc-native-links"> straight after the head script that parses
 * `location`. It
 *
 *   1. accepts a URL only if its HOST is one the projects claim (read here from
 *      native/ios-project/App.entitlements and native/android/intent-filters.xml) and its path is
 *      one of the app's routes (the RC_ROOT regex, read out of the tree);
 *   2. turns the path into the router's inputs with THE SHIPPED PARSER. The head script computes
 *      eight RC_DEEP* globals from `location`; that text is lifted out of the tree and re-emitted
 *      as a function of a location-like object, so a link from the system is parsed by the very
 *      rules a link in the address bar is. Nothing is retyped, and the build fails if the parser
 *      and the router's boot() ever disagree about which globals exist;
 *   3. calls RC_ROUTE_BOOT() if the app is already up, and otherwise does nothing more -- the
 *      content loader calls it once the content exists, and reads the globals just set.
 *
 * TWO WAYS IN, ONE WAY HANDLED. `appUrlOpen` is the route for every link, launching or not. As a
 * second chance for a launching link only, if no event has arrived 1.2s after start the script
 * asks getLaunchUrl() once -- but never on a RELOAD (the native side keeps the last URL for the
 * life of the process, so a page reloaded after a WebKit content-process crash would otherwise
 * jump to a link from hours ago) and never for a URL this session already handled. The same URL
 * twice inside 1.5s is one link.
 *
 * WITH NO PLUGIN THIS IS INERT: `Capacitor.Plugins.App` is undefined, nothing is registered, and
 * the app behaves exactly as 1.0 does. That is the way back if the plugin ever has to come out.
 *
 * Guard: scripts/verify_native_links.js, with a stand-in for the plugin. Every one of its routing
 * checks fails on a payload built without this step.
 *
 * Idempotent. Whole lines only -- a pure insertion with no declared edit.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const RC = require('./lib/pure_insertion').tracker(__filename);

const ROOT = process.argv[2];
const CHECK = process.argv.includes('--check');
if (!ROOT) { console.error('usage: add_native_links.js <payload-dir> [--check]'); process.exit(2); }

const HERE = path.resolve(__dirname, '..');
const FILE = path.join(ROOT, 'index.html');
let s = fs.readFileSync(FILE, 'utf8');
const RC_BEFORE = s;
const count = (hay, needle) => hay.split(needle).length - 1;
const fail = msg => { console.error('FAIL: ' + msg); process.exit(1); };

const MARK = 'rc-native-links';
const OPEN = `<script id="${MARK}">`;

/* ---- 1. the parser, lifted out of the head script --------------------------------------------- */
const P0 = " var m=/^\\/c\\/([A-Za-z0-9_-]+)\\/?$/.exec(location.pathname||'')";
const P1 = " window.RC_DEEPGALIDX=/^\\/g\\/?$/.test(location.pathname||'');";
if (count(s, P0) !== 1 || count(s, P1) !== 1) fail(`the head parser's first and last statements must each appear exactly once (found ${count(s, P0)} and ${count(s, P1)})`);
const p0 = s.indexOf(P0), p1 = s.indexOf(P1) + P1.length;
if (!(p0 < p1)) fail('the head parser ends before it starts');
const PARSER = s.slice(p0, p1);

const setsOf = text => [...new Set([...text.matchAll(/window\.(RC_DEEP[A-Z]+)\s*=/g)].map(m => m[1]))].sort();
const readsOf = text => [...new Set([...text.matchAll(/window\.(RC_DEEP[A-Z]+)/g)].map(m => m[1]))].sort();
const SET = setsOf(PARSER);
/* what the router consumes: every RC_DEEP* that boot() reads */
const b0 = s.indexOf('  function boot(){');
const b1 = s.indexOf('window.RC_ROUTE_BOOT=boot;', b0);
if (b0 < 0 || b1 < 0 || count(s, '  function boot(){') !== 1) fail('could not find the router\'s boot() -- expected exactly one');
const READ = readsOf(s.slice(b0, b1));
if (SET.length < 6) fail(`the parser sets only ${SET.length} RC_DEEP* globals -- this is not the block it was written against`);
if (SET.join(' ') !== READ.join(' ')) fail(`the head parser sets [${SET.join(', ')}] but boot() reads [${READ.join(', ')}] -- a link would be parsed for a route the router ignores, or the reverse`);

/* the only thing it may touch is `location`, and only these three parts of it */
const locUses = count(PARSER, 'location.');
const known = count(PARSER, "location.pathname||''") + count(PARSER, "location.search||''") + count(PARSER, "location.hash||''");
if (locUses < 6 || locUses !== known) fail(`the parser reads location ${locUses} time(s) but only ${known} are pathname/search/hash -- it now depends on something a link from the system does not carry`);
if (/\bdocument\.|\bhistory\.|\bnavigator\./.test(PARSER)) fail('the parser touches document, history or navigator -- it cannot be re-run on a link');
const PARSE_BODY = PARSER.replace(/\blocation\./g, 'L.');
if (count(PARSE_BODY, 'location') !== 0) fail('a bare `location` survived the rewrite');
try { new Function('L', 'window', PARSE_BODY); } catch (e) { fail('the lifted parser does not parse as a function body: ' + e.message); }

/* ---- 2. the routes, and the hosts the projects claim ------------------------------------------ */
const rm = s.match(/\/\^\\\/\(([a-z|]+)\)\\\/\//);
if (!rm) fail('no route regex literal (the RC_ROOT one) in the tree');
const ROUTE = rm[0];                                             // e.g. /^\/(c|s|g|r|u|x)\//
const so = s.match(/RC_SHARE_ORIGIN='(https:\/\/([a-z0-9.-]+))'/);
if (!so || count(s, 'RC_SHARE_ORIGIN=\'') !== 1) fail('RC_SHARE_ORIGIN not found exactly once');
const SHARE_HOST = so[2];

const ENT = path.join(HERE, 'native', 'ios-project', 'App.entitlements');
const AND = path.join(HERE, 'native', 'android', 'intent-filters.xml');
for (const p of [ENT, AND]) if (!fs.existsSync(p)) fail('missing ' + p);
const strip = xml => xml.replace(/<!--[\s\S]*?-->/g, '');
const iosHosts = [...strip(fs.readFileSync(ENT, 'utf8')).matchAll(/<string>applinks:([a-z0-9.-]+)<\/string>/g)].map(m => m[1]);
const andHosts = [...strip(fs.readFileSync(AND, 'utf8')).matchAll(/android:host\s*=\s*"([a-z0-9.-]+)"/g)].map(m => m[1]);
if (!iosHosts.length || !andHosts.length) fail(`could not read the claimed hosts (iOS ${iosHosts.length}, Android ${andHosts.length})`);
if (!iosHosts.includes(SHARE_HOST)) fail(`the iOS entitlement does not claim ${SHARE_HOST}, the host every shared link uses`);
if (!andHosts.includes(SHARE_HOST)) fail(`the Android intent filter does not claim ${SHARE_HOST}, the host every shared link uses`);
const HOSTS = [...new Set([SHARE_HOST, ...iosHosts, ...andHosts])];
if (!HOSTS.every(h => /^[a-z0-9.-]+$/.test(h))) fail('a claimed host has an unexpected character: ' + HOSTS.join(', '));

/* ---- 3. the block ----------------------------------------------------------------------------- */
const BLOCK = `${OPEN}/* In the app builds: a Rounds Codex link the system hands over lands on the page it names.
   Added by scripts/add_native_links.js (native chain only) -- that file has the reasoning.
   Needs Capacitor's App plugin in the project; without it nothing below registers and a link
   behaves as it did in 1.0. */
(function(){
  /* the hosts the two projects claim, and the app's routes -- both read from the sources at build */
  var HOSTS=${JSON.stringify(HOSTS)};
  var ROUTE=${ROUTE};
  /* The head script's own parser, re-emitted as a function of a location-like object, so a link
     from the system is read by the same rules as a link in the address bar. Not retyped. */
  function parse(L){
${PARSE_BODY}
  }
  var last='',lastAt=0,got=false;
  function open(u){
    var a; try{ a=new URL(String(u)); }catch(e){ return false; }
    if(a.protocol!=='https:'&&a.protocol!=='http:') return false;
    if(HOSTS.indexOf(String(a.hostname).toLowerCase())<0) return false;
    if(!ROUTE.test(a.pathname)) return false;
    var now=Date.now();
    if(a.href===last&&now-lastAt<1500) return true;      /* one link delivered twice is one link */
    last=a.href; lastAt=now;
    parse({pathname:a.pathname,search:a.search,hash:a.hash});
    /* Up already: route now. Not up yet: the content loader calls RC_ROUTE_BOOT itself once the
       content exists, and reads what parse() just set. */
    if(window.RC_READY&&typeof window.RC_ROUTE_BOOT==='function') window.RC_ROUTE_BOOT();
    return true;
  }
  window.rcOpenLink=open;
  var C=window.Capacitor, App=C&&C.Plugins&&C.Plugins.App;
  if(!App||typeof App.addListener!=='function') return;
  try{ App.addListener('appUrlOpen',function(e){ got=true; if(e&&e.url) open(e.url); }); }catch(e){}
  /* A second chance for a link that LAUNCHED the app, if no event came. Never on a reload: the
     native side keeps its last URL for the life of the process. */
  setTimeout(function(){
    if(got||typeof App.getLaunchUrl!=='function') return;
    var nav=(window.performance&&performance.getEntriesByType)?performance.getEntriesByType('navigation')[0]:null;
    if(nav&&nav.type==='reload') return;
    var p; try{ p=App.getLaunchUrl(); }catch(e){ return; }
    if(!p||typeof p.then!=='function') return;
    p.then(function(r){
      if(got||!r||!r.url) return;
      try{ if(sessionStorage.getItem('rc.launchLink')===r.url) return; sessionStorage.setItem('rc.launchLink',r.url); }catch(e){}
      open(r.url);
    },function(){});
  },1200);
})();</script>
`;
if (/[^\x00-\x7f]/.test(BLOCK)) fail('the block contains a non-ASCII character (the font audit reads index.html raw)');
if (BLOCK.includes('`')) fail('a backtick in the block');
if (count(BLOCK, '</script>') !== 1) fail('the block must close its script exactly once');
try { new Function(BLOCK.slice(OPEN.length, BLOCK.lastIndexOf('</script>'))); } catch (e) { fail('the block does not parse: ' + e.message); }

if (s.includes(OPEN)) {
  const ok = count(s, OPEN) === 1 && s.includes(BLOCK);
  console.log(ok ? '  --  the link handler is already installed'
                 : `FAIL: a ${MARK} block exists but is not the one this script writes for this tree (the parser, the routes or the claimed hosts changed)`);
  process.exit(ok ? 0 : 1);
}

/* Whole lines, after the line that closes the head script. */
const HEAD_END = " window.RC_READY=false;})();</script>\n";
if (count(s, HEAD_END) !== 1) fail(`expected the head script to end with exactly one "${HEAD_END.trim()}" at the end of its line (found ${count(s, HEAD_END)})`);
const at = s.indexOf(HEAD_END) + HEAD_END.length;
if (!(at > p1)) fail('the head script closes before its own parser ends');
s = s.slice(0, at) + BLOCK + s.slice(at);

let bad = 0;
const post = [
  ['one rc-native-links block',                          count(s, OPEN) === 1],
  ['it sits straight after the head script',             s.indexOf(OPEN) === at],
  ['the head script itself is untouched',                s.slice(0, at) === RC_BEFORE.slice(0, at)],
  ['the parser it lifted sets what boot() reads',        SET.join(' ') === READ.join(' ') && SET.length >= 6],
  [`it accepts ${SHARE_HOST}, the host shared links use`, HOSTS[0] === SHARE_HOST],
  ['every host the projects claim is accepted',          [...iosHosts, ...andHosts].every(h => HOSTS.includes(h))],
  ['nothing registers without the plugin',               BLOCK.includes("if(!App||typeof App.addListener!=='function') return;")],
  ['every inline <script> still parses',                 (() => { try { for (const m of s.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)) { if (/type="application\/(ld\+)?json"/.test(m[0])) continue; new Function(m[1]); } return true; } catch (e) { return false; } })()],
];
for (const [what, ok] of post) { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++; }
if (bad) { console.error(`\n${bad} post-condition(s) failed -- nothing written`); process.exit(1); }

RC.assert(RC_BEFORE, s);
if (CHECK) { console.log('\n(--check: nothing written)'); process.exit(0); }
fs.writeFileSync(FILE, s);
console.log(`\nwrote ${path.relative(process.cwd(), FILE)}  (+${s.length - RC_BEFORE.length} bytes)`);
console.log(`  hosts: ${HOSTS.join(', ')}   routes: ${ROUTE}   parser sets: ${SET.join(', ')}`);
