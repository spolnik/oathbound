import { wonderCut } from "./wonders";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  Eye,
  EyeOff,
  Unlink,
  Flame,
  Hammer,
  Tent,
  ArrowLeft,
  LayoutGrid,
  Snowflake,
  Castle,
  Focus,
  Compass,
  Minus,
  Plus,
  RotateCcw,
  RotateCw,
  Shield,
  Flag,
  Gift,
  Swords,
  Map,
} from "lucide-react";
import type { CargoSnapshot } from "./valleyTraffic";
import { openPass, switchDay } from "./winter";
import { Skies } from "./LivingMap";
import { Wagon } from "./Wagon";
import { iceFare, thawDay, crossing } from "./iceRoads";
import { repairRoad } from "./supply";
import { home, sites } from "./realms";
import { left, allowance } from "./armies";
import { navigation, locationName, observed } from "./world";
import { pickDestination, type MapProps } from "./Atlas";
import { coordinate, homeSetback, valleyGround } from "./valleyGround";
import type { valleyScene, valleySurface, Vista } from "./valleyScene";
import { InterceptionRisk } from "./InterceptionRisk";
import { marchRisk, scoutReach } from "./exposure";
import { names } from "../game";
import "./valleyMap.css";

import { ValleyGuide } from "./ValleyGuide";
import { heightOf } from "./valleySites";
import { CityPins } from "./CityOrders";
import { openPlan, type CityPlan, type PlanChange } from "./cityPlan";
import { tierNames, keepTier } from "./town";
export function ValleyMap(
  props: MapProps & {
    shelved?: boolean;
    planning?: CityPlan;
    changePlan: PlanChange;
    preview: (id: number) => void;
    readVenue: (index: number) => void;
  },
) {
  const [guide, showGuide] = useState(false);
  const [labels, setLabels] = useState(true);
  const {
    w,
    selected,
    planning,
    changePlan,
    select,
    order,
    journey,
    recenter,
    switchMap,
    town,
    lead,
    review,
  } = props;
  const p = w.sides[0],
    at = p.position;
  const nav = useMemo(() => navigation(w, 0), [w]),
    b = nav.board;
  const v = useMemo(() => valleyGround(w, nav), [nav, w]);
  const path = useMemo(() => nav.plan(selected), [nav, selected]);
  const reach = useMemo(() => scoutReach(w, 0, nav), [w, nav]);
  const risk = marchRisk(w, nav, reach, path);
  const opponent = reach.find((r) => r.a.position === selected)?.report;
  const watch =
    !journey &&
    !review &&
    !planning &&
    (selected === at || !!path?.today.length)
      ? risk
      : undefined;
  const lastCargo = useRef<CargoSnapshot | undefined>(undefined);
  const [playing, play] = useState(
    () =>
      !matchMedia("(prefers-reduced-motion: reduce)").matches &&
      localStorage.getItem("oathbound-map-motion") !== "off",
  );
  const canvas = useRef<HTMLCanvasElement>(null),
    surface = useRef<ReturnType<typeof valleySurface> | null>(null),
    engine = useRef<ReturnType<typeof valleyScene> | null>(null);
  const origin = coordinate(b, at);
  const view = useRef<Vista>({
    x: origin.x,
    z: origin.z - (at === home[0] ? homeSetback : 0),
    zoom: window.innerWidth < 650 ? (at === home[0] ? 19 : 17) : 24,
    yaw: 0.21,
  });
  const [ready, setReady] = useState(false),
    [warning, warn] = useState("");
  const latest = useRef(props);
  function pick(id: number) {
    pickDestination(latest.current, nav, id, warn);
  }
  useLayoutEffect(() => {
    latest.current = props;
  });
  useEffect(() => {
    let live = true;
    const el = canvas.current!;
    delete el.dataset.valley;
    delete el.dataset.city;
    function fallback() {
      if (live) {
        live = false;
        latest.current.switchMap();
      }
    }
    import("./valleyScene")
      .then(({ valleyScene, valleySurface }) => {
        if (!live) return;
        surface.current ??= valleySurface(el);
        engine.current = valleyScene(
          surface.current,
          w,
          nav,
          v,
          view.current,
          () => latest.current.arrive(),
          pick,
          fallback,
          lastCargo.current,
          (id) => {
            if (latest.current.planning)
              latest.current.changePlan({ id, close: true });
          },
        );
        lastCargo.current = { day: w.day, caravans: v.caravans };
        engine.current.route(
          latest.current.selected,
          nav.plan(latest.current.selected),
        );
        engine.current.manage(latest.current.planning);
        if (latest.current.journey)
          engine.current.march(latest.current.journey);
        setReady(true);
      })
      .catch(fallback);
    return () => {
      live = false;
      engine.current?.dispose();
      engine.current = null;
    };
  }, [w, nav, v]);
  useEffect(
    () => () => {
      surface.current?.dispose();
      surface.current = null;
    },
    [],
  );
  useEffect(() => {
    engine.current?.manage(planning);
    if (!journey && !planning) engine.current?.route(selected, path);
  }, [path, selected, journey, planning]);
  useEffect(() => {
    if (journey) {
      warn("");
      engine.current?.march(journey);
    }
  }, [journey]);
  useEffect(() => {
    if (recenter) {
      const id = latest.current.selected;
      Object.assign(view.current, coordinate(b, id));
      engine.current?.focus(id);
    }
  }, [recenter]);
  function focus(id: number, close = false) {
    if (journey) return;
    warn("");
    // A guide preview must not cancel an active multi-day itinerary.
    if (close) props.preview(id);
    else select(id);
    engine.current?.focus(id, close);
  }
  const onSite = nav.sites.get(selected);
  const here = v.places.get(selected);
  const obstruction = useMemo(() => {
    if (here?.estate?.supply !== "cut") return;
    const block = repairRoad(
      w,
      0,
      selected,
      nav.supply,
      new Set(v.sights),
      (id) => nav.areas.has(id),
    );
    if (block && block.at !== selected && observed(w, 0, block.at))
      return block;
  }, [here, w, selected, nav, v]);
  const supply = v.caravans.find((c) => !c.side);
  const caravan = v.caravans.find((c) => c.position === selected);
  const icy = path?.steps.some((id, i) =>
    crossing(nav.ice, path.steps[i - 1] ?? at, id),
  );
  const iceTip =
    "Ice crossing · " + iceFare + " MP · Thaw day " + thawDay(w.day);
  const banks = nav.ice.flatMap((c) => [c.west, c.east]);
  const name = caravan
    ? caravan.side
      ? "Rival caravan"
      : "Supply caravan · " + caravan.days + "d to home"
    : icy
      ? "Ice crossing · Thaw day " + thawDay(w.day)
      : v.chests.includes(selected)
        ? "Treasure chest"
        : onSite
          ? (here?.venueTitle ?? here?.title ?? sites[onSite.kind])
          : locationName(w, selected);
  return (
    <div
      className="atlas worldMap valleyMap"
      style={props.shelved ? { display: "none" } : undefined}
      data-planning={planning ? "true" : undefined}
      onKeyDown={(e) => {
        if (planning && e.key === "Escape") {
          e.preventDefault();
          changePlan(planning.close ? { id: planning.id } : undefined);
        }
      }}
      data-paused={!playing || undefined}
      data-travel={journey ? (journey.side ? "rival" : "company") : undefined}
    >
      <div
        className="valleyWindow"
        data-names={labels || planning ? undefined : "off"}
      >
        <canvas
          tabIndex={0}
          aria-label="Explore the realm in 3D"
          ref={canvas}
          onKeyDown={(e) => {
            if (journey) return;
            if (planning && ["Home", "Enter", "Escape"].includes(e.key)) return;
            if (e.key === "Home") focus(at);
            else if (e.key === "Enter") pick(selected);
            else if (e.key === "Escape") switchMap();
            else if (e.key === "+" || e.key === "=") engine.current?.zoom(0.8);
            else if (e.key === "-") engine.current?.zoom(1.25);
            else return;
            e.preventDefault();
          }}
        />
        {planning ? (
          <CityPins w={w} plan={planning} change={changePlan} />
        ) : (
          <>
            {v.caravans.map((c) => (
              <button
                key={c.side + "-" + c.source}
                className="valleyPin"
                data-owner={c.side}
                data-valley-pin={c.position}
                data-movable=""
                data-lift=".71"
                aria-label={c.side ? "Rival caravan" : "Supply caravan"}
                title={
                  c.side
                    ? "Intercept rival caravan"
                    : "Escort your supply caravan"
                }
                onClick={() => pick(c.position)}
              >
                <Wagon size={16} />
                {!c.side && c.days + "d"}
              </button>
            ))}
            {banks.map((id) => (
              <button
                key={"ice" + id}
                className="valleyPin valleyIce"
                data-valley-pin={id}
                data-lift=".55"
                aria-label={"Ice landing " + id}
                title={iceTip}
                onClick={() => pick(id)}
              >
                <Snowflake size={14} />
              </button>
            ))}
            {v.sights.map((id) => {
              const site = nav.sites.get(id)!;
              const info = v.places.get(id)!;
              const label = info.venueTitle ?? info.title,
                guard = nav.areas.has(id);
              return (
                <button
                  key={id}
                  className="valleyPin"
                  data-valley-pin={id}
                  data-wonder={w.wonder?.at === id || undefined}
                  data-lift={
                    site.kind === "C"
                      ? 2.52
                      : site.kind === "P"
                        ? 1.7
                        : heightOf(info)
                  }
                  data-landmark={info.building}
                  data-repair={info.wallRepair}
                  data-estate={info.estate?.stage}
                  data-supply={info.estate?.supply}
                  data-kind={site.kind}
                  data-owner={site.owner ?? "neutral"}
                  aria-pressed={selected === id}
                  aria-label={label + " · " + locationName(w, id)}
                  onClick={() => pick(id)}
                >
                  {info.wallRepair === 2 || info.estate?.stage === "ruins" ? (
                    <Flame size={14} />
                  ) : info.wallRepair === 1 ||
                    info.estate?.stage === "framing" ? (
                    <Hammer size={14} />
                  ) : info.estate?.supply === "cut" ? (
                    <Unlink size={14} />
                  ) : null}
                  {id === home[0] && v.delivery && <Wagon size={15} />}
                  {guard ? (
                    <Shield size={12} />
                  ) : site.kind === "C" ? (
                    <Castle size={13} />
                  ) : null}
                  {w.wonder?.at === id && (
                    <strong>
                      Wonder ·{" "}
                      {wonderCut(w) ? "Road cut" : w.wonder.dawn - w.day + "d"}
                    </strong>
                  )}
                  <span>{site.kind === "C" ? locationName(w, id) : label}</span>
                </button>
              );
            })}
            {!journey &&
              path?.ends.map((id, index) => (
                <span
                  className="valleyPin marchCamp"
                  key={"camp" + id}
                  data-valley-pin={id}
                  data-lift=".84"
                >
                  <Tent size={14} />
                  Night {w.day + index}
                </span>
              ))}
            {v.chests.map((id) => (
              <button
                key={id}
                className="valleyPin valleyChest"
                data-valley-pin={id}
                data-lift=".5"
                aria-label={"Treasure chest at " + id}
                onClick={() => pick(id)}
              >
                <Gift size={13} />
              </button>
            ))}
            {v.enemies.map((a) => (
              <button
                key={a.id}
                className="valleyPin valleyArmy"
                data-owner="1"
                data-valley-pin={a.position}
                data-lift=".89"
                onClick={() => pick(a.position)}
              >
                <Swords size={13} />
                {names[a.team[0]]}
              </button>
            ))}
            {p.companies?.map((a) => (
              <button
                key={a.id}
                className="valleyPin valleyArmy"
                data-owner="0"
                data-valley-pin={a.position}
                data-lift=".89"
                onClick={() => lead(a.id)}
              >
                <Flag size={13} />
                {names[a.team[0]]}
              </button>
            ))}
          </>
        )}
      </div>
      {planning && (
        <>
          <div className="cityHead">
            <button onClick={() => changePlan()}>
              <ArrowLeft size={16} />
              Back to valley
            </button>
            <span>
              {tierNames[keepTier(p)]} · Day {w.day}
            </span>
          </div>
          {planning.close && (
            <button
              className="cityOverview"
              onClick={() => changePlan({ id: planning.id })}
            >
              <LayoutGrid size={15} />
              All plots
            </button>
          )}
        </>
      )}
      <Skies
        sky={v.sky}
        playing={playing}
        toggle={() => {
          localStorage.setItem("oathbound-map-motion", playing ? "off" : "on");
          play(!playing);
        }}
      />
      {!ready && <span className="survey">Surveying the valley…</span>}
      <div className="rideMeter">
        <Flag size={15} />
        {left(p)} / {allowance(p)} MP
        <i style={{ width: (left(p) * 100) / allowance(p) + "%" }} />
      </div>
      {guide && !journey && (
        <ValleyGuide
          {...{ w, nav }}
          places={v.places}
          close={() => showGuide(false)}
          locate={(id) => {
            showGuide(false);
            focus(id, true);
          }}
        />
      )}
      <div className="surveyTools">
        {!planning && (
          <>
            <button
              aria-label="Travel guide"
              title="Travel guide"
              disabled={!!journey}
              onClick={() => showGuide(true)}
            >
              <BookOpen />
            </button>
            <button
              aria-label="Map labels"
              title={labels ? "Hide map labels" : "Show map labels"}
              aria-pressed={labels}
              onClick={() => setLabels(!labels)}
            >
              {labels ? <Eye /> : <EyeOff />}
            </button>
            <button
              aria-label="Painted map"
              title="Painted map"
              onClick={switchMap}
            >
              <Map />
            </button>
            <button
              aria-label="Center company"
              title="Center company"
              onClick={() => focus(at)}
            >
              <Focus />
            </button>
            <button
              aria-label="Find home castle"
              title="Approach your castle"
              onClick={() => focus(home[0], true)}
            >
              <Castle />
            </button>
            <button
              aria-label="Manage buildings"
              title="Manage buildings"
              disabled={!!journey}
              onClick={() => changePlan(openPlan(w))}
            >
              <Hammer />
            </button>
            <button
              aria-label="Find enemy capital"
              title="Find enemy capital"
              onClick={() => focus(home[1])}
            >
              <Compass />
            </button>
            {supply && (
              <button
                aria-label="Find supply caravan"
                title="Find supply caravan"
                onClick={() => focus(supply.position)}
              >
                <Wagon />
              </button>
            )}
            {!!banks.length && (
              <button
                aria-label="Find ice crossing"
                title={iceTip}
                onClick={() =>
                  focus(banks[(banks.indexOf(selected) + 1) % banks.length])
                }
              >
                <Snowflake />
              </button>
            )}
          </>
        )}
        <button aria-label="Zoom in" onClick={() => engine.current?.zoom(0.74)}>
          <Plus />
        </button>
        <button
          aria-label="Zoom out"
          onClick={() => engine.current?.zoom(1.35)}
        >
          <Minus />
        </button>
        <button
          aria-label="Turn left"
          onClick={() => engine.current?.rotate(-1)}
        >
          <RotateCcw />
        </button>
        <button
          aria-label="Turn right"
          onClick={() => engine.current?.rotate(1)}
        >
          <RotateCw />
        </button>
      </div>
      <div
        className="mapStatus"
        aria-live="polite"
        data-exposed={watch ? true : undefined}
      >
        {watch && (
          <InterceptionRisk
            watch={watch}
            ride={(offer) => order(selected, offer)}
            position={at}
            preview={(id) => focus(id)}
          />
        )}
        {!journey && opponent && (
          <span className="matchForecast" data-risk={opponent.risk}>
            <Swords size={14} />
            {opponent.risk}
          </span>
        )}
        {journey ? (
          journey.side ? (
            "Rival marching"
          ) : (
            "Riding to " + locationName(w, journey.steps.at(-1)!)
          )
        ) : review ? (
          <button onClick={review}>Review army</button>
        ) : warning ? (
          <span>{warning}</span>
        ) : (
          <>
            {selected === at ? (
              !watch && (
                <span className="panHint">
                  Drag to pan · Select a destination
                </span>
              )
            ) : (
              <>
                <span>
                  {name} ·{" "}
                  {path
                    ? path.days
                      ? path.cost +
                        " MP · " +
                        path.spent +
                        " today · Day " +
                        (w.day + path.days)
                      : path.spent + " MP"
                    : onSite?.kind === "P" && !openPass(w, selected)
                      ? "Opens day " + switchDay(w, selected)
                      : "No open route"}
                </span>
                {path && (
                  <button
                    disabled={!path.today.length}
                    onClick={() => order(selected)}
                  >
                    {!path.today.length
                      ? "Wait for dawn"
                      : path.days
                        ? "Ride on"
                        : "Confirm"}{" "}
                    <Flag size={13} />
                  </button>
                )}
              </>
            )}
            {here && (
              <>
                {(here.notes.length > 0 || here.record || here.sealed) && (
                  <span className="placeNotes">
                    {[
                      here.venueTitle && here.title,
                      here.record,
                      ...here.notes,
                      here.sealed,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                )}
                {here.wonder && (
                  <button onClick={() => focus(selected, true)}>
                    <Focus size={14} />
                    Inspect wonder
                  </button>
                )}
                {obstruction && (
                  <button onClick={() => focus(obstruction.at, true)}>
                    Find {obstruction.reason.toLowerCase()}{" "}
                    <Compass size={14} />
                  </button>
                )}
                {here.venue !== undefined && (
                  <button onClick={() => props.readVenue(here.venue!)}>
                    <BookOpen size={14} /> {here.venueTitle}
                  </button>
                )}
              </>
            )}
            {p.destination !== undefined && selected !== p.destination && (
              <button onClick={() => focus(p.destination!, true)}>
                <Tent size={14} />
                Resume route
              </button>
            )}
            {selected === home[0] && (
              <>
                <button onClick={() => changePlan(openPlan(w))}>
                  <Hammer size={15} />
                  Build here
                </button>
                <button onClick={town}>Enter castle</button>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
