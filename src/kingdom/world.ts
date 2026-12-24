import { repairCapital } from "./capitalRepairs";
import { omenFor } from "../hunt";
import type { Path as DistrictPath } from "./traditions";
import { academies, academyId, commissionDistrict } from "./academy";
import {
  classicWar,
  commissionWonder,
  contestWonder,
  wonderDawn,
  wonderOf,
  worksObstacle,
  wonderIntercepts,
  wonderWar,
  tribute as wonderTribute,
  type Wonder,
} from "./wonders";
import { iceRoads, iceLinks } from "./iceRoads";
import {
  patterns,
  learnPattern,
  carveForRival,
  learnAtRuins,
  hallPattern,
  type Pattern,
} from "../runework";
import { rollAncient } from "../antiquity";
import { temperHeirlooms } from "../awakening";
import { bossGem, trainRival as prepareRivalBuild } from "../builds";
import {
  type Crisis,
  activeCrisis,
  crises,
  crisisLevel,
  crisisDawn,
  crisisOrders,
  eventIncome,
  resolveCrisis,
  rivalResponse,
} from "./crises";
import { towerStrength } from "../contests";
import { type Duel, duelLog, rememberDuel, rematchOrders } from "./feuds";
import {
  banners,
  bannerBattle,
  lostBanner,
  trophy,
  type LostBanner,
} from "./lostBanners";
import { awardJewel } from "../gems";
import { awardHoard } from "../game";
import {
  campaignFor,
  canRatify,
  supportsAccord,
  westernSeats,
  mandateDawn,
  commandOrders,
  type Mandate,
} from "./counterclaim";
import {
  choices,
  hasRules,
  validRules,
  royalHonours,
  type Reign,
} from "./reign";
import {
  frontierDawn,
  frontierLeader,
  frontierOffensive,
  repelSiege,
  winsAtDawn,
  keepSites,
  keepCount,
  type Geography,
  type Contest,
} from "./epic";
import {
  type Cinder,
  ashBrief,
  belfry,
  startCinder,
  wings,
  ashGold,
  ashAccess,
  huntLevel,
  slay,
  cinderDawn,
  ashPriority,
  diverted,
} from "./cinder";
import {
  type Karth,
  createKarth,
  canSiege,
  railDawn,
  railGuard,
  railLevel,
  orePriority,
} from "./karth";
import {
  type Emerald,
  createEmerald,
  greenRoads,
  houses as exiles,
  palaceAccess,
  protection,
  courtPriority,
  emeraldDawn,
} from "./emerald";
import { injure, recover, injuryDays, hpLoss, recoveryDay } from "./injuries";
import {
  createBells,
  type Bells,
  bellGuard,
  settleBells,
  shelter,
  survivorAid,
  toll,
  blackwoodPriority,
  bellLevel,
} from "./blackwood";
import {
  type Winter,
  createWinter,
  openPass,
  winterRoads,
  dusk,
  siegeWeather,
  winterPriority,
  winterCamp,
  winterAid,
  winterDawn,
} from "./winter";
import { intercept } from "./interception";
import { type Postbag, spendFavour } from "./letters";
import { scoutReach, exposedApproach } from "./exposure";
import { countermarch, recordFieldPlan, type FieldPlan } from "./countermarch";
import { coachReserve, fieldXp } from "./exercises";
import { planRecovery, recordRetreat, type Retreat } from "./rally";
import { parley, refit, refuge, type Parley } from "./aftermath";
import { writeDispatch, type Dispatch } from "./dispatch";
import {
  buyGrain,
  breakout,
  campHealing,
  siegeCamp,
  cutRoads,
  merchants,
  villageWatch,
  type Settlement,
} from "./relief";
import { provisioned, supplyLines } from "./supply";
import {
  type Itinerary,
  land,
  boardFor,
  search,
  range,
  terrainNames,
  bounty,
  hallIndex,
} from "./land";
import {
  attributes,
  awardPartyXp,
  drop,
  equip,
  weaponFor,
  enhance,
  fresh,
  knightLevel,
  names,
  ranks,
  roles,
  summon,
  train,
  type Save,
} from "../game";
import { approach as approachRooms } from "../routes";
import { dungeons, spoils, type Mode } from "../modes";
import { prepare } from "./tactics";
import { createBattle, type LiveBattle, type Field } from "../combat";
import { armyStores } from "./quartermaster";
import { learn } from "../mastery";
import {
  campaign,
  home,
  sites,
  production,
  takeEstate,
  weekly,
  type Side,
  type Place,
} from "./realms";

import {
  buildings,
  canBuild,
  project,
  keepId,
  keepTier,
  buildingLevel,
  sightRadius,
  attackBonus,
  wallBonus,
  yields,
} from "./town";
export { buildings, canBuild } from "./town";
import {
  type Army,
  armies,
  activeId,
  companyAt,
  deployedElsewhere,
  fieldTeam,
  assigned,
  reserves,
  muster,
  recruitingTowns,
  commission,
  selectArmy,
  moves,
  limitMarch,
  healthyAllowance,
  allowance,
  stride,
  left,
} from "./armies";
export { moves, allowance, stride, left } from "./armies";
import {
  type Convoy,
  cargo,
  hidden,
  trap,
  conceal,
  revealArmy,
  roadGuard,
  within,
  fieldOrders,
  watchAt,
  support,
  trade,
  cargoAt,
  payCargo,
  escort,
  fortify,
  woodland,
} from "./warfare";
import {
  type Society,
  type House,
  found,
  native,
  census,
  civicDawn,
  society,
  readSociety,
  studied,
  governEconomy,
  armyOrders,
  exchange,
  prices,
  invoke,
} from "./economy";
import {
  crackKeep,
  siegeHealth,
  castleTown,
  strongholds,
  hasBranch,
  charters,
  specializeTown,
  siegePlan,
  prepareCover,
  type Branch,
} from "./citadels";
import {
  careerBonus,
  careerOrders,
  command,
  trainRival,
  shareVictory,
  findRelic,
  legends,
  type Legacy,
} from "./legacy";
import {
  type Portents,
  type Contract,
  siteBoss,
  hunting,
  envoyDawn,
  aiContract,
  seasonOrders,
  auguries,
} from "./tales";
import {
  type Court,
  type Council,
  foundCouncil,
  alliedRoad,
  protectedSite,
  pressClaim,
  challengeBorder,
  hostile,
  flag,
  foreignAid,
  nameOf,
} from "./diplomacy";
import {
  courtSteps,
  courtTurns,
  frontierOrders,
  resolveFrontier,
} from "./frontier";
export type Lord = {
  repairUntil?: Partial<Record<number, number>>;
  drillDay?: number;
  drilledCompany?: number;
  recalledWeek?: number;
  builders?: { week: number; used: number };
  retreats?: Partial<Record<number, Retreat>>;
  fieldLosses?: Partial<Record<number, Retreat["lost"]>>;
  nextRally?: number;
  fieldHealth?: Partial<Record<number, number>>;
  levy?: number[];
  grand?: boolean;
  firstClears?: number[];
  attacks?: { day: number; used: number };
  formations?: Record<number, number[]>;
  court?: Court;
  contract?: Contract;
  legacy?: Legacy;
  branches?: Record<number, Branch>;
  engine?: "Ram" | "Catapult";
  society?: Society;
  ambushes?: number[];
  command?: number;
  companies?: Army[];
  save: Save;
  wood: number;
  stone: number;
  position: number;
  moves: number;
  garrison?: number[];
  scouted?: number[];
  destination?: number;
  seen: number[];
  built: number[];
  castleTier?: number;
  upgrades?: Record<number, number>;
  work?: { id: number; ready: number; district?: DistrictPath };
  hurt: Record<number, number>;
  defeatedOn?: Record<number, number>;
  wins: number;
  seals: number[];
};
import { guardLevel, tolls, tunnelLinks, expanded } from "./underroads";
import { clearChamber, passages, sentries, type Underground } from "./depths";
import {
  barred,
  borderRoads,
  credit,
  discover,
  landmarks,
  updateBorders,
  venueName,
  type RealmRecord,
  type Trial,
} from "./renown";
import {
  enterTrial,
  opposition,
  settleTrial,
  restriction,
  season,
} from "./trials";
import {
  construct,
  courtDawn,
  deepClaim,
  deepRoad,
  bargain,
} from "./deepCourt";
export type Challenge = {
  crisis?: number;
  trial?: Trial;
  bell?: boolean;
  drake?: number;
  breach?: { health: number[]; camp?: number; emergency?: boolean };
  replay?: boolean;
  commission?: Commission;
  foreign?: number;
  incoming?: boolean;
  underground?: number;
  ambush?: boolean;
  escort?: boolean;
  attacker: Side;
  at: number;
  type: "neutral" | "field" | "gate" | "last" | "border";
};
import {
  councilOfWar,
  maneuverStep,
  sighting,
  type Maneuver,
} from "./strategy";
import { inscribe, stamp } from "./treasure";
import {
  validCommission,
  perfectCuts,
  planCommission,
  type Commission,
} from "./commission";
import {
  earnBond,
  pledge,
  tales as oathTales,
  oathOrders,
  recordRematch,
  rematchOre,
} from "./oaths";
import { councilCall } from "./orders";
import {
  welcomeRecruit,
  refreshHall,
  rivalContracts,
  type Hall,
} from "./tavern";
import {
  type Succession,
  charter,
  crownPriority,
  refusesVote,
  replacementSeat,
  carryingVote,
  escortTargets,
  endFieldWar,
  reconcile,
  siegeRight,
  successionDawn,
} from "./crown";
import {
  type Opening,
  ferryPassage,
  holdingPrisoners,
  startRoad,
  roadArrival,
  roadDawn,
} from "./ironhold";
export type Sighting = {
  side: number;
  company: number;
  at: number;
  captain: number;
  day: number;
  departed?: boolean;
};
import { carterTip, localPriority, storyDawn, type Accounts } from "./valleys";
import { recordBattle, type Roll } from "./roll";
import { type Milestone, searchRoad, snowDawn } from "./gareth";
import { oakDawn, oakArrival, oakIncome, blockade, type Oak } from "./rowan";
export type World = {
  oak?: Oak;
  milestone?: Milestone;
  wonder?: Wonder;
  crises?: Crisis[];
  duels?: Duel[];
  renown?: [RealmRecord, RealmRecord];
  banners?: LostBanner[];
  fieldPlans?: FieldPlan[];
  roll?: Roll;
  bells?: Bells;
  winter?: Winter;
  emerald?: Emerald;
  karth?: Karth;
  cinder?: Cinder;
  regions?: Accounts;
  letters?: Postbag;
  sightings?: Sighting[];
  inheritance?: Settlement;
  dispatches?: Dispatch[];
  parley?: Parley;
  spared?: number[];
  opening?: Opening;
  road?: Succession;
  hall?: Hall;
  rivalHall?: Hall;
  seenScenes?: number[];
  dynasty?: import("./dynasty").Inheritance;
  maneuver?: Maneuver;
  scouts?: { day: number; intent: string; at: number };
  depths?: Underground;
  seed?: string;
  grand?: boolean;
  epic?: Geography;
  marches?: Contest;
  reign?: Reign;
  mandate?: Mandate;
  portents?: Portents;
  convoys?: Convoy[];
  delivery?: { day: number; source: number }; // Player wagon unloading at home today.
  chapter: number;
  day: number;
  veteran: boolean;
  map: Place[];
  sides: [Lord, Lord, ...Lord[]];
  council?: Council;
  pending?: Challenge;
  rivalQueue?: number[];
  winner?: number;
  log: string[];
  patrols: number[];
  // Extra sites use existing terrain IDs, keeping old route and save keys valid.
  clearedSites?: Record<number, number>;
  taken?: number[];
  opened?: { id: number; prize: string }[];
};
export type Chronicle = {
  adventures?: Partial<Record<string, import("./sorties").TaleRecord>>;
  treaty?: Settlement;
  last?: number;
  playedAt?: number;
  archives?: { name: string; world: World; time: number }[];
  version: 1;
  games: Record<number, World>;
  records: Record<
    number,
    { best: number; wins: number; veteran?: number; honours?: string[] }
  >;
  discovered: number[];
};
export const emptyBook = (): Chronicle => ({
  version: 1,
  games: {},
  records: {},
  discovered: [],
});
export const other = (s: Side): Side => (s === 1 ? 0 : 1);
export const week = (w: World) => 1 + Math.floor((w.day - 1) / 7);
// Surface campaigns keep the winning army's wounds through follow-up fights.
export const fieldAttrition = (w: World) =>
  !!(
    w.road ||
    w.bells ||
    w.winter ||
    w.emerald ||
    w.karth ||
    w.cinder ||
    w.mandate
  );
export const holdings = (w: World, side: Side) =>
  w.map.filter((p) => p.owner === side && p.kind !== "C").length;
export const requiredWins = (w: Pick<World, "chapter" | "veteran">) =>
  16 + w.chapter + (w.veteran ? 4 : 0);
export const siegeWins = (w: World, s: Side) =>
  requiredWins(w) -
  (s === 0 && w.mandate?.path === "force" ? 4 : 0) +
  ((w.winter || w.emerald || w.karth || w.cinder) && s === 1
    ? 5
    : w.bells && s === 0
      ? -5
      : 0);
export const ready = (w: World, s: Side) =>
  w.renown && w.renown[s].opened.length < 5
    ? false
    : w.road
      ? siegeRight(w, s)
      : canSiege(w, s) &&
        ashAccess(w, s) &&
        palaceAccess(w, s) &&
        siegeWeather(w, s) &&
        (!w.bells || s !== 0 || w.bells.rescued.length >= 2) &&
        w.sides[s].wins >= siegeWins(w, s) &&
        holdings(w, s) >= 5 &&
        ((!!w.cinder && s === 0) ||
          w.sides[s].seals.length >= campaign[w.chapter].target);
export const leader = (w: World, s: Side) =>
  s === 0 ? "Your company" : names[campaignFor(w).enemy];
export const wounded = (w: World, s: Side, id: number) =>
  injuryDays(w.sides[s], id, w.day);
export function note(w: World, t: string) {
  w.log.unshift("Day " + w.day + " · " + t);
  w.log.length = Math.min(60, w.log.length);
}
export function reach(map: Place[], start: number[], steps: number) {
  const found = new Set(start);
  for (let n = 0; n < steps; n++)
    for (const i of [...found]) for (const j of map[i].links) found.add(j);
  return found;
}
export const holdingSight = 11;
export function observed(w: World, s: Side, i: number) {
  const p = w.sides[s],
    board = boardFor(w),
    k = board.at(i);
  return (
    range(k, board.at(p.position), board.cols) <= sightRadius(p) ||
    p.companies?.some(
      (a) => range(k, board.at(a.position), board.cols) <= sightRadius(p),
    ) ||
    w.map.some(
      (v, j) =>
        v.owner === s && range(board.points[j], k, board.cols) <= holdingSight,
    )
  );
}
export function sight(w: World, s: Side) {
  return new Set(w.map.flatMap((_, i) => (observed(w, s, i) ? [i] : [])));
}
// Keep only what our scouts actually saw. A change of captain in the fog
// must not update a report. Empty camps are marked as vacated.
export function sightings(w: World) {
  const b = boardFor(w);
  const known = new Map<string, Sighting & { live: boolean }>();
  for (const r of w.sightings ?? []) {
    if (
      !r ||
      r.side < 1 ||
      !w.sides[r.side] ||
      w.sides[r.side].court?.fallen ||
      r.day > w.day ||
      w.day - r.day > 7 ||
      !names[r.captain] ||
      b.ids[b.at(r.at)] !== r.at
    )
      continue;
    known.set(r.side + "-" + r.company, {
      ...r,
      live: false,
      ...(observed(w, 0, r.at) ? { departed: true } : {}),
    });
  }
  for (const [side, p] of w.sides.entries()) {
    if (!side || p.court?.fallen) continue;
    for (const a of armies(p)) {
      if (hidden(p, a.id) || !observed(w, 0, a.position)) continue;
      known.set(side + "-" + a.id, {
        side,
        company: a.id,
        at: a.position,
        day: w.day,
        captain: a.team[0],
        live: true,
      });
    }
  }
  return [...known.values()].sort(
    (a, b) => Number(b.live) - Number(a.live) || b.day - a.day,
  );
}
export function scoutRoads(w: World) {
  if (!w.grand) return;
  w.sightings = sightings(w).map(({ live, ...record }) => record);
}
function explore(w: World, s: Side) {
  const p = w.sides[s],
    board = boardFor(w);
  p.seen = [...new Set([...p.seen, ...sight(w, s)])];
  scoutRoads(w);
  const marks = (p.scouted ??= []);
  if (!marks.some((i) => range(i, board.at(p.position), board.cols) < 5))
    marks.push(board.at(p.position));
}
export function siteAt(w: World, id: number): Place | undefined {
  const original = w.map[id];
  if (original) return original;
  const extra = boardFor(w).extras.get(id);
  return extra ? { ...extra, next: w.clearedSites?.[id] ?? 0 } : undefined;
}
export function recallToCastle(w: World) {
  return recallCompany(w, 0);
}
function recallCompany(w: World, side: Side) {
  const p = w.sides[side];
  if (
    w.winner !== undefined ||
    w.pending ||
    w.rivalQueue ||
    w.depths?.party ||
    p.position === home[side] ||
    w.reign?.trials.includes("foot") ||
    p.recalledWeek === week(w)
  )
    return false;
  p.recalledWeek = week(w);
  p.position = home[side];
  delete p.destination;
  revealArmy(p);
  explore(w, side);
  note(
    w,
    side === 0
      ? "The castle beacon brought your company home."
      : "The beacon at " +
          w.map[home[1]].name +
          " has called reinforcements to the gate.",
  );
  return true;
}
export function usePower(w: World, s: Side, to?: number) {
  const p = w.sides[s],
    from = p.position;
  if (to !== undefined && (barred(w, s, to) || protectedSite(w, s, to)))
    return false;
  if (!invoke(w, s, to)) return false;
  if (p.position !== from) {
    revealArmy(p);
    explore(w, s);
  }
  return true;
}
export function locationName(w: World, id: number) {
  const b = boardFor(w);
  return siteAt(w, id)?.name ?? terrainNames[b.surface[b.at(id)]];
}
function illuminate(board: ReturnType<typeof land>, allowed: Uint8Array) {
  const { cols, rows } = board;
  const cell = (x: number, y: number) => x + y * cols;
  return (k: number, r: number) => {
    const x = k % cols,
      y = Math.floor(k / cols);
    for (let j = Math.max(0, y - r); j <= Math.min(rows - 1, y + r); j++) {
      const span = Math.floor(Math.sqrt(r * r - (y - j) ** 2));
      allowed.fill(
        1,
        cell(Math.max(0, x - span), j),
        cell(Math.min(cols - 1, x + span), j) + 1,
      );
    }
  };
}
// Rasterize each watch radius once. The explored mask in navigation also
// includes remembered ground and must never be treated as live intelligence.
export function currentSight(w: World, s: Side) {
  const board = boardFor(w);
  const lit = new Uint8Array(board.ids.length);
  const light = illuminate(board, lit);
  const p = w.sides[s];
  for (const a of armies(p)) light(board.at(a.position), sightRadius(p));
  w.map.forEach((v, id) => {
    if (v.owner === s) light(board.points[id], 11);
  });
  return lit;
}
function marchRecovery(w: World, p: Lord) {
  const after = recoveryDay(p) - w.day;
  return after > 0 ? { after, full: healthyAllowance(p) } : undefined;
}
export function navigation(w: World, s: Side) {
  const p = w.sides[s],
    board = boardFor(w),
    allowed = new Uint8Array(board.ids.length);
  const light = illuminate(board, allowed);
  for (const v of p.seen) light(board.points[v], v === home[other(s)] ? 4 : 7);
  for (const k of p.scouted ?? []) light(k, 17);
  for (const a of armies(p)) light(board.at(a.position), sightRadius(p));
  for (const id of board.extras.keys()) {
    if (observed(w, s, id)) light(board.at(id), 6);
  }
  for (const lane of w.winter?.lanes ?? []) light(board.at(lane.bridge), 4);
  const known = new Set(p.seen);
  const blocked = new Set<number>();
  w.map.forEach((v, i) => {
    if (!known.has(i)) {
      allowed[board.points[i]] = 0;
      return;
    }
    if (threatened(w, i, s) || protectedSite(w, s, i)) blocked.add(i);
  });
  const areas = new Set<number>();
  const sites = new Map<number, Place>();
  for (const [id, v] of w.map.entries()) {
    if (known.has(id)) sites.set(id, v);
    if (threatened(w, id, s)) areas.add(id);
  }
  for (const id of board.extras.keys()) {
    if (allowed[board.at(id)]) sites.set(id, siteAt(w, id)!);
    if (threatened(w, id, s)) {
      areas.add(id);
      blocked.add(id);
    }
  }
  // Armies camped on a site when guards return may depart.
  areas.delete(p.position);
  for (const a of armies(w.sides[other(s)]))
    if (!hidden(w.sides[other(s)], a.id) && observed(w, s, a.position))
      blocked.add(a.position);
  // Other friendly armies can pass through each other but only share a camp at home.
  const occupied = new Set(p.companies?.map((a) => a.position));
  occupied.delete(home[s]);
  const gate = home[other(s)];
  blocked.add(gate);
  const supply = supplies(w, s);
  const supplied = provisioned(w, s, supply);
  const roads = borderRoads(w, s, board, winterRoads(w, board, allowed));
  const ice = iceRoads(w, board, roads);
  const links = iceLinks(board, ice);
  const dayIce = links && { ...links, budget: left(p) };
  const lift = deepRoad(w, s, board),
    trade = tunnelLinks(w, board);
  const tunnels =
    lift && trade ? new Map([...trade, ...lift]) : (lift ?? trade);
  const routes = search(
    board,
    p.position,
    roads,
    blocked,
    ready(w, s) ? -1 : gate,
    areas,
    w.emerald ? greenRoads(w, s, board) : ferryPassage(w, s, board),
    supply.relays,
    supplied,
    Infinity,
    tunnels,
    dayIce,
  );
  const recovery = marchRecovery(w, p);
  const plan = (id: number) => {
    if (barred(w, s, id) || occupied.has(id) || protectedSite(w, s, id)) return;
    const itinerary = routes.course(id, left(p), allowance(p), recovery);
    if (itinerary)
      while (itinerary.today.length && occupied.has(itinerary.today.at(-1)!))
        itinerary.today.pop();
    return itinerary;
  };
  const local = board.region[board.at(p.position)];
  const trappedBy =
    areas.has(local) && sites.has(local) && plan(local)?.steps.length
      ? local
      : undefined;
  return {
    board,
    plan,
    allowed,
    roads,
    dist: routes.dist,
    areas,
    sites,
    supply,
    supplied,
    tunnels,
    trappedBy,
    ice,
    dayIce,
  };
}
type Waypoint = { kind: "guard" | "advance" | "scout" | "border"; at: number };

// Prefer an actual obstruction on a charted road. Across gaps in the chart,
// find a reachable edge from which the company can extend its sight.
export function approach(
  w: World,
  nav: ReturnType<typeof navigation>,
  to: number,
  side: Side = 0,
): Waypoint | undefined {
  const b = nav.board,
    p = w.sides[side];
  if (
    companyAt(p, to) ||
    nav.plan(to) ||
    (to === home[other(side)] && !ready(w, side)) ||
    (nav.sites.get(to)?.kind === "P" && !openPass(w, to))
  )
    return;
  if (protectedSite(w, side, to)) return { kind: "border", at: to };
  const obstruction = obstructionOnRoad(w, nav, to, side);
  if (obstruction || !nav.sites.has(to)) return obstruction;
  const goal = b.at(to),
    start = b.at(p.position);
  let best: Waypoint | undefined;
  let score = Infinity;
  // A destination can be public even when its surrounding terrain is not.
  // Never search beyond the explored mask or infer routes from unseen roads.
  for (let k = 0; k < nav.dist.length; k++) {
    if (!Number.isFinite(nav.dist[k]) || k === start) continue;
    const id = b.ids[k],
      zone = b.region[k];
    const distance = range(k, goal, b.cols);
    const cost = distance + nav.dist[k] / 42;
    if (cost >= score) continue;
    const guarded = nav.areas.has(zone);
    const at = guarded ? zone : id;
    if (guarded && !nav.sites.has(at)) continue;
    if (
      !guarded &&
      (nav.sites.has(at) ||
        b.finds.has(at) ||
        range(k, start, b.cols) < 5 ||
        !(
          (k % b.cols > 0 && !nav.allowed[k - 1]) ||
          (k % b.cols < b.cols - 1 && !nav.allowed[k + 1]) ||
          (k >= b.cols && !nav.allowed[k - b.cols]) ||
          (k + b.cols < nav.allowed.length && !nav.allowed[k + b.cols])
        ))
    )
      continue;
    const border = guarded && protectedSite(w, side, at);
    const rank = cost + (border ? 18 : 0);
    if (rank >= score || (!border && !nav.plan(at)?.steps.length)) continue;
    const rival =
      !guarded && observed(w, side, at) && companyAt(w.sides[other(side)], at);
    if (rival && !hidden(w.sides[other(side)], rival.id)) continue;
    score = rank;
    best = { kind: border ? "border" : guarded ? "advance" : "scout", at };
  }
  return best;
}

// A relaxed search explains a blocked route. Only real routes can issue orders.
export function roadblock(
  w: World,
  nav: ReturnType<typeof navigation>,
  to: number,
  side: Side = 0,
) {
  const obstacle = obstructionOnRoad(w, nav, to, side);
  return obstacle?.kind === "guard" ? obstacle.at : undefined;
}
function obstructionOnRoad(
  w: World,
  nav: ReturnType<typeof navigation>,
  to: number,
  side: Side,
): Waypoint | undefined {
  const p = w.sides[side],
    b = nav.board;
  if (protectedSite(w, side, to) || companyAt(p, to) || nav.plan(to)) return;
  const blocking = (i: number) =>
    i !== to &&
    nav.sites.has(i) &&
    nav.areas.has(i) &&
    nav.plan(i)?.steps.length;
  if (nav.trappedBy !== undefined && nav.trappedBy !== to)
    return { kind: "guard", at: nav.trappedBy };
  const direct = search(
    b,
    p.position,
    nav.roads,
    new Set(),
    ready(w, side) ? -1 : home[other(side)],
    new Set(),
    w.emerald ? greenRoads(w, side, b) : ferryPassage(w, side, b),
    nav.supply.relays,
    nav.supplied,
    Infinity,
    nav.tunnels,
    nav.dayIce,
  ).course(to, left(p), allowance(p), marchRecovery(w, p));
  for (const id of direct?.steps ?? []) {
    const zone = b.region[b.at(id)];
    if (blocking(zone)) return { kind: "guard", at: zone };
    if (
      nav.sites.has(zone) &&
      nav.areas.has(zone) &&
      protectedSite(w, side, zone)
    )
      return { kind: "border", at: zone };
    if (
      id !== to &&
      companyAt(w.sides[other(side)], id) &&
      observed(w, side, id) &&
      !hidden(w.sides[other(side)], companyAt(w.sides[other(side)], id)!.id) &&
      nav.plan(id)
    )
      return { kind: "guard", at: id };
  }
}
// Pick a useful post from the current route, then recalculate the cheapest
// route after fortifying it. A faster road can change the best itinerary.
export function forwardPost(
  w: World,
  nav: ReturnType<typeof navigation>,
  at: number,
  route: Itinerary,
  s: Side = 0,
) {
  const stops = route.forage;
  if (
    (!w.road && !w.bells && !w.winter && !w.emerald && !w.karth && !w.cinder) ||
    !stops?.length
  )
    return;
  const b = nav.board,
    counts = new Map<number, number>();
  for (const id of stops) {
    const area = b.region[b.at(id)];
    counts.set(area, (counts.get(area) ?? 0) + 1);
  }
  let best: number | undefined,
    covered = 0;
  for (const [id, v] of w.map.entries()) {
    if (
      v.owner !== s ||
      v.fortified ||
      !production[v.kind] ||
      !nav.sites.has(id)
    )
      continue;
    const gain = [id, ...v.links].reduce((n, i) => n + (counts.get(i) ?? 0), 0);
    if (gain > covered) {
      covered = gain;
      best = id;
    }
  }
  if (best === undefined) return;
  const map = w.map.slice();
  map[best] = { ...map[best], fortified: true };
  const faster = navigation({ ...w, map }, s).plan(at);
  if (!faster || faster.cost >= route.cost) return;
  return { id: best, saved: route.cost - faster.cost, days: faster.days };
}

export function paths(w: World, s: Side, nav = navigation(w, s)) {
  const p = w.sides[s];
  const paths = new Map<number, number[]>();
  const goals = new Set([p.position, ...nav.sites.keys()]);
  for (const a of armies(w.sides[other(s)]))
    if (!hidden(w.sides[other(s)], a.id) && observed(w, s, a.position))
      goals.add(a.position);
  for (const c of w.convoys ?? [])
    if (c.side !== s && observed(w, s, c.position)) goals.add(c.position);
  for (const i of goals) {
    const path = nav.plan(i);
    if (path) paths.set(i, path.steps);
  }
  return paths;
}

export function startWorld(
  chapter: number,
  veteran = false,
  bonus = false,
  house?: House,
  seed = "",
  count = 2,
  grand = false,
  epic?: Geography,
  contest = false,
  rules?: Reign,
  rivalHouse?: House,
): World {
  const reign =
    bonus && rules && validRules(rules) && hasRules(rules)
      ? choices(rules)
      : undefined;
  if (reign?.ally !== undefined)
    count = Number.isInteger(count) ? Math.max(4, Math.min(count, 8)) : 4;
  if (epic) grand = true;
  const c = campaignFor({ chapter, reign });
  function lord(side: Side): Lord {
    const team = [...(side === 0 ? c.team : c.rival)];
    const save = {
      ...fresh(),
      kingdom: true,
      ...(grand ? { xpCurve: "ironhold" as const } : {}),
      shards: 200,
      gold: 500,
      ore: 12,
      team,
      roster: [...team],
    };
    const reserve = reign?.ruler ?? c.bonus;
    if (!side && bonus && !team.includes(reserve)) save.roster.push(reserve);
    return {
      save,
      ...(grand ? { grand } : {}),
      society: found(
        side
          ? (rivalHouse ?? native(chapter, reign?.rival ? 0 : 1))
          : (house ?? native(chapter, reign?.rival ? 1 : 0)),
      ),
      wood: 6,
      stone: 6,
      position: home[side],
      moves: 2,
      seen: [...home],
      built: [],
      hurt: {},
      wins: 0,
      seals: [],
    };
  }
  const w: World = {
    chapter,
    day: 1,
    veteran,
    ...(seed ? { seed } : {}),
    ...(grand ? { grand, roll: { since: 1, knights: {} } } : {}),
    ...(epic ? { epic } : {}),
    ...(reign ? { reign } : {}),
    map: structuredClone(boardFor({ chapter, seed, grand, epic, reign }).map),
    sides: [lord(0), lord(1)],
    log: [],
    patrols: [],
  };
  if (reign?.rival) {
    const sites = westernSeats(w.map, grand);
    w.mandate = { sites, dawns: 0 };
    for (const p of w.sides) p.seen.push(...sites);
  } else if (grand && chapter === 0) {
    w.road = charter(w.map);
    for (const p of w.sides)
      p.seen.push(...w.road.seats, ...w.road.supply.flat());
  } else if (grand && chapter === 1) {
    const b = (w.bells = createBells(w.map));
    for (const side of w.sides)
      side.seen = [
        ...new Set([
          ...side.seen,
          ...b.shrines,
          ...b.verses,
          b.source,
          10,
          27,
          16,
          35,
        ]),
      ];
  } else if (grand && chapter === 2) {
    const winter = (w.winter = createWinter(land(chapter, seed, true, epic)));
    for (const side of w.sides)
      side.seen = [
        ...new Set([
          ...side.seen,
          19,
          29,
          ...winter.lanes.flatMap((l) => [l.village, ...l.beacons]),
        ]),
      ];
  } else if (grand && chapter === 3) {
    const e = (w.emerald = createEmerald(w.map));
    for (const side of w.sides)
      side.seen = [
        ...new Set([
          ...side.seen,
          e.tree,
          ...e.roads.flatMap((r, i) => [r.spring, exiles[i].seat]),
        ]),
      ];
  } else if (grand && chapter === 4) {
    const k = (w.karth = createKarth(w.map));
    for (const side of w.sides)
      side.seen = [...new Set([...side.seen, ...k.lifts])];
  } else if (grand && chapter === 5) {
    w.cinder = startCinder();
    for (const side of w.sides)
      side.seen = [
        ...new Set([...side.seen, ...wings.flatMap((d) => d.route)]),
      ];
  }
  if (epic && contest) {
    const sites = keepSites(w.map);
    w.marches = { sites, dawns: 0 };
    for (const p of w.sides) p.seen.push(...sites);
  }
  foundCouncil(w, count, () => lord(1));
  explore(w, 0);
  explore(w, 1);
  refreshHall(w);
  const routes = navigation(w, 0);
  // Prefer a nearby prison camp. If the terrain cuts it off, the
  // captors have stopped at an accessible estate to change horses.
  const stops = [...routes.sites.entries()]
    .flatMap(([id, v]) => {
      if (
        id >= w.map.length ||
        v.kind === "C" ||
        v.kind === "P" ||
        v.kind === "D" ||
        v.kind === "F" ||
        v.owner !== null
      )
        return [];
      const trip = routes.plan(id);
      return trip && trip.days < 7
        ? [
            {
              id,
              priority:
                (["R", "B"].includes(v.kind) ? 0 : 1000) + trip.steps.length,
            },
          ]
        : [];
    })
    .sort((a, b) => a.priority - b.priority);
  w.hall!.rescueAt = stops[0]?.id;
  startRoad(w);
  note(w, w.cinder ? ashBrief : c.story);
  return w;
}

export function supplies(w: World, s: Side) {
  return supplyLines(w, s, (i) => threatened(w, i, s));
}
// Every wagon uses the same roads as daily income. Capturing a supplier
// or blockading its last route cuts aid without adding a new siege lock.
export function keepRelief(w: World, s: Side) {
  const towns: number[] = [],
    mines: number[] = [];
  if (w.grand) {
    for (const i of supplies(w, s).linked) {
      const v = w.map[i];
      if (v.owner !== s) continue;
      if (castleTown(w.chapter, i)) towns.push(i);
      if (v.kind === "O") mines.push(i);
    }
  }
  return { towns, mines };
}
// Hire only the services missing at the breach. This purchase lives
// on the pending battle, so a reload cannot duplicate it or charge twice.
export function emergencyQuote(w: World) {
  const q = w.pending;
  if (
    !w.grand ||
    w.winner !== undefined ||
    q?.type !== "last" ||
    !q.breach ||
    q.breach.emergency !== undefined ||
    q.at !== home[other(q.attacker)]
  )
    return;
  const side = other(q.attacker),
    p = w.sides[side];
  const routed = p.save.team.filter(
    (id) => p.defeatedOn?.[id] !== undefined && wounded(w, side, id),
  );
  if (!routed.length) return;
  const aid = keepRelief(w, side);
  const gold = aid.towns.length ? 0 : 360;
  const ore = aid.mines.length ? 0 : 16;
  if (!gold && !ore) return;
  return {
    side,
    gold,
    ore,
    routed,
    affordable: p.save.gold >= gold && (p.save.ore ?? 0) >= ore,
  };
}
export function hireRelief(w: World, side: Side) {
  const quote = emergencyQuote(w);
  if (!quote?.affordable || side !== quote.side) return false;
  const save = w.sides[side].save;
  save.gold -= quote.gold;
  save.ore = (save.ore ?? 0) - quote.ore;
  w.pending!.breach!.emergency = true;
  note(
    w,
    leader(w, side) +
      " called the keep reserve for " +
      quote.gold +
      " gold and " +
      quote.ore +
      " ore.",
  );
  return true;
}
export function daily(w: World, s: Side) {
  const c = census(w, s);
  const p = w.sides[s];
  const { isolated } = supplies(w, s);
  const local = (kind: string) =>
    isolated.filter((i) => w.map[i].kind === kind).length;
  const count = (kind: string) =>
    w.map.filter((v) => v.kind === kind && v.owner === s).length - local(kind);
  const income = {
    gold:
      55 +
      tolls(w, s) +
      ashGold(w, s) +
      c.gold +
      buildingLevel(p, 0) * yields.gold +
      90 * count("G") +
      30 * local("G") +
      15 * local("V") +
      45 * count("V") +
      55 * (strongholds(w, s).length - 1) +
      (hasBranch(p, "Royal mint") ? 100 : 0),
    wood:
      1 +
      (s === 0 ? oakIncome(w) : 0) +
      c.wood +
      3 * count("W") +
      count("V") +
      local("W"),
    stone: 1 + c.stone + 3 * count("S") + count("V") + local("S"),
    ore:
      c.ore +
      3 * count("O") +
      local("O") +
      buildingLevel(p, 3) * yields.ore +
      (hasBranch(p, "Steelworks") ? 6 : 0),
    gems:
      12 * count("T") + 4 * local("T") + (hasBranch(p, "Jewellers") ? 20 : 0),
    xp: c.xp + buildingLevel(p, 2) * yields.xp,
  };
  if (p.society?.bond?.choice === "hearth") {
    const [, , site, goods, n] = oathTales[p.society.house].hearth;
    if (count(site) > 0) income[goods] += n;
  }
  if (p.society?.district === "civic") {
    const c = academies[p.society.house].civic;
    income[c.goods] += c.amount * (buildingLevel(p, academyId) + count(c.site));
  }
  if (!s && w.reign?.trials.includes("levy"))
    income.gold = Math.floor(income.gold * 0.75);
  income.gold = Math.max(0, income.gold + eventIncome(w, s));
  return income;
}
export function build(w: World, s: Side, id: number) {
  const p = w.sides[s];
  if (w.pending || w.winner !== undefined || !canBuild(p, id)) return false;
  const { gold, wood, stone, time } = project(p, id);
  p.save.gold -= gold;
  p.wood -= wood;
  p.stone -= stone;
  p.work = { id, ready: w.day + time };
  return true;
}
// Extra labor only shortens ordinary building projects. Keep upgrades still
// take five and seven days, and no work finishes before the following dawn.
// One guild crew answers at the capital each week. A pair of
// connected timber and stone suppliers can put a second crew to work.
function weeklyLabor(w: World, s: Side) {
  return w.grand && keepTier(w.sides[s]) < 3;
}
export function guildCrews(w: World, s: Side) {
  if (!weeklyLabor(w, s)) return;
  const p = w.sides[s];
  const used = p.builders?.week === week(w) ? p.builders.used : 0;
  let timber = false,
    stone = false;
  for (const at of supplies(w, s).linked) {
    const v = w.map[at];
    if (v.owner !== s) continue;
    if (v.kind === "W") timber = true;
    if (v.kind === "S") stone = true;
    if (timber && stone) break;
  }
  const total = timber && stone ? 2 : 1;
  return {
    timber,
    stone,
    total,
    used,
    left: Math.max(0, total - used),
    refresh: week(w) * 7 + 1,
  };
}
export function laborCost(w: World, s: Side) {
  const work = w.sides[s].work;
  return !work ||
    work.id === keepId ||
    work.ready <= w.day + 1 ||
    guildCrews(w, s)?.left === 0
    ? 0
    : Math.max(0, work.ready - w.day - 1) * 65;
}
export function hireBuilders(w: World, s: Side) {
  const p = w.sides[s],
    cost = laborCost(w, s);
  if (
    w.pending ||
    w.winner !== undefined ||
    !p.work ||
    !cost ||
    p.save.gold < cost
  )
    return false;
  p.save.gold -= cost;
  if (weeklyLabor(w, s))
    p.builders = {
      week: week(w),
      used: (p.builders?.week === week(w) ? p.builders.used : 0) + 1,
    };
  p.work.ready = w.day + 1;
  return true;
}
export function threatened(w: World, i: number, s: Side = 0) {
  const v = siteAt(w, i);
  if (!v) return false;
  if (w.council && alliedRoad(w, s, i)) return false;
  if (w.council && (flag(w, i) !== undefined || protectedSite(w, s, i)))
    return true;
  if (villageWatch(w, s, i)) return true;
  return roadGuards(w, i, s);
}
// Court convoys use the same physical obstacles. Their treaty checks
// happen in the supply network, outside the two crowns' scouting rules.
export function roadGuards(w: World, i: number, s: number) {
  const v = siteAt(w, i);
  if (!v) return false;
  if (holdingPrisoners(w, i) || siteBoss(w, i) !== undefined) return true;
  if (w.bells?.risen.includes(i)) return s === 0;
  if (castleTown(w.chapter, i) || w.marches?.sites.includes(i))
    return v.owner !== s;
  if (v.kind === "P") return v.next === 0;
  if (w.patrols.includes(i)) return true;
  if (v.kind === "C") return false;
  if (v.owner !== null) return v.owner !== s && !!(v.fortified || v.trap);
  if (v.fortified) return true;
  if (v.next > w.day) return false;
  return v.level > 1 || !production[v.kind] || v.kind === "T";
}
export function encounterAt(
  w: World,
  s: Side,
  i: number,
  scouting = false,
): Challenge["type"] | undefined {
  if (protectedSite(w, s, i)) return;
  if (i === home[other(s)]) return "gate";
  if (w.council && flag(w, i) !== undefined) return "border";
  const enemy = w.sides[other(s)],
    a = companyAt(enemy, i);
  if (a && !hidden(enemy, a.id) && (!scouting || observed(w, s, i)))
    return "field";
  if (threatened(w, i, s)) return "neutral";
}
export function postGuards(w: World, ids: number[]) {
  const p = w.sides[0];
  if (
    w.pending ||
    w.winner !== undefined ||
    ids.length > 4 ||
    new Set(ids).size !== ids.length ||
    ids.some(
      (id) =>
        !p.save.roster.includes(id) ||
        p.save.team.includes(id) ||
        deployedElsewhere(p).includes(id),
    )
  )
    return false;
  p.garrison = [...ids];
  return true;
}
export function swapCompanies(w: World) {
  const p = w.sides[0];
  if (
    w.pending ||
    w.winner !== undefined ||
    p.position !== home[0] ||
    p.garrison?.length !== 4
  )
    return false;
  [p.save.team, p.garrison] = [p.garrison, p.save.team];
  limitMarch(p);
  return true;
}
// An empty garrison retains the original automatic militia defense.
function defendingGate(w: World, q: Challenge) {
  return q.type === "gate" && !!w.sides[other(q.attacker)].garrison?.length;
}
function rivalFight(w: World, q: Challenge) {
  return q.type === "field" || q.type === "last" || defendingGate(w, q);
}
export function gateTeam(p: Lord) {
  // Hired guards are never summonable and cannot duplicate deployed knights.
  return fieldTeam(p.garrison ?? []);
}
export function foes(w: World, challenge: Challenge) {
  if (challenge.crisis) return [...crises[activeCrisis(w)!.kind].foes];
  if (challenge.trial)
    return opposition(w, challenge.attacker, challenge.trial).foes;
  const { type, attacker, at } = challenge;
  if (type === "border")
    return fieldTeam(w.sides[challenge.foreign ?? flag(w, at)!].save.team);
  if (challenge.underground !== undefined)
    return w.karth
      ? railGuard(w, challenge.underground)
      : sentries(challenge.underground, w);
  if (challenge.drake !== undefined) return [16];
  if (challenge.bell) return [...bellGuard];
  const roaming = challenge.replay ? undefined : hunting(w, challenge);
  if (roaming !== undefined) return [roaming];
  const c = campaign[w.chapter],
    v = siteAt(w, at)!,
    d = other(attacker);
  if (defendingGate(w, challenge) && !attacker) return gateTeam(w.sides[1]);
  if (rivalFight(w, challenge)) {
    const rival = w.sides[1];
    return [
      ...fieldTeam(
        (type === "field" && !attacker
          ? companyAt(rival, at)?.team
          : undefined) ?? rival.save.team,
      ),
    ];
  }
  if (type === "gate") {
    // The original company returns for the last stand. Keep it out of the gate militia.
    if (w.mandate && d)
      return [
        [14, 13, 12, 14],
        [14, 12, 13, 18],
        [52, 14, 12, 13],
        [50, 49, 48, 49],
        [52, 53, 54, 52],
        [56, 57, 58, 56],
      ][w.chapter];
    const lord = w.mandate ? c.enemy : d ? c.enemy : c.team[0];
    return lord === 65
      ? [65]
      : [lord, ...(d || w.mandate ? c.guards : c.team.slice(1)).slice(0, 3)];
  }
  if (holdingPrisoners(w, at)) return [14, 12, 13, 12];
  if (w.bells?.risen.includes(at)) return [14, 13, 18, 14];
  if (villageWatch(w, attacker, at)) return [14, 12, 13, 18];
  if (v.fortified || castleTown(w.chapter, at)) return [14, 12, 13, 14];
  const secret = bannerBattle(w, challenge);
  if (secret) return [14, banners[secret.banner][0], ...c.guards.slice(0, 2)];
  if (v.kind === "P") return [14, c.guards[0], 13, 18];
  if (v.kind === "D") return [16];
  if (v.kind === "F")
    return [[65], [66, 14, 12], [67]][hallIndex(w.chapter, at, v)];
  if (v.kind === "T") return [64, 60 + ((at + w.chapter) % 4), 64];
  const team = v.level <= 2 ? [12, 13, 12] : c.guards;
  return team.map((_, j) => team[(j + at) % team.length]);
}
export function difficulty(w: World, i: number) {
  const v = siteAt(w, i);
  if (!v) return week(w);
  if (holdingPrisoners(w, i)) return 3 + Number(w.veteran);
  if (siteBoss(w, i) !== undefined)
    return Math.min(20, 3 + w.chapter + week(w) + (w.veteran ? 3 : 0));
  if (lostBanner(w, i))
    return (
      Math.min(20, Math.max(5, v.level + 2) + Math.min(7, week(w) - 1)) +
      (w.veteran ? 3 : 0)
    );
  if (w.road?.supply.flat().includes(i))
    return Math.max(v.level, 8 + week(w) + (w.veteran ? 3 : 0));
  if (v.fortified) return 4 + week(w) + w.chapter + (w.veteran ? 3 : 0);
  return (
    (v.kind === "C"
      ? 9 + w.chapter * 2
      : v.level +
        (v.kind === "D" ? 3 : 0) +
        (weekly.includes(v.kind) ? Math.min(10, week(w) - 1) : 0)) +
    (w.veteran ? 3 : 0)
  );
}
function companyBonus(
  w: World,
  s: Side,
  id: number,
  team?: number[],
  walls = 0,
  relief?: { medics: boolean; arms: boolean },
) {
  const lord = w.sides[s];
  const bonus = team ? careerBonus(lord, id, team) : { hp: 0, attack: 0 };
  const injured = team ? hpLoss(lord, id, w.day) : 0;
  // A loan from the town lasts one battle. No permanent healing, no
  // inventory items for the attacker to capture on the next field rout.
  const rallied =
    injured && lord.defeatedOn?.[id] !== undefined ? relief : undefined;
  return {
    health:
      (1 + walls / 100 + bonus.hp) *
      (1 - injured / (rallied?.medics ? 200 : 100)),
    attack: team
      ? 1 +
        bonus.attack +
        (rallied?.arms ? 0.25 : 0) +
        attackBonus(lord) / 100 +
        (studied(lord, 5) ? 0.08 : 0)
      : 1,
  };
}

function lastRout(p: Lord) {
  const id = activeId(p);
  return p.retreats?.[id]?.lost ?? p.fieldLosses?.[id];
}
// A scouting estimate, not a simulated outcome. Formation, abilities and critical
// strikes can overturn it. Do not query unseen reserves or reveal an ambush.
export function scoutClash(w: World, s: Side, at: number, ground = at) {
  return scoutCompany(w, s, at)?.(ground);
}

// Take one snapshot per visible company. Its troops and last defeat stay
// the same along a route, but the guard, support and counter depend on ground.
export function scoutCompany(w: World, s: Side, at: number) {
  const d = other(s),
    enemy = companyAt(w.sides[d], at);
  if (
    (!w.grand && !w.mandate && !classicWar(w)) ||
    !enemy ||
    hidden(w.sides[d], enemy.id) ||
    !observed(w, s, at) ||
    encounterAt(w, s, at) !== "field"
  )
    return;
  function estimate(side: Side, team: number[]) {
    const save = w.sides[side].save;
    let offense = 0,
      endurance = 0,
      level = 0,
      hurt = 0;
    for (const id of team) {
      const unit = attributes(save, id),
        bonus = companyBonus(w, side, id, team);
      offense +=
        ((unit.atk * bonus.attack * unit.speed) / 100) *
        (1 + (Math.min(100, unit.crit) / 100) * (unit.damage / 100 - 1));
      endurance +=
        unit.hp *
        bonus.health *
        (1 + unit.def / 100) *
        (w.sides[side].fieldHealth?.[id] ?? 1);
      level += knightLevel(save, id);
      if (wounded(w, side, id)) hurt++;
    }
    const gear = save.gear.filter(
      (g) => g.owner !== null && team.includes(g.owner),
    ).length;
    return {
      strength: Math.sqrt(offense * endurance),
      level: Math.round(level / team.length),
      hurt,
      gear,
    };
  }
  const ours = estimate(s, w.sides[s].save.team),
    theirs = estimate(d, enemy.team);
  const loss = lastRout(w.sides[s]);
  const recent =
    loss &&
    loss.against === enemy.id &&
    loss.captain === enemy.team[0] &&
    w.day - loss.day < 7
      ? loss
      : undefined;
  return (ground: number) => {
    const guard = watchAt(w, ground);
    const plan =
      s === 0
        ? countermarch(w, ground, w.sides[s].save.team[0], enemy.team[0])
        : countermarch(w, ground, enemy.team[0], w.sides[s].save.team[0]);
    // Warn a countered captain, but don't promise the other side an
    // advantage just for holding a plan against a stronger opponent.
    const ratio =
      (plan?.victor === s ? 0.8 : 1) *
      (ours.strength / theirs.strength) *
      (guard === s ? 1.18 : guard === d ? 1 / 1.18 : 1);
    const nearby = recent ? support(w, s, ground).length : 0;
    // A second attempt with the same or less help is risky when the last
    // supported attack barely hurt the enemy. Reassess after either side changes.
    const failedSupport = !!(
      recent?.field &&
      recent.field.allies > 0 &&
      recent.field.remaining >= 60 &&
      nearby <= recent.field.allies &&
      ratio < 1
    );
    const risk =
      ratio < 0.83 || failedSupport
        ? "Outmatched"
        : ratio > 1.2
          ? "Advantage"
          : "Even match";
    const rematch = recent && {
      day: recent.day,
      supported: nearby > 0,
      field: recent.field,
      failedSupport,
    };
    // Even odds warrant bringing help after losing to the same captain.
    const exposed =
      risk === "Outmatched" ||
      (risk === "Even match" && !!rematch && !rematch.supported);
    return { ours, theirs, risk, rematch, guard, plan, exposed };
  };
}

export function makeBattle(
  w: World,
  challenge: Challenge,
  random = Math.random,
) {
  const { save, stage, mode, road, field } = battleOrders(w, challenge);
  return createBattle(save, stage, random, mode, road ?? null, field);
}

type Orders = {
  save: Save;
  stage: number;
  mode: Mode;
  road?: ReturnType<typeof approachRooms>;
  field: Field;
};
// Combat and the scouting table must agree without advancing the clock or rolling a turn.
export function battleOrders(w: World, challenge: Challenge): Orders {
  const { at, type, attacker } = challenge;
  if (challenge.crisis) {
    const e = activeCrisis(w)!,
      p = w.sides[attacker],
      save = p.save;
    return {
      save,
      stage: 0,
      mode: e.kind === 1 ? "Dragon" : "Campaign",
      field: {
        skirmish: e.kind !== 1,
        vault: e.kind === 1,
        foes: foes(w, challenge),
        lv: crisisLevel(w, e),
        boss: e.kind === 1,
        tactics: prepare(w, attacker, at, save.team, false),
        orders: [
          ...careerOrders(p, save.team, true),
          ...armyOrders(w, attacker, true),
          ...crisisOrders(w, attacker, true),
        ],
        bonus: (id, friendly) =>
          friendly
            ? companyBonus(w, attacker, id, save.team)
            : { health: 0.88, attack: 0.88 },
      },
    };
  }
  if (challenge.trial) {
    const t = challenge.trial,
      company = w.sides[attacker],
      save = company.save,
      enemy = opposition(w, attacker, t);
    const tactics = prepare(w, attacker, at, save.team, t.venue === 7);
    if (t.venue === 1) {
      tactics.terrain = "Battlements";
      tactics.opponent = enemy.formation;
    }
    if (enemy.rune) tactics.terrain = enemy.rune.terrain;
    // The tenth-floor mage shapes the battlefield to its own advantage.
    if (t.venue === 0) {
      if (enemy.foes.includes(63)) tactics.terrain = "River crossing";
      if (enemy.foes.includes(60)) tactics.terrain = "Caverns";
    }
    const strength =
      t.venue === 1
        ? 1.27 - t.step * 0.005
        : t.venue === 0
          ? towerStrength(t.step)
          : t.venue === 8
            ? 1
            : 0.86;
    return {
      save:
        t.venue === 8 && t.step === 2
          ? { ...save, dragon: 15, dragonHard: true }
          : save,
      stage: t.step - 1,
      mode: t.venue === 0 ? "Tower" : t.venue === 8 ? "Dragon" : "Campaign",
      field: {
        ...enemy,
        skirmish: t.venue !== 8,
        vault: t.venue === 8,
        tactics,
        venue: t.venue,
        orders: [
          ...careerOrders(company, save.team, true),
          ...armyOrders(w, attacker, true),
          ...crisisOrders(w, attacker, true),
          ...(enemy.orders ?? []),
        ],
        bonus: (id, friendly) => {
          if (!friendly) return { health: strength, attack: strength };
          const bonus = companyBonus(w, attacker, id, save.team);
          if (t.venue === 7 && w.renown![attacker].works.includes(3))
            bonus.health *= 1.2;
          return bonus;
        },
      },
    };
  }
  if (type === "border")
    return {
      stage: 0,
      mode: "Campaign",
      ...frontierOrders(
        w,
        attacker,
        challenge.foreign ?? flag(w, at)!,
        at,
        !!challenge.incoming,
      ),
    };
  const duel = rivalFight(w, challenge);
  const ally: Side = duel ? 0 : attacker;
  const lineup = foes(w, challenge);
  const below = challenge.underground !== undefined;
  const mode =
    challenge.drake !== undefined
      ? "Dragon"
      : duel || type === "gate"
        ? "Campaign"
        : siteAt(w, at)!.kind === "D"
          ? "Dragon"
          : siteAt(w, at)!.kind === "F"
            ? dungeons[lineup[0] - 65]
            : "Campaign";
  const defender = other(attacker);
  const aid =
    type === "last" && at === home[defender]
      ? keepRelief(w, defender)
      : undefined;
  const relief = aid && {
    medics: !!(challenge.breach?.emergency || aid.towns.length),
    arms: !!(challenge.breach?.emergency || aid.mines.length),
  };
  const company = w.sides[ally];
  const guards = defendingGate(w, challenge);
  const save = {
    ...company.save,
    ...(challenge.drake === 1 ? { dragon: 15, dragonHard: true } : {}),
    team:
      guards && attacker === 1
        ? gateTeam(company)
        : fieldTeam(company.save.team),
  };
  function startingHealth() {
    const ids = [...save.team, ...lineup];
    if (type === "gate") {
      // Against automatic militia, even Darius attacks from slots 0–3.
      if (w.road)
        return ids.map((id, i) => {
          if (i >= 4 && !guards) return 1;
          return w.sides[i < 4 ? ally : other(ally)].fieldHealth?.[id] ?? 1;
        });
      if (w.karth || w.cinder || w.winter)
        return ids.map((_, i) =>
          (i < 4 ? ally : other(ally)) === defender
            ? siegeHealth(w, defender) / 100
            : 1,
        );
    }
    if (type === "field" && fieldAttrition(w))
      return ids.map((id, i) => w.sides[i < 4 ? 0 : 1].fieldHealth?.[id] ?? 1);
    const breach = challenge.breach;
    if (type === "last" && breach)
      return ids.map((id, slot) =>
        Math.floor(slot / 4) === attacker
          ? (breach.health[slot - 4 * attacker] ?? 1)
          : Math.min(
              siegeHealth(w, defender) / 100,
              w.sides[defender].fieldHealth?.[id] ?? 1,
            ),
      );
  }
  return {
    save,
    stage: 0,
    mode,
    road: challenge.drake === undefined ? approachRooms(mode) : undefined,
    field: {
      hunt:
        challenge.drake === undefined &&
        (mode !== "Campaign" ||
          (type === "neutral" && lineup.length === 1 && !!omenFor(lineup[0]))),
      skirmish: mode === "Campaign",
      // Direct challenges have no approach waves, even at a lair.
      vault: lineup.length === 1 && lineup[0] === 16,
      ...(challenge.drake !== undefined
        ? {
            drake: {
              name: wings[challenge.drake].name,
              black: challenge.drake === 1,
            },
          }
        : {}),
      initialHealth: startingHealth(),
      tactics: prepare(w, ally, at, save.team, below),
      siege: below ? undefined : siegePlan(w, challenge, ally),
      orders: [
        ...(below || challenge.replay
          ? armyOrders(w, ally, true)
          : fieldOrders(w, challenge, ally, duel)),
        ...(!below &&
        !challenge.replay &&
        (duel || attacker === 0 || type === "gate")
          ? commandOrders(w, ally === 0)
          : []),
        ...oathOrders(company, save.team, true),
        ...(duel ? oathOrders(w.sides[1], lineup, false) : []),
        ...seasonOrders(w, ally, duel ? 1 : undefined),
        ...crisisOrders(w, ally, true),
        ...(duel ? crisisOrders(w, 1, false) : []),
        ...(type === "field" ? rematchOrders(w, save.team[0], lineup[0]) : []),
        ...(challenge.replay ? [] : foreignAid(w, ally, at, true)),
        ...(duel ? foreignAid(w, 1, at, false) : []),
        ...(type === "field"
          ? ([0, 1] as const).flatMap((s) =>
              w.renown?.[s].clans?.includes(2)
                ? [
                    {
                      label: "Obsidian Court",
                      friendly: s === 0,
                      effects: ["shield" as const],
                      turns: 2,
                    },
                  ]
                : [],
            )
          : []),
        ...careerOrders(company, save.team, true),
        ...(duel ? careerOrders(w.sides[1], lineup, false) : []),
      ],
      foes: lineup,
      lv:
        challenge.drake !== undefined
          ? huntLevel(w, challenge.drake)
          : challenge.bell
            ? bellLevel(w)
            : below
              ? w.karth
                ? railLevel(w, challenge.underground!)
                : guardLevel(w, challenge.underground!)
              : difficulty(w, at),
      boss:
        challenge.drake !== undefined ||
        type === "gate" ||
        !!challenge.bell ||
        !!bannerBattle(w, challenge),
      defending: duel && attacker === 1,
      rival: duel ? { ...w.sides[1].save, team: lineup } : undefined,
      bonus: (id, friendly) => {
        const s = friendly ? ally : duel ? 1 : defender;
        const walls =
          !below && at === home[s]
            ? wallBonus(w.sides[s]) + (w.renown?.[s].works.includes(3) ? 10 : 0)
            : 0;
        return companyBonus(
          w,
          s,
          id,
          friendly ? save.team : duel ? lineup : undefined,
          walls,
          s === defender ? relief : undefined,
        );
      },
    },
  };
}
function claim(w: World, s: Side, i: number, cleared = false) {
  const v = siteAt(w, i)!,
    p = w.sides[s];
  discover(w, s, i);
  if (p.contract?.stage === "map" && p.contract.target === i) {
    credit(w, s, "quest", "moon", "Recovered the Moonshard");
    p.contract.stage = "done";
    findRelic(p, 3);
    note(w, leader(w, s) + " unearthed the Moonshard.");
    if (!s && !cleared)
      (w.opened ??= []).push({
        id: i,
        prize: "Moonshard · Equip in Knights → Legacy",
      });
  }
  if (production[v.kind] && v.owner !== s) {
    if (readSociety(w, s).house === "hobgoblin") society(w, s).charge += 3;
    credit(w, s, "estate", i, sites[v.kind] + " · " + v.name);
    if (v.owner !== null && readSociety(w, s).house === "goblin") {
      const treasury = w.sides[v.owner].save;
      const stolen = Math.min(140, treasury.gold);
      p.save.gold += stolen;
      treasury.gold -= stolen;
      note(w, "Raid at " + v.name + " · " + stolen + " gold taken.");
    }
    // Overnight salvage after fighting over a developed holding is visual.
    // Income still follows the road network from the moment of capture.
    if (cleared && v.owner !== null) v.repairsUntil = w.day + 2;
    delete v.trap;
    takeEstate(v, s, w.day);
    contestWonder(w);
    winterCamp(w, i);
    protection(w);
    reconcile(w, (t) => note(w, t));
    delete v.fortified;
    note(
      w,
      leader(w, s) +
        " took " +
        (w.marches?.sites.includes(i) ? "Frontier keep" : sites[v.kind]) +
        " · " +
        v.name +
        ".",
    );
  }
  if (
    (cleared || !weekly.includes(v.kind)) &&
    v.kind === campaign[w.chapter].aim &&
    !p.seals.includes(i)
  ) {
    p.seals.push(i);
    if (p.seals.length >= campaign[w.chapter].target)
      credit(w, s, "quest", "seals", "Secured the realm’s seals");
  }
  if (
    s === 0 &&
    w.hall?.rescueAt === i &&
    !w.hall.freed &&
    w.hall.rescued === undefined
  ) {
    if (holdingPrisoners(w, i)) {
      p.save.shards += 180;
      p.save.ore = (p.save.ore ?? 0) + 12;
      note(w, "The paymaster surrendered 180 gems and 12 ore.");
    }
    w.hall.freed = true;
    note(w, "The captives are safe. Choose an Epic knight at the tavern.");
  }
  roadArrival(w, s, i);
  if (!s && w.oak && i === w.opening?.mill) oakArrival(w);
  if (!s && w.bells) shelter(w, i);
  if (!s) carterTip(w, i, (t) => note(w, t));
  if (cleared && weekly.includes(v.kind) && v.next <= w.day) v.next = w.day + 7;
  if (!s && w.milestone) searchRoad(w, i);
  if (cleared && v.kind === "P") {
    v.next = w.day;
    note(w, v.name + " stands open to both armies.");
  }
  if (cleared && i >= w.map.length) (w.clearedSites ??= {})[i] = v.next;
  w.patrols = w.patrols.filter((j) => j !== i);
  explore(w, s);
}
function collect(w: World, s: Side, id: number) {
  if (!boardFor(w).finds.has(id) || w.taken?.includes(id)) return;
  const item = (["coffer", "timber", "crystal", "supplies"] as const)[
    Math.floor(Math.random() * 4)
  ];
  (w.taken ??= []).push(id);
  const p = w.sides[s];
  if (item === "coffer") p.save.gold += 120;
  if (item === "crystal") p.save.shards += 50;
  if (item === "timber") p.wood += 4;
  if (item === "supplies") p.save.ore = (p.save.ore ?? 0) + 6;
  note(
    w,
    leader(w, s) +
      (s ? " recovered supplies." : " opened a chest · " + bounty[item] + "."),
  );
  const recipe = learnPattern(p.save, "wind");
  if (recipe && !s)
    note(w, "Learned " + patterns[recipe].name + " · Forge → Runes.");
  if (!s) (w.opened ??= []).push({ id, prize: bounty[item] });
}
export function emerge(w: World, retreat = false) {
  const p = w.sides[0],
    d = w.depths,
    a = d?.party;
  if (!a || w.pending || w.winner !== undefined || activeId(p) !== a.id)
    return false;
  const exit = retreat ? a.entry : passages(w)[a.node].surface;
  if (
    exit === undefined ||
    barred(w, 0, exit) ||
    protectedSite(w, 0, exit) ||
    (exit !== a.entry && p.companies?.some((c) => c.position === exit))
  )
    return false;
  delete d.party;
  if (exit === a.entry) return true;
  const encounter = encounterAt(w, 0, exit);
  if (encounter || companyAt(w.sides[1], exit)) {
    const enemy = companyAt(w.sides[1], exit);
    if (enemy) {
      selectArmy(w, 1, enemy.id);
      revealArmy(w.sides[1]);
    }
    p.moves = 0;
    w.pending = {
      attacker: 0,
      at: exit,
      type: enemy ? "field" : (encounter ?? "neutral"),
      ...(encounter === "border" ? { foreign: flag(w, exit) } : {}),
    };
  } else {
    p.position = exit;
    claim(w, 0, exit);
  }
  return true;
}
function engageGuard(
  w: World,
  nav: ReturnType<typeof navigation>,
  from: number,
  trace?: number[],
) {
  const a = roadGuard(w, 1, from, nav.roads, nav.areas);
  if (
    !a ||
    barred(w, 1, a.position) ||
    encounterAt(w, 1, a.position) !== "field"
  )
    return false;
  const enemy = w.sides[1];
  if (enemy.position !== from) trace?.push(from);
  trace?.push(a.position);
  enemy.moves = 0;
  delete enemy.destination;
  revealArmy(enemy);
  selectArmy(w, 0, a.id);
  w.pending = { attacker: 1, at: a.position, type: "field" };
  note(
    w,
    "Your company intercepted " +
      leader(w, 1) +
      " at " +
      locationName(w, a.position) +
      ".",
  );
  return true;
}
// A route through previously explored country may cross an army that is
// outside today's line of sight. Pause on the first legal tile in sight,
// before committing the player (or a rival company) to a field battle.
export function march(
  w: World,
  s: Side,
  to: number,
  trace?: number[],
  onContact?: (at: number) => void,
) {
  if (w.depths?.party) return false;
  if (w.pending || w.winner !== undefined) return false;
  const p = w.sides[s],
    nav = navigation(w, s),
    route = nav.plan(to);
  if (
    !route?.steps.length ||
    route.days > 0 ||
    route.steps.some((i) => protectedSite(w, s, i))
  )
    return false;
  scoutRoads(w);
  revealArmy(p);
  if (s === 1 && engageGuard(w, nav, p.position, trace)) return true;
  const budget = left(p);
  const ahead =
    w.grand || classicWar(w)
      ? route.steps.find(
          (id) =>
            companyAt(w.sides[other(s)], id) &&
            !observed(w, s, id) &&
            encounterAt(w, s, id) === "field",
        )
      : undefined;
  p.moves = (budget - route.spent) / stride;
  let walked = 0;
  for (const i of route.steps) {
    const defender = other(s),
      enemy = w.sides[defender],
      encounter = encounterAt(w, s, i);
    if (s === 1 && !encounter && engageGuard(w, nav, i, trace)) break;
    const convoy = hostile(w, 0, 1) ? cargoAt(w, defender, i) : undefined;
    const ambush =
      encounter || !hostile(w, 0, 1) ? undefined : trap(w, defender, i);
    const guard =
      convoy && !encounter && !ambush ? escort(w, convoy) : undefined;
    const type = ambush || guard ? "field" : encounter;
    trace?.push(i);
    if (type) {
      p.moves = 0;
      if (type === "field") {
        const defending = ambush ?? guard ?? companyAt(enemy, i)!;
        selectArmy(w, defender, defending.id);
        revealArmy(enemy);
      }
      w.pending = {
        attacker: s,
        at: i,
        type,
        ...(type === "border" ? { foreign: flag(w, i) } : {}),
        ...(ambush ? { ambush: true } : {}),
        ...(guard ? { escort: true } : {}),
      };
      break;
    }
    if (convoy) {
      note(w, payCargo(w, convoy, s)!);
      if (!s)
        (w.opened ??= []).push({
          id: i,
          prize: "Caravan · " + cargo.gold + " gold · " + cargo.ore + " ore",
        });
    }
    p.position = i;
    if (w.grand && i >= w.map.length) scoutRoads(w);
    if (i < w.map.length || boardFor(w).extras.has(i)) claim(w, s, i);
    else if (!nav.areas.has(nav.board.region[nav.board.at(i)]))
      collect(w, s, i);
    if (ahead !== undefined && observed(w, s, ahead) && nav.plan(i)) {
      p.moves = (budget - nav.dist[nav.board.at(i)]) / stride;
      explore(w, s);
      if (s === 0)
        note(
          w,
          "Scouts halted the march. An enemy company is ahead at " +
            locationName(w, ahead) +
            ".",
        );
      onContact?.(ahead);
      break;
    }
    if (i === to || (i >= w.map.length && ++walked % 4 === 0)) explore(w, s);
  }
  return true;
}

export function battleTitle(w: World, q: Challenge) {
  if (q.crisis)
    return crises[activeCrisis(w)!.kind].title + " · " + w.map[q.at].name;
  if (q.trial) return opposition(w, q.attacker, q.trial).title;
  const v = siteAt(w, q.at)!;
  if (q.drake !== undefined) return wings[q.drake].name + " · " + v.name;
  if (q.bell) return "The buried bell · " + v.name;
  if (q.type === "neutral" && w.bells?.risen.includes(q.at))
    return "The risen · " + v.name;
  if (q.replay) return "Gear hunt · " + v.name;
  if (q.type === "border")
    return (
      nameOf(w, q.foreign ?? flag(w, q.at)!) + " · " + locationName(w, q.at)
    );
  if (q.underground !== undefined)
    return (
      (w.karth ? "Deep rails · " : "Underkeep · ") +
      passages(w)[q.underground].name
    );
  const boss = hunting(w, q);
  if (boss !== undefined) return "Hunt · " + names[boss] + " · " + v.name;
  const banner = bannerBattle(w, q);
  if (banner)
    return banners[banner.banner][1] + " · " + names[banners[banner.banner][0]];
  if (q.ambush) return "Forest ambush · " + locationName(w, q.at);
  if (q.escort) return "Caravan defense · " + locationName(w, q.at);
  if (q.type === "last") return "Last stand · " + v.name;
  if (defendingGate(w, q))
    return (
      (q.attacker ? "Garrison defense · " : "Break the garrison · ") + v.name
    );
  if (q.type === "gate") return "Siege of " + v.name;
  if (q.type === "field")
    return (
      (q.attacker ? "Hold the line" : "Intercept") +
      " · " +
      locationName(w, q.at)
    );
  return sites[v.kind] + " · " + v.name;
}
export type Spoils = {
  recipe?: Pattern;
  skillGem?: string;
  awakened?: string[];
  honour?: string;
  outgrown?: boolean;
  relic?: number;
  gold: number;
  xp: number;
  gems: number;
  ore: number;
  item?: string;
  hoard?: string;
  jewel?: string;
  captured?: string[];
  routed?: { at: number; lost: number; fitted: number; regroup?: boolean };
};
export function rewards(w: World, q: Challenge, victor?: Side): Spoils {
  if (q.underground !== undefined && expanded(w)) {
    const level = guardLevel(w, q.underground);
    return { gold: 70 + 12 * level, gems: 30, xp: 85 + 4 * level, ore: 4 };
  }
  if (q.replay)
    return {
      gold: 0,
      gems: 0,
      xp: 10,
      ore: siteAt(w, q.at)?.kind === "F" ? 14 : 4,
    };
  if (q.drake !== undefined) return { gold: 500, gems: 200, ore: 14, xp: 225 };
  if (q.type === "border") return { gold: 180, gems: 65, ore: 6, xp: 135 };
  const v = siteAt(w, q.at)!,
    duel = rivalFight(w, q);
  const repeat =
    (w.grand || !!w.renown) &&
    q.type === "neutral" &&
    q.underground === undefined &&
    hunting(w, q) === undefined &&
    ["H", "B", "R"].includes(v.kind) &&
    w.sides[q.attacker].firstClears?.includes(q.at);
  let xp = repeat ? 30 : duel ? 150 : v.kind === "H" ? 160 : 85 + v.level * 4;
  let outgrown = false;
  if (w.grand && q.type === "field") {
    const winner = victor ?? q.attacker;
    const loser = w.sides[other(winner)];
    // Before committing, the targeted army may not be the active one.
    xp = fieldXp(
      w.sides[winner],
      loser,
      victor === undefined ? companyAt(loser, q.at)?.team : undefined,
    );
    outgrown = xp < 150;
  }
  if (
    fieldAttrition(w) &&
    q.type === "neutral" &&
    !repeat &&
    q.underground === undefined &&
    !["D", "F", "T"].includes(v.kind) &&
    hunting(w, q) === undefined
  ) {
    // Veterans learn less from a patrol they vastly outlevel. A green company
    // can still train there at full value; use the median to resist one outlier.
    const save = w.sides[q.attacker].save;
    const levels = save.team
      .map((id) => knightLevel(save, id))
      .sort((a, b) => a - b);
    const gap = Math.floor((levels[1] + levels[2]) / 2) - difficulty(w, q.at);
    if (gap > 2) {
      xp = Math.max(35, Math.round(xp * Math.max(0.25, 1 - (gap - 2) * 0.15)));
      outgrown = true;
    }
  }
  return {
    gold:
      (hunting(w, q) !== undefined ? 440 : duel ? 220 : 70 + v.level * 12) +
      (w.portents?.index === 2 ? 100 : 0),
    xp:
      (w.renown ? Math.round(xp * 0.51) : xp) +
      (w.portents?.index === 6 ? 60 : 0),
    ...(outgrown ? { outgrown } : {}),
    gems: duel ? 80 : v.kind === "T" ? 180 : v.kind === "R" ? 90 : 30,
    ore: (!duel && v.kind === "F" ? 14 : 4) + (w.portents?.index === 2 ? 6 : 0),
  };
}
function grantDrop(
  w: World,
  p: Lord,
  at: number,
  reward: Spoils,
  first: boolean,
  underground?: number,
  siteVictory = false,
  commission?: Commission,
) {
  if (underground !== undefined && expanded(w)) {
    const item = drop(Math.min(14, guardLevel(w, underground)), false);
    reward.recipe = learnAtRuins(p.save);
    inscribe(item, "", passages(w)[underground].name, first);
    p.save.gear.unshift(item);
    reward.item = item.id;
    return;
  }
  const v = siteAt(w, at),
    save = p.save;
  const item = drop(
    Math.min(14, (v?.level ?? week(w)) + (v?.kind === "D" ? 4 : 0)),
    v?.kind === "D" || v?.kind === "F",
    commission?.kind === "weapon" ? weaponFor(commission.knight) : undefined,
  );
  if (v?.kind === "F") {
    const pool = spoils[hallIndex(w.chapter, at, v)];
    item.set = pool[Math.floor(Math.random() * pool.length)];
  }
  if (commission?.kind === "weapon")
    stamp(item, commission.mark, locationName(w, at));
  else inscribe(item, v?.kind ?? "", locationName(w, at), first);
  if (siteVictory && (v?.kind === "D" || v?.kind === "F")) {
    reward.recipe = learnPattern(
      save,
      v.kind === "D" ? "ember" : hallPattern[hallIndex(w.chapter, at, v)],
    );
    rollAncient(item, true);
    reward.hoard = awardHoard(
      save,
      true,
      Math.random,
      v.kind === "D" ? -1 : hallIndex(w.chapter, at, v),
    );
    reward.jewel = awardJewel(save, 4, reward.hoard);
    if (commission?.kind === "jewel" && reward.jewel)
      perfectCuts(save.gear.find((g) => g.id === reward.jewel)!);
    reward.skillGem = bossGem(
      save,
      v.kind === "D" ? -1 : hallIndex(w.chapter, at, v),
    );
  }
  save.gear.unshift(item);
  reward.item = item.id;
}

// The keep funds a single daily pool, shared by every company. Charge on
// entry so loading a pending battle can neither refund nor double-charge it.
export function attackPoints(w: World, s: Side = 0) {
  const lord = w.sides[s];
  return Math.max(
    0,
    keepTier(lord) - (lord.attacks?.day === w.day ? lord.attacks.used : 0),
  );
}
export function gearSites(w: World, s: Side = 0) {
  return (w.sides[s].firstClears ?? []).filter((at) => {
    const v = siteAt(w, at);
    return v?.kind === "D" || v?.kind === "F";
  });
}
export function validHuntOrder(
  w: World,
  at: number,
  s: Side,
  order: Commission,
) {
  const v = siteAt(w, at);
  return (
    (s === 0 || s === 1) &&
    !!v &&
    (v.kind === "F" || v.kind === "D") &&
    validCommission(
      w.sides[s].save,
      v.kind === "D" ? -1 : hallIndex(w.chapter, at, v),
      order,
    )
  );
}
export function replaySite(
  w: World,
  at: number,
  s: Side = 0,
  commission?: Commission,
) {
  const cost = commission === undefined ? 1 : 2;
  if (
    w.winner !== undefined ||
    w.pending ||
    w.depths?.party ||
    attackPoints(w, s) < cost ||
    (commission !== undefined && !validHuntOrder(w, at, s, commission)) ||
    !gearSites(w, s).includes(at)
  )
    return false;
  const p = w.sides[s];
  p.attacks = { day: w.day, used: keepTier(p) - attackPoints(w, s) + cost };
  w.pending = { attacker: s, at, type: "neutral", replay: true };
  if (commission) w.pending.commission = { ...commission };
  return true;
}
export function settle(w: World, fight: LiveBattle): Spoils | undefined {
  const q = w.pending;
  if (!q || fight.turn || w.winner !== undefined) return;
  const duel = rivalFight(w, q);
  const s = duel ? (fight.won ? 0 : 1) : q.attacker;
  const offset = duel && s === 1 ? 4 : 0;
  const reward = resolveBattle(w, fight, q);
  if (q.type === "field" && w.grand) {
    const teams = [fight.ids.slice(0, 4), fight.ids.slice(4, 8)];
    for (const side of [0, 1] as const) {
      const event = recordRematch(
        w,
        side,
        teams[side],
        teams[other(side)],
        side === s,
      );
      if (!event) continue;
      const b = w.sides[side].society!.bond!;
      const pair = names[b.knight] + " and " + names[b.witness],
        rival = names[b.rematch!.captain];
      if (event === "settled") {
        if (reward) reward.ore += rematchOre;
        note(
          w,
          pair + " defeated " + rival + " together. +" + rematchOre + " ore.",
        );
      } else note(w, pair + " have a score to settle with " + rival + ".");
    }
  }
  if (fight.won || duel) {
    const e = society(w, s);
    if (
      !q.replay &&
      !q.crisis &&
      !q.trial &&
      (q.type === "field" || q.type === "neutral")
    ) {
      const bond = earnBond(w, s, fight.ids.slice(offset, offset + 4));
      if (bond)
        note(w, leader(w, s) + " earned a hearing at the Hall of Vows.");
    }
    if (e.house === "goblin") e.charge += 3;
    if (e.house === "hobgoblin") e.charge += 2;
    if (e.house === "undead")
      e.charge += fight.frames
        .at(-1)!
        .hp.filter(
          (h, i) => !h && fight.ids[i] >= 0 && (offset ? i < 4 : i >= 4),
        ).length;
    const names = temperHeirlooms(
      w.sides[s].save,
      fight.ids.slice(offset, offset + 4),
    );
    if (names.length) {
      if (reward) reward.awakened = names;
      note(w, leader(w, s) + " awakened " + names.join(", ") + ".");
    }
  }
  return reward;
}
function resolveBattle(
  w: World,
  fight: LiveBattle,
  q: Challenge,
): Spoils | undefined {
  // Battle slots capture the real lineup, including a posted garrison. The
  // rival's autonomous hunts and militia fights also pass through settle.
  if (q.attacker === 0 || rivalFight(w, q))
    recordBattle(w, fight.ids, fight.won);
  if (q.crisis) return resolveCrisis(w, q.attacker, fight.won);
  if (q.trial) return settleTrial(w, q.attacker, q.trial, fight.won);
  if (q.type === "border") {
    const reward = resolveFrontier(w, q, fight, (t) => note(w, t));
    if (reward && !q.incoming) claim(w, q.attacker, q.at, true);
    return reward;
  }
  const { attacker, at, type } = q;
  if (q.replay) {
    // No travel, map claims, contracts, world bosses or siege credit.
    delete w.pending;
    const p = w.sides[attacker],
      hp = fight.frames.at(-1)!.hp;
    for (const [j, id] of p.save.team.entries())
      if (!hp[j] || !fight.won) injure(p, id, w.day, !fight.won, studied(p, 4));
    limitMarch(p);
    if (!fight.won) {
      note(
        w,
        leader(w, attacker) +
          " lost a gear hunt at " +
          locationName(w, at) +
          ".",
      );
      return;
    }
    const reward = rewards(w, q);
    p.save.ore = (p.save.ore ?? 0) + reward.ore;
    awardPartyXp(p.save, reward.xp);
    grantDrop(w, p, at, reward, false, undefined, true, q.commission);
    note(
      w,
      leader(w, attacker) + " recovered gear at " + locationName(w, at) + ".",
    );
    return reward;
  }
  if (q.drake !== undefined) {
    // A roaming hunt takes place on an already reached tile. Leave the site's own
    // guards, loot, respawn, caravans and weekly world boss alone.
    delete w.pending;
    const p = w.sides[0],
      hp = fight.frames.at(-1)!.hp;
    p.save.team.forEach((id, j) => {
      if (!fight.won || !hp[j]) injure(p, id, w.day, !fight.won, studied(p, 4));
    });
    limitMarch(p);
    if (!fight.won) {
      p.position = home[0];
      p.moves = 0;
      delete p.destination;
      note(w, wings[q.drake].name + " drove your company back to Emberfen.");
      return;
    }
    const trophy = slay(w, q.drake);
    p.wins++;
    const reward = rewards(w, q);
    p.save.gold += reward.gold;
    p.save.shards += reward.gems;
    p.save.ore = (p.save.ore ?? 0) + reward.ore;
    awardPartyXp(p.save, reward.xp);
    reward.item = trophy;
    return reward;
  }
  const secret =
    hunting(w, q) === undefined && !holdingPrisoners(w, at)
      ? bannerBattle(w, q)
      : undefined;
  const duel = rivalFight(w, q);
  spendFavour(w, q);
  const guards = defendingGate(w, q)
    ? w.sides[other(attacker)].garrison
    : undefined;
  if (type === "gate" && w.road?.mantlets) delete w.road.mantlets[attacker];
  const attackingWin = duel ? fight.won === (attacker === 0) : fight.won;
  const victor = attackingWin ? attacker : other(attacker);
  const loser = other(victor);
  const routed = w.sides[loser];
  const previous = lastRout(routed);
  const regroup =
    type === "field" && w.grand && previous && w.day - previous.day < 7;
  if (type === "field")
    for (const lord of w.sides.slice(0, 2)) {
      if (lord.retreats) delete lord.retreats[activeId(lord)];
      if (lord.fieldLosses) delete lord.fieldLosses[activeId(lord)];
    }
  const v = siteAt(w, at)!;
  const reinforcements =
    q.underground === undefined ? support(w, victor, at) : [];
  const chart = w.sides[victor].contract;
  const digging = chart?.stage === "map" && chart.target === at;
  const hp = fight.frames.at(-1)!.hp;
  if (w.bells)
    settleBells(
      w,
      q,
      attackingWin,
      hp.some((h, i) => h === 0 && fight.ids[i] >= 0),
    );
  if ((type === "field" || type === "last") && fieldAttrition(w)) {
    // Winning a skirmish does not refresh the company before a follow-up
    // attack. Track actual participants, never the transient battle slots.
    const holding = (w.sides[victor].fieldHealth ??= {});
    w.sides[victor].save.team.forEach((id, i) => {
      const slot = i + 4 * victor;
      holding[id] = Math.min(
        1,
        Math.max(0.25, hp[slot] / fight.units[slot].hp),
      );
    });
    const fallen = w.sides[loser];
    if (fallen.fieldHealth)
      for (const id of fallen.save.team) delete fallen.fieldHealth[id];
  }
  if (q.underground !== undefined) clearChamber(w, q.underground, attackingWin);
  else if (v?.trap && v.owner !== attacker) delete v.trap;
  delete w.pending;
  for (const s of [0, 1] as const) {
    if (!duel && s !== attacker) continue;
    const p = w.sides[s];
    (s !== attacker && guards ? guards : p.save.team).forEach((id, j) => {
      if (s === loser || !hp[j + (duel && s === 1 ? 4 : 0)])
        injure(p, id, w.day, s === loser, studied(p, 4));
    });
  }
  if (!attackingWin || type === "field") {
    w.sides[loser].position =
      type === "field" && !regroup ? refuge(w, loser, at) : home[loser];
    w.sides[loser].moves = 0;
    delete w.sides[loser].destination;
    note(
      w,
      leader(w, loser) +
        (regroup
          ? " lost twice in seven days and regrouped at "
          : " fell back to ") +
        w.map[w.sides[loser].position].name +
        ".",
    );
  }
  if (!attackingWin && (type === "gate" || type === "last")) {
    note(w, v.name + " · " + repairCapital(w, other(attacker)));
    crackKeep(w, other(attacker));
    if (w.road) {
      const repulses = (w.road.repulses ??= [0, 0]);
      const d = other(attacker);
      // A gate defeat ends the attack. A victory at the gate still has
      // the keep to resolve, so count a failed expedition exactly once.
      if (repulses[d] === 0)
        note(
          w,
          v.name + " repelled the first assault. Its storm beacons are spent.",
        );
      else if (repulses[d] === 1)
        note(
          w,
          "Twice repelled at " +
            v.name +
            ". A siege camp now lets sappers strike its gate and keep.",
        );
      repulses[d] = Math.min(2, repulses[d] + 1);
    }
    if (attacker === 1 && repelSiege(w))
      note(
        w,
        "Twice repelled at " +
          v.name +
          ". The rival turns to the frontier keeps through day " +
          w.marches!.campaignUntil +
          ".",
      );
  }
  if (!attackingWin && !duel) {
    if (v?.fortified) note(w, "The defenders held " + v.name + ".");
    return;
  }
  const surrendered = type === "field" && endFieldWar(w, victor, at);
  const caravan =
    q.underground === undefined ? cargoAt(w, loser, at) : undefined;
  if (caravan) note(w, payCargo(w, caravan, victor)!);
  const p = w.sides[victor];
  if (q.underground !== undefined) {
    note(
      w,
      "The passage through " + passages(w)[q.underground].name + " is open.",
    );
  } else if (type === "last" && attackingWin) {
    w.winner = victor;
    if (w.road) w.road.ending = "Conquest";
    if (w.cinder && victor === 0) w.cinder.ending = "Ashes";
    if (w.karth && victor === 0) w.karth.ending = "Breach";
    if (w.emerald && victor === 0) w.emerald.ending = "Conquest";
    if (w.winter && victor === 0) w.winter.ending = "Thaw";
    v.owner = victor;
    p.position = at;
    note(w, leader(w, victor) + " won the war for " + v.name + ".");
  } else if (guards && !attackingWin) {
    note(w, "The garrison held " + v.name + ".");
  } else if (type === "gate") {
    note(
      w,
      leader(w, attacker) +
        " breached " +
        v.name +
        ". The defending army returns!",
    );
    selectArmy(w, other(attacker), 0);
    revealArmy(w.sides[other(attacker)]);
    w.pending = { attacker, at, type: "last" };
    if (fieldAttrition(w)) {
      // Against automatic militia the invaders always occupy the first four slots.
      const offset = duel ? attacker * 4 : 0;
      const camp = siegeCamp(w, attacker);
      const aid =
        w.karth || w.cinder
          ? 25
          : attacker === 0
            ? winterAid(w) || survivorAid(w)
            : 0;
      const health = hp
        .slice(offset, offset + 4)
        .map((current, i) =>
          Math.min(
            1,
            current / fight.units[offset + i].hp +
              (camp === undefined ? aid : campHealing) / 100,
          ),
        );
      w.pending.breach = { health, camp };
      note(
        w,
        (aid
          ? (w.cinder
              ? "Clan medics restore "
              : w.karth
                ? "Forge medics restore "
                : w.winter
                  ? "Firekeepers restore "
                  : "Survivors restore ") +
            aid +
            "% HP"
          : camp === undefined
            ? "No siege camp"
            : "Surgeons from " + w.map[camp].name) +
          " · " +
          health.filter(Boolean).length +
          " attackers enter the keep.",
      );
    }
    w.sides[other(attacker)].position = at;
    delete w.sides[other(attacker)].destination;
    if (attacker === 0) hireRelief(w, 1);
  } else {
    p.position = at;
    if (v) {
      // A defeated castle town has a broken gate even on the first siege.
      // Keep field victories separate from clearing neutral quest sites.
      if (
        attackingWin &&
        (type === "neutral" || type === "field") &&
        v.owner !== victor &&
        castleTown(w.chapter, at)
      )
        v.repairsUntil = w.day + 2;
      claim(w, victor, at, type === "neutral");
    } else {
      collect(w, victor, at);
      explore(w, victor);
    }
  }
  if (surrendered)
    note(
      w,
      "The relief army fell. The starving court has offered its surrender.",
    );
  const e = society(w, victor);
  const reward = rewards(w, q, victor);
  if (w.renown) {
    if (type === "neutral" && q.underground === undefined) {
      credit(w, victor, "neutral", at, "Cleared " + locationName(w, at));
      if (v?.kind === "D") {
        w.renown[victor].dragon = Math.max(1, w.renown[victor].dragon);
        credit(w, victor, "dragon", 1, "Defeated Ashwing");
      }
    }
    if (type === "field")
      credit(
        w,
        victor,
        "commander",
        activeId(w.sides[loser]),
        "Defeated a rival commander",
      );
  }
  if (
    (w.grand || w.renown || v?.kind === "F" || v?.kind === "D") &&
    q.type === "neutral" &&
    q.underground === undefined &&
    hunting(w, q) === undefined &&
    !p.firstClears?.includes(q.at)
  )
    (p.firstClears ??= []).push(q.at);
  const save = p.save;
  p.wins++;
  const participants = guards && victor !== attacker ? guards : save.team;
  reward.gold += shareVictory(p, participants);
  if (w.portents?.index === 5) e.loyalty = Math.min(100, e.loyalty + 5);
  const hunt = hunting(w, q);
  if (hunt !== undefined && w.portents) {
    delete w.portents.boss;
    w.portents.deadUntil = w.day + 7;
  }
  if (digging && p.contract?.stage === "done") reward.relic = 3;
  const relic =
    hunt !== undefined
      ? 4
      : castleTown(w.chapter, at)
        ? 1
        : type === "neutral" && v?.kind === "D"
          ? 0
          : type === "neutral" && v?.kind === "F"
            ? 2
            : undefined;
  if (relic !== undefined && findRelic(p, relic)) {
    reward.relic = relic;
    note(w, leader(w, victor) + " recovered " + legends[relic].name + ".");
  }
  save.gold += reward.gold;
  save.shards += reward.gems;
  save.ore = (save.ore ?? 0) + reward.ore;
  if (caravan) {
    reward.gold += cargo.gold;
    reward.ore += cargo.ore;
  }
  awardPartyXp(
    guards && victor !== attacker ? { ...save, team: guards } : save,
    reward.xp,
  );
  for (const army of reinforcements)
    awardPartyXp({ ...save, team: army.team }, Math.floor(reward.xp / 2));
  if (duel && (victor === 0 || ((w.grand || w.renown) && type === "field"))) {
    const rival = w.sides[loser].save;
    const taken = rival.gear.filter(
      (g) =>
        g.owner !== null &&
        (guards && attacker === 0 ? guards : rival.team).includes(g.owner),
    );
    const pieces = new Set(taken);
    rival.gear = rival.gear.filter((g) => !pieces.has(g));
    // A captured item no longer belongs to the defeated player's inventory.
    if (taken.length && rival.loadouts) {
      const lost = new Set(taken.map((g) => g.id));
      for (const kits of Object.values(rival.loadouts))
        for (const [name, ids] of Object.entries(kits)) {
          const kept = ids.filter((id) => !lost.has(id));
          if (kept.length) kits[name] = kept;
          else delete kits[name];
        }
    }
    if (victor === 0) reward.captured = taken.map((g) => g.id);
    save.gear.unshift(...taken.map((g) => ({ ...g, owner: null })));
    if (type === "field") rememberDuel(w, at, victor, taken);
    if (taken.length)
      note(
        w,
        leader(w, victor) +
          " captured " +
          taken.length +
          " equipped items from " +
          leader(w, loser) +
          ".",
      );
    // Only refit a company sent home. A breached gate still has a keep
    // battle ahead, and its garrison must not receive new gear mid-siege.
    const refitting =
      (w.grand || w.renown) &&
      w.winner === undefined &&
      (type === "field" ||
        (!attackingWin && (type === "gate" || type === "last")));
    const fitted = refitting
      ? refit(w, loser, new Set(taken.map((g) => g.owner!)))
      : 0;
    if (refitting && type === "field") {
      // The routed company has already moved. Its supporting companies
      // have stayed in place, so count them at the original battlefield.
      const offset = victor * 4;
      const total = (values: number[]) =>
        values.slice(offset, offset + 4).reduce((a, b) => a + b, 0);
      recordFieldPlan(w, victor, at);
      recordRetreat(
        w,
        loser,
        w.grand
          ? {
              allies: support(w, loser, at).length,
              remaining: Math.round(
                (100 * total(hp)) / total(fight.units.map((unit) => unit.hp)),
              ),
            }
          : undefined,
      );
      if (victor === 1)
        reward.routed = {
          at: w.sides[0].position,
          lost: taken.length,
          fitted,
          ...(regroup ? { regroup: true } : {}),
        };
      else {
        const report = parley(w);
        if (report) note(w, report);
      }
    }
  }
  if (
    type === "neutral" &&
    q.underground === undefined &&
    hunt === undefined &&
    v?.kind === "R"
  )
    reward.recipe = learnAtRuins(save);
  if (secret && attackingWin) {
    const item = trophy(secret, victor);
    save.gear.unshift(item);
    reward.item = item.id;
    reward.honour = "Lost banner · " + banners[secret.banner][1];
    credit(w, victor, "commander", "banner-" + at, "Claimed " + item.regalia);
  } else
    grantDrop(
      w,
      p,
      at,
      reward,
      p.wins === 1,
      q.underground,
      q.type === "neutral" && hunt === undefined,
    );
  if (q.underground === undefined)
    note(w, leader(w, victor) + " prevailed at " + locationName(w, at) + ".");
  return reward;
}

function* upkeep(w: World) {
  dusk(w);
  if (w.winner !== undefined) return;
  w.day++;
  for (const p of w.sides) recover(p, w.day);
  delete w.sides[0].fieldHealth;
  if (w.parley && w.day > w.parley.until) {
    note(w, names[w.parley.id] + " returned to the rival camp without terms.");
    delete w.parley;
  }
  winterDawn(w);
  roadDawn(w);
  oakDawn(w);
  snowDawn(w);
  toll(w);
  emeraldDawn(w);
  const ash = cinderDawn(w);
  if (ash) yield { side: 1, captain: 16, action: ash, ash: true };
  const traffic = railDawn(w);
  if (traffic)
    yield {
      side: 1,
      captain: campaignFor(w).enemy,
      action: traffic,
      rail: true,
    };
  if (w.winner !== undefined) {
    // A regional ending can resolve before this morning's construction.
    delete w.wonder;
    return;
  }
  crisisDawn(w);
  storyDawn(w, (t) => note(w, t));
  refreshHall(w);
  const monday = w.day % 7 === 1,
    c = campaign[w.chapter];
  for (const s of [0, 1] as const) {
    const p = w.sides[s],
      save = p.save;
    if (p.work?.district && p.work.ready <= w.day) {
      const e = society(w, s);
      e.district = p.work.district;
      note(
        w,
        leader(w, s) + " opened " + academies[e.house][e.district].name + ".",
      );
      delete p.work;
    } else if (p.work && p.work.ready <= w.day) {
      const id = p.work.id,
        { target, name } = project(p, id);
      if (id === keepId) p.castleTier = target;
      else if (!p.built.includes(id)) p.built.push(id);
      else (p.upgrades ??= {})[id] = target;
      note(w, leader(w, s) + " completed " + name + " · Tier " + target + ".");
      credit(
        w,
        s,
        id === keepId ? "keep" : "building",
        id + "-" + target,
        name + " · Tier " + target,
      );
      delete p.work;
    }
    courtDawn(w, s);
    updateBorders(w, s);
    const income = daily(w, s);
    civicDawn(w, s);
    envoyDawn(w, s);
    save.gold += income.gold;
    save.shards += income.gems;
    p.wood += income.wood;
    p.stone += income.stone;
    save.ore = (save.ore ?? 0) + income.ore;
    save.trainingXp = (save.trainingXp ?? 0) + income.xp;
    p.moves = moves(p);
    for (const army of p.companies ?? []) army.moves = moves(p, army.team);
    if (monday) {
      save.shards += yields.gems * buildingLevel(p, 1);
      if (c.yield === "gold") save.gold += 200;
      if (c.yield === "gems") save.shards += 100;
      if (c.yield === "wood") p.wood += 6;
      if (c.yield === "stone") p.stone += 6;
      if (c.yield === "ore") save.ore += 10;
    }
    explore(w, s);
  }
  if (monday) {
    note(
      w,
      "Week " +
        week(w) +
        " · " +
        c.event +
        " grants both realms extra " +
        c.yield +
        ". New patrols ride out.",
    );
    w.patrols = w.map.flatMap((v, i) =>
      v.kind === "B" && v.next <= w.day ? [i] : [],
    );
  }
  const occupied = (i: number) =>
    w.sides.some((p) => companyAt(p, i)) || w.map[i].owner !== null;
  w.patrols = [
    ...new Set(
      w.patrols.map((i) => {
        const choices = w.map[i].links.filter(
          (j) => !occupied(j) && !["D", "T", "F"].includes(w.map[j].kind),
        );
        return choices[(i + w.day) % choices.length] ?? i;
      }),
    ),
  ].filter((i) => !occupied(i));
  auguries(w, (t) => note(w, t));
  trade(
    w,
    (s, i) => threatened(w, i, s) || diverted(w, s, i),
    (text) => note(w, text),
  );
  wonderDawn(w);
  if (w.winner !== undefined) return;
  frontierDawn(w, (t) => note(w, t));
  if (w.winner !== undefined) return;
  mandateDawn(w, (t) => note(w, t));
  if (w.winner === undefined) successionDawn(w, (t) => note(w, t));
  if (monday && w.grand) writeDispatch(w, supplies(w, 0).isolated);
  if (w.winner === undefined) yield* courtSteps(w, (t) => note(w, t));
  scoutRoads(w);
  reconcile(w, (t) => note(w, t));
}

export const catchUp = welcomeRecruit;
// Experience benchmark only. Equipment, formations and abilities still decide the fight.
export function guardRating(w: World, s: Side, id: number) {
  return knightLevel(w.sides[s].save, id) - (wounded(w, s, id) ? 4 : 0);
}
export function matchesMilitia(w: World, s: Side, team: number[]) {
  return (
    team.length === 4 &&
    team.reduce((sum, id) => sum + guardRating(w, s, id), 0) >=
      4 * difficulty(w, home[s])
  );
}
export function govern(
  w: World,
  s: Side,
  keepLimit: 2 | 3 = 3,
  observeHunt?: (order: Commission | undefined, won: boolean) => void,
) {
  const p = w.sides[s],
    save = p.save;
  if (s === 1 && w.renown && w.grand) prepareRivalBuild(save);
  planRecovery(w, s);
  // Computer rulers spend the same attack points, only at proven sites.
  const level = save.team.reduce((n, id) => n + knightLevel(save, id), 0) / 4;
  const site = gearSites(w, s)
    .filter((at) => difficulty(w, at) <= level)
    .sort((a, b) => difficulty(w, b) - difficulty(w, a))[0];
  if (site !== undefined) {
    const v = siteAt(w, site)!;
    const hall = v.kind === "D" ? -1 : hallIndex(w.chapter, site, v);
    while (!save.team.some((id) => wounded(w, s, id))) {
      const order = planCommission(save, hall, attackPoints(w, s));
      if (!replaySite(w, site, s, order)) break;
      const raid = makeBattle(w, w.pending!);
      while (raid.turn) raid.advance();
      const prize = settle(w, raid);
      observeHunt?.(order, !!prize);
      if (!prize) break;
      if (order?.kind === "weapon") {
        const arm = save.gear.find((g) => g.id === prize.item);
        if (arm) equip(save, arm, order.knight);
      }
    }
  }
  if (w.road && cutRoads(w, s).length && !w.road.grain?.[s]) {
    const source = merchants(w, s)[0];
    if (source !== undefined) buyGrain(w, s, source);
  }
  commissionWonder(w, s);
  const surplus = governEconomy(w, s);
  const saving =
    wonderWar(w) && !w.wonder && keepTier(p) === 3 && !!p.society?.tradition;
  const called = councilCall(
    w,
    s,
    saving
      ? Math.min(surplus, p.society!.charge - wonderTribute.charge)
      : surplus,
  );
  aiContract(w, s);
  p.engine =
    hasBranch(w.sides[other(s)], "Bastion") ||
    (w.road && cutRoads(w, other(s)).length < 2)
      ? "Ram"
      : "Catapult";
  for (const c of charters)
    if (!p.branches?.[c.id])
      specializeTown(w, s, c.id, c.paths[(w.chapter + c.id) % 2][0]);
  // Build the first hall while an order recruit can still earn a vow.
  // Keep the existing priority for upgrades and Classic campaigns.
  const order =
    w.grand && !p.built.includes(1)
      ? [0, 2, 1, 8, 4, 3, 6, 7, 5]
      : [0, 2, 8, 4, 3, 6, 1, 7, 5];
  // Finish the core economy first. A ruler under pressure favors battlefield support.
  if (
    p.society?.tradition &&
    !p.society.district &&
    !p.work &&
    save.gold >= 700 &&
    p.wood >= 8 &&
    p.stone >= 8 &&
    !project(p, keepId).available
  ) {
    const threat = w.sides[other(s)].wins > p.wins + 1;
    const source = academies[p.society.house].civic.site;
    const productive = w.map.some((v) => v.owner === s && v.kind === source);
    commissionDistrict(
      w,
      s,
      threat ? "martial" : productive ? "civic" : p.society.tradition.path,
    );
  }
  const nextBuild = (w.grand ? [keepId, ...order] : [...order, keepId]).find(
    (i) => (i !== keepId || keepTier(p) < keepLimit) && project(p, i).available,
  );
  if (nextBuild !== undefined) {
    // When construction would stall, price the entire shortfall before buying.
    if ((w.grand || w.renown) && !p.work) {
      const q = project(p, nextBuild);
      const goods = ["wood", "stone"] as const;
      const orders = goods.flatMap((g) =>
        Array.from(
          { length: Math.max(0, Math.ceil((q[g] - p[g]) / 3)) },
          () => g,
        ),
      );
      if (
        save.gold >=
        q.gold + orders.reduce((sum, g) => sum + prices(w, s, g).buy, 0)
      )
        for (const g of orders) exchange(w, s, g, true);
    }
    build(w, s, nextBuild);
  }
  if (
    p.work &&
    (!weeklyLabor(w, s) ||
      p.work.ready - w.day >= 3 ||
      w.day % 7 === 0 ||
      p.work.id === 0 ||
      p.work.id === 5) &&
    save.gold >= laborCost(w, s) + 300
  )
    hireBuilders(w, s);
  if (p.society?.bond && !p.society.bond.choice)
    pledge(w, s, supplies(w, s).linked);
  const hired = s === 1 && rivalContracts(w);
  const draw = save.shards >= 100;
  if (draw) {
    const before = [...save.roster];
    summon(save, 1);
    catchUp(p, before, w, "summon");
  }
  if (draw || hired || called !== undefined) {
    // Keep a balanced party. A stronger recruit can replace a wounded or inexperienced peer.
    const score = (id: number) =>
      knightLevel(save, id) + ranks[id] * 1.4 - (wounded(w, s, id) ? 4 : 0);
    const pool = reserves(p);
    save.team = save.team.map((id) => {
      const best = pool
        .filter((j) => roles[j] === roles[id] && score(j) > score(id))
        .sort((a, b) => score(b) - score(a))[0];
      if (best === undefined) return id;
      pool.splice(pool.indexOf(best), 1);
      return best;
    });
  }
  const fresh = reserves(p).sort(
    (a, b) =>
      knightLevel(save, b) - knightLevel(save, a) || ranks[b] - ranks[a],
  );
  const seat = recruitingTowns(w, s)[0];
  if (
    seat !== undefined &&
    fresh.length >= 4 &&
    (seat === home[s] || save.gold >= commission + 300)
  )
    muster(w, s, fresh.slice(0, 4), undefined, seat);
  coachReserve(w, s);
  // A defeated watch or an old campaign may have left a token force on duty.
  if (
    s === 1 &&
    w.mandate &&
    p.garrison?.length &&
    !matchesMilitia(w, s, p.garrison)
  )
    delete p.garrison;
  // Protect the most exposed income and call reserves to a threatened gate.
  const enemies = armies(w.sides[other(s)]).filter(
    (a) => !hidden(w.sides[other(s)], a.id) && observed(w, s, a.position),
  );
  const b = boardFor(w);
  const danger = (id: number) =>
    Math.min(...enemies.map((a) => range(b.at(a.position), b.at(id), b.cols)));
  if (danger(home[s]) <= 20 && !p.garrison?.length && w.day > 7) {
    const guard = reserves(p);
    if (!fieldAttrition(w) && !classicWar(w)) p.garrison = guard.slice(0, 4);
    else {
      // A posted squad replaces the entire gate militia, even if only one knight is sent.
      const best = guard
        .sort((a, b) => guardRating(w, s, b) - guardRating(w, s, a))
        .slice(0, 4);
      if (
        classicWar(w) && !fieldAttrition(w)
          ? best.length === 4
          : matchesMilitia(w, s, best)
      )
        p.garrison = best;
    }
  }
  if (
    w.road &&
    ready(w, s) &&
    armies(p).some((a) => within(w, a.position, home[other(s)], 36))
  )
    prepareCover(w, s);
  const outpost = cutRoads(w, other(s))[0];
  if (outpost !== undefined && siegeCamp(w, s) === undefined)
    fortify(w, s, outpost);
  const exposed = w.map
    .flatMap((v, i) =>
      v.owner === s && production[v.kind] && !v.fortified ? [i] : [],
    )
    .sort((a, b) => danger(a) - danger(b));
  if (
    exposed.length &&
    danger(exposed[0]) < 24 &&
    p.stone >= 9 &&
    p.wood >= 9 &&
    p.save.gold >= 500
  )
    fortify(w, s, exposed[0]);
  const duty = assigned(p);
  const issue = armyStores(save, duty);
  const house = readSociety(w, s).house;
  for (const id of duty) {
    train(save, id);
    issue(id, house);
    if (w.day > 5 || w.veteran) learn(save, id, 0);
  }
  trainRival(p);
  command(w, s);
  limitMarch(p);
  // A captured seal must not block upgrades to the rest of the company.
  const piece = save.gear
    .filter((g) => g.owner !== null && !g.corruption && g.plus < 16)
    .sort((a, b) => a.plus - b.plus)[0];
  const reserve =
    w.grand && nextBuild !== undefined ? project(p, nextBuild).gold + 400 : 750;
  if (s === 1) carveForRival(save, duty, reserve);
  if (piece && save.gold > reserve) enhance(save, piece);
}
export function avoidClash(w: World, s: Side, at: number) {
  const report = scoutClash(w, s, at);
  if (!report?.exposed) return false;
  if (
    s === 1 &&
    activeId(w.sides[1]) === 0 &&
    (breakout(w) ?? Infinity) <= w.day &&
    w.road?.supply[1].includes(at)
  )
    return false;
  // A last attempt to interrupt a coronation is worth risking the company.
  const road = w.road;
  return !(
    road?.ceremony?.side === other(s) &&
    road.ceremony.dawn === w.day + 1 &&
    road.pledges[other(s)].includes(at)
  );
}
// Advance toward public objectives by distance gained from this camp.
// Absolute map coordinates used to reward revisiting the same western outpost.
function rivalAdvance(w: World, board: ReturnType<typeof land>) {
  const c = w.road;
  if (w.cinder) {
    const p = w.sides[1];
    // Resist the chorus first. Otherwise take the missing dragon lairs before marching west.
    const goals = w.cinder.rally
      ? [belfry]
      : ready(w, 1)
        ? [home[0]]
        : p.seals.length < 2 && p.wins >= 12
          ? w.map.flatMap((v, i) =>
              v.kind === "D" && !p.seals.includes(i) && v.next <= w.day
                ? [i]
                : [],
            )
          : [];
    if (goals.length) {
      const distance = (i: number) =>
        Math.min(
          ...goals.map((id) => range(board.at(i), board.at(id), board.cols)),
        );
      const start = distance(p.position);
      return (at: number) =>
        Math.max(
          -55,
          Math.min(70, (start - distance(at)) * (w.cinder!.rally ? 4 : 1.75)),
        );
    }
  }
  if (w.mandate) {
    const targets = canRatify(w)
      ? w.mandate.sites.filter(
          (id) => supportsAccord(w, id) && !protectedSite(w, 1, id),
        )
      : ready(w, 1)
        ? [home[0]]
        : [];
    const distance = (i: number) =>
      Math.min(
        ...targets.map((id) => range(board.at(i), board.at(id), board.cols)),
      );
    if (!targets.length) return () => 0;
    const before = distance(w.sides[1].position);
    return (at: number) =>
      Math.min(90, Math.max(-80, (before - distance(at)) * 3));
  }
  if (!c)
    return (at: number) =>
      ready(w, 1) ? (board.cols - 5 - (board.at(at) % board.cols)) * 0.7 : 0;
  const contested = c.ceremony?.side === 0;
  const aims = contested
    ? c.pledges[0]
    : c.intention === "Coronation"
      ? c.seats.filter((id) => w.map[id].owner !== 1 && !refusesVote(w, 1, id))
      : c.intention === "Surrender"
        ? c.supply[0].filter((id) => w.map[id].owner !== 1)
        : [];
  const goals = aims.length ? aims : [home[0]];
  const distance = (at: number) =>
    Math.min(
      ...goals.map((id) => range(board.at(at), board.at(id), board.cols)),
    );
  const from = distance(w.sides[1].position);
  // Establish a foothold before committing to a distant objective.
  const urgency = contested ? 4 : w.sides[1].wins < 3 ? 0.35 : 1.15;
  return (at: number) =>
    Math.max(-35, Math.min(50, (from - distance(at)) * urgency));
}
// A rival needs to scout beyond the edge of its current territory to
// find a specific venue or a western foothold. March to a real reachable
// intermediate stop, with the same guards, visibility and pacts as the player.
function expeditionGoal(w: World, nav: ReturnType<typeof navigation>) {
  const r = w.renown?.[1];
  if (!r || activeId(w.sides[1]) !== 0 || w.day < 4) return;
  const targets: number[] = [];
  if (r.opened.length < 3) {
    if (r.floor < 10) targets.push(0);
    if (r.best > 75) targets.push(1);
    if (!r.chapters.includes(12)) targets.push(2, 3);
  }
  const sites = targets
    .filter((i) => !r.discovered.includes(i))
    .map((i) => landmarks(1)[i]);
  if (r.opened.length === 3)
    for (const i of [7, 8, 2, 3, 4, 5, 6])
      if (!r.discovered.includes(i)) sites.push(landmarks(1)[i]);
  if (r.opened.length === 5 && !palaceAccess(w, 1))
    sites.push(exiles[1].seat, exiles[0].seat);
  for (const id of sites) {
    if (barred(w, 1, id) || protectedSite(w, 1, id)) continue;
    if (nav.plan(id)?.steps.length) return id;
    const next = approach(w, nav, id, 1);
    if (next && next.kind !== "border" && nav.plan(next.at)?.steps.length)
      return next.at;
  }
}
function wonderRelief(w: World, nav: ReturnType<typeof navigation>) {
  const a = w.wonder;
  if (!w.grand || a?.side !== 1 || nav.supply.linked.has(a.at)) return;
  return worksObstacle(w, 1, a.at, nav.supply, new Set(nav.sites.keys()))?.at;
}
function rivalTarget(w: World, nav: ReturnType<typeof navigation>) {
  const p = w.sides[1];
  const pathsTo = paths(w, 1, nav);
  const reachRisk = scoutReach(w, 1, nav);
  const challenge = intercept(w, 1, nav);
  const advance = rivalAdvance(w, nav.board);
  const classic = classicWar(w);
  const pressing =
    (classic || (!!w.renown && !w.grand)) &&
    activeId(p) === 0 &&
    ready(w, 1) &&
    hostile(w, 1, 0);
  // A garrison on an isolated wonder cannot finish construction. Dispatch
  // a relief company to the first visible break in its freight road.
  // A second army can cut the freight road this turn while the main
  // company marches on the works. Leave the direct capture first.
  const raid =
    activeId(p) !== 0 &&
    w.wonder &&
    w.wonder.side !== 1 &&
    nav.plan(w.wonder.at)?.today.at(-1) !== w.wonder.at
      ? wonderIntercepts(w, 1).find((id) => nav.plan(id)?.today.at(-1) === id)
      : undefined;
  const goal =
    raid ??
    wonderRelief(w, nav) ??
    w.wonder?.at ??
    (pressing ? home[0] : undefined);
  const route = goal !== undefined ? approach(w, nav, goal, 1) : undefined;
  const marchOn = route && route.kind !== "border" ? route.at : goal;
  if (marchOn !== undefined && !pathsTo.has(marchOn)) {
    const plan = nav.plan(marchOn);
    if (plan) pathsTo.set(marchOn, plan.steps);
  }
  // With three companies, send the third toward a public objective even
  // during a siege. The first two can fight together on the threatened road.
  const detached = activeId(p) === 2 ? w.road : undefined;
  const seat = detached ? replacementSeat(w) : undefined;
  const nextSeat =
    seat === undefined
      ? undefined
      : nav.plan(seat)
        ? seat
        : roadblock(w, nav, seat, 1);
  const level =
    p.save.team.reduce((n, id) => n + knightLevel(p.save, id), 0) /
    p.save.team.length;
  const losses = cutRoads(w, 1);
  const relief = activeId(p) === 0 && losses.length > 0;
  const distanceToBlockade = (at: number) =>
    Math.min(
      ...losses.map((i) =>
        range(nav.board.at(at), nav.board.at(i), nav.board.cols),
      ),
    );
  const escorts = relief ? [] : escortTargets(w, 1);
  const fromBlockade = relief ? distanceToBlockade(p.position) : 0;
  const claimant = frontierLeader(w) ?? 0;
  const contested = claimant !== 1 && keepCount(w, claimant) >= 4;
  const offensive = frontierOffensive(w);
  const reclaim = canRatify(w)
    ? w.mandate!.sites.filter(
        (id) => supportsAccord(w, id) && !protectedSite(w, 1, id),
      )
    : [];
  const targets = reclaim.length
    ? reclaim
    : w.marches &&
        (contested ||
          offensive ||
          (level >= 8 && (activeId(p) !== 0 || !p.companies?.length)))
      ? w.marches.sites
          .filter(
            (i) =>
              w.map[i].owner !== 1 &&
              (!contested || w.map[i].owner === claimant) &&
              !protectedSite(w, 1, i),
          )
          .sort(
            (a, b) =>
              range(nav.board.at(p.position), nav.board.at(a), nav.board.cols) -
              range(nav.board.at(p.position), nav.board.at(b), nav.board.cols),
          )
      : [];
  // A pass can be closed even when its keep is close on the map. Prefer
  // a capture this turn to a long march through a different valley.
  const strike = targets.find((id) => nav.plan(id)?.today.at(-1) === id);
  let step = strike;
  if (step === undefined && offensive && !reclaim.length) {
    // When the gate has held, commit to an open road even if another
    // frontier looks closer across a mountain range or a closed border.
    let cost = Infinity;
    for (const id of targets) {
      const plan = nav.plan(id);
      if (plan?.steps.length && plan.cost < cost) {
        step = id;
        cost = plan.cost;
      }
    }
  }
  if (step === undefined)
    for (const id of targets) {
      if (nav.plan(id)) {
        step = id;
        break;
      }
      const next = approach(w, nav, id, 1);
      if (next && next.kind !== "border") {
        step = next.at;
        break;
      }
      if (!offensive) break;
    }
  if (step !== undefined && !pathsTo.has(step)) {
    const trip = nav.plan(step);
    if (trip) pathsTo.set(step, trip.steps);
  }
  const expedition = expeditionGoal(w, nav);
  if (expedition !== undefined && !pathsTo.has(expedition))
    pathsTo.set(expedition, nav.plan(expedition)!.steps);
  // A wing can sever a visible relief source on today's march while
  // the royal company assaults the keep. Do not query unseen roads.
  const raidSuppliers =
    w.grand &&
    activeId(p) !== 0 &&
    !w.wonder &&
    !w.road?.ceremony &&
    ready(w, 1) &&
    hostile(w, 1, 0) &&
    armies(p).some((a) => a.id === 0 && within(w, a.position, home[0], 36));
  const priority = (at: number) => {
    if (at === marchOn && w.wonder) return 900;
    if (at === expedition) return 420;
    if (at === marchOn && at !== home[0]) return 146;
    if (at === strike && reclaim.length) return 950;
    if (at === strike && winsAtDawn(w, claimant)) return 950;
    if (at === nav.trappedBy) return 500;
    const enemy = companyAt(w.sides[0], at);
    if (
      enemy &&
      w.duels?.length &&
      observed(w, 1, at) &&
      duelLog(w, enemy.team[0], p.save.team[0]).at(-1)?.victor === 0 &&
      !relief
    )
      return 700;
    if (challenge?.step === at && (!relief || w.road?.ceremony?.side === 0))
      return 720;
    if (relief && losses.includes(at)) return 600;
    if (at === step)
      return contested || reclaim.length ? 630 : offensive ? 520 : 235;
    if (at === nextSeat) return 540;
    if (
      raidSuppliers &&
      (castleTown(w.chapter, at) || w.map[at]?.kind === "O") &&
      w.map[at]?.owner === 0 &&
      observed(w, 1, at) &&
      nav.plan(at)?.today.at(-1) === at
    )
      return 240;
    if (escorts.includes(at)) return 530;
    // A wing takes the grain road and silences the home guard while the
    // main company marches on the gates.
    if (
      w.road &&
      activeId(p) !== 0 &&
      w.road.supply[0].includes(at) &&
      w.map[at].owner !== 1 &&
      !w.road.ceremony &&
      w.road.intention === "Conquest"
    )
      return 180;
    if (detached) {
      if (detached.ceremony?.side === 0 && detached.pledges[0].includes(at))
        return 275;
      if (at === home[0]) return 80;
      if (
        detached.seats.includes(at) &&
        w.map[at].owner !== 1 &&
        !refusesVote(w, 1, at)
      )
        return 98;
      if (detached.supply[0].includes(at) && w.map[at].owner !== 1) return 72;
      return advance(at);
    }
    if (w.renown) {
      const i = landmarks(1).indexOf(at);
      if (i >= 0 && !w.renown[1].discovered.includes(i))
        return i < 3 ? 120 : 72;
    }
    if (cargoAt(w, 0, at) && observed(w, 1, at)) return 52;
    if (p.contract?.stage === "map" && at === p.contract.target) return 28;
    if (castleTown(w.chapter, at) && w.map[at].owner !== 1) return 18;
    if (enemy && !hidden(w.sides[0], enemy.id) && observed(w, 1, at)) {
      if (within(w, at, home[1], 15)) return 75;
      if (
        w.map.some(
          (v, i) => v.owner === 1 && production[v.kind] && within(w, i, at, 6),
        )
      )
        return 44;
    }
    if (w.map[at]?.owner === 0 && activeId(p) !== 0) return 21;
    return 0;
  };
  // A first clear unlocks repeat hunts without spending movement. A company
  // trailing the battle quota pace can catch up without taking a long detour.
  const seekGear =
    classic &&
    !pressing &&
    !w.wonder &&
    p.wins < w.day - 1 &&
    p.wins < siegeWins(w, 1) &&
    !gearSites(w, 1).length &&
    p.save.gear.filter((g) => g.owner !== null && p.save.team.includes(g.owner))
      .length <
      3 * p.save.team.length;
  const candidates = [...pathsTo]
    .filter(
      ([at, path]) =>
        path.length &&
        !(offensive && step !== undefined && at === home[0]) &&
        (!avoidClash(w, 1, at) ||
          (w.wonder && w.wonder.side !== 1 && at === marchOn)),
    )
    .map(([at, path]) => {
      const v = siteAt(w, at);
      if (!v) return { at, path, value: priority(at) + (w.day > 14 ? 28 : 3) };
      const type = encounterAt(w, 1, at, true);
      const unclaimed = v.owner !== 1 && !!production[v.kind];
      const goal =
        !w.road &&
        v.next <= w.day &&
        v.kind === campaign[w.chapter].aim &&
        !p.seals.includes(at) &&
        p.seals.length < campaign[w.chapter].target;
      const frontier =
        at >= w.map.length
          ? 0
          : [...reach(w.map, [at], 2)].filter((j) => !p.seen.includes(j))
              .length;
      const danger = difficulty(w, at);
      const tough =
        danger + (v.kind === "D" || v.kind === "F" || v.kind === "T" ? 3 : 0) >
        level + 1;
      // A promising mine with far stronger guards should wait. Leave room
      // for an emergency relief column or an attempt to break a coronation.
      const overreach =
        w.grand && type === "neutral"
          ? Math.min(115, Math.max(0, danger - level - 4) * 15)
          : 0;
      const backtracking =
        w.grand && !type && !goal && !unclaimed && !frontier && v.owner !== 0;
      const skirmish =
        classic && !pressing && type === "neutral" && danger <= level + 3;
      // A town seal is little help if the army has no battle experience.
      // Favor an attainable fight this turn while still short of the siege quota.
      const closeFight = skirmish && nav.dist[nav.board.at(at)] <= left(p);
      const firstHunt =
        seekGear && closeFight && !tough && (v.kind === "D" || v.kind === "F");
      const training = closeFight
        ? p.wins < siegeWins(w, 1) && p.wins <= w.sides[0].wins && !tough
          ? 65
          : 32
        : skirmish
          ? 12
          : 0;
      const value =
        type === "gate"
          ? w.road && activeId(p) !== 0 && !cutRoads(w, 0).length
            ? 5
            : 200
          : type === "field"
            ? detached
              ? 12
              : ready(w, 1)
                ? 130
                : w.day > 14
                  ? 28
                  : 3
            : (goal ? 38 : 0) +
              (firstHunt ? 32 : 0) +
              (unclaimed ? 14 : 0) +
              (v.owner === 0 ? 8 : 0) +
              (type ? 10 : 0) +
              training +
              frontier * 2 +
              advance(at) +
              (type && v.kind === "P" && p.wins >= 8 ? 16 : 0) -
              (type && tough ? 24 : 0) -
              overreach -
              (backtracking ? 80 : 0);
      return {
        at,
        path,
        value:
          value +
          priority(at) +
          (detached?.supply[1].includes(at) ? 0 : crownPriority(w, at)) +
          localPriority(w, at) +
          blackwoodPriority(w, at) +
          orePriority(w, at) +
          ashPriority(w, at) +
          courtPriority(w, at) +
          winterPriority(w, at) +
          (relief
            ? Math.min(70, fromBlockade - distanceToBlockade(at)) * 7
            : 0) -
          nav.dist[nav.board.at(at)] / 40,
      };
    })
    .sort((a, b) => b.value - a.value);
  if (
    reachRisk.length &&
    // An immediate siege takes precedence over detouring around a field army.
    !(
      pressing &&
      candidates[0]?.at === home[0] &&
      nav.plan(home[0])?.days === 0
    ) &&
    !w.wonder &&
    !challenge &&
    !relief &&
    !w.road?.ceremony &&
    candidates.length
  ) {
    const alternative = candidates.find(
      (c) => c.value > 0 && !exposedApproach(nav, reachRisk, 1, c.at),
    );
    if (alternative) return alternative;
  }
  return candidates[0];
}
// Relief columns can march straight through a stronger company's
// guard line. During recovery try another order before committing to contact.
// Never change the interception itself, or use guards outside current sight.
export function unsafeReturn(
  w: World,
  nav: ReturnType<typeof navigation>,
  path: readonly number[],
) {
  const loss = lastRout(w.sides[1]);
  if (
    !loss ||
    w.day - loss.day > 3 ||
    !path.length ||
    !w.grand ||
    w.wonder ||
    w.road?.ceremony ||
    (breakout(w) ?? Infinity) <= w.day ||
    w.cinder?.rally
  )
    return false;
  const visible = new Set(
    armies(w.sides[0])
      .filter((a) => !hidden(w.sides[0], a.id) && observed(w, 1, a.position))
      .map((a) => a.position),
  );
  if (!visible.size) return false;
  for (const at of path) {
    const guard = roadGuard(w, 1, at, nav.roads, nav.areas, visible);
    if (!guard || barred(w, 1, guard.position)) continue;
    if (at !== guard.position && encounterAt(w, 1, at, true)) continue;
    return avoidClash(w, 1, guard.position);
  }
  return false;
}

// Do not send a stripped royal company straight back out of the capital
// into the path of a known siege army. Hold for the next pay day and
// let the quartermaster try again. A live victory race still comes first.
export function holdForRefit(w: World) {
  const lord = w.sides[1];
  if (
    !w.grand ||
    activeId(lord) !== 0 ||
    lord.position !== home[1] ||
    w.wonder ||
    w.road?.ceremony ||
    w.cinder?.rally ||
    (breakout(w) ?? Infinity) <= w.day ||
    !hostile(w, 0, 1)
  )
    return false;
  const loss = lastRout(lord);
  if (
    !loss ||
    w.day - loss.day > 2 ||
    loss.rearmed ||
    lord.save.gear.filter(
      (g) => g.owner !== null && lord.save.team.includes(g.owner),
    ).length >=
      2 * lord.save.team.length
  )
    return false;
  return armies(w.sides[0]).some(
    (a) =>
      !hidden(w.sides[0], a.id) &&
      observed(w, 1, a.position) &&
      within(w, home[1], a.position, 32) &&
      avoidClash(w, 1, a.position),
  );
}

function moveRival(w: World, trace?: number[]) {
  const p = w.sides[1];
  const before = w.log[0];
  for (let turn = 0; turn < 3 && p.moves; turn++) {
    if (carryingVote(w, 1, true) && (breakout(w) ?? Infinity) > w.day) {
      sighting(w, "Guarding a council delegate");
      return;
    }
    const nav = navigation(w, 1);
    if (turn === 0 && engageGuard(w, nav, p.position, trace)) return;
    if (turn === 0 && holdForRefit(w)) {
      sighting(w, "Refitting the royal company");
      return;
    }
    // A weak reserve can spend the whole war failing to reopen a road.
    // Let the main company sortie against a visible blockade. A reserve
    // already on the works stays to defend them.
    if (
      w.wonder?.side === 1 &&
      p.position === w.wonder.at &&
      (activeId(p) !== 0 || wonderRelief(w, nav) === undefined)
    ) {
      sighting(w, "Guarding " + wonderOf(w, 1)[0]);
      break;
    }
    const tactic =
      !w.wonder &&
      turn === 0 &&
      !(activeId(p) === 0 && cutRoads(w, 1).length) &&
      maneuverStep(w, nav);
    if (
      tactic &&
      !avoidClash(w, 1, tactic.at) &&
      !unsafeReturn(w, nav, nav.plan(tactic.at)?.today ?? []) &&
      (p.position === tactic.at || march(w, 1, tactic.at, trace))
    ) {
      sighting(w, tactic.intent);
      break;
    }
    const target = rivalTarget(w, nav);
    if (!target) break;
    let trip = nav.plan(target.at);
    if (
      fieldAttrition(w) &&
      trip?.forage &&
      p.stone >= 9 &&
      p.wood >= 9 &&
      p.save.gold >= 500
    ) {
      const post = forwardPost(w, nav, target.at, trip, 1);
      if (post && post.days < trip.days && fortify(w, 1, post.id)) {
        if (observed(w, 0, post.id))
          note(
            w,
            "Darius set up a supply post at " + w.map[post.id].name + ".",
          );
        trip = navigation(w, 1).plan(target.at);
      }
    }
    const path = trip?.today ?? [];
    if (unsafeReturn(w, nav, path)) {
      sighting(w, "Regrouping behind the guard line");
      break;
    }
    // A second commander may wait beside a road while the main army advances.
    const threat = armies(w.sides[0]).find(
      (a) => !hidden(w.sides[0], a.id) && observed(w, 1, a.position),
    );
    const cover =
      activeId(p) !== 0 && threat && w.day % 3 === 0
        ? path
            .slice(0, -1)
            .find((i) => woodland(w, i) && within(w, i, threat.position, 9))
        : undefined;
    if (cover !== undefined && march(w, 1, cover, trace)) {
      if (!w.pending) conceal(w, 1);
      break;
    }
    const dest = path.at(-1);
    const raiding =
      w.grand &&
      w.wonder &&
      w.wonder.side !== 1 &&
      activeId(p) !== 0 &&
      dest !== undefined &&
      wonderIntercepts(w, 1).includes(dest);
    if (dest === undefined || !march(w, 1, dest, trace)) break;
    if (raiding && p.position === dest) {
      sighting(w, "Cutting supplies to " + wonderOf(w, w.wonder!.side)[0]);
      break;
    }
    if (
      activeId(p) === 0 &&
      (breakout(w) ?? Infinity) <= w.day &&
      w.road?.supply[1].includes(target.at)
    )
      sighting(w, "Breaking the blockade");
    else if (target.at === home[0]) sighting(w, "Marching on your capital");
    else if (w.maneuver?.wing !== undefined && target.at === w.maneuver.target)
      sighting(w, "Coordinated assault");
    if (w.pending) break;
  }
  const battle = w.pending;
  if (!battle) {
    if (before === w.log[0]) note(w, leader(w, 1) + " scouted the roads.");
    return;
  }
  if (rivalFight(w, battle)) return;
  const sim = makeBattle(w, battle);
  while (sim.turn) sim.advance();
  settle(w, sim);
}
// Stop for each player battle and resume the remaining commands afterwards,
// including when the encounter was reloaded from IndexedDB.
export type TurnStep = {
  side: number;
  captain: number;
  action: string;
  travel?: number[];
  rail?: boolean;
  ash?: boolean;
};
function* continueRival(w: World, trace?: number[]): Generator<TurnStep> {
  while (w.rivalQueue?.length && !w.pending && w.winner === undefined) {
    const id = w.rivalQueue.shift()!;
    if (selectArmy(w, 1, id)) {
      const lord = w.sides[1];
      const status = {
        side: 1,
        captain: lord.save.team[0],
        action:
          w.maneuver?.watch === id
            ? "Company " + (id + 1) + " · Defending the gate"
            : lord.drillDay === w.day && lord.drilledCompany === id
              ? "Company " + (id + 1) + " · Barracks drills"
              : id === 0 && (breakout(w) ?? Infinity) <= w.day
                ? "Company I · Breaking the blockade"
                : "Company " + (id + 1) + " · Marching",
      };
      yield status;
      const start = lord.position;
      const path: number[] = [];
      moveRival(w, path);
      if (id === 0) trace?.push(...path);
      if (path.length) yield { ...status, travel: [start, ...path] };
    }
  }
  if (!w.pending && w.winner === undefined) {
    delete w.rivalQueue;
    delete w.maneuver;
    selectArmy(w, 1, 0);
    yield* upkeep(w);
  }
}
export function endDay(w: World, trace?: number[]) {
  for (const _ of turnSteps(w, trace)) {
    /* synchronous simulation */
  }
}
// The rival can divert one support company to protect its gates.
// The signal is public. Enemy positions must be spotted before it can fire.
export function rallyWest(w: World) {
  // A siege feint should not pull a company off the winning objective.
  if (
    !w.mandate &&
    (!w.grand ||
      w.wonder ||
      w.road?.ceremony ||
      w.cinder?.rally ||
      w.marches?.leader !== undefined ||
      (breakout(w) ?? Infinity) <= w.day)
  )
    return;
  if (
    w.pending ||
    w.rivalQueue ||
    w.winner !== undefined ||
    w.depths?.party ||
    !hostile(w, 0, 1) ||
    !ready(w, 0) ||
    canRatify(w)
  )
    return;
  const [player, rival] = w.sides;
  const gate = home[1];
  if (
    !rival.companies?.length ||
    !armies(player).some(
      (a) =>
        !hidden(player, a.id) &&
        observed(w, 1, a.position) &&
        within(w, gate, a.position, 24),
    )
  )
    return;
  const wings = armies(rival).filter((a) => a.id !== 0 && !hidden(rival, a.id));
  const local = wings.find((a) => within(w, gate, a.position, 7));
  if (local) return local.id;
  const wing = wings.find((a) => !a.team.some((id) => wounded(w, 1, id)));
  const current = activeId(rival);
  if (!wing || !selectArmy(w, 1, wing.id)) return;
  const recalled = recallCompany(w, 1);
  selectArmy(w, 1, current);
  return recalled ? wing.id : undefined;
}

// Don't trap a late-game army behind neutral sentries forever. Give the
// courts two weeks after the final border opens and check every other keep.
function contestBlockade(w: World, nav: ReturnType<typeof navigation>) {
  const opened = w.renown?.[1].opened[4];
  if (
    !w.marches ||
    !opened ||
    w.day < opened + 14 ||
    !ready(w, 1) ||
    keepCount(w, 1) >= 4 ||
    !hostile(w, 0, 1)
  )
    return;
  const borders: number[] = [];
  for (const id of [home[0], ...w.marches.sites]) {
    if (w.map[id].owner === 1) continue;
    if (nav.plan(id)) return;
    const next = approach(w, nav, id, 1);
    if (next && next.kind !== "border") return;
    if (next && nav.sites.has(next.at)) borders.push(next.at);
  }
  return challengeBorder(w, borders, (t) => note(w, t));
}

export function* turnSteps(w: World, trace?: number[]): Generator<TurnStep> {
  if (blockade(w) || w.depths?.party) return;
  if (w.winner !== undefined || w.pending) return;
  scoutRoads(w);
  selectArmy(w, 1, 0);
  yield {
    side: 1,
    captain: campaignFor(w).enemy,
    action: "Mustering forces",
  };
  delete w.sides[1].fieldHealth;
  govern(w, 1);
  if (w.renown) {
    const r = w.renown[1];
    updateBorders(w, 1);
    for (let i = 0; i < 4; i++) construct(w, 1, i);
    if (deepClaim(w, 1)) return;
    if (w.emerald && !palaceAccess(w, 1))
      pressClaim(w, [exiles[1].seat, exiles[0].seat], (t) => note(w, t));
    const reaction = rivalResponse(w);
    if (reaction) {
      yield { side: 1, captain: w.sides[1].save.team[0], action: reaction };
      if (w.pending) {
        const sim = makeBattle(w, w.pending);
        while (sim.turn) sim.advance();
        settle(w, sim);
      }
    }
    if (r.influence >= 13 || ![2, 4].includes(w.chapter))
      bargain(w, 1, Math.floor(w.day / 3) % 3);
    const run = (i: number, special?: Trial["special"]) => {
      if (!enterTrial(w, 1, i, (w.chapter + w.day) % 2 === 0 ? 0 : 1, special))
        return false;
      const sim = makeBattle(w, w.pending!);
      while (sim.turn) sim.advance();
      settle(w, sim);
      return sim.won;
    };
    const compete =
      r.rank > 1 &&
      (r.rank > 75
        ? w.day % 2 === 0
        : r.rank > 25
          ? w.day % 3 === 0
          : w.day % 4 === 0);
    if (
      r.discovered.includes(1) &&
      (compete || !r.discovered.some((i) => i !== 1 && !restriction(w, 1, i)))
    ) {
      yield {
        side: 1,
        captain: w.sides[1].save.team[0],
        action: "Crown Arena · #" + r.rank,
      };
      if (r.best < 100 && r.defended < season(w)) run(1, "defence");
      if (w.day % 7 === 0) run(1, "tournament");
      for (let bout = 0; bout < 3; bout++) if (!run(1)) break;
    }
    const route =
      r.floor < 10
        ? [0, 2, 7, 3, 4, 8]
        : (w.grand ? !r.chapters.includes(12) : r.chapters[0] < 12)
          ? [2, 0, 7, 3, 4, 8]
          : r.floor < 30
            ? [0, 7, 3, 4, 8]
            : [7, 3, 4, 5, 6, 8, 0];
    // An ally or a warring court can seal one entrance. Finish a different
    // accessible book before spending three months climbing the Tower.
    if (
      r.floor >= 10 &&
      (!r.chapters.includes(12) ||
        (r.floor >= 30 &&
          r.opened.length === 3 &&
          r.chapters.filter((n) => n === 12).length < 3))
    ) {
      const stories = [2, 3, 4, 5, 6].sort(
        (a, b) => r.chapters[b - 2] - r.chapters[a - 2],
      );
      route.unshift(...stories);
    }
    if (r.floor >= 30 && r.opened.length === 3) route.unshift(7, 8);
    const next = route.find(
      (i) => !restriction(w, 1, i) && (r.lost !== i || w.day % 3 === 0),
    );
    if (next !== undefined) {
      yield {
        side: 1,
        captain: w.sides[1].save.team[0],
        action: venueName(w, 1, next),
      };
      run(next);
    }
    if (!w.grand && r.opened.length < 5) {
      // A second intact company can pursue its own expedition after the
      // captain competes in the Arena. Respect daily slots and veteran locks.
      const lord = w.sides[1];
      for (const wing of lord.companies?.slice() ?? []) {
        if (
          wing.team.length !== 4 ||
          wing.team.some((id) => wounded(w, 1, id)) ||
          !selectArmy(w, 1, wing.id)
        )
          continue;
        const task = route.find((i) => !restriction(w, 1, i) && i !== r.lost);
        if (task !== undefined) {
          yield {
            side: 1,
            captain: wing.team[0],
            action: venueName(w, 1, task),
          };
          run(task);
        }
        selectArmy(w, 1, 0);
        if (task !== undefined && !w.veteran) break;
      }
    }
  }
  const p = w.sides[1];
  // Normal Classic keeps one opening muster. Longer pauses let the other
  // crown reach its siege quota before the rival could contest the crossings.
  const musterUntil =
    w.mandate || w.renown
      ? 0
      : w.winter
        ? 14
        : w.emerald || w.karth || w.cinder
          ? w.veteran
            ? 10
            : 14
          : w.veteran
            ? 0
            : w.road || w.bells
              ? 4
              : 2;
  if (
    w.day % 2 === 0 &&
    w.day <= musterUntil &&
    !w.wonder &&
    !(classicWar(w) && w.sides[0].wins > 0) &&
    !winsAtDawn(w, 0) &&
    !canRatify(w)
  ) {
    note(w, leader(w, 1) + " mustered reserves.");
    yield* upkeep(w);
    return;
  }
  const watch = rallyWest(w);
  let nav = navigation(w, 1);
  if (contestBlockade(w, nav)) nav = navigation(w, 1);
  const target = rivalTarget(w, nav)?.at ?? p.position;
  w.rivalQueue = councilOfWar(w, target, watch);
  yield* continueRival(w, trace);
}
export function finishBattle(w: World, fight: LiveBattle) {
  const incoming = w.pending?.incoming;
  const defense = w.pending?.attacker === 1 && !w.pending.replay;
  const reward = settle(w, fight);
  scoutRoads(w);
  if (incoming && !w.pending && w.winner === undefined)
    courtTurns(w, (t) => note(w, t));
  else if (defense && !w.pending && w.winner === undefined)
    for (const _ of continueRival(w)) {
      /* finish interrupted orders */
    }
  return reward;
}
export function honours(w: World) {
  const p = w.sides[0];
  return [
    w.winner === 0 && w.renown?.[0].deepVictory && "Deep crown",
    w.winner === 0 &&
      (w.wonder?.complete
        ? wonderOf(w, 0)[0]
        : w.mandate?.peace
          ? "Keeper of the accord"
          : w.marches?.winner === 0
            ? "Warden of the marches"
            : w.cinder?.ending === "Chorus"
              ? "Keeper of the bells"
              : w.cinder?.ending === "Ashes"
                ? "Crown of ash"
                : w.karth?.ending === "Strike"
                  ? "Voice of the forge"
                  : w.karth?.ending === "Breach"
                    ? "Mountainbreaker"
                    : w.emerald?.ending === "Concord"
                      ? "Voice of the houses"
                      : w.emerald?.ending === "Conquest"
                        ? "Thornbreaker"
                        : w.winter?.ending === "Exodus"
                          ? "Keeper of the pass"
                          : w.winter?.ending === "Thaw"
                            ? "Winterbreaker"
                            : w.bells?.ending === "Silence"
                              ? "Bell breaker"
                              : w.bells?.ending === "Coalition"
                                ? "Voice of the living"
                                : w.road?.ending === "Coronation"
                                  ? "Crowned by council"
                                  : w.road?.ending === "Surrender"
                                    ? "Peacemaker"
                                    : "Conqueror"),
    w.winner === 0 && w.road?.terms === "wardens" && "Two seals",
    w.winner === 0 && w.road?.terms === "freeTowns" && "Free towns",
    w.winner === 0 && w.mandate && "Crown of " + campaignFor(w).homeland,

    ...royalHonours(w),
    w.winner === 0 && w.veteran && "Veteran",
    p.built.length === buildings.length && "Master builder",
    holdings(w, 0) >= 10 && "High steward",
    p.save.roster.length >= 10 && "Recruiter",
  ].filter((name): name is string => !!name);
}
export function recordWin(book: Chronicle, w: World) {
  if (w.winner !== 0) return;
  const old = book.records[w.chapter];
  book.records[w.chapter] = {
    best: Math.min(old?.best ?? Infinity, w.day),
    wins: (old?.wins ?? 0) + 1,
    honours: [...new Set([...(old?.honours ?? []), ...honours(w)])],
    veteran: w.veteran
      ? Math.min(old?.veteran ?? Infinity, w.day)
      : old?.veteran,
  };
}
