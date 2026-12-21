import { useState, useRef, useEffect } from "react";
import {
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import "./hoard.css";
import {
  type Save,
  type TreasureKey,
  hoardProgress,
  potency,
  hoardChance,
} from "./game";
import type { Update } from "./ui";

const pieces = [
  {
    id: "coalheart" as const,
    name: "Coalheart",
    kind: "Sword",
    lore: "The smith quenched the steel three times. The line down its heart still burns.",
    ability: "Ember guard",
    effect:
      "Your first direct hit on a burning foe each turn spends one Burn to shield you.",
    pair: "Pair with a fast Cinder Signet wearer to kindle your target before you strike.",
  },
  {
    id: "signet" as const,
    name: "Cinder Signet",
    kind: "Ring",
    lore: "Two horns curl around the last coal carried out of the ruined forge.",
    ability: "Kindling",
    effect:
      "Your first critical strike each turn attempts to inflict Burn. The target can resist.",
    pair: "If a teammate carries Coalheart, kindle an unburned foe with two stacks. One survives their next turn.",
  },
  {
    id: "reliquary" as const,
    name: "Reliquary of Ash",
    kind: "Amulet",
    lore: "An obsidian shard hangs from the cage. It rings like a bell when someone draws on the flame.",
    ability: "Ash to life",
    effect:
      "When an ally spends Burn, heal your most wounded ally once per round.",
    pair: "Let a swordsman spend Burn with Coalheart. Burn expiring on its own won’t trigger the heal.",
  },
];

export function SignetPreview() {
  return <Turntable piece={pieces[1]} />;
}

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

export function InspectTreasure({ id }: { id: TreasureKey }) {
  return <Turntable key={id} piece={pieces.find((p) => p.id === id)!} />;
}
export function Hoard({ save, update }: { save?: Save; update?: Update }) {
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
        <span>
          Signature roll · {potency[piece.id].join("–")}%{" "}
          {piece.id === "signet"
            ? "before resistance. Only the strongest ring triggers."
            : piece.id === "coalheart"
              ? "of your max HP as Shield."
              : "of their max HP. Only the strongest living wearer triggers."}
        </span>
        {save && update ? (
          <div className="hoardTrack">
            <span>
              {save.gear.filter((g) => g.treasure === piece.id).length} owned ·{" "}
              {save.kingdom
                ? "Dragon lairs · " + hoardChance(true) * 100 + "%"
                : "Dragon · " +
                  hoardChance(false) * 100 +
                  "% Normal · " +
                  hoardChance(true) * 100 +
                  "% Hard"}
            </span>
            <b>{hoardProgress(save)}</b>
            <button
              aria-pressed={save.hoard?.target === piece.id}
              onClick={() =>
                update((s) => {
                  const h = (s.hoard ??= { wins: 0, misses: 0 });
                  if (h.target === piece.id) delete h.target;
                  else h.target = piece.id;
                })
              }
            >
              {save.hoard?.target === piece.id
                ? "Clear target"
                : "Target " + piece.name}
            </button>
            <span>
              {save.hoard?.target
                ? "Target stays selected until cleared."
                : "Automatically targets a missing piece."}{" "}
              Your usual drop is separate.
            </span>
          </div>
        ) : (
          <span>Dragon lairs · Choose a target in the Forge.</span>
        )}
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
