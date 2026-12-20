import { siegeHealth } from "./citadels";
import { Swords } from "lucide-react";
import { names } from "../game";
import { activeId, armies, companyAt, selectArmy } from "./armies";
import { tiers } from "./town";
import { fieldAttrition, navigation, scoutClash, type World } from "./world";

export function Readiness({
  w,
  side,
  atBreach = false,
  team,
}: {
  w: World;
  side: 0 | 1;
  atBreach?: boolean;
  team: number[];
}) {
  const fractions = w.sides[side].fieldHealth;
  const cap = atBreach ? siegeHealth(w, side) : 100;
  const label =
    (side ? "Rival" : "Your") + (atBreach ? " keep defense" : " field health");
  if (
    !fieldAttrition(w) ||
    (cap === 100 && !team.some((id) => (fractions?.[id] ?? 1) < 1))
  )
    return null;
  return (
    <section className="fieldReadiness" aria-label={label}>
      <b>{label}</b>
      <div>
        {team.map((id) => {
          const pct = Math.min(cap, Math.round((fractions?.[id] ?? 1) * 100));
          return (
            <span key={id} title={names[id] + " · " + pct + "%"}>
              <em>{names[id]}</em>
              <i>
                <i style={{ width: pct + "%" }} />
              </i>
            </span>
          );
        })}
      </div>
      <span>
        {atBreach
          ? "Starting health for the last stand."
          : side
            ? "Press the attack before their turn."
            : "Damage lasts until your next turn."}
      </span>
    </section>
  );
}

// The player can inspect a second attack without paying MP or committing
// the reserve. Recheck line of sight after retreating to the refuge.
export function Pursuit({
  w,
  at,
  focus,
  alternatives = false,
}: {
  alternatives?: boolean;
  w: World;
  at: number;
  focus: (id: number) => void;
}) {
  if (
    !fieldAttrition(w) ||
    w.pending ||
    w.winner !== undefined ||
    !scoutClash(w, 0, at)
  )
    return null;
  const rival = companyAt(w.sides[1], at)!;
  const choices = armies(w.sides[0]).flatMap((a) => {
    if (!a.moves || (alternatives && a.id === activeId(w.sides[0]))) return [];
    const copy = structuredClone(w);
    if (!selectArmy(copy, 0, a.id)) return [];
    const plan = navigation(copy, 0).plan(at);
    if (!plan?.steps.length || plan.days) return [];
    return [{ a, cost: plan.cost, risk: scoutClash(copy, 0, at)?.risk }];
  });
  if (!choices.length) return null;
  return (
    <div className="pursuit">
      {!alternatives && <Readiness w={w} team={rival.team} side={1} />}
      {choices.map(({ a, cost, risk }) => (
        <button key={a.id} onClick={() => focus(a.id)}>
          <Swords size={16} />{" "}
          <span>
            Review Company {tiers[a.id + 1]} · {names[a.team[0]]}
            <small>
              {risk} · {cost} MP to reach the enemy
            </small>
          </span>
        </button>
      ))}
    </div>
  );
}
