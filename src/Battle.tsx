import { runeOrder } from "./contests";
import { RidersPanel, RidersOrder } from "./RidersPanel";
import { openLane } from "./cavalry";
import { reactions } from "./reactions";
import { attackGuide } from "./reach";
import { cover, hexName } from "./vault";
import { VaultBoard } from "./VaultBoard";
import "./vault.css";
import { useEffectEvent, useEffect, useRef, useState } from "react";
import {
  Castle,
  TriangleAlert,
  Shield,
  LockKeyhole,
  Swords,
  Camera,
  Crosshair,
  X,
  ZoomIn,
  ZoomOut,
  Pause,
  Play,
  Box,
  LayoutGrid,
} from "lucide-react";
import { present } from "./routes";
import { fighterName, sideTotal } from "./Report";
import { kingAwake, code, scenery, roles } from "./game";
import type { Frame, LiveBattle } from "./combat";

import { Effects, BattleEffects } from "./BattleEffects";
import { effects as labels, shieldHP } from "./status";
import { SkillWheel, Casting } from "./SkillWheel";
import { AutoBattle, type BattleControl } from "./AutoBattle";
import { Face } from "./ui";
import { dragonLighting } from "./graphics";
import type { battlefield } from "./arena/battlefield";
import { release, impact, groundContact, finishingBlow } from "./battleAudio";
import {
  battleScore,
  playBattleAudio,
  playHoofbeat,
  stopBattleAudio,
  stopVoice,
} from "./music";
import "./battle.css";
import "./reach.css";

const actionKey = "oathbound.actionCamera";
const speedKey = "oathbound.battleSpeed";
function rememberedSpeed() {
  try {
    const value = Number(localStorage.getItem(speedKey));
    return value === 2 || value === 4 ? value : 1;
  } catch {
    return 1;
  }
}
function VentGauge({ furnace }: { furnace: NonNullable<Frame["furnace"]> }) {
  const { hits, needed, imminent } = furnace;
  return (
    <div
      className="ventGauge"
      role="meter"
      aria-label="Furnace vent"
      aria-valuenow={Math.min(hits, needed)}
      aria-valuemin={0}
      aria-valuemax={needed}
      data-vent={hits >= needed ? "open" : imminent ? "danger" : "charging"}
    >
      {Array.from({ length: needed }, (_, i) => (
        <i key={i} data-hit={i < hits} />
      ))}
    </div>
  );
}
const hpPerSection = 250;
// Position cuts against maximum health so damage never moves a boundary.
function HealthBar({
  hp,
  shield,
  max,
  label,
}: {
  hp: number;
  shield: number;
  max: number;
  label?: string;
}) {
  // Slide the full-sized gradient behind the clip. Even one remaining
  // hit point keeps a visible sliver and never scales a shadow to zero.
  const fill = {
    transform:
      hp > 0
        ? "translateX(max(calc(2px - 100%), " + (hp / max - 1) * 100 + "%))"
        : "translateX(-100%)",
  };
  return (
    <span
      className="hpStrip"
      title={hp + " / " + max + " HP · " + hpPerSection + " HP per section"}
    >
      {label && (
        <meter min={0} max={max} value={hp} aria-label={label + " health"} />
      )}
      <span className="hpTrail" style={fill} />
      <span className="hpFill" style={fill} />
      {shield > 0 && (
        <span
          className="hpShield"
          style={{ width: (100 * shield) / max + "%" }}
          title={shield + " Shield HP"}
        />
      )}
      <span className="hpTicks">
        {Array.from({ length: Math.ceil(max / hpPerSection) - 1 }, (_, i) => (
          <i
            key={i}
            style={{ left: ((i + 1) * hpPerSection * 100) / max + "%" }}
          />
        ))}
      </span>
    </span>
  );
}

import { BattlePlan } from "./kingdom/Formation";
import { cells } from "./kingdom/tactics";
type Props = {
  fight: LiveBattle;
  control: BattleControl;
  stage: number;
  mode: string;
  title: string;
  chapter: number;
  finish: () => void;
  vaultGPU?: boolean;
  bossPreview?: React.ReactNode;
};
export function Battle({
  fight,
  stage,
  finish,
  mode,
  title,
  chapter,
  control,
  vaultGPU,
  bossPreview,
}: Props) {
  const { frames, ids } = fight;
  const nameAt = (i: number) => fighterName(ids, i, fight.labels);
  useEffect(() => {
    battleScore(true);
    return () => battleScore(false);
  }, []);
  const { auto } = control;
  const [waiting, wait] = useState(false);
  const [skillIndex, selectSkill] = useState(0);
  const [hover, hoverUnit] = useState(-1);
  const turn = waiting && !auto ? fight.turn : undefined;
  const [motion, setMotion] = useState<boolean>();
  const board = turn && frames.at(-1)?.vault;
  const moving =
    !!turn?.moves?.length &&
    (motion ??
      (!turn.options[0].targets.length ||
        (!!board &&
          !board.inferno &&
          board.danger.includes(board.positions[turn.actor]))));
  const option = turn?.options[skillIndex];
  const preview = option?.reactions?.filter(
    (e) => option.skill.group || hover < 0 || hover === e.origin,
  );
  const reactionHint = preview?.length
    ? [...new Set(preview.map((e) => reactions[e.kind][0]))].join(" · ")
    : undefined;
  const [pinned, pin] = useState(-1);
  const eligible = (i: number) =>
    command
      ? !!board && !!state.hp[i] && openLane(board, board.positions[i] % 9)
      : option?.targets.includes(i);
  const inspectable = (i: number) =>
    !!turn &&
    !command &&
    !option?.skill.healing &&
    i >= 4 &&
    !!state.hp[i] &&
    present(i, frame.wave);
  const [focus, setFocus] = useState(-1);
  const [signalling, signalFor] = useState<typeof turn>();
  const command =
    turn && turn === signalling
      ? frames.at(-1)?.riders?.find((r) => r.friendly && !r.locked)
      : undefined;
  function canFocus(i: number) {
    return auto && i >= 4 && !!state.hp[i] && present(i, frame.wave);
  }
  function issue(target: number) {
    if (canFocus(target)) {
      setFocus((current) => (current === target ? -1 : target));
      return;
    }
    if (!turn || turn !== fight.turn) return;
    if (command) {
      if (target >= 0 && state.hp[target] && board) {
        const column = board.positions[target] % 9;
        if (!openLane(board, column)) return;
        commitOrder({ signal: { column, relief: target < 4 } });
      }
      return;
    }
    if (!eligible(target)) {
      if (inspectable(target)) {
        pin(target);
        hoverUnit(-1);
        if (turn.moves?.length) setMotion(true);
      }
      return;
    }
    commitOrder({ skill: skillIndex, target });
  }
  function commitOrder(order: Parameters<LiveBattle["advance"]>[0]) {
    if (!turn || turn !== fight.turn) return;
    signalFor(undefined);
    fight.advance(order);
    pin(-1);
    setMotion(undefined);
    hoverUnit(-1);
    const c = clock.current;
    c.p = 0;
    display(++c.step);
    wait(false);
  }
  const pointAt = useEffectEvent((slot: number, cast: boolean) => {
    if (cast) issue(slot);
    else
      hoverUnit(
        eligible(slot) || canFocus(slot) || inspectable(slot) ? slot : -1,
      );
  });
  const canvas = useRef<HTMLCanvasElement>(null);
  const [classic, switchView] = useState(false);
  const [unavailable, fail] = useState(false);
  const [retryGL, setRetryGL] = useState(false);
  // Keep the backend fixed while issuing orders, including if another tab
  // changes preferences. The practice vault has its own explicit switch.
  const [useDragonGPU] = useState(
    () =>
      vaultGPU ??
      (fight.mode === "Dragon" &&
        !!fight.vault &&
        !!navigator.gpu &&
        dragonLighting()),
  );
  const native = useDragonGPU && !retryGL;
  const [ready, setReady] = useState(false);
  const [attempt, retry] = useState(0);
  const [incomplete, missing] = useState(false);
  const [loaded, setLoaded] = useState(0);
  const assets = [
    ...new Set(fight.gear.flat().some(kingAwake) ? [...ids, 0] : ids),
  ];
  const [halted, pause] = useState(false);
  const [inspecting, inspect] = useState(false);
  const [readingSkill, readSkill] = useState(false);
  const paused = halted || inspecting || readingSkill;
  const reduced = useRef(
    matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [speed, setSpeed] = useState<number>(rememberedSpeed);
  const [diagonal, setDiagonal] = useState(false);
  const [zoom, setZoom] = useState(0);
  const [action, setAction] = useState(() => {
    try {
      return (
        localStorage.getItem(actionKey) === "on" &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches
      );
    } catch {
      return false;
    }
  });
  function toggleAction() {
    setAction(!action);
    try {
      localStorage.setItem(actionKey, action ? "off" : "on");
    } catch {
      /* The switch still works without browser storage. */
    }
  }
  const lens = useRef({ diagonal, zoom, action, speed });
  const zoomBy = (delta: number) =>
    setZoom((z) => Math.max(0, Math.min(5, z + delta)));
  function cycleSpeed() {
    const next = speed === 4 ? 1 : speed * 2;
    if (next !== 1) stopVoice();
    setSpeed(next);
    try {
      localStorage.setItem(speedKey, String(next));
    } catch {
      /* Storage may be disabled. */
    }
  }
  useEffect(() => {
    if (paused) stopBattleAudio();
    return stopBattleAudio;
  }, [paused, fight]);
  // Display the final opening snapshot even while models load. Start any
  // queued action at wind-up, or hand control to the first knight immediately.
  const [step, display] = useState(() =>
    Math.min(fight.openingStep + 1, frames.length - 1),
  );
  const [resolved, resolve] = useState(fight.openingStep);
  const scene = useRef<ReturnType<typeof battlefield> | null>(null);
  const clock = useRef({ step, p: step === fight.openingStep ? 1 : 0, t: 0 });
  const state = frames[resolved],
    frame = frames[step];
  // HP resolves at contact. Keep the forecast on the same attack as the
  // painted hexes until the plume clears or control returns to a knight.
  const forecast =
    !classic && !waiting && frame.fracture?.hit.length && step > 0
      ? frames[step - 1]
      : state;
  const rune = state.vault?.line?.rune;
  const holder = rune ? state.vault!.positions.indexOf(rune.cell) : -1;
  const guides = ids.map((_, i) =>
    turn && state.vault && inspectable(i)
      ? attackGuide(state.vault, turn, roles[ids[turn.actor]], skillIndex, i)
      : undefined,
  );
  const examining = inspectable(hover) ? hover : pinned;
  const guide = guides[examining];
  const rangeLabel = guides.find(Boolean)?.label;
  const highlight = guides[pinned]?.tiles;
  const taunter = turn?.taunting.find((i) => i >= 4 && eligible(i));
  const blockedHint =
    examining >= 4 && inspectable(examining) && !eligible(examining)
      ? !guide
        ? taunter !== undefined
          ? "Taunt · Attack " + nameAt(taunter)
          : "Defeat the front line first"
        : guide.reason === "Taunted" && taunter !== undefined
          ? "Taunt · Attack " + nameAt(taunter)
          : guide.reason + " · " + guide.away + " away"
      : undefined;
  const nextStep = guide?.tiles.length
    ? examining === pinned
      ? "Move to a gold star, then attack"
      : "Tap to show attack positions"
    : !turn?.moves?.length
      ? option?.targets.length
        ? "Choose a lit target"
        : "No move left · " +
          (turn?.watch ? "Watch" : "Brace") +
          " or use support"
      : guide?.reason === "Wall blocks attack"
        ? "Climb a flank or breach C5"
        : "Cannot reach this turn · Advance";
  const focused = canFocus(focus) ? focus : -1;
  useEffect(() => {
    if (focused === -1) setFocus(-1);
  }, [focused]);
  const advanceAuto = useEffectEvent(() =>
    fight.advance(focused < 0 ? undefined : { focus: focused }),
  );
  useEffect(() => {
    lens.current = { diagonal, zoom, action, speed };
    const c = clock.current;
    scene.current?.draw(c.step, c.p, c.t, lens.current);
  }, [
    diagonal,
    zoom,
    action,
    speed,
    focused,
    moving,
    turn,
    pinned,
    skillIndex,
    examining,
  ]);
  useEffect(() => {
    if (classic) return;
    let disposed = false;
    setReady(false);
    missing(false);
    setLoaded(0);
    function loadedAsset() {
      if (!disposed) setLoaded((n) => n + 1);
    }
    function fallback() {
      if (!disposed) {
        if (native) {
          // A device can be lost during a manual turn. Keep the fight and
          // its clock intact while React mounts a fresh WebGL canvas.
          setReady(false);
          setRetryGL(true);
          return;
        }
        fail(true);
        switchView(true);
      }
    }
    const surface = canvas.current!;
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey || !e.deltaY) return;
      e.preventDefault();
      zoomBy(-Math.sign(e.deltaY));
    };
    surface.addEventListener("wheel", wheel, { passive: false });
    surface.addEventListener("webglcontextlost", fallback);
    let releaseModels: (() => void) | undefined;
    import("./arena/battlefield")
      .then(async (arena) => {
        const { battlefield, prepareKnights, battleMaps } = arena;
        if (disposed) return;
        releaseModels = arena.retainKnights(assets);
        const device = native
          ? import("./arena/vaultGPU").then(({ vaultGPU }) =>
              disposed ? undefined : vaultGPU(surface, fallback),
            )
          : Promise.resolve(undefined);
        const support = device.then(
          (gpu) =>
            !disposed &&
            (gpu
              ? gpu.renderer.hasFeature("texture-compression-bc")
              : !!surface
                  .getContext("webgl2", { alpha: true, antialias: true })
                  ?.getExtension("EXT_texture_compression_bptc")),
        );
        const [gpu, compressed, maps, company] = await Promise.all([
          device,
          support,
          battleMaps(fight, chapter)
            .then((m) => {
              loadedAsset();
              return m;
            })
            .catch(() => undefined),
          Promise.all(
            assets.map((id) =>
              prepareKnights(
                [id],
                fight.gear.flatMap((items, i) =>
                  fight.ids[i] === id ? items : [],
                ),
                support,
              )
                .then((complete) => {
                  if (complete) loadedAsset();
                  return complete;
                })
                .catch(() => false),
            ),
          ),
        ]);
        if (disposed) {
          gpu?.dispose();
          return;
        }
        if (!maps || company.includes(false)) {
          releaseModels();
          gpu?.dispose();
          missing(true);
          return;
        }
        try {
          scene.current = battlefield(
            surface,
            fight,
            chapter,
            maps,
            pointAt,
            gpu,
            compressed,
          );
        } catch (error) {
          gpu?.dispose();
          throw error;
        }
        const c = clock.current;
        scene.current.draw(c.step, c.p, c.t, lens.current);
        if (gpu && !(await gpu.firstFrameReady())) return;
        if (!disposed) setReady(true);
      })
      .catch(fallback);
    return () => {
      disposed = true;
      releaseModels?.();
      surface.removeEventListener("wheel", wheel);
      surface.removeEventListener("webglcontextlost", fallback);
      scene.current?.dispose();
      scene.current = null;
    };
  }, [classic, fight, chapter, attempt, native]);
  useEffect(() => {
    if ((!classic && !ready) || paused) return;
    const choosing = waiting && !auto;
    // Keep every 3D party breathing during manual targeting. Only the
    // presentation clock advances, at most 25 times per second.
    if (choosing && (classic || reduced.current)) return;
    let id = 0,
      last = performance.now();
    const c = clock.current;
    function tick(now: number) {
      if (choosing) {
        if (now - last >= 40) {
          c.t += Math.min(0.1, (now - last) / 1000);
          last = now;
          scene.current?.draw(c.step, c.p, c.t, lens.current);
        }
        id = requestAnimationFrame(tick);
        return;
      }
      // Keep breathing, footwork and cloth on a real-time clock. A callback
      // timestamp can precede performance.now() when the effect just mounted.
      const elapsed = Math.max(0, Math.min(0.18, (now - last) / 1000));
      last = Math.max(last, now);
      c.t += elapsed;
      const previous = c.p;
      const duration = frames[c.step].kingStrike
        ? 1.65
        : frames[c.step].pyre
          ? 0.88
          : frames[c.step].ride
            ? reduced.current
              ? 0.92
              : 2.08
            : frames[c.step].walk
              ? 0.74
              : frames[c.step].advancing
                ? classic || reduced.current
                  ? 0.65
                  : 2.55
                : frames[c.step].tick
                  ? fight.route
                    ? 0.42
                    : 0.76
                  : classic
                    ? 0.77
                    : (frames[c.step].wave ?? 3) < 3
                      ? 1.08
                      : !reduced.current &&
                          ids[frames[c.step].actor] === 16 &&
                          (frames[c.step].skill?.effect ||
                            (frames[c.step].fracture &&
                              frames[c.step - 1]?.vault?.sweep))
                        ? 3.15
                        : 1.55;
      // Only dwell on the decisive strike. A manual turn can append more
      // frames, so the latest action is not necessarily the last one.
      const closeUp =
        !classic &&
        !reduced.current &&
        action &&
        speed === 1 &&
        !fight.turn &&
        c.step === frames.length - 1 &&
        finishingBlow(frames[c.step]) !== undefined;
      const progress =
        (elapsed * speed) /
        (closeUp && c.p >= impact ? Math.max(2.62, duration) : duration);
      // Preserve wind-up, contact and recovery samples on a slow GPU.
      c.p +=
        classic ||
        (frames[c.step].tick &&
          !frames[c.step].kingStrike &&
          !frames[c.step].pyre)
          ? progress
          : Math.min(0.16, progress);
      const ride = frames[c.step].ride;
      if (ride && Math.floor(c.p * 9) > Math.floor(previous * 9) && c.p < 1)
        playHoofbeat("road", Math.floor(c.p * 9), !ride.friendly);
      if (
        !frames[c.step].advancing &&
        previous < release &&
        c.p >= release &&
        c.p < impact
      )
        playBattleAudio(ids, frames[c.step], "release", speed);
      if (previous < impact && c.p >= impact) {
        if (!frames[c.step].advancing)
          playBattleAudio(ids, frames[c.step], "impact", speed);
        resolve(c.step);
      }
      if (
        previous < groundContact &&
        c.p >= groundContact &&
        !frames[c.step].advancing
      )
        playBattleAudio(ids, frames[c.step], "landing", speed);
      if (c.p >= 1) {
        if (c.step === frames.length - 1) {
          if (!fight.turn) {
            finish();
            return;
          }
          if (!auto) {
            c.p = 1;
            selectSkill(0);
            pin(-1);
            setMotion(undefined);
            hoverUnit(-1);
            wait(true);
            scene.current?.draw(c.step, c.p, c.t, lens.current);
            return;
          }
          advanceAuto();
          wait(false);
        }
        c.step++;
        c.p = 0;
        display(c.step);
      }
      scene.current?.draw(c.step, c.p, c.t, lens.current);
      id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [
    classic,
    ready,
    paused,
    speed,
    action,
    frames,
    ids,
    finish,
    auto,
    waiting,
    fight,
  ]);
  const actor = turn?.actor ?? (frame.tick ? -1 : frame.actor);
  const marked = (i: number) =>
    i === focused ||
    (eligible(i) &&
      (option?.skill.group || option?.targets.length === 1 || i === hover));
  function targetButton(i: number) {
    if (!eligible(i) && !canFocus(i) && !inspectable(i)) return null;
    return (
      <button
        className="pickTarget"
        aria-label={
          (command
            ? i < 4
              ? "Relieve "
              : "Charge "
            : auto
              ? "Focus "
              : eligible(i)
                ? "Target "
                : "Inspect ") + nameAt(i)
        }
        aria-description={
          !command && guides[i]
            ? guides[i].reason +
              " · " +
              guides[i].away +
              " away · " +
              guides[i].label
            : undefined
        }
        data-range={
          !command && guides[i]?.ready
            ? "ready"
            : inspectable(i) && !eligible(i)
              ? "blocked"
              : undefined
        }
        data-pinned={pinned === i}
        aria-pressed={auto ? i === focused : undefined}
        title={
          auto
            ? i === focused
              ? "Clear focus"
              : "Focus attacks when in reach"
            : undefined
        }
        onPointerEnter={() => hoverUnit(i)}
        onPointerLeave={() => hoverUnit(-1)}
        onFocus={() => hoverUnit(i)}
        onBlur={() => hoverUnit(-1)}
        onClick={() => issue(i)}
      />
    );
  }
  const effects = (i: number) => (
    <Effects
      list={state.statuses[i]}
      taunt={
        turn
          ? turn.taunting.includes(i)
          : state.round === frame.round && state.taunting.includes(i)
      }
    />
  );
  function line(start: number) {
    return (
      <div className={"lineup " + (start ? "enemy" : "")}>
        {ids.slice(start, start ? undefined : 4).map((id, j) => {
          const i = start + j;
          if (!present(i, frame.wave)) return null;
          const slot = (turn ? fight.deployment?.slots : state.slots)?.[i];
          const hex = state.vault?.positions[i];
          const position =
            hex !== undefined && hex >= 0 ? hexName(hex) : undefined;
          const watching = state.vault?.line?.watching[i];
          const intercept =
            state.braced?.includes(i) &&
            state.hp[i] &&
            hex !== undefined &&
            state.riders?.some(
              (r) => !r.relief && r.friendly !== i < 4 && r.column === hex % 9,
            );
          const count = state.embers?.[i] ?? 0;
          const rubies =
            state.pyre?.summoned && state.actor === i ? 5 : count % 5;
          const charged = state.threats?.find((t) => t.actor === i);
          const markedGoal =
            (!state.vault || !!state.vault.line) &&
            state.goal?.status === "Open" &&
            (state.goal.type === "Hold"
              ? i < 4 &&
                (state.vault?.line
                  ? state.vault.line.objective === hex
                  : state.goal.target === slot)
              : state.goal.target === i);
          return (
            <div
              key={i}
              data-charging={charged?.skill.name}
              data-position={slot}
              data-trigger={
                !moving ? preview?.find((e) => e.origin === i)?.kind : undefined
              }
              data-objective={markedGoal || undefined}
              title={
                intercept
                  ? "Braced against cavalry · " + position
                  : watching
                    ? "Overwatch · " + position
                    : (position ??
                      (slot === undefined ? undefined : cells[slot]))
              }
              className={
                "fighter " +
                (marked(i) ? "marked " : "") +
                (i === focused ? "lockedOn " : "") +
                (actor === i ? "active" : state.hp[i] ? "" : "fallen")
              }
            >
              {targetButton(i)}
              {state.embers && fight.gear[i].some(kingAwake) && (
                <div
                  role="meter"
                  aria-valuenow={rubies}
                  aria-valuemax={5}
                  aria-label={nameAt(i) + " · King's Guard"}
                  className="royalGems"
                  title={"King’s Guard · " + rubies + "/5 explosions"}
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <i key={n} data-lit={n <= rubies} />
                  ))}
                </div>
              )}
              {charged && (
                <TriangleAlert
                  className="chargeBadge"
                  size={18}
                  aria-label={charged.skill.name + " · full board"}
                />
              )}
              {intercept ? (
                <Shield
                  className="braceBadge"
                  size={16}
                  aria-label="Braced against cavalry"
                />
              ) : null}
              {i === focused && (
                <Crosshair
                  className="focusBadge"
                  size={22}
                  aria-hidden="true"
                />
              )}
              <Face id={id} label={fight.labels?.[id]} black={fight.hard} />
              <b
                data-rank={
                  position
                    ? position + (watching ? " ◉" : "")
                    : slot === undefined
                      ? undefined
                      : (slot < 3 ? "F" : "R") + ((slot % 3) + 1)
                }
              >
                {nameAt(i)}
              </b>
              {effects(i)}
              <HealthBar
                shield={shieldHP(state.statuses[i])}
                hp={state.hp[i]}
                max={fight.units[i].hp}
                label={nameAt(i)}
              />
              <span className="liveDamage">
                {state.totals[i].dealt.toLocaleString("en-US")} DMG
              </span>
              {classic && !!state.change[i] && (
                <strong
                  key={resolved}
                  className={state.change[i] > 0 ? "heal" : ""}
                >
                  {state.change[i] > 0 ? "+" : ""}
                  {state.change[i]}
                </strong>
              )}
            </div>
          );
        })}
      </div>
    );
  }
  return (
    <div
      data-tick={frame.tick}
      className={
        "veil arena " +
        (ids.length === 10 ? "sixFoes " : "") +
        (frame.vault ? "inVault " : "") +
        (auto ? "" : "manual ") +
        (classic ? "classic" : "theater")
      }
    >
      {frame.wave === 3 && bossPreview}
      {!ready && !classic && (
        <div
          className="battleLoading"
          role="status"
          style={{
            backgroundImage:
              "linear-gradient(#050a12aa,#05091186 25%,#06090ff7),url(/" +
              (mode === "Tower"
                ? "tower"
                : mode === "Dragon"
                  ? "ashwing-gallery"
                  : scenery[chapter]) +
              (mode === "Dragon" ? ".png" : ".webp") +
              ")",
          }}
        >
          <small>
            {mode === "Expedition" ? title : mode + " · " + (stage + 1)}
          </small>
          <h1>{title}</h1>
          <div className="battleMatchup">
            {[0, 4].map((start) => (
              <div key={start}>
                {start === 4 && <Swords size={28} />}{" "}
                {ids
                  .slice(start, start ? (fight.route ? 8 : undefined) : 4)
                  .map((id, i) => (
                    <Face
                      key={i}
                      id={id}
                      label={fight.labels?.[id]}
                      black={fight.hard}
                    />
                  ))}
              </div>
            ))}
          </div>
          <progress
            aria-label="Loading battlefield"
            value={loaded}
            max={assets.length + 2}
          />
          {incomplete ? (
            <>
              <span role="status">
                Some battlefield art didn’t load. The fight is paused.
              </span>
              <button className="primary" onClick={() => retry((n) => n + 1)}>
                Retry downloads
              </button>
            </>
          ) : (
            <span>
              {retryGL
                ? "Restoring battlefield with WebGL 2…"
                : native
                  ? "Lighting the vault with WebGPU…"
                  : "Preparing battlefield…"}
            </span>
          )}
          <button className="link" onClick={() => switchView(true)}>
            Use portraits
          </button>
        </div>
      )}
      {state.siege ? (
        <div className="prophecy siegeHud" role="status">
          <span>
            {state.siege.friendly ? "Attacking" : "Defending"} ·{" "}
            {state.siege.engine}
            {state.siege.covered && " · Covered"}
          </span>
          {turn?.crew && (
            <button
              className="crewOrder"
              onClick={() => commitOrder({ crew: true })}
              title="Spend this knight’s action to order an extra shot. Once per round."
            >
              <Castle size={16} />
              {turn.crew}{" "}
              {turn.crew === "Volley"
                ? state.siege.tower + "%"
                : "−" + state.siege.force}
            </button>
          )}
          <progress
            aria-label="Gate strength"
            max={state.siege.max}
            value={state.siege.gate}
          />
          {state.siege.gate
            ? "Gate " +
              state.siege.gate +
              "/" +
              state.siege.max +
              " · Tower " +
              state.siege.tower +
              "%"
            : "Gate breached · Towers silent"}
        </div>
      ) : fight.route && frame.wave ? (
        <div
          className="prophecy waveProgress"
          role="status"
          data-wave={frame.wave}
        >
          <span>Wave {frame.wave} / 3</span>
          {frame.advancing && !turn
            ? frame.log
            : (forecast.warning ?? fight.route.areas[frame.wave - 1])}
          {(!frame.advancing || turn) && state.furnace && (
            <VentGauge furnace={state.furnace} />
          )}
        </div>
      ) : rune ? (
        <div
          className="prophecy runeOrder"
          role="status"
          style={{ borderColor: rune.color }}
        >
          <strong style={{ color: rune.color }}>✧ {runeOrder(rune)}</strong>
          <span>{labels[rune.effect][0]} · 2 turns</span>
          {turn?.moves?.includes(rune.cell) ? (
            <button
              type="button"
              disabled={paused}
              aria-label={
                "Move " + nameAt(turn.actor) + " to rune " + hexName(rune.cell)
              }
              onClick={() => commitOrder({ walk: rune.cell })}
            >
              Take {hexName(rune.cell)}
            </button>
          ) : holder >= 0 &&
            state.hp[holder] &&
            !state.statuses[holder].some((s) => s.kind === "freeze") ? (
            <b data-ally={holder < 4}>{holder < 4 ? "Allied" : "Enemy"}</b>
          ) : (
            <b data-ally={false}>{rune.tower ? "Guards" : "Open"}</b>
          )}
        </div>
      ) : state.vault?.line && state.goal && !state.vault.omen ? (
        <div className="prophecy" role="status">
          {fight.deployment?.terrain} ·{" "}
          {state.goal.status !== "Open"
            ? state.round > 8
              ? "Escalation · +" + (state.round - 8) * 16 + "% strike damage"
              : state.round === 8 && state.vault.basalt.length
                ? "Cover falls next round"
                : "Objective " + state.goal.status.toLowerCase()
            : (state.goal.type === "Hold"
                ? "Hold " + hexName(state.vault.line.objective!)
                : "Defeat " + nameAt(state.goal.target)) + " by round 2"}
        </div>
      ) : (
        forecast.warning && (
          <div className="prophecy" role="status">
            {forecast.warning}
          </div>
        )
      )}
      {state.riders?.length && (
        <RidersPanel
          state={state}
          active={!!command}
          canSignal={!!turn}
          toggle={() => signalFor(command ? undefined : turn)}
        />
      )}
      <div className="battleBar">
        {focused !== -1 ? (
          <button
            className="focusLock"
            aria-label={"Clear focus on " + nameAt(focused)}
            title="Clear focus"
            onClick={() => setFocus(-1)}
          >
            <Crosshair size={17} aria-hidden="true" />
            <span>
              <em>Focus · </em>
              {nameAt(focused)}
            </span>
            <X size={15} aria-hidden="true" />
          </button>
        ) : (
          <small>
            {mode === "Campaign"
              ? code(stage)
              : (fight.hard ? "Hard " : "") +
                (["Forge", "Cathedral", "Necropolis"].includes(mode)
                  ? "Dungeon"
                  : mode)}{" "}
            · {title}
          </small>
        )}
        <BattleEffects
          fight={fight}
          state={state}
          taunting={
            turn?.taunting ??
            (state.round === frame.round ? state.taunting : [])
          }
          onInspect={inspect}
        />
        {!classic && (
          <button
            className="actionCam"
            role="switch"
            aria-label="Action camera"
            aria-checked={action}
            onClick={toggleAction}
            title="Follow attacks and shake on impact"
          >
            <span>Action camera</span>
            <i aria-hidden="true" />
          </button>
        )}
        <button
          disabled={unavailable}
          onClick={() => {
            setReady(false);
            switchView(!classic);
          }}
        >
          {classic ? (
            <>
              <Box size={16} />
              {unavailable ? "3D unavailable" : "3D view"}
            </>
          ) : (
            <>
              <LayoutGrid size={16} />
              Portraits
            </>
          )}
        </button>
      </div>
      {fight.deployment && !frame.vault && (
        <BattlePlan
          fight={fight}
          state={state}
          manual={!!turn}
          inspect={inspect}
        />
      )}
      {line(4)}
      {state.threats?.length && (
        <div className="fullBoardWarning" role="status">
          <TriangleAlert size={16} /> <b>Full board</b>
          <span>
            {state.threats
              .map(
                (t) =>
                  nameAt(t.actor) +
                  " · " +
                  t.skill.name +
                  " · " +
                  (t.due <= (turn?.round ?? state.round)
                    ? "Imminent"
                    : "R" + t.due),
              )
              .join(" / ")}
          </span>
          <em>Shield or disable</em>
        </div>
      )}
      {classic && turn && state.vault && (
        <VaultBoard
          turn={turn}
          board={state.vault}
          riders={state.riders}
          signalling={!!command}
          highlight={command ? [] : highlight}
          target={(i) => issue(i)}
          units={ids.map(
            (_, i) => !!state.hp[i] && (inspectable(i) || !!eligible(i)),
          )}
          ids={ids}
          move={(walk) => commitOrder({ walk })}
          classic
        />
      )}
      {!classic && (
        <div
          className={
            "field" + (eligible(hover) || canFocus(hover) ? " aiming" : "")
          }
        >
          <canvas
            key={native ? "native" : "classic"}
            ref={canvas}
            aria-label="3D battlefield"
            data-omen={
              forecast.vault?.inferno ? "Vault inferno" : forecast.vault?.omen
            }
            data-auto={auto}
            data-focus={
              focused >= 0
                ? focused
                : examining >= 4 && inspectable(examining)
                  ? examining
                  : undefined
            }
            data-camera={diagonal ? "diagonal" : "overhead"}
            data-zoom={zoom}
          />

          {!command && moving && turn && state.vault && (
            <VaultBoard
              key={pinned + "-" + skillIndex}
              highlight={highlight}
              turn={turn}
              board={state.vault}
              riders={state.riders}
              ids={ids}
              move={(walk) => commitOrder({ walk })}
              classic={false}
            />
          )}
          {ids.map((id, i) => (
            <span
              key={i}
              className={
                "unitHud" +
                (i < 4 ? " ally" : " hostile") +
                (id === 16 ? " dragon" : "") +
                (actor === i ? " acting" : "") +
                (eligible(i) ? " eligible" : "") +
                (marked(i) ? " marked" : "") +
                (i === focused ? " lockedOn" : "")
              }
              aria-hidden="true"
              hidden={!state.hp[i] || !present(i, frame.wave)}
            >
              {effects(i)}
              {guides[i] && (
                <span
                  className="reachBadge"
                  data-reachable={guides[i].ready}
                  data-pinned={i === examining}
                  onClick={() => issue(i)}
                  onPointerEnter={() => hoverUnit(i)}
                  onPointerLeave={() => hoverUnit(-1)}
                >
                  {guides[i].ready ? <Crosshair /> : <LockKeyhole />}
                  {guides[i].away}
                </span>
              )}
              <HealthBar
                shield={shieldHP(state.statuses[i])}
                hp={state.hp[i]}
                max={fight.units[i].hp}
              />
            </span>
          ))}
          {ids.map((_, i) => (
            <span
              key={i}
              className={
                "impactNumber " +
                (frame.change[i] > 0 || frame.skill?.healing
                  ? frame.change[i]
                    ? "healed"
                    : "healed effectName"
                  : "")
              }
            >
              {frame.change[i] > 0 ? "+" : ""}
              {frame.change[i] ||
                (frame.skill?.effect ? labels[frame.skill.effect][0] : "")}
            </span>
          ))}
        </div>
      )}
      {command ? (
        <RidersOrder
          state={state}
          ids={ids}
          max={fight.units.map((unit) => unit.hp)}
          order={command}
          send={(signal) => commitOrder({ signal })}
          cancel={() => signalFor(undefined)}
        />
      ) : turn && option ? (
        <section className="orders commandHUD" aria-label="Battle commands">
          <div className="orderHeader">
            <small>Round {turn.round}</small>
            <h2 aria-live="polite">{nameAt(turn.actor)}</h2>
            {rangeLabel && <span className="rangeLabel">{rangeLabel}</span>}
          </div>
          <SkillWheel
            labels={fight.labels}
            key={turn.actor + "-" + turn.round + "-" + step}
            turn={turn}
            ids={ids}
            id={ids[turn.actor]}
            moving={moving}
            selected={skillIndex}
            select={(i) => {
              hoverUnit(-1);
              pin(-1);
              setMotion(false);
              selectSkill(i);
            }}
            march={() => {
              pin(-1);
              selectSkill(0);
              setMotion(!moving);
            }}
            brace={() => commitOrder({ guard: true })}
          />
          <div className="aimGroup">
            <strong data-blocked={!!blockedHint}>
              {blockedHint ??
                (moving
                  ? option.targets.length
                    ? "Move or attack"
                    : "Out of range"
                  : option.skill.name)}
            </strong>
            <div className="aimHint" aria-live="polite">
              <Crosshair size={17} />
              {blockedHint ? (
                guide ? (
                  nextStep
                ) : (
                  nameAt(examining)
                )
              ) : reactionHint && !moving ? (
                <span className="reactionHint">{reactionHint}</span>
              ) : guide?.ready ? (
                "Attack " + nameAt(examining) + " · " + guide.away + " away"
              ) : moving ? (
                option.targets.length ? (
                  "Tap a lit enemy or a hex"
                ) : turn.firing?.length ||
                  guides.some((g) => g?.tiles.length) ? (
                  "Move to a gold star to attack"
                ) : (
                  "No target in reach · Advance"
                )
              ) : turn.moves &&
                !option.targets.length &&
                !option.skill.healing ? (
                turn.moves.length ? (
                  "Move within range"
                ) : (
                  "Brace to end turn"
                )
              ) : option.skill.effect && option.skill.healing ? (
                option.skill.group ? (
                  "Tap any ally to bless all"
                ) : (
                  "Tap an ally to bless"
                )
              ) : option.skill.group ? (
                option.skill.healing ? (
                  "Tap a wounded ally to heal all"
                ) : option.screened ? (
                  fight.skirmish ? (
                    "Hit all foes in reach"
                  ) : (
                    "Tap a foe to strike the front line"
                  )
                ) : (
                  "Tap a foe to hit all"
                )
              ) : eligible(hover) ? (
                (option.skill.healing ? "Heal " : "Attack ") + nameAt(hover)
              ) : option.skill.healing ? (
                "Tap a wounded ally"
              ) : turn.taunting.includes(option.targets[0]) ? (
                "Taunt · Tap " + nameAt(option.targets[0])
              ) : option.screened ? (
                fight.skirmish ? (
                  "Tap a foe in reach"
                ) : (
                  "Melee · Target the front line"
                )
              ) : classic ? (
                "Tap an enemy portrait"
              ) : (
                "Tap an enemy"
              )}
            </div>
          </div>
          <div className="holdHint">
            {state.riders?.some(
              (r) =>
                !r.friendly &&
                !r.relief &&
                board &&
                board.positions[turn.actor] % 9 === r.column,
            )
              ? "Incoming charge · Move or " +
                (turn.watch ? "Watch" : "Brace") +
                " in round " +
                state.riders[0].arrival
              : board?.wall
                ? board.wall.closed
                  ? "Climb A5 or E5 · Crew order costs an action"
                  : "C5 open · Battlements grant cover"
                : board?.inferno
                  ? cover(board, board.positions[turn.actor])
                    ? "In cover · 45% less damage"
                    : "All hexes burn · Brace for 24% Shield"
                  : moving
                    ? turn.threats?.length
                      ? "✦ Attack from here  ·  ! Overwatch"
                      : "✦ Attack from here  ·  • Move only  ·  ! Danger"
                    : "Hold a skill to inspect"}
          </div>
        </section>
      ) : (
        <div className="log">
          <small>
            Round {frame.round}
            {resolved === step &&
              !!frame.resisted.length &&
              " · Resisted by " +
                frame.resisted.map((i) => nameAt(i)).join(", ")}
          </small>
          <div className="castLine">
            {frame.skill && frame.actor >= 0 && (
              <Casting
                labels={fight.labels}
                id={ids[frame.actor]}
                skill={frame.skill}
                targets={[
                  ...new Set([
                    ...frame.affected,
                    ...(frame.reactions?.flatMap((e) =>
                      e.hits.map((h) => h.unit),
                    ) ?? []),
                  ]),
                ].map((j) => ids[j])}
                onHold={readSkill}
              />
            )}
            <h2>{frame.log}</h2>
          </div>
          <div className="liveTotals">
            <span>
              Your party{" "}
              <b>{sideTotal(state.totals, 0).toLocaleString("en-US")}</b>
            </span>{" "}
            DMG{" "}
            <span>
              <b>{sideTotal(state.totals, 4).toLocaleString("en-US")}</b>{" "}
              Enemies
            </span>
          </div>
        </div>
      )}
      {line(0)}
      <div className="actions">
        <AutoBattle {...control} />
        <button
          disabled={waiting}
          aria-label={paused ? "Play" : "Pause"}
          onClick={() => pause(!paused)}
        >
          {paused ? <Play /> : <Pause />}
        </button>
        <button onClick={cycleSpeed} title="Battle speed">
          {speed}×
        </button>
        {!classic && (
          <>
            <button
              className="angle"
              aria-label="Switch camera angle"
              title="Switch camera angle"
              onClick={() => setDiagonal((v) => !v)}
            >
              <Camera size={17} />
              {diagonal ? "Diagonal" : "Overhead"}
            </button>
            <button
              aria-label="Zoom out"
              disabled={!zoom}
              onClick={() => zoomBy(-1)}
            >
              <ZoomOut size={18} />
            </button>
            <button
              aria-label="Zoom in"
              disabled={zoom === 5}
              onClick={() => zoomBy(1)}
            >
              <ZoomIn size={18} />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
