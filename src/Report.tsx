import { waveOf } from "./routes";
import { useState } from "react";
import { type Fight, type Totals } from "./combat";
import { Face } from "./ui";
import { names } from "./game";

const metrics = {
  dealt: "Damage dealt",
  taken: "Damage taken",
  healing: "Healing",
};
const keys = Object.keys(metrics) as (keyof Totals)[];
const format = (n: number) => n.toLocaleString("en-US");
export function fighterName(ids: number[], i: number, labels = names) {
  const id = ids[i];
  const count = ids.filter((n) => n === id).length;
  const ordinal = ids.slice(0, i + 1).filter((n) => n === id).length;
  return labels[id] + (count > 1 ? " " + ordinal : "");
}
export function sideTotal(
  totals: Totals[],
  start: number,
  key: keyof Totals = "dealt",
) {
  return totals
    .slice(start, start ? undefined : 4)
    .reduce((sum, t) => sum + t[key], 0);
}
export function Report({ fight }: { fight: Fight }) {
  const [metric, select] = useState<keyof Totals>("dealt");
  const { ids, frames } = fight;
  const { totals, round, wave, siege } = frames[frames.length - 1];
  const max = Math.max(1, ...totals.map((t) => t[metric]));
  return (
    <section className="report" aria-label="Battle report">
      <div className="between">
        <h3>Battle report</h3>Round {round}
      </div>
      <div className="metrics">
        {keys.map((k) => (
          <button key={k} aria-pressed={k === metric} onClick={() => select(k)}>
            {metrics[k]}
          </button>
        ))}
      </div>
      <div className="teams">
        {[0, 4].map((start) => (
          <div key={start} className={start ? "opposition" : "allies"}>
            <div className="sideTotal">
              <span>{start ? "Enemies" : "Your party"}</span>
              <b>{format(sideTotal(totals, start, metric))}</b>
            </div>
            {metric === "dealt" &&
              !!siege?.towerDamage &&
              (start === 4) === siege.friendly && (
                <small>
                  Includes {format(siege.towerDamage)} tower damage credited to
                  the defending captains
                </small>
              )}
            {ids.slice(start, start ? undefined : 4).map((id, j) => {
              const i = start + j;
              if (wave && waveOf(i) > wave) return null;
              const value = totals[i][metric];
              return (
                <div className="score" key={i}>
                  <Face id={id} label={fight.labels?.[id]} black={fight.hard} />
                  <div>
                    <div className="scoreLabel">
                      <span>{fighterName(ids, i, fight.labels)}</span>
                      <b>{format(value)}</b>
                    </div>
                    <div className="track">
                      <div style={{ width: (100 * value) / max + "%" }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </section>
  );
}
