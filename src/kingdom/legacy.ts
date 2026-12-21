import { heal } from "./injuries";
import { promotion, promote, school } from "./promotions";
import { oath, attributes, knightLevel, names, roles } from "../game";
import type { World, Lord } from "./world";
import type { Side } from "./realms";
import type { FieldOrder } from "../combat";
import { faction } from "../factions";

export const paths = [
  {
    name: "Vanguard",
    perk: "+8% attack",
    order: "Forced march",
    action: "Gain 125 movement now.",
    forks: [
      {
        name: "Duelist",
        effect: "crit",
        perk: "Crit up",
        cap: "Executioner",
        boost: "+15% attack",
      },
      {
        name: "Pathfinder",
        effect: "haste",
        perk: "Speed up",
        cap: "Trailblazer",
        boost: "80 gold per victory",
      },
    ],
  },
  {
    name: "Warden",
    perk: "+10% health",
    order: "Field hospital",
    action: "Heal every wound in this company.",
    forks: [
      {
        name: "Sentinel",
        effect: "guard",
        perk: "Defense up",
        cap: "Iron oath",
        boost: "+18% health",
      },
      {
        name: "Chaplain",
        effect: "regen",
        perk: "Regeneration",
        cap: "Mentor",
        boost: "+30 training XP per victory",
      },
    ],
  },
] as const;
export type Career = { path: 0 | 1; fork?: 0 | 1; cap?: boolean };
export const legends = [
  {
    name: "Mirror of Ash",
    source: "Defeat a dragon",
    effect: "counter",
    perk: "Counterattack for two turns",
    turns: 2,
  },
  {
    name: "Crown of Salt",
    source: "Seize a castle town",
    effect: "immortal",
    perk: "Immortal for one turn",
    turns: 1,
  },
  {
    name: "Hearthstone",
    source: "Win a gear dungeon",
    effect: "regen",
    perk: "Regeneration for four turns",
    turns: 4,
  },
  {
    name: "Moonshard",
    source: "Follow a buried map",
    effect: "haste",
    perk: "Speed up for four turns",
    turns: 4,
  },
  {
    name: "Solar seal",
    source: "Hunt the wandering sovereign",
    effect: "might",
    perk: "Attack up for four turns",
    turns: 4,
  },
] as const;
export type Legacy = {
  careers: Record<number, Career>;
  together: Record<string, number>;
  artifacts: Record<number, number | null>;
  ordered?: number;
};
export function legacy(p: Lord): Legacy {
  return (p.legacy ??= { careers: {}, together: {}, artifacts: {} });
}
export const levels = [3, 7, 12];
export function train(p: Lord, id: number, stage: number, choice: 0 | 1) {
  const c = p.legacy?.careers[id];
  if (
    !p.save.roster.includes(id) ||
    stage !== (!c ? 0 : c.fork === undefined ? 1 : c.cap ? 3 : 2) ||
    stage >= levels.length ||
    knightLevel(p.save, id) < levels[stage] ||
    ![0, 1].includes(choice)
  )
    return false;
  if (!c) legacy(p).careers[id] = { path: choice };
  else if (stage === 1) c.fork = choice;
  else c.cap = true;
  return true;
}
export function findRelic(p: Lord, index: number) {
  if (!legends[index] || p.legacy?.artifacts[index] !== undefined) return false;
  legacy(p).artifacts[index] = null;
  return true;
}
export function equipRelic(p: Lord, index: number, id: number | null) {
  const owned = p.legacy?.artifacts;
  if (
    !owned ||
    owned[index] === undefined ||
    !legends[index] ||
    (id !== null && !p.save.roster.includes(id))
  )
    return false;
  if (id !== null)
    for (const k of Object.keys(owned)) if (owned[+k] === id) owned[+k] = null;
  owned[index] = id;
  return true;
}
const pair = (a: number, b: number) => Math.min(a, b) + "-" + Math.max(a, b);
export const fought = (p: Lord, a: number, b: number) =>
  p.legacy?.together[pair(a, b)] ?? 0;
export function shareVictory(p: Lord, team: number[]) {
  const book = legacy(p);
  let gold = 0;
  for (const [i, id] of team.entries()) {
    if (p.save.roster.includes(id) && school(id)) {
      const records = (p.save.service ??= {});
      (records[id] ??= { wins: 0 }).wins++;
    }
    const c = book.careers[id];
    if (c?.cap && c.fork === 1) {
      if (c.path === 0) gold += 80;
      else p.save.trainingXp = (p.save.trainingXp ?? 0) + 30;
    }
    for (const other of team.slice(i + 1)) {
      const key = pair(id, other);
      book.together[key] = (book.together[key] ?? 0) + 1;
    }
  }
  return gold;
}
export function careerBonus(p: Lord, id: number, team: number[]) {
  const c = p.legacy?.careers[id];
  let hp = 0,
    attack = 0;
  for (const other of team) {
    if (other === id) continue;
    const n = fought(p, id, other);
    if (n >= 3) hp += 0.02;
    if (n >= 7) attack += 0.02;
  }
  if (c?.path === 0) attack += 0.08 + (c.cap && c.fork === 0 ? 0.15 : 0);
  if (c?.path === 1) hp += 0.1 + (c.cap && c.fork === 0 ? 0.18 : 0);
  return { hp, attack };
}
export function careerOrders(p: Lord, team: number[], friendly: boolean) {
  const orders: FieldOrder[] = [];
  for (const id of team) {
    const c = p.legacy?.careers[id];
    const form = oath(p.save, id);
    if (form)
      orders.push({
        unit: id === 10 ? undefined : id,
        friendly,
        effects: [form.effect],
        turns: form.turns,
        label: names[id] + " · " + form.name,
      });
    const veteran = promotion(p.save, id);
    if (veteran?.effect) {
      const unit =
        veteran.effect === "shield"
          ? team.reduce((a, b) =>
              attributes(p.save, a).hp <= attributes(p.save, b).hp ? a : b,
            )
          : id;
      orders.push({
        unit,
        friendly,
        effects: [veteran.effect],
        turns: veteran.turns,
        label: names[id] + " · " + veteran.name,
      });
    }
    if (c?.fork !== undefined) {
      const f = paths[c.path].forks[c.fork];
      orders.push({
        unit: id,
        friendly,
        effects: [f.effect],
        turns: 2,
        label: names[id] + " · " + f.name,
      });
    }
    const artifact = legends.find((_, i) => p.legacy?.artifacts[i] === id);
    if (artifact)
      orders.push({
        unit: id,
        friendly,
        effects: [artifact.effect],
        turns: artifact.turns,
        label: names[id] + " · " + artifact.name,
      });
  }
  if (
    team.length === 4 &&
    team.every((id) => p.save.roster.includes(id)) &&
    team.some((id) => p.legacy?.careers[id])
  ) {
    if (new Set(team.map((id) => roles[id])).size === 4)
      orders.push({
        friendly,
        effects: ["focus"],
        turns: 2,
        label: "Four callings · Accuracy up",
      });
    if (new Set(team.map((id) => faction(id))).size === 1)
      orders.push({
        friendly,
        effects: ["ward"],
        turns: 2,
        label: "Common banner · Resistance up",
      });
  }
  return orders;
}
export function canOrder(w: World, s: Side) {
  const p = w.sides[s],
    c = p.legacy?.careers[p.save.team[0]];
  return (
    !!c &&
    !w.pending &&
    w.winner === undefined &&
    p.legacy?.ordered !== Math.ceil(w.day / 7) &&
    (c.path === 0 || p.save.team.some((id) => (p.hurt[id] ?? 0) > w.day))
  );
}
export function command(w: World, s: Side) {
  if (!canOrder(w, s)) return false;
  const p = w.sides[s],
    book = legacy(p),
    c = book.careers[p.save.team[0]];
  book.ordered = Math.ceil(w.day / 7);
  if (c.path === 0) p.moves += 1;
  else for (const id of p.save.team) heal(p, id);
  return true;
}
export function trainRival(p: Lord) {
  for (const id of p.save.roster) {
    if (p.save.service?.[id]?.path === undefined)
      promote(p.save, id, id % 2 ? 1 : 0);
    const offensive = roles[id] === "Ranger" || roles[id] === "Reaver";
    train(p, id, 0, offensive ? 0 : 1);
    train(p, id, 1, id % 2 ? 1 : 0);
    train(p, id, 2, 0);
  }
  const team = [...p.save.team].sort(
    (a, b) => knightLevel(p.save, b) - knightLevel(p.save, a),
  );
  let slot = 0;
  for (const [key] of Object.entries(p.legacy?.artifacts ?? {}))
    if (slot < team.length) equipRelic(p, +key, team[slot++]);
}
