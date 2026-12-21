import { dominionNeed } from "./dominion";
import { campaignFor } from "./counterclaim";
import { canFortify, fortify, fortCost, fortPrice } from "./warfare";
import { CouncilRoutes } from "./CouncilRoutes";
import { orders, influence, patron } from "./tales";
import { portrait } from "../art";
import { stories, localService, destination } from "./valleys";
import { home } from "./realms";
import { effects } from "../status";
import { buildingLevel } from "./town";
import type { Siege } from "../combat";
import { names } from "../game";
import {
  canPrepareCover,
  prepareCover,
  mantletCover,
  mantletCost,
} from "./citadels";
import { EffectIcon } from "../BattleEffects";
import { Face } from "../ui";
import {
  breakout,
  buyGrain,
  campHealing,
  siegeSignals,
  signalTurns,
  lastWatch,
  grainCost,
  grainDays,
  merchants,
  cutRoads,
  imported,
  signTerms,
  treaties,
  type Settlement,
} from "./relief";
import { useRef, useState } from "react";
import {
  Crown,
  MapPin,
  Tent,
  Wheat,
  X,
  ShieldCheck,
  Ship,
  Church,
  BookOpen,
  Hourglass,
  Pickaxe,
  Zap,
  ShieldOff,
} from "lucide-react";
import type { World } from "./world";
import {
  appeal,
  charterCost,
  charterTargets,
  refusesVote,
  replacementSeat,
  grantCharter,
  openSeats,
  appealFee,
  appealOptions,
  hearingAt,
  hearingDays,
  carryingVote,
  guilds,
  escortFee,
  escortAt,
  hireEscort,
  recallEscort,
  promises,
  promiseSeat,
  proclaim,
  delegates,
  severed,
  siegeRight,
} from "./crown";
import "./crown.css";

const seals = [Ship, Wheat, Church, ShieldCheck, BookOpen];
const counters = {
  Coronation:
    "He is courting the five towns. Seize a pledged town to cost him a vote.",
  Conquest:
    "His captains are marching for Ironhold. Deny him iron and reinforce the capital.",
  Surrender:
    "He wants to cut your two supply roads. Guard the grain villages. Keep your first company safe if both are lost.",
};
export function CrownProgress({ w }: { w: World }) {
  const c = w.road!;
  return (
    <div className="warGoals">
      <h3>The disputed crown</h3>
      <p>
        Siege engineer{" "}
        <strong>{siegeRight(w, 0) ? "Ready" : "Iron mine or forge II"}</strong>
      </p>
      <p>
        Council votes <strong>{delegates(w, 0).length}/3</strong>
      </p>
      <p>
        Supply roads cut <strong>{severed(w, 0)}/2</strong>
      </p>
      <p className="risk">
        {c.ceremony
          ? (c.ceremony.side ? "Darius’s" : "Your") +
            " coronation · Day " +
            c.ceremony.dawn
          : "Darius seeks " + c.intention.toLowerCase() + "."}
      </p>
      {siegeRight(w, 1) && <p className="risk">Darius can besiege Ironhold.</p>}
    </div>
  );
}
export function CrownPanel({
  w,
  edit,
  locate,
}: {
  w: World;
  edit: (fn: (draft: World) => void) => void;
  locate: (id: number, company?: number) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const c = w.road!;
  const supplier = merchants(w, 0),
    threat = cutRoads(w, 0).length;
  const present = delegates(w, 0),
    votes = present.length,
    opposition = delegates(w, 1),
    cut = c.pledges[0].filter(
      (id) => !present.includes(id) && !hearingAt(w, id),
    );
  const options = appealOptions(w, 0);
  const petitions = charterTargets(w, 0);
  const replacement = replacementSeat(w);
  const exposed =
    !c.charters?.[1] &&
    votes >= 2 &&
    votes <= 3 &&
    (!c.ceremony || (c.ceremony.side === 0 && c.ceremony.dawn > w.day + 1))
      ? openSeats(w, 0)
      : [];
  const short = charterCost - w.sides[0].save.gold;
  const estates = stories(w).find((e) => e.key === "estates");
  const embargo = localService(w, "estates");
  const sortie = breakout(w);
  const warning = !c.ceremony && c.pledges[1].length >= 2;
  const hearings = Object.values(c.appeals ?? {}).filter(
    (h) => h.until > w.day,
  );
  const ballot = (id: number) =>
    hearingAt(w, id)
      ? "Hearing"
      : present.includes(id)
        ? "Yours"
        : opposition.includes(id)
          ? "Darius"
          : c.pledges.some((ids) => ids.includes(id))
            ? "Isolated"
            : "Undecided";
  const visit = (id: number) => (
    <button
      className="link"
      onClick={() => {
        ref.current?.close();
        locate(id);
      }}
    >
      <MapPin size={14} />
      {w.map[id].name}
    </button>
  );
  const flag = (id: number) =>
    ["Yours", "Darius"][w.map[id].owner ?? -1] ??
    (w.map[id].owner === null ? "Independent" : "Other house");
  return (
    <>
      <button
        className="decree"
        data-danger={c.ceremony?.side === 1 || warning}
        onClick={() => {
          setOpen(true);
          ref.current?.showModal();
        }}
      >
        <Crown size={16} />{" "}
        {c.ceremony
          ? (c.ceremony.side ? "Stop Darius" : "Defend the crown") +
            " · " +
            (c.ceremony.dawn - w.day) +
            (c.ceremony.dawn - w.day === 1 ? " day" : " days")
          : warning && !hearings.length
            ? "War council · Darius has " + c.pledges[1].length + " pledges"
            : hearings.length
              ? "War council · Hearing in session"
              : threat
                ? "War council · " + threat + "/2 roads lost"
                : "War council · " + votes + " of 3 votes"}
      </button>
      {carryingVote(w, 0) ? (
        <p className="risk" role="status">
          This company carries the deciding vote at{" "}
          {w.map[w.sides[0].position].name}. Leaving puts your coronation at
          risk.
        </p>
      ) : c.ceremony?.side === 0 && votes < 3 ? (
        <p className="risk" role="status">
          Only {votes} of 3 votes remain. Restore your majority before dawn or
          the coronation ends.
        </p>
      ) : null}
      <dialog
        ref={ref}
        onClose={() => setOpen(false)}
        className="succession"
        aria-label="War council"
      >
        <section>
          <button
            className="royalClose"
            aria-label="Close council"
            onClick={() => ref.current?.close()}
          >
            <X />
          </button>
          <small>Highcastle · Week {1 + Math.floor((w.day - 1) / 7)}</small>
          <h1>The disputed crown</h1>
          <p>
            {c.ceremony
              ? c.ceremony.side
                ? "Stop Darius before day " +
                  c.ceremony.dawn +
                  ". Leave him with fewer than three votes."
                : "Hold three votes until dawn on day " +
                  c.ceremony.dawn +
                  ". If you lose your majority, call the council again."
              : counters[c.intention]}
          </p>
          <div className="royalBallot" role="group" aria-label="Council votes">
            <div>
              <i style={portrait(w.sides[0].save.team[0])} />
              You · {votes}
            </div>
            {c.seats.map((at, i) => {
              const state = ballot(at),
                Icon = state === "Hearing" ? Hourglass : seals[i];
              const label = w.map[at].name + " · " + state;
              return (
                <button
                  key={at}
                  data-seat={state}
                  aria-label={"Inspect " + label}
                  title={label}
                  onClick={() => {
                    const seat = ref.current?.querySelector<HTMLElement>(
                      "#council-seat-" + at,
                    );
                    seat?.focus({ preventScroll: true });
                    seat?.scrollIntoView({ block: "center" });
                  }}
                >
                  <Icon />
                </button>
              );
            })}
            <div>
              <i style={portrait(campaignFor(w).enemy)} />
              Darius · {opposition.length}
            </div>
          </div>
        </section>
        <div>
          {([0, 1] as const).map((s) => {
            const freed = c.charters?.[s];
            return freed ? (
              <div key={s} className="freeTown" role="status">
                <ShieldCheck size={21} />
                <div>
                  <strong>
                    {visit(freed.at)} ·{" "}
                    {w.map[freed.at].owner === null
                      ? "Free town"
                      : "Chartered town"}
                  </strong>
                  <p>
                    {s ? "Darius" : "You"} funded the watch on day {freed.day}.
                    The town refuses {s ? "your claim" : "Darius’s claim"} for
                    the rest of the war.{" "}
                    {w.map[freed.at].owner === null &&
                      "Either army can fight the watch to claim the town."}
                  </p>
                  {!s && replacement !== undefined && (
                    <p>
                      Darius has sent Company III for a vote at{" "}
                      {visit(replacement)}.{" "}
                      {w.map[replacement].owner === 1
                        ? "Take the town before the escort arrives."
                        : "Secure the town and fortify it first."}
                    </p>
                  )}
                </div>
              </div>
            ) : null;
          })}
          {c.ceremony?.side === 1 &&
            !c.charters?.[0] &&
            opposition.length === 3 && (
              <div
                className="crownAppeal charter"
                aria-label="Free town charter"
                role="group"
              >
                <strong>
                  <ShieldCheck size={18} /> Back a free town
                </strong>
                {petitions.length ? (
                  <>
                    <p>
                      Stop the coronation once per war, even without a vote. Pay{" "}
                      {charterCost} gold to free one town. Its watch fights both
                      armies. It will never vote for Darius again this war.
                    </p>
                    {short > 0 && <p>You need {short} more gold.</p>}
                    <div>
                      {petitions.map((at) => (
                        <button
                          className="secondary"
                          key={at}
                          disabled={short > 0}
                          onClick={() =>
                            edit((next) => grantCharter(next, 0, at))
                          }
                        >
                          Free {w.map[at].name} · {charterCost} gold
                        </button>
                      ))}
                    </div>
                  </>
                ) : (
                  <p>
                    All three towns have forts, companies, escorts or a charter.
                    Break their supply lines or take a town.
                  </p>
                )}
              </div>
            )}
          {exposed.length > 0 && (
            <div
              className="crownAppeal charter"
              role="group"
              aria-label="Protect council towns"
            >
              <strong>
                <ShieldCheck size={18} /> Protect your towns
              </strong>
              <p>
                If you hold three votes, Darius can pay {charterCost} gold to
                free one town
                {c.ceremony
                  ? " on day " + (c.ceremony.dawn - 1)
                  : " a day before your coronation"}
                . You lose that vote for the war. Secure a fourth vote, post a
                company, use an escort or build a fort.
              </p>
              <p>
                Each fort costs {fortCost(w, 0)} gold, {fortPrice.wood} wood and{" "}
                {fortPrice.stone} stone.
              </p>
              <div>
                {exposed.map((at) => (
                  <button
                    className="secondary"
                    key={at}
                    disabled={!canFortify(w, 0, at)}
                    onClick={() => edit((next) => fortify(next, 0, at))}
                  >
                    Fortify {w.map[at].name}
                  </button>
                ))}
              </div>
            </div>
          )}
          {open && (
            <CouncilRoutes
              w={w}
              focus={(site, army) => {
                ref.current?.close();
                locate(site, army);
              }}
            />
          )}
          {hearings.map((h) => (
            <div key={h.from} className="crownAppeal" role="status">
              <strong>
                {c.appeals?.[1] === h
                  ? "Darius challenged your vote"
                  : "You challenged Darius"}{" "}
                · Day {h.until}
              </strong>
              <p>
                {visit(h.from)} and {visit(h.against)} return to the council on
                day {h.until}. Take either town to end the hearing early.
              </p>
            </div>
          ))}
          {options ? (
            <div className="crownAppeal">
              <strong>Challenge the vote</strong>
              <p>
                Spend {appealFee} gold to stop the coronation once per war. Both
                delegates sit out until day {w.day + hearingDays} or until
                either town falls. Escorted votes are protected.
              </p>
              {options.votes > 3 ? (
                <p>
                  First reduce Darius to three votes. He has {options.votes}.
                </p>
              ) : options.votes < 3 ? (
                <p>
                  His majority is already broken. Keep it broken until dawn.
                </p>
              ) : !options.targets.length ? (
                <p>
                  All three delegates have escorts. Take a town or break an
                  order’s support.
                </p>
              ) : !options.from.length ? (
                <p>
                  You need a vote. Pay for works in a town you hold and connect
                  it to Ironhold or post a company there.
                </p>
              ) : (
                <>
                  {" "}
                  {!options.funded && (
                    <p>
                      You need {appealFee - w.sides[0].save.gold} more gold.
                    </p>
                  )}
                  {options.from.map((from) => (
                    <div key={from}>
                      <span>Send {w.map[from].name} against</span>
                      {options.targets.map((at) => (
                        <button
                          key={at}
                          className="secondary"
                          disabled={!options.funded}
                          aria-label={
                            "Challenge " +
                            w.map[at].name +
                            " from " +
                            w.map[from].name +
                            " for " +
                            appealFee +
                            " gold"
                          }
                          onClick={() =>
                            edit((next) => {
                              appeal(next, 0, from, at);
                            })
                          }
                        >
                          {w.map[at].name} · {appealFee} gold
                        </button>
                      ))}
                    </div>
                  ))}
                </>
              )}
            </div>
          ) : warning && (!c.appeals?.[0] || !c.charters?.[0]) ? (
            <div className="crownAppeal">
              <strong>
                Darius has {opposition.length} active{" "}
                {opposition.length === 1 ? "vote" : "votes"}
              </strong>
              <p>
                Darius can call a coronation with three votes. Take a pledged
                town now.
                {!c.appeals?.[0] && (
                  <>
                    {" "}
                    With a vote of your own, you can challenge him for{" "}
                    {appealFee} gold.
                  </>
                )}
                {!c.charters?.[0] && (
                  <>
                    {" "}
                    Save {charterCost} gold to free an unprotected town if he
                    calls the vote.
                  </>
                )}
              </p>
            </div>
          ) : null}
          {!c.appeals?.[1] &&
            votes >= 2 &&
            votes <= 3 &&
            (!c.ceremony ||
              (c.ceremony.side === 0 && c.ceremony.dawn > w.day + 1)) && (
              <div className="crownAppeal">
                <strong>Protect your majority</strong>
                <p>
                  With one vote and {appealFee} gold, Darius can challenge a
                  three-vote majority{" "}
                  {c.ceremony
                    ? "on day " + (c.ceremony.dawn - 1)
                    : "one day before your coronation"}
                  . Secure a fourth vote or cut off his delegates. Escorted
                  votes are protected. A challenge suspends both delegates for{" "}
                  {hearingDays} days.
                </p>
              </div>
            )}
          <h2>Call a coronation</h2>
          <p>
            Hold a town and fulfil its request. For three dawns, keep three
            pledged towns connected to the capital or station companies there to
            escort their delegates. A blockade suspends a vote. Losing the town
            breaks the pledge.
          </p>
          <div className="townVotes">
            {c.seats.map((id, i) => {
              const [who, what, currency, cost] = promises[i],
                pledged = c.pledges[0].includes(id),
                rival = c.pledges[1].includes(id),
                guard = escortAt(w, rival ? 1 : 0, id);
              return (
                <article
                  key={id}
                  id={"council-seat-" + id}
                  data-seat={ballot(id)}
                  tabIndex={-1}
                >
                  <div>
                    {visit(id)}
                    <small className="rulerFlag">{flag(id)}</small>
                    {guard && (
                      <small className="guardedVote">{guard} escort</small>
                    )}
                  </div>
                  <div>
                    <b>{who}</b>
                    <span>
                      {what} · {cost} {currency}
                    </span>
                  </div>
                  <button
                    className="secondary"
                    disabled={!promiseSeat(w, 0, id, false)}
                    onClick={() => edit((next) => promiseSeat(next, 0, id))}
                  >
                    {refusesVote(w, 0, id)
                      ? "Refuses you"
                      : hearingAt(w, id)
                        ? "Hearing · Day " + hearingAt(w, id)!.until
                        : pledged
                          ? present.includes(id)
                            ? "Pledged"
                            : "Cut off"
                          : rival
                            ? opposition.includes(id)
                              ? "Backs Darius"
                              : "Darius · Cut off"
                            : w.map[id].owner === 0
                              ? "Pay for works"
                              : "Capture first"}
                  </button>
                </article>
              );
            })}
          </div>
          <button
            disabled={votes < 3 || !!c.ceremony || !!dominionNeed(w)}
            className="primary"
            onClick={() => edit((next) => proclaim(next, 0))}
          >
            {(votes >= 3 && dominionNeed(w)) || "Call the council"} · {votes}/3
          </button>
          <div className="orderEscorts">
            <h3>Delegate escorts</h3>
            <p>
              Each order can carry one cut-off vote for its patron. Hire once
              for {escortFee} gold. Keep the town and a clear lead to retain the
              escort. An alliance counts as two holdings.
            </p>
            {guilds.map((i) => {
              const owner = patron(w, i),
                guard = c.escorts?.[i];
              return (
                <div key={i}>
                  <div>
                    <b>{orders[i].name}</b>
                    <small>
                      {i ? "Iron mines" : "Gem towers"} · You{" "}
                      {influence(w, i, 0)} · Darius {influence(w, i, 1)}
                    </small>
                  </div>
                  {guard ? (
                    <div>
                      <span>
                        {guard.side ? "Darius" : "You"} · {w.map[guard.at].name}
                      </span>
                      {!guard.side && (
                        <button
                          className="secondary"
                          onClick={() =>
                            edit((next) => recallEscort(next, 0, i))
                          }
                        >
                          Recall · No refund
                        </button>
                      )}
                    </div>
                  ) : owner === 0 && cut.length ? (
                    <div>
                      {cut.map((id) => (
                        <button
                          className="secondary"
                          key={id}
                          disabled={w.sides[0].save.gold < escortFee}
                          onClick={() =>
                            edit((next) => hireEscort(next, 0, i, id))
                          }
                        >
                          Escort {w.map[id].name} · {escortFee} gold
                        </button>
                      ))}
                    </div>
                  ) : (
                    <span>
                      {owner === 0
                        ? "Yours · No votes cut off"
                        : owner === 1
                          ? "Backs Darius"
                          : "Independent"}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
          <h2>Force surrender</h2>
          <p>
            On either side, take both grain villages first. Then defeat Company
            I at either village or within ten tiles of it. A reserve company
            cannot surrender the kingdom. Recapture a village to lift a
            blockade.
          </p>
          {sortie !== undefined && (
            <div className="crownAppeal">
              <strong>
                {w.day < sortie
                  ? "Highcastle runs out of grain on day " + sortie
                  : "Highcastle is out of grain"}
              </strong>
              <p>
                Keep both roads cut. When supplies run out, Darius will send
                Company I against even a stronger army. Defeat it near a grain
                village to win. Relief shipments or a recapture reset the
                countdown.
              </p>
            </div>
          )}
          <p>
            While both grain roads hold, companies in the three districts
            nearest their own edge of the realm gain Defense up and
            Counterattack for two turns. Capture either village to break that
            protection.
          </p>
          {c.supply.map((list, s) => (
            <div className="royalRoad" key={s}>
              <b>{s ? "Highcastle" : "Ironhold"}</b>
              {list.map((id) => (
                <span key={id}>
                  {visit(id)} · {flag(id)}
                </span>
              ))}
              <SignalReport w={w} defender={s === 0 ? 0 : 1} />
            </div>
          ))}
          <div className="grainPact">
            <h3>Royal dispatches</h3>
            <p>
              Hold an eastern council pledge or either Highcastle grain village
              to intercept one letter each week in Chronicle. Ride out to
              deliver it.
            </p>
            <h3>Emergency grain</h3>
            {estates && w.regions?.estates?.close !== "gear" && (
              <p className="echo">
                {embargo
                  ? "Kit’s carters have cut off Highcastle’s relief shipments. Hold "
                  : "Stop the king’s relief shipments. Follow The last sheaf at "}
                {visit(destination(w, estates))}
                {embargo ? "." : " and choose the Granary network."}
              </p>
            )}
            <p>
              Once per war, after losing a grain village, pay an independent
              town {grainCost} gold to prevent surrender for {grainDays} days.
              Seizing the supplier cuts the shipments.
            </p>
            {([0, 1] as const).map((s) => {
              if (s === 1 && embargo) return null;
              const order = imported(w, s);
              return order ? (
                <p key={s}>
                  {s ? "Highcastle" : "Ironhold"} supplied by {visit(order.at)}{" "}
                  until dawn on day {order.until}.
                </p>
              ) : c.grain?.[s] ? (
                <p key={s}>
                  {s ? "Highcastle" : "Ironhold"} ·{" "}
                  {c.grain[s]?.intercepted
                    ? "Shipments intercepted"
                    : "Contract expired"}
                </p>
              ) : null;
            })}
            {!!threat &&
              !c.grain?.[0] &&
              (supplier.length ? (
                supplier.map((i) => (
                  <button
                    className="secondary"
                    key={i}
                    disabled={w.sides[0].save.gold < grainCost}
                    onClick={() => edit((next) => buyGrain(next, 0, i))}
                  >
                    Buy from {w.map[i].name} · {grainCost} gold
                  </button>
                ))
              ) : (
                <p>No independent supplier remains at peace with Ironhold.</p>
              ))}
          </div>
          <h2>Besiege {visit(home[1])}</h2>
          <p>
            {siegeRight(w, 0)
              ? "Your siege engineer is ready."
              : "Control any iron mine or upgrade the Blacksmith to tier II to hire a siege engineer."}{" "}
            Break the gates, then beat the returning defenders. Each supply
            village you seize silences one archer and removes 95 gate strength
            and 5 percentage points of tower damage. Gate casualties carry into
            the keep. Fortify a captured grain village to restore {campHealing}%
            HP to all attackers, including the fallen. Both rulers can do this.
            Defenders keep their wounds until their next turn. Send a second
            company through the breach while they are still hurt. A field
            victory also carries wounds into a same-day gate attack. Cut both
            grain roads to silence the beacons. Shock limits a knight to basic
            attacks and prevents counters.
          </p>
        </div>
      </dialog>
    </>
  );
}

export function PeaceConference({
  w,
  edit,
}: {
  w: World;
  edit: (fn: (draft: World) => void) => void;
}) {
  return (
    <main className="peaceConference">
      <section>
        <small>The King's Road · Day {w.day} · Victory</small>
        <h1>The last sack of flour</h1>
        <blockquote>
          “My sword is yours. Give my bakers a way home and my children a name
          they can keep.”
        </blockquote>
        <p>
          Darius waits at the mill. The guilds have drawn up two treaties. The
          one you seal determines who can join you in Grand Blackwood.
        </p>
        <div>
          {(Object.keys(treaties) as Settlement[]).map((choice) => {
            const option = treaties[choice];
            return (
              <button
                key={choice}
                onClick={() => edit((next) => signTerms(next, choice))}
              >
                <Face id={option.id} />
                <strong>{option.label}</strong>
                <span>{option.terms}</span>
                <small>Seal the treaty · {option.honour}</small>
              </button>
            );
          })}
        </div>
      </section>
    </main>
  );
}

export function SignalReport({ w, defender }: { w: World; defender: 0 | 1 }) {
  const { repulses, beacon, camp, sappers, penalties } = siegeSignals(
    w,
    defender,
  );
  const target = defender ? "your company" : "Darius’s company";
  function warning() {
    if (sappers && camp !== undefined) {
      const village = w.map[camp].name;
      return [
        "Sappers in position",
        defender
          ? "Sappers from " +
            village +
            " weaken the gate and keep defenders. Hold your camp."
          : "Sappers from " +
            village +
            " weaken your gate and keep defenders. Retake every enemy camp.",
      ];
    }
    if (repulses === 2)
      return [
        "Sappers waiting",
        defender
          ? "Fortify a captured grain village to inflict Shock and Defense down at the gate and in the keep."
          : "Darius can activate sappers by fortifying a captured grain village. Hold both roads.",
      ];
    if (repulses)
      return [
        "Beacons spent",
        "One more repulse unlocks sappers for attackers with a siege camp.",
      ];
    if (!beacon)
      return [
        "Beacons cut off",
        "Reopening either grain road restores the first assault defense.",
      ];
    return [
      "Storm beacons",
      "The first assault exposes " +
        target +
        " inside the keep. " +
        (defender
          ? beacon === 2
            ? "Seize one village to remove Defense down, both to stop the shock."
            : "Seize the last village to silence the beacons."
          : beacon === 2
            ? "Defend both roads."
            : "Recover the second road to add Defense down."),
    ];
  }
  const [label, detail] = warning();
  const Icon = repulses === 2 ? Pickaxe : beacon ? Zap : ShieldOff;
  return (
    <div
      className="siegeSignal"
      data-phase={repulses === 2 ? "tunnel" : beacon ? "armed" : "quiet"}
      role="group"
      aria-label={w.map[home[defender]].name + " siege signals"}
    >
      <div>
        <Icon size={16} aria-hidden="true" />
        <strong>{label}</strong>
        <span>
          {repulses
            ? repulses === 1
              ? "1 repulse"
              : "2+ repulses"
            : beacon + "/2 roads"}
        </span>
      </div>
      <p>{detail}</p>
      {!!penalties.length && (
        <footer>
          {penalties.map((effect) => (
            <span key={effect} title={effects[effect][1]}>
              <EffectIcon kind={effect} />
              {effects[effect][0]}
            </span>
          ))}
          <span>{signalTurns} turns</span>
        </footer>
      )}
    </div>
  );
}

export function SiegeForecast({
  w,
  defense,
  locate,
  edit,
}: {
  w: World;
  edit: (fn: (w: World) => void) => void;
  defense: Siege;
  locate: (id: number) => void;
}) {
  const { camp } = siegeSignals(w, 1);
  const wounds = w.sides[0].save.team.flatMap((id) => {
    const health = w.sides[0].fieldHealth?.[id] ?? 1;
    return health < 1 ? [names[id] + " " + Math.round(100 * health) + "%"] : [];
  });
  const watches = lastWatch(w, 1);
  const rounds = Math.ceil(defense.max / defense.force);
  const volleys = defense.tower ? rounds - 1 : 0;
  const p = w.sides[0];
  const remaining = Math.max(0, defense.tower - mantletCover);
  const guards = defense.archers ?? 1;
  const reserve = defense.reserves ?? 0;
  const missing = [
    p.wood < mantletCost.wood && mantletCost.wood - p.wood + " wood",
    (p.save.ore ?? 0) < mantletCost.ore &&
      mantletCost.ore - (p.save.ore ?? 0) + " ore",
  ]
    .filter(Boolean)
    .join(" and ");
  return (
    <section className="siegeForecast" aria-label="Siege forecast">
      <dl>
        <div>
          <dt>Gate</dt>
          <dd>{defense.max} HP</dd>
        </div>
        <div>
          <dt>Breach</dt>
          <dd>Round {rounds}</dd>
        </div>
        <div>
          <dt>Max volleys</dt>
          <dd>{volleys}</dd>
        </div>
      </dl>
      {volleys ? (
        <>
          <div className="siegeFire" aria-label="Tower targets by round">
            {p.save.team.map((id, i) => {
              const hits = Array.from(
                { length: volleys },
                (_, j) => (i - (j % 4) + 4) % 4 < guards,
              );
              const loss = hits.filter(Boolean).length * defense.tower;
              return (
                <div
                  key={id}
                  title={names[id] + " · " + loss + "% maximum HP exposed"}
                >
                  <Face id={id} />
                  <div>
                    {hits.map((hit, j) => (
                      <i key={j} className={hit ? "targeted" : ""} />
                    ))}
                  </div>
                  <b>{loss}%</b>
                </div>
              );
            })}
          </div>
          <p>
            Each mark is one hit for {defense.tower}% max HP. Assumes all four
            attackers and the guards survive until breach. Shields and healing
            can reduce losses.
          </p>
          {!!reserve && (
            <p className="reserveFire">
              {reserve === 1
                ? "One village archer keeps"
                : "Two village archers keep"}{" "}
              firing after the guards fall. Capture their villages to silence
              them.
            </p>
          )}
        </>
      ) : (
        <p>The tower won’t damage your party.</p>
      )}
      {wounds.length > 0 && (
        <p className="risk">
          Gate entry today · {wounds.join(" · ")}. Rest until tomorrow or send a
          fresh company.
        </p>
      )}
      <SignalReport w={w} defender={1} />
      <div className="keepWatch">
        <b>Inside the keep</b>
        <p>Wounded defenders recover on their next turn.</p>
        {watches.length ? (
          watches.map((watch) => (
            <p key={watch.at}>
              {w.map[watch.at].name} ·{" "}
              {watch.effects.map((e) => effects[e][0]).join(" + ")} for 1 turn.
            </p>
          ))
        ) : (
          <p>Both watches are cut off.</p>
        )}
        {buildingLevel(p, 3) === 3 ? (
          <p>
            Vanguard · Speed up
            {camp === undefined ? "" : " + Attack up + Crit up"} for 2 turns.
          </p>
        ) : (
          <p>
            A tier III Blacksmith gives your vanguard Speed up for 2 turns. A
            siege camp adds Attack up and Crit up.
          </p>
        )}
      </div>
      {w.road!.supply[1].map((id) => {
        const v = w.map[id],
          taken = v.owner === 0;
        return (
          <button key={id} onClick={() => locate(id)}>
            {taken && v.fortified ? <Tent size={15} /> : <Wheat size={15} />}
            {v.name}
            <strong>
              {taken ? (v.fortified ? "Camp" : "Captured") : "+1 archer"}
            </strong>
          </button>
        );
      })}
      {(defense.covered || volleys > 0) && (
        <div className="siegeCover">
          {defense.covered ? (
            <strong>
              <ShieldCheck size={17} /> Mantlets ready · Next capital siege
            </strong>
          ) : (
            <>
              <button
                disabled={!canPrepareCover(w, 0)}
                onClick={() => edit((next) => prepareCover(next, 0))}
              >
                <ShieldCheck size={16} /> Build mantlets{" "}
                <strong>
                  {mantletCost.wood} wood · {mantletCost.ore} ore
                </strong>
              </button>
              <p>
                Mobile shields reduce each hit from {defense.tower}% to{" "}
                {remaining}% HP for one capital assault.
                {missing && " Need " + missing + " more."}
              </p>
            </>
          )}
        </div>
      )}
      <p>
        {camp === undefined
          ? "Gate casualties carry into the keep. Fortify either captured village to restore " +
            campHealing +
            "% HP to all attackers, including the fallen."
          : "Surgeons at " +
            w.map[camp].name +
            " restore " +
            campHealing +
            "% HP after the breach and rally the fallen."}
      </p>
    </section>
  );
}
