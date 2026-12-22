import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Gem, GitFork, Link2, ShieldCheck, X } from "lucide-react";
import { kit } from "../abilities";
import { forks, readBuild, schools, stones } from "../builds";
import {
  attributes,
  family,
  mainValue,
  gearName,
  gearSlots,
  names,
  rarity,
  roles,
  stats,
  statText,
  type Save,
} from "../game";
import { activeOn, patterns } from "../runework";
import { Face, GearArt, type Update } from "../ui";
import {
  applyOutfit,
  freeOrders,
  outfit,
  runeOffer,
  type OutfitOrders,
} from "./outfit";
import "./outfit.css";

export function PrepareCompany({
  save,
  update,
}: {
  save: Save;
  update: Update;
}) {
  const [open, show] = useState(false);
  const count = save.gear.filter(
    (g) => g.owner !== null && save.team.includes(g.owner),
  ).length;
  return (
    <>
      <button className="outfitOpen" onClick={() => show(true)}>
        <ShieldCheck size={16} /> Prepare company{" "}
        <span>
          {count}/{save.team.length * gearSlots.length} slots
        </span>
      </button>
      {open &&
        createPortal(
          <OutfitPanel save={save} close={() => show(false)} update={update} />,
          document.body,
        )}
    </>
  );
}

function OutfitPanel({
  save,
  close,
  update,
}: {
  save: Save;
  close: () => void;
  update: Update;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [toggles, toggle] = useState(freeOrders);
  const [choice, select] = useState("");
  const [exclude, omit] = useState<number[]>([]);
  const [gear, inspect] = useState<string>();
  const preview = useMemo(
    () => outfit(save, { ...toggles, exclude }),
    [save, toggles, exclude],
  );
  const { members, next } = preview;
  const offers = members.flatMap(({ id }) =>
    (save.runeBook ?? []).flatMap((pattern) => {
      const offer = runeOffer(next, id, pattern);
      return offer ? [{ pattern, id, offer, key: id + "-" + pattern }] : [];
    }),
  );
  const selected = offers.find((o) => o.key === choice);
  const { gold, ore } = selected?.offer ?? { gold: 0, ore: 0 };
  const affordable = save.gold >= gold && (save.ore ?? 0) >= ore;
  const changes = preview.changes + Number(!!selected);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  function apply() {
    if (!affordable || !changes) return;
    const orders: OutfitOrders = {
      ...toggles,
      exclude,
      rune: selected && { id: selected.id, pattern: selected.pattern },
    };
    update((s) => applyOutfit(s, orders));
    close();
  }
  return (
    <dialog
      className="outfitPanel"
      aria-label="Prepare company"
      ref={ref}
      onCancel={close}
    >
      <header>
        <div>
          <small>Field command · {names[save.team[0]]}</small>
          <h2>Prepare company</h2>
        </div>
        <button aria-label="Close preparation" onClick={close}>
          <X size={21} />
        </button>
      </header>
      <div className="outfitBody">
        <p>
          Fill empty slots without replacing worn items, paths or gems. Uncheck
          a knight to leave their build untouched.
        </p>
        <div className="outfitFilters">
          {(
            [
              ["equipment", "Spare gear"],
              ["paths", "Specializations"],
              ["gems", "Skill gems"],
            ] as const
          ).map(([key, title]) => (
            <button
              key={key}
              aria-pressed={toggles[key]}
              onClick={() => {
                toggle({ ...toggles, [key]: !toggles[key] });
                select("");
              }}
            >
              <i>{toggles[key] && <Check size={14} />}</i>
              {title}
            </button>
          ))}
        </div>
        <section className="outfitMembers">
          {save.team.map((id) => {
            const included = !exclude.includes(id);
            const { added, path, gems } = members.find((m) => m.id === id) ?? {
              added: [],
              gems: [],
              path: undefined,
            };
            const detail = added.find((g) => g.id === gear);
            const before = attributes(save, id),
              after = attributes(next, id),
              role = roles[id];
            const school = schools[role],
              existing = readBuild(save).paths[id];
            const worn = next.gear.filter((g) => g.owner === id).length;
            return (
              <article key={id} aria-label={names[id]} data-included={included}>
                <div className="outfitHero">
                  <Face id={id} save={save} />
                  <button
                    className="outfitInclude"
                    aria-label={"Include " + names[id]}
                    aria-pressed={included}
                    onClick={() => {
                      select("");
                      omit(
                        included
                          ? [...exclude, id]
                          : exclude.filter((n) => n !== id),
                      );
                    }}
                  >
                    {included && <Check size={16} />}
                  </button>
                  <div>
                    <small>
                      {role} · {worn}/{gearSlots.length} slots
                    </small>
                    <h3>{names[id]}</h3>
                    <div className="outfitStats">
                      {(
                        [
                          "def",
                          "atk",
                          "hp",
                          "speed",
                          "crit",
                          "damage",
                          "accuracy",
                          "resistance",
                        ] as const
                      ).map((stat, i) => {
                        const delta = statText(
                          i,
                          after[stat] - before[stat],
                          true,
                        );
                        return delta ? (
                          <span key={stat}>
                            {stats[i]} {delta}
                          </span>
                        ) : null;
                      })}
                    </div>
                  </div>
                </div>
                {added.length > 0 && (
                  <div className="outfitGear">
                    {added.map((g) => (
                      <button
                        className={"item r" + g.rank}
                        key={g.id}
                        aria-expanded={gear === g.id}
                        onClick={() =>
                          inspect(gear === g.id ? undefined : g.id)
                        }
                        title={
                          rarity[g.rank] +
                          " · " +
                          (gearName(g) ?? gearSlots[g.slot]) +
                          " · " +
                          g.tier +
                          "★ +" +
                          g.plus
                        }
                        aria-label={gearSlots[g.slot]}
                      >
                        <GearArt g={g} />
                      </button>
                    ))}
                  </div>
                )}
                {detail && (
                  <div className="outfitDetail">
                    <b>
                      {rarity[detail.rank]} · {detail.tier}★ · {family(detail)}{" "}
                      {gearName(detail) ?? gearSlots[detail.slot]} +
                      {detail.plus}
                    </b>
                    {[[detail.main, mainValue(detail)], ...detail.subs]
                      .map(
                        ([key, value]) =>
                          stats[key] + " " + statText(key, value, true),
                      )
                      .join(" · ")}
                  </div>
                )}
                {path && (
                  <div className="outfitEffect">
                    <GitFork size={16} />
                    <div>
                      <b>
                        {school[path.root * 3]}
                        {path.fork !== undefined &&
                          " · " + school[path.root * 3 + path.fork + 1]}
                      </b>
                      {!existing &&
                        (path.root
                          ? "Skills +12% power. "
                          : "Basic +25% power. ")}
                      {path.fork !== undefined &&
                        forks[role][path.root * 2 + path.fork]}
                    </div>
                  </div>
                )}
                {gems.map((g) => (
                  <div key={g.key} className="outfitEffect">
                    <Gem size={16} color={stones[g.kind][2]} />
                    <div>
                      <b>
                        {stones[g.kind][0]} · {kit(id)[g.skill!].name}
                      </b>
                      {stones[g.kind][1]}
                    </div>
                  </div>
                ))}
                {!added.length && !path && !gems.length && (
                  <p>
                    {included
                      ? "No free changes selected."
                      : "Keeping current build."}
                  </p>
                )}
              </article>
            );
          })}
        </section>
        {offers.length > 0 && (
          <section className="outfitRune">
            <label>
              <Link2 size={16} /> Optional rune link
              <select
                value={choice}
                onChange={(event) => select(event.target.value)}
                aria-label="Optional rune link"
              >
                <option value="">Skip carving · Free</option>
                {offers.map(({ key, id, pattern, offer }) => (
                  <option key={key} value={key}>
                    {names[id]} · {patterns[pattern].name} · {offer.gold} gold ·{" "}
                    {offer.ore} ore
                  </option>
                ))}
              </select>
            </label>
            {selected && (
              <p>
                {gearSlots[selected.offer.a.slot]} +{" "}
                {gearSlots[selected.offer.b.slot]} ·{" "}
                {patterns[selected.pattern].effect} The marks stay on these
                items even if captured.
              </p>
            )}
          </section>
        )}
        <p>
          Locked and corrupted gear stays put. Unbound weapons need a manual
          choice. Review individual skills in Knights → Mastery.
        </p>
      </div>
      <footer>
        <span aria-live="polite">
          {!affordable
            ? "Insufficient funds"
            : changes
              ? changes + (changes === 1 ? " change" : " changes")
              : "No changes"}
          {selected && (
            <small>
              Available · {save.gold} gold · {save.ore ?? 0} ore
            </small>
          )}
        </span>
        <button
          className="primary"
          onClick={apply}
          disabled={!changes || !affordable}
        >
          {selected
            ? "Apply · " + gold + " gold · " + ore + " ore"
            : "Apply for free"}
        </button>
      </footer>
    </dialog>
  );
}

// Render only after scoutClash has established the defender is visible.
// The enemy's active company may be somewhere else on the map.
export function CompareOutfits({
  ours,
  rival,
  defenders,
}: {
  ours: Save;
  rival: Save;
  defenders: number[];
}) {
  function report(s: Save, team: number[]) {
    const b = readBuild(s);
    return {
      paths: team.filter((id) => b.paths[id]).length,
      gems: b.stones.filter(
        (g) => g.owner !== undefined && team.includes(g.owner),
      ).length,
      links: team.reduce((total, id) => total + activeOn(s, id).size, 0),
    };
  }
  const left = report(ours, ours.team),
    right = report(rival, defenders);
  if (
    !left.paths &&
    !left.gems &&
    !left.links &&
    !right.paths &&
    !right.gems &&
    !right.links
  )
    return null;
  return (
    <div className="outfitCompare">
      <table aria-label="Company builds">
        <thead>
          <tr>
            <th>Company</th>
            <th>Paths</th>
            <th>Gems</th>
            <th>Links</th>
          </tr>
        </thead>
        <tbody>
          {[left, right].map((r, i) => (
            <tr key={i}>
              <th scope="row">{i ? "Rival" : "Yours"}</th>
              <td>{r.paths}</td>
              <td>{r.gems}</td>
              <td>{r.links}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <span>
        Skill paths, socketed gems and rune links can change the odds. Scouts
        leave them out of the estimate.
      </span>
    </div>
  );
}
