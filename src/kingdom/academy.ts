import type { World, Lord } from "./world";
import type { House } from "./economy";
import type { Side } from "./realms";
import type { Path } from "./traditions";
import { effects, type Effect } from "../status";
import { buildingLevel } from "./buildingLevel";

export const academyId = 4;
export const branches = ["civic", "martial"] as const;
type Yield = "gold" | "wood" | "stone" | "xp" | "ore" | "gems";
type School = {
  civic: {
    name: string;
    site: string;
    source: string;
    goods: Yield;
    amount: number;
  };
  martial: { name: string; effect: Effect; hostile?: boolean };
};
export const academies: Record<House, School> = {
  human: {
    civic: {
      name: "Guild Exchange",
      site: "V",
      source: "village",
      goods: "gold",
      amount: 40,
    },
    martial: { name: "Sunspire Chapel", effect: "regen" },
  },
  elf: {
    civic: {
      name: "Moonseed Gardens",
      site: "W",
      source: "sawmill",
      goods: "gems",
      amount: 10,
    },
    martial: { name: "Thornwatch", effect: "crit" },
  },
  dwarf: {
    civic: {
      name: "Runestone Foundry",
      site: "S",
      source: "quarry",
      goods: "ore",
      amount: 3,
    },
    martial: { name: "Hammer Vault", effect: "counter" },
  },
  goblin: {
    civic: {
      name: "Cogwheel Mint",
      site: "O",
      source: "iron mine",
      goods: "gold",
      amount: 55,
    },
    martial: { name: "Venom Distillery", effect: "poison", hostile: true },
  },
  hobgoblin: {
    civic: {
      name: "Tribute Hall",
      site: "G",
      source: "gold mine",
      goods: "xp",
      amount: 40,
    },
    martial: { name: "Siege College", effect: "rend", hostile: true },
  },
  undead: {
    civic: {
      name: "Memory Crypt",
      site: "V",
      source: "village",
      goods: "xp",
      amount: 35,
    },
    martial: { name: "Veil of Dusk", effect: "frail", hostile: true },
  },
  elemental: {
    civic: {
      name: "Prism Treasury",
      site: "T",
      source: "gem tower",
      goods: "gems",
      amount: 12,
    },
    martial: { name: "Tempest Spire", effect: "slow", hostile: true },
  },
};
export const districtCost = { gold: 400, wood: 5, stone: 5, time: 3 };
export function districtText(house: House, path: Path, level: number) {
  const { civic: c, martial: m } = academies[house];
  if (path === "civic")
    return (
      "+" +
      c.amount * level +
      " " +
      (c.goods === "xp" ? "training XP" : c.goods) +
      " daily, plus " +
      c.amount +
      " per connected " +
      c.source +
      "."
    );
  return (
    (m.hostile ? "Enemies" : "Allies") +
    " start with " +
    effects[m.effect][0] +
    " for " +
    level +
    (level === 1 ? " turn." : " turns.")
  );
}
export function districtPlan(w: World, s: Side) {
  const p = w.sides[s],
    level = buildingLevel(p, academyId),
    e = p.society;
  const { gold, stone, wood } = districtCost;
  const reason =
    w.winner !== undefined || w.pending
      ? "Finish the encounter first"
      : e?.district
        ? "District in service"
        : p.work
          ? "Builders busy until day " + p.work.ready
          : !level
            ? "Build the Academy first"
            : !e?.tradition
              ? "Choose a specialization in Realm"
              : p.save.gold < gold || p.wood < wood || p.stone < stone
                ? "Gather the missing resources"
                : undefined;
  return { reason, level, available: !reason };
}
export function commissionDistrict(w: World, s: Side, path: Path) {
  if (!branches.includes(path) || !districtPlan(w, s).available) return false;
  const p = w.sides[s],
    { gold, stone, wood, time } = districtCost;
  p.save.gold -= gold;
  p.stone -= stone;
  p.wood -= wood;
  p.work = { id: academyId, ready: w.day + time, district: path };
  return true;
}
export function validDistrict(p: Lord, day: number) {
  const built = p.society?.district,
    order = p.work?.district;
  if (built === undefined && order === undefined) return true;
  if (
    !p.society?.tradition ||
    !Array.isArray(p.built) ||
    !p.built.includes(academyId)
  )
    return false;
  if (built !== undefined)
    return branches.includes(built) && order === undefined;
  return (
    order !== undefined &&
    branches.includes(order) &&
    p.work!.id === academyId &&
    Number.isSafeInteger(p.work!.ready) &&
    p.work!.ready >= day &&
    p.work!.ready <= day + districtCost.time
  );
}
