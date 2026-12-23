import { RearmPanel } from "./RearmPanel";
import { ShieldCheck } from "lucide-react";
import { EffectIcon } from "../BattleEffects";
import { names } from "../game";
import { Face } from "../ui";
import { effects } from "../status";
import { recoveryDay } from "./injuries";
import { allowance, armies, healthyAllowance, left } from "./armies";
import { tiers } from "./town";
import {
  rally,
  rallyOrder,
  rallyOptions,
  rallyBenefits,
  treatments,
  priceOf,
  duration,
} from "./rally";
import type { World } from "./world";
import "./rally.css";

export function RallyPanel({
  w,
  edit,
}: {
  w: World;
  edit: (fn: (draft: World) => void) => void;
}) {
  const p = w.sides[0];
  if (
    (!p.retreats && !p.fieldLosses) ||
    w.pending ||
    w.winner !== undefined ||
    w.depths?.party
  )
    return null;
  return (
    <>
      {armies(p).map((a) => (
        <RearmPanel key={a.id} w={w} company={a.id} edit={edit} />
      ))}
      {armies(p).map((a) => {
        const ready = rallyOrder(w, 0, a.id),
          o = rallyOptions(w, 0, a.id);
        const label = "Company " + tiers[a.id + 1] + " · " + names[a.team[0]];
        if (ready)
          return (
            <div key={a.id} className="rallied" role="status">
              <ShieldCheck size={19} />
              <span>
                <b>{label} rallied</b>
                {rallyBenefits(ready.order)} · 2 turns in the next field battle
                through day {ready.until}.
              </span>
            </div>
          );
        if (!o || o.available > o.until) return null;
        const drillDay = Math.max(
          o.available,
          w.day + Number(left(a) < treatments.drill.mp),
        );
        const budget =
          drillDay === w.day
            ? left(a)
            : recoveryDay(p, a.team) <= drillDay
              ? healthyAllowance(p)
              : allowance(p, a.team);
        return (
          <section
            key={a.id}
            aria-label={"Regroup " + label}
            className="reliefCall"
          >
            <div>
              <Face id={a.team[0]} />
              <span>
                <small>{label}</small>
                <b>Regroup at {w.map[o.at].name}</b>
              </span>
            </div>
            <p>
              {o.available > w.day
                ? "Available day " + o.available + "–" + o.until + "."
                : "One company can rally this week. Choose here by day " +
                  o.until +
                  "."}{" "}
              {o.wounded.length
                ? "Heal " + o.wounded.length + " wounded and gain"
                : "Gain"}{" "}
              two opening turns of support in your next field battle within{" "}
              {duration} days.
            </p>
            {(["drill", "surgeons"] as const).map((key) => {
              const option = treatments[key];
              return (
                <button
                  key={key}
                  disabled={!o.can(key)}
                  onClick={() => edit((next) => rally(next, 0, a.id, key))}
                >
                  <span>
                    <b>{option.label}</b>
                    <em>{priceOf(key)}</em>
                  </span>
                  {key === "drill" && drillDay <= o.until && (
                    <small>
                      {drillDay === w.day
                        ? budget - option.mp + " MP left today"
                        : "Day " +
                          drillDay +
                          " · Projected MP left · " +
                          (budget - option.mp)}
                    </small>
                  )}
                  <span>
                    {option.effects.map((id) => (
                      <span key={id} title={effects[id][1]}>
                        <EffectIcon kind={id} />
                        {effects[id][0]}
                      </span>
                    ))}
                  </span>
                </button>
              );
            })}
            {o.wounded.length > 0 && (
              <small>
                Without treatment · Wounds heal by day{" "}
                {Math.max(...o.wounded.map((id) => p.hurt[id]))}
              </small>
            )}
            <small>
              {left(a)} MP · {p.save.gold} gold · {p.save.ore ?? 0} ore
            </small>
          </section>
        );
      })}
    </>
  );
}
