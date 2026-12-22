import { engineForce, previewField, type Engine } from "../adventureTactics";
import { omenFor } from "../hunt";
import { valid } from "./tactics";
import { battleOrders, type World, type Challenge } from "./world";

// The caller has already checked visibility. Do not construct a LiveBattle
// here as it would roll initiative and resolve effects before the march.
export function scoutBattle(w: World, q: Challenge, title: string) {
  const { mode, save, field, road } = battleOrders(w, q);
  const tactics = field.tactics!;
  const plan = {
    title,
    team: save.team,
    road,
    formation: tactics.slots,
    terrain: tactics.terrain,
    field,
    chosen: field.siege?.engine ?? ("Ram" as Engine),
    omen: field.hunt ? omenFor(field.foes[0]) : undefined,
  };
  function preview(slots?: number[], engine?: Engine, wave = 1) {
    const formation = valid(slots) ? slots : plan.formation;
    const chosen = engine ?? plan.chosen;
    const siege = field.siege;
    return previewField(
      {
        ...plan,
        formation,
        chosen,
        field: {
          ...field,
          tactics: { ...tactics, slots: formation },
          siege: siege
            ? { ...siege, engine: chosen, force: engineForce(siege, chosen) }
            : undefined,
        },
      },
      mode,
      wave,
    );
  }
  return { mode, plan, preview };
}
