import { validDistrict } from "./academy";
import { validBond } from "./oaths";
import { validCalls } from "./orders";
import { validWonder } from "./wonders";
import { banners } from "./economy";
import { validBook, validRune } from "../runework";
import { validAffixes } from "../affixes";
import { validBuild } from "../builds";
import { validCrises } from "./crises";
import { validDuels } from "./feuds";
import { validWar } from "./renown";
import { validGoldsmith, validJewel } from "../gems";
import { validMandate } from "./counterclaim";
import { validReign } from "./reign";
import { geography, validContest } from "./epic";
import { validInheritance } from "./dynasty";
import { validMilestone } from "./gareth";
import { validOak } from "./rowan";
import { validRoll } from "./roll";
import { validCinder } from "./cinder";
import { validDepths } from "./depths";
import { validKarth } from "./karth";
import { validEmerald } from "./emerald";
import { validWinter } from "./winter";
import { createBells } from "./blackwood";
import { chapters, names } from "../game";
import { boardFor, isTravelPoint } from "./land";
import {
  validHuntOrder,
  navigation,
  type World,
  type Chronicle,
} from "./world";

export type Bookmark = NonNullable<Chronicle["archives"]>[number];
export function snapshot(world: World, label: string): Bookmark {
  const name =
    chapters[world.chapter] +
    (label.trim() ? " · " + label.trim().slice(0, 40) : "");
  return { name, world: structuredClone(world), time: Date.now() };
}
const format = "oathbound.kingdoms.v2";
async function digest(text: string) {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text),
  );
  return Array.from(new Uint8Array(bytes), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
export async function encodeBookmark(entry: Bookmark) {
  const payload = JSON.stringify(entry);
  return JSON.stringify({ format, payload, checksum: await digest(payload) });
}
// A checksum catches damaged transfers. Validate the structure separately.
// Imports are archived as copies and can never replace an active run directly.
export async function readBookmark(text: string): Promise<Bookmark> {
  const damaged = () => {
    throw Error("Choose an intact Oathbound Kingdoms v2 snapshot.");
  };
  if (text.length > 5000000) return damaged();
  const { format: kind, payload, checksum } = JSON.parse(text);
  if (
    kind !== format ||
    typeof payload !== "string" ||
    checksum !== (await digest(payload))
  )
    return damaged();
  const {
    world: w,
    name,
    time,
  }: Bookmark = JSON.parse(payload, (key, value) => {
    if (key === "__proto__" || key === "constructor" || key === "prototype")
      return damaged();
    return value;
  });
  if (
    typeof name !== "string" ||
    name.length > 120 ||
    !Number.isSafeInteger(time) ||
    !Number.isInteger(w.chapter) ||
    !chapters[w.chapter] ||
    !validInheritance(w) ||
    !Number.isSafeInteger(w.day) ||
    w.day < 1 ||
    typeof w.veteran !== "boolean" ||
    (w.epic !== undefined && (!geography(w.epic) || !w.grand)) ||
    typeof (w.grand ?? false) !== "boolean" ||
    typeof (w.seed ?? "") !== "string" ||
    !Array.isArray(w.log) ||
    !w.log.every((t) => typeof t === "string") ||
    !Array.isArray(w.patrols) ||
    !Array.isArray(w.sides) ||
    w.sides.length < 2 ||
    w.sides.length > 8
  )
    return damaged();
  const b = boardFor(w);
  const valid = (id: number) => isTravelPoint(b, id);
  if (
    !Array.isArray(w.map) ||
    w.map.length !== b.map.length ||
    w.map.some(
      (v, i) =>
        v.kind !== b.map[i].kind ||
        v.name !== b.map[i].name ||
        JSON.stringify(v.links) !== JSON.stringify(b.map[i].links) ||
        (v.owner !== null && !w.sides[v.owner]),
    )
  )
    return damaged();
  if (
    !validWonder(w) ||
    !validWar(w) ||
    !validReign(w) ||
    !validContest(w) ||
    !validMandate(w)
  )
    return damaged();
  const plans = w.fieldPlans;
  if (
    plans !== undefined &&
    (!w.grand ||
      !Array.isArray(plans) ||
      plans.some(
        (p) =>
          !p ||
          !valid(p.at) ||
          !Number.isSafeInteger(p.day) ||
          p.day < 1 ||
          p.day > w.day ||
          (p.victor !== 0 && p.victor !== 1) ||
          !Number.isInteger(p.captain) ||
          !names[p.captain],
      ) ||
      new Set(plans.map((p) => p.at)).size !== plans.length)
  )
    return damaged();
  const repulses = w.road?.repulses;
  if (
    repulses !== undefined &&
    (!Array.isArray(repulses) ||
      repulses.length !== 2 ||
      !repulses.every((n) => Number.isInteger(n) && n >= 0 && n <= 2))
  )
    return damaged();
  if (w.pending && !valid(w.pending.at)) return damaged();
  if (
    (w.cinder !== undefined || w.pending?.drake !== undefined) &&
    !validCinder(w)
  )
    return damaged();
  if (w.karth !== undefined ? !validKarth(w) : !validDepths(w))
    return damaged();
  if (w.emerald !== undefined && !validEmerald(w)) return damaged();
  if (w.winter !== undefined && !validWinter(w, b)) return damaged();
  if (w.bells !== undefined) {
    const bells = w.bells;
    if (!bells || w.chapter !== 1 || !w.grand) return damaged();
    bells.verses ??= createBells(w.map).verses;
    const validSites = (ids: unknown, kinds: string[]) =>
      Array.isArray(ids) &&
      new Set(ids).size === ids.length &&
      ids.every(
        (id) => Number.isInteger(id) && kinds.includes(w.map[id]?.kind),
      );
    if (
      !validSites(bells.shrines, ["H"]) ||
      bells.shrines.length !== 3 ||
      !Array.isArray(bells.verses) ||
      !validSites([...bells.verses, bells.source], ["R"]) ||
      bells.verses.length !== 3 ||
      !Array.isArray(bells.graves) ||
      !Array.isArray(bells.risen) ||
      !validSites([...bells.graves, ...bells.risen], ["R", "B", "H"]) ||
      (bells.escorts !== undefined &&
        (!bells.escorts ||
          typeof bells.escorts !== "object" ||
          Array.isArray(bells.escorts) ||
          Object.keys(bells.escorts).some(
            (id) => !["0", "1", "2"].includes(id),
          ))) ||
      !Array.isArray(bells.rescued) ||
      !validSites(
        [...bells.rescued, ...Object.values(bells.escorts ?? {})],
        ["V"],
      ) ||
      !bells.fires ||
      typeof bells.fires !== "object" ||
      Array.isArray(bells.fires) ||
      Object.entries(bells.fires).some(
        ([site, f]) =>
          !bells.shrines.some((id) => String(id) === site) ||
          (f !== "dawn" && f !== "shadow"),
      ) ||
      !Number.isInteger(bells.charges) ||
      bells.charges < 0 ||
      bells.charges > 9 ||
      (bells.champion !== undefined && ![-1, 10, 11].includes(bells.champion))
    )
      return damaged();
  }
  if (
    w.pending?.bell &&
    (!w.bells ||
      w.pending.at !== w.bells.source ||
      w.pending.attacker !== 0 ||
      w.pending.type !== "neutral")
  )
    return damaged();
  if (
    w.letters !== undefined &&
    (!w.letters ||
      typeof w.letters !== "object" ||
      Array.isArray(w.letters) ||
      Object.values(w.letters).some(
        (a) =>
          !a ||
          !Number.isSafeInteger(a.taken) ||
          (a.choice !== undefined && a.choice !== 0 && a.choice !== 1) ||
          (a.delivered !== undefined && !Number.isSafeInteger(a.delivered)) ||
          (a.used !== undefined &&
            (!Number.isSafeInteger(a.used) || a.used < 0)) ||
          (a.receipt !== undefined && typeof a.receipt !== "string") ||
          (a.memory !== undefined && typeof a.memory !== "string"),
      ))
  )
    return damaged();
  for (const p of w.sides) {
    const s = p.save;
    const t = p.society?.tradition;
    if (
      !valid(p.position) ||
      (p.society && !banners.includes(p.society.house)) ||
      !validCalls(p.society) ||
      !validBond(p, w.day) ||
      (!w.grand && p.society?.bond !== undefined) ||
      !validDistrict(p, w.day) ||
      (t !== undefined &&
        (!t ||
          !["civic", "martial"].includes(t.path) ||
          ![1, 2, 3].includes(t.rank))) ||
      (p.defeatedOn !== undefined &&
        (!p.defeatedOn ||
          typeof p.defeatedOn !== "object" ||
          Array.isArray(p.defeatedOn) ||
          Object.entries(p.defeatedOn).some(
            ([key, day]) =>
              !Number.isSafeInteger(day) ||
              day < 1 ||
              day > w.day ||
              !Number.isInteger(+key) ||
              !names[+key] ||
              !Number.isSafeInteger(p.hurt?.[+key]) ||
              p.hurt[+key] <= w.day ||
              p.hurt[+key] > w.day + 4,
          ))) ||
      (p.builders !== undefined &&
        (!p.builders ||
          !w.grand ||
          !Number.isSafeInteger(p.builders.week) ||
          p.builders.week < 1 ||
          p.builders.week > Math.ceil(w.day / 7) ||
          ![1, 2].includes(p.builders.used))) ||
      (p.recalledWeek !== undefined &&
        (!Number.isInteger(p.recalledWeek) ||
          p.recalledWeek < 1 ||
          p.recalledWeek > Math.ceil(w.day / 7))) ||
      p.seen.some((i) => !w.map[i]) ||
      !Array.isArray(p.built) ||
      !Array.isArray(p.seals) ||
      !Array.isArray(s.gear) ||
      !validGoldsmith(s.goldsmith) ||
      s.gear.some(
        (g) =>
          !g ||
          !validRune(g) ||
          !validAffixes(g) ||
          (g.jewel !== undefined && !validJewel(g)),
      ) ||
      !Array.isArray(s.xp) ||
      !Array.isArray(s.team) ||
      !Array.isArray(s.roster) ||
      !s.roster.every((id) => Number.isInteger(id) && !!names[id]) ||
      !validBook(s) ||
      !validBuild(s) ||
      s.team.length > 4 ||
      !s.team.every((id) => s.roster.includes(id)) ||
      p.companies?.some((a) => !valid(a.position))
    )
      return damaged();
  }
  if (
    !validOak(w) ||
    !validMilestone(w) ||
    (w.oak?.cache ?? w.oak?.road?.convoy?.gear)?.some(
      (g) =>
        !validRune(g) ||
        !validAffixes(g) ||
        (g.jewel !== undefined && !validJewel(g)),
    )
  )
    return damaged();
  if (!validRoll(w) || !validCrises(w) || !validDuels(w)) return damaged();
  if (
    w.pending?.commission !== undefined &&
    (!w.pending.replay ||
      w.pending.type !== "neutral" ||
      !validHuntOrder(
        w,
        w.pending.at,
        w.pending.attacker,
        w.pending.commission,
      ))
  )
    return damaged();
  navigation(w, 0);
  navigation(w, 1);
  return { world: w, name, time };
}
