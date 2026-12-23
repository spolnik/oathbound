import {
  attributes,
  canEquip,
  family,
  gearName,
  gearSlots,
  isRing,
  names,
  rarity,
  ringSeat,
  signature,
  sets,
  stats,
  weaponNames,
  weaponOf,
  type Gear,
  type Save,
} from "./game";
import { setText } from "./forge";
import { gifts } from "./awakening";
import { heirloomIndex } from "./kingdom/heirlooms";
import { affixName } from "./affixes";
import { ancientBase, extraStats } from "./antiquity";
import { patterns } from "./runework";
import { describeMark } from "./kingdom/treasure";

export const pageSize = 20;
export const byArrival = -1,
  byRarity = -2,
  byStars = -3,
  byLevel = -4;
export const allGear = {
  query: "",
  slot: -1,
  group: -1,
  fitsOnly: false,
  state: "all",
  order: byArrival,
  upgrades: false,
};
export type StashFilter = typeof allGear;
const normalize = (s: string) => s.toLowerCase().replace(/['’]/g, "").trim();

function keywords(g: Gear) {
  const part = g.rune && patterns[g.rune.pattern];
  const mark = g.inscription && describeMark(g.inscription);
  const weapon = weaponOf(g);
  return normalize(
    [
      gearName(g),
      family(g),
      gearSlots[g.slot],
      sets[g.set],
      g.set >= 8 && setText(g.set),
      g.treasure && signature(g),
      g.regalia && gifts[heirloomIndex(g.regalia)],
      weapon && weaponNames[weapon],
      rarity[g.rank],
      stats[g.main],
      ...g.subs.map(
        ([stat], i) =>
          stats[stat] + (g.affixes ? " " + affixName(stat, i) : ""),
      ),
      g.owner === null ? "unequipped" : names[g.owner],
      g.locked && "locked",
      g.ancient && "ancient",
      g.ancient && ancientBase(g)?.[0],
      g.corruption && "corrupted",
      g.corruption?.rite,
      ...extraStats(g).map(([k]) => stats[k]),
      g.rune && "rune",
      part?.name,
      part?.effect,
      g.rune && part?.glyphs[g.rune.half],
      mark?.name,
      mark?.effect,
      g.inscription?.source,
    ]
      .filter(Boolean)
      .join(" "),
  );
}

export function gearMatches(query: string) {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  return (g: Gear, label = "") => {
    if (!words.length) return true;
    const line = keywords(g) + " " + normalize(label);
    return words.every((term) =>
      /^#\d+$/.test(term)
        ? line.split(" ").includes(term)
        : term === "common"
          ? g.rank === 0
          : line.includes(term),
    );
  };
}

// Scope each comparison to the knight's own equipment. Cloning the entire
// treasury per item makes a stat sort quadratic in campaign length.
export function compareGear(save: Save, knight: number) {
  const own = { ...save, gear: save.gear.filter((g) => g.owner === knight) };
  const before = Object.values(attributes(own, knight));
  return (g: Gear, slot?: number) => {
    if (
      g.owner === knight ||
      !canEquip(g, knight) ||
      save.away?.includes(knight)
    )
      return;
    const seat = ringSeat(own, knight, g, slot);
    const gear = [
      ...own.gear.filter((t) => t.slot !== seat),
      { ...g, owner: knight, slot: seat },
    ];
    return Object.values(attributes({ ...own, gear }, knight)).map(
      (n, i) => Math.round((n - before[i]) * 10) / 10,
    );
  };
}

export function browseGear(save: Save, knight: number, filters: StashFilter) {
  const { slot, group, fitsOnly, state, order, upgrades } = filters;
  const matches = gearMatches(filters.query);
  const bonuses = new Map<string, number>();
  const compare = order >= 0 ? compareGear(save, knight) : undefined;
  const counts = sets.map(() => 0);
  const items = save.gear.filter((g) => {
    if (g.set >= 0) counts[g.set]++;
    if (slot !== -1 && g.slot !== slot && !(isRing(g.slot) && isRing(slot)))
      return false;
    if (
      group !== -1 &&
      !(group === -3 ? g.jewel : group === -2 ? g.treasure : g.set === group)
    )
      return false;
    if ((fitsOnly || compare) && !canEquip(g, knight)) return false;
    if (
      (state === "spare" && g.owner !== null) ||
      (state === "worn" && g.owner === null) ||
      (state === "locked" && !g.locked) ||
      (state === "ancient" && !g.ancient) ||
      (state === "rune" && !g.rune) ||
      (state === "corrupted" && !g.corruption) ||
      (state === "heirloom" && !g.regalia)
    )
      return false;
    if (!matches(g)) return false;
    if (compare) {
      const gain = compare(g, slot)?.[order] ?? 0;
      if (upgrades && gain <= 0) return false;
      bonuses.set(g.id, gain);
    }
    return true;
  });
  const rank = (a: Gear, b: Gear) =>
    b.rank - a.rank || b.tier - a.tier || b.plus - a.plus;
  if (order !== byArrival)
    items.sort((a, b) => {
      if (order === byStars) return b.tier - a.tier || rank(a, b);
      if (order === byLevel) return b.plus - a.plus || rank(a, b);
      if (order === byRarity) return rank(a, b);
      return bonuses.get(b.id)! - bonuses.get(a.id)! || rank(a, b);
    });
  return { items, bonuses, counts };
}
