import { useEffect, useRef, useState } from "react";
import { Shield, Flag, X, Move, Swords } from "lucide-react";
import { Face } from "../ui";
import { names } from "../game";
import { deployHex } from "../skirmish";
import { hexName } from "../vault";
import type { World } from "./world";
import { activeId, fieldTeam } from "./armies";
import type { Frame, LiveBattle } from "../combat";
import {
  cells,
  deploy,
  layouts,
  moveSlot,
  prepare,
  terrains,
  onGround,
  goalText,
  type Terrain,
} from "./tactics";
import "./formation.css";

function Board({
  team,
  slots,
  terrain,
  index,
  click,
  tactical = false,
  locked = [],
}: {
  team: number[];
  slots: number[];
  terrain: Terrain;
  index: number;
  click: (cell: number) => void;
  tactical?: boolean;
  locked?: number[];
}) {
  return (
    <>
      <div className="formationTerrain">
        <Flag size={14} />
        {terrain} ·{" "}
        {tactical ? (
          "Starting hexes"
        ) : (
          <>
            {terrains[terrain].attack
              ? "+12% strike damage"
              : "−15% incoming strike damage"}{" "}
            on gold tiles
          </>
        )}
      </div>
      <div className="deploymentGrid">
        {cells.map((label, cell) => {
          const i = slots.indexOf(cell),
            covered =
              !tactical &&
              cell >= 3 &&
              slots.includes(cell - 3) &&
              !locked.includes(slots.indexOf(cell - 3));
          return (
            <button
              key={cell}
              type="button"
              aria-label={
                label + (i === -1 ? " · Empty" : " · " + names[team[i]])
              }
              data-advantage={
                (!tactical && onGround(terrain, cell)) || undefined
              }
              disabled={locked.includes(i)}
              aria-pressed={i >= 0 && i === index}
              onClick={() => click(cell)}
            >
              <span>
                {label}
                {tactical ? " · " + hexName(deployHex(cell)) : ""}
                {covered && <Shield size={12} />}
              </span>
              {i === -1 ? <Move size={25} /> : <Face id={team[i]} />}
              <b>{i === -1 ? "Open" : names[team[i]]}</b>
            </button>
          );
        })}
      </div>
      {tactical ? (
        <p>
          Choose starting positions for this army. Melee fighters need an
          adjacent target. Ranged attacks reach five hexes, or six from high
          ground. Check Battle plan at a guarded site for obstacles and lines of
          fire.
        </p>
      ) : (
        <p>
          Guardians and Reavers must break the front line before striking the
          rear, even with sweeps. Ranged attacks and spells can reach both rows.
          Front knights deal 6% more strike damage. A living front knight
          shields the ally directly behind them from 20% of strike damage.
        </p>
      )}
    </>
  );
}

function Sheet({
  close,
  children,
}: {
  close: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="deploymentSheet"
      aria-label="Battle formation"
      onCancel={close}
    >
      <button
        className="closeFormation"
        aria-label="Close formation"
        onClick={close}
      >
        <X size={21} />
      </button>
      {children}
    </dialog>
  );
}
export function Formation({
  w,
  at,
  edit,
}: {
  w: World;
  at: number;
  edit: (fn: (next: World) => void) => void;
}) {
  const [slots, arrange] = useState<number[]>(),
    [index, pick] = useState(0);
  const p = w.sides[0],
    team = fieldTeam(p.save.team),
    plan = prepare(w, 0, at, team);
  const close = () => arrange(undefined);
  const prompt = slots?.[index];
  return (
    <>
      <button
        className="link"
        onClick={() => {
          pick(-1);
          arrange(plan.slots);
        }}
      >
        Formation
      </button>
      {slots && (
        <Sheet close={close}>
          <small>Army {activeId(p) + 1} · Selected ground</small>
          <h2>Battle formation</h2>
          <div className="formationTypes">
            {Object.entries(layouts).map(([name, value]) => (
              <button key={name} onClick={() => arrange(deploy(team, value))}>
                {name}
              </button>
            ))}
          </div>
          <Board
            tactical
            team={team}
            slots={slots}
            terrain={plan.terrain}
            index={index}
            click={(cell) => {
              const other = slots.indexOf(cell);
              if (index < 0) {
                if (other >= 0) pick(other);
                return;
              }
              if (other !== index) arrange(moveSlot(slots, index, cell));
              pick(-1);
            }}
          />
          <p>
            {prompt === undefined
              ? "Choose a knight, then another tile to move or swap."
              : "Move " +
                names[team[index]] +
                " from " +
                cells[prompt].toLowerCase() +
                " to another tile, or select again to release."}
          </p>
          <div className="formationTypes">
            <button
              onClick={() => {
                edit((next) => {
                  delete next.sides[0].formations?.[activeId(p)];
                });
                close();
              }}
            >
              Auto by terrain
            </button>
            <button
              className="primary"
              onClick={() => {
                edit((next) => {
                  (next.sides[0].formations ??= {})[activeId(p)] = slots;
                });
                close();
              }}
            >
              Save formation
            </button>
          </div>
        </Sheet>
      )}
    </>
  );
}
export function BattlePlan({
  fight,
  state,
  manual,
  inspect,
}: {
  fight: LiveBattle;
  state: Frame;
  manual: boolean;
  inspect: (b: boolean) => void;
}) {
  const [open, show] = useState(false);
  const d = fight.deployment,
    goal = state.goal;
  if (!d || !goal) return null;
  const close = () => {
    show(false);
    inspect(false);
  };
  const actor = manual && fight.canShift ? fight.turn?.actor : undefined;
  const status =
    goal.status === "Open"
      ? goalText(
          goal,
          fight.ids.map((id) => names[id]),
        )
      : goal.status === "Won"
        ? "Won · Attack up"
        : "Lost";
  const slots = (manual ? d.slots : state.slots)!.slice(0, 4);
  const locked = state.hp
    .slice(0, 4)
    .flatMap((hp, i) =>
      !hp || state.statuses[i].some((s) => s.kind === "freeze") ? [i] : [],
    );
  return (
    <>
      <button
        className="missionBar"
        onClick={() => {
          show(true);
          inspect(true);
        }}
        aria-label="Battle tactics"
        data-result={goal.status}
      >
        <span>
          <Flag size={13} />
          {d.terrain}
        </span>
        <b>{status}</b>
        <span>
          {actor === undefined ? "Inspect" : "Reposition"} <Move size={13} />
        </span>
      </button>
      {open && (
        <Sheet close={close}>
          <small>
            Battle orders · Round {manual ? fight.turn?.round : state.round}
          </small>
          <h2>
            {actor === undefined
              ? "Tactical overview"
              : "Move " + names[fight.ids[actor]]}
          </h2>
          <div className="formationGoal">
            <Swords size={16} />{" "}
            {goalText(
              goal,
              fight.ids.map((id) => names[id]),
            )}{" "}
            · {goal.status}
          </div>
          <p>
            Win the objective for two turns of Attack up. A quick victory
            settles it early. Frozen units cannot hold a tile.
          </p>
          <Board
            team={fight.ids.slice(0, 4)}
            terrain={d.terrain}
            index={actor ?? -1}
            slots={slots}
            locked={actor === undefined ? [-1, 0, 1, 2, 3] : locked}
            click={(cell) => {
              if (fight.reposition(cell)) close();
            }}
          />
          <p>
            {actor !== undefined
              ? "Pick a tile to move or swap without spending your attack. One move per round."
              : manual
                ? "You have used this round’s move."
                : "Switch Auto off to reposition during your turn."}
          </p>
          <button className="primary" onClick={close}>
            Return to battle
          </button>
        </Sheet>
      )}
    </>
  );
}
