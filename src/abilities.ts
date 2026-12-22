import { realmUnits } from "./game";
import { signatures } from "./signatures";
import { effects, isDot, type Effect } from "./status";
export type Skill = {
  fullBoard?: number; // Color of a full-board attack, independent of sight and distance.
  augments?: string;
  trait?: string;
  stone?: number;
  effect?: Effect;
  duration?: number;
  poison?: number;
  name: string;
  power: number; // percent of ATK, before defense and critical hits
  cooldown: number;
  group?: boolean;
  healing?: boolean;
  cleanse?: boolean;
  taunt?: boolean;
  burn?: number;
  ignite?: boolean;
  weakest?: boolean;
};

function attack(
  name: string,
  power = 100,
  cooldown = 0,
  effects: Partial<Skill> = {},
): Skill {
  return { name, power, cooldown, ...effects };
}

const strike = attack("Strike");
const arrow = attack("Quick shot");
const light = attack("Light bolt");
const bash = attack("Shield bash", 155, 3, { taunt: true });
const sweep = (name: string, power = 72, cooldown = 3) =>
  attack(name, power, cooldown, { group: true });
const pierce = (name: string, power = 200, cooldown = 3) =>
  attack(name, power, cooldown, { weakest: true });
const heal = (name: string, power: number, cooldown: number) =>
  attack(name, power, cooldown, { healing: true });

// Same stable IDs as the roster. Cooldowns belong to battle slots, never to these shared definitions.
const abilities: Skill[][] = [
  [strike, bash], // Aldric
  [arrow, pierce("Piercing shot")], // Rowan
  [strike, sweep("Cleave")], // Gareth
  [light, heal("Sunlit vow", 215, 3)], // Elara
  [arrow, pierce("Snap shot", 158, 2)], // Finn
  [strike, attack("Shield bash", 135, 2, { taunt: true })], // Osric
  [light, heal("Healing rain", 165, 2)], // Imani
  [strike, sweep("Raven storm", 88)], // Corvin
  [strike, attack("Iron challenge", 185, 3, { taunt: true })], // Darius
  [arrow, pierce("Crimson arrow", 245)], // Isolde
  [strike, sweep("King's sweep", 95), pierce("Execution", 280, 4)], // Edric
  [
    light,
    heal("Sacred oath", 240, 3),
    attack("Dawn chorus", 120, 4, {
      group: true,
      healing: true,
      cleanse: true,
    }),
  ], // Seraph
  [arrow, pierce("Ambush")], // Outlaw
  [strike, sweep("Wild swing")], // Raider
  [strike, bash], // Blackguard
  [strike, sweep("Grave tide")], // Dread King
  [
    attack("Ember bite", 100, 0, { burn: 1 }),
    attack("Furnace breath", 72, 3, { group: true, burn: 2 }),
  ], // Ashwing
  [
    attack("Kindled arrow", 105, 0, { burn: 1 }),
    attack("Phoenix volley", 92, 3, { group: true, burn: 1 }),
    attack("Heart of the forge", 255, 4, { burn: 2, weakest: true }),
  ], // Flamus
  [
    attack("Grave spark", 95),
    heal("Siphoned life", 185, 3),
    attack("Midnight covenant", 95, 4, {
      healing: true,
      group: true,
      cleanse: true,
    }),
  ], // Malrec
  ...realmUnits.map(({ role, rank, skill, ultimate, id }) => {
    const heavy = id % 2 === 0;
    const basic =
      role === "Ranger" ? arrow : role === "Cleric" ? light : strike;
    const power = heavy ? 12 : 0;
    const cd = heavy ? 3 : 2;
    const special =
      role === "Guardian"
        ? attack(skill, 131 + rank * 8 + power, cd, { taunt: true })
        : role === "Reaver"
          ? sweep(skill, 60 + rank * 4 + power, cd)
          : role === "Ranger"
            ? pierce(skill, 154 + rank * 13 + power, cd)
            : heal(skill, 158 + rank * 11 + power, cd);
    const moves = [basic, special];
    if (ultimate) {
      const fire = id === 59 || id === 54;
      moves.push(
        role === "Cleric" || id === 37
          ? attack(ultimate, 96, 4, {
              healing: true,
              group: true,
              cleanse: true,
            })
          : role === "Reaver" && id !== 55 && !fire
            ? pierce(ultimate, 262, 4)
            : attack(ultimate, rank === 5 ? 105 : 94, 4, {
                group: true,
                ...(fire ? { burn: 1 } : {}),
              }),
      );
    }
    return moves;
  }),
  [
    attack("Hot coal"),
    attack("Flashover", 55, 3, { ignite: true, group: true }),
    pierce("Molten lance", 175, 3),
  ],
  [
    attack("Rime shard"),
    pierce("Glacial spike", 164, 3),
    sweep("Winter flood", 72, 4),
  ],
  [
    attack("Briar"),
    attack("Toxic bloom", 56, 3, { group: true, poison: 1 }),
    pierce("Fault line", 163, 4),
  ],
  [
    attack("Static arc"),
    pierce("Forked bolt", 177, 3),
    sweep("Cyclone", 74, 4),
  ],
  [
    attack("Venom fang", 82, 0, { poison: 1 }),
    attack("Acid spray", 39, 4, { group: true, poison: 1 }),
  ],
  [
    attack("Shardfall"),
    pierce("Crystal lance", 155),
    sweep("Polar wind", 70, 4),
  ],
  [
    attack("Mortuary flame"),
    attack("Corpse bloom", 52, 3, { group: true, poison: 1 }),
    pierce("Sepulchral rite", 146, 4),
  ],
  [attack("Sledge"), sweep("Anvil song", 72), pierce("Hammer of suns", 161, 4)],
];

abilities.forEach((moves, id) => moves.push(signatures[id]));
export const kit = (id: number): readonly Skill[] => abilities[id];

export function describe(s: Skill) {
  const who = s.healing
    ? s.group
      ? "all allies"
      : "one ally"
    : s.group
      ? "all enemies"
      : "one enemy";
  let text = s.healing
    ? `Heals ${who} for ${s.power}% of ATK.`
    : `Hits ${who} for ${s.power}% of ATK.`;
  if (s.fullBoard)
    text += " Reaches every living target regardless of position.";
  if (s.ignite)
    text += " Immediately triggers Burn on each target and consumes one stack.";
  if (s.taunt)
    text += " Taunts foes until the next round, drawing single attacks.";
  if (s.cleanse) text += " Removes all debuffs, Burn and Poison.";
  if (s.burn)
    text += ` Adds ${s.burn} Burn ${s.burn === 1 ? "stack" : "stacks"} per target.`;
  if (s.poison)
    text +=
      " Adds " +
      s.poison +
      " Poison " +
      (s.poison === 1 ? "stack" : "stacks") +
      " for 2 turns.";
  if (s.effect && !isDot(s.effect)) {
    const [label, detail] = effects[s.effect];
    text +=
      " " +
      label +
      " · " +
      detail +
      " for " +
      s.duration +
      " " +
      (s.duration === 1 ? "turn" : "turns") +
      ".";
  }
  if (s.augments) text += " " + s.augments + ".";
  return text;
}
