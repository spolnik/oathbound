import { broken } from "./cinder";
import { repairDays } from "./capitalRepairs";
import { academyId } from "./academy";
import { boardFor, range } from "./land";
import { sites } from "./realms";
import type { World } from "./world";
import { buildings, keepId, project } from "./town";

// The road inlays count the first campaign objective, not siege eligibility.
export const roadSeals = (w: World) =>
  w.cinder ? broken(w) : w.sides[0].seals.length;

// Coordinates are keyed by the existing building IDs in each campaign save.
export const plots = [
  [-4.6, -0.9],
  [4.6, -3.9],
  [-4.55, 1.8],
  [4.65, 1.85],
  [-4.6, -3.9],
  [4.65, -0.95],
  [0, 5.55],
  [2.4, 3.98],
  [-2.4, 3.98],
] as const;

function plot(w: World, id: number, x: number, z: number) {
  const lord = w.sides[0],
    { work } = lord;
  const detail = project(lord, id);
  const complete = detail.level > 0,
    active = work?.id === id;
  const days = active ? Math.max(0, work.ready - w.day) : 0;
  return {
    id,
    x,
    z,
    ...detail,
    district: id === academyId ? lord.society?.district : undefined,
    repair: repairDays(lord, w.day, id),
    complete,
    active,
    days,
    progress: active ? Math.max(0, 1 - days / detail.time) : complete ? 1 : 0,
  };
}
export function capitalPlots(w: World) {
  return buildings.map((_, id) => plot(w, id, plots[id][0], plots[id][1]));
}
export const keepPlot = (w: World) => plot(w, keepId, 0, 0);
export type Plot = ReturnType<typeof plot>;

export function regionalBenefit(w: World, id: number, tier: number) {
  if (id === 8 && tier === 3 && (w.road || w.bells || w.winter))
    return "Foraging drops from 20 to 5 MP per step";
  if (w.road && id === 3) {
    if (tier === 2) return "Besiege the capital without an iron mine";
    if (tier === 3) return "Vanguard gains Speed up inside the keep";
  }
}
export function shortfalls(w: World, plot: Plot) {
  const lord = w.sides[0];
  const board = boardFor(w);
  const position = board.at(lord.position);
  const stock = { gold: lord.save.gold, wood: lord.wood, stone: lord.stone };
  const producers = { gold: "G", wood: "W", stone: "S" } as const;
  return (["gold", "wood", "stone"] as const).flatMap((resource) => {
    const amount = plot[resource] - stock[resource];
    if (amount <= 0) return [];
    const kind = producers[resource];
    // Prefer a new source in explored territory to an estate we already own.
    const source = lord.seen
      .filter((id) => w.map[id]?.kind === kind)
      .sort(
        (a, b) =>
          Number(w.map[a].owner === 0) - Number(w.map[b].owner === 0) ||
          range(board.points[a], position, board.cols) -
            range(board.points[b], position, board.cols),
      )[0];
    return [{ resource, amount, source, site: sites[kind] }];
  });
}
