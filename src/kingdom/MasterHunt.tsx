import { useState } from "react";
import { Crosshair } from "lucide-react";
import { Face, EquipmentArt } from "../ui";
import {
  names,
  weaponFor,
  weaponNames,
  weaponSlot,
  treasureNames,
  stats,
} from "../game";
import { remaining, castings, nextJewel } from "../gems";
import { inscriptions } from "./treasure";
import {
  huntMarks,
  huntTrade,
  markForecast,
  planCommission,
  type Commission,
} from "./commission";
import { attackPoints, replaySite, type World } from "./world";
import { keepTier } from "./town";
import type { Gear } from "../game";
import "./masterHunt.css";
export function CommissionPrize({
  item,
  order,
}: {
  item: Gear;
  order: Commission;
}) {
  const forKnight = order.kind === "weapon";
  return (
    <section className="commissionPrize" aria-label="Focused hunt reward">
      {forKnight ? (
        <EquipmentArt slot={weaponSlot} weapon={item.weapon} />
      ) : (
        <img alt="" src={"/hoard/" + item.jewel + ".webp"} />
      )}
      <div>
        <small>Focused hunt</small>
        <h2>
          {forKnight ? inscriptions[order.mark][0] : castings[item.jewel!].name}
        </h2>
        <span>
          {forKnight
            ? weaponNames[item.weapon!] +
              " for " +
              names[order.knight] +
              " · " +
              item.inscription!.value +
              "% " +
              inscriptions[order.mark][3]
            : "Perfect cuts · Both bonuses rolled at maximum"}
        </span>
      </div>
    </section>
  );
}

export function MasterHunt({
  w,
  at,
  hall,
  apply,
}: {
  w: World;
  at: number;
  hall: number;
  apply: (next: World) => void;
}) {
  const [open, expand] = useState(false);
  const [focus, choose] = useState<number>();
  const [index, etch] = useState(0);
  const [jewel, cut] = useState(false);
  const s = w.sides[0].save,
    marks = huntMarks[hall],
    mark = marks[index],
    due = remaining(s) === 1,
    key = nextJewel(s);
  const [name, low, high, effect] = inscriptions[mark];
  const id = focus ?? s.team[0],
    weapon = weaponFor(id);
  const ap = attackPoints(w);
  const enough = ap >= 2;
  const trade = huntTrade(s, hall, ap);
  const delayed = [
    trade.jewel && castings[trade.jewel].name,
    trade.treasure && treasureNames[trade.treasure],
  ]
    .filter(Boolean)
    .join(" and ");
  const advice = open ? planCommission(s, hall, ap) : undefined;
  const forecast = open && !jewel ? markForecast(s, id, mark) : undefined;
  const order: Commission =
    jewel && due ? { kind: "jewel" } : { kind: "weapon", knight: id, mark };
  function start() {
    const next = structuredClone(w);
    if (replaySite(next, at, 0, order)) apply(next);
  }
  return (
    <details
      className="masterHunt"
      onToggle={(e) => expand(e.currentTarget.open)}
    >
      <summary>
        <Crosshair size={15} />
        Focused hunt · 2 AP
      </summary>
      {open && (
        <>
          {advice?.kind === "weapon" && (
            <button
              className="huntAdvice"
              onClick={() => {
                cut(false);
                choose(advice.knight);
                etch(marks.indexOf(advice.mark));
              }}
            >
              Preview for {names[advice.knight]} · Empty weapon slot ·{" "}
              {inscriptions[advice.mark][0]}
            </button>
          )}
          <div className="cutSelection">
            <button aria-pressed={!jewel} onClick={() => cut(false)}>
              Weapon
            </button>
            <button
              aria-pressed={jewel}
              disabled={!due}
              onClick={() => cut(true)}
            >
              {due ? "Perfect cuts" : "Jewel in " + remaining(s) + " wins"}
            </button>
          </div>
          {order.kind === "jewel" ? (
            <>
              <div className="huntStamp">
                <img alt="" src={"/hoard/" + key + ".webp"} />
                <b>{castings[key].name}</b>
              </div>
              <p>
                {stats[castings[key].main]} main stat · Both cuts roll at
                maximum. Their types are still random. Keep the ordinary gear
                drop too.
              </p>
            </>
          ) : (
            <>
              <div className="huntPortraits">
                {[...new Set([...s.team, ...s.roster])]
                  .filter((i) => weaponFor(i))
                  .map((i) => (
                    <button
                      key={i}
                      title={names[i]}
                      aria-label={"Arm " + names[i]}
                      aria-pressed={i === id}
                      onClick={() => choose(i)}
                    >
                      <Face id={i} />
                    </button>
                  ))}
              </div>
              <div className="huntStamp">
                <EquipmentArt slot={weaponSlot} weapon={weapon} />
                <b>
                  {names[id]} · {weapon && weaponNames[weapon]}
                </b>
              </div>
              <div className="cutSelection">
                {marks.map((m, i) => (
                  <button
                    key={m}
                    aria-pressed={index === i}
                    onClick={() => etch(i)}
                  >
                    {inscriptions[m][0]}
                  </button>
                ))}
              </div>
              <p>
                <strong>{name}</strong> · {low}–{high}% {effect}.
              </p>
              {forecast && (
                <div className="markForecast" role="status">
                  <b>
                    {forecast.current
                      ? "Equipped " + forecast.current + "%"
                      : "New effect"}{" "}
                    →{" "}
                    {forecast.low === forecast.high
                      ? forecast.high
                      : forecast.low + "–" + forecast.high}
                    %
                  </b>
                  {forecast.current > 0 && (
                    <span>
                      {forecast.chance
                        ? forecast.chance + "% chance to improve"
                        : "No improvement possible"}{" "}
                      · Only the strongest copy counts.
                    </span>
                  )}
                  {forecast.lost && (
                    <span className="huntLoss">
                      Replacing this weapon reduces{" "}
                      {inscriptions[forecast.lost.key][0]} from{" "}
                      {forecast.lost.value}% to {forecast.lost.after}%.
                    </span>
                  )}
                </div>
              )}
              <p>Replaces the random gear drop. Stars and rarity still vary.</p>
            </>
          )}
          {delayed && (
            <p className="huntLoss">
              Win {ap} ordinary hunts here today to guarantee {delayed}.
              Focusing gives up one attempt.
            </p>
          )}
          <p>One attempt costs 2 AP, even on defeat.</p>
          <button className="huntAgain" disabled={!enough} onClick={start}>
            {enough
              ? "Hunt · 2 AP · 0 MP"
              : keepTier(w.sides[0]) >= 2
                ? "Need 2 AP"
                : "Requires keep II"}
          </button>
        </>
      )}
    </details>
  );
}
