import {
  type Gear,
  type Save,
  gearName,
  gearSlots,
  mainValue,
  ringSlots,
  stats,
  isJewel,
  sets,
} from "./game";
import { setText } from "./forge";
import type { Update } from "./ui";

export function RingPicker({
  save,
  who,
  value,
  onChange,
}: {
  save: Save;
  who: number;
  value: number;
  onChange: (slot: number) => void;
}) {
  return (
    <div className="ringChoice" role="group" aria-label="Choose a ring slot">
      {ringSlots.map((slot) => {
        const old = save.gear.find((g) => g.owner === who && g.slot === slot);
        return (
          <button
            key={slot}
            aria-pressed={slot === value}
            onClick={() => onChange(slot)}
          >
            <b>{gearSlots[slot]}</b>
            {old ? (
              <>
                <span>
                  {gearName(old)} +{old.plus}
                </span>
                <span>
                  {stats[old.main]} +{mainValue(old)}% ·{" "}
                  {old.jewel
                    ? old.subs
                        .map(
                          ([k, v]) => stats[k] + " +" + v + (k < 6 ? "%" : ""),
                        )
                        .join(" · ")
                    : old.roll + "% Burn"}
                </span>
              </>
            ) : (
              "Empty"
            )}
          </button>
        );
      })}
    </div>
  );
}

export function LockGear({ g, update }: { g: Gear; update: Update }) {
  return (
    <button
      className="secondary"
      aria-pressed={!!g.locked}
      onClick={() =>
        update((s) => {
          const t = s.gear.find((item) => item.id === g.id);
          if (t) t.locked = !t.locked;
        })
      }
    >
      {g.locked ? "Unlock" : "Lock"} item
    </button>
  );
}

export function lostPair(save: Save, who: number, g: Gear, old?: Gear) {
  if (!old || isJewel(old) || g.set === old.set) return;
  const n = save.gear.filter(
    (t) => t.owner === who && t.set === old.set,
  ).length;
  if (n % 2 === 0 && (old.set < 8 || n === 2))
    return "Lose " + sets[old.set] + " · " + setText(old.set);
}
