import { illustration, portrait as portraitStyle } from "./art";
import { useEffect, useRef, useState } from "react";
import {
  Volume2,
  Rotate3D,
  RotateCcw,
  ScanFace,
  Columns2,
  X,
  Maximize2,
  Box,
  Image,
} from "lucide-react";
import { previewVoice, stopVoice, getVolume } from "./music";
import { names } from "./game";

function Illustration({ id }: { id: number }) {
  return (
    <div
      className="fullKnight"
      role="img"
      aria-label={
        id === 16 ? "Ashwing the red dragon" : names[id] + " in armor"
      }
      style={illustration(id)}
    />
  );
}

export function Showcase({ id, hunt = false }: { id: number; hunt?: boolean }) {
  const take = useRef(0);
  useEffect(() => {
    take.current = 0;
    return stopVoice;
  }, [id]);
  const [mode, change] = useState(false);
  const [compare, expand] = useState(false);
  const [portrait, crop] = useState(false);
  const [rotating, rotate] = useState(false);
  const [error, warn] = useState(false);
  const [pending, setPending] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [zoomed, zoom] = useState(false);
  useEffect(() => {
    if (zoomed) artwork.current?.showModal();
  }, [zoomed]);
  const artwork = useRef<HTMLDialogElement>(null);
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
        data-framing={portrait ? "portrait" : "full"}
        data-rotating={rotating}
        onPointerDown={() => rotate(false)}
        onKeyDown={(e) => {
          if (e.key.startsWith("Arrow") || e.key === "Home") rotate(false);
        }}
        key={id}
        ref={canvas}
        tabIndex={0}
        aria-label={
          names[id] +
          " in 3D. Drag or use arrow keys to rotate and tilt. Home resets the view."
        }
      />
      {pending && (
        <small className="loadingModel" role="status">
          Loading {names[id]}…
        </small>
      )}
    </div>
  );
  if (hunt) {
    return (
      <div className={"huntView" + (mode ? " live" : "")}>
        {mode ? (
          model
        ) : (
          <img src="/ashwing-gallery.png" alt="Ashwing" className="huntArt" />
        )}
        <button
          className="huntToggle"
          onClick={() => change(!mode)}
          disabled={error}
        >
          {mode ? <Image size={16} /> : <Box size={16} />}
          {error ? "3D unavailable" : mode ? "Artwork" : "3D model"}
        </button>
      </div>
    );
  }
  const reset = (
    <button
      type="button"
      className="resetView"
      title="Reset view"
      aria-label="Reset view"
      onClick={() => {
        rotate(false);
        canvas.current?.dispatchEvent(new Event("resetview"));
      }}
    >
      <RotateCcw size={16} />
    </button>
  );
  const hint = <em>Drag to rotate and tilt · Double-click to zoom</em>;
  return (
    <div className="showcase">
      <div className="artModes">
        <button
          aria-pressed={!mode}
          onClick={() => {
            change(false);
            rotate(false);
          }}
        >
          <Image size={15} /> Artwork
        </button>
        <button
          aria-pressed={mode}
          disabled={error}
          onClick={() => change(true)}
        >
          <Box size={15} /> 3D model
        </button>
        {!mode && (
          <button
            className="compareButton"
            onClick={() => zoom(true)}
            aria-label="Enlarge artwork"
            title="Enlarge artwork"
          >
            <Maximize2 size={17} />
          </button>
        )}
        {mode && (
          <button
            className="compareButton"
            onClick={() => {
              rotate(false);
              expand(true);
            }}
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
        <button
          className="artViewport artPreview"
          aria-label={"View " + names[id] + " artwork"}
          onClick={() => zoom(true)}
        >
          <Illustration id={id} />
        </button>
      )}
      {zoomed && (
        <dialog
          onClose={() => zoom(false)}
          className="artZoom"
          ref={artwork}
          aria-label={names[id] + " artwork"}
          onClick={() => artwork.current?.close()}
        >
          {id === 16 ? (
            <img src="/ashwing-gallery.png" alt="Ashwing the red dragon" />
          ) : (
            <Illustration id={id} />
          )}
          <button aria-label="Close artwork">
            <X size={20} />
          </button>
        </dialog>
      )}
      {mode && !compare && (
        <div className="turntableControls">
          <button
            type="button"
            aria-pressed={portrait}
            onClick={() => crop(!portrait)}
          >
            <ScanFace size={15} />
            {portrait ? "Full length" : "Portrait"}
          </button>
          <button
            type="button"
            aria-pressed={rotating}
            onClick={() => rotate(!rotating)}
          >
            <Rotate3D size={16} />
            {rotating ? "Stop rotation" : "Rotate 360°"}
          </button>
          <button
            type="button"
            className="cry"
            disabled={pending}
            title={
              getVolume()
                ? "Play battle cry and signature motion"
                : "Sound muted · Preview signature motion"
            }
            aria-label="Battle cry"
            onClick={() => {
              crop(false);
              rotate(false);
              canvas.current?.scrollIntoView({
                block: "center",
                inline: "nearest",
              });
              canvas.current?.dispatchEvent(new Event("perform"));
              previewVoice(id, take.current++ % 2);
            }}
          >
            <Volume2 size={16} /> <span>Battle cry</span>
          </button>
          {reset}
        </div>
      )}
      {error && <em>3D requires WebGL 2.</em>}
      {compare && (
        <dialog
          ref={dialog}
          className={
            id === 16 && !portrait ? "inspectKnight wide" : "inspectKnight"
          }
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
            {reset}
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
                  className={
                    id === 16 ? "compareFace dragonPortrait" : "compareFace"
                  }
                  role="img"
                  aria-label={names[id] + " portrait"}
                  style={portraitStyle(id)}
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
