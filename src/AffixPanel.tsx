import { GearSelect } from "./GearSelect";
import { FinishDetail } from "./Finishing";
import { useState } from "react";
import { ArrowRight, Anvil, Dices, Flame } from "lucide-react";
import { affixName, baseMin, bestTier } from "./affixes";
import { type Gear, type Save, family, gearName, stats } from "./game";
import { previewTransfer, protectedItem, reroll, transferAffix } from "./forge";
import { Item, type Update } from "./ui";
import "./affixes.css";

const bonus = (stat: number, n: number) =>
  "+" + n + (stat < 6 ? "%" : "") + " " + stats[stat];

export function AffixPanel({
  g,
  selected,
  choose,
}: {
  g: Gear;
  selected?: number;
  choose?: (i: number) => void;
}) {
  if (!g.affixes) return null;
  return (
    <section className="affixPanel" aria-label="Equipment affixes">
      {["Prefixes", "Suffixes"].map((kind, side) => (
        <div key={kind}>
          <div className="affixTitle">
            {kind}
            <span>{Math.floor((g.subs.length + 1 - side) / 2)} / 3</span>
          </div>
          {g.affixes!.map(({ tier, boosts }, i) => {
            if (i % 2 !== side) return null;
            const [stat, total] = g.subs[i],
              low = baseMin(tier);
            const info = (
              <>
                <span className="affixLine">
                  <b>T{tier}</b>
                  {affixName(stat, i)}
                </span>
                <span className="affixStat">{bonus(stat, total)}</span>
                <span className="affixRange">
                  Base {total - boosts} ({low}–{low + 1})
                  {boosts > 0 && <em> · +{boosts} forged</em>}
                </span>
              </>
            );
            const cls = "affixStone tier" + tier;
            return choose ? (
              <button
                className={cls}
                key={i}
                aria-pressed={i === selected}
                onClick={() => choose(i)}
              >
                {info}
              </button>
            ) : (
              <div className={cls} key={i}>
                {info}
              </div>
            );
          })}
        </div>
      ))}
    </section>
  );
}

export function Reforge({
  g,
  save,
  update,
  notice,
  reset,
}: {
  g: Gear;
  save: Save;
  update: Update;
  notice: (msg: string) => void;
  reset: () => void;
}) {
  const [index, select] = useState(0);
  const [source, pick] = useState("");
  const [confirm, ask] = useState("");
  const [stat, value] = g.subs[index];
  const kind = index % 2 ? "suffix" : "prefix";
  const choices = save.gear
    .flatMap((donor, j) => {
      if (!donor.affixes || donor === g || protectedItem(save, donor))
        return [];
      return donor.affixes.flatMap((_, i) => {
        const result = previewTransfer(g, index, donor, i);
        if (!result) return [];
        const label =
          "#" +
          (save.gear.length - j) +
          " · " +
          family(donor) +
          " " +
          gearName(donor) +
          " +" +
          donor.plus;
        return [
          { key: JSON.stringify([donor.id, i]), donor, label, i, result },
        ];
      });
    })
    .sort(
      (a, b) =>
        a.result.tier - b.result.tier || b.result.value - a.result.value,
    );
  const choice = choices.find((c) => c.key === source);
  function clear() {
    ask("");
    reset();
    notice("");
  }
  return (
    <div className="reforgeGrid">
      <div className="reforgeTarget">
        <Item g={g} />
        <FinishDetail g={g} />
        <p>
          {g.locked
            ? "Unlock this item in Knights to rework it."
            : "Choose a prefix or suffix. T1 is strongest. This item accepts " +
              (bestTier(g.tier) === 5
                ? "T5 only."
                : "T" + bestTier(g.tier) + "–T5.")}
        </p>
        <AffixPanel
          g={g}
          selected={index}
          choose={
            g.locked
              ? undefined
              : (i) => {
                  clear();
                  select(i);
                  pick("");
                }
          }
        />
      </div>
      {!g.locked && (
        <section className="affixBench">
          <div className="affixAction">
            <Anvil size={16} /> {affixName(stat, index)} · {bonus(stat, value)}
          </div>
          <p>Roll a different stat. Keep the tier and value.</p>
          <button
            className="secondary"
            disabled={(save.ore ?? 0) < 4 || save.gold < 100}
            onClick={() => {
              update((s) => reroll(s, g.id, index));
              clear();
              pick("");
              notice("Rerolled " + stats[stat]);
            }}
          >
            <Dices size={16} /> Reroll · 4 ore · 100 gold
          </button>
          <div className="affixAction">
            <Flame size={16} /> Transfer a {kind}
          </div>
          <p>
            Consume one spare to take its base roll. Upgrades stay on the
            receiving item.
          </p>
          {!choices.length ? (
            <p>
              No compatible spare. The {kind} must fit the star level and can’t
              duplicate another stat. Equipped, locked and saved gear is
              protected.
            </p>
          ) : (
            <label>
              Donor item
              <GearSelect
                label="Donor item"
                value={choice?.key ?? ""}
                placeholder="Select a spare…"
                pick={(key) => {
                  clear();
                  pick(key);
                }}
                entries={choices.map(({ key, donor, result, label }) => ({
                  key,
                  gear: donor,
                  label:
                    "T" +
                    result.tier +
                    " " +
                    bonus(result.stat, result.value) +
                    " · " +
                    label,
                }))}
              />
            </label>
          )}
          {choice && (
            <>
              <div className="affixPreview">
                <span>
                  T{g.affixes![index].tier} {bonus(stat, value)}
                </span>
                <ArrowRight size={16} />
                <strong>
                  T{choice.result.tier}{" "}
                  {bonus(choice.result.stat, choice.result.value)}
                </strong>
              </div>
              <p className="affixWarning">
                Permanently destroys {choice.label}, including its other
                bonuses. No ore recovered.
                {choice.donor.rune && " Its rune mark will also be lost."}
              </p>
              <button
                className="primary"
                onClick={() => {
                  if (confirm !== source) {
                    reset();
                    ask(source);
                    return;
                  }
                  update((s) => {
                    transferAffix(s, g.id, index, choice.donor.id, choice.i);
                  });
                  clear();
                  pick("");
                  notice(
                    "Transferred " +
                      affixName(choice.result.stat, index) +
                      " · " +
                      bonus(choice.result.stat, choice.result.value),
                  );
                }}
              >
                {confirm === source
                  ? "Confirm destruction & transfer"
                  : "Transfer " + kind}
              </button>
              {confirm === source && (
                <button className="secondary" onClick={() => ask("")}>
                  Cancel transfer
                </button>
              )}
            </>
          )}
        </section>
      )}
    </div>
  );
}
