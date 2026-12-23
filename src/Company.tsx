import { RuneChanges, RuneDetail, GlyphIcon } from "./RuneBench";
import { patterns } from "./runework";
import { FinishDetail, finishLabel } from "./Finishing";
import { gifts } from "./awakening";
import { InspectHeirloom } from "./Hoard";
import { heirloomIndex } from "./kingdom/heirlooms";
import { CutDetail } from "./Goldsmith";
import { RingPicker, LockGear, lostPair } from "./GearChoice";
import { Workshop } from "./Workshop";
import { DressingModel } from "./DressingModel";
import { kit, describe } from "./abilities";
import { AffixPanel } from "./AffixPanel";
import { setText, relic, protectedItem, sellGear } from "./forge";
import { Mastery } from "./MasteryPanel";
import { SkillBook } from "./SkillBook";
import { portrait } from "./art";
import {
  allGear,
  browseGear,
  compareGear,
  pageSize,
  type StashFilter,
} from "./stash";
import { StashControls, StashPages } from "./StashControls";
import { useState, useRef, useEffect, useMemo, useLayoutEffect } from "react";
import {
  Check,
  BookOpen,
  Plus,
  Shield,
  Users,
  Swords,
  ArrowLeftRight,
} from "lucide-react";
import {
  names,
  ranks,
  heroes,
  oath,
  roles,
  house,
  houses,
  rarity,
  attributes,
  statText,
  stats,
  sets,
  gearSlots as slots,
  family,
  isRing,
  ringSeat,
  isJewel,
  signature,
  weaponSlot,
  weaponNames,
  weaponFor,
  weaponOf,
  gearName,
  canEquip,
  type Weapon,
  knightLevel,
  trainingQuote,
  train,
  maxLevel,
  xpAtLevel,
  cost,
  enhance,
  equip,
  mainValue,
  type Gear,
  type Save,
} from "./game";
import {
  Currency,
  Face,
  GearArt,
  Icon,
  Item,
  RoleBadge,
  type Update,
} from "./ui";
import { RosterFilters, rosterMatches, unfiltered } from "./RosterFilters";
import "./company.css";

type Props = {
  save: Save;
  update: Update;
  knight: number;
  choose: (id: number) => void;
  inventory: boolean;
  open: (inventory: boolean) => void;
  initial: string;
  play: () => void;
  kingdom?: boolean;
  legacy?: (id: number) => React.ReactNode;
  garrison?: number[];
  otherCompany?: number[];
};

function Roster({
  save,
  knight,
  choose,
  ids,
  filters,
  apply,
}: Pick<Props, "save" | "knight" | "choose"> & {
  ids: number[];
  filters: typeof unfiltered;
  apply: (filters: typeof unfiltered) => void;
}) {
  const selected = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    selected.current?.scrollIntoView({ block: "nearest" });
  }, [knight]);
  return (
    <aside className="roster" aria-label="Knight roster">
      <div className="rosterTitle">
        <h3>My knights</h3>
        <span>
          {ids.length} / {heroes.length}
        </span>
      </div>
      <RosterFilters {...{ save, filters, apply }} />
      <div className="rosterList">
        {ids.map((id) => {
          const active = save.team.includes(id);
          return (
            <button
              key={id}
              className={"rosterKnight r" + ranks[id]}
              aria-pressed={id === knight}
              ref={id === knight ? selected : null}
              aria-label={[
                names[id],
                roles[id],
                "level " + knightLevel(save, id),
                active ? "in party" : "",
              ]
                .join(" ")
                .trim()}
              onClick={() => choose(id)}
            >
              <Face id={id} save={save} />
              <span className="rosterName">
                {names[id]}
                <em>{roles[id]}</em>
              </span>
              {active ? (
                <Check className="inParty" size={16} aria-label="In party" />
              ) : null}
            </button>
          );
        })}
      </div>
    </aside>
  );
}

function GearTile({
  gear,
  slot,
  weapon,
}: {
  gear?: Gear;
  slot: number;
  weapon?: Weapon;
}) {
  return (
    <span
      data-ancient={gear?.ancient}
      data-rite={gear?.corruption?.rite}
      className={"gearTile " + (gear ? "r" + gear.rank : "vacant")}
    >
      {gear ? <GearArt g={gear} /> : <Icon id={slot} gear weapon={weapon} />}
      {gear ? (
        <>
          {(gear.corruption || gear.ancient) && (
            <span className="gradeMark" aria-hidden>
              {gear.corruption ? "◆" : "♛"}
            </span>
          )}
          {gear.rune && (
            <span className="tileRune" aria-hidden>
              <GlyphIcon
                glyph={patterns[gear.rune.pattern].glyphs[gear.rune.half]}
              />
            </span>
          )}
          <span className="starCount">★{gear.tier}</span>
          <b>+{gear.plus}</b>
        </>
      ) : (
        <Plus size={14} />
      )}
    </span>
  );
}

function Training({
  save,
  knight,
  update,
}: Pick<Props, "save" | "knight" | "update">) {
  const lv = knightLevel(save, knight),
    maxed = lv === maxLevel;
  const threshold = xpAtLevel(save, lv);
  const needed = maxed ? 1 : xpAtLevel(save, lv + 1) - threshold;
  const xp = maxed
    ? needed
    : save.xp[knight] - threshold + (save.xpTenths?.[knight] ?? 0) / 10;
  const [notice, announce] = useState("");
  return (
    <div className="training">
      <div className="between">
        <h3>Level {lv}</h3>
        {maxed ? "Maximum level" : xp + " / " + needed + " XP"}
      </div>
      <progress aria-label="Knight experience" max={needed} value={xp} />
      <div className="between">
        Shared XP<strong>{save.trainingXp ?? 0}</strong>
      </div>
      {!maxed && (
        <div className="trainActions">
          {[false, true].map((max) => {
            const quote = trainingQuote(save, knight, max);
            return (
              <button
                key={String(max)}
                className={max ? "secondary" : "primary"}
                disabled={!quote.enabled}
                onClick={() => {
                  update((s) => train(s, knight, max));
                  announce(
                    names[knight] + " reached level " + quote.target + ".",
                  );
                }}
              >
                {max ? "Max" : "Level up"}
                {quote.cost > 0 && (
                  <span>
                    Lv. {quote.target} · {quote.cost} XP
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
      <p role="status">
        {notice ||
          (maxed
            ? "This knight has reached the level cap."
            : save.xpCurve === "ironhold"
              ? "After level 7, each level costs 8 more XP. Spend shared XP on any knight."
              : "Spend XP from duplicate summons on any knight.")}
      </p>
    </div>
  );
}
function KnightInfo({
  save,
  knight,
  open,
  update,
  garrison,
  otherCompany,
}: Pick<
  Props,
  "save" | "knight" | "open" | "update" | "garrison" | "otherCompany"
>) {
  const [swap, setSwap] = useState(false);
  const skill = kit(knight)[1];
  const worn = save.gear.filter((g) => g.owner === knight);
  return (
    <section className="knightInfo">
      <div>
        <small>{roles[knight]} skill</small>
        <h2>{skill.name}</h2>
        <p>
          {describe(skill)} Cooldown · {skill.cooldown} turns.
        </p>
      </div>
      <Training {...{ save, knight, update }} />
      <div>
        <div className="between">
          <h3>Equipment</h3>
          {worn.length} / {slots.length}
        </div>
        {worn.length === 0 ? (
          <p>Choose an empty slot to see matching gear.</p>
        ) : (
          sets.map((set, i) => {
            const n = worn.filter((g) => g.set === i).length;
            return (
              n > 0 && (
                <div className="between setRow" key={set}>
                  <span>
                    {set} · {n} pcs
                  </span>
                  {n > 1 ? (
                    <strong>{setText(i, Math.floor(n / 2))}</strong>
                  ) : (
                    <em>1 more for {setText(i)}</em>
                  )}
                </div>
              )
            );
          })
        )}
        {worn.filter(isJewel).map((g) => (
          <div key={g.id} className="between setRow">
            <span>{slots[g.slot]}</span>
            <strong>
              {gearName(g)} +{g.plus}
            </strong>
          </div>
        ))}
        <button className="primary" onClick={() => open(true)}>
          <Shield size={17} />
          Manage gear
        </button>
      </div>
      <div>
        <h3>Party</h3>
        {save.team.includes(knight) ? (
          <p>
            <Check size={15} /> {names[knight]} is in your party.
          </p>
        ) : otherCompany?.includes(knight) ? (
          <p>
            Assigned to another army. Use Manage armies to change their orders.
          </p>
        ) : garrison?.includes(knight) ? (
          <p>
            <Shield size={15} /> On castle duty. Recall in Castle to join your
            party.
          </p>
        ) : swap ? (
          <p>Choose a knight to replace.</p>
        ) : (
          <p>{names[knight]} is in reserve.</p>
        )}
        <div className="faces">
          {save.team.map((id, i) =>
            swap ? (
              <button
                key={id}
                aria-label={"Replace " + names[id]}
                onClick={() => {
                  update((s) => {
                    s.team[i] = knight;
                  });
                  setSwap(false);
                }}
              >
                <Face id={id} save={save} />
              </button>
            ) : (
              <Face key={id} id={id} save={save} />
            ),
          )}
        </div>
        {!save.team.includes(knight) &&
          !garrison?.includes(knight) &&
          !otherCompany?.includes(knight) && (
            <button className="secondary" onClick={() => setSwap(!swap)}>
              <Users size={16} />
              {swap ? "Cancel" : "Add to party"}
            </button>
          )}
      </div>
    </section>
  );
}

import { describeMark, temper } from "./kingdom/treasure";
function EquipmentDetails({
  save,
  knight,
  update,
  g,
  filter,
  chooseRing,
}: Pick<Props, "save" | "knight" | "update"> & {
  g: Gear;
  filter: number;
  chooseRing: (slot: number) => void;
}) {
  const modelIndex = heirloomIndex(g.regalia);
  const [inspectId, inspect] = useState<string>();
  const mark = g.inscription && describeMark(g.inscription);
  const wearing = g.owner === knight;
  const compatible = canEquip(g, knight);
  const required = weaponNames[weaponFor(knight)!];
  const seat = ringSeat(save, knight, g, filter);
  const changes = compareGear(save, knight)(g, seat);
  const old = save.gear.find(
    (t) => t.owner === knight && t.slot === seat && t.id !== g.id,
  );
  const count = save.gear.filter(
    (t) => t.owner === knight && t.set === g.set && t.slot !== g.slot,
  ).length;
  const [selling, sell] = useState(false);
  return (
    <div className="equipmentDetails">
      <Item g={g} />
      {changes && (
        <div className="gearCompare" aria-label="Equipment changes">
          <span>
            {names[knight]} · {slots[seat]}
          </span>
          {changes.some((n) => n !== 0) ? (
            changes.map((n, i) =>
              n === 0 ? null : (
                <b key={i} data-loss={n < 0}>
                  {stats[i]} {statText(i, n, true)}
                </b>
              ),
            )
          ) : (
            <b>No stat change</b>
          )}
        </div>
      )}
      <FinishDetail g={g} />
      <RuneDetail g={g} save={save} />
      {modelIndex >= 0 && (
        <>
          <button
            className="secondary"
            aria-expanded={inspectId === g.id}
            onClick={() => inspect(inspectId === g.id ? undefined : g.id)}
          >
            {inspectId === g.id ? "Close 3D" : "Inspect in 3D"}
          </button>
          <p className="giftText">
            <b>
              {g.awakening === 5
                ? "Awakened"
                : "Awakens after five wins while equipped · " +
                  (g.awakening ?? 0) +
                  "/5"}
            </b>{" "}
            · {gifts[modelIndex]}
          </p>
          {inspectId === g.id && (
            <InspectHeirloom index={modelIndex} awakened={g.awakening === 5} />
          )}
        </>
      )}
      {mark && g.inscription && (
        <>
          <p className="affix">
            {mark.effect} · {mark.min}–{mark.max}% · {g.inscription.source}.
            Only the strongest {mark.name} applies.
          </p>
          {!g.corruption && !g.locked && g.inscription.value < mark.max && (
            <button
              className="secondary"
              disabled={(save.ore ?? 0) < 8}
              onClick={() => update((s) => temper(s, g.id))}
            >
              Temper +1% · 8 ore
            </button>
          )}
        </>
      )}
      <div className="mainBonus">
        <span>{stats[g.main]}</span>
        <strong>+{mainValue(g)}%</strong>
      </div>
      {g.affixes ? (
        <AffixPanel g={g} />
      ) : (
        <div className="subBonuses">
          {g.subs.map(([k, v]) => (
            <span key={k}>
              {stats[k]} +{v}
              {k < 6 ? "%" : ""}
            </span>
          ))}
        </div>
      )}
      {!isJewel(g) && (
        <p>
          {sets[g.set]} · {setText(g.set)}{" "}
          {g.set < 8 ? "per pair" : "with two pieces"}{" "}
          {(g.set >= 8 ? count > 0 : count % 2 === 1) && (
            <strong>{wearing ? " · Active" : " · Completes a pair"}</strong>
          )}
        </p>
      )}
      {g.jewel && (
        <p className="affix">
          <CutDetail g={g} />
        </p>
      )}
      {g.treasure && <p className="affix">{signature(g)}</p>}
      {isRing(g.slot) && !wearing && (
        <RingPicker
          save={save}
          who={knight}
          value={seat}
          onChange={chooseRing}
        />
      )}
      {relic(g) && <p className="affix">{relic(g)}</p>}
      {!compatible && (
        <p className="wrongWeapon">
          {names[knight]} · {required} required.{" "}
          {save.roster
            .filter((i) => canEquip(g, i))
            .map((i) => names[i])
            .join(", ") || "No one in your roster"}{" "}
          can wield this {gearName(g)}.
        </p>
      )}
      {g.slot === weaponSlot && !weaponOf(g) && (
        <p>
          Equipping this older weapon permanently sets its type to {required}.
        </p>
      )}
      {compatible && <RuneChanges {...{ save, g, knight }} />}
      {compatible && old && (
        <p className="replaces">
          <ArrowLeftRight size={14} /> Replaces{" "}
          {old.treasure || old.jewel ? gearName(old) : family(old)} +{old.plus}{" "}
          ({stats[old.main]} +{mainValue(old)}%).{" "}
          {lostPair(save, knight, g, old)}
        </p>
      )}
      <button
        className="primary"
        disabled={!compatible}
        onClick={() => {
          sell(false);
          update((s) =>
            equip(
              s,
              s.gear.find((t) => t.id === g.id)!,
              wearing ? null : knight,
              seat,
            ),
          );
        }}
      >
        {compatible && (
          <span aria-hidden>
            <Face id={knight} />
          </span>
        )}
        {compatible
          ? (wearing ? "Unequip" : g.owner === null ? "Equip" : "Transfer") +
            " · " +
            names[knight]
          : required + " required"}
      </button>
      <button
        className="secondary"
        disabled={!!g.corruption || g.plus === 16 || save.gold < cost(g)}
        onClick={() => {
          sell(false);
          update((s) =>
            enhance(
              s,
              s.gear.find((t) => t.id === g.id)!,
            ),
          );
        }}
      >
        {g.corruption ? (
          "Corrupted · Sealed"
        ) : g.plus === 16 ? (
          "Max level"
        ) : (
          <>
            Enhance <Currency id={6} n={cost(g)} />
          </>
        )}
      </button>
      <p>
        {g.corruption
          ? "Corruption is permanent. This piece can still be equipped."
          : g.jewel
            ? "Both cuts improve every 4 levels. Change one in Forge → Rework."
            : g.affixes
              ? "Every 4 levels, one affix gains +1. Transfer a spare’s roll in Forge → Rework."
              : "Every 4 levels, gain or improve a substat."}
      </p>
      <LockGear g={g} update={update} />
      {!protectedItem(save, g) && (
        <div className="actions">
          {selling && <button onClick={() => sell(false)}>Cancel</button>}
          <button
            className="link"
            onClick={() => {
              if (!selling) {
                sell(true);
                return;
              }
              update((s) => sellGear(s, g.id));
            }}
          >
            {selling
              ? g.rune
                ? "Sell with rune · "
                : "Confirm sale · "
              : "Sell for "}
            {g.tier * 50} gold
          </button>
        </div>
      )}
    </div>
  );
}

export function Company({
  save,
  knight: selected,
  choose,
  inventory,
  open,
  update,
  initial,
  play,
  kingdom,
  legacy,
  garrison,
  otherCompany,
}: Props) {
  const [filters, apply] = useState(unfiltered);
  const ids = rosterMatches(save, filters);
  const knight = ids.includes(selected) ? selected : (ids[0] ?? selected);
  useEffect(() => {
    if (knight !== selected) choose(knight);
  }, [knight, selected, choose]);
  const [showSkills, setSkills] = useState<boolean | "mastery" | "legacy">(
    false,
  );
  const [stash, setStash] = useState(allGear);
  const filter = stash.slot;
  const grid = useRef<HTMLDivElement>(null);
  const [item, select] = useState(initial);
  const content = useRef<HTMLDivElement>(null);
  const tools = useRef<HTMLElement>(null);
  const worn = save.gear.filter((g) => g.owner === knight);
  const { items, bonuses, counts } = useMemo(
    () =>
      inventory
        ? browseGear(save, knight, stash)
        : {
            items: [] as Gear[],
            bonuses: new Map<string, number>(),
            counts: [] as number[],
          },
    [save, knight, stash, inventory],
  );
  const index = Math.max(
    0,
    items.findIndex((g) => g.id === item),
  );
  const current = items[index];
  const page = Math.floor(index / pageSize);
  useLayoutEffect(() => {
    const list = grid.current;
    if (!list) return;
    const tile = list.querySelector<HTMLElement>("button[aria-pressed=true]");
    if (!tile) return;
    const bounds = list.getBoundingClientRect(),
      selected = tile.getBoundingClientRect();
    if (selected.top < bounds.top + 5 || selected.bottom > bounds.bottom - 5)
      list.scrollTop += selected.top - bounds.top - 6;
  }, [page, current?.id, index, inventory]);
  function changeStash(next: Partial<StashFilter>) {
    setStash({ ...stash, ...next });
    select("");
    grid.current?.scrollTo(0, 0);
  }
  const values = attributes(save, knight);
  function showGear(slot: number, fromModel = false) {
    setStash(
      fromModel
        ? { ...allGear, slot, fitsOnly: stash.fitsOnly }
        : { ...stash, slot },
    );
    select(
      !fromModel && stash.order >= 0
        ? ""
        : (worn.find((g) => g.slot === slot)?.id ?? ""),
    );
    open(true);
    requestAnimationFrame(() =>
      tools.current?.scrollIntoView({ block: "nearest" }),
    );
  }
  return (
    <main className="company">
      <Roster
        {...{ ids, filters, apply }}
        save={save}
        knight={knight}
        choose={(id) => {
          choose(id);
          if (stash.order >= 0) select("");
          content.current?.scrollTo(0, 0);
          tools.current?.scrollTo(0, 0);
        }}
      />
      {!ids.length ? (
        <div className="noEntry">
          <h3>No matching knights</h3>
          <button className="secondary" onClick={() => apply(unfiltered)}>
            Show my knights
          </button>
        </div>
      ) : (
        <div className="workbench" ref={content}>
          <section
            className={
              "loadout r" + (oath(save, knight)?.rank ?? ranks[knight])
            }
            aria-label="Knight equipment"
          >
            <div className="identity">
              <small>
                {rarity[oath(save, knight)?.rank ?? ranks[knight]]} ·{" "}
                {oath(save, knight)?.name ?? houses[house[knight]]}
              </small>
              <h1>{names[knight]}</h1>
              <div>
                <RoleBadge id={knight} />
                {roles[knight]} <span>·</span> Lv. {knightLevel(save, knight)}
                {knightLevel(save, knight) < maxLevel && (
                  <button
                    className="trainJump"
                    onClick={() => {
                      setSkills(false);
                      open(false);
                      requestAnimationFrame(() =>
                        tools.current
                          ?.querySelector(".training")
                          ?.scrollIntoView({ block: "center" }),
                      );
                    }}
                  >
                    Train
                  </button>
                )}
              </div>
            </div>
            <div className="dressing">
              <DressingModel
                id={knight}
                gear={worn}
                active={inventory || worn.length > 0}
              />
              {slots.map((slot, i) => {
                const weapon = i === weaponSlot ? weaponFor(knight) : undefined;
                const label = weapon ? weaponNames[weapon] : slot;
                const g = worn.find((t) => t.slot === i);
                const description = g
                  ? (g.treasure || g.jewel ? gearName(g) : family(g)) +
                    " +" +
                    g.plus
                  : "Empty";
                return (
                  <button
                    key={label}
                    className="slot"
                    aria-label={label + " · " + description}
                    title={label + " · " + description}
                    aria-pressed={inventory && i === filter}
                    onClick={() => showGear(i, true)}
                  >
                    <GearTile gear={g} slot={i} weapon={weapon} />
                    {label}
                  </button>
                );
              })}
            </div>
            <div className="attributes">
              {Object.values(values).map((v, i) => (
                <div key={i}>
                  <span>{stats[i]}</span>
                  <strong>{statText(i, v)}</strong>
                </div>
              ))}
            </div>
          </section>
          <aside className="gearTools" ref={tools}>
            <div className={"toolTabs" + (legacy ? " royalTabs" : "")}>
              <button
                aria-pressed={!inventory && !showSkills}
                onClick={() => {
                  setSkills(false);
                  open(false);
                }}
              >
                <Swords size={16} />
                Overview
              </button>
              <button
                aria-pressed={!inventory && showSkills === true}
                onClick={() => {
                  setSkills(true);
                  open(false);
                }}
              >
                <BookOpen size={16} />
                Skills
              </button>
              <button
                aria-pressed={!inventory && showSkills === "mastery"}
                onClick={() => {
                  setSkills("mastery");
                  open(false);
                }}
              >
                Mastery
              </button>
              {legacy && (
                <button
                  aria-pressed={!inventory && showSkills === "legacy"}
                  onClick={() => {
                    setSkills("legacy");
                    open(false);
                  }}
                >
                  Legacy
                  {(save.service?.[knight]?.wins ?? 0) >= 2 &&
                    save.service?.[knight]?.path === undefined && (
                      <span
                        aria-hidden
                        title="Promotion available"
                        style={{ color: "var(--gold)" }}
                      >
                        {" "}
                        ✦
                      </span>
                    )}
                </button>
              )}
              <button aria-pressed={inventory} onClick={() => open(true)}>
                <Shield size={16} />
                Gear
              </button>
            </div>
            {(inventory || !showSkills) && (
              <Workshop
                kingdom={!!kingdom}
                {...{ save, update }}
                item={inventory ? current : undefined}
                id={knight}
                select={(id) => {
                  select(id);
                  open(true);
                  tools.current?.scrollTo(0, 0);
                  setStash(allGear);
                }}
              />
            )}
            {inventory ? (
              <section className="bag" aria-label="Equipment inventory">
                <StashControls
                  filters={stash}
                  change={changeStash}
                  save={save}
                  knight={knight}
                  counts={counts}
                  total={items.length}
                  showSlot={showGear}
                />
                {items.length ? (
                  <>
                    <StashPages
                      total={items.length}
                      page={page}
                      go={(n) => {
                        grid.current?.scrollTo(0, 0);
                        select(items[n * pageSize].id);
                      }}
                    />
                    <div className="stash" ref={grid}>
                      {items
                        .slice(page * pageSize, (page + 1) * pageSize)
                        .map((g) => (
                          <button
                            key={g.id}
                            aria-pressed={g === current}
                            title={[finishLabel(g), family(g), gearName(g)]
                              .filter(Boolean)
                              .join(" ")}
                            aria-label={[
                              ...(finishLabel(g) ? [finishLabel(g)] : []),
                              rarity[g.rank],
                              family(g),
                              gearName(g),
                              "+" + g.plus,
                              g.owner === null ? "Unequipped" : names[g.owner],
                              ...(bonuses.has(g.id)
                                ? [
                                    stats[stash.order],
                                    statText(
                                      stash.order,
                                      bonuses.get(g.id)!,
                                      true,
                                    ) || "unchanged",
                                  ]
                                : []),
                            ].join(" ")}
                            onClick={() => select(g.id)}
                          >
                            <GearTile gear={g} slot={g.slot} />
                            {bonuses.has(g.id) && (
                              <span
                                className="gearDelta"
                                data-loss={bonuses.get(g.id)! < 0}
                                data-flat={bonuses.get(g.id) === 0}
                              >
                                {statText(
                                  stash.order,
                                  bonuses.get(g.id)!,
                                  true,
                                ) || "—"}
                              </span>
                            )}
                            {g.owner !== null && (
                              <span className="wearer">
                                <span aria-hidden style={portrait(g.owner)} />
                                {names[g.owner]}
                              </span>
                            )}
                          </button>
                        ))}
                    </div>
                  </>
                ) : (
                  <div className="noGear">
                    <Icon id={8} />
                    <h3>
                      {save.gear.length ? "No matching gear" : "No gear yet"}
                    </h3>
                    {save.gear.length ? (
                      <button
                        className="secondary"
                        onClick={() => changeStash(allGear)}
                      >
                        Show all gear
                      </button>
                    ) : (
                      <p>
                        {kingdom
                          ? "Craft gear in the Forge or win it in battles on the map."
                          : "Craft gear in the Forge or win it in Dungeons."}
                      </p>
                    )}
                    <button className="primary" onClick={play}>
                      {kingdom ? "Explore map" : "Hunt Dragon"}
                    </button>
                  </div>
                )}
                {current && (
                  <EquipmentDetails
                    key={current.id + "-" + knight + "-" + filter}
                    filter={filter}
                    chooseRing={(slot) => {
                      select(current.id);
                      setStash({ ...stash, slot, upgrades: false });
                    }}
                    {...{ save, knight }}
                    update={(fn) => {
                      select(current.id);
                      update(fn);
                    }}
                    g={current}
                  />
                )}
              </section>
            ) : showSkills === "legacy" && legacy ? (
              legacy(knight)
            ) : showSkills === "mastery" ? (
              <Mastery save={save} id={knight} update={update} />
            ) : showSkills ? (
              <>
                {oath(save, knight) && (
                  <p className="warGain">
                    <b>{oath(save, knight)!.name}</b> ·{" "}
                    {oath(save, knight)!.description}
                  </p>
                )}
                <SkillBook id={knight} save={save} />
              </>
            ) : (
              <KnightInfo
                key={knight}
                {...{ save, knight, update, open, garrison, otherCompany }}
              />
            )}
          </aside>
        </div>
      )}
    </main>
  );
}
