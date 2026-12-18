import { Helm } from "./Helm";
import { useCallback, useState } from "react";
import { Sparkles, FastForward, Play } from "lucide-react";
import {
  names,
  mythicalGuarantee,
  ranks,
  rarity,
  duplicateXp,
  summon,
  type Save,
} from "./game";
import { Currency, Face, type Update } from "./ui";
import "./summon.css";

export function Summon({ save, update }: { save: Save; update: Update }) {
  const [results, reveal] = useState<ReturnType<typeof summon>>([]);
  const [sequence, run] = useState<number[] | null>(null);
  const [group, show] = useState<number[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "fallback">(
    "loading",
  );
  const finish = useCallback(() => {
    run(null);
    show([]);
  }, []);
  const showing = results.length > 0 && !sequence;
  function recruit(n: number) {
    if (sequence || save.shards < n * 100) return;
    update((s) => {
      const pulls = summon(s, n);
      reveal(pulls);
      if (
        status !== "fallback" &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches
      )
        run(pulls.map((d) => d.id));
    });
  }
  return (
    <main className={"chapel " + (showing ? "revealed" : "")}>
      <div className="chapelHeading">
        <small>Hall of vows</small>
        <h1>
          {showing
            ? "Summoned knights"
            : sequence
              ? results.length
                ? "The oath is sworn"
                : "Summon preview"
              : "Summon knights"}
        </h1>
      </div>
      <div className="ritualStage">
        <Helm {...{ sequence, show, status, setStatus }} done={finish} />
        {sequence && group.length > 0 && (
          <div className="arrivalNames" key={group[0]}>
            {group.map((i) => {
              const id = sequence[i];
              return (
                <div className={"r" + ranks[id]} key={i}>
                  <small>{rarity[ranks[id]]}</small>
                  <h2>{names[id]}</h2>
                </div>
              );
            })}
          </div>
        )}
      </div>
      {showing && (
        <div className="gallery rewardsGrid">
          {results.map(({ id, duplicate }, i) => (
            <div
              className={"card reveal r" + ranks[id]}
              key={i}
              style={{ animationDelay: i * 0.055 + "s" }}
            >
              <Face id={id} />
              <b>{names[id]}</b>
              <em>
                {duplicate
                  ? "+" + duplicateXp(id) + " shared XP"
                  : "New · " + rarity[ranks[id]]}
              </em>
            </div>
          ))}
        </div>
      )}
      <div className="altar">
        {sequence ? (
          <div className="actions">
            <button className="secondary" onClick={finish}>
              Skip <FastForward size={15} />
            </button>
          </div>
        ) : (
          <>
            <h3>
              Epic+ in {10 - save.epic} · Legendary in {80 - save.legend} or
              better
            </h3>
            <div className="actions">
              {[1, 10].map((n) => (
                <button
                  key={n}
                  className="primary"
                  disabled={save.shards < n * 100}
                  onClick={() => recruit(n)}
                >
                  <Sparkles size={16} /> Summon ×{n}
                  <Currency id={7} n={100 * n} />
                </button>
              ))}
            </div>
            <p className="mythicPity">
              Mythical · Flamus 0.01% · Guaranteed within{" "}
              {mythicalGuarantee - (save.mythical ?? 0)}{" "}
              {(save.mythical ?? 0) === mythicalGuarantee - 1
                ? "summon"
                : "summons"}
            </p>
            <p>
              Common 39.99% · Uncommon 35% · Rare 20% · Epic 4% · Legendary 1%
            </p>
            <p>Duplicates give shared XP. Earn gems in the Tower.</p>
            {showing ? (
              <div className="actions">
                <button className="link" onClick={() => reveal([])}>
                  Back to helm
                </button>
                {status === "ready" && (
                  <button
                    className="link"
                    onClick={() => run(results.map((d) => d.id))}
                  >
                    <Play size={14} /> Replay
                  </button>
                )}
              </div>
            ) : status === "ready" ? (
              <button className="link" onClick={() => run([11])}>
                <Play size={14} /> Free preview
              </button>
            ) : status === "fallback" ? (
              <p>3D is unavailable. Summons reveal instantly.</p>
            ) : null}
          </>
        )}
      </div>
    </main>
  );
}
