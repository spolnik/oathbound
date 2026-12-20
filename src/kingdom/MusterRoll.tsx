import { useEffect, useRef, useState } from "react";
import { BookOpen, ChevronDown, Crown, Shield, Swords, X } from "lucide-react";
import {
  attributes,
  gearName,
  knightLevel,
  names,
  rarity,
  ranks,
  roles,
  sets,
} from "../game";
import { aura, synergies } from "../talents";
import { illustration } from "../art";
import { Face, GearArt } from "../ui";
import { activeId, armies, reserves } from "./armies";
import { tiers } from "./town";
import { assignRecruit, musterRoll, origins, spareKit } from "./roll";
import type { World } from "./world";
import "./muster.css";

type Order = (id: number) => void;
export function MusterRoll({
  w,
  deploy,
  inspect,
  locate,
}: {
  locate?: Order;
  w: World;
  deploy?: Order;
  inspect?: Order;
}) {
  if (!w.grand) return null;
  const p = w.sides[0],
    roster = armies(p),
    { entries, fielded, epic, legend } = musterRoll(w);
  const site = w.hall?.rescueAt;
  const milestones = [
    {
      label: "First Epic or higher",
      entry: epic,
      hint:
        w.hall?.rescued !== undefined ? (
          "Rescue already claimed before records began."
        ) : w.hall?.freed ? (
          "The wagon is open. Pick a freed knight at the tavern."
        ) : (
          <>
            Free the prisoners or pay the tavern 450 gold from day 7.
            {site !== undefined && locate && (
              <button className="link" onClick={() => locate(site)}>
                Find the wagon · {w.map[site].name}
              </button>
            )}
          </>
        ),
    },
    {
      label: "First Legendary or higher",
      entry: legend,
      hint:
        w.hall?.sworn !== undefined
          ? "Oath sworn before records began."
          : w.day < 8
            ? "The tavern opens three oath letters on day 8."
            : "Meet a demand in Legendary oaths and swear from day 21.",
    },
  ];
  return (
    <details className="musterBook">
      <summary>
        <BookOpen size={22} />
        <span>
          <b>Muster roll</b>
          <span>
            {entries.length} {entries.length === 1 ? "recruit" : "recruits"} ·{" "}
            {fielded} fought
          </span>
        </span>
        <ChevronDown size={18} />
      </summary>
      {(!w.roll || w.roll.since > 1) && (
        <p>
          {w.roll
            ? "Records begin on day " + w.roll.since + "."
            : "Earlier recruits have no dated records. The next arrival starts the roll."}
        </p>
      )}
      <div className="firstOaths">
        {milestones.map(({ label, entry, hint }) => (
          <section key={label}>
            {entry ? <Face id={entry.id} /> : <Crown size={24} />}
            <span>
              <strong>{label}</strong>
              {entry
                ? names[entry.id] + " · Day " + entry.joined
                : w.winner === undefined
                  ? hint
                  : "No recorded arrival"}
            </span>
          </section>
        ))}
      </div>
      {entries.length === 0 && (
        <p>
          Your starting knights are already sworn. New recruits appear here
          after they join.
        </p>
      )}
      {[...entries].reverse().map((e) => {
        const a = roster.find((a) => a.team.includes(e.id));
        const posted = p.garrison?.includes(e.id);
        const duty = a
          ? "Company " + tiers[a.id + 1]
          : posted
            ? "Garrison"
            : "Reserve";
        return (
          <article className={"rollEntry r" + ranks[e.id]} key={e.id}>
            <Face id={e.id} save={p.save} />
            <div>
              <b>
                {names[e.id]} · {duty}
              </b>
              <span>
                Day {e.joined} · {origins[e.origin]}
              </span>
            </div>
            <div>
              {e.first === undefined ? (
                <span className="awaiting">Awaiting first battle</span>
              ) : (
                <>
                  <span>First battle · Day {e.first}</span>
                  <span>
                    {e.victories} {e.victories === 1 ? "win" : "wins"} in{" "}
                    {e.battles} {e.battles === 1 ? "battle" : "battles"}
                  </span>
                </>
              )}
            </div>
            {!a && !posted && deploy ? (
              <button
                className="secondary"
                aria-label={"Deploy " + names[e.id]}
                onClick={() => deploy(e.id)}
              >
                Deploy
              </button>
            ) : (
              inspect && (
                <button
                  className="link"
                  aria-label={"View " + names[e.id]}
                  onClick={() => inspect(e.id)}
                >
                  View
                </button>
              )
            )}
          </article>
        );
      })}
    </details>
  );
}

export function RecruitOrders({
  w,
  id,
  apply,
  close,
}: {
  w: World;
  id: number;
  apply: (next: World) => void;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const p = w.sides[0],
    s = p.save,
    companies = armies(p);
  const [company, select] = useState(activeId(p)),
    [slot, place] = useState<number>(),
    [fit, toggle] = useState(false);
  useEffect(() => {
    const d = dialog.current!;
    d.showModal();
    return () => d.close();
  }, []);
  const army = companies.find((a) => a.id === company)!;
  const outgoing = slot === undefined ? undefined : army.team[slot];
  const kit = spareKit(w, id);
  const lineup = [...army.team];
  if (slot !== undefined) lineup[slot] = id;
  const captain = aura(lineup[0])?.[0];
  const bonds = synergies(lineup).map((b) => b.label);
  const unit = attributes(
    fit
      ? {
          ...s,
          gear: s.gear.map((g) => (kit.includes(g) ? { ...g, owner: id } : g)),
        }
      : s,
    id,
  );
  function confirm() {
    const next = structuredClone(w);
    if (slot === undefined || !assignRecruit(next, id, company, slot, fit))
      return;
    apply(next);
    close();
  }
  return (
    <dialog
      className={"recruitOrders r" + ranks[id]}
      ref={dialog}
      onCancel={close}
      aria-label={"Deploy " + names[id]}
    >
      <button
        className="exitOrders"
        onClick={close}
        aria-label="Cancel deployment"
      >
        <X />
      </button>
      <div className="recruitGrid">
        <div
          className="recruitArt"
          style={illustration(id)}
          role="img"
          aria-label={names[id]}
        />
        <section>
          <small>
            {rarity[ranks[id]]} · {roles[id]} · Level {knightLevel(s, id)}
          </small>
          <h2>{names[id]}</h2>
          <div className="recruitStats">
            <b>{unit.hp} HP</b>
            <span>
              <Swords size={14} />
              {unit.atk} ATK
            </span>
            <span>
              <Shield size={14} />
              {unit.def} DEF
            </span>
          </div>
          <h3>Choose a place in the ranks</h3>
          {companies.length > 1 && (
            <div className="recruitCompanies">
              {companies.map((a) => (
                <button
                  key={a.id}
                  aria-pressed={a.id === company}
                  onClick={() => {
                    select(a.id);
                    place(undefined);
                  }}
                >
                  Company {tiers[a.id + 1]}
                </button>
              ))}
            </div>
          )}
          <div className="recruitLine">
            {army.team.map((hero, i) => (
              <button
                key={hero}
                onClick={() => place(i)}
                aria-pressed={slot === i}
                aria-label={"Replace " + names[hero]}
              >
                <Face id={hero} save={s} />
                <span>
                  {names[hero]}
                  <em>{i === 0 ? "Captain" : roles[hero]}</em>
                </span>
              </button>
            ))}
            {army.team.length < 4 && (
              <button
                onClick={() => place(army.team.length)}
                aria-pressed={slot === army.team.length}
              >
                + Open slot
              </button>
            )}
          </div>
          {kit.length > 0 ? (
            <section className="kitChoice">
              <label>
                <input
                  type="checkbox"
                  checked={fit}
                  onChange={(e) => toggle(e.target.checked)}
                />
                Fit spare gear · {kit.length}
              </label>
              <div>
                {kit.map((g) => (
                  <span
                    key={g.id}
                    className={"r" + g.rank}
                    title={
                      rarity[g.rank] +
                      " · " +
                      sets[g.set] +
                      " " +
                      gearName(g) +
                      " +" +
                      g.plus
                    }
                  >
                    <GearArt g={g} />
                    <b>{g.tier}★</b>
                  </span>
                ))}
              </div>
              <p>
                Highest stars first. Worn items and saved sets stay in place.
              </p>
            </section>
          ) : (
            <p>No compatible spares for empty slots.</p>
          )}
          <div className="orderResult" aria-live="polite">
            {slot !== undefined && (
              <b>
                {[captain && "Captain " + captain, ...bonds]
                  .filter(Boolean)
                  .join(" · ")}
              </b>
            )}
            {slot === undefined
              ? "Pick a knight to return to reserve or fill an open slot."
              : outgoing === undefined
                ? names[id] + " joins Company " + tiers[company + 1] + "."
                : (slot === 0 ? names[id] + " takes command. " : "") +
                  names[outgoing] +
                  " returns to reserve with all gear."}
          </div>
          <button
            className="primary"
            disabled={slot === undefined || !reserves(p).includes(id)}
            onClick={confirm}
          >
            Deploy to Company {tiers[company + 1]}
          </button>
        </section>
      </div>
    </dialog>
  );
}
