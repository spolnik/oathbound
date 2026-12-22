import { useState, useRef, useEffect } from "react";
import {
  Eye,
  Footprints,
  Shield,
  Check,
  LockKeyhole,
  Hourglass,
} from "lucide-react";
import { describe, kit, type Skill } from "./abilities";
import { reactions, type Reaction } from "./reactions";
import { portrait } from "./art";
import { weaponFor, names } from "./game";
import type { Turn } from "./combat";
import { effects, type Effect } from "./status";
import "./skillWheel.css";

const effectArt: Record<Effect, number> = {
  freeze: 18,
  shock: 19,
  shield: 20,
  guard: 21,
  rend: 22,
  might: 23,
  weak: 24,
  focus: 25,
  blind: 26,
  ward: 27,
  frail: 28,
  crit: 29,
  dull: 5,
  haste: 30,
  slow: 31,
  immortal: 32,
  counter: 33,
  regen: 16,
  rot: 28,
  poison: 34,
  burn: 35,
};
export function skillArt(id: number, s: Skill, index: number) {
  // Keep the underlying action recognizable even with a skill gem socketed.
  const base = kit(id)?.[index];
  if (base?.name === s.name) s = base;
  if (s.name === "Heart of the forge") return 3;
  const weapon = weaponFor(id);
  if (s.name === "Hawkeye") return 9;
  if (s.name === "Wolf bite") return 29;
  if (s.name === "Phoenix volley") return 10;
  if (s.name === "Kindled arrow") return 11;
  if (s.name === "Healing rain") return 15;
  if (s.name === "Raven storm") return 26;
  if (s.effect) return effectArt[s.effect];
  if (s.healing) return s.cleanse ? 14 : s.group ? 17 : 13;
  if (s.taunt) return 1;
  if (s.burn || s.ignite) return 35;
  if (s.poison) return 34;
  if (weapon === "bow") return s.group ? 8 : index ? 7 : 6;
  if (weapon === "clericStaff") return 12;
  if (weapon === "shield") return index ? 1 : 20;
  if (s.weakest) return 5;
  if (s.group) return 4;
  return weapon === "axe" ? 2 : 0;
}
function Emblem({ tile }: { tile: number }) {
  return (
    <i
      className="skillPaint"
      data-art={tile}
      aria-hidden="true"
      style={{
        backgroundPosition:
          (tile % 6) * 20 + "% " + Math.floor(tile / 6) * 20 + "%",
      }}
    />
  );
}
function readiness(o: Turn["options"][number], i: number) {
  return o.shocked
    ? "Shock · Locked"
    : o.remaining
      ? "Ready in " + o.remaining + (o.remaining === 1 ? " turn" : " turns")
      : !o.targets.length
        ? o.skill.healing
          ? "No wounded allies"
          : "Out of reach"
        : i === 0
          ? "Basic attack"
          : "Ready · " + o.skill.cooldown + "-turn cooldown";
}
type Props = {
  labels?: string[];
  ids: number[];
  id: number;
  turn: Turn;
  selected: number;
  moving: boolean;
  select: (index: number) => void;
  march: () => void;
  brace: () => void;
};
type Press = {
  index: number;
  key: number;
  x: number;
  y: number;
  timer: number;
  held: boolean;
  cancelled: boolean;
};
export function SkillWheel({
  labels,
  ids,
  id,
  turn,
  selected,
  moving,
  select,
  march,
  brace,
}: Props) {
  const [inspect, show] = useState<number>();
  const press = useRef<Press | undefined>(undefined),
    suppress = useRef(false);
  const dwell = useRef<number | undefined>(undefined);
  function close() {
    clearTimeout(dwell.current);
    if (press.current) clearTimeout(press.current.timer);
    press.current = undefined;
    show(undefined);
  }
  useEffect(() => {
    window.addEventListener("blur", close);
    document.addEventListener("visibilitychange", close);
    return () => {
      if (press.current) clearTimeout(press.current.timer);
      clearTimeout(dwell.current);
      window.removeEventListener("blur", close);
      document.removeEventListener("visibilitychange", close);
    };
  }, []);
  function start(i: number, key: number, x = 0, y = 0) {
    if (press.current) return;
    clearTimeout(dwell.current);
    suppress.current = false;
    const timer = window.setTimeout(() => {
      if (!press.current || press.current.cancelled) return;
      press.current.held = true;
      show(i);
    }, 320);
    press.current = {
      index: i,
      key,
      x,
      y,
      timer,
      held: false,
      cancelled: false,
    };
  }
  function end(key: number, cancelled = false) {
    const p = press.current;
    if (!p || key !== p.key) return;
    suppress.current = p.held || p.cancelled || cancelled;
    close();
  }
  const item = inspect === undefined ? undefined : turn.options[inspect];
  return (
    <div className="orderSkills">
      {turn.moves && (
        <button
          className="minorCommand stepCommand"
          disabled={!turn.moves.length}
          aria-pressed={moving}
          onClick={march}
          aria-label={turn.moves.length ? "Move" : "Moved"}
        >
          {turn.moves.length ? <Footprints /> : <Check />}
          <em>{turn.moves.length ? "Move" : "Moved"}</em>
        </button>
      )}
      {turn.options.map((o, i) => {
        const s = o.skill,
          locked = !!o.remaining || !o.targets.length,
          note = readiness(o, i);
        return (
          <button
            key={i}
            className="skillMedal"
            data-reaction={!locked ? o.reactions?.[0]?.kind : undefined}
            aria-pressed={!moving && selected === i}
            aria-disabled={locked}
            aria-label={s.name + " " + note}
            aria-description={describe(s)}
            onContextMenu={(e) => e.preventDefault()}
            onPointerEnter={(e) => {
              if (e.pointerType !== "mouse" || e.buttons || press.current)
                return;
              clearTimeout(dwell.current);
              dwell.current = window.setTimeout(() => show(i), 550);
            }}
            onPointerLeave={() => {
              if (!press.current) close();
            }}
            onPointerDown={(e) => {
              if (!e.isPrimary || e.button !== 0) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              start(i, e.pointerId, e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              const p = press.current;
              if (
                p &&
                p.key === e.pointerId &&
                !p.held &&
                Math.hypot(e.clientX - p.x, e.clientY - p.y) > 15
              )
                p.cancelled = true;
            }}
            onPointerUp={(e) => end(e.pointerId)}
            onPointerCancel={(e) => end(e.pointerId, true)}
            onLostPointerCapture={(e) => end(e.pointerId, true)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                end(-1, true);
                return;
              }
              if (e.key === " ") {
                e.preventDefault();
                if (!e.repeat) start(i, -1);
              }
            }}
            onKeyUp={(e) => {
              if (e.key === " ") {
                e.preventDefault();
                const p = press.current;
                end(-1);
                if (p?.index === i && !suppress.current && !locked) select(i);
              }
            }}
            onBlur={() => end(-1, true)}
            onClick={(e) => {
              if (!locked && (!suppress.current || e.detail === 0)) select(i);
              suppress.current = false;
            }}
          >
            <span className="skillLabel">{s.name}</span>
            <Emblem tile={skillArt(id, s, i)} />
            {locked ? (
              <b className="dialWait">
                {o.shocked || !o.remaining ? (
                  <LockKeyhole size={17} />
                ) : (
                  o.remaining
                )}
              </b>
            ) : null}
            {s.stone !== undefined && (
              <i className="dialGem" data-gem={s.stone} />
            )}
          </button>
        );
      })}
      {turn.moves && (
        <button
          className="minorCommand"
          onClick={brace}
          aria-label={turn.watch ? "Overwatch" : "Brace"}
          title={
            turn.watch
              ? "Gain a 24% Shield and fire on the first enemy moving into sight for 80% of ATK"
              : "End turn with a 24% Shield"
          }
        >
          {turn.watch ? <Eye /> : <Shield />}
          <em>{turn.watch ? "Watch" : "Brace"}</em>
        </button>
      )}
      {item && inspect !== undefined && (
        <SkillDescription
          labels={labels}
          id={id}
          inspect={inspect}
          skill={item.skill}
          targets={item.targets.map((j) => ids[j])}
          screened={item.screened}
          units={ids}
          events={item.reactions}
          status={
            item.remaining || !item.targets.length
              ? readiness(item, inspect)
              : "Ready"
          }
        />
      )}
    </div>
  );
}

function SkillDescription({
  labels = names,
  id,
  skill,
  inspect,
  status,
  targets,
  screened,
  events,
  units,
}: {
  labels?: string[];
  events?: Reaction[];
  units?: number[];
  targets?: number[];
  screened?: boolean;
  id: number;
  skill: Skill;
  inspect: number;
  status: string;
}) {
  return (
    <div className="skillRead" role="tooltip">
      <div>
        <Emblem tile={skillArt(id, skill, inspect)} />
        <div>
          <small>
            {inspect < 0
              ? "Special attack"
              : inspect === 0
                ? "Basic attack"
                : "Skill " + inspect}{" "}
            ·{" "}
            {skill.healing
              ? skill.group
                ? "Whole party"
                : "One ally"
              : skill.group
                ? screened
                  ? "In reach"
                  : "All enemies"
                : "One enemy"}
          </small>
          <h3>{skill.name}</h3>
        </div>
      </div>
      <p>
        {screened
          ? describe(skill).replace("all enemies", "all enemies in reach")
          : describe(skill)}
      </p>
      {skill.burn && <p>{effects.burn.join(" · ")}</p>}
      {skill.poison && <p>{effects.poison.join(" · ")}</p>}
      {events &&
        units &&
        [...new Set(events.map((e) => e.kind))].map((kind) => (
          <p className="inspectReaction" key={kind} data-kind={kind}>
            <b>
              {reactions[kind][0]} ·{" "}
              {events
                .filter((e) => e.kind === kind)
                .map((e) => labels[units[e.origin]])
                .join(", ")}
            </b>{" "}
            {reactions[kind][1]}
          </p>
        ))}
      {!!targets?.length && (
        <div className="inspectTargets">
          <small>
            {status === "Casting"
              ? "Targets"
              : skill.healing
                ? "Allies"
                : "In reach"}
          </small>
          {targets.map((j, i) => (
            <i key={i} style={portrait(j)} role="img" aria-label={labels[j]} />
          ))}
          {targets.length === 1 && <span>{labels[targets[0]]}</span>}
        </div>
      )}
      <footer>
        <Hourglass size={14} />
        {skill.cooldown ? skill.cooldown + " turns" : "No cooldown"}
        <strong>{status}</strong>
      </footer>
    </div>
  );
}

export function Casting({
  labels,
  targets,
  id,
  skill,
  onHold,
}: {
  id: number;
  skill: Skill;
  targets: number[];
  labels?: string[];
  onHold: (value: boolean) => void;
}) {
  const index = kit(id)?.findIndex((s) => s.name === skill.name) ?? -1;
  const [reading, show] = useState(false);
  const down = () => {
    show(true);
    onHold(true);
  };
  const up = () => {
    show(false);
    onHold(false);
  };
  useEffect(() => {
    function release() {
      show(false);
      onHold(false);
    }
    window.addEventListener("blur", release);
    document.addEventListener("visibilitychange", release);
    return () => {
      window.removeEventListener("blur", release);
      document.removeEventListener("visibilitychange", release);
      onHold(false);
    };
  }, [onHold]);
  return (
    <>
      <button
        className="castMedal"
        aria-label={"Inspect " + skill.name}
        aria-description={describe(skill)}
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          if (e.button !== 0 || !e.isPrimary) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          down();
        }}
        onPointerUp={up}
        onPointerCancel={up}
        onLostPointerCapture={up}
        onKeyDown={(e) => {
          if (e.key === " " || e.key === "Enter") {
            e.preventDefault();
            down();
          }
        }}
        onKeyUp={up}
        onBlur={up}
      >
        <Emblem tile={skillArt(id, skill, index)} />
      </button>
      {reading && (
        <SkillDescription
          labels={labels}
          skill={skill}
          id={id}
          inspect={index}
          targets={targets}
          status="Casting"
        />
      )}
    </>
  );
}
