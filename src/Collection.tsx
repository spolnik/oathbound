import { Helm } from "./Helm";
import { useState } from "react";
import { Sparkles } from "lucide-react";
import { names, ranks, rarity, summon, type Save } from "./game";
import { Currency, Face, type Update } from "./ui";
type Props = { save: Save; update: Update };
export function Summon({ save, update }: Props) {
  const [results, reveal] = useState<ReturnType<typeof summon>>([]);
  return (
    <main className="page shrine">
      <small>Hall of vows</small>
      <h1>Summon knights</h1>
      <div className="gallery">
        {results.length ? (
          results.map(({ id, duplicate }, i) => (
            <div
              className={"card reveal r" + ranks[id]}
              key={save.shards + "-" + i}
              style={{ animationDelay: i * 0.085 + "s" }}
            >
              <Face id={id} />
              <b>{names[id]}</b>
              <em>
                {duplicate
                  ? "+" + 200 * (ranks[id] + 1) + " gold"
                  : "New · " + rarity[ranks[id]]}
              </em>
            </div>
          ))
        ) : (
          <Helm />
        )}
      </div>
      <div className="panel detail">
        <h3>
          Epic or better in {10 - save.epic} · Legendary in {80 - save.legend}
        </h3>
        <div className="actions">
          {[1, 10].map((n) => (
            <button
              key={n}
              className="primary"
              disabled={save.shards < 100 * n}
              onClick={() => update((s) => reveal(summon(s, n)))}
            >
              <Sparkles size={18} /> Summon ×{n} <Currency id={7} n={100 * n} />
            </button>
          ))}
        </div>
        <p>Common 40% · Uncommon 35% · Rare 20% · Epic 4% · Legendary 1%</p>
        <p>Duplicates convert to gold. Earn more shards in the campaign.</p>
      </div>
    </main>
  );
}
