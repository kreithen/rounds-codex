# HANDOFF — Rounds Codex on Google Play (the Android app)

**Written 2026-09-09 to start this work in its own conversation.** Everything a new session needs
is here or named here. Do not run this from the main build conversation or the iOS conversation:
two sessions pushing one branch collide, and neither of those carries anything this needs.

**Branch: `claude/native-android-app`** in `kreithen/rounds-codex` (create it from
`origin/claude/native-ios-app`, not from `main` — the payload scripts live on the iOS branch and
have never been merged). Tell the new session the branch name explicitly; it will otherwise default
to the main build branch.

**One line:** the iOS app has been live since 2026-08-26 as a Capacitor shell around a no-wall build
of the web app with every gallery page and recording bundled. **Android is the same shell, the same
payload, a second platform folder in the same Capacitor project** — plus the things Google Play does
differently from Apple, which are the bulk of this document.

---

## 0. Read these first, in this order

All on `origin/claude/native-ios-app` unless noted. Read them with `git show origin/claude/native-ios-app:<path>`
or check the branch out.

| file | why |
|---|---|
| `HANDOFF-native-ios-app.md` | The iOS handoff. Same shape as this one; the constraint, the traps and the decisions all carry over. |
| `native/MAC-RUNBOOK.md` | **How the iOS app was actually built, step by step, with the bugs that were found on the Mac.** Steps 2–3 are the payload and the Capacitor project; Android reuses both. |
| `app-store-checklist.md` | The record of the iOS submission through to "LIVE — 2026-08-26", including Apple's Guideline 2.1 information request and how it was answered. The Play review will ask similar things. |
| `scripts/build_ios_payload.js` | The payload chain. Read the header: the order of the six patchers is load-bearing. |
| `scripts/build_ios_variant.js`, `scripts/verify_ios_variant.js` | The no-wall variant and its 28-check guard. Android ships the same variant. |
| `store-strategy.md` §3 | The only earlier discussion of Android. **Its TWA recommendation is superseded by §3 below** — read it for the three planning points, not the route. |
| `native/background-assets-plan.md`, `native/asset-packs.json`, `native/manifests/` | The 11 category asset packs (742 MB) that iOS v1 did *not* use. **Android needs them** — see §4.3. |
| `CLAUDE.md` (this branch) | Project-wide context; the service-worker section and "how to work here" apply. |
| `iphone-ultra-plan.md` (this branch) | Not Android work, but its verification matrix (widths 320–1133, mid-session resize) is the right one for Android tablets and foldables too. ON HOLD — do not start it. |

---

## 1. The constraint that shapes the project — same as iOS, with one Android twist

**A cloud session cannot build, sign, or upload an Android app either.** Checked 2026-09-09 from
this container: Gradle 8.14 and a JDK are installed and `maven.google.com` is reachable, but
**`dl.google.com` is blocked by the agent proxy** (returns nothing), and that is where the Android
SDK platforms and build-tools come from. No SDK, no `assembleRelease`, no AAB. Do not spend a
session trying to route around it.

So the split is exactly the iOS one:

**What a session CAN do — most of the engineering:**
- Generalise the payload chain from "iOS" to "native" and add the Android-specific patchers
  (§4.2), verified headless. **Chromium headless is a far better proxy for Android than it ever was
  for iOS**: Android WebView *is* Chromium. The one thing it cannot represent is the WebView version
  on a given phone.
- The `capacitor.config.json` additions, the `AndroidManifest.xml` intent filters as source, the
  `assetlinks.json` file for the web root, the Play Asset Delivery module layout as source.
- Every listing asset except device captures: feature graphic, screenshot panels at Play's ratio,
  listing text within Play's limits, the Data safety and Health declaration answers as a filled-in
  worksheet.
- The privacy-policy wording change that says "apps" instead of "iOS app" (§4.4).

**What only Dr. Kreithen can do, on the Mac:**
- Install Android Studio, `npx cap add android`, `cap sync`, build the signed bundle, upload.
- Create the Play Console account (and decide personal vs organisation — §4.1, the first thing).
- Run on an emulator or a physical Android device; read Play's pre-launch report.
- Play Console: listing, Data safety, Health declaration, content rating, testing tracks, release.

Write the session's output so the Mac steps are a short, ordered, copy-pasteable list, one command
per line (the runbook records why: `cap init`'s interactive prompt swallowed a pasted block).

---

## 1b. What happened on 2026-09-14 and 2026-09-17 — read this before §2, which is older

| | |
|---|---|
| Play account | **Created.** Organization, `Rounds Codex`, ID `4703111188826193257`, owner `admin@roundscodex.com`, contact + public email `teacher@roundscodex.com` (both verified). §6b. |
| D-U-N-S | **`148718973`**, via Apple's lookup — D&B's own is Europe-only. §1c. |
| Legal entity | **ROUNDS CODEX, LLC**, Florida `L26000432836`. **Not "Inc."**, which every document said for three weeks. §1b-3. |
| Verification | **ALL THREE ✅ as of 2026-09-17** — website, identity, and both phone numbers. The *"Finish setting up your developer account"* banner is gone, replaced by *"All of your apps have been successfully registered to meet Android developer verification requirements."* **`Create app` is unlocked.** §6b. |
| Draft app | **Exists.** `Rounds Codex: Clinical Atlas`, package **`com.roundscodex.app`** — the same name `native/android/intent-filters.xml` and `make_assetlinks.js` already assume. Status Draft, 0 installed audience. **Check it is set to Free**: free→paid is irreversible once published, and under option D the subscription is an in-app product, not a paid app. |
| Grandfathering | **DECIDED — option D, both platforms.** `native/GRANDFATHERING-android.md`. Nothing needed in v1; off the critical path. |
| Live app | **v134 shipped** (`e278e9d`) — the in-app footer now names the LLC. |
| New guards | `verify_routes.js` (five-places route rule), `make_assetlinks.js`, `native/android/intent-filters.xml`, label-pairing in `verify_listing_counts.js`. |
| New docs 2026-09-17 | **`native/PLAY-CONSOLE-ANSWER-PACK.md`** — every Console form answered in Console order, covering the eight `PLAY-LISTING-DRAFT.md` does not mention (App access, Ads, Target audience, News, COVID, Government, Financial, and the release-side forms). **`native/MAC-PUSH-NATIVE-REPO.md`** — §4.0 as a copy-pasteable command list. |
| ~~Still blocking me~~ | **§4.0 IS DONE, 2026-09-18.** `kreithen/rounds-codex-native` exists, private, and the Android platform is generated, patched and pushed. Nothing blocks a session any more; what is left needs the Android SDK. **Read `native/MAC-BUILD-ANDROID.md`** — it is the ordered command list. |
| Still yours | the duplicate SPF record at GoDaddy (§6c), and how the landing site deploys — it is in no repo this session can see. |

⚠ **§4.1 (the Play account) is DONE end to end — created, verified, and with a Draft app registered.**
§4.0 is the whole critical path now. Also worth a glance, neither blocking: the Console's **unread
notifications**, and the Draft's price tier.

## 2. State, verified 2026-09-09

- **iOS: Rounds Codex: Clinical Atlas 1.0 (build 4) is live on the App Store** (id 6802452599),
  free, no IAP, universal iPhone + iPad. Bundle id `com.roundscodex.app`, team `744JSM2Z3H`.
- **The Capacitor project exists only on the physician's Mac** (`~/rounds-codex-ios`, Capacitor 7.4,
  Swift Package Manager). It is in **neither repo**. A session cannot see `package.json`,
  `capacitor.config.json` as actually shipped, `ios/App/App/Info.plist`, or how Universal Links are
  routed into the app (`appUrlOpen` handling, if any). **§4.0 fixes this before anything else.**
- **Web app: v132** (`rounds-codex-app`, private, Netlify). No `android/`, no `assetlinks.json`.
  `/.well-known/apple-app-site-association` is live with six path prefixes: `/c/ /s/ /g/ /r/ /u/ /x/`.
  `_headers` gives it `Content-Type: application/json` explicitly; `assetlinks.json` will want the
  same line.
- **Payload: ~826 MB bundled** (`build_ios_payload.js` default), ~84 MB with `--asset-packs`, the
  difference being 11 category packs in `native/manifests/` totalling 742 MB. Those manifests were
  written for Apple Background Assets and never shipped; the *file lists* are what Android needs.
- **Capacitor 8.5.1 is current** (checked on npm 2026-09-09). Its Android template defaults to
  `compileSdk 36`, `targetSdk 36`, `minSdk 24`. The Mac project is on Capacitor 7 — see §4.5 for what
  that means for the target-API requirement.
- **Google Play account: unknown.** Nothing in either repo records one. Assume it does not exist.
- **Landing site** (`landing/` on `main`, live at roundscodex.com) links only to the App Store. It
  needs a Google Play badge and a second `downloadUrl` in the JSON-LD when the app is live — not
  before.

---

## 3. Decisions taken — and the one this document takes

| decision | status |
|---|---|
| **Capacitor Android, not a Trusted Web Activity.** | **Taken here, 2026-09-09 — confirm with the physician, do not reopen after.** Reasoning below. |
| No login wall in the app. The wall stays on the web. | Carried over from iOS (2026-08-14). |
| v1 is **free**, no IAP, no Play Billing. | Carried over. |
| "Download free now · Keep it free for life" is the public pitch (landing page, launch email). | Live. **Applies to Android installs too** — see §7 on grandfathering. |
| Ask Rounds Codex removed from the native build; "AI study tutor" phrase rewritten. | Carried over; the variant script does it. |
| Same package/bundle id: **`com.roundscodex.app`**. | Recommended — it is also the iOS id and Universal Links / App Links files will name it. Android package names must be unique per developer account, not per platform, so this is fine. |
| Attribution "designed by a team of clinicians"; "clinically reviewed" allowed, "peer-reviewed" forbidden. | Carried over. |
| Physician is the medical gate; no `verified:false` condition is flipped by a session. | Carried over. |

**Why Capacitor and not the TWA that `store-strategy.md` recommended.** That recommendation was
written before the iOS app existed and assumed the app *was* the live website. It is not, any more:

1. **The live site has a login wall; the app does not.** A TWA wraps the live origin, so it would put
   an invitation-only sign-in in front of every Play user and contradict the "no account, no data
   collected" position the iOS app was approved on. The no-wall build only exists as a payload.
2. **Offline is the product claim.** A TWA has only what the service worker cached; the iOS app has
   1,020 gallery pages and 31 recordings on disk from install. Two platforms with different offline
   stories is two products.
3. **Same shell, same scripts, same verifier.** The payload chain and its 28-check guard already exist.
   Capacitor Android is `npm i @capacitor/android && npx cap add android` on the project that already
   ships iOS, and everything the physician learned on the Mac transfers.
4. **Play's "webview wrapper" concern** (`store-strategy.md` was right that it exists) is answered the
   same way Apple's Guideline 4.2 was: bundled offline content, App Links, a real install footprint.

The cost is the size problem below, which the TWA would have dodged. It is worth paying.

---

## 4. The work, in order

### 4.0 First — put the Capacitor project under version control  *(Mac, 20 minutes; blocks everything)*

> **DONE 2026-09-18.** `kreithen/rounds-codex-native`, private, 26 files, no signing material and
> no `www/`. The session then cloned it and — unexpectedly — was able to run `npx cap add android`
> itself: the npm registry is reachable from a container even though `dl.google.com` is not, and
> `cap add` only lays down a template. So the platform is generated and committed rather than
> waiting on the Mac.
>
> **What the real project settled, replacing §4.3's and §4.6's guesses:** Capacitor **8.5.0**
> (`Package.resolved`), so Node ≥ 22 and **targetSdk 36** — Play's requirement for a new app, free.
> `appId com.roundscodex.app`, matching the Play Console draft. Associated domain
> `applinks:roundscodex.com`, the single host `verify_routes.js` asserts.

A session cannot add a platform to a project it cannot see. **Create a private repo
`kreithen/rounds-codex-native`** and push `~/rounds-codex-ios` to it, with `www/`, `node_modules/`,
`ios/App/App/public/` and any `android/app/src/main/assets/public/` ignored — `www/` is the 826 MB
payload and is rebuilt, never committed. Do **not** put it in `rounds-codex-app`: Netlify publishes
that repo's root, so a `native/` folder there would ship to the website. Do not put it in this public
repo either.

Then a session can `add_repo` it (`access:"push"`, one approval, per `CLAUDE.md`), read the real
`package.json` and `capacitor.config.json`, and commit the Android platform files as source for the
Mac to build. Until this is done, everything Android-side is a guess about a project nobody can read.

### 4.1 Second — the Play Console account  *(physician; the first Play-specific decision)*

- **Personal vs organisation is the decision to get right at signup.** Personal accounts created after
  13 Nov 2023 must run a **closed test with at least 12 testers opted in continuously for 14 days**
  (and Google now checks the testers actually used the app) before they can apply for production
  access. **Organisation accounts are exempt.** An organisation account needs a D-U-N-S number for
  Rounds Codex, LLC and Google's business verification, which takes days to weeks. The Apple account
  is enrolled as Individual (see `app-store-checklist.md` §7 for why that was a mistake); the Play
  decision should be made deliberately, not by default.
- If personal: the 36-person launch list and the social followers are the tester pool. Plan an
  "Android beta" email to the list as the first message of the Android project; the closed test is
  14 days of calendar time that nothing else can shorten.
- $25 one-time fee. Play App Signing (Google holds the app signing key; you keep an upload key) is
  the default for new apps and should be accepted — the SHA-256 fingerprint App Links needs (§4.4)
  comes from it.

### 4.2 Third — generalise the payload chain  *(session · ~1 day · can start before 4.0)*

> **DONE 2026-09-09, on `claude/native-android-app`.** Built and verified headless against
> `rounds-codex-app` a792eb4 / v132. What shipped, against the six items below:
>
> | item | outcome |
> |---|---|
> | 1 naming | `build_ios_payload.js` → **`build_native_payload.js --platform ios\|android`** (git mv, history kept). The old name survives as an alias that supplies `--platform ios`, because `MAC-RUNBOOK.md` step 2 and `preflight.sh` both name it and a runbook line that has been run four times should not break on a rename. `--platform` is **required, with no default** — the thing it selects is the check that stops an unshippable Android bundle. `build_ios_variant.js` and its `RC_IOS_VARIANT` marker are untouched, as instructed. |
> | 2 `fix_root_authority` | Kept, and **measured rather than assumed**. Running RC_ROOT's own expression over each origin in Chromium: `https://localhost` → href `https://localhost/` → RC_ROOT `https://localhost/` (correct); `capacitor://localhost` → RC_ROOT `capacitor://` (host eaten — the iOS bug). So it is provably inert on Android. Recorded in the script's own header. Scope of the claim: `new URL()` in desktop Chromium, not `location.href` in a real Android WebView. |
> | 3 `fix_usmle_link` | Kept for both. Unchanged. |
> | 4 service worker | **New `scripts/strip_service_worker.js`**: brace-walks the registration statement out of `index.html` (string-aware, asserting it neither under- nor over-runs into the click delegate that follows it) and deletes `sw.js`. `measure_bundle.js` resolves `sw.js` as reachable, so the payload's own sweep would have kept it — it has to go by name. Verifier checks added; see below. |
> | 5 safe areas | No payload change was needed or made: `env(safe-area-inset-*)` is the same mechanism in Android WebView, and the CSS block is already platform-neutral. `add_safe_area.js` now takes `--platform` **for its closing NOTE only** — it was printing iOS's `contentInset` instruction after an Android build, which is how someone sets a key that does not exist on their platform. The Android note carries the two-line `chrome://inspect` diagnostic and says plainly that the activity-side setting is **not verified from a container**. That remains the expected first real-device bug. |
> | 6 verifier | Three checks added to `verify_ios_variant.js`. **The count, not the controller, is the load-bearing one** — see the note beside them; I predicted the controller check would be decoration and measurement said otherwise, for a reason (`skipWaiting`/`clients.claim`) that a future edit to `sw.js` could remove. |
>
> **Both payloads are byte-identical** (`diff -rq` over the full trees), which is the claim §3 point 3
> rests on, now measured instead of asserted. Both pass **all 31 checks**. Against the unmodified web
> build the verifier fails **17 of 31**, all three service-worker checks among them — so the new
> guard is a guard and not decoration. (The header had claimed "11 of 19" for a long time and nobody
> had re-measured; corrected.)
>
> **A regression this exposed, fixed in the same commit.** Stripping `sw.js` broke two guards that
> assumed it exists: `preflight.sh` ran `verify_sw.js` against the payload, and `audit_app_e2e.js`
> hard-failed with *"sw.js could not be fetched"*. Both reported a **correct build as broken**, which
> is the failure mode that teaches people to ignore a suite. `verify_sw.js` now runs against the web
> tree it belongs to; `audit_app_e2e.js` reads the `RC_NO_SERVICE_WORKER` marker and asserts the
> opposite invariant on a native payload (detected on the marker, not on the absence of the file —
> absence is also what a truncated copy or a wrong `webDir` looks like, and it has to tell those
> apart). `preflight.sh` gained an **`android` mode**; `sh scripts/preflight.sh android <web-clone>`
> is 8 checks, all green.
>
> **The Play size rule is now enforced at build time.** `--platform android` without `--asset-packs`
> is a hard error naming the 200 MB base-module cap, refused in a second rather than after a Gradle
> build and an upload. With packs the payload is **84.2 MB, 115.8 MB of headroom**, and the stripped
> 741.9 MB is what §4.3 has to place. `--allow-oversize` exists for deliberate measurement and says so.
>
> **Not done here, and still open:** everything in §4.3 (the pack-vs-stream decision needs Android
> Studio), §4.4 and §4.6. `native/ANDROID-RUNBOOK.md` (§4.5) is not written yet.


`build_ios_payload.js` already produces the tree Android should ship. What changes:

1. **Naming.** Either add `--platform ios|android` or rename to `build_native_payload.js` with
   the iOS name kept as an alias. Do not fork the script. The variant (`build_ios_variant.js`) is
   platform-agnostic already except for one string — see §4.4 — and its marker `RC_IOS_VARIANT`;
   leave the marker name, it is an implementation detail that 28 checks depend on.
2. **`fix_root_authority.js` stays in the chain and is inert on Android.** Capacitor Android serves
   from `https://localhost` (`androidScheme` default `https`, hostname `localhost`, read from the
   8.5.1 source), and Chromium normalises an authority-only URL to `https://localhost/` with the
   slash, so the `RC_ROOT` strip is safe there. Keep the guard anyway; it costs nothing and the
   verifier expects it.
3. **`fix_usmle_link.js` is still needed.** Capacitor's Android `WebViewLocalServer` routes any path
   without an extension back to the **root** `index.html` (read from the source), the same fallback
   as the iOS scheme handler — so `usmle/` would open the main app, not the USMLE page.
4. **Service worker: strip the registration in the native payload.** On iOS the custom scheme never
   ran it, so it was inert. **On Android it will run**: `Bridge.java` installs a
   `ServiceWorkerClient` and routes SW fetches through the local server
   (`resolveServiceWorkerRequests`, default on). Everything is already local, so the SW buys nothing
   and adds a second copy of the shell in Cache Storage that can outlive an app update — the classic
   "updated the app, still see old content" bug. Remove the `serviceWorker.register('sw.js')` call
   and `sw.js` itself from the payload, with a check in the verifier that
   `navigator.serviceWorker.controller` is null after load. Doing it for both platforms is correct
   and harmless.
5. **Safe areas / edge-to-edge is the Android analogue of the bug that shipped twice on iOS.**
   Targeting API 35+ makes edge-to-edge mandatory: the WebView extends under the status and
   navigation bars. `add_safe_area.js` relies on `env(safe-area-inset-*)`, which Android WebView
   populates **only** when the activity opts into display-cutout layout and `viewport-fit=cover` is
   set (the app sets it). Capacitor 7.x/8.x has an `android.adjustMarginsForEdgeToEdge` config
   option **[verify the exact name and version on the Mac's `npm ls`]**; if it is present, `"auto"`
   is the setting to try first. Expect this to be the first real-device bug, and give the physician
   the same two-line diagnostic the runbook has for iOS (is `#rc-safe-area` present; what does
   `getComputedStyle(.app).paddingTop` read).
6. **Verifier.** `verify_ios_variant.js` runs unchanged against the Android payload — same bytes,
   same origin model. Add the SW check from item 4. Keep the "does not seed a session" and
   "hit-tests the viewport centre" properties; they are why it is a guard and not decoration.

### 4.3 Fourth — size: Play forces the asset-pack decision iOS was allowed to skip  *(session designs, Mac builds)*

> # ✅ SETTLED 2026-09-21 — OPTION A WORKS.
> **Capacitor's `WebViewLocalServer` reads a file out of a Play install-time asset pack with no
> code change, no plugin and no Java.** Built and run by the physician on a Pixel 8 emulator,
> Android 16 (API 36, arm64, Google Play image), deployed *from the app bundle* so the eleven packs
> installed as split APKs — the build log shows `:app:extractApksFromBundleForDebug`. Galleries
> open, full-size pages render, and they render in Airplane Mode.
>
> That was a reading of the source for twelve days and is now a result. **The design holds: 84.3 MB
> base module against Play's 200 MB cap, 741.9 MB in eleven install-time packs.** Option B
> (`RC_MEDIA_ROOT` streaming) is not needed and `add_media_root.js` stays unused.
>
> **Consequence for the listing, which was conditional on exactly this:** `PLAY-LISTING-DRAFT.md`
> §7.4 is resolved in the app's favour. *"It works entirely offline — every page, image and question
> is on your device"* and *"a downloadable PDF for each gallery"* are both TRUE as written. Nothing
> to rewrite.
>
> **One bug found on the way, and nothing upstream could have caught it.** The packs were named
> `rc-cardiac`, `rc-endocrine` and so on. A pack name becomes the bundle's **split name**, which
> must be a valid identifier, so the build died at `:app:linkDebugManifestForAssetPacks` with
> *"attribute 'split' in `<manifest>` tag is not a valid split name"* on all eleven —
> while `verify_asset_packs.js` passed 48/48, `./gradlew projects` listed every module and the IDE
> resolved them. AAPT enforces that rule at link time and nowhere else. Renamed to underscores
> (free: nothing had shipped, and after a release a renamed pack is a NEW pack every device
> re-downloads), with guards in `plan_asset_packs.js` and `wire_asset_packs.js` that fail on the
> pre-fix input.

> **WIRED INTO THE REAL PROJECT 2026-09-18** by `scripts/wire_asset_packs.js`: eleven
> `settings.gradle` includes, eleven module `build.gradle` files and one `assetPacks` line, all
> committed; the 742 MB of assets stays generated and gitignored, proven by copying all of it in
> and reading `git status --untracked-files=all` (11 files, all build.gradle, zero media).
> **The open question is unchanged and is now the only one**: whether `WebViewLocalServer` can
> read out of a pack. `native/MAC-BUILD-ANDROID.md` §6 is the experiment, and it carries the trap
> this file did not: `installDebug` installs the base module ONLY, so a base-only install would
> 404 and read exactly like option A failing.

> **MODULES BUILT 2026-09-09 — `scripts/build_asset_packs.js` + `scripts/verify_asset_packs.js`.**
> Option A is now generated code rather than a plan: one command emits all 11 install-time pack
> modules with their `build.gradle`, the assets laid out at
> `src/main/assets/public/<app-relative path>`, and a `WIRING.txt` carrying the exact
> `settings.gradle` includes and the `assetPacks = [...]` line. Run against the live clone: **11
> packs, 1,153 files, 741.9 MB, all 48 checks pass.**
>
> **The verifier's real job is the invariant no build tool checks:** base + packs == everything the
> app can request (1,308 + 1,153 = 2,461, resolved with the same `measure_bundle.js` the payload
> builder uses, so the two cannot disagree). Wrong one way, 742 MB ships twice; wrong the other, a
> gallery is silently missing on a device, offline, with no error. It also hashes every copy against
> its source, refuses a file that appears in two packs, and refuses a packed file the app cannot
> reach. Proved to fail: deleting one page and truncating another each trip it.
>
> **Two things corrected by measuring:** Play allows **1.5 GB per asset pack**, so this section's
> "≤ ~100 MB each" was describing the manifests, not a limit — rc-cardiac at 148 MB needs no
> repacking. And hashing all 742 MB takes **2.3 seconds**, so it is the verifier's default rather
> than an expensive opt-in, which is how I first wrote it.
>
> **Still the open question, and it is the same one:** whether Capacitor's `WebViewLocalServer` can
> read a file out of an install-time pack. The layout is chosen so that it should need no code
> change; nobody has run it and a container cannot. `native/ANDROID-RUNBOOK.md` step 6 is now the
> commands plus the three-step emulator test, with the RC_MEDIA_ROOT fallback beside it.


Apple's ceiling is 4 GB, so iOS v1 bundled everything. **Play caps the base module at 200 MB
compressed download size** — a hard limit on the upload, and separately any app whose total
install exceeds 200 MB shows users a size warning on mobile data. 826 MB in `assets/public/` does
not ship. The options:

| option | download | offline claim | work |
|---|---|---|---|
| **A. Play Asset Delivery, install-time packs** | one install, ~830 MB | **full, from install — same as iOS** | Gradle asset-pack modules; **the open question is whether Capacitor's local server can serve files from them** |
| B. Base app + `RC_MEDIA_ROOT` = public origin (stream) | ~85 MB | text yes, artwork/audio only online | one config string; `add_media_root.js` already does it |
| C. On-demand / fast-follow packs | ~85 MB then background | full after packs land | needs the Play Core API from JS — a native plugin, not v1 |

**Recommendation: A, with B as the verified fallback.** The 11 category manifests in
`native/manifests/` (≤ ~100 MB each, 742 MB total) map directly onto install-time packs — the
combined install-time limit is **1 GB** (Play documents 1 GB for install-time packs, 2 GB for all
packs, 100 packs max), so 742 MB fits today with ~250 MB of headroom. Content grows; note the margin
in the listing checklist.

**The experiment that decides it:** install-time packs are delivered as split APKs and their files
are visible through Android's `AssetManager` alongside the base app's assets. Capacitor's
`WebViewLocalServer` serves `www/` from `assets/public/` through that same `AssetManager`. **If a
pack's files are laid out as `assets/public/assets/<gallery-id>/…` inside the pack module, the
server should find them with no code change** — but nobody has tried it, and Android Studio is the
only place it can be tried. Write the pack modules as source (a session can), then the Mac test is:
build, install on an emulator, open a gallery in Airplane Mode. If it fails, ship B for v1 and
record why.

Under A the payload chain runs with `--asset-packs` (already implemented: it strips the pack files and
warns if the plan is stale) and a new step writes the pack modules from the manifests.

### 4.4 Fifth — App Links, privacy wording, listing surfaces  *(session; small)*

> **PRIVACY WORDING DONE AND DEPLOYED 2026-09-09 — live as v133.** `scripts/add_android_to_legal.js`
> (the upgrader to `add_platform_privacy.js`'s installer) makes four anchored edits to `RC_LEGAL`:
> the short version and the platform section now say **"the iOS and Android apps"**, the heading
> became the platform-neutral **"The website and the apps"**, "runs in two places" became "runs as a
> website and as apps", and the privacy document's own version moved to 2026-09-09.
> `build_legal_pages.js` regenerated the public `/privacy/`. `build_ios_variant.js`'s surgery-5
> needle and its two platform-section assertions, and `verify_ios_variant.js`'s regex, moved in the
> same commit — they anchor on the shipped sentences and the updated variant exits 1 against the old
> wording, which is why the two sides could not land separately.
> **`RC_TERMS_VERSION` was deliberately not bumped**, so none of the 12 users is asked to re-accept:
> the first-run gate reads that global, not the per-document field.
> Deploy verified by `commit_ref` 77c5041 + `state: ready` through the Netlify connector, published
> 15:37:51Z in 59s. **The live host was NOT reachable by curl this session** (agent proxy 403 on
> CONNECT) even though CLAUDE.md recorded it as reachable on 2026-08-17 — the block moves in both
> directions; CLAUDE.md is corrected.
>
> **Still open in 4.4:** `assetlinks.json` and the six intent filters. Both are blocked until a
> bundle has been uploaded, because the SHA-256 comes from Play App Signing. The intent-filter XML
> is written out in `native/ANDROID-RUNBOOK.md` step 7, ready to paste.


- **`/.well-known/assetlinks.json`** on **`rounds-codex.netlify.app`** — **DECIDED 2026-09-16 by the
  physician.** The file was previously written here as roundscodex.com, which predates the domains
  decision. It goes on the host `RC_SHARE_ORIGIN` pins, because that is the host every link the app
  generates actually names, and an App Links file on a domain no link points at verifies nothing.
  **iOS already has exactly that bug** — the `applinks:` entitlement claims roundscodex.com, which
  does not serve the AASA, so `/c/<id>` opens in Safari instead of the app; it is filed as the 1.0.1
  Universal Links item in `app-store-checklist.md`. Android does not repeat it.
  Serve it from the **app repo** (`rounds-codex-app`), next to the AASA, listing
  `com.roundscodex.app` with the SHA-256 of the **Play App Signing** key — read from Play Console →
  App integrity, which only exists after the first upload. So the order is: upload once, read the
  fingerprint, deploy the file, then verify. Add the `Content-Type: application/json` line to
  `_headers` the way the AASA has one. Deploying to the app repo **requires asking**
  (`CLAUDE.md`); take the version number from `git show origin/main:version.txt`.
- **Intent filters** for the six prefixes, `android:autoVerify="true"`, on ~~`roundscodex.com`~~
  **`rounds-codex.netlify.app`** only. *(Corrected 2026-12-01. This line predates the domains
  decision and was never updated when §4.4's `assetlinks.json` moved to the netlify.app host, so
  Android 1.0 shipped with the claim on one site and the proof on another. And the question in the
  next sentence was finally answered by reading the project: **nothing** hands `/c/<id>` to the
  router on either platform. 1.1 adds Capacitor's App plugin and `scripts/add_native_links.js`.)*
  Whatever the iOS project does with `appUrlOpen` to hand `/c/<id>` to the router — find out in
  §4.0 — the same listener fires on Android.
- **Privacy policy wording.** The iOS variant writes the sentence *"the iOS app has no account at all
  and we hold nothing"* into the in-app privacy page (`build_ios_variant.js` around line 228) and the
  verifier regex matches *"the website and the iOS app"* (line ~159, and the assertions near 397).
  The public `/privacy/` page, generated from `RC_LEGAL` by `build_legal_pages.js`, says the same.
  Change all of them to **"the iOS and Android apps"** in one commit, web and variant together — the
  variant *anchors* on the shipped wording and aborts if it drifts, which is the right behaviour and
  the reason to do both sides at once. Never hand-edit `privacy/index.html`; the generator refuses
  `onclick`/`href="#"`, and that guard is working if it throws.
- **`manifest.webmanifest`** still says "AI study tutor" on the web (correct there); the variant
  rewrites it in the payload. Nothing to do.

### 4.5 Sixth — the Mac runbook for Android  *(session writes it; physician runs it)*

> **DONE 2026-09-09 — `native/ANDROID-RUNBOOK.md`, 423 lines.** Written against the *published
> Capacitor packages*, read in the container, not from memory: `@capacitor/android` 7.6.9 and 8.5.1
> and both CLI project templates were downloaded and their Java and Gradle read directly. That
> turned five of this section's ⚠ items into measured facts and **overturned two of them.**
>
> **Correction 1 — the skeleton below said Capacitor 7's template "may set 35" and that raising it
> is a one-line edit.** It does set 35 (`minSdk 23 / compileSdk 35 / targetSdk 35`), Capacitor 8's
> sets 36, and Play requires 36 for a new app — re-verified against Google's documentation this
> session, including the 31 Aug 2026 deadline and that the extension route to 1 Nov 2026 covers
> *updates*, not new apps. But it is **not one line**: Capacitor 7 pins AGP 8.7.2 and Gradle 8.11.1,
> which predate API 36, so the edit drags the toolchain with it.
>
> **Correction 2 — §4.2 item 5's guess that `android.adjustMarginsForEdgeToEdge: "auto"` is "the
> setting to try first" is WRONG for this app, and the option does not exist in Capacitor 8 at
> all.** In Capacitor 7 it defaults to `"disable"`, and `"auto"`/`"force"` set *margins* on the
> WebView and consume the insets — so they do not complete `add_safe_area.js`, they replace it:
> `env()` goes to 0 and the app is letterboxed instead of drawing under the bars. Capacitor 8
> deleted the option and added a `SystemBars` plugin (auto-registered) whose `insetsHandling`
> defaults to `"css"`; it passes insets through **only when the WebView major version is ≥ 140 and
> the page declares `viewport-fit=cover`**, and otherwise pads the WebView's parent so the layout
> is still right. That 140 is a real Chromium bug in Android WebView's `env(safe-area-inset-*)`,
> cited in Capacitor's own source as `issues.chromium.org/issues/40699457` (with a second
> keyboard-related fix at 144). **This is the actual mechanism behind the "expected first
> real-device bug", found before the device rather than after it.**
>
> **Consequence, and the runbook's one real recommendation: build Android from Capacitor 8.** It is
> the only route that gets targetSdk 36 without hand-editing the toolchain *and* degrades correctly
> on an old WebView. The cost is honest and stated there: majors must match, so it upgrades the
> whole project including the live iOS app — iOS deployment target 14.0 → 15.0, Node ≥ 22, and the
> next iOS build must be re-verified before submission. The Capacitor 7 fallback is written out too.
>
> **Also confirmed by reading the source rather than trusting the plan:** `server.androidScheme`
> defaults to `https` and `hostname` to `localhost` in both 7 and 8 (so §4.2 item 2 holds);
> `resolveServiceWorkerRequests` defaults to `true` in both (so item 4 was necessary, not
> precautionary); and `WebViewLocalServer` really does route any path whose last segment contains no
> `.` back to the root `index.html` (so item 3's `fix_usmle_link` is required on Android).
>
> **Still ⚠ and named as such in the runbook:** whether Capacitor's local server can read from a
> Play Asset Delivery pack (§4.3 — the runbook makes it step 6, a ten-minute emulator test with the
> streaming fallback written beside it), the exact install-time pack ceiling
> (`support.google.com` is egress-blocked here; the 200 MB base-module cap and the 100-pack maximum
> *are* confirmed), whether AGP 8.7.2 warns or fails on compileSdk 36, and everything that needs a
> real device.


Write `native/ANDROID-RUNBOOK.md` in the shape of `MAC-RUNBOOK.md`. The skeleton, marked ⚠ where a
container could not verify:

1. Android Studio (current), with its bundled JDK and SDK; accept the SDK licences.
2. In the Capacitor project: `npm i @capacitor/android@<same major as @capacitor/core>` — one line,
   then `npx cap add android`, then `npx cap sync android`, then `npx cap open android`. One
   command per line, Return after each (the `cap init` lesson).
3. **Target API.** Since 31 Aug 2026 new apps must target **Android 16 / API 36**. Capacitor 8's
   template does; **Capacitor 7's template may set 35** ⚠ — open `android/variables.gradle` and make
   sure `targetSdkVersion` and `compileSdkVersion` read `36`. This is a one-line edit, and Play will
   reject the upload rather than warn if it is wrong. (Upgrading the whole project to Capacitor 8
   also touches the shipped iOS project — a bigger change than this needs.)
4. `applicationId com.roundscodex.app`, `versionCode 1`, `versionName 1.0.0`. `versionCode` must
   increase on every upload, forever; record it in `version.txt`'s label the way the iOS build number
   is.
5. Asset-pack modules per §4.3 (or the `RC_MEDIA_ROOT` fallback).
6. `capacitor.config.json`: keep `"server": {"iosScheme": "capacitor"}`; add nothing for Android
   unless the edge-to-edge option (§4.2 item 5) is needed. `cap sync android` after any change.
7. Build → Generate Signed Bundle → **AAB**. Create the upload keystore once, **back it up outside
   the Mac**, never commit it. Enrol in Play App Signing on first upload.
8. Emulator (a Pixel with Play Services) and, if available, a real device: cold start, Airplane
   Mode, open a gallery, take a quiz, tap a `roundscodex.com/c/dvt` link from another app.
9. Upload to **internal testing** first; read the **pre-launch report** — Play runs the app on real
   devices and reports crashes, accessibility and rendering issues for free. Then closed testing
   (if the account requires it), then production.

### 4.6 Seventh — the listing  *(session drafts; physician enters)*

> **DRAFTED 2026-09-09 — `native/PLAY-LISTING-DRAFT.md`.** Title, short description and full
> description at Play's limits (28/30, 77/80, 2,823/4,000), plus the Data safety, Health apps and
> content-rating answers as a filled worksheet, the graphics specs and the eight shots.
>
> **It is not the App Store text with the word Android swapped in — four claims did not survive the
> port, and three are accuracy problems:**
> **(1)** Play *requires* a non-medical-device health app to state in its description that it "is
> not a medical device and does not diagnose, treat, cure, or prevent any medical condition" plus a
> reminder to consult a professional; **the App Store text does not contain that wording**, and
> "Inaccurate Health Apps Declaration" is a common rejection. The description now carries it.
> **(2)** "including CarPlay support" is removed and deliberately *not* replaced with Android Auto —
> the MediaSession metadata might drive it, but nothing has been run on an Android device and Android
> Auto media apps need a manifest declaration and Google's review besides.
> **(3)** "Share any condition, section or **gallery** as a link" describes a control that has had no
> call site since v74. **This is wrong in the live App Store listing too.**
> **(4)** "197 of them illustrated" understated the app: 231 USMLE items carry an illustration.
> **Also wrong in the live App Store listing**, in two places.
>
> **Play has no keywords field**, so Apple's 100 characters of keywords have nowhere to go and must
> be earned inside the short description and the body instead — that is why the short description
> spends its 77 characters on *nursing*, *med student*, *NCLEX* and *USMLE*.
>
> **New guard: `scripts/verify_listing_counts.js`** reads the documents rather than the content and
> fails on any quoted count the shipped content does not support. It found both (4) occurrences, the
> second after the first was fixed. Both of its own false positives were found by running it and are
> fixed at the point they occur — see its header; it is deliberately a fixed claim table, not general
> number extraction, for the reason CLAUDE.md's C1 note gives.
>
> **SCREENSHOTS DONE 2026-09-09 — `native/play-screenshots/`, eight panels at exactly 1080×1920.**
> `scripts/shoot_play_screenshots.js` drives the real app headless and captures them.
> **This works on Android and could not have worked for iOS: Android WebView is Chromium**, so the
> renderer here is the renderer on the phone. Rendered at 360×640 CSS with deviceScaleFactor 3 — a
> 1080×1920 *CSS* viewport would have laid the app out as a narrow column in an empty field.
> Four of the eight took more than one attempt, and each failure is recorded at the point it
> occurred: the USMLE shot landed on the exam picker rather than an illustrated item; the calculator
> and the quiz both cut their payoff below the fold; and a text heuristic meant to fix the calculator
> overshot to the citations, which was worse. The quiz one is the instructive one — `qPick()` only
> *selects* a choice, there is a separate `#qsub` Submit button, so two attempts captured an
> unanswered question under a caption promising "every condition, explained".
>
> **FEATURE GRAPHIC DONE 2026-09-09 — `native/play-graphics/`.** Built from the brand system in
> `landing/social-*.html` but not a resize of it: that template's "Download for FREE", App Store
> badge, phone mockups and near-black base are each forbidden or ill-advised in a Play feature
> graphic, verified against Google's guidance. `scripts/make_feature_graphic.js` renders and checks
> it (1024×500, no alpha, no promotional wording, background not near-black) and fails if the
> forbidden wording is put back.
>
> **Every listing asset now exists.** Nothing in §4.6 is blocked on a session any more.


- **Title** ≤ 30 chars: "Rounds Codex: Clinical Atlas" (28). **Short description** ≤ 80. **Full
  description** ≤ 4,000 — port the App Store text; Play allows a little more formatting.
- **Counts, as of 2026-09-09:** 183 conditions · 25 specialties · 102 galleries / 1,020 pages ·
  1,000+ illustrations · 2,900+ questions · 300 drugs · 31 recordings · 10 calculators. Re-read from
  shipped content before submitting; every earlier document's numbers went stale.
- **Screenshots: Play's ratio is different.** Max aspect **2:1**; the App Store finals are 1290×2796
  (2.17:1) and **will be rejected**. Re-render the same 7-panel design at **1080×1920** (9:16) for
  phones; 7" and 10" tablet sets optional. **The screenshot template (`ss/appstore2.html`) lived in a
  session scratch directory and did not survive the container reset** — the design is documented in
  `native/SCREENSHOT-SHOTLIST.md`, the committed social templates in `landing/social-*.html` carry
  the same visual system, and the physician has the seven final PNGs plus the raw captures. Ask for
  the captures and rebuild; do not crop the iOS finals. Frameless or generic-Android-framed captures,
  not iPhone frames.
- **Feature graphic 1024×500** is required (JPEG/PNG, no alpha). Derive from `landing/social-*.html`.
- **App icon 512×512 PNG.** The iOS icon set has it.
- **Category:** Medical or Education — Medical matches the App Store listing (Medical primary,
  Education secondary) but triggers the health review path; either is defensible, pick one and
  keep it. **Content rating:** IARC questionnaire; the iOS answer was 16+ for medical content.
- **Data safety:** "no data collected, no data shared" is true of the payload **only if** §4.2 item 4
  and the Ask removal hold — the variant already cuts the Supabase URL and the Netlify function
  call. Verify against the actual payload with the off-origin request check `verify_ios_variant.js`
  already makes. Privacy policy URL: `https://roundscodex.com/privacy/` after §4.4 — **confirm it
  in a browser before pasting it into Play, which validates the URL and blocks the listing on a
  404.** The published file is `landing/privacy.html` on `main`, and `/privacy/` was measured
  loading on 2026-08-18 (Netlify resolves a trailing slash onto the matching `.html`), so both
  forms should work and `privacy.html` is the one that cannot be wrong. It is not checkable from
  a container: the agent proxy refuses `roundscodex.com`, which is a connection failure and not a
  404, so it tells you nothing about the site. Full reasoning in `native/PLAY-LISTING-DRAFT.md` §5.
- **Health apps declaration** (required for every app since Aug 2025; Jan 2026 added a medical-device
  labelling question): the app is an educational reference, not a medical device, does not use
  Health Connect, does not offer diagnosis or treatment, gates first use with a medical disclaimer.
  The Guideline 1.4.1 reasoning about the dosage calculators in `app-store-submission-draft.md`
  transfers word for word.
- **Contact email** shown publicly on Play: **`teacher@roundscodex.com`** — the address the shipped
  app already uses for "Questions, feedback & bugs". Read out of `index.html`, not out of a doc.
  Never a personal address; Play displays it on the store page.

### 4.7 Last — landing site and launch  *(session; only after the app is live)*

Google Play badge next to the App Store badge on `landing/index.html` (official badge, and it must
not be altered), second `downloadUrl`/`installUrl` in the `SoftwareApplication` JSON-LD,
`operatingSystem` updated, `llms.txt` updated, a Play-specific social set from the existing
templates, and an Android launch email to the list. None of it before the store page resolves.

---

## 5. Traps that carry over — verbatim from iOS, still true

- **`file://` does not work.** The content loader uses `fetch`. Serve over the Capacitor origin.
- **Do not add a second `<base>` tag.** The head script decides it from `RC_ROOT`.
- **Any new one-segment route** goes into the `RC_ROOT` regex, `RC_OPEN_ROUTES`, `_redirects`, the
  AASA **and now `assetlinks.json` + the Android intent filters**. Five places, one omission = a
  dead link on one platform.
- **Never clone a navigation response in `sw.js`** — moot in the native payload once registration is
  stripped, still binding on the web. `node scripts/verify_sw.js` before touching it.
- **A fresh context hits `#rc-gate`** (the medical disclaimer). Tests that tap must dismiss it;
  `scripts/rc_test_auth.js` seeds a session — **except in the variant verifier, which must not**.
- **The live site is unreachable from a container.** Verify deploys with `git show origin/main:…`
  and the physician opening `/version.txt`. Never make a deploy's confirmation depend on a connector.
- **The Mac's clone may be stale.** `add_safe_area.js` was missing from a build because the clone had
  not been pulled and every command still "worked". Two greps (in the runbook) settle it; put the
  Android equivalents in the Android runbook.
- **`cap sync` after every change**, or Android Studio rebuilds and reinstalls yesterday's bytes.
- **Do the patching in one language** (JS). Emoji in `index.html` make Node and Python string offsets
  disagree.

---

## 6. What NOT to do

- **Do not build a TWA.** Decided in §3; the reasons will not change.
- **Do not build Play Billing, a paywall, or a subscription.** v1 is free. The billing integration is
  a separate submission with separate scrutiny, and the grandfathering design (§7) has to exist first.
- **Do not fork the web app for Android.** One source, one payload chain, platform flags.
- **Do not touch the iOS project's structure** beyond what `cap add android` does. iOS 1.0 (4) is
  live; the next iOS build is its own decision.
- **Do not start the iPhone Ultra plan.** ON HOLD by the physician's instruction (2026-09-09).
- **Do not deploy to the app repo or the landing site without asking.** Standing rule.
- **Do not commit the upload keystore, `www/`, or any generated payload** to any repo.
- **Do not flip any `verified:false` condition.** The physician is the medical gate.

---

## 7. Open state to carry over

- **Grandfathering: ✅ DECIDED 2026-09-14 — Option D, grandfather by SCOPE.** Full reasoning in
  `native/GRANDFATHERING-android.md`, which also lists the iOS and marketing consequences that are
  still open. **Nothing is required in the Android v1 build**, so this is off the critical path.
  The decision was **grandfather by SCOPE, not by identity** — v1's content
  stays free forever and the subscription gates only what is added after the paid launch — because
  it is the only option that needs no mechanism in v1, cannot break on reinstall or a new device,
  and closes the separate early-*web*-user gap at the same time. Its cost is commercial, not
  technical: the current library can never be converted to paid.
  **Two corrections to what this section previously said.** The local install stamp was called
  "weak — does not survive reinstall"; that is wrong on current Android, because Auto Backup is
  on by default and restores app data on reinstall before first launch, so the stamp does survive.
  And the "free one-time founder product" was listed as though it were known to work — Play
  one-time products have a per-market price range and $0 could not be confirmed as permitted, so
  that option needs a Console check before anyone builds on it.
  **The timing point that matters:** every option except the recommended one must ship in **v1**,
  since they work by recording something at first launch and nothing reconstructs an install date
  retroactively.
- **Apple's Guideline 2.1 information request** (`app-store-checklist.md`) asked for a screen
  recording and a long written answer about the app's account model and content. Keep the recording;
  Play may ask for the same thing under its "login credentials for review" and health-app checks.
- **Launch email: SENT, not draft — this entry was stale.** Campaign
  `92cb3898-4ac8-47fd-8962-362655ed203d` went out **2026-08-30 18:34 UTC to 25 recipients**
  (`status: sent`). Read from Supabase 2026-09-14. The Android announcement is a second campaign.
  **Two factual errors went out in it — see `marketing-brief.md` for the corrected wording, and do
  not reuse the sent copy as a template.** The free-for-life promise in it is *safe*: under the
  option D decision everyone keeps today's library free forever, so those 25 get exactly what they
  were promised and the urgency framing, accurate under the plan in force when it was sent, has
  simply become unnecessary.
- **Play account type** is undecided and is the schedule's critical path (§4.1).
- **Capacitor project version control** (§4.0) is the technical critical path.
- Counts and the seven screenshot captures: ask the physician; rebuild rather than crop.
