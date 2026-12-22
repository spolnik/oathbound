import { ceremonyCue } from "./music";
import { useState, useEffect } from "react";
import { ArrowLeft, RotateCcw, Flame, Swords } from "lucide-react";
import { vaultTrial } from "./trialParty";
import { Battle } from "./Battle";
import { Turntable } from "./Hoard";
import { gearName, makeTreasure, signature, names } from "./game";
import { Face } from "./ui";
import "./vault.css";

export function VaultTrial({ leave }: { leave: () => void }) {
  const [fight, play] = useState<ReturnType<typeof vaultTrial>>();
  const [auto, toggle] = useState(false);
  const [ended, finish] = useState(false);
  const [prize] = useState(() => makeTreasure("coalheart", 5));
  function start() {
    play(vaultTrial());
    finish(false);
  }
  useEffect(() => {
    if (ended && fight?.won) {
      ceremonyCue("crown", 3);
      return () => ceremonyCue("stop");
    }
  }, [ended, fight]);
  if (fight && !ended)
    return (
      <div className="game">
        <Battle
          mode="Dragon"
          title="Ashwing’s vault"
          chapter={5}
          stage={0}
          fight={fight}
          control={{ auto, toggleAuto: () => toggle(!auto) }}
          finish={() => finish(true)}
        />
        <button className="vaultLeave" aria-label="Leave trial" onClick={leave}>
          Exit trial
        </button>
      </div>
    );
  const reward = ended && fight?.won;
  return (
    <main className="vaultGate">
      <div className="vaultInner">
        {reward && (
          <div className="vaultTreasure">
            <Turntable piece={{ id: "coalheart", name: "Coalheart" }} />
          </div>
        )}
        <section>
          <small>
            <Flame size={15} />{" "}
            {reward
              ? "Spoils of the vault"
              : ended
                ? "The company fell"
                : "Tactical trial"}{" "}
            · Ashwing
          </small>
          <h1>
            {reward
              ? gearName(prize)
              : ended
                ? "Into the ashes"
                : "The breaking of the vault"}
          </h1>
          {reward ? (
            <>
              <p>★★★★★ · Epic sword</p>
              <p>{signature(prize)}</p>
              <p>
                Hunt Ashwing in a Grand or Epic campaign to keep her treasures.
                Choose Coalheart as your target in the Forge.
              </p>
            </>
          ) : (
            <>
              <p>
                Stone will break. Oil will ignite. Lead four knights through the
                fire and bring down Ashwing.
              </p>
              <div className="vaultParty">
                {[0, 1, 2, 3].map((id) => (
                  <span key={id}>
                    <Face id={id} />
                    {names[id]}
                  </span>
                ))}
              </div>
              <ul>
                <li>
                  Move up to three hexes, then tap a skill and its target.
                </li>
                <li>
                  Red marks the next breath. Seek blue hexes with a star to
                  fight from safety.
                </li>
                <li>
                  High ground grants 25% more damage. Brace to shield a stranded
                  knight.
                </li>
              </ul>
            </>
          )}
          {ended && (
            <p>
              Round {fight?.frames.at(-1)?.round} ·{" "}
              {fight?.frames.filter((f) => f.log.includes("Evaded")).length}{" "}
              attacks evaded
            </p>
          )}
          <button className="primary" onClick={start}>
            {ended ? <RotateCcw size={17} /> : <Swords size={17} />}
            {ended ? "Fight again" : "Enter the vault"}
          </button>
          <button className="link" onClick={leave}>
            <ArrowLeft size={15} /> Main menu
          </button>
          <footer>
            Borrowed company · Trial rewards stay here · Campaign saves
            untouched
          </footer>
        </section>
      </div>
    </main>
  );
}
