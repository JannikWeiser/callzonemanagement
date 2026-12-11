// Shared sessions (ARCHITECTURE.md 6.46): a host publishes ONE plan (the
// sequence of rounds, or the columns of a Split View) and every tablet that
// opens `?s=<id>` follows it. This is the second deliberate exception to "the
// server keeps no state" (the first being the Training counter) and the
// first thing in this app with a password:
//
//   - A session is always ONE kind of plan, a Sequence (rounds, paired
//     entries, trainings, split views side by side - 6.50), so there is no
//     "type" to mix up.
//   - Anyone with the session id can WATCH (GET) - the id is the viewer's
//     only secret, tablets must open without typing anything.
//   - Changing the plan needs the host password. The server stores only a
//     scrypt hash; a successful login returns a `hostKey` (an HMAC over the
//     session id and the password hash, signed with SESSION_SECRET) that is
//     sent as `Authorization: Bearer <hostKey>` on writes.
//   - State lives in memory only. If the server restarts, tablets keep
//     showing the last plan they received, and a device that holds the host
//     credentials (record + hostKey) can restore the session under the same
//     id - which is only possible when SESSION_SECRET is set to a fixed
//     value (otherwise the per-process random secret changes on restart and
//     the old hostKeys no longer verify, so a stranger can't claim an id
//     either).
import crypto from "node:crypto";
import { promisify } from "node:util";
import express from "express";
import "./public/session-plan.js";
import { attachRechner, attachRechnerCors } from "./rechner.js";

const { validatePlan } = globalThis.SessionPlan;
const scrypt = promisify(crypto.scrypt);

const ID_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789"; // no 0/o/1/i/l
const ID_LENGTH = 8;
const ID_PATTERN = new RegExp(`^[${ID_ALPHABET}]{${ID_LENGTH}}$`);
const HEX = /^[0-9a-f]+$/;

export const DEFAULTS = {
  maxSessions: 200,
  sessionTtlMs: 24 * 60 * 60_000, // untouched (no viewer poll, no host call) for a day -> dropped
  clientTtlMs: 15_000, // a tablet polls every 5 s; 3 missed polls and it no longer counts as online
  maxClientsPerSession: 300,
  minPasswordLength: 4,
  maxPasswordLength: 100,
  loginMaxFailures: 5,
  loginLockMs: 60_000,
  createPerHour: 20,
  maxTi: 60, // technical incidents per session (open + recently done; TI-Rechner gap-only entries count too)
};

function newId() {
  let id = "";
  for (let i = 0; i < ID_LENGTH; i++) id += ID_ALPHABET[crypto.randomInt(ID_ALPHABET.length)];
  return id;
}

function safeEqualHex(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

async function hashPassword(password, saltHex) {
  const salt = saltHex ?? crypto.randomBytes(16).toString("hex");
  const hash = (await scrypt(password, Buffer.from(salt, "hex"), 64)).toString("hex");
  return { salt, hash };
}

function validRecord(record) {
  return (
    record &&
    typeof record.salt === "string" &&
    typeof record.hash === "string" &&
    record.salt.length === 32 &&
    record.hash.length === 128 &&
    HEX.test(record.salt) &&
    HEX.test(record.hash)
  );
}

/**
 * @param {object} opts
 * @param {string[]} opts.hostNames known results.info host keys
 * @param {string} [opts.secret] HMAC secret (SESSION_SECRET); random per process when omitted
 * @param {() => number} [opts.now] clock, injectable for tests
 * @param {object} [opts.limits] overrides for DEFAULTS
 * @param {(host: string, roundId: string) => Promise<string|null>} [opts.roundDiscipline]
 *   looks up a round's discipline ("Lead"/"Boulder"/"Speed") - technical
 *   incidents (6.48) are refused for anything but Lead and Boulder; without
 *   a lookup they are refused altogether
 * @param {(host: string, roundId: string) => Promise<object>} [opts.roundData]
 *   the round's results (cached) - used by the TI-Rechner connection (6.60)
 * @param {(host: string, roundId: string) => object[]} [opts.leadTempo] measured Lead tempo (6.60)
 * @param {string[]} [opts.rechnerOrigins] origins allowed to call the TI-Rechner endpoints
 */
export function createSessionRouter({ hostNames, secret, now = Date.now, limits = {}, roundDiscipline, roundData, leadTempo, rechnerOrigins }) {
  const cfg = { ...DEFAULTS, ...limits };
  const persistentSecret = Boolean(secret);
  const hmacSecret = secret || crypto.randomBytes(32).toString("hex");
  const sessions = new Map(); // id -> session
  const loginFailures = new Map(); // "id|ip" -> { fails, lockedUntil }
  const createLog = new Map(); // ip -> [timestamps]

  const hostKeyFor = (id, recordHash) =>
    crypto.createHmac("sha256", hmacSecret).update(`${id}:${recordHash}`).digest("hex");

  function evictIfFull() {
    while (sessions.size >= cfg.maxSessions) {
      let oldest = null;
      for (const s of sessions.values()) if (!oldest || s.touchedAt < oldest.touchedAt) oldest = s;
      sessions.delete(oldest.id);
    }
  }

  function cleanup() {
    const t = now();
    for (const [id, s] of sessions) if (t - s.touchedAt > cfg.sessionTtlMs) sessions.delete(id);
    for (const [key, f] of loginFailures) if (f.lockedUntil < t && t - f.lastAt > cfg.loginLockMs) loginFailures.delete(key);
    for (const [ip, stamps] of createLog) {
      const fresh = stamps.filter((x) => t - x < 3_600_000);
      if (fresh.length) createLog.set(ip, fresh);
      else createLog.delete(ip);
    }
  }
  const timer = setInterval(cleanup, 10 * 60_000);
  timer.unref();

  const router = express.Router();
  // The TI-Rechner's shared state (6.60) may be larger than a plan.
  const jsonSmall = express.json({ limit: "32kb" });
  const jsonLarge = express.json({ limit: "96kb" });
  router.use((req, res, next) => (/^\/[^/]+\/rechner\//.test(req.path) ? jsonLarge : jsonSmall)(req, res, next));
  attachRechnerCors(router, rechnerOrigins);

  // Training entries (6.47): the manual position of a Speed training that is
  // part of the plan. One counter per training round, kept per session so two
  // sessions (or the stand-alone Training mode) never share a position.
  // Everyone may READ it (tablets follow along); only a host may change it.
  const MAX_TRAINING_INDEX = 10_000;
  const trainingRoundIds = (plan) =>
    new Set(plan.kind === "watch" ? plan.sequence.filter((e) => e.type === "training").map((e) => e.id) : []);

  // Every round a technical incident can belong to: plain rounds and the
  // columns of split views (paired and training entries are Speed only).
  const planRoundIds = (plan) =>
    new Set(
      plan.sequence.flatMap((entry) =>
        entry.type === "round"
          ? [entry.id]
          : entry.type === "split"
          ? entry.columns.flatMap((column) => column.sequence.map((e) => e.id))
          : []
      )
    );

  function bad(res, status, message, extra = {}) {
    return res.status(status).set("Cache-Control", "no-store").json({ error: message, ...extra });
  }

  function publicSession(s) {
    return { id: s.id, version: s.version, plan: s.plan, ti: s.ti, tiVersion: s.tiVersion };
  }

  function requireSession(req, res, next) {
    const id = String(req.params.id ?? "");
    const s = ID_PATTERN.test(id) ? sessions.get(id) : null;
    if (!s) return bad(res, 404, "Session not found");
    req.session = s;
    next();
  }

  function requireHostKey(req, res, next) {
    const header = req.get("authorization") ?? "";
    const key = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
    if (!safeEqualHex(key, hostKeyFor(req.session.id, req.session.record.hash))) {
      return bad(res, 403, "Host password required");
    }
    next();
  }

  function normalize(planInput) {
    return validatePlan(planInput, hostNames);
  }

  // ---- create (new, or restore under an existing id) ---------------------
  router.post("/", async (req, res) => {
    const body = req.body ?? {};
    try {
      // Restore: a host device that still holds its credentials re-creates a
      // session the server forgot (restart), under the SAME id.
      if (body.id !== undefined) {
        const id = String(body.id);
        if (!ID_PATTERN.test(id)) return bad(res, 400, "Invalid session id");
        if (!validRecord(body.record)) return bad(res, 400, "Invalid credentials");
        if (!safeEqualHex(String(body.hostKey ?? ""), hostKeyFor(id, body.record.hash))) {
          return bad(res, 403, "These credentials can't restore this session");
        }
        const existing = sessions.get(id);
        const baseVersion = Math.max(1, Math.floor(Number(body.version)) || 0);
        if (existing) {
          if (existing.record.hash !== body.record.hash) return bad(res, 409, "Session id is already in use");
          existing.touchedAt = now();
          // Two host devices can both notice the restart and restore. If the
          // first one to arrive only knew an OLDER plan and nobody has
          // published since the restore, the one with the newer plan wins -
          // otherwise a stale device would silently undo the host's last
          // change. A published change always wins over any restore.
          const unpublishedSinceRestore = existing.restoredFrom != null && existing.version === existing.restoredFrom + 1;
          if (unpublishedSinceRestore && baseVersion > existing.restoredFrom) {
            const plan = normalize(body.plan);
            if (plan.host === existing.host && plan.eventId === existing.eventId) {
              existing.plan = plan;
              existing.restoredFrom = baseVersion;
              existing.version = baseVersion + 1;
              return res.set("Cache-Control", "no-store").json({ ...publicSession(existing), restored: true });
            }
          }
          return res.set("Cache-Control", "no-store").json({ ...publicSession(existing), restored: false });
        }
        const plan = normalize(body.plan);
        evictIfFull();
        const t = now();
        const session = {
          id,
          host: plan.host,
          eventId: plan.eventId,
          plan,
          // Always newer than any version a tablet may already have seen
          // (the host sends the last version it knew).
          version: baseVersion + 1,
          restoredFrom: baseVersion,
          record: { salt: body.record.salt, hash: body.record.hash },
          createdAt: t,
          touchedAt: t,
          clients: new Map(),
          training: new Map(),
          ti: [],
          tiVersion: t,
          rechner: new Map(),
        };
        sessions.set(id, session);
        return res.status(201).set("Cache-Control", "no-store").json({ ...publicSession(session), restored: true });
      }

      // New session.
      const password = body.password;
      if (typeof password !== "string" || password.length < cfg.minPasswordLength) {
        return bad(res, 400, `Password must be at least ${cfg.minPasswordLength} characters`);
      }
      if (password.length > cfg.maxPasswordLength) return bad(res, 400, "Password is too long");
      const plan = normalize(body.plan);

      const t = now();
      const stamps = (createLog.get(req.ip) ?? []).filter((x) => t - x < 3_600_000);
      if (stamps.length >= cfg.createPerHour) return bad(res, 429, "Too many sessions created, try again later");
      stamps.push(t);
      createLog.set(req.ip, stamps);

      let id = newId();
      while (sessions.has(id)) id = newId();
      const record = await hashPassword(password);
      evictIfFull();
      const session = {
        id,
        host: plan.host,
        eventId: plan.eventId,
        plan,
        version: 1,
        record,
        createdAt: t,
        touchedAt: t,
        clients: new Map(),
        training: new Map(),
        ti: [],
        tiVersion: t,
        rechner: new Map(),
      };
      sessions.set(id, session);
      res.status(201).set("Cache-Control", "no-store").json({
        ...publicSession(session),
        record,
        hostKey: hostKeyFor(id, record.hash),
      });
    } catch (err) {
      bad(res, 400, err.message || "Invalid request");
    }
  });

  // ---- viewer poll + heartbeat -------------------------------------------
  router.get("/:id", requireSession, (req, res) => {
    const s = req.session;
    const t = now();
    s.touchedAt = t;

    const clientId = String(req.query.c ?? "");
    if (/^[a-f0-9]{8,32}$/.test(clientId)) {
      const keys = String(req.query.k ?? "")
        .split(",")
        .map((k) => k.slice(0, 60))
        .filter(Boolean)
        .slice(0, 5);
      if (!s.clients.has(clientId) && s.clients.size >= cfg.maxClientsPerSession) {
        s.clients.delete(s.clients.keys().next().value);
      }
      s.clients.delete(clientId); // re-insert so the Map stays in last-seen order
      s.clients.set(clientId, { at: t, keys });
    }

    if (String(req.query.v ?? "") === String(s.version) && String(req.query.tv ?? "") === String(s.tiVersion)) {
      return res.set("Cache-Control", "no-store").json({ version: s.version, tiVersion: s.tiVersion, unchanged: true });
    }
    res.set("Cache-Control", "no-store").json(publicSession(s));
  });

  // ---- host login ----------------------------------------------------------
  router.post("/:id/login", requireSession, async (req, res) => {
    const s = req.session;
    const key = `${s.id}|${req.ip}`;
    const t = now();
    const state = loginFailures.get(key) ?? { fails: 0, lockedUntil: 0, lastAt: t };
    if (state.lockedUntil > t) {
      const retryAfterSec = Math.ceil((state.lockedUntil - t) / 1000);
      return bad(res, 429, `Too many wrong passwords, try again in ${retryAfterSec} s`, { retryAfterSec });
    }
    const password = req.body?.password;
    let ok = false;
    if (typeof password === "string" && password.length <= cfg.maxPasswordLength) {
      const { hash } = await hashPassword(password, s.record.salt);
      ok = safeEqualHex(hash, s.record.hash);
    }
    if (!ok) {
      state.fails += 1;
      state.lastAt = t;
      if (state.fails >= cfg.loginMaxFailures) {
        state.lockedUntil = t + cfg.loginLockMs;
        state.fails = 0;
      }
      loginFailures.set(key, state);
      return bad(res, 403, "Wrong password");
    }
    loginFailures.delete(key);
    s.touchedAt = t;
    res.set("Cache-Control", "no-store").json({
      ...publicSession(s),
      record: s.record,
      hostKey: hostKeyFor(s.id, s.record.hash),
    });
  });

  // ---- publish a new plan --------------------------------------------------
  router.put("/:id", requireSession, requireHostKey, (req, res) => {
    const s = req.session;
    let plan;
    try {
      plan = normalize(req.body?.plan);
    } catch (err) {
      return bad(res, 400, err.message || "Invalid plan");
    }
    if (plan.host !== s.host || plan.eventId !== s.eventId) {
      return bad(res, 400, "A session belongs to one event - this plan is for a different one");
    }
    if (Number(req.body?.baseVersion) !== s.version) {
      return bad(res, 409, "The plan was changed by someone else in the meantime", publicSession(s));
    }
    s.plan = plan;
    s.version += 1;
    s.touchedAt = now();
    // A training that is no longer in the plan loses its position - adding it
    // again starts from the beginning.
    const keep = trainingRoundIds(plan);
    for (const roundId of s.training.keys()) if (!keep.has(roundId)) s.training.delete(roundId);
    // Same for technical incidents of rounds that left the plan.
    const rounds = planRoundIds(plan);
    const kept = s.ti.filter((ti) => rounds.has(ti.roundId));
    if (kept.length !== s.ti.length) {
      s.ti = kept;
      s.tiVersion += 1;
    }
    res.set("Cache-Control", "no-store").json(publicSession(s));
  });

  // ---- training position (6.47) ----------------------------------------------
  function requireTrainingRound(req, res, next) {
    const roundId = String(req.params.roundId ?? "");
    if (!trainingRoundIds(req.session.plan).has(roundId)) return bad(res, 404, "No training for this round in the plan");
    req.roundId = roundId;
    next();
  }

  router.get("/:id/training/:roundId", requireSession, requireTrainingRound, (req, res) => {
    req.session.touchedAt = now();
    res.set("Cache-Control", "no-store").json({ index: req.session.training.get(req.roundId) ?? 0 });
  });

  // Body: { delta: <integer> } (next/back) or { set: <integer> } (restart = 0,
  // finish = the roster length, which only the controller knows).
  router.post("/:id/training/:roundId", requireSession, requireTrainingRound, requireHostKey, (req, res) => {
    const s = req.session;
    const { delta, set } = req.body ?? {};
    const current = s.training.get(req.roundId) ?? 0;
    let next;
    if (Number.isInteger(set) && delta === undefined) next = set;
    else if (Number.isInteger(delta) && set === undefined) next = current + delta;
    else return bad(res, 400, "Body must be { delta: <integer> } or { set: <integer> }");
    next = Math.min(MAX_TRAINING_INDEX, Math.max(0, next));
    s.training.set(req.roundId, next);
    s.touchedAt = now();
    res.set("Cache-Control", "no-store").json({ index: next });
  });


  // ---- technical incidents (6.48) ----------------------------------------------
  // The jury president re-starts an athlete who already climbed: an overlay
  // the tablets draw over the inferred lane (athlete `athleteId` climbs again
  // right before `beforeAthleteId`, or at the end when null). The server only
  // stores and validates it; whether it is still relevant is decided from
  // the live results on each tablet. Reads go through the viewer poll, writes
  // need the host key (the JP uses the host password).
  const numericId = (value) => {
    const id = typeof value === "number" ? String(value) : value;
    return typeof id === "string" && /^\d{1,12}$/.test(id) ? id : null;
  };
  const MAX_TI_DONE_KEPT = 10;

  function touchTi(s) {
    s.tiVersion += 1;
    s.touchedAt = now();
  }

  // Validates an incident body (create and edit share it). `own` = the
  // incident being edited (it can't be its own slot owner). Returns { fields }
  // or { error }.
  async function readTiBody(s, body, own) {
    const roundId = numericId(body.roundId);
    const athleteId = numericId(body.athleteId);
    const beforeAthleteId = body.beforeAthleteId == null ? null : numericId(body.beforeAthleteId);
    if (!roundId || !athleteId || (body.beforeAthleteId != null && !beforeAthleteId)) {
      return { error: [400, "Invalid round or athlete id"] };
    }
    if (athleteId === beforeAthleteId) return { error: [400, "The athlete can't start before themselves"] };
    const routeIds = Array.isArray(body.routeIds) ? body.routeIds.map(numericId) : [];
    if (routeIds.length < 1 || routeIds.length > 20 || routeIds.some((id) => !id) || new Set(routeIds).size !== routeIds.length) {
      return { error: [400, "Invalid route list"] };
    }
    if (!planRoundIds(s.plan).has(roundId)) return { error: [400, "This round is not part of the session's plan"] };

    let discipline = null;
    try {
      discipline = roundDiscipline ? await roundDiscipline(s.host, roundId) : null;
    } catch {
      return { error: [502, "Could not check the round with results.info, try again"] };
    }
    if (discipline !== "Lead" && discipline !== "Boulder") {
      return { error: [400, "Technical incidents exist for Lead and Boulder rounds only"] };
    }

    // Boulder (6.51): the boulder the athlete climbs again on - one of the
    // block's routes. `reuseOf`: he uses the already free slot of another
    // incident of the same block (no gap of his own). Lead has neither.
    let boulderRouteId = null;
    let reuseOf = null;
    if (discipline === "Boulder") {
      boulderRouteId = numericId(body.boulderRouteId);
      if (!boulderRouteId || !routeIds.includes(boulderRouteId)) return { error: [400, "Invalid boulder"] };
      if (body.reuseOf != null) {
        const owner = s.ti.find((x) => x.id === body.reuseOf);
        const same = owner && owner !== own && owner.roundId === roundId && owner.routeIds.join() === routeIds.join();
        if (!same || owner.reuseOf != null || owner.boulderRouteId == null || String(owner.boulderRouteId) === boulderRouteId) {
          return { error: [400, "Invalid slot to use"] };
        }
        reuseOf = owner.id;
      }
    } else if (body.boulderRouteId != null || body.reuseOf != null) {
      return { error: [400, "Boulder fields on a Lead incident"] };
    }
    return {
      fields: {
        roundId,
        routeIds: routeIds.map(Number),
        athleteId: Number(athleteId),
        beforeAthleteId: beforeAthleteId == null ? null : Number(beforeAthleteId),
        boulderRouteId: boulderRouteId ? Number(boulderRouteId) : null,
        reuseOf,
      },
    };
  }

  // An incident that leaves the list (removed, trimmed) takes its slot with it:
  // the TIs that used it keep the position it had as their own.
  const releaseUsers = (s, ti) => {
    for (const u of s.ti) {
      if (u.reuseOf === ti.id) {
        u.beforeAthleteId = ti.beforeAthleteId;
        delete u.reuseOf;
      }
    }
  };

  // Boulder fields are stored only when set, so a Lead incident keeps its old shape.
  const applyTiFields = (ti, f) => {
    Object.assign(ti, { roundId: f.roundId, routeIds: f.routeIds, athleteId: f.athleteId, beforeAthleteId: f.beforeAthleteId });
    if (f.boulderRouteId) ti.boulderRouteId = f.boulderRouteId;
    else delete ti.boulderRouteId;
    if (f.reuseOf) ti.reuseOf = f.reuseOf;
    else delete ti.reuseOf;
  };

  router.post("/:id/ti", requireSession, requireHostKey, async (req, res) => {
    const s = req.session;
    const read = await readTiBody(s, req.body ?? {}, null);
    if (read.error) return bad(res, ...read.error);
    if (s.ti.length >= cfg.maxTi) {
      const oldestDone = s.ti.findIndex((ti) => ti.done);
      if (oldestDone === -1) return bad(res, 400, "Too many open technical incidents");
      releaseUsers(s, s.ti[oldestDone]);
      s.ti.splice(oldestDone, 1);
    }
    const ti = {
      id: crypto.randomBytes(5).toString("hex"),
      createdAt: now(),
      done: false,
      no: (s.tiNo = (s.tiNo ?? 0) + 1), // stable number shown to the JP, not renumbered after a removal
    };
    applyTiFields(ti, read.fields);
    s.ti.push(ti);
    touchTi(s);
    res.status(201).set("Cache-Control", "no-store").json({ ti, tiVersion: s.tiVersion });
  });

  function requireTi(req, res, next) {
    const ti = req.session.ti.find((x) => x.id === req.params.tiId);
    if (!ti) return bad(res, 404, "Technical incident not found");
    req.ti = ti;
    next();
  }

  router.post("/:id/ti/:tiId/done", requireSession, requireHostKey, requireTi, (req, res) => {
    const s = req.session;
    if (!req.ti.done) {
      req.ti.done = true;
      // Keep a short history for the JP's list, not an ever-growing one.
      const done = s.ti.filter((ti) => ti.done);
      for (const old of done.slice(0, Math.max(0, done.length - MAX_TI_DONE_KEPT))) {
        releaseUsers(s, old);
        s.ti.splice(s.ti.indexOf(old), 1);
      }
      touchTi(s);
    }
    res.set("Cache-Control", "no-store").json({ ti: req.ti, tiVersion: s.tiVersion });
  });

  // Edit: the TI-Rechner moves "in front of start position X" when TIs are added or
  // removed there, the JP passes the new slot on here. Same checks as creating.
  router.put("/:id/ti/:tiId", requireSession, requireHostKey, requireTi, async (req, res) => {
    const s = req.session;
    const read = await readTiBody(s, req.body ?? {}, req.ti);
    if (read.error) return bad(res, ...read.error);
    if (read.fields.roundId !== req.ti.roundId || read.fields.routeIds.join() !== req.ti.routeIds.join()) {
      return bad(res, 400, "The round and the block of a TI can't change");
    }
    // another TI uses this one's slot: it must stay a valid owner
    const users = s.ti.filter((x) => x.reuseOf === req.ti.id);
    if (users.length && (read.fields.reuseOf || read.fields.boulderRouteId == null || users.some((u) => u.boulderRouteId === read.fields.boulderRouteId))) {
      return bad(res, 400, "Another TI uses this slot");
    }
    applyTiFields(req.ti, read.fields);
    touchTi(s);
    res.set("Cache-Control", "no-store").json({ ti: req.ti, tiVersion: s.tiVersion });
  });

  router.delete("/:id/ti/:tiId", requireSession, requireHostKey, requireTi, (req, res) => {
    const s = req.session;
    releaseUsers(s, req.ti);
    s.ti.splice(s.ti.indexOf(req.ti), 1);
    touchTi(s);
    res.set("Cache-Control", "no-store").json({ tiVersion: s.tiVersion });
  });

  // ---- TI-Rechner connection (6.60) -------------------------------------------
  attachRechner(router, {
    requireSession,
    requireHostKey,
    bad,
    now,
    cfg,
    roundData: roundData ?? (async () => null),
    leadTempo,
    touchTi,
    releaseUsers,
    planRoundIds,
    newTiId: () => crypto.randomBytes(5).toString("hex"),
  });

  // ---- who is online (host only) ------------------------------------------
  router.get("/:id/clients", requireSession, requireHostKey, (req, res) => {
    const s = req.session;
    const t = now();
    for (const [clientId, c] of s.clients) if (t - c.at > cfg.clientTtlMs) s.clients.delete(clientId);
    const clients = [...s.clients.values()].map((c) => ({ keys: c.keys }));
    res.set("Cache-Control", "no-store").json({ version: s.version, online: clients.length, clients });
  });

  // JSON error responses for malformed/oversized bodies (express.json would
  // otherwise answer with an HTML error page).
  router.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    bad(res, err.status === 413 ? 413 : 400, "Invalid request");
  });

  router.sessions = sessions;
  router.cleanup = cleanup;
  router.persistentSecret = persistentSecret;
  return router;
}
