import { Swords } from "lucide-react";
import { names } from "../game";
import { armies, companyAt, selectArmy } from "./armies";
import { tiers } from "./town";
import { navigation, scoutClash, type World } from "./world";

export function Readiness({
  w,
  side,
  team,
}: {
  w: World;
  side: 0 | 1;
  team: number[];
}) {
  const fractions = w.sides[side].fieldHealth;
  if (!w.road || !fractions || !team.some((id) => (fractions[id] ?? 1) < 1))
    return null;
  return (
    <section
      className="fieldReadiness"
      aria-label={(side ? "Rival" : "Your") + " field health"}
    >
      <b>{side ? "Rival" : "Your"} field health</b>
      <div>
        {team.map((id) => {
          const pct = Math.min(100, Math.round((fractions[id] ?? 1) * 100));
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
        {side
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
}: {
  w: World;
  at: number;
  focus: (id: number) => void;
}) {
  if (!w.road || w.pending || w.winner !== undefined || !scoutClash(w, 0, at))
    return null;
  const rival = companyAt(w.sides[1], at)!;
  const choices = armies(w.sides[0]).flatMap((a) => {
    if (!a.moves) return [];
    const copy = structuredClone(w);
    if (!selectArmy(copy, 0, a.id)) return [];
    const plan = navigation(copy, 0).plan(at);
    if (!plan?.steps.length || plan.days) return [];
    return [{ a, cost: plan.cost, risk: scoutClash(copy, 0, at)?.risk }];
  });
  if (!choices.length) return null;
  return (
    <div className="pursuit">
      <Readiness w={w} team={rival.team} side={1} />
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
