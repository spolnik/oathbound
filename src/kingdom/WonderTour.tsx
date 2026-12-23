// In-memory preview. Uses the real valley, construction rules and campaign theatre.
import { useEffect, useMemo, useRef, useState } from "react";
import "./wonderTour.css";
import type { TrialBuilder } from "./riverTrial";
import { RotateCw, RotateCcw, Plus, Minus, Focus, Play } from "lucide-react";
import { Sound } from "../Sound";
import { listen } from "../music";
import { Story } from "./Story";
import { banners, houses, type House } from "./economy";
import { repairCapital } from "./capitalRepairs";
import { styles } from "./wardStyle";
import { campaign, production, home } from "./realms";
import { castleTown } from "./citadels";
import { dedications, memorials } from "./valleySites";
import { navigation, siegeWins, startWorld, type World } from "./world";
import { wonderDawn, wonders, frontierEstate, raiseWonder } from "./wonders";
import { valleyScene, valleySurface } from "./valleyScene";
import { coordinate, valleyGround } from "./valleyGround";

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

export function WonderTour({
  leave,
  playWar,
  visitTowns,
}: {
  leave?: () => void;
  visitTowns?: () => void;
  playWar?: (house: House, side: TrialBuilder) => void;
}) {
  useEffect(() => {
    if (!leave) return listen();
  }, [leave]);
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
  return (
    <main className="wonderTour">
      <aside>
        {leave ? (
          <button className="link" onClick={leave}>
            ← Main menu
          </button>
        ) : (
          <small>Oathbound · Classic duels</small>
        )}
        <h1>Wonders of the river</h1>
        {visitTowns && (
          <button className="link townSwitch" onClick={visitTowns}>
            Explore town memorials →
          </button>
        )}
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
        {playWar && (
          <div className="riverPractice">
            <small>Ironhold · Seven dawns</small>
            <p>
              Defend your wonder, raid Darius or race him to stop the Golden
              Hart.
            </p>
            <div>
              <button className="primary" onClick={() => playWar(house, 0)}>
                Defend
              </button>
              <button className="secondary" onClick={() => playWar(house, 1)}>
                Raid
              </button>
              <button className="secondary" onClick={() => playWar(house, 2)}>
                Challenge the court
              </button>
            </div>
          </div>
        )}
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
        {!playWar && (
          <>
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
          </>
        )}
        <div className="tourActions">
          <button className="primary" onClick={() => show(true)}>
            <Play size={16} />
            Hear the ending
          </button>
          <Sound compact />
        </div>
        <p>This preview leaves your campaign saves untouched.</p>
      </aside>
      <ValleyExhibit w={w} at={at} name={wonders[house][0]} trial={!!playWar} />
      {play && <Story w={after} scene={3} close={() => show(false)} />}
    </main>
  );
}

function ValleyExhibit({
  w,
  at,
  name,
  town = false,
  trial = false,
  repairDay,
}: {
  w: World;
  at: number;
  name: string;
  town?: boolean;
  trial?: boolean;
  repairDay?: number;
}) {
  const canvas = useRef<HTMLCanvasElement>(null),
    surface = useRef<ReturnType<typeof valleySurface> | undefined>(undefined),
    engine = useRef<ReturnType<typeof valleyScene> | undefined>(undefined);
  const [error, warn] = useState(false);
  function center(scene: ReturnType<typeof valleyScene>) {
    scene.focus(at, true);
    if (at === home[0]) scene.zoom(1.13);
  }
  useEffect(() => {
    if (error) return;
    const nav = navigation(w, 0),
      v = valleyGround(w, nav);
    const view = { ...coordinate(nav.board, at), zoom: 8.6, yaw: 0.21 };
    let scene: ReturnType<typeof valleyScene>;
    try {
      surface.current ??= valleySurface(canvas.current!);
      scene = valleyScene(
        surface.current,
        w,
        nav,
        v,
        view,
        () => {},
        () => {},
        () => warn(true),
      );
    } catch {
      warn(true);
      return;
    }
    center(scene);
    engine.current = scene;
    return () => {
      engine.current = undefined;
      scene.dispose();
    };
  }, [w, at, error]);
  useEffect(
    () => () => {
      surface.current?.dispose();
      surface.current = undefined;
    },
    [],
  );
  useEffect(() => {
    if (repairDay !== undefined) engine.current?.previewRepairs(repairDay);
  }, [w, repairDay]);
  return (
    <section>
      <canvas
        ref={canvas}
        aria-label={town ? "Town preview" : "Wonder preview"}
      />
      {error && (
        <div className="tourFallback">
          <strong>{name}</strong>
          <p>
            3D preview unavailable.{" "}
            {trial ? "All trials work on the painted map." : ""}
          </p>
        </div>
      )}
      {!error && (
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
            aria-label={town ? "Center town" : "Center wonder"}
            onClick={() => engine.current && center(engine.current)}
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
      )}
    </section>
  );
}

export function MemorialTour({
  leave,
  back,
}: {
  leave: () => void;
  back: () => void;
}) {
  const [chapter, travel] = useState(0),
    [capital, switchSite] = useState(() => location.hash === "#repairs"),
    [stage, show] = useState(capital ? 0 : 2),
    [tier, fortify] = useState(3);
  function visitCapital(next: boolean) {
    history.replaceState(
      null,
      "",
      location.pathname + location.search + (next ? "#repairs" : "#memorials"),
    );
    switchSite(next);
    show(next ? 0 : 2);
  }
  const townDay = capital ? 1 : stage + 1;
  const { w, at } = useMemo(() => {
    const w = startWorld(
      chapter,
      false,
      false,
      capital ? styles[chapter].house : undefined,
    );
    if (capital) {
      const lord = w.sides[0];
      lord.built = tier === 1 ? [0, 2, 3, 5] : [0, 1, 2, 3, 4, 5, 6, 7, 8];
      lord.castleTier = tier;
      lord.upgrades = Object.fromEntries(lord.built.map((id) => [id, tier]));
      repairCapital(w, 0);
      return { w, at: home[0] };
    }
    const at = w.map.findIndex((_, i) => castleTown(chapter, i));
    w.sides[0].seen = w.map.map((_, i) => i);
    w.map[at].owner = 0;
    w.map[at].repairsUntil = 3;
    w.day = townDay;
    return { w, at };
  }, [chapter, townDay, capital, tier]);
  const name = capital ? w.map[at].name : memorials[chapter];
  return (
    <main className="wonderTour" data-repairs={capital || undefined}>
      <aside>
        <button className="link" onClick={leave}>
          ← Main menu
        </button>
        <h1>{capital ? "After the siege" : "Town memorials"}</h1>
        <div className="tourLinks">
          <button
            className="link townSwitch"
            onClick={() => visitCapital(!capital)}
          >
            {capital ? "Town memorials →" : "Capital repairs →"}
          </button>
          <button className="link townSwitch" onClick={back}>
            Wonders of the river →
          </button>
        </div>
        <div className="tourHouses">
          {memorials.map((title, i) => (
            <button
              key={title}
              aria-pressed={i === chapter}
              onClick={() => travel(i)}
            >
              {capital ? campaign[i].homeland : title}
              {!capital && <span>{campaign[i].homeland}</span>}
            </button>
          ))}
        </div>
        {capital && (
          <div className="townStages" role="group" aria-label="Fortifications">
            {["Timber", "Reinforced", "Stone"].map((label, i) => (
              <button
                key={label}
                aria-pressed={i + 1 === tier}
                onClick={() => fortify(i + 1)}
              >
                {label}
              </button>
            ))}
          </div>
        )}
        <small>
          {campaign[chapter].homeland} ·{" "}
          {capital
            ? ["Siege day", "First dawn", "Second dawn"][stage]
            : w.map[at].name}
        </small>
        <div className="townStages" role="group" aria-label="Reconstruction">
          {["Ruins", "Scaffolding", "Restored"].map((label, i) => (
            <button
              key={label}
              aria-pressed={i === stage}
              onClick={() => show(i)}
            >
              {label}
            </button>
          ))}
        </div>
        <p aria-live="polite">
          {capital
            ? stage === 0
              ? tier === 1
                ? "The gate held. The barracks lost its roof."
                : "A shot tore through the east wall and struck the stables."
              : stage === 1
                ? "At first light the crews lift new beams into place. Other construction continues."
                : "Two dawns later, the watch takes its posts again. The captain hangs the old gate key above the new lintel."
            : stage === 2
              ? dedications[chapter]
              : stage === 1
                ? "One dawn after the siege. The masons lift new blocks to the watchtower while the roofers lay the ridge beam."
                : "The siege is over. The stair turret still stands. Builders clear the road for the first supply wagons."}
        </p>
        <p>
          {!capital && "Find rebuilt towns in the 3D travel guide. "}This
          preview leaves your campaign saves untouched.
        </p>
      </aside>
      <ValleyExhibit
        w={w}
        at={at}
        name={name}
        town
        repairDay={capital ? stage + 1 : undefined}
      />
    </main>
  );
}
