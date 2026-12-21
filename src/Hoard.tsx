import { useState, useRef, useEffect } from "react";
import {
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import "./hoard.css";

const pieces = [
  {
    id: "coalheart",
    name: "Coalheart",
    kind: "Sword",
    lore: "The smith quenched the steel three times. The line down its heart still burns.",
    ability: "Ember guard",
    effect:
      "Your first direct hit on a burning foe each turn spends one Burn to shield you.",
    pair: "Pair with a fast Cinder Signet wearer to kindle your target before you strike.",
  },
  {
    id: "signet",
    name: "Cinder Signet",
    kind: "Ring",
    lore: "Two horns curl around the last coal carried out of the ruined forge.",
    ability: "Kindling",
    effect:
      "Your first critical strike each turn attempts to inflict Burn. The target can resist.",
    pair: "Give this to a marksman with high critical chance and Accuracy to feed Coalheart.",
  },
  {
    id: "reliquary",
    name: "Reliquary of Ash",
    kind: "Amulet",
    lore: "An obsidian shard hangs from the cage. It rings like a bell when someone draws on the flame.",
    ability: "Ash to life",
    effect:
      "When an ally spends Burn, heal your most wounded ally once per round.",
    pair: "Let a swordsman spend Burn with Coalheart. Burn expiring on its own won’t trigger the heal.",
  },
];

type Turn = (move: number | "zoom" | "reset") => void;
function Turntable({ piece }: { piece: (typeof pieces)[number] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [turn, setTurn] = useState<Turn>();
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
    node.addEventListener("webglcontextlost", fallback, { signal });
    import("./arena/hoard")
      .then(({ inspect }) =>
        signal.aborted ? undefined : inspect(node, piece.id, signal),
      )
      .then((fn) => {
        if (!signal.aborted && fn) setTurn(() => fn);
      })
      .catch(fallback);
    return () => controller.abort();
  }, [piece.id]);
  return (
    <div className="relicScene">
      <div className="relicView">
        {!turn && <img src={"/hoard/" + piece.id + ".webp"} alt={piece.name} />}
        <canvas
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

export function Hoard() {
  const [piece, pick] = useState(pieces[0]);
  return (
    <section className="ashHoard" aria-label="Ashwing’s hoard">
      <Turntable key={piece.id} piece={piece} />
      <div className="relicStory">
        <small>Ashwing’s hoard · {piece.kind}</small>
        <h3>{piece.name}</h3>
        <p className="relicLore">{piece.lore}</p>
        <strong>{piece.ability}</strong>
        <p>{piece.effect}</p>
        <p className="relicPair">{piece.pair}</p>
        <span>Preview only · These pieces don’t drop yet.</span>
      </div>
      <div className="relicShelf">
        {pieces.map((p) => (
          <button key={p.id} aria-pressed={piece === p} onClick={() => pick(p)}>
            <img src={"/hoard/" + p.id + ".webp"} alt="" />
            {p.name}
          </button>
        ))}
      </div>
    </section>
  );
}
