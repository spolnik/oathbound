import { academies, academyId } from "./academy";
import { left, stride } from "./armies";
import type { World, Lord } from "./world";
import { home, type Side } from "./realms";
import {
  traditions,
  traditionIncome,
  type Path,
  type Tradition,
} from "./traditions";
import { buildings, buildingLevel, keepTier } from "./town";
import type { FieldOrder } from "../combat";

export const houses = {
  human: {
    name: "Humans",
    trait: "Guild charter",
    passive: "Better market prices and 20 extra gold per village.",
    power: "Royal fair",
    cost: "120 gold",
    action: "Gain 18 loyalty, 12 prosperity and 10 residents.",
  },
  elf: {
    name: "Elves",
    trait: "Green roads",
    passive: "Sawmills yield two extra wood. Forest ambushes reach four steps.",
    power: "Forest passage",
    cost: "4 wood",
    action: "Travel between the capital and owned sawmills for 60 movement.",
  },
  dwarf: {
    name: "Dwarves",
    trait: "Deep delvers",
    passive: "Quarries yield two extra stone. Mines yield two extra ore.",
    power: "Deep tunnels",
    cost: "3 ore",
    action:
      "Travel between the capital and owned mines or quarries for 60 movement.",
  },
  goblin: {
    name: "Goblins",
    trait: "Spoils of war",
    passive:
      "Steal up to 140 gold per enemy estate captured. Forts cost half gold.",
    power: "Spike traps",
    cost: "2 wood",
    action:
      "Trap an owned estate. The next invading company starts with Poison and Slow.",
  },
  undead: {
    name: "Undead",
    trait: "Soul harvest",
    passive: "Harvest one soul for each defeated opponent. Start with four.",
    power: "Raise the fallen",
    cost: "4 souls",
    action: "Heal every wound and give all armies Regeneration for three days.",
  },
  elemental: {
    name: "Elementals",
    trait: "Ley lines",
    passive: "Gain two mana daily plus two per gem tower. Start with six.",
    power: "Call a storm",
    cost: "6 mana",
    action:
      "Your armies gain Haste and enemy armies suffer Blind for three days.",
  },
  hobgoblin: {
    name: "Hobgoblins",
    trait: "Rule by conquest",
    passive:
      "Win glory in battle, take estates and collect 15 gold per fortified estate daily.",
    power: "War drums",
    cost: "6 glory",
    action:
      "For three days, enemies start battles with Attack down for two turns.",
  },
} as const;
export type House = keyof typeof houses;
export const banners = Object.keys(houses) as House[];
export const native = (chapter: number, s: Side = 0): House =>
  s === 1 && chapter === 1
    ? "undead"
    : s === 1 && chapter === 2
      ? "elemental"
      : (["human", "human", "human", "elf", "dwarf", "goblin"] as const)[
          chapter
        ];
export const disciplines = [
  ["Stewardship", "Granaries", "+2 population growth and +80 capacity.", 5],
  ["Stewardship", "Guild roads", "Market prices improve by 10%.", 10],
  ["Stewardship", "Guild banks", "Earn 10 gold per estate each day.", 16],
  ["Warfare", "Drill yard", "+20 training XP daily.", 5],
  ["Warfare", "Field medicine", "Recover one day faster, minimum one day.", 10],
  ["Warfare", "Veteran officers", "All armies gain 8% attack.", 16],
] as const;
export const policies = ["Relief", "Balanced", "Tribute"] as const;
export type Society = {
  house: House;
  residents: number;
  loyalty: number;
  prosperity: number;
  tax: number;
  science: number;
  studies: number[];
  charge: number;
  tradition?: Tradition;
  district?: Path;
  calls?: Partial<Record<1 | 2 | 3, number>>;
  bond?: import("./oaths").Bond;
  powerDay?: number;
  until?: number;
};
export function found(house: House): Society {
  return {
    house,
    residents: 100,
    loyalty: 70,
    prosperity: 50,
    tax: 1,
    science: 0,
    studies: [],
    charge: house === "undead" ? 4 : house === "elemental" ? 6 : 0,
  };
}
export function readSociety(w: World, s: number) {
  return w.sides[s].society ?? found(native(w.chapter, s === 0 ? 0 : 1));
}
export function society(w: World, s: Side) {
  return (w.sides[s].society ??= found(native(w.chapter, s)));
}
export const studied = (p: Lord, id: number) =>
  !!p.society?.studies.includes(id);
export const limit = (v: number) => Math.max(0, Math.min(100, v));
const open = (w: World) => !w.pending && w.winner === undefined;
export function census(w: World, s: Side) {
  const p = w.sides[s],
    e = readSociety(w, s);
  const lands = w.map.filter((v) => v.owner === s && v.kind !== "C");
  const number = (kind: string) => lands.filter((v) => v.kind === kind).length;
  const villages = number("V"),
    granaries = studied(p, 0);
  const capacity = keepTier(p) * 120 + villages * 50 + (granaries ? 80 : 0);
  const growth =
    e.loyalty < 25
      ? -5
      : Math.min(
          capacity - e.residents,
          1 + villages + (e.prosperity >= 75 ? 2 : 0) + (granaries ? 2 : 0),
        );
  const science =
    1 +
    buildingLevel(p, 4) +
    (e.prosperity >= 75 ? 1 : 0) +
    traditionIncome(e, "science");
  const forts =
    e.house === "hobgoblin" ? lands.filter((v) => v.fortified).length : 0;
  let gain = 0;
  switch (e.house) {
    case "human":
      gain = Number(e.loyalty >= 60) + villages + buildingLevel(p, 1);
      break;
    case "elf":
      gain = 1 + 2 * number("W") + buildingLevel(p, 7);
      break;
    case "dwarf":
      gain = 1 + number("S") + number("O") + buildingLevel(p, 3);
      break;
    case "goblin":
      gain = buildingLevel(p, 3);
      break;
    case "hobgoblin":
      gain = forts;
      break;
    case "elemental":
      gain = 2 + 2 * number("T");
      break;
  }
  const tax =
    e.tax === 0 ? -25 : e.tax === 2 ? Math.floor(e.residents * 0.42) : 0;
  const commerce =
    Math.floor(Math.max(0, e.residents - 100) / 10) * villages +
    Math.max(0, e.prosperity - 50) * Math.min(1, villages);
  const gold =
    tax +
    commerce +
    (e.house === "human" ? 20 * villages : 0) +
    (studied(p, 2) ? 10 * lands.length : 0) +
    forts * 15 +
    traditionIncome(e, "gold");
  return {
    gold,
    capacity,
    growth,
    science,
    villages,
    gain,
    wood:
      (e.house === "elf" ? number("W") * 2 : 0) + traditionIncome(e, "wood"),
    ore:
      (e.house === "dwarf" ? number("O") * 2 : 0) + traditionIncome(e, "ore"),
    stone:
      (e.house === "dwarf" ? number("S") * 2 : 0) + traditionIncome(e, "stone"),
    xp: (studied(p, 3) ? 20 : 0) + traditionIncome(e, "xp"),
    mana: e.house === "elemental" ? gain : 0,
  };
}
export function taxPolicy(w: World, s: Side, policy: number) {
  if (!open(w) || !Number.isInteger(policy) || !policies[policy]) return false;
  society(w, s).tax = policy;
  return true;
}
export function civicDawn(w: World, s: Side) {
  const e = society(w, s),
    c = census(w, s);
  e.residents = Math.max(40, Math.min(c.capacity, e.residents + c.growth));
  e.loyalty = limit(e.loyalty + [5, e.loyalty < 70 ? 1 : 0, -5][e.tax]);
  e.prosperity = limit(
    e.prosperity + (e.loyalty < 25 ? -5 : [2, c.villages ? 1 : 0, -2][e.tax]),
  );
  e.science += c.science;
  e.charge += c.gain;
  if (e.house === "elemental") e.charge = Math.min(30, e.charge);
}
export function canStudy(w: World, s: Side, id: number) {
  const e = readSociety(w, s),
    tech = disciplines[id];
  return (
    open(w) &&
    !!tech &&
    e.science >= tech[3] &&
    !e.studies.includes(id) &&
    (id % 3 === 0 || e.studies.includes(id - 1))
  );
}
export function study(w: World, s: Side, id: number) {
  if (!canStudy(w, s, id)) return false;
  const e = society(w, s);
  e.science -= disciplines[id][3];
  e.studies.push(id);
  return true;
}
export const goods = ["wood", "stone", "ore"] as const;
export type Goods = (typeof goods)[number];
export function prices(w: World, s: Side, good: Goods) {
  const e = readSociety(w, s);
  const rate = Math.min(
    24,
    (e.house === "human" ? 10 : 0) +
      (studied(w.sides[s], 1) ? 10 : 0) +
      Math.floor((e.prosperity - 50) / 5),
  );
  const base = good === "ore" ? 100 : 75;
  return {
    buy: Math.round(base * (1 - rate / 100)),
    sell: Math.round(base * (0.45 + rate / 100)),
  };
}
export function exchange(w: World, s: Side, good: Goods, buy: boolean) {
  if (!open(w) || !goods.includes(good)) return false;
  const p = w.sides[s],
    rates = prices(w, s, good);
  const held = good === "ore" ? (p.save.ore ?? 0) : p[good];
  if (buy ? p.save.gold < rates.buy : held < 3) return false;
  p.save.gold += buy ? -rates.buy : rates.sell;
  const amount = held + (buy ? 3 : -3);
  if (good === "ore") p.save.ore = amount;
  else p[good] = amount;
  return true;
}
export function destinations(w: World, s: Side) {
  const p = w.sides[s],
    e = readSociety(w, s);
  if (e.house === "goblin")
    return w.map.flatMap((v, i) =>
      v.owner === s && i !== home[s] && !v.trap ? [i] : [],
    );
  const kinds =
    e.house === "elf" ? ["W"] : e.house === "dwarf" ? ["G", "O", "S"] : [];
  if (!kinds.length) return [];
  const sites = w.map.flatMap((v, i) =>
    v.owner === s && (i === home[s] || kinds.includes(v.kind)) ? [i] : [],
  );
  return sites.includes(p.position)
    ? sites.filter(
        (i) =>
          i !== p.position &&
          !p.companies?.some((a) => a.position === i) &&
          ![
            w.sides[s ? 0 : 1].position,
            ...(w.sides[s ? 0 : 1].companies ?? []).map((a) => a.position),
          ].includes(i),
      )
    : [];
}
export function canInvoke(w: World, s: Side, to?: number) {
  const p = w.sides[s],
    e = readSociety(w, s);
  if (!open(w) || e.powerDay === w.day) return false;
  if (e.house === "human") return p.save.gold >= 120;
  if (
    e.house === "elemental" ||
    e.house === "undead" ||
    e.house === "hobgoblin"
  )
    return (
      e.charge >= (e.house === "undead" ? 4 : 6) &&
      !(e.until && e.until > w.day)
    );
  if (to === undefined || !destinations(w, s).includes(to)) return false;
  if (e.house === "goblin") return p.wood >= 2;
  return (
    left(p) >= 60 && (e.house === "elf" ? p.wood >= 4 : (p.save.ore ?? 0) >= 3)
  );
}
export function invoke(w: World, s: Side, to?: number) {
  if (!canInvoke(w, s, to)) return false;
  const p = w.sides[s],
    e = society(w, s);
  e.powerDay = w.day;
  switch (e.house) {
    case "human":
      p.save.gold -= 120;
      e.loyalty = limit(e.loyalty + 18);
      e.prosperity = limit(e.prosperity + 12);
      e.residents = Math.min(census(w, s).capacity, e.residents + 10);
      break;
    case "undead":
    case "elemental":
    case "hobgoblin":
      e.charge -= e.house === "undead" ? 4 : 6;
      e.until = w.day + 3;
      if (e.house === "undead") {
        p.hurt = {};
        delete p.defeatedOn;
      }
      break;
    case "goblin":
      p.wood -= 2;
      w.map[to!].trap = true;
      break;
    case "dwarf":
    case "elf":
      if (e.house === "dwarf") p.save.ore = (p.save.ore ?? 0) - 3;
      else p.wood -= 4;
      p.position = to!;
      p.moves = (left(p) - 60) / stride;
      delete p.destination;
      break;
  }
  return true;
}
export function armyOrders(w: World, s: Side, friendly: boolean): FieldOrder[] {
  const e = readSociety(w, s),
    orders: FieldOrder[] = [];
  if (e.district === "martial") {
    const m = academies[e.house].martial;
    orders.push({
      friendly: m.hostile ? !friendly : friendly,
      effects: [m.effect],
      turns: buildingLevel(w.sides[s], academyId),
      label: m.name,
    });
  }
  if (e.tradition?.path === "martial") {
    const drill = traditions[e.house].martial;
    orders.push({
      friendly: drill.hostile ? !friendly : friendly,
      effects: [drill.effect],
      turns: e.tradition.rank,
      label: drill.name,
    });
  }
  if (e.until && w.day < e.until) {
    if (e.house === "hobgoblin")
      orders.push({
        friendly: !friendly,
        effects: ["weak"],
        turns: 2,
        label: houses.hobgoblin.power,
      });
    if (e.house === "undead")
      orders.push({
        friendly,
        effects: ["regen"],
        turns: 3,
        label: "Raise the fallen",
      });
    if (e.house === "elemental")
      orders.push(
        { friendly, effects: ["haste"], turns: 2, label: "Storm winds" },
        {
          friendly: !friendly,
          effects: ["blind"],
          turns: 2,
          label: "Storm clouds",
        },
      );
  }
  return orders;
}
export function realmOrders(
  w: World,
  s: Side,
  at: number,
  friendly: boolean,
): FieldOrder[] {
  const orders = armyOrders(w, s, friendly);
  if (w.map[at]?.owner === s && w.map[at].trap)
    orders.push({
      friendly: !friendly,
      effects: ["poison", "slow"],
      turns: 2,
      label: "Spike traps",
    });
  return orders;
}
export function governEconomy(w: World, s: Side) {
  const e = society(w, s),
    p = w.sides[s];
  const policy =
    e.loyalty < 55 ? 0 : e.loyalty >= 70 && p.save.gold < 200 ? 2 : 1;
  taxPolicy(w, s, policy);
  const preference =
    e.tradition?.path ?? (p.wins >= 3 || w.veteran ? "martial" : "civic");
  const alternate = preference === "martial" ? "civic" : "martial";
  const advanced =
    specialize(w, s, preference) ||
    (!e.tradition && specialize(w, s, alternate));
  // Save both currencies for a rank the city can support. Healing remains an emergency expense.
  const plan = schoolPlan(w, s, e.tradition?.path ?? preference);
  const fallback =
    !e.tradition && !plan.canResearch ? schoolPlan(w, s, alternate) : undefined;
  const reserve = plan.canResearch
    ? plan
    : fallback?.canResearch
      ? fallback
      : undefined;
  const spendable = e.charge - (reserve?.cost ?? 0);
  if (!advanced) {
    const surplus = e.science - (reserve?.knowledge ?? 0);
    for (const id of [3, 0, 4, 1, 5, 2])
      if (disciplines[id][3] <= surplus && study(w, s, id)) break;
  }
  if (e.house === "hobgoblin" && spendable >= 6) invoke(w, s);
  for (const good of ["wood", "stone"] as const)
    if (p[good] < 5 && p.save.gold > 400) exchange(w, s, good, true);
  if (e.house === "goblin" && p.wood >= 7) invoke(w, s, destinations(w, s)[0]);
  if (e.house === "undead" && Object.values(p.hurt).some((day) => day > w.day))
    invoke(w, s);
  if (e.house === "elemental" && spendable > 9) invoke(w, s);
  if (e.house === "human" && p.save.gold >= 1000 && e.prosperity < 90)
    invoke(w, s);
  return e.charge - (reserve?.cost ?? 0);
}

export function schoolPlan(w: World, s: Side, path: Path) {
  const lord = w.sides[s],
    e = readSociety(w, s);
  const spec = traditions[e.house][path],
    prior = e.tradition;
  const chosen = prior?.path === path;
  const rank = chosen ? prior.rank : 0,
    target = Math.min(rank + 1, 3);
  const knowledge = [0, 5, 10, 16][target],
    cost = [0, 6, 12, 18][target];
  const needs = buildingLevel(lord, spec.plot) < target;
  const reason =
    prior && !chosen
      ? "Other path chosen"
      : rank >= 3
        ? "Mastered"
        : needs
          ? "Requires " +
            buildings[spec.plot][0] +
            " " +
            ["", "I", "II", "III"][target]
          : e.science < knowledge || e.charge < cost
            ? "Gather resources"
            : undefined;
  return {
    spec,
    rank,
    chosen,
    target,
    knowledge,
    cost,
    reason,
    canResearch: (!prior || chosen) && !needs && rank < 3,
  };
}
export function specialize(w: World, s: Side, path: Path) {
  if (
    w.pending ||
    w.winner !== undefined ||
    (path !== "martial" && path !== "civic")
  )
    return false;
  const plan = schoolPlan(w, s, path);
  if (plan.reason) return false;
  const e = society(w, s);
  e.science -= plan.knowledge;
  e.charge -= plan.cost;
  e.tradition = { path, rank: plan.target };
  return true;
}
