import { useLayoutEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Hammer,
  LockKeyhole,
  Search,
  X,
  Check,
  Clock3,
} from "lucide-react";
import {
  buildingLevel,
  buildingPlan,
  buildings,
  canBuild,
  keepTier,
  tierNames,
  tiers,
} from "./town";
import type { World } from "./world";
import { regionalBenefit, type Plot } from "./capital";
import "./workshop.css";

const materials = ["", "Timber", "Reinforced", "Stone"];
// Each column of text follows one physical change visible in the cutaway.
const details = [
  [
    "A brass balance weighs the day’s taxes on the council table.",
    "Iron-bound chests hold the tolls from the outlying villages.",
    "The treasurer counts the week’s tribute under the eyes of the old kings.",
  ],
  [
    "Candlelight catches on the first shard of oathstone.",
    "Two smaller crystals have taken root beside the altar.",
    "Sunlight through the rose window lights the entire crystal choir.",
  ],
  [
    "Recruits keep a shield and a change of linen beside each bunk.",
    "The armourer fits the watch for plate under the new stone arches.",
    "The royal guard stands inspection on the scarlet carpet.",
  ],
  [
    "The smith draws a single bar of iron from the brick hearth.",
    "A new iron hood draws the smoke away from the heavy anvil.",
    "A geared hammer works the iron from twin furnaces.",
  ],
  [
    "Scouts pin the borders of the kingdom to a parchment map.",
    "A brass armillary sphere helps the navigators chart longer marches.",
    "Captains rehearse their sieges on a model of the capital.",
  ],
  [
    "Bundles of mountain herbs dry over rows of linen beds.",
    "The apothecary keeps tinctures sorted in the new oak drawers.",
    "Light from the high windows falls on the dispensary’s glass vessels.",
  ],
  [
    "A timber ballista covers the approach to the palisade.",
    "A stone parapet shelters the crew while they wind the winch.",
    "The great bolt thrower commands the valley from the vaulted gallery.",
  ],
  [
    "A brass spyglass and a brazier are all the night watch needs.",
    "The stone lookout supports a longer lens and a wider field of view.",
    "The royal observatory tracks movement across the distant passes.",
  ],
  [
    "The scouts’ horses rest in stalls bedded with fresh straw.",
    "The stablemaster hangs a new saddle beside the stone arches.",
    "The king’s chargers wear blue and gold beneath the vaulted roof.",
  ],
];

export function Interior({ id, tier }: { id: number; tier: number }) {
  const [unavailable, fail] = useState<number>();
  const fallback = tier === unavailable;
  return (
    <i className="workshopRoom" data-room={id} data-tier={tier}>
      <img
        key={tier}
        src={
          fallback
            ? "/atlas/ironhold.png"
            : "/atlas/workshops-" + tier + ".webp"
        }
        alt={
          fallback
            ? buildings[id][0] + " exterior"
            : materials[tier] + " " + buildings[id][0] + " interior"
        }
        onError={fallback ? undefined : () => fail(tier)}
        draggable={false}
        style={{
          left: -(id % 3) * 100 + "%",
          height: fallback ? "auto" : "300%",
          transform:
            "translateY(" + (-(Math.floor(id / 3) + 0.5) * 100) / 3 + "%)",
        }}
      />
    </i>
  );
}

export function WorkshopButton({
  plot,
  preview,
  inspect,
}: {
  plot: Plot;
  preview: boolean;
  inspect: (id: number, tier: number) => void;
}) {
  const planned = preview || !plot.complete || plot.active;
  const tier = planned ? plot.target : plot.level;
  return (
    <button
      type="button"
      className="workshopPeek"
      aria-label={"Inspect " + plot.name}
      aria-haspopup="dialog"
      onClick={() => inspect(plot.id, tier)}
    >
      <Interior id={plot.id} tier={tier} />
      <b>
        <Search size={14} />
        {planned ? "Plan" : "Inside"} · {tiers[tier]}
      </b>
    </button>
  );
}

export function WorkshopBook({
  w,
  initial,
  close,
  construct,
}: {
  w: World;
  initial: { id: number; tier: number };
  close: () => void;
  construct: (id: number) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [id, select] = useState(initial.id);
  const [tier, view] = useState(initial.tier);
  const lord = w.sides[0],
    level = buildingLevel(lord, id),
    work = lord.work,
    plan = buildingPlan(id, tier);
  const current = tier === level,
    future = tier > level,
    active = !work?.district && work?.id === id && tier === level + 1;
  const locked = tier > keepTier(lord);
  const next = tier === level + 1 && !locked;
  const actionable = next && canBuild(lord, id);
  const needs = [
    [plan.gold - lord.save.gold, "gold"],
    [plan.wood - lord.wood, "wood"],
    [plan.stone - lord.stone, "stone"],
  ] as const;
  const short = needs.filter(([n]) => n > 0).map(([n, k]) => n + " " + k);
  const status = current
    ? "In service"
    : !future
      ? "Previous tier"
      : active
        ? "Ready day " + work.ready
        : locked
          ? "Requires " + tierNames[tier]
          : !next
            ? "Build tier " + tiers[tier - 1] + " first"
            : work
              ? "Builders busy until day " + work.ready
              : short.length
                ? "Need " + short.join(" · ")
                : "Ready day " + (w.day + plan.time);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    // Close while the element is still attached so focus returns to its opener.
    return () => dialog.close();
  }, []);
  const move = (step: number) =>
    select((n) => (n + step + buildings.length) % buildings.length);
  return (
    <dialog
      className="workshopBook"
      aria-label="Castle workshops"
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          move(e.key === "ArrowLeft" ? -1 : 1);
        }
      }}
    >
      <header>
        <div>
          <small>
            Castle workshops · {id + 1} of {buildings.length}
          </small>
          <h2 aria-live="polite">{plan.name}</h2>
        </div>
        <button aria-label="Previous workshop" onClick={() => move(-1)}>
          <ChevronLeft />
        </button>
        <button aria-label="Next workshop" onClick={() => move(1)}>
          <ChevronRight />
        </button>
        <button aria-label="Close workshops" onClick={close}>
          <X />
        </button>
      </header>
      <div className="workshopBody">
        <figure>
          <Interior id={id} tier={tier} />
          <figcaption>{details[id][tier - 1]}</figcaption>
        </figure>
        <div className="workshopPlans">
          <div role="group" aria-label="Construction tiers">
            {[1, 2, 3].map((n) => {
              const benefit = regionalBenefit(w, id, n);
              const Icon =
                n === level
                  ? Check
                  : n > keepTier(lord)
                    ? LockKeyhole
                    : n === level + 1 && !work?.district && work?.id === id
                      ? Hammer
                      : undefined;
              return (
                <button
                  key={n}
                  aria-pressed={tier === n}
                  onClick={() => view(n)}
                >
                  <strong>{tiers[n]}</strong>
                  <div>
                    <b>
                      {materials[n]} {n === level && "· Built"}
                    </b>
                    <div>{buildingPlan(id, n).benefit}</div>
                    {benefit && (
                      <div className="regionalBenefit">{benefit}</div>
                    )}
                  </div>
                  {Icon && <Icon size={16} />}
                </button>
              );
            })}
          </div>
          <footer aria-live="polite">
            {future && !active && (
              <div>
                {plan.gold} gold · {plan.wood} wood · {plan.stone} stone ·{" "}
                {plan.time}d
              </div>
            )}
            <b data-ready={current || active || actionable}>
              {active || (next && future && !short.length) ? (
                <Clock3 size={15} />
              ) : null}
              {status}
            </b>
            {actionable && (
              <button className="primary" onClick={() => construct(id)}>
                <Hammer size={16} />
                {level ? "Upgrade" : "Build"} {plan.name} · {plan.time}d
              </button>
            )}
          </footer>
        </div>
      </div>
    </dialog>
  );
}
