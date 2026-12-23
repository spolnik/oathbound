import {
  contestWonder,
  wonderOf,
  courtBid,
  courtRelief,
  courtPlan,
  courtCost,
  courtEligibility,
  riverApproaches,
} from "./wonders";
import type { World, Challenge, Spoils } from "./world";
import { commandOrders } from "./counterclaim";
import { prepare } from "./tactics";
import { production, takeEstate } from "./realms";
import { createBattle, type LiveBattle, type Field } from "../combat";
import { drop, awardPartyXp, canEquip, equip, knightLevel } from "../game";
import { careerBonus, careerOrders, shareVictory, trainRival } from "./legacy";
import { fieldTeam, companyAt, selectArmy } from "./armies";
import { attackBonus } from "./town";
import { hpLoss, injure, recoveryDay } from "./injuries";
import { studied, realmOrders } from "./economy";
import { castleTown, gateStats } from "./citadels";
import { boardFor, search } from "./land";
import { fortify, roadGuard, reinforcementOrders } from "./warfare";
import { frontierLeader, keepCount, courtWins } from "./epic";
import { winterRoads, openPass } from "./winter";
import { home, campaign } from "./realms";
import { siteBoss, seasonOrders } from "./tales";
import {
  seekPeace,
  foreignAid,
  hostile,
  nameOf,
  seatOf,
  summit,
} from "./diplomacy";

type Announce = (t: string) => void;
export function frontierBattle(
  w: World,
  ally: number,
  enemy: number,
  at: number,
  incoming: boolean,
  random = Math.random,
) {
  const { save, field } = frontierOrders(w, ally, enemy, at, incoming);
  return createBattle(save, 0, random, "Campaign", null, field);
}
export function frontierOrders(
  w: World,
  ally: number,
  enemy: number,
  at: number,
  incoming: boolean,
) {
  const a = w.sides[ally],
    b = w.sides[enemy];
  const left = { ...a.save, team: fieldTeam(a.save.team) },
    right = { ...b.save, team: fieldTeam(b.save.team) };
  const def = incoming ? ally : enemy;
  const siege = at === seatOf(w, def) || castleTown(w.chapter, at);
  const health = w.map[at]?.fortified && w.map[at].owner === def ? 1.18 : 1;
  const field: Field = {
    skirmish: true,
    tactics: prepare(w, ally, at, left.team),
    foes: right.team,
    lv: 1,
    boss: false,
    rival: right,
    defending: incoming,
    siege: siege
      ? gateStats(w, incoming ? enemy : ally, ally, at, at === seatOf(w, def))
      : undefined,
    orders: [
      ...seasonOrders(w, ally, enemy),
      ...(ally === 0 || ally === 1
        ? reinforcementOrders(w, ally, at, true)
        : []),
      ...(enemy === 0 || enemy === 1
        ? reinforcementOrders(w, enemy, at, false)
        : []),
      ...(ally === 0 || enemy === 0 ? commandOrders(w, ally === 0) : []),
      ...(ally === 0 || ally === 1 ? realmOrders(w, ally, at, true) : []),
      ...(enemy === 0 || enemy === 1 ? realmOrders(w, enemy, at, false) : []),
      ...foreignAid(w, ally, at, true),
      ...foreignAid(w, enemy, at, false),
      ...careerOrders(a, left.team, true),
      ...careerOrders(b, right.team, false),
    ],
    bonus: (id, friendly) => {
      const p = friendly ? a : b;
      const bonus = careerBonus(p, id, p.save.team);
      return {
        health:
          (1 + bonus.hp) *
          (friendly === incoming ? health : 1) *
          (1 - hpLoss(p, id, w.day) / 100),
        attack:
          1 + bonus.attack + attackBonus(p) / 100 + (studied(p, 5) ? 0.08 : 0),
      };
    },
  };
  return { save: left, field };
}
function seize(w: World, side: number, id: number, notify: Announce) {
  const v = w.map[id],
    previous = v.owner;
  if (!production[v.kind] || previous === side) return;
  if (previous !== null && previous >= 2 && seatOf(w, previous) === id) {
    w.sides[previous].court!.fallen = true;
    for (const land of w.map) if (land.owner === previous) land.owner = null;
    notify(
      nameOf(w, side) + " took the capital of " + nameOf(w, previous) + ".",
    );
  }
  takeEstate(v, side, w.day);
  contestWonder(w);
  delete v.trap;
  delete v.fortified;
  notify(nameOf(w, side) + " claimed " + v.name + ".");
}
import { inscribe } from "./treasure";
function prize(w: World, side: number): Spoils {
  const p = w.sides[side];
  const gold = 180 + shareVictory(p, p.save.team);
  const item = drop(Math.min(14, 3 + w.chapter + Math.floor(w.day / 7)));
  p.wins++;
  p.save.gold += gold;
  p.save.shards += 65;
  p.save.ore = (p.save.ore ?? 0) + 6;
  inscribe(item, "", "Border skirmish", p.wins === 1);
  p.save.gear.unshift(item);
  awardPartyXp(p.save, 135);
  return { gold, xp: 135, gems: 65, ore: 6, item: item.id };
}
function outcome(
  w: World,
  a: number,
  b: number,
  at: number,
  incoming: boolean,
  won: boolean,
  notify: Announce,
) {
  const winner = won ? a : b,
    loser = won ? b : a;
  const victor = w.sides[winner],
    defeated = w.sides[loser];
  const attacking = won !== incoming;
  if (defeated.position === at || !attacking) {
    for (const id of defeated.save.team)
      injure(defeated, id, w.day, true, studied(defeated, 4));
    defeated.position = seatOf(w, loser);
    defeated.moves = 0;
    delete defeated.destination;
  }
  if (attacking && w.map[at]) {
    victor.position = at;
    seize(w, winner, at, notify);
  }
  notify(
    nameOf(w, winner) +
      " defeated " +
      nameOf(w, loser) +
      " at " +
      (w.map[at]?.name ?? "the crossing") +
      ".",
  );
  seekPeace(w, winner, loser, notify);
  const reward = prize(w, winner);
  if (winner === 0) {
    const captured = defeated.save.gear.filter(
      (g) => g.owner !== null && defeated.save.team.includes(g.owner),
    );
    defeated.save.gear = defeated.save.gear.filter(
      (g) => !captured.includes(g),
    );
    reward.captured = captured.map((g) => g.id);
    victor.save.gear.unshift(...captured.map((g) => ({ ...g, owner: null })));
  }
  return reward;
}
export function resolveFrontier(
  w: World,
  q: Challenge,
  f: LiveBattle,
  notify: Announce,
) {
  delete w.pending;
  if (w.map[q.at]) delete w.map[q.at].trap;
  const hp = f.frames.at(-1)!.hp;
  for (const [side, k] of [
    [q.attacker, 0],
    [q.foreign!, 4],
  ]) {
    const p = w.sides[side];
    p.save.team.forEach((id, j) => {
      if (!hp[k + j]) injure(p, id, w.day, false, studied(p, 4));
    });
  }
  const reward = outcome(
    w,
    q.attacker,
    q.foreign!,
    q.at,
    !!q.incoming,
    f.won,
    notify,
  );
  return f.won ? reward : undefined;
}
function simulate(f: LiveBattle) {
  while (f.turn) f.advance();
  return f.won;
}
// Keep races and funded river expeditions get a daily road order.
// Other courts march every second day. Wounds halve either cadence.
function courtCanMarch(w: World, i: number) {
  const p = w.sides[i];
  if (w.day <= 3 || !p.moves) return false;
  const interval = recoveryDay(p) ? 2 : 1;
  const offset = w.day - i;
  if (offset % interval) return false;
  if (w.marches || offset % (2 * interval) === 0) return true;
  if (w.wonder) return w.wonder.side === i;
  return w.day >= courtCost.day && !!courtEligibility(w, i)?.ready;
}
// Search the public road network for a first step. Local orders still enforce
// company interception, diplomacy, the winter calendar and actual battles.
export function courtObjective(w: World, i: number) {
  const c = w.marches,
    p = w.sides[i];
  if (!p.court || p.court.fallen) return;
  const target = w.wonder;
  if (target?.side === i && !target.complete) {
    const stop = courtRelief(w, i, target.at);
    const step =
      stop === undefined ? undefined : roadToObjective(w, i, new Set([stop]));
    return (
      step ??
      (p.position === target.at
        ? target.at
        : roadToObjective(w, i, new Set([target.at])))
    );
  }
  if (!target && w.day >= courtCost.day) {
    const plan = courtPlan(w, i);
    if (plan?.ready) {
      if (plan.regroup) return p.position;
      for (const at of plan.estates) {
        if (plan.losses.some((loss) => loss.at === at)) continue;
        const stop = courtRelief(w, i, at, plan.lines);
        if (stop === undefined) continue;
        const step = roadToObjective(w, i, new Set([stop]));
        if (step !== undefined) return step;
      }
      const { close, other } = riverApproaches(w, i, plan.lines);
      for (const { at } of plan.losses) {
        close.delete(at);
        other.delete(at);
      }
      return roadToObjective(w, i, close) ?? roadToObjective(w, i, other);
    }
  }
  if (target && !target.complete && hostile(w, i, target.side))
    return roadToObjective(w, i, new Set([target.at]));
  if (!c) return;
  const leader = frontierLeader(w);
  if (leader === i) return;
  const strength =
    p.save.team.reduce((n, id) => n + knightLevel(p.save, id), 0) /
    p.save.team.length;
  const goals = new Set(
    c.sites.filter((at) => {
      const v = w.map[at];
      return (
        v.owner !== i &&
        (v.owner === null || hostile(w, i, v.owner)) &&
        (leader === undefined ? strength >= v.level - 2 : v.owner === leader)
      );
    }),
  );
  return roadToObjective(w, i, goals);
}
function roadToObjective(w: World, i: number, goals: Set<number>) {
  if (!goals.size) return;
  const p = w.sides[i];
  const queue = [p.position],
    first = new Map([[p.position, p.position]]);
  for (const from of queue) {
    for (const at of w.map[from].links) {
      const v = w.map[at];
      if (
        first.has(at) ||
        ["C", "D", "F"].includes(v.kind) ||
        siteBoss(w, at) !== undefined
      )
        continue;
      if (v.owner !== null && v.owner !== i && !hostile(w, i, v.owner))
        continue;
      const step = first.get(from) === p.position ? at : first.get(from)!;
      first.set(at, step);
      if (goals.has(at)) return step;
      queue.push(at);
    }
  }
}
function borderTurn(w: World, i: number, notify: Announce) {
  const p = w.sides[i];
  if (p.court?.fallen) return;
  const count = w.map.filter((v) => v.owner === i).length;
  p.save.gold += 45 + count * 30;
  const bid = courtBid(w, i);
  if (!bid && w.wonder?.side === i) fortify(w, i, w.wonder.at);
  if (
    !bid &&
    !w.wonder &&
    w.day >= courtCost.day &&
    recoveryDay(p) > w.day &&
    courtPlan(w, i)?.regroup
  )
    return;
  if (!bid && p.save.gold >= 420) {
    p.save.gold -= 220;
    awardPartyXp(p.save, 40 + count * 10);
  }
  for (const item of p.save.gear) {
    if (item.owner !== null) continue;
    const target = p.save.team.find(
      (id) =>
        canEquip(item, id) &&
        !p.save.gear.some((g) => g.owner === id && g.slot === item.slot),
    );
    if (target !== undefined) equip(p.save, item, target);
  }
  trainRival(p);
  if (!courtCanMarch(w, i)) {
    p.moves = 2;
    return;
  }
  const at = p.position;
  if (w.marches && keepCount(w, i) >= 4 && p.wins >= courtWins) return;
  const objective = courtObjective(w, i);
  if (objective === at) return;
  // The additional houses march along the atlas roads. Crossings stay closed until cleared.
  const board = boardFor(w);
  const options = w.map[at].links
    .flatMap((j) => {
      const v = w.map[j];
      if (
        v.kind === "C" ||
        v.kind === "D" ||
        v.kind === "F" ||
        siteBoss(w, j) !== undefined
      )
        return [];
      let bridge: number | undefined;
      if (w.grand ? w.map[at].x > 7 !== v.x > 7 : at % 9 > 4 !== j % 9 > 4) {
        const row = w.grand
          ? Math.floor(board.points[at] / board.cols)
          : 12 + Math.floor(at / 9) * 10;
        const crossing = [...board.extras].find(
          ([, t]) => t.kind === "P" && t.z === row,
        );
        if (!crossing || !openPass(w, crossing[0])) return [];
        if (!w.clearedSites?.[crossing[0]]) {
          if (objective !== j) return [];
          bridge = crossing[0];
        }
      }
      const station = w.sides.findIndex(
        (r, k) => i !== k && !r.court?.fallen && companyAt(r, j),
      );
      const opposed = station >= 0 ? station : v.owner;
      if (v.owner !== null && v.owner !== i && !hostile(w, i, v.owner))
        return [];
      if (opposed !== null && opposed !== i && !hostile(w, i, opposed))
        return [];
      const enemy = opposed !== null && opposed !== i ? opposed : undefined;
      if (enemy !== undefined && w.day < 10 && seatOf(w, enemy) === j)
        return [];
      const priority =
        (objective === j ? 45 : 0) +
        (enemy !== undefined
          ? 9
          : v.owner === null && production[v.kind]
            ? 7
            : v.owner === i
              ? 1
              : 2) +
        ((j * 31 + w.day * i) % 7) * 0.25;
      return [{ j, priority, enemy, station, bridge }];
    })
    .sort((a, b) => b.priority - a.priority);
  const next = options[0];
  if (!next) return;
  const { j, enemy, station, bridge } = next;
  if (bridge !== undefined) {
    const v = board.extras.get(bridge)!;
    const battle = createBattle(p.save, 0, Math.random, "Campaign", undefined, {
      skirmish: true,
      tactics: prepare(w, i, bridge, p.save.team),
      foes: [14, campaign[w.chapter].guards[0], 13, 18],
      lv: v.level,
      boss: false,
      bonus: () => ({ health: 1, attack: 1 }),
    });
    if (simulate(battle)) {
      (w.clearedSites ??= {})[bridge] = w.day;
      prize(w, i);
      notify(nameOf(w, i) + " cleared " + v.name + ".");
    } else p.position = p.court!.seat;
    return;
  }
  // Lesser houses travel one road at a time. Check its actual path before
  // awarding the far estate, including when a defender is on open ground.
  if (hostile(w, 0, i)) {
    const roads = winterRoads(
      w,
      board,
      new Uint8Array(board.ids.length).fill(1),
    );
    const route = search(board, at, roads, new Set(home), -1).course(
      j,
      Infinity,
      Infinity,
    );
    if (!route) return;
    for (const step of [at, ...route.steps]) {
      const guard = roadGuard(w, i, step, roads);
      if (!guard) continue;
      selectArmy(w, 0, guard.id);
      w.pending = {
        type: "border",
        at: guard.position,
        attacker: 0,
        foreign: i,
        incoming: true,
      };
      return;
    }
  }
  if (enemy !== undefined) {
    if (enemy === 0 && station === 0) {
      const army = companyAt(w.sides[0], j)!;
      selectArmy(w, 0, army.id);
      w.pending = {
        type: "border",
        at: j,
        attacker: 0,
        foreign: i,
        incoming: true,
      };
      return;
    }
    // A distant field company cannot defend every province simultaneously.
    // Defend the capital with its court and an unattended keep with local guards.
    const frontierKeep = w.marches?.sites.includes(j);
    const remote = !!w.marches && station < 0 && j !== seatOf(w, enemy);
    if (enemy < 2 || remote) {
      if (w.map[j].fortified || (remote && frontierKeep)) {
        const f = createBattle(p.save, 0, Math.random, "Campaign", undefined, {
          skirmish: true,
          tactics: prepare(w, i, j, p.save.team),
          foes: [14, 12, 13, 14],
          lv: frontierKeep ? w.map[j].level : 5 + w.chapter,
          boss: false,
          bonus: () => ({ health: 1, attack: 1 }),
        });
        if (!simulate(f)) {
          p.position = p.court!.seat;
          return;
        }
        if (frontierKeep) prize(w, i);
      }
      if (station === 1) {
        const army = companyAt(w.sides[1], j)!;
        selectArmy(w, 1, army.id);
      } else {
        p.position = j;
        seize(w, i, j, notify);
        return;
      }
    }
    outcome(
      w,
      i,
      enemy,
      j,
      false,
      simulate(frontierBattle(w, i, enemy, j, false)),
      notify,
    );
    return;
  }
  const v = w.map[j];
  if (v.owner === null) {
    if (
      (!production[v.kind] ? v.next <= w.day : v.level > 1 || v.kind === "T") ||
      castleTown(w.chapter, j) ||
      w.patrols.includes(j)
    ) {
      const f = createBattle(p.save, 0, Math.random, "Campaign", undefined, {
        skirmish: true,
        tactics: prepare(w, i, j, p.save.team),
        foes: [12, 13, 14],
        lv: v.level,
        boss: false,
        bonus: () => ({ health: 1, attack: 1 }),
      });
      if (!simulate(f)) {
        p.position = p.court!.seat;
        return;
      }
      prize(w, i);
      if (!production[v.kind]) v.next = w.day + 7;
      w.patrols = w.patrols.filter((k) => k !== j);
    }
    seize(w, i, j, notify);
  }
  p.position = j;
}
export function courtTurns(w: World, notify: Announce) {
  for (const _ of courtSteps(w, notify)) {
    /* synchronous simulation */
  }
}
export function* courtSteps(w: World, notify: Announce) {
  const c = w.council;
  if (!c) return;
  if (!c.queue) {
    summit(w, notify);
    c.queue = w.sides.slice(2).map((_, i) => i + 2);
  }
  while (c.queue.length && !w.pending) {
    const side = c.queue.shift()!;
    const p = w.sides[side];
    if (p.court?.fallen) continue;
    const regroup =
      w.day >= courtCost.day &&
      !w.wonder &&
      recoveryDay(p) > w.day &&
      courtPlan(w, side)?.regroup;
    yield {
      side,
      captain: p.save.team[0],
      action: regroup
        ? "Recovering before a river bid"
        : w.wonder?.side === side
          ? "Defending the " + wonderOf(w, side)[0]
          : !courtCanMarch(w, side)
            ? "Mustering troops"
            : w.marches && keepCount(w, side) >= 4 && p.wins >= courtWins
              ? "Guarding four keeps"
              : courtObjective(w, side) !== undefined
                ? w.wonder
                  ? "Marching on the " + wonderOf(w, w.wonder.side)[0]
                  : w.marches
                    ? "Marching for the frontier"
                    : "Securing a river estate"
                : "Issuing orders",
    };
    borderTurn(w, side, notify);
  }
  if (!w.pending) delete c.queue;
}
