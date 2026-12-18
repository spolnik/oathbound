import { attributes, names, roles, skills, type Save } from "./game";

import { encounter, type Mode } from "./modes";
export type Totals = { dealt: number; taken: number; healing: number };
export type Fight = ReturnType<typeof simulate>;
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
};
export function simulate(
  save: Save,
  stage: number,
  random = Math.random,
  mode: Mode = "Campaign",
) {
  const { foes, lv, boss: isBoss } = encounter(save, mode, stage);
  const ids = [...save.team, ...foes];
  const units = ids.map((id, i) => {
    if (i < 4) return attributes(save, id);
    const growth = lv - 1;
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
    const scale = (1 + growth * 0.19) * (isBoss ? 0.94 : 1);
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
  const dragon = ids.indexOf(16);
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
  for (let round = 1; round <= 40; round++) {
    const taunts = [-1, -1];
    const activeTaunts = () =>
      taunts.filter((slot) => slot >= 0 && hp[slot] > 0);
    for (const actor of order) {
      if (hp[actor] <= 0) continue;
      const allied = actor < 4;
      const targets = living(!allied);
      const friends = living(allied);
      if (!targets.length) return { frames, ids, won: allied };
      // Resolve before acting. Burn belongs to the dragon for damage reports.
      if (burn[actor] > 0) {
        const damage = Math.min(
          hp[actor],
          Math.round(units[actor].hp * 0.03 * burn[actor]),
        );
        const change = hp.map(() => 0);
        change[actor] = -damage;
        hp[actor] -= damage;
        totals[dragon].dealt += damage;
        totals[actor].taken += damage;
        const stacks = burn[actor]--;
        if (!hp[actor]) burn[actor] = 0;
        frames.push({
          round,
          actor: dragon,
          burnTick: true,
          taunting: activeTaunts(),
          log: names[ids[actor]] + " · Burn ×" + stacks,
          hp: [...hp],
          change,
          burn: [...burn],
          totals: snapshot(),
        });
        if (!hp[actor]) {
          if (!living(true).length) return { frames, ids, won: false };
          continue;
        }
      }
      const id = ids[actor],
        role = roles[id],
        attacker = units[actor];
      const change = hp.map(() => 0);
      const special = round % 3 === (role === "Cleric" ? 2 : 1);
      const move = special ? skills[role][0] : "Strike";
      if (special && role === "Cleric") {
        const lost = (i: number) => units[i].hp - hp[i];
        const target = friends.sort((a, b) => lost(b) - lost(a))[0];
        change[target] = Math.min(
          lost(target),
          Math.round(attacker.atk * 2.15),
        );
      } else {
        if (special && role === "Guardian") taunts[Number(allied)] = actor;
        const taunt = taunts[Number(!allied)];
        const target = targets.includes(taunt)
          ? taunt
          : special && role === "Ranger"
            ? targets.sort((a, b) => hp[a] - hp[b])[0]
            : targets[Math.floor(random() * targets.length)];
        const group = special && (role === "Reaver" || role === "Dragon");
        const power = group
          ? 0.72
          : special
            ? role === "Ranger"
              ? 2
              : 1.55
            : 1;
        for (const i of group ? targets : [target]) {
          const crit =
            random() * 100 < attacker.crit ? attacker.damage / 100 : 1;
          change[i] = -Math.round(
            (attacker.atk * power * crit * (0.9 + random() * 0.2) * 100) /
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
          else if (actor === dragon) burn[i] += special ? 2 : 1;
          totals[actor].dealt -= actual;
          totals[i].taken -= actual;
        } else totals[actor].healing += actual;
      });
      frames.push({
        totals: snapshot(),
        round,
        actor,
        log: names[id] + " · " + move,
        taunting: activeTaunts(),
        burn: [...burn],
        hp: [...hp],
        change,
      });
    }
  }
  return { frames, ids, won: !living(false).length };
}
