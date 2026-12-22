import { useState, useRef, useEffect } from "react";
import {
  Swords,
  Coins,
  Crown,
  ShoppingBag,
  ScrollText,
  Check,
  Feather,
  HeartPulse,
  Compass,
} from "lucide-react";
import { names } from "./game";
import { March, type Travel } from "./Dungeons";
import { Face } from "./ui";
import { AutoBattle } from "./AutoBattle";
import { passives } from "./talents";
import {
  beginRun,
  accessible,
  runLevel,
  visit,
  claim,
  offers,
  blessings,
  prize,
  eventNames,
  eventTexts,
  type Run,
  type Node,
} from "./expedition";
const symbols = {
  Battle: Swords,
  Treasure: Coins,
  Merchant: ShoppingBag,
  Mystery: ScrollText,
  Boss: Crown,
};
function Route({
  r,
  lane,
  select,
}: {
  r: Run;
  lane: number;
  select: (i: number) => void;
}) {
  const track = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = track.current!;
    const row = el.querySelector<HTMLElement>(".here")!;
    el.scrollTop = row.offsetTop - el.clientHeight * 0.58;
  }, [r.floor]);
  return (
    <div className="pathScroll" ref={track} aria-label="Expedition route">
      {r.map
        .map((nodes, i) => (
          <div
            className={
              "crossing " + (r.floor === i ? "here" : r.floor > i ? "past" : "")
            }
            key={i}
          >
            <small>{i + 1}</small>
            {i > 0 && (
              <svg
                viewBox="0 0 600 100"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                {nodes.map((_, j) =>
                  r.map[i - 1].map((_, k) => {
                    const a = nodes.length === 1 ? 1 : j,
                      b = r.map[i - 1].length === 1 ? 1 : k;
                    const lit =
                      i <= r.floor &&
                      r.route[i - 1] === k &&
                      (i === r.floor ? j === lane : r.route[i] === j);
                    return (
                      Math.abs(a - b) <= 1 && (
                        <line
                          key={j * 3 + k}
                          x1={100 + 200 * a}
                          y1="0"
                          x2={100 + 200 * b}
                          y2="100"
                          className={lit ? "lit" : ""}
                        />
                      )
                    );
                  }),
                )}
              </svg>
            )}
            {nodes.map(({ kind, foes }, j) => {
              const done = r.route[i] === j,
                open = i === r.floor && accessible(r, j);
              const Icon = done ? Check : symbols[kind];
              return (
                <div key={j}>
                  <button
                    title={
                      kind === "Boss"
                        ? names[foes[0] === 64 ? foes[1] : foes[0]]
                        : kind
                    }
                    className={done ? "visited" : open ? "reachable" : ""}
                    aria-pressed={open && lane === j}
                    disabled={!open}
                    aria-label={
                      "Crossing " + (i + 1) + " · " + kind + " " + (j + 1)
                    }
                    onClick={() => select(j)}
                  >
                    <Icon size={21} />
                  </button>
                  <span>
                    {kind === "Boss"
                      ? names[foes[0] === 64 ? foes[1] : foes[0]]
                      : kind}
                  </span>
                </div>
              );
            })}
          </div>
        ))
        .reverse()}
    </div>
  );
}
import { WarTable } from "./WarTable";
export function Journey(
  props: Travel & { lane: number; select: (lane: number) => void },
) {
  const { save, update, select, control, battle } = props,
    r = save.run;
  const [quit, confirm] = useState(false);
  if (!r)
    return (
      <main className="voyageIntro">
        <div>
          <small>Beyond the March · {save.expeditions ?? 0} complete</small>
          <h1>
            Eternal
            <br /> Expedition
          </h1>
          <p>
            Lead four knights across twelve crossings. Choose a road, barter for
            blessings and vanquish four guardians. Your party is fixed until you
            return.
          </p>
        </div>
        <section className="voyageCard">
          <small>Rules of the road</small>
          <h2>One life per knight</h2>
          <p>
            Health carries over. Only resurrection brings back the fallen.
            Defeat ends the run. Crowns and blessings last for this expedition.
            Progress saves after each crossing.
          </p>
          <div className="lootLine">
            <small>Complete the journey</small>
            <p>{prize}</p>
          </div>
          <March {...props} />
          <button
            className="primary big"
            onClick={() => {
              update((s) => beginRun(s));
              select(1);
            }}
          >
            <Compass size={20} /> Start expedition
          </button>
        </section>
      </main>
    );
  const lane = accessible(r, props.lane)
    ? props.lane
    : r.map[r.floor].findIndex((_, i) => accessible(r, i));
  const node: Node | undefined = r.map[r.floor][lane];
  const choices = r.pending ?? (node ? offers(r, node) : []);
  function act(choice: number) {
    update((s) =>
      s.run?.pending ? claim(s.run!, choice) : visit(s.run!, lane, choice),
    );
    select(1);
    confirm(false);
  }
  const merchant = node?.kind === "Merchant",
    event = node?.kind === "Mystery" ? node.event : -1;
  const cost = merchant ? 50 : event === 2 ? 20 : 0;
  const hero = node?.foes.find((id) => id !== 64);
  return (
    <main className="journey">
      <section className="caravan">
        <small>Eternal Expedition</small>
        <h2>Crossing {r.floor + 1} / 12</h2>
        <div className="travellers">
          {r.team.map((id, i) => (
            <div key={id}>
              <Face id={id} save={save} />
              <span>
                {names[id]}{" "}
                <b>
                  {r.health[i] ? Math.ceil(r.health[i] * 100) + "%" : "Fallen"}
                </b>
                <meter min={0} max={1} value={r.health[i]} />
              </span>
            </div>
          ))}
        </div>
        <h3>
          <Feather size={16} /> Blessings · {r.blessings.length}
        </h3>
        {r.blessings.length === 0 && (
          <p>Win a fight to choose your first blessing.</p>
        )}
        {r.blessings.map((k) => (
          <details key={k}>
            <summary>{blessings[k][0]}</summary>
            <p>
              {blessings[k][1]}{" "}
              {k === 2 &&
                r.spent.length > 0 &&
                "Used by " + r.spent.map((i) => names[r.team[i]]).join(", ")}
            </p>
          </details>
        ))}
        <button
          className="link"
          onClick={() => {
            if (quit) {
              update((s) => {
                delete s.run;
              });
              confirm(false);
              select(0);
            } else confirm(true);
          }}
        >
          {quit ? "Confirm abandonment" : "Abandon run"}
        </button>
        {quit && (
          <button className="link" onClick={() => confirm(false)}>
            Keep going
          </button>
        )}
      </section>
      <Route r={r} lane={lane} select={select} />
      <section className="voyageCard waypoint" key={r.floor + "-" + lane}>
        <div className="between">
          <small>{r.pending ? "Victory" : node.kind}</small>
          <b>
            <Coins size={15} /> {r.coins} crowns
          </b>
        </div>
        {node?.foes.length ? (
          <>
            <h2>
              {node.kind === "Boss" ? names[hero!] : "Ambush"} · Lv.{" "}
              {runLevel(r)}
            </h2>
            <div className="opposition">
              {node.foes.map((id, i) => (
                <Face key={i} id={id} />
              ))}
            </div>
            <p>{node.foes.map((id) => names[id]).join(" · ")}</p>
            {node.kind === "Boss" && <p>{passives[hero!].text}</p>}
            <div className="lootLine">
              <small>Victory</small>
              <p>
                {r.floor === 11
                  ? prize
                  : (node.kind === "Boss" ? 50 : 25) + " crowns and a blessing"}
              </p>
            </div>
            <WarTable
              save={save}
              mode="Expedition"
              stage={lane}
              update={update}
            />
            <AutoBattle {...control} />
            <button className="primary big" onClick={() => battle(lane)}>
              <Swords /> Begin battle
            </button>
          </>
        ) : (
          <>
            <h2>
              {r.pending
                ? "Choose a blessing"
                : event >= 0
                  ? eventNames[event]
                  : merchant
                    ? "Roadside market"
                    : "Sealed reliquary"}
            </h2>
            <p>
              {r.pending
                ? "This gift stays with the party until the end of the run."
                : event >= 0
                  ? eventTexts[event]
                  : merchant
                    ? "Choose one purchase, or leave with your crowns."
                    : "Take a blessing or pocket the crowns."}
            </p>
            {event !== 1 &&
              choices.map((k) => (
                <button
                  key={k}
                  className="blessing"
                  disabled={r.coins < cost}
                  onClick={() => act(k)}
                >
                  <b>
                    {blessings[k][0]} {cost > 0 && " · " + cost + " crowns"}
                  </b>
                  {blessings[k][1]}
                </button>
              ))}
            {!r.pending && (
              <>
                {(event === 1 || merchant) &&
                  r.health.map((h, i) =>
                    h ? null : (
                      <button
                        key={i}
                        className="secondary"
                        disabled={merchant && r.coins < 40}
                        onClick={() => act(-10 - i)}
                      >
                        <HeartPulse size={16} /> Revive {names[r.team[i]]} · 55%{" "}
                        {merchant ? " · 40 crowns" : ""}
                      </button>
                    ),
                  )}
                <button
                  className="secondary"
                  disabled={
                    merchant &&
                    (r.coins < 25 || !r.health.some((h) => h && h < 1))
                  }
                  onClick={() => act(-1)}
                >
                  {merchant
                    ? "Heal 45% · 25 crowns"
                    : event === 1
                      ? "Heal 30%"
                      : "Take " +
                        (event === 2 ? 35 : event === 0 ? 20 : 55) +
                        " crowns"}
                </button>
                {merchant && (
                  <button className="link" onClick={() => act(-2)}>
                    Leave market
                  </button>
                )}
              </>
            )}
          </>
        )}
      </section>
    </main>
  );
}
