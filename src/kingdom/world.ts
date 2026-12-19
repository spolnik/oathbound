import {
  awardPartyXp,
  canEquip,
  drop,
  enhance,
  equip,
  fresh,
  weaponFor,
  knightLevel,
  names,
  ranks,
  roles,
  summon,
  train,
  type Save,
} from "../game";
import { createBattle, type LiveBattle } from "../combat";
import { craft } from "../forge";
import { learn } from "../mastery";
import {
  campaign,
  createMap,
  home,
  sites,
  production,
  weekly,
  type Side,
  type Place,
} from "./realms";

export const buildings = [
  ["Town hall", "+90 gold each day", 220, 4, 3, 2],
  ["Hall of Vows", "+100 gems every week", 280, 5, 6, 3],
  ["Barracks", "+30 training XP each day", 240, 6, 3, 2],
  ["Blacksmith", "+4 ore each day", 270, 4, 6, 2],
  ["Academy", "+10% army attack", 500, 7, 9, 4],
  ["Infirmary", "Wounds heal one day sooner", 190, 5, 4, 2],
  ["Ramparts", "+25% HP defending the capital", 320, 3, 8, 3],
  ["Watchtower", "Scout one road farther", 150, 4, 4, 1],
  ["Stables", "+1 movement every day", 380, 9, 4, 3],
] as const;
export type Lord = {
  save: Save;
  wood: number;
  stone: number;
  position: number;
  moves: number;
  seen: number[];
  built: number[];
  work?: { id: number; ready: number };
  hurt: Record<number, number>;
  wins: number;
  seals: number[];
};
export type Challenge = {
  attacker: Side;
  at: number;
  type: "neutral" | "field" | "gate" | "last";
};
export type World = {
  chapter: number;
  day: number;
  veteran: boolean;
  map: Place[];
  sides: [Lord, Lord];
  pending?: Challenge;
  winner?: Side;
  log: string[];
  patrols: number[];
};
export type Chronicle = {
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
export const moves = (p: Lord) => (p.built.includes(8) ? 3 : 2);
export const holdings = (w: World, side: Side) =>
  w.map.filter((p) => p.owner === side && p.kind !== "C").length;
export const requiredWins = (w: Pick<World, "chapter" | "veteran">) =>
  16 + w.chapter + (w.veteran ? 4 : 0);
export const ready = (w: World, s: Side) =>
  w.sides[s].wins >= requiredWins(w) &&
  holdings(w, s) >= 5 &&
  w.sides[s].seals.length >= campaign[w.chapter].target;
export const leader = (w: World, s: Side) =>
  s === 0 ? "Your company" : names[campaign[w.chapter].enemy];
export const wounded = (w: World, s: Side, id: number) =>
  Math.max(0, (w.sides[s].hurt[id] ?? 0) - w.day);
function note(w: World, t: string) {
  w.log.unshift("Day " + w.day + " · " + t);
  w.log.length = Math.min(60, w.log.length);
}
export function reach(map: Place[], start: number[], steps: number) {
  const found = new Set(start);
  for (let n = 0; n < steps; n++)
    for (const i of [...found]) for (const j of map[i].links) found.add(j);
  return found;
}
export function sight(w: World, s: Side) {
  const p = w.sides[s];
  const visible = reach(w.map, [p.position], 2 + Number(p.built.includes(7)));
  for (const i of reach(
    w.map,
    w.map.flatMap((v, i) => (v.owner === s ? [i] : [])),
    1,
  ))
    visible.add(i);
  return visible;
}
function explore(w: World, s: Side) {
  const p = w.sides[s];
  p.seen = [...new Set([...p.seen, ...sight(w, s)])];
}
export function startWorld(
  chapter: number,
  veteran = false,
  bonus = false,
): World {
  const c = campaign[chapter];
  function lord(side: Side): Lord {
    const team = [...(side === 0 ? c.team : c.rival)];
    const save = {
      ...fresh(),
      shards: 200,
      gold: 500,
      ore: 12,
      team,
      roster: [...team],
    };
    if (!side && bonus && !team.includes(c.bonus)) save.roster.push(c.bonus);
    return {
      save,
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
    map: createMap(chapter),
    sides: [lord(0), lord(1)],
    log: [],
    patrols: [],
  };
  explore(w, 0);
  explore(w, 1);
  note(w, c.story);
  return w;
}
export function daily(w: World, s: Side) {
  const p = w.sides[s];
  const count = (kind: string) =>
    w.map.filter((v) => v.kind === kind && v.owner === s).length;
  return {
    gold:
      55 + Number(p.built.includes(0)) * 90 + 90 * count("G") + 45 * count("V"),
    wood: 1 + 3 * count("W") + count("V"),
    stone: 1 + 3 * count("S") + count("V"),
    ore: 3 * count("O") + Number(p.built.includes(3)) * 4,
    gems: 12 * count("T"),
    xp: Number(p.built.includes(2)) * 30,
  };
}
export function canBuild(p: Lord, id: number) {
  const b = buildings[id];
  return (
    !!b &&
    !p.work &&
    !p.built.includes(id) &&
    p.save.gold >= b[2] &&
    p.wood >= b[3] &&
    p.stone >= b[4]
  );
}
export function build(w: World, s: Side, id: number) {
  const p = w.sides[s];
  if (w.pending || w.winner !== undefined || !canBuild(p, id)) return false;
  const [, , gold, wood, stone, time] = buildings[id];
  p.save.gold -= gold;
  p.wood -= wood;
  p.stone -= stone;
  p.work = { id, ready: w.day + time };
  return true;
}
export function threatened(w: World, i: number) {
  const v = w.map[i];
  if (w.patrols.includes(i)) return true;
  if (v.kind === "C") return false;
  if (v.owner !== null) return false;
  if (v.next > w.day) return false;
  return v.level > 1 || !production[v.kind] || v.kind === "T";
}
export function encounterAt(
  w: World,
  s: Side,
  i: number,
): Challenge["type"] | undefined {
  if (i === home[other(s)]) return "gate";
  if (w.sides[other(s)].position === i) return "field";
  if (threatened(w, i)) return "neutral";
}
export function paths(w: World, s: Side) {
  const p = w.sides[s];
  const paths = new Map<number, number[]>([[p.position, []]]);
  for (const [i, path] of paths) {
    if (path.length && encounterAt(w, s, i)) continue;
    for (const j of w.map[i].links) {
      if (
        paths.has(j) ||
        !p.seen.includes(j) ||
        (j === home[other(s)] && !ready(w, s))
      )
        continue;
      paths.set(j, [...path, j]);
    }
  }
  return paths;
}
export function foes(w: World, challenge: Challenge) {
  const { type, attacker, at } = challenge;
  const c = campaign[w.chapter],
    v = w.map[at],
    d = other(attacker);
  if (type === "field" || type === "last") return [...w.sides[1].save.team];
  if (type === "gate") {
    const lord = d ? c.enemy : c.team[0];
    return lord === 65
      ? [65]
      : [lord, ...(d ? c.guards : c.team.slice(1)).slice(0, 3)];
  }
  if (v.kind === "D") return [16];
  if (v.kind === "F") return [[65], [66, 14, 12], [67]][(at + w.chapter) % 3];
  if (v.kind === "T") return [64, 60 + ((at + w.chapter) % 4), 64];
  const team = v.level <= 2 ? [12, 13, 12] : c.guards;
  return team.map((_, j) => team[(j + at) % team.length]);
}
export function difficulty(w: World, i: number) {
  const v = w.map[i];
  return (
    (v.kind === "C"
      ? 9 + w.chapter * 2
      : v.level +
        (v.kind === "D" ? 3 : 0) +
        (weekly.includes(v.kind) ? Math.min(10, week(w) - 1) : 0)) +
    (w.veteran ? 3 : 0)
  );
}
export function makeBattle(
  w: World,
  challenge: Challenge,
  random = Math.random,
) {
  const { at, type, attacker } = challenge;
  const duel = type === "field" || type === "last";
  const ally: Side = duel ? 0 : attacker;
  const lineup = foes(w, challenge);
  const mode =
    duel || type === "gate"
      ? "Campaign"
      : w.map[at].kind === "D"
        ? "Dragon"
        : w.map[at].kind === "F"
          ? (["Cathedral", "Necropolis", "Forge"] as const)[lineup[0] - 65]
          : "Campaign";
  const defender = other(attacker);
  return createBattle(w.sides[ally].save, 0, random, mode, undefined, {
    foes: lineup,
    lv: difficulty(w, at),
    boss: type === "gate",
    rival: duel ? w.sides[1].save : undefined,
    bonus: (id, friendly) => {
      const s = friendly ? ally : duel ? 1 : defender;
      const lord = w.sides[s];
      const walls = at === home[s] && lord.built.includes(6);
      const army = friendly || duel;
      return {
        health: (walls ? 1.25 : 1) * (army && wounded(w, s, id) ? 0.7 : 1),
        attack: army && lord.built.includes(4) ? 1.1 : 1,
      };
    },
  });
}
function claim(w: World, s: Side, i: number, cleared = false) {
  const v = w.map[i],
    p = w.sides[s];
  if (production[v.kind] && v.owner !== s) {
    v.owner = s;
    note(w, leader(w, s) + " took " + sites[v.kind] + " · " + v.name + ".");
  }
  if (
    (cleared || !weekly.includes(v.kind)) &&
    v.kind === campaign[w.chapter].aim &&
    !p.seals.includes(i)
  )
    p.seals.push(i);
  if (cleared && weekly.includes(v.kind) && v.next <= w.day) v.next = w.day + 7;
  w.patrols = w.patrols.filter((j) => j !== i);
  explore(w, s);
}
export function march(w: World, s: Side, to: number) {
  if (w.pending || w.winner !== undefined) return false;
  const p = w.sides[s],
    path = paths(w, s).get(to);
  if (!path?.length || path.length > p.moves) return false;
  const type = encounterAt(w, s, to);
  for (const i of path) {
    if (i === to && type) break;
    p.moves--;
    p.position = i;
    claim(w, s, i);
  }
  if (type) {
    p.moves = 0;
    w.pending = { attacker: s, at: to, type };
  }
  return true;
}
export function battleTitle(w: World, q: Challenge) {
  const v = w.map[q.at];
  if (q.type === "last") return "Last stand · " + v.name;
  if (q.type === "gate") return "Siege of " + v.name;
  if (q.type === "field")
    return (q.attacker ? "Ambush" : "Intercept") + " · " + v.name;
  return sites[v.kind] + " · " + v.name;
}
export type Spoils = {
  gold: number;
  xp: number;
  gems: number;
  ore: number;
  item?: string;
};
export function rewards(w: World, q: Challenge): Spoils {
  const v = w.map[q.at],
    duel = q.type === "field" || q.type === "last";
  return {
    gold: duel ? 220 : 70 + v.level * 12,
    xp: duel ? 150 : v.kind === "H" ? 160 : 85 + v.level * 4,
    gems: v.kind === "T" ? 180 : v.kind === "R" ? 90 : duel ? 80 : 30,
    ore: v.kind === "F" ? 14 : 4,
  };
}
export function settle(w: World, fight: LiveBattle): Spoils | undefined {
  const q = w.pending;
  if (!q || fight.turn || w.winner !== undefined) return;
  const { attacker, at, type } = q;
  const duel = type === "field" || type === "last";
  const attackingWin = duel ? fight.won === (attacker === 0) : fight.won;
  const victor = attackingWin ? attacker : other(attacker);
  const loser = other(victor);
  const v = w.map[at];
  const hp = fight.frames.at(-1)!.hp;
  delete w.pending;
  for (const s of [0, 1] as const) {
    if (!duel && s !== attacker) continue;
    const p = w.sides[s];
    p.save.team.forEach((id, j) => {
      if (!hp[j + (duel && s === 1 ? 4 : 0)])
        p.hurt[id] = w.day + (p.built.includes(5) ? 2 : 3);
    });
  }
  if (!attackingWin || (duel && type !== "last")) {
    w.sides[loser].position = home[loser];
    w.sides[loser].moves = 0;
    note(
      w,
      leader(w, loser) + " fell back to " + w.map[home[loser]].name + ".",
    );
  }
  if (!attackingWin && !duel) return;
  const p = w.sides[victor];
  if (type === "last" && attackingWin) {
    w.winner = victor;
    v.owner = victor;
    p.position = at;
    note(w, leader(w, victor) + " won the war for " + v.name + ".");
  } else if (type === "gate") {
    note(
      w,
      leader(w, attacker) +
        " breached " +
        v.name +
        ". The defending army returns!",
    );
    w.pending = { attacker, at, type: "last" };
    w.sides[other(attacker)].position = at;
  } else {
    p.position = at;
    claim(w, victor, at, type === "neutral");
  }
  const reward = rewards(w, q);
  const save = p.save;
  p.wins++;
  save.gold += reward.gold;
  save.shards += reward.gems;
  save.ore = (save.ore ?? 0) + reward.ore;
  awardPartyXp(save, reward.xp);
  const item = drop(
    Math.min(14, v.level + (v.kind === "D" ? 4 : 0)),
    v.kind === "D" || v.kind === "F",
  );
  if (v.kind === "F") item.set = 6 + Math.floor(Math.random() * 12);
  save.gear.unshift(item);
  reward.item = item.id;
  note(w, leader(w, victor) + " prevailed at " + v.name + ".");
  return reward;
}

function upkeep(w: World) {
  w.day++;
  const monday = w.day % 7 === 1,
    c = campaign[w.chapter];
  for (const s of [0, 1] as const) {
    const p = w.sides[s],
      save = p.save;
    if (p.work && p.work.ready <= w.day) {
      p.built.push(p.work.id);
      note(w, leader(w, s) + " completed " + buildings[p.work.id][0] + ".");
      delete p.work;
    }
    const income = daily(w, s);
    save.gold += income.gold;
    save.shards += income.gems;
    p.wood += income.wood;
    p.stone += income.stone;
    save.ore = (save.ore ?? 0) + income.ore;
    save.trainingXp = (save.trainingXp ?? 0) + income.xp;
    p.moves = moves(p);
    if (monday) {
      if (p.built.includes(1)) save.shards += 100;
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
    w.sides.some((p) => p.position === i) || w.map[i].owner !== null;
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
}

// Recruits enter with half the deployed party's average XP so new arrivals can catch up.
export function catchUp(p: Lord, previous: number[]) {
  const xp = Math.floor(
    p.save.team.reduce((n, id) => n + p.save.xp[id], 0) / 8,
  );
  for (const id of p.save.roster)
    if (!previous.includes(id)) p.save.xp[id] = xp;
}
function govern(w: World, s: Side) {
  const p = w.sides[s],
    save = p.save;
  const order = [0, 2, 8, 4, 3, 6, 1, 7, 5];
  const project = order.find((i) => !p.built.includes(i));
  if (project !== undefined) build(w, s, project);
  if (save.shards >= 100) {
    const before = [...save.roster];
    summon(save, 1);
    catchUp(p, before);
    // Keep a balanced party. A stronger recruit can replace a wounded or inexperienced peer.
    const score = (id: number) =>
      knightLevel(save, id) + ranks[id] * 1.4 - (wounded(w, s, id) ? 4 : 0);
    save.team = save.team.map(
      (id) =>
        save.roster
          .filter((j) => roles[j] === roles[id])
          .sort((a, b) => score(b) - score(a))[0],
    );
  }
  for (const id of save.team) {
    train(save, id);
    if ((save.ore ?? 0) >= 12 && save.gold >= 600) {
      const empty = [2, 0, 3, 1, 4, 5, 6].find(
        (slot) => !save.gear.some((g) => g.owner === id && g.slot === slot),
      );
      if (empty !== undefined) craft(save, 1, empty, 0, weaponFor(id));
    }
    for (const slot of [0, 1, 2, 3, 4, 5, 6]) {
      const best = save.gear
        .filter(
          (g) =>
            (g.owner === null ||
              g.owner === id ||
              !save.team.includes(g.owner)) &&
            g.slot === slot &&
            canEquip(g, id),
        )
        .sort((a, b) => b.rank + b.tier + b.plus - a.rank - a.tier - a.plus)[0];
      if (best) equip(save, best, id);
    }
    if (w.day > 5 || w.veteran) learn(save, id, 0);
  }
  const piece = save.gear
    .filter((g) => g.owner !== null)
    .sort((a, b) => a.plus - b.plus)[0];
  if (piece && save.gold > 750) enhance(save, piece);
}
function advanceAI(w: World) {
  const p = w.sides[1];
  govern(w, 1);
  // Muster the reserves on alternate days in the opening weeks of Normal.
  if (!w.veteran && w.day % 2 === 0 && w.day <= 32 - w.chapter * 2) {
    p.moves = 0;
    note(w, leader(w, 1) + " mustered reserves.");
    return;
  }
  const before = w.log[0];
  // Explore only known roads. Seek the chapter objective and avoid chasing through fog.
  for (let turn = 0; turn < 3 && p.moves; turn++) {
    const pathsTo = paths(w, 1);
    const candidates = [...pathsTo]
      .filter(([, path]) => path.length)
      .map(([at, path]) => {
        const v = w.map[at],
          type = encounterAt(w, 1, at);
        const unclaimed = v.owner !== 1 && !!production[v.kind];
        const goal =
          v.next <= w.day &&
          v.kind === campaign[w.chapter].aim &&
          !p.seals.includes(at) &&
          p.seals.length < campaign[w.chapter].target;
        const frontier = [...reach(w.map, [at], 2)].filter(
          (j) => !p.seen.includes(j),
        ).length;
        const level =
          p.save.team.reduce((n, id) => n + knightLevel(p.save, id), 0) / 4;
        const tough =
          difficulty(w, at) +
            (v.kind === "D" || v.kind === "F" || v.kind === "T" ? 3 : 0) >
          level + 1;
        const value =
          type === "gate"
            ? 200
            : type === "field"
              ? ready(w, 1)
                ? 130
                : w.day > 14
                  ? 28
                  : 3
              : (goal ? 38 : 0) +
                (unclaimed ? 14 : 0) +
                (v.owner === 0 ? 8 : 0) +
                (type ? 10 : 0) +
                frontier * 2 +
                (ready(w, 1) ? (9 - (at % 9)) * 6 : 0) -
                (type && tough ? 24 : 0);
        return { at, path, value: value - path.length * 3 };
      })
      .sort((a, b) => b.value - a.value);
    const target = candidates[0];
    if (!target) break;
    const dest = target.path[Math.min(p.moves, target.path.length) - 1];
    if (!march(w, 1, dest) || w.pending) break;
  }
  const battle = w.pending;
  if (!battle) {
    if (before === w.log[0]) note(w, leader(w, 1) + " scouted the roads.");
    return;
  }
  if (battle.type === "field") return;
  const sim = makeBattle(w, battle);
  while (sim.turn) sim.advance();
  settle(w, sim);
}
export function endDay(w: World) {
  if (w.winner !== undefined || w.pending) return;
  advanceAI(w);
  if (!w.pending) upkeep(w);
}
export function finishBattle(w: World, fight: LiveBattle) {
  const defense = w.pending?.attacker === 1;
  const reward = settle(w, fight);
  if (defense && !w.pending && w.winner === undefined) upkeep(w);
  return reward;
}
export function honours(w: World) {
  const p = w.sides[0];
  return [
    w.winner === 0 && "Conqueror",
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
