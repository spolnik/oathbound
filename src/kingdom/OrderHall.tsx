import { useRef, useState } from "react";
import { Check, Lock, X, Sparkles, ChevronRight } from "lucide-react";
import { names, rarity, roles } from "../game";
import { illustration, portrait } from "../art";
import { passives } from "../talents";
import { readSociety, houses } from "./economy";
import { scenes, seals } from "./banners";
import { callPlan, callKnight, hallTiers, type HallTier } from "./orders";
import { tiers } from "./town";
import type { World } from "./world";
import { OathCourt } from "./OathCourt";
import "./orders.css";

export function OrderHall({
  w,
  edit,
  arrive,
}: {
  w: World;
  edit: (fn: (next: World) => void) => void;
  arrive: (id: number) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const house = readSociety(w, 0).house,
    Seal = seals[house];
  const choices = hallTiers.map((t) => callPlan(w, 0, t));
  const ready = choices.findIndex((q) => q.available && q.charge >= q.cost);
  const next = choices.findIndex(
    (q) => q.signed === undefined && q.pool.length > 0,
  );
  const [tier, change] = useState<HallTier>(
    hallTiers[ready >= 0 ? ready : next] ?? 3,
  );
  const [preview, select] = useState<number>();
  const q = choices[tier - 1],
    { company, school, charge, order, locked, signed, pool } = q;
  const id = preview ?? signed ?? pool[0] ?? company[0],
    passive = passives[id];
  const reason =
    signed !== undefined
      ? names[signed] + " answered the call."
      : !pool.length
        ? "All knights in this tier have joined you."
        : locked
          ? "Build Hall of Vows " + tiers[tier] + " in your castle."
          : !q.available
            ? "Finish the current encounter."
            : undefined;
  function enlist(target?: number) {
    edit((next) => {
      const knight = callKnight(next, 0, tier, target);
      if (knight === undefined) return;
      ref.current?.close();
      arrive(knight);
    });
  }
  return (
    <>
      <button
        className="orderInvite"
        data-ready={ready >= 0}
        onClick={() => ref.current?.showModal()}
      >
        <Seal size={17} /> Faction order{" "}
        <span>
          {ready >= 0
            ? rarity[ready + 2] + " ready"
            : next < 0
              ? "Complete"
              : charge + " " + school.resource}
        </span>
        <ChevronRight size={14} />
      </button>
      <OathCourt w={w} edit={edit} />
      <dialog aria-label="Faction order" ref={ref} className="orderBook">
        <div
          className="orderCrest"
          style={{
            backgroundImage:
              "linear-gradient(90deg,#090f19fa,#090f1980),url(/" +
              scenes[house] +
              ".webp)",
          }}
        >
          <button aria-label="Close order" onClick={() => ref.current?.close()}>
            <X size={20} />
          </button>
          <div>
            <Seal size={17} />
            {houses[house].name} · {charge} {school.resource}
          </div>
          <h2>{order.name}</h2>
          <i>“{order.vow}”</i>
        </div>
        <div className="orderTabs" role="group" aria-label="Hall tier">
          {hallTiers.map((t) => {
            const p = choices[t - 1];
            return (
              <button
                key={t}
                aria-pressed={t === tier}
                onClick={() => {
                  change(t);
                  select(undefined);
                }}
              >
                {p.signed !== undefined || !p.pool.length ? (
                  <Check size={14} />
                ) : p.locked ? (
                  <Lock size={14} />
                ) : null}
                {tiers[t]} · {rarity[t + 1]}
              </button>
            );
          })}
        </div>
        <section>
          <div
            className="orderArt"
            style={illustration(id)}
            role="img"
            aria-label={names[id] + " in armor"}
          />
          <div className="orderDetails">
            <div className="orderFaces">
              {company.map((candidate) => (
                <button
                  key={candidate}
                  aria-pressed={id === candidate}
                  aria-label={"Preview " + names[candidate]}
                  onClick={() => select(candidate)}
                  style={portrait(candidate)}
                >
                  {!pool.includes(candidate) && <Check size={16} />}
                </button>
              ))}
            </div>
            <h2>{names[id]}</h2>
            <strong>
              {roles[id]}
              {!pool.includes(id) ? " · Owned" : ""}
            </strong>
            <h3>{passive.name}</h3>
            <p>{passive.text}</p>
          </div>
        </section>
        <footer>
          {reason ? (
            <strong>{reason}</strong>
          ) : (
            <div>
              <button
                disabled={charge < q.fee || !pool.includes(id)}
                onClick={() => enlist(id)}
              >
                {pool.includes(id) ? "Recruit " + names[id] : "Already owned"}
                <span>
                  {q.fee} {school.resource}
                </span>
              </button>
              {pool.length > 1 && (
                <button disabled={charge < q.cost} onClick={() => enlist()}>
                  <Sparkles size={14} /> Random · 1 of {pool.length}
                  <span>
                    {q.cost} {school.resource}
                  </span>
                </button>
              )}
            </div>
          )}
          <p>
            One new knight per Hall tier. Random draws give equal odds to
            unowned knights. Regular summon guarantees stay the same.
          </p>
          <p>{school.source}</p>
          {w.grand && !w.sides[0].society?.bond && (
            <p>
              Win a field battle or a map encounter with an order recruit and a
              companion to unlock their petition. The first eligible pair earns
              the campaign’s only vow. Replays do not count.
            </p>
          )}
        </footer>
      </dialog>
    </>
  );
}
