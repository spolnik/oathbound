import { patterns } from "./runework";
import { present } from "./routes";
import { passives } from "./talents";
import { useRef } from "react";
import {
  Snowflake,
  CloudLightning,
  ShieldCheck,
  X,
  Layers,
  Flame,
  Shield,
  ShieldOff,
  Sword,
  TrendingDown,
  Crosshair,
  EyeOff,
  ShieldPlus,
  ShieldMinus,
  Zap,
  ZapOff,
  FastForward,
  Snail,
  HeartPulse,
  Swords,
  HeartPlus,
  HeartCrack,
  Skull,
} from "lucide-react";
import {
  control,
  shieldHP,
  badges,
  effective,
  effects,
  harmful,
  isDot,
  type Effect,
  type Status,
} from "./status";
import type { Frame, LiveBattle } from "./combat";
import { fighterName } from "./Report";

const icons = {
  freeze: Snowflake,
  shock: CloudLightning,
  shield: ShieldCheck,
  guard: Shield,
  rend: ShieldOff,
  might: Sword,
  weak: TrendingDown,
  focus: Crosshair,
  blind: EyeOff,
  ward: ShieldPlus,
  frail: ShieldMinus,
  crit: Zap,
  dull: ZapOff,
  haste: FastForward,
  slow: Snail,
  immortal: HeartPulse,
  counter: Swords,
  regen: HeartPlus,
  rot: HeartCrack,
  poison: Skull,
  burn: Flame,
};
export function EffectIcon({
  kind,
  size = 14,
}: {
  kind: Effect;
  size?: number;
}) {
  const Icon = icons[kind];
  return <Icon size={size} aria-hidden="true" />;
}
export function Effects({ list, taunt }: { list: Status[]; taunt: boolean }) {
  if (!taunt && !list.length) return null;
  return (
    <span className="effects">
      {taunt && (
        <span
          className="taunt"
          role="img"
          aria-label="Taunt"
          title="Taunt · Draws attacks until the next round"
        >
          <ShieldCheck size={14} />
        </span>
      )}
      {badges(list).map(([kind, n]) => {
        const [name, detail] = effects[kind];
        const title =
          name +
          (isDot(kind) ? " ×" + n : " · " + n + (n === 1 ? " turn" : " turns"));
        return (
          <span
            key={kind}
            className={
              kind +
              (control(kind)
                ? " control"
                : harmful.has(kind)
                  ? " negative"
                  : " positive")
            }
            role="img"
            title={title + " · " + detail}
            aria-label={title}
          >
            <EffectIcon kind={kind} />
            {n}
          </span>
        );
      })}
    </span>
  );
}
export function BattleEffects({
  fight,
  state,
  taunting,
  onInspect,
}: {
  fight: LiveBattle;
  state: Frame;
  taunting: number[];
  onInspect: (open: boolean) => void;
}) {
  const panel = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        className="inspectEffects"
        aria-label="Battle effects"
        title="Pause and inspect battle effects"
        onClick={() => {
          onInspect(true);
          panel.current?.showModal();
        }}
      >
        <Layers size={16} />
        <span>Effects</span>
      </button>
      <dialog
        ref={panel}
        className="battleEffects"
        aria-label="Battle effects"
        onClose={() => onInspect(false)}
      >
        <header>
          <h2>Battle effects</h2>
          <button
            aria-label="Close effects"
            onClick={() => panel.current?.close()}
          >
            <X size={20} />
          </button>
        </header>
        <p>
          Each green section holds up to 250 HP. Heavy dividers mark 1,000 HP.
          Red borders mark enemies. Blue shows Shield strength. Purple icons
          mark control effects.
        </p>
        <p>
          Debuff chance is 90% + attacker Accuracy − target Resistance, limited
          to 20–100%. Resisting a debuff still leaves the hit damage.
        </p>
        {[0, 4].map((start) => (
          <section key={start}>
            <h3>{start ? "Enemies" : "Your party"}</h3>
            {fight.ids.slice(start, start ? undefined : 4).map((_, offset) => {
              const i = start + offset;
              if (!present(i, state.wave)) return null;
              const list = state.statuses[i];
              const stats = effective(fight.units[i], list);
              return (
                <article key={i}>
                  <div>
                    <b>{fighterName(fight.ids, i, fight.labels)}</b>
                    <span>
                      {state.hp[i]} / {fight.units[i].hp} HP
                    </span>
                    <span>
                      {state.hp[i]
                        ? "ACC " + stats.accuracy + "   RES " + stats.resistance
                        : "Fallen"}
                    </span>
                  </div>
                  <details>
                    <summary>{passives[fight.ids[i]].name} · Passive</summary>
                    <p>{passives[fight.ids[i]].text}</p>
                  </details>
                  {[...fight.runes[i]].map((k) => (
                    <p key={k} className="positive">
                      <strong>◆ {patterns[k].name}</strong> ·{" "}
                      {patterns[k].effect}
                    </p>
                  ))}
                  {taunting.includes(i) && (
                    <p>Taunt · Draws attacks until next round</p>
                  )}
                  {badges(list).map(([kind, n]) => (
                    <p
                      key={kind}
                      className={
                        control(kind)
                          ? "control"
                          : harmful.has(kind)
                            ? "negative"
                            : "positive"
                      }
                    >
                      <EffectIcon kind={kind} />
                      <strong>
                        {effects[kind][0]}{" "}
                        {isDot(kind)
                          ? "×" + n
                          : n + (n === 1 ? " turn" : " turns")}
                      </strong>{" "}
                      · {effects[kind][1]}{" "}
                      {kind === "shield" &&
                        " · " + shieldHP(list) + " HP remaining"}
                    </p>
                  ))}
                </article>
              );
            })}
          </section>
        ))}
      </dialog>
    </>
  );
}
