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
  code,
  enemies,
  level,
  names,
  pool,
  sets,
  stages,
  type Save,
} from "./game";
import { Currency, Face, Icon } from "./ui";
const points = [
  [15, 72],
  [32, 55],
  [51, 62],
  [68, 47],
  [84, 30],
];
export function Campaign({
  save,
  stage,
  select,
  battle,
  edit,
}: {
  save: Save;
  stage: number;
  select: (i: number) => void;
  battle: () => void;
  edit: (slot: number) => void;
}) {
  const chapter = Math.floor(stage / 5);
  const base = chapter * 5;
  const { gold, shards } = bounty(stage, stage >= save.cleared);
  const locked = stage > save.cleared;
  return (
    <main className="campaign">
      <div className="map">
        <div className="heading">
          <small>Chapter {["I", "II", "III"][chapter]}</small>
          <h1>{chapters[chapter]}</h1>
          <div className="progress">
            <Flag size={16} /> {Math.max(0, Math.min(5, save.cleared - base))} /
            5 stages cleared
          </div>
        </div>
        <svg className="route" viewBox="0 0 100 100" preserveAspectRatio="none">
          <path
            vectorEffect="non-scaling-stroke"
            d="M15 72 C22 69 21 55 32 55 S43 62 51 62 S55 49 68 47 S77 38 84 30"
          />
        </svg>
        {points.map(([x, y], j) => {
          const i = base + j;
          const Mark =
            i < save.cleared
              ? Check
              : j === 4
                ? Skull
                : i > save.cleared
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
                (i > save.cleared ? "locked " : "") +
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
                select(Math.min(i * 5 + 4, Math.max(save.cleared, i * 5)))
              }
            >
              {["I", "II", "III"][i]}
            </button>
          ))}
          <button
            aria-label="Next chapter"
            disabled={chapter === 2}
            onClick={() => select(base + 5)}
          >
            <ChevronRight />
          </button>
        </div>
      </div>
      <aside className="dossier panel">
        <div className="stageTitle">
          <small>
            {stage % 5 === 4 ? "Boss · " : ""}Stage {code(stage)}
          </small>
          <h2>{stages[stage]}</h2>
        </div>
        <div className="block">
          <div className="between">
            <h3>Enemies</h3>
            <span>Lv. {level(stage)}</span>
          </div>
          <div className="faces foes">
            {enemies(stage).map((id, i) => (
              <Face key={i} id={id} />
            ))}
          </div>
        </div>
        <div className="block">
          <div className="between">
            <h3>Rewards</h3>
            {stage >= save.cleared && <em>First clear</em>}
          </div>
          <div className="rewards">
            <Currency id={6} n={gold} />
            <Currency id={7} n={shards} />
            <span className="money">
              <Icon id={8} />
              Gear ×1
            </span>
          </div>
          <p>
            {pool(stage)
              .map((i) => sets[i])
              .join(" or ")}{" "}
            · {1 + Math.floor(stage / 3)}–{2 + Math.floor(stage / 3)}★
          </p>
        </div>
        <div className="block">
          <div className="between">
            <h3>Your party</h3>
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
        <button className="primary big" disabled={locked} onClick={battle}>
          {locked ? (
            <>
              <LockKeyhole size={18} />
              Clear {code(stage - 1)} first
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
