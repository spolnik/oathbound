import { ceremonyCue } from "./music";
import { useState, useEffect } from "react";
import { ArrowLeft, RotateCcw, Flame, Swords, Zap } from "lucide-react";
import { illustration } from "./art";
import { dungeons, halls } from "./modes";
import { vaultTrial, fieldTrial, fordTrial, huntTrial } from "./trialParty";
import { Battle } from "./Battle";
import { Turntable } from "./Hoard";
import { gearName, makeTreasure, signature, names } from "./game";
import { Face } from "./ui";
import "./vault.css";

export function VaultTrial({ leave }: { leave: () => void }) {
  const [trial, choose] = useState(() => location.hash.slice(1));
  const [hall, setHall] = useState(0);
  const hunt = trial === "hunts";
  const ford = trial === "ford",
    field = ford || trial === "skirmish";
  const [fight, play] = useState<ReturnType<typeof vaultTrial>>();
  const [auto, toggle] = useState(false);
  const [ended, finish] = useState(false);
  const [prize] = useState(() => makeTreasure("coalheart", 5));
  function start() {
    play(
      hunt
        ? huntTrial(dungeons[hall])
        : ford
          ? fordTrial()
          : field
            ? fieldTrial()
            : vaultTrial(),
    );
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
          mode={hunt ? dungeons[hall] : field ? "Campaign" : "Dragon"}
          title={
            hunt
              ? halls[hall]
              : ford
                ? "Stormford"
                : field
                  ? "Duel at the ridge"
                  : "Ashwing’s vault"
          }
          chapter={hunt ? 6 + hall : ford ? 2 : field ? 0 : 5}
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
  const reward = !hunt && !field && ended && fight?.won;
  return (
    <main
      data-hall={hunt ? dungeons[hall] : undefined}
      className={
        hunt
          ? "vaultGate huntGate"
          : ford
            ? "vaultGate fordGate"
            : field
              ? "vaultGate ridgeGate"
              : "vaultGate"
      }
    >
      <div className="vaultInner">
        {hunt && (
          <div
            className="trialBossArt"
            key={hall}
            style={illustration(65 + hall)}
            role="img"
            aria-label={names[65 + hall]}
          />
        )}
        {reward && (
          <div className="vaultTreasure">
            <Turntable piece={{ id: "coalheart", name: "Coalheart" }} />
          </div>
        )}
        <section>
          <nav className="trialTabs" aria-label="Trials">
            <button
              aria-pressed={!field && !hunt}
              onClick={() => {
                choose("ashwing");
                finish(false);
                play(undefined);
              }}
            >
              <Flame size={16} />
              Ashwing
            </button>
            <button
              aria-pressed={field && !ford}
              onClick={() => {
                choose("skirmish");
                finish(false);
                play(undefined);
              }}
            >
              <Swords size={16} />
              Field duel
            </button>
            <button
              aria-pressed={ford}
              onClick={() => {
                choose("ford");
                finish(false);
                play(undefined);
              }}
            >
              <Zap size={16} />
              Stormford
            </button>
            <button
              aria-pressed={hunt}
              onClick={() => {
                choose("hunts");
                finish(false);
                play(undefined);
              }}
            >
              <Swords size={16} />
              Hunts
            </button>
          </nav>
          {hunt ? (
            <>
              <small>Three rooms · Tactical hunt</small>
              <h1>
                {ended
                  ? fight?.won
                    ? "The halls are yours"
                    : "The company fell"
                  : halls[hall]}
              </h1>
              <div
                className="huntChoice"
                role="group"
                aria-label="Select dungeon"
              >
                {dungeons.map((d, i) => (
                  <button
                    key={d}
                    aria-pressed={i === hall}
                    onClick={() => {
                      setHall(i);
                      finish(false);
                      play(undefined);
                    }}
                  >
                    <Face id={65 + i} />
                    {d}
                  </button>
                ))}
              </div>
              <p>
                Fight through two patrols of four. Injuries and cooldowns carry
                into the throne room.
              </p>
              <p>
                <b>
                  {names[65 + hall]} ·{" "}
                  {["Whiteout", "Soul tithe", "Crucible"][hall]}
                </b>
                <br />
                {
                  [
                    "Leave the marked row before the ice falls. At half health the Queen freezes two rows and strips blessings.",
                    "Escape the marked hexes around knights and graves. Cleanse your party before the Emperor drains the afflicted.",
                    "Escape the burning cross or strike the Titan to vent his furnace. The first blast takes three hits to weaken.",
                  ][hall]
                }
              </p>
            </>
          ) : ford ? (
            <>
              <small>Tactical trial · River crossing</small>
              <h1>
                {ended
                  ? fight?.won
                    ? "The way lies open"
                    : "Swept away"
                  : "The storm at the ford"}
              </h1>
              <p>
                Corvin stands frozen on the bank. Osric and his healer are
                knee-deep in water. Strike before the ambush wears off.
              </p>
              <div className="vaultParty">
                {[0, 1, 2, 17].map((id) => (
                  <span key={id}>
                    <Face id={id} />
                    {names[id]}
                  </span>
                ))}
              </div>
              <ul>
                <li>
                  Move Rowan to a lightning rune and shoot into the water. The
                  current carries the bolt to other enemies in the same pool.
                </li>
                <li>
                  Fire a burning arrow at Osric to ignite his Poison, or hit the
                  oil under Corvin and Finn. Both blasts spread one hex.
                </li>
                <li>
                  Shatter a frozen target with Gareth’s axe or Aldric’s Shield
                  bash for extra damage. The victim thaws immediately.
                </li>
              </ul>
            </>
          ) : field ? (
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
                      Gold stars put Ashwing in reach. Dodge red hexes. Every
                      third breath hits the entire vault. Brace or take cover
                      behind basalt.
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
            {ended
              ? "Fight again"
              : hunt
                ? "Enter the hunt"
                : ford
                  ? "Cross the ford"
                  : field
                    ? "Start duel"
                    : "Enter the vault"}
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
