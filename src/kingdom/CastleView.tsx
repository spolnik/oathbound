import { BuildingArt } from "./BuildingArt";
import { useEffect, useRef, useState } from "react";
import { Focus, Hammer, MapPin, Minus, Plus, RotateCcw, X } from "lucide-react";
import { keepId, tiers } from "./town";
import { canBuild, type World } from "./world";
import { capitalPlots } from "./capital";

export function CastleView({
  w,
  construct,
}: {
  w: World;
  construct: (id: number) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    tags = useRef<HTMLDivElement>(null);
  const scene = useRef<ReturnType<
    typeof import("./capitalScene").capitalScene
  > | null>(null);
  const [failed, fail] = useState(false),
    [plans, toggle] = useState(false),
    [selected, select] = useState(-1);
  const current = useRef(w);
  const pointer = useRef<{ id: number; x: number; y: number } | undefined>(
    undefined,
  );
  const project = w.sides[0].work?.id;
  const previousProject = useRef(project);
  useEffect(() => {
    if (project !== undefined && project !== previousProject.current)
      focus(project === keepId ? -1 : project);
    previousProject.current = project;
  }, [project]);
  const plots = capitalPlots(w);
  const target = plots[selected];
  useEffect(() => {
    current.current = w;
    scene.current?.update(w);
  }, [w, plans, selected]);
  useEffect(() => {
    let live = true;
    import("./capitalScene")
      .then(({ capitalScene }) => {
        if (live && ref.current && tags.current)
          scene.current = capitalScene(
            ref.current,
            current.current,
            tags.current,
          );
      })
      .catch((e) => {
        console.warn(e);
        if (live) fail(true);
      });
    return () => {
      live = false;
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);
  function focus(id = -1) {
    select(id);
    scene.current?.view(id);
  }
  if (failed)
    return (
      <span className="townFallback">
        3D view unavailable · Use the building list below
      </span>
    );
  return (
    <section className="capitalView" aria-label="Capital grounds">
      <canvas
        ref={ref}
        aria-label="3D capital"
        tabIndex={0}
        title="Drag to rotate and tilt"
        onPointerDown={(e) => {
          if (e.button !== 0 || pointer.current) return;
          pointer.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const prev = pointer.current;
          if (!prev || prev.id !== e.pointerId) return;
          scene.current?.rotate(e.clientX - prev.x, e.clientY - prev.y);
          prev.x = e.clientX;
          prev.y = e.clientY;
        }}
        onLostPointerCapture={(e) => {
          if (pointer.current?.id === e.pointerId) pointer.current = undefined;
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
      <div className="plotTags" ref={tags}>
        {plots.map((p) => (
          <button
            key={p.id}
            data-plot={p.id}
            data-state={p.active ? "building" : p.complete ? "built" : "empty"}
            hidden={selected !== -1 || (!plans && !p.active)}
            onClick={() => focus(p.id)}
          >
            {p.active ? <Hammer size={15} /> : p.complete ? "✓" : "+"} {p.name}
            {p.active && " · " + p.days + "d"}
          </button>
        ))}
      </div>
      <div className="townTools">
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
      </div>
      {target && (
        <div className="plotInfo">
          <BuildingArt id={target.id} />
          <div>
            <small>
              {target.active
                ? (target.complete ? "Upgrading · " : "Building · ") +
                  target.days +
                  (target.days === 1 ? " day left" : " days left")
                : target.complete
                  ? "Built · Tier " + tiers[target.level]
                  : "Vacant plot"}
            </small>
            <h3>{target.name}</h3>
            <span>
              {target.available && target.complete
                ? "Tier " + tiers[target.target] + " · "
                : ""}
              {target.benefit}
            </span>
            {!target.active && target.available && (
              <em>
                {target.gold} gold · {target.wood} wood · {target.stone} stone
              </em>
            )}
          </div>
          {!target.active && target.available && (
            <button
              className="secondary"
              disabled={!canBuild(w.sides[0], selected)}
              onClick={() => construct(selected)}
            >
              {target.complete ? "Upgrade" : "Build"} · {target.time}d
            </button>
          )}
          <button aria-label="Close plot" onClick={() => focus()}>
            <X size={18} />
          </button>
        </div>
      )}
    </section>
  );
}
