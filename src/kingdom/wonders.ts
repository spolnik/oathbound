import { readSociety, society, type House } from "./economy";
import { production, type Side } from "./realms";
import { keepTier } from "./town";
import { ready, note, type World } from "./world";

export const wonders = {
  human: [
    "Grand Cathedral",
    "The bells call the rival houses to a single coronation.",
    "The last duke lays his sword on the altar. The houses have elected their sovereign.",
  ],
  elf: [
    "World Tree",
    "Carry a living seed across the marches and guard its first roots.",
    "The roots meet beneath the river. Both forests answer to one crown.",
  ],
  dwarf: [
    "Eternal Forge",
    "Keep the furnaces lit until the guilds can strike a crown.",
    "The guilds strike the last rune. Every mountain hall takes the oath.",
  ],
  goblin: [
    "Mechanical Colossus",
    "Assemble the walking fortress before the enemy can steal its heart.",
    "A brass foot crosses the river in one stride. The enemy lowers its colours.",
  ],
  hobgoblin: [
    "Crimson Citadel",
    "Raise the three lances where every clan can see them.",
    "The war drums fall silent. One by one the clans plant their standards at the gate.",
  ],
  undead: [
    "Necropolis",
    "Guard the tombs until the seven fallen rulers can sit in council.",
    "Seven dead kings speak with one voice. Their heirs surrender the throne.",
  ],
  elemental: [
    "Storm Spire",
    "Hold the spire until the four winds bend to a single will.",
    "The storm parts over the spire. The princes of the four winds bow.",
  ],
} as const satisfies Record<House, readonly [string, string, string]>;

export type Wonder = { side: Side; at: number; dawn: number; complete?: true };
export const duration = 7;
export const tribute = { gold: 1000, charge: 12 };
export const classicWar = (w: World) => !w.grand && !w.renown && !w.mandate;
export const wonderWar = (w: World) => classicWar(w) && w.sides.length === 2;
export const wonderOf = (w: World, s: Side) => wonders[readSociety(w, s).house];

// Classic's 9-column board has a river in the middle. Neither ruler may
// shelter the construction site on the safe approaches to their own keep.
export function frontierEstate(w: World, at: number) {
  const v = w.map[at];
  return !!v && Math.abs((at % 9) - 4) <= 1 && !!production[v.kind];
}
export function wonderPlan(w: World, side: Side) {
  const lord = w.sides[side],
    e = readSociety(w, side);
  const plots = w.map.flatMap((v, i) =>
    v.owner === side && frontierEstate(w, i) ? [i] : [],
  );
  const tier = keepTier(lord) === 3,
    rank = !!e.tradition,
    siege = ready(w, side);
  const funded = lord.save.gold >= tribute.gold && e.charge >= tribute.charge;
  const available =
    wonderWar(w) &&
    !w.pending &&
    !w.wonder &&
    w.winner === undefined &&
    !w.depths?.party &&
    tier &&
    rank &&
    siege &&
    funded &&
    !!plots.length;
  return { tier, rank, siege, funded, plots, available };
}
export function raiseWonder(w: World, side: Side, at: number) {
  const plan = wonderPlan(w, side);
  if (!plan.available || !plan.plots.includes(at)) return false;
  w.sides[side].save.gold -= tribute.gold;
  society(w, side).charge -= tribute.charge;
  // A rival order arrives after the player's move. Give each defender seven turns.
  const dawn = w.day + duration + side;
  w.wonder = { side, at, dawn };
  for (const lord of w.sides) if (!lord.seen.includes(at)) lord.seen.push(at);
  note(
    w,
    wonderOf(w, side)[0] +
      " rises at " +
      w.map[at].name +
      ". Capture the estate before day " +
      dawn +
      " to stop it.",
  );
  return true;
}
export function contestWonder(w: World) {
  const a = w.wonder;
  if (!a || w.winner !== undefined || w.map[a.at].owner === a.side) return;
  note(
    w,
    "The works at " +
      w.map[a.at].name +
      " have fallen. " +
      wonderOf(w, a.side)[0] +
      " is lost.",
  );
  delete w.wonder;
}
export function wonderDawn(w: World) {
  contestWonder(w);
  const a = w.wonder;
  if (!a || w.winner !== undefined || w.day < a.dawn) return;
  a.complete = true;
  w.winner = a.side;
  note(
    w,
    wonderOf(w, a.side)[0] + " stands complete at " + w.map[a.at].name + ".",
  );
}
export function commissionWonder(w: World, s: Side) {
  if (!wonderWar(w) || w.wonder || keepTier(w.sides[s]) < 3) return;
  const { available, plots } = wonderPlan(w, s);
  if (!available) return;
  const score = (at: number) =>
    (w.map[at].fortified ? 5 : 0) + (s ? 1 : -1) * (at % 9);
  raiseWonder(w, s, plots.sort((a, b) => score(b) - score(a))[0]);
}
export function validWonder(w: World) {
  const a = w.wonder;
  if (a === undefined) return true;
  return (
    !!a &&
    wonderWar(w) &&
    (a.side === 0 || a.side === 1) &&
    Number.isSafeInteger(a.at) &&
    frontierEstate(w, a.at) &&
    w.map[a.at].owner === a.side &&
    w.sides.every((p) => p.seen?.includes(a.at)) &&
    Number.isSafeInteger(a.dawn) &&
    (a.complete === true
      ? w.winner === a.side && a.dawn === w.day
      : a.complete === undefined &&
        a.dawn > w.day &&
        a.dawn <= w.day + duration + a.side)
  );
}
