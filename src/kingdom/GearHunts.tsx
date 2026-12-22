import { CampaignPlan } from "./CampaignPlan";
import { ancientChance } from "../antiquity";
import { gemHint } from "../builds";
import { useRef } from "react";
import { createPortal } from "react-dom";
import { Swords, X } from "lucide-react";
import {
  attackPoints,
  gearSites,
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
import { names, sets, hoardProgress } from "../game";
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
export function GearHunts({ w, apply }: Props) {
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
        onClick={() => ref.current?.showModal()}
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
        <dialog className="huntBook" aria-label="Gear hunts" ref={ref}>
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
          {sites.length ? (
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
                      Ancient · {ancientChance(true)}% of Rare or better gear
                      rolls
                    </p>
                    <p>Bonus · {hoardProgress(p.save, dragon ? -1 : i)}</p>
                    <p className="warGain">
                      {gemHint(p.save, dragon ? -1 : i)}
                    </p>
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
        </dialog>,
        document.body,
      )}
    </>
  );
}
