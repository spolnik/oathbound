import type { Skill } from "./abilities";
import { ranks } from "./game";

// Separate from the knight's equippable kit. A legendary or mythical unit
// gains this technique only when it appears on the opposing side.
const techniques: Record<number, [string, number, Partial<Skill>?]> = {
  10: ["Edict of steel", 0xffc071, { effect: "rend" }],
  11: ["Judgment of dawn", 0xffebad, { effect: "blind" }],
  17: ["Fall of the phoenix", 0xff6026, { burn: 1 }],
  18: ["Black covenant", 0xb673ff, { effect: "rot" }],
  27: ["Thousand winter stars", 0x6dccff, { effect: "slow" }],
  28: ["Wildwood uprising", 0x84f989, { effect: "weak" }],
  37: ["Runic tempest", 0xffc97e, { effect: "dull" }],
  38: ["Fault of the deep", 0xf79758, { effect: "rend" }],
  47: ["Rain of thorns", 0xccf863, { poison: 1 }],
  48: ["Blood moon", 0xff4251, { effect: "frail" }],
  49: ["Nightshade harvest", 0x77ed96, { poison: 1 }],
  50: ["Withering sky", 0xabdd69, { effect: "blind" }],
  51: ["Eclipse of Lethwyn", 0x87edff, { effect: "frail" }],
  53: ["Ashen requiem", 0xff91dd, { effect: "rot" }],
  54: ["Mountain breaker", 0xffb767, { effect: "rend" }],
  55: ["Karth’s reckoning", 0xff922e, { effect: "slow" }],
  57: ["A feast for ghosts", 0x72ffd6, { effect: "weak" }],
  58: ["War cry of the horde", 0xf39a54, { effect: "dull" }],
  59: ["Cinderfall", 0xf85232, { burn: 1 }],
  60: ["Skyfire", 0xff682a, { burn: 1 }],
  61: ["Endless winter", 0x76cdff, { effect: "slow" }],
  62: ["Venom tide", 0x98f545, { poison: 1 }],
  63: ["Thunderhead", 0xa393ff, { effect: "blind" }],
  65: ["Heart of the glacier", 0x94ecff, { effect: "slow" }],
  66: ["Last rites", 0x8df5ac, { effect: "rot" }],
  67: ["Molten horizon", 0xff7c28, { burn: 1 }],
};
export function onslaught(id: number): Skill | undefined {
  const entry = techniques[id];
  if (!entry || ranks[id] < 4) return;
  const [name, fullBoard, effect] = entry;
  const mythic = ranks[id] === 5;
  return {
    name,
    fullBoard,
    power: mythic ? 78 : 64,
    cooldown: mythic ? 3 : 4,
    group: true,
    ...effect,
    ...(effect?.effect ? { duration: 1 } : {}),
  };
}
