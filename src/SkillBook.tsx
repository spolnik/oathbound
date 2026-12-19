import {
  Play,
  Axe,
  BowArrow,
  Cross,
  Flame,
  Shield,
  Sparkles,
  Sword,
  Swords,
  Target,
} from "lucide-react";
import { veyr } from "./game";
import { describe, kit, type Skill } from "./abilities";
import { EffectIcon } from "./BattleEffects";
import "./skills.css";

export function SkillIcon({ skill: s }: { skill: Skill }) {
  if (s.effect) return <EffectIcon kind={s.effect} size={20} />;
  const Icon =
    s.burn || s.ignite
      ? Flame
      : s.cleanse
        ? Sparkles
        : s.healing
          ? Cross
          : s.taunt
            ? Shield
            : s.group
              ? Swords
              : s.name === "Execution"
                ? Axe
                : s.weakest
                  ? Target
                  : s.name === "Quick shot"
                    ? BowArrow
                    : s.name === "Light bolt"
                      ? Sparkles
                      : Sword;
  return <Icon size={20} aria-hidden="true" />;
}

export function SkillBook({
  id,
  preview,
}: {
  id: number;
  preview?: (index: number) => void;
}) {
  return (
    <section className="skillBook" aria-label="Combat skills">
      {kit(id).map((skill, i) => (
        <div key={skill.name} className="skillEntry">
          {preview ? (
            <button
              className="skillPreview"
              aria-label={"Preview " + skill.name}
              title="Preview skill in 3D"
              onClick={() => preview(i)}
            >
              <SkillIcon skill={skill} />
              <Play size={11} fill="currentColor" />
            </button>
          ) : (
            <span>
              <SkillIcon skill={skill} />
            </span>
          )}
          <div>
            <small>
              {i === 0
                ? "Basic · No cooldown"
                : `Skill ${i} · ${skill.cooldown}-turn cooldown`}
            </small>
            <h3>{skill.name}</h3>
            <p>{describe(skill)}</p>
          </div>
        </div>
      ))}
      {id === veyr && (
        <div className="skillEntry">
          <span>
            <Flame size={20} />
          </span>
          <div>
            <small>Passive</small>
            <h3>Furnace heart</h3>
            <p>Restores 4% of max HP at the start of each turn.</p>
          </div>
        </div>
      )}
      {kit(id).some((s) => s.burn) && (
        <p>
          Each Burn stack deals 3% of max HP at the start of the target’s turn.
          One stack then expires.
        </p>
      )}
      {kit(id).some((s) => s.poison) && (
        <p>
          Each Poison stack deals 4% max HP at the start of two turns. Up to
          five stacks.
        </p>
      )}
      {kit(id).some((s) => s.burn || s.poison || (s.effect && !s.healing)) && (
        <p>
          Each point of Accuracy over the target’s Resistance adds 1% to the
          base 90% debuff chance. Range 20–100%.
        </p>
      )}
      <p>
        Cooldowns start on use. A 3-turn skill used on turn 1 is ready again on
        turn 4.
      </p>
    </section>
  );
}
