import { breakout } from "./relief";
import { knightLevel, ranks } from "../game";
import { armies, current, activeId, type Army } from "./armies";
import { home } from "./realms";
import { hidden, within } from "./warfare";
import { hostile } from "./diplomacy";
import { boardFor, range } from "./land";
import {
  observed,
  wounded,
  encounterAt,
  type World,
  type navigation,
} from "./world";

export type Maneuver = {
  day: number;
  target: number;
  wing?: number;
  watch?: number;
  retreat: number[];
};
type Routes = ReturnType<typeof navigation>;

function strength(w: World, side: 0 | 1, a: Army) {
  const save = w.sides[side].save;
  return a.team.reduce((n, id) => {
    const gear = save.gear.reduce(
      (x, g) =>
        g.owner === id ? x + (1 + g.rank + g.tier + g.plus) * 0.12 : x,
      0,
    );
    return (
      n +
      (6 + knightLevel(save, id) + ranks[id] + gear) *
        (wounded(w, side, id) ? 0.55 : 1)
    );
  }, 0);
}

// Plan once, before the first move. Saved orders survive an interrupted AI turn.
export function councilOfWar(w: World, target: number, watch?: number) {
  const own = armies(w.sides[1]);
  const foes = hostile(w, 0, 1)
    ? armies(w.sides[0]).filter(
        (a) => !hidden(w.sides[0], a.id) && observed(w, 1, a.position),
      )
    : [];
  const board = boardFor(w);
  const distance = (a: number, b: number) =>
    range(board.at(a), board.at(b), board.cols);
  const finalPush =
    (breakout(w) ?? Infinity) <= w.day && w.road?.supply[1].includes(target);
  const retreat = own
    .filter((a) => {
      if (
        a.id === watch ||
        finalPush ||
        (a.id === 0 && target === home[0]) ||
        distance(a.position, home[1]) < 7
      )
        return false;
      const near = foes.filter((f) => distance(a.position, f.position) <= 12);
      if (!near.length) return false;
      const allies = own.filter((b) => within(w, a.position, b.position, 7));
      const power = allies.reduce((n, b) => n + strength(w, 1, b), 0);
      return Math.max(...near.map((f) => strength(w, 0, f))) > power * 1.35;
    })
    .map((a) => a.id);
  const invasion =
    target === home[0] ||
    w.map[target]?.owner === 0 ||
    foes.some((f) => f.position === target);
  const wing =
    invasion && !retreat.includes(0)
      ? own
          .filter(
            (a) =>
              a.id !== 0 &&
              a.id !== watch &&
              !(w.road && a.id === 2) &&
              !retreat.includes(a.id) &&
              distance(a.position, target) <=
                distance(own[0].position, target) + 14,
          )
          .sort(
            (a, b) =>
              distance(a.position, target) - distance(b.position, target),
          )[0]?.id
      : undefined;
  w.maneuver = { day: w.day, target, wing, watch, retreat };
  return [
    ...(wing === undefined ? [] : [wing]),
    ...own.filter((a) => a.id !== wing).map((a) => a.id),
  ];
}

// Use the same movement budget, path blocking and fog as the player.
export function maneuverStep(w: World, nav: Routes) {
  const order = w.maneuver,
    a = current(w.sides[1]);
  if (!order || order.day !== w.day) return;
  if (order.watch === a.id && within(w, a.position, home[1], 7))
    return { at: a.position, intent: "Defending the gate" };
  const safe = (id: number) =>
    !encounterAt(w, 1, id, true) && nav.plan(id)?.days === 0;
  if (order.retreat.includes(a.id)) {
    const distance = (id: number) =>
      range(nav.board.at(id), nav.board.at(home[1]), nav.board.cols);
    const roads = w.map
      .flatMap((v, i) => (v.owner === 1 ? [nav.plan(i)] : []))
      .flatMap((route) => route?.today ?? [])
      .filter((i) => distance(i) < distance(a.position) && safe(i))
      .sort((a, b) => distance(a) - distance(b));
    if (roads.length) return { at: roads[0], intent: "Falling back" };
  }
  if (order.wing !== a.id) return;
  if (within(w, a.position, order.target, 7))
    return { at: a.position, intent: "Holding in support" };
  const route = nav.plan(order.target);
  const next = route?.today
    .slice()
    .reverse()
    .find((i) => i !== order.target && !nav.sites.has(i) && safe(i));
  if (next !== undefined) return { at: next, intent: "Moving reinforcements" };
}

export function sighting(w: World, intent: string) {
  const p = w.sides[1];
  if (!hidden(p, activeId(p)) && observed(w, 0, p.position)) {
    w.scouts = { day: w.day, intent, at: p.position };
    w.log.unshift("Day " + w.day + " · Scouts · " + intent + ".");
  }
}
