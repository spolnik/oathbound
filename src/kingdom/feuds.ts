import { locationName, type World } from "./world";
import { boardFor, isTravelPoint } from "./land";
import type { Side } from "./realms";
import { report } from "./renown";
import { gearName, names, equip, canEquip, type Gear } from "../game";
import type { FieldOrder } from "../combat";
import type { Effect } from "../status";
export type Duel = {
  day: number;
  at: number;
  captains: [number, number];
  victor: Side;
  spoils: { name: string; id: string }[];
};
export function duelLog(w: World, us: number, them: number) {
  return (w.duels ?? []).filter(
    (d) => d.captains[0] === us && d.captains[1] === them,
  );
}
export function rememberDuel(
  w: World,
  at: number,
  victor: Side,
  taken: Gear[],
) {
  if (!w.grand || !w.renown) return;
  const captains: [number, number] = [
    w.sides[0].save.team[0],
    w.sides[1].save.team[0],
  ];
  const winner = captains[victor],
    loser = captains[1 - victor];
  const vendetta = duelLog(w, ...captains).at(-1)?.victor === 1 - victor;
  (w.duels ??= []).push({
    day: w.day,
    at,
    captains,
    victor,
    spoils: taken.map((g) => ({ id: g.id, name: gearName(g) })),
  });
  const save = w.sides[victor].save;
  if (victor === 1)
    for (const piece of save.gear.filter((g) =>
      taken.some((t) => t.id === g.id),
    )) {
      if (!canEquip(piece, winner)) continue;
      const old = save.gear.find(
        (g) => g.owner === winner && g.slot === piece.slot,
      );
      if (!old || piece.tier * 5 + piece.rank > old.tier * 5 + old.rank)
        equip(save, piece, winner);
    }
  report(
    w,
    victor,
    names[winner] +
      (vendetta ? " took revenge on " : " routed ") +
      names[loser] +
      " at " +
      locationName(w, at) +
      (taken.length ? " · " + taken.length + " trophies" : ""),
  );
}
export function rematchOrders(
  w: World,
  us: number,
  them: number,
): FieldOrder[] {
  const history = duelLog(w, us, them),
    last = history.at(-1);
  if (!last) return [];
  const debt = last.spoils.some((t) =>
    w.sides[last.victor].save.gear.some((g) => g.id === t.id),
  );
  const effects: Effect[] = debt
    ? ["haste", "focus"]
    : history.length % 2
      ? ["counter"]
      : ["shield", "might"];
  return [
    {
      unit: last.captains[1 - last.victor],
      friendly: last.victor === 1,
      label: debt ? "Recover the spoils" : "Blood debt",
      effects,
      turns: 2,
    },
  ];
}
export function validDuels(w: World) {
  return (
    w.duels === undefined ||
    !!(
      w.grand &&
      w.renown &&
      Array.isArray(w.duels) &&
      w.duels.every(
        (d) =>
          d &&
          Number.isInteger(d.day) &&
          d.day >= 1 &&
          d.day <= w.day &&
          isTravelPoint(boardFor(w), d.at) &&
          [0, 1].includes(d.victor) &&
          Array.isArray(d.captains) &&
          d.captains.length === 2 &&
          d.captains.every((id) => Number.isInteger(id) && names[id]) &&
          Array.isArray(d.spoils) &&
          d.spoils.every(
            (t) => t && typeof t.id === "string" && typeof t.name === "string",
          ),
      )
    )
  );
}
