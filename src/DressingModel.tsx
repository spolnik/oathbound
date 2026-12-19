import { useEffect, useRef, useState } from "react";
import { names, type Gear } from "./game";
import { illustration } from "./art";
export function DressingModel({
  id,
  gear,
  active,
}: {
  id: number;
  gear: Gear[];
  active: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, show] = useState(false);
  const key = gear.map((g) => g.id).join(",");
  useEffect(() => {
    let alive = true,
      stop = () => {};
    show(false);
    if (active)
      import("./arena/viewer")
        .then(async ({ viewer, prepareKnights }) => {
          await prepareKnights([id]);
          if (!alive || !ref.current) return;
          stop = viewer(ref.current, id, undefined, false, gear);
          show(true);
        })
        .catch(() => {
          if (alive) show(false);
        });
    return () => {
      alive = false;
      stop();
    };
  }, [id, active, key]);
  return (
    <div
      className={"fullKnight" + (ready ? " fitted" : "")}
      role="img"
      aria-label={names[id] + " in armor"}
      style={ready ? undefined : illustration(id)}
    >
      {active && (
        <canvas
          tabIndex={0}
          aria-label={"Rotate " + names[id]}
          ref={ref}
          style={{ opacity: ready ? 1 : 0 }}
        />
      )}
    </div>
  );
}
