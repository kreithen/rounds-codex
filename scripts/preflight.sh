#!/bin/sh
# One command before archiving. Runs every guard in this repo against a tree and prints one
# pass/fail summary, so nothing is forgotten at 1am the night before a submission.
#
# It is deliberately a shell script and not another Node tool: the value is that it is impossible
# to misremember which of eleven scripts to run and in what order, and that is a sequencing problem
# rather than a logic one.
#
# THREE MODES, and the difference matters:
#
#   web      the deploy tree as it stands. Checks what ships to roundscodex.com.
#   ios      builds the payload first (patcher chain + strip) and checks THAT. This is the one to
#   android  run before an archive, because it tests the bytes that go in the bundle rather than
#            the bytes they were derived from. The two native modes build the SAME TREE -- the
#            chain is platform-neutral and the payloads are byte-identical -- so they differ only
#            in the size rule the builder applies (Play caps the base module at 200 MB, Apple at
#            4 GB), and android therefore builds with --asset-packs.
#
# Usage:
#   sh scripts/preflight.sh web <web-clone>
#   sh scripts/preflight.sh ios <web-clone> [payload-dir]
#   sh scripts/preflight.sh android <web-clone> [payload-dir]
#
# Needs RC_PW pointing at a directory containing node_modules/playwright-core for the browser
# suites. Without it those are SKIPPED and reported as skipped rather than passed -- a skipped check
# reported as green is worse than no check at all.

set -u
MODE="${1:-}"; SRC="${2:-}"; PAYLOAD="${3:-/tmp/rc-preflight-payload}"
HERE=$(cd "$(dirname "$0")" && pwd)
[ -z "$MODE" ] || [ -z "$SRC" ] && { echo "usage: preflight.sh <web|ios|android> <web-clone> [payload-dir]"; exit 2; }
case "$MODE" in web|ios|android) ;; *) echo "mode must be web, ios or android"; exit 2 ;; esac
NATIVE=no; [ "$MODE" = web ] || NATIVE=yes

PASS=0; FAIL=0; SKIP=0
FAILED=""
run() {                       # run <label> <command...>
  label="$1"; shift
  out=$("$@" 2>&1); rc=$?
  if [ $rc -eq 0 ]; then
    printf '  ok    %s\n' "$label"; PASS=$((PASS+1))
  else
    printf '  FAIL  %s\n' "$label"; FAIL=$((FAIL+1)); FAILED="$FAILED\n--- $label ---\n$out"
  fi
}
skip() { printf '  skip  %s  (%s)\n' "$1" "$2"; SKIP=$((SKIP+1)); }

TREE="$SRC"
if [ "$NATIVE" = yes ]; then
  echo "building the $MODE payload from $SRC"
  rm -rf "$PAYLOAD"
  # android must strip the media: 826 MB in the base module is a rejected upload, not a big app.
  PACKS=""; [ "$MODE" = android ] && PACKS="--asset-packs"
  node "$HERE/build_native_payload.js" "$SRC" "$PAYLOAD" --platform "$MODE" $PACKS >/tmp/rc-payload.log 2>&1 || {
    echo "FAIL  payload build -- see /tmp/rc-payload.log"; tail -20 /tmp/rc-payload.log; exit 1; }
  grep -E '^  (stripped|removed|PAYLOAD)' /tmp/rc-payload.log | sed 's/^/  /'
  # The payload builder warns rather than fails on a surprising size, so surface it here where
  # somebody is actually reading the output.
  grep -q 'expected roughly' /tmp/rc-payload.log && echo "  !!    payload size is off the plan -- read /tmp/rc-payload.log"
  TREE="$PAYLOAD"
fi

echo
echo "checking $TREE"

# ---- always, every mode -------------------------------------------------------------------------
# Against $SRC, NOT $TREE. A native payload has no sw.js by design (strip_service_worker.js), so
# pointing this at the payload would report a correct build as broken -- which it did, for exactly
# as long as it took to notice. The worker still ships to the website and still has to be right, so
# the check stays; it just belongs to the web tree it comes from. The payload's own invariant (no
# worker, no sw.js) is asserted by verify_ios_variant.js and audit_app_e2e.js.
run "service worker (web tree)" node "$HERE/verify_sw.js" "$SRC/sw.js"
run "font coverage"             python3 "$HERE/audit_font_coverage.py" "$TREE"
# These two take no tree: they are about the TOOLING, not about a build. They belong here anyway,
# because the patchers are what produce every tree this script checks, and the failure they guard
# against -- a patcher quietly altering bytes nobody asked it to -- shows up in a payload as content
# that is subtly wrong rather than as anything that errors.
run "patcher post-conditions"   node "$HERE/verify_pure_insertion.js"
run "every patcher guarded"     node "$HERE/verify_patchers_guarded.js"

if [ "$NATIVE" = yes ]; then
  run "no worker in the payload" sh -c '[ ! -e "$1/sw.js" ] && grep -q RC_NO_SERVICE_WORKER "$1/index.html"' sh "$TREE"
  # Only the payload is checked for this: the guard it asserts is applied by the payload chain,
  # and the bug it guards against is unreachable on the web (an http URL always has a path).
  run "RC_ROOT keeps its host" node "$HERE/verify_root_authority.js" "$TREE"
fi

if [ "$MODE" = web ]; then
  run "version and copyright"   node "$HERE/stamp_version.js" "$TREE" --check
  run "public legal pages"      node "$HERE/build_legal_pages.js" "$TREE" --check
  # Regenerating the AASA is not a check, so it is not run here; but a missing one is worth saying.
  # Was "is the AASA valid JSON", which a broken Universal Links setup passes easily. The real
  # invariants are that its routes match the app's two route regexes, that it names the shipped app
  # ID, and that RC_SHARE_ORIGIN points at the host serving it -- a link shared on any other host
  # cannot open the app whatever the entitlement says.
  run "universal links"         node "$HERE/verify_universal_links.js" "$TREE" --live
  # Per-route link-preview cards. Web only: the edge function is a Netlify feature and the native
  # payload has no CDN in front of it. It starts its own sim on 8951, so it does not share $PORT --
  # but its end-to-end check needs RC_PW and reports itself as skipped without it.
  run "route previews"          node "$HERE/verify_route_previews.js" "$TREE"
fi

# ---- browser suites ------------------------------------------------------------------------------
if [ -z "${RC_PW:-}" ] || [ ! -d "${RC_PW:-}/node_modules/playwright-core" ]; then
  skip "app end-to-end"       "RC_PW unset or playwright-core missing"
  skip "large-screen layout"  "RC_PW unset or playwright-core missing"
  skip "large-screen level 2" "RC_PW unset or playwright-core missing"
  skip "condition-page rail" "RC_PW unset or playwright-core missing"
  skip "review link"         "RC_PW unset or playwright-core missing"
  skip "layout tiers"        "RC_PW unset or playwright-core missing"
  skip "viewer hint"         "RC_PW unset or playwright-core missing"
  [ "$NATIVE" = yes ] && skip "safe areas" "RC_PW unset or playwright-core missing"
  skip "native variant"       "RC_PW unset or playwright-core missing"
  [ "$MODE" = web ] && skip "media root" "RC_PW unset or playwright-core missing"
else
  PORT=${RC_PORT:-8701}
  node "$HERE/netlifysim.js" "$TREE" "$PORT" >/dev/null 2>&1 &
  SIM=$!; sleep 2
  run "app end-to-end"        node "$HERE/audit_app_e2e.js" "http://127.0.0.1:$PORT"
  kill $SIM 2>/dev/null
  # Large screens (Level 1 of large-screen-plan.md). Starts its own sim on 8931, so it does not
  # share $PORT. Its "phone layout unchanged" sub-check needs a second, unpatched tree to diff
  # against and reports itself as SKIP here -- run it by hand with --before when changing the CSS.
  run "large-screen layout"   node "$HERE/verify_large_screen.js" "$TREE"
  # Level 2: the sidebar and the two-pane list. Own sims on 8961/8962. Same shape as Level 1 --
  # its "nothing below 1180 moved" sub-check needs a second, unpatched tree and reports itself as
  # SKIP here, so run it by hand with --before whenever the layout or the router is touched.
  run "large-screen level 2"  node "$HERE/verify_large_screen_l2.js" "$TREE"
  # The condition page's side rail. Own sims on 8941/8942, so no clash with $PORT.
  run "condition-page rail"   node "$HERE/verify_detail_rail.js" "$TREE"
  # "Leave us a review" opens the right store. Own sim on 8971. Every mode, because the web tree
  # and both native payloads carry the same handler and it decides the store at run time: the
  # button is clicked on six simulated platforms and the URL the page actually asked for is
  # compared with native/store-ids.json. For four months this control's whole behaviour was a
  # toast, in all three builds, and no guard that asked "did something happen" would have minded.
  run "review link"           node "$HERE/verify_review_link.js" "$TREE"
  # The tiers start at 600 and 900 (lower_layout_breakpoints.js, v151), which is what gives an
  # unfolded iPhone Duo -- about 669pt wide, 951 turned -- a layout instead of a phone column with
  # dead space beside it. Since v152 it also owns the wide-and-short tier (add_short_wide_rail.js):
  # the side rail in a window about 951 x 669, and the nine shapes that prove the box has edges.
  # Own sims on 8991/8992. Includes a fold in the middle of a session. Like
  # Levels 1 and 2 its "nothing else moved" sub-check needs --before <unpatched tree> and reports
  # itself as SKIP here; run it by hand whenever a breakpoint is touched (about four minutes).
  run "layout tiers"          node "$HERE/verify_layout_tiers.js" "$TREE"
  # The full-screen gallery viewer's hint ("Double-tap to zoom ...") sits ABOVE the bottom bar, on
  # one line, and a touch that lands on it reaches the page (fix_viewer_hint.js, 2026-12-03). Every
  # mode: the rule lives in the web tree, where nothing else looks at the viewer on a phone, and a
  # payload carries it too. Sixteen windows -- six phone sizes and two large ones, each with and
  # without a 34px bottom inset -- driven with real touch. It fails on a tree as it stood at v153:
  # the hint lay on the bar's row of dots from the day the viewer shipped. Own sim on 8921; about
  # 70 seconds.
  run "viewer hint"           node "$HERE/verify_viewer_hint.js" "$TREE"
  if [ "$NATIVE" = yes ]; then
    # PAYLOAD ONLY, and that is the point: the safe-area stylesheet is written by the payload chain,
    # so the payload has one more stylesheet than the web tree and its own cascade. Level 2's guard
    # passes on the web tree while the sidebar is stretched to twice its height in the payload,
    # because an unscoped rule in that last stylesheet out-ranks the breakpoint rule before it.
    # This drives every screen on ten device shapes with real env() insets (CDP), including a
    # status bar down either SIDE of the display, which is what iPhone Duo's outer display has.
    # Own sim on 8981; about 75 seconds.
    run "safe areas"          node "$HERE/verify_safe_area.js" "$TREE"
    # PAYLOAD ONLY too. A link the system hands over must land on the page it names: the claim files
    # decide that the app opens, and until 2026-12-01 nothing decided which page -- no plugin in the
    # project and no listener in the page, unnoticed because neither store build had ever claimed
    # the host shared links use. This plants a stand-in for Capacitor's App plugin and drives the
    # real page through every kind of route, a link that launches the app, and the two ways an old
    # link could be replayed. Fails 21 checks on a payload built without the step. Own sim on 8951.
    run "links land in the app" node "$HERE/verify_native_links.js" "$TREE"
  fi
  if [ "$NATIVE" = yes ]; then
    # The other half of that: the handler in the payload is INERT without Capacitor's App plugin in
    # the project, and a build without it looks perfectly healthy. This reads the project -- the
    # plugin and its generated wiring on both platforms, the Back-button setting that keeps Android
    # as it was, the two link claims, the versions -- and builds nothing. A SKIP, not a pass, when
    # the project is not on this machine: on the Mac it is ../rounds-codex-ios and is found.
    NREPO=""
    for c in "${RC_NATIVE_REPO:-}" "$HERE/../../rounds-codex-native" "$HERE/../../rounds-codex-ios"; do
      if [ -n "$c" ] && [ -f "$c/capacitor.config.json" ]; then NREPO="$c"; break; fi
    done
    if [ -n "$NREPO" ]; then run "native project"    node "$HERE/verify_native_project.js" "$NREPO" --web "$SRC"
    else skip "native project"   "the Capacitor project is not beside this repo -- set RC_NATIVE_REPO"; fi
  fi
  if [ "$NATIVE" = yes ]; then
    run "native variant"      node "$HERE/verify_ios_variant.js" "$TREE" $((PORT+10))
  else
    skip "native variant"     "web mode -- run 'preflight.sh ios' or 'android' before archiving"
  fi
fi

# ---- the routes, and who claims them ---------------------------------------------------------------
# The six one-segment routes must agree in five places, and the Android filter must claim the host
# shared links actually use (RC_SHARE_ORIGIN's), with that site carrying assetlinks.json. Until
# 2026-12-01 this script asserted the WRONG host and passed on a project in which no shared link
# could open the app, and it was not in this file at all. No browser; a second.
run "routes and app links"    node "$HERE/verify_routes.js" "$SRC"

# ---- content invariants --------------------------------------------------------------------------
# read_shipped_counts exits non-zero if a count cannot be derived, which is the failure that matters:
# a silently missing number is how a stale one survives into the store listing.
run "shipped counts derive"   node "$HERE/read_shipped_counts.js" "$SRC"
# The pack plan must still match the tree, or build_native_payload strips the wrong files.
run "asset pack plan matches" node "$HERE/plan_asset_packs.js" "$SRC"

echo
printf '%s passed, %s failed, %s skipped\n' "$PASS" "$FAIL" "$SKIP"
if [ "$FAIL" -gt 0 ]; then
  printf '%b\n' "$FAILED"
  echo "NOT READY."
  exit 1
fi
if [ "$SKIP" -gt 0 ]; then
  echo "Passed, but $SKIP check(s) were SKIPPED -- that is not the same as green."
  exit 0
fi
echo "All green."
