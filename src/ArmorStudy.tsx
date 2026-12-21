import { useState, useRef, useEffect, type ReactNode } from "react";
import { RotateCw, Shield, Swords } from "lucide-react";
import { illustration } from "./art";
import { armors, styles } from "./armor";
import { type Gear, names, sets, rarity } from "./game";
import { setText } from "./forge";

const history = {
  bastion:
    "The gate watch wears a castle’s battlements on the brow. Three ribs brace the steel over the spine.",
  kite: "Windriders fold five feathers along each temple. A second pair of wings sweeps back from the shoulders.",
  spire:
    "The high arches of the Frozen Cathedral echo in the cut of each vent and the points of the crown.",
  dawn: "Sun priests once wore these rays to catch the first light after a night on watch.",
  eclipse:
    "The crescent on the back echoes the horns of the helm. Each breath passes between four pairs of fangs.",
  pyre: "Smiths from the Ancient Forge set shards of black iron into the pauldrons while the metal is still hot.",
};
type Fitting = {
  id: number;
  set: number;
  rank: number;
  helm: boolean;
  stance: boolean;
  back: boolean;
  close: boolean;
  original: boolean;
};

function ArmoredKnight({
  id,
  set,
  rank,
  helm,
  stance,
  back,
  close,
  original,
}: Fitting) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [phase, show] = useState<"loading" | "ready" | "failed">("loading");
  const [retry, attempt] = useState(0);
  useEffect(() => {
    const canvas = ref.current!;
    let alive = true,
      stop: (() => void) | undefined;
    const gear: Gear[] = Array.from({ length: 6 }, (_, slot) => ({
      id: "sample-" + slot,
      slot,
      rank,
      set,
      tier: 4,
      plus: 0,
      main: 0,
      subs: [],
      owner: id,
    })).filter((g) => helm || g.slot !== 0);
    async function fit() {
      const [{ prepareKnights, viewer }, { wearable }] = await Promise.all([
        import("./arena/viewer"),
        import("./arena/wearables"),
      ]);
      if (!alive) return;
      await prepareKnights([id], gear);
      if (!alive) return;
      if (!wearable(styles[set])) throw Error("Missing plate");
      stop = viewer(canvas, id, undefined, false, gear);
      show(canvas.dataset.model === "blender" ? "ready" : "failed");
    }
    fit().catch(() => {
      if (alive) show("failed");
    });
    return () => {
      alive = false;
      stop?.();
    };
  }, [id, set, rank, helm, retry]);
  return (
    <div className="armorStage">
      <canvas
        key={retry}
        ref={ref}
        aria-label={"Rotate " + names[id] + " in " + sets[set] + " armor"}
        data-stance={stance}
        data-hide-gear={original}
        data-rear={back}
        data-bust={close}
        tabIndex={phase === "ready" ? 0 : -1}
        style={{ opacity: phase === "ready" ? 1 : 0 }}
      />
      {phase !== "ready" && (
        <>
          <div className="fullKnight" style={illustration(id)} />
          <div className="fitMessage" role="status">
            {phase === "loading" ? (
              "Fitting " + sets[set] + " armor…"
            ) : (
              <button
                onClick={() => {
                  show("loading");
                  attempt(retry + 1);
                }}
              >
                3D unavailable · Retry
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
export function ArmorStudy({
  id,
  set,
  children,
  exit,
  source,
}: {
  id: number;
  set: number;
  children: ReactNode;
  exit?: () => void;
  source: string;
}) {
  const [rank, polish] = useState(4),
    [helm, cover] = useState(true),
    [stance, ready] = useState(false),
    [back, reverse] = useState(false),
    [close, zoom] = useState(false),
    [original, restore] = useState(false);
  const style = styles[set];
  return (
    <section className="armorStudy">
      <div className="armorModel">
        <ArmoredKnight
          key={[id, set, rank, helm].join("-")}
          {...{ id, set, rank, helm, stance, back, close, original }}
        />
        <div className="fittingTools">
          <button aria-pressed={back} onClick={() => reverse(!back)}>
            <RotateCw size={14} />
            {back ? "Front" : "Back"}
          </button>
          <button aria-pressed={close} onClick={() => zoom(!close)}>
            {close ? "Full view" : "Close-up"}
          </button>
          <button aria-pressed={original} onClick={() => restore(!original)}>
            Original
          </button>
        </div>
      </div>
      <div className="fittingInfo">
        {children}
        <small>
          {names[id]} · {armors[style]} plate
        </small>
        <h3>{sets[set]}</h3>
        <p>{history[style]}</p>
        <dl>
          <dt>Source</dt>
          <dd>{source}</dd>
          <dt>Two pieces</dt>
          <dd>{setText(set)}</dd>
        </dl>
        <div className="fittingTools">
          <select
            aria-label="Preview rarity"
            disabled={original}
            value={rank}
            onChange={(e) => polish(+e.target.value)}
          >
            {rarity.map((label, i) => (
              <option key={i} value={i}>
                {label}
              </option>
            ))}
          </select>
          <button
            aria-pressed={helm}
            disabled={original}
            onClick={() => cover(!helm)}
          >
            <Shield size={14} />
            Helm
          </button>
          <button aria-pressed={stance} onClick={() => ready(!stance)}>
            <Swords size={14} />
            Battle stance
          </button>
        </div>
        <em>Drag to rotate. Trying on armor leaves your gear unchanged.</em>
        {exit && (
          <button className="primary" onClick={exit}>
            Back to catalog
          </button>
        )}
      </div>
    </section>
  );
}
