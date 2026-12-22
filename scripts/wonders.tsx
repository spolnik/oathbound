// In-memory preview. Uses the real valley, construction rules and campaign theatre.
import { createRoot } from "react-dom/client";
import { useEffect, useMemo, useRef, useState } from "react";
import "@fontsource/cinzel/latin-600.css";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-600.css";
import "../src/style.css";
import "../src/kingdom/kingdom.css";
import { RotateCw, RotateCcw, Plus, Minus, Focus, Play } from "lucide-react";
import { Sound } from "../src/Sound";
import { listen } from "../src/music";
import { Story } from "../src/kingdom/Story";
import { banners, houses, type House } from "../src/kingdom/economy";
import { campaign, production } from "../src/kingdom/realms";
import { navigation, siegeWins, startWorld } from "../src/kingdom/world";
import {
  wonderDawn,
  wonders,
  frontierEstate,
  raiseWonder,
} from "../src/kingdom/wonders";
import { valleyScene } from "../src/kingdom/valleyScene";
import { coordinate, valleyGround } from "../src/kingdom/valleyGround";

function exhibit(house: House, chapter: number, stage: number) {
  const w = startWorld(chapter, false, false, house);
  const p = w.sides[0];
  p.castleTier = 3;
  p.built = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  p.save.gold = 1800;
  p.society!.charge = 16;
  p.society!.tradition = { path: "civic", rank: 2 };
  p.seen = w.map.map((_, i) => i);
  p.wins = siegeWins(w, 0);
  w.map.forEach((v, i) => {
    if (production[v.kind]) v.owner = 0;
    if (v.kind === campaign[chapter].aim) p.seals.push(i);
  });
  const at = w.map.findIndex((_, i) => frontierEstate(w, i));
  if (!raiseWonder(w, 0, at)) throw Error("No suitable estate");
  w.day = stage;
  return { w, at };
}

function Tour() {
  useEffect(listen, []);
  const [house, set] = useState<House>("hobgoblin"),
    [stage, build] = useState(7),
    [chapter, travel] = useState(0),
    [play, show] = useState(false);
  const { w, at } = useMemo(
    () => exhibit(house, chapter, stage),
    [house, chapter, stage],
  );
  const after = useMemo(() => {
    const end = structuredClone(w);
    end.day = end.wonder!.dawn;
    wonderDawn(end);
    return end;
  }, [w]);
  const canvas = useRef<HTMLCanvasElement>(null),
    engine = useRef<ReturnType<typeof valleyScene> | undefined>(undefined);
  const [error, warn] = useState(false);
  useEffect(() => {
    const nav = navigation(w, 0),
      v = valleyGround(w, nav);
    const view = { ...coordinate(nav.board, at), zoom: 8.6, yaw: 0.21 };
    const scene = valleyScene(
      canvas.current!,
      w,
      nav,
      v,
      view,
      () => {},
      () => {},
      () => warn(true),
    );
    scene.focus(at, true);
    engine.current = scene;
    return () => scene.dispose();
  }, [w, at]);
  return (
    <main className="wonderTour">
      <aside>
        <small>Oathbound · Classic duels</small>
        <h1>Wonders of the river</h1>
        <div className="tourHouses">
          {banners.map((key) => (
            <button
              key={key}
              aria-pressed={key === house}
              onClick={() => set(key)}
            >
              {wonders[key][0]}
              <span>{houses[key].name}</span>
            </button>
          ))}
        </div>
        <small>
          {houses[house].name} · {w.map[at].name}
        </small>
        <p>{wonders[house][1]}</p>
        <label htmlFor="construction">Construction · Day {stage} of 7</label>
        <input
          id="construction"
          type="range"
          min={1}
          max={7}
          step={1}
          value={stage}
          onChange={(event) => build(Number(event.target.value))}
        />
        <label htmlFor="map">Campaign</label>
        <select
          id="map"
          value={chapter}
          onChange={(event) => travel(Number(event.target.value))}
        >
          {campaign.map((c, id) => (
            <option key={id} value={id}>
              {c.homeland}
            </option>
          ))}
        </select>
        <div className="tourActions">
          <button className="primary" onClick={() => show(true)}>
            <Play size={16} />
            Hear the ending
          </button>
          <Sound compact />
        </div>
        <p>This preview leaves your campaign saves untouched.</p>
      </aside>
      <section>
        <canvas ref={canvas} aria-label="Wonder preview" />
        {error && <strong>3D unavailable</strong>}
        <div className="tourCamera">
          <button
            aria-label="Turn left"
            onClick={() => engine.current?.rotate(-1)}
          >
            <RotateCcw />
          </button>
          <button
            aria-label="Zoom in"
            onClick={() => engine.current?.zoom(0.8)}
          >
            <Plus />
          </button>
          <button
            aria-label="Center wonder"
            onClick={() => engine.current?.focus(at, true)}
          >
            <Focus />
          </button>
          <button
            aria-label="Zoom out"
            onClick={() => engine.current?.zoom(1.25)}
          >
            <Minus />
          </button>
          <button
            aria-label="Turn right"
            onClick={() => engine.current?.rotate(1)}
          >
            <RotateCw />
          </button>
        </div>
      </section>
      {play && <Story w={after} scene={3} close={() => show(false)} />}
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<Tour />);
