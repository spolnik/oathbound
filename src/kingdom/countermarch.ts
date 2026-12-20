import type { World } from "./world";
import type { Side } from "./realms";
import type { Effect } from "../status";

export type FieldPlan = {
  at: number;
  day: number;
  victor: Side;
  captain: number;
};

export const planDays = 7;
export const planTurns = 2;
export const planEffects: Effect[] = ["shock", "slow"];

export function planAt(w: World, at: number) {
  if (!w.grand) return;
  return w.fieldPlans?.find((p) => p.at === at && w.day - p.day < planDays);
}

// Only the winner's captain matters. A different friendly company can
// act on the scouts' report, even after the routed knights regroup at home.
export function countermarch(
  w: World,
  at: number,
  us = w.sides[0].save.team[0],
  them = w.sides[1].save.team[0],
) {
  const plan = planAt(w, at);
  if (plan && plan.captain === (plan.victor === 0 ? us : them)) return plan;
}

export function recordFieldPlan(w: World, victor: Side, at: number) {
  if (!w.grand || w.winner !== undefined) return;
  const captain = w.sides[victor].save.team[0];
  const day = w.day;
  // A handover ends the feud here. If the same captain holds, the
  // scouts can prepare another attempt against that opening.
  const previous = planAt(w, at);
  w.fieldPlans = (w.fieldPlans ?? []).filter(
    (p) => p.at !== at && day - p.day < planDays,
  );
  if (!previous || (previous.victor === victor && previous.captain === captain))
    w.fieldPlans.push({ at, day, victor, captain });
}
