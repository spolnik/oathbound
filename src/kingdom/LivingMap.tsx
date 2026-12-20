import { useEffect, useRef } from "react";
import {
  CloudRain,
  Snowflake,
  Leaf,
  Flame,
  Sun,
  MoonStar,
  Pause,
  Play,
} from "lucide-react";
import { climate, district } from "./climate";
import { randomFor } from "./land";
import { loadArt, stamp } from "./paint";
import type { Kind } from "./realms";
import { ForgeLight } from "./MapIndustry";
import "./living.css";

type Sky = ReturnType<typeof climate>;
type District = NonNullable<ReturnType<typeof district>>;

export function Hamlet({
  site,
  kind,
  repairs,
  isolated,
  width,
  id,
}: {
  site: District;
  kind: Kind;
  repairs: boolean;
  isolated: boolean;
  width: number;
  id: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { homes, defenses, works, unrest, color } = site;
  const span = width * 0.44;
  useEffect(() => {
    let alive = true;
    loadArt()
      .then((art) => {
        const g = ref.current?.getContext("2d");
        if (!alive || !g) return;
        g.setTransform(1, 0, 0, 1, 190, 130);
        g.clearRect(-190, -130, 380, 180);
        for (let i = 0; i < homes; i++) {
          const sign = i % 2 ? 1 : -1;
          stamp(
            g,
            art,
            "buildings",
            i < 2 ? 1 : 2,
            sign * span * (i < 2 ? 1.06 : 0.68),
            i < 2 ? -8 : 11,
            i < 2 ? 78 : 60,
            sign < 0,
          );
        }
        if (defenses) {
          for (const sign of [-1, 1]) {
            for (let i = 0; i < 9; i++) {
              const x = sign * (span * 0.53 + 5 * i),
                y = 8 - i * i * 0.21;
              g.fillStyle = "#221511a8";
              g.fillRect(x - 4, y - 8, 8, 11);
              g.fillStyle = defenses === 2 ? "#78716b" : "#72482a";
              g.fillRect(x - 3, y - 15, 6, 14);
              g.fillStyle = defenses === 2 ? "#ccc5ae" : "#d99c57";
              g.fillRect(x - 3, y - 16, 6, 3);
              g.fillStyle = "#2a2119";
              g.fillRect(x + 2, y - 13, 1, 12);
            }
            stamp(g, art, "props", 8, sign * span * 0.51, 9, 36);
          }
        }
        if (works || repairs) {
          g.translate(span, -16);
          g.strokeStyle = "#452814";
          g.lineWidth = 5;
          for (const stroke of ["#352112", "#daaa6c"]) {
            g.strokeStyle = stroke;
            g.beginPath();
            g.moveTo(-20, 0);
            g.lineTo(-20, -78);
            g.lineTo(18, -12);
            g.lineTo(18, -65);
            g.lineTo(-20, -6);
            for (let i = 1; i < 5; i++) {
              g.moveTo(-25, -15 * i);
              g.lineTo(22, -15 * i);
            }
            g.moveTo(-36, -85);
            g.lineTo(30, -70);
            g.lineTo(30, -45);
            g.stroke();
            g.lineWidth = 2;
          }
          g.fillStyle = "#b59b77";
          g.fillRect(22, -45, 17, 12);
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [homes, defenses, works, repairs, span]);
  return (
    <div
      className="hamlet"
      aria-hidden="true"
      data-growth={homes}
      data-production={kind}
      data-repairs={repairs || undefined}
      data-isolated={isolated || undefined}
      data-defenses={defenses}
      data-works={works || undefined}
    >
      <canvas ref={ref} width={380} height={180} />
      {kind === "V" && !isolated && !unrest && (
        <div
          className="millYard"
          style={{ left: id % 2 ? -span - 25 : span - 19 }}
        >
          <svg width="51" height="74" viewBox="0 0 51 74">
            <ellipse cx="27" cy="68" rx="24" ry="5" fill="#220f0a91" />
            <path
              fill="#d1ad81"
              stroke="#432619"
              strokeWidth="2"
              d="M11 68L16 29H35L40 68Q24 73 11 68Z"
            />
            <path fill="#826249" d="M29 30H35L39 68L32 69Z" />
            <path
              fill="#943c24"
              stroke="#49231a"
              strokeWidth="1.5"
              d="M12 30L26 12L39 30Z"
            />
            <path
              fill="#3c2117"
              d="M21 69V58Q25 51 30 58V69ZM21 45V37H27V45Z"
            />
            <path stroke="#63391d" strokeWidth="2" d="M12 51H39M15 31H35" />
            <g className="millSails">
              {[0, 90, 180, 270].map((a) => (
                <g key={a} transform={"rotate(" + a + " 25 31)"}>
                  <path
                    d="M25 31V4H32V25H25"
                    fill="#ffe1a4"
                    stroke="#462512"
                    strokeWidth="1.4"
                  />
                  <path d="M25 9H32M25 14H32M25 19H32" stroke="#9e6435" />
                </g>
              ))}
              <circle cx="25" cy="31" r="3" fill="#dec484" stroke="#3b241b" />
            </g>
          </svg>
        </div>
      )}
      {kind === "O" && !unrest && <ForgeLight />}
      {kind === "W" && !unrest && <span className="millFoam" />}
      <span
        className={"hearth " + (unrest ? "unrest" : "")}
        style={{ left: -span * 0.31, top: -width * 0.54 }}
      >
        {[0, 1, 2].map((n) => (
          <i key={n} style={{ animationDelay: -((id + n * 1.35) % 4) + "s" }} />
        ))}
      </span>
      {Array.from({ length: homes + 1 }, (_, i) => (
        <i
          key={i}
          className="hearthLight"
          style={{
            left: i
              ? (i % 2 ? -1 : 1) * span * (i > 2 ? 0.7 : 1.04)
              : span * 0.14,
            top: i > 2 ? -5 : -25,
            animationDelay: -i * 0.6 + "s",
          }}
        />
      ))}
      {(!unrest || repairs) && (
        <div
          className="workers"
          style={{ width: span * 1.5, left: -span * 0.75 }}
        >
          {(repairs ? [0, 1, 2] : isolated ? [0] : [0, 1]).map((n) => (
            <i
              key={n}
              style={{ background: color, animationDelay: -(id + n * 4) + "s" }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function Skies({
  sky,
  playing,
  toggle,
}: {
  sky: Sky;
  playing: boolean;
  toggle: () => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { season, weather, base } = sky;
  const rain = weather === "Rain",
    snow = weather === "Snow",
    fire = weather === "Ashfall" || weather === "Embers";
  const dark =
    weather === "Blood moon" || weather === "Eclipse" || weather === "Starfall";
  const Icon = rain
    ? CloudRain
    : snow
      ? Snowflake
      : fire
        ? Flame
        : dark
          ? MoonStar
          : weather === "Sunlight"
            ? Sun
            : Leaf;
  useEffect(() => {
    const el = ref.current,
      g = el?.getContext("2d");
    if (!el || !g || !playing) return;
    const rng = randomFor(base + 589);
    const resize = new ResizeObserver(() => {
      el.width = el.clientWidth;
      el.height = el.clientHeight;
    });
    resize.observe(el);
    const flakes = Array.from({ length: 240 }, () => ({
      x: rng(),
      y: rng(),
      size: 0.4 + rng(),
      phase: rng() * 6.28,
    }));
    let frame = 0,
      last = 0;
    function paint(now: number) {
      frame = requestAnimationFrame(paint);
      if (now - last < 40 || !el || !g) return;
      last = now;
      const t = now / 1000,
        W = el.width,
        H = el.height;
      g.clearRect(0, 0, W, H);
      if (!W || !H) return;
      const amount = Math.min(
        240,
        (W * H) / (rain ? 4200 : snow ? 6700 : 13000),
      );
      for (let i = 0; i < amount; i++) {
        const a = flakes[i],
          s = a.size,
          u = t * s + a.phase;
        const x =
          ((W * a.x + t * (rain ? 110 : 14) * s + 24 * Math.sin(u) + W + 24) %
            (W + 24)) -
          12;
        const dy =
          (fire
            ? -30
            : rain
              ? 460
              : weather === "Starfall"
                ? 125
                : dark || weather === "Sunlight"
                  ? 5
                  : 34) *
          t *
          s;
        const y = ((((H * a.y + dy) % (H + 36)) + H + 36) % (H + 36)) - 18;
        g.globalAlpha =
          (rain ? 0.31 : 0.57) * s * (0.78 + 0.22 * Math.sin(2 * u));
        if (rain || weather === "Starfall") {
          g.strokeStyle = rain ? "#d0e7fd" : "#fff7dd";
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + (rain ? 3 : -8) * s, y + 13 * s);
          g.stroke();
          continue;
        }
        g.fillStyle = snow
          ? "#f7ffff"
          : fire
            ? "#ffab5d"
            : weather === "Leaves"
              ? "#ffc158"
              : weather === "Blossom"
                ? "#ffd6eb"
                : "#ffe6af";
        g.beginPath();
        g.ellipse(
          x,
          y,
          (snow || dark || fire || weather === "Sunlight" ? 1.8 : 4) * s,
          (1.2 + 0.65 * Math.sin(u)) * s,
          u,
          0,
          Math.PI * 2,
        );
        g.fill();
      }
    }
    const visibility = () => {
      cancelAnimationFrame(frame);
      if (!document.hidden) frame = requestAnimationFrame(paint);
    };
    document.addEventListener("visibilitychange", visibility);
    visibility();
    return () => {
      resize.disconnect();
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [weather, playing, base, fire, dark, rain, snow]);
  return (
    <>
      <canvas
        ref={ref}
        className="realmSky"
        aria-hidden="true"
        hidden={!playing}
        data-season={season}
        data-weather={weather}
      />
      <button
        className="almanac"
        aria-label="Map animation"
        aria-pressed={playing}
        onClick={toggle}
        title={playing ? "Pause map effects" : "Play map effects"}
      >
        <Icon size={16} />
        {season} · {weather}
        {playing ? <Pause size={12} /> : <Play size={12} />}
      </button>
    </>
  );
}
