import { useEffect, useRef, useState } from "react";
import { Anvil, ShieldCheck, X } from "lucide-react";
import {
  names,
  rarity,
  sets,
  slots,
  stats,
  type Save,
  type Gear,
} from "./game";
import {
  craft,
  dismantle,
  reroll,
  storeKit,
  wearKit,
  setText,
  recipes,
  oreValue,
  protectedItem,
} from "./forge";
import { Item, type Update } from "./ui";

type Props = {
  save: Save;
  update: Update;
  id: number;
  item?: Gear;
  select: (id: string) => void;
};
export function Workshop(props: Props) {
  const [page, show] = useState("");
  return (
    <>
      <div className="forgeLinks">
        <button onClick={() => show("Forge")}>
          <Anvil size={15} />
          Forge
        </button>
        <button onClick={() => show("Loadouts")}>
          <ShieldCheck size={15} />
          Loadouts
        </button>
      </div>
      {page && <Smith {...props} page={page} close={() => show("")} />}
    </>
  );
}
function Smith({
  save,
  update,
  id,
  item,
  select,
  page,
  close,
}: Props & { page: string; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  const [kit, setKit] = useState("A"),
    [set, choose] = useState(item?.set ?? 0),
    [slot, equip] = useState(item?.slot ?? 6),
    [recipe, plan] = useState(0);
  const [confirm, ask] = useState(""),
    [notice, tell] = useState("");
  const [key, pick] = useState(item?.id);
  const g =
    save.gear.find((t) => t.id === key) ??
    (key === undefined ? save.gear[0] : undefined);
  const r = recipes[recipe],
    ore = save.ore ?? 0;
  const kitIds = save.loadouts?.[id]?.[kit] ?? [];
  const stored = save.gear.filter((g) => kitIds.includes(g.id));
  const blocked = stored.find((g) => g.owner !== null && g.owner !== id);
  const worn = save.gear.filter((g) => g.owner === id);
  return (
    <dialog ref={ref} aria-label={page} className="workshop" onCancel={close}>
      <div className="workshopTop">
        <button aria-label="Close workshop" onClick={close}>
          <X size={20} />
        </button>
        <small>
          {names[id]} · {save.gold.toLocaleString()} gold · {ore} ore
        </small>
        <h2>{page}</h2>
      </div>
      {notice && <p role="status">{notice}</p>}
      {page === "Forge" ? (
        <>
          <h3>Craft equipment</h3>
          <div className="forgeFields">
            <label>
              Set
              <select value={set} onChange={(e) => choose(+e.target.value)}>
                {sets.map((x, i) => (
                  <option key={i} value={i}>
                    {x}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Slot
              <select value={slot} onChange={(e) => equip(+e.target.value)}>
                {slots.map((x, i) => (
                  <option key={i} value={i}>
                    {x}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Quality
              <select value={recipe} onChange={(e) => plan(+e.target.value)}>
                {recipes.map(({ rank, tier }, i) => (
                  <option key={i} value={i}>
                    {tier}★ {rarity[rank]}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <p>
            Two pieces · {setText(set)}.{" "}
            {set >= 8 ? "This effect does not stack." : ""}{" "}
            {r.rank === 5
              ? "Everflame grants 5% damage and life steal."
              : r.rank === 4
                ? "Royal steel grants 3% damage."
                : ""}
          </p>
          <button
            className="primary"
            disabled={ore < r.ore || save.gold < r.gold}
            onClick={() => {
              update((s) => {
                const made = craft(s, set, slot, recipe);
                if (made) {
                  select(made.id);
                  pick(made.id);
                  ask("");
                  tell(
                    "Crafted " +
                      sets[set] +
                      " " +
                      slots[slot] +
                      ". Selected below.",
                  );
                }
              });
            }}
          >
            Craft · {r.ore} ore · {r.gold} gold
          </button>
          <p>
            Earn ore in dungeons, especially the Ancient Forge, or dismantle
            spare items.
          </p>
          {save.gear.length > 0 && (
            <>
              <h3>Rework an item</h3>
              <select
                aria-label="Workshop item"
                value={g?.id ?? ""}
                onChange={(e) => {
                  ask("");
                  tell("");
                  pick(e.target.value);
                }}
              >
                {!g && <option value="">Select gear</option>}
                {save.gear.map((t, i) => (
                  <option key={t.id} value={t.id}>
                    #{save.gear.length - i} · {sets[t.set]} {slots[t.slot]} +
                    {t.plus} · {t.owner === null ? "Spare" : names[t.owner]}
                  </option>
                ))}
              </select>
              {g && (
                <>
                  <Item g={g} />
                  <p>
                    {g.subs.length
                      ? "Reroll changes the stat and keeps its value."
                      : "Enhance to +4 to unlock a substat."}
                  </p>
                  {g.subs.map(([k, v], i) => (
                    <div className="between rework" key={k}>
                      <span>
                        {stats[k]} +{v}
                        {k < 6 ? "%" : ""}
                      </span>
                      <button
                        className="secondary"
                        disabled={ore < 4 || save.gold < 100}
                        onClick={() => {
                          update((s) => reroll(s, g.id, i));
                          ask("");
                          tell("Rerolled " + stats[k]);
                        }}
                      >
                        Reroll · 4 ore · 100 gold
                      </button>
                    </div>
                  ))}
                  {protectedItem(save, g) ? (
                    <p>
                      Equipped items and saved loadouts are protected from
                      dismantling and sale.
                    </p>
                  ) : (
                    <button
                      className="secondary"
                      onClick={() => {
                        if (confirm !== g.id) {
                          ask(g.id);
                          return;
                        }
                        update((s) => dismantle(s, g.id));
                        ask("");
                        tell(
                          "Dismantled " +
                            sets[g.set] +
                            " " +
                            slots[g.slot] +
                            " · +" +
                            oreValue(g) +
                            " ore",
                        );
                      }}
                    >
                      {confirm === g.id ? "Confirm dismantle" : "Dismantle"} · +
                      {oreValue(g)} ore
                    </button>
                  )}
                </>
              )}
            </>
          )}
        </>
      ) : (
        <>
          <div className="kitBar">
            {["A", "B", "C"].map((k) => (
              <button
                key={k}
                aria-pressed={kit === k}
                onClick={() => {
                  setKit(k);
                  ask("");
                  tell("");
                }}
              >
                Set {k} · {save.loadouts?.[id]?.[k]?.length ?? 0}
              </button>
            ))}
          </div>
          <p>
            Save the current equipment on {names[id]} or restore this selection.
            Restoring removes any extra pieces. Upgrades and rerolls follow each
            item.
          </p>
          {stored.length ? (
            stored.map((g) => <Item key={g.id} g={g} />)
          ) : (
            <h3>Empty loadout</h3>
          )}
          <button
            className="primary"
            disabled={!worn.length}
            onClick={() => {
              if (stored.length && confirm !== "replace") {
                ask("replace");
                return;
              }
              update((s) => storeKit(s, id, kit));
              ask("");
              tell("Loadout " + kit + " saved");
            }}
          >
            {confirm === "replace"
              ? "Confirm replacement"
              : "Save loadout " + kit}{" "}
            · {worn.length} pieces
          </button>
          {blocked && (
            <p>
              Unequip {slots[blocked.slot]} from {names[blocked.owner!]} before
              restoring.
            </p>
          )}
          {stored.length > 0 && (
            <>
              <button
                className="secondary"
                disabled={!!blocked}
                onClick={() => {
                  update((s) => wearKit(s, id, kit));
                  ask("");
                  tell("Loadout " + kit + " equipped");
                }}
              >
                Equip loadout {kit}
              </button>
              <button
                className="link"
                onClick={() => {
                  if (confirm !== "clear") {
                    ask("clear");
                    return;
                  }
                  update((s) => {
                    delete s.loadouts?.[id]?.[kit];
                  });
                  ask("");
                  tell("Loadout cleared");
                }}
              >
                {confirm === "clear" ? "Confirm removal" : "Clear loadout"}
              </button>
            </>
          )}
        </>
      )}
    </dialog>
  );
}
