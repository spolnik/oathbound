import { useState } from "react";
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
export function WarNews({
  w,
  edit,
  locate,
}: {
  w: World;
  edit: (fn: (w: World) => void) => void;
  locate: (at: number) => void;
}) {
  const [open, show] = useState(false);
  const e = w.crises?.at(-1),
    live = activeCrisis(w);
  if (!e && !w.duels?.length) return null;
  const def = e && crises[e.kind],
    pending = live && !live.answers[0];
  const close = () => show(false);
  const jump = (at: number) => {
    close();
    locate(at);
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
        <span>{live ? def!.title : "War chronicle"}</span>
        <b>
          {pending ? "By day " + deadline(live) : live ? "Decided" : "View"}
        </b>
      </button>
      {open && (
        <Window title="War chronicle" close={close}>
          <div className="warNews">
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
