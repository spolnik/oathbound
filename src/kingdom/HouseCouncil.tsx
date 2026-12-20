import { useRef, type CSSProperties } from "react";
import {
  Leaf,
  Trees,
  Crown,
  X,
  Axe,
  Check,
  ChevronRight,
  MapPin,
  Link2,
  Droplets,
  Timer,
  Route,
  Sprout,
} from "lucide-react";
import { type World, ready, holdings, siegeWins } from "./world";
import {
  houses,
  asylum,
  courtName,
  patron,
  sealed,
  terms,
  cuts,
  pledged,
  seatIndex,
  roadWorks,
  restored,
  assemble,
  councilNeed,
  envoys,
  welcome,
  buyTime,
  breakSeal,
  sign,
  roadFare,
  hasFoothold,
  palaceAccess,
} from "./emerald";
import { names } from "../game";
import { Face } from "../ui";
import { home } from "./realms";
import { companyAt } from "./armies";
import "./emerald.css";

type Props = {
  w: World;
  edit: (change: (world: World) => void) => void;
  locate: (id: number) => void;
};
export function CourtScene({ cell }: { cell: number }) {
  return (
    <svg
      className="courtScene"
      aria-hidden="true"
      viewBox={[
        (cell % 2) * 627 + 2,
        Math.floor(cell / 2) * 627 + 2,
        623,
        623,
      ].join(" ")}
      preserveAspectRatio="xMidYMid slice"
    >
      <image href="/atlas/emerald-court.webp" width="1254" height="1254" />
    </svg>
  );
}
function Art({ cell }: { cell: number }) {
  const x = [0, 425, 831, 1254],
    y = [0, 383, 807, 1254],
    i = cell % 3,
    j = Math.floor(cell / 3);
  return (
    <svg
      className="groveArt"
      aria-hidden="true"
      viewBox={[x[i], y[j], x[i + 1] - x[i], y[j + 1] - y[j]].join(" ")}
    >
      <image href="/atlas/emerald-landmarks.webp" width="1254" height="1254" />
    </svg>
  );
}
export function greenLabel(w: World, id: number) {
  if (!w.emerald) return;
  if (id === w.emerald.tree) return "Council Oak";
  const i = seatIndex(w, id);
  if (i < 0) return;
  return houses[i].seat === id ? courtName(i) : houses[i].name + " Spring";
}
export function GreenMark({ w, id }: { w: World; id: number }) {
  const i = seatIndex(w, id);
  if (i < 0)
    return (
      <span className="greenMark">
        <Trees size={15} />
      </span>
    );
  const r = w.emerald!.roads[i],
    village = houses[i].seat === id;
  const Icon = r.until
    ? Timer
    : r.oath === "Cut"
      ? Axe
      : patron(w, i) === 1
        ? Crown
        : sealed(w, i)
          ? Leaf
          : r.oath === "Pledged"
            ? Link2
            : village
              ? Trees
              : Droplets;
  return (
    <>
      {!village && sealed(w, i) && (
        <span className="thornArch">
          <Art cell={6} />
        </span>
      )}
      <span
        className="greenMark"
        style={{ color: r.until ? "#ff947b" : houses[i].color }}
      >
        <Icon size={15} />
        {r.until && r.until - w.day}
      </span>
    </>
  );
}
function roadStatus(w: World, i: number) {
  const r = w.emerald!.roads[i];
  if (w.emerald!.asylum === i) return "In Starfall";
  if (r.until) return "Defects on day " + r.until;
  if (r.oath === "Cut") return "Road cut";
  if (sealed(w, i)) return "Sealed until day " + w.emerald!.decree!.until;
  if (patron(w, i) === 1) return "Royal road";
  return r.oath === "Pledged" ? "Pledged · " + roadFare + " MP" : "In exile";
}
function alert(w: World) {
  const e = w.emerald!;
  const threatened = e.roads.findIndex((r) => r.until);
  if (threatened >= 0)
    return houses[threatened].name + " · " + roadStatus(w, threatened);
  if (e.gathering) return "Hold the oak until day " + e.gathering;
  if (envoys(w).length) return "An exile offers service";
  if (e.decree)
    return houses[e.decree.house].name + " · " + roadStatus(w, e.decree.house);
  return pledged(w) + " pledges · " + cuts(w) + " roads cut";
}
function Orders({ w, edit, i, locate }: Props & { i: number }) {
  const h = houses[i],
    p = w.sides[0],
    e = w.emerald!,
    r = e.roads[i],
    reason = terms(w, i);
  const present = companyAt(p, r.spring) && restored(w, r.spring);
  const cut = r.oath === "Cut";
  const find =
    w.map[h.seat].owner !== 0
      ? h.seat
      : !restored(w, r.spring)
        ? r.spring
        : undefined;
  return (
    <div className="greenOrders">
      {r.until && (
        <>
          <p className="risk">
            Retake {w.map[h.seat].name} before day {r.until} or the house will
            serve Aurelion.
          </p>
          {e.asylum === undefined && (
            <>
              <p>
                Starfall can shelter one house. Keep its pledge but close its
                road until you retake the seat.
              </p>
              <button
                disabled={p.save.gold < 400 || p.wood < 6}
                onClick={() => edit((next) => asylum(next, i))}
              >
                Shelter · 400 gold + 6 wood
              </button>
            </>
          )}
          {!r.boughtTime && (
            <button
              disabled={p.save.gold < 200}
              onClick={() => edit((next) => buyTime(next, i))}
            >
              Buy 3 days · 200 gold
            </button>
          )}
        </>
      )}
      {sealed(w, i) && patron(w, i) === 0 && (
        <button
          disabled={p.wood < 5}
          onClick={() => edit((next) => breakSeal(next, i))}
        >
          <Leaf size={14} />
          Reopen · 5 wood
        </button>
      )}
      {!cut && r.oath !== "Pledged" && (
        <button
          className="oathAction"
          disabled={!!reason && find === undefined}
          title={h.demand}
          onClick={() =>
            find === undefined ? edit((next) => sign(next, i)) : locate(find)
          }
        >
          {reason ?? "Pledge · " + h.price + " " + h.currency}
        </button>
      )}
      {present && !e.gathering && (
        <button
          className="rootAction"
          disabled={cut && (p.wood < 10 || p.stone < 5)}
          onClick={() => edit((next) => roadWorks(next, i))}
        >
          {cut ? (
            <>
              <Sprout size={14} />
              Regrow · 10 wood + 5 stone
            </>
          ) : (
            <>
              <Axe size={14} />
              {r.oath === "Pledged"
                ? "Break pledge and cut road"
                : "Cut royal road"}
            </>
          )}
        </button>
      )}
    </div>
  );
}
function Gather({ w, edit }: Pick<Props, "w" | "edit">) {
  const e = w.emerald!,
    reason = councilNeed(w),
    blocked = e.roads.some((r) => r.until);
  return e.gathering ? (
    <strong role="status">
      {blocked
        ? "Resolve the appeal to finish"
        : (reason ?? "Council meets on day " + e.gathering)}
    </strong>
  ) : (
    <button
      className="oathAction"
      disabled={!!reason || blocked}
      onClick={() => edit((next) => assemble(next))}
    >
      {reason ?? (blocked ? "Resolve the appeal first" : "Call the council")}
    </button>
  );
}
export function AtGrove({
  w,
  selected,
  locate,
  edit,
}: Props & { selected: number }) {
  const e = w.emerald!;
  if (selected === e.tree)
    return (
      <section className="groveNote">
        <strong>Council Oak · {pledged(w)}/3 pledges</strong>
        <p>
          Restore this shrine. Keep a company here for three nights after
          calling the council.
        </p>
        <Gather w={w} edit={edit} />
      </section>
    );
  const i = seatIndex(w, selected);
  if (i < 0) return null;
  const h = houses[i],
    r = e.roads[i],
    village = h.seat === selected;
  return (
    <section className="groveNote">
      <strong style={{ color: h.color }}>
        {courtName(i)} · {roadStatus(w, i)}
      </strong>
      <p>
        {e.asylum === i
          ? "Sheltered at Starfall. Retake the seat to restore the road."
          : r.oath === "Cut"
            ? "Neither side can ride this road. Replant at its spring to negotiate again."
            : r.oath === "Pledged"
              ? "Our riders gain " +
                ["Defense up", "Regeneration", "Speed up"][i] +
                " for two turns here."
              : h.demand}
      </p>
      <button
        className="link"
        onClick={() => locate(village ? r.spring : h.seat)}
      >
        <MapPin size={14} />
        Find {village ? h.name + " Spring" : courtName(i)}
      </button>
      <Orders i={i} w={w} edit={edit} locate={locate} />
    </section>
  );
}
export function HouseCouncil({ w, edit, locate }: Props) {
  const modal = useRef<HTMLDialogElement>(null);
  const e = w.emerald!,
    p = w.sides[0],
    offers = envoys(w);
  const jump = (id: number) => {
    modal.current?.close();
    locate(id);
  };
  return (
    <>
      <button
        className="groveTrigger"
        aria-label="Living roads"
        onClick={() => {
          modal.current?.showModal();
          modal.current?.scrollTo(0, 0);
        }}
      >
        <Trees size={25} />
        <span>
          <b>Living roads</b>
          <em>{alert(w)}</em>
        </span>
        <ChevronRight size={17} />
      </button>
      <dialog className="groveBook" ref={modal} aria-label="The exiled houses">
        <button
          className="groveClose"
          aria-label="Close living roads"
          onClick={() => modal.current?.close()}
        >
          <X size={20} />
        </button>
        <header className="groveHeader">
          <CourtScene cell={0} />
          <div>
            <small>IV · The Emerald Court · Day {w.day}</small>
            <h2>The exiled houses</h2>
            <p>
              Hold a house and restore its spring to earn a pledge. Your riders
              can then travel between them for {roadFare} MP.
            </p>
          </div>
        </header>
        <div className="groveBody">
          {offers.length > 0 && (
            <section className="courtRecruit">
              <div>
                <small>Choose one ally</small>
                <p>
                  Two roads have changed hands. The exiles bring ribbons from
                  the drowned orchard.
                </p>
              </div>
              {offers.map((id) => (
                <button
                  key={id}
                  onClick={() => edit((next) => welcome(next, id))}
                >
                  {id === -1 ? (
                    "Claim 800 training XP"
                  ) : (
                    <>
                      <Face id={id} />
                      <span>
                        {names[id]}
                        <em>
                          {id === 27
                            ? "Keeper of the lost names"
                            : "Last rider of the orchard"}
                        </em>
                      </span>
                    </>
                  )}
                </button>
              ))}
            </section>
          )}
          {e.envoy !== undefined && (
            <p className="envoyStory">
              {e.envoy === 27
                ? "Vaelis joins you with a book of names the king ordered burned. Each entry is written in a different hand."
                : e.envoy === 28
                  ? "Caladren joins you. An empty saddle follows for the sister he still hopes to find."
                  : "The exiles shared their training with your knights."}
            </p>
          )}
          <div className="groveHouses">
            {houses.map((h, i) => {
              const r = e.roads[i],
                owned = w.map[h.seat].owner === 0,
                clean = restored(w, r.spring);
              const pin = (at: number, label: string, ok: boolean) => (
                <button
                  className="grovePin"
                  data-ok={ok}
                  aria-label={"Find " + h.name + " " + label}
                  onClick={() => jump(at)}
                >
                  {ok ? <Check size={16} /> : <MapPin size={15} />}
                  <span>{label}</span>
                  <em>{w.map[at].name}</em>
                  <ChevronRight size={13} />
                </button>
              );
              return (
                <section
                  className="groveHouse"
                  key={i}
                  aria-label={courtName(i)}
                  style={{ "--leaf": h.color } as CSSProperties}
                >
                  <div className="groveCrest">
                    <Art cell={i} />
                    <div>
                      <small>{roadStatus(w, i)}</small>
                      <h3>{courtName(i)}</h3>
                      <span>
                        {["Defense up", "Regeneration", "Speed up"][i]} · 2
                        turns
                      </span>
                    </div>
                  </div>
                  {pin(h.seat, "Seat", owned)}
                  {pin(r.spring, "Spring", clean)}
                  <p>
                    {e.asylum === i
                      ? "Our people are safe in Starfall. Recapture the seat to reopen our road."
                      : r.oath === "Pledged"
                        ? "Our banners fly together. Lose the seat for three days and Aurelion will take our oath."
                        : r.oath === "Cut"
                          ? "The roots are silent. Station a company at the spring to regrow them."
                          : h.demand}
                  </p>
                  <Orders w={w} edit={edit} i={i} locate={jump} />
                </section>
              );
            })}
          </div>
          <div className="groveFates">
            <section>
              <button className="fateScene" onClick={() => jump(e.tree)}>
                <CourtScene cell={2} />
                <span>
                  <Trees size={19} />
                  Council Oak
                  <ChevronRight size={17} />
                </span>
              </button>
              <p>
                Win by treaty. Restore the oak, secure all three pledges and
                keep a company there for three nights.
              </p>
              <Gather w={w} edit={edit} />
            </section>
            <section>
              <button className="fateScene" onClick={() => jump(home[1])}>
                <CourtScene cell={3} />
                <span>
                  <Crown size={18} />
                  Lethwyn Palace
                  <ChevronRight size={17} />
                </span>
              </button>
              <p>
                Cut the Moth road and one other at their springs to gain Attack
                up in the siege. Cut all three for Speed up too.
              </p>
              <strong>
                {ready(w, 0)
                  ? "Siege ready"
                  : (palaceAccess(w, 0)
                      ? "Roads cut"
                      : e.roads[2].oath !== "Cut"
                        ? "Cut Moth"
                        : "Cut one more") +
                    " · " +
                    holdings(w, 0) +
                    "/5 estates · " +
                    p.seals.length +
                    "/3 shrines · " +
                    p.wins +
                    "/" +
                    siegeWins(w, 0) +
                    " wins"}
              </strong>
            </section>
          </div>
          <footer>
            <Route size={19} />
            <p>
              Aurelion seals a pledged road for three days each week. Spend 5
              wood to reopen it. He needs Hart or Heron, five estates, three
              shrines and {siegeWins(w, 1)} victories to siege Starfall.{" "}
              <b>
                {hasFoothold(w)
                  ? "He holds a western seat."
                  : "Both western seats are out of his reach."}
              </b>
            </p>
            <button
              className="groveBack"
              onClick={() => modal.current?.close()}
            >
              Return to map
            </button>
          </footer>
        </div>
      </dialog>
    </>
  );
}
