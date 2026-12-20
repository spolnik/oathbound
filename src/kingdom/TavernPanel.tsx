import { useEffect, useRef, useState } from "react";
import { Pin, X, Beer, Compass } from "lucide-react";
import { names, ranks, roles, rarity } from "../game";
import { portrait } from "../art";
import { kit, describe } from "../abilities";
import { conditions, enlist, pin, rescue, terms, type Offer } from "./tavern";
import type { World } from "./world";
import "./tavern.css";

const categories = {
  tavern: "Hire knights",
  rescue: "Epic rescue",
  oath: "Legendary oaths",
};
export function TavernPanel({
  w,
  apply,
  locate,
  inspect,
  assign,
}: {
  assign?: (id: number) => (() => void) | undefined;
  w: World;
  apply: (next: World) => void;
  locate: (site: number) => void;
  inspect: (id: number) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const h = w.hall,
    s = w.sides[0].save,
    site = h?.rescueAt,
    available = h?.freed && h.rescued === undefined;
  const [kind, pick] = useState<Offer>("tavern");
  const [signed, sign] = useState<number>();
  const [focus, show] = useState<number>();
  useEffect(() => {
    if (ref.current?.open) ref.current.close();
  }, [w.day]);
  if (!h?.board) return null;
  const oathReady =
    w.grand && h.oaths?.some((id) => terms(w, "oath", id) === 0);
  const chosen =
    kind === "oath" ? h.sworn : kind === "rescue" ? h.rescued : undefined;
  const list =
    kind === "tavern"
      ? h.board.ids
      : kind === "rescue"
        ? rescue(w)
        : (h.oaths ?? []);
  const member = signed ?? chosen;
  const deploy = member === undefined ? undefined : assign?.(member);
  return (
    <>
      <button
        className="innLink"
        aria-label="Tavern"
        disabled={w.pending !== undefined}
        onClick={() => {
          sign(undefined);
          pick(available ? "rescue" : oathReady ? "oath" : "tavern");
          show(undefined);
          ref.current?.showModal();
        }}
      >
        <Beer size={15} />
        Tavern
        {available
          ? " · Epic ready"
          : oathReady
            ? " · Legendary ready"
            : w.day >= (w.grand ? 8 : 21) && h.sworn === undefined
              ? " · Oaths"
              : ""}
      </button>
      <dialog className="inn" aria-label="The Crossed Stags" ref={ref}>
        <div className="innTitle">
          <small>
            Day {w.day} · {s.gold.toLocaleString("en-US")} gold
          </small>
          <h2>The Crossed Stags</h2>
          <button
            aria-label="Leave tavern"
            onClick={() => ref.current?.close()}
          >
            <X />
          </button>
        </div>
        <div className="innTabs">
          {(Object.keys(categories) as Offer[]).map((k) => (
            <button
              key={k}
              aria-pressed={kind === k}
              onClick={() => {
                pick(k);
                show(undefined);
                sign(undefined);
              }}
            >
              {categories[k]}
            </button>
          ))}
        </div>
        {member !== undefined ? (
          <div className="signed">
            <div style={portrait(member)} />
            <h2>{names[member]} joined your company</h2>
            {deploy && (
              <button
                className="secondary deployNow"
                onClick={() => {
                  ref.current?.close();
                  deploy();
                }}
              >
                Deploy knight
              </button>
            )}
            <button
              className="primary"
              onClick={() => {
                ref.current?.close();
                inspect(member);
              }}
            >
              View knight
            </button>
          </div>
        ) : (
          <>
            <div className="innRumor">
              {kind === "tavern" ? (
                "Travellers leave on day " +
                (h.board.week * 7 + 1) +
                ". Pin one to keep them another week."
              ) : kind === "rescue" ? (
                available ? (
                  "You broke the prison wagon open. Choose one knight to ride with you."
                ) : (
                  <>
                    A prison wagon left the road at dawn.{" "}
                    {site !== undefined && (
                      <button
                        className="link"
                        onClick={() => {
                          ref.current?.close();
                          locate(site);
                        }}
                      >
                        <Compass size={14} />
                        Clear {w.map[site].name}
                      </button>
                    )}{" "}
                    {w.day >= 7 || (site !== undefined && w.map[site].next > 0)
                      ? "Pay the ransom to free one captive."
                      : "A ransom broker arrives on day 7."}
                  </>
                )
              ) : w.day < 8 ? (
                "Three sealed letters await you. Return on day 8 to discover who sent them."
              ) : (
                "Meet a demand and swear one oath from day 21. The other offers will expire."
              )}
            </div>
            <div className="innBoard">
              {list.map((id, i) => {
                const cost = terms(w, kind, id),
                  taken = s.roster.includes(id),
                  pinned = h.board?.pin === id;
                const q = conditions(w)[i];
                return (
                  <article className={"r" + ranks[id]} key={id}>
                    <div className="innPortrait" style={portrait(id)} />
                    <small>
                      {rarity[ranks[id]]} · {roles[id]}
                    </small>
                    <h3>{names[id]}</h3>
                    {kind === "oath" && (
                      <p>
                        <b>{q[0]}</b>
                        <br />
                        {q[1]} · {q[2]}/{q[3]}
                      </p>
                    )}
                    <button
                      className="link"
                      aria-expanded={focus === id}
                      onClick={() => show(focus === id ? undefined : id)}
                    >
                      Skills
                    </button>
                    <div className="innActions">
                      {kind === "tavern" && !taken && (
                        <button
                          className="secondary"
                          aria-label={"Pin " + names[id]}
                          aria-pressed={pinned}
                          onClick={() => {
                            const next = structuredClone(w);
                            pin(next, id);
                            apply(next);
                          }}
                        >
                          <Pin size={16} />
                        </button>
                      )}
                      <button
                        className="primary"
                        disabled={cost === undefined || cost > s.gold}
                        onClick={() => {
                          const next = structuredClone(w);
                          if (enlist(next, kind, id)) {
                            apply(next);
                            sign(id);
                          }
                        }}
                      >
                        {taken
                          ? "Recruited"
                          : cost === undefined
                            ? kind === "rescue"
                              ? "Held captive"
                              : "Sealed"
                            : cost
                              ? cost + " gold"
                              : kind === "rescue"
                                ? "Rescue"
                                : "Swear oath"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
            {!list.length && kind !== "oath" && (
              <p>No unclaimed contracts remain.</p>
            )}
            {focus !== undefined && (
              <div className="innSkills">
                <h3>{names[focus]}</h3>
                {kit(focus).map((ability) => (
                  <p key={ability.name}>
                    <b>{ability.name}</b> · {describe(ability)}
                  </p>
                ))}
              </div>
            )}
          </>
        )}
      </dialog>
    </>
  );
}
