# Building the Android app on the Mac

**Written 2026-09-18, after the Android project was generated and pushed.** Everything a container
can do is done: the platform exists, the App Links filter, icons, splash and asset-pack wiring are
committed, and the payload has been built and verified. What is left needs the Android SDK, which
cannot be installed here — `dl.google.com` is blocked by this session's proxy.

**One command per line.** Do not paste a block: `cap init`'s interactive prompt swallowed one on
2026-08-17, and every Terminal window starts in your home folder, so each section below begins with
its own `cd`.

---

# ▶ THE 1.1 UPDATE — version 1.1, version code 2 (written 2026-12-01)

**Start here for the next Android build.** Everything below this section is the September runbook
that produced 1.0. It is kept because its reasons still hold; where a step in it is now wrong, the
step says so.

## What 1.1 changes for someone who has the Play build

| | |
|---|---|
| **"Leave us a review"** | Opens the Play listing. In 1.0 it shows a message saying the app is not in the store yet. |
| **Shared links** | A Rounds Codex link tapped in Messages or Gmail opens the app on that page. In 1.0 it opens Chrome: the app claimed a host no shared link uses. |
| **Tablets, held sideways** | The sidebar is a short pill hugging its five buttons, and the quiz and galleries sit in the middle of the screen. In 1.0 the sidebar is stretched to about twice that height. |
| **Small tablets and unfolded phones** | The wider layouts start at 600 and 900 points instead of 720 and 1024. |

No content changed. The eleven asset packs hold the same files as in September.

## Three things that are not as they were in September

1. **The build repo's branch is `claude/ios-large-screen-layout-6n2sur`.** It has carried the
   Android work since 2026-11-24; `claude/native-android-app-fzzjss`, named in step 0 below, is an
   ancestor of it.
2. **`~/rounds-codex-ios/www` holds ONE platform at a time, and it is not the same payload.** iOS
   takes the whole 826 MB; Android takes an 84 MB base and gets the rest as asset packs. If you
   built iOS first, `www` still has the iOS payload in it — step 2 here replaces it. Copying the
   iOS one into an Android build is a rejected upload, not a big app.
3. **The project has one more dependency: Capacitor's own App plugin.** It is what tells the app
   which page a tapped link names (see "Shared links, and what was actually missing" below).
   `npm ci` installs it and `npx cap sync android` wires it; both are already in the steps.

## 1. Bring the three repos up to date

```sh
cd ~/rounds-codex
```
```sh
git fetch origin
```
```sh
git checkout claude/ios-large-screen-layout-6n2sur
```
```sh
git pull
```
```sh
cd ~/rounds-codex-app
```
```sh
git pull
```
```sh
cat version.txt
```

**It must say `v153` or later.**

```sh
cd ~/rounds-codex-ios
```
```sh
git status --short
```

If that prints anything, **stop and send it to me** rather than discarding it.

```sh
git fetch origin
```
```sh
git checkout claude/ios-large-screen-layout-6n2sur
```
```sh
git pull
```
```sh
npm ci
```

Then one command that reads the project and says what it is about to build:

```sh
cd ~/rounds-codex
```
```sh
node scripts/verify_native_project.js ../rounds-codex-ios --web ../rounds-codex-app
```

Expect **`0 failed`** and this line:

```
WHAT WILL BE BUILT:  iOS 1.1 (5)   Android 1.1 (2)   links on rounds-codex.netlify.app
```

Any `FAIL` names what is wrong and usually the command that fixes it. Do not go on past one.

## 2. The Android payload, into `www`

```sh
rm -rf /tmp/rc-payload-android
```
```sh
node scripts/build_native_payload.js ../rounds-codex-app /tmp/rc-payload-android --platform android --asset-packs --version v1.1.0-android > /tmp/build-android.log 2>&1
```
```sh
tail -9 /tmp/build-android.log
```

Expect `PAYLOAD : 84.3 MB`. Then four greps:

```sh
grep -c 'id="rc-native-links"' /tmp/rc-payload-android/index.html
```
```sh
grep -c "RC_REVIEW_URL_ANDROID" /tmp/rc-payload-android/index.html
```
```sh
grep -c "reaches the App Store" /tmp/rc-payload-android/index.html
```
```sh
grep -c 'id="rc-l2-immersive"' /tmp/rc-payload-android/index.html
```

Expect **1, 2, 0, 1**. A `0` on the first means the build repo is behind (the link handler is
missing and a tapped link would open the app on the wrong page); a `0` on the second or anything
but `0` on the third means the web clone is older than v151; a `0` on the last means it is older
than v153.

```sh
rm -rf ~/rounds-codex-ios/www
```
```sh
cp -r /tmp/rc-payload-android ~/rounds-codex-ios/www
```

## 3. The asset packs

```sh
rm -rf /tmp/rc-packs
```
```sh
node scripts/build_asset_packs.js ../rounds-codex-app /tmp/rc-packs --copy
```
```sh
node scripts/verify_asset_packs.js /tmp/rc-packs ../rounds-codex-app
```

Expect **11 packs, 1,153 files, 741.9 MB** and `all 48 checks pass`.

```sh
rm -rf ~/rounds-codex-ios/android/rc_*/src
```
```sh
for d in /tmp/rc-packs/rc_*; do cp -r "$d/src" ~/rounds-codex-ios/android/"$(basename $d)"/; done
```

⚠ **`rc_*`, with an underscore.** Step 3 of the September runbook below says `rc-*`; the modules
were renamed on 2026-09-18 (a hyphen is not a valid split name) and that line was never corrected.
With a hyphen the loop matches nothing, copies nothing and says nothing.

```sh
ls ~/rounds-codex-ios/android/rc_cardiac/src/main/assets | head -3
```

That must list something. Empty means the loop above did not run.

## 4. Sync, and check the plugin arrived

```sh
cd ~/rounds-codex-ios
```
```sh
npx cap sync android
```
```sh
grep -c "com.capacitorjs.plugins.app.AppPlugin" android/app/src/main/assets/capacitor.plugins.json
```

Expect **1**. `0` means the plugin is not in the build, and then a tapped link opens the app on
whatever page it was last showing — worse than 1.0. Run `npm ci`, then `npx cap sync android`
again; if it is still `0`, stop and tell me.

```sh
git status --short
```

**Expect nothing.** The files `cap sync` generates are already committed exactly as it writes them
(checked here with the same tool), so a clean result is the confirmation. If it lists
`android/capacitor.settings.gradle` or `android/app/capacitor.build.gradle`, send me the output.

```sh
npx cap open android
```

Let Gradle sync finish. It now has one more module to configure, `:capacitor-app`.

## 5. Signed bundle, to Internal testing

Exactly as in September (step 7 below), with the key you already have — `~/rounds-codex-upload.jks`,
alias `upload`, password in your password manager. **Build → Generate Signed App Bundle or APK →
Android App Bundle → release.** Click the `release` ROW so it highlights.

If the build dies with nothing in Studio's Build Output, it is the heap again; that was raised to
4 GB in the project in September and should not recur. `./gradlew :app:bundleRelease --stacktrace`
from Terminal names the cause if it does.

Play Console → **Testing → Internal testing → Create new release** → upload the `.aab`. It must
show **2 (1.1)**. Paste the release notes from step 7, save, review, roll out.

## 6. Test the build that came FROM PLAY — this is the step that matters

Link verification only succeeds on a build signed by Google's key, which means installed from
Play. A Studio Run installs a debug build that looks identical and verifies nothing.

On the Pixel emulator with the Google Play image:

```sh
export PATH="$PATH:$HOME/Library/Android/sdk/platform-tools"
```
```sh
adb uninstall com.roundscodex.app
```

Install **from the Play Store app** on the emulator (internal testing track). Straight after
publishing, "Something went wrong on our end" is 847 MB still propagating, not a bad bundle.

```sh
adb shell pm list packages -i com.roundscodex.app
```

It must say `installer=com.android.vending`. Then wait a minute and:

```sh
adb shell pm get-app-links com.roundscodex.app
```

**Send me what that prints.** What it should show is `rounds-codex.netlify.app: verified`.
Anything else — `none`, `legacy_failure`, a number like `1024` — means Android has not accepted
the claim and links will open Chrome. (`none` straight after install can just mean "not yet": wait
two minutes and ask again before believing it.)

Now the four things 1.1 is for:

1. **A link that launches the app.** Close it completely first:

   ```sh
   adb shell am force-stop com.roundscodex.app
   ```
   ```sh
   adb shell am start -a android.intent.action.VIEW -c android.intent.category.BROWSABLE -d "https://rounds-codex.netlify.app/c/chf"
   ```

   The app should open **on Heart Failure**, with no chooser and no browser. Back goes to the
   library.
2. **A link while the app is open.** Leave it on any other page and:

   ```sh
   adb shell am start -a android.intent.action.VIEW -c android.intent.category.BROWSABLE -d "https://rounds-codex.netlify.app/g/dvt"
   ```

   It should switch to the **Deep Vein Thrombosis gallery**.
3. **About → Leave us a review.** Google Play opens on Rounds Codex.
4. **The Back button.** On a condition page, press the system Back button. It should do exactly
   what the Play build does today. **If nothing at all happens, tell me** — that would be the new
   plugin's own Back handler, which the project switches off.

And on a **tablet** emulator (Pixel Tablet, landscape): the sidebar is a short pill in the middle
of the left edge, and a quiz and a gallery sit in the middle of the screen.

**Which failure means what:**

| what you see | what it means |
|---|---|
| The link opens **Chrome** | The claim is not verified. Send me the `pm get-app-links` output. If the host shows anything but `verified` on a Play-installed build, the first thing I will try is adding the `http` scheme beside `https` in the filter — Google's two pages disagree about whether it is needed. |
| The link opens the app **on the library**, or on the page it was last showing | The plugin is not delivering the link. Send me the grep from step 4 and, from `chrome://inspect`, the result of typing `typeof Capacitor.Plugins.App` in the console. |
| The link opens the app on the **right page only when the app was already open** | The launch link is not being retained. Tell me; the second route (`getLaunchUrl`) should have covered it and I will want to know why it did not. |
| A **chooser** asks which app to use | Verification has not completed. Wait two minutes, run `pm get-app-links` again. |

## 7. Production

**Production → Create new release → Add from library** — the bundle already proven to install from
Play, not a fresh upload. Release notes, in the `<en-US>` box:

```
"Leave us a review" now opens Google Play.
Shared Rounds Codex links open in the app, on the page you were sent.
Tablets: the sidebar is the right size, and quizzes and galleries sit in the middle of the screen.
Small tablets and unfolded phones get a wider layout.
```

(265 characters of 500, counted by script.) **Each line is a claim about the build.** Do not paste
the second one unless tests 1 and 2 in step 6 passed; do not paste the third unless you saw it on
a tablet emulator.

Then **Send for review**. Managed publishing is off, so an approved update publishes itself. The
first submission took nine days; an update to an app already in good standing is usually much
quicker, and I have no measurement of how much.

## Shared links, and what was actually missing

Recorded here because it explains two of the checks above, and because the September notes got it
wrong in a way worth not repeating.

**The app claimed the wrong host.** `native/android/intent-filters.xml` said `roundscodex.com`,
on the stated ground that it was "the canonical origin". It never was: the app has been at
`rounds-codex.netlify.app` throughout, every link it shares points there, and that is where
`assetlinks.json` has been served since v150. So 1.0's claim and 1.0's proof were on two different
sites. `scripts/verify_routes.js` enforced the mistake — it asserted the filter named
`roundscodex.com` — and now asserts the opposite, with the reason.
`ROAD-TO-PUBLISHED.md` records `roundscodex.com/c/chf` opening the app on the emulator in
September. I cannot explain that from the two sites as they stand, and I cannot reach
roundscodex.com from a session to look. **`pm get-app-links` on the build that is on Play today
would settle it in one line** — if you run it before installing 1.1, send me that too.

**One host only, on purpose.** Android's rule, read 2026-12-01: on Android 12 and later each host
is verified separately, but *"on Android 11 and lower, verification fails if even one host cannot
be verified."* The landing site serves no `assetlinks.json`, so naming it as a second host would
switch links off entirely for older phones.

**And opening the app was only half of it.** Nothing told the app which page: there was no plugin
in the project to hand the link over and no listener in the page to receive it. With the claim
corrected and nothing else, a tapped link would have opened the app on whatever page it was last
showing. 1.1 adds both halves — `@capacitor/app` in the project, `scripts/add_native_links.js` in
the payload — and `scripts/verify_native_links.js` drives the page side through every kind of
link with a stand-in for the plugin. **What no session can show is that the real plugin delivers
the real link**, which is why step 6 has you do it twice.

---

## 0. Once, before anything

- **Android Studio**, current release, with its bundled JDK. Accept every SDK licence on first run
  — skip one and Gradle stops later with an error that does not say why.
- **Node 22 or newer.** Not optional: `@capacitor/cli@8` declares `engines.node >= 22`.
- Three repos, and **the native one you already have.**

⚠ **`~/rounds-codex-ios` IS the native repo.** It is where the project has always lived and where
`git remote add origin` pointed it on 2026-09-18; the GitHub repo is called `rounds-codex-native`
but the local folder keeps its original name. **Do not clone `rounds-codex-native` — you would end
up with two copies and edit the wrong one.** Every path below says `~/rounds-codex-ios` for that
reason.

```sh
cd ~
```
```sh
ls -d rounds-codex rounds-codex-app rounds-codex-ios
```

Clone whichever of the first two that lists as missing:

```sh
git clone https://github.com/kreithen/rounds-codex.git
```
```sh
git clone https://github.com/kreithen/rounds-codex-app.git
```

Then put the build repo on the Android branch:

```sh
cd ~/rounds-codex
```
```sh
git checkout claude/native-android-app-fzzjss
```

---

## 1. Refresh the project and its dependencies

```sh
cd ~/rounds-codex-ios
```
```sh
git pull
```
```sh
npm ci
```

`npm ci` restores `node_modules/`, which is ignored on purpose — it is a build artifact.

---

## 2. Build the web payload into `www/`

```sh
cd ~/rounds-codex
```
```sh
node scripts/build_native_payload.js ../rounds-codex-app /tmp/rc-payload --platform android --asset-packs
```

Expect **84.3 MB**, with the line `ok  84.3 MB, with 115.7 MB of headroom.` It refuses to build for
Android without `--asset-packs`, because 826 MB does not fit Play's 200 MB base-module cap.

```sh
rm -rf ~/rounds-codex-ios/www
```
```sh
cp -r /tmp/rc-payload ~/rounds-codex-ios/www
```

---

## 3. Build the asset packs into the project

```sh
cd ~/rounds-codex
```
```sh
node scripts/build_asset_packs.js ../rounds-codex-app /tmp/rc-packs --copy
```
```sh
node scripts/verify_asset_packs.js /tmp/rc-packs ../rounds-codex-app
```

Expect **11 packs, 1,153 files, 741.9 MB** and `all 48 checks pass`. That check is the one no build
tool does: base + packs must equal everything the app can request. Wrong one way and 742 MB ships
twice; wrong the other and a gallery is silently missing on a device, offline, with no error.

```sh
for d in /tmp/rc-packs/rc_*; do cp -r "$d/src" ~/rounds-codex-ios/android/"$(basename $d)"/; done
```

*(Corrected 2026-12-01: this line said `rc-*` from the day the modules were renamed to `rc_*`, and
with a hyphen it matches nothing and copies nothing, silently.)*

The Gradle wiring for these is already committed — `settings.gradle` includes all eleven and
`app/build.gradle` names them in `assetPacks`. Only the assets themselves are generated, and they
are gitignored.

---

## 4. Sync and open

```sh
cd ~/rounds-codex-ios
```
```sh
npx cap sync android
```
```sh
npx cap open android
```

Android Studio will index and run a Gradle sync on first open. That takes a few minutes and
downloads the Gradle distribution; let it finish before pressing anything.

**On first open it will say the Gradle JVM is incompatible — click "Use JVM 21".** Confirmed
2026-09-18: Gradle 8.14.3, which Capacitor 8 pins, supports JDK 8–24, and a current Mac's default
JDK is 25. JVM 21 is Studio's bundled JetBrains Runtime and the standard pairing for AGP 8.x.
Nothing about the project is wrong; it is a system-JDK mismatch and picking 21 settles it for good.

**Ignore two things that are not yours.** Studio's *"Error loading assistant panel"* is its own AI
sidebar. And Gradle prints `WARNING: Using flatDir should be avoided` twice — that is Capacitor's
own template using `flatDir` for the Cordova plugin libs.

### Check the wiring before anything slow

```sh
cd ~/rounds-codex-ios/android
```
```sh
./gradlew projects
```

**Confirmed working 2026-09-18**, `BUILD SUCCESSFUL in 1s`, listing `:app`, `:capacitor-android`,
`:capacitor-cordova-android-plugins` and all eleven `:rc-*` modules. It is seconds rather than
minutes and it is the real test of `settings.gradle`, so run it before a full build.

---

## 5. Run it before configuring anything else

Make the emulator first if you have not: **Tools → Device Manager → + → Phone → Pixel 8**, and on
the system-image step take an **arm64** image labelled **"Google Play"** (not "Google APIs") —
`native/TESTING-ON-ANDROID.md` explains why both of those matter.

Press **▶**. Then check five things, in this order:

1. **The splash is the Rounds Codex mark on dark navy**, not Capacitor's blue cross on white. If it
   is the cross, `make_android_splash.py` did not run or `cap sync` overwrote it.
2. **The medical disclaimer appears and its accept button is actually tappable.**
3. **The library paints 183 conditions.**
4. Open a gallery, take a quiz, open a calculator.
5. **Open USMLE PREP.** This is the one to check deliberately: Capacitor's `WebViewLocalServer`
   routes a path whose last segment has no `.` back to the root `index.html`, and `usmle/` has no
   dot. Without `fix_usmle_link.js` you get the main shell with its base set to `/usmle/`, every
   `content/*.json` 404s, and the screen reads "Content didn't load" with the tab bar still on it.
   The patcher is in the payload chain; this is how you confirm it survived.

**Debug with `chrome://inspect`** from desktop Chrome with the emulator running. That is the Android
equivalent of Safari's Web Inspector.

### The edge-to-edge check, in that console

```js
[!!document.getElementById('rc-safe-area'),
 getComputedStyle(document.querySelector('.app')).paddingTop]
```

The first says the safe-area patcher ran. The second says whether the inset resolved. **A `0px` with
the header sitting under the status bar is the activity side**, not the CSS — but note that `0px` is
*correct* on a WebView older than 140, because there Capacitor pads the decor view natively instead
of passing insets through. Check the WebView version before treating 0 as a fault:

```js
navigator.userAgent.match(/Chrome\/(\d+)/)[1]
```

Also look at the **status bar icons**. They should be light against the dark navy. If they are dark
and unreadable, `plugins.SystemBars.style` is not reaching the build.

---

## 6. The experiment that settles the size decision

This is the one open engineering question in the whole Android project: **can Capacitor's
`WebViewLocalServer` read a file out of a Play install-time asset pack?** The layout is chosen so it
should need no code change, but nobody has run it and a container cannot.

⚠ **`installDebug` and Android Studio's plain Run install the BASE MODULE ONLY.** Install-time asset
packs ship as split APKs and a base-only install does not carry them — so the galleries would 404
and it would look exactly like this failing when it had simply never been installed. That is the
wrong conclusion drawn from the right observation, on the one test everything hangs on.

**Use Android Studio's own deploy-from-bundle, not the bundletool CLI.**
**Run → Edit Configurations → Deploy: "APK from app bundle"**, then press ▶. Studio builds the
bundle and installs the split APKs with its own bundled bundletool, so the asset packs come along.

That is the easy route and it exists because **`bundletool` is NOT installed with Android Studio** —
the CLI is a separate JAR. Only reach for it if the Studio route misbehaves:

```sh
brew install bundletool
```
```sh
cd ~/rounds-codex-ios/android
```
```sh
./gradlew :app:bundleDebug
```
```sh
bundletool build-apks --local-testing --bundle=app/build/outputs/bundle/debug/app-debug.aab --output=/tmp/rc.apks
```
```sh
bundletool install-apks --apks=/tmp/rc.apks
```

⚠ Confirm those flags against Google's current documentation — `developer.android.com` is blocked
from this session, so they are from memory. The shape of the trap is not in doubt.

**Then:**

1. Turn on **Airplane Mode** (swipe down twice, tap the aeroplane).
2. Open a **Cardiac** gallery and open a full-size page.
3. Play a recording.

**If it renders, option A is settled** and the other ten packs are already built. **If it 404s, stop
and take option B** — `add_media_root.js` sets `RC_MEDIA_ROOT` to the public origin and the media
streams instead. Do not spend a day on it.

Either way, **write the answer into `HANDOFF-android-app.md` §4.3 with the date**, and if it is B,
rewrite the two sentences in `PLAY-LISTING-DRAFT.md` §3 that promise offline artwork and a
downloadable PDF per gallery. Saying it in the listing is far cheaper than a reader finding it.

---

## 7. Signing, and the App Links fingerprint

Generate an upload key. **Keep it out of the repo** — `.gitignore` already blocks `*.keystore`,
`*.jks` and `keystore.properties`, and a committed keystore is a credential you cannot un-publish.

```sh
cd ~
```
```sh
keytool -genkey -v -keystore rounds-codex-upload.jks -keyalg RSA -keysize 2048 -validity 10000 -alias upload
```

Store the password in your password manager. `keytool` asks for ONE password and writes a PKCS12
keystore, so the Studio wizard's **Key password** field takes that same string — there is no second
password to remember. Then **Build → Generate Signed App Bundle or APK** in Android Studio
(macOS menu bar, not the Studio window; or press Shift twice and type `generate signed`), select
that keystore, and upload the `.aab` to **Internal testing**.

In the variants list, **the green tick next to `release` is not a selection** — it marks which
variants are signable. Click the ROW so it highlights, or Create refuses with "Please select the
build variants to build and sign".

**Only after that first upload** can App Links be finished, because the fingerprint has to be
Google's app signing key and it does not exist until Play creates it:

1. Go straight to the key management page — the Console's **App integrity** entry is now a
   signpost that forwards to **Protected with Play**, and the certificates are not on either of
   those pages:

   ```
   https://play.google.com/console/u/0/developers/<DEV-ID>/app/<APP-ID>/keymanagement
   ```

   Both ids are in the URL of any page of the app.
2. Scroll to **Digital Asset Links JSON** at the BOTTOM of that page and copy the snippet Google
   generates. Do not read a fingerprint off the page by eye: **the only fingerprint rendered as
   plain text there is the UPLOAD key's**, and the app signing key's sits behind copy-to-clipboard
   chips with no visible value. The page is laid out to hand you the wrong one.
   (If you do use a chip: **Classical key → SHA-256**, not the Post-quantum one — that is beta
   and Digital Asset Links does not use it.)
3. Send it to me, or run it yourself:

```sh
cd ~/rounds-codex
```
```sh
node scripts/make_assetlinks.js <THE-SHA-256> ../rounds-codex-app/.well-known/assetlinks.json
```
```sh
node scripts/make_assetlinks.js --check ../rounds-codex-app/.well-known/assetlinks.json
```

Then that file has to be deployed to the live site, and `_headers` needs a
`Content-Type: application/json` line for it the same way the iOS AASA has one.

**DONE 2026-09-21, shipped live as v150** — fingerprint
`82:36:E4:...:FA:01`, `roundscodex.com` only, matching the manifest's intent filter.

*(2026-12-01: that sentence is the error in one line. The FILE went live on
`rounds-codex.netlify.app`, which is the app's site; the FILTER named `roundscodex.com`, which is
the landing site and serves no such file. They never matched. See "Shared links, and what was
actually missing" at the top.)*

⚠ **Publishing the UPLOAD key's fingerprint instead produces a file that verifies against nothing,
and the failure is silent** — links simply open in Chrome. Both are valid SHA-256 strings, so no
checker can tell them apart.

---

## What is already done, so you do not redo it

| | |
|---|---|
| Android platform | generated by Capacitor 8.5.2, committed |
| targetSdk 36 | what Play requires for a new app — Capacitor 8 sets it |
| App Links filter | six prefixes, ~~`roundscodex.com`~~ **`rounds-codex.netlify.app` since 2026-12-01**, `autoVerify` — and `verify_routes.js` checks the real manifest |
| Launcher icons | all five densities, adaptive + round + legacy + monochrome |
| Splash | eleven sizes, brand mark on `#0B1120` |
| Asset packs | eleven modules wired into Gradle; only the assets are generated |
| Edge-to-edge | `plugins.SystemBars` — and the default would have shipped dark status icons on a dark app |
| Payload | 84.3 MB, `verify_ios_variant.js` 31/31 |
