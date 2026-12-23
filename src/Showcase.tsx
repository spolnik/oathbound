import { finishKey } from "./enamel";
import { illustration, portrait as portraitStyle } from "./art";
import { LoadingBadge } from "./SceneLoading";
import { kit } from "./abilities";
import {
  useImperativeHandle,
  useLayoutEffect,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  Swords,
  Eye,
  EyeOff,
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
import {
  previewSkill,
  previewVoice,
  stopBattleAudio,
  getVolume,
} from "./music";
import { names, drake, wyvern } from "./game";

const gearPreference = "oathbound.gallery.hideGear";
function readGearPreference() {
  try {
    return localStorage.getItem(gearPreference) === "true";
  } catch {
    return false;
  }
}

function Illustration({ id }: { id: number }) {
  return (
    <div
      className="fullKnight"
      role="img"
      aria-label={
        id === wyvern
          ? "Vesperwing the poison wyvern"
          : id === 16
            ? "Ashwing the red dragon"
            : names[id] + " in armor"
      }
      style={illustration(id)}
    />
  );
}

export function Showcase({
  id,
  hunt = false,
  black = false,
  gear = [],
  preview,
}: {
  id: number;
  hunt?: boolean;
  black?: boolean;
  gear?: import("./game").Gear[];
  preview?: React.Ref<(index: number) => void>;
}) {
  const take = useRef(0);
  useEffect(() => {
    take.current = 0;
    return stopBattleAudio;
  }, [id]);
  const [mode, change] = useState(false);
  const [compare, expand] = useState(false);
  const [portrait, crop] = useState(false);
  const [stance, setStance] = useState(false);
  const [hideGear, setHideGear] = useState(readGearPreference);
  function toggleGear() {
    setHideGear(!hideGear);
    try {
      localStorage.setItem(gearPreference, String(!hideGear));
    } catch {
      // The preview still works when storage is disabled.
    }
  }
  const [rotating, rotate] = useState(false);
  const [failedId, warn] = useState<number>();
  const error = failedId === id;
  const [pending, setPending] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const request = useRef<number | null>(null);
  const timers = useRef<number[]>([]);
  function cancel() {
    timers.current.forEach((n) => window.clearTimeout(n));
    timers.current = [];
    request.current = null;
    stopBattleAudio();
  }
  function perform(index: number, cry?: number, loaded = false) {
    cancel();
    crop(false);
    rotate(false);
    if (!loaded && (!mode || pending)) {
      request.current = index;
      change(true);
      return;
    }
    const el = canvas.current;
    el?.scrollIntoView({ block: "center", inline: "nearest" });
    el?.dispatchEvent(new CustomEvent("perform", { detail: index }));
    const skill = kit(id)[index];
    if (skill.cooldown) previewVoice(id, cry ?? Number(!!skill.effect));
    timers.current = [
      window.setTimeout(() => previewSkill(id, index, false), 425),
      window.setTimeout(() => previewSkill(id, index, true), 980),
    ];
  }
  useImperativeHandle(preview, () => (index) => perform(index));
  const [zoomed, zoom] = useState(false);
  useEffect(() => {
    if (zoomed) artwork.current?.showModal();
  }, [zoomed]);
  const artwork = useRef<HTMLDialogElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    if (!mode) return;
    warn(undefined);
    if (compare) dialog.current?.showModal();
    let disposed = false;
    let stop = () => {};
    setPending(true);
    import("./arena/viewer")
      .then(async ({ viewer, prepareKnights }) => {
        if (disposed) return;
        if (!(await prepareKnights([id], gear)))
          throw Error("Model unavailable: " + names[id]);
        if (!disposed) {
          stop = viewer(canvas.current!, id, undefined, black, gear);
          setPending(false);
          if (request.current !== null)
            perform(request.current, undefined, true);
        }
      })
      .catch((e) => {
        console.warn(e);
        if (!disposed) {
          setPending(false);
          warn(id);
          change(false);
          expand(false);
        }
      });
    return () => {
      disposed = true;
      cancel();
      stop();
    };
  }, [id, mode, compare, black, gear.map((g) => finishKey(g)).join(",")]);

  const model = (
    <div className="artViewport" aria-busy={pending}>
      <canvas
        data-framing={portrait ? "portrait" : "full"}
        data-stance={stance && !portrait}
        data-rotating={rotating}
        data-hide-gear={hideGear}
        onPointerDown={() => rotate(false)}
        onKeyDown={(e) => {
          if (e.key.startsWith("Arrow") || e.key === "Home") rotate(false);
        }}
        key={id}
        ref={canvas}
        style={{ opacity: pending ? 0 : 1 }}
        tabIndex={pending ? -1 : 0}
        aria-label={
          names[id] +
          " in 3D. Drag or use arrow keys to rotate and tilt. Home resets the view."
        }
      />
      {gear.length > 0 && !hunt && (
        <button
          type="button"
          className="gearToggle"
          onClick={toggleGear}
          title={
            hideGear
              ? "Preview equipped gear"
              : "Show the original model without custom gear"
          }
          aria-description="Gallery preview only. Equipped items stay on the knight."
        >
          {hideGear ? <Eye size={16} /> : <EyeOff size={16} />}
          {hideGear ? "Show gear" : "Hide gear"}
        </button>
      )}
      {!hunt && !portrait && (
        <button
          type="button"
          className="stanceToggle"
          aria-pressed={stance}
          onClick={() => setStance(!stance)}
        >
          <Swords size={16} /> Battle stance
        </button>
      )}
      {pending && (
        <>
          <div className="modelPoster" aria-hidden="true">
            <span className="artWash" style={illustration(id)} />
            <Illustration id={id} />
          </div>
          <LoadingBadge>Loading {names[id]}…</LoadingBadge>
        </>
      )}
    </div>
  );
  if (hunt) {
    return (
      <div className={"huntView" + (mode ? " live" : "")}>
        {mode ? (
          model
        ) : (
          <img
            src="/ashwing-gallery.png"
            alt={black ? "Black Ashwing" : "Ashwing"}
            className="huntArt"
          />
        )}
        <button className="huntToggle" onClick={() => change(!mode)}>
          {mode ? <Image size={16} /> : <Box size={16} />}
          {error ? "Retry 3D" : mode ? "Artwork" : "3D model"}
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
        <button aria-pressed={mode} onClick={() => change(true)}>
          <Box size={15} /> {error ? "Retry 3D" : "3D model"}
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
          <span className="artWash" style={illustration(id)} aria-hidden />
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
          {drake(id) ? (
            <img
              src={id === wyvern ? "/wyvern.webp" : "/ashwing-gallery.png"}
              alt={names[id]}
            />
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
              perform(kit(id).length - 1, take.current++ % 2);
            }}
          >
            <Volume2 size={16} /> <span>Battle cry</span>
          </button>
          {reset}
        </div>
      )}
      {error && <em role="status">Couldn’t load {names[id]} in 3D.</em>}
      {compare && (
        <dialog
          ref={dialog}
          className={
            drake(id) && !portrait ? "inspectKnight wide" : "inspectKnight"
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
                    drake(id) ? "compareFace dragonPortrait" : "compareFace"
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
