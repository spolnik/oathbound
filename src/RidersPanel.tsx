import { Flag, Heart, Shield, Swords, X } from "lucide-react";
import { useState } from "react";
import type { Frame } from "./combat";
import { effects } from "./status";
import { Face } from "./ui";
import { names } from "./game";
import {
  readLane,
  lanes,
  openLane,
  strength,
  type Riders,
  type Signal,
} from "./cavalry";
import "./riders.css";

export function RidersPanel({
  state,
  canSignal,
  toggle,
  active,
}: {
  state: Frame;
  canSignal: boolean;
  toggle: () => void;
  active: boolean;
}) {
  const ally = state.riders?.find((r) => r.friendly);
  return (
    <div className="riderPlans">
      {state.riders?.map((r) => (
        <span
          className={r.friendly ? "friendlyPlan" : "hostilePlan"}
          key={
            String(r.friendly) +
            ":" +
            r.leader +
            ":" +
            r.column +
            ":" +
            r.relief
          }
          data-revised={r.redirected || undefined}
          title={
            (r.redirected
              ? "Changed orders · "
              : r.locked
                ? "Signal locked · "
                : "") +
            names[r.leader] +
            " · " +
            effects[r.effect][0] +
            " for two turns"
          }
        >
          <Face id={r.leader} />
          <b>{names[r.leader]}</b>
          {r.relief ? <Heart size={13} /> : <Swords size={13} />}
          <span>
            {r.relief ? "Heal" : "Charge"} · <strong>{r.column + 1}</strong>
          </span>
          <small>R{r.arrival}</small>
          {r.redirected && <em aria-label="Changed orders">↻</em>}
        </span>
      ))}
      {ally && !ally.locked && canSignal && (
        <button aria-pressed={active} onClick={toggle}>
          <Flag size={14} />
          {active ? "Cancel" : "Signal"}
        </button>
      )}
    </div>
  );
}

export function RidersOrder({
  state,
  ids,
  max,
  order,
  send,
  cancel,
}: {
  state: Frame;
  ids: number[];
  max: number[];
  order: Riders;
  send: (s: Signal) => void;
  cancel: () => void;
}) {
  const board = state.vault!;
  const [relief, setRelief] = useState(order.relief);
  const columns = lanes.map((column) => {
    const report = readLane(board, state.hp, max, state.statuses, order, {
      column,
      relief,
    });
    const open = openLane(board, column);
    return { ...report, open, column };
  });
  const suggestion = columns
    .filter((c) => c.open && c.value > 0)
    .sort((a, b) => b.value - a.value)[0];
  return (
    <section className="commandHUD rideCommand" aria-label="Cavalry orders">
      <div className="signalHead">
        <strong>
          {names[order.leader]} · R{order.arrival}
        </strong>
        <button aria-pressed={!relief} onClick={() => setRelief(false)}>
          <Swords size={15} />
          Charge
        </button>
        <button aria-pressed={relief} onClick={() => setRelief(true)}>
          <Heart size={15} />
          Relief
        </button>
        <button aria-label="Cancel signal" onClick={cancel}>
          <X size={15} />
        </button>
      </div>
      <div className="signalColumns">
        {columns.map(({ column, targets, open, hits, critical, lethal }) => {
          const signal = { relief, column };
          const recommended = column === suggestion?.column;
          const forecast = relief
            ? hits
              ? hits + " wounded"
              : "Full health"
            : lethal
              ? lethal + " in lethal range"
              : "Charge";
          const occupants = targets.map((i) => names[ids[i]]).join(", ");
          const danger = state.riders?.some(
            (r) => !r.friendly && !r.relief && r.column === column,
          );
          const label =
            "Column " +
            (column + 1) +
            " · " +
            (!open
              ? "Blocked"
              : occupants
                ? occupants + " · " + forecast
                : "Empty") +
            (recommended ? " · Suggested" : "") +
            (danger ? " · Incoming charge" : "");
          return (
            <button
              key={column}
              disabled={!open}
              data-threat={danger}
              data-suggested={recommended || undefined}
              data-wounded={(relief && hits > 0) || undefined}
              title={label}
              aria-label={label}
              onClick={() => send(signal)}
            >
              <b>{column + 1}</b>
              {!open ? (
                <Shield size={15} />
              ) : (
                targets.length > 0 && (
                  <span className="riderTargets">
                    {targets.map((i) => (
                      <Face key={i} id={ids[i]} />
                    ))}
                    {targets.length > 1 && <em>×{targets.length}</em>}
                  </span>
                )
              )}
              {open && critical > 0 && (
                <Heart className="urgentRide" size={11} />
              )}
            </button>
          );
        })}
      </div>
      <small aria-live="polite">
        {suggestion ? (
          <strong>
            Column {suggestion.column + 1} ·{" "}
            {relief
              ? suggestion.hits + " wounded"
              : suggestion.lethal
                ? suggestion.lethal + " in lethal range"
                : suggestion.targets.length + " in path"}
          </strong>
        ) : relief ? (
          "No wounds in open columns"
        ) : (
          "No exposed targets"
        )}
        {" · "}
        {relief ? "Heal" : "Hit"} {strength(order)}% max HP ·{" "}
        {effects[order.effect][0]} for 2 turns
      </small>
    </section>
  );
}
