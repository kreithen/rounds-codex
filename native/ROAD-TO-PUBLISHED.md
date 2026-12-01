# Rounds Codex on Google Play — everything between here and published

**Written 2026-09-17**, after Play account verification cleared. This is the ordered list, who does
each step, and what each one waits on. It supersedes nothing; it points at the files that hold the
detail.

**The account is done.** Organization, verified, `Create app` unlocked, Draft app
`com.roundscodex.app` created. Nothing on the Play side blocks anything.

**One thing blocks everything else, and it is a 20-minute job on your Mac.**

---

## The critical path

| # | Step | Who | Waits on |
|---|---|---|---|
| ~~1~~ | ~~push the Capacitor project~~ **DONE 2026-09-18** | you | ✅ |
| ~~2~~ | ~~Android platform files~~ **DONE 2026-09-18** | me | ✅ |
| ~~3~~ | ~~build and run the emulator test~~ **DONE 2026-09-21 — it runs** | you | ✅ |
| ~~4~~ | ~~asset packs vs streaming~~ **SETTLED — option A, packs work offline** | both | ✅ |
| ~~5~~ | ~~upload key, signed `.aab`~~ **DONE 2026-09-21 — 808 MB, all eleven packs in it** | you | ✅ |
| ~~6~~ | ~~upload to internal testing~~ **DONE 2026-09-21 — version 1 (1.0), targetSdk 36** | you | ✅ |
| ~~7~~ | ~~`assetlinks.json`~~ **DONE 2026-09-21 — shipped live as v150** | me | ✅ |
| ~~8~~ | ~~Console forms~~ **DONE 2026-09-21, and the three risky answers VERIFIED** | you | ✅ |
| ~~9~~ | ~~the listing~~ **DONE 2026-09-21 — copy, icon, feature graphic, 24 screenshots, AI declaration** | you | ✅ |
| ~~10~~ | ~~send for review~~ **SUBMITTED 2026-09-22 09:38 — submission 1, In review** | you | ✅ |

**The list is done.** Submission 1 carries Production, Store Listing, App Content and Store
settings; Google emails the outcome to `admin@roundscodex.com`, and with Managed publishing OFF an
approved app goes live by itself.

### Step 10 is not one step, and the review button lies about why it is locked

**"Send app for review" was greyed out with "complete the required steps in the app dashboard"
while every setup task was done.** The reason is that the button submits a PRODUCTION release and
there wasn't one — it sits at the END of a chain the Dashboard hides at the bottom of the page,
under **Create and publish a release → View tasks**:

```
○ Select countries and regions
○ Create a new release
🔒 Preview and confirm the release
🔒 Send the release to Google for review
🔒 Publish your app on Google Play
```

Two traps inside that:

- **The Dashboard's setup checklist vanishing means it is COMPLETE, and that is not the same as
  being ready to submit.** Reading the empty space as "everything is done" is what sent us looking
  for a missing form instead of a missing release.
- **Use "Add from library", never "Upload".** The internal-testing bundle is already in the
  library, and it is the one proven to install from Play; re-uploading 808 MB would produce an
  unverified copy of something already tested.

`Save` on the release stages it. Nothing reaches Google until **Submit N changes for review** on
Publishing overview, and Play runs ~13 minutes of automated quick checks before sending.

**Production notes are PUBLIC** (they become "What's new"), unlike the internal ones. The shipped
text and all seven counts in it were checked with `verify_listing_counts.js` against v150.

### The three answers, checked against the live Console 2026-09-21

They had been filled in an earlier session and the worry was that they inherited the WEB app's
answers, where a Supabase account holds an email address. They did not:

| | |
|---|---|
| Target audience | **18 and older** — anything younger triggers Families policy |
| Data safety | **"Does your app collect or share any of the required user data types?" = No** |
| Content rating | questionnaire submitted |

**Free/paid is already locked to Free**, because the app published to the internal track on
2026-09-21. That is the outcome option D wanted, so there is nothing to do — but it does mean the
subscription can only ever arrive as an in-app product.

### The AI asset declaration — answered, and why

Play asks whether any listing asset was generated or edited with AI. **All 24 screenshots are
labelled; the icon and feature graphic are a judgement the physician made on the day.** The
screenshots show generated artwork AND generated module text (`legal/README.md`'s provenance table,
confirmed 2026-08-17), so labelling all of them avoids adjudicating how much generated content a
panel needs before it counts. "Every illustration in it is original" in the full description stays
true and consistent with this: original means not stock, not copied, not licensed.

### What steps 5–7 measured, 2026-09-21

- **808 MB bundle, 847 MB install, 8m 22s download** — Play's own numbers. Under the 200 MB base
  cap and the 1 GB install-time-pack cap, with ~258 MB of pack headroom left for new galleries.
- **Play raised nothing about size, asset packs or large screens.** The two warnings on the release
  were "no testers specified" and "no deobfuscation file" — the second is correct and permanent:
  `minifyEnabled` is false because the Java layer is a shell and all the real code is JavaScript,
  which R8 never touches.
- **App signing key SHA-256:** `82:36:E4:29:51:18:C8:2C:24:7C:E2:98:1E:03:5B:83:96:C2:29:57:7E:D0:D6:F5:E3:EC:DE:3D:70:B7:FA:01`
  (public — it is served at `/.well-known/assetlinks.json`).
- **App Links verify at INSTALL time.** A device that already has the app will not re-verify
  against the newly deployed file until it reinstalls, so test the links on a fresh install.

### PROVED END TO END FROM GOOGLE PLAY, 2026-09-21

Installed on the Pixel 8 emulator (Google Play system image) from the **internal testing track**,
not sideloaded — `adb shell pm list packages -i com.roundscodex.app` returns
`installer=com.android.vending`. **Run that check before believing any of this**: a Studio Run
reinstalls the debug build and the app looks identical.

Three things passed that had never been tested:

1. **Galleries render from Play-delivered asset packs.** Every previous run used a locally
   extracted bundle; this is Play serving eleven split APKs to a device that asked for them.
2. **Offline holds.** Airplane mode, then a gallery never opened before — renders. The packs are
   on disk, which is what `PLAY-LISTING-DRAFT.md` §7.4 promises.
3. **App Links verified against the live site.** `roundscodex.com/c/chf` in the emulator's Chrome
   opens the app, so v150's `assetlinks.json` is correct and reachable — the one thing that would
   otherwise have failed silently.
   *(2026-12-01, on item 3: the conclusion it draws does not follow. `assetlinks.json` is
   served by `rounds-codex.netlify.app`; `roundscodex.com` is the landing site, a different Netlify
   project whose tree has no such file. So whatever opened the app that day was not a verified
   claim on roundscodex.com as the two sites stand now, and I cannot say what it was — the host
   does not resolve from a session. What is certain is the other direction: the 1.0 manifest does
   not name the host shared links use, so a shared link opens the browser. `adb shell pm
   get-app-links com.roundscodex.app` on the Play build would settle this in one line.)*

**Four traps between publishing and installing, in the order they bite:**

- **The opt-in link does not exist until the release is PUBLISHED.** The draft sat on "Preview and
  confirm" and the Testers tab said to publish the app first, which reads like it wants the
  *store* listing. It does not: internal testing is private to the tester list and publishes to
  no store.
- **Uninstall the debug build first.** Same package, Studio's debug key vs Google's app signing
  key — Play refuses the install and the error blames nothing in particular.
- **"Something went wrong on our end" right after publishing is propagation, not your bundle.**
  Play needs time to distribute 847 MB before a device can pull it. Wait and retry.
- **`adb` is not on PATH**; it lives at `~/Library/Android/sdk/platform-tools`.

Cosmetic but alarming: testers see the app as **`com.roundscodex.app (unreviewed)`** until the
store listing is complete and reviewed. That is not a build defect.

---

## Step 1 — the one that blocks everything  *(you, ~20 min)*

`native/MAC-PUSH-NATIVE-REPO.md`, one command per line. A session cannot add a platform to a project
it cannot read; until this lands, everything Android-side is a guess about a project nobody but you
can see.

When it is pushed, send me the output of `git remote -v` and `git log --oneline -1`.

---

## Step 3 and 4 — the one genuinely open engineering question

**Can Capacitor's `WebViewLocalServer` read a file out of a Play install-time asset pack?**

Everything else about the split is settled and verified. Re-run today against v147:

| | |
|---|---|
| Base module | **84.3 MB** — Play caps it at 200 MB compressed. 115.7 MB of headroom. |
| Asset packs | **11 packs, 1,153 files, 741.9 MB.** `verify_asset_packs.js`: all 48 checks pass. |
| The invariant that matters | base (1,308 files) + packs (1,153) == everything the app can request. Wrong one way and 742 MB ships twice; wrong the other and a gallery is silently missing on a device, offline, with no error. |
| Payload variant | `verify_ios_variant.js`: **31/31 pass** on the v147 Android payload. No request leaves the origin. |

**That proves the split is right. It does not prove Android serves it**, and a container cannot
settle that — `dl.google.com` is blocked, so there is no Android SDK here. The test is three steps
on the Mac (`native/ANDROID-RUNBOOK.md` step 6): build, install on an emulator, open a gallery in
Airplane Mode.

- **If it works** → option A. Full offline from install, same as iOS. The listing copy is already
  written for this.
- **If it fails** → option B, `RC_MEDIA_ROOT` streaming. One config string, `add_media_root.js`
  already does it. **Then two sentences in the full description become false** — "works entirely
  offline" and "a downloadable PDF for each gallery" — and `PLAY-LISTING-DRAFT.md` §7.4 is the
  paragraph to rewrite before submitting, not after.

---

## Step 8 — the Console forms  *(you, now)*

`native/PLAY-CONSOLE-ANSWER-PACK.md` walks all eleven in Console order. Three are decisions:

- **Free**, set before the first publish. Irreversible afterwards.
- **Target audience: 18 and over only.** Any band below 18 pulls the app into the Families policy.
- **Countries: all.**

---

## Step 9 — the listing  *(you, now; every asset exists)*

| asset | where | status |
|---|---|---|
| Title / short / full description | `PLAY-LISTING-DRAFT.md` §§1–3 | 28/30, 77/80, 2,823/4,000 |
| App icon 512×512 | `native/play-graphics/play-icon-512.png` | **new today** |
| Feature graphic 1024×500 | `native/play-graphics/feature-graphic.png` | exists |
| Phone screenshots ×8 | `native/play-screenshots/` | **re-shot today at v147** |
| 7" tablet ×8 | `native/play-screenshots/tablet7/` | **new today**, 2048×1200 |
| 10" tablet ×8 | `native/play-screenshots/tablet10/` | **new today**, 2560×1600 |

**The icon comes from `icon-maskable-512.png`, not `icon-512.png`.** The latter carries rounded-corner
transparency — 3.5% of its pixels are not opaque — and Play applies its own rounded mask and shadow,
so a pre-rounded icon gets rounded twice. The maskable variant is already fully opaque (alpha 255
everywhere, measured), so the store icon is that file with the redundant alpha channel dropped
entirely: 512×512, colour type 2, 85 kB against Play's 1,024 kB cap. No repainting, no compositing
onto a guessed background.

**The counts are current.** `verify_listing_counts.js` against v147: all 56 quoted counts match.
Re-run it on the day you paste.

---

## Two findings from doing the tablet pass, neither blocking

### ~~The image viewer does not scale above phone width~~ — FIXED, shipped live as **v149**

`.vslide` was `width:min(94%,440px)` — **no height term at all**, so a 2:3 page rendered at width ×
1.5 whatever the viewport was, and the 440px cap never lifted. v138–v147 built a large-screen layout;
the viewer was not part of it, which left the app's flagship surface the one that did not use the
extra room.

| viewport | before | after |
|---|---|---|
| 360×640 phone | 338×508 | **338×508 — identical to the tenth of a pixel** |
| 1024×600 7" landscape | 440×660, **cropped 30px top and bottom** | 312×468, complete |
| 1280×800 10" landscape | 440×660 | 445×668 |
| 800×1280 10" portrait | 440×660 | **752×1128 — 71% wider** |

The new rule is `min(94%, (100svh − 132px)/1.5, 1024px)`. **The 132px is not arbitrary**: today's
phone render is width-constrained at 338.4 and sits with 66px of clearance above and below, with
`.vbot`'s scrim deliberately over the lower edge of the artwork. Writing that as a height term
reproduces the phone exactly and generalises it. 1024px is the cap because that is the shipped page
width — past it the browser is upscaling a JPEG.

**The 7-inch case getting smaller is the correct answer**, not a regression: a 2:3 page cannot be
shown larger in a 600px-tall window without losing part of it.

**`svh`, and both forms written.** `.viewer` is `position:fixed;inset:0`, so its real height is the
visual viewport; on mobile Safari `100vh` is the *large* viewport and exceeds it while the URL bar
shows, which would compute a width too big and bring the crop straight back. The `vh` form is the
fallback where `svh` does not parse.

### The screenshot tool could produce a broken panel and pass every check

The first tablet run was shot against the `--asset-packs` payload, which strips the full-size artwork
out by design. `03-viewer.png` came back as **2560×1600 of black with a broken-image glyph and its alt
text** — correct dimensions, correct aspect ratio, zero page errors, and it passed every assertion in
the tool. A store panel that is a broken image is worse than a missing one.

`shoot_play_screenshots.js` now checks every image for `naturalWidth === 0` after each capture and
names the file that failed. Run against the stripped payload it fails shot 3 and says why; that is
the test that makes it a guard rather than decoration.

---

## Still open, and not on the critical path

- The duplicate `v=spf1` record at GoDaddy — SPF is failing for all outbound mail (`ANDROID-RUNBOOK.md` §6c).
- How the landing site (`roundscodexwebsite`) deploys. It is in no repo this session can see, and it
  carries the same "25 specialties" error the launch email did.
- The Console's unread notifications.
- The mode toggle at 26px tall — the largest remaining tap-target finding, three controls on every
  view. A design decision, not a padding tweak (`native/PRE-LAUNCH-REPORT.md` §5). The two that
  *were* padding tweaks shipped live as **v148** on 2026-09-17.
- The Apple Individual → Organization conversion (`native/apple-org-switch.md`, D-U-N-S filled in).
