# Rounds Codex — project notes for Claude

Medical-education app by Dr. Kreithen (physician). Static single-page apps (HTML + inline JS),
no backend. This file is context for future sessions — read it before starting work.

## ONE REPO, TWO UNRELATED HISTORIES (discovered 2026-09-15 — read before branching)

`kreithen/rounds-codex` contains **two lines of development with NO common ancestor.**
`git merge-base` between them returns empty. This is not one branch lagging another; they are
disjoint trees that happen to share a repository and 426 filenames.

| line | root commit | carries | deploys |
|---|---|---|---|
| **`main`** | "USMLE module: Step 1 Batch 1" | `landing/`, `admin/`, `backend/`, `netlify.toml` | **roundscodex.com** (the App Store download page, live) |
| **the native line** | "Add a check that each condition audio bar advertises the right duration" | `native/`, `legal/`, `marketing/`, `app-store-*`, every `*-staging/`, all the patchers and guards | nothing — it builds the app that ships to `rounds-codex-app` |

Every working branch except `main` descends from the native line. `main` is owned by the
`claude/rounds-codex-continued-qoh9b1` conversation.

**Consequences, all of which have already cost time:**

- **`CLAUDE.md`, `README.md`, `scripts/`, `data/`, `tools/` and every `*-staging/` exist in BOTH
  trees with different contents.** The two `CLAUDE.md` files are 24 kB and 108 kB. Reading one and
  assuming it describes the other is wrong.
- **Do not merge them.** It needs `--allow-unrelated-histories` and conflicts on 426 paths with no
  sane resolution. It was proposed on 2026-09-15 on the mistaken reading that `main` was "132
  commits behind" — that number is `rev-list` counting two disjoint lines, not a lag. **Check
  `git merge-base` before believing any ahead/behind count in this repo.**
- **Branch from the newest branch on YOUR line, never from `main`,** unless you are working on the
  landing site or admin dashboard, in which case branch from `main` and stay there.

## Domains — settled 2026-09-15, stop re-deriving it

| | |
|---|---|
| **roundscodex.com** | the marketing / App Store download page. Netlify project `roundscodexwebsite`, published from `landing/` on `main`. |
| **rounds-codex.netlify.app** | the app itself. Netlify project `rounds-codex`, published from the `rounds-codex-app` repo. |

**That is the end state, not a staging arrangement.** `RC_SHARE_ORIGIN` stays
`https://rounds-codex.netlify.app`; the app is not moving to the brand domain. Earlier notes in this
file speculated about roundscodex.com "becoming canonical" for the app — it did not, and that
question is closed.

**Android App Links follow the same rule — settled 2026-09-16:** `assetlinks.json` goes on
**`rounds-codex.netlify.app`**, not the brand domain, for the same reason. `HANDOFF-android-app.md`
said roundscodex.com because it predates the domains decision; it is corrected.

The Universal Links consequence: the entitlement must claim **`rounds-codex.netlify.app`**, because
that is the host every share link points at. Claiming `roundscodex.com` as well is harmless and
needs an AASA on `landing/` to do anything — prepared at `native/landing-aasa/`, deliberately not
pushed into that conversation's tree. Full picture in `UNIVERSAL-LINKS.md`.

## Two repos (critical)
- **`rounds-codex` (this repo, PUBLIC)** — the dev/build repo: question banks, illustrations,
  staging materials, build tools, docs. Safe to commit here.
- **`rounds-codex-app` (PRIVATE, separate)** — the LIVE site → https://rounds-codex.netlify.app
  (Netlify auto-deploys from its `main`). **`add_repo` works** (2026-07-27): `access:"read"` was
  granted with no prompt, `access:"push"` after one approval. Clone to
  `/workspace/rounds-codex-app`. The GitHub MCP stays scoped to `rounds-codex`, so use plain
  `git` against the clone, not MCP calls.
- **DEPLOYS BROKE FOR 16 HOURS ON 2026-07-30/31 — Netlify lost GitHub access to the app repo.**
  Symptom: pushes to `main` produced no deploy at all, and a manually triggered build failed in
  3.7s at `preparing repo` with *"Unable to access repository"* and *"User git error while checking
  for ref refs/heads/main"*. The repo and branch were both fine — verified through the GitHub API.
  Cause: **`rounds-codex-app` had dropped out of the Netlify GitHub App's selected-repositories
  list.** The tell is that Netlify's repo picker listed `rounds-codex` (public) but not
  `rounds-codex-app` (private) — an expired credential would have shown NO repos, so one repo
  missing means the access list changed, not the token.
  Fix: repo picker → *"Configure the Netlify app on GitHub"* → Repository access → add
  `rounds-codex-app` → relink → trigger deploy.
  **Two traps while fixing it.** The picker lists both repos and the names differ by three
  characters; selecting `rounds-codex` publishes the PUBLIC BUILD REPO, which has no root
  `index.html`, so the live site 404s while Netlify reports "Published". That happened. And the
  last good deploy before the break had `deploy_source: "api"`, not a git build — so git-triggered
  builds may have been failing before anyone noticed.
  **`deploy_source: "api"` turns out to be normal for this site — corrected 2026-08-08.** The v70
  audio deploy carried `deploy_source: "api"` *and* `commit_ref` equal to the pushed commit with
  `manual_deploy: false`, i.e. a genuine git-triggered build. Judge a deploy by `commit_ref` and
  `state`, not by that label.
  **Do not query the connector straight after pushing.** At ~1 minute the project's `currentDeploy`
  still pointed at the two-day-old deploy, which reads exactly like "the push produced no deploy" —
  the thing this section warns about. Wait ~90s; v70 was `ready` 43s after the push and visible
  shortly after.
  **Nothing alerted for 16 hours.** Turn on Netlify's failed-deploy notification, and check
  `/version.txt` (added 2026-07-31) after every deploy rather than assuming a push shipped.
- **THE LIVE SITE IS BLOCKED AGAIN — re-measured 2026-09-09, during the v133 deploy.**
  `curl -sS https://rounds-codex.netlify.app/version.txt` returns
  `curl: (56) CONNECT tunnel failed, response 403`. That is the **agent proxy** refusing CONNECT,
  not Netlify refusing us — read a 403 for who issued it — so it says nothing about whether a deploy
  worked; it only removes one way of checking. The note below records that this same host WAS
  reachable on 2026-08-17, so **the block genuinely moves in both directions: retest at the start of
  every session and trust neither state.** The Netlify MCP connector still works when it is enabled
  for the chat, because connector traffic goes through Anthropic's servers rather than this network.
  (historic, 2026-08-17) It was reachable then: `/version.txt` returned the deployed stamp and the
  AASA came back 200 `application/json` with zero redirects.
  What is still blocked is the CUSTOM domain: `roundscodex.com` and `www.roundscodex.com` both fail
  CONNECT with a proxy 403, so whether they serve this site cannot be confirmed from here (DNS says
  yes: the apex resolves to Netlify's load balancer and `www` to the same IPv6 as the netlify.app
  host). Retest both at the start of a session rather than assuming either state; the block moved
  once and can move back.
  The **Netlify MCP connector** is the way in: connector traffic goes through Anthropic's servers,
  not the session network, so it works despite the egress policy. It diagnosed this outage in two
  calls (`get-projects`, then `get-deploy-for-site`). It CANNOT deploy from a cloud session,
  though — `deploy-site` just returns an `npx` command that runs in the container and talks to a
  blocked `netlify.app` host.
  **On 2026-08-01 the connector sat at `connected:true, enabledInChat:false` through an entire
  deploy**, so neither route worked and the confirmation had to come from the physician opening
  `/version.txt` in their own browser. That is the reliable fallback — say so plainly and ask,
  rather than reporting a push as a deploy. What CAN be confirmed from here without either route:
  `git fetch` then diff `origin/main` against local, and read `sw.js`, `version.txt` and
  `content/galleries.json` straight out of `git show origin/main:<path>` to prove the right bytes
  reached the remote.
  To verify a deploy, clone the app repo and serve it with `scripts/netlifysim.js`: same bytes
  Netlify publishes, and it covers the galleries whose images exist only in that repo.
- **Deploy path** was the user's Chrome web-upload to `rounds-codex-app` `main`; with `add_repo`
  push access we can now commit directly. Either way, **verify after**: their manual upload of
  2026-07-27 put 310 thumbnails three folders too high and every one 404'd.
- **Packaging rule learned the hard way:** when a drag has to land in `<dir>/`, name *every* part
  folder `<dir>` — not `part1`, `part2`. A wrapper named anything else will get dragged as-is.

## `applive/` — the live app working copy (gitignored, NEVER commit)
- `applive/index.html` is a LOCAL copy of the private live app's single ~6 MB `index.html`
  (minified, data + code inline). We edit it here, verify headless, then deliver for upload.
- `applive/usmle/` and `applive/assets/` mirror the live site's folders.
- `.gitignore` already excludes `applive/` and every `rounds-codex-*.zip` deploy bundle.
  **Do not commit the live app or deploy zips to this public repo.**

## Live app structure

> **CONTENT IS NO LONGER INLINE (shipped 2026-07-27, commit `414c899`).** `index.html` is now
> **code only** (0.54 MB, was 6.76 MB); all content lives in **`content/*.json`** and is
> fetched at boot. The globals below still exist with the same names and shapes — they are
> declared **empty** and *filled* by the loader at the bottom of `index.html`, so app code
> reads them exactly as before. **To change content, edit the JSON, not `index.html`.** Built
> by `scripts/split_content.js`; rationale and traps in `native-app-plan.md` §5.
>
> | file | holds |
> |---|---|
> | `content/conditions.json` | `DATA` (181) |
> | `content/drugs.json` | `RX_DATA` (300) |
> | `content/resident.json` | `RES_DATA` (1308), `RES_SPECIALTIES`, `RES_ACTIVE`, `RES_SECTION2_TITLE`, `RES_COND`, `RESIDENT_APPROACH` |
> | `content/nclex.json` | `NCLEX_DATA` (150) |
> | `content/quizzes.json` | `QUIZZES` (9) |
> | `content/galleries.json` | `GALLERIES` (74) + `real` (the `REALGAL` list) |
> | `content/or.json` | `OR_DATA` |
>
> Consequences: **`file://` no longer works** (the loader uses `fetch`) — serve over http or
> from the app shell; opening the file off disk shows an explicit message. The first upload
> after the split must include `index.html` **and** `content/`; after that they are
> independent. Derived lookups (`byId`, `ORDER`, `rxById`, `rxByCond`, `resById`), the first
> `paint()` and the `/c/<id>` router boot all run in the loader, not at parse time.
> `sw.js` precaches all seven files, so **a new content file must be added to `CORE`** or it
> will be missing offline.

- **Share links (`/c/<id>`)** — every condition has a URL; `_redirects` rewrites `/c/*` to
  `index.html` with a 200. Added by `scripts/add_share_links.js`, which also writes the
  `<base>` tag from `RC_ROOT` (**do not add a second `<base>`** — the head script decides it,
  and hard-coding `/` breaks the native bundle). `rcSyncURL()` in `paint()` keeps the address
  bar on the visible condition, `replaceState` only. The router exposes `RC_ROUTE_BOOT`, which
  the content loader calls once `byId` is populated — **share links must be added before the
  content split**, or `split_content.js` fails with "router boot wiring: found 0 occurrences".
- **Fonts are self-hosted** (`fonts/*.woff2`, 6 faces, 136 kB, precached in `CORE`). Built by
  `scripts/build_fonts.py`, applied by `scripts/self_host_fonts.js`. **Never point them back at
  `fonts.googleapis.com`** — `sw.js` skips cross-origin, so that was the one thing it could
  never cache. There is an Inter **`symbols`** face because Google's `latin` subset has no
  `→ ≥ ≤ ₂ ⁺` — `→` alone appears 585× and was silently falling back. **Run
  `python3 scripts/audit_font_coverage.py <site-root>` after any content change**: an
  uncovered character does not error, it just renders in the wrong font mid-sentence.
- **`RC_SHARE_ORIGIN`** is the origin a *shared link* points at (pinned to the public site),
  as distinct from `RC_ROOT`, which is where assets load from. Change it when
  `roundscodex.com` becomes canonical.
- **Share button** — on every condition page beside the ICD-10 pill, added by
  `scripts/add_share_button.js`. `rcShare(id)` calls `navigator.share` **synchronously from
  the tap** (Safari rejects a share that has left the gesture) with `{title, text, url}` —
  `text` is what makes iOS Messages show the name; `title` alone sends a bare URL. No sheet
  (desktop, http) → copies the link. **Its colour is `--accent` (the MODE), the ICD pill's is
  `--sec` (the CATEGORY, set inline on `.pad`)** — they are meant to differ.
- **Section links (`/s/<slug>`)** — a Share button in the library count row, shown only when a
  specialty chip is selected. Added by `scripts/add_section_share.js`. Category names are
  slugged (`Renal & GU` → `renal-gu`); the script asserts the 21 slugs are distinct. The link
  carries **no mode** on purpose — the section list is identical in all three.
  **Any new one-segment route must be added to the `RC_ROOT` regex** (`/^\/(c|s)\//`) or
  `<base>` becomes that folder and every `content/*.json` 404s — the app then boots to
  "Content didn't load" with no page error, because the loader catches it.
- **Scroll restore on Back** — `go()` saves `window.scrollY` onto the stack entry it leaves;
  `back()` passes it to `paint(y)`, which scrolls there instead of to 0. Added by
  `scripts/add_scroll_restore.js`. **The offset is an argument, not something `paint()` reads
  off the entry** — `paint()` is also called by `setMode()`, the clear-data action and the
  content loader, and any of those restoring a stale saved offset would teleport the user.
  Forward navigation, `root()` and everything else still start at the top.
- **Gallery links (`/g/<id>`)** — Share button in the gallery header, added by
  `scripts/add_gallery_share.js`. A shared gallery seeds `library → detail → gallery` so Back
  isn't a dead end. Third one-segment route.
  **Bare `/g/` is the gallery INDEX** (added 2026-08-02 by `scripts/add_galleries_index_share.js`,
  seven asserted surgeries), the way `/x/` is the calculator index beside `/x/<id>`. **The
  `RC_ROOT` regex needed no change** — it matches the letter plus a slash, not letter-plus-id, so
  `/g/` was already covered; a genuinely new letter still would. The button reuses **`.g-share`**,
  the icon button on a single gallery's header — same glyph, same 34px square, same `--accent` —
  rather than a second share style on two pages one tap apart. `aboutHead()` gained an optional
  third argument for it; About, Terms and Privacy pass two and are unaffected. The share text
  quotes the **unfiltered** counts on purpose: the index has a search box and the link carries no
  term, so the filtered count would promise the recipient something they will not see.
- **Clinical Updates (`/u/`)** — purple **CLINICAL UPDATES** button in the library count row (all
  three modes), opening a `clinupd` index page: every specialty with updates, alphabetical, each
  with its year buttons. Added by `scripts/add_clinical_updates_page.js`. Fifth one-segment route,
  so the `RC_ROOT` regex is now `/^\/(c|s|g|r|u)\//`. **Purple is `.respec`'s gradient and white is
  `.allgal`'s fill** — reuse those two rather than inventing values, or the home page stops reading
  as one design. Restyling a dark button white means **pushing dark ink onto its children** too:
  `.res-gsub` and `.res-arrow` inherit light-on-dark values and vanish otherwise. **Sort specialties
  by display NAME, not code** — anes/cards/derm/em/fm happen to sort alike, so a code sort looks
  right until `ent` (Otolaryngology) or `nsg` (Neurological Surgery) gets content.
- **`.pad` reserves 112px for the fixed `.nav` bar; `.res-wrap` did not** until 2026-07-30, so the
  last element of every resident-mode page sat under the bar when scrolled to the end. Invisible on
  long lists, total on a short page. Any new full-page wrapper needs that clearance.
  **`.pad` is bottom padding ONLY** — `.pad{padding-bottom:112px}` is its whole rule, and neither
  `.app` nor `#screen` supplies horizontal padding, so every view provides its own. A page built on
  `.pad` alone renders flush against both screen edges. Use `.res-wrap` (16px + the 112px) instead.
- **Clinical Calculators (`/x/`, `/x/<id>`)** — shipped live 2026-07-31. Ten calculators
  (BMI/BSA, MAP, Wells DVT, Wells PE, PERC, CHA2DS2-VASc, HAS-BLED, CURB-65, qSOFA, weight-based
  dosage practice) in `content/calculators.json`, wired by `scripts/add_calculators.js` (twelve
  asserted surgeries, refuses to run twice). Arithmetic lives in `scripts/calc_engine.js` and is
  **inlined** by the patcher, so the shipped code is the tested code — edit there, re-run
  `scripts/test_calculators.js`, then re-run the patcher. Sixth one-segment route, so the
  `RC_ROOT` regex is now `/^\/(c|s|g|r|u|x)\//`.
  - **It is the fifth NAV TAB, replacing "Ask Rounds Codex"** (the user's call, 2026-07-31). Ask is
    not orphaned: the block at the bottom of every condition page calls `go('ask')`. Before removing
    any nav tab, find the view's other entry points — a view with no way in is invisible, not broken.
  - **`.nav button` is already `flex-direction:column`**, so a nav icon sits above its label with no
    new styling. Tabs are `flex:1` with `min-width:auto`, so the **longest single word** in any label
    sets a floor on every tab's width — "Clinical Calculators" wraps to two lines at any size, so its 10px is chosen to keep
    the ROW even, not to stop the wrap. Measure at
    375/390/430px, not just one. ("OR / Peri-op" wrapping at 375/390 is pre-existing.)
  - **A back arrow on a nav-bar root must call `navBack()`, not `back()`** — the stack is one deep
    there and `back()` is a dead control. `navBack()` already exists for this, and beats a hard-coded
    `root('library')` because a shared `/x/<id>` link seeds real history behind the page.
  - **`activeRoot` in `paint()` needs a case for any sub-view**, or the tab un-highlights the moment
    you open one — `calcone`→`calc`, the same way `rxdrug`→`rx`.
  - **`verify_sw.js` derives the content-file count from the loader's own FILES list**, so an eighth
    file does not fail a correct worker; the hard-coded 7 in `audit_app_e2e.js` still says "7" in its
    output line and is now cosmetic.
- **US spelling is the app's convention** (edema 729:78, anesthesia 236:38, hemo 1601:45 across the
  shipped content), though existing content is mixed. Normalise new copy — but **hold journal names
  back from the sweep**: `Thromb Haemost` and `J Thromb Haemost` are the real titles, and a citation
  Americanised is a citation made wrong.
- **Guideline links (`/r/<spec>-<year>`)** — Share button on a Clinical Guidelines year page, added
  by `scripts/add_guideline_share.js`. **Hyphen in the URL, pipe in the nav stack** (`resguide` ids are
  `"anes|2025"`); a pipe percent-encodes to `%7C` in a shared link. Splits on the trailing four
  digits, so a hyphenated specialty code is safe. **`rcSyncURL()` needs a case for any new view
  too** — it only rewrites the address bar for views it knows, so without one a shared link's URL
  snapped straight back to `/` when `boot()` called it and a reload landed on the home page.
- **Gallery PDF download** — `rcGalleryPDF(id)`, wired by `scripts/wire_gallery_pdf.js`. The
  button was a `toast()` stub for months while all 44 PDFs existed on disk. **Pass the id from
  `galHTML`'s argument, not the global `GID`** — `GID` is set only by `openViewer`, so it's
  `null` on a gallery you haven't opened a page in. `galleries.json`'s `pdf` is root-relative
  and is NOT resolved through `base` (several galleries have a non-empty `base` that would
  break it).
  - **A SECOND copy of that button lived in the viewer overlay and stayed a stub until v72**
    (2026-08-08), reported from an iPhone as "the download does nothing". Its onclick was
    `toast('Downloads the gallery PDF')` — a placeholder that toasts a *description of what it
    would do*. **A stub whose whole behaviour is a toast is indistinguishable from a working
    handler that toasts and then fails**, which is why it survived so long and why a test
    asserting "a toast appeared" passes on the broken build. `scripts/verify_gallery_pdf.js`
    instead intercepts `HTMLAnchorElement.click` and inspects the anchor the handler built; run
    against the pre-fix file it fails and names the defect ("built 0 download links").
    Fixing one copy of a control is not fixing the feature — **grep for the other copies.**
  - **`GID` IS the right argument inside `openViewer`'s markup**, which is the exact reverse of
    the trap above: `openViewer` assigns `GID=id` as its first statement, so within the overlay it
    is always the open gallery. The trap is reading `GID` from `galHTML`, which renders before any
    page has been opened.
  - **`rcGalleryPDF` needs `target='_blank'`, for the same reason the condition-page PDF export
    does** — added v72. On iOS Safari often ignores the `download` attribute and *navigates* to the
    file, and without a throwaway tab that navigation lands in the app's own tab, which is the
    setup for the WebKitBlobResource failure. A new tab is also where iOS surfaces the PDF **with
    its share sheet**, which is what a reader tapping a download button expects to see. The
    gallery-page button had shipped without it, so wiring the viewer button alone would have
    fixed "nothing happens" and still not produced the share sheet.
  - **`target='_blank'` moves the PDF from the worker's asset branch to its NAVIGATE branch**, and
    that branch buffers the whole body and falls back to the cached HTML *shell* — so a failed read
    would render the app in a tab opened for a PDF. **This was left alone deliberately**: measured
    through the live worker the PDF returns byte-exact (1,937,012 bytes, `%PDF-`, right content
    type), so it is reasoning rather than a reproduced failure, and `sw.js` is not the file to
    change on a hunch. Revisit only with a reproduction.
  - **A LINK share can never offer "Save to Files"** — reported 2026-08-08 as a missing option in
    the share panel. `rcShareGallery` passes `{title,text,url}`; iOS only shows Save to Files, and
    only attaches a document to AirDrop/Messages/Mail, when the payload contains a **File**. The
    tells that a sheet is a link share: the Safari compass icon, the site as subtitle, and "Add to
    Reading List". **Read the sheet before assuming the handler is broken** — twice now a working
    control has been reported as a bug because the sheet did not carry what was expected.
  - **The PDF button shares a File as of v73**, which is the sheet that has Save to Files. Three
    parts, each a branch with a test in `scripts/verify_gallery_pdf_share.js`:
    **the fetch starts on `pointerdown`**, because `navigator.share` must be reached while the tap
    still counts as user activation and awaiting 2–5 MB inside that window is what breaks it;
    **`AbortError` returns silently**, because a swiped-away sheet is a decision and falling back
    there hands the reader a download they just declined; and **the fallback is the v72 new tab**,
    with `navigator.canShare` feature-detected synchronously against a one-byte stand-in `File`
    before anything is fetched. The guard fails seven checks on the pre-v73 build.
  - **The header's link share is deliberately NOT the PDF share.** It exists so a colleague can be
    sent a link that opens the gallery; attaching several megabytes changes what the button means.
    Two controls, two payloads — keep them apart.
  - **iOS cannot be tested from a session** — no WebKit, no device. Everything above was driven in
    Chromium with the share API stubbed, so whether Safari accepts a share after an awaited fetch
    was the physician's test. Design the fallback so a refusal lands on the previously working
    behaviour, and say plainly which part is unverified.
  - **CONFIRMED on an iPhone 2026-08-08: `navigator.share({files})` DOES work after an awaited
    fetch**, with the fetch warmed on `pointerdown`. So the activation window is survivable on iOS
    Safari for a multi-megabyte file — do not assume otherwise next time, and do not pre-emptively
    give up on a file share because of the gesture rule.
  - **The gallery header's share button was REMOVED in v74** (physician's call) once the PDF button
    raised a real file sheet: two share-looking controls one above the other, doing different
    things, is worse than one. Consequence, stated because it is invisible in the diff: there is now
    **no way to produce a `/g/<id>` link from inside the app**. The route is untouched, so links
    already shared still open, and `rcSyncURL` still shows `/g/<id>` while a gallery is open, so it
    can be copied from the address bar. `rcShareGallery` is **retained with no call site and a
    comment saying so** — restoring the button is a one-line change; delete the function and it is
    a rewrite. The gallery INDEX (`/g/`) keeps its own `.g-share` button, which is
    `rcShareGalleries` — same class, different control, so **do not grep for `.g-share` and remove
    both.**
  - **A PDF navigation is a DOWNLOAD in headless Chromium, so Playwright reports a 345-byte body
    for it.** That read like service-worker corruption and was nearly reported as one; the control
    — same navigation in a context with no worker registered — returns the same 345 bytes. To
    measure a PDF through the worker, `fetch()` it from inside the page and read the
    `arrayBuffer()`. Run the control before believing a number.
- **App icons are GENERATED from `scripts/logo-trim.png`** by `scripts/build_app_icons.py`, never
  hand-made — five outputs (four web + the Play store icon), each with the corner treatment its
  platform wants. **Do not "fix" one icon by editing it**; fix the generator and re-run.
  **The lesson that bought this script:** every shipped icon carried a CROPPED mark with the right
  arc of the ring missing, so the emblem read as a "C" rather than the brand's closed circle. It
  survived from launch until the physician noticed it on 2026-09-16 while uploading to Play.
  **The guard is the bounding box's ASPECT** — a closed ring is square; all four shipped files
  measured **0.78**, and the identical number across four sizes is what proved the crop happened
  once upstream and propagated rather than four separate mistakes. A check that counted bright
  pixels, or tested the centroid, would have passed all four.
  Fixed in v143 (web) and `native/play-graphics/play-icon-512.png` (Play). ~~**iOS still has it**~~
  **— WRONG, corrected 2026-12-01: iOS never had it.** The claim was an inference from "every
  shipped icon" and nobody could read the Xcode project to check. Read at last: the iOS icon
  measures 779 × 791, **aspect 0.98, a closed ring** — hand-made by the physician from the circular
  mark, so it never went through the pipeline that cropped the others. It is a different
  *rendering* (brighter, larger, on black), which is a brand choice and not a defect.
  **The guard is right and the claim about iOS was not derived from it.** And the "fixed" 1024px
  icon generated for iOS was RGBA, which App Store Connect refuses even fully opaque — the corner
  check asserted the VALUES were 255 and never asked whether the channel existed. Now saved RGB.
  **The rest of the brand artwork was audited 2026-09-16 and is CLEAN** — `BRAND-ASSET-AUDIT.md`.
  The crop never spread past those files. It did surface two other inconsistencies: the USMLE
  module's logo was the **wordmark only, no emblem** (`usmle/assets/logo.png`, the same file as
  `preview/assets/logo.png`) — **fixed in v145** by `scripts/build_usmle_logo.py`, which generates
  it from the same `logo-trim.png` as the icons; and the **landing site's apple-touch-icon is a
  different icon design** from the app's — thick solid ring vs the glowing thin one. The second
  lives on `main` and belongs to that conversation.
  **Keying the lockup onto a page is not a resize.** `logo-trim.png` is RGB on a near-black ground
  and `.brandimg` carries a `drop-shadow`, which is cast by the **alpha shape** — so an opaque paste
  gives a glowing rectangle, and keying at alpha 0 is not enough either, because the corner patches
  read 10–24 and leave the rectangle at ~9%. Take the floor from the **corner patches, never the
  whole border**: the ECG trace leaves the frame at the bottom edge and reads 255 there.
- **Link-preview cards** — the `<head>`'s `og:`/`twitter:` block (v140, `scripts/add_og_tags.js`) is
  wrapped in **`<!--RC_OG-->` … `<!--/RC_OG-->`**, and a Netlify Edge Function
  (`netlify/edge-functions/route-previews.js`, generated by `scripts/build_route_previews.js`)
  swaps everything between them per route for a recognised preview crawler — 394 routes, v142.
  **Any new `og:` tag must go INSIDE the sentinels**: one placed after the closing sentinel survives
  the swap and, being later in the head, wins. `scripts/verify_route_previews.js` asserts exactly
  that, and is in `preflight.sh` under web mode.
  **Regenerate after any content change** (`node scripts/build_route_previews.js <web-clone> --apply`)
  — the table is baked from `content/*.json`, so a new condition ships without a card until you do.
  **It is gated on the crawler user-agent on purpose.** Rewriting HTML at the edge buffers and
  decodes the body; index.html is 756 kB raw against brotli on the wire, so transforming every
  request would cost a phone five times the bytes on the one route users actually open. A browser
  navigation returns early, untouched. An unrecognised agent falls back to the site-wide card, which
  is the pre-v142 behaviour — the failure direction is safe.
  **Which UA iOS Messages sends cannot be checked from a session** (no iOS, no WebKit). If a real
  share shows the generic card, the fix is one string in `CRAWLERS`.
  **SEEN 2026-12-03: a condition link sent by iMessage drew a card titled "Heart Failure (CHF)".**
  The page never sets a title of its own (`document.title` appears nowhere in `index.html`), so
  that name can only have come from the edge function — Messages is being recognised.
- **Deep search** — `scripts/add_deep_search.js`. Searches tagline + all nine body fields +
  the 440 gallery page titles, ranked, with a match line on each card saying where it hit.
  **The index must strip `<b>` tags**: authored markup means a raw index makes "b" match all
  181 conditions and breaks real phrases across tags. While a term is present the list renders
  **flat in score order** — category grouping fights relevance. `refs` is excluded on purpose
  (citations match author names).
- **Spaced review** — `scripts/add_review_queue.js`. `RC_REVIEW` (`rc.review.v1`), Leitner
  boxes `[1,2,4,8,16,32,64]` days, self-graded Again/Good/Easy. **Bookmarks are the enrolment
  signal** — no second gesture. Un-bookmarking drops an item from the queue but keeps its
  schedule. **Dates are local `YYYY-MM-DD` compared as strings** — ms arithmetic on a 24h day
  gets DST wrong and shows items a day early. "Again" re-queues at the END of the session;
  immediate re-show is recognition, not recall. The Library card renders into `#revCard` and is
  empty when nothing is due. **Offline gallery caching was deferred to the App Store pass.**
- **Condition audio (`RC_AUDIO`)** — narrated bar under the quiz/gallery row, built by
  `scripts/audio_player.js`, installed by `add_condition_audio.js` and upgraded thereafter by
  `scripts/upgrade_audio_player.js` (the installer refuses to run twice, correctly — it is an
  installer, not an upgrader). **See the count below — 13 recordings as of 2026-08-03.**
  - **There is ONE `Audio` element for the whole app** (`RCAP_EL`), not one per player node,
    and a `.rcap` node is a *view onto it*. This is load-bearing for four separate features:
    playback must survive the navigation that shows the next recording; **a freshly created
    element has no user gesture behind it, so Safari rejects `.play()` and the next track
    silently never starts**; iOS surfaces one media element per page as the now-playing item,
    so a per-node element loses the CarPlay session at every navigation; and two elements
    means two recordings talking over each other.
  - **31 recordings live as of 2026-08-08 (v70): Cardiac 13/13, Respiratory 10/10,
    Endocrine 8/13.** Which five Endocrine conditions are still missing: get it from `--list`,
    not from memory. **`rcapOrder()` builds the chain from `DATA` order
    filtered by `RC_AUDIO`, not from key order**, so where an entry sits in the literal is
    cosmetic.
  - **Use `scripts/add_audio_recording.js <site-root> <id> <title> <file.mp3>`** — do not hand-edit
    the `RC_AUDIO` literal. It walks the MP3 frames for the duration (validated against the shipped
    `chf.mp3` to 8 microseconds), inserts in DATA order, and hard-errors rather than overwriting an
    existing path. `--list` prints every recording with its forward and chain targets.
    `scripts/verify_condition_audio.js` then checks each bar against what `RC_AUDIO` declares.
    **Its warm-up page is load-bearing**: the first page in a cold context is still fetching
    `content/*.json` when a short wait expires, so the bar has not painted and a good build reads
    as broken. If it ever reports exactly one failure and it is the first id in `IDS`, suspect the
    harness.
  - **Forward is scoped to the MODULE, so there are now THREE dead forward buttons**, not one —
    `hyperlipidemia` (last Cardiac), `osa` (last Respiratory) and `cushings` (last Endocrine). All
    by design. Continuous play still crosses categories in DATA order, so `aortic-stenosis` → copd
    and `pe` → endocarditis.
  - **`assets/audio` is 180 MB.** Deliberately absent from `sw.js` `CORE`, so it costs web visitors
    nothing at install — but it is most of the budget for getting the native download under 250 MB.
    Settle whether that build streams rather than bundles before the last Endocrine five land.
    Three superseded files (`afib.mp3`, `cardiac-arrest.mp3`, `hyperlipidemia.mp3`) are still on
    disk and referenced by nothing.
  - **A re-record gets a NEW FILENAME** (`afib-2.mp3`), never a new body at the old path:
    `/assets/audio/*` is served `immutable` for a year. **This applies to a mis-mapping too** —
    hyperlipidemia and cardiac-arrest shipped under each other's names on 2026-08-03 and the fix
    was `-2` filenames, not a rename, because a device that had already fetched the wrong bytes
    would keep them until 2027. Swap **`src` and `duration` together**: duration draws the
    scrubber and the CarPlay progress bar, so a src-only swap leaves each entry advertising the
    other's length.
  - **A recording cannot be identified from the file.** ElevenLabs exports carry no title tag
    (only `TSSE: Lavf...`), and audio cannot be listened to from a session, so which file is which
    rests entirely on what the physician says. Ask, or state the assumption loudly — do not infer
    it from upload order, which is how the 2026-08-03 swap happened.
  - **`RCAP_EL` is `null` until the first tap** — it is created inside the Play handler, because a
    freshly built `Audio` has no gesture behind it. A headless test must click the real control;
    reading `window.RCAP_EL` before that reports "no audio element" on a working build.
  - **A fresh browser context hits the `#rc-gate` disclaimer**, which swallows every tap until
    `#rc-gate-ok` is clicked. Any Playwright test that clicks anything must dismiss it first.
  - **This reverses the earlier "stop audio when the view repaints" rule.** Navigating away
    now keeps playing and the bar re-syncs when you come back. Continuous play and listening
    with the phone locked were the whole point.
  - **CarPlay renders the Media Session, not the page.** Without `navigator.mediaSession`
    metadata + action handlers the head unit shows "Safari" with a dead scrubber and the
    steering-wheel next button does nothing. `setPositionState` is what draws the car's
    progress bar, and it **throws** if position exceeds duration — wrap it. Never set
    `disableRemotePlayback` or route through WebAudio: that keeps the sound on the handset
    speaker with the car connected.
  - Forward is scoped to the module and **neither forward nor the chain wraps** — a wrap on a
    category with one recording restarts the same file and reads as a broken button. The
    chain advances the VIEW only while `stack` top is `detail`, so it cannot yank someone out
    of a quiz or a calculator.
  - **Three extra controls cost the slider ~50px.** Below ~90px of track, four seconds of a
    six-minute recording share a pixel and it cannot be aimed at. Controls drop in a fixed
    order (expand 400, stop 400, in-bar duration 376 — which *moves* to the title row rather
    than vanishing — elapsed clock 336). Measure at 320/360/375/390/414/430.
- **Two swipe handlers exist in `index.html`, and they had different guards.** The
  `document` one (library, resident specialty) has always ignored gestures starting on a
  control; the `#screen` one that browses conditions on a detail page ignored **only
  `.flow`** — so dragging the audio scrubber swiped to the adjacent condition. Fixed
  2026-08-01 by mirroring the exclusion list, **plus `touch-action:none` on the slider**.
  Both halves are needed: one stops the app reacting, the other stops the BROWSER claiming
  the drag as a pan first. The `#screen` handler also ignores mouse events within **700ms of
  any touch** — a Playwright test that taps and then mouse-drags measures that guard, not
  your fix, and passes on a broken build. Use a fresh page.
- **Persistence** — `RC_STORE` (bookmarks, best first-try quiz score) and `NCLEX_STORE`
  (exam save/resume, attempt history, mastery), both `localStorage`, both device-local and
  never transmitted, both behind an interface so sync can be added later. Added by
  `scripts/add_persistence.js`, which also inlines `src/report/nclex-report.js` — the NCLEX
  engine's `showReport()` needs `NCLEX_REPORT` present or it silently drops the
  record-this-attempt call.

- **Modes** via `document.documentElement[data-mode]`: `nursing` | `medical` | `resident`
  (`setMode(m)`). Medical accent `--sec:#00c2ff`.
- **Conditions**: `DATA=[{id,name,category,icd10,tagline,...}]`. `byId[id]` lookup. **183 as of
  2026-08-08** (Hip Fracture and Low Back Pain joined MSK & Rheum, taking it to 9).
  Detail page = `detailHTML(id)`; left/right **swipe** browses `DATA` array order (adjacency
  matters — e.g. Hypertension `htn` is placed right before `aortic-stenosis`).
  - Add one with **`scripts/insert_conditions.js <staging.json> <content-dir> --after <id>:<after-id>`**.
    Placement is an argument, not a guess: appending would put a new entry after whatever happens
    to be last in the file. The script is idempotent, checks the entry carries the field set all
    the others share (a missing field renders as an empty section rather than throwing, so it is
    invisible in the app), and refuses a category no existing condition uses.
  - **`content/conditions.json` and `content/quizzes.json` ship MINIFIED — one line, no trailing
    newline.** A hand edit that re-emits either pretty-printed adds ~124 kB of whitespace to a
    file the app fetches at boot and turns a two-entry addition into a whole-file diff. That
    happened here and was caught by `git diff --numstat`, not by any app-level check.
    `insert_conditions.js` infers the indent from the file it read; **check the numstat is 1/1
    after any content edit.**
  - **A right-going touch swipe that starts near the left edge is claimed by Chromium's own
    back-navigation gesture**, which unloads the app — the page returns with `go` undefined and it
    reads as an app failure. `scripts/verify_condition_swipe.js` drives real touch over CDP
    (mouse measures the 700ms post-touch guard instead) and only swipes FORWARD, walking in from
    the condition on each side to prove the same adjacency without touching the edge.
  - `verified:false` keeps the RC VERIFIED badge off; `insert_conditions.js` prints the list.
    **All 183 are `verified:true` as of v132 — checked against shipped content 2026-09-09.** The
    three that were outstanding (`metabolic-syndrome`, `hip-fracture`, `back-pain`) have been read
    and flipped, so the badge is uniform and "clinically reviewed" holds across the whole library.
    This note claimed they were still pending for weeks after they were not: **derive it with
    `node scripts/read_shipped_counts.js <web-clone>`, which reads the content, rather than from
    here.**
- **Galleries**: `GALLERIES={ "<id>": {title, base:"assets/<id>/", pdf, images:[{n,file,
  thumb,title}]} }`. Real artwork renders only for ids in `REALGAL` (the `real` array in
  `content/galleries.json`). **`base` is not uniform on the live site** — see the warning in
  `app-integration-queue.md`; match the existing value for that id or repoint it deliberately.
  `gframe(id,i,mini)` uses `base+thumb` for the grid, `base+file` for the viewer (`openViewer`).
  **Thumbnails are always real files — never point `thumb` at `file`.** 26 galleries shipped that
  way to save upload file count and the galleries index (340 thumbs at once) ended up pulling
  78 MB; `scripts/gen_thumbs.py` + `scripts/repoint_thumbs.js` moved them to a flat root-level
  `gthumbs/<id>-NN.jpg` set at 320 px q82 (12 MB). See `app-integration-queue.md`.
  New galleries use `base:''` with the folder in `file`, so `thumb` can reach `gthumbs/`.
  **The "Download Complete Gallery (PDF)" button is a stub app-wide** — it toasts, nothing more.
- **The gallery viewer CHAINS across galleries** (v59, 2026-08-03, `scripts/add_gallery_chain.js`,
  seven asserted surgeries, refuses to run twice). Last image + right → image 1 of the next
  gallery; image 1 + left → last image of the previous. **Order is `rcGalOrder()` = `DATA` order
  filtered by which conditions have a gallery** — the same rule as `rcapOrder()` for audio, NOT
  `GALLERIES` key order. It **wraps** at both ends of the 83-gallery chain, unlike the audio
  chain. Crossing also rewrites the page under the overlay and the URL; **`paint()` cannot be
  used there — it calls `closeViewer()` first** and would shut the viewer mid-swipe.
  Three pre-existing bugs found while building it, all fixed in the same pass:
  - **The arrows had never worked.** `.varrow` has `onclick="gnav(±1)"`, but `pointerdown` calls
    `stage.setPointerCapture()` and an active capture retargets the derived click to the
    capturing element — so it landed on `.vstage`. Browsing worked *only* by swiping, on every
    build since the viewer shipped. `pointerdown` now returns early on a `.varrow` target.
  - **`pointercancel` was wired to the same handler as `pointerup`**, and a cancel carries
    `clientX` 0 — so `dx = -sx`, always a large negative, and an interrupted gesture jumped to
    the NEXT image whichever way the finger went.
  - **The viewer's "Image N of M" total is written once by `openViewer()`** and never updated;
    only `#vn` changes. Invisible while every gallery has 10 images — it would have gone wrong
    silently the first time one didn't.
  **Chromium's mouse emulation ends a drag with `pointercancel` and no `pointerup`**, so a
  mouse-driven swipe test measures the cancel path, not the swipe path.
  `verify_gallery_gestures.js` drives real touch over CDP. Both suites were run against
  `origin/main` first and fail there.
- **The download PDF is a BUILD ARTIFACT and goes stale.** Reported 2026-08-08: the downloaded
  Cardiac Arrest pages carried the old crosshair logo while the app showed the canonical ℞ lockup.
  The PDF is generated once when the gallery is built; `fix_page_logo.py` later repaints the lockup
  on the page **JPGs** and nothing regenerates the PDF. The viewer reads the JPGs, the download
  reads the PDF, and they drift. **Re-run `scripts/rebuild_gallery_pdf.py <root> <id>` after any
  change to a gallery's pages** — logo repaints, page re-renders, re-sends.
  - **Four galleries were affected: `aortic-dissection`, `cardiac-arrest`, `dvt`, `pad`** — fixed in
    v75. They are exactly the four whose PDF pages are **900×1350**, a geometry the later pipeline
    never used, so **PDF page size is a cheap tell for which generation built it**. `pad`'s PDF was
    larger than its current pages (900 vs 804), which alone proves it was not built from them.
  - **`python3 scripts/verify_gallery_pdfs.py <root>` is the standing guard** (added 2026-08-08 at
    the physician's request). It compares **every page of every gallery PDF against the page the app
    serves** — a broader invariant than "the logo matches", because logo drift was only the symptom;
    it also catches a re-rendered page, a re-sent batch, and a reordered PDF (each page must match
    its OWN source better than any sibling). 100 galleries / 1,000 pages in one run, exit 1 on drift.
    Run it against the pre-v75 PDFs and it flags all 40 pages, so it is not decoration.
  - **Rebuild rules:** page order from `galleries.json`'s `images` array, never a directory glob
    (every batch has arrived shuffled); embedded width = min(existing PDF width, source width), so
    nothing is upscaled and only the logo changes.
  - **No new filename needed, unlike a re-recorded MP3** — `_headers` marks only `/assets/audio/*`
    immutable, so a rebuilt PDF at the same path is revalidated. Check `_headers` before assuming
    the audio rule generalises.
  - **My measurement was wrong three times before it was right, and each wrong answer looked
    credible.** First pass: 91 of 100 — it cropped a fixed pixel box from images of different sizes,
    so it compared different parts of the page. Second, with fractional crops: 88 — still confounded,
    because a 512px PDF page differs from a 1024px source page by resampling blur alone. Third,
    downscaling the source to the PDF's exact size: a clean gap at 4.7 → 20, four galleries flagged —
    but two of those four had the correct logo merely **shifted**, which no plain diff can separate
    from different artwork. The final check **minimises the difference over small translations**.
    The true answer was 4. **When comparing two renderings of the same artwork, control for size,
    then for position, then look at it by eye** — and state the number only after that.
- **Source artwork ships at 1024x1536** (2:3 portrait), JPEG q88 (~440 kB/page). The old
  pipeline downscaled to 800x1200, below what a Pro Max screen shows the viewer at.
  **1024x1536 is the standard — decided 2026-07-29.** Production has started sending some pages
  at 1536x2304; downscale those to 1024x1536 rather than mixing sizes or moving the standard.
  A gallery must ship ONE size: `fix_page_logo.py` now errors on a mixed set and needs
  `RC_PAGE_SIZE=1024x1536` to resample deliberately.
- **Quizzes**: `QUIZZES={ "<id>": {condition, questions:[{q, ch:[...], correct, exp,
  pearl?, why?:[...], img?:[N]}]} }`. Having `QUIZZES[id]` auto-enables the "Take the Quiz"
  button in `detailHTML`. `img:[N]` links a question to gallery image N. `why[i]` shows on a
  wrong pick (optional; falls back to generic text). **`exp` is shown only on a CORRECT
  answer** — a wrong pick gets `why[i]` or "That choice is not correct — try again", and the
  user retries. Add a quiz with `scripts/merge_quizzes.js <batch.json> <content-dir>
  --answers <letters.json>`: **always pass the printed answer letters.** `correct` is 0-based
  while every source PDF states a letter, and an off-by-one turns a right answer wrong with
  nothing downstream able to detect it. The validator also checks `why[]` aligns with `ch[]`
  (and is empty at `correct`), and that no `img` points past the end of the gallery.
- **Every condition has a quiz (183/183, 1,840 questions) as of 2026-08-08** — the invariant is
  the point, so a new condition needs 10 questions in the same commit or coverage breaks. Pass
  `--answers` only for a PDF transcription; an authored batch has no printed letters, and
  generating a letters file from the indices you just wrote is circular. **Two of `qa_quizzes.js`'s
  heuristics fight a coding question**: it compares the explanation against each option by word
  overlap, so an item whose correct answer is a bare code list ("M54.50, M54.51 or M54.59") scores
  a *distractor* as the better match and it flags a false positive. Give the correct option enough
  prose to win the overlap and re-derive `correct = ch.indexOf(text)` — do not just silence it.
  **After `balance_answers.js`, check the answer TEXT survived the rotation**, not that the file
  still validates: the rotation rewrites `ch[]`, `correct` and `why[]` together, and a bug there
  marks a distractor as the answer while every structural check still passes.
  **`scripts/audit_module_quiz_gaps.py` sweeps the bank for two defect classes found 2026-08-08.
  Its calibration numbers are in the docstring and are the point** — a checker's worth is what it
  found, not what it was for. `--check C2 --gate` is a real guard (one duration stated two ways in
  one module: fails on the pre-fix content naming the back-pain defect, passes after, one listed
  false positive). `C3` (two numbers on one subject) is a **review aid, not a gate** — 12 hits over
  183 modules, 8 distinct, and reading all 8 by hand found one worth changing.
  **`C1` does not work, and the useful result is the negative one — do not rebuild it.** Scoped to
  the whole question, "an abbreviation the module never introduces" gives 225 hits at ~0.4%
  precision, because **a distractor referencing untaught material is how a distractor WORKS**.
  Scoped to the correct answer's own rationale it gives 0 hits on the pre-fix content as well as
  the shipped content, so it would never have caught anything. It does establish one invariant
  worth stating (no correct answer's rationale turns on an abbreviation absent from its module),
  but the defect it was built from — the Hip Fracture quiz marking prolonged **NPO** incorrect
  while the module never mentioned fasting — lived in a **distractor**, and that class is
  **NOT MECHANISABLE**: deciding whether a distractor is *eliminable from the module* is a reading
  judgement. **Accepted as a known gap (physician's call, 2026-08-08)** rather than papered over
  with a noisy checker; new content is covered by the physician's own review. Found originally only
  because a gallery page happened to give bad fasting advice, which is not a systematic route
  either — so if a quiz option ever looks unanswerable from the module, that is a real finding and
  no tool will have flagged it.
  (historic) **181/181, 1,820 questions as of 2026-07-29.** 24 were
  transcribed from the physician's PDFs; the rest were authored from each condition's own module
  text by agent fan-out. Pipeline: author to `quizzes-staging/authored/<file>.json` →
  `scripts/qa_quizzes.js` (must hit 0 failures) → `scripts/balance_answers.js` →
  `scripts/merge_quizzes.js` → `scripts/audit_quiz_bank.js` bank-wide. See
  `quizzes-staging/authored/README.md`. **Three traps, all of which have bitten:** (1) ten
  questions in a row land on the same letter — one quiz shipped 10/10 at B, and the *first* fix
  made it worse by spreading evenly round-robin so every quiz read A B C D E A B C D E; the
  balancer now shuffles from a per-quiz seed. (2) Rewriting a `ch[]` array reorders the options,
  and not re-deriving `correct` marks a **distractor** as the answer while every structural check
  still passes — capture the answer TEXT, then `correct = ch.indexOf(text)`, and rebuild `why[]`
  keyed by option text. (3) A correct answer much longer than its distractors is pickable without
  knowledge; threshold calibrated against IBD at ~1.2x. **No independent medical re-read has been
  done** — authors checked their own work.
- **Resident mode**: `RES_DATA` (array, each `.sec`=specialty code), `RES_ACTIVE` (Set of active
  codes), `RES_SECTION2_TITLE` (code→"Top X…" header), `RES_SPECIALTIES` (`[{id,n}]` picker),
  `RES_COND` (conditions per specialty). `resSpecHTML(spec)` renders a specialty page: section-2
  title first, then "Relevant Conditions". 23 base specialties + Cardiology; ~1308 entries.
- **USMLE mode** ships as a SEPARATE page at `/usmle/` (not inlined, to avoid doubling the big
  file). Medical mode has a "USMLE PREP" button → `/usmle/`. That page has its own back arrow
  and no bottom control bar.

## USMLE question bank (this repo)
- `data/usmle-step1-b*.js`, `usmle-step2ck-b*.js`, `usmle-step3d1-b*.js`, `usmle-step3d2-b*.js`
  (43 bank files). `preview/` wires them for local testing; `applive/usmle/` is the deployable copy.
- **Item schema**: `{id, system, discipline, topic, difficulty, anchor, vignette, lead,
  options[5], answer(0-4), exp, why[5]}`. Rule: `why[answer]` starts "Correct"; no other does.
- **Exam maxes** (all built): Step 1 = 280, Step 2 CK = 318, Step 3 Day 1 (FIP) = 232,
  Step 3 Day 2 (ACM) = 180. Total 1,010 (+13 CCS deferred).
- **Illustrations**: `RC_ILLUS[id]` registry, merged across `illus-p*.js` (later wins). `<img>`
  → "IMAGE" badge, `<svg>` → "SCHEMATIC". 231 items illustrated. `illus-real.js` loads last so
  approved real images override schematics.
- **197 of the 231 now use real generated images, live as v65 (2026-08-04).** The 34 that stay
  vector are all deliberate: 32 ECGs, the genetics pedigree (`s1-0002`), and `s2ck-0245` (lichen
  sclerosus — Higgsfield returned `nsfw`, a moderation refusal, and refunded it). **Nothing renders
  as a bare text box any more.**
  - **A generated image can be the MIRROR of its own specification.** `s2ck-0162` came back with the
    femoral neck fracture on the patient's LEFT while the vignette says right four times and the
    figure caption rendered beneath it reads "displaced right femoral neck fracture"; `mustShow`
    demanded the right neck fractured and "intact, normal left hip for comparison". Shipped
    horizontally flipped. **Check for a burned-in laterality marker or scanner overlay before
    flipping anything** — zero bright pixels in every margin band is what made it a reflection
    rather than a fabrication. `s2ck-0077` carries an "R" plus scanner text and must never be flipped.
  - **Leading with the no-text prohibition works.** `s3-0365` and `s1-0247` were re-fired with the
    instruction moved to the FRONT, stated positively ("a raw scan before any reporting markup")
    and the diagnosis lowercased; both came back clean. All 189 originals already ended with "no
    text, no labels" and 3 ignored it, so the failure is stochastic — position and framing shift
    the odds, they do not remove the need to look.
  - **`--verbatim-max-kb` cuts both ways.** At 338 kB `s1-0114` sits just over the threshold, so a
    re-run re-encoded an already-reviewed image for a 215-byte change. Restore any file the
    incorporation touches that it had no reason to.
- **(historic) 189 as of v54 (2026-08-03).** `usmle/img/<id>.jpg`,
  24 MB, longest side 1024 (the module never displays one wider than 700 CSS px). Pipeline:
  `tools/prepare-usmle-images.command` (shrinks on the physician's Mac — the masters are ~6 MB
  each and the CDN is unreachable from a container) → `tools/stage_by_cdn_name.py` →
  `tools/incorporate_images.py` → `scripts/verify_usmle_illus.js`. **Not in `sw.js` `CORE`** on
  purpose: network-first with opportunistic caching, so 24 MB is not precached on install.
  - **A bulk gallery download is named after the GENERATION, not the question**
    (`hf_20260729_190645_....png`). `generated-image-urls.json` maps id → URL and the URL basename
    is that stem, so the mapping is exact — `stage_by_cdn_name.py` does it. Never infer it.
  - **Do not pair a leftover file with an unclaimed id because both are unaccounted for.** That
    exact case arose: one spare file, one id with no image, and they were unrelated (a histology
    photomicrograph vs. `s2ck-0162`'s AP pelvis radiograph). The tool refuses and says so.
  - **The delivery contained 8 earlier takes of re-fired prompts.** Those stems are in
    `superseded-image-urls.json`; using one silently restores the version review rejected.
  - **`--verbatim-max-kb` exists because "already a JPEG" is not "already optimized"** — three
    delivered files were 500 kB at 1024 px.
  - **Generated images arrive with defects that no structural check can catch.** Three had the
    diagnosis printed on them (`s3-0365` "WILMS TUMOR", `s1-0030` "bite cells/blister cells",
    `s1-0247` "ECTOPIC GS") — a label naming the finding makes the item free. Five were rendered
    as a photo of a framed radiograph on a wall (`s1-0206`, `s1-0236`, `s2ck-0086`, `s2ck-0101`,
    and `s2ck-0144` as a curled ECG strip on a desk). Three disagreed with their own prompt on
    plane or panel count (`s1-0206` coronal not axial; `s3-0025` and `s3-0137` four panels instead
    of two views). **Read a contact sheet against each item's `modality` string** — a per-question
    label like `LA/RA/RV/LV` or "WITHOUT/WITH COMPRESSION" is orientation and fine; a label naming
    the answer is not.

## Build pipelines
- **Galleries from PASTED pages — the normal route (`medcodex-gallery-paste` skill).** Use this
  whenever the physician pastes gallery pages into chat, which is how *every* gallery has arrived.
  Step 1 is always `python3 scripts/ingest_pasted_gallery.py --hours 30` — the pastes are in
  `/root/.claude/uploads/<session-id>/` at **full resolution**, and the skill exists because a whole
  session was spent asking for files that were already there. The skill carries the QA checklist
  (every item from a real batch), the verify commands, the deploy-and-prove sequence, and the
  standing rules: never repaint artwork, never point `thumb` at `file`, one page size per gallery,
  commit the masters, and read the app's own module and quiz against the pages.
  `ingest_pasted_gallery.py` dedupes by hash, OCRs each page's own `IMAGE n OF 10` header and footer
  title, and **refuses to stage a set with a missing page or an unresolved duplicate**. Its
  attribution threshold is strict and allowed to FAIL: with two similar galleries in one paste
  window, back-pain p6 scored 0.73 against "Hip Fracture" while hip-fracture p10 scored 0.55, so no
  threshold separates them — leftovers go to `--pick`, and do not widen the cut to hide them.
- **Galleries from loose images** (`scripts/add_gallery.js` + `scripts/gen_thumbs.py`): when a
  gallery arrives as ten images rather than a production PDF. Titles must be read off the pages
  visually — the footer's title field is unreliable. `scripts/fix_page_logo.py` replaces a wrong
  logo lockup with the canonical one (`RC_LOGO`, default `logo-trim.png`); the production process
  gets it wrong in a different way most batches, so check every page.
- **Galleries from a PDF** (`medcodex-gallery` skill + `scripts/build_gallery.py` in the skill; a copy is
  version-controlled at `skills/medcodex-gallery/`): approved production PDF → renders pages to
  `assets/<id>/<id>-NN.jpg` + thumbs + compact gallery PDF, then writes the entry **into
  `content/galleries.json`** and adds the id to its `real` list. It detects the split
  automatically and falls back to patching inline `GALLERIES` only for a pre-split project.
  `--base` overrides the runtime path prefix when the files land somewhere other than
  `assets/<id>/`. **Page titles must be read visually** from each
  page's "IMAGE TITLE" box (no text layer in the PDFs); pass them as a plain JSON array.
  `galleries-staging/` holds the 5 Cardiology gallery PDFs + 3 quiz JSONs + title defaults.
- **Real/AI images** (`tools/`): `higgsfield-image-prompts.md` (231) → `build_image_manifest.py`
  → `image-qa.html` (physician gate) → `incorporate_images.py`.
- **Higgsfield generation is LIVE via the MCP connector** (2026-07-29), not the HTTP API — the
  proxy 403s `higgsfield.ai` and the result CDN, so **nothing generated can be fetched or seen
  from this container**.
  **But the images ARE public — corrected 2026-08-02.** `curl: (56) CONNECT tunnel failed,
  response 403` is the **agent proxy refusing CONNECT**, not CloudFront refusing us, and for
  months that was misread as "the CDN requires an authenticated session". The Higgsfield
  sandbox fetches the same URL with a bare `curl -sf` — no cookies, no headers — and gets the
  full PNG. So a harvested URL is downloadable by anyone not behind this proxy, and
  `tools/download-rounds-codex-images.command` (generated from `generated-image-urls.json`)
  pulls all 190 named by question id. **Read a 403 for who issued it before concluding what it
  means.**
  **`show_generations` finally worked on 2026-08-01** once the physician toggled the connector
  on for the chat — 10 prior refusals were the per-chat switch, not the surface. Two pages,
  190 generations, all with URLs; the harvest is complete and 8 job ids are absent because
  those 8 failed at generation (174 spends, 8 near-instant refunds).
  **Higgsfield's `sandbox_exec` truncates stdout** at roughly 20 KB (`"truncated": true`), so
  base64-through-stdout is not a viable transport for images — about 15 KB of binary a call. Review happens in the user's Higgsfield gallery, or via
  `tools/build_review_page.py`, which emits ONE standalone HTML the reviewer opens locally
  (remote `<img>`, so it cannot be an Artifact — the Artifact CSP blocks external hosts).
  - **`python3 tools/image_batch_plan.py --status | --next N | --record <id> <url>`** is the
    resume point. It holds the three things that are easy to get wrong: what to skip, the
    aspect ratio per modality, and what is already done (`tools/generated-image-urls.json`).
  - Cost is **2 credits per image at either 1k or 2k**, so always ask for 2k.
  - The server silently substitutes **`nano_banana_2`** for a `nano_banana_pro` request.
  - **`isECG` in the manifest is incomplete** — `s1-0012` and `s1-0061` are ECGs it misses, so
    `image_batch_plan.py` matches modality text as well. Fix in `build_image_manifest.py`.
  - As of 2026-07-29: **24 of 198 eligible generated, 174 left (~348 credits).** 32 ECGs and the
    genetics pedigree are excluded on purpose — keep the app's vector versions.
- **Connector caveat:** a connector can read `connected: true` while `enabledInChat: false`, which
  means authenticated but switched off for THAT conversation. Re-authorising the account does not
  fix it; the per-chat toggle does. Check with `ListConnectors` before concluding anything is
  broken. Higgsfield flipped off repeatedly in one session this way.
  **Most of the time it is not that connector — it is ALL of them, and it self-heals.** On
  2026-08-01 Google Drive (8 tools), Higgsfield (81), Netlify (11) and Supabase (29) went away in
  one event and came back in one event, 129 tools together; Drive returned under a *different*
  `installedServerId`, i.e. the session was rebuilt rather than a token expiring. Connector traffic
  in a cloud session goes through Anthropic's servers, not the container network — which is why
  Netlify's MCP works while `curl rounds-codex.netlify.app` is 403'd — so it is one long-lived
  remote session that occasionally drops and takes every connector with it.
  **Read the three states before acting**, because they present identically as "the connector is
  broken": `connected:true, enabledInChat:false` = on but off for this chat (per-chat toggle);
  `connected:false` = genuinely deauthorised (re-authorise); `connected:null` = status unknown
  (re-check, do not act). There is no user-side fix for the transport drop — wait and re-check.
  **A MID-CONVERSATION RETOGGLE DOES NOT REACH A RUNNING SESSION — measured 2026-08-08.** The
  physician toggled Netlify on three times in one session and `ListConnectors` read
  `enabledInChat:false` after every one, with `ToolSearch +netlify` returning nothing each time. So
  the connector set looks resolved **when the session starts**; the one time a toggle appeared to
  work mid-chat (Higgsfield, 2026-08-01) is not reproducible. **Do not ask the physician to toggle
  more than once** — after that it is wasted effort and reads as being sent back to a switch that
  does nothing. The reliable route is a NEW conversation with the connector already on.
  **Never let a deploy's confirmation depend on the connector being up.** `/version.txt` works from
  any browser, and Netlify's failed-deploy email is out-of-band from the connector AND the session.
  **This is now PROVEN end to end, not just advised (v79, 2026-08-08).** With Netlify off for the
  chat, a push was verified by: `verify_sw.js` + a headless boot on the shipped bytes before
  pushing, then `git show origin/main:<path>` for version.txt / sw.js `CACHE` / `_headers` / the
  edited content field after pushing, then the physician opening `/version.txt` on an iPhone and
  seeing the stamped string. That is the whole procedure — use it and stop chasing the connector.
  `/version.txt` also carries an explicit `Cache-Control: no-cache` from v79; before that it
  inherited a Netlify default that cannot be tested from inside the container.
- **Resident content** (`medcodex-resident-buildout` skill): `resident-staging/` has the 1308-entry
  master + wiring snippet.
- **Clinical guidelines** (`guidelines-staging/`, `scripts/merge_guidelines.js`): the "Updated
  Clinical Guidelines" subsection on a Resident specialty page. Data lives under a `guidelines`
  key in `content/resident.json`, NOT an eighth content file (that would mean editing the loader's
  FILES list and `sw.js` CORE). Staging entries carry a `verify` block that the merge **requires
  and strips** — review material, never app content. Anesthesiology is coded **`anes`**. Years sort
  **ascending**, so 2025 sits above 2026 (specified; not newest-first like the rest of the app).
  Built by `scripts/add_clinical_guidelines.js` + `scripts/add_guideline_share.js`.
  **Live for all 25 specialties (470 entries) as of 2026-08-02** — `vasc` was the last, at 2025=8
  and 2026=7.
  **An entry can be wrong in both directions at once.** The vascular thrombectomy entry overstated
  its design (a propensity score matched analysis called "multi-center randomized") *and*
  understated its result (superior called "equivalent"). Fixing only the design would have left it
  wrong the other way. One error found is not a reason to stop reading.
  **Understatement is a real failure mode, not a safe one.** The limb preservation entry weakened a
  BEST-CLI trial analysis into "national outcomes data" and 40% (HR 0.60, p=0.005) into "30%+", and
  dropped the mechanism — early podiatry, more minor limb-sparing surgery — that tells a reader what
  to build. Check figures that sound modest, not only ones that sound big.
  **Aspirational content cannot be corrected into shape** — the correction would be deleting the
  claim. Vascular 2026's remote ischemia monitoring entry described continuous outpatient TcPO2
  surveillance as routine PAD practice; it is early-stage research and the SVS still recommends
  ABI/duplex. Dropped rather than merged.
  **`build_corrections_summary.js` throws on a year-keyed staging file** — `id-guidelines.json` is
  `{2025:[],2026:[]}`, not a flat array, so it was silently dropped from the argument list and 17
  Infectious Disease entries were missing from `CORRECTIONS-all.md` for weeks. Split it by year on
  the way in.
  General Surgery is coded **`gs`** and displays as "Surgery (General)", so the name sort puts it
  after Radiology, not under G.
  **`thoracic` 2025 has 9**: the STS POAF guideline was submitted under both years and is a 2026
  publication, so it lives on 2026 only.
  A single-year specialty should **omit** the other year, not ship `2026: []` — an empty array
  renders a "Coming soon" button. `prev` shipped that way for one deploy before its 2026 arrived.
  **`prev` 2026 has 7**: four submitted entries repeated its own 2025 list.
  Reachable from the home page via the purple CLINICAL UPDATES button and at `/u/`.
  **`pmr` has 8/3, not 10/10**: the two submitted PM&R lists were 9/10 the same studies, so each
  distinct item went to the year its development actually belongs to (three verified 2026, eight
  2025 or earlier). When two year-lists for one specialty arrive nearly identical, date each item
  rather than shipping the same study under both buttons.
  The index sorting `Neurological Surgery` before `Neurology` is the live proof that the name sort
  matters: a code sort would put `neuro` before `nsg` and be wrong.
  **Watch for wrong-body and wrong-term titles**, not just wrong drugs. The body text is usually
  right while the title names something from an unrelated specialty, so it survives a skim:
  `amivantamab` (a lung-cancer bispecific) where anti-amyloid antibodies were meant;
  `trifluridine/tipiracil` (oral colorectal chemotherapy) for ocular surface squamous neoplasia;
  "**Microfracture** & Gene Therapy Scaling" — an orthopaedic cartilage term — on an otology entry;
  and a real AAO-HNS rhinosinusitis guideline credited to **AAOS**, the orthopaedic academy.
  **My prior on odd-sounding claims is miscalibrated — four suspicions, four wrong.** `amivantamab`
  in HNSCC, `nivobotulinumtoxinA`, the proton 10% OS gain, and an antioxidant **fullerene** cream for
  radiation dermatitis (JCO, 132 patients) all read as fabricated and are all real. Search before
  doubting; the failure mode in these submissions is overstated sourcing, not invented science.
  **Do not let a correct earlier finding make you doubt a real later one.** Having established that
  TORPEdO's proton result was toxicity rather than survival, I expected radiation oncology's claim of
  a 10% absolute 5-year OS gain for IMPT to be an overstatement. It is real — a separate MD Anderson
  phase III trial, 440 patients, 90.9% vs 81.0%. Two trials can compare the same modalities and
  report different endpoints; check for a second trial before calling a figure wrong.
  **Do not assume a repeated suspicious name is the same error.** `amivantamab` appeared a third
  time, in ENT, and that one is REAL — OrigAMI-4 (ORR 56%, n=39) and phase 3 OrigAMI-5 are a genuine
  HNSCC programme. Check each occurrence.
  **Every submitted entry must be citation-checked before merging.** Across all 340: 25 stated the
  opposite of the published result, 16 cited studies that could not be found, 20 named the wrong
  study, 73 could not be resolved to a citation, and 12 were clean — the teaching was usually sound,
  the sourcing was not. `CORRECTIONS-all.md` is the running record, regenerated over every staging
  file (`build_corrections_summary.js`); the unsuffixed staging file is always canonical, with the
  physician's original kept as `-submitted` once corrections are approved.
  **Check the regulatory status of any product an entry recommends.** The worst single entry found
  was plastics 2026 presenting clinical-grade **exosomes** as established surgical adjuncts: no
  exosome product has FDA approval for aesthetic use, administering unapproved biologics violates
  federal law, the FDA has issued warning letters to administering physicians, and reported harms
  include blindness and tumour formation. Autologous PRF and nanofat are fine; the submission
  grouped all three, which is how the unapproved one travels. Same class of check caught a
  **paediatric safety inversion**: the omalizumab entry said the drug eases "reliance on strict food
  avoidance" — it does not, and a family acting on that could feed a child an allergen.
  **A protocol journal is not a results journal.** The psychiatry list cited JMIR Research
  Protocols for "results from the landmark CONVOKE Phase 3 trial" — that journal publishes study
  protocols, so the citation and the claim were incompatible on their face.
  **Invented trial acronyms are a recurring failure.** The real LQD trial (lithium versus quetiapine
  augmentation, Lancet Psychiatry 2025) was submitted as "LITH-QUE"; ESTEEM, ANGLE and "iCATSi2i" did
  not resolve at all. Search the acronym before trusting it — a wrong one sends the reader nowhere.
  **One journal cited repeatedly for unrelated topics means the citations are filler.** Psychiatry
  2026 sourced five different entries — fMRI-guided TMS, a ketogenic diet RCT, mirtazapine for
  methamphetamine, postpartum depression subtypes and school-based anxiety care — to the same
  "editorial review on Shanghai Archives of Psychiatry". One of those five (mirtazapine) is a real
  JAMA Psychiatry trial, so the content can be sound while the citation is invented. Check the topic
  against the journal, not just the journal against a list of real journals.
  **Check what the cited publication actually is.** Preventive Medicine 2026 sourced its gut
  microbiome entry to "Healing Holidays Health Journal" — a wellness-retreat travel company — and
  its AI-calcium entry to Definitive Healthcare, a commercial data vendor. A press release also
  stood in for evidence twice (Mass General Brigham News, Lilly investor releases). The microbiome
  entry claimed validated psychobiotic algorithms and microbiome-directed clinical guidelines exist;
  the only FDA-approved microbiome therapies are Rebyota and Vowst, both for recurrent C. difficile.
  **A hyperlink pointing at a journal home page is a tell.** Three Preventive Medicine entries
  cited "The Lancet" or "Lancet Digital Health" with a link to the journal's front door rather than
  an article — and all three were the entries whose specifics could not be resolved. Check the link
  target before the claim; it predicts which ones will not stand up.
  **Say which estimand or assay a number came from.** SURMOUNT-1's weight result is 22.9% under the
  efficacy estimand but 19.7% under the treatment regimen; muvalaplin lowers Lp(a) by 85.8% on an
  intact-particle assay but 70.0% on a conventional apo(a) assay. Both submissions quoted only the
  larger figure, which is a 15-point overstatement against what a clinician's own lab reports.
  **A designation, a proposal and a guideline are three different things.** FDA Breakthrough Device
  Designation is not clearance (CorTec BCI, Paige PanCancer); a bill is not law (PREA reforms); an
  industry-commissioned Delphi is not a guideline (GLP-1 aesthetics, Galderma). Each was submitted
  as the stronger thing. General Surgery 2026 added two more: **conference programming is not a
  practice directive** (SAGES 2026 meeting sessions and the OpiVoid CME course were submitted as
  "SAGES Practice Directives", with an AI gesture ontology described as skill *accreditation*), and
  **a risk score is not an outcome** (the Mayo MBS-vs-GLP-1 cohort measured one-year change in
  *estimated* lifetime ASCVD risk — a calculator projection — and was submitted as proof that
  surgery prevents more cardiovascular events than a GLP-1; no trial has shown that).
  **A relative risk without its reference group can invert the clinical instruction.** The
  colorectal time-to-treatment study's "27% increase in metastasis with delays beyond 4 days" is
  really 4–46 days measured *against treatment within 3 days* — a reference window no elective
  pathway can meet and which in a real cohort is mostly acute obstruction going straight to
  theatre. Shipped as submitted, a trainee would conclude they must operate before staging is
  complete. Always locate the comparator before repeating a hazard ratio.
  **Check whether a trial of *omitting* something was stopped for harm.** General Surgery 2025
  submitted a non-existent trial concluding that prophylactic drains do not help in high-risk
  pancreatoduodenectomy. The real randomised trial (Van Buren, Ann Surg 2014) was terminated early
  by its DSMB because mortality rose from 3% to 12% without drains. Any entry that recommends
  leaving out a drain, a stent, a specimen or a follow-up scan needs that check specifically —
  de-escalation entries are where a plausible-sounding omission does the most damage.
  **A guideline can be cited perfectly and have the wrong recommendations attached.** The
  E-AHPBA–ESSO–Innsbruck consensus (BJS Jan 2026, 113(1), znaf272) was cited exactly right, then
  credited with parenchyma-sparing resection, intraoperative ultrasound and low-CVP anaesthesia —
  none of which it covers. It is about peri/postoperative *management*, and its three strong
  recommendations (prehabilitation, early mobilisation, **avoid routine drains**) were missing.
  Verifying that a document exists is not verifying that it says what the entry claims.
  **A non-significant RCT reported as significant is the commonest single reversal.** IntAct
  (Lancet Gastro Hep 2025, 766 patients) found ICG angiography reduced colorectal anastomotic leak
  10% vs 15%, p=0.087 — submitted as "significantly lowers anastomotic leak rates", with invented
  ASCRS/EAES endorsements. Same shape as the TENSION step-up trial submitted as reducing major
  organ failure when its composite endpoint was flat. Read the p-value and the primary endpoint,
  not the abstract's direction of effect.
  **A retrospective cohort described as a comparative trial cannot support the comparison.** The
  prehospital resuscitative thoracotomy paper (JAMA Surgery Feb 2025) is 601 London cases over 21
  years with **no control arm** and 5% survival to discharge; it was submitted as a trial proving
  scene thoracotomy beats ED thoracotomy. The tell is a "versus" in the description with no second
  group in the methods.
  **The same contaminant drug can reappear in an unrelated specialty.** `trifluridine/tipiracil`
  was a wrong-drug title in ophthalmology, then came back in General Surgery 2025 as
  "**SUNLIGHT** Trial: Watch-and-Wait vs. Total Mesorectal Excision" — SUNLIGHT is its metastatic
  colorectal trial and has nothing to do with rectal organ preservation (that is OPRA and the
  IWWD). Two hits for one drug across two specialties; check a familiar-looking name rather than
  assuming it belongs.
  **No randomised trial exists for every question, and "not found" is sometimes the answer.**
  Watch-and-wait versus TME has never been randomised and probably cannot be — randomising a
  complete responder to surgery does not recruit. When a submission claims an RCT for something
  ethically unrandomisable, that is the signal, not the citation details.
  **Check the trial's STATUS, not just that it exists.** Urology submitted three entries reporting
  results from trials that have not reported: **PROBE**/SWOG S1931 (recruiting since 2021) was
  credited with identifying subgroups that "gain a survival advantage from tumor debulking";
  **WATER IV** (completes July 2027, and whose primary endpoints are continence and erectile
  function, not oncologic) with "eliminat[ing] localized cancerous lesions"; **CURATE-UTUC**
  (recruiting) with an EAU 2026 result. All three read as finished trials because they were written
  in the past tense. Search the registry entry for status and primary endpoint before believing a
  described outcome — and note that a trial's endpoints may not be the ones the claim needs.
  **A non-inferiority trial is not a superiority trial.** PRIMARY2's PSMA-PET arm detected *less*
  clinically significant cancer than systematic biopsy (12% vs 16%, non-inferior); it was submitted
  as "significantly improved the detection" and as catching lesions MRI misses. Its real value is
  halving biopsies and cutting insignificant-cancer diagnoses from 32% to 14%. When an entry claims
  a *gain* from a de-escalation trial, the direction is usually the tell.
  **The omitted number is often the negative predictive value.** ZIRCON's girentuximab PET has PPV
  92.9% but **NPV 75.2%** — a negative scan still leaves one in four with clear cell carcinoma. The
  submission quoted only the sensitivity/specificity and promised the rule-OUT use (avoiding surgery
  for benign lesions) that the NPV forbids. Same shape as POTOMAC, submitted with its HR 0.68 intact
  and no mention that grade 3–4 toxicity went from 4% to 21% in a BCG-naive population. Check which
  number a claimed use depends on, and whether the submission gave it.
  **A study of what happens is not a study of what to do.** The 77,383-patient congenital diaphragm
  dysfunction paper is epidemiology and outcomes; it was submitted as proving early plication
  "dramatically decreases" ventilator days, when separate evidence found no ventilation-time
  difference (6 vs 8 days, p=0.36) and similar functional recovery. Descriptive papers get credited
  with the intervention effect their subject implies.
  **Invented numeric thresholds get audited against.** STS 2026's nodal paper (48,779 patients,
  11.2% upstaged) was submitted as ">10 nodes across at least 3 N2 stations" with quality metrics
  "penalizing" non-compliance; the actual recommendation is to take more than ONE N1 node. A
  fabricated threshold in a quality metric is worse than a vague one — someone will measure it.
  **Check the registry, not just the specialty.** The ATAAD hemiarch finding was attributed to "a
  prospective STS registry study presented at STS 2026" in patients over 65; it is the **Shizuoka
  Kokuho Database** — a Japanese prefecture-wide administrative *claims* database — retrospective,
  age ≥60, published in ICVTS. The conclusion held; every element of the provenance was wrong.
  **Watch for cardiac entries inside a thoracic list.** Six of ten Thoracic Surgery 2026 entries were
  cardiac or congenital cardiac surgery (mitral valve-in-valve, type A dissection, paediatric
  diaphragm plication, COVID donor hearts, POAF ×2). The STS POAF guideline is specifically *after
  cardiac surgery*; post-resection POAF is a different problem with its own evidence. "Cardiothoracic"
  in the submitter's mind, two specialties on the page.
  **Write the `verify.status` so it sorts.** `build_corrections_summary.js` buckets worst-first off
  that string, so a reversal phrased as "corrected — the result was submitted in the wrong
  direction" lands under routine date fixes and the physician meets it last. Use the established
  vocabulary — `REVERSED`, `NOT FOUND`, `replaced`, `corrected`, `matched` — in the status.
  **Deduplication:** where one development appears in both year lists for a specialty, keep it on
  the earlier year only, so nothing shows under both buttons. That is why `neuro` 2026 has 7,
  `nsg`/`obgyn` have 8 and `path` has 9. An entry is NOT a duplicate when the later year carries a
  genuinely new result (OTOF gene therapy: first-in-human on 2025, 2.5-year durability on 2026).
  **A shipped field must never carry review vocabulary** — `"2025 entry as submitted"` reached a
  resident-facing `date` once. The merge rejects it, using **two** regexes: the all-caps status
  tokens are matched **case-sensitively**, because `/replaced/i` and `/reversed/i` flag real clinical
  prose ("Replaced rigid, time-based holding…", "reversed with sugammadex").
  **Checking only the LABEL fields was not enough** (learned on Infectious Disease, 2026-08-01).
  The QA pass wrote its findings into nine *narrative* fields — "CORRECTED: the submission
  said…", "REVERSED - the submitted entry stated the opposite" — and the merge shipped all
  nine, because the narrow rule above deliberately exempts narrative prose. A resident does
  not know what "the submission" is. The rule that settles it: **the corrected FACT belongs in
  the entry; the fact that a correction happened belongs in the CORRECTIONS file.** The guard
  now also refuses ANY field containing a phrase *addressed to a reviewer* ("the submission",
  "as submitted", "not independently verified", "DATE CORRECTED"). Phrases, not bare words, so
  the false positives that motivated the narrow rule do not come back.
  **Do not ship a "could not be confirmed from source" hedge — resolve it.** Three ID entries
  carried one; all three were resolvable, and the third (MVA-BN clade I) turned out to claim
  real-world effectiveness that does not exist. A hedge in a reader-facing field is the QA
  pass giving up in public.

## Editing `applive/index.html`
- Now ~0.65 MB of **code only** — content edits go to `content/*.json` instead, so the
  brace-matching surgery below is rarely needed. When you do have to edit a literal in the
  code file, use **string-aware brace matching** (skip braces inside JS string literals) and
  assert lengths/counts after edits.
- **Do extraction and patching in ONE language.** JS string indices are UTF-16 code units and
  Python's are code points, so with emoji in the file (there are several) offsets computed in
  Node and applied in Python drift by the astral-character count — it silently swallowed two
  `const` declarations before this was caught.
- **Verify every change headless** before delivering:
  `playwright-core` + Chromium at `/opt/pw-browsers/chromium-1194/chrome-linux/chrome`
  (`--no-sandbox`). Drive the app via `page.evaluate(()=>go('gallery','dvt'))` etc.; assert
  `.gthumb` counts, `img.naturalWidth>0`, viewer opens, quiz loads, **zero pageerrors**.
  Serve the tree with `scripts/netlifysim.js <ROOT> <PORT>` (positional args) — it does the
  `/c/*` rewrite, sends the right MIME types, and (since 2026-08-01) sends `Content-Length`
  and honours `Range`, so share links, fonts, the service worker and **media seeking** behave
  as they do on Netlify.
  **The sim was silently wrong for audio until then**: it replied `Transfer-Encoding: chunked`
  with no `Content-Length` and ignored `Range` entirely. A browser that cannot see the file
  size cannot estimate an MP3's duration, so `media.duration` stayed `NaN` until all 5.9 MB
  arrived; and **a seek in a media element IS a Range request**, so the scrubber could not be
  tested locally at all — while the audio caching design (`sw.js` `MEDIA_RE`) rests entirely
  on Range reaching the network. When a harness "verifies" a feature, check it can actually
  observe the mechanism that feature depends on.
- **The font audit reads `index.html` raw, so inlined JS COMMENTS count.** A box-drawing
  divider (`─`) in `scripts/audio_player.js` produced 234 "uncovered characters" that are
  never rendered. Keep inlined sources ASCII-only; a false positive here trains you to ignore
  the one audit that catches a real mid-sentence font fallback.
- **The strongest check for a mechanical change is a side-by-side.** Serve the old and new
  builds on two ports, drive both through the same script, and compare `.app` `innerHTML` —
  the content split was proved that way over sixteen views plus every content global
  serialised. It catches what an assertion you thought to write would not.
- Parse-check: extract inline `<script>` (no `src`) blocks and `new Function(code)`.
- **EVERY in-place patcher carries the pure-insertion post-condition** (`scripts/lib/pure_insertion.js`,
  51 scripts as of 2026-09-16). Three lines: require the library beside `fs`, capture the input right
  after reading it, `RC.assert(before, after)` immediately before the write — plus one
  `RC.step(label, from, to)` inside the script's own `replaceOnce`/`sub`/`cut` helper, which is why
  adopting it needed no call-site changes in forty scripts. `node scripts/verify_patchers_guarded.js`
  **derives** the patcher set from the source rather than a list, so a new patcher is covered the
  moment it is written; both it and `verify_pure_insertion.js` are in `preflight.sh` under every mode.
  - **It asserts that every LINE of the input survives, whole and in order**, after the declared edits
    are replayed forward onto a copy of it. So the statement is: the output is the input with exactly
    the declared edits applied, plus whole lines added, and nothing else touched.
  - **Lines, not bytes, and that was measured.** Byte-level subsequence is too weak next to a large
    insertion — the characters of a deleted `if(refs)` get re-matched, in order, out of the text the
    patch added a few lines down. `add_scroll_restore.js` is a live example: byte-level called its
    `window.scrollTo(0,0)` → `rcRestoreScroll(y)` swap an insertion.
  - **Replay the edits FORWARD; do not unwind them off the output.** The first design unwound, and it
    broke on the first real script it met: `build_ios_variant.js` DELETES regions, so "what was
    written" is `''` and the uniqueness check matched 732,809 times.
  - **An intra-line edit is a rewrite and must be declared** — inserting between `</style>` and
    `</head>` on one line changes that line. `add_safe_area.js` failed the whole native chain on
    exactly this until its three edits were declared, which is the guard working.
  - **What it does NOT catch, and never will: an error INSIDE a declared replacement.** The edit is
    replayed with the very strings the patcher used, so a clause dropped from the new text is
    invisible. Proved by mutating `add_scroll_restore.js` — it passes. What it catches is
    **collateral** damage: bytes a patcher touched that nobody meant it to. That is the disclaimer
    bug's actual shape, and mutating `build_ios_variant.js` to shorten the disclaimer is rejected
    with the line named.
- `node scripts/verify_sw.js <sw.js>` unit-tests the service worker's cache-read guard,
  asserts `CORE` still covers all 7 content files and all 6 fonts, and — the one that matters —
  **fails if the navigate branch calls `res.clone()`**. See below.
- **NEVER clone the response the service worker returns for a navigation.** `res.clone()` tees
  one body into two that must both be drained; with the other branch going to Cache Storage, an
  iOS tab suspend/resume mid-stream breaks the tee and the page dies as
  **"WebKitBlobResource error 1."** on returning to a backgrounded tab. This shipped twice —
  the first fix hardened only the *offline* fallback and the bug was in the *online* branch.
  The shell is precached in `CORE`, so the per-navigation write was redundant anyway.
- **Not cloning is NOT sufficient — the navigation body must be drained into memory.** The bug
  came back a THIRD time (reported 2026-07-31 from iPhone Safari) with a clone-free navigate
  branch, because `e.respondWith(fetch(req).catch(...))` hands `respondWith` a *still-streaming*
  response and **WebKit backs a service-worker-provided navigation body with a blob** — a file
  iOS reclaims under storage pressure, so the resume finds the entry and not the bytes. `.catch()`
  only fires if the fetch never returns headers; a body that dies later was never caught.
  `navigate()` now does `await res.arrayBuffer()` and returns memory-backed bytes, falling back to
  the cached shell if the read throws. Only **200s** are rebuilt — 204/304 throw if given a body,
  and a real 404 should reach the browser untouched.
  **A rebuilt Response must not keep the original `Content-Encoding`/`Content-Length`** — the
  bytes are already decoded, so the browser would gunzip plain bytes or truncate to the compressed
  length. `safeHeaders()` strips them, on the cache path too.
- **It came back a FOURTH time (2026-08-02) and the body was not the problem at all.** Every
  previous fix asked *what kind of body are we returning*. None asked **whether the promise could
  reject**. `respondWith()` given a REJECTED promise renders Safari's own error page — the same
  screen — however well the body was drained. `readCached()` called `caches.open()` and
  `cache.match()` **outside its try**, and both reject on iOS once the origin's storage has been
  evicted, which is exactly the condition this bug appears under. It also read `hit.clone()`
  rather than `hit`, leaving the same undrained tee on the cache path that v10 removed from the
  navigate path, and `OFFLINE_HTML` was wrapped in one shared `Response` whose body can only be
  read once. `respondWith(navigate(req))` now carries a `.catch` as a backstop: **a navigation
  must never be able to reject.** Also: `_headers` now serves **`sw.js` with `no-cache`** — a
  worker carrying a fix is useless until it reaches the device, and that is part of why this kept
  recurring.
  Lesson for the suite: the old `verify_sw.js` **passed on the broken worker** because it asserted
  the true-but-insufficient thing. When adding a regression guard, run it against the pre-fix file
  and confirm it FAILS — otherwise it is decoration.
- **Chromium does not use the agent proxy; `curl` and Python do.** A page load showing
  `ERR_CONNECTION_RESET` for an external host does not mean the host is unreachable from the
  sandbox — that is how the Google Fonts dependency stayed invisible.
- **`document.fonts.check()` is false for a face that matches but has not loaded yet.** To
  assert a glyph is covered, `await document.fonts.load(font, char)` and check the result is
  non-empty.
- Note: JS string escapes like `←`/`—` are valid and render as ←/— — leave as-is.
- **A quiz-driving test must use `dvt`, not `dka`** — DKA has no quiz, and `go('quiz','dka')`
  throws. Cards are selected by `data-id`, not by an `onclick` attribute.
- **Beware the service worker when testing failure paths.** It is network-first with a cache
  fallback, so `page.route(...).abort()` in a context that has already loaded the app is
  silently served from Cache Storage and the failure never happens. Use a fresh context.

## Deploying (Chrome web-upload to rounds-codex-app)
- **Resident + all UI/data changes live in `index.html`** — uploading the new `index.html` ships
  them. No separate resident files.
- **USMLE** = the `usmle/` folder. **Galleries** = folders under `assets/`.
- **GitHub web-upload gotchas learned the hard way:**
  - Web UI caps ~**100 files per commit**. Keep each drag well under it (macOS may add hidden
    `__MACOSX`/`._` files that inflate the count).
  - **Drag the folder whose name is the destination.** To land files at `assets/<id>/`, drag a
    folder named `assets` (or navigate INTO `assets/` on GitHub first, then drag `<id>`). Dragging
    an outer wrapper (e.g. `dvt-upload`) nests everything under that wrapper — a real bug we hit.
  - Multiple zips that each contain a same-named top folder (`assets/`, `usmle/`) will **merge on
    extract** — give each a unique parent folder to avoid it.
  - Thumbnails were dropped from 26 galleries (grid reused the full images) to cut the file count.
    Undone 2026-07-27 — see the `gthumbs/` note above; don't trade thumbnails for file count again.
- After upload, Netlify auto-deploys (~1 min); load the live site and spot-check.

## Status docs
- `app-integration-queue.md` — running checklist of live-app changes (what's built/deployed).
- `usmle-build-status.md`, `resident-staging/*.md`, `galleries-staging/README.md` — build state.

## The legal entity — read this before writing a name anywhere

**`ROUNDS CODEX, LLC`** — a Florida Limited Liability Company, document `L26000432836`, filed
**2026-08-17**, ACTIVE. Principal address 1 S School Ave 800, Sarasota FL 34237. D-U-N-S
**`148718973`**. FEI/EIN: **none yet**. Confirmed against the Florida Division of Corporations
2026-09-11.

**It is NOT "Rounds Codex, Inc."** Every document in this repo said Inc. from 2026-08-17 until
2026-09-11 — the docs were written the same day the company was filed, planning a corporation, and
the actual filing was an LLC. It surfaced only when Google Play displayed the name it had pulled
from D&B. **A planned entity name is not a filed one.**

Two consequences that are deliberate, not oversights:
- **`LLC` takes no trailing period in prose**, unlike `Inc.` So `scripts/stamp_version.js`'s
  `COPYRIGHT` constant carries its own — `'2026 Rounds Codex, LLC.'` — because it terminates the
  footer sentence. The guard there checked only for *doubled* punctuation and **passed** the run-on
  `"Rounds Codex, LLC For educational use only."`; it now asserts the sentence boundary too.
- **Quotes of already-rendered artwork keep saying `Inc.`** The notice baked into 1,020
  illustration pages, the live App Store Copyright field, and any doc recording what was previously
  shipped are records of fact. Do not "fix" them — rewriting a record to match today makes it wrong.

## Grandfathering — DECIDED 2026-09-14, and it is not what the older docs say

**Grandfather by SCOPE, not by identity, on BOTH platforms.** Everything in v1 stays free for
everyone permanently; the subscription gates only material added after the paid launch. **Nobody is
identified as an early user, so there is no entitlement to track and nothing to ship in either v1.**
Full reasoning, including the three Android mechanisms measured and rejected, is in
`native/GRANDFATHERING-android.md`.

**`AppTransaction.originalAppVersion` is no longer used.** `app-store-plan.md`, `store-strategy.md`,
`app-store-checklist.md`, `HANDOFF-native-ios-app.md` and `app-store-submission-draft.md` all
carried it and are now struck through rather than rewritten — the reasoning in them was correct for
the design it described. **Do not "restore" it from an older copy.**

**The cost, which is commercial and was the physician's call:** the current library — 183
conditions, 1,840 quiz questions, 102 galleries, the calculators, the audio — can never be
converted to paid.

**Consequence for copy: there is no deadline and no early-user category.** Never write urgency on
"install before it costs money"; someone installing a year later gets the same library free.
`marketing-brief.md` carries the approved wording.

## Claims about the app — two errors have actually shipped

**Derive every count with `node scripts/read_shipped_counts.js <web-clone>`**, never from a document
and never from memory, then check the copy with `node scripts/verify_listing_counts.js <web-clone>
[doc...]`.

**The 2026-08-30 launch email went out to 25 people with two wrong claims**, and both are the same
shape — a real number attached to the wrong noun, which is the kind that survives a proofread:
- *"2,900+ USMLE & NCLEX questions"* — USMLE + NCLEX is **1,160**. ~3,000 is the total across all
  three banks, including the 1,840 condition quizzes, which are neither.
- *"183 conditions across 25 specialties"* — the conditions span **21 categories**. 25 is real on a
  different axis (resident entries, guideline updates).

**"Practice questions" means the 1,840 condition quizzes** in both store listings. For the sum, say
**"3,000 questions in all"** — my own first correction said "3,000 practice questions" and the guard
caught it, which is the same ambiguity again.

**The app's own screens state counts too, and the listing guard does not read them (v154,
2026-12-05).** The Rx tab's header said *"The 200 essential drugs … **All 300 essential drugs
live.**"* over a list of 300, from the day `rx/apply-300.js` swapped the data ("replaces ONLY the
embedded `RX_DATA` array") until someone looked at a mock-up. Fixed by
`scripts/fix_rx_header_count.js`; the whole record is `app-integration-queue.md`, v154.
- **A count in the shell is counted when the page paints, never typed.** The header reads
  `RX_DATA.length`, as the About page already did. `scripts/verify_rx_header.js` (in `preflight.sh`,
  every mode) tells counted from typed the only way that works: it serves the page a drug file
  seven entries short and reads the sentence. 10 of its 22 checks fail on v153 — and **4 fail on a
  copy with 300 simply typed in**, which looks right today and is the same defect with a later
  expiry date. **Calibrate a count guard against the obvious fix, not only against the bug.**
- **A counted number can be ZERO, which a typed one cannot.** The tab bar is static markup and
  answers a tap while the screen still says "Loading…", and after "Content didn't load". With
  nothing loaded the sentence states no number; the loader's `paint()` corrects it when the list
  lands. Any new derived count needs the same thought.
- **Do not point `verify_listing_counts.js` at `index.html`.** Tried: it reports the code comment
  "Resident Approach content (180 conditions, verified)" as a stale claim. **Still typed into the
  shell and read by nothing:** the three `<meta>` descriptions (183 / 1,020 / 1,840 — a constant in
  `add_og_tags.js`) and the USMLE banner's "1,010 board-style questions".
- **`verify_sw_upgrade.js` swaps only the cache NAME**, so its old and new shells are the same
  bytes and it cannot show that a returning visitor receives a new `index.html`. For v154 that was
  driven separately: v153's three files, then v154's, then offline.
- **An answer can arrive days after the question, and the tree under it moves.** This was built and
  tested on 2026-12-02 and the wording was chosen on 12-05. In between, iOS 1.1 shipped from v153;
  the lone-comma bug in the listing guard was fixed twice (here, unpushed, and on this branch —
  identical patterns, so mine was dropped); and another conversation prepared a different web
  change under the same number (`claude/sharp-albattani-8ziis3`, the viewer hint, "v154" — it is
  v155 now, and its patcher's `--check` passes on the v154 tree). **Before acting on an old answer:
  re-fetch both repos, restamp, re-run the preflights on the restamped bytes.** And push work to the
  session's own branch the hour it exists — this session did not until the third day, and a worker
  restart in between could have cost all of it.
- **The `rx/` folder in the web tree still says 200** in three files. It is the July handoff bundle
  (identical in this repo), nothing loads it, and the payload builder drops it as unreachable.
  Records of the 200 → 300 expansion; leave them.

## Launch, marketing and the App Store
Three files, each canonical for its own subject. **Read the relevant one before writing anything
that will be seen outside the app** — they exist so the copy and the decisions do not drift.
- **`marketing-brief.md`** — start here for anything marketing. Positioning, audience, channels,
  the assets that exist, and **the claims policy** (**revised 2026-08-09: "clinically reviewed" and
  "physician-reviewed" ARE allowed** — the physician has reviewed the content and every listed
  clinical advisor has agreed to be listed and reviewed material in the app. The old blanket ban
  conflated that with **"peer-reviewed"**, which stays forbidden because it means independent
  pre-publication review by other experts and that has not happened).
- `app-store-submission-draft.md` — every App Store Connect field drafted to its character limit,
  the privacy label, the review notes, and the four things that would get the app rejected.
- `app-store-plan.md` — pricing and grandfathering, download size, Guidelines 4.2 and 1.4.1, and
  what is measurable with no login.
- **`legal/README.md`** — start here for anything trademark, copyright or patent. Points at the
  trademark plan and the copyright guide, and carries the things that cross between them: removing
  `noindex` at launch very likely starts the **three-month §412 window** for statutory damages, and
  that window never reopens. Also holds the **draft AI-vs-human provenance inventory**, which is
  step one of the copyright checklist and blocks the whole filing until the physician verifies it.
  **™ is free to use today; ® is illegal until registration issues.** Patents are settled — Alice
  §101, don't reopen.
- `LOGIN-WALL-id-collision.md` — **the wall was removed in v76 and RESTORED in v82 (2026-08-08) at
  the physician's request** (`scripts/restore_login_wall.js`, +175 lines). Three decisions shape it,
  and they are the physician's, not defaults:
  - **Share links stay OPEN.** `/c/`, `/s/`, `/g/`, `/r/`, `/u/`, `/x/` return before the wall reads
    any session (`RC_OPEN_ROUTES`). **The v76 removal happened because the old wall blocked every one
    of them silently** — a `/c/<id>` link sent to anyone not signed in landed on a sign-in form. An
    auth hash still wins, so invite and recovery links work from any path. **Keep `RC_OPEN_ROUTES` in
    step with the `RC_ROOT` regex** — a new one-segment route must be added to both.
  - **Invite-only.** The wall has no self-signup form and already handles `hp.type==='invite'`, so the
    app needed no change. What it needs is **"Allow new users to sign up" OFF in the Supabase
    dashboard** — there is no MCP tool for auth config, so that is the physician's step and the app
    cannot enforce it. Project `emdrmxscgmnfxgvimbqn` is ACTIVE_HEALTHY; check `auth.users` before
    shipping a wall, or you can lock everyone out (12 users / 9 confirmed as of v82).
  - **Sign-in, then the disclaimer — which needed no ordering code.** The wall is `z-index:100000`,
    the disclaimer `9999`, so the wall covers it and `pass()` reveals it. Read that off both
    stylesheets rather than assuming it.
  - **The id collision is the thing to never repeat.** `rcTermsGate()` bails on
    `if(document.getElementById('rc-gate')) return;`, and the wall's static markup was
    `<div id="rc-gate" class="hidden">`, so the guard fired on every visit and **the medical
    disclaimer was never built, for anyone, for days.** The wall is now `#rc-authgate`. Before
    deleting or adding either overlay, check which stylesheet owns a shared id.
  - **On a share link the DISCLAIMER is the gate**, since the wall never shows there. That is
    deliberate: the alternative is serving clinical content to someone who has accepted nothing.
  - **`scripts/rc_test_auth.js` is NOT a no-op — an earlier note here said so and was wrong.** It
    seeds `rc.app.session.v1` with a future `expires_at`, which makes the wall call `pass()` with no
    network request, and **all six verify scripts already call it**, so the suite survived the wall
    coming back untouched. It was merely inert while no wall existed.
  - **Test the first run in a genuinely fresh context, and HIT-TEST the viewport centre.** A seeded
    session hides this entire class of bug, which is why months of headless runs never saw the wall
    eating every tap. `elementFromPoint(innerWidth/2, innerHeight/2)` is what proved it.
  - **Locating the removed block: anchor on its first and last line, not on the diff's removed
    lines.** git kept a blank line inside the region as context, so matching the 166 removed lines as
    one contiguous run fails at offset 113. Then assert the result is a pure insertion — every line
    of the shipped file surviving in order.

## Account deletion, and how to reach Supabase from a session (v87, 2026-08-08)
Apple Guideline 5.1.1(v): an app with accounts must let you delete one from inside it. Shipped as
**My account → Delete my account** (`scripts/add_account_delete.js`, five branches guarded by
`scripts/verify_account_delete.js`, which fails 5/5 on the pre-fix build) plus the edge function
`supabase/functions/delete-account/`.
- **The container cannot reach `*.supabase.co` — but the DATABASE can.** `pg_net` 0.20.4 is
  installed, so `net.http_post(...)` from `execute_sql` calls any HTTP endpoint and the reply lands
  in `net._http_response`. That is how the function was proven end to end from a cloud session with
  the network blocked: sign in for real, call the function with the returned token, then read the
  tables. **Reach for this before declaring something untestable from here.**
- **A `delete-user` function already existed and is NOT this.** It is an admin tool — id in the
  body, caller must be in `public.admins`, and it explicitly *refuses* self-deletion. `delete-account`
  is its mirror: no admin rights, no body, deletes only the token's owner. **Read a sibling function
  before assuming a new one duplicates it, and before assuming it does not.**
- **`verify_jwt` is OFF on both, deliberately.** The platform gate also rejects the CORS preflight,
  which carries no `Authorization` header, so a browser call fails before reaching the code. The
  gate buys nothing anyway: the function must call `getUser()` regardless, because it needs to know
  *which* user is asking.
- **Three FKs point at `auth.users` with NO ACTION, not CASCADE**: `app_users.invited_by`,
  `campaigns.created_by`, `campaigns.approved_by`. So **a user who has invited anyone cannot be
  deleted** — Postgres raises `app_users_invited_by_fkey` and the reader sees "something went
  wrong". `delete-account` nulls all three first; `delete-user` still has this hole. Proved by
  running the bare `DELETE` inside a `DO` block that always re-raises, so it rolls back — a cheap
  way to test a destructive statement on production without performing it.
- **Testing needs a disposable user, never one of the real ones.** Hand-building an `auth.users` row
  gives GoTrue **"Database error querying schema"**, because it scans `confirmation_token`,
  `recovery_token`, `email_change`, `email_change_token_new` as non-nullable Go strings and a hand
  insert leaves them NULL. Set them to `''`. Also insert the matching `auth.identities` row. The
  `on_auth_user_created` trigger creates `public.app_users` for you.
- **The proof that mattered:** 200 `{"deleted":true}`, the row gone from `auth.users`,
  `app_users`, `auth.identities` and `auth.sessions`, the invitee surviving with `invited_by` nulled,
  and **replaying the same token afterwards returning 401** — that last one is what shows the session
  is genuinely revoked and not merely orphaned. Cleaned up to exactly the 12 real users afterwards.
- **Still unverified, and say so:** the real browser → real endpoint path. The container cannot sign
  in to Supabase, so `verify_account_delete.js` stubs the network. The failure direction is safe — a
  wrong client shows an error and deletes nothing — but the first real tap is the physician's.

## How to work here (set by the user 2026-07-29)
1. **Auto-execute standard, low-risk actions.** Reading files, benign terminal commands, creating
   code files, running tests, linting — just do them. No permission request.
2. **Don't ask about minor edits, file creation, or routine multi-step execution.** Ask only before
   something destructive or irreversible: deleting major files, overwriting production configs,
   force-pushing, drop-table migrations. In this project that also means **anything that touches
   the live app repo or a deploy**, and **any bulk generation that spends the user's credits** past
   a validated pilot.
3. **Work iteratively.** Make the change, verify it yourself, then present the finished result or
   the next real checkpoint — not intermediate green lights.
4. **On minor ambiguity, make the standard engineering assumption, say so in one line, and keep
   going.** Don't block on a question that has an obvious default.

The one thing this does NOT relax: **the physician is the medical gate.** Quiz answers, condition
text and generated clinical imagery still get shown for Dr. Kreithen's review rather than shipped
on my own judgement. Autonomy is about mechanics, not about medical correctness.

## Working branch
*(The native repo, `kreithen/rounds-codex-native`, uses a branch of the SAME NAME for 1.1. It is
the one repo of the three whose changes cannot be tested here at all.)*

Develop on **`claude/ios-large-screen-layout-6n2sur`** — the newest branch on the native line, and
since 2026-11-24 it carries the Android line as well (`claude/native-android-app-fzzjss` was merged
in), so ONE branch describes the live app. (`claude/usmle-rounds-codex-module-bmpl61`, named here
until 2026-12-01, is an ancestor.) Commit + push there; never push elsewhere without explicit
permission. Do NOT open a PR unless the user asks.
*(A cloud session is also handed a branch of its own by the harness — `claude/serene-ritchie-ob8e1u`
for the v154 work. It was fast-forwarded from this branch and pushed alongside it with the same
commits, so there is nothing to merge; treat such a branch as a checkpoint, not a line.)*

## iPhone Duo and iOS 1.1 — built 2026-12-01. READ BEFORE TOUCHING INSETS OR BREAKPOINTS.
Apple's first folding iPhone shipped in autumn 2026, after the model's training. **Everything here
about the device was read from Apple's pages that day or derived from them; nothing is from
memory.** The Mac steps are the **1.1 section at the top of `native/MAC-RUNBOOK.md`**.

**2026-12-02: IT RAN, on the iPhone Duo simulator (Xcode 27.2, iOS 27.2, the physician's Mac).**
The project compiled first time with the App plugin and the 8.5.1 runtime. **WKWebView does report
the side strip through `env()`** — nothing sat under it in any of five positions — so the native
fallback was never needed. It **unfolds to landscape** and the v152 rail switched on at the real
size. The clock is white. With the phone open the app follows all four turns although iPhone
"Upside Down" is unticked in the project. The quiz measured 174 | 174, as designed.

**What the device is, as far as a layout cares** (Apple publishes screenshot sizes and NO point
sizes or insets — the sizes are divisions by 3, and the insets are MEASURED off simulator
screenshots, good to a point or two; `rcSafeArea()` has still never been typed):

| | points | insets | what the app does there |
|---|---|---|---|
| **outer display** (closed) | 466 × 678 | right 84, bottom 34 | a strip down one side holds the clock, camera and bars; 382 usable. The phone layout. |
| **inner, as it unfolds** | 951 × 669 | right 84, bottom 34 | the strip stays on the side. **The tab bar becomes a side rail** (v152), three cards across, three of them on screen without scrolling, 520 reading column. |
| **inner, held upright** | 669 × 951 | top 84, bottom 34 | ordinary top and bottom bars. Fluid container, three cards across. |
| closed, on its side | 678 × 466 | left ~87, bottom 34 | status bar hidden, the camera's band on the left. |

**The best ruler for an inset turned out to be our own CSS.** The first reading (off where the tab
bar and a button sat) gave top 79 and, carried over from a phone on its side, bottom 21 in
landscape. Then two screenshots showed the viewer's page, whose width is
`(100vh − 132 − top − bottom − max(0, top − bottom − 4)) / 1.5` — the insets, as the app itself read
them. 437.2pt wide upright means top **84** (79 would give 443); 333.8 unfolded means bottom **34**
(21 would give 344). One strip, 84 wide whichever way it runs. **When a number matters, find the
place the app already computes with it and measure that.**

- **The SDK decides compatibility, not a setting.** *"Apps built with the iOS 27.1 SDK or later are
  optimized for iPhone Duo."* Older SDK → **compatibility mode**, a phone-sized window — which is
  what the photographs of a friend's Duo showed in November (**not** the 469–719 gap; that gap is
  what the rebuild CREATES by handing the app the whole inner display). No Info.plist key exists.
- **The Xcode project needed nothing for it.** It has been on the UIScene life cycle since
  Capacitor 8.5 generated it, which is the iOS 27 SDK's one hard requirement. ~~Capacitor stays at
  8.5.0 (8.5.0 → 8.6.3 read as a diff: security hardening, nothing about the device).~~
  **WRONG CALL, corrected 2026-12-02: the iOS runtime is 8.5.1.** 8.5.0 is inside
  **CVE-2026-103922** (GHSA-rvm3-566m-v7fv, critical, published 2026-08-31): a link activated
  inside the web view could reach `/_capacitor_http_interceptor_` and load any remote page AT THE
  APP'S OWN ORIGIN. **iOS 1.0 (4) shipped on it**, and 1.1 was an hour from being archived on it.
  I had read the fix the day before and filed it as "security hardening, nothing about the
  device" — true, and the wrong question: **a diff that reads as security hardening is a reason
  to TAKE the release, and "does this help the feature I am building" is not the test for a
  runtime that ships inside the app.** `npm ci` had ended with "2 critical" on every run since
  August, here and on the Mac; nine of the ten findings are in build tools, which made the tenth
  easy to file with them. It was read at last off a screenshot of the physician's terminal.
  8.5.1 is the fix and nothing else (three Swift files, read as a tarball diff); Android was
  already on 8.5.2. **The iOS runtime is NOT what is in `node_modules`** — Xcode fetches
  `capacitor-swift-pm` at the `exact:` version `npx cap sync ios` writes into
  `CapApp-SPM/Package.swift`, which is the installed `@capacitor/ios` version — so lockfile,
  `node_modules` and pin must agree; `verify_native_project.js` §1b asserts that and that both
  runtimes are outside the advisory's ranges (1 failure on the morning's project, naming it).
  Exposure in THIS app is small — it renders no user-supplied or remote links and holds no
  account on iOS — but that is an argument about likelihood, not a reason to ship it twice.
- **The badge is awarded for screenshots.** Submitting Duo screenshots (1398 × 2034 outer,
  2007 × 2853 / 2853 × 2007 inner) puts it on the product page. From April 2027 every upload needs
  the iOS 27 SDK and Duo screenshots become required for 27.1 builds.

**Seven pieces of work. Four are in the web tree (v151, v152 and v153, all LIVE 2026-12-01), three
are in the payload chain only (4, 5 and 7), and item 5 also needs a plugin in the native project.**

1. **`scripts/fix_review_link.js` — "Leave us a review" had never opened a store.** Installed
   2026-08-01 with `var RC_REVIEW_URL=''` and a toast saying the app was not in the store yet; both
   listings went live and nobody came back. Website, iOS 1.0 (4) and the Play build all carried it,
   for four months. **Same shape as the gallery PDF stub: a control whose whole behaviour is a
   toast looks like a control that works.** Two stores and ONE build, so the page decides at run
   time: `window.Capacitor.getPlatform()` in the shells (Capacitor injects it; an iPad's WKWebView
   calls itself a Macintosh, so the UA cannot be used there), the UA in a browser.
   iOS → `https://apps.apple.com/app/id<ID>?action=write-review`, Apple's documented form; Android
   → the Play listing. **The ids live in `native/store-ids.json` and nowhere else.**
   How it is opened was READ from the two shells' source in the npm tarballs: iOS hands a
   new-window navigation to `UIApplication.open`; Android's client has **no `onCreateWindow`** and
   handles a top-level navigation by intent, so the Android shell navigates and everything else
   calls `window.open`. `verify_review_link.js` clicks the real button on six simulated platforms
   and compares the URL actually requested; 13 checks fail on v150.
   ~~**Never checked against Apple:**~~ `itunes.apple.com` is blocked for curl and does not resolve for
   the fetch tool, so the id was the landing page's and nothing more. **CONFIRMED 2026-12-03 on the
   physician's iPhone (TestFlight, 1.1 (5)): the App Store opened on the app and a review was
   written and submitted.** A TestFlight install did not stop the review sheet, which I had warned
   it might.
2. **`scripts/lower_layout_breakpoints.js` — the tiers start at 600 and 900, not 720 and 1024.**
   669 fell in the band where the app is still a 468px column with 101px of nothing each side; 951
   got the 680 container with 135. **600 is where the Level 1 rules start to be true** (below it the
   520 reading cap is the whole screen) and **900 is the first width an 880 container fits in**.
   The rail (1024) and the two panes (1180) are untouched — neither fits in 951.
   `verify_layout_tiers.js --before <v150>`: pixel-identical at 11 widths × 17 screens outside the
   two bands, and it proves the comparison can see a difference at 669 and 951.
3. **`scripts/add_short_wide_rail.js` (v152) — in a window that is WIDE AND SHORT the tab bar is
   the side rail and the library drops its logo block.** The unfolded Duo is ~951 × 669; with the
   bar along the bottom the first card started at 610px and **not one was completely visible**.
   Now 464px and three. Apple moves its own bars to the side on this device for the same reason.
   **The physician chose the scope from a mock-up: "Duo-shaped windows only"** — so the tier is a
   BOX, `900–1023 wide × 500–720 tall`, and the edges are the feature: an iPhone on its side
   (956 × 440) and every iPad are untouched. It stops at 1023 because from 1024 the condition page
   has a rail of its own and the two cannot share the width. **The rail's rules are copied out of
   Level 2's shipped stylesheet by the patcher**, not retyped, and the guard compares the two rails'
   computed styles. No JavaScript: Level 2's script decides when there are two panes, and this tier
   has one. **The media query is written in ONE place** (that patcher); `add_safe_area.js` and the
   guard read it back out of the tree.
   **The quiz, a gallery and the review session hide the tab bar (`IMMERSIVE` in the app), and the
   first build of this tier left them with the rail's empty 200px down the left** — in the app
   build, with the strip modelled at 84px, the quiz sat 274/73 off-centre and a gallery was 667px
   and three across. The gutter is reserved on `<body>`, which cannot see which view is showing.
   **It was not in the mock-up the physician approved and no assertion caught it; the first real
   screenshots did** — so render the built thing, not only the picture it was approved from. Those
   views now take the 200px back (`margin-left:-200px;width:calc(100% + 200px)`): quiz 174/173,
   gallery 867px and four across. The view names are read from the app's own `IMMERSIVE` array and
   the guard asserts the OUTCOME for every screen where the bar is hidden, so a fourth such screen
   fails a test instead of shipping with a gutter. **Calibrated the way every guard here must be:**
   run against a copy of the live tree with that one rule removed, exactly those two checks fail.
   **Level 2 had the same gutter on those three screens above 1180px** and was left alone that
   afternoon ("Duo-shaped windows only") — then fixed the same evening as **v153**, at the
   physician's choice, because 1.1 is the first App Store build with the iPad layout
   (`scripts/fix_l2_immersive_gutter.js`: the same rule under Level 2's own query, in its own
   `<style id="rc-l2-immersive">`; on an iPad 13" the quiz went from 523 | 323 to 423 | 423).
   Both guards were extended to large windows and run against v152 FIRST: 4 and 6 failures, each
   naming the screen. The before/after comparison now expects that change **per screen**, not per
   window — from 1180px it moves three screens and nothing else, so a condition page that moved
   there is still a stray.
4. **`scripts/add_safe_area.js` — left and right, and a bug it had been causing.** Runs in the
   payload chain only, so **the payload has one more stylesheet than the web tree and its own
   cascade**. Guarded by `verify_safe_area.js` (payload only; in `preflight.sh ios|android`).
   It restates the wide-and-short rail with the insets added, under the tier's own query, for the
   same reason it restates Level 2's — and removing that restatement from a payload makes the guard
   fail on the unfolded Duo exactly as the iPad sidebar did (tested, not assumed).
5. **`scripts/add_native_links.js` + Capacitor's App plugin — A LINK THAT OPENS THE APP MUST ALSO
   OPEN THE RIGHT PAGE, and until 2026-12-01 nothing did that.** The entitlement, the AASA,
   `assetlinks.json` and the intent filter decide ONE thing: whether the system opens the app.
   Which page is a second mechanism entirely — a plugin in the project to hand the URL over and a
   listener in the page — and the project had neither: four dependencies, no `@capacitor/app`, no
   `appUrlOpen` anywhere. Two docs had said "find out" since September. **It could not show,
   because both store builds claim a host no shared link uses, so no link had ever opened either
   app.** 1.1 corrects the claims; with only that, a tapped link would have opened the app ON
   WHATEVER PAGE IT WAS LAST SHOWING — worse than 1.0, where the same tap opens the browser on the
   right condition. The steps and the What's New line written that morning would have shipped it.
   **Fixing the first half of a two-half mechanism makes things worse, not half better. Before
   "correcting" a claim file, trace what happens AFTER the system honours it.**
   - Read from source, not memory (npm tarballs, 8.5.0 / 8.5.2 / app 8.1.2): neither core hands a
     URL to JS; the plugin emits `appUrlOpen` and **retains it until a listener attaches** — iOS's
     scene proxy holds a cold-start link until plugins load, Android's `BridgeActivity.load()`
     replays the launch intent. `Capacitor.Plugins.App` exists with no bundler: both shells
     generate the global per registered plugin (`JSExport`).
   - **Installing the plugin changes Android's Back button** unless told not to: its
     `OnBackPressedCallback` is on by default and, with no `backButton` listener and nothing to go
     back to, swallows the press — the app would stop leaving on Back. `capacitor.config.json` sets
     `plugins.App.disableBackButtonHandler: true`. **Read what else a plugin does before adding it
     for one thing.**
   - The handler parses a link with **the head script's own parser, lifted out of the tree** and
     re-emitted as a function, and the build fails if that parser and `boot()` disagree about
     which `RC_DEEP*` globals exist. Hosts come from the two claim files; routes from the
     `RC_ROOT` regex. Inert without the plugin, which is also the way back.
   - **`cap sync` works on Linux for both platforms** (it only writes text), so the generated
     wiring was produced by Capacitor's own tool and committed; a later `npm ci` + sync changes
     none of the eight tracked files. **Not compiled** — that needs the Mac.
   - `verify_native_links.js` (payload; 29 checks with a stand-in plugin, 21 fail without the
     step), `verify_native_project.js` (reads the project; 6 fail on the morning's state). Both in
     `preflight.sh ios|android`. **My first reload test "failed" on a working build**: the app keeps
     the address bar on the page it shows, so a reload taken ON the condition returns to it by the
     ordinary route. Go to the library first, then reload.
6. **Android claimed the wrong host too, and the guard was enforcing it.**
   `native/android/intent-filters.xml` said `roundscodex.com` because "the apex is the canonical
   origin (RC_SHARE_ORIGIN)" — false since the 2026-09-15 domains decision recorded at the top of
   this file — and `verify_routes.js` ASSERTED that host, so it passed on a project in which no
   shared link could open the app. It now derives the host from `RC_SHARE_ORIGIN` and checks the
   web tree carries `assetlinks.json` for the package. **A guard that hard-codes the answer
   certifies whatever was believed the day it was written.** ONE host only: Android's rule (read
   2026-12-01) is that on Android 11 and lower "verification fails if even one host cannot be
   verified", and the landing site serves no file. Android **1.1 (version code 2)** is prepared —
   `native/MAC-BUILD-ANDROID.md`, top section — and that file's asset-pack copy loop had said
   `rc-*` since the modules were renamed `rc_*`: with a hyphen it matches nothing, silently.

7. **The full-screen illustration takes the height of the screen from 600px wide (2026-12-02,
   payload only, `scripts/add_safe_area.js`).** Asked for from the simulator: *"Can we make the
   individual gallery page larger to fill more of the screen?"* Open Duo upright 437 → **545pt**
   wide, unfolded 335 → **413pt**; iPad 13" landscape 565 → 643; a phone on its side 191 → 269.
   - **The old page was already the largest that leaves nothing on top of it.** 132px stay free
     for the two bars, plus the insets, whether or not the bars are showing — and they fade 2.8s
     after every touch, leaving a small page in a black screen. So **any enlargement means the
     bars sit OVER the page while they show**, and that is the trade the physician was shown in a
     before/after picture rather than something to hide. Say so when it comes up again.
   - Because they now sit on artwork, the bars are floating pieces with their own backing: the
     title in a pill, the dots and thumbnails in ONE centred panel, the hint above it. The shipped
     gradients are nearly clear at the level of their own text — fine on black, unreadable on a page.
   - **`.viewer` takes PADDING top and bottom here, though it takes BORDERS at the sides.** Not a
     contradiction: the bars are absolute and add their own insets, so padding moves only the
     stage — which is the aim. The stage becomes the safe area exactly, and three things follow
     for free: the page is centred in it, the arrows (50% of the stage) are level with the page,
     and **the zoom's pan limits stay symmetrical** (`gClamp` reads the stage and assumes the page
     is centred in it). Offsetting the page instead would leave a strip of a zoomed page that
     cannot be brought into view. A zoomed page is now clipped at the safe area, not the glass.
   - **`.zhint.hide` is `opacity:0` and nothing else**, which never mattered while the hint sat
     below the page. Over the page, the invisible hint swallowed the swipe or double-tap that
     landed on it. `pointer-events:none` — it is a caption. **The new check found this in my own
     first draft**: 10 failures, one per large device, before the fix.
   - `.vbot.hide` animates `transform`, so the panel is centred with auto margins, not translateX.
   - **Phones are identical, proved element by element**: seven windows under 600px, all 52
     elements of the viewer, bars showing, faded, and on another page — 0 differences; two windows
     from 600px as the control, 52 of 52 differ. The closed Duo (466 wide) is a phone here.
   - `verify_safe_area.js`: **1,654 passed, 0 failed**; against that morning's payload the same
     suite fails **68** times, every one a new viewer check on a device from 600px. Below 600 the
     title-clear-of-the-page rule (trap five below) still stands and is still asserted.
   - Real touch over CDP at four sizes (swipes both ways, from the faded hint, across the page's
     top and bottom edge, across a gallery boundary; double-tap zoom, pan, reset; arrow,
     thumbnail, dot, Close): all pass. **Not run on WebKit** — the physician's simulator is the proof.
   - **The website's viewer is unchanged.** The tier is in the payload's block only, so no deploy
     was needed on the day of the build. Bringing it to the web tree is a deploy and a decision.
   - **Pre-existing, seen while here, NOT fixed:** on a phone the hint pill sits ON the row of dots
     (`.zhint{bottom:96px}` against dots at 104–110px), and the dots paint over its text. Web
     tree, every device, since the viewer shipped. Cosmetic; it needs a deploy.
   - The runbook's check is **nine numbers now: `1 2 0 6 2 1 1 1 1`** (the fourth went 5 → 6: the
     tier is one more `(min-width:600px)` rule).
   - **I pushed the guard after running it on ONE platform, and it was wrong on the other.**
     `preflight.sh ios` was 19 / 0 / 0, so it went out; `preflight.sh android`, run an hour later,
     failed "safe areas" ten times — on a layout that was right. The check measured the page's top
     and bottom edges, and **an Android payload is the base module alone: its 1,153 media files are
     in the asset packs, and an `<img>` with no file behind it is a 20pt box.** It now makes the
     claim through the WIDTH, which is what the rule sets (1.5 × width = safe height − 16), and
     measures the edges only where the artwork loaded. **A check must not need the pictures to
     judge the frame they hang in — and a change to a shared guard is not finished until BOTH
     preflights have run.** The earlier viewer checks never noticed the missing artwork because
     they only asked for a width over 120px.
   - **The background task reported "exit code 0" for that failing run.** The command ended in
     `; tail -8 log`, so the status was `tail`'s. The log's own last lines said `NOT READY` and
     `preflight android exit 1`. Read the verdict the tool printed, not the status of the pipeline
     it was wrapped in — and end a wrapper with `exit $rc`.
   - **A check that skips itself is not a check that passed.** Chasing a total that moved between
     1,653 and 1,654 found section E's "the end of the page clears the tab bar" guarded by
     `if (end.low)`: on the Library, phone held sideways, the page had sometimes not settled 140ms
     after the scroll, nothing was found, and nothing was asserted or said. Two verbose runs and a
     `comm` named it. It now looks twice and, if it still finds nothing, is COUNTED and NAMED as
     `NOT RUN` in the summary. Pre-existing since the suite was written; unrelated to the viewer.

**Five traps from the safe-area work, each of which cost a wrong first answer:**

- **"This block is appended last, so it wins" is true of every LATER BREAKPOINT too, and of nothing
  in the BODY.** The block's unscoped `.nav{bottom:…}` out-ranked Level 2's `bottom:auto` at 1180,
  and a box with `top` AND `bottom` and `height:auto` is **stretched between them**: the iPad
  sidebar measured 287px in the web tree and **498px in the payload**. It is in the Android build
  on Play and would have gone to iPad with this one. `verify_large_screen_l2.js` could not see it —
  it is right about the web tree. In the other direction, `#rc-gate`'s rule lives in the
  `about-css` stylesheet **in the body**, 5,000 lines after the head, so a same-specificity rule in
  this block lost to it; it needs the `body` prefix. **Any rule added to this block has to be
  checked against each tier and against every stylesheet outside the head.**
- **A media query reads the VIEWPORT, and an inset down one side makes the viewport a lie.** At
  466 wide with an 84 strip there are 382px to draw in, and the app's 405/400/376px rules do not
  fire, so the outer display would get the 466 arrangement squeezed into 382 with nothing under the
  strip and no assertion failing. `env()` cannot go in a media query; container queries would put
  containment on an ancestor of five fixed boxes. So a few lines of script **shift every
  `(max-width:N)` threshold by the side insets in the CSSOM** — `viewport ≤ N + insets` *is*
  `usable ≤ N`. It rescans when a stylesheet is added (three parts of the app inject their own).
  **Tested as an equivalence, not a property list:** 466 + strip must be element-for-element
  identical to a plain 382 phone, on 16 screens, strip on either side.
- **Chromium can emulate the insets for real.** `Emulation.setSafeAreaInsetsOverride` over CDP makes
  `env(safe-area-inset-*)` resolve to the values given (measured on 158: 11/84/21/7 reads back
  exactly). So the guard is the page's own CSS reacting to real `env()`, not a copy with numbers
  substituted. **This is the tool every earlier safe-area question on this project lacked.**
- **`position:fixed` boxes get nothing from `<body>`.** Five carry content (tab bar, toast, viewer,
  NCLEX, disclaimer). The viewer takes **borders, not padding** — its bars are `position:absolute`
  and lay out against the padding box, the same trap already recorded for `.vtop`.
- **"Inside the safe area" is not "not on top of each other" (2026-12-02).** With the Duo open and
  upright the viewer's title sat ON the page, 8px over the artwork. The page is centred in the
  WHOLE screen while its title hangs from the TOP inset alone, so the room between them is
  `8px + (bottom − top)/2`, and the model's 54 over 21 makes that negative. Every leaf was inside
  the safe rectangle, so check H passed; **it was found by rendering that posture for mock-ups the
  physician asked for an hour before the build, not by any assertion** — the second time on this
  device that a picture caught what 1,300 checks did not. `.vslide` now also subtracts
  `max(0px, top − bottom − 4px)`: zero on everything already shipped (an upright iPhone is limited
  by width; an iPad is 24 over 20), 6px of room where it bites. `verify_safe_area.js` asserts the
  gap and fails on exactly that one device against the 12-01 payload. The runbook's eighth grep
  is this. *(Later the same day the rule became a PHONE rule: from 600px the viewer is arranged
  the other way round — item 7 above. With the real top inset, 84, the overlap would have been
  17pt, not 8.)*

**`rcSafeArea()`** is in every payload: type it in Safari's Web Inspector (or `chrome://inspect`)
and it prints the four insets the page was really given, the usable width and how many rules it
moved. **It has still not been typed (2026-12-02)**; the device rows in `verify_safe_area.js`
marked `simulator` were measured off screenshots instead, and the rest are labelled MODEL. If it reads 0 while the app is
drawn under the strip, WebKit is not reporting the strip and the fix is native (pin the web view to
the safe area's side edges) — **deliberately not written**, because it would be uncompiled Swift for
a case that may not exist.

**What reading the Xcode project found in ten minutes, after three months of inferring it:**
`add_repo` on `kreithen/rounds-codex-native` works with no prompt for read.
- **iOS 1.0 (4) shipped claiming `applinks:roundscodex.com` ONLY**, so no shared link has ever
  opened the iOS app. Known since September, filed as a 1.0.1 item, never read. Fixed on that
  repo's `claude/ios-large-screen-layout-6n2sur`; `verify_universal_links.js` now reads the
  project's entitlement and fails on the shipped one.
- **The iOS icon was never cropped** (see the icon note above). A "fix" was queued for a defect that
  did not exist, and the fix would have been rejected at upload.
- **The status-bar style added for Android in September reaches iOS in this build**: `DARK` maps to
  `.lightContent` (read from `SystemBars.swift`), so the clock goes white. 1.0 follows the system
  appearance, i.e. dark-on-dark in light mode.

**2026-12-03, the second sitting on the simulator — what it settled and what it cost:**
- **The larger viewer is CONFIRMED on WebKit**: both open positions show the page at the new size,
  and closing the phone left the reader on the same page.
- **"The page is sideways when I close the phone" was the simulator's pose, not the app.** Rotate
  turns the simulated phone and Closed keeps it turned; Device Hub then DRAWS that closed phone
  standing up, so a correct landscape layout looks like a sideways page. The proof was in the
  picture: the page was centred away from the camera end by the left inset a sideways phone
  reports. `Device → Orientation → Portrait` stood it upright. **Before changing an orientation
  setting because of a simulator picture, work out which way the simulated phone is facing** —
  the drawing is not evidence. Apple's rule, read that day: the outer display "behaves like any
  other iPhone" (the app's orientation list applies, no upside-down), and on the inner display
  "interface orientations are ignored". So a portrait-only iPhone list would lock the closed Duo
  AND every ordinary iPhone, and leave the open phone turning. Offered; not taken.
- **Device Hub's Screenshot BUTTON fails on the Duo (Xcode 27.2)**: "Cannot choose between 2
  displays. Specify one by its unique ID". **`Controls → Screenshot` in the menu bar works**, and
  gives 1398 × 2034 closed and 2853 × 2007 open. `native/SCREENSHOT-SHOTLIST.md` has the detail.
- **The physician works one or two commands at a time and sends a picture after each.** A
  twelve-step list was answered with "what is the next step exactly". Give the next small block,
  say what each line should print, and say when to send the picture. And when a list has a GUI
  control that looks like the one that fails, name where the working one IS ("the menu bar at
  the very top of the Mac's screen"), not just what it is called.

**2026-12-03, the upload — 1.1 (5) IS WITH APPLE, and it took seven rounds that should have been one:**
- **Xcode 27.2 opened the Organizer's upload with "No Accounts".** The sign-in did not survive the
  move to the new Xcode. `Settings → Apple Accounts → Sign In…` first.
- **Then: "Unable to process request - PLA Update available … agree to the latest Program License
  Agreement" and "No signing certificate "iOS Distribution" found".** **Quitting Xcode (⌘Q),
  reopening it and distributing again uploaded the build.** Nothing was accepted in between,
  because nothing was ever offered: the Account page, its Agreements card, App Store Connect
  (Chrome and Safari) and the Certificates page all showed no notice.
- **The order I worked it in was the mistake.** Five rounds of website pictures and four web
  look-ups came before the two-minute test, and when I finally proposed that test I had just
  told the physician it would probably fail. **When a tool refuses something account-level
  straight after a fresh sign-in, quit it, reopen it and try again BEFORE investigating the
  account.** It costs two minutes and it is the only step that can end the problem.
- **Two wrong inferences, each from a real fact.** (1) Xcode listed the sign-in as **"Admin"**, so I
  concluded the membership belonged to a second Apple sign-in. Users and Access showed ONE user,
  "Account Holder, Admin": **Xcode 27 labels the Account Holder "Admin". Read a role where it is
  authoritative, not off another tool's label.** (2) Every public report of this message since
  October was cleared by accepting an agreement, so I predicted the retry would fail. Other
  people's cause is a prior, not a reading of this account.
- **The second error is a knock-on, and by design.** The August uploads signed with the
  cloud-managed certificate ("Distribution Managed" on the Certificates page, good to 2027-08-17),
  so the Mac holds no distribution certificate with a private key and never did. When Xcode
  cannot reach the signing service, that is the next thing it reports. Not a thing to fix.
- **UNEXPLAINED, and it may come back as a real block.** The Agreements card reads "Issued August
  18, 2026. Accepted August 18, 2026", and Apple's news feed shows newer versions of the Program
  License Agreement on **October 13 and October 29, 2026** that neither site offers this account.
  I cannot tell whether the restart cured it or the web sign-ins made in between did. **If the
  same message returns and a restart does not clear it:** only the Account Holder can accept, at
  the top of `developer.apple.com/account` (Apple's roles page: "by the date noted on your
  developer account landing page"); failing that, Apple Developer Support calls back from a
  request started at `developer.apple.com/contact`, US lines Mon–Fri 9 AM–7 PM Central.

**2026-12-03, 1.1 (5) ON A REAL iPHONE, through TestFlight — the first time any of this ran on a
device.** Apple had processed the build in about an hour and a half at most (uploaded 12:41,
offered in TestFlight by 2:15) and it installed straight away, which a build held for an
export-compliance answer does not. What the physician saw:
- **About reads "Version 2026.12.03"** — the stamp of the payload built that morning, so the phone
  was running the new build and not the App Store's 1.0 (4). **Ask for that line before believing
  any test on a phone that already has the app.**
- **"Leave us a review" opens the App Store on the app.** Item 1 above.
- **A shared link opens the APP, on the right page — all three ways.** Shared from Heart Failure
  to iMessage and tapped with the app sitting on Rx: Heart Failure. Tapped with the app swiped
  away: Heart Failure. `https://rounds-codex.netlify.app/g/dvt` typed into a message and tapped:
  the gallery, and Back went to its condition. So the entitlement, Apple's copy of the AASA, the
  App plugin and `add_native_links.js` all work together, warm and cold. **This is the half that
  was read from source and never compiled until this week.**
- **Airplane Mode, app closed first: a gallery page opened at full size.** The claim the listing
  rests on survived the new SDK.
- **My first question about the link was answered ambiguously, and it was my question's fault.**
  I offered three lettered outcomes after four steps; the reply was "it went back to the app, not
  safari", which does not say WHICH PAGE. Asking again as two checks, each ending in "note what
  the app shows", got "Heart Failure, Heart Failure". **Ask for the one observable that separates
  the outcomes, not for a letter.**
- **Still not seen:** ~~a real iPhone Duo (simulator only)~~ (seen 2026-12-04, below), and the
  iPad layout on anything but the web and the iPad simulator.

**2026-12-03, SUBMITTED; APPROVED and LIVE, reported 2026-12-04. iOS 1.1 (5) passed review on its first submission and releases itself (automatic release). Into review within about four hours of submitting.**
The exact fields, in the order that worked, are in `native/MAC-RUNBOOK.md` §7 of the 1.1 section;
the texts that went in are in `app-store-submission-draft.md`.
- **The iPad layout was seen on WebKit first** (iPad Pro 13-inch (M5) simulator, iPadOS 27.2). The
  picture measures to the design: the bar of buttons 286pt tall against 287 (the stretched one
  was 498), the container from 348 to 1228, the quiz exactly centred with no bar. And the clock
  is white in light mode on the real iPhone, on the physician's word.
- **What went with the build:** nine iPhone Duo screenshots (they are what Apple awards the badge
  for), four new iPad screenshots, What's New, the description with its two wrong claims fixed
  and one iPad sentence added, Copyright as `LLC`, and reviewer notes rewritten for 1.1.
- **App Store Connect has an "iPhone Duo" screenshot tab, and it is ONE set that takes all four
  sizes.** The shot list had hedged on whether both displays were wanted. Both went in together.
- **A counter is a checksum.** Each text was counted here before it was pasted, and the box's
  "characters remaining" read exactly 4,000 minus that, three times out of three. Give the
  expected counter with any text someone else pastes for you.
- **Two instructions in one message: the one the reader is waiting for gets done.** The tidy-up
  commands for the iPad pictures shared a message with "open App Store Connect"; the second was
  done and the first skipped, and twenty minutes later the question was "where are the ipad
  screenshots?". One line that works from either state fixed it (`mkdir -p …; mv … 2>/dev/null;
  open …`). Either leave an optional step out or give it a message of its own.
- **"Send me the four files" got four pictures of the Mac's window.** Right screens, wrong files;
  `sips` on `~/Desktop/*iPad*.png` found nothing saved. **Check that the files exist, at the right
  size, before sending anyone to upload them.**
- **Three dated notices are on the App Store Connect page** and are in `app-store-checklist.md`:
  age-rating answers by 2027-01-15; a security assessment and an AIGC declaration for the China
  mainland storefront by 2027-01-31. None blocked this submission. The China pair is a decision
  (comply, or leave that storefront), and nothing about either filing has been read yet.
- **"It doesn't show the new images of the Duo or iPad" — on the physician's own iPhone, after
  release.** Expected: the store shows each device its own set, so an ordinary iPhone gets the
  iPhone set (the August pictures, kept because they are still accurate on a phone). Apple's
  pages say so for no device in so many words and do not mention it for the Duo at all; App
  Store Connect's **Preview** button (on the *App Previews and Screenshots* tab) shows the page as
  each device sees it. **The way to tell iPhone visitors about the Duo and iPad is the
  Promotional Text**, which every device shows and which changes without a review; a 1.1 version
  is drafted in `app-store-submission-draft.md`.
- **Left undone on the Mac:** Xcode's rewritten `Package.resolved` in `~/rounds-codex-ios` is not
  committed, so `kreithen/rounds-codex-native` is one file behind what was shipped.

**2026-12-04, 1.1 ON A REAL iPHONE DUO — seven photos from the physician, the first sighting on
the device itself.**
- **Every posture renders as designed.** Closed: clear of the strip, white clock. Open upright: tab
  bar along the bottom, three cards across, the reading column, the audio bar playing. Partly folded
  upright (the tabletop pose, fold across the middle): the page just runs across the fold and reads
  fine. Open flat: **the v152 side rail switched on**, so the real window is inside the tier's box.
- **The real width matches the model to about a point.** Measured off the open-flat photo of the
  galleries index **with the app's header as the ruler**: the back and share buttons' centres are
  593pt apart in the app and 790px in the photo, and on that scale the title's two edges land within
  1px of the photo. So the header runs 200 → 867 and the screen 0 → 951: strip 84. The height cannot
  be read off that photo (corners, perspective). `rcSafeArea()` has still not been typed.
- **The inner front camera sits INSIDE the page, and nothing tells a web view.** Apple, *Designing
  for iPhone Duo*: *"The inner camera is behind the display and stays hidden until the camera is
  active"*; its region *"is only present when the camera is active … when the camera activates, the
  UI moves aside"*. Native apps get it as a `ReservedRegion`; neither Apple page read that day
  mentions web content, and no `env()` inset includes it.
  - **Where:** open flat, centre ≈ (678, 42) pt, ≈30pt across, fitted with the same ruler. Rotated
    to upright that is ≈ (627, 678); the upright photos agree to about 6pt.
  - **What it lands on, page at the top** (a scratch probe over 15 screens, both open positions):
    open flat, **the mode switch's label** — "Me" of *Medical Student* on the Library, "udent" on
    every condition page — and the end of the logo in a quiz's header; elsewhere, empty header.
    Upright, only content that scrolls: the end of a section-header row, a card's corner, a chevron.
  - **Unsettled: whether it shows while nothing uses the camera.** A dark disc in two of the three
    saved photos, faint in the third, minutes apart; Apple says it should not show at all. One look
    at a Duo in ordinary use settles it. If it does show, move the mode switch within the
    short-wide tier — **not** push the page down, since that tier exists to give the height back.
- **Two pre-existing slips on the Rx page, seen in the same photos, on every device:** the header
  says *"The 200 essential drugs … All 300 essential drugs live."*, and the count line puts "300"
  and "drugs" at opposite ends of the row (291px apart at 390 wide) — `.count` is
  `justify-content:space-between` and the number is not wrapped with its noun. One-line web fixes;
  the apps get them at their next build.
  **The header was fixed on the web in v154 (2026-12-05)** — "Claims about the app" above; iOS 1.1
  carries the old sentence until its next build. **The count line is unchanged:** it is a layout
  change nobody has been asked about, and since v154 rewrites that line its fix anchors on v154's
  form (`<b id="rxcnt">'+RX_DATA.length+'</b> drugs`), not v153's.

**Still true and easy to forget:**
- ~~**Nothing here has run on WebKit, iOS or a Duo.**~~ **It has run on the Duo SIMULATOR
  (2026-12-02), which is WebKit, and the layout held in five positions.** ~~Still true: no real
  Duo, no real iPhone on this build yet~~ — a real iPhone ran it on 2026-12-03 and a real Duo on
  2026-12-04 (both above). The runbook's step 4 says which of two failures means what.
- **The partly-folded posture is not handled.** Native apps get `ReservedRegion`; nothing
  equivalent is verified for a web view. **Looked for again 2026-12-01:** Apple's engineers'
  summary of their Duo group lab (forums thread 847644) describes Viewport Segments and Device
  Posture as opt-in experimental flags in Safari on iOS 27.1, so a shipped page cannot use them.
  The simulator has a **Partially Open** button, so what sits across the fold can at least be seen.
  **Seen on a real Duo 2026-12-04**, upright in the tabletop pose: a condition page with its audio
  bar simply ran across the fold and read fine. Nothing is done for it, and nothing looked wrong.
- **The Mac side was read from Apple the same day, because the runbook said "I do not know".**
  Xcode 27, 27.1, 27.2 and the 27.3 beta all need **macOS Tahoe 26.6 or later** (support table and
  both release notes). Simulators run in **Device Hub**, not Simulator.app: Closed / Partially Open /
  Open and a rotate button under the bezel, and a Screenshot button there that saves to the Desktop
  at full device resolution — **not ⌘S**, which the shot list had asserted from memory of the old
  app. Xcode 27.2 lists Duo screenshots as possibly **black for a few minutes after boot**; forum
  users report black captures in every pose but closed. **None of the Apple pages read that day
  gives a point size or an inset**, so the device rows stay a model until `rcSafeArea()` is typed.
- **The unfolded display's natural orientation is LANDSCAPE** — CONFIRMED on the simulator
  2026-12-02 (until then it was my reading of Apple's sizes: 951 is about twice the closed width,
  669 matches the closed height). That shape is what the v152 rail is for, and the rail came on. **If the real window is outside 900–1023 × 500–720 the rail simply
  does not switch on** and the app shows v151's layout, which works; the runbook asks for
  `rcSafeArea()` and `innerHeight` so the box can be corrected from a real number.
- **Android gets all of this at its next build** — same chain, same bytes — including the sidebar
  fix it needs today. That build is prepared as 1.1 (2); see item 6 above. **Still unexplained:**
  `ROAD-TO-PUBLISHED.md` records `roundscodex.com/c/chf` opening the Android app in September, and
  the landing site's tree has no `assetlinks.json`. roundscodex.com does not resolve from a session
  (nor for the fetch tool), so it cannot be looked at from here; `adb shell pm get-app-links
  com.roundscodex.app` on the Play build settles it in one line and is asked for in the runbook.
- ~~**Whether a tapped link really arrives is unverified on both platforms.**~~ **iOS: CONFIRMED on
  a real iPhone, 2026-12-03** — see the paragraph above. **Android is still unverified**: two `adb`
  commands on an emulator with the Play build, at its next build. If they fail there, the way out
  is the plugin AND the claim together.
- **Pixel comparisons race when run in parallel.** A fixed settle time that is enough on an idle
  machine is too short on a loaded one; `verify_layout_tiers.js` waits for network idle, then for
  three agreeing reads, and counts a mismatch only if it survives two re-reads — and a **control
  run** (the same tree against itself) is what showed the library pane differs every time.

## Large screens — Level 2 shipped as v146/v147 (2026-09-16)
`scripts/add_large_screen_l2.js`: above **1180px** the nav becomes a left sidebar and the list you
came from stays on screen beside the item you opened. Guarded by `verify_large_screen_l2.js`
(35 checks, 22 fail on the pre-patch tree), in `preflight.sh`. `CACHE` v143 → v146, then v147.
- **The list pane hides the library's hero** (`> #screen .hero`). Measured both ways in all three
  modes: with it, 613px of chrome above the first card and TWO cards in view; without, 467px and
  THREE. Search and the USMLE / Galleries buttons stay — they are navigation, and the sidebar does
  not carry them. Same reasoning as hiding the duplicate mode toggle in the right pane.
- **To change this layout, re-run the patcher from the pre-Level-2 file** (`git show <pre>:index.html`)
  rather than patching the patched one. v147's diff against v146 is +10/−0 because of that, and
  `add_large_screen_l2.js` stays the single source of truth. Read `large-screen-plan.md`'s Level 2
section — it now carries what was built and the seven places the plan was wrong or silent.
- **The router is NOT rewritten.** `paint()` renders the stack top into the right pane and its
  parent into the left one; `back()`, `rcSyncURL()` and share links are untouched. **Two panes is a
  rendering fact, not a routing one** — that is the answer to the plan's open question.
- **1180 is measured, not chosen**: `.app` sits at `(W + 200)/2 - 440` and must clear the 168px
  rail plus gutters, which needs W ≥ 1096. iPad **13" portrait is 1024 and stays single-pane**.
  *(2026-12-01: the tiers BELOW this one moved — Level 1 starts at 600 and the 880 container at
  900 — but 1180 and the rail's 1024 did not. See the iPhone Duo section above.)*
- **Selecting a sibling REPLACES the stack top** — pushing makes Back walk out through every card
  you clicked. **The condition swipe is off** in two-pane, because its handler is bound to `#screen`
  and that now holds the LIST. **The rail is off** too: rail + list needs 1208px of content.
- Two traps worth keeping: a grid item with an explicit `grid-column` and no `grid-row` is still
  auto-PLACED (the list went to row 2, 5,224px below the fold, with every other assertion passing);
  and `position:sticky;top:8px` pushes an element whose natural position is above 8 down to it, so
  two columns of one row stop lining up.

## Large screens, link previews and the brand artwork (branch `claude/ios-large-screen-layout-6n2sur`)
**Read `HANDOFF-large-screen-and-previews.md`.** Twenty commits, eight deploys (v138–v145), all live
and confirmed. It carries what shipped, the four things easy to undo by accident, what is waiting on
the physician, and what was deliberately left alone with the reason. It is the newest branch on the
native line — **continue from it, not from `claude/no-wall-ios-variant-nbyd9v`.**

## The native iOS app — ITS OWN CONVERSATION (2026-08-17)
> **2026-12-01: the next build is 1.1 (5), and the project is no longer on one Mac only.** It is in
> `kreithen/rounds-codex-native` (the folder on the Mac is still `~/rounds-codex-ios`), readable
> from a session with `add_repo`. See "iPhone Duo and iOS 1.1" above and the 1.1 section of
> `native/MAC-RUNBOOK.md`. The paragraphs below are the August state and are kept as history —
> "Nothing native exists yet" stopped being true on 2026-08-17.

Building the website into an App Store submission. Handed off to a separate conversation on branch
**`claude/native-ios-app`**. **Read `HANDOFF-native-ios-app.md` first**, then
`app-store-checklist.md` (the single current checklist — the three older store docs are superseded
and say so at the top).
**Nothing native exists yet**: verified 2026-08-17, there is no `ios/`, no `capacitor.config.*`, no
`.xcodeproj`, no Podfile and no Swift in either repo. `native-app-plan.md` is a design.
**A session cannot build, sign, archive or upload an iOS app** — no macOS, no Xcode, and no WebKit,
so nothing can be tested as Safari renders it. The engineering (the no-wall variant, size, Universal
Links, Spotlight, the copy) happens here; the archive, the screenshots and App Store Connect are the
physician's Mac. Do not hand over something that has never been compiled.
**Two decisions taken 2026-08-14**: Apple Developer Program enrollment as **Rounds Codex, LLC**
(Organization), and **no login wall on iOS** — it stays on the web. That second one is a *build*,
not a deletion: three in-app surfaces still assert an account exists, and the Privacy page's "we
hold your email address" would contradict a "Data Not Collected" privacy label outright.

## The native Android app — ITS OWN CONVERSATION (2026-09-09, updated 2026-09-14)

> **Where it stands after 2026-09-17.** The **Google Play organization account is created and FULLY
> VERIFIED** — developer name `Rounds Codex`, account ID `4703111188826193257`, owner
> `admin@roundscodex.com`, organization **ROUNDS CODEX, LLC**, D-U-N-S **`148718973`**.
> Website ✅ (Search Console domain property, GoDaddy), identity ✅ (the Articles of Organization PDF
> was accepted — the $5 Certificate of Status fallback was never needed), **both phone numbers ✅**,
> which unlocked on their own once the first two cleared. **`Create app` is active and a Draft app
> already exists**: `Rounds Codex: Clinical Atlas`, package **`com.roundscodex.app`** — the same name
> `native/android/intent-filters.xml` and `scripts/make_assetlinks.js` already assume.
> **§4.0 IS DONE (2026-09-18).** `kreithen/rounds-codex-native` is private and holds the Capacitor
> project; the **Android platform is generated, patched and pushed**. A session turned out to be able
> to run `npx cap add android` itself — the npm registry is reachable here even though
> `dl.google.com` is not, and `cap add` only lays down a template. **Capacitor is 8.5.0**, so Node
> ≥ 22 and **targetSdk 36**, which is Play's requirement for a new app. Everything left needs the
> Android SDK: **`native/MAC-BUILD-ANDROID.md`** is the ordered command list.
> **§4.3 IS SETTLED (2026-09-21) — OPTION A WORKS.** `WebViewLocalServer` reads a file straight out
> of a Play **install-time asset pack**, with no code change, no plugin and no Java. Built and run by
> the physician on a Pixel 8 emulator (Android 16 / API 36, arm64, Google Play image), deployed
> **from the app bundle** so the eleven packs installed as split APKs (`:app:extractApksFromBundleForDebug`
> in the log). Galleries open, full-size pages render, and they render in Airplane Mode. So the size
> design holds: **84.3 MB base against Play's 200 MB cap, 741.9 MB in eleven install-time packs**;
> option B (`RC_MEDIA_ROOT` streaming) is not needed and `add_media_root.js` stays unused, and
> `PLAY-LISTING-DRAFT.md` §7.4's offline claim is TRUE as written.
> **`installDebug` and a plain Run install the base module ONLY**, so a gallery 404s there and reads
> exactly like the design failing — deploy from the bundle (Run → Edit Configurations → Deploy:
> “APK from app bundle”) before concluding anything.
> **STEPS 5–7 ARE DONE (2026-09-21).** Upload key generated (`~/rounds-codex-upload.jks`, alias
> `upload`, on the physician's Mac and nowhere else); signed release bundle **808 MB / 847 MB
> installed / 8m 22s download**, all eleven packs in it, uploaded to **Internal testing** as
> version 1 (1.0), targetSdk 36. Play raised nothing about size, asset packs or large screens — the
> only two warnings were "no testers specified" and "no deobfuscation file", and the second is
> correct and permanent (`minifyEnabled` is false because the Java layer is a shell and the real
> code is JavaScript, which R8 never touches). **`assetlinks.json` shipped live as v150**, app
> signing key SHA-256 `82:36:E4:...:FA:01`, `roundscodex.com` only.
> *(CORRECTED 2026-12-01 — that last clause is the mistake, kept as written because it is the
> record of what was believed. The FILE is served by `rounds-codex.netlify.app`; the FILTER in the
> 1.0 manifest names `roundscodex.com`, the landing site, which serves no such file. They never
> matched, so a link shared from the Android app opens the browser. Fixed for 1.1 — see item 6 of
> "iPhone Duo and iOS 1.1". The `roundscodex.com/c/chf` observation two lines below is therefore
> unexplained, not proof.)*
> **INSTALLED FROM GOOGLE PLAY AND VERIFIED, 2026-09-21.** Pixel 8 emulator (Google Play system
> image), internal testing track, `installer=com.android.vending` — so galleries render from
> **Play-delivered** asset packs, not a local bundle extraction; a gallery never opened before
> still renders in Airplane Mode; and `roundscodex.com/c/chf` in Chrome opens the app, which proves
> v150's `assetlinks.json` end to end. **Check provenance with
> `adb shell pm list packages -i com.roundscodex.app` before believing such a test** — a Studio Run
> reinstalls the debug build and looks identical. Uninstall that debug build first or Play refuses
> the install on the signature mismatch, and read "Something went wrong on our end" straight after
> publishing as propagation of 847 MB rather than a bad bundle. `adb` is at
> `~/Library/Android/sdk/platform-tools`, not on PATH.
> **Two Console traps worth keeping.** *App integrity* is now a signpost that forwards to *Protected
> with Play*, and the certificates are on NEITHER — go straight to
> `.../app/<APP-ID>/keymanagement`. And on that page **the only fingerprint rendered as plain text
> is the UPLOAD key's**; the app signing key's sits behind copy chips with no visible value, so
> reading one off the page by eye gives you the wrong one. Copy the **Digital Asset Links JSON**
> block at the bottom instead — Google builds it from the right key.
> **Capacitor's `org.gradle.jvmargs=-Xmx1536m` cannot write this bundle.** `FinalizeBundleTask`'s
> `AabFlinger` buffers entries while zipping ~830 MB and dies with `OutOfMemoryError: Java heap
> space`; raised to 4 GB in the native repo. It presents as **nothing at all** in Studio's Build
> Output — the daemon goes away, so there is no FAILURE block and the log just stops after the task
> name. Only `./gradlew --stacktrace` from a terminal names it. It also succeeded once before
> failing, because how close the default runs to the limit depends on what the daemon is still
> holding from earlier tasks.
> **LIVE ON GOOGLE PLAY 2026-10-01** — `play.google.com/store/apps/details?id=com.roundscodex.app`,
> approved on submission 1 after nine days in review. A support ticket opened on 30 Sep (day 8,
> which is Google's own threshold for asking) was never answered and did not need to be; the review
> simply took its time. **Nine days is normal for this shape of submission** — first app from an
> account verified five days earlier, medical category, 847 MB in eleven asset packs — and a
> weekend inside it meant day 8 was only six business days. Policy status stays empty until an app
> has been reviewed, so an empty Policy status page during review is the correct state, not a
> missing item.
> **roundscodex.com was updated the same day** (commit `4425ae2`, Netlify deploy `6abe93c9`, state
> `ready`): both official store badges, `operatingSystem "iOS, Android"`, both stores in the
> JSON-LD `downloadUrl`, and the live copy corrected — it had been carrying BOTH 2026-08-30
> launch-email errors plus "free for life" eight times, contradicting the 2026-09-14 grandfathering
> decision. The landing work lives on `claude/native-android-app-fzzjss`; only `landing/` was
> pushed to `main`, so `scripts/verify_listing_counts.js` — which now covers the landing page's own
> wording and checks 23 counts — is still branch-only and nothing on `main` runs it.
> (historic) **SUBMITTED TO GOOGLE 2026-09-22 09:38 — submission 1, In review.** Production release 1 (1.0),
> store listing, app content and store settings, all countries. Outcome arrives by email to
> `admin@roundscodex.com`; Managed publishing is OFF, so an approved app publishes itself.
> **The last trap, and it cost a morning: "Send app for review" is greyed out with "complete the
> required steps in the app dashboard" even when every setup task is done**, because it submits a
> PRODUCTION release and there wasn't one. The chain is hidden at the BOTTOM of the Dashboard under
> *Create and publish a release → View tasks*: select countries, create the release, preview,
> submit. Worse, **the setup checklist DISAPPEARS when it completes**, so "everything is done" and
> "the card is missing" look identical — do not read the empty space as either. Use **Add from
> library** rather than Upload: the internal bundle is the one proven to install from Play.
> Free/paid is already locked to **Free** by the internal-track publish, which is what option D
> wanted.
> One non-blocking follow-up remains: the Console's unread notifications.
> **Grandfathering is DECIDED (option D, both platforms)** — see the section below. Built 2026-09-14:
> `scripts/verify_routes.js` (the five-places route invariant),
> `native/android/intent-filters.xml`, `scripts/make_assetlinks.js`.


Rounds Codex on Google Play. Branch **`claude/native-android-app`**, based on
`claude/native-ios-app` (NOT `main` — the payload scripts have never been merged).
**Read `HANDOFF-android-app.md` first**; it carries the whole plan, the Play-specific decisions and
what is already built.
**Decided there and not to be reopened: Capacitor Android, not a TWA** (`store-strategy.md` §3's TWA
recommendation predates the iOS app and is superseded — a TWA wraps the live origin, which has the
login wall the app does not have, and has no offline story).
**The payload chain is now two-platform and the two trees are byte-identical** — `build_ios_payload.js`
is `build_native_payload.js --platform ios|android`, with the old name kept as an alias.
`scripts/strip_service_worker.js` is new and applies to BOTH: on iOS the worker could never run
(WebKit does not run one on a custom scheme), **on Android it registers, activates and controls the
page**, keeping a second copy of the shell in Cache Storage across app updates.
**Play caps the base module at 200 MB compressed download**, so `--platform android` without
`--asset-packs` is refused at build time. Apple's 4 GB ceiling is why iOS v1 could bundle 826 MB and
Android cannot; that is the only thing the two builds do not share.
**A session cannot build, sign or upload an Android app either** — `dl.google.com` is blocked by the
agent proxy, so there is no Android SDK here. Gradle and a JDK are installed and `maven.google.com`
is reachable; do not spend a session routing around the rest. **Chromium headless IS a good proxy
here, unlike on iOS: Android WebView is Chromium.** What it cannot represent is a given phone's
WebView version, and it cannot test the activity-side edge-to-edge setting at all.

## The mislabelled-anatomy project — MOVED TO ITS OWN CONVERSATION (2026-08-09)
Leader lines that do not land on the structure they name: 119 pages examined, **81 wrong**,
553 findings. Handed off to a separate conversation on branch
**`claude/anatomy-label-corrections`**. **Read
`galleries-staging/HANDOFF-anatomy-label-corrections.md` before touching leader lines, the
81-page work order, the Higgsfield panel-correction route, or MSK H7 (the deep peroneal nerve
map).** Do not work it from the main build conversation — two sessions pushing one branch
collide, and the handoff carries state this file does not. It is **not launch-blocking**.

## Incoming gallery batches — what to check before building
- **THE PAGES ARRIVE AS CHAT PASTES FROM THE PHYSICIAN'S PHOTO ALBUM, AND THEY ARE FULL
  RESOLUTION. Look in `/root/.claude/uploads/<session-id>/` BEFORE asking for files** (established
  2026-08-08; the physician confirmed this has been the route for *every* gallery). The two MSK
  galleries came through at exactly **1024×1536, ~2.5 MB PNG** — the standard — and were built
  straight out of that directory. **They are not "screenshots" in any lossy sense.**
  I assumed a chat attachment must be downscaled, never checked the directory, and spent an entire
  session asking for files that were already on disk — chasing Google Drive, the Netlify connector
  and a production re-export in turn. **The cost of one `ls` is nothing; the cost of that assumption
  was most of a session and the physician's patience.**
  - Filenames are `<uuid>-<STEM>.png` and **the same image appears several times under different
    uuids** (2–3 copies each). Dedupe by md5 before counting: 42 files were 21 unique pages.
  - **Identify each page by OCR, not by order.** `tesseract` is installed. Invert the crop first —
    the pages are light-on-dark, and tesseract wants dark-on-light. The header strip (top ~6% of
    the page) gives `IMAGE n OF 10` plus the ICD-10 code; the bottom ~5.5% gives the footer
    `IMAGE TITLE`, which is the authoritative page title. That mapping is exact and beats reading a
    contact sheet by eye.
  - **A duplicate page is resolved by reading the panel that differs**, not by timestamp: hip
    fracture page 3 arrived in two takes and the canonical one was picked by OCRing the risk-factor
    panel for "Advanced age (>65 years)".
  - **Commit the masters** next to the gallery's `titles.json`. Upload directories are ephemeral and
    die with the container, which is why the masters for 26 of the 27 sub-standard galleries are
    gone and cannot be recovered from this repo.
  - **Consequence for the 27 sub-standard galleries (task #34):** they were almost certainly
    *delivered* at 1024×1536 and downscaled to 800×1200 by our own old pipeline. So the fix is
    probably **re-pasting from the album, not a production re-export** — pilot one gallery, measure
    what arrives, and only ask production if it comes back small. See the banner on
    `REEXPORT-REQUEST-1024x1536.md`.
- **Compare against what is already live first.** Two of the three batches received on 2026-07-30
  were largely re-sends: 20 of 25 pages, then 10 of 75, were byte-identical to deployed artwork
  (mean pixel diff <2/255 against the JPEGs is compression noise, not a revision). Diffing first
  saved rebuilding four galleries. Do it before reading titles.
- **Page order comes from the `IMAGE n OF 10` header, never from filenames or arrival order.**
  Every batch so far arrived shuffled. Read the header strip; the fastest way is to crop
  y≈12–82 from each page and tile them into one contact sheet, then one crop of y≈150–265 for
  the subtitle titles. Two images to read instead of seventy-five.
- **I mis-read a contact sheet once and reported two pages as revised when they were not** — the
  swap was mine (up-19/up-20). If a diff says DIFFERENT, re-check the mapping before believing it.
- **Check the logo lockup and the header progress dots on every page.** `fix_page_logo.py` redraws
  the canonical lockup (nephrolithiasis arrived with a ™ variant on pages 5–10). The dots should be
  ONE filled dot at the current page; C. difficile renders them cumulatively and offset, and AKI
  pages 2/6/7 and BPH page 2 fill two. Cosmetic, but visible on every card and inconsistent with
  the other galleries — flag for re-render rather than repainting artwork.
- **Do NOT try to repaint the header progress dots — this was attempted and failed (2026-07-31).**
  The advice above ("flag for re-render rather than repainting artwork") is load-bearing. The
  neurology batch had the dots wrong two ways at once: the COUNT is not the page total (11–13 dots
  on a 10-page gallery, wrong even on pages whose fill is right) and Alzheimer's, Parkinson's and
  Guillain-Barré fill them CUMULATIVELY. A repainter was written that detected the row by
  autocorrelation, sampled the ring grey and disc cyan off the page itself, rebuilt the background
  by interpolating the rows above and below, and refused to touch a page it could not read cleanly.
  It still produced visibly damaged pages: half-erased dots left as "U" shapes and cumulative fills
  surviving underneath. It skipped 31 of 80 as unreadable. **Deleted rather than kept.**
  Five earlier detection attempts also failed (fixed-fraction crops, greyscale blob fill, cyan
  saturation, pixel clustering, even-spacing scan) — the header's y position drifts tens of pixels
  between pages, which defeats every fixed-geometry approach. What DOES work reliably is reading
  the dots by eye off the contact sheet `triage_incoming_gallery.py` writes.
- **`scripts/build_galleries_from_images.py`** is the post-content-split builder: pages to
  `assets/<id>/<id>-NN.jpg` q88, thumbs to the flat `gthumbs/` at 320px q82, compact PDF, and the
  `content/galleries.json` entry plus the id in `real`. `add_gallery.js` predates the split and
  patches `index.html`, so it no longer applies.
- **The download PDF embeds pages at 512×768**, matching the live galleries at ~1.1 MB per ten
  pages. Embedding the full 1024×1536 tripled the size.
- **74 of 181 conditions have a gallery as of 2026-08-01.** Seven categories complete: Cardiac (13),
  Endocrine (13), Gastrointestinal (12), **Heme & Onc (7)**, **Neurology (12)**, Renal & GU (7),
  Respiratory (10). Regenerate the coverage doc with
  **`python3 scripts/gen_gallery_gap.py`** — it reads `content/conditions.json` and
  `content/galleries.json` and nothing else, so it cannot disagree with what is deployed. The doc
  was always *described* as generated, but the generator was never committed, so it drifted: it
  read 55/181 while the app was on 63 and listed Heme & Onc as 0/7 the day all seven shipped. A
  coverage doc that is behind is worse than none — the next batch gets planned off it.
- **Two page-template versions are in flight at production's end (proved 2026-08-01).** A 90-page
  batch arrived with the cumulative-dot defect FIXED; a single gallery (`dic`) delivered hours
  later had it back, plus an orange second highlight colour and a half-cyan/half-orange hybrid
  marker. So *"they fixed the dots"* cannot be concluded from one gallery — **check the header
  strip on every delivery.** The same batch introduced a worse defect than the count: the single
  filled dot at the WRONG INDEX (iron-anemia p3 fills the 4th, b12-anemia p2 fills the 1st — both
  directions, so not a correctable offset). A wrong count is cosmetic; a wrong index tells the
  reader they are on a different page. All of it is in `DOTS-defect-for-production.md`.
