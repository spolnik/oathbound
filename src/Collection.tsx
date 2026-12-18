import { Helm } from "./Helm";
import { useState } from "react";
import { Check, Shield, Sparkles } from "lucide-react";
import {
  names,
  ranks,
  roles,
  skills,
  house,
  houses,
  rarity,
  attributes,
  stats,
  sets,
  slots,
  knightLevel,
  cost,
  enhance,
  equip,
  mainValue,
  setBonus,
  summon,
  type Save,
} from "./game";
import { Currency, Face, Item, Icon, type Update } from "./ui";
type Props = { save: Save; update: Update };
export function Knights({
  save,
  update,
  armory,
}: { armory: (id: string) => void } & Props) {
  const [chosen, select] = useState(save.team[0]);
  const [swap, setSwap] = useState(false);
  const values = attributes(save, chosen);
  const [skill, info] = skills[roles[chosen]];
  return (
    <main className="page">
      <small>Company · {save.roster.length} / 12</small>
      <h1>Knights</h1>
      <div className="split">
        <div>
          <div className="gallery">
            {names.slice(0, 12).map((name, id) => {
              const owned = save.roster.includes(id);
              return (
                <button
                  key={id}
                  disabled={!owned}
                  className={
                    "card r" + ranks[id] + (chosen === id ? " selected" : "")
                  }
                  onClick={() => {
                    select(id);
                    setSwap(false);
                  }}
                >
                  <Face id={id} save={owned ? save : undefined} />
                  {save.team.includes(id) && <Check size={20} />}
                  <b>{name}</b>
                  <em>{owned ? roles[id] : "Unrecruited"}</em>
                </button>
              );
            })}
          </div>
        </div>
        <div className="panel detail">
          <small>
            {rarity[ranks[chosen]]} · {houses[house[chosen]]}
          </small>
          <h2>
            {names[chosen]} · Lv. {knightLevel(save, chosen)}
          </h2>
          <h3>
            {roles[chosen]} · {skill}
          </h3>
          <p>{info} Every 3 rounds.</p>
          <div className="stats">
            {Object.values(values).map((v, i) => (
              <div className="between" key={i}>
                {stats[i]}
                <strong>
                  {v}
                  {i >= 4 ? "%" : ""}
                </strong>
              </div>
            ))}
          </div>
          <h3>Equipment</h3>
          <div className="gearRow">
            {slots.map((s, i) => {
              const g = save.gear.find(
                (t) => t.owner === chosen && t.slot === i,
              );
              return (
                <button
                  key={s}
                  title={s}
                  aria-label={s}
                  onClick={() => armory(g?.id ?? "")}
                  className={g ? "r" + g.rank : ""}
                >
                  {g ? <Icon id={i} /> : <Shield />}
                </button>
              );
            })}
          </div>
          {save.team.includes(chosen) ? (
            <p>In your party. Select a reserve knight to swap.</p>
          ) : !swap ? (
            <button className="primary" onClick={() => setSwap(true)}>
              Add to party
            </button>
          ) : (
            <>
              <h3>Replace a knight</h3>
              <div className="faces">
                {save.team.map((id, i) => (
                  <button
                    key={id}
                    aria-label={"Replace " + names[id]}
                    onClick={() => {
                      update((s) => {
                        s.team[i] = chosen;
                      });
                      setSwap(false);
                    }}
                  >
                    <Face id={id} />
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
export function Armory({
  save,
  update,
  initial,
  play,
}: Props & { initial: string; play: () => void }) {
  const [chosen, select] = useState(initial),
    [filter, setFilter] = useState(-1);
  const items = save.gear.filter((g) => filter === -1 || g.slot === filter);
  const g = items.find((g) => g.id === chosen) ?? items[0];
  const [owner, setOwner] = useState(save.team[0]);
  const old =
    g &&
    save.gear.find(
      (t) => t.owner === owner && t.slot === g.slot && t.id !== g.id,
    );
  return (
    <main className="page">
      <small>{save.gear.length} pieces</small>
      <h1>Armory</h1>
      {!save.gear.length ? (
        <div className="panel detail empty">
          <Icon id={8} />
          <h2>Your armory is empty</h2>
          <p>Win a campaign battle to earn your first piece of gear.</p>
          <button className="primary" onClick={play}>
            Campaign
          </button>
        </div>
      ) : (
        <div className="split">
          <div>
            <select
              aria-label="Filter slot"
              value={filter}
              onChange={(e) => setFilter(+e.target.value)}
            >
              <option value="-1">All slots</option>
              {slots.map((s, i) => (
                <option key={s} value={i}>
                  {s}
                </option>
              ))}
            </select>
            <div className="inventory">
              {items.map((t) => (
                <button
                  key={t.id}
                  className={t === g ? "selected" : ""}
                  onClick={() => select(t.id)}
                >
                  <Item g={t} />
                </button>
              ))}
            </div>
            {!g && <p>No gear for this slot.</p>}
          </div>
          {g && (
            <div className="panel detail">
              <Item g={g} />
              <h3>
                {stats[g.main]} +{mainValue(g)}%
              </h3>
              {g.subs.map(([k, v]) => (
                <p key={k}>
                  {stats[k]} +{v}%
                </p>
              ))}
              <p>Every 4 levels, gain or improve a substat.</p>
              <p>
                {sets[g.set]} · Every 2 pieces give +{setBonus[g.set]}%{" "}
                {stats[g.set]}.
              </p>
              <button
                className="primary"
                disabled={g.plus === 16 || save.gold < cost(g)}
                onClick={() =>
                  update((s) =>
                    enhance(
                      s,
                      s.gear.find((t) => t.id === g.id)!,
                    ),
                  )
                }
              >
                {g.plus === 16 ? (
                  "Max level"
                ) : (
                  <>
                    Enhance <Currency id={6} n={cost(g)} />
                  </>
                )}
              </button>
              <select
                aria-label="Knight"
                value={owner}
                onChange={(e) => setOwner(+e.target.value)}
              >
                {save.roster.map((id) => (
                  <option key={id} value={id}>
                    {names[id]}
                  </option>
                ))}
              </select>
              {old && (
                <p>
                  Replaces {sets[old.set]} {slots[old.slot]} +{old.plus} (
                  {stats[old.main]} +{mainValue(old)}%).
                </p>
              )}
              <button
                className="secondary"
                onClick={() =>
                  update((s) =>
                    equip(
                      s,
                      s.gear.find((t) => t.id === g.id)!,
                      g.owner === owner ? null : owner,
                    ),
                  )
                }
              >
                {g.owner === owner
                  ? "Unequip"
                  : g.owner === null
                    ? "Equip"
                    : "Transfer"}{" "}
                · {names[owner]}
              </button>
              {g.owner === null && (
                <button
                  className="link"
                  onClick={() =>
                    update((s) => {
                      s.gear = s.gear.filter((t) => t.id !== g.id);
                      s.gold += g.tier * 50;
                    })
                  }
                >
                  Sell for {g.tier * 50} gold
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </main>
  );
}
export function Summon({ save, update }: Props) {
  const [results, reveal] = useState<ReturnType<typeof summon>>([]);
  return (
    <main className="page shrine">
      <small>Hall of vows</small>
      <h1>Summon knights</h1>
      <div className="gallery">
        {results.length ? (
          results.map(({ id, duplicate }, i) => (
            <div
              className={"card reveal r" + ranks[id]}
              key={save.shards + "-" + i}
              style={{ animationDelay: i * 0.085 + "s" }}
            >
              <Face id={id} />
              <b>{names[id]}</b>
              <em>
                {duplicate
                  ? "+" + 200 * (ranks[id] + 1) + " gold"
                  : "New · " + rarity[ranks[id]]}
              </em>
            </div>
          ))
        ) : (
          <Helm />
        )}
      </div>
      <div className="panel detail">
        <h3>
          Epic or better in {10 - save.epic} · Legendary in {80 - save.legend}
        </h3>
        <div className="actions">
          {[1, 10].map((n) => (
            <button
              key={n}
              className="primary"
              disabled={save.shards < 100 * n}
              onClick={() => update((s) => reveal(summon(s, n)))}
            >
              <Sparkles size={18} /> Summon ×{n} <Currency id={7} n={100 * n} />
            </button>
          ))}
        </div>
        <p>Common 40% · Uncommon 35% · Rare 20% · Epic 4% · Legendary 1%</p>
        <p>Duplicates convert to gold. Earn more shards in the campaign.</p>
      </div>
    </main>
  );
}
