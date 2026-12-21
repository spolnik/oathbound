import { useState } from "react";
import { InspectTreasure } from "./Hoard";
import {
  castings,
  designs,
  groups,
  cutRange,
  nextJewel,
  conflict,
  recutPrice,
  jewelProgress,
  type Casting,
} from "./gems";
import { stats, type Gear, type Save } from "./game";
import { recut } from "./forge";
import type { Update } from "./ui";

const unit = (k: number) => (k < 6 ? "%" : "");
const rangeText = (k: number, plus = 0) =>
  cutRange(plus, k).join("–") + unit(k);
const reading = ([k, v]: [number, number]) => stats[k] + " +" + v + unit(k);
export function CutDetail({ g }: { g: Gear }) {
  return (
    <>
      {g.subs.map(([k, v]) => (
        <span key={k}>
          {stats[k]} · {rangeText(k, g.plus)}{" "}
          {v === cutRange(g.plus, k)[1] && <em>Perfect</em>}{" "}
        </span>
      ))}
    </>
  );
}

type Props = { save: Save; update: Update };
export function Goldsmith({ save, update }: Props) {
  const [id, select] = useState<Casting>(() => nextJewel(save));
  const piece = castings[id],
    targeted = save.goldsmith?.target === id;
  return (
    <section
      className="ashHoard gemCase"
      aria-label="Goldsmith"
      data-relic={id}
    >
      <InspectTreasure id={id} />
      <div className="relicStory">
        <small>
          Rare {piece.slot === 7 ? "ring" : "amulet"} ·{" "}
          {save.gear.filter((g) => g.jewel === id).length} owned
        </small>
        <h3>{piece.name}</h3>
        <strong>{stats[piece.main]} base · Two random cuts</strong>
        <p className="relicPair">
          One property per group. The base stat cannot repeat. Both cuts gain +1
          every four enhancement levels.
        </p>
        <div className="facets">
          {[...new Set(groups)].map((group) => (
            <div key={group}>
              <b>{group}</b>
              {stats.map(
                (name, k) =>
                  groups[k] === group && (
                    <span key={name}>
                      {name} {k === piece.main ? "· Base" : rangeText(k)}
                    </span>
                  ),
              )}
            </div>
          ))}
        </div>
        <div className="hoardTrack">
          <span>
            Extra drop every fourth victory across Dragon and all three gear
            dungeons, including replays.{" "}
            {save.kingdom
              ? "4★ at every site."
              : "Dragon 3★ or Hard 4★. Dungeons 2★, rising to 3★ at depth 4 and 4★ at depth 8."}
          </span>
          <b role="status">{jewelProgress(save)}</b>
          <button
            aria-pressed={targeted}
            onClick={() =>
              update((s) => {
                const t = (s.goldsmith ??= { wins: 0 });
                if (targeted) delete t.target;
                else t.target = id;
              })
            }
          >
            {targeted
              ? "Return to automatic targeting"
              : "Target " + piece.name}
          </button>
          <span>
            Automatic targeting favors missing pieces. Changing targets keeps
            your progress. Rework one cut for {recutPrice.ore} ore and{" "}
            {recutPrice.gold} gold.
          </span>
        </div>
      </div>
      <div className="relicShelf">
        {designs.map((k) => (
          <button
            key={k}
            aria-pressed={k === id}
            onClick={(e) => {
              select(k);
              const dialog = e.currentTarget.closest("dialog");
              if (dialog) dialog.scrollTop = 0;
            }}
          >
            <img alt="" src={"/hoard/" + k + ".webp"} />
            {castings[k].name}
          </button>
        ))}
      </div>
    </section>
  );
}
export function Cutter({
  save,
  update,
  g,
  onCut,
}: Props & { g: Gear; onCut: () => void }) {
  const [index, choose] = useState(0),
    [choice, pick] = useState<number>(),
    [message, report] = useState("");
  const [current, value] = g.subs[index],
    kept = g.subs[1 - index],
    stat = choice ?? current,
    same = stat === current;
  const [lo, hi] = cutRange(g.plus, stat),
    perfect = same && hi === value;
  const affordable =
    save.gold >= recutPrice.gold && (save.ore ?? 0) >= recutPrice.ore;
  return (
    <section className="cutBench">
      <h3>Choose a cut to change</h3>
      <div className="ringChoice">
        {g.subs.map((pair, i) => (
          <button
            key={i}
            aria-pressed={index === i}
            onClick={() => {
              choose(i);
              pick(undefined);
              report("");
              onCut();
            }}
          >
            {reading(pair)}
            <span>
              {groups[pair[0]]} · {rangeText(pair[0], g.plus)}
            </span>
          </button>
        ))}
      </div>
      <p>Keep {reading(kept)}. The base and enhancement level stay intact.</p>
      <select
        aria-label="New cut"
        value={stat}
        onChange={(e) => {
          pick(+e.target.value);
          report("");
          onCut();
        }}
      >
        {stats.map((name, k) => {
          const reason = conflict(g.main, k, kept[0]);
          return (
            <option key={name} value={k} disabled={!!reason}>
              {name} · {reason || groups[k] + " · " + rangeText(k, g.plus)}
            </option>
          );
        })}
      </select>
      <p>
        {perfect
          ? "Perfect cut. Choose another property to replace it."
          : (same
              ? "Improve "
              : "Replace " + reading(g.subs[index]) + " with ") +
            stats[stat] +
            " · +" +
            (same ? value + 1 : lo) +
            "–" +
            hi +
            unit(stat)}
      </p>
      <button
        className="primary"
        disabled={!affordable || perfect}
        onClick={() => {
          update((s) => {
            const pair = recut(s, g.id, index, stat);
            if (pair) report("Cut complete · " + reading(pair));
          });
          onCut();
          pick(undefined);
        }}
      >
        Recut · {recutPrice.ore} ore · {recutPrice.gold} gold
      </button>
      <p role="status">
        {message}
        {!affordable && " Insufficient gold or ore."}
      </p>
    </section>
  );
}
