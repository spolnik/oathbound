import { InterceptionRisk } from "./InterceptionRisk";
import { wonderCut } from "./wonders";
import { crises, activeCrisis, estateChange } from "./crises";
import { lostBanner, banners } from "./lostBanners";
import {
  landmarks as warSites,
  boundaries,
  regions,
  venueName,
} from "./renown";
import { SceneLoading } from "../SceneLoading";
import { planDays, planAt } from "./countermarch";
import {
  scoutReach,
  marchRisk,
  exposure,
  keepThreat,
  type Cover,
} from "./exposure";
import { GreenMark, greenLabel } from "./HouseCouncil";
import { houses as exiles } from "./emerald";
import { garethTarget, lastNight } from "./gareth";
import { WinterMark } from "./WinterWatch";
import { Snowflake } from "lucide-react";
import { crossing, iceFare, thawDay } from "./iceRoads";
import { openPass } from "./winter";
import { BellMark } from "./BellCouncil";
import { WarTable } from "./WarTable";
import { ride } from "./canter";
import { playHoofbeat } from "../music";
import { castleTown } from "./citadels";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useMemo,
  type PointerEvent,
} from "react";
import {
  TreePine,
  Plus,
  Minus,
  Focus,
  Swords,
  Compass,
  Flag,
  Map as MapIcon,
  MousePointer2,
  Shield,
  Castle,
} from "lucide-react";
import { armies, activeId, companyAt, type Army } from "./armies";
import { Wagon } from "./Wagon";
import { hidden, woodland, convoyPace } from "./warfare";
import { stories, destination } from "./valleys";
import { addresses, knownLetters } from "./letters";
import { BookOpen, Mail } from "lucide-react";
import { siegeSignals } from "./relief";
import { roadBadge } from "./ironhold";
import { Wheat, Tent, Crown, Pickaxe, Anchor, Coins } from "lucide-react";
import { flag, nameOf } from "./diplomacy";
import { passages } from "./depths";
import { Face } from "../ui";
import { names } from "../game";
import { tiers } from "./town";
import { campaign, home, sites, type Side } from "./realms";
import {
  difficulty,
  scoutClash,
  navigation,
  observed,
  currentSight,
  left,
  threatened,
  locationName,
  allowance,
  type World,
} from "./world";
import { halls } from "../modes";
import { travel, randomFor, banks, hallIndex } from "./land";
import { regionAt } from "./chart";
import { loadArt, position, drawCountry, sizeOf, tw, th, haze } from "./paint";
import "./atlas.css";
import { atlasDetail } from "./atlasDetail";
import { ashGoal } from "./cinder";
import { AshMark, ashLabel } from "./CinderCouncil";
import { loadLandmarks } from "./landmarks";
import { readSociety } from "./economy";
import { loadWard } from "./wardArt";
import { styleOf } from "./wardStyle";
import { MapWard, RoadFreight } from "./MapIndustry";
import { Hamlet, Skies } from "./LivingMap";
import { district, climate } from "./climate";

export type Journey = { side: Side; steps: number[]; next: World };
type Coord = { x: number; y: number };
// Round bends without cutting across blocked diagonals.
function along(trail: Coord[], length: number[], distance: number) {
  let i = 1;
  while (i < trail.length - 1 && distance > length[i]) i++;
  const u = (distance - length[i - 1]) / (length[i] - length[i - 1] || 1);
  const b = trail[i - 1],
    c = trail[i];
  // Long links cross the canopy or river. Avoid feeding their length into the
  // adjacent ground splines, which would send riders backwards before a jump.
  if (length[i] - length[i - 1] > 2 * tw)
    return { x: b.x + (c.x - b.x) * u, y: b.y + (c.y - b.y) * u };
  const a = length[i - 1] - length[i - 2] > 2 * tw ? b : (trail[i - 2] ?? b),
    d = length[i + 1] - length[i] > 2 * tw ? c : (trail[i + 1] ?? c);
  function interpolate(axis: "x" | "y") {
    const delta = c[axis] - b[axis],
      m0 = (c[axis] - a[axis]) * 0.5,
      m1 = (d[axis] - b[axis]) * 0.5;
    return (
      b[axis] +
      u * (m0 + u * (3 * delta - 2 * m0 - m1 + u * (m0 + m1 - 2 * delta)))
    );
  }
  return { x: interpolate("x"), y: interpolate("y") };
}
const limit = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, n));
type View = { x: number; y: number; z: number };
const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function fog(
  canvas: HTMLCanvasElement,
  tint: HTMLCanvasElement,
  w: World,
  nav: ReturnType<typeof navigation>,
) {
  const ctx = canvas.getContext("2d")!,
    b = nav.board,
    { cols, rows } = b;
  const lit = currentSight(w, 0);
  const scale = 5;
  canvas.width = cols * scale;
  canvas.height = rows * scale;
  const mask = document.createElement("canvas");
  mask.width = canvas.width;
  mask.height = canvas.height;
  const g = mask.getContext("2d")!;
  const r = randomFor(w.chapter + 277);
  for (let k = 0; k < b.ids.length; k++) {
    const x = (k % cols) * scale,
      y = Math.floor(k / cols) * scale;
    if (nav.allowed[k] === 0) {
      g.fillStyle = "#10192a";
      g.fillRect(x, y, scale, scale);
      g.beginPath();
      g.arc(x + 2.5, y + 2.5, 3 + r() * 7, 0, Math.PI * 2);
      g.fill();
    } else if (!lit[k] && b.ids[k] !== home[1]) {
      g.fillStyle = "#09122a6b";
      g.fillRect(x, y, scale, scale);
    }
  }
  ctx.filter = "blur(4px)";
  ctx.drawImage(mask, 0, 0);
  ctx.filter = "none";
  ctx.globalCompositeOperation = "source-atop";
  for (let j = 0; j < 800; j++)
    haze(
      ctx,
      r() * canvas.width,
      r() * canvas.height,
      r() * 26 + 3,
      r() * 16 + 4,
      j % 3 ? "#61788844" : "#080715ab",
    );
  ctx.globalCompositeOperation = "source-over";
  // Mark contested ground underneath the scenery. Fog stays over both.
  tint.width = canvas.width;
  tint.height = canvas.height;
  const border = tint.getContext("2d")!;
  for (let k = 0; k < b.ids.length; k++) {
    const area = b.region[k];
    if (!nav.allowed[k] || !nav.areas.has(area) || !nav.sites.has(area))
      continue;
    const x = (k % cols) * scale,
      y = Math.floor(k / cols) * scale;
    border.fillStyle = "#a52b241f";
    border.fillRect(x, y, scale, scale);
    border.fillStyle = "#ec8b5569";
    for (const delta of [-1, 1]) {
      if (b.region[k + delta] !== area)
        border.fillRect(x + (delta > 0 ? scale - 1 : 0), y, 1, scale);
      if (b.region[k + delta * cols] !== area)
        border.fillRect(x, y + (delta > 0 ? scale - 1 : 0), scale, 1);
    }
  }
}
function Rider({
  ready,
  rival,
  node,
}: {
  ready: boolean;
  rival: boolean;
  node: React.RefObject<HTMLDivElement | null>;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    // Keep the flag and travel anchor live while the survey is painting.
    // Early switches to the valley never need the offscreen horse renderer.
    const marker = node.current;
    if (!ready || !marker) return;
    let live = true,
      frame = 0,
      last = 0;
    const canvas = ref.current;
    let model: ReturnType<typeof import("./rider").standard> | undefined;
    import("./rider")
      .then(({ standard }) => {
        if (!live || !canvas) return;
        model = standard(canvas, rival);
        // A restored 2D surface needs a fresh frame even under reduced motion.
        canvas.oncontextlost = () => {
          if (node.current) delete node.current.dataset.mounted;
        };
        canvas.oncontextrestored = () => {
          last = 0;
        };
        const draw = (now: number) => {
          const el = node.current;
          if (!live || !el || !model) return;
          const walk = Number(el.dataset.walk ?? 0);
          if (
            !el.hidden &&
            (!last || walk > 0 || (!reduce() && now - last >= 60))
          ) {
            const rendered = model.draw(
              reduce() ? 0 : now / 1000,
              walk,
              Number(el.dataset.angle ?? (rival ? -1.07 : 1.04)),
              Number(el.dataset.stride ?? 0),
            );
            if (rendered) {
              last = now;
              el.dataset.mounted = "true";
            }
          }
          frame = requestAnimationFrame(draw);
        };
        frame = requestAnimationFrame(draw);
      })
      .catch(() => {
        /* The company standard remains usable without WebGL. */
      });
    return () => {
      live = false;
      cancelAnimationFrame(frame);
      if (canvas) {
        canvas.oncontextlost = null;
        canvas.oncontextrestored = null;
      }
      delete marker.dataset.mounted;
      model?.dispose();
    };
  }, [ready, rival, node]);
  return (
    <div
      ref={node}
      className={"standardBearer" + (rival ? " enemyStandard" : "")}
    >
      <i />
      <Flag className="footStandard" />
      <canvas ref={ref} />
    </div>
  );
}

function Stationed({
  ready,
  army,
  rival,
  x,
  y,
  act,
}: {
  ready: boolean;
  army: Army;
  rival: boolean;
  x: number;
  y: number;
  act: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div
      className={"stationed" + (rival ? " hostile" : "")}
      style={{ left: x, top: y }}
    >
      <Rider node={ref} rival={rival} ready={ready} />
      <button
        data-site={army.position}
        aria-label={
          (rival ? "Inspect rival " : "Select army ") +
          (army.id + 1) +
          " · " +
          names[army.team[0]]
        }
        onPointerDown={(e) => e.stopPropagation()}
        onClick={act}
      >
        <span>
          {tiers[army.id + 1]} · {names[army.team[0]]}
        </span>
      </button>
    </div>
  );
}
export function Atlas({
  switchMap,
  w,
  selected,
  select,
  recenter,
  inspectPlan,
  journey,
  review,
  arrive,
  order,
  lead,
}: {
  switchMap: () => void;
  town: () => void;
  w: World;
  selected: number;
  select: (i: number) => void;
  recenter: number;
  inspectPlan?: (at: number) => void;
  journey?: Journey;
  review?: () => void;
  arrive: () => void;
  order: (to: number, cover?: Cover) => void;
  lead: (id: number) => void;
}) {
  const player = w.sides[0],
    rival = w.sides[1];
  const nav = useMemo(() => navigation(w, 0), [w]),
    b = nav.board,
    { cols, rows } = b;
  const shafts = useMemo(() => new Set(passages(w).map((c) => c.surface)), [w]);
  const isTunnel = (from: number, to: number) =>
    nav.tunnels?.get(b.at(from))?.cell === b.at(to);
  const storySites = useMemo(
    () =>
      new Set(
        stories(w)
          .filter(
            (e) =>
              !w.regions?.[e.key]?.close &&
              (w.regions?.[e.key] || w.map[destination(w, e)].owner === 0),
          )
          .map((e) => destination(w, e)),
      ),
    [w],
  );
  const post = useMemo(
    () => new Set(knownLetters(w).flatMap((e) => addresses(w, e))),
    [w],
  );
  const W = tw * cols,
    H = th * rows,
    cell = (x: number, y: number) => x + y * cols;
  const path = nav.plan(selected);
  const reach = useMemo(() => scoutReach(w, 0, nav), [w, nav]);
  const risk = marchRisk(w, nav, reach, path);
  const watch =
    !journey &&
    !w.pending &&
    risk &&
    (selected === player.position || !!path?.today.length)
      ? risk
      : undefined;
  const contact = review && scoutClash(w, 0, selected);
  const opponent = reach.find((r) => r.a.position === selected)?.report;
  const p = player.position,
    enemy = rival.position;
  const rivalInSight = !hidden(rival) && observed(w, 0, enemy);
  const box = useRef<HTMLDivElement>(null),
    stage = useRef<HTMLDivElement>(null);
  const detail = useRef<ReturnType<typeof atlasDetail> | null>(null),
    scenery = useRef<HTMLCanvasElement>(null);
  const highlandsCanvas = useRef<HTMLCanvasElement>(null);
  const ground = useRef<HTMLCanvasElement>(null),
    guardTint = useRef<HTMLCanvasElement>(null),
    veil = useRef<HTMLCanvasElement>(null),
    mini = useRef<HTMLCanvasElement>(null);
  const our = useRef<HTMLDivElement>(null),
    their = useRef<HTMLDivElement>(null);
  const [ward, setWard] = useState<Awaited<ReturnType<typeof loadWard>>>();
  const city = styleOf(w.chapter, readSociety(w, 0).house);
  // A new world object is saved after every move. Only changing the fixed
  // shrine or bell sites warrants repainting the full terrain.
  const ash = !!w.cinder;
  const liftKey = w.karth?.lifts.join(",");
  const tree = w.emerald?.tree;
  const [hart, heron, moth] = w.emerald?.roads.map((r) => r.spring) ?? [];
  const source = w.bells?.source;
  const [abbeyWest, abbeyEast, southWest, southEast] =
    w.winter?.lanes.flatMap((l) => l.beacons) ?? [];
  const [upperVillage, lowerVillage] =
    w.winter?.lanes.map((l) => l.village) ?? [];
  const [west, north, east] = w.bells?.shrines ?? [];
  const [table, openTable] = useState(false);
  const [attempt, retry] = useState(0);
  const [failed, setFailed] = useState(false);
  const [loaded, show] = useState(false),
    [overview, toggle] = useState(true);
  const [hover, inspect] = useState<number>();
  const [playing, play] = useState(
    () => !reduce() && localStorage.getItem("oathbound-map-motion") !== "off",
  );
  const [locked, warn] = useState("");
  const view = useRef<View>({
    ...position(b, p),
    z:
      w.opening && p === home[0] && w.day === 1
        ? limit((window.innerHeight - 80) / 1250, 0.45, 0.83)
        : window.innerWidth < 700
          ? 0.565
          : 0.83,
  });
  const drag = useRef(new Map<number, Coord>());
  const moved = useRef(false),
    pinched = useRef(false);
  const finish = useRef(arrive);
  useLayoutEffect(() => {
    finish.current = arrive;
  });
  function camera(x = view.current.x, y = view.current.y, z = view.current.z) {
    const el = box.current;
    if (!el || !stage.current) return;
    const width = el.clientWidth,
      height = el.clientHeight;
    z = limit(z, Math.max(0.45, width / W, height / H), 1.95);
    const dx = width / (2 * z),
      dy = height / (2 * z);
    x = limit(x, dx, W - dx);
    y = limit(y, dy, H - dy);
    view.current = { x, y, z };
    detail.current?.show(x, y, dx, dy, z);
    stage.current.dataset.zoom =
      z < 0.63 ? "far" : z > 1.13 ? "near" : "travel";
    const st = stage.current.style;
    st.transform =
      "translate3d(" +
      (width / 2 - x * z) +
      "px," +
      (height / 2 - y * z) +
      "px,0) scale(" +
      z +
      ")";
    st.setProperty("--label", String(limit(1 / z, 0.68, 1.58)));
    const region = el.querySelector<HTMLElement>(".districtTitle");
    if (region) {
      const name = regionAt(b, x / tw, y / th);
      if (region.textContent !== name) region.textContent = name;
    }
    const rect = el.querySelector<HTMLElement>(".locator");
    if (rect)
      Object.assign(rect.style, {
        left: ((x - dx) * 100) / W + "%",
        top: ((y - dy) * 100) / H + "%",
        width: (dx * 200) / W + "%",
        height: (dy * 200) / H + "%",
      });
  }
  function focus(id: number) {
    const a = position(b, id);
    camera(a.x, a.y - 64);
  }
  function zoom(mult: number, origin?: Coord) {
    const el = box.current!;
    const v = view.current;
    const next = limit(v.z * mult, 0.45, 1.95);
    const rect = el.getBoundingClientRect();
    const x = origin ? origin.x - rect.left - rect.width / 2 : 0,
      y = origin ? origin.y - rect.top - rect.height / 2 : 0;
    camera(
      v.x + x * (1 / v.z - 1 / next),
      v.y + y * (1 / v.z - 1 / next),
      next,
    );
  }
  function pick(id: number) {
    pickDestination({ w, journey, selected, select, order }, nav, id, warn);
  }
  function target(
    e: PointerEvent<HTMLDivElement> | React.MouseEvent<HTMLDivElement>,
  ) {
    const hit = (e.target as HTMLElement).closest<HTMLElement>("[data-site]");
    if (hit) return Number(hit.dataset.site);
    const r = stage.current!.getBoundingClientRect();
    const x = Math.floor(((e.clientX - r.left) * cols) / r.width),
      y = Math.floor(((e.clientY - r.top) * rows) / r.height);
    const k = cell(x, y);
    if (x < 0 || x >= cols || y < 0 || y >= rows || !nav.allowed[k]) return;
    return b.ids[k];
  }
  const weather = climate(w).weather;
  const sky = useRef(weather),
    motion = useRef(playing);
  useEffect(() => {
    sky.current = weather;
    motion.current = playing;
    detail.current?.weather(playing, weather);
  }, [playing, weather]);
  useEffect(() => {
    let alive = true;
    setFailed(false);
    Promise.all([
      loadArt(),
      b.chapter === 0 ||
      (b.chapter === 1 && source !== undefined) ||
      (b.chapter === 2 && abbeyWest !== undefined) ||
      ash ||
      liftKey !== undefined ||
      tree !== undefined
        ? loadLandmarks(b.chapter)
        : undefined,
      loadWard(b.chapter, city),
      w.renown
        ? (async () => {
            const image = new Image();
            image.src = "/atlas/renown.webp";
            await image.decode();
            return { image, sites: warSites(0) };
          })().catch(() => undefined)
        : undefined,
    ])
      .then(([a, landmarks, sheet, warArt]) => {
        if (!alive || !ground.current) return;
        const sites = ash
          ? { ash: true as const }
          : liftKey !== undefined
            ? { lifts: liftKey.split(",").map(Number) }
            : tree !== undefined
              ? {
                  tree,
                  springs: [hart, heron, moth],
                  seats: exiles.map((h) => h.seat),
                }
              : abbeyWest !== undefined
                ? {
                    beacons: [abbeyWest, abbeyEast, southWest, southEast],
                    villages: [upperVillage, lowerVillage],
                  }
                : source !== undefined
                  ? { source, shrines: [west, north, east] }
                  : undefined;
        const painted = drawCountry(
          ground.current,
          b,
          a,
          landmarks,
          !!sheet,
          sites,
          w.marches?.sites,
          warArt,
        );
        const layers = atlasDetail(scenery.current!, painted, ground.current);
        detail.current = layers;
        layers.weather(motion.current, sky.current);
        import("./highlands")
          .then(({ highlands }) => {
            if (!alive || !highlandsCanvas.current || !ground.current) return;
            layers.attach(
              highlands(
                highlandsCanvas.current,
                b,
                ground.current,
                guardTint.current!,
                a,
                layers.refresh,
              ),
            );
          })
          .catch(() => {
            /* The painted atlas remains playable. */
          });
        camera();
        setWard(sheet);
        show(true);
      })
      .catch(() => {
        if (alive) {
          show(false);
          setFailed(true);
        }
      });
    return () => {
      alive = false;
      detail.current?.dispose();
      detail.current = null;
    };
  }, [
    attempt,
    b,
    city,
    ash,
    liftKey,
    tree,
    hart,
    heron,
    moth,
    source,
    west,
    north,
    east,
    abbeyWest,
    abbeyEast,
    southWest,
    southEast,
    upperVillage,
    lowerVillage,
  ]);
  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const change = () =>
      play(
        !motion.matches &&
          localStorage.getItem("oathbound-map-motion") !== "off",
      );
    motion.addEventListener("change", change);
    return () => motion.removeEventListener("change", change);
  }, []);
  useLayoutEffect(() => {
    const el = box.current!;
    function wheel(e: WheelEvent) {
      if (
        e.ctrlKey ||
        !e.deltaY ||
        el.dataset.travel ||
        (e.target as HTMLElement).closest("dialog")
      )
        return;
      e.preventDefault();
      zoom(Math.exp(-limit(e.deltaY, -150, 150) * 0.00165), {
        x: e.clientX,
        y: e.clientY,
      });
    }
    let compact = window.innerWidth < 700;
    const resize = new ResizeObserver(() => {
      const next = window.innerWidth < 700;
      if (next !== compact) {
        compact = next;
        const pos = position(b, Number(our.current?.dataset.location ?? p));
        camera(pos.x, pos.y - 64, next ? 0.565 : 0.83);
      } else camera();
    });
    resize.observe(el);
    el.addEventListener("wheel", wheel, { passive: false });
    return () => {
      resize.disconnect();
      el.removeEventListener("wheel", wheel);
    };
  }, []);
  useLayoutEffect(() => {
    focus(
      (recenter > 0 &&
        ((w.renown && warSites(0).includes(selected)) ||
          nav.sites.has(selected) ||
          roadBadge(w, selected) ||
          storySites.has(selected) ||
          post.has(selected) ||
          selected === w.opening?.report?.at ||
          selected === w.opening?.mill ||
          selected === w.opening?.payroll ||
          w.dispatches?.some((d) => d.target === selected) ||
          nav.supply.isolated.includes(selected) ||
          nav.areas.has(selected) ||
          w.road?.seats.includes(selected) ||
          w.road?.supply.flat().includes(selected))) ||
        selected === w.portents?.boss?.at ||
        selected === player.contract?.target ||
        selected === w.hall?.rescueAt ||
        w.sides.some((r) => r.court?.seat === selected) ||
        selected === home[1]
        ? selected
        : p,
    );
  }, [recenter, p]);
  useLayoutEffect(() => {
    fog(veil.current!, guardTint.current!, w, nav);
    detail.current?.borders();
    const place = (el: HTMLDivElement, id: number) => {
      const { x, y } = position(b, id);
      el.style.transform = "translate3d(" + x + "px," + y + "px,0)";
      el.dataset.walk = "0";
      el.dataset.location = String(id);
    };
    place(our.current!, p);
    place(their.current!, enemy);
    their.current!.hidden = !rivalInSight;
    camera();
    if (!mini.current) return;
    const g = mini.current.getContext("2d")!;
    g.drawImage(detail.current?.mini ?? ground.current!, 0, 0, 315, 195);
    g.drawImage(veil.current!, 0, 0, 315, 195);
    function marker(id: number, color: string, size: number) {
      const { x, y } = position(b, id);
      g.beginPath();
      g.arc((x * 315) / W, (y * 195) / H, size, 0, 2 * Math.PI);
      g.fillStyle = color;
      g.fill();
      g.strokeStyle = "#121722";
      g.lineWidth = 1;
      g.stroke();
    }
    for (const [id, v] of nav.sites) {
      marker(
        id,
        v.owner === 1 ? "#ff6752" : v.owner === 0 ? "#51c6ff" : "#ffe39d",
        v.kind === "C" ? 6 : 3,
      );
    }
    for (const a of armies(rival))
      if (!hidden(rival, a.id) && observed(w, 0, a.position))
        marker(a.position, "#ff4030", 6);
    for (const a of player.companies ?? []) marker(a.position, "#63c8ff", 5);
    marker(p, "#f8ffff", 6);
  }, [w, nav, overview, loaded]);
  useEffect(() => {
    if (!journey) return;
    const { side, steps } = journey,
      node = side ? their.current! : our.current!;
    if (reduce() || steps.length < 2) {
      if (steps.length > 1) playHoofbeat(b.surface[b.at(steps[0])], 0, !!side);
      finish.current();
      return;
    }
    const trail = steps.map((id) => position(b, id));
    const length = [0];
    for (let j = 1; j < trail.length; j++)
      length.push(
        length[j - 1] +
          Math.hypot(trail[j].x - trail[j - 1].x, trail[j].y - trail[j - 1].y),
      );
    const total = length.at(-1)!;
    const duration = limit(total * (side ? 1.12 : 1.87), 320, 2140);
    const startView = view.current;
    let lastBeat = -1,
      segment = 1;
    let raf = 0,
      start = 0;
    function tick(now: number) {
      if (!start) start = now;
      const t = Math.min(1, (now - start) / duration),
        { distance: dist, walk, beat: stride } = ride(t, total, duration);
      const { x, y } = along(trail, length, dist);
      while (segment < length.length - 1 && length[segment] < dist) segment++;
      const below = isTunnel(steps[segment - 1], steps[segment]);
      node.toggleAttribute("data-below", below);
      if (journey?.next.emerald)
        node.toggleAttribute(
          "data-canopy",
          !below &&
            !crossing(nav.ice, steps[segment - 1], steps[segment]) &&
            length[segment] - length[segment - 1] > 2 * tw,
        );
      const beat = Math.floor(stride / Math.PI);
      if (t < 1 && beat !== lastBeat && !below) {
        const cell = b.at(steps[segment]);
        if (
          b.surface[cell] !== "water" &&
          length[segment] - length[segment - 1] < tw * 2
        ) {
          playHoofbeat(b.surface[cell], beat, !!side);
          if (motion.current && b.surface[cell] !== "bridge" && stage.current) {
            const puff = document.createElement("i");
            puff.className = "hoofDust";
            puff.style.left = x + "px";
            puff.style.top = y + "px";
            puff.style.color =
              sky.current === "Snow"
                ? "#dceaff"
                : sky.current === "Rain"
                  ? "#947762"
                  : "#e3bf8a";
            stage.current.appendChild(puff);
            puff.animate(
              [
                { transform: "translate(-50%,-50%) scale(.36)", opacity: 0.95 },
                {
                  transform:
                    "translate(" +
                    (beat % 2 ? "-90%" : "-15%") +
                    ",-86%) scale(1.35)",
                  opacity: 0,
                },
              ],
              { duration: 590, easing: "ease-out" },
            ).onfinish = () => puff.remove();
          }
        }
        lastBeat = beat;
      }
      const a = along(trail, length, Math.max(dist - 14, 0)),
        d = along(trail, length, Math.min(dist + 24, total));
      node.hidden = false;
      node.dataset.walk = String(walk);
      node.dataset.stride = String(stride);
      node.dataset.angle = String(Math.atan2(d.x - a.x, (d.y - a.y) * 1.31));
      node.style.transform = "translate3d(" + x + "px," + y + "px,0)";
      // Follow the company from a panned view. Always return after watching a rival.
      const u = side ? Math.sin(t * Math.PI) ** 2 : Math.min(t * 2.1, 1);
      const blend = u * u * (3 - 2 * u);
      camera(
        startView.x + (x - startView.x) * blend,
        startView.y + (y - 64 - startView.y) * blend,
      );
      if (t < 1) raf = requestAnimationFrame(tick);
      else finish.current();
    }
    raf = requestAnimationFrame(tick);
    return () => {
      node.dataset.walk = "0";
      node.removeAttribute("data-canopy");
      node.removeAttribute("data-below");
      cancelAnimationFrame(raf);
    };
  }, [journey, b]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        journey ||
        box.current?.closest("[inert]") ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey
      )
        return;
      if ((e.target as HTMLElement).closest("input,dialog,select")) return;
      const v = view.current;
      const delta = (
        {
          ArrowLeft: [-1, 0],
          ArrowRight: [1, 0],
          ArrowUp: [0, -1],
          ArrowDown: [0, 1],
        } as Record<string, number[]>
      )[e.key];
      if (delta) {
        e.preventDefault();
        camera(v.x + (delta[0] * 52) / v.z, v.y + (delta[1] * 52) / v.z);
      }
      if (e.key.toLowerCase() === "m" && b.grand && loaded) openTable(true);
      if (e.key === "Escape") {
        select(p);
        warn("");
      }
      if (e.key === "Home") {
        e.preventDefault();
        focus(p);
      }
      if (
        e.key === "Enter" &&
        !(e.target as HTMLElement).closest("button") &&
        selected !== p
      )
        pick(selected);
      if (e.key === "+" || e.key === "=") zoom(1.2);
      if (e.key === "-") zoom(0.83);
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  function move(e: PointerEvent<HTMLDivElement>) {
    const pointers = drag.current,
      prev = pointers.get(e.pointerId);
    if (!prev) {
      if (e.pointerType !== "touch") inspect(target(e));
      return;
    }
    const next = { x: e.clientX, y: e.clientY };
    if (pointers.size === 2) {
      const other = [...pointers].find(([id]) => id !== e.pointerId)![1];
      const dist = (q: Coord) =>
        Math.max(1, Math.hypot(q.x - other.x, q.y - other.y));
      zoom(dist(next) / dist(prev), {
        x: (other.x + next.x) / 2,
        y: (other.y + next.y) / 2,
      });
      pinched.current = true;
    } else {
      const dx = next.x - prev.x,
        dy = next.y - prev.y;
      if (!moved.current && Math.hypot(dx, dy) < 5) return;
      const v = view.current;
      camera(v.x - dx / v.z, v.y - dy / v.z, v.z);
    }
    inspect(undefined);
    moved.current = true;
    pointers.set(e.pointerId, next);
  }
  const route = path?.steps ?? [];
  const tunnelTravel = route.some((id, j) => isTunnel(route[j - 1] ?? p, id));
  const iceTravel = route.some((id, j) =>
    crossing(nav.ice, route[j - 1] ?? p, id),
  );
  const landings = nav.ice.flatMap((c) => [c.west, c.east]);
  const iceTip =
    "Ice crossing · " + iceFare + " MP · Thaw day " + thawDay(w.day);
  const livingTravel =
    w.emerald &&
    route.some(
      (id, j) =>
        !isTunnel(route[j - 1] ?? p, id) &&
        !crossing(nav.ice, route[j - 1] ?? p, id) &&
        !b.exits[b.at(route[j - 1] ?? p)].some(
          (edge) => edge.cell === b.at(id),
        ),
    );
  const foraging = new Set(path?.forage);
  const siteName = (id: number) =>
    woodland(w, id) && !b.finds.has(id)
      ? "Forest edge · Ambush ground"
      : b.finds.has(id) && !w.taken?.includes(id)
        ? "Treasure chest"
        : nav.sites.has(id)
          ? sites[nav.sites.get(id)!.kind] + " · " + locationName(w, id)
          : locationName(w, id);
  const cursor = hover === undefined ? undefined : nav.plan(hover);
  function jump(e: PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    camera(
      ((e.clientX - rect.left) / rect.width) * W,
      ((e.clientY - rect.top) / rect.height) * H,
    );
  }
  return (
    <div
      className="atlas worldMap"
      data-paused={!playing || undefined}
      data-travel={journey ? (journey.side ? "rival" : "company") : undefined}
      ref={box}
    >
      <div
        className="countryView"
        tabIndex={0}
        role="region"
        aria-label="Explore the realm"
        onContextMenu={(e) => {
          e.preventDefault();
          if (!journey) {
            select(p);
            warn("");
          }
        }}
        onPointerDown={(e) => {
          if (journey || e.button !== 0) return;
          if (!drag.current.size) {
            moved.current = pinched.current = false;
          }
          drag.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={move}
        onPointerLeave={() => inspect(undefined)}
        onPointerCancel={(e) => drag.current.delete(e.pointerId)}
        onPointerUp={(e) => {
          if (
            !drag.current.delete(e.pointerId) ||
            moved.current ||
            pinched.current ||
            journey
          )
            return;
          const hit = document
            .elementFromPoint(e.clientX, e.clientY)
            ?.closest<HTMLElement>("[data-site]");
          const id = hit ? Number(hit.dataset.site) : target(e);
          if (id === undefined) {
            warn("Unexplored land · scout closer");
            return;
          }
          if (!travel[b.surface[b.at(id)]]) {
            warn(locationName(w, id) + " · impassable");
            return;
          }
          pick(id);
        }}
      >
        <div
          className="atlasStage overland"
          ref={stage}
          style={{ width: W, height: H }}
        >
          <canvas className="country" ref={ground} />
          <canvas
            className="highlands"
            ref={highlandsCanvas}
            aria-hidden="true"
          />
          <canvas className="guardTerrain" ref={guardTint} aria-hidden="true" />
          <canvas className="mapDetail" ref={scenery} aria-hidden="true" />
          <div className="wind" />
          {nav.ice.map(({ west, east }) => {
            const a = position(b, west),
              z = position(b, east);
            return (
              <div
                key={west}
                className="winterFord"
                style={{ left: a.x, top: a.y, width: z.x - a.x }}
              >
                {[west, east].map((id) => (
                  <button
                    key={id}
                    data-site={id}
                    aria-label={"Ice landing " + id}
                    title={iceTip}
                    onClick={(e) => {
                      if (!e.detail) pick(id);
                    }}
                  >
                    <Snowflake size={20} />
                  </button>
                ))}
              </div>
            );
          })}
          <RoadFreight w={w} nav={nav} />
          <div className="riverLight" aria-hidden="true">
            {w.chapter !== 5 &&
              b.crossings.map((row) => {
                const { center, width } = banks(w.chapter, row + 3.5, cols);
                return (
                  <span
                    key={row}
                    className="rapidMist"
                    style={{
                      left: (center + 0.5 - width * 0.7) * tw,
                      width: width * 1.4 * tw,
                      top: (row + 4) * th,
                    }}
                  />
                );
              })}
            {Array.from({ length: rows }, (_, j) => {
              if (b.crossings.some((k) => Math.abs(k - j) < 2)) return null;
              const { center, width } = banks(w.chapter, j, cols);
              return (
                <i
                  key={j}
                  style={{
                    left:
                      ((center + 0.5 + Math.sin(j * 12.7) * width * 0.61) * W) /
                      cols,
                    top: ((j + 0.5) * H) / rows,
                    animationDelay: -((j * 3.93) % 3) + "s",
                  }}
                />
              );
            })}
          </div>
          {w.map.map((v, id) => {
            if (v.owner === null || !observed(w, 0, id)) return null;
            const site = district(w, id);
            if (!site) return null;
            const { x, y } = position(b, id);
            return (
              <div
                key={id}
                style={{
                  position: "absolute",
                  left: x,
                  top: y,
                  pointerEvents: "none",
                }}
              >
                {ward && id === home[0] ? (
                  <MapWard w={w} sheet={ward} />
                ) : (
                  <Hamlet
                    id={id}
                    site={site}
                    kind={v.kind}
                    repairs={(v.repairsUntil ?? 0) > w.day}
                    isolated={nav.supply.isolated.includes(id)}
                    width={sizeOf(v.kind)}
                  />
                )}
              </div>
            );
          })}
          <canvas className="mist" ref={veil} />
          {w.renown &&
            boundaries.map(
              (x, i) =>
                i + 1 >= w.renown![0].opened.length && (
                  <div
                    className="warFrontier"
                    key={i}
                    style={{ left: (x * tw * b.cols) / 105 }}
                  >
                    {[0.18, 0.52, 0.83].map((y) => (
                      <span key={y} style={{ top: y * H }}>
                        {
                          [
                            "Mountain pass",
                            "Old bridge",
                            "Wardstones",
                            "Royal gates",
                          ][i]
                        }{" "}
                        · {regions[i + 1]}
                      </span>
                    ))}
                  </div>
                ),
            )}
          {w.renown &&
            warSites(0).map((id, i) => {
              const pos = position(b, id);
              return (
                <button
                  key={i}
                  type="button"
                  className="warBeacon"
                  data-site={id}
                  data-found={w.renown![0].discovered.includes(i)}
                  aria-pressed={selected === id}
                  style={{ left: pos.x, top: pos.y + 52 }}
                  onClick={(e) => {
                    if (!e.detail) pick(id);
                  }}
                >
                  {venueName(w, 0, i)}
                </button>
              );
            })}
          {[...nav.sites].map(([id, v]) => {
            const { x, y } = position(b, id),
              size = sizeOf(v.kind);
            const foreign = flag(w, id),
              court = foreign === undefined ? undefined : w.sides[foreign];
            const guard = threatened(w, id),
              owner = v.owner;
            const hiddenBanner = lostBanner(w, id);
            const event = activeCrisis(w),
              here = event?.at === id,
              estate = estateChange(w, id);
            const goal = ash
              ? ashGoal(w, id)
              : v.kind === campaign[w.chapter].aim &&
                !player.seals.includes(id) &&
                w.day >= v.next;
            const danger = keepThreat(w, nav, reach, id);
            const seat = w.road?.seats.includes(id);
            const signals =
              w.road && home.includes(id)
                ? siegeSignals(w, id === home[0] ? 0 : 1)
                : undefined;
            const grain =
              w.road?.supply.findIndex((list) => list.includes(id)) ?? -1;
            const camp = grain >= 0 && owner === 1 - grain && v.fortified;
            const winterLane = w.winter?.lanes.find(
              (l) =>
                l.bridge === id || l.village === id || l.beacons.includes(id),
            );
            const green = greenLabel(w, id),
              signature = green ?? ashLabel(w, id);
            const landmarkName =
              v.kind === "O" && w.karth?.lifts.includes(id)
                ? "Mine lift"
                : signature
                  ? signature
                  : winterLane
                    ? winterLane.bridge === id
                      ? openPass(w, id)
                        ? v.name
                        : "Snowbound"
                      : winterLane.village === id
                        ? v.name
                        : player.seals.includes(id)
                          ? "Beacon lit"
                          : "Signal tower"
                    : source === id
                      ? "Buried bell"
                      : w.bells?.shrines.includes(id)
                        ? "Sanctuary"
                        : undefined;
            const label = w.mandate?.sites.includes(id)
              ? "Western seat"
              : w.marches?.sites.includes(id)
                ? "Frontier keep"
                : camp
                  ? "Siege camp"
                  : grain >= 0
                    ? grain === 0
                      ? "Ironhold grain"
                      : "Royal grain"
                    : seat
                      ? "Council seat"
                      : castleTown(w.chapter, id)
                        ? "Castle town"
                        : v.kind === "F"
                          ? halls[hallIndex(w.chapter, id, v)]
                          : v.kind === "P"
                            ? guard
                              ? "Guarded bridge"
                              : "Open bridge"
                            : v.kind === "C"
                              ? v.name
                              : sites[v.kind];
            const tag = roadBadge(w, id);
            const shown =
              !!signature ||
              !!winterLane ||
              grain >= 0 ||
              seat ||
              selected === id ||
              hover === id ||
              castleTown(w.chapter, id) ||
              id === p ||
              v.kind === "C" ||
              v.kind === "P" ||
              v.kind === "F" ||
              goal;
            return (
              <button
                key={id}
                className={
                  "mapPlace " +
                  (guard ? "hostile " : "") +
                  (owner === null ? "" : owner ? "redKeep" : "blueKeep")
                }
                style={{ left: x, top: y, width: size, height: size * 0.93 }}
                data-site={id}
                data-important={
                  !!(
                    signature ||
                    id === w.wonder?.at ||
                    here ||
                    hiddenBanner ||
                    winterLane ||
                    (w.bells &&
                      (w.bells.shrines.includes(id) ||
                        w.bells.risen.includes(id) ||
                        w.bells.source === id)) ||
                    v.kind === "C" ||
                    v.kind === "P" ||
                    goal ||
                    w.mandate?.sites.includes(id) ||
                    w.marches?.sites.includes(id) ||
                    seat ||
                    tag ||
                    grain >= 0 ||
                    id === p
                  ) || undefined
                }
                aria-label={
                  (w.mandate?.sites.includes(id)
                    ? "Western seat · " + v.name
                    : w.marches?.sites.includes(id)
                      ? "Frontier keep · " +
                        v.name +
                        (danger ? " · At risk" : "")
                      : v.kind === "C"
                        ? v.name
                        : (castleTown(w.chapter, id) ? "Castle town · " : "") +
                          (landmarkName
                            ? landmarkName + " · " + v.name
                            : siteName(id))) +
                  (p === id ? " · Your company" : "")
                }
                aria-pressed={selected === id}
                onClick={(e) => {
                  if (e.detail === 0) pick(id);
                }}
                onFocus={(e) => {
                  if (e.target.matches(":focus-visible")) focus(id);
                }}
              >
                {(w.mandate?.sites.includes(id) ||
                  w.marches?.sites.includes(id)) && (
                  <span
                    className="marchMark"
                    data-danger={danger ? true : undefined}
                  >
                    <Crown size={16} /> {v.name}
                    {danger && " · At risk"}
                  </span>
                )}
                {here ? (
                  <span className="dispatchMark">
                    {crises[event.kind].title}
                  </span>
                ) : estate ? (
                  <span className="dispatchMark" data-old>
                    {estate.gold > 0 ? "+" : ""}
                    {estate.gold} gold
                  </span>
                ) : null}
                {hiddenBanner && (
                  <span className="lostPennon">
                    <Crown size={13} />
                    {banners[hiddenBanner.banner][1]}
                  </span>
                )}
                {ash && <AshMark w={w} id={id} />}
                {owner !== null && <span className="pennant" />}
                {id !== home[0] && shafts.has(id) && (
                  <span
                    className="tunnelMark"
                    title={w.karth ? "Deep rails" : "Underkeep"}
                  >
                    <Pickaxe size={14} />
                  </span>
                )}
                {court?.court && foreign !== undefined && (
                  <span
                    className="courtMark"
                    style={{ color: court.court.color }}
                  >
                    {court.position === id && <Face id={court.save.team[0]} />}
                    {court.court.seat === id && <Crown size={14} />}
                    {nameOf(w, foreign)}
                  </span>
                )}
                {w.bells && <BellMark w={w} id={id} />}
                {green && <GreenMark w={w} id={id} />}
                {w.milestone && garethTarget(w) === id && (
                  <span className="wolfTrail">
                    Gareth · By day {lastNight(w)}
                  </span>
                )}
                {winterLane && <WinterMark w={w} id={id} />}
                {w.wonder?.at === id && (
                  <span className="wonderMark">
                    <Crown size={16} />{" "}
                    {wonderCut(w) ? "Road cut" : w.wonder.dawn - w.day + "d"}
                  </span>
                )}
                {v.fortified && (
                  <span className="estateShield">
                    <Shield size={20} />
                  </span>
                )}
                {id === home[0] && !!player.garrison?.length && (
                  <span className="guardCount">
                    <Shield size={15} />
                    {player.garrison.length}
                  </span>
                )}
                {id === home[0] && player.work && (
                  <span className="siteWork">
                    {player.work.ready - w.day}d left
                  </span>
                )}
                {signals && signals.beacon > 0 && (
                  <span className="stormLights" aria-hidden="true">
                    {signals.lights.map((i) => (
                      <i key={i} data-tower={i} />
                    ))}
                  </span>
                )}
                {["C", "F", "D"].includes(v.kind) && (
                  <span className="gateTorches" />
                )}
                {(w.patrols.includes(id) || (v.kind === "P" && guard)) && (
                  <i className="patrolMarker" />
                )}
                {guard && (
                  <span className="ward">
                    <Swords size={16} />
                    {w.patrols.includes(id) ? "Patrol" : difficulty(w, id)}
                  </span>
                )}
                {goal && <span className="goldStar">✦</span>}
                {nav.supply.isolated.includes(id) ? (
                  <span className="roadBadge cutOff">Cut off</span>
                ) : (
                  !tag &&
                  nav.supply.relays.has(id) && (
                    <span className="roadBadge relayPost">Relay</span>
                  )
                )}
                {post.has(id) ? (
                  <span className="districtMark postMark" title="Local letter">
                    <Mail size={15} />
                  </span>
                ) : (
                  storySites.has(id) && (
                    <span className="districtMark" title="Local story">
                      <BookOpen size={15} />
                    </span>
                  )
                )}
                {tag &&
                  (tag === "Rowan" ||
                    tag === "Elara" ||
                    tag === "Hospital" ||
                    !nav.supply.isolated.includes(id)) && (
                    <span
                      className={
                        tag === "Rowan" || tag === "Elara" || tag === "Hospital"
                          ? "roadBadge greenCompany"
                          : "roadBadge"
                      }
                    >
                      {tag === "Elara" || tag === "Hospital" ? (
                        <Face id={3} />
                      ) : tag === "Rowan" ? (
                        <Face id={1} />
                      ) : tag === "Seal" || tag === "Cache" ? (
                        <BookOpen size={13} />
                      ) : tag === "Ferry" || tag === "Mill" ? (
                        <Anchor size={13} />
                      ) : (
                        <Coins size={13} />
                      )}
                      {tag}
                    </span>
                  )}
                {w.hall?.rescueAt === id &&
                  !w.hall.freed &&
                  w.hall.rescued === undefined && (
                    <span className="rescueMark">✦ Rescue</span>
                  )}
                {player.contract?.stage === "map" &&
                  player.contract.target === id && (
                    <span className="questMark">✕ Treasure</span>
                  )}
                {w.portents?.boss?.at === id && (
                  <span className="huntMark">
                    <Face id={w.portents.boss.id} />
                    {names[w.portents.boss.id]}
                  </span>
                )}
                {shown && (
                  <span className="mapName">
                    {signals?.sappers ? (
                      <Pickaxe size={14} />
                    ) : camp ? (
                      <Tent size={14} />
                    ) : grain >= 0 ? (
                      <Wheat size={14} />
                    ) : seat ? (
                      <Crown size={14} />
                    ) : null}
                    {landmarkName ?? label}
                  </span>
                )}
              </button>
            );
          })}
          {[...b.finds].map((id) => {
            if (w.taken?.includes(id) || !nav.allowed[b.at(id)]) return null;
            const { x, y } = position(b, id);
            return (
              <button
                key={id}
                data-site={id}
                className="cacheItem"
                aria-label={"Treasure chest at " + id}
                style={{ left: x, top: y }}
                onFocus={(e) => {
                  if (e.target.matches(":focus-visible")) focus(id);
                }}
                onClick={(e) => {
                  if (!e.detail) pick(id);
                }}
              ></button>
            );
          })}
          {route.length > 0 && (
            <svg className="ridePath" width={W} height={H} aria-hidden="true">
              {route.map((id, j) => {
                const { x, y } = position(b, id),
                  a = position(b, route[j - 1] ?? p);
                const exposed =
                  j < path!.today.length && exposure(nav, reach, 0, id);
                const color = exposed
                  ? "#ff7765"
                  : j < path!.today.length
                    ? "#aafd78"
                    : "#ffcb71";
                const stop = path!.ends.indexOf(id),
                  below = isTunnel(route[j - 1] ?? p, id);
                return (
                  <g key={id} transform={"translate(" + x + " " + y + ")"}>
                    {exposed && Math.hypot(x - a.x, y - a.y) <= tw * 2 && (
                      <line
                        x1={a.x - x}
                        y1={a.y - y}
                        stroke="#dd3429"
                        opacity=".52"
                        strokeWidth={7}
                        strokeLinecap="round"
                      />
                    )}
                    {(below ||
                      crossing(nav.ice, route[j - 1] ?? p, id) ||
                      (livingTravel &&
                        Math.hypot(x - a.x, y - a.y) > tw * 2)) && (
                      <g
                        className={
                          below ? "livingLine tunnelLine" : "livingLine"
                        }
                      >
                        <line
                          x1={a.x - x}
                          y1={a.y - y}
                          stroke="#06261f"
                          strokeWidth="10"
                        />
                        <line
                          x1={a.x - x}
                          y1={a.y - y}
                          stroke="#46dca5"
                          strokeWidth="5"
                        />
                        <line
                          x1={a.x - x}
                          y1={a.y - y}
                          stroke="#ffffbf"
                          strokeWidth="4"
                          strokeDasharray="12 24"
                        />
                      </g>
                    )}
                    {j === route.length - 1 ? (
                      <ellipse
                        rx="25"
                        ry="14"
                        stroke={color}
                        fill={color + "55"}
                        strokeWidth={3}
                      />
                    ) : (
                      <path
                        d="M-10 -9 L10 0 -10 9 -5 0Z"
                        fill={color}
                        stroke="#112423"
                        strokeWidth="1.6"
                        transform={
                          "rotate(" +
                          (Math.atan2(y - a.y, x - a.x) * 180) / Math.PI +
                          ")"
                        }
                      />
                    )}
                    {watch?.at === id && (
                      <g className="reachMark" transform="translate(54,4)">
                        <path
                          d="M-17 -12 H17 V9 L0 21 L-17 9 Z"
                          fill="#6a1e19"
                          stroke="#ffc290"
                          strokeWidth="2"
                        />
                        <Swords x={-10} y={-9} size={20} color="#ffe7bc" />
                      </g>
                    )}
                    {foraging.has(id) && !foraging.has(route[j - 1]) && (
                      <g data-forage={id} transform="translate(0,-29)">
                        <circle r="14" fill="#362714" stroke="#f4c778" />
                        <Wheat x={-9} y={-9} size={18} color="#ffda91" />
                      </g>
                    )}
                    {stop >= 0 && (
                      <g>
                        <circle r="14" fill="#192034" stroke="gold" />
                        <text y="5" textAnchor="middle" fill="white">
                          {w.day + stop}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </svg>
          )}
          {w.convoys?.map((c) => {
            if (c.side && !observed(w, 0, c.position)) return null;
            const pos = position(b, c.position);
            const show = c.position === selected || !c.side;
            const track = [c.position, ...c.road.slice(0, convoyPace)].map(
              (id) => position(b, id),
            );
            return (
              <div key={c.side}>
                {show && (
                  <svg className="wagonRoute" width={W} height={H}>
                    <polyline
                      points={track.map((t) => t.x + "," + t.y).join(" ")}
                      fill="none"
                      stroke={c.side ? "#ff8569" : "#83ffff"}
                      strokeWidth={4}
                      strokeDasharray="9 7"
                    />
                  </svg>
                )}
                <button
                  data-site={c.position}
                  onClick={(e) => {
                    if (!e.detail) pick(c.position);
                  }}
                  aria-label={c.side ? "Rival caravan" : "Supply caravan"}
                  className={"supplyCart" + (c.side ? " raider" : "")}
                  style={{
                    left: pos.x,
                    top: pos.y + (nav.sites.has(c.position) ? 42 : 0),
                  }}
                >
                  <Wagon />
                  {Math.ceil(c.road.length / convoyPace)}d
                </button>
              </div>
            );
          })}
          {!journey &&
            w.fieldPlans?.map((plan) => {
              const { at, victor, captain, day } = plan;
              if (!planAt(w, at)) return null;
              const days = day + planDays - w.day;
              const label =
                (victor ? "Your" : "Rival") +
                " countermarch at " +
                locationName(w, at) +
                " against " +
                names[captain] +
                " · through day " +
                (day + planDays - 1);
              const { x, y } = position(b, at);
              return (
                <button
                  key={at}
                  type="button"
                  className="planBanner"
                  data-ours={!!victor}
                  data-site={at}
                  aria-label={label}
                  title={label}
                  style={{ left: x + 41, top: y - 37 }}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => {
                    warn("");
                    (inspectPlan ?? select)(at);
                  }}
                >
                  <Swords size={16} />
                  <span>{days}d</span>
                </button>
              );
            })}
          {hidden(player) && !journey && (
            <span
              className="inCover"
              style={{ left: position(b, p).x, top: position(b, p).y }}
            >
              <TreePine size={13} />
              Hidden
            </span>
          )}
          <Rider node={our} rival={false} ready={loaded} />
          <Rider
            node={their}
            rival={true}
            ready={loaded && (rivalInSight || journey?.side === 1)}
          />
          {[player, rival].flatMap((lord, side) =>
            (lord.companies ?? []).map((army) => {
              if (
                side &&
                (hidden(rival, army.id) || !observed(w, 0, army.position))
              )
                return null;
              const at = position(b, army.position);
              const stack = armies(lord).filter(
                (a) => a.position === army.position && a.id !== activeId(lord),
              );
              const offset =
                lord.position === army.position
                  ? stack[0].id === army.id
                    ? -86
                    : 86
                  : stack.length === 1
                    ? 0
                    : stack[0].id === army.id
                      ? -46
                      : 46;
              return (
                <Stationed
                  ready={loaded}
                  key={side + "-" + army.id}
                  army={army}
                  rival={!!side}
                  x={at.x + offset}
                  y={at.y + (offset ? 23 : 0)}
                  act={() => {
                    if (!journey) {
                      if (side) pick(army.position);
                      else lead(army.id);
                    }
                  }}
                />
              );
            }),
          )}
        </div>
      </div>
      <Skies
        sky={climate(w)}
        playing={playing}
        toggle={() => {
          localStorage.setItem("oathbound-map-motion", playing ? "off" : "on");
          play(!playing);
        }}
      />
      {!loaded && (
        <SceneLoading
          chapter={w.chapter}
          retry={failed ? () => retry((n) => n + 1) : undefined}
        />
      )}
      <div className="surveyTools">
        <button
          onClick={switchMap}
          disabled={!!journey}
          aria-label="Explore in 3D"
          title="Explore in 3D"
        >
          <strong>3D</strong>
        </button>
        <button
          onClick={() => {
            select(p);
            focus(p);
            warn("");
          }}
          aria-label="Center company"
          title="Find company · Home"
        >
          <Focus />
        </button>
        <button
          onClick={() => {
            select(home[0]);
            focus(home[0]);
            warn("");
          }}
          aria-label="Find home castle"
          title="Find home castle"
        >
          <Castle />
        </button>
        <button
          onClick={() => {
            select(home[1]);
            focus(home[1]);
            warn("");
          }}
          aria-label="Find enemy capital"
          title="Find enemy capital"
        >
          <Compass />
        </button>
        {landings.length > 0 && (
          <button
            aria-label="Find ice crossing"
            title={iceTip}
            onClick={() => {
              const id =
                landings[(landings.indexOf(selected) + 1) % landings.length];
              select(id);
              focus(id);
              warn("");
            }}
          >
            <Snowflake />
          </button>
        )}
        <button onClick={() => zoom(1.23)} aria-label="Zoom in">
          <Plus />
        </button>
        <button onClick={() => zoom(0.82)} aria-label="Zoom out">
          <Minus />
        </button>
        <button
          onClick={() => toggle(!overview)}
          aria-label="Toggle minimap"
          aria-pressed={overview}
        >
          <MapIcon />
        </button>
      </div>
      {overview && (
        <div
          className="mapInset"
          aria-label="Minimap"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            jump(e);
          }}
          onPointerMove={(e) => {
            if (e.buttons === 1) jump(e);
          }}
        >
          <canvas width={315} height={195} ref={mini} />
          <i className="locator" />
        </div>
      )}
      <div
        className="mapStatus"
        aria-live="polite"
        data-exposed={watch && !locked && !contact ? true : undefined}
      >
        {watch && !locked && !contact && (
          <InterceptionRisk
            watch={watch}
            ride={(offer) => order(selected, offer)}
            position={p}
            preview={(id) => {
              select(id);
              focus(id);
            }}
          />
        )}
        {journey ? (
          <>
            <Flag />
            {journey.side
              ? "Rival marching"
              : "Riding to " + locationName(w, journey.steps.at(-1)!)}
          </>
        ) : contact ? (
          <>
            <Swords />
            <span>Enemy ahead · {contact.risk}</span>
            <button onClick={review}>Review army</button>
          </>
        ) : locked ? (
          <span>{locked}</span>
        ) : selected !== p && path ? (
          <>
            {opponent && (
              <span className="matchForecast" data-risk={opponent.risk}>
                <Swords size={14} />
                {opponent.risk}
              </span>
            )}
            <span className="dayRoute">
              {tunnelTravel
                ? "Underkeep · "
                : iceTravel
                  ? "Ice crossing · Thaw day " + thawDay(w.day) + " · "
                  : livingTravel
                    ? "Living road · "
                    : ""}
              {path.spent} today
            </span>
            {path.days > 0 && <span>Arrival · Day {w.day + path.days}</span>}
            <button
              disabled={!path.today.length}
              onClick={() => order(selected)}
            >
              {path.days ? "Ride on" : "Confirm"} <Flag size={14} />
            </button>
          </>
        ) : watch && selected === p ? null : hover !== undefined &&
          hover !== p ? (
          <span>
            {siteName(hover)} · {cursor ? cursor.cost + " MP" : "Blocked"}
          </span>
        ) : (
          <>
            <MousePointer2 /> Select a destination · Tap again to ride
          </>
        )}
      </div>
      {table && !journey && ground.current && veil.current && (
        <WarTable
          {...{ w, nav, selected }}
          ground={detail.current?.mini ?? ground.current}
          veil={veil.current}
          leave={() => openTable(false)}
          lead={(id) => {
            openTable(false);
            lead(id);
          }}
          locate={(id) => {
            openTable(false);
            if (id !== p) select(id);
            focus(id);
            warn("");
          }}
        />
      )}
      <div className="rideMeter">
        <Flag size={16} />
        {left(player)} / {allowance(player)} MP
        {b.grand && <span className="districtTitle" />}
        {b.grand && (
          <button
            className="chartToggle"
            disabled={!loaded || !!journey}
            aria-label="War table"
            title="War table · M"
            onClick={() => openTable(true)}
          >
            <MapIcon size={15} />
            War table
          </button>
        )}
        <i style={{ width: (left(player) / allowance(player)) * 100 + "%" }} />
      </div>
    </div>
  );
}

export type MapProps = Parameters<typeof Atlas>[0];
export function pickDestination(
  {
    w,
    journey,
    selected,
    select,
    order,
  }: Pick<MapProps, "w" | "journey" | "selected" | "select" | "order">,
  nav: ReturnType<typeof navigation>,
  id: number,
  warn: (text: string) => void,
) {
  const b = nav.board,
    p = w.sides[0].position,
    rival = w.sides[1];
  if (journey) return;
  warn("");
  const guard = b.region[b.at(id)];
  if (
    id !== p &&
    guard !== id &&
    nav.areas.has(guard) &&
    !companyAt(rival, id)
  ) {
    if (nav.sites.has(guard)) {
      select(guard);
      warn("Guarded · Defeat the defenders at " + locationName(w, guard));
    } else warn("Guarded ground · Scout the perimeter");
    return;
  }
  if (id === selected && id !== p && nav.plan(id)?.today.length) {
    order(id);
    return;
  }
  select(id);
}
