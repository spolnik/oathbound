import { openPass } from "./winter";
import { districtFire } from "./blackwood";
import { pact, seatOf } from "./diplomacy";
import type { World } from "./world";
import { home, production, type Side } from "./realms";
import { boardFor } from "./land";
import { buildingLevel } from "./town";

// Estates ship surpluses by high road. Off-road shortcuts available to riders
// cannot move wagon trains. Changes to a single post can reconnect a district.
export type Supply = {
  linked: Set<number>;
  parent: Map<number, number>;
  isolated: number[];
  relays: Set<number>;
};
function network(w: World, s: number, guarded: (id: number) => boolean) {
  const b = boardFor(w, true);
  const bridges = new Map(
    [...b.extras].flatMap(([id, v]) =>
      v.kind === "P" ? [[v.z, id] as const] : [],
    ),
  );
  const blocked = new Set<number>();
  for (const [i, lord] of w.sides.entries()) {
    if (i === s || lord.court?.fallen || pact(w, s, i).status === "Alliance")
      continue;
    blocked.add(lord.position);
    for (const a of lord.companies ?? []) blocked.add(a.position);
  }
  const docks = w.opening?.millChoice === "ferry" ? w.opening.docks : undefined;
  function exits(id: number) {
    const links = w.map[id].links;
    return docks?.includes(id)
      ? [...links, docks[0] === id ? docks[1] : docks[0]]
      : links;
  }
  function barrier(from: number, to: number) {
    const v = w.map[to];
    if (w.map[from].x > 7 !== v.x > 7) {
      if (docks?.includes(from) && docks.includes(to)) {
        if (blocked.has(from)) return { at: from, reason: "Blockade" };
      } else {
        const bridge = bridges.get(Math.floor(b.points[from] / b.cols));
        if (bridge !== undefined && !openPass(w, bridge))
          return { at: bridge, reason: "Snowbound crossing" };
        if (bridge === undefined || !w.clearedSites?.[bridge])
          return { at: bridge ?? from, reason: "Bridge watch" };
      }
    }
    if (blocked.has(to)) return { at: to, reason: "Blockade" };
    if (
      v.owner !== null &&
      v.owner !== s &&
      pact(w, s, v.owner).status !== "Alliance"
    )
      return { at: to, reason: "Foreign holding" };
    if (guarded(to)) return { at: to, reason: "Road guards" };
  }
  return { exits, barrier };
}

// Start at the edge of the connected network. Prefer the fewest interventions,
// then the shortest road. Only the first obstacle can be acted on now.
export function repairRoad(
  w: World,
  s: number,
  to: number,
  lines: Supply,
  known: Set<number>,
  guarded: (id: number) => boolean,
) {
  if (!w.grand || !lines.isolated.includes(to) || !known.has(to)) return;
  const roads = network(w, s, guarded);
  type Step = {
    id: number;
    cost: number;
    first?: { at: number; reason: string };
    route: number[];
  };
  const queue: Step[] = [...lines.linked]
    .filter((id) => known.has(id))
    .map((id) => ({ id, cost: 0, route: [id] }));
  const done = new Set<number>();
  while (queue.length) {
    queue.sort((a, b) => b.cost - a.cost);
    const step = queue.pop()!;
    if (step.id === to)
      return step.first && { ...step.first, route: step.route };
    if (done.has(step.id)) continue;
    done.add(step.id);
    for (const id of roads.exits(step.id)) {
      if (
        done.has(id) ||
        !known.has(id) ||
        (s < 2 ? id === home[1 - s] : w.map[id].kind === "C")
      )
        continue;
      const barrier = roads.barrier(step.id, id);
      if (barrier && !known.has(barrier.at)) continue;
      queue.push({
        id,
        cost: step.cost + 1 + (barrier ? w.map.length : 0),
        first: step.first ?? barrier,
        route: [...step.route, id],
      });
    }
  }
}
export function supplyLines(
  w: World,
  s: number,
  guarded: (id: number) => boolean,
): Supply {
  const parent = new Map<number, number>();
  const linked = new Set([seatOf(w, s)]),
    relays = new Set<number>();
  if (!w.grand) return { parent, linked, isolated: [], relays };
  const p = w.sides[s],
    roads = network(w, s, guarded);
  for (const id of linked) {
    for (const to of roads.exits(id)) {
      if (linked.has(to) || roads.barrier(id, to)) continue;
      parent.set(to, id);
      linked.add(to);
    }
  }
  const isolated = w.map.flatMap((v, i) =>
    v.owner === s && production[v.kind] && !linked.has(i) ? [i] : [],
  );
  if (buildingLevel(p, 8) > 0) {
    for (const id of linked) {
      const v = w.map[id];
      if (v.kind !== "V" || v.owner !== s) continue;
      relays.add(id);
      for (const at of v.links)
        if (linked.has(at) && w.map[at].owner === s) relays.add(at);
    }
  }
  return { parent, linked, isolated, relays };
}
export function localYield(kind: string) {
  return (
    {
      V: "15 gold",
      G: "30 gold",
      S: "1 stone",
      W: "1 wood",
      O: "1 ore",
      T: "4 gems",
    } as Record<string, string>
  )[kind];
}

// Follow the actual route used for income. A line crossing unseen country
// can be interrupted on the chart without implying the road itself is cut.
export function supplyRoute(lines: Supply, at: number) {
  if (!lines.linked.has(at)) return [];
  const path = [at];
  while (lines.parent.has(at)) {
    at = lines.parent.get(at)!;
    path.push(at);
  }
  return path.reverse();
}

// Columns at home can requisition grain from the surrounding countryside.
// Beyond it the company must carry provisions or forage on the road.
export function provisioned(w: World, s: Side, lines: Supply) {
  if (!w.road && !w.bells && !w.winter) return;
  const posts = new Set<number>();
  for (const lane of w.winter?.lanes ?? []) {
    for (const beacon of lane.beacons)
      if (w.sides[s].seals.includes(beacon)) {
        posts.add(beacon);
        for (const to of w.map[beacon].links) posts.add(to);
      }
  }
  // Graves carry the king's armies. Dawn flames feed the living.
  const unquiet = new Set(w.bells?.risen.map((id) => districtFire(w, id)));
  for (const [id, v] of w.map.entries()) {
    if (w.bells) {
      const parish = districtFire(w, id)!;
      if (s === 0 ? w.bells.fires[parish] === "dawn" : unquiet.has(parish))
        posts.add(id);
    }
    if ((s === 0 ? v.x : 14 - v.x) < 3) posts.add(id);
    if (v.owner !== s || !production[v.kind]) continue;
    if (lines.linked.has(id) || v.fortified) posts.add(id);
    if (v.fortified || (v.kind === "V" && lines.linked.has(id))) {
      for (const to of v.links) posts.add(to);
    }
  }
  return { posts, cost: buildingLevel(w.sides[s], 8) >= 3 ? 5 : 20 };
}
