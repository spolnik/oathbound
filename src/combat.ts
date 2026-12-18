import { attributes, names, roles, ranks, type Save } from "./game";

import { kit, type Skill } from "./abilities";
import { encounter, type Mode } from "./modes";
export type Totals = { dealt: number; taken: number; healing: number };
export const maxRounds = 40;
export type Fight = { frames: Frame[]; ids: number[]; won: boolean };
export type LiveBattle = ReturnType<typeof createBattle>;
type Choice = { skill: number; target: number };
type Option = { skill: Skill; remaining: number; targets: number[] };
export type Turn = {
  actor: number;
  round: number;
  options: Option[];
  taunting: number[];
};
export type Frame = {
  totals: Totals[];
  round: number;
  actor: number;
  log: string;
  hp: number[];
  change: number[];
  burn: number[];
  taunting: number[];
  burnTick?: boolean;
  skill?: Skill;
};
export function createBattle(
  save: Save,
  stage: number,
  random = Math.random,
  mode: Mode = "Campaign",
) {
  const { foes, lv, boss: isBoss } = encounter(save, mode, stage);
  const ids = [...save.team, ...foes];
  const units = ids.map((id, i) => {
    if (i < 4) return attributes(save, id);
    const raw = lv - 1;
    // Keep the original first 15 encounters and the independent hunt and
    // tower curves intact. The party reaches level 30 before Hard.
    const growth =
      mode !== "Campaign" || raw < 15
        ? raw
        : raw < 30
          ? 14 + (raw - 14) * 0.39
          : 20.5 + (raw - 30) * 0.32;
    if (id === 16) {
      const power = 1 + growth * 0.16;
      return {
        hp: Math.round(1440 * power),
        atk: 138 * power,
        def: 28 + growth * 1.9,
        speed: 91 + growth,
        crit: 8,
        damage: 155,
      };
    }
    const scale =
      (1 + growth * 0.19) *
      (isBoss
        ? mode === "Campaign" && raw >= 15 && raw < 30
          ? 0.88
          : 0.94
        : 1);
    if (id >= 19) {
      const king = ranks[id] === 5;
      const guardian = roles[id] === "Guardian";
      return {
        hp: Math.round((king ? 490 : guardian ? 298 : 239) * scale),
        atk: (king ? 70 : 50) * scale,
        def: 18 + growth * 1.65,
        speed:
          82 + Math.min(growth * 1.25, 44) + (roles[id] === "Ranger" ? 13 : 0),
        crit: 8,
        damage: 150,
      };
    }
    const boss = id === 15;
    return {
      hp: Math.round((boss ? 540 : id === 14 ? 325 : 255) * scale),
      atk: (boss ? 83 : 54) * scale,
      def: 18 + growth * 1.65,
      speed: 82 + Math.min(growth * 1.25, 44) + (id === 12 ? 16 : 0),
      crit: 8,
      damage: 150,
    };
  });
  const hp = units.map((u) => u.hp);
  // A party cannot contain the same hero twice. Each side currently
  // has one caster of Burn, tracked by battle slot rather than unit ID.
  const burnSource = ids.map(() => -1);
  const burn = hp.map(() => 0);
  // Track slots, since several enemies may share one character ID.
  const totals: Totals[] = ids.map(() => ({ dealt: 0, taken: 0, healing: 0 }));
  const snapshot = () => totals.map((t) => ({ ...t }));
  const frames: Frame[] = [
    {
      round: 1,
      actor: -1,
      log: "The lines advance",
      totals: snapshot(),
      hp: [...hp],
      change: [],
      taunting: [],
      burn: [...burn],
    },
  ];
  const order = ids
    .map((_, i) => i)
    .sort((a, b) => units[b].speed - units[a].speed);
  const living = (allies: boolean) =>
    hp.flatMap((v, i) => (v > 0 && i < 4 === allies ? [i] : []));
  const readyAt = ids.map((id) => kit(id).map(() => 1));
  const lost = (i: number) => units[i].hp - hp[i];
  function* turns(): Generator<Turn, boolean, Choice | undefined> {
    for (let round = 1; round <= maxRounds; round++) {
      const taunts = [-1, -1];
      const activeTaunts = () =>
        taunts.filter((slot) => slot >= 0 && hp[slot] > 0);
      for (const actor of order) {
        if (hp[actor] <= 0) continue;
        const allied = actor < 4;
        const targets = living(!allied);
        const friends = living(allied);
        if (!targets.length) return allied;
        // Resolve before acting. Credit the caster even if they have since fallen.
        if (burn[actor] > 0) {
          const damage = Math.min(
            hp[actor],
            Math.round(units[actor].hp * 0.03 * burn[actor]),
          );
          const change = hp.map(() => 0);
          change[actor] = -damage;
          hp[actor] -= damage;
          totals[burnSource[actor]].dealt += damage;
          totals[actor].taken += damage;
          const stacks = burn[actor]--;
          if (!hp[actor]) burn[actor] = 0;
          frames.push({
            round,
            actor: burnSource[actor],
            burnTick: true,
            taunting: activeTaunts(),
            log: names[ids[actor]] + " · Burn ×" + stacks,
            hp: [...hp],
            change,
            burn: [...burn],
            totals: snapshot(),
          });
          if (!hp[actor]) {
            if (!living(allied).length) return !allied;
            continue;
          }
        }

        const id = ids[actor],
          attacker = units[actor];
        const taunt = taunts[Number(!allied)];
        const options = kit(id).map((skill, k) => ({
          skill,
          remaining: Math.max(0, readyAt[actor][k] - round),
          targets: skill.healing
            ? friends.filter(
                (i) => lost(i) > 0 || (skill.cleanse && burn[i] > 0),
              )
            : !skill.group && targets.includes(taunt)
              ? [taunt]
              : targets,
        }));
        const choice = allied
          ? yield { actor, round, options, taunting: activeTaunts() }
          : undefined;
        // Both sides use the same legal options. Prefer group healing for multiple wounds or Burn.
        const available = options.filter(
          (o) => !o.remaining && o.targets.length,
        );
        const best =
          available.find(
            (o) =>
              o.skill.cleanse &&
              (o.targets.length > 1 || o.targets.some((i) => burn[i])),
          ) ??
          available.find(
            (o) =>
              o.skill.cooldown &&
              o.skill.group &&
              !o.skill.healing &&
              targets.length > 1,
          ) ??
          available.find((o) => o.skill.cooldown && !o.skill.group) ??
          available.find((o) => o.skill.cooldown) ??
          options[0];
        const option = choice ? options[choice.skill] : best;
        const { skill, targets: legal } = option;
        const index = options.indexOf(option);
        readyAt[actor][index] = round + skill.cooldown;
        if (skill.taunt) taunts[Number(allied)] = actor;
        const target =
          choice?.target ??
          (skill.healing
            ? legal.reduce((a, b) => (lost(b) > lost(a) ? b : a))
            : skill.weakest
              ? legal.reduce((a, b) => (hp[b] < hp[a] ? b : a))
              : legal[Math.floor(random() * legal.length)]);
        const change = hp.map(() => 0);
        for (const i of skill.group ? legal : [target]) {
          const power = (attacker.atk * skill.power) / 100;
          if (skill.healing) {
            change[i] = Math.min(lost(i), Math.round(power));
            if (skill.cleanse) burn[i] = 0;
          } else {
            const crit =
              random() * 100 < attacker.crit ? attacker.damage / 100 : 1;
            change[i] = -Math.round(
              (power * crit * (0.9 + random() * 0.2) * 100) /
                (100 + units[i].def),
            );
          }
        }
        change.forEach((value, i) => {
          const actual = Math.max(-hp[i], value);
          change[i] = actual;
          hp[i] += actual;
          if (actual < 0) {
            if (!hp[i]) burn[i] = 0;
            else if (skill.burn) {
              burnSource[i] = actor;
              burn[i] += skill.burn;
            }
            totals[actor].dealt -= actual;
            totals[i].taken -= actual;
          } else totals[actor].healing += actual;
        });
        frames.push({
          totals: snapshot(),
          round,
          actor,
          skill,
          log: names[id] + " · " + skill.name,
          taunting: activeTaunts(),
          burn: [...burn],
          hp: [...hp],
          change,
        });
      }
    }
    return !living(false).length;
  }
  const iterator = turns();
  let pending = iterator.next();
  return {
    frames,
    ids,
    get turn() {
      return pending.done ? undefined : pending.value;
    },
    get won() {
      return pending.done === true && pending.value;
    },
    advance(choice?: Choice) {
      if (pending.done) throw new Error("Battle has ended");
      if (choice) {
        const option = pending.value.options[choice.skill];
        if (
          !option ||
          option.remaining ||
          !option.targets.includes(choice.target)
        )
          throw new Error("Invalid skill or target");
      }
      pending = iterator.next(choice);
    },
  };
}

export function simulate(
  save: Save,
  stage: number,
  random = Math.random,
  mode: Mode = "Campaign",
): Fight {
  const battle = createBattle(save, stage, random, mode);
  while (battle.turn) battle.advance();
  return { frames: battle.frames, ids: battle.ids, won: battle.won };
}
