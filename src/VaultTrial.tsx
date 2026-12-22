import { ceremonyCue } from "./music";
import { useState, useEffect } from "react";
import { ArrowLeft, RotateCcw, Flame, Swords } from "lucide-react";
import { vaultTrial, fieldTrial } from "./trialParty";
import { Battle } from "./Battle";
import { Turntable } from "./Hoard";
import { gearName, makeTreasure, signature, names } from "./game";
import { Face } from "./ui";
import "./vault.css";

export function VaultTrial({ leave }: { leave: () => void }) {
  const [field, choose] = useState(() => location.hash === "#skirmish");
  const [fight, play] = useState<ReturnType<typeof vaultTrial>>();
  const [auto, toggle] = useState(false);
  const [ended, finish] = useState(false);
  const [prize] = useState(() => makeTreasure("coalheart", 5));
  function start() {
    play(field ? fieldTrial() : vaultTrial());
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
          mode={field ? "Campaign" : "Dragon"}
          title={field ? "Duel at the ridge" : "Ashwing’s vault"}
          chapter={field ? 0 : 5}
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
  const reward = !field && ended && fight?.won;
  return (
    <main className={field ? "vaultGate ridgeGate" : "vaultGate"}>
      <div className="vaultInner">
        {reward && (
          <div className="vaultTreasure">
            <Turntable piece={{ id: "coalheart", name: "Coalheart" }} />
          </div>
        )}
        <section>
          <nav className="trialTabs" aria-label="Trials">
            <button
              aria-pressed={!field}
              onClick={() => {
                choose(false);
                finish(false);
                play(undefined);
              }}
            >
              <Flame size={16} />
              Ashwing
            </button>
            <button
              aria-pressed={field}
              onClick={() => {
                choose(true);
                finish(false);
                play(undefined);
              }}
            >
              <Swords size={16} />
              Field duel
            </button>
          </nav>
          {field ? (
            <>
              <small>Tactical trial · High ground</small>
              <h1>
                {ended
                  ? fight?.won
                    ? "The ridge is yours"
                    : "The line fell"
                  : "Duel at the ridge"}
              </h1>
              <p>
                Osric has the pass. Break his shield wall before his archers can
                pick off your company.
              </p>
              <div className="vaultParty">
                {[5, 4, 7, 6].map((id) => (
                  <span key={id}>
                    <Face id={id} />
                    {names[id]}
                  </span>
                ))}
              </div>
              <ul>
                <li>
                  Move onto a star to get within striking distance. An arrow on
                  the ground marks a height advantage of 25%.
                </li>
                <li>
                  Flank a foe for 20% more damage or strike from behind for 40%.
                  A Guardian in the path of a shot protects the ally directly
                  behind them.
                </li>
                <li>
                  Watch gives a shield and fires once at the first enemy moving
                  into sight. Avoid red routes when the enemy is watching.
                </li>
              </ul>
            </>
          ) : (
            <>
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
                    Hunt Ashwing in a Grand or Epic campaign to keep her
                    treasures. Choose Coalheart as your target in the Forge.
                  </p>
                </>
              ) : (
                <>
                  <p>
                    Stone will break. Oil will ignite. Lead four knights through
                    the fire and bring down Ashwing.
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
                      High ground grants 25% more damage. Brace to shield a
                      stranded knight.
                    </li>
                  </ul>
                </>
              )}
            </>
          )}
          {ended && (
            <p>
              Round {fight?.frames.at(-1)?.round} ·{" "}
              {field
                ? fight?.frames.filter((f) => f.walk).length + " maneuvers"
                : fight?.frames.filter((f) => f.log.includes("Evaded")).length +
                  " attacks evaded"}
            </p>
          )}
          <button className="primary" onClick={start}>
            {ended ? <RotateCcw size={17} /> : <Swords size={17} />}
            {ended ? "Fight again" : field ? "Start duel" : "Enter the vault"}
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
