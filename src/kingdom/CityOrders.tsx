import { useState } from "react";
import {
  Anvil,
  Castle,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Coins,
  Cross,
  Eye,
  GraduationCap,
  Hammer,
  Milestone,
  Landmark,
  MapPin,
  Plus,
  Shield,
  Sparkles,
  Swords,
  Telescope,
  TreePine,
  Mountain,
} from "lucide-react";
import { DistrictChoice } from "./DistrictChoice";
import { academyId } from "./academy";
import { repairHint } from "./capitalRepairs";
import { capitalPlots, keepPlot } from "./capital";
import { cityOrder, type CityPlan, type PlanChange } from "./cityPlan";
import {
  build,
  guildCrews,
  hireBuilders,
  laborCost,
  type World,
} from "./world";
import { buildingBenefit, canBuild, keepId, tiers, tierNames } from "./town";
import { WorkshopBook, WorkshopButton } from "./Workshop";
import "./cityOrders.css";

type Planning = { w: World; plan: CityPlan; change: PlanChange };
const icons = [
  Landmark,
  Sparkles,
  Swords,
  Anvil,
  GraduationCap,
  Cross,
  Shield,
  Telescope,
  Milestone,
  Castle,
];

export function CityPins({ w, plan, change }: Planning) {
  if (plan.close) return null;
  return (
    <>
      {[...capitalPlots(w), keepPlot(w)].map((lot) => {
        const title = lot.id === keepId ? tierNames[lot.level] : lot.name;
        const Icon = icons[lot.id];
        const state = lot.repair
          ? "repair"
          : lot.active
            ? "work"
            : canBuild(w.sides[0], lot.id)
              ? "ready"
              : lot.complete
                ? "built"
                : "vacant";
        return (
          <button
            key={lot.id}
            type="button"
            className="cityPin"
            data-city-lot={lot.id}
            data-status={state}
            aria-label={"Inspect plot · " + title}
            aria-pressed={lot.id === plan.id}
            title={lot.repair ? title + " · " + repairHint(lot.repair) : title}
            onClick={() => change({ id: lot.id, close: true })}
          >
            <Icon size={15} />
            <span>{title}</span>
            {lot.repair ? (
              <b>⚒ {lot.repair}d</b>
            ) : lot.active ? (
              <b>{lot.days}d</b>
            ) : state === "ready" ? (
              <Plus size={12} />
            ) : lot.complete ? (
              <Check size={12} />
            ) : null}
          </button>
        );
      })}
    </>
  );
}

export function BuilderGuild({ w }: { w: World }) {
  const crews = guildCrews(w, 0);
  if (!crews) return null;
  return (
    <section className="builderGuild" aria-label="Builders’ guild">
      <div>
        <Hammer size={15} />
        <strong>
          {crews.left} {crews.left === 1 ? "crew" : "crews"} available
        </strong>
        <span>Renew day {crews.refresh}</span>
      </div>
      <div>
        <span data-live={crews.timber}>
          <TreePine size={14} /> Sawmill {crews.timber ? "✓" : "–"}
        </span>
        <span data-live={crews.stone}>
          <Mountain size={14} /> Quarry {crews.stone ? "✓" : "–"}
        </span>
      </div>
      <p>
        {crews.total === 2
          ? "Both roads open · Two rush orders per week."
          : crews.used >= 2
            ? "Both crews have worked this week."
            : "Link both sites to the capital for a second rush order."}{" "}
        Tier III unlocks daily hiring.
      </p>
    </section>
  );
}

export function CityOrders({
  w,
  plan,
  change,
  edit,
  locate,
}: Planning & {
  edit: (fn: (next: World) => void) => void;
  locate: (id: number) => void;
}) {
  const lord = w.sides[0],
    { id } = plan;
  const { lot, name, label, reason, missing, benefit, extra, allowed } =
    cityOrder(w, id);
  const keep = id === keepId,
    work = lord.work,
    cost = laborCost(w, 0);
  const [room, open] = useState<{ id: number; tier: number }>();
  function construct(plot: number) {
    if (!canBuild(lord, plot)) return;
    open(undefined);
    change({ id: plot, close: true });
    edit((next) => build(next, 0, plot));
  }
  function cycle(delta: number) {
    change({
      id: (id + delta + icons.length) % icons.length,
      close: plan.close,
    });
  }
  const future = lot.available && !lot.active;
  const preview = !!plan.preview && future;
  return (
    <section className="cityOrders" aria-label="Capital construction">
      <div className="cityPaging">
        <button aria-label="Previous plot" onClick={() => cycle(-1)}>
          <ChevronLeft size={17} />
        </button>
        <div>
          <small>
            {keep ? "Capital" : "Plot " + (id + 1) + " of 9"} · {label}
          </small>
          <h2>{name}</h2>
        </div>
        <button aria-label="Next plot" onClick={() => cycle(1)}>
          <ChevronRight size={17} />
        </button>
      </div>
      {!keep ? (
        <WorkshopButton
          plot={lot}
          preview={preview}
          inspect={(id, tier) => open({ id, tier })}
        />
      ) : (
        <div className="cityTiers" aria-label="Keep tiers">
          {tierNames.slice(1).map((s, i) => (
            <span key={i} data-built={i < lot.level}>
              {i < lot.level ? <Check size={14} /> : tiers[i + 1]} {s}
            </span>
          ))}
        </div>
      )}
      {room && (
        <WorkshopBook
          initial={room}
          w={w}
          close={() => open(undefined)}
          construct={construct}
        />
      )}
      <div className="cityBenefits">
        {!!lot.repair && (
          <span className="siegeStatus">{repairHint(lot.repair)}</span>
        )}
        {!keep && lot.complete && lot.available && (
          <span>
            Tier {tiers[lot.level]} · {buildingBenefit(id, lot.level)}
          </span>
        )}
        <strong>
          {keep
            ? lot.level < 3
              ? lot.name
              : "Stone citadel"
            : "Tier " + tiers[lot.target]}{" "}
          · {benefit}
        </strong>
        {extra && <strong>{extra}</strong>}
      </div>
      {id === academyId && !lot.active && (
        <DistrictChoice
          w={w}
          edit={edit}
          compact
          onBuild={() => change({ id, close: true })}
        />
      )}
      {!keep && (lot.active || (!work && allowed)) && <BuilderGuild w={w} />}
      {lot.active && work ? (
        <div className="cityWork" role="status">
          <b>
            <Hammer size={16} /> {lot.days} {lot.days === 1 ? "day" : "days"}{" "}
            left · Ready day {work.ready}
          </b>
          <progress
            value={lot.progress}
            max={1}
            aria-label="Construction progress"
          />
          {cost > 0 && (
            <button
              className="secondary"
              disabled={lord.save.gold < cost}
              onClick={() => edit((next) => hireBuilders(next, 0))}
            >
              Finish tomorrow · {cost} gold
            </button>
          )}
        </div>
      ) : (
        <>
          {future && (
            <div className="cityPrice">
              <span data-short={lot.gold > lord.save.gold}>
                <Coins size={15} />
                {lot.gold} gold
              </span>
              <span data-short={lot.wood > lord.wood}>
                <TreePine size={15} />
                {lot.wood} wood
              </span>
              <span data-short={lot.stone > lord.stone}>
                <Mountain size={15} />
                {lot.stone} stone
              </span>
            </div>
          )}
          {reason && <div className="cityReason">{reason}</div>}
          {missing.map(({ resource, source, site, amount }) => (
            <div key={resource} className="cityNeed">
              Need {amount} {resource}
              {source === undefined ? (
                <span>Scout for a {site.toLowerCase()}</span>
              ) : (
                <button className="link" onClick={() => locate(source)}>
                  <MapPin size={13} />
                  {site}
                </button>
              )}
            </div>
          ))}
          {future && (
            <>
              <button
                className="secondary"
                aria-pressed={preview}
                onClick={() =>
                  change({ ...plan, close: true, preview: !preview })
                }
              >
                <Eye size={16} />
                {preview ? "Hide preview" : "Preview in 3D"}
              </button>
              <button
                className="primary"
                disabled={!allowed}
                onClick={() => construct(id)}
              >
                <Hammer size={16} />
                {lot.complete ? "Upgrade" : "Build"} {lot.name} · {lot.time}d
              </button>
              {allowed && (
                <div className="cityEta">
                  <Clock3 size={14} /> Ready day {w.day + lot.time}
                </div>
              )}
            </>
          )}
        </>
      )}
      {work && !lot.active && (
        <button
          className="cityBusy"
          onClick={() => change({ id: work.id, close: true })}
        >
          <Hammer size={15} />
          {cityOrder(w, work.id).lot.name} · {work.ready - w.day}d left{" "}
          <ChevronRight size={14} />
        </button>
      )}
      {!keep && !lot.active && !lot.available && lot.level < 3 && (
        <button
          className="secondary"
          onClick={() => change({ id: keepId, close: true })}
        >
          <Castle size={16} />
          Inspect keep
        </button>
      )}
    </section>
  );
}
