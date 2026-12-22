export const enamel = [
  0x6399d9, 0xec6b42, 0x55ca89, 0x5edde9, 0xcf83e9, 0xf4af42, 0x9a7aff,
  0x4994f2, 0xa5ecff, 0xffeee0, 0x58ccc8, 0xce2649, 0xb581e9, 0x7dcb37,
  0xff531e, 0xe68c34, 0x7565ec, 0xffc763,
];

import type { Gear } from "./game";
const channels = { flame: 0xff4915, iron: 0xad77fa, gale: 0x21e5eb };
export const finishTone = (g: Gear) =>
  g.corruption ? channels[g.corruption.rite] : g.ancient ? 0xffba57 : undefined;
export const finishKey = (g: Gear) =>
  [g.id, g.awakening === 5, g.ancient, g.corruption?.rite, g.quality].join(":");
