import { useEffect, useRef, useState } from "react";
import {
  Castle,
  Coins,
  Tent,
  Trees,
  Mountain,
  Hammer,
  House,
  Gem,
  Flame,
  Skull,
  Plus,
  Minus,
  Landmark,
  Heart,
  Focus,
  Swords,
  Compass,
  Flag,
  Shield,
} from "lucide-react";
import { Face } from "../ui";
import { campaign, home, sites, type Place } from "./realms";
import { type World, paths, sight, threatened } from "./world";

const symbols = {
  C: Castle,
  G: Coins,
  W: Trees,
  S: Mountain,
  O: Hammer,
  V: House,
  T: Gem,
  D: Flame,
  F: Skull,
  B: Tent,
  H: Heart,
  R: Landmark,
};
const x = (v: Place) => ((v.x + 0.95) / 9.9) * 1000;
const y = (v: Place) => ((v.z + 1.2) / 6.4) * 520;

function Vista({ w, town = false }: { w: World; town?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<ReturnType<typeof import("./terrain").landscape> | null>(
    null,
  );
  const current = useRef(w);
  const [failed, fail] = useState(false);
  useEffect(() => {
    current.current = w;
    scene.current?.update(w);
  }, [w]);
  useEffect(() => {
    let live = true;
    import("./terrain")
      .then(({ landscape }) => {
        if (!live || !canvas.current) return;
        scene.current = landscape(canvas.current, current.current, town);
      })
      .catch((e) => {
        console.warn(e);
        if (live) fail(true);
      });
    return () => {
      live = false;
      scene.current?.dispose();
      scene.current = null;
    };
  }, [town]);
  return failed ? null : (
    <canvas ref={canvas} aria-label={town ? "3D capital" : "3D realm"} />
  );
}
export function CastleView({ w }: { w: World }) {
  return <Vista w={w} town />;
}

export function Atlas({
  w,
  selected,
  recenter,
  select,
}: {
  w: World;
  selected: number;
  recenter: number;
  select: (i: number) => void;
}) {
  const p = w.sides[0],
    player = p.position,
    rival = w.sides[1].position;
  const visible = sight(w, 0),
    routes = paths(w, 0),
    path = routes.get(selected) ?? [];
  const [zoom, setZoom] = useState(1);
  const [size, resize] = useState(1100);
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<{
    x: number;
    y: number;
    l: number;
    t: number;
    moved: boolean;
  } | null>(null);
  const focus = (id: number) => {
    const el = box.current;
    if (!el) return;
    const v = w.map[id];
    el.scrollTo({
      left: (x(v) * size * zoom) / 1000 - el.clientWidth / 2,
      top: (y(v) * size * zoom) / 1000 - el.clientHeight / 2,
      behavior: "instant",
    });
  };
  useEffect(() => {
    const el = box.current!;
    const obs = new ResizeObserver(() =>
      resize(Math.max(el.clientWidth, el.clientHeight / 0.52, 960)),
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  useEffect(() => focus(selected), [size, zoom, player, recenter]);
  function choose(i: number) {
    select(i);
    const el = box.current!,
      v = w.map[i],
      left = (x(v) * size * zoom) / 1000 - el.scrollLeft,
      top = (y(v) * size * zoom) / 1000 - el.scrollTop;
    if (
      left < 65 ||
      top < 60 ||
      left > el.clientWidth - 65 ||
      top > el.clientHeight - 60
    )
      focus(i);
  }
  return (
    <div className="atlas">
      <div
        className="atlasScroll"
        ref={box}
        onPointerDown={(e) => {
          drag.current = null;
          if (e.pointerType !== "mouse") return;
          const el = e.currentTarget;
          drag.current = {
            x: e.clientX,
            y: e.clientY,
            l: el.scrollLeft,
            t: el.scrollTop,
            moved: false,
          };
        }}
        onPointerMove={(e) => {
          const d = drag.current,
            el = e.currentTarget;
          if (!d || !e.buttons) return;
          if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 5) {
            d.moved = true;
            el.setPointerCapture(e.pointerId);
          }
          if (d.moved) {
            el.scrollLeft = d.l + d.x - e.clientX;
            el.scrollTop = d.t + d.y - e.clientY;
          }
        }}
        onClickCapture={(e) => {
          if (drag.current?.moved && e.detail) {
            e.stopPropagation();
            drag.current = null;
          }
        }}
      >
        <div
          className="atlasStage"
          style={{ width: size * zoom, height: size * zoom * 0.52 }}
        >
          <Vista w={w} />
          <svg className="fog" viewBox="0 0 1000 520" aria-hidden>
            <defs>
              <mask id="roadEnds">
                <rect width="1000" height="520" fill="white" />
                {p.seen.map((i) => (
                  <circle
                    key={i}
                    cx={x(w.map[i])}
                    cy={y(w.map[i]) - 6}
                    r={home.includes(i) ? 36 : 21}
                    fill="black"
                  />
                ))}
              </mask>
              <filter id="softFog">
                <feGaussianBlur stdDeviation="17" />
              </filter>
              <mask id="knownLands">
                <rect width="1000" height="520" fill="white" />
                <g filter="url(#softFog)">
                  {p.seen.map((i) => (
                    <circle
                      key={i}
                      cx={x(w.map[i])}
                      cy={y(w.map[i])}
                      r={visible.has(i) ? 95 : 74}
                      fill={
                        visible.has(i) || home.includes(i) ? "black" : "#555"
                      }
                    />
                  ))}
                </g>
              </mask>
            </defs>
            <g mask="url(#roadEnds)">
              {w.map.map((v, i) =>
                v.links
                  .filter((j) => j > i)
                  .map((j) => (
                    <line
                      key={i + "-" + j}
                      x1={x(v)}
                      y1={y(v)}
                      x2={x(w.map[j])}
                      y2={y(w.map[j])}
                      stroke="#f1da9b"
                      strokeOpacity=".64"
                      strokeWidth="2"
                      strokeDasharray="3 4"
                    />
                  )),
              )}
            </g>
            <rect
              width="1000"
              height="520"
              fill="#071328"
              opacity=".8"
              mask="url(#knownLands)"
            />
            {path.length > 0 && (
              <polyline
                points={[player, ...path]
                  .map((i) => x(w.map[i]) + "," + y(w.map[i]))
                  .join(" ")}
                stroke="#ffe296"
                strokeWidth="4"
                fill="none"
                strokeDasharray="7 3"
              />
            )}
          </svg>
          {w.map.map((v, i) => {
            if (!p.seen.includes(i)) return null;
            const here = player === i,
              enemy = rival === i && visible.has(i),
              cost = routes.get(i)?.length;
            const near = !!cost && cost <= p.moves;
            const Icon = symbols[v.kind];
            const text = v.kind === "C" ? v.name : sites[v.kind];
            const danger = threatened(w, i) || enemy;
            const aim =
              v.next <= w.day &&
              v.kind === campaign[w.chapter].aim &&
              !p.seals.includes(i);
            const label =
              (v.kind === "C" ? text : text + " · " + v.name) +
              (here
                ? " · Your company"
                : enemy
                  ? " · Rival army"
                  : near
                    ? " · " + cost + " moves"
                    : "");
            return (
              <button
                key={i}
                className={
                  "estate " +
                  (near ? "near " : "") +
                  (here ? "here " : "") +
                  (v.owner === 0 ? "allied" : v.owner === 1 ? "hostile" : "")
                }
                style={{ left: x(v) / 10 + "%", top: y(v) / 5.2 + "%" }}
                title={label}
                aria-label={label}
                aria-pressed={selected === i}
                onClick={() => choose(i)}
              >
                <span className="siteMark">
                  <Icon size={16} />
                </span>
                {danger && <Swords size={14} className="guardMark" />}
                {aim && <span className="sealMark">✦</span>}
                {(here || enemy) && (
                  <span className={"bannerPawn " + (enemy ? "red" : "")}>
                    <Face
                      id={here ? p.save.team[0] : w.sides[1].save.team[0]}
                    />
                  </span>
                )}
                {(selected === i || v.kind === "C" || near || enemy) && (
                  <em>{enemy ? "Rival army" : text}</em>
                )}
              </button>
            );
          })}
        </div>
      </div>
      <div className="atlasHud">
        <div className="atlasKey">
          <span>
            <Flag size={14} /> Yours
          </span>
          <span>
            <Shield size={14} /> Rival
          </span>
          <span>
            <Swords size={14} /> Guarded
          </span>
          <span>✦ Goal</span>
        </div>
        <div className="atlasTools">
          <button
            onClick={() => {
              choose(player);
              focus(player);
            }}
            aria-label="Center company"
          >
            <Focus />
          </button>
          <button
            onClick={() => {
              choose(home[1]);
              focus(home[1]);
            }}
            aria-label="Find enemy capital"
          >
            <Compass />
          </button>
          <button
            onClick={() => setZoom(Math.min(2.5, zoom + 0.5))}
            disabled={zoom >= 2.5}
            aria-label="Zoom in"
          >
            <Plus />
          </button>
          <button
            onClick={() => setZoom(Math.max(1, zoom - 0.5))}
            disabled={zoom <= 1}
            aria-label="Zoom out"
          >
            <Minus />
          </button>
        </div>
      </div>
    </div>
  );
}
