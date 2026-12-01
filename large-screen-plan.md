# Large screens: iPad, and a folding iPhone

> **LEVEL 1 IS LIVE as `v138-LARGE-SCREEN`, deployed 2026-09-14** (app repo commit `bef41c3`,
> built on branch `claude/ios-large-screen-layout-6n2sur`).
> Applied by **`scripts/add_large_screen.js`**, guarded by **`scripts/verify_large_screen.js`**
> (15 checks; 11 of them fail on the pre-fix tree, so it is a guard and not decoration), and wired
> into `scripts/preflight.sh`. Read those two files before changing any of it — they carry the
> measurements. Four things below turned out to be wrong or incomplete and are corrected in place:
>
> - **The count is twenty media queries, not fourteen** (16 `max-width`, 2 `hover`, 1
>   `prefers-reduced-motion`, 1 `print`). Still not one `min-width` before this change.
> - **"The gallery grid is already `auto-fill`" is wrong.** `.ggrid`, `.grid` and `.rxgrid` are all
>   a hard `1fr 1fr`; only `.res-grid` is `auto-fill`. Without explicit rules the widened container
>   gives you two enormous columns, which is worse than the ribbon.
> - **The prose cap buys much less than it looks like it should, because the shipped 468 px column
>   was already at a good measure** — 62–75 characters on body text. The reading views were capped
>   at **520 px**, a 52 px gain, and that is the honest ceiling. See the table in
>   `scripts/add_large_screen.js`.
> - **The resize test the plan asks for at the bottom found a live bug** on the first run:
>   `positionThumbs()` was never wired to `resize`, so the mode toggle's sliding thumb ends up 9 px
>   short of its button after any rotation across the 405 px breakpoint. Live today on any iPhone
>   whose portrait width is under 405 pt. Fixed in the same commit.

Written 2026-08-09. Not launch-blocking — this is a plan for after the 17th.

> **A caveat that shapes the whole plan.** I have no reliable information about an unreleased Apple
> foldable: not its dimensions, aspect ratio, hinge behaviour, or whether it exists. My knowledge has
> a cutoff and I will not design against rumoured specifications.
>
> **So do not build for a device. Build for width.** Everything below is expressed as CSS
> breakpoints, which is what actually determines the layout, and which pays off on iPad *today*
> whether or not a foldable ever ships. If one does, a width-based layout adapts to it on day one
> with no work — and if the rumours are wrong, nothing has been wasted.

---

## What happens today, measured

**The whole app is capped at 468 px and centred:**

```css
.app { width:100%; max-width:468px; min-height:100vh; }
.nav { max-width:440px; }
```

**Every one of the twenty media queries is `max-width`** (re-counted 2026-09-12; it was fourteen
when this was written). There is not a single `min-width` rule in the file. The app is designed phone-down, from 468 px to 320 px, and above 468 px nothing changes.

**So on an unfolded foldable or an iPad, the app renders as a narrow phone-width column in the middle
of a large black screen.** That is not broken, and it is not embarrassing — a lot of shipped apps do
exactly this. But it wastes most of the display, and on a device whose entire selling point is the
larger screen, the one app that does not use it stands out.

Three things would look specifically weak:

1. **The gallery grid.** *(Corrected 2026-09-12.)* The `auto-fill` rule quoted here is
   **`.res-grid`**, the resident specialty picker — not the gallery. The gallery grid is
   `.ggrid{grid-template-columns:1fr 1fr}`, and so are `.grid` (the library) and `.rxgrid` (the
   drug list): a hard two columns that do not reflow at any width. It is still the single biggest
   visual win — a DVT gallery shows eight pages at 1024 px instead of four — it just costs three
   explicit rules rather than nothing.
2. **The condition detail page.** Long single-column prose in a 468 px ribbon down the middle of a
   large screen, with the reader's eye travelling a short line length surrounded by emptiness.
3. **The nav bar.** Pinned to 440 px and centred at the bottom. On a large screen a bottom bar is the
   wrong pattern entirely — the thumb is nowhere near it.

---

## Three levels, in increasing cost

### Level 1 — Let it breathe (half a day, no risk)  ·  **SHIPPED v138, 2026-09-14**

Raise the container cap at large widths and let the grids reflow. Nothing restructures.

```css
@media (min-width: 720px)  { .app { max-width: 680px; } }
@media (min-width: 1024px) { .app { max-width: 860px; } }
```

*As built:* 680 and **880**, plus `.nav{max-width:560px}` from 720 up, explicit `auto-fill` rules
for `.grid` / `.ggrid` / `.rxgrid`, `.cu-list` turned into a grid, a 64ch cap on the two ledes that
sit inside grid views (`.cu-intro`, `.res-hero p`), and a 420px cap on `.pdfbtn`, which stops looking
like a button at 880. Everything behind `min-width`, so the phone layout is provably untouched —
`verify_large_screen.js --before <unpatched tree>` diffs the rendered geometry of 17 views at
320/375/390/430 and they are identical.

- Gallery grid goes to four columns — but it needs an explicit rule, see the correction above
- Library cards, calculator list, drug list all reflow
- **Cap the prose.** Condition text should stay near 65–75 characters a line; a 860 px measure is
  harder to read than 468 px, not easier. This means the *container* widens while the reading column
  does not, which is the opposite of what a naive `max-width` bump does.
  *(Built 2026-09-12.)* Done by making `paint()` publish the current view name as `.app[data-view]`
  and capping the reading views at 520 px in CSS — the reading views and the grid views share their
  root elements (`libHTML` and `detailHTML` both return `<div class="pad">`), so there is nothing
  else in the markup to select on, and a list of prose selectors is open where a container cap is
  closed. Measured: at 468 px body prose already runs 62–75 characters, so 520 px is the largest cap
  that keeps everything inside ~84. **There was never much headroom here — the width goes to the
  grids.**

Biggest bang for the effort. Also improves iPad immediately, which matters now.

### Level 2 — Two-pane at tablet width (2–3 days)  ·  **SHIPPED v146, 2026-09-16**

The Mail/Notes pattern: condition list on the left, the open condition on the right, both scrolling
independently.

- Fits the app's structure well — `go('detail', id)` already separates list from detail
- Turns the nav bar into a **sidebar** above ~900 px, which is the right pattern for a large screen
- The gallery viewer and quiz stay full-width overlays; they should not be squeezed into a pane
- **The real work is the router**, not the CSS: `stack`, `back()` and `rcSyncURL()` all assume one
  visible view at a time. Two panes means two simultaneous views, and the back-stack semantics have
  to be decided rather than inherited.

*As built and shipped:* `scripts/add_large_screen_l2.js`, guarded by
`scripts/verify_large_screen_l2.js` (35 checks, **22 of which fail on the pre-patch tree**), in
`preflight.sh`. `sw.js` `CACHE` v143 → v146, because `index.html` is precached in `CORE`. Seven corrections and
decisions that the plan above does not contain:

- **The breakpoint is 1180, and ~900 would not have worked.** The sidebar is 168 px in a 16 px
  gutter, so content has to start at x ≥ 200; `.app` is centred by `body{justify-content:center}`
  inside `padding-left:200px`, which puts it at `(W + 200)/2 − 440`. That clears 200 from **W =
  1080** and clears a right gutter from 1096. At 900 the nav would sit on top of the library's
  first card. It lands where it should: iPad 11″ landscape 1194 and 13″ landscape 1366 are in;
  **13″ portrait is 1024 and stays out**, correctly — there are 72 px a side there, which is a
  collision, not a sidebar.
- **The router is NOT rewritten, and the back-stack is inherited after all.** `paint()` renders the
  stack top into the right pane and its parent into the left one. `back()` still pops, `rcSyncURL()`
  still reflects the top, a shared `/c/<id>` link still seeds the same history. **Two panes is a
  rendering fact, not a routing one** — which is the answer to the plan's open question, and it is
  the reason this took a day rather than three.
- **The pairs are the ones `activeRoot` already knows.** library/detail, rx/rxdrug, calc/calcone,
  res/resspec, resspec/resdetail — the same parent map `paint()` computes for the nav highlight.
- **Selecting a sibling REPLACES rather than pushes.** With the list on screen you click through ten
  conditions; pushing each one makes Back walk you out through all ten. Same move `swipeTo()` has
  always made. This is the single most likely thing to get wrong and is invisible until someone
  presses Back four times.
- **The condition swipe is off in two-pane.** That handler is bound to `#screen`, which now holds
  the *list*, so unguarded it would silently change what is open in the other pane.
- **The rail is off in two-pane**, and that is a trade, not an oversight: rail + list needs 1208 px
  of content, which is a desktop and not an iPad. The rail's four blocks fall back into the
  narrative flow, which is exactly where they sit on a phone. A 1440 tier that keeps both is one
  additive rule if it is ever wanted.
- **`.pad`'s 112 px bottom reservation is released** once the bar is not at the bottom — written as
  `body .pad` so it wins on *specificity*, because `add_safe_area.js` appends its own `.pad` rule
  later in the native chain and source order is not ours to control there.

Two things that were measured and are worth keeping: a grid item with an explicit `grid-column` and
no `grid-row` is still auto-**placed**, so the first cut put the list on row 2, 5,224 px below the
fold, while every other assertion passed; and `position:sticky` with `top:8px` pushes an element
whose natural position is *above* 8 down to it, so the two columns of one row did not line up.

### Level 3 — Fold-aware (unknown, and premature)

Continuity across the fold: same scroll position and same open condition when the device opens or
closes, and respecting the hinge as a layout boundary.

- The web platform exposes viewport segments for this, but support and the exact API are exactly
  what I cannot verify from here
- **Do not start this until the device exists and can be tested on.** Designing a hinge-aware layout
  against rumour is how you build something that has to be thrown away.

---

## What to do, and when

| when | what |
|---|---|
| ~~After the 17th~~ **shipped 2026-09-14** | **Level 1**, as v138. `scripts/add_large_screen.js` + `scripts/verify_large_screen.js`. |
| ~~next~~ **shipped 2026-09-14** | **The condition page's side rail**, as v139. Asked for as "two columns of `.panel` cards"; built as a pinned 520px narrative plus a sticky 360px rail instead, because a condition page is a *sequence* and two columns make the reader zig-zag. `scripts/add_detail_rail.js` carries the full reasoning. The narrative is 488px of text, byte-identical to v138 — the rail is additive, not a widening. |
| ~~Before any tablet marketing~~ **shipped 2026-09-14/16** | **Level 2**, as v146 (`rounds-codex-app` `09279c1`). `scripts/add_large_screen_l2.js` + `scripts/verify_large_screen_l2.js`. It changes how the app is navigated above 1180px, so it went to the physician as a decision rather than as a polish item. |
| ~~When the hardware is real~~ **re-measured 2026-12-01** | **The hardware is real: iPhone Duo.** Its inner display is about 669pt wide upright and 951 as it unfolds, and both fell just short of a tier — 669 was still a 468px phone column with 101px of nothing a side. `scripts/lower_layout_breakpoints.js` (web v151) starts Level 1 at **600** and the 880 container at **900**; the rail (1024) and the two panes (1180) did not move, because neither fits in 951. Its outer display puts the status bar down the SIDE, which is left/right safe-area work in the payload chain (`scripts/add_safe_area.js`). Level 2 had NOT done most of the work, as it turned out: the device never reaches 1180. See `CLAUDE.md`, "iPhone Duo and iOS 1.1". |
| ~~Open, the physician's call~~ **decided and built 2026-12-01, web v152** | A side rail for windows that are wide and SHORT. The unfolded Duo is ~951 × 669, and there the library showed no complete card above the fold; with the rail and without the logo block it shows three. The physician chose **"Duo-shaped windows only"** from a mock-up, over the wider option that would have changed an iPhone held sideways — so the tier is a box, 900–1023 wide and 500–720 tall, and `scripts/add_short_wide_rail.js` says why each edge is where it is. It reuses Level 2's rail by copying its rules out of the shipped stylesheet. |
| **shipped 2026-12-01, web v153** | The screens with no tab bar (quiz, gallery, review) centred above 1180px. Level 2 reserved the sidebar's 200px on `<body>` even on the three screens that hide the sidebar, so they sat 100px right of centre from v146. `fix_l2_immersive_gutter.js`. Chosen by the physician before the 1.1 archive. |
| Deferred by the physician, 2026-12-01 ("Not for 1.1") | **Two gallery pages side by side on the opened iPhone Duo.** At about 951 × 669 the viewer shows one 2:3 page about 344 points wide, a little over a third of the display. A two-page spread would fill it. Not built because the viewer's swipe, zoom and chaining code is delicate and 1.1 was days from an archive. If wanted later: Duo-shaped windows only, the box the side rail uses. |

**One thing to do regardless, and cheaply: make the app resize gracefully.** *(Done 2026-09-12, and
it paid immediately: the first run of that test found `positionThumbs()` unwired from `resize`, so
the mode toggle's sliding thumb sat 9 px short of its button after any rotation across 405 px. A
pre-existing bug on every iPhone narrower than 405 pt, invisible on iPad, which never crosses it.
`scripts/fix_dtop_overflow.js` states in a comment that positionThumbs is "already wired to resize";
that comment is wrong.)* A foldable changes
viewport size *while the app is running*. The layout is CSS so it mostly follows, but anything that
measured a width once at boot will be wrong after the fold. Worth an explicit test — resize the
window mid-session in the headless harness and assert the gallery grid, the nav bar and the audio
scrubber all still behave. That test is worth writing before the device exists, because it also
catches iPad rotation, which is real today.

---

## What I would not do

**Do not add a tablet-specific build or a separate layout file.** One responsive stylesheet with
`min-width` breakpoints covers phone, unfolded phone, iPad and desktop. A second layout doubles the
surface that every future change has to be verified against — and this app already has a verification
suite that runs at 320/360/375/390/414/430 px. Adding widths to that list is cheap; adding a parallel
layout is not.
