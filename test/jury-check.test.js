// Plausibility check of the JP form (ARCHITECTURE.md 6.57): is the athlete of a
// Boulder TI due on another boulder when the slot comes? Runs the real
// tiScheduleClash() of public/app.js against the frozen snapshot of the real
// two-course round 13711 (A1-A3 / B1-B2, start positions = one shared interval
// clock: 103 KANT = A1 3, A2 5, A3 7, B1 23, B2 25). The positions used below
// are the answers of the TI-Rechner (k = max(2(N-B)+2, 2+2(B-1)), N = boulders
// of the course) - this check never calculates them, it only compares.
import test from "node:test";
import assert from "node:assert/strict";
import { loadApp, plain } from "./helpers/app-harness.js";
import { loadFixture } from "./helpers/rounds.js";

const app = loadApp();
const round = loadFixture("boulder-two-courses");
const groups = plain(app.fn("collectRouteGroups")(round));
const course = (letter) => groups.find((g) => g.groupName.endsWith(letter)).routes;
const route = (name) => round.routes.find((r) => r.name === name);
const id = (bib) => round.startlist.find((a) => String(a.bib) === String(bib)).athlete_id;
const atA1 = (pos) => round.startlist.find((a) => a.route_start_positions.find((p) => p.route_id === route("A1").id).position === pos).athlete_id;
const atB1 = (pos) => round.startlist.find((a) => a.route_start_positions.find((p) => p.route_id === route("B1").id).position === pos).athlete_id;
const clash = (...args) => plain(app.fn("tiScheduleClash")(round, ...args));

test("two courses: the JP blocks are the courses (A1-A3, B1-B2), not all 5 boulders", () => {
  assert.deepEqual(groups.map((g) => g.routes.map((r) => r.name)), [["A1", "A2", "A3"], ["B1", "B2"]]);
});

test("TI-Rechner answers inside one course leave a rest interval - no warning", () => {
  // 103 at A2 (interval 5): slot in front of A1 position 7, passes A2 in interval 9; own A3 = 7
  assert.equal(clash(course("A"), id(103), route("A2").id, atA1(7)), null);
  // 103 at A1 (interval 3): in front of A1 position 9
  assert.equal(clash(course("A"), id(103), route("A1").id, atA1(9)), null);
  // 118 at A3 (interval 22): in front of A1 position 24; own B1 = 38
  assert.equal(clash(course("A"), id(118), route("A3").id, atA1(24)), null);
  // 134 (starts on course B) at B2 (interval 20): in front of B1 position 22; own A1 = 34
  assert.equal(clash(course("B"), id(134), route("B2").id, atB1(22)), null);
});

test("a mistyped position without a rest interval is reported", () => {
  // 103 at A1, typed 8 instead of 9: the slot passes A1 in interval 8, own A3 = 7
  const c = clash(course("A"), id(103), route("A1").id, atA1(8));
  assert.deepEqual({ ...c, routeId: c.routeId === route("A3").id }, { routeId: true, own: 7, slot: 8, end: false });
});

test("end of the start list of one course collides with the other course", () => {
  // 118 starts on course A; course A ends at A3 in interval 40 -> slot 41; 118 climbs B2 in 40
  const c = clash(course("A"), id(118), route("A3").id, null, [], false);
  assert.deepEqual({ ...c, routeId: c.routeId === route("B2").id }, { routeId: true, own: 40, slot: 41, end: true });
  // 136 starts on course B; course B ends at B2 in interval 40 -> slot 41; 136 climbs A3 in 40
  assert.equal(clash(course("B"), id(136), route("B2").id, null, [], false).routeId, route("A3").id);
  // 134: own A3 = 38, three intervals before - fine
  assert.equal(clash(course("B"), id(134), route("B2").id, null, [], false), null);
});

test("earlier gaps of the same course delay the slot, never the other course", () => {
  // one earlier gap on course A: the end slot comes one interval later (42), 118's B2 (40) is not moved
  assert.equal(clash(course("A"), id(118), route("A3").id, null, [atA1(2)], false), null);
  // ...and the athlete's own boulders of the course move with it: typo 8 + gap in front of 2 -> own A3 8, slot 9
  const c = clash(course("A"), id(103), route("A1").id, atA1(8), [atA1(2)]);
  assert.deepEqual([c.own, c.slot], [8, 9]);
  // a gap behind the slot changes nothing
  assert.deepEqual(plain(clash(course("A"), id(103), route("A1").id, atA1(8), [atA1(30)])).slot, 8);
});

test("a TI that uses another one's slot is checked at that slot", () => {
  // owner: gap in front of A1 position 24 -> passes A2 in interval 26; 103 climbs B2 in 25
  const c = clash(course("A"), id(103), route("A2").id, atA1(24), [atA1(24)], false);
  assert.deepEqual({ ...c, routeId: c.routeId === route("B2").id }, { routeId: true, own: 25, slot: 26, end: false });
  // 101 (B1 21, B2 23) in the same slot: nothing next to 26
  assert.equal(clash(course("A"), id(101), route("A2").id, atA1(24), [atA1(24)], false), null);
});
