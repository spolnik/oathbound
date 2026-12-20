import { useState, useEffect } from "react";
import {
  canEquip,
  equip,
  gearName,
  mainValue,
  names,
  rarity,
  sets,
  stats,
  statText,
  type Gear,
  type Save,
} from "../game";
import { partyStats } from "../talents";
import { ceremonyCue } from "../music";
import { GearArt, type Update } from "../ui";
import { describeMark } from "./treasure";
import "./treasure.css";
export function Treasure({
  g,
  save,
  update,
}: {
  g: Gear;
  save: Save;
  update?: Update;
}) {
  const choices = [...new Set([...save.team, ...save.roster])].filter((id) =>
    canEquip(g, id),
  );
  const [who, pick] = useState(choices[0]);
  const mark = g.inscription && describeMark(g.inscription);
  useEffect(() => {
    const timer = setTimeout(
      () => ceremonyCue(g.rank >= 3 ? "crown" : "step", g.rank),
      160,
    );
    return () => clearTimeout(timer);
  }, [g.id, g.rank]);
  const old = save.gear.find((t) => t.owner === who && t.slot === g.slot);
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
    <section className={"newTreasure r" + g.rank} aria-label="Battle loot">
      <div className="relicArt">
        <GearArt g={g} />
      </div>
      <div className="relicRoll">
        <small>
          {rarity[g.rank]} · {"★".repeat(g.tier)} · {sets[g.set]}
        </small>
        <h3>
          {mark ? mark.name + " · " : ""}
          {gearName(g)}
        </h3>
        <div>
          <strong>
            +{mainValue(g)}% {stats[g.main]}
          </strong>{" "}
          {g.subs.map(([k, v]) => (
            <span key={k}>
              {" "}
              · +{v}
              {k < 6 ? "%" : ""} {stats[k]}
            </span>
          ))}
        </div>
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
      {update && (
        <div className="lootActions">
          {choices.length === 0 ? (
            "Kept in your inventory · No compatible knight yet"
          ) : g.owner !== null ? (
            "Equipped by " + names[g.owner]
          ) : (
            <>
              <select
                aria-label="Compare loot"
                value={who}
                onChange={(e) => pick(+e.target.value)}
              >
                {choices.map((id) => (
                  <option key={id} value={id}>
                    {names[id]}
                  </option>
                ))}
              </select>
              <div>
                {old && (
                  <span>
                    Replaces {sets[old.set]} +{old.plus}{" "}
                  </span>
                )}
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
