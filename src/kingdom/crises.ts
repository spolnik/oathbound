import type { World, Spoils } from "./world";
import type { Side } from "./realms";
import {
  awardPartyXp,
  rollEquipment,
  names,
  weaponFor,
  knightLevel,
} from "../game";
import { credit, report, barred } from "./renown";
import type { FieldOrder } from "../combat";
import type { Effect } from "../status";

export const crises = [
  {
    title: "The unquiet dead",
    foes: [66, 14, 13],
    ground: 7,
    story:
      "The bell keeper rang the hour after his burial. Now the dead are walking the mill road.",
    choices: [
      [
        "Hold the barricade",
        "Fight for the villagers. Win Defense up and a consecrated helm.",
      ],
      [
        "Loot the crypts",
        "Take 320 gold. The dead follow you into battle with Blight.",
      ],
      [
        "Shelter the living",
        "Spend 4 wood to recruit healers. Gain Regeneration.",
      ],
    ],
    mark: "Sanctuary",
    ruin: "Mass grave",
    prize: 0,
  },
  {
    title: "A dragon over the ford",
    foes: [16],
    ground: 5,
    story:
      "The ferryman found molten silver on the bank. Ashwing is circling the granaries.",
    choices: [
      ["Hunt Ashwing", "Win Attack up and a scale chestplate."],
      [
        "Light a false beacon",
        "Spend 3 wood. Your rival loses 180 gold and opens battles Burning unless protected by a pact.",
      ],
      [
        "Offer a pact",
        "Pay 160 gold for Resistance up and safety from the beacon.",
      ],
    ],
    mark: "Dragon forge",
    ruin: "Scorched ford",
    prize: 2,
  },
  {
    title: "The two seals",
    foes: [10, 8, 7, 3],
    ground: 0,
    story:
      "The marshal demands a second harvest tax. His own soldiers have raised the common banner.",
    choices: [
      [
        "Join the rebels",
        "Win Counterattack and a weapon fitted to your captain.",
      ],
      [
        "Back the marshal",
        "Collect 240 gold and gain Defense up. The marshal keeps his tax.",
      ],
      [
        "Broker peace",
        "Spend 120 gold for Resistance up, 2 influence and peace.",
      ],
    ],
    mark: "Free borough",
    ruin: "Tax collector",
    prize: 6,
  },
  {
    title: "The tournament of thorns",
    foes: [11, 0, 9, 6],
    ground: 3,
    story:
      "The great houses have emptied their watchtowers for the lists. Even the guards are taking bets.",
    choices: [
      [
        "Send your champions",
        "Win gilt gauntlets and Crit up. An undefended camp invites a raid.",
      ],
      [
        "Raid the camp",
        "Take up to 260 gold if your rival enters. Otherwise take only 50 gold.",
      ],
      [
        "Post sentries",
        "Receive 100 gold and Shield. The judges share the gate receipts.",
      ],
    ],
    mark: "Grand lists",
    ruin: "Empty stands",
    prize: 3,
  },
  {
    title: "Below the fallen star",
    foes: [60, 64, 64],
    ground: 8,
    story:
      "A stairway has opened in the crater. Only the first expedition can recover the star metal.",
    choices: [
      [
        "Race for the vault",
        "Win Accuracy up and starforged pauldrons. Only the first victory pays.",
      ],
      [
        "Sell the charts",
        "Collect 130 gems. The buyer seals the lower tunnels.",
      ],
      ["Study the runes", "Invest 6 ore for 650 training XP and Accuracy up."],
    ],
    mark: "Star foundry",
    ruin: "Sealed tunnels",
    prize: 1,
  },
  {
    title: "The white hunger",
    foes: [65, 14, 12],
    ground: 2,
    story:
      "Snow has buried the northern road. The last supply caravan still burns a signal fire.",
    choices: [
      [
        "Cross the pass",
        "Win Speed up, winter boots and 12 wood. A failed crossing leaves the company Slowed.",
      ],
      [
        "Ration the grain",
        "Keep your stores. Lose 60 gold and start battles Slowed.",
      ],
      ["Open the granaries", "Spend 5 wood. Gain Speed up and save the road."],
    ],
    mark: "Warm hearth",
    ruin: "Icebound road",
    prize: 5,
  },
] as const;
export type Response = {
  choice: number;
  day: number;
  captain: number;
  won?: boolean;
  raid?: number;
};
export type Crisis = {
  kind: number;
  day: number;
  at: number;
  answers: [Response | null, Response | null];
};
export const deadline = (e: Crisis) => e.day + 5;
export const activeCrisis = (w: World) => {
  const e = w.crises?.at(-1);
  return e && deadline(e) >= w.day ? e : undefined;
};
export const canSaveByDecision = (e: Crisis) => [0, 1, 2, 5].includes(e.kind);
export const rescued = (e: Crisis) =>
  e.answers.some((a) => a?.won || (a?.choice === 2 && canSaveByDecision(e)));
export function estateChange(w: World, at: number) {
  const e = w.crises
    ?.slice()
    .reverse()
    .find((e) => e.at === at && deadline(e) < w.day);
  if (!e) return;
  const def = crises[e.kind];
  return rescued(e)
    ? { name: def.mark, gold: 45 }
    : { name: def.ruin, gold: -20 };
}
export function eventIncome(w: World, s: Side) {
  if (!w.crises) return 0;
  let gold = 0;
  for (const at of new Set(w.crises.map((e) => e.at)))
    if (w.map[at].owner === s) gold += estateChange(w, at)?.gold ?? 0;
  return gold;
}
export function crisisDawn(w: World) {
  if (!w.grand || !w.renown) return;
  const prev = w.crises?.at(-1);
  if (prev && deadline(prev) + 1 === w.day) {
    const result = estateChange(w, prev.at)!;
    report(
      w,
      0,
      w.map[prev.at].name +
        " · " +
        result.name +
        " · " +
        (result.gold > 0 ? "+" : "") +
        result.gold +
        " daily gold for the holder",
    );
  }
  if (w.day < 4 || (w.day - 4) % 12 || prev?.day === w.day) return;
  const n = Math.floor((w.day - 4) / 12);
  const seed = Array.from(w.seed ?? "").reduce(
    (k, c) => (k * 31 + c.charCodeAt(0)) >>> 0,
    w.chapter,
  );
  const kind = (n + (seed % 6)) % 6;
  const candidates = w.map.flatMap((v, i) =>
    ["V", "G", "W", "O", "S"].includes(v.kind) && !barred(w, (n % 2) as Side, i)
      ? [i]
      : [],
  );
  if (!candidates.length) return;
  const at = candidates[(seed + n * 13) % candidates.length];
  for (const p of w.sides.slice(0, 2))
    if (!p.seen.includes(at)) p.seen.push(at);
  (w.crises ??= []).push({ kind, at, day: w.day, answers: [null, null] });
  report(
    w,
    0,
    crises[kind].title +
      " · " +
      w.map[at].name +
      " · Decide by day " +
      (w.day + 5),
  );
}
export function crisisLevel(w: World, e: Crisis) {
  return Math.min(42, 1 + Math.floor(e.day / 4) + (w.veteran ? 2 : 0));
}
export function costReason(w: World, s: Side, i: number) {
  const e = activeCrisis(w),
    p = w.sides[s];
  if (
    !e ||
    e.answers[s] ||
    w.pending ||
    w.winner !== undefined ||
    w.depths?.party ||
    ![0, 1, 2].includes(i)
  )
    return "Unavailable";
  if (i === 0) {
    if (e.answers[1 - s]?.won) return "Your rival claimed the prize";
    if (p.moves < 1) return "Need 125 MP";
  }
  const wood =
    i === 2 ? [4, 0, 0, 0, 0, 5][e.kind] : i === 1 && e.kind === 1 ? 3 : 0;
  if (p.wood < wood) return "Need " + wood + " wood";
  if (i === 2 && e.kind === 4 && (p.save.ore ?? 0) < 6) return "Need 6 ore";
  const gold = i === 2 ? [0, 160, 120, 0, 0, 0][e.kind] : 0;
  if (p.save.gold < gold) return "Need " + gold + " gold";
}
export function respond(w: World, s: Side, i: number) {
  if (costReason(w, s, i)) return false;
  const e = activeCrisis(w)!,
    p = w.sides[s],
    save = p.save,
    rival = w.sides[1 - s].save;
  const a: Response = { choice: i, captain: save.team[0], day: w.day };
  e.answers[s] = a;
  const def = crises[e.kind];
  report(
    w,
    s,
    names[a.captain] + " · " + def.title + " · " + def.choices[i][0],
  );
  if (i === 0) {
    p.moves -= 1;
    w.pending = { type: "neutral", at: e.at, attacker: s, crisis: e.day };
  } else if (i === 1) {
    switch (e.kind) {
      case 0:
        save.gold += 320;
        break;
      case 1:
        p.wood -= 3;
        if (e.answers[1 - s]?.choice !== 2) {
          a.raid = Math.min(180, rival.gold);
          rival.gold -= a.raid;
        }
        break;
      case 2:
        save.gold += 240;
        break;
      case 3:
        save.gold += 50;
        break;
      case 4:
        save.shards += 130;
        break;
      case 5:
        save.gold = Math.max(0, save.gold - 60);
    }
  } else {
    switch (e.kind) {
      case 0:
        p.wood -= 4;
        break;
      case 1: {
        const fire = e.answers[1 - s];
        save.gold += (fire?.raid ?? 0) - 160;
        if (fire) delete fire.raid;
        break;
      }
      case 2:
        save.gold -= 120;
        w.renown![s].influence += 2;
        break;
      case 3:
        save.gold += 100;
        break;
      case 4:
        save.ore = (save.ore ?? 0) - 6;
        save.trainingXp = (save.trainingXp ?? 0) + 650;
        break;
      case 5:
        p.wood -= 5;
    }
  }
  if (
    e.kind === 3 &&
    e.answers[1 - s] &&
    [i, e.answers[1 - s]!.choice].sort().join() === "0,1"
  ) {
    const thief = i === 1 ? s : 1 - s,
      raider = e.answers[thief]!,
      target = w.sides[1 - thief].save;
    raider.raid = Math.min(210, target.gold);
    target.gold -= raider.raid;
    w.sides[thief].save.gold += raider.raid;
    report(
      w,
      thief as Side,
      "Tournament raid · " + raider.raid + " gold stolen",
    );
  }
  return true;
}
export function crisisOrders(
  w: World,
  s: Side,
  friendly: boolean,
): FieldOrder[] {
  const e = w.crises?.at(-1);
  if (!e || w.day >= e.day + 12) return [];
  const a = e.answers[s];
  const effects: Effect[] = [];
  if (a?.won)
    effects.push(
      (["guard", "might", "counter", "crit", "focus", "haste"] as Effect[])[
        e.kind
      ],
    );
  if (a?.choice === 1 && e.kind === 0) effects.push("rot");
  if (a?.choice === 1 && e.kind === 2) effects.push("guard");
  if (a?.choice === 2)
    effects.push(
      (["regen", "ward", "ward", "shield", "focus", "haste"] as Effect[])[
        e.kind
      ],
    );
  if (e.kind === 1 && e.answers[1 - s]?.choice === 1 && a?.choice !== 2)
    effects.push("burn");
  if (
    e.kind === 5 &&
    (a?.choice === 1 || a?.won === false || (!a && w.day > deadline(e)))
  )
    effects.push("slow");
  return effects.length
    ? [{ label: crises[e.kind].title, effects, turns: 2, friendly }]
    : [];
}
export function resolveCrisis(
  w: World,
  s: Side,
  won: boolean,
): Spoils | undefined {
  const e = activeCrisis(w)!,
    a = e.answers[s]!,
    def = crises[e.kind];
  delete w.pending;
  a.won = won;
  report(
    w,
    s,
    names[a.captain] +
      (won ? " prevailed at " : " fell at ") +
      w.map[e.at].name,
  );
  if (!won) return;
  const p = w.sides[s],
    save = p.save;
  const gear = rollEquipment(
    def.prize,
    [12, 11, 1, 5, 6, 7][e.kind],
    Math.min(6, 3 + Math.floor(w.day / 24)),
    w.day >= 40 ? 4 : 3,
    weaponFor(a.captain),
  );
  save.gear.unshift(gear);
  const xp = 80 + e.day * 3,
    gems = 100,
    gold = 180;
  save.gold += gold;
  save.shards += gems;
  awardPartyXp(save, xp);
  if (e.kind === 5) p.wood += 12;
  credit(w, s, "guardian", "crisis" + e.day, def.title);
  return { gold, xp, gems, ore: 0, item: gear.id };
}
export function rivalResponse(w: World) {
  const e = activeCrisis(w);
  if (!e || e.answers[1] || w.day < e.day + 2 + (e.at % 3)) return;
  const us = e.answers[0],
    p = w.sides[1];
  const i =
    e.kind === 3 && us?.choice === 0
      ? 1
      : e.kind === 1 && us?.choice === 1
        ? 2
        : !us?.won &&
            knightLevel(p.save, p.save.team[0]) + 2 >= crisisLevel(w, e)
          ? 0
          : p.save.gold < 200
            ? 1
            : 2;
  for (const choice of [i, 1, 2, 0])
    if (respond(w, 1, choice)) return crises[e.kind].choices[choice][0];
}
export function validCrises(w: World) {
  if (w.crises === undefined) return w.pending?.crisis === undefined;
  if (!w.grand || !w.renown || !Array.isArray(w.crises)) return false;
  if (
    !w.crises.every(
      (e, n) =>
        e &&
        Number.isInteger(e.kind) &&
        crises[e.kind] &&
        Number.isInteger(e.at) &&
        w.map[e.at] &&
        Number.isSafeInteger(e.day) &&
        e.day > 0 &&
        e.day <= w.day &&
        (!n || w.crises![n - 1].day + 12 <= e.day) &&
        Array.isArray(e.answers) &&
        e.answers.length === 2 &&
        e.answers.every(
          (a, s) =>
            a === null ||
            (a &&
              Number.isInteger(a.choice) &&
              crises[e.kind].choices[a.choice] &&
              Number.isInteger(a.captain) &&
              names[a.captain] &&
              Number.isInteger(a.day) &&
              a.day >= e.day &&
              a.day <= Math.min(w.day, deadline(e)) &&
              (a.raid === undefined ||
                (Number.isInteger(a.raid) && a.raid >= 0 && a.raid <= 210)) &&
              (a.choice === 0
                ? typeof a.won === "boolean" ||
                  (w.pending?.crisis === e.day && w.pending.attacker === s)
                : a.won === undefined)),
        ),
    )
  )
    return false;
  const q = w.pending,
    e = activeCrisis(w);
  return (
    q?.crisis === undefined ||
    !!(
      e &&
      e.day === q.crisis &&
      q.type === "neutral" &&
      !q.trial &&
      q.at === e.at &&
      e.answers[q.attacker]?.choice === 0 &&
      e.answers[q.attacker]?.won === undefined
    )
  );
}
