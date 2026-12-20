import { siegeHealth } from "./citadels";
import { planAt, planDays, planEffects, planTurns } from "./countermarch";
import { EffectIcon } from "../BattleEffects";
import { effects } from "../status";
import { Face } from "../ui";
import { Swords } from "lucide-react";
import { names } from "../game";
import { activeId, armies, companyAt, selectArmy } from "./armies";
import { tiers } from "./town";
import { fieldAttrition, navigation, scoutClash, type World } from "./world";

export function FieldReport({
  w,
  at,
  changeCaptain,
}: {
  w: World;
  at: number;
  changeCaptain?: () => void;
}) {
  const plan = planAt(w, at);
  if (!plan || w.winner !== undefined) return null;
  const ours = plan.victor === 1;
  const days = plan.day + planDays - w.day;
  const captain = names[plan.captain];
  const risk = !ours && w.sides[0].save.team[0] === plan.captain;
  const visible = ours && scoutClash(w, 0, at);
  return (
    <section
      className="siegeSignal fieldPlan"
      role="group"
      aria-label="Countermarch"
      data-ours={ours}
    >
      <Face id={plan.captain} />
      <div>
        <strong>{ours ? "Your" : "Rival"} countermarch</strong>
        <span>{days === 1 ? "Today" : days + "d left"}</span>
      </div>
      <p>
        {ours
          ? visible && !visible.plan
            ? "A different captain holds this ground. The counter will miss."
            : "If " +
              captain +
              " leads here again, any of your companies can disrupt the entire enemy formation."
          : risk
            ? "They know " +
              captain +
              "’s opening. Change your lead knight or fight elsewhere."
            : "The rival expects " +
              captain +
              ". Your current captain avoids the trap."}
      </p>
      <footer>
        {planEffects.map((effect) => (
          <span key={effect} title={effects[effect][1]}>
            <EffectIcon kind={effect} />
            {effects[effect][0]}
          </span>
        ))}
        <span>{planTurns} turns</span>
      </footer>
      <em>Next field battle here · through day {plan.day + planDays - 1}</em>
      {risk && changeCaptain && (
        <button className="secondary royalAction" onClick={changeCaptain}>
          Change captain
        </button>
      )}
    </section>
  );
}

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
