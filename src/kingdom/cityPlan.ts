import { capitalPlots, keepPlot, shortfalls, regionalBenefit } from "./capital";
import {
  keepId,
  keepPlan,
  keepTier,
  finishedAtTier,
  tiers,
  tierNames,
  canBuild,
} from "./town";
import type { World } from "./world";

export type CityPlan = { id: number; close?: boolean; preview?: boolean };
export type PlanChange = (next?: CityPlan) => void;

export function openPlan(w: World): CityPlan {
  const lord = w.sides[0];
  return {
    id:
      lord.work?.id ??
      (canBuild(lord, keepId)
        ? keepId
        : (capitalPlots(w).find((p) => canBuild(lord, p.id))?.id ?? keepId)),
  };
}

export function cityOrder(w: World, id: number) {
  const p = w.sides[0],
    castle = id === keepId;
  const lot = castle ? keepPlot(w) : capitalPlots(w)[id];
  const name = castle ? tierNames[lot.level] : lot.name;
  const tier = keepTier(p),
    plan = keepPlan(p),
    remaining = plan.required - finishedAtTier(p);
  const missing = lot.available && !lot.active ? shortfalls(w, lot) : [];
  const label = lot.active
    ? lot.complete && !p.work?.district
      ? "Upgrading"
      : "Building"
    : lot.level === 3
      ? "Fully upgraded"
      : lot.complete
        ? "In service"
        : "Vacant plot";
  const work = p.work;
  const reason = lot.active
    ? undefined
    : !lot.available
      ? lot.level === 3
        ? undefined
        : !castle
          ? "Requires " + tierNames[tier + 1]
          : remaining > 0
            ? "Finish " +
              remaining +
              " more tier " +
              tiers[tier] +
              (remaining === 1 ? " building" : " buildings")
            : !plan.proven
              ? "Earn a seal, win 10 battles or choose a branch"
              : undefined
      : work
        ? "Builders busy until day " + work.ready
        : undefined;
  const benefit =
    castle && lot.level === 3
      ? "All three building tiers unlocked"
      : lot.benefit;
  return {
    lot,
    name,
    label,
    reason,
    missing,
    benefit,
    extra: regionalBenefit(w, id, lot.target),
    allowed: canBuild(p, id) && !w.pending && w.winner === undefined,
  };
}
