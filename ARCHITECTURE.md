# Architecture & Design Decisions — Callzone Management

Status: current as of the codebase in this repository. Written to be read by
humans and by AI coding assistants picking up this project later. Every
non-obvious decision below states *why*, not just *what*, so a future change
doesn't accidentally re-introduce a bug that was already fixed for a reason
that isn't visible in the diff alone.

If you are an AI assistant reading this before making a change: read
section 5 (core algorithm) and section 6 (design decisions) in full before
touching `public/app.js` or `server.js` — several things that look like bugs
at first glance are deliberate, and the reasoning is documented there.

---

## 1. What this is

A live "callzone" display for climbing competitions run on the
[results.info](https://dav.results.info) platform (DAV / IFSC). It shows,
per route/wall, who is currently climbing, who is next, and who is queued
after that — so isolation/callzone staff know who to send to the wall next.

Data comes from results.info's public JSON API, which this app polls every
3 seconds. There is no official API documentation; everything in section 4
was reverse-engineered from the live site (see method notes inline).

## 2. System overview

```
┌────────────┐   HTTP (poll every 3s)   ┌──────────────────┐   HTTPS + Referer header   ┌─────────────────┐
│  Browser   │ ───────────────────────► │  Node/Express     │ ──────────────────────────►│  results.info    │
│ (app.js)   │ ◄─────────────────────── │  server (server.js)│ ◄──────────────────────────│  public JSON API │
└────────────┘        JSON              └──────────────────┘          JSON                └─────────────────┘
```

The browser never talks to results.info directly — it can't, see 4.2. The
Node server is a thin proxy + short-TTL cache + static file host. It has no
database. It keeps exactly two kinds of in-memory state that are not
results.info data: a tiny counter for Training mode's manual position
(6.13) and the shared sessions (6.46, `sessions.js` - a published plan plus
a host password hash, so the only thing in this app that has any auth). Both
are lost on a restart, but they are real shared state; see 6.13 and 6.46 for
why these are acceptable exceptions to "stateless proxy".

## 3. File map

| File | Responsibility |
|---|---|
| `server.js` | Express server: serves `public/`, proxies `/api/event/:host/:eventId` and `/api/round/:host/:roundId` to results.info with the required `Referer` header, short in-memory cache. Also `/api/training/:host/:roundId` (GET/POST), an unrelated tiny in-memory counter for Training mode's remote control (6.13) — not a results.info proxy. |
| `public/index.html` | Static shell: setup form (Event ID / server / round dropdown) and the board (lanes + share-link box). No inline JS. |
| `public/app.js` | All client logic: fetching, polling, the at-the-wall/next/queue algorithm, rendering, URL deep-linking, localStorage persistence. Plain script (no bundler, no framework, no modules — loaded via a single `<script src="app.js">`). |
| `public/styles.css` | All styling. Dark, high-contrast, large type for at-a-glance reading on a mounted tablet. CSS custom properties for colors. |
| `package.json` | `type: module` (server.js uses ESM `import`), single dependency: `express`. `engines.node >= 18` (native `fetch` requirement). |
| `render.yaml` | Render Blueprint: one free web service, `npm install` / `npm start`, pinned `NODE_VERSION`. |
| `.gitignore` | Excludes `node_modules/`, `.DS_Store`, `.claude/` (local tooling config, not part of the app), `*.log`. |

Documentation files: `README.md` (quick start), `ANLEITUNG.md` (non-technical
end-user guide, German), `HOSTING.md` (deployment pipeline), this file
(architecture/rationale).

## 4. The results.info API

Undocumented publicly. Reverse-engineered by inspecting network requests
made by the results.info web app itself (Chrome DevTools / browser
automation) and confirmed with `curl`. Treat everything below as "true as of
investigation date", not as a stable contract — results.info could change it
without notice.

### 4.1 Hosts

| Key used in this app | Host | Purpose |
|---|---|---|
| `prod` | `https://dav.results.info` | DAV (Deutscher Alpenverein) competitions |
| `ifsc` | `https://ifsc.results.info` | IFSC / World Cup competitions |
| `fasi` | `https://fasi.results.info` | FASI (Federazione Arrampicata Sportiva Italiana, Italy) competitions |
| `usac` | `https://usac.results.info` | USA Climbing competitions |
| `saccas` | `https://sac-cas.results.info` | SAC/CAS (Swiss Alpine Club) competitions |
| `stage` | `https://dav-stage.results.info` | Staging/test environment, used for development |

All six run the identical API and identical auth mechanism (verified with
`curl` against each — see 4.2). `fasi`/`usac`/`saccas` were added on
request (the respective federations wanted the same tool DAV/IFSC already
use) — confirmed live against real events on each (not just the auth gate:
the actual `/api/v1/events/{id}` and `/api/v1/category_rounds/{id}/results`
shapes, matching byte-for-byte) before adding them, exactly the same
verification already done for the first three. Adding another
`*.results.info` tenant really is just the one-line `HOSTS` map change plus
one `<option>` this section already predicted — no other code needed
changing, confirming that prediction in practice.

### 4.2 Auth: the Referer gate

There is no API key and no login required to *read* competition data. But
every `/api/v1/...` request is rejected with `401 {"message":"Not
Authorized!"}` **unless** the request carries a `Referer` header matching
that exact host (e.g. `Referer: https://dav.results.info/` for the `prod`
host). CORS headers are wide open (`Access-Control-Allow-Origin: *`), so this
is not a CORS restriction — the server-side app logic explicitly checks the
`Referer` header, most likely as basic anti-hotlinking, not real security
(the data itself is fully public on the website).

Verified with:
```bash
curl -s -o /dev/null -w "%{http_code}\n" \
  -H "Accept: application/json" \
  "https://dav-stage.results.info/api/v1/live"                                    # 401

curl -s -o /dev/null -w "%{http_code}\n" \
  -H "Accept: application/json" -H "Referer: https://dav-stage.results.info/" \
  "https://dav-stage.results.info/api/v1/live"                                    # 200
```

**Update (2026-10): there is also an official, documented API key.**
results.info publishes an OpenAPI 3.1 spec (`/api-docs/v1/swagger.json`,
behind a login) whose `api_key` scheme is the header `x-auth-token`
(alternatively a Bearer JWT). Keys belong to a named client with a scope and
a validity window (the one issued for `stage` runs one year), and are
managed on the instance's own admin pages - so a key only exists for
instances whose admin you are. The Referer gate above is undocumented and
therefore the first thing likely to be closed; see 6.44 for how the server
uses a key when one is configured and falls back to the Referer path
otherwise.

**This is the entire reason a backend proxy exists at all** (see 6.1). A
pure static-file frontend (GitHub Pages, etc.) cannot set a custom `Referer`
on `fetch()` — browsers control that header — so it would always get 401.
`server.js`'s `refererFor(host)` sets it to the upstream host's own origin on
every outgoing request, which works because it's a server-to-server request,
not subject to browser Referer policy.

### 4.3 Endpoints this app uses

| Endpoint | Used for | Notes |
|---|---|---|
| `GET /api/v1/events/{eventId}` | Populating the round/category dropdown after "Event laden" | Returns event metadata plus `d_cats[]` (age-category × discipline), each with `category_rounds[]`. |
| `GET /api/v1/category_rounds/{categoryRoundId}/results` | The live poll (every 3s) once a round is selected | Returns the combined ranking + startlist + routes for one round. This is the endpoint `computeLane()` operates on. |

Other endpoints exist (`/api/v1/live`, `/api/v1/routes/{id}/startlist`,
`/api/v1/routes/{id}/results`, `/api/v1/starting_groups/{id}/results`,
per-athlete pages, etc.) but are not used — `category_rounds/{id}/results`
already returns everything needed (ranking + startlist + route list) in one
call, which is why it was chosen over combining the more granular endpoints.

### 4.4 Response shape — the parts that matter, and their quirks

This is the part most likely to bite a future change. Field names below are
exact.

**Event endpoint** (`/api/v1/events/{id}`): relevant field is `d_cats[]`,
each with `dcat_name` (e.g. `"BOULDER U13 m"`) and `category_rounds[]`, each
with `category_round_id`, `name` (e.g. `"Qualifikation"`, `"Finale"`), and
`status` (see below).

**Round endpoint** (`/api/v1/category_rounds/{id}/results`): top-level fields
actually used:

```jsonc
{
  "category": "U11 w",            // NOT "category_round_name" - that field does not exist
  "round": "Qualifikation",       // combine with "category" for a human title
  "discipline": "Lead",           // "Lead" | "Boulder" | "Speed"
  "status": "active",             // "pending" | "active" | "finished" — see 5.3
  "routes": [ /* … */ ],          // present for Lead/Speed and single-group Boulder rounds
  "starting_groups": [ /* … */ ], // present INSTEAD of "routes" for multi-group Boulder rounds — see below
  "ranking": [ /* … */ ],         // flat list, only athletes who have at least one route result yet
  "startlist": [ /* … */ ]        // flat list, ALL athletes, start order per route
}
```

**Quirk A — `routes` vs `starting_groups`.** Boulder qualification rounds
with a large field are often split into "Group A" / "Group B" climbing
separate boulders in parallel. For those rounds, the top-level `routes` key
is **absent entirely** (not an empty array — literally not present), and the
routes instead live nested under `starting_groups[].routes`, one sub-array
per group, each route additionally carrying `parent_name` (the group name).
`app.js`'s `collectRouteGroups(round)` normalizes both shapes into a common
`[{ groupName, routes }]` list so the rest of the rendering code doesn't
care which shape it got. **Do not assume `round.routes` always exists.**

**Quirk B — `ranking` only contains athletes who have started.** An athlete
with zero recorded results for the round is not in `ranking` at all (not
present with all-pending ascents — just absent). `computeLane()` treats
"absent from ranking" the same as an explicit `"pending"` ascent status via
`?? "pending"` — this is required, not optional.

**Quirk C — `ascents[].status` values seen, and what they actually mean:**
`"pending"` (not judged, not started), `"active"` (**a judge is live-scoring
this attempt right now — entered, but not yet confirmed**), `"confirmed"`
and `"locked"` (fully done, locked in). **Correction from an earlier
version of this doc:** `"active"` was previously assumed to mean the same
as `"confirmed"` (i.e. "already climbed"). That's wrong for the live-judging
workflow described by the user: a referee enters a result live while the
athlete is still on the wall (or just off it), which sets status `"active"`,
and only the explicit "Confirm" action moves it to `"confirmed"`. Until
confirmed, the athlete should still be treated as being at the wall — see
§5.2 for the corrected inference logic (`findCurrentIndex()`). There is no
separate `"in_progress"` status distinct from `"active"`.

**Quirk C.1 — results can be entered out of start-order, or never at all.**
An athlete's ascent can permanently stay `"pending"` (no-show, withdrawal,
an unresolved review) while athletes *after* them in start order already
have a confirmed result — judge/review workflows don't guarantee sequential
entry. See §5.2 for why the "at the wall" inference falls back to the
position *after the highest confirmed one*, not the *first not-pending*
one, when nobody currently has a live `"active"` entry.

**Quirk D — `round.status` values seen:** `"pending"`, `"active"`,
`"finished"`, and `"under_appeal"` (a round can apparently sit in this
state independently of whether its heats/ascents are done — observed on a
Speed elimination round with its 1/8 stage fully confirmed and its 1/4
stage in progress). Only `"pending"` is specifically checked by this app
(5.3); every other value is treated the same as `"active"` for rendering
purposes. `round.status` is a *round-level* field, not per-athlete and not
per-route — it's the only reliable signal for "has this round started at
all".

**Quirk E — `startlist[].route_start_positions[]`** gives each athlete's
start position *per route*, e.g. an athlete might be position 1 on Route "1"
and position 14 on Route "2". For Boulder-with-groups rounds, an athlete only
has `route_start_positions` entries for the routes belonging to their own
group — this is what makes filtering by `route.id` automatically correct
per group with no extra group-membership check needed.

**Quirk F — Speed elimination rounds are a completely different shape.**
Rounds with `format_identifier: "speed_elimination_ifsc_2026"` have **no**
`routes`, **no** `ranking`-with-`route_id`-ascents in the sense used
elsewhere, and instead expose `speed_elimination_stages[]`:

```jsonc
{
  "speed_elimination_stages": [
    {
      "stage_id": 0,
      "stage_name": "1/8",       // then "1/4", "1/2", "Small Final", "Final"
      "heats": [
        {
          "id": 18683,
          "number": 1,            // globally sequential across ALL stages (1..16 for a 16-athlete bracket)
          "athletes": [            // empty [] until this heat's pairing is known
            {
              "athlete_id": 9283, "name": "Mark Twain",  // NOTE: "Firstname Lastname", unlike ranking/startlist elsewhere ("LASTNAME Firstname")
              "firstname": "Mark", "lastname": "Twain",
              "bib": "208", "route_name": "A",           // which lane this athlete races in, for THIS heat
              "ascents": [ { "route_id": 22299, "status": "pending" /* | "confirmed" */, "time_ms": 11108, ... } ],
              "stage_result": { "winner": false, "qualified": false, "time": 11108, ... }
            }
          ]
        }
      ]
    }
  ]
}
```

Critically, **results.info computes bracket advancement itself**: as soon as
a stage is fully judged, the next stage's heats are populated with the real
winning athletes (`athletes.length` goes from `0` to `2`, ascent `status`
starts at `"pending"`). This app never computes "who advances" — it only
reads the bracket. See §5.6.

## 5. Core algorithm: "who's at the wall"

### 5.1 The problem

results.info has no single "currently climbing" flag. What it exposes, per
athlete per route, is an ascent status - `"pending"` (not judged),
`"active"` (a judge is live-scoring this attempt right now, not yet
confirmed), or `"confirmed"`/`"locked"` (fully done) - and that athlete's
fixed start position on the route (Quirk C).

### 5.2 The inference (`findCurrentIndex()` / `computeLane()` in `public/app.js`)

For one route (one physical wall/lane), walk the start order and combine two
signals:

1. **If anyone has a live (`"active"`) entry, the LATEST one in start order
   is at the wall** — *unless* it sits behind an already-confirmed frontier
   (see below). A judge can start live-scoring the next athlete before
   confirming the previous one's result, so if two athletes are
   simultaneously `"active"`, the later one in start order is the one
   actually on the wall right now.
2. **Otherwise, it's the position right after the last `"confirmed"`/`"locked"`
   entry** ("last confirmed + 1"). Anyone entirely absent from `ranking`
   (Quirk B) counts as not-confirmed here, same as an explicit `"pending"`
   status.

Concretely (`findCurrentIndex(items, isActive, isConfirmed)`): walk `ordered`
front to back once, remembering the index of the most recent item matching
each rule, then take **`Math.max(lastActive, lastConfirmed + 1)`** — not
just "prefer active whenever one exists". Then:

- `atWall = ordered[currentIndex]`, `onDeck = ordered[currentIndex + 1]`,
  `queue = ordered.slice(currentIndex + 2, currentIndex + 2 + QUEUE_MAX)` (the next 15, `SessionPlan.LANE_QUEUE`; the display shows as many as fit, at least 6, see 6.52).
- If `currentIndex >= ordered.length`, the whole route is done →
  `finished: true`, rendered as "Round finished" instead of the three cards.

**Why rule 2 is "last confirmed + 1" and not "first not-pending"** (a real
bug, fixed after a user report with reproduction data — see
`CHANGELOG.md`): results.info doesn't guarantee sequential result entry. An
athlete can stay `"pending"` forever - a no-show, a withdrawal, a review
that never gets finalized (Quirk C.1) - while athletes *after* them in
start order already have a confirmed result, e.g. positions 4-7 and 9
confirmed while 1-3 and 8 stay pending forever. "First not-pending" would
get permanently stuck showing position 1 as at the wall long after the
round had actually reached position 9. "Last confirmed + 1" instead tracks
the highest point of actual progress and correctly reports position 10 as
next up, silently leaving the permanently-pending gaps (1-3, 8) out of the
display entirely - the right behavior for a callzone tool, whose job is to
say who to send to the wall next, not to chase unresolved administrative
gaps.

**Why rule 1 exists at all, and takes priority over rule 2:** without it, an
athlete currently being live-scored (`"active"`, not yet `"confirmed"`)
would be indistinguishable from "hasn't climbed yet" under rule 2 alone,
and rule 2 would report the position *before* them as still at the wall -
one step behind reality. Checking for the latest `"active"` entry first
closes that gap directly from the live-judging signal, without waiting for
a confirm action that might lag behind the actual climb by anywhere from
seconds to minutes.

In the fully-normal case (no gaps, no live in-progress entries at poll
time) both rules reduce to the same thing as the original naive "first
pending" approach - this is a strict generalization, not a behavior change
for well-behaved data.

**Why `Math.max(lastActive, lastConfirmed + 1)` and not "active always
wins"** (a real bug, fixed after a live report — "Route 2 hängt" on an
IFSC event, reproduced as: a result gets edited *after* being confirmed —
a score correction — which briefly sets that athlete's ascent back to
`"active"` again while someone re-checks it. An earlier version of this
function let that `"active"` entry win outright, same as the normal
live-judging case, which yanked the display backward to the athlete being
corrected — even though athletes well after them in start order were
already confirmed, meaning real progress had moved on. `Math.max()` fixes
this without losing the normal case: if nothing further along is
confirmed yet, `lastConfirmed + 1` is behind (or equal to) `lastActive`, so
the active entry still wins exactly as before — this only changes the
outcome when a stray `"active"` sits *behind* an already-confirmed
frontier, which only happens for a post-hoc edit.

**This inference trusts a live `"active"` entry forever, deliberately, with
one narrow exception:** there's no timeout here, and none should be added -
an athlete can legitimately stay `"active"` for a long time (a slow climb,
a judging discussion) and cutting that off early would be worse than
waiting. The one place a timeout *does* exist is the paired sequence
entry's category-switch decision (6.12) - a materially different situation
(a stuck heat there blocks the whole callzone from moving on, not just one
card going stale), addressed with a narrowly-scoped watchdog rather than by
changing this core rule.

### 5.3 Why `round.status` is checked before the ascent-status walk

Naively applying 5.2 has a bug: **before the round has started at all**,
every athlete's status is `pending`, so `currentIndex` would resolve to `0`
and athlete #1 would be shown as "at the wall" — even though nobody has
climbed yet and they haven't been called up. Ascent status alone cannot
distinguish "nobody has started this route yet" from "athlete #1 is
mid-climb right now", because both look identical (first athlete, status
`pending`).

The fix: check `round.status === "pending"` first. If the round itself is
marked not-started, skip the ascent-status walk entirely and treat the whole
start order as not-yet-called: `atWall: null` (rendered as "—"), `onDeck:
ordered[0]` (the actual first starter), `queue: ordered.slice(1, 7)`. Once
`round.status` flips to `"active"` (which results.info does when the round
actually begins), the normal 5.2 logic takes back over.

This was a deliberate late addition (see git history) after a real report:
a round with a published start list but not yet started was showing athlete
#1 as already at the wall. **Do not remove the `round.status === "pending"`
branch** — reverting to pure ascent-status inference reintroduces that bug.

### 5.4 Queue numbering starts at 2

The rendered `<ol>` for the "upcoming" list uses `start="2"`
(`list.setAttribute("start", "2")` in `buildLane()` and again in
`renderSpeedElimination()`), not the HTML default of 1. Rationale: "next"
(onDeck) is conceptually queue position 1 — it has its own card above the
list. If the list below also started at 1, there would be two different
people (or heats) both visually labeled "1", which reads as contradictory.
Starting the list at 2 makes the numbers a continuous, unambiguous queue
position across both the onDeck card and the list. This applies uniformly,
including in the not-started-round case from 5.3 (there, `onDeck` is the
actual first starter, so the list correctly starts at the second starter).

### 5.5 Speed elimination: heat-based inference (`computeSpeedElimination()`)

Same underlying problem as 5.1 (no "currently running" field), same style of
fix, but at *heat* granularity instead of *athlete-position* granularity,
because Quirk F's data shape has no linear start order to walk.

1. Flatten `speed_elimination_stages[].heats[]` into one list, in stage
   order then heat `number` order (both already correctly ordered by the
   API — no re-sorting needed).
2. A heat is **ready** once it has 2 athletes (`athletes.length === 2`) —
   before that, results.info hasn't determined the pairing yet (still
   waiting on the previous stage).
3. A heat is **done** once it has a real recorded outcome — checked
   directly on the data (`heatIsDone()`), **not** via the ascent `status`
   field the way §5.2's qualification-round rule 2 does.
   `ascentIsAutoDecided()`/`ascentHasResult()` split `dnf` and `dns` apart
   deliberately — they behave differently under Speed climbing rules, not
   interchangeably:
   - **Either lane is `dns` (false start) OR explicitly marked "not
     started"** — either one auto-decides the whole heat: the other lane
     wins/advances as a "wildcard" *without ever getting their own ascent
     recorded at all*. Confirmed live: the wildcard-winning lane's ascent
     stays `time_ms: 0 (or null), status: "active"/"pending"` forever — no
     time, no `dnf`, no `dns` — and results.info's own official standings
     label that outcome "WILDCARD". Requiring *both* lanes to have a result
     (an earlier version of this function did) leaves a wildcard heat
     permanently stuck, since the winning lane's ascent never gets touched
     at all. "Not started" is a **third, separate outcome from `dnf`/`dns`
     entirely** — a no-show, not a false start — confirmed live: that
     ascent has `dnf: false, dns: false`, distinguishable only via
     `formatted_ascent_score === "NOT STARTED"`. `time_ms === null` alone
     is *not* a safe stand-in for this check: a completely untouched
     wildcard-*winner* ascent (the other lane in a `dns` case) can also
     have `time_ms: null` with no `formatted_ascent_score` at all, so
     checking the score text specifically is what avoids misfiring on that
     - confirmed live on the exact heat that exposed this (see the
     `13739` fixture in AGENTS.md §3).
   - **A `dnf` (fall) does NOT auto-decide the heat** — unlike a false
     start, a fall doesn't hand the other lane an automatic win; that lane
     still has to actually finish their own run and get a real recorded
     time (a first version of this fix treated `dnf` the same as `dns` and
     had this backwards — corrected after user feedback). A `dnf` ascent
     does still count as *that lane's own* result being settled (no more
     time is coming for them), so once the other lane finishes with a real
     time, the heat is done — just not before.
   - **Or both lanes have a real time** (`time_ms > 0`, neither `dnf` nor
     `dns`) — the normal case, both athletes actually climbed.
   Any of this is a deliberate divergence from 5.2's ascent-`status`
   approach, not an oversight: confirmed live against real results.info
   data (`git show` the fix commits for the reproductions) that a
   Speed-elimination heat can carry a complete, valid time for both lanes —
   with the stage explicitly closed in results.info's own admin tool — and
   still report ascent status `"active"` forever. Unlike qualification
   rounds, where `"active"` reliably resolves to `"confirmed"` (5.2), it
   apparently never does here. An earlier version of this function mirrored
   5.2 exactly (latest-`"active"`-wins, else last-`"confirmed"`-plus-one)
   and got permanently stuck on whichever heat was last touched, no matter
   how much real progress happened afterward. Reproduced on multiple rounds
   across three separate test sessions, not a one-off glitch.
4. Find `currentIndex` via `findCurrentHeatIndex(heats)`: the position
   right after the last **done** heat (scanning once, remembering the
   highest done index seen) — **not** "the first not-done heat". A heat
   that never gets a result at all (equipment failure, an unresolved
   dispute) should not permanently block heats after it from being
   recognized as current, the same "last-frontier, not first-gap"
   reasoning as §5.2's rule 2, just driven by recorded results instead of
   ascent status. Observed live on a real `under_appeal` round: stage
   "1/8" fully confirmed, stage "1/4" heat 9 already confirmed, heats 10-12
   still pending — "first not-done" would have stopped at heat 9 forever;
   the frontier approach correctly lands on heat 10.
5. If `currentIndex` is past the end of the flattened list, the whole
   bracket is done → `finished: true`, rendered as "Round finished".
   If `heats[currentIndex]` exists but isn't **ready** yet, results.info
   just hasn't populated the next stage yet (previous stage finished a
   moment ago) → a distinct "Waiting for the next stage…" message, not
   "Round finished". This is an expected, brief transition state, not an
   error.
6. Otherwise, `current = heats[currentIndex]` and its `stageName` (e.g.
   `"1/4"`) is the "current stage". **User-requested behavior (not just
   next-heat):** rather than only showing the single next heat,
   `computeSpeedElimination()` returns *every* heat from `currentIndex`
   onward whose `stageName` matches the current stage, in order — i.e. the
   full remaining heat sheet of the active round (e.g. all 4 quarterfinal
   heats in turn), not just a 1-ahead preview.

**Rendering (`renderSpeedElimination()`/`buildSpeedLane()` in
`public/app.js`) mirrors the qualification layout: one column per lane**
(`Lane A` / `Lane B`), each with its own at-the-wall/next/queue chain —
*not* a combined two-athlete "matchup" card. For each lane, `athleteForLane()`
picks that lane's athlete out of each heat in the current stage's heat
list, producing a plain ordered list of athletes exactly like
`computeLane()`'s `ordered` array for qualification routes, then reuses
`makeCard()` unchanged. A single `.group-heading`-styled "Stage: 1/4" label
sits above both lane columns (reusing the same CSS class as the Boulder
group headings, 6.6 — a stage name and a group name serve the same visual
role: a shared label for a row of lanes).

This replaced an earlier version that rendered one card per *heat* (both
lanes stacked in one card) — changed after user feedback that it didn't
match the rest of the app and was harder to scan than the familiar
per-lane column layout used everywhere else.

Detection: `renderBoard()` branches into this path whenever
`round.speed_elimination_stages` is a non-empty array, before falling back
to the qualification-style `collectRouteGroups()` path.

### 5.6 Boulder rotation formats: a per-route "not yet reached" guard (`computeBoulderLane()`)

**The physical format:** IFSC-style Boulder qualification (and some final
formats reusing the same shape — `format_identifier` values like
`boulder_two_groups_ifsc_2026`) rotates athletes through several boulders
in a staggered pipeline on a fixed timer (typically 4–5 minutes per
attempt): athlete 1 climbs boulder 1, rests one interval while athlete 2
starts boulder 1, then athlete 1 moves to boulder 2 while athlete 3 starts
boulder 1, and so on — each athlete visiting boulders 1, 2, 3, ... in
order, offset in time from everyone else. With two starting groups (6.6),
this runs identically and in parallel per group, each on its own block of
boulders — no special-casing needed there, it already works the same way
Lead's starting groups do.

**Confirmed across every qualification format_identifier variant seen so
far** — `boulder_two_groups_ifsc_2026` (nested `starting_groups`),
`boulder_one_group_ifsc_2026` (flat `routes[]`, single group), and
`boulder_one_group_ifsc_2026_two_courses` (flat `routes[]` named e.g.
`A1`/`A2`/`A3`/`B1`/`B2`, where athletes split into two cohorts starting on
Course A or B first and swap to the other partway through) — all render
correctly with zero extra code, `computeBoulderLane()` unchanged.
`route_start_positions` already encodes whichever physical shape the
rotation actually takes, including the two-courses swap: verified live
(mocked) at the exact crossing-point moment, where each boulder's queue
correctly interleaves both cohorts by position value alone, with no
awareness in the code of "courses" or "cohorts" as a concept at all — see
the `13711`/`13712` fixtures in AGENTS.md §3.

**Also confirmed for both Boulder final formats — again with zero extra
code, superseding an earlier (wrong) assumption.** Two final
`format_identifier`s were checked with real startlists:
`boulder_finals_ifsc_2026` and `boulder_finals_one_by_one`. Before seeing
real data, the working assumption was that a Boulder final needs a
different, single-shared-card rendering (only one athlete on the wall for
the whole final, unlike qualification's independent per-boulder lanes) —
that assumption turned out to be unnecessary. Both finals formats still
express themselves through the exact same `route_start_positions`
per-route-queue mechanism as qualification, just with different pacing,
readable directly off the position numbers:

- `boulder_finals_ifsc_2026`: for a given athlete, their position on
  boulder *N+1* is their position on boulder *N* plus the **boulder
  count** (e.g. 4 boulders → +4 per move). This means multiple boulders
  can be genuinely simultaneously "live" with different athletes on each
  — a parallel final, structurally identical in spirit to qualification's
  rotation. Verified live (mocked) that two boulders can correctly show
  two different athletes as `"climbing"` at the same time.
- `boulder_finals_one_by_one`: for a given athlete, their position on
  boulder *N+1* is their position on boulder *N* plus the **total number
  of finalists** (e.g. 8 finalists → +8 per move). This means boulder
  *N+1*'s positions never begin until *every* finalist has gone through
  boulder *N* — only one boulder is ever "live" at a time, and only one
  athlete on it, matching the "one by one" name. Verified live (mocked)
  the full boulder-1-to-boulder-2 handoff: boulder 1 correctly resolves to
  `finished: true` once everyone there is confirmed, boulder 2 correctly
  picks up with its own first athlete, boulders 3/4 correctly stay in the
  "not yet reached" state the whole time.

Either way, each boulder is still just an independent lane driven by its
own `route_start_positions`-ordered queue plus `computeBoulderLane()`'s
"has anyone started this route yet" guard — the gap size between an
athlete's own consecutive boulder positions is what encodes the pacing
difference, and the algorithm never needs to know or care what that gap
means. Matches the user's confirmed design choice: show all boulders as
separate cards, with only the one(s) actually in progress showing a real
climber. See the `13735`/`13736` fixtures in AGENTS.md §3.

**No interval/clock logic needed — confirmed via real data.** results.info
already encodes each boulder's correct, staggered arrival order directly:
`startlist[].route_start_positions` gives every athlete an independent
position *per boulder* (Quirk E), and — confirmed against a real
`boulder_two_groups_ifsc_2026` round — these values increment by roughly 2
per boulder for a given athlete (one climbing interval + one rest interval
per move), producing exactly the queue order the physical rotation
implies. `orderedAthletesForRoute()` (5.2) already sorts by this per-route
position, so each boulder can be treated as its own independent "lane"
with its own queue — same mechanism Lead already uses for its own routes,
no rotation-schedule math needed in this app at all. This also means the
app doesn't need to track wall-clock time or interval length — it reacts
purely to recorded results, so it self-corrects if the real pace deviates
from the nominal schedule (a delay, a dispute), consistent with the
"always re-derive from live data" property the rest of the app already
has.

**The gap this alone doesn't cover, and why (a real bug, found and fixed
during this rotation-format investigation, before it ever shipped —
reproduced with mocked data, not a live report):** `computeLane()`'s
`round.status === "pending"` guard (5.3) only catches "the round as a
whole hasn't started". For a staggered rotation, the round is already
`"active"` as soon as boulder 1 has climbers — but boulder 2 can go
completely untouched by anyone for several intervals after that, and
`round.status` can't tell the difference. Reproduced live with a mocked
fresh-start scenario (only boulder 1 has real progress, boulders 2–5
completely untouched): `computeLane()`'s ordinary "nobody active or
confirmed → position 0" fallback fired independently on *every* boulder,
each picking whoever is first in *that* boulder's own queue — including
the same athlete showing as `"climbing"` on two different boulders
simultaneously, and boulders 3/4/5 each showing a "current climber" who
hadn't actually started there at all.

**Fix, scoped to Boulder only:** `computeBoulderLane(round, route)` —
checks whether *anyone* in that route's own ordered queue has gone
`"active"` or been confirmed there yet. If nobody has, `atWall` stays
`null` (blank `CLIMBING`, exactly like a not-yet-started round) and
`queue` keeps the upcoming order visible in the waiting list below — but
`onDeck` (the prominent "NEXT" card) needs one more signal before it's
allowed to show a name: the candidate (the boulder's own first-in-queue
athlete) must be genuinely one rotation away from starting here, not
several rotations out. This took **five** iterations to land on, each
driven by live feedback, not a guess:

1. The *first* version filled `onDeck` with the boulder's first-in-queue
   athlete unconditionally (same as `queue[0]`) while `atWall` stayed
   blank — technically accurate, but reported live as misleading: reads as
   "you're up next" even when that athlete is several rotations away (the
   last boulder of a 5-boulder round showed its very first occupant as
   `"NEXT"` from the moment the round opened).
2. The *second* version blanked `onDeck` **and** emptied `queue`
   entirely — reported live as having gone too far the other way: staff
   want to see who's coming up overall, just without the false-urgency
   framing the `"NEXT"` card specifically carries.
3. The *third* version restored `queue` but left `onDeck` unconditionally
   blank — reported live as still missing something: an athlete who has
   *actually* just finished their previous boulder and is now resting,
   genuinely one rotation from starting here, should surface as `"NEXT"`
   rather than jump straight from "a name in the waiting list" to
   `"CLIMBING"` with no step in between.
4. The *fourth* version introduced a readiness check: the candidate must
   be confirmed on every OTHER route where their own position is lower
   than their position here (checked athlete-first, walking the
   candidate's own position-ordered ascent list — not by boulder name/order
   like "is boulder N−1 done", since the "2 Courses" format (6.6) has no
   single well-defined "previous boulder" to name for a course's first
   stop). Verified via a full rotation simulation (round `13712`,
   gap-of-2 pattern): boulder 4 shows `CLIMBING —`, `NEXT —` through heat
   5, `NEXT` populates at heat 6, `CLIMBING` follows at heat 7 — correct
   for this format, but reported live as **wrong for a World Series-style
   final** (gap = boulder count, at most 2 boulders live at once, see the
   "physical formats" note further down): a candidate who'd only ever
   climb ONE boulder before this one (the norm for that format) got
   confirmed on it almost immediately, well before the boulder they're
   headed to next has any real reason to be open yet — `"NEXT"` showed
   several heats too early, because this check only looked at the
   candidate's *own* prior obligations, not at whether the *route itself*
   had genuinely made room yet (other athletes still working through the
   current boulder's remaining capacity).
5. **Current version — `boulderGroupFrontier(round, route)`:** replaces
   the athlete-centric check with one based on real recorded progress.
   Confirmed against real `route_start_positions` data (fixtures `13712`,
   `13735`, `13709`/`13711` in AGENTS.md §3) that position values are a
   literal shared "heat slot" number *within one route group* — not a
   per-route-independent rank — so the same position value can appear on
   two different routes in the same group for two different athletes,
   meaning those two ascents genuinely happen at the same moment. This
   lets readiness be computed from the group's actual furthest-progressed
   position (the highest position with a real active/confirmed ascent,
   anywhere in the same group) instead of the candidate's own routes
   alone: the candidate is ready once that frontier reaches one position
   before their own position here. Scoped to the route's own group (via
   `collectRouteGroups()`, 6.6), not the whole round — confirmed against
   real data (fixture `13709`, `starting_groups`) that Group A and Group B
   each have their own independent position numbering starting at 1, not
   a shared round-wide clock; a round-wide frontier would let a
   faster-judged group's high position values falsely mark a slower
   group's candidate "ready" early. Re-verified round `13712`'s gap-of-2
   result is unchanged (`NEXT` at heat 6, `CLIMBING` at heat 7) and newly
   verified the World Series case is now correct (fixture `13735`, gap =
   boulder count): `NEXT` stays blank through heats 1–3, populates at heat
   4 — one heat before the boulder actually opens — and `CLIMBING` follows
   at heat 5. Also verified the group-scoping itself: with Course A (13711)
   fully confirmed and Course B completely untouched, Course B's routes
   still correctly show blank `CLIMBING`/`NEXT` — Course A's progress does
   not leak across the group boundary.

This also naturally subsumes `round.status === "pending"` (if the round
hasn't started, trivially nobody's touched any route either), so no
separate check for that is needed.

**Once the route has real activity, it no longer falls through to
`computeLane()` at all — Boulder has its own "already reached" frontier
rule, a fourth iteration on top of the three above.** This was originally a
straight `return computeLane(round, route);` (verified byte-identical to
calling it directly, for every already-progressed boulder in the hand-edited
test-stage data available at the time). Real, currently-being-judged data
(event `1593`, round `13840`, live on-site) showed that assumption doesn't
hold: `computeLane()`'s rule (5.2 — the athlete after the last *confirmed*
one is always shown as `"climbing"`) assumes the next athlete starts
climbing the instant the previous one is confirmed. For Boulder, confirmed
live judging shows a real gap — an ascent goes `pending` → `active` (the
judge genuinely starts recording a try — a try-counter increment with an
updated timestamp; simply navigating to the athlete's screen does **not**
trigger this) → `confirmed` (Edit/save, instantaneous, no separate
"advanced to next athlete" signal exists in the API at all). For however
long the next athlete hasn't started a try yet, `computeLane()` would show
them as `"climbing"` before they've done anything — reported live as wrong:
the *previous* (last confirmed) athlete should keep showing as `"climbing"`
until the *next* one is genuinely `"active"`, not the instant they're
next in line. `"NEXT"` already correctly names who that will be, one
position ahead, via the existing `onDeck` field.

`computeBoulderLane()` now computes this frontier itself instead of
delegating: track `lastActive` and `lastConfirmed` indices in the route's
own ordered queue. If some entry is `"active"` **and** sits after the last
confirmed one, that's the new frontier (`atWall`) — normal forward
progress. If nothing is active, the frontier sticks at `lastConfirmed`
(the previous athlete keeps showing) unless that's the very last athlete in
the queue, in which case the route is genuinely `finished`. The "after the
last confirmed one" condition is deliberate — the exact same post-hoc-edit
protection `findCurrentIndex()` already has for Lead (5.2, `Math.max(lastActive,
lastConfirmed + 1)`): a judge reopening an *earlier* athlete's score to
correct it (setting their ascent back to `"active"`) must not pull the
display backward past someone already confirmed further along. Verified
live and via a controlled mocked simulation (round `13712`, real athlete
IDs, real `route_start_positions` order) against all three cases: sticks on
the previous athlete until the next genuinely goes active; a reopened
earlier entry does not pull the frontier backward; the last athlete
confirmed with nobody active after them correctly resolves to `"Round
finished"`. Also re-verified against real live data on event `1593`,
matching the same behavior end-to-end (LORENTZ Hendrik stayed `"climbing"`
on boulder 2 until MELVILLE Herman's ascent genuinely went `"active"`, at
which point the display correctly flipped).

`buildLane()` dispatches on `round.discipline === "Boulder"` — a
discipline check, not a format-identifier check, so it covers qualification,
the two-group format, and any future Boulder final format reusing the same
`routes`/`starting_groups` shape, while leaving Lead and Speed
qualification (which share the exact same `buildLane()`/`computeLane()`
call path) **provably untouched**: verified live that `computeBoulderLane()`
is never even invoked when rendering a Lead or Speed-qualification round.
This was a deliberate constraint, not an afterthought — Lead and Speed
were explicitly frozen ("fertig, dürfen nicht mehr verändert werden")
before this investigation started, so the fix could not risk touching
`computeLane()` itself, even though the same guard would arguably also be
a correct generalization for Lead's own routes (e.g. a hypothetical
offset-start multi-route Lead format). That's deliberately out of scope
here — revisit only if Lead is explicitly reopened.

**Resolved — confirmed against a real, currently-live-judged Boulder
round (event `1593`, round `13840`, on-site judging, not the hand-edited
`dav-stage` test data):** Boulder ascent `status` reliably reaches
`"confirmed"` the same way Lead's does — no Speed-elimination-style
stuck state (5.5) observed. The real transition sequence is `pending` →
`active` → `confirmed`, and specifically: `"active"` is set only by a
genuine try-counter increment (the judge actually starts recording a try),
**not** by the judge merely navigating to that athlete's screen — confirmed
by live step-by-step testing (navigate only → no change; start a try →
`status: "active"` with `top_tries` incremented and an updated timestamp).
There is no separate API signal for "judge moved to the next athlete" —
`"confirmed"` happens the instant Edit/save is pressed. This directly
informed the sticky-frontier "already reached" logic above.

**Open questions — not yet verified, worth re-checking against a real live
event before fully trusting this for a real competition:**
- **`boulder_finals_one_by_one`'s actual ascent field shape is unverified
  against real populated data.** Unlike every other format checked here,
  this one round had no `points_per_boulder_settings` in its round-level
  data at all, suggesting a different (non-points) scoring mechanism - but
  every test against it used a hand-built mock `ranking` array with
  `status`/`top`/`zone`/`points` fields copied from the other formats,
  never a real ascent object actually returned by results.info for this
  specific format. Re-verify field names/shape the first time this format
  has real recorded results (per AGENTS.md §2 - never trust an assumed
  shape over real data).
- **Sequence mode's auto-advance has not been live-tested with a Boulder
  round in the list.** `isRoundFullyFinished()` still calls plain
  `computeLane()` directly rather than `computeBoulderLane()` - reasoned to
  be safe (in every code path `computeBoulderLane()`'s `finished` value is
  identical to what `computeLane()` alone already returns, so the two are
  provably interchangeable for this one field), but that reasoning has not
  been exercised end-to-end via an actual Sequence-mode run with a Boulder
  entry in it.

### 5.7 Speed qualification: a shared cross-lane index (`speedQualificationSharedIndex()`)

**Problem this solves:** Speed qualification has 2 lanes/routes (`"A"`/`"B"`),
and every athlete climbs *both* — but not independently. Confirmed live
against real `route_start_positions` data (fixture `13719` in AGENTS.md §3):
position N on Lane A and position N on Lane B are two *different* athletes
racing **simultaneously**, e.g. position 1 = CURIE (A) vs. BECQUEREL (B),
position 2 = MICHELSON (A) vs. BOLTZMANN (B). This is the exact same "heat"
concept Speed *finals* get explicitly from results.info via
`speed_elimination_stages[].heats[]` (5.5, Quirk F) — qualification just
never exposes it as such; it has to be inferred from the two lanes' position
numbers lining up.

Before this fix, qualification's two lanes were rendered via two fully
independent `computeLane()` calls — byte-identical to how Lead's two routes
are rendered, since nothing in the data shape forced them apart. Reported
live, with a screenshot: whichever lane's judge confirmed results faster
raced ahead of the other, so the two "CLIMBING" cards stopped corresponding
to the same real-world heat — Lane A showing the *next* pairing while Lane B
still showed the *previous* one.

**The fix:** derive one shared index across both lanes instead of two
independent ones — `speedQualificationSharedIndex(round)` computes each
lane's own index via the *existing, unchanged* `findCurrentIndex()` (same
`Math.max(lastActive, lastConfirmed + 1)` rule as 5.2), then takes
`Math.min()` across all of `round.routes`. Whichever lane is behind caps the
shared view, so the ahead lane can never drag the display forward on its
own — the exact same "whichever side is behind caps the shared view"
principle already used for paired sequence entries' shared stage cursor
(`earlierStageName()`, 6.12), just at position-index granularity instead of
stage-name granularity, and reusing each lane's own already-correct
per-lane logic rather than duplicating it. `computeSpeedQualificationLane()`
then builds each lane's `atWall`/`onDeck`/`queue` by indexing into that
lane's own ordered athlete list at the shared index, instead of its own
independent one. Recomputed fresh on every call (no persisted cursor) for
the same reason 6.12's shared stage is — a judge correcting an earlier
result self-corrects the shared index automatically on the next poll.

**Gating:** `buildLane()` branches on `round.discipline === "Speed"` — safe
as an unqualified discipline check (unlike Boulder's, which needs to
positively identify several format shapes) because `renderBoard()` already
routes any round with `speed_elimination_stages` to `renderSpeedElimination()`
*before* `buildLane()` is ever called (line ~2326) — so by the time
`buildLane()` runs, `discipline === "Speed"` can only mean qualification.
Lead is completely unaffected (still hits the plain `computeLane()` branch).

**Accepted trade-off, discussed with the user before implementing:** unlike
before, a lane that stops receiving results entirely (not just briefly
behind, but genuinely stuck — e.g. a judge stops confirming) now also caps
the *other*, otherwise-progressing lane's display, since the shared index is
a `Math.min()` of both. This is mitigated by `findCurrentIndex()`'s existing
"last confirmed + 1, not first pending" tolerance (a lane that resumes
confirming later catches back up on its own, the same gap-tolerance Lead
already relies on) — but a lane that never resumes at all will freeze the
shared view indefinitely, with no automatic timeout, mirroring the same
manual-only philosophy already established for paired sequence entries'
"Switch category now" (6.12) and "Skip to next" (6.32). Accepted explicitly:
the user's judges are trusted to review results promptly, and the finals
side of this exact problem was already solved the same way with no reported
issues.

**Why `isRoundFullyFinished()` needed no change:** it still calls plain
`computeLane(round, r).finished` per route (same as it already does for
Boulder, see 5.6's "open questions" note above) — provably equivalent for
this one field, since both lanes always have the same athlete count (every
athlete climbs both), so "both lanes' *independent* indices have reached the
end" (what `isRoundFullyFinished()` checks) and "the *shared* (`Math.min()`)
index has reached the end" are the same condition by construction.

Verified live: mocked a real qualification round (`13719`) with Lane A
confirmed through position 8 and Lane B only through position 3 — before the
fix this showed Lane A at position 9 and Lane B at position 4 (mismatched
pairing); after the fix both lanes correctly show position 4 (`Math.min(8,
3) = 3`, 0-indexed), matching each other and the real startlist pairing.
Regression-checked against the same round fully confirmed (`finished` on
both lanes), the same round with `status: "pending"` (blank `CLIMBING`,
correct first-in-queue `NEXT` per lane), and an unrelated Lead round
(`13682`, unaffected, still via plain `computeLane()`).

## 6. Design decisions

### 6.1 Local Node server instead of a static frontend

**Decision:** a small Express server proxies results.info, rather than the
browser calling results.info directly from a static site (GitHub Pages,
etc.).

**Why:** the Referer gate (4.2) makes a pure static frontend impossible —
browsers won't let JS set an arbitrary `Referer`, so every request from a
statically-hosted page would get 401. A server-side proxy that sets the
correct `Referer` per outgoing request is the only way around this without
depending on results.info changing their access policy.

### 6.2 Server-side caching (20s events / 3s rounds), capped at 200 entries

**Why cache at all:** multiple devices (laptop + several tablets, each
possibly polling a different round) hit this server independently. Without
a shared cache, N tablets polling every 3s would each independently hit
results.info every 3s — this server's cache means results.info only sees
one upstream request per unique event/round per TTL window, regardless of
how many tablets are watching.

**Why 20s for events vs 3s for rounds:** event/round *structure* (which
categories exist, round names) changes rarely — 20s staleness there is
invisible to users. Live results need to feel real-time for a callzone
display, so rounds get a much shorter TTL, chosen to match the client's own
3s poll interval (no point caching shorter than clients poll).

**Why capped at 200 entries:** the server is designed to be left running
across a full competition day (or, in the hosted case, indefinitely). Without
a cap, the in-memory `Map` would grow by one entry per unique event/round ID
ever queried, unbounded. 200 is comfortably above what a single competition
day across several tablets would touch; oldest entries are evicted first
(`Map` preserves insertion order).

### 6.3 Vanilla JS, no framework, no build step

**Why:** the app is small (one screen, a handful of DOM updates driven by
polling). A framework or bundler would add a build step, which adds friction
for a project meant to be run with nothing but `npm install && npm start`,
and adds nothing this app's complexity actually needs. `public/app.js` is
loaded directly via `<script src="app.js">` (not `type="module"`), so all
its top-level `function` declarations are plain globals — this was
deliberately relied on for debugging (functions like `renderBoard` and
`computeLane` are callable directly from the browser console/devtools
without any build tooling).

### 6.4 URL query params + localStorage, in that precedence order

**Problem this solves:** multiple tablets, each meant to always show one
fixed category (and, for Boulder, one fixed starting group — see 6.6),
without re-selecting it from a dropdown after every reload (power loss,
Safari tab reload, etc.).

**Decision:** on load, `readUrlSelection()` (URL `?host=&event=&round=&group=`)
takes precedence over `loadSelection()` (last manually-picked selection,
`localStorage`). A "Link for this tablet" box on the board shows the exact
URL for the currently-watched round (and group, if applicable), meant to be
bookmarked/added to the home screen on that specific tablet.

**Why this order and not the reverse:** URL params represent an explicit,
durable assignment ("this physical tablet always shows Boulder U11 Group A")
that should survive even if someone else used that same browser to look at
a different round manually in between — a bookmark should be trustworthy.
localStorage alone would get silently overwritten by the last manual
selection on that device, which defeats the "each tablet has its permanent
category" use case this feature exists for.

### 6.5 Naming: "Route" (or "Lane" for Speed), not "Wand"/"Bahn"

Earlier revision used German "Wand 1" / "Wand 2" as the per-lane label.
Changed to "Route 1" / "Route 2" after user feedback — "Wand" (wall) is
ambiguous when a single physical wall hosts multiple named routes, whereas
the athlete currently climbing is still described as being "at the wall" in
the card label, which is a different, correct use of the word (a
description of the athlete's location, not a lane identifier). Speed lanes
use the term "Lane" (was "Bahn" before the English-only pass, 6.8), the
climbing-specific term for side-by-side speed lanes. Boulder later got its
own term, "Boulder 1" / "Boulder 2" instead of "Route 1" / "Route 2" - added
once the route tabs (6.22) made the label show up twice on screen at once
(lane heading + its own tab), where "Route" reads noticeably less natural
for Boulder than it does for Lead. All three share one function,
`laneLabelPrefixFor(round)`, used by every place that builds a lane/route
heading or tab label so the three terms can't drift out of sync with each
other.

### 6.6 Boulder starting-group tabs, default to one group at a time

**Problem:** a Boulder round split into starting groups (Quirk A) renders
one `.lanes-grid` per group — for a 2-group × 5-boulder round that's 10
lane tiles at once, which doesn't fit a tablet screen without heavy
scrolling, defeating the "glance at it" purpose of a callzone board.

**Decision:** when a round has ≥2 named groups, `renderBoard()` shows a
row of tab buttons (one per group name, taken verbatim from
`starting_groups[].name` — already "Group A"/"Group B" from the API, no
translation needed) and renders **only** the selected group's lanes.
Default is the first group unless the URL/saved selection already names a
valid group for this round. Switching tabs re-renders instantly from
`lastRoundData` (the last poll response, cached in a module-level variable)
rather than waiting for the next 3s poll, and updates both the saved
selection and the share-link box — so mid-session switching immediately
becomes the new bookmarkable state.

**Why tabs instead of always showing both:** the two groups climb in
parallel in reality, so hiding one isn't a data-completeness compromise —
it's a per-tablet display choice, consistent with 6.4's "one tablet, one
thing to watch" model. A tablet physically stationed at Group A's boulders
doesn't need Group B's lanes taking up its screen; the tab (or a
group-scoped bookmark link) lets it show only what's relevant to it, while
a different tablet can be scoped to Group B.

**Extended to Boulder's "2 Courses" format, which has no
`starting_groups` at all to read a group name from.** Requested by the
user once the format was confirmed working (5.6) but noted as missing
this exact tab behavior. `format_identifier:
"boulder_one_group_ifsc_2026_two_courses"` puts its course split entirely
in route *naming* (`A1`/`A2`/`A3`/`B1`/`B2`, no `starting_groups`
wrapper) — `groupRoutesByCoursePrefix()` detects this structurally (every
route name is a letter prefix plus digits, at least two distinct
prefixes) rather than hardcoding that one format_identifier string, so a
future "3 courses" variant using the same naming convention would pick
this up automatically too. Synthesizes the tab label itself as
`"Course A"`/`"Course B"` (from the letter prefix, English to match the
rest of the UI, 6.8) since results.info supplies no group name for this
shape the way `starting_groups[].name` already does for the nested case.
Scoped to `round.discipline === "Boulder"` inside `collectRouteGroups()`
— Lead and Speed qualification share that exact function and must stay
unaffected (frozen); verified live that neither's route naming
(plain numbers for Lead, single letters with no digit suffix for Speed)
would even match the detection pattern regardless, but the discipline
check is the actual guarantee, not incidental naming luck. Everything
downstream (tab rendering, `currentSelection.group` persistence, the
`&group=` share-link param) needed zero changes — it already only cared
about *how many* named groups came back from `collectRouteGroups()`, not
where the names came from.

### 6.7 Kiosk mode: Fullscreen + Wake Lock behind one button

**Problem:** the whole point of this app is to run unattended on a tablet
mounted at the venue — but by default, Safari shows its chrome (address
bar, tab strip) and iPadOS will dim/lock the screen after a few minutes of
no touch input, both undesirable for a wall-mounted display.

**Decision:** one "Fullscreen + Always On" button (`el.kioskBtn`) triggers
both browser APIs together, since they're always wanted together for this
use case: `document.documentElement.requestFullscreen()` and
`navigator.wakeLock.request("screen")`. Both are wrapped in `try`/`catch`
independently — a browser without Wake Lock support (or a fullscreen
request denied for some reason) should still get the other one rather than
the whole action silently failing.

**Wake Lock re-acquisition — two separate triggers, not one:**

1. Per spec, the Screen Wake Lock is automatically released when the tab is
   backgrounded (`visibilitychange` to `"hidden"`) — e.g. if the tablet's
   screen was manually turned off and back on. A `visibilitychange`
   listener re-requests the lock once the page is visible again, but only
   while still in fullscreen (treated as a proxy for "still in kiosk mode"
   — exiting fullscreen also drops the wake lock via the `fullscreenchange`
   listener, so both stay in sync through one user action).
2. **The sentinel's own `"release"` event** (a real bug, fixed after a live
   report: on an iPad running in Safari Private Browsing, Always On stopped
   holding the screen awake after about 10 minutes — while the tab stayed
   visible and fullscreen the whole time, which the `visibilitychange`
   listener above never covers, since the tab was never backgrounded).
   Private Browsing is known to apply stricter background/power policies
   than a normal tab, so the browser can revoke the lock silently, for
   reasons outside this app's control. The spec-correct way to catch that
   is listening for the sentinel's own `"release"` event, which fires
   whenever the lock is let go for *any* reason, not just an explicit
   `release()` call — `requestWakeLock()` does this and immediately
   re-requests, guarded by the same "still visible and fullscreen" check
   (so a deliberate exit, which releases the lock on purpose, doesn't
   trigger an unwanted re-acquire loop — verified live with a mocked
   sentinel: releasing while still fullscreen re-requests, releasing after
   fullscreen has already been exited does not). This is best-effort — if
   the browser keeps revoking it (a hard policy Private Browsing enforces
   that a page genuinely cannot override), each release triggers one more
   retry rather than a tight loop, since the event only fires once per
   acquisition. **Private Browsing itself is not something this app can
   detect or work around further** — if retries alone don't hold up over a
   full competition day, the recommendation is to not run the kiosk tablet
   in Private/Incognito mode at all, not a code fix.

**Also hides the share-link row while in fullscreen:** the `fullscreenchange`
listener additionally toggles `el.shareRow.hidden`. Rationale: the "Link for
this tablet" box (6.4) is only useful *before* mounting a tablet, to set up
its bookmark — once running unattended at the venue, a visible, selectable
URL is pure clutter (and arguably not something you want casually copyable
off a public-facing screen). Tied to `fullscreenchange` rather than the
button's own click handler so it also reacts correctly if fullscreen is
exited some other way (Esc key, swipe-down on iPadOS), not just via the
kiosk button.

**Also hides the "switch round" button (`el.backBtn`) while in fullscreen,**
the same way and for the same clutter reasons as the share-link row above -
rarely tapped mid-event, and already reachable by exiting fullscreen first.
Deliberately **not** extended to the group tabs, route tabs (6.22), or the
Boulder-format toggle - unlike "switch round" (leaving the current
round/sequence entirely), those are operational controls someone may
legitimately want to use *while* the tablet keeps running in kiosk mode
(e.g. narrowing to one boulder, or correcting the Intervall/World Series
choice, without dropping fullscreen to do it).

**Known constraint:** the Screen Wake Lock API requires iPadOS/Safari 16.4+;
older iPads will get fullscreen but not the always-on behavior. Not
detected/warned about explicitly — the button just won't keep the screen
awake on those devices. Verify on the actual hardware being used before
relying on it for a competition day.

**Also hides the Training "link to control from another device" row (6.11)
while in fullscreen, but only for the tablet where it's actually
relevant** — reported live: unlike the plain "Link for this tablet" row
(clutter, but low stakes if seen), the Training control link is a genuine
access-control concern once a wall tablet is running unattended: it grants
control over advancing the training session with no login at all (6.11's
whole design), and now also carries a scannable QR code (6.18) - anyone
near the tablet who shouldn't have that control could otherwise scan it
straight off the fullscreen wall display. `el.controlShareRow.hidden` is
forced `true` on entering fullscreen (same trigger, same reasoning as
`el.shareRow` above), but on exiting fullscreen it's only restored to
visible if `currentSelection.kind === "training" && !currentSelection.control`
— i.e. this tablet is genuinely the training wall-display side. Unlike
`el.shareRow` (which is relevant in every mode this app has, so an
unconditional toggle is correct for it), `el.controlShareRow` starts
`hidden` by default and is normally shown only from inside
`startTrainingSession()`'s non-control branch — an unconditional toggle
here would incorrectly reveal it on exiting fullscreen from a completely
unrelated mode (regular watch/sequence) where it was never meant to be
visible at all. Verified live: entering/exiting fullscreen on a training
wall-display session correctly hides/restores it; the same sequence on a
plain watch-mode board leaves it hidden throughout, never incorrectly
revealed.

### 6.8 English-only UI, no language switcher

**Decision:** every app-owned UI string (buttons, labels, error messages —
`public/index.html` and the strings in `public/app.js`) is English, full
stop — no `{de: …, en: …}` dictionary, no language toggle. This was an
explicit user choice, not a default: an earlier version had German UI text,
and it was replaced outright rather than made switchable, because this app
is also used at international (IFSC) events where English is the shared
language and a German-speaking operator can read English UI chrome fine
either way — the reverse (non-German-speaking staff facing German buttons)
was the actual problem being solved.

**What stays non-English:** competition data itself (category/round/athlete
names, e.g. `round.category`/`round.round` — see 4.4) is pass-through from
results.info and reflects whatever language the organizer entered it in;
the app does not and cannot translate that. Maintenance documentation
(`README.md`, `ANLEITUNG.md`, `HOSTING.md`) intentionally stays German —
see `AGENTS.md` §6 for the full convention — because that audience (the
person running the app) is different from the audience of the on-screen UI
(international athletes/officials at the venue).

### 6.9 "Climbing" instead of "at the wall" as the card label

The at-the-wall card's label text was changed from "at the wall" to
"climbing" per user preference (shorter, reads better at a glance). Purely
a label string change (`makeCard("climbing", …)` in `buildLane()` and
`buildSpeedLane()`) — the CSS class stays `card--at-wall` and the internal
field name stays `atWall` throughout the code, since renaming those would
be pure churn with no user-visible benefit. Prose in this document and code
comments may still say "at the wall" when describing the *concept* rather
than quoting the UI label.

### 6.10 Sequence mode: an ordered playlist of rounds, auto-advancing

**Problem this solves:** a tablet at the Speed wall, say, needs to show
Qualification Men, then Qualification Women, then Final Men, then Final
Women, in order, over the course of an event — without someone manually
clicking "switch round" every time one class wraps up.

**Decision:** the setup screen's "Sequence" mode (6.11) builds up a
reorderable list (native HTML5 drag-and-drop, no library) via "+ Add
round"/"+ Add paired entry" (6.12); "Show sequence" starts watching the
whole ordered list. Internally, `currentSelection.sequence` is *always* an
array — a single "Show" click (Single round mode) is just an array of
length 1 — so there's one code path for both, not two parallel ones. Each
entry is `{ type: "round", id }` or `{ type: "paired", a, b }` (6.12); this
section covers the `"round"` case, which behaves exactly as originally
built regardless of how it got added.

**Every entry in the list is its own live `<select>`, not a static label
added via a separate shared dropdown+button** - redesigned to match
Multimode's per-column sequence builder (6.23) after the original
shared-dropdown version turned out to have the exact same usability bug
Multimode's first version had: "+ Add" appended whatever the one shared
dropdown currently showed, so clicking it without first changing the
dropdown just duplicated the entry already there. `renderSequenceBuilder()`
now renders one `<li>` per `sequenceBuilder` entry with its own `<select>`
(a plain round) or two side-by-side `<select>`s (a paired entry, 6.12,
separated by a small "↔"), each live-updating that entry via its own
`change` handler - no confirm click for any entry, matching the philosophy
Multimode's per-column rows use. Every row's own options exclude whichever
round every *other* row/side in the list is already using (`usedInSequenceBuilder()`,
shared by the row-rendering and the "+ Add round"/"+ Add paired entry"
handlers' auto-seed defaults) - a round repeating later in the same
sequence would never be reached anyway (the catch-up loop above only ever
moves forward), so re-offering it is never useful. Drag-reorder is kept
(unlike Multimode's per-column rows, which don't support it) - order
genuinely matters here and always has, whereas a Multimode column's steps
were always meant to be added in play order to begin with.

**The shared "Category / round" picker (`#roundSelect`/`#categoryRow`) is
no longer used by Sequence mode at all** - like Multimode, it now picks its
rounds entirely within its own section. "+ Add round"/"+ Add paired entry"
disable themselves once nothing valid remains to add (every round already
used, or fewer than two unused Speed elimination rounds for pairing) rather
than silently doing nothing - the same lesson Multimode's very first "Show
Multimode" bug taught. "Show sequence" with an empty list now shows an
explicit error instead of doing nothing, for the same reason.

**Auto-advance mechanism (`pollCurrent()`):** each poll checks
`isRoundFullyFinished()` on the round currently being shown (every
lane/group/heat done, not just the one visible group tab happens to be
on). If finished and the sequence has a next entry, it fetches and renders
that next round **immediately**, in a loop, rather than waiting for the
next 3s timer tick — so a tablet that reloads mid-event (or loads a
sequence where the first few rounds already finished before it was even
opened) catches up through all of them in one go and lands on the actually
current class right away, instead of idling ~3s per already-finished round.
Trade-off accepted: a round that finishes *while being actively watched*
switches away immediately too, with no pause to let viewers see the final
state — simpler to implement correctly than a "was this round watched
before it finished vs. already-finished on load" distinction, and revisit
only if the abruptness turns out to matter in practice.

**Why `sequenceIndex` isn't persisted, only `sequence` is:** the share
link/`localStorage` capture the *configured sequence* (`?rounds=id1,id2,id3`,
back-compat `?round=id` for a single round — see `readUrlSelection()`), not
which entry is currently showing. On every load, `sequenceIndex` restarts
at 0 and the catch-up behavior above immediately fast-forwards to the right
entry. This avoids a second piece of persisted state that could drift out
of sync with reality (e.g. a round finishing between sessions) — the
catch-up logic is the single source of truth for "where are we in the
sequence" and re-derives it from live data every time, rather than trusting
a stored index that could be stale.

**Why round-level finished-ness ignores the selected group tab:** a Boulder
round with Group A/B (6.6) isn't "done" for sequence-advancement purposes
just because whichever group tab a given tablet happens to have selected
finished first — `isRoundFullyFinished()` deliberately checks every group's
every route via `collectRouteGroups()`, independent of `currentSelection.group`.

### 6.11 Setup-screen modes instead of independent checkboxes

**Problem this solves:** the setup screen grew several optional behaviors
over time (sequence-building, training, interleaving) and an early version
exposed them as a scatter of checkboxes next to the round dropdown ("Match
finals", "Training mode"). Live-tested and reported back as "semigut" —
workable, but genuinely confusing which checkbox went with which dropdown,
especially under the time pressure of running a callzone.

**Decision:** a `#modeTabs` row (`setMode()` in `public/app.js`) replaces
the checkboxes with mutually-exclusive, explicit modes: **Single round**,
**Sequence**, **Training**, and later **Multimode** (6.23). Each mode
shows only the controls that apply to it (`el.watchRound` for Single
round, `el.startTraining` for Training, `#sequenceRow` - including its own
"+ Add round"/"+ Add paired entry", the latter only with 2+ elimination
rounds available - for Sequence, `#multiSetup` for Multimode). Nothing is
inferred from a checkbox's state; the visible controls *are* the current
mode. The shared "Category / round" picker (`#categoryRow`/`#roundSelect`)
is hidden entirely for Sequence and Multimode, which each pick their own
round(s) within their own section - only Single round and Training still
use it.

### 6.12 Paired sequence entries (interleaving Speed finals between categories)

**Problem this solves:** a Speed event schedule commonly doesn't run one
category's whole final bracket before starting the next — it interleaves
by *stage* across categories to keep a single wall busy efficiently, e.g.
Round-of-16 for categories 1 and 2, then Quarterfinals for 1 and 2, ...,
finish both brackets, *then* Qualification for categories 3 and 4, then
their Round-of-16/Quarterfinals/... interleaved the same way.

**Decision — a first-class entry type, not a checkbox:** a sequence entry
can be `{ type: "paired", a, b }` — two elimination-format round IDs —
instead of `{ type: "round", id }`. Added via "+ Add paired entry" (only
shown in Sequence mode when the loaded event has 2+ elimination rounds,
i.e. `round.format_identifier === "speed_elimination_ifsc_2026"`), which
auto-seeds the first two not-already-used elimination rounds - the actual
choice happens afterward, live, in the row's own two `<select>`s (6.10),
same pattern every other entry type in this app now uses. It appears as
**one row** in the sequence list, its two sides separated by "↔",
draggable/removable exactly like a plain entry — not ten near-identical
rows. This replaced an earlier per-entry "next stage only" checkbox design
(requiring the *same* round to be added many times, once per
stage-switch) that live-tested as "sehr aufwendig" (very tedious); a
second design (a dedicated two-dropdown "Match finals" shortcut bolted
onto the round dropdown, picked *before* adding rather than edited *after*)
turned out confusing for the same reason as 6.11; a later, related bug in
that second design (the "+ Add" button always appending whatever the
dropdown(s) happened to show, letting a duplicate slip in if you forgot to
change them first) is what prompted moving to the current live-per-row
design in the first place.

**Playback — a shared stage cursor, not two independently-reported sides
(`pollPairedTick()`):** an earlier version let each side report "my current
stage" from its own live data via `computeSpeedElimination()` and just
switched whenever the active one ran dry. Live-tested and found broken:
with two categories' data entered at different paces (confirmed against a
real event where side B already had recorded times in "1/4" while side A
hadn't started "1/4" at all), that approach let the faster side race ahead
instead of waiting its turn — the requested order (1/8 A, 1/8 B, 1/4 A,
1/4 B, ...) only holds if both sides are kept on the *same named stage* in
lockstep.

The fix: a shared stage, common to both sides — but computed **fresh on
every tick** (`earlierStageName(currentStageNameFor(dataA),
currentStageNameFor(dataB))`), not persisted and only-ever-advanced.
`currentStageNameFor(round)` runs the same "last done heat, mapped to its
stage" logic as `computeSpeedElimination()` (5.5), returning the stage
*name* (e.g. `"1/4"`); `earlierStageName()` picks whichever of the two
names sits first in the canonical `SPEED_STAGE_ORDER` list
(`["1/32", "1/16", "1/8", "1/4", "1/2", "Small Final", "Final"]`, via
`stageNameRank()`), which is what enforces the lockstep — whichever side is
behind caps the shared stage, so the ahead side can never drag the display
forward on its own.

**Why by name, not by raw array index (a real bug, fixed after review, no
live report):** an earlier version compared `Math.min()` of each side's
*index* into its own `round.speed_elimination_stages` array. That's only
safe if both sides' arrays have the same stage set at the same offsets — not
guaranteed, since a smaller bracket can start directly at a later stage
(e.g. "1/4" with no "1/8"/"1/16"/"1/32" stage at all, `stages[0]` would be
"1/4" for that side but `stages[0]` might be "1/8" for the other). Comparing
raw indices in that situation would silently line up two *different* real
stages under the same index and produce a nonsensical shared stage. Matching
on the stage's own name instead of its array position is index-shape-
independent, so it's correct regardless of how deep either side's bracket
is. Verified live: mocked one side's bracket with its "1/8" stage removed
entirely (so its "1/4" sits at index 0, while the other side's "1/4" sits at
index 1 in a full 5-stage array) — `earlierStageName()` correctly resolves
both to `"1/4"`, where the old index-based `Math.min()` would have picked
index 0, i.e. the shorter side's "1/4" versus the full side's "1/8".

**A round that hasn't started at all yet must not anchor the shared
stage** (a real bug, fixed after a live report — "wechselt nicht automatisch,
wenn eine Runde noch nicht gestartet ist, z. B. wartet auf 1/2 finals"):
`currentStageNameFor(round)` returns `null` immediately if
`round.status === "pending"`, before even looking at
`speed_elimination_stages`. Without this check, a round that's waiting on
some earlier upstream stage to determine its own finalists (its bracket
skeleton pre-generated with `athletes: []`, or simply not started yet) would
still report its first stage's name — a non-null value that then
participates in the *real* `earlierStageName()` name comparison on equal
footing with the other, genuinely progressing side. If that not-started
side's (phantom) stage happened to rank *earlier* than the other side's real
progress, the shared stage got pinned there, and `stageHeatsRemaining()`
found nothing for **either** side at that stage (the not-started side
because it's not ready, the progressing side because it had already moved
past it) — the display then ping-ponged between two empty "Waiting for the
next stage…" screens every poll tick instead of ever showing the side that
actually had something to display. Returning `null` for a pending round
defers unconditionally to the other side's real stage (same as the
already-empty-`speed_elimination_stages` case just below it), so a
not-started side never blocks the other from being shown. The manual
"⇄ Switch category now" button (below) is unaffected and still available if
staff want to force a look at the not-started side anyway.

`stageHeatsRemaining(round, stageName)` — a scoped variant of the same
heat-selection rule, applied to *one* named stage instead of scanning
across all of them — then answers "does this side have anything left at
this specific stage" for each side independently. Both rounds are fetched
every tick regardless (cheap — the server's 3s cache means this rarely
reaches results.info twice); if the side currently shown has nothing left
at the shared stage, the turn passes to the other side at the *same*
stage; `pairedState` only still needs to persist `activeSide` (which of the
two co-equal sides to display — there's no data signal for "whose turn it
is", so that genuinely has to be remembered).

**Why fresh-every-tick instead of persisted, and not just "advance
forward":** a persisted, forward-only cursor can't handle a judge reopening
and correcting an earlier stage (deleting a result, re-entering it after a
false-start review is overturned, say) — the cursor would stay stuck ahead
of where the corrected data now actually says the bracket is, and the app
has no way back short of a manual override. Recomputing both sides' own
current-stage index from scratch every tick means a correction like that is
picked up automatically on the very next poll — no separate
detection/reset logic needed, and no manual "reset" button either (this was
discussed and deliberately not built, since the automatic recompute already
covers it). This mirrors the exact "no memory, always re-derive from live
data" property the single-round view already had for free (5.5) — the
paired case just needed the extra `earlierStageName()` step because it's
tracking two rounds instead of one. Verified live: reset a completed heat back to
`pending` on the side currently ahead by a stage, and the shared stage
correctly drops back down on the next poll, no user action required.
Rendered via `renderPairedBoard()`, a sibling of `renderBoard()` that
renders a specific already-computed `{stageName, heats}` result instead of
asking the round what its own current stage is — using the ordinary
`renderBoard()` here would have reintroduced the original skip-ahead bug.
The whole entry is "done" (sequence advances to the next entry) once
**both** rounds report `isRoundFullyFinished()`, which is still allowed to
be genuinely stage-name-async between the two sides (nothing about "done"
requires them to have finished at the same stage) — and once both are
done, the entry doesn't rewind even if something is corrected afterward
(the sequence has already moved on; the same forward-only limitation
sequence mode has in general, considered and explicitly out of scope here).
Because none of this remembers anything about *previous* visits to either
round beyond the two cursor variables — everything else re-derives fresh
from live data every tick — the same round can be revisited any number of
times as the two sides keep alternating, and each revisit "just works"
without further resume logic.

**No automatic stuck-heat watchdog (removed by explicit request — was a
90s `STUCK_TIMEOUT_MS` timer).** Originally added when the suspected cause
of a stuck category switch was a heat's ascent `status` never reaching
`"confirmed"`; that root cause turned out to be broader and got fixed
directly at the source (5.5's `heatIsDone()`, which stopped trusting
`status` for Speed-elimination heats at all), narrowing the watchdog to a
safety net for one remaining case: a heat that never gets *any* recorded
result at all (equipment failure, an unresolved dispute), which would
otherwise block a paired entry from ever ceding the wall to the other
category. The user asked for this removed outright: the display should
only ever switch categories on a genuine stage completion or a human
clicking "Switch category now" — never silently on its own after a
timeout, even as a safety net. **The tradeoff, raised and accepted**: an
unattended tablet (6.7 — these run wall-mounted with no one watching) with
a genuinely stuck heat and nobody noticing will now show a stale category
indefinitely instead of self-correcting after 90s. Accepted deliberately,
consistent with this app's broader preference throughout this investigation
for showing exactly what's confirmed rather than guessing (5.6's
sticky-frontier fix follows the same principle) — the manual button is
considered sufficient, not a fallback of last resort. `pairedState` no
longer tracks `stuckHeatId`/`stuckSince` at all — removed rather than left
unused, since nothing reads them any more.

**Manual override (`#pairedBar` / `pairedSwitchBtn`):** always visible
while a paired entry is active, labelled "⇄ Switch category now" — now the
**only** way to move past a stuck heat, since the automatic watchdog above
was removed.

**`pairedState.manualPin` — why the button needs it:** clicking the button
sets `pairedState.activeSide` directly, but the very next line of
`pollPairedTick()` (the "stick with the current side, else hand the turn to
the other one" logic from two paragraphs up) would otherwise immediately
re-evaluate that side and flip straight back if it happens to have nothing
to show at the current stage yet (e.g. hasn't started) — silently undoing
the click before it ever became visible. Reported live as "the button
doesn't work." `manualPin` (set by the click, consumed - reset to `false`
- on the very next `pollPairedTick()` call regardless of outcome) suppresses
that auto-revert for exactly one tick, so a manual choice is always
honored, even as a "Waiting for the next stage…" placeholder, while normal
ticks afterward resume auto-switching away from a genuinely empty side as
usual.

**`#pairedEntryHint` — a permanent visible label, not a tooltip (discoverability
regression, fixed after a live report):** the Sequence-mode setup redesign (6.10)
replaced the old `#pairedRow` block — which had carried its own explanatory
sentence ("Interleave two Speed finals...") right alongside its controls — with
a bare "+ Add paired entry" button next to "+ Add round", no explanation left
in the UI at all. Reported live as the feature being "missing"
(`"Ich finde den Button... nicht"`) even though nothing about the underlying
mechanism above had actually broken — confirmed by testing the paired board's
lockstep/switch-button behavior end to end, unaffected. The fix is a small
`<span id="pairedEntryHint">` ("or interleave two Speed finals:") placed between
the two buttons, sharing `el.addPairedToSequence`'s exact visibility condition
(`mode !== "sequence" || eliminationCount < 2`) in `setMode()`, so the two
always show or hide together. Deliberately a permanent visible label rather
than a `title` tooltip: this app runs on wall-mounted tablets (6.7), where
hover is not a discoverable interaction. **Lesson for future setup-screen
redesigns:** when replacing a control that carried its own inline explanation,
carry the explanation forward too, not just the control's function — the
button's *purpose* is as much a feature as its click handler, and dropping it
silently reads as the feature itself being gone.

### 6.13 Training mode: manual advance, same roster/order as qualification, controllable from a second device

**Problem this solves:** Speed training sessions have no live results.info
data behind them at all (no round, no ascents to poll) — but the start
order in training usually matches a real round's (typically the
qualification round), so that order can be reused while advancement is done
by hand instead of inferred from ascent status.

**Decision:** Training mode (`startTrainingSession()`) fetches the chosen
round once for its roster (`orderedAthletesForRoute()`, shared with the
live inference in `computeLane()`) and renders lanes with
`renderLaneBody()` (also shared) driven by a manual `index` instead of
`findCurrentIndex()`. Not composable with Sequence mode — there's no live
"done" signal to auto-advance on, only a position someone moves by hand.

**The setup screen's "Category / round" picker (`#roundSelect`) only ever
lists Speed rounds while Training mode is selected** - `populateRoundSelect()`
rebuilds its options from `loadedEntries` (the currently-loaded event's
rounds, kept around specifically so this can happen on every mode switch,
not just once when the event loads), filtered to `isSpeed` in Training
mode and unfiltered everywhere else. Same "prevent by not offering, not by
validating after" approach Multimode's discipline filtering uses (6.23) -
before this, a Lead/Boulder round could be selected and only got turned
away reactively (`updateTrainingEligibility()` disabling "Start training"
and showing a hint), which stays as the fallback for the rare case an
event has zero Speed rounds at all (the list is then simply empty, and the
hint explains why). The previous selection is preserved across a mode
switch when it's still in the new list, so toggling between Training and
another mode doesn't reset an otherwise-still-valid pick.

**Why the position lives on the server, not just `localStorage`:**
live-tested feedback was that manual advance itself worked well, but only
from the one device showing the board — there was no way to hand "Next/
Back" duty to a second person away from the wall (e.g. someone with a
clearer view of the actual climbing, controlling from their phone). A tiny
in-memory counter on the server (`/api/training/:host/:roundId`, GET to
read / POST `{ delta }` to step, floored at 0), keyed by host+round and
capped like the existing cache (200 entries, oldest evicted first, 6.2),
lets any number of devices watching the same round stay in sync: the wall
tablet polls it every second and renders `renderTrainingBoard()`; pressing
Next/Back on *any* device (the wall tablet itself, or a second one) posts
to the same endpoint, so all viewers converge within one poll tick. This is
the one exception to "the server has no persistent state" (2) — accepted
specifically because a training position is meaningless once the session
itself ends, so losing it on a server restart costs nothing worth guarding
against with real persistence.

**Wall tablet vs. controller — same round, two renderings:** a plain
Training-mode link (`?...&training=<roundId>`) shows the full board plus
local Next/Back — usable standalone with no second device at all. Sharing
it with `&control=1` appended instead renders `#controller`
(`renderController()`): a deliberately minimal view — current athlete name
per lane plus two large buttons, nothing else — sized for a phone rather
than a wall tablet, since a full multi-lane board doesn't fit a small
screen usefully and the person holding it only needs to know who's up and
to tap with confidence. The wall tablet's board screen shows both its own
"Link for this tablet" *and* a separate "Link to control from another
device" (`buildShareLink({ ...selection, control: true })`), so the two
roles get two distinct, purpose-built links from the same session.

**No auth on the control link:** whoever has the link can drive the
position — the same trust model the app already uses for the ordinary
board link (6.4/6.8's "no accounts" decisions apply here too). Acceptable
for volunteers at a single event; not appropriate to extend this pattern to
anything with real stakes.

**Gated to Speed rounds only.** Training mode reuses a round's *roster
order*, driven by manual advance instead of live ascent status (above) —
that concept doesn't map onto Boulder or Lead at all: Boulder has no linear
start order once starting groups (6.6) split the field, and Lead's rounds
are already served well by Single round/Sequence mode with real live
inference. Raised proactively by the user (not a live bug report): with
Training mode selected and a multi-group Boulder round chosen in the round
dropdown, nothing in the UI explained why starting a training session for
that round wouldn't make sense. `populateRounds()` now tags each dropdown
entry with `isSpeed` (`round.format_identifier?.startsWith("speed_")`,
carried into the DOM via `opt.dataset.speed`); `updateTrainingEligibility()`
(called from `setMode()` and wired to `roundSelect.onchange`) disables
`el.startTraining` and shows a `#trainingHint` explainer whenever the
selected round isn't Speed, while in Training mode. `el.startTraining.onclick`
also re-checks `opt.dataset.speed` itself before starting a session, as a
belt-and-suspenders guard against the button being triggered some other way.

### 6.14 Poll-overlap protection (`pollToken` / `trainingPollToken`)

**Problem this solves:** every poll path in this app (`pollCurrent()`'s 3s
timer, the paired-entry fetch pair in `pollPairedTick()`, Training mode's
1s `pollTrainingIndex()`) is `async`, and a new poll can start (a manual
"Switch category now" click, a mode switch, a `roundSelect` change starting
a fresh watch session) while a previous poll's `fetch()` is still
in flight. Network responses don't necessarily resolve in the order the
requests were sent — a slower "old" request can resolve *after* a faster
"new" one — so without any guard, the old response could land last and
overwrite the board with stale data, clobbering what the new poll had
already correctly rendered.

**Decision:** a module-level counter per independent polling loop —
`pollToken` for the main watch-mode chain (`pollCurrent()` /
`pollPairedTick()` / `pollRound()`), a separate `trainingPollToken` for
Training mode's independent chain (`pollTrainingIndex()` /
`trainingStep()`) — bumped at the start of every call that kicks off a new
poll cycle. That call captures the post-bump value into a local `token`/
`myToken` and threads it through every `await` in that cycle; each place
that's about to mutate shared render state (`lastRoundData`, `el.statusLine`,
`trainingIndex`, the rendered DOM) first checks the captured value against
the current global counter and silently discards the result if a newer call
has since taken over. Two independent counters, not one shared one, because
the main watch chain and Training mode are already mutually exclusive modes
(6.11) with separate render targets — a single shared counter would make an
unrelated training step spuriously invalidate an in-flight watch-mode poll
and vice versa.

**Why a token counter instead of `AbortController`:** the in-flight fetch
itself is harmless to let finish — the cost isn't wasted network traffic
(the server's 3s cache already absorbs that, 6.2), it's *applying* a stale
result after a newer one already rendered. A token check right before each
state mutation is a smaller, more local change than plumbing an
`AbortController` through every fetch call and handling `AbortError`
specially in each `catch` block, for the same net effect.

Verified live: mocked `fetchRoundJson` so an "old" call resolves after a
300ms delay while a "new" call (started 20ms later) resolves instantly;
confirmed the board shows the new call's data immediately and — critically —
still shows it once the delayed old call finally resolves, instead of being
overwritten. Regression-checked the normal (non-racing) case still updates
on every tick as before.

### 6.15 Hosting: Render (Blueprint) over alternatives

**Why not GitHub Pages alone:** static-only, cannot run the proxy (6.1) —
a hard requirement, not a preference.

**Why Render specifically:** free tier requires no payment method, deploys
directly from a GitHub repo via `render.yaml` (checked into this repo), and
the existing Express app needed zero code changes to deploy there (it
already binds `0.0.0.0:process.env.PORT`, which Render requires). Trade-off
accepted: the free tier sleeps after ~15 minutes idle, causing a ~30-60s
cold start on the next request — acceptable for a tool used in bursts on
competition days, not acceptable if this ever needs to be always-instantly
available.

**Deploy trigger is currently manual, not automatic** — see `HOSTING.md`
section A for why and the exact steps. This is an operational detail, not
an architectural one, so it lives in the deployment doc rather than here.

### 6.16 Feedback footer, setup screen only

**Decision:** a `<footer class="setup-footer">` inside `#setup` (nested,
not a sibling) links out to a Google Form ("Request a Feature or Send a
Message") for feature requests/bug reports. Nesting it inside `#setup`
rather than making it its own element is deliberate — `#setup`'s existing
`hidden` toggle (`startWatching()`/`goBackToSetup()` in `public/app.js`)
then hides/shows the footer for free, with no new element reference or
visibility logic needed at all.

**Why setup-screen only, not the board too:** the board is meant to run
unattended on a wall-mounted tablet during a competition (6.7) - a visible
external link there would be pure clutter (and an easy way for a curious
finger to accidentally navigate away from the live board mid-competition).
The setup screen is where a human is actively present adjusting things, so
it's the only place a feedback link is actually useful to have visible.

**Why a Google Form instead of an in-app mailto/contact form:** no
extra infrastructure (this app doesn't send email or store submissions
anywhere), and a Form gives the user a normal inbox of responses to review
without adding a database or auth of any kind - consistent with §7's "no
real database" out-of-scope decision elsewhere in this app.

### 6.17 Boulder final display mode: "Intervall" vs "World Series" (manual toggle, Boulder finals only)

**The problem:** IFSC Boulder finals have (at least) two distinct physical
formats, both reusing the exact same `route_start_positions`-driven queue
mechanism (5.6) with no algorithmic difference in *when* an athlete
actually climbs a given boulder — but with a real difference in how far
away a not-yet-reached boulder's queue should visually show its own
candidate. "Intervall" reuses qualification's pacing (gap 2, many boulders
genuinely live at once, a not-yet-reached candidate is realistically close
once ready). "World Series" paces at most 2 boulders live at once (gap =
roughly half the finalist field, see below) — a not-yet-reached boulder's
candidate can be several heats away even once every closer boulder is
progressing normally, and reported live (a real event, round `13833`) that
showing them at the very front of the queue regardless misrepresents how
far off they actually are.

results.info's own `format_identifier` does **not** distinguish these two
— confirmed by the user directly ("Leider sagt das Format in dav-stage
nichts darüber, welches der Formate gemacht wird") — so this can't be
auto-detected the way every other Boulder format variant in this app is.
Hence a manual, per-round toggle (`renderBoulderModeToggle()`), shown only
when `isBoulderFinalRound(round)` (`discipline === "Boulder"` **and**
`format_identifier` starts with `"boulder_finals"`) — Qualification rounds
never show it and always get the "Intervall" reading, matching the user's
explicit instruction that Qualification stays untouched. Placed in the
board header next to the Course A/B group tabs (6.6), reusing the same
`.group-tab` styling. Remembered per round id (`localStorage`, keyed by
`round.id`, not per-tablet) since it describes a property of the real
event, not a personal display preference — a second tablet loading the
same round sees whatever was last chosen for it.

**"Intervall" is the default and is byte-for-byte the pre-existing
behavior** (5.6's readiness check) — confirmed unaffected by this change:
Qualification, both already-verified final formats under their default
reading, and every already-reached boulder (regardless of mode) render
identically to before.

**"World Series" mode — padded-distance queue.** Reuses
`boulderGroupFrontier()` (5.6) to compute a numeric `distance` (not just a
boolean) for the not-yet-reached candidate: `distance = herePos - frontier
- 1`, i.e. how many heats away they genuinely are (0 = ready now, matching
"Intervall"'s existing readiness cutoff exactly — confirmed live that
`distance === 1` renders byte-identical to the "Intervall" branch, so the
two modes only ever visibly diverge once a candidate is more than one heat
out). When `distance > 0`, `distance - 1` blank placeholder slots (`null`
queue entries, rendered as "—") are prepended before the candidate, so
their real waiting-list position reflects their real distance instead of
always sitting at the front. Verified live off the real reported example
(round `13833`, event `1593`): a candidate 3 heats out from Boulder 4 (the
boulder immediately before it, Boulder 3, still had 3 more heats of its
own queue to clear) now shows 2 blank slots before their name (displayed
rank 4 — CLIMBING, NEXT, 2nd, 3rd all blank, 4th = the candidate),
matching the user's own description exactly ("Auf 4. steht dann #109
KANT. Im nächsten Heat rutscht #109 KANT auf 3."). Also verified via a
controlled heat-by-heat simulation (synthetic 9-athlete round) that the
padding count decrements by exactly one every heat as the group's real
frontier advances, until it reaches 0 and the candidate is promoted to
`onDeck` — at the same heat "Intervall" mode would have promoted them too.

**No new frontier computation was needed** — `boulderGroupFrontier()`
already scopes correctly per route group (5.6), and this mode only changes
how its numeric result is *used* (padding count vs a boolean gate), not
how it's computed. This also means the "orient on the boulder
immediately before" behavior the user asked for falls out for free: in a
World Series final (no course split, a single route group covering all
boulders), the group-wide frontier is, at any real moment, driven by
whichever boulder is currently most advanced — which in a strict linear
pipeline is always the boulder immediately preceding the one being
computed, confirmed by the shared "heat slot" position-value property
(5.6).

### 6.18 QR codes next to the tablet/control share links

**Decision:** both share-link rows (`#shareRow` "Link for this tablet",
`#controlShareRow` "Link to control from another device", 6.1/6.13) get a
small scannable QR code next to the text field and Copy button, generated
client-side via `renderQrCode()`.

**Why client-side, vendored, no CDN:** this app already has zero external
runtime dependencies (only `express` server-side, nothing loaded from a
CDN in the browser) — a QR code is exactly the kind of small, static,
pure-function capability that doesn't need a network call or a server
round-trip, so pulling one in from a CDN would be the only external
dependency in the whole app for no real benefit. Vendored
`public/qrcode.js` (Kazuhiko Arase's `qrcode-generator`, MIT, single file,
no dependencies of its own) instead — loaded via a plain `<script>` tag
before `app.js`, matching this app's build-less, no-bundler setup (6.1).
Its top-level `var qrcode = ...` becomes a normal global in that setup, so
`app.js` can call `qrcode(0, 'M')` directly with no import/require.

**Why SVG, not `<img>`/canvas:** `createSvgTag({ scalable: true })` omits
fixed pixel width/height, sizing purely off the embedded `viewBox` — lets
the `.qr-code` CSS box control final size without any raster blur at
different DPIs, and needs no `<canvas>` element or data-URL round-trip.
The library's own `<rect fill="white">` background guarantees scan
contrast regardless of this app's dark theme.

**`setShareLink()`/`setControlLink()` wrap every write to
`el.shareLink.value`/`el.controlLink.value`** (four call sites:
`startWatching()`, the Boulder group-tab click handler, and both branches
of `startTrainingSession()`) so the QR code can never go stale relative to
the visible text field — don't reintroduce a raw `el.shareLink.value =
...` assignment anywhere; route it through the setter instead. Verified
live (real decode, not just "an SVG rendered"): rendered the generated SVG
to PNG and decoded it with `zbarimg`, confirming byte-for-byte the decoded
payload matches `el.shareLink.value` exactly, for a plain round link, a
Boulder group-tab switch, and a Training mode control link.

### 6.19 "Next up" strip in Sequence mode

**Decision:** below the lanes (`#nextInSequence`, only when
`currentSelection.sequence.length > 1` and the current entry isn't the
last one) shows "Next up: `<category — round>`" for whatever comes after
the currently-displayed sequence entry — plain text, updated once
`pollCurrent()` settles on a stable `sequenceIndex`, not part of the 3s
poll payload itself.

**Why a fresh fetch instead of reusing the setup screen's round labels:**
`populateRounds()` (§1) only ever populates `el.roundSelect` when a tablet
goes through the interactive "Load event" flow — a tablet bookmarked
straight to a `?host=...&rounds=...` deep link (the whole point of 6.1's
share links) calls `startWatching()` directly and never touches
`populateRounds()` at all, so `el.roundSelect` is empty in the common
real-world case. `getRoundLabel()` instead fetches the next round's own
`/api/round/:host/:roundId` data (same endpoint `pollRound()` already
uses) the first time it's needed, building the same `"category — round"`
string used for `el.roundTitle`.

**`roundLabelCache` (by `"host:roundId"`, never invalidated within a
session)** — a round's category/round name is immutable for the life of a
tablet session, so caching it indefinitely is safe and avoids re-fetching
the same not-yet-current round on every 3s tick while staff wait through
the current entry. A paired entry's label is built by fetching both sides
and joining `"A ↔ B"`, matching the sequence-builder list's existing
convention (6.12's "Show sequence" list).

**Called from exactly the two steady-state `return` points inside
`pollCurrent()`'s loop** (the paired-tick branch and the round branch),
not from every branch — the loop's other `return`s are either "superseded
by a newer poll" or "fetch failed", neither of which represents a settled
`sequenceIndex` worth reflecting in the strip. Guarded by the same
`pollToken` comparison as the rest of `pollCurrent()` so a slow label
fetch from a superseded call can't overwrite a newer one's strip.
`startWatching()` force-hides the strip immediately (before
`updateNextInSequence()` gets a chance to run) — needed because Training
mode shares `#board` with normal Sequence mode but has no sequence concept
at all and never calls `updateNextInSequence()` itself, so without this a
stale strip from a previous Sequence-mode session could otherwise persist
into a Training session. Verified live: a 2-round sequence, a 2-entry
sequence with the paired entry first, and with the paired entry second —
all three show the correct "next" label, including the `↔` join.

### 6.20 "Legal Information" disclosure (Impressum, Datenschutzerklärung, Datenquelle, Haftungsausschluss), setup screen only, collapsed by default, pinned to the bottom of the screen

**Decision:** a single `<details class="legal">` disclosure sits in the
same `<footer class="setup-footer">` as the feedback link (6.16), right
below it on its own line, summary labelled "Legal Information" — collapsed
by default, expanding all four legal documents at once when clicked (each
under its own `<h4>` inside `.legal-body`): Impressum (§ 5 DDG), a
privacy policy, a data-source note, and a liability disclaimer. Nested
inside `#setup` for the same reason as the feedback footer: it hides/shows
for free via `#setup`'s existing `hidden` toggle, no separate visibility
logic.

**Why "Legal Information" specifically, not just "Legal":** the bare
adjective "Legal" read ambiguous on its own (legal *what*?). Settled on
"Legal Information" after checking how `dav.results.info` itself — the
platform this app's data comes from — labels the exact same kind of
grouped footer link: it uses "Legal information" verbatim. Matching that
gives a real, already-in-use precedent from a directly adjacent site
instead of inventing new wording, and reads unambiguously as "click here
for legal documents" rather than a floating adjective.

**Pinned to the bottom of the screen, not just following the content:**
`.setup` (the setup screen's own root element) is `min-height: 100dvh` +
`display: flex; flex-direction: column`, and `.setup-footer` gets
`margin-top: auto` instead of a fixed value — the standard flexbox
"sticky footer" pattern. On a normal viewport with little setup content,
the footer sits flush at the bottom instead of right after the form
fields with a lot of dead space below it. On a short viewport, or once
"Legal Information" is expanded (four documents' worth of text), the auto
margin naturally collapses to 0 and the page scrolls instead of
overflowing/overlapping — no separate handling needed for that case, it
falls out of using `margin-top: auto` rather than `position: fixed`.

**Content decisions from user review, after the first draft (don't
reintroduce any of these):**
- **No "this is privately operated, not on behalf of a club/company"
  sentence in the Impressum** — not a § 5 DDG requirement, was just added
  context in the first draft; the user asked for it removed as
  unnecessary. The Impressum's actual content (a private individual's
  name/address, no Verein/company fields) already conveys this correctly
  without a sentence spelling it out.
- **"Deine Rechte" (Art. 15–21 DSGVO rights list) kept as-is** — genuinely
  applicable here even without accounts/forms, since Render's hosting
  necessarily processes visitor IP addresses (personal data) to serve the
  site at all, which triggers Art. 13 information duties.
- **"Haftung für Links" uses the user's own longer-form wording**, not an
  earlier shorter draft - it explicitly states the links were checked at
  the time of linking with no violations recognizable then, and that
  continuous monitoring without concrete cause isn't reasonable. This
  tracks the actual German case-law reasoning on link liability more
  precisely than a bare "not responsible for external content" line.

**Second review round - two law renamings caught, one clause added back
in (don't revert any of these):**
- **§ 5 TMG → § 5 DDG, and § 25 Abs. 2 Nr. 2 TTDSG → § 25 Abs. 2 Nr. 2
  TDDDG.** Both laws were renamed on 14 May 2024 as part of Germany's
  Digital Services Act implementation (TMG → Digitale-Dienste-Gesetz;
  TTDSG → Telekommunikation-Digitale-Dienste-Datenschutz-Gesetz) - content
  essentially unchanged, only the names/section-law-references changed.
  Confirmed via web search before editing, not taken on faith from either
  the user's report or a prior memory of the old names. The Impressum and
  the `localStorage`/TDDDG paragraph both had the stale pre-2024 names in
  the first draft - if this section is ever rewritten from scratch, use
  DDG/TDDDG, not TMG/TTDSG.
- **A short Streitschlichtung (§ 36 VSBG) clause WAS added** - this
  reverses the first draft's "leave it out, doesn't apply" call. Still
  true that § 36 VSBG technically only binds "Unternehmer", and this site
  likely isn't one - but the clause costs nothing to include and closes
  that "likely isn't, but is it definitely not" gap defensively, which the
  user preferred once that tradeoff was made explicit. **Do NOT add a link
  to the EU ODR/"OS-Plattform"** (`ec.europa.eu/consumers/odr`) alongside
  it, even though many older German Impressum templates still pair the two
  - confirmed via web search that the OS-Plattform was shut down by the EU
  Commission on 20 July 2025 (Regulation EU 2024/3228); a site that still
  links to it now risks being seen as making a misleading claim, which is
  itself grounds for a competition-law warning. The § 36 VSBG
  non-participation sentence is a separate, still-valid German national-law
  mechanism unaffected by that shutdown - the two are easy to conflate but
  aren't the same thing.

**Why "Legal" as the umbrella label, "Impressum" kept as the document
title inside:** started as a single Impressum-only disclosure (see the
original version of this decision, superseded here); the user asked to
fold in three more documents and questioned whether the container itself
still had to be called "Impressum". It doesn't — nothing in § 5 DDG
requires the *section* to carry that exact word, only that the Impressum
*document itself* be easily recognizable once reached. "Legal" as the
outer label (matching this app's English-only UI convention, 6.8) with
"Impressum" as the first `<h4>` inside satisfies that: a visitor clicking
"Legal" immediately sees "Impressum" as the first heading, unambiguous and
one click away — still "leicht erkennbar, unmittelbar erreichbar, ständig
verfügbar".

**Why one shared disclosure instead of four separate ones:** keeps the
footer to one interactive element regardless of how many legal documents
exist behind it — "maximal unauffällig" was the explicit ask, and four
separate `<details>` elements (or a sub-menu) would be more visual surface
for the same amount of legally-required content. All four sections show
together on the one click; a visitor scans past the ones they don't need.

**Content decisions worth remembering:**
- **Datenschutzerklärung** explicitly states there are no cookies and no
  analytics/tracking (both true — confirmed against the actual app, not
  just written aspirationally) - the only client-side storage is
  `localStorage` for the tablet's own last-used selection (6.1/6.13),
  called out as not requiring TDDDG § 25 Abs. 2 consent since it's
  strictly technically necessary for the core function, never leaves the
  device, and isn't used for tracking.
- **Hosting section names Render Services, Inc. (USA) explicitly** and
  references Render's own SCCs + EU-US Data Privacy Framework
  certification as the transfer basis, with direct links to
  `render.com/privacy` / `render.com/dpa` rather than restating their
  content - confirmed live via `render.com/privacy` and `render.com/dpa`
  and a web search on Render's current DPF certification before writing
  this, not assumed. **The user's Render service runs in the US region**
  (confirmed directly by the user) - if that ever changes to an EU region,
  this section's wording (Drittlandtransfer / SCC / DPF) would need
  revisiting, it's not automatically still accurate.
- **Datenquelle names results.info / Vertical-Life GmbH as the data
  source, deliberately without mentioning any permission, arrangement, or
  exemption** - the user confirmed the API-usage question is "geklärt"
  (resolved) on their end but explicitly asked that the public-facing text
  not reference any special permission at all, just state plainly where
  the live data comes from. Don't add wording implying a formal
  partnership/license unless the user asks for that specifically.
- **Haftungsausschluss has two parts, not just the generic external-links
  boilerplate:** (1) the standard "not liable for externally linked
  content" clause, and (2) something specific to what this app actually
  does - no guarantee of accuracy/completeness/timeliness for the live
  competition data, with the official on-site judges' ruling always taking
  precedence over what the board shows. That second part is the
  substantively useful one for this specific app, not boilerplate.
- **Not written by a lawyer** - the user was told this directly and
  intends to have it reviewed before relying on it. Don't present this
  content as legally guaranteed-correct in future conversations; it's a
  good-faith draft using standard German patterns, not verified legal
  advice.

**Why the email is assembled in `app.js` instead of written directly in
the HTML** (`renderImpressumEmail()`, called once at load, right before
the URL/localStorage bootstrap): keeps the address out of the page source
as a contiguous, trivially-scraped string, while still rendering a fully
normal, functional `mailto:` link for an actual visitor — no CAPTCHA-style
friction, no loss of one-click "open in mail client", nothing that would
undermine § 5 DDG's "unmittelbare Kommunikation" requirement. This is
light obfuscation against naive static scrapers, not a claim of blocking
anything that executes JavaScript - discussed and accepted as the
tradeoff versus a plain-text `mailto:` link.

**Layout note (a real bug, fixed before shipping, no live report):** an
earlier version placed the `<details>` as `display: inline-block` on the
*same* line as the feedback link, separated by a `·`. Once expanded, the
tall multi-line body content broke the surrounding inline text flow —
`text-align: center` plus a tall inline-block sibling pushed the feedback
link to *below* the legal block instead of staying above it, reading in a
confusing order. Fixed by giving `.legal` its own line (`margin-top`,
default block display) instead of trying to keep it inline with the
feedback link — verified by actually opening it and screenshotting, not
just eyeballing the collapsed state. `.legal-body` additionally gets
`max-width` + `text-align: left` (unlike the short single-purpose
Impressum-only version this replaced) - four documents' worth of prose
centered edge-to-edge across the whole footer width would be hard to
read, so the body is a width-capped, left-aligned, centered block instead
while the "Legal" summary itself stays centered like the rest of the
footer.

### 6.21 Host label next to the status line

**Decision:** `#hostLabel`, a small, muted text element right next to
`#statusLine` ("Updated HH:MM:SS") in the board topbar, shows which
results.info tenant this specific board is actually pointed at (e.g.
"fasi.results.info") — set once in `startWatching()` via
`updateHostLabel(selection.host)`, not re-derived on every poll tick since
a board's host never changes without a full page reload.

**Why this became worth adding:** with three hosts (4.1's original
`prod`/`ifsc`/`stage`), which tenant a tablet was pointed at was rarely in
doubt. Once `fasi`/`usac`/`saccas` were added (six options in the Server
dropdown now), a tablet accidentally pointed at the wrong tenant became a
real, plausible mistake — and nothing on the board itself said which one
was active, only the URL (not visible on a wall-mounted kiosk tablet).
Useful specifically for remote troubleshooting: "what does the small text
next to Updated say" is answerable over the phone without needing someone
to check the address bar.

**Reads the label from `#host`'s own `<option>` text, not a second copy of
the same strings** - `document.getElementById("host")`'s options are
static markup in `index.html`, always present regardless of whether this
tablet went through the interactive "Load event" setup flow or opened
directly via a deep link (unlike `#roundSelect`'s options, which only
`populateRounds()` fills in - see 6.19's "Next up" strip, which hit this
exact distinction and had to fetch its own labels for the same reason).
Falls back to the raw host key if somehow not found (defensive, shouldn't
happen since the dropdown and `server.js`'s `HOSTS` map are kept in sync
by hand).

**Deliberately NOT hidden in fullscreen/kiosk mode**, unlike the share-link
rows (6.7) - this is informational/troubleshooting text with no access-
control concern (nothing sensitive, nothing actionable), and is if
anything *more* useful while a tablet is actually running unattended at a
venue, which is exactly when someone might need to remotely confirm what
it's showing. Verified live that it stays visible through a simulated
fullscreen enter/exit cycle, unlike `#shareRow`/`#controlShareRow`.

### 6.22 Route tabs: dedicating one tablet to one or more routes/boulders

**Decision:** a second small tab row, `#routeTabs` (right below `#groupTabs`,
same `.group-tabs`/`.group-tab` styling, same on/off pattern), lets a tablet
be pinned to one or several routes/boulders within whatever group is
currently showing, instead of always rendering the full lanes grid. Reuses
the exact mechanism `group` already established (6.6): a
`currentSelection.route` field, a `route` URL query param
(`readUrlSelection()`/`buildShareLink()`), persisted the same way as the
rest of `currentSelection` (6.4) and folded into the share link/QR code
(6.18) automatically - pick route(s) once, copy the link, bookmark it on
that tablet.

**Why:** requested for events with enough tablets to give each route/boulder
its own dedicated wall display instead of one shared "everything" board -
the deep-link workflow already existed for *rounds* (6.4), this extends the
same idea one level deeper, to individual routes within a round. Multiple
routes per tablet (not just exactly one) followed immediately after, for
the in-between case: enough extra tablets to split a round's routes across
a few displays, but not one tablet per route.

**`currentSelection.route` is `null` ("all") or an array of route names,**
each toggled independently by tapping its tab - tapping "All
routes"/"All boulders"/"All lanes" clears the array outright rather than
being just another toggle target. The URL encodes it as a comma-separated
list (`route=1,3`); a single route is just an array of length one, the same
convention `sequence` already uses for a lone round. Old single-route share
links (`route=2`, from before multi-select existed) still parse correctly -
`split(",")` on a value with no comma just returns a one-element array.

**Computed fresh per render, not cached:** `renderBoard()` derives
`routeNames` from whichever `group.routes` is actually about to be shown
(post the existing group filter), calls `renderRouteTabs(routeNames, prefix,
...)`, then calls `filterRoutesBySelection(group.routes, routeNames)` to
narrow it down to the selected route(s) - intersecting `currentSelection.route`
against `routeNames` and falling back to "all routes" if nothing in the
selection actually matches. This means a stale selection (e.g. routes from a
round that has fewer routes, or a name that only existed in a different
Boulder group) can never leave the board silently empty; it just shows
everything, same as if nothing were selected. A *partially* stale selection
(one valid name, one that no longer matches) silently drops just the invalid
part rather than falling back entirely - intentional, since the valid part
is still exactly what the tablet should show. `renderTrainingBoard()` (6.13)
does the same, reading from `collectRouteGroups(round).flatMap(...)`
directly since training has no group concept. Switching groups (the
`#groupTabs` click handler, 6.6) resets `currentSelection.route` to null - a
route name selected under the old group may not mean the same thing (or
exist at all) under the new one.

**Tab labels use the same discipline prefix as the lane headings**
(`laneLabelPrefixFor(round)` - "Route"/"Lane"/"Boulder", see 6.5) instead of
the bare route name - so a Boulder round's tabs read "Boulder 1"/"Boulder 2"
rather than just "1"/"2", matching what's printed above each lane. The "all"
tab reads `All ${prefix.toLowerCase()}s` ("All boulders"/"All routes"/"All
lanes").

**Bigger single-lane display (`.lanes-grid--single`):** when exactly one
route ends up selected (via multi-select or plain single-select, doesn't
matter which), the grid gets a modifier class that scales up the lane
padding, heading, card, and queue-list font sizes well past what the normal
multi-lane grid uses (the existing `clamp(...vw...)` sizes are tuned for
several lanes sharing the screen, not one lane owning it alone) - the point
of dedicating a whole tablet to one route is legibility from further away,
so the extra screen space should actually get used rather than just leaving
the lane the same size with empty space around it. Selecting two or more
routes keeps the normal grid sizing.

**Deliberately generic, not hidden for Speed qualification:** Speed
qualification rounds go through the same `collectRouteGroups()` → per-route
`buildLane()` path as Lead/Boulder, so a 2-lane Speed quali round gets route
tabs too, for free - a per-lane tablet is just as plausible there. Speed
*elimination* rounds (`renderSpeedElimination()`/`renderSpeedStage()`, 5.5)
are a genuinely different, heats-based rendering path with no per-route
`buildLane()` call at all, so they're untouched and never show route tabs -
not a deliberate exclusion of Speed as a discipline, just a consequence of
elimination rounds not going through this code path.

**Cross-category combining (e.g. "Boulder 2 Männlich" and "Boulder 2
Weiblich" side by side on one tablet) is explicitly out of scope for this
mechanism** - `currentSelection.route` only ever filters routes *within* the
one round this tablet is already watching. Combining routes from two
different rounds/categories at once needs a genuinely new display mode
(parallel polling of multiple round IDs, not just filtering one already-
fetched round) - see 6.23, "Multimode".

### 6.23 Multimode: up to 5 categories side by side, each with its own independent sequence

**Display name is "Split View" - internal naming stays "Multimode"/"multi".**
The mode tab, its "Show ..." button, and the board heading all read "Split
View" in the UI (chosen from a few options when asked). Everything else -
`data-mode="multi"`, the `multi` URL param, `currentSelection.kind ===
"multi"`, every `multiColumnDrafts`/`renderMultiColumnsConfig`/`pollMulti`-
style identifier, this section's own number and title - deliberately
**keeps** the "multi" name: renaming the URL param would break every
already-shared/deep-linked "Split View" link out there, and renaming
every internal identifier across the file would be a large, purely
cosmetic diff for zero functional benefit. If you add a new user-facing
string for this mode, say "Split View"; if you touch code or docs
referring to the mode's mechanism, "Multimode"/"multi" is still correct
and expected.

**Decision:** a fourth setup-screen mode (`data-mode="multi"`, alongside
Single round / Sequence / Training) lets one tablet show up to 5 categories
side by side, each in its own `.multi-block` with its own heading, group
tabs, Boulder-format toggle, and route tabs (6.22) - fully independent of
the other columns. Crucially, **each column can itself be a sequence of
several rounds** ("Quali → Finale"), auto-advancing on its own schedule
whenever *that column's* currently-shown round finishes, regardless of what
the other columns are doing. Restricted to **Lead and Boulder only** - Speed
is entirely out of scope, because Speed elimination rounds render via a
completely different, heats-based code path that Multimode's per-column
lane rendering doesn't attempt to support. Lead and Boulder columns can be
freely mixed with each other, though (6.24) - a column's own sequence has
to stay one discipline, but different columns don't have to match.
**A static hint explains this restriction on the setup screen itself**
(`#multiSetup`'s always-visible `.training-hint`-styled line, "Split View
supports Lead and Boulder only... Use Single round, Sequence, or Training
mode for Speed" - lists all three other modes, since Single round already
handles a Speed round directly via `computeSpeedElimination()` (5.5) same
as any other discipline, not just Sequence/Training) - added after a user
asked for it explicitly, since the
column-config UI otherwise gives no reason for Speed's silent absence
from every round dropdown (it's just never in the filtered candidate
list, per `availableFor()`'s `!e.isSpeed` check, 6.24) - unlike Training
mode's `#trainingHint`, which is conditionally shown only for a
non-Speed pick, this one is unconditional: Multimode never supports
Speed, so there's no case where hiding it would be correct.

**Why:** requested as the natural next step after per-round route filtering
(6.22) - once a tablet can be dedicated to one route within one category,
the next ask was dedicating a tablet to *several* categories at once (e.g.
"Boulder 2 Männlich" next to "Boulder 2 Weiblich"). The independent-sequence
requirement came from wanting each column to progress through its own
Quali→Finale arc on its own timeline, not just show one fixed round per
category forever.

**Data model:** `currentSelection = { kind: "multi", host, eventId, entries
}`, where each entry is `{ sequence, sequenceIndex, group, route }` - the
same shape a normal watch selection's sequence/group/route already have,
just one full instance per column instead of one shared instance for the
whole tablet. `sequence` only ever holds `{ type: "round", id }` tokens
(never `"paired"` - that's a Speed-only concept, 6.12, and Speed is out of
scope here).

**Reuses the existing per-round Sequence-mode auto-advance loop, once per
column.** `pollCurrent()`'s catch-up loop (6.10) - fetch the current
sequence entry, check `isRoundFullyFinished()`, advance `sequenceIndex` and
immediately fetch the next entry if there is one - is copied almost exactly
into `pollOneMultiColumn(entry, token)`, just scoped to one column's own
`entry.sequenceIndex` instead of the single global `sequenceIndex`.
`pollMulti()` runs one `pollOneMultiColumn()` per column **in parallel**
(`Promise.all`) and only renders once every column has resolved, so columns
with different response times don't visibly pop in one at a time on every
3s tick. Verified live (mocked `isRoundFullyFinished()` to report only one
specific column's round as finished): that column's `sequenceIndex`
advanced and its block switched to showing its next round, while the other
column's `sequenceIndex`/displayed round were completely unaffected - proof
the two columns' progress is genuinely independent, not just visually
separated.

**Group-tab/route-tab/Boulder-toggle functions had to become containerized**
(a real refactor, not additive-only): `renderGroupTabs()`, `renderRouteTabs()`,
`renderBoulderModeToggle()`, and `filterRoutesBySelection()` used to write
straight into the singleton `el.groupTabs`/`el.routeTabs`/`el.boulderModeRow`
and read/write `currentSelection.group`/`.route` directly - fine when there's
only ever one round on screen, broken once Multimode needs up to 5
independent copies of the same controls. All four now take an explicit
`container` (and, for the tab functions, a `sel` object to read/write
`.group`/`.route` on) - `renderBoard()`/`renderTrainingBoard()` pass
`el.groupTabs`/`el.routeTabs`/`el.boulderModeRow` and `currentSelection`
explicitly (previously implicit), `renderMultiBoard()` passes a freshly
created `<div>` per column and `entries[i]` instead. Behavior for the three
pre-existing modes is unchanged - purely a signature change, verified by
re-running the Single round / Sequence / Training flows after the refactor.

**Setup-screen: pick a column count first, then one dedicated config card
per column, all visible and editable at once** (redesigned three times now
- see below for each). `#multiCountTabs` (2/3/4/5, same `.mode-tab` pill
style as the discipline mode tabs) sets `multiColumnCount`;
`renderMultiColumnsConfig()` rebuilds `#multiColumnsConfig` from
`multiColumnDrafts` (one `{ items }` per column - see the field-level
comment above the `let multiColumnDrafts` declaration for the full state
machine) - one `.multi-column-config` card per column, each with its own
"+ Add Sequence" button and its own small round list (remove-only, no
drag-reorder - a column's rounds are added in the order they should play).

**A fresh column always starts empty - "+ Add Sequence" is the only way to
add a round, including the first one.** This is the third iteration of
this specific point, reversing the second one: the very first version
required a click just to *confirm* a column's first round (unwanted
friction for "one round per column, no sequence"); the second version
fixed that by auto-picking the first available round with no click at all,
as soon as a column existed - but that read as the setup screen silently
deciding for the user, reported live after a screenshot showed every fresh
column expected to render with nothing pre-filled, just its "+ Add
Sequence" button. The auto-seed-from-nothing branch was removed entirely
(not just hidden behind a flag) - a column with zero items is never
touched by `renderMultiColumnsConfig()` until the user clicks "+ Add
Sequence" for it. What the second version got right is kept: once a
column *has* an item, editing it needs no separate confirm step for any
row - each item in `draft.items` renders as its own `<li>` with its own
live `<select>`, and changing any row's dropdown updates that row
immediately via its own `change` handler. "+ Add Sequence" (never "+ Add
round" - there's no separate first-pick-confirm step to word differently)
only ever *appends a new row*, pre-filled with the first round not already
used elsewhere in that same column - never a duplicate by default. (This
"live dropdown per row, no shared add-target" shape is itself carried over
from an even earlier fix: a version where only the first step had its own
dropdown and "+ Add Sequence" blindly appended whatever the one shared
dropdown currently showed - reported live as silently duplicating the step
already there if you clicked without changing the dropdown first.) Every
row's own `<select>` also excludes whichever round every *other* row in
that column is already using (always including its own current value, so
the value it's currently showing is never missing from its own option
list) - a round can't be picked twice in one column's sequence, prevented
by not offering it, the same "prevent by not offering, not by validating
after" philosophy the discipline filtering below already uses. "+ Add
Sequence" disables itself once every round for the locked discipline is
already used in that column (rare, but a silent no-op there would read as
a broken button - the same lesson the very first "Show Multimode" bug
taught).

**Invalid picks are prevented by not offering them, not by validating
after the fact.** Each column's `<select>` only ever lists entries that are
(a) not Speed and (b) match whichever discipline is already locked
Multimode-wide - so there's no error message to show for the common cases
anymore (no `fetchRoundJson()` round-trip needed either, which matters
since this now has to react instantly to every dropdown change, not just a
button click). `entries[]` (from `populateRounds()`) carries an `isBoulder`
flag alongside `isSpeed`, both derived from `format_identifier`'s prefix -
confirmed for both Speed and Boulder across every fixture in AGENTS.md's
table. Lead is inferred by elimination ("not Speed, not Boulder", and this
app has exactly three disciplines) rather than guessed from its own
prefix, keeping AGENTS.md rule 2 (never guess unverified API field values)
intact - Lead's own prefix pattern was never confirmed, only ruled out by
what it isn't.

**The discipline lock is per column, not Multimode-wide** (6.24 - reverses
an earlier design; see below). `renderMultiColumnsConfig()`'s
`availableFor(excludeIndex)` derives a column's lock fresh on every render,
scoped to *that column's own* `draft.items` only: it looks at any item in
the column other than the one at `excludeIndex` (`.find((_, i) => i !==
excludeIndex)`) and, if one exists, filters entries down to that item's
discipline; otherwise (no other item in this column yet) it returns every
non-Speed entry, unfiltered. Called per row with that row's own
`itemIndex` as the exclusion (so a row is filtered to match *the column's
other* items, never itself) and once more with `-1` for "+ Add Sequence"
(matches no real index, so it effectively reads "any existing item" -
equivalent to the column's first item once one exists). The net effect: a
column's very first pick - whichever row adds it, since a column with zero
items imposes no lock - is free to be either Lead or Boulder; once it
exists, every *other* row and every future "+ Add Sequence" in that same
column locks to that discipline, keeping a "Quali -> Finale" chain from
silently jumping disciplines mid-column, while a *different* column is
completely unaffected and can independently commit to the other
discipline. Two Boulder rows in the row-loop above still exclude each
other's `roundId` (never their own discipline) via the pre-existing
`usedElsewhere()` - discipline locking and roundId de-duplication are
separate, independent filters applied together.

**Each column shows its own "Next: …" line once it has a real sequence
built** (`entry.sequenceIndex < entry.sequence.length - 1`), mirroring
`updateNextInSequence()`'s single strip for normal Sequence mode (6.19) -
same reused `getRoundLabel()`/`roundLabelCache` (a round's category/round
name never changes within a session, so caching it is safe indefinitely),
same "one-off lookup after the synchronous render, not part of the 3s poll
payload" split, same `pollToken`-based staleness guard against a
slow-resolving lookup landing after a newer tick already moved that column
on. `updateMultiNextLabels(entries)` is the per-column version, patching
each column's own `.next-in-sequence[data-column-index]` placeholder
independently rather than one shared element.

**A column doesn't need a round configured at all** - deliberately relaxed
after the first version required every column to have at least one round
before "Show Multimode" would do anything, which turned out to be too
rigid: a tablet is often set up ahead of time with more columns reserved
(matching a fixed number of physical stations) than there are
currently-known categories to fill them with. `pollOneMultiColumn()`
short-circuits on an empty `entry.sequence` (no fetch attempted - there's
nothing to fetch) and returns `{ empty: true }`;
`renderMultiBoard()` renders that column with just its "Column N" heading
and the same "Round finished" placeholder (`.lane-finished`, same text) an
actually-finished round already gets elsewhere - deliberately reusing that
exact visual rather than inventing a separate "not configured" state, so
an empty column reads as "nothing more to show here right now," not as
broken. "Show Multimode" only blocks (`showError()`) if literally *every*
column is empty, which would just be an empty board. The `multi` URL
param's empty-sequence entries (`roundId1+roundId2` field left blank) are
no longer filtered out during parsing either - an empty column is a
legitimate, sharable configuration, not noise to discard.

**Columns are laid out side by side in a responsive grid, not stacked.**
`renderMultiBoard()` wraps every `.multi-block` in a `.multi-columns`
container (`display: grid; grid-template-columns: repeat(auto-fit,
minmax(320px, 1fr))`) - the same `auto-fit`/`minmax` pattern
`.lanes-grid` already uses for lane cards within one round (5.6/6.6), one
level up. On a wide enough display every column sits in one row (the
actual point of Multimode: see every category at once); on a narrower one
columns wrap onto further rows rather than shrinking below 320px, and
below 640px it collapses to one column per row entirely (same breakpoint
`.lanes-grid` uses). Each `.multi-block` is its own bordered card (not
filled the same color as the `.lane` cards it contains, so those still
read as distinct against it) - replaced the single-column version's
plain stacked-with-a-divider look, which only had to separate blocks in
one dimension. `.multi-columns` deliberately does **not** set
`align-items: start` (a real bug, fixed after a live report with a
screenshot circling it) - columns in the same row essentially never have
identical content length (one with a "Next: …" line, one without; a
Boulder round with 4 boulders next to one with 3), and `start` sized each
`.multi-block` to only its own content, so the bottom borders across one
row landed at different heights - the shared gutter between two
unevenly-tall columns was only bordered on one side below the shorter
one's edge, reading as an inconsistent margin. Left at the grid default
(`stretch`), every card in a row shares the tallest one's height instead,
with the extra space just trailing empty inside the shorter ones - the
normal look for any card grid with variable content.

**Card text inside `.multi-block` is deliberately smaller than everywhere
else in the app**, on fixed `rem` sizes rather than the normal cards'
`clamp(...vw...)` - a column can be as narrow as the 320px grid floor
above, and vw units scale off the *whole viewport*, which has no relation
to how wide one column actually ends up once several sit side by side (a
vw-based size would render huge on a wide screen carrying 5 narrow
columns). Sized so at least ~25 characters fit on one line even at that
320px floor (verified via canvas `measureText()` against the actual
rendered card width, not eyeballed) - the request behind this was
explicitly that the smaller size stay scoped to Multimode only, so every
selector is qualified `.multi-block .lane ...`, one level more specific
than the equivalent `.lanes-grid--single` "single route" bonus-size rule
(6.22) so it always wins regardless of source order - a Multimode column
filtered down to one route doesn't blow back up to that bonus's much
larger size, which was tuned for a lane owning the *entire* screen, not a
narrow column among several.

**A column's own inner `.lanes-grid` could overflow past the column's own
border (a real bug, reported live with a screenshot: "einzelne Anzeigen
von Routen/Bouldern über die Card gesamt raus").** `.lanes-grid` (5.6/6.6)
reuses `grid-template-columns: repeat(auto-fit, minmax(320px, 1fr))`
unchanged wherever it's used, including inside a `.multi-block` - but a
Multimode column can itself be as narrow as `.multi-columns`'s own 320px
floor, and after `.multi-block`'s own `1.25rem` padding plus its `1px`
border on each side, only ~278px of content width is actually left for
that inner grid, less than the 320px it demands even for a *single*
track. With no `overflow: hidden` on `.multi-block`, the inner grid simply
rendered wider than its container and visibly poked out past the border
instead of wrapping or clipping - confirmed by measuring
`scrollWidth > clientWidth` on the block (340px vs. 319px in the
reproducing case) before the fix, and `scrollWidth === clientWidth`
after. Fixed by giving `.multi-block .lanes-grid` its own, smaller floor
(`minmax(260px, 1fr)` - comfortably under the ~278px worst case, still
qualified specific enough to win over the base `.lanes-grid` rule) rather
than touching the shared, unscoped `.lanes-grid` rule everywhere else in
the app relies on. Multiple boulders/routes can still sit side by side
within one column once it's wide enough for that - only the hard minimum
per track changed, not the auto-fit behavior itself. Verified live at
several widths (a 3-column selection narrow enough to force every column
down to its own 320px floor, and the same selection at a much wider
viewport) - no overflowing element found by scanning every descendant of
every `.multi-block` for a bounding box wider than its block.

**URL encoding (`multi` param):** comma-separated columns, each
`roundId1+roundId2~group~route1+route2` - three `~`-separated fields (empty
stays empty), `+` doubles as both "join a column's own round sequence" and
"join several selected route names" within their respective fields, which
is unambiguous only because `~` already splits the three fields apart
first. `sequenceIndex` is never encoded/persisted, same reasoning as the
top-level `sequenceIndex` (6.10/6.4) - it always restarts at 0 and the
catch-up loop in `pollOneMultiColumn()` re-converges on the right round
within one poll, verified live via a direct deep-link open mid-event.

**A column's fetch failure doesn't blank the whole board:**
`pollOneMultiColumn()` catches its own errors and returns `{ error }`
instead of throwing; `renderMultiBoard()` renders a small inline error
message in just that one `.multi-block` and leaves the other columns
rendering normally - one broken/deleted round shouldn't take down a tablet
showing several other, unrelated categories.

**Two regressions found and fixed during review, both the same class of
bug** (a shared/dynamically-created element left in whatever `hidden` state
its last render happened to leave it in, instead of getting an explicit
default every render): `renderTrainingBoard()` and `renderPairedBoard()`
never reset `#boulderModeRow`, so a Boulder final round's Intervall/World
Series toggle, once shown, stayed visible (and clickable) after switching
to a Speed Training session or a paired Speed sequence - neither of which
can ever be Boulder. And `renderMultiBoard()`'s per-column `groupTabsEl`
had no explicit default `hidden` state, so a column whose round never
triggers `renderGroupTabs()` (i.e. anything but a multi-group Boulder round
- in particular every Lead round) was left with an empty, visible
container taking up its CSS margin as a blank gap. Both fixed by giving
the element an explicit default (`hidden = true`) at creation/reset time,
matching the pattern `renderBoard()` already used for its own singleton
elements - a reminder that every render function touching a shared or
freshly-created toggle/tabs container needs its own unconditional default,
not just the branch that shows it.

**A third regression, from the first version of this setup screen: a
visibility/guard mismatch.** `#watchMulti` lived inside `#multiRow`, shown
as soon as one column was saved - but its click handler required at least
2 and just `return`ed otherwise, with zero feedback. A user who saved
exactly one column and clicked "Show Multimode" saw nothing happen at all,
indistinguishable from a genuinely broken button (reported live as "the
buttons don't work"). The count-picker redesign above eliminates this bug
*by construction*, not just by patching it - `multiColumnCount` can never
be below 2 (the picker's lowest option), so "Show Multimode" clicked with
an incomplete configuration always has a specific, nameable column to
point at, never a count-based dead end. Worth remembering the general
lesson even so: a button's *visibility* condition and its *handler's own*
guard condition must match, or the mismatch reads as a silently broken
button, not a disabled/nudging one.

**A fourth regression, found only by re-testing every rejection path after
a fresh page reload rather than trusting the first pass: Multimode's Speed
rejection never actually fired.** `populateRounds()`'s `entries[].roundId`
was left as the raw number `round.category_round_id` from the results.info
API, while every other roundId in this app - URL params, `<select>`
values, sequence tokens - is a string (browsers stringify `<select>`
values; `URLSearchParams` always returns strings). The Multimode
discipline-lock lookup, `entries.find(e => e.roundId === roundId)`, used
strict equality and so silently never matched anything. Since `meta` was
therefore always `undefined`, the cheap `meta?.isSpeed` pre-check could
never trip - worse, if a Speed round was the *first* one added to a
Multimode column (`multiDiscipline` still `null`), the fetch-based
discipline check's `if (multiDiscipline && ...)` guard was also false, so
the round was accepted outright and `multiDiscipline` got locked to
`"Speed"` - the exact rule Multimode is supposed to enforce, silently
bypassed. Fixed at the source rather than patching the one comparison
site: `entries[].roundId` is now `String(round.category_round_id)`,
consistent with every other roundId in the codebase. The general lesson:
when a lookup silently returns nothing and the code has a fallback path
that happens to produce a plausible-looking result anyway (here: the
discipline-fetch path still rejected Speed via `data.discipline`
mismatch, just with the wrong error message, in every case *except* Speed
added first), the bug hides behind that fallback until a fresh look at
each independent path exposes it.

**A fifth and sixth regression, both found by a structured multi-angle
code review rather than a live report:** (5) `renderMultiBoard()` created
`routeTabsEl` without the same default `hidden = true` its sibling
`groupTabsEl` gets right above it - the exact "give every freshly-created
element an explicit default `hidden` state" lesson the "Two regressions"
paragraph above (about `groupTabsEl` itself, from an earlier review pass)
already called out, missed for this second, near-identical element
anyway. A round with no route data at all (`collectRouteGroups()`
returns `[]` - no `routes`, no `starting_groups`) returns from
`renderMultiBoard()` before `renderRouteTabs()` ever runs to hide it,
leaving an empty `<div class="group-tabs">` (with its own
`margin-bottom: 1.25rem`) visibly taking up space above the "No route
data for this round." message. Fixed by giving `routeTabsEl` the same
explicit default. (6) `pollMulti()` unconditionally reported the shared
status line as "Updated ..." every tick, even when every column's fetch
had just failed - `pollOneMultiColumn()` catches its own fetch errors and
returns `{ error }` rather than throwing or returning `null`, so
`pollMulti()`'s only bail-out check (`results.some(r => r === null)`)
never caught it. Every other poll path in the app (`pollRound`,
`pollCurrent`, the paired poll) sets "Connection lost: ..." plus the
`stale` class on the same kind of failure - staff relying on the shared
status line as the one thing to glance at for "is this tablet still
updating" would see a healthy timestamp during a real results.info
outage, with no way to tell short of individually checking every column's
own small error text. Fixed: `pollMulti()` now checks whether every
*configured* (non-empty) column's result carries `.error` and, if so,
reports "Connection lost" the same way the other poll paths do -
recovering back to "Updated ..." automatically the next time any tick
succeeds, same as they do.

### 6.24 Multimode: discipline lock is per-column, not shared across the whole selection

**Decision, reversing part of 6.23's original design:** each Multimode
column now locks its own discipline (Lead or Boulder) independently -
different columns are free to be different disciplines from each other,
e.g. one column showing a Boulder category next to another showing a Lead
category. Only a single column's *own* sequence still has to stay one
discipline throughout (its rounds are meant to be "the same category,
later stage" - Quali -> Finale - not an arbitrary discipline switch
mid-column).

**Why:** the original 6.23 plan explicitly filed "no mixing disciplines
between columns (only Lead or only Boulder, for the whole Multimode
selection)" under "deliberately left out, revisit if needed" - a known,
accepted limitation from day one, not an oversight. Reported live: a user
loaded an event with both Lead and Boulder categories, built a Multimode
selection, and only ever saw Boulder - because the *first* column's first
pick locked every other column to that same discipline for the rest of the
session, silently hiding Lead as an option everywhere else. Since
Multimode's whole point is showing several categories side by side, and a
callzone team often needs to watch one Lead category and one Boulder
category on the same tablet, the cross-column restriction had no real
justification once asked about directly - implemented the "if needed"
revisit.

**Mechanism:** see the `availableFor(excludeIndex)` description in
6.23 above - the lock moved from a single `lockedDiscipline` variable
shared across the whole `renderMultiColumnsConfig()` pass to a per-column
computation that only ever looks at *that column's own* `draft.items`.
This also **simplified** the function: the old shared lock needed two
separate re-check passes per column (documented at length in 6.23's
history) purely to handle a column-by-column accumulation order that no
longer exists once each column is independent - that whole
mid-pass-accumulation machinery is gone, along with the "re-seed an
invalidated single pick" logic it existed to support (nothing *external*
to a column can invalidate its own pick any more, since no other column's
choice reaches it).

**Verified live:** built a two-column selection - column 1 left on its
auto-picked-first-available Boulder round, column 2's own row `<select>`
switched from its own initial Boulder default to a Lead round, then a
second row added to column 2 confirmed as Lead-only (Boulder no longer
offered in that column's own dropdowns once its first pick committed it).
"Show Multimode" rendered both columns correctly side by side - Boulder in
column 1, Lead in column 2, each with its own independent "Next: …"
sequence indicator (6.23). Regression-checked all 4 setup modes
afterward - no change in Single round / Sequence / Training.

### 6.25 Cleanup pass: a stale setup error banner, and merging Sequence/Multimode's row-builder duplication

**A seventh bug, also found by the same structured review:** `setMode()`
never cleared `el.setupError`, so an error shown in one setup mode stayed
on screen after switching to an unrelated one - e.g. click "Show
sequence" with an empty sequence (`showError("Add at least one round to
the sequence.")`), then click the Multimode tab, and the Sequence-mode
error remained visible on top of the now-showing Multimode config UI
until something else happened to call `showError()` again. Fixed by
clearing the error in the mode-tab click listener itself
(`showError(""); setMode(btn.dataset.mode);`), **not** inside `setMode()`
- `populateRounds()` also calls `setMode()` internally, immediately after
it may have just set its own "This event has no categories/rounds."
error, and that call must not wipe its own error back out again. Verified
live both ways: the stale-error scenario above is fixed, and loading an
event with zero rounds still shows and keeps its own error message.

**Reuse cleanup, no behavior change:** Sequence mode's row builder
(`renderSequenceBuilder()`) and Multimode's per-column row builder
(`renderMultiColumnsConfig()`) had independently grown near-identical
code for the same two jobs - both were explicitly built "to match" each
other's interaction pattern (6.10/6.23), and both had already hit the
exact same "+ Add duplicates what's already showing" bug independently
before being fixed separately. Extracted three shared primitives: (1)
`usedIdsExcluding(list, excludeIndex, idsOf)` - the generic "collect ids
claimed by every item in `list` except the one at `excludeIndex`" used by
both `usedInSequenceBuilder()` (Sequence mode, where `idsOf` returns both
`aId`/`bId` for a paired entry) and Multimode's own `usedInThisColumn()`
(always a single `roundId`); (2) `buildRoundSelect(candidates, excluded,
currentRoundId, onChange)` - one live `<select>`, options filtered by
`excluded` minus the row's own current value, wired to call `onChange`
when the user picks something different; (3) `buildRemoveButton(ariaLabel,
onClick)` - the shared "×" row-remove button. A paired entry's own extra
constraint (each side additionally excludes the *other* side's current
value) is layered on top by `buildSide()` adding one more id to the
`excluded` set passed into `buildRoundSelect()`, rather than being a
separate implementation. **If a row-level bug is found in one mode's
picker, it is already fixed in the other's** - there's exactly one place
each of these three behaviors lives now, not two near-identical copies to
keep in sync by hand.

Two small pieces of dead state were also removed while touching this
code: `renderMultiColumnsConfig()`'s unused `host` parameter (threaded
through five call sites, never read in the function body), and Multimode
draft items' write-only `label` field (`{ roundId, label, discipline }` -
`label` was written on every edit but never read anywhere; row `<option>`
text is always rebuilt fresh from `entryLabel()` against live `entries`,
and the "Show Multimode" payload only ever uses `roundId`). Both
confirmed dead via a full-file grep, not just a local read, before
removal.

### 6.26 `.mode-tabs` wraps instead of overflowing on narrow phones

**A real bug, reported live with a phone screenshot: a paired-entry
button that exists and works looked "missing" on a phone but not a
laptop.** Root cause turned out to be unrelated to the paired-entry
feature itself (`#pairedEntryHint`/`#addPairedToSequence` render
correctly on mobile widths, verified by reproducing the report's exact
viewport, ~412px, locally) - `.mode-tabs` (`display: flex` with no
`flex-wrap`) was the real culprit **once traced further**: four pill
buttons (Single round / Sequence / Training / Split View) don't fit
`#modeTabs`'s row on a narrow phone, and with no wrap and no
`overflow-x`, the last tab(s) simply render past the visible viewport
edge with nothing to indicate more content exists off-screen. Fixed with
`flex-wrap: wrap` on the shared `.mode-tabs` class (also used by
`#multiCountTabs`, unaffected since 4 short single-digit pills never
need to wrap). Verified at the reporting device's approximate viewport
(412×915) and at the Browser pane's own narrower default width - tabs
wrap onto a second row cleanly at both, nothing clipped.

**The actual paired-entry report itself was very likely stale phone
cache, not a bug** - re-tested at the exact same viewport width with the
current code and the button/hint render correctly, and the two devices
being on the same server/event rules out a data-availability difference.
Noted here because the fix that *was* found (`.mode-tabs` wrapping) is a
real, separate, worthwhile fix - but it may not be the actual explanation
for what the user saw, and a hard-refresh/private-window check on the
reporting device is the next step if the button is still reported
missing after this fix ships.

### 6.27 Ko-fi donate widget in the footer, disclosed under Legal Information

A "Support me" floating donate button (Ko-fi's own `overlay-widget.js`,
type `floating-chat`) is embedded via two `<script>` tags placed inside
`<footer class="setup-footer">` in
[index.html](public/index.html), right after the `<details class="legal">`
block. **Its DOM position doesn't control where it appears** - Ko-fi's
widget is `position: fixed` and renders as a floating pill in a
screen corner regardless of where the `<script>` tags sit in the markup;
they live in the footer only because that's the most sensible place to
keep donation-related markup next to the other footer links, not because
it affects layout. The inline `draw()` call is guarded behind
`if (window.kofiWidgetOverlay)` since ad blockers commonly block
`storage.ko-fi.com` by name - without the guard, a blocked script would
throw a `ReferenceError` in that inline script tag (harmless in practice,
since a thrown error in one `<script>` tag doesn't stop the next one -
`app.js` still runs fine - but a needless console error for something
this optional).

**The widget must only show on the setup screen, never on the board or
controller view** - reported after the button stayed visible while
watching a round. Root cause: Ko-fi's script appends its floating button
(`<div id="kofi-widget-overlay-<random-uuid>">`) as a **direct child of
`<body>`**, not inside the footer it was loaded from - so hiding `#setup`
(a `<header>` further up the tree) has no effect on it at all, since it
isn't a descendant. Fixed with a third inline script, `<body>`-scoped,
independent of `app.js`'s own state: one `MutationObserver` watches
`document.body`'s children until the randomly-IDed Ko-fi container
appears (its ID isn't known ahead of time and the widget can finish
loading asynchronously, well after `#setup` has already been hidden - the
common case for a shared board/control link, which skips the setup screen
entirely via `readUrlSelection()`), then a second `MutationObserver`
mirrors `#setup`'s own `hidden` attribute onto that container's
`style.display` from then on. Deliberately doesn't touch `app.js` or
`el.setup.hidden` at all - mirroring the attribute directly means this
keeps working regardless of how/when `app.js` toggles `#setup`, with no
extra call site to remember at every current or future place that does
so.

Loading that script transmits technical data (IP address, browser/device
info, referring page) to Ko-fi immediately on every page load, not just on
click - confirmed via Ko-fi's own privacy policy
(more.ko-fi.com/privacy). This is materially different from the
"Request a Feature" Google Forms link (6.20's "Externe Links" paragraph),
which only sends data once a visitor actively clicks through. Because of
that, the previously blanket "no cookies, no tracking" claim in
Datenschutzerklärung was narrowed to "no cookies/tracking **we** set
ourselves", and a new "Spenden-Button (Ko-fi)" paragraph was added
disclosing the third-party data flow, Ko-fi's registered UK address, the
legitimate-interest legal basis (Art. 6 Abs. 1 lit. f DSGVO - funding
server costs), and the fact that Ko-fi itself is *not* the payment
processor: actual payments run through whichever provider the donor picks
on Ko-fi's own page (PayPal or Stripe), so this site and its operator
never see payment data. This is a good-faith disclosure based on Ko-fi's
published policy, not a lawyer-reviewed legal opinion - see it re-checked
if the donate feature grows beyond a single floating button (e.g. if a
consent banner becomes necessary because Ko-fi's cookies turn out to be
non-essential).

### 6.28 Training mode hint stays visible for the whole time the mode is active

`#trainingHint` ("Training mode is designed for Speed rounds only...")
used to hide itself the moment a Speed round was selected or eligible,
via `el.trainingHint.hidden = !opt || isSpeed` in
`updateTrainingEligibility()` ([app.js](public/app.js)) - meaning it only
ever appeared as an implicit "no Speed rounds in this event" error, not as
a general explanation of what Training mode is for. Since
`populateRoundSelect()` already silently pre-filters `#roundSelect` to
Speed-only entries the moment Training is the active mode (so Lead/Boulder
rounds simply never appear in that dropdown, without saying why), staff
switching into Training mode had no explanation for the shorter list.
Fixed by unconditionally showing the hint whenever `currentMode ===
"training"` (mirroring the always-visible Split View hint added in
6.23), while keeping the *button*-disable logic (`el.startTraining.disabled
= !isSpeed`) unchanged and still tied to the actual selection.

### 6.29 Round title centered to dodge iOS Safari's fullscreen-exit "X"

Reported with a phone screenshot: on iOS, after entering kiosk mode (6.7 -
`requestFullscreen()`), Safari overlays its own small fullscreen-exit "X"
control in the top-left corner of the screen, on top of page content -
there is no way for a web page to reposition or hide this control. Since
`.round-title` sat left-aligned right next to `#backBtn` in
`.board-topbar`, the start of the round name (e.g. "U19 Men") rendered
directly underneath that system "X" and was unreadable. Fixed with
`text-align: center` on `.round-title` in
[styles.css](public/styles.css) - `flex: 1` already gives it the full
remaining width of the topbar, so centering moves the actual text away
from both corners without any structural change to `.board-topbar`'s
flex layout or its other children.

### 6.30 "About" footer entry: why the donate button exists, plus a link to the User Guide

A third footer `<details class="legal">` block (reusing the same
collapsed-by-default styling as "Legal Information", no new CSS needed),
titled "About", sits between "Request a Feature or Send a Message" and
"Legal Information" in [index.html](public/index.html). It exists mainly
to give the Ko-fi button (6.27) context - without it, the floating
"Support me" button has no explanation for why it's there. Content is the
user's own short blurb about the project being free with ongoing hosting/
development costs, plus a link to `user-guide.pdf`.

That PDF is the existing, already-current English User Guide (a `.docx`
authored and maintained outside this repo, exported to PDF) - copied
as-is into `public/user-guide.pdf`, served by the same
`express.static(public)` middleware ([server.js](server.js)) that already
serves `index.html`/`app.js`/`styles.css`. Deliberately **not**
transcribed into the page's own HTML: the guide's content already has to
be kept in sync with the app in one place (the German
`.docx` manual maintained separately, most recently revised for the
Split View rename/paired-entry rewrite), and inlining an English copy
into `index.html` would make it two places instead of one. Linking to the
existing, current PDF avoids a third copy to keep in sync. Consequence
worth knowing: the PDF is a ~5.3 MB binary checked into git, and every
future re-export (whenever the guide's content changes) adds another
full copy to git history - fine at this scale, but don't reach for
`git filter-repo`/history rewrites over this without asking first if it
ever becomes a real concern.

### 6.31 `isElimination` matches any `speed_elimination_ifsc_*` year, not just `_2026`

**A real, confirmed production bug, found while investigating a live
report** ("+ Add paired entry" never showing up for a specific real
event): `isElimination` (`populateRounds()`, [app.js](public/app.js)) used
an exact-string match, `round.format_identifier ===
"speed_elimination_ifsc_2026"` - but that's only the identifier our
`dav-stage` test fixtures happen to use. Verified live against a real,
currently-running production event on `dav.results.info` (event 2069,
2026-09-05, "KidsCup Hessen Finale 2026") that all five of its Speed
finals instead report `format_identifier: "speed_elimination_ifsc_2023"`
- structurally identical `speed_elimination_stages[]` (same stage names,
same heat/ascent shape), just an older rules-year identifier still very
much in live use. Since `eliminationCount` (§6.12) is a straight count of
`isElimination` entries, every event using the "_2023" identifier had
`eliminationCount === 0` - "+ Add paired entry" and `#pairedEntryHint`
were hidden for the entire event, permanently, no matter what staff did
with the sequence builder. This is exactly why the live report described
it as the button "never coming back after deleting all sequence
entries" - it was never there to begin with, since the only fixture data
this had ever been checked against (`dav-stage`) exclusively uses
`_2026`.

**Fix:** prefix match instead of exact match -
`format_identifier?.startsWith("speed_elimination_ifsc_")` - the same
style already used for `isSpeed`/`isBoulder` just above it, and forward-
compatible with whatever year identifier results.info introduces next
without needing another hunt-and-fix cycle. Verified live against both
the real "_2023" production event (button now appears, paired entry
built and displayed correctly) and the existing "_2026" stage fixtures
(unaffected, still works).

### 6.32 "Skip to next" - a manual backup for a sequence entry that never resolves as finished

**Problem this solves:** `isRoundFullyFinished()`'s Speed path requires
the bracket's last heat to reach a definite outcome (§5.2/§6.12's
`heatIsDone()`) before advancing Sequence mode to the next entry. Reported
live as a Speed final occasionally appearing to "get stuck" and not hand
off to the next queued category. Investigated against the exact reporting
event (2069) once its Speed finals had actually finished - every heat,
including the one edge case (a `dns`-decided Small Final), *did*
eventually resolve correctly, so no deterministic root cause reproduced
in the post-mortem data. Most likely explanation: a genuine, if brief,
mismatch between what's visibly happening at the wall and what
results.info has confirmed yet (e.g. a walkover/no-show not immediately
flagged with `dns`/"NOT STARTED" by whoever's entering results) - the
same class of "data hasn't caught up to reality yet" gap already known
for paired entries (§6.12's stuck-heat discussion), just for a plain
sequence entry, which - unlike a paired entry's "⇄ Switch category now" -
had no manual override at all.

**Deliberately not an automatic timeout.** A `STUCK_TIMEOUT_MS`-style
watchdog was already tried for the paired-entry case and explicitly
removed by request (§6.12) - the display should only ever move on a
genuine confirmed completion or a human choosing to, never silently on
its own. This extends that exact same accepted principle to plain
sequence entries instead of re-litigating it.

**Implementation:** `#nextInSequence` (the "Next up: …" strip, §6.19) now
also carries a "Skip to next →" button (`#skipToNextBtn`,
[index.html](public/index.html)), always shown together with the strip -
so it's only ever offered when a next entry genuinely exists
(`updateNextInSequence()`'s own visibility condition, unchanged). Its
click handler is the same two lines `pollCurrent()` itself already runs
when a round finishes naturally: `sequenceIndex++; pairedState = null;`,
followed by an immediate `pollCurrent()` call so the new entry renders
right away instead of waiting for the next 3s tick. Works identically
whether the current entry is plain or paired - clicking it during a
paired entry moves past *both* interleaved categories at once (distinct
from "Switch category now", which only toggles which of the two is
currently shown at the same sequence position) - verified live: with a
paired entry active (`#pairedBar` visible, "Switch category now" button
present) followed by a plain entry, clicking "Skip to next" correctly
hides `#pairedBar` and advances straight to the plain entry. `#nextInSequenceLabel`
is a new inner `<span>` so `updateNextInSequence()`'s label rewrite
(`innerHTML = ""` + rebuild) no longer wipes out the button sitting next
to it - previously both the label and the button would have been the
same element's `innerHTML`.

### 6.33 Up/down reorder buttons - a touch-friendly addition alongside the existing drag

**Problem:** the Sequence-mode builder's reordering has only ever worked
via native HTML5 drag-and-drop (`draggable`, `dragstart`/`dragover`/`drop`
on each `<li>`, §6.10). That API is fundamentally mouse-shaped - iPad/iOS
Safari (and touch browsers generally) don't fire `dragstart` from a touch
gesture for an arbitrary element at all, so reordering was effectively
unusable on the tablets this app is mainly used from.

**Fix, deliberately additive rather than a drag rewrite:** each row now
also has "▲"/"▼" buttons (`buildMoveButton()`, next to `buildRemoveButton()`
in [app.js](public/app.js)) that swap the item with its neighbor in
`sequenceBuilder` and re-render - the exact same one-line array swap a
native drag-drop already does, just triggered by a click instead of a
drag gesture. Disabled (not hidden) at whichever end of the list a
direction doesn't apply to. The existing drag wiring is completely
untouched - both mechanisms coexist, a mouse user can keep dragging, a
touch user gets a guaranteed-working alternative. Considered and rejected:
rewriting drag itself on Pointer Events (works on touch too, but far more
code - scroll-vs-drag disambiguation, auto-scroll near list edges, visual
drag feedback - for lists that are typically only a handful of entries
long, where simple buttons are more than fast enough). Verified live:
reordering via the buttons updates both the visible order and disabled
states correctly, "Show sequence" then plays the rounds back in the new
order, and native mouse drag still works unchanged.

`.sequence-controls` groups the three buttons (▲/▼/×) as one flex-shrink-proof
unit in [styles.css](public/styles.css), so `.sequence-item`'s own
`space-between` two-child layout (select/pair on one side, this group on
the other) didn't need restructuring for the two new buttons.

### 6.34 Cross-mode poll-token invalidation - a real crash, found by a full-codebase review

**The bug:** `pollToken`/`trainingPollToken` (6.13, and the staleness-guard
comment near `pollCurrent()`) only ever got bumped by the poll functions
themselves (`pollCurrent()`, `pollMulti()`, `pollTrainingIndex()`) - never
by `startWatching()` or `goBackToSetup()`, the two places that actually
change which mode is active. Both `pollCurrent()`/`pollMulti()` share one
counter (`pollToken`) and training uses a completely separate one
(`trainingPollToken`), so switching modes never invalidated whichever kind
of poll the OLD mode was using unless the NEW mode happened to use the
same counter. Concretely: Split View -> Training left a still-in-flight
`pollMulti()` call free to land later, pass its now-stale-but-untouched
`pollToken` check, and call `renderMultiBoard(currentSelection.entries,
...)` with `currentSelection` already reassigned to the training selection
(no `.entries` property) - `entries.forEach(...)` on `undefined` throws,
crashing the render on what may be an unattended wall-mounted tablet. The
reverse direction (Training -> Watch/Multi) had the same gap for
`trainingPollToken`, non-crashing but capable of briefly rendering stale
training data over the just-started board.

**Fix:** `startWatching()` and `goBackToSetup()` now bump **both** tokens
unconditionally, every time, regardless of which mode is being entered or
left - simpler and more robust than figuring out per-transition which one
actually needs it (and correct for every current AND future mode
combination, not just the two directions that happened to be reported).
Verified live: patched `fetch()` to delay every `/api/round/` response by
2s, started a `pollMulti()` tick, then immediately switched to Training
mid-flight (before the delayed fetch resolved) - no error, no stale
content; the delayed `pollMulti()` call's eventual resolution was
correctly discarded, and the Training board rendered its own fresh data
once its own (also-delayed) fetch completed.

### 6.35 Falsy-zero bib number bug

`athleteLine()` and `heatAthleteLine()` used `athlete.bib ? \`#${bib} · \`
: ""` - a bare truthiness check that silently drops the "#0 · " prefix for
a legitimate bib number of `0` (numeric zero is falsy; `athlete.bib` in
every real sample seen so far has been a non-empty numeric-looking string
like `"208"`, but nothing guarantees results.info never sends a literal
`0`). Fixed to `athlete.bib != null && athlete.bib !== "" ? ... : ""` in
both places - explicit "missing" checks instead of relying on JS
truthiness, no behavior change for every bib value seen in practice so
far.

### 6.36 server.js hardening: host allowlist, numeric ids, cache touch, error sanitization

Four related fixes to [server.js](server.js), all found by the same
full-codebase review, none changing any endpoint's normal-case behavior
(verified live against real event data both before and after):

- **`requireHost` now checks `Object.prototype.hasOwnProperty.call(HOSTS,
  host)`, not a bare `!HOSTS[host]` truthiness check.** `HOSTS` is a plain
  object literal, so a truthiness check also (wrongly) passes for
  inherited `Object.prototype` property names like `"constructor"` or
  `"toString"` - `GET /api/event/constructor/123` used to slip past the
  allowlist and blow up downstream with a raw `TypeError` once `HOSTS[host]`
  resolved to the `Object` constructor function. Verified live: now a
  clean 400 `Unknown host "constructor"`.
- **`eventId`/`roundId` must match `/^\d+$/`** (`requireNumericId()`
  middleware, applied to all four `:eventId`/`:roundId` routes including
  both training endpoints) - every real id this app has ever seen (AGENTS.md's
  fixture table) is a plain positive integer, spliced unvalidated into the
  upstream URL before this fix. Rejecting anything else up front closes
  off path/query injection against the upstream host via a crafted,
  percent-encoded id (e.g. `123%3Ffoo=bar` decoding into an injected query
  string). Verified live: `/api/round/stage/abc` now 400s;
  `/api/round/stage/13739` still 200s exactly as before.
- **Cache entries are "touched" on a hit** (`cachedFetch()`: delete + re-set
  the same key on a cache hit, moving it to the end of the `Map`'s
  insertion order) - the eviction below it always drops the *front* of
  that order, so without this a frequently-polled key sitting near the
  front from having been inserted early could be evicted before a
  rarely-reused one just because of insertion order, despite the "LRU-ish"
  framing in the original comment. Low real-world impact given the short
  TTLs (3s/20s) but a genuine correctness gap in what the code claimed to
  do.
- **Non-HTTP errors get a generic message instead of the raw
  internal one** (`sendUpstreamError()`) - only `err.status` (set by
  `upstreamJson()` for a real, well-formed upstream HTTP response, e.g.
  `Upstream 404 for ...`) is echoed back verbatim now; anything else (a
  malformed-URL `TypeError`, a network-level failure) gets a generic
  "Upstream request failed" and is logged server-side instead, so a client
  never sees raw Node/undici internals. A genuine 404/502/etc. from
  results.info itself still passes through with its real status and
  message exactly as before - verified live.

The training endpoints' `roundId` validation narrows but doesn't fully
close the "no auth" griefing surface noted during review (anyone can still
POST real-looking numeric round ids to fill the shared in-memory map) -
deliberately left alone rather than bolting on an authentication system,
since "no account/auth system" is this app's own documented design choice
(6.11), and the training position store is already explicitly ephemeral
and non-authoritative by design.

### 6.37 Distinguishing "the round is gone" from "the network is down", and a more visible stale indicator

**Problem:** every failed poll - a dropped WiFi connection, results.info
being briefly unreachable, and a round genuinely deleted/archived out from
under a watching tablet - rendered the exact same
`"Connection lost: Upstream 404 for /api/v1/category_rounds/.../results"`
text (or equivalent for other statuses). Staff at a live event had no way
to tell "this resolves itself in a few seconds" from "this round doesn't
exist any more, go pick a different one."

**Fix:** `fetchRoundJson()` (and the two ad-hoc training fetches in
`trainingStep()`/`pollTrainingIndex()`) now attach the real HTTP `.status`
to whatever error they throw, and a new shared `describeConnectionError(err)`
turns that into one of three distinct, actionable messages - reused by
every poll path in the app (`pollRound`, `pollMulti`'s aggregate line,
`pollOneMultiColumn`'s per-column text, `pollPairedTick`, both training
poll functions) so the wording is consistent everywhere a fetch can fail:
- `err.status === 404` -> `"This round could not be found on results.info
  anymore - pick a different one."`
- any other real `err.status` (a genuine HTTP response from our own
  server, e.g. a results.info 502) -> `"Connection lost: <the original
  message>"`, same as before
- no `.status` at all (a network-level failure - offline, DNS, the
  `fetch()` call itself rejecting, never reaching a real HTTP response)
  -> `"Connection lost - check the WiFi/network connection."`

Verified live for all three cases, including the real 404 rendering
correctly in the actual status line end to end (not just the helper
function in isolation).

**Also:** `.status-line.stale` was color-only (`color: var(--danger)`) -
the sole indicator that something's wrong, on an app whose entire other
design principle is large, at-a-glance cards meant to be readable from a
few meters away; a WiFi drop could go unnoticed in small, easy-to-miss
corner text. Now also bold with a translucent red background pill, still
proportioned to fit the top bar rather than a full redesign.

### 6.38 Double-click protection: Training's Next/Back and Sequence's "Skip to next"

Neither `trainingStep()` (Training mode's Back/Next, wired to both the
wall-tablet buttons and the remote-control device's buttons) nor
`#skipToNextBtn` (6.32) disabled themselves while their request was in
flight - a rapid double-tap (plausible exactly because clicking gives no
other feedback that the first tap registered, especially on a phone
outdoors under time pressure) fired the handler twice before the first
response came back, silently advancing the roster/sequence by 2 instead of
1. Fixed by disabling the relevant button(s) for the duration of the
request, re-enabling in a `finally` - for `trainingStep()`, all four
Back/Next buttons (wall tablet + remote control) are disabled together,
harmlessly, since only one pair is ever visible per device.

**Regression, reported live and fixed:** the first version of this fix
guarded the re-enable with `if (myToken === trainingPollToken)`, reusing
the same counter `pollTrainingIndex()`'s own passive 1s poll loop also
bumps on every tick, completely independent of whether a `trainingStep()`
request happened to be in flight. Under fast repeated tapping (or just
unlucky timing - any POST slower than the 1s interval), the passive poll's
next tick could bump `trainingPollToken` while a `trainingStep()` call was
still waiting on its own POST; when that POST resolved, the stale
`myToken` check failed, and the `finally` block's re-enable was skipped -
**permanently**, since nothing else ever touches `trainingStepButtons`.
Reproduced live by delaying the POST past the next tick: both Back and
Next stayed disabled forever, immune even to a later successful click
(which a disabled button simply swallows) - only a page reload recovered.

**Fixed properly** by decoupling the two concerns that were sharing one
counter: a dedicated `trainingStepPending` boolean now guards the button
disable/re-enable, touched only by `trainingStep()` itself and always
cleared unconditionally in `finally` - safe, because the disabled buttons
already prevent a real overlapping `trainingStep()` call from ever
happening (a click can't reach a disabled button), so nothing needs to
compare against a shared, externally-mutated counter for that any more.
Whether to still *apply* an already-resolved step's result (skip if the
user left this exact training session while the request was in flight) is
decided separately, by capturing `currentSelection` at the start of the
call and comparing by reference afterward - `startWatching()` always
assigns a brand new object to `currentSelection` on every mode switch, so
this is naturally true exactly when the session is still current, with no
extra bookkeeping and no more collision with `pollTrainingIndex()`'s own,
legitimate use of `trainingPollToken` for its own tick-ordering (unchanged).
Verified live: a POST artificially delayed past the next passive tick now
correctly re-enables both buttons once it resolves; 5 rapid sequential
clicks advanced the server-side counter by exactly 5 (no hang, no lost
clicks); 3 near-simultaneous clicks still collapse to a single advance
(the original double-click protection this section is about, unaffected).

### 6.39 Immediate re-poll when the tab/screen becomes visible again

The existing `visibilitychange` listener (6.7) only ever re-acquired the
screen wake lock - the regular `setInterval` poll (3s for watch/multi, 1s
for training) is throttled or fully suspended by browsers while a tab/screen
is backgrounded, and nothing forced a fresh fetch the moment it came back;
the board could sit showing whatever it last fetched before the screen
went dark for however long that was, with no visible indication anything
was stale (the last real fetch had succeeded, so `.stale` was never set).
Now the same listener also fires one immediate `pollCurrent()`/`pollMulti()`/
`pollTrainingIndex()` (whichever the active `currentSelection.kind` needs)
as soon as `document.visibilityState` becomes `"visible"`, but only while
actually watching something (`!el.setup.hidden`) - not on the setup screen.
Verified live by monkey-patching `pollMulti` and dispatching a synthetic
`visibilitychange` event while in Split View: confirmed called.

### 6.40 Mobile layout fixes: Ko-fi/footer overlap, control-link row, Sequence-item touch targets

A batch of confirmed, live-tested (~375-410px viewport) mobile layout
bugs, all in [styles.css](public/styles.css):

- **The Ko-fi "Support me" button (6.27) overlapped "Legal Information"
  in the footer** on a narrow phone - the button is `position: fixed`
  near the bottom-left corner of the viewport, entirely outside
  `.setup-footer`'s own layout flow, so nothing in the footer's own CSS
  could push it out of the way. Fixed with `padding-bottom: 4.5rem` on
  `.setup-footer` - harmless extra space on a wide screen (where the
  button sits far from the horizontally-centered footer text anyway),
  simpler and more robust than a narrow-viewport-only media query.
- **Training mode's "Link to control from another device" row broke
  outright on a narrow phone** - confirmed live: the share input shrank to
  ~28px wide (fully unusable/unreadable) and the QR code was squeezed
  against the viewport edge, because `.share-row` had no `flex-wrap` and
  its long, `white-space: nowrap` label competed with the input, Copy
  button, and QR code for the same single line. Fixed by adding
  `flex-wrap: wrap` to `.share-row` - the label (too long to share a line
  with everything else at this width) now wraps to its own line, leaving
  the input, button, and QR code a full line's worth of room on the next
  one. Verified live: input width went from ~28px to ~101px, and
  `document.body.scrollWidth` matched the viewport exactly (no horizontal
  overflow at all). `.training-controls` (the Back/Next/label row) got the
  same `flex-wrap: wrap` fix for the same underlying reason - it was the
  only other multi-item control row in the file missing it.
- **Sequence-item touch targets were too small and squeezed the round
  name unreadable** - a side effect of 6.33 adding two more buttons
  (▲/▼) next to the existing "×": `.sequence-remove` had *zero* vertical
  padding (~19px tall) and `.sequence-move` was ~21×21px, both well under
  the ~32-40px touch-target guideline, packed with only ~2.4px between
  them; and the extra buttons left less room for `.sequence-item select`,
  which had no ellipsis handling and simply hard-clipped the round name
  with no visual indicator anything was cut off. Fixed by: real vertical
  padding on both button types (~32-36px targets now, verified live),
  widening `.sequence-controls`'s gap to 0.35rem, giving the select
  `white-space: nowrap; overflow: hidden; text-overflow: ellipsis` (shows
  "…" instead of a bare clip), and a 140px `min-width` floor on the select
  combined with `flex-wrap: wrap` on `.sequence-item` itself - so on a
  narrow enough phone the ▲/▼/× group now wraps to its own line below the
  select instead of continuing to squeeze it past readable. Verified live
  at 375px: select shows "BOULDER U1…" instead of an unreadably narrow
  hard clip, with no wrap needed at that particular width once the other
  fixes freed up room; still fits everything on one row up to a point,
  wraps gracefully past it.
- **Long, unbreakable athlete/route names had no `overflow-wrap`** in
  `.lane-heading`, `.card-athlete`, and `.queue-list li` - could otherwise
  force a Multimode column past its grid track's `minmax()` floor and
  visibly overflow the column border, the same overflow class of bug
  already fixed for the grid track width itself (6.23) but not for the
  text content inside it. Added `overflow-wrap: anywhere` to all three.

### 6.41 Split View parity: per-column "Skip to next" and up/down reorder

Found during the same review, by direct comparison with what Sequence
mode had just gained (6.32, 6.33): Split View's per-column "Next: …" strip
had no equivalent manual-advance backup, and its column builder
(`renderMultiColumnsConfig()`, 6.23) had no reorder mechanism at all
(deliberately, at the time - "remove-only... a column's rounds are added
in the order they should play") - but that reasoning predates discovering
that iPad Safari doesn't fire native drag events at all (6.33's whole
premise), so a mis-ordered column previously had no fix short of removing
and re-adding every entry.

Both extended to match, reusing the exact same mechanisms:
- Each column's `.next-in-sequence` strip (`renderMultiBoard()`) now also
  carries a "Skip to next →" button, structurally identical to 6.32's
  top-level one but scoped to that one column's own `entry.sequenceIndex`
  - clicking it advances only that column and re-polls; the other columns
  are completely unaffected, verified live (column 0 skipped forward,
  column 1's own independent position untouched). The label text moved
  into its own inner `<span>` (`updateMultiNextLabels()` now writes there
  instead of the strip's own `innerHTML`) so refreshing the label on each
  tick doesn't wipe out the button sitting next to it.
- Each row in the column builder now also has the same ▲/▼ `buildMoveButton()`
  pair Sequence mode's builder uses, wrapped in the same `.sequence-controls`
  group alongside the existing remove button - same swap-with-neighbor
  mechanism, same disabled-at-the-ends behavior. Verified live: reordering
  a column's rounds via the buttons updates both the visible order and the
  column's actual playback order (confirmed via the resulting "Next: …"
  labels after a skip), with no effect on the other column.

**Also, while comparing button labels across modes:** the Single round
setup screen's primary action button was a bare "Show", while every other
mode names what it does ("Show sequence", "Show Split View", "Start
training") - renamed to "Show round" for consistency. Text-only change, no
id/behavior change.

### 6.42 Sequence mode: next category's startlist preview in the queue list

**Problem this solves:** the existing "Next up: …" strip (6.19) only names
the next category — it doesn't show anyone's actual name, so callzone
staff can't start preparing for the handoff until the switch has already
happened. Requested explicitly, discussed and refined with the user over
several messages before being scoped and planned.

**What it does:** once a lane's own queue list has fewer than 6 real
entries left (the current round is running out), it pads back out to a
virtual 6-real-equivalent total: the real entries, then exactly **one blank
gap**, then enough of the *next* round's own startlist to reach that
virtual 6 (`6 - realCount` preview names) — so 5 real gets 1 preview name,
0 real gets 6. Preview names render dimmed/italic
(`.queue-item--preview`, `styles.css`) until their round is actually live.

**The CLIMBING and NEXT (`atWall`/`onDeck`) cards are never touched — only
the plain queue list below them.** This is a deliberate, discussed safety
boundary, not an oversight: "NEXT" has real operational meaning on this
app's wall-mounted tablets (6.7) - that person gets called to isolation -
so showing a not-yet-live category's athlete there, even briefly, risks
calling the wrong person. `withNextCategoryPreview()` only appends to
`lane.queue`, never touches `atWall`/`onDeck`, and bails out entirely
(`lane.finished`) once a lane shows the "Round finished" placeholder rather
than a queue list at all.

**Gating - only when the lane counts match, no partial/guessed mapping:**
`nextCategoryRoutesFor(visibleRouteCount)` (`renderBoard()`) compares the
CURRENTLY VISIBLE lane count for this round (`routesToShow.length`, i.e.
already after group/route-tab filtering) against the next round's own
default group's route count (`collectRouteGroups(nextRoundPreview)[0]`) -
anything other than an exact match returns `null` and the feature is
silently off for that render. No attempt to map lanes across different
counts or disciplines - explicitly decided against guessing here, matching
this app's general "don't guess API shapes" stance (AGENTS.md §2, applied
here to guessing a lane correspondence instead of a field name). When it
does match, lanes are paired by plain array index (lane *i* of the current
round previews with route *i* of the next round's default group) - no name-
based matching needed since both come from the API's own natural route
order.

**Scope, deliberately narrow for v1:**
- **Sequence mode only** (`currentSelection.kind === "watch"`) - not Split
  View/Multimode, even though its columns are also sequences (6.23).
  `renderMultiBoard()`'s own `buildLane()` call simply doesn't pass the new
  5th parameter (`undefined`), so `withNextCategoryPreview()`'s
  `!previewRoute` check turns the feature off there with no code path
  change needed. Can be extended later the same way "Skip to next" was
  (Sequence first, Split View parity as a separate follow-up, 6.41).
- **Plain sequence entries only** - if either the current or the next
  sequence entry is `type: "paired"` (6.12, Speed-elimination category
  interleaving), the preview is off. Paired entries render via
  `renderPairedBoard()`, a completely separate path from `buildLane()`.
- **The generic `buildLane()` family only** (Lead, Boulder, Speed
  qualification via §5.7) - **not** Speed elimination finals
  (`renderSpeedElimination()`/`buildSpeedLane()`), which render via an
  entirely different function and heat-shaped data. Still covers the main
  real-world case (a Boulder/Lead Qualification → Finals handoff within the
  same category).

**Data flow - reusing the existing "one-off, cached, not part of the 3s
poll" pattern (6.19):** `getNextRoundPreviewData(host, roundId)` mirrors
`getRoundLabel()`'s cache exactly (same rationale: a round's `routes`/
`startlist` never change within its lifetime), but caches the **full**
parsed round object in its own `nextRoundFullCache` Map rather than
widening `roundLabelCache` - keeps `getRoundLabel()`'s existing callers
(the paired-entry "A ↔ B" label, 6.12) untouched. `updateNextInSequence()`
(6.19) is extended to also call this - once per sequence position, guarded
by `nextRoundPreviewKey` (`host:roundId` of whatever `nextRoundPreview`
currently represents) so it doesn't re-fetch or re-render every 3s tick
once settled - and to call `renderBoard(lastRoundData)` again once the
preview data lands, so it appears without waiting for the next poll tick
(the label strip already has this same "populates a moment after the
initial render" property and it was never an issue).

**`nextRoundPreview`/`nextRoundPreviewKey` are reset to `null` at every
place `sequenceIndex` is incremented** (`pollCurrent()`'s two advance
points, the paired-tick advance, and the manual "Skip to next" handler,
6.32/6.38) - **not just inside `updateNextInSequence()`'s own early
returns.** Without this, the entry that was being previewed becomes the new
*current* entry, but `pollCurrent()`'s loop calls `pollRound()` →
`renderBoard()` for it immediately, one full await-chain before
`updateNextInSequence()` gets a chance to re-derive the (now different)
real next entry - a lane whose fresh queue happens to already be short
(a small category) could otherwise render one stale tick showing itself
as a dimmed "preview" of its own athletes. Reset immediately at the
increment site instead, so the very next render is already clean.

**Toggle - checkbox in `#sequenceRow`, default ON, encoded in the share
link:** `currentSelection.showNextPreview` (boolean), read from
`el.showNextPreview.checked` when "Show sequence" is clicked. URL param
`preview` (`"0"` to turn off; **absent means on**, not just "true" written
explicitly) - so an already-shared link from before this feature existed
gets the new default-on behavior rather than silently defaulting to off.
Only relevant for `kind: "watch"` - Training/Multi selections don't carry
or read it.

**Reused, not reinvented:** the boundary gap needs no new rendering code at
all - it's a plain `null` queue entry, the exact same convention Boulder's
World Series padding (6.17) already established for "not a real athlete
yet, render the blank dash." `renderLaneBody()` gained one small additive
branch (`item?.preview` → render `item.preview` with the dimmed CSS class)
that `buildTrainingLane()` (`renderLaneBody()`'s only other caller) never
triggers, since it never builds a `{ preview }`-shaped queue entry.

Verified live (mocked, same technique as §5.7's fix): a real Boulder-groups
round (`13769`) with route "1" mutated to 4 real queue entries remaining
showed exactly `4 real + 1 gap + 2 preview` (padding to 6) with the preview
names correctly dimmed - while the round's OTHER two untouched routes
(still full queues) showed no gap/preview at all, proving per-lane
independence. Regression-checked: a lane-count mismatch (3 vs. 4 routes)
left the queue at its natural short length with no gap/preview; the
checkbox off (`showNextPreview: false`) cleared an already-set preview on
the next `updateNextInSequence()` call; the *next* entry being a paired
entry kept the preview off (unchanged - see §6.43 for the *current* entry
being paired, which is now supported); a plain Lead round with no sequence
context was completely unaffected; Split View continued rendering with
zero preview items despite reusing the same `buildLane()`/`renderLaneBody()`
functions.

**Heading in front of the preview (added with 6.52):** the boundary row between
the round's last athletes and the next category's names is no longer a bare
dash but "Next: <round label>" (`markNextCategoryHeading()`, the label is
`nextRoundPreviewLabel`, the same text as the "Next up:" strip; without a known
label it stays the dash). The first preview name is numbered 1 again (`li.value
= 1`). The row is `li[data-gap]`: not a place of its own for the fit.

### 6.43 Next-category preview extended to Speed elimination (Paired Entries and plain Speed finals)

**Problem this solves:** §6.42 explicitly excluded the whole Speed-
elimination rendering path (`renderSpeedElimination()`/`buildSpeedLane()`),
both for a plain Speed-elimination sequence entry and for a `type:
"paired"` interleaving entry (6.12). Reported live: "Im paired Entry ist
die Anzeige der nächsten Kategorie noch nicht angezeigt." Requested for
paired entries specifically, but `renderPairedBoard()` (the paired lockstep
view) and `renderSpeedElimination()` (a plain Speed-elimination entry) both
bottom out in the exact same shared function, `renderSpeedStage(round,
result)` → `buildSpeedLane()` - so fixing it there covers both at once. The
plain-Speed-elimination case wasn't specifically asked for but comes along
for free; kept rather than special-cased back out.

**The one real design problem: Speed's "queue" is stage-scoped, not
round-scoped.** For Lead/Boulder/Speed-qualification, "queue running low"
reliably means "this whole round is nearly finished." For Speed
elimination, `result.heats` (from `computeSpeedElimination()`/
`stageHeatsRemaining()`, 5.5) is only the CURRENT STAGE's remaining heats -
a stage like "1/4" only ever has a handful of heats total, so its queue is
naturally short at the end of *every* stage, not just at the true end of
the bracket. Naively reusing §6.42's `queue.length < 6` trigger as-is would
show the next-category preview after 1/8, again after 1/4, again after
1/2, ... - noisy and wrong (the bracket has barely started).

**Fix: only activate once the currently-shown stage is the round's own
LAST stage** - `isLastSpeedStage(round, stageName)` checks whether
`stageName` matches the last entry in `round.speed_elimination_stages`
(already in API-given order, so this respects whatever size bracket this
specific round actually has - a small bracket's own last stage might be
"1/4" with nothing after it). This works for the paired case with no extra
logic needed: `pollPairedTick()`'s lockstep (`earlierStageName()`, 6.12)
already keeps both interleaved sides on the *same named stage*, so "this
side's current stage is its own last one" is a meaningful, symmetric
signal that the *whole* paired entry - not just one side's momentary stage
- is nearing its end. A Final stage typically has exactly 1 heat, so
`athletes.slice(2, 8)` is naturally already empty there - the preview
typically shows its full 6-name padding right as the Final airs.

**`buildSpeedLane(laneName, heats, previewRoute)`** gained the same
padding pattern as `withNextCategoryPreview()` (6.42), but with a
**deliberately distinct sentinel for the gap - a small `{ gap: true }`
object, not the bare `null`** the Lead/Boulder/Speed-qualification version
reuses. Reason: `buildSpeedLane()`'s existing `athletes` array can already
legitimately contain a real `null` (`athleteForLane()` returns `null` for a
heat results.info hasn't paired yet), which renders today as a blank
string with **no** `"—"` fallback - reusing bare `null` for the new gap
would either silently change that pre-existing blank-rendering behavior or
require distinguishing "pre-existing blank" from "deliberate gap" some
other way. The `{ gap: true }` sentinel keeps the old not-yet-ready-heat
branch byte-for-byte unchanged and only adds two new branches (`item?.preview`
→ dimmed name + `.queue-item--preview`, same class 6.42 introduced;
`item?.gap` → `"—"`).

**`renderSpeedStage(round, result)`** computes `nextRoutes =
isLastSpeedStage(round, result.stageName) ? nextCategoryRoutesFor(laneNames.length)
: null` once, then passes `nextRoutes?.[i]` per lane by index - reuses
`nextCategoryRoutesFor()` (6.42) completely unchanged; Speed always
renders exactly 2 lanes, so this matches whenever the *next* sequence
entry also happens to render 2 lanes (e.g. another Speed round, or any
2-route Lead/Boulder round).

**CLIMBING/NEXT stay untouched here too** - `athletes[0]`/`athletes[1]`
feed the two cards exactly as before; only `queue` gains entries. Same
operational-safety reasoning as 6.42 (the "NEXT" card means someone gets
called to the wall).

**`updateNextInSequence()`'s gate loosened** from `current.type ===
"paired" || next.type === "paired"` to just `next.type === "paired"` - the
*current* entry may now be paired; the *next* entry being paired is still
out of scope (a paired entry has no single `roundId` to preview from).
**The existing "re-render immediately" convenience must NOT fire when the
current entry is paired**, though: `renderBoard(lastRoundData)` would run
the round through the *ordinary* `computeSpeedElimination()` path instead
of the stage-locked `renderPairedBoard()` view - exactly the "skip-ahead"
regression already warned about in 6.12 ("Don't revert `renderPairedBoard()`
to calling the ordinary `renderBoard()`/`computeSpeedElimination()` for a
paired entry's active side"). For the paired case, the immediate re-render
is skipped entirely and the next natural `pollPairedTick()` tick (already
every 3s) picks up the now-cached `nextRoundPreview` via its own
`renderPairedBoard()` call - a few seconds' delay is an acceptable
trade-off for not touching that fragile path from inside
`updateNextInSequence()`.

Verified live: a real elimination round (`13739`) mocked with every stage
but "Final" marked done and the Final heat's two athletes filled in, paired
against a real next round (`13682`, 2 routes) - both lanes showed
`1 gap + 6 dimmed preview names`, CLIMBING/NEXT showed only the real Final
athletes. Regression-checked: the same mock on stage "1/4" (not the last
stage) showed no gap/preview at all, even with a matching next round; a
*plain* (non-paired) Speed-elimination sequence entry on the same
Final-stage mock also correctly showed the preview (`renderBoard()` →
`renderSpeedElimination()` → the same `renderSpeedStage()`); a next round
with a different lane count (3 vs. 2) kept the preview off. A real paired
sequence run through the actual poll cycle (`startWatching()` with a
`type: "paired"` entry followed by a plain round) correctly populated
`nextRoundPreview` without ever falling back to the ordinary board view,
and produced no console errors.

### 6.44 Optional official API key per host, with automatic Referer fallback

**Why:** the Referer gate (4.2) is the only thing the app has ever relied on,
and it is undocumented - results.info could close it at any time. The
official API (OpenAPI spec, `x-auth-token` key) is the durable path; the goal
is "use the real API whenever a key exists, keep scraping as the fallback".

**What `server.js` does:** `upstreamJson()` reads an optional key per host
from `RESULTS_API_KEY_<HOST>` (`_PROD`, `_IFSC`, `_STAGE`, `_FASI`, `_USAC`,
`_SACCAS`). With a key it sends `x-auth-token` and **no Referer**; on a
`401`/`403` it retries the same request with the Referer only (the previous
behavior) and stays on that path for 5 minutes (`KEY_RETRY_AFTER_MS`)
before trying the key again. Only auth failures trigger the fallback -
`429`/`5xx` would just hit the same upstream harder on the second path, so
they surface as errors exactly like before. Hosts without a key are
completely unchanged. Outcomes are logged only on a *change* (accepted ↔
rejected), never per poll, and the key itself is never logged, never sent to
the browser, and never stored in the repo - it lives in the process
environment only (Render: Environment tab).

**Why the key goes out WITHOUT the Referer (verified against the real API,
not assumed):** a valid Referer alone already authorizes a request, and an
*invalid* `x-auth-token` is silently ignored when a Referer is also present
- so sending both made a bogus placeholder key look "accepted" (HTTP 200,
`curl` with Referer + `x-auth-token: dein-key` → 200; without the Referer
the same bogus key → 401). Dropping the Referer on the key path is what
makes the accepted/rejected log trustworthy and means the documented API
path is genuinely the one being exercised.

**Verified with a real key (`stage`, 2026-10-06):** the key is accepted on
the key-only path (so the official API genuinely works without the Referer),
and a deep comparison of the key path against the Referer path (through
this server, three events and nine rounds covering Lead, Boulder with
groups/finals and Speed qualification/elimination) found the JSON
identical in every case - same `routes`, `startlist`, `ranking`,
`speed_elimination_stages`, ascent `status` values. Only `stage` was
checked; a key for another instance (`prod`, ...) should get the same
comparison before being trusted there.

**Deliberately not built (found in the spec, see AGENTS.md rule 2 before
using any of it):** `/speed_timing_system/category_rounds/{id}/current_race`
(explicit current heat + per-lane `ascent.state`/`false_start`/`fall`/
`not_started` - a possible replacement for the Speed heuristics in 5.5, but
only for events with the speed timing system enabled and only the *current*
race, not the queue) and `/category_rounds/{id}/active_athletes` (only the
formats `boulder_finals_one_by_one`, `boulder_finals_ifsc_2025`,
`lead_one_group_one_route`). `PATCH /speed_timing_system/ascents/{id}` is a
write endpoint for the timing system - this app is read-only and never
touches it. The spec also mentions no rate limits, webhooks or streaming;
the `/cable` WebSocket is only reachable for signed-in sessions (checked on
all six hosts), so there is no push channel to use.

### 6.45 Wall-display rework: green/red/grey cards, container-query font sizes, Speed lane swap

> **Since 6.52 the font size is measured by `fitLaneText()` after each render;** the CSS rule below is the starting value and the fallback.

**Why:** staff read these tablets from a distance. CLIMBING now sits in a
green box and NEXT in a red one (everyone else grey), the text is as large
as the lane allows, and a tablet facing the walls from the other side can
mirror the two Speed lanes. Display only - none of the algorithms in 5.x
were touched.

**Colors** (`--go`/`--next`/`--queue`/`--preview` in `styles.css`): CLIMBING
is bright green with dark text, NEXT a darker red with white text, so the two
also differ in *brightness* (about 8% of men confuse red and green) and the
CLIMBING/NEXT labels stay on the cards. Queue rows are grey, next-category
preview rows (6.42/6.43) a dimmer grey + italic.

**Font size** is derived from each *lane's own width*: `.lane` is a
container (`container-type: inline-size`) and `--lane-fs` =
`max(1rem, min(width rule, height rule))`. Width rule: `(100cqi - card
padding) / 18` - 30 characters of the bold name line (~0.56 em per character
measured on real names, so 18 em leaves a little slack for capitals) fit on
one line, longer names wrap. Height rule: `(100dvh - chrome) / 11` caps
the size so about 11 lines (2 cards + up to 7 queue rows) fit below the page
chrome; overflow is never clipped, the page just scrolls. CLIMBING and NEXT
share `--lane-fs`, the queue (and the preview rows) are 0.8x of it. Because
the unit is relative to the lane, a lane in a 5-column Split View sizes its
text as if it owned the whole screen - which replaced the earlier fixed
`rem` sizes of `.multi-block`. Browsers without `cqi` (Safari < 16) fall
back to the previous clamp()/rem sizes via `@supports not (width: 1cqi)`.

**Lane swap:** `currentSelection.swap` (URL `swap=1`, also in the share link
and `localStorage`) reverses the lane order of 2+ lane **Speed** boards
(qualification, elimination incl. paired entries, Training). The button
`#swapLanesBtn` only exists while such a board is on screen (each render
function hides `#swapRow` first, only the Speed branches re-show it). The
reversal (`orderLanesForDisplay()`) is applied to `{lane, previewRoute}`
pairs *after* each lane's identity and its next-category preview route were
decided, so a lane can never get another lane's athletes. For a paired entry
the click re-renders via `pollCurrent()`, never `renderBoard(lastRoundData)`
(6.12 skip-ahead bug). With 4 lanes it mirrors the whole order (D C B A).
Split View is Lead/Boulder only and has no swap.

### 6.46 Shared sessions: one published plan, many tablets, a host password

**Why:** until now every tablet carried its own configuration in its own
link (`rounds=...`), so changing the order of categories meant touching every
tablet. A *session* lets a host publish ONE plan; tablets open `?s=<id>`
(link/QR code) and follow it, picking up every change within one poll
(5 s). A Speed training can be a step of the plan (6.47).

**What a plan is** (`public/session-plan.js`, shared by browser, server and
tests - it registers on `globalThis.SessionPlan` so the same validation runs
on both sides):
- ONE plan shape since 6.50: `{ kind: "watch", host, eventId, sequence,
  showNextPreview }`, sequence entries `{type:"round",id}` /
  `{type:"paired",a,b}` / `{type:"training",id}` (6.47) /
  `{type:"split",columns:[{sequence,group,route}]}` (2-5 categories side by
  side, 6.50). A Single round is a sequence of one; the old `multi` plan kind
  (a session that was a Split View) is gone, so a session has no "type" that
  could be mixed up. **The host's plan decides each split column's group and
  routes**; in a session the board's own group/route tabs are hidden (a local
  override would be thrown away by the next plan update). For plain round
  entries the route/group tabs, the lane swap (6.45) and the Boulder final
  mode stay per tablet (URL `route`/`group`/`swap`, `localStorage`) - they are
  not part of the plan.
- `validatePlan()` validates and *normalizes* (fixed key order, string ids,
  empty route list -> `null`), so equal plans serialize identically - the
  host's "unapplied changes" check and the server's version bookkeeping both
  compare `JSON.stringify()` of normalized plans. A session belongs to ONE
  event: the server rejects a plan for another host/event.

**Server** (`sessions.js`, mounted at `/api/session`; in-memory `Map`):
`POST /` creates (or restores, below), `GET /:id` is the viewer poll
(`?v=<version>` -> `{unchanged:true}`; `?c=<clientId>&k=<keys>` is also the
heartbeat), `POST /:id/login`, `PUT /:id` publishes (`baseVersion` must match
or `409` returns the current plan - last writer does NOT win),
`GET /:id/clients` (host only) lists what the online tablets are showing.
Viewers can watch with the id alone; every write needs the host credentials.
- *Password:* >= 4 characters, stored only as a scrypt hash (+ salt).
  A login returns `{hostKey, record}`; `hostKey` = HMAC-SHA256 over
  `id:hash` with `SESSION_SECRET` and is sent as `Authorization: Bearer`.
  Wrong passwords: 5 failures per (session, IP) lock that pair for 60 s
  (`429`, applies even to the right password while locked); creating is
  limited to 20 sessions per IP per hour; max 200 sessions (least recently
  used evicted), idle 24 h -> deleted; bodies limited to 32 kB.
- *Server restart:* sessions live in memory only. Tablets keep showing the
  last plan they received (also cached in `localStorage` and used when the
  link is reopened while the server has forgotten the session) and say so in
  the host label. A device that holds the host credentials (`record` +
  `hostKey`, kept in `localStorage`, never the password) **restores** the
  session under the same id (`POST` with `id`) - possible ONLY when
  `SESSION_SECRET` is set to a fixed value, because the server verifies the
  `hostKey` HMAC without any stored state; without it every restart rotates
  the secret and nobody - including a stranger who knows an id - can restore
  or claim a forgotten id (it just ends, tablets keep their last plan). A
  restore always yields a version newer than anything tablets saw; if two
  host devices restore with different plan versions the NEWER one wins as
  long as nobody has published since the restore; a published change always
  wins over a restore.

**Tablet side** (`joinSession()`, `pollSession()`, `applySessionPlan()`):
- A session selection becomes the same `{kind:"watch", ...}` object
  the board already understands (`selectionFromPlan()`) plus `sessionId`/
  `sessionVersion`/`sessionPlan`; nothing downstream knows about sessions.
  `saveSelection()` stores only a pointer + the tablet's own preferences
  (never the plan, or a bookmarked tablet would come back on a stale plan).
- **A tablet follows ITS OWN current entry by key** (`round:<id>` /
  `paired:<a>+<b>`, `entryKey()`), never by array index. Reordering or adding
  entries changes nothing visible; only if the entry a tablet is on is
  removed/replaced does it fall back to the first unfinished entry of the new
  plan (what a freshly opened tablet would show). A paired entry's
  lockstep state (6.12) survives an unrelated plan change. The plan is
  applied by invalidating the in-flight poll (`pollToken++`) and re-polling
  immediately - the same invalidation every mode switch uses.
  Don't switch this to index-based tracking: a host moving a round up would
  make tablets jump to the wrong category.
- **"Skip to next" is hidden in sessions** (single strip and per-column
  buttons): it only advances the tablet it is pressed on, so it would leave
  that tablet on a different round than the rest - exactly the confusion a
  session exists to avoid. A round that never resolves as finished is fixed
  centrally: the host removes or replaces it in the plan (confirmation shows
  how many tablets move). Without a session the button is unchanged (6.32).
- A plan for another event restarts the board cleanly (`startWatching()`),
  like reopening the link.
- Every poll doubles as a heartbeat: an anonymous per-page-load id (not
  persisted) plus the key(s) the tablet is on; the server only keeps them
  15 s. This is what lets the host see "N tablets online" and how many a
  change would affect.
- Connection state shows in `#hostLabel`: "(offline - showing last plan)"
  when the server can't be reached, "(ended - showing last plan)" when it
  forgot the session. The board keeps working on the last plan either way.

**Host side** (setup screen, `#sessionPanel`, collapsed `<details>`): *Create
shared session* publishes what the editor (Single round / Sequence / Split
View builders) currently holds. *Edit existing session* (id + password) logs
in from ANY device and loads the plan into the same builders
(`loadPlanIntoSetup()`). Edits are a **draft**: nothing reaches the tablets
until *Apply to all tablets*, and the panel shows "unapplied changes". Apply
asks the server who is online (`/clients`) and `affectedClients()` counts the
tablets whose current entry would be removed/replaced (or whose split view's
column filters change); only then does it ask
for a confirmation (`window.confirm`) - moving/adding entries never does.
If the clients lookup fails, `removesOrReplaces()` decides instead. A `409`
(someone else published) applies nothing and tells the host to reload.
`hostEditorBound` is false after every page load and every event load: the
editor then holds defaults and must NOT be applied over the live plan, so
Apply refuses until the plan was loaded into it ("Reload plan from server")
or the session was created from it. The split-view column editor has
per-column Group/Route controls (`renderColumnViewControls()`, populated from
the column's first round) - they also work in plain Split View (they end up in
the `m…` link token) in a split-view sequence entry.

**Privacy/security notes:** the legal text (Datenschutz) mentions the
session data. Only `textContent` renders plan strings (a group name like
`<img onerror=...>` is inert - verified). The host key never reaches
viewers; the password is never stored or logged. Known, accepted limits: the
session id is the viewers' only secret (anyone with the link can watch);
login rate limiting is per IP, so a stranger repeatedly entering wrong
passwords can lock the host out for 60 s at a time.

**Testing:** `npm test` (`node --test`) runs `test/session-plan.test.js` and
`test/sessions.test.js` (API, auth, conflict, rate limits, restore). The
browser behaviour is covered by the manual checklist in
[Tests.md](Tests.md).

**Editor binding (added later).** Reported live: after a reload the host could
not apply a new round (the editor held defaults, "Reload plan" opened the old
single round as a Sequence and dropped the dropdown choice). Now
`bindEditorToHostedPlan()` fills the editor from the live plan whenever the
hosted session's event is (re)loaded (and once the plan is known after a page
load), `fillEditorFromPlan()` fills the Sequence editor (6.50 - an earlier version
reopened a one-round plan in Single round mode, which sessions no longer
have) and the
host panel prints the live plan (`renderSessionSummary()`, labels from the
round data). The applied plan is always what the editor shows.

### 6.47 Speed training as a sequence entry, controlled with the host password

**Why:** a Speed training (6.13) happens between real rounds of the same day,
so it has to be a step of the Sequence/session, not a separate mode that
replaces the board. Decided with the user: the entry ends **automatically at
the end of the startlist** plus a manual "Finish training" button; in a
session only a **host-password device** may control it; stand-alone Training
and trainings in plain (non-session) sequences keep today's open control link
(6.13, deliberately unchanged); "Restart training" is a button, not implicit.

**The entry:** `{ type: "training", id }` in a watch plan/sequence (`id` = the
Speed round whose startlist/order the training borrows; builder offers only
Speed rounds, `+ Add training`). It **does not claim the round**: the same
Speed round is normally in the sequence twice, as the training and as the
real round (`validatePlan()` only rejects a second training on the same
round). Key `training:<id>`; URL token `t<roundId>` in `rounds=`. Not allowed
in Split View.

**Position and "done":** a counter, kept per session on the server
(`sessions.js`: `GET/POST /api/session/:id/training/:roundId`; reading is
public, writing needs the host key; body `{delta}` or `{set}`, capped to
0..10000; only for training entries that are in the plan) - or, without a
session, the stand-alone counter of 6.13 (`/api/training/:host/:roundId`), so
the existing control link works. The entry is **done once the counter has
passed the longest lane's startlist** (`trainingRosterLength()`); an EMPTY
roster is not "done" (the board says "No startlist yet", the entry is not
skipped). Removing a training from the plan drops its counter, adding it
again starts at 0. The counter is lost on a server restart like 6.13's.

**Playback** (`pollTrainingEntry()` in `pollCurrent()`): fetches the roster
once per entry, reads the counter, renders with the normal
`renderTrainingBoard()`, and while a training is current re-polls **every
second** (`scheduleTrainingFastPoll()`, guarded by `pollToken`; the 3 s loop
is far too slow for stepping through athletes - measured ~0.6 s from tap to
wall). When the counter reaches the end and there is a next entry, every
tablet advances on its own - they all read the same counter, so they switch
together. A training that is the LAST entry shows "Round finished" and keeps
polling, so "Restart" brings it back. No next-category preview is built
during or for a training. The timer is cleared on every transition
(`startWatching()`, `goBackToSetup()`, every `pollCurrent()`).

**Control:** *session:* `?s=<id>&control=1` (link + QR in the host panel,
only while the plan has a training) opens `#controller`; without stored host
credentials it asks for the password once (`controllerGate`, the same login as
the setup screen - the device becomes a host device, which is the point of
"the same password"), then offers Back/Next, "Finish training" (`set` = the
roster length, only the controller knows it) and "Restart training"
(confirmation, `set: 0`), plus a select when the plan has several trainings.
Reads stay possible while locked; a `403` (password changed) asks again.
Back/Next reuse the stand-alone controller's two buttons - `trainingStep()`
forwards to `sessionControllerAction()` when `sessionController` is set; it has
its OWN pending flag (don't reuse a counter, see 6.38). *Plain sequence:* the
board shows the stand-alone control link row while the training entry is
current (never in fullscreen - same reported-live QR concern as 6.7; the
`fullscreenchange` handler restores it only for a training wall display or a
current training entry). "Skip to next" stays available there (local, no
session).

**Known, accepted limits:** "Restart" only affects tablets still on the
entry - tablets that already moved on don't go back (they only move forward);
to re-run a finished training the host removes and re-adds it. A server
restart resets the position. Training is Speed only.

### 6.48 Technical incidents (TI): the jury president re-starts an athlete

**Why:** after a technical incident the jury president lets an athlete climb
again. results.info does not record that repetition in a usable way (the old
result stays; the only hint is a `restarted` flag on the ascent, not yet
analysed), so the wall tablets cannot infer it. Decided with the user:
**Lead and Boulder only (never Speed)**, sessions only, the **host password**
is the JP's credential (no second password), the TI ends with a manual
**"TI done"**, plus one automatic safety net (below). **Boulder: see 6.51 - a TI
is a rotation SLOT, the athlete is drawn on his boulder only (an earlier
version drew him on every boulder of the block - that was wrong).**

**Data:** `session.ti` (server memory, like the training counter): `{ id, no,
roundId, routeIds[], athleteId, beforeAthleteId|null, createdAt, done }` (Boulder
adds `boulderRouteId` and, for a fixed rotation, `slot`, see 6.51) plus
`session.tiVersion` (starts at the creation time in ms and only ever grows, so
a restarted/restored server can never hand out a version a tablet already
holds). Viewers get both in the normal poll (`GET /:id?v=&tv=`, "unchanged"
only when BOTH versions match); writes are `POST /:id/ti`, `POST
/:id/ti/:tiId/done`, `DELETE /:id/ti/:tiId`, all host-key only. The server
checks: ids numeric, `athleteId !== beforeAthleteId`, 1-20 distinct routes,
the round is in the session's plan, and - through the injected
`roundDiscipline()` (a cached round fetch in `server.js`) - that the round is
Lead or Boulder. Max 30 per session (open + finished; a full session drops the
oldest FINISHED one, never an open one), at most 10 finished are kept, a TI is
dropped when its round leaves the plan, everything is lost on a restart
(restored sessions start empty - the JP page still shows the list, so it can
be re-entered).

**Overlay, not inference:** `SessionPlan.applyTechnicalIncidents()` (shared,
pure, unit-tested) takes a lane that `computeLane()`/`computeBoulderLane()`/
`computeSpeedQualificationLane()` already built from the real results and
inserts the re-starting athlete (a copy flagged `tiRestart`, drawn by
`markTechnicalIncident()`: a blue frame/row and a "TI" badge in the corner, name
and bib as for everybody) in front of `beforeAthleteId` in the
list `[atWall, onDeck, ...queue]`; in front of the athlete at the wall it
becomes CLIMBING, in front of NEXT it becomes NEXT, otherwise it sits in the
queue; `beforeAthleteId === null` appends it at the end once the end of the
start list is in view (also after the round finished - then it is CLIMBING).
Several TIs keep their creation order. `buildLane()` calls it through
`withTechnicalIncidents()` BEFORE `withNextCategoryPreview()` (so the preview
padding counts the TI), and the inference functions never see an incident.
Colours/labels stay (6.45): the card is still CLIMBING/NEXT in green/red;
the TI is carried by the blue frame (`--ti`, blue so it stays distinct for
red-green colour blindness) and the badge, in the queue by a blue row.

**When a TI stops showing, per route:** (1) `done` (JP pressed "TI done");
(2) **safety net** - the athlete it stands in front of is `active` or done on
THAT route (`incidentSupersededOnRoute()`): otherwise the wall would keep
naming the TI athlete as CLIMBING while the next athlete is already
climbing. In Boulder this is evaluated per boulder (the empty place of the slot
and the athlete each disappear on a boulder when the athlete in front has
started there); (3) the
re-starting athlete is `active` on the route (`isUnderway`) - the real lane
already shows them, never twice. After (3) the re-climb ends with the athlete
confirmed again, so the TI shows up once more until the JP presses "TI done"
- manual by design (the automatic detection was explicitly postponed).

**Sequence hold:** an open TI "at the end of the start list" makes
`isRoundFullyFinished()` false (`incidentHoldsRound()`), otherwise the
sequence would move on before the re-start. A forgotten end-TI therefore holds
the tablets on that round until it is finished or removed - the JP list shows
it.

**JP page:** `?s=<id>&jp=1` (link + QR in the host panel, a collapsed
"Jury President (JP)" block; the host panel lives on the setup screen only, so
the fullscreen QR concern of 6.7 doesn't apply). It asks for the host password
once (stored host credentials are reused, same as the training controller).
**One step, nothing is calculated (6.51):** round, route/block, the athlete who
climbs again (**typed as a bib number**, a datalist suggests the block's start
list; ANY athlete of that route/block can be picked - also one who is no longer
on the wall or whose result isn't entered yet, because the attempt may be over
without the data saying so; a line under the field says whether the athlete has
a result / is climbing / has none yet - a warning, not a block;
`juryAthleteId()` resolves bib, "#bib", the full line or a unique name part),
for Boulder the boulder he climbs again on, and the answer of the TI-Rechner as
one of three choices: *in front of start position X* (typed; the athlete at that
position is shown for checking), *no gap needed (end of the start list)*, or
*uses the slot of another TI* (Boulder only). The preview sentence says what is
saved, "Add TI" saves, every field of a new TI starts empty (the TI-Rechner's
rule). The round is re-read right before saving and the request is refused if the
athlete in front has already started on every boulder. The list shows open / over
(the athlete in front has started) / done TIs with "Edit", "TI done" and "Remove";
"Edit" loads a TI into the form (round and block stay) to pass on a position that
the TI-Rechner has moved. Speed rounds show "not available". The page polls every
3 s; the live state of the TIs (the "over" label) comes from a round refresh
every 6 s. **The form always belongs to the round the dropdown shows:**
`fillJuryRounds()` (called again on every plan change) reloads the form when
the dropdown ended on a round other than the loaded one, `resetJuryForm()`
empties the form before a round loads, and "Add TI" refuses to run when the
loaded round differs from the displayed one - a TI must never be filed for the
round named at the top with the athletes/routes of another. A deadline hint
(the next planned athlete has already started on that route/boulder, a TI can
only be claimed until then) is a warning only.

**Tablets:** `selectionFromPlan()` carries `sessionTi/sessionTiVersion`;
`pollSession()` sends `tv=` and, when the incident version changed, replaces
the list and redraws immediately (`pollToken++` + `pollCurrent()`/
`pollMulti()` - same mechanism as a plan change). Works in watch sessions and
Split View columns (both go through `buildLane()`). The next TI display is
therefore at most one session poll (5 s) behind the JP's tap.

**Known, accepted limits:** a tablet that lost the server keeps the last TI list
until it reconnects. Nothing is written to results.info.

### 6.49 TI position: the Judge Guide's rotation-slot rule (superseded by 6.51)

The Judge Guide 2026 rotation-slot rule (Annex 5.2: `N = max(2k, 2B - 2k + 2)`
places after the athlete, counting earlier slots) was built here first as a list
rule, then as a port of the owner's `computeTI()`. **Both are gone: 6.51.** The
Callzone does not calculate a TI position any more, the owner's TI-Rechner does.
Source of the rule: World Climbing Competition Operations Playbook, Judge Guide
(V0.1, June 2026), Lead 2.16, Boulder 4.14, Annex 5.2 (tables 2 and 3, example
5.2.3). The source PDF is the user's own, not in the repo.

### 6.50 Sessions live in the Sequence mode (Advanced); the Split View is a sequence entry

**Why:** reported live: with a session already hosted, switching the setup tab
(Single round -> Sequence, or to Split View) left the session on the old
plan, or changed its type - the setup screen had several editors for what the
server sees as one plan. Decided with the user (in two steps): shared sessions
exist **only in the Sequence mode** (tab marked "Advanced"); Single round and
Training don't show the session panel at all; and the **Split View mode is gone
- it is an entry type of the Sequence**, with 1 to 5 categories side by side.
A plan therefore has exactly one shape, and a session can't be "made in one tab
and edited in another". More Advanced features come later.

**Rules** (don't undo them): (1) `planFromSetup()` builds a plan ONLY from the
Sequence builder (`currentMode === "sequence"`) and refuses otherwise, so the
open tab can never decide what gets applied; (2) `updateSessionPanelForMode()`:
the session panel is visible in Sequence mode only (a hosted session stays
hosted and comes back with that tab); (3) the modes are `single | training |
sequence` - there is no `kind: "multi"` selection, plan or tab any more; (4)
`fillEditorFromPlan()` always fills the Sequence editor and
`bindEditorToHostedPlan()` does so when the hosted session's event is loaded
without switching the tab the user is on; (5) the server only knows
`kind: "watch"` (`validatePlan()` refuses the old `multi` plans, tablets ignore
a cached legacy plan).

**Old Split View links and saved selections still open:** `readUrlSelection()`
turns a `multi=` link (and `loadSelection()` a stored `{kind:"multi"}` via
`legacyMultiToWatch()`) into a watch selection with ONE split entry (columns
capped at 5), so bookmarked Split View tablets keep working and everything
downstream only has the one code path. Don't reintroduce `pollMulti()`.

**The split entry** (`{type:"split", columns}`): **1-5 columns**, each a list of
Lead/Boulder rounds (no Speed, the rule from 6.23) with its own group/route
filter; a column may be empty, an entry needs at least one round overall; a
round can appear **once in the whole plan** (the validator claims every id,
the builder excludes the other rows and columns). With one column the board
title is that round's name instead of "Split View". Key `split:<fingerprint>`
(`digest()` of all columns' round lists, two 32-bit hashes - a readable key
would not fit the 60 characters the server keeps of a heartbeat key, and a
truncated one would count every tablet as affected): editing which rounds a
column holds makes it another entry (tablets on it move to the first unfinished
entry, the confirmation counts them); changing only a column's group/route
keeps the key and is applied in place with each column's progress kept
(`viewSignature()`, `applySessionPlan()` updating `splitState`). Local link
token `m<col>*<col>` with `col = ids~group~routes` (`+` joins ids and routes,
exactly like the former `multi=`). A one-entry sequence that is not a plain
round (split, training, paired) is written as `rounds=` (the singular `round=`
is only for a plain round), and `round=` is read through the token parser.

**Playback:** `pollCurrent()` has a `split` branch that reuses the former
Split View machinery: `ensureSplitState()` builds one `{sequence, sequenceIndex,
group, route}` per column (`splitState`, reset like `pairedState` on every entry
change), `pollOneMultiColumn()` runs each column through its own rounds in
parallel, `renderMultiBoard()` draws them (per-column group/route tabs, Boulder
final mode toggle, "Next:" line, "Skip to next" outside sessions). **The entry
is done when every column has finished its last round** (empty columns count
as done) and the Sequence moves on. `isRoundFullyFinished()` still holds for an
open end-of-list technical incident (6.48), so such a column doesn't advance;
`withNextCategoryPreview()` is off while a split view is current or next.
Technical incidents and the JP page work in every column (the JP page lists
every round of every column; a TI is dropped with its round).

**Builder:** "+ Add split view" adds a row with the column editor nested
(`renderColumnCards()`: container, drafts, re-render callback and an
`excludedFor()` set), a "Categories side by side" count (1-5, default 2) and
the usual up/down/remove; the row isn't draggable. **Accepted limits:** a
split view can't contain Speed rounds, a training or a paired entry; reducing
the column count drops the removed columns' rounds; the local group/route tab
choice of a split column is not persisted in the link (it never was).

**Consecutive split views are joined in the builder, not at playback
(added after a live report).** Two split entries in a row make a column wait
for the slowest column of the first one (an entry is done only when every
column is done). The wanted behaviour - each column moves on to its own next
round - is exactly what a column's own round list already does, so the fix is
an editor convenience, not a playback change: a split row directly under
another split row gets **"Continue the columns above"**
(`mergeSplitIntoPrevious()`), which appends each column's rounds to the same
column of the row above and removes the row. The result is an ordinary split
entry, so sessions, entry keys, `viewSignature()` and technical incidents need
no special case. Refused/asked in `splitMergeProblem()`: different column
counts (button disabled), a column that would mix Lead and Boulder (message),
different group/route tabs in the same column (confirm; the upper split's tabs
win, an empty upper column takes the lower one's). **Don't** "merge" consecutive
split entries while playing instead - the filters are per column (not per
round), the plan the JP/host sees would differ from what is drawn, and a
runtime-built entry has no stable key for the tablets to follow. The split row
also carries a standing hint that a column moves on without waiting.

### 6.51 Boulder TI = a rotation slot with a gap at Boulder 1; the position comes from the TI-Rechner

**Why:** reported live: "if the athlete has a TI at boulder 2 he first climbs the
whole round to the end and only then comes back to boulder 2 - a gap has to be
left at boulder 1 before". The first Boulder TI stored no boulder and drew the
athlete on EVERY boulder of the block right away. That was my reading of an
ambiguous answer ("yes, before boulder 1"); I wrote "on every boulder" into the
plan and it was approved without that detail being confirmed. Then I built a
list rule for the position and, after the owner pointed to his own tool, a port
of its `computeTI()` (commit `7b42498` of the repo `ti-rechner`, identical in
9021 random sequences) - and four days later the tool had moved on: re-run
against commit `24a5c75` the port was different in 18 % of the TI calculations
(all of them the new "free slot re-use", 54 % of the sequences with two or more
TIs). The tool keeps gaining rules decided with the owner (slot re-use, ghost
slots that keep a deleted TI's gap, "no gap in the past", the clock as the truth
for the start list, a manual "late decision", the end of the start list, 120,000
random operating steps of tests there). **Decided with the user (14 Oct 2026):
the Callzone does NOT calculate. The TI-Rechner (Desktop/Claude/TI Rechner, live
ti.comptools.cloud) is the calculator; the JP takes over its result.** Don't
rebuild a solver here - a second implementation drifts, that is exactly how this
went wrong twice.

**What the JP takes over** (the three answers of the TI-Rechner's result box):
*Boulder 1: "in front of start position X"* (or, for "resolved before the interval
ended", "in front of the next athlete (position X)"), *"no gap needed - end of the
start list"*, *"no new gap - uses the slot of TI n"*. Plus the athlete (bib) and
the boulder he comes back on. Start position = the position column of
results.info on the first boulder of the block (the tool's "Order"); the athlete
at that position is shown in the form so a typing error is visible. A position
behind the last athlete means the end of the list.

**Model:** a TI is a SLOT that travels through the block like a ghost athlete.
**Wall (decided with the user):** in front of the athlete the slot stands in front
of, on the boulder the athlete climbs again on (`boulderRouteId`) the athlete
(blue frame, "TI" badge), on EVERY other boulder of the block an EMPTY place -
drawn as the entry **"TI: no athlete"** (italic, blue frame, no badge; a card
when it is CLIMBING/NEXT, a row in the queue), so it can't be mistaken for any
other blank: nobody is called there in that interval; it is never drawn at the
end of the list. In the lane data it is `{ tiGap: true }` (`laneEntryText()`), a
plain `null` stays what it was (padding of a not-yet-reached boulder, the
boundary of the next-category preview). A TI that uses another one's slot (`reuseOf`) has no gap of its own: on its
own boulder it takes the place of the owner's empty place, elsewhere it draws
nothing, it stands where its owner stands (the owner's position is followed live,
also after an "Edit") and sorts by the owner's creation time. The athlete in front
having started on a route ends the entry on that route (safety net, per route);
the athlete's own `active` status only hides HIS entry. When an owner is removed
or trimmed the server hands its position on (`releaseUsers()`): the user becomes a
TI with a gap of its own (the tool keeps such a gap as a ghost). Lead is
unchanged: the athlete on the incident's route in front of the chosen position,
the JP decides when (no calculation, no time input). World Series / finals
without a slot rule: the TI-Rechner only says "after the current rotation ends,
alone", the JP enters the position the same way; drawn like any Boulder TI
(my reading of "shown at the end of the rotation" - confirm).

**Stored:** `{ id, no, roundId, routeIds[], athleteId, beforeAthleteId|null,
boulderRouteId (Boulder), reuseOf (id, Boulder), createdAt, done }`. The server
validates (6.48) and, for Boulder, that `boulderRouteId` is one of the block's
routes and `reuseOf` is another, open-or-finished, non-reusing TI of the same
round and block on another boulder; `PUT /:id/ti/:tiId` edits the same fields
(round and block can't change, an owner stays a valid owner). Lead has none of
the Boulder fields. `no` is stable (never renumbered), the list shows "TI n".

**Not built (asked, to be decided):** a "gap only" entry for a TI that was deleted
in the TI-Rechner but whose gap still counts (its ghost slot) - until the gap has
passed keep the TI open here, or ask for it. Display of "resolved before the
interval ended" (Boulder 1): the athlete on Boulder 1 and empty places on the
other boulders in front of the same athlete, like any slot - the tool's schedule
puts the athlete's own later climbs into that slot, so on the other boulders the
empty place is a simplification. No times are shown here.

**Limits:** results.info records no re-climb, so on a boulder with the sticky
frontier (5.6) the slot's athlete shows as NEXT behind the previous athlete and is
CLIMBING only if his ascent goes `active` again; "TI done" ends it. If the
organisers change the start order outside results.info the positions in the
TI-Rechner and here no longer match - the form shows who a position means.

### 6.52 Wall text fills the available space - one fixed size per screen, names over 15 characters shortened

**Why:** the sizes of 6.45 were a guess (30 characters per line, 11 lines, a
fixed allowance for the page chrome), so a tablet in fullscreen left a lot of
room unused. Display only: nothing here reads or changes who is at the wall.
An earlier version of this section sized the text from the names and the
queue that were on screen; the text then grew and shrank while a round ran,
which confused the staff. **Decided with the user:** a fixed size from the
geometry alone.

**How** (`fitLaneText()` / `fitLaneGrid()` in `app.js`): a `MutationObserver` on
`#lanes` (and on the strips around it: swap row, tabs, "Next:" strip, status
line) plus `resize` runs the fit right after every render, before the browser
paints. Per `.lanes-grid` (so per Split View column) it sets `--lane-fs` inline
on every lane, the same value for all lanes of the grid. It is the largest size
at which
- a reference line of `FIT_NAME_CHARS` = 15 name characters plus the bib
  (`FIT_REF`, measured with `canvas.measureText` in the real font) fits the
  lane width, for the cards and (at 0.8x) for the queue rows, and
- CLIMBING, NEXT and `FIT_ROWS` = 6 queue rows fit between the grid's top edge
  and the bottom of the screen, minus what sits below the grid. Never less room
  than the old chrome allowance of `.lane` (22/26/33 rem), so a board that
  still shows its link rows is not smaller than before.

The measurement does not use the real content: the grid gets the class
`fit-measure` (single-line texts, real queue hidden) and each lane a probe
queue of 6 rows, removed afterwards. So the size is the same whatever the
names are and however many athletes are left; it changes only with the screen
(resize, fullscreen, route tabs, another round). The list indent is `1.7em`,
so the numbers grow with the text and stay inside the lane box. The widths are
measured again after the size is set (the indent depends on it).

**More queue rows (display only):** the lane computation hands over up to
`QUEUE_MAX` = `SessionPlan.LANE_QUEUE` = 15 entries (all the former `slice(..., 6)`
sites, the World Series padding, the next-category preview "pad up to N", and
the TI overlay's "end of the list is in view" all use this one constant). The
fit shows `FIT_ROWS` (6) places plus as many more as the spare height below the
6 probe rows allows (`li.hidden` for the rest, same count for all lanes of the
grid). Lanes standing above each other in one column (several boulders) keep
6. The blank before the next category's preview (`li[data-gap]`) is not a
place of its own, so with 6 places a lane still shows "r real + blank + 6-r
preview" as before; on a bigger screen the preview grows with the free places.
The space below a column is measured from its own later siblings and padding,
not from the stretched column bottom.

**Names:** `athleteLine()`/`heatAthleteLine()` remember a short variant
(`SCHRÖDINGER E.`, `A.-M.` for double first names) in `shortLines`. A name
(the part after `#bib · `) longer than 15 characters shows it - a fixed rule,
not "does it fit". If the line is still too long it wraps (the CSS has
`overflow-wrap: anywhere`). The fit edits the text node, so the TI badge in
the same element stays. Without `1cqi` (Safari < 16) the fit does nothing and
the CSS fallback of 6.45 stays.

**Don't:** size the text from the names or the number of rows (that is the
jumping this replaced), make the fit read or change `queue`/`atWall`/`onDeck`,
hide places that fit, or put the size back into pure CSS (CSS cannot measure the
real chrome). Don't base the number of places on the content either: it comes
from the screen like the size.

### 6.53 This tablet's own route order (Lead/Boulder) and a kiosk view that does not need the Fullscreen API

**Route order.** Like the Speed lane swap (6.45) a display preference of ONE
tablet: which boulder/route stands left or right depends on where the tablet
hangs. Decided with the user: arrow buttons (not drag & drop), per tablet (not
part of a session plan), Lead and Boulder only (Speed keeps "Swap lanes").
- `currentSelection.order` = route names in the wanted order (`null` = natural),
  URL `order=3,1,2`, saved with the selection (a session keeps it as a view
  preference like `swap`).
- `applyRouteOrder(items, nameOf, order)` is pure and stable: listed names first
  in the given order, unknown/unlisted ones keep their natural order after them.
  `renderBoard()` applies it to the group's routes (so the tabs show the same
  order) and again after the route filter. The next-category preview route is
  paired with its lane BEFORE this, so it travels with the lane.
- UI: `renderRouteTabs(..., reorder)` adds a "⇄ Order" button; while on
  (`routeOrderEditing`) each tab has ◀ ▶ buttons, "✓ Done" ends it. Moving
  keeps the order of routes the current group does not show (other group/course)
  and clears `order` when it is the natural order again.
- **Split View:** every column has its own order, `currentSelection.colOrder` (one
  list per column, URL `corder=2+1*3+2+1`: columns separated by `*`, names by `+`,
  empty = natural; `colOrderFromParam()`/`colOrderToParam()`), copied into the
  runtime column (`splitState.entries[i].order`) by `ensureSplitState()`. In a
  shared session the host decides which routes a column shows, so there are no
  selection tabs there: `renderRouteTabs(..., orderOnly)` shows only "⇄ Order" and
  the ◀ ▶ of the routes the column shows. The "Order" mode (`routeOrderEditing`)
  is one switch for all columns of the board.
- Never touches `computeLane()`/`computeBoulderLane()`: it only moves lanes
  (tests: "Route order never changes who is where").

**Kiosk view.** `isKioskView()` is true for the Fullscreen API
(`fullscreenElement`/`webkitFullscreenElement`), a `display-mode: fullscreen` or
`standalone` window (home-screen app, `navigator.standalone`) AND a window that
simply fills the screen (`innerWidth/innerHeight >= screen`). The last one is what
a Raspberry Pi kiosk browser (`--kiosk`) is: no Fullscreen-API element at all, so
the old `document.fullscreenElement` check never hid the link/QR rows there.
`syncKioskView()` hides "Link for this tablet" (+ QR), "switch round" and the
training control link (+ QR) in the kiosk view and restores them outside it; it
runs on `fullscreenchange` (also the `webkit` one), `resize`, display-mode
changes, after every poll (status line) and once at start. The control-link rows
are also guarded where they are shown (`updateEntryControlRow()`,
`startTrainingSession()`). Don't go back to testing `document.fullscreenElement`
alone.

### 6.54 Lead: athletes who did not start (DNS) are skipped

**Reported live (31 Oct 2026, DM Darmstadt, round 13519):** BICKNELL (#4) is
marked DNS but his ascents stay `status: "pending"`, so the inference
(`lastConfirmed + 1`) kept offering him as NEXT/CLIMBING and a DNS athlete at the
end would have kept the route from ever finishing (the sequence would not move on).

**Verified field:** on the real round both ascents of a DNS athlete carry
`score: "DNS"` (the ranking row too, `active: false`). `skipDnsAthletes(round,
route, ordered)` drops those athletes from the route's order before the
inference, in `computeLane()` and in the next-category preview. An ascent that is
already `"active"` is never skipped. **Nothing else is guessed:** Boulder
ascents have no such field (checked on real data), Speed has its own `dns`
handling (5.5/5.7) - don't extend this to them without fetching real data first.
Tests: the "DNS: ..." group in `test/logic.test.js` incl. the frozen real round
(`test/fixtures/lead-two-pass-dns.json`).

### 6.55 A finished lane lists the first names of the next category

**Requested by the owner:** where a lane says "Round finished" (a route/boulder/
lane that is done while the round still runs) and a next round exists in the
sequence, the lane shows under it **"Next Category: <round label>"** and the first
`NEXT_CATEGORY_NAMES` = 7 athletes of that lane's counterpart in the next round,
numbered from 1.
- `withNextCategoryPreview()` adds `lane.nextCategory` (the athletes) to a
  *finished* lane; `renderLaneBody()` draws the heading and the list below the
  placeholder. It reuses the 6.42 gates: the option "Show next category's
  startlist near the end", a plain next round, and the exact lane count
  (`nextCategoryRoutesFor()`); DNS athletes (6.54) are left out.
- **Still never fills CLIMBING/NEXT** (6.42): a finished lane has no cards, the
  list is only drawn under "Round finished". A running lane keeps the 6.42
  behaviour ("Next: ..." heading inside the queue).
- The fit (6.52) gives such a lane the size of the measured lanes of its grid;
  when every lane is finished the CSS default applies.
- Not done: a Speed-elimination round that is finished shows no lanes at all
  ("Round finished" as one message) - nothing to list per lane there. Once the
  whole round is finished the sequence moves on anyway; this is for lanes that
  finish earlier than the round.

### 6.56 The guides open in a viewer page with a "Back to Callzone" button

**Reported by the owner:** after opening a guide (PDF) from "About" there was no
way back to the software. A bare PDF in a new tab has no back button in a kiosk
browser (Raspberry Pi) or a home-screen app, and no tab bar to close.
`public/guide.html?doc=quick|user` is a small page of its own: a top bar with
**"← Back to Callzone"**, a switch between the two guides and "Download PDF", and
the PDF in an `<object>` below it (fallback text + download link where the browser
cannot show a PDF inline). The About links open it in the SAME window (no
`target="_blank"`), "Back" uses `history.back()` when the person came from this
site and goes to `/` otherwise (a link opened directly). Don't link the PDFs
directly from the app again.

### 6.57 JP form warns when a Boulder TI slot clashes with the athlete's own schedule

**Asked by the owner:** any athlete can get a TI at any time - is there a check
that notices when the re-climb can't work, e.g. because the athlete is due on
another boulder at that moment? And with two courses (A1-A3 / B1-B2) the athlete
climbs again in course A and only much later in course B - is that handled?

**Verified against real data (round `13711`, `boulder_one_group_ifsc_2026_two_courses`):**
the `route_start_positions` of a Boulder qualification are ONE shared interval
clock for the whole round, across both courses: 103 KANT = A1 3, A2 5, A3 7, B1 23,
B2 25; the course-B-first group starts at B1 3 and comes to A1 at 19. So
results.info does carry the full schedule of every athlete. The courses were
already separate blocks in the JP form (`juryScopesFor()` via
`collectRouteGroups()`/`groupRoutesByCoursePrefix()`, 6.6): gaps and the TI athlete
are drawn on the boulders of the TI's course only, "has a result on n of 3
boulders" counts that course, the start position is the position on that course's
first boulder; the other course is untouched and the athlete climbs there at his
normal place (verified on the wall with a simulated interval 23).

**The check (`tiScheduleClash()`, JP form only, a WARNING, never a block and
never a calculation of the position - that stays with the TI-Rechner, 6.51):**
the slot passes the TI boulder in the interval of the athlete it stands in front
of on that boulder, plus one interval per earlier gap of the block in front of
that athlete (all TIs of the block with a gap of their own, done ones included -
a passed gap still delayed everybody behind it); a TI "at the end of the start
list" comes right after the last athlete on that boulder at the earliest; a TI
that uses another one's slot is checked at that slot. The athlete's own starts on
every OTHER boulder are compared with it (his own boulders of the same block move
with the earlier gaps, the other course never does). Same interval, or closer
than one rotation step (climb + rest = 2 positions in the usual formats, taken
from the athlete's own positions) → "⚠ Check: ... is also due on Boulder B2 ...".
The realistic case: a course-A-first athlete whose TI goes "end of the start
list" on course A - course A ends in the same interval in which he finishes
course B. Inside one course the TI-Rechner's answers never trigger it (tested),
so a warning there means a mistyped position. Off for Boulder finals
(`isBoulderFinalRound()`: the positions are not a rest-interval clock there) and
for Lead. Known limits: it uses the planned start order, not the clock (a round
running late or a non-starter's empty interval doesn't move it), and it shows the
first clash only. Tests: `test/jury-check.test.js` (fixture `boulder-two-courses`).

### 6.58 While this device hosts the session, the main button shows the session

**Reported live by the owner:** a TI didn't show on the wall. The wall tablet
had been started with "Show sequence" (or a plain round link) - a LOCAL copy of
the plan that looks exactly like the session but never asks the server for the
plan or the TIs. With a session running there were two start buttons: the big
"Show sequence" under the plan (local) and a small grey "Show this session" at
the bottom of the session panel. **Decided with the user** (out of five ideas,
"one is enough"): while this device hosts the session OF THE LOADED EVENT
(`hostedSessionForLoadedEvent()`), the main button reads **"Show session <id>
(all tablets)"** and opens the session board (the same path as "Show this
session"; with unapplied edits it asks first - the board shows the plan as the
tablets see it); the local playback stays reachable as a small link under it,
"Show only on this device (not the session: no TIs, no plan changes)". Without a
hosted session, or with a session of another event, the button is the plain
"Show sequence" as before. `updateSequenceStartButton()` runs from
`renderHostPanel()` (every host state/plan change) and after an event loads.
Not covered (ideas not chosen): a hint on a wall that is not in the session, a
tablet count per round on the JP page.

### 6.59 Pace: a separate Speed schedule tool at `/pace/`, linked next to the mode tabs

**What:** `public/pace/` (`index.html`, `pace-core.js`, `pace.js`, `pace.css`,
tests in `test/pace-core.test.js`) is a separate page, German UI on purpose: a
bar that shows how far a Speed competition is ahead of or behind its planned
schedule (planned heats x seconds per heat, compared with the finished heats
from results.info). It only shares this server: `/api/event`, `/api/round`
(same 3 s cache as the tablets, so it adds no upstream load per device) and the
training counters. It does not load `app.js`; its Speed heat rules are a COPY of
5.5/5.7 (`heatIsDone`, shared quali index) - fix both places. Its plan lives in
the URL (`#p=...`), nothing is stored on the server.

**Link from Callzone (decided with the owner, "Variante A"):** after an event
loads, `updatePaceLink()` shows a dashed, outlined "Pace ↗ - Speed schedule ·
separate tool" link behind a divider at the end of `#modeTabs`, only if the
event has Speed rounds. It is an `<a target="_blank">`, not a `.mode-tab`, so
`setMode()` and the tab handlers never see it, and it must not read as a fourth
mode. Its href hands the event over (`/pace/?host=<host>&event=<id>`), Pace
then loads it right away; opened directly, Pace keeps its own host/event input.

### 6.60 TI-Rechner connection: shared state per round, names, "Send to Callzone", measured Lead pace

**What (asked by the owner, 11.12.2026):** the TI-Rechner (ti.comptools.cloud,
repo `ti-rechner`) can optionally connect to a session "like a user account":
footer link → session link/ID + host password → `POST /:id/login` → `hostKey`.
Both tools keep working stand-alone; 6.51 still holds - **the Callzone never
calculates a TI position**, it only stores and shows what the TI-Rechner sends.
Code: `rechner.js` (routes), `lead-tempo.js` (pace), wired in `sessions.js` /
`server.js`; tests `test/rechner.test.js`.

**Owner's decisions:**
1. Results reach the wall only with the button "An Callzone senden".
2. A TI deleted in the TI-Rechner whose ghost gap still counts is sent as a
   gap-only entry (`gapOnly:true`, `athleteId:null`) → "TI: no athlete" on every
   boulder of the block (`restartHere` is false for it, `incidentHoldsRound()`
   ignores it). This closes the "open" point of 6.51.
3. Names: the TI-Rechner loads the round's start list per block (`roundBlocks()`:
   Boulder one block per course, `course` A/B only when there are two; Lead one
   block per route) and fills bib ↔ start position both ways.
4. Lead: "after X athletes, in front of position Y". The server measures the
   pace: `createLeadTempo()` observes every `/api/round` fetch (`fetchRound()`,
   3 s cache) and returns the median gap between observed starts per route
   (gaps < 20 s or > 30 min ignored, ≥ 2 gaps needed). In memory only.
5. Several devices sync: per round and discipline the server keeps the
   TI-Rechner's state as an **opaque blob with a version** (starts at the clock,
   so a restarted server never reuses one). `PUT .../state` with a stale
   `baseVersion` → 409 + current state; the device replays its pending
   operations on it and retries. The server never interprets the blob
   (60 kB max, 40 states per session).

**Routes (CORS only for ti.comptools.cloud and localhost:8765, only on
`/:id/rechner*` and `/:id/login`; `attachRechnerCors` is registered right after
the body parsers so it also covers login; body limit 96 kB on `/rechner/`):**
- `GET /:id/rechner` - Lead/Boulder rounds of the plan.
- `GET /:id/rechner/:roundId?disc=&v=&h=` - `blocks` only when the hash `h`
  changed, `tempo` (Lead), `state` (`unchanged` when `v` matches), `wall`
  (`[{ext,no,done,rin}]`), `tiVersion`.
- `PUT /:id/rechner/:roundId/state` - shared state (above).
- `PUT /:id/rechner/:roundId/wall` - **all or nothing**: every entry is
  resolved against the start list first (errors per entry in German and
  English); then open TI-Rechner TIs of that round/discipline that were not
  sent are removed, existing ones updated in place (id and number kept), new
  ones added with `createdAt = base + index` (sent order). Done TIs stay.
  `rin` is the canonical entry (`canonEntry()`, key order matters - the
  TI-Rechner compares it to show "up to date"). `reuseOf` is resolved by `ext`.
  TIs from the TI-Rechner have no Edit button in the JP list.

The host panel shows `https://ti.comptools.cloud/#cz=<id>` with a QR code
(`TI_RECHNER_URL` at the top of `app.js`); the id is in the `#` part only.

## 7. Explicitly out of scope (do not "fix" without asking)

- **A visual bracket tree** for Speed elimination (like the PDF heat sheet
  results.info can export) — the current/next/queue heat-list view (5.5) is
  the supported approach; a graphical tree would be a materially different,
  separately-scoped feature.
- **Training-progress persistence across sessions** — the server-side
  training counter (6.13) is in-memory only and lost on a server restart; a
  training session that gets interrupted that way just restarts at 0.
  Deferred until it proves annoying in practice, not because it's hard.
- ~~**Training mode inside a sequence**~~ — now built, see 6.47 (the manual
  end is the counter reaching the end of the startlist or "Finish training").
- **A language switcher** — the UI is English-only by deliberate choice
  (6.8), not because a toggle wasn't considered.
- **`heatIsReady()`'s exact `=== 2` athlete-count check** — a full-codebase
  review (6.34-6.41) flagged that a genuine database "bye" (a heat that
  really does only have 1 athlete, as opposed to the already-handled
  2-athlete wildcard/false-start case) would never satisfy this and could
  freeze `findCurrentHeatIndex()` on that heat for the rest of the round.
  Deliberately not changed - there's no confirmed real example of what
  such a heat's data actually looks like (`athletes: []`? one entry with a
  placeholder? something else?), and guessing at the shape risks trading a
  theoretical freeze for a real, wrong rendering. Revisit if a live report
  or a real captured payload ever shows this shape.
- **`SPEED_STAGE_ORDER`'s fixed stage-name list** — same review, same
  reasoning: extending it with guessed additional stage names (a "1/64"
  bracket, a differently-worded 3rd-place stage) without a confirmed real
  example would be exactly the kind of unverified assumption AGENTS.md §2
  already warns against. The existing "unknown name sorts last, never
  blocks the other, known side" fallback is a safe default in the
  meantime.
- **Multimode's "Lead by exclusion" discipline inference** and **the
  exact `=== "Boulder"`/`"Speed"` `round.discipline` string checks** — both
  flagged as fragile against a hypothetical fourth discipline or a
  differently-cased/localized value on a federation host never yet seen
  live (fasi/usac/saccas). Not changed for the same reason as the two
  bullets above - there is no confirmed alternative value to check against,
  and results.info has only ever exposed three disciplines to this app so
  far.
- **A single shared source of truth for the host list** (server.js's
  `HOSTS` vs. index.html's `<select id="host">` options) — flagged as a
  maintenance-drift risk (a new host needs both updated by hand). Not
  turned into a runtime dependency (e.g. the frontend fetching the list
  from a new endpoint) - that would make the most critical first screen in
  the app depend on an extra network round-trip succeeding before it can
  even show the form, for a low-severity, infrequent (5 hosts added since
  this app existed) maintenance issue. Addressed instead with a
  cross-referencing comment in both files (6.36's write-up covers the
  rest of that pass).
- **User accounts / general access control** — the competition data is
  public on results.info and the app has no accounts. The ONLY secret is the
  shared-session host password (6.46); it also protects the training control
  of a session (6.47). The stand-alone training control link (6.13) and the
  control link of a training in a plain sequence are still open to anyone who
  has them.
- **A real database** — the server has no persistent storage beyond the
  short-TTL results.info cache (6.2), the in-memory training counter (6.13)
  and the in-memory shared sessions (6.46), all ephemeral by design. Making
  sessions survive a restart would need an external store and was
  deliberately not built (restore from a host device covers it).
- **Training (or Speed, or a paired entry) inside a split view** — a split
  view's columns hold plain Lead/Boulder rounds only (6.23/6.50).
- **Technical incidents for Speed, or detecting a finished TI automatically**
  — TIs are Lead/Boulder only and end with "TI done" (6.48); the `restarted`
  flag on an ascent is a lead for a later automatic end, not analysed yet.
- **Editing/writing to results.info** — this app is read-only against the
  API; it has no code path that could modify competition data.

## 8. Glossary (results.info terms as used in this codebase)

| Term | Meaning |
|---|---|
| `dcat` | "Discipline category" — one age-class × discipline combination within an event, e.g. "BOULDER U13 m". |
| `category_round` | One round within a dcat, e.g. "Qualifikation" or "Finale". Has its own `category_round_id`, which is the "round" ID this app's UI asks the user to pick. |
| `route` | One physical wall/lane/boulder within a round. |
| `starting_group` | A subdivision of a Boulder round's athletes (e.g. "Group A"/"Group B") climbing on their own separate set of routes in parallel — see Quirk A. |
| `ascent` | One athlete's attempt/result on one specific route (qualification) or one lane of one heat (Speed elimination). |
| `speed_elimination_stages` | The K.O. bracket for a Speed final: an ordered list of stages ("1/8", "1/4", "1/2", "Small Final", "Final"), each with its `heats[]` — see Quirk F. |
| `heat` | One head-to-head Speed duel: two athletes, one per lane, racing simultaneously. Has a globally sequential `number` across the whole bracket. |
| bib | Athlete's start number, shown in the UI as `#123`. Can be `null` (not always assigned, e.g. seen on Speed test data). |
