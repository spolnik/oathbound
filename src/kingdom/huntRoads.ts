import { knightLevel } from "../game";
import { exposure, scoutReach } from "./exposure";
import { barred, district, thresholds } from "./renown";
import {
  approach,
  difficulty,
  encounterAt,
  gearSites,
  navigation,
  wounded,
  type World,
} from "./world";

export function huntObstacle(
  w: World,
  nav: ReturnType<typeof navigation>,
  at: number,
) {
  const { board } = nav;
  if (barred(w, 0, at)) {
    const index = district(board.at(at) % board.cols, 0, board.cols);
    return thresholds[index].toLocaleString("en-US") + " reputation required";
  }
  const obstacle = approach(w, nav, at);
  if (!obstacle) return "No open road";
  if (obstacle.kind === "scout") return "Scout the road first";
  const name = nav.sites.get(obstacle.at)?.name;
  if (obstacle.kind === "border")
    return name ? "Closed border · " + name : "Closed border";
  if (!name) return "Rival blocks the road";
  return (
    (obstacle.kind === "guard" ? "Defeat guards at " : "Advance via ") + name
  );
}

// Use the same chart, MP clock and visible threats as a manual map preview.
// Only run this search when the hunting ledger is opened.
export function huntRoads(
  w: World,
  nav = navigation(w, 0),
  reach = scoutReach(w, 0, nav),
) {
  const cleared = new Set(gearSites(w));
  const { save, position } = w.sides[0];
  const level = Math.floor(
    save.team.reduce((n, id) => n + knightLevel(save, id), 0) /
      save.team.length,
  );
  const hurt = save.team.some((id) => wounded(w, 0, id));
  const roads = [];
  for (const [at, site] of nav.sites) {
    if ((site.kind !== "D" && site.kind !== "F") || cleared.has(at)) continue;
    const rank = difficulty(w, at);
    const route = nav.plan(at);
    const encounter = encounterAt(w, 0, at, true);
    const stop = route?.today.at(-1);
    const blocked = barred(w, 0, at)
      ? "Renown required"
      : encounter === "field"
        ? "Rival at the gate"
        : encounter === "border"
          ? "Court holds this road"
          : site.next > w.day
            ? "Guards return on day " + site.next
            : at === position
              ? "Company here"
              : !route?.steps.length || encounter !== "neutral"
                ? "Road blocked"
                : undefined;
    const danger =
      !blocked && stop !== undefined
        ? exposure(nav, reach, 0, stop)?.report.risk
        : undefined;
    const ready = !blocked && !hurt && !danger && rank <= level && stop === at;
    roads.push({
      at,
      rank,
      level,
      site,
      blocked,
      danger,
      ready,
      cost: route?.cost,
      days: route?.days,
    });
  }
  return roads.sort(
    (a, b) =>
      Number(b.ready) - Number(a.ready) ||
      Number(!!a.blocked) - Number(!!b.blocked) ||
      (a.days ?? Infinity) - (b.days ?? Infinity) ||
      a.rank - b.rank ||
      (a.cost ?? Infinity) - (b.cost ?? Infinity) ||
      a.at - b.at,
  );
}
