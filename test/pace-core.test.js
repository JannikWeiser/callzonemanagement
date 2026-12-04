// Tests fuer Pace (public/pace/pace-core.js) - unabhaengig von app.js.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import "../public/pace/pace-core.js";

const C = globalThis.PaceCore;
const dir = path.dirname(fileURLToPath(import.meta.url));
const fixture = (name) => JSON.parse(readFileSync(path.join(dir, "fixtures", name), "utf8"));
const clone = (o) => JSON.parse(JSON.stringify(o));

const DAY = "2026-12-05";
const at = (hhmm, sec = 0) => C.parseClock(DAY, hhmm) + sec * 1000;

function mkPlan(blocks, extra = {}) {
  return C.validatePlan({ v: 1, host: "stage", eventId: "1594", day: DAY, dur: { training: 60, quali: 90, final: 120 }, warn: 30, alarm: 60, blocks, ...extra });
}

// ------------------------------------------------------------ Daten -------

test("Quali: Heat-Anzahl = Starter der laengsten Lane, fertige Runde komplett", () => {
  const q = fixture("speed-quali.json");
  const n = C.qualiHeatCount(q);
  assert.equal(n, 21);
  assert.deepEqual(C.qualiProgress(q), { known: true, total: 21, done: 21, complete: true });
});

test("Quali: laufende Runde nimmt den langsameren Lane-Stand (gemeinsamer Index)", () => {
  const q = clone(fixture("speed-quali.json"));
  q.status = "active";
  const [laneA, laneB] = q.routes.map((r) => r.id);
  const posOn = (a, rid) => a.route_start_positions.find((p) => p.route_id === rid)?.position;
  // Lane A bis Position 8 bestaetigt, Lane B bis Position 3 (wie ARCHITECTURE 5.7).
  for (const entry of q.ranking) {
    const sl = q.startlist.find((s) => s.athlete_id === entry.athlete_id);
    for (const asc of entry.ascents ?? []) {
      const limit = asc.route_id === laneA ? 8 : asc.route_id === laneB ? 3 : 0;
      asc.status = posOn(sl, asc.route_id) <= limit ? "confirmed" : "pending";
    }
  }
  const p = C.qualiProgress(q);
  assert.equal(p.done, 3);
  assert.equal(p.complete, false);
  q.status = "pending";
  assert.equal(C.qualiProgress(q).done, 0);
});

test("Finale: Stufen-Fortschritt aus echten Heats (13739: 1/8 fertig, 1/4 laeuft)", () => {
  const f = fixture("speed-final.json");
  const p8 = C.stageProgress(f, "1/8");
  assert.equal(p8.total, 8);
  assert.equal(p8.complete, true);
  const p4 = C.stageProgress(f, "1/4");
  assert.equal(p4.total, 4);
  assert.ok(p4.done < 4);
  const p2 = C.stageProgress(f, "1/2");
  assert.equal(p2.done, 0);
  assert.equal(p2.complete, false);
});

test("Finale: fehlende Stufe im echten Baum gilt als erledigt, noch kein Baum = unbekannt", () => {
  const f = fixture("speed-final.json");
  assert.deepEqual(C.stageProgress(f, "1/16"), { known: true, total: 0, done: 0, complete: true, missing: true });
  assert.equal(C.stageProgress({ status: "pending" }, "1/8").known, false);
});

test("Finalbaum schaetzen: Quote nach Regelwerk B 2.3", () => {
  assert.equal(C.finalQuota(3, 2), 0);
  assert.equal(C.finalQuota(4, 2), 4);
  assert.equal(C.finalQuota(15, 2), 8);
  assert.equal(C.finalQuota(16, 2), 16);
  assert.equal(C.finalQuota(40, 2), 16);
  assert.equal(C.finalQuota(40, 4), 32);
  const sum = (s) => s.stages.reduce((a, [, n]) => a + n, 0);
  assert.equal(sum(C.finalStages(null, 21, 2)), 16);
  assert.equal(sum(C.finalStages(null, 9, 2)), 8);
  assert.equal(sum(C.finalStages(null, 5, 2)), 4);
  assert.equal(sum(C.finalStages(null, 16, 4)), 7);
  assert.equal(sum(C.finalStages(null, 32, 4)), 15);
  const real = C.finalStages(fixture("speed-final.json"), 3, 2);
  assert.equal(real.estimated, false);
  assert.equal(sum(real), 16);
});

// ------------------------------------------------------------ Ablauf ------

test("Ablauf erzeugen: Training, Quali, Finale, Praesentation vor dem kleinen Finale", () => {
  const cats = [
    { name: "Damen", qualiId: 1, finalId: 2, qualiCount: 10, stages: C.finalStages(null, 10, 2).stages },
    { name: "Herren", qualiId: 3, finalId: 4, qualiCount: 20, stages: C.finalStages(null, 20, 2).stages },
  ];
  const blocks = C.generateBlocks(cats, { training: true, presentation: { before: "Small Final", min: 5 }, medal: "perCat" });
  const labels = blocks.map(C.blockLabel);
  assert.deepEqual(labels, [
    "Training Damen", "Training Herren", "Qualifikation Damen", "Qualifikation Herren",
    "Viertelfinale Damen", "Halbfinale Damen", "Präsentation Damen", "Kleines Finale Damen", "Finale Damen",
    "Achtelfinale Herren", "Viertelfinale Herren", "Halbfinale Herren", "Präsentation Herren", "Kleines Finale Herren", "Finale Herren",
  ]);
  const grouped = C.generateBlocks(cats, { training: false, presentation: { before: "none", min: 0 }, medal: "grouped" }).map(C.blockLabel);
  assert.deepEqual(grouped.slice(-4), ["Kleines Finale Damen", "Kleines Finale Herren", "Finale Damen", "Finale Herren"]);
});

test("Soll-Zeiten: Heats aneinander, feste Startzeit setzt neu an", () => {
  const plan = mkPlan([
    { t: "quali", round: 1, n: 4, start: "09:00" }, // 4 x 90 s = 6 min
    { t: "break", name: "Pause", min: 10 },
    { t: "stage", round: 2, stage: "1/2", n: 2, start: "10:00" },
  ]);
  const s = C.buildSchedule(plan);
  assert.equal(s.blocks[0].end, at("09:06"));
  assert.equal(s.blocks[1].start, at("09:06"));
  assert.equal(s.blocks[1].end, at("09:16"));
  assert.equal(s.blocks[2].start, at("10:00"));
  assert.equal(s.end, at("10:04"));
});

// --------------------------------------------------------- Abweichung -----

const p = (done, complete = false, extra = {}) => ({ known: true, total: null, done, complete, ...extra });

test("Abweichung: vor Beginn, im Zeitfenster, Verzug, Vorsprung", () => {
  const plan = mkPlan([{ t: "quali", round: 1, n: 10, start: "09:00" }]);
  // Noch nichts passiert, 08:50 -> 10 min Vorsprung bis zum Soll-Start
  let ev = C.evaluate(plan, [p(0)], at("08:50"));
  assert.equal(ev.deviation, 10 * 60_000);
  // 09:01 Heat 1 laeuft noch, Fenster 09:00-09:01:30 -> im Plan
  ev = C.evaluate(plan, [p(0)], at("09:01"));
  assert.equal(ev.deviation, 0);
  assert.equal(ev.current.heat, 1);
  // 09:03, Heat 1 immer noch nicht fertig -> 1:30 hinter dem Plan
  ev = C.evaluate(plan, [p(0)], at("09:03"));
  assert.equal(ev.deviation, -90_000);
  assert.equal(C.level(ev.deviation, plan), "alarm");
  assert.equal(C.level(-40_000, plan), "warn");
  assert.equal(C.level(-10_000, plan), "ok");
  assert.equal(C.level(5_000, plan), "ahead");
  // 09:03, schon 4 Heats fertig -> Heat 5 soll 09:06 starten -> 3 min vor dem Plan
  ev = C.evaluate(plan, [p(4)], at("09:03"));
  assert.equal(ev.deviation, 3 * 60_000);
  assert.equal(ev.projectedEnd, at("09:15") - 3 * 60_000);
});

test("Abweichung: mehr echte Heats als geplant (Re-Run) kosten Zeit", () => {
  const plan = mkPlan([
    { t: "stage", round: 2, stage: "1/2", n: 2, start: "10:00" },
    { t: "stage", round: 2, stage: "Final", n: 1 },
  ]);
  // 2 geplante Heats bis 10:04, 10:05 laeuft noch ein dritter (Zusatz-)Heat
  const ev = C.evaluate(plan, [p(2, false), p(0)], at("10:05"));
  assert.equal(ev.current.overtime, true);
  assert.equal(ev.deviation, -60_000);
});

test("Abweichung: fehlende Finalstufe (weniger Finalisten) bringt Vorsprung, blockiert aber keine andere Kategorie", () => {
  const plan = mkPlan([
    { t: "stage", round: 2, stage: "1/8", cat: "Damen", n: 8, start: "10:00" }, // bis 10:16
    { t: "stage", round: 4, stage: "1/8", cat: "Herren", n: 8 }, // bis 10:32 - Herren haben nur 1/4
    { t: "stage", round: 2, stage: "1/4", cat: "Damen", n: 4 }, // bis 10:40
  ]);
  const missing = p(0, true, { missing: true, total: 0 });
  // Damen-1/8 laeuft (3 fertig), Herren-1/8 fehlt im Baum: aktuell bleibt Damen 1/8
  let ev = C.evaluate(plan, [p(3), missing, p(0)], at("10:05"));
  assert.equal(ev.current.blockIndex, 0);
  assert.equal(ev.current.heat, 4);
  // Damen-1/8 fertig um 10:15 -> Herren-1/8 wird uebersprungen, Damen 1/4 Soll 10:32
  ev = C.evaluate(plan, [p(8, true), missing, p(0)], at("10:15"));
  assert.equal(ev.current.blockIndex, 2);
  assert.equal(ev.deviation, 17 * 60_000);
});

test("Abweichung: Fortschritt in einem spaeteren Block zaehlt alles davor als erledigt", () => {
  const plan = mkPlan([
    { t: "training", round: 1, n: 10, start: "09:00" },
    { t: "quali", round: 1, n: 10 },
  ]);
  // Niemand hat den Training-Zaehler bedient, die Quali hat schon 2 Heats
  const ev = C.evaluate(plan, [null, p(2)], at("09:13"));
  assert.equal(ev.current.blockIndex, 1);
  assert.equal(ev.current.heat, 3);
  // Heat 3 der Quali: Soll 09:13-09:14:30 -> im Plan
  assert.equal(ev.deviation, 0);
});

test("Pause/Praesentation ist aktuell, bis der naechste Block Fortschritt hat", () => {
  const plan = mkPlan([
    { t: "stage", round: 2, stage: "1/2", n: 2, start: "10:00" },
    { t: "break", name: "Präsentation", min: 5 },
    { t: "stage", round: 2, stage: "Final", n: 1 },
  ]);
  let ev = C.evaluate(plan, [p(2, true), null, p(0)], at("10:06"));
  assert.equal(ev.current.isBreak, true);
  assert.equal(ev.current.label, "Präsentation");
  assert.equal(ev.deviation, 0);
  ev = C.evaluate(plan, [p(2, true), null, p(1, true)], at("10:12"));
  assert.equal(ev.finished, true);
});

test("Feste Startzeit: warten auf den Start ist Vorsprung", () => {
  const plan = mkPlan([
    { t: "quali", round: 1, n: 2, start: "09:00" },
    { t: "stage", round: 2, stage: "1/2", n: 2, start: "15:00" },
  ]);
  const ev = C.evaluate(plan, [p(2, true), p(0)], at("14:50"));
  assert.equal(ev.current.waitingForFixedStart, true);
  assert.equal(ev.deviation, 10 * 60_000);
});

test("Plan im Link: hin und zurueck, inklusive Umlaute; ungueltige Plaene werden abgelehnt", async () => {
  const plan = mkPlan([{ t: "break", name: "Präsentation Ü17", min: 5, start: "09:00" }], { cz: "abc123" });
  const back = await C.decodePlan(await C.encodePlan(plan));
  assert.deepEqual(back, plan);
  assert.throws(() => C.validatePlan({ ...plan, host: "evil.example" }));
  assert.throws(() => C.validatePlan({ ...plan, blocks: [{ t: "quali", round: "1/../x" }] }));
});

test("Formatierung der Abweichung", () => {
  assert.equal(C.formatDeviation(-165_000), "−2:45");
  assert.equal(C.formatDeviation(90_000), "+1:30");
  assert.equal(C.formatDeviation(0), "±0:00");
  assert.equal(C.formatDeviation(null), "–");
});

test("Abweichung ueber einer Stunde mit Stunden", () => {
  assert.equal(C.formatDeviation(7_793_000), "+2:09:53");
});

test("Link fuer einen ganzen Tag bleibt kurz genug fuer einen QR-Code", async () => {
  const cats = ["Damen", "Herren", "U17 w", "U17 m", "U15 w", "U15 m"].map((name, i) => ({ name, qualiId: 13000 + i, finalId: 14000 + i, qualiCount: 24, stages: C.finalStages(null, 24, 2).stages }));
  const blocks = C.generateBlocks(cats, { training: true, presentation: { before: "Small Final", min: 5 }, medal: "perCat" });
  blocks[0].start = "09:00";
  const plan = mkPlan(blocks);
  const link = await C.encodePlan(plan);
  assert.ok(link.startsWith("z"));
  assert.ok(link.length < 1500, `Link ${link.length} Zeichen`);
  assert.deepEqual(await C.decodePlan(link), plan);
});

test("Athleten im Heat: Quali je Lane, Finale aus dem Heat, offene Paarung leer", () => {
  const q = fixture("speed-quali.json");
  const quali = C.heatAthletes(q, { t: "quali" }, 0);
  assert.deepEqual(quali.map((a) => a.lane), ["A", "B"]);
  assert.equal(quali[0].name, "CURIE Paul");
  assert.notEqual(quali[1].name, quali[0].name);
  const f = fixture("speed-final.json");
  const heat = C.heatAthletes(f, { t: "stage", stage: "1/4" }, 0);
  assert.equal(heat.length, 2);
  assert.deepEqual(heat.map((a) => a.lane), ["A", "B"]);
  assert.ok(heat.every((a) => a.name === a.name.split(" ")[0].toUpperCase() + a.name.slice(a.name.indexOf(" "))));
  assert.deepEqual(C.heatAthletes(f, { t: "stage", stage: "1/2" }, 0), []);
  assert.deepEqual(C.heatAthletes(q, { t: "break" }, 0), []);
});
