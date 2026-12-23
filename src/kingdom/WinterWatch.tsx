import { ropeTeams } from "./gareth";
import { dominionNeed } from "./dominion";
import { useRef } from "react";
import {
  ChevronRight,
  Check,
  Flame,
  MapPin,
  MountainSnow,
  Snowflake,
  Sun,
  Flag,
  X,
  Caravan,
  Tent,
  HeartPulse,
  Swords,
} from "lucide-react";
import { Face } from "../ui";
import { names } from "../game";
import { siegeHealth } from "./citadels";
import { home } from "./realms";
import { type World, ready, holdings, siegeWins } from "./world";
import {
  type Convoy,
  footholds,
  campStatus,
  campDay,
  canSignal,
  sentSignal,
  signalCost,
  signalWatch,
  watchEnd,
  winterAid,
  occupiedValleys,
  brace,
  enlistGuide,
  lit,
  gateExposed,
  nextExposure,
  nextStorm,
  openPass,
  passes,
  recruits,
  reinforcement,
  sendSleds,
  signalNames,
  switchDay,
  thaw,
  waitingOn,
  watchFor,
} from "./winter";
import "./winter.css";

type Props = {
  w: World;
  edit: (change: (world: World) => void) => void;
  locate: (id: number) => void;
};
export const winterPainting = (row: number) => ({
  backgroundImage: "url(/atlas/winter-pass.webp)",
  backgroundSize: "auto 405%",
  backgroundPosition: "center " + (0.2 + 33.2 * row) + "%",
});
export function WinterMark({ w, id }: { w: World; id: number }) {
  const lane = w.winter?.lanes.find((l) =>
    [l.village, l.bridge, ...l.beacons].includes(id),
  );
  if (!lane) return null;
  const bridge = id === lane.bridge,
    beacon = lane.beacons.includes(id);
  const closed = bridge && !openPass(w, id);
  const done = beacon
    ? w.sides[0].seals.includes(id)
    : bridge
      ? !!w.clearedSites?.[id]
      : lane.stage === 3;
  const Icon = closed
    ? Snowflake
    : beacon
      ? Flame
      : done
        ? Check
        : bridge
          ? MountainSnow
          : Caravan;
  return (
    <>
      {beacon && done && <span className="signalLight" aria-hidden="true" />}
      {closed && <span className="iceShelf" aria-hidden="true" />}
      <span
        className="winterMark"
        data-lit={done && !closed}
        data-blocked={closed}
      >
        <Icon size={17} />
      </span>
    </>
  );
}
function Engineers({
  w,
  lane,
  edit,
}: Pick<Props, "w" | "edit"> & { lane: Convoy }) {
  const p = w.sides[0];
  if (openPass(w, lane.bridge)) return null;
  return (
    <button
      className="iceEngineers"
      disabled={
        !ropeTeams(w) &&
        (p.wood < reinforcement.wood || p.stone < reinforcement.stone)
      }
      onClick={() => edit((n) => brace(n, lane.bridge))}
    >
      Open for two days ·{" "}
      {ropeTeams(w)
        ? "Free · " + ropeTeams(w) + " driver crews left"
        : reinforcement.wood + " wood + " + reinforcement.stone + " stone"}
    </button>
  );
}
function Firekeepers({ w, edit }: Pick<Props, "w" | "edit">) {
  const sent = sentSignal(w),
    end = watchEnd(w.day),
    p = w.sides[0];
  const camps = occupiedValleys(w);
  return (
    <section className="fireWatch" aria-label="Firekeepers">
      <div className="fireHeading">
        <Flame size={20} />
        <h3>Firekeepers</h3>
        <b>
          {sent
            ? "Next signal · Day " + (end + 1)
            : "One signal · " + signalCost + " wood"}
        </b>
      </div>
      {sent ? (
        <p role="status">
          {sent.camp === undefined
            ? "Winter Throne exposed from day " +
              nextExposure(w) +
              ". Restore " +
              winterAid(w) +
              "% HP to all attackers after a breach through day " +
              end +
              "."
            : "Burned siege engines at " +
              w.map[sent.camp].name +
              " on day " +
              sent.day +
              ". " +
              (camps.includes(sent.camp)
                ? campStatus(w, sent.camp) + "."
                : "The Queen lost this camp.")}
        </p>
      ) : (
        <>
          <p>
            {p.seals.length < 2
              ? "Claim two towers to call the firekeepers. "
              : p.wood < signalCost
                ? "Gather " + (signalCost - p.wood) + " more wood. "
                : ""}
            Send one order before the freeze returns on day {end + 1}.
          </p>
          <div className="fireOrders">
            <button
              className="winterPin"
              disabled={!canSignal(w)}
              onClick={() => edit((n) => signalWatch(n))}
            >
              <HeartPulse size={21} />
              <span>
                Supply the siege
                <em>
                  Expose the gate{" "}
                  {gateExposed(w, 0) || w.day >= end - 3
                    ? "today"
                    : "from day " + (end - 3)}
                  . Restore 35% HP after a breach through day {end}.
                </em>
              </span>
            </button>
            {camps.length ? (
              camps.map((id) => (
                <button
                  key={id}
                  className="winterPin"
                  disabled={!canSignal(w, id)}
                  onClick={() => edit((n) => signalWatch(n, id))}
                >
                  <Tent size={21} />
                  <span>
                    Burn engines at {w.map[id].name}
                    <em>
                      {campDay(w, id) >= w.day + 3
                        ? "Construction just started. Try tomorrow."
                        : "Delay this camp until day " +
                          (w.day + 3) +
                          ". Other camps stay active."}
                    </em>
                  </span>
                </button>
              ))
            ) : (
              <div className="winterPin">
                <Tent size={21} />
                <span>
                  Burn siege engines
                  <em>
                    When the Queen builds a camp, force her to rebuild for three
                    days.
                  </em>
                </span>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
export function AtPass({
  w,
  selected,
  edit,
}: Omit<Props, "locate"> & { selected: number }) {
  const k = w.winter!.lanes.findIndex(
    (l) =>
      l.bridge === selected ||
      l.village === selected ||
      l.beacons.includes(selected),
  );
  if (footholds.includes(selected))
    return (
      <section className="iceStop">
        <strong>
          {w.map[selected].owner === 1
            ? campStatus(w, selected)
            : "Western foothold"}
        </strong>
        <p>
          The Queen needs three days here to build a siege camp. Retake this
          site to destroy it.
        </p>
      </section>
    );
  if (k === -1) return null;
  const lane = w.winter!.lanes[k],
    open = openPass(w, lane.bridge),
    reason = waitingOn(w, lane);
  return (
    <section className="iceStop">
      <strong>
        {passes[k]} · {open ? "Closes" : "Reopens"} day{" "}
        {switchDay(w, lane.bridge)}
      </strong>
      {selected === lane.bridge ? (
        <>
          <p>
            {open
              ? "Passable today. An army caught on the bridge may have to wait for the next opening."
              : "The Queen’s storm blocks riders and supplies. Engineers clear the way for both sides. Guards remain."}
          </p>
          <Engineers {...{ w, lane, edit }} />
        </>
      ) : selected === lane.village ? (
        <>
          <p>
            {lane.stage === 3
              ? "The valley is safe."
              : lane.stage === 2
                ? "On the west bank. Safe at the next dawn."
                : (reason ??
                  (lane.stage
                    ? "Defend this village until dusk."
                    : "Sleds ready for departure."))}
          </p>
          {!lane.stage && !reason && (
            <button
              className="primary"
              onClick={() => edit((n) => sendSleds(n, k))}
            >
              Send sleds
            </button>
          )}
        </>
      ) : (
        <p>
          {w.sides[0].seals.includes(selected)
            ? "Signal lit."
            : "Claim this tower to light a permanent signal."}{" "}
          Beacons feed adjacent sites. One lit beacon grants Shield at this
          crossing for two turns.
        </p>
      )}
    </section>
  );
}
export function WinterWatch({ w, edit, locate }: Props) {
  const modal = useRef<HTMLDialogElement>(null);
  const { lanes, captain } = w.winter!,
    p = w.sides[0],
    guides = recruits(w);
  const lights = lanes.reduce((sum, l) => sum + lit(w, l), 0);
  const jump = (id: number) => {
    modal.current?.close();
    locate(id);
  };
  const days = Array.from({ length: 8 }, (_, k) => w.day + k);
  const storm = nextStorm(w.day);
  const saved = lanes.filter((l) => l.stage === 3).length;
  const pin = (at: number, done: boolean, text: string) => (
    <button
      className="winterPin"
      key={at}
      data-done={done}
      onClick={() => jump(at)}
    >
      {done ? <Check size={15} /> : <MapPin size={15} />}
      <span>
        {w.map[at].name}
        <em>{text}</em>
      </span>
      <ChevronRight size={14} />
    </button>
  );
  return (
    <>
      <button
        className="winterTrigger"
        aria-label="Pass forecast"
        onClick={() => {
          modal.current?.showModal();
          modal.current?.scrollTo(0, 0);
        }}
      >
        <MountainSnow size={26} />
        <span>
          <b>Pass forecast</b>
          <em>{guides.length ? "A mountain guide awaits" : watchFor(w)}</em>
        </span>
        <Flame size={15} />
        {lights}/4 <ChevronRight size={16} />
      </button>
      <dialog ref={modal} className="winterBook" aria-label="The last crossing">
        <div className="winterHero">
          <div style={winterPainting(0)} />
          <button
            aria-label="Close forecast"
            onClick={() => modal.current?.close()}
          >
            <X size={20} />
          </button>
          <div>
            <small>Frosthaven · Day {w.day}</small>
            <h2>The last crossing</h2>
          </div>
        </div>
        <div className="winterBody">
          <div className="iceForecast">
            <strong>Day</strong>
            {days.map((d) => (
              <span key={d} data-now={d === w.day} data-thaw={thaw(d)}>
                {d}
              </span>
            ))}
            {lanes.map((l, i) => (
              <div className="iceRow" key={l.bridge}>
                <button onClick={() => jump(l.bridge)}>
                  {passes[i]}
                  <ChevronRight size={13} />
                </button>
                {days.map((d) => {
                  const open = openPass(w, l.bridge, d),
                    Icon = thaw(d) ? Sun : open ? Check : Snowflake;
                  return (
                    <span
                      key={d}
                      data-open={open}
                      data-thaw={thaw(d)}
                      data-now={d === w.day}
                      aria-label={
                        passes[i] +
                        " day " +
                        d +
                        " " +
                        (open ? "open" : "closed")
                      }
                    >
                      <Icon size={16} />
                    </span>
                  );
                })}
              </div>
            ))}
            {([0, 1] as const).map((s) => (
              <div key={s} className="iceRow">
                <button onClick={() => jump(home[1 - s])}>
                  {s ? "Our gate" : "Their gate"}
                  <ChevronRight size={13} />
                </button>
                {days.map((d) => {
                  const exposed = gateExposed(w, s, d);
                  return (
                    <span
                      key={d}
                      data-exposed={exposed}
                      data-now={d === w.day}
                      aria-label={
                        w.map[home[1 - s]].name +
                        " day " +
                        d +
                        (exposed ? " exposed" : " protected")
                      }
                    >
                      {exposed ? <Swords size={15} /> : "–"}
                    </span>
                  );
                })}
              </div>
            ))}
          </div>
          <div className="iceKey">
            <span>
              <Check size={15} /> Open
            </span>
            <span>
              <Snowflake size={15} /> Closed
            </span>
            <span>
              <Sun size={15} /> Thaw
            </span>
            <span>
              <Swords size={15} /> Gate exposed
            </span>
          </div>
          <p>
            The Queen seals one bridge for three days, then the other. The thaw
            lasts two days. Engineers reopen a bridge to both sides, guards
            included. An exposed gate allows a siege once the other requirements
            are met. A damaged gate stays exposed in all weather.
          </p>
          {(storm || w.winter!.cracks) && (
            <div className="deepFreeze">
              <Snowflake size={20} />
              <span>
                <b>
                  {storm
                    ? "Deep freeze · Day " + storm
                    : "After the last storm"}
                </b>
                <span className="frostHealth">
                  {([0, 1] as const).map((s) => {
                    const hp = siegeHealth(w, s);
                    return (
                      <span key={s}>
                        {w.map[home[s]].name}
                        <b>{hp}%</b>
                        <span
                          role="meter"
                          aria-label={w.map[home[s]].name + " defender HP"}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={hp}
                        >
                          {[0, 25, 50, 75].map((t) => (
                            <i key={t} data-intact={hp > t} />
                          ))}
                        </span>
                      </span>
                    );
                  })}
                </span>
                {storm && (
                  <em>
                    Both gates crack at dawn and stay exposed. Defenders lose up
                    to 25 percentage points of starting HP. The Queen still
                    needs a camp.
                  </em>
                )}
              </span>
            </div>
          )}
          <Firekeepers {...{ w, edit }} />
          <details
            className="winterThreat"
            open={occupiedValleys(w).length > 0}
          >
            <summary>
              {occupiedValleys(w).length
                ? "The Queen has a foothold"
                : "How to protect Frosthaven"}
            </summary>
            <p>
              The Queen needs three days to build a siege camp at Middle Vale or
              Lower Bank. She can attack an exposed gate with a camp, five
              estates, two towers and {siegeWins(w, 1)} victories. Take back
              both western villages to stop her.
            </p>
            <div className="winterPins">
              {footholds.map((id) =>
                pin(
                  id,
                  w.map[id].owner === 0,
                  w.map[id].owner === 1
                    ? campStatus(w, id)
                    : w.map[id].owner === 0
                      ? "Yours"
                      : "Western village",
                ),
              )}
            </div>
          </details>
          <div className="evacTitle">
            <h3>Evacuate the valleys</h3>
            <b>{saved}/2 safe</b>
          </div>
          <p>
            Win without a siege.{" "}
            {dominionNeed(w) &&
              "Open the Royal Dominion to claim victory once both villages are safe. "}
            Light both towers on each route, defeat its bridge watch and hold
            the village. Dispatch the sleds and defend the crossing until dusk.
            A stranded convoy resumes when the road clears. Light one beacon on
            each route for Shield and Counterattack at Frosthaven. Dispatch the
            first sleds for Speed up and Regeneration there. Both bonuses last
            two turns.
          </p>
          <div className="iceRoutes">
            {lanes.map((lane, k) => {
              const open = openPass(w, lane.bridge),
                reason = waitingOn(w, lane);
              return (
                <section key={lane.bridge}>
                  <div className="iceBanner" style={winterPainting(k + 1)}>
                    <b>{passes[k]}</b>
                    <span>{signalNames[lane.stage]}</span>
                  </div>
                  <div className="winterPins">
                    {lane.beacons.map((id) =>
                      pin(
                        id,
                        p.seals.includes(id),
                        p.seals.includes(id) ? "Beacon lit" : "Light beacon",
                      ),
                    )}
                    {pin(
                      lane.village,
                      lane.stage >= 2 || w.map[lane.village].owner === 0,
                      lane.stage >= 2
                        ? "Evacuated"
                        : w.map[lane.village].owner === 0
                          ? "Village held"
                          : "Secure village",
                    )}
                    <button
                      className="winterPin"
                      data-done={!!w.clearedSites?.[lane.bridge]}
                      onClick={() => jump(lane.bridge)}
                    >
                      <Flag size={15} />
                      <span>
                        {w.clearedSites?.[lane.bridge]
                          ? "Watch defeated"
                          : "Bridge watch"}
                        <em>
                          {open ? "Closes" : "Reopens"} day{" "}
                          {switchDay(w, lane.bridge)}
                        </em>
                      </span>
                      <ChevronRight size={14} />
                    </button>
                  </div>
                  <Engineers {...{ w, lane, edit }} />
                  {lane.stage === 0 ? (
                    <button
                      className="sendSleds"
                      disabled={!!reason}
                      onClick={() => edit((n) => sendSleds(n, k))}
                    >
                      {reason ?? "Send sleds from " + w.map[lane.village].name}
                    </button>
                  ) : (
                    <p>
                      {lane.stage === 3
                        ? "Safe in Frosthaven · 200 gems"
                        : lane.stage === 2
                          ? "Across the river. Home next dawn."
                          : (reason ??
                            "Hold the village and bridge until dusk.")}
                    </p>
                  )}
                </section>
              );
            })}
          </div>
          {(guides.length > 0 || captain !== undefined) && (
            <section className="winterGuides">
              <h3>The rope makers’ oath</h3>
              <p>
                The first caravan brings a coil of blue rope. Two dwarves took
                turns cutting steps in the ice so the little ones could climb.
                One will stay to lead your companies.
              </p>
              {captain !== undefined ? (
                <b>
                  {captain === -1
                    ? "Training complete"
                    : names[captain] + " has joined your reserve."}
                </b>
              ) : (
                guides.map((id) => (
                  <button
                    key={id}
                    onClick={() => edit((n) => enlistGuide(n, id))}
                  >
                    {id >= 0 && <Face id={id} />}
                    <span>
                      {id === -1
                        ? "Claim 800 training XP"
                        : "Recruit " + names[id]}
                      {id >= 0 && (
                        <em>
                          {id === 37
                            ? "Resistance and Defense"
                            : "Attack and Speed"}{" "}
                          up for two turns in surface battles
                        </em>
                      )}
                    </span>
                    <ChevronRight size={16} />
                  </button>
                ))
              )}
            </section>
          )}
          <section className="thawGate">
            <div className="iceBanner" style={winterPainting(3)}>
              <b>Storm Winter Throne</b>
            </div>
            <p>
              Hold five estates, win {siegeWins(w, 0)} battles and claim any two
              towers. Breach the exposed gate and defeat the returning army.
              Gate wounds carry into the keep. Each failed siege cracks the
              defending gate. A deep freeze cracks both gates. Each crack costs
              defenders 25 percentage points of starting HP, down to 25%. The
              first slows defenders and halves healing. The second gives
              attackers Attack and Crit up too. These combat effects last two
              turns. A third crack freezes the returning army for its first turn
              inside the keep.
            </p>
            <strong>
              Estates {holdings(w, 0)}/5 · Victories {p.wins}/{siegeWins(w, 0)}{" "}
              · Towers {p.seals.length}/2
            </strong>
            <button className="winterPin" onClick={() => jump(home[1])}>
              <Sun size={16} />
              {ready(w, 0)
                ? "Ready to siege"
                : gateExposed(w, 0)
                  ? "Gate exposed · Siege locked"
                  : "Gate exposed · Day " + nextExposure(w)}
              <ChevronRight size={15} />
            </button>
          </section>
        </div>
      </dialog>
    </>
  );
}
