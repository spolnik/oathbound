import { mapCode } from "./epic";
import { protectedSite } from "./diplomacy";
import { useState } from "react";
import {
  Pickaxe,
  DoorOpen,
  Swords,
  Coins,
  Gem,
  ChevronLeft,
  Footprints,
  Dices,
} from "lucide-react";
import { type World, emerge } from "./world";
import { left } from "./armies";
import { passages, travelBelow, sentries, passageCost } from "./depths";
import { Face } from "../ui";
import { chapters } from "../game";
import "./depths.css";

export function MapSeed({
  seed,
  set,
  paste,
}: {
  seed: string;
  paste?: (s: string) => boolean;
  set: (s: string) => void;
}) {
  return (
    <section className="seedInput">
      <small>World map</small>
      <div>
        <input
          aria-label="Map seed"
          maxLength={26}
          onPaste={(e) => {
            if (paste?.(e.clipboardData.getData("text"))) e.preventDefault();
          }}
          placeholder="Enter a seed or paste a map code"
          value={seed}
          onChange={(e) => set(e.target.value)}
        />
        <button
          title="Generate map seed"
          onClick={() =>
            set(
              Math.floor(Math.random() * 0xfffffff)
                .toString(36)
                .toUpperCase(),
            )
          }
        >
          <Dices size={18} />
        </button>
        {seed && <button onClick={() => set("")}>Original</button>}
      </div>
    </section>
  );
}
export function SeedLabel({ w }: { w: World }) {
  const [copied, show] = useState(false);
  const code = mapCode(w);
  return code ? (
    <p>
      {w.epic ? "Map code" : "Map seed"} · {chapters[w.chapter]} ·{" "}
      <code style={{ overflowWrap: "anywhere" }}>{code}</code>{" "}
      <button
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(code);
            show(true);
          } catch {
            show(false);
          }
        }}
      >
        {copied ? "Copied" : w.epic ? "Copy map code" : "Copy seed"}
      </button>
    </p>
  ) : null;
}
export function Underkeep({
  w,
  apply,
}: {
  w: World;
  apply: (next: World) => void;
}) {
  const d = w.depths!,
    here = d.party!.node,
    list = passages(w),
    p = w.sides[0];
  const [inspect, select] = useState(here);
  const active = list[here],
    target = list[inspect],
    connected = active.links.includes(inspect);
  const fight = target.kind === "guard" && !d.cleared.includes(inspect);
  const short = left(p) < passageCost;
  function move() {
    const next = structuredClone(w);
    if (travelBelow(next, inspect)) apply(next);
  }
  function exit(retreat: boolean) {
    const next = structuredClone(w);
    if (emerge(next, retreat)) apply(next);
  }
  return (
    <main className="underkeep">
      <div className="belowHeading">
        <button onClick={() => exit(true)}>
          <ChevronLeft size={17} />
          Return to entrance
        </button>
        <small>
          Day {w.day} · {d.cleared.length} / {list.length} explored
        </small>
        <strong>{left(p)} MP</strong>
      </div>
      <h1>The Underkeep</h1>
      <p>
        Each passage costs {passageCost} movement. Your discoveries remain when
        you leave.
      </p>
      <div className="cavern">
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {list.flatMap((a) =>
            a.links
              .filter(
                (j) =>
                  a.id < j &&
                  (d.cleared.includes(a.id) || d.cleared.includes(j)),
              )
              .map((j) => {
                const b = list[j];
                return (
                  <path
                    key={a.id + "-" + j}
                    className={a.id === here || j === here ? "lit" : ""}
                    d={
                      "M" +
                      a.x +
                      " " +
                      a.y +
                      "Q" +
                      ((a.x + b.x) / 2 + 2) +
                      " " +
                      ((a.y + b.y) / 2 + 4) +
                      " " +
                      b.x +
                      " " +
                      b.y
                    }
                  />
                );
              }),
          )}
        </svg>
        {list
          .filter((v) => d.seen.includes(v.id))
          .map((v) => {
            const cleared = d.cleared.includes(v.id);
            const Icon =
              v.id === here
                ? Footprints
                : v.kind === "exit"
                  ? DoorOpen
                  : v.kind === "guard"
                    ? Swords
                    : v.kind === "treasury"
                      ? Coins
                      : v.kind === "crystal"
                        ? Gem
                        : Pickaxe;
            return (
              <button
                key={v.id}
                aria-pressed={inspect === v.id}
                data-node={v.id}
                data-current={v.id === here}
                data-cleared={cleared}
                data-near={active.links.includes(v.id)}
                style={{ left: v.x + "%", top: v.y + "%" }}
                onClick={() => select(v.id)}
              >
                <Icon />
                <span>{v.name}</span>
              </button>
            );
          })}
      </div>
      <section className="belowAction">
        <div>
          <small>{d.message}</small>
          <h2>{target.name}</h2>
          {fight ? (
            <div className="faces">
              {sentries(inspect).map((id, i) => (
                <Face key={i} id={id} />
              ))}
            </div>
          ) : (
            <p>
              {target.surface !== undefined
                ? "Surface exit · Any guards must be defeated."
                : d.cleared.includes(inspect)
                  ? "Explored"
                  : "Unexplored chamber"}
            </p>
          )}
        </div>
        {here === inspect ? (
          active.surface !== undefined ? (
            <button
              className="primary"
              onClick={() => exit(false)}
              disabled={
                active.surface !== d.party!.entry &&
                (protectedSite(w, 0, active.surface) ||
                  !!p.companies?.some((c) => c.position === active.surface))
              }
            >
              Emerge at {active.name}
            </button>
          ) : (
            <p>Select a passage or return to the entrance.</p>
          )
        ) : (
          <button
            className="primary"
            onClick={move}
            disabled={!connected || short}
          >
            {!connected
              ? "Choose a nearby room"
              : short
                ? "Movement spent"
                : (fight ? "Challenge guards" : "Explore") +
                  " · " +
                  passageCost +
                  " MP"}
          </button>
        )}
      </section>
    </main>
  );
}
