import { useEffect, useRef, useState } from "react";
import { Columns2, X } from "lucide-react";
import { names } from "./game";

function Illustration({ id }: { id: number }) {
  return (
    <div
      className="fullKnight"
      role="img"
      aria-label={names[id] + " in armor"}
      style={{
        backgroundSize: id === 16 ? "contain" : undefined,
        backgroundRepeat: "no-repeat",
        backgroundImage:
          id === 16
            ? "url(/ashwing.webp)"
            : "url(/company-" + Math.floor(id / 4) + ".webp)",
        backgroundPosition:
          id === 16 ? "center" : ((id % 4) * 100) / 3 + "% center",
      }}
    />
  );
}

export function Showcase({ id }: { id: number }) {
  const [mode, change] = useState(false);
  const [compare, expand] = useState(false);
  const [portrait, crop] = useState(false);
  const [error, warn] = useState(false);
  const [pending, setPending] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!mode) return;
    if (compare) dialog.current?.showModal();
    let disposed = false;
    let stop = () => {};
    setPending(true);
    import("./arena/viewer")
      .then(async ({ viewer, prepareKnights }) => {
        await prepareKnights([id]);
        if (!disposed) {
          stop = viewer(canvas.current!, id);
          setPending(false);
        }
      })
      .catch((e) => {
        console.warn(e);
        if (!disposed) {
          warn(true);
          change(false);
          expand(false);
        }
      });
    return () => {
      disposed = true;
      stop();
    };
  }, [id, mode, compare]);

  const model = (
    <div className="artViewport">
      <canvas
        data-framing={compare && portrait ? "portrait" : "full"}
        key={id}
        ref={canvas}
        tabIndex={0}
        aria-label={names[id] + " in 3D. Drag or use arrow keys to rotate."}
      />
      {pending && (
        <small className="loadingModel" role="status">
          Loading {names[id]}…
        </small>
      )}
    </div>
  );
  const hint = <em>Drag to rotate · Double-click to zoom</em>;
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
        {mode && (
          <button
            className="compareButton"
            onClick={() => expand(true)}
            title="Compare artwork and 3D model"
            aria-label="Compare artwork and 3D model"
          >
            <Columns2 size={17} />
          </button>
        )}
      </div>
      {mode && !compare ? (
        model
      ) : (
        <div className="artViewport">
          <Illustration id={id} />
        </div>
      )}
      {mode && hint}
      {error && <em>3D requires WebGL 2.</em>}
      {compare && (
        <dialog
          ref={dialog}
          className="inspectKnight"
          aria-label={names[id] + " comparison"}
          onClose={() => expand(false)}
        >
          <div className="inspectionHeader">
            <h2>{names[id]}</h2>
            <button
              className="frameToggle"
              aria-pressed={portrait}
              onClick={() => crop(!portrait)}
            >
              {portrait ? "Full length" : "Portrait"}
            </button>
            <button
              aria-label="Close comparison"
              onClick={() => dialog.current?.close()}
            >
              <X />
            </button>
          </div>
          <div className={"inspectionPair" + (portrait ? " tight" : "")}>
            <div className="artViewport">
              {portrait ? (
                <div
                  className="compareFace"
                  role="img"
                  aria-label={names[id] + " portrait"}
                  style={
                    id === 16
                      ? {
                          backgroundImage: "url(/ashwing-face.webp)",
                          backgroundSize: "cover",
                        }
                      : {
                          backgroundPosition:
                            ((id % 4) * 100) / 3 +
                            "% " +
                            (Math.floor(id / 4) * 100) / 3 +
                            "%",
                        }
                  }
                />
              ) : (
                <Illustration id={id} />
              )}
            </div>
            {model}
          </div>
          {hint}
        </dialog>
      )}
    </div>
  );
}
