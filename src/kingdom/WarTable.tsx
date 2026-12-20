import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  Castle,
  Flag,
  Crown,
  MapPin,
  Eye,
  Clock3,
  Route,
  Warehouse,
  Wheat,
  Footprints,
  X,
  Compass,
  Swords,
  ChevronRight,
} from "lucide-react";
import { chapters, names } from "../game";
import { Face } from "../ui";
import { armies, activeId, left } from "./armies";
import { tiers } from "./town";
import { home, sites, production } from "./realms";
import { localYield, repairRoad } from "./supply";
import { type World, approach, sightings, observed, ready } from "./world";
import { nameOf } from "./diplomacy";
import {
  type Roads,
  positionOnChart,
  chartRoads,
  paintChart,
  regionLabels,
  regionOf,
} from "./chart";
import { delegates, escortAt, hearingAt } from "./crown";
import { ferryStatus } from "./ironhold";
import { hallIndex } from "./land";
import { halls } from "../modes";
import "./warTable.css";

const layers = ["Armies", "Supply", "Council"] as const;
type Layer = (typeof layers)[number];

export function WarTable({
  w,
  nav,
  ground,
  veil,
  selected,
  locate,
  lead,
  leave,
}: {
  w: World;
  nav: Roads;
  ground: HTMLCanvasElement;
  veil: HTMLCanvasElement;
  selected: number;
  locate: (id: number) => void;
  lead: (company: number) => void;
  leave: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    canvas = useRef<HTMLCanvasElement>(null);
  const [layer, choose] = useState<Layer>("Armies");
  const [target, inspect] = useState(selected);
  const [region, visit] = useState<string>();
  const [filter, search] = useState("");
  const b = nav.board,
    p = w.sides[0],
    road = w.road,
    votes = [delegates(w, 0), delegates(w, 1)];
  function voteLabel(id: number) {
    for (const s of [0, 1] as const) {
      if (!road?.pledges[s].includes(id)) continue;
      const owner = s ? "Darius" : "You";
      const hearing = hearingAt(w, id);
      if (hearing) return owner + " · Hearing until day " + hearing.until;
      const guard = escortAt(w, s, id);
      return (
        owner +
        " · " +
        (guard
          ? guard + " escort"
          : votes[s].includes(id)
            ? "Voting"
            : "Cut off")
      );
    }
    return kind(id);
  }
  const own = armies(p),
    reports = useMemo(() => sightings(w), [w]);
  const lines = useMemo(() => chartRoads(nav), [nav]);
  const regions = regionLabels(w.chapter, w.epic);
  const route = nav.plan(target);
  const advice = useMemo(() => approach(w, nav, target), [w, nav, target]);
  const repair = useMemo(
    () =>
      repairRoad(w, 0, target, nav.supply, new Set(nav.sites.keys()), (id) =>
        nav.areas.has(id),
      ),
    [nav, w, target],
  );
  const self = own.find((a) => a.position === target);
  const report = reports.find((r) => r.at === target);
  const known = nav.sites.get(target);
  const title = (at: number) => nav.sites.get(at)?.name ?? regionOf(b, at);
  const coord = (at: number) => {
    const { x, y } = positionOnChart(b, at);
    return { left: x * 100 + "%", top: y * 100 + "%" };
  };
  const point = (at: number) => {
    const { x, y } = positionOnChart(b, at);
    return x * 1050 + "," + y * 650;
  };
  const eta = (id: number) => {
    if (id === p.position) return "Here";
    if (own.some((a) => a.position === id)) return "Stationed";
    const trip = nav.plan(id);
    return !trip
      ? "No route"
      : trip.days
        ? "Day " + (w.day + trip.days)
        : "Today";
  };
  const links = Array.from(nav.sites);
  const stores = links
    .filter(([, v]) => v.owner === 0 && production[v.kind])
    .sort(
      ([i], [j]) =>
        Number(nav.supply.isolated.includes(j)) -
        Number(nav.supply.isolated.includes(i)),
    );
  const diplomatic = [
    ...(road ? [...road.seats, ...road.supply.flat()] : []),
    ...(w.mandate?.sites ?? []),
    ...(w.marches?.sites ?? []),
  ];
  const crossings = links.filter(([, v]) => v.kind === "P").map(([i]) => i);
  const kind = (id: number) => {
    const v = nav.sites.get(id);
    if (!v) return "Open country";
    if (w.mandate?.sites.includes(id)) return "Western seat";
    if (w.marches?.sites.includes(id)) return "Frontier keep";
    if (v.kind === "F") return halls[hallIndex(w.chapter, id, v)];
    if (road?.seats.includes(id)) return "Council seat";
    if (road?.supply.flat().includes(id)) return "Grain village";
    return sites[v.kind];
  };
  const canSee = (id: number) =>
    observed(w, 0, id) || home.includes(id) || diplomatic.includes(id);
  const tint = (id: number) => {
    const s = nav.sites.get(id)?.owner;
    return s === 0
      ? "friend"
      : !canSee(id) || s == null
        ? "free"
        : s === 1
          ? "rival"
          : "court";
  };
  const show = (at: number) => {
    inspect(at);
    ref.current?.querySelector(".chartOrders")?.scrollTo(0, 0);
  };
  const showRegion = (name: string) => {
    visit(name);
    search("");
    ref.current?.querySelector(".chartIndex")?.scrollTo(0, 0);
  };
  useLayoutEffect(() => {
    ref.current!.showModal();
    paintChart(canvas.current!, nav, ground, veil);
  }, [nav, ground, veil]);
  useEffect(() => {
    ref.current?.querySelector(".chartIndex")?.scrollTo(0, 0);
  }, [region, layer, filter]);
  const item = (id: number, caption?: string) => (
    <button
      key={id}
      onClick={() => show(id)}
      className="atlasEntry"
      aria-pressed={target === id}
    >
      <MapPin size={16} className={tint(id)} />
      <span>
        <b>{title(id)}</b>
        <small>{caption ?? kind(id)}</small>
      </span>
      <em>{eta(id)}</em>
    </button>
  );
  const pinIds =
    layer === "Council"
      ? [...(road?.seats ?? []), ...(road?.supply.flat() ?? [])]
      : layer === "Supply"
        ? stores.map(([id]) => id)
        : [
            ...crossings,
            ...(road?.seats ?? []),
            ...(w.mandate?.sites ?? []),
            ...(w.marches?.sites ?? []),
          ];
  const highlight = links.filter(([id]) => regionOf(b, id) === region);
  const searchFor = filter.toLowerCase().trim();
  const list = (region ? highlight : links).filter(([id, v]) =>
    (v.name + " " + kind(id) + " " + regionOf(b, id))
      .toLowerCase()
      .includes(searchFor),
  );
  const status =
    known && known.owner === 0 && production[known.kind]
      ? nav.supply.isolated.includes(target)
        ? "Cut off · " + localYield(known.kind) + " daily"
        : "Supplied · " + production[known.kind] + " daily"
      : undefined;
  return (
    <dialog
      ref={ref}
      className="warChart"
      aria-label="War table"
      onClose={leave}
    >
      <div className="chartHeading">
        <div>
          <small>
            {chapters[w.chapter]} · Day {w.day}
          </small>
          <h2>War table</h2>
        </div>
        <div role="group" aria-label="Map layers">
          {layers.map((l, i) => {
            const Icon = [Flag, Warehouse, Crown][i];
            if (!road && i === 2) return null;
            return (
              <button
                key={l}
                aria-pressed={!region && !filter && layer === l}
                onClick={() => {
                  choose(l);
                  visit(undefined);
                  search("");
                }}
              >
                <Icon size={16} />
                {l}
              </button>
            );
          })}
        </div>
        <button
          aria-label="Close war table"
          onClick={() => ref.current?.close()}
        >
          <X />
        </button>
      </div>
      <div className="chartBody">
        <div className="chartField">
          <div className="chartFrame">
            <canvas width={1680} height={1040} ref={canvas} />
            <svg
              className="chartRoutes"
              viewBox="0 0 1050 650"
              aria-hidden="true"
            >
              {layer === "Supply" &&
                Array.from(lines, ([z, path]) => (
                  <polyline key={z} points={path} />
                ))}
              {repair && layer === "Supply" && (
                <polyline
                  className="repairCourse"
                  points={repair.route.map(point).join(" ")}
                />
              )}
              {route?.steps.length ? (
                <polyline
                  className="travelCourse"
                  points={[p.position, ...route.steps].map(point).join(" ")}
                />
              ) : null}
              {route?.ends.map((id, i) => {
                const a = positionOnChart(b, id);
                return (
                  <circle
                    key={i}
                    cx={a.x * 1050}
                    cy={a.y * 650}
                    r={5}
                    fill="#ffdb83"
                  />
                );
              })}
            </svg>
            {links.map(
              ([id, v]) =>
                v.kind !== "C" && (
                  <button
                    key={id}
                    className={"chartDot " + tint(id)}
                    style={coord(id)}
                    tabIndex={-1}
                    title={v.name + " · " + kind(id)}
                    aria-label={"Survey " + v.name}
                    onClick={() => show(id)}
                  />
                ),
            )}
            {regions.map(({ left, top, name }) => (
              <button
                key={name}
                className="chartRegion"
                aria-pressed={name === region}
                style={{ left: left + "%", top: top + "%" }}
                onClick={() => showRegion(name)}
              >
                {name}
              </button>
            ))}
            {[...new Set([...pinIds, ...home])].map((id) => {
              if (!nav.sites.has(id)) return null;
              const Icon = home.includes(id)
                ? Castle
                : layer === "Supply"
                  ? Warehouse
                  : crossings.includes(id)
                    ? Swords
                    : w.marches?.sites.includes(id)
                      ? Castle
                      : w.mandate?.sites.includes(id) ||
                          road?.seats.includes(id)
                        ? Crown
                        : Wheat;
              return (
                <button
                  key={id}
                  style={coord(id)}
                  className={
                    "atlasPin " +
                    (home.includes(id) ? "keep " : "") +
                    (layer === "Supply" && nav.supply.isolated.includes(id)
                      ? "cut"
                      : tint(id))
                  }
                  title={title(id)}
                  aria-label={"Inspect " + title(id)}
                  onClick={() => show(id)}
                >
                  <Icon />
                </button>
              );
            })}
            {reports.map((r) => (
              <button
                key={r.side + "-" + r.company}
                className={"atlasPin scoutPin " + (r.live ? "rival" : "past")}
                style={coord(r.at)}
                title={names[r.captain]}
                aria-label={"Report on " + names[r.captain]}
                onClick={() => show(r.at)}
              >
                {r.live ? <Flag /> : <Clock3 />}
              </button>
            ))}
            {own.map((a) => (
              <button
                key={a.id}
                className="atlasPin scoutPin friend"
                style={coord(a.position)}
                aria-label={"Inspect company " + tiers[a.id + 1]}
                onClick={() => show(a.position)}
              >
                {tiers[a.id + 1]}
              </button>
            ))}
            <i className="chartSelection" style={coord(target)} />
          </div>
          <div className="chartLegend">
            <span>
              <Flag size={14} className="friend" /> Yours
            </span>
            <span>
              <Flag size={14} className="rival" /> Rival
            </span>
            <span>
              <Clock3 size={14} /> Last seen
            </span>
            {layer === "Supply" ? (
              <span>
                <Route size={14} className="friend" /> Supply road
              </span>
            ) : (
              <span>
                <Crown size={14} /> {road ? "Council" : "Capital"}
              </span>
            )}
            <span>
              <Footprints size={14} /> Day’s end
            </span>
          </div>
        </div>
        <div className="chartOrders">
          <div className="chartFocus">
            <small>
              {regionOf(b, target)} · {self ? "Your company" : kind(target)}
            </small>
            <h3>
              {known?.name ?? (report ? names[report.captain] : "Open country")}
            </h3>
            {status && <p>{status}</p>}
            {repair && (
              <button className="repairLink" onClick={() => show(repair.at)}>
                <Route size={16} />{" "}
                {observed(w, 0, repair.at) ? repair.reason : "Scout the road"} ·{" "}
                {title(repair.at)} <ChevronRight size={14} />
              </button>
            )}
            {status && !repair && nav.supply.isolated.includes(target) && (
              <p>
                Scout the missing stretch of road between this estate and the
                capital.
              </p>
            )}
            {report && (
              <p>
                {names[report.captain]} ·{" "}
                {report.live ? "In sight" : "Last seen on day " + report.day}
              </p>
            )}
            <p>
              {target === p.position
                ? left(p) + " MP remaining"
                : route
                  ? route.cost +
                    " MP · " +
                    (route.days
                      ? "Arrival day " + (w.day + route.days)
                      : "Reachable today")
                  : advice
                    ? advice.kind === "guard"
                      ? "Blocked by " + title(advice.at)
                      : advice.kind === "advance"
                        ? "Advance via " + title(advice.at)
                        : advice.kind === "border"
                          ? "Treaty at " + title(advice.at)
                          : "Scout toward " + title(target)
                    : target === home[1] && !ready(w, 0)
                      ? "Siege preparations incomplete"
                      : self
                        ? "Stationed here"
                        : "No known road"}
            </p>
            <div>
              <button className="primary" onClick={() => locate(target)}>
                <Compass size={15} /> Show on map
              </button>
              {advice && advice.at !== target && !repair && (
                <button className="link" onClick={() => show(advice.at)}>
                  {advice.kind === "scout"
                    ? "Preview scouting route"
                    : advice.kind === "guard"
                      ? "Inspect blocker"
                      : "Inspect approach"}{" "}
                  <ChevronRight size={14} />
                </button>
              )}
            </div>
          </div>
          <input
            aria-label="Find known sites"
            placeholder={
              region ? "Search " + region : "Find a site or dungeon…"
            }
            type="search"
            value={filter}
            onChange={(e) => search(e.target.value)}
          />
          <div className="chartIndex">
            {region || filter ? (
              <>
                <h3>
                  {region ?? "Known sites"} · {list.length}{" "}
                  <button
                    aria-label="Clear search and region"
                    onClick={() => {
                      visit(undefined);
                      search("");
                    }}
                  >
                    <X size={15} />
                  </button>
                </h3>
                {list.map(([id]) => item(id))}
                {!list.length && (
                  <p>
                    No known sites match. Explore this region to add it to your
                    chart.
                  </p>
                )}
              </>
            ) : layer === "Armies" ? (
              <>
                <h3>Field command</h3>
                {own.map((a) => (
                  <button
                    key={a.id}
                    className="atlasEntry"
                    onClick={() => lead(a.id)}
                    aria-label={"Command " + names[a.team[0]]}
                    aria-pressed={a.id === activeId(p)}
                  >
                    <Face id={a.team[0]} />
                    <span>
                      <b>
                        {tiers[a.id + 1]} · {names[a.team[0]]}
                      </b>
                      <small>{regionOf(b, a.position)}</small>
                    </span>
                    <em>{left(a)} MP</em>
                  </button>
                ))}
                <h3>Scouts · Last 7 days</h3>
                {!reports.length && (
                  <p>
                    No recent sightings. Scouts report from your companies and
                    estates.
                  </p>
                )}
                {reports.map((r) => (
                  <button
                    key={r.side + "-" + r.company}
                    className="atlasEntry"
                    onClick={() => show(r.at)}
                  >
                    {r.live ? (
                      <Eye size={16} className="rival" />
                    ) : (
                      <Clock3 size={16} />
                    )}
                    <span>
                      <b>
                        {names[r.captain]} · {nameOf(w, r.side)}
                      </b>
                      <small>
                        {title(r.at)}
                        {r.departed ? " · Lost contact" : ""}
                      </small>
                    </span>
                    <em>
                      {r.live
                        ? "In sight"
                        : r.day === w.day
                          ? "Earlier today"
                          : w.day - r.day + "d ago"}
                    </em>
                  </button>
                ))}
                {w.mandate && (
                  <section>
                    <h3>Western seats</h3>
                    {w.mandate.sites.map((id) => item(id, regionOf(b, id)))}
                  </section>
                )}
                {w.marches && (
                  <>
                    <h3>Frontier keeps · {w.marches.dawns}/3 dawns</h3>
                    {w.marches.sites.map((id) => item(id, regionOf(b, id)))}
                  </>
                )}
                <h3>Crossings</h3>
                {!crossings.length && !ferryStatus(w, 0) && (
                  <p>Scout the riverbanks to chart a crossing.</p>
                )}
                {crossings.map((i) =>
                  item(i, nav.areas.has(i) ? "Guarded bridge" : "Open bridge"),
                )}
                {w.opening?.millChoice === "ferry" &&
                  item(w.opening.docks[0], ferryStatus(w, 0))}
              </>
            ) : layer === "Supply" ? (
              <>
                <h3>Estates · {nav.supply.isolated.length} cut off</h3>
                {!stores.length && (
                  <p>Capture a village or mine to start shipping supplies.</p>
                )}
                {stores.map(([id]) =>
                  item(
                    id,
                    nav.supply.isolated.includes(id)
                      ? "Cut off · " + localYield(w.map[id].kind)
                      : nav.supply.relays.has(id)
                        ? "Mounted relay"
                        : "Supplied",
                  ),
                )}
              </>
            ) : (
              <>
                <h3>Council towns</h3>
                {road?.seats.map((id) => item(id, voteLabel(id)))}
                <h3>Grain roads</h3>
                {road?.supply.flat().map((id) => item(id, regionOf(b, id)))}
              </>
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
}
