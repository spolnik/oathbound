import { useState } from "react";
import {
  ChevronLeft,
  Footprints,
  Coins,
  DoorOpen,
  Gem,
  Pickaxe,
  Swords,
  TrainTrack,
  Anvil,
  Compass,
} from "lucide-react";
import { chapters, names, weaponFor, weaponNames } from "../game";
import { Face, Item } from "../ui";
import { left } from "./armies";
import { passages, railRoute, rideRail, sentries } from "./depths";
import { protectedSite } from "./diplomacy";
import {
  chooseRoadwork,
  crossings,
  expanded,
  guardLevel,
  lineAt,
  lineRooms,
  mouths,
  readyRoad,
  roadStars,
  roadTitle,
  toll,
  tunnelFare,
  type Crossing,
  type Decision,
} from "./underroads";
import { emerge, type World } from "./world";
import "./underroads.css";

export function RoadSign({
  w,
  selected,
  locate,
}: {
  w: World;
  selected: number;
  locate: (n: number) => void;
}) {
  if (!expanded(w)) return null;
  const line = crossings.find((l) => mouths(w, l).includes(selected));
  if (!line) return null;
  const other = mouths(w, line).find((n) => n !== selected)!;
  const open = w.depths?.roads?.[line]?.choice === "trade";
  return (
    <section className="shaftSign">
      <small>
        {roadTitle(w, line)} · {open ? "Public road" : "Underkeep"}
      </small>
      {open ? (
        <>
          <button onClick={() => locate(other)}>
            To {w.map[other].name} · {tunnelFare} MP
          </button>
          <p>{income(w, line)}</p>
        </>
      ) : (
        <p>Hold this site to descend into the {line} passage.</p>
      )}
    </section>
  );
}
function income(w: World, line: Crossing) {
  const [a, b] = mouths(w, line).map((id) => w.map[id].owner);
  return a === b && (a === 0 || a === 1)
    ? (a === 0 ? "Your treasury" : "Rival treasury") +
        " · +" +
        toll +
        " gold/day"
    : "Hold both exits for +" + toll + " gold/day.";
}
function Roadwork({
  w,
  line,
  edit,
}: {
  w: World;
  line: Crossing;
  edit: (action: (n: World) => boolean) => void;
}) {
  const [confirm, ask] = useState<Decision["choice"]>();
  const decision = w.depths?.roads?.[line],
    save = w.sides[0].save,
    captain = save.team[0],
    weapon = weaponFor(captain);
  const prize =
    decision?.choice === "salvage" &&
    save.gear.find((g) => g.id === decision.item);
  return (
    <section className="roadPact">
      <small>
        {line} · {roadTitle(w, line)}
      </small>
      <p>
        {mouths(w, line)
          .map((i) => w.map[i].name)
          .join(" ⇄ ")}
      </p>
      {decision ? (
        decision.choice === "trade" ? (
          <p>
            Open to both kingdoms · {tunnelFare} MP
            <br />
            {income(w, line)}
          </p>
        ) : (
          <>
            {prize ? (
              <Item g={prize} />
            ) : (
              <p>Weapon claimed by {names[decision.captain]}</p>
            )}
            <p>Only your company can use the footpath.</p>
          </>
        )
      ) : !confirm ? (
        <>
          <button onClick={() => ask("trade")}>
            <TrainTrack size={22} />
            <span>
              Open trade{" "}
              <em>
                Both kingdoms can cross for {tunnelFare} MP. Hold both ends for
                +{toll} gold/day.
              </em>
            </span>
          </button>
          {weapon && (
            <button onClick={() => ask("salvage")}>
              <Anvil size={22} />
              <span>
                Salvage the gears
                <em>
                  Inscribed {roadStars(line)}★ Epic {weaponNames[weapon]} for{" "}
                  {names[captain]}. Keep the path private.
                </em>
              </span>
            </button>
          )}
        </>
      ) : (
        <>
          <p>
            {confirm === "trade"
              ? "Rivals can invade through this road. You give up the weapon."
              : "The public road can never open. You give up the tolls."}{" "}
            This choice is permanent.
          </p>
          <button
            className="primary"
            onClick={() => edit((n) => chooseRoadwork(n, line, confirm))}
          >
            {confirm === "trade" ? "Confirm trade" : "Confirm salvage"}
          </button>
          <button onClick={() => ask(undefined)}>Go back</button>
        </>
      )}
    </section>
  );
}

export function GrandUnderkeep({
  w,
  apply,
}: {
  w: World;
  apply: (n: World) => void;
}) {
  const d = w.depths!,
    here = d.party!.node,
    p = w.sides[0],
    list = passages(w),
    mp = left(p);
  const [inspect, select] = useState(here);
  const target = list[inspect],
    known = new Set([
      ...d.seen,
      ...d.cleared.flatMap((id) => [id, ...list[id].links]),
    ]);
  const path = railRoute(w, inspect),
    trail = [here, ...(path?.steps ?? [])];
  const fight = target.kind === "guard" && !d.cleared.includes(inspect);
  const line = lineAt(inspect),
    current = here === inspect,
    exit = target.surface;
  const blocked =
    exit !== undefined &&
    exit !== d.party!.entry &&
    (protectedSite(w, 0, exit) ||
      p.companies?.some((c) => c.position === exit));
  const edit = (change: (n: World) => boolean) => {
    const copy = structuredClone(w);
    if (change(copy)) apply(copy);
  };
  const hint =
    exit !== undefined
      ? blocked
        ? "The exit is occupied or protected."
        : "Surface exit · Defeat any guards on arrival."
      : d.cleared.includes(inspect)
        ? "Explored · Safe passage"
        : target.kind === "crystal"
          ? "+65 gems"
          : target.kind === "ore"
            ? "+8 ore"
            : target.kind === "treasury"
              ? "+280 gold"
              : "Level " + guardLevel(w, inspect) + " guards";
  return (
    <main
      className="deepMap"
      style={{
        backgroundImage:
          "linear-gradient(180deg,#070e19ac,#050b14ed),url(/" +
          ["crypt", "chapel", "ice", "lethwyn", "", "cinder"][w.chapter] +
          ".webp)",
      }}
    >
      <header>
        <button onClick={() => edit((n) => emerge(n, true))}>
          <ChevronLeft size={17} />
          Return to entrance
        </button>
        <div>
          <small>
            {chapters[w.chapter]} · Day {w.day}
          </small>
          <h1>The Underkeep</h1>
        </div>
        <strong>
          <Footprints size={18} />
          {mp} MP
        </strong>
      </header>
      <div className="deepLayout">
        <section className="deepPlan">
          {crossings.map((l) => (
            <div className={"deepBanner " + l} key={l}>
              <small>
                {l} · {roadTitle(w, l)} ·{" "}
                {d.roads?.[l]?.choice ??
                  lineRooms(l).filter((i) => d.cleared.includes(i)).length +
                    "/5"}
              </small>
            </div>
          ))}
          <div className="deepGrid">
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {list.flatMap((a) =>
                a.links
                  .filter((i) => i > a.id)
                  .map((i) => {
                    const b = list[i],
                      active = trail.some(
                        (v, j) =>
                          (v === i && trail[j - 1] === a.id) ||
                          (v === a.id && trail[j - 1] === i),
                      );
                    return (
                      <path
                        className={
                          active
                            ? "trace"
                            : d.cleared.includes(i) && d.cleared.includes(a.id)
                              ? "held"
                              : known.has(i) && known.has(a.id)
                                ? "near"
                                : ""
                        }
                        key={a.id + "-" + i}
                        d={`M${a.x} ${a.y} Q${(a.x + b.x) / 2 + 1.6} ${(a.y + b.y) / 2 + 1.9} ${b.x} ${b.y}`}
                      />
                    );
                  }),
              )}
            </svg>
            {list.map((c) => {
              const id = c.id,
                cleared = d.cleared.includes(id),
                style = { left: c.x + "%", top: c.y + "%" };
              if (!known.has(id))
                return <i key={id} style={style} aria-hidden="true" />;
              const Icon =
                id === here
                  ? Footprints
                  : c.kind === "guard"
                    ? cleared
                      ? Compass
                      : Swords
                    : c.kind === "exit"
                      ? DoorOpen
                      : c.kind === "ore"
                        ? Pickaxe
                        : c.kind === "treasury"
                          ? Coins
                          : Gem;
              return (
                <button
                  key={id}
                  style={style}
                  aria-pressed={id === inspect}
                  data-node={id}
                  data-kind={c.kind}
                  data-current={id === here}
                  data-cleared={cleared}
                  aria-label={c.name + (id === here ? " · Company" : "")}
                  onClick={() => select(id)}
                >
                  <Icon />
                  <span>{id === here ? "Your company" : c.name}</span>
                </button>
              );
            })}
          </div>
        </section>
        <aside key={inspect}>
          <div className="deepStatus">
            <Face id={p.save.team[0]} />
            <div>
              <small>
                {names[p.save.team[0]]} · {d.cleared.length}/25 rooms
              </small>
              <p role="status">{d.message}</p>
            </div>
          </div>
          <div className="deepRoom">
            <small>
              {current
                ? "Current room"
                : line
                  ? line + " passage"
                  : "Inner chambers"}
            </small>
            <h2>{target.name}</h2>
            <p>{hint}</p>
            {fight && (
              <div className="faces">
                {sentries(inspect, w).map((id, j) => (
                  <Face key={j} id={id} />
                ))}
              </div>
            )}
            {!current ? (
              <button
                className="primary"
                disabled={!path || mp < path.spent}
                onClick={() => edit((n) => rideRail(n, inspect))}
              >
                {!path
                  ? "Clear the approach"
                  : (mp < path.spent
                      ? "Need"
                      : fight
                        ? "Challenge guards"
                        : d.cleared.includes(inspect)
                          ? "Travel"
                          : "Explore") +
                    " · " +
                    path.spent +
                    " MP"}
              </button>
            ) : (
              exit !== undefined && (
                <button
                  className="primary"
                  disabled={!!blocked}
                  onClick={() => edit((n) => emerge(n))}
                >
                  Emerge at {target.name}
                </button>
              )
            )}
          </div>
          {line && current && readyRoad(w, line) ? (
            <Roadwork w={w} line={line} edit={edit} />
          ) : (
            <section className="deepBrief">
              <small>Under the river</small>
              <p>
                Clear all five rooms along either outer passage. Open a trade
                road to both kingdoms or forge an inscribed Epic weapon.
              </p>
              {crossings.map((l) => (
                <div key={l}>
                  <b>{roadTitle(w, l)}</b>
                  <span>
                    {d.roads?.[l]?.choice ??
                      (readyRoad(w, l)
                        ? "Return to decide"
                        : "Lv " +
                          guardLevel(w, l === "north" ? 17 : 22) +
                          " · " +
                          roadStars(l) +
                          "★")}
                  </span>
                </div>
              ))}
              <p>
                Explore for 35 MP. Revisit for 15 MP per room. Return to your
                entrance for free.
              </p>
            </section>
          )}
        </aside>
      </div>
    </main>
  );
}
