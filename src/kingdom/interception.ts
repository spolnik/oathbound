import type { Side } from "./realms";
import { armies, activeId, selectArmy } from "./armies";
import { delegates } from "./crown";
import { navigation, roadblock, scoutClash, type World } from "./world";

// Find a usable response for the active commander while the other side
// holds a majority. During a hearing its third vote is only suspended.
export function intercept(
  w: World,
  side: Side,
  nav: ReturnType<typeof navigation>,
) {
  const c = w.road,
    other = side ? 0 : 1;
  if (!c || w.pending || w.winner !== undefined || c.pledges[other].length < 3)
    return;
  const hearing = c.appeals?.[side];
  const called = c.ceremony?.side === other;
  if (!called && (!hearing || hearing.until <= w.day || c.ceremony)) return;
  const deadline = called ? c.ceremony!.dawn : hearing!.until + 3;
  const objectives = called ? delegates(w, other) : c.pledges[other];
  const rows = objectives.flatMap((at) => {
    if (w.map[at].owner !== other) return [];
    const plan = nav.plan(at);
    const step = plan ? at : roadblock(w, nav, at, side);
    if (step === undefined) return [];
    const route = plan ?? nav.plan(step);
    if (!route?.steps.length || w.day + route.days >= deadline) return [];
    const risk = scoutClash(w, side, step)?.risk;
    // Prefer clearing an approachable road over rushing a losing fight.
    const score =
      (risk === "Outmatched" ? 1e6 : 0) +
      (step === at ? 0 : 1e5) +
      route.days * 1e4 +
      route.cost;
    return [
      {
        score,
        at,
        step,
        arrival: w.day + route.days,
        risk,
        deadline,
        cost: route.cost,
        company: activeId(w.sides[side]),
      },
    ];
  });
  return rows.sort((a, b) => a.score - b.score)[0];
}
export function fastestInterception(w: World) {
  if (
    !w.road ||
    w.road.pledges[1].length < 3 ||
    (!w.road.ceremony && !w.road.appeals?.[0])
  )
    return;
  return armies(w.sides[0])
    .flatMap((a) => {
      const copy = structuredClone(w);
      if (!selectArmy(copy, 0, a.id)) return [];
      const route = intercept(copy, 0, navigation(copy, 0));
      return route ? [route] : [];
    })
    .sort((a, b) => a.score - b.score)[0];
}
