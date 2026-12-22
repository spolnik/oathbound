import { previewField, siegePlan, type Engine } from "../adventureTactics";
import { omenFor } from "../hunt";
import { createBattle, type LiveBattle, type Field } from "../combat";
import { fresh, xpAtLevel } from "../game";
import { deploy, layouts, valid } from "./tactics";
import { randomFor } from "./land";
import { adventures, type Tale, type Stop } from "./adventures";
import type { Chronicle } from "./world";

export type Path = 0 | 1;
export type Formation = keyof typeof layouts;
export type Sortie = {
  story: string;
  captain: number;
  iron: boolean;
  seed: number;
  route: Path[];
  hp: number[];
  rested: boolean;
  protected: boolean;
  formation: Formation;
  slots?: number[];
  engine?: Engine;
  pending?: Path;
  result?: "won" | "lost";
};
export type TaleRecord = {
  run: Sortie;
  victories: number;
  seals: number;
  endings: Path[];
  iron?: boolean;
};

export function taleOf(run: Sortie) {
  return adventures.find((x) => x.key === run.story)!;
}
export function party(run: Sortie) {
  return [run.captain, ...taleOf(run).companions];
}
export function stageOf(run: Sortie) {
  return run.route.length;
}
export function gifts(run: Sortie) {
  const tale = taleOf(run);
  return run.route.slice(0, 2).map((branch, i) => tale.roads[i][branch]);
}
export function options(run: Sortie): Stop[] {
  if (run.result) return [];
  const tale = taleOf(run);
  return tale.roads[stageOf(run)] ?? [tale.last];
}
export function embark(
  tale: Tale,
  captain: number,
  iron = false,
  seed = Math.floor(Math.random() * 4294967296),
): Sortie {
  if (!tale.captains.includes(captain))
    throw Error("Choose a captain from this realm.");
  return {
    story: tale.key,
    captain,
    iron,
    seed,
    route: [],
    hp: [1, 1, 1, 1],
    rested: false,
    protected: true,
    formation: "Shield wall",
  };
}
export function canRest(run: Sortie) {
  return (
    !run.result &&
    !run.iron &&
    run.pending === undefined &&
    !run.rested &&
    run.hp.some((x) => x < 1)
  );
}
export function makeCamp(run: Sortie): Sortie {
  return canRest(run) ? { ...run, rested: true, hp: [1, 1, 1, 1] } : run;
}
export function challenge(run: Sortie, road: Path): Sortie {
  if (run.pending !== undefined || !options(run)[road]) return run;
  return { ...run, pending: road };
}
export function enemyLevel(run: Sortie, stop: Stop) {
  return stop.level + (run.iron ? 2 : 0);
}
export const borrowedLevel = 12;
function sortiePlan(
  run: Sortie,
  branch: Path,
  slots = run.slots,
  engine = run.engine,
) {
  const stop = options(run)[branch];
  if (!stop) throw Error("Choose an open road first.");
  const team = party(run);
  const formation = valid(slots) ? slots : deploy(team, layouts[run.formation]);
  const chosen: Engine = engine === "Catapult" ? "Catapult" : "Ram";
  const boss = stageOf(run) === 2;
  const terrain = stop.ground;
  const omen = omenFor(stop.foes[0]);
  const vault = stop.foes[0] === 16;
  const field: Field = {
    foes: stop.foes,
    lv: enemyLevel(run, stop),
    boss,
    tactics: { terrain, slots: formation },
    vault,
    skirmish: !vault,
    hunt: !!omen,
    siege:
      boss && terrain === "Battlements"
        ? siegePlan(chosen, run.iron ? 160 : 120, 6)
        : undefined,
    initialHealth: run.hp.slice(),
    orders: gifts(run).map((r) => ({
      label: r.gift,
      effects: [r.boon],
      friendly: true,
      turns: 2,
    })),
    bonus: (_, friendly) => {
      const scale =
        !friendly && boss && run.iron ? (taleOf(run).ironPower ?? 1) : 1;
      return { health: scale, attack: scale };
    },
  };
  return {
    team,
    title: stop.name,
    road: undefined,
    formation,
    chosen,
    field,
    terrain,
    omen,
  };
}

export function previewSortie(
  run: Sortie,
  branch: Path,
  slots?: number[],
  engine?: Engine,
) {
  return previewField(sortiePlan(run, branch, slots, engine), "Campaign");
}

export function sortieBattle(run: Sortie) {
  const branch = run.pending;
  if (branch === undefined) throw Error("Choose an open road first.");
  const { team, field } = sortiePlan(run, branch);
  const save = fresh();
  save.team = team;
  save.roster = [...team];
  save.xp.fill(xpAtLevel(save, borrowedLevel));
  const random = randomFor(run.seed + 1013 * stageOf(run) + branch * 7919);
  return createBattle(save, 0, random, "Campaign", null, field);
}
export function settleSortie(run: Sortie, fight: LiveBattle): Sortie {
  if (run.pending === undefined || fight.turn || run.result) return run;
  const stop = options(run)[run.pending];
  const ids = [...party(run), ...stop.foes];
  if (
    ids.length !== fight.ids.length ||
    ids.some((id, i) => fight.ids[i] !== id)
  )
    return run;
  const hp = fight.frames.at(-1)!.hp.slice(0, 4);
  const survived = hp[ids.indexOf(taleOf(run).ward)] > 0;
  const route = run.route.concat(run.pending);
  const result = !fight.won ? "lost" : route.length === 3 ? "won" : undefined;
  const next: Sortie = {
    ...run,
    route,
    result,
    protected: run.protected && survived,
    // The party travels on together. Fallen fighters get only the march recovery.
    hp: hp.map((x, i) =>
      Math.min(1, x / fight.units[i].hp + (result ? 0 : 0.25)),
    ),
  };
  delete next.pending;
  return next;
}
export function seals(run: Sortie) {
  return run.result === "won"
    ? 1 + Number(run.protected) + Number(!run.rested)
    : 0;
}
export function storeSortie(book: Chronicle, run: Sortie): Chronicle {
  const prev = book.adventures?.[run.story];
  if (prev?.run === run) return book;
  // Only a completed fight can award an ending. Opening the page again,
  // restarting or returning to the realm map never counts as a second win.
  const victory =
    run.result === "won" &&
    prev?.run.pending !== undefined &&
    prev.run.seed === run.seed &&
    prev.run.route.length === 2;
  const record: TaleRecord = {
    run,
    victories: (prev?.victories ?? 0) + Number(victory),
    seals: Math.max(prev?.seals ?? 0, victory ? seals(run) : 0),
    endings: victory
      ? [...new Set([...(prev?.endings ?? []), run.route[1]])]
      : (prev?.endings ?? []),
    iron: prev?.iron || (victory && run.iron),
  };
  return { ...book, adventures: { ...book.adventures, [run.story]: record } };
}
