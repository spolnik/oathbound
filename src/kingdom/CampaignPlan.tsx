import { BattlePlan } from "../WarTable";
import { activeId } from "./armies";
import { scoutBattle } from "./scouting";
import type { World, Challenge } from "./world";

export function CampaignPlan({
  w,
  q,
  title,
  edit,
}: {
  w: World;
  q: Challenge;
  title: string;
  edit: (change: (world: World) => void) => void;
}) {
  const lord = w.sides[0];
  if (lord.save.team.length !== 4) return null;
  const army = activeId(lord);
  const scout = scoutBattle(w, q, title);
  return (
    <BattlePlan
      {...scout}
      stage={0}
      black={q.trial?.venue === 8 && q.trial.step === 2}
      heading={"Army " + (army + 1) + " · Day " + w.day}
      returnLabel={q.trial ? "Back to trials" : "Back to map"}
      apply={(slots, engine) =>
        edit((next) => {
          const p = next.sides[0];
          (p.formations ??= {})[army] = [...slots];
          if (scout.plan.field.siege) p.engine = engine;
        })
      }
    />
  );
}
