import { useRef } from "react";
import { Crown, MapPin, X } from "lucide-react";
import type { World } from "./world";
import {
  promises,
  promiseSeat,
  proclaim,
  delegates,
  severed,
  siegeRight,
} from "./crown";
import "./crown.css";

const counters = {
  Coronation:
    "He is courting the five towns. Seize a pledged town to cost him a vote.",
  Conquest:
    "His captains are marching for Ironhold. Deny him iron and reinforce the capital.",
  Surrender:
    "He wants to cut your two supply roads. Guard their villages and avoid a field defeat.",
};
export function CrownProgress({ w }: { w: World }) {
  const c = w.road!;
  return (
    <div className="warGoals">
      <h3>The disputed crown</h3>
      <p>
        Siege engineer{" "}
        <strong>{siegeRight(w, 0) ? "Ready" : "Iron mine or forge II"}</strong>
      </p>
      <p>
        Council votes <strong>{delegates(w, 0).length}/3</strong>
      </p>
      <p>
        Supply roads cut <strong>{severed(w, 0)}/2</strong>
      </p>
      <p className="risk">
        {c.ceremony
          ? (c.ceremony.side ? "Darius’s" : "Your") +
            " coronation · Day " +
            c.ceremony.dawn
          : "Darius seeks " + c.intention.toLowerCase() + "."}
      </p>
      {siegeRight(w, 1) && <p className="risk">Darius can besiege Ironhold.</p>}
    </div>
  );
}
export function CrownPanel({
  w,
  edit,
  locate,
}: {
  w: World;
  edit: (fn: (draft: World) => void) => void;
  locate: (id: number) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const c = w.road!;
  const present = delegates(w, 0),
    votes = present.length;
  const visit = (id: number) => (
    <button
      className="link"
      onClick={() => {
        ref.current?.close();
        locate(id);
      }}
    >
      <MapPin size={14} />
      {w.map[id].name}
    </button>
  );
  const flag = (id: number) =>
    ["Yours", "Darius"][w.map[id].owner ?? -1] ??
    (w.map[id].owner === null ? "Independent" : "Other house");
  return (
    <>
      <button className="decree" onClick={() => ref.current?.showModal()}>
        <Crown size={16} />{" "}
        {c.ceremony
          ? (c.ceremony.side ? "Stop Darius" : "Defend the crown") +
            " · " +
            (c.ceremony.dawn - w.day) +
            " days"
          : "War council · " + votes + " of 3 votes"}
      </button>
      <dialog ref={ref} className="succession" aria-label="War council">
        <section>
          <button
            className="royalClose"
            aria-label="Close council"
            onClick={() => ref.current?.close()}
          >
            <X />
          </button>
          <small>Highcastle · Week {1 + Math.floor((w.day - 1) / 7)}</small>
          <h1>The disputed crown</h1>
          <p>
            {c.ceremony
              ? c.ceremony.side
                ? "Stop Darius before day " +
                  c.ceremony.dawn +
                  ". Take enough pledged towns to leave him with fewer than three votes."
                : "Hold three votes until dawn on day " +
                  c.ceremony.dawn +
                  ". If you lose your majority, call the council again."
              : counters[c.intention]}
          </p>
        </section>
        <div>
          <h2>Call a coronation</h2>
          <p>
            Hold a town and fulfil its request. For three dawns, keep three
            pledged towns connected to the capital or station companies there to
            escort their delegates. A blockade suspends a vote. Losing the town
            breaks the pledge.
          </p>
          <div className="townVotes">
            {c.seats.map((id, i) => {
              const [who, what, currency, cost] = promises[i],
                pledged = c.pledges[0].includes(id),
                rival = c.pledges[1].includes(id);
              return (
                <article key={id}>
                  <div>
                    {visit(id)}
                    <small>{flag(id)}</small>
                  </div>
                  <div>
                    <b>{who}</b>
                    <span>
                      {what} · {cost} {currency}
                    </span>
                  </div>
                  <button
                    className="secondary"
                    disabled={!promiseSeat(w, 0, id, false)}
                    onClick={() => edit((next) => promiseSeat(next, 0, id))}
                  >
                    {pledged
                      ? present.includes(id)
                        ? "Pledged"
                        : "Cut off"
                      : rival
                        ? "Backs Darius"
                        : w.map[id].owner === 0
                          ? "Pay for works"
                          : "Capture first"}
                  </button>
                </article>
              );
            })}
          </div>
          <button
            disabled={votes < 3 || !!c.ceremony}
            className="primary"
            onClick={() => edit((next) => proclaim(next, 0))}
          >
            Call the council · {votes}/3
          </button>
          <h2>Force surrender</h2>
          <p>
            Occupy both of Highcastle’s supply villages, then defeat Darius’s
            army in the field while you hold them. Reclaim either of your own
            villages to prevent the same fate.
          </p>
          {c.supply.map((list, s) => (
            <div className="royalRoad" key={s}>
              <b>{s ? "Highcastle" : "Ironhold"}</b>
              {list.map((id) => (
                <span key={id}>
                  {visit(id)} · {flag(id)}
                </span>
              ))}
            </div>
          ))}
          <h2>Take Highcastle</h2>
          <p>
            {siegeRight(w, 0)
              ? "Your siege engineer is ready."
              : "Control any iron mine or upgrade the Blacksmith to tier II to hire a siege engineer."}{" "}
            Break the gates, then beat the returning defenders. Each supply
            village you seize removes 95 gate strength and 5 percentage points
            of tower damage. Your own villages protect Ironhold the same way.
          </p>
        </div>
      </dialog>
    </>
  );
}
