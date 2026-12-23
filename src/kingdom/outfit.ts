import { issueGear, type SmithOrder } from "./quartermaster";
import { kit } from "../abilities";
import { extraStats } from "../antiquity";
import {
  choose,
  readBuild,
  schools,
  socket,
  socketLimit,
  type Stone,
} from "../builds";
import {
  canEquip,
  equip,
  gearSlots,
  isRing,
  knightLevel,
  mainValue,
  roles,
  setBonus,
  weaponOf,
  weaponSlot,
  type Gear,
  type Save,
} from "../game";
import { activeOn, canCut, etch, linkPlan, type Pattern } from "../runework";

export const freeOrders = { equipment: true, paths: true, gems: true };
export type OutfitOrders = typeof freeOrders & {
  exclude?: number[];
  rune?: { id: number; pattern: Pattern };
};
type Priority = 0 | 1;
// Prefer a defensive opener for sentinels, sustain for Reavers,
// group healing for Clerics and area attacks for ranged units.
function specialization(s: Save, id: number) {
  const role = roles[id],
    old = readBuild(s).paths[id];
  if (!schools[role] || old?.fork !== undefined) return;
  const veteran = knightLevel(s, id) >= 8;
  if (old && !veteran) return;
  const root: Priority =
    old?.root ?? (role === "Guardian" || role === "Reaver" ? 0 : 1);
  const fork: Priority =
    (role === "Guardian" && root === 1) || (role === "Cleric" && root === 0)
      ? 1
      : 0;
  if (!old) choose(s, id, root);
  if (veteran) choose(s, id, root, fork);
  return readBuild(s).paths[id];
}

function giveGear(s: Save, team: number[]) {
  const outfits = team.map((id) => ({
    id,
    worn: s.gear.filter((g) => g.owner === id),
    added: [] as Gear[],
  }));
  const loose = s.gear.filter(
    (g) =>
      g.owner === null &&
      !g.locked &&
      !g.corruption &&
      (g.slot !== weaponSlot || weaponOf(g)),
  );
  // Score actual rolls and pairs rather than judging by rarity alone.
  const rolls = new Map(
    loose.map((g) => [
      g,
      [
        [g.main, mainValue(g)],
        ...g.subs,
        ...(g.ancient ? extraStats(g) : []),
      ] as [number, number][],
    ]),
  );
  for (let slot = 0; slot < gearSlots.length; slot++) {
    const choices = loose.filter(
      (g) =>
        g.owner === null &&
        (g.slot === slot || (isRing(g.slot) && isRing(slot))),
    );
    if (!choices.length) continue;
    const seats = outfits.filter((o) => !o.worn.some((g) => g.slot === slot));
    while (seats.length && choices.length) {
      let score = 0,
        pick = -1,
        wearer = -1;
      for (const [j, { id, worn }] of seats.entries()) {
        const weights =
          roles[id] === "Guardian"
            ? [1.4, 0.75, 1.4, 1.3, 0.5, 0.3, 0.5, 0.7]
            : [0.8, 1.5, 1, 1.6, 1.2, 0.7, 0.6, 0.4];
        for (const [i, g] of choices.entries()) {
          if (!canEquip(g, id)) continue;
          const pair = worn.filter((t) => t.set === g.set).length % 2;
          const link =
            g.rune &&
            worn.some(
              (t) =>
                t.rune?.pattern === g.rune!.pattern &&
                t.rune?.half !== g.rune!.half,
            );
          const value =
            rolls.get(g)!.reduce((v, [stat, n]) => v + n * weights[stat], 0) +
            pair * (setBonus[g.set] ?? 0) * (weights[g.set] ?? 1) +
            (link ? 15 : 0) +
            (g.treasure || g.regalia ? 8 : 0);
          if (value > score) {
            score = value;
            pick = i;
            wearer = j;
          }
        }
      }
      if (pick === -1) break;
      const [g] = choices.splice(pick, 1),
        [o] = seats.splice(wearer, 1);
      equip(s, g, o.id, slot);
      o.added.push(g);
      o.worn.push(g);
    }
  }
  return outfits;
}

export function runeOffer(s: Save, id: number, pattern: Pattern) {
  if (
    !s.team.includes(id) ||
    s.away?.includes(id) ||
    activeOn(s, id).has(pattern)
  )
    return;
  const worn = s.gear.filter((g) => g.owner === id);
  const blank = worn
    .filter((g) => !g.rune && canCut(g))
    .sort((a, b) => b.plus - a.plus || b.tier - a.tier);
  const half = (n: 0 | 1) =>
    worn.find((g) => g.rune?.pattern === pattern && g.rune.half === n) ??
    blank.shift();
  const first = half(0),
    second = half(1);
  if (!first || !second) return;
  return linkPlan(s, pattern, first.id, second.id);
}

// Work on a private draft. Existing choices, occupied sockets, equipped gear
// and other companies are never replaced. Spending requires a separate order.
export function outfit(s: Save, orders: OutfitOrders = freeOrders) {
  const next: Save = {
    ...s,
    gear: s.gear.map((g) => ({ ...g })),
    builds: structuredClone(readBuild(s)),
  };
  const team = s.team.filter(
    (id) =>
      s.roster.includes(id) &&
      !s.away?.includes(id) &&
      !orders.exclude?.includes(id),
  );
  const members = (
    orders.equipment
      ? giveGear(next, team)
      : team.map((id) => ({ id, added: [] as Gear[] }))
  ).map(({ id, added }) => ({
    id,
    added,
    path: orders.paths ? specialization(next, id) : undefined,
    gems: [] as Stone[],
  }));
  if (orders.gems) {
    const b = next.builds!;
    const loose = b.stones
      .filter((g) => g.owner === undefined && g.taint !== "fractured")
      .sort((a, b) => b.kind - a.kind);
    // One per knight before a second socket.
    for (const count of [0, 1])
      for (const member of members) {
        const { id } = member;
        if (
          !loose.length ||
          count >= socketLimit(next, id) ||
          b.stones.filter((g) => g.owner === id).length !== count
        )
          continue;
        const skills = kit(id)
          .map((skill, i) => ({ skill, i }))
          .filter(
            ({ skill, i }) =>
              skill.cooldown &&
              !b.stones.some((g) => g.owner === id && g.skill === i),
          );
        const gem = loose[0];
        const target = skills.sort(
          (a, b) =>
            Number(!!b.skill.healing) - Number(!!a.skill.healing) ||
            b.skill.power - a.skill.power,
        )[0];
        if (target && socket(next, id, target.i, gem.key)) {
          member.gems.push(gem);
          loose.shift();
        }
      }
  }
  const rune =
    orders.rune && team.includes(orders.rune.id)
      ? runeOffer(next, orders.rune.id, orders.rune.pattern)
      : undefined;
  const paid = !!(
    rune &&
    orders.rune &&
    etch(next, orders.rune.pattern, rune.a.id, rune.b.id)
  );
  const changes =
    members.reduce(
      (n, m) => n + m.added.length + m.gems.length + Number(!!m.path),
      0,
    ) + Number(paid);
  return { next, members, rune, changes, valid: !orders.rune || paid };
}
export function applyOutfit(s: Save, orders: OutfitOrders, smith?: SmithOrder) {
  const plan = outfit(s, orders);
  if (!plan.valid || (!plan.changes && !smith)) return false;
  if (
    smith &&
    (!plan.members.some((m) => m.id === smith.id) ||
      !issueGear(plan.next, smith))
  )
    return false;
  const { gear, builds, ore, gold } = plan.next;
  Object.assign(s, { gear, builds, ore, gold });
  return true;
}
