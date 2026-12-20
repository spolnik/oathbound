import { promotion, promote, school } from "./promotions";
import { Crown, Flame, Gem, Moon, Sun, ShieldCheck } from "lucide-react";
import { knightLevel, names } from "../game";
import { Face } from "../ui";
import { synergies, aura } from "../talents";
import {
  paths,
  train,
  canOrder,
  command,
  levels,
  legends,
  equipRelic,
  fought,
  careerOrders,
} from "./legacy";
import type { World } from "./world";
import "./legacy.css";
type Props = { w: World; edit: (fn: (next: World) => void) => void };
export function CommanderOrder({ w, edit }: Props) {
  const p = w.sides[0],
    id = p.save.team[0],
    c = p.legacy?.careers[id];
  if (!c) return null;
  const path = paths[c.path],
    used = p.legacy?.ordered === Math.ceil(w.day / 7);
  return (
    <div className="commandPower">
      <button
        disabled={!canOrder(w, 0)}
        onClick={() => edit((next) => command(next, 0))}
      >
        <Crown size={15} />
        {path.order}
      </button>
      <p>
        {used
          ? "Order spent · Ready day " + (Math.ceil(w.day / 7) * 7 + 1)
          : path.action + " One order per realm each week."}
      </p>
    </div>
  );
}
export function LegacyPanel({ w, id, edit }: Props & { id: number }) {
  const p = w.sides[0],
    team = p.save.team,
    c = p.legacy?.careers[id],
    path = c && paths[c.path],
    fork = c?.fork === undefined ? undefined : path?.forks[c.fork],
    lv = knightLevel(p.save, id);
  const bonds = p.save.roster
    .filter((k) => k !== id && (fought(p, id, k) || team.includes(k)))
    .sort((a, b) => fought(p, id, b) - fought(p, id, a));
  const choice = (
    stage: number,
    idx: number,
    label: string,
    text: string,
    taken = false,
  ) => (
    <button
      key={label}
      aria-pressed={taken}
      disabled={lv < levels[stage] || taken}
      onClick={() =>
        edit((next) => train(next.sides[0], id, stage, idx ? 1 : 0))
      }
    >
      <b>{label}</b>
      {text}
    </button>
  );
  return (
    <section className="career">
      <small>Campaign legacy · Lv. {lv}</small>
      <h2>{names[id]}</h2>
      <Promotion save={p.save} edit={edit} id={id} />
      <p>
        Each choice lasts for this campaign. The first knight in your party
        commands it.
      </p>
      <h3>Lv. 3 · Calling</h3>
      <div className="forks">
        {paths.map(
          (v, i) =>
            (!c || i === c.path) &&
            choice(
              0,
              i,
              v.name,
              v.perk + " · " + v.order + ". " + v.action,
              !!c,
            ),
        )}
      </div>
      {team[0] === id && <CommanderOrder {...{ w, edit }} />}
      <h3>Lv. 7 · Discipline</h3>
      {path ? (
        <div className="forks">
          {path.forks.map(
            (f, i) =>
              (!fork || c?.fork === i) &&
              choice(
                1,
                i,
                f.name,
                f.perk + " for two turns. Unlocks " + f.cap + " · " + f.boost,
                !!fork,
              ),
          )}
        </div>
      ) : (
        <p>Choose your calling to reveal its disciplines.</p>
      )}
      {fork && (
        <>
          <h3>Lv. 12 · Oath</h3>
          <div className="forks">
            {choice(2, 0, fork.cap, fork.boost, !!c?.cap)}
          </div>
        </>
      )}
      <h3>Legendary artifact · One slot</h3>
      {legends.map((relic, i) => {
        const holder = p.legacy?.artifacts[i],
          found = holder !== undefined,
          on = holder === id;
        const Icon = [Flame, Crown, ShieldCheck, Moon, Sun][i];
        return (
          <button
            className="artifact"
            key={i}
            aria-pressed={on}
            disabled={!found}
            onClick={() =>
              edit((next) => equipRelic(next.sides[0], i, on ? null : id))
            }
          >
            <Icon size={20} />
            <span>
              <b>{relic.name}</b>
              {found ? relic.perk : relic.source}
            </span>
            {found && (
              <em>
                {on
                  ? "Remove"
                  : holder === null
                    ? "Equip"
                    : "From " + names[holder]}
              </em>
            )}
          </button>
        );
      })}
      <h3>Brothers and sisters in arms</h3>
      <p>
        Fight together. Three victories grant both knights +2% health. Seven
        also grant +2% attack. Keep them together for the bonus.
      </p>
      {bonds.map((k) => (
        <div key={k} className="kin">
          <Face id={k} />
          <span>
            {names[k]} · {fought(p, id, k)} wins{" "}
            {team.includes(k) && team.includes(id) ? "· Active" : ""}
            <progress value={fought(p, id, k)} max={7} />
          </span>
        </div>
      ))}
      <h3>Marching party</h3>
      <p>
        {names[team[0]]} · {aura(team[0])?.[0]}
      </p>
      {synergies(team).map((x) => (
        <p key={x.id}>{x.label}</p>
      ))}
      <p>
        With a calling in the party, field four roles for Accuracy up or four of
        one faction for Resistance up.
      </p>
      {careerOrders(p, team, true)
        .filter((o) => o.unit === undefined)
        .map((o) => (
          <strong key={o.label}>{o.label}</strong>
        ))}
    </section>
  );
}

function Promotion({
  save,
  id,
  edit,
}: {
  save: import("../game").Save;
  id: number;
  edit: Props["edit"];
}) {
  const record = save.service?.[id],
    wins = record?.wins ?? 0,
    active = promotion(save, id);
  if (!school(id)) return null;
  return (
    <section className="promotion">
      <h3>
        {active?.name ?? "Field promotion"} · {wins}{" "}
        {wins === 1 ? "victory" : "victories"}
      </h3>
      <progress value={wins} max={wins < 2 ? 2 : 7} />
      <p>
        {wins < 2
          ? "Win two battles with " + names[id] + " to promote."
          : active
            ? "Retrain for 250 gold."
            : "Choose a discipline for free."}{" "}
        Opening effects last{" "}
        {wins >= 7 ? "three turns" : "two turns, three at seven victories"}.
        Immortal lasts one turn.
      </p>
      <div className="forks">
        {school(id).map(([name, detail], i) => (
          <button
            key={name}
            aria-pressed={record?.path === i}
            disabled={
              wins < 2 || record?.path === i || (!!active && save.gold < 250)
            }
            onClick={() =>
              edit((next) => promote(next.sides[0].save, id, i === 0 ? 0 : 1))
            }
          >
            <b>{name}</b>
            {detail}
          </button>
        ))}
      </div>
    </section>
  );
}
