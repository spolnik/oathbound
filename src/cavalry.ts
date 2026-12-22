import type { Effect, Status } from "./status";
import { col, type Vault } from "./vault";

// Support companies cross from one flank to the other. The 4 + 4
// combat slots keep their original owners for wounds, loot and XP.
export type Signal = { column: number; relief: boolean };
export type Reserve = {
  leader: number;
  friendly: boolean;
  effect: Effect;
  size: number;
};
export type Riders = Reserve &
  Signal & { arrival: number; locked: boolean; redirected?: boolean };
export type Ride = Riders & { stoppedAt?: number };
export const lanes = Array.from({ length: 9 }, (_, i) => i);
export function openLane(board: Vault, column: number) {
  return (
    Number.isInteger(column) &&
    column >= 0 &&
    column < 9 &&
    !(board.wall && column === 4) &&
    !board.basalt.some((c) => col(c) === column) &&
    !board.broken.some((c) => col(c) === column)
  );
}
export function strength(riders: Reserve) {
  return 12 + Math.min(4, Math.max(1, riders.size)) * 3;
}
export function inColumn(
  board: Vault,
  hp: number[],
  signal: Signal,
  friendly: boolean,
) {
  return board.positions
    .flatMap((c, i) =>
      c >= 0 &&
      hp[i] &&
      i < 4 === (friendly === signal.relief) &&
      col(c) === signal.column
        ? [i]
        : [],
    )
    .sort(
      (i, j) => (friendly ? 1 : -1) * (board.positions[i] - board.positions[j]),
    );
}
export function deployRiders(
  board: Vault,
  hp: number[],
  max: number[],
  reserve: Reserve,
  arrival: number,
): Riders {
  // Both armies plan from the same snapshot. A wounded column can be
  // worth more than a single victim. Prefer a kill over incidental damage.
  const available = lanes.filter((c) => openLane(board, c));
  let best = -1;
  let plan: Signal = { column: available[0], relief: false };
  for (const column of available)
    for (const relief of [false, true]) {
      const signal = { column, relief };
      const value = inColumn(board, hp, signal, reserve.friendly).reduce(
        (sum, i) => {
          const health = hp[i] / max[i];
          const factor = strength(reserve) / 100;
          return (
            sum +
            (relief
              ? Math.min(factor, 1 - health) *
                (health < 0.4 ? 2.8 : reserve.effect === "regen" ? 2.4 : 1.32)
              : factor + (health <= factor ? 0.24 : 0))
          );
        },
        0,
      );
      if (value > best) {
        best = value;
        plan = signal;
      }
    }
  return { ...reserve, ...plan, arrival, locked: false };
}
export function chargeTargets(
  board: Vault,
  hp: number[],
  order: Riders,
  braced: (i: number) => boolean,
) {
  const targets = inColumn(board, hp, order, order.friendly);
  const stop = order.relief ? -1 : targets.findIndex(braced);
  return {
    targets: stop < 0 ? targets : targets.slice(0, stop),
    stoppedAt: stop < 0 ? undefined : board.positions[targets[stop]],
  };
}

// Compare current HP swings as fractions of each fighter's own maximum.
// These are forecasts. Fighters can move, brace or change status before impact.
export function readLane(
  board: Vault,
  hp: number[],
  max: number[],
  statuses: Status[][],
  reserve: Reserve,
  signal: Signal,
) {
  const targets = inColumn(board, hp, signal, reserve.friendly);
  let value = 0,
    critical = 0,
    hits = 0,
    lethal = 0;
  for (const i of targets) {
    const hpNow = hp[i],
      limit = max[i],
      effects = statuses[i];
    const raw = (limit * strength(reserve)) / 100;
    if (signal.relief) {
      const heal = Math.min(
        limit - hpNow,
        Math.round(raw * (effects.some((s) => s.kind === "rot") ? 0.5 : 1)),
      );
      if (heal <= 0) continue;
      hits++;
      const urgent = hpNow * 5 <= limit * 2;
      if (urgent) critical++;
      value +=
        (heal / limit) *
        (urgent ? 2.8 : reserve.effect === "regen" ? 2.4 : 1.32);
    } else {
      const shield = effects.find((s) => s.kind === "shield")?.capacity ?? 0;
      const protectedHP = effects.some((s) => s.kind === "immortal") ? 1 : 0;
      const strike = Math.min(
        hpNow - protectedHP,
        Math.max(0, Math.round(raw) - shield),
      );
      if (strike <= 0) continue;
      hits++;
      if (strike === hpNow) lethal++;
      value += strike / limit + (strike === hpNow ? 0.6 : 0);
    }
  }
  return { targets, value, hits, critical, lethal };
}

// At the start of the arrival round an unsignalled company can spend
// its one signal. Keep viable charges unless a life is at stake. Never
// change a live attack to a different attack just to chase moving enemies.
export function reviewRide(
  board: Vault,
  hp: number[],
  max: number[],
  statuses: Status[][],
  order: Riders,
): Riders {
  if (order.locked) return order;
  const original = readLane(board, hp, max, statuses, order, order);
  if (original.lethal || (order.relief && original.hits)) return order;
  let value = original.value,
    best = order;
  for (const column of lanes) {
    if (!openLane(board, column)) continue;
    for (const relief of [true, false]) {
      if (!relief && !order.relief && original.targets.length) continue;
      const signal = { column, relief };
      const next = readLane(board, hp, max, statuses, order, signal);
      if (next.value <= value) continue;
      if (original.hits && !next.critical && next.hits < 2) continue;
      best = { ...order, ...signal, locked: true, redirected: true };
      value = next.value;
    }
  }
  return best;
}
