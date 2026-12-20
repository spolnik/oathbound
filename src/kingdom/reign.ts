import { names } from "../game";
import { heal, injuryDays } from "./injuries";
import { allowance, left, stride } from "./armies";
import { keepId } from "./town";
import { heraldry, otherCourt } from "./diplomacy";
import type { World } from "./world";

export const rulers = [11, 28, 38, 47] as const;
export type Ruler = (typeof rulers)[number];
export const edicts = {
  11: [
    "Sanctuary",
    "150 gold",
    "Heal every injured knight in the selected company. Spent movement stays spent.",
    "Bring the wounded to my tent. Tonight the royal guard can sleep under the stars.",
  ],
  28: [
    "Moonlit ride",
    "3 wood",
    "Restore up to 75 MP to the selected company, up to its daily limit.",
    "Cut willow for the crossings. By the time their sentries wake we will be on the far bank.",
  ],
  38: [
    "Night shift",
    "4 ore",
    "Finish an ordinary building one day earlier, as soon as tomorrow.",
    "Give me four ingots. I’ll take the night shift myself, and the masons can have their sons home for supper.",
  ],
  47: [
    "Second hunt",
    "120 gold",
    "Recover one attack point spent on a gear hunt today.",
    "My scouts know a way back in. Pay them fairly. I have seen what happens to those who don’t.",
  ],
} as const;
export const trials = {
  levy: [
    "War levy",
    "Lose 25% of your daily gold income. Battle loot and trade are exempt.",
  ],
  foot: ["No recall", "Give up the weekly teleport to your castle."],
  lone: [
    "One banner",
    "Command only one field company. Castle guards remain available.",
  ],
} as const;
export type Trial = keyof typeof trials;
export const trialKeys = Object.keys(trials) as Trial[];
export type Reign = {
  rival?: boolean;
  ruler?: Ruler;
  ally?: number;
  trials: Trial[];
  issued?: number;
};
export function choices(r?: Reign): Reign {
  return {
    ...(r?.rival ? { rival: true } : {}),
    ruler: r?.ruler,
    ally: r?.ally,
    trials: [...(r?.trials ?? [])],
  };
}
export const hasRules = (r: Reign) =>
  !!r.rival ||
  r.ruler !== undefined ||
  r.ally !== undefined ||
  r.trials.length > 0;
export function validRules(r: Reign) {
  return (
    !!r &&
    (r.rival === undefined || typeof r.rival === "boolean") &&
    (!r.rival || r.ruler === undefined) &&
    Array.isArray(r.trials) &&
    r.trials.every((t) => trialKeys.includes(t)) &&
    new Set(r.trials).size === r.trials.length &&
    (r.ruler === undefined || rulers.includes(r.ruler)) &&
    (r.ally === undefined ||
      (Number.isInteger(r.ally) && r.ally >= 0 && r.ally < heraldry.length))
  );
}
export function validReign(w: World) {
  const r = w.reign;
  if (r === undefined) return true;
  if (!validRules(r) || !hasRules(r)) return false;
  if (
    r.issued !== undefined &&
    (!r.ruler ||
      !Number.isInteger(r.issued) ||
      r.issued < 1 ||
      r.issued > Math.ceil(w.day / 7))
  )
    return false;
  if (r.ruler && !w.sides[0]?.save?.roster?.includes(r.ruler)) return false;
  if (r.trials.includes("lone") && w.sides[0]?.companies?.length) return false;
  return (
    r.ally === undefined ||
    !!(
      w.council?.pacts &&
      w.sides[2]?.court?.name === heraldry[r.ally][0] &&
      w.sides[3]?.court?.name === heraldry[otherCourt(r.ally)][0]
    )
  );
}
export function royalHonours(w: World) {
  const r = w.reign;
  if (!r || w.winner !== 0) return [];
  return [
    ...(r.ruler ? ["Reign of " + names[r.ruler]] : []),
    ...(r.ally !== undefined ? ["Ally of " + heraldry[r.ally][0]] : []),
    ...r.trials.map((t) => trials[t][0]),
  ];
}
export function edictBlock(w: World) {
  const r = w.reign,
    p = w.sides[0];
  if (
    !r?.ruler ||
    w.pending ||
    w.rivalQueue ||
    w.depths?.party ||
    w.winner !== undefined
  )
    return "Unavailable";
  if (r.issued === Math.ceil(w.day / 7))
    return "Ready day " + (r.issued * 7 + 1);
  switch (r.ruler) {
    case 11:
      if (!p.save.team.some((id) => injuryDays(p, id, w.day)))
        return "No injuries in this company";
      if (p.save.gold < 150) return "Need 150 gold";
      break;
    case 28:
      if (left(p) >= allowance(p)) return "Full movement";
      if (p.wood < 3) return "Need 3 wood";
      break;
    case 38:
      if (!p.work || p.work.id === keepId) return "Start a building project";
      if (p.work.ready <= w.day + 1) return "Already due tomorrow";
      if ((p.save.ore ?? 0) < 4) return "Need 4 ore";
      break;
    case 47:
      if (p.attacks?.day !== w.day || p.attacks.used < 1)
        return "Spend an attack point first";
      if (p.save.gold < 120) return "Need 120 gold";
  }
}
export function issueEdict(w: World) {
  const r = w.reign,
    p = w.sides[0];
  if (!r?.ruler || edictBlock(w)) return false;
  let result: string;
  switch (r.ruler) {
    case 11: {
      const wounded = p.save.team.filter((id) => injuryDays(p, id, w.day));
      p.save.gold -= 150;
      for (const id of wounded) heal(p, id);
      result = "Healed " + wounded.map((id) => names[id]).join(", ");
      break;
    }
    case 28: {
      const extra = Math.min(75, allowance(p) - left(p));
      p.wood -= 3;
      p.moves = (left(p) + extra) / stride;
      result = "Restored " + extra + " MP";
      break;
    }
    case 38:
      p.save.ore = (p.save.ore ?? 0) - 4;
      p.work!.ready--;
      result = "Construction due day " + p.work!.ready;
      break;
    case 47:
      p.save.gold -= 120;
      p.attacks!.used--;
      result = "Restored 1 attack point";
      break;
  }
  r.issued = Math.ceil(w.day / 7);
  w.log.unshift("Day " + w.day + " · " + names[r.ruler] + " · " + result + ".");
  return true;
}
