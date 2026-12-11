// TI-Rechner connection (ARCHITECTURE.md 6.60): blocks/start lists, shared
// state, "Send to Callzone", CORS, gap-only slots on the wall, Lead tempo.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import { createSessionRouter } from "../sessions.js";
import { roundBlocks } from "../rechner.js";
import { createLeadTempo } from "../lead-tempo.js";
import { loadApp, plain } from "./helpers/app-harness.js";

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "fixtures");
const fixture = (name) => JSON.parse(fs.readFileSync(path.join(dir, name), "utf8"));
const FIXTURES = fs.readdirSync(dir).filter((f) => f.endsWith(".json"));
const ROUNDS = Object.fromEntries(FIXTURES.map((f) => fixture(f)).map((d) => [String(d.id), d]));
const ORIGIN = "https://ti.comptools.cloud";

async function boot({ clock = 1_000_000 } = {}) {
  const state = { t: clock };
  const router = createSessionRouter({
    hostNames: ["prod", "stage"],
    now: () => state.t,
    roundDiscipline: async (host, id) => ROUNDS[id]?.discipline ?? null,
    roundData: async (host, id) => structuredClone(ROUNDS[id] ?? null),
    leadTempo: () => [{ routeId: 1, name: "1", sec: 300, n: 4 }],
  });
  const app = express();
  app.use("/api/session", router);
  const server = await new Promise((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  const base = `http://127.0.0.1:${server.address().port}/api/session`;
  const call = async (method, p, { body, key, origin } = {}) => {
    const res = await fetch(`${base}${p}`, {
      method,
      headers: { "Content-Type": "application/json", ...(key ? { Authorization: `Bearer ${key}` } : {}), ...(origin ? { Origin: origin } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await res.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {}
    return { status: res.status, json, headers: res.headers };
  };
  const created = await call("POST", "/", {
    body: { password: "geheim", plan: { kind: "watch", host: "stage", eventId: "1594", sequence: ["13712", "13711", "13682", "13719"].map((id) => ({ type: "round", id })), showNextPreview: true } },
  });
  return { call, state, id: created.json.id, key: created.json.hostKey, close: () => new Promise((r) => server.close(r)), router };
}

test("roundBlocks: same route groups as the app's collectRouteGroups for every fixture", () => {
  const app = loadApp();
  for (const f of FIXTURES) {
    const round = fixture(f);
    if (round.discipline === "Speed") continue;
    const appGroups = plain(app.fn("collectRouteGroups")(round)).map((g) => g.routes.map((r) => r.id));
    const blocks = roundBlocks(round);
    const mine = round.discipline === "Lead" ? [blocks.flatMap((b) => b.routes.map((r) => r.id))] : blocks.map((b) => b.routes.map((r) => r.id));
    const theirs = round.discipline === "Lead" ? [appGroups.flat()] : appGroups;
    assert.deepEqual(mine, theirs, f);
  }
});

test("roundBlocks: start positions on the block's first route, courses lettered", () => {
  const two = roundBlocks(fixture("boulder-two-courses.json"));
  assert.deepEqual(two.map((b) => b.course), ["A", "B"]);
  assert.equal(two[0].athletes[0].pos, 1);
  assert.equal(two[0].athletes[0].bib, "101");
  assert.equal(two[0].athletes[0].last, "POPPER");
  const one = roundBlocks(fixture("boulder-1-group.json"));
  assert.equal(one.length, 1);
  assert.equal(one[0].course, null);
  assert.deepEqual(one[0].athletes.slice(0, 2).map((a) => [a.pos, a.bib]), [[1, "201"], [2, "202"]]);
  const lead = roundBlocks(fixture("lead-2-routes.json"));
  assert.deepEqual(lead.map((b) => b.routes[0].name), ["1", "2"]);
  assert.equal(lead[1].athletes[0].bib, "411"); // BUCK is first on route 2
});

test("CORS: only for the TI-Rechner's origin and only on its paths", async () => {
  const s = await boot();
  try {
    const pre = await s.call("OPTIONS", `/${s.id}/rechner`, { origin: ORIGIN });
    assert.equal(pre.status, 204);
    assert.equal(pre.headers.get("access-control-allow-origin"), ORIGIN);
    assert.match(pre.headers.get("access-control-allow-headers"), /Authorization/);
    const login = await s.call("POST", `/${s.id}/login`, { origin: ORIGIN, body: { password: "geheim" } });
    assert.equal(login.status, 200);
    assert.equal(login.headers.get("access-control-allow-origin"), ORIGIN);
    const other = await s.call("GET", `/${s.id}/rechner`, { origin: "https://evil.example", key: s.key });
    assert.equal(other.headers.get("access-control-allow-origin"), null);
    const plain = await s.call("GET", `/${s.id}`, { origin: ORIGIN });
    assert.equal(plain.headers.get("access-control-allow-origin"), null);
  } finally {
    await s.close();
  }
});

test("rounds list and poll need the host key; Speed is left out", async () => {
  const s = await boot();
  try {
    assert.equal((await s.call("GET", `/${s.id}/rechner`)).status, 403);
    const list = await s.call("GET", `/${s.id}/rechner`, { key: s.key });
    assert.deepEqual(list.json.rounds.map((r) => [r.id, r.discipline]), [["13712", "Boulder"], ["13711", "Boulder"], ["13682", "Lead"]]);
    const poll = await s.call("GET", `/${s.id}/rechner/13682?disc=L`, { key: s.key });
    assert.equal(poll.status, 200);
    assert.equal(poll.json.blocks.length, 2);
    assert.deepEqual(poll.json.tempo, [{ routeId: 1, name: "1", sec: 300, n: 4 }]);
    assert.deepEqual(poll.json.state, { version: 0 });
    const again = await s.call("GET", `/${s.id}/rechner/13682?disc=L&h=${poll.json.hash}`, { key: s.key });
    assert.equal(again.json.blocks, undefined, "unchanged start list is not sent again");
    assert.equal((await s.call("GET", `/${s.id}/rechner/99?disc=L`, { key: s.key })).status, 404);
  } finally {
    await s.close();
  }
});

test("shared state: optimistic versions, 409 returns the current state", async () => {
  const s = await boot();
  try {
    const p = `/${s.id}/rechner/13712/state`;
    const a = await s.call("PUT", p, { key: s.key, body: { disc: "B", baseVersion: 0, data: { tis: [1] } } });
    assert.equal(a.status, 200);
    const v1 = a.json.version;
    assert.ok(v1 >= 1_000_000, "versions start at the clock");
    const stale = await s.call("PUT", p, { key: s.key, body: { disc: "B", baseVersion: 0, data: { tis: [2] } } });
    assert.equal(stale.status, 409);
    assert.deepEqual(stale.json.data, { tis: [1] });
    assert.equal(stale.json.version, v1);
    const b = await s.call("PUT", p, { key: s.key, body: { disc: "B", baseVersion: v1, data: { tis: [1, 2] } } });
    assert.equal(b.json.version, v1 + 1);
    const poll = await s.call("GET", `/${s.id}/rechner/13712?disc=B&v=${v1}`, { key: s.key });
    assert.deepEqual(poll.json.state, { version: v1 + 1, data: { tis: [1, 2] } });
    const same = await s.call("GET", `/${s.id}/rechner/13712?disc=B&v=${v1 + 1}`, { key: s.key });
    assert.deepEqual(same.json.state, { version: v1 + 1, unchanged: true });
    // Lead and Boulder of the same round are separate
    assert.deepEqual((await s.call("GET", `/${s.id}/rechner/13712?disc=L`, { key: s.key })).json.state, { version: 0 });
    assert.equal((await s.call("PUT", p, { key: s.key, body: { disc: "X", baseVersion: 0, data: {} } })).status, 400);
    assert.equal((await s.call("PUT", p, { body: { disc: "B", baseVersion: 0, data: {} } })).status, 403);
  } finally {
    await s.close();
  }
});

const wall = (s, roundId, disc, entries) => s.call("PUT", `/${s.id}/rechner/${roundId}/wall`, { key: s.key, body: { disc, entries } });

test("send: Boulder entries are resolved to ids, reuse and gap-only slots included", async () => {
  const s = await boot();
  try {
    const entries = [
      { ext: "u1", label: "Bib 201", course: null, boulder: 2, pos: 1, bib: "201", gapOnly: false, before: { pos: 9 } },
      { ext: "u2", label: "TI 2", course: null, boulder: 4, pos: 3, bib: null, gapOnly: false, before: { reuse: "u1" } },
      { ext: "u3.4", label: "TI 3", course: null, boulder: null, pos: null, bib: null, gapOnly: true, before: { pos: 12 } },
      { ext: "u4", label: "TI 4", course: null, boulder: 5, pos: 21, bib: null, gapOnly: false, before: { end: true } },
    ];
    const r = await wall(s, "13712", "B", entries);
    assert.equal(r.status, 200, JSON.stringify(r.json));
    const ti = s.router.sessions.get(s.id).ti;
    const by = Object.fromEntries(ti.map((x) => [x.ext, x]));
    const round = ROUNDS["13712"];
    const at = (pos) => round.startlist.find((a) => a.route_start_positions.find((p) => p.route_name === "1").position === pos).athlete_id;
    assert.equal(by.u1.athleteId, 9316);
    assert.equal(by.u1.beforeAthleteId, at(9));
    assert.equal(by.u1.boulderRouteId, round.routes[1].id);
    assert.equal(by.u2.reuseOf, by.u1.id);
    assert.equal(by.u2.athleteId, at(3));
    assert.equal(by.u3_4, undefined);
    assert.equal(by["u3.4"].gapOnly, true);
    assert.equal(by["u3.4"].athleteId, null);
    assert.equal(by["u3.4"].beforeAthleteId, at(12));
    assert.equal(by.u4.beforeAthleteId, null);
    assert.equal(by.u1.label, "Bib 201");
    // order of the batch is the wall order for incidents in front of the same athlete
    assert.ok(by.u1.createdAt < by.u2.createdAt && by.u2.createdAt < by["u3.4"].createdAt);
    // the poll reports what is on the wall, in the canonical form
    const poll = await s.call("GET", `/${s.id}/rechner/13712?disc=B`, { key: s.key });
    assert.deepEqual(JSON.parse(poll.json.wall.find((w) => w.ext === "u1").rin), { ext: "u1", course: null, boulder: 2, pos: 1, bib: "201", gapOnly: false, before: { pos: 9 } });
    // the viewer poll carries them like any TI
    const view = await s.call("GET", `/${s.id}`);
    assert.equal(view.json.ti.length, 4);

    // sending again: updated in place (same id/no), the one left out is removed
    const no1 = by.u1.no;
    const r2 = await wall(s, "13712", "B", [{ ...entries[0], before: { pos: 10 } }]);
    assert.equal(r2.status, 200);
    const after = s.router.sessions.get(s.id).ti;
    assert.equal(after.length, 1);
    assert.equal(after[0].no, no1);
    assert.equal(after[0].beforeAthleteId, at(10));

    // "TI done" in the Callzone stays done when the TI-Rechner sends again
    after[0].done = true;
    await wall(s, "13712", "B", [{ ...entries[0], before: { pos: 11 } }]);
    assert.equal(s.router.sessions.get(s.id).ti[0].done, true);
    // ... and is kept as history when it is no longer sent
    await wall(s, "13712", "B", []);
    assert.equal(s.router.sessions.get(s.id).ti.length, 1);
  } finally {
    await s.close();
  }
});

test("send: all or nothing - one bad entry changes nothing and is named", async () => {
  const s = await boot();
  try {
    await wall(s, "13712", "B", [{ ext: "a", label: "TI 1", course: null, boulder: 2, pos: 1, bib: null, before: { pos: 9 } }]);
    const bad = await wall(s, "13712", "B", [
      { ext: "a", label: "TI 1", course: null, boulder: 2, pos: 1, bib: null, before: { pos: 9 } },
      { ext: "b", label: "Bib 999", course: null, boulder: 2, pos: null, bib: "999", before: { pos: 9 } },
      { ext: "c", label: "TI 3", course: null, boulder: 9, pos: 2, bib: null, before: { pos: 9 } },
      { ext: "d", label: "TI 4", course: null, boulder: 3, pos: 2, bib: null, before: { reuse: "zz" } },
    ]);
    assert.equal(bad.status, 400);
    assert.deepEqual(bad.json.errors.map((e) => e.ext), ["b", "c", "d"]);
    assert.match(bad.json.errors[0].de, /Bib 999/);
    assert.equal(s.router.sessions.get(s.id).ti.length, 1);
    // two courses: the course is needed, and picks the block
    const two = await wall(s, "13711", "B", [{ ext: "x", label: "TI 1", course: null, boulder: 1, pos: 1, bib: null, before: { pos: 5 } }]);
    assert.equal(two.status, 400);
    const okB = await wall(s, "13711", "B", [{ ext: "x", label: "TI 1", course: "B", boulder: 1, pos: 21, bib: null, before: { end: true } }]);
    assert.equal(okB.status, 200, JSON.stringify(okB.json));
    const x = s.router.sessions.get(s.id).ti.find((t) => t.ext === "x");
    assert.deepEqual(x.routeIds, ROUNDS["13711"].routes.filter((r) => r.name.startsWith("B")).map((r) => r.id));
    // wrong discipline
    assert.equal((await wall(s, "13712", "L", [])).status, 400);
  } finally {
    await s.close();
  }
});

test("send: Lead entries by route name, bib or start position", async () => {
  const s = await boot();
  try {
    const r = await wall(s, "13682", "L", [
      { ext: "l1", label: "Bib 411", route: "2", pos: null, bib: "411", before: { pos: 4 } },
      { ext: "l2", label: "TI 2", route: "Route 1", pos: 1, bib: null, before: { end: true } },
    ]);
    assert.equal(r.status, 200, JSON.stringify(r.json));
    const by = Object.fromEntries(s.router.sessions.get(s.id).ti.map((x) => [x.ext, x]));
    const round = ROUNDS["13682"];
    assert.equal(by.l1.athleteId, 9346);
    assert.deepEqual(by.l1.routeIds, [round.routes[1].id]);
    assert.equal(by.l1.boulderRouteId, undefined);
    assert.equal(by.l2.athleteId, 9334);
    const noRoute = await wall(s, "13682", "L", [{ ext: "l3", label: "TI 3", route: "", pos: 1, bib: null, before: { pos: 4 } }]);
    assert.equal(noRoute.status, 400);
    assert.match(noRoute.json.errors[0].de, /Route angeben \(1, 2\)/);
  } finally {
    await s.close();
  }
});

test("wall overlay: a gap-only slot is an empty place on every boulder", () => {
  const { applyTechnicalIncidents } = globalThis.SessionPlan ?? loadApp().ctx.SessionPlan;
  const a = (id) => ({ athlete_id: id, name: `A${id}` });
  const lane = { atWall: a(1), onDeck: a(2), queue: [a(3), a(4)], finished: false };
  const gap = { id: "g", routeIds: [10, 11], athleteId: null, beforeAthleteId: 3, gapOnly: true, createdAt: 1, done: false };
  for (const routeId of [10, 11]) {
    const out = applyTechnicalIncidents(lane, { incidents: [gap], routeId, athleteById: (id) => (id == null ? null : a(id)) });
    assert.deepEqual(plain(out.queue[0]), { tiGap: true }, `route ${routeId}`);
  }
  // a TI that uses the gap-only slot replaces the empty place on its own boulder
  const user = { id: "u", routeIds: [10, 11], athleteId: 7, beforeAthleteId: null, boulderRouteId: 11, reuseOf: "g", createdAt: 2, done: false };
  const on11 = applyTechnicalIncidents(lane, { incidents: [gap, user], routeId: 11, athleteById: a });
  assert.equal(on11.queue[0].athlete_id, 7);
  assert.equal(on11.queue[1].athlete_id, 3);
  const on10 = applyTechnicalIncidents(lane, { incidents: [gap, user], routeId: 10, athleteById: a });
  assert.deepEqual(plain(on10.queue[0]), { tiGap: true });
});

test("lead tempo: median gap between observed starts, bursts and the first look ignored", () => {
  const clock = { t: 0 };
  const tempo = createLeadTempo({ now: () => clock.t });
  const routes = [{ id: 1, name: "1" }];
  const data = (started) => ({ discipline: "Lead", routes, ranking: [...Array(12)].map((_, i) => ({ athlete_id: i + 1, ascents: [{ route_id: 1, status: i < started ? "confirmed" : "pending" }] })) });
  tempo.observe("r", data(2)); // already started: no time known
  assert.deepEqual(tempo.tempo("r"), [{ routeId: 1, name: "1", sec: null, n: 0 }]);
  const steps = [300, 330, 280, 5, 310]; // seconds; 5 s = burst entry
  let started = 2;
  for (const sec of steps) {
    clock.t += sec * 1000;
    started += 1;
    tempo.observe("r", data(started));
  }
  // starts at 300, 630, 910, 915, 1225 -> gaps 330, 280, (5), 310 -> median 310
  assert.deepEqual(tempo.tempo("r"), [{ routeId: 1, name: "1", sec: 310, n: 3 }]);
  tempo.observe("x", { discipline: "Boulder", routes, ranking: [] });
  assert.deepEqual(tempo.tempo("x"), []);
});
