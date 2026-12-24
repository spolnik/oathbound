import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { Anvil, ChevronRight, X } from "lucide-react";
import { Face, EquipmentArt } from "../ui";
import {
  names,
  sets,
  slots,
  weaponFor,
  weaponNames,
  weaponSlot,
} from "../game";
import { setText } from "../forge";
import { scenes } from "./banners";
import { allowsRally } from "./rally";
import { tiers } from "./town";
import { armies } from "./armies";
import { quartermaster, rearmOffer, rearm, type RearmOffer } from "./rearm";
import type { World } from "./world";
import "./outfit.css";
import "./rearm.css";

type Props = {
  w: World;
  company: number;
  edit: (fn: (draft: World) => void) => void;
};
// The smith supplies six armour slots and a weapon. Jewellery is separate.
function loadout(w: World, company: number) {
  const p = w.sides[0];
  const team = armies(p).find((a) => a.id === company)?.team ?? [];
  const worn = p.save.gear.filter(
    (g) => g.owner !== null && team.includes(g.owner) && g.slot <= weaponSlot,
  );
  return { filled: worn.length, capacity: team.length * (weaponSlot + 1) };
}

export function RearmPanel({ w, company, edit }: Props) {
  const [open, show] = useState(false);
  const p = w.sides[0],
    r = quartermaster(p, company);
  if (!r?.lost || w.day > r.lost.day + 2) return null;
  const { filled, capacity } = loadout(w, company);
  if (r.lost.rearmed)
    return (
      <div className="rallied" role="status">
        <Anvil size={19} />
        <span>
          <b>Company {tiers[company + 1]} rearmed</b>
          {r.lost.rearmed.count}{" "}
          {r.lost.rearmed.count === 1 ? "piece" : "pieces"} fitted ·{" "}
          {r.lost.rearmed.gold.toLocaleString("en")} gold spent
          <br />
          Armor &amp; weapons · {filled}/{capacity} equipped
        </span>
      </div>
    );
  const full = rearmOffer(w, 0, company, 4);
  if (!full) return null;
  const light = rearmOffer(w, 0, company, 2);
  const label = "Rearm Company " + tiers[company + 1];
  return (
    <>
      <button className="rearmOpen" onClick={() => show(true)}>
        <Anvil size={21} />
        <span>
          <b>{label}</b>
          <small>
            Armor &amp; weapons · {filled}/{capacity} equipped
            <br />
            Faction forge · Through day {full.until}
          </small>
        </span>
        <ChevronRight size={17} />
      </button>
      {open &&
        createPortal(
          <RearmDialog
            w={w}
            edit={edit}
            light={light}
            full={full}
            label={label}
            close={() => show(false)}
          />,
          document.body,
        )}
    </>
  );
}
function RearmDialog({
  w,
  edit,
  light,
  full,
  label,
  close,
}: Omit<Props, "company"> & {
  light?: RearmOffer;
  full: RearmOffer;
  label: string;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  const single = rearmOffer(w, 0, full.company, 1);
  const [size, choose] = useState(light ? 2 : 4);
  const [barter, sell] = useState(false);
  const cash = (size === 1 ? single : size === 2 ? light : full) ?? full;
  const trade = rearmOffer(w, 0, cash.company, cash.minimum, true)!;
  const offer = barter ? trade : cash;
  const { save } = w.sides[0];
  const { filled, capacity } = loadout(w, offer.company);
  const after = filled + offer.orders.length;
  const at = offer.at;
  const left = save.gold - offer.gold;
  const ore = (save.ore ?? 0) + offer.bought - offer.ore - offer.sold;
  const wearers = [...new Set(offer.orders.map((o) => o.id))];
  const smiths = [...new Set(offer.orders.map((o) => o.set))];
  const fmt = (n: number) => n.toLocaleString("en");
  return (
    <dialog
      ref={ref}
      className="outfitPanel rearmDialog"
      aria-label={label}
      onCancel={close}
    >
      <header
        style={{
          backgroundImage:
            "linear-gradient(90deg,#090f19fa,#151d2780),url(/" +
            scenes[offer.house] +
            ".webp)",
        }}
      >
        <div>
          <small>
            {w.map[at].name} · Through day {offer.until}
          </small>
          <h2>{label}</h2>
        </div>
        <button onClick={close} aria-label="Close rearmament">
          <X />
        </button>
      </header>
      <div className="rearmBody">
        <p>
          One order per retreat · Rare ★★★ gear.
          {allowsRally(w) && " Separate from the weekly rally."}
        </p>
        <div className="orderSizes">
          {[single, light, full].map((o, i) => (
            <button
              key={i}
              aria-pressed={o === cash}
              disabled={!o}
              onClick={() => {
                if (o) choose(o.minimum);
                sell(false);
              }}
            >
              <b>{["One", "Two", "Four"][i]} per knight</b>
              <span>{o ? fmt(o.gold) + " gold" : "Already equipped"}</span>
            </button>
          ))}
        </div>
        <div className="refitPreview" role="status">
          <div>
            <b>Armor &amp; weapons</b>
            <span>
              {filled} → <strong>{after}</strong> / {capacity} equipped
            </span>
          </div>
          <div className="refitSlots" aria-hidden="true">
            {Array.from({ length: capacity }, (_, i) => (
              <i
                key={i}
                className={i < filled ? "worn" : i < after ? "added" : ""}
              />
            ))}
          </div>
          <span>
            Weapons and chestplates first · {capacity - after} slots still empty
          </span>
        </div>
        <div className="supplyRows">
          {wearers.map((id) => {
            const weapon = weaponFor(id);
            const items = offer.orders.filter((o) => o.id === id);
            return (
              <div key={id}>
                <Face id={id} save={save} />
                <div>
                  <b>{names[id]}</b>
                  <span>
                    {items
                      .map((o) =>
                        o.slot === weaponSlot && weapon
                          ? weaponNames[weapon]
                          : slots[o.slot],
                      )
                      .join(" · ")}
                  </span>
                </div>
                <div>
                  {items.map(({ slot, set }) => (
                    <span
                      className="smithPart"
                      key={slot}
                      title={sets[set] + " · " + slots[slot]}
                    >
                      <EquipmentArt slot={slot} weapon={weapon} />
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        <div className="supplySets">
          {smiths.map((set) => (
            <span key={set}>
              <b>{sets[set]} · Pair bonus</b>{" "}
              {cash.minimum === 1 ? "Add a second piece to unlock · " : ""}
              {setText(set)}
            </span>
          ))}
        </div>
        <div className="supplyCost">
          <div>
            <span>
              Forge {offer.orders.length}{" "}
              {offer.orders.length === 1 ? "piece" : "pieces"}
            </span>
            <strong>
              {fmt(offer.gold - offer.market)} gold · {offer.ore} ore
            </strong>
          </div>
          {offer.bought > 0 && (
            <div>
              <span>Buy {offer.bought} ore at market</span>
              <strong>{fmt(offer.market)} gold</strong>
            </div>
          )}
          {trade.sold > 0 && (
            <label className="oreTrade">
              <input
                type="checkbox"
                checked={barter}
                onChange={(e) => sell(e.currentTarget.checked)}
              />
              <span>Sell {trade.sold} surplus ore</span>
              <strong>+{fmt(-trade.market)} gold</strong>
            </label>
          )}
          <div>
            <span>In store</span>
            <strong>
              {fmt(save.gold)} gold · {save.ore ?? 0} ore
            </strong>
          </div>
        </div>
      </div>
      <footer>
        <span>
          {left < 0
            ? "Short " + fmt(-left) + " gold"
            : "After purchase · " + fmt(left) + " gold · " + ore + " ore"}
        </span>
        <button
          className="primary"
          disabled={left < 0}
          onClick={() => {
            edit((next) => rearm(next, 0, offer));
            close();
          }}
        >
          Forge & equip · {fmt(offer.gold)} gold
        </button>
      </footer>
    </dialog>
  );
}
