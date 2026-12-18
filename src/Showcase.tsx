import { useEffect, useRef, useState } from "react";
import { names } from "./game";
export function Showcase({ id }: { id: number }) {
  const [mode, change] = useState(false);
  const [error, warn] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!mode) return;
    let disposed = false;
    let stop = () => {};
    import("./arena/viewer")
      .then(({ viewer }) => {
        if (!disposed) stop = viewer(canvas.current!, id);
      })
      .catch((e) => {
        console.warn(e);
        if (!disposed) {
          warn(true);
          change(false);
        }
      });
    return () => {
      disposed = true;
      stop();
    };
  }, [id, mode]);
  return (
    <div className="showcase">
      <div className="artModes">
        <button aria-pressed={!mode} onClick={() => change(false)}>
          Artwork
        </button>
        <button
          aria-pressed={mode}
          disabled={error}
          onClick={() => change(true)}
        >
          3D model
        </button>
      </div>
      <div className="artViewport">
        {mode ? (
          <canvas
            ref={canvas}
            tabIndex={0}
            aria-label={names[id] + " in 3D. Drag or use arrow keys to rotate."}
          />
        ) : (
          <div
            className="fullKnight"
            key={id}
            role="img"
            aria-label={names[id] + " in armor"}
            style={{
              backgroundImage: "url(/company-" + Math.floor(id / 4) + ".webp)",
              backgroundPosition: ((id % 4) * 100) / 3 + "% center",
            }}
          />
        )}
      </div>
      {mode && <em>Drag to rotate · Double-click to zoom</em>}
      {error && <em>3D requires WebGL 2.</em>}
    </div>
  );
}
