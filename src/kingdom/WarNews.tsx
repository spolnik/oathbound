import { production, sites } from "./realms";
import { tiers } from "./town";
import { lostEstates, reclaimPlans } from "./reclaim";
import { useEffect, useMemo, useState } from "react";
import { Crown, MapPin, ScrollText, Swords } from "lucide-react";
import { Window } from "./RenownPanel";
import { locationName, type World } from "./world";
import {
  crises,
  canSaveByDecision,
  activeCrisis,
  deadline,
  respond,
  crisisLevel,
  costReason,
  crisisOrders,
  estateChange,
  type Crisis,
} from "./crises";
import { rematchOrders, type Duel } from "./feuds";
import { illustration } from "../art";
import { Face } from "../ui";
import { names, gearName, knightLevel } from "../game";
import { effects } from "../status";
import "./warNews.css";

function account(e: Crisis, s: 0 | 1) {
  const a = e.answers[s];
  if (!a) return s ? "Watching the roads" : "Undecided";
  return (
    names[a.captain] +
    " · " +
    crises[e.kind].choices[a.choice][0] +
    (a.won === true ? " · Won" : a.won === false ? " · Defeated" : "") +
    (a.raid ? " · " + a.raid + " gold raided" : "")
  );
}
export function Reckoning({ w, d }: { w: World; d: Duel }) {
  const [us, them] = d.captains,
    save = w.sides[1].save;
  const order = rematchOrders(w, us, them)[0];
  const pieces = save.gear.filter((g) => g.owner === them);
  return (
    <article className="rivalry">
      <Face id={them} />
      <div>
        <strong>
          {names[them]} · Lv {knightLevel(save, them)} vs {names[us]}
        </strong>
        <p>
          Day {d.day} · {locationName(w, d.at)} · {names[d.captains[d.victor]]}{" "}
          took{" "}
          {d.spoils.length
            ? d.spoils.map((g) => g.name).join(", ")
            : "no spoils"}
          .
        </p>
        {pieces.length > 0 && (
          <p>
            Equipped by {names[them]} ·{" "}
            {pieces.map((g) => gearName(g) + " ★" + g.tier).join(", ")}
          </p>
        )}
        {order && (
          <b>
            {names[order.unit!]} seeks revenge ·{" "}
            {order.effects.map((k) => effects[k][0]).join(" + ")} for two turns
            when these captains lead again.
          </b>
        )}
      </div>
    </article>
  );
}
type Locate = (at: number, company?: number) => void;

function LostLands({ w, jump }: { w: World; jump: Locate }) {
  const plans = useMemo(() => reclaimPlans(w), [w]);
  type Inspect = NonNullable<
    (typeof plans)[number]["routes"][number]["inspect"]
  >;
  const [leads, setLeads] = useState(new Map<Inspect, ReturnType<Inspect>>());
  useEffect(() => {
    // A long war may have dozens of closed roads. Keep the dialog responsive.
    const queue = plans.flatMap((p) =>
      p.routes.flatMap((r) => r.inspect ?? []),
    );
    let frame = 0;
    function next() {
      const inspect = queue.shift();
      if (!inspect) return;
      const lead = inspect();
      if (lead) setLeads((previous) => new Map(previous).set(inspect, lead));
      if (queue.length) frame = requestAnimationFrame(next);
    }
    if (queue.length) frame = requestAnimationFrame(next);
    return () => cancelAnimationFrame(frame);
  }, [plans]);
  return (
    <div className="lostLands">
      <small>War chronicle · Day {w.day}</small>
      <h2>Lost estates</h2>
      <p>
        Choose a captain to preview the road. No movement spent. Yields show
        base daily income with an open supply line.
      </p>
      {plans.map(({ at, day, routes }) => {
        const { name, kind } = w.map[at];
        const tile = (
          { V: 1, W: 2, G: 3, S: 4, O: 5, T: 6 } as Record<string, number>
        )[kind];
        return (
          <article key={at}>
            <div className="estateTitle">
              <i
                aria-hidden
                style={{
                  backgroundImage:
                    "url(/atlas/" +
                    (kind === "T" ? "keeps" : "buildings") +
                    ".webp)",
                  backgroundPosition:
                    (tile % 3) * 50 + "% " + Math.floor(tile / 3) * 50 + "%",
                }}
              />
              <div>
                <small>
                  {sites[kind]} · Lost day {day}
                </small>
                <h3>{name}</h3>
                <strong>{production[kind]}</strong>
              </div>
            </div>
            <div className="estateRoads">
              {routes.map(
                ({ id, captain, cost, days, fit, budget, inspect }) => {
                  const step = inspect && leads.get(inspect);
                  return (
                    <button key={id} onClick={() => jump(at, id)}>
                      <Face id={captain} save={w.sides[0].save} />
                      <span>
                        <b>
                          {tiers[id + 1]} · {names[captain]}
                        </b>
                        <em>
                          {budget} MP left{fit > w.day && " · Fit day " + fit}
                        </em>
                      </span>
                      <span data-today={days === 0}>
                        <b>
                          {step?.label ??
                            (days === undefined
                              ? "No direct route"
                              : days === 0
                                ? "Today"
                                : "Day " + (w.day + days))}
                        </b>
                        <em>
                          {step?.days !== undefined
                            ? step.cost +
                              " MP · " +
                              (step.days
                                ? "Day " + (w.day + step.days)
                                : "Today")
                            : cost !== undefined
                              ? cost + " MP · Preview"
                              : "Show on map"}
                        </em>
                      </span>
                    </button>
                  );
                },
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}

export function WarNews({
  w,
  edit,
  locate,
}: {
  w: World;
  edit: (fn: (w: World) => void) => void;
  locate: Locate;
}) {
  const [open, show] = useState(false);
  const e = w.crises?.at(-1),
    live = activeCrisis(w);
  const losses = lostEstates(w).length;
  if (!losses && (!w.renown || (!e && !w.duels?.length))) return null;
  const def = e && crises[e.kind],
    pending = live && !live.answers[0];
  const close = () => show(false);
  const jump: Locate = (at, company) => {
    close();
    locate(at, company);
    if (company !== undefined)
      requestAnimationFrame(() =>
        document
          .querySelector(".warOrders .destination")
          ?.scrollIntoView({ block: "nearest" }),
      );
  };
  const orders = crisisOrders(w, 0, true);
  return (
    <>
      <button
        className="newsRibbon"
        data-urgent={!!pending}
        onClick={() => show(true)}
      >
        <ScrollText size={17} />
        <span>
          {live ? def!.title : "War chronicle"}
          {losses > 0 && (
            <strong>
              {" "}
              · {losses} lost {losses === 1 ? "estate" : "estates"}
            </strong>
          )}
        </span>
        <b>
          {pending ? "By day " + deadline(live) : live ? "Decided" : "View"}
        </b>
      </button>
      {open && (
        <Window title="War chronicle" close={close}>
          <div className="warNews">
            {losses > 0 && !pending && <LostLands w={w} jump={jump} />}
            {e && def && (
              <section>
                <div className="newsArt">
                  <div style={illustration(def.foes[0])} />
                </div>
                <div className="newsText">
                  <small>
                    {live
                      ? "Royal dispatch · Decide by day " + deadline(e)
                      : "Royal dispatch · Closed"}
                  </small>
                  <h2>{def.title}</h2>
                  <button onClick={() => jump(e.at)}>
                    <MapPin size={14} />
                    {w.map[e.at].name} · Show on map
                  </button>
                  <p>{def.story}</p>
                  <div className="newsHost">
                    {def.foes.map((id, i) => (
                      <Face key={i} id={id} />
                    ))}{" "}
                    Lv {crisisLevel(w, e)}
                  </div>
                  <p>
                    Rival · {account(e, 1)}
                    {live && !live.answers[1]
                      ? " · Acts on day " + (e.day + 2 + (e.at % 3))
                      : ""}
                  </p>
                  {pending ? (
                    <div className="newsChoices">
                      {def.choices.map(([title, text], i) => {
                        const why = costReason(w, 0, i);
                        return (
                          <button
                            key={title}
                            disabled={!!why}
                            onClick={() => {
                              edit((next) => respond(next, 0, i));
                              if (!i) close();
                            }}
                          >
                            <strong>
                              {i === 0 ? (
                                <Swords size={16} />
                              ) : (
                                <Crown size={16} />
                              )}
                              {title}
                              {!i && " · 125 MP"}
                            </strong>
                            {text}
                            {why && <em>{why}</em>}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <strong>
                      {e.answers[0] ? account(e, 0) : "No intervention"}
                    </strong>
                  )}
                  <p>
                    {orders.length > 0 && (
                      <b>
                        {orders[0].effects
                          .map((k) => effects[k][0])
                          .join(" + ")}{" "}
                        · First two turns of battles through day {e.day + 11}
                        .{" "}
                      </b>
                    )}
                    {live
                      ? (canSaveByDecision(e)
                          ? `Win the battle or choose “${def.choices[2][0]}” to save this estate. `
                          : "Only a battle victory saves this estate. ") +
                        "The holder gains 45 gold daily if saved or loses 20 if it falls."
                      : "Outcome · " + estateChange(w, e.at)?.name}
                  </p>
                  {pending && (
                    <small>
                      Dispatch from anywhere. First victory wins 150 reputation,
                      180 gold, 100 gems and gear. Battle effects last through
                      day {e.day + 11}.
                    </small>
                  )}
                </div>
              </section>
            )}
            {losses > 0 && pending && <LostLands w={w} jump={jump} />}
            {!!w.duels?.length && (
              <div className="warHistory">
                <h3>Blood debts</h3>
                {[...w.duels].reverse().map((d, i) => (
                  <Reckoning key={i} d={d} w={w} />
                ))}
              </div>
            )}
            {!!w.crises && w.crises.length > 1 && (
              <div className="warHistory">
                <h3>Earlier dispatches</h3>
                {w.crises
                  .slice(0, -1)
                  .reverse()
                  .map((a) => (
                    <button key={a.day} onClick={() => jump(a.at)}>
                      Day {a.day} · {crises[a.kind].title} · {w.map[a.at].name}
                      <br />
                      {a.answers[0] ? account(a, 0) : "No intervention"} · Rival
                      · {account(a, 1)}
                    </button>
                  ))}
              </div>
            )}
          </div>
        </Window>
      )}
    </>
  );
}
