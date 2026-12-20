import { siegeHealth } from "./citadels";
import { useState, useRef, useLayoutEffect } from "react";
import {
  TrainFront,
  Shield,
  Swords,
  ChevronRight,
  ArrowUpFromLine,
  Pickaxe,
  X,
  MapPin,
  Flag,
  Coins,
  Hammer,
  Check,
  HardHat,
} from "lucide-react";
import { names } from "../game";
import { Face } from "../ui";
import { left } from "./armies";
import { type World, emerge, holdings, ready, siegeWins } from "./world";
import { protectedSite } from "./diplomacy";
import { home } from "./realms";
import { descend, entrance, passages, railRoute, rideRail } from "./depths";
import {
  quota,
  progress,
  output,
  royalForge,
  divert,
  unionsReady,
  unions,
  unionNeeds,
  strikeNeed,
  strike,
  barracks,
  guildOffers,
  enlistSmith,
  halls,
  junctions,
  foundry,
  liftNodes,
  lines,
  railGuard,
  railLevel,
  secured,
  held,
  brace,
  castCannon,
  type Train,
} from "./karth";
import "./deepRails.css";

type RailProps = {
  w: World;
  edit: (change: (world: World) => void) => void;
  locate?: (at: number) => void;
};
type Station = ReturnType<typeof passages>[number];
export function KarthArt({
  cell,
  scene = false,
}: {
  cell: number;
  scene?: boolean;
}) {
  const row = scene ? [0, 627, 1254] : [0, 414, 834, 1254],
    col = scene ? row : [0, 419, 837, 1254];
  const x = cell % (col.length - 1),
    y = Math.floor(cell / (col.length - 1));
  return (
    <svg
      aria-hidden
      className={scene ? "courtScene" : "railArt"}
      viewBox={[
        col[x] + 1,
        row[y] + 1,
        col[x + 1] - col[x] - 2,
        row[y + 1] - row[y] - 2,
      ].join(" ")}
      preserveAspectRatio={scene ? "xMidYMid slice" : "xMidYMid meet"}
    >
      <image
        href={scene ? "/atlas/karth-smith.webp" : "/atlas/karth-landmarks.webp"}
        width="1254"
        height="1254"
      />
    </svg>
  );
}
function stationCell(s: Station) {
  if (s.id === 7) return 0;
  if (s.surface !== undefined) return 1;
  if (s.id === foundry) return 7;
  if (halls.includes(s.id)) return 3 + halls.indexOf(s.id);
  if (s.kind === "guard") return junctions.includes(s.id) ? 6 : 5;
  if (s.kind === "treasury") return 2;
  return 8;
}
function nextStop(t: Train) {
  const id = junctions[t.line];
  return (t.troops ? t.node <= id : t.node >= id)
    ? t.line * 7 + (t.troops ? 0 : 6)
    : id;
}
function trainLabel(w: World, t: Train) {
  const target = junctions[t.line];
  const end = nextStop(t),
    passed = end !== target;
  return (
    lines[t.line] +
    (t.troops ? " guards" : " ore") +
    " · " +
    (passed ? "Lift" : "Switch") +
    " day " +
    (w.day + Math.abs(t.node - end))
  );
}
function report(w: World) {
  const k = w.karth!;
  if (k.strike) return "Hold the strike · Day " + k.strike;
  const risk = k.traffic.find(
    (t) =>
      t.troops &&
      t.node > junctions[t.line] &&
      held(w, junctions[t.line]) &&
      !k.braced.includes(junctions[t.line]),
  );
  if (risk) return trainLabel(w, risk);
  if (guildOffers(w).length) return "Choose a guild champion";
  if (!w.depths?.cleared.length) return "Descend at Copperhall";
  if (k.cannon)
    return (
      "Cannon ready · " + (ready(w, 0) ? "Siege open" : "Check siege goals")
    );
  if (unionsReady(w) === 3)
    return strikeNeed(w)
      ? progress(w, "chains") +
          "/" +
          quota.chains +
          " chains · " +
          secured(w) +
          "/3 switches"
      : "Call the strike";
  return secured(w) + "/3 switches · " + unionsReady(w) + "/3 guilds";
}

export function RailBook({ w, edit, locate }: RailProps) {
  const modal = useRef<HTMLDialogElement>(null);
  const [open, show] = useState(false);
  const close = () => modal.current?.close();
  return (
    <>
      <button
        className="groveTrigger railTrigger"
        aria-label="Deep rails"
        onClick={() => {
          show(true);
          modal.current?.showModal();
          modal.current?.scrollTo(0, 0);
        }}
      >
        <TrainFront size={24} />
        <span>
          <b>Deep rails</b>
          <em>{report(w)}</em>
        </span>
        <ChevronRight size={17} />
      </button>
      <dialog
        ref={modal}
        className="railBook"
        aria-label="Deep rails"
        onClose={() => show(false)}
      >
        {open && (
          <DeepRails
            w={w}
            edit={edit}
            locate={(i) => {
              close();
              locate?.(i);
            }}
            close={close}
          />
        )}
      </dialog>
    </>
  );
}

export function DeepRails({
  w,
  edit,
  locate,
  close,
}: RailProps & { close?: () => void }) {
  const k = w.karth!,
    p = w.sides[0],
    d = w.depths,
    here = d?.party?.node,
    entry = entrance(w);
  const [focus, choose] = useState(here ?? entry?.id ?? 7);
  const list = passages(w),
    s = list[focus],
    at = s.surface,
    route = railRoute(w, focus),
    ore = p.save.ore ?? 0;
  const fight = s.kind === "guard" && !held(w, focus),
    travel = here !== undefined && here !== focus;
  const map = useRef<HTMLDivElement>(null);
  const selected = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    const el = map.current,
      b = selected.current;
    if (!el || !b) return;
    el.scrollTo({
      left: b.offsetLeft - el.clientWidth / 2,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }, [focus]);
  const guarded =
    at !== undefined &&
    at !== d?.party?.entry &&
    (protectedSite(w, 0, at) || !!p.companies?.some((a) => a.position === at));
  const track = [here, ...(route?.steps ?? [])];
  const offers = guildOffers(w);
  const needs = unionNeeds(w);
  function inspect(id: number) {
    choose(id);
    map.current?.scrollIntoView({ block: "nearest" });
  }
  const exit = () => (close ? close() : edit((next) => emerge(next, true)));
  return (
    <main className="deepRails">
      <header>
        <div>
          <small>V · Karth Deep · Day {w.day}</small>
          <h2>The deep rails</h2>
        </div>
        <div className="railPurse">
          <span>
            <Pickaxe size={16} /> {ore} ore
          </span>
          <span>
            <Flag size={16} /> {left(p)} MP
          </span>
        </div>
        <button
          onClick={exit}
          aria-label={close ? "Close deep rails" : "Return to entrance"}
        >
          {close ? (
            <X size={20} />
          ) : (
            <>
              <ArrowUpFromLine size={16} />
              Return to entrance
            </>
          )}
        </button>
      </header>
      <div className="railGrid">
        <div className="railJourney">
          <div className="railScroll" ref={map}>
            <div className="railTerrain">
              <svg
                className="railTracks"
                viewBox="0 0 1000 500"
                preserveAspectRatio="none"
                aria-hidden
              >
                {list.flatMap((a) =>
                  a.links
                    .filter((i) => i > a.id)
                    .map((i) => {
                      const b = list[i],
                        onPath = track.some(
                          (n, j) =>
                            (a.id === n && i === track[j + 1]) ||
                            (i === n && a.id === track[j + 1]),
                        );
                      const line =
                        "M" +
                        a.x * 10 +
                        " " +
                        a.y * 5 +
                        " C" +
                        (a.x * 7 + b.x * 3) +
                        " " +
                        (a.y * 4 + b.y) +
                        " " +
                        (a.x * 3 + b.x * 7) +
                        " " +
                        (b.y * 4 + a.y) +
                        " " +
                        b.x * 10 +
                        " " +
                        b.y * 5;
                      return (
                        <g key={a.id + "-" + i} data-route={onPath}>
                          <path d={line} />
                          <path d={line} />
                          <path d={line} />
                        </g>
                      );
                    }),
                )}
              </svg>
              {list.map((t) => {
                const id = t.id,
                  occupied = held(w, id),
                  owner =
                    t.surface !== undefined
                      ? w.map[t.surface].owner
                      : occupied
                        ? 0
                        : t.kind === "guard"
                          ? 1
                          : null;
                const train = k.traffic.filter((v) => v.node === id);
                return (
                  <button
                    key={id}
                    ref={focus === id ? selected : null}
                    className="railStop"
                    aria-label={t.name}
                    data-station={id}
                    data-side={owner}
                    data-here={id === here}
                    aria-pressed={id === focus}
                    style={{ left: t.x + "%", top: t.y + "%" }}
                    onClick={() => choose(id)}
                  >
                    <KarthArt cell={stationCell(t)} />
                    <span>
                      {id === here ? (
                        <MapPin size={13} />
                      ) : k.braced.includes(id) ? (
                        <Shield size={12} />
                      ) : t.surface !== undefined ? (
                        <ArrowUpFromLine size={11} />
                      ) : owner === 1 ? (
                        <Swords size={11} />
                      ) : occupied ? (
                        <Check size={11} />
                      ) : t.kind === "treasury" ? (
                        <Coins size={11} />
                      ) : null}
                      {t.id === foundry
                        ? "Foundry"
                        : t.name
                            .replace("’ hall", "")

                            .replace(" ore chute", " ore")}
                    </span>
                    {train.map((a) => (
                      <i
                        key={String(a.troops)}
                        className="railTrain"
                        data-troops={a.troops}
                        title={trainLabel(w, a)}
                      >
                        {a.troops ? (
                          <Shield size={15} />
                        ) : (
                          <TrainFront size={16} />
                        )}
                      </i>
                    ))}
                  </button>
                );
              })}
            </div>
          </div>
          <section className="railDetails" aria-label="Station orders">
            <div>
              <small>
                {at !== undefined
                  ? p.position === at
                    ? "Your position on the surface"
                    : w.map[at].owner === 0
                      ? "Your lift"
                      : w.map[at].owner === 1
                        ? "Royal lift"
                        : "Unclaimed lift"
                  : fight
                    ? "Royal garrison · Level " + railLevel(w, focus)
                    : held(w, focus)
                      ? "Secured"
                      : "Unclaimed"}
              </small>
              <h3>{s.name}</h3>
              {fight && (
                <div className="faces">
                  {railGuard(w, focus).map((id, i) => (
                    <Face key={i} id={id} />
                  ))}
                </div>
              )}
              <p>
                {at !== undefined
                  ? "Connects to " +
                    w.map[at].name +
                    ". Emerge to face any defenders."
                  : junctions.includes(focus)
                    ? k.braced.includes(focus)
                      ? "Barricaded against the next guard train."
                      : "Diverts passing carts for 8 ore. A guard train can retake this switch."
                    : halls.includes(focus)
                      ? "Free the workers here for a guild vote."
                      : focus === foundry
                        ? "Win the foundry and cast a cannon to open the siege."
                        : s.kind === "guard"
                          ? "Each forge casts one bronze daily. Hold two for Speed up in a siege, all three for Crit up too."
                          : held(w, focus)
                            ? "Supplies collected."
                            : s.kind === "treasury"
                              ? "Recover 280 gold."
                              : "Recover 8 ore."}
              </p>
            </div>
            <div>
              {travel && (
                <button
                  className="primary"
                  disabled={!route || route.spent > left(p)}
                  onClick={() => edit((next) => rideRail(next, focus))}
                >
                  {!route
                    ? "Clear guards on the way"
                    : route.spent > left(p)
                      ? "Need " + (route.spent - left(p)) + " more MP"
                      : (fight ? "Challenge" : "Travel") +
                        " · " +
                        route.spent +
                        " MP"}
                </button>
              )}
              {here === focus && at !== undefined && (
                <button
                  className="primary"
                  disabled={guarded}
                  onClick={() => edit((next) => emerge(next))}
                >
                  {guarded ? "Lift blocked" : "Emerge at " + s.name}
                </button>
              )}
              {here === undefined &&
                (entry ? (
                  <button className="primary" onClick={() => edit(descend)}>
                    Descend at {entry.name}
                  </button>
                ) : (
                  <button className="primary" onClick={() => locate?.(home[0])}>
                    Find Copperhall
                  </button>
                ))}
              {here === undefined &&
                at !== undefined &&
                entry?.id !== focus &&
                at !== home[0] && (
                  <button onClick={() => locate?.(at)}>Find {s.name}</button>
                )}
              {junctions.includes(focus) &&
                held(w, focus) &&
                !k.braced.includes(focus) && (
                  <button
                    disabled={ore < 6}
                    onClick={() => edit((next) => brace(next, focus))}
                  >
                    Barricade · 6 ore
                  </button>
                )}
              <p>
                {here === undefined
                  ? "Enter at Copperhall or any mine lift you hold."
                  : here === focus
                    ? "Select another stop. Return to the entrance for free."
                    : "40 MP per new stop · 15 MP on cleared track"}
              </p>
            </div>
          </section>
          <section className="railProjects" aria-label="Supply orders">
            <small>Route diverted ore</small>
            <div>
              {(["chains", "bronze", "royal"] as const).map((goal) => {
                const done =
                    goal === "royal" ? royalForge(w) : progress(w, goal),
                  max = quota[goal],
                  title =
                    goal === "chains"
                      ? "Chains broken"
                      : goal === "bronze"
                        ? "Cannon bronze"
                        : "Royal siege";
                const meter = (
                  <>
                    <span>
                      {title}
                      <b>
                        {done}/{max}
                      </b>
                    </span>
                    <progress aria-label={title} value={done} max={max} />
                  </>
                );
                return goal === "royal" ? (
                  <div key={goal}>
                    {meter}
                    <em>+1 daily · +3 per delivery</em>
                  </div>
                ) : (
                  <button
                    key={goal}
                    aria-label={
                      goal === "chains"
                        ? "Supply the guilds"
                        : "Supply the forges"
                    }
                    aria-pressed={k.priority === goal}
                    disabled={done === max}
                    onClick={() => edit((next) => divert(next, goal))}
                  >
                    {meter}
                    <em>
                      {done === max
                        ? "Ready"
                        : "+" +
                          output(w, goal) +
                          " daily" +
                          (k.priority === goal
                            ? " · +4 per cart"
                            : " · Route here")}
                    </em>
                  </button>
                );
              })}
            </div>
            <p>
              Each freed hall breaks one chain a day. Each forge casts one
              bronze. New mines add three to both.
            </p>
          </section>
          <div className="railSchedule">
            <small>Royal traffic</small>
            {k.traffic.map((t) => (
              <button
                key={t.line + "-" + t.node + "-" + t.troops}
                onClick={() => inspect(nextStop(t))}
                data-troops={t.troops}
              >
                {t.troops ? <Shield size={15} /> : <TrainFront size={15} />}
                {trainLabel(w, t)}
              </button>
            ))}
            <p>
              Trains move one stop at dawn. Divert ore at a switch or hold its
              eastern lift. Unopposed guards give Durgrim Defense up for four
              days.
            </p>
          </div>
        </div>
        <aside>
          <section>
            <small>Victory by strike</small>
            <h3>The three guilds</h3>
            <p>
              Free the halls and break the chains. Meet all demands and hold two
              switches for three dawns.
            </p>
            {halls.map((id, i) => (
              <button
                className="railGuild"
                key={id}
                onClick={() => inspect(id)}
              >
                <KarthArt cell={3 + i} />
                <span>
                  <b>{unions[i]}</b>
                  <em>
                    {!held(w, id) ? "Free the hall · " : ""}
                    {needs[i] ?? (held(w, id) ? "Ready" : "Demand met")}
                  </em>
                </span>
                {held(w, id) && !needs[i] ? (
                  <Check size={17} />
                ) : (
                  <ChevronRight size={15} />
                )}
              </button>
            ))}
            {needs[2] && (
              <div className="railLifts">
                {liftNodes.slice(3).map((id, i) => (
                  <button key={id} onClick={() => inspect(id)}>
                    {lines[i]} lift
                  </button>
                ))}
              </div>
            )}
            <button
              className="railAct"
              disabled={!!strikeNeed(w) || !!k.strike}
              onClick={() => edit(strike)}
            >
              <HardHat size={17} />
              {k.strike
                ? "Hold until day " + k.strike
                : (strikeNeed(w) ?? "Call the strike")}
            </button>
          </section>
          <section>
            <small>Victory by siege</small>
            <button className="railGuild" onClick={() => inspect(foundry)}>
              <KarthArt cell={7} />
              <span>
                <b>Siege foundry</b>
                <em>
                  {k.cannon
                    ? "Cannon ready · +90 gate damage"
                    : held(w, foundry)
                      ? "Cast with bronze and 30 ore"
                      : "Capture the foundry"}
                </em>
              </span>
              <ChevronRight size={15} />
            </button>
            {!k.cannon && (
              <button
                className="railAct"
                disabled={
                  ore < 30 ||
                  !held(w, foundry) ||
                  progress(w, "bronze") < quota.bronze
                }
                onClick={() => edit(castCannon)}
              >
                <Hammer size={16} />
                {progress(w, "bronze") < quota.bronze
                  ? "Bronze · " + progress(w, "bronze") + "/" + quota.bronze
                  : "Cast cannon · 30 ore"}
              </button>
            )}
            <p>
              {holdings(w, 0)}/5 estates · {p.seals.length}/3 mines · {p.wins}/
              {siegeWins(w, 0)} wins
            </p>
            {locate && (
              <button className="railLocate" onClick={() => locate(home[1])}>
                {ready(w, 0) ? "March on" : "Find"} Durgrim’s Keep{" "}
                <ChevronRight size={15} />
              </button>
            )}
          </section>
          {!!offers.length && (
            <section>
              <small>Two halls freed · Choose one</small>
              {offers.map((id) => (
                <button
                  key={id}
                  className="railGuild"
                  onClick={() => edit((next) => enlistSmith(next, id))}
                >
                  {id >= 0 ? (
                    <>
                      <Face id={id} />
                      <span>
                        <b>Recruit {names[id]}</b>
                        <em>
                          {id === 36
                            ? "He marked every prisoner’s cell on a stolen shift list."
                            : "She smuggled the king’s casting mould out in a coal cart."}
                        </em>
                      </span>
                    </>
                  ) : (
                    "Claim 800 training XP"
                  )}
                </button>
              ))}
            </section>
          )}
          <section>
            <small>Durgrim’s stores</small>
            <p>
              Durgrim needs a finished siege engine, victories, estates and
              mines to attack. Both armies gain Attack up during a siege and
              Speed up with two forges. All three add Crit up.
            </p>
            <p>
              {k.delivered} ore deliveries · {w.sides[1].wins}/{siegeWins(w, 1)}{" "}
              wins · {holdings(w, 1)}/5 estates · {w.sides[1].seals.length}/3
              mines
            </p>
            <p>
              Each repelled assault cuts defenders’ starting HP by 15 percentage
              points, down to 55%.
            </p>
            <b>
              Copperhall {siegeHealth(w, 0)}% · Keep {siegeHealth(w, 1)}%
            </b>
            {barracks(w) && <b>Defense up until day {k.reservesUntil}</b>}
          </section>
        </aside>
      </div>
    </main>
  );
}
