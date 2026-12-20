import { useState, useRef, useEffect } from "react";
import { Crown, Check, X, Handshake, ScrollText, Flame } from "lucide-react";
import { names } from "../game";
import { portrait } from "../art";
import type { World } from "./world";
import { heraldry, otherCourt, swornTeam } from "./diplomacy";
import {
  choices,
  hasRules,
  edicts,
  edictBlock,
  issueEdict,
  trialKeys,
  trials,
  rulers,
  type Reign,
} from "./reign";
import "./reign.css";

export function summaryOf(r: Reign) {
  return [
    r.ruler && names[r.ruler],
    r.ally !== undefined && heraldry[r.ally][0],
    ...r.trials.map((t) => trials[t][0]),
  ]
    .filter(Boolean)
    .join(" · ");
}
export function SecondReign({
  rules,
  count,
  apply,
}: {
  rules: Reign;
  count: number;
  apply: (r: Reign) => void;
}) {
  const [open, show] = useState(false);
  return (
    <>
      <button
        className="reignEntry"
        onClick={() => show(true)}
        aria-label="Second Reign"
      >
        <Crown size={24} />
        <span>
          <b>Second Reign</b>
          <span>
            {summaryOf(rules) ||
              "Choose a ruler, an ally and optional challenges"}
          </span>
        </span>
        <span>{hasRules(rules) ? "Edit" : "Explore"}</span>
      </button>
      {open && (
        <ReignDialog
          rules={rules}
          count={count}
          cancel={() => show(false)}
          apply={(r) => {
            apply(r);
            show(false);
          }}
        />
      )}
    </>
  );
}
function ReignDialog({
  rules,
  count,
  cancel,
  apply,
}: {
  rules: Reign;
  count: number;
  cancel: () => void;
  apply: (r: Reign) => void;
}) {
  const [draft, set] = useState(() => choices(rules));
  const { ally, ruler } = draft;
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      className="reignBook"
      ref={ref}
      onCancel={cancel}
      aria-label="Second Reign"
    >
      <div className="reignHead">
        <div>
          <small>Victory unlocked</small>
          <h2>Second Reign</h2>
        </div>
        <button onClick={cancel} aria-label="Cancel Second Reign">
          <X size={21} />
        </button>
      </div>
      <div className="reignScroll">
        <h3>
          <Crown size={17} /> Choose a ruler
        </h3>
        <p>
          Your ruler takes the reserve slot and can issue one decree each week.
          Select again to keep the usual reserve.
        </p>
        <div className="reignCourt">
          {rulers.map((id) => (
            <button
              key={id}
              aria-label={"Crown " + names[id]}
              aria-pressed={id === ruler}
              onClick={() =>
                set({ ...draft, ruler: id === ruler ? undefined : id })
              }
            >
              <div className="reignCrop">
                <div className="reignPortrait" style={portrait(id)} />
              </div>
              {id === ruler && <Check size={19} />}
              <strong>{names[id]}</strong>
              <span>{edicts[id][0]}</span>
              <p>{edicts[id][2]}</p>
              <em>{edicts[id][1]}</em>
            </button>
          ))}
        </div>
        <h3>
          <Handshake size={18} /> Starting alliance
        </h3>
        <div className="reignTreaty">
          <select
            aria-label="Starting ally"
            value={ally ?? ""}
            onChange={(e) =>
              set({
                ...draft,
                ally:
                  e.target.value === "" ? undefined : Number(e.target.value),
              })
            }
          >
            <option value="">No sworn ally</option>
            {heraldry.map(([name], i) => (
              <option key={i} value={i}>
                {name} · {names[swornTeam(i)[0]]}
              </option>
            ))}
          </select>
          <p>
            {ally === undefined ? (
              "Invite a court to join you. Your rival will call on its sworn enemy."
            ) : (
              <>
                Your rival starts with <b>{heraldry[otherCourt(ally)][0]}</b>.
                Both alliances share scouting, battlefield support and 35 gold a
                day. {count < 4 && "This raises the kingdom count to four."}
              </>
            )}
          </p>
        </div>
        <h3>
          <Flame size={17} /> Challenges
        </h3>
        <div className="reignTrials">
          {trialKeys.map((t) => (
            <label key={t}>
              <input
                type="checkbox"
                checked={draft.trials.includes(t)}
                onChange={(e) =>
                  set({
                    ...draft,
                    trials: e.target.checked
                      ? [...draft.trials, t]
                      : draft.trials.filter((key) => key !== t),
                  })
                }
              />
              <span>
                <b>{trials[t][0]}</b>
                <span>{trials[t][1]}</span>
              </span>
            </label>
          ))}
        </div>
      </div>
      <div className="reignSign">
        <button onClick={() => set(choices())}>Reset choices</button>
        <button className="primary" onClick={() => apply(draft)}>
          Confirm choices
        </button>
      </div>
    </dialog>
  );
}

export function ReignOrders({
  w,
  edit,
}: {
  w: World;
  edit: (change: (next: World) => void) => void;
}) {
  const r = w.reign;
  if (!r) return null;
  const id = r.ruler,
    block = edictBlock(w);
  return (
    <details className="reignOrders">
      <summary>
        {id ? (
          <span style={portrait(id)} className="reignSeal" />
        ) : (
          <ScrollText size={18} />
        )}
        <b>{id ? names[id] + " · " + edicts[id][0] : "Second Reign"}</b>
        <span>
          {id
            ? r.issued === Math.ceil(w.day / 7)
              ? "Spent"
              : block
                ? "Details"
                : "Ready"
            : "Terms"}
        </span>
      </summary>
      {id && (
        <>
          <p>{edicts[id][2]} One decree per week across all companies.</p>
          <button
            className="secondary"
            disabled={!!block}
            onClick={() => edit(issueEdict)}
          >
            {block ?? "Issue decree · " + edicts[id][1]}
          </button>
        </>
      )}
      {r.ally !== undefined && (
        <p>
          Starting ally · {heraldry[r.ally][0]}
          <br />
          Rival’s starting ally · {heraldry[otherCourt(r.ally)][0]}
        </p>
      )}
      {r.trials.map((t) => (
        <p key={t}>
          <b>{trials[t][0]}</b> · {trials[t][1]}
        </p>
      ))}
    </details>
  );
}
