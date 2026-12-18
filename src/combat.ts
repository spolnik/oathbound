import { attributes, enemies, names, roles, skills, type Save } from "./game";

export type Totals = { dealt: number; taken: number; healing: number };
export type Fight = ReturnType<typeof simulate>;
export type Frame = {
  totals: Totals[];
  round: number;
  actor: number;
  log: string;
  hp: number[];
  change: number[];
};
export function simulate(save: Save, stage: number, random = Math.random) {
  const foes = enemies(stage);
  const ids = [...save.team, ...foes];
  const units = ids.map((id, i) => {
    if (i < 4) return attributes(save, id);
    const scale = 1 + stage * 0.16 + stage * stage * 0.006;
    const boss = id === 15;
    return {
      hp: Math.round((boss ? 540 : id === 14 ? 325 : 255) * scale),
      atk: (boss ? 83 : 54) * scale,
      def: 18 + stage * 2,
      speed: 82 + stage * 2 + (id === 12 ? 16 : 0),
      crit: 8,
      damage: 150,
    };
  });
  const hp = units.map((u) => u.hp);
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
    },
  ];
  const order = ids
    .map((_, i) => i)
    .sort((a, b) => units[b].speed - units[a].speed);
  const living = (allies: boolean) =>
    hp.flatMap((v, i) => (v > 0 && i < 4 === allies ? [i] : []));
  for (let round = 1; round <= 40; round++) {
    const taunts = [-1, -1];
    for (const actor of order) {
      if (hp[actor] <= 0) continue;
      const allied = actor < 4;
      const targets = living(!allied);
      const friends = living(allied);
      if (!targets.length) return { frames, ids, won: allied };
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
        const group = special && role === "Reaver";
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
          totals[actor].dealt -= actual;
          totals[i].taken -= actual;
        } else totals[actor].healing += actual;
      });
      frames.push({
        totals: snapshot(),
        round,
        actor,
        log: names[id] + " · " + move,
        hp: [...hp],
        change,
      });
    }
  }
  return { frames, ids, won: !living(false).length };
}
