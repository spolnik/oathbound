import { GearSelect } from "./GearSelect";
import { RuneBench } from "./RuneBench";
import { Finishing, finishLabel } from "./Finishing";
import { Reforge, AffixPanel } from "./AffixPanel";
import { HeirloomGallery } from "./HeirloomGallery";
import { useEffect, useRef, useState } from "react";
import { Goldsmith, Cutter } from "./Goldsmith";
import { Hoard } from "./Hoard";
import { ForgeCatalog } from "./ForgeCatalog";
import { Anvil, ShieldCheck, X } from "lucide-react";
import {
  names,
  weaponOf,
  weaponSlot,
  weaponFor,
  weaponNames,
  canEquip,
  gearName,
  family,
  stats,
  type Save,
  type Gear,
} from "./game";
import {
  dismantle,
  reroll,
  storeKit,
  wearKit,
  oreValue,
  protectedItem,
} from "./forge";
import { Item, type Update } from "./ui";

type Props = {
  kingdom?: boolean;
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
  kingdom,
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
  const [kit, setKit] = useState("A");
  const [tab, switchPage] = useState<
    | "catalog"
    | "hoard"
    | "relics"
    | "goldsmith"
    | "rework"
    | "heirlooms"
    | "runes"
  >("catalog");
  const [pairSet, planPair] = useState<number>();
  const rework = tab === "rework";
  const [confirm, ask] = useState(""),
    [notice, tell] = useState("");
  const [finish, finishing] = useState(false);
  const [key, pick] = useState(item?.id);
  const g =
    save.gear.find((t) => t.id === key) ??
    (key === undefined ? save.gear[0] : undefined);
  const ore = save.ore ?? 0;
  const kitIds = save.loadouts?.[id]?.[kit] ?? [];
  const stored = save.gear.filter((g) => kitIds.includes(g.id));
  const mismatch = stored.find((g) => !canEquip(g, id));
  const blocked = stored.find((g) => g.owner !== null && g.owner !== id);
  const worn = save.gear.filter((g) => g.owner === id);
  return (
    <dialog
      ref={ref}
      aria-label={page}
      className={
        "workshop" +
        (page === "Forge" && !rework
          ? " catalog"
          : rework && g?.affixes
            ? " reforgeDialog"
            : "")
      }
      onCancel={close}
    >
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
          <div className="kitBar">
            <button
              aria-pressed={tab === "catalog"}
              onClick={() => {
                planPair(undefined);
                switchPage("catalog");
                ask("");
                tell("");
              }}
            >
              Equipment catalog
            </button>
            <button
              aria-pressed={tab === "hoard"}
              onClick={() => {
                switchPage("hoard");
                ask("");
                tell("");
              }}
            >
              Ashwing’s hoard
            </button>
            <button
              aria-pressed={tab === "relics"}
              onClick={() => {
                switchPage("relics");
                ask("");
                tell("");
              }}
            >
              Dungeon relics
            </button>
            <button
              aria-pressed={tab === "heirlooms"}
              onClick={() => {
                switchPage("heirlooms");
                ask("");
                tell("");
              }}
            >
              Heirlooms
            </button>
            <button
              aria-pressed={tab === "goldsmith"}
              onClick={() => {
                switchPage("goldsmith");
                ask("");
                tell("");
              }}
            >
              Goldsmith
            </button>
            <button
              aria-pressed={rework}
              disabled={!save.gear.length}
              onClick={() => {
                switchPage("rework");
                ref.current?.scrollTo(0, 0);
                ask("");
                tell("");
              }}
            >
              Rework & dismantle
            </button>
            <button
              className="runeTab"
              aria-pressed={tab === "runes"}
              onClick={() => {
                switchPage("runes");
                ask("");
                tell("");
                ref.current?.scrollTo(0, 0);
              }}
            >
              Runes
            </button>
          </div>
          {tab === "runes" ? (
            <RuneBench {...{ save, update, id, kingdom }} />
          ) : tab === "heirlooms" ? (
            <HeirloomGallery save={save} initial={item} />
          ) : tab === "goldsmith" ? (
            <Goldsmith save={save} update={update} />
          ) : tab === "hoard" || tab === "relics" ? (
            <Hoard
              key={tab}
              save={save}
              update={update}
              dungeon={tab === "relics"}
              onPair={(set) => {
                planPair(set);
                switchPage("catalog");
                ref.current?.scrollTo(0, 0);
              }}
            />
          ) : !rework ? (
            <ForgeCatalog
              {...{ save, update, id, item, pairSet }}
              made={(made) => {
                select(made.id);
                pick(made.id);
                ask("");
              }}
            />
          ) : (
            <>
              <h3>Rework an item</h3>
              <GearSelect
                label="Workshop item"
                value={g?.id ?? ""}
                placeholder={g ? undefined : "Select gear"}
                pick={(id) => {
                  ask("");
                  tell("");
                  pick(id);
                }}
                entries={save.gear.map((t, i) => ({
                  gear: t,
                  key: t.id,
                  label: [
                    "#" + (save.gear.length - i),
                    finishLabel(t),
                    family(t) + " " + gearName(t) + " +" + t.plus,
                    t.owner === null ? "Spare" : names[t.owner],
                  ]
                    .filter(Boolean)
                    .join(" · "),
                }))}
              />
              {g && (
                <>
                  {!g.affixes && <Item g={g} />}
                  {g.affixes && !g.corruption && (
                    <div className="forgeOrders">
                      <button
                        aria-pressed={!finish}
                        onClick={() => {
                          ask("");
                          tell("");
                          finishing(false);
                        }}
                      >
                        Affixes
                      </button>
                      <button
                        aria-pressed={finish}
                        onClick={() => {
                          ask("");
                          tell("");
                          finishing(true);
                        }}
                      >
                        Polish, fuse & corrupt
                      </button>
                    </div>
                  )}
                  {g.affixes && (finish || g.corruption) ? (
                    <div className="finishingGrid">
                      <AffixPanel g={g} />
                      <Finishing
                        key={g.id + confirm}
                        {...{ g, save, update }}
                      />
                    </div>
                  ) : g.affixes ? (
                    <Reforge
                      key={g.id + confirm}
                      {...{ save, update, g }}
                      notice={tell}
                      reset={() => ask("")}
                    />
                  ) : g.jewel ? (
                    <Cutter
                      key={g.id}
                      {...{ save, update, g }}
                      onCut={() => ask("")}
                    />
                  ) : (
                    <>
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
                            disabled={g.locked || ore < 4 || save.gold < 100}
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
                    </>
                  )}
                  {protectedItem(save, g) ? (
                    <p>
                      Locked items, equipped items and saved loadouts are
                      protected from dismantling and sale.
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
                            family(g) +
                            " " +
                            gearName(g) +
                            " · +" +
                            oreValue(g) +
                            " ore",
                        );
                      }}
                    >
                      {confirm === g.id
                        ? g.rune
                          ? "Destroy item and rune"
                          : "Confirm dismantle"
                        : "Dismantle"}{" "}
                      · +{oreValue(g)} ore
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
          {stored.some((g) => g.slot === weaponSlot && !weaponOf(g)) && (
            <p>
              Restoring this loadout permanently sets the unbound weapon’s type
              to {weaponNames[weaponFor(id)!]}.
            </p>
          )}
          {mismatch ? (
            <p>
              {names[id]} cannot wield this {gearName(mismatch)}. Save a
              compatible loadout to replace this one.
            </p>
          ) : (
            blocked && (
              <p>
                Unequip {gearName(blocked)} from {names[blocked.owner!]} before
                restoring.
              </p>
            )
          )}
          {stored.length > 0 && (
            <>
              <button
                className="secondary"
                disabled={!!blocked || !!mismatch}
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
