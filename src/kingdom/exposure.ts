import { classicWar } from "./wonders";
import { allowance, armies } from "./armies";
import { hostile } from "./diplomacy";
import { search, type Itinerary } from "./land";
import { home, type Side } from "./realms";
import { hidden } from "./warfare";
import {
  encounterAt,
  scoutCompany,
  type World,
  type navigation,
} from "./world";

type Nav = ReturnType<typeof navigation>;

// A public estimate, not the opponent's orders. Trace normal movements on
// our chart, with no private fog, destination, supply or ambush information.
export function scoutReach(w: World, side: Side, nav: Nav) {
  const enemy = side === 0 ? 1 : 0;
  const opponent = w.sides[enemy],
    b = nav.board;
  if (
    (!w.grand && !classicWar(w)) ||
    w.pending ||
    w.winner !== undefined ||
    !hostile(w, side, enemy)
  )
    return [];
  const stops = new Set(
    armies(w.sides[side])
      .filter((a) => !hidden(w.sides[side], a.id))
      .map((a) => a.position),
  );
  stops.delete(w.sides[side].position);
  const guarded = new Set<number>();
  for (const [at, v] of nav.sites) {
    if (nav.areas.has(at) && v.owner === null) {
      guarded.add(at);
      stops.add(at);
    }
    if (v.owner === side && v.fortified) stops.add(at);
  }
  return armies(opponent)
    .flatMap((a) => {
      if (hidden(opponent, a.id)) return [];
      const forecast = scoutCompany(w, side, a.position);
      if (!forecast) return [];
      const report = forecast(a.position);
      const mp = allowance(opponent, a.team);
      const area = new Set(guarded);
      area.delete(a.position);
      const { dist } = search(
        b,
        a.position,
        nav.roads,
        stops,
        home[side],
        area,
        undefined,
        undefined,
        undefined,
        mp,
        nav.tunnels,
        nav.dayIce && { ...nav.dayIce, budget: mp },
      );
      const reports = new Map([[a.position, report]]);
      const reportAt = (at: number) => {
        const known = reports.get(at);
        if (known) return known;
        const stop = forecast(at);
        reports.set(at, stop);
        return stop;
      };
      return [{ a, report, reportAt, mp, dist }];
    })
    .sort((a, b) => b.report.theirs.strength - a.report.theirs.strength);
}
type Reach = ReturnType<typeof scoutReach>;
export type Cover = { stop: number; spent: number; withdraw: boolean };
export function keepThreat(w: World, nav: Nav, reach: Reach, at: number) {
  if (w.map[at]?.owner !== 0 || !w.marches?.sites.includes(at)) return;
  const cell = nav.board.at(at);
  return reach.find(({ dist, mp }) => dist[cell] <= mp);
}
export function exposure(nav: Nav, reach: Reach, side: Side, at: number) {
  if (at === home[side]) return;
  const b = nav.board,
    k = b.at(at);
  // A weaker captain with a counter on this tile can be the bigger threat.
  // Keep the stronger company as the tiebreaker within each band.
  let worst: Reach[number] | undefined;
  let priority = -1;
  for (const source of reach) {
    const { dist, mp } = source;
    if (!(
      dist[k] <= mp ||
      // A rival moving up to a visible player's picket can also start a fight
      // from a neighboring square. Player marches do not trigger this rule.
      (side === 0 &&
        nav.roads[k] &&
        b.exits[k].some(
          (e) =>
            dist[e.cell] <= mp &&
            (b.region[k] === b.region[e.cell] ||
              !nav.areas.has(b.region[e.cell])),
        ))
    ))
      continue;
    const report = source.reportAt(at);
    const rank =
      report.risk === "Outmatched"
        ? 3
        : report.exposed
          ? 2
          : report.risk === "Even match"
            ? 1
            : 0;
    if (rank <= priority) continue;
    worst = report === source.report ? source : { ...source, report };
    if (rank === 3) break;
    priority = rank;
  }
  return worst;
}
export function marchRisk(w: World, nav: Nav, reach: Reach, path?: Itinerary) {
  const at = path?.today.at(-1) ?? w.sides[0].position;
  if (!reach.length || reach.some((r) => r.a.position === at)) return;
  const threat = exposure(nav, reach, 0, at);
  if (!threat) return;
  const clearStop = (i: number) =>
    !exposure(nav, reach, 0, i) &&
    !encounterAt(w, 0, i, true) &&
    nav.plan(i)?.days === 0;
  const shorter = path?.today.slice(0, -1).reverse().find(clearStop);
  // When already in reach, try the nearest unexposed stop on the way
  // home. Only preview the route. The player still chooses whether to ride.
  const fallback =
    shorter === undefined &&
    w.sides[0].position !== home[0] &&
    (at === w.sides[0].position || exposure(nav, reach, 0, w.sides[0].position))
      ? nav.plan(home[0])?.today.find(clearStop)
      : undefined;
  const stop = shorter ?? fallback;
  const leg = stop !== undefined ? nav.plan(stop) : undefined;
  const cover =
    stop !== undefined && leg?.steps.length && leg.days === 0
      ? { stop, spent: leg.spent, withdraw: shorter === undefined }
      : undefined;
  return { at, threat, shorter, fallback, cover };
}

// Recheck the visible threat and price at click time. Never fall through to
// the full march if the company, sight line or movement budget has changed.
export function checkedStop(w: World, nav: Nav, target: number, offer: Cover) {
  if (w.winner !== undefined || w.pending || w.depths?.party) return;
  const route = nav.plan(target);
  if (target !== w.sides[0].position && !route?.today.length) return;
  const leg = marchRisk(w, nav, scoutReach(w, 0, nav), route)?.cover;
  if (
    leg &&
    leg.stop === offer.stop &&
    leg.spent === offer.spent &&
    leg.withdraw === offer.withdraw
  )
    return leg.stop;
}

// Apply only to optional marches. A last attempt to save the crown or open
// a starving capital is worth the risk. An existing interception still fires.
export function exposedApproach(
  nav: Nav,
  reach: Reach,
  side: Side,
  target: number,
) {
  if (!reach.length) return false;
  const path = nav.plan(target);
  if (!path?.today.length) return false;
  if (side === 1) {
    const b = nav.board;
    for (const id of path.today) {
      const k = b.at(id);
      const guard = reach.find(
        (r) =>
          r.report.exposed &&
          (id === r.a.position ||
            b.exits[k].some((e) => e.cell === b.at(r.a.position))),
      );
      if (guard) return true;
    }
  }
  return (
    exposure(nav, reach, side, path.today.at(-1)!)?.report.exposed ?? false
  );
}
