// Connection to the TI-Rechner (ti.comptools.cloud), ARCHITECTURE.md 6.60.
//
// The TI-Rechner stays a stand-alone static page. Once a device "connects" to a
// session (session id + host password, like the JP page), three things run
// through these endpoints - all host-key only, all mounted under
// /api/session/:id/rechner and open to the TI-Rechner's origin via CORS:
//
//  1. Shared calculator state: several phones of the same jury calculate on
//     ONE list of TIs. The server stores the TI-Rechner's state per round and
//     discipline as an opaque JSON blob with a version (optimistic locking, a
//     stale base version gets 409 + the current state - the device re-applies
//     its own pending operations on top). The server never interprets it: the
//     TI-Rechner is the only calculator (6.51).
//  2. Start list: blocks (course/group of a Boulder round, routes of a Lead
//     round) with "Order" positions, bibs and names, so the TI-Rechner can show
//     the name next to a bib and fill bib <-> start position.
//  3. "Send to Callzone": the TI-Rechner sends the wall entries it calculated, in
//     its own terms (course, boulder number, start position, "in front of start
//     position X"). The server resolves them to results.info ids and replaces
//     the round's TI-Rechner incidents in one go (all or nothing).
//
// Plus, for Lead, the measured average time per athlete (lead-tempo.js).

const DEFAULT_ORIGINS = ["https://ti.comptools.cloud", "http://localhost:8765", "http://127.0.0.1:8765"];
const MAX_STATE_BYTES = 60_000;
const MAX_STATES_PER_SESSION = 40;
const MAX_ENTRIES = 40;
const DISCS = { L: "Lead", B: "Boulder" };
const EXT = /^[A-Za-z0-9.:_-]{1,40}$/;

// ---- blocks of a round -------------------------------------------------------
// Mirrors collectRouteGroups()/groupRoutesByCoursePrefix() in public/app.js
// (test/rechner.test.js checks both give the same routes for every fixture).
// Boulder: one block per course/starting group (or all boulders); Lead: one
// block per route. A block's start position ("Order" in the TI-Rechner) is the
// position on its FIRST route - the same rule as the JP form (6.51).
function routeGroups(round) {
  if (round.routes?.length) {
    if (round.discipline === "Boulder") {
      const parsed = round.routes.map((r) => {
        const m = /^([A-Za-z]+)\d+$/.exec(r.name);
        return m ? { route: r, prefix: m[1].toUpperCase() } : null;
      });
      if (!parsed.some((p) => p === null)) {
        const prefixes = [...new Set(parsed.map((p) => p.prefix))].sort();
        if (prefixes.length >= 2) {
          return prefixes.map((prefix) => ({
            groupName: `Course ${prefix}`,
            routes: parsed.filter((p) => p.prefix === prefix).map((p) => p.route),
          }));
        }
      }
    }
    return [{ groupName: null, routes: round.routes }];
  }
  if (round.starting_groups?.length) {
    return round.starting_groups.map((g) => ({ groupName: g.name, routes: g.routes ?? [] }));
  }
  return [];
}

const posOn = (athlete, routeId) => athlete.route_start_positions?.find((p) => p.route_id === routeId)?.position ?? null;

function athletesOn(round, routeId) {
  return (round.startlist ?? [])
    .map((a) => ({ a, pos: posOn(a, routeId) }))
    .filter((x) => Number.isInteger(x.pos))
    .sort((x, y) => x.pos - y.pos);
}

export function roundBlocks(round) {
  const groups = routeGroups(round).filter((g) => g.routes.length);
  const blocks =
    round.discipline === "Lead"
      ? groups.flatMap((g) => g.routes).map((r) => ({ name: `Route ${r.name}`, routes: [r] }))
      : groups.map((g) => ({ name: g.groupName ?? "All boulders", routes: g.routes }));
  return blocks.map((b, i) => ({
    course: round.discipline === "Boulder" && blocks.length > 1 ? String.fromCharCode(65 + i) : null,
    name: b.name,
    routes: b.routes.map((r) => ({ id: r.id, name: String(r.name) })),
    athletes: athletesOn(round, b.routes[0].id).map(({ a, pos }) => ({
      pos,
      id: a.athlete_id,
      bib: a.bib != null && a.bib !== "" ? String(a.bib) : null,
      first: a.firstname ?? null,
      last: a.lastname ?? (a.firstname ? null : a.name ?? null),
    })),
  }));
}

// "In front of start position X" -> the athlete at X on the block's first route,
// or the next one behind it (X itself may be a non-starter); behind the last
// athlete means the end of the start list. Same as juryAnchor() in app.js.
function anchorAt(block, pos) {
  const exact = block.athletes.find((x) => x.pos === pos);
  if (exact) return exact;
  return block.athletes.find((x) => x.pos > pos) ?? null;
}

const hashOf = (text) => {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h * 33) ^ text.charCodeAt(i)) >>> 0;
  return h.toString(36);
};

const roundName = (data, id) => (data ? `${data.category ?? ""} – ${data.round ?? ""}`.replace(/^ – | – $/g, "").trim() || `Round ${id}` : `Round ${id}`);

// The canonical form of an entry - stored as `rin` so the TI-Rechner can tell
// whether what the wall shows is what it calculates now.
function canonEntry(disc, e) {
  const before = e.before?.end ? { end: true } : e.before?.reuse != null ? { reuse: String(e.before.reuse) } : { pos: e.before?.pos };
  return disc === "B"
    ? { ext: e.ext, course: e.course ?? null, boulder: e.boulder ?? null, pos: e.pos ?? null, bib: e.bib ?? null, gapOnly: !!e.gapOnly, before }
    : { ext: e.ext, route: e.route ?? "", pos: e.pos ?? null, bib: e.bib ?? null, before };
}

// Resolves one entry to the fields of an incident. Returns { fields } or { error }.
function resolveEntry(disc, round, blocks, e) {
  const posInt = (v) => (Number.isInteger(v) && v >= 1 && v <= 9999 ? v : null);
  const label = typeof e.label === "string" ? e.label.slice(0, 40) : e.ext;
  const err = (de, en) => ({ error: { ext: e.ext, label, de, en } });
  let block;
  if (disc === "B") {
    if (blocks.length > 1 && !e.course) {
      return err(
        "Die Runde hat mehrere Kurse/Gruppen – im TI-Rechner die Vorlage „Qualifikation B (Flash)“ wählen und den Kurs angeben.",
        "The round has several courses/groups – choose the template “Qualification B (flash)” in the TI Calculator and set the course."
      );
    }
    block = e.course ? blocks.find((b) => b.course === e.course) ?? (blocks.length === 1 && e.course === "A" ? blocks[0] : null) : blocks[0];
    if (!block) return err(`Kurs ${e.course} gibt es in dieser Runde nicht.`, `There is no course ${e.course} in this round.`);
  } else {
    const want = String(e.route ?? "").trim().replace(/^route\s*/i, "").toLowerCase();
    block = want ? blocks.find((b) => b.routes[0].name.toLowerCase() === want) : blocks.length === 1 ? blocks[0] : null;
    if (!block) {
      const names = blocks.map((b) => b.routes[0].name).join(", ");
      return err(`Route angeben (${names}).`, `Enter the route (${names}).`);
    }
  }
  const fields = { routeIds: block.routes.map((r) => r.id), boulderRouteId: null, athleteId: null, beforeAthleteId: null, gapOnly: false };
  if (disc === "B") {
    if (e.gapOnly) {
      fields.gapOnly = true;
    } else {
      const route = block.routes[(posInt(e.boulder) ?? 0) - 1];
      if (!route) return err(`Boulder ${e.boulder} gibt es in diesem Block nicht.`, `There is no boulder ${e.boulder} in this block.`);
      fields.boulderRouteId = route.id;
    }
  }
  if (!fields.gapOnly) {
    const bib = typeof e.bib === "string" && e.bib ? e.bib.toLowerCase() : null;
    const pos = posInt(e.pos);
    const byBib = bib ? block.athletes.filter((a) => a.bib != null && a.bib.toLowerCase() === bib) : [];
    const byPos = pos ? block.athletes.find((a) => a.pos === pos) : null;
    const athlete = byBib.length === 1 ? byBib[0] : byPos;
    if (!athlete) {
      return bib && !pos
        ? err(`Bib ${e.bib} steht nicht in der Startliste.`, `Bib ${e.bib} is not in the start list.`)
        : err(`Startposition ${pos ?? "?"} steht nicht in der Startliste.`, `Start position ${pos ?? "?"} is not in the start list.`);
    }
    fields.athleteId = athlete.id;
  }
  if (e.before?.reuse != null) {
    fields.reuseExt = String(e.before.reuse);
  } else if (!e.before?.end) {
    const pos = posInt(e.before?.pos);
    if (!pos) return err("Position für die Lücke fehlt.", "Position of the gap missing.");
    const anchor = anchorAt(block, pos);
    fields.beforeAthleteId = anchor ? anchor.id : null;
    if (fields.gapOnly && !anchor) return { skip: true }; // an empty place at the very end means nothing
    if (anchor && anchor.id === fields.athleteId) {
      return err("Der Athlet kann nicht vor sich selbst starten – Startposition prüfen.", "The athlete can't start in front of themselves – check the start position.");
    }
  } else if (fields.gapOnly) {
    return { skip: true };
  }
  return { fields };
}

/**
 * CORS for the TI-Rechner - only for its own paths and the login it needs. Must
 * be registered BEFORE the session routes (Express runs them in order).
 */
export function attachRechnerCors(router, allowed) {
  const origins = new Set(allowed ?? DEFAULT_ORIGINS);
  // CORS for the TI-Rechner (and only for these paths + the login it needs).
  router.use((req, res, next) => {
    if (!/^\/[^/]+\/(rechner(\/|$)|login$)/.test(req.path)) return next();
    const origin = req.get("origin");
    if (origin && origins.has(origin)) {
      res.set("Access-Control-Allow-Origin", origin);
      res.set("Vary", "Origin");
      res.set("Access-Control-Allow-Headers", "Authorization, Content-Type");
      res.set("Access-Control-Allow-Methods", "GET, POST, PUT, OPTIONS");
      res.set("Access-Control-Max-Age", "600");
    }
    if (req.method === "OPTIONS") return res.status(204).end();
    next();
  });

}

/**
 * Adds the TI-Rechner endpoints to the session router.
 * deps: { requireSession, requireHostKey, bad, now, cfg, roundData, leadTempo, touchTi, releaseUsers, planRoundIds, newTiId }
 */
export function attachRechner(router, deps) {
  const { requireSession, requireHostKey, bad, now, cfg, roundData, leadTempo, touchTi, releaseUsers, planRoundIds, newTiId } = deps;

  const send = (res, body, status = 200) => res.status(status).set("Cache-Control", "no-store").json(body);
  const stateOf = (s) => (s.rechner ??= new Map());
  const discOf = (value) => (value === "L" || value === "B" ? value : null);

  async function loadRound(s, roundId) {
    try {
      return await roundData(s.host, roundId);
    } catch {
      return null;
    }
  }

  function requireRound(req, res, next) {
    const roundId = String(req.params.roundId ?? "");
    if (!/^\d{1,12}$/.test(roundId) || !planRoundIds(req.session.plan).has(roundId)) {
      return bad(res, 404, "This round is not part of the session's plan");
    }
    req.roundId = roundId;
    next();
  }

  // The session's Lead/Boulder rounds (for the connect window).
  router.get("/:id/rechner", requireSession, requireHostKey, async (req, res) => {
    const s = req.session;
    s.touchedAt = now();
    const ids = [...planRoundIds(s.plan)];
    const rounds = await Promise.all(
      ids.map(async (id) => {
        const data = await loadRound(s, id);
        return { id, name: roundName(data, id), discipline: data?.discipline ?? null };
      })
    );
    send(res, { id: s.id, rounds: rounds.filter((r) => r.discipline === "Lead" || r.discipline === "Boulder") });
  });

  // Poll of one round: start list (only when changed), shared state (only when
  // changed), the round's TI-Rechner incidents on the wall, Lead tempo.
  router.get("/:id/rechner/:roundId", requireSession, requireHostKey, requireRound, async (req, res) => {
    const s = req.session;
    const disc = discOf(req.query.disc);
    if (!disc) return bad(res, 400, "disc must be L or B");
    s.touchedAt = now();
    const data = await loadRound(s, req.roundId);
    const out = { round: { id: req.roundId, name: roundName(data, req.roundId), discipline: data?.discipline ?? null } };
    if (data) {
      const blocks = roundBlocks(data);
      const hash = hashOf(JSON.stringify(blocks));
      out.hash = hash;
      if (String(req.query.h ?? "") !== hash) out.blocks = blocks;
      if (data.discipline === "Lead" && leadTempo) out.tempo = leadTempo(s.host, req.roundId);
    } else {
      out.error = "results.info not reachable";
    }
    const st = stateOf(s).get(`${disc}:${req.roundId}`);
    out.state = !st ? { version: 0 } : String(req.query.v ?? "") === String(st.version) ? { version: st.version, unchanged: true } : { version: st.version, data: st.data };
    out.wall = s.ti
      .filter((ti) => ti.source === "ti-rechner" && ti.roundId === req.roundId && ti.disc === disc)
      .map((ti) => ({ ext: ti.ext, no: ti.no, done: ti.done, rin: ti.rin }));
    out.tiVersion = s.tiVersion;
    send(res, out);
  });

  // Shared state: replace when the base version matches (else 409 + current).
  router.put("/:id/rechner/:roundId/state", requireSession, requireHostKey, requireRound, (req, res) => {
    const s = req.session;
    const disc = discOf(req.body?.disc);
    const payload = req.body?.data;
    if (!disc || !payload || typeof payload !== "object" || Array.isArray(payload)) return bad(res, 400, "Body must be { disc, baseVersion, data }");
    if (JSON.stringify(payload).length > MAX_STATE_BYTES) return bad(res, 413, "State too large");
    const key = `${disc}:${req.roundId}`;
    const map = stateOf(s);
    const cur = map.get(key);
    const base = Number(req.body?.baseVersion) || 0;
    if ((cur?.version ?? 0) !== base) return send(res, { error: "Changed by another device", version: cur?.version ?? 0, data: cur?.data ?? null }, 409);
    if (!cur && map.size >= MAX_STATES_PER_SESSION) {
      let oldest = null;
      for (const [k, v] of map) if (!oldest || v.at < oldest[1].at) oldest = [k, v];
      map.delete(oldest[0]);
    }
    // Versions start at the clock (like tiVersion), so a restarted server never
    // hands out a number a device already holds for other data.
    const t = now();
    const version = cur ? cur.version + 1 : Math.max(t, (s.rechnerVersionFloor ?? 0) + 1);
    s.rechnerVersionFloor = version;
    map.set(key, { version, data: payload, at: t });
    s.touchedAt = t;
    send(res, { version });
  });

  // "Send to Callzone": the full list of this round's TI-Rechner entries.
  router.put("/:id/rechner/:roundId/wall", requireSession, requireHostKey, requireRound, async (req, res) => {
    const s = req.session;
    const disc = discOf(req.body?.disc);
    const entries = req.body?.entries;
    if (!disc || !Array.isArray(entries) || entries.length > MAX_ENTRIES) return bad(res, 400, "Body must be { disc, entries: [...] }");
    const exts = new Set();
    for (const e of entries) {
      if (!e || typeof e !== "object" || !EXT.test(String(e.ext ?? "")) || exts.has(e.ext)) return bad(res, 400, "Invalid entry");
      exts.add(e.ext);
    }
    const data = await loadRound(s, req.roundId);
    if (!data) return bad(res, 502, "Could not read the round from results.info, try again");
    if (data.discipline !== DISCS[disc]) return bad(res, 400, `This round is not a ${DISCS[disc]} round`);
    const blocks = roundBlocks(data);
    if (!blocks.length) return bad(res, 400, "The round has no routes yet");

    const errors = [];
    const resolved = [];
    for (const e of entries) {
      const r = resolveEntry(disc, data, blocks, e);
      if (r.error) errors.push(r.error);
      else if (!r.skip) resolved.push({ e, f: r.fields });
    }
    // a slot can only be used if it is sent too and has a gap of its own
    for (const x of resolved) {
      if (x.f.reuseExt == null) continue;
      const owner = resolved.find((o) => o.e.ext === x.f.reuseExt);
      const ok = owner && owner !== x && owner.f.reuseExt == null && owner.f.routeIds.join() === x.f.routeIds.join() && owner.f.boulderRouteId !== x.f.boulderRouteId;
      if (!ok) errors.push({ ext: x.e.ext, label: x.e.label ?? x.e.ext, de: "Der mitgenutzte Slot fehlt.", en: "The slot it uses is missing." });
    }
    if (errors.length) return send(res, { error: "Some entries could not be resolved", errors }, 400);

    const mine = (ti) => ti.source === "ti-rechner" && ti.roundId === req.roundId && ti.disc === disc;
    const existing = new Map(s.ti.filter(mine).map((ti) => [ti.ext, ti]));
    const keepCount = s.ti.filter((ti) => !mine(ti)).length + [...existing.values()].filter((ti) => ti.done && !exts.has(ti.ext)).length;
    if (keepCount + resolved.length > cfg.maxTi) return bad(res, 400, "Too many technical incidents in this session");

    // remove the open ones that are no longer sent (a done one stays as history)
    for (const ti of existing.values()) {
      if (!exts.has(ti.ext) && !ti.done) {
        releaseUsers(s, ti);
        s.ti.splice(s.ti.indexOf(ti), 1);
      }
    }
    // create/update in the TI-Rechner's order: the wall draws incidents in front
    // of the same athlete by createdAt, so keep it in the order sent
    const base = Math.min(now(), ...[...existing.values()].map((ti) => ti.createdAt));
    const byExt = new Map();
    resolved.forEach(({ e, f }, i) => {
      let ti = existing.get(e.ext);
      if (!ti) {
        ti = { id: newTiId(), done: false, no: (s.tiNo = (s.tiNo ?? 0) + 1), source: "ti-rechner", ext: e.ext, disc };
        s.ti.push(ti);
      }
      ti.createdAt = base + i;
      ti.roundId = req.roundId;
      ti.routeIds = f.routeIds.map(Number);
      ti.athleteId = f.athleteId == null ? null : Number(f.athleteId);
      ti.beforeAthleteId = f.beforeAthleteId == null ? null : Number(f.beforeAthleteId);
      ti.label = typeof e.label === "string" ? e.label.slice(0, 40) : null;
      ti.rin = JSON.stringify(canonEntry(disc, e));
      if (f.boulderRouteId != null) ti.boulderRouteId = Number(f.boulderRouteId);
      else delete ti.boulderRouteId;
      if (f.gapOnly) ti.gapOnly = true;
      else delete ti.gapOnly;
      delete ti.reuseOf;
      byExt.set(e.ext, { ti, f });
    });
    for (const { ti, f } of byExt.values()) if (f.reuseExt != null) ti.reuseOf = byExt.get(f.reuseExt).ti.id;
    touchTi(s);
    send(res, {
      tiVersion: s.tiVersion,
      wall: s.ti.filter(mine).map((ti) => ({ ext: ti.ext, no: ti.no, done: ti.done, rin: ti.rin })),
    });
  });
}

export const _test = { canonEntry, resolveEntry, anchorAt, routeGroups };
