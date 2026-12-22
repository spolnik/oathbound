import { fresh, xpAtLevel, makeTreasure } from "./game";
import { createBattle } from "./combat";
import { dungeon, type Dungeon } from "./modes";
export function huntTrial(mode: Dungeon, random = Math.random) {
  const party = fresh();
  for (const id of party.team) party.xp[id] = xpAtLevel(party, 14);
  return createBattle(party, 0, random, mode, undefined, {
    foes: mode === "Necropolis" ? [66, 14, 12] : [65 + dungeon(mode)],
    lv: 8,
    boss: true,
    hunt: true,
    tactics: { terrain: "Caverns", slots: [1, 0, 2, 4] },
    bonus: (_, friendly) => ({
      health: friendly ? 1.12 : 1,
      attack: friendly ? 1.17 : 1,
    }),
  });
}

export function fordTrial(random = Math.random) {
  const party = fresh(),
    rival = fresh();
  party.team = [0, 1, 2, 17];
  rival.team = [5, 4, 7, 6];
  for (const s of [party, rival])
    for (const id of s.team) s.xp[id] = xpAtLevel(s, 10);
  return createBattle(party, 0, random, "Campaign", null, {
    foes: rival.team,
    rival,
    boss: false,
    lv: 10,
    skirmish: true,
    tactics: {
      terrain: "River crossing",
      slots: [1, 0, 2, 4],
      opponent: [1, 2, 0, 4],
    },
    orders: [
      {
        label: "The poisoned ford",
        unit: 5,
        friendly: false,
        effects: ["poison", "poison"],
        turns: 2,
      },
      {
        label: "Frost ambush",
        unit: 7,
        friendly: false,
        effects: ["freeze"],
        turns: 2,
      },
    ],
    bonus: (_, friendly) => ({ health: friendly ? 1 : 1.12, attack: 1.16 }),
  });
}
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
