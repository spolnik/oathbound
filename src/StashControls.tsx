import { ChevronLeft, ChevronRight, Search, RotateCcw } from "lucide-react";
import {
  gearSlots,
  names,
  sets,
  stats,
  weaponFor,
  weaponNames,
  weaponSlot,
  type Save,
} from "./game";
import {
  allGear,
  byArrival,
  byLevel,
  byRarity,
  byStars,
  pageSize,
  type StashFilter,
} from "./stash";
import "./stash.css";

export function StashControls({
  filters,
  change,
  save,
  knight,
  counts,
  total,
  showSlot,
}: {
  filters: StashFilter;
  change: (values: Partial<StashFilter>) => void;
  save: Save;
  knight: number;
  counts: number[];
  total: number;
  showSlot: (slot: number) => void;
}) {
  const { order, slot, query, state, group, fitsOnly, upgrades } = filters;
  const hasWeapons = save.gear.some((g) => g.slot === weaponSlot);
  const filtered = Object.keys(allGear).some(
    (k) => filters[k as keyof StashFilter] !== allGear[k as keyof StashFilter],
  );
  return (
    <div className="stashControls">
      <div className="between">
        <h3 aria-live="polite">
          Gear · {total}
          {total !== save.gear.length && <span> / {save.gear.length}</span>}
        </h3>
        {filtered && (
          <button
            className="resetStash"
            onClick={() => change(allGear)}
            aria-label="Reset gear filters"
          >
            <RotateCcw size={14} /> Reset
          </button>
        )}
      </div>
      <div className="stashSearch">
        <Search size={16} />
        <input
          type="search"
          value={query}
          aria-label="Search gear"
          placeholder="Item, knight, stat or affix…"
          onChange={(e) => change({ query: e.target.value })}
        />
      </div>
      <div className="stashOptions">
        <select
          aria-label="Filter slot"
          value={slot}
          onChange={(e) => showSlot(+e.target.value)}
        >
          <option value={-1}>All slots</option>
          {gearSlots.map((name, i) => (
            <option key={i} value={i}>
              {name}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter equipment set"
          value={group}
          onChange={(e) => change({ group: +e.target.value })}
        >
          <option value="-1">All equipment sets</option>
          {(group === -3 || save.gear.some((g) => g.jewel)) && (
            <option value="-3">Goldsmith jewelry</option>
          )}
          {(group === -2 || save.gear.some((g) => g.treasure)) && (
            <option value="-2">Named treasures</option>
          )}
          {sets.map((set, i) =>
            counts[i] || group === i ? (
              <option key={i} value={i}>
                {set} · {counts[i]}
              </option>
            ) : null,
          )}
        </select>
        <select
          aria-label="Filter gear status"
          value={state}
          onChange={(e) => change({ state: e.target.value })}
        >
          <option value="all">All gear</option>
          <option value="spare">Unequipped</option>
          <option value="worn">Equipped</option>
          <option value="locked">Locked</option>
          <option value="ancient">Ancient</option>
          <option value="corrupted">Corrupted</option>
          <option value="heirloom">Regalia</option>
          <option value="rune">Runes</option>
        </select>
        <select
          aria-label="Sort gear"
          value={order}
          onChange={(e) => change({ order: +e.target.value, upgrades: false })}
        >
          <option value={byArrival}>Inventory order</option>
          <option value={byRarity}>Rarity</option>
          <option value={byStars}>Stars</option>
          <option value={byLevel}>Enhancement</option>
          <optgroup label={"Best change for " + names[knight]}>
            {stats.map((name, i) => (
              <option key={i} value={i}>
                {name} gain
              </option>
            ))}
          </optgroup>
        </select>
      </div>
      {order >= 0 ? (
        <label className="compatibleOnly">
          <input
            type="checkbox"
            checked={upgrades}
            onChange={(e) => change({ upgrades: e.target.checked })}
          />
          Only {stats[order]} upgrades for {names[knight]}
        </label>
      ) : (
        hasWeapons && (
          <label className="compatibleOnly">
            <input
              type="checkbox"
              checked={fitsOnly}
              onChange={(e) => change({ fitsOnly: e.target.checked })}
            />
            Only gear for {names[knight]} · {weaponNames[weaponFor(knight)!]}
          </label>
        )
      )}
    </div>
  );
}

export function StashPages({
  page,
  total,
  go,
}: {
  page: number;
  total: number;
  go: (page: number) => void;
}) {
  const pages = Math.ceil(total / pageSize);
  if (pages < 2) return null;
  return (
    <div className="stashPages" role="group" aria-label="Inventory pages">
      <button
        aria-label="Previous gear page"
        disabled={page === 0}
        onClick={() => go(page - 1)}
      >
        <ChevronLeft size={17} />
      </button>
      <select
        aria-label="Gear page"
        value={page}
        onChange={(e) => go(+e.target.value)}
      >
        {Array.from({ length: pages }, (_, i) => (
          <option key={i} value={i}>
            {i * pageSize + 1}–{Math.min(total, (i + 1) * pageSize)} of {total}
          </option>
        ))}
      </select>
      <button
        aria-label="Next gear page"
        disabled={page === pages - 1}
        onClick={() => go(page + 1)}
      >
        <ChevronRight size={17} />
      </button>
    </div>
  );
}
