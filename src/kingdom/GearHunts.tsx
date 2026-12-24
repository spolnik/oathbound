import { CampaignPlan } from "./CampaignPlan";
import { ancientChance } from "../antiquity";
import { gemHint } from "../builds";
import { useMemo, useRef, useState } from "react";
import { huntObstacle, huntRoads } from "./huntRoads";
import { pieces } from "../treasureLore";
import { createPortal } from "react-dom";
import { Check, Crosshair, MapPin, Swords, X } from "lucide-react";
import {
  attackPoints,
  gearSites,
  navigation,
  rewards,
  replaySite,
  difficulty,
  siteAt,
  wounded,
  type World,
} from "./world";
import { keepTier, tierNames } from "./town";
import { Face } from "../ui";
import { halls, spoils } from "../modes";
import { hallIndex } from "./land";
import { jewelProgress } from "../gems";
import {
  names,
  sets,
  hoardProgress,
  nextTreasure,
  treasurePool,
  targetTreasure,
  trackFor,
} from "../game";
import { MasterHunt } from "./MasterHunt";
import "./gearHunts.css";
type Props = { w: World; apply: (next: World) => void };
export function ReplaySite({ w, at, apply }: { at: number } & Props) {
  const ap = attackPoints(w);
  if (!gearSites(w).includes(at))
    return (
      <p className="lootHint">
        Win here to unlock Gear hunts from anywhere for 1 AP.
      </p>
    );
  return (
    <button
      className="huntAgain"
      disabled={!ap}
      onClick={() => {
        const next = structuredClone(w);
        if (replaySite(next, at)) apply(next);
      }}
    >
      <Swords size={16} />
      {ap ? "Replay · 1 AP · 0 MP" : "Out of AP · Refills at dawn"}
    </button>
  );
}
export function GearHunts({
  w,
  apply,
  preview,
}: Props & { preview: (at: number) => void }) {
  const [page, change] = useState<"roads" | "replay">();
  const ref = useRef<HTMLDialogElement>(null);
  const p = w.sides[0],
    ap = attackPoints(w),
    cap = keepTier(p),
    sites = gearSites(w);
  return (
    <>
      <button
        className="huntPoints"
        aria-label={"Gear hunts · " + ap + " of " + cap + " attack points"}
        title="Gear hunts · Attack points"
        onClick={() => {
          change(sites.length ? "replay" : "roads");
          ref.current?.showModal();
        }}
      >
        <span>
          <Swords size={15} />
          {ap} AP
        </span>
        <span className="pointPips" aria-hidden="true">
          {Array.from({ length: cap }, (_, i) => (
            <i key={i} data-full={i < ap} />
          ))}
        </span>
        <small>Gear hunts</small>
      </button>
      {createPortal(
        <dialog
          className="huntBook"
          aria-label="Gear hunts"
          ref={ref}
          onClose={() => change(undefined)}
        >
          <header>
            <div>
              <small>
                {tierNames[cap]} · Day {w.day}
              </small>
              <h2>Gear hunts</h2>
            </div>
            <strong>
              {ap} / {cap} AP
            </strong>
            <button
              className="link"
              aria-label="Close gear hunts"
              onClick={() => ref.current?.close()}
            >
              <X />
            </button>
          </header>
          <p>
            Clear a lair or dungeon on the map once. Replay it from anywhere,
            even with no movement left. At dawn, your keep refills one attack
            point per tier for all armies to share.
          </p>
          <div className="huntSquad">
            {p.save.team.map((id) => (
              <Face key={id} id={id} save={p.save} />
            ))}
            <span>
              <b>{names[p.save.team[0]]}’s company</b>
              <br />
              {p.save.team.filter((id) => wounded(w, 0, id)).length} wounded ·
              Injuries carry over
            </span>
          </div>
          {page && (
            <HuntingLedger
              w={w}
              apply={apply}
              sites={sites}
              page={page}
              change={change}
              preview={(at) => {
                ref.current?.close();
                preview(at);
              }}
            />
          )}
        </dialog>,
        document.body,
      )}
    </>
  );
}

function HuntingLedger({
  w,
  apply,
  sites,
  page,
  change,
  preview,
}: Props & {
  sites: number[];
  page: "roads" | "replay";
  change: (mode: "roads" | "replay") => void;
  preview: (at: number) => void;
}) {
  const p = w.sides[0];
  const nav = useMemo(() => navigation(w, 0), [w]);
  const roads = useMemo(() => huntRoads(w, nav), [w, nav]);
  return (
    <>
      <div className="huntTabs" role="group" aria-label="Hunting grounds">
        <button
          aria-pressed={page === "replay"}
          onClick={() => change("replay")}
        >
          Cleared · {sites.length}
        </button>
        <button aria-pressed={page === "roads"} onClick={() => change("roads")}>
          Scouted · {roads.length}
        </button>
      </div>
      {page === "roads" ? (
        roads.length ? (
          roads.map((road) => {
            const {
              at,
              site,
              blocked,
              ready,
              level,
              rank,
              cost,
              days,
              danger,
            } = road;
            const hall =
              site.kind === "D" ? -1 : hallIndex(w.chapter, at, site);
            const title = hall === -1 ? "Dragon lair" : halls[hall];
            const prize = rewards(w, { type: "neutral", attacker: 0, at });
            const roadNote =
              blocked === "Road blocked" || blocked === "Renown required"
                ? huntObstacle(w, nav, at)
                : blocked;
            return (
              <section className="huntRoad" key={at}>
                <div
                  className="huntPicture"
                  style={{
                    backgroundImage:
                      "linear-gradient(90deg, #080e17fa, #0b111caa 55%, #080e1710),url(/" +
                      (hall === -1
                        ? "ashwing"
                        : ["ice", "crypt", "forge"][hall]) +
                      ".webp)",
                  }}
                >
                  <small>
                    {site.name} · Level {rank}
                  </small>
                  <h3>{title}</h3>
                  <p>
                    {hall === -1
                      ? "Mixed gear · Burn or hunter"
                      : spoils[hall].map((i) => sets[i]).join(" · ")}
                  </p>
                  <p>
                    Three waves · {prize.ore} ore · {prize.xp} XP
                  </p>
                </div>
                <HuntTarget w={w} apply={apply} hall={hall} />
                <div className="huntRoute">
                  <div>
                    <strong data-ready={ready}>
                      {roadNote ??
                        cost +
                          " MP · " +
                          (days
                            ? "Arrival day " + (w.day + days)
                            : "Reachable today")}
                    </strong>
                    <span>
                      {danger
                        ? "Interception risk · " + danger
                        : ready
                          ? "Within company level"
                          : "Company level " + level + " · Guards " + rank}
                    </span>
                  </div>
                  <button
                    onClick={() => preview(at)}
                    aria-label={"Show " + site.name + " on map"}
                  >
                    <MapPin size={16} />
                    Show on map
                  </button>
                </div>
              </section>
            );
          })
        ) : (
          <div className="huntEmpty">
            <h3>
              {sites.length
                ? "All known sites cleared"
                : "No hunting grounds in sight"}
            </h3>
            <p>
              Scout beyond the roads around your keep. Dragon lairs and gear
              dungeons appear here as you discover them.
            </p>
          </div>
        )
      ) : sites.length ? (
        sites.map((at) => {
          const v = siteAt(w, at)!,
            dragon = v.kind === "D",
            i = hallIndex(w.chapter, at, v);
          return (
            <article
              key={at}
              style={{
                backgroundImage:
                  "linear-gradient(90deg, #090e17f5 12%,#090e1799 75%,#090e1750), url(/" +
                  (dragon ? "ashwing" : ["ice", "crypt", "forge"][i]) +
                  ".webp)",
              }}
            >
              <div>
                <small>
                  {v.name} · Level {difficulty(w, at)}
                </small>
                <h3>{dragon ? "Dragon lair" : halls[i]}</h3>
                <p>
                  {dragon
                    ? "Mixed gear · Burn or hunter"
                    : spoils[i].map((index) => sets[index]).join(" · ")}
                </p>
                <p>Three waves · Gear · {dragon ? 4 : 14} ore · 10 XP</p>
                <p>
                  Ancient · {ancientChance(true)}% of Rare or better gear rolls
                </p>
                <HuntTarget w={w} apply={apply} hall={dragon ? -1 : i} />
                <p className="warGain">{gemHint(p.save, dragon ? -1 : i)}</p>
                <p>Goldsmith · {jewelProgress(p.save)}</p>
              </div>
              <div className="huntOptions">
                <CampaignPlan
                  w={w}
                  q={{ type: "neutral", attacker: 0, at, replay: true }}
                  title={v.name}
                  edit={(change) => {
                    const next = structuredClone(w);
                    change(next);
                    apply(next);
                  }}
                />
                <ReplaySite w={w} at={at} apply={apply} />
                <MasterHunt
                  w={w}
                  at={at}
                  hall={dragon ? -1 : i}
                  apply={apply}
                />
              </div>
            </article>
          );
        })
      ) : (
        <div className="huntEmpty">
          <h3>No hunts unlocked yet</h3>
          <p>
            Defeat the dragon or conquer the Frozen Cathedral, Necropolis or
            Ancient Forge. Each cleared site will appear here.
          </p>
        </div>
      )}
    </>
  );
}

function HuntTarget({ w, apply, hall }: Props & { hall: number }) {
  const save = w.sides[0].save,
    options = treasurePool(hall);
  const next = nextTreasure(save, hall),
    pinned = trackFor(save, hall)?.target;
  const [inspect, choose] = useState<typeof next>();
  const id = inspect ?? next;
  const piece = pieces.find((p) => p.id === id)!;
  return (
    <details className="huntRelic">
      <summary>
        <img alt="" fetchPriority="high" src={"/hoard/" + next + ".webp"} />
        <span>
          <small>
            {pinned
              ? "Chosen relic"
              : options.length > 1
                ? "Choose relic"
                : "Boss relic"}
          </small>
          <b>{hoardProgress(save, hall)}</b>
        </span>
      </summary>
      {options.length > 1 && (
        <div className="huntChoices" role="group" aria-label="Inspect relic">
          {options.map((key) => {
            const name = pieces.find((p) => p.id === key)!.name;
            return (
              <button
                key={key}
                title={name}
                aria-label={name}
                aria-pressed={id === key}
                onClick={() => choose(key)}
              >
                <img alt="" src={"/hoard/" + key + ".webp"} />
                {key === pinned && <Check size={14} />}
              </button>
            );
          })}
        </div>
      )}
      <p>
        <b>{piece.name}</b> · {piece.kind}
      </p>
      <p>
        <b>{piece.ability}</b> · {piece.effect}
      </p>
      {options.length > 1 && (
        <>
          <button
            className="huntPin"
            onClick={() => {
              const copy = structuredClone(w);
              targetTreasure(copy.sides[0].save, id);
              apply(copy);
              choose(undefined);
            }}
          >
            <Crosshair size={15} />
            {pinned === id ? "Return to automatic" : "Target " + piece.name}
          </button>
          <p>
            Applies to all{" "}
            {hall === -1 ? "dragon lairs" : halls[hall] + " sites"}. Your
            guarantee carries over.
          </p>
        </>
      )}
    </details>
  );
}
