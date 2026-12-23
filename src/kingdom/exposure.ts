import { classicWar } from "./wonders";
import { planAt } from "./countermarch";
import { allowance, armies } from "./armies";
import { hostile } from "./diplomacy";
import { search, type Itinerary } from "./land";
import { home, type Side } from "./realms";
import { hidden } from "./warfare";
import { scoutClash, type World, type navigation } from "./world";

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
      const report = scoutClash(w, side, a.position);
      if (!report) return [];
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
      // A captain's known opening at one crossing does not travel
      // with them. Use the actual stopping tile for interception odds.
      const reportAt = (at: number) =>
        at !== a.position && (report.plan || planAt(w, at))
          ? (scoutClash(w, side, a.position, at) ?? report)
          : report;
      return [{ a, report, reportAt, mp, dist }];
    })
    .sort((a, b) => b.report.theirs.strength - a.report.theirs.strength);
}
type Reach = ReturnType<typeof scoutReach>;
export function keepThreat(w: World, nav: Nav, reach: Reach, at: number) {
  if (w.map[at]?.owner !== 0 || !w.marches?.sites.includes(at)) return;
  const cell = nav.board.at(at);
  return reach.find(({ dist, mp }) => dist[cell] <= mp);
}
export function exposure(nav: Nav, reach: Reach, side: Side, at: number) {
  if (at === home[side]) return;
  const b = nav.board,
    k = b.at(at);
  const source = reach.find(
    ({ dist, mp }) =>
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
        )),
  );
  if (!source) return;
  const report = source.reportAt(at);
  return report === source.report ? source : { ...source, report };
}
export function marchRisk(w: World, nav: Nav, reach: Reach, path?: Itinerary) {
  const at = path?.today.at(-1) ?? w.sides[0].position;
  if (!reach.length || reach.some((r) => r.a.position === at)) return;
  const threat = exposure(nav, reach, 0, at);
  if (!threat) return;
  const shorter = path?.today
    .slice(0, -1)
    .reverse()
    .find((i) => !exposure(nav, reach, 0, i) && nav.plan(i)?.days === 0);
  return { at, threat, shorter };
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
          r.report.risk === "Outmatched" &&
          (id === r.a.position ||
            b.exits[k].some((e) => e.cell === b.at(r.a.position))),
      );
      if (guard) return true;
    }
  }
  return (
    exposure(nav, reach, side, path.today.at(-1)!)?.report.risk === "Outmatched"
  );
}
