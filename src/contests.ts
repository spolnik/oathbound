import type { Terrain } from "./kingdom/tactics";
import type { Vault } from "./vault";
import { hexName } from "./vault";

const halls = [
  ["River crossing", "keep", "guard", "Tide", "#4de2ff"],
  ["Caverns", "forge", "might", "Flame", "#ff934b"],
  ["High ground", "ice", "shield", "Rime", "#a9dbff"],
  ["Forest edge", "crypt", "crit", "Thorn", "#62ffad"],
  ["Battlements", "eternal", "haste", "Star", "#e7aeff"],
] as const;

export type Rune = {
  terrain: Terrain;
  surface: string;
  effect: (typeof halls)[number][2];
  name: string;
  color: string;
  cell: number;
  round: number;
  tower: boolean;
};

export function trialRune(step: number, style?: number): Rune {
  const tower = style === undefined;
  const index = style ?? Math.min(4, Math.floor((step - 1) / 20));
  const [terrain, surface, effect, name, color] = halls[index];
  return {
    terrain,
    surface,
    effect,
    name,
    color,
    cell: step % 2 ? 12 : 30,
    round: 2,
    tower,
  };
}

// A new rune appears on the opposite flank. Avoid a dead unit pinning the
// objective for the remainder of combat and preserve earlier replay frames.
export function rotateRune(rune: Rune, board: Vault, hp: number[]): Rune {
  const choices =
    rune.cell < 18 ? [32, 30, 29, 33, 39, 41] : [12, 14, 11, 15, 3, 5];
  const open = choices.filter(
    (c) => !board.basalt.includes(c) && !board.broken.includes(c),
  );
  const cell =
    open.find((c) => !board.positions.includes(c)) ??
    open.find((c) => hp[board.positions.indexOf(c)]) ??
    rune.cell;
  return { ...rune, cell, round: rune.round + 3 };
}

export const runeOrder = (rune: Rune) =>
  "Hold " + hexName(rune.cell) + " at end of R" + rune.round;
export function towerStrength(step: number) {
  // Retain the onboarding curve through the first mage. Past the mandatory
  // thirty floors, optional upper halls test equipped veteran companies.
  const upper = Math.max(0, step - 30) / 70;
  return (
    0.73 +
    step * 0.002 +
    Math.min(20, Math.max(0, step - 10)) * 0.008 +
    upper * 0.81 +
    (step > 30 && step % 10 === 0 ? 0.12 : 0)
  );
}
