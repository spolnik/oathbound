import { useEffect, useRef, useState } from "react";
import {
  Camera,
  ZoomIn,
  ZoomOut,
  Flame,
  ShieldCheck,
  Pause,
  Play,
  Box,
  LayoutGrid,
} from "lucide-react";
import { fighterName, sideTotal } from "./Report";
import { code } from "./game";
import type { Fight } from "./combat";
import { Face } from "./ui";
import type { battlefield } from "./arena/battlefield";
import "./battle.css";

const actionKey = "oathbound.actionCamera";
const speedKey = "oathbound.battleSpeed";
function rememberedSpeed() {
  try {
    const value = Number(localStorage.getItem(speedKey));
    return value === 2 || value === 4 ? value : 1;
  } catch {
    return 1;
  }
}
function Effects({ burn, taunt }: { burn: number; taunt: boolean }) {
  if (!burn && !taunt) return null;
  return (
    <span className="effects">
      {taunt && (
        <span
          className="taunt"
          role="img"
          aria-label="Taunt"
          title="Taunt · Draws attacks until the next round"
        >
          <ShieldCheck size={14} strokeWidth={2.5} />
        </span>
      )}
      {burn > 0 && (
        <span
          className="burn"
          role="img"
          aria-label={"Burn ×" + burn}
          title="Burn · 3% max HP per stack next turn, then one expires"
        >
          <Flame size={13} fill="currentColor" />
          {burn}
        </span>
      )}
    </span>
  );
}

type Props = {
  fight: Fight;
  stage: number;
  mode: string;
  title: string;
  chapter: number;
  finish: () => void;
};
export function Battle({ fight, stage, finish, mode, title, chapter }: Props) {
  const { frames, ids } = fight;
  const canvas = useRef<HTMLCanvasElement>(null);
  const [classic, switchView] = useState(false);
  const [unavailable, fail] = useState(false);
  const [ready, setReady] = useState(false);
  const [paused, pause] = useState(false);
  const [speed, setSpeed] = useState<number>(rememberedSpeed);
  const [diagonal, setDiagonal] = useState(false);
  const [zoom, setZoom] = useState(0);
  const [action, setAction] = useState(() => {
    try {
      return (
        localStorage.getItem(actionKey) === "on" &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches
      );
    } catch {
      return false;
    }
  });
  function toggleAction() {
    setAction(!action);
    try {
      localStorage.setItem(actionKey, action ? "off" : "on");
    } catch {
      /* The switch still works without browser storage. */
    }
  }
  const lens = useRef({ diagonal, zoom, action });
  const zoomBy = (delta: number) =>
    setZoom((z) => Math.max(0, Math.min(5, z + delta)));
  function cycleSpeed() {
    const next = speed === 4 ? 1 : speed * 2;
    setSpeed(next);
    try {
      localStorage.setItem(speedKey, String(next));
    } catch {
      /* Storage may be disabled. */
    }
  }
  const [step, display] = useState(0);
  const [resolved, resolve] = useState(0);
  const scene = useRef<ReturnType<typeof battlefield> | null>(null);
  const clock = useRef({ step: 0, p: 0, t: 0 });
  const state = frames[resolved],
    frame = frames[step];
  useEffect(() => {
    lens.current = { diagonal, zoom, action };
    const c = clock.current;
    scene.current?.draw(c.step, c.p, c.t, lens.current);
  }, [diagonal, zoom, action]);
  useEffect(() => {
    if (classic) return;
    let disposed = false;
    setReady(false);
    function fallback() {
      if (!disposed) {
        fail(true);
        switchView(true);
      }
    }
    const surface = canvas.current!;
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey || !e.deltaY) return;
      e.preventDefault();
      zoomBy(-Math.sign(e.deltaY));
    };
    surface.addEventListener("wheel", wheel, { passive: false });
    surface.addEventListener("webglcontextlost", fallback);
    import("./arena/battlefield")
      .then(async ({ battlefield, prepareKnights, stoneMaps }) => {
        const [maps] = await Promise.all([
          stoneMaps(),
          prepareKnights(fight.ids),
        ]);
        if (disposed) return;
        scene.current = battlefield(surface, fight, chapter, maps);
        const c = clock.current;
        scene.current.draw(c.step, c.p, c.t, lens.current);
        setReady(true);
      })
      .catch(fallback);
    return () => {
      disposed = true;
      surface.removeEventListener("wheel", wheel);
      surface.removeEventListener("webglcontextlost", fallback);
      scene.current?.dispose();
      scene.current = null;
    };
  }, [classic, fight, chapter]);
  useEffect(() => {
    if ((!classic && !ready) || paused) return;
    let id = 0,
      last = performance.now();
    const c = clock.current;
    function tick(now: number) {
      const dt = Math.min(0.18, (now - last) / 1000) * speed;
      last = now;
      c.t += dt;
      const previous = c.p;
      c.p +=
        dt /
        (c.step === 0
          ? 0.58
          : frames[c.step].burnTick
            ? 0.76
            : classic
              ? 0.77
              : 1.55);
      if (previous < 0.53 && c.p >= 0.53) resolve(c.step);
      if (c.p >= 1) {
        if (c.step === frames.length - 1) {
          finish();
          return;
        }
        c.step++;
        c.p = 0;
        display(c.step);
      }
      scene.current?.draw(c.step, c.p, c.t, lens.current);
      id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [classic, ready, paused, speed, frames, finish]);
  // A new round ends Taunt before the first hit resolves.
  const effects = (i: number) => (
    <Effects
      burn={state.burn[i]}
      taunt={state.round === frame.round && state.taunting.includes(i)}
    />
  );
  function line(start: number) {
    return (
      <div className={"lineup " + (start ? "enemy" : "")}>
        {ids.slice(start, start + 4).map((id, j) => {
          const i = start + j;
          return (
            <div
              key={i}
              className={
                "fighter " +
                (!frame.burnTick && frame.actor === i
                  ? "active"
                  : state.hp[i]
                    ? ""
                    : "fallen")
              }
            >
              <Face id={id} />
              <b>{fighterName(ids, i)}</b>
              {effects(i)}
              <meter
                min={0}
                max={frames[0].hp[i]}
                value={state.hp[i]}
                aria-label={fighterName(ids, i) + " health"}
              />
              <span>{state.hp[i]} HP</span>
              <span className="liveDamage">
                {state.totals[i].dealt.toLocaleString("en-US")} DMG
              </span>
              {classic && !!state.change[i] && (
                <strong
                  key={resolved}
                  className={state.change[i] > 0 ? "heal" : ""}
                >
                  {state.change[i] > 0 ? "+" : ""}
                  {state.change[i]}
                </strong>
              )}
            </div>
          );
        })}
      </div>
    );
  }
  return (
    <div className={"veil arena " + (classic ? "classic" : "theater")}>
      <div className="battleBar">
        <small>
          {mode === "Campaign" ? code(stage) : mode} · {title}
        </small>
        {!classic && (
          <button
            className="actionCam"
            role="switch"
            aria-label="Action camera"
            aria-checked={action}
            onClick={toggleAction}
            title="Follow attacks and shake on impact"
          >
            <span>Action camera</span>
            <i aria-hidden="true" />
          </button>
        )}
        <button disabled={unavailable} onClick={() => switchView(!classic)}>
          {classic ? (
            <>
              <Box size={16} />
              {unavailable ? "3D unavailable" : "3D view"}
            </>
          ) : (
            <>
              <LayoutGrid size={16} />
              Portraits
            </>
          )}
        </button>
      </div>
      {line(4)}
      {!classic && (
        <div className="field">
          <canvas
            ref={canvas}
            aria-label="3D battlefield"
            data-camera={diagonal ? "diagonal" : "overhead"}
            data-zoom={zoom}
          />
          {!ready && <p>Preparing battlefield…</p>}
          {ids.map((id, i) => (
            <span
              key={i}
              className={
                "unitHud" +
                (i < 4 ? " ally" : " hostile") +
                (id === 16 ? " dragon" : "") +
                (frame.actor === i && !frame.burnTick ? " acting" : "")
              }
              aria-hidden="true"
              hidden={!state.hp[i]}
            >
              {effects(i)}
              <span className="hpStrip">
                <span
                  className="hpFill"
                  style={{
                    transform: "scaleX(" + state.hp[i] / frames[0].hp[i] + ")",
                  }}
                />
                <span className="hpValue">{state.hp[i]}</span>
              </span>
            </span>
          ))}
          {ids.map((_, i) => (
            <span
              key={i}
              className={
                "impactNumber " + (frame.change[i] > 0 ? "healed" : "")
              }
            >
              {frame.change[i] > 0 ? "+" : ""}
              {frame.change[i]}
            </span>
          ))}
        </div>
      )}
      <div className="log">
        <small>Round {frame.round}</small>
        <h2>{frame.log}</h2>
        <div className="liveTotals">
          <span>
            Your party{" "}
            <b>{sideTotal(state.totals, 0).toLocaleString("en-US")}</b>
          </span>{" "}
          DMG{" "}
          <span>
            <b>{sideTotal(state.totals, 4).toLocaleString("en-US")}</b> Enemies
          </span>
        </div>
      </div>
      {line(0)}
      <div className="actions">
        <button
          aria-label={paused ? "Play" : "Pause"}
          onClick={() => pause(!paused)}
        >
          {paused ? <Play /> : <Pause />}
        </button>
        <button onClick={cycleSpeed} title="Battle speed">
          {speed}×
        </button>
        {!classic && (
          <>
            <button
              className="angle"
              aria-label="Switch camera angle"
              title="Switch camera angle"
              onClick={() => setDiagonal((v) => !v)}
            >
              <Camera size={17} />
              {diagonal ? "Diagonal" : "Overhead"}
            </button>
            <button
              aria-label="Zoom out"
              disabled={!zoom}
              onClick={() => zoomBy(-1)}
            >
              <ZoomOut size={18} />
            </button>
            <button
              aria-label="Zoom in"
              disabled={zoom === 5}
              onClick={() => zoomBy(1)}
            >
              <ZoomIn size={18} />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
