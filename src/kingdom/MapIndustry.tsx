import { useLayoutEffect, useMemo, useRef } from "react";
import type { World, navigation } from "./world";
import { capitalPlots, keepPlot } from "./capital";
import { buildingLevel, keepTier } from "./town";
import { centers } from "./ward.json";
import { drawDistricts } from "./drawDistricts";
import { shipments } from "./freight";

import "./industry.css";

type WardArt = [HTMLImageElement, HTMLImageElement];
let painting: Promise<WardArt | undefined> | undefined;
export function loadWard() {
  if (!painting) {
    const sheets = ["background", "buildings"].map((name) => {
      const image = new Image();
      image.src = "/atlas/ward-" + name + ".webp";
      return image;
    }) as WardArt;
    painting = Promise.all(sheets.map((s) => s.decode()))
      .then(() => sheets)
      .catch(() => {
        painting = undefined;
        return undefined;
      });
  }
  return painting;
}

export function MapWard({ w, sheet }: { w: World; sheet: WardArt }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const p = w.sides[0];
  const projects = [...capitalPlots(w), keepPlot(w)];
  const settled = projects.filter((l) => l.complete || l.active).length;
  const scale = settled === 1 ? 0.79 : settled <= 4 ? 0.67 : 0.62;
  useLayoutEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    ctx.resetTransform();
    ctx.clearRect(0, 0, 660, 540);
    ctx.scale(scale, scale);
    ctx.translate(
      330 / scale - 768,
      510 / scale - (settled === 1 ? 950 : 1070),
    );
    // Blend the streets into the surrounding valley, keeping the gate at
    // the end of the road even before the ramparts go up.
    ctx.save();
    ctx.translate(768, 789);
    ctx.scale(settled === 1 ? 395 : 531, settled === 1 ? 249 : 357);
    const edge = ctx.createRadialGradient(0, 0, 0.58, 0, 0, 1.02);
    edge.addColorStop(0, "#fff");
    edge.addColorStop(0.51, "#ffffffcb");
    edge.addColorStop(1, "#fff0");
    ctx.fillStyle = edge;
    ctx.fillRect(-1.04, -1.04, 2.08, 2.08);
    ctx.restore();
    ctx.globalCompositeOperation = "source-in";
    ctx.drawImage(sheet[0], 0, 0);
    ctx.globalCompositeOperation = "source-over";
    drawDistricts(ctx, sheet[1], projects);
    ctx.resetTransform();
  }, [w, sheet]);
  return (
    <div
      className="mapWard"
      aria-hidden="true"
      data-tier={keepTier(p)}
      data-plots={projects
        .slice(0, 9)
        .filter((l) => l.complete)
        .map((l) => l.id)
        .join(",")}
      data-project={p.work?.id}
    >
      <canvas ref={ref} width={660} height={540} />
      {buildingLevel(p, 3) > 0 && (
        <ForgeLight
          left={((centers[3][0] - 50 - 768) * scale) / 2}
          top={((centers[3][1] - (settled === 1 ? 950 : 1070)) * scale) / 2}
        />
      )}
    </div>
  );
}

export function ForgeLight({ left, top }: { left?: number; top?: number }) {
  return (
    <span className="smithLight" style={{ left, top }} aria-hidden="true">
      {[0, 1, 2, 3, 4].map((n) => (
        <i
          key={n}
          style={{ animationDelay: -n * 0.39 + "s", left: ((n * 7) % 13) - 6 }}
        />
      ))}
    </span>
  );
}

export function RoadFreight({
  w,
  nav,
}: {
  w: World;
  nav: ReturnType<typeof navigation>;
}) {
  const routes = useMemo(() => shipments(w, nav), [w, nav]);
  return (
    <div className="roadFreight" aria-hidden="true">
      {routes.map(({ from, to, west, path, seconds }) => (
        <div
          key={from + "-" + to}
          data-loading={from}
          data-delivery={to}
          style={{
            offsetPath: "path('" + path + "')",
            animationDuration: seconds + "s",
            animationDelay: -seconds * (0.3 + ((from * 13) % 36) / 100) + "s",
          }}
        >
          <svg
            width="41"
            height="27"
            viewBox="0 0 41 27"
            style={{ transform: west ? "scaleX(-1)" : undefined }}
          >
            <ellipse cx="20" cy="23" rx="19" ry="3" fill="#22171899" />
            <g stroke="#281811" strokeWidth="1.5" strokeLinejoin="round">
              <path
                fill="#91522b"
                d="M4 13V6h17v7M3 11h20l-3 7H6zM17 16l14 1"
              />
              <path fill="#e1c282" d="M3 10V6Q3 2 7 2H17Q21 2 21 6V10Z" />
              <path
                fill="none"
                stroke="#996634"
                d="M8 3Q6 4 6 10M17 3Q14 5 15 10"
              />
              {[8, 18].map((x) => (
                <g key={x}>
                  <circle cx={x} cy="19" r="4" fill="#a96b35" />
                  <circle
                    cx={x}
                    cy="19"
                    r="1.2"
                    fill="#231611"
                    stroke="#d3aa5b"
                  />
                </g>
              ))}
              <path strokeWidth="2" d="M28 15l-1 7m7-7 2 7M30 15l1 7m1-7-1 7" />
              <path
                fill="#b57743"
                d="M25 14Q23 11 28 10L32 11 34 5 39 8 39 11 36 10 35 16Q27 19 25 14Z"
              />
              <path stroke="#e2bb73" d="M31 11l1 6" />
            </g>
          </svg>
        </div>
      ))}
    </div>
  );
}
