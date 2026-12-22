import { useState } from "react";
import { ArrowLeft, RotateCcw } from "lucide-react";
import { DressingModel } from "./DressingModel";
import { Finishing } from "./Finishing";
import { fresh, rollEquipment, gearName, type Save } from "./game";
import { AffixPanel } from "./AffixPanel";
import { Sound } from "./Sound";
function stock() {
  const s = fresh();
  s.gold = 5000;
  s.ore = 100;
  s.gear = [0, 1, 2, 6].map((slot) => rollEquipment(slot, 11, 6, 4, "sword"));
  return s;
}
export function ForgeTrial({ leave }: { leave: () => void }) {
  const [save, set] = useState(stock);
  const [slot, pick] = useState(0);
  const g = save.gear.find((t) => t.slot === slot)!;
  function update(fn: (s: Save) => void) {
    const s = structuredClone(save);
    fn(s);
    set(s);
  }
  return (
    <main className="game forgeTrial">
      <div className="forgeStage">
        <div className="trialTools">
          <button onClick={leave}>
            <ArrowLeft size={17} /> Main menu
          </button>
          <button
            onClick={() => {
              pick(0);
              set(stock());
            }}
          >
            <RotateCcw size={16} /> Reset gear
          </button>
          <Sound compact />
        </div>
        <section className="smithScene">
          <div className="trialTitle">
            <small>Practice · No saves</small>
            <h1>The royal forge</h1>
          </div>
          <div className="dressing">
            <DressingModel id={0} active gear={save.gear} />
          </div>
          <p>Drag to rotate · Double-click to zoom</p>
        </section>
        <section className="smithControls">
          <div className="trialWallet">
            <h2>Borrowed gear</h2>
            <span>
              {save.ore} ore · {save.gold} gold
            </span>
          </div>
          <p>
            Try a finish on Aldric’s armour or sword. Sacrifice a piece to
            awaken another. Reset to get a fresh set.
          </p>
          <div className="forgeOrders" role="group" aria-label="Borrowed gear">
            {save.gear.map((t) => (
              <button
                key={t.id}
                aria-pressed={t === g}
                onClick={() => pick(t.slot)}
              >
                {gearName(t)}
              </button>
            ))}
          </div>
          <Finishing key={g.id} {...{ save, g, update }} />
          <details>
            <summary>Inspect {g.affixes?.length} affixes</summary>
            <AffixPanel g={g} />
          </details>
        </section>
      </div>
    </main>
  );
}
