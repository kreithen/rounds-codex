# The Mac runbook — from a clone to a submitted app

**Written 2026-08-17.** Everything that cannot be done from a cloud session, in order, with the
commands. The web side is finished and live at v128; this is the rest.

Read `native/background-assets-plan.md` for *why* the shape is what it is. This file is *how*.

**Decisions already taken — do not reopen:**

| | |
|---|---|
| Bundle identifier | **`com.roundscodex.app`** — permanent, already in the deployed AASA |
| Devices | **Universal — iPhone and iPad** |
| Minimum iOS | **Support below 26 and stream**; asset packs are iOS 26+, and `RC_MEDIA_ROOT` falls back to the public origin underneath |
| Login wall | **None on iOS.** Web keeps it |
| Ask Rounds Codex | **Removed from iOS.** Web keeps it |
| Price | Free, no IAP, no Restore Purchases in v1 |

**Marked ⚠ where I could not verify something from a container.** Those are the places to read the
real documentation rather than trust this file.

---

# ▶ THE 1.1 BUILD — iPhone Duo, iPad, and two bug fixes (written 2026-12-01)

**Start here for the next build. Everything below this section is the 1.0 runbook, kept because
the reasons in it still hold; where a step in it is now wrong it says so.**

**One command per line.** Do not paste a block — `cap init`'s prompt swallowed one in August, and
a pasted block leaves its last line un-run.

## What 1.1 is

| | |
|---|---|
| **iPhone Duo** | Built with Xcode 27.1, the app gets the whole of both displays and keeps clear of the strip down the side where the clock and camera sit. Unfolded it lays out for the width it is given instead of showing a phone column, and as it unfolds the tab bar moves to a rail down the side so the height goes to content. |
| **iPad** | First build to carry the sidebar and the two panes (web v146/v147), and the full-size gallery viewer (v149). Held sideways, a quiz and a gallery sit in the middle of the screen (v153) — on the web they sat 100 points to the right from September until 2026-12-01. |
| **Full-screen illustration** | On the open Duo and on iPad the page takes the height of the screen: 545 points wide instead of 437 with the Duo open and upright, 413 instead of 335 as it unfolds. The title, the hint and the row of small pictures now sit **over** the page for about three seconds after each touch and then fade. Phones, and the Duo closed, are exactly as they were. Asked for from the simulator on 2026-12-02, the day of the build. App builds only: the website's viewer is unchanged. |
| **"Leave us a review"** | Opens the App Store on the review sheet. In 1.0 it shows a message saying the app is not in the store yet. |
| **Shared links** | Open in the app, **on the page the link names**. In 1.0 they open Safari: the project claimed the wrong host. And nothing told the app which page — see "Shared links: the half that was missing" below. |
| **Status bar** | White clock and icons on the dark app in every appearance. In 1.0 they are dark on dark when the phone is in light mode. |
| **A security patch** | The Capacitor runtime inside the app goes from 8.5.0 to **8.5.1**. 8.5.0 has a published critical flaw (CVE-2026-103922); 1.0 was built two weeks before it was announced. Found on 2026-12-02, the day of the build. |

## What Apple actually requires, with the source

Read from Apple's own pages on 2026-12-01 — the device is newer than anything I knew, so none of
this is from memory. Quotations are Apple's.

- **The SDK decides it, not a setting.** *"Apps built with the iOS 27.1 SDK or later are optimized
  for iPhone Duo."* An app built with an older SDK runs in a compatibility mode at a familiar phone
  size — which is what the photographs of a friend's Duo showed in November. There is **no
  Info.plist key** to add; the tech talk names only `UIRequiresFullScreen`, and this project does
  not set it.
- **Xcode 27.1.** *"The iPhone Duo simulator in Xcode 27.1"* · *"To get the full-screen experience,
  download Xcode 27.1."*
- **The scene life cycle**, which the iOS 27 SDK makes mandatory. **Already done**: the project has
  had `SceneDelegate.swift`, the `UIApplicationSceneManifest` and `configurationForConnecting` since
  Capacitor 8.5 generated it. Checked against the template in the `@capacitor/cli` tarball.
- **The badge comes from screenshots.** *"When you submit iPhone Duo screenshots in App Store
  Connect, your App Store product page will display a badge to let people know your app is optimized
  for iPhone Duo."* Sizes and the shot list: `native/SCREENSHOT-SHOTLIST.md`.
- **Two dates.** From April 2027 every upload must be built with the iOS 27 SDK or later, and Duo
  screenshots become required for any app built with 27.1. So this rebuild was coming regardless.

## Before you start

- **macOS Tahoe 26.6 or later, then Xcode 27.1 or later.** Check the Mac before anything else:
  Apple menu → **About This Mac**. If it says less than 26.6, run **Software Update** first.
  Apple's words: *"Xcode 27.1 requires a Mac running macOS Tahoe 26.6 or later"*, and its table
  gives the same minimum for 27.2 and for the 27.3 beta. (Read 2026-12-01 from the Xcode support
  page and the 27.1 and 27.2 release notes. This line said "I do not know" until then.)
- **Use the release the App Store offers** — by Apple's table the newest is 27.2. That is "27.1 or
  later": it carries the iOS 27.2 SDK, and Apple's rule is *"the iOS 27.1 SDK or later"*. Not a
  beta from the developer site: uploads built with beta tools have historically been refused, and
  27.3 is one.
- **The first simulator launch is slow, and that is a listed fault, not a hang.** Apple, Xcode 27.1
  known issues: *"Initial Simulator launch can take several minutes."*
- **Node 22 or newer** — `node -v`. Capacitor 8's CLI refuses older. (Step 0 below says 18; that was
  true of Capacitor 7.)
- **The website must be at v153 first.** The payload is built from `rounds-codex-app`, so the
  review-link fix and the layouts have to be deployed before they can be in the app. All three
  went live on 2026-12-01: v151 (the review link and the wider layouts), v152 (the side rail for
  the unfolded display), v153 (the quiz and galleries centred on an iPad held sideways).

## 1. Get the three repos current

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

That one branch now carries the Android work as well (merged 2026-11-24), so it is the branch for
both platforms.

```sh
cd ~/rounds-codex-app
```
```sh
git pull
```
```sh
cat version.txt
```

**It must say `v153` or later.** If it says anything earlier, the Mac's copy is behind — run
`git pull` again, and if it still does, stop and tell me.

```sh
cd ~/rounds-codex-ios
```
```sh
git status --short
```

If that prints anything, **stop and send it to me** rather than discarding it: Xcode edits project
files quietly, and one of them may be something you meant.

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

(`git pull` matters even if you checked this branch out earlier today: it gained a second commit
that evening, and `git checkout` alone does not fetch it.)

That branch is four changes on top of what built 1.0: the version is **1.1 (5)**,
`App.entitlements` claims `rounds-codex.netlify.app`, the project has one more dependency —
Capacitor's own App plugin, which is what hands a tapped link to the app (`npm ci` just installed
it) — and the Capacitor runtime is the patched **8.5.1** (see "A security patch" in the table at
the top).

**`npm ci` ends with "9 vulnerabilities … 1 critical" and suggests `npm audit fix`. Do not run
it.** Those nine are in the command-line tools that run on this Mac while building; none of them
is inside the app, and `npm audit fix` would change versions this build was tested with. (Until
2026-12-02 it said ten and two. The tenth was the one that mattered, and it is fixed.)

One command reads the project and says what it is about to build:

```sh
cd ~/rounds-codex
```
```sh
node scripts/verify_native_project.js ../rounds-codex-ios --web ../rounds-codex-app
```

Expect **`0 failed`** and these two lines:

```
WHAT WILL BE BUILT:  iOS 1.1 (5)   Android 1.1 (2)   links on rounds-codex.netlify.app
CAPACITOR RUNTIME:   iOS 8.5.1   Android 8.5.2
```

If it says `iOS 8.5.0`, or fails on "node_modules holds the iOS runtime", the project was pulled
but `npm ci` was not run again: run it, then this check again. **Do not run `npx cap sync ios`
until this passes** — with the old runtime still installed, it would write the old version back.

Any `FAIL` names what is wrong, and usually the command that fixes it. Do not go on past one.

## 2. Build the payload

```sh
cd ~/rounds-codex
```
```sh
rm -rf /tmp/rc-payload
```
```sh
node scripts/build_native_payload.js ../rounds-codex-app /tmp/rc-payload --platform ios --version v1.1.0-ios > /tmp/build.log 2>&1
```
```sh
tail -6 /tmp/build.log
```

Expect `PAYLOAD : 826.3 MB`. Measured here on 2026-12-02 from the live v153 tree: 866,392,230
bytes in 2,456 files, which is 826.256 — near enough to a rounding edge that `826.2` would not
worry me either. Anything further off than that is not right: stop and send me the six lines.

Then nine greps. **Run them — build 2 of 1.0 went to App Store Connect without the safe-area fix
because the Mac's clone had not been pulled, and every command had looked like it worked.**

```sh
grep -c 'id="rc-safe-area-js"' /tmp/rc-payload/index.html
```
```sh
grep -c "RC_REVIEW_URL_IOS" /tmp/rc-payload/index.html
```
```sh
grep -c "reaches the App Store" /tmp/rc-payload/index.html
```
```sh
grep -c "@media (min-width:600px)" /tmp/rc-payload/index.html
```
```sh
grep -c "max-height:720px" /tmp/rc-payload/index.html
```
```sh
grep -c 'id="rc-l2-immersive"' /tmp/rc-payload/index.html
```
```sh
grep -c 'id="rc-native-links"' /tmp/rc-payload/index.html
```
```sh
grep -c "max(0px, env(safe-area-inset-top)" /tmp/rc-payload/index.html
```
```sh
grep -c -F ".viewer{padding-top:env(safe-area-inset-top)" /tmp/rc-payload/index.html
```

Or all nine at once, as one line that prints nine numbers:

```sh
for p in 'id="rc-safe-area-js"' 'RC_REVIEW_URL_IOS' 'reaches the App Store' '@media (min-width:600px)' 'max-height:720px' 'id="rc-l2-immersive"' 'id="rc-native-links"' 'max(0px, env(safe-area-inset-top)' '.viewer{padding-top:env(safe-area-inset-top)'; do printf '%s ' "$(grep -c -F "$p" /tmp/rc-payload/index.html)"; done; echo
```

Expect **1, 2, 0, 6, 2, 1, 1, 1, 1**. A `0` on the first means the build repo is not on the branch above;
a `0` on the second, or anything but `0` on the third, means the web clone is not at v151; the
fifth is the side rail — `2` means both halves are there (the website's rule and the app build's
restatement of it with the insets), `1` means the build repo is behind, `0` means the web clone is;
the sixth is the iPad centring (`0`: the web clone is older than v153); and the last is the link
handler — **`0` there means a tapped link would open the app on the wrong page**, and the build
repo is behind. The eighth was added on 2026-12-02, the day of the build: it is a fix to the
full-screen illustration, whose title sat on the top edge of the page when the Duo is open and
held upright. `0` means the build repo was pulled before that fix — `git pull` in `~/rounds-codex`
and build the payload again.

**The fourth was 5 until the afternoon of 2026-12-02 and is 6 now, and the ninth is new.** Both are
the larger full-screen illustration, asked for from the simulator that day: it is one more
`(min-width:600px)` rule, written by the build repo, so `1 2 0 5 2 1 1 1 0` means exactly one thing —
`~/rounds-codex` was built before that change. `git pull` there and build the payload again. (The
payload built that morning printed `1 2 0 5 2 1 1 1` and was right for its hour.)

## 3. Into the project

```sh
rm -rf ~/rounds-codex-ios/www
```
```sh
cp -r /tmp/rc-payload ~/rounds-codex-ios/www
```
```sh
cd ~/rounds-codex-ios
```
```sh
npx cap sync ios
```
```sh
grep -c '"AppPlugin"' ios/App/App/capacitor.config.json
```

Expect **1**: the App plugin is in this build. `0` means it is not, and then a tapped link opens
the app on whatever page it was last showing. Run `npm ci`, then `npx cap sync ios` again; if it
is still `0`, stop and tell me.

```sh
git status --short
```

**Expect nothing.** What `cap sync` generates is already committed exactly as it writes it
(checked here with the same tool on the same versions), so a clean result is the confirmation. If
it lists `ios/App/CapApp-SPM/Package.swift`, send me the output — it is harmless, and I want to
know what differed.

```sh
npx cap open ios
```

If Xcode offers **"Update to recommended settings"**, click **Cancel**, as before. The first time
it opens it resolves one more Swift package (`CapacitorApp`, from `node_modules`); let that finish.

⚠ **I have not compiled this.** The plugin is Capacitor's own, added by Capacitor's own tool, and
the versions agree (`@capacitor/app` 8.1.2 beside the 8.5 core, iOS 15 and up) — but no session
has Xcode. **If the build fails and the error names `CapacitorApp` or `AppPlugin`**, send me the
error. The way out, if you would rather ship without link-opening than wait, is at the end of
step 5.

## 4. Run it on the iPhone Duo simulator — this is the step that matters

⚠ **Nothing in this section has been seen by me.** There is no iOS, no WebKit and no Duo simulator
in a cloud session. Everything was built and tested in Chromium against a *model* of the device —
Apple publishes screenshot sizes (which give 466 × 678 pt for the outer display and 669 × 951 for
the inner one) and **no inset values at all**. The CSS does not depend on the numbers; whether
WebKit hands the page the strip in the first place is the thing only this step can show.

**Choose the simulator.** In Xcode's toolbar, the run destination — the same control where you
picked iPhone 17 Pro Max for 1.0 — should now list **iPhone Duo**. Pick it and Run. ⚠ I have not
seen Xcode 27's toolbar; what follows the tap is Apple's, read 2026-12-01 from *Interacting with
your app in Device Hub*: simulators no longer open in the old Simulator app — *"When you launch
your app on a simulated device, Device Hub opens to show the device screen in a compact window."*

**The fold and turn controls are in a row under the picture of the phone.** Apple's words:

| to | do this |
|---|---|
| close it | *"click the Closed button"* |
| open it flat | *"click the Open button on the far right"* |
| half-fold it | *"click the Partially Open button in the middle of the three device pose buttons"* |
| turn it | *"Click the rotate button under the device bezel or choose Controls > Rotate Left"* (Option-click, or **Controls → Rotate Right**, turns it the other way) |

**Two things other developers hit, and their fixes.** ⚠ These are forum users' reports, not Apple's
words, and both were written during the 27.1 beta — try them only if you meet the symptom.

| what you see | what they did |
|---|---|
| **iPhone Duo is not in the list** | In Device Hub, **+ → iPhone → iPhone Duo**. If it is not offered there either: **Xcode → Settings → Components**, and Get (or Update) the iOS 27 simulator. |
| **The row has no Closed / Open buttons** | The Mac opened an older copy of Device Hub. Quit it, then open the right one from **Xcode → Open Developer Tool → Device Hub**. |
| **Two simulator windows, and no way to switch between open and closed** | The app was run from an older Xcode (one user saw exactly this from 26.6). **Xcode → About Xcode** must say 27.1 or later. |

**Then attach Safari's console.** On the Mac, in Safari: **Develop** menu → the entry for the
simulator → the app's page. For 1.0 that was Develop → Simulator → *device* → App. ⚠ Apple's Device
Hub page does not mention Safari, so the entry may now be named after the device — it is the one
with the app's page listed under it. No Develop menu at all: Safari → Settings → Advanced → "Show
features for web developers". In the console, type:

```js
rcSafeArea()
```

It prints the four insets the page was actually given, the viewport width, the usable width, and
how many layout rules it moved. **Do it four times and send me all four** — they are the first real
measurements of this device anyone on this project will have:

1. **closed**, upright — the **Closed** button
2. **open**, as it unfolds — the **Open** button, without turning anything
3. **open**, turned the other way — then the rotate button, once
4. **closed**, turned on its side — **Closed**, with it still turned

(Run `rcSafeArea()` again after each change — it reads the page as it is at that moment.)

**MEASURED 2026-12-02, from the simulator (Xcode 27.2, iOS 27.2), and what follows was right.**
The app compiled and ran first time. The strip IS reported to the page: nothing sat under it in any
of five positions. Read off the pictures, and off the size of the viewer's page, which is the
insets passed through a known formula:

| position | window | insets |
|---|---|---|
| closed, upright | 466 × 678 | right 84, bottom 34 |
| open, as it unfolds (it unfolds to **landscape**) | 951 × 669 | right 84, bottom 34 — the rail switched on |
| open, turned upright | 669 × 951 | top 84, bottom 34 |
| closed, turned on its side | 678 × 466 | the camera's band, about 87, on the left; status bar hidden |

The first guess had the top inset at 54 and the bottom at 21. The app adapts to whatever is
reported, so nothing depended on those; the test suite carries the measured rows now.
`rcSafeArea()` has still never been typed, so these are good to a point or two, not exact.

**What you should see.** Closed: `right` (or `left`) is a number around 80, `usable` is the viewport
minus it, `rulesShifted` equals `rulesFound`. Open, held so it is taller than wide: `left` and
`right` are 0 and `rulesShifted` is 0.

**Then look, in each posture:**

- **Nothing under the strip.** Library, a condition with audio (Heart Failure), a quiz, a gallery,
  the full-size viewer (its close and download buttons are the ones nearest the edges), NCLEX from
  Nursing mode, USMLE Prep from Medical mode.
- **The tab bar** is whole, with all five tabs, and not under the home indicator.
- **Closed, on a condition with audio:** the player shows play / previous / next but **not** stop or
  expand. That is correct — they drop below 400 pt of usable width so the scrubber stays aimable —
  and it is the visible proof the narrow-screen rules are firing.
- **Fold and unfold while a condition is open.** You should stay on that condition, and the layout
  should follow at once.
- **Open, as it unfolds:** the tab bar is a **rail down the left side**, the library has no logo
  block, and three condition cards are on screen without scrolling. A condition is a centred
  reading column beside the rail.
- **Open, as it unfolds, in a quiz, a gallery or a review session: there is NO rail, and that is
  correct.** Those three screens hide the tab bar on every device — a phone too — so here they take
  the rail's width back: the quiz sits in the middle of the display and a gallery is four pages
  across. If one of them is pushed to the right with an empty band down the left, that is the
  fault; tell me which.
- **Open, held upright:** the ordinary tab bar along the bottom, three cards across.
- **Closed after the open phone was turned: the app is sideways, and that is the SIMULATOR.**
  (2026-12-03, reported as a fault: "when we go from open to closed the image should be vertical".)
  Rotate turns the simulated phone and it stays turned when you click Closed — an open phone held
  upright and then folded shut is a phone lying on its side — so the app, correctly, shows its
  landscape layout, and Device Hub draws that closed phone standing up, which makes the page look
  sideways. Apple: *"The interface orientation on the outer display behaves like any other
  iPhone."* **`Device → Orientation → Portrait`** in the top menu bar stands it upright, and the
  page with it; the physician confirmed that with a picture. Nothing was changed in the app.
  The option not taken, in case it is asked for again: making iPhone portrait-only in `Info.plist`
  would hold the closed Duo upright always, and every ordinary iPhone with it; Apple's engineers
  say the INNER display ignores that list, so the open phone would still turn.
- **Open, either way round, with an illustration filling the screen:** the page runs from just
  under the strip (or the top of the screen) to just above the home bar. For about three seconds
  after you open it, swipe or tap, three things sit **over** the page — the title in a dark pill at
  the top, the zoom hint, and the row of small pictures in one dark panel at the bottom — and then
  they fade and leave the page bare. That is the design, as of 2026-12-02: the page was already as
  large as it could be with nothing over it. With the phone **closed** the viewer is as it always
  was, title above the page. If the page is still small and floating in black when open, the
  payload is older than that afternoon: step 2's ninth number will be `0`.
- **If the tab bar stays at the bottom when it unfolds**, the open display is not the shape I
  modelled. The rail switches on for a window 900–1023 points wide and 500–720 tall; `rcSafeArea()`
  gives the width, and `innerHeight` typed in the same console gives the height. Send me both —
  it is a one-line change to the box, and nothing is broken in the meantime.

**If something is wrong, which of two things it is:**

| what you see | what it means |
|---|---|
| Content runs under the strip, and `rcSafeArea()` shows `left` and `right` both **0** | WebKit is not reporting the strip to the page. The CSS is inert through no fault of its own, and the fix is on the native side: the web view gets pinned to the safe area's side edges in `SceneDelegate.swift`. **I have not written that Swift on purpose** — it would be code nobody has compiled, for a case that may not exist. Send me the four `rcSafeArea()` results and I will write it against what the simulator really reports. |
| Content runs under the strip, and `rcSafeArea()` shows a **non-zero** inset | A rule is missing or being out-ranked. Tell me which screen; `scripts/verify_safe_area.js` should have caught it and I want to know why it did not. |
| The app is a phone-sized window with empty space round it | It was not built with the 27.1 SDK. Check Xcode's version. |
| The app does not launch at all | Send me the Xcode console. The scene life cycle is the one hard requirement of the new SDK and the project has it, so this would be something else. |

**One known gap, stated rather than discovered later.** Apple's guidance has a third posture:
partly folded, like a tent or a laptop, where the middle of the inner display is the crease.
Native apps get an API (`ReservedRegion`) to keep things off it. A web view has no equivalent that I
can verify WebKit supports, so nothing here handles it. **The simulator can show it: click
Partially Open** — the middle of the three pose buttons — and tell me what sits across the fold.
*(Looked for again on 2026-12-01. Apple's engineers, summarising their iPhone Duo lab on the
developer forums, describe the web's own fold features — Viewport Segments and Device Posture — as
opt-in experimental features in iOS 27.1, switched on per phone in Safari's feature flags. So there
is nothing a shipped app's page can ask for yet; the gap is the platform's, not an omission.)*

## 5. The two fixes, on a real phone

**✅ ALL PASSED ON A REAL iPHONE, 2026-12-03 (TestFlight, 1.1 (5)):** the review button, the three
link taps, Airplane Mode, and the clock in light mode (the last on the physician's word, no
picture). **The iPad layout was then seen on the iPad Pro 13-inch (M5) simulator, iPadOS 27.2:**
the short bar of five buttons, the list beside an open condition, the quiz dead centre with no
bar, and a full-height illustration.

Neither can be tested in the simulator — it has no App Store app and does not fetch link
associations the way a device does. ~~Install on your iPhone from Xcode (cable, Developer Mode on).~~
**Changed 2026-12-03: upload first (step 6), then install the uploaded build through TestFlight** —
the way build 4 reached the phone in August, and it tests the very binary Apple will review. Once
Apple's "completed processing" email arrives: open the **TestFlight** app on the iPhone, tap
**Rounds Codex**, tap **Update**. If 1.1 (5) is not offered there, add it by hand in App Store
Connect: the app → **TestFlight** → the internal group → **Builds** → **+**.

- **About → Leave us a review.** The App Store should open on Rounds Codex with the *Write a Review*
  sheet up. The address is `https://apps.apple.com/app/id6802452599?action=write-review` — Apple's
  documented form — and that ID is the one on the landing page, but **this tap is the first time
  anything has checked it against the real store**. Apple's lookup service is blocked from a
  session. If it opens somebody else's app, the ID in `native/store-ids.json` is wrong: tell me.
- **A shared link — three taps, because there are three ways it can be half right.**
  First get a link into Messages: in the app, open **Heart Failure**, tap Share, send it to
  yourself. Then:
  1. **With the app open on some other page** (Rx, say), switch to Messages and tap the link.
     The app should come forward **on Heart Failure**. Back should go to the library.
  2. **With the app closed** — swipe it away in the app switcher first — tap the link again. The
     app should launch **on Heart Failure**, not on the library.
  3. A **gallery** link. The app has had no button that produces one since v74, so type this into
     a message to yourself, send it, and tap it:

     ```
     https://rounds-codex.netlify.app/g/dvt
     ```

     It should open the Deep Vein Thrombosis gallery, and Back should go to its condition.

  A link only does this when it is **tapped in another app** — Messages, Mail, Notes. Typed into
  Safari's address bar, or tapped on a page of the same site, it stays in Safari; that is iOS, not
  a fault. If a tap opens Safari, press and hold the link instead: **"Open in Rounds Codex"** in
  that menu means the claim is working and iOS has merely remembered an earlier choice.

  | what you see | what it means |
  |---|---|
  | It opens **Safari**, and the long-press menu has no "Open in Rounds Codex" | iOS has not accepted the claim. Check **Signing & Capabilities → Associated Domains** lists all three hosts — that screen shows what will be built, the file only shows what was typed. Then delete the app, reinstall, wait a minute and try again: the association is fetched at install. |
  | It opens the app **on the library**, or on whatever page it was showing | The App plugin is not delivering the link. Send me the `grep` from step 3 and, from Safari's Web Inspector, the result of typing `typeof Capacitor.Plugins.App` in the console. |
  | Tap 1 works and tap 2 lands on the library | The link that LAUNCHES the app is being lost. Tell me — it has two routes in (`appUrlOpen`, held by the plugin until the page listens, and `getLaunchUrl` as a second chance) and I will want to know which failed. |
- **The clock**, with the phone in **light** mode. It should be white. This is new in this build
  (the setting was added for Android in September and is shared), and nobody has seen it on iOS.
- **iPad, landscape:** the sidebar is a short pill hugging its five buttons, in the middle of the
  left edge. Until today's fix the app build stretched it to nearly twice that height. And **open a
  quiz and a gallery**: there is no sidebar on those two screens, and the content sits in the
  middle of the display. Pushed to the right with an empty band down the left is the old layout —
  it means the web clone is older than v153.

### Shared links: the half that was missing

The entitlement, the AASA on the website, and Android's equivalents all decide **one** thing:
whether the system opens the app instead of the browser. None of them tells the app **which
page**. That needs Capacitor's App plugin in the project to hand the link over, and a listener in
the page to act on it — and until 2026-12-01 the project had neither. Nobody had noticed, because
1.0 claimed the wrong host and so no link had ever opened the app at all.

It matters more than it sounds: with the entitlement corrected and nothing else, tapping a link
would have opened the app **on whatever page it was last showing**. In 1.0 the same tap opens
Safari on the right condition. The steps first written for 1.1 would have shipped that.

1.1 has both halves — `@capacitor/app` in the project, `scripts/add_native_links.js` in the
payload — and `scripts/verify_native_links.js` drives the page half through every kind of link.
**What no session can show is that the real plugin delivers the real link.** That is taps 1–3.

**The way out, if the plugin will not build or the taps fail and you would rather ship than wait.**
Two things, and they go together — do not do one without the other:

```sh
cd ~/rounds-codex-ios
```
```sh
npm uninstall @capacitor/app
```
```sh
npx cap sync ios
```

and in Xcode, **Signing & Capabilities → Associated Domains**, remove the line
`applinks:rounds-codex.netlify.app`. That puts links back exactly where 1.0 has them: they open
Safari, on the right page. Then delete the "Shared links open in the app" paragraph from What's
New. **Removing the plugin and leaving the entitlement is the one combination to avoid** — it is
the app-opens-on-the-wrong-page case.

## 6. Archive and upload

Version **1.1**, build **5** are already set. Run the Airplane Mode test in step 9 below against
this build — it is the app's main claim and a new SDK is exactly the kind of change that could
disturb it.

1. Run destination **Any iOS Device (arm64)**.
2. **Product → Archive**.
3. Organizer → **Distribute App** → App Store Connect → Upload. **Not "TestFlight Internal Only"** —
   a build sent that way can never be submitted for review.

**✅ DONE 2026-12-03: "App 1.1 (5) uploaded".** Three things stood in the way, in this order:

| what Xcode said | what it was | what cleared it |
|---|---|---|
| "App Store Connect access … is required. **No Accounts**" | The sign-in did not come across to Xcode 27.2. | **Xcode → Settings → Apple Accounts → Sign In…** Type the password only into Xcode's own window. |
| "Unable to process request - **PLA Update available** … agree to the latest Program License Agreement" | Not established. No Apple page offered an agreement to accept. | **Quit Xcode (⌘Q), open it again, Window → Organizer, Distribute App again.** It uploaded. |
| "No signing certificate **"iOS Distribution"** found" | A knock-on of the line above. Uploads are signed with Apple's cloud-managed certificate, so this Mac has no distribution certificate of its own and does not need one. | Nothing. It goes when the line above goes. |

**If "PLA Update available" comes back: restart Xcode and try again FIRST.** Only if that fails,
look for a notice at the top of `developer.apple.com/account` — the Account Holder is the only
one who can accept it, and Xcode 27 shows that person as "Admin", which is the same sign-in.
If there is no notice, start a request at `developer.apple.com/contact`; Apple calls back,
Monday to Friday, 9 AM to 7 PM Central.

**Then wait.** Apple processes the build and emails when it is ready (usually 15–30 minutes;
this one is 826 MB). Until that email, the build is in neither TestFlight nor the version page.

## 7. App Store Connect, for 1.1

**✅ SUBMITTED 2026-12-03 — "1 Item Submitted", *Waiting for Review*; *In Review* that evening; ✅ APPROVED, reported 2026-12-04.** What the page is like now,
and the order that worked:

1. Apps → the app → the blue **+** beside **iOS App** → `1.1` → Create.
2. **App Previews and Screenshots** (a tab beside the new, optional "Header and Search Results").
   Devices are tabs: *iPhone with Dynamic Island (medium display)*, **iPhone Duo**, *iPad 13"
   display*, *Apple Watch*.
   - **iPhone:** the August set carries over ("Using Existing Assets"). Left alone.
   - **iPhone Duo is ONE set of up to ten and takes all four sizes** (1398 × 2034, 2034 × 1398,
     2007 × 2853, 2853 × 2007), so the five closed and four open pictures went in together.
   - **iPad:** four new landscape pictures at 2752 × 2064 replaced the August set.
3. **What's New** and the **Description**, pasted whole. The counters under the boxes are a free
   check that a paste arrived complete: they read 3,240 and 1,322, which is 4,000 less the 760 and
   2,678 characters counted here beforehand. **Say the expected counter with every text.**
4. **Copyright** → `LLC`. **Build** → Add Build → 5. No encryption question was asked.
5. **App Review Information → Notes**, replaced (counter 477). **Version Release** → automatic.
6. **Save**, then **Add for Review**, then the confirmation.

**The iPad pictures were nearly uploaded as window grabs.** Asked for four simulator screenshots,
the physician sent four pictures of the Mac's window, frame and all — the right screens, the wrong
files. `sips -g pixelWidth -g pixelHeight ~/Desktop/*iPad*.png` said "not a valid file": nothing
had been saved. **Check the files exist at the right size before sending anyone to upload them.**
Retaken with `Controls → Screenshot`, 2752 × 2064 each.

- **What's New** — drafted in `app-store-submission-draft.md`, under "What's New in 1.1".
- **iPhone Duo screenshots** — this is what puts the badge on the page. Shot list and exact pixel
  sizes in `native/SCREENSHOT-SHOTLIST.md`, which also says how Device Hub takes them (a button
  under the device; the file lands on the Desktop) and what to do about the one fault Apple lists:
  **a Duo screenshot can come out black for the first few minutes after the simulator starts.**
  **Take them with `Controls → Screenshot` in the Mac's top menu bar, NOT the button under the
  phone** — on Xcode 27.2 the button fails on this device with "Cannot choose between 2 displays"
  (found on the Mac, 2026-12-03; the menu item gave the right size for both displays every time).
  Shoot while the simulator is still up from step 4, when those minutes have long passed.
  Apple's news post also mentions a **preview tool in App Store Connect** that shows how the
  product page will look on an iPhone Duo; ⚠ it does not say where it is, so look for it beside the
  screenshots once they are uploaded.
- **iPad screenshots and the iPad line** — drafted in September and never submitted because they
  were not true of 1.0. They are true of this build.
- **While you are there, three edits that have been waiting** and need no build: the Copyright
  field still says `Inc.` (it is `© 2026 Rounds Codex, LLC`), and the description still carries the
  two wrong claims in `app-store-checklist.md` ("Share any condition, section or gallery" and
  "197 of them illustrated").

---

## 0. Before you start

- Xcode, current release. `xcode-select -p` should print a path.
- Node 18+. **(Now Node 22+ — Capacitor 8's CLI requires it. See the 1.1 section above.)**
- Apple Developer Program membership active. ⚠ It is enrolled as **Individual**, not Organization — see step 1 and `app-store-checklist.md` §7.
- Both repos cloned. The build repo is `kreithen/rounds-codex`, branch `claude/native-ios-app`.
  **(For 1.1 the branch is `claude/ios-large-screen-layout-6n2sur`, and the Capacitor project is in
  its own repo — see the 1.1 section above. The `git clone` lines below are how 1.0 started.)**

```sh
git clone https://github.com/kreithen/rounds-codex.git
cd rounds-codex && git checkout claude/native-ios-app
git clone https://github.com/kreithen/rounds-codex-app.git ../rounds-codex-app
```

## 1. ~~Identifiers and the AASA~~ — DONE, v129, 2026-08-17

Team **`744JSM2Z3H`**, bundle **`com.roundscodex.app`**. The live Universal Links file carries
`744JSM2Z3H.com.roundscodex.app` and the placeholder marker is gone. Nothing to do here.

Those two strings are what step 4 needs for Associated Domains and signing.

**⚠ CONFIRMED 2026-08-17: the account is enrolled as Individual, not Organization.** The checklist
had recorded Organization since 2026-08-14 and it was never verified. It does not block submission,
but the seller name buyers see will be the individual's legal name rather than Rounds Codex, Inc. —
which is not what the `© 2026 Rounds Codex, Inc.` on 1,020 illustration pages, the in-app footer and
the App Store Copyright field say. Full detail and the switching process: `app-store-checklist.md` §7.
The lead time is the risk, not the work — file the request early even if you decide later not to
wait for it.

## 2. Build the web payload

One command. It copies the tree, runs the three patchers in order, strips everything the asset packs
carry, drops everything the app cannot reach, and checks the size.

```sh
cd rounds-codex
rm -rf /tmp/rc-payload
node scripts/build_ios_payload.js ../rounds-codex-app /tmp/rc-payload --version v1.0.0-ios
node scripts/verify_ios_variant.js /tmp/rc-payload      # expect: all 28 checks pass
```

Expect **≈826 MB** — v1 bundles all the artwork and audio (see steps 5 & 6). The script warns if
the total is far off, which means the resolved file set and the tree have diverged.

`verify_ios_variant.js` needs `RC_PW=<dir containing node_modules/playwright-core>` and Chromium. If
you would rather not install Playwright on the Mac, skip it — it already passed here on the same
bytes, and step 9 tests the real thing on a real device.

## 3. Capacitor project

```sh
mkdir -p ~/rounds-codex-ios && cd ~/rounds-codex-ios
npm init -y
npm i @capacitor/core @capacitor/cli @capacitor/ios
npx cap init "Rounds Codex" com.roundscodex.app --web-dir=www
rsync -a --delete /tmp/rc-payload/ www/
npx cap add ios
npx cap sync ios
npx cap open ios
```

**Run these one at a time, not as one pasted block.** `cap init` asks an interactive question
("Create free Ionic account?") and it SWALLOWS whatever was pasted behind it — the config write,
the rsync and `cap add ios` all vanished into that prompt on the first run. A pasted block also
leaves its last line sitting un-executed on the prompt with no Return after it, which is how
`npx cap sync ios` silently did not run and the app was tested twice against stale bytes.

**Capacitor 7 uses Swift Package Manager, not CocoaPods** (verified 2026-08-17, Capacitor 7.4 /
`capacitor-swift-pm` 8.5.0). Nothing to install; `cap add ios` writes `Package.swift` itself.

**After ANY change to the payload the sequence is rsync → `npx cap sync ios` → ▶.** rsync alone
updates `www/` and nothing else; `cap sync` is what copies `www/` into `ios/App/App/public`.
Xcode will happily rebuild and relaunch the previous content.

`capacitor.config.json` needs one addition — the app must be reachable over a real origin, because
**`file://` does not work**: the content loader uses `fetch`, and off disk the app shows "Content
didn't load" with no page error. This is the single most likely "the app is blank" cause.

```json
{
  "appId": "com.roundscodex.app",
  "appName": "Rounds Codex",
  "webDir": "www",
  "server": { "iosScheme": "capacitor" },
  "ios": { "contentInset": "always" }
}
```

## 3b. Run it before configuring anything — CONFIRMED WORKING 2026-08-17

Xcode 26.6 ships with **no simulator runtime**. The toolbar says `iOS 26.5 Not Installed`. The
`Get` button works but shows no progress anywhere obvious; `xcodebuild -downloadPlatform iOS`
does the same download with a percentage in the terminal. ~8 GB. `xcrun simctl runtime list`
prints `(Ready)` when it lands.

The device list is the **iPhone 17** family, not 16 — **iPhone 17 Pro Max** is the 6.9" device to
use for the required screenshots.

**One real bug was found the moment it ran, and it could only have been found here.**
`RC_ROOT` is computed by stripping the last path segment off `location.href`. Every URL the
website is served at has a path, so the strip is safe there. Capacitor's WKWebView loads the page
at **`capacitor://localhost` with no trailing slash**, so the strip ate the HOST:

    [location.href, location.origin, RC_ROOT, base.href]
    ["capacitor://localhost", "capacitor://localhost", "capacitor://", "capacitor://"]

`<base>` became `capacitor://`, every relative fetch resolved to `capacitor:///content/*.json`,
and that is a **different origin** — WebKit blocked all eight content files as cross-origin and
the app painted its shell over "Content didn't load". Fixed by `scripts/fix_root_authority.js`,
now the second step of the payload chain, guarded by `scripts/verify_root_authority.js` (which
fails on the pre-fix tree, printing the same `capacitor://`).

Diagnosis route worth reusing: the loader writes the real reason into `#screen`, so **dismiss the
disclaimer and read the page** before anything else — it said "Load failed", which is WebKit for
*the request never completed*, not a 404. Then Safari → Settings → Advanced → "Show features for
web developers" → **Develop → Simulator → <device> → App** gives a full Web Inspector on the
WKWebView, which is where the three-slash URL was visible. That console is the tool for every
WebKit question this project has been unable to answer from a container.

## 3c. Safe areas — fixed 2026-08-18, and how it was found

Reported from the device: the specialty header and the three-mode switch rendered under the clock
on every cold load, and a downward swipe corrected it.

The app declares `viewport-fit=cover` and handles only `safe-area-inset-**bottom**`, in two places.
There is no top inset in the shipped CSS — invisible on the website, where Safari's toolbar occupies
that strip. `scripts/add_safe_area.js` (last in the payload chain) supplies six rules, and
`capacitor.config.json` moves to **`"contentInset": "never"`** so UIKit stops adding an inset the
page now provides itself.

**`.never` does not zero `env()`** — measured on the iPhone 17 Pro Max simulator: `.app`
padding-top **62px**, `.nav` bottom **48px** (14 + 34). That was the thing worth checking rather
than reasoning about.

**The bug survived one whole rebuild for a boring reason, and it is the reason to run the check.**
The Mac's clone had not been pulled, so `add_safe_area.js` did not exist locally and the payload
was built without it — while every command looked like it had worked. Build 2 shipped to App Store
Connect missing the fix. Two greps settle it in a second:

```sh
grep -c "add_safe_area" /tmp/build.log          # the patcher ran
grep -c "rc-safe-area"  /tmp/rc-payload/index.html   # its output is in the payload
```

and in the app itself, via Safari's Web Inspector on the running build:

```js
[!!document.getElementById('rc-safe-area'),
 getComputedStyle(document.querySelector('.app')).paddingTop,
 getComputedStyle(document.querySelector('.nav')).bottom]
```

`[false, ...]` means the bytes never arrived — a build problem, not a CSS one. Check that before
changing any CSS.

## 4. Xcode: targets, signing, capabilities

In the `App` target:

1. **General → Supported Destinations** — keep iPhone **and** iPad.
2. **Signing & Capabilities** — team `744JSM2Z3H`, automatic signing. (The team displays under the individual's name, not Rounds Codex, Inc. — see step 1.)
3. **+ Capability → Associated Domains**, add `applinks:roundscodex.com`.
   **⚠ THIS LINE IS WHY SHARED LINKS HAVE NEVER OPENED THE iOS APP.** It names the download page's
   site, not the app's. The app shares links on `rounds-codex.netlify.app`, and that is the host
   the entitlement has to claim. 1.0 (4) was built from exactly this instruction. Fixed in the
   project for 1.1 (`applinks:rounds-codex.netlify.app`, plus the two brand hosts); found on
   2026-12-01, the first time the real project file was read rather than the reference copy.
4. **No Background Assets capability, and no downloader extension.** v1 bundles all the media, so
   there is nothing to download and nothing to declare. The ⚠ that used to sit here — whether
   Apple-hosted packs need a separate extension target — no longer has to be answered.
5. **Info.plist**:
   - `NSAppTransportSecurity` — leave default. Everything is HTTPS.
   - `UISupportedInterfaceOrientations~ipad` — all four.
   - No camera, microphone, location or photo-library keys. The app uses none, and an unused
     purpose string invites a question you have no reason to answer.

## 5 & 6. ~~The seam~~ and ~~asset packs~~ — NOT IN v1 (decision, 2026-08-17)

**v1 bundles every gallery page and every recording in the app: ~826 MB of payload, an App Store
download of roughly that, against Apple's 4 GB ceiling.** `RC_MEDIA_ROOT` stays unset, so media
resolves exactly as it does on the website — from the bundle, offline, on every supported iOS
version rather than only 26+.

That removes, in one decision, the three pieces of this build that had never been verified: the
`WKURLSchemeHandler` seam between a WKWebView and a pack container, the downloader-extension
question, and packs going through App Review separately from the binary. **No Swift is needed for
media at all.** There is nothing to write here.

What it costs, stated plainly: changing one illustration now means a new binary and a new review.
That is the trade that was chosen, not an oversight.

Everything for the pack route is still in the repo and still current if it is ever wanted:
`scripts/plan_asset_packs.js`, `scripts/build_asset_pack_manifests.js`, `native/manifests/`, and
`build_ios_payload.js --asset-packs`, which restores the stripping. `native/background-assets-plan.md`
carries the design.

## 7. ~~Archive and upload~~ — DONE 2026-08-17, 1.0 (1) uploaded

Kept because the next build repeats it. Things that cost time the first time:

- **Xcode ships no simulator runtime** — `xcodebuild -downloadPlatform iOS` (~8 GB, visible
  progress). The device family is iPhone **17**, not 16.
- **The archive needs `Any iOS Device (arm64)`** as the run destination or Product → Archive is
  greyed out. **Product** is in the macOS menu bar, and the Xcode Cloud wizard is a different
  menu — cancel out of it if you land there.
- **"Update to recommended settings" — click Cancel.** One of its items is *Enable User Script
  Sandboxing*, which breaks build scripts in Capacitor projects. The warning is cosmetic.
- **The app icon must have no alpha channel.** `sips` via BMP does NOT strip it (sips writes
  32-bit BMP); via **JPEG** it does, because JPEG cannot carry alpha:
  `sips -s format jpeg -s formatOptions best in.png --out /tmp/f.jpg && sips -s format png /tmp/f.jpg --out AppIcon-512@2x.png`
  Capacitor's slot is a single `AppIcon-512@2x.png` at 1024x1024.
  **Use the circular mark alone, not the full lockup** — the wordmark is about three pixels tall
  at home-screen size, and Apple's guidance is to keep text out of icons.
- **A development profile needs a registered device.** "Your team has no devices" is not a signing
  failure — plug the iPhone in (Developer Mode on, iOS 16+) and it resolves itself on the next
  build. Distribution signing needs no device.
- **Xcode offers to create the App Store Connect record during Validate**, and its default Name is
  literally `App`. That field is the App Store name — set it before clicking Next.

## 7b. Archive and upload (the steps)

1. Set the version to **1.0.0**, build **1**.
2. Any Device (arm64) → **Product → Archive**.
3. Organizer → **Distribute App** → App Store Connect → Upload.

## 8. App Store Connect

Copy is drafted and current in `app-store-submission-draft.md` — counts refreshed 2026-08-17,
attribution is the plural framing, and nothing promises an AI tutor.

- **Name / Subtitle / Keywords / Description / Promotional Text** — paste from the draft.
- **Support URL** `https://roundscodex.com/support/` · **Privacy Policy URL** `https://roundscodex.com/privacy/`
- **Copyright** `© 2026 Rounds Codex, LLC` — ⚠ the live listing still carries `Inc.`, submitted before the entity was checked on 2026-09-11. Correct it at the next version submission.
- **Privacy label: Data Not Collected.** True of this binary — Ask was the only thing that
  transmitted anything and it is gone from the iOS build.
- **Age rating** ⚠ Medical/Treatment Information. Apple revised the tiers in 2025; read the current
  questionnaire rather than a remembered band.
- **Export compliance** — HTTPS only, standard exemption, but the question must be answered.
- **App Review notes** — paste verbatim from the draft. The Guideline 1.4.1 answer on the dosage
  calculator is good as written.
- **Sign-in required: No.**
- **Screenshots** — 6.9" iPhone and 13" iPad. **`native/SCREENSHOT-SHOTLIST.md`** has all eight
  with the exact navigation, the simulator status-bar command, and the four things not to
  photograph. Shot 6 (the review card) is the only one that needs setting up in advance.

## 8b. One command before you archive

```sh
RC_PW=<dir with node_modules/playwright-core> sh scripts/preflight.sh ios ../rounds-codex-app
```

Builds the payload and runs every guard against **the bytes that go in the bundle**, not the ones
they came from: service worker, fonts, the full app end-to-end, the iOS variant's 28 checks, the
shipped counts, and whether the asset pack plan still matches the tree. One pass/fail summary.

Without `RC_PW` the browser suites are **skipped and reported as skipped** — which is not the same
as green, and the script says so rather than printing a clean bill.

`sh scripts/preflight.sh web ../rounds-codex-app` is the same thing for the website, and adds the
version/copyright, legal-page and AASA checks that only apply there.

## 9. Before you press submit

- ~~**Airplane Mode, cold, on a real device.**~~ **PASSED 2026-08-17** — iPhone 16 Pro Max, iOS
  26.6: force-quit, Airplane Mode, relaunch, full-size gallery page rendered. Re-run it against the
  final archive rather than treating this as settled for every future build. Offline is the main claim and nothing in a container
  can test it. Force-quit, enable Airplane Mode, launch: library, a condition, a quiz, a calculator,
  and a gallery — including opening a full-size page, which in v1 is in the bundle and must render
  with no network at all. If any gallery page is blank offline, the payload lost files it should
  have kept.
- **Tap a `/c/<id>` link** from Messages with the app installed. It should open in the app. If it
  opens Safari, the AASA appID is wrong (step 1) or Associated Domains is missing (step 4).
- **First run** — the medical disclaimer must appear before any content, and its accept button must
  actually be tappable.
- **My account** — no "Signed in", no Sign out, no Delete my account, and "Clear my saved data" works.
- **Three conditions still carry `verified:false`** — `metabolic-syndrome`, `hip-fracture`,
  `back-pain`. Review them so the RC VERIFIED badge is uniform under a "clinically reviewed" claim.

## 10. After approval

- Ask me to remove `noindex` when the copyright filing is ready — it very likely starts the §412
  window and that never reopens.
- Core Spotlight indexing of the 183 conditions is the highest-value remaining Guideline 4.2 signal
  and is a normal update, not a v1 blocker.

---

## If it goes wrong

| symptom | cause |
|---|---|
| Blank app, or "Content didn't load" | Served from `file://`. Check `iosScheme` (step 3). |
| Every `content/*.json` 404s | A second `<base>` tag, or a new one-segment route missing from the `RC_ROOT` regex. |
| "WebKitBlobResource error 1." on returning to a backgrounded tab | The service worker cloned or failed to drain a navigation body. Read the `sw.js` section of `CLAUDE.md` and run `node scripts/verify_sw.js`. It has shipped four times. |
| Universal Links open Safari | Wrong appID in the AASA, missing Associated Domains, or Apple's CDN still serving the old file. |
| Galleries show broken images | The payload was built with `--asset-packs` (which strips the artwork) or `cap sync` was not run after rebuilding it. v1 must carry the media. |
| A patcher aborts with "expected exactly 1 occurrence" | The web app's wording changed under it. That is the anchor doing its job — fix the script, never loosen the anchor. |
