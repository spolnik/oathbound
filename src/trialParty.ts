import { type Gear, fresh, xpAtLevel, makeTreasure } from "./game";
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
export function fieldTrial(random = Math.random, mounted = false) {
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
    orders: mounted
      ? [
          {
            friendly: true,
            label: "Darius reinforces",
            effects: ["guard"],
            turns: 2,
            riders: { leader: 8, size: 4, friendly: true, effect: "guard" },
          },
          {
            friendly: false,
            label: "Edric reinforces",
            effects: ["might"],
            turns: 2,
            riders: { leader: 10, size: 4, friendly: false, effect: "might" },
          },
          {
            friendly: true,
            label: "Seraph reinforces",
            effects: ["regen"],
            turns: 2,
            riders: { leader: 11, size: 3, friendly: true, effect: "regen" },
          },
        ]
      : [],
    bonus: () => ({ health: 0.75, attack: 1.28 }),
  });
}
export function vaultTrial(random = Math.random, borrowed?: Gear[]) {
  const party = fresh();
  for (const id of party.team) party.xp[id] = xpAtLevel(party, 10);
  const sword = makeTreasure("coalheart", 3, random);
  sword.owner = 0;
  const ring = makeTreasure("signet", 3, random);
  ring.owner = 1;
  if (borrowed) party.gear = borrowed.map((t) => ({ ...t, owner: 0 }));
  else party.gear.push(sword, ring);
  return createBattle(party, 0, random, "Dragon", null, {
    foes: [16],
    boss: true,
    lv: 9,
    vault: true,
    bonus: (_, friendly) => ({ health: friendly ? 1 : 1.55, attack: 1 }),
  });
}

export function siegeTrial(
  friendly: boolean,
  engine: "Ram" | "Catapult",
  random = Math.random,
) {
  const party = fresh(),
    rival = fresh();
  rival.team = [5, 4, 7, 18];
  for (const p of [party, rival])
    for (const id of p.team) p.xp[id] = xpAtLevel(p, 12);
  return createBattle(party, 0, random, "Campaign", null, {
    rival,
    foes: rival.team,
    boss: false,
    lv: 12,
    skirmish: true,
    defending: !friendly,
    tactics: {
      terrain: "Battlements",
      slots: [1, 0, 2, 4],
      opponent: [1, 0, 2, 4],
    },
    siege: {
      friendly,
      engine,
      force: engine === "Ram" ? 100 : 47,
      gate: 275,
      max: 275,
      tower: 10,
      archers: 2,
      reserves: 1,
    },
    bonus: () => ({ health: 0.85, attack: 1.24 }),
  });
}

// A wounded vanguard surrounds a fresh king. Use the actual amulet, target
// rules and battle AI so the trial exercises the same chain as a campaign.
export function ashesTrial(random = Math.random) {
  const party = fresh();
  party.team = [17, 0, 2, 3];
  for (const id of party.team) party.xp[id] = xpAtLevel(party, 12);
  const relic = makeTreasure("ashes", 4, () => 0.5);
  relic.owner = 17;
  relic.plus = 16;
  party.gear.push(relic);
  return createBattle(party, 0, random, "Campaign", null, {
    foes: [12, 13, 14, 13, 12, 15],
    boss: true,
    lv: 11,
    skirmish: true,
    tactics: { terrain: "Battlements", slots: [0, 1, 2, 4] },
    initialHealth: [1, 1, 1, 1, 0.19, 0.19, 0.19, 0.19, 0.19, 1],
    orders: [12, 13, 14].map((unit) => ({
      friendly: false,
      unit,
      effects: ["burn", "burn"],
      turns: 2,
      label: "The burning vanguard",
    })),
    bonus: (id, friendly) => ({
      health: id === 15 ? 2.45 : 1,
      attack: friendly && id !== 17 ? 0.85 : 1,
    }),
  });
}
