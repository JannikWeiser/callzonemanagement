// Pace - Oberflaeche (Einrichtung + Anzeige). Logik in pace-core.js.
//
// Nutzt nur die vorhandenen Endpunkte des Callzone-Servers:
//   GET  /api/event/:host/:id            (Event, 20 s Server-Cache)
//   GET  /api/round/:host/:id            (Runde, 3 s Server-Cache - teilt sich
//                                         den Cache mit allen Callzone-Tablets)
//   GET/POST /api/training/:host/:id     (Training-Zaehler, lokal, kein results.info)
//   GET  /api/session/:id/training/:rid  (Training-Zaehler einer Callzone-Sitzung)
//
// Anfragen an results.info klein halten: nur die Runden um den aktuellen Block
// alle 3 s, alle anderen hoechstens alle 60 s (eine pro Takt). Wie viele Geraete
// zuschauen, aendert daran nichts, weil der Server cacht.

(function () {
  "use strict";
  const C = globalThis.PaceCore;
  const $ = (id) => document.getElementById(id);

  const POLL_MS = 3000;
  const COLD_MS = 60_000;
  const RENDER_MS = 1000;

  let plan = null;
  let cats = []; // Einrichtung: [{ name, qualiId, finalId, on, unsupported }]
  const rounds = new Map(); // roundId -> { data, at }
  const training = new Map(); // roundId -> { index, at }
  let lastOkAt = 0;
  let lastEval = null;
  let pollTimer = null;
  let renderTimer = null;
  let polling = false;
  let wakeLock = null;
  let initialSweepDone = false;

  // ------------------------------------------------------------- API ------

  async function getJson(url, opts) {
    const res = await fetch(url, { cache: "no-store", ...opts });
    if (!res.ok) {
      const err = new Error(`HTTP ${res.status}`);
      err.status = res.status;
      throw err;
    }
    return res.json();
  }
  const api = {
    event: (host, id) => getJson(`/api/event/${host}/${id}`),
    round: (host, id) => getJson(`/api/round/${host}/${id}`),
    training: (host, id) =>
      plan.cz
        ? getJson(`/api/session/${encodeURIComponent(plan.cz)}/training/${id}`)
        : getJson(`/api/training/${host}/${id}`),
    trainingStep: (host, id, delta) =>
      getJson(`/api/training/${host}/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ delta }),
      }),
  };

  // ---------------------------------------------------------- Routing -----

  function readHash() {
    const params = new URLSearchParams(location.hash.slice(1));
    return { p: params.get("p"), edit: params.has("edit") };
  }

  async function route() {
    const { p, edit } = readHash();
    if (p) {
      try {
        plan = await C.decodePlan(p);
      } catch (e) {
        plan = null;
        showSetup();
        $("eventStatus").textContent = `Der Link enthält keinen gültigen Plan (${e.message}).`;
        return;
      }
      if (edit) showSetup(true);
      else showDisplay();
    } else {
      plan = null;
      showSetup();
      takeEventFromQuery();
    }
  }

  // Aus Callzone geoeffnet (/pace/?host=prod&event=2101): Event vorbelegen und
  // gleich laden. Direkt aufgerufen bleibt die normale Eingabe.
  let queryTaken = false;
  function takeEventFromQuery() {
    if (queryTaken) return;
    queryTaken = true;
    const q = new URLSearchParams(location.search);
    const host = q.get("host");
    const ev = q.get("event");
    if (!ev || !/^\d+$/.test(ev)) return;
    if (host && [...$("host").options].some((o) => o.value === host)) $("host").value = host;
    $("eventId").value = ev;
    $("loadEvent").click();
  }
  window.addEventListener("hashchange", route);

  async function planUrl(p, edit) {
    return `${location.origin}${location.pathname}#${edit ? "edit&" : ""}p=${await C.encodePlan(p)}`;
  }

  // ----------------------------------------------------------- Setup ------

  function todayIso() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function showSetup(fromPlan) {
    stopDisplay();
    $("display").hidden = true;
    $("setup").hidden = false;
    $("day").value ||= todayIso();
    if (fromPlan && plan) {
      $("host").value = plan.host;
      $("eventId").value = plan.eventId;
      $("day").value = plan.day;
      $("durTraining").value = plan.dur.training;
      $("durQuali").value = plan.dur.quali;
      $("durFinal").value = plan.dur.final;
      $("warn").value = plan.warn;
      $("alarm").value = plan.alarm;
      $("czSession").value = plan.cz ?? "";
      if (plan.blocks[0]?.start) $("startTime").value = plan.blocks[0].start;
      $("optCard").hidden = false;
      $("planCard").hidden = false;
      renderPlanTable();
      $("eventStatus").textContent = "Plan aus dem Link geladen. „Laden“ zeigt die Kategorien, um den Ablauf neu zu erzeugen.";
    }
  }

  function isSpeedCat(dcat) {
    return /speed/i.test(dcat.dcat_name ?? "") || (dcat.category_rounds ?? []).some((r) => r.format_identifier?.startsWith("speed_"));
  }

  $("loadEvent").addEventListener("click", async () => {
    const host = $("host").value;
    const id = $("eventId").value.trim();
    if (!/^\d+$/.test(id)) {
      $("eventStatus").textContent = "Bitte eine Event-ID (nur Ziffern) eingeben.";
      return;
    }
    $("eventStatus").textContent = "Lade Event …";
    try {
      const ev = await api.event(host, id);
      cats = (ev.d_cats ?? []).filter(isSpeedCat).map((d) => {
        const rs = d.category_rounds ?? [];
        const quali = rs.find((r) => r.format_identifier?.startsWith("speed_qualification"));
        const final = rs.find((r) => r.format_identifier?.startsWith("speed_elimination"));
        const unsupported = rs.filter((r) => r !== quali && r !== final).map((r) => `${r.name} (${r.format_identifier})`);
        return {
          name: (d.dcat_name ?? "").replace(/^speed\s+/i, "").trim(),
          qualiId: quali?.category_round_id ?? null,
          finalId: final?.category_round_id ?? null,
          qualiStatus: quali?.status,
          finalStatus: final?.status,
          on: !!(quali || final),
          unsupported,
        };
      });
      $("eventStatus").textContent = cats.length
        ? `${ev.name ?? "Event"} – ${cats.length} Speed-Kategorie(n).`
        : `${ev.name ?? "Event"} – keine Speed-Kategorien gefunden.`;
      renderCats();
      $("catCard").hidden = !cats.length;
      $("optCard").hidden = !cats.length;
    } catch (e) {
      $("eventStatus").textContent = e.status === 404 ? "Event nicht gefunden." : `Fehler beim Laden (${e.message}).`;
    }
  });

  function renderCats() {
    const ul = $("catList");
    ul.innerHTML = "";
    cats.forEach((c, i) => {
      const li = document.createElement("li");
      li.className = c.on ? "" : "off";
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = c.on;
      cb.disabled = !c.qualiId && !c.finalId;
      cb.addEventListener("change", () => {
        c.on = cb.checked;
        renderCats();
      });
      const name = document.createElement("span");
      name.className = "name";
      name.textContent = c.name;
      const meta = document.createElement("span");
      meta.className = "meta";
      const parts = [];
      parts.push(c.qualiId ? `Quali ${statusDe(c.qualiStatus)}` : "keine Quali");
      parts.push(c.finalId ? `Finale ${statusDe(c.finalStatus)}` : "kein Finale");
      if (c.unsupported.length) parts.push(`nicht unterstützt: ${c.unsupported.join(", ")}`);
      meta.textContent = parts.join(" · ");
      const up = mkBtn("↑", "Nach oben", () => move(cats, i, -1, renderCats), i === 0);
      const down = mkBtn("↓", "Nach unten", () => move(cats, i, 1, renderCats), i === cats.length - 1);
      li.append(cb, name, meta, up, down);
      ul.append(li);
    });
  }

  function statusDe(s) {
    return { pending: "offen", active: "läuft", finished: "fertig" }[s] ?? s ?? "";
  }

  function mkBtn(text, label, onClick, disabled) {
    const b = document.createElement("button");
    b.className = "btn sm icon";
    b.textContent = text;
    b.setAttribute("aria-label", label);
    b.disabled = !!disabled;
    b.addEventListener("click", onClick);
    return b;
  }

  function move(arr, i, d, after) {
    const j = i + d;
    if (j < 0 || j >= arr.length) return;
    [arr[i], arr[j]] = [arr[j], arr[i]];
    after();
  }

  function readSettings() {
    const num = (id, d) => {
      const v = Number($(id).value);
      return Number.isFinite(v) && v >= 0 ? v : d;
    };
    return {
      day: $("day").value || todayIso(),
      dur: { training: num("durTraining", 60) || 60, quali: num("durQuali", 90) || 90, final: num("durFinal", 120) || 120 },
      warn: num("warn", 30),
      alarm: num("alarm", 60),
      cz: $("czSession").value.trim() || null,
    };
  }

  // Dauer/Schwellen/Datum wirken sofort auf einen vorhandenen Plan.
  for (const id of ["day", "durTraining", "durQuali", "durFinal", "warn", "alarm", "czSession"]) {
    $(id).addEventListener("change", () => {
      if (!plan) return;
      Object.assign(plan, readSettings());
      renderPlanTable();
    });
  }

  $("generate").addEventListener("click", async () => {
    const chosen = cats.filter((c) => c.on);
    if (!chosen.length) {
      $("genStatus").textContent = "Mindestens eine Kategorie auswählen.";
      return;
    }
    if (plan?.blocks?.length && !confirm("Den vorhandenen Ablauf ersetzen?")) return;
    const host = $("host").value;
    const out = [];
    // Nacheinander statt parallel: ein Abruf je Runde, kein Schwall auf results.info.
    for (const [i, c] of chosen.entries()) {
      $("genStatus").textContent = `Lade Startlisten (${i + 1}/${chosen.length}) …`;
      try {
        const q = c.qualiId ? await api.round(host, c.qualiId) : null;
        const f = c.finalId ? await api.round(host, c.finalId) : null;
        if (q) rounds.set(c.qualiId, { data: q, at: Date.now() });
        if (f) rounds.set(c.finalId, { data: f, at: Date.now() });
        const qualiCount = q ? C.qualiHeatCount(q) : 0;
        const lanes = q ? C.laneCount(q) : 2;
        const fs = c.finalId ? C.finalStages(f, qualiCount, lanes) : { estimated: false, stages: [] };
        out.push({ name: c.name, qualiId: c.qualiId, finalId: c.finalId, qualiCount, lanes, stages: fs.stages, estimated: fs.estimated });
      } catch (e) {
        $("genStatus").textContent = `Fehler bei ${c.name} (${e.message}).`;
        return;
      }
    }
    const blocks = C.generateBlocks(out, {
      training: $("withTraining").checked,
      presentation: { before: $("presBefore").value, min: Number($("presMin").value) || 0 },
      medal: $("medal").value,
    });
    const estimatedCats = new Set(out.filter((c) => c.estimated).map((c) => c.name));
    for (const b of blocks) if (b.t === "stage" && estimatedCats.has(b.cat)) b.est = true;
    if (blocks[0]) blocks[0].start = $("startTime").value || "09:00";
    plan = { v: 1, host, eventId: $("eventId").value.trim(), ...readSettings(), scale: 600, blocks };
    $("genStatus").textContent = estimatedCats.size
      ? "Finalbaum noch nicht erzeugt: Heats der Finalstufen sind aus der Starterzahl geschätzt (markiert)."
      : "";
    $("planCard").hidden = false;
    renderPlanTable();
  });

  function renderPlanTable() {
    const body = $("planBody");
    body.innerHTML = "";
    if (!plan) return;
    if (plan.blocks[0] && !plan.blocks[0].start) plan.blocks[0].start = $("startTime").value || "09:00";
    const sched = C.buildSchedule(plan);
    plan.blocks.forEach((b, i) => {
      const tr = document.createElement("tr");
      if (b.t === "break") tr.className = "brk";
      const tdName = document.createElement("td");
      if (b.t === "break") {
        const inp = document.createElement("input");
        inp.className = "name";
        inp.value = b.name ?? "Pause";
        inp.addEventListener("change", () => (b.name = inp.value.trim() || "Pause"));
        tdName.append(inp);
      } else {
        tdName.textContent = C.blockLabel(b);
        if (b.est) {
          const tag = document.createElement("span");
          tag.className = "tag";
          tag.textContent = "geschätzt";
          tdName.append(tag);
        }
      }
      const tdN = document.createElement("td");
      const n = document.createElement("input");
      n.type = "number";
      n.min = "0";
      n.className = "n";
      n.value = b.t === "break" ? b.min : b.n;
      n.title = b.t === "break" ? "Minuten" : "Heats";
      n.addEventListener("change", () => {
        const v = Math.max(0, Math.floor(Number(n.value) || 0));
        if (b.t === "break") b.min = v;
        else b.n = v;
        renderPlanTable();
      });
      tdN.append(n);
      if (b.t === "break") tdN.append(" min");
      const tdT = document.createElement("td");
      const t = document.createElement("input");
      t.type = "time";
      t.className = "t";
      t.value = b.start ?? "";
      t.addEventListener("change", () => {
        b.start = t.value || null;
        if (i === 0 && !b.start) b.start = $("startTime").value || "09:00";
        renderPlanTable();
      });
      tdT.append(t);
      const tdSoll = document.createElement("td");
      const sb = sched.blocks[i];
      tdSoll.className = "soll" + (sb.overlap ? " overlap" : "");
      tdSoll.textContent = sb.count ? `${C.formatClock(sb.start)}–${C.formatClock(sb.end)}` : "–";
      if (sb.overlap) tdSoll.title = "Feste Startzeit liegt vor dem Ende des vorherigen Blocks";
      const tdA = document.createElement("td");
      tdA.className = "act";
      tdA.append(
        mkBtn("↑", "Nach oben", () => move(plan.blocks, i, -1, renderPlanTable), i === 0),
        mkBtn("↓", "Nach unten", () => move(plan.blocks, i, 1, renderPlanTable), i === plan.blocks.length - 1),
        mkBtn("✕", "Entfernen", () => {
          plan.blocks.splice(i, 1);
          renderPlanTable();
        })
      );
      tr.append(tdName, tdN, tdT, tdSoll, tdA);
      body.append(tr);
    });
    $("planEnd").textContent = sched.end ? `Plan-Ende ${C.formatClock(sched.end)}` : "";
  }

  $("addBreak").addEventListener("click", () => {
    if (!plan) return;
    plan.blocks.push({ t: "break", name: "Präsentation", min: 5, start: null });
    renderPlanTable();
  });

  function finalizePlan() {
    Object.assign(plan, readSettings());
    plan = C.validatePlan(plan);
    return plan;
  }

  $("openDisplay").addEventListener("click", async () => {
    try {
      finalizePlan();
    } catch (e) {
      alert(`Plan unvollständig: ${e.message}`);
      return;
    }
    location.hash = `p=${await C.encodePlan(plan)}`;
  });

  $("openShare").addEventListener("click", async () => {
    try {
      finalizePlan();
    } catch (e) {
      alert(`Plan unvollständig: ${e.message}`);
      return;
    }
    openShare(await planUrl(plan, false));
  });

  // ---------------------------------------------------------- Teilen ------

  function openShare(url) {
    $("shareUrl").value = url;
    try {
      const qr = qrcode(0, "L");
      qr.addData(url);
      qr.make();
      $("qr").innerHTML = qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
    } catch {
      $("qr").textContent = "QR-Code nicht verfügbar (Link zu lang).";
    }
    $("share").hidden = false;
  }
  $("closeShare").addEventListener("click", () => ($("share").hidden = true));
  $("copyUrl").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText($("shareUrl").value);
      $("copyUrl").textContent = "Kopiert";
      setTimeout(() => ($("copyUrl").textContent = "Kopieren"), 1500);
    } catch {
      $("shareUrl").select();
    }
  });

  // --------------------------------------------------------- Anzeige ------

  function showDisplay() {
    $("setup").hidden = true;
    $("display").hidden = false;
    $("scaleL").textContent = `−${Math.round(plan.scale / 60)} min`;
    $("scaleR").textContent = `+${Math.round(plan.scale / 60)} min`;
    document.title = `Pace – ${plan.blocks.find((b) => b.cat)?.cat ?? "Speed"}`;
    initialSweepDone = false;
    lastEval = null;
    stopDisplay();
    poll();
    pollTimer = setInterval(poll, POLL_MS);
    renderTimer = setInterval(render, RENDER_MS);
    requestWakeLock();
    render();
  }

  function stopDisplay() {
    clearInterval(pollTimer);
    clearInterval(renderTimer);
    pollTimer = renderTimer = null;
    wakeLock?.release?.().catch(() => {});
    wakeLock = null;
  }

  async function requestWakeLock() {
    try {
      if ("wakeLock" in navigator && document.visibilityState === "visible" && !$("display").hidden) {
        wakeLock = await navigator.wakeLock.request("screen");
      }
    } catch {
      /* nicht unterstuetzt oder verweigert - Anzeige funktioniert trotzdem */
    }
  }
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && plan && !$("display").hidden) {
      requestWakeLock();
      poll();
    }
  });

  function currentBlockIndex() {
    if (lastEval?.current) return lastEval.current.blockIndex;
    if (lastEval?.finished) return plan.blocks.length - 1;
    return 0;
  }

  async function fetchRound(id) {
    const data = await api.round(plan.host, id);
    rounds.set(id, { data, at: Date.now() });
    lastOkAt = Date.now();
  }

  async function poll() {
    if (polling || !plan) return;
    polling = true;
    const myPlan = plan;
    try {
      const allRounds = [...new Set(plan.blocks.filter((b) => b.t !== "break").map((b) => b.round))];
      if (!initialSweepDone) {
        // Einmal alles holen, um zu sehen, wo der Wettkampf steht.
        for (const id of allRounds) {
          if (plan !== myPlan) return;
          await fetchRound(id).catch(() => {});
        }
        initialSweepDone = true;
      }
      const cur = currentBlockIndex();
      const hotBlocks = plan.blocks.slice(Math.max(0, cur - 1), cur + 4).filter((b) => b.t !== "break");
      const hot = new Set(hotBlocks.map((b) => b.round));
      for (const id of hot) {
        if (plan !== myPlan) return;
        await fetchRound(id).catch(noteError);
      }
      // Hoechstens eine "kalte" Runde pro Takt, wenn sie aelter als 60 s ist.
      const cold = allRounds
        .filter((id) => !hot.has(id))
        .sort((a, b) => (rounds.get(a)?.at ?? 0) - (rounds.get(b)?.at ?? 0))[0];
      if (cold != null && Date.now() - (rounds.get(cold)?.at ?? 0) > COLD_MS) await fetchRound(cold).catch(noteError);
      // Training-Zaehler (lokal auf dem Server, kein results.info).
      for (const b of plan.blocks) {
        if (b.t !== "training") continue;
        const near = hotBlocks.includes(b) || !training.has(b.round);
        if (!near) continue;
        try {
          const t = await api.training(plan.host, b.round);
          training.set(b.round, { index: t.index ?? 0, at: Date.now() });
        } catch {
          /* Training nicht in der Sitzung o. ae. - dann ohne Zaehler */
        }
      }
    } finally {
      polling = false;
    }
    render();
  }

  function noteError() {
    /* Stand bleibt sichtbar alt; Punkt unten rechts zeigt das an */
  }

  function progressFor(b) {
    if (b.t === "break") return null;
    const r = rounds.get(b.round)?.data;
    if (b.t === "training") {
      const t = training.get(b.round);
      if (!t) return null;
      const total = (r ? C.qualiHeatCount(r) : 0) || b.n;
      return C.trainingProgress(t.index, total);
    }
    if (!r) return null;
    if (b.t === "quali") return C.qualiProgress(r);
    return C.stageProgress(r, b.stage);
  }

  // Pro Plan (nicht nur pro Event), damit ein geaenderter Plan nicht alte Werte erbt.
  function planSig() {
    const str = JSON.stringify([plan.host, plan.eventId, plan.day, plan.blocks]);
    let h = 0;
    for (let i = 0; i < str.length; i++) h = (Math.imul(h, 31) + str.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
  }
  function storeKey(kind, extra) {
    return `pace:${kind}:${planSig()}${extra != null ? `:${extra}` : ""}`;
  }

  function mmss(ms) {
    const s = Math.max(0, Math.round(ms / 1000));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  }

  function render() {
    if (!plan || $("display").hidden) return;
    const now = Date.now();
    const progress = plan.blocks.map(progressFor);
    const ev = C.evaluate(plan, progress, now);
    lastEval = ev;
    const disp = $("display");

    let dev = ev.deviation;
    if (ev.finished) {
      const saved = localStorage.getItem(storeKey("last"));
      dev = saved != null ? Number(saved) : null;
    } else if (ev.current?.started || progress.some((p) => p && p.done > 0)) {
      localStorage.setItem(storeKey("last"), String(dev));
    }

    const lvl = C.level(dev, plan);
    disp.className = `display ${lvl}`;
    const devText = C.formatDeviation(dev);
    $("dDev").textContent = devText;
    $("dDev").classList.toggle("long", devText.length > 6);

    const frac = dev == null ? 0 : Math.min(Math.abs(dev) / (plan.scale * 1000), 1);
    const fill = $("barFill");
    fill.style.width = `${frac * 50}%`;
    fill.style.left = dev != null && dev < 0 ? `${50 - frac * 50}%` : "50%";

    if (ev.finished) {
      $("dLabel").textContent = "Wettkampf beendet";
      $("dHeat").textContent = "";
      $("dState").textContent = dev == null ? "" : dev > 0 ? "vor dem Plan beendet" : dev < 0 ? "hinter dem Plan beendet" : "genau im Plan";
      $("dNext").textContent = "";
      $("dEnd").textContent = `Plan-Ende ${C.formatClock(ev.planEnd)}`;
      $("trainCtl").hidden = true;
      renderAthletes(null, null);
    } else {
      const c = ev.current;
      $("dLabel").textContent = c.label;
      $("dHeat").textContent = c.isBreak ? "" : `Heat ${c.heat}/${c.heats}${c.overtime ? " · Zusatz" : ""}`;
      $("dState").textContent = stateText(ev, now, progress);
      $("dNext").textContent = ev.next ? `Danach: ${ev.next.label} · ${C.formatClock(ev.next.start)}` : "Letzter Block";
      $("dEnd").textContent = `Ende ${C.formatClock(ev.planEnd)} → ${C.formatClock(ev.projectedEnd)}`;
      $("trainCtl").hidden = !(c.block.t === "training" && !plan.cz);
      renderAthletes(c, progress[c.blockIndex]);
    }

    const age = now - lastOkAt;
    const st = $("dStatus");
    st.className = `d-status${lastOkAt === 0 || age > 30_000 ? " down" : age > 10_000 ? " stale" : ""}`;
    st.title = lastOkAt ? `Daten von vor ${Math.round(age / 1000)} s` : "Noch keine Daten";
  }

  // Oben: wer gerade im aktuellen Heat startet, je Lane ("A  CURIE Paul").
  function renderAthletes(c, p) {
    const box = $("dAthletes");
    box.innerHTML = "";
    if (!c || c.isBreak) {
      box.hidden = true;
      return;
    }
    const list = C.heatAthletes(rounds.get(c.block.round)?.data, c.block, p?.done ?? 0);
    box.hidden = false;
    if (!list.length) {
      const span = document.createElement("span");
      span.className = "ath-empty";
      span.textContent = c.block.t === "stage" ? "Paarung folgt" : "Startliste folgt";
      box.append(span);
      return;
    }
    for (const a of list) {
      const span = document.createElement("div");
      span.className = "ath";
      const lane = document.createElement("b");
      lane.className = "lane";
      lane.textContent = a.lane;
      span.append(lane, document.createTextNode(a.name));
      box.append(span);
    }
  }

  function stateText(ev, now, progress) {
    const c = ev.current;
    if (c.isBreak) {
      const key = storeKey("brk", c.blockIndex);
      // Beginn der Pause = erster Moment, in dem dieses Geraet sie als aktuell
      // sieht (die API kennt keinen Zeitstempel dafuer).
      let seen = Number(localStorage.getItem(key));
      if (!seen) {
        seen = now;
        localStorage.setItem(key, String(seen));
      }
      const len = (c.block.min || 0) * 60_000;
      const left = len - (now - seen);
      return left >= 0 ? `${c.label} läuft · noch ${mmss(left)}` : `${c.label} · überzogen ${mmss(-left)}`;
    }
    const anyProgress = progress.some((p) => p && (p.done > 0 || p.complete));
    if (!anyProgress && now < c.unitStart) return `Beginn ${C.formatClock(c.unitStart)} · in ${mmss(c.unitStart - now)}`;
    if (c.waitingForFixedStart) return `Start ${C.formatClock(c.unitStart)} · in ${mmss(c.unitStart - now)}`;
    if (ev.deviation > 0) return "vor dem Plan";
    if (ev.deviation < 0) return "hinter dem Plan";
    return "im Plan";
  }

  // Vollbild (Fullscreen-API; auf dem iPhone nicht verfuegbar - dort die Seite
  // zum Home-Bildschirm hinzufuegen, dann laeuft sie ohne Browserleiste).
  const fsEnabled = document.fullscreenEnabled || document.webkitFullscreenEnabled;
  const fsElement = () => document.fullscreenElement || document.webkitFullscreenElement;
  $("dFull").hidden = !fsEnabled;
  $("dFull").addEventListener("click", async () => {
    try {
      if (fsElement()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else {
        const el = document.documentElement;
        await (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
      }
    } catch {
      /* abgelehnt - einfach normal weiter */
    }
  });
  function onFsChange() {
    const on = !!fsElement();
    $("dFullIcon").setAttribute("d", on ? "M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" : "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5");
    $("dFull").setAttribute("aria-label", on ? "Vollbild beenden" : "Vollbild");
    $("dFull").title = on ? "Vollbild beenden" : "Vollbild";
    if (on) requestWakeLock();
  }
  document.addEventListener("fullscreenchange", onFsChange);
  document.addEventListener("webkitfullscreenchange", onFsChange);

  $("dEdit").addEventListener("click", async () => {
    location.hash = `edit&p=${await C.encodePlan(plan)}`;
  });
  $("dShare").addEventListener("click", async () => openShare(await planUrl(plan, false)));

  let stepping = false;
  async function trainingStep(delta) {
    const b = lastEval?.current?.block;
    if (stepping || !b || b.t !== "training") return;
    stepping = true;
    try {
      const t = await api.trainingStep(plan.host, b.round, delta);
      training.set(b.round, { index: t.index ?? 0, at: Date.now() });
      render();
    } catch {
      /* naechster Takt liest den Zaehler neu */
    } finally {
      stepping = false;
    }
  }
  $("trainNext").addEventListener("click", () => trainingStep(1));
  $("trainBack").addEventListener("click", () => trainingStep(-1));

  route();
})();
