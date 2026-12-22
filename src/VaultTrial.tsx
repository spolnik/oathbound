import { ceremonyCue } from "./music";
import { useState, useEffect, useRef } from "react";
import {
  X,
  Gem,
  Castle,
  ArrowLeft,
  RotateCcw,
  Flame,
  Swords,
  Zap,
} from "lucide-react";
import { illustration } from "./art";
import { dungeons, halls } from "./modes";
import {
  ashesTrial,
  siegeTrial,
  vaultTrial,
  fieldTrial,
  fordTrial,
  huntTrial,
} from "./trialParty";
import { Battle } from "./Battle";
import { dragonLighting } from "./graphics";
import { InspectTreasure, Turntable } from "./Hoard";
import {
  rarity,
  weaponNames,
  type Gear,
  treasurePool,
  treasureNames,
  type TreasureKey,
  gearName,
  makeTreasure,
  signature,
  names,
} from "./game";
import { Face } from "./ui";
import "./vault.css";

function TrialStats({ item }: { item: Gear }) {
  return (
    <>
      <strong className="trialQuality">
        {"★".repeat(item.tier)} · {rarity[item.rank]}{" "}
        {item.weapon
          ? weaponNames[item.weapon]
          : item.slot === 7
            ? "Ring"
            : "Amulet"}
      </strong>
      <p>{signature(item)}</p>
    </>
  );
}

function TrialHoard({
  hall,
  target,
  select,
  close,
}: {
  hall: number;
  target: TreasureKey;
  select: (key: TreasureKey) => void;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [sample, preview] = useState(() => makeTreasure(target, 5, () => 0.5));
  const id = sample.treasure!;
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      className="trialHoard"
      aria-label="Trial treasures"
      ref={ref}
      onCancel={close}
    >
      <button className="closeHoard" aria-label="Close preview" onClick={close}>
        <X size={20} />
      </button>
      <InspectTreasure id={id} discovery />
      <div className="trialDetails">
        <small>{hall < 0 ? "Ashwing’s vault" : halls[hall]} · Preview</small>
        <h2>{gearName(sample)}</h2>
        <TrialStats item={sample} />
        <div
          role="group"
          aria-label="Available treasures"
          className="trialPieces"
        >
          {treasurePool(hall).map((key) => (
            <button
              key={key}
              aria-pressed={id === key}
              aria-label={treasureNames[key]}
              title={treasureNames[key]}
              onClick={() => preview(makeTreasure(key, 5, () => 0.5))}
            >
              <img alt="" src={"/hoard/" + key + ".webp"} />
            </button>
          ))}
        </div>
        <button
          className="primary"
          onClick={() => {
            select(id);
            close();
          }}
        >
          Target in trial
        </button>
        <footer>Win to reveal the actual roll. Trial gear stays here.</footer>
      </div>
    </dialog>
  );
}

export function VaultTrial({ leave }: { leave: () => void }) {
  const [trial, choose] = useState(() => location.hash.slice(1));
  const [hall, setHall] = useState(0);
  const [attack, setAttack] = useState(true),
    [engine, setEngine] = useState<"Ram" | "Catapult">("Ram");
  const siege = trial === "siege";
  const ashes = trial === "ashes";
  const mounted = trial === "cavalry";
  const hunt = trial === "hunts";
  const ford = trial === "ford",
    field = ashes || mounted || siege || ford || trial === "skirmish";
  const [fight, play] = useState<ReturnType<typeof vaultTrial>>();
  const [auto, toggle] = useState(false);
  const [native, setNative] = useState(dragonLighting);
  const vaultLighting = !hunt && !field && !!navigator.gpu;
  const [ended, finish] = useState(false);
  const [targets, select] = useState<Record<number, TreasureKey>>({
    [-1]: "coalheart",
  });
  const [preview, show] = useState(false);
  const site = hunt ? hall : -1;
  const target = targets[site] ?? treasurePool(site)[0];
  const [prize, setPrize] = useState<Gear>();

  function start() {
    setPrize(field ? undefined : makeTreasure(target, 5));
    play(
      ashes
        ? ashesTrial()
        : siege
          ? siegeTrial(attack, engine)
          : hunt
            ? huntTrial(dungeons[hall])
            : ford
              ? fordTrial()
              : field
                ? fieldTrial(Math.random, mounted)
                : vaultTrial(),
    );
    finish(false);
  }
  useEffect(() => {
    if (field && ended && fight?.won) {
      ceremonyCue("crown", 3);
      return () => ceremonyCue("stop");
    }
  }, [ended, fight, field]);
  if (fight && !ended)
    return (
      <div className="game">
        <Battle
          mode={hunt ? dungeons[hall] : field ? "Campaign" : "Dragon"}
          title={
            ashes
              ? "Ashes of the First King"
              : siege
                ? "The Causeway"
                : hunt
                  ? halls[hall]
                  : ford
                    ? "Stormford"
                    : field
                      ? mounted
                        ? "Ride of the vanguard"
                        : "Duel at the ridge"
                      : "Ashwing’s vault"
          }
          chapter={hunt ? 6 + hall : ford ? 2 : field ? 0 : 5}
          stage={0}
          fight={fight}
          vaultGPU={vaultLighting && native}
          control={{ auto, toggleAuto: () => toggle(!auto) }}
          finish={() => finish(true)}
        />
        <button className="vaultLeave" aria-label="Leave trial" onClick={leave}>
          Exit trial
        </button>
      </div>
    );
  const reward = !field && ended && fight?.won ? prize : undefined;
  return (
    <main
      data-ashes={ashes || undefined}
      data-hall={hunt ? dungeons[hall] : undefined}
      className={
        siege
          ? "vaultGate siegeGate"
          : hunt
            ? "vaultGate huntGate"
            : ford
              ? "vaultGate fordGate"
              : field
                ? "vaultGate ridgeGate"
                : "vaultGate"
      }
    >
      {preview && (
        <TrialHoard
          hall={site}
          target={target}
          select={(key) => select({ ...targets, [site]: key })}
          close={() => show(false)}
        />
      )}
      <div className="vaultInner">
        {hunt && !reward && (
          <div
            className="trialBossArt"
            key={hall}
            style={illustration(65 + hall)}
            role="img"
            aria-label={names[65 + hall]}
          />
        )}
        {ashes && (
          <div className="vaultTreasure">
            <Turntable
              piece={{ id: "ashes", name: "Ashes of the First King" }}
            />
          </div>
        )}
        {reward && (
          <div className="vaultTreasure">
            <InspectTreasure id={reward.treasure!} discovery />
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
              aria-pressed={field && !ford && !siege && !ashes}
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
            <button
              aria-pressed={siege}
              onClick={() => {
                choose("siege");
                finish(false);
                play(undefined);
              }}
            >
              <Castle size={16} />
              Siege
            </button>
            <button
              aria-pressed={ashes}
              onClick={() => {
                choose("ashes");
                finish(false);
                play(undefined);
              }}
            >
              <Flame size={16} />
              Ashes
            </button>
          </nav>
          {ashes ? (
            <>
              <small>Legendary amulet · Awakened +16</small>
              <h1>Ashes of the First King</h1>
              {ended ? (
                <>
                  <p>
                    <b>
                      {fight?.won ? "The crown has fallen" : "The king holds"}
                    </b>{" "}
                    · {fight?.frames.filter((f) => f.pyre).length} explosions ·{" "}
                    {fight?.frames.filter((f) => f.kingStrike).length} Guard
                    strikes
                  </p>
                  <p>
                    Target the amulet in the Forge, then defeat Ashwing at a
                    dragon lair. Enhance it to +16 to call the Guard.
                  </p>
                </>
              ) : (
                <>
                  <p>
                    Five wounded sentries burn around the Dread King. Flamus
                    wears the dead king’s crown.
                  </p>
                  <p>
                    <b>Move to B4</b> and fire <b>Phoenix volley</b>. Each
                    burning enemy you kill explodes for 30% of its maximum HP
                    against the two nearest foes. Blast kills chain.
                  </p>
                  <p>
                    The fifth explosion summons the King’s Guard. He strikes
                    immediately and again next round.
                  </p>
                </>
              )}
            </>
          ) : siege ? (
            <>
              <small>Tactical trial · Siege</small>
              <h1>
                {ended
                  ? fight?.won
                    ? "The causeway is yours"
                    : "Fallen banners"
                  : "The causeway"}
              </h1>
              <p>
                Malrec commands the rival company. Watch for Black covenant. It
                hits your whole party, even on the walls.
              </p>
              <div
                className="siegeTrialChoices"
                role="group"
                aria-label="Choose your side"
              >
                {[true, false].map((flag) => (
                  <button
                    key={String(flag)}
                    aria-pressed={attack === flag}
                    onClick={() => {
                      setAttack(flag);
                      finish(false);
                      play(undefined);
                    }}
                  >
                    {flag ? "Storm the keep" : "Hold the walls"}
                  </button>
                ))}
              </div>
              <div
                className="siegeTrialChoices"
                role="group"
                aria-label="Attacking engine"
              >
                {(["Ram", "Catapult"] as const).map((tool) => (
                  <button
                    key={tool}
                    aria-pressed={engine === tool}
                    onClick={() => {
                      setEngine(tool);
                      finish(false);
                      play(undefined);
                    }}
                  >
                    {tool}
                  </button>
                ))}
              </div>
              <ul>
                <li>
                  Climb A5 or E5 to reach the wall. Climbing ends movement. Fire
                  from the battlements for 25% more damage and 30% protection
                  from ranged hits.
                </li>
                <li>
                  {engine === "Ram"
                    ? "The ram deals 100 gate damage."
                    : "The catapult deals 47 gate damage and hits every defender for 9% of max HP."}{" "}
                  The gate at C5 opens when broken.
                </li>
                <li>
                  {attack
                    ? "Order an extra engine strike to silence the towers sooner."
                    : "Call a volley before the attackers break through."}{" "}
                  One order per round costs a knight’s action.
                </li>
              </ul>
            </>
          ) : hunt ? (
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
              {reward ? (
                <>
                  <h2>{gearName(reward)}</h2>
                  <TrialStats item={reward} />
                </>
              ) : (
                <>
                  <p>
                    Fight through two patrols of four. Injuries and cooldowns
                    carry into the throne room.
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
              )}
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
              <div
                className="siegeTrialChoices"
                role="group"
                aria-label="Duel type"
              >
                {["skirmish", "cavalry"].map((k) => (
                  <button
                    key={k}
                    aria-pressed={k === trial}
                    onClick={() => {
                      choose(k);
                      finish(false);
                      play(undefined);
                    }}
                  >
                    {k === "cavalry" ? "Cavalry" : "Infantry"}
                  </button>
                ))}
              </div>
              {mounted ? (
                <>
                  <small>Tactical trial · Reinforcements</small>
                  <h1>
                    {ended
                      ? fight?.won
                        ? "The ridge is yours"
                        : "The line fell"
                      : "Ride of the vanguard"}
                  </h1>
                  <p>
                    Two horns answer across the valley. Darius and Edric ride in
                    at the end of round 2. Seraph follows in round 4.
                  </p>
                  <div className="vaultParty">
                    {[8, 10, 11].map((id) => (
                      <span key={id}>
                        <Face id={id} />
                        {names[id]}
                      </span>
                    ))}
                  </div>
                  <ul>
                    <li>
                      Use Signal to send riders down a column. Charge enemies or
                      send relief to wounded allies. Your knight keeps their
                      turn.
                    </li>
                    <li>
                      Red arrows mark an enemy charge. Leave the column or use
                      Brace or Watch on the arrival round to stop it.
                    </li>
                    <li>
                      Each commander grants a two-turn bonus when they arrive.
                      Auto can revise the route once as the arrival round
                      starts. A ↻ marks new orders. Your own signal is final.
                    </li>
                  </ul>
                </>
              ) : (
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
                    Osric has the pass. Break his shield wall before his archers
                    can pick off your company.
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
                      Move onto a star to get within striking distance. An arrow
                      on the ground marks a height advantage of 25%.
                    </li>
                    <li>
                      Flank a foe for 20% more damage or strike from behind for
                      40%. A Guardian in the path of a shot protects the ally
                      directly behind them.
                    </li>
                    <li>
                      Watch gives a shield and fires once at the first enemy
                      moving into sight. Avoid red routes when the enemy is
                      watching.
                    </li>
                  </ul>
                </>
              )}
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
                  ? gearName(reward)
                  : ended
                    ? "Into the ashes"
                    : "The breaking of the vault"}
              </h1>
              {reward ? (
                <>
                  <TrialStats item={reward} />
                  <p>
                    Hunt Ashwing in a Grand or Epic campaign to keep her
                    treasures. Choose {gearName(reward)} as your target in the
                    Forge.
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
          {!field && (
            <button className="previewHoard" onClick={() => show(true)}>
              <Gem size={16} />
              Preview hoard · {treasureNames[target]}
            </button>
          )}
          {vaultLighting && (
            <label className="vaultLighting">
              <input
                type="checkbox"
                checked={native}
                onChange={(e) => setNative(e.currentTarget.checked)}
              />
              WebGPU lighting <span>Trial only</span>
            </label>
          )}
          <button className="primary" onClick={start}>
            {ended ? <RotateCcw size={17} /> : <Swords size={17} />}
            {ended
              ? "Fight again"
              : ashes
                ? "Light the pyre"
                : siege
                  ? "Begin siege"
                  : hunt
                    ? "Enter the hunt"
                    : ford
                      ? "Cross the ford"
                      : field
                        ? mounted
                          ? "Ride out"
                          : "Start duel"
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
