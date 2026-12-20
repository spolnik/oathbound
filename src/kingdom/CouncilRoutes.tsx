import { useState, useMemo } from "react";
import { ChevronsRight, Route } from "lucide-react";
import { names } from "../game";
import { Face } from "../ui";
import { armies, companyAt, left, selectArmy } from "./armies";
import { navigation, roadblock, type World } from "./world";
import { delegates, carryingVote } from "./crown";
import { fastestInterception } from "./interception";
import { breakout } from "./relief";

type Focus = (site: number, company: number) => void;

// Compute with the same fog, supply relays and remaining budget as a
// normal click on the map. Opening the planner never switches commands.
export function compareRoutes(w: World, at: number) {
  const c = w.road;
  if (
    !c ||
    w.pending ||
    w.winner !== undefined ||
    (!c.seats.includes(at) && !c.supply.flat().includes(at))
  )
    return [];
  const occupied = companyAt(w.sides[0], at);
  const dawn = c.seats.includes(at)
    ? c.ceremony?.dawn
    : c.supply[1].includes(at)
      ? breakout(w)
      : undefined;
  return armies(w.sides[0])
    .flatMap((a) => {
      if (occupied && occupied.id !== a.id) return [];
      const copy = structuredClone(w);
      if (!selectArmy(copy, 0, a.id)) return [];
      const nav = navigation(copy, 0);
      const plan = nav.plan(at);
      const stop = plan ? undefined : roadblock(copy, nav, at);
      const arrival = occupied ? w.day : plan ? w.day + plan.days : undefined;
      const late =
        arrival !== undefined &&
        dawn !== undefined &&
        (c.seats.includes(at) ? arrival >= dawn : arrival > dawn);
      const task = occupied
        ? "Stationed"
        : stop !== undefined
          ? "First clear " + (nav.sites.get(stop)?.name ?? "the road guard")
          : !plan
            ? "Scout the road"
            : plan.days
              ? "Day " + arrival
              : "Today · " + plan.cost + " MP";
      const warning =
        !occupied && carryingVote(copy, 0)
          ? "Carries a vote"
          : late
            ? c.seats.includes(at)
              ? "After coronation"
              : "After breakout"
            : "";
      return [{ army: a, stop, arrival, task, warning }];
    })
    .sort((a, b) => (a.arrival ?? Infinity) - (b.arrival ?? Infinity));
}
function Routes({ w, focus }: { w: World; focus: Focus }) {
  const c = w.road!,
    foes = delegates(w, 1);
  const priority =
    c.ceremony?.side === 1
      ? foes
      : c.supply[0].some((at) => w.map[at].owner === 1)
        ? c.supply[0]
        : c.supply[1].some((at) => w.map[at].owner === 0)
          ? c.supply[1]
          : foes;
  const [at, pick] = useState(
    () =>
      priority.find((id) => !companyAt(w.sides[0], id)) ??
      priority[0] ??
      c.seats[0],
  );
  const rows = useMemo(() => compareRoutes(w, at), [w, at]);
  return (
    <div className="councilRoutes">
      <select
        value={at}
        aria-label="Compare routes to"
        onChange={(event) => pick(Number(event.target.value))}
      >
        {[c.seats, ...c.supply].map((ids, index) => {
          const title = ["Council", "Ironhold grain", "Highcastle grain"][
            index
          ];
          return (
            <optgroup key={title} label={title}>
              {ids.map((id) => (
                <option key={id} value={id}>
                  {title} · {w.map[id].name}
                  {foes.includes(id) ? " · Backs Darius" : ""}
                </option>
              ))}
            </optgroup>
          );
        })}
      </select>
      {rows.map(({ army: a, stop, task, warning }) => (
        <button key={a.id} onClick={() => focus(stop ?? at, a.id)}>
          <Face id={a.team[0]} />
          <span>
            {names[a.team[0]]}
            <em>
              Company {["I", "II", "III"][a.id]} · {left(a)} MP
            </em>
          </span>
          <span>
            {task}
            {warning && <em>{warning}</em>}
          </span>
          <ChevronsRight size={16} />
        </button>
      ))}
      <p>
        Select a company to inspect its route on the map. No MP spent. An army
        can hold each village while the others intercept relief.
      </p>
    </div>
  );
}
export function CouncilRoutes({ w, focus }: { w: World; focus: Focus }) {
  const [expanded, toggle] = useState(false);
  const route = useMemo(() => fastestInterception(w), [w]);
  const leader =
    route && armies(w.sides[0]).find((a) => a.id === route.company);
  return (
    <>
      {route && leader && (
        <button
          className="counterMarch"
          onClick={() => focus(route.step, route.company)}
        >
          <Face id={leader.team[0]} />
          <span>
            <b>Contest {w.map[route.at].name}</b>
            <span>
              {names[leader.team[0]]} ·{" "}
              {route.arrival === w.day ? "Today" : "Day " + route.arrival} ·{" "}
              {route.cost} MP
            </span>
            {route.step !== route.at && (
              <span>
                First obstacle · {w.map[route.step]?.name ?? "Road guard"}.
                Check the route again after clearing it.
              </span>
            )}
            {route.risk && <em>{route.risk}</em>}
            <small>Inspect route · No MP spent</small>
          </span>
          <ChevronsRight size={16} />
        </button>
      )}
      <button
        className="checkRoutes"
        aria-expanded={expanded}
        onClick={() => toggle(!expanded)}
      >
        <Route size={16} />
        {expanded ? "Hide routes" : "Compare company routes"}
      </button>
      {expanded && <Routes w={w} focus={focus} />}
    </>
  );
}
