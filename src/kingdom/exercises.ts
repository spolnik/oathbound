import { knightLevel, xpAtLevel } from "../game";
import { activeId, allowance, armies, left } from "./armies";
import { strongholds } from "./citadels";
import { buildingLevel } from "./town";
import type { Side } from "./realms";
import type { Lord, World } from "./world";

export const drillCost = 45;

// Four experienced knights set the standard. A single overlevelled captain
// cannot pull a whole roster up to the cap, and trainees never set a new high.
export function drillPlan(w: World, side: Side, company: number) {
  const p = w.sides[side];
  if (!w.grand || w.pending || w.depths?.party || w.winner !== undefined)
    return;
  const army = armies(p).find((a) => a.id === company);
  if (!army) return;
  const rank = buildingLevel(p, 2);
  const level = (id: number) => knightLevel(p.save, id);
  const benchmark =
    (p.save.roster.map(level).sort((a, b) => b - a)[3] ?? 1) - 1;
  const recruits = army.team.flatMap((id) => {
    const from = level(id);
    if (from >= benchmark) return [];
    const to = from + (rank >= 2 && benchmark - from >= 5 ? 2 : 1);
    return [{ id, from, to }];
  });
  if (!recruits.length) return;
  const gold = recruits.length * drillCost;
  const reason =
    rank === 0
      ? "Build the Barracks"
      : p.drillDay === w.day
        ? "The instructors return tomorrow"
        : !strongholds(w, side).includes(army.position)
          ? "Return to the capital or a castle town"
          : left(army) < allowance(p, army.team)
            ? "Requires a full day of movement"
            : p.save.gold < gold
              ? "Need " + (gold - p.save.gold) + " more gold"
              : undefined;
  return { army, benchmark, recruits, gold, reason };
}

export function runDrill(w: World, side: Side, company: number) {
  const plan = drillPlan(w, side, company);
  if (!plan || plan.reason) return false;
  const p = w.sides[side];
  p.drillDay = w.day;
  p.drilledCompany = company;
  p.save.gold -= plan.gold;
  for (const { id, to } of plan.recruits) {
    p.save.xp[id] = xpAtLevel(p.save, to);
    if (p.save.xpTenths) p.save.xpTenths[id] = 0;
  }
  const squad =
    activeId(p) === company ? p : p.companies!.find((a) => a.id === company)!;
  squad.moves = 0;
  delete squad.destination;
  return true;
}

export function coachReserve(w: World, side: Side) {
  const p = w.sides[side];
  if (!w.grand || w.road?.ceremony?.side === 1 - side) return;
  const options = armies(p).flatMap((a) => {
    const plan = drillPlan(w, side, a.id);
    if (!plan || plan.reason || p.save.gold < plan.gold + 300) return [];
    const gap = plan.recruits.reduce((n, r) => n + plan.benchmark - r.from, 0);
    return gap >= 3 * a.team.length ? [{ id: a.id, gap }] : [];
  });
  const choice = options.sort((a, b) => b.gap - a.gap)[0];
  if (choice) runDrill(w, side, choice.id);
}

function average(p: Lord, team: number[]) {
  return (
    team.reduce((n, id) => n + knightLevel(p.save, id), 0) /
    Math.max(team.length, 1)
  );
}
// The winner still takes all spoils. Routing an inexperienced opponent repeatedly
// should not train a veteran company faster than fighting its peers.
export function fieldXp(
  winner: Lord,
  loser: Lord,
  opposition = loser.save.team,
) {
  const gap = Math.floor(
    average(winner, winner.save.team) - average(loser, opposition),
  );
  return Math.max(30, 150 - Math.max(0, gap - 2) * 30);
}
