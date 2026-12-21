import { useRef, useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { faction, factions } from "./factions";
import {
  heroes,
  highestLevelFirst,
  knightLevel,
  maxLevel,
  names,
  ranks,
  rarity,
  roles,
  gearSlots as slots,
  type Save,
} from "./game";

const fields = {
  faction: [
    "Faction",
    ...factions
      .filter((c) => heroes.some((id) => faction(id) === c.id))
      .map((c) => c.full ?? c.name),
  ],
  rank: ["Rarity", ...rarity],
  role: ["Class", ...new Set(heroes.map((id) => roles[id]))],
  party: ["Party", "In party", "In reserve"],
  gear: ["Equipment", "Missing gear", "Fully equipped", "No gear"],
  level: ["Training", "Can level up", "Max level"],
  sort: [
    "Sort by",
    "Highest level",
    "Lowest level",
    "Highest rarity",
    "Name A–Z",
  ],
};
type Field = keyof typeof fields;
export const unfiltered = {
  name: "",
  faction: "",
  rank: "",
  role: "",
  party: "",
  gear: "",
  level: "",
  sort: "Highest level",
};
type Filters = typeof unfiltered;

export function rosterMatches(save: Save, f: Filters) {
  const query = f.name.toLowerCase().trim();
  const matches = save.roster.filter((id) => {
    const chapter = factions.find((c) => c.id === faction(id))!;
    const equipped = save.gear.filter((g) => g.owner === id).length;
    return (
      names[id].toLowerCase().includes(query) &&
      (!f.faction || f.faction === (chapter.full ?? chapter.name)) &&
      (!f.rank || rarity[ranks[id]] === f.rank) &&
      (!f.role || roles[id] === f.role) &&
      (!f.party || save.team.includes(id) === (f.party === "In party")) &&
      (!f.gear ||
        (f.gear === "No gear"
          ? equipped === 0
          : (equipped === slots.length) === (f.gear === "Fully equipped"))) &&
      (!f.level ||
        (knightLevel(save, id) === maxLevel) === (f.level === "Max level"))
    );
  });
  if (f.sort === "Name A–Z")
    matches.sort((a, b) => names[a].localeCompare(names[b]));
  if (f.sort === "Highest rarity") matches.sort((a, b) => ranks[b] - ranks[a]);
  if (f.sort === "Highest level") matches.sort(highestLevelFirst(save));
  if (f.sort === "Lowest level")
    matches.sort((a, b) => knightLevel(save, a) - knightLevel(save, b));
  return matches;
}

export function RosterFilters({
  save,
  filters,
  apply,
}: {
  save: Save;
  filters: Filters;
  apply: (f: Filters) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(filters);
  const count = rosterMatches(save, draft).length;
  const active = (Object.keys(filters) as (keyof Filters)[]).filter(
    (key) => filters[key] !== unfiltered[key],
  ).length;
  return (
    <>
      <div className="rosterFilterBar">
        <button
          aria-label="Filter knights"
          title="Filter and sort knights"
          onClick={() => {
            setDraft(filters);
            dialog.current?.showModal();
          }}
        >
          <SlidersHorizontal size={16} />
          <span>Filters</span>
          {active > 0 && <b>{active}</b>}
        </button>
        {active > 0 && (
          <button
            aria-label="Clear knight filters"
            title="Clear knight filters"
            onClick={() => apply(unfiltered)}
          >
            <X size={16} />
          </button>
        )}
      </div>
      <dialog
        className="rosterFilters"
        ref={dialog}
        aria-label="Filter and sort knights"
      >
        <form method="dialog" onSubmit={() => apply(draft)}>
          <h2>
            My knights
            <button
              type="button"
              aria-label="Close filters"
              onClick={() => dialog.current?.close()}
            >
              <X size={20} />
            </button>
          </h2>
          <label>
            Search by name
            <input
              type="search"
              value={draft.name}
              placeholder="Knight name"
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            />
          </label>
          {(Object.keys(fields) as Field[]).map((key) => {
            const [label, ...options] = fields[key];
            return (
              <label key={key}>
                {label}
                <select
                  aria-label={label}
                  value={draft[key]}
                  onChange={(e) =>
                    setDraft({ ...draft, [key]: e.target.value })
                  }
                >
                  <option value="">
                    {key === "sort" ? "Recruitment order" : "Any"}
                  </option>
                  {options.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              </label>
            );
          })}
          <div>
            <button
              type="button"
              className="link"
              onClick={() => setDraft(unfiltered)}
            >
              Reset all
            </button>
            <button className="primary" disabled={!count}>
              {count
                ? "Show " + count + (count === 1 ? " knight" : " knights")
                : "No matches"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
