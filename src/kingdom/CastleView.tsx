import { repairDays, repairHint } from "./capitalRepairs";
import { SceneLoading } from "../SceneLoading";
import { CapitalPainting } from "./CapitalPainting";
import { DistrictChoice } from "./DistrictChoice";
import { academyId } from "./academy";
import { WorkshopButton } from "./Workshop";
import { useEffect, useRef, useState } from "react";
import {
  Eye,
  Focus,
  Hammer,
  MapPin,
  Minus,
  Maximize,
  Minimize,
  Plus,
  RotateCcw,
  X,
} from "lucide-react";
import { buildingBenefit, keepId, tierNames, tiers } from "./town";
import { canBuild, type World } from "./world";
import { capitalPlots, shortfalls, regionalBenefit } from "./capital";

export function CastleView({
  w,
  construct,
  edit,
  inspect,
  locate,
}: {
  w: World;
  edit: (fn: (next: World) => void) => void;
  locate: (id: number) => void;
  construct: (id: number) => void;
  inspect: (id: number, tier: number) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    tags = useRef<HTMLDivElement>(null);
  const scene = useRef<ReturnType<
    typeof import("./capitalScene").capitalScene
  > | null>(null);
  const [failed, fail] = useState(false),
    [ready, setReady] = useState(false),
    [expanded, setExpanded] = useState(false),
    [preview, setPreview] = useState(false),
    [plans, toggle] = useState(false),
    [selected, select] = useState(-1);
  const current = useRef(w);
  const pointer = useRef<
    { id: number; x: number; y: number; distance: number } | undefined
  >(undefined);
  const project = w.sides[0].work?.id;
  const previousProject = useRef(project);
  useEffect(() => {
    if (project !== undefined && project !== previousProject.current)
      focus(project === keepId ? -1 : project);
    previousProject.current = project;
  }, [project]);
  const plots = capitalPlots(w);
  const target = plots[selected];
  const extra = target && regionalBenefit(w, target.id, target.target);
  const lord = w.sides[0];
  const gateDays = repairDays(lord, w.day, keepId);
  const missing =
    target?.available && !target.active ? shortfalls(w, target) : [];
  const ghost = preview && target?.available && !target.active ? selected : -1;
  useEffect(() => {
    current.current = w;
    scene.current?.update(w, ghost);
  }, [w, plans, selected, ghost]);
  useEffect(() => {
    if (failed) return;
    let live = true;
    const surface = ref.current!;
    const fallback = () => {
      if (!live) return;
      setReady(false);
      fail(true);
    };
    surface.addEventListener("webglcontextlost", fallback);
    const timeout = window.setTimeout(fallback, 25000);
    import("./capitalScene")
      .then(({ capitalScene }) => {
        if (live && ref.current && tags.current) {
          scene.current = capitalScene(
            ref.current,
            current.current,
            tags.current,
            () => {
              clearTimeout(timeout);
              if (live) setReady(true);
            },
            fallback,
          );
        }
      })
      .catch((e) => {
        console.warn(e);
        if (live) fail(true);
      });
    return () => {
      live = false;
      clearTimeout(timeout);
      surface.removeEventListener("webglcontextlost", fallback);
      scene.current?.dispose();
      scene.current = null;
    };
  }, [failed]);
  useEffect(() => {
    const sync = () =>
      setExpanded(
        !!document.fullscreenElement &&
          document.fullscreenElement === tags.current?.closest(".keepVista"),
      );
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  function focus(id = -1) {
    setPreview(false);
    select(id);
    scene.current?.view(id);
  }
  return (
    <section
      className="capitalView"
      aria-label="Capital grounds"
      data-selected={selected}
      data-preview={ghost}
      onKeyDown={(e) => {
        if (e.key === "Escape" && selected !== -1) focus();
      }}
    >
      {failed ? (
        <CapitalPainting
          w={w}
          selected={selected}
          ghost={ghost}
          ready={setReady}
          labels={tags}
          plans={plans}
        />
      ) : (
        <canvas
          ref={ref}
          aria-label="3D capital"
          tabIndex={ready ? 0 : -1}
          title="Drag to rotate and tilt"
          onPointerDown={(e) => {
            if (e.button !== 0 || pointer.current) return;
            pointer.current = {
              id: e.pointerId,
              x: e.clientX,
              y: e.clientY,
              distance: 0,
            };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const prev = pointer.current;
            if (!prev || prev.id !== e.pointerId) return;
            prev.distance += Math.hypot(e.clientX - prev.x, e.clientY - prev.y);
            if (prev.distance > 5)
              scene.current?.rotate(e.clientX - prev.x, e.clientY - prev.y);
            prev.x = e.clientX;
            prev.y = e.clientY;
          }}
          onPointerUp={(e) => {
            const prev = pointer.current;
            if (!prev || prev.id !== e.pointerId || prev.distance > 5) return;
            const id = scene.current?.pick(e.clientX, e.clientY);
            if (id !== undefined) focus(id);
          }}
          onLostPointerCapture={(e) => {
            if (pointer.current?.id === e.pointerId)
              pointer.current = undefined;
          }}
          onKeyDown={(e) => {
            const v = scene.current;
            if (e.key === "ArrowLeft") v?.rotate(-20, 0);
            else if (e.key === "ArrowRight") v?.rotate(20, 0);
            else if (e.key === "ArrowUp") v?.rotate(0, 12);
            else if (e.key === "ArrowDown") v?.rotate(0, -12);
            else if (e.key === "+" || e.key === "=") v?.scale(1.22);
            else if (e.key === "-") v?.scale(0.82);
            else if (e.key === "Home" || e.key === "Escape") focus();
            else return;
            e.preventDefault();
          }}
        />
      )}
      {!ready && <SceneLoading chapter={w.chapter} castle />}
      {!!gateDays && selected === -1 && (
        <span className="gateRecovery">Keep gate · Repairs {gateDays}d</span>
      )}
      <div className="plotTags" ref={tags} hidden={!ready}>
        {plots.map((p) => (
          <button
            key={p.id}
            data-plot={p.id}
            data-state={
              p.repair
                ? "repair"
                : p.active
                  ? "building"
                  : p.complete
                    ? "built"
                    : "empty"
            }
            hidden={
              selected !== -1 ||
              (!plans && !p.active && !p.repair && p.complete)
            }
            title={p.repair ? repairHint(p.repair) : p.name}
            aria-label={
              p.repair
                ? p.name + " · Repairs " + p.repair + "d"
                : p.active
                  ? p.name + " · " + p.days + "d"
                  : p.name
            }
            className={plans || p.active || p.repair ? "" : "plotPin"}
            data-affordable={canBuild(lord, p.id)}
            onClick={() => focus(p.id)}
          >
            {p.active || p.repair ? (
              <Hammer size={15} />
            ) : p.complete ? (
              "✓"
            ) : (
              <Plus size={14} />
            )}{" "}
            {(plans || p.active || !!p.repair) && p.name}
            {p.repair
              ? " · " + p.repair + "d"
              : p.active && " · " + p.days + "d"}
          </button>
        ))}
      </div>
      <div className="townTools" hidden={!ready}>
        <button
          title="Show building plots"
          aria-pressed={plans}
          onClick={() => {
            focus();
            toggle(!plans);
          }}
        >
          <MapPin size={16} /> Plots
        </button>
        {!failed && (
          <>
            <button
              aria-label="Rotate town"
              onClick={() => scene.current?.rotate(40, 0)}
            >
              <RotateCcw />
            </button>
            <button
              aria-label="Zoom into town"
              onClick={() => scene.current?.scale(1.22)}
            >
              <Plus />
            </button>
            <button
              aria-label="Zoom out of town"
              onClick={() => scene.current?.scale(0.82)}
            >
              <Minus />
            </button>
            <button aria-label="Reset town view" onClick={() => focus()}>
              <Focus />
            </button>
          </>
        )}
        {document.fullscreenEnabled && (
          <button
            aria-label={expanded ? "Exit full screen" : "Full screen castle"}
            onClick={(e) => {
              if (expanded) void document.exitFullscreen();
              else
                void e.currentTarget.closest(".keepVista")?.requestFullscreen();
            }}
          >
            {expanded ? <Minimize /> : <Maximize />}
          </button>
        )}
      </div>
      {target && (
        <div
          className="plotInfo"
          role="region"
          aria-label={target.name + " plans"}
        >
          <WorkshopButton
            plot={target}
            preview={ghost === selected}
            inspect={inspect}
          />
          <div className="plotDetails">
            <small>
              {target.active
                ? (target.complete && !lord.work?.district
                    ? "Upgrading · "
                    : "Building · ") +
                  target.days +
                  (target.days === 1 ? " day left" : " days left")
                : target.complete
                  ? "Built · Tier " + tiers[target.level]
                  : "Vacant plot"}
            </small>
            <h3>{target.name}</h3>
            {!!target.repair && (
              <span className="siegeStatus">{repairHint(target.repair)}</span>
            )}
            {target.complete && target.available && (
              <span className="currentGain">
                Tier {tiers[target.level]} ·{" "}
                {buildingBenefit(target.id, target.level)}
              </span>
            )}
            <span className="futureGain">
              {target.available && target.complete
                ? "Tier " + tiers[target.target] + " · "
                : ""}
              {target.benefit}
              {extra && " · " + extra}
            </span>
            {target.active ? (
              <>
                <progress
                  max={target.time}
                  value={target.time - target.days}
                  aria-label="Construction progress"
                />
                <em>Ready day {lord.work?.ready}</em>
              </>
            ) : target.available ? (
              <>
                <em>
                  {target.gold} gold · {target.wood} wood · {target.stone} stone
                </em>
                {lord.work ? (
                  <em>Builders busy until day {lord.work.ready}</em>
                ) : (
                  !missing.length && <em>Ready day {w.day + target.time}</em>
                )}
                {missing.map(({ resource, source, site, amount }) => (
                  <div key={resource} className="needResource">
                    Need {amount} {resource}
                    {source === undefined ? (
                      " · Scout for a " + site.toLowerCase()
                    ) : (
                      <button
                        type="button"
                        className="link"
                        onClick={() => locate(source)}
                      >
                        <MapPin size={12} />
                        {site}
                      </button>
                    )}
                  </div>
                ))}
              </>
            ) : target.level < 3 ? (
              <em>
                Requires {tierNames[target.level + 1]} for tier{" "}
                {tiers[target.level + 1]}.
              </em>
            ) : (
              <em>Fully upgraded</em>
            )}
          </div>
          {selected === academyId && !target.active && (
            <DistrictChoice w={w} edit={edit} compact />
          )}
          {!target.active && target.available && (
            <div className="plotActions">
              <button
                type="button"
                className="previewPlan"
                aria-pressed={preview}
                onClick={() => setPreview(!preview)}
              >
                <Eye size={15} />
                {preview ? "Hide preview" : "Preview"}
              </button>
              <button
                className="secondary"
                disabled={!canBuild(lord, selected)}
                onClick={() => construct(selected)}
              >
                {target.complete ? "Upgrade" : "Build"} · {target.time}d
              </button>
            </div>
          )}
          <button aria-label="Close plot" onClick={() => focus()}>
            <X size={18} />
          </button>
        </div>
      )}
    </section>
  );
}
