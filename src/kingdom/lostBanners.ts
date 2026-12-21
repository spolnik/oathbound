import type { World, Challenge } from "./world";
import { seedKey, type Side } from "./realms";
import { makeGear, names, weaponFor } from "../game";
import { inscriptions } from "./treasure";

export const banners = [
  [
    27,
    "The Quiet Hunt",
    "Duskflight",
    16,
    "hunter",
    "A silver arrow pins a map to the bark. The second arrow lands at your feet.",
  ],
  [
    28,
    "The Door in the Oak",
    "Rootguard",
    10,
    "ward",
    "A door opens in a dead tree. A lone sentinel guards the stairs beneath it.",
  ],
  [
    37,
    "The Last Hearth",
    "Snowblind",
    8,
    "mercy",
    "A brazier burns under six feet of ice. Its keeper has waited a century for relief.",
  ],
  [
    38,
    "The Hollow Foundry",
    "Debt of Iron",
    17,
    "axe",
    "The forge has gone cold. The hammering comes from the far side of the sealed gate.",
  ],
  [
    47,
    "The Nine Vials",
    "Waspwing",
    13,
    "briar",
    "Nine bottles turn slowly in the breeze. A green thread runs from each cork to the road.",
  ],
  [
    48,
    "The Red Standard",
    "Furnace Tooth",
    14,
    "cinder",
    "Someone has sewn the banners of six armies into a single crimson flag.",
  ],
] as const;
export type Trophy = (typeof banners)[number][2];
export type LostBanner = { at: number; banner: number; claimed?: Side };
export function hideBanners(w: World) {
  // Independent of the map generator's random stream. Changing an encounter
  // never rerolls the board, and the actual positions persist in the save.
  const hash = (k: string) => {
    let n = seedKey([w.seed, w.chapter, w.epic, k].join("/"));
    n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
    return (n ^ (n >>> 16)) >>> 0;
  };
  const order = banners
    .map((_, i) => i)
    .sort((a, b) => hash("lord" + a) - hash("lord" + b));
  const result: LostBanner[] = [];
  for (const s of [0, 1] as const) {
    const sites = w.map.flatMap((v, i) =>
      i >= 45 &&
      ["H", "B", "R"].includes(v.kind) &&
      (s ? v.x > 7 : v.x < 7) &&
      !w.road?.seats.includes(i) &&
      !w.road?.supply.flat().includes(i) &&
      !w.bells?.shrines.includes(i) &&
      !w.bells?.verses.includes(i) &&
      w.bells?.source !== i &&
      !w.marches?.sites.includes(i) &&
      w.hall?.rescueAt !== i
        ? [i]
        : [],
    );
    const shuffled = sites
      .map((at) => ({ at, score: hash("site/" + at) }))
      .sort((a, b) => a.score - b.score);
    // One banner near each homeland, another towards its border, one further inland.
    for (const x of [3, 6, 1]) {
      const j = shuffled.findIndex(
        ({ at }) => Math.abs((s ? 14 - w.map[at].x : w.map[at].x) - x) <= 1,
      );
      const spot = shuffled.splice(j < 0 ? 0 : j, 1)[0];
      if (spot) result.push({ at: spot.at, banner: order[result.length] });
    }
  }
  return result;
}
export function lostBanner(w: World, at: number) {
  return w.banners?.find((b) => b.at === at && b.claimed === undefined);
}
export function bannerBattle(w: World, q: Challenge) {
  if (
    q.type !== "neutral" ||
    q.underground !== undefined ||
    q.trial ||
    q.replay ||
    q.bell ||
    q.drake !== undefined ||
    w.bells?.risen.includes(q.at)
  )
    return;
  return lostBanner(w, q.at);
}
export function trophy(b: LostBanner, s: Side) {
  b.claimed = s;
  const [id, title, regalia, set, key] = banners[b.banner];
  const item = makeGear(6, set, 5, 4, weaponFor(id));
  item.regalia = regalia;
  item.inscription = {
    key,
    value: inscriptions[key][2],
    source: names[id] + " · " + title,
  };
  return item;
}
export function validBanners(w: World) {
  if (w.banners === undefined) return true;
  return (
    !!w.grand &&
    !!w.renown &&
    Array.isArray(w.banners) &&
    w.banners.length <= banners.length &&
    w.banners.every(
      (b) =>
        b &&
        Number.isInteger(b.at) &&
        b.at >= 45 &&
        ["B", "H", "R"].includes(w.map[b.at]?.kind) &&
        Number.isInteger(b.banner) &&
        !!banners[b.banner] &&
        (b.claimed === undefined || b.claimed === 0 || b.claimed === 1),
    ) &&
    new Set(w.banners.map((b) => b.at)).size === w.banners.length &&
    new Set(w.banners.map((b) => b.banner)).size === w.banners.length
  );
}
