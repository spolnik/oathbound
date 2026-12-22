import { Flag, Heart, Shield, Swords, X } from "lucide-react";
import { useState } from "react";
import type { Frame } from "./combat";
import { effects } from "./status";
import { Face } from "./ui";
import { names } from "./game";
import {
  inColumn,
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
          key={String(r.friendly)}
          title={
            names[r.leader] + " · " + effects[r.effect][0] + " for two turns"
          }
        >
          <Face id={r.leader} />
          <b>{names[r.leader]}</b>
          {r.relief ? <Heart size={13} /> : <Swords size={13} />}
          <span>
            {r.relief ? "Heal" : "Charge"} · <strong>{r.column + 1}</strong>
          </span>
          <small>R{r.arrival}</small>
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
  order,
  send,
  cancel,
}: {
  state: Frame;
  ids: number[];
  order: Riders;
  send: (s: Signal) => void;
  cancel: () => void;
}) {
  const board = state.vault!;
  const [relief, setRelief] = useState(order.relief);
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
        {lanes.map((column) => {
          const signal = { relief, column };
          const targets = inColumn(board, state.hp, signal, true);
          const open = openLane(board, column);
          const danger = state.riders?.some(
            (r) => !r.friendly && !r.relief && r.column === column,
          );
          const label =
            "Column " +
            (column + 1) +
            " · " +
            (!open
              ? "Blocked"
              : targets.map((i) => names[ids[i]]).join(", ") || "Empty");
          return (
            <button
              key={column}
              disabled={!open}
              data-threat={danger}
              title={label}
              aria-label={label}
              onClick={() => send(signal)}
            >
              <b>{column + 1}</b>
              {!open ? (
                <Shield size={15} />
              ) : (
                targets.map((i) => <Face key={i} id={ids[i]} />)
              )}
            </button>
          );
        })}
      </div>
      <small>
        Tap a unit or column · {relief ? "Restore" : "Deal"} {strength(order)}%
        max HP · {effects[order.effect][0]} for 2 turns · Free
      </small>
    </section>
  );
}
