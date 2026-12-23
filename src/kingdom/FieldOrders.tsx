import { Wagon } from "./Wagon";
import { Castle, Shield, TreePine } from "lucide-react";
import {
  canFortify,
  fortify,
  hidden,
  woodland,
  conceal,
  revealArmy,
  support,
  supportEffect,
  cargo,
  convoyPace,
  escort,
  fortPrice,
  fortCost,
} from "./warfare";
import { production } from "./realms";
import { observed, type World } from "./world";
import { names } from "../game";
import { effects } from "../status";

export function FieldOrders({
  w,
  at,
  edit,
}: {
  w: World;
  at: number;
  edit: (fn: (next: World) => void) => void;
}) {
  const p = w.sides[0],
    v = w.map[at],
    here = p.position === at;
  const c = w.convoys?.find(
    (c) => c.position === at && (!c.side || observed(w, 0, at)),
  );
  const escorting = c && escort(w, c);
  const aid = support(w, 0, at);
  const estate = v?.owner === 0 && production[v.kind];
  if (!c && !estate && !v?.fortified && !woodland(w, at) && !aid.length)
    return null;
  return (
    <div className="fieldOrders">
      {v?.trap && v.owner === 0 && (
        <div>Spike traps ready · Poison and Slow</div>
      )}
      {c && (
        <div>
          <strong>
            <Wagon size={17} />
            {c.side ? "Rival caravan" : "Supply caravan"} ·{" "}
            {Math.ceil(c.road.length / convoyPace)}d to arrival
          </strong>
          <p>
            {w.map[c.source].name} · {cargo.gold} gold and {cargo.ore} ore.{" "}
            {escorting
              ? "Escorted by " + names[escorting.team[0]] + "."
              : c.side
                ? "Ride onto the wagon to seize it."
                : "Stay within three steps to escort it."}
          </p>
        </div>
      )}
      {estate && !v.fortified && (
        <div>
          <button
            className="secondary"
            disabled={!canFortify(w, 0, at)}
            onClick={() => edit((next) => fortify(next, 0, at))}
          >
            <Castle size={16} /> Fortify estate
          </button>
          <p>
            {fortCost(w, 0)} gold · {fortPrice.wood} wood · {fortPrice.stone}{" "}
            stone. Militia protect this income until defeated.
            {w.road && " The fort feeds riders here and at neighbouring sites."}
          </p>
        </div>
      )}
      {v?.fortified && (
        <div>
          <strong>
            <Shield size={15} />
            Fortified estate
          </strong>
          <p>
            {v.owner !== null && v.owner >= 2
              ? "The court’s defenders have 18% more health here."
              : "The defenders start with Shield and Defense up for two turns."}
          </p>
        </div>
      )}
      {woodland(w, at) && (
        <div>
          {here ? (
            <button
              className="secondary"
              disabled={!hidden(p) && !p.moves}
              onClick={() =>
                edit((next) =>
                  hidden(p) ? revealArmy(next.sides[0]) : conceal(next, 0),
                )
              }
            >
              <TreePine size={16} />
              {hidden(p) ? "Leave cover" : "Set ambush"}
            </button>
          ) : (
            <strong>
              <TreePine size={16} />
              Ambush ground
            </strong>
          )}
          <p>
            {hidden(p) && here
              ? "Hidden until you march or attack."
              : "Spend remaining movement here to hide."}{" "}
            Enemies within {p.society?.house === "elf" ? "four" : "two"} steps
            trigger combat. Gain Haste and Attack up for two turns.
          </p>
        </div>
      )}
      {!!aid.length && (
        <div>
          <strong>
            <Shield size={15} />
            Reinforcements
          </strong>
          <p>
            {aid
              .map(
                (a) =>
                  names[a.team[0]] +
                  " · " +
                  effects[supportEffect(a.team[0])][0],
              )
              .join(" / ")}{" "}
            for two turns. Supporting armies earn half XP within seven steps.
            {w.grand &&
              w.renown &&
              " On the surface, riders arrive at the end of round 2, then round 4. Signal a charge or healing run. Lairs and dungeons keep the opening bonus."}
          </p>
        </div>
      )}
    </div>
  );
}
