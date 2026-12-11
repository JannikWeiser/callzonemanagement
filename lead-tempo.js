// Lead: measured average time per athlete (ARCHITECTURE.md 6.60).
//
// results.info has no timestamps, so the server watches the round data it
// fetches anyway (tablets, JP page and TI-Rechner poll it) and notes WHEN an
// athlete's ascent on a route first shows up as started ("active" or done).
// The median of the gaps between consecutive starts is the tempo the
// TI-Rechner uses for "after approx. X athletes, in front of start position Y".
// Athletes that had already started when the server first saw the route only
// mark the starting point (no time known). Gaps under 20 s are results entered
// in a burst (e.g. after a network outage), not real starts, and are ignored.
// Memory only: after a restart the measurement starts again.

const DONE = new Set(["active", "confirmed", "locked"]);
const MAX_ROUNDS = 50;
const KEEP = 9; // starts kept per route -> up to 8 gaps
const MIN_GAP_MS = 20_000;
const MAX_GAP_MS = 30 * 60_000; // a longer gap is a break, not a pace

export function createLeadTempo({ now = Date.now } = {}) {
  const rounds = new Map(); // roundId -> { at, routes: Map(routeId -> { name, seen:Set, starts:number[] }) }

  function observe(roundId, data) {
    if (!data || data.discipline !== "Lead" || !Array.isArray(data.routes)) return;
    const t = now();
    const key = String(roundId);
    let r = rounds.get(key);
    if (!r) {
      if (rounds.size >= MAX_ROUNDS) {
        let oldest = null;
        for (const [k, v] of rounds) if (!oldest || v.at < oldest[1].at) oldest = [k, v];
        rounds.delete(oldest[0]);
      }
      r = { at: t, routes: new Map() };
      rounds.set(key, r);
    }
    r.at = t;
    for (const route of data.routes) {
      const started = new Set();
      for (const entry of data.ranking ?? []) {
        const a = (entry.ascents ?? []).find((x) => x.route_id === route.id);
        if (a && DONE.has(a.status)) started.add(entry.athlete_id);
      }
      let st = r.routes.get(route.id);
      if (!st) {
        // first look: whoever already started has no known start time
        r.routes.set(route.id, { name: String(route.name), seen: started, starts: [] });
        continue;
      }
      for (const id of started) {
        if (st.seen.has(id)) continue;
        st.seen.add(id);
        st.starts.push(t);
        if (st.starts.length > KEEP) st.starts.shift();
      }
    }
  }

  // [{ routeId, name, sec, n }] - sec = median seconds per athlete, n = gaps used
  function tempo(roundId) {
    const r = rounds.get(String(roundId));
    if (!r) return [];
    const out = [];
    for (const [routeId, st] of r.routes) {
      const gaps = [];
      for (let i = 1; i < st.starts.length; i++) {
        const g = st.starts[i] - st.starts[i - 1];
        if (g >= MIN_GAP_MS && g <= MAX_GAP_MS) gaps.push(g);
      }
      if (gaps.length < 2) {
        out.push({ routeId, name: st.name, sec: null, n: gaps.length });
        continue;
      }
      gaps.sort((a, b) => a - b);
      const mid = Math.floor(gaps.length / 2);
      const median = gaps.length % 2 ? gaps[mid] : (gaps[mid - 1] + gaps[mid]) / 2;
      out.push({ routeId, name: st.name, sec: Math.round(median / 1000), n: gaps.length });
    }
    return out;
  }

  return { observe, tempo };
}
