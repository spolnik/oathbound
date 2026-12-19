import type { Mode } from "./modes";

// These eight slots precede the boss formation. Stable indices keep damage,
// status sources and fallen units identifiable throughout the whole fight.
const routes = {
  Dragon: {
    areas: ["Cinder trail", "Wyrm gate", "Ashwing’s lair"],
    guards: [56, 13, 12, 14, 58, 56, 13, 64],
  },
  Cathedral: {
    areas: ["Frost steps", "Crystal nave", "Frozen throne"],
    guards: [12, 50, 14, 13, 52, 49, 50, 14],
  },
  Necropolis: {
    areas: ["Grave road", "Catacombs", "Emperor’s crypt"],
    guards: [13, 12, 14, 56, 14, 18, 13, 12],
  },
  Forge: {
    areas: ["Ore road", "Anvil gates", "Crucible"],
    guards: [52, 13, 56, 12, 54, 52, 53, 58],
  },
};
export const approach = (mode: Mode) =>
  mode in routes ? routes[mode as keyof typeof routes] : undefined;
export const waveOf = (slot: number) =>
  slot < 4 ? 0 : slot < 8 ? 1 : slot < 12 ? 2 : 3;
export const present = (slot: number, wave?: number) =>
  !wave || slot < 4 || waveOf(slot) === wave;
