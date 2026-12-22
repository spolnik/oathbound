import {
  type Save,
  awardPartyXp,
  knightLevel,
  rollEquipment,
  enemies,
  slots,
  sets,
  campaignXp,
} from "./game";
export const blessings = [
  ["Blood Pact", "+40% ATK. Lose 5% max HP at each turn start."],
  ["Winter’s Curse", "Critical strikes have a 35% chance to Freeze."],
  ["Phoenix Feather", "Each knight can rise once per run at 40% HP."],
  [
    "Chain Reaction",
    "A poisoned foe’s death spreads Poison to every survivor on their side.",
  ],
  ["Adder’s Gift", "Each direct hit has a 35% chance to inflict Poison."],
  ["Red Chalice", "Heal for 20% of direct damage dealt."],
  ["First Light", "Start every battle with a shield."],
  ["Gale", "Gain 18% speed."],
  ["Eagle Eye", "Gain 30 critical chance."],
  ["Oathkeeper", "Recover 10% max HP after every victory."],
];
export type Kind = "Battle" | "Boss" | "Merchant" | "Treasure" | "Mystery";
export type Node = {
  kind: Kind;
  foes: number[];
  offers: number[];
  event: number;
};
export type Run = {
  team: number[];
  health: number[];
  spent: number[];
  blessings: number[];
  coins: number;
  floor: number;
  route: number[];
  map: Node[][];
  level: number;
  pending?: number[];
};
export const length = 12;
export const bosses = [16, 65, 66, 67, 51, 55, 59, 60, 61, 62, 63];
export const eventNames = [
  "The blood altar",
  "Shrine of the lost",
  "The ferryman",
];
export const eventTexts = [
  "Trade 15% max HP from each living knight for a blessing. The altar leaves at least 1 HP.",
  "A silver bell sounds. Restore all survivors by 30%, or call a fallen knight back.",
  "Pay the ferryman 20 crowns for a blessing or raid his purse for 35 crowns.",
];
export function beginRun(s: Save, random = Math.random) {
  if (s.run) return;
  const pick = <T>(a: T[]) => a[Math.floor(random() * a.length)];
  const bag = bosses.slice();
  const map = Array.from({ length }, (_, i) => {
    const boss = i % 3 === 2;
    const b = boss ? bag.splice(Math.floor(random() * bag.length), 1)[0] : -1;
    const types: Kind[] =
      i % 3 === 0
        ? ["Battle", "Battle", "Battle"]
        : ["Merchant", "Treasure", "Mystery"];
    return Array.from({ length: boss ? 1 : 3 }, (): Node => {
      const kind = boss
        ? "Boss"
        : types.splice(Math.floor(random() * types.length), 1)[0];
      const foes = boss
        ? b === 66
          ? [66, 14, 12]
          : b >= 60 && b <= 63
            ? [64, b, 64]
            : b < 60 && b !== 16
              ? [b, 13, 12]
              : [b]
        : kind === "Battle"
          ? enemies(pick([0, 2, 6, 9, 15, 16, 20, 21, 25, 26]))
          : [];
      const variants = blessings.map((_, k) => k);
      const offers = Array.from(
        { length: 3 },
        () => variants.splice(Math.floor(random() * variants.length), 1)[0],
      );
      return { kind, foes, offers, event: Math.floor(random() * 3) };
    });
  });
  // The opening teaches the three stops. Later forks move one side
  // encounter forward so a party can seek aid before taking another fight.
  for (let i = 3; i < length; i += 3) {
    const side = random() < 0.5 ? 0 : 2;
    [map[i][side], map[i + 1][side]] = [map[i + 1][side], map[i][side]];
  }
  s.run = {
    team: s.team.slice(),
    health: [1, 1, 1, 1],
    blessings: [],
    spent: [],
    coins: 30,
    level: Math.max(
      1,
      Math.floor(
        (s.team.reduce((n, id) => n + knightLevel(s, id), 0) / 4) * 0.58,
      ),
    ),
    floor: 0,
    route: [],
    map,
  };
}
export const runLevel = (r: Run) =>
  r.level + Math.floor(r.floor * (0.9 + r.level * 0.065));
export function accessible(r: Run, lane: number) {
  const last = r.route.at(-1);
  return (
    !r.pending &&
    !!r.map[r.floor]?.[lane] &&
    (r.floor % 3 !== 1 || last === undefined || Math.abs(last - lane) <= 1)
  );
}
export const offers = (r: Run, n: Node) =>
  [...new Set([...n.offers, ...blessings.map((_, i) => i)])]
    .filter((i) => !r.blessings.includes(i))
    .slice(0, 3);
function restore(r: Run, amount: number) {
  r.health = r.health.map((h) => (h ? Math.min(1, h + amount) : 0));
}
function advance(r: Run, lane: number) {
  r.route.push(lane);
  r.floor++;
}
export function visit(r: Run, lane: number, choice: number) {
  if (!accessible(r, lane)) return;
  const n = r.map[r.floor][lane],
    boon = offers(r, n).includes(choice);
  if (n.foes.length) return;
  if (n.kind === "Treasure") {
    if (choice === -1) r.coins += 55;
    else if (boon) r.blessings.push(choice);
    else return;
  } else if (n.kind === "Merchant") {
    if (boon && r.coins >= 50) {
      r.coins -= 50;
      r.blessings.push(choice);
    } else if (choice === -1 && r.coins >= 25) {
      r.coins -= 25;
      restore(r, 0.45);
    } else if (choice <= -10 && r.coins >= 40 && r.health[-10 - choice] === 0) {
      r.coins -= 40;
      r.health[-10 - choice] = 0.55;
    } else if (choice !== -2) return;
  } else if (n.event === 1) {
    if (choice === -1) restore(r, 0.3);
    else if (choice <= -10 && r.health[-10 - choice] === 0)
      r.health[-10 - choice] = 0.55;
    else return;
  } else if (choice === -1) r.coins += n.event ? 35 : 20;
  else if (boon) {
    if (n.event === 0)
      r.health = r.health.map((h) => (h ? Math.max(0.001, h - 0.15) : 0));
    else if (r.coins >= 20) r.coins -= 20;
    else return;
    r.blessings.push(choice);
  } else return;
  advance(r, lane);
}
export function claim(r: Run, choice: number) {
  if (!r.pending?.includes(choice)) return;
  r.blessings.push(choice);
  delete r.pending;
}
export const prize = "500 gems · 2,500 gold · 45 ore · 6★ Legendary gear";
export function settle(
  s: Save,
  lane: number,
  won: boolean,
  hp: number[],
  max: number[],
  spent: number[],
) {
  const r = s.run;
  if (!r || !accessible(r, lane) || !r.map[r.floor][lane].foes.length)
    throw Error("Route unavailable");
  if (!won) {
    delete s.run;
    return [];
  }
  const node = r.map[r.floor][lane];
  if (
    !r.team.every(
      (_, i) =>
        Number.isInteger(hp[i]) && hp[i] >= 0 && hp[i] <= max[i] && max[i] > 0,
    ) ||
    !hp.slice(0, 4).some((v) => v > 0)
  )
    throw Error("Invalid survivors");
  r.health = r.team.map((_, i) => hp[i] / max[i]);
  r.spent = spent.slice();
  r.coins += node.kind === "Boss" ? 50 : 25;
  if (r.blessings.includes(9)) restore(r, 0.1);
  const earned = awardPartyXp(
    { ...s, team: r.team, xpTenths: (s.xpTenths ??= s.xp.map(() => 0)) },
    campaignXp(runLevel(r), true) / 10,
  );
  advance(r, lane);
  if (r.floor === length) {
    s.expeditions = (s.expeditions ?? 0) + 1;
    s.gold += 2500;
    s.shards += 500;
    s.ore = (s.ore ?? 0) + 45;
    s.gear.unshift(
      rollEquipment(
        Math.floor(Math.random() * slots.length),
        Math.floor(Math.random() * sets.length),
        6,
        4,
      ),
    );
    delete s.run;
  } else if (offers(r, node).length) r.pending = offers(r, node);
  return earned;
}
