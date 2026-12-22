import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Castle,
  ChevronRight,
  Landmark,
  Hammer,
  Warehouse,
  LockKeyhole,
  Shield,
  Swords,
  X,
} from "lucide-react";
import { backdrop } from "./wardStyle";
import type { World, navigation } from "./world";
import { campaignFor } from "./counterclaim";
import { dedications, type Sight } from "./valleySites";

export function ValleyGuide({
  w,
  nav,
  places,
  locate,
  close,
}: {
  w: World;
  nav: ReturnType<typeof navigation>;
  places: Map<number, Sight>;
  locate: (id: number) => void;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  const categories = [
    "Landmarks",
    "Adventures",
    "Hunts",
    "Estates",
    "All sites",
  ];
  const [tab, set] = useState(0);
  const known = Array.from(places.values()).sort(
    (a, b) => Number(!!b.urgent) - Number(!!a.urgent) || a.id - b.id,
  );
  const lists = [
    known.filter((s) => s.chapter || s.urgent),
    known.filter((s) => s.venue !== undefined),
    known.filter((s) => s.hunt),
    known.filter((s) => s.estate && s.estate.supply !== "foreign"),
    known,
  ];
  const active = lists[tab].length ? tab : lists.length - 1;
  return (
    <dialog
      className="travelGuide"
      aria-label="Travel guide"
      ref={ref}
      onCancel={close}
    >
      <header
        style={{
          backgroundImage:
            "linear-gradient(90deg,#09121cf5,#10182735),url(/atlas/" +
            backdrop(w.chapter) +
            ".webp)",
        }}
      >
        <div>
          <small>
            {campaignFor(w).homeland} · Day {w.day}
          </small>
          <h2>Travel guide</h2>
        </div>
        <button aria-label="Close travel guide" onClick={close}>
          <X size={19} />
        </button>
      </header>
      <div className="guideFilters" role="group" aria-label="Filter sites">
        {categories.map(
          (name, i) =>
            lists[i].length > 0 && (
              <button
                key={i}
                aria-pressed={i === active}
                onClick={() => set(i)}
              >
                {name} <small>{lists[i].length}</small>
              </button>
            ),
        )}
      </div>
      <section key={active}>
        {lists[active].map((s) => {
          const name = active === 3 ? s.name : (s.venueTitle ?? s.title);
          const Icon =
            active === 3
              ? s.estate?.stage === "ruins" || s.estate?.stage === "framing"
                ? Hammer
                : Warehouse
              : s.venue === 0
                ? Castle
                : s.hunt || s.venue === 1
                  ? Swords
                  : s.venue !== undefined
                    ? BookOpen
                    : Landmark;
          const detail = [
            ...new Set(
              [s.title, s.name, s.record, ...s.notes].filter(
                (n) => n && n !== name,
              ),
            ),
          ];
          return (
            <button
              key={s.id}
              data-place-id={s.id}
              data-urgent={s.urgent}
              aria-label={"Show " + name}
              onClick={() => locate(s.id)}
            >
              <Icon size={20} />
              <span>
                <strong>{name}</strong>
                {nav.areas.has(s.id) && <Shield size={12} />}
                <small>{detail.join(" · ")}</small>
                {active === 3 && s.town && s.estate?.stage === "restored" && (
                  <small>{dedications[w.chapter]}</small>
                )}
                {s.sealed ? (
                  <small>
                    <LockKeyhole size={12} /> {s.sealed}
                  </small>
                ) : (
                  s.id === w.sides[0].position && <small>Here now</small>
                )}
              </span>
              <ChevronRight size={15} />
            </button>
          );
        })}
      </section>
      <footer>
        {active === 3
          ? "Road access controls deliveries. Repairs finish automatically."
          : "Select a site to see its route and movement cost."}
      </footer>
    </dialog>
  );
}
