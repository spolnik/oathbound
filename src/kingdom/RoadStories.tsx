import { ChevronRight, Coins, Anchor, Shield, MapPin } from "lucide-react";
import {
  chooseRoad,
  ferryFare,
  ferryStatus,
  ferryTimber,
  type Decision,
} from "./ironhold";
import { localService } from "./valleys";
import { activeId } from "./armies";
import { locationName, navigation, type World } from "./world";
import "./roadStories.css";
type Directions = { w: World; locate: (id: number) => void };

export function RoadStories({
  w,
  locate,
}: {
  w: World;
  locate: (id: number) => void;
}) {
  const o = w.opening,
    h = w.hall,
    c = w.road;
  if (!o || !h || !c) return null;
  const n = navigation(w, 0),
    deliver = c.seats[0];
  function route(id: number) {
    const plan = n.plan(id);
    return plan
      ? plan.days
        ? "Day " + (w.day + plan.days)
        : plan.cost
          ? plan.cost + " MP"
          : "Here"
      : "Scout";
  }
  const purse = o.purse === "escort" ? deliver : o.payroll;
  const mill = o.millChoice === "ferry" ? o.docks[0] : o.mill;
  return (
    <div className="roadStories">
      <h3>The three roads</h3>
      <button onClick={() => locate(h.rescueAt!)}>
        <Shield />
        <span>
          {o.shadow ? "The paymaster’s camp" : "The abbey prisoners"}
          <small>
            {h.rescued !== undefined
              ? "Knight recruited"
              : h.freed
                ? "Choose your Epic in the tavern"
                : o.shadow
                  ? "Free the Epic and seize the payroll"
                  : "Free an Epic or trail the escort"}
          </small>
        </span>
        <b>{route(h.rescueAt!)}</b>
      </button>
      <button onClick={() => locate(purse)}>
        <Coins />
        <span>
          The gold train
          <small>
            {!o.purse
              ? "Take 520 gold or earn a vote · Ends day 7"
              : o.purse === "escort"
                ? "Deliver to " + w.map[deliver].name + " by day 14"
                : o.purse === "seized"
                  ? "520 gold taken"
                  : o.purse === "lost"
                    ? "Darius received the gold"
                    : "The ferrymen sent outriders"}
          </small>
        </span>
        <b>{route(purse)}</b>
      </button>
      <button onClick={() => locate(mill)}>
        <Anchor />
        <span>
          The flooded mill
          <small>
            {!o.millChoice
              ? "Open a crossing or salvage timber"
              : o.millChoice === "ferry"
                ? ferryStatus(w, 0)
                : "Timber delivered to Ironhold"}
          </small>
        </span>
        <b>{route(mill)}</b>
      </button>
      {o.report && (
        <button onClick={() => locate(o.report!.at)}>
          <MapPin />
          <span>
            Outriders · Day {o.report.day}
            <small>Darius sighted near {locationName(w, o.report.at)}</small>
          </span>
          <ChevronRight />
        </button>
      )}
    </div>
  );
}
export function AtCrossroads({
  w,
  selected,
  locate,
  edit,
}: Directions & {
  selected: number;
  edit: (fn: (draft: World) => void) => void;
}) {
  const p = w.sides[0],
    o = w.opening,
    c = w.road,
    h = w.hall;
  if (!o || !c || !h) return null;
  const here = selected === p.position;
  function choose(action: Decision) {
    edit((next) => chooseRoad(next, action));
  }
  const jump = (at: number) => (
    <button className="link" onClick={() => locate(at)}>
      <MapPin size={14} />
      {w.map[at].name}
    </button>
  );
  if (
    selected === o.abbey &&
    !h.freed &&
    h.rescued === undefined &&
    !o.shadow &&
    w.day < 7 &&
    !w.map[o.camp].next &&
    w.map[o.camp].owner === null &&
    !w.map[o.abbey].next &&
    p.position !== o.camp
  )
    return (
      <div className="roadDecision">
        <h3>The abbey prisoners</h3>
        <p>
          Fight here to free an Epic now. Or send Rowan after the wagons. Four
          stronger guards protect the paymaster and his cargo.
        </p>
        <button
          className="secondary"
          onClick={() => {
            choose("trail");
            locate(o.camp);
          }}
        >
          Trail the escort · 180 gems + 12 ore
        </button>
      </div>
    );
  if (selected === o.camp && o.shadow && !h.freed && h.rescued === undefined)
    return (
      <div className="roadDecision">
        <h3>The paymaster’s camp</h3>
        <p>
          Defeat the escort for 180 gems, 12 ore and your choice of an Epic.
        </p>
      </div>
    );
  if (selected === o.payroll && !o.purse)
    return (
      <div className="roadDecision">
        <h3>The gold train · Day 7 deadline</h3>
        <p>
          “That seal is the king’s,” says the driver. “The wages belong to the
          ferrymen.” {here ? "" : "Capture the mine to choose."}
        </p>
        {here && (
          <>
            <button className="secondary" onClick={() => choose("seize")}>
              Break the seal · +520 gold
            </button>
            <button className="secondary" onClick={() => choose("escort")}>
              Escort the wages · Vote and scouts
            </button>
            <p>
              This company must reach {w.map[c.seats[0]].name} by day 14. If it
              fails, Darius gets the gold. On delivery, the ferrymen carry their
              own vote through blockades.
            </p>
          </>
        )}
      </div>
    );
  if (
    o.purse === "escort" &&
    ((here && ![o.mill, ...o.docks].includes(selected)) ||
      selected === c.seats[0])
  )
    return (
      <div className="roadDecision">
        <h3>Deliver the wages · By day 14</h3>
        <p>
          {activeId(p) === o.escort
            ? "Your company carries the gold."
            : "Switch to company " + (o.escort! + 1) + " to deliver."}{" "}
          Take and hold the ferrymen’s town.
        </p>
        {jump(c.seats[0])}
      </div>
    );
  if (selected === o.mill && !o.millChoice)
    return (
      <div className="roadDecision">
        <h3>The flooded mill</h3>
        <p>
          Rebuild the chain ferry. Both armies can cross on even days. Or
          dismantle the landing and put the oak toward stables.
        </p>
        {here ? (
          <>
            <button
              className="secondary"
              disabled={p.wood < ferryTimber}
              onClick={() => choose("repair")}
            >
              Repair ferry · {ferryTimber} wood
            </button>
            <button className="secondary" onClick={() => choose("lumber")}>
              Salvage oak · +4 wood
            </button>
          </>
        ) : (
          <p>Capture the sawmill to choose.</p>
        )}
      </div>
    );
  if (
    (o.millChoice === "ferry" || localService(w, "river")) &&
    (selected === o.mill || o.docks.includes(selected))
  )
    return (
      <div className="roadDecision">
        <h3>Chain ferry · {ferryFare} MP</h3>
        <p>
          {ferryStatus(w, 0)}. Choose the opposite landing to sail. Guards must
          still be defeated. Station a company here to close the route to your
          enemy.
        </p>
        {o.docks.map((id) => (
          <span key={id}>{jump(id)}</span>
        ))}
      </div>
    );
  return null;
}
