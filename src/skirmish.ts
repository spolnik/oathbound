import type { setup } from "./kingdom/tactics";
import {
  adjacent,
  edgeOpen,
  gateHex,
  ramparts,
  attackRange,
  neighbors,
  hexes,
  blocked,
  cover,
  distance,
  hexPoint,
  meleeRole,
  type Vault,
} from "./vault";

export function deployHex(slot: number, ally = true) {
  return (slot % 3) * 18 + (ally ? 2 : 6) + (slot >= 3 ? (ally ? -1 : 1) : 0);
}
export function skirmish({ slots, goal, terrain }: ReturnType<typeof setup>) {
  // A single hard Tower formation can fill both ranks. A wave deployment
  // would otherwise reuse the first two cells for the fifth and sixth foe.
  if (slots.length > 8) {
    const spare = [1, 0, 2, 4, 3, 5].filter(
      (n) => !slots.slice(4, 8).includes(n),
    );
    slots = slots.slice(0, 8).concat(spare.slice(0, slots.length - 8));
  }
  const heights =
    terrain === "High ground"
      ? [2, 6, 38, 42, 12, 14, 30, 32]
      : [12, 14, 30, 32];
  const basalt =
    terrain === "Forest edge"
      ? [13, 31]
      : terrain === "River crossing"
        ? []
        : [4, 22, 40];
  const ford = terrain === "River crossing";
  return {
    positions: slots.map((slot, i) => deployHex(slot, i < 4)),
    basalt,
    line: {
      heights,
      water: ford ? [19, 20, 21, 22, 23, 24, 25, 12, 14, 30, 32] : [],
      storm: ford ? [11, 15, 29, 33] : [],
      facing: slots.map((_, i) => (i < 4 ? Math.PI / 2 : -Math.PI / 2)),
      watching: slots.map(() => false),
      objective: goal.type === "Hold" ? deployHex(goal.target) : undefined,
    },
    broken: [],
    oil: ford ? [2, 6, 38, 42] : terrain === "Caverns" ? [12, 14, 30, 32] : [],
    blaze: [],
    danger: [],
    strike: 0,
    sweep: false,
  } satisfies Vault;
}

export function assaultBoard(
  plan: ReturnType<typeof setup>,
  attackFromLeft: boolean,
  roles: string[],
) {
  const board: Vault & { line: NonNullable<Vault["line"]> } = skirmish({
    ...plan,
    terrain: "Battlements",
  });
  board.wall = { attackFromLeft, closed: true };
  board.basalt = [];
  board.line.heights = ramparts;
  // Forward ranged guards occupy the two raised firing platforms. Keep
  // slots stable so targeting, damage and garrison loot use the same ids.
  const posts = [13, 31];
  for (const [i, role] of roles.entries()) {
    if (i < 4 === attackFromLeft || meleeRole(role)) continue;
    const post = posts.shift();
    if (post !== undefined) board.positions[i] = post;
  }
  return board;
}

export function bearing(a: number, b: number) {
  const [x, z] = hexPoint(a),
    [u, v] = hexPoint(b);
  return Math.atan2(u - x, v - z);
}
// Project a rock or shield bearer onto a shot. A ray grazing a corner is clear.
function intersects(a: number, b: number, c: number) {
  const [x, z] = hexPoint(a),
    [u, v] = hexPoint(b),
    [p, q] = hexPoint(c);
  const dx = u - x,
    dz = v - z;
  const t = ((p - x) * dx + (q - z) * dz) / (dx * dx + dz * dz);
  return t > 0 && t < 1 && Math.hypot(p - x - t * dx, q - z - t * dz) < 0.66;
}
export function sight(board: Vault, from: number, to: number, role: string) {
  const d = distance(from, to);
  if (meleeRole(role)) return adjacent(board, from, to);
  if (
    board.wall &&
    !ramparts.includes(from) &&
    !ramparts.includes(to) &&
    ((board.wall.closed && intersects(from, to, gateHex)) ||
      ramparts.some((c) => intersects(from, to, c)))
  )
    return false;
  return (
    d <= attackRange(board.line, from, role) &&
    !board.basalt.some((c) => intersects(from, to, c))
  );
}
export function flank(board: Vault, from: number, target: number) {
  const angle =
    bearing(board.positions[target], from) - board.line!.facing[target];
  const dot = Math.cos(angle);
  return dot < -0.82 ? 40 : dot < 0.25 ? 20 : 0;
}

export function screened(
  board: Vault,
  source: number,
  target: number,
  guard: (i: number) => boolean,
) {
  const a = board.positions[source],
    b = board.positions[target];
  if (distance(a, b) <= 1) return false;
  return board.positions.some(
    (c, i) =>
      c >= 0 &&
      i !== target &&
      i < 4 === target < 4 &&
      adjacent(board, c, b) &&
      guard(i) &&
      intersects(a, b, c),
  );
}

// Both sides evaluate the same destinations. Prefer a legal shot to a long
// chase, then favor the requested target, vulnerable flanks and high ground.
export function maneuver(
  board: Vault,
  actor: number,
  role: string,
  paths: Map<number, number[]>,
  foes: number[],
  focus?: number,
  hp?: number[],
  incoming?: number,
  relief?: number,
) {
  // Multi-source flood from legal firing positions. Straight-line distance
  // can strand a melee unit behind the central ridge for the whole duel.
  const reserved = new Set(board.positions);
  const approach = new Map<number, number>();
  const contact = (cell: number) =>
    foes.some((i) => adjacent(board, cell, board.positions[i]));
  // Match paths(): dead units reserve their own tile but allow passage
  // unless enemy contact ends the walk. If allies seal the only pass,
  // advance to their backs so the opening is usable when they vacate.
  for (const queue of [false, true]) {
    const occupied = new Set(
      board.positions.filter((c, i) =>
        hp && !hp[i] ? contact(c) : !queue || foes.includes(i),
      ),
    );
    occupied.delete(board.positions[actor]);
    approach.clear();
    for (const cell of hexes) {
      if (
        (reserved.has(cell) &&
          cell !== board.positions[actor] &&
          (!queue || occupied.has(cell))) ||
        blocked(board, cell)
      )
        continue;
      if (foes.some((i) => sight(board, cell, board.positions[i], role)))
        approach.set(cell, 0);
    }
    for (const [at, n] of approach)
      for (const step of neighbors[at]) {
        if (
          !approach.has(step) &&
          !occupied.has(step) &&
          !blocked(board, step) &&
          edgeOpen(board, step, at)
        )
          approach.set(step, n + 1);
      }
    if (approach.has(board.positions[actor])) break;
  }
  const conduct = foes.filter((i) =>
    board.line!.water.includes(board.positions[i]),
  );
  const score = (c: number, steps: number) => {
    let best = -Infinity;
    for (const i of foes) {
      const to = board.positions[i];
      const hit = sight(board, c, to, role);
      const value = hit
        ? 100 +
          (i === focus ? 64 : 0) +
          flank(board, c, i) * 0.6 +
          (board.line!.storm.includes(c) &&
          conduct.length > 1 &&
          conduct.includes(i)
            ? 28
            : 0)
        : -(approach.get(c) ?? 50 + distance(c, to)) * 32;
      best = Math.max(best, value);
    }
    return (
      best -
      (actor < 4 && board.danger.includes(c) ? 180 : 0) -
      (c % 9 === incoming ? 36 : 0) -
      steps * 3 +
      (c % 9 === relief ? 36 : 0) +
      (board.line!.rune?.cell === c ? 52 : 0) +
      (board.line!.heights.includes(c) ? 12 : 0) +
      (cover(board, c) ? 4 : 0)
    );
  };
  let best = score(board.positions[actor], 0),
    cell = -1;
  for (const [to, path] of paths) {
    const value = score(to, path.length - 1);
    if (value > best) {
      best = value;
      cell = to;
    }
  }
  return cell;
}
