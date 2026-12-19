import {
  expandSave,
  isHero,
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
    !integer(s.epic, 9) ||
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
  const occupied = new Set<string>();
  const ids = new Set<string>();
  for (const g of s.gear) {
    if (
      !integer(g.tier, 6, 1) ||
      !integer(g.plus, 16) ||
      !integer(g.slot, 5) ||
      !integer(g.rank, 4) ||
      !integer(g.main, 5) ||
      !integer(g.set, 5) ||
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
    if (!s.roster.includes(g.owner) || occupied.has(key))
      throw Error("Invalid owner");
    occupied.add(key);
  }
  return {
    xpTenths: undefined,
    tower: 0,
    dragon: 0,
    trainingXp: 0,
    hardCleared: 0,
    nightmareCleared: 0,
    difficulty: 0,
    ...s,
  };
}
