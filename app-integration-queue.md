# Live app (`index.html`) — integration & change queue

> **SHIPPED 2026-09-14 as `v139-DETAIL-RAIL`** (app repo `be1ceae`) — the condition page's side rail
> above 1024px. `scripts/add_detail_rail.js` + `scripts/verify_detail_rail.js` (13 checks; 9 fail on
> v138), wired into `preflight.sh`. Narrative pinned at 520px so the prose stays 488px wide, exactly
> what it is without the rail; the freed width goes to a sticky 360px rail.
>
> **Three things went wrong building it and all three are worth knowing:**
> - A `replace(longAnchor, shortReplacement)` **silently deleted four words from the educational-use
>   disclaimer** on all 183 condition pages. Every anchor assertion passed. Caught by reading a
>   screenshot. `add_detail_rail.js` now asserts its own edit is exactly its five intended edits and
>   nothing else — undo them on the result and the input must come back byte for byte.
> - `rxInjectCond()` does `pad.insertBefore(panel, refs)`, which throws once `.refs` is not `.pad`'s
>   direct child — **into a bare `catch{}`**, so the Rx Guide panel vanished silently. Found by
>   diffing rendered geometry.
> - A **leftover `netlifysim` squatting on the verify script's port** made the guard report 11
>   passed against the wrong tree. Both verify scripts now refuse to run if their port answers.

> **SHIPPED 2026-09-14 as `v138-LARGE-SCREEN`** (app repo `bef41c3`) — large screens, Level 1.
> Applied by `scripts/add_large_screen.js`, guarded by `scripts/verify_large_screen.js` (15/15 on the
> shipped bytes; 11 of the 15 fail on the pre-fix tree). `preflight.sh web` 9/9 and `preflight.sh ios`
> all green on an 826 MB payload.
>
> - Three insertions, 4,113 bytes: the `<style id="rc-large-screen">` block, one line in `paint()`
>   publishing `.app[data-view]`, and `addEventListener('resize',positionThumbs)`. Removing exactly
>   those three restores v137 byte for byte.
> - Above 720px the container goes 468 → 680; above 1024px → 880. Library, gallery, drug and
>   clinical-updates grids reflow. Reading views held at 520px.
> - **Below 720px the rendered geometry of 17 views is identical to v137**, at 320/375/390/430.
> - **Built against v133 and rebased onto v137 before pushing.** Four commits had landed from the
>   Android conversation in the meantime (v134 entity, v135 tap targets, v136 contrast, v137 audio
>   transport) and v134 was already taken. All eleven anchors still matched on v137 with no change —
>   **re-run the patcher against a freshly fetched `main` rather than pushing a tree built on a
>   stale clone.**
> - The `RC_COPYRIGHT` entity mismatch that blocked every native payload build was fixed upstream in
>   v134, not here. `stamp_version.js` passes again.

> **STATUS 2026-07-20:** Items 1–8 below, the **USMLE Mode** + **Resident Mode expansion**
> content integrations, AND the **5 Cardiology galleries + 3 Cardiology quizzes** are all
> BUILT & VERIFIED into `applive/index.html` (local, gitignored).
> - First bundle: `rounds-codex-app-deploy-20260720.zip` (index.html + usmle/, 65 files).
> - Complete superset bundle: `rounds-codex-app-deploy-20260720-cardio.zip` (index.html +
>   usmle/ + assets/{aortic-dissection,cardiac-arrest,dvt,hyperlipidemia,pad}/, 176 files).
>
> **Cardiology galleries (5):** aortic-dissection, cardiac-arrest, dvt, hyperlipidemia, pad —
> each 10 approved pages rendered (180 dpi) + thumbs + compact ~5 MB gallery PDF; GALLERIES
> entries + REALGAL membership added; page titles read visually from each page's IMAGE TITLE
> box (aortic p7 = "Management Overview", read from its header since it has no title box).
> **Cardiology quizzes (3):** aortic-dissection, cardiac-arrest, dvt — 10 Q each wired into
> QUIZZES (q/ch/correct/exp/pearl/img), auto-enabling the "Take the Quiz" button on those
> condition pages. Verified headless: galleries render, viewer opens, quizzes load & score,
> zero JS errors. (PAD + Hyperlipidemia have galleries only — no quizzes were uploaded.)


Everything to apply to the LIVE app (`rounds-codex-app` repo → https://rounds-codex.netlify.app)
in the **desktop + Chrome** session. All edits are built/verified here first, then published in
ONE integrated pass: pull the current live `index.html` once → apply all of the below → verify
headless → upload to `main` via Chrome → Netlify auto-deploys.

> The live `index.html` is NOT in this workspace (private repo, firewalled). Pull the newest copy
> from `github.com/kreithen/rounds-codex-app` (`main`, via Chrome → Raw) before editing so nothing
> already live gets reverted.

## Layout / functionality changes
### 1. Home-page tagline text
- **Change:** `KNOWLEDGE. CLARITY. BETTER OUTCOMES` → `LEARN. UNDERSTAND. SUCCEED`
- **Scope:** text content ONLY — keep the exact same font, size, weight, letter-spacing, and
  color (do not touch any CSS/classes; only replace the words).
- **How:** grep the live `index.html` for the tagline (match the actual on-page form — it may be
  upper/mixed case, split across spans, or use `&middot;`/`.` separators) and replace just the
  three words, preserving whatever markup/separators wrap them. If it's three separate elements,
  replace each word in place (LEARN / UNDERSTAND / SUCCEED).
- **Verify:** tagline reads "LEARN. UNDERSTAND. SUCCEED" with identical styling; nothing else moved.

### 2. Resident Mode — put the section title first, rename the conditions list
- On each specialty page, show that specialty's **section-2 title at the TOP of the page**
  (the `RES_SECTION2_TITLE` value — e.g. "Top 50 Inpatient Diagnoses" / "Top 50 Operations" /
  "Top 50 Topics & Procedures" / "Top 50 ED Diagnoses" / "Top 60 Cardiology Topics", per specialty).
- **Underneath it**, list all the conditions under a heading renamed **"Codex Conditions" →
  "Relevant Conditions"**.
- **Add the Cardiology section** to the specialty list. (Comes in with the Resident Mode data
  expansion — `RES_ACTIVE` in `resident-staging/res-logic-wiring-snippet.js` already includes
  `cards`; confirm `cards` shows in the picker after the expansion.)

### 3. Resident Mode — larger back arrow
- Inside each specialty section, make the **back arrow in the upper-left corner larger**
  (the control that returns to the main specialty list). Style/size only.

### 4. Bottom control bar
- Move **"Ask Rounds Codex" to the far right** of the bar.
- Rename the **"Resident" → "Resident Mode"** label.

### 5. Medical mode → USMLE PREP entry button
- When the user selects **"Medical"** mode on the home page, add a **large button directly under
  the "search 180 conditions" bar** labeled **"USMLE PREP"**.
- Clicking it opens the **USMLE test-prep home page** (the USMLE Mode app we built in `preview/`,
  integrated per the "USMLE Mode" content-integration item below).

### 6. USMLE home page — back arrow to home
- On the USMLE home page, place an **arrow button in the upper-left corner** that returns to the
  **Rounds Codex home page**.

### 7. USMLE mode — hide the bottom control bar
- **Do NOT render the bottom control bar while in USMLE mode** (it should only appear in the
  main app / Resident mode, not inside USMLE Mode).

### 8. BUG — condition swipe adjacency (Hypertension)
- Left-swiping off the **Hypertension** page currently jumps to **COPD** — wrong. It should swipe
  to **Aortic Stenosis (Valvular Disease)**. Find the condition swipe order / neighbor mapping and
  fix Hypertension's left-swipe target to Aortic Stenosis (Valvular Disease). Verify the reverse
  swipe is consistent too.

<!-- More layout/functionality changes get appended here as the user sends them. -->

### 9. USMLE performance report (BUILT & VERIFIED 2026-07-22 — ready to upload)
- Adds a full results report to the USMLE page (`usmle/`): overall score ring, breakdowns by
  **organ system** + **difficulty**, honest strengths/needs-work, study recommendations, and the
  per-question review. Reuses the shared report engine (`nclex-report.js`) via a registered
  `usmle` **profile** — the engine is **not forked**.
- **Honesty constraints honored** (verified in tests + on the real page): practice score, **never
  a predicted USMLE score or pass probability**; <3-item areas shown ("limited sample") but never
  driving recommendations; no fabricated strength when none clears the 80% bar.
- **3 files → `usmle/` folder:** `index.html` (2 tiny edits: 2 script tags + a render hook before
  `show("results")`, try/catch-wrapped), plus NEW `nclex-report.js` and `usmle-report.js`.
- Staged in `applive/usmle/` (gitignored). Drop-in bundle + upload steps: scratchpad
  `usmle-report-deploy/` (`UPLOAD-TOMORROW.md`). Modular source committed to `src/report/`
  (engine + profile + 32-assertion test + 25-assertion agnostic test; both green).
- Independent of the NCLEX ship (that patches the big root `index.html`; this only touches
  `usmle/`).

## Content integrations (built & staged in this repo)
- **USMLE Mode** — wire the finished quiz app (`preview/`) into `index.html` (new section/route,
  TBD with user). 705+ items across Step 1/2 CK/3 Day 1/3 Day 2.
- **Cardiology galleries (5)** — `galleries-staging/*-gallery.pdf` via the `medcodex-gallery`
  builder; titles pre-drafted in `galleries-staging/*-titles.json` (confirm visually).
- **Cardiology quizzes (3)** — pre-parsed to `galleries-staging/*-quiz.json`; wire into the
  Aortic / DVT / Cardiac-Arrest condition pages (confirm the app's quiz format first).
- **Resident Mode expansion** — replace embedded `RES_DATA` with the 1308-entry master +
  wiring from `resident-staging/` (data expansion, NOT a first-time patch — see its DEPLOY-README).

## SHIPPED 2026-07-25 (live on rounds-codex.netlify.app, user-confirmed)
- **NCLEX-RN module** — patched into the live root `index.html` and published. Opens full-screen
  in Nursing mode. 150 items.
- **USMLE performance report** — 3 files into `usmle/`; profile registered on the shared engine.
- **8 Pulmonary galleries** — copd, asthma, cap, pe, ards, pneumothorax, tb, lung-cancer.
  10 images each, thumbs reuse the full image (`thumb == file`), page order + titles read off
  each page's "IMAGE N OF 10" / IMAGE TITLE. Source was mixed: 2 production PDFs (copd, asthma)
  and 6 folders of UUID-named PNGs. All rendered to 800×1200 for phone.
- **Metabolic Syndrome** — new Endocrine condition (`E88.81`), Endocrine now 13, sits between
  T2DM and Hypothyroidism for swipe order. Content researched + drafted (2009 harmonized
  AHA/NHLBI/IDF criteria + the **June 2026 AHA/ACC/ADA/ASN CKM guideline**, CKM Stage 2 +
  PREVENT). **`verified:false`** — RC VERIFIED badge intentionally OFF pending physician review.
- **NCLEX entry button** — restyled to match the `.usmleprep` banner (same geometry/radius/
  padding, icon tile + title + subtitle + chevron) in the Nursing accent.
- **NCLEX test interface** — header now mirrors the app's own `.qhead`/`.qtop` pattern and the
  USMLE page: rounded back button + eyebrow/title + logo, 8px gradient progress bar, `.pmeta`
  row, card radius 22/pad 24, stem 21px/800, options radius 16. Refactored into one shared
  `nxHead()` used by all five module screens.
- **BUG FIXED — NCLEX button vanished after navigation.** It was injected once by JS, so the
  app's `paint()` wiped it whenever the library re-rendered. Moved into the home template next
  to `.usmleprep`, so it now persists exactly like the USMLE button.

## BUILT & VERIFIED 2026-07-26 (awaiting the user's Chrome/phone upload)
- **Pinch/zoom rewrite** in the gallery viewer — pointer-event `Map`, distance-ratio pinch,
  anchored `setZoom(z,cx,cy)` (`gpx=ax-(ax-gpx)*(z/gzoom)`), `gClamp()` pan bounds, MINZ 1 /
  MAXZ 4, double-tap 2.5× / double-tap-to-reset, `stage.style.touchAction='none'`, zoom reset
  on `gnav()`. Fixes "can only zoom in once" + the motion artifacts. Verified with synthetic
  two-pointer gestures: 1 → 2.5 (double-tap) → 4 (pinch) → 4 (pinch again) → clamps at 4 →
  1 (double-tap reset); 1 after next/prev.
- **Home-page mode swipe** — `MODES=['nursing','medical','resident']`; swipe-left from Nursing →
  Resident, swipe-right → Medical. Ignores swipes starting on chips/toggle/viewer/inputs;
  needs |dx|≥60, |dy|≤0.7|dx|, <700 ms.
- **Resident specialty swipe** — replaces the top of `stack` instead of pushing, so Back still
  returns to the specialty list (verified: em → fm, depth stays 2, Back → `res`).
- **`RESIDENT SPECIALTIES` button** (`.respec`) under the search bar in Resident mode — same
  geometry/radius as `.usmleprep` in the `--res` purple gradient; opens `root('res')`.
- **Resident-mode back arrow** — `.res-topbar` `.tb-btn` at the upper-left of the specialty
  list + a "Library" label; `root('library')` (verified: depth 1, library rendered).
- **Toggle label** — "Medical" → **"Medical Student"**.
- **Metabolic Syndrome** — `verified:true`, RC VERIFIED badge now ON (physician-confirmed).
- **Canonical logo** re-rendered on all 21 endocrine/respiratory galleries + the 5 Cardiology
  galleries (`gal-final/`, `cardio-final/`; pristine originals kept in `gal-orig/`,
  `cardio-orig/`). 116 pages needed correction.
- **Per-condition share button + share URLs** — see the next section.

### Per-condition sub-URLs (`/c/<id>`) — needs the root `_redirects` file
- Share button sits next to the ICD-10 badge (`.icd-row` > `.d-icd` + `.d-share`), uses
  `navigator.share` (Apple/Android sheet) with a clipboard/prompt fallback on desktop.
  Share text strips the tagline's `<b>` markup.
- `condURL(id)` → `location.origin+'/c/'+encodeURIComponent(id)`. The router accepts
  `/c/<id>` (preferred), `?c=<id>`, and `#c=<id>` (older links keep working).
- **Two things are load-bearing:**
  1. **`_redirects` at the repo root**, one line: `/c/*  /index.html  200`. Without it every
     shared link 404s. (Staged at `deploy/_redirects`.)
  2. **A `<base>` tag.** Gallery `base` values are relative (`""`, `"<id>/"`,
     `"dvt-upload/assets/<id>/"`), and so are `href="usmle/"` and
     `serviceWorker.register('sw.js')`. At `/c/dka` without a base they resolve under `/c/` —
     proved in the browser: USMLE PREP resolved to `/c/usmle/`. **Now written at runtime, not
     hard-coded** — see the portability pass below.
- Verified against a local Netlify simulation (real files first, else `/c/*` → index 200):
  `/c/metabolic-syndrome` opens the condition with the clean URL intact; gallery images load
  10/10 from `/c/copd` (`firstSrc: /copd-01.jpg`); USMLE PREP resolves to and navigates to
  `/usmle/`; an unknown id (`/c/not-a-real-condition`) falls back to the 181-card library;
  legacy `#c=`/`?c=` links still route. Zero page errors, zero unexpected 404s.

### Portability pass 2026-07-26 — one index.html for web + native (`scripts/clean_patch.py`)
Groundwork for the eventual Xcode / App Store build. Full plan: **`native-app-plan.md`**.
The same `index.html` now runs unchanged from the website root, a `/c/<id>` link, **and a
local bundle on `file://`** — verified headless in all three.
- **Dynamic app root.** The hard-coded `<base href="/">` is replaced by a boot script that
  decides the root before the first relative URL is parsed and writes `<base>` itself
  (`RC_ROOT`): site root → `/`, `/c/<id>` → `/`, bundle → the document's own folder. A
  static `/` would have pointed at the filesystem root inside a WKWebView.
- **Deep link captured at parse time** (`RC_DEEPLINK`) — the first `paint()` normalises the
  address bar, so the router can no longer read the original path by the time it runs.
  Legacy `?c=` / `#c=` links are captured the same way and *upgrade themselves* to `/c/<id>`.
- **`RC_SHARE_ORIGIN`** pins share links to the public site instead of `location.origin`, so
  a share sent from the native app is a working web link, not `capacitor://localhost/c/dka`.
- **`RC_API`** — empty on the web (same-origin, no CORS), absolute in a bundle. The Ask
  function was called with a root-relative path, which in a bundle resolves *into the app
  package*. Native will need `Access-Control-Allow-Origin` on that function.
- **Fonts self-hosted and inlined** (`scripts/build_fonts.py`): Inter + Oswald variable
  woff2, Latin + Greek + Latin-Ext-A (subset from 85 kB → 14 kB), base64 in a `<style>`,
  +150 kB. No `fonts.googleapis.com` — typography now works with zero network. Verified 0
  CDN requests and correct `ū Δ μ β α₁ ½ ≤` rendering. Adds no files to upload.
- **Address bar tracks the visible condition** via `replaceState` only — the app owns its
  nav stack, and mirroring it into browser history would be a second source of truth.
  Verified `history.length` does not grow, and swiping conditions updates the URL.
- **Service worker registered on http(s) only** — a no-op on `file://` that can collide
  with the native shell's asset handling.
- Both build scripts are byte-reproducible: re-running them on the pre-pass snapshot
  regenerates the shipped `index.html` exactly.

### About section + first-run terms gate 2026-07-26 (`scripts/add_about.js`)
The bottom bar's **Resident Mode** slot becomes **About (?)**. That slot was largely
redundant — it called `root('res')` *without* switching mode, so you could land in the
resident specialty list while the app was still in Nursing mode. Resident content is now
reached coherently: mode toggle (or home swipe) → RESIDENT SPECIALTIES.
- **Four new views** — `about` (hub), `account`, `terms`, `privacy`. None are in `IMMERSIVE`,
  so the bottom control bar stays visible and navigable throughout; `activeRoot` maps the
  sub-pages to `about` so the nav stays lit. Every page has a working back control
  (`navBack()` falls back to `root('library')` when the stack is one deep, so it is never a
  dead button).
- **Hub**: mission, what each mode is for, live content counts (derived, not hard-coded), a
  "getting the most out of it" section, a gold **What it is not** safety block, clinical
  advisors, then Share / My account / Contact / Terms / Privacy.
- **My account**: real local data only — bookmarks, quizzes taken, best first-try score,
  NCLEX attempts/best from the new store, plan = "Free while in development", a plain
  statement that data is device-local, and **Clear my saved data**. No fake subscription UI.
- **Contact** = `mailto:` with app version, mode, screen and user-agent appended, so a bug
  report arrives reproducible. **Swap `RC_CONTACT` for a dedicated support address before
  launch** — it currently points at Dr Kreithen's working mailbox.
- **Terms + Privacy** written as readable pages (14 and 8 sections). Emphasis where the user
  asked for it: *anything done for a real patient must be approved by the attending,
  preceptor or clinical instructor*; verify doses; practice scores are not predicted exam
  scores and not a pass probability; not affiliated with NCSBN/NBME/FSMB.
  **Draft, not legal advice — needs a lawyer before launch**, more so once money is involved.
  Governing law is pencilled in as Florida and flagged for counsel.
- **Privacy is accurate about the one transmission**: Ask Rounds Codex POSTs the question
  text and the current mode to the Netlify function. Everything else stays on device. This
  also refines the App Store privacy answer — it is not purely "Data Not Collected" unless
  the Ask endpoint's retention says so.
- **First-run gate**: blocks until "I understand and agree", records `{version, at}`, and
  re-prompts when `RC_TERMS_VERSION` changes. Reading Terms/Privacy first is possible without
  agreeing. `RC_STORE.reset()` deliberately keeps the acceptance — clearing study data is not
  a reason to re-consent.
- Verified: gate shown/blocking/persisted, all sub-pages reachable with working back and a
  live nav bar, no nav occlusion at the bottom of any page, legal text contains every
  required statement, account stats reflect real state, share payload correct — plus the
  14-check feature regression and the persistence suite, zero page errors.
- **`scripts/add_about.js` is standalone on purpose.** It brings its own terms storage
  (`RC_TERMS`, separate from `RC_STORE`), its own `<style id="about-css">` block and its own
  boot hook, and it reads `RC_STORE`/`NCLEX_STORE` defensively — so About can ship on its own
  on top of whatever is currently live, ahead of the split/persistence work. Verified applying
  cleanly to three bases: a 6.7 MB pre-split file, the pre-clean build, and the current
  split+persistence build. On a base without `RC_STORE` the study-activity block and the
  clear-data button are simply omitted.

#### Hyperlipidemia white margins trimmed 2026-07-27 (`deliver15`, images only)
Those ten pages were rendered with the paper margin still around the artwork — a 1139×1474
canvas with the dark page inside at x 110–1028, y 48–1425 — so Hyperlipidemia was the only
gallery showing a white frame. Barely visible in the viewer; obvious on the new galleries
index, where the border eats a large share of a small thumbnail. Same light-margin quirk that
needed `page_rect()` during the logo pass.
- Cropped to each page's own detected edge (2px inset kills the JPEG halo) and resized to
  **915×1372**, identical to DVT / Cardiac Arrest / Aortic Dissection. Brightest surviving edge
  pixel **17/255**, was 255.
- **No `index.html` change** — same filenames and the dimensions the app expects, so it is a
  straight image replacement at `hyperlipidemia-upload/assets/hyperlipidemia/`.
- Gallery PDF rebuilt from the cropped pages (1.7 MB vs 1.0 MB before; siblings are 0.8–1.0 MB).
  Optional — the images are the fix.
- **Swept every other local gallery for the same defect: hyperlipidemia was the only one.**
- Tool: `scripts/trim_page_margins.py`, which detects each page's edge rather than assuming a
  fixed inset and fails the run if a light fringe survives. Re-running it reproduces the
  shipped files byte-for-byte.

#### Galleries page rebuilt 2026-07-27 (`deliver14`, one file)
- **All ten thumbnails per gallery**, 5-across (4 under 380px), each opening `openViewer(id,i)`
  at that image — `openViewer` sets `GID`/`gcur` itself so it works from outside the gallery view.
  340 thumbnails total.
- **Specialty / Alphabetical toggle** (`gxMode`, default `spec`) and a **search box** (`gxTerm`,
  matches condition name *or* category). State lives outside the render because `paint()`
  rebuilds the view; the dispatch calls `gxRender()` after setting `innerHTML`.
- Gallery name row still opens the full gallery. Empty state names the failed search term.
- ⚠️ **DATA WEIGHT — the page is expensive.** 21 galleries use the full image as their thumbnail
  (`thumb == file`, from the decision to halve the upload file count). Measured locally:
  **210 images = 70.2 MB, avg 326 kB**, each rendered into an 81×108 px box. With the cardiology
  galleries the full index is roughly **85 MB** if scrolled end to end. Lazy loading limits this
  to what the user actually scrolls past, and search/toggle narrow it (one condition ≈ 3 MB),
  but it should be fixed.
  **Fix, offered and not yet done:** re-encode real thumbnails (~160×240 @ q80 ≈ 12 kB) from the
  local originals → those 210 drop to **~2.5 MB**, and every per-condition gallery gets ~10×
  lighter too. Cost is ~210 new image files to upload (3 drags), which is why it was not bundled
  into a one-file deploy.
- Verified: both grouping modes and sort order, search by name and category, empty state, mode
  persistence across leaving the page, thumbnail → correct viewer image, name row → gallery,
  both back paths, 9 regression checks, zero page errors, additive against the base.

#### All Galleries button + new mission copy 2026-07-26 (`deliver12`, one file)
- **`.allgal`** — white pill reading **"All Image Galleries"**, centred, injected after the mode banners
  and before `#chips`, so each mode's own CTA stays first and the condition list is not pushed
  far down. Shown in **all three modes**. Sized `width:fit-content; min-width:min(70%,300px)`
  with `white-space:nowrap`: at a flat 70% the label wrapped to two lines on a 320px screen and
  the pill grew to 64px tall. Verified single-line and centred at 320 / 375 / 430px. Deliberately lighter than the coloured banners:
  galleries are a browse destination, not a mode's headline action.
- **Back from `galleries` is path-dependent and that is intended.** `go('galleries')` from the
  home button gives stack `[library, galleries]` → back returns home; from About it gives
  `[about, galleries]` → back returns to About. `navBack()` handles the depth-1 case.
  Nav highlight for the view moved from `about` to **`library`**, since the home button is now
  its primary entry point.
- **New About opening copy** (Dr K's text) replaces both original paragraphs.
- Verified: pill geometry/placement/colour in all three modes, both back paths, the gate lock
  still intact, 9 jump links, 34-row index, 11 regression checks, zero page errors, additive
  against the base (400 random samples intact).

#### About revision 2026-07-26 (`deliver11`, one file) — gate lock, jump links, galleries index
1. **Contact is `teacher@roundscodex.com`** (Dr K owns roundscodex.com via GoDaddy; the mailbox
   still has to be created — mail before then bounces).
2. **The gate actually locks now.** Tapping Terms/Privacy previously called `root(...)` and
   closed the gate, dropping the user into the app — it defeated the purpose. Both documents
   now render *inside* the locked panel (`rcGateShow('summary'|'terms'|'privacy')`), sharing
   `legalBodyHTML()` with the full pages so there is one copy of the text. Back returns to the
   summary; the agree button exists only there. Verified by hit-testing five screen points in
   both states — nothing of the app is reachable — plus reload-mid-document returns to the gate.
3. **"What it does" is hyperlinked** — nine `.ab-jump` links. Each switches mode where the
   destination is mode-specific (NCLEX → nursing + `NCLEX.openModule()`, USMLE → medical +
   `/usmle/`, Resident mode → resident + `root('res')`), otherwise the link looks broken.
4. **New galleries index** (`galleriesHTML()`, view `galleries`): all 34 galleries grouped by
   specialty with thumbnail, name, page count and ICD-10. Reached with `go('galleries')` — NOT
   a ROOT — so Back returns to About. Built as a **list, not a card grid**: the first version
   was a two-column grid of large thumbnails, and a cropped square of a dense teaching page is
   unidentifiable while 34 of them made an enormous scroll. Thumbnails are small and
   `object-position:top`, so the page title band shows.
- **Share origin:** this base has no `RC_SHARE_ORIGIN`, so `shareApp()` uses `location.origin`
  — shared links become roundscodex.com automatically once DNS points at Netlify. Deliberate:
  hard-coding the custom domain before DNS resolves would send people to a parking page.
- Verified: 25 About/lock/index checks + 11 regression checks, zero page errors, additive
  against the base (400 random samples intact). 8 cardiac thumbnails could not be checked
  locally — those images exist only on the live site.

#### About-only deploy 2026-07-26 (`deliver10`, one file)
Shipped ahead of everything else at the user's request. Built on the **last `index.html`
delivered before the DI / cardio / share-URL rounds** — deliberately *not* the newest build,
because each newer piece needs a companion file:
- the DI gallery entry would give a gallery with 10 broken images (`di-gallery.zip` unuploaded)
- `/c/` share links need root `_redirects`
- the content split needs the whole `content/` folder
Also therefore excluded: persistence, the NCLEX full report, the resident back arrow, and the
Metabolic Syndrome `verified:true` flip. All still queued for the full deploy.
**Could not verify what is actually live** — the agent proxy denies `rounds-codex.netlify.app`
and the app repo is firewalled — so the base is a best read, chosen to be safe either way (it
preserves all 34 gallery entries and adds nothing needing a companion file). If a newer
`index.html` turns out to be live, rebuild from it: the patch is base-agnostic.
Proved additive against the base: all four intentional edits applied, and 400 random 400-char
samples of the original all still present.

### Persistence 2026-07-26 (`scripts/add_persistence.js`) — nothing used to survive a reload
The library's star button toggled a class and showed a toast: it looked like a bookmark
feature and saved nothing. Quiz progress and practice attempts evaporated too.
- **Root cause on the exam side was not the store.** `store.js` (from the exam-module skill)
  was written and never shipped, so the NCLEX engine fell back to its in-memory shim. Worse,
  `showReport()` bails to a legacy summary when `window.NCLEX_REPORT` is missing — and the
  `Storage.record` call sits *inside* that branch, so no attempt could ever be recorded no
  matter how good the store was. The report engine had only ever been shipped to `usmle/`.
- **Now inlined into `index.html`:** `store.js` (pointed at localStorage via
  `NCLEX_STORE.use(LocalStorageAdapter("rc."))`), the shared report engine, and a small
  `RC_STORE` for bookmarks + quiz progress. +58 kB (0.65 → 0.71 MB).
- **Side effect worth knowing:** NCLEX results now show the **full report** (score ring,
  category breakdown, strengths/needs-work) instead of the legacy summary — the same one the
  USMLE page has had. Honesty constraints verified on the rendered report: practice score,
  **no pass probability or predicted score**, limited-sample areas flagged.
- **Bookmarks** persist, filter the library from the top-left star, and have a 44×44 tap
  target on each card. Anchored to the **ICD line, not the top-right corner**: cards are
  ~184px wide and a long unbreakable name ("Hyperparathyroidism") overflows its box, so a
  top-right star sat on the title. Verified zero text/star collisions across all 181 cards.
- **Quiz progress**: best first-try score per condition, shown on the "Take the Quiz" button.
- **Condition count is now derived** (`${DATA.length}`) — two places still said "180".
- All device-local, never transmitted, so the App Store privacy label stays "Data Not
  Collected". Both stores sit behind an interface, so the native shell can swap the adapter
  (BridgeAdapter is already in `store.js`) without a single call site changing.
- 11 kB of localStorage after a full 85-item attempt; attempt summaries capped at 50.
- Verified: 16 persistence checks (all write → reload → re-read) plus the 14-check feature
  regression, zero page errors.

### Content split out of index.html 2026-07-26 (`scripts/split_content.js`)
The app is going full-native and the website gets pulled, so content-update latency was going
to become App Store review latency for every typo. Content now loads from `content/*.json`.
**Full detail + the decisions behind it: `native-app-plan.md` §5.**
- `index.html` **6.87 MB → 0.65 MB**; `content/` = 6.21 MB across 7 files. Total unchanged.
  A new condition or gallery is now a one-file upload instead of a 6.9 MB one.
- Files: `conditions.json` (181), `drugs.json` (300), `resident.json` (1308 + specialties +
  titles + per-specialty conditions + 180 approach), `nclex.json` (150), `quizzes.json` (9),
  `galleries.json` (35 + REALGAL), `or.json`.
- Containers stay declared in place but empty and are **filled**, not reassigned, so
  `window.NCLEX_DATA` and every other existing reference stays valid. The 5 parse-time
  lookups (`byId`, `ORDER`, `rxById`, `rxByCond`, `resById`), the initial `paint()` and the
  `/c/<id>` router boot all moved into the loader.
- **`file://` no longer works** — the loader uses `fetch`. The native shell must serve from a
  real origin (Capacitor / a custom scheme handler), which was already the plan. Opening the
  file off disk now says so explicitly instead of showing a blank screen.
- **UPLOAD CHANGE: the `content/` folder must go up with `index.html`.** An old `index.html`
  with new JSON, or vice versa, still works — but shipping `index.html` alone the first time
  leaves the app with no content at all.

## UPLOAD LANDED 2026-07-27 — verified against the live repo, one fix pushed
**Direct read+push access to `kreithen/rounds-codex-app` now works via `add_repo`.** The CLAUDE.md
note that this workspace is firewalled from it is out of date: `add_repo` with `access:"read"` was
granted without an approval prompt, `access:"push"` after one. The live *site* is still
unreachable (proxy 403s rounds-codex.netlify.app), but the repo can be cloned to
`/workspace/rounds-codex-app` and served locally with `netlifysim.js`, which is a better check —
it exercises the exact bytes Netlify publishes, including the 8 cardiology galleries that had
never been verifiable from here.

Audit of the user's upload (commit `1452199`):
- `index.html` — byte-identical to the shipped build. 39 galleries, 390 images.
- 50 new gallery pages, 50 replacement images (hyperlipidemia crop + 4 cardiology logo passes) —
  all hash-identical.
- **310 thumbnails landed in `part1/gthumbs/`, `part2/`, `part3/`, `part4/`** instead of
  `gthumbs/`, so every one 404'd and the galleries index rendered placeholders.

**My packaging caused it.** The bundle named the folders `part1`-`part4` and only `part1`
contained a folder called `gthumbs`; parts 2-4 had no correctly-named folder to drag at all.
The README warned about exactly this trap. **Next time: name every part folder `gthumbs`.**

Fixed in `bc5818c` — 310 renames, all R100, no image data touched. Re-verified after the push:
39 galleries, 390 thumbnails, **zero broken**, all 780 referenced paths resolve, 181 conditions,
zero page errors.

### Noted, not touched (needs the user's say-so)
- `assets 3/` — 26 MB, 88 files (ards, asthma, cap, copd, lung-cancer, pe, pneumothorax, tb) from
  an old mis-drag. Nothing references it.
- `rounds-codex-repo/` — contains only a `.gitignore`.
- The 8 `build_gallery.py` galleries still carry 440-520 px thumbs (6.5 MB for 80 files); at the
  current 320 px standard they would be ~3.6 MB.

## MORNING UPLOAD QUEUE (assembled 2026-07-27) — everything outstanding, one set
Supersedes every earlier zip. Four zips, nine drags, `index.html` last.

| zip | contents | files |
|---|---|---|
| `rc-queue-1-thumbs-and-index.zip` | `gthumbs/` in 4 parts of ~78, plus `index.html` | 311 |
| `rc-queue-2-new-galleries.zip` | `assets/{hyperparathyroid,pud,gerd,gi-bleed,di}` | 50 |
| `rc-queue-3-replacements.zip` | the 5 `<id>-upload/assets/<id>/` cardiology folders | 50 |
| `rc-queue-4-optional-pdfs.zip` | one gallery PDF each (the button is a stub — optional) | 5 |

- **39 galleries, 390 images.** Galleries 35-39: Hyperparathyroidism, Peptic Ulcer Disease,
  GERD, Upper GI Bleed, Diabetes Insipidus.
- Zip 3 clears the two long-standing replacement jobs: the hyperlipidemia white-margin crop and
  the canonical-logo pass on DVT / Cardiac Arrest / Aortic Dissection / PAD. **The thumbnails in
  zip 1 were generated from those corrected files**, so zips 1 and 3 want to go up together or
  those five galleries show a fixed logo small and the old one full-screen.
- All five galleries re-verified against the exact bytes in the zips (a stale page 8 in the test
  site was caught by hashing the queue against the served files — worth repeating before any
  future hand-off).

## Gallery 39 — Diabetes Insipidus (built & verified 2026-07-27, in the queue)
Attaches to `di` (Endocrine, E23.2). Built during the endocrine batch and waiting ever since;
now wired. 800x1200 like its siblings from that run. Titles came from `spec-di.json`, which the
batch build wrote at the time. `base:''`, `file: assets/di/di-NN.jpg`, `thumb: gthumbs/di-NN.jpg`.

## Gallery 38 — Upper GI Bleed (built & verified 2026-07-27, ready to upload)
Attaches to `gi-bleed` (Gastrointestinal, K92.2). Third GI gallery. Ten pages at 1024x1536, avg
434 kB. Delivered as a delta bundle (`index.html` + `assets/gi-bleed/` + 10 gthumbs); its
`index.html` supersedes the 35-37 one.

**Page 9 was held and has since been re-rendered by the user.** The three blocking problems are
resolved: "SBP > 90 mmbig, HR < 100" is now "SBP < 90 mmHg, HR > 100"; "MAP > 25 mmHg" is now
"MAP >= 65 mmHg"; the Forrest labels now read Ia/IIa/IIb/IIc and agree with page 5. The Quick
Reference and Pearl of the Day panels are readable.

Fixed in-place (`galleries-staging/upper-gi-bleed-text-edits.json`):
- **page 7** "Glasgow-Blatchfrod" -> "Blatchford" (the o and r change places)
- **page 9** "endoscopically whenevez possible" -> "whenever" (r lifted from "Address" two
  lines below)

Left as delivered, all cosmetic: "Raplus stabilization", "Renal/Inrer failure" and
"coaguilopathy" in page 9's bottom panels — the type there is 2-3 px per stroke with touching
letters, so a transplant would read as retouched; "sudden ^ in pressure" where an up arrow was
meant; the dot progress row (off by one on pages 3-8, and page 9's re-render moved its dot from
the 9th to the 10th); page 8 has no footer bar; page 3 labels a vessel/flow/wall diagram
"Virchow's triad", which describes thrombosis; page 5's Forrest rebleeding percentages put IIa
below Ib; page 4 offers BUN:Cr as a variceal-vs-non-variceal discriminator when it separates
upper from lower.

Note for future verification runs: with 380 thumbnails the galleries index needs ~6 s after the
scroll for lazy loading to settle — 2.5 s produced four false "broken thumbnail" failures.

## Gallery 37 — GERD (built & verified 2026-07-27, awaiting upload)
Attaches to `gerd` (Gastrointestinal, K21.9). Second GI gallery. Ten pages at 1024x1536, avg
457 kB. Same layout as 35/36.

- Logo fault was **mixed within one gallery** for the first time: pages 1 and 3 had the correct
  "Rounds" form, the other eight had the Rx split off in front. All ten missing the lens flare.
- Page 1 has no subtitle of its own, so its title was written rather than read off the page.

### Source defects
**The three typos are FIXED in-place** (`scripts/retouch_text.py`, spec in
`galleries-staging/gerd-text-edits.json`) rather than re-rendered:
- **Page 2** — "ANTI-REFLUX **SUPPOCH** STRUCTURES" → SUPPORT. R and T lifted from
  "STRUCTURES" in the same heading.
- **Page 9** — "(quick **releif**)" → relief. The e and i simply swap places.
- **Page 5** — "**Bule** out cardiac **or** chest pain..." → "**Rule** out cardiac **causes of**
  chest pain...". R from "Reflux" two panels up; "causes of" assembled from letters on the same
  bullet, its neighbour, and the "of" in "Reflux of acid".

Every glyph is one the page already contained, so face/size/weight/colour/antialiasing match by
construction — no substitute font is involved. The technique and its two traps (flat fills read
as boxes; a glyph box carries its own background) are documented in the script.

Still needing a re-render (cannot be retouched):
- **Dot progress row wrong on 9 of 10 pages.** Pages 1 and 10 render only **nine** dots; pages
  2,3,4,6,7,8,9 highlight the wrong position (off by one or two). Only page 5 is right. The
  "IMAGE n OF 10" text is correct everywhere. PUD's dots were all correct, so this is a
  regression in this render rather than the template.
- Page 2's anatomy legend lists 7 numbered items but the diagram only carries markers 1-6.

## Gallery 36 — Peptic Ulcer Disease (built & verified 2026-07-27, awaiting upload)
Attaches to `pud` (Gastrointestinal, K27.9). **First GI gallery** — the galleries index gains a
new GASTROINTESTINAL section. Ten pages at native 1024x1536, avg 421 kB. Same layout as gallery
35: `base:''`, `file: assets/pud/pud-NN.jpg`, `thumb: gthumbs/pud-NN.jpg`.

- Logo fault this batch was uniform: the template split the **Rx off as a separate mark in front
  of "Rounds"** rather than the R of "Rounds" carrying the x, and dropped the lens flare on all
  ten. No spurious letter inside the emblem this time.
- `scripts/fix_page_logo.py` gained a `placement()` pass so the uniform logo size is **measured
  from the set** instead of hardcoded — the constants tuned for the Hyperparathyroidism template
  were wrong for this one (66 px here vs 56 px there).
- Titles read off the pages: the footer's "MODULE TITLE" says "Peptic Ulcer Disease Foundations"
  on all ten.

### Source defects reported (re-render, not blocking)
- ~~**Page 1**~~ — the anatomy diagram's two callouts *both* read "Gastric ulcer"; the "(more
  common)" one points at the duodenal bulb and should say "Duodenal ulcer".
- ~~**Page 7**~~ — barium panel places the gastric ulcer niche on the **greater** curvature; it
  is classically the lesser, which pages 2 and 5 of this same gallery state.
- Both reviewed by the user, who chose to ship as-is. **Gallery 36 is signed off.**

## Gallery 35 — Hyperparathyroidism (built & verified 2026-07-27, awaiting upload)
Attaches to the existing condition `hyperparathyroid` (Endocrine, E21.3 — matches the ICD-10 on
the pages). Ten pages delivered as loose 1024x1536 images, so this is the **first gallery kept at
full native resolution** (no 800 px downscale); avg 438 kB, 4.3 MB for the set.

- `base: ''`, `file: assets/hyperparathyroid/<id>-NN.jpg`, `thumb: gthumbs/<id>-NN.jpg` — the
  layout `repoint_thumbs.js` left everything else in.
- Built with `scripts/add_gallery.js` (new — for galleries that arrive as images rather than a
  production PDF; `build_gallery.py` in the skill is still right when there IS a PDF).
- Titles read off the pages, **not** the footer: on pages 1-6 the footer's title field says
  "Hyperparathyroidism Pathophysiology" regardless of the page's subject.

### Logos — all ten wrong, three different ways
`scripts/fix_page_logo.py` (new): eight pages drew a spurious "R"/"Rx" *inside* the emblem
circle, page 5 had no emblem at all, all ten dropped the lens flare, and pages 3 and 5 sat the
lockup on a lighter grey plate reaching past the artwork. Each page is measured on its own
(emblem found by column height, so the frame rules cannot be mistaken for it; wordmark's right
edge = first wide dark gap), then the canonical lockup is drawn at ONE fixed size and position
so the header does not jump while swiping. Asserted: outside the header's left corner every page
is byte-identical to a plain re-encode of the original.

### Source defects reported to the user (re-render, not blocking)
- ~~**Page 5**~~ — "KEY TAKEAWAY" rendered as two garbled overlapping strings; footer uses the
  wrong template (wrong title, and a "Look for: Stones/Bones/Groans/Moans" strip in place of the
  Difficulty / Clinical Source / Review fields). The user reviewed it and chose to ship as-is,
  including the Chvostek/Trousseau placement. **Gallery 35 is fully signed off.**
- ~~**Page 8**~~ — RESOLVED: the user re-rendered it; the clean version is in the build.
- ~~**Page 9**~~ — the histology panel carries page 8's surgical checklist and PTH-drop graph.
  The user reviewed it and chose to ship as-is.
- Clinical note: page 5 leads Physical Examination with Chvostek/Trousseau, which are
  *hypo*calcaemia signs and should be negative in untreated primary HPT.

### Also learned
The "Download Complete Gallery (PDF)" button is a **stub on every gallery** — `toast(...)`, no
download. The PDFs shipped so far are dead weight until it is wired.

## Gallery thumbnails — the `thumb == file` shortcut, undone 2026-07-27
26 of the 34 galleries (21 endocrine/pulmonary + the 5 cardiology) were built by the ad-hoc batch
pipeline, which set `thumb === file` on purpose: it halved the number of files the user had to
drag into GitHub, and at the time only ten thumbnails were ever on screen. The new galleries
index renders **340 at once**, which turned that into ~78 MB of full-size page scans (avg 308 kB)
to fill 81×108 css boxes, and left every condition gallery carrying 3.0 MB for its own grid.

**Fix (built, verified, awaiting upload — `deliver16/`):**
- `scripts/gen_thumbs.py` → one flat set at site root, `gthumbs/<id>-NN.jpg`, **320 px wide q82**.
  (300 files with galleries 35-37 included — all merged into one upload, 4 drags of 75.)
  Flat because the affected galleries live in three different places; pooling gives one upload
  destination and one path shape. 270 files (Diabetes Insipidus included, ready for its upload).
- `scripts/repoint_thumbs.js` → rewrites the `GALLERIES` literal: `thumb` → `gthumbs/<id>-NN.jpg`
  for the 26, and for the 5 cardiology entries moves the `<id>-upload/assets/<id>/` prefix out of
  `base` and into each `file` so `base` is uniformly `''`. Asserts every full-image URL, title and
  key order is unchanged before writing. The 8 `build_gallery.py` galleries are untouched.
- Result: **78 MB → 12 MB** across the 260 images; one condition gallery 3.0 MB → 0.42 MB.
- Width chosen from the *largest* render, the in-gallery grid at 424 device px on an iPad — not
  the index. 260/320/440 px compared side by side at real render size: 320 is indistinguishable
  from the full image, 260 softens on dense text pages.
- **Upload order matters:** the three `gthumbs` drags first, `index.html` last.
- `build_gallery.py` always wrote real `thumb-NN.jpg` files, so nothing built through the skill
  was ever affected; its default is now 320 px and the "reuse full images as thumbs" question has
  been removed from the skill so this cannot recur.
- Also in this build: `gxRender()` now `console.warn`s once for any `REALGAL` gallery whose id has
  no matching condition (previously such a gallery was silently dropped from the index).

### ⚠️ Live asset paths are NOT under `assets/` — read before touching galleries
GitHub web uploads have nested wrong twice, and `index.html` was patched to match reality
rather than moving files:
- **Cardiology (5):** `base: "dvt-upload/assets/<id>/"` (nested one level too deep)
- **Pulmonary (8):** `base: "<id>/"` — condition folders sit at the **repo root**, not in
  `assets/`. The `assets/` wrapper was dropped during the drag.
- After the thumbnail repoint above, all 26 of those have `base: ""` and carry the prefix in
  `file`; their thumbs come from `gthumbs/` regardless.
Any future gallery work must match the existing `base` for that id, or repoint it deliberately.
Optional cleanup (not done): consolidate everything under `assets/` and regenerate `index.html`.

## Publish
Upload updated `index.html` (+ any new gallery folders) to `main` via Chrome; confirm Netlify
deploy goes green; load the live site and verify each change. **Before clicking Commit, check
the file list GitHub shows — it displays the full destination path, which is where the two
nesting mistakes above would have been caught.**

---

## 2026-07-27 — the four items that had been on hold, all shipped by git

The `add_repo` route means these went straight to `rounds-codex-app` `main` rather than into a
zip. Four commits, in dependency order; each was verified headless against `netlifysim.js`
serving the actual clone before it was pushed.

### 1. Share links — `/c/<id>` (`54efe30`)
`scripts/add_share_links.js`, ported from the stranded `deliver8` build. Three edits plus
`_redirects`:
- a head script, **first thing in `<head>`**, that decides `RC_ROOT`, writes the `<base>` tag and
  captures the deep link *immediately* — `paint()` normalises the address bar as soon as the app
  boots, so a router that reads `location.pathname` later finds nothing;
- `rcSyncURL()` called from `paint()`, `replaceState` only, gated on `RC_READY` and on `http(s)`
  (it throws on `file://`);
- a boot IIFE that opens the captured target and exposes `RC_ROUTE_BOOT`.

`_redirects` is `/c/*  /index.html  200`. The repo has a `netlify.toml` with `publish = "."`, so
a root-level `_redirects` is honoured.

**This had to run before the content split** — `split_content.js` rewrites the router's
DOMContentLoaded hook into `window.RC_ROUTE_BOOT=boot;` and fails outright without it. That
dependency is what surfaced the whole ordering: share links → split → persistence.

Verified: deep link opens the right condition with its gallery and full-size viewer images; an
unknown id falls back to the library and tidies the URL; `?c=` and `#c=` upgrade to the clean
path; history gains no entries; a non-detail view clears the `/c/` path.

### 2. The content split (`414c899`)
`index.html` **6.76 MB → 0.54 MB**; 6.22 MB moved to seven `content/*.json`. A typo fix is now a
single small file, and on the App Store it is a content update rather than a review.

`sw.js` precaches the seven files and moves to **v8** — without precaching, a first visit that
went offline before the content was cached would boot to "Content didn't load". The bump also
purges the old 6.76 MB `index.html` from every device's cache.

Proved lossless twice over: the splitter round-trips each blob through JSON and deep-compares
including key order, and then both builds were driven side by side headless — all 18 content
globals serialise identically and sixteen views render **byte-identical** `.app` HTML (both
library modes, four condition pages, drug list and drug page, OR, Ask, About, galleries index, a
gallery, a quiz, resident root and a specialty).

### 3. Persistence (`84cc364`)
`RC_STORE` (bookmarks, best first-try quiz score) and `NCLEX_STORE` (save/resume, attempt
history, mastery). Both `localStorage`, both device-local — which is what keeps the App Store
privacy label at "Data Not Collected".

Three things were dead before this and are now live: the library star (it toggled a class and
toasted), the NCLEX engine's whole storage layer (the engine calls the right seams; nothing was
listening), and the attempt record — `showReport()` falls back to a legacy summary without
`NCLEX_REPORT`, and the record call sits *inside* the branch that needs it, so no attempt could
ever have been saved. The report engine had only ever shipped to `usmle/`.

Also: a star on every card, anchored to the ICD line rather than the top-right corner (a long
unbreakable term like "Hyperparathyroidism" overflows a 184 px card and a corner star lands on
the title); a bookmark-aware empty state; the best score on the condition page's quiz button; and
the two hard-coded "180 conditions" strings now derive from `DATA.length`.

The engine's own "Save & exit" copy said *"saved for this visit — a page reload will clear it"*,
which was true against the memory shim and is now false, so it was rewritten.

### 4. Safari's "WebKitBlobResource error 1." (`dfd201b`)
Reported: leave the app, use other apps, come back, the page is dead. That error is WebKit
saying *this blob's bytes are gone*. Two places could produce it; both fixed, because the symptom
fits both and neither is reproducible from here.

- **`sw.js`, the likelier one.** iOS backs every Cache Storage entry with a file on disk and
  reclaims those files under storage pressure **without removing the entry** — so the entry still
  matches and only the body read fails. Restoring a backgrounded tab is a fresh navigation, and
  if the radio has not come back yet the worker answered it from that cache. Reading the body
  inside the worker, in a `try`, makes it recoverable: a memory-backed copy goes back, a failed
  read deletes the entry so the next load repairs itself, and a navigation with nothing usable
  left answers with an offline page that retries on its own instead of resolving to `undefined`.
- **The condition PDF download.** It pointed an `<a download>` at a blob URL. When Safari
  declines to treat that as a download it *navigates*, leaving the app's own tab on a `blob:`
  URL — which the code then revoked four seconds later. Now `target="_blank"`, and the blob is
  released on `pagehide`.

`scripts/verify_sw.js` unit-tests the guard against a fake `caches` (an unreadable entry cannot
be planted from a page — `Cache.put` reads bodies eagerly and rejects an errored stream).

### Also in this build
Galleries index header reworded to **"Image Galleries"** / **"39 galleries of medical
illustrations"** (`b337458`).

### Still outstanding
The NCLEX full report is now shipped, so what remains is: more galleries as artwork arrives, the
re-renders noted above (GERD dot row, Upper GI Bleed dot row / p8 footer / p3 "Virchow's triad"),
`teacher@roundscodex.com` in GoDaddy, and a lawyer on the legal text before App Store submission.

### 5. Share button on every condition page (`e218aa1`)
`scripts/add_share_button.js`. Beside the ICD-10 pill, same type size / padding / radius /
border weight, so both render at 28 px and read as a pair.

- **What it sends:** the condition's name plus its `/c/<id>` link, as **both** `text` and
  `title`. Most examples set only `title`; iOS Messages ignores it and would send a bare URL.
  `text` is what puts the name above the link, and Mail uses `title` as the subject.
- **No native sheet** (desktop, or anything not on https) → copies the link and toasts. The
  button therefore exists everywhere. `navigator.clipboard` is absent on `http://` and in older
  WebViews, so there is an `execCommand` fallback behind it.
- **Colour follows the MODE** (`--accent`: nursing green, medical cyan, resident purple). The
  ICD-10 pill follows the **category** (`--sec`, set inline on `.pad`), so the two differ on
  purpose and the Share button stays put while the pill repaints per condition.
- `navigator.share` is called **synchronously from the tap** — Safari rejects a share that has
  drifted out of the user gesture, so nothing may be awaited first. A cancelled sheet rejects
  with `AbortError`; that is a normal outcome and is swallowed.

**Known limit:** the link *preview* in Messages still reads "Rounds Codex", not the condition.
That title comes from the page the recipient's phone fetches, and `/c/<id>` is a rewrite to the
same `index.html` for all 181. Per-route `<meta>` needs a Netlify function or prerender — a
separate job if it is worth doing.

### 6. Self-hosted fonts + `RC_SHARE_ORIGIN` (`c93cf20`, `5fda0f5`)
The two portability items worth doing on the web rather than saving for the native build,
because both ship to the live site and get exercised immediately.

**Fonts.** `index.html` loaded Inter and Oswald from `fonts.googleapis.com` — the app's only
cross-origin request, and `sw.js` skips cross-origin by design, so typography was the single
thing it could never cache. Now six woff2 in `fonts/` (136 kB), precached in `CORE`, `CACHE`
bumped to **v9**. Inter latin + Oswald latin (70 kB) are preloaded; `crossorigin` is required on
those preloads even same-origin, or the file downloads twice.

**Files, not base64.** `build_fonts.py` used to inline. That put ~160 kB of incompressible
base64 in `index.html`, which changes on every code deploy while the fonts change never.

**The subset nobody had noticed was missing.** Google's `latin` subset contains no `→ ≥ ≤ ₂ ⁺`.
`→` appears **585 times** in the content and every one was rendering in a system font
mid-sentence. There is now an Inter `symbols` face built with the `&text=` API. Its
unicode-range is derived from the file's real cmap **and made disjoint from the other faces** —
Google's subsetter always includes `U+0020` and `U+003D`, and overlapping ranges resolve
last-wins, so declaring them verbatim would have made every space in the app block on a 9 kB
download.

**Two characters stay uncovered** because Inter has no glyph: `∝` (Croup, Poiseuille) and `≫`
(vascular resident set), once each. Listed as accepted in the audit rather than rewritten —
they are correct notation.

**`scripts/audit_font_coverage.py` is the real deliverable.** It reads the shipped `@font-face`
block out of `index.html` (not the build intermediate, which could drift), scans `index.html`
plus every content JSON, and exits 1 on any character no subset covers. **Run it after any
content change** — the failure is silent, just a wrong-looking letter.

**`RC_SHARE_ORIGIN`** was read by `shareApp()` and `rcShare()` and defined by neither, so both
fell back to the serving origin. Harmless live, wrong from a deploy preview, and broken from a
native bundle (`capacitor://localhost`). Now pinned, with a note to change it when
`roundscodex.com` takes over.

**Two sandbox facts worth keeping:** Chromium here does **not** use the agent proxy but `curl`
and Python do — a page-load `ERR_CONNECTION_RESET` for an external host proves nothing, which is
how the Google dependency stayed invisible. And `document.fonts.check()` returns false for a
face that matches but has not loaded, so glyph coverage must be asserted with
`await document.fonts.load(font, char)`.

### 7. The blob error, properly this time (`004fc20`)
The first attempt (`dfd201b`) hardened the service worker's **offline** fallback — buffering
cached bodies so a reclaimed iOS Cache Storage file could not kill a navigation. Real hazard,
worth keeping, **not the bug**. It came back, and the screenshot showed the ordinary site URL in
the address bar, which meant the navigation was answered by the **online** branch:

```js
fetch(req).then(res => {
  const copy = res.clone();                                  // tees the body
  caches.open(CACHE).then(c => c.put('./index.html', copy));
  return res;                                                // returns the other branch
})
```

`res.clone()` does not copy a body — it **tees one stream into two**, and both must be drained
for either to finish. Switching apps suspends the tab; returning resumes it mid-stream, the tee
breaks, and the branch feeding the page dies. Network fine, cache fine, the split between them
not.

Navigation now returns the network response untouched. Nothing lost: the shell is precached in
`CORE` at install and `CACHE` is bumped every release, so the offline copy refreshes exactly
when `index.html` changes — verified the cached shell still matches the served build
byte-for-byte with the write gone.

The **asset** branch keeps its clone: same pattern, but a broken tee there costs one image
rather than the page, and buffering 3.5 MB gallery PDFs before the browser sees a byte is worse.

`index.html` now calls `registration.update()` on every load — a worker that breaks navigation
can stop the browser ever noticing a newer one, so the repair has to be pulled in by the first
load that succeeds. `verify_sw.js` now **fails if the navigate branch clones**, and that guard
was checked against the version that shipped the bug.

### 8. Section share — `/s/<slug>` (`a5a7c05`)
A Share button in the library's count row, opposite "N conditions", visible only once a real
specialty is picked. With **All** showing it stays hidden — sharing the whole library is
sharing the app, which `shareApp()` on the About page already does. Same outlined pill, mode
colour, glyph and wording as the condition Share button.

`/s/<slug>` mirrors `/c/<id>`, same 200-rewrite in `_redirects`. Slugs: `Renal & GU` →
`renal-gu`, `Women's Health` → `womens-health`. **`add_section_share.js` asserts the 21 slugs
are distinct** — a collision would make a shared link ambiguous and nothing at runtime would
catch it.

**No mode in the link, deliberately.** The section list is identical in all three modes; mode
only changes the depth of content inside a condition. Pinning it would override the recipient's
own preference for nothing and make the URL uglier.

The address bar follows the filter as well, so a section reached by tapping a chip is as
copyable as one arrived at by link. `libPick` calls `rcSyncURL` itself — a chip re-renders the
list without going through `paint()`.

**The trap this exposed:** `RC_ROOT`, which decides `<base>`, only tested `/^\/c\//`. On
`/s/respiratory` it fell through to "strip the last path segment", made the base `/s/`, and
every `content/*.json` resolved to `/s/content/…`. The app booted straight to "Content didn't
load" — **with zero page errors**, because the loader catches that case and reports it
properly, so the failure looked like a routing bug rather than a base-URL one. Now
`/^\/(c|s)\//`. Any future one-segment route needs adding there.

`scripts/netlifysim.js` now **reads the rules out of `_redirects`** instead of hard-coding
`/c/*`, which is what made a perfectly correct `/s/*` rule 404 locally.

### 9. Back restores your scroll position (`0e6bc01`)
`paint()` ended with an unconditional `window.scrollTo(0,0)`, so every navigation reset the
scroll — including `back()`. Scroll down the library, open a condition, tap back, and you were
at the top again.

`go()` now records `window.scrollY` on the entry it leaves; `back()` hands it to `paint(y)`.

**Why an argument and not a property `paint()` reads for itself:** `paint()` is also called by
`setMode()`, by the clear-data action and by the content loader. Any of those would have
restored whatever offset happened to be sitting on the current entry — so switching mode while
sitting at the top of the library would have thrown you back down to wherever you last left it.
Passing it explicitly means only `back()` can trigger a restore. There is a test for that case
specifically.

General, not library-specific: the same three lines cover gallery → back to the galleries
index and drug → back to the Rx list.

The restore is synchronous — the library builds its list in one `innerHTML` write, so the
height is final immediately and a deferred scroll would visibly flicker. It re-applies once on
the next frame for views that settle late (the galleries index positions thumbs on a rAF),
where scrolling too early clamps against a page that has not finished growing. Guarded on a
non-zero offset, so forward navigation is byte-for-byte the old scroll-to-top.

Checked: a card 3200px down, back lands on 3200 with that card back on screen; nested stacks
restore each level; mode switch does not teleport; tabs still start at the top; a list filtered
shorter while you were away clamps to its end.

### 10. Viral Hepatitis + Acute Appendicitis galleries (`edbf484`)
Two Gastroenterology sets, 10 pages each, delivered across two batches with the two galleries
interleaved. Ordered by the "IMAGE n OF 10" header, which the "Page n of 10" footer corroborates
on all twenty. Both conditions already existed; neither had a gallery.

**The progress-dot strip in these headers is unreliable — do not order pages by it.** Across the
twenty pages the dot count is 10, 11 or 13 where it should always be 10, and the filled dot sits
at the wrong index on hepatitis 3–6 and appendicitis 5–6. Appendicitis page 6 is the clearest
case: an 11-dot strip with the *last* dot filled, on a page whose text reads "IMAGE 6 OF 10". An
automated page-order check therefore cannot use the dots, which is worth knowing because they
look like exactly the machine-readable cross-check you would want. Cosmetic only — the viewer
draws its own position indicator — but flagged for a future artwork revision.

All twenty arrived with the **wrong logo** (detached "℞ Rounds / CODEX", thin outline circle).
`fix_page_logo.py` replaced it, run **once per complete set** so `placement()` derives one size
per gallery (249×71 hepatitis, 242×69 appendicitis). Running it over a partial set and again
over the remainder would give the two halves different sizes and the header would jump while
swiping — which is the whole reason that function measures the set rather than each page.

Built to current convention: `base:""`, native 1024×1536 q88 pages in `assets/<id>/`, 320 px q82
thumbs in the shared flat `gthumbs/`, compact download PDF beside the pages, both ids in `real`.

**Content note for the physician:** several pages overlap heavily. Hepatitis 8 ("Management &
Treatment"), 9 ("Treatment & Procedures") and 10 ("Clinical Pearls") repeat the same Antiviral
Therapy Overview table and Chronic HBV/HCV management blocks almost verbatim; 9 and 10 are near
duplicates in layout. Appendicitis 5 ("Physical Examination") and 6 ("Clinical Evaluation")
both work through McBurney/Rovsing/psoas/obturator/rebound. Shipped as delivered — dropping or
merging pages is a content call, not a build one.

### 11. PDF button, deep search, gallery links, spaced review (`8f41750`)
Four of five recommendations from the review of 2026-07-28. **Offline gallery caching was
deliberately deferred** to the App Store submission pass at the user's direction.

**PDF button.** Shipped as `onclick="toast('Downloads the gallery PDF')"` — announcing the thing
it wasn't doing — while all 44 galleries had a correct PDF on disk and a `pdf` path in
`galleries.json`. Nothing was missing but the wiring. The id comes from `galHTML`'s argument,
**not the global `GID`**: `GID` is assigned only by `openViewer`, so on a gallery whose viewer
you haven't opened it's `null`, and the first attempt reported "no PDF for this gallery yet".
Caught only because the test waits for an actual download event instead of just clicking.

**Deep search.** Was `d.name.toLowerCase().includes(term)` and nothing else: "chest pain" → 0
results while appearing in 31 conditions, "jaundice" → 0 while appearing in 8. Now indexes
tagline + nine body fields + 440 gallery page titles. **Markup must be stripped** — body text is
authored with `<b>`, so a raw index makes "b" match everything and hides real phrases
(`<b>jaundice,</b> dark urine` has no substring "jaundice, dark urine"). Ranked name → tagline
→ gallery page → body, rendered **flat while searching** because category grouping fights
relevance, with a per-card match line since 37 unexplained results reads as a bug.

**Gallery links `/g/<id>`.** Third one-segment route; `RC_ROOT` is now `/^\/(c|s|g)\//`. A route
that regex doesn't know becomes a `<base>` folder and every `content/*.json` 404s — the trap
`/s/` hit for real. Inbound links seed `library → detail → gallery` so Back works.

**Spaced review.** `RC_REVIEW` in `rc.review.v1`; Leitner boxes over SM-2 because a box number
is inspectable when a schedule looks wrong and an ease factor isn't. **Bookmarks are enrolment**
— the star already meant "I'm studying this", and a separate "add to review" would have split
that meaning and left the star inert. Un-bookmark drops from the queue, keeps the schedule.
**Dates are local `YYYY-MM-DD` compared as strings**: ms arithmetic on a 24-hour day gets DST
wrong twice a year and surfaces items a day early. Grade buttons show their own intervals —
hiding the schedule makes the choice arbitrary. "Again" re-queues at the session's END, because
an immediate re-show tests recognition rather than recall.

Still open from that review: **quizzes** (9 of 181 conditions — the user is writing these),
**offline galleries**, and the strategic one — gallery page content lives only as pixels, which
caps search, quiz generation and accessibility at once.

### 12. IBD, Diverticulitis and Bowel Obstruction galleries (`0e6580b`) — 47 total
Three complete Gastroenterology sets. IBD completes the half-set staged the day before;
Diverticulitis and Bowel Obstruction arrived whole. All three conditions already existed.

**30 uploads, 25 unique images** — Diverticulitis pages 6–10 were each sent twice. Deduplicated
by content hash *before* reading any of them, so the same page could not be filed under two
numbers. Worth doing as a first step on any large batch: the duplicates had different upload
prefixes and were indistinguishable by name.

**Resolution.** Seven pages arrived at 1536×2304 and one at 1023×1537; all normalised to
1024×1536 per the standard. `fix_page_logo.py` now errors on a mixed set rather than silently
resampling — that guard exists because the old hard-coded `SIZE` would have thrown away the
larger pages' detail without a word.

**No logo pass was run, deliberately.** Every page already carries the canonical mark. Running
the erase-and-redraw on correct artwork is surgery for no gain, and that pass has a history of
over-reaching (it clipped the frame corner on nine pages the day before). Pages were resized
where needed and encoded at q88; nothing else was touched.

**Page format**: the new `<CONDITION>-MODULE-00N` footer with no IMAGE TITLE field is now the
norm across all three sets. Titles come from the subtitle line under the main heading.

**Two artwork typos, since corrected in `99d1dc6`** — see the technique note below.
- IBD page 9 subtitle read "Crohnn's disease" — doubled n. **Fixed.**
- Diverticulitis page 5 labelled the severity scale "(AMBROSMEITT)"; it is the **Ambrosetti**
  classification. **Fixed.**
- IBD progress dots show 8 on pages 1–2 and 10 on pages 3–10; several Bowel Obstruction pages
  show 11–12. Cosmetic only, and the header text is right everywhere — but see the standing
  note that the dot strip must never be used to order pages.
- IBD page 1 is © 2025 where pages 2–10 are © 2026.


### 13. Fixing typos baked into artwork (`99d1dc6`)
Two text errors lived in the page images, not in any JSON, so they could only be fixed in
pixels. **Both were repaired by moving the page's own glyphs — nothing was typeset.** That is
the technique worth reusing: re-rendering text means matching the font, weight, colour, tracking
and glow, and a near-miss on any of them is more conspicuous than the typo. Rearranging existing
glyphs matches by construction.

**"Crohnn's" → "Crohn's"** (IBD p9). The two `n` glyphs are adjacent and identical — mean
difference of 10 levels, which is worth asserting before cutting. One advance (22px: glyph plus
its letterspacing) was removed and the line re-composited around the gap, left half shifted
right 11px and right half left 11px, so the centred line stays centred on 773.0.

**"(AMBROSMEITT)" → "(AMBROSETTI)"** (Diverticulitis p5). The happy accident: `MEITT` contains
exactly the letters `ETTI` needs. Drop the `M`, move the `I` behind the two `T`s, copying each
block with its native trailing letterspacing. Word narrows by the M's 13px advance, re-centred
on 887.

**Do the surgery on the staged source PNG, before the downscale.** Editing the shipped
1024×1536 JPEG would put the correction through a second lossy encode and work at two-thirds the
pixels to align against. Then rebuild the affected thumbnail *and* the gallery PDF — both derive
from the page and neither updates itself.

Method that made this tractable: segment the line into glyph runs by column gaps, print each run
with its width and advance, and map runs to letters before touching anything. The run list is
also how you catch merged glyphs — `TT` came through as one 17px run, which would have wrecked a
naive index-based edit.

### 14. Eight GI quizzes (`c96305b`) — 9 → 17 quizzes, 80 new questions
Appendicitis, Viral Hepatitis, Diverticulitis, Bowel Obstruction, Peptic Ulcer Disease,
Cirrhosis, Acute Pancreatitis, IBD. All eight already had condition pages; five now have a
gallery too, so quiz and illustrations sit together. Source PDFs and the transcription live in
`quizzes-staging/`.

**Faithful transcription.** Stems, options, answers and explanations exactly as delivered. IBD
is the only quiz with `why[]` and `img[]` — its PDF was the only one supplying per-option
rationales and gallery references. Nothing was authored: rationales, pearls and image links are
physician content.

**The one dangerous field is `correct`.** It is a 0-based index; every source PDF states the
answer as a letter. An off-by-one converts a right answer into a wrong one and *nothing
downstream can detect it* — the quiz still runs, still scores, still looks correct. So the
batch carries the printed letters in a sibling `-answers.json` and `merge_quizzes.js` asserts
`ch[correct]` is the option each letter names. **Always pass `--answers`.**

**One stem reworded.** Bowel Obstruction Q6 read "A cecal diameter greater than approximately:"
— no predicate, so it does not parse as a question. Now "Perforation risk rises once cecal
diameter exceeds approximately:". Same answer, same explanation, the meaning its options
already implied.

**Engine behaviour worth knowing** (a test was written against the wrong assumption first):
`exp` renders only on a **correct** answer. A wrong pick shows `why[qsel]`, or the generic
"That choice is not correct — try again", and the user retries. So a quiz without `why[]`
withholds its explanation until the learner gets there — which is a reasonable design, but it
means the seven quizzes without rationales give less feedback on a miss than IBD does.

**Still open:** per-option rationales for the seven non-IBD quizzes would make wrong answers
teach rather than just retry. That is clinical writing, not transcription.

### 15. Seven endocrine/pulmonary quizzes (`6ffdbee`) — 17 → 24 quizzes
OSA, Pleural Effusion, Hyperparathyroidism, Diabetes Insipidus, Metabolic Syndrome, HHS, SIADH.
All seven already had a condition page *and* a gallery. Batch in
`quizzes-staging/endo-batch-2026-07-29.json`.

**Diabetes Insipidus** carries per-option rationales (its PDF supplies them) and **OSA** carries
a Reference Image per question, so all ten link to their gallery page. The other five are stems,
options, answers and explanations only — as delivered.

#### Adrenal Insufficiency was NOT shipped
Its PDF has the literal string **"Incorrect option"** for options B–E on all ten questions. There
is only ever one real choice, so the quiz cannot be got wrong. Writing four plausible distractors
per question is clinical authoring, not transcription. **Waiting on the physician.**

#### Answer-position skew across the whole bank
Worth knowing before adding more. Correct-answer distribution over all 24 quizzes (240 questions):

- **`hyperparathyroid` is all A — 10 of 10.** Transcribed correctly; the source really is all-A.
  But it can be scored 10/10 by always tapping the first option. Flagged rather than reordered,
  because option order is the physician's content. A reshuffle is mechanical if wanted.
- Nine quizzes sit at 70–80% one letter, including `chf`, `dvt` and `aortic-dissection` which
  shipped long before this batch — so this is a house pattern, not a new-batch problem.
- **Option E is correct only 3 times in 240 questions.** A learner who notices never picks E.

None of this is a bug and none of it is transcription error; it is quiz design, and it belongs
to whoever writes the items. Recorded so the next batch can be built with it in mind.

### 16. Every condition has a quiz (`7f75d07`) — 181/181, 1,820 questions
Closed the last 44 gaps with nine agents (fluids/electrolytes, toxicology, oncology, women's
health, failure-to-thrive). Bank: **181 quizzes, 1,820 questions**, 1,660 with per-option
rationales, 310 with gallery references. 24 quizzes are transcribed from the physician's PDFs;
157 were authored from each condition's own module text.

**Answer positions are flat at 20% each for A/B/C/D/E bank-wide.** They were not. Option E was
correct in 3 of 240 transcribed questions — about 1% — which teaches a student to stop reading a
fifth of every question, and `hyperparathyroid` was all-A. Both fixed by rotation (same options,
same relative order, different starting point) with `why[]` and `correct` moved in lockstep;
1,376 questions were cross-checked against a pre-rotation copy for identical answer text, option
set, rationale pairing, stem and explanation.

**The lesson worth keeping is that the first randomisation fix was wrong.** Spreading answers
evenly by round-robin produced a perfect 2/2/2/2/2 per quiz *and* the identical sequence
A B C D E A B C D E in every one, so question 1's answer was A app-wide. Even is not random — it
is a rule, and a learnable one. The balancer now shuffles from a per-quiz seed.

**Also worth keeping:** rewriting a `ch[]` array to even out option lengths reorders the options.
Not re-deriving `correct` at the same moment marks a distractor as the right answer, and the quiz
still runs, still scores and still looks correct — seven questions were wrong that way before a
check existed for it. Two agents independently solved it by building each question from the
answer's TEXT plus an option-text→rationale map, deriving the index from the text. That pattern
is now in the brief.

Verified by driving every quiz in the app: 1,820/1,820 grade the right answer correct,
1,656/1,656 eligible questions show that option's own rationale on a wrong pick, zero errors.

**Still open — the one that matters most:** no independent medical re-read. Every item was
checked by the agent that wrote it. Structural QA, source-traceability and app verification all
pass; a second clinician-level pass by non-authors does not exist yet.

---

## Clinical Calculators — DEPLOYED 2026-07-31 (`rounds-codex-app` `e56e010`)

Ten calculators live at `/x/`, reached from the **fifth nav tab**, which is now **Calculators**
(calculator icon over the label). It replaces the **Ask Rounds Codex** tab, at the user's request.

**Ask Rounds Codex is not gone.** It still sits at the bottom of every condition page, and that
block's `modAsk()` calls `go('ask')`, so the full Ask view keeps a way in. Verified by typing a
question on the Hypertension page and asserting the Ask view opens and renders.

Shipped: BMI/BSA (Mosteller), MAP, Wells DVT, Wells PE, PERC, CHA2DS2-VASc, HAS-BLED, CURB-65,
qSOFA, weight-based dosage practice. Each carries its formula, source citation, interpretation
bands and the ways it is commonly misused.

**Two bugs in the page the nav work exposed**, both invisible to a 0-page-errors run:

- The header used `.hd`, `.back` and `.h1` — none of which exist in the app — and `.pad`, which is
  bottom padding only. The page would have rendered flush against both screen edges with an
  unstyled back button. Now `res-wrap` + the `res-crumb` pattern Clinical Updates uses.
- The back arrow called `back()`, which from a nav-bar root has nothing to pop. Now `navBack()`,
  the helper the app already defines for exactly this.

Nav label measured at 375/390/430px: one line at all three, against three lines at 375 and 390 for
the old Ask tab. "OR / Peri-op" wrapping at the two narrow widths is pre-existing — confirmed by
measuring the live build side by side rather than assuming.

Copy normalised to US spelling (20 changes), with `Thromb Haemost` / `J Thromb Haemost` held back
as real journal titles.

Verified before and after the deploy, on a tree confirmed byte-identical to what was pushed:
38 drive checks, `audit_app_e2e.js` 0 failures / 0 warnings, `verify_sw.js` all passed, font
coverage clean, 0 page errors, no failed requests beyond `/.netlify/functions/ask` (Netlify-only).
`sw.js` bumped to `rounds-codex-v12` with `content/calculators.json` in `CORE`.

**Open — the physician gate.** The formulas, bands, citations and clinical framing have had no
independent medical review. That is what this deploy is for.

---

## SHIPPED 2026-08-02 — four deploys, all physician-confirmed live

The doc had drifted: nothing from this session was recorded until now. Four separate deploys
landed, each verified headless against a tree confirmed byte-identical to what was pushed.

### 1. Eleven galleries (cache v40)

myasthenia, icp, sci, migraine, iron-anemia, b12-anemia, sickle-cell, leukemia, lymphoma,
thrombocytopenia, dic. **Neurology 12/12 and Heme & Onc 7/7 complete; 74 of 181 conditions now
have a gallery.** Page order read off the `IMAGE n OF 10` header strip, not filenames — every
batch so far has arrived shuffled.

All 110 pages carry the header-dot defect. It is cosmetic and shipped for that reason, but it is
on every page: see `galleries-staging/DOTS-defect-for-production.md` and the eleven contact
sheets in `DOTS-evidence/`. **Do not attempt to repaint them** — that was tried on 2026-07-31 and
the tool was deleted; the document explains why at length.

### 2. Vascular Surgery resident content + clinical updates (v41, v42)

50 procedures replacing the 60 topics (the physician's call), taking `RES_DATA` to 1418 and making
**all 25 specialties active for the first time — zero inactive cards**.

Clinical Updates now covers 25 of 25 specialties, **470 entries**. `vasc` shipped 2025=8, 2026=7
out of 20 submitted: two were removed on QA grounds (wrong specialty, duplicate across years), one
was rejected as aspirational rather than corrected, and two were never reached. Every shipped
entry was citation-checked first; nine needed correction. Full record in
`guidelines-staging/vasc-guidelines-CORRECTIONS.md`, summary regenerated into `CORRECTIONS-all.md`.

**Seven audio recordings** added over the same period (afib re-recorded, hypertension, aortic
stenosis, infective endocarditis, acute pericarditis, cardiomyopathy, PAD). `add_audio_recording.js`
was patched: `--replace` overwrote the same path, defeating its own immutable-cache guard, so it
now allocates `<id>-2.mp3` rather than reusing a URL the CDN has been told to cache for a year.

### 3. Resident button label (v43)

`23 specialties · Top 50 topics each` → `25 specialties · 50-60 topics each`. Both halves were
stale. Verified against the destination, not the data file alone: the picker renders 25 rows and
the real per-specialty range is 50 to 60 (nine at 50, `nsg` at 58, fifteen at 60).

### 4. Share button on the Image Galleries index (v44)

Bare `/g/` is now the index's own URL, beside `/g/<id>` for one gallery — the seventh one-segment
route, and the same shape as `/x/` beside `/x/<id>`. Applied by
`scripts/add_galleries_index_share.js`, seven asserted surgeries, refuses to run twice.

The `RC_ROOT` regex needed **no** change: it matches the letter plus a slash rather than
letter-plus-id, so `/g/` was already covered. A genuinely new letter still would.

The button reuses `.g-share` from a single gallery's header rather than introducing a second share
style two taps away. `aboutHead()` gained an optional third argument; About, Terms and Privacy
pass two and are unaffected, asserted in the test.

The share text quotes the **unfiltered** counts on purpose — the index has a search box and the
link carries no term, so a filtered count would promise the recipient something they would not
see. Verified with the list filtered to one gallery: the shared text still reads 74 / 740.

### Confirmation note

The Netlify connector dropped mid-session along with Higgsfield, Supabase and Drive
(`connected:true, enabledInChat:false`), so the last deploy could not be confirmed through it.
What was provable from the container: `origin/main` byte-identical to local, and `sw.js`,
`version.txt` and the patched `index.html` read straight out of `git show origin/main:<path>`.
The physician confirmed the live behaviour from their own browser. **That is the reliable
fallback — never let a deploy's confirmation depend on the connector being up.**

### Still open

- **The physician gate.** 1,820 quiz questions, 50 vascular procedures, 60 ID resident entries,
  10 calculators and 231 illustrations have had no independent medical review.
- **Production re-render:** 110 gallery pages (header dots) + 3 artwork typos.
- **Two vascular guideline entries unverified:** 2025 #10 (palliative-aligned vascular care),
  2026 #5 (off-the-shelf F/BEVAR). Neither is shipped.
- **Higgsfield:** 190 harvested image URLs await a desktop download via
  `tools/download-rounds-codex-images.command`; 8 corrected prompts to re-fire (16 credits).
- **Netlify failed-deploy email** is still not enabled — a UI toggle only the physician can set.
- Galleries 74/181. Biggest gaps: Oncology 14, Toxicology 9, then Peds / Ophtho / Derm /
  Women's Health at 8 each.
- Audio 9/181, all Cardiac. Four Cardiac left: `dvt`, `aortic-dissection`, `cardiac-arrest`,
  `hyperlipidemia`.

---

## v66 — Psychiatry complete: `withdrawal`, `delirium`, `suicide` (2026-08-04, `1db88d6`)

Three galleries in one push, 30 pages. **Psychiatry is 7 of 7** and the app is at **93 galleries /
930 pages**. Ninth complete category, after Cardiac, Endocrine, GI, Heme & Onc, ID, Neurology,
Renal & GU and Respiratory.

| id | condition | ICD-10 |
|---|---|---|
| `withdrawal` | Alcohol & Substance Withdrawal | F10.239 |
| `delirium` | Delirium | F05 |
| `suicide` | Suicide Risk Assessment | R45.851 |

`withdrawal` arrived as two halves the same day; the other two arrived whole in a 25-file batch.
All 25 distinct, no re-sends, every footer status cell clean.

Verified against the built tree served through `netlifysim.js`: 30 thumbnails decode, all three
viewers open a full 1024x1536 page, `verify_gallery_chain` passes at chain length 93 and wraps both
ways, `verify_gallery_gestures` passes, font audit clean, `verify_sw` unchanged. Zero page errors.

**One display title was overridden rather than taken from the footer** — the only time this has been
done. `suicide` page 6's footer IMAGE TITLE reads "**Clinicial** Presentation"; the page's own
headline band spells it correctly, so the band settled it. The artwork still needs the re-render.

Artwork faults are in `galleries-staging/DOTS-defect-for-production.md` with evidence crops, and the
actionable version in `ARTWORK-CORRECTIONS.md`. Three are worth naming here:

- **`delirium` pages 6, 7, 8 and 9 all fill the same progress dot** — four consecutive pages with an
  identical indicator, the worst instance so far. Its dot *count* is correct on all ten pages, which
  is the first time that has happened and proves the count and index faults are independent.
- **`suicide` page 4 reads "RISK IS DYNAMIC AND MODIFVABLE"** in large red display type.
- **Footer CATEGORY "Pathophysiology" on `suicide` pages 4–7.** `gout`, `withdrawal` and `delirium`
  each have it on page 4 alone. Four galleries now, one of them four pages: a template default that
  is not being overwritten, and the most reproducible fault in the log.

### A regression that was NOT ours

`verify_gallery_gestures` failed on `swipe left` and `swipe chaining` against `origin/main` and
passed against the pre-`ca2b024` tree. The cause was the **Supabase login wall covering the viewport
in an unauthenticated headless context**, not a swipe bug — the overlay ate the touch. Fixed in the
harness by `scripts/rc_test_auth.js`, which seeds `rc.app.session.v1` before navigation; both
gallery suites call it and any new headless test must.

While tracing that, a real defect surfaced: **the login wall's div is `id="rc-gate"`, the id the
first-run medical disclaimer already used**, so `rcTermsGate()`'s duplicate guard fires every visit
and **the disclaimer never appears**. Measured both ways; renaming the wall's id restores it. Not
applied — the rename could not be tested against a real Supabase sign-in from a container, and
guessing wrong locks the physician out. Written up with the exact fix in
`LOGIN-WALL-id-collision.md`.

### Still open after this push

- **Galleries 93/181.** Eight conditions from four more complete categories: `osteoarthritis` (MSK &
  Rheum → 7/7); `shock`, `acute-abdomen`, `peds-fever-sepsis` (Emergency & Surgical → 3/3);
  `pressure-injury`, `burns`, `wound-care`, `anaphylaxis` (Derm & Wounds → 4/4). Biggest remaining
  gaps: Oncology 14, Fluids & Electrolytes 12, Toxicology 9.
- **The disclaimer gate is dead on the live site** — see above. Highest-priority open item, because
  it is the App Store Guideline 1.4.1 answer that `app-store-plan.md` relies on.


---

## v67 — MSK & Rheum complete: `osteoarthritis`, `preeclampsia` (2026-08-05, `0828a75`)

Twenty pages, two galleries. **MSK & Rheum is 7 of 7** — the tenth complete category — and
**OB & Peds opens at 1 of 6**. The app is at **95 galleries / 950 pages**.

| id | condition | ICD-10 | note |
|---|---|---|---|
| `osteoarthritis` | Osteoarthritis | M19.90 | 1–5 in the morning, 6–10 the same evening |
| `preeclampsia` | Preeclampsia & Eclampsia | O14.90 | all ten in one batch |

Verified through `netlifysim.js`: 20 thumbnails decode, both viewers open a full 1024×1536 page,
`verify_gallery_chain` passes at chain length 95 and wraps both ways, `verify_gallery_gestures`
passes, font audit clean. Zero page errors.

### The dot fault finally has a location

`delirium` (v66) and `preeclampsia` (v67) have the **identical failure signature** — every page
correct except 7, 8 and 9, with pages 7 and 8 filling the same dot in both. `osteoarthritis` is the
same shape with more noise: 7, 8 and 9 all fill dot 8, and its count jumps from 10 to 11 at exactly
page 7. Three galleries pointing at the same three pages is the first actionable lead in the whole
defect log, and it went to production as the place to look first.

`preeclampsia` is also the cleanest delivery received: seven of ten dots correct, sourcing
consistent and correctly attributed on all ten pages (ACOG Practice Bulletin No. 222), no size
drift, no spelling errors, no duplicate titles.

### A correction to what v66's notes claimed

When only `osteoarthritis` pages 1–5 were in hand, the notes recorded "the count is correct on all
five" and concluded the count bug was fixed and only the index remained. Pages 6–10 then arrived at
**eleven** dots. **A half gallery cannot settle a per-gallery question.** Corrected in
`ARTWORK-CORRECTIONS.md`.

### One for the physician, not for production

`osteoarthritis` pages 1–5 cite *ACR Clinical Practice Guideline (2019)* and pages 6–10 cite
*ACR Appropriateness Criteria (2021)*. Those are two different colleges — **Rheumatology** and
**Radiology**. Imaging-appropriateness criteria are right on page 6 (Diagnostic Imaging) and wrong
on page 9 (**Treatment & Management**), which should carry the rheumatology guideline the first
half uses. Shipped as delivered, flagged.

### Still open after this push

- **Galleries 95/181.** Seven conditions from three more complete categories: `shock`,
  `acute-abdomen`, `peds-fever-sepsis` (Emergency & Surgical → 3/3); `pressure-injury`, `burns`,
  `wound-care`, `anaphylaxis` (Derm & Wounds → 4/4). Biggest remaining gaps: Oncology 14, Fluids &
  Electrolytes 12, Toxicology 9.
- **Which footer template and which shield are standard** — two galleries in one batch disagree.

---

## v69 — **100 GALLERIES, 1,000 PAGES** (2026-08-06, `3be1034`)

`croup` is the 100th gallery and the 1,000th illustration page. **OB & Peds is complete at 6 of 6**
— the eleventh complete category, and the fifth completed in two days.

Shipped across v68 and v69, all OB & Peds: `gdm`, `pph`, `labor`, `bronchiolitis`, `croup`.

| | |
|---|---:|
| galleries | **100** of 181 conditions |
| illustration pages | **1,000** |
| complete categories | **11** — Cardiac 13, Endocrine 13, GI 12, Heme & Onc 7, ID 6, MSK & Rheum 7, Neurology 12, OB & Peds 6, Psychiatry 7, Renal & GU 7, Respiratory 10 |

Verified at 100: chain length 100 wrapping both ways, gestures pass, font audit clean, `verify_sw`
passes, zero page errors.

### The one that nearly went wrong

The 45-file batch on 2026-08-05 looked like five complete galleries. Ten pages carried an
`OB & PEDS` header — **seven were croup and three were asthma** (J45.0, Pulmonology, GINA 2024,
`Asthma` on the footer condition line). A page count would have shipped three asthma pages inside
croup. The specialty label was identical on all ten, so it was not the tell; the ICD-10, the source
line and the footer condition name were.

The re-sent croup 7–9 were therefore **checked rather than counted** before building — J05.0, croup
sources, and md5-distinct from the strays. That check is now the standard for any re-send.

### Still open after the milestone

- **81 conditions without a gallery.** Biggest gaps: Oncology 14, Fluids & Electrolytes 12,
  Toxicology 9, Dermatology 8, Ophthalmology 8, Pediatrics 8, Women's Health 8.
  Nearest complete categories: **Emergency & Surgical** needs 3 (`shock`, `acute-abdomen`,
  `peds-fever-sepsis`), **Derm & Wounds** needs 4.
- **`croup`'s dot rows are the worst set in weeks** — cumulative fill from page 3, count changing
  from nine to ten mid-gallery, and page 10 showing nine of ten lit. Best single example to send
  production; see `DOTS-defect-for-production.md`.
- **`labor` pages 9 and 10 are indistinguishable** on both band and footer, and page 10 is missing
  the Clinical Pearl page every other gallery ends with.

## v71 — Hip Fracture and Low Back Pain (2026-08-08)

Two new MSK & Rheum conditions, taking the library to **183 conditions** and holding the
183/183 quiz invariant at **1,840 questions**. `content/conditions.json` and
`content/quizzes.json` only; `sw.js` `CACHE` → `v71`; no new content file, so `CORE` unchanged.

Deployed: commit `8f00a48`, Netlify `ready` at 12:29:20Z, 31s build, **4 files uploaded** —
which is exactly the four changed, so the upload count is itself a check that nothing else
travelled. `deploy_source: "api"` again with `manual_deploy: false` and a matching `commit_ref`,
i.e. a genuine git build (see the note in CLAUDE.md before treating that label as a problem).

**Placement, not appending.** Swipe reads `fracture → hip-fracture → osteoporosis` and
`osteoarthritis → back-pain → ra`. Built with the new `scripts/insert_conditions.js`, which
requires an `--after` target rather than defaulting to the end of the array.

**Both are `verified:false`** — RC VERIFIED badge off, awaiting the physician's read, same as
`metabolic-syndrome`. Three conditions now sit in that state.

Two process findings worth carrying forward:

- **`content/conditions.json` ships minified.** The first (ad-hoc) insertion re-emitted it
  pretty-printed: +124 kB of whitespace on a file fetched at boot, and a 23,217-line diff
  instead of one line. Caught by `git diff --numstat`, not by any app-level check.
- **A second QA pass on already-verified content found four sourcing errors**, none of which
  the structural checks could see: an overstated mortality range, a trial result quoted without
  saying it came from the safety analysis, guideline criteria whose exclusion had been removed by
  a later update, and a chapter contradicting the first recommendation of the guideline it cites.
  All four were in prose that read as authoritative. The lesson is the same one the guidelines
  work taught: verifying that a source exists is not verifying that it says what the entry claims.

## v72 — the gallery PDF download button (2026-08-08)

Reported from an iPhone: tapping download in the gallery viewer showed a toast and did nothing.
Two defects, and the second is why fixing the first alone would not have satisfied the report.

1. **The viewer's download button was a placeholder** — `toast('Downloads the gallery PDF')`,
   which toasts *a description of what it would do*. `rcGalleryPDF()` had existed and worked the
   whole time on the gallery-page button below the grid; the viewer got a decorative copy.
2. **`rcGalleryPDF` had no `target='_blank'`.** On iOS Safari often ignores `download` and
   navigates to the file, in the app's own tab. The user expected a *share sheet*, and a throwaway
   tab is where iOS shows the PDF together with one — which is exactly what the condition-page PDF
   export already does, and why it carries a comment about it. The accommodation now lives inside
   `rcGalleryPDF`, so both call sites get it.

**Two lessons, both about measurement rather than the fix.**

- **A stub whose entire behaviour is a toast is indistinguishable from a handler that toasts and
  then fails.** Any test asserting "a toast appeared" passes on the broken build.
  `scripts/verify_gallery_pdf.js` intercepts `HTMLAnchorElement.click` and inspects the anchor —
  href, download name, target. Against the pre-fix file it fails twice and names both defects.
- **Run the control before believing a measurement.** A PDF navigation measured through the live
  worker came back as 345 bytes labelled `application/pdf`, which read as service-worker
  corruption and was almost reported as one. A PDF navigation is a *download* in headless
  Chromium: the same navigation with no worker registered returns the same 345 bytes. Read through
  `fetch()` inside the page instead — the PDF is byte-exact at 1,937,012 bytes.

**Deliberately not changed:** the worker's routing. `target='_blank'` does move the PDF from the
asset branch to the navigate branch, whose offline fallback answers with the app's HTML shell, so
a failed read would render the app in a tab opened for a PDF. That is reasoning, not a
reproduction, and `sw.js` is the wrong file to change on a hunch. Noted in CLAUDE.md for whoever
gets a reproduction.

Also worth knowing: **all 100 gallery PDFs are on disk, 150 MB total**, largest `endocarditis` at
4.89 MB. None are in `sw.js` `CORE`.

## v73 — the gallery PDF shares as a file (2026-08-08)

Follow-up to v72, from the same iPhone session: the share panel had no "Save to Files".

**It could not have.** That panel was the header's green button — `rcShareGallery`, a *link*
share. iOS offers Save to Files only when the payload carries a **File**. The sheet said so:
Safari compass icon, site as subtitle, "Add to Reading List". That is the second time in one
session a working control was reported as broken because the sheet did not carry what was
expected — **read the sheet before suspecting the handler.**

The PDF button now shares the PDF as a File, which is the "1 Link and 1 Document" sheet the
physician had already seen from the condition-page export. Three branches, each tested:

| branch | behaviour |
|---|---|
| no file-share support | opens the v72 tab, never fetches |
| file share available | shares a File, real bytes, named for the gallery |
| sheet dismissed | nothing — `AbortError` is a decision, not a failure |
| share refused | falls back to the v72 tab |

The fetch starts on **pointerdown**, because `navigator.share` has to be reached inside the tap's
user activation and awaiting 2–5 MB is what breaks that. It only fires with a finger on the button.

**The header's link share is unchanged** and should stay that way — two controls, two payloads.

**Unverified: iOS.** This container has no WebKit and no device, so the positive branches were
driven with `canShare`/`share` stubbed. Whether Safari accepts a share after an awaited fetch is
the physician's test — which is why a refusal lands on the behaviour v72 already proved works.

## v74 — the gallery header share button removed (2026-08-08)

Physician's call once the PDF button raised a real file sheet: *"It worked with the new button. We
can now get rid of the small green share button upper right corner."*

**That also closes the question v73 left open: `navigator.share({files})` works on iOS Safari after
an awaited fetch**, with the fetch warmed on `pointerdown`. The activation window is survivable for
a multi-megabyte file — worth knowing before anyone designs around the gesture rule again.

**What removing it costs.** `rcShareGallery` had exactly one call site, so there is no longer a way
to produce a `/g/<id>` link from inside the app. Raised before doing it, not after. The route is
untouched and independent — a shared link still opens, verified — and `rcSyncURL` still shows
`/g/<id>` while a gallery is open, so the link is copyable from the address bar.

**Three things deliberately left alone**, each of which a careless grep would have taken out:

- the identical-looking button on the gallery **index** (`/g/`), which is `rcShareGalleries` — same
  CSS class, different control;
- the `.g-share` rule, still used by that index button;
- `rcShareGallery` itself, kept with a comment explaining why, so restoring the button is one line.

Checked and left alone: the "Expert Curated Images" line wraps to two lines at 390 and 430px.
Measured on both builds — identical before and after, so pre-existing.

## v75 — four gallery PDFs rebuilt (2026-08-08)

Reported from an iPhone: the pages inside the downloaded Cardiac Arrest gallery had the old
crosshair logo, while the app itself showed the canonical ℞ lockup.

**The download PDF is a build artifact.** It is generated once when the gallery is built;
`fix_page_logo.py` later repainted the lockup on the page **JPGs** and nothing regenerated the
PDFs. The viewer reads JPGs, the download reads the PDF, and they drifted.

**Four galleries: `aortic-dissection`, `cardiac-arrest`, `dvt`, `pad`.** Two independent signals
agree on that exact set — a per-page logo comparison across all 1,000 pages of all 100 galleries,
and the fact that these four are the only PDFs with **900×1350** pages, a geometry the later
pipeline never used. Rebuilt with `scripts/rebuild_gallery_pdf.py`.

**Three wrong measurements first, each credible.** 91 of 100 (fixed pixel crop against differing
image sizes → compared the wrong region); then 88 (fractional crops, but a 512px PDF page differs
from a 1024px source by blur alone); then 4, from downscaling the source to the PDF's size — except
two of those four had the right logo merely *shifted*, which a plain diff cannot distinguish from
different artwork. The final check minimises over small translations. **Control for size, then
position, then look at it.**

Cost: +3 MB total. Matching the original byte count needs quality ~62, visibly degrading pages this
dense with small labels. **Open decision, not taken here:** standardising all four to the newer
pipeline's 512×768 would save ~6 MB and halve their linear resolution — a product call.

## v76 — the login wall removed, the disclaimer restored (2026-08-08)

Two problems, one cause. `rcTermsGate()` bails out on
`if(document.getElementById('rc-gate')) return;` and the login wall's static markup was
`<div id="rc-gate" class="hidden">`, so the **first-run medical disclaimer was never created**.

**The part that was not in the notes:** the wall was not dormant. Its `hidden` class was stripped at
runtime whenever there was no session, so a first-time visitor got a full-screen Supabase sign-in
form — and **every share link sent to anyone not signed in landed on it.** Found by hit-testing the
viewport centre in a fresh context. A seeded session hid it completely, which is why months of
headless runs never noticed: `#rc-gate-ok` matched nothing and the `if (g)` guard skipped the click
in silence.

v1 was decided to ship with no login, so the wall went — 12.7 kB, self-contained, zero references
from outside, and its one global (`window.rcLogout`) had no callers.

**Safe only because the disclaimer owns its own `#rc-gate` overlay rule** in a later style block. Had
it depended on the wall's inline CSS, the panel would have come back unpositioned. Check which
stylesheet owns a shared id before deleting the other owner.

Verified on fresh contexts: disclaimer appears with zero login inputs, taps land inside it, reading
Terms stays gated, accepting records acceptance and frees the app, a reload does not re-prompt, and
a shared `/c/chf` link gates a new visitor then lands them on the condition.

### Still open

- **Netlify failed-deploy email — cannot be set from here.** The connector's write surface is
  visitor access, forms, project name, env vars and project creation; there is no notification
  operation, and `api.netlify.com` is not reachable from the container. Click-path:
  **Project configuration → Notifications → Deploy notifications → Add notification → Email
  notification → event "Deploy failed"**.
  **And it would not have caught the July outage.** That failure produced *no deploy at all* —
  Netlify had lost GitHub access — so there was no failed build to notify about. Only the one
  manually triggered build would have alerted. Detecting "no deploy ran" needs a check on
  `/version.txt`, not a failed-deploy hook.

---

## v79 — `/version.txt` no-cache + the febrile-neutropenia pearl (2026-08-08, deployed)

Small on purpose. The point was to prove a deploy can be shipped and confirmed with the Netlify
connector unavailable, on a change where nothing is at risk if the answer is no.

Three files, 8 insertions / 2 changes:

- **`_headers`** — `/version.txt` now says `Cache-Control: no-cache`. It is the file a deploy is
  verified with, and it had been inheriting a Netlify default that cannot be tested from inside the
  container. The service worker already routed it network-first, so this hardens the HTTP layer
  rather than fixing a reproduced break.
- **`content/conditions.json`** — febrile-neutropenia's antifungal-escalation pearl now reads
  **4-7 days**, matching the four other fields in that module which all already said so. Found by
  `audit_module_quiz_gaps.py` C3 and approved by the physician. `git diff --numstat` was 1/1, so the
  minified format survived.
- **`sw.js`** — `CACHE` bumped to `rounds-codex-v79`, as every release does.

### The verification procedure, which is the actual deliverable

Netlify's connector read `connected:true, enabledInChat:false` for this entire session — three
retoggles by the physician did not change it. So the deploy was confirmed without it:

1. **Before pushing**, against the shipped bytes: `verify_sw.js` all checks pass; headless boot
   gives 183 conditions / 183 quizzes / 100 galleries / 300 drugs, first-run disclaimer present,
   the edited pearl rendering with the new wording and not the old, `/version.txt` served over
   HTTP, **zero page errors**.
2. **After pushing**, straight out of `git show origin/main:<path>` — version.txt, `sw.js` `CACHE`,
   the `_headers` block and the edited content field — so what was checked is what Netlify builds,
   not what anyone hoped it would.
3. **The physician opened `/version.txt` on an iPhone** and it read
   `2026-08-08T18:34:27Z  v79-VERSION-NO-CACHE-AND-FN-PEARL`.

That is now the standing procedure. The connector was only ever able to *read* deploy status — it
cannot deploy from a cloud session at all (`deploy-site` returns an `npx` command that talks to a
blocked host) — and `/version.txt` reads it more directly.

**One caveat stated because it is invisible:** the `no-cache` header takes effect from v79 onward, so
this particular check still ran under the old default. It protects every future one.

### Also settled here

- **Neither MSK gallery is deployed**, and it was worth measuring rather than asserting: driving the
  deployed build shows Low Back Pain and Hip Fracture with no gallery button, no tiles and no gallery
  section, while **`fracture` (Fractures) has all three**. `back-pain` appears zero times in the live
  `galleries.json`. A reported "back pain gallery" was the Fractures one, whose ten page titles are
  nearly the same set — Overview, Anatomy, Pathophysiology, Clinical Presentation, Physical Exam,
  Imaging, Microscopic Pathology, Pearls. Expect that confusion again; the hip-fracture batch was
  briefly suspected of being a re-send of it for the same reason.
- **Hip Fracture gets its own gallery**, separate from Fractures (physician's call). Both MSK builds
  are rehearsed and blocked only on the twenty JPGs — see `galleries-staging/MSK-BUILD-READY.md`.

## v142 — per-route link-preview cards (2026-09-15)

`/c/dvt` shared to Messages now previews as **Deep Vein Thrombosis** with its own tagline, instead
of the site-wide "Rounds Codex" card v140 gave every route. 394 routes carry their own card:
183 conditions, 21 sections, 102 galleries, 75 resident and guideline-year pages, 10 calculators,
and the three index routes (`/g/`, `/u/`, `/x/`).

**Three files ship:** `netlify/edge-functions/route-previews.js` (generated, 85 kB, never edited by
hand), two sentinel comments inserted into `index.html`, and one line in `netlify.toml`. Built by
`scripts/build_route_previews.js`, guarded by `scripts/verify_route_previews.js`, which is now in
`preflight.sh` under web mode.

### The four decisions worth remembering

- **It is gated on the crawler user-agent, and that is the load-bearing one.** Rewriting HTML at the
  edge means `await res.text()` — buffering the whole body and handing it back decoded. index.html is
  756,093 bytes raw against brotli on the wire, so transforming every request would have bought the
  card at five times the bytes on the one route users actually open. A browser navigation returns
  early and is never touched. The failure direction is safe: an agent not on the list sees the v140
  card, which is what it sees today.
- **`og:url` is set now and v140 was right to omit it.** It is a canonicalisation hint: one
  site-wide value tells the platforms that honour it to collapse `/c/dvt` to the root, and the
  recipient lands in the library. Per-route, it names the shared page — which is the whole point.
- **The swap is between `<!--RC_OG-->` and `<!--/RC_OG-->`.** Missing sentinels mean the function
  returns the response untouched, so deleting them degrades to the v140 card rather than breaking a
  page. **Any new `og:` tag must go INSIDE them** — one placed after the closing sentinel survives
  the swap and, being later in the head, wins. `verify_route_previews.js` checks exactly that.
- **A list description is built to FIT, not to a fixed count.** The first cut took N names and let
  the 200-character clip handle the overflow — which swallowed the list's own "and N more" tail, so
  **48 of the 394 cards claimed fewer items than the page holds.** Caught by a guard in the
  generator, not by reading them. Only a condition's tagline, being a sentence, may be clipped.

### What could not be verified from here, and what proves it instead

Edge functions cannot be executed in this container, so `context.next()` in the guard is a double.
The guard was calibrated by **mutating the shipped function eight ways** and confirming each is
caught — the list is in its header. The one that matters is mutant 3, "every card gets the same
title": it is the only bug that still produces a valid page with valid tags on every route, i.e. the
exact defect this work removes, and a checker that only asked "is there an og:title" would pass it.

**Which user-agent iOS Messages sends is unknown from here** — no iOS, no WebKit. It is documented
as the compound `facebookexternalhit/1.1 Facebot Twitterbot/1.0`, and macOS Messages sends Applebot;
both match. If a real share shows the generic card, the fix is one string in `CRAWLERS`.

After deploy, from a machine that can reach the host:

```
curl -sS -H 'User-Agent: Twitterbot/1.0' https://rounds-codex.netlify.app/c/dvt \
  | grep -o '<meta property="og:title"[^>]*>'
# expect: <meta property="og:title" content="Deep Vein Thrombosis">
# and the same URL with a browser UA must still return the site-wide "Rounds Codex".
```

**Still on the site-wide image.** Every route gets its own words; all 394 share `og-card.jpg`.
Per-gallery card art is a separate job — and `build_og_card.py` records why it is not trivial: the
brand faces are not installed here, so type rendered into a card is the wrong wordmark. A card built
from gallery page 1 with no type would sidestep that.

## v143 — the app icon is the brand's closed ring again (2026-09-16)

Reported by the physician while uploading the Play listing: *"don't see the full circle."* Every
shipped icon carried a **cropped mark** — the ring open on the right, so the emblem read as a "C".
Live since launch, and it survived because a small dark icon is exactly where a missing arc hides.

- **The measurement that made it provable is the bounding box's ASPECT.** A closed ring is square;
  all four web icons measured **0.78**, and the *identical* number across four sizes is what showed
  a single upstream crop propagating rather than four separate mistakes. A check counting bright
  pixels, or testing the centroid, passes all four.
- Two more defects fell out of the same measurement: the mark sat **12–15% off-centre**, and
  `apple-touch-icon.png` had **transparent corners** — iOS composites those onto black and then
  applies its own squircle, so black shows between the two masks.
- Fixed by **generating** all six from `scripts/logo-trim.png` (`scripts/build_app_icons.py`), each
  with the corner treatment its platform wants. **Do not hand-edit an icon** — fix the generator.
- `sw.js` `CACHE` v141 → v143 because the four web icons are in `CORE`. The migration was driven in
  a real browser: install v141, swap `sw.js`, reload → old cache deleted, 21 entries under v143,
  boots offline with 183 conditions and 102 galleries, 0 page errors.
- **iOS still has the cropped icon.** Its store icon comes from the binary, so it is a 1.0.1 build
  item, not a listing edit.

## v144 — per-gallery link-preview card art (2026-09-16)

v142 gave 394 routes their own words; all 394 still shared one image. The **102 `/g/<id>` routes**
now carry a card built from their own pages — 1200×630, four pages at 240×360, dimmed behind the
lockup (`scripts/build_gallery_cards.py`). The other 292 keep the site-wide card, which is right for
them: a condition page's subject is its text, not its plates. **This supersedes the "Still on the
site-wide image" note that closed the v142 section.**

- **The design is `build_og_card.py`'s deliberately**, including *four* pages rather than three. The
  pilot at three was visibly wrong: 3×240+2×26 = 772 of 1200, so the card read as sparse, and worse,
  the lockup landed **on** the middle page and buried it. At four the row is 1038 and the lockup
  falls in the gutter — which is why the site-wide card works.
- **No rendered type**, for that file's other reason: the brand faces are not installed here, so any
  type drawn into a card is the wrong wordmark. The gallery's name is already in `og:title`, set by
  the platform in its own type beside the image.
- **Page choice avoids the known-bad pages** from `galleries-staging/label-qa-worklist.json` — 109
  pages across 92 galleries on the leader-line work order. Where a gallery has fewer than four clean
  pages the flagged ones are used and **named in the output**, so the choice is visible.
- No `CACHE` bump: the cards are not in `CORE` and `index.html` is untouched.
- **Confirmed in production**, which is the thing this container could not do for v142: a crawler UA
  on `/c/dvt` returns `og:title` "Deep Vein Thrombosis" with `og:image` the gallery card; a browser
  UA on the same URL still returns "Rounds Codex".

## v145 — the USMLE module wears the emblem (2026-09-16)

`usmle/assets/logo.png` was the **wordmark only** — no ring, no ECG trace — and
`preview/assets/logo.png` was the same file byte for byte, so a reader going Library → USMLE PREP
watched the brand change on the way in. Found by the v143 brand audit, not by anyone looking at the
page. Generated now by `scripts/build_usmle_logo.py` from the same `logo-trim.png` as everything
else.

- **The conversion is the whole job, and it is not a resize.** The lockup is RGB on a near-black
  ground; the file it replaced is RGBA keyed to transparency, and two things depend on that alpha.
  The page ground is `--bg:#070b12`, *not* the lockup's (0,1,13), so an opaque rectangle sits on the
  header as a faint dark patch. And `.brandimg` carries `drop-shadow(0 0 7px rgba(90,180,240,.35))`,
  cast by the **alpha shape** — opaque corners turn the mark's glow into a glowing box.
- **The floor is measured, and that is why it is not zero.** The four 24px corner patches read
  10–24, so keying at alpha 0 leaves the whole rectangle at ~9% and the drop-shadow draws it. Take
  the floor from the **corner patches, never the whole border** — the ECG trace leaves the frame at
  the bottom edge and reads 255 there.
- **No CSS change, because the geometry was checked rather than assumed.** Emitted at the replaced
  file's height (270) so its vertical intrinsic is unchanged; width follows the lockup's aspect,
  843 → 949. `.brandimg` is `height:52px;width:auto;max-width:260px`, so rendered width goes
  162 → 183px and 120 → 141px against the 190px cap under the 520px media query — inside both.
  Measured in a real browser at 430/390/1024 at DPR 2: 0 page errors, 0 failed requests.
- The guard is `assert_closed_ring`, `build_app_icons.py`'s measurement, run **twice** — on the
  source emblem and again on the output's emblem *after* the alpha key, so a floor set too high is
  on the hook for eating the ring's dimmer arcs. Both read 1.02; the cropped icons read 0.78.
- `usmle/` is not in `CORE`, so a deploy but no `CACHE` bump. `version.txt`'s date is unchanged, so
  `RC_VERSION` stays in step and `stamp_version.js --check` passes 2/2.

## v146 — Level 2 large screens (2026-09-16)

Above **1180px** the nav becomes a left sidebar and the list you came from stays on screen beside
the item you opened — the Mail/Notes pattern, for all five list/item pairs the app has.
`scripts/add_large_screen_l2.js`, guarded by `scripts/verify_large_screen_l2.js`.

It changes how the app is navigated above 1180px, which `large-screen-plan.md` calls "a genuine
product decision, not a polish item", so it was put to the physician as a decision and shipped on
their word rather than slipped in.

- **The router is not rewritten, and that is the headline.** The plan expected the back-stack
  semantics to "have to be decided rather than inherited". They are inherited: `paint()` renders the
  stack top into the right pane and its parent into the left one, so `back()` still pops,
  `rcSyncURL()` still reflects the top, and a shared `/c/<id>` link still seeds the same history.
  **Two panes is a rendering fact, not a routing one.** The twenty-two view branches moved into
  `rcRenderView(s, v, id)` byte for byte.
- **The pairs are the ones `activeRoot` already computes** for the nav highlight: library/detail,
  rx/rxdrug, calc/calcone, res/resspec, resspec/resdetail. A list with nothing selected keeps its
  width and shows a placeholder, rather than jumping back to full width when you deselect.
- **1180 is measured.** The rail is 168px in a 16px gutter, so content must start at x ≥ 200;
  `.app` sits at `(W + 200)/2 − 440`, which clears that from W = 1080 and clears a right gutter
  from 1096. iPad 11″ landscape (1194) and 13″ landscape (1366) are in; **13″ portrait is 1024 and
  stays single-pane**, correctly — 72px a side is a collision, not a sidebar.
- **Three consequences that are not obvious.** Selecting a sibling REPLACES the stack top instead of
  pushing (otherwise Back walks you out through every card you clicked — the same move `swipeTo()`
  has always made). The condition swipe is OFF in two-pane, because its handler is bound to
  `#screen` and `#screen` now holds the list. The detail rail is OFF too: rail + list needs 1208px
  of content, a desktop and not an iPad, so the rail's four blocks fall back into the narrative
  flow, which is where they sit on a phone.
- **Nothing below 1180 moved** — proved by diffing the rendered geometry of 8 views at 390/768/1024
  against an unpatched tree, not by reading the media queries.
- `preflight.sh web` is 14 passed / 0 failed and `preflight.sh ios` is 13 / 0 / 0, so the sidebar
  and the two panes survive the whole native payload chain — the wall removal, the ASK cut, the
  service-worker strip and the safe-area insets.

**Confirmed live.** `/version.txt` is `v146-LARGE-SCREEN-L2`, the served `sw.js` carries
`rounds-codex-v146`, and the served `index.html` is **md5-identical** to what was pushed. The
link-preview edge function still works on the new head — a crawler UA on `/c/dvt` returns
"Deep Vein Thrombosis", a browser UA returns "Rounds Codex" — which is the check worth making,
because the Level 2 stylesheet went *into the head* and a block landing between the `RC_OG`
sentinels would have been swapped away on every crawled route.

**What could NOT be verified from here:** the live origin in a real browser. Chromium in this
container does not trust the agent proxy's CA (`ERR_CERT_AUTHORITY_INVALID`), and the rule is never
to disable TLS verification to get round it. So the browser run — all 35 checks, plus the worker
migration — was against the exact bytes now being served, proved identical by md5, rather than
against the origin itself.

## v147 — the two-pane list is a list, not a masthead (2026-09-16)

One rule on top of v146: in two-pane the library's hero — logo, ECG line, tagline — is hidden in the
**list pane only**. It sat at the top of a pane you now look at all the time rather than scroll past
once, and `detailHTML`'s `.dtop` carries the lockup again 360px to its right.

**Measured both ways, in all three modes.** With the hero: **613px** of chrome above the first card
in nursing and medical, 606 in resident, and **two cards in view**. Without: **467/467/460**, and
**three**. The guard asserts the card count as well as the offset — the offset alone would pass a
rule scoped to the wrong pane, and the card count is the figure a reader actually feels.

The search box and the USMLE PREP / All Image Galleries buttons **stay**: they are navigation, not
furniture, and the sidebar does not carry them, so hiding them would strand two whole sections at
this width. Same reasoning that already hides the duplicate mode toggle — an interactive control
shown twice is worse than a brand mark shown twice, and a brand mark shown twice is still worth one
rule.

**Produced by re-running the patcher from the pre-Level-2 file, not by patching the patched one**,
which is why the diff against v146 is +10/−0 and nothing else. That is the way to change this
layout: `add_large_screen_l2.js` stays the single source of truth.

`CACHE` v146 → v147, migration driven in a real browser. `verify_large_screen_l2.js` is 39 checks,
**23 of which fail on the pre-Level-2 tree**. Confirmed live: `/version.txt` is `v147-LIST-PANE`,
the served `sw.js` carries `rounds-codex-v147`, and `index.html` is md5-identical to what was pushed.

---

**Two measurements worth keeping.** A grid item with an explicit `grid-column` and no `grid-row` is
still auto-PLACED: the first cut put `#screen2` before `#screen` in the DOM, which pushed the list
to row 2 and rendered it 5,224px below the fold while every other assertion passed. And
`position:sticky` with `top:8px` pushes an element whose natural position is *above* 8 down to it,
so the two columns of one grid row did not line up until it became `top:0`.

## v151 — iPhone Duo, and a review button that opens a store (2026-12-01)

**DEPLOYED 2026-12-01**, on the physician's go-ahead: `rounds-codex-app` `c7114d7`. The live site
served v151 **58 seconds** after the push, and `index.html`, `sw.js` and `version.txt` fetched from
it were md5-identical to the tested build (Node's `https` reaches `rounds-codex.netlify.app`
directly today; `curl` goes through the agent proxy and does not). Netlify's current deploy moved
from `6ab1370b…` to `6b0efdbe…`, state `ready`.
*(This line first read "BUILT AND VERIFIED, NOT DEPLOYED", which was true for forty minutes.)*

`index.html`, `sw.js`, `version.txt`. `CACHE` `rounds-codex-v149` → `rounds-codex-v151` (v150
changed `index.html` and left it at v149).

| change | script | guard, and what it does to v150 |
|---|---|---|
| "Leave us a review" opens the App Store / Play instead of toasting that the app is not in the store yet | `scripts/fix_review_link.js` | `verify_review_link.js` — 13 checks fail |
| the large-screen layout starts at 600px, and its wide tier at 900 (were 720 and 1024) | `scripts/lower_layout_breakpoints.js` | `verify_layout_tiers.js` — 13 checks fail; with `--before`, pixel-identical at 11 widths × 17 screens outside the two bands |

`preflight.sh web`: **16 passed, 0 failed, 1 skipped** (the native variant, as always in web mode).
`verify_sw_upgrade.js` FROM v149 TO v151: old cache deleted, new one built, app boots offline with
183 conditions and 102 galleries.

**What a website visitor sees change:** a window between 600 and 719px wide (an unfolded phone, half
an iPad in Split View, a narrow desktop window) gets the tablet layout — three cards across, a
520px reading column — instead of the phone column with empty space beside it; between 900 and
1023px the container is 880 instead of 680. Phones and full-screen iPads are unchanged, to the pixel.
And the review button works.

### The part that is NOT in the web tree

`scripts/add_safe_area.js` was rewritten the same day, and it runs **in the native payload chain
only**. Nothing in v151's web bytes carries it. It adds left and right safe-area handling (iPhone
Duo's status bar runs down the side of its outer display), shifts the narrow-screen media queries by
the side insets, and fixes a bug of its own making — the iPad sidebar stretched to nearly twice its
height in every app build since v146. Guard: `verify_safe_area.js`, payload only; the v150 payload
fails **132** of its checks and the v151 payload none. `preflight.sh ios`: **16 passed, 0 failed,
0 skipped**, 826.2 MB.

**The Android app on Play has the stretched sidebar today** (tablets, landscape, 1180dp and up). It
is fixed in the chain, so it is fixed in the next Android build, whenever that is.

### Not verified, and what will verify it

Nothing here has run on WebKit, on iOS or on an iPhone Duo. `native/MAC-RUNBOOK.md` (the 1.1
section) is the order of work, and its step 4 says what to read off the simulator.

## v152 — the tab bar moves to the side when an iPhone Duo is opened (2026-12-01)

**DEPLOYED 2026-12-01**: `rounds-codex-app` `72c0bca`. Netlify deploy `6b0f07dd…`, `commit_ref`
equal to the pushed commit, `manual_deploy: false`, created 17:46:05Z and published 17:46:42Z —
**37 seconds**. `index.html`, `sw.js` and `version.txt` fetched from the live site were
md5-identical to the pushed tree. **Every check was then re-run on those exact bytes**, because the
tree had been re-stamped after the last full run: `preflight.sh web` 16 passed, 0 failed, 1 skipped
(the native variant, as always in web mode); `preflight.sh ios`, on a payload built from the live
tree, 16 passed, 0 failed, 0 skipped.

`index.html`, `sw.js`, `version.txt`. `CACHE` `rounds-codex-v151` → `rounds-codex-v152`.
`scripts/add_short_wide_rail.js`; guarded by `verify_layout_tiers.js` (55 checks; **14 fail on
v151**, and on the tier's own first build — see below — 2).

**The physician's decision, from a mock-up, the same afternoon v151 shipped:** build the side rail
before archiving iOS 1.1, for **Duo-shaped windows only**.

In a window 900–1023 px wide **and** 500–720 px tall the tab bar becomes the side rail Level 2
builds at 1180px, and the library drops its logo block. That shape is an iPhone Duo opened like a
book (about 951 × 669). Measured there, with the system strip modelled down the right:

| | first card starts at | cards completely in view |
|---|---|---|
| v151 | 610px of 669 | **0** |
| v152 | 464px | **3** |

**What does not change, and the guard proves each one:** an iPhone on its side (956 × 440), a tall
window of the same width (951 × 951), every iPad, and one pixel outside each edge of the box.
Against v151, 16 window shapes × 17 screens are pixel-identical; only the three shapes inside the
box differ (14 of 17 screens each).

**Found in the first real screenshots, not in the mock-up and not by any assertion:** the quiz, a
gallery and the review session hide the tab bar (`IMMERSIVE` in the app), and the first build of
the tier left them with the rail's 200px standing empty down the left — the gutter is reserved on
`<body>`, which cannot see which view is showing. A gallery was 751px and three pages across; the
quiz had 316px on its left and 116 on its right. Those three views now take the gutter back
(`margin-left:-200px;width:calc(100% + 200px)`; the names are read from the app's own `IMMERSIVE`
array by the patcher). A gallery is 880px and **four** across, the quiz is centred. The guard gained
a check that asserts the outcome for every screen where the bar is hidden, **and it was run
against a copy of the live tree with that one rule removed: exactly those two checks fail** (51
passed, 2 failed). Level 2 has the same gutter on those three screens above 1180px; it has shipped
since September and was left alone.
*(Those are web-tree figures, with no system strip. In the app build with the strip modelled at
84px the same screens measure 867px and four across, and 174/173px either side of the quiz.)*

It stops at 1023px because from 1024 the condition page has a rail of its own (520 + 360) and the
two cannot share the width.

**In the app builds** the payload's safe-area step restates the rail with the insets added
(`add_safe_area.js` reads the tier's media query out of the tree; it is written in one place).
`verify_safe_area.js` on the v152 payload: **1,203 passed, 0 failed**, including the unfolded Duo
with the strip on either side. Payload **826.3 MB** — 866,386,646 bytes in 2,456 files, which is
826.25 and so sits on the rounding edge: v151's printed 826.2, and a build on the Mac may print
either.

**What the physician was sent:** six screens rendered from that payload at 951 × 669 (library,
a condition, a gallery, a quiz, the viewer, and the library with the strip on the other side).
Looking at them raised two questions, both answered by measurement and neither a change: the
viewer's thumbnail strip overlaps the foot of the page (that is `fix_viewer_scale.js`'s documented
132px budget — "`.vbot`'s scrim deliberately overlapping the lower edge of the artwork" — and is
the same on a phone); and the NCLEX / USMLE banner and the Rx cards run to the pane's edge while the
search field is inset 16px (also true at 390px, so it is the app's design, not the tier's).

### Not verified, and what will verify it

Unchanged from v151: nothing here has run on WebKit, on iOS or on an iPhone Duo. If the real
unfolded window is not inside 900–1023 × 500–720 points the rail does not switch on and the app
shows v151's layout; step 4 of the 1.1 section in `native/MAC-RUNBOOK.md` asks for the numbers
that would correct the box.

## v153 — on an iPad held sideways, the quiz and galleries sit in the middle (2026-12-01)

**DEPLOYED 2026-12-01**, on the physician's choice ("Fix before 1.1"): `rounds-codex-app`
`d55031d`. Netlify deploy `6b0f2ebe…`, `commit_ref` equal to the pushed commit,
`manual_deploy: false`, created 20:31:58Z and published 20:32:42Z — **44 seconds**. `index.html`,
`sw.js` and `version.txt` fetched from the live site were md5-identical to the tested tree, and the
layout was read back **from the live site in a browser**: at 1366 × 1024 the quiz is 423 | 520 | 423
and a gallery 243 | 880 | 243, while a condition page (which shows the sidebar) is still
343 | 880 | 143.

`index.html`, `sw.js`, `version.txt`. `CACHE` `rounds-codex-v152` → `rounds-codex-v153`.
`scripts/fix_l2_immersive_gutter.js`; guarded by check 15 of `verify_layout_tiers.js` and check G
of `verify_safe_area.js`.

**What it was.** From 1180px Level 2 reserves 200px on `<body>` for the sidebar. The quiz, a
gallery and the review session hide the bar (`IMMERSIVE`), so on those three the 200px stood empty
and the content sat 100px right of centre — on the web since v146 in September, and in the Android
build. It was noticed only because the same defect appeared in v152's own first build, where it
cost a column. v152 fixed its tier and left Level 2 alone ("Duo-shaped windows only"); the
physician then chose this fix too, because 1.1 is the first App Store build with the iPad layout.

| 1366 × 1024 | left | width | right |
|---|---|---|---|
| quiz, v152 | 523 | 520 | 323 |
| quiz, v153 | 423 | 520 | 423 |
| gallery, v152 | 343 | 880 | 143 |
| gallery, v153 | 243 | 880 | 243 |

**Calibrated against v152 before anything was applied:** the extended layout guard fails 4 checks
there (one per large window, each naming the three screens and their gaps) and the extended
safe-area guard 6 (two iPads × three screens). On v153: **63 passed, 0 failed** and
**1,329 passed, 0 failed**. Against v152 box for box: 17 window shapes × 17 screens identical, and
at the two shapes 1180px or wider 14 of 17 identical — the other three are the ones meant to move.
`verify_sw_upgrade.js` FROM v152 TO v153: old cache deleted, new one built, app boots offline.
`preflight.sh` on the tree before the push: web 16 / 0 / 1 skipped, ios 16 / 0 / 0, android 16 / 0 / 0.

The patcher writes the rule the wide-and-short tier already carries, under Level 2's own query, in
its own `<style id="rc-l2-immersive">` after Level 2's; the query, the 200 and the view names are
read out of the shipped file. Whole lines only: a pure insertion with no declared edit.

## Links that open the app must also open the right PAGE — found and built 2026-12-01 (app builds only)

**Nothing in the web tree changed for this, and nothing was deployed.** It is a step in the native
payload chain plus a dependency in the native project.

**What was found, by reading the native repo and Capacitor's source for the first time.** The
entitlement, the AASA, `assetlinks.json` and the intent filter all decide one thing: whether the
system opens the app. Nothing told the app which page. The project had four dependencies and no
App plugin; neither shell's core hands an opened URL to JavaScript (read in the 8.5.0 / 8.5.2
tarballs); and the page had no listener (`appUrlOpen`, `getLaunchUrl`: 0 occurrences). The handoff
and the Android runbook had both said "find out" since September.

**Why it was about to matter.** Both store builds claim `roundscodex.com`, which no shared link
uses, so no link has ever opened either app and the gap could not show. 1.1 corrects both claims.
With only that, tapping a link would have opened the app **on whatever page it was last showing**
— worse than 1.0, where the same tap opens the browser on the right condition. The 1.1 steps
written earlier the same day, and the What's New line "it goes straight to that condition", would
have shipped it.

| piece | where | guard, and its calibration |
|---|---|---|
| Capacitor's App plugin (`@capacitor/app` 8.1.2), with its Android Back-button handler switched OFF so Back does what it did in 1.0 | `kreithen/rounds-codex-native`, branch `claude/ios-large-screen-layout-6n2sur` | `verify_native_project.js` — 6 checks fail on the project as first prepared for 1.1 |
| the handler: accepts a link only on a host a project claims and a path that is a route, parses it with the head script's OWN parser (lifted out of the tree, not retyped), calls the router | `scripts/add_native_links.js`, a new step in `build_native_payload.js` | `verify_native_links.js` — 29 checks with a stand-in for the plugin; **21 fail** on a payload built without the step |
| Android's claim corrected to `rounds-codex.netlify.app`, one host only | `native/android/intent-filters.xml`, `setup_android_project.js` (which now upgrades an existing filter), the project's manifest | `verify_routes.js`, rewritten — it had been ASSERTING the wrong host; it fails on the manifest Android 1.0 shipped |

The generated wiring files (`CapApp-SPM/Package.swift`, the two `capacitor.*.gradle`) were produced
by Capacitor's own CLI and committed; running `npm ci` and `npx cap sync` for both platforms on a
copy afterwards changes none of the eight tracked files, and registers `AppPlugin` in both shells'
config. **The plugin has not been compiled** — no Xcode and no Android SDK in a session.

The two replay guards in the handler (never ask for the launch link on a reload; never handle the
same launch link twice in a session) were each removed from a scratch copy in turn: exactly the
matching check fails each time.

**The whole thing, on the final chain and the live v153 tree:** `preflight.sh web` 17 passed, 0
failed, 1 skipped (the native variant, as always in web mode); `ios` **19 / 0 / 0**, 826.3 MB
(866,391,517 bytes in 2,456 files); `android` **19 / 0 / 0**, 84.3 MB base and 741.9 MB in eleven
packs. Three checks are new in the preflight: "links land in the app", "native project" (a SKIP,
not a pass, where the project is not on the machine) and "routes and app links" — the last had
existed since September and was never in the preflight at all. And both sets of Mac steps were run
as written against the final payloads: the seven greps in the iOS steps and the four in the Android
ones return what the steps say.

**2026-12-02, an hour before the build — one more fix in the chain, and a picture found it.** The
physician asked for mock-ups before starting the Mac steps. Rendering the finished payload at the
Duo's three window shapes showed the full-screen illustration's title sitting 8px over the top of
the page when the phone is open and upright (the model's insets there are 54 over 21). The page is
centred in the whole screen while its title hangs from the top inset alone, so the room between
them is `8px + (bottom − top)/2`. `add_safe_area.js`: the `.vslide` height term also subtracts
`max(0px, top − bottom − 4px)` — zero on every device already shipped. `verify_safe_area.js` gained
"the viewer's title is clear of the page": against the 12-01 payload **1,338 pass and exactly that
one check fails, naming the device**; against the rebuilt payload **1,340 pass, 0 fail**, and the
viewer's page measures the same to the pixel on the other ten devices (414 / 191 / 689 / 565 / 439 /
350 / 350 / 344 / 344 / 432 wide; the upright Duo goes 496 → 477). `preflight.sh ios` **19 / 0 / 0**,
826.3 MB (866,392,230 bytes in 2,456 files). The iOS steps' greps are **eight** now and the eighth
is this fix: 1 on the rebuilt payload, 0 on yesterday's. The web tree is untouched, so nothing was
deployed. **`preflight.sh android` was not re-run today** — same chain, one CSS rule; run it before
the Android build.

**2026-12-02, during Mac step 1 — the iOS runtime was inside a published critical CVE, and is
patched.** The physician's `npm ci` ended with "10 vulnerabilities (5 moderate, 3 high, 2
critical)". Nine are in build tools. The tenth is `@capacitor/ios` 8.5.0: **CVE-2026-103922**
(GHSA-rvm3-566m-v7fv, CVSS 9.3, published 2026-08-31), affected `>= 8.5.0, < 8.5.1` — a link
activated inside the web view could load remote content at the app's own origin through
`/_capacitor_http_interceptor_`. **iOS 1.0 (4) was built on 8.5.0.** `rounds-codex-native`
`74b0dae`: `@capacitor/ios` → 8.5.1, the `capacitor-swift-pm` pin and `Package.resolved` with it
(tag `6afa742`). 8.5.0 → 8.5.1 read as a tarball diff is three Swift files and is the fix alone.
`verify_native_project.js` gained section 1b (the runtime's three version sources agree; both
runtimes are outside the advisory's ranges) and a second summary line: against the morning's
project 19 pass and exactly the advisory check fails; against the patched one 20 pass. **Not
compiled** — the first open in Xcode fetches the 8.5.1 package. Exposure in this app was small
(no user-supplied or remote links are rendered, no account on iOS). **Open copy decision for the
physician:** whether What's New for 1.1 says so in a sentence.

**2026-12-02, during Mac step 4 — IT RAN, and the full-screen illustration was made larger.**
The physician ran 1.1 on the iPhone Duo simulator (Xcode 27.2, iOS 27.2) and sent nine pictures.
The project compiled first time with the App plugin and the 8.5.1 runtime. WKWebView reports the
side strip through `env()`: nothing sat under it in any position. The phone unfolds to landscape and
the rail came on; the quiz measured 174 | 174; the app followed all four turns with the phone open;
closed, the audio bar dropped stop and expand as designed. Insets, measured (see CLAUDE.md for how):
the strip is **84** whichever way it runs, the bottom is **34** in both directions on the inner
display — the first guesses were 54 and 21. `verify_safe_area.js` carries the measured rows.

Then the physician asked, from the simulator: *"Can we make the individual gallery page larger to
fill more of the screen?"* The page was already the largest that leaves nothing on top of it (132px
kept free for the two bars plus the insets, though the bars fade after 2.8s), so larger means the
bars sit over the page while they show. `scripts/add_safe_area.js`, payload only, **from 600px
wide**: `.viewer` is padded by the top and bottom insets so the stage is the safe area; the page
takes its height; the title is a pill, the dots and thumbnails one centred panel, the hint above it
and deaf to taps. Open Duo upright **437 → 545pt** wide, unfolded **335 → 413pt**; iPad 13"
landscape 565 → 643; a phone on its side 191 → 269. Under 600px — every upright phone, and the Duo
closed — nothing changes: seven such windows compared element by element in three states,
0 differences, with two wide windows as the control (52 of 52 elements differ).
`verify_safe_area.js` **1,654 passed, 0 failed**; the same suite against the morning's payload
fails **68** times, all of them the new viewer checks on the ten devices from 600px. The first draft
failed one of those checks on all ten: the faded hint still swallowed a tap. Real touch over CDP at
four sizes, 15 gestures each: all pass. `preflight.sh ios` **19 / 0 / 0**, 826.3 MB (866,395,062
bytes in 2,456 files). The iOS steps' check is **nine numbers now, `1 2 0 6 2 1 1 1 1`** — the
fourth went 5 → 6 and the ninth is new; the morning's payload prints `1 2 0 5 2 1 1 1 0`.
**The web tree is untouched, so nothing was deployed and the website's viewer is as it was.**
**Seen only in Chromium so far**: the physician's rebuild is the proof on WebKit, and the way back
is one revert of this commit and a rebuild. Android is the same chain and gets the same viewer
at its next build.

**`preflight.sh android`, run after the push, FAILED on the new guard — and the guard was wrong,
not the app.** 18 passed, 1 failed: "safe areas", ten times, "the page takes the height of the safe
area ... 545 x 20pt". An Android payload is the base module alone; its 1,153 media files are in the
asset packs, so in that tree the viewer's page is an image with no file and a box 20pt tall. The
check measured the page's top and bottom edges; it now makes the claim through the width the rule
sets and measures the edges only where the artwork loaded. Re-run: **`preflight.sh android`
19 / 0 / 0** (84.3 MB base, 741.9 MB in eleven packs), and on the iOS payload the suite is
unchanged at **1,654 / 0**, twice, with **68** failures still against the morning's payload.
Chasing a total that had read 1,653 once found a second, older fault: section E's "the end of the
page clears the tab bar" skipped itself in silence when it found nothing 140ms after a scroll (the
Library on a phone held sideways). It now looks twice and reports itself as NOT RUN if it still
cannot. The patcher did not change in any of this, so **the payload the physician builds is the
same bytes as before the correction**; the Mac's `~/rounds-codex` needs nothing from this commit.

**Pre-existing and NOT fixed, found while reading the viewer:** on a phone the zoom hint sits on
the row of dots and the dots paint over its words (`.zhint{bottom:96px}` against dots at about
104–110px from the bottom). Web tree, every device, since the viewer shipped. Cosmetic, and it
needs a deploy, so it is the physician's call and not part of 1.1.
*(2026-12-03: fixed and PREPARED as v154, not deployed — the entry at the end of this file. Two
words here were written before anything was measured: it was not only cosmetic, because the hint
also took every touch that began on it; and the pill was 42px tall on two lines, not one.)*

**Android 1.1 (version code 2) is prepared, not built:** `native/MAC-BUILD-ANDROID.md` has the
ordered steps at its top. It delivers to Play what the web and the chain already have — the review
button, the tablet sidebar, the layout tiers — plus the links.

### Not verified, and what will verify it

That the real plugin delivers the real link, on either platform. `native/MAC-RUNBOOK.md` step 5 has
three taps for iOS and `native/MAC-BUILD-ANDROID.md` step 6 has the Android equivalents, each with
a table saying which failure means what, and step 5 has the way out (plugin AND entitlement line
together) if the physician would rather ship 1.1 without link-opening.

**Unexplained and left so:** `ROAD-TO-PUBLISHED.md` records `roundscodex.com/c/chf` opening the
Android app on the emulator in September. The landing site's tree has no `assetlinks.json`, and
roundscodex.com does not resolve from a session, so it cannot be looked at from here. One line on
the Play build that is live today settles it: `adb shell pm get-app-links com.roundscodex.app`.

## Deferred by the physician on 2026-12-01: two gallery pages side by side on the opened Duo

Asked and answered ("Not for 1.1"). On the opened iPhone Duo (about 951 × 669) the full-screen
viewer shows one illustration about 344 points wide — a little over a third of the display —
because a 2:3 page cannot be larger in a short, wide window. Two pages side by side, like an open
book, would fill it.
*(2026-12-02: "cannot be larger" was true only of a page with nothing over it. The page is 413
points wide there now, as tall as the display allows, with the bars fading in over it — see the
entry above. That makes the open-book idea fit better, not worse: two pages of 413 are 826 of the
867 points there are. Still deferred, for the reason that follows.)* Not built: the viewer's swipe, zoom and cross-gallery chaining code has been
the source of three shipped bugs, and it is not something to change days before an archive.
For the version after 1.1, if wanted: Duo-shaped windows only, the same box as the side rail.

## v154 — the gallery viewer's hint sits above the bottom bar, not on its dots (2026-12-03)

**PREPARED AND VERIFIED, NOT DEPLOYED.** Nothing has been pushed to `rounds-codex-app`; the live
site is still v153 (`d55031d`). The hand-off for this task said to prepare it, show a before/after
picture and ask, and that is where it stops. **It is not on the working branch either**: the
scripts are on `claude/sharp-albattani-8ziis3`, one commit ahead of
`claude/ios-large-screen-layout-6n2sur` as it stood that afternoon (`ca7a017`), for the reason
under "Two things that must land together" below. That branch was also in use by the 1.1
conversation the same day — it pushed `ca7a017` while this was being built — which is one more
reason not to push onto it unasked. Do not trust this paragraph for the state — derive it:
`git show origin/main:version.txt` in the app repo says v154 if it shipped.

Would change `index.html`, `sw.js`, `version.txt`. `CACHE` `rounds-codex-v153` → `rounds-codex-v154`.
`scripts/fix_viewer_hint.js`; guarded by `scripts/verify_viewer_hint.js` (new; any tree; in
`preflight.sh` under every mode) and four new assertions in section H of `verify_safe_area.js`
(a payload).

**What it was.** In the full-screen viewer three things show for 2.8 seconds after each touch: the
title bar, a hint pill ("Double-tap to zoom · swipe to browse") and a bottom bar holding a row of
dots above a strip of thumbnails. The hint was `bottom:96px`; the bar is 122px tall (12 + dots 6 +
10 + strip 80 + 14, plus the bottom inset). So the hint began 26px inside the bar, at the height of
the dots, and because `#vbot` comes after `#zhint` in the markup at the same z-index the dots were
painted over its words. Every window, and for as long as the live repo has existed — checked, not
repeated: in `rounds-codex-app`'s first commit (`c3e757b`, "Add app files", 2026-07-16) the rules for
`.zhint`, `.zhint.hide`, `.vbot`, `.vdots`, `.vdots i`, `.vstrip` and `.vth` are character for
character what v153 carries, with `#zhint` ahead of `#vbot` in the markup. (A session's clone is
shallow and reaches back only to v148; the first commit's `index.html` was read through the GitHub
API.) Noticed on 2026-12-02 (the "Pre-existing and NOT fixed" paragraph above, which this entry
closes).

**Measured on the live tree before anything was written — and the description this task came with
was wrong in three places:**

| | as described | measured on v153 (`getBoundingClientRect`, not arithmetic) |
|---|---|---|
| the pill | "about 28px tall" | **42px: two lines, exactly half the window wide**, on every phone. It is `left:50%` with no width, and an absolutely positioned box with an auto width shrinks to fit between its left edge and the right edge of its containing block. The caption needs 224px, so under about 450px wide it wraps and orphans "browse". |
| the fix | "for example `bottom:132px`" | right only where the bottom inset is 0. `.vbot` carries `env(safe-area-inset-bottom)`; `.zhint` carried none. The site is installable, and opened from the home screen an iPhone reports 34px there: the bar is 156px tall, the dots sit at 138–144, and a hint at a bare 132–160 is back on all ten. |
| the check | "hint and dots do not intersect" | **true on the broken build** with a 34px inset: there the old hint (96–138) touches no dot — it lies across the thumbnails instead. So the guard checks the hint against the whole bar, and runs every window twice. |

And a fourth thing that was in no description: **the hint took every touch that landed on it.**
`.zhint.hide` is `opacity:0` and nothing more. With real touch over CDP on v153, a swipe or a
double-tap begun on the hint never reaches the page, showing or faded; a tap on the faded hint does
not bring the bars back; and a tap on it while the bars show is handed to whatever part of the bar
lies across it — the dot for the page already showing (which re-renders that page at zoom 1) or,
with an inset, a thumbnail (which jumps to another page). That mattered little while the hint sat
in the band under the page. Clear of the bar it lies along the lower edge of the artwork, which is
where a thumb starts a swipe.

**The fix is the one rule, five declarations.** The patcher works 122 and 132 out of the shipped
stylesheet and reads the backing out of `add_safe_area.js`; it types none of them.

| declaration | why |
|---|---|
| `bottom:calc(132px + env(safe-area-inset-bottom))` | the bar's 122 plus 10 clear of it, and the bar's own inset, so the two move together |
| `width:max-content; max-width:calc(100% - 24px)` | one line, 28px tall, wherever there is room for one — the longest of the three captions is 269px, so every phone — and a wrap rather than an overflow where there is not |
| `pointer-events:none` | it is a caption; a touch on it goes to the page. The large-screen viewer in the app builds has carried this since 2026-12-02 for the same reason |
| `background:rgba(6,10,20,.9)` (was `rgba(10,16,30,.7)`) | the next paragraph |

**The trade — the physician's to accept or send back.** The hand-off asked for a check that a
raised hint does not collide with the page on short phones. It does, and not only on short ones:
**a phone has no free band between the page and the bar**, so a hint that is clear of the dots
rests on the foot of the illustration for the 2.8 seconds it shows. Measured on the real trees
("up" is pixels from the bottom of the window):

| window | before: hint | dots under it | of it on the artwork | after: hint | of it on the artwork |
|---|---|---|---|---|---|
| website, 393 × 852 | 96–138 up, 2 lines | 10 of 10 | 0 | 132–160, 1 line | 11px |
| website, 360 × 800 | 96–138, 2 lines | 10 of 10 | 0 | 132–160, 1 line | 14px |
| website, 375 × 812 | 96–138, 2 lines | 10 of 10 | 0 | 132–160, 1 line | 18px |
| website, 440 × 956 | 96–138, 2 lines | 10 of 10 | 0 | 132–160, 1 line | 0 |
| website, 375 × 667 (short: the bar already overlaps the page) | 96–138, 2 lines | 10 of 10 | 42px, all of it | 132–160, 1 line | 28px, all of it |
| website in a window shorter than the screen, as a phone's browser tab is (393 × 659; 360 × 640) | 96–138, 2 lines | 10 of 10 | 42px, all of it | 132–160, 1 line | 28px, all of it |
| the same, less short (393 × 745; 412 × 785) | 96–138, 2 lines | 10 of 10 | 42px; 36px | 132–160, 1 line | 28px, all of it |
| website from the home screen, 393 × 852, 34px inset | 96–138, 2 lines | 0 of 10 — it is across the thumbnails | 0 | 166–194, 1 line | 28px, all of it |
| iPhone app, iPhone 17 Pro Max | 130–172, 2 lines | 10 of 10 | 4px | 166–194, 1 line | 26px |
| iPhone app, iPhone Duo closed | 130–172, 2 lines | 10 of 10 | 42px, all of it | 166–194, 1 line | 28px, all of it |

**Read the first four rows with the sixth and seventh beside them.** A window as tall as the whole
screen with no inset is where the old hint did not touch the page, and those are the rows where
the change costs 0–18px of artwork. But a phone's browser tab is shorter than its screen — the
browser's own bars take their share; the sizes in those two rows are typical, not read off a
device — and there the page already runs 20–56px behind the bottom bar, the old hint lay wholly
on the artwork with the dots across it, and the change is from 36–42px of the page covered to 28.
The before/after picture shown to the physician is the 393 × 852 case, on purpose: it is the one
where the cost is plainest.

The foot of every page is a row of small print — image title, category, source, the copyright line
— and at the old 70% backing it showed through the caption, word over word. `.9` is the backing the
large-screen viewer gave this same hint on 2026-12-02 for this same reason, so a phone and an iPad
now show one pill. Lower positions were measured as well: in the app, on every current iPhone size
from 375 to 440 wide, the pill is on the artwork at any height above the dots, so no position
avoids it — only a smaller page would, and that is a different change. **If the darker pill is not
wanted it is one declaration to take back; the other four are the fix.**

**What does not change.** The hint's colour, type, border and fade; the markup; the script; the
bar; the page. The website's viewer has one arrangement at every width, so a desktop window had the
same overlap (a one-line hint across the dots) and gets the same fix.

### The app builds: `add_safe_area.js` moves with it, and the large-screen viewer is not touched

`scripts/add_safe_area.js` restated the hint for a payload as
`.zhint{bottom:calc(96px + env(safe-area-inset-bottom))}` and its `EXPECT` list asserted
`.zhint sits at 96px`, so a fixed web tree would either fail the build or be put straight back on
the dots. It now **reads which form the tree carries**: for the v153 form it does exactly what it
did; for the fixed form it restates nothing (the tree's own rule already carries the inset) and
asserts `.zhint clears the bottom bar and carries its inset`; anything else fails the build.

- **A payload built from today's live tree is byte-identical under the old chain and the new one**:
  `diff -rq` over the whole tree, 2,456 files, 866,395,082 bytes, `index.html` md5 equal.
- **From 600px wide the payload's own viewer tier is byte-for-byte what it was** (hint at 126px,
  above a floating panel). What does reach it from the new rule is the two width declarations, and
  they draw the same box: old payload against fixed payload on eleven windows from 600px, 56
  elements of the viewer in five states (bars showing, faded, the next page, each of the two longer
  captions) — **no box differs**, nothing but the hint differs in any of 39 computed properties,
  and the one that differs on the hint is `max-width` (`none` → `calc(100% - 24px)`). Under 600px,
  six windows, only the hint differs.
  *(My first statement of this was "nothing differs from 600px". The comparison refused it — eleven
  devices "NOT AS CLAIMED", on that one computed property — and it was the claim that was
  corrected, not the comparison.)*

### The guards, each run first against the build it has to fail on

| guard | on v153 | on the fix |
|---|---|---|
| `verify_viewer_hint.js`, the live web tree | **188 of 353 fail**, in all sixteen windows | 353 pass |
| `verify_viewer_hint.js`, a payload built from v153 | **168 of 353 fail** — fourteen in each of the twelve phone-sized windows, none in the four large ones (the tier already kept the hint off its panel) | 353 pass |
| `verify_safe_area.js`, section H, a payload | **1,654 passed, 12 failed** — four on each of the three devices under 600px (iPhone 17 Pro Max upright; iPhone Duo closed, strip on either side) | **1,666 passed, 0 failed** |

`verify_viewer_hint.js` is sixteen windows (360 × 800, 375 × 667, 375 × 812, 393 × 852, 440 × 956,
320 × 568, 768 × 1024 and 1280 × 800, each with no inset and with 34px), all three captions
produced by real double-taps, and five gestures that begin on the hint, by real touch over CDP.
Its harness is checked before the product: the inset reached the page, the thumbnails loaded, a
finger in the middle touches the page, a control swipe turns it, and **a double-tap arrived as
one**. That last check exists because the suite's first run against a payload failed in one window
of sixteen on a build with nothing wrong: with four browser contexts at work, two taps sent 60ms
apart reached the page more than 300ms apart, which the viewer rightly does not call a double-tap.
The page now records when each touch arrived; a slow pair is sent again, and four slow pairs in a
row is a failure of the HARNESS, by name. With the CPU throttled 8× the suite still passes; at 30×
it fails on those lines and says the machine is too busy.

**On the prepared v154 tree, all run before anything was committed:**
`verify_gallery_gestures.js` and `verify_gallery_chain.js` PASS (and on v153, as the control).
`verify_sw_upgrade.js` FROM v153 TO v154: old cache deleted, new one built (21 entries), app boots
offline with 183 conditions and 102 galleries. `preflight.sh`, one mode after another:
**web 18 passed, 0 failed, 1 skipped** (the native variant, as always in web mode);
**ios 19 / 0 / 1 skipped**, 826.3 MB (866,395,911 bytes in 2,456 files);
**android 19 / 0 / 1 skipped**, 84.3 MB base and 741.9 MB in the packs. The skip in both native
modes is "native project": the Capacitor project was not in that session's container. That check
reads the Xcode and Android projects and one string of the web tree (`RC_SHARE_ORIGIN`), none of
which this change touches; on the Mac the project is beside the repo and the check runs.
"viewer hint" is the new line in all three.

### Two things that must land together — and what iOS 1.1 (build 5) depends on

| build-repo scripts | web tree | what happens |
|---|---|---|
| the working branch as it stands | v153 | today. Builds; preflight green. |
| with this change | v153 | the payload is byte-identical, so the Mac's 1.1 steps (build, size, nine numbers) see nothing — but `preflight.sh` in every mode says **NOT READY**, because the two new guards fail on v153, as they must. Run, not inferred, against an exact copy of the live tree: **web 17 passed, 1 failed, 1 skipped** ("viewer hint", 188 of 353); **ios 17 / 2 / 1** and **android 17 / 2 / 1** ("viewer hint" 168 of 353 and "safe areas" 12 of 1,666, the same on both). Every other line is `ok`. |
| the working branch as it stands | v154 | **the payload build fails.** Measured, not inferred: the scripts at `d8ae379` (the working branch's tip, `ca7a017`, changes one document after it and no script) against the prepared tree stop at `FAIL: expected to find .zhint sits at 96px -- the stylesheet moved`, exit 1 |
| with this change | v154 | builds with the fix; everything green |

So pushing v154 and fast-forwarding `claude/ios-large-screen-layout-6n2sur` are **one decision**,
and it touches 1.1, because the Mac's 1.1 steps `git pull` both repos before building:

- **Both before the 1.1 archive:** build 5 carries the hint fix on iPhones. Nothing else in the
  payload moves (see above); the runbook's `826.3 MB` and `1 2 0 6 2 1 1 1 1` are unchanged
  (measured on a payload built from the prepared tree), so `native/MAC-RUNBOOK.md` needs no edit —
  and was not edited.
- **Both after the archive:** 1.1 is exactly what ran on the simulator on 2026-12-02, and the fix
  reaches the website then, iOS in the build after, Android at its next build.

The hand-off said "this is not part of iOS 1.1 (build 5)", so **holding is the default** and the
choice is the physician's. The commit therefore sits on `claude/sharp-albattani-8ziis3` — one
commit on top of the working branch's tip, so landing it is a fast-forward unless that branch has
moved again — and not on the working branch itself.

### To deploy — or to rebuild this from nothing, since the prepared tree lived in a session's container

1. Clone `rounds-codex-app`; `git show origin/main:version.txt` must still say v153. If it says
   something later, take the next number and read what shipped in between first.
2. `node scripts/fix_viewer_hint.js <clone> --check`, then without `--check`. It is idempotent and
   refuses a tree whose `.zhint` rule is in neither form it knows.
3. In `<clone>/sw.js`: `const CACHE = 'rounds-codex-v153';` → `'rounds-codex-v154'`.
4. `node scripts/stamp_version.js <clone> --set v154-VIEWER-HINT-ABOVE-BAR --apply`, then `--check`.
   `git diff --numstat` should read `index.html` 3/2, `sw.js` 1/1, `version.txt` 1/1.
5. `RC_PW=/opt/node-tools sh scripts/preflight.sh web <clone>`, then `ios`, then `android`, one
   after another (about 4, 7 and 7 minutes). Read each verdict line, not the wrapper's status.
6. **Only with the physician's OK**, and in one sitting: push the clone's `main`, and fast-forward
   the working branch to the commit that carries these scripts. Then verify the way this file
   always has: `git show origin/main:<path>` for `version.txt`, the `CACHE` line and the `.zhint`
   rule; `/version.txt` on the live site after about 90 seconds.

### Not verified, and what will verify it

**WebKit.** Everything above is Chromium, with real touch and real `env()` insets over CDP.
`width:max-content`, `calc()` in `max-width` and `pointer-events:none` are old, plain CSS, and
`.vbot` in the same stylesheet already puts `env()` inside a `calc()`, so no surprise is expected —
but nothing here has been seen on an iPhone, and the first look is the physician's: open any
gallery, tap a page, and the one-line hint should sit just above the dots; a swipe that starts on
it should turn the page. If it does not look like the picture, the way back is one revert.
