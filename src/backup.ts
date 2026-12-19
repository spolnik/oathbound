import { blessings, length, bosses, type Run } from "./expedition";
import {
  names,
  sets,
  slots,
  rarity,
  weaponSlot,
  weapons,
  canEquip,
  bindWornWeapons,
} from "./game";
import { availablePoints } from "./mastery";
import {
  expandSave,
  isHero,
  epicGuarantee,
  mythicalGuarantee,
  xpSlots,
  unlocked,
  stages,
  type Save,
} from "./game";

function integer(value: number, max = Number.MAX_SAFE_INTEGER, min = 0) {
  return Number.isSafeInteger(value) && value >= min && value <= max;
}
function distinct(values: unknown[]) {
  return values.length === new Set(values).size;
}
function knights(list: number[]) {
  return (
    Array.isArray(list) &&
    distinct(list) &&
    list.every((id) => integer(id) && isHero(id))
  );
}
const list = (xs: number[], max: number) =>
  Array.isArray(xs) && distinct(xs) && xs.every((i) => integer(i, max));
function validRun(r: Run, s: Save) {
  if (
    !r ||
    !knights(r.team) ||
    r.team.length !== 4 ||
    !r.team.every((id) => s.roster.includes(id)) ||
    !Array.isArray(r.health) ||
    r.health.length !== 4 ||
    !r.health.some((h) => h > 0) ||
    !r.health.every((h) => Number.isFinite(h) && h >= 0 && h <= 1) ||
    !list(r.spent, 3) ||
    !integer(r.coins) ||
    !integer(r.level, 30, 1) ||
    !integer(r.floor, length - 1) ||
    !Array.isArray(r.route) ||
    r.route.length !== r.floor ||
    !list(r.blessings, blessings.length - 1) ||
    !Array.isArray(r.map) ||
    r.map.length !== length ||
    (r.pending !== undefined &&
      (!list(r.pending, blessings.length - 1) ||
        !r.pending.length ||
        r.pending.length > 3 ||
        r.pending.some((i) => r.blessings.includes(i)) ||
        !r.floor))
  )
    return false;
  return r.map.every((row, i) => {
    const boss = i % 3 === 2;
    if (
      !Array.isArray(row) ||
      row.length !== (boss ? 1 : 3) ||
      (i < r.floor &&
        (!integer(r.route[i], row.length - 1) ||
          (i % 3 === 1 && Math.abs(r.route[i] - r.route[i - 1]) > 1)))
    )
      return false;
    return row.every(
      (n) =>
        n &&
        integer(n.event, 2) &&
        list(n.offers, blessings.length - 1) &&
        n.offers.length === 3 &&
        Array.isArray(n.foes) &&
        n.foes.every((id) => integer(id, names.length - 1)) &&
        (boss
          ? n.kind === "Boss" &&
            [1, 3].includes(n.foes.length) &&
            n.foes.some((id) => bosses.includes(id))
          : n.kind === "Battle"
            ? n.foes.length === 4
            : ["Merchant", "Treasure", "Mystery"].includes(n.kind) &&
              !n.foes.length),
    );
  });
}

export function parseBackup(text: string): Save {
  const raw: Save = JSON.parse(text);
  if (
    !Array.isArray(raw?.xp) ||
    ![12, 18, xpSlots].includes(raw.xp.length) ||
    (raw.xp.length !== xpSlots &&
      [raw.cleared, raw.hardCleared, raw.nightmareCleared].some(
        (x) => (x ?? 0) > 15,
      )) ||
    !Array.isArray(raw.roster) ||
    raw.roster.some((id) => id >= raw.xp.length) ||
    (raw.xpTenths != null &&
      (!Array.isArray(raw.xpTenths) || raw.xpTenths.length !== raw.xp.length))
  )
    throw Error("Invalid save");
  const s = expandSave(raw);
  if (
    s?.version !== 1 ||
    !integer(s.legacyUnlock ?? 0, 2) ||
    ((s.legacyUnlock ?? 0) >= 1 && s.cleared < 15) ||
    (s.legacyUnlock === 2 && (s.hardCleared ?? 0) < 15) ||
    !integer(s.gold) ||
    !integer(s.shards) ||
    !integer(s.legend, 79) ||
    (s.mythical !== undefined && !integer(s.mythical, mythicalGuarantee - 1)) ||
    !integer(s.epic, epicGuarantee - 1) ||
    !integer(s.cleared, stages.length) ||
    !integer(s.tower ?? 0, 100) ||
    !integer(s.dragon ?? 0, 15) ||
    !integer(s.hardDragon ?? 0, 15) ||
    !integer(s.hardTower ?? 0, 100) ||
    (s.dragonHard != null && typeof s.dragonHard !== "boolean") ||
    (s.towerHard != null && typeof s.towerHard !== "boolean") ||
    (!!(s.dragonHard || s.hardDragon) && s.dragon !== 15) ||
    (!!(s.towerHard || s.hardTower) && s.tower !== 100) ||
    !integer(s.trainingXp ?? 0, Number.MAX_SAFE_INTEGER - 10000) ||
    !integer(s.hardCleared ?? 0, stages.length) ||
    !integer(s.nightmareCleared ?? 0, stages.length) ||
    (!!s.hardCleared && !unlocked(s, 1)) ||
    (!!s.nightmareCleared && !unlocked(s, 2)) ||
    !unlocked(s, s.difficulty ?? 0) ||
    !knights(s.roster) ||
    !knights(s.team) ||
    s.team.length !== 4 ||
    !s.team.every((id) => s.roster.includes(id)) ||
    !s.xp.every((x) => integer(x)) ||
    (s.xpTenths != null &&
      (!Array.isArray(s.xpTenths) ||
        s.xpTenths.length !== s.xp.length ||
        !s.xpTenths.every((x) => integer(x, 9)))) ||
    !Array.isArray(s.gear)
  ) {
    throw Error("Invalid save");
  }
  if (
    s.mastery !== undefined &&
    (!s.mastery ||
      typeof s.mastery !== "object" ||
      Array.isArray(s.mastery) ||
      Object.entries(s.mastery).some(
        ([id, levels]) =>
          String(+id) !== id ||
          !s.roster.includes(+id) ||
          !Array.isArray(levels) ||
          levels.length !== 3 ||
          !levels.every((n) => integer(n, 3)) ||
          availablePoints(s, +id) < 0,
      ))
  )
    throw Error("Invalid masteries");
  if (
    !integer(s.ore ?? 0) ||
    !integer(s.expeditions ?? 0) ||
    (s.depths !== undefined &&
      (!Array.isArray(s.depths) ||
        s.depths.length !== 3 ||
        !s.depths.every((n) => integer(n, 10)))) ||
    (s.run !== undefined && !validRun(s.run, s))
  )
    throw Error("Invalid journey");
  const occupied = new Set<string>();
  const ids = new Set<string>();
  for (const g of s.gear) {
    if (
      !integer(g.tier, 6, 1) ||
      !integer(g.plus, 16) ||
      !integer(g.slot, slots.length - 1) ||
      (g.weapon !== undefined &&
        (g.slot !== weaponSlot || !weapons.includes(g.weapon))) ||
      !integer(g.rank, rarity.length - 1) ||
      !integer(g.main, 5) ||
      !integer(g.set, sets.length - 1) ||
      typeof g.id !== "string" ||
      !g.id ||
      ids.has(g.id) ||
      !Array.isArray(g.subs) ||
      g.subs.length > 4 ||
      !g.subs.every(
        (pair) =>
          Array.isArray(pair) &&
          pair.length === 2 &&
          integer(pair[0], 7) &&
          integer(pair[1], 100, 1),
      ) ||
      !distinct([g.main, ...g.subs.map(([i]) => i)])
    )
      throw Error("Invalid equipment");
    ids.add(g.id);
    if (g.owner === null) continue;
    const key = g.owner + "-" + g.slot;
    if (
      !s.roster.includes(g.owner) ||
      !canEquip(g, g.owner) ||
      occupied.has(key)
    )
      throw Error("Invalid owner");
    occupied.add(key);
  }
  if (s.loadouts !== undefined) {
    if (
      !s.loadouts ||
      typeof s.loadouts !== "object" ||
      Array.isArray(s.loadouts)
    )
      throw Error("Invalid loadouts");
    for (const [id, presets] of Object.entries(s.loadouts)) {
      if (
        !s.roster.includes(+id) ||
        String(+id) !== id ||
        !presets ||
        typeof presets !== "object" ||
        Array.isArray(presets)
      )
        throw Error("Invalid knight");
      for (const [key, items] of Object.entries(presets)) {
        if (
          !["A", "B", "C"].includes(key) ||
          !Array.isArray(items) ||
          !items.length ||
          items.length > slots.length ||
          !items.every((item) => ids.has(item)) ||
          !distinct(
            items.map((item) => s.gear.find((g) => g.id === item)!.slot),
          )
        )
          throw Error("Invalid loadout");
      }
    }
  }
  return {
    xpTenths: undefined,
    tower: 0,
    dragon: 0,
    trainingXp: 0,
    hardCleared: 0,
    nightmareCleared: 0,
    difficulty: 0,
    ...bindWornWeapons(s),
  };
}
