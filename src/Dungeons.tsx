import { ancientChance } from "./antiquity";
import { RoutePreview } from "./RoutePreview";
import {
  LockKeyhole,
  Check,
  Flame,
  Swords,
  Users,
  ChevronRight,
} from "lucide-react";
import { jewelProgress } from "./gems";
import { names, sets, relicTier, hoardProgress, type Save } from "./game";
import { illustration } from "./art";
import { type Update, Face } from "./ui";
import {
  dungeons,
  depthRules,
  dungeon,
  halls,
  spoils,
  dungeonOre,
  encounter,
  progress,
  type Dungeon,
} from "./modes";
import { AutoBattle, type BattleControl } from "./AutoBattle";
import { passives, aura } from "./talents";

import { WarTable } from "./WarTable";
export type Travel = {
  save: Save;
  update: Update;
  edit: (i: number) => void;
  control: BattleControl;
  battle: (lane: number) => void;
};
export function March({
  save,
  edit,
  control,
}: Pick<Travel, "save" | "edit" | "control">) {
  return (
    <section className="march">
      <div className="between">
        <button className="link" onClick={() => edit(0)}>
          <Users size={15} /> Choose party
        </button>
        <AutoBattle {...control} />
      </div>
      <div className="faces partyFaces">
        {save.team.map((id, i) => (
          <button
            key={id}
            onClick={() => edit(i)}
            aria-label={"Change " + names[id]}
          >
            <Face id={id} save={save} />
            <span>{names[id]}</span>
          </button>
        ))}
      </div>
      <span>
        ♛ {names[save.team[0]]} · {aura(save.team[0])[0]} for all
      </span>
    </section>
  );
}

export function Dungeons({
  mode,
  change,
  stage,
  select,
  ...props
}: Travel & {
  mode: Dungeon;
  change: (mode: Dungeon | "Dragon") => void;
  stage: number;
  select: (s: number) => void;
}) {
  const { save, battle } = props;
  const h = dungeon(mode),
    { foes, lv } = encounter(save, mode, stage);
  const { frostbite, vent, hotVent } = depthRules(mode, stage);
  const id = foes[0],
    cleared = progress(save, mode);
  return (
    <main className="underworld">
      <section className="dungeonIndex">
        <small>Equipment hunts</small>
        <h1>Dungeons</h1>
        <button
          onClick={() => change("Dragon")}
          style={{ backgroundImage: "url(/ashwing-gallery.png)" }}
        >
          <Flame size={18} /> Dragon’s Lair <ChevronRight size={16} />
        </button>
        {dungeons.map((key, i) => (
          <button
            key={key}
            aria-pressed={i === h}
            onClick={() => change(key)}
            style={{
              backgroundImage:
                "url(/" + ["ice", "crypt", "forge"][i] + ".webp)",
            }}
          >
            <span>
              {halls[i]}
              <em>
                {names[65 + i]} · {progress(save, key)} / 10
              </em>
            </span>
          </button>
        ))}
      </section>
      <div
        className="bossPainting"
        role="img"
        aria-label={names[id]}
        style={illustration(id)}
      />
      <section className="depthCard voyageCard">
        <small>
          {halls[h]} · Depth {stage + 1}
        </small>
        <h2>{names[id]}</h2>
        {mode === "Forge" ? (
          <p className="depthDanger heat">
            <b>Crucible · </b>Dodge the cross or land three direct hits to vent
            the first pulse. Later pulses take {vent} hits, rising to {hotVent}{" "}
            below half health. Counters and follow-up strikes count.
          </p>
        ) : (
          <p>{passives[id].text}</p>
        )}
        {!!frostbite && (
          <p className="depthDanger">
            <b>Frostbite · </b>Lose {frostbite}% of max HP on each turn lost to
            Freeze. Cleanse before that knight acts.
          </p>
        )}
        <div className="depths">
          {Array.from({ length: 10 }, (_, i) => (
            <button
              key={i}
              aria-pressed={stage === i}
              disabled={i > cleared}
              onClick={() => select(i)}
              aria-label={"Depth " + (i + 1)}
            >
              {i + 1}
              {i > cleared ? (
                <LockKeyhole size={12} />
              ) : i < cleared ? (
                <Check size={12} />
              ) : null}
            </button>
          ))}
        </div>
        <div className="opposition">
          {foes.map((id, i) => (
            <Face key={i} id={id} />
          ))}
          <b>Lv. {lv}</b> · +{dungeonOre(mode, stage)} ore
        </div>
        <RoutePreview mode={mode} foes={foes} />
        <div className="lootLine">
          <small>One item per victory</small>
          <p>{spoils[h].map((i) => sets[i]).join(" · ")}</p>
          <p>
            Bonus {relicTier(stage)}★ · {hoardProgress(save, h)}
          </p>
          <p>
            Ancient · {ancientChance(stage >= 7)}% of Rare or better gear rolls
          </p>
          <p>Goldsmith · {jewelProgress(save)}</p>
        </div>
        <March {...props} />
        <WarTable save={save} mode={mode} stage={stage} update={props.update} />
        <button className="primary big" onClick={() => battle(stage)}>
          <Swords /> Begin battle
        </button>
      </section>
    </main>
  );
}
