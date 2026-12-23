import { heirloomIndex, heirlooms, modelFor } from "./kingdom/heirlooms";
import { HeirloomArt } from "./ui";
import { castings, type Casting } from "./gems";
import { useState, useRef, useEffect } from "react";
import { preload } from "react-dom";
import { graphics } from "./graphics";
import {
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Sparkles,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import "./hoard.css";
import {
  type Save,
  type TreasureKey,
  hoardProgress,
  relicArms,
  sets,
  vaultFor,
  trackFor,
  targetTreasure,
  treasurePool,
  potency,
  hoardChance,
  hoardGuarantee,
} from "./game";
import { recipes, setText } from "./forge";
import { halls } from "./modes";
import type { Update } from "./ui";

import { pieces } from "./treasureLore";

// Start these independent requests together during the boss wave. The
// inspector still owns the model, renderer, sound and reveal animation.
export function PrepareTreasure({ id }: { id: TreasureKey }) {
  useEffect(() => {
    preload("/hoard/" + id + ".glb", {
      as: "fetch",
      crossOrigin: "anonymous",
      fetchPriority: "low",
    });
    void import("./arena/hoard").catch(() => undefined);
    if (graphics() !== "Performance")
      void import("./arena/relicLight").catch(() => undefined);
  }, [id]);
  return null;
}

export function SignetPreview() {
  return <Turntable classic piece={pieces[1]} />;
}

type Turn = (move: number | "zoom" | "reset" | "replay") => void;
export function Turntable({
  piece,
  discovery = false,
  classic = false,
  awakened = false,
}: {
  awakened?: boolean;
  piece: { id: string; name: string };
  discovery?: boolean;
  classic?: boolean;
}) {
  const index = heirloomIndex(piece.name);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [turn, setTurn] = useState<Turn>();
  const [simple, setSimple] = useState(classic);
  const [failed, fail] = useState(false);
  const [zoom, setZoom] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const node = canvas.current!;
    const fallback = () => {
      if (!signal.aborted) {
        fail(true);
        setTurn(undefined);
        controller.abort();
      }
    };
    const retry = () => {
      if (signal.aborted) return;
      if (simple || node.dataset.graphics === "Performance") return fallback();
      controller.abort();
      setTurn(undefined);
      setZoom(false);
      setSimple(true);
    };
    node.addEventListener("webglcontextlost", retry, { signal });
    import("./arena/hoard")
      .then(({ inspect }) =>
        signal.aborted
          ? undefined
          : inspect(node, piece.id, signal, awakened, discovery, simple, retry),
      )
      .then((fn) => {
        if (!signal.aborted && fn) setTurn(() => fn);
      })
      .catch(fallback);
    return () => controller.abort();
  }, [piece.id, awakened, discovery, simple]);
  return (
    <div className="relicScene">
      <div className="relicView">
        {!turn &&
          (index >= 0 ? (
            <div className="stillHeirloom">
              <HeirloomArt index={index} />
            </div>
          ) : (
            <img src={"/hoard/" + piece.id + ".webp"} alt={piece.name} />
          ))}
        <canvas
          key={String(simple)}
          data-model={piece.id}
          ref={canvas}
          aria-label={piece.name + " in 3D"}
          style={{ visibility: turn ? "visible" : "hidden" }}
        />
      </div>
      {!turn ? (
        <span role="status">
          {failed ? "Still view · 3D unavailable" : "Loading 3D…"}
        </span>
      ) : (
        <div className="relicTools">
          <button aria-label="Rotate left" onClick={() => turn(-Math.PI / 6)}>
            <ChevronLeft />
          </button>
          <button
            aria-label={zoom ? "Zoom out" : "Zoom in"}
            onClick={() => {
              turn("zoom");
              setZoom(!zoom);
            }}
          >
            {zoom ? <ZoomOut /> : <ZoomIn />}
          </button>
          <button
            aria-label="Replay reveal"
            title="Replay reveal"
            onClick={() => {
              turn("replay");
              setZoom(false);
            }}
          >
            <Sparkles />
          </button>
          <button
            aria-label="Reset view"
            onClick={() => {
              turn("reset");
              setZoom(false);
            }}
          >
            <RotateCcw />
          </button>
          <button aria-label="Rotate right" onClick={() => turn(Math.PI / 6)}>
            <ChevronRight />
          </button>
        </div>
      )}
    </div>
  );
}

export function InspectHeirloom({
  index,
  discovery = false,
  awakened = false,
}: {
  index: number;
  discovery?: boolean;
  awakened?: boolean;
}) {
  return (
    <Turntable
      key={index + String(awakened)}
      awakened={awakened}
      discovery={discovery}
      piece={{ id: modelFor(index), name: heirlooms[index][0] }}
    />
  );
}
export function InspectTreasure({
  id,
  regalia,
  discovery = false,
}: {
  discovery?: boolean;
  id: TreasureKey | Casting;
  regalia?: string;
}) {
  const index = heirloomIndex(regalia);
  if (index >= 0 && heirlooms[index][1] === id)
    return <InspectHeirloom discovery={discovery} index={index} />;
  if (id in castings)
    return (
      <Turntable
        discovery={discovery}
        key={id}
        piece={{ id, name: castings[id as Casting].name }}
      />
    );
  return (
    <Turntable
      discovery={discovery}
      key={id}
      piece={pieces.find((p) => p.id === id)!}
    />
  );
}
export function Hoard({
  save,
  update,
  dungeon = false,
  onPair,
}: {
  save?: Save;
  update?: Update;
  dungeon?: boolean;
  onPair?: (set: number) => void;
}) {
  const shelf = pieces.filter((p) => vaultFor(p.id) >= 0 === dungeon);
  const [piece, pick] = useState(shelf[0]);
  const hall = vaultFor(piece.id);
  const arm = relicArms[piece.id];
  const source = dungeon ? halls[hall] : "Ashwing’s hoard";
  const track = save && trackFor(save, hall);
  return (
    <section
      className="ashHoard"
      aria-label={dungeon ? "Dungeon relics" : source}
      data-relic={piece.id}
    >
      <Turntable key={piece.id} piece={piece} />
      <div className="relicStory">
        <small>
          {source} · {piece.kind}
        </small>
        <h3>{piece.name}</h3>
        <p className="relicLore">{piece.lore}</p>
        <strong>{piece.ability}</strong>
        <p>{piece.effect}</p>
        <p className="relicPair">{piece.pair}</p>
        <span>
          Signature roll · {potency[piece.id].join("–")}%{" "}
          {"range" in piece
            ? piece.range
            : piece.id === "signet"
              ? "before resistance. Only the strongest ring triggers."
              : piece.id === "coalheart"
                ? "of your max HP as Shield."
                : "of their max HP. Only the strongest living wearer triggers."}
        </span>
        {save && update ? (
          <div className="hoardTrack">
            <span>
              {save.gear.filter((g) => g.treasure === piece.id).length} owned ·{" "}
              {dungeon
                ? save.kingdom
                  ? `${hoardChance(true, hall) * 100}% per clear · 4★`
                  : `${hoardChance(false, hall) * 100}% at depths 1–7 · ${hoardChance(true, hall) * 100}% at 8–10`
                : save.kingdom
                  ? "Dragon lairs · " + hoardChance(true) * 100 + "%"
                  : "Dragon · " +
                    hoardChance(false) * 100 +
                    "% Normal · " +
                    hoardChance(true) * 100 +
                    "% Hard"}
            </span>
            <b>{hoardProgress(save, hall)}</b>
            {treasurePool(hall).length > 1 && (
              <button
                aria-pressed={track?.target === piece.id}
                onClick={() =>
                  update((s) => {
                    targetTreasure(s, piece.id);
                  })
                }
              >
                {track?.target === piece.id
                  ? "Clear target"
                  : "Target " + piece.name}
              </button>
            )}
            <span>
              {treasurePool(hall).length === 1
                ? "This boss has one relic."
                : track?.target
                  ? "Target stays selected until cleared."
                  : "Automatically targets a missing piece."}{" "}
              {dungeon && (
                <>
                  Guaranteed on the first win and within every{" "}
                  {hoardGuarantee(hall)} after.{" "}
                </>
              )}
              Your usual drop is separate.
            </span>
            {arm && onPair && (
              <button className="pairPlan" onClick={() => onPair(arm.set)}>
                <b>Plan {sets[arm.set]} gauntlets</b>
                <span>
                  Pair with {piece.name} · {setText(arm.set)}
                </span>
                <span>
                  From {recipes[0].ore} ore and {recipes[0].gold} gold
                </span>
              </button>
            )}
          </div>
        ) : (
          <span>Dragon lairs · Choose a target in the Forge.</span>
        )}
      </div>
      <div className="relicShelf">
        {shelf.map((p) => (
          <button key={p.id} aria-pressed={piece === p} onClick={() => pick(p)}>
            <img src={"/hoard/" + p.id + ".webp"} alt="" />
            {p.name}
          </button>
        ))}
      </div>
    </section>
  );
}
