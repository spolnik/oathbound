import { hostile, nameOf } from "./diplomacy";
import { useState } from "react";
import { Check, Crosshair, Crown, MapPin, Shield, Swords } from "lucide-react";
import { houses, readSociety, type House } from "./economy";
import { traditions } from "./traditions";
import { sites } from "./realms";
import type { World } from "./world";
import {
  duration,
  frontierEstate,
  raiseWonder,
  tribute,
  wonderOf,
  wonderCut,
  worksRoad,
  wonderIntercepts,
  wonderPlan,
  wonderWar,
} from "./wonders";
import "./wonders.css";

const art: Record<House, [string, string]> = {
  human: [
    "chapel",
    "M25 71V44L32 25 39 44V55L50 15 61 55V44L68 25 75 44V71ZM44 71V57L50 50 56 57V71M32 46V55M68 46V55M45 25H55",
  ],
  elf: [
    "lethwyn",
    "M31 72Q53 68 45 51Q24 55 21 38Q21 27 35 28Q50 8 65 28Q81 27 79 42Q74 55 55 51Q47 67 69 72ZM50 62V29M50 46L34 36M50 42L64 32M39 54L28 46M61 54L72 46",
  ],
  dwarf: [
    "forge",
    "M27 72H73V43L50 20 27 43ZM21 47L50 14 79 47M37 72V53Q50 31 63 53V72M45 67Q37 60 49 48L52 58 57 54Q61 63 54 67Z",
  ],
  goblin: [
    "cinder",
    "M39 37V24L50 18 61 24V37L50 45ZM43 29L47 31M57 29L53 31M38 31L22 36 25 61 34 56 33 44 43 51 35 72H47L50 59 53 72H65L57 51 67 44 66 56 75 61 78 36 62 31M45 50H55",
  ],
  hobgoblin: [
    "eternal",
    "M23 70L26 47 20 37 25 27 30 37 28 44 40 51 46 36 42 27 50 12 58 27 54 36 60 51 72 44 70 37 75 27 80 37 74 47 77 70ZM43 70V59L50 52 57 59V70M50 26V43M29 52L37 59M71 52L63 59",
  ],
  undead: [
    "crypt",
    "M25 69V50L34 42 31 35 36 24 50 19 64 24 69 35 66 42 75 50V69ZM39 34L46 36 43 41 38 39ZM61 34L54 36 57 41 62 39ZM43 69V52H57V69M48 53V68M52 53V68M32 53V62M68 53V62",
  ],
  elemental: [
    "ice",
    "M38 73L44 46 38 37 50 14 62 37 56 46 62 73ZM50 16V44L39 37M50 44L61 37M34 31L20 46 30 45 22 60 40 39 30 40ZM66 31L80 46 70 45 78 60 60 39 70 40Z",
  ],
};
function Seal({ house }: { house: House }) {
  return (
    <svg
      className="wonderSeal"
      aria-hidden="true"
      viewBox="0 0 100 100"
      fill="none"
      stroke="currentColor"
    >
      <circle cx="50" cy="50" r="46" fill="#12151ed9" />
      <circle cx="50" cy="50" r="43" strokeDasharray="1 3" strokeWidth="2" />
      <path d="M25 76H75M37 80H63M50 85L53 88 50 91 47 88Z" />
      <path
        strokeWidth="1.8"
        strokeLinejoin="round"
        strokeLinecap="round"
        d={art[house][1]}
      />
    </svg>
  );
}

type Props = { w: World; locate: (id: number) => void };
export function WonderClock({
  w,
  locate,
  offer,
}: Props & { offer?: () => void }) {
  const a = w.wonder;
  if (!a) {
    if (
      !offer ||
      w.sides[0].castleTier !== 3 ||
      !wonderWar(w) ||
      !wonderPlan(w, 0).available
    )
      return null;
    return (
      <button className="wonderClock" onClick={offer}>
        <Crown size={18} />
        <span>
          <b>Raise the {wonderOf(w, 0)[0]}</b>
          <br />
          {w.grand
            ? "Win after seven supplied dawns"
            : "Win by holding a river estate for seven turns"}
        </span>
      </button>
    );
  }
  const cut = wonderCut(w);
  const [name] = wonderOf(w, a.side),
    days = a.dawn - w.day;
  return (
    <button
      className="wonderClock"
      data-rival={!!a.side}
      data-cut={cut}
      onClick={() => locate(a.at)}
    >
      {a.side ? <Swords size={19} /> : <Shield size={19} />}
      <span>
        <b>
          {name} · {cut ? "Road cut" : days + "d left"}
        </b>
        <br />
        {cut
          ? a.side
            ? "Keep the road closed"
            : "Restore supplies"
          : a.side
            ? "Capture"
            : "Defend"}{" "}
        · {w.map[a.at].name}{" "}
        {cut ? "· " + days + "d of work left" : "before day " + a.dawn}
      </span>
      <Crosshair size={16} />
    </button>
  );
}
export function WonderPanel({
  w,
  edit,
  locate,
}: Props & { edit: (f: (draft: World) => void) => void }) {
  const [chosen, pick] = useState<number>(),
    [confirm, set] = useState<number>();
  if (!wonderWar(w)) return null;
  const a = w.wonder,
    s = a?.side ?? 0,
    e = readSociety(w, s),
    house = e.house;
  const [name, legend] = wonderOf(w, s);
  const enemies = w.sides.flatMap((lord, i) =>
    lord.court && !lord.court.fallen && hostile(w, i, s) ? [nameOf(w, i)] : [],
  );
  const plan = wonderPlan(w, 0),
    { plots } = plan;
  const known = plots.length
    ? plots
    : plan.open.length
      ? plan.open
      : plan.estates.length
        ? plan.estates
        : w.map.flatMap((_, i) =>
            frontierEstate(w, i) && w.sides[0].seen.includes(i) ? [i] : [],
          );
  const at =
    a?.at ??
    (chosen !== undefined && known.includes(chosen) ? chosen : known[0]);
  const road = worksRoad(w, at);
  const intercepts = wonderIntercepts(w, 0);
  const cut = a ? wonderCut(w) : false;
  const needs = [
    [plan.tier, "Stone citadel"],
    [plan.rank, "Specialization"],
    [plan.siege, "Siege unlocked"],
    [plan.estates.length > 0, "River estate"],
    ...(w.renown ? [[plan.open.length > 0, "Both borders open"] as const] : []),
    ...(w.grand ? [[!!plots.length, "Supply road"] as const] : []),
  ] as const;
  const price =
    tribute.gold.toLocaleString("en-US") +
    " gold · " +
    tribute.charge +
    " " +
    traditions[house].resource;
  return (
    <section
      className="wonderPanel"
      aria-label="Wonder victory"
      style={{
        backgroundImage:
          "linear-gradient(100deg,#080e17fa 10%,#0a111ed9 58%,#070a1285),url(/" +
          art[house][0] +
          ".webp)",
      }}
    >
      <Seal house={house} />
      <div>
        <small>
          {s >= 2 ? nameOf(w, s) : a?.side ? "Rival wonder" : "Wonder victory"}{" "}
          · {houses[house].name}
        </small>
        <h2>{name}</h2>
        <p>{legend}</p>
        {enemies.length > 0 && (
          <p className="wonderEnemies">
            <Swords size={14} /> Hostile courts can attack the works ·{" "}
            {enemies.join(" · ")}
          </p>
        )}
        {a ? (
          <>
            {cut ? (
              <p>
                <strong>
                  Construction stalled · {a.dawn - w.day} dawns left.
                </strong>{" "}
                {a.side
                  ? "Keep the road cut to delay the rival or capture the site to destroy the works."
                  : "Reopen the supply road before dawn to keep building. Progress is safe while you hold the site."}
              </p>
            ) : (
              <p>
                <strong>
                  {s >= 2
                    ? nameOf(w, s) + " wins"
                    : a.side
                      ? "Your rival wins"
                      : "You win"}{" "}
                  on day {a.dawn}
                </strong>{" "}
                if {w.map[at].name} holds{w.grand ? " and stays supplied" : ""}.
                Capturing the site destroys the project.
                {s >= 2 &&
                  " Taking the court’s capital also ends construction."}
                {w.grand &&
                  " Each dawn without supplies delays the work by one day."}
              </p>
            )}
            <div className="wonderDays">
              {Array.from({ length: duration }, (_, i) => (
                <i key={i} data-built={i < duration - (a.dawn - w.day)} />
              ))}
            </div>
            <button onClick={() => locate(at)}>
              <MapPin size={14} /> {a.side ? "Contest" : "Defend"}{" "}
              {w.map[at].name}
            </button>
          </>
        ) : (
          <>
            <div className="wonderNeeds">
              {needs.map(([met, label]) => (
                <span key={label} data-met={met}>
                  {met ? <Check size={13} /> : <span>◇</span>}
                  {label}
                </span>
              ))}
            </div>
            <p>
              {w.grand
                ? "Keep a river estate connected to your capital for seven dawns. A cut road pauses work."
                : "Hold an estate along the central river for seven enemy turns to win."}{" "}
              Both armies see the site. Capture destroys all progress.
            </p>
            {!plots.length && (
              <p>
                {plan.estates.length
                  ? !plan.open.length
                    ? "Both rulers must unlock the site's reputation region before construction can start."
                    : "Restore the road to an estate that both rulers can reach."
                  : known.length
                    ? "Capture one of these estates to build here."
                    : "Scout the estates near a crossing to find a site."}
              </p>
            )}
            <div className="wonderOrder">
              {known.length > 0 && (
                <>
                  <select
                    aria-label="Wonder estate"
                    value={at}
                    onChange={(event) => {
                      pick(Number(event.target.value));
                      set(undefined);
                    }}
                  >
                    {known.map((id) => (
                      <option key={id} value={id}>
                        {w.map[id].name} · {sites[w.map[id].kind]}
                      </option>
                    ))}
                  </select>
                  <button onClick={() => locate(at)}>
                    <MapPin size={14} />
                    Locate
                  </button>
                </>
              )}
              {confirm === at && plan.available ? (
                <>
                  <button
                    className="secondary"
                    onClick={() => {
                      edit((next) => raiseWonder(next, 0, at));
                      set(undefined);
                    }}
                  >
                    Confirm · {price}
                  </button>
                  <button onClick={() => set(undefined)}>Cancel</button>
                </>
              ) : (
                <button
                  className="secondary"
                  disabled={!plan.available}
                  onClick={() => set(at)}
                >
                  <Crown size={15} />
                  Raise · {price}
                </button>
              )}
            </div>
            {confirm === at && plan.available && (
              <p>
                Commit to {w.map[at].name}? Construction costs cannot be
                refunded.
              </p>
            )}
          </>
        )}
        {w.grand && a?.side === 1 && !cut && (
          <div className="wonderRoute" data-cut="true">
            <b>Cut the rival’s supply road</b>
            <span>
              {intercepts.length
                ? "Hold one of these estates at dawn to halt construction."
                : "No single estate in sight can stop supplies. Scout the river roads or capture the works."}
            </span>
            {intercepts.map((id) => (
              <button key={id} onClick={() => locate(id)}>
                <Crosshair size={13} />
                {w.map[id].name}
              </button>
            ))}
          </div>
        )}
        {road && (
          <div className="wonderRoute" data-cut={road.cut}>
            <b>{road.cut ? "Supply road cut" : "Supply road open"}</b>
            {road.cut ? (
              road.block ? (
                <button onClick={() => locate(road.block!.at)}>
                  <Crosshair size={14} />
                  Find {road.block.reason.toLowerCase()}
                </button>
              ) : (
                <span>Scout the road to find the obstruction.</span>
              )
            ) : (
              road.path.length > 0 && (
                <>
                  <span>Inspect the last stops before the works</span>
                  {road.path.slice(-3).map((id) => (
                    <button key={id} onClick={() => locate(id)}>
                      <MapPin size={13} />
                      {w.map[id].name}
                    </button>
                  ))}
                </>
              )
            )}
          </div>
        )}
      </div>
    </section>
  );
}
