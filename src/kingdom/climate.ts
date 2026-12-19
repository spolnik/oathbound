import type { World } from "./world";
import { keepTier } from "./town";
import { production } from "./realms";
const seasons = ["Spring", "Summer", "Autumn", "Winter"] as const;
export function climate(w: World) {
  const season = seasons[Math.floor((w.day - 1) / 7) % 4];
  const base = [...(w.seed ?? "")].reduce(
    (n, c) => (n * 31 + c.charCodeAt(0)) >>> 0,
    w.chapter * 13,
  );
  const omen = w.portents?.index;
  const rain = (base + w.day * 7) % 11 < 3;
  const weather =
    omen === 4
      ? "Ashfall"
      : omen === 7
        ? "Snow"
        : omen === 1
          ? "Blood moon"
          : omen === 3
            ? "Eclipse"
            : omen === 6
              ? "Starfall"
              : w.chapter === 2 || season === "Winter"
                ? "Snow"
                : rain
                  ? "Rain"
                  : season === "Autumn"
                    ? "Leaves"
                    : w.chapter === 5
                      ? "Embers"
                      : w.chapter === 3 || season === "Spring"
                        ? "Blossom"
                        : "Sunlight";
  return { season, weather, base };
}
// Only call for holdings under observation. Unseen construction stays hidden.
export function district(w: World, id: number) {
  const site = w.map[id];
  if (
    !site ||
    site.owner === null ||
    (!production[site.kind] && site.kind !== "C")
  )
    return;
  const lord = w.sides[site.owner];
  if (!lord) return;
  const keep = site.kind === "C",
    tier = keepTier(lord);
  const society = lord.society;
  const wealth = society?.prosperity ?? 50;
  const unrest = (society?.loyalty ?? 70) < 25;
  const homes = keep
    ? Math.min(4, Math.floor(lord.built.length / 3) + tier - 1)
    : Number(wealth >= 60) + Number(wealth >= 80);
  return {
    homes,
    unrest,
    defenses: site.fortified ? 2 : keep ? tier - 1 : 0,
    works: keep && !!lord.work,
    color: lord.court?.color ?? (site.owner === 0 ? "#51c6ff" : "#ff6752"),
  };
}
