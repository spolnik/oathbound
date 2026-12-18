import { useEffect, useRef, useState } from "react";
import { FastForward, Pause, Play, Box, LayoutGrid } from "lucide-react";
import { fighterName, sideTotal } from "./Report";
import { code } from "./game";
import type { Fight } from "./combat";
import { Face } from "./ui";
import type { battlefield } from "./arena/battlefield";
import "./battle.css";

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
  const [speed, setSpeed] = useState(1);
  const [step, display] = useState(0);
  const [resolved, resolve] = useState(0);
  const scene = useRef<ReturnType<typeof battlefield> | null>(null);
  const clock = useRef({ step: 0, p: 0, t: 0 });
  const state = frames[resolved],
    frame = frames[step];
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
    surface.addEventListener("webglcontextlost", fallback);
    import("./arena/battlefield")
      .then(async ({ battlefield, prepareKnights }) => {
        await prepareKnights(fight.ids);
        if (disposed) return;
        scene.current = battlefield(surface, fight, chapter);
        const c = clock.current;
        scene.current.draw(c.step, c.p, c.t);
        setReady(true);
      })
      .catch(fallback);
    return () => {
      disposed = true;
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
      c.p += dt / (c.step === 0 ? 0.58 : classic ? 0.77 : 1.55);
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
      scene.current?.draw(c.step, c.p, c.t);
      id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [classic, ready, paused, speed, frames, finish]);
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
                (frame.actor === i ? "active" : state.hp[i] ? "" : "fallen")
              }
            >
              <Face id={id} />
              <b>{fighterName(ids, i)}</b>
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
          <canvas ref={canvas} aria-label="3D battlefield" />
          {!ready && <p>Preparing battlefield…</p>}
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
        <button onClick={() => setSpeed(speed === 4 ? 1 : speed * 2)}>
          {speed}×
        </button>
        <button onClick={finish}>
          Skip <FastForward size={16} />
        </button>
      </div>
    </div>
  );
}
