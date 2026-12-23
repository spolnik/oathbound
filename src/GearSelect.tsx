import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Search, X } from "lucide-react";
import { type Gear, mainValue, stats, rarity } from "./game";
import { patterns } from "./runework";
import { GearArt } from "./ui";
import { gearMatches, pageSize } from "./stash";
import { StashPages } from "./StashControls";
import "./gearSelect.css";

type Choice = { gear: Gear; key: string; label: string; nativeDetail?: string };
type PickerProps = {
  label: string;
  entries: Choice[];
  value: string;
  placeholder?: string;
  pick: (value: string) => void;
};

// Keep short menus native. Long lists open in a separate dialog so typing
// or paging can never silently switch a destructive action to another item.
export function GearSelect(props: PickerProps) {
  const { label, value, placeholder, entries, pick } = props;
  const [open, show] = useState(false);
  if (entries.length <= 2 * pageSize)
    return (
      <select
        aria-label={label}
        disabled={!entries.length}
        value={value}
        onChange={(e) => pick(e.target.value)}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {entries.map(({ key, label, nativeDetail }) => (
          <option key={key} value={key}>
            {label}
            {nativeDetail}
          </option>
        ))}
      </select>
    );
  const current = entries.find((e) => e.key === value);
  return (
    <>
      <button
        type="button"
        className="gearPickerOpen"
        aria-haspopup="dialog"
        aria-label={label + " · " + entries.length + " options"}
        onClick={() => show(true)}
      >
        <span>{current?.label ?? placeholder}</span>
        <ChevronDown size={16} />
      </button>
      {open &&
        createPortal(
          <Picker {...props} close={() => show(false)} />,
          document.body,
        )}
    </>
  );
}

function Picker({
  label,
  value,
  entries,
  pick,
  close,
}: PickerProps & { close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [query, search] = useState("");
  const [page, go] = useState(0);
  useLayoutEffect(() => {
    const dlg = ref.current!;
    dlg.showModal();
    dlg.querySelector("input")?.focus();
    return () => dlg.close();
  }, []);
  const match = gearMatches(query);
  const rows = query.trim()
    ? entries.filter((e) => match(e.gear, e.label))
    : entries;
  const current = Math.min(
    page,
    Math.max(0, Math.ceil(rows.length / pageSize) - 1),
  );
  useLayoutEffect(() => {
    list.current?.scrollTo(0, 0);
  }, [current, query]);
  return (
    <dialog
      ref={ref}
      className="forgePicker"
      aria-label={label}
      onCancel={(e) => {
        e.stopPropagation();
        close();
      }}
    >
      <div className="between">
        <h3>
          {label} · {rows.length}
        </h3>
        <button type="button" aria-label="Close item search" onClick={close}>
          <X size={21} />
        </button>
      </div>
      <div className="stashSearch">
        <Search size={16} />
        <input
          type="search"
          aria-label="Find workshop gear"
          placeholder="Item, knight, stat, affix or #…"
          value={query}
          onChange={(e) => {
            search(e.target.value);
            go(0);
          }}
        />
      </div>
      <StashPages total={rows.length} page={current} go={go} />
      <div className="forgeChoices" ref={list}>
        {rows
          .slice(current * pageSize, (current + 1) * pageSize)
          .map(({ key, gear: g, label }) => (
            <button
              type="button"
              key={key}
              className={"r" + g.rank}
              aria-pressed={key === value}
              onClick={() => {
                pick(key);
                close();
              }}
            >
              <GearArt g={g} />
              <span>
                <small>
                  {rarity[g.rank]} · ★{g.tier} · {stats[g.main]} +{mainValue(g)}
                  %
                </small>
                {label}
                {!!g.subs.length && (
                  <span className="choiceStats">
                    {g.subs.map(([stat, value], index) => (
                      <span key={index}>
                        {stats[stat]} +{value}
                        {stat < 6 ? "%" : ""}
                      </span>
                    ))}
                  </span>
                )}
                {g.rune && (
                  <span className="choiceRune">
                    ◆ {patterns[g.rune.pattern].name} ·{" "}
                    {patterns[g.rune.pattern].glyphs[g.rune.half]}
                  </span>
                )}
              </span>
            </button>
          ))}
        {!rows.length && <p>No matching gear</p>}
      </div>
    </dialog>
  );
}
