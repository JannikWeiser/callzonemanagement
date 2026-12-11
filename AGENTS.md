# Working rules for AI coding sessions on this repo

Read this before making any change. It's operational rules, not background —
for the "why" behind the code, read [ARCHITECTURE.md](ARCHITECTURE.md)
first; this file is about *how to work in this repo safely*, not what the
code does.

## 1. Before touching `public/app.js` or `server.js`

Read [ARCHITECTURE.md §5](ARCHITECTURE.md#5-core-algorithm-whos-at-the-wall)
(core algorithm) and [§6](ARCHITECTURE.md#6-design-decisions) (design
decisions) in full first. Several things in this codebase that *look* like
bugs or unnecessary complexity on first read are deliberate fixes for real,
previously-reported problems:

- `round.status === "pending"` short-circuit in `computeLane()` — removing
  it silently reintroduces the "athlete #1 shown as at the wall before the
  round starts" bug.
- `findCurrentIndex()`'s two-rule split (latest `"active"` entry wins,
  else last-`"confirmed"`+1) — do NOT simplify this to a single "status is
  not pending" check. `"active"` specifically means "a judge is
  live-scoring this right now, not yet confirmed" and must NOT be treated
  as done; conflating the two was a real shipped bug (see
  `CHANGELOG.md`, the entry that corrects the previous one). **This rule is
  for qualification rounds (`computeLane()`) only.**
  - It's `Math.max(lastActive, lastConfirmed + 1)`, NOT "prefer active
    whenever one exists" - a real bug ("Route 2 hängt" on an IFSC event),
    fixed after editing an already-confirmed result (a score correction)
    briefly set it back to `"active"` again, which used to yank the display
    backward to the athlete being corrected even though later athletes were
    already confirmed. Don't revert to unconditionally preferring
    `lastActive` - that reintroduces exactly this jump-backward bug. The
    normal live-judging case (nothing further along confirmed yet) is
    unaffected either way, since `lastConfirmed + 1` is behind `lastActive`
    there regardless.
- `computeBoulderLane()` — used only when `round.discipline === "Boulder"`
  (checked in `buildLane()`, not inside `computeLane()` itself). Boulder
  qualification/two-group formats stage athletes through several boulders
  in a timed rotation (results.info already encodes the correct per-boulder
  arrival order via `route_start_positions` - no interval/clock logic
  needed), but a boulder can sit completely untouched for a while even
  after `round.status` is already `"active"` (an earlier boulder already
  has real progress) - `computeLane()`'s own `round.status === "pending"`
  guard can't catch that, since the ROUND has started, just not THIS
  boulder yet. Without `computeBoulderLane()`'s extra "has anyone gone
  active/confirmed on THIS route yet" check, a not-yet-reached boulder
  falls back to showing whoever's first in its own queue as already
  `"climbing"` - reproduced with mocked data: the same athlete shown as
  climbing on two different boulders simultaneously. **The "not started
  yet" return's exact shape for `onDeck`/`queue` took FIVE rounds of live
  feedback to land on - don't collapse it back to any earlier version:**
  - Filling `onDeck` with the boulder's own first-in-queue athlete
    unconditionally (like `queue[0]`) was the original bug - reads as
    "you're up soon" even when that athlete is several rotations away.
    Don't reintroduce `onDeck: ordered[0]` unconditionally.
  - Blanking `queue` too (`queue: []`) was the *next* iteration, also
    reported live as wrong in the other direction - staff want to see who's
    coming up at a not-yet-reached boulder. Don't collapse `queue` back to
    `[]`.
  - Leaving `onDeck` unconditionally blank (while `queue` stayed populated)
    was the iteration *after that* - still reported live as missing
    something: an athlete who's genuinely just finished their previous
    boulder and is now resting, one rotation out, should show as `"NEXT"`
    rather than jump straight from "a name in the list" to `"CLIMBING"`.
  - The *fourth* iteration made `onDeck` show the candidate once they were
    `DONE_STATUSES`-confirmed on every OTHER route where their own position
    was lower than their position on this one, checked athlete-first (walk
    the candidate's own `route_start_positions`) rather than by boulder
    name/order. Correct for the gap-2 qualification rotation, but reported
    live as **wrong for a World Series-style final** (gap = boulder count):
    a candidate with only ONE prior boulder got marked ready almost
    immediately, several heats before the target boulder had any real
    reason to be open - this check only looked at the candidate's own prior
    obligations, never at whether the route itself had genuinely made room
    (other athletes still working through the current boulder's own
    remaining slots). **Don't reintroduce this "confirmed on all own lower
    positions" check** - it's a real bug for any format where a boulder's
    opening depends on more than just the candidate's own progress.
  - **Current behavior (`boulderGroupFrontier(round, route)`):** `onDeck`
    shows the candidate once the route's own GROUP (via
    `collectRouteGroups()`, 6.6 - Course A/B, Group A/B, or the whole round
    if ungrouped) has real recorded progress (`active`/`DONE_STATUSES`
    ascents, anywhere in that group) reaching one position before the
    candidate's own position on this route. Confirmed against real
    `route_start_positions` data (fixtures `13712`, `13735`, `13709`/`13711`
    in §3) that position values are a literal shared "heat slot" number
    *within one group* - the same position value can appear on two
    different routes in the same group for two different athletes, meaning
    those two ascents genuinely happen at the same moment - which is what
    makes a group-wide frontier meaningful instead of just the candidate's
    own routes. **Scope this to the route's own group, not the whole
    round** - confirmed against real data (fixture `13709`) that Group A
    and Group B each have their own INDEPENDENT position numbering
    starting at 1, not a shared round-wide clock; a round-wide frontier
    would let a faster-judged group's high position values falsely mark a
    slower group's candidate "ready" early (verified live: with Course A
    fully confirmed and Course B untouched, Course B's boulders still
    correctly show blank `CLIMBING`/`NEXT` - no leakage). `queue` still
    shifts by one depending on whether `onDeck` got filled - `ordered.slice(0,
    6)` when it's still `null`, `ordered.slice(1, 7)` once `onDeck` is
    populated.
  Verified live (full rotation simulation, round `13712`, gap-2): a
  not-yet-reached boulder shows `CLIMBING —`, `NEXT —`, and a populated
  waiting list through heat 5; `NEXT` populates at heat 6, `CLIMBING`
  follows one heat later at heat 7 - unchanged from before this rewrite.
  Newly verified (round `13735`, gap = boulder count / World Series-style):
  `NEXT` now correctly stays blank through the boulder's first 3 heats and
  only populates on the 4th, one heat before the boulder actually opens.
  **Don't merge this logic into `computeLane()`** - Lead and Speed
  qualification share that function and were explicitly frozen when this
  was built; verified live that `computeBoulderLane()` is never invoked
  for either.

  **Once a route has real activity, `computeBoulderLane()` no longer falls
  through to `computeLane(round, route)` at all - it has its own
  "already reached" frontier rule. Don't reintroduce
  `return computeLane(round, route);` here.** Confirmed live against real,
  currently-judged data (event `1593`, round `13840`) that a Boulder
  ascent goes `pending` → `active` (a genuine try-counter increment - NOT
  triggered by the judge merely navigating to that athlete's screen) →
  `confirmed`, with no separate "moved to next athlete" API signal at all.
  `computeLane()`'s rule (`lastConfirmed + 1` is the new current athlete)
  assumes the next athlete starts climbing the instant the previous one is
  confirmed - reported live as wrong for Boulder specifically: it showed
  MELVILLE as `"climbing"` the moment LORENTZ was confirmed, before
  MELVILLE had done anything. Current behavior: track `lastActive` and
  `lastConfirmed` indices in the route's own ordered queue; if some entry
  is `"active"` **and** sits after `lastConfirmed`, that's the new
  `atWall` (normal forward progress); otherwise the frontier sticks at
  `lastConfirmed` (the previous athlete keeps showing as `"climbing"`)
  unless that's the last athlete in the queue, in which case the route is
  `finished`. The "after `lastConfirmed`" condition is the same
  post-hoc-edit backward-jump protection `findCurrentIndex()` already has
  for Lead (see above, `Math.max(lastActive, lastConfirmed + 1)`) -
  **don't drop it and unconditionally prefer `lastActive`**, or a judge
  reopening an earlier athlete's score to correct it will pull the display
  backward past someone already confirmed further along. Verified live
  (event `1593`) and via a controlled mocked simulation (round `13712`,
  real athlete IDs/positions) covering all three cases: sticks on the
  previous athlete until the next genuinely goes active; a reopened
  earlier entry does not jump the frontier backward; the last athlete
  confirmed with nobody active after correctly resolves to `"Round
  finished"`. See
  [ARCHITECTURE.md §5.6](ARCHITECTURE.md#56-boulder-rotation-formats-a-per-route-not-yet-reached-guard-computeboulderlane).
- `computeBoulderLane(round, route, finalMode)`'s third parameter and
  `isBoulderFinalRound()`/`renderBoulderModeToggle()` (6.17) - a manual,
  per-round "Intervall" vs "World Series" toggle for Boulder FINAL rounds
  only, because results.info's `format_identifier` doesn't distinguish
  these two physical formats (confirmed directly by the user: "Leider sagt
  das Format in dav-stage nichts darüber"). **`finalMode` only changes
  behavior inside the "not yet reached" branch, and only when it's
  literally the string `"world_series"`** - every other code path
  (Qualification, the already-reached sticky-frontier branch, Lead/Speed
  via `computeLane()`) is completely unaffected regardless of what gets
  passed, by construction (the parameter is only read in one place). Don't
  make Qualification rounds show the toggle or default to anything other
  than `"interval"` - `isBoulderFinalRound()` gates this via BOTH
  `discipline === "Boulder"` AND `format_identifier` starting with
  `"boulder_finals"`, deliberately excluding every qualification-style
  identifier. In `"world_series"` mode, the not-yet-reached branch computes
  a numeric `distance` from `boulderGroupFrontier()` (5.6) instead of just
  a boolean, and prepends `distance - 1` blank (`null`) slots to the queue
  array - **don't recompute the frontier differently for this mode**, the
  existing group-scoped `boulderGroupFrontier()` is correct here too
  (verified live, round `13833`/event `1593`, and via a controlled 9-athlete
  simulation) since a World Series final has no course split (a single
  ungrouped route group covering every boulder), so the group frontier is
  already equivalent to "whichever boulder is currently most advanced".
  `distance === 0` behaves identically to `"interval"` mode (onDeck
  populated, no padding) and `distance === 1` also renders byte-identical
  to `"interval"` (zero padding slots) - the two modes only ever visibly
  diverge once a candidate is more than one heat out, so don't expect (or
  introduce) any difference for a candidate that's already close. Mode is
  stored in `localStorage` keyed by `round.id`
  (`BOULDER_FINAL_MODE_KEY`/`loadBoulderFinalMode()`/`saveBoulderFinalMode()`),
  not per-tablet - it describes a property of the real event. See
  [ARCHITECTURE.md §6.17](ARCHITECTURE.md#617-boulder-final-display-mode-intervall-vs-world-series-manual-toggle-boulder-finals-only).
- `groupRoutesByCoursePrefix()` / the `round.discipline === "Boulder"`
  guard inside `collectRouteGroups()` - synthesizes Group-A/B-style tabs
  for Boulder's "2 Courses" format (`A1`/`A2`/`A3`/`B1`/`B2` route names,
  no `starting_groups` to read a group name from). The discipline check is
  the actual safety guarantee, not the naming pattern - don't remove it
  even though Lead's plain-number route names and Speed's single-letter
  (no digit) route names wouldn't currently match the pattern anyway;
  removing the check would apply this detection to Lead/Speed the moment
  either ever uses a matching naming scheme, which is exactly the kind of
  drift the discipline check exists to prevent. See
  [ARCHITECTURE.md §6.6](ARCHITECTURE.md#66-boulder-starting-group-tabs-default-to-one-group-at-a-time).
- `heatIsDone()` in `computeSpeedElimination()`/`stageHeatsRemaining()` —
  Speed-elimination heats deliberately do NOT use the `findCurrentIndex()`
  active/confirmed rule above. Confirmed live against real results.info
  data (see the `13740`/`13741`/`13748` fixtures in §3) that a
  Speed-elimination heat can carry a complete, valid, real time for both
  lanes - stage explicitly closed in results.info's own admin tool - and
  still report ascent status `"active"` forever; unlike qualification
  rounds, `"active"` apparently never resolves to `"confirmed"` here.
  `heatIsDone()` instead checks the recorded result directly, ignoring
  `status` entirely for Speed elimination. `dnf` and `dns` are handled
  *differently* - don't conflate them:
  - **`dns` (false start) OR `formatted_ascent_score === "NOT STARTED"`
    auto-decides the whole heat on its own** - the other lane wins as a
    "wildcard" *without ever getting its own ascent recorded*, confirmed
    live: `time_ms: 0` or `null`, `status: "active"`/`"pending"` forever on
    the winning lane. "Not started" is a real, separate results.info
    outcome (a no-show) with `dnf: false, dns: false` - the `formatted_ascent_score`
    text is the ONLY way to detect it. **Do NOT use `time_ms === null` as a
    shortcut for "not started"** - a completely untouched wildcard-*winner*
    ascent (the other lane in a plain `dns` heat) can also have
    `time_ms: null` with no `formatted_ascent_score`, so that alone would
    misfire - verified live on the exact heat that exposed this (see the
    `13739` fixture in §3).
  - **`dnf` (fall) does NOT auto-decide the heat** - a first version of
    this fix treated `dnf` the same as `dns`, which was wrong (corrected
    after user feedback): a fall only settles *that lane's own* result: the
    other lane still needs a real `time_ms > 0` before the heat counts as
    done.
  Don't simplify this back to "both lanes need a result" (unqualified) -
  that reintroduces the wildcard-heat-never-resolves bug for `dns`/"not
  started". Don't treat `dnf` as auto-deciding either - that lets a heat
  resolve before the surviving lane has actually finished their run. Don't
  "fix" this back to mirror `computeLane()`'s status-based rule - that's
  the original bug this replaced, verified stuck live on multiple
  rounds/events. See
  [ARCHITECTURE.md §5.5](ARCHITECTURE.md#55-speed-elimination-heat-based-inference-computespeedelimination).
- **`speedQualificationSharedIndex()`/`computeSpeedQualificationLane()`** -
  Speed qualification's two lanes (`"A"`/`"B"`) are NOT independent the way
  Lead's two routes are: every athlete climbs both, and position N on Lane A
  races SIMULTANEOUSLY against position N on Lane B (confirmed live against
  real `route_start_positions` data, fixture `13719` in §3). Don't revert
  `buildLane()`'s Speed branch back to two independent `computeLane()` calls
  ("simplifying" it to look like Lead) - that's the exact bug this replaced,
  reported live with a screenshot: whichever lane's judge confirmed faster
  raced ahead of the other, so the two "CLIMBING" cards stopped
  corresponding to the same real-world heat. The fix takes `Math.min()` of
  each lane's own (unchanged) `findCurrentIndex()` result - the same
  "whichever side is behind caps the shared view" principle already used
  for paired sequence entries (`earlierStageName()`, below) - not a new
  heat/wildcard-detection scheme; Speed qualification doesn't need one; a
  `dnf` or `dns` ascent already resolves to a real status via the *existing*
  `findCurrentIndex()` rule, unlike Speed elimination's heats (5.5). **Known,
  discussed-and-accepted trade-off:** a lane that stops receiving results
  entirely now also caps the other lane's display (no automatic timeout, by
  request - same manual-only philosophy as "Switch category now"/"Skip to
  next" below). Don't add an automatic stuck-lane watchdog here without
  asking first. See
  [ARCHITECTURE.md §5.7](ARCHITECTURE.md#57-speed-qualification-a-shared-cross-lane-index-speedqualificationsharedindex).
- `collectRouteGroups()` handling both `round.routes` and
  `round.starting_groups[].routes` — Boulder-with-groups rounds have no
  `routes` field at all; assuming it always exists breaks those rounds.
- `queue.setAttribute("start", "2")` — intentional, not a stray leftover.
- The `[hidden] { display: none !important; }` rule in `styles.css` —
  needed because a more specific `.setup-row { display: flex }` rule was
  silently overriding the default `[hidden]` behavior.
- The setup screen's mode tabs (Single round / Sequence / Training) —
  don't add a new checkbox next to the round dropdown for a new optional
  behavior, even a small one. An earlier design did exactly that and it
  live-tested as confusing; new per-mode options belong inside whichever
  mode's own row, not as a fourth checkbox. See
  [ARCHITECTURE.md §6.11](ARCHITECTURE.md#611-setup-screen-modes-instead-of-independent-checkboxes).
- `earlierStageName(currentStageNameFor(dataA), currentStageNameFor(dataB))`
  in `pollPairedTick()` — the shared stage for a paired entry, computed
  **fresh every tick**, deliberately NOT persisted/only-ever-advanced.
  Several things this line buys, don't undo any of them:
  - `earlierStageName()` (comparing by canonical stage *name*, via
    `SPEED_STAGE_ORDER`/`stageNameRank()`) is what keeps both sides in
    lockstep - an earlier version let each side use its own
    `computeSpeedElimination()` result directly, which let a
    faster-progressing category skip ahead onto a later stage instead of
    the requested lockstep order (1/8 A, 1/8 B, 1/4 A, 1/4 B, ...) -
    reproduced live (see the `13742`+`13741` fixture in §3).
  - Comparing by **name**, not raw array *index* - a still-earlier version
    used `Math.min(currentStageIndexFor(dataA), currentStageIndexFor(dataB))`,
    which silently misaligns if the two sides' `speed_elimination_stages`
    arrays don't have the same stages at the same offsets (a smaller
    bracket can start directly at "1/4" with no "1/8" before it) - fixed
    after a proactive user review, not a live report; verified with a
    mocked bracket-size mismatch.
  - `currentStageNameFor()`'s `if (round.status === "pending") return null;`
    guard at the very top, BEFORE looking at `speed_elimination_stages` at
    all - a real bug ("wechselt nicht automatisch ... wartet auf 1/2
    finals"), fixed after a live report. Without it, a round that hasn't
    started yet (still waiting on its own semifinal to determine finalists)
    can still report its pre-generated skeleton's first stage name, which
    then competes on equal footing in `earlierStageName()` and can pin the
    shared stage on a side that isn't actually progressing - leaving BOTH
    sides empty and the display ping-ponging between two "Waiting for the
    next stage…" screens instead of showing whichever side has real
    content. Don't remove this guard or move it after the
    `speed_elimination_stages` check - the whole point is to short-circuit
    on `round.status` regardless of what the bracket skeleton itself says.
  - Recomputing fresh every tick (rather than a persisted cursor that only
    moves forward) is what makes a judge's later correction to an earlier
    stage (deleting and re-entering a result) self-correct automatically on
    the next poll - verified live (see the `13740`+`13741` reset scenario,
    discussed with the user rather than adding a manual reset button).
    Don't reintroduce a persisted `stageName`/`stageIndex` "for efficiency"
    - the statelessness is the point, not an accident.
  Don't revert `renderPairedBoard()` to calling the ordinary
  `renderBoard()`/`computeSpeedElimination()` for a paired entry's active
  side either - that's the exact mechanism that reintroduces the
  skip-ahead bug. See
  [ARCHITECTURE.md §6.12](ARCHITECTURE.md#612-paired-sequence-entries-interleaving-speed-finals-between-categories).
- **Training mode's Speed-only gating** - two layers, both needed.
  `populateRoundSelect()` (using `loadedEntries`, kept around specifically
  for this) filters `#roundSelect` itself to Speed-only rounds while
  Training mode is active, called from `setMode()` on every mode switch,
  not just once when the event loads. `updateTrainingEligibility()`/
  `opt.dataset.speed`/`#trainingHint` is the reactive fallback that also
  disables `#startTraining` for the case the filtered list is empty (an
  event with zero Speed rounds) - don't remove either layer to "simplify"
  the round dropdown. `#trainingHint` itself now stays **unconditionally
  visible** for the whole time Training mode is active (6.28), not just
  when no eligible round exists - don't reintroduce the old
  `!opt || isSpeed` visibility condition, that's what made the hint read
  as an error message instead of a standing explanation. Boulder/Lead
  rounds don't fit Training mode's manual-roster-advance concept (no
  linear start order once Boulder starting groups split the field; Lead
  already has real live inference via Single round/Sequence mode). See
  [ARCHITECTURE.md §6.13](ARCHITECTURE.md#613-training-mode-manual-advance-same-rosterorder-as-qualification-controllable-from-a-second-device)
  and
  [ARCHITECTURE.md §6.28](ARCHITECTURE.md#628-training-mode-hint-stays-visible-for-the-whole-time-the-mode-is-active).
- **`pollToken`/`trainingPollToken`** - every async poll path checks its
  captured token against the current counter before mutating render state,
  and silently discards its result if a newer poll call has since started.
  Don't remove these checks to "simplify" a poll function - without them, a
  slower in-flight request can resolve after a newer one and overwrite
  fresh data with stale data. Two independent counters on purpose (main
  watch chain vs. Training mode) - don't merge them into one, the two modes
  are mutually exclusive with separate render targets. See
  [ARCHITECTURE.md §6.14](ARCHITECTURE.md#614-poll-overlap-protection-polltoken--trainingpolltoken).
- **No automatic stuck-heat watchdog in `pollPairedTick()` any more -
  `STUCK_TIMEOUT_MS` and `pairedState.stuckHeatId`/`stuckSince` were
  removed by explicit user request, don't reintroduce them.** (An earlier
  version of this file said the opposite - "not a bug waiting to be
  cleaned up, still needed as a safety net" - that guidance is superseded;
  the user weighed the tradeoff explicitly and chose to remove it anyway.)
  The only way to move a paired entry off a stuck heat now is the manual
  "Switch category now" button - the display never switches categories on
  its own except on a genuine stage completion. Known tradeoff, accepted
  on purpose: an unattended tablet with a genuinely stuck heat (no
  recorded result at all - equipment failure, an unresolved dispute) and
  nobody noticing will show a stale category indefinitely instead of
  self-correcting after 90s. See
  [ARCHITECTURE.md §6.12](ARCHITECTURE.md#612-paired-sequence-entries-interleaving-speed-finals-between-categories).
- `renderImpressumEmail()` (6.20) - don't inline the email address as a
  plain string in `index.html` again; it's deliberately assembled in
  `app.js` to avoid sitting in the page source as a scrapable string,
  while still rendering a fully normal `mailto:` link. Also don't put
  `.legal` back to `display: inline-block` on the same line as the
  feedback link - that was a real layout bug (fixed): once expanded, the
  tall body content broke the surrounding centered inline flow and
  visually reordered the two footer items. It needs its own line.
- The `.legal` disclosure (6.20) is ONE `<details>` covering FOUR documents
  (Impressum, Datenschutzerklärung, Datenquelle, Haftungsausschluss), each
  its own `<h4>` inside `.legal-body` - don't split it back into four
  separate `<details>` elements without a real reason, that was a
  deliberate choice to keep the footer to one interactive element
  ("maximal unauffällig"). The Datenquelle section deliberately does NOT
  mention any permission/arrangement/exemption for using the results.info
  API, even though one exists - the user explicitly asked for the public
  text to just name the data source plainly, nothing about a special
  arrangement. Don't add that back in without being asked. The Hosting
  paragraph assumes Render runs in a US region (confirmed by the user) -
  if that ever changes, the Drittlandtransfer/SCC/DPF wording needs
  updating, don't assume it's still accurate. A "Gemeinsame Sitzungen" paragraph was added with
  shared sessions (6.46) - it must stay in sync with what `sessions.js`
  actually stores (plan, password hash, short-lived client heartbeat, IPs for
  rate limiting, 24 h idle expiry, manual training position, technical
  incidents). None of this text is
  lawyer-reviewed - the user was told this explicitly and plans to have it
  checked; don't treat it as verified-correct in a future session. Summary
  label is "Legal Information" (matching `dav.results.info`'s own footer
  wording for the same kind of link, confirmed live) - not just "Legal".
  After user review of the first draft: no "privately operated, not on
  behalf of a club/company" sentence in the Impressum (not a § 5 DDG
  requirement, just noise); "Deine Rechte" IS kept (genuinely applicable,
  Render processes IPs to serve the site at all); "Haftung für Links" uses
  the user's own longer-form wording (states links were checked at the
  time of linking, no ongoing monitoring duty without concrete cause)
  rather than a shorter draft - don't silently swap any of these back.
  **Legal text uses § 5 DDG and § 25 Abs. 2 Nr. 2 TDDDG, NOT the older
  § 5 TMG / § 25 Abs. 2 Nr. 2 TTDSG** - both laws were renamed 14 May 2024
  (DSA implementation); confirmed live via web search, don't revert to the
  old names if this section is touched again. **A short Streitschlichtung
  (§ 36 VSBG) non-participation sentence IS included** (reverses an
  earlier "leave it out" call - kept as cheap defensive boilerplate even
  though § 36 VSBG likely doesn't strictly bind a private, non-commercial
  operator) - but do NOT add a link to the EU ODR/"OS-Plattform"
  (`ec.europa.eu/consumers/odr`) next to it, even though the two are often
  paired in older templates: that platform was shut down by the EU
  Commission on 20 July 2025, and a still-live link to it now risks being
  read as a misleading claim in itself. The two are legally separate
  mechanisms - don't conflate them if asked to touch this again.
- `.setup`'s `min-height: 100dvh` + `display: flex; flex-direction: column`
  and `.setup-footer`'s `margin-top: auto` (6.20) are a matched pair - the
  standard flexbox sticky-footer pattern, pinning the footer to the bottom
  of the setup screen when its content doesn't fill the viewport, while
  still scrolling normally (not overlapping) once content or the expanded
  Legal Information body exceeds it. Don't swap this for `position: fixed`
  - that would overlap content instead of gracefully falling back on a
  short viewport or once the disclosure is expanded.
- `public/qrcode.js` (6.18) — a vendored third-party file (Kazuhiko Arase's
  `qrcode-generator`, MIT), NOT project code - don't "clean up" its style,
  reformat it, or fold it into `app.js`. It's the ONE exception to "no
  external dependencies" in the browser, and it's an exception specifically
  because it's vendored (no CDN, no network call) - don't replace it with a
  CDN `<script src="https://...">` for "simplicity". Loaded before `app.js`
  in `index.html`; its top-level `var qrcode` becomes a plain global in
  this build-less setup, callable directly as `qrcode(0, 'M')`.
- `setShareLink()`/`setControlLink()` (6.18) - route every write to
  `el.shareLink.value`/`el.controlLink.value` through these, never assign
  the input's `.value` directly. There are four call sites
  (`startWatching()`, the Boulder group-tab click handler,
  `startTrainingSession()` x2) - missing even one leaves that link's QR
  code showing a stale/wrong URL while the text field itself is correct,
  which is worse than not having a QR code at all (looks right, scans
  wrong). Verified via a real decode (SVG → PNG → `zbarimg`), not just
  "an SVG got rendered" - if you touch this again, re-verify the same way,
  not just that `innerHTML` changed.
- `roundLabelCache`/`getRoundLabel()`/`updateNextInSequence()` (6.19) -
  don't reuse `el.roundSelect`'s `<option>` labels for this instead of a
  fresh fetch, even though it looks like duplicate work: `el.roundSelect`
  is only populated by the interactive "Load event" setup-screen flow
  (`populateRounds()`) and is EMPTY for the common real-world case of a
  tablet opened straight from a bookmarked `?host=...&rounds=...` link
  (6.1) - `startWatching()` is called directly there, `populateRounds()`
  never runs. The cache is keyed `"host:roundId"` and never invalidated
  within a session - safe because a round's category/round name is
  immutable for the tablet's lifetime; don't add TTL/expiry logic to it.
  `updateNextInSequence()` is called from exactly the two steady-state
  `return`s inside `pollCurrent()`'s loop, not the "superseded"/"fetch
  failed" ones - and is guarded by the same `pollToken` check as the rest
  of that function, so don't remove that guard even though this function
  "just" updates a text strip. `startWatching()` force-hides
  `#nextInSequence` immediately, before any poll can run - required
  because Training mode shares `#board` with Sequence mode but never calls
  `updateNextInSequence()`, so without the forced hide a stale strip from
  a prior Sequence-mode session would leak into a Training session.
- The in-memory training counter in `server.js` — the one deliberate
  exception to "the server has no persistent state" (see ARCHITECTURE.md
  §2). Don't "fix" it into `localStorage` only; the whole point is that a
  second device can read/write the same counter. See
  [ARCHITECTURE.md §6.13](ARCHITECTURE.md#613-training-mode-manual-advance-same-rosterorder-as-qualification-controllable-from-a-second-device).
- `requestWakeLock()`'s `sentinel.addEventListener("release", ...)` handler
  in the kiosk-mode code - a real bug ("Always On" stopped holding the
  screen awake after ~10 minutes in Safari Private Browsing, tab staying
  visible/fullscreen the whole time), fixed after a live report. The
  existing `visibilitychange` listener only covers the backgrounded-tab
  case; it never fires if the browser silently revokes the lock while the
  tab stays visible, which Private Browsing's stricter power/background
  policy can do. Don't remove the release listener as "redundant" with
  `visibilitychange` - they cover two different release triggers. The
  re-request inside it is guarded on `document.fullscreenElement` so a
  deliberate exit (which also releases the lock) doesn't cause an
  unwanted re-acquire loop. See
  [ARCHITECTURE.md §6.7](ARCHITECTURE.md#67-kiosk-mode-fullscreen--wake-lock-behind-one-button).
- The `fullscreenchange` handler also hides `el.backBtn` ("switch round")
  unconditionally, same pattern as `el.shareRow` (6.7). **Do NOT extend this
  to `el.groupTabs`/`el.routeTabs`/`el.boulderModeRow`** - those are
  deliberately left visible in fullscreen (unlike "switch round", someone
  may legitimately need to adjust them mid-event without leaving kiosk
  mode). See
  [ARCHITECTURE.md §6.7](ARCHITECTURE.md#67-kiosk-mode-fullscreen--wake-lock-behind-one-button).
- The `fullscreenchange` handler's `el.controlShareRow` toggle (6.7/6.11) -
  **do NOT make this unconditional like `el.shareRow`'s toggle right above
  it.** `el.shareRow` is relevant in every mode this app has, so
  `el.shareRow.hidden = fullscreen` alone is correct. `el.controlShareRow`
  (the Training "link to control from another device" row, now with a QR
  code - 6.18) is normally hidden by default and only shown from inside
  `startTrainingSession()`'s non-control branch - copying the unconditional
  pattern here would incorrectly reveal it on exiting fullscreen from ANY
  mode, not just training. It must only be restored on exit when
  `currentSelection?.kind === "training" && !currentSelection?.control`.
  This was a real security-relevant bug (reported live): a wall tablet in
  fullscreen still showed a scannable QR code granting no-login control
  over the training session. See
  [ARCHITECTURE.md §6.7](ARCHITECTURE.md#67-kiosk-mode-fullscreen--wake-lock-behind-one-button).
- `updateHostLabel()` (6.21) reads `#host`'s own `<option>` text via
  `el.host.querySelector(...)` rather than a second hardcoded copy of the
  host display strings - if a host is ever added/renamed, only
  `index.html`'s `<option>`s and `server.js`'s `HOSTS` map need updating,
  not a third place. Don't hide `#hostLabel` in the `fullscreenchange`
  handler alongside `#shareRow`/`#controlShareRow` - unlike those, it's
  informational/troubleshooting text with no access-control concern, and
  deliberately stays visible in kiosk mode. See
  [ARCHITECTURE.md §6.21](ARCHITECTURE.md#621-host-label-next-to-the-status-line).
- **server.js: `isKnownHost()`/`requireHost` uses `hasOwnProperty`, not a
  bare `!HOSTS[host]` truthiness check** - `HOSTS` is a plain object, so a
  truthiness check also (wrongly) accepts inherited `Object.prototype`
  names like `"constructor"`. And **every `:eventId`/`:roundId` route param
  goes through `requireNumericId()`** (`/^\d+$/`) before being spliced into
  the upstream URL - every real id this app has ever seen is a plain
  positive integer (§3's fixture table), and validating this closes off
  path/query injection against the upstream host via a crafted id. Adding
  a new route that takes an id from `results.info` needs the same
  middleware, not a fresh ad-hoc check. See
  [ARCHITECTURE.md §6.36](ARCHITECTURE.md#636-serverjs-hardening-host-allowlist-numeric-ids-cache-touch-error-sanitization).
- `#routeTabs`/`renderGroupTabs()`/`renderRouteTabs()`/
  `renderBoulderModeToggle()`/`filterRoutesBySelection()` (6.22/6.23) - route
  tabs dedicate a tablet to one or several routes/boulders within whatever
  group is currently showing, reusing the exact `group` mechanism (6.6/6.4)
  one level deeper. **All four functions take an explicit `container`
  (and, except `renderBoulderModeToggle()`, a `sel` object to read/write
  `.group`/`.route` on) - they do NOT hardcode `el.groupTabs`/`el.routeTabs`/
  `el.boulderModeRow`/`currentSelection` internally.** This is what lets
  Multimode (6.23) give each column its own independent set of these
  controls; `renderBoard()`/`renderTrainingBoard()` pass the singleton
  `el.*` elements and `currentSelection` explicitly, `renderMultiBoard()`
  passes a per-column `<div>` and that column's own entry object. Don't
  revert to the old implicit-global-`currentSelection`/hardcoded-`el.*`
  form when touching these - it would silently break Multimode's
  per-column independence. `sel.route` is `null` ("all") or an **array** of
  route names (not a single string) - the URL param is a comma-separated
  list (`route=1,3`). Always derive `routeNames` from the round/group
  actually about to render and filter through `filterRoutesBySelection()`,
  which intersects the selection against `routeNames` and falls back to
  "all routes" only if NONE of the selection matches - never let a fully
  stale selection (different round, different Boulder group) leave the
  board silently empty. Switching groups must reset `sel.route` to null.
  Tab labels are prefixed with `laneLabelPrefixFor(round)` ("Route
  1"/"Lane A"/"Boulder 2", not the bare route name) - keep that in sync if
  a discipline's prefix ever changes. `.lanes-grid--single`'s bigger font
  sizes only apply when exactly one route ends up selected - don't reuse
  those selectors for the normal multi-lane grid. See
  [ARCHITECTURE.md §6.22](ARCHITECTURE.md#622-route-tabs-dedicating-one-tablet-to-one-or-more-routesboulders).
- **Sequence mode's builder** (6.10/6.12) - `renderSequenceBuilder()`,
  `usedInSequenceBuilder()`, `el.addRoundToSequence`/`el.addPairedToSequence`,
  `loadedEliminationEntries`. Redesigned to match Multimode's per-column
  builder (6.23): every `sequenceBuilder` entry renders as its own live
  `<select>` (a plain round) or two side-by-side `<select>`s (a paired
  entry, 6.12) - **not** a static label plus a separate shared
  `#roundSelect`/"Add" button pair. Don't reintroduce that shared-dropdown
  pattern - it's exactly what caused a real bug (reported live, same as
  Multimode's first version): "+ Add" appended whatever the one dropdown
  currently showed, silently duplicating the entry already there if you
  forgot to change it first.
  **The actual `<select>`/remove-button DOM and the "what's already used"
  set computation are shared with Multimode's column builder, not two
  separate implementations** (6.24 cleanup, after both had independently
  hit the exact same duplicate-seed bug once): `usedIdsExcluding(list,
  excludeIndex, idsOf)` is the generic "collect ids claimed by every item
  in `list` except the one at `excludeIndex`" primitive - Sequence mode's
  `usedInSequenceBuilder(excludeIndex?)` calls it with `idsOf` returning
  `[item.roundId]` for a plain entry or `[item.aId, item.bId]` for a
  paired one; Multimode's per-column `usedInThisColumn(itemIndex)` (inside
  `renderMultiColumnsConfig()`) calls it with `[item.roundId]` only, since
  a column's items are never paired. `buildRoundSelect(candidates,
  excluded, currentRoundId, onChange)` builds one live `<select>` (options
  filtered by `excluded`, minus the row's own current value; wires the
  `change` listener) and `buildRemoveButton(ariaLabel, onClick)` builds the
  "×" button - both used by Sequence mode's rows (including each side of a
  paired entry, via `buildSide()`'s own extra per-side exclusion) and
  Multimode's rows. **If you fix a bug in one row's behavior, it's already
  fixed in the other's too** - don't go looking for a second, separate copy
  to patch. Every round already used anywhere in the list (both plain
  `roundId` and both sides of `type: "paired"` entries) is excluded from
  its own row's options (except the row's own current value), and the
  "+ Add" handlers use the same set to auto-seed a new entry with something
  not already used, never a duplicate by default. `#roundSelect`/`#categoryRow` are **not** used by
  Sequence mode at all anymore (hidden via `setMode()`, same as Multimode) -
  don't route a "quick add" through them again. `#sequenceRow`'s own
  visibility is `currentMode !== "sequence"` only, **not** also gated on
  `sequenceBuilder.length === 0` - the "+ Add round"/"+ Add paired entry"
  buttons live inside it now, so gating the whole row on a non-empty list
  would make it impossible to ever add the first entry (the exact
  chicken-and-egg bug already fixed once for Multimode's column builder).
  Drag-reorder (`dragstart`/`dragend`/`dragover`/`drop` on each `<li>`) is
  unchanged and still works - don't remove it "for consistency" with
  Multimode's per-column rows, which deliberately don't support it; order
  matters here in a way it doesn't there. **Up/down buttons
  (`buildMoveButton()`, 6.33) are additive, not a replacement** - added
  because iOS/iPad Safari never fires `dragstart` from a touch gesture, so
  drag alone was unusable on this app's main devices. Keep both; don't
  simplify down to just one reorder mechanism.
- **`#pairedEntryHint`** - a permanent visible label ("or interleave two
  Speed finals:") between "+ Add round" and "+ Add paired entry", **must**
  keep `el.pairedEntryHint.hidden` set to the exact same expression as
  `el.addPairedToSequence.hidden` in `setMode()`
  (`mode !== "sequence" || eliminationCount < 2`) - the two are meant to
  always show/hide together. Added after the old `#pairedRow` block's own
  inline explanation got silently dropped during the builder redesign
  above and a user reported the whole feature as "missing" even though it
  still worked - see
  [ARCHITECTURE.md §6.12](ARCHITECTURE.md#612-paired-sequence-entries-interleaving-speed-finals-between-categories).
  **General lesson:** when replacing a control that carried its own inline
  explanation, carry the explanation forward too - a control's stated
  *purpose* is as much a feature as its click handler, not decoration to
  drop during a redesign.
- **`isElimination` is a prefix match (`format_identifier?.startsWith("speed_elimination_ifsc_")`),
  not an exact match against one hardcoded year.** Confirmed live against
  a real production event that `"speed_elimination_ifsc_2023"` is also
  real and currently in use, with the exact same `speed_elimination_stages[]`
  shape as `"_2026"` - our `dav-stage` test fixtures only ever exercise
  `_2026`, which is exactly how the exact-match version of this check went
  unnoticed for so long (see the fixture table in §3). If results.info
  ever introduces yet another year suffix, this prefix match already
  covers it - don't narrow it back to an exact string "to be safe". See
  [ARCHITECTURE.md §6.31](ARCHITECTURE.md#631-iselimination-matches-any-speed_elimination_ifsc_-year-not-just-_2026).
- **"Skip to next" (`#skipToNextBtn`, inside `#nextInSequence`, and its
  Split View per-column twin inside each `.next-in-sequence[data-column-index]`,
  6.41)** is a manual-only escape hatch for a sequence entry that never
  resolves as finished - deliberately **not** an automatic timeout,
  mirroring the paired-entry "Switch category now" button's
  already-established philosophy (6.12: a timeout was tried there once and
  explicitly removed by request). Don't add a timer-based auto-skip here
  either without asking first - same reasoning applies. Both skip buttons
  disable themselves for the duration of their own poll call (6.38) - keep
  that if you touch either one, a double-click otherwise silently skips an
  extra entry. See
  [ARCHITECTURE.md §6.32](ARCHITECTURE.md#632-skip-to-next---a-manual-backup-for-a-sequence-entry-that-never-resolves-as-finished)
  and
  [§6.41](ARCHITECTURE.md#641-split-view-parity-per-column-skip-to-next-and-updown-reorder).
- **`pollToken`/`trainingPollToken` must both be bumped on every mode
  transition** (`startWatching()`, `goBackToSetup()`) - not just whichever
  one the new/old mode "obviously" uses. A real crash shipped because
  switching modes only ever relied on the poll functions themselves
  (`pollCurrent()`/`pollMulti()`/`pollTrainingIndex()`) to bump their own
  token, and neither transition function touched either token itself - an
  in-flight poll from the mode being left could land after the switch and
  act on a `currentSelection` shaped for a completely different mode. If
  you add a new mode/kind, make sure entering AND leaving it goes through
  these two functions rather than a new bespoke transition path. See
  [ARCHITECTURE.md §6.34](ARCHITECTURE.md#634-cross-mode-poll-token-invalidation---a-real-crash-found-by-a-full-codebase-review).
- **`describeConnectionError(err)`** is the one shared place that turns a
  failed fetch into user-facing text - every poll path uses it (`pollRound`,
  `pollMulti`, `pollOneMultiColumn`, `pollPairedTick`, both training poll
  functions). Don't reintroduce an ad-hoc `` `Connection lost: ${err.message}` ``
  somewhere new - it only works because `fetchRoundJson()` and the two
  training fetches attach a real `.status` to whatever they throw; a new
  fetch call needs to do the same (`err.status = res.status`) for this to
  correctly tell a 404 (round gone) apart from a network failure (no
  status at all). See
  [ARCHITECTURE.md §6.37](ARCHITECTURE.md#637-distinguishing-the-round-is-gone-from-the-network-is-down-and-a-more-visible-stale-indicator).
- **`trainingStepPending` (Training's Back/Next double-click guard) is
  deliberately its own boolean, not `trainingPollToken`.** A real,
  reported-live bug: an earlier version guarded the button re-enable with
  `myToken === trainingPollToken`, but `pollTrainingIndex()`'s own passive
  1s poll loop *also* bumps that same counter on every tick, completely
  unrelated to whether a `trainingStep()` POST is in flight - a slow POST
  (or just unlucky timing) let the passive tick steal the counter,
  permanently skipping the re-enable with no way to recover short of a
  reload. **General lesson, not just about this one flag:** a
  staleness/generation counter shared across two independently-timed loops
  can silently invalidate one from the other, even when they have nothing
  to do with each other - don't reuse one for a new purpose just because
  it happens to already be in scope; check what ELSE bumps it first, and
  give unrelated concerns (like a button-disable guard) their own state,
  or gate on something that actually reflects your identity check (this
  fix uses `currentSelection` reference equality) rather than a
  general-purpose tick counter. See
  [ARCHITECTURE.md §6.38](ARCHITECTURE.md#638-double-click-protection-trainings-nextback-and-sequences-skip-to-next).
- **(Since 6.50 the Split View is NOT a setup mode or a selection kind any more
  - it is the `{type:"split"}` entry of a Sequence; `kind: "multi"` only
  survives as a legacy input converted by `legacyMultiToWatch()`/
  `readUrlSelection()`. The Multimode notes below still describe the board and
  the column editor, which are shared with the split entry - read "Multimode
  mode/tab" as "the split entry").**
- **Multimode - displayed as "Split View" in the UI, code/docs still say
  "Multimode"/"multi" throughout.** The mode tab, "Show Split View"
  button, and board heading text are the only things that changed; the
  `multi` URL param, `data-mode="multi"`, and every internal identifier
  are unchanged on purpose (renaming the URL param would break
  already-shared links). Don't "finish the rename" into code/doc
  identifiers without being asked - it's a deliberate, scoped choice, not
  an oversight.
- **Multimode** (6.23) - `currentSelection.kind === "multi"`,
  `currentSelection.entries` (up to 5, each `{ sequence, sequenceIndex,
  group, route }`), `pollMulti()`/`pollOneMultiColumn()`/`renderMultiBoard()`/
  `updateMultiNextLabels()` on the board side; `multiColumnCount`/
  `multiColumnDrafts`/`renderMultiColumnsConfig()`/`#multiSetup`/
  `#multiCountTabs`/`#multiColumnsConfig` on the setup screen.
  **`multiColumnDrafts[i]` is `{ items }`, not a bare array** - see the
  comment above its `let` declaration for the full state machine.
  **A fresh column stays at `items: []` until the user clicks "+ Add
  Sequence" themselves - there is no auto-seed-from-nothing any more.**
  This was removed after a live report (screenshot of a fresh Multimode
  setup screen, both columns expected empty): an earlier version
  auto-picked the first available round into a brand-new column with no
  click at all, which read as the setup screen silently deciding for the
  user. **Do not reintroduce an unconditional auto-seed of `items[0]` for
  a column that has zero items** - `renderMultiColumnsConfig()` must leave
  a zero-item column untouched. What's still true: **once a column has an
  item, every row (including its first) renders as its own `<li>` with its
  own live `<select>` - not a static label**, and changing any row's
  dropdown updates that row's own `items[idx]` immediately via its own
  `change` handler, no confirm click. "+ Add Sequence" (never "+ Add
  round" - there's no separate confirm-the-first-pick step to word
  differently) only ever *appends a new row*, pre-filled with the first
  round not already used elsewhere in that same column. **Do not go back
  to one shared dropdown + a button that appends "whatever it currently
  shows"** - that was an even earlier design and a real bug, reported
  live: clicking "+ Add Sequence" without first changing the dropdown just
  duplicated the round already there. Every row's own `<select>` excludes
  whichever round every *other* row in that column is already using (but
  always includes its own current value) - prevented by not offering it,
  not validated after the fact (see `usedInThisColumn()`/`buildRoundSelect()`
  above, shared with Sequence mode). **There is no re-seed-on-invalidation
  logic anywhere any more** - an earlier version swapped a column's lone
  item for a new valid pick if a *different* column's choice locked a
  discipline that invalidated it; that was removed along with the
  cross-column lock itself (6.24) - nothing external to a column can
  invalidate its own pick now, so there's nothing left to re-seed. Don't
  reintroduce cross-column reseed logic without also reintroducing the
  cross-column lock it existed to support. There is no `cleared` flag any more -
  removed as dead code once the auto-seed-from-nothing case it used to
  guard against was deleted; a zero-item column simply has no `items[0]`
  and is never auto-filled regardless of *why* it's at zero (untouched, or
  emptied via the list's "×" button - both look identical now).
  **Each row's `<select>` only ever offers valid, unused options - there
  is no separate validate-after-the-fact step anywhere.** `entries[]`
  (from `populateRounds()`) carries `isSpeed` and `isBoulder` (both
  derived from `format_identifier`'s prefix, confirmed for both - see the
  fixture table). Lead is inferred by elimination ("not Speed, not
  Boulder"), not guessed from its own prefix (rule 2 below still holds -
  Lead's prefix itself was never confirmed). **The discipline lock is
  per-column, not shared Multimode-wide (6.24) - do not reintroduce a
  single cross-column `lockedDiscipline` variable.** Two different
  columns are allowed to be different disciplines (one Boulder, one
  Lead) - only a *single column's own* sequence has to stay one
  discipline. `renderMultiColumnsConfig()`'s `availableFor(excludeIndex)`
  computes this per column: it looks at any item in *that column's own*
  `draft.items` other than the one at `excludeIndex`
  (`.find((_, i) => i !== excludeIndex)`) and filters to that item's
  discipline if one exists, or returns everything (both disciplines,
  minus Speed) if this would be the column's only item. Called with each
  row's own `itemIndex` when building that row's own `<select>` options,
  and with `-1` (matches no real index) when computing what "+ Add
  Sequence" may append next. This replaced an earlier version with a
  single Multimode-wide `lockedDiscipline`, removed after a live report:
  a user with both Lead and Boulder categories in one event found every
  column silently locked to whichever discipline the *first* column
  happened to pick first, hiding the other discipline everywhere -
  reported as "I only ever see Boulder, I want to see both disciplines."
  The old version needed the lock checked twice per column purely to
  handle cross-column accumulation order (documented at length in
  ARCHITECTURE.md §6.23's history) - none of that machinery exists any
  more now that each column's lock only ever depends on itself.
  **A column with zero rounds is valid, not an error** - `entry.sequence`
  can be empty (a tablet reserving more columns than there are
  currently-known categories); `pollOneMultiColumn()` short-circuits to
  `{ empty: true }` without fetching anything, `renderMultiBoard()` renders
  it with the same "Round finished" `.lane-finished` placeholder an
  actually-finished round gets. `readUrlSelection()`'s `multi` parsing does
  **not** filter out empty-sequence entries - don't reintroduce that
  filter, it would silently drop reserved-but-unfilled columns from a
  shared/deep-linked URL. "Show Multimode" only refuses
  (`multiColumnDrafts.every(d => d.items.length === 0)`) if literally every
  column is empty.
  Columns render inside `.multi-columns` (`renderMultiBoard()` creates it
  once and appends every `.multi-block` into it, not straight into
  `el.lanes`) - a responsive `auto-fit`/`minmax(320px, 1fr)` grid, same
  pattern `.lanes-grid` uses one level down for lane cards - so columns sit
  side by side up to however many fit the screen, wrapping rather than
  shrinking below 320px. Don't append `.multi-block`s directly to
  `el.lanes` again - that was the original, stacked-not-side-by-side
  layout, replaced because seeing every category at once (not one at a
  time scrolling down) is the actual point of Multimode. **Don't add
  `align-items: start` to `.multi-columns`** - a real bug, fixed after a
  live report with a screenshot circling the result: columns rarely have
  identical content length, so `start` let each `.multi-block` size to
  only its own content, leaving bottom borders across one row at
  different heights (an uneven-looking margin in the shared gutter below
  the shorter column). Left at the grid default (`stretch`) so every card
  in a row shares the tallest one's height. Card text size comes from `--lane-fs` (6.45, container
  query units relative to each lane's own width) - not viewport units and
  not fixed `rem` sizes any more; `.multi-block .lane` only overrides the
  width/height *allowances* of that formula (column heading and smaller card
  padding), never a font-size directly. **`.multi-block .lanes-grid` has its own, smaller
  `minmax(260px, 1fr)` grid floor - do not delete this override and fall
  back to the shared, unscoped `.lanes-grid` rule's `minmax(320px, 1fr)`.**
  A real bug, reported live with a screenshot: `.multi-columns` and
  `.lanes-grid` both independently floor at 320px, but a Multimode column
  at its own 320px floor only has ~278px of content width left after
  `.multi-block`'s own padding/border - less than the 320px the *unscoped*
  inner grid would demand for even one track, so it visibly overflowed
  past the column's border (no `overflow: hidden` on `.multi-block`, so
  this wasn't clipped, just visibly wrong). Verify with
  `block.scrollWidth > block.clientWidth` on a `.multi-block` at a narrow
  width if you suspect this regressed - that's how it was confirmed both
  broken and fixed.
  The count-tabs click handlers are wired with `.onclick =` (not
  `addEventListener`) inside `populateRounds()`, same as every other
  `el.X.onclick` there - `populateRounds()` re-runs on every "Load event"
  click against the same static buttons, so `addEventListener` would stack
  a new listener (with that call's now-stale `entries`/`host` closure) on
  top of the previous load's every time. Each column's
  `pollOneMultiColumn()` runs the exact same catch-up-through-finished-
  rounds loop as `pollCurrent()` (6.10), just scoped to that column's own
  `sequenceIndex` - columns advance independently, verified live by
  mocking `isRoundFullyFinished()` to report only one column's round as
  done and confirming only that column's `sequenceIndex` moved.
  `sequenceIndex` is never persisted/encoded in the URL, same as the
  top-level one - it always restarts at 0 and self-corrects via the
  catch-up loop. A column's own fetch failure returns `{ error }` from
  `pollOneMultiColumn()` and renders as a small message in just that
  `.multi-block`, not a whole-board failure. A column with a real 2+-round
  sequence gets its own "Next: …" line (`updateMultiNextLabels()`,
  patching `.next-in-sequence[data-column-index]` per column) once it's
  playing - same `getRoundLabel()`/`roundLabelCache`/`pollToken`-staleness-
  guard pattern as `updateNextInSequence()`'s single strip for normal
  Sequence mode (6.19), just addressed per column instead of one shared
  element.
  **Other real bugs already found here, each worth remembering the shape
  of:** (1) any freshly-created per-column element (`groupTabsEl` etc. in
  `renderMultiBoard()`) needs an explicit default `hidden` state at
  creation, same as the singleton `el.groupTabs`/`el.boulderModeRow` get at
  the top of `renderBoard()`/`renderTrainingBoard()`/`renderPairedBoard()`
  - otherwise it defaults to visible-and-empty whenever the branch that
  would populate/hide it doesn't run. (2) `entries[].roundId` (from
  `populateRounds()`) **must be a string** - `round.category_round_id`
  comes back as a number from results.info, but every other roundId in
  this app (URL params, `<select>` values, sequence tokens) is a string; a
  `===` lookup against one of those silently never matches otherwise -
  this one meant the cheap Speed pre-check never fired, and a Speed round
  added *first* to a Multimode column was accepted outright instead of
  rejected, only found by re-testing every rejection path after a fresh
  page reload. (3, historical - the very first version of this setup
  screen, structurally impossible now) a button's visibility condition and
  its own click handler's guard condition must match exactly, or a silent
  no-op reads as a broken button, not a disabled/nudging one - the
  count-picker redesign sidesteps this class of bug entirely rather than
  just patching it, since "Show Multimode" is never reachable with fewer
  than 2 columns to begin with. (4) Lesson (1) above got missed for one of
  its own siblings: `renderMultiBoard()`'s `routeTabsEl` was created
  *without* a default `hidden = true` (unlike `groupTabsEl` right next to
  it, which does have one) - a round with no route/`starting_groups` data
  at all returns early (the "No route data for this round." branch) before
  `renderRouteTabs()` ever runs to hide it, leaving a visible empty gap.
  Fixed by giving it the same default. **If you add another per-column
  element here, give it an explicit default `hidden` state even if "the
  code that would show it always runs anyway" seems obviously true** - it
  wasn't, twice now. (5) `pollMulti()` used to always report
  `el.statusLine` as "Updated ..." even when every column's fetch failed
  this tick, because `pollOneMultiColumn()` catches its own fetch errors
  and returns `{ error }` rather than throwing or returning `null` (so
  `pollMulti()`'s only bail-out check never caught it) - unlike every other
  poll path (`pollRound`/`pollCurrent`/the paired poll), which all set
  "Connection lost: ..." + the `stale` class on the same kind of failure.
  Fixed: `pollMulti()` now checks whether every *configured* (non-empty)
  column's result carries `.error` and, if so, reports "Connection lost"
  the same way. Keep this check if `pollOneMultiColumn()`'s error shape
  ever changes - the status line is the one thing staff glance at to judge
  whether the whole tablet, not just one round, is still updating. See
  [ARCHITECTURE.md §6.23](ARCHITECTURE.md#623-multimode-up-to-5-categories-side-by-side-each-with-its-own-independent-sequence).
- **`el.setupError` is not cleared by `setMode()` itself** - clicking a
  mode tab clears it (in the tab's own `click` listener, wrapping
  `setMode()`), but `populateRounds()`'s *internal* call to `setMode()`
  deliberately does not, since `populateRounds()` may have just set its
  own "This event has no categories/rounds." error immediately before that
  call and must not wipe it out again. **Do not move `showError("")` into
  `setMode()` itself** - that would silently swallow the "no
  categories/rounds" error the moment the event loads. If a future
  `setMode()` call site needs the error cleared, clear it explicitly at
  that call site, the way the mode-tab click listener does, rather than
  inside `setMode()`.
- **`withNextCategoryPreview()`/`nextCategoryRoutesFor()` (Sequence mode's
  next-category startlist preview, 6.42)** - only ever touches `lane.queue`,
  **never** `atWall`/`onDeck`. Don't extend this to fill a blank "NEXT" card
  once the current round runs out, even though it would look more
  "complete" - "NEXT" has real operational meaning on this app's
  wall-mounted tablets (someone gets called to isolation because of it),
  discussed and deliberately rejected for exactly that reason. Also don't
  drop the exact-lane-count gate in `nextCategoryRoutesFor()` to "best-effort
  map" mismatched lane counts - no partial/guessed lane correspondence,
  feature is simply off when counts differ. `nextRoundPreview`/
  `nextRoundPreviewKey` must be reset to `null` at every `sequenceIndex++`
  site (`pollCurrent()`'s two advance points, the paired-tick advance, and
  "Skip to next"), not only inside `updateNextInSequence()`'s own early
  returns - otherwise the entry just advanced past can render one stale
  tick previewing itself. See
  [ARCHITECTURE.md §6.42](ARCHITECTURE.md#642-sequence-mode-next-categorys-startlist-preview-in-the-queue-list).
- **`isLastSpeedStage()`/`buildSpeedLane()`'s preview padding (Speed
  elimination + Paired Entries, 6.43)** - only trigger the next-category
  preview once the current stage is the round's own LAST stage
  (`round.speed_elimination_stages[stages.length - 1].stage_name`), never
  on plain `queue.length < 6`. `stageHeatsRemaining()`/
  `computeSpeedElimination()`'s `heats` is scoped to ONE stage (5.5), so an
  unqualified length check would fire at the end of every stage (1/8, 1/4,
  1/2, ...), not just near the true end of the bracket. Don't drop this
  gate "to match §6.42's Lead/Boulder version exactly" - the underlying
  data shape is different here on purpose. The gap sentinel here is `{ gap:
  true }`, **not** the bare `null` §6.42 reuses - `buildSpeedLane()`'s
  `athletes` array can already legitimately contain a real `null`
  (`athleteForLane()` for a heat that isn't paired yet), which renders as a
  blank string with no `"—"` fallback; don't switch this to bare `null`
  "for consistency" without also deciding whether to change that
  pre-existing blank-rendering behavior. `updateNextInSequence()`'s
  "re-render immediately" convenience must stay skipped when the *current*
  sequence entry is paired - calling plain `renderBoard()` there
  reintroduces the "skip-ahead" bug documented under `earlierStageName()`
  above (calling the ordinary `computeSpeedElimination()` path instead of
  `renderPairedBoard()`'s stage-locked one). See
  [ARCHITECTURE.md §6.43](ARCHITECTURE.md#643-next-category-preview-extended-to-speed-elimination-paired-entries-and-plain-speed-finals).

- **Wall-display sizing/colors/swap (6.45)** - card text sizes come from
  `--lane-fs` on `.lane` (a `container-type: inline-size` container; width
  rule `(100cqi - card padding) / 18`, height rule `(100dvh - chrome) / 11`),
  CLIMBING/NEXT share it, the queue is 0.8x. Don't go back to `vw`-based
  `clamp()` sizes ("a lane doesn't know the viewport width in Split View")
  and don't add per-context font-size rules that beat it - adjust the two
  allowances instead; the old sizes live on only inside
  `@supports not (width: 1cqi)` for Safari < 16. CLIMBING stays green and
  NEXT red with their text labels (red/green colour blindness: they differ
  in brightness on purpose, and the label carries the meaning). The Speed
  lane swap reverses `{lane, previewRoute}` pairs AFTER the lane identity is
  decided and never touches the data fed to `computeLane()`/
  `computeSpeedElimination()`; its click handler re-renders through
  `pollCurrent()` (paired entries!) or `renderTrainingBoard()`, never
  `renderBoard(lastRoundData)` for a paired entry. See
  [ARCHITECTURE.md §6.45](ARCHITECTURE.md#645-wall-display-rework-greenredgrey-cards-container-query-font-sizes-speed-lane-swap).

- **Start button while hosting (6.58)** - while this device hosts the session of
  the loaded event, `#watchSequence` opens the SESSION ("Show session <id> (all
  tablets)") and the local playback is the small `#watchSequenceLocal` link. Don't
  make the big button start a local copy again while a session runs - that is
  how a wall ended up without TIs. See
  [ARCHITECTURE.md §6.58](ARCHITECTURE.md#658-while-this-device-hosts-the-session-the-main-button-shows-the-session).

- **TI clash warning (6.57)** - `tiScheduleClash()` in the JP form compares the
  interval in which a Boulder TI slot passes its boulder with the athlete's own
  starts on the other boulders (results.info positions = one interval clock for
  the round, verified on 13711, also across two courses). A warning only - never
  block "Add TI" and never turn it into a position calculation (6.51: the
  TI-Rechner calculates). Off for Boulder finals and Lead. See
  [ARCHITECTURE.md §6.57](ARCHITECTURE.md#657-jp-form-warns-when-a-boulder-ti-slot-clashes-with-the-athletes-own-schedule).

- **Guides in a viewer page (6.56)** - the "About" links open `guide.html` (a
  "← Back to Callzone" bar + the PDF), never the bare PDF: a PDF in a kiosk browser
  or home-screen app has no way back. See
  [ARCHITECTURE.md §6.56](ARCHITECTURE.md#656-the-guides-open-in-a-viewer-page-with-a-back-to-callzone-button).

- **"Round finished" + next category (6.55)** - a FINISHED lane shows "Next
  Category: <label>" and the first 7 athletes of the next round under it
  (`lane.nextCategory`, set in `withNextCategoryPreview()`), requested by the
  owner. It is only a list under the placeholder: CLIMBING/NEXT are still never
  filled (6.42), the same gates apply (option, plain next round, exact lane count).
  See [ARCHITECTURE.md §6.55](ARCHITECTURE.md#655-a-finished-lane-lists-the-first-names-of-the-next-category).

- **Lead DNS athletes (6.54)** - `skipDnsAthletes()` drops athletes whose ascent
  on the route has `score: "DNS"` (status stays "pending" in results.info) from
  `computeLane()`'s order and from the next-category preview; an "active" ascent
  is never skipped. Verified on the real round 13519 for Lead ONLY - Boulder has
  no such field, Speed has its own `dns` handling: don't extend it to them without
  fetching real data first (rule 2). Frozen tests: the "DNS: ..." group in
  `test/logic.test.js`. See
  [ARCHITECTURE.md §6.54](ARCHITECTURE.md#654-lead-athletes-who-did-not-start-dns-are-skipped).

- **Text fit (6.52)** - `fitLaneText()` sets `--lane-fs` inline per lane grid
  after every render, from the GEOMETRY ALONE (a 15-character reference line
  fits the lane width, CLIMBING + NEXT + 6 probe rows fit the screen height) so
  the size never changes while a round runs - the user asked for exactly that
  after a version that sized from the visible names grew and shrank. A name
  over 15 characters shows the first name as an initial. Display only: don't
  size from the content, don't touch `queue`/`atWall`/`onDeck` logic, don't
  hide places that fit, don't move the size back into CSS. See
  [ARCHITECTURE.md §6.52](ARCHITECTURE.md#652-wall-text-fills-the-available-space---one-fixed-size-per-screen-names-over-15-characters-shortened).

- **Route order + kiosk view (6.53)** - the route order (`currentSelection.order`,
  and `colOrder` per Split View column, `applyRouteOrder()`, "⇄ Order" with ◀ ▶) is a per-tablet display preference,
  Lead/Boulder only, never part of a plan and never an input of the inference.
  The link/QR rows are hidden by `syncKioskView()` through `isKioskView()`, which
  also recognises a kiosk browser that only fills the screen (Raspberry Pi), a
  home-screen app and the `webkit` fullscreen event - don't go back to testing
  `document.fullscreenElement` alone, and keep every place that shows a control
  link guarded by `isKioskView()`. See
  [ARCHITECTURE.md §6.53](ARCHITECTURE.md#653-this-tablets-own-route-order-leadboulder-and-a-kiosk-view-that-does-not-need-the-fullscreen-api).

- **Shared sessions (6.46)** - `sessions.js` (server), `session-plan.js`
  (shared pure logic, loaded by the browser, the server and the tests) and the
  "Shared sessions" section of `app.js`. Rules that each cost a design
  decision, don't undo them: (1) tablets follow their own current entry by
  KEY (`entryKey()`), never by index - `applySessionPlan()` relocates it in
  the new sequence and only falls back to "first unfinished entry" when it
  is gone; (2) the plan is applied by `pollToken++` + an immediate
  `pollCurrent()`/`pollMulti()`, never by mutating state under an in-flight
  poll; (3) `saveSelection()` stores a session as a pointer, never the plan;
  (4) a plan only ever changes through `PUT` with the right `baseVersion` and
  host key - no last-writer-wins, no silent overwrite (`409`); (5)
  `hostEditorBound` must stay false until the editor holds the session's plan
  - otherwise one click on "Apply to all tablets" overwrites the live plan
  with setup-screen defaults; the editor is bound to the live plan automatically when the hosted
  session's event is loaded (`bindEditorToHostedPlan()` ->
  `fillEditorFromPlan()`, always into the Sequence editor); a plan is built ONLY
  from the Sequence builder (`planFromSetup()` refuses every other tab) - the
  open tab must never decide what gets applied; (6) the confirmation before applying is decided
  by `affectedClients()`/`removesOrReplaces()` (moving/adding entries never
  asks); (7) never log, echo, store or send the password or the `hostKey` to
  other viewers - `record`/`hostKey` live only in the host device's
  `localStorage`; (8) restoring a forgotten session works only with a fixed
  `SESSION_SECRET` - don't "fix" the 403 without it by accepting unsigned
  restores, that would let anyone who knows an id claim it after a restart;
  (9) `joinSession()` must not call `loadEvent()` for an event the setup
  screen already has (it resets the builders and would wipe a host's draft);
  (10) "Skip to next" (the single strip's button AND the per-column
  one) is hidden in sessions - it only moves one tablet, so it would
  silently split the tablets across different rounds; a stuck round is fixed
  by the host in the plan (remove/replace it). Don't re-enable it there
  without a shared-skip design; (11) a training entry (`{type:"training"}`,
  6.47) is controlled in a session ONLY with the host key (the session counter
  endpoint refuses writes without it) - never open it up "to make the control
  link simpler"; the stand-alone Training mode stays on its open link on
  purpose; (12) a training does NOT claim its round in `validatePlan()` and in
  the builder (the same Speed round is normally also a real entry) and an
  EMPTY roster is not "done" (or the entry would be skipped before the
  startlist exists); (13) Training can't be inside a split view; **a session is
  ONE plan shape, a Sequence (6.50) - a split view is an ENTRY of it** (the old
  `multi` plan kind is gone: don't bring a second session type back, the
  mix-up between a session made in one tab and edited in another is exactly
  what this removed), shared sessions are created/edited in the Sequence mode
  (marked "Advanced") only, the other tabs show at most a status view while this
  device hosts, and a round may appear once in the whole plan including the
  split columns; (14) the session panel is shown in Sequence mode only
  (`updateSessionPanelForMode()`) - not in Single round, not in Training, and
  there is no Split View tab; (15) a split entry has 1-5 columns and a compact
  `digest()` key - don't go back to a readable key built from the round ids
  (it overflows the server's 60-character heartbeat key). Don't add `localStorage` writes outside the
  `lsGet/lsSet` wrappers in that section. Run `npm test` before touching
  `sessions.js`/`session-plan.js` and walk through Tests.md for anything in
  the browser part. See
  [ARCHITECTURE.md §6.46](ARCHITECTURE.md#646-shared-sessions-one-published-plan-many-tablets-a-host-password)
  and, for training entries,
  [§6.47](ARCHITECTURE.md#647-speed-training-as-a-sequence-entry-controlled-with-the-host-password).

- **Split view as a sequence entry (6.50)** - `{type:"split", columns}`: the
  column editor is `renderColumnCards()` (shared with the standalone Split View
  mode - change one, you change both), playback reuses
  `pollOneMultiColumn()`/`renderMultiBoard()` from `pollCurrent()` through
  `splitState` (reset wherever `pairedState` is). The entry is done only when
  EVERY column is on its last round and that is finished; don't make it advance
  on the first finished column. The entry key is its columns' round lists, so
  editing a column's rounds replaces the entry while a group/route change is
  applied in place (`viewSignature()`); keep both. Consecutive split rows are joined by the builder's "Continue the
  columns above" (`mergeSplitIntoPrevious()`), never by merging entries while
  playing (per-column filters, plan = what is drawn, stable keys). See
  [ARCHITECTURE.md §6.50](ARCHITECTURE.md#650-sessions-live-in-the-sequence-mode-advanced-a-split-view-is-a-sequence-entry).

- **Technical incidents (6.48, Boulder 6.51)** - the JP re-starts an athlete: an
  OVERLAY on an already-computed lane (`withTechnicalIncidents()` in
  `buildLane()`, `SessionPlan.applyTechnicalIncidents()`), never a change to
  `computeLane()`/`computeBoulderLane()`/`computeSpeedQualificationLane()` -
  don't feed incidents into the inference or make it "smarter". **Decided with
  the user:** Lead and Boulder ONLY (the server refuses Speed through
  `roundDiscipline()`) - don't add Speed; the JP uses the HOST password, no
  second password; writes are host-key only (an open write endpoint would let
  anybody put names on the wall); the TI ends with a manual "TI done" **plus the
  safety net** (the athlete it stands in front of has started ON THAT ROUTE,
  `incidentSupersededOnRoute()`, per route - confirmed on 10 Oct 2026); the
  athlete is drawn as a blue-framed CLIMBING/NEXT card with a "TI" badge, the
  card colours stay (6.45); a Lead TI = the athlete on its route in front of a
  chosen position, the JP decides when.
  **The Callzone does NOT calculate a TI position (decided 14 Oct 2026) - don't
  rebuild a solver.** The owner's TI-Rechner (repo `ti-rechner`, local
  `Desktop/Claude/TI Rechner`, `AGENTS.md` there = his decisions) is the
  calculator; the JP takes over its result: bib, boulder and "Boulder 1: in front
  of start position X" / "no gap needed (end of the start list)" / "uses the slot
  of TI n". Two earlier attempts here (a list rule from the Judge Guide, then a
  port of `computeTI()`) went wrong: the tool kept gaining rules (slot re-use,
  ghost slots, clock shift, late decision, end of list) and the port was
  different in 18 % of the calculations four days later. **Boulder is a rotation
  SLOT, not "the athlete on every boulder"** (that was built wrong once): the
  wall draws the athlete on the boulder he climbs again on and an EMPTY place
  (the entry "TI: no athlete", `{ tiGap: true }` in the lane - not a bare `null`)
  on every other boulder of the block, in front of the athlete the position
  names; a TI that uses another one's slot (`reuseOf`) has no gap of its own and
  takes the owner's place on its boulder. Start position = the position column of
  results.info on the block's first boulder, the form shows who it means.
  **Don't invent:** the earlier "TI on every boulder", the list rule and the port
  were my own readings, never confirmed - anything about how a TI looks, ends or
  is entered that the user did not say gets ASKED, and the TI-Rechner's own rules
  (short hints, no paragraph references, every field of a new TI empty, results
  only) are the style to follow. Decided and built (6.60): a deleted TI-Rechner TI
  whose ghost gap still counts is a gap-only entry ("TI: no athlete"). The
  TI-Rechner connection (6.60) stores an opaque state blob per round - never
  interpret it, never calculate here; `canonEntry()` key order must match the
  TI-Rechner's `czCanon`. The TI list is also
  mentioned in the Datenschutz paragraph (keep it in sync). `tiVersion` starts at
  the creation time and only grows - the viewer poll is "unchanged" only when BOTH
  `v` and `tv` match. An open TI at the END of the start list holds the sequence
  (`incidentHoldsRound()`), a TI is drawn BEFORE the next-category preview
  (`withNextCategoryPreview()` stays last). The JP form always belongs to the
  displayed round. See
  [ARCHITECTURE.md §6.48](ARCHITECTURE.md#648-technical-incidents-ti-the-jury-president-re-starts-an-athlete)
  and [§6.51](ARCHITECTURE.md#651-boulder-ti--a-rotation-slot-with-a-gap-at-boulder-1-the-position-comes-from-the-ti-rechner).

- **`upstreamJson()`'s optional API key (6.44) - send the key WITHOUT the
  `Referer`, never both.** Verified against the real API: a valid Referer
  alone authorizes a request and an invalid `x-auth-token` is silently
  ignored when a Referer is present, so sending both reports a bogus key as
  "accepted". The fallback to the Referer path is on `401`/`403` only, not
  `429`/`5xx`. **Never log, echo, persist or send the key to the browser**
  (`RESULTS_API_KEY_<HOST>` is process-environment only; the log lines name
  the host, never the value). Don't build on `current_race`/
  `active_athletes` or any other endpoint from the OpenAPI spec without
  fetching real data first (rule 2 below) - and never call
  `PATCH /speed_timing_system/ascents/{id}`, the write endpoint of the
  timing system; this app is read-only. See
  [ARCHITECTURE.md §6.44](ARCHITECTURE.md#644-optional-official-api-key-per-host-with-automatic-referer-fallback).

If a change requires touching one of these, update the corresponding
ARCHITECTURE.md section in the same change — don't let the doc drift from
the code.

## 2. Never guess results.info API field names — verify first

This has caused two real bugs already (`category_round_name` doesn't exist;
`round.routes` doesn't always exist). Before relying on any field not
already documented in
[ARCHITECTURE.md §4.4](ARCHITECTURE.md#44-response-shape--the-parts-that-matter-and-their-quirks),
fetch the real endpoint and read the actual JSON — don't infer from a
similar-looking endpoint or from memory of how it "should" work.

Quick verification pattern (works from a browser tab already on
`*.results.info`, avoids the Referer gate automatically):
```js
fetch('/api/v1/category_rounds/<id>/results').then(r => r.json()).then(console.log)
```
Or via `curl` with an explicit `Referer` header matching the host (see
[ARCHITECTURE.md §4.2](ARCHITECTURE.md#42-auth-the-referer-gate)).

## 3. Known live test fixtures

`dav-stage.results.info` has standing test events with real (fake-name)
athlete data — no need to hunt for a live competition to test against.

| Host | Event | Round ID | What it's good for |
|---|---|---|---|
| `stage` | 1593 "Bananacup Test Alex, Corinna & Jannik" | `13682` (LEAD U11 w Quali) | Default happy-path test: 2 routes, active, mixed pending/confirmed athletes |
| `stage` | 1593 | `13680` (LEAD U11 m Quali) | Second parallel round, for multi-tablet testing |
| `stage` | 1593 | `13678` (LEAD U15+ w Quali) | `status: "finished"` — completed-round rendering |
| `stage` | 1593 | e.g. `13679`, `13685` | `status: "pending"`, empty startlist — baseline not-started-round case |
| `stage` | 1593 | `13833` (BOULDER Herren+ Finale) | `format_identifier: "boulder_finals_ifsc_2026"`, real live-judged data (not the hand-edited `dav-stage` test event) — 8 finalists, 4 boulders, gap 4. The fixture that exposed the "candidate shown too close" bug in the not-yet-reached readiness check and verified its fix (6.17, "World Series" mode): at the point observed, Boulder 4's own candidate was still 3 heats out (Boulder 3 - the boulder immediately before it - had 3 more heats of its own queue to clear), reported live off this exact round. Also the round used to verify the toggle itself only appears for Boulder final rounds (not Qualification) and that already-reached boulders (Route 1 finished, Routes 2/3 with real climbers) render byte-identical regardless of which mode is selected. |
| `stage` | 1593 | mixed BOULDER + LEAD rounds (e.g. `13814` BOULDER Damen+ Quali + `13680` LEAD U11 m Quali) | Has both disciplines in the same event, unlike 1595's Boulder-only rounds — the fixture used to verify Multimode's per-column discipline lock (6.24): column 1 left on Boulder, column 2's own row `<select>` switched to a Lead round and stayed correctly offered both disciplines until its own first pick committed it, with column 1 completely unaffected. |
| `stage` | 1594 "Lead TTT Alex & Corinna" | `13709` (BOULDER Herren+ Quali) | `starting_groups` (Group A/B, 5 routes each), format `boulder_two_groups_ifsc_2026` — the Boulder-groups AND the rotation-format case. Real `route_start_positions` here confirmed the staggered per-boulder queue order (§5.6). **Caveat:** by now hand-edited across many separate test sessions/days (see each ascent's `modified` timestamp) — no longer represents a realistic single live rotation, don't trust it for "is the current climber plausible" checks; use a controlled mock (reset every route's ascents, then fill in only what a real fresh rotation would have) for that instead, the way §5.6's fix was actually verified. |
| `stage` | 1594 | `13719` (SPEED Herren+ Quali) | Speed qualification, routes `"A"`/`"B"`. **Confirmed the cross-lane heat pairing (§5.7):** `startlist[].route_start_positions` shows position N on Lane A and position N on Lane B are two different athletes (e.g. position 1 = CURIE on A, BECQUEREL on B) — verified live by mocking Lane A confirmed through position 8 while Lane B was only confirmed through position 3, which (before the fix) showed the two lanes on mismatched heats and (after) correctly both showed position 4. |
| `stage` | 1594 | `13689` (LEAD Herren+ Quali) | `status: "pending"` with 6 routes defined (no startlist published yet as of investigation) |
| `stage` | 1594 | `13739` (SPEED Herren+ Finale) | `speed_elimination_stages` — the K.O.-bracket case, live/active as of investigation with the "1/4" stage in progress |
| `stage` | 1594 | `13739` + `13741` (SPEED Herren+ / U15+ Männlich Finale) | Both live elimination rounds on the same event — used to verify paired sequence entries (6.12): the "Interleave two Speed finals" row, the "A ↔ B" single-row rendering, and the manual "Switch category now" override |
| `stage` | 1594 | `13742` + `13741` (SPEED U15+ Weiblich / Männlich Finale) | **The lockstep-skip bug, reproduced live.** At investigation time, Weiblich's 1/8 stage had real times entered but nothing yet confirmed, while Männlich's data had real times in *both* 1/8 and 1/4 already — exposed that letting each side report its own "current stage" independently lets a faster-progressing category skip ahead instead of waiting its turn. Also the source round for the stuck-heat watchdog fix (6.12): Weiblich's 1/8 heat 8 had one lane genuinely stuck at `"active"` with no path to `"confirmed"`. |
| `stage` | 1594 | `13719` (SPEED Herren+ Quali) | Also used to test Training mode's roster reuse (6.13) — finished round, real startlist/positions, safe to repeatedly step through without affecting anything live |
| `stage` | 1594 | `13739` (SPEED Herren+ Finale) | **The "not started" wildcard bug.** Heat #9 of stage "1/4": "Rutherford Ernest" has `dnf: false, dns: false, status: "confirmed", time_ms: null, formatted_ascent_score: "NOT STARTED"` (set via a distinct red dropdown button in results.info's admin UI, separate from the FALSE START checkbox) - a genuine no-show, not a false start. Opponent "Popper Karl" never got his own ascent touched at all. `heatIsDone()` originally only checked `dns`, so this heat never resolved. Also the fixture that proved `time_ms === null` alone isn't a safe "not started" signal: heat #11's wildcard-*winner* ("Fleming Alexander") also has `time_ms: null` but no `formatted_ascent_score` - only the score-text check correctly tells them apart. |
| `stage` | 1594 | `13748` (SPEED U 13 m Finale) | **The wildcard/false-start bug, reproduced on a full simulated competition (both U13 categories, interleaved, run through every stage to Final).** Heat #4 of stage "1/8": one lane `dns: true` (false start), the other lane (the wildcard winner, "Schrödinger Erwin") never got any ascent recorded at all - `time_ms: 0, status: "pending"`, no `dnf`/`dns` either. `heatIsDone()` originally required *both* lanes to have a result, so this heat never resolved and blocked all progress past it. Fixed by treating either lane's `dns` (only `dns`, not `dnf` - see the `heatIsDone()` bullet above) as instantly deciding the heat. results.info's own official standings table labels this outcome "WILDCARD" - useful search term if this round's data ever needs re-inspecting. |
| `stage` | 1594 | `13740` (SPEED Damen+ Finale) | **The `heatIsDone()` bug, reproduced on a plain single-round view (no pairing/interleaving involved).** After stage "1/8" was fully judged with real, complete times and explicitly closed in results.info's admin tool (with "1/4" heats already populated with real opponents), every single ascent in "1/8" still reported `status: "active"` - the board stayed stuck on 1/8's last heat instead of showing the real current stage "1/4". Proved this isn't a pairing-specific bug; the fix (checking `time_ms`/`dnf`/`dns` directly instead of `status`) lives in `computeSpeedElimination()`/`stageHeatsRemaining()` itself. (Earlier note for this fixture, now outdated: it used to be `status: "pending"` with no bracket at investigation time - kept as a reminder that this round's state moves on, re-check before reusing.) |
| `stage` | 1594 | `13711` (BOULDER U15+ Männlich Quali) | `format_identifier: "boulder_one_group_ifsc_2026_two_courses"` ("IFSC: 2 Courses 2026") — flat `routes[]` named `A1`/`A2`/`A3`/`B1`/`B2` (no `starting_groups`), where athletes split into two cohorts that start on Course A or Course B first, then swap to the other course partway through - `route_start_positions` already encodes this correctly (e.g. an athlete starting on Course A has low positions on A1-A3 and very high ones on B1-B2, and vice versa for the Course-B-first cohort). Verified live (mocked) that `computeBoulderLane()` (5.6) handles this with zero extra code, including the exact crossing-point moment when both cohorts are mid-swap - each boulder's queue naturally interleaves both cohorts in the right order since it's all driven by the same per-route position value, regardless of which "course" a boulder nominally belongs to. Also the fixture for the Course A/B tab switching (6.6) - `groupRoutesByCoursePrefix()` splits the flat `routes[]` by letter prefix, synthesizing "Course A"/"Course B" tab labels since there's no `starting_groups[].name` to read them from. |
| `stage` | 1594 | `13712` (BOULDER U15+ Weiblich Quali) | `format_identifier: "boulder_one_group_ifsc_2026"` ("IFSC: 1 group 2026") — flat `routes[]` (no `starting_groups`), i.e. the single-group sibling of `boulder_two_groups_ifsc_2026`. Verified live (mocked fill-up phase) that `computeBoulderLane()` handles it identically - the group-tabs code path never engages since `collectRouteGroups()` returns a single ungrouped set either way. |
| `stage` | 1594 | `13735` (BOULDER U11 w Finale) | `format_identifier: "boulder_finals_ifsc_2026"` ("IFSC: finals 2026 (points)") - a **parallel**, World Series-style Boulder final: for a given athlete, `route_start_positions` on boulder N+1 = position on boulder N **+ boulder count** (4 boulders here → +4 per move), so at most 2 boulders can be simultaneously "live" with different athletes. Verified live (mocked) two different boulders correctly showing two different athletes as `"climbing"` at once, and not-yet-reached boulders correctly staying empty. Also the fixture that exposed and then verified the fix for `boulderGroupFrontier()`'s "NEXT populates too early" bug (5.6) - heat-by-heat mock confirmed `NEXT` stays blank through the boulder's first 3 heats and populates on the 4th, one heat before it opens. See ARCHITECTURE.md §5.6. |
| `stage` | 1594 | `13736` (BOULDER U11 m Finale) | `format_identifier: "boulder_finals_one_by_one"` ("IFSC: Finals") - a **strictly sequential** Boulder final: for a given athlete, `route_start_positions` on boulder N+1 = position on boulder N **+ total finalist count** (8 finalists here → +8 per move), so boulder N+1 never starts until *every* finalist has gone through boulder N - only one boulder is ever "live", one athlete on it. Verified live (mocked) the full boulder-1→boulder-2 handoff, including boulder 1 correctly resolving to `finished: true`. **Before this was checked against real data, the assumption was that this format needs a different, single-shared-card UI - it doesn't; `computeBoulderLane()` already handles it via the exact same per-route queue mechanism, no new code.** See ARCHITECTURE.md §5.6. |
| `prod` | `2101` "KidsCup Hessen Bouldern + Lead Gießen" | — | Real `dav.results.info` event structure, all rounds pending as of investigation |
| `ifsc` | `1518` "World Climbing Asia Youth Series Quannan 2026" | — | Real `ifsc.results.info` event structure confirmation |
| `fasi` | `1203` "Campionato Italiano Para Climbing" | `24092` (LEAD B1 M Qualifica) | Confirmed `fasi.results.info` (Italy) runs the identical API/shape when this host was added - `d_cats[]`/`category_rounds[]`/`format_identifier` all matching byte-for-byte. |
| `usac` | `553` "Para Climbing: 2026 FA West Loop Local" | — | Confirmed `usac.results.info` (USA Climbing) identical shape when this host was added. |
| `saccas` | `995` "Bächli Bergsport Kids Climbing Cup 2026" | — | Confirmed `sac-cas.results.info` (Swiss Alpine Club) identical shape when this host was added. |
| `stage` | 1595 "Anleitung CallzoneManagement" | `13750` (LEAD Damen+ Quali) | **Two bugs reproduced here, at different times.** (1) Route with `"active"`/gap results at positions 4,5,6,7,9 but permanently-pending gaps at 1,2,3,8 (simulated no-shows) — correct "at the wall" is the position after the last confirmed one, not the first pending one. (2) Live-judging: Route 1 stayed `"active"` (never `"confirmed"`) for several athletes while Route 2's entries progressed to `"confirmed"` - proved `"active"` ≠ done, see Quirk C. This is the user's ongoing edge-case test round for this exact algorithm; keep checking it (or a fresh equivalent) whenever touching `findCurrentIndex()`/`computeLane()`. |
| `stage` | 1595 | `13782` (SPEED Damen+ Finale) | **The stage-advancement bug, reproduced.** `status: "under_appeal"`; stage "1/8" fully confirmed, stage "1/4" heat 9 already confirmed but heats 10-12 still pending — correct behavior is to show heat 10 as current, not get stuck on heat 9 or on stage "1/8". Also the source of the `"active"` ascent-status and `"under_appeal"` round-status values documented in Quirks C/D. |
| `stage` | 1595 | `13769`/`13770` (BOULDER Herren+/Damen+ Quali) | Active status, `starting_groups`, but zero results yet as of investigation — baseline "round started, nobody's climbed a given route yet" case. Also the fixture for Multimode's (6.23) initial live verification: a two-column Multimode selection with column 1 = `13769` → `13785` (Herren+ Quali → Finale) and column 2 = `13770` (Damen+ Quali) confirmed independent per-column group/route filtering and, via a mocked `isRoundFullyFinished()`, independent per-column auto-advance (only column 1's `sequenceIndex` moved when only its round was reported finished). |
| `stage` | 1595 | `13785`/`13786` (BOULDER Herren+/Damen+ Finale) | `format_identifier: "boulder_finals_one_by_one"` — a Boulder finals format not seen elsewhere, but same `routes[]` shape as qualification, so no special-casing needed. `status: "pending"`, no startlist yet as of investigation. |
| `prod` | `2069` "KidsCup Hessen Finale 2026" (Darmstadt, 2026-09-05) | 5 Speed finals, e.g. `15777` (SPEED U13 m Finale) | **The `isElimination` exact-match bug, found and confirmed live (6.31).** All five Speed finals here report `format_identifier: "speed_elimination_ifsc_2023"`, not `"_2026"` like every `dav-stage` fixture above — structurally identical `speed_elimination_stages[]`, just a different rules-year identifier, and the reason `isElimination`'s exact-match check silently made "+ Add paired entry" permanently unavailable for this whole real event. Checked again once the finals had actually concluded (all `status: "finished"`, every heat resolved, including one `dns`-decided Small Final) — didn't reproduce the separately-reported "stuck last Speed round" issue, so that one's root cause (6.32) is still not deterministically confirmed. First real, non-`dav-stage`/non-onboarding production event this table has a fixture entry for — worth returning to if a future report needs comparing against genuine external-organizer data rather than the user's own hand-edited test events. |

Event 1595 in particular is worth checking for fresh data on any future
Boulder/Speed bug report — it was purpose-built by the user as a test bed
for this app's edge cases, so it's likely to keep growing more scenarios
over time rather than being a one-off.

To simulate a state that doesn't currently exist live (e.g. a "pending round
with a published startlist", which no test fixture had at investigation
time), fetch a real active round's JSON, clone it, override the field you
need (e.g. `status: "pending"`), and call `renderBoard(mock)` directly in
the browser console — `app.js` is loaded as a plain script, so its
top-level functions are callable globals. Don't invent fixture data from
scratch; start from a real response so the shape stays accurate.

## 4. Verify in the actual browser before reporting a fix as done

Code review is not verification for this project. For every behavior change,
before saying it's fixed:
1. Start the local server (`preview_start` on the `callzone` launch config).
2. Load a real (or fixture, see §3) round that exercises the change.
3. Read the rendered output (`get_page_text` / screenshot), not just "no
   console errors" — confirm the actual displayed content is correct.
4. Do a quick regression check against an unrelated round to confirm nothing
   else broke.
5. **After EVERY change, however small, run `npm test`** (automated, no
   network needed) and report the result. It includes the **frozen logic
   regression tests** (`test/logic.test.js`, "who is where and when", see
   [Tests.md §0b](Tests.md)): they run the real `public/app.js` against small
   synthetic rounds and frozen snapshots of real rounds. **An expectation in
   them is never edited to make a change pass.** If one goes red, the code is
   wrong - fix the code - or the change really alters who the wall shows where:
   then stop and ask the owner. New tests may always be added. For anything in
   the browser part of shared sessions also walk through the relevant parts of
   [Tests.md](Tests.md).

## 5. Git and deployment

- **No global git identity is configured on this machine.** Don't run
  `git config --global ...` — that's an explicit user boundary (see the
  session's Git Safety Protocol). If a commit is needed and no identity is
  set, either ask the user to set it, or use an inline one-off override
  (`git -c user.name="..." -c user.email="..." commit ...`), which does not
  persist anything to `.git/config`.
- **This sandbox cannot `git push`.** There's no interactive terminal for
  GitHub auth here. Always hand the exact `git push` command back to the
  user to run in their own Terminal.
- **A `git push` alone does not update the live site.** Render's
  Auto-Deploy is not reliably active for this service. After any push,
  remind the user (or do it yourself if you have dashboard access) to go to
  the Render dashboard → the `callzone-management` service → **Manual
  Deploy → Deploy latest commit**. Full steps: [HOSTING.md §A](HOSTING.md).
- Only commit when the user explicitly asks, or as an established
  continuation of work they already approved this session — never commit
  proactively "to be safe".

## 6. Language conventions

- **The app's own UI** (`public/index.html`, all strings in
  `public/app.js`): **English only**, deliberately, no toggle — see
  [ARCHITECTURE.md §6.8](ARCHITECTURE.md#68-english-only-ui-no-language-switcher).
  Don't add German UI strings back, and don't build a language switcher
  without being asked — that was explicitly decided against.
- Maintenance documentation (`README.md`, `ANLEITUNG.md`, `HOSTING.md`) and
  git commit messages: **German** — this matches how the user communicates
  and who else might read these (other callzone volunteers). Note this is
  a *different* audience than the English app UI above (§6.8 explains why
  that split is intentional, not inconsistent).
- Code comments, `ARCHITECTURE.md`, this file, `CHANGELOG.md`: **English**.
- Don't mix within a file; match whichever convention that specific file
  already uses.
- Competition data itself (category/round names, athlete names) is
  pass-through from results.info and stays whatever language the organizer
  entered — never "translate" it.

## 7. Explicitly out of scope — don't build these without being asked

See [ARCHITECTURE.md §7](ARCHITECTURE.md#7-explicitly-out-of-scope-do-not-fix-without-asking)
for the full list and reasoning (a visual bracket tree, training-progress
persistence across server restarts, a language switcher, user accounts, a
real database, write access to results.info). Shared sessions with a host password (6.46) were
explicitly requested and are the one sanctioned exception to "no auth".
If a user report sounds like it needs one of these, say so and ask before
implementing rather than silently scoping it in.

## 8. Keeping docs in sync

Whenever you change behavior in `app.js` or `server.js`:
- Add a `CHANGELOG.md` entry (Unreleased section, mirror the existing entry
  style: what broke / what changed, one line, link to the relevant
  ARCHITECTURE.md section for the reasoning).
- If the change touches something ARCHITECTURE.md documents, update that
  section in the same pass — a stale architecture doc is worse than none,
  because it will be trusted.
