import { useRef, useState, useEffect } from "react";
import { Hammer, ChevronRight, Check, Lock, X } from "lucide-react";
import {
  academies,
  branches,
  districtCost,
  districtPlan,
  districtText,
  commissionDistrict,
} from "./academy";
import { houses, readSociety } from "./economy";
import { styleOf, styles } from "./wardStyle";
import { seals, scenes } from "./banners";
import { tiers } from "./town";
import type { World } from "./world";
import type { Path } from "./traditions";
import "./academy.css";

function DistrictInspection({
  city,
  tier,
  path,
  close,
}: {
  city: number;
  tier: number;
  path: Path;
  close: () => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState("Lighting the district…");
  const [forceWebGL, setForceWebGL] = useState(false);
  useEffect(() => {
    const ctrl = new AbortController();
    const canvas = ref.current!;
    function lost() {
      if (ctrl.signal.aborted) return;
      ctrl.abort();
      if (forceWebGL || canvas.dataset.backend === "WebGL 2 fallback") {
        setStatus("3D unavailable · Return to the illustrated plans");
        return;
      }
      // A canvas previously bound to WebGPU cannot acquire a WebGL context.
      setStatus("Relighting the district…");
      setForceWebGL(true);
    }
    canvas.addEventListener("webglcontextlost", lost, { signal: ctrl.signal });
    import("./academyViewer")
      .then(({ inspectAcademy }) => {
        if (!ctrl.signal.aborted)
          return inspectAcademy(
            canvas,
            city,
            path,
            tier,
            ctrl.signal,
            false,
            true,
            { forceWebGL, lost },
          );
      })
      .then((backend) => {
        if (backend && !ctrl.signal.aborted)
          setStatus(backend + " · Drag to rotate");
      })
      .catch(lost);
    return () => ctrl.abort();
  }, [city, tier, path, forceWebGL]);
  return (
    <div className="districtInspection">
      <canvas
        key={forceWebGL ? "fallback" : "auto"}
        ref={ref}
        aria-label="Rotating district model"
      />
      <small role="status">{status}</small>
      <button onClick={close}>Back to plans</button>
    </div>
  );
}
export function DistrictChoice({
  w,
  edit,
  compact = false,
  onBuild,
}: {
  w: World;
  edit: (fn: (next: World) => void) => void;
  compact?: boolean;
  onBuild?: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const p = w.sides[0],
    e = readSociety(w, 0),
    house = e.house,
    Seal = seals[house];
  const school = academies[house],
    current = e.district ?? p.work?.district;
  const { level, available, reason } = districtPlan(w, 0);
  const [inspect, show] = useState(false);
  const [selected, select] = useState<Path>();
  const tier = Math.max(1, level);
  const city = styles[styleOf(w.chapter, house)].name;
  const { gold, stone, wood, time } = districtCost;
  const status = p.work?.district
    ? "Ready day " + p.work.ready
    : e.district
      ? "In service"
      : reason;
  const pick = current ?? selected;
  function begin() {
    if (!pick || !available) return;
    edit((next) => {
      if (commissionDistrict(next, 0, pick)) {
        ref.current?.close();
        onBuild?.();
      }
    });
  }
  return (
    <>
      <button
        className="districtInvite"
        data-compact={compact}
        data-open={available}
        aria-haspopup="dialog"
        onClick={() => {
          select(undefined);
          ref.current?.showModal();
        }}
      >
        <Seal size={20} />
        <span>
          <b>{current ? school[current].name : "Academy district"}</b>
          {!compact && (
            <small>
              {current
                ? e.district
                  ? districtText(house, current, tier)
                  : status
                : (status ??
                  "Choose a permanent district for " + houses[house].name)}
            </small>
          )}
        </span>
        <ChevronRight size={17} />
      </button>
      <dialog
        ref={ref}
        className="districtPicker"
        aria-label="Academy district"
        onClose={() => show(false)}
      >
        <div
          className="districtSky"
          style={{
            backgroundImage:
              "linear-gradient(90deg,#0a1422f5,#13161f69),url(/" +
              scenes[house] +
              ".webp)",
          }}
        >
          <button
            aria-label="Close districts"
            onClick={() => ref.current?.close()}
          >
            <X size={20} />
          </button>
          <strong>
            <Seal size={16} /> {houses[house].name} ·{" "}
            {level ? "Academy " + tiers[level] : "Academy plans"}
          </strong>
          <h2>
            {inspect && pick
              ? school[pick].name
              : current
                ? school[current].name
                : "Choose a district"}
          </h2>
          <p>
            {inspect && pick
              ? districtText(house, pick, tier)
              : current
                ? status
                : "Build one for the entire campaign. Its power grows with your Academy."}
          </p>
        </div>
        {inspect && pick ? (
          <DistrictInspection
            city={styleOf(w.chapter, house)}
            tier={tier}
            path={pick}
            close={() => show(false)}
          />
        ) : (
          <>
            <div className="districtCards">
              {branches.map((path) => {
                const chosen = pick === path,
                  blocked = !!current && !chosen;
                return (
                  <button
                    key={path}
                    aria-pressed={chosen}
                    disabled={!!current}
                    data-blocked={blocked}
                    onClick={() => select(path)}
                  >
                    <div
                      className="districtModel"
                      role="img"
                      aria-label={school[path].name + " model"}
                      style={{
                        backgroundImage:
                          "url(/atlas/" + city + "-academy.webp)",
                        backgroundPosition:
                          (tier - 1) * 50 +
                          "% " +
                          (path === "civic" ? "top" : "bottom"),
                      }}
                    />
                    <strong>
                      {chosen ? (
                        <Check size={15} />
                      ) : blocked ? (
                        <Lock size={14} />
                      ) : null}
                      {path === "civic" ? "Commerce" : "Warfare"}
                    </strong>
                    <h3>{school[path].name}</h3>
                    <p>{districtText(house, path, tier)}</p>
                  </button>
                );
              })}
            </div>
            {pick && (
              <button className="inspectAcademy" onClick={() => show(true)}>
                Inspect {school[pick].name} in 3D
              </button>
            )}
            {!current && (
              <div className="districtPrice">
                <div>
                  <span data-short={p.save.gold < gold}>{gold} gold</span> ·{" "}
                  <span data-short={p.wood < wood}>{wood} wood</span> ·{" "}
                  <span data-short={p.stone < stone}>{stone} stone</span> ·{" "}
                  {time} days
                </div>
                <button disabled={!available || !pick} onClick={begin}>
                  <Hammer size={16} />
                  {reason ??
                    (pick ? "Build " + school[pick].name : "Select a district")}
                </button>
              </div>
            )}
          </>
        )}
      </dialog>
    </>
  );
}
