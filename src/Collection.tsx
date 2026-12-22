import { Helm } from "./Helm";
import { useCallback, useRef, useState } from "react";
import {
  Sparkles,
  FastForward,
  Play,
  X,
  BookOpen,
  RotateCcw,
  ChevronRight,
} from "lucide-react";
import {
  names,
  guarantees,
  mythicalGuarantee,
  ranks,
  rarity,
  roles,
  houses,
  house,
  duplicateXp,
  summon,
  type Save,
} from "./game";
import { Currency, RoleBadge, type Update } from "./ui";
import { illustration, portrait } from "./art";
import { passives } from "./talents";
import "./summon.css";

type Pull = ReturnType<typeof summon>[number];
function Reward({ pull }: { pull: Pull }) {
  return (
    <em>
      {pull.duplicate
        ? "+" + duplicateXp(pull.id) + " shared XP"
        : "New knight"}
    </em>
  );
}
function Detail({
  pull,
  inspect,
  deploy,
}: {
  deploy?: () => void;
  pull: Pull;
  inspect: (id: number) => void;
}) {
  const { id } = pull;
  return (
    <div className={"swornKnight r" + ranks[id]}>
      <div
        className="oathPainting"
        style={illustration(id)}
        role="img"
        aria-label={names[id] + " in armor"}
      />
      <div className="swornText">
        <small>{rarity[ranks[id]]}</small>
        <b>{names[id]}</b>
        <div className="oathRole">
          <RoleBadge id={id} />
          {roles[id]} · {houses[house[id]]}
        </div>
        <Reward pull={pull} />
        <h3>{passives[id].name}</h3>
        <p>{passives[id].text}</p>
        {deploy && !pull.duplicate && (
          <button className="link deployNow" onClick={deploy}>
            Deploy knight <ChevronRight size={16} />
          </button>
        )}
        <button className="link" onClick={() => inspect(id)}>
          View knight <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}
export function Summon({
  practice = false,
  save,
  update,
  inspect,
  assign,
  order,
}: {
  order?: (arrive: (id: number) => void) => React.ReactNode;
  assign?: (id: number) => (() => void) | undefined;
  save: Save;
  practice?: boolean;
  update: Update;
  inspect: (id: number) => void;
}) {
  const [results, reveal] = useState<Pull[]>([]);
  const [sequence, run] = useState<number[] | null>(null);
  const [group, show] = useState<number[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "fallback">(
    "loading",
  );
  const [focus, select] = useState(0);
  const info = useRef<HTMLDialogElement>(null);
  const detail = useRef<HTMLDialogElement>(null);
  const finish = useCallback(() => {
    run(null);
    show([]);
  }, []);
  const showing = results.length > 0 && !sequence;
  const count = results.filter((p) => !p.duplicate).length;
  const xp = results.reduce(
    (a, p) => a + (p.duplicate ? duplicateXp(p.id) : 0),
    0,
  );
  const left = mythicalGuarantee - (save.mythical ?? 0);
  function present(pulls: Pull[]) {
    if (!pulls.length) return;
    reveal(pulls);
    select(0);
    if (
      status !== "fallback" &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      run(pulls.map((d) => d.id));
  }
  function recruit(n: number) {
    if (sequence || save.shards < n * 100) return;
    update((s) => present(summon(s, n)));
  }
  return (
    <main
      className={
        "chapel " + (showing ? "revealed" : sequence ? "invoking" : "waiting")
      }
    >
      <div className="ritualStage">
        <Helm {...{ sequence, show, status, setStatus }} done={finish} />
        {sequence && group.length > 0 && (
          <div
            className={"arrivalNames" + (group.length === 1 ? " solo" : "")}
            key={group[0]}
            aria-live="polite"
          >
            {group.map((i) => {
              const id = sequence[i];
              return (
                <div className={"r" + ranks[id]} key={i}>
                  <small>{rarity[ranks[id]]}</small>
                  <h2>{names[id]}</h2>
                  <span>
                    {roles[id]}
                    {group.length === 1 ? " · " + houses[house[id]] : ""}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
      <div className="chapelHeading">
        <small>
          {practice
            ? "Kingdoms · Practice"
            : sequence
              ? results.length
                ? "The oath is sworn"
                : "Free preview"
              : showing
                ? "The oath is sworn"
                : "Summon knights"}
        </small>
        {!sequence && (
          <h1>
            {showing
              ? results.length === 1
                ? "The chosen knight"
                : "Summoned knights"
              : "Hall of Vows"}
          </h1>
        )}
        {!showing &&
          !sequence &&
          order?.((id) => present([{ id, duplicate: false }]))}
        {practice && !sequence && (
          <p className="practiceNote">
            Free summons · Nothing carries into your campaigns.
          </p>
        )}
        {showing && results.length > 1 && (
          <p>
            {count} new · {xp.toLocaleString("en-US")} shared XP
          </p>
        )}
      </div>
      {showing && (
        <div className="rewardsGrid">
          {results.length === 1 ? (
            <div className="reveal">
              <Detail
                pull={results[0]}
                inspect={inspect}
                deploy={assign?.(results[0].id)}
              />
            </div>
          ) : (
            results.map((pull, i) => {
              const id = pull.id;
              return (
                <button
                  key={i}
                  className={"oathCard reveal r" + ranks[id]}
                  style={{ animationDelay: i * 0.055 + "s" }}
                  onClick={() => {
                    select(i);
                    detail.current?.showModal();
                  }}
                >
                  <span className="oathArt" style={portrait(id)} />
                  <RoleBadge id={id} />
                  <small>{rarity[ranks[id]]}</small>
                  <b>{names[id]}</b>
                  <Reward pull={pull} />
                </button>
              );
            })
          )}
        </div>
      )}
      {sequence ? (
        <button className="skipRite" onClick={finish}>
          Skip <FastForward size={15} />
        </button>
      ) : (
        <div className="altar">
          <div className="pity">
            <h3>
              Epic+ in {guarantees(save).epic - save.epic} · Legendary in{" "}
              {guarantees(save).legend - save.legend} or better
            </h3>
            <p className="mythicPity">
              Mythical · Flamus 0.01% · Guaranteed within {left}{" "}
              {left === 1 ? "summon" : "summons"}
            </p>
          </div>
          <div className="callButtons">
            {[1, 10].map((n) => (
              <button
                key={n}
                disabled={save.shards < n * 100}
                onClick={() => recruit(n)}
              >
                <Sparkles size={17} /> Summon ×{n}
                {!practice && <Currency id={7} n={100 * n} />}
              </button>
            ))}
          </div>
          <div className="vowLinks">
            {showing && (
              <button onClick={() => reveal([])}>
                <RotateCcw size={14} /> Back to helm
              </button>
            )}
            {status === "ready" && (!practice || showing) && (
              <button
                onClick={() => run(showing ? results.map((d) => d.id) : [11])}
              >
                <Play size={14} />
                {showing ? "Replay" : "Free preview"}
              </button>
            )}
            <button onClick={() => info.current?.showModal()}>
              <BookOpen size={15} /> Odds & rules
            </button>
          </div>
          {status === "fallback" && (
            <p>3D is unavailable. Summons reveal instantly.</p>
          )}
        </div>
      )}
      <dialog ref={info} className="vowDialog odds" aria-label="Summon odds">
        <button
          className="vowClose"
          aria-label="Close odds"
          onClick={() => info.current?.close()}
        >
          <X />
        </button>
        <small>Hall of Vows</small>
        <h2>Summon odds</h2>
        {rarity.map((r, i) => (
          <div key={r} className={"between r" + i}>
            <span>{r}</span>
            <strong>{[39.99, 35, 20, 4, 1, 0.01][i]}%</strong>
          </div>
        ))}
        <p>
          Every {guarantees(save).epic} summons guarantee an Epic or better.
          Every {guarantees(save).legend}
          guarantee a Legendary or better. Flamus is guaranteed within 1,000.
          Each counter resets when its requirement is met.
        </p>
        <p>
          Duplicates give shared XP.{" "}
          {save.kingdom
            ? "Claim gem towers for daily gems. Guaranteed draws favor missing knights of the rolled rarity."
            : "Earn gems in the Tower."}{" "}
          {practice
            ? "Practice knights, XP and guarantees reset when you leave."
            : "Previews and replays are free."}
        </p>
      </dialog>
      <dialog ref={detail} className="vowDialog" aria-label="Summoned knight">
        <button
          className="vowClose"
          aria-label="Close knight"
          onClick={() => detail.current?.close()}
        >
          <X />
        </button>
        {results.length > 1 && results[focus] && (
          <Detail
            pull={results[focus]}
            inspect={inspect}
            deploy={assign?.(results[focus].id)}
          />
        )}
      </dialog>
    </main>
  );
}
