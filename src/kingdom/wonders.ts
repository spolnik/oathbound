import { readSociety, society, type House } from "./economy";
import {
  canChallengeCrowns,
  challengeCrowns,
  nameOf,
  hostile,
} from "./diplomacy";
import { production, type Side } from "./realms";
import { fortify } from "./warfare";
import { recoveryDay } from "./injuries";
import { keepTier } from "./town";
import { barred } from "./renown";
import { repairRoad, supplyLines, supplyRoute, type Supply } from "./supply";
import {
  roadGuards,
  ready,
  note,
  supplies,
  observed,
  threatened,
  type World,
} from "./world";

export const wonders = {
  human: [
    "Grand Cathedral",
    "The bells call the rival houses to a single coronation.",
    "The last duke lays his sword on the altar. The houses have elected their sovereign.",
  ],
  elf: [
    "World Tree",
    "Carry a living seed across the marches and guard its first roots.",
    "The roots meet beneath the river. Both forests answer to one crown.",
  ],
  dwarf: [
    "Eternal Forge",
    "Keep the furnaces lit until the guilds can strike a crown.",
    "The guilds strike the last rune. Every mountain hall takes the oath.",
  ],
  goblin: [
    "Mechanical Colossus",
    "Assemble the walking fortress before the enemy can steal its heart.",
    "A brass foot crosses the river in one stride. The enemy lowers its colours.",
  ],
  hobgoblin: [
    "Crimson Citadel",
    "Raise the three lances where every clan can see them.",
    "The war drums fall silent. One by one the clans plant their standards at the gate.",
  ],
  undead: [
    "Necropolis",
    "Guard the tombs until the seven fallen rulers can sit in council.",
    "Seven dead kings speak with one voice. Their heirs surrender the throne.",
  ],
  elemental: [
    "Storm Spire",
    "Hold the spire until the four winds bend to a single will.",
    "The storm parts over the spire. The princes of the four winds bow.",
  ],
} as const satisfies Record<House, readonly [string, string, string]>;

export type Wonder = {
  side: number;
  at: number;
  dawn: number;
  complete?: true;
};
export const duration = 7;
export const tribute = { gold: 1000, charge: 12 };
export const classicWar = (w: World) => !w.grand && !w.renown && !w.mandate;
// Grand courts may also bid for the crown. Frontier contests
// and the reversed campaign retain their own victory clocks.
export const wonderWar = (w: World) =>
  (!!w.grand || w.sides.length === 2) && !w.mandate && !w.marches;
export const wonderOf = (w: World, s: number) =>
  wonders[readSociety(w, s).house];

export function frontierEstate(w: World, at: number) {
  const v = w.map[at];
  if (!v || !production[v.kind]) return false;
  // Expanded maps preserve the original IDs and append infill and outer
  // provinces. Use the actual river banks, never the ID modulo nine.
  if (!w.grand) return Math.abs((at % 9) - 4) <= 1;
  return (
    v.x >= 6 &&
    v.x <= 9 &&
    v.z >= 0 &&
    v.z <= 8 &&
    !w.road?.seats.includes(at) &&
    !w.sides.some((p) => p.court?.seat === at)
  );
}

function blocked(w: World, s: number, at: number) {
  return s === 0 || s === 1 ? threatened(w, at, s) : roadGuards(w, at, s);
}
function convoys(w: World, s: number) {
  return supplyLines(w, s, (id) => blocked(w, s, id));
}

function openRiver(w: World, id: number) {
  return frontierEstate(w, id) && !barred(w, 0, id) && !barred(w, 1, id);
}

export const courtCost = { day: 57, gold: 3000, wins: 12, lands: 6 };
export function courtEligibility(w: World, side: number) {
  const lord = w.sides[side];
  if (
    !w.grand ||
    !wonderWar(w) ||
    !lord?.court ||
    lord.court.fallen ||
    w.map[lord.court.seat]?.owner !== side ||
    side < 2
  )
    return;
  const lands = w.map.filter(
    (v) => v.owner === side && production[v.kind],
  ).length;
  const enough =
    lord.wins >= courtCost.wins &&
    lands >= courtCost.lands &&
    lord.save.gold >= courtCost.gold;
  const free = canChallengeCrowns(w, side);
  const ready =
    enough &&
    free &&
    w.day >= courtCost.day &&
    !w.wonder &&
    !w.pending &&
    w.winner === undefined;
  return { lands, enough, free, ready };
}

// A failed expedition redirects the next two weeks of searches to other banks.
// A fresh loss on another bank must not reopen an earlier site.
function lostWorks(w: World, side: number) {
  return (w.sides[side].court?.lostWorks ?? []).flatMap(({ at, day }) => {
    const until = day + 2 * duration;
    return until > w.day ? [{ at, day, until }] : [];
  });
}

export function courtPlan(w: World, side: number) {
  const bid = courtEligibility(w, side);
  if (!bid) return;
  const estates = w.map.flatMap((v, i) =>
    v.owner === side && openRiver(w, i) ? [i] : [],
  );
  const lines = estates.length ? convoys(w, side) : undefined;
  const plots = estates.filter((at) => lines?.linked.has(at));
  const losses = lostWorks(w, side);
  const fit = recoveryDay(w.sides[side]);
  const sites = plots.filter((at) => !losses.some((loss) => loss.at === at));
  const regroup = bid.ready && !!plots.length && fit > w.day;
  return { ...bid, estates, plots, lines, losses, sites, regroup, fit };
}

export function courtBid(w: World, side: number) {
  if (w.day < courtCost.day || w.wonder) return false;
  const plan = courtPlan(w, side);
  if (!plan?.ready || plan.regroup || !plan.sites.length) return false;
  const lord = w.sides[side];
  // Prefer existing walls, a captain on site and roads inside our own border.
  // Never consult unseen armies or either crown's current orders.
  const risk = (at: number) =>
    supplyRoute(plan.lines!, at).length +
    2 * w.map[at].links.filter((id) => w.map[id].owner !== side).length -
    (lord.position === at ? 3 : 0) -
    (w.map[at].fortified ? 5 : 0);
  const at = plan.sites.sort((a, b) => risk(a) - risk(b))[0];
  if (!challengeCrowns(w, side)) return false;
  lord.save.gold -= courtCost.gold;
  fortify(w, side, at);
  note(
    w,
    nameOf(w, side) + " challenges both crowns. No truce until the works fall.",
  );
  startWorks(w, side, at);
  return true;
}

// The court knows its own holdings and the roads between them. Use
// the same least-obstruction route as the two main rulers.
export function courtRelief(
  w: World,
  side: number,
  at: number,
  lines = convoys(w, side),
) {
  if (lines.linked.has(at)) return;
  const known = new Set(w.sides[side].seen);
  for (const [id, v] of w.map.entries())
    if (v.owner === side) {
      known.add(id);
      for (const j of v.links) known.add(j);
    }
  return repairRoad(w, side, at, lines, known, (i) => blocked(w, side, i))?.at;
}

// A capture on this bank can extend an open convoy by one road. A
// cross-river link may still need a watch cleared or a winter pass to open.
// Do not use distant unit positions to select a future building site.
export function riverApproaches(
  w: World,
  side: number,
  lines = convoys(w, side),
) {
  const close = new Set<number>(),
    other = new Set<number>();
  for (const [at, v] of w.map.entries()) {
    if (v.owner === side || !openRiver(w, at)) continue;
    const reachable =
      lines.linked.has(at) ||
      v.links.some((id) => lines.linked.has(id) && w.map[id].x > 7 === v.x > 7);
    (reachable ? close : other).add(at);
  }
  return { close, other };
}

export function wonderCut(w: World) {
  const a = w.wonder;
  return !!(
    w.grand &&
    a &&
    !a.complete &&
    !convoys(w, a.side).linked.has(a.at)
  );
}

// The order and its progress are public. The builder can only pinpoint
// an obstruction on a known road and in current sight.
export function worksObstacle(
  w: World,
  side: Side,
  at: number,
  lines: Supply,
  known: Set<number>,
) {
  const block = repairRoad(w, side, at, lines, known, (i) =>
    threatened(w, i, side),
  );
  if (block && observed(w, side, block.at)) return block;
}

// Every single-site cut lies on the current freight path. Try each
// scouted estate along it and check the whole network for alternate roads.
// Both armies use this investigation and neither sees unscouted stops.
export function wonderIntercepts(w: World, side: Side) {
  const a = w.wonder;
  if (!w.grand || !a || a.side === side || a.complete) return [];
  const lines = convoys(w, a.side);
  return supplyRoute(lines, a.at)
    .slice(1, -1)
    .reverse()
    .filter((id) => {
      if (
        !production[w.map[id].kind] ||
        !w.sides[side].seen.includes(id) ||
        !observed(w, side, id) ||
        barred(w, side, id)
      )
        return false;
      return !supplyLines(
        w,
        a.side,
        (i) => i === id || blocked(w, a.side, i),
      ).linked.has(a.at);
    });
}

export function worksRoad(w: World, at: number) {
  if (!w.grand || w.map[at]?.owner !== 0) return;
  const lines = supplies(w, 0),
    known = new Set(w.sides[0].seen);
  if (!lines.linked.has(at))
    return {
      cut: true,
      block: worksObstacle(w, 0, at, lines, known),
      path: [],
    };
  const path = supplyRoute(lines, at)
    .slice(1, -1)
    .filter((id) => known.has(id));
  return { cut: false, path };
}

export function wonderPlan(w: World, side: Side) {
  const lord = w.sides[side],
    e = readSociety(w, side);
  const estates = w.map.flatMap((v, i) =>
    v.owner === side && frontierEstate(w, i) ? [i] : [],
  );
  const open = estates.filter((id) => !barred(w, 0, id) && !barred(w, 1, id));
  const lines = w.grand && open.length ? supplies(w, side) : undefined;
  const plots = open.filter((id) => !lines || lines.linked.has(id));
  const tier = keepTier(lord) === 3,
    rank = !!e.tradition,
    siege = ready(w, side);
  const funded = lord.save.gold >= tribute.gold && e.charge >= tribute.charge;
  const available =
    wonderWar(w) &&
    !w.pending &&
    !w.wonder &&
    w.winner === undefined &&
    !w.depths?.party &&
    tier &&
    rank &&
    siege &&
    funded &&
    !!plots.length;
  return { tier, rank, siege, funded, estates, open, plots, available };
}
export function raiseWonder(w: World, side: Side, at: number) {
  const plan = wonderPlan(w, side);
  if (!plan.available || !plan.plots.includes(at)) return false;
  w.sides[side].save.gold -= tribute.gold;
  society(w, side).charge -= tribute.charge;
  startWorks(w, side, at);
  return true;
}
function startWorks(w: World, side: number, at: number) {
  // The main rival orders before daybreak, independent courts after it.
  const dawn = w.day + duration + (side === 1 ? 1 : 0);
  w.wonder = { side, at, dawn };
  for (const lord of w.sides) if (!lord.seen.includes(at)) lord.seen.push(at);
  note(
    w,
    wonderOf(w, side)[0] +
      " rises at " +
      w.map[at].name +
      ". Capture the estate before day " +
      dawn +
      " to stop it." +
      (w.grand ? " A cut supply road costs the builders a dawn." : ""),
  );
}
export function contestWonder(w: World) {
  const a = w.wonder;
  if (!a || w.winner !== undefined || w.map[a.at].owner === a.side) return;
  note(
    w,
    "The works at " +
      w.map[a.at].name +
      " have fallen. " +
      wonderOf(w, a.side)[0] +
      " is lost.",
  );
  const court = w.sides[a.side].court;
  if (court && !court.fallen && !a.complete)
    court.lostWorks = [
      { at: a.at, day: w.day },
      ...lostWorks(w, a.side).map(({ at, day }) => ({ at, day })),
    ];
  delete w.wonder;
}
export function wonderDawn(w: World) {
  contestWonder(w);
  const a = w.wonder;
  if (!a || w.winner !== undefined) return;
  // Rival orders come at dusk. The following morning opens the seven
  // replies, so it must neither credit construction nor count a delay.
  if (a.dawn - w.day < duration && wonderCut(w)) {
    a.dawn++;
    note(
      w,
      wonderOf(w, a.side)[0] +
        " · No supplies reached " +
        w.map[a.at].name +
        ". Earliest victory on day " +
        a.dawn +
        ".",
    );
    return;
  }
  if (w.day < a.dawn) return;
  a.complete = true;
  w.winner = a.side;
  note(
    w,
    wonderOf(w, a.side)[0] + " stands complete at " + w.map[a.at].name + ".",
  );
}
export function commissionWonder(w: World, s: Side) {
  if (!wonderWar(w) || w.wonder || keepTier(w.sides[s]) < 3) return;
  const { available, plots } = wonderPlan(w, s);
  if (!available) return;
  const score = (at: number) =>
    (w.map[at].fortified ? 5 : 0) +
    (s ? 1 : -1) * (w.grand ? w.map[at].x : at % 9);
  raiseWonder(w, s, plots.sort((a, b) => score(b) - score(a))[0]);
}
export function validWonder(w: World) {
  for (const [i, p] of w.sides.entries()) {
    const losses = p.court?.lostWorks;
    if (
      losses !== undefined &&
      (!Array.isArray(losses) ||
        !w.grand ||
        !wonderWar(w) ||
        i < 2 ||
        new Set(losses.map((loss) => loss?.at)).size !== losses.length ||
        losses.some(
          (loss) =>
            !loss ||
            !Number.isSafeInteger(loss.at) ||
            !frontierEstate(w, loss.at) ||
            !Number.isSafeInteger(loss.day) ||
            loss.day < courtCost.day ||
            loss.day > w.day,
        ))
    )
      return false;
  }
  const a = w.wonder;
  if (a === undefined) return true;
  return (
    !!a &&
    wonderWar(w) &&
    (a.side === 0 ||
      a.side === 1 ||
      (Number.isSafeInteger(a.side) &&
        a.side >= 2 &&
        !!w.grand &&
        !!w.council &&
        !!w.sides[a.side]?.court &&
        !w.sides[a.side].court!.fallen &&
        w.map[w.sides[a.side].court!.seat]?.owner === a.side &&
        hostile(w, 0, a.side) &&
        hostile(w, 1, a.side))) &&
    Number.isSafeInteger(a.at) &&
    frontierEstate(w, a.at) &&
    w.map[a.at].owner === a.side &&
    w.sides.every((p) => p.seen?.includes(a.at)) &&
    Number.isSafeInteger(a.dawn) &&
    (a.complete === true
      ? w.winner === a.side && a.dawn === w.day
      : a.complete === undefined &&
        a.dawn > w.day &&
        a.dawn <= w.day + duration + (a.side === 1 ? 1 : 0))
  );
}
