import { useEffect, useState } from "react";
import { FastForward, Pause, Play } from "lucide-react";
import { fighterName, sideTotal } from "./Report";
import { stages, code } from "./game";
import { simulate } from "./combat";
import { Face } from "./ui";
export function Battle({
  fight,
  stage,
  finish,
}: {
  fight: ReturnType<typeof simulate>;
  stage: number;
  finish: () => void;
}) {
  const [step, setStep] = useState(0),
    [speed, setSpeed] = useState(1),
    [paused, pause] = useState(false);
  const { frames, ids } = fight,
    frame = frames[step];
  useEffect(() => {
    if (paused) return;
    const timer = setTimeout(
      () => (step === frames.length - 1 ? finish() : setStep(step + 1)),
      650 / speed,
    );
    return () => clearTimeout(timer);
  }, [step, speed, paused, frames, finish]);
  function line(start: number) {
    return (
      <div className={"lineup " + (start ? "enemy" : "")}>
        {ids.slice(start, start + 4).map((id, j) => {
          const i = start + j;
          return (
            <div
              className={
                "fighter " +
                (frame.actor === i ? "active " : frame.hp[i] ? "" : "fallen")
              }
              key={i}
            >
              <Face id={id} />
              <b>{fighterName(ids, i)}</b>
              <meter min={0} max={frames[0].hp[i]} value={frame.hp[i]} />
              {frame.hp[i]} HP
              <span className="liveDamage">
                {frame.totals[i].dealt.toLocaleString("en-US")} DMG
              </span>
              {!!frame.change[i] && (
                <strong
                  key={step}
                  className={frame.change[i] > 0 ? "heal" : ""}
                >
                  {frame.change[i] > 0 ? "+" : ""}
                  {frame.change[i]}
                </strong>
              )}
            </div>
          );
        })}
      </div>
    );
  }
  return (
    <div className="veil arena">
      <small>
        {code(stage)} · {stages[stage]}
      </small>
      {line(4)}
      <div className="log">
        <small>Round {frame.round}</small>
        <h2>{frame.log}</h2>
        <div className="liveTotals">
          <span>
            Your party{" "}
            <b>{sideTotal(frame.totals, 0).toLocaleString("en-US")}</b>
          </span>{" "}
          DMG{" "}
          <span>
            <b>{sideTotal(frame.totals, 4).toLocaleString("en-US")}</b> Enemies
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
