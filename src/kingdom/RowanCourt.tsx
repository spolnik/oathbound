import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ChevronLeft,
  Feather,
  MapPin,
  RotateCcw,
  Swords,
} from "lucide-react";
import { portrait } from "../art";
import { Battle } from "../Battle";
import { useAutoBattle } from "../AutoBattle";
import { gearName, names, type Gear } from "../game";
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
  standsWithRowan,
  type OakChoice,
} from "./rowan";
import type { World } from "./world";
import "./rowan.css";

export function OakNotice({
  w,
  open,
  trial,
}: {
  w: World;
  open: () => void;
  trial: boolean;
}) {
  const o = w.oak;
  return (
    <button className="oakNotice" onClick={open}>
      <Face id={1} />
      <span>
        Rowan ·{" "}
        {o?.cache?.length
          ? "Recover equipment"
          : o?.state === "pledge"
            ? "Bring the seal"
            : o
              ? rowanLines[o.state === "battle" ? "writ" : o.state][1]
              : "The three notches"}
        <small>
          {trial ? "Rehearsal · Unsaved · " : ""}
          {o?.state === "pledge"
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

function Speaker({ id, gear }: { id: number; gear: Gear[] }) {
  const node = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let closed = false;
    let stop = () => {};
    const canvas = node.current!;
    const worn = gear.filter((g) => g.owner === id && g.slot !== 0);
    function fallback() {
      setReady(false);
    }
    canvas.addEventListener("webglcontextlost", fallback);
    import("../arena/viewer")
      .then(async ({ viewer, prepareKnights }) => {
        await prepareKnights([id], worn);
        if (closed) return;
        stop = viewer(canvas, id, undefined, false, worn);
        setReady(canvas.dataset.model === "blender");
      })
      .catch(() => {
        if (!closed) fallback();
      });
    return () => {
      closed = true;
      canvas.removeEventListener("webglcontextlost", fallback);
      stop();
    };
  }, [gear, id]);
  return (
    <div className="oakStage">
      <div className="oakPortrait" style={portrait(id)} hidden={ready} />
      <canvas
        ref={node}
        data-bust="true"
        aria-label={names[id] + " at the council"}
        style={{ opacity: ready ? 1 : 0 }}
      />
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
  return gear.length ? (
    <div className="oakGear">
      {gear.map((g) => (
        <span key={g.id} title={gearName(g)}>
          <GearArt g={g} />
          {gearName(g)}
          {g.locked ? " · Locked" : ""}
        </span>
      ))}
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
  locate: () => void;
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
  const page = replay ?? (stand && friend ? "friend" : current);
  const [id, title, quote, passage] = rowanLines[page];
  const p = w.sides[0],
    s = p.save;
  const { loyal, away, company } = gateForces(w);
  const mill = w.map[w.opening!.mill];
  const here = atMill(w);
  const handOver = () => (here ? act("deliver") : leave(true));
  const ending = o && !stand && o.state !== "pledge";
  const pages: RowanScene[] = ["petition"];
  if (o) {
    if (!o.signed) pages.push("pledge");
    if (o.signed || !["pledge", "saved"].includes(current)) {
      pages.push(o.signed ? "writ" : "broken");
      if (o.companion) pages.push("friend");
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
    <main className="oakCourt" data-stand={stand || undefined}>
      <div className="oakFrame">
        <Speaker key={id + ":" + current} id={id} gear={s.gear} />
        <section className="oakCopy">
          <div className="oakTop">
            <span>
              <Feather size={15} /> {trial ? "Rehearsal" : "Ironhold"} · Day{" "}
              {w.day}
            </span>
            {exit && <button onClick={exit}>Exit trial</button>}
            {!stand && !trial && !ending && (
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
          ) : stand ? (
            <div className="oakActions">
              <div className="oakParties">
                <span>Guard · {loyal.map((i) => names[i]).join(", ")}</span>
                <span>Rebels · {away.map((i) => names[i]).join(", ")}</span>
              </div>
              <Carried gear={company.gear} />
              {witness && (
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
                  onClick={() => revisit(scene === current ? undefined : scene)}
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
