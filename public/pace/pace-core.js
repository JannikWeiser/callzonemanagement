// Pace - Zeitplan-Abgleich fuer Speed-Wettkaempfe (Logik ohne DOM).
//
// Eigenstaendige Seite unter /pace/, die nur den Proxy-Server von Callzone
// Management mitbenutzt (/api/event, /api/round, /api/training). Nichts aus
// public/app.js wird geladen oder veraendert. Die Speed-Heat-Regeln unten sind
// bewusst eine KOPIE der live erprobten Callzone-Logik (app.js:
// heatIsDone/ascentHasResult/ascentIsAutoDecided/findCurrentHeatIndex/
// findCurrentIndex/speedQualificationSharedIndex, ARCHITECTURE.md 5.5 + 5.7),
// damit Pace unabhaengig bleibt. Wer dort einen Fehler behebt, prueft hier mit.
//
// Laeuft im Browser (globalThis.PaceCore) und in Node (Tests).

(function (root) {
  "use strict";

  // ---------------------------------------------------------------- Heats --

  const DONE_STATUSES = new Set(["confirmed", "locked"]);

  // Gleiche Regel wie Callzone findCurrentIndex(): max(letztes "active",
  // letztes bestaetigtes + 1) - eine Luecke (No-Show, spaet erfasst) blockiert nicht.
  function findCurrentIndex(items, isActive, isConfirmed) {
    let lastActive = -1;
    let lastConfirmed = -1;
    items.forEach((item, i) => {
      if (isActive(item)) lastActive = i;
      if (isConfirmed(item)) lastConfirmed = i;
    });
    return Math.max(lastActive, lastConfirmed + 1);
  }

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

  // Anzahl Heats einer Quali (= Training im Quali-Format): Position k auf allen
  // Lanes startet gleichzeitig, also so viele Heats wie die laengste Lane Starter hat.
  function qualiHeatCount(round) {
    const routes = round?.routes ?? [];
    return Math.max(0, ...routes.map((r) => orderedAthletesForRoute(round, r).length));
  }

  function laneCount(round) {
    return (round?.routes ?? []).length || 2;
  }

  // Quali-Fortschritt: gemeinsamer Index ueber alle Lanes (Math.min, wie
  // Callzone speedQualificationSharedIndex()). done = Heats vor dem aktuellen.
  function qualiProgress(round) {
    const total = qualiHeatCount(round);
    if (!round || round.status === "pending") return { known: true, total, done: 0, complete: false };
    if (round.status === "finished") return { known: true, total, done: total, complete: total > 0 };
    const indices = (round.routes ?? []).map((route) => {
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
    });
    const done = Math.min(total, indices.length ? Math.min(...indices) : 0);
    return { known: true, total, done, complete: total > 0 && done >= total };
  }

  // Ein Heat ist bereit, sobald die Paarung feststeht (Speed 2: 2 Athleten).
  // Speed 4 (4 Lanes) ist mit echten Daten noch NICHT geprueft: dort reicht
  // jede belegte Paarung ab 2 Athleten.
  function heatIsReady(heat) {
    return (heat.athletes?.length ?? 0) >= 2;
  }
  function ascentHasResult(ascent) {
    if (ascent?.dnf === true) return true; // Sturz: diese Lane ist fertig
    return (ascent?.time_ms ?? 0) > 0;
  }
  function ascentIsAutoDecided(ascent) {
    // Fehlstart oder "NOT STARTED" entscheidet ein Speed-2-Race sofort (Wildcard).
    return ascent?.dns === true || ascent?.formatted_ascent_score === "NOT STARTED";
  }
  function heatIsDone(heat) {
    if (!heatIsReady(heat)) return false;
    const ascents = heat.athletes.map((a) => a.ascents?.[0]);
    if (heat.athletes.length === 2) {
      // Speed 2: exakt die Callzone-Regel.
      if (ascents.some(ascentIsAutoDecided)) return true;
      return ascents.every(ascentHasResult);
    }
    // Speed 4 (ungeprueft): jede Lane hat ein Ergebnis oder ist ausgeschieden.
    return ascents.every((a) => ascentHasResult(a) || ascentIsAutoDecided(a));
  }
  function findCurrentHeatIndex(heats) {
    let lastDone = -1;
    heats.forEach((h, i) => {
      if (heatIsDone(h)) lastDone = i;
    });
    return lastDone + 1;
  }

  // Fortschritt einer Finalstufe ("1/8", "1/4", "1/2", "Small Final", "Final").
  // known=false: Baum noch nicht erzeugt (Quali laeuft noch). Existiert der Baum,
  // aber nicht diese Stufe (weniger Finalisten als geplant), gilt sie als erledigt.
  function stageProgress(round, stageName) {
    const stages = round?.speed_elimination_stages ?? [];
    if (!stages.length) return { known: false, total: null, done: 0, complete: false };
    const stage = stages.find((s) => s.stage_name === stageName);
    if (!stage) return { known: true, total: 0, done: 0, complete: true, missing: true };
    const heats = stage.heats ?? [];
    const done = findCurrentHeatIndex(heats);
    return { known: true, total: heats.length, done, complete: heats.length > 0 && done >= heats.length };
  }

  function trainingProgress(index, total) {
    const done = Math.max(0, Math.min(index ?? 0, total ?? 0));
    return { known: true, total, done, complete: (total ?? 0) > 0 && (index ?? 0) >= total };
  }

  // ------------------------------------------------- Athleten im Heat -----

  // "NACHNAME Vorname" wie auf den Callzone-Karten.
  function athleteName(a) {
    if (!a) return "";
    const n = `${(a.lastname ?? "").toUpperCase()} ${a.firstname ?? ""}`.trim();
    return n || a.name || "";
  }

  // Wer im Heat mit dem 0-basierten Index `index` startet, je Lane:
  // [{ lane: "A", name }]. Quali/Training: Position index+1 auf jeder Lane
  // (gleichzeitig, siehe qualiHeatCount). Finale: die Athleten des Heats der
  // Stufe; leer, solange die Paarung noch nicht feststeht.
  function heatAthletes(round, block, index) {
    if (!round || !block || block.t === "break" || index == null || index < 0) return [];
    if (block.t === "stage") {
      const stage = (round.speed_elimination_stages ?? []).find((s) => s.stage_name === block.stage);
      const heat = stage?.heats?.[index];
      return (heat?.athletes ?? [])
        .map((a) => ({ lane: a.route_name ?? "", name: athleteName(a) }))
        .sort((x, y) => x.lane.localeCompare(y.lane));
    }
    return [...(round.routes ?? [])]
      .sort((x, y) => String(x.name).localeCompare(String(y.name)))
      .map((route) => ({ lane: String(route.name ?? ""), name: athleteName(orderedAthletesForRoute(round, route)[index]) }))
      .filter((x) => x.name);
  }

  // ------------------------------------------------------- Finalbaum ------

  // Quote nach Regelwerk Anhang B 2.3. Speed-4-Baeume unter 16 sind im
  // Regelwerk nicht abgebildet - hier nur grob geschaetzt.
  function finalQuota(validCount, lanes) {
    if (lanes >= 4 && validCount >= 32) return 32;
    if (validCount >= 16) return 16;
    if (validCount >= 8) return 8;
    if (validCount >= 4) return 4;
    return 0;
  }

  const BRACKETS = {
    2: {
      16: [["1/8", 8], ["1/4", 4], ["1/2", 2], ["Small Final", 1], ["Final", 1]],
      8: [["1/4", 4], ["1/2", 2], ["Small Final", 1], ["Final", 1]],
      4: [["1/2", 2], ["Small Final", 1], ["Final", 1]],
    },
    4: {
      32: [["1/8", 8], ["1/4", 4], ["1/2", 2], ["Final", 1]],
      16: [["1/4", 4], ["1/2", 2], ["Final", 1]],
      8: [["1/2", 2], ["Final", 1]],
      4: [["Final", 1]],
    },
  };

  // Stufen einer Finalrunde: echte Daten, falls der Baum schon existiert,
  // sonst Schaetzung aus der Starterzahl der Quali.
  function finalStages(finalRound, qualiCount, lanes) {
    const real = finalRound?.speed_elimination_stages ?? [];
    if (real.length) return { estimated: false, stages: real.map((s) => [s.stage_name, (s.heats ?? []).length]) };
    const l = lanes >= 4 ? 4 : 2;
    return { estimated: true, stages: BRACKETS[l][finalQuota(qualiCount, l)] ?? [] };
  }

  // --------------------------------------------------------- Plan ---------

  // Plan (im Link gespeichert):
  // { v, host, eventId, day:"YYYY-MM-DD", cz:<Callzone-Session-ID|null>,
  //   dur:{training,quali,final} (Sekunden pro Heat), warn, alarm (Sekunden),
  //   blocks:[{ t:"training"|"quali"|"stage"|"break", round, stage, cat, n, start:"HH:MM"|null, min, name }] }

  const STAGE_LABEL = { "1/8": "Achtelfinale", "1/4": "Viertelfinale", "1/2": "Halbfinale", "Small Final": "Kleines Finale", Final: "Finale" };

  function blockLabel(b) {
    if (b.t === "break") return b.name || "Pause";
    const cat = b.cat ? ` ${b.cat}` : "";
    if (b.t === "training") return `Training${cat}`;
    if (b.t === "quali") return `Qualifikation${cat}`;
    return `${STAGE_LABEL[b.stage] ?? b.stage}${cat}`;
  }

  // cats: [{ name, qualiId, finalId, qualiCount, lanes, stages:[[name,heats]] }] in gewuenschter Reihenfolge
  // opts: { training:boolean, presentation:{ before:"1/2"|"Small Final"|"Final"|"none", min }, medal:"perCat"|"grouped" }
  function generateBlocks(cats, opts) {
    const blocks = [];
    if (opts.training) {
      for (const c of cats) if (c.qualiId) blocks.push({ t: "training", round: c.qualiId, cat: c.name, n: c.qualiCount });
    }
    for (const c of cats) if (c.qualiId) blocks.push({ t: "quali", round: c.qualiId, cat: c.name, n: c.qualiCount });

    const isMedal = (s) => s === "Small Final" || s === "Final";
    const finals = [];
    if (opts.medal === "grouped") {
      for (const c of cats) for (const [s, n] of c.stages) if (!isMedal(s)) finals.push({ t: "stage", round: c.finalId, stage: s, cat: c.name, n });
      for (const medal of ["Small Final", "Final"]) {
        for (const c of cats) for (const [s, n] of c.stages) if (s === medal) finals.push({ t: "stage", round: c.finalId, stage: s, cat: c.name, n });
      }
    } else {
      for (const c of cats) for (const [s, n] of c.stages) finals.push({ t: "stage", round: c.finalId, stage: s, cat: c.name, n });
    }

    const pres = opts.presentation;
    if (pres && pres.before !== "none" && pres.min > 0) {
      for (const c of cats) {
        const names = c.stages.map(([s]) => s);
        // Speed 4 hat kein kleines Finale: dann vor das Finale.
        const target = names.includes(pres.before) ? pres.before : names.includes("Final") ? "Final" : null;
        if (!target) continue;
        const idx = finals.findIndex((b) => b.cat === c.name && b.stage === target);
        if (idx >= 0) finals.splice(idx, 0, { t: "break", name: `Präsentation ${c.name}`, min: pres.min, cat: c.name });
      }
    }
    return blocks.concat(finals).map((b) => ({ start: null, ...b }));
  }

  function parseClock(day, hhmm) {
    if (!hhmm) return null;
    const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm);
    if (!m) return null;
    const [y, mo, d] = day.split("-").map(Number);
    return new Date(y, mo - 1, d, Number(m[1]), Number(m[2]), 0, 0).getTime();
  }

  function heatSeconds(plan, b) {
    if (b.t === "training") return plan.dur.training;
    if (b.t === "quali") return plan.dur.quali;
    return plan.dur.final;
  }

  // Soll-Zeiten: jede Einheit (Heat oder Pause) mit geplantem Start/Ende (ms).
  // Ein Block mit fester Startzeit beginnt genau dann; sonst direkt nach dem
  // vorherigen. overlap=true, wenn die feste Startzeit vor dem Ende des
  // vorherigen Blocks liegt (Plan zu knapp).
  function buildSchedule(plan) {
    let cursor = null;
    const blocks = plan.blocks.map((b, i) => {
      const fixed = parseClock(plan.day, b.start);
      const start = fixed ?? cursor ?? Date.now();
      const overlap = fixed != null && cursor != null && fixed < cursor;
      const unitMs = b.t === "break" ? Math.max(0, b.min || 0) * 60_000 : heatSeconds(plan, b) * 1000;
      const count = b.t === "break" ? 1 : Math.max(0, b.n | 0);
      const units = [];
      for (let k = 0; k < count; k++) units.push({ block: i, k, start: start + k * unitMs, end: start + (k + 1) * unitMs });
      cursor = start + count * unitMs;
      return { index: i, start, end: cursor, overlap, units, count };
    });
    return { blocks, end: cursor };
  }

  // progress[i]: { known, total, done, complete } je Block (Pausen: null).
  // Ergebnis: wo der Wettkampf steht und die Abweichung zum Plan in ms
  // (positiv = vor dem Plan, negativ = dahinter).
  //
  // Regeln:
  //  - Der Plan ist eingefroren (Heat-Anzahl n je Block wie geplant). Mehr echte
  //    Heats (Tie-Break, Re-Run) kosten Zeit, weniger (DNS, kleinerer Baum)
  //    bringen Zeit - genau das soll der Balken zeigen.
  //  - Massgeblich ist der LETZTE Block mit Fortschritt; alles davor gilt als
  //    erledigt (ein vergessener Training-Zaehler oder ein haengender Heat
  //    blockiert nicht).
  //  - Abweichung am aktuellen Heat: vor seinem Soll-Start = Vorsprung,
  //    innerhalb seines Zeitfensters = 0, danach = Verzug.
  function evaluate(plan, progress, now) {
    const sched = buildSchedule(plan);
    const B = plan.blocks;
    // Eine Stufe, die es im echten Baum nicht gibt (missing), ist zwar erledigt,
    // beweist aber keinen Fortschritt - sonst wuerde z. B. das fehlende 1/8 der
    // Herren das noch laufende 1/8 der Damen als erledigt markieren.
    let last = -1;
    for (let i = 0; i < B.length; i++) {
      const p = progress[i];
      if (p && (p.done > 0 || (p.complete && !p.missing))) last = i;
    }

    const lastUnitEnd = sched.end;
    let cur = null; // { block, unit, virtual }

    if (last === -1) {
      cur = firstUnitFrom(sched, 0, progress);
    } else {
      const p = progress[last];
      const sb = sched.blocks[last];
      if (p.complete) {
        cur = firstUnitFrom(sched, last + 1, progress);
      } else if (p.done < sb.count) {
        cur = { block: last, unit: sb.units[p.done], virtual: false };
      } else {
        // Mehr echte Heats als geplant: Zeitfenster ist aufgebraucht.
        const t = sb.end;
        cur = { block: last, unit: { block: last, k: sb.count, start: t, end: t }, virtual: true };
      }
    }

    if (!cur) {
      return { finished: true, schedule: sched, planEnd: lastUnitEnd, deviation: null, current: null };
    }

    const u = cur.unit;
    let deviation;
    if (now < u.start) deviation = u.start - now;
    else if (now <= u.end) deviation = 0;
    else deviation = -(now - u.end);

    const b = B[cur.block];
    const p = progress[cur.block];
    const nextIdx = nextBlockWithUnits(sched, cur.block + 1, progress);
    return {
      finished: false,
      schedule: sched,
      planEnd: lastUnitEnd,
      projectedEnd: lastUnitEnd - deviation,
      deviation,
      current: {
        blockIndex: cur.block,
        block: b,
        label: blockLabel(b),
        isBreak: b.t === "break",
        heat: b.t === "break" ? null : Math.min(cur.virtual ? (p?.done ?? 0) + 1 : u.k + 1, Math.max(p?.total ?? 0, sched.blocks[cur.block].count, 1)),
        heats: b.t === "break" ? null : Math.max(p?.total ?? 0, sched.blocks[cur.block].count),
        overtime: cur.virtual,
        unitStart: u.start,
        unitEnd: u.end,
        waitingForFixedStart: u.k === 0 && !!b.start && now < u.start && !(p && p.done > 0),
        started: !!(p && (p.done > 0 || p.complete)),
      },
      next: nextIdx == null ? null : { blockIndex: nextIdx, label: blockLabel(B[nextIdx]), start: sched.blocks[nextIdx].start },
    };
  }

  // Erster Block ab `from` mit geplanten Einheiten, der nicht schon erledigt ist
  // (fehlende Finalstufen werden uebersprungen).
  function firstUnitFrom(sched, from, progress) {
    const i = nextBlockWithUnits(sched, from, progress);
    return i == null ? null : { block: i, unit: sched.blocks[i].units[0], virtual: false };
  }
  function nextBlockWithUnits(sched, from, progress) {
    for (let i = from; i < sched.blocks.length; i++) {
      if (sched.blocks[i].count > 0 && !progress?.[i]?.complete) return i;
    }
    return null;
  }

  // Farbstufe: vor dem Plan = ahead; hinter dem Plan je nach Schwellen.
  function level(deviationMs, plan) {
    if (deviationMs == null) return "neutral";
    if (deviationMs > 0) return "ahead";
    const behind = -deviationMs / 1000;
    if (behind >= plan.alarm) return "alarm";
    if (behind >= plan.warn) return "warn";
    return "ok";
  }

  function formatDeviation(ms) {
    if (ms == null) return "–";
    const s = Math.round(Math.abs(ms) / 1000);
    const sign = ms > 0 ? "+" : ms < 0 && s > 0 ? "−" : "±";
    const two = (n) => String(n).padStart(2, "0");
    if (s >= 3600) return `${sign}${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`;
    return `${sign}${Math.floor(s / 60)}:${two(s % 60)}`;
  }

  function formatClock(ms) {
    if (ms == null) return "";
    const d = new Date(ms);
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }

  // ------------------------------------------------------- Link -----------

  function toB64url(bytes) {
    let bin = "";
    for (const b of bytes) bin += String.fromCharCode(b);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function fromB64url(s) {
    const b64 = s.replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(b64 + "===".slice((b64.length + 3) % 4));
    return Uint8Array.from(bin, (c) => c.charCodeAt(0));
  }
  async function pipeBytes(bytes, stream) {
    const out = new Blob([bytes]).stream().pipeThrough(stream);
    return new Uint8Array(await new Response(out).arrayBuffer());
  }
  const canZip = typeof CompressionStream === "function" && typeof DecompressionStream === "function";

  // Plan -> Link-Text. Komprimiert ("z..."), damit auch ein Tag mit vielen
  // Kategorien noch in einen QR-Code passt; ohne CompressionStream unkomprimiert.
  async function encodePlan(plan) {
    const bytes = new TextEncoder().encode(JSON.stringify(plan));
    if (!canZip) return toB64url(bytes);
    return "z" + toB64url(await pipeBytes(bytes, new CompressionStream("deflate-raw")));
  }
  async function decodePlan(s) {
    let bytes;
    if (s.startsWith("z")) {
      if (!canZip) throw new Error("Browser zu alt für diesen Link");
      bytes = await pipeBytes(fromB64url(s.slice(1)), new DecompressionStream("deflate-raw"));
    } else {
      bytes = fromB64url(s);
    }
    return validatePlan(JSON.parse(new TextDecoder().decode(bytes)));
  }

  const HOSTS = ["prod", "ifsc", "stage", "fasi", "usac", "saccas"];

  function validatePlan(p) {
    if (!p || typeof p !== "object") throw new Error("Kein Plan");
    if (!HOSTS.includes(p.host)) throw new Error("Unbekannter Server");
    if (!/^\d+$/.test(String(p.eventId))) throw new Error("Ungültige Event-ID");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(p.day)) throw new Error("Ungültiges Datum");
    const num = (v, d) => (Number.isFinite(Number(v)) && Number(v) >= 0 ? Number(v) : d);
    const blocks = (Array.isArray(p.blocks) ? p.blocks : []).map((b) => {
      const t = ["training", "quali", "stage", "break"].includes(b.t) ? b.t : null;
      if (!t) throw new Error("Unbekannter Blocktyp");
      const out = { t, start: /^\d{1,2}:\d{2}$/.test(b.start ?? "") ? b.start : null };
      if (b.cat) out.cat = String(b.cat).slice(0, 60);
      if (t === "break") {
        out.name = String(b.name ?? "Pause").slice(0, 60);
        out.min = num(b.min, 0);
      } else {
        if (!/^\d+$/.test(String(b.round))) throw new Error("Ungültige Runden-ID");
        out.round = Number(b.round);
        out.n = Math.floor(num(b.n, 0));
        if (t === "stage") out.stage = String(b.stage ?? "");
      }
      return out;
    });
    return {
      v: 1,
      host: p.host,
      eventId: String(p.eventId),
      day: p.day,
      cz: p.cz && /^[A-Za-z0-9_-]{1,64}$/.test(p.cz) ? p.cz : null,
      dur: { training: num(p.dur?.training, 60), quali: num(p.dur?.quali, 90), final: num(p.dur?.final, 120) },
      warn: num(p.warn, 30),
      alarm: num(p.alarm, 60),
      scale: num(p.scale, 600) || 600,
      blocks,
    };
  }

  root.PaceCore = {
    qualiHeatCount,
    laneCount,
    qualiProgress,
    stageProgress,
    trainingProgress,
    heatIsDone,
    finalQuota,
    finalStages,
    heatAthletes,
    athleteName,
    generateBlocks,
    blockLabel,
    buildSchedule,
    evaluate,
    level,
    formatDeviation,
    formatClock,
    parseClock,
    encodePlan,
    decodePlan,
    validatePlan,
    STAGE_LABEL,
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
