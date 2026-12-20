import { KarthArt } from "./DeepRails";
import { names } from "../game";
import { Face } from "../ui";
import { nameOf } from "./diplomacy";
import type { World, TurnStep } from "./world";
import "./turn.css";
export function TurnBanner({ w, phase }: { w: World; phase: TurnStep }) {
  const rivals = w.sides.flatMap((p, i) => (i && !p.court?.fallen ? [i] : []));
  return (
    <div
      className={"turnVeil" + (phase.travel ? " riding" : "")}
      role="status"
      aria-live="polite"
    >
      <div className="turnBanner">
        {phase.rail ? <KarthArt cell={8} /> : <Face id={phase.captain} />}
        <div>
          <small>
            {phase.rail || phase.ash
              ? "Dawn · Day " + (w.day + 1)
              : "Enemy turn · " + nameOf(w, phase.side)}
          </small>
          <strong>
            {phase.ash
              ? "Ash winds"
              : phase.rail
                ? "Deep rails"
                : names[phase.captain]}
          </strong>
          <span>{phase.action}</span>
        </div>
        <div className="turnSequence" aria-hidden="true">
          {rivals.map((i) => (
            <i
              key={i}
              className={
                i === phase.side ? "active" : i < phase.side ? "done" : ""
              }
            />
          ))}
        </div>
        <div className="turnPulse" />
      </div>
    </div>
  );
}
