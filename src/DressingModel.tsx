import { finishKey } from "./enamel";
import { LoadingBadge } from "./SceneLoading";
import { useLayoutEffect, useRef, useState } from "react";
import { Box, Image } from "lucide-react";
import { names, gearSlots, gearName, isJewel, type Gear } from "./game";
import { illustration } from "./art";
const preference = "oathbound.knightView";
function savedView() {
  try {
    const view = localStorage.getItem(preference);
    if (view === "3D" || view === "Portrait") return view;
  } catch {
    // The switch also works without persistent browser storage.
  }
}

export function DressingModel({
  id,
  gear,
  active: default3D,
}: {
  id: number;
  gear: Gear[];
  active: boolean;
}) {
  const [view, setView] = useState(savedView);
  const active = view ? view === "3D" : default3D;
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, show] = useState(false);
  const key = gear.map((g) => g.slot + "-" + finishKey(g)).join(",");
  const [canInspect, setCanInspect] = useState(false);
  const [detail, focus] = useState<number>();
  const jewels = gear.filter(isJewel).sort((a, b) => a.slot - b.slot);
  useLayoutEffect(() => {
    let alive = true,
      stop = () => {};
    show(false);
    focus(undefined);
    setFailed(false);
    if (active)
      import("./arena/viewer")
        .then(async ({ viewer, prepareKnights }) => {
          await prepareKnights([id], gear);
          if (!alive || !ref.current) return;
          stop = viewer(ref.current, id, undefined, false, gear);
          setCanInspect(ref.current.dataset.model === "blender");
          show(true);
        })
        .catch(() => {
          if (alive) setFailed(true);
        });
    return () => {
      alive = false;
      stop();
    };
  }, [id, active, key]);
  const fitted = active && ready;
  return (
    <>
      <div
        className={"fullKnight" + (fitted ? " fitted" : "")}
        role={fitted ? undefined : "img"}
        aria-label={names[id] + " in armor"}
        style={fitted ? undefined : illustration(id)}
      >
        {active && !failed && (
          <canvas
            tabIndex={ready ? 0 : -1}
            aria-description="Drag or use arrow keys to rotate. Double-click to zoom. Home resets the view."
            aria-label={"Rotate " + names[id]}
            ref={ref}
            data-jewel={detail}
            onKeyDown={(e) => {
              if (e.key === "Escape") focus(undefined);
            }}
            style={{ opacity: ready ? 1 : 0 }}
          />
        )}
      </div>
      {fitted && canInspect && jewels.length > 0 && (
        <div className="jewelView" role="group" aria-label="Inspect jewelry">
          {jewels.map((item) => (
            <button
              key={item.slot}
              aria-pressed={detail === item.slot}
              aria-label={
                "Inspect " + gearSlots[item.slot] + " · " + gearName(item)
              }
              title={detail === item.slot ? "Show full knight" : gearName(item)}
              onClick={() =>
                focus(detail === item.slot ? undefined : item.slot)
              }
            >
              {gearSlots[item.slot]}
            </button>
          ))}
          {detail !== undefined && (
            <button
              aria-label="Show full knight"
              onClick={() => focus(undefined)}
            >
              ×
            </button>
          )}
        </div>
      )}
      <div className="knightView" role="group" aria-label="Knight view">
        {(["Portrait", "3D"] as const).map((label) => (
          <button
            key={label}
            aria-pressed={label === (active && !failed ? "3D" : "Portrait")}
            onClick={() => {
              setView(label);
              try {
                localStorage.setItem(preference, label);
              } catch {
                // Keep the selection for the current screen.
              }
            }}
            disabled={label === "3D" && failed}
            title={
              label === "3D"
                ? "Drag to rotate · Double-click to zoom"
                : "Full portrait"
            }
          >
            {label === "3D" ? <Box size={15} /> : <Image size={15} />}
            {label}
          </button>
        ))}
      </div>
      {active && !ready && !failed && (
        <LoadingBadge>Loading {names[id]}…</LoadingBadge>
      )}
      {active && failed && (
        <span className="knightViewStatus" role="status">
          3D unavailable
        </span>
      )}
    </>
  );
}
