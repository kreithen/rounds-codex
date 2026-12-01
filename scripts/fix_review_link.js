#!/usr/bin/env node
/* fix_review_link.js <site-root> [--check]
 *
 * "Leave us a review" has never opened a store. Reported 2026-12-01.
 *
 * WHAT WAS WRONG. scripts/add_ui_tweaks_0801.js installed the About page's review button on
 * 2026-08-01, before either listing existed, with the destination left as an empty constant:
 *
 *     var RC_REVIEW_URL='';
 *     function rcReview(){
 *       if(RC_REVIEW_URL){ window.open(RC_REVIEW_URL,'_blank','noopener'); return; }
 *       toast('Reviews open when Rounds Codex reaches the App Store ...');
 *     }
 *
 * The App Store listing went live on 2026-08-26 and Play on 2026-10-01, and nobody came back to
 * fill it in. So the loudest button on the About page -- in the website, in iOS 1.0 (4) and in the
 * Play build, all three, because the native payloads are built from this same file -- answers a
 * tap with a toast saying the app is not in the store yet. That toast is on screen for 1.5 seconds.
 * It is the same shape as the gallery PDF stub CLAUDE.md records: A CONTROL WHOSE WHOLE BEHAVIOUR
 * IS A TOAST LOOKS LIKE A CONTROL THAT WORKS.
 *
 * WHY ONE URL WAS NEVER GOING TO BE ENOUGH. The comment said "one named constant precisely so that
 * is a one-line change". It is not one line, because there are two stores and ONE BUILD: the iOS
 * and Android payloads are byte-identical (build_native_payload.js), so the page has to work out
 * at run time which store it was installed from. A single App Store URL baked in would send every
 * Android user to a store they cannot review in.
 *
 * WHERE EACH PLATFORM GOES, and where each address comes from:
 *
 *   iOS       https://apps.apple.com/app/id<ID>?action=write-review
 *             Apple's own documented form -- StoreKit, "Requesting App Store reviews", read
 *             2026-12-01: "the sample code uses a deep link to the App Store page for the app with
 *             the query parameter action=write-review appended to the URL". It opens the App Store
 *             app directly on the Write a Review sheet. The same page says of the pop-up rating
 *             prompt "Avoid requesting a review as the result of a user action", so the deep link
 *             is the right tool for a button and requestReview() is not.
 *   Android   https://play.google.com/store/apps/details?id=<package>
 *             The listing. Play documents no link into its review form, and its In-App Review API
 *             is native code this app does not carry. "Rate this app" is on the listing.
 *   browser   Android user-agent -> Play; anything else -> the App Store.
 *
 * HOW THE PAGE KNOWS WHERE IT IS. Not from the user-agent inside the apps: an iPad's WKWebView
 * calls itself a Macintosh. Capacitor injects window.Capacitor before any page script runs, and
 * its getPlatform() reads the bridge object itself -- window.androidBridge, or
 * webkit.messageHandlers.bridge (native-bridge.js, @capacitor/ios 8.5.0, read from the npm
 * tarball). The web app does not bundle Capacitor and does not need to. In a browser there is no
 * bridge and the user-agent decides.
 *
 * HOW THE LINK IS OPENED, which is the half that is easy to get wrong. Both shells were read, not
 * remembered (the same two tarballs, the versions rounds-codex-native pins):
 *
 *   iOS shell      WebViewDelegationHandler.decidePolicyFor: a top-level or new-window navigation
 *                  to a URL that is not the app's own is handed to UIApplication.shared.open and
 *                  cancelled. That is how Apple's sample opens this link. window.open('_blank').
 *   Android shell  BridgeWebViewClient.shouldOverrideUrlLoading -> Bridge.launchIntent: a URL on
 *                  another host becomes an ACTION_VIEW intent and is reported handled, so the app
 *                  stays put and Play opens. BridgeWebChromeClient has NO onCreateWindow, so a new
 *                  window is the wrong request there; this uses a plain top-level navigation,
 *                  which is the path that code actually handles.
 *   browser        a new tab, so the reader never loses their place in the app.
 *
 * The call is made synchronously from the tap. Every hand-off in this app is, for the reason
 * rcShare records: a navigation that has left the gesture is one WebKit is entitled to drop.
 *
 * THE IDS COME FROM native/store-ids.json AND NOWHERE ELSE. A review link with one wrong digit
 * opens somebody else's listing, and nothing in the app can tell. scripts/verify_review_link.js
 * clicks the real button on five simulated platforms and compares the URL that was actually
 * opened with that file; it fails on the pre-fix tree ("opened 0 store links").
 *
 * WHAT A SESSION CANNOT SHOW, said plainly: that the App Store app lands on the review sheet, and
 * that Play opens from inside the Android shell. There is no iOS, no WebKit and no Android device
 * here. The routing above is read from source and driven in Chromium with the bridge stubbed. The
 * first real tap is the physician's -- one on an iPhone, one on an Android phone.
 *
 * Idempotent. Carries the pure-insertion post-condition: the old block is one declared rewrite and
 * every other line of index.html must survive whole and in order.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const RC = require('./lib/pure_insertion').tracker(__filename);

const ROOT = process.argv[2];
const CHECK = process.argv.includes('--check');
if (!ROOT) { console.error('usage: fix_review_link.js <site-root> [--check]'); process.exit(2); }

const FILE = path.join(ROOT, 'index.html');
const IDS = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'native', 'store-ids.json'), 'utf8'));

/* Validate before anything is written. These are the two strings the whole fix exists to get
   right, so a typo in the JSON must stop here and not become a live link. */
if (!/^\d{9,10}$/.test(IDS.appStoreId || '')) {
  console.error(`FAIL: native/store-ids.json appStoreId is not a 9-10 digit Apple ID: ${JSON.stringify(IDS.appStoreId)}`);
  process.exit(1);
}
if (!/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/.test(IDS.playPackage || '')) {
  console.error(`FAIL: native/store-ids.json playPackage is not an Android application id: ${JSON.stringify(IDS.playPackage)}`);
  process.exit(1);
}
const IOS_URL = `https://apps.apple.com/app/id${IDS.appStoreId}?action=write-review`;
const ANDROID_URL = `https://play.google.com/store/apps/details?id=${IDS.playPackage}`;

/* The block add_ui_tweaks_0801.js installed, byte for byte. The em dash is the six-character
   escape — in the file, not the character -- hence the doubled backslash here. */
const OLD = `/* Fill this in when the App Store listing exists and the button opens the store.
   Kept as one named constant precisely so that is a one-line change. */
var RC_REVIEW_URL='';
function rcReview(){
  if(RC_REVIEW_URL){ window.open(RC_REVIEW_URL,'_blank','noopener'); return; }
  toast('Reviews open when Rounds Codex reaches the App Store \\u2014 thank you for wanting to leave one.');
}
`;

/* ASCII only: audit_font_coverage.py reads index.html raw, so a stray non-Latin character in an
   inlined comment is reported as an uncovered glyph that is never rendered.
   Both names keep the substring RC_REVIEW_URL on purpose -- add_ui_tweaks_0801.js refuses to run
   twice by looking for it, and that refusal must keep working on a tree this has patched. */
const NEW = `/* Where a review is written. Two stores and ONE build: the iOS and Android payloads are the
   same bytes, so the page works out at run time which store it came from.
   Generated by scripts/fix_review_link.js from native/store-ids.json -- edit there and re-run;
   scripts/verify_review_link.js checks the link that is actually opened against that file.
     iOS      Apple's documented deep link: the product URL plus action=write-review opens the
              App Store app on the Write a Review sheet.
     Android  the Play listing. Play documents no link into its review form. */
var RC_REVIEW_URL_IOS='${IOS_URL}';
var RC_REVIEW_URL_ANDROID='${ANDROID_URL}';
/* 'ios' / 'android' inside the native shells, 'web-android' / 'web' in a browser.
   Capacitor injects window.Capacitor before any page script, and getPlatform() reads the bridge
   object itself, so the shells are identified without the user-agent -- which matters, because an
   iPad's WKWebView calls itself a Macintosh. In a browser there is no bridge and the UA decides. */
function rcStorePlatform(){
  try{
    var c=window.Capacitor;
    if(c&&typeof c.getPlatform==='function'){
      var p=c.getPlatform();
      if(p==='ios'||p==='android') return p;
    }
  }catch(e){}
  try{
    var d=navigator.userAgentData;
    if(d&&d.platform==='Android') return 'web-android';
  }catch(e){}
  return /Android/i.test(navigator.userAgent||'')?'web-android':'web';
}
function rcReviewURL(){
  var p=rcStorePlatform();
  return (p==='android'||p==='web-android')?RC_REVIEW_URL_ANDROID:RC_REVIEW_URL_IOS;
}
function rcReview(){
  var url=rcReviewURL();
  /* Called synchronously from the tap, like every other hand-off here.
     Android shell: a plain top-level navigation. Capacitor's WebView client turns any URL off the
     app's own origin into a VIEW intent and reports it handled, so the app stays where it is and
     Play opens. It implements no onCreateWindow, so a new window is the wrong request there.
     Everywhere else: a new window. In the iOS shell Capacitor passes it to UIApplication.open,
     which is how Apple's own sample opens this link; in a browser it is a new tab, so the reader
     keeps their place. */
  if(rcStorePlatform()==='android'){ window.location.href=url; return; }
  window.open(url,'_blank','noopener');
}
`;

/* The replacement must parse on its own -- it is plain declarations -- and must be ASCII. */
try { new Function(NEW); } catch (e) { console.error('FAIL: the new block does not parse: ' + e.message); process.exit(1); }
if (/[^\x00-\x7f]/.test(NEW)) { console.error('FAIL: the new block contains a non-ASCII character'); process.exit(1); }

let s = fs.readFileSync(FILE, 'utf8');
const RC_BEFORE = s;
const count = (hay, needle) => hay.split(needle).length - 1;

const hasOld = count(s, OLD);
const hasNew = count(s, NEW);

if (hasNew === 1 && hasOld === 0) {
  console.log(`  --  ${path.relative(process.cwd(), FILE)}: review link already fixed`);
  console.log(`      iOS      ${IOS_URL}`);
  console.log(`      Android  ${ANDROID_URL}`);
  process.exit(0);
}
if (count(s, 'RC_REVIEW_URL_IOS') && hasNew === 0) {
  /* Patched before, but not with these bytes: the ids in store-ids.json changed, or somebody
     edited the block by hand. Either way a second rewrite on top of an unknown first one is a
     guess. Start from the pre-fix file. */
  console.error('FAIL: index.html carries a review block this script did not write with the current');
  console.error('      native/store-ids.json. Re-run from the pre-fix index.html rather than patching');
  console.error('      a patched one.');
  process.exit(1);
}
if (hasOld !== 1) {
  console.error(`FAIL: the pre-fix rcReview block was found ${hasOld} time(s), expected exactly 1.`);
  console.error('      That anchor is the installer\'s output byte for byte; if it moved, read the');
  console.error('      file rather than loosening the match.');
  process.exit(1);
}

RC.step('rcReview: empty constant + pre-launch toast -> the two store links', OLD, NEW);
s = s.replace(OLD, NEW);

/* Post-conditions on the result, each one a thing that would otherwise be found by a user. */
const checks = [
  ['the pre-launch toast is gone',                 count(s, 'reaches the App Store') === 0],
  ['the empty constant is gone',                   count(s, "var RC_REVIEW_URL='';") === 0],
  ['exactly one rcReview()',                       count(s, 'function rcReview(){') === 1],
  ['the button still calls it, once',              count(s, 'onclick="rcReview()"') === 1],
  ['the iOS link is in the file once',             count(s, IOS_URL) === 1],
  ['the Android link is in the file once',         count(s, ANDROID_URL) === 1],
  ['the installer\'s run-twice guard still fires', s.includes('RC_REVIEW_URL')],
];
let bad = 0;
for (const [what, ok] of checks) { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++; }
if (bad) { console.error(`\n${bad} post-condition(s) failed -- nothing written`); process.exit(1); }

RC.assert(RC_BEFORE, s);

if (CHECK) { console.log('\n(--check: nothing written)'); process.exit(0); }
fs.writeFileSync(FILE, s);
console.log(`\nwrote ${path.relative(process.cwd(), FILE)}  (+${s.length - RC_BEFORE.length} bytes)`);
console.log(`  iOS      ${IOS_URL}`);
console.log(`  Android  ${ANDROID_URL}`);
console.log('index.html is in the service worker\'s CORE: bump CACHE in sw.js before deploying.');
