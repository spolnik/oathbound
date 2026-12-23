import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Flame,
  ChevronLeft,
  Feather,
  MapPin,
  RotateCcw,
  Swords,
} from "lucide-react";
import { portrait } from "../art";
import { Battle } from "../Battle";
import { useAutoBattle } from "../AutoBattle";
import { InspectTreasure } from "../Hoard";
import {
  gearName,
  names,
  mainValue,
  stats,
  signature,
  type Gear,
} from "../game";
import { Face, GearArt } from "../ui";
import { Narrator } from "./Narrator";
import { rowanLines, type RowanScene } from "./rowanLines";
import {
  blockade,
  atMill,
  damages,
  decideOak,
  finishGate,
  gateFight,
  gateForces,
  oakDue,
  lanternOffer,
  watchCompany,
  hospitalReady,
  beamCost,
  canDepart,
  canRebuild,
  companyStop,
  meetCompany,
  returnDay,
  standsWithRowan,
  type OakChoice,
} from "./rowan";
import type { World } from "./world";
import "./rowan.css";

function roadScene(w: World): RowanScene {
  const o = w.oak;
  const lamp = o?.road?.lantern;
  if (o?.state === "return" && lamp) return "dark";
  if (o?.state === "march" && lamp) return lamp.watch ? "vigil" : "lantern";
  if (lanternOffer(w)) return "offer";
  return !o ? "petition" : o.state === "battle" ? "writ" : o.state;
}

export function OakNotice({
  w,
  open,
  trial,
}: {
  w: World;
  open: () => void;
  trial: boolean;
}) {
  const o = w.oak,
    stop = companyStop(w);
  const [speaker, title] = rowanLines[roadScene(w)];
  const lamp = o?.road?.lantern;
  return (
    <button className="oakNotice" onClick={open}>
      <Face id={speaker} />
      <span>
        {names[speaker]} ·{" "}
        {o?.cache?.length
          ? "Recover equipment"
          : o?.state === "pledge"
            ? "Bring the seal"
            : title}
        <small>
          {trial ? "Rehearsal · Unsaved · " : ""}
          {stop !== undefined
            ? (lamp?.watch
                ? "Stand until dawn"
                : watchCompany(w)
                  ? "Light watchfire"
                  : canRebuild(w)
                    ? "Rebuild now"
                    : w.map[stop].name) +
              " · Returns day " +
              returnDay(w)
            : o?.state === "pledge"
              ? w.map[w.opening!.mill].name + " · By day " + oakDue(w)
              : o?.cache?.length
                ? "Take Rowan to the mill"
                : o
                  ? "Replay council"
                  : "Companion petition"}
        </small>
      </span>
      <ArrowRight size={16} />
    </button>
  );
}

export function CouncilSpeaker({ id, gear }: { id: number; gear: Gear[] }) {
  // A decision clones the world. Keep the live camera and pose across pages
  // unless this speaker or their visible equipment actually changed.
  const worn = gear.filter((g) => g.owner === id && g.slot !== 0);
  return <CouncilBust key={JSON.stringify([id, worn])} id={id} outfit={worn} />;
}

function CouncilBust({ id, outfit }: { id: number; outfit: Gear[] }) {
  const [worn] = useState(outfit);
  const node = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<"portrait" | "ready" | "failed">(
    "portrait",
  );
  const [attempt, retry] = useState(0);
  const ready = status === "ready";
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let closed = false;
    let stop = () => {};
    const canvas = node.current!;
    function fallback() {
      if (!closed) setStatus("failed");
    }
    canvas.addEventListener("webglcontextlost", fallback);
    import("../arena/viewer")
      .then(async ({ viewer, prepareKnights }) => {
        const loaded = await prepareKnights([id], worn);
        if (closed) return;
        if (!loaded) return fallback();
        stop = viewer(canvas, id, undefined, false, worn);
        setStatus(canvas.dataset.model === "blender" ? "ready" : "failed");
      })
      .catch(fallback);
    return () => {
      closed = true;
      canvas.removeEventListener("webglcontextlost", fallback);
      stop();
    };
  }, [worn, id, attempt]);
  return (
    <div className="oakStage">
      <div className="oakPortrait" style={portrait(id)} hidden={ready} />
      <canvas
        key={attempt}
        ref={node}
        data-bust="true"
        aria-label={names[id] + " at the council"}
        style={{ opacity: ready ? 1 : 0 }}
      />
      {status === "failed" && (
        <button
          className="councilRetry"
          onClick={() => {
            setStatus("portrait");
            retry((n) => n + 1);
          }}
        >
          <RotateCcw size={14} />
          Retry 3D
        </button>
      )}
    </div>
  );
}

function WestGate({ w, apply }: { w: World; apply: (next: World) => void }) {
  const [fight] = useState(() => gateFight(w));
  const control = useAutoBattle();
  return (
    <div className="game">
      <Battle
        mode="Kingdoms"
        chapter={1}
        stage={0}
        title="The west gate"
        fight={fight}
        control={control}
        finish={() => {
          const next = structuredClone(w);
          if (finishGate(next, fight)) apply(next);
        }}
      />
    </div>
  );
}

function Carried({ gear }: { gear: Gear[] }) {
  const box = useRef<HTMLDialogElement>(null);
  const [item, inspect] = useState<Gear>();
  const model = item?.treasure ?? item?.jewel;
  return gear.length ? (
    <div className="oakGear">
      {gear.map((g) => {
        const label = gearName(g) + (g.locked ? " · Locked" : "");
        const art = (
          <>
            <GearArt g={g} />
            {label}
          </>
        );
        return g.treasure || g.jewel ? (
          <button
            className="oakInspect"
            key={g.id}
            aria-label={"Inspect " + gearName(g) + " in 3D"}
            onClick={() => {
              inspect(g);
              box.current!.showModal();
            }}
          >
            {art} <small>3D</small>
          </button>
        ) : (
          <span key={g.id} title={label}>
            {art}
          </span>
        );
      })}
      <dialog
        className="oakRelic"
        ref={box}
        aria-label="Company equipment"
        onClose={() => inspect(undefined)}
      >
        {item && model && (
          <>
            <header>
              <span>
                {item.owner === null ? "At the mill" : names[item.owner]} ·{" "}
                {gearName(item)}
              </span>
              <button onClick={() => box.current!.close()}>Close</button>
            </header>
            <InspectTreasure id={model} regalia={item.regalia} discovery />
            <p>
              +{mainValue(item)}% {stats[item.main]}
              {item.locked ? " · Locked" : ""}
              {item.treasure && (
                <>
                  <br />
                  {signature(item)}
                </>
              )}
            </p>
          </>
        )}
      </dialog>
    </div>
  ) : null;
}

export function RowanCourt({
  w,
  apply,
  close,
  locate,
  trial = false,
  exit,
}: {
  w: World;
  apply: (next: World) => void;
  close: () => void;
  locate: (at?: number) => void;
  trial?: boolean;
  exit?: () => void;
}) {
  const [friend, hear] = useState(false);
  const [replay, revisit] = useState<RowanScene>();
  const o = w.oak;
  if (o?.state === "battle") return <WestGate w={w} apply={apply} />;
  const current = o?.state ?? "petition";
  const stand = blockade(w);
  const witness = standsWithRowan(w);
  const present = roadScene(w);
  const page = replay ?? (stand && friend ? "friend" : present);
  const [id, title, quote, passage] = rowanLines[page];
  const p = w.sides[0],
    s = p.save;
  const { loyal, away, company } = gateForces(w);
  const mill = w.map[w.opening!.mill];
  const here = atMill(w);
  const handOver = () => (here ? act("deliver") : leave(true));
  const ending = o && !stand && o.state !== "pledge" && o.state !== "march";
  const stop = companyStop(w),
    road = o?.road;
  const lamp = road?.lantern;
  const loft = w.road?.seats[0];
  const village = loft !== undefined ? w.map[loft].name : "";
  const guard = watchCompany(w);
  const riders = away.map((i) => names[i]).join(" and ");
  const pages: RowanScene[] = ["petition"];
  if (o) {
    if (!o.signed) pages.push("pledge");
    if (o.signed || !["pledge", "saved"].includes(current)) {
      pages.push(o.signed ? "writ" : "broken");
      if (o.companion) pages.push("friend");
    }
    if (road) {
      pages.push("march");
      if (lamp || lanternOffer(w)) pages.push("offer");
      if (lamp) {
        pages.push("lantern");
        if (lamp.watch || lamp.opened) pages.push("vigil");
        if (current !== "march" && current !== "hospital") pages.push("dark");
      } else if (current !== "march" && current !== "accord")
        pages.push("return");
    }
    if (ending) pages.push(current);
  }
  function act(choice: OakChoice) {
    const next = structuredClone(w);
    if (decideOak(next, choice)) {
      hear(false);
      revisit(undefined);
      apply(next);
    }
  }
  function leave(find = false) {
    if (ending && !o.acknowledged) act("acknowledge");
    if (find) locate();
    else close();
  }
  const terms = {
    hospital:
      "The loft is a field hospital. +6 loyalty. Rowan and Elara return with their gear. A wounded company stationed here at dawn heals in full, once every seven days while you hold the village.",
    accord:
      "The village has a roof. +8 loyalty. The riders return with their gear.",
    saved:
      "The oak stands. +12 loyalty. Holding the mill yields 1 extra wood per day.",
    peace:
      "You paid 280 gold. +4 loyalty. The company returns with all its gear.",
    victory:
      "The crown holds. −10 loyalty. The rebels return wounded. Their gear is in your inventory.",
    defeat:
      "The villages govern the mill. −5 loyalty, −1 wood per day while you hold it. Your guard returns wounded.",
  };
  return (
    <main
      className="oakCourt"
      data-stand={stand || undefined}
      data-lantern={(id === 3 && page !== "friend") || undefined}
    >
      <div className="oakFrame">
        <CouncilSpeaker id={id} gear={road?.convoy?.gear ?? s.gear} />
        <section className="oakCopy">
          <div className="oakTop">
            <span>
              <Feather size={15} /> {trial ? "Rehearsal" : "Ironhold"} · Day{" "}
              {w.day}
            </span>
            {exit && <button onClick={exit}>Exit trial</button>}
            {!stand && (!trial || !!road) && !ending && (
              <button onClick={() => leave()}>Back to map</button>
            )}
          </div>
          <h1>{title}</h1>
          <div className="oakName">
            {names[id]}{" "}
            <Narrator key={page} speaker={id} passages={[quote, passage]} />
          </div>
          <blockquote>“{quote}”</blockquote>
          <p className="oakNarration">{passage}</p>
          {replay ? (
            <div className="oakActions">
              <button onClick={() => revisit(undefined)}>
                <ChevronLeft size={16} />
                Back to council
              </button>
            </div>
          ) : !o ? (
            <div className="oakActions">
              <button onClick={() => act("pledge")}>
                <b>Seal the oak</b>
                <span>
                  Bring Rowan to {mill.name} and hold it by day {oakDue(w)}.
                  Gain 12 loyalty and an extra wood per day. A broken promise
                  brings rebellion.
                </span>
              </button>
              <button onClick={() => act("writ")}>
                <b>Sign the timber writ</b>
                <span>
                  Gain 6 wood now.{" "}
                  {witness
                    ? "Rowan and Elara will rebel with their equipment"
                    : "Rowan will rebel with her equipment"}
                  . Pay {damages} gold for peace or fight.
                </span>
              </button>
            </div>
          ) : current === "pledge" ? (
            <div className="oakActions">
              <button onClick={handOver}>
                <b>
                  <MapPin size={16} />
                  {here ? "Deliver the seal" : "Show " + mill.name}
                </b>
                <span>
                  Claim the mill with Rowan in your company by the end of day{" "}
                  {oakDue(w)}. You can also visit it if you already own it.
                </span>
              </button>
            </div>
          ) : road && stop !== undefined ? (
            <div className="oakActions">
              {lamp ? (
                <div className="oakRoute" aria-label="Lantern road">
                  {[
                    w.map[w.opening!.abbey].name,
                    mill.name,
                    w.map[w.opening!.payroll].name,
                    village,
                  ].map((name, i) => (
                    <span
                      key={i}
                      aria-current={
                        Math.min(w.day - road.departed, 4) === i + 1
                          ? "step"
                          : undefined
                      }
                    >
                      <small>
                        Day {road.departed + i + 1}
                        {i === 3 && "–" + (returnDay(w) - 1)}
                      </small>
                      {name}
                    </span>
                  ))}
                </div>
              ) : (
                <div className="oakRoute" aria-label="Company route">
                  {[
                    "West gate",
                    w.map[w.opening!.abbey].name,
                    mill.name,
                    "Return",
                  ].map((name, i) => (
                    <span
                      key={i}
                      aria-current={
                        i === Math.min(w.day - road.departed, 2)
                          ? "step"
                          : undefined
                      }
                    >
                      <small>
                        Day {road.departed + [0, 1, 2, 4][i]}
                        {i === 2 ? "–" + (road.departed + 3) : ""}
                      </small>
                      {name}
                    </span>
                  ))}
                </div>
              )}
              <strong>
                {riders} ·{" "}
                {road.won === undefined
                  ? "Riding to the abbey"
                  : road.won
                    ? "Raiders defeated · 120 XP each"
                    : "Timber cart lost to raiders"}
              </strong>
              <Carried gear={company.gear} />
              <button className="oakLocate" onClick={() => locate(stop)}>
                <MapPin size={15} /> Find {riders} · {w.map[stop].name} ·
                Returns day {returnDay(w)}
              </button>
              {lanternOffer(w) && (
                <button className="oakLamp" onClick={() => act("lantern")}>
                  <b>
                    <Flame size={16} /> Take the lantern road
                  </b>
                  <span>
                    Hold {village} overnight on days {road.departed + 4}–
                    {road.departed + 7} for a field hospital and +6 loyalty.
                    Miss the watch and both riders bar the gate on day{" "}
                    {road.departed + 8}.
                  </span>
                  {w.veteran && (
                    <span className="lampRisk">
                      Veteran · Your company must fight without Rowan and Elara.
                      Train the remaining knights or bring reserves before
                      setting out.
                    </span>
                  )}
                </button>
              )}
              {lamp ? (
                <>
                  {guard && (
                    <button className="oakLamp" onClick={() => act("watch")}>
                      <b>
                        <Flame size={16} /> Light the watchfire
                      </b>
                      <span>
                        Keep {names[guard.team[0]]}’s company at {village}{" "}
                        through dawn. Open the hospital and bring the riders
                        home with their gear.
                      </span>
                    </button>
                  )}
                  <button onClick={() => locate(loft)}>
                    <b>Show {village}</b>
                    <span>
                      {lamp.watch
                        ? "Watchfire lit. Hold the village with the same company until dawn."
                        : "Hold this village with any company. Light the watchfire in council on day " +
                          (road.departed + 4) +
                          " through " +
                          (returnDay(w) - 1) +
                          "."}{" "}
                      The hospital heals a stationed company at dawn once every
                      seven days.
                    </span>
                  </button>
                </>
              ) : canRebuild(w) ? (
                <button onClick={() => act("accord")}>
                  <b>Raise the roofs · {beamCost(w)} wood</b>
                  <span>
                    +8 loyalty. The company rejoins you with all equipment.
                  </span>
                </button>
              ) : (
                <button onClick={() => leave(true)}>
                  <b>Show {mill.name}</b>
                  <span>
                    {meetCompany(w)
                      ? "Your company is here."
                      : "Hold the mill and station a company here."}{" "}
                    Bring {road.won === undefined ? "6–10" : beamCost(w)} wood
                    on day {road.departed + 2} or {road.departed + 3}. You have{" "}
                    {p.wood} wood. Rebuild for +8 loyalty.
                  </span>
                </button>
              )}
            </div>
          ) : stand ? (
            <div className="oakActions">
              <div className="oakParties">
                <span>Guard · {loyal.map((i) => names[i]).join(", ")}</span>
                <span>Rebels · {away.map((i) => names[i]).join(", ")}</span>
              </div>
              <Carried gear={company.gear} />
              {witness && !lamp && (
                <button className="oakHear" onClick={() => hear(!friend)}>
                  {friend ? "Hear Rowan" : "Hear Elara"} · Three shared
                  victories
                </button>
              )}
              <button disabled={s.gold < damages} onClick={() => act("peace")}>
                <b>Pay reparations · {damages} gold</b>
                <span>
                  {s.gold} gold available. Everyone returns armed. +4 loyalty.
                </span>
              </button>
              {!road && (
                <button disabled={!canDepart(w)} onClick={() => act("march")}>
                  <b>Grant safe passage</b>
                  <span>
                    {canDepart(w)
                      ? riders +
                        " leave with their gear for four days. Hold " +
                        mill.name +
                        " and bring 6–10 wood on day " +
                        (w.day + 2) +
                        " or " +
                        (w.day + 3) +
                        " for peace and 8 loyalty. Otherwise face them here again." +
                        (witness
                          ? " Elara offers a longer route after the abbey."
                          : "")
                      : "A field command would have no riders left."}
                  </span>
                  {witness && canDepart(w) && w.veteran && (
                    <span className="lampRisk">
                      Veteran · Check your reserves. The guards on the way to{" "}
                      {village} can overwhelm a small company.
                    </span>
                  )}
                </button>
              )}
              <button onClick={() => act("battle")}>
                <b>
                  <Swords size={16} />
                  Fight at the west gate
                </b>
                <span>
                  Militia fill empty ranks. The losing side suffers injury. Win
                  to reclaim gear at −10 loyalty. Lose 1 daily wood from the
                  mill and 5 loyalty on defeat. Recover unlocked gear at the
                  mill.
                </span>
              </button>
            </div>
          ) : (
            <div className="oakActions">
              <strong>{terms[o.state as keyof typeof terms]}</strong>
              {o.state === "hospital" && (
                <button
                  onClick={() => {
                    if (!o.acknowledged) act("acknowledge");
                    locate(loft);
                  }}
                >
                  <b>Show {village}</b>
                  <span>
                    {w.map[loft!].owner !== 0
                      ? "Recapture the village to resume treatment."
                      : "Next treatment from dawn on day " +
                        Math.max(w.day + 1, hospitalReady(w)!) +
                        "."}
                  </span>
                </button>
              )}
              {o.cache?.length ? (
                <>
                  <Carried gear={o.cache} />
                  <button onClick={handOver}>
                    <b>
                      <MapPin size={16} />
                      {here
                        ? "Collect equipment"
                        : "Recover gear at " + mill.name}
                    </b>
                    <span>
                      Bring Rowan back and hold the mill to reclaim the cache.
                    </span>
                  </button>
                </>
              ) : null}
              {o.recovered && (
                <p>Returned to inventory · {o.recovered} pieces</p>
              )}
              <button onClick={() => leave()}>
                <b>
                  Return to map <ArrowRight size={16} />
                </b>
              </button>
            </div>
          )}
          {pages.length > 1 && (
            <nav aria-label="Replay council">
              <RotateCcw size={14} />
              {pages.map((scene, i) => (
                <button
                  key={scene}
                  aria-pressed={page === scene}
                  aria-label={"Replay " + rowanLines[scene][1]}
                  title={rowanLines[scene][1]}
                  onClick={() => revisit(scene === present ? undefined : scene)}
                >
                  {i + 1}
                </button>
              ))}
            </nav>
          )}
        </section>
      </div>
    </main>
  );
}
