import { useState, useRef, useEffect, useMemo } from "react";
import {
  Crown,
  Check,
  X,
  Handshake,
  ScrollText,
  Flame,
  Castle,
  ChevronRight,
} from "lucide-react";
import { names } from "../game";
import { portrait } from "../art";
import {
  holdings,
  ready,
  siegeWins,
  navigation,
  observed,
  type World,
} from "./world";
import {
  claims,
  chooseClaim,
  accordWins,
  pledged,
  supportsAccord,
} from "./counterclaim";
import { campaign, objective, production } from "./realms";
import { effects } from "../status";
import { heraldry, hostile, otherCourt, swornTeam } from "./diplomacy";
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
    r.rival && "Rival crown",
    r.ruler && names[r.ruler],
    r.ally !== undefined && heraldry[r.ally][0],
    ...r.trials.map((t) => trials[t][0]),
  ]
    .filter(Boolean)
    .join(" · ");
}
export function SecondReign({
  chapter,
  rules,
  count,
  apply,
}: {
  chapter: number;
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
          chapter={chapter}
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
  chapter,
  rules,
  count,
  cancel,
  apply,
}: {
  chapter: number;
  rules: Reign;
  count: number;
  cancel: () => void;
  apply: (r: Reign) => void;
}) {
  const [draft, set] = useState(() => choices(rules));
  const { ally, ruler } = draft;
  const c = campaign[chapter];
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
        <button
          className="rivalChoice"
          aria-label={"Play as " + names[c.enemy]}
          aria-pressed={!!draft.rival}
          onClick={() =>
            set({ ...draft, ruler: undefined, rival: !draft.rival })
          }
        >
          <span className="reignSeal" style={portrait(c.enemy)} />
          <span>
            <small>Rival crown · {c.citadel}</small>
            <strong>
              {names[c.enemy]} · {claims[chapter].title}
            </strong>
            <span>
              Command the eastern army from {c.citadel}. Take {c.homeland} by
              force or win the western towns over to your cause.
            </span>
          </span>
          {draft.rival ? <Check size={23} /> : <Crown size={23} />}
        </button>
        {draft.rival ? (
          <p>
            Both crowns march every day. Your first seal unlocks a royal
            decision. The rival story replaces your usual campaign events,
            dynasty letter and weekly decree. Select the crown again to switch
            back.
          </p>
        ) : (
          <>
            <h3>
              <Crown size={17} /> Choose a ruler
            </h3>
            <p>
              Your ruler takes the reserve slot and can issue one decree each
              week. Select again to keep the usual reserve.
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
          </>
        )}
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
  if (!r || (r.rival && !r.trials.length && r.ally === undefined)) return null;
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
function EstateCounter({
  w,
  locate,
}: {
  w: World;
  locate: (id: number) => void;
}) {
  const next = useMemo(() => {
    const sites = w.map.flatMap((v, id) =>
      v.owner === 1 && production[v.kind] && observed(w, 0, id) ? [id] : [],
    );
    if (!sites.length) return;
    const nav = navigation(w, 0);
    return sites
      .flatMap((id) => {
        const path = nav.plan(id);
        return path?.steps.length ? [{ id, cost: path.cost }] : [];
      })
      .sort((a, b) => a.cost - b.cost)[0];
  }, [w]);
  return next ? (
    <button className="counterEstate" onClick={() => locate(next.id)}>
      <span>Locate {w.map[next.id].name}</span> <b>{next.cost} MP</b>
      <ChevronRight size={14} />
    </button>
  ) : null;
}

export function WesternThreat({
  w,
  review,
  locate,
}: {
  w: World;
  review: () => void;
  locate: (id: number) => void;
}) {
  if (!w.mandate || !hostile(w, 0, 1)) return null;
  const [ours, enemy] = w.sides,
    c = campaign[w.chapter];
  const victories = siegeWins(w, 1),
    estates = holdings(w, 1),
    seals = enemy.seals.length;
  if (enemy.wins < victories - 3 || estates < 4 || seals < c.target - 1)
    return null;
  const armed = ready(w, 1);
  const needed = [
    enemy.wins < victories && enemy.wins + "/" + victories + " victories",
    estates < 5 && estates + "/5 estates",
    seals < c.target && seals + "/" + c.target + " seals",
  ].filter(Boolean);
  return (
    <section className="westernWarning" aria-label="Siege watch">
      <button className="westernThreat" data-ready={armed} onClick={review}>
        <Castle size={22} />
        <span>
          <strong>
            {armed
              ? c.homeland + " can besiege you"
              : c.homeland + " prepares for war"}
          </strong>
          <span>
            {armed
              ? "Seize " +
                (estates - 4) +
                (estates === 5 ? " rival estate" : " rival estates") +
                " to stop the siege."
              : needed.join(" · ")}
          </span>
          <b>
            Review gate ·{" "}
            {ours.garrison?.length
              ? ours.garrison.length + "/4 guards"
              : "Militia"}
          </b>
        </span>
        <ChevronRight size={16} />
      </button>
      {armed && <EstateCounter w={w} locate={locate} />}
    </section>
  );
}
export function RivalCouncil({
  w,
  edit,
  locate,
}: {
  w: World;
  edit: (change: (next: World) => void) => void;
  locate: (id: number) => void;
}) {
  const m = w.mandate;
  if (!m) return null;
  const story = claims[w.chapter],
    c = campaign[w.chapter],
    p = w.sides[0],
    canChoose = !m.path && !!p.seals.length;
  const [effect, help] = effects[story.effect];
  return (
    <details
      key={m.path ?? String(canChoose)}
      className="reignOrders rivalOrders"
      open={canChoose || undefined}
    >
      <summary>
        <span style={portrait(c.enemy)} className="reignSeal" />
        <b>{names[c.enemy]}</b>
        <span>
          {canChoose
            ? "Choose a path"
            : m.path === "force"
              ? "Conquest"
              : m.path === "accord"
                ? m.dawns + "/3 dawns"
                : "First seal"}
        </span>
      </summary>
      {!m.path && (
        <p>
          {canChoose
            ? "Choose once for this reign."
            : "Earn your first seal to choose a path."}{" "}
          {objective(w.chapter)} · {p.seals.length}/{c.target}
        </p>
      )}
      {m.path !== "accord" && (
        <button
          className="claimPath"
          disabled={!canChoose}
          onClick={() => edit((next) => chooseClaim(next, "force"))}
        >
          <b>{story.force}</b>{" "}
          <span>
            Besiege {c.homeland} four victories sooner · {p.wins}/
            {siegeWins(w, 0) - (m.path ? 0 : 4)} victories. {effect} for 2
            turns.
          </span>
        </button>
      )}
      {m.path !== "force" && (
        <>
          <button
            className="claimPath"
            disabled={!canChoose}
            onClick={() => edit((next) => chooseClaim(next, "accord"))}
          >
            <b>{story.demand}</b>
            <span>
              Win without a siege. Hold two western seats for three consecutive
              dawns after earning {c.target} seals and {accordWins(w)}{" "}
              victories. Allied seats count. {effect} for 1 turn.
            </span>
          </button>
          {m.path && (
            <p aria-live="polite">
              {p.wins}/{accordWins(w)} victories · {p.seals.length}/{c.target}{" "}
              seals · {pledged(w)}/2 seats
            </p>
          )}
          <div className="claimSeats">
            {m.sites.map((id) => {
              const v = w.map[id];
              return (
                <button
                  key={id}
                  onClick={() => locate(id)}
                  data-side={supportsAccord(w, id) ? 0 : v.owner}
                >
                  <b>{v.name}</b>{" "}
                  {v.owner === 0
                    ? "Yours"
                    : v.owner === 1
                      ? "Rival"
                      : v.owner === null
                        ? "Free"
                        : (supportsAccord(w, id) ? "Ally · " : "") +
                          w.sides[v.owner].court?.name}
                </button>
              );
            })}
          </div>
        </>
      )}
      <p>
        {effect} · {help}. Applies at the start of field battles.
      </p>
    </details>
  );
}
