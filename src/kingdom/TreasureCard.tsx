import { RuneDetail, RuneChanges } from "../RuneBench";
import { FinishDetail } from "../Finishing";
import { AffixPanel } from "../AffixPanel";
import { ChevronDown, X } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import {
  canEquip,
  equip,
  gearName,
  sets,
  weaponSlot,
  mainValue,
  names,
  rarity,
  family,
  isRing,
  ringSeat,
  signature,
  stats,
  statText,
  type Gear,
  type Save,
} from "../game";
import { RingPicker, LockGear, lostPair } from "../GearChoice";
import { InspectTreasure } from "../Hoard";
import { partyStats } from "../talents";
import { ceremonyCue } from "../music";
import { Face, GearArt, type Update } from "../ui";
import { describeMark } from "./treasure";
import "./treasure.css";
import { CutDetail } from "../Goldsmith";
export function Treasure({
  g,
  save,
  update,
  preferred,
  featured = false,
}: {
  preferred?: number;
  featured?: boolean;
  g: Gear;
  save: Save;
  update?: Update;
}) {
  const choices = [...new Set([...save.team, ...save.roster])].filter((id) =>
    canEquip(g, id),
  );
  const [selected, pick] = useState(preferred ?? choices[0]);
  const who = choices.includes(selected) ? selected : choices[0];
  const recipients = useRef<HTMLDialogElement>(null);
  const mark = g.inscription && describeMark(g.inscription);
  useEffect(() => {
    if (featured) return;
    const timer = setTimeout(
      () =>
        ceremonyCue(
          g.ancient || g.treasure || g.jewel || g.rank >= 3 ? "crown" : "step",
          g.rank,
        ),
      g.treasure ? 540 : g.jewel ? 920 : 160,
    );
    return () => clearTimeout(timer);
  }, [featured, g.id, g.rank, g.treasure, g.jewel, g.ancient]);
  const [choice, choose] = useState<number>();
  const [inspect, show] = useState(false);
  const seat = ringSeat(save, who, g, choice);
  const old = save.gear.find((t) => t.owner === who && t.slot === seat);
  const fields = [
    "def",
    "atk",
    "hp",
    "speed",
    "crit",
    "damage",
    "accuracy",
    "resistance",
  ] as const;
  function compare() {
    const preview = { ...save, gear: save.gear.map((t) => ({ ...t })) };
    equip(
      preview,
      preview.gear.find((t) => t.id === g.id)!,
      who,
      seat,
    );
    const a = partyStats(save, who),
      b = partyStats(preview, who);
    return fields.map((f, i) => {
      const n = b[f] - a[f];
      const delta = statText(i, n, true);
      return delta ? (
        <b className={n < 0 ? "dropLoss" : "dropGain"} key={f}>
          {stats[i]} {delta}
        </b>
      ) : null;
    });
  }
  return (
    <section
      data-ancient={g.ancient}
      data-rite={g.corruption?.rite}
      className={"newTreasure r" + g.rank}
      aria-label="Battle loot"
    >
      <div className="relicArt">
        <GearArt g={g} />
      </div>
      <div className="relicRoll">
        <small>
          {rarity[g.rank]} · {"★".repeat(g.tier)} · {family(g)}
        </small>
        <h3>
          {mark ? mark.name + " · " : ""}
          {gearName(g)}
        </h3>
        <div>
          <strong>
            +{mainValue(g)}% {stats[g.main]}
          </strong>{" "}
          {!g.affixes &&
            g.subs.map(([k, v]) => (
              <span key={k}>
                {" "}
                · +{v}
                {k < 6 ? "%" : ""} {stats[k]}
              </span>
            ))}
        </div>
        <FinishDetail g={g} />
        <RuneDetail g={g} save={save} />
        {g.jewel && (
          <p>
            <CutDetail g={g} />
          </p>
        )}
        {g.treasure && <p>{signature(g)}</p>}
        {g.treasure && g.slot === weaponSlot && (
          <p>
            <em>{sets[g.set]} set</em> · Find matching armor or plan gauntlets
            in the Forge.
          </p>
        )}
        {mark && (
          <p>
            {mark.effect}{" "}
            <em>
              {mark.max === g.inscription!.value
                ? "Perfect roll"
                : mark.min + "–" + mark.max + "%"}
            </em>
          </p>
        )}
      </div>
      {g.affixes && <AffixPanel g={g} />}
      {(g.treasure || g.jewel) && (
        <>
          <div className="lootActions">
            {!featured && (
              <button onClick={() => show(!inspect)}>
                {inspect ? "Close 3D" : "Inspect in 3D"}
              </button>
            )}
            {update && <LockGear g={g} update={update} />}
          </div>
          {inspect && (
            <InspectTreasure
              discovery
              id={g.treasure ?? g.jewel!}
              regalia={g.regalia}
            />
          )}
          {update && g.owner === null && isRing(g.slot) && (
            <RingPicker save={save} who={who} value={seat} onChange={choose} />
          )}
        </>
      )}
      {update && (
        <div className="lootActions">
          {g.affixes && <LockGear g={g} update={update} />}
          {choices.length === 0 ? (
            "Kept in your inventory · No compatible knight yet"
          ) : g.owner !== null ? (
            <span className="recipient">
              <Face id={g.owner} />
              Equipped by {names[g.owner]}
            </span>
          ) : (
            <>
              <button
                className="recipient"
                aria-haspopup="dialog"
                aria-label={"Compare loot · " + names[who]}
                onClick={() => recipients.current?.showModal()}
              >
                <Face id={who} />
                {names[who]} <ChevronDown size={14} />
              </button>
              <dialog
                ref={recipients}
                className="lootRoster"
                aria-label="Compare loot"
              >
                <header>
                  <h2>Choose a knight</h2>
                  <button
                    aria-label="Close knight list"
                    onClick={() => recipients.current?.close()}
                  >
                    <X size={18} />
                  </button>
                </header>
                <section>
                  {choices.map((id) => {
                    const worn = save.gear.find(
                      (t) =>
                        t.owner === id &&
                        t.slot === ringSeat(save, id, g, undefined),
                    );
                    return (
                      <button
                        key={id}
                        aria-pressed={id === who}
                        aria-label={names[id]}
                        onClick={() => {
                          pick(id);
                          choose(undefined);
                          recipients.current?.close();
                        }}
                      >
                        <Face id={id} save={save} />
                        <span>
                          {names[id]}
                          <small>
                            {worn
                              ? gearName(worn) + " +" + worn.plus
                              : "Empty slot"}
                          </small>
                        </span>
                      </button>
                    );
                  })}
                </section>
              </dialog>
              <div>
                {old && (
                  <span>
                    Replaces{" "}
                    {old.treasure || old.jewel ? gearName(old) : family(old)} +
                    {old.plus} {lostPair(save, who, g, old)}{" "}
                  </span>
                )}
                <RuneChanges {...{ save, g }} knight={who} />
                {compare()}
              </div>
              <button
                className="secondary"
                onClick={() =>
                  update((s) =>
                    equip(
                      s,
                      s.gear.find((t) => t.id === g.id)!,
                      who,
                      seat,
                    ),
                  )
                }
              >
                Equip now
              </button>
            </>
          )}
        </div>
      )}
    </section>
  );
}
