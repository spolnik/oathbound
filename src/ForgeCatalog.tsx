import { AffixPanel } from "./AffixPanel";
import { bestTier, countOdds, minCount } from "./affixes";
import { ArmorStudy } from "./ArmorStudy";
import { useState, type CSSProperties } from "react";
import { ChevronLeft, ChevronRight, Check, LockKeyhole } from "lucide-react";
import { enamel } from "./enamel";
import {
  type Gear,
  type Save,
  type Weapon,
  heroes,
  mains,
  names,
  pool,
  rarity,
  rollEquipment,
  mainValue,
  sets,
  slots,
  isJewel,
  stats,
  weaponFor,
  weaponNames,
  weaponOf,
  weapons,
  weaponSlot,
  obtainableWeapons,
} from "./game";
import { halls, limit, spoils } from "./modes";
import { craft, recipes, setText } from "./forge";
import { Icon, type Update } from "./ui";
import "./forge.css";

const armor = slots
  .slice(0, weaponSlot)
  .map((label, slot) => ({ label, slot, weapon: undefined }));
const arms = weapons.map((weapon) => ({
  label: weaponNames[weapon],
  slot: weaponSlot,
  weapon,
}));
export function source(set: number) {
  const dungeon = spoils.findIndex((group) => group.includes(set));
  if (dungeon >= 0) return halls[dungeon];
  const hunts = Array.from({ length: limit("Dragon") }, (_, i) => i)
    .filter((i) => pool(i).includes(set))
    .map((i) => i + 1);
  return "Dragon hunts " + hunts.join(", ");
}

export function ForgeCatalog({
  save,
  update,
  id,
  item,
  pairSet,
  made,
}: {
  save: Save;
  update: Update;
  id: number;
  item?: Gear;
  pairSet?: number;
  made: (item: Gear) => void;
}) {
  const [set, choose] = useState(
    pairSet ?? (item && !isJewel(item) ? item.set : 0),
  );
  const [slot, select] = useState(
    pairSet !== undefined ? 3 : item && !isJewel(item) ? item.slot : weaponSlot,
  );
  const [weapon, arm] = useState<Weapon>(weaponFor(id)!);
  const [recipe, plan] = useState(0);
  const [notice, tell] = useState("");
  const [study, open] = useState(false);
  const [sample, preview] = useState<Gear>();
  const r = recipes[recipe];
  const isWeapon = slot === weaponSlot;
  const holders = heroes.filter((i) => weaponFor(i) === weapon);
  const locked = isWeapon && !holders.length;
  const denominator = slots.length * (isWeapon ? obtainableWeapons.length : 1);
  const setCount =
    spoils.find((group) => group.includes(set))?.length ?? pool(0).length;
  const owned = save.gear.filter((g) => g.set === set);
  const title =
    sets[set] + " " + (isWeapon ? weaponNames[weapon] : slots[slot]);
  function changeSet(i: number) {
    choose((i + sets.length) % sets.length);
    tell("");
  }
  function cards(list: typeof armor | typeof arms) {
    return (
      <div className="patterns">
        {list.map((p) => {
          const count = owned.filter(
            (g) => g.slot === p.slot && weaponOf(g) === p.weapon,
          ).length;
          const unavailable = p.weapon && !obtainableWeapons.includes(p.weapon);
          return (
            <button
              key={p.label}
              aria-label={p.label}
              aria-pressed={
                p.slot === slot && (!p.weapon || p.weapon === weapon)
              }
              onClick={() => {
                select(p.slot);
                if (p.weapon) arm(p.weapon);
                tell("");
              }}
            >
              <Icon gear id={p.slot} weapon={p.weapon} />
              {p.label}
              {count > 0 && <b title="Owned">×{count}</b>}
              {unavailable && <LockKeyhole className="patternLock" size={13} />}
            </button>
          );
        })}
      </div>
    );
  }
  const picker = (
    <div className="setPicker">
      <button aria-label="Previous set" onClick={() => changeSet(set - 1)}>
        <ChevronLeft size={18} />
      </button>
      <select
        aria-label="Set"
        value={set}
        onChange={(e) => changeSet(+e.target.value)}
      >
        {sets.map((x, i) => (
          <option key={i} value={i}>
            {x} · {i + 1} / {sets.length}
          </option>
        ))}
      </select>
      <button aria-label="Next set" onClick={() => changeSet(set + 1)}>
        <ChevronRight size={18} />
      </button>
    </div>
  );
  if (study)
    return (
      <ArmorStudy
        id={id}
        set={set}
        source={source(set)}
        exit={() => open(false)}
      >
        {picker}
      </ArmorStudy>
    );
  return (
    <div
      className="blueprints"
      style={
        {
          "--enamel": "#" + enamel[set].toString(16).padStart(6, "0"),
        } as CSSProperties
      }
    >
      <section>
        {picker}
        <div className="between">
          <small>Armor</small>
          <em>{owned.length} owned in set</em>
        </div>
        {cards(armor)}
        <button className="tryPlate" onClick={() => open(true)}>
          Try on {sets[set]} armor
        </button>
        <div className="between">
          <small>Weapons</small>
          <em>
            {names[id]} · {weaponNames[weaponFor(id)!]}
          </em>
        </div>
        {cards(arms)}
      </section>
      <section className="patternDetail">
        <div className="patternTitle">
          <Icon gear id={slot} weapon={isWeapon ? weapon : undefined} />
          <div>
            <small>
              {locked ? "Enemy only" : isWeapon ? "Weapon" : "Armor"}
            </small>
            <h3>{locked ? weaponNames[weapon] : title}</h3>
          </div>
        </div>
        {locked ? (
          <p>
            Only Mages can wield this staff. Mages currently defend the Tower
            and dungeons. This weapon cannot be crafted or found in loot.
          </p>
        ) : (
          <>
            <p
              className={
                isWeapon && !holders.includes(id) ? "wrongWeapon" : "eligible"
              }
            >
              {!isWeapon ? (
                "All knights can wear this piece."
              ) : holders.includes(id) ? (
                <>
                  <Check size={15} /> Fits {names[id]}
                </>
              ) : (
                names[id] + " · " + weaponNames[weaponFor(id)!] + " required."
              )}
              {isWeapon && (
                <span>
                  Wielders · {holders.map((i) => names[i]).join(", ")}
                </span>
              )}
            </p>
            <p>
              <strong>Two pieces</strong> · {setText(set)}
              {set >= 8 ? " (once)" : " per pair"}
            </p>
            <p>
              <strong>Main stat</strong> ·{" "}
              {mains[slot].map((i) => stats[i]).join(" / ")}
            </p>
            <p>
              <strong>Find in</strong> · {source(set)} or Expedition
            </p>
            <details>
              <summary>Drop chances &amp; stat rolls</summary>
              <p>
                {title} · 1 in {denominator * setCount} per victory at the
                listed hunts or dungeon, and 1 in {denominator * sets.length}{" "}
                per completed Expedition. These odds include every drop quality.
              </p>
              <p>
                Common to Legendary · 1–6★ by stage. Expedition awards a 6★
                Legendary. Mythical gear comes from crafting.
              </p>
              <p>
                Rare and better pieces can roll three prefixes and three
                suffixes from {stats.join(", ")}. No stat repeats. Every four
                upgrades add +1 to one affix. Common and Uncommon pieces can
                unlock up to four substats.
              </p>
            </details>
            <label>
              Quality
              <select
                value={recipe}
                onChange={(e) => {
                  plan(+e.target.value);
                  tell("");
                }}
              >
                {recipes.map(({ rank, tier }, i) => (
                  <option key={i} value={i}>
                    {tier}★ {rarity[rank]} ·{" "}
                    {minCount(rank) === 6 ? "6" : minCount(rank) + "–6"} affixes
                  </option>
                ))}
              </select>
            </label>
            <p>
              Best roll · T{bestTier(r.tier)} ·{" "}
              {countOdds[r.rank]
                .map((n, i) => minCount(r.rank) + i + " affixes " + n + "%")
                .join(" · ")}
            </p>
            {r.rank >= 4 && (
              <p>
                {r.rank === 5
                  ? "Everflame · +5% damage and life steal"
                  : "Royal steel · +3% damage"}
              </p>
            )}
            <button
              className="primary"
              disabled={(save.ore ?? 0) < r.ore || save.gold < r.gold}
              onClick={() =>
                update((s) => {
                  const g = craft(s, set, slot, recipe, weapon);
                  if (g) {
                    made(g);
                    tell(
                      "Crafted " +
                        title +
                        " · " +
                        stats[g.main] +
                        " · Added to gear",
                    );
                  }
                })
              }
            >
              Craft · {r.ore} ore · {r.gold} gold
            </button>
            {notice && item?.affixes && <AffixPanel g={item} />}
            {notice ? (
              <p role="status">{notice}</p>
            ) : (
              <em>Earn ore in dungeons or dismantle spare gear.</em>
            )}
            <button
              type="button"
              className="secondary"
              onClick={() => {
                tell("");
                preview(rollEquipment(slot, set, r.tier, r.rank, weapon));
              }}
            >
              Preview a roll · Free
            </button>
            {sample &&
              !notice &&
              sample.slot === slot &&
              sample.rank === r.rank &&
              sample.set === set &&
              (!isWeapon || sample.weapon === weapon) && (
                <div className="forgeSample" aria-live="polite">
                  <p>
                    Sample only · +{mainValue(sample)}% {stats[sample.main]}
                    <br />
                    Crafting rolls a new item.
                  </p>
                  <AffixPanel g={sample} />
                </div>
              )}
          </>
        )}
      </section>
    </div>
  );
}
