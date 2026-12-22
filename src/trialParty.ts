import { fresh, xpAtLevel, makeTreasure } from "./game";
import { createBattle } from "./combat";

export function fieldTrial(random = Math.random) {
  const party = fresh();
  for (const id of party.team) party.xp[id] = xpAtLevel(party, 10);
  const rival = fresh();
  rival.team = [5, 4, 7, 6];
  for (const id of rival.team) rival.xp[id] = xpAtLevel(rival, 10);
  return createBattle(party, 0, random, "Campaign", null, {
    foes: rival.team,
    rival,
    boss: false,
    lv: 10,
    skirmish: true,
    tactics: { terrain: "High ground", slots: [1, 3, 2, 5] },
    bonus: () => ({ health: 0.75, attack: 1.28 }),
  });
}
export function vaultTrial(random = Math.random) {
  const party = fresh();
  for (const id of party.team) party.xp[id] = xpAtLevel(party, 10);
  const sword = makeTreasure("coalheart", 3, random);
  sword.owner = 0;
  const ring = makeTreasure("signet", 3, random);
  ring.owner = 1;
  party.gear.push(sword, ring);
  return createBattle(party, 0, random, "Dragon", null, {
    foes: [16],
    boss: true,
    lv: 9,
    vault: true,
    bonus: (_, friendly) => ({ health: friendly ? 1 : 1.55, attack: 1 }),
  });
}
