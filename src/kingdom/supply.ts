import { pact } from "./diplomacy";
import type { World } from "./world";
import { home, production, type Side } from "./realms";
import { land } from "./land";
import { buildingLevel } from "./town";

// Estates ship surpluses by high road. Off-road shortcuts available to riders
// cannot move wagon trains. Changes to a single post can reconnect a district.
export type Supply = {
  linked: Set<number>;
  isolated: number[];
  relays: Set<number>;
};
export function supplyLines(
  w: World,
  s: Side,
  guarded: (id: number) => boolean,
): Supply {
  const linked = new Set([home[s]]),
    relays = new Set<number>();
  if (!w.grand) return { linked, isolated: [], relays };
  const p = w.sides[s],
    b = land(w.chapter, w.seed, true);
  const passes = new Set(
    [...b.extras].flatMap(([id, v]) =>
      v.kind === "P" && w.clearedSites?.[id] ? [v.z] : [],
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
  const ferry = docks && !docks.some((id) => blocked.has(id));
  for (const id of linked) {
    const v = w.map[id];
    const options =
      ferry && docks.includes(id) ? [...v.links, ...docks] : v.links;
    for (const to of options) {
      if (linked.has(to) || blocked.has(to)) continue;
      const dest = w.map[to];
      if (
        dest.owner !== null &&
        dest.owner !== s &&
        pact(w, s, dest.owner).status !== "Alliance"
      )
        continue;
      if (
        v.x > 7 !== dest.x > 7 &&
        !(ferry && docks.includes(id) && docks.includes(to)) &&
        !passes.has(Math.floor(b.points[id] / b.cols))
      )
        continue;
      if (guarded(to)) continue;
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
  return { linked, isolated, relays };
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
