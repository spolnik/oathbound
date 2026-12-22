import { type CSSProperties, useState, useRef, useEffect } from "react";
import { ChevronRight, Hexagon, X } from "lucide-react";
import {
  planBattle,
  previewBattle,
  engineForce,
  type Engine,
} from "./adventureTactics";
import { portrait } from "./art";
import { type Save, names, roles } from "./game";
import { type Mode, depthRules, hardTrial } from "./modes";
import { deploy, layouts, moveSlot } from "./kingdom/tactics";
import { deployHex, sight } from "./skirmish";
import { hexName, row, col, hexes, gateHex, ladders, ramparts } from "./vault";
import { type Update } from "./ui";
import "./warTable.css";

type Props = { save: Save; update: Update; mode: Mode; stage: number };
const seats = Array.from({ length: 6 }, (_, i) => deployHex(i));
const face = (id: number, black = false) => (
  <i
    className="face"
    data-dragon={id === 16 ? (black ? "black" : "red") : undefined}
    style={portrait(id)}
    aria-hidden="true"
  />
);
export function WarTable({ save, update, mode, stage }: Props) {
  return (
    <BattlePlan
      mode={mode}
      stage={stage}
      black={mode === "Dragon" && hardTrial(save, mode)}
      plan={planBattle(save, mode, stage)}
      preview={(slots, engine, wave) =>
        previewBattle(save, mode, stage, slots, engine, wave)
      }
      apply={(slots, engine, team) =>
        update((s) => {
          s.adventurePlan = { team: [...team], slots: [...slots], engine };
        })
      }
    />
  );
}
type TableProps = {
  mode: Mode;
  stage: number;
  heading?: string;
  escort?: number;
  black?: boolean;
  returnLabel?: string;
  preview: (
    slots?: number[],
    engine?: Engine,
    wave?: number,
  ) => ReturnType<typeof previewBattle>;
  apply: (slots: number[], engine: Engine, team: number[]) => void;
};
export function BattlePlan({
  plan,
  ...props
}: TableProps & { plan: ReturnType<typeof planBattle> }) {
  const [open, show] = useState(false);
  const { field, terrain, road, omen } = plan;
  const name = field.siege
    ? field.siege.engine + " · Siege"
    : field.rune
      ? field.rune.name + " rune"
      : field.vault && !road
        ? props.returnLabel
          ? plan.title
          : "Ashwing’s vault"
        : road
          ? "Three waves"
          : (omen ?? terrain);
  return (
    <>
      <button
        className="inspectPlan"
        onClick={() => show(true)}
        aria-label={"Battle plan · " + name}
      >
        <Hexagon size={15} />
        Battle plan <b>{name}</b>
        <ChevronRight size={16} />
      </button>
      {open && <Planning {...props} close={() => show(false)} />}
    </>
  );
}

function Planning({
  preview,
  apply,
  heading,
  escort,
  black,
  returnLabel,
  mode,
  stage,
  close,
}: TableProps & { close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  const [slots, place] = useState<number[]>();
  const [engine, choose] = useState<Engine>();
  const [wave, visit] = useState(1);
  const [pick, select] = useState<number>();
  const {
    board,
    ids,
    health,
    goal,
    title,
    formation,
    chosen,
    field,
    team,
    terrain,
    road,
    omen,
  } = preview(slots, engine, wave);
  const { rune, siege } = field;
  const fixed = !board.line;
  const target = board.line?.objective;
  const reachable =
    pick === undefined || health?.[pick] === 0
      ? []
      : board.positions.filter(
          (cell, index) =>
            index >= 4 &&
            cell >= 0 &&
            sight(board, board.positions[pick], cell, roles[team[pick]]),
        );
  const how =
    goal.type === "Break"
      ? "Defeat " + names[ids[goal.target]]
      : "Hold " + hexName(target ?? 0);
  const hazards = depthRules(mode, stage);
  const note = fixed
    ? "Dodge the red footprint. Every third breath hits the whole vault. Brace or take cover."
    : board.omen === "Crucible"
      ? "Dodge the cross or land three direct hits to vent the first pulse. Later pulses need " +
        hazards.vent +
        " hits, then " +
        hazards.hotVent +
        " below half health."
      : board.omen === "Whiteout"
        ? "Move out of marked rows to avoid Freeze. The second phase strips blessings."
        : board.omen === "Soul tithe"
          ? "Leave the marked graves and cleanse debuffs before the tithe."
          : siege
            ? "Climb at A5 or E5. Breach the gate at C5 to stop the tower. Order an extra strike once per round."
            : rune
              ? "Occupy " +
                hexName(rune.cell) +
                (rune.tower
                  ? " at the end of round two or the guards gain the " +
                    rune.name +
                    " rune."
                  : " at the end of round two to claim the " +
                    rune.name +
                    " rune before your opponent.") +
                " It changes flanks every three rounds."
              : terrain === "River crossing"
                ? "Fire ignites oil. Strike from a lightning tile to chain damage through enemies in the same pool."
                : terrain === "Caverns"
                  ? "Light the oil with fire. Step onto high ground for 25% more strike damage."
                  : "Take high ground for 25% more strike damage. Rocks block line of sight. Flank archers to stop their overwatch.";
  function position(cell: number) {
    const slot = seats.indexOf(cell);
    const who = formation.indexOf(slot);
    if (pick === undefined) {
      if (who >= 0) select(who);
      return;
    }
    place(moveSlot(formation, pick, slot));
    select(undefined);
  }
  const key = [
    ["height", "High ground", "▲"],
    ["rock", "Rock", "◆"],
    ["oil", "Oil", "●"],
    ["pool", "Water", "≈"],
    ["storm", "Lightning", "ϟ"],
    ["danger", "Danger", "!"],
    ["wall", "Wall", "╬"],
    ["ladder", "Climb", "⇧"],
    ["gate", "Gate", "▣"],
    ["goal", "Objective", "✧"],
  ];
  function kind(cell: number) {
    if (board.danger.includes(cell)) return "danger";
    if (siege && cell === gateHex) return "gate";
    if (siege && ladders.includes(cell)) return "ladder";
    if (siege && ramparts.includes(cell)) return "wall";
    if (cell === target || cell === rune?.cell) return "goal";
    if (board.basalt.includes(cell)) return "rock";
    if (board.oil.includes(cell)) return "oil";
    if (board.line?.storm.includes(cell)) return "storm";
    if (board.line?.water.includes(cell)) return "pool";
    if (board.line?.heights.includes(cell)) return "height";
  }
  const marks: (string | undefined)[] = hexes.map(kind);
  return (
    <dialog
      ref={ref}
      className="adventureTable"
      aria-label="Battle plan"
      onCancel={close}
    >
      <div className="strategyHead">
        <div>
          <small>
            {heading ?? mode} · {road ? road.areas[wave - 1] + " · " : ""}
            {fixed ? "Vault" : terrain}
          </small>
          <h2>{title}</h2>
        </div>
        <button aria-label="Close battle plan" onClick={close}>
          <X size={20} />
        </button>
      </div>
      {road && (
        <div className="planChoices planWaves">
          {road.areas.map((area, i) => (
            <button
              key={area}
              aria-pressed={i === wave - 1}
              onClick={() => {
                visit(i + 1);
                select(undefined);
              }}
            >
              {i === 2 ? "Boss" : "Wave " + (i + 1)}
            </button>
          ))}
        </div>
      )}
      <div className="planSurface" aria-label="Opening positions">
        {hexes.map((cell) => {
          const i = board.positions.indexOf(cell),
            id = ids[i],
            ally = i >= 0 && i < 4;
          const seat = !fixed && seats.includes(cell);
          const info = key.find(([k]) => k === marks[cell]);
          const label = [
            hexName(cell),
            i >= 0 ? names[id] : seat ? "Open" : "",
            info?.[1],
            reachable.includes(cell) ? "In reach" : "",
            ally && health
              ? health[i] === 0
                ? "Fallen"
                : Math.round(100 * health[i]) + "% HP"
              : "",
            ally && id === escort ? "Escort" : "",
          ]
            .filter(Boolean)
            .join(" · ");
          const style = {
            "--across":
              ((col(cell) + 0.5 + (row(cell) % 2) * 0.5) / 9.5) * 100 + "%",
            "--down": ((0.6 + row(cell)) / 5.2) * 100 + "%",
          } as CSSProperties;
          const tile = (
            <span
              className="planHex"
              data-kind={marks[cell]}
              data-reachable={reachable.includes(cell) || undefined}
              data-side={i < 0 ? undefined : ally ? "ally" : "enemy"}
              data-fallen={(ally && health?.[i] === 0) || undefined}
            >
              {i >= 0 ? face(id, black) : (info?.[2] ?? (seat ? "+" : ""))}
              {i >= 0 && info && <strong>{info[2]}</strong>}
              {(seat || marks[cell] === "goal" || (ally && health)) && (
                <em>{hexName(cell)}</em>
              )}
            </span>
          );
          return seat ? (
            <button
              key={cell}
              style={style}
              aria-pressed={pick === i}
              aria-label={label}
              onClick={() => position(cell)}
            >
              {tile}
            </button>
          ) : (
            <span
              key={cell}
              style={style}
              role="img"
              aria-label={label}
              title={label}
            >
              {tile}
            </span>
          );
        })}
      </div>
      <div className="terrainKey">
        {key
          .filter(([k]) => marks.includes(k))
          .map(([k, label, icon]) => (
            <span key={k}>
              <b data-kind={k}>{icon}</b> {label}
            </span>
          ))}
      </div>
      {health && (
        <div className="planCompany" aria-label="Company health">
          {team.map((id, i) => (
            <span
              key={id}
              data-selected={pick === i}
              data-hurt={health[i] < 0.5}
            >
              <b>{hexName(board.positions[i])}</b> {names[id]}{" "}
              <strong>{Math.round(100 * health[i])}%</strong>
            </span>
          ))}
        </div>
      )}
      <div className="planBrief">
        <section>
          <small>
            {escort !== undefined
              ? "Protect " + names[escort] + " for a seal"
              : fixed
                ? "Dragon chamber"
                : "Deployment"}
          </small>
          <p aria-live="polite">
            {fixed
              ? "Positions are fixed at the roost. Move before attacking."
              : pick === undefined
                ? "Choose a knight to check range, then a blue hex to move or swap."
                : names[team[pick]] +
                  " · " +
                  roles[team[pick]] +
                  (health?.[pick] === 0
                    ? " · Fallen"
                    : reachable.length
                      ? " · " + reachable.length + " in reach (gold)"
                      : " · Move to reach enemies") +
                  " · Choose a blue hex."}
          </p>
          {!fixed && (
            <div className="planChoices">
              {Object.entries(layouts).map(([name, value]) => {
                const next = deploy(team, value);
                return (
                  <button
                    key={name}
                    aria-pressed={next.every((v, i) => formation[i] === v)}
                    onClick={() => {
                      place(next);
                      select(undefined);
                    }}
                  >
                    {name}
                  </button>
                );
              })}
            </div>
          )}
        </section>
        <section>
          <small>
            {siege
              ? "Gate · " +
                siege.max +
                " HP" +
                (target !== undefined
                  ? " · Hold " + hexName(target) + " at end of R2"
                  : "")
              : rune
                ? rune.name + " rune"
                : road && wave > 1
                  ? wave === 3
                    ? (omen ?? "Survive the inferno") + " · full party forecast"
                    : "Formation resets · wounds carry over"
                  : !fixed
                    ? how + " by round 2"
                    : "Survive the inferno"}
          </small>
          {siege && (
            <div className="planChoices">
              {(["Ram", "Catapult"] as const).map((tool) => (
                <button
                  key={tool}
                  aria-pressed={chosen === tool}
                  onClick={() => choose(tool)}
                >
                  {tool} · {engineForce(siege, tool)}
                  {tool === "Catapult" ? " + splash" : ""}
                </button>
              ))}
            </div>
          )}
          <p>{note}</p>
        </section>
      </div>
      <button
        className="applyPlan"
        onClick={() => {
          if (!fixed || road) apply(formation, chosen, team);
          close();
        }}
      >
        {fixed && !road
          ? (returnLabel ??
            (heading ? "Back to journey" : "Back to expedition"))
          : "Save battle plan"}
      </button>
    </dialog>
  );
}
