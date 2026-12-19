import {
  applyEffect,
  effective,
  effectChance,
  hasEffect,
  harmful,
  isDot,
  effects,
  type Effect,
  type Status,
} from "./status";
import {
  mages,
  veyr,
  wyvern,
  affinity,
  attributes,
  names,
  roles,
  ranks,
  type Save,
} from "./game";

import { kit, type Skill } from "./abilities";
import { hardTrial, encounter, type Mode } from "./modes";
export type Totals = { dealt: number; taken: number; healing: number };
export const maxRounds = 40;
export type Fight = { frames: Frame[]; ids: number[]; won: boolean };
export type LiveBattle = ReturnType<typeof createBattle>;
type Choice = { skill: number; target: number };
type Option = {
  shocked?: boolean;
  skill: Skill;
  remaining: number;
  targets: number[];
};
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
  statuses: Status[][];
  resisted: number[];
  affected: number[];
  tick?: "burn" | "poison" | "regen" | "freeze";
  counter?: boolean;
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
    const resistanceStats = affinity(id, lv);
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
        ...resistanceStats,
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
    if (mages.includes(id) || id === wyvern) {
      const mage = id !== wyvern;
      return {
        ...resistanceStats,
        hp: Math.round((mage ? 550 : 247) * scale),
        atk: (mage ? 68 : 40) * scale,
        def: (mage ? 21 : 15) + growth * 1.6,
        speed: (mage ? 97 : 81) + Math.min(42, growth * 1.25),
        crit: 7,
        damage: 145,
      };
    }
    if (id >= 19) {
      const king = ranks[id] === 5;
      const guardian = roles[id] === "Guardian";
      return {
        ...resistanceStats,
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
      ...resistanceStats,
      hp: Math.round((boss ? 540 : id === 14 ? 325 : 255) * scale),
      atk: (boss ? 83 : 54) * scale,
      def: 18 + growth * 1.65,
      speed: 82 + Math.min(growth * 1.25, 44) + (id === 12 ? 16 : 0),
      crit: 8,
      damage: 150,
    };
  });

  const hp = units.map((u) => u.hp);
  const statuses: Status[][] = ids.map(() => []);
  const totals: Totals[] = ids.map(() => ({ dealt: 0, taken: 0, healing: 0 }));
  const frames: Frame[] = [];
  const readyAt = ids.map((id) => kit(id).map(() => 1));
  const stats = (slot: number) => effective(units[slot], statuses[slot]);
  const has = (slot: number, key: Effect) => hasEffect(statuses[slot], key);
  const lost = (i: number) => units[i].hp - hp[i];
  const living = (allies: boolean) =>
    hp.flatMap((v, i) => (v > 0 && i < 4 === allies ? [i] : []));
  const taunts = [-1, -1];
  const activeTaunts = () => taunts.filter((i) => hp[i] > 0);
  let round = 1;
  function record(
    actor: number,
    log: string,
    change: number[],
    affected: number[],
    extra: Partial<Frame> = {},
  ) {
    frames.push({
      round,
      actor,
      log,
      change,
      affected,
      hp: hp.slice(),
      resisted: [],
      statuses: statuses.map((list) => list.slice()),
      taunting: activeTaunts(),
      burn: statuses.map(
        (list) => list.filter((s) => s.kind === "burn").length,
      ),
      totals: totals.map((t) => ({ ...t })),
      ...extra,
    });
  }
  record(-1, "The lines advance", [], []);
  function heal(source: number, i: number, value: number) {
    const amount = Math.min(
      lost(i),
      Math.round(value * (has(i, "rot") ? 0.5 : 1)),
    );
    hp[i] += amount;
    totals[source].healing += amount;
    return amount;
  }
  function hurt(source: number, i: number, value: number) {
    // Replace the object on absorption to preserve previous frame snapshots.
    const shield = statuses[i].find((s) => s.kind === "shield");
    if (shield?.capacity) {
      const absorbed = Math.min(shield.capacity, Math.round(value));
      const capacity = shield.capacity - absorbed;
      statuses[i] = statuses[i].flatMap((s) =>
        s !== shield ? [s] : capacity ? [{ ...s, capacity }] : [],
      );
      value = Math.round(value) - absorbed;
    }
    const damage = Math.min(
      hp[i] - (has(i, "immortal") ? 1 : 0),
      Math.round(value),
    );
    hp[i] -= damage;
    totals[source].dealt += damage;
    totals[i].taken += damage;
    if (!hp[i]) statuses[i] = [];
    return damage;
  }
  function strike(source: number, i: number, power: number) {
    const attacker = stats(source);
    const crit = random() * 100 < attacker.crit ? attacker.damage / 100 : 1;
    return hurt(
      source,
      i,
      (attacker.atk * power * crit * (0.9 + random() * 0.2)) /
        (100 + stats(i).def),
    );
  }
  function upkeep(slot: number, ignite = false) {
    if (!ignite && ids[slot] === veyr && lost(slot) > 0) {
      const change = hp.map(() => 0);
      change[slot] = heal(slot, slot, units[slot].hp * 0.04);
      record(slot, names[veyr] + " · Furnace heart", change, [slot], {
        tick: "regen",
      });
    }
    // Resolve each damage type once. Split rounded damage between the
    // individual sources, oldest first, even if a caster has died.
    for (const kind of ["burn", "poison", "regen"] as const) {
      if (ignite && kind !== "burn") break;
      const layers = statuses[slot].filter((s) => s.kind === kind);
      if (!layers.length) continue;
      const change = hp.map(() => 0);
      if (kind === "regen") {
        change[slot] = heal(layers[0].source, slot, units[slot].hp * 0.08);
        if (!change[slot]) continue;
      } else {
        const perStack = units[slot].hp * (kind === "burn" ? 0.03 : 0.04);
        for (let n = 0; n < layers.length && hp[slot]; n++) {
          change[slot] -= hurt(
            layers[n].source,
            slot,
            Math.round(perStack * (n + 1)) - Math.round(perStack * n),
          );
        }
        // Burn sheds one stack. Each Poison stack has its own two ticks.
        statuses[slot] = statuses[slot]
          .filter((s) =>
            kind === "burn"
              ? s !== layers[0]
              : s.kind !== "poison" || s.turns > 1,
          )
          .map((s) =>
            kind === "poison" && s.kind === kind
              ? { ...s, turns: s.turns - 1 }
              : s,
          );
      }
      record(
        layers[0].source,
        names[ids[slot]] +
          " · " +
          effects[kind][0] +
          (kind === "regen" ? "" : " ×" + layers.length),
        change,
        [slot],
        { tick: kind, burnTick: kind === "burn" },
      );
      if (!hp[slot]) return;
    }
  }
  function expire(actor: number, existing: Set<Status>) {
    statuses[actor] = statuses[actor]
      .map((s) =>
        existing.has(s) && !isDot(s.kind) ? { ...s, turns: s.turns - 1 } : s,
      )
      .filter((s) => s.turns > 0);
  }
  function resolve(actor: number, skill: Skill, affected: number[]) {
    const change = hp.map(() => 0);
    const resisted: number[] = [];
    const existing = new Set(statuses[actor]);
    const allies = actor < 4;
    if (skill.taunt) taunts[Number(allies)] = actor;
    const caster = stats(actor);
    for (const i of affected) {
      if (skill.healing) {
        if (skill.cleanse)
          statuses[i] = statuses[i].filter((s) => !harmful.has(s.kind));
        change[i] = heal(actor, i, (caster.atk * skill.power) / 100);
      } else {
        change[i] = -strike(actor, i, skill.power);
        if (!hp[i]) continue;
        if (
          (skill.effect || skill.burn || skill.poison) &&
          random() * 100 >= effectChance(caster.accuracy, stats(i).resistance)
        ) {
          resisted.push(i);
          continue;
        }
      }
      const add = (kind: Effect, turns: number) =>
        applyEffect(statuses[i], {
          kind,
          turns,
          source: actor,
          ...(kind === "shield"
            ? { capacity: Math.round(units[i].hp * 0.15) }
            : {}),
        });
      if (skill.effect && !isDot(skill.effect))
        add(skill.effect, skill.duration!);
      for (let j = 0; j < (skill.burn ?? 0); j++) add("burn", 1);
      for (let j = 0; j < (skill.poison ?? 0); j++) add("poison", 2);
    }
    // Count complete turns of the holder only. Never shorten a fresh self-cast.
    expire(actor, existing);
    record(actor, names[ids[actor]] + " · " + skill.name, change, affected, {
      skill,
      resisted,
    });
    if (skill.ignite)
      for (const i of affected) if (hp[i] && has(i, "burn")) upkeep(i, true);
    if (skill.healing) return;
    for (const defender of affected) {
      if (!hp[actor]) break;
      if (
        !hp[defender] ||
        has(defender, "freeze") ||
        has(defender, "shock") ||
        !has(defender, "counter")
      )
        continue;
      const response = hp.map(() => 0);
      response[actor] = -strike(defender, actor, 65);
      record(
        defender,
        names[ids[defender]] + " · Counterattack",
        response,
        [actor],
        { counter: true },
      );
    }
  }

  function* turns(): Generator<Turn, boolean, Choice | undefined> {
    for (; round <= maxRounds; round++) {
      taunts.fill(-1);
      const pending = ids.map((_, i) => i);
      while (pending.length) {
        // Reorder only the remaining turns. Haste cannot grant a second action.
        pending.sort((a, b) => stats(b).speed - stats(a).speed || a - b);
        const actor = pending.shift()!;
        if (!hp[actor]) continue;
        const allied = actor < 4;
        const targets = living(!allied);
        if (!targets.length) return allied;
        upkeep(actor);
        if (!hp[actor]) {
          if (!living(allied).length) return !allied;
          continue;
        }
        if (has(actor, "freeze")) {
          expire(actor, new Set(statuses[actor]));
          record(
            actor,
            names[ids[actor]] + " · Frozen · Turn lost",
            hp.map(() => 0),
            [actor],
            { tick: "freeze" },
          );
          continue;
        }
        const shocked = has(actor, "shock");
        const friends = living(allied);
        const taunt = taunts[Number(!allied)];
        const afflicted = (i: number) =>
          statuses[i].some((s) => harmful.has(s.kind));
        const options = kit(ids[actor]).map((skill, k) => ({
          skill,
          shocked: shocked && k > 0,
          remaining: Math.max(
            shocked && k > 0 ? 1 : 0,
            readyAt[actor][k] - round,
          ),
          targets: skill.healing
            ? friends.filter(
                (i) =>
                  skill.effect ||
                  lost(i) > 0 ||
                  (skill.cleanse && afflicted(i)),
              )
            : !skill.group && targets.includes(taunt)
              ? [taunt]
              : targets,
        }));
        const choice = allied
          ? yield { actor, round, options, taunting: activeTaunts() }
          : undefined;
        const available = options.filter(
          (o) => !o.remaining && o.targets.length,
        );
        const signature = available.find((o) => o.skill.effect);
        const wounded = friends.some((i) => hp[i] < units[i].hp * 0.65);
        const urgent =
          available.find((o) => o.skill.cleanse && o.targets.some(afflicted)) ??
          (wounded
            ? available.find((o) => o.skill.healing && !o.skill.effect)
            : undefined);
        const useful =
          signature &&
          (!signature.skill.healing ||
            signature.targets.some((i) => !has(i, signature.skill.effect!)));
        // Lead with the established area attack or taunt. Save the other
        // cooldown for the gap, unless the party needs immediate protection.
        const detonate = available.find(
          (o) => o.skill.ignite && o.targets.some((i) => has(i, "burn")),
        );
        const best =
          detonate ??
          (mages.includes(ids[actor]) && useful ? signature : undefined) ??
          urgent ??
          available.find(
            (o) =>
              o.skill.cooldown &&
              !o.skill.effect &&
              !o.skill.ignite &&
              !o.skill.healing &&
              (o.skill.group || o.skill.taunt || o.skill.weakest),
          ) ??
          (useful ? signature : undefined) ??
          available.find(
            (o) => o.skill.cooldown && !o.skill.effect && !o.skill.ignite,
          ) ??
          options[0];
        const option = choice ? options[choice.skill] : best;
        const { skill, targets: legal } = option;
        readyAt[actor][options.indexOf(option)] = round + skill.cooldown;
        const target =
          choice?.target ??
          (skill.healing
            ? legal.reduce((a, b) => (lost(b) > lost(a) ? b : a))
            : skill.weakest
              ? legal.reduce((a, b) => (hp[b] < hp[a] ? b : a))
              : legal[Math.floor(random() * legal.length)]);
        resolve(actor, skill, skill.group ? legal : [target]);
        if (!living(!allied).length) return allied;
        if (!living(allied).length) return !allied;
      }
    }
    return !living(false).length;
  }

  const iterator = turns();
  let pending = iterator.next();
  return {
    frames,
    ids,
    hard: hardTrial(save, mode),
    mode,
    units,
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
