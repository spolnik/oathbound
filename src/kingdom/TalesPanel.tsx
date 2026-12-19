import { Flame, Bell, ScrollText, MapPin } from "lucide-react";
import { names } from "../game";
import { Face } from "../ui";
import {
  accept,
  earnMap,
  conclude,
  orders,
  patron,
  season,
  readyToClaim,
} from "./tales";
import type { World } from "./world";
import "./tales.css";

export function TalesPanel({
  w,
  edit,
  locate,
}: {
  w: World;
  edit: (fn: (next: World) => void) => void;
  locate: (at: number) => void;
}) {
  const p = w.sides[0],
    hunt = w.portents?.boss,
    c = p.contract;
  return (
    <section className="omens">
      <div className="season">
        <ScrollText />
        <div>
          <small>
            Week {Math.ceil(w.day / 7)} · Until day {Math.ceil(w.day / 7) * 7}
          </small>
          <h2>{season(w)[0]}</h2>
          <p>{season(w)[1]}</p>
        </div>
      </div>
      {hunt ? (
        <button className="hunt" onClick={() => locate(hunt.at)}>
          <Face id={hunt.id} />
          <span>
            <b>Hunt {names[hunt.id]}</b>
            {w.map[hunt.at].name} · 440 gold and the Solar seal on first kill.
            Travels every second dawn or daily during Ashfall.
          </span>
          <MapPin />
        </button>
      ) : (
        <p>
          Scouts expect a wandering sovereign on day{" "}
          {w.portents?.deadUntil ?? 8}. Fortify your estates to prevent raids.
        </p>
      )}
      <h2>Independent orders</h2>
      {!c && (
        <p>
          Accept one commission. Both paths lead to a buried artifact. Choose
          between service in battle and supplies.
        </p>
      )}
      <div className="neutralOrders">
        {orders.map((order, i) => {
          const Icon = i ? Bell : Flame;
          const support = patron(w, i);
          return (
            <article key={i}>
              <Icon />
              <small>
                {support === undefined
                  ? "Independent"
                  : support
                    ? "Favors your rival"
                    : "Favors you"}
              </small>
              <h3>{order.name}</h3>
              <p>
                {i
                  ? "The ruler holding more iron mines earns 100 training XP each week."
                  : "The ruler holding more gem towers earns 65 gems each week."}{" "}
                An alliance counts as two holdings. Ties earn nothing.
              </p>
              {!c ? (
                <>
                  <b>{order.goal}</b>
                  <button
                    onClick={() =>
                      edit((n) => accept(n, 0, i === 0 ? 0 : 1, "arms"))
                    }
                  >
                    Pledge two victories
                  </button>
                  <button
                    onClick={() =>
                      edit((n) => accept(n, 0, i === 0 ? 0 : 1, "aid"))
                    }
                  >
                    Pledge 5 wood and 5 stone
                  </button>
                </>
              ) : c.order === i ? (
                <>
                  <b>{order.goal}</b>
                  {c.stage === "pledge" ? (
                    <>
                      <p>
                        {c.route === "arms"
                          ? Math.min(2, p.wins - c.start) +
                            " / 2 battles won since the pledge"
                          : "Deliver 5 wood and 5 stone."}
                      </p>
                      <button
                        disabled={!readyToClaim(p)}
                        onClick={() => edit((n) => earnMap(n, 0))}
                      >
                        Fulfill pledge
                      </button>
                    </>
                  ) : c.stage === "choice" ? (
                    <>
                      <p>
                        Your patron offers a treasure map and a choice of
                        rewards.
                      </p>
                      <button
                        onClick={() => edit((n) => conclude(n, 0, "coin"))}
                      >
                        Collect 480 gold
                      </button>
                      <button
                        onClick={() => edit((n) => conclude(n, 0, "alliance"))}
                      >
                        Ally · {order.benefit}
                      </button>
                    </>
                  ) : (
                    <p>
                      {c.reward === "coin"
                        ? "Payment collected"
                        : "Allied · " + order.benefit}
                    </p>
                  )}
                </>
              ) : (
                <small>Commission closed</small>
              )}
            </article>
          );
        })}
      </div>
      {c?.target !== undefined && (
        <div className="chart">
          <h3>
            {c.stage === "done"
              ? "Moonshard recovered"
              : "The buried reliquary"}
          </h3>
          {c.stage === "done" ? (
            <p>Equip the Moonshard in Knights → Legacy.</p>
          ) : (
            <>
              <svg viewBox="0 0 360 128" role="img" aria-label="Treasure map">
                <path
                  d="M183 -10Q202 35 180 65T186 141"
                  fill="none"
                  stroke="#548083"
                  strokeWidth="7"
                  opacity=".65"
                />
                {w.map.map((v, i) => (
                  <g
                    key={i}
                    transform={
                      "translate(" +
                      (20 + v.x * 40) +
                      "," +
                      (14 + v.z * 25) +
                      ")"
                    }
                  >
                    {v.links
                      .filter((j) => j > i)
                      .map((j) => (
                        <line
                          key={j}
                          stroke="#806241"
                          opacity=".48"
                          x2={(w.map[j].x - v.x) * 40}
                          y2={(w.map[j].z - v.z) * 25}
                        />
                      ))}
                    <circle
                      r={v.kind === "C" ? 5 : 2.5}
                      fill={v.owner === 0 ? "#234a70" : "#724b26"}
                    />
                    {i === c.target && (
                      <path
                        d="M-8 -8L8 8M8 -8L-8 8"
                        stroke="#9e2015"
                        strokeWidth="4"
                      />
                    )}
                  </g>
                ))}
              </svg>
              <button onClick={() => locate(c.target!)}>
                Find {w.map[c.target].name} on the map
              </button>
              <p>Ride to the marked site and defeat any guards.</p>
            </>
          )}
        </div>
      )}
    </section>
  );
}
