import type { World, Challenge } from "./world";
import type { FieldOrder } from "../combat";
import { land, type Land, type Itinerary } from "./land";
import { type Side } from "./realms";
import { names } from "../game";
import { welcomeRecruit } from "./tavern";

export type Convoy = {
  bridge: number;
  village: number;
  beacons: number[];
  // Steps are ordered. Once the sleds have crossed, losing the village is harmless.
  stage: 0 | 1 | 2 | 3;
  bracedUntil?: number;
};
export type Winter = {
  lanes: Convoy[];
  captain?: number;
  camps?: Record<number, number>;
  ending?: "Exodus" | "Thaw";
};
export const passes = ["Abbey", "Southwatch"];
export const reinforcement = { wood: 8, stone: 4 };
export const signalNames = ["Waiting", "Mustering", "Across", "Safe"];
export function createWinter(board: Land): Winter {
  const bridges = [...board.extras]
    .filter(([, v]) => v.kind === "P")
    .sort(([, a], [, b]) => a.z - b.z);
  const towers = board.map.flatMap((v, i) => (v.kind === "T" ? [i] : []));
  // Two ends of each signal line. Keep the four sites distinct on shuffled maps.
  function closest(x: number, z: number) {
    const distance = (i: number) =>
      Math.abs(board.map[i].x - x) + Math.abs(board.map[i].z - z);
    const bank = (i: number) => Number(x > 7 !== board.map[i].x > 7);
    towers.sort(
      (a, b) => bank(a) - bank(b) || distance(a) - distance(b) || a - b,
    );
    return towers.shift()!;
  }
  return {
    lanes: bridges.map(([bridge], index) => ({
      bridge,
      village: index === 0 ? 14 : 33,
      beacons:
        index === 0
          ? [closest(3, 1), closest(9, 1)]
          : [closest(6, 7), closest(11, 7)],
      stage: 0,
    })),
  };
}
export function validWinter(w: World, board: Land) {
  const winter = w.winter;
  if (
    !winter ||
    !w.grand ||
    w.chapter !== 2 ||
    !Array.isArray(winter.lanes) ||
    winter.lanes.length !== 2
  )
    return false;
  if (
    winter.camps !== undefined &&
    (!winter.camps ||
      typeof winter.camps !== "object" ||
      Array.isArray(winter.camps) ||
      Object.entries(winter.camps).some(
        ([site, day]) =>
          !footholds.some((id) => String(id) === site) ||
          !Number.isSafeInteger(day) ||
          day < 1 ||
          day > w.day + 3,
      ))
  )
    return false;
  const expected = createWinter(board);
  const used = new Set<number>();
  for (const [k, lane] of winter.lanes.entries()) {
    const base = expected.lanes[k];
    if (
      !lane ||
      lane.bridge !== base.bridge ||
      lane.village !== base.village ||
      !Array.isArray(lane.beacons) ||
      lane.beacons.length !== 2 ||
      ![0, 1, 2, 3].includes(lane.stage) ||
      (lane.bracedUntil !== undefined &&
        (!Number.isSafeInteger(lane.bracedUntil) ||
          lane.bracedUntil < 1 ||
          lane.bracedUntil > w.day + 1))
    )
      return false;
    for (const id of lane.beacons) {
      if (!Number.isInteger(id) || board.map[id]?.kind !== "T" || used.has(id))
        return false;
      used.add(id);
    }
  }
  return (
    (winter.captain === undefined ||
      ([-1, 37, 38].includes(winter.captain) &&
        winter.lanes.some((l) => l.stage === 3))) &&
    (winter.ending === undefined ||
      (w.winner === 0 &&
        (winter.ending === "Thaw" ||
          (winter.ending === "Exodus" &&
            winter.lanes.every((l) => l.stage === 3)))))
  );
}
export const thaw = (day: number) => (day - 1) % 8 >= 6;
export const nextThaw = (day: number) => day + Math.max(0, 6 - ((day - 1) % 8));
export function openPass(w: World, bridge: number, day = w.day) {
  const index = w.winter?.lanes.findIndex((l) => l.bridge === bridge) ?? -1;
  if (index < 0) return true;
  return (
    thaw(day) ||
    Math.floor(((day - 1) % 8) / 3) === index ||
    (w.winter!.lanes[index].bracedUntil ?? 0) >= day
  );
}
export function switchDay(w: World, bridge: number) {
  const open = openPass(w, bridge);
  for (let d = w.day + 1; d <= w.day + 8; d++)
    if (openPass(w, bridge, d) !== open) return d;
  return w.day + 9;
}
export function winterRoads(w: World, board: Land, allowed: Uint8Array) {
  if (!w.winter) return allowed;
  const roads = allowed.slice();
  // Leave the surveyed mask intact. A blocked crossing remains selectable.
  for (const lane of w.winter.lanes) {
    if (openPass(w, lane.bridge)) continue;
    const at = board.at(lane.bridge);
    for (let k = at; board.surface[k] === "bridge"; k--) roads[k] = 0;
    for (let k = at + 1; board.surface[k] === "bridge"; k++) roads[k] = 0;
  }
  return roads;
}
export function iceWarning(w: World, b: Land, route?: Itinerary) {
  if (!route || !w.winter) return;
  let day = w.day + Number(route.ends[0] === w.sides[0].position);
  for (const id of route.steps) {
    const bridge = b.region[b.at(id)];
    const index = w.winter.lanes.findIndex((l) => l.bridge === bridge);
    if (index !== -1 && !openPass(w, bridge, day))
      return (
        passes[index] +
        " closes before you reach it on day " +
        day +
        ". Recheck your route at dawn."
      );
    if (route.ends[day - w.day] === id) day++;
  }
}
export function brace(w: World, bridge: number) {
  const lane = w.winter?.lanes.find((l) => l.bridge === bridge),
    p = w.sides[0];
  if (
    !lane ||
    w.pending ||
    w.winner !== undefined ||
    w.depths?.party ||
    openPass(w, bridge) ||
    p.wood < reinforcement.wood ||
    p.stone < reinforcement.stone
  )
    return false;
  p.wood -= reinforcement.wood;
  p.stone -= reinforcement.stone;
  lane.bracedUntil = w.day + 1;
  note(
    w,
    "Engineers reopened " +
      land(w.chapter, w.seed, true).extras.get(bridge)!.name +
      " to both armies through day " +
      lane.bracedUntil +
      ".",
  );
  return true;
}
export const lit = (w: World, lane: Convoy) =>
  lane.beacons.filter((i) => w.sides[0].seals.includes(i)).length;
export function waitingOn(w: World, lane: Convoy) {
  if (lane.stage >= 2) return;
  if (lit(w, lane) < 2) return "Light both beacons";
  if (w.map[lane.village].owner !== 0)
    return "Secure " + w.map[lane.village].name;
  if (!w.clearedSites?.[lane.bridge]) return "Defeat the bridge watch";
  if (!openPass(w, lane.bridge))
    return "Snowbound until day " + switchDay(w, lane.bridge);
  const p = w.sides[1];
  if (
    p.position === lane.bridge ||
    p.companies?.some((a) => a.position === lane.bridge)
  )
    return "Drive the Queen’s army off the crossing";
}
export function sendSleds(w: World, index: number) {
  const lane = w.winter?.lanes[index];
  if (
    !lane ||
    w.pending ||
    w.winner !== undefined ||
    w.depths?.party ||
    lane.stage !== 0 ||
    waitingOn(w, lane)
  )
    return false;
  lane.stage = 1;
  note(
    w,
    w.map[lane.village].name +
      " has lit the sled lamps. Hold the village and crossing until dusk.",
  );
  return true;
}
function note(w: World, line: string) {
  w.log.unshift("Day " + w.day + " · " + line);
  w.log.length = Math.min(60, w.log.length);
}
// Resolve the crossing under the departing day's weather. A thaw or closure
// forecast for tomorrow must never change a promise made today.
export function dusk(w: World) {
  const winter = w.winter;
  if (!winter || w.winner !== undefined || w.pending) return;
  for (const id of footholds) winterCamp(w, id);
  for (const lane of winter.lanes) {
    const name = w.map[lane.village].name;
    if (lane.stage === 1) {
      const reason = waitingOn(w, lane);
      if (reason) note(w, name + " is waiting. " + reason + ".");
      else {
        lane.stage = 2;
        note(
          w,
          "The sleds of " +
            name +
            " are on the western bank. One more day to Frosthaven.",
        );
      }
    } else if (lane.stage === 2) {
      lane.stage = 3;
      w.sides[0].save.shards += 200;
      note(w, name + " reached Frosthaven. +200 gems.");
    }
  }
  if (winter.lanes.every((l) => l.stage === 3)) {
    winter.ending = "Exodus";
    w.winner = 0;
    note(
      w,
      "The last sled is inside the gates. The Ice Queen has no hostages left.",
    );
  }
}
export function recruits(w: World) {
  const winter = w.winter;
  if (
    !winter ||
    winter.captain !== undefined ||
    !winter.lanes.some((l) => l.stage === 3) ||
    w.winner !== undefined
  )
    return [];
  const available = [37, 38].filter(
    (id) => !w.sides[0].save.roster.includes(id),
  );
  return available.length ? available : [-1];
}
export function enlistGuide(w: World, id: number) {
  const p = w.sides[0];
  if (!w.winter || w.pending || w.depths?.party || !recruits(w).includes(id))
    return false;
  w.winter.captain = id;
  if (id === -1) {
    p.save.trainingXp = (p.save.trainingXp ?? 0) + 800;
    note(w, "The mountain guides shared their craft. +800 training XP.");
  } else {
    const before = [...p.save.roster];
    p.save.roster.push(id);
    welcomeRecruit(p, before);
    note(w, names[id] + " joined your reserve as a mountain guide.");
  }
  return true;
}
export function winterOrders(w: World, q: Challenge, ally: Side): FieldOrder[] {
  const winter = w.winter;
  if (
    !winter ||
    q.replay ||
    q.underground !== undefined ||
    q.type === "border" ||
    (q.attacker === 1 && q.type === "neutral")
  )
    return [];
  const orders: FieldOrder[] = [];
  if (winter.captain === 37)
    orders.push({
      friendly: ally === 0,
      label: "Brynja’s shelter",
      effects: ["ward", "guard"],
      turns: 2,
    });
  if (winter.captain === 38)
    orders.push({
      friendly: ally === 0,
      label: "Thorek’s charge",
      effects: ["might", "haste"],
      turns: 2,
    });
  if (winter.lanes.some((l) => l.bridge === q.at && lit(w, l) > 0))
    orders.push({
      friendly: ally === 0,
      label: "Signal fire",
      effects: ["shield"],
      turns: 2,
    });
  return orders;
}
export const footholds = [19, 29];
export const occupiedValleys = (w: World) =>
  footholds.filter((i) => w.map[i].owner === 1);
export function winterCamp(w: World, id: number) {
  const winter = w.winter;
  if (!winter || !footholds.includes(id)) return;
  if (w.map[id].owner !== 1) {
    if (winter.camps) delete winter.camps[id];
  } else if (!winter.camps?.[id]) {
    (winter.camps ??= {})[id] = w.day + 3;
    note(
      w,
      "The Queen is building a siege camp at " +
        w.map[id].name +
        ". Recapture it before day " +
        (w.day + 3) +
        ".",
    );
  }
}
export const campDay = (w: World, id: number) =>
  w.winter?.camps?.[id] ?? w.day + 3;
export const campStatus = (w: World, id: number) =>
  w.day < campDay(w, id)
    ? "Siege camp · Day " + campDay(w, id)
    : "Siege camp ready";
export function winterPriority(w: World, id: number) {
  if (
    w.winter &&
    footholds.includes(id) &&
    !occupiedValleys(w).length &&
    w.sides[1].wins >= 14
  )
    return 90;
  const lane = w.winter?.lanes.find((l) => l.village === id && l.stage < 2);
  if (!lane || w.map[id].owner === 1) return 0;
  return lane.stage === 1 ? 110 : lit(w, lane) > 0 ? 45 : 9;
}
export function siegeWeather(w: World, s: Side) {
  return (
    !w.winter ||
    (s === 0
      ? thaw(w.day)
      : !thaw(w.day) &&
        occupiedValleys(w).some((id) => campDay(w, id) <= w.day))
  );
}
export function watchFor(w: World) {
  if (!w.winter) return "";
  const convoy = w.winter.lanes.find((l) => l.stage === 1);
  if (convoy)
    return (
      waitingOn(w, convoy) ||
      "Hold " + w.map[convoy.village].name + " until dusk"
    );
  if (thaw(w.day)) return "Thaw · Winter Throne exposed";
  const exposed = w.winter.lanes.filter((l) => openPass(w, l.bridge)).length;
  return exposed === 2
    ? "Both crossings open"
    : (openPass(w, w.winter.lanes[0].bridge) ? "Abbey" : "Southwatch") +
        " open · Thaw on day " +
        nextThaw(w.day);
}
