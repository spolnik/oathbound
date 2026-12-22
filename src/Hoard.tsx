import { heirloomIndex, heirlooms, modelFor } from "./kingdom/heirlooms";
import { HeirloomArt } from "./ui";
import { castings, type Casting } from "./gems";
import { useState, useRef, useEffect } from "react";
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
  {
    id: "ashes" as const,
    name: "Ashes of the First King",
    kind: "Legendary amulet",
    lore: "Five rubies were set into the dead king’s crown. When the last one burns, his guard returns.",
    ability: "Funeral pyre",
    effect:
      "Your kills against burning enemies blast the two nearest foes for 30% of the fallen enemy’s max HP. Blast kills chain.",
    pair: "At +16, every fifth blast calls the King’s Guard. He strikes immediately and again next round, following you between waves.",
    range: "of your ATK per strike by the Guard.",
  },
  {
    id: "rimewall" as const,
    name: "Rimewall",
    kind: "Shield · Osric",
    lore: "The last window of the cathedral still holds the cold of the night its bells fell silent.",
    ability: "Glass sanctuary",
    effect:
      "Begin with a two-turn Shield. Each round, turn the first Freeze on your side into a one-turn Shield for its target.",
    pair: "Carry it against the Ice Magus. If several allies face Freeze at once, only the first is protected.",
    range: "of the protected knight’s max HP.",
  },
  {
    id: "vesper" as const,
    name: "Vesper",
    kind: "Cleric staff",
    lore: "Each feather bears the name of a pilgrim who found shelter at the frozen gates.",
    ability: "The pilgrim’s vow",
    effect:
      "After a healing skill restores HP, shield the teammate with the lowest health percentage for one turn.",
    pair: "Your healing skills restore 30% less to you. Bring another source of healing for the bearer.",
    range: "of the protected teammate’s max HP.",
  },
  {
    id: "thornwake" as const,
    name: "Thornwake",
    kind: "Bow",
    lore: "The two serpents grew from the same grave. What one devours, the other remembers.",
    ability: "Passing venom",
    effect:
      "Attempt Poison on your first surviving target each turn. Kill a poisoned enemy with a direct hit to pass up to three stacks to the healthiest survivor.",
    pair: "Give your archer Accuracy. Let a second poisoner seed targets before the killing shot.",
    range: "chance to inflict Poison before resistance.",
  },
  {
    id: "sunderspark" as const,
    name: "Sunderspark",
    kind: "Axe",
    lore: "The smith split the obsidian before it cooled. The fault still glows like a vein of molten ore.",
    ability: "Fault line",
    effect:
      "Direct hits deal extra damage for each of Burn and Poison present on the target.",
    pair: "Let a Signet bearer and a Thornwake archer strike first. Both ailments together double the bonus.",
    range: "extra damage per ailment.",
  },
];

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
