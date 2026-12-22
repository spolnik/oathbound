import type { House, Society } from "./economy";
import type { Effect } from "../status";

export type Path = "civic" | "martial";
export type Tradition = { path: Path; rank: number };
type School = {
  resource: string;
  source: string;
  civic: {
    name: string;
    plot: number;
    yields: Partial<
      Record<"gold" | "wood" | "stone" | "ore" | "science" | "xp", number>
    >;
  };
  martial: { name: string; plot: number; effect: Effect; hostile?: boolean };
};
export const traditions: Record<House, School> = {
  human: {
    resource: "faith",
    source:
      "Gain 1 at dawn at 60+ loyalty, plus 1 per village and Hall of Vows tier.",
    civic: {
      name: "Pilgrim hostels",
      plot: 1,
      yields: { gold: 45, science: 1 },
    },
    martial: { name: "Knights of the Reliquary", plot: 2, effect: "ward" },
  },
  elf: {
    resource: "spirits",
    source: "Gain 1 at dawn, plus 2 per sawmill and 1 per Watchtower tier.",
    civic: { name: "Living terraces", plot: 0, yields: { wood: 3, gold: 25 } },
    martial: { name: "Thorn archers", plot: 7, effect: "focus" },
  },
  dwarf: {
    resource: "runes",
    source: "Gain 1 at dawn, plus 1 per quarry, iron mine and Blacksmith tier.",
    civic: { name: "Deep smelters", plot: 3, yields: { stone: 2, ore: 3 } },
    martial: { name: "Iron phalanx", plot: 6, effect: "guard" },
  },
  goblin: {
    resource: "scrap",
    source: "Gain 3 per battle won, plus 1 at dawn per Blacksmith tier.",
    civic: { name: "Salvage exchange", plot: 0, yields: { gold: 35, ore: 2 } },
    martial: { name: "Powder sappers", plot: 3, effect: "burn", hostile: true },
  },
  hobgoblin: {
    resource: "glory",
    source:
      "Gain 3 per estate taken, 2 per battle won and 1 per fortified estate at dawn.",
    civic: { name: "Tribute office", plot: 0, yields: { gold: 40, xp: 20 } },
    martial: { name: "Red lancers", plot: 8, effect: "might" },
  },
  undead: {
    resource: "souls",
    source: "Harvest 1 per fallen opponent when you win a battle.",
    civic: { name: "Tomb scribes", plot: 4, yields: { science: 1, xp: 30 } },
    martial: { name: "Grave legion", plot: 2, effect: "rot", hostile: true },
  },
  elemental: {
    resource: "mana",
    source: "Gain 2 at dawn, plus 2 per gem tower. Capacity 30.",
    civic: { name: "Crystal lattice", plot: 4, yields: { science: 1, ore: 2 } },
    martial: { name: "Frostbinders", plot: 7, effect: "slow", hostile: true },
  },
};
export function traditionIncome(
  e: Society,
  key: keyof School["civic"]["yields"],
) {
  const t = e.tradition;
  return t?.path === "civic"
    ? (traditions[e.house].civic.yields[key] ?? 0) * t.rank
    : 0;
}
