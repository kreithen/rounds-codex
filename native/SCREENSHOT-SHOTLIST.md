# Screenshot shot list

**Written 2026-08-17.** Eight shots per size, at two sizes. Ids checked against the shipped content,
so every navigation below lands somewhere that exists.

**Required:** 6.9" iPhone. **Strongly recommended:** 13" iPad — a reference app that looks phone-only
on iPad loses installs, and the devices decision was Universal.

Guideline **2.3.3**: every screenshot must be the real app. Device-frame them and put the caption
*above* the frame; do not paint text over the UI.

---

## Before you shoot

1. Run the app on the simulator at **iPhone 17 Pro Max** (6.9") and **iPad Pro 13"**. Simulator
   screenshots are accepted and are far easier to get pixel-exact than a real device.
   (Xcode 26.6 ships the iPhone **17** family, not the 16 — checked on the machine 2026-08-17.)
2. **Dismiss the medical disclaimer first.** It is `#rc-gate` and it covers everything on a fresh
   install; a screenshot with it up is a screenshot of a disclaimer.
3. Nothing to pre-download — v1 bundles all the artwork, so every gallery page is available
   immediately and offline.
4. Set the status bar clean — full signal, full battery, a sensible time. `xcrun simctl status_bar
   <device> override --time "9:41" --batteryState charged --batteryLevel 100 --cellularBars 4`
5. **Shoot 3 and 7 in landscape on iPad.** The artwork is 2:3 portrait and the calculators are dense;
   both are what an iPad reader actually turns the device for.

---

## The eight shots

Captions are from `app-store-submission-draft.md` and the counts are current as of 2026-08-17.

| # | Where to be | How to get there | Caption |
|---|---|---|---|
| **1** | A condition page, Medical mode, scrolled to the top so the three-mode switch is visible | Library → **Heart Failure (CHF)** → mode switch set to **Medical** | **183 conditions. Three modes. One library.** |
| **2** | A gallery grid, full of real thumbnails | Heart Failure → **Illustrations** | **1,020 original clinical illustrations** |
| **3** | One illustration open in the viewer, zoomed slightly so it reads as interactive | From shot 2, tap page 1, pinch once | **Zoom in. Swipe through. Works offline.** |
| **4** | A quiz question with the answer revealed and the explanation showing | Heart Failure → **Take the Quiz** → answer Q1 correctly | **1,840 questions — every condition, explained** |
| **5** | A USMLE item with its illustration on screen | Medical mode → **USMLE PREP** → start Step 1 → advance to any illustrated item | **1,010 USMLE-style items across Step 1–3** |
| **6** | The Library card showing items due for review | Bookmark 3–4 conditions, then Library. The card appears **immediately** — `isDue()` returns true for an item with no schedule yet ("new means due now"), so there is nothing to wait for | **Bookmark it, and it comes back when you need it** |
| **7** | A calculator mid-use, with some boxes ticked so it shows a score | **Clinical Calculators** → CHA₂DS₂-VASc → tick 3–4 risk factors | **Ten clinical calculators, offline** |
| **8** | The Clinical Updates index | Library → the purple **CLINICAL UPDATES** button | **470 guideline updates, 25 specialties** |

**Shot 6 needs one step of setup, not a wait.** An earlier version of this file said the card was
empty until something became due and that you had to let a day pass. That is wrong, and it was
written from the prose rather than from `RC_REVIEW`: `isDue(id)` is
`return !it || !it.due || it.due<=today()`, so a bookmarked condition with no schedule is due the
moment you bookmark it. Bookmark three or four and the card is there. Everything else is immediate
too.

---

## Two more worth taking, if you want ten

Apple allows up to ten per size and the first two or three are all most people see, so these are
depth rather than priority.

| # | Where | Caption |
|---|---|---|
| 9 | The narrated audio bar on a condition page, playing | **Narrated modules for 31 conditions, with CarPlay** |
| 10 | Resident mode on a specialty page | **1,418 resident-level entries across 25 specialties** |

---

## iPhone Duo — added 2026-12-01, for 1.1

**This set is what puts the badge on the product page.** Apple: *"When you submit iPhone Duo
screenshots in App Store Connect, your App Store product page will display a badge to let people
know your app is optimized for iPhone Duo."* There is no form to fill in and no setting in the
project; the screenshots are the request.

**They must be of a build made with Xcode 27.1.** A Duo screenshot of 1.0 would show a phone-sized
window in the middle of the display — Apple's compatibility mode — and submitting it would be asking
for a badge with a picture that proves the app has not earned it.

Sizes, from Apple's *Screenshot specifications* page (read 2026-12-01):

| display | portrait | landscape |
|---|---|---|
| **outer** (closed) | **1398 × 2034** | 2034 × 1398 |
| **inner** (open) | 2007 × 2853 | **2853 × 2007** |

**How to take them** — Apple's page *Capturing screenshots and videos from devices*, read
2026-12-01. Simulators run in **Device Hub** now, not the old Simulator app:

- *"click the Screenshot button below the device in the canvas"*
- *"Device Hub saves the screenshot to the Desktop folder on your Mac."*
- *"Device Hub captures the screenshot at the full resolution of the simulated or physical device,
  regardless of the display resolution of your Mac."* So there is nothing to resize.

(This file said **⌘S** until 2026-12-01. That was the old Simulator app, written from memory;
Apple's page for Device Hub names the button and no shortcut.)

**DONE ON THE MAC 2026-12-03, AND THE BUTTON DOES NOT WORK FOR THIS PHONE — USE THE MENU.**
On Xcode 27.2 the Screenshot button under an iPhone Duo raises a box, *"Action Failed. Cannot
choose between 2 displays. Specify one by its unique ID"*, listing the inner display
(`LCD-1 (primary-1)`, 2007x2853) and the outer one (`LCD (primary)`, 1398x2034), and saves
nothing. **`Controls → Screenshot`, in the menu bar at the top of the Mac's screen, works every
time**, for both displays, and picks the one that is showing: **1398 × 2034** with the phone
closed and upright, **2853 × 2007** with it open as it unfolds — exactly Apple's two sizes, so
there is nothing to resize or rotate. Files land on the Desktop as
`Screenshot iPhone Duo MM-DD-YYYY at H.MM.SS AM.png`. None came out black.
Two things that cost time: the physician kept reaching for the button (it is the obvious control,
and an earlier version of this list told them to), and a size check that read the NEWEST file on
the Desktop reported one of their own Mac screenshots, because no simulator picture had been
saved yet. List them by name instead: `ls -t ~/Desktop | grep "iPhone Duo"`.

**Check the first one of each size before shooting the set.** Type this, then a space, then drag
the file from the Desktop onto the Terminal window so its path fills in, and press Return:

```sh
sips -g pixelWidth -g pixelHeight
```

It must print one of the four sizes in the table. App Store Connect refuses anything else, and it
is quicker to find out after one picture than after sixteen.

**If a screenshot is black.** Apple lists it as a known issue in Xcode 27.2: screenshots and
recordings of iPhone Duo *"might be black for up to a few minutes after booting the device."* No
workaround is given, so: leave the simulator running a few minutes and take it again. Shooting
straight after step 4 of the runbook, with the simulator already up, avoids it.
⚠ Forum users also reported black pictures whenever the Duo was **not fully closed** — on the 27.1
release candidate, and those are users' reports, not Apple's. If the open display is still black
after ten minutes, do not fight it: send me what you see. Apple's engineers name a second accepted
way to make these (content scaled to the required sizes), so there is another route to the
inner-display set; we would pick it then, with the real numbers from `rcSafeArea()` in hand.

⚠ Apple's page does not say whether both displays are required or one is enough. Upload both;
App Store Connect will say if it wants fewer — its general rule is at least one and at most ten per
device size. From **April 2027** they stop being optional for any app built with the 27.1 SDK.

**Outer display, closed — portrait.** The iPhone set above, shots 1–8, unchanged. It is the same
layout as a phone, which is the point: the app looks right with the phone shut.

**Inner display, open — shoot it the way it unfolds, which is LANDSCAPE.** Opened like a book from
the closed position the display is wider than it is tall, and that is where the app differs most
from a phone: the tab bar is a rail down the left side and the logo block is gone, so the height
goes to the content. Held the other way it has the ordinary tab bar along the bottom. Three cards
across either way.
*(CONFIRMED on the simulator, 2026-12-02: it unfolds to landscape, 951 × 669, and the rail switches
on. Until then this was my reading of Apple's numbers — the open display's long side is about twice
the closed display's width and its short side matches the closed display's height — and not
something Apple says in so many words.)*

| # | screen | why it is in this set |
|---|---|---|
| D1 | The Library, at the top of the page | The side rail, and three conditions on screen without scrolling. This is the frame that shows the app was built for the display, so it goes first. (Before v152 there was no complete card in view here.) |
| D2 | A gallery grid (Heart Failure → Illustrations) | **Four pages across, and no rail.** A gallery hides the tab bar on every device, so here it takes the rail's width back and uses the whole display. Do not read the missing rail as a fault — the same is true of a quiz. |
| D3 | One illustration open in the viewer | The page uses the full height of the display — true as of the payload built on the afternoon of 2026-12-02 (413 pt wide here; it was 335 and floated in black before). **Count to four before pressing Screenshot**: the title, the zoom hint and the row of small pictures sit over the page for about three seconds after you open it or touch it, then fade. Either frame is honest; the bare page is the better picture. |
| D4 | A condition page (Heart Failure, Medical mode) | The reading column, with room either side. Honest, and less striking than D1–D3 — put it fourth. |
| D5–D8 | Quiz, USMLE item, a calculator, Clinical Updates | As the iPhone set. The quiz has no tab bar either, and sits centred across the full width. |

**Check before shooting, because these are the two ways the set can be wrong:**

1. **Nothing sits under the strip down the side** (the clock and the camera). That is step 4 of the
   1.1 section in `MAC-RUNBOOK.md`; if it fails there, do not shoot — a screenshot with a button
   under the status bar is a bug report with your name on it.
2. **The counts in the captions.** Re-derive them: `node scripts/read_shipped_counts.js
   ../rounds-codex-app`. On 2026-12-01 they are unchanged from the table above (183 conditions,
   1,020 pages, 1,840 questions, 1,010 USMLE items, 10 calculators, 470 updates in 25 specialties).

---

## Order matters on the product page

Shots **1 and 2** are what almost everyone sees. 1 must say *this is a serious clinical library*
and 2 must say *the artwork is original*, because those are the two things competitors do not have.
Do not lead with a quiz — every study app has quizzes.

---

## What NOT to photograph

- **Anything with the AI illustrations cropped so a label is unreadable.** The leader-line
  corrections project exists because some labels do not land on the structure they name
  (`galleries-staging/HANDOFF-anatomy-label-corrections.md`). Pick a page you have looked at.
- **My account.** In the iOS build the account page is deliberately thin — no sign-in, no
  subscription to manage. It is correct and it is not a selling point.
- **Ask Rounds Codex.** It is removed from the iOS build entirely. If you can still see it in a
  screenshot, you are shooting the wrong build — go back to runbook step 2.
- **Any condition still carrying `verified:false`** — Metabolic Syndrome, Hip Fracture, Low Back
  Pain — since those show no RC VERIFIED badge and a screenshot is where a missing badge is most
  visible. (Moot once you have reviewed them.)

---

## After shooting

Check each shot at thumbnail size before uploading. The App Store shows them small first, and a
caption that reads at full size can be illegible in the list — which is the only place most people
ever see it.
