import type { setup, Terrain } from "./kingdom/tactics";
import type { Mode } from "./modes";
import { skirmish } from "./skirmish";
import {
  col,
  distance,
  hexes,
  row,
  type BattleLine,
  type Vault,
} from "./vault";
import { present } from "./routes";

export type Formation = Vault & { line: BattleLine };
export type Omen = "Whiteout" | "Soul tithe" | "Crucible";

export const grounds: Partial<Record<Mode, Terrain[]>> = {
  Cathedral: ["High ground", "River crossing", "High ground"],
  Necropolis: ["Forest edge", "Caverns", "Battlements"],
  Forge: ["Battlements", "Caverns", "Caverns"],
  Dragon: ["Forest edge", "Caverns"],
};

// Inactive slots stay in the combat ledger. They have no physical presence
// in the current room and can neither block a path nor intercept a shot.
export function huntRoom(
  mode: Mode,
  wave: number,
  deploy: ReturnType<typeof setup>,
): Formation | undefined {
  const terrain = grounds[mode]?.[wave - 1];
  if (!terrain) return;
  const active = deploy.slots.filter((_, i) => present(i, wave));
  const board: Formation = skirmish({ ...deploy, terrain, slots: active });
  let cursor = 0;
  board.positions = deploy.slots.map((_, i) =>
    present(i, wave) ? board.positions[cursor++] : -1,
  );
  board.line.facing = deploy.slots.map((_, i) =>
    i < 4 ? Math.PI / 2 : -Math.PI / 2,
  );
  board.line.watching = deploy.slots.map(() => false);
  if (wave > 1) delete board.line.objective;
  if (wave === 3) {
    // The final descent is open to melee on both sides of the dais.
    board.basalt = mode === "Cathedral" ? [13, 31] : [4, 40];
    if (mode === "Forge") board.oil = [12, 30, 23];
  }
  return board;
}

export const omenFor = (id: number): Omen | undefined =>
  id === 65
    ? "Whiteout"
    : id === 66
      ? "Soul tithe"
      : id === 67
        ? "Crucible"
        : undefined;

// Freeze the footprint until the boss releases it. Death, movement or a
// phase change may change the next declaration, never the current one.
export function declare(
  board: Formation,
  kind: Omen,
  hp: number[],
  hot: boolean,
) {
  const allies = board.positions.slice(0, 4);
  const standing = allies.filter((_, i) => hp[i]);
  if (!standing.length) return;
  const aim = standing[board.strike % standing.length];
  const second = standing[(board.strike + 1) % standing.length];
  board.omen = kind;
  board.strike++;
  board.danger = hexes.filter((c) => {
    if (kind === "Whiteout")
      return (
        row(c) === row(aim) ||
        (hot && row(c) === (row(aim) < 2 ? row(aim) + 1 : row(aim) - 1))
      );
    if (kind === "Soul tithe")
      return (
        distance(c, aim) <= 1 ||
        (hot && distance(c, second) <= 1) ||
        allies.some((grave, i) => !hp[i] && distance(c, grave) <= 1)
      );
    return (
      col(c) === col(aim) ||
      row(c) === row(aim) ||
      (hot && Math.abs(col(c) - col(aim)) === 1)
    );
  });
}
