import { GearSelect } from "./GearSelect";
import { patterns } from "./runework";
import { useState } from "react";
import {
  ArrowRight,
  Flame,
  Shield,
  Wind,
  Hammer,
  LockKeyhole,
  Gem,
  ShieldAlert,
  Crown,
} from "lucide-react";
import {
  ancientBase,
  fates,
  fateOf,
  qualityCap,
  riteBonus,
  rites,
  riteKeys,
  type Rite,
  type Corruption,
} from "./antiquity";
import {
  family,
  gearName,
  mainValue,
  stats,
  type Gear,
  type Save,
} from "./game";
import {
  corruptGear,
  forgeCosts,
  fuse,
  fusionPiece,
  polish,
  protectedItem,
} from "./forge";
import { ceremonyCue } from "./music";
import { GearArt, type Update } from "./ui";
import "./finishing.css";

const effect = (i: number, n: number) =>
  "+" + n + (i < 6 ? "% " : " ") + stats[i];
const main = (g: Gear) => effect(g.main, mainValue(g));
export const finishLabel = (g: Gear) =>
  [g.ancient && "Ancient", g.corruption && "Corrupted"]
    .filter(Boolean)
    .join(" · ");
function consequence(g: Gear, c: Corruption) {
  const [stat, n] = riteBonus(c);
  return n
    ? effect(stat, n)
    : c.fate === "fractured"
      ? main(g) + " → " + main({ ...g, corruption: c })
      : "No stat change";
}
export function FinishDetail({ g }: { g: Gear }) {
  const base = g.ancient && ancientBase(g);
  return (
    <>
      {base && (
        <div className="oldGold">
          <Crown size={15} /> Ancient · {base[0]} · {effect(base[1], base[2])}
        </div>
      )}
      {!!g.quality && (
        <div className="polished">
          Quality +{g.quality}% · Included in main stat
        </div>
      )}
      {g.corruption && (
        <div className="bloodMark">
          <LockKeyhole size={13} /> {fateOf(g)?.name} ·{" "}
          {rites[g.corruption.rite][0]} ·{" "}
          {consequence({ ...g, corruption: undefined }, g.corruption)}
        </div>
      )}
    </>
  );
}

type Job = keyof typeof forgeCosts;
const cost = (action: Job) =>
  forgeCosts[action].ore + " ore · " + forgeCosts[action].gold + " gold";
const sigils = { flame: Flame, iron: Shield, gale: Wind };
export function Finishing({
  g,
  save,
  update,
}: {
  g: Gear;
  save: Save;
  update: Update;
}) {
  const [job, choose] = useState<Job>("polish");
  const [rite, invoke] = useState<Rite>("flame");
  const [source, pick] = useState("");
  const [armed, ask] = useState(false);
  const gold = save.gold,
    ore = save.ore ?? 0;
  const base = ancientBase(g);
  const donors =
    job === "fusion"
      ? save.gear.flatMap((t, i) =>
          g.id !== t.id && fusionPiece(save, t)
            ? [{ item: t, number: save.gear.length - i }]
            : [],
        )
      : [];
  const donor = donors.find(({ item }) => item.id === source)?.item;
  const ready = gold >= forgeCosts[job].gold && ore >= forgeCosts[job].ore;
  const blocked = protectedItem(save, g);
  const capped = (g.quality ?? 0) >= qualityCap;
  const quality = Math.min(qualityCap, (g.quality ?? 0) + 5);
  const id = g.id;
  const name = family(g) + " " + gearName(g);
  const reason = g.locked
    ? "Unlock the item in Knights first."
    : job !== "polish" && blocked
      ? "Unequip this piece and remove it from saved loadouts first."
      : "";
  function commit() {
    if (!ready || reason || g.corruption) return;
    if (job !== "polish" && !armed) {
      ask(true);
      return;
    }
    const roll = job === "corrupt" ? Math.random() : 0;
    update((s) => {
      if (job === "polish") polish(s, id);
      else if (job === "fusion") fuse(s, id, source);
      else corruptGear(s, id, rite, () => roll);
    });
    ask(false);
    pick("");
    ceremonyCue(job === "polish" ? "step" : "crown", g.rank);
  }
  return (
    <section className="finishBench" aria-label="Ancient forge">
      <div className="finishItem">
        <div
          className={"itemHalo r" + g.rank}
          data-ancient={g.ancient}
          data-rite={g.corruption?.rite}
        >
          <GearArt g={g} />
        </div>
        <div>
          <h3>
            {name} +{g.plus}
          </h3>
          <strong>{main(g)}</strong>
          <FinishDetail g={g} />
        </div>
      </div>
      {g.corruption ? (
        <div role="status" className="fateReveal">
          <b>Corrupted · {fateOf(g)?.name}</b>
          <p>
            The seal is permanent. This piece can still be equipped and traded
            between knights. Its stats can no longer be changed.
          </p>
        </div>
      ) : (
        <>
          <div
            className="forgeOrders"
            role="group"
            aria-label="Forge operation"
          >
            {(["polish", "fusion", "corrupt"] as const).map((key, i) => {
              const Icon = [Gem, Hammer, Flame][i];
              return (
                <button
                  key={key}
                  aria-pressed={job === key}
                  onClick={() => {
                    choose(key);
                    ask(false);
                    pick("");
                  }}
                >
                  <Icon size={16} />
                  {["Polish", "Fusion", "Corrupt"][i]}
                </button>
              );
            })}
          </div>
          {job === "polish" && (
            <>
              <div className="qualityBar">
                {[5, 10, 15, 20].map((n) => (
                  <span key={n} data-lit={(g.quality ?? 0) >= n}>
                    {n}%
                  </span>
                ))}
              </div>
              <p>
                Each polish adds 5% of the original main stat. Quality also
                applies to future enhancements.
              </p>
              {!capped && (
                <div className="finishDelta">
                  {main(g)} <ArrowRight size={16} />{" "}
                  <strong>{main({ ...g, quality })}</strong>
                </div>
              )}
            </>
          )}
          {job === "fusion" && (
            <>
              {g.ancient ? (
                <p role="status">
                  Ancient base complete. Your original rolls, enhancements and
                  inscription are intact.
                </p>
              ) : g.rank !== 4 || !base ? (
                <p>
                  Choose an ordinary Legendary with tiered affixes. A second
                  Legendary is consumed to awaken the first.
                </p>
              ) : (
                <>
                  <div className="oldGold">
                    <Crown size={16} /> {base[0]} · {effect(base[1], base[2])}
                  </div>
                  <p>
                    Keep {name} and all its rolls. Sacrifice another Legendary
                    to make it Ancient.
                  </p>
                  {donors.length ? (
                    <label>
                      Legendary to sacrifice
                      <GearSelect
                        label="Legendary to sacrifice"
                        value={source}
                        placeholder="Select a spare…"
                        pick={(id) => {
                          ask(false);
                          pick(id);
                        }}
                        entries={donors.map(({ item: d, number }) => ({
                          key: d.id,
                          gear: d,
                          label:
                            "#" +
                            number +
                            " · " +
                            family(d) +
                            " " +
                            gearName(d) +
                            " +" +
                            d.plus,
                          nativeDetail: " · " + main(d),
                        }))}
                      />
                    </label>
                  ) : (
                    <p>
                      No spare Legendary with tiered affixes. Ancient,
                      corrupted, equipped, locked and saved gear is protected.
                    </p>
                  )}
                  {donor && (
                    <p className="bloodMark">
                      Destroys #{save.gear.length - save.gear.indexOf(donor)} ·{" "}
                      {family(donor)} {gearName(donor)} +{donor.plus}
                      {donor.rune &&
                        " and its " +
                          patterns[donor.rune.pattern].name +
                          " rune"}
                      , including every bonus.
                    </p>
                  )}
                </>
              )}
            </>
          )}
          {job === "corrupt" && (
            <>
              <div className="forgeOrders" role="group" aria-label="Rite">
                {riteKeys.map((key) => {
                  const Icon = sigils[key];
                  return (
                    <button
                      key={key}
                      data-rite={key}
                      aria-pressed={rite === key}
                      onClick={() => {
                        invoke(key);
                        ask(false);
                      }}
                    >
                      <Icon size={16} />
                      {rites[key][0]}
                    </button>
                  );
                })}
              </div>
              <div className="fateList" aria-label="Possible outcomes">
                {fates.map((f) => (
                  <div key={f.id}>
                    <b>{f.chance}%</b>
                    <span>{f.name}</span>
                    <strong>{consequence(g, { rite, fate: f.id })}</strong>
                  </div>
                ))}
              </div>
              {g.rune && (
                <p className="bloodMark">
                  The {patterns[g.rune.pattern].name} mark stays active and
                  cannot be moved or removed after sealing.
                </p>
              )}
              <p className="bloodMark">
                <ShieldAlert size={16} /> Every outcome permanently stops
                enhancements, polishing, tempering, fusion and affix changes. A
                fracture cuts the main stat by 25%.
              </p>
            </>
          )}
          {reason && <p>{reason}</p>}
          {armed && (
            <p role="alert" className="forgeWarning">
              This cannot be undone.{" "}
              {job === "corrupt"
                ? "Seal " +
                  name +
                  " +" +
                  g.plus +
                  " with the rite of " +
                  rites[rite][0] +
                  "?"
                : "Sacrifice the selected Legendary?"}
            </p>
          )}
          <button
            className="primary"
            disabled={
              !ready ||
              !!reason ||
              (job === "polish" && capped) ||
              (job === "fusion" && (!fusionPiece(save, g) || !donor))
            }
            onClick={commit}
          >
            {job === "polish" && capped
              ? "Maximum quality"
              : (job === "polish"
                  ? "Polish"
                  : job === "fusion"
                    ? armed
                      ? "Confirm sacrifice"
                      : "Fuse legendaries"
                    : armed
                      ? "Confirm corruption"
                      : "Corrupt item") +
                " · " +
                cost(job)}
          </button>
          {armed && (
            <button className="secondary" onClick={() => ask(false)}>
              Cancel
            </button>
          )}
        </>
      )}
    </section>
  );
}
