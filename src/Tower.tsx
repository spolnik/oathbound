import { useLayoutEffect, useRef } from "react";
import {
  ChevronsUp,
  ChevronsDown,
  Check,
  Skull,
  LockKeyhole,
  Swords,
  Castle,
} from "lucide-react";
import { type Save, names } from "./game";
import { encounter, limit, progress, frontier } from "./modes";
import { Face } from "./ui";
import "./tower.css";

export function Tower({
  save,
  stage,
  select,
}: {
  save: Save;
  stage: number;
  select: (s: number) => void;
}) {
  const count = limit("Tower"),
    completed = progress(save, "Tower"),
    current = frontier(save, "Tower");
  const list = useRef<HTMLDivElement>(null);
  const mounted = useRef(false);
  useLayoutEffect(() => {
    const rail = list.current!;
    const active = rail.querySelector<HTMLButtonElement>(
      "[aria-pressed=true]",
    )!;
    const animate =
      mounted.current &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches;
    rail.scrollTo({
      top: active.offsetTop - (rail.clientHeight - active.offsetHeight) / 2,
      behavior: animate ? "smooth" : "instant",
    });
    mounted.current = true;
  }, [stage]);
  const section = Math.floor(stage / 10);
  return (
    <>
      <div
        className="spire"
        style={{
          backgroundPosition:
            "65% " + (100 - (100 * stage) / (count - 1)) + "%",
        }}
      />
      <div className="towerRoute" aria-hidden="true">
        <div className="spireLine">
          <div style={{ height: completed + "%" }} />
        </div>
        <span
          className="spireMarker"
          style={{ bottom: (stage / (count - 1)) * 100 + "%" }}
        >
          <Castle size={18} />
          {stage + 1}
        </span>
      </div>
      <div className="ascent">
        <div className="towerTitle">
          <small>Gems for summons</small>
          <h1>Tower of Oaths</h1>
          <span>
            {completed} / {count} floors cleared
          </span>
        </div>
        <div className="floorControls">
          <button
            aria-label="Previous Floor group"
            disabled={section === 0}
            onClick={() => select(section * 10 - 1)}
          >
            <ChevronsDown size={18} />
          </button>
          <select
            aria-label="Floor range"
            value={section}
            onChange={(e) => select(Number(e.target.value) * 10)}
          >
            {Array.from({ length: count / 10 }, (_, i) => (
              <option key={i} value={i}>
                Floors {i * 10 + 1}–{i * 10 + 10}
              </option>
            ))}
          </select>
          <button
            aria-label="Next Floor group"
            disabled={section === 9}
            onClick={() => select((section + 1) * 10)}
          >
            <ChevronsUp size={18} />
          </button>
        </div>
        <div
          className="towerFloors"
          ref={list}
          role="group"
          aria-label="Tower floors"
        >
          {Array.from({ length: count }, (_, index) => {
            const n = count - index - 1;
            const { boss, foes, lv, title } = encounter(save, "Tower", n);
            const Mark =
              n < completed ? Check : n > completed ? LockKeyhole : Swords;
            return (
              <button
                key={n}
                className={
                  "landing" +
                  (boss ? " guardian" : "") +
                  (n > completed ? " sealed" : "") +
                  (n === completed ? " frontier" : "")
                }
                aria-label={title}
                aria-pressed={stage === n}
                onClick={() => select(n)}
                title={title + " · " + foes.map((id) => names[id]).join(", ")}
              >
                <span className="floorSeal">
                  <Mark size={16} />
                </span>
                <span className="floorName">
                  <b>{title}</b>
                  <span>
                    {boss ? (
                      <>
                        <Skull size={12} /> Boss ·{" "}
                      </>
                    ) : null}
                    Lv. {lv}
                  </span>
                </span>
                <span className="sentries">
                  {foes.map((id, i) => (
                    <Face key={i} id={id} />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
        <button
          className="returnToFloor"
          onClick={() => {
            select(current);
            if (stage === current)
              list.current
                ?.querySelector("button[aria-pressed=true]")
                ?.scrollIntoView({ block: "nearest" });
          }}
        >
          <Castle size={16} />{" "}
          {completed === count ? "Summit" : "Current floor"} · {current + 1}
        </button>
      </div>
    </>
  );
}
