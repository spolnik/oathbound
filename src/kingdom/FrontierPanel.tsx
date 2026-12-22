import { dominionNeed } from "./dominion";
import { useMemo, useState } from "react";
import { Castle, Route, Swords, Flag } from "lucide-react";
import { names } from "../game";
import { activeId, armies, selectArmy } from "./armies";
import {
  frontierOffensive,
  frontierLeader,
  courtWins,
  keepCount,
  marches,
  winsAtDawn,
} from "./epic";
import { keepThreat, scoutReach } from "./exposure";
import { pact } from "./pacts";
import { navigation, type World } from "./world";

type Locate = (site: number, company?: number) => void;

export function frontierWatch(w: World) {
  const ours = keepCount(w, 0),
    theirs = keepCount(w, 1);
  const leader = frontierLeader(w);
  const dawns = w.marches?.leader === leader ? (w.marches?.dawns ?? 0) : 0;
  return { ours, theirs, leader, deadline: w.day + 3 - dawns };
}

// A preview uses each company's own budget, scouting and treaty restrictions.
// Never issue a march or switch the player's command while comparing routes.
export function frontierRoutes(w: World) {
  const keeps = w.marches?.sites;
  if (!keeps || w.pending || w.winner !== undefined) return;
  const { leader, deadline } = frontierWatch(w);
  const nav = navigation(w, 0);
  const scouts = scoutReach(w, 0, nav);
  const threats = new Map(
    keeps.flatMap((at) => {
      const threat = keepThreat(w, nav, scouts, at);
      return threat ? [[at, names[threat.a.team[0]]] as const] : [];
    }),
  );
  // During a change of strategy, offer a counterstroke alongside relief.
  // Never advise an irrelevant attack when our own victory is imminent.
  const shift = leader === undefined && frontierOffensive(w);
  const targets = [
    ...(leader ? [] : threats.keys()),
    ...(leader || shift
      ? keeps.filter((at) => w.map[at].owner === (leader ?? 1))
      : []),
  ];
  const routes = targets.length
    ? armies(w.sides[0])
        .flatMap((army) => {
          const current = army.id === activeId(w.sides[0]);
          const copy = current ? w : structuredClone(w);
          if (!current && !selectArmy(copy, 0, army.id)) return [];
          const chart = current ? nav : navigation(copy, 0);
          return targets.flatMap((at) => {
            const plan = chart.plan(at);
            const owner = w.map[at].owner;
            if (owner === null) return [];
            const attack = owner !== 0;
            if (attack && pact(w, 0, owner).status !== "War") return [];
            const lastDay = !attack
              ? w.day
              : shift
                ? w.marches!.campaignUntil!
                : deadline - 1;
            if (!plan?.steps.length || w.day + plan.days > lastDay) return [];
            return [
              { army, at, attack, arrival: w.day + plan.days, cost: plan.cost },
            ];
          });
        })
        .sort((a, b) => a.arrival - b.arrival || a.cost - b.cost)
    : [];
  const relief = routes.find((r) => !r.attack);
  const counter = routes.find((r) => r.attack);
  return {
    threats,
    fastest: relief ?? counter,
    alternative: relief && counter,
  };
}

function KeepOrders({ w, locate }: { w: World; locate: Locate }) {
  const report = useMemo(() => frontierRoutes(w), [w]);
  const { ours, theirs, leader, deadline } = frontierWatch(w);
  const shift = frontierOffensive(w);
  const treaty = pact(w, 0, leader || 1);
  const needed = keepCount(w, leader || 1) - 3;
  const rival =
    leader && leader >= 2 ? w.sides[leader].court!.name : "the rival";
  const protectedKeeps = w.marches!.sites.filter((id) => {
    const owner = w.map[id].owner;
    return owner !== null && owner !== 0 && pact(w, 0, owner).status !== "War";
  }).length;
  return (
    <>
      {shift && (
        <section className="frontierOrders">
          <Flag size={16} aria-hidden="true" />
          <div>
            <b>Two sieges repelled</b>
            <span>
              The rival now favours keeps through day {w.marches!.campaignUntil}
              . Keep a watch at home.
            </span>
          </div>
        </section>
      )}
      <p>
        {leader && leader >= 2 ? (
          <>
            Take{" "}
            <b>
              {needed} {needed === 1 ? "keep" : "keeps"}
            </b>{" "}
            from {rival} before dawn on day {deadline} to stop their victory.
          </>
        ) : leader === 1 ? (
          <>
            Take{" "}
            <b>
              {needed} rival {needed === 1 ? "keep" : "keeps"}
            </b>{" "}
            before dawn on day {deadline}. Leave them with at most three.
          </>
        ) : leader === 0 ? (
          <>
            Hold <b>at least four</b> until dawn on day {deadline}. The rival
            holds {theirs}.
          </>
        ) : w.marches!.dawns ? (
          <>
            {(w.marches!.leader ?? 0) > 0
              ? "Keep the rival below four until dawn to break their streak."
              : "Recover your fourth keep before dawn to save your streak."}{" "}
            You hold {ours}, rival {theirs}.
          </>
        ) : (
          <>
            {dominionNeed(w) &&
              "Open the Royal Dominion to begin your countdown. "}
            Hold four keeps for three consecutive dawns. Your rival holds{" "}
            {theirs} of six. Campaign victories still apply.
          </>
        )}
      </p>
      {w.sides.length > 2 && (
        <section className="marchCourts" aria-label="Independent courts">
          <b>Independent courts</b>
          <p>
            Each needs its capital, {courtWins} victories and four keeps for
            three dawns.
          </p>
          {w.sides.slice(2).map(
            (p, i) =>
              p.court &&
              !p.court.fallen && (
                <div
                  key={i}
                  style={{ borderLeft: "3px solid " + p.court.color }}
                >
                  <span>{p.court.name}</span>
                  <b>
                    {p.wins < courtWins ? p.wins + "/" + courtWins : p.wins}{" "}
                    wins · {keepCount(w, i + 2)}/4 keeps
                  </b>
                </div>
              ),
          )}
        </section>
      )}
      {protectedKeeps > 2 && (
        <p className="keepBlocked">
          {protectedKeeps} keeps are protected by treaties or neutral borders.
          Select a keep to review treaties, or pursue your campaign goal.
        </p>
      )}
      {[report?.fastest, report?.alternative].map(
        (route) =>
          route && (
            <button
              key={route.at}
              className="keepRoute"
              onClick={() => locate(route.at, route.army.id)}
            >
              <Route size={18} />
              <span>
                <strong>
                  Preview {route.attack ? "attack" : "defence"} ·{" "}
                  {w.map[route.at].name}
                </strong>
                {names[route.army.team[0]]} ·{" "}
                {route.arrival === w.day ? "Today" : "Day " + route.arrival} ·{" "}
                {route.cost} MP
              </span>
            </button>
          ),
      )}
      {!!leader && report && !report.fastest ? (
        <p className="keepBlocked">
          {treaty.status !== "War"
            ? treaty.status +
              " protects the rival keeps" +
              (treaty.expires ? " until day " + treaty.expires : "") +
              "."
            : "No known direct route in time. Select a keep to check the road for guards or unexplored ground."}
        </p>
      ) : null}
      <div>
        {w.marches!.sites.map((id, i) => {
          const v = w.map[id],
            owner = v.owner;
          const danger = report?.threats.get(id);
          const treaty = owner ? pact(w, 0, owner) : undefined;
          return (
            <button
              key={id}
              data-side={owner}
              data-danger={danger || undefined}
              onClick={() => locate(id)}
            >
              <strong>
                {danger ? <Swords size={13} /> : <Castle size={13} />} {v.name}
              </strong>
              <span>
                {marches[i][0]} ·{" "}
                {owner === null
                  ? "Free"
                  : owner === 0
                    ? "Yours"
                    : owner === 1
                      ? "Rival"
                      : w.sides[owner]?.court?.name}
              </span>
              {treaty && treaty.status !== "War" && (
                <span className="keepTreaty">
                  {treaty.status === "Truce"
                    ? treaty.expires
                      ? "Truce ends day " + treaty.expires
                      : "Truce"
                    : treaty.status === "Neutral"
                      ? "Neutral · Closed"
                      : "Allied · No claim"}
                </span>
              )}
              {danger && <span className="keepRisk">{danger} in reach</span>}
            </button>
          );
        })}
      </div>
      {report?.threats.size ? (
        <small className="scoutNote">
          Crossed swords mark a sighted rival within one estimated march.
        </small>
      ) : null}
    </>
  );
}

export function FrontierPanel({ w, locate }: { w: World; locate: Locate }) {
  const { ours, leader } = frontierWatch(w);
  const urgent = !!leader && winsAtDawn(w, leader);
  const shift = frontierOffensive(w);
  const [expanded, expand] = useState(leader !== undefined || shift);
  return (
    <details
      className="marchPanel"
      data-alert={urgent || undefined}
      data-leader={leader}
      data-offensive={shift || undefined}
      open={expanded}
      onToggle={(e) => expand(e.currentTarget.open)}
    >
      <summary
        onClick={(e) => {
          if (expanded) return;
          const title = e.currentTarget;
          requestAnimationFrame(() =>
            title.closest("details")?.scrollIntoView({ block: "center" }),
          );
        }}
      >
        {leader && leader >= 2 ? (
          urgent ? (
            "Stop " + w.sides[leader].court!.name + " by dawn"
          ) : (
            w.sides[leader].court!.name + " leads"
          )
        ) : urgent ? (
          "Stop rival by dawn"
        ) : leader === 1 ? (
          "Break their hold"
        ) : shift && leader === undefined ? (
          "Frontier offensive"
        ) : (
          <>Frontier · {ours > 4 ? ours + "/6" : ours + "/4"} keeps</>
        )}{" "}
        <span>
          {w.marches!.leader === 1 ? "Rival · " : ""}
          {w.marches!.dawns}/3 dawns
        </span>
      </summary>
      {expanded && <KeepOrders w={w} locate={locate} />}
    </details>
  );
}
