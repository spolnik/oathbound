import {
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
  const s: Save = JSON.parse(text);
  if (
    s?.version !== 1 ||
    !integer(s.gold) ||
    !integer(s.shards) ||
    !integer(s.legend, 79) ||
    (s.mythical !== undefined && !integer(s.mythical, mythicalGuarantee - 1)) ||
    !integer(s.epic, 9) ||
    !integer(s.cleared, stages.length) ||
    !integer(s.tower ?? 0, 100) ||
    !integer(s.dragon ?? 0, 15) ||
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
    !Array.isArray(s.xp) ||
    ![12, xpSlots].includes(s.xp.length) ||
    s.roster.some((id) => id >= s.xp.length) ||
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
          integer(pair[0], 5) &&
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
