import { hideBanners, validBanners } from "./lostBanners";
import { books, storyTitle } from "./campaignStories";
import { ranks, names } from "../game";
import { campaign, type Side } from "./realms";
import { boardFor, type Land } from "./land";
import type { World } from "./world";

export const regions = [
  "Homeland",
  "Borderlands",
  "Contested Lands",
  "Ancient Kingdoms",
  "Royal Dominion",
];
export const thresholds = [0, 500, 1500, 3500, 7000];
export const boundaries = [28, 47, 68, 86];
export const divisions = [
  "Initiate",
  "Gladiator · Bronze",
  "Champion · Silver",
  "Elite Champion · Gold",
  "Grandmaster",
  "King’s Challenger",
  "Sovereign",
];
export const division = (rank: number) =>
  [75, 50, 25, 10, 3, 1].filter((n) => rank <= n).length;
export { books };
export const venues = [
  "Spiral Tower",
  "Crown Arena",
  ...books,
  "Underkeep",
  "Dragon shrine",
];
export function venueName(w: World, s: Side, i: number) {
  return i >= 2 && i <= 6 ? storyTitle(w, s, i - 2) : venues[i];
}
export function landmarks(s: Side) {
  return [10, 28, 0, 2, 38, 30, 4, 36, 12].map((id) =>
    s ? id + 8 - 2 * (id % 9) : id,
  );
}
export const points = {
  neutral: 20,
  estate: 30,
  building: 40,
  keep: 250,
  floor: 10,
  guardian: 150,
  division: 200,
  adventure: 350,
  dragon: 200,
  settlement: 250,
  commander: 150,
  quest: 300,
};
type Deed = {
  key: string;
  day: number;
  title: string;
  kind: keyof typeof points;
};
export type Trial = {
  venue: number;
  step: number;
  special?: "defence" | "tournament";
  choice?: 0 | 1;
};
export type RealmRecord = {
  clans?: number[];
  deepVictory?: boolean;
  announced?: number;
  founders: number[];
  discovered: number[];
  deeds: Deed[];
  opened: number[];
  floor: number;
  rank: number;
  best: number;
  inherited?: number[];
  chapters: number[];
  choices: number[];
  cave: number;
  works: number[];
  amber: number;
  influence: number;
  dragon: number;
  actionDay: number;
  veterans?: number[];
  arenaArmy?: number;
  expeditions: number[];
  bouts: number;
  tournament: number;
  defended: number;
  reports: string[];
  champion?: number[];
  lost?: number;
};
export function charterWar(w: World) {
  if (
    w.mandate ||
    (!w.grand && w.sides.length !== 2) ||
    w.day !== 1 ||
    w.renown
  )
    return w;
  function found(s: Side): RealmRecord {
    w.sides[s].save.xpCurve = "ironhold";
    return {
      founders: [...w.sides[s].save.roster],
      discovered: [],
      deeds: [],
      opened: [1],
      floor: 0,
      rank: 100,
      best: 100,
      inherited: [],
      chapters: books.map(() => 0),
      choices: books.map(() => -1),
      cave: 0,
      works: [],
      amber: 0,
      influence: 0,
      dragon: 0,
      actionDay: 0,
      expeditions: [],
      bouts: 0,
      tournament: 0,
      defended: 0,
      reports: [],
    };
  }
  w.renown = [found(0), found(1)];
  if (w.grand) w.banners = hideBanners(w);
  // A rumour locates the entrance. Visiting it still requires a scouted road.
  if (w.grand)
    for (const side of [0, 1] as const) {
      const p = w.sides[side];
      p.seen = [...new Set([...p.seen, ...landmarks(side)])];
    }
  w.log.unshift(
    "Day 1 · The mountain passes are sealed. Find the Tower and the Arena on your side of the river.",
  );
  return w;
}
export function report(w: World, s: Side, title: string, major = true) {
  const r = w.renown?.[s];
  if (!r) return;
  const line =
    "Week " +
    Math.ceil(w.day / 7) +
    " · Day " +
    w.day +
    " · " +
    (s ? names[campaign[w.chapter].enemy] : "Your crown") +
    " · " +
    title;
  r.reports = [line, ...r.reports.slice(0, 39)];
  if (major) {
    w.log.unshift(line);
    w.log.length = Math.min(60, w.log.length);
  }
}
export function discover(w: World, s: Side, id: number) {
  const r = w.renown?.[s];
  if (!r) return;
  const i = landmarks(s).indexOf(id);
  if (i < 0 || r.discovered.includes(i)) return;
  r.discovered.push(i);
  report(w, s, "Discovered " + venueName(w, s, i));
}
export const reputation = (r: RealmRecord) =>
  r.deeds.reduce((sum, d) => sum + points[d.kind], 0);
export const completed = (r: RealmRecord) =>
  r.chapters.filter((n) => n === 12).length;
export function conditions(w: World, s: Side, region: number) {
  const r = w.renown![s],
    p = w.sides[s];
  const list: [string, boolean][] =
    region === 2
      ? [
          ["Raise the keep to tier II", (p.castleTier ?? 1) >= 2],
          ["Tower · " + r.floor + "/10", r.floor >= 10],
          ["Bronze arena · reach #75", r.best <= 75],
          ["Finish one adventure", completed(r) > 0],
        ]
      : region === 3
        ? [
            ["Tower · " + r.floor + "/30", r.floor >= 30],
            ["Gold arena · reach #25", r.best <= 25],
            ["Slay the hard dragon", r.dragon >= 2],
            ["Adventures · " + completed(r) + "/3", completed(r) >= 3],
            ["Establish an underground settlement", r.works.includes(0)],
            [
              "Recruit or promote a Legendary",
              p.save.roster.some(
                (id) =>
                  p.save.oaths?.some((hero) => hero === id) ||
                  (ranks[id] >= 4 &&
                    (!r.founders.includes(id) ||
                      p.save.service?.[id]?.path !== undefined)),
              ),
            ],
          ]
        : [];
  return list;
}
export function updateBorders(w: World, s: Side) {
  const r = w.renown?.[s];
  if (!r) return;
  while (r.opened.length < 5) {
    const next = r.opened.length,
      checks = conditions(w, s, next);
    if (
      reputation(r) < thresholds[next] ||
      checks.filter((c) => c[1]).length < Math.min(4, checks.length)
    )
      break;
    r.opened.push(w.day);
    report(w, s, "Opened the " + regions[next]);
  }
}
export function credit(
  w: World,
  s: Side,
  kind: Deed["kind"],
  id: string | number,
  title: string,
) {
  const r = w.renown?.[s],
    key = kind + "-" + id;
  if (!r || r.deeds.some((d) => d.key === key)) return false;
  r.deeds.push({ key, kind, title, day: w.day });
  if (points[kind] >= 150)
    report(w, s, title + " · +" + points[kind] + " reputation");
  updateBorders(w, s);
  return true;
}
export function district(x: number, s: Side, cols = 105) {
  const distance = ((s ? cols - 1 - x : x) * 105) / cols;
  for (let i = 0; i < boundaries.length; i++)
    if (distance < boundaries[i]) return i;
  return 4;
}
export function barred(w: World, s: Side, id: number) {
  if (!w.renown) return false;
  const b = boardFor(w);
  return district(b.at(id) % b.cols, s, b.cols) >= w.renown[s].opened.length;
}
export function borderRoads(w: World, s: Side, b: Land, allowed: Uint8Array) {
  const r = w.renown?.[s];
  if (!r || r.opened.length === 5) return allowed;
  const mask = allowed.slice();
  for (let k = 0; k < mask.length; k++)
    if (district(k % b.cols, s, b.cols) >= r.opened.length) mask[k] = 0;
  return mask;
}
export function validWar(w: World) {
  if (!validBanners(w)) return false;
  if (w.renown === undefined) return !w.pending?.trial;
  const count = (n: number, max: number) =>
    Number.isInteger(n) && n >= 0 && n <= max;
  if (
    w.mandate ||
    w.sides.length < 2 ||
    w.sides.length > (w.grand ? 8 : 2) ||
    !Array.isArray(w.renown) ||
    w.renown.length !== 2
  )
    return false;
  const challenge = w.pending,
    q = challenge?.trial;
  if (
    q &&
    (!count(q.venue, 8) ||
      !count(q.step, 100) ||
      q.step < 1 ||
      challenge?.type !== "neutral" ||
      (challenge.attacker !== 0 && challenge.attacker !== 1) ||
      challenge.at !== landmarks(challenge.attacker)[q.venue] ||
      (q.special !== undefined &&
        (q.venue !== 1 || !["tournament", "defence"].includes(q.special))) ||
      (q.choice !== undefined && !count(q.choice, 1)))
  )
    return false;
  return w.renown.every(
    (r, s) =>
      r &&
      Array.isArray(r.opened) &&
      r.opened.length >= 1 &&
      r.opened.length <= 5 &&
      Array.isArray(r.deeds) &&
      r.deeds.every(
        (d) =>
          d &&
          Object.hasOwn(points, d.kind) &&
          typeof d.title === "string" &&
          count(d.day, w.day),
      ) &&
      new Set(r.deeds.map((d) => d.key)).size === r.deeds.length &&
      count(r.floor, 100) &&
      count(r.best, 100) &&
      r.best >= 1 &&
      r.best <= r.rank &&
      count(r.rank, 100) &&
      count(r.cave, 12) &&
      count(r.dragon, 2) &&
      count(r.bouts, 3) &&
      count(r.actionDay, w.day) &&
      [
        r.chapters,
        r.choices,
        r.works,
        r.founders,
        r.expeditions,
        r.discovered,
        r.reports,
      ].every(Array.isArray) &&
      r.discovered.every((i) => count(i, 8)) &&
      (r.inherited === undefined ||
        (Array.isArray(r.inherited) &&
          r.inherited.length <= 5 &&
          r.inherited.every((k) => count(k, 4)))) &&
      r.chapters.length === 5 &&
      r.chapters.every((n) => count(n, 12)) &&
      r.choices.length === 5 &&
      r.choices.every((n) => n === -1 || count(n, 1)) &&
      r.reports.every((t) => typeof t === "string") &&
      r.works.every((i) => count(i, 3)) &&
      count(r.amber, 1e9) &&
      count(r.influence, 1e9) &&
      count(r.tournament, w.day) &&
      count(r.defended, w.day) &&
      (r.clans === undefined ||
        (Array.isArray(r.clans) && r.clans.every((i) => count(i, 2)))) &&
      (r.veterans === undefined ||
        (Array.isArray(r.veterans) && r.veterans.every((i) => !!names[i]))) &&
      (r.announced === undefined ||
        (r.announced >= 1 && count(r.announced, r.opened.length))) &&
      (w.sides[s].save?.oaths === undefined ||
        (Array.isArray(w.sides[s].save.oaths) &&
          w.sides[s].save.oaths!.every((id) => [7, 10, 48].includes(id)))) &&
      (!q ||
        challenge?.attacker !== s ||
        (r.discovered.includes(q.venue) &&
          r.actionDay === w.day &&
          (q.venue === 1
            ? q.step ===
              Math.max(
                1,
                Math.min(100, r.rank + (q.special === "defence" ? 1 : -1)),
              )
            : q.venue === 0
              ? q.step === r.floor + 1
              : q.venue === 7
                ? q.step === r.cave + 1
                : q.venue === 8
                  ? q.step === r.dragon + 1
                  : q.step === r.chapters[q.venue - 2] + 1 &&
                    q.step <= 12 &&
                    (q.step !== 5 || q.choice !== undefined)))),
  );
}
