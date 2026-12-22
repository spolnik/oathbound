// The combat model owns the hexes. Renderers only read immutable snapshots.
// Odd rows are shifted half a hex toward Ashwing.
export const hexes = Array.from({ length: 45 }, (_, i) => i);
export const row = (cell: number) => Math.floor(cell / 9);
export const col = (cell: number) => cell % 9;
export const hexName = (cell: number) => "ABCDE"[row(cell)] + (1 + col(cell));
export function hexPoint(cell: number) {
  return [
    (col(cell) + (row(cell) % 2) * 0.5 - 4.25) * 1.46,
    (row(cell) - 2) * 1.46 * Math.sqrt(0.75),
  ] as const;
}
export function distance(a: number, b: number) {
  const dy = row(a) - row(b);
  const dx = col(a) - col(b) - Math.floor(row(a) / 2) + Math.floor(row(b) / 2);
  return Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dx + dy));
}
export const neighbors = hexes.map((c) =>
  hexes.filter((n) => distance(c, n) === 1),
);
export const roost = 25;
export const ridges = [2, 38, 11, 29];
export type BattleLine = {
  rune?: import("./contests").Rune;
  facing: number[];
  watching: boolean[];
  heights: number[];
  storm: number[];
  water: number[];
  objective?: number;
};
export const gateHex = 22;
export const ramparts = [4, 13, 31, 40];
export const ladders = [4, 40];
export type Wall = { attackFromLeft: boolean; closed: boolean };
export type Vault = {
  wall?: Wall;
  omen?: import("./hunt").Omen;
  line?: BattleLine;
  positions: number[];
  basalt: number[];
  oil: number[];
  broken: number[];
  blaze: number[];
  danger: number[];
  sweep: boolean;
  inferno?: boolean;
  strike: number;
};
export const meleeRole = (role: string) =>
  role === "Guardian" || role === "Reaver";
export function newVault(
  count: number,
  blackDrake?: boolean,
  startingHealth = [1, 1, 1, 1],
): Vault {
  // The Cinder Throne drakes fight out in the field. Sarra shelters
  // behind two pillars. Orruk leaves a wider trail of burning pitch.
  const roaming = blackDrake !== undefined;
  const v: Vault = {
    positions: Array.from(
      { length: count },
      (_, i) => [12, 9, 30, 27][i] ?? (i === count - 1 ? roost : -1),
    ),
    basalt: roaming ? (blackDrake ? [4, 22, 40] : [13, 31]) : [4, 21, 40],
    oil: roaming
      ? blackDrake
        ? [3, 14, 20, 32, 39]
        : [3, 20, 39]
      : [14, 32, 19],
    broken: [],
    blaze: [],
    danger: [],
    strike: 0,
    sweep: false,
  };
  aimBreath(v, startingHealth, false);
  return v;
}
// Lock in the whole danger area at declaration, including splashes.
// A mid-turn phase change cannot invalidate a safe tile.
function aimBreath(v: Vault, hp: number[], hot: boolean) {
  const active = v.positions.slice(0, 4).filter((_, i) => hp[i]);
  if (!active.length) {
    v.danger = [];
    return;
  }
  const focus = active[v.strike % active.length];
  v.inferno = v.strike % 3 === 2;
  v.sweep = hot || v.inferno;
  if (v.inferno) {
    v.danger = hexes.slice();
    return;
  }
  const across = v.strike % 2 === 0;
  const line = hexes.filter(
    (c) =>
      distance(c, roost) > 1 &&
      (across
        ? row(c) === row(focus) ||
          (v.sweep &&
            row(c) === (row(focus) < 2 ? row(focus) + 1 : row(focus) - 1))
        : Math.abs(col(c) - col(focus)) <= (v.sweep ? 2 : 1)),
  );
  const oil = v.oil.filter((x) => line.includes(x));
  v.danger = [
    ...new Set([...line, ...oil.flatMap((x) => neighbors[x])]),
  ].filter((x) => distance(x, roost) > 1);
}
// The gate and stairwells are traversable from inside. On the outside,
// only the two ladder landings connect street level to the wall walk.
export function edgeOpen(v: Vault, from: number, to: number) {
  const wall = v.wall;
  if (!wall) return true;
  if (wall.closed && (from === gateHex || to === gateHex)) return false;
  const on = ramparts.includes(from);
  if (on === ramparts.includes(to)) return true;
  const deck = on ? from : to,
    street = on ? to : from;
  return (
    ladders.includes(deck) ||
    street === gateHex ||
    (wall.attackFromLeft ? col(street) > 4 : col(street) < 4)
  );
}
export function adjacent(v: Vault, from: number, to: number) {
  return distance(from, to) === 1 && edgeOpen(v, from, to);
}
export function blocked(v: Vault, c: number) {
  return (
    (v.wall?.closed && c === gateHex) ||
    v.basalt.includes(c) ||
    v.broken.includes(c) ||
    (!v.line && distance(c, roost) < 2)
  );
}
export function paths(v: Vault, actor: number, hp: number[]) {
  if (!hp[actor]) return new Map<number, number[]>();
  const start = v.positions[actor];
  const routes = new Map<number, number[]>([[start, [start]]]);
  // Preserve fallen knights' cells so a revival never stacks two rigs.
  const occupied = new Set(v.positions.filter((_, i) => !v.line || hp[i]));
  for (const [at, path] of routes) {
    if (path.length > 3) continue;
    if (
      v.wall &&
      path.length > 1 &&
      ramparts.includes(at) &&
      !ramparts.includes(path[path.length - 2])
    )
      continue;
    // A unit can disengage, but cannot run through a defended line.
    if (
      v.line &&
      at !== start &&
      v.positions.some(
        (c, i) => c >= 0 && hp[i] && actor < 4 !== i < 4 && adjacent(v, c, at),
      )
    )
      continue;
    for (const to of neighbors[at]) {
      if (
        !routes.has(to) &&
        edgeOpen(v, at, to) &&
        !occupied.has(to) &&
        !blocked(v, to) &&
        !v.blaze.includes(to)
      )
        routes.set(to, [...path, to]);
    }
  }
  for (const cell of v.positions) routes.delete(cell);
  return routes;
}
export function cover(v: Vault, cell: number) {
  if (v.wall) return ramparts.includes(cell);
  if (v.line) return v.basalt.some((b) => distance(cell, b) === 1);
  return v.basalt.some((b) => distance(cell, b) === 1 && col(b) > col(cell));
}
export function attackRange(
  line: BattleLine | undefined,
  from: number,
  role: string,
) {
  if (!line) return meleeRole(role) ? 2 : 7;
  return meleeRole(role) ? 1 : line.heights.includes(from) ? 6 : 5;
}
export function reaches(cell: number, role: string) {
  return distance(cell, roost) <= attackRange(undefined, cell, role);
}
export function autoStep(
  v: Vault,
  actor: number,
  role: string,
  options: Map<number, number[]>,
) {
  const cost = (cell: number, n: number) =>
    Number(v.danger.includes(cell)) * 140 +
    (reaches(cell, role) ? 0 : distance(cell, roost) * 16) +
    n * 2 -
    (meleeRole(role) ? 0 : Number(ridges.includes(cell)) * 8) -
    Number(cover(v, cell)) * (v.inferno ? 38 : 3);
  let best = cost(v.positions[actor], 0),
    dest = -1;
  for (const [cell, path] of options) {
    const score = cost(cell, path.length - 1);
    if (score < best) {
      best = score;
      dest = cell;
    }
  }
  return dest;
}
export function rupture(v: Vault, hp: number[], hot: boolean) {
  const hit = v.danger.slice();
  // Radiant heat reaches every tile. Only a direct blast breaks stone,
  // keeping cover useful in later cycles.
  const collapsing = v.inferno ? [] : v.basalt.filter((x) => hit.includes(x));
  const oil = v.oil.filter((x) => hit.includes(x));
  v.oil = v.oil.filter((x) => !oil.includes(x));
  // Shattered cover opens a passage. The slab next to it gives way.
  const fallen: number[] = [];
  for (const pillar of collapsing) {
    const slab = neighbors[pillar].find(
      (n) =>
        hit.includes(n) &&
        !blocked(v, n) &&
        !v.positions.includes(n) &&
        !v.oil.includes(n) &&
        !oil.includes(n) &&
        !fallen.includes(n),
    );
    if (slab !== undefined) fallen.push(slab);
  }
  v.basalt = v.basalt.filter((x) => !collapsing.includes(x));
  v.broken = [...v.broken, ...fallen];
  v.blaze = oil;
  v.strike++;
  aimBreath(v, hp, hot);
  return { hit, collapsing, oil };
}
