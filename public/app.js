const STORAGE_KEY = "callzone-selection";

// how many queue entries the lane computation hands to the display (6.52): the
// screen shows as many as fit (at least FIT_ROWS), the rest stays hidden
const QUEUE_MAX = SessionPlan.LANE_QUEUE;

// The TI-Rechner (6.51, 6.60) - the calculator the JP takes the TI position from.
const TI_RECHNER_URL = "https://ti.comptools.cloud/";

const el = {
  eventId: document.getElementById("eventId"),
  host: document.getElementById("host"),
  loadEvent: document.getElementById("loadEvent"),
  setupError: document.getElementById("setupError"),
  modeTabs: document.getElementById("modeTabs"),
  categoryRow: document.getElementById("categoryRow"),
  roundSelect: document.getElementById("roundSelect"),
  watchRound: document.getElementById("watchRound"),
  trainingHint: document.getElementById("trainingHint"),
  startTraining: document.getElementById("startTraining"),
  sequenceRow: document.getElementById("sequenceRow"),
  sequenceLabel: document.getElementById("sequenceLabel"),
  sequenceList: document.getElementById("sequenceList"),
  addRoundToSequence: document.getElementById("addRoundToSequence"),
  pairedEntryHint: document.getElementById("pairedEntryHint"),
  addPairedToSequence: document.getElementById("addPairedToSequence"),
  trainingEntryHint: document.getElementById("trainingEntryHint"),
  addTrainingToSequence: document.getElementById("addTrainingToSequence"),
  showNextPreview: document.getElementById("showNextPreview"),
  watchSequence: document.getElementById("watchSequence"),
  watchSequenceLocal: document.getElementById("watchSequenceLocal"),
  setup: document.getElementById("setup"),
  board: document.getElementById("board"),
  controller: document.getElementById("controller"),
  backBtn: document.getElementById("backBtn"),
  kioskBtn: document.getElementById("kioskBtn"),
  roundTitle: document.getElementById("roundTitle"),
  statusLine: document.getElementById("statusLine"),
  hostLabel: document.getElementById("hostLabel"),
  pairedBar: document.getElementById("pairedBar"),
  pairedLabel: document.getElementById("pairedLabel"),
  pairedSwitchBtn: document.getElementById("pairedSwitchBtn"),
  trainingControls: document.getElementById("trainingControls"),
  trainingBack: document.getElementById("trainingBack"),
  trainingNext: document.getElementById("trainingNext"),
  shareRow: document.getElementById("shareRow"),
  shareLink: document.getElementById("shareLink"),
  copyLink: document.getElementById("copyLink"),
  shareQr: document.getElementById("shareQr"),
  controlShareRow: document.getElementById("controlShareRow"),
  controlLink: document.getElementById("controlLink"),
  copyControlLink: document.getElementById("copyControlLink"),
  controlQr: document.getElementById("controlQr"),
  groupTabs: document.getElementById("groupTabs"),
  routeTabs: document.getElementById("routeTabs"),
  swapRow: document.getElementById("swapRow"),
  swapLanesBtn: document.getElementById("swapLanesBtn"),
  boulderModeRow: document.getElementById("boulderModeRow"),
  lanes: document.getElementById("lanes"),
  nextInSequence: document.getElementById("nextInSequence"),
  nextInSequenceLabel: document.getElementById("nextInSequenceLabel"),
  skipToNextBtn: document.getElementById("skipToNextBtn"),
  sessionPanel: document.getElementById("sessionPanel"),
  sessionHostState: document.getElementById("sessionHostState"),
  sessionHostId: document.getElementById("sessionHostId"),
  sessionHostVersion: document.getElementById("sessionHostVersion"),
  sessionOnline: document.getElementById("sessionOnline"),
  sessionLink: document.getElementById("sessionLink"),
  copySessionLink: document.getElementById("copySessionLink"),
  sessionQr: document.getElementById("sessionQr"),
  sessionDirty: document.getElementById("sessionDirty"),
  applySession: document.getElementById("applySession"),
  reloadSession: document.getElementById("reloadSession"),
  openSessionBoard: document.getElementById("openSessionBoard"),
  leaveSession: document.getElementById("leaveSession"),
  sessionCreateRow: document.getElementById("sessionCreateRow"),
  sessionPassword: document.getElementById("sessionPassword"),
  createSession: document.getElementById("createSession"),
  sessionLoginRow: document.getElementById("sessionLoginRow"),
  sessionJoinId: document.getElementById("sessionJoinId"),
  sessionJoinPassword: document.getElementById("sessionJoinPassword"),
  loginSession: document.getElementById("loginSession"),
  sessionMsg: document.getElementById("sessionMsg"),
  controllerBackBtn: document.getElementById("controllerBackBtn"),
  controllerTitle: document.getElementById("controllerTitle"),
  controllerStatus: document.getElementById("controllerStatus"),
  controllerLanes: document.getElementById("controllerLanes"),
  controllerGate: document.getElementById("controllerGate"),
  controllerPassword: document.getElementById("controllerPassword"),
  controllerUnlock: document.getElementById("controllerUnlock"),
  controllerMsg: document.getElementById("controllerMsg"),
  controllerEntryRow: document.getElementById("controllerEntryRow"),
  controllerEntry: document.getElementById("controllerEntry"),
  controllerExtra: document.getElementById("controllerExtra"),
  controlRestart: document.getElementById("controlRestart"),
  controlFinish: document.getElementById("controlFinish"),
  sessionControlRow: document.getElementById("sessionControlRow"),
  sessionControlLink: document.getElementById("sessionControlLink"),
  copySessionControlLink: document.getElementById("copySessionControlLink"),
  sessionControlQr: document.getElementById("sessionControlQr"),
  controlBack: document.getElementById("controlBack"),
  controlNext: document.getElementById("controlNext"),
  addSplitToSequence: document.getElementById("addSplitToSequence"),
  splitEntryHint: document.getElementById("splitEntryHint"),
  sessionPlanSummary: document.getElementById("sessionPlanSummary"),
  juryPanel: document.getElementById("juryPanel"),
  juryLink: document.getElementById("juryLink"),
  rechnerLink: document.getElementById("rechnerLink"),
  rechnerQr: document.getElementById("rechnerQr"),
  copyRechnerLink: document.getElementById("copyRechnerLink"),
  copyJuryLink: document.getElementById("copyJuryLink"),
  juryQr: document.getElementById("juryQr"),
  jury: document.getElementById("jury"),
  juryBackBtn: document.getElementById("juryBackBtn"),
  juryStatus: document.getElementById("juryStatus"),
  juryGate: document.getElementById("juryGate"),
  juryPassword: document.getElementById("juryPassword"),
  juryUnlock: document.getElementById("juryUnlock"),
  juryMsg: document.getElementById("juryMsg"),
  juryForm: document.getElementById("juryForm"),
  juryRound: document.getElementById("juryRound"),
  juryScopeRow: document.getElementById("juryScopeRow"),
  juryScope: document.getElementById("juryScope"),
  juryAthlete: document.getElementById("juryAthlete"),
  juryAthleteList: document.getElementById("juryAthleteList"),
  juryBoulderRow: document.getElementById("juryBoulderRow"),
  juryBoulder: document.getElementById("juryBoulder"),
  juryStep1Msg: document.getElementById("juryStep1Msg"),
  juryGapMode: document.getElementById("juryGapMode"),
  juryPosRow: document.getElementById("juryPosRow"),
  juryPos: document.getElementById("juryPos"),
  juryPosInfo: document.getElementById("juryPosInfo"),
  juryClash: document.getElementById("juryClash"),
  juryReuseRow: document.getElementById("juryReuseRow"),
  juryReuse: document.getElementById("juryReuse"),
  juryPreview: document.getElementById("juryPreview"),
  juryAdd: document.getElementById("juryAdd"),
  juryCancel: document.getElementById("juryCancel"),
  juryList: document.getElementById("juryList"),
};

let pollTimer = null;
let lastRoundData = null;
// A split view's per-column poll results (6.23/6.50), rebuilt every pollCurrent()
// tick - { round } or { error } per entry, parallel to
// the current split view's columns. Kept so a group/route tab click inside one
// column can re-render without waiting for the next 3s tick, same role
// lastRoundData plays for the normal single-round board.
let lastMultiResults = null;

// Bumped at the start of every pollCurrent() call (the natural 3s timer AND
// a manual "Switch category now" click both go through it). Whichever call
// started LAST "owns" the token; an older, still-in-flight call checks its
// own captured copy against this after every await and bails out silently
// if it's been superseded - otherwise a slow response from an earlier call
// could land after a newer one and overwrite the display with stale data
// (e.g. a manual switch click racing the next automatic tick). Purely a
// robustness measure - not tied to any specific bug report.
let pollToken = 0;

// Tracks what the currently-watched board is showing, so re-renders (poll
// ticks, group-tab clicks) and the share link stay in sync without having
// to thread these values through every function call.
//   - watch:    { kind: "watch", host, eventId, group, route, sequence, showNextPreview }
//   - training: { kind: "training", host, eventId, roundId, control, route }
// (A Split View is no kind of its own any more - it is a `{ type: "split" }`
// entry of a watch sequence, 6.50; old `multi=` links and saved selections are
// converted by legacyMultiToWatch().)
// `route`, like `group`, dedicates this tablet to one or several
// routes/boulders instead of the full lanes grid (6.22) - `null`/absent
// means "show all"; otherwise an array of route names (a single route is
// just an array of length one, same convention as `sequence` below).
// `sequence` is always an array - a single round is just an array of length
// one - see "Sequence mode" below. Each entry is either
// { type: "round", id } or { type: "paired", a, b } (see 6.12).
// Multimode's `entries` (6.23) are up to 5 side-by-side columns, each its
// own independent watch-selection-minus-host/event: { sequence,
// sequenceIndex, group, route } - `sequence` is the SAME token shape as
// above (but only ever `{type:"round",id}`, no "paired" - Speed is out of
// scope for Multimode), `sequenceIndex` tracks that column's own position
// exactly like the top-level `sequenceIndex` below does for normal
// Sequence mode, just once per column instead of once globally.
let currentSelection = null;

// Which entry of the sequence is currently showing. Always restarts at 0 on
// load/reload rather than being persisted - pollCurrent() catches up through
// any already-finished entries immediately, so this converges on the right
// one within a poll or two regardless.
let sequenceIndex = 0;

// Caches a round's "Category — Round" label by id (6.10's "next up" strip
// below the lanes) - round metadata (category/round name) never changes
// within a session, so this is safe to keep indefinitely and avoids
// re-fetching the same not-yet-current round on every 3s poll tick.
const roundLabelCache = new Map();

// State for the paired ("interleaved") entry currently active, if any -
// { entryIndex, activeSide: "a" | "b" }. Reset whenever sequenceIndex moves
// to a different entry. null when the current entry isn't a paired one.
let pairedState = null;
// The progress of a split-view sequence entry (6.50): each column runs through
// its own rounds independently (like the Split View mode), so the entry keeps
// one { sequence, sequenceIndex, group, route } per column. Rebuilt whenever
// the entry (by key) or its position changes, like pairedState.
let splitState = null; // { entryIndex, key, entries }

// Entries queued up on the setup screen before "Show sequence" is clicked -
// purely local UI state, richer than the playback form (keeps labels for
// display): { type: "round", roundId, label } |
// { type: "paired", aId, aLabel, bId, bLabel }.
let sequenceBuilder = [];

// Shared sessions (6.46) - see the "Shared sessions" section near the end of
// this file. Declared up here (not next to the code that uses them) so no
// early call from the setup-screen render functions can hit a temporal-dead-
// zone error before that section has run.
// The event the setup screen currently has loaded ({ host, eventId }), or
// null - what "Create shared session" publishes the plan for.
let loadedEvent = null;
// While THIS device hosts a session: { id, hostKey, record, version, plan }.
let hostSession = null;
// Whether the setup screen's editor currently reflects the hosted session's
// plan (it was loaded from it, or the session was created from it). Starts
// false on every page load and goes false again whenever an event is
// (re)loaded, because the editor then holds defaults - without this, a
// fresh/reset editor would look like "unapplied changes" and one click on
// "Apply to all tablets" would overwrite the live plan with those defaults.
let hostEditorBound = false;
// Last known state of the connection to the session the board follows:
// "ok" | "offline" (server unreachable) | "lost" (server forgot the session).
let sessionConnection = "ok";

// Which setup-screen mode is selected: "single" | "sequence" | "training".
let currentMode = "single";
// How many rounds in the currently-loaded event are Speed elimination
// format - the "interleave two finals" row only makes sense with 2+.
let eliminationCount = 0;
// The currently-loaded event's rounds, kept around (not just a local
// inside populateRounds()) so populateRoundSelect() can rebuild
// #roundSelect's options whenever the mode changes, not just once at load
// time - Training mode filters this down to Speed only.
let loadedEntries = [];
// Just the Speed elimination subset of loadedEntries (6.12) - kept around
// separately so renderSequenceBuilder()'s paired-entry rows can populate
// their own two <select>s without recomputing this filter on every
// render.
let loadedEliminationEntries = [];

// Training mode's shared roster (fetched once per session) and the current
// manual position (polled from the server so a second device can drive it -
// see the /api/training endpoint and ARCHITECTURE.md 6.11).
let trainingRoundData = null;
let trainingIndex = 0;
let trainingPollTimer = null;

function saveSelection(sel) {
  // A session selection is stored as just a pointer plus this tablet's own
  // view preferences - never the plan itself, or a bookmarked/reloaded tablet
  // would come back on a stale copy of the plan instead of the live one.
  const toSave = sel?.sessionId
    ? {
        kind: "session",
        sessionId: sel.sessionId,
        host: sel.host,
        eventId: sel.eventId,
        route: sel.route ?? null,
        group: sel.group ?? null,
        swap: !!sel.swap,
        order: sel.order ?? null,
        colOrder: sel.colOrder ?? null,
      }
    : sel;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
}
function loadSelection() {
  try {
    return legacyMultiToWatch(JSON.parse(localStorage.getItem(STORAGE_KEY)));
  } catch {
    return null;
  }
}

// A selection saved by a version that still had the Split View mode
// (`{ kind: "multi", entries }`) becomes the same thing as a split-view entry
// of a watch sequence (6.50), so a tablet bookmarked/last-used on a Split View
// keeps showing it.
function legacyMultiToWatch(sel) {
  if (sel?.kind !== "multi" || !Array.isArray(sel.entries) || !sel.entries.length) return sel?.kind === "multi" ? null : sel;
  return {
    kind: "watch",
    host: sel.host,
    eventId: sel.eventId,
    group: null,
    route: null,
    sequence: [
      {
        type: "split",
        columns: sel.entries.slice(0, 5).map((e) => ({
          sequence: (e.sequence ?? []).map((r) => ({ type: "round", id: r.id })),
          group: e.group ?? null,
          route: e.route ?? null,
        })),
      },
    ],
    showNextPreview: true,
    swap: false,
  };
}

// Boulder-finals-only display mode (6.17): "interval" (default, matches
// Qualification's reading) vs "world_series" (padded-distance queue, see
// computeBoulderLane()). results.info's format_identifier doesn't tell us
// which physical final format a round actually uses, so this is a manual
// per-round choice, remembered by round id (not per-tablet) since it's a
// property of the real event, not a personal display preference.
const BOULDER_FINAL_MODE_KEY = "callzone-boulder-final-mode";
function loadBoulderFinalMode(roundId) {
  try {
    const modes = JSON.parse(localStorage.getItem(BOULDER_FINAL_MODE_KEY)) ?? {};
    return modes[roundId] ?? "interval";
  } catch {
    return "interval";
  }
}
function saveBoulderFinalMode(roundId, mode) {
  let modes = {};
  try {
    modes = JSON.parse(localStorage.getItem(BOULDER_FINAL_MODE_KEY)) ?? {};
  } catch {
    modes = {};
  }
  modes[roundId] = mode;
  localStorage.setItem(BOULDER_FINAL_MODE_KEY, JSON.stringify(modes));
}

function parseSequenceToken(token) {
  // `t<roundId>` is a Speed training entry (6.47) - round ids are plain
  // digits, so the leading letter can't be mistaken for one.
  if (/^t\d+$/.test(token)) return { type: "training", id: token.slice(1) };
  // `m<column>*<column>...` is a split view (6.50); a column is
  // `roundId+roundId~group~route+route`, the same shape the Split View mode's
  // own `multi=` link uses.
  if (/^m\d*[~+*\d]/.test(token) || token === "m") {
    const columns = token
      .slice(1)
      .split("*")
      .map((column) => {
        const [roundsStr, group, routeStr] = column.split("~");
        return {
          sequence: (roundsStr ?? "").split("+").filter(Boolean).map((id) => ({ type: "round", id })),
          group: group || null,
          route: routeStr ? routeStr.split("+").filter(Boolean) : null,
        };
      });
    return { type: "split", columns };
  }
  const [a, b] = token.split("+");
  return b ? { type: "paired", a, b } : { type: "round", id: a };
}

// Lets each tablet be bookmarked straight to "its" category (and, for
// Boulder rounds with groups, "its" group), so it doesn't need the setup
// screen on every reload - see buildShareLink/startWatching. `rounds`
// (comma-separated) is the sequence-mode form, where a paired entry is
// written as `idA+idB`; `round` (singular) is the original single-round
// form, still read for backwards compatibility with links generated before
// sequences existed. `training=<roundId>` is a distinct flow entirely (no
// live results to poll - see 6.11); `control=1` alongside it marks this
// device as a controller rather than the wall display.
// `order=3,1,2` (6.53): this tablet's own order of the routes/boulders of a
// Lead/Boulder round - a display preference like `swap`, never part of a plan.
function orderParam(params) {
  const list = params.get("order")?.split(",").filter(Boolean);
  return list?.length ? list : null;
}

// `corder=2+1*` (6.53): the same per Split View column - columns separated by
// `*`, route names by `+`, an empty column = natural order. `null` when no column
// has an order.
function colOrderFromParam(value) {
  if (!value) return null;
  const columns = value.split("*").map((c) => {
    const names = c.split("+").filter(Boolean);
    return names.length ? names : null;
  });
  return columns.some(Boolean) ? columns : null;
}
function colOrderToParam(colOrder) {
  if (!colOrder?.some(Boolean)) return null;
  return colOrder.map((names) => (names?.length ? names.join("+") : "")).join("*");
}

function readUrlSelection() {
  const params = new URLSearchParams(location.search);

  // `s=<sessionId>` (6.46): this tablet follows a shared session. Host, event
  // and the plan itself come from the server; only this tablet's own view
  // preferences (route/group tabs of a normal session, lane swap) live in
  // the URL.
  // Session ids are lowercase; tolerate a link that was retyped or autocapitalized.
  const sessionId = params.get("s")?.trim().toLowerCase();
  if (sessionId) {
    const routeParam = params.get("route");
    return {
      kind: "session",
      sessionId,
      route: routeParam ? routeParam.split(",").filter(Boolean) : null,
      group: params.get("group"),
      swap: params.get("swap") === "1",
      order: orderParam(params),
      colOrder: colOrderFromParam(params.get("corder")),
      // `control=1` opens the training controller of the session (6.47),
      // which asks for the host password instead of showing a board.
      control: params.get("control") === "1",
      // `jp=1` opens the jury president's page for technical incidents (6.48).
      jury: params.get("jp") === "1",
    };
  }

  const host = params.get("host");
  const eventId = params.get("event");
  if (!host || !eventId) return null;

  // `route` is a comma-separated list of route names (6.22) - one or
  // several routes/boulders this tablet is dedicated to, or absent/empty
  // for "show everything".
  const routeParam = params.get("route");
  const route = routeParam ? routeParam.split(",").filter(Boolean) : null;

  // `swap=1` (Speed lane swap) is a per-tablet display preference like
  // `route` - which physical wall a tablet faces decides whether Lane A
  // should sit left or right. Display order only, never touches any logic.
  const swap = params.get("swap") === "1";

  const trainingRoundId = params.get("training");
  if (trainingRoundId) {
    return {
      kind: "training",
      host,
      eventId,
      roundId: trainingRoundId,
      control: params.get("control") === "1",
      route,
      swap,
    };
  }

  // `multi` (6.23) is a comma-separated list of columns, each
  // `roundId1+roundId2~group~route1+route2` (three `~`-separated fields,
  // empty stays empty). `+` joins both a column's own round sequence and
  // its selected route names - unambiguous since `~` already separates the
  // three fields before either gets split on `+`.
  // Old Split View links (`multi=` - the Split View mode no longer exists, a
  // split view is a sequence entry now, 6.50) still open: each column is
  // `roundId1+roundId2~group~route1+route2` (three `~`-separated fields,
  // empty stays empty).
  const multiParam = params.get("multi");
  if (multiParam) {
    const columns = multiParam
      .split(",")
      .filter(Boolean)
      .slice(0, 5)
      .map((token) => {
        const [roundsStr, group, routeStr] = token.split("~");
        return {
          // An empty sequence is a legitimate column (6.23).
          sequence: (roundsStr ?? "").split("+").filter(Boolean).map((id) => ({ type: "round", id })),
          group: group || null,
          route: routeStr ? routeStr.split("+").filter(Boolean) : null,
        };
      });
    if (columns.length) return { kind: "watch", host, eventId, group: null, route: null, sequence: [{ type: "split", columns }], showNextPreview: true, swap: false, colOrder: colOrderFromParam(params.get("corder")) };
  }

  const group = params.get("group");
  const roundsParam = params.get("rounds");
  const roundParam = params.get("round");
  const sequence = roundsParam
    ? roundsParam.split(",").filter(Boolean).map(parseSequenceToken)
    : roundParam
    ? [parseSequenceToken(roundParam)]
    : null;
  // Default "1" (on) when absent - an older, already-shared link without
  // this param should get the new default-on behavior, not silently fall
  // back to off.
  const showNextPreview = params.get("preview") !== "0";
  return sequence ? { kind: "watch", host, eventId, group, route, sequence, showNextPreview, swap, order: orderParam(params), colOrder: colOrderFromParam(params.get("corder")) } : null;
}

function buildShareLink(sel) {
  const url = new URL(location.pathname, location.origin);
  if (sel.sessionId) {
    url.searchParams.set("s", sel.sessionId);
    // Only a normal (watch) session has per-tablet view preferences; a Split
    // View session's groups/routes belong to the plan.
    if (sel.kind === "watch") {
      if (sel.group) url.searchParams.set("group", sel.group);
      if (sel.route?.length) url.searchParams.set("route", sel.route.join(","));
      if (sel.swap) url.searchParams.set("swap", "1");
      if (sel.order?.length) url.searchParams.set("order", sel.order.join(","));
      if (colOrderToParam(sel.colOrder)) url.searchParams.set("corder", colOrderToParam(sel.colOrder));
    }
    return url.toString();
  }
  url.searchParams.set("host", sel.host);
  url.searchParams.set("event", sel.eventId);

  if (sel.kind === "training") {
    url.searchParams.set("training", sel.roundId);
    if (sel.control) url.searchParams.set("control", "1");
    if (sel.route?.length) url.searchParams.set("route", sel.route.join(","));
    if (sel.swap) url.searchParams.set("swap", "1");
    return url.toString();
  }

  const tokens = sel.sequence.map((e) =>
    e.type === "paired"
      ? `${e.a}+${e.b}`
      : e.type === "training"
      ? `t${e.id}`
      : e.type === "split"
      ? `m${e.columns.map((c) => `${c.sequence.map((r) => r.id).join("+")}~${c.group ?? ""}~${(c.route ?? []).join("+")}`).join("*")}`
      : e.id
  );
  // `round=` (singular) is the original single-round form; anything that isn't
  // a plain round (a split view, a training, a paired entry) needs the token
  // list form even when it is the only entry.
  if (tokens.length > 1 || sel.sequence[0].type !== "round") url.searchParams.set("rounds", tokens.join(","));
  else url.searchParams.set("round", tokens[0]);
  if (sel.group) url.searchParams.set("group", sel.group);
  if (sel.route?.length) url.searchParams.set("route", sel.route.join(","));
  // Only written when off - "1" is the default readUrlSelection() already
  // assumes when the param is absent, so an untouched (checked) checkbox
  // doesn't need to clutter every share link with "preview=1".
  if (sel.showNextPreview === false) url.searchParams.set("preview", "0");
  if (sel.swap) url.searchParams.set("swap", "1");
  if (sel.order?.length) url.searchParams.set("order", sel.order.join(","));
  if (colOrderToParam(sel.colOrder)) url.searchParams.set("corder", colOrderToParam(sel.colOrder));
  return url.toString();
}

// Speed lane swap (display order only): mirrors the lane order for a tablet
// that faces the walls from the other side. Applied to already-built
// {lane, previewRoute} pairs, never to the data that feeds
// computeLane()/computeSpeedElimination() - lane identity (name, preview
// mapping) is decided BEFORE the reversal, so the swap can't mismatch a
// lane with its own athletes or its next-category preview.
function orderLanesForDisplay(items) {
  return currentSelection?.swap ? [...items].reverse() : items;
}

// The swap button only exists while a Speed board with 2+ visible lanes is
// on screen; every render function hides it first (like the tab rows) and
// only the Speed branches show it again.
function showSwapButton() {
  el.swapRow.hidden = false;
  const on = !!currentSelection?.swap;
  el.swapLanesBtn.classList.toggle("active", on);
  el.swapLanesBtn.setAttribute("aria-pressed", String(on));
}

el.swapLanesBtn.addEventListener("click", () => {
  if (!currentSelection) return;
  currentSelection.swap = !currentSelection.swap;
  saveSelection(currentSelection);
  setShareLink(buildShareLink(currentSelection));
  // Re-render through the mode's own poll/render path, NOT a plain
  // renderBoard(lastRoundData): for a paired entry that would bypass the
  // stage-locked renderPairedBoard() (the skip-ahead bug, 6.12).
  if (currentSelection.kind === "training") renderTrainingBoard(trainingRoundData, trainingIndex);
  else if (currentSelection.kind === "watch") pollCurrent();
});

// Renders a scannable QR code for `url` into `container` (replacing any
// previous content) - lets a second device (phone, another tablet) open
// the exact same link without typing or copy-pasting it, alongside the
// existing "Link for this tablet" / "Link to control from another device"
// text fields. `qrcode` comes from the vendored qrcode.js (Kazuhiko Arase,
// MIT) loaded before this script - no network/CDN dependency, consistent
// with this app having no other external runtime dependencies. `scalable:
// true` omits fixed pixel width/height on the generated <svg> so it scales
// via CSS (`.qr-code`) purely off the embedded viewBox.
function renderQrCode(container, url) {
  const qr = qrcode(0, "M");
  qr.addData(url);
  qr.make();
  container.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
}

// Small, unobtrusive "which server is this tablet actually pointed at"
// hint next to the "Updated HH:MM:SS" status line - with six selectable
// hosts now (4.1) instead of the original three, a tablet accidentally
// pointed at the wrong tenant (e.g. `usac` instead of `dav`) would
// otherwise be invisible from the board alone, only visible in the URL.
// Reads the host's display label from #host's own <option> text rather
// than a second copy of the same strings - those options are static
// markup in index.html, always present regardless of whether this tablet
// went through the interactive "Load event" flow or a direct deep link
// (unlike #roundSelect's options, which only populateRounds() fills in -
// see 6.19's "Next up" strip for why that distinction matters here too).
function updateHostLabel(hostKey) {
  const base = el.host.querySelector(`option[value="${hostKey}"]`)?.textContent ?? hostKey;
  // Session tablets also show which session they follow and whether they are
  // still hearing from the server (6.46) - the one thing staff need to know
  // when a plan change doesn't arrive.
  const sel = currentSelection;
  let suffix = "";
  if (sel?.sessionId) {
    suffix = ` · Session ${sel.sessionId}`;
    if (sessionConnection === "offline") suffix += " (offline - showing last plan)";
    else if (sessionConnection === "lost") suffix += " (ended - showing last plan)";
  }
  el.hostLabel.textContent = base + suffix;
}

function setShareLink(url) {
  el.shareLink.value = url;
  renderQrCode(el.shareQr, url);
}
function setControlLink(url) {
  el.controlLink.value = url;
  renderQrCode(el.controlQr, url);
}

function showError(msg) {
  el.setupError.textContent = msg;
  el.setupError.hidden = !msg;
}

async function loadEvent() {
  const eventId = el.eventId.value.trim();
  const host = el.host.value;
  if (!eventId) {
    showError("Please enter an Event ID.");
    return;
  }
  showError("");
  el.loadEvent.disabled = true;
  el.loadEvent.textContent = "Loading…";
  try {
    const res = await fetch(`/api/event/${host}/${encodeURIComponent(eventId)}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `Error ${res.status}`);
    populateRounds(data, host, eventId);
  } catch (err) {
    showError(`Couldn't load event: ${err.message}`);
    el.modeTabs.hidden = true;
    el.categoryRow.hidden = true;
  } finally {
    el.loadEvent.disabled = false;
    el.loadEvent.textContent = "Load event";
  }
}

// Link to Pace (/pace/, a separate Speed schedule tool, 6.59) next to the mode
// tabs - only for events with Speed rounds, with this event handed over in the
// query string so Pace loads it right away.
function updatePaceLink(host, eventId, hasSpeed) {
  const link = document.getElementById("paceLink");
  const sep = document.getElementById("paceSep");
  if (!link || !sep) return;
  link.hidden = sep.hidden = !hasSpeed;
  link.href = `/pace/?host=${encodeURIComponent(host)}&event=${encodeURIComponent(eventId)}`;
}

const STATUS_LABEL = {
  active: "live",
  pending: "not started",
  finished: "finished",
};

// Shows only the setup-screen controls relevant to the selected mode -
// replaces an earlier design with several independent checkboxes, which
// turned out confusing (unclear which checkbox went with which dropdown).
function setMode(mode) {
  currentMode = mode;
  for (const btn of el.modeTabs.querySelectorAll(".mode-tab")) {
    btn.classList.toggle("active", btn.dataset.mode === mode);
  }
  el.watchRound.hidden = mode !== "single";
  el.startTraining.hidden = mode !== "training";
  // Single source of truth for both - they must always show/hide together
  // (the hint explains what the button next to it does), so there's no
  // second copy of this condition to drift out of sync with this one.
  el.pairedEntryHint.hidden = el.addPairedToSequence.hidden = mode !== "sequence" || eliminationCount < 2;
  // Same pairing rule for the training button and its hint (6.47): only
  // Speed rounds can be trained on (Training mode's own rule, 6.13).
  el.trainingEntryHint.hidden = el.addTrainingToSequence.hidden = mode !== "sequence" || !loadedEntries.some((e) => e.isSpeed);
  el.splitEntryHint.hidden = el.addSplitToSequence.hidden = mode !== "sequence" || !loadedEntries.some((e) => !e.isSpeed);
  // Multimode and Sequence both pick their round(s) inside their own
  // per-mode section now (#sequenceRow's own live rows,
  // 6.10/6.23) - neither has any use for the shared "Category / round"
  // picker above, unlike Single round and Training.
  el.categoryRow.hidden = mode === "sequence" || el.modeTabs.hidden;
  populateRoundSelect();
  renderSequenceBuilder();
  updateTrainingEligibility();
  updateSessionPanelForMode();
  updateSessionDirty();
}

// Shared sessions belong to the Sequence mode (Advanced) ONLY (6.50): Single
// round and Training don't show the session panel at all - they are for one
// device and can't feed or change a session. The host state (a session this
// device hosts) is kept and comes back when the Sequence tab is opened again.
function updateSessionPanelForMode() {
  el.sessionPanel.hidden = currentMode !== "sequence";
}

// Rebuilds #roundSelect's options from loadedEntries - filtered to Speed
// only in Training mode (which has no concept of Lead/Boulder, 6.11),
// everything otherwise. Called on every mode switch, not just once when
// the event loads, so switching into/out of Training re-filters live
// instead of just disabling "Start training" after the fact. Preserves
// the previous selection if it's still in the new (possibly narrower)
// list, so toggling between modes doesn't reset an otherwise-still-valid
// pick back to the first option every time.
function populateRoundSelect() {
  const previousValue = el.roundSelect.value;
  const filtered = currentMode === "training" ? loadedEntries.filter((e) => e.isSpeed) : loadedEntries;
  el.roundSelect.innerHTML = "";
  for (const entry of filtered) {
    const opt = document.createElement("option");
    opt.value = entry.roundId;
    opt.textContent = `${entry.label} (${STATUS_LABEL[entry.status] ?? entry.status})`;
    opt.dataset.speed = entry.isSpeed ? "1" : "";
    el.roundSelect.appendChild(opt);
  }
  if (filtered.some((e) => e.roundId === previousValue)) el.roundSelect.value = previousValue;
}

// Training mode only makes sense for Speed (Lead/Boulder have no concept of
// a training session with no live results.info round behind it - see
// 6.11) - the hint stays visible for the whole time Training mode is active
// (the round dropdown is silently pre-filtered to Speed via
// populateRoundSelect(), so this explains why fewer entries show up there),
// and "Start training" is disabled whenever the currently-selected round
// isn't Speed.
function updateTrainingEligibility() {
  if (currentMode !== "training") {
    el.trainingHint.hidden = true;
    return;
  }
  el.trainingHint.hidden = false;
  const opt = el.roundSelect.selectedOptions[0];
  const isSpeed = opt?.dataset.speed === "1";
  el.startTraining.disabled = !isSpeed;
}

function populateRounds(eventData, host, eventId) {
  loadedEvent = { host, eventId };
  hostEditorBound = false;
  // A freshly-loaded event starts with an empty sequence builder -
  // carrying over entries from a previously-loaded event would silently mix
  // events.
  sequenceBuilder = [];

  const entries = [];
  for (const dcat of eventData.d_cats ?? []) {
    for (const round of dcat.category_rounds ?? []) {
      entries.push({
        // Stringified - results.info's category_round_id is a number, but
        // every other roundId in this app (URL params, <select> values,
        // sequence/entry tokens) is always a string. Comparing this against
        // one of those with `===` (e.g. Multimode's discipline-lock lookup)
        // silently never matches otherwise - a real bug found live: an
        // `entries.find(e => e.roundId === roundId)` lookup always missed,
        // so the cheap Speed pre-check never fired and Speed rounds could
        // slip into Multimode undetected.
        roundId: String(round.category_round_id),
        label: `${dcat.dcat_name} — ${round.name}`,
        status: round.status,
        // Prefix match, not an exact-year match - confirmed live against a
        // real production event (dav.results.info #2069, 2026-09-05) that
        // "speed_elimination_ifsc_2023" is also real and currently in use
        // there, with the exact same speed_elimination_stages[] shape as
        // the "_2026" variant our dav-stage test fixtures happen to use
        // exclusively. An exact match against just "_2026" silently made
        // every "_2023" event's eliminationCount 0, hiding "+ Add paired
        // entry" (6.12) permanently for that whole event - reported live
        // as "the button never comes back", which is really "it was never
        // there in the first place, only stage-test data ever exercised
        // this correctly."
        isElimination: round.format_identifier?.startsWith("speed_elimination_ifsc_") ?? false,
        isSpeed: round.format_identifier?.startsWith("speed_") ?? false,
        // Confirmed prefix for every known Boulder format_identifier
        // variant (qualification, both group shapes, every finals variant
        // - see AGENTS.md's fixture table), same confidence level as
        // isSpeed above - used to pre-filter Multimode's per-column round
        // pickers by discipline without a fetch. Never used to positively
        // identify Lead (no confirmed Lead prefix pattern, AGENTS.md rule
        // 2) - only to rule Boulder in/out; Multimode treats "not Speed,
        // not Boulder" as Lead by elimination, since those are the only
        // three disciplines this app (or results.info) has.
        isBoulder: round.format_identifier?.startsWith("boulder_") ?? false,
      });
    }
  }
  const rank = { active: 0, pending: 1, finished: 2 };
  entries.sort((a, b) => (rank[a.status] ?? 9) - (rank[b.status] ?? 9) || a.label.localeCompare(b.label));

  // #roundSelect itself is (re)populated by setMode() below, via
  // populateRoundSelect() - it needs loadedEntries set first, but doesn't
  // need populating twice here too.
  loadedEntries = entries;
  // #categoryRow's own visibility is finished off by setMode() below (also
  // mode-dependent - hidden in Multimode, which picks rounds per column
  // instead), but el.modeTabs.hidden must already be correct before that
  // call since setMode() reads it.
  el.modeTabs.hidden = entries.length === 0;
  if (entries.length === 0) showError("This event has no categories/rounds.");
  updatePaceLink(host, eventId, entries.some((e) => e.isSpeed));

  // Only Speed elimination rounds have stages to interleave on - quali
  // rounds and non-Speed finals have nothing analogous (see 6.12).
  loadedEliminationEntries = entries.filter((e) => e.isElimination);
  eliminationCount = loadedEliminationEntries.length;
  setMode(currentMode);

  el.watchRound.onclick = () => {
    const roundId = el.roundSelect.value;
    if (!roundId) return;
    startWatching({ kind: "watch", host, eventId, group: null, route: null, sequence: [{ type: "round", id: roundId }] });
  };

  // Appends a new round, pre-filled with the first one not already used
  // anywhere in the sequence - never a duplicate by default (6.10,
  // matching Multimode's "+ Add Sequence", 6.23). Disabled once every
  // round is already in the sequence (see renderSequenceBuilder()'s
  // disabled-state check) rather than silently doing nothing on click.
  el.addRoundToSequence.onclick = () => {
    const used = usedInSequenceBuilder();
    const entry = loadedEntries.find((e) => !used.has(e.roundId));
    if (!entry) return;
    sequenceBuilder.push({ type: "round", roundId: entry.roundId, label: entryLabel(entry) });
    renderSequenceBuilder();
  };

  // Appends a new paired entry (6.12), pre-filled with the first two
  // not-already-used Speed elimination rounds - same reasoning as above.
  el.addPairedToSequence.onclick = () => {
    const used = usedInSequenceBuilder();
    const available = loadedEliminationEntries.filter((e) => !used.has(e.roundId));
    if (available.length < 2) return;
    const [a, b] = available;
    sequenceBuilder.push({ type: "paired", aId: a.roundId, aLabel: entryLabel(a), bId: b.roundId, bLabel: entryLabel(b) });
    renderSequenceBuilder();
  };

  // Appends a Speed training (6.47), pre-filled with the first Speed round
  // that has no training yet. It borrows that round's startlist/order and is
  // stepped manually - it does NOT claim the round, so the same round can
  // also be in the sequence as the real thing.
  el.addTrainingToSequence.onclick = () => {
    const used = usedTrainingInBuilder();
    const entry = loadedEntries.find((e) => e.isSpeed && !used.has(e.roundId));
    if (!entry) return;
    sequenceBuilder.push({ type: "training", roundId: entry.roundId, label: entryLabel(entry) });
    renderSequenceBuilder();
  };

  // Appends a split view (6.50) with two empty columns - the rounds are picked
  // in its own columns, like the Split View mode.
  el.addSplitToSequence.onclick = () => {
    sequenceBuilder.push({
      type: "split",
      columns: [
        { items: [], group: null, route: null },
        { items: [], group: null, route: null },
      ],
    });
    renderSequenceBuilder();
  };

  // While this device hosts the session of this event, the main button shows
  // the SESSION (what every tablet sees, with TIs and plan changes) and the
  // local playback is the small link under it (6.58).
  el.watchSequence.onclick = () => {
    if (hostedSessionForLoadedEvent()) {
      if (!el.sessionDirty.hidden && !confirm("Your changes to the plan are not applied to the tablets yet. Show the session as the tablets see it now?")) return;
      el.openSessionBoard.click();
      return;
    }
    watchLocalSequence();
  };
  el.watchSequenceLocal.onclick = watchLocalSequence;
  updateSequenceStartButton();

  function watchLocalSequence() {
    if (!sequenceBuilder.length) {
      showError("Add at least one round to the sequence.");
      return;
    }
    if (sequenceBuilder.some((item) => item.type === "split" && !splitItemHasRounds(item))) {
      showError("A split view needs at least one round in one of its columns.");
      return;
    }
    showError("");
    const sequence = sequenceBuilder.map((item) =>
      sequenceItemToEntry(item)
    );
    startWatching({
      kind: "watch",
      host,
      eventId,
      group: null,
      route: null,
      sequence,
      showNextPreview: el.showNextPreview.checked,
    });
  };

  // `.onclick =` (not addEventListener) - populateRounds() re-runs on
  // every "Load event" click, and these are static buttons that already
  // existed in the DOM before this call, so addEventListener would stack
  // a new listener (with this call's now-stale entries/host closure) on
  // top of the previous load's every time, firing the handler multiple
  // times per click. Same reasoning as every other el.X.onclick = ... in
  // this function.
  el.startTraining.onclick = () => {
    const opt = el.roundSelect.selectedOptions[0];
    if (!opt || opt.dataset.speed !== "1") return; // belt-and-suspenders - button is also disabled for this case
    startWatching({ kind: "training", host, eventId, roundId: opt.value, control: false, route: null });
  };

  // The top dropdown IS the plan in Single round mode: changing it makes the
  // hosted session "dirty" (6.46).
  el.roundSelect.onchange = () => {
    updateTrainingEligibility();
    updateSessionDirty();
  };
  bindEditorToHostedPlan();
}

// Every id claimed by the items in `list`, optionally excluding one item's
// own index - shared by Sequence mode (whose items can be a plain round OR
// a paired Speed entry, 6.12, hence `idsOf` returning more than one id) and
// Multimode's per-column picker (whose items are always a plain round).
// Used both for per-row option filtering (a round can't be picked twice in
// the same list) and "+ Add" auto-seed defaults (never default to a round
// already used elsewhere) - same "prevent by not offering, not by
// validating after" approach in both places.
function usedIdsExcluding(list, excludeIndex, idsOf) {
  const used = new Set();
  list.forEach((item, idx) => {
    if (idx === excludeIndex) return;
    for (const id of idsOf(item)) used.add(id);
  });
  return used;
}

// One live <select> for a single-round pick, shared by Sequence mode's
// plain-round rows and Multimode's per-column rows (redesigned to match
// each other, 6.10/6.23 - both used to be a shared dropdown + "Add" button
// instead, which had the same "+ Add duplicates what's already showing"
// bug fixed independently in both places before this was unified).
// `excluded` hides any candidate already claimed elsewhere in the same
// list, except the row's own current value - it must never disappear out
// from under itself. `onChange(newRoundId, newOptionText)` fires whenever
// the user picks something different.
function buildRoundSelect(candidates, excluded, currentRoundId, onChange) {
  const select = document.createElement("select");
  for (const entry of candidates) {
    if (excluded.has(entry.roundId) && entry.roundId !== currentRoundId) continue;
    const opt = document.createElement("option");
    opt.value = entry.roundId;
    opt.textContent = entryLabel(entry);
    select.appendChild(opt);
  }
  select.value = currentRoundId;
  select.addEventListener("change", () => {
    const opt = select.selectedOptions[0];
    if (!opt) return;
    onChange(opt.value, opt.textContent);
  });
  return select;
}

// Shared "×" remove button for one row in a live-editable list (Sequence
// mode and Multimode's column builder, 6.10/6.23).
function buildRemoveButton(ariaLabel, onClick) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "sequence-remove";
  btn.textContent = "×";
  btn.setAttribute("aria-label", ariaLabel);
  btn.addEventListener("click", onClick);
  return btn;
}

// Up/down reorder buttons for the Sequence-mode builder only (6.10) - a
// touch-friendly alternative to native HTML5 drag-and-drop, which iPad/iOS
// Safari doesn't fire from touch gestures at all (drag events are a
// mouse-era API). Additive, not a replacement: the existing
// dragstart/dragover/drop wiring on each <li> (below) is untouched and
// still works exactly as before for a mouse. Disabled at whichever end of
// the list a direction doesn't apply to, rather than doing nothing on
// click.
function buildMoveButton(direction, ariaLabel, disabled, onClick) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "sequence-move";
  btn.textContent = direction === "up" ? "▲" : "▼";
  btn.setAttribute("aria-label", ariaLabel);
  btn.disabled = disabled;
  btn.addEventListener("click", onClick);
  return btn;
}

// Drag-and-drop reordering of the in-progress sequence on the setup screen
// (native HTML5 DnD - no library needed for a same-list reorder). A paired
// entry ("Verschränkt: A ↔ B") appears as a single row here, not as many
// near-duplicate entries - see 6.12 for why that redesign happened.
function usedInSequenceBuilder(excludeIndex = -1) {
  // A training entry claims no round: it only borrows a startlist (6.47), so
  // the round it is based on stays available as a normal entry.
  return usedIdsExcluding(sequenceBuilder, excludeIndex, (item) =>
    item.type === "paired"
      ? [item.aId, item.bId]
      : item.type === "training"
      ? []
      : item.type === "split"
      ? item.columns.flatMap((column) => column.items.map((i) => i.roundId))
      : [item.roundId]
  );
}

// Rounds that already have a training entry - a round can have only one.
function usedTrainingInBuilder(excludeIndex = -1) {
  return usedIdsExcluding(sequenceBuilder, excludeIndex, (item) => (item.type === "training" ? [item.roundId] : []));
}

// Builder row -> playback/plan entry.
function sequenceItemToEntry(item) {
  if (item.type === "paired") return { type: "paired", a: item.aId, b: item.bId };
  if (item.type === "training") return { type: "training", id: item.roundId };
  if (item.type === "split") {
    return {
      type: "split",
      columns: item.columns.map((column) => ({
        sequence: column.items.map((i) => ({ type: "round", id: i.roundId })),
        group: column.group ?? null,
        route: column.route ?? null,
      })),
    };
  }
  return { type: "round", id: item.roundId };
}

// Why the split view at `later` can't simply be appended to the one before it
// (6.50): null = it can; "count" = different column counts; "discipline" = a
// column would mix Lead and Boulder (a column keeps one); "filters" = both
// carry a different group/route tab in the same column (the later one is
// dropped, so the user is asked).
function splitMergeProblem(earlier, later) {
  if (earlier.columns.length !== later.columns.length) return "count";
  let filters = false;
  for (let i = 0; i < earlier.columns.length; i++) {
    const a = earlier.columns[i];
    const b = later.columns[i];
    const disciplineA = a.items[0]?.discipline;
    const disciplineB = b.items[0]?.discipline;
    if (disciplineA && disciplineB && disciplineA !== disciplineB) return "discipline";
    if (a.items.length && b.items.length) {
      const sameRoute = JSON.stringify(a.route ?? null) === JSON.stringify(b.route ?? null);
      if ((a.group ?? null) !== (b.group ?? null) || !sameRoute) filters = true;
    }
  }
  return filters ? "filters" : null;
}

// Appends the rounds of the split view at `index` to the columns of the one
// before it and removes the row. The earlier column's tabs win; an empty
// earlier column takes the later one's. The result is an ordinary split entry
// - sessions, keys and incidents need no special case.
function mergeSplitIntoPrevious(index) {
  const earlier = sequenceBuilder[index - 1];
  const later = sequenceBuilder[index];
  later.columns.forEach((column, i) => {
    const target = earlier.columns[i];
    if (!target.items.length && column.items.length) {
      target.group = column.group ?? null;
      target.route = column.route ?? null;
    }
    target.items.push(...column.items);
  });
  sequenceBuilder.splice(index, 1);
}

// A split-view row has no round of its own: it is "empty" until a column holds
// one (the plan validator says the same).
const splitItemHasRounds = (item) => item.columns.some((column) => column.items.length > 0);

// Every entry is its own live row now, not a static label added via a
// separate shared dropdown+button (6.10, redesigned to match Multimode's
// per-column sequence builder, 6.23, after the original shared-dropdown
// version turned out to have the exact same "+ Add" duplicates whatever's
// still showing" usability bug Multimode's first version had). A plain
// round gets one <select>; a paired entry (6.12) gets two, side by side,
// each excluding the other side's current value in addition to whatever's
// used elsewhere in the sequence. Drag-reorder is kept (unlike Multimode's
// per-column rows, which don't support it) - order matters here and
// always has.
function renderSequenceBuilder() {
  el.sequenceRow.hidden = currentMode !== "sequence";
  el.sequenceList.innerHTML = "";

  sequenceBuilder.forEach((item, index) => {
    const li = document.createElement("li");
    li.className = "sequence-item";
    li.draggable = true;

    if (item.type === "paired") {
      const pair = document.createElement("div");
      pair.className = "sequence-pair";
      const excluded = usedInSequenceBuilder(index);

      // Each side also excludes the OTHER side's current value, on top of
      // whatever `excluded` already rules out - the two sides of one paired
      // entry can never match each other.
      const buildSide = (idField, labelField, otherIdField) => {
        const sideExcluded = new Set(excluded);
        sideExcluded.add(item[otherIdField]);
        return buildRoundSelect(loadedEliminationEntries, sideExcluded, item[idField], (newId, newLabel) => {
          item[idField] = newId;
          item[labelField] = newLabel;
          renderSequenceBuilder();
        });
      };

      pair.appendChild(buildSide("aId", "aLabel", "bId"));
      const sep = document.createElement("span");
      sep.className = "sequence-pair-sep";
      sep.textContent = "↔";
      pair.appendChild(sep);
      pair.appendChild(buildSide("bId", "bLabel", "aId"));
      li.appendChild(pair);
    } else if (item.type === "split") {
      // Several categories side by side (6.50, the former Split View mode):
      // the column editor nested in the row. A round can be used once in the
      // whole sequence (the plan says so), so every row also excludes the
      // rounds of the other rows and of the other columns.
      li.draggable = false;
      li.classList.add("sequence-item--split");
      const box = document.createElement("div");
      box.className = "sequence-split";
      const head = document.createElement("div");
      head.className = "sequence-pair";
      const badge = document.createElement("span");
      badge.className = "sequence-badge";
      badge.textContent = "Split View";
      head.appendChild(badge);
      const count = document.createElement("label");
      count.className = "sequence-split-count";
      count.append("Categories side by side ");
      const countSelect = document.createElement("select");
      for (const n of [1, 2, 3, 4, 5]) {
        const opt = document.createElement("option");
        opt.value = String(n);
        opt.textContent = String(n);
        countSelect.appendChild(opt);
      }
      countSelect.value = String(item.columns.length);
      countSelect.addEventListener("change", () => {
        const n = Number(countSelect.value);
        while (item.columns.length < n) item.columns.push({ items: [], group: null, route: null });
        item.columns.length = n;
        renderSequenceBuilder();
      });
      count.appendChild(countSelect);
      head.appendChild(count);
      // Two split views in a row make a column wait for the slowest column
      // of the first one; "Continue the columns above" joins them column by
      // column so each column moves on on its own. Only offered right under
      // another split view.
      const previous = index > 0 ? sequenceBuilder[index - 1] : null;
      if (previous?.type === "split") {
        const mergeBtn = document.createElement("button");
        mergeBtn.type = "button";
        mergeBtn.className = "ghost sequence-split-merge";
        mergeBtn.textContent = "Continue the columns above";
        const problem = splitMergeProblem(previous, item);
        if (problem === "count") {
          mergeBtn.disabled = true;
          mergeBtn.title = "Both split views need the same number of columns.";
        } else {
          mergeBtn.title = "Appends each column's rounds to the same column of the split view above, so every column moves on without waiting for the others.";
        }
        mergeBtn.addEventListener("click", () => {
          if (problem === "discipline") {
            showError("A column keeps one discipline: these two split views mix Lead and Boulder in the same column.");
            return;
          }
          if (problem === "filters" && !window.confirm("The two split views use different group/route tabs in a column. The tabs of the split view above are kept and these are dropped. Continue?")) return;
          showError("");
          mergeSplitIntoPrevious(index);
          renderSequenceBuilder();
        });
        head.appendChild(mergeBtn);
      }
      box.appendChild(head);
      const hint = document.createElement("p");
      hint.className = "sequence-split-hint";
      hint.textContent = "Rounds in one column run one after another. A column moves on without waiting for the other columns.";
      box.appendChild(hint);
      const columnsHost = document.createElement("div");
      columnsHost.className = "multi-columns-config";
      box.appendChild(columnsHost);
      renderColumnCards({
        container: columnsHost,
        drafts: item.columns,
        entries: loadedEntries,
        rerender: renderSequenceBuilder,
        excludedFor: (columnIndex, itemIndex) => {
          const excluded = new Set(usedInSequenceBuilder(index));
          item.columns.forEach((column, ci) =>
            column.items.forEach((i, ii) => {
              if (!(ci === columnIndex && ii === itemIndex)) excluded.add(i.roundId);
            })
          );
          return excluded;
        },
      });
      li.appendChild(box);
    } else if (item.type === "training") {
      const row = document.createElement("div");
      row.className = "sequence-pair";
      const badge = document.createElement("span");
      badge.className = "sequence-badge";
      badge.textContent = "Training";
      row.appendChild(badge);
      row.appendChild(
        buildRoundSelect(loadedEntries.filter((e) => e.isSpeed), usedTrainingInBuilder(index), item.roundId, (newId, newLabel) => {
          item.roundId = newId;
          item.label = newLabel;
          renderSequenceBuilder();
        })
      );
      li.appendChild(row);
    } else {
      const excluded = usedInSequenceBuilder(index);
      const select = buildRoundSelect(loadedEntries, excluded, item.roundId, (newId, newLabel) => {
        item.roundId = newId;
        item.label = newLabel;
        renderSequenceBuilder();
      });
      li.appendChild(select);
    }

    const controls = document.createElement("div");
    controls.className = "sequence-controls";
    controls.appendChild(
      buildMoveButton("up", "Move earlier in sequence", index === 0, () => {
        [sequenceBuilder[index - 1], sequenceBuilder[index]] = [sequenceBuilder[index], sequenceBuilder[index - 1]];
        renderSequenceBuilder();
      })
    );
    controls.appendChild(
      buildMoveButton("down", "Move later in sequence", index === sequenceBuilder.length - 1, () => {
        [sequenceBuilder[index], sequenceBuilder[index + 1]] = [sequenceBuilder[index + 1], sequenceBuilder[index]];
        renderSequenceBuilder();
      })
    );
    controls.appendChild(
      buildRemoveButton("Remove from sequence", () => {
        sequenceBuilder.splice(index, 1);
        renderSequenceBuilder();
      })
    );
    li.appendChild(controls);

    li.addEventListener("dragstart", (e) => {
      e.dataTransfer.setData("text/plain", String(index));
      e.dataTransfer.effectAllowed = "move";
      li.classList.add("dragging");
    });
    li.addEventListener("dragend", () => li.classList.remove("dragging"));
    li.addEventListener("dragover", (e) => e.preventDefault());
    li.addEventListener("drop", (e) => {
      e.preventDefault();
      const from = Number(e.dataTransfer.getData("text/plain"));
      if (Number.isNaN(from) || from === index) return;
      const [moved] = sequenceBuilder.splice(from, 1);
      sequenceBuilder.splice(index, 0, moved);
      renderSequenceBuilder();
    });

    el.sequenceList.appendChild(li);
  });

  const used = usedInSequenceBuilder();
  el.addRoundToSequence.disabled = !loadedEntries.some((e) => !used.has(e.roundId));
  el.addPairedToSequence.disabled = loadedEliminationEntries.filter((e) => !used.has(e.roundId)).length < 2;
  const usedTraining = usedTrainingInBuilder();
  el.addTrainingToSequence.disabled = !loadedEntries.some((e) => e.isSpeed && !usedTraining.has(e.roundId));
  // Split Views hold Lead/Boulder only (6.23): offered while one is still free.
  el.addSplitToSequence.disabled = !loadedEntries.some((e) => !e.isSpeed && !used.has(e.roundId));
  updateSessionDirty();
}

// Rebuilds every Multimode config card from scratch (6.23) - one per
// draft column, each with its own round picker + "Add round"
// button + its own mini round-sequence list (no drag-reorder here, unlike
// the Sequence-mode builder - a column's rounds are added in the order
// they should play, and reordering wasn't asked for). A full rebuild on
// every change (count change, round added/removed) rather than a partial
// DOM patch - simpler, and this is a handful of small setup-screen
// elements, not the 3s-polled board.
// "Lead"/"Boulder"/"Speed" for one `entries[]` item - see the `isBoulder`
// comment in populateRounds() for why Lead is inferred by elimination
// rather than its own confirmed prefix.
// Group/route choice of one Split View column, set on the setup screen (6.46):
// in a shared session the host's plan decides what each column shows (the
// board's own group/route tabs are hidden there), and a plain Split View link
// carries the same choice. Offered from the column's FIRST round - later
// rounds in the column match by name and fall back to "everything" when they
// don't have that group/route, same as the board's own tabs do.
// Route names of a round never change, so this is cached for the page's life.
const roundRouteInfo = new Map(); // "host:roundId" -> { groups: [{ name, routes }], prefix } | { pending: true }

function getRoundRouteInfo(host, roundId, onReady) {
  const key = `${host}:${roundId}`;
  const hit = roundRouteInfo.get(key);
  if (hit) return hit;
  roundRouteInfo.set(key, { pending: true });
  fetchRoundJson(host, roundId)
    .then((round) => {
      roundRouteInfo.set(key, {
        groups: collectRouteGroups(round).map((g) => ({ name: g.groupName, routes: g.routes.map((r) => r.name) })),
        prefix: laneLabelPrefixFor(round),
      });
      onReady();
    })
    .catch(() => roundRouteInfo.delete(key)); // retried on the next render
  return { pending: true };
}

function renderColumnViewControls(card, draft, entries, rerender) {
  const first = draft.items[0];
  if (!first || !loadedEvent) return;
  const info = getRoundRouteInfo(loadedEvent.host, first.roundId, rerender);
  if (!info.groups) return;

  const groupNames = info.groups.map((g) => g.name).filter(Boolean);
  // Values left over from another round (the first item was replaced) are
  // dropped instead of silently carried into the plan.
  if (draft.group && !groupNames.includes(draft.group)) draft.group = null;
  const activeGroup = groupNames.length >= 2 ? draft.group ?? groupNames[0] : null;
  const routes = (info.groups.find((g) => g.name === activeGroup) ?? info.groups[0])?.routes ?? [];
  if (draft.route) {
    draft.route = draft.route.filter((name) => routes.includes(name));
    if (!draft.route.length) draft.route = null;
  }
  if (groupNames.length < 2 && routes.length < 2) return;

  const box = document.createElement("div");
  box.className = "multi-view-controls";

  if (groupNames.length >= 2) {
    const label = document.createElement("label");
    label.className = "multi-view-group";
    label.append("Group ");
    const select = document.createElement("select");
    for (const name of groupNames) {
      const opt = document.createElement("option");
      opt.value = name;
      opt.textContent = name;
      select.appendChild(opt);
    }
    select.value = activeGroup;
    select.addEventListener("change", () => {
      draft.group = select.value;
      draft.route = null; // a route picked in the old group means something else in the new one
      rerender();
    });
    label.appendChild(select);
    box.appendChild(label);
  }

  if (routes.length >= 2) {
    const wrap = document.createElement("div");
    wrap.className = "multi-view-routes";
    const caption = document.createElement("span");
    caption.className = "share-label";
    caption.textContent = `${info.prefix}s shown (none ticked = all):`;
    wrap.appendChild(caption);
    for (const name of routes) {
      const chip = document.createElement("label");
      chip.className = "multi-view-route";
      const box1 = document.createElement("input");
      box1.type = "checkbox";
      box1.checked = !!draft.route?.includes(name);
      box1.addEventListener("change", () => {
        const next = routes.filter((n) => (n === name ? box1.checked : draft.route?.includes(n)));
        draft.route = next.length && next.length < routes.length ? next : null;
        rerender();
      });
      chip.append(box1, ` ${info.prefix} ${name}`);
      wrap.appendChild(chip);
    }
    box.appendChild(wrap);
  }
  card.appendChild(box);
}

function multiEntryDiscipline(entry) {
  return entry.isSpeed ? "Speed" : entry.isBoulder ? "Boulder" : "Lead";
}

// "Category — Round (status)" text for one loadedEntries/loadedEliminationEntries
// item - shared by every live <select> option list in this app (Multimode's
// per-column rows, 6.23, and Sequence mode's own rows below) so an
// auto-seeded pick (no <option> element involved yet) reads identically to
// one picked by hand via a dropdown.
function entryLabel(entry) {
  return `${entry.label} (${STATUS_LABEL[entry.status] ?? entry.status})`;
}

// The column editor of a split-view entry in the Sequence builder (6.23/6.50). `excludedFor(column, item)`
// is the set of round ids that row may NOT pick (the row's own current value is
// always allowed - buildRoundSelect()).
function renderColumnCards({ container, drafts, entries, rerender, excludedFor }) {
  container.innerHTML = "";

  drafts.forEach((draft, columnIndex) => {
    // A column's own sequence has to stay one discipline throughout (its
    // rounds are meant to be "the same category, later stage" - Quali ->
    // Finale - not an arbitrary discipline switch mid-column), but
    // different COLUMNS are free to be different disciplines from each
    // other (6.24) - Multimode's whole point is showing several
    // categories side by side, and those don't have to match; one column
    // can be Boulder while another is Lead. `availableFor(excludeIndex)`
    // computes what a given row (or a brand-new row, for "+ Add Sequence" -
    // pass -1, which never matches a real index) may become: filtered to
    // whichever discipline every *other* item already in this column has
    // committed to (all of them share one, by construction - checking any
    // one of them is enough), or unfiltered if this would be the column's
    // only item, so a column's very first pick is free to be either
    // discipline.
    const availableFor = (excludeIndex) => {
      const other = draft.items.find((_, i) => i !== excludeIndex);
      const discipline = other ? other.discipline : null;
      return entries.filter((e) => !e.isSpeed && (!discipline || multiEntryDiscipline(e) === discipline));
    };

    const card = document.createElement("div");
    card.className = "multi-column-config";

    const heading = document.createElement("div");
    heading.className = "sequence-label";
    heading.textContent = `Column ${columnIndex + 1}`;
    card.appendChild(heading);

    // Every step of this column's sequence gets its own live dropdown, not
    // just the first one - each `<select>` IS that step's round, editable
    // with no confirm click, same "no click needed" idea the first step
    // already had, now applied to every step instead of just it. Fixes a
    // real usability bug in the one-shared-dropdown version: clicking
    // "+ Add Sequence" without first changing the dropdown just appended a
    // duplicate of the step already there, since the button had no way to
    // know the user meant to pick something different. Each row's options
    // exclude whatever round every *other* row in this same column is
    // already using (but always include its own current value) - a round
    // can't be picked twice in one column's sequence, prevented by not
    // offering it rather than validating after the fact, same philosophy
    // as the Speed/discipline filtering above.
    const usedInThisColumn = (itemIndex) => excludedFor(columnIndex, itemIndex);

    const list = document.createElement("ol");
    list.className = "sequence-list";

    draft.items.forEach((item, itemIndex) => {
      const li = document.createElement("li");
      li.className = "sequence-item sequence-item--static";

      const excluded = usedInThisColumn(itemIndex);
      const rowSelect = buildRoundSelect(availableFor(itemIndex), excluded, item.roundId, (newId) => {
        const entry = entries.find((e) => e.roundId === newId);
        draft.items[itemIndex] = { roundId: newId, discipline: multiEntryDiscipline(entry) };
        rerender();
      });
      li.appendChild(rowSelect);

      // Up/down reorder (6.33's own touch-friendly fix, extended here so
      // Split View's per-column round order isn't stuck as "remove and
      // re-add everything" the way Sequence mode's was before that fix -
      // the same iPad-Safari-doesn't-fire-drag-events limitation applies
      // equally here, and this column builder never had drag-and-drop to
      // begin with (6.23 - deliberately, since a column's rounds are
      // added in the order they should play - but that's exactly the case
      // where a mis-ordered "+ Add Sequence" click most needs a fix that
      // isn't delete-everything-and-redo).
      const controls = document.createElement("div");
      controls.className = "sequence-controls";
      controls.appendChild(
        buildMoveButton("up", "Move earlier in this column", itemIndex === 0, () => {
          [draft.items[itemIndex - 1], draft.items[itemIndex]] = [draft.items[itemIndex], draft.items[itemIndex - 1]];
          rerender();
        })
      );
      controls.appendChild(
        buildMoveButton("down", "Move later in this column", itemIndex === draft.items.length - 1, () => {
          [draft.items[itemIndex], draft.items[itemIndex + 1]] = [draft.items[itemIndex + 1], draft.items[itemIndex]];
          rerender();
        })
      );
      controls.appendChild(
        buildRemoveButton("Remove from column", () => {
          draft.items.splice(itemIndex, 1);
          rerender();
        })
      );
      li.appendChild(controls);

      list.appendChild(li);
    });
    card.appendChild(list);
    renderColumnViewControls(card, draft, entries, rerender);

    // Appends a new step, pre-filled with the first round *not already
    // used in this column* - never defaults to a duplicate, unlike the
    // single-shared-dropdown version this replaced. Disabled once every
    // available round for this column's locked discipline is already
    // in its sequence (rare, but silently doing nothing on click would
    // read as a broken button - the same lesson learned from Multimode's
    // very first "Show Multimode" bug).
    const unusedForThisColumn = availableFor(-1).filter((e) => !draft.items.some((item) => item.roundId === e.roundId) && !excludedFor(columnIndex, -1).has(e.roundId));
    const addBtn = document.createElement("button");
    addBtn.type = "button";
    addBtn.className = "ghost";
    addBtn.textContent = "+ Add Sequence";
    addBtn.disabled = unusedForThisColumn.length === 0;
    addBtn.addEventListener("click", () => {
      if (!unusedForThisColumn.length) return;
      const entry = unusedForThisColumn[0];
      draft.items.push({ roundId: entry.roundId, discipline: multiEntryDiscipline(entry) });
      rerender();
    });
    card.appendChild(addBtn);

    container.appendChild(card);
  });
}

function startWatching(selection) {
  clearInterval(pollTimer);
  clearInterval(trainingPollTimer);
  // Bumping BOTH tokens unconditionally - not just whichever one this new
  // selection's own mode will use - is what actually closes the gap: a
  // still-in-flight pollCurrent() call from before this switch
  // only ever checks its own `pollToken` copy, and a still-in-flight
  // training poll only ever checks `trainingPollToken`. Bumping only the
  // "relevant" one left the other kind of in-flight call free to land
  // later and act on `currentSelection`/the DOM after it had already been
  // reassigned to a completely different mode - e.g. Split View -> Training
  // while a split view's poll was still resolving could have it come back,
  // pass its stale-check (pollToken untouched), and call
  // renderMultiBoard(currentSelection.entries, ...) with `entries` now
  // undefined (a training selection has no `.entries`), crashing the
  // render on what may be an unattended tablet. See ARCHITECTURE.md for
  // the write-up.
  pollToken++;
  trainingPollToken++;
  clearTimeout(trainingFastTimer);
  trainingEntryRoster = null;
  // Session polling (6.46) follows the same rule: every transition stops the
  // previous one, and only a selection that belongs to a session starts one.
  stopSessionPolling();
  stopJuryPage();
  currentSelection = selection;
  if (!selection.sessionId) sessionConnection = "ok";
  saveSelection(selection);
  updateHostLabel(selection.host);
  el.setup.hidden = true;
  el.pairedBar.hidden = true;
  el.trainingControls.hidden = true;
  el.controlShareRow.hidden = true;
  el.nextInSequence.hidden = true; // re-shown by updateNextInSequence() once pollCurrent() settles, watch mode only - training has no sequence concept

  if (selection.kind === "training") {
    el.board.hidden = !!selection.control;
    el.controller.hidden = !selection.control;
    startTrainingSession(selection);
    return;
  }

  el.board.hidden = false;
  el.controller.hidden = true;
  sequenceIndex = 0;
  pairedState = null;
  splitState = null;
  lastRoundData = null;
  setShareLink(buildShareLink(selection));
  pollCurrent();
  pollTimer = setInterval(pollCurrent, 3000);
  if (selection.sessionId) startSessionPolling();
}

function goBackToSetup() {
  clearInterval(pollTimer);
  clearInterval(trainingPollTimer);
  // Same reasoning as the top of startWatching() - invalidates any poll
  // still in flight from before this click, so it can't write to
  // currentSelection/the DOM after the user has already left the board.
  pollToken++;
  trainingPollToken++;
  clearTimeout(trainingFastTimer);
  trainingEntryRoster = null;
  stopSessionPolling();
  stopSessionController();
  stopJuryPage();
  el.board.hidden = true;
  el.controller.hidden = true;
  el.setup.hidden = false;
  refreshHostPanelOnReturn();
}
el.backBtn.addEventListener("click", goBackToSetup);
el.controllerBackBtn.addEventListener("click", goBackToSetup);
el.juryBackBtn.addEventListener("click", goBackToSetup);

function wireCopyButton(inputEl, buttonEl) {
  buttonEl.addEventListener("click", async () => {
    inputEl.select();
    try {
      await navigator.clipboard.writeText(inputEl.value);
      buttonEl.textContent = "Copied!";
    } catch {
      // Clipboard API needs a secure context; on plain http://<lan-ip> (no
      // HTTPS) Safari blocks it. The select() above still lets the user
      // copy manually with Cmd/Ctrl+C, so just tell them that.
      buttonEl.textContent = "Selected - copy now";
    }
    setTimeout(() => (buttonEl.textContent = "Copy"), 2000);
  });
}
wireCopyButton(el.shareLink, el.copyLink);
wireCopyButton(el.controlLink, el.copyControlLink);
wireCopyButton(el.sessionLink, el.copySessionLink);
wireCopyButton(el.sessionControlLink, el.copySessionControlLink);
wireCopyButton(el.juryLink, el.copyJuryLink);
wireCopyButton(el.rechnerLink, el.copyRechnerLink);

// --- Fullscreen + screen-wake-lock ("kiosk mode") for a tablet mounted on
// a wall: keeps the board visible full-bleed and stops the OS from locking
// the screen mid-competition. Both are independent browser APIs behind one
// button since they're always wanted together for this use case.
let wakeLockSentinel = null;

// Reported live: on an iPad running in Safari Private Browsing, the wake
// lock silently stops holding the screen awake after about 10 minutes even
// though the tab stays visible and fullscreen the whole time - Private
// Browsing is known to apply stricter background/power policies than a
// normal tab, so the browser can revoke the lock on its own without ever
// backgrounding the tab (which is the only case the visibilitychange
// listener below covers). The spec-correct way to catch that is the
// sentinel's own "release" event, which fires whenever the lock is let go
// for ANY reason, not just an explicit release() call - listen for it and
// try to re-acquire immediately. This is best-effort: if the browser keeps
// revoking it (e.g. a hard policy in Private Browsing that a page can't
// override), each release just triggers one more retry rather than an
// infinite tight loop, since the event only fires once per acquisition.
async function requestWakeLock() {
  try {
    wakeLockSentinel = (await navigator.wakeLock?.request("screen")) ?? null;
    wakeLockSentinel?.addEventListener("release", () => {
      wakeLockSentinel = null;
      if (document.visibilityState === "visible" && document.fullscreenElement) requestWakeLock();
    });
  } catch (err) {
    console.warn("Wake lock request failed:", err);
  }
}

async function enterKioskMode() {
  try {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
  } catch (err) {
    console.warn("Fullscreen request failed:", err);
  }
  await requestWakeLock();
  el.kioskBtn.textContent = "Exit fullscreen";
}

async function exitKioskMode() {
  if (document.fullscreenElement) {
    try {
      await document.exitFullscreen();
    } catch {
      // ignore - already left fullscreen some other way (Esc key, etc.)
    }
  }
  wakeLockSentinel?.release?.();
  wakeLockSentinel = null;
  el.kioskBtn.textContent = "Fullscreen + Always On";
}

el.kioskBtn.addEventListener("click", () => {
  if (document.fullscreenElement) exitKioskMode();
  else enterKioskMode();
});

// Kiosk view (6.53): the wall display runs without browser chrome. That is a
// real Fullscreen-API fullscreen (button), but also a kiosk browser that simply
// fills the screen (Raspberry Pi, `--kiosk`: no `fullscreenElement` at all), a
// home-screen app (`standalone`) or a window the OS made fullscreen (F11, the
// green button). All of them must hide the link/QR rows.
function isKioskView() {
  if (document.fullscreenElement || document.webkitFullscreenElement) return true;
  const mq = (query) => !!window.matchMedia?.(query)?.matches;
  if (mq("(display-mode: fullscreen)") || mq("(display-mode: standalone)") || navigator.standalone) return true;
  return window.innerWidth >= screen.width - 1 && window.innerHeight >= screen.height - 1;
}

// Hides what must not stay on a wall display and brings back what belongs to
// the setup/normal view. Idempotent: called on every fullscreen change, resize,
// display-mode change and after every poll render.
function syncKioskView() {
  const kiosk = isKioskView();
  // The "link for this tablet" row is only useful for setting a bookmark up
  // in the first place - once mounted and running in kiosk mode, it's just
  // clutter (and a copy-able URL, now with a scannable QR code too - 6.18)
  // on an otherwise clean wall display.
  el.shareRow.hidden = kiosk;
  // "Switch round" is only needed to leave the current round/sequence
  // entirely - rarely done mid-event, and always reachable by exiting
  // fullscreen first. Unlike the group/route tabs and the Boulder-format
  // toggle (deliberately left visible - see 6.22), it's not something
  // someone would want to tap without leaving kiosk mode anyway, so it's
  // just clutter on the wall display like the share-link row above.
  el.backBtn.hidden = kiosk;
  // The Training "link to control from another device" row (6.11) is more
  // than clutter if left up in kiosk view - reported live: whoever's near
  // a wall-mounted, unattended tablet could scan its QR code and take over
  // advancing the training session, with no login required by design. Hide
  // it the same way; only restore it outside the kiosk view if this tablet
  // is genuinely the training wall-display side (`kind === "training" &&
  // !control`) - it must stay hidden everywhere else (every non-training
  // context, and the controller's OWN view).
  if (kiosk) {
    el.controlShareRow.hidden = true;
  } else if (
    (currentSelection?.kind === "training" && !currentSelection?.control) ||
    // a training entry in a plain sequence (6.47) - re-evaluated every poll anyway
    (currentSelection?.kind === "watch" && !currentSelection.sessionId && currentSelection.sequence?.[sequenceIndex]?.type === "training")
  ) {
    el.controlShareRow.hidden = false;
  }
}

function onFullscreenChange() {
  syncKioskView();
  if (!document.fullscreenElement && !document.webkitFullscreenElement) {
    wakeLockSentinel?.release?.();
    wakeLockSentinel = null;
    el.kioskBtn.textContent = "Fullscreen + Always On";
  }
}
document.addEventListener("fullscreenchange", onFullscreenChange);
document.addEventListener("webkitfullscreenchange", onFullscreenChange);
window.addEventListener("resize", syncKioskView);
for (const query of ["(display-mode: fullscreen)", "(display-mode: standalone)"]) window.matchMedia?.(query)?.addEventListener?.("change", syncKioskView);

// The wake lock is released by the browser whenever the tab is backgrounded
// (spec-mandated) - re-acquire it once the tablet's screen comes back. The
// sentinel's own "release" listener (requestWakeLock() above) covers the
// silent-drop-while-visible case; this one covers the backgrounded case,
// where the sentinel was already released before the tab became visible
// again, so there's no live sentinel left to have fired that event on.
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible") return;
  if (document.fullscreenElement && !wakeLockSentinel) requestWakeLock();
  // The regular setInterval poll (3s for watch/multi, 1s for training) is
  // throttled or fully suspended by the browser while the tab/screen is
  // backgrounded - previously the board just kept showing whatever it last
  // fetched before that happened, for however long the screen was off,
  // with nothing forcing a fresh fetch the moment it comes back. Force one
  // immediately here instead of waiting for the next natural tick.
  if (el.setup.hidden && currentSelection) {
    if (currentSelection.kind === "training") pollTrainingIndex();
    else pollCurrent();
  }
});

async function fetchRoundJson(host, roundId) {
  const res = await fetch(`/api/round/${host}/${roundId}`);
  const data = await res.json();
  if (!res.ok) {
    const err = new Error(data.error || `Error ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

// A network-level failure (offline, DNS, the fetch() call itself rejecting)
// never reaches a real HTTP response, so it has no `.status` at all - that's
// what actually distinguishes "can't reach the server/internet" from "the
// server answered, and it was bad news". A 404 specifically means the round
// itself is gone from results.info (deleted/archived), not a connectivity
// problem - previously all three cases showed the exact same
// "Connection lost: Upstream 404 for /api/v1/category_rounds/.../results"
// text, which told callzone staff nothing about whether to just wait it out
// or go pick a different round.
function describeConnectionError(err) {
  if (err.status === 404) return "This round could not be found on results.info anymore - pick a different one.";
  if (err.status) return `Connection lost: ${err.message}`;
  return "Connection lost - check the WiFi/network connection.";
}

async function pollRound(host, roundId, token) {
  try {
    const data = await fetchRoundJson(host, roundId);
    if (token !== pollToken) return false; // a newer pollCurrent() call has taken over
    lastRoundData = data;
    renderBoard(data);
    el.statusLine.textContent = `Updated ${new Date().toLocaleTimeString("en-GB")}`;
    el.statusLine.classList.remove("stale");
    return true;
  } catch (err) {
    if (token !== pollToken) return false;
    el.statusLine.textContent = describeConnectionError(err);
    el.statusLine.classList.add("stale");
    return false;
  }
}

async function getRoundLabel(host, roundId) {
  const cacheKey = `${host}:${roundId}`;
  if (roundLabelCache.has(cacheKey)) return roundLabelCache.get(cacheKey);
  try {
    const data = await fetchRoundJson(host, roundId);
    const label = `${data.category ?? ""} — ${data.round ?? ""}`.trim();
    roundLabelCache.set(cacheKey, label);
    return label;
  } catch {
    return null; // shown as "…" below rather than blocking the whole strip
  }
}

// Full round data for the "next category" startlist preview (6.42 - keep
// ARCHITECTURE.md in sync if this changes) - same caching rationale as
// roundLabelCache/getRoundLabel() right above: a round's routes/startlist
// never change within its lifetime, only its live ranking/ascent data does,
// and the preview only ever reads the former (a not-yet-started round has
// no live data worth polling anyway). Deliberately a separate cache/Map
// from roundLabelCache rather than widening that one to store full objects
// - keeps getRoundLabel()'s existing callers (the paired-entry label case)
// untouched.
const nextRoundFullCache = new Map();
async function getNextRoundPreviewData(host, roundId) {
  const cacheKey = `${host}:${roundId}`;
  if (nextRoundFullCache.has(cacheKey)) return nextRoundFullCache.get(cacheKey);
  try {
    const data = await fetchRoundJson(host, roundId);
    nextRoundFullCache.set(cacheKey, data);
    return data;
  } catch {
    return null; // preview just stays off for this tick, same as a label fetch failure
  }
}

// The currently-relevant "next category" round, for the startlist preview
// inside the queue list (6.42) - null whenever the feature doesn't apply
// (checkbox off, last sequence entry, either side is a paired entry, or the
// fetch above failed/hasn't resolved yet). Set by updateNextInSequence()
// below, read by renderBoard()/buildLane(). Deliberately NOT part of
// currentSelection - it's derived, re-fetched state, not user selection.
// Speed training entry in a sequence (6.47): the roster of the training the
// board is currently showing (fetched once per entry - a startlist doesn't
// change), and the short timer that re-polls its manual position every second
// while that entry is current (the main loop only ticks every 3 s, far too
// slow for someone stepping through athletes).
let trainingEntryRoster = null; // { id, round }
let trainingFastTimer = null;
let nextRoundPreview = null;
// Cache key (`host:roundId`) that `nextRoundPreview` currently represents -
// lets updateNextInSequence() below tell "already loaded, nothing to do"
// apart from "not loaded yet" without re-fetching or re-rendering on every
// 3s tick once the preview has settled.
let nextRoundPreviewKey = null;
// Label of the round `nextRoundPreview` shows ("U 13 m — Finale"), drawn as the
// heading in front of its names in the queue list.
let nextRoundPreviewLabel = null;

// The "next up" strip below the lanes (6.10) - only meaningful in Sequence
// mode with more than one entry, and only once the CURRENT entry is known
// (sequenceIndex has settled - see the two call sites in pollCurrent()).
// Deliberately a one-off lookup, not part of the 3s poll payload: the next
// entry's category/round name doesn't change while it's waiting its turn,
// so re-fetching it every tick would be pure waste.
async function updateNextInSequence() {
  const seq = currentSelection?.sequence;
  if (!seq || seq.length <= 1 || sequenceIndex >= seq.length - 1) {
    el.nextInSequence.hidden = true;
    nextRoundPreview = null;
    nextRoundPreviewKey = null;
    return;
  }
  const myToken = pollToken;
  const current = seq[sequenceIndex];
  const next = seq[sequenceIndex + 1];
  const host = currentSelection.host;
  const label =
    next.type === "paired"
      ? (await Promise.all([getRoundLabel(host, next.a), getRoundLabel(host, next.b)])).map((l) => l ?? "…").join(" ↔ ")
      : next.type === "training"
      ? `Training: ${(await getRoundLabel(host, next.id)) ?? "…"}`
      : next.type === "split"
      ? `Split View: ${(
          await Promise.all(next.columns.map(async (c) => (await Promise.all(c.sequence.map((r) => getRoundLabel(host, r.id)))).map((l) => l ?? "…").join(" → ") || "(empty)"))
        ).join("  |  ")}`
      : (await getRoundLabel(host, next.id)) ?? "…";
  if (myToken !== pollToken) return; // superseded while fetching labels
  el.nextInSequence.hidden = false;
  // "Skip to next" only moves THIS tablet (6.32) - in a shared session that
  // would leave one tablet on a different round than all the others and
  // confuse staff (6.46). A stuck round is fixed by the host in the plan.
  el.skipToNextBtn.hidden = !!currentSelection.sessionId;
  el.nextInSequenceLabel.innerHTML = "";
  el.nextInSequenceLabel.appendChild(document.createTextNode("Next up: "));
  const strong = document.createElement("strong");
  strong.textContent = label;
  el.nextInSequenceLabel.appendChild(strong);

  // Startlist preview inside the queue list (6.42/6.43) - only with the
  // checkbox on, and only when the NEXT entry is a plain round (a paired
  // entry has no single roundId to preview from, still out of scope). The
  // CURRENT entry may now be paired too (6.43, buildSpeedLane()) -
  // pollPairedTick()'s lockstep already keeps both interleaved sides on
  // the same stage, so the preview activates once that shared stage is the
  // round's own last one.
  // (A training is no round with a startlist worth previewing, and nothing is
  // previewed while a training is the current entry either.)
  if (next.type !== "round" || current.type === "training" || current.type === "split" || !currentSelection.showNextPreview) {
    nextRoundPreview = null;
    nextRoundPreviewKey = null;
    return;
  }
  const cacheKey = `${host}:${next.id}`;
  if (nextRoundPreviewKey === cacheKey) return; // already loaded, nothing to do
  const data = await getNextRoundPreviewData(host, next.id);
  if (myToken !== pollToken) return; // superseded while fetching the full round
  nextRoundPreview = data;
  nextRoundPreviewKey = cacheKey;
  nextRoundPreviewLabel = label && label !== "…" ? label : null;
  // Re-render now instead of waiting for the next 3s tick - but NOT via
  // plain renderBoard() when the current entry is paired: that would run
  // the round through the ordinary computeSpeedElimination() path instead
  // of the stage-locked renderPairedBoard() view, reintroducing the
  // "skip-ahead" bug renderPairedBoard()'s own comment warns about (6.12).
  // The next pollPairedTick() tick (already every 3s) picks up the cached
  // preview via its own renderPairedBoard() call instead - a few seconds'
  // delay is an acceptable trade-off for not touching that path here.
  if (lastRoundData && current.type === "round") renderBoard(lastRoundData);
}

// Manual backup for a sequence entry that never resolves as finished (e.g.
// a heat that never gets a real recorded result - equipment failure, an
// unflagged walkover) - mirrors the paired-entry "Switch category now"
// button's philosophy (6.12): no automatic timeout is ever added for this,
// only a human clicking moves the sequence forward. Works the same way
// regardless of whether the current entry is plain or paired - just moves
// the cursor and lets the next pollCurrent() pick up fresh from there,
// the exact same two lines pollCurrent() itself runs when a round finishes
// naturally. Shares #nextInSequence's own visibility (updateNextInSequence()
// above only shows the strip once a next entry actually exists), so this
// is never offered with nothing to skip to.
el.skipToNextBtn.addEventListener("click", async () => {
  const seq = currentSelection?.sequence;
  if (!seq || sequenceIndex >= seq.length - 1) return;
  // Disabled for the duration of the resulting poll - otherwise a rapid
  // double-click (plausible exactly because clicking gives no feedback
  // that the first click registered) increments sequenceIndex twice
  // before either pollCurrent() call's fetch resolves, silently skipping
  // an extra entry instead of just the intended one.
  el.skipToNextBtn.disabled = true;
  sequenceIndex++;
  pairedState = null;
  splitState = null;
  // The entry we were about to preview is now the CURRENT one - clearing
  // this prevents one stale render showing it as a dimmed "preview" of
  // itself before updateNextInSequence() re-derives the real next entry.
  nextRoundPreview = null;
  nextRoundPreviewKey = null;
  try {
    await pollCurrent();
  } finally {
    el.skipToNextBtn.disabled = false;
  }
});

// Sequence mode: poll the current entry, and if it's done and there's a
// next one queued up, jump straight to it (no artificial delay) rather than
// waiting for the next 3s tick - this catches up through any already-
// finished entries in one go on load, e.g. a tablet reloaded mid-event
// lands on the actually-current class within a single call instead of
// idling through each past one. A "paired" entry (6.12) gets its own
// per-tick handling since it involves two rounds, not one. `myToken` (see
// `pollToken` above) makes sure that if this call gets superseded by a
// newer one partway through (the natural timer firing again before a slow
// fetch resolves, or a manual button click), it never applies its
// now-stale results on top of the newer call's.
async function fetchTrainingEntryIndex(sel, roundId) {
  // A session keeps its own counter per training (host-protected writes);
  // without a session it is the stand-alone Training mode's counter (6.13),
  // so the existing control link works for a training in a plain sequence.
  const url = sel.sessionId
    ? `/api/session/${encodeURIComponent(sel.sessionId)}/training/${roundId}`
    : `/api/training/${sel.host}/${roundId}`;
  const res = await fetch(url, { cache: "no-store" });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Error ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data.index ?? 0;
}

// How many athletes the training goes through - the longest lane's startlist.
function trainingRosterLength(round) {
  const routes = collectRouteGroups(round).flatMap((g) => g.routes);
  return Math.max(0, ...routes.map((r) => orderedAthletesForRoute(round, r).length));
}

// Renders a training entry and reports { ok, done }. `done` needs a real
// startlist: an empty roster (not published yet) must not count as "already
// finished", or the entry would be skipped before anyone could use it.
async function pollTrainingEntry(entry, token) {
  const sel = currentSelection;
  try {
    if (trainingEntryRoster?.id !== entry.id) {
      const round = await fetchRoundJson(sel.host, entry.id);
      if (token !== pollToken) return { ok: false };
      trainingEntryRoster = { id: entry.id, round };
    }
    const index = await fetchTrainingEntryIndex(sel, entry.id);
    if (token !== pollToken) return { ok: false };
    const { round } = trainingEntryRoster;
    lastRoundData = null; // no results round is on screen - tab handlers must not re-render a stale one
    // renderTrainingBoard() and its route-tab/swap re-renders read these two.
    trainingRoundData = round;
    trainingIndex = index;
    renderTrainingBoard(round, index);
    el.statusLine.textContent = `Updated ${new Date().toLocaleTimeString("en-GB")}`;
    el.statusLine.classList.remove("stale");
    const total = trainingRosterLength(round);
    return { ok: true, done: total > 0 && index >= total };
  } catch (err) {
    if (token !== pollToken) return { ok: false };
    el.statusLine.textContent = describeConnectionError(err);
    el.statusLine.classList.add("stale");
    return { ok: false };
  }
}

function scheduleTrainingFastPoll(token) {
  clearTimeout(trainingFastTimer);
  trainingFastTimer = setTimeout(() => {
    if (token === pollToken && currentSelection?.kind === "watch") pollCurrent();
  }, 1000);
}

// A training in a plain (non-session) sequence is controlled with the same
// open link as the stand-alone Training mode (6.13) - shown on the board only
// while that entry is current and never in fullscreen (the same
// reported-live QR-over-a-wall-tablet issue, see the fullscreenchange
// handler). In a session the controller needs the host password instead and
// its link lives in the host panel, never on a wall display.
function updateEntryControlRow(entry) {
  const show = entry?.type === "training" && !currentSelection?.sessionId && !isKioskView();
  el.controlShareRow.hidden = !show;
  if (!show) return;
  const link = buildShareLink({ kind: "training", host: currentSelection.host, eventId: currentSelection.eventId, roundId: entry.id, control: true });
  if (el.controlLink.value !== link) setControlLink(link);
}

function ensureSplitState(entry) {
  const key = SessionPlan.entryKey(entry);
  if (!splitState || splitState.entryIndex !== sequenceIndex || splitState.key !== key) {
    splitState = {
      entryIndex: sequenceIndex,
      key,
      entries: entry.columns.map((column, i) => ({
        sequence: column.sequence.map((e) => ({ ...e })),
        sequenceIndex: 0,
        group: column.group ?? null,
        route: column.route ?? null,
        order: currentSelection?.colOrder?.[i] ?? null, // this tablet's own route order (6.53)
      })),
    };
  }
  return splitState;
}

async function pollCurrent() {
  const myToken = ++pollToken;
  clearTimeout(trainingFastTimer);
  const seq = currentSelection.sequence;
  for (;;) {
    if (myToken !== pollToken) return;
    const entry = seq[sequenceIndex];
    updateEntryControlRow(entry);
    if (entry.type === "training") {
      // A manual Speed training (6.47): no results.info round behind it, its
      // position is a counter on the server that a controller steps. The
      // entry is "done" once the counter has passed the last athlete.
      el.pairedBar.hidden = true;
      const state = await pollTrainingEntry(entry, myToken);
      if (myToken !== pollToken) return;
      if (!state.ok) return;
      const hasNext = sequenceIndex < seq.length - 1;
      if (hasNext && state.done) {
        sequenceIndex++;
        pairedState = null;
        splitState = null;
        nextRoundPreview = null; // see the skip-button handler's comment above
        nextRoundPreviewKey = null;
        continue;
      }
      updateNextInSequence();
      scheduleTrainingFastPoll(myToken);
      return;
    }
    if (entry.type === "split") {
      // Several categories side by side (6.50): each column runs through its
      // own rounds exactly like the Split View mode; the entry is done when
      // every column has finished its last round.
      el.pairedBar.hidden = true;
      const state = ensureSplitState(entry);
      const results = await Promise.all(state.entries.map((column) => pollOneMultiColumn(column, myToken)));
      if (myToken !== pollToken) return;
      if (results.some((r) => r === null)) return;
      lastRoundData = null; // no single round is on screen - tab handlers must not re-render a stale one
      lastMultiResults = results;
      renderMultiBoard(state.entries, results);
      reportMultiStatus(results);
      const hasNext = sequenceIndex < seq.length - 1;
      const done = results.every((r) => r.empty || (r.round && isRoundFullyFinished(r.round)));
      if (hasNext && done) {
        sequenceIndex++;
        splitState = null;
        nextRoundPreview = null; // see the skip-button handler's comment above
        nextRoundPreviewKey = null;
        continue;
      }
      updateNextInSequence();
      return;
    }
    if (entry.type === "paired") {
      const { ok, bothDone } = await pollPairedTick(entry, myToken);
      if (myToken !== pollToken) return;
      if (!ok) return;
      if (bothDone && sequenceIndex < seq.length - 1) {
        sequenceIndex++;
        pairedState = null;
        splitState = null;
        nextRoundPreview = null; // see the skip-button handler's comment above
        nextRoundPreviewKey = null;
        continue;
      }
      updateNextInSequence();
      return;
    }
    el.pairedBar.hidden = true;
    const ok = await pollRound(currentSelection.host, entry.id, myToken);
    if (myToken !== pollToken) return;
    if (!ok) return;
    const hasNext = sequenceIndex < seq.length - 1;
    if (hasNext && isRoundFullyFinished(lastRoundData)) {
      sequenceIndex++;
      nextRoundPreview = null; // see the skip-button handler's comment above
      nextRoundPreviewKey = null;
      continue;
    }
    updateNextInSequence();
    return;
  }
}

// Multimode (6.23): the same catch-up-through-already-finished-entries loop
// as pollCurrent() above, but scoped to one column's own sequence/index -
// run in parallel across all columns by pollCurrent()'s split branch, so one column
// advancing has no effect on the others' timing. No paired-entry handling
// needed (Multimode is Lead/Boulder only, "paired" is Speed-only, 6.12).
// Catches its own fetch errors and returns an error marker instead of
// throwing, so one broken/deleted round doesn't blank the whole board.
async function pollOneMultiColumn(entry, token) {
  // A column left without any round configured (6.23 - a tablet can be set
  // up ahead of time with more columns than currently-known categories) has
  // nothing to fetch - render it the same "Round finished" placeholder an
  // actually-finished round gets, rather than blocking Multimode setup on
  // every column being filled in.
  if (!entry.sequence.length) return { empty: true };
  for (;;) {
    if (token !== pollToken) return null;
    const current = entry.sequence[entry.sequenceIndex];
    let round;
    try {
      round = await fetchRoundJson(currentSelection.host, current.id);
    } catch (err) {
      return { error: describeConnectionError(err) };
    }
    if (token !== pollToken) return null;
    const hasNext = entry.sequenceIndex < entry.sequence.length - 1;
    if (hasNext && isRoundFullyFinished(round)) {
      entry.sequenceIndex++;
      continue;
    }
    return { round };
  }
}

// Only configured (non-empty) columns actually fetch anything - if every one
// of them came back with an error this tick, results.info itself is
// unreachable, not just one bad round, so the shared status line should say
// so the same way every other poll path does (pollRound/pollCurrent/the
// paired poll). Previously this always showed "Updated ...", so a real outage
// read as healthy unless you separately noticed each column's own "Couldn't
// load: ..." text. Shared by Split View mode and split-view sequence entries.
function reportMultiStatus(results) {
  const configured = results.filter((r) => !r.empty);
  if (configured.length && configured.every((r) => r.error)) {
    el.statusLine.textContent = configured[0].error;
    el.statusLine.classList.add("stale");
  } else {
    el.statusLine.textContent = `Updated ${new Date().toLocaleTimeString("en-GB")}`;
    el.statusLine.classList.remove("stale");
  }
}

// Fetches both rounds of a paired ("interleaved") entry every tick (cheap -
// the server's 3s cache means this rarely hits results.info itself) and
// decides what to show via a shared stage cursor computed FRESH every tick
// - earlierStageName() of each side's own current stage NAME
// (currentStageNameFor), not array index - rather than a persisted,
// only-ever-advancing counter. Without the shared-minimum part, one
// category racing ahead of the other (e.g. results entered in bulk, or
// simply climbing faster) would break the requested lockstep order (1/8 A,
// 1/8 B, 1/4 A, 1/4 B, ...) - confirmed live: side B had real times in
// stage "1/4" while side A hadn't started "1/4" at all, so the naive "show
// whichever stage each side's own data says is current" approach (an
// earlier version of this function) skipped straight to B's 1/4 instead of
// waiting for A's 1/8 turn. Comparing by NAME rather than raw index also
// matters whenever the two brackets are differently sized (one category
// starts at "1/8", a smaller one starts straight at "1/4") - see
// SPEED_STAGE_ORDER above. Without the "fresh every tick" part, a judge
// reopening and correcting an earlier stage (a false start overturned on
// review, say) would leave a persisted cursor stuck ahead of where the
// corrected data now says the bracket actually is - recomputing from
// scratch every time means that just self-corrects on the next poll, same
// as the single-round view already does for free (5.5). Only
// `pairedState.activeSide` (which of the two co-equal sides to display)
// still needs to persist across ticks - there's no data signal for "whose
// turn it is", so that has to be remembered.
async function pollPairedTick(entry, token) {
  if (!pairedState || pairedState.entryIndex !== sequenceIndex) {
    pairedState = {
      entryIndex: sequenceIndex,
      activeSide: "a",
      manualPin: false,
    };
  }
  const { host } = currentSelection;
  let dataA, dataB;
  try {
    [dataA, dataB] = await Promise.all([fetchRoundJson(host, entry.a), fetchRoundJson(host, entry.b)]);
  } catch (err) {
    if (token !== pollToken) return { ok: false, bothDone: false }; // superseded while fetching
    el.statusLine.textContent = describeConnectionError(err);
    el.statusLine.classList.add("stale");
    return { ok: false, bothDone: false };
  }
  if (token !== pollToken) return { ok: false, bothDone: false }; // superseded while fetching

  const bothDone = isRoundFullyFinished(dataA) && isRoundFullyFinished(dataB);
  if (bothDone) {
    lastRoundData = dataA;
    renderBoard(dataA);
    el.pairedBar.hidden = true;
    el.statusLine.textContent = `Updated ${new Date().toLocaleTimeString("en-GB")}`;
    el.statusLine.classList.remove("stale");
    return { ok: true, bothDone: true };
  }

  const stageName = earlierStageName(currentStageNameFor(dataA), currentStageNameFor(dataB));
  const resultA = stageHeatsRemaining(dataA, stageName);
  const resultB = stageHeatsRemaining(dataB, stageName);

  // Stick with whichever side was showing if it still has something at this
  // stage; otherwise hand the turn to the other one. Skipped for exactly
  // one tick right after a manual "Switch category now" click
  // (`manualPin`) - without this, clicking to a side that's genuinely
  // empty right now (e.g. hasn't started this stage yet) would get
  // silently flipped straight back before the click ever became visible,
  // making the button look like it does nothing. A manual choice should be
  // honored - even as "Waiting for the next stage…" - not second-guessed
  // on the very same tick that set it.
  let side = pairedState.activeSide;
  let sideResult = side === "a" ? resultA : resultB;
  if (sideResult.heats.length === 0 && !pairedState.manualPin) {
    side = side === "a" ? "b" : "a";
    sideResult = side === "a" ? resultA : resultB;
  }
  pairedState.manualPin = false;
  pairedState.activeSide = side;

  // No automatic stuck-heat watchdog here (deliberately removed - see
  // ARCHITECTURE.md 6.12): a heat can have a "current" (not-yet-confirmed)
  // athlete forever if the live-scoring source never posts a final result
  // for one lane, and the logic above never hands the turn back on its own
  // in that case. That's intentionally left to staff via the manual
  // "Switch category now" button (renderPairedBar()) instead of an
  // automatic timeout - requested explicitly so the display never switches
  // categories without either a genuine stage completion or a human
  // choosing to.

  const sideData = side === "a" ? dataA : dataB;
  const otherData = side === "a" ? dataB : dataA;
  lastRoundData = sideData;
  renderPairedBoard(sideData, sideResult);
  renderPairedBar(otherData, side);
  el.statusLine.textContent = `Updated ${new Date().toLocaleTimeString("en-GB")}`;
  el.statusLine.classList.remove("stale");
  return { ok: true, bothDone: false };
}

// The manual "Switch category now" button is the ONLY way to move past a
// stuck heat (6.12) - there is no automatic timeout (deliberately removed,
// see pollPairedTick() above): the display only ever switches categories
// on a genuine stage completion or a human choosing to.
function renderPairedBar(otherData, activeSide) {
  el.pairedBar.hidden = false;
  const otherLabel = `${otherData.category ?? ""} — ${otherData.round ?? ""}`.trim();
  el.pairedLabel.textContent = `Interleaved with: ${otherLabel}`;
  el.pairedSwitchBtn.onclick = () => {
    if (!pairedState) return;
    pairedState.activeSide = activeSide === "a" ? "b" : "a";
    pairedState.manualPin = true;
    pollCurrent();
  };
}

// Whole-round completion (every lane, in every group, not just the one
// currently shown by the group tabs) - used to decide whether sequence
// mode should advance. Deliberately independent of which group tab a
// tablet happens to have selected: a Boulder round with Group A/B isn't
// "done" for advancement purposes just because the tab someone's looking
// at finished first.
function isRoundFullyFinished(round) {
  if (!round) return false;
  if (incidentHoldsRound(round)) return false; // 6.48
  if (round.speed_elimination_stages?.length) return computeSpeedElimination(round).finished;
  const routeGroups = collectRouteGroups(round);
  if (!routeGroups.length) return false;
  return routeGroups.every((g) => g.routes.every((r) => computeLane(round, r).finished));
}

// An ascent status counts as fully locked in once it's one of these -
// "active" is deliberately NOT here, see findCurrentIndex() below.
const DONE_STATUSES = new Set(["confirmed", "locked"]);

// The API never says who is climbing "right now" as a single flag - but
// combined, two signals tell us: an ascent status of "active" means a
// judge is live-scoring that attempt right now (entered, not yet
// confirmed), while "confirmed"/"locked" means it's fully done. Given
// those, who's at the wall is:
//   - if anyone has a live ("active") entry, the LATEST one in start
//     order - a judge can start live-scoring the next athlete before
//     confirming the previous one, so among several simultaneously-active
//     entries the later one in order is the one actually on the wall.
//   - otherwise, the position right after the last CONFIRMED entry.
// This also has to tolerate results never arriving for someone at all
// (no-show, withdrawal, a review that never gets finalized) or being
// entered out of strict start order (e.g. a judge reviewing footage) -
// both leave an early position permanently without a confirmed result
// while later positions already have one. "First not-done" would get
// stuck forever on that one gap; "last confirmed + 1" correctly skips
// past it. See ARCHITECTURE.md §5.2 for the full reasoning and a real
// reproduction case.
function findCurrentIndex(items, isActive, isConfirmed) {
  let lastActive = -1;
  let lastConfirmed = -1;
  items.forEach((item, i) => {
    if (isActive(item)) lastActive = i;
    if (isConfirmed(item)) lastConfirmed = i;
  });
  // An "active" entry normally wins outright (see the big comment above),
  // but NOT if it sits behind an already-confirmed frontier - that only
  // happens when someone re-opens/edits an earlier, already-passed result
  // (e.g. a score correction), which briefly sets it back to "active" again.
  // Without the Math.max() here, that edit would yank the display backward
  // to the athlete being corrected, even though real progress (later
  // confirmed entries) has already moved well past them. Reported live:
  // Route 2 appeared to "hang" on an earlier athlete after their result was
  // edited post-confirmation, while athletes after them were already
  // confirmed. If nothing further along is confirmed yet, lastConfirmed + 1
  // is 0 or otherwise behind lastActive, so this still resolves to the
  // active entry as before - this only changes behavior for the
  // edited-after-the-fact case.
  return Math.max(lastActive, lastConfirmed + 1);
}

// Builds the sorted athlete order for one route from the round's startlist -
// shared by the live inference (computeLane) and Training mode, which
// reuses this same order but drives the position manually instead (6.11).
function orderedAthletesForRoute(round, route) {
  return (round.startlist ?? [])
    .map((athlete) => {
      const pos = athlete.route_start_positions?.find((p) => p.route_id === route.id);
      return pos ? { athlete, position: pos.position } : null;
    })
    .filter(Boolean)
    .sort((a, b) => a.position - b.position)
    .map((x) => x.athlete);
}

// Athletes who will not climb this route (6.54): results.info marks a Lead
// athlete who did not start with `score: "DNS"` on the ascent (verified on the
// real round 13519: both routes, status stays "pending", so the inference would
// call them CLIMBING/NEXT forever). Skipped on the wall like they are not in the
// start list. An ascent that is already "active" is never skipped (someone is
// scoring it), and nothing else is guessed: Boulder has no such field, Speed
// has its own `dns` handling.
function skipDnsAthletes(round, route, ordered) {
  const dns = new Set();
  for (const entry of round.ranking ?? []) {
    const ascent = entry.ascents?.find((a) => a.route_id === route.id);
    if (ascent?.score === "DNS" && ascent.status !== "active") dns.add(entry.athlete_id);
  }
  return dns.size ? ordered.filter((a) => !dns.has(a.athlete_id)) : ordered;
}

function computeLane(round, route) {
  const statusByAthlete = new Map();
  for (const entry of round.ranking ?? []) {
    const ascent = entry.ascents?.find((a) => a.route_id === route.id);
    if (ascent) statusByAthlete.set(entry.athlete_id, ascent.status);
  }

  const ordered = skipDnsAthletes(round, route, orderedAthletesForRoute(round, route));

  // Before the round has actually begun, nobody is "at the wall" yet, even
  // though every athlete's ascent status is still "pending" - that status
  // alone can't tell a not-yet-started route apart from someone mid-climb.
  // round.status (pending/active/finished) is the only reliable signal for
  // "has this round started at all".
  if (round.status === "pending") {
    return {
      routeName: route.name,
      finished: false,
      atWall: null,
      onDeck: ordered[0] ?? null,
      queue: ordered.slice(1, 1 + QUEUE_MAX),
    };
  }

  const currentIndex = findCurrentIndex(
    ordered,
    (a) => statusByAthlete.get(a.athlete_id) === "active",
    (a) => DONE_STATUSES.has(statusByAthlete.get(a.athlete_id))
  );

  return {
    routeName: route.name,
    finished: currentIndex >= ordered.length,
    atWall: ordered[currentIndex] ?? null,
    onDeck: ordered[currentIndex + 1] ?? null,
    queue: ordered.slice(currentIndex + 2, currentIndex + 2 + QUEUE_MAX),
  };
}

// Speed qualification: every athlete climbs BOTH lanes exactly once, and -
// confirmed live against real route_start_positions data, fixture 13719 -
// position N on Lane A and position N on Lane B are two different athletes
// racing SIMULTANEOUSLY (the same "heat" concept Speed FINALS get from
// results.info explicitly via speed_elimination_stages[].heats[], just not
// exposed as such for qualification). Two fully independent computeLane()
// calls (the previous behavior, byte-identical to Lead) let whichever
// lane's judge confirms first silently race ahead of the other - reported
// live with a screenshot: Lane A already showing the next heat as
// "CLIMBING" while Lane B still showed the previous one, so the two
// "CLIMBING" cards no longer corresponded to the same real-world pairing.
//
// Fix: derive one SHARED index instead of a per-lane one - the same
// "whichever side is behind caps the shared view" principle already used
// for paired sequence entries' shared stage cursor (earlierStageName(),
// 6.12), just at position-index granularity instead of stage-name
// granularity, and reusing each lane's own already-correct
// findCurrentIndex() result rather than duplicating that logic. Recomputed
// fresh on every call (no persisted cursor) for the same reason 6.12's
// shared stage is - a judge correcting an earlier result self-corrects the
// shared index automatically on the next poll.
function speedQualificationSharedIndex(round) {
  const indexForRoute = (route) => {
    const ordered = orderedAthletesForRoute(round, route);
    const statusByAthlete = new Map();
    for (const entry of round.ranking ?? []) {
      const ascent = entry.ascents?.find((a) => a.route_id === route.id);
      if (ascent) statusByAthlete.set(entry.athlete_id, ascent.status);
    }
    return findCurrentIndex(
      ordered,
      (a) => statusByAthlete.get(a.athlete_id) === "active",
      (a) => DONE_STATUSES.has(statusByAthlete.get(a.athlete_id))
    );
  };
  const indices = (round.routes ?? []).map(indexForRoute);
  return indices.length ? Math.min(...indices) : 0;
}

function computeSpeedQualificationLane(round, route, sharedIndex) {
  const ordered = orderedAthletesForRoute(round, route);

  // Same not-started guard as computeLane() - see its comment above.
  if (round.status === "pending") {
    return {
      routeName: route.name,
      finished: false,
      atWall: null,
      onDeck: ordered[0] ?? null,
      queue: ordered.slice(1, 1 + QUEUE_MAX),
    };
  }

  return {
    routeName: route.name,
    finished: sharedIndex >= ordered.length,
    atWall: ordered[sharedIndex] ?? null,
    onDeck: ordered[sharedIndex + 1] ?? null,
    queue: ordered.slice(sharedIndex + 2, sharedIndex + 2 + QUEUE_MAX),
  };
}

// Boulder qualification (and some final formats) rotate athletes through
// several boulders in a staggered pipeline: everyone visits boulder 1, then
// 2, then 3, ... but offset in time, so a later boulder can go completely
// untouched for a while even after the round itself is already "active"
// (an earlier boulder already has real progress). computeLane()'s
// round.status === "pending" guard can't catch this - by the time boulder
// 2 is still empty, the round as a whole is already well past "pending".
// Without a per-route guard, computeLane() would show whoever is first in
// THAT boulder's own queue (route_start_positions) as already "climbing"
// there, days/intervals before they actually arrive - reproduced live with
// mocked data: two different boulders both showing the same athlete as
// "climbing" simultaneously, and boulders nobody had touched yet all
// showing a (wrong) current climber.
//
// Fix, scoped to Boulder only (checked here, not inside computeLane()
// itself, so Lead/Speed-qualification rounds - which share the exact same
// computeLane() - are provably unaffected): a route only participates in
// the normal active/confirmed inference once SOMEONE on it has actually
// gone active or been confirmed; before that, it gets the same "not
// started yet" shape computeLane() already gives a whole not-started
// round. This also naturally covers round.status === "pending" as a
// special case (if the round hasn't started, nobody's started any route
// either), so there's no separate check needed for that.
// A not-yet-reached boulder's candidate (its own first-in-queue athlete)
// isn't "ready" to show as NEXT just because they're personally done with
// every route that comes before this one in their own rotation - reported
// live (World Series-style finals, gap = boulder count): that athlete can
// still be several intervals away because OTHER athletes are still working
// through the boulder's shared capacity before it opens. Confirmed against
// real route_start_positions data (fixtures 13712, 13735, 13711/13709 in
// AGENTS.md §3) that position values are a literal shared "heat slot"
// number - not a per-route-independent rank - WITHIN one route group: the
// same position value can appear on two different routes in the same
// group for two different athletes, meaning those two ascents genuinely
// happen at the same moment (e.g. one athlete finishing route N while
// another starts route N+1). This lets readiness be computed generically
// from real recorded progress instead of the athlete's own routes alone:
// a candidate is ready once the group's furthest-progressed position
// (the highest position with a real active/confirmed ascent, anywhere in
// the SAME group) reaches one below their own position here.
//
// Scoped to the route's own group (via collectRouteGroups(), 6.6) rather
// than the whole round - confirmed against real data (fixture 13709,
// starting_groups) that Group A and Group B each have their OWN
// independent position numbering starting at 1, not a shared round-wide
// clock. A round-wide frontier would let a faster-judged group's high
// position values falsely mark a slower group's candidate "ready" early.
function boulderGroupFrontier(round, route) {
  const groups = collectRouteGroups(round);
  const group = groups.find((g) => g.routes.some((r) => r.id === route.id));
  const groupRouteIds = new Set((group?.routes ?? round.routes ?? [route]).map((r) => r.id));
  let frontier = 0;
  for (const entry of round.ranking ?? []) {
    for (const ascent of entry.ascents ?? []) {
      if (!groupRouteIds.has(ascent.route_id)) continue;
      if (ascent.status !== "active" && !DONE_STATUSES.has(ascent.status)) continue;
      const pos = round.startlist
        ?.find((a) => a.athlete_id === entry.athlete_id)
        ?.route_start_positions?.find((p) => p.route_id === ascent.route_id)?.position;
      if (pos != null && pos > frontier) frontier = pos;
    }
  }
  return frontier;
}

function computeBoulderLane(round, route, finalMode) {
  const ordered = orderedAthletesForRoute(round, route);
  const statusByAthlete = new Map();
  for (const entry of round.ranking ?? []) {
    const ascent = entry.ascents?.find((a) => a.route_id === route.id);
    if (ascent) statusByAthlete.set(entry.athlete_id, ascent.status);
  }
  const routeHasStarted = ordered.some((a) => {
    const status = statusByAthlete.get(a.athlete_id);
    return status === "active" || DONE_STATUSES.has(status);
  });
  if (!routeHasStarted) {
    // CLIMBING stays blank - showing the eventual first-in-queue athlete
    // as already "climbing" reads as imminent when they can genuinely be
    // several rotations away (reported live: the last boulder of a
    // 5-boulder round showed its very first occupant from the moment the
    // round opened). NEXT, though, should populate one rotation early -
    // once the group's real progress (boulderGroupFrontier(), above) has
    // reached one position before this candidate's own position here -
    // rather than jumping straight from "just a name in the waiting list"
    // to "CLIMBING" with no NEXT step in between (also reported live).
    const candidate = ordered[0] ?? null;
    let herePos = null;
    if (candidate) {
      herePos = round.startlist
        ?.find((a) => a.athlete_id === candidate.athlete_id)
        ?.route_start_positions?.find((p) => p.route_id === route.id)?.position ?? null;
    }
    // distance: how many heats away the candidate genuinely is, derived
    // from the group's real recorded progress - 0 means ready right now.
    const distance = herePos != null ? Math.max(0, herePos - boulderGroupFrontier(round, route) - 1) : Infinity;
    const candidateIsReady = distance === 0;

    // World Series-style finals (6.17): at most 2 boulders are ever
    // genuinely live, so a not-yet-reached boulder's candidate can be MANY
    // heats away, not just one - showing them at the front of the queue
    // regardless misrepresents how far off they really are. Reported live
    // off a real event (round 13833): a candidate still 3 heats out from
    // Boulder 4 was shown right at the top of its queue, when their real
    // wait is still driven entirely by Boulder 3's own remaining progress.
    // This mode inserts blank placeholder slots so the candidate visibly
    // occupies their real distance from the front and slides one slot
    // closer every heat, only surfacing once genuinely close - opt-in via
    // the Boulder-finals-only mode toggle (6.17), because Qualification and
    // the default "Intervall" final reading are correct as-is and must stay
    // untouched (verified live: distance 1 already renders identically to
    // the "interval" branch below, so this mode never changes anything
    // until a candidate is genuinely more than one heat out).
    if (finalMode === "world_series") {
      const padding = candidateIsReady ? 0 : Math.max(0, distance - 1);
      const queue = [...Array(Math.min(padding, QUEUE_MAX)).fill(null), ...ordered.slice(candidateIsReady ? 1 : 0, QUEUE_MAX + 1)].slice(
        0,
        QUEUE_MAX
      );
      return {
        routeName: route.name,
        finished: false,
        atWall: null,
        onDeck: candidateIsReady ? candidate : null,
        queue,
      };
    }

    return {
      routeName: route.name,
      finished: false,
      atWall: null,
      onDeck: candidateIsReady ? candidate : null,
      queue: candidateIsReady ? ordered.slice(1, 1 + QUEUE_MAX) : ordered.slice(0, QUEUE_MAX),
    };
  }

  // The route has real activity now, but deliberately does NOT fall
  // through to computeLane() from here on (unlike the not-yet-started
  // branch above, which does) - Boulder needs a different frontier rule
  // for this part: confirmed live against real, currently-being-judged
  // results.info data (event 1593, round 13840) that a Boulder athlete's
  // ascent goes STRAIGHT from "pending" to "confirmed" the moment the
  // judge saves - there is no "active" in-between state until the NEXT
  // athlete's judge screen actually starts recording a try (a real try
  // counter increment flips their ascent to "active" with an updated
  // timestamp - confirmed live, this genuinely happens, it's just not
  // triggered by merely navigating to their screen). computeLane()'s rule
  // ("last confirmed + 1" - see 5.2) ASSUMES the next athlete is already
  // climbing the instant the previous one is confirmed, which is exactly
  // the gap in between: for however long the next athlete hasn't started a
  // try yet (could be seconds in a real competition, could be much longer
  // if judging pauses), computeLane() would show them as "CLIMBING" before
  // they've done anything at all. Reported live: prefer showing the LAST
  // CONFIRMED athlete as still current until the NEXT one goes "active" -
  // "NEXT" already correctly names who that will be, one position ahead.
  let lastActive = -1;
  let lastConfirmed = -1;
  ordered.forEach((a, i) => {
    const status = statusByAthlete.get(a.athlete_id);
    if (status === "active") lastActive = i;
    if (DONE_STATUSES.has(status)) lastConfirmed = i;
  });
  // Same post-hoc-edit protection as findCurrentIndex() (5.2) - an
  // "active" entry behind the confirmed frontier (a judge reopening an
  // earlier score to correct it) must not pull the display backward.
  const effectiveActive = lastActive > lastConfirmed ? lastActive : -1;
  let currentIndex;
  if (effectiveActive !== -1) {
    currentIndex = effectiveActive;
  } else if (lastConfirmed === ordered.length - 1) {
    currentIndex = ordered.length; // nobody left after the last confirmed athlete - genuinely finished
  } else {
    currentIndex = lastConfirmed; // stick here until the next athlete actually goes active
  }
  return {
    routeName: route.name,
    finished: currentIndex >= ordered.length,
    atWall: ordered[currentIndex] ?? null,
    onDeck: ordered[currentIndex + 1] ?? null,
    queue: ordered.slice(currentIndex + 2, currentIndex + 2 + QUEUE_MAX),
  };
}

function athleteLine(athlete) {
  if (!athlete) return "";
  // Not a bare `athlete.bib ?` check - that's falsy for a legitimate bib
  // number of 0, which would silently drop the "#0 · " prefix. `!= null`
  // (also catches undefined) plus an explicit empty-string check is what
  // "no bib assigned" actually looks like.
  const bib = athlete.bib != null && athlete.bib !== "" ? `#${athlete.bib} · ` : "";
  return rememberShortLine(`${bib}${athlete.name}`, bib, athlete);
}

// A technical-incident re-start (6.48) is drawn highlighted with a "TI"
// badge in the corner: the lane only passes the flag (`tiRestart`) on.
function markTechnicalIncident(element, athlete) {
  // the slot of a TI that stays empty on this boulder (6.51): a frame, no badge
  // (the text already says "TI")
  if (athlete?.tiGap) {
    element.classList.add("is-ti", "is-ti-gap");
    return;
  }
  if (!athlete?.tiRestart) return;
  element.classList.add("is-ti");
  const badge = document.createElement("span");
  badge.className = "ti-badge";
  badge.textContent = "TI";
  element.appendChild(badge);
}

// Boulder's "2 Courses" format (e.g. format_identifier
// "boulder_one_group_ifsc_2026_two_courses") has no `starting_groups` at
// all - the course split lives entirely in route NAMING ("A1"/"A2"/"A3"/
// "B1"/"B2"). Detected structurally (every route name is a letter prefix
// plus digits, at least two distinct prefixes) rather than hardcoded to
// that one format_identifier, so a future "3 courses" variant using the
// same naming convention picks this up automatically too. Returns null
// (defer to the ungrouped fallback) if the names don't actually follow
// this convention - e.g. plain "1".."5" boulder names have no letter
// prefix at all and correctly fall through untouched.
function groupRoutesByCoursePrefix(routes) {
  const parsed = routes.map((r) => {
    const m = /^([A-Za-z]+)\d+$/.exec(r.name);
    return m ? { route: r, prefix: m[1].toUpperCase() } : null;
  });
  if (parsed.some((p) => p === null)) return null;
  const prefixes = [...new Set(parsed.map((p) => p.prefix))].sort();
  if (prefixes.length < 2) return null;
  return prefixes.map((prefix) => ({
    groupName: `Course ${prefix}`,
    routes: parsed.filter((p) => p.prefix === prefix).map((p) => p.route),
  }));
}

// Most rounds list their routes directly on `round.routes`. Boulder rounds
// split into starting groups (e.g. "Group A" / "Group B" climbing separate
// boulders in parallel) instead nest the routes under `round.starting_groups`
// and have no top-level `routes` at all - group them here so the rest of the
// rendering code doesn't need to care which shape it got. The course-prefix
// check is scoped to `discipline === "Boulder"` specifically - Lead and
// Speed qualification share this same function and must stay byte-for-byte
// unaffected (frozen: "fertig, dürfen nicht mehr verändert werden"), even
// though neither has ever been observed using letter-prefixed route names.
function collectRouteGroups(round) {
  if (round.routes?.length) {
    if (round.discipline === "Boulder") {
      const courseGroups = groupRoutesByCoursePrefix(round.routes);
      if (courseGroups) return courseGroups;
    }
    return [{ groupName: null, routes: round.routes }];
  }
  if (round.starting_groups?.length) {
    return round.starting_groups.map((g) => ({ groupName: g.name, routes: g.routes }));
  }
  return [];
}

// What a lane entry says: the athlete, or - for the slot a technical incident
// keeps free on this boulder (6.51) - "TI: no athlete", so nobody mistakes it
// for a blank that is still loading.
const TI_GAP_TEXT = "TI: no athlete";
const laneEntryText = (entry) => (entry?.tiGap ? TI_GAP_TEXT : athleteLine(entry));

// The row between this round's last athletes and the next category's preview
// (6.42): a heading with the name of that category ("Next: U 13 m — Finale"), not
// a place of its own. Without a known name it stays the plain dash. The first
// preview name after it is numbered 1 again - it is a new start list.
function markNextCategoryHeading(li) {
  li.dataset.gap = "1";
  if (nextRoundPreviewLabel) {
    li.textContent = `Next: ${nextRoundPreviewLabel}`;
    li.classList.add("queue-item--next-title");
  } else {
    li.textContent = "—";
  }
}

// Renders the climbing/next/queue cards (or a "finished" placeholder) into
// an already-headed lane section - shared by the live inference (buildLane)
// and Training mode's manual position (buildTrainingLane), which differ
// only in how atWall/onDeck/queue/finished get computed.
function renderLaneBody(laneEl, { atWall, onDeck, queue, finished, nextCategory }) {
  if (finished) {
    const done = document.createElement("div");
    done.className = "lane-finished";
    done.textContent = "Round finished";
    laneEl.appendChild(done);
    if (nextCategory?.length) {
      // the first names of the next category (6.55), numbered from 1 - a new start list
      const title = document.createElement("div");
      title.className = "next-category-title";
      title.textContent = nextRoundPreviewLabel ? `Next Category: ${nextRoundPreviewLabel}` : "Next Category";
      laneEl.appendChild(title);
      const list = document.createElement("ol");
      list.className = "queue-list next-category-list";
      for (const athlete of nextCategory) {
        const li = document.createElement("li");
        li.textContent = athleteLine(athlete) || "—";
        li.classList.add("queue-item--preview");
        list.appendChild(li);
      }
      laneEl.appendChild(list);
    }
    return;
  }
  const climbingCard = makeCard("climbing", laneEntryText(atWall), "at-wall");
  markTechnicalIncident(climbingCard, atWall);
  laneEl.appendChild(climbingCard);
  const nextCard = makeCard("next", laneEntryText(onDeck), "on-deck");
  markTechnicalIncident(nextCard, onDeck);
  laneEl.appendChild(nextCard);
  if (queue.length) {
    const list = document.createElement("ol");
    list.className = "queue-list";
    // "Next" is implicitly queue position 1, so this list continues from 2.
    list.setAttribute("start", "2");
    queue.forEach((item, i) => {
      const li = document.createElement("li");
      // the blank between this round's last athletes and the next category's
      // preview is not a place of its own (the text fit does not count it)

      // A `{ preview: athlete }` entry is the next category's startlist
      // preview (6.42) - shown dimmed/italic since they're not part of THIS
      // round. A `null` entry is either that preview's own boundary gap or
      // a World Series-mode padding slot (6.17) - both render the same
      // blank dash a card would.
      if (item?.preview) {
        li.textContent = athleteLine(item.preview) || "—";
        li.classList.add("queue-item--preview");
        if (!queue[i - 1]?.preview) li.value = 1;
      } else if (item == null && queue[i + 1]?.preview) {
        markNextCategoryHeading(li);
      } else {
        li.textContent = laneEntryText(item) || "—";
        markTechnicalIncident(li, item);
      }
      list.appendChild(li);
    });
    laneEl.appendChild(list);
  }
}

// Lane heading prefix by discipline - "Boulder 1"/"Boulder 2" reads better
// than "Route 1" for Boulder specifically (where "route" isn't the term
// climbers/judges actually use), while Lead keeps "Route" and Speed keeps
// "Lane". Shared by every place that builds a lane/route heading so the
// three stay in sync.
function laneLabelPrefixFor(round) {
  if (round.discipline === "Speed") return "Lane";
  if (round.discipline === "Boulder") return "Boulder";
  return "Route";
}

// Sequence mode's "next category" startlist preview (6.42): once this
// lane's own queue has fewer than 6 real entries left, pad it back out with
// one blank boundary gap followed by the next round's own startlist for the
// matching lane - up to a virtual 6-real-equivalent total, so 5 real gets 1
// preview name, 0 real gets 6. Reuses the SAME `null`-padding convention
// World Series mode (6.17) already relies on for the gap - renderLaneBody()
// needs no separate code path for it. `previewRoute` is `undefined` unless
// renderBoard() has already confirmed the current and next round render the
// same number of lanes (see nextCategoryRoutes() below) - no partial/guessed
// lane matching here.
const NEXT_CATEGORY_NAMES = 7; // names shown under "Round finished" (6.55)

function withNextCategoryPreview(lane, previewRoute) {
  if (!previewRoute || !nextRoundPreview) return lane;
  if (lane.finished) {
    // A finished lane (route/boulder/lane) shows the first names of the next
    // category under "Round finished" (6.55). Only a list below the placeholder:
    // there are no CLIMBING/NEXT cards on a finished lane, so nothing is filled.
    const athletes = skipDnsAthletes(nextRoundPreview, previewRoute, orderedAthletesForRoute(nextRoundPreview, previewRoute)).slice(0, NEXT_CATEGORY_NAMES);
    return athletes.length ? { ...lane, nextCategory: athletes } : lane;
  }
  if (lane.queue.length >= QUEUE_MAX) return lane;
  const previewCount = QUEUE_MAX - lane.queue.length;
  const preview = skipDnsAthletes(nextRoundPreview, previewRoute, orderedAthletesForRoute(nextRoundPreview, previewRoute))
    .slice(0, previewCount)
    .map((athlete) => ({ preview: athlete }));
  return { ...lane, queue: [...lane.queue, null, ...preview] };
}

// Technical incidents (6.48): the session's open incidents of this round, as
// an overlay on a lane that was computed from the real results. Never
// touches the inference itself, and never for Speed.
function sessionIncidentsFor(round) {
  const list = currentSelection?.sessionTi;
  if (!list?.length || !round || round.discipline === "Speed") return [];
  return list.filter((ti) => ti.roundId === String(round.id));
}

// The athlete a TI stands in front of: a TI that uses another one's slot stands
// where that slot stands (6.51).
function incidentAnchor(ti, list) {
  const owner = ti.reuseOf != null ? list.find((x) => x.id === ti.reuseOf) : null;
  return owner ? owner.beforeAthleteId : ti.beforeAthleteId;
}

function ascentStatusFor(round, athleteId, routeId) {
  const entry = (round.ranking ?? []).find((e) => String(e.athlete_id) === String(athleteId));
  return entry?.ascents?.find((a) => a.route_id === routeId)?.status;
}

// The athlete an incident was put in front of has started on this route
// (or finished it): the incident is over THERE, whatever the JP forgot to
// press. An incident "at the end" is never over by itself.
function incidentSupersededOnRoute(ti, round, routeId) {
  if (ti.beforeAthleteId == null) return false;
  const status = ascentStatusFor(round, ti.beforeAthleteId, routeId);
  return status === "active" || DONE_STATUSES.has(status);
}

function withTechnicalIncidents(lane, round, route) {
  const incidents = sessionIncidentsFor(round);
  if (!incidents.length) return lane;
  return SessionPlan.applyTechnicalIncidents(lane, {
    incidents,
    routeId: route.id,
    athleteById: (id) => (round.startlist ?? []).find((a) => String(a.athlete_id) === String(id)) ?? null,
    isSuperseded: (ti, routeId) => incidentSupersededOnRoute(ti, round, routeId),
    isUnderway: (ti, routeId) => ascentStatusFor(round, ti.athleteId, routeId) === "active",
  });
}

// An open incident "at the end of the start list" holds the sequence on its
// round: the round would count as finished (and the tablets move on) before
// the JP has had the athlete climb again.
function incidentHoldsRound(round) {
  const list = sessionIncidentsFor(round);
  return list.some((ti) => !ti.done && !ti.gapOnly && incidentAnchor(ti, list) == null);
}

function buildLane(round, route, laneLabelPrefix, boulderFinalMode, previewRoute) {
  // Discipline check, not a format_identifier check - deliberately covers
  // every Boulder round shape (qualification, two-group, and any future
  // final format that reuses the same routes/starting_groups shape), while
  // strictly excluding Lead, which must keep using computeLane() unchanged -
  // see computeBoulderLane()'s comment above. Speed qualification gets its
  // own shared-index lane (speedQualificationSharedIndex(), above) instead
  // of computeLane() - by the time buildLane() runs, an elimination round
  // has already been routed to renderSpeedElimination() by renderBoard(),
  // so `discipline === "Speed"` here always means qualification.
  const lane = withNextCategoryPreview(
    withTechnicalIncidents(
      round.discipline === "Boulder"
        ? computeBoulderLane(round, route, boulderFinalMode)
        : round.discipline === "Speed"
        ? computeSpeedQualificationLane(round, route, speedQualificationSharedIndex(round))
        : computeLane(round, route),
      round,
      route
    ),
    previewRoute
  );
  const laneEl = document.createElement("section");
  laneEl.className = "lane";

  const heading = document.createElement("div");
  heading.className = "lane-heading";
  heading.textContent = `${laneLabelPrefix} ${lane.routeName}`;
  laneEl.appendChild(heading);

  renderLaneBody(laneEl, lane);
  return laneEl;
}

// Training mode's lane: same rendering as a live lane, but the position
// comes from the manually/remotely driven `index` instead of inferred
// ascent status (6.11) - there's no live results to infer from during
// training in the first place.
function buildTrainingLane(route, ordered, index, laneLabelPrefix) {
  const laneEl = document.createElement("section");
  laneEl.className = "lane";

  const heading = document.createElement("div");
  heading.className = "lane-heading";
  heading.textContent = `${laneLabelPrefix} ${route.name}`;
  laneEl.appendChild(heading);

  renderLaneBody(laneEl, {
    atWall: ordered[index] ?? null,
    onDeck: ordered[index + 1] ?? null,
    queue: ordered.slice(index + 2, index + 2 + QUEUE_MAX),
    finished: index >= ordered.length,
  });
  return laneEl;
}

function makeCard(label, text, variant) {
  const card = document.createElement("div");
  card.className = `card card--${variant}`;
  const labelEl = document.createElement("div");
  labelEl.className = "card-label";
  labelEl.textContent = label;
  const textEl = document.createElement("div");
  textEl.className = "card-athlete";
  textEl.textContent = text || "—";
  card.appendChild(labelEl);
  card.appendChild(textEl);
  return card;
}

// --- Display fit (6.52) ------------------------------------------------------
// Display only: nothing here reads or changes who is at the wall. After every
// render the text size of each lane grid is set as large as the screen (or a
// Split View column) allows, from the GEOMETRY ALONE - never from the names or
// from how many athletes are left, so the size never changes while a round
// runs: the largest `--lane-fs` such that a line of FIT_NAME_CHARS characters
// (plus the bib) fits the lane width, and CLIMBING + NEXT + FIT_ROWS queue rows
// fit below the grid's top edge without scrolling. A name longer than
// FIT_NAME_CHARS shows the first name as an initial ("SCHRÖDINGER E."); if it
// is still longer, it wraps. The size is the same for all lanes of one grid.
// Without container query units (old Safari) the CSS fallback stays.
const FIT_NAME_CHARS = 15; // longer names get the first name shortened
const FIT_ROWS = 6; // queue rows the size always leaves room for
const FIT_REF = "#0000 · SCHRÖDINGER Erw"; // bib + 15 characters, the line the width is sized for
const FIT_MIN_PX = 16;
const FIT_MAX_PX = 400;

// full line -> shortened line, filled by athleteLine()/heatAthleteLine()
const shortLines = new Map();

function initialsOf(firstname) {
  return String(firstname)
    .trim()
    .split(/\s+/)
    .map((part) =>
      part
        .split("-")
        .map((p) => (p ? `${Array.from(p)[0].toUpperCase()}.` : ""))
        .join("-")
    )
    .join(" ");
}

function rememberShortLine(full, bib, athlete) {
  if (athlete?.lastname && athlete?.firstname) {
    const short = `${bib}${athlete.lastname.toUpperCase()} ${initialsOf(athlete.firstname)}`.trim();
    if (short.length < full.length) {
      if (shortLines.size > 3000) shortLines.clear();
      shortLines.set(full, short);
    }
  }
  return full;
}

let fitCanvas = null;
const fitWidths = new Map();
// width of `text` in em for one font (measured at 100px)
function textEm(text, weight, family) {
  const key = `${weight}|${family}|${text}`;
  let w = fitWidths.get(key);
  if (w === undefined) {
    fitCanvas ??= document.createElement("canvas").getContext("2d");
    fitCanvas.font = `${weight} 100px ${family}`;
    w = fitCanvas.measureText(text).width / 100;
    if (fitWidths.size > 6000) fitWidths.clear();
    fitWidths.set(key, w);
  }
  return w;
}

// the part of a line after the bib ("#201 · "), whose length decides the shortening
const nameOfLine = (line) => line.replace(/^#\S+ · /, "");

function fitLaneGrid(grid) {
  const allLanes = [...grid.querySelectorAll(":scope > .lane")];
  const lanes = allLanes.filter((l) => l.querySelector(".card")); // the lanes that are measured
  if (!lanes.length) return;
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;

  // Measure with single-line texts and a probe queue of FIT_ROWS rows instead of
  // the real one, so neither the names nor the number of athletes left matter.
  grid.classList.add("fit-measure");
  let rows = FIT_ROWS; // queue rows shown: more when the lanes have the screen height to themselves
  const probes = lanes.map((lane) => {
    const ol = document.createElement("ol");
    ol.className = "queue-list fit-probe";
    for (let i = 0; i < FIT_ROWS; i++) {
      const li = document.createElement("li");
      li.textContent = "#0000";
      ol.appendChild(li);
    }
    lane.appendChild(ol);
    return ol;
  });

  try {
    const cards = lanes.map((lane) => lane.querySelector(".card-athlete"));
    const cardFont = getComputedStyle(cards[0]);
    const rowFont = getComputedStyle(probes[0].firstChild);
    const cardEm = textEm(FIT_REF, cardFont.fontWeight, cardFont.fontFamily);
    const rowEm = textEm(FIT_REF, rowFont.fontWeight, rowFont.fontFamily);
    const rowAvail = (li) => li.clientWidth - parseFloat(getComputedStyle(li).paddingLeft) - parseFloat(getComputedStyle(li).paddingRight);
    const widthLimit = () => {
      let limit = FIT_MAX_PX;
      for (const card of cards) limit = Math.min(limit, (card.clientWidth * 0.97) / cardEm);
      for (const ol of probes) limit = Math.min(limit, (rowAvail(ol.firstChild) * 0.97) / rowEm / 0.8);
      return Math.max(FIT_MIN_PX, limit);
    };

    // vertical room: from the grid's top edge to the bottom of the screen, minus
    // what sits below the grid (the "Next:" strip, a Split View column's padding)
    const gridRect = grid.getBoundingClientRect();
    const block = grid.closest(".multi-block");
    const bodyStyle = getComputedStyle(document.body);
    const beneathLanes =
      el.board.getBoundingClientRect().bottom - el.lanes.getBoundingClientRect().bottom +
      (parseFloat(bodyStyle.paddingBottom) || 0) + (parseFloat(bodyStyle.marginBottom) || 0);
    // what follows the grid inside its column/container: later siblings (the
    // "Next:" line of a Split View column) and the container's own padding. Not
    // `container.bottom - grid.bottom`: columns of one row are stretched to the
    // tallest one, which would count the empty space below a shorter column.
    const container = block ?? el.lanes;
    const containerStyle = getComputedStyle(container);
    let after = (parseFloat(containerStyle.paddingBottom) || 0) + (parseFloat(containerStyle.borderBottomWidth) || 0);
    for (let sib = grid.nextElementSibling; sib; sib = sib.nextElementSibling) {
      if (!sib.hidden) after += sib.getBoundingClientRect().height + (parseFloat(getComputedStyle(sib).marginTop) || 0) + (parseFloat(getComputedStyle(sib).marginBottom) || 0);
    }
    const below = after + beneathLanes;
    // never less than the old fixed allowance for the page chrome (CSS `.lane`),
    // so a board that still shows its link rows is not smaller than before; in
    // fullscreen the real room is larger and wins
    const chromeRem = block ? 26 : grid.classList.contains("lanes-grid--single") ? 33 : 22;
    const room = Math.max(window.innerHeight - gridRect.top - window.scrollY - below - 8, window.innerHeight - chromeRem * rem);

    // a finished lane that lists the next category (6.55) gets the same size
    const setSize = (size) => allLanes.forEach((lane) => lane.style.setProperty("--lane-fs", `${size}px`));
    const needed = (lane, probe) => {
      const bottom = probe.lastElementChild.getBoundingClientRect().bottom;
      return bottom - lane.getBoundingClientRect().top + parseFloat(getComputedStyle(lane).paddingBottom);
    };
    const fits = (size) => {
      setSize(size);
      return lanes.every((lane, i) => needed(lane, probes[i]) <= room);
    };

    let size = widthLimit();
    if (!fits(size)) {
      let lo = FIT_MIN_PX;
      let hi = size;
      for (let i = 0; i < 14 && hi - lo > 0.5; i++) {
        const mid = (lo + hi) / 2;
        if (fits(mid)) lo = mid;
        else hi = mid;
      }
      size = lo;
    }
    setSize(size);
    // the new size changes the indent of the list (em): measure the widths again
    for (let pass = 0; pass < 3; pass++) {
      const limit = widthLimit();
      if (size <= limit + 0.01) break;
      size = limit;
      setSize(size);
    }

    // Spare height below the 6 probe rows becomes more queue rows (display only:
    // the lane computation hands over QUEUE_MAX entries). Lanes stacked above
    // each other (one column of several boulders) keep FIT_ROWS.
    const stacked = lanes.length > 1 && lanes[1].getBoundingClientRect().top > lanes[0].getBoundingClientRect().top + 1;
    if (!stacked) {
      const step = probes[0].children[1].getBoundingClientRect().top - probes[0].children[0].getBoundingClientRect().top;
      const trueRoom = window.innerHeight - gridRect.top - window.scrollY - below - 8;
      const spare = trueRoom - Math.max(...lanes.map((lane, i) => needed(lane, probes[i])));
      if (step > 0 && spare > 0) rows = Math.min(QUEUE_MAX, FIT_ROWS + Math.floor(spare / step));
    }
  } finally {
    probes.forEach((ol) => ol.remove());
    grid.classList.remove("fit-measure");
  }

  // the heading of the next category takes the height of one place
  if (rows > FIT_ROWS && lanes.some((lane) => lane.querySelector(".queue-list:not(.fit-probe) li[data-gap]"))) rows--;

  // show the first `rows` places; the blank before the next category's preview
  // is not a place of its own
  for (const lane of lanes) {
    let shown = 0;
    for (const li of lane.querySelectorAll(".queue-list:not(.fit-probe) li")) {
      li.hidden = shown >= rows;
      if (!li.hidden && li.dataset.gap !== "1") shown++;
    }
  }

  // the text of each line: the full name, or the first name shortened when the
  // name is longer than FIT_NAME_CHARS (a fixed rule, not "does it fit")
  for (const lane of allLanes) {
    for (const t of lane.querySelectorAll(".card-athlete, .queue-list li")) {
      const node = t.firstChild;
      if (!node || node.nodeType !== 3) continue;
      const full = (t.dataset.full ??= node.nodeValue);
      const short = shortLines.get(full);
      const text = short && nameOfLine(full).length > FIT_NAME_CHARS ? short : full;
      if (node.nodeValue !== text) node.nodeValue = text;
    }
  }
}

let fitting = false;
function fitLaneText() {
  if (fitting || !CSS.supports("width", "1cqi") || !el.lanes.getClientRects().length) return;
  fitting = true;
  try {
    el.lanes.querySelectorAll(".lanes-grid").forEach((grid) => fitLaneGrid(grid));
  } catch (err) {
    console.warn("Text fit failed, keeping the CSS sizes:", err);
  } finally {
    fitting = false;
    lanesObserver.takeRecords(); // the probe rows of the measurement are not a new render
  }
}
let fitScheduled = false;
function scheduleFit() {
  if (fitScheduled) return;
  fitScheduled = true;
  queueMicrotask(() => {
    fitScheduled = false;
    fitLaneText();
  });
}
// every render rebuilds the lanes; the strips around them change the room
const lanesObserver = new MutationObserver(scheduleFit);
lanesObserver.observe(el.lanes, { childList: true, subtree: true });
new MutationObserver(syncKioskView).observe(el.statusLine, { childList: true, subtree: true, characterData: true });
for (const node of [el.nextInSequence, el.swapRow, el.groupTabs, el.routeTabs, el.boulderModeRow, el.statusLine]) {
  new MutationObserver(scheduleFit).observe(node, { attributes: true, childList: true, subtree: true, characterData: true });
}
window.addEventListener("resize", scheduleFit);
window.addEventListener("orientationchange", scheduleFit);

// --- Speed elimination (bracket) rounds ------------------------------------
//
// Unlike qualification rounds, a Speed final's heats are pre-computed by
// results.info itself: as soon as a stage (e.g. "1/8") is fully judged, the
// next stage's heats are populated with the real advancing athletes (still
// with ascent status "pending"). So there's no bracket-advancement logic to
// build here - only "which heat is current" needs the same kind of
// inference used for qualification routes, at heat granularity instead of
// athlete granularity.

function heatIsReady(heat) {
  return (heat.athletes?.length ?? 0) === 2;
}

// A heat is "done" once it has a real recorded outcome - checked directly
// on the data, NOT via the ascent `status` field. Confirmed live against
// real results.info data across several rounds: a Speed-elimination heat
// can carry a complete, valid time for both lanes, with the stage
// explicitly closed upstream (results.info's own admin tool shows a
// "Reopen stage" affordance), and STILL report status "active" forever -
// unlike qualification rounds (5.2), where active reliably resolves to
// confirmed, it apparently never does here for Speed elimination. Trusting
// "active" the way computeLane() does would mean the display gets
// permanently stuck on whichever heat was last touched, no matter how much
// real progress happens afterward - exactly the bug this replaces.
function ascentHasResult(ascent) {
  // A fall (dnf) is itself a recorded outcome for that lane - it doesn't
  // decide the whole heat by itself (see ascentIsAutoDecided below), but it
  // does mean THIS lane is done: no further time is coming for them.
  if (ascent?.dnf === true) return true;
  return (ascent?.time_ms ?? 0) > 0;
}
function ascentIsAutoDecided(ascent) {
  // A false start (dns) OR an explicit "not started" no-show auto-decides
  // the whole heat under Speed climbing rules - the other lane
  // wins/advances as a "wildcard" without ever getting their own ascent
  // recorded at all (confirmed live: that lane's ascent stays
  // `time_ms: 0/null, status: "active"/"pending"` forever, and
  // results.info's own official standings label the outcome "WILDCARD").
  // "Not started" is a THIRD, separate outcome from results.info, not
  // covered by `dnf`/`dns` at all - confirmed live: a "Not Started" ascent
  // has `dnf: false, dns: false`, only distinguishable via
  // `formatted_ascent_score === "NOT STARTED"`. `time_ms === null` alone is
  // NOT a safe substitute for this - a completely untouched wildcard-winner
  // ascent (the other lane's own case) can also have `time_ms: null` with
  // no `formatted_ascent_score` at all, so checking the score text
  // specifically is what avoids false-triggering on that.
  // A fall (dnf) is different from both: it does NOT auto-decide the heat -
  // the other lane still has to actually finish their own run and get a
  // real time before the heat counts as done.
  return ascent?.dns === true || ascent?.formatted_ascent_score === "NOT STARTED";
}
function heatIsDone(heat) {
  if (!heatIsReady(heat)) return false;
  const ascents = heat.athletes.map((a) => a.ascents?.[0]);
  if (ascents.some(ascentIsAutoDecided)) return true;
  return ascents.every(ascentHasResult);
}

// "Current heat" = the one right after the last heat with a real recorded
// result, scanning the given heats front to back once - deliberately the
// LAST done heat, not the FIRST not-done one, so a heat that never gets a
// result (a genuine gap - equipment failure, a dispute) doesn't
// permanently block heats after it from being recognized as current, the
// same "last confirmed + 1" reasoning as findCurrentIndex() (5.2), just
// applied via heatIsDone() instead of ascent status.
function findCurrentHeatIndex(heats) {
  let lastDone = -1;
  heats.forEach((h, i) => {
    if (heatIsDone(h)) lastDone = i;
  });
  return lastDone + 1;
}

// Canonical ordering of Speed elimination stage names, earliest first. A
// paired entry's shared stage cursor (6.12) needs this because the two
// interleaved rounds can have differently-sized brackets - e.g. one
// category has enough finalists to start at "1/8" while a smaller one
// starts straight at "1/4" with no "1/8" stage at all. Comparing raw array
// index into each round's own `speed_elimination_stages` would then compare
// two DIFFERENT real stages under the same index (index 0 = "1/8" for one
// side, "1/4" for the other) - comparing by name instead is what keeps the
// lockstep meaningful regardless of bracket size. Extend this list if a
// bigger bracket ("1/16"/"1/32") or different wording is ever seen live -
// see AGENTS.md §2 on verifying field values against real data first.
const SPEED_STAGE_ORDER = ["1/32", "1/16", "1/8", "1/4", "1/2", "Small Final", "Final"];

function stageNameRank(stageName) {
  const idx = SPEED_STAGE_ORDER.indexOf(stageName);
  return idx === -1 ? SPEED_STAGE_ORDER.length : idx; // unknown name sorts last - never blocks the other, known side
}

// Whichever of the two given stage names is earlier per SPEED_STAGE_ORDER;
// either may be null (bracket not generated yet at all).
function earlierStageName(nameA, nameB) {
  if (nameA === null) return nameB;
  if (nameB === null) return nameA;
  return stageNameRank(nameA) <= stageNameRank(nameB) ? nameA : nameB;
}

// Which stage NAME contains this round's own current heat, per
// findCurrentHeatIndex() above. Used by paired sequence entries (6.12) to
// recompute their shared stage cursor fresh on every tick instead of
// persisting it - so if a judge reopens and corrects an earlier stage
// (deletes a result, re-enters it), the shared cursor picks that up
// automatically on the next poll, the same "no memory, always re-derive
// from live data" property the single-round view already has for free
// (5.5).
function currentStageNameFor(round) {
  // A round that hasn't started at all yet (round.status === "pending") must
  // not anchor the shared stage cursor - e.g. a smaller category's final
  // round sitting at "pending" while it waits for its own semifinal to
  // resolve. Without this check, a pre-generated stage skeleton (heats
  // present with athletes: [] because the field isn't seeded yet) would
  // still report its first stage's name here, and lockstep comparison
  // would then make BOTH sides wait on that not-actually-progressing side
  // instead of automatically showing whichever side genuinely has
  // something to display right now. Returning null here defers entirely to
  // the other side's real stage, the same way an empty stages array already
  // does below.
  if (round.status === "pending") return null;
  const stages = round.speed_elimination_stages ?? [];
  if (!stages.length) return null;
  const heats = stages.flatMap((stage) => stage.heats.map((h) => ({ ...h, stageName: stage.stage_name })));
  const currentIndex = findCurrentHeatIndex(heats);
  if (currentIndex >= heats.length) return stages[stages.length - 1].stage_name; // whole bracket done - pin at the last stage
  return heats[currentIndex].stageName;
}

function computeSpeedElimination(round) {
  const heats = (round.speed_elimination_stages ?? []).flatMap((stage) =>
    stage.heats.map((heat) => ({ ...heat, stageName: stage.stage_name }))
  );

  const currentIndex = findCurrentHeatIndex(heats);

  if (currentIndex >= heats.length) {
    return { finished: heats.length > 0, stageName: null, heats: [] };
  }
  if (!heatIsReady(heats[currentIndex])) {
    // The previous stage just finished but results.info hasn't populated
    // the next stage's heats yet - a brief, expected transition state.
    return { finished: false, stageName: null, heats: [] };
  }

  const current = heats[currentIndex];
  // "All heats of this round, in the order the athletes are due" - i.e.
  // every remaining heat of the current stage, not just the next one.
  const remaining = heats.slice(currentIndex).filter((h) => h.stageName === current.stageName);

  return { finished: false, stageName: current.stageName, heats: remaining };
}

// Same "which heat is current" rule as computeSpeedElimination() above, but
// scoped to one specific named stage instead of scanning across all of
// them. Looked up by NAME, not array index - see SPEED_STAGE_ORDER above
// for why (differently-sized brackets don't share index-to-stage meaning).
// Used by paired sequence entries (6.12) to force both sides of an
// interleaved pair through the SAME stage names in lockstep, rather than
// each side just reporting wherever its own live data happens to currently
// be (which could otherwise be several stages apart, e.g. if one
// category's results were entered in bulk ahead of the other's).
function stageHeatsRemaining(round, stageName) {
  const stage = round.speed_elimination_stages?.find((s) => s.stage_name === stageName);
  if (!stage) return { stageName, heats: [], exists: false };
  const heats = stage.heats.map((h) => ({ ...h, stageName: stage.stage_name }));
  const currentIndex = findCurrentHeatIndex(heats);
  if (currentIndex >= heats.length || !heatIsReady(heats[currentIndex])) {
    return { stageName: stage.stage_name, heats: [], exists: true };
  }
  return { stageName: stage.stage_name, heats: heats.slice(currentIndex), exists: true };
}

// Whether `stageName` is this round's own LAST stage - i.e. the bracket
// genuinely has nothing after it, regardless of bracket size (a small
// bracket's own last stage might be "1/4" with no "1/8"/"1/16" before it,
// see SPEED_STAGE_ORDER's comment). Used by the next-category preview
// (6.42/6.43) to avoid triggering at the end of every mid-bracket stage -
// `stageHeatsRemaining()`'s `heats` array is scoped to ONE stage, so it's
// naturally short after 1/8, 1/4, 1/2, ... not just once near the very end.
function isLastSpeedStage(round, stageName) {
  const stages = round.speed_elimination_stages ?? [];
  return stages.length > 0 && stages[stages.length - 1].stage_name === stageName;
}

function heatAthleteLine(athlete) {
  if (!athlete) return "";
  // Same falsy-zero fix as athleteLine() above - see its comment.
  const bib = athlete.bib != null && athlete.bib !== "" ? `#${athlete.bib} · ` : "";
  const last = athlete.lastname?.toUpperCase() ?? "";
  return rememberShortLine(`${bib}${last} ${athlete.firstname ?? ""}`.trim(), bib, athlete);
}

function athleteForLane(heat, laneName) {
  return heat.athletes?.find((a) => a.route_name === laneName) ?? null;
}

// Renders like a qualification round - one column per lane (Lane A / Lane
// B), each with its own at-the-wall/next/queue chain built from the same
// athlete on that lane across the current stage's heats - instead of one
// two-line "matchup" card per heat. Requested explicitly after the
// matchup-card version shipped: the per-lane layout matches every other
// round type in the app and is easier to scan at a glance.
// `previewRoute` is `undefined` unless renderSpeedStage() has confirmed
// this is the round's own LAST stage AND the next sequence entry renders
// the same number of lanes (6.42/6.43) - no partial/guessed lane matching.
function buildSpeedLane(laneName, heats, previewRoute) {
  const athletes = heats.map((h) => athleteForLane(h, laneName));

  const laneEl = document.createElement("section");
  laneEl.className = "lane";

  const heading = document.createElement("div");
  heading.className = "lane-heading";
  heading.textContent = `Lane ${laneName}`;
  laneEl.appendChild(heading);

  laneEl.appendChild(makeCard("climbing", heatAthleteLine(athletes[0]), "at-wall"));
  laneEl.appendChild(makeCard("next", heatAthleteLine(athletes[1]), "on-deck"));

  let queue = athletes.slice(2, 2 + QUEUE_MAX);
  // Next-category preview (6.43): pad back out to a virtual 6-real-
  // equivalent total, same principle as withNextCategoryPreview() for
  // Lead/Boulder/Speed-qualification. Uses a distinct `{ gap: true }`
  // sentinel rather than the bare `null` that version reuses - `athletes`
  // here can already legitimately contain a real `null` (a heat
  // results.info hasn't paired yet), which renders as a blank string with
  // no "—" fallback below; a bare `null` gap would be indistinguishable
  // from that pre-existing case and would need it to change too.
  if (previewRoute && nextRoundPreview && queue.length < QUEUE_MAX) {
    const previewCount = QUEUE_MAX - queue.length;
    const preview = orderedAthletesForRoute(nextRoundPreview, previewRoute)
      .slice(0, previewCount)
      .map((athlete) => ({ preview: athlete }));
    queue = [...queue, { gap: true }, ...preview];
  }
  if (queue.length) {
    const list = document.createElement("ol");
    list.className = "queue-list";
    // "Next" is implicitly queue position 1, so this list continues from 2.
    list.setAttribute("start", "2");
    queue.forEach((item, i) => {
      const li = document.createElement("li");
      if (item?.preview) {
        li.textContent = heatAthleteLine(item.preview) || "—";
        li.classList.add("queue-item--preview");
        if (!queue[i - 1]?.preview) li.value = 1;
      } else if (item?.gap) {
        markNextCategoryHeading(li);
      } else {
        li.textContent = heatAthleteLine(item); // unchanged existing behavior
      }
      list.appendChild(li);
    });
    laneEl.appendChild(list);
  }

  return laneEl;
}

function renderSpeedElimination(round) {
  const result = computeSpeedElimination(round);

  if (!result.heats.length) {
    const empty = document.createElement("div");
    empty.className = "lane-finished";
    empty.textContent = result.finished ? "Round finished" : "Waiting for the next stage…";
    el.lanes.appendChild(empty);
    return;
  }

  renderSpeedStage(round, result);
}

// Shared by renderSpeedElimination() (normal single-round display) and the
// paired-entry lockstep view (renderPairedBoard, 6.12) - both end up with a
// { stageName, heats } result, just derived differently, and render
// identically from there.
function renderSpeedStage(round, result) {
  const stageHeading = document.createElement("div");
  stageHeading.className = "group-heading";
  stageHeading.textContent = `Stage: ${result.stageName}`;
  el.lanes.appendChild(stageHeading);

  const laneNames = round.routes?.length ? round.routes.map((r) => r.name) : ["A", "B"];
  // Next-category preview (6.43) only once this is the round's own LAST
  // stage - stageHeatsRemaining()'s `heats` is scoped to one stage, so
  // "queue running low" happens at the end of EVERY stage otherwise, not
  // just near the true end of the bracket. Works for the paired-entry case
  // too: pollPairedTick()'s lockstep already keeps both interleaved sides
  // on the same stage name, so this is a meaningful signal there as well.
  const nextRoutes = isLastSpeedStage(round, result.stageName) ? nextCategoryRoutesFor(laneNames.length) : null;
  const grid = document.createElement("div");
  grid.className = "lanes-grid";
  // Preview route is paired with its lane BEFORE the optional swap reversal.
  const lanes = laneNames.map((laneName, i) => ({ laneName, previewRoute: nextRoutes?.[i] }));
  for (const { laneName, previewRoute } of orderLanesForDisplay(lanes)) {
    grid.appendChild(buildSpeedLane(laneName, result.heats, previewRoute));
  }
  el.lanes.appendChild(grid);
  if (laneNames.length >= 2) showSwapButton();
}

// --- Board rendering ---------------------------------------------------

// `container`/`sel` are parameterized (6.23) so this can render into either
// the single singleton `el.groupTabs`/`currentSelection` (watch mode) or a
// dynamically-created per-column container/entry (Multimode) - behavior is
// otherwise identical.
function renderGroupTabs(groupNames, container, sel, onSelect) {
  container.innerHTML = "";
  if (groupNames.length < 2) {
    container.hidden = true;
    return;
  }
  container.hidden = false;
  for (const name of groupNames) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `group-tab${name === sel.group ? " active" : ""}`;
    btn.textContent = name;
    btn.addEventListener("click", () => {
      if (sel.group === name) return;
      sel.group = name;
      // A route selected in the old group may not exist (or may mean
      // something different) in the new one - back out to "all routes".
      sel.route = null;
      saveSelection(currentSelection);
      setShareLink(buildShareLink(currentSelection));
      onSelect();
    });
    container.appendChild(btn);
  }
}

// Returns just the routes selected via the route tabs, or all of `routes`
// if nothing (valid) is selected - shared by renderBoard(),
// renderTrainingBoard() and renderMultiBoard() (6.22/6.23). `routeNames`
// scopes the check to the round/group currently being rendered, so a
// selection left over from a different round/group (different route names)
// safely falls back to "all" instead of silently filtering everything out.
// `sel` holds `.route` - `currentSelection` for watch/training, or one
// Multimode column entry.
// This tablet's own order of the routes/boulders (6.53), like the Speed lane
// swap a display preference that never touches the inference. `order` lists
// route names; routes it does not name keep their natural order after the
// listed ones. Stable, pure, returns the same array when there is no order.
function applyRouteOrder(items, nameOf, order) {
  if (!order?.length) return items;
  const rank = (item) => {
    const i = order.indexOf(nameOf(item));
    return i === -1 ? order.length : i;
  };
  return items
    .map((item, index) => ({ item, index }))
    .sort((a, b) => rank(a.item) - rank(b.item) || a.index - b.index)
    .map((x) => x.item);
}

function filterRoutesBySelection(routes, routeNames, sel) {
  const selected = (sel.route ?? []).filter((name) => routeNames.includes(name));
  return selected.length ? routes.filter((r) => selected.includes(r.name)) : routes;
}

// Dedicates this tablet to one or several routes/boulders instead of the
// full lanes grid (6.22) - e.g. one tablet per boulder, or one tablet
// covering two boulders when there aren't enough tablets for one each.
// `sel.route` is `null` ("all") or an array of route names, each toggled
// independently by tapping its tab - tapping "All routes" clears the
// selection outright. `routeNames` is whatever the currently visible
// group/round actually has, so switching group or round can't leave a
// stale selection on screen; `onSelect` re-renders whichever board is
// currently active (watch/training/Multimode all use different render
// functions/state); `prefix` is "Route"/"Lane"/"Boulder"
// (laneLabelPrefixFor()) so the tabs read the same as the lane headings
// they filter. `container`/`sel` parameterized for the same reason as
// renderGroupTabs() above (6.23).
// While true the route tabs of a Lead/Boulder board show ◀ ▶ arrows (6.53).
let routeOrderEditing = false;

function routeArrow(text, prefix, name, label, disabled, onClick) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "ghost tab-arrow";
  b.textContent = text;
  b.setAttribute("aria-label", `Move ${prefix} ${name} ${label}`);
  b.disabled = disabled;
  b.addEventListener("click", onClick);
  return b;
}

function renderOrderOnlyTabs(routeNames, prefix, container, onSelect, reorder) {
  const editing = routeOrderEditing;
  if (editing) {
    routeNames.forEach((name, index) => {
      const move = (delta) => {
        const names = [...routeNames];
        [names[index], names[index + delta]] = [names[index + delta], names[index]];
        reorder.onChange(names);
      };
      const chip = document.createElement("span");
      chip.className = "group-tab route-chip";
      chip.textContent = `${prefix} ${name}`;
      const wrap = document.createElement("span");
      wrap.className = "route-tab-wrap";
      wrap.append(routeArrow("◀", prefix, name, "left", index === 0, () => move(-1)), chip, routeArrow("▶", prefix, name, "right", index === routeNames.length - 1, () => move(1)));
      container.appendChild(wrap);
    });
  }
  const orderBtn = document.createElement("button");
  orderBtn.type = "button";
  orderBtn.className = `group-tab${editing ? " active" : ""}`;
  orderBtn.setAttribute("aria-pressed", String(editing));
  orderBtn.textContent = editing ? "✓ Done" : "⇄ Order";
  orderBtn.addEventListener("click", () => {
    routeOrderEditing = !routeOrderEditing;
    onSelect();
  });
  container.appendChild(orderBtn);
}

// `reorder` (optional, Lead/Boulder boards only): { onChange(namesInNewOrder) } -
// adds the "⇄ Order" button and, while it is on, the ◀ ▶ arrows around each tab.
// `orderOnly` (a Split View column of a shared session, where the host decides
// which routes show): no selection tabs, only the "⇄ Order" button and, while it
// is on, the routes with their ◀ ▶ arrows.
function renderRouteTabs(routeNames, prefix, container, sel, onSelect, reorder = null, orderOnly = false) {
  container.innerHTML = "";
  if (routeNames.length < 2) {
    container.hidden = true;
    return;
  }
  container.hidden = false;
  if (orderOnly) {
    renderOrderOnlyTabs(routeNames, prefix, container, onSelect, reorder);
    return;
  }
  const selected = (sel.route ?? []).filter((name) => routeNames.includes(name));

  const allBtn = document.createElement("button");
  allBtn.type = "button";
  allBtn.className = `group-tab${selected.length ? "" : " active"}`;
  allBtn.textContent = `All ${prefix.toLowerCase()}s`;
  allBtn.addEventListener("click", () => {
    if (!selected.length) return;
    sel.route = null;
    saveSelection(currentSelection);
    setShareLink(buildShareLink(currentSelection));
    onSelect();
  });
  container.appendChild(allBtn);

  const editing = !!reorder && routeOrderEditing;
  routeNames.forEach((name, index) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `group-tab${selected.includes(name) ? " active" : ""}`;
    btn.textContent = `${prefix} ${name}`;
    btn.addEventListener("click", () => {
      const next = selected.includes(name) ? selected.filter((n) => n !== name) : [...selected, name];
      sel.route = next.length ? next : null;
      saveSelection(currentSelection);
      setShareLink(buildShareLink(currentSelection));
      onSelect();
    });
    if (!editing) {
      container.appendChild(btn);
      return;
    }
    const move = (delta) => {
      const names = [...routeNames];
      [names[index], names[index + delta]] = [names[index + delta], names[index]];
      reorder.onChange(names);
    };
    const wrap = document.createElement("span");
    wrap.className = "route-tab-wrap";
    wrap.append(routeArrow("◀", prefix, name, "left", index === 0, () => move(-1)), btn, routeArrow("▶", prefix, name, "right", index === routeNames.length - 1, () => move(1)));
    container.appendChild(wrap);
  });

  if (reorder) {
    const orderBtn = document.createElement("button");
    orderBtn.type = "button";
    orderBtn.className = `group-tab${editing ? " active" : ""}`;
    orderBtn.setAttribute("aria-pressed", String(editing));
    orderBtn.textContent = editing ? "✓ Done" : "⇄ Order";
    orderBtn.addEventListener("click", () => {
      routeOrderEditing = !routeOrderEditing;
      onSelect();
    });
    container.appendChild(orderBtn);
  }
}

// Only Boulder final rounds get the World Series/Intervall toggle (6.17) -
// checked via format_identifier's "boulder_finals" prefix (both known final
// identifiers share it), not just discipline, so Qualification rounds never
// show it and stay on the single, already-verified "interval" reading.
function isBoulderFinalRound(round) {
  return round.discipline === "Boulder" && (round.format_identifier ?? "").startsWith("boulder_finals");
}

// `container` parameterized (6.23) same as renderGroupTabs()/renderRouteTabs()
// above - no `sel` needed here, the toggle is purely `localStorage`-based by
// `round.id` (6.17), already scoped to the right round regardless of mode.
function renderBoulderModeToggle(roundId, activeMode, container, onSelect) {
  container.innerHTML = "";
  container.hidden = false;
  const label = document.createElement("span");
  label.className = "share-label";
  label.textContent = "Boulder final format:";
  container.appendChild(label);
  const options = [
    { value: "interval", text: "Intervall" },
    { value: "world_series", text: "World Series" },
  ];
  for (const opt of options) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `group-tab${opt.value === activeMode ? " active" : ""}`;
    btn.textContent = opt.text;
    btn.addEventListener("click", () => {
      if (opt.value === activeMode) return;
      saveBoulderFinalMode(roundId, opt.value);
      onSelect();
    });
    container.appendChild(btn);
  }
}

function renderBoard(round) {
  el.roundTitle.textContent = `${round.category ?? ""} — ${round.round ?? ""} (${round.discipline ?? ""})`.trim();
  el.lanes.innerHTML = "";
  el.swapRow.hidden = true; // only the Speed branches below re-show it
  el.groupTabs.hidden = true; // only the multi-group branch below re-shows it
  el.routeTabs.hidden = true; // only the per-group branch below re-shows it
  el.boulderModeRow.hidden = true; // only the Boulder-final branch below re-shows it

  if (round.speed_elimination_stages?.length) {
    renderSpeedElimination(round);
    return;
  }

  const laneLabelPrefix = laneLabelPrefixFor(round);
  const routeGroups = collectRouteGroups(round);

  if (!routeGroups.length) {
    const empty = document.createElement("div");
    empty.className = "lane-finished";
    empty.textContent = "No route data for this round.";
    el.lanes.appendChild(empty);
    return;
  }

  const groupNames = routeGroups.map((g) => g.groupName).filter(Boolean);
  if (groupNames.length >= 2) {
    // Showing every group's lanes at once doesn't fit a tablet screen well
    // (e.g. 2 groups x 5 boulders = 10 lanes) - default to one group at a
    // time, switchable via tabs, and rememberable via the share link/URL.
    if (!currentSelection.group || !groupNames.includes(currentSelection.group)) {
      currentSelection.group = groupNames[0];
    }
    renderGroupTabs(groupNames, el.groupTabs, currentSelection, () => {
      if (lastRoundData) renderBoard(lastRoundData);
    });
  }

  let boulderFinalMode = "interval";
  if (isBoulderFinalRound(round)) {
    boulderFinalMode = loadBoulderFinalMode(round.id);
    renderBoulderModeToggle(round.id, boulderFinalMode, el.boulderModeRow, () => {
      if (lastRoundData) renderBoard(lastRoundData);
    });
  }

  for (const group of routeGroups) {
    if (groupNames.length >= 2 && group.groupName !== currentSelection.group) continue;

    // This tablet's own order (6.53) - Lead/Boulder only, Speed has the lane swap
    const orderable = round.discipline !== "Speed";
    const orderedRoutes = orderable ? applyRouteOrder(group.routes, (r) => r.name, currentSelection.order) : group.routes;
    const routeNames = orderedRoutes.map((r) => r.name);
    renderRouteTabs(
      routeNames,
      laneLabelPrefix,
      el.routeTabs,
      currentSelection,
      () => {
        if (lastRoundData) renderBoard(lastRoundData);
      },
      orderable
        ? {
            onChange: (names) => {
              // keep the order of routes this group does not show (other group/course)
              const natural = group.routes.map((r) => r.name);
              const rest = (currentSelection.order ?? []).filter((n) => !names.includes(n));
              currentSelection.order = !rest.length && names.every((n, i) => n === natural[i]) ? null : [...names, ...rest];
              saveSelection(currentSelection);
              setShareLink(buildShareLink(currentSelection));
              if (lastRoundData) renderBoard(lastRoundData);
            },
          }
        : null
    );
    const routesToShow = applyRouteOrder(filterRoutesBySelection(orderedRoutes, routeNames, currentSelection), (r) => r.name, orderable ? currentSelection.order : null);
    const nextRoutes = nextCategoryRoutesFor(routesToShow.length);

    const grid = document.createElement("div");
    grid.className = routesToShow.length === 1 ? "lanes-grid lanes-grid--single" : "lanes-grid";
    const lanes = routesToShow.map((route, i) => ({ route, previewRoute: nextRoutes?.[i] }));
    // Swap applies to Speed qualification only here (Lead/Boulder keep their
    // natural order); elimination goes through renderSpeedStage() instead.
    const speedPair = round.discipline === "Speed" && lanes.length >= 2;
    for (const { route, previewRoute } of speedPair ? orderLanesForDisplay(lanes) : lanes) {
      grid.appendChild(buildLane(round, route, laneLabelPrefix, boulderFinalMode, previewRoute));
    }
    el.lanes.appendChild(grid);
    if (speedPair) showSwapButton();
  }
}

// Only activates the "next category" preview (6.42, withNextCategoryPreview())
// when the currently-visible lane count for THIS round exactly matches the
// next round's own (default group's) lane count - no partial/guessed lane
// matching. Returns null (feature off for this render) whenever
// nextRoundPreview isn't set or the counts don't match.
function nextCategoryRoutesFor(visibleRouteCount) {
  if (!nextRoundPreview) return null;
  const nextRoutes = collectRouteGroups(nextRoundPreview)[0]?.routes ?? [];
  return nextRoutes.length === visibleRouteCount ? nextRoutes : null;
}

// Multimode (6.23): one `.multi-block` per column, each independently
// group-/route-filterable via its own dynamically-created tabs/toggle
// (using the same containerized renderGroupTabs()/renderRouteTabs()/
// renderBoulderModeToggle()/filterRoutesBySelection() renderBoard() uses,
// just with `entries[i]` instead of `currentSelection` as the `sel` and a
// per-block container instead of the singleton `el.groupTabs`/`el.routeTabs`/
// `el.boulderModeRow`). `results[i]` is either `{ round }` or `{ error }` -
// see pollOneMultiColumn() - a column that failed to load gets its own
// small error message instead of blanking the whole board.
function renderMultiBoard(entries, results) {
  // One column reads like a normal board (its round's name); several are "Split View".
  const only = entries.length === 1 && results[0]?.round;
  el.roundTitle.textContent = only ? `${only.category ?? ""} — ${only.round ?? ""} (${only.discipline ?? ""})`.trim() : "Split View";
  el.lanes.innerHTML = "";
  el.swapRow.hidden = true; // Split View is Lead/Boulder only (no Speed lanes to swap)
  el.groupTabs.hidden = true;
  el.routeTabs.hidden = true;
  el.boulderModeRow.hidden = true;

  // All columns side by side, wrapping onto further rows only once the
  // screen is too narrow to fit them - the whole point of Multimode is
  // seeing every category at once on a big enough display (6.23). Each
  // column keeps its own internal .lanes-grid for its lane cards, so a
  // narrow column still wraps its own boulders/routes sanely.
  const columnsGrid = document.createElement("div");
  columnsGrid.className = "multi-columns";
  el.lanes.appendChild(columnsGrid);

  entries.forEach((entry, i) => {
    const result = results[i];
    const block = document.createElement("section");
    block.className = "multi-block";
    columnsGrid.appendChild(block);

    if (result.error) {
      const heading = document.createElement("div");
      heading.className = "group-heading";
      heading.textContent = "Column " + (i + 1);
      block.appendChild(heading);
      const err = document.createElement("div");
      err.className = "lane-finished";
      err.textContent = result.error;
      block.appendChild(err);
      return;
    }

    if (result.empty) {
      const heading = document.createElement("div");
      heading.className = "group-heading";
      heading.textContent = "Column " + (i + 1);
      block.appendChild(heading);
      const placeholder = document.createElement("div");
      placeholder.className = "lane-finished";
      placeholder.textContent = "Round finished";
      block.appendChild(placeholder);
      return;
    }

    const round = result.round;
    const heading = document.createElement("div");
    heading.className = "group-heading";
    heading.textContent = `${round.category ?? ""} — ${round.round ?? ""} (${round.discipline ?? ""})`.trim();
    block.appendChild(heading);

    // Starts hidden, same as the singleton el.groupTabs does in renderBoard()
    // - renderGroupTabs() only re-shows it for rounds with 2+ starting
    // groups, so a round without groups needs this default or the empty
    // container is left visible (and still takes up its CSS margin) with
    // no content and no way to hide itself.
    const groupTabsEl = document.createElement("div");
    groupTabsEl.className = "group-tabs";
    groupTabsEl.hidden = true;
    block.appendChild(groupTabsEl);

    // Starts hidden too, same reasoning as groupTabsEl above - a round with
    // no route data (routeGroups.length === 0 below) returns before ever
    // calling renderRouteTabs(), which is what would otherwise clear this.
    const routeTabsEl = document.createElement("div");
    routeTabsEl.className = "group-tabs";
    routeTabsEl.hidden = true;
    block.appendChild(routeTabsEl);

    const modeRowEl = document.createElement("div");
    modeRowEl.className = "share-row";
    modeRowEl.hidden = true;
    block.appendChild(modeRowEl);

    const rerender = () => {
      if (lastMultiResults) renderMultiBoard(entries, lastMultiResults);
    };

    const laneLabelPrefix = laneLabelPrefixFor(round);
    const routeGroups = collectRouteGroups(round);

    if (!routeGroups.length) {
      const empty = document.createElement("div");
      empty.className = "lane-finished";
      empty.textContent = "No route data for this round.";
      block.appendChild(empty);
      return;
    }

    const groupNames = routeGroups.map((g) => g.groupName).filter(Boolean);
    if (groupNames.length >= 2) {
      if (!entry.group || !groupNames.includes(entry.group)) entry.group = groupNames[0];
      renderGroupTabs(groupNames, groupTabsEl, entry, rerender);
      // In a Split View session the host's plan decides each column's group
      // and routes (6.46) - tablets must not keep a local override that the
      // next plan update would silently throw away.
      if (currentSelection.sessionId) groupTabsEl.hidden = true;
    }

    let boulderFinalMode = "interval";
    if (isBoulderFinalRound(round)) {
      boulderFinalMode = loadBoulderFinalMode(round.id);
      renderBoulderModeToggle(round.id, boulderFinalMode, modeRowEl, rerender);
    }

    for (const group of routeGroups) {
      if (groupNames.length >= 2 && group.groupName !== entry.group) continue;

      // This tablet's own route order of the column (6.53). In a shared session the
      // host decides which routes show (no selection tabs), the order stays ours.
      const inSession = !!currentSelection.sessionId;
      const orderedRoutes = applyRouteOrder(group.routes, (r) => r.name, entry.order);
      const routeNames = orderedRoutes.map((r) => r.name);
      const routesToShow = applyRouteOrder(filterRoutesBySelection(orderedRoutes, routeNames, entry), (r) => r.name, entry.order);
      const tabNames = inSession ? routesToShow.map((r) => r.name) : routeNames;
      renderRouteTabs(
        tabNames,
        laneLabelPrefix,
        routeTabsEl,
        entry,
        rerender,
        {
          onChange: (names) => {
            const natural = group.routes.map((r) => r.name).filter((n) => names.includes(n));
            const rest = (entry.order ?? []).filter((n) => !names.includes(n));
            entry.order = !rest.length && names.every((n, k) => n === natural[k]) ? null : [...names, ...rest];
            currentSelection.colOrder = Array.from({ length: entries.length }, (_, k) => (k === i ? entry.order : currentSelection.colOrder?.[k] ?? null));
            if (!currentSelection.colOrder.some(Boolean)) currentSelection.colOrder = null;
            saveSelection(currentSelection);
            setShareLink(buildShareLink(currentSelection));
            rerender();
          },
        },
        inSession
      );

      const grid = document.createElement("div");
      grid.className = routesToShow.length === 1 ? "lanes-grid lanes-grid--single" : "lanes-grid";
      for (const route of routesToShow) {
        grid.appendChild(buildLane(round, route, laneLabelPrefix, boulderFinalMode));
      }
      block.appendChild(grid);
    }

    // Filled in asynchronously by updateMultiNextLabels() below, same
    // "don't block the render on a network round-trip" split as the
    // single-round "Next up" strip (updateNextInSequence(), 6.19) - a
    // column's next round doesn't change tick to tick, so this is a
    // one-off lookup, not part of the 3s poll payload.
    if (entry.sequenceIndex < entry.sequence.length - 1) {
      const next = document.createElement("div");
      next.className = "next-in-sequence";
      next.dataset.columnIndex = i;
      next.hidden = true;
      const label = document.createElement("span");
      next.appendChild(label);
      // Per-column manual backup, same reasoning and mechanism as the
      // single-Sequence-mode "Skip to next" button (6.32) - a column stuck
      // on a round that never resolves as finished previously had no way
      // forward short of leaving the board entirely, unlike normal
      // Sequence mode. Advances only THIS column's own sequenceIndex, then
      // re-polls everything - the other columns are completely unaffected,
      // same independence every other per-column mechanism here already
      // has.
      const skipBtn = document.createElement("button");
      skipBtn.type = "button";
      skipBtn.className = "ghost";
      skipBtn.textContent = "Skip to next →";
      skipBtn.addEventListener("click", async () => {
        skipBtn.disabled = true;
        entry.sequenceIndex++;
        try {
          await pollCurrent();
        } finally {
          skipBtn.disabled = false;
        }
      });
      // Not in a shared session: it would only move this tablet (6.46).
      if (!currentSelection.sessionId) next.appendChild(skipBtn);
      block.appendChild(next);
    }
  });

  updateMultiNextLabels(entries);
}

// Per-column "Next: …" line (6.23), mirroring updateNextInSequence()'s
// single-strip version for normal Sequence mode - each column's own next
// queued round, fetched and cached the same way (getRoundLabel(), keyed by
// host+roundId - a round's category/round name never changes within a
// session). `myToken` reuses the shared pollToken staleness guard so a
// slower-resolving lookup from an earlier tick can't land after a newer
// tick already moved that column on to a different round.
async function updateMultiNextLabels(entries) {
  const myToken = pollToken;
  await Promise.all(
    entries.map(async (entry, i) => {
      if (entry.sequenceIndex >= entry.sequence.length - 1) return;
      const next = entry.sequence[entry.sequenceIndex + 1];
      const label = (await getRoundLabel(currentSelection.host, next.id)) ?? "…";
      if (myToken !== pollToken) return; // superseded while fetching labels
      const el2 = document.querySelector(`.next-in-sequence[data-column-index="${i}"]`);
      if (!el2) return; // column re-rendered (e.g. a tab click) before this resolved
      el2.hidden = false;
      // Written into the inner <span>, not el2 itself - el2 also holds the
      // "Skip to next" button now, and overwriting el2's own innerHTML
      // would wipe that button out on every label refresh.
      const labelEl = el2.querySelector("span");
      labelEl.innerHTML = "";
      labelEl.appendChild(document.createTextNode("Next: "));
      const strong = document.createElement("strong");
      strong.textContent = label;
      labelEl.appendChild(strong);
    })
  );
}

// A paired sequence entry's lockstep view (6.12): like renderBoard(), but
// forced to a specific stage (via a pre-computed stageHeatsRemaining()
// result) instead of letting the round's own data decide which stage is
// "current" - that's the whole point of the lockstep, so this deliberately
// does NOT call renderSpeedElimination()/computeSpeedElimination().
function renderPairedBoard(round, stageResult) {
  el.roundTitle.textContent = `${round.category ?? ""} — ${round.round ?? ""} (${round.discipline ?? ""})`.trim();
  el.lanes.innerHTML = "";
  el.swapRow.hidden = true; // renderSpeedStage() re-shows it
  el.groupTabs.hidden = true;
  el.routeTabs.hidden = true;
  el.boulderModeRow.hidden = true; // not reachable for Boulder (Speed-only view), but a stale toggle from a previous Boulder-final board must not linger here either

  if (!stageResult.heats.length) {
    const empty = document.createElement("div");
    empty.className = "lane-finished";
    empty.textContent = "Waiting for the next stage…";
    el.lanes.appendChild(empty);
    return;
  }
  renderSpeedStage(round, stageResult);
}

// --- Training mode -------------------------------------------------------
//
// A Speed training session has no live results.info data to poll (it isn't
// a real scored round). Its start order matches a real round's though (e.g.
// the qualification round), so this mode reuses that round's roster/order
// and drives the position manually instead of from ascent status. The
// position is kept on the server (not just localStorage) so a second device
// - e.g. a phone - can also drive it while the wall tablet just displays
// (see the /api/training endpoint and ARCHITECTURE.md 6.11).

async function startTrainingSession(selection) {
  if (!selection.control) {
    setShareLink(buildShareLink(selection));
    el.controlShareRow.hidden = isKioskView();
    setControlLink(buildShareLink({ ...selection, control: true }));
    el.trainingControls.hidden = false;
  }

  const statusEl = selection.control ? el.controllerStatus : el.statusLine;
  try {
    trainingRoundData = await fetchRoundJson(selection.host, selection.roundId);
  } catch (err) {
    statusEl.textContent = describeConnectionError(err);
    statusEl.classList.add("stale");
    return;
  }

  await pollTrainingIndex();
  trainingPollTimer = setInterval(pollTrainingIndex, 1000);
}

// Same staleness guard as `pollToken` above, for training's independent
// 1s poll loop - a manual Next/Back tap (trainingStep) and the automatic
// 1s tick (pollTrainingIndex) can otherwise land out of order (a slow GET
// resolving after a POST that started later), briefly showing the wrong
// athlete until the next tick corrects it. Whichever call started LAST
// wins, regardless of which resolves first.
let trainingPollToken = 0;

async function pollTrainingIndex() {
  const myToken = ++trainingPollToken;
  const isController = currentSelection.control;
  const statusEl = isController ? el.controllerStatus : el.statusLine;
  try {
    const res = await fetch(`/api/training/${currentSelection.host}/${currentSelection.roundId}`);
    const data = await res.json();
    if (!res.ok) {
      const err = new Error(data.error || `Error ${res.status}`);
      err.status = res.status;
      throw err;
    }
    if (myToken !== trainingPollToken) return;
    trainingIndex = data.index ?? 0;
    if (isController) renderController(trainingRoundData, trainingIndex);
    else renderTrainingBoard(trainingRoundData, trainingIndex);
    statusEl.textContent = `Updated ${new Date().toLocaleTimeString("en-GB")}`;
    statusEl.classList.remove("stale");
  } catch (err) {
    if (myToken !== trainingPollToken) return;
    statusEl.textContent = describeConnectionError(err);
    statusEl.classList.add("stale");
  }
}

// Disabled for the duration of the request - both the "Back"/"Next" pair
// this device actually shows AND the other device's pair, harmlessly, since
// exactly one pair is ever visible per device. Without this, a double-tap
// under time pressure (plausible exactly because there's no other feedback
// that the first tap registered) fires trainingStep() twice before the
// first request's response comes back, silently advancing the roster by 2
// instead of 1.
const trainingStepButtons = [el.trainingBack, el.trainingNext, el.controlBack, el.controlNext];

// A REAL bug, reported live and reproduced: reusing `trainingPollToken` here
// (as an earlier version of this double-tap guard did) permanently hung the
// Back/Next buttons under fast repeated tapping. `trainingPollToken` is also
// bumped by every 1s `pollTrainingIndex()` tick, completely independent of
// whether a trainingStep() POST happens to be in flight - so a slow POST
// (or just unlucky timing against the 1s interval) could have the passive
// poll's own next tick bump the counter out from under it. When the POST
// then resolved, `myToken !== trainingPollToken` was true, so the old
// `finally` block's `if (myToken === trainingPollToken)` guard skipped
// re-enabling the buttons - and nothing else ever re-enabled them, since
// pollTrainingIndex() only ever touches the board/status text, never
// `trainingStepButtons`. Reproduced live by delaying the POST past the next
// 1s tick: both buttons stayed disabled forever, surviving even a
// successful follow-up click (which the disabled button simply swallowed).
//
// Fixed by giving the button guard its OWN state, `trainingStepPending`,
// completely decoupled from `trainingPollToken` (which stays exactly as it
// was for pollTrainingIndex()'s own unrelated tick-ordering, below) - the
// buttons themselves already prevent a real overlapping trainingStep() call
// (a click can't reach a disabled button), so nothing else needs to bump or
// check this flag, and `finally` always clears it unconditionally. Whether
// to still *apply* a resolved step's result is a separate question, decided
// by capturing `currentSelection` at the start and comparing by reference:
// `startWatching()` always assigns a brand new object to `currentSelection`
// on every mode switch, so this reference check is naturally already true
// exactly when this training session is still the active one - no extra
// bookkeeping needed, and no more collision with the passive poll's own
// counter.
let trainingStepPending = false;

async function trainingStep(delta) {
  // The two Back/Next buttons are shared with the session training
  // controller (6.47), which has its own, host-protected write path.
  if (sessionController) return sessionControllerAction({ delta });
  if (trainingStepPending) return; // belt-and-braces - the disabled buttons already prevent this
  trainingStepPending = true;
  const mySelection = currentSelection;
  const statusEl = currentSelection.control ? el.controllerStatus : el.statusLine;
  for (const btn of trainingStepButtons) btn.disabled = true;
  try {
    const res = await fetch(`/api/training/${currentSelection.host}/${currentSelection.roundId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ delta }),
    });
    const data = await res.json();
    if (!res.ok) {
      const err = new Error(data.error || `Error ${res.status}`);
      err.status = res.status;
      throw err;
    }
    if (currentSelection !== mySelection) return; // left this training session while the request was in flight
    trainingIndex = data.index ?? trainingIndex;
    if (currentSelection.control) renderController(trainingRoundData, trainingIndex);
    else renderTrainingBoard(trainingRoundData, trainingIndex);
  } catch (err) {
    if (currentSelection !== mySelection) return;
    statusEl.textContent = describeConnectionError(err);
    statusEl.classList.add("stale");
  } finally {
    trainingStepPending = false;
    for (const btn of trainingStepButtons) btn.disabled = false;
  }
}

function renderTrainingBoard(round, index) {
  el.roundTitle.textContent = `${round.category ?? ""} — ${round.round ?? ""} (${round.discipline ?? ""}) — Training`.trim();
  el.lanes.innerHTML = "";
  el.swapRow.hidden = true; // re-shown below once 2+ lanes are visible
  el.groupTabs.hidden = true;
  el.boulderModeRow.hidden = true; // Training is Speed-only, but a stale Boulder-final toggle from a previously-viewed Boulder round must not linger here

  const routes = collectRouteGroups(round).flatMap((g) => g.routes);
  if (!routes.length) {
    el.routeTabs.hidden = true;
    const empty = document.createElement("div");
    empty.className = "lane-finished";
    empty.textContent = "No route data for this round.";
    el.lanes.appendChild(empty);
    return;
  }

  // A round whose startlist isn't published yet has nobody to train on -
  // "Round finished" on every lane (what an empty list would render as) would
  // read as if the training were over (6.47).
  if (trainingRosterLength(round) === 0) {
    el.routeTabs.hidden = true;
    const empty = document.createElement("div");
    empty.className = "lane-finished";
    empty.textContent = "No startlist yet - this training can start once the startlist is published.";
    el.lanes.appendChild(empty);
    return;
  }

  const routeNames = routes.map((r) => r.name);
  const laneLabelPrefix = laneLabelPrefixFor(round);
  renderRouteTabs(routeNames, laneLabelPrefix, el.routeTabs, currentSelection, () =>
    renderTrainingBoard(trainingRoundData, trainingIndex)
  );
  const routesToShow = filterRoutesBySelection(routes, routeNames, currentSelection);

  const grid = document.createElement("div");
  grid.className = routesToShow.length === 1 ? "lanes-grid lanes-grid--single" : "lanes-grid";
  for (const route of orderLanesForDisplay(routesToShow)) {
    grid.appendChild(buildTrainingLane(route, orderedAthletesForRoute(round, route), index, laneLabelPrefix));
  }
  el.lanes.appendChild(grid);
  if (routesToShow.length >= 2) showSwapButton();
}

// The controller device's view is deliberately minimal (just names + two
// big buttons) rather than the full board - a phone screen doesn't have
// room for several lane cards, and the person holding it just needs to
// know who's up and to be able to tap Next/Back with confidence.
function renderController(round, index) {
  el.controllerTitle.textContent = `${round.category ?? ""} — ${round.round ?? ""} — Training`.trim();
  el.controllerLanes.innerHTML = "";

  const routes = collectRouteGroups(round).flatMap((g) => g.routes);
  const laneLabelPrefix = laneLabelPrefixFor(round);
  for (const route of routes) {
    const ordered = orderedAthletesForRoute(round, route);
    const atWall = ordered[index] ?? null;

    const laneEl = document.createElement("div");
    laneEl.className = "controller-lane";
    const name = document.createElement("span");
    name.className = "lane-name";
    name.textContent = `${laneLabelPrefix} ${route.name}`;
    const athlete = document.createElement("span");
    athlete.className = "lane-athlete";
    athlete.textContent = atWall ? athleteLine(atWall) : index >= ordered.length ? "Finished" : "—";
    laneEl.appendChild(name);
    laneEl.appendChild(athlete);
    el.controllerLanes.appendChild(laneEl);
  }
}

el.trainingBack.addEventListener("click", () => trainingStep(-1));
el.trainingNext.addEventListener("click", () => trainingStep(1));
el.controlBack.addEventListener("click", () => trainingStep(-1));
el.controlNext.addEventListener("click", () => trainingStep(1));

el.loadEvent.addEventListener("click", loadEvent);
el.eventId.addEventListener("keydown", (e) => {
  if (e.key === "Enter") loadEvent();
});

for (const btn of el.modeTabs.querySelectorAll(".mode-tab")) {
  // Clears any error left over from the mode being switched away from (e.g.
  // "Add at least one round to the sequence.") - setMode() itself can't do
  // this unconditionally, since populateRounds() also calls it internally
  // right after setting its own "This event has no categories/rounds."
  // error, which that call must NOT wipe out again.
  btn.addEventListener("click", () => {
    showError("");
    setMode(btn.dataset.mode);
  });
}
setMode("single");

// Impressum email (§ 5 TMG): assembled here rather than written directly
// into the HTML so it doesn't sit in the page source as a plain scrapable
// string - joined back into a normal mailto: link at load time, so it's
// fully functional and accessible for an actual visitor, just not for a
// naive static scraper.
(function renderImpressumEmail() {
  const link = document.getElementById("impressumEmail");
  if (!link) return;
  const address = "info" + "@" + ["comptools", "cloud"].join(".");
  link.href = `mailto:${address}`;
  link.textContent = address;
})();

// --- Shared sessions (6.46) ---------------------------------------------------
//
// A host publishes ONE plan (a sequence of rounds, or the columns of a Split
// View) to the server; every tablet that opens `?s=<id>` follows it and picks
// up changes within a few seconds. Everything the board does with a plan is
// unchanged - a session simply supplies the same `sequence`/`entries` a URL
// would, and a plan update re-enters the normal poll path (see
// applySessionPlan()). The plan logic that must agree between server and
// browser (validation, "who is affected by this change") lives in
// session-plan.js; the server side in sessions.js.
const SESSION_POLL_MS = 5000;
const HOST_CREDS_KEY = "callzone-host-sessions"; // { [sessionId]: { hostKey, record } }
const ACTIVE_HOST_KEY = "callzone-active-host-session";
const sessionCacheKey = (id) => `callzone-session-${id}`;
// Anonymous, per page load (deliberately not persisted): the server only uses
// it to count how many tablets are online and what they are showing.
const sessionClientId = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, "0")).join("");

let sessionTimer = null;
let sessionPollToken = 0;
let sessionRestoring = false;

function lsGet(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}
function lsSet(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage unavailable (private mode/quota) - everything still works, just without the offline cache
  }
}
function lsRemove(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    // see lsSet
  }
}

// Never throws on an HTTP error status (callers branch on `status`); a
// network failure does throw, which callers treat as "offline".
async function sessionApi(method, path, { body, hostKey } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (hostKey) headers.Authorization = `Bearer ${hostKey}`;
  const res = await fetch(`/api/session${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    // non-JSON body (proxy error page) - status alone is what callers use then
  }
  return { status: res.status, data };
}

function sessionUrl(id) {
  const url = new URL(location.pathname, location.origin);
  url.searchParams.set("s", id);
  return url.toString();
}

function cacheSessionPlan(id, plan, version) {
  lsSet(sessionCacheKey(id), { plan, version });
}

// ---- tablet side: follow a session ------------------------------------------

// The selection object the rest of the app already understands, built from a
// plan. `local` carries this tablet's own preferences (watch sessions only).
function selectionFromPlan(plan, sessionId, version, local = {}) {
  return {
    kind: "watch",
    host: plan.host,
    eventId: plan.eventId,
    sessionId,
    sessionVersion: version,
    sessionPlan: plan,
    // technical incidents of the session (6.48) - updated by pollSession()
    sessionTi: local.sessionTi ?? [],
    sessionTiVersion: local.sessionTiVersion ?? 0,
    group: local.group ?? null,
    route: local.route ?? null,
    swap: !!local.swap,
    order: local.order ?? null,
    colOrder: local.colOrder ?? null,
    sequence: plan.sequence.map((entry) => ({ ...entry })),
    showNextPreview: plan.showNextPreview !== false,
  };
}

// `local` is what readUrlSelection()/loadSelection() produced:
// { kind: "session", sessionId, route, group, swap }.
async function joinSession(local) {
  const id = local.sessionId;
  showError("");
  let fresh = null;
  let reachable = true;
  try {
    const r = await sessionApi("GET", `/${encodeURIComponent(id)}?c=${sessionClientId}`);
    if (r.status === 200 && r.data?.plan) fresh = r.data;
    else if (r.status !== 404) reachable = false;
  } catch {
    reachable = false;
  }
  // The server may have forgotten the session (restart) or be unreachable:
  // a tablet that has seen this session before keeps showing its last plan.
  const cached = lsGet(sessionCacheKey(id));
  // (A plan cached by an older version of the app with another shape is not usable.)
  const source = fresh ?? (cached?.plan?.kind === "watch" && Array.isArray(cached.plan.sequence) ? cached : null);
  if (!source) {
    showError(
      reachable
        ? `Session ${id} was not found - the link may be wrong, or the session ended (it ends when the server restarts).`
        : `Couldn't reach the server to open session ${id}.`
    );
    return;
  }
  if (fresh) cacheSessionPlan(id, fresh.plan, fresh.version);
  sessionConnection = fresh ? "ok" : reachable ? "lost" : "offline";
  startWatching(
    selectionFromPlan(source.plan, id, source.version, {
      ...local,
      sessionTi: fresh?.ti,
      sessionTiVersion: fresh?.tiVersion,
    })
  );
  // Fill the setup screen in the background so "switch round" works later,
  // same as a bookmarked normal link does - but never reload an event the
  // setup screen already has: that would wipe a host's unapplied edits (the
  // builders are reset on every load).
  el.host.value = source.plan.host;
  el.eventId.value = source.plan.eventId;
  if (!loadedEvent || loadedEvent.host !== source.plan.host || loadedEvent.eventId !== source.plan.eventId) loadEvent();
}

function startSessionPolling() {
  sessionTimer = setInterval(pollSession, SESSION_POLL_MS);
  pollSession();
}
function stopSessionPolling() {
  clearInterval(sessionTimer);
  sessionTimer = null;
  sessionPollToken++;
}

function setSessionConnection(next) {
  if (sessionConnection === next) return;
  sessionConnection = next;
  if (currentSelection) updateHostLabel(currentSelection.host);
}

// What this tablet reports to the server so the host can see how many
// tablets a change would affect: the key of the entry it is on (per column
// in a Split View).
function currentSessionKeys(sel) {
  const key = SessionPlan.entryKey(sel.sequence[sequenceIndex]);
  return key ? [key] : [];
}

async function pollSession() {
  const sel = currentSelection;
  if (!sel?.sessionId) return;
  const myToken = ++sessionPollToken;
  let r;
  try {
    const keys = encodeURIComponent(currentSessionKeys(sel).join(","));
    r = await sessionApi(
      "GET",
      `/${encodeURIComponent(sel.sessionId)}?v=${sel.sessionVersion}&tv=${sel.sessionTiVersion}&c=${sessionClientId}&k=${keys}`
    );
  } catch {
    if (myToken === sessionPollToken && currentSelection === sel) setSessionConnection("offline");
    return;
  }
  // Left the session (or moved to another selection) while this was in flight.
  if (myToken !== sessionPollToken || currentSelection !== sel) return;
  if (r.status === 404) {
    setSessionConnection("lost");
    restoreSessionFromBoard(sel);
    return;
  }
  if (r.status !== 200 || !r.data) {
    setSessionConnection("offline");
    return;
  }
  setSessionConnection("ok");
  // Technical incidents (6.48) change independently of the plan: take them
  // over and redraw straight away (the next 3 s tick would be late for a
  // wall display).
  if (Array.isArray(r.data.ti) && r.data.tiVersion !== sel.sessionTiVersion) {
    sel.sessionTi = r.data.ti;
    sel.sessionTiVersion = r.data.tiVersion;
    pollToken++;
    pollCurrent();
  }
  if (r.data.unchanged || !r.data.plan || r.data.version <= sel.sessionVersion) return;
  applySessionPlan(sel, r.data.plan, r.data.version);
}

// A new plan arrives. Every tablet keeps following ITS OWN current entry by
// key - reordering or adding entries never moves a tablet; only a removed or
// replaced current entry makes it fall back to the first unfinished entry of
// the new plan (exactly what a freshly opened tablet would show).
function applySessionPlan(sel, plan, version) {
  if (JSON.stringify(plan) === JSON.stringify(sel.sessionPlan)) {
    // Same content (e.g. the host restored the session after a restart) -
    // just adopt the version number, no re-render.
    sel.sessionVersion = version;
    cacheSessionPlan(sel.sessionId, plan, version);
    return;
  }
  if (plan.host !== sel.host || plan.eventId !== sel.eventId) {
    // A different event: restart cleanly, like opening the link again.
    cacheSessionPlan(sel.sessionId, plan, version);
    startWatching(selectionFromPlan(plan, sel.sessionId, version, sel));
    return;
  }

  const oldKey = SessionPlan.entryKey(sel.sequence[sequenceIndex]);
  sel.sequence = plan.sequence.map((entry) => ({ ...entry }));
  sel.showNextPreview = plan.showNextPreview !== false;
  const found = SessionPlan.relocateIndex(oldKey, sel.sequence);
  sequenceIndex = found >= 0 ? found : 0;
  if (found >= 0 && pairedState) pairedState.entryIndex = found;
  else pairedState = null;
  // A split view stays on screen with each column's progress when the host
  // only changed its filters (same key = same rounds per column); the
  // filters are the plan's, so take the new ones over.
  if (found >= 0 && splitState && splitState.key === oldKey && sel.sequence[found].type === "split") {
    splitState.entryIndex = found;
    sel.sequence[found].columns.forEach((column, i) => {
      if (splitState.entries[i]) {
        splitState.entries[i].group = column.group ?? null;
        splitState.entries[i].route = column.route ?? null;
      }
    });
  } else {
    splitState = null;
  }
  if (found < 0) lastRoundData = null;
  // The previewed "next category" may have changed with the order.
  nextRoundPreview = null;
  nextRoundPreviewKey = null;
  // Invalidate whatever poll is in flight (it captured the old sequence)
  // and show the new plan right away instead of at the next 3 s tick.
  pollToken++;
  pollCurrent();
  sel.sessionVersion = version;
  sel.sessionPlan = plan;
  cacheSessionPlan(sel.sessionId, plan, version);
}

// A host device that is itself showing the session notices the server forgot
// it and brings it back under the same id (needs SESSION_SECRET on the
// server - otherwise the server answers 403 and the session simply ends).
async function restoreSessionFromBoard(sel) {
  if (sessionRestoring) return;
  const creds = (lsGet(HOST_CREDS_KEY) ?? {})[sel.sessionId];
  if (!creds) return; // plain viewers just keep showing the last plan
  sessionRestoring = true;
  try {
    const r = await sessionApi("POST", "", {
      body: { id: sel.sessionId, record: creds.record, hostKey: creds.hostKey, plan: sel.sessionPlan, version: sel.sessionVersion },
    });
    if ((r.status === 200 || r.status === 201) && r.data?.plan && currentSelection === sel) {
      if (r.data.version > sel.sessionVersion) applySessionPlan(sel, r.data.plan, r.data.version);
      setSessionConnection("ok");
    }
  } catch {
    // still unreachable - the next poll tries again
  } finally {
    sessionRestoring = false;
  }
}

// ---- host side: setup-screen panel ------------------------------------------

function loadHostCreds() {
  return lsGet(HOST_CREDS_KEY) ?? {};
}
function saveHostCreds(id, creds) {
  const all = loadHostCreds();
  all[id] = creds;
  lsSet(HOST_CREDS_KEY, all);
  lsSet(ACTIVE_HOST_KEY, id);
}
function forgetHostCreds(id) {
  const all = loadHostCreds();
  delete all[id];
  lsSet(HOST_CREDS_KEY, all);
  lsRemove(ACTIVE_HOST_KEY);
}

function setSessionMsg(text, isError = false) {
  el.sessionMsg.textContent = text;
  el.sessionMsg.classList.toggle("session-msg--error", !!text && isError);
  el.sessionMsg.hidden = !text;
}

function knownHostNames() {
  return [...el.host.options].map((o) => o.value);
}

// The plan the setup screen currently describes - { plan } (validated and
// normalized, so two equal plans serialize identically) or { error }.
function planFromSetup() {
  if (!loadedEvent) return { error: "Load an event first." };
  const { host, eventId } = loadedEvent;
  // A shared session is always a Sequence (6.50): the Single round, Training
  // and Split View tabs are for one device and never feed a session, so the
  // plan can't depend on which tab happens to be open.
  if (currentMode !== "sequence") return { error: "Shared sessions are created and edited in Sequence mode (Advanced)." };
  if (!sequenceBuilder.length) return { error: "Add at least one round to the sequence." };
  const raw = {
    kind: "watch",
    host,
    eventId,
    sequence: sequenceBuilder.map(sequenceItemToEntry),
    showNextPreview: el.showNextPreview.checked,
  };
  try {
    return { plan: SessionPlan.validatePlan(raw, knownHostNames()) };
  } catch (err) {
    return { error: err.message };
  }
}

function updateSessionDirty() {
  if (!hostSession?.plan || !hostEditorBound) {
    el.sessionDirty.hidden = true;
    return;
  }
  const built = planFromSetup();
  el.sessionDirty.hidden = !built.plan || JSON.stringify(built.plan) === JSON.stringify(hostSession.plan);
}

let hostClientsTimer = null;
function stopHostClientsPolling() {
  clearInterval(hostClientsTimer);
  hostClientsTimer = null;
}
function startHostClientsPolling() {
  if (hostClientsTimer) return;
  refreshOnlineCount();
  hostClientsTimer = setInterval(refreshOnlineCount, SESSION_POLL_MS);
}

async function refreshOnlineCount() {
  const sess = hostSession;
  if (!sess || el.setup.hidden) return;
  try {
    const r = await sessionApi("GET", `/${sess.id}/clients`, { hostKey: sess.hostKey });
    if (hostSession !== sess) return;
    if (r.status === 200) {
      const n = r.data.online;
      el.sessionOnline.textContent = `${n} tablet${n === 1 ? "" : "s"} online`;
    } else if (r.status === 404) {
      el.sessionOnline.textContent = "session not on the server - restoring…";
      await restoreHostSession();
    } else if (r.status === 403) {
      el.sessionOnline.textContent = 'host key no longer valid - use "Edit existing session" again';
    } else {
      el.sessionOnline.textContent = "can't check tablets";
    }
  } catch {
    if (hostSession === sess) el.sessionOnline.textContent = "server unreachable";
  }
}

// Re-creates this device's session under the same id after the server forgot
// it (restart). Returns { ok, status }.
async function restoreHostSession() {
  const sess = hostSession;
  if (!sess?.plan) return { ok: false, status: 0 };
  try {
    const r = await sessionApi("POST", "", {
      body: { id: sess.id, record: sess.record, hostKey: sess.hostKey, plan: sess.plan, version: sess.version },
    });
    if ((r.status === 200 || r.status === 201) && r.data?.plan && hostSession === sess) {
      sess.version = r.data.version;
      sess.plan = r.data.plan;
      cacheSessionPlan(sess.id, sess.plan, sess.version);
      renderHostPanel();
      return { ok: true, status: r.status };
    }
    if (r.status === 403 && hostSession === sess) {
      el.sessionOnline.textContent = "server restarted - session can't be restored (no SESSION_SECRET), create a new one";
    }
    return { ok: false, status: r.status };
  } catch {
    return { ok: false, status: 0 };
  }
}

// The session this device hosts, if it belongs to the event loaded on the setup
// screen (a session of another event has nothing to do with this plan).
function hostedSessionForLoadedEvent() {
  const plan = hostSession?.plan;
  if (!plan || !loadedEvent) return null;
  return loadedEvent.host === plan.host && String(loadedEvent.eventId) === String(plan.eventId) ? hostSession : null;
}

// "Show sequence" vs "Show session ... (all tablets)" (6.58): reported live - with
// a session running, "Show sequence" still started a LOCAL copy of the plan, a
// tablet that looked like the session but never got a TI.
function updateSequenceStartButton() {
  const sess = hostedSessionForLoadedEvent();
  el.watchSequence.textContent = sess ? `Show session ${sess.id} (all tablets)` : "Show sequence";
  el.watchSequenceLocal.hidden = !sess;
}

function renderHostPanel() {
  const hosting = !!hostSession;
  updateSequenceStartButton();
  el.sessionHostState.hidden = !hosting;
  el.sessionCreateRow.hidden = hosting;
  el.sessionLoginRow.hidden = hosting;
  updateSessionPanelForMode();
  if (!hosting) {
    stopHostClientsPolling();
    el.sessionDirty.hidden = true;
    return;
  }
  renderSessionSummary();
  el.sessionHostId.textContent = hostSession.id;
  el.sessionHostVersion.textContent = hostSession.plan ? String(hostSession.version) : "?";
  const link = sessionUrl(hostSession.id);
  if (el.sessionLink.value !== link) {
    el.sessionLink.value = link;
    renderQrCode(el.sessionQr, link);
  }
  // The training controller link only makes sense while the plan has a
  // training entry (6.47).
  const hasTraining = !!hostSession.plan?.sequence?.some((e) => e.type === "training");
  el.sessionControlRow.hidden = !hasTraining;
  if (hasTraining) {
    const controlLink = `${link}&control=1`;
    if (el.sessionControlLink.value !== controlLink) {
      el.sessionControlLink.value = controlLink;
      renderQrCode(el.sessionControlQr, controlLink);
    }
  }
  // The JP link (6.48): technical incidents exist for Lead and Boulder only,
  // but the plan may not tell which rounds those are - always offer it.
  const juryLink = `${link}&jp=1`;
  if (el.juryLink.value !== juryLink) {
    el.juryLink.value = juryLink;
    renderQrCode(el.juryQr, juryLink);
  }
  // The TI-Rechner connects to this session (6.60): the id travels in the
  // #fragment, so it never reaches a server; the password is asked there.
  const rechnerLink = `${TI_RECHNER_URL}#cz=${encodeURIComponent(hostSession.id)}`;
  if (el.rechnerLink.value !== rechnerLink) {
    el.rechnerLink.value = rechnerLink;
    renderQrCode(el.rechnerQr, rechnerLink);
  }
  updateSessionDirty();
  startHostClientsPolling();
}

// What the tablets show right now, in words: the host sees at a glance whether
// the live session has the round they meant to load (labels come from the
// round data, never from the editor).
async function renderSessionSummary() {
  const sess = hostSession;
  const plan = sess?.plan;
  const version = sess?.version;
  if (!plan) {
    el.sessionPlanSummary.textContent = "";
    return;
  }
  const label = async (id) => (await getRoundLabel(plan.host, id)) ?? `Round ${id}`;
  const parts = await Promise.all(
    plan.sequence.map(async (entry) => {
      if (entry.type === "paired") return `${await label(entry.a)} ⇔ ${await label(entry.b)}`;
      if (entry.type === "training") return `Training: ${await label(entry.id)}`;
      if (entry.type === "split") {
        const columns = await Promise.all(
          entry.columns.map(async (column) => (await Promise.all(column.sequence.map((e) => label(e.id)))).join(" → ") || "(empty)")
        );
        return `Split View [${columns.join("  |  ")}]`;
      }
      return label(entry.id);
    })
  );
  const text = parts.join(" → ");
  if (hostSession === sess && sess.version === version) el.sessionPlanSummary.textContent = `Live on the tablets: ${text}`;
}

function startHosting(id, creds, plan, version) {
  saveHostCreds(id, { hostKey: creds.hostKey, record: creds.record });
  hostSession = { id, hostKey: creds.hostKey, record: creds.record, version, plan };
  cacheSessionPlan(id, plan, version);
  el.sessionPanel.open = true;
  renderHostPanel();
}

async function createSession() {
  const built = planFromSetup();
  if (built.error) return setSessionMsg(built.error, true);
  const password = el.sessionPassword.value;
  if (password.length < 4) return setSessionMsg("The host password needs at least 4 characters.", true);
  el.createSession.disabled = true;
  try {
    const r = await sessionApi("POST", "", { body: { password, plan: built.plan } });
    if (r.status !== 201) return setSessionMsg(r.data?.error ?? `Couldn't create the session (error ${r.status}).`, true);
    el.sessionPassword.value = "";
    hostEditorBound = true; // the editor IS the plan that was just published
    startHosting(r.data.id, r.data, r.data.plan, r.data.version);
    setSessionMsg(
      `Session ${r.data.id} is live. Open the link or scan the QR code on your tablets. Remember the host password - you need it to edit the session from another device.`
    );
  } catch {
    setSessionMsg("Couldn't reach the server.", true);
  } finally {
    el.createSession.disabled = false;
  }
}

// Puts a plan into the setup screen's own builders so the host can edit it
// with the exact same controls used to create it. Returns { missing } (how
// many of the plan's rounds no longer exist in the event) or null when the
// plan's event couldn't be loaded.
async function loadPlanIntoSetup(plan) {
  if (!loadedEvent || loadedEvent.host !== plan.host || loadedEvent.eventId !== plan.eventId) {
    el.host.value = plan.host;
    el.eventId.value = plan.eventId;
    await loadEvent();
    if (!loadedEvent || loadedEvent.host !== plan.host || loadedEvent.eventId !== plan.eventId) return null;
  }
  return fillEditorFromPlan(plan);
}

// The synchronous half: the event of `plan` is already loaded. A plan with
// exactly one plain round opens in Single round mode with THAT round selected
// in the top dropdown (not as a one-row Sequence), so "the round shown at the
// top" and "the round in the session" are the same thing.
function fillEditorFromPlan(plan) {
  const byId = new Map(loadedEntries.map((e) => [e.roundId, e]));
  let missing = 0;
  sequenceBuilder = [];
  for (const entry of plan.sequence) {
    if (entry.type === "paired") {
      const a = byId.get(entry.a);
      const b = byId.get(entry.b);
      if (a && b) sequenceBuilder.push({ type: "paired", aId: a.roundId, aLabel: entryLabel(a), bId: b.roundId, bLabel: entryLabel(b) });
      else missing++;
    } else if (entry.type === "split") {
      const columns = entry.columns.map((column) => {
        const items = [];
        for (const item of column.sequence) {
          const info = byId.get(item.id);
          if (info) items.push({ roundId: item.id, discipline: multiEntryDiscipline(info) });
          else missing++;
        }
        return { items, group: column.group ?? null, route: column.route ?? null };
      });
      const row = { type: "split", columns };
      if (splitItemHasRounds(row)) sequenceBuilder.push(row);
    } else {
      const info = byId.get(entry.id);
      if (info) sequenceBuilder.push({ type: entry.type === "training" ? "training" : "round", roundId: info.roundId, label: entryLabel(info) });
      else missing++;
    }
  }
  el.showNextPreview.checked = plan.showNextPreview !== false;
  // A shared session is always edited as a Sequence (6.50), whatever tab was open.
  setMode("sequence");
  updateSessionDirty();
  return { missing };
}

// The editor starts out holding defaults every time an event is (re)loaded
// (6.46 rule 5). While this device hosts a session for THAT event, start from
// the live plan instead: the host sees - and edits - what the tablets show
// right now, and "Apply to all tablets" works without an extra "Reload plan"
// round trip. Only ever runs on a freshly reset editor, so it can't discard an
// edit.
function bindEditorToHostedPlan() {
  const plan = hostSession?.plan;
  if (!plan || hostEditorBound || !loadedEvent || loadedEvent.host !== plan.host || loadedEvent.eventId !== plan.eventId) return;
  // Fill the Sequence editor, but leave the tab the user is on alone: loading
  // an event while in Single round or Training must not jump to Sequence.
  const tab = currentMode;
  fillEditorFromPlan(plan);
  if (tab !== "sequence") setMode(tab);
  hostEditorBound = true;
  updateSessionDirty();
}

async function loginSession() {
  const id = el.sessionJoinId.value.trim().toLowerCase();
  const password = el.sessionJoinPassword.value;
  if (!id) return setSessionMsg("Enter the session ID.", true);
  if (!password) return setSessionMsg("Enter the host password.", true);
  el.loginSession.disabled = true;
  try {
    const r = await sessionApi("POST", `/${encodeURIComponent(id)}/login`, { body: { password } });
    if (r.status === 404) return setSessionMsg(`Session ${id} was not found.`, true);
    if (r.status !== 200) return setSessionMsg(r.data?.error ?? `Login failed (error ${r.status}).`, true);
    el.sessionJoinPassword.value = "";
    startHosting(id, r.data, r.data.plan, r.data.version);
    const loaded = await loadPlanIntoSetup(r.data.plan);
    if (!loaded) return setSessionMsg(`Logged in, but couldn't load event ${r.data.plan.eventId} to edit the plan.`, true);
    hostEditorBound = true;
    updateSessionDirty();
    setSessionMsg(
      loaded.missing
        ? `Plan loaded. ${loaded.missing} round(s) of it no longer exist in this event and were left out.`
        : 'Plan loaded - edit it above, then press "Apply to all tablets".'
    );
  } catch {
    setSessionMsg("Couldn't reach the server.", true);
  } finally {
    el.loginSession.disabled = false;
  }
}

async function reloadHostPlan() {
  const sess = hostSession;
  if (!sess) return;
  try {
    const r = await sessionApi("GET", `/${sess.id}`);
    if (r.status === 404) {
      const restored = await restoreHostSession();
      if (!restored.ok) return setSessionMsg("The session is no longer on the server.", true);
      return setSessionMsg("The session had been forgotten by the server and was restored from this device's last known plan.");
    }
    if (r.status !== 200) return setSessionMsg(r.data?.error ?? `Couldn't load the session (error ${r.status}).`, true);
    sess.version = r.data.version;
    sess.plan = r.data.plan;
    cacheSessionPlan(sess.id, sess.plan, sess.version);
    const loaded = await loadPlanIntoSetup(sess.plan);
    renderHostPanel();
    if (!loaded) return setSessionMsg("Couldn't load the session's event.", true);
    hostEditorBound = true;
    renderHostPanel();
    setSessionMsg(
      loaded.missing
        ? `Plan loaded (version ${sess.version}). ${loaded.missing} round(s) no longer exist in this event and were left out.`
        : `Plan loaded (version ${sess.version}).`
    );
  } catch {
    setSessionMsg("Couldn't reach the server.", true);
  }
}

function describeImpact(count) {
  const tablets = `${count} tablet${count === 1 ? "" : "s"}`;
  return `${tablets} ${count === 1 ? "is" : "are"} showing something this change removes or replaces. ${
    count === 1 ? "It" : "They"
  } will switch right away (to the first unfinished round of the new plan).\n\nApply anyway?`;
}

async function applyHostPlan() {
  const sess = hostSession;
  if (!sess) return;
  if (!sess.plan) return setSessionMsg('Can\'t reach the session yet - press "Reload plan from server" first.', true);
  if (!hostEditorBound) {
    return setSessionMsg(
      'The editor above doesn\'t hold this session\'s plan yet. Press "Reload plan from server" first, edit that, then apply - otherwise you would overwrite the live plan with the editor\'s defaults.',
      true
    );
  }
  const built = planFromSetup();
  if (built.error) return setSessionMsg(built.error, true);
  const plan = built.plan;
  if (plan.host !== sess.plan.host || plan.eventId !== sess.plan.eventId) {
    return setSessionMsg(
      `This session belongs to event ${sess.plan.eventId} (${sess.plan.host}). Load that event to edit it, or create a new session for this event.`,
      true
    );
  }
  if (JSON.stringify(plan) === JSON.stringify(sess.plan)) {
    return setSessionMsg("Nothing to apply - the tablets already follow this plan.");
  }

  el.applySession.disabled = true;
  try {
    // How many tablets would be pulled off what they show right now?
    let clients = null;
    try {
      const c = await sessionApi("GET", `/${sess.id}/clients`, { hostKey: sess.hostKey });
      if (c.status === 200) clients = c.data.clients;
    } catch {
      // unknown - handled below
    }
    if (hostSession !== sess) return;
    const affected = clients ? SessionPlan.affectedClients(sess.plan, plan, clients) : null;
    if (affected === null ? SessionPlan.removesOrReplaces(sess.plan, plan) : affected > 0) {
      const text =
        affected === null
          ? "Couldn't check which tablets are online. This change removes or replaces something that may be on a tablet right now.\n\nApply anyway?"
          : describeImpact(affected);
      if (!window.confirm(text)) return setSessionMsg("Cancelled - nothing was changed.");
    }

    let r = await sessionApi("PUT", `/${sess.id}`, { hostKey: sess.hostKey, body: { baseVersion: sess.version, plan } });
    if (r.status === 404) {
      // The server forgot the session (restart): restore it, then retry once.
      const restored = await restoreHostSession();
      if (!restored.ok) {
        return setSessionMsg("The session is no longer on the server and couldn't be restored. Create a new session.", true);
      }
      r = await sessionApi("PUT", `/${sess.id}`, { hostKey: sess.hostKey, body: { baseVersion: sess.version, plan } });
    }
    if (r.status === 200) {
      sess.version = r.data.version;
      sess.plan = r.data.plan;
      cacheSessionPlan(sess.id, sess.plan, sess.version);
      renderHostPanel();
      return setSessionMsg(`Applied (version ${sess.version}) - the tablets pick it up within a few seconds.`);
    }
    if (r.status === 409) {
      return setSessionMsg(
        `Someone else changed the plan in the meantime (now version ${r.data?.version}). Nothing was applied - press "Reload plan from server" to see their version, then redo your changes.`,
        true
      );
    }
    if (r.status === 403) {
      return setSessionMsg('This device is no longer allowed to edit the session. Use "Edit existing session" to log in again.', true);
    }
    setSessionMsg(r.data?.error ?? `Couldn't apply the plan (error ${r.status}).`, true);
  } catch {
    setSessionMsg("Couldn't reach the server - nothing was applied.", true);
  } finally {
    el.applySession.disabled = false;
  }
}

async function initHostPanel() {
  const id = lsGet(ACTIVE_HOST_KEY);
  const creds = id ? loadHostCreds()[id] : null;
  if (!creds) return;
  hostSession = { id, hostKey: creds.hostKey, record: creds.record, version: 0, plan: null };
  el.sessionPanel.open = true;
  renderHostPanel();
  try {
    const r = await sessionApi("GET", `/${id}`);
    if (r.status === 200) {
      hostSession.version = r.data.version;
      hostSession.plan = r.data.plan;
    } else if (r.status === 404) {
      const cached = lsGet(sessionCacheKey(id));
      if (cached?.plan) {
        hostSession.version = cached.version;
        hostSession.plan = cached.plan;
        await restoreHostSession();
      }
    }
  } catch {
    // offline: the panel stays in "can't reach" state until the next refresh
  }
  renderHostPanel();
  bindEditorToHostedPlan();
}

function refreshHostPanelOnReturn() {
  if (!hostSession) return;
  renderHostPanel();
  refreshOnlineCount();
}

el.createSession.addEventListener("click", createSession);
el.loginSession.addEventListener("click", loginSession);
el.applySession.addEventListener("click", applyHostPlan);
el.reloadSession.addEventListener("click", reloadHostPlan);
el.openSessionBoard.addEventListener("click", () => {
  if (hostSession) joinSession({ kind: "session", sessionId: hostSession.id, route: null, group: null, swap: false });
});
el.leaveSession.addEventListener("click", () => {
  if (!hostSession) return;
  forgetHostCreds(hostSession.id);
  hostSession = null;
  hostEditorBound = false;
  renderHostPanel();
  setSessionMsg("This device no longer hosts the session. The session itself keeps running for the tablets.");
});
el.showNextPreview.addEventListener("change", updateSessionDirty);

// ---- Training control in a session (6.47) -----------------------------------
//
// `?s=<id>&control=1`: a phone/tablet that steps the training of a session.
// Reading the position needs nothing; every change needs the host password
// (asked once, then the same host credentials the setup screen uses are
// kept). The wall tablets of the session follow the same server counter.
let sessionController = null; // { id, hostKey, plan, version, entryId, round, index, total, pending, timer, tick }

function setControllerMsg(text) {
  el.controllerMsg.textContent = text;
  el.controllerMsg.hidden = !text;
}

async function startSessionController(local) {
  const id = local.sessionId;
  showError("");
  let r;
  try {
    r = await sessionApi("GET", `/${encodeURIComponent(id)}`);
  } catch {
    r = null;
  }
  if (!r || r.status !== 200 || !r.data?.plan) {
    showError(r?.status === 404 ? `Session ${id} was not found - the link may be wrong, or the session ended.` : `Couldn't reach the server to open session ${id}.`);
    return;
  }
  // A mode transition like startWatching(): stop whatever else is running.
  clearInterval(pollTimer);
  clearInterval(trainingPollTimer);
  clearTimeout(trainingFastTimer);
  pollToken++;
  trainingPollToken++;
  stopSessionPolling();
  stopSessionController();
  stopJuryPage();
  currentSelection = { kind: "controller", host: r.data.plan.host, eventId: r.data.plan.eventId, sessionId: id };
  const creds = loadHostCreds()[id];
  sessionController = {
    id,
    hostKey: creds?.hostKey ?? null,
    plan: r.data.plan,
    version: r.data.version,
    entryId: null,
    round: null,
    index: 0,
    total: 0,
    pending: false,
    timer: null,
    tick: 0,
  };
  el.setup.hidden = true;
  el.board.hidden = true;
  el.controller.hidden = false;
  setControllerMsg("");
  el.controllerTitle.textContent = "Training";
  el.controllerStatus.textContent = "";
  el.controllerLanes.innerHTML = "";
  controllerEntries(); // picks the initial entry - the gate below depends on it
  updateControllerGate();
  sessionControllerTick();
  sessionController.timer = setInterval(sessionControllerTick, 1000);
}

function stopSessionController() {
  if (!sessionController) return;
  clearInterval(sessionController.timer);
  sessionController = null;
  el.controllerGate.hidden = true;
  el.controllerEntryRow.hidden = true;
  el.controllerExtra.hidden = true;
  // the stand-alone training controller (6.13) shares these two buttons
  el.controlBack.hidden = el.controlNext.hidden = false;
  setControllerMsg("");
}

function controllerEntries() {
  const c = sessionController;
  const ids = (c.plan.sequence ?? []).filter((e) => e.type === "training").map((e) => e.id);
  if (!ids.includes(c.entryId)) {
    c.entryId = ids[0] ?? null;
    c.round = null;
    c.index = 0;
  }
  el.controllerEntry.innerHTML = "";
  for (const id of ids) {
    const opt = document.createElement("option");
    opt.value = id;
    opt.textContent = `Round ${id}`;
    el.controllerEntry.appendChild(opt);
    // Replace the placeholder with the real label as soon as it is known.
    getRoundLabel(c.plan.host, id).then((label) => {
      if (label && sessionController === c) opt.textContent = label;
    });
  }
  if (c.entryId) el.controllerEntry.value = c.entryId;
  el.controllerEntryRow.hidden = ids.length < 2;
  return ids;
}

function updateControllerGate() {
  const c = sessionController;
  const locked = !c.hostKey;
  el.controllerGate.hidden = !locked;
  el.controllerExtra.hidden = locked || !c.entryId;
  for (const b of [el.controlBack, el.controlNext]) b.hidden = locked || !c.entryId;
}

async function sessionControllerTick() {
  const c = sessionController;
  if (!c) return;
  c.tick++;
  try {
    // The plan is refreshed every 5th tick (a training may be added/removed).
    if (c.tick % 5 === 0) {
      const p = await sessionApi("GET", `/${encodeURIComponent(c.id)}?v=${c.version}`);
      if (sessionController !== c) return;
      if (p.status === 404) {
        el.controllerStatus.textContent = "Session ended";
        el.controllerStatus.classList.add("stale");
        return;
      }
      if (p.status === 200 && p.data?.plan && p.data.version > c.version) {
        c.plan = p.data.plan;
        c.version = p.data.version;
        controllerEntries();
        updateControllerGate();
      }
    }
    if (!c.entryId) {
      setControllerMsg("This session has no training entry. Ask the host to add one.");
      el.controllerLanes.innerHTML = "";
      return;
    }
    setControllerMsg("");
    if (c.round?.id === undefined || String(c.round.id) !== String(c.entryId)) {
      const round = await fetchRoundJson(c.plan.host, c.entryId);
      if (sessionController !== c) return;
      c.round = round;
      c.total = trainingRosterLength(round);
    }
    const r = await fetch(`/api/session/${encodeURIComponent(c.id)}/training/${c.entryId}`, { cache: "no-store" });
    const data = await r.json().catch(() => ({}));
    if (sessionController !== c) return;
    if (!r.ok) {
      const err = new Error(data.error || `Error ${r.status}`);
      err.status = r.status;
      throw err;
    }
    c.index = data.index ?? 0;
    renderController(c.round, c.index);
    el.controllerStatus.textContent = `Updated ${new Date().toLocaleTimeString("en-GB")}`;
    el.controllerStatus.classList.remove("stale");
    updateControllerButtons();
  } catch (err) {
    if (sessionController !== c) return;
    el.controllerStatus.textContent = describeConnectionError(err);
    el.controllerStatus.classList.add("stale");
  }
}

function updateControllerButtons() {
  const c = sessionController;
  const busy = c.pending;
  el.controlBack.disabled = busy || c.index <= 0;
  el.controlNext.disabled = busy || c.index >= c.total;
  el.controlRestart.disabled = busy || c.index === 0;
  el.controlFinish.disabled = busy || c.index >= c.total;
}

// `body` is { delta } or { set }. Own pending flag, same reasoning as
// `trainingStepPending` (6.38): a double tap must not step twice.
async function sessionControllerAction(body) {
  const c = sessionController;
  if (!c || c.pending || !c.entryId || !c.hostKey) return;
  c.pending = true;
  updateControllerButtons();
  try {
    const r = await sessionApi("POST", `/${encodeURIComponent(c.id)}/training/${c.entryId}`, { hostKey: c.hostKey, body });
    if (sessionController !== c) return;
    if (r.status === 200) {
      c.index = r.data.index;
      renderController(c.round, c.index);
    } else if (r.status === 403) {
      // password changed / credentials no longer valid: ask again
      forgetHostCreds(c.id);
      c.hostKey = null;
      updateControllerGate();
      setControllerMsg("The host password is no longer valid - enter it again.");
    } else {
      setControllerMsg(r.data?.error ?? `Couldn't change the training (error ${r.status}).`);
    }
  } catch {
    if (sessionController === c) setControllerMsg("Couldn't reach the server.");
  } finally {
    if (sessionController === c) {
      c.pending = false;
      updateControllerButtons();
    }
  }
}

async function unlockSessionController() {
  const c = sessionController;
  const password = el.controllerPassword.value;
  if (!c || !password) return;
  el.controllerUnlock.disabled = true;
  try {
    const r = await sessionApi("POST", `/${encodeURIComponent(c.id)}/login`, { body: { password } });
    if (sessionController !== c) return;
    if (r.status === 200) {
      saveHostCreds(c.id, { hostKey: r.data.hostKey, record: r.data.record });
      c.hostKey = r.data.hostKey;
      el.controllerPassword.value = "";
      setControllerMsg("");
      updateControllerGate();
    } else {
      setControllerMsg(r.data?.error ?? `Login failed (error ${r.status}).`);
    }
  } catch {
    if (sessionController === c) setControllerMsg("Couldn't reach the server.");
  } finally {
    el.controllerUnlock.disabled = false;
  }
}

el.controllerUnlock.addEventListener("click", unlockSessionController);
el.controllerPassword.addEventListener("keydown", (e) => {
  if (e.key === "Enter") unlockSessionController();
});
el.controllerEntry.addEventListener("change", () => {
  const c = sessionController;
  if (!c) return;
  c.entryId = el.controllerEntry.value;
  c.round = null;
  c.index = 0;
  sessionControllerTick();
});
el.controlFinish.addEventListener("click", () => {
  const c = sessionController;
  if (c) sessionControllerAction({ set: c.total });
});
el.controlRestart.addEventListener("click", () => {
  if (!sessionController) return;
  if (window.confirm("Restart this training from the first athlete? Every tablet showing it goes back to the start.")) {
    sessionControllerAction({ set: 0 });
  }
});

// ---- Jury president: technical incidents (6.48) -------------------------------
//
// `?s=<id>&jp=1`: a phone the jury president uses to let an athlete climb
// again (a technical incident, "TI") in front of another athlete. Reading
// needs nothing; adding/finishing/removing needs the host password (asked
// once, same stored host credentials as the setup screen and the training
// controller). The wall tablets of the session draw the incident as an
// overlay on their lanes (withTechnicalIncidents()); this page only edits the
// session's list. Lead and Boulder only - the server refuses Speed rounds.
let juryState = null; // { id, hostKey, plan, version, ti, tiVersion, rounds: Map, round, scopes, pending, timer, tick }

function setJuryMsg(text, isError = true) {
  el.juryMsg.textContent = text;
  el.juryMsg.hidden = !text;
  el.juryMsg.classList.toggle("session-msg--error", isError);
}

async function startJuryPage(local) {
  const id = local.sessionId;
  showError("");
  let r;
  try {
    r = await sessionApi("GET", `/${encodeURIComponent(id)}`);
  } catch {
    r = null;
  }
  if (!r || r.status !== 200 || !r.data?.plan) {
    showError(r?.status === 404 ? `Session ${id} was not found - the link may be wrong, or the session ended.` : `Couldn't reach the server to open session ${id}.`);
    return;
  }
  // A mode transition like startWatching()/startSessionController().
  clearInterval(pollTimer);
  clearInterval(trainingPollTimer);
  clearTimeout(trainingFastTimer);
  pollToken++;
  trainingPollToken++;
  stopSessionPolling();
  stopSessionController();
  stopJuryPage();
  currentSelection = { kind: "jury", host: r.data.plan.host, eventId: r.data.plan.eventId, sessionId: id };
  const creds = loadHostCreds()[id];
  const j = {
    id,
    hostKey: creds?.hostKey ?? null,
    plan: r.data.plan,
    version: r.data.version,
    ti: r.data.ti ?? [],
    tiVersion: r.data.tiVersion,
    rounds: new Map(),
    roundId: null,
    round: null,
    scopes: [],
    athletes: new Map(),
    editing: null,
    pending: false,
    timer: null,
    tick: 0,
  };
  juryState = j;
  el.setup.hidden = true;
  el.board.hidden = true;
  el.controller.hidden = true;
  el.jury.hidden = false;
  setJuryMsg("");
  el.juryStatus.textContent = "";
  updateJuryGate();
  fillJuryRounds(); // also loads the displayed round once the page is unlocked
  renderJuryList();
  j.timer = setInterval(juryTick, 3000);
}

function stopJuryPage() {
  if (!juryState) {
    el.jury.hidden = true;
    return;
  }
  clearInterval(juryState.timer);
  juryState = null;
  el.juryRound.disabled = false;
  el.juryScope.disabled = false;
  el.jury.hidden = true;
  el.juryGate.hidden = true;
  el.juryForm.hidden = true;
  setJuryMsg("");
}

// Every plain round of the plan (paired entries and trainings are Speed only).
function juryPlanRoundIds(plan) {
  const ids = plan.sequence.flatMap((e) =>
    e.type === "round" ? [e.id] : e.type === "split" ? e.columns.flatMap((c) => c.sequence.map((r) => r.id)) : []
  );
  return [...new Set(ids)];
}

function fillJuryRounds() {
  const j = juryState;
  const keep = el.juryRound.value;
  el.juryRound.innerHTML = "";
  for (const id of juryPlanRoundIds(j.plan)) {
    const opt = document.createElement("option");
    opt.value = id;
    opt.textContent = `Round ${id}`;
    el.juryRound.appendChild(opt);
    getRoundLabel(j.plan.host, id).then((label) => {
      if (label && juryState === j) opt.textContent = label;
    });
  }
  if (keep && [...el.juryRound.options].some((o) => o.value === keep)) el.juryRound.value = keep;
  // The form must always belong to the round the dropdown shows. When the plan
  // changed under the JP (the round they had open was removed, the order
  // changed, the first start) the dropdown can end up on another round than the
  // data below it - reload it for the displayed one, never keep the old one.
  if (String(j.round?.id ?? "") !== el.juryRound.value) {
    resetJuryForm();
    if (j.hostKey && el.juryRound.value) loadJuryRound(el.juryRound.value);
  }
}

// Empties the form (round data, athlete, position) so nothing of a previously
// loaded round can be used while another one is displayed or still loading. The
// owner's rule for the TI-Rechner: every field of a new TI starts empty.
function resetJuryForm() {
  const j = juryState;
  j.round = null;
  j.scopes = [];
  j.athletes = new Map();
  for (const select of [el.juryScope, el.juryBoulder, el.juryReuse, el.juryAthleteList]) select.innerHTML = "";
  el.juryAthlete.value = "";
  el.juryPos.value = "";
  el.juryGapMode.value = "pos";
  el.juryBoulderRow.hidden = true;
  el.juryScopeRow.hidden = true;
  updateJuryForm();
}

function updateJuryGate() {
  const j = juryState;
  const locked = !j.hostKey;
  el.juryGate.hidden = !locked;
  el.juryForm.hidden = locked;
}

// Route choices a TI can be bound to: one route for Lead, a whole block
// (starting group / course, or all boulders) for Boulder.
function juryScopesFor(round) {
  const groups = collectRouteGroups(round);
  if (round.discipline === "Boulder") {
    return groups.map((g) => ({ label: g.groupName ?? "All boulders", routes: g.routes }));
  }
  return groups.flatMap((g) => g.routes).map((r) => ({ label: `Route ${r.name}`, routes: [r] }));
}

function juryScopeStatuses(round, scope, athleteId) {
  return scope.routes.map((r) => ascentStatusFor(round, athleteId, r.id));
}

function juryScopeAthletes(round, scope) {
  return (round.startlist ?? [])
    .map((athlete) => {
      const positions = scope.routes
        .map((r) => athlete.route_start_positions?.find((p) => p.route_id === r.id)?.position)
        .filter((x) => x != null);
      return positions.length ? { athlete, position: Math.min(...positions) } : null;
    })
    .filter(Boolean)
    .sort((a, b) => a.position - b.position)
    .map((x) => x.athlete);
}

// A technical incident can only be claimed until the next PLANNED athlete has
// started on the affected route (Lead) / until the next interval begins
// (Boulder). Returns that athlete when he has already started on the
// route/boulder the form is set to, else null. A hint for the JP, never a
// block - the president decides.
function juryStartedAfter(round, scope, athleteId) {
  const route = scope.routes[juryBoulderIndex()];
  if (!route) return null;
  const ordered = (round.startlist ?? [])
    .map((athlete) => ({
      athlete,
      position: athlete.route_start_positions?.find((p) => p.route_id === route.id)?.position,
    }))
    .filter((x) => x.position != null)
    .sort((a, b) => a.position - b.position);
  const at = ordered.findIndex((x) => String(x.athlete.athlete_id) === String(athleteId));
  const next = ordered[at + 1]?.athlete;
  if (at === -1 || !next) return null;
  const status = ascentStatusFor(round, next.athlete_id, route.id);
  return status === "active" || DONE_STATUSES.has(status) ? { athlete: next, route: `${laneLabelPrefixFor(round)} ${route.name}` } : null;
}

// The athlete typed into the form: a bib number (with or without "#"), a full
// "#bib - name" line, or a unique part of the name (for athletes without a
// bib). Any athlete of the chosen route/block can be picked - also one who
// isn't on the wall any more or whose result isn't entered yet: the attempt
// may be over without the data saying so. Returns the athlete id or "".
function juryAthleteId() {
  const j = juryState;
  const text = el.juryAthlete.value.trim().replace(/^#\s*/, "").toLowerCase();
  if (!j || !text) return "";
  const all = [...j.athletes.values()];
  const only = (list) => (list.length === 1 ? String(list[0].athlete_id) : null);
  return (
    only(all.filter((a) => a.bib != null && a.bib !== "" && String(a.bib).toLowerCase() === text)) ??
    only(all.filter((a) => athleteLine(a).toLowerCase() === text || String(a.name ?? "").toLowerCase() === text)) ??
    (text.length >= 3 ? only(all.filter((a) => athleteLine(a).toLowerCase().includes(text))) : null) ??
    ""
  );
}

function juryAthleteLabel(athlete) {
  return athlete ? athleteLine(athlete) : "?";
}

async function loadJuryRound(roundId) {
  const j = juryState;
  if (!j || !roundId) return;
  setJuryMsg("");
  resetJuryForm();
  try {
    const round = await fetchRoundJson(j.plan.host, roundId);
    if (juryState !== j || el.juryRound.value !== roundId) return;
    j.round = round;
    j.rounds.set(String(roundId), round);
    j.scopes = round.discipline === "Speed" ? [] : juryScopesFor(round);
    const keep = el.juryScope.value;
    el.juryScope.innerHTML = "";
    j.scopes.forEach((scope, i) => {
      const opt = document.createElement("option");
      opt.value = String(i);
      opt.textContent = scope.label;
      el.juryScope.appendChild(opt);
    });
    if (keep && j.scopes[Number(keep)]) el.juryScope.value = keep;
    el.juryScopeRow.hidden = j.scopes.length < 2;
    if (round.discipline === "Speed") {
      setJuryMsg("Technical incidents are not available for Speed rounds.");
    } else if (!j.scopes.length) {
      setJuryMsg("This round has no routes yet.");
    }
    fillJuryAthletes();
    renderJuryList();
  } catch (err) {
    if (juryState === j) setJuryMsg(describeConnectionError(err));
  }
}

function juryCurrentScope() {
  return juryState.scopes[Number(el.juryScope.value)];
}

function jurySameRoutes(ti, scope) {
  const ids = scope.routes.map((r) => r.id);
  return ti.routeIds.length === ids.length && ti.routeIds.every((id) => ids.includes(id));
}

const juryBoulderIndex = () => (!el.juryBoulderRow.hidden ? Number(el.juryBoulder.value) : 0);

// Step 1 of the form: which athlete (typed bib), on which boulder.
function fillJuryAthletes() {
  const j = juryState;
  const scope = juryCurrentScope();
  const keepBoulder = el.juryBoulder.value;
  el.juryAthleteList.innerHTML = "";
  el.juryBoulder.innerHTML = "";
  j.athletes = new Map();
  if (!scope || !j.round || j.round.discipline === "Speed") {
    el.juryBoulderRow.hidden = true;
    updateJuryForm();
    return;
  }
  for (const athlete of juryScopeAthletes(j.round, scope)) {
    j.athletes.set(String(athlete.athlete_id), athlete);
    // suggestions while typing: the bib is what gets typed, the line is the label
    const opt = document.createElement("option");
    opt.value = athlete.bib != null && athlete.bib !== "" ? String(athlete.bib) : String(athlete.name ?? "");
    opt.label = juryAthleteLabel(athlete);
    el.juryAthleteList.appendChild(opt);
  }
  const askBoulder = j.round.discipline === "Boulder" && scope.routes.length > 1;
  el.juryBoulderRow.hidden = !askBoulder;
  if (askBoulder) {
    scope.routes.forEach((route, i) => {
      const opt = document.createElement("option");
      opt.value = String(i);
      opt.textContent = `${laneLabelPrefixFor(j.round)} ${route.name}`;
      el.juryBoulder.appendChild(opt);
    });
    if (keepBoulder && el.juryBoulder.options[Number(keepBoulder)]) el.juryBoulder.value = keepBoulder;
  }
  updateJuryForm();
}

// "In front of start position X" -> the athlete at that position on the first
// boulder of the block (the position column of results.info is the "Order" of
// the TI-Rechner). A position behind the last athlete is the end of the list.
function juryAnchor(round, scope) {
  const text = el.juryPos.value.trim();
  if (!/^\d{1,4}$/.test(text)) return null;
  const asked = Number(text);
  const first = scope.routes[0].id;
  const ordered = (round.startlist ?? [])
    .map((athlete) => ({ athlete, position: athlete.route_start_positions?.find((p) => p.route_id === first)?.position }))
    .filter((x) => x.position != null)
    .sort((a, b) => a.position - b.position);
  const exact = ordered.find((x) => x.position === asked);
  if (exact) return { athlete: exact.athlete, position: asked, exact: true };
  const next = ordered.find((x) => x.position > asked);
  if (next) return { athlete: next.athlete, position: next.position, exact: false, asked };
  return { end: true, last: ordered.length ? ordered[ordered.length - 1].position : 0 };
}

// A plausibility check for the JP form (6.57) - NOT a TI calculation, the
// TI-Rechner calculates (6.51). In a Boulder qualification the start positions
// of results.info are one shared interval clock for the whole round (fixture
// 13711, two courses: an athlete's A1/A2/A3/B1/B2 = p, p+2, p+4, p+20, p+22). A
// slot in front of athlete X passes boulder `routeId` in X's interval there,
// one interval later for every earlier gap of the block in front of X; a slot
// at the end of the start list comes after the last athlete there at the
// earliest. When the athlete's own start on ANOTHER boulder falls into that
// interval or the one right next to it (no rest interval), he would have to be
// in two places. The TI-Rechner treats two courses separately and can't see
// this. `gapAnchorIds` = the athletes the block's other TIs with a gap of their
// own stand in front of; `newGap` = this TI leaves a new gap at Boulder 1
// (false for "end of the start list" and for a TI that uses another one's slot -
// then that owner is in `gapAnchorIds` and the slot is the owner's gap).
// Returns the first clash { routeId, own, slot, end } or null.
function tiScheduleClash(round, blockRoutes, athleteId, routeId, beforeAthleteId, gapAnchorIds = [], newGap = true) {
  const list = round.startlist ?? [];
  const posOf = (a, rid) => a?.route_start_positions?.find((p) => p.route_id === rid)?.position ?? null;
  const byId = (id) => list.find((a) => String(a.athlete_id) === String(id)) ?? null;
  const athlete = byId(athleteId);
  if (!athlete || !blockRoutes.length) return null;
  const first = blockRoutes[0].id;
  const inBlock = new Set(blockRoutes.map((r) => r.id));
  // one rotation step of this round (climb + rest = 2 in the usual formats)
  const steps = [];
  for (let i = 1; i < blockRoutes.length; i++) {
    const a = posOf(athlete, blockRoutes[i - 1].id);
    const b = posOf(athlete, blockRoutes[i].id);
    if (a != null && b != null && b > a) steps.push(b - a);
  }
  const step = steps.length ? Math.min(...steps) : 2;
  const gapsAt = gapAnchorIds.map((id) => posOf(byId(id), first)).filter((p) => p != null);
  const delay = (firstPos) => gapsAt.filter((p) => p <= firstPos).length;
  const anchor = beforeAthleteId != null ? byId(beforeAthleteId) : null;
  const anchorFirst = anchor ? posOf(anchor, first) : null;
  let slot;
  if (anchor) {
    const onRoute = posOf(anchor, routeId);
    if (anchorFirst == null || onRoute == null) return null;
    slot = onRoute + delay(anchorFirst) - (newGap ? 0 : 1);
  } else {
    const onRoute = list.map((a) => posOf(a, routeId)).filter((p) => p != null);
    if (!onRoute.length) return null;
    slot = Math.max(...onRoute) + 1 + gapsAt.length;
  }
  const ownFirst = posOf(athlete, first);
  for (const p of athlete.route_start_positions ?? []) {
    if (p.route_id === routeId || p.position == null) continue;
    let own = p.position;
    // the gaps of this block move his own later boulders of the block, never the other course
    if (inBlock.has(p.route_id) && ownFirst != null) {
      own += delay(ownFirst) + (newGap && anchorFirst != null && ownFirst >= anchorFirst ? 1 : 0);
    }
    if (Math.abs(own - slot) < step) return { routeId: p.route_id, own, slot, end: !anchor };
  }
  return null;
}

// The other TIs of this block a Boulder TI can use the free slot of.
function juryReuseOwners(round, scope, boulderRouteId) {
  const j = juryState;
  return j.ti.filter(
    (t) => !t.done && t.id !== j.editing && t.roundId === String(round.id) && t.boulderRouteId != null && t.reuseOf == null && jurySameRoutes(t, scope) && t.boulderRouteId !== boulderRouteId
  );
}

// One place that sets every row, hint and the button from what the form holds.
function updateJuryForm() {
  const j = juryState;
  if (!j) return;
  const round = j.round;
  const scope = round ? juryCurrentScope() : null;
  const boulder = round?.discipline === "Boulder";
  const prefix = round ? laneLabelPrefixFor(round) : "Route";
  // the three ways to say where the athlete stands (the TI-Rechner's answer)
  const kind = boulder ? "boulder" : "lead";
  if (el.juryGapMode.dataset.kind !== kind) {
    const keep = el.juryGapMode.value;
    el.juryGapMode.innerHTML = "";
    const options = boulder
      ? [["pos", "Boulder 1 stays free in front of a start position"], ["end", "No gap needed (end of the start list)"], ["reuse", "No new gap: uses the slot of another TI"]]
      : [["pos", "Climbs again in front of a start position"], ["end", "Climbs again at the end of the start list"]];
    for (const [value, text] of options) {
      const opt = document.createElement("option");
      opt.value = value;
      opt.textContent = text;
      el.juryGapMode.appendChild(opt);
    }
    el.juryGapMode.dataset.kind = kind;
    el.juryGapMode.value = [...el.juryGapMode.options].some((o) => o.value === keep) ? keep : "pos";
  }
  const mode = el.juryGapMode.value;
  el.juryPosRow.hidden = mode !== "pos";
  el.juryReuseRow.hidden = mode !== "reuse";

  const athleteId = juryAthleteId();
  const athlete = athleteId ? j.athletes.get(athleteId) : null;
  // who the typed bib is and how far that athlete is - a warning (not a block) when
  // there is no result and nobody on the wall yet
  let msg = "";
  let warn = false;
  if (round && scope && el.juryAthlete.value.trim()) {
    if (!athlete) {
      msg = "No athlete with this bib in this route/block.";
      warn = true;
    } else {
      const statuses = juryScopeStatuses(round, scope, athlete.athlete_id);
      const done = statuses.filter((st) => DONE_STATUSES.has(st)).length;
      const state = done
        ? `has a result on ${done} of ${statuses.length} ${statuses.length === 1 ? "route" : "boulders"}`
        : statuses.includes("active")
        ? "is climbing now"
        : "has no result yet - only add this if the attempt is over but not entered in the results yet";
      msg = `${juryAthleteLabel(athlete)} ${state}.`;
      warn = !done && !statuses.includes("active");
      const late = juryStartedAfter(round, scope, athlete.athlete_id);
      if (late) {
        msg += ` Deadline probably passed: the next planned athlete (${juryAthleteLabel(late.athlete)}) has already started on ${late.route} (an incident can only be claimed until then). Only add this if the jury president accepted the incident in time.`;
        warn = true;
      }
    }
  }
  el.juryStep1Msg.textContent = msg;
  el.juryStep1Msg.classList.toggle("is-warning", warn);

  // the typed start position, shown as the athlete it stands for
  let anchor = null;
  let posMsg = "";
  let posWarn = false;
  if (mode === "pos" && round && scope) {
    anchor = juryAnchor(round, scope);
    const route = scope.routes[juryBoulderIndex()];
    if (el.juryPos.value.trim() && !anchor) {
      posMsg = "Enter the start position as a number.";
      posWarn = true;
    } else if (anchor?.end) {
      posMsg = `Behind the last athlete (position ${anchor.last}) - the end of the start list.`;
    } else if (anchor) {
      posMsg = `= ${juryAthleteLabel(anchor.athlete)}${anchor.exact ? "" : ` (nobody at position ${anchor.asked}, the next one is ${anchor.position})`}`;
      if (athleteId && String(anchor.athlete.athlete_id) === athleteId) {
        posMsg += " - that is the athlete himself, check the start position.";
        posWarn = true;
      } else if (route && !juryNotStartedOn(round, anchor.athlete, route.id)) {
        posMsg += ` - has already started on ${prefix} ${route.name}, the TI would not show there.`;
        posWarn = true;
      }
    }
  }
  el.juryPosInfo.textContent = posMsg;
  el.juryPosInfo.classList.toggle("is-warning", posWarn);

  // the slot of another TI (Boulder)
  let owner = null;
  if (mode === "reuse" && round && scope) {
    const keep = el.juryReuse.value;
    const route = scope.routes[juryBoulderIndex()];
    const owners = juryReuseOwners(round, scope, route?.id);
    el.juryReuse.innerHTML = "";
    for (const t of owners) {
      const opt = document.createElement("option");
      opt.value = t.id;
      const a = (round.startlist ?? []).find((x) => String(x.athlete_id) === String(t.athleteId));
      const bRoute = scope.routes.find((r) => r.id === t.boulderRouteId);
      opt.textContent = `TI ${t.no} · ${a ? athleteLine(a) : `athlete ${t.athleteId}`} · ${prefix} ${bRoute?.name ?? ""}`.trim();
      el.juryReuse.appendChild(opt);
    }
    if (keep && owners.some((t) => t.id === keep)) el.juryReuse.value = keep;
    owner = owners.find((t) => t.id === el.juryReuse.value) ?? null;
    if (!owners.length) {
      posMsg = "There is no other open TI on another boulder of this block to use a slot of.";
      el.juryPosInfo.textContent = posMsg;
      el.juryPosInfo.classList.add("is-warning");
    }
  }

  // the sentence that says what gets saved, and whether it can be saved
  const route = scope?.routes[juryBoulderIndex()];

  // is the athlete due on another boulder when the slot comes? (6.57, a warning only)
  let clashMsg = "";
  const selfAnchor = anchor?.athlete && athleteId && String(anchor.athlete.athlete_id) === athleteId;
  const placed = mode === "end" || (mode === "pos" && anchor && !selfAnchor) || (mode === "reuse" && owner);
  if (boulder && athlete && scope && route && placed && !isBoulderFinalRound(round)) {
    const before = mode === "reuse" ? owner.beforeAthleteId : mode === "pos" && !anchor.end ? anchor.athlete.athlete_id : null;
    const gaps = j.ti
      .filter((t) => t.id !== j.editing && t.roundId === String(round.id) && t.reuseOf == null && t.beforeAthleteId != null && jurySameRoutes(t, scope))
      .map((t) => t.beforeAthleteId);
    const clash = tiScheduleClash(round, scope.routes, athlete.athlete_id, route.id, before, gaps, mode === "pos" && before != null);
    if (clash) {
      const allRoutes = collectRouteGroups(round).flatMap((g) => g.routes);
      const other = allRoutes.find((r) => r.id === clash.routeId);
      const when = clash.own === clash.slot ? "in the same interval as this slot" : clash.own < clash.slot ? "one interval before this slot, no rest in between" : "one interval after this slot, no rest in between";
      clashMsg =
        `⚠ Check: ${juryAthleteLabel(athlete)} is also due on ${prefix} ${other?.name ?? "?"} ${when}` +
        `${clash.end ? ", if the slot comes right after the last athlete of the start list" : ""} (start order in results.info). ` +
        `An athlete can't be on two boulders at once - check the TI-Rechner's result (with two courses it only knows the affected course) and decide with the jury president.`;
    }
  }
  el.juryClash.textContent = clashMsg;
  el.juryClash.hidden = !clashMsg;
  const who = athlete ? juryAthleteLabel(athlete) : "";
  const where = boulder && route ? `on ${prefix} ${route.name}` : scope ? `on ${scope.label}` : "";
  const target = mode === "pos" && anchor && !anchor.end ? `in front of ${juryAthleteLabel(anchor.athlete)}` : "at the end of the start list";
  let preview = "";
  let ready = false;
  if (athlete && scope) {
    if (mode === "reuse") {
      ready = !!owner;
      if (owner) preview = `${who} climbs again ${where} in the slot of TI ${owner.no}`;
    } else {
      ready = mode === "end" || (!!anchor && !(anchor.athlete && String(anchor.athlete.athlete_id) === athleteId));
      if (ready) {
        preview = boulder
          ? mode === "end"
            ? `${who} climbs again ${where}, at the end of the start list (no gap needed)`
            : `${who} climbs again ${where}; ${prefix} 1 stays free ${target}`
          : `${who} climbs again ${where}, ${mode === "end" ? "at the end of the start list" : target.replace("in front of", "before")}`;
      }
    }
  }
  el.juryPreview.textContent = preview;
  el.juryAdd.disabled = !ready || j.pending || !j.hostKey;
  el.juryAdd.textContent = j.editing ? "Save changes" : "Add TI";
  el.juryCancel.hidden = !j.editing;
}

// Not started on this route: nothing of him is recorded as running or done there.
const juryNotStartedOn = (round, athlete, routeId) => {
  const st = ascentStatusFor(round, athlete.athlete_id, routeId);
  return st !== "active" && !DONE_STATUSES.has(st);
};

// Leaves edit mode and empties the form for the next TI.
function resetJuryEntry() {
  const j = juryState;
  j.editing = null;
  el.juryRound.disabled = false;
  el.juryScope.disabled = false;
  el.juryAthlete.value = "";
  el.juryPos.value = "";
  el.juryGapMode.value = "pos";
  updateJuryForm();
}

// Loads a TI into the form to change it. The round and the block stay (the
// server refuses to change them); the position is what the TI-Rechner says now.
async function startJuryEdit(ti) {
  const j = juryState;
  if (!j || j.pending) return;
  j.editing = ti.id;
  el.juryRound.disabled = true;
  el.juryScope.disabled = true;
  if (el.juryRound.value !== ti.roundId) {
    el.juryRound.value = ti.roundId;
    await loadJuryRound(ti.roundId);
    if (juryState !== j || j.editing !== ti.id) return;
  }
  const scopeIndex = j.scopes.findIndex((sc) => jurySameRoutes(ti, sc));
  if (scopeIndex === -1) {
    resetJuryEntry();
    return setJuryMsg("This TI's block is not in the round any more.");
  }
  el.juryScope.value = String(scopeIndex);
  fillJuryAthletes();
  const scope = j.scopes[scopeIndex];
  const athlete = j.athletes.get(String(ti.athleteId));
  el.juryAthlete.value = athlete?.bib != null && athlete.bib !== "" ? String(athlete.bib) : athlete ? String(athlete.name) : "";
  if (ti.boulderRouteId != null) {
    const bi = scope.routes.findIndex((r) => r.id === ti.boulderRouteId);
    if (bi !== -1 && !el.juryBoulderRow.hidden) el.juryBoulder.value = String(bi);
  }
  updateJuryForm(); // builds the options of the gap select for this discipline
  const first = scope.routes[0].id;
  const anchorAthlete = ti.beforeAthleteId != null ? j.round.startlist.find((a) => String(a.athlete_id) === String(ti.beforeAthleteId)) : null;
  el.juryGapMode.value = ti.reuseOf != null ? "reuse" : ti.beforeAthleteId == null ? "end" : "pos";
  el.juryPos.value = anchorAthlete ? String(anchorAthlete.route_start_positions?.find((p) => p.route_id === first)?.position ?? "") : "";
  updateJuryForm();
  if (ti.reuseOf != null) {
    el.juryReuse.value = ti.reuseOf;
    updateJuryForm();
  }
  setJuryMsg("");
  el.juryAthlete.scrollIntoView({ block: "center" });
}

// Add a TI - or save the changes of the one being edited. The position comes
// from the TI-Rechner; nothing is calculated here (6.51).
async function addJuryIncident() {
  const j = juryState;
  if (!j || j.pending || !j.hostKey || el.juryAdd.disabled) return;
  const roundId = el.juryRound.value;
  if (!j.round || String(j.round.id) !== roundId) {
    // the dropdown moved to another round than the one the form was built from
    return setJuryMsg("The round changed - fill the form again.");
  }
  const wantedAthlete = juryAthleteId();
  const wantedScope = el.juryScope.value;
  const wantedMode = el.juryGapMode.value;
  const wantedOwner = el.juryReuse.value;
  const wantedBoulder = juryBoulderIndex();
  const editing = j.editing;
  j.pending = true;
  el.juryAdd.disabled = true;
  try {
    // Re-read the round right before saving: the athlete in front may have
    // started while the JP was typing.
    const fresh = await fetchRoundJson(j.plan.host, roundId);
    if (juryState !== j || el.juryRound.value !== roundId) return;
    j.round = fresh;
    j.rounds.set(String(roundId), fresh);
    const scope = j.scopes[Number(wantedScope)];
    const athlete = j.athletes.get(wantedAthlete);
    const anchor = wantedMode === "pos" && scope ? juryAnchor(fresh, scope) : null;
    if (!scope || !athlete || (wantedMode === "pos" && !anchor)) {
      fillJuryAthletes();
      return setJuryMsg("The form changed while saving - check it and try again.");
    }
    if (anchor?.athlete && !juryScopeStatuses(fresh, scope, anchor.athlete.athlete_id).some((st) => st !== "active" && !DONE_STATUSES.has(st))) {
      return setJuryMsg(`${juryAthleteLabel(anchor.athlete)} has already started on every ${fresh.discipline === "Boulder" ? "boulder" : "route"} of this block - the TI would not show.`);
    }
    const owner = wantedMode === "reuse" ? j.ti.find((t) => t.id === wantedOwner) : null;
    const body = {
      roundId,
      routeIds: scope.routes.map((route) => route.id),
      athleteId: Number(wantedAthlete),
      // a TI that uses a slot stands where that slot stands (the position is kept as a snapshot)
      beforeAthleteId: owner ? owner.beforeAthleteId : anchor && !anchor.end ? Number(anchor.athlete.athlete_id) : null,
    };
    if (fresh.discipline === "Boulder") body.boulderRouteId = scope.routes[wantedBoulder].id;
    if (owner) body.reuseOf = owner.id;
    const path = editing ? `/${encodeURIComponent(j.id)}/ti/${editing}` : `/${encodeURIComponent(j.id)}/ti`;
    const r = await sessionApi(editing ? "PUT" : "POST", path, { hostKey: j.hostKey, body });
    if (juryState !== j) return;
    if (r.status === 201 || r.status === 200) {
      j.ti = editing ? j.ti.map((x) => (x.id === r.data.ti.id ? r.data.ti : x)) : [...j.ti, r.data.ti];
      j.tiVersion = r.data.tiVersion;
      resetJuryEntry();
      renderJuryList();
      setJuryMsg(editing ? "Saved - the tablets show it within a few seconds." : "TI added - the tablets show it within a few seconds.", false);
    } else if (r.status === 403) {
      forgetHostCreds(j.id);
      j.hostKey = null;
      updateJuryGate();
      setJuryMsg("The host password is no longer valid - enter it again.");
    } else {
      setJuryMsg(r.data?.error ?? `Couldn't ${editing ? "save" : "add"} the TI (error ${r.status}).`);
    }
  } catch (err) {
    if (juryState === j) setJuryMsg(err?.status ? describeConnectionError(err) : "Couldn't reach the server.");
  } finally {
    if (juryState === j) {
      j.pending = false;
      updateJuryForm();
    }
  }
}

async function juryIncidentAction(ti, action) {
  const j = juryState;
  if (!j || j.pending || !j.hostKey) return;
  j.pending = true;
  renderJuryList();
  try {
    const path = action === "done" ? `/${encodeURIComponent(j.id)}/ti/${ti.id}/done` : `/${encodeURIComponent(j.id)}/ti/${ti.id}`;
    const r = await sessionApi(action === "done" ? "POST" : "DELETE", path, { hostKey: j.hostKey });
    if (juryState !== j) return;
    if (r.status === 200 || r.status === 404) {
      j.ti = action === "done" && r.status === 200 ? j.ti.map((x) => (x.id === ti.id ? r.data.ti : x)) : j.ti.filter((x) => x.id !== ti.id);
      if (r.data?.tiVersion != null) j.tiVersion = r.data.tiVersion;
      setJuryMsg("");
    } else if (r.status === 403) {
      forgetHostCreds(j.id);
      j.hostKey = null;
      updateJuryGate();
      setJuryMsg("The host password is no longer valid - enter it again.");
    } else {
      setJuryMsg(r.data?.error ?? `Couldn't change the TI (error ${r.status}).`);
    }
  } catch {
    if (juryState === j) setJuryMsg("Couldn't reach the server.");
  } finally {
    if (juryState === j) {
      j.pending = false;
      renderJuryList();
    }
  }
}

function renderJuryList() {
  const j = juryState;
  el.juryList.innerHTML = "";
  if (!j) return;
  const items = [...j.ti].sort((a, b) => Number(a.done) - Number(b.done) || a.createdAt - b.createdAt);
  if (!items.length) {
    const li = document.createElement("li");
    li.className = "jury-empty";
    li.textContent = "No technical incidents yet.";
    el.juryList.appendChild(li);
    return;
  }
  for (const ti of items) {
    const round = j.rounds.get(ti.roundId);
    if (!round && !j.rounds.has(`loading:${ti.roundId}`)) {
      j.rounds.set(`loading:${ti.roundId}`, true);
      fetchRoundJson(j.plan.host, ti.roundId)
        .then((data) => {
          if (juryState === j) {
            j.rounds.set(ti.roundId, data);
            renderJuryList();
          }
        })
        .catch(() => {})
        .finally(() => j.rounds.delete(`loading:${ti.roundId}`));
    }
    const nameOf = (id) => {
      const athlete = (round?.startlist ?? []).find((a) => String(a.athlete_id) === String(id));
      return athlete ? athleteLine(athlete) : `athlete ${id}`;
    };
    const nameOfRoute = (rid) => (round?.routes ?? collectRouteGroups(round ?? {}).flatMap((g) => g.routes)).find((r) => r.id === rid)?.name ?? rid;
    // Boulder: the boulder he climbs again on; Lead: the route
    const routeNames = (ti.boulderRouteId != null ? [ti.boulderRouteId] : ti.routeIds).map(nameOfRoute);
    // a TI that uses another one's slot stands where that slot stands
    const anchorId = incidentAnchor(ti, j.ti);
    const over = !!round && !ti.done && anchorId != null && ti.routeIds.every((rid) => incidentSupersededOnRoute({ ...ti, beforeAthleteId: anchorId }, round, rid));
    const li = document.createElement("li");
    li.classList.toggle("is-done", ti.done || over);
    const meta = document.createElement("div");
    meta.className = "jury-item-meta";
    const label = round ? `${round.category ?? ""} — ${round.round ?? ""}`.trim() : `Round ${ti.roundId}`;
    const state = ti.done ? "done" : over ? "over - the next athlete has started" : "open";
    meta.textContent = `TI ${ti.no ?? ""} · ${label} · ${round ? laneLabelPrefixFor(round) : "Route"} ${routeNames.join(", ")} · ${state}`.replace("TI  ·", "TI ·");
    const text = document.createElement("div");
    text.className = "jury-item-text";
    const owner = ti.reuseOf != null ? j.ti.find((x) => x.id === ti.reuseOf) : null;
    // From the TI-Rechner (6.60): its label ("Bib 104"), and a gap-only slot
    // (its TI was deleted there, the gap still counts) has no athlete.
    const fromRechner = ti.source === "ti-rechner";
    if (fromRechner) meta.textContent += ` · from the TI-Rechner${ti.label ? ` (${ti.label})` : ""}`;
    text.textContent = ti.gapOnly
      ? `TI: no athlete · ${round ? laneLabelPrefixFor(round) : "Boulder"} 1 free in front of ${nameOf(anchorId)}`
      : ti.boulderRouteId == null
        ? `${nameOf(ti.athleteId)} ${anchorId != null ? `before ${nameOf(anchorId)}` : "at the end"}`
        : owner
        ? `${nameOf(ti.athleteId)} · uses the slot of TI ${owner.no}`
        : anchorId != null
        ? `${nameOf(ti.athleteId)} · ${round ? laneLabelPrefixFor(round) : "Boulder"} 1 free in front of ${nameOf(anchorId)}`
        : `${nameOf(ti.athleteId)} · no gap needed (end of the start list)`;
    li.append(meta, text);
    const buttons = document.createElement("div");
    buttons.className = "jury-item-buttons";
    if (!ti.done && j.hostKey) {
      // A TI from the TI-Rechner is changed there (its next "Send" would
      // overwrite an edit made here) - "TI done" and "Remove" stay.
      if (!fromRechner) {
        const editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.className = "ghost";
        editBtn.textContent = "Edit";
        editBtn.disabled = j.pending;
        editBtn.addEventListener("click", () => startJuryEdit(ti));
        buttons.appendChild(editBtn);
      }
      const doneBtn = document.createElement("button");
      doneBtn.type = "button";
      doneBtn.textContent = "TI done";
      doneBtn.disabled = j.pending;
      doneBtn.addEventListener("click", () => juryIncidentAction(ti, "done"));
      buttons.appendChild(doneBtn);
    }
    if (j.hostKey) {
      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "ghost";
      removeBtn.textContent = "Remove";
      removeBtn.disabled = j.pending;
      removeBtn.addEventListener("click", () => juryIncidentAction(ti, "remove"));
      buttons.appendChild(removeBtn);
    }
    if (buttons.children.length) li.appendChild(buttons);
    el.juryList.appendChild(li);
  }
}

async function juryTick() {
  const j = juryState;
  if (!j) return;
  j.tick++;
  try {
    const r = await sessionApi("GET", `/${encodeURIComponent(j.id)}?v=${j.version}&tv=${j.tiVersion}`);
    if (juryState !== j) return;
    if (r.status === 404) {
      el.juryStatus.textContent = "Session ended";
      el.juryStatus.classList.add("stale");
      return;
    }
    if (r.status !== 200 || !r.data) throw new Error("offline");
    if (!r.data.unchanged) {
      if (r.data.version > j.version && r.data.plan) {
        j.plan = r.data.plan;
        j.version = r.data.version;
        fillJuryRounds();
      }
      if (Array.isArray(r.data.ti) && r.data.tiVersion !== j.tiVersion && !j.pending) {
        j.ti = r.data.ti;
        j.tiVersion = r.data.tiVersion;
      }
    }
    // The state of the incidents ("over - the next athlete has started")
    // follows the live results: refresh the rounds they belong to now and then.
    if (j.tick % 2 === 0) {
      for (const roundId of new Set(j.ti.filter((x) => !x.done).map((x) => x.roundId))) {
        j.rounds.set(roundId, await fetchRoundJson(j.plan.host, roundId));
      }
    }
    if (juryState !== j) return;
    renderJuryList();
    el.juryStatus.textContent = `Updated ${new Date().toLocaleTimeString("en-GB")}`;
    el.juryStatus.classList.remove("stale");
  } catch (err) {
    if (juryState !== j) return;
    el.juryStatus.textContent = describeConnectionError(err);
    el.juryStatus.classList.add("stale");
  }
}

async function unlockJuryPage() {
  const j = juryState;
  const password = el.juryPassword.value;
  if (!j || !password) return;
  el.juryUnlock.disabled = true;
  try {
    const r = await sessionApi("POST", `/${encodeURIComponent(j.id)}/login`, { body: { password } });
    if (juryState !== j) return;
    if (r.status === 200) {
      saveHostCreds(j.id, { hostKey: r.data.hostKey, record: r.data.record });
      j.hostKey = r.data.hostKey;
      el.juryPassword.value = "";
      setJuryMsg("");
      updateJuryGate();
      renderJuryList();
      loadJuryRound(el.juryRound.value);
    } else {
      setJuryMsg(r.data?.error ?? `Login failed (error ${r.status}).`);
    }
  } catch {
    if (juryState === j) setJuryMsg("Couldn't reach the server.");
  } finally {
    el.juryUnlock.disabled = false;
  }
}

el.juryUnlock.addEventListener("click", unlockJuryPage);
el.juryPassword.addEventListener("keydown", (e) => {
  if (e.key === "Enter") unlockJuryPage();
});
el.juryRound.addEventListener("change", () => {
  el.juryScope.innerHTML = "";
  el.juryAthlete.value = "";
  el.juryAthleteList.innerHTML = "";
  el.juryBoulder.innerHTML = "";
  loadJuryRound(el.juryRound.value);
});
el.juryScope.addEventListener("change", fillJuryAthletes);
for (const [input, type] of [
  [el.juryAthlete, "input"],
  [el.juryBoulder, "change"],
  [el.juryGapMode, "change"],
  [el.juryPos, "input"],
  [el.juryReuse, "change"],
]) {
  input.addEventListener(type, updateJuryForm);
}
el.juryAdd.addEventListener("click", addJuryIncident);
el.juryCancel.addEventListener("click", () => {
  resetJuryEntry();
  setJuryMsg("");
});

const initial = readUrlSelection() ?? loadSelection();
if (initial?.kind === "session") {
  if (initial.control) startSessionController(initial);
  else if (initial.jury) startJuryPage(initial);
  else joinSession(initial);
} else if (initial?.host && initial?.eventId) {
  el.eventId.value = initial.eventId;
  el.host.value = initial.host;
  if (initial.kind === "training" || initial.sequence?.length) {
    // Jump straight to the board (or controller) so a bookmarked device
    // never has to see the setup screen; loadEvent() below fills the
    // dropdown in the background for when "switch round" is used later.
    startWatching(initial);
  }
  loadEvent().then(() => {
    const restoredRoundId =
      initial.kind === "training"
        ? initial.roundId
        : initial.sequence?.[0]?.id ?? initial.sequence?.[0]?.a ?? initial.sequence?.[0]?.columns?.[0]?.sequence?.[0]?.id;
    if (restoredRoundId && [...el.roundSelect.options].some((o) => o.value === restoredRoundId)) {
      el.roundSelect.value = restoredRoundId;
    }
  });
}

initHostPanel();
syncKioskView();
