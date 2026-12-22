import { ancientChance } from "./antiquity";
import { jewelProgress } from "./gems";
import { RoutePreview } from "./RoutePreview";
import { Tower } from "./Tower";
import {
  ChevronLeft,
  ChevronRight,
  Swords,
  LockKeyhole,
  Skull,
  Check,
  Users,
  Flag,
} from "lucide-react";
import {
  bounty,
  chapters,
  numerals,
  code,
  difficulties,
  unlocked,
  lootTable,
  rarity,
  names,
  mages,
  elements,
  pool,
  sets,
  stages,
  type Save,
} from "./game";
import {
  hardUnlocked,
  hardTrial,
  battleXp,
  encounter,
  progress,
  limit,
  gems,
  type Mode,
} from "./modes";
import { Currency, Face, Icon } from "./ui";
import { Showcase } from "./Showcase";

const points = [
  [15, 72],
  [32, 55],
  [51, 62],
  [68, 47],
  [84, 30],
];
import { AutoBattle, type BattleControl } from "./AutoBattle";
import { WarTable } from "./WarTable";
import type { Update } from "./ui";
export function Campaign({
  update,
  control,
  save,
  stage,
  mode,
  difficulty,
  backToDungeons,
  select,
  battle,
  edit,
}: {
  update: Update;
  save: Save;
  control: BattleControl;
  stage: number;
  mode: Mode;
  difficulty: (index: number) => void;
  backToDungeons: () => void;
  select: (i: number) => void;
  battle: () => void;
  edit: (slot: number) => void;
}) {
  const campaign = mode === "Campaign",
    tower = mode === "Tower";
  const { title, chapter, foes, lv, boss } = encounter(save, mode, stage);
  const base = chapter * 5;
  const completed = progress(save, mode),
    d = save.difficulty ?? 0;
  const hard = hardTrial(save, mode);
  const odds = mode === "Dragon" ? lootTable(stage, hard) : undefined;
  const first = stage >= completed;
  const xp = battleXp(mode, lv, first);
  const locked = stage > completed;
  const group = 5,
    section = Math.floor(stage / group);
  const noun = tower ? "Floor" : "Hunt";
  return (
    <main className="campaign">
      <div className={"map " + mode.toLowerCase() + "Map"}>
        {campaign ? (
          <>
            <div className="heading">
              <div className="challenge" aria-label="Campaign difficulty">
                {difficulties.map((name, i) => (
                  <button
                    key={name}
                    disabled={!unlocked(save, i)}
                    aria-pressed={i === d}
                    onClick={() => difficulty(i)}
                    title={
                      unlocked(save, i)
                        ? name
                        : "Finish " + difficulties[i - 1] + " to unlock"
                    }
                  >
                    {!unlocked(save, i) && <LockKeyhole size={12} />}
                    {name}
                  </button>
                ))}
              </div>
              <small>Chapter {numerals[chapter]}</small>
              <h1>{chapters[chapter]}</h1>
              <div className="progress">
                <Flag size={16} /> {Math.max(0, Math.min(5, completed - base))}{" "}
                / 5 stages cleared
              </div>
            </div>
            <svg
              className="route"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
            >
              <path
                vectorEffect="non-scaling-stroke"
                d="M15 72 C22 69 21 55 32 55 S43 62 51 62 S55 49 68 47 S77 38 84 30"
              />
            </svg>
            {points.map(([x, y], j) => {
              const i = base + j;
              const Mark =
                i < completed
                  ? Check
                  : j === 4
                    ? Skull
                    : i > completed
                      ? LockKeyhole
                      : Swords;
              return (
                <button
                  aria-label={"Stage " + code(i) + " " + stages[i]}
                  key={i}
                  style={{ left: x + "%", top: y + "%" }}
                  className={
                    "pin " +
                    (i === stage ? "chosen " : "") +
                    (i > completed ? "locked " : "") +
                    (j === 4 ? "boss" : "")
                  }
                  onClick={() => select(i)}
                >
                  <Mark />
                  <span>{code(i)}</span>
                </button>
              );
            })}
            <div className="pager">
              <button
                aria-label="Previous chapter"
                disabled={!chapter}
                onClick={() => select(base - 5)}
              >
                <ChevronLeft />
              </button>
              {chapters.map((c, i) => (
                <button
                  key={c}
                  title={c}
                  className={chapter === i ? "current" : ""}
                  aria-label={c}
                  onClick={() =>
                    select(Math.min(i * 5 + 4, Math.max(completed, i * 5)))
                  }
                >
                  {numerals[i]}
                </button>
              ))}
              <button
                aria-label="Next chapter"
                disabled={chapter === chapters.length - 1}
                onClick={() => select(base + 5)}
              >
                <ChevronRight />
              </button>
            </div>
          </>
        ) : tower ? (
          <Tower
            key={hard ? "hard" : "normal"}
            save={save}
            stage={stage}
            select={select}
          />
        ) : (
          <>
            <Showcase id={16} hunt black={hard} />
            <div className="heading">
              <button
                aria-label="Back to Dungeons"
                className="backDungeons"
                onClick={backToDungeons}
              >
                <ChevronLeft size={15} /> Dungeons
              </button>
              <h1>{hard ? "The Black Dragon" : "Dragon’s Hoard"}</h1>
              <div className="progress">
                <Flag size={16} /> {completed} / {limit(mode)} hunts cleared
              </div>
            </div>
            <div className="challengeBoard">
              <div className="between">
                <button
                  aria-label={"Previous " + noun + " group"}
                  disabled={!section}
                  onClick={() => select(section * group - 1)}
                >
                  <ChevronLeft />
                </button>
                <select
                  aria-label={noun + " range"}
                  value={section}
                  onChange={(e) => select(Number(e.target.value) * group)}
                >
                  {Array.from({ length: limit(mode) / group }, (_, i) => (
                    <option key={i} value={i}>
                      {noun}s {i * group + 1}–{(i + 1) * group}
                    </option>
                  ))}
                </select>
                <button
                  aria-label={"Next " + noun + " group"}
                  disabled={(section + 1) * group >= limit(mode)}
                  onClick={() => select((section + 1) * group)}
                >
                  <ChevronRight />
                </button>
              </div>
              <div className="challengeLevels">
                {Array.from({ length: group }, (_, i) => {
                  const n = section * group + i;
                  const Mark =
                    n < completed ? Check : n > completed ? LockKeyhole : Skull;
                  return (
                    <button
                      key={n}
                      aria-label={noun + " " + (n + 1)}
                      aria-pressed={stage === n}
                      onClick={() => select(n)}
                    >
                      <Mark size={16} />
                      {n + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
      <aside className="dossier panel">
        <div className="stageTitle">
          {!campaign && (
            <div className="trialSwitch">
              <div className="challenge" aria-label={mode + " difficulty"}>
                <button aria-pressed={!hard} onClick={() => difficulty(0)}>
                  Normal
                </button>
                <button
                  aria-pressed={hard}
                  disabled={!hardUnlocked(save, mode)}
                  onClick={() => difficulty(1)}
                >
                  {!hardUnlocked(save, mode) && <LockKeyhole size={13} />}Hard
                </button>
              </div>
              <span>
                {!hardUnlocked(save, mode)
                  ? "Clear " + noun + " " + limit(mode) + " to unlock Hard"
                  : tower
                    ? "Six defenders on Hard"
                    : "Black dragon on Hard"}
              </span>
            </div>
          )}
          <small>
            {boss ? "Boss · " : ""}
            {campaign
              ? difficulties[d] + " · Stage " + code(stage)
              : (hard ? "Hard " : "") + mode}
          </small>
          <h2>{title}</h2>
        </div>
        <div className="block">
          <div className="between">
            <h3>{mode === "Dragon" ? "Furnace breath" : "Enemies"}</h3>
            <span>Lv. {lv}</span>
          </div>
          <div className="faces foes">
            {foes.map((id, i) => (
              <Face key={i} id={id} />
            ))}
            {mode === "Dragon" && (
              <p>
                Avoid the red hexes and cleanse Burn. Every third breath hits
                the whole vault. Brace or take cover. Below half health, Ashwing
                sweeps a wider path.
              </p>
            )}
          </div>
          <RoutePreview mode={mode} foes={foes} />
          {tower && boss && (
            <p>
              {names[foes[1]]} · {elements[mages.indexOf(foes[1])]} Mage with
              two poison Wyverns.{" "}
              {
                [
                  "Burns and detonates stacks. Heals each turn.",
                  "Freeze skips a turn.",
                  "Shields allies and spreads Poison.",
                  "Shock blocks cooldown skills and counters.",
                ][mages.indexOf(foes[1])]
              }
            </p>
          )}
        </div>
        <div className="block">
          <div className="between">
            <h3>Rewards</h3>
            <em>{first ? "First clear" : "Replay"}</em>
          </div>
          <div className="rewards">
            {campaign ? (
              <Currency id={6} n={bounty(stage, first, d).gold} />
            ) : tower ? (
              <span className="money">
                <Currency id={7} n={gems(stage, first, hard)} /> Gems
              </span>
            ) : (
              <span className="money">
                <Icon id={8} />
                Gear ×1 · {odds?.min}–{odds?.max}★
              </span>
            )}
            <strong>+{xp} XP per knight</strong>
          </div>
          {mode === "Dragon" && <p>Goldsmith · {jewelProgress(save)}</p>}
          <p>
            {campaign
              ? completed === stages.length
                ? difficulties[d] +
                  " complete. Replay any stage for gold and XP."
                : d < 2 && !unlocked(save, d + 1)
                  ? "Finish " +
                    difficulties[d] +
                    " to unlock " +
                    difficulties[d + 1] +
                    "."
                  : "Enhance gear to challenge higher levels."
              : tower
                ? "Every tenth floor awards 500 gems on first clear."
                : pool(stage)
                    .map((i) => sets[i])
                    .join(" or ") +
                  " set · " +
                  (1 + Math.floor(stage / 3)) +
                  " ore"}
          </p>
          {odds && (
            <details className="dropOdds" key={stage + "-" + hard}>
              <summary>Drop rates · {odds.rarities[4] / 10}% Legendary</summary>
              <p>
                Ancient · {ancientChance(hard)}% of Rare or better gear rolls
              </p>
              <div>
                {[odds.rarities, odds.tiers].map((weights, index) => (
                  <div key={index}>
                    {weights.map((w, i) =>
                      w > 0 ? (
                        <span key={i}>
                          {index ? i + 1 + "★" : rarity[i]} <b>{w / 10}%</b>
                        </span>
                      ) : null,
                    )}
                  </div>
                ))}
              </div>
            </details>
          )}
        </div>
        <div className="block">
          <div className="between">
            <h3>Your party</h3>
            <AutoBattle {...control} />
            <button className="link" onClick={() => edit(0)}>
              <Users size={15} /> Choose party
            </button>
          </div>
          <div className="faces partyFaces">
            {save.team.map((id, i) => (
              <button
                key={id}
                aria-label={"Change " + names[id]}
                onClick={() => edit(i)}
              >
                <Face id={id} save={save} />
                <span>{names[id]}</span>
              </button>
            ))}
          </div>
        </div>
        <WarTable {...{ save, stage, mode, update }} />
        <button className="primary big" disabled={locked} onClick={battle}>
          {locked ? (
            <>
              <LockKeyhole size={18} />
              Clear {campaign ? code(stage - 1) : noun + " " + stage} first
            </>
          ) : (
            <>
              <Swords /> Begin battle
            </>
          )}
        </button>
      </aside>
    </main>
  );
}
