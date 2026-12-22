import { rotateRune, type Rune } from "./contests";
import {
  deployRiders,
  reviewRide,
  strength,
  openLane,
  chargeTargets,
  type Riders,
  type Ride,
  type Reserve,
  type Signal,
} from "./cavalry";
import { onslaught } from "./onslaught";
import {
  autoStep,
  meleeRole,
  cover,
  distance,
  hexName,
  newVault,
  paths,
  reaches,
  ridges,
  rupture,
  type Vault,
} from "./vault";
import {
  assaultBoard,
  bearing,
  flank,
  maneuver,
  screened,
  sight,
  skirmish,
} from "./skirmish";
import {
  forecastReactions,
  extraPower,
  reactions,
  type Reaction,
} from "./reactions";
import { awakenedId } from "./awakening";
import { heirlooms } from "./kingdom/heirlooms";
import { combatKit } from "./builds";
import {
  setup,
  strikeFactor,
  inReach,
  moveSlot,
  valid,
  type Tactics,
  type Goal,
} from "./kingdom/tactics";
import { declare, huntRoom, omenFor, type Formation, type Omen } from "./hunt";
import { approach, present } from "./routes";
import {
  applyEffect,
  effective,
  effectChance,
  hasEffect,
  harmful,
  isDot,
  effects,
  type Effect,
  type Status,
} from "./status";
import {
  kingAwake,
  isSovereign,
  mages,
  veyr,
  wyvern,
  affinity,
  names as rosterNames,
  roles,
  ranks,
  type Save,
} from "./game";

import { promotion } from "./kingdom/promotions";
import { links, patterns, type Pattern } from "./runework";
import { bestMarks } from "./kingdom/treasure";
import { passives, partyStats } from "./talents";
import { investment } from "./mastery";
import { powers } from "./forge";
import { accessible } from "./expedition";
import { type Skill } from "./abilities";
import { hardTrial, encounter, depthRules, type Mode } from "./modes";
export type Totals = { dealt: number; taken: number; healing: number };
export const maxRounds = 40;
export type Fight = {
  hard?: boolean;
  labels?: string[];
  frames: Frame[];
  ids: number[];
  won: boolean;
};
export type LiveBattle = ReturnType<typeof createBattle>;
type Choice =
  | { walk: number }
  | { guard: true }
  | { crew: true }
  | { signal: Signal }
  | { skill: number; target: number }
  | { focus: number };
type Option = {
  reactions?: Reaction[];
  shocked?: boolean;
  screened?: boolean;
  skill: Skill;
  remaining: number;
  targets: number[];
};
export type Turn = {
  crew?: "Ram" | "Catapult" | "Volley";
  watch?: boolean;
  threats?: number[];
  firing?: number[];
  moves?: number[];
  actor: number;
  round: number;
  options: Option[];
  taunting: number[];
};
export type Siege = {
  friendly: boolean;
  engine: "Ram" | "Catapult";
  gate: number;
  max: number;
  force: number;
  tower: number;
  archers?: number;
  // Village archers remain on the walls after the gate company falls.
  reserves?: number;
  covered?: boolean;
  towerDamage?: number;
};
export type Frame = {
  pyre?: { from: number; count: number; summoned: boolean };
  kingStrike?: 1 | 2;
  embers?: number[];
  capture?: Rune;
  riders?: Riders[];
  ride?: Ride;
  braced?: number[];
  threats?: { actor: number; due: number; skill: Skill }[];
  hazard?: { kind: Omen; cells: number[]; vented: boolean };
  reactions?: Reaction[];
  vault?: Vault;
  walk?: number[];
  fracture?: ReturnType<typeof rupture>;
  swarm?: boolean;
  volleyTargets?: number[];
  rebirth?: boolean;
  slots?: number[];
  goal?: Goal;
  siege?: Siege;
  volley?: "engine" | "tower";
  wave?: number;
  advancing?: boolean;
  totals: Totals[];
  round: number;
  actor: number;
  log: string;
  hp: number[];
  change: number[];
  burn: number[];
  taunting: number[];
  statuses: Status[][];
  resisted: number[];
  affected: number[];
  warning?: string;
  furnace?: { hits: number; needed: number; imminent: boolean };
  tick?: "passive" | "burn" | "poison" | "regen" | "freeze";
  counter?: boolean;
  burnTick?: boolean;
  spentBurn?: boolean;
  held?: boolean;
  skill?: Skill;
};
// A Kingdoms encounter can pit two independently equipped parties against each other.
export type FieldOrder = {
  riders?: Reserve;
  unit?: number;
  label: string;
  friendly: boolean;
  effects: Effect[];
  turns: number;
};
export type Field = {
  // Only Adventure uses its stage index to scale late dungeon hazards.
  adventureDepth?: number;
  rune?: Rune;
  drake?: { name: string; black: boolean };
  hunt?: boolean;
  skirmish?: boolean;
  vault?: boolean;
  venue?: number;
  // Health at the breach, indexed by battlefield slot (both companies can attack).
  initialHealth?: number[];
  tactics?: Tactics;
  siege?: Siege;
  orders?: FieldOrder[];
  foes: number[];
  lv: number;
  boss: boolean;
  rival?: Save;
  defending?: boolean;
  bonus?: (id: number, friendly: boolean) => { health: number; attack: number };
};
// The war table and the live battle use the same placement rules. The
// preview must never roll a skill, start a turn or consume a random draw.
export function openingLine(
  ids: number[],
  deployment: ReturnType<typeof setup>,
  field: Field,
  mode: Mode,
  approach: boolean,
): Formation | undefined {
  if (approach) return field.hunt ? huntRoom(mode, 1, deployment) : undefined;
  if (!field.skirmish || ids.includes(16) || ids.length > 10) return;
  const board: Formation = field.siege
    ? assaultBoard(
        deployment,
        field.siege.friendly,
        ids.map((id) => roles[id]),
      )
    : skirmish(deployment);
  if (field.rune) {
    board.line.rune = { ...field.rune };
    delete board.line.objective;
  }
  return board;
}
export function createBattle(
  save: Save,
  stage: number,
  random = Math.random,
  mode: Mode = "Campaign",
  route = approach(mode) ?? null,
  field?: Field,
) {
  const names = field?.drake ? rosterNames.slice() : rosterNames;
  if (field?.drake) names[16] = field.drake.name;
  const { foes, lv, boss: isBoss } = field ?? encounter(save, mode, stage);
  const run = mode === "Expedition" ? save.run : undefined;
  if (
    mode === "Expedition" &&
    (!run || !accessible(run, stage) || !foes.length)
  )
    throw Error("Choose a reachable encounter");
  const team = run?.team ?? save.team;
  const ids = [...team, ...(route?.guards ?? []), ...foes];
  // Solo dragons use vault hexes from the opening action. A formation
  // objective and bonuses for invisible ranks do not apply on this board.
  const deployment =
    field?.tactics && !(field.vault && !route)
      ? setup(field.tactics, ids)
      : undefined;
  let shifted = 0;
  let wave = route ? 1 : undefined;
  const units = ids.map((id, i) => {
    if (i < 4) {
      const unit = partyStats(save, id, team);
      if (run?.blessings.includes(0)) unit.atk = Math.round(unit.atk * 1.4);
      if (run?.blessings.includes(7))
        unit.speed = Math.round(unit.speed * 1.18);
      if (run?.blessings.includes(8)) unit.crit += 30;
      return unit;
    }
    if (field?.rival) return partyStats(field.rival, id);
    const raw = lv - 1;
    const resistanceStats = affinity(id, lv);
    // Keep the original first 15 encounters and the independent hunt and
    // tower curves intact. The party reaches level 30 before Hard.
    const growth =
      mode !== "Campaign" || raw < 15
        ? raw
        : raw < 30
          ? 14 + (raw - 14) * 0.39
          : 20.5 + (raw - 30) * 0.32;
    if (id === 16 || isSovereign(id)) {
      const power = 1 + growth * 0.16;
      return {
        ...resistanceStats,
        hp: Math.round((id === 66 ? 1050 : id === 67 ? 1700 : 1440) * power),
        atk: (id === 66 ? 97 : id === 16 ? 138 : 125) * power,
        def: 28 + growth * 1.9,
        speed: 91 + growth,
        crit: 8,
        damage: 155,
      };
    }
    const scale =
      (1 + growth * 0.19) *
      (isBoss
        ? mode === "Campaign" && raw >= 15 && raw < 30
          ? 0.88
          : 0.94
        : 1);
    if (mages.includes(id) || id === wyvern) {
      const mage = id !== wyvern;
      return {
        ...resistanceStats,
        hp: Math.round((mage ? 550 : 247) * scale),
        atk: (mage ? 68 : 40) * scale,
        def: (mage ? 21 : 15) + growth * 1.6,
        speed: (mage ? 97 : 81) + Math.min(42, growth * 1.25),
        crit: 7,
        damage: 145,
      };
    }
    if (id >= 19) {
      const king = ranks[id] === 5;
      const guardian = roles[id] === "Guardian";
      return {
        ...resistanceStats,
        hp: Math.round((king ? 490 : guardian ? 298 : 239) * scale),
        atk: (king ? 70 : 50) * scale,
        def: 18 + growth * 1.65,
        speed:
          82 + Math.min(growth * 1.25, 44) + (roles[id] === "Ranger" ? 13 : 0),
        crit: 8,
        damage: 150,
      };
    }
    const boss = id === 15;
    return {
      ...resistanceStats,
      hp: Math.round((boss ? 540 : id === 14 ? 325 : 255) * scale),
      atk: (boss ? 83 : 54) * scale,
      def: 18 + growth * 1.65,
      speed: 82 + Math.min(growth * 1.25, 44) + (id === 12 ? 16 : 0),
      crit: 8,
      damage: 150,
    };
  });

  const bonusFor = field?.bonus;
  if (bonusFor)
    units.forEach((unit, i) => {
      const { health, attack } = bonusFor(ids[i], i < 4);
      unit.hp = Math.round(unit.hp * health);
      unit.atk = Math.round(unit.atk * attack);
    });

  // Guards screen the boss. Their attack and endurance ramp between gates.
  if (route)
    for (let i = 4; i < 12; i++) {
      const u = units[i],
        veteran = i >= 8;
      u.hp = Math.round(u.hp * (veteran ? 0.49 : 0.35));
      u.atk *= veteran ? 0.48 : 0.35;
      u.def *= 0.65;
      u.speed = Math.round(u.speed * 0.79);
    }

  const gear = ids.map(
    (id, i) =>
      (i < 4 ? save : field?.rival)?.gear.filter((g) => g.owner === id) ?? [],
  );
  const gifts = gear.map((items) => new Set(items.map(awakenedId)));
  const strikes = ids.map(() => 0);
  const swarms: { owner: number; target: number; damage: number }[] = [];
  function invoke(slot: number, gift: number, once?: string) {
    if (!gifts[slot]?.has(gift)) return false;
    const name = heirlooms[gift][0];
    if (once !== undefined) {
      const key = name + once;
      if (used[slot].has(key)) return false;
      used[slot].add(key);
    }
    notices.add(name);
    return true;
  }
  const perks = gear.map(powers);
  const marks = gear.map(bestMarks);
  const runes = gear.map(links);
  function resonate(i: number, key: Pattern, once?: number) {
    if (!runes[i].has(key)) return false;
    if (once !== undefined) {
      const token = "rune:" + key + once;
      if (used[i].has(token)) return false;
      used[i].add(token);
    }
    notices.add(patterns[key].name);
    return true;
  }
  const hoards = gear.map((items) => {
    const power = {
      signet: 0,
      coalheart: 0,
      reliquary: 0,
      ashes: 0,
      rimewall: 0,
      vesper: 0,
      thornwake: 0,
      sunderspark: 0,
    };
    for (const g of items)
      if (g.treasure)
        power[g.treasure] = Math.max(power[g.treasure], g.roll ?? 0);
    return power;
  });
  const lastBlessing = [0, 0];
  const escorts = ids.map((id, i) => {
    const army = i < 4 ? save : field?.rival;
    return army && promotion(army, id)?.effect === null;
  });
  const blessed = (i: number, b: number) =>
    i < 4 && !!run?.blessings.includes(b);
  const spent = run?.spent.slice() ?? [];
  const used = ids.map(() => new Set<string>());
  const boss = ids.findIndex(
    (id, i) => i >= 4 && (id === 16 || isSovereign(id)),
  );
  // A hunt keeps one set of combat slots through all three rooms.
  const hunt = !!(field?.hunt && deployment && route);
  const floor =
    field?.vault && ids[boss] === 16 && boss === ids.length - 1
      ? newVault(
          ids.length,
          field.drake?.black,
          run?.health ?? field.initialHealth,
        )
      : undefined;
  const vault = () => (floor && present(boss, wave) ? floor : undefined);
  const directOmen = !!(
    field?.hunt &&
    !route &&
    boss >= 0 &&
    omenFor(ids[boss])
  );
  if (floor || directOmen || (hunt && boss >= 0)) units[boss].speed = 1;
  let entered = 1;
  let line =
    field && deployment
      ? openingLine(ids, deployment, field, mode, !!route)
      : undefined;
  const canHit = (i: number, j: number, cell = line?.positions[i]) =>
    !line || sight(line, cell!, line.positions[j], roles[ids[i]]);
  function reachable(i: number, foes: number[]) {
    return line
      ? foes.filter((j) => canHit(i, j))
      : inReach(ids[i], foes, deployment?.slots);
  }
  let phase = 1,
    actions = 0,
    hits = 0;
  const { frostbite, vent, hotVent } = depthRules(
    mode,
    field ? (field.adventureDepth ?? 0) : stage,
  );
  // The damage frame is captured immediately before the phase change notice.
  const bossPhase = () =>
    phase === 2 || hp[boss] * 2 <= units[boss].hp ? 2 : 1;
  let announcedCharge: number | undefined;
  const charge = () => announcedCharge ?? (bossPhase() === 1 ? vent : hotVent);
  const announce = () => {
    if (
      (!directOmen && (!hunt || wave !== 3)) ||
      !line ||
      !hp[boss] ||
      line.omen
    )
      return;
    const kind = omenFor(ids[boss]);
    if (!kind) return;
    if (kind === "Crucible") announcedCharge = line.strike ? charge() : 3;
    declare(line, kind, hp, bossPhase() === 2);
  };
  const forecast = () => {
    if (boss < 0 || !present(boss, wave) || !hp[boss]) return;
    const chamber = vault();
    if (chamber)
      return {
        warning:
          "Phase " +
          bossPhase() +
          " · " +
          (chamber.inferno
            ? "Vault inferno · No safe hex · Brace or take cover"
            : (chamber.sweep ? "Wing sweep" : "Furnace breath") +
              " · Avoid red hexes"),
      };
    if (line?.omen) {
      const forge = line.omen === "Crucible";
      return {
        warning:
          "Phase " +
          bossPhase() +
          " · " +
          line.omen +
          " · " +
          (forge && hits >= charge()
            ? "Vented"
            : forge
              ? "Dodge or vent " + hits + "/" + charge()
              : "Dodge marked hexes"),
        furnace: forge ? { hits, needed: charge(), imminent: true } : undefined,
      };
    }
    const warning = (
      {
        16: "Ignition · cleanse Burn",
        65: frostbite
          ? "Whiteout · Frostbite " + frostbite + "%"
          : "Whiteout · resist Freeze",
        66: "Soul tithe · cleanse debuffs",
        67:
          "Crucible · " +
          hits +
          "/" +
          charge() +
          " hits" +
          (hits >= charge() ? " · vented" : ""),
      } as Record<number, string>
    )[ids[boss]];
    return {
      furnace:
        ids[boss] === 67
          ? { hits, needed: charge(), imminent: actions % 3 === 2 }
          : undefined,
      warning:
        "Phase " +
        bossPhase() +
        " · " +
        warning +
        " · " +
        (actions % 3 === 2
          ? "next action"
          : "in " + (3 - (actions % 3)) + " actions"),
    };
  };
  const hp = units.map((u, i) => {
    const fraction =
      run && i < 4 ? run.health[i] : (field?.initialHealth?.[i] ?? 1);
    return fraction ? Math.max(1, Math.round(u.hp * fraction)) : 0;
  });
  const notices = new Set<string>();
  const deaths: { i: number; source: number; poison: number; pyre: boolean }[] =
    [];
  const coronations = gear.map((items) => items.some(kingAwake));
  const trackBlasts = coronations.some(Boolean);
  const blasts = ids.map(() => 0);
  const guardOrders: { owner: number; due: number; strike: 1 | 2 }[] = [];

  const intercepts: { source: number; guard: number; damage: number }[] = [];
  const crits = new Set<number>();
  function protect(source: number, i: number, percent: number, turns = 1) {
    const guard = statuses[i].find((s) => s.kind === "shield");
    applyEffect(statuses[i], {
      kind: "shield",
      source,
      turns: Math.max(turns, guard?.turns ?? 0),
      capacity: Math.max(
        Math.round((units[i].hp * percent) / 100),
        guard?.capacity ?? 0,
      ),
    });
  }
  function addStatus(i: number, source: number, kind: Effect, turns = 1) {
    if (!hp[i]) return;
    if (kind === "freeze") {
      const ward = living(i < 4).find(
        (j) => hoards[j].rimewall && !used[j].has("rime" + round),
      );
      if (ward !== undefined) {
        used[ward].add("rime" + round);
        protect(ward, i, hoards[ward].rimewall);
        notices.add(
          "Rimewall · " + names[ids[i]] + " resisted Freeze and gained Shield",
        );
        return;
      }
    }
    applyEffect(statuses[i], {
      kind,
      source,
      turns,
      ...(kind === "shield"
        ? { capacity: Math.round(units[i].hp * 0.15) }
        : {}),
    });
  }
  function trigger(
    i: number,
    event: NonNullable<(typeof passives)[number]["event"]>,
  ) {
    const p = passives[ids[i]];
    if (!hp[i] || p.event !== event || !p.effect) return;
    if (event === "wounded") {
      if (used[i].has(event)) return;
      used[i].add(event);
    }
    for (const j of p.party ? living(i < 4) : [i])
      addStatus(j, i, p.effect, p.party ? 1 : 2);
    notices.add(p.name);
  }
  function rise(source: number, i: number, fraction: number, name: string) {
    const change = hp.map(() => 0);
    change[i] = heal(source, i, units[i].hp * fraction);
    record(source, name + " · " + names[ids[i]] + " returns", change, [i], {
      tick: "regen",
      rebirth: name === heirlooms[4][0],
    });
  }
  // Use the battlefield geometry where available. In a classic formation
  // the neighbours are the closest occupied slots along the enemy line.
  function nearest(from: number, friendly: boolean) {
    const board = line ?? vault();
    const range = (i: number) =>
      board
        ? distance(board.positions[from], board.positions[i])
        : Math.abs(
            (deployment?.slots[from] ?? from) - (deployment?.slots[i] ?? i),
          );
    return living(friendly)
      .filter((i) => i !== from)
      .sort((a, b) => range(a) - range(b) || a - b);
  }
  function funeral(source: number, from: number) {
    const change = hp.map(() => 0);
    const targets = nearest(from, from < 4).slice(0, 2);
    const power = units[from].hp * 0.3;
    for (const i of targets) change[i] = -hurt(source, i, power, true, true);
    const count = ++blasts[source];
    const summoned = coronations[source] && count % 5 === 0;
    if (summoned) guardOrders.push({ owner: source, due: round, strike: 1 });
    record(
      source,
      "Ashes of the First King · " +
        names[ids[from]] +
        " · " +
        count +
        (summoned ? " · King’s Guard summoned" : ""),
      change,
      targets,
      { tick: "passive", pyre: { from, count, summoned } },
    );
  }
  function callGuard() {
    const idx = guardOrders.findIndex(
      ({ owner, due }) =>
        due <= round && living(owner >= 4).length && living(owner < 4).length,
    );
    if (idx < 0) return false;
    const { owner, strike } = guardOrders.splice(idx, 1)[0];
    const closest = nearest(owner, owner >= 4)[0];
    const change = hp.map(() => 0);
    change[closest] = -hurt(
      owner,
      closest,
      (stats(owner).atk * hoards[owner].ashes) / 100,
    );
    record(
      owner,
      "King’s Guard · " + (strike === 1 ? "Oathblade" : "Last vigil"),
      change,
      [closest],
      { tick: "passive", kingStrike: strike },
    );
    if (strike === 1) guardOrders.push({ owner, due: round + 1, strike: 2 });
    return true;
  }
  function aftermath() {
    // Drain in batches so revivals resolve before the next splash. A single
    // body can only fuel one burst in a chain, even if it is resurrected.
    const spentBodies = new Set<number>();
    do {
      const pyres: { source: number; from: number }[] = [];
      for (const { source, guard, damage } of intercepts.splice(0)) {
        if (!hp[guard]) continue;
        const change = hp.map(() => 0);
        change[guard] = -hurt(source, guard, damage, false);
        record(source, passives[0].name, change, [guard], { tick: "passive" });
      }
      for (const { owner, target, damage } of swarms.splice(0)) {
        if (!hp[target]) continue;
        const change = hp.map(() => 0);
        change[target] = -hurt(owner, target, damage, false);
        addStatus(target, owner, "poison", 2);
        record(owner, "Queen of Glass · Glass bees", change, [target], {
          tick: "poison",
          swarm: true,
        });
      }
      const raise = new Set<number>();
      for (const { i, source, poison, pyre } of deaths.splice(0)) {
        if (pyre && !spentBodies.has(i)) {
          spentBodies.add(i);
          pyres.push({ source, from: i });
        }
        const team = living(i < 4);
        if (source < 4 !== i < 4) {
          if (team.length && invoke(source, 29))
            for (const j of team)
              for (let k = 0; k < Math.max(2, poison); k++)
                addStatus(j, source, "poison", 2);
          if (gifts[source]?.has(2)) raise.add(source);
          for (const j of living(i >= 4))
            if (invoke(j, 5)) addStatus(j, j, "crit", 2);
        }
        if (poison && i >= 4 && blessed(0, 3)) {
          for (const j of team) addStatus(j, source, "poison", 2);
          notices.add("Chain Reaction");
        }
        for (const j of team) trigger(j, "loss");
        const seraph = team.find((j) => ids[j] === 11 && !used[j].has("grace"));
        if (invoke(i, 4, "life")) {
          for (const foe of living(i >= 4)) {
            addStatus(foe, i, "burn");
            addStatus(foe, i, "burn");
          }
          rise(i, i, 0.4, heirlooms[4][0]);
        } else if (seraph !== undefined) {
          used[seraph].add("grace");
          rise(seraph, i, 0.35, passives[11].name);
        } else if (perks[i].pairs[12] && !used[i].has("revenant")) {
          used[i].add("revenant");
          rise(i, i, 0.2, "Revenant");
        } else if (blessed(i, 2) && !spent.includes(i)) {
          spent.push(i);
          rise(i, i, 0.4, "Phoenix Feather");
        }
      }
      for (const source of raise) {
        const fallen = ids.flatMap((_, i) =>
          !hp[i] && present(i, wave) && i < 4 === source < 4 && i !== source
            ? [i]
            : [],
        );
        if (fallen.length && hp[source] && invoke(source, 2, "rise"))
          for (const i of fallen) rise(source, i, 0.25, heirlooms[2][0]);
      }
      for (const { source, from } of pyres) funeral(source, from);
      // Finish the full chain before a newly summoned Guard chooses a target.
      if (!deaths.length && !intercepts.length && !callGuard()) break;
    } while (true);
    if (
      boss >= 0 &&
      present(boss, wave) &&
      hp[boss] &&
      phase === 1 &&
      hp[boss] * 2 <= units[boss].hp
    ) {
      phase = 2;
      notices.add("Phase II");
    }
    if (
      boss >= 0 &&
      present(boss, wave) &&
      hp[boss] &&
      phase === 2 &&
      ids[boss] === 66 &&
      !used[boss].has("burial")
    ) {
      const guard = ids.findIndex(
        (_, i) => i >= 4 && present(i, wave) && i !== boss && !hp[i],
      );
      if (guard >= 0) {
        used[boss].add("burial");
        rise(boss, guard, 0.55, "Second burial");
      }
    }
    if (notices.size)
      record(
        boss >= 0 && present(boss, wave) ? boss : 0,
        "",
        hp.map(() => 0),
        [],
        { tick: "passive" },
      );
  }
  function drain(i: number, damage: number) {
    const amount = perks[i].drain + (blessed(i, 5) ? 0.2 : 0);
    if (!hp[i] || !lost(i) || !amount || Math.round(damage * amount) < 1)
      return;
    const change = hp.map(() => 0);
    change[i] = heal(i, i, damage * amount);
    if (change[i])
      record(i, names[ids[i]] + " · Life steal", change, [i], {
        tick: "regen",
      });
  }
  const statuses: Status[][] = ids.map(() => []);
  const totals: Totals[] = ids.map(() => ({ dealt: 0, taken: 0, healing: 0 }));
  const siege = field?.siege ? { ...field.siege } : undefined;
  const frames: Frame[] = [];
  const books = ids.map((id, i) => combatKit(i < 4 ? save : field?.rival, id));
  const readyAt = books.map((book) => book.map(() => 1));
  const stats = (slot: number) => effective(units[slot], statuses[slot]);
  const has = (slot: number, key: Effect) => hasEffect(statuses[slot], key);
  const lost = (i: number) => units[i].hp - hp[i];
  const living = (allies: boolean) =>
    hp.flatMap((v, i) =>
      v > 0 && present(i, wave) && i < 4 === allies ? [i] : [],
    );
  const taunts = [-1, -1];
  const activeTaunts = () => taunts.filter((i) => hp[i] > 0);
  let round = 1;
  const ultimates = ids.map((id, i) => (i >= 4 ? onslaught(id) : undefined));
  const due = ids.map(() => Infinity);
  function armEnemies() {
    let stagger = 0;
    for (const i of living(false))
      if (ultimates[i]) {
        // Leave the third boss action free for its declared arena hazard.
        const offset = stagger++ % 3;
        due[i] = round + 2 + Math.max(i === boss ? 1 : 0, offset);
      }
  }
  armEnemies();

  // Each company is announced two rounds before it arrives. Copy each
  // forecast into the replay so a new signal cannot change earlier frames.
  const mounted =
    line && !hunt
      ? (field?.orders ?? []).flatMap((o) => (o.riders ? [o.riders] : []))
      : [];
  const riders: Riders[] = [];
  const braced = new Set<number>();
  let manualRiders = false;
  function musterRiders() {
    if (!line) return;
    manualRiders = false;
    for (const friendly of [true, false]) {
      const index = mounted.findIndex((r) => r.friendly === friendly);
      if (index < 0) continue;
      const [company] = mounted.splice(index, 1);
      riders.push(
        deployRiders(
          line,
          hp,
          units.map((u) => u.hp),
          company,
          round + 1,
        ),
      );
    }
  }
  musterRiders();
  function record(
    actor: number,
    log: string,
    change: number[],
    affected: number[],
    extra: Partial<Frame> = {},
  ) {
    const ground = line ?? vault();
    if (line?.omen && !hp[boss]) {
      delete line.omen;
      line.danger = [];
    }
    const threats = ultimates.flatMap((skill, i) =>
      skill && hp[i] && present(i, wave) && due[i] <= round + 1
        ? [{ actor: i, skill, due: due[i] }]
        : [],
    );
    frames.push({
      ...(trackBlasts ? { embers: blasts.slice() } : {}),
      ...(threats.length ? { threats } : {}),
      ...(riders.length ? { riders: riders.slice(), braced: [...braced] } : {}),
      ...(ground
        ? {
            vault: {
              ...ground,
              positions: ground.positions.slice(),
              ...(line
                ? {
                    line: {
                      ...line.line,
                      watching: line.line.watching.slice(),
                      facing: line.line.facing.slice(),
                    },
                  }
                : {}),
            },
          }
        : {}),
      ...(deployment
        ? {
            slots: deployment.slots.slice(),
            ...(line?.line.rune ? {} : { goal: { ...deployment.goal } }),
          }
        : {}),
      ...(siege ? { siege: { ...siege } } : {}),
      wave,
      round,
      actor,
      ...forecast(),
      log: [log, ...notices].filter(Boolean).join(" · "),
      change,
      affected,
      hp: hp.slice(),
      resisted: [],
      statuses: statuses.map((list) => list.slice()),
      taunting: activeTaunts(),
      burn: statuses.map(
        (list) => list.filter((s) => s.kind === "burn").length,
      ),
      totals: totals.map((t) => ({ ...t })),
      ...extra,
    });
    notices.clear();
  }
  ids.forEach((id, i) => {
    if (present(i, wave)) trigger(i, "opening");
    const company = i < 4 ? save : field?.rival;
    if (company) {
      if (
        investment(company, id)[2] === 3 ||
        perks[i].pairs[10] ||
        blessed(i, 6)
      )
        addStatus(i, i, "shield", 2);
      if (hoards[i].rimewall) protect(i, i, hoards[i].rimewall, 2);
      if (hp[i]) {
        if (invoke(i, 7)) {
          addStatus(i, i, "ward", 3);
          addStatus(i, i, "focus", 3);
        }
        if (invoke(i, 8)) addStatus(i, i, "counter", 2);
        if (invoke(i, 10)) protect(i, i, 30, 3);
        if (invoke(i, 21)) for (const j of living(i < 4)) protect(i, j, 10, 2);
        if (invoke(i, 22))
          for (const j of living(i < 4)) addStatus(j, i, "ward", 2);
        if (invoke(i, 27))
          for (const j of living(i >= 4)) {
            addStatus(j, i, "burn");
            addStatus(j, i, "burn");
          }
      }
      if (perks[i].pairs[16]) addStatus(i, i, "haste", 2);
      if (hp[i] && resonate(i, "wind")) addStatus(i, i, "haste", 2);
      if (hp[i] && resonate(i, "frost")) protect(i, i, 18, 3);
    }
  });
  if (directOmen) {
    actions = 2;
    announce();
  }
  record(-1, "The lines advance", [], []);
  for (const order of field?.orders ?? []) {
    if (order.riders && line && !hunt) continue;
    const recipients = living(order.friendly).filter(
      (i) => order.unit === undefined || ids[i] === order.unit,
    );
    if (!recipients.length) continue;
    for (const i of recipients)
      for (const effect of order.effects) addStatus(i, i, effect, order.turns);
    record(
      -1,
      order.label,
      hp.map(() => 0),
      recipients,
    );
  }
  function heal(source: number, i: number, value: number) {
    const amount = Math.min(
      lost(i),
      Math.round(value * (1 + marks[source].mercy) * (has(i, "rot") ? 0.5 : 1)),
    );
    hp[i] += amount;
    totals[source].healing += amount;
    return amount;
  }
  function hurt(
    source: number,
    i: number,
    value: number,
    intercept = true,
    chained = false,
  ) {
    // Replace the object on absorption to preserve previous frame snapshots.
    const shield = statuses[i].find((s) => s.kind === "shield");
    if (shield?.capacity) {
      const absorbed = Math.min(shield.capacity, Math.round(value));
      const capacity = shield.capacity - absorbed;
      statuses[i] = statuses[i].flatMap((s) =>
        s !== shield ? [s] : capacity ? [{ ...s, capacity }] : [],
      );
      value = Math.round(value) - absorbed;
    }
    const guard =
      intercept && value >= hp[i] && !has(i, "immortal")
        ? living(i < 4).find(
            (j) =>
              j !== i &&
              ids[j] === 0 &&
              !used[j].has("guard") &&
              !has(j, "freeze"),
          )
        : undefined;
    if (guard !== undefined) {
      used[guard].add("guard");
      intercepts.push({ source, guard, damage: Math.round(value) - hp[i] + 1 });
      value = hp[i] - 1;
    }
    const damage = Math.min(
      hp[i] - (has(i, "immortal") ? 1 : 0),
      Math.round(value),
    );
    hp[i] -= damage;
    totals[source].dealt += damage;
    totals[i].taken += damage;
    if (!hp[i]) {
      deaths.push({
        i,
        source,
        pyre:
          source < 4 !== i < 4 &&
          !!hoards[source].ashes &&
          (chained || has(i, "burn")),
        poison: statuses[i].filter((s) => s.kind === "poison").length,
      });
      statuses[i] = [];
      if (line) line.line.watching[i] = false;
      for (const side of [0, 1]) if (taunts[side] === i) taunts[side] = -1;
    } else if (hp[i] * 2 < units[i].hp) {
      trigger(i, "wounded");
      if (damage > 0 && resonate(i, "grave", 0)) {
        addStatus(i, i, "regen", 3);
        addStatus(i, i, "ward", 3);
      }
    }
    return damage;
  }
  function strike(source: number, i: number, power: number, primary = false) {
    const attacker = stats(source);
    const crit = random() * 100 < attacker.crit;
    if (crit && primary) crits.add(i);
    const { damage, pairs } = perks[source];
    let bonus = 1 + damage;
    const ground = vault();
    if (ground) {
      if (source === boss && cover(ground, ground.positions[i])) {
        bonus *= 0.55;
        notices.add("Basalt cover");
      }
      if (source < 4 && ridges.includes(ground.positions[source])) {
        bonus *= 1.25;
        notices.add("High ground");
      }
    }
    if (line) {
      // Prevent late duels between surviving healers from lasting indefinitely.
      const localRound = round - entered + 1;
      if (localRound > 8) bonus *= 1 + (localRound - 8) * 0.16;
      if (line.line.heights.includes(line.positions[source])) {
        bonus *= 1.25;
        notices.add("High ground");
      }
      const angle = flank(line, line.positions[source], i);
      if (angle) {
        bonus *= 1 + angle / 100;
        notices.add(angle === 40 ? "Backstab +40%" : "Flank +20%");
      }
      if (!meleeRole(roles[ids[source]]) && cover(line, line.positions[i])) {
        bonus *= 0.7;
        notices.add("Cover");
      }
      if (
        screened(
          line,
          source,
          i,
          (j) =>
            !!hp[j] &&
            !has(j, "freeze") &&
            (roles[ids[j]] === "Guardian" || !!escorts[j]),
        )
      ) {
        bonus *= 0.65;
        notices.add("Shield wall");
      }
    }
    const shielded = has(i, "shield");
    if (
      (shielded || has(i, "burn") || has(i, "poison")) &&
      resonate(source, "anvil")
    )
      bonus *= 1.15;
    if (hp[i] * 2 < units[i].hp && invoke(source, 9)) bonus *= 1.4;
    if (has(source, "shield") && invoke(source, 16)) bonus *= 1.3;
    if (hp[i] === units[i].hp && invoke(source, 18, "first")) bonus *= 1.6;
    if (
      siege?.gate &&
      source < 4 === siege.friendly &&
      i < 4 !== siege.friendly
    )
      bonus *= 0.72;
    if (primary && hoards[source].sunderspark) {
      const layers = Number(has(i, "poison")) + Number(has(i, "burn"));
      const extra = layers * hoards[source].sunderspark;
      if (extra) {
        bonus *= 1 + extra / 100;
        notices.add("Sunderspark · +" + extra + "% damage");
      }
    }
    if (pairs[15] && hp[source] * 2 < units[source].hp) bonus += 0.15;
    if (pairs[17] && hp[i] * 2 > units[i].hp) bonus += 0.12;
    if (ids[source] === 17)
      bonus +=
        0.05 *
        living(source >= 4).reduce(
          (n, j) => n + statuses[j].filter((s) => s.kind === "burn").length,
          0,
        );
    if (source === boss && ids[source] === 16 && phase === 2) bonus += 0.15;
    if (has(i, "poison") || has(i, "burn")) bonus *= 1 + marks[source].hunter;
    if (hp[i] * 2 < units[i].hp) bonus *= 1 + marks[source].axe;
    if (hp[i] * 2 > units[i].hp) bonus *= 1 - marks[i].ward;
    if (
      !line &&
      !ground &&
      deployment &&
      deployment.slots[i] >= 3 &&
      living(i < 4).some(
        (j) =>
          escorts[j] &&
          deployment.slots[j] === deployment.slots[i] - 3 &&
          !has(j, "freeze"),
      )
    )
      bonus *= 0.85;
    if (i === boss && ids[i] === 67) hits++;
    const dealt = hurt(
      source,
      i,
      (attacker.atk *
        power *
        (crit ? attacker.damage / 100 : 1) *
        bonus *
        (deployment && !line && !ground
          ? strikeFactor(
              deployment.terrain,
              deployment.slots,
              source,
              i,
              living(i < 4),
            )
          : 1) *
        (0.9 + random() * 0.2)) /
        (100 + stats(i).def),
    );
    if (hp[i]) {
      if (crit) trigger(i, "hurt");
      if (primary && dealt > 0) {
        if (resonate(source, "thorn", round)) addStatus(i, source, "poison", 2);
        if (resonate(source, "ember", round)) addStatus(i, source, "burn");
      }
      if (crit && invoke(source, 6)) {
        addStatus(i, source, "burn");
        addStatus(i, source, "burn");
      }
      if (crit && invoke(source, 25)) {
        addStatus(i, source, "poison", 2);
        addStatus(i, source, "poison", 2);
      }
      if (primary && strikes[source] % 2 === 0 && invoke(source, 11)) {
        addStatus(i, source, "poison", 2);
        addStatus(i, source, "poison", 2);
      }
      if (shielded && invoke(source, 23)) addStatus(i, source, "rend", 2);
      if (invoke(source, 24)) addStatus(i, source, "weak", 1);
      if (primary && strikes[source] % 3 === 0 && invoke(source, 28))
        addStatus(i, source, "shock", 1);
      const proc = (chance: number, kind: Effect, turns: number) => {
        if (
          chance &&
          random() <
            (chance * effectChance(attacker.accuracy, stats(i).resistance)) /
              100
        )
          addStatus(i, source, kind, turns);
      };
      if (crit)
        proc(
          (pairs[8] ? 0.2 : 0) + (blessed(source, 1) ? 0.35 : 0),
          "freeze",
          1,
        );
      proc(
        (pairs[13] ? 0.25 : 0) + (blessed(source, 4) ? 0.35 : 0),
        "poison",
        2,
      );
      if (pairs[14]) proc(0.25, "burn", 1);
      proc(marks[source].briar, "poison", 2);
      proc(marks[source].cinder, "burn", 1);
    } else trigger(source, "kill");
    if (shielded) {
      if (
        ["Reaver", "Guardian"].includes(roles[ids[source]]) &&
        invoke(i, 3, String(round))
      )
        addStatus(source, i, "freeze");
      if (invoke(i, 13)) addStatus(source, i, "slow", 2);
    }
    if (dealt > 0 && invoke(i, 17))
      swarms.push({
        owner: i,
        target: source,
        damage: Math.max(1, dealt * 0.25),
      });
    if (crit) trigger(source, "critical");
    return dealt;
  }
  function upkeep(slot: number, ignite = false) {
    if (!ignite) {
      if (round % 3 === 0) {
        trigger(slot, "third");
        if (invoke(slot, 12))
          for (const j of living(slot < 4))
            statuses[j] = statuses[j].filter(
              (s) => s.kind !== "poison" && s.kind !== "rot",
            );
        if (invoke(slot, 26))
          for (const j of living(slot < 4)) addStatus(j, slot, "regen", 2);
        if (perks[slot].pairs[9])
          statuses[slot] = statuses[slot].filter((s) => !harmful.has(s.kind));
      }
      if (blessed(slot, 0)) {
        const change = hp.map(() => 0);
        change[slot] = -hurt(slot, slot, units[slot].hp * 0.05, false);
        record(slot, "Blood Pact", change, [slot], { tick: "passive" });
        aftermath();
        if (!hp[slot]) return;
      }
    }
    if (!ignite && ids[slot] === veyr && lost(slot) > 0) {
      const change = hp.map(() => 0);
      change[slot] = heal(slot, slot, units[slot].hp * 0.04);
      record(slot, names[veyr] + " · Furnace heart", change, [slot], {
        tick: "regen",
      });
    }
    // Resolve each damage type once. Split rounded damage between the
    // individual sources, oldest first, even if a caster has died.
    for (const kind of ["burn", "poison", "regen"] as const) {
      if (ignite && kind !== "burn") break;
      const layers = statuses[slot].filter((s) => s.kind === kind);
      if (!layers.length) continue;
      const change = hp.map(() => 0);
      if (kind === "regen") {
        change[slot] = heal(layers[0].source, slot, units[slot].hp * 0.08);
        if (!change[slot]) continue;
      } else {
        const perStack = units[slot].hp * (kind === "burn" ? 0.03 : 0.04);
        for (let n = 0; n < layers.length && hp[slot]; n++) {
          change[slot] -= hurt(
            layers[n].source,
            slot,
            Math.round(perStack * (n + 1)) - Math.round(perStack * n),
            false,
          );
        }
        // Burn sheds one stack. Each Poison stack has its own two ticks.
        statuses[slot] = statuses[slot]
          .filter((s) =>
            kind === "burn"
              ? s !== layers[0]
              : s.kind !== "poison" || s.turns > 1,
          )
          .map((s) =>
            kind === "poison" && s.kind === kind
              ? { ...s, turns: s.turns - 1 }
              : s,
          );
      }
      record(
        layers[0].source,
        names[ids[slot]] +
          " · " +
          effects[kind][0] +
          (kind === "regen" ? "" : " ×" + layers.length),
        change,
        [slot],
        { tick: kind, burnTick: kind === "burn" },
      );
      aftermath();
      if (!hp[slot]) return;
    }
  }
  function expire(actor: number, existing: Set<Status>) {
    statuses[actor] = statuses[actor]
      .map((s) =>
        existing.has(s) && !isDot(s.kind) ? { ...s, turns: s.turns - 1 } : s,
      )
      .filter((s) => s.turns > 0);
  }
  // Resolve only direct casts here. Counters, reflected damage, natural
  // expiration and secondary healing bypass this path entirely.
  function spendBurn(actor: number, target: number, change: number[]) {
    const layer = statuses[target].findIndex((s) => s.kind === "burn");
    if (layer < 0) return false;
    statuses[target].splice(layer, 1);
    protect(actor, actor, hoards[actor].coalheart);
    notices.add("Coalheart · " + names[ids[actor]] + " gains Shield");
    const side = Number(actor < 4);
    if (lastBlessing[side] === round) return true;
    const party = living(actor < 4);
    const holder = party.reduce((a, b) =>
      hoards[b].reliquary > hoards[a].reliquary ? b : a,
    );
    if (!hoards[holder].reliquary) return true;
    const ally = party.reduce((a, b) =>
      hp[b] / units[b].hp < hp[a] / units[a].hp ? b : a,
    );
    if (!lost(ally)) return true;
    const amount = heal(
      holder,
      ally,
      (units[ally].hp * hoards[holder].reliquary) / 100,
    );
    change[ally] += amount;
    lastBlessing[side] = round;
    notices.add(
      "Reliquary of Ash · " + names[ids[ally]] + " +" + amount + " HP",
    );
    return true;
  }
  function resolve(actor: number, skill: Skill, affected: number[]) {
    crits.clear();
    const pulse =
      actor === boss &&
      !skill.fullBoard &&
      !has(actor, "shock") &&
      ++actions % 3 === 0;
    const id = ids[actor];
    if (line && !skill.healing && affected.length)
      line.line.facing[actor] = bearing(
        line.positions[actor],
        line.positions[affected[0]],
      );
    let hazard: Frame["hazard"];
    if (pulse) {
      const vented = hits >= charge();
      const power =
        id === 67 ? (vented ? 42 : 183) : id === 65 ? 72 : id === 66 ? 66 : 76;
      const name =
        id === 67
          ? vented
            ? "Furnace vented"
            : "Crucible"
          : id === 65
            ? "Whiteout"
            : id === 66
              ? "Soul tithe"
              : "Ignition";
      skill = {
        name,
        power,
        cooldown: 3,
        group: true,
        ...(id === 16 ? { burn: 1 } : {}),
        ...(id === 65 ? { effect: "freeze" as Effect, duration: 1 } : {}),
      };
      if (line?.omen) {
        hazard = {
          kind: line.omen,
          cells: line.danger,
          vented: id === 67 && vented,
        };
        const positions = line.positions;
        affected = living(true).filter((i) =>
          hazard!.cells.includes(positions[i]),
        );
        if (!affected.length) notices.add("Evaded");
        if (affected.length)
          line.line.facing[actor] = bearing(
            positions[actor],
            positions[affected[0]],
          );
        line.danger = [];
        delete line.omen;
        announcedCharge = undefined;
      } else affected = reachable(actor, living(actor >= 4));
      hits = 0;
    }
    const attack = actor === boss ? vault() : undefined;
    if (attack) {
      affected = living(true).filter((i) =>
        attack.danger.includes(attack.positions[i]),
      );
      skill = {
        name: attack.inferno
          ? "Vault inferno"
          : attack.sweep
            ? "Wing sweep"
            : "Furnace breath",
        power: attack.inferno ? 104 : attack.sweep ? 148 : 122,
        burn: 1,
        group: true,
        cooldown: 1,
      };
      if (!affected.length) notices.add("Evaded");
    }
    let tithe = 0,
      killed = false;
    const change = hp.map(() => 0);
    const resisted: number[] = [];
    const existing = new Set(statuses[actor]);
    const allies = actor < 4;
    if (skill.taunt) taunts[Number(allies)] = actor;
    const caster = stats(actor);
    let kindled = false,
      spentBurn = false;
    const { signet, coalheart, thornwake, vesper } = hoards[actor];
    let poisoned = false;
    let volleyTargets: number[] | undefined;
    if (!skill.healing) {
      strikes[actor]++;
      if (
        !skill.fullBoard &&
        affected.length &&
        strikes[actor] % 3 === 0 &&
        invoke(actor, 1)
      ) {
        const foes = reachable(actor, living(!allies));
        const order = [affected[0], ...foes.filter((i) => i !== affected[0])];
        volleyTargets = Array.from(
          { length: 5 },
          (_, i) => order[i % order.length],
        );
        affected = [...new Set(volleyTargets)];
        skill = { ...skill, power: 55 };
      }
      if (strikes[actor] % 4 === 0 && invoke(actor, 20))
        addStatus(actor, actor, "immortal", 1);
      if (!skill.cooldown && invoke(actor, 15))
        for (const j of living(allies)) addStatus(j, actor, "focus", 2);
    }
    const board = line ?? vault();
    const events = board
      ? forecastReactions(
          board,
          actor,
          id,
          skill,
          affected,
          attack ? affected : living(!allies),
          statuses,
        )
      : [];
    for (const { origin, kind } of events) {
      notices.add(reactions[kind][0]);
      if (kind === "ice" || kind === "venom")
        statuses[origin] = statuses[origin].filter(
          (s) => s.kind !== (kind === "ice" ? "freeze" : "poison"),
        );
      if (kind === "oil" && line) {
        const at = line.positions[origin];
        line.oil = line.oil.filter((c) => c !== at);
      }
    }
    for (const i of affected) {
      if (skill.healing) {
        if (invoke(actor, 0)) protect(actor, i, 14, 2);
        if (invoke(actor, 14)) addStatus(i, actor, "haste", 2);
        if (invoke(actor, 19)) addStatus(i, actor, "regen", 2);
        if (skill.cleanse)
          statuses[i] = statuses[i].filter((s) => !harmful.has(s.kind));
        change[i] = heal(
          actor,
          i,
          ((caster.atk * skill.power) / 100) *
            (vesper && i === actor ? 0.7 : 1),
        );
      } else {
        let power = skill.power;
        if (attack?.oil.includes(attack.positions[i])) {
          power += 66;
          notices.add("Oil ignited");
        }
        if (pulse) {
          if (id === 16) {
            power += statuses[i].filter((s) => s.kind === "burn").length * 22;
          }
          if (id === 65 && phase === 2)
            statuses[i] = statuses[i].filter((s) => harmful.has(s.kind));
          if (id === 66 && statuses[i].some((s) => harmful.has(s.kind))) {
            power *= phase === 2 ? 2 : 1.6;
            tithe += units[actor].hp * 0.045;
          }
        }
        // Death clears the target's status array. Count transferable stacks first.
        const venom = thornwake
          ? Math.min(3, statuses[i].filter((s) => s.kind === "poison").length)
          : 0;
        change[i] = -strike(actor, i, power, true);
        if (volleyTargets)
          for (
            let j = 1;
            j < volleyTargets.filter((x) => x === i).length && hp[i];
            j++
          )
            change[i] -= strike(actor, i, power, true);
        if (thornwake && !hp[i] && venom) {
          const survivors = living(!allies);
          if (survivors.length) {
            const next = survivors.reduce((a, b) =>
              hp[b] / units[b].hp > hp[a] / units[a].hp ? b : a,
            );
            for (let n = 0; n < venom; n++) addStatus(next, actor, "poison", 2);
            notices.add(
              "Thornwake · Poison ×" + venom + " passed to " + names[ids[next]],
            );
          }
        }
        if (thornwake && !poisoned && hp[i]) {
          poisoned = true;
          if (random() * 100 < thornwake) {
            const success =
              random() * 100 <
              effectChance(caster.accuracy, stats(i).resistance);
            if (success) addStatus(i, actor, "poison", 2);
            notices.add(
              "Thornwake · " +
                names[ids[i]] +
                (success ? " poisoned" : " resisted"),
            );
          }
        }
        if (signet && !kindled && crits.has(i)) {
          kindled = true;
          if (hp[i] && random() * 100 < signet) {
            const success =
              random() * 100 <
              effectChance(caster.accuracy, stats(i).resistance);
            // A faster ally can hand off a fresh Burn even if the enemy acts
            // between the two wielders. Existing fires gain just one layer.
            const paired =
              success &&
              !coalheart &&
              !has(i, "burn") &&
              living(allies).some((j) => hoards[j].coalheart);
            if (success) addStatus(i, actor, "burn");
            if (paired) addStatus(i, actor, "burn");
            notices.add(
              "Cinder Signet · " +
                names[ids[i]] +
                (paired ? " burns ×2" : success ? " burns" : " resisted"),
            );
          }
        }
        if (coalheart && !spentBurn && hp[i])
          spentBurn = spendBurn(actor, i, change);
        if (!hp[i]) {
          killed = true;
          continue;
        }
        if (
          (skill.effect || skill.burn || skill.poison) &&
          random() * 100 >= effectChance(caster.accuracy, stats(i).resistance)
        ) {
          resisted.push(i);
          continue;
        }
      }
      const add = (kind: Effect, turns: number) =>
        addStatus(i, actor, kind, turns);
      if (skill.effect && !isDot(skill.effect))
        add(skill.effect, skill.duration!);
      for (let j = 0; j < (skill.burn ?? 0); j++) add("burn", 1);
      for (let j = 0; j < (skill.poison ?? 0); j++) add("poison", 2);
    }
    // Secondary hits have an owner and respect shields, protection and
    // immortality. They never roll another weapon proc or a counterattack.
    for (const [i, power] of extraPower(events)) {
      if (!hp[i]) continue;
      change[i] -= hurt(actor, i, (caster.atk * power) / 100);
      if (!hp[i]) killed = true;
    }
    if (skill.trait || skill.stone !== undefined) {
      const party = living(allies);
      const weak = party.reduce(
        (a, b) => (hp[b] / units[b].hp < hp[a] / units[a].hp ? b : a),
        actor,
      );
      if (skill.stone === 2 || skill.trait === "Guardian0")
        protect(actor, actor, 12, 2);
      if (skill.trait === "Guardian1") addStatus(actor, actor, "counter", 1);
      if (skill.trait === "Guardian3") protect(actor, weak, 20, 2);
      if (skill.trait === "Reaver3") addStatus(actor, actor, "might", 2);
      if (skill.trait === "Reaver0" || skill.trait === "Cleric1") {
        const self = skill.trait === "Reaver0",
          target = self ? actor : weak;
        change[target] += heal(
          actor,
          target,
          self
            ? change.reduce((n, x) => n + Math.max(0, -x), 0) * 0.18
            : units[target].hp * 0.08,
        );
      }
      for (const i of affected) {
        if (!hp[i] || resisted.includes(i)) continue;
        if (skill.healing) {
          if (skill.stone === 3) addStatus(i, actor, "might", 2);
          if (skill.stone === 5 || skill.trait === "Cleric3")
            addStatus(i, actor, "regen", 2);
        } else {
          const attempt = (effect: Effect, turns: number) => {
            if (
              random() * 100 <
              effectChance(caster.accuracy, stats(i).resistance)
            )
              addStatus(i, actor, effect, turns);
            else resisted.push(i);
          };
          if (["Guardian2", "Reaver2"].includes(skill.trait ?? ""))
            attempt("rend", 2);
          if (skill.stone === 4 && !used[actor].has("frost" + round)) {
            used[actor].add("frost" + round);
            attempt("freeze", 1);
          }
        }
      }
    }
    // Count complete turns of the holder only. Never shorten a fresh self-cast.
    expire(actor, existing);
    if (skill.healing && change.some((n) => n > 0)) {
      trigger(actor, "heal");
      const others = living(allies).filter((i) => i !== actor);
      if (vesper && others.length) {
        const ally = others.reduce((a, b) =>
          hp[b] / units[b].hp < hp[a] / units[a].hp ? b : a,
        );
        protect(actor, ally, vesper);
        notices.add("Vesper · " + names[ids[ally]] + " gains Shield");
      }
    }
    if (!skill.cooldown) trigger(actor, "basic");
    if (killed && id === 9 && !used[actor].has("extra" + round)) {
      used[actor].add("extra" + round);
      extraTurn = actor;
      notices.add(passives[id].name);
    }
    if (tithe) change[actor] = heal(actor, actor, tithe);
    if (actor === boss && actions % 3 === 2) {
      announce();
      // A late second action can push the hazard into the charged round.
      due[actor] = Math.max(due[actor], round + 2);
    }
    const fracture = attack
      ? rupture(attack, hp, bossPhase() === 2)
      : undefined;
    if (fracture?.collapsing.length) notices.add("Pillar shattered");
    if (fracture?.oil.length) notices.add("Oil ignited");
    record(actor, names[ids[actor]] + " · " + skill.name, change, affected, {
      ...(hazard ? { hazard } : {}),
      ...(events.length ? { reactions: events } : {}),
      ...(fracture ? { fracture } : {}),
      skill,
      ...(spentBurn ? { spentBurn } : {}),
      ...(volleyTargets ? { volleyTargets } : {}),
      resisted,
    });
    aftermath();
    drain(
      actor,
      change.reduce((n, x) => n + Math.max(0, -x), 0),
    );
    if (skill.ignite)
      for (const i of affected) if (hp[i] && has(i, "burn")) upkeep(i, true);
    if (skill.healing) return;
    for (const defender of affected) {
      if (!hp[actor]) break;
      if (
        !hp[defender] ||
        has(defender, "freeze") ||
        has(defender, "shock") ||
        !has(defender, "counter") ||
        (attack &&
          !reaches(attack.positions[defender], roles[ids[defender]])) ||
        !reachable(defender, living(allies)).includes(actor)
      )
        continue;
      const response = hp.map(() => 0);
      response[actor] = -strike(defender, actor, 65);
      record(
        defender,
        names[ids[defender]] + " · Counterattack",
        response,
        [actor],
        { counter: true },
      );
      aftermath();
      drain(defender, -response[actor]);
    }
    for (const target of crits) {
      const archer = living(allies).find(
        (j) =>
          j !== actor && ids[j] === 1 && !has(j, "freeze") && !has(j, "shock"),
      );
      const i = hp[target] ? target : living(!allies)[0];
      if (archer === undefined || i === undefined) break;
      if (!canHit(archer, i)) continue;
      const change = hp.map(() => 0);
      change[i] = -strike(archer, i, 45);
      record(archer, names[1] + " · " + passives[1].name, change, [i]);
      aftermath();
      drain(archer, -change[i]);
    }
  }

  // Siege crews credit damage to the company commanding them. Once the
  // gate company falls, its captain retains credit for the wall reserves.
  const lastOrder = [0, 0];
  function bombard(s: Siege, officer?: number) {
    // The automatic crews fire each round. Each side can also trade a
    // knight's action for a single extra shot while the gate is standing.
    const manual = officer !== undefined;
    const engine = !manual || officer < 4 === s.friendly;
    if (manual) lastOrder[Number(engine)] = round;
    const attackers = living(s.friendly),
      defenders = living(!s.friendly);
    if (!s.gate || !attackers.length) return;
    if (engine) {
      const change = hp.map(() => 0);
      s.gate = Math.max(0, s.gate - s.force);
      if (line?.wall && !s.gate) line.wall = { ...line.wall, closed: false };
      const targets = s.engine === "Catapult" ? defenders : [];
      for (const i of targets)
        change[i] = -hurt(
          officer ?? attackers[0],
          i,
          units[i].hp * 0.09,
          false,
        );
      record(
        officer ?? attackers[0],
        (manual ? names[ids[officer]] + " · " : "") +
          s.engine +
          (s.gate ? " · Gate " + s.gate + "/" + s.max : " · Gate breached"),
        change,
        targets,
        { tick: "passive", volley: "engine" },
      );
      aftermath();
      if (manual) return;
    }
    const guard = living(!s.friendly)[0];
    const count = guard === undefined ? (s.reserves ?? 0) : (s.archers ?? 1);
    if (!s.gate || !s.tower || !count) return;
    const captain = officer ?? guard ?? (s.friendly ? 4 : 0);
    const column = living(s.friendly);
    const targetsHit = Array.from(
      { length: Math.min(count, column.length) },
      (_, j) => column[(round - 1 + j) % column.length],
    );
    if (!targetsHit.length) return;
    const bolt = hp.map(() => 0);
    for (const i of targetsHit) {
      bolt[i] = -hurt(captain, i, (units[i].hp * s.tower) / 100, false);
      s.towerDamage = (s.towerDamage ?? 0) - bolt[i];
    }
    record(
      captain,
      (manual
        ? names[ids[officer]] + " · Volley · "
        : guard === undefined
          ? "Village archers · "
          : "Watchtower · ") +
        (targetsHit.length > 1
          ? targetsHit.length + " archers"
          : names[ids[targetsHit[0]]]),
      bolt,
      targetsHit,
      {
        tick: "passive",
        volley: "tower",
      },
    );
    aftermath();
  }
  function rideIn(order: Riders) {
    if (!line) return;
    const company = living(order.friendly),
      captain = company[0];
    if (captain === undefined) return;
    const { targets, stoppedAt } = chargeTargets(
      line,
      hp,
      order,
      (i) => braced.has(i) && !has(i, "freeze"),
    );
    const change = hp.map(() => 0);
    for (const i of targets) {
      const amount = (units[i].hp * strength(order)) / 100;
      change[i] = order.relief
        ? heal(captain, i, amount)
        : -hurt(captain, i, amount, false);
    }
    for (const i of company) addStatus(i, captain, order.effect, 2);
    const action = order.relief
      ? "Relief"
      : stoppedAt !== undefined
        ? "Charge stopped at " + hexName(stoppedAt)
        : targets.length
          ? "Charge"
          : "Charge evaded";
    record(
      captain,
      names[order.leader] +
        " reinforces · " +
        action +
        " · " +
        effects[order.effect][0],
      change,
      targets,
      {
        tick: order.relief ? "regen" : "passive",
        ride: { ...order, stoppedAt },
      },
    );
    aftermath();
  }
  function pulseRune() {
    const rune = line?.line.rune;
    if (!rune || !line || round !== rune.round) return;
    const occupant = line.positions.indexOf(rune.cell);
    const holder = hp[occupant] && !has(occupant, "freeze") ? occupant : -1;
    // The Tower powers its sentries unless the climbers seize the rune.
    // Arena patrons only favour an actual occupant.
    const source = holder >= 0 ? holder : rune.tower ? living(false)[0] : -1;
    const targets = source >= 0 ? living(source < 4) : [];
    for (const i of targets) {
      if (rune.effect === "shield") protect(source, i, 20, 2);
      else addStatus(i, source, rune.effect, 2);
    }
    line.line.rune = rotateRune(rune, line, hp);
    const result =
      source < 0
        ? "Unclaimed"
        : (source < 4 ? "Allies" : "Enemies") +
          " · " +
          effects[rune.effect][0] +
          " for 2 turns";
    record(
      -1,
      rune.name + " rune · " + result,
      hp.map(() => 0),
      targets,
      { capture: rune, tick: "passive" },
    );
  }
  function checkGoal(end = false) {
    if (line?.line.rune) return;
    if (!deployment || deployment.goal.status !== "Open") return;
    const { goal, slots } = deployment;
    const survivors = living(true);
    const broken = goal.type === "Break" && !hp[goal.target];
    if (!broken && !end) return;
    const held =
      goal.type === "Hold" &&
      survivors.some(
        (i) =>
          (line
            ? line.positions[i] === line.line.objective
            : slots[i] === goal.target) && !has(i, "freeze"),
      );
    const success = !!survivors.length && (held || broken);
    goal.status = success ? "Won" : "Lost";
    if (success) for (const i of survivors) addStatus(i, i, "might", 2);
    record(
      -1,
      success ? "Objective won · Attack up for two turns" : "Objective lost",
      hp.map(() => 0),
      success ? survivors : [],
      { tick: "passive" },
    );
  }
  let extraTurn = -1;
  function* clash(): Generator<Turn, boolean, Choice | undefined> {
    for (; round <= maxRounds; round++) {
      taunts.fill(-1);
      if (guardOrders.length) {
        aftermath();
        if (!living(false).length || !living(true).length)
          return !!living(true).length;
      }
      if (round > 1 && mounted.length && !riders.length) {
        musterRiders();
        record(
          -1,
          "Reserves sighted",
          hp.map(() => 0),
          [],
          { tick: "passive" },
        );
      }
      if (line && riders[0]?.arrival === round) {
        const reports: string[] = [];
        const max = units.map((u) => u.hp);
        for (const [index, order] of riders.entries()) {
          if (order.friendly && manualRiders) continue;
          const revised = reviewRide(line, hp, max, statuses, order);
          if (revised === order) continue;
          riders[index] = revised;
          reports.push(
            names[order.leader] +
              " · " +
              (revised.relief ? "Relief" : "Charge") +
              " · Column " +
              (revised.column + 1),
          );
        }
        if (reports.length)
          record(
            -1,
            "New signals · " + reports.join(" / "),
            hp.map(() => 0),
            [],
            { tick: "passive" },
          );
      }
      // The late battle opens the field even when fallen units and pillars
      // together have cut off every adjacent approach to the last defenders.
      if (line && round - entered === 8 && line.basalt.length) {
        const collapsing = line.basalt;
        line.basalt = [];
        record(
          -1,
          "Escalation · Cover collapses",
          hp.map(() => 0),
          [],
          { tick: "passive", fracture: { collapsing, hit: [], oil: [] } },
        );
      }
      if (siege?.gate && !line?.wall) {
        bombard(siege);
        if (!living(false).length || !living(true).length)
          return !!living(true).length;
      }
      const pending = ids.map((_, i) => i).filter((i) => present(i, wave));
      while (pending.length || extraTurn >= 0) {
        // Reorder only the remaining turns. Haste cannot grant a second action.
        pending.sort((a, b) => stats(b).speed - stats(a).speed || a - b);
        const actor = extraTurn >= 0 ? extraTurn : pending.shift()!;
        extraTurn = -1;
        if (!hp[actor]) continue;
        const allied = actor < 4;
        if (!living(!allied).length) return allied;
        braced.delete(actor);
        if (line) line.line.watching[actor] = false;
        upkeep(actor);
        if (!hp[actor]) {
          if (!living(allied).length) return !allied;
          continue;
        }
        const ice = statuses[actor].find((s) => s.kind === "freeze");
        if (ice) {
          const change = hp.map(() => 0);
          // Check after upkeep so a cleanse or a ward can prevent the damage.
          const bites = frostbite && ice.source === boss && allied;
          if (bites)
            change[actor] = -hurt(
              boss,
              actor,
              (units[actor].hp * frostbite) / 100,
              false,
            );
          expire(actor, new Set(statuses[actor]));
          record(
            actor,
            names[ids[actor]] +
              (bites ? " · Frostbite" : " · Frozen") +
              " · Turn lost",
            change,
            [actor],
            { tick: "freeze" },
          );
          if (bites) {
            aftermath();
            if (!living(allied).length) return !allied;
          }
          continue;
        }
        // Shock delays a declared area attack without retargeting it.
        if (actor === boss && line?.omen && !has(actor, "shock")) {
          resolve(actor, books[actor][0], []);
          if (!living(true).length) return false;
          if (!living(false).length) return true;
          continue;
        }
        // The entire party is exposed on this action. Boss patterns already
        // declared take priority, and disabling the caster delays the charge.
        const ultimate = ultimates[actor];
        if (
          ultimate &&
          round >= due[actor] &&
          !has(actor, "shock") &&
          (actor !== boss || actions % 3 !== 2)
        ) {
          due[actor] = round + ultimate.cooldown;
          resolve(actor, ultimate, living(true));
          checkGoal();
          if (!living(true).length) return false;
          if (!living(false).length) return true;
          continue;
        }
        const exposed = living(!allied);
        const chamber = line ?? (allied ? vault() : undefined);
        const role = roles[ids[actor]];
        const optionsAt = () => {
          const targets =
            chamber && !line
              ? reaches(chamber.positions[actor], role)
                ? exposed
                : []
              : reachable(actor, living(!allied));
          const shocked = has(actor, "shock");
          const friends = living(allied);
          const taunt = taunts[Number(!allied)];
          const afflicted = (i: number) =>
            statuses[i].some((s) => harmful.has(s.kind));
          return books[actor].map((skill, k): Option => {
            const legal = skill.healing
              ? friends.filter(
                  (i) =>
                    skill.effect ||
                    lost(i) > 0 ||
                    (skill.cleanse && afflicted(i)),
                )
              : !skill.group && targets.includes(taunt)
                ? [taunt]
                : targets;
            const preview = chamber
              ? forecastReactions(
                  chamber,
                  actor,
                  ids[actor],
                  skill,
                  legal,
                  exposed,
                  statuses,
                )
              : [];
            return {
              ...(preview.length ? { reactions: preview } : {}),
              skill,
              shocked: shocked && k > 0,
              screened: !skill.healing && targets.length < exposed.length,
              remaining: Math.max(
                shocked && k > 0 ? 1 : 0,
                readyAt[actor][k] - round,
              ),
              targets: legal,
            };
          });
        };
        let options = optionsAt();
        const friends = living(allied);
        const afflicted = (i: number) =>
          statuses[i].some((s) => harmful.has(s.kind));
        const routes = chamber ? paths(chamber, actor, hp) : undefined;
        const watch = !!line && !meleeRole(role) && !has(actor, "shock");
        const watches = (cell: number, formation = line) =>
          !formation
            ? []
            : living(!allied).filter(
                (j) =>
                  formation.line.watching[j] &&
                  !has(j, "shock") &&
                  !has(j, "freeze") &&
                  sight(formation, formation.positions[j], cell, roles[ids[j]]),
              );
        const incoming = riders.find(
          (r) => r.friendly !== allied && !r.relief && r.arrival === round,
        );
        const relief =
          hp[actor] < units[actor].hp
            ? riders.find(
                (r) => r.friendly === allied && r.relief && r.arrival === round,
              )
            : undefined;
        const attacking = allied === siege?.friendly;
        const crew =
          siege?.gate &&
          line?.wall &&
          !has(actor, "shock") &&
          lastOrder[Number(attacking)] !== round
            ? attacking
              ? siege.engine
              : siege.tower
                ? "Volley"
                : undefined
            : undefined;
        const decision = (): Turn => ({
          ...(crew ? { crew } : {}),
          ...(line && routes
            ? {
                watch,
                firing: [...routes.keys()].filter((c) =>
                  exposed.some((j) => canHit(actor, j, c)),
                ),
                threats: [...routes.keys()].filter((c) =>
                  routes
                    .get(c)!
                    .slice(1)
                    .some((n) => watches(n).length),
                ),
              }
            : {}),
          actor,
          round,
          options,
          taunting: activeTaunts(),
        });
        let order = allied
          ? yield {
              ...decision(),
              ...(routes ? { moves: [...routes.keys()] } : {}),
            }
          : undefined;
        if (allied && order && !("focus" in order)) manualRiders = true;
        if (chamber && routes) {
          const manual = order && "walk" in order;
          const cell =
            order && "walk" in order
              ? order.walk
              : !order || "focus" in order
                ? line
                  ? maneuver(
                      line,
                      actor,
                      role,
                      routes,
                      exposed,
                      order && "focus" in order ? order.focus : undefined,
                      hp,
                      incoming?.column,
                      relief?.column,
                    )
                  : autoStep(chamber, actor, role, routes)
                : -1;
          const path = routes.get(cell);
          if (path) {
            let start = 0;
            for (let k = 1; k < path.length && hp[actor]; k++) {
              const at = path[k],
                ready = watches(at);
              if (!ready.length && k !== path.length - 1) continue;
              chamber.positions[actor] = at;
              if (line) line.line.facing[actor] = bearing(path[k - 1], at);
              record(
                actor,
                names[ids[actor]] + " · Move to " + hexName(at),
                hp.map(() => 0),
                [],
                { walk: path.slice(start, k + 1), tick: "passive" },
              );
              start = k;
              if (line)
                for (const j of ready) {
                  if (!hp[actor] || !hp[j]) break;
                  line.line.watching[j] = false;
                  line.line.facing[j] = bearing(line.positions[j], at);
                  const change = hp.map(() => 0);
                  change[actor] = -strike(j, actor, 80);
                  record(j, names[ids[j]] + " · Overwatch", change, [actor], {
                    counter: true,
                  });
                  aftermath();
                  drain(j, -change[actor]);
                }
            }
            if (!living(allied).length) return !allied;
            if (!living(!allied).length) return allied;
            if (!hp[actor]) continue;
            options = optionsAt();
            if (manual) order = yield { ...decision(), moves: [] };
          }
          if (
            line &&
            incoming &&
            (!order || "focus" in order) &&
            line.positions[actor] % 9 === incoming.column &&
            (hp[actor] * 3 < units[actor].hp || !options[0].targets.length)
          )
            order = { guard: true };
          if (
            crew &&
            siege &&
            ((order && "crew" in order) ||
              ((!order || "focus" in order) &&
                (!options[0].targets.length ||
                  (attacking &&
                    siege.gate <= siege.force &&
                    (!order || !options[0].targets.includes(order.focus))))))
          ) {
            expire(actor, new Set(statuses[actor]));
            bombard(siege, actor);
            if (!living(false).length || !living(true).length)
              return !!living(true).length;
            continue;
          }
          if (
            (order && "guard" in order) ||
            !options.some((o) => !o.remaining && o.targets.length)
          ) {
            expire(actor, new Set(statuses[actor]));
            protect(actor, actor, 24, 1);
            if (riders.length) braced.add(actor);
            if (line && watch) line.line.watching[actor] = true;
            record(
              actor,
              names[ids[actor]] +
                (watch ? " · Overwatch" : " · Brace") +
                " · 24% Shield",
              hp.map(() => 0),
              [actor],
              { tick: "passive" },
            );
            continue;
          }
        }
        const available = options.filter(
          (o) => !o.remaining && o.targets.length,
        );
        const signature = available.find((o) => o.skill.effect);
        const wounded = friends.some((i) => hp[i] < units[i].hp * 0.65);
        const urgent =
          available.find((o) => o.skill.cleanse && o.targets.some(afflicted)) ??
          (wounded
            ? available.find((o) => o.skill.healing && !o.skill.effect)
            : undefined);
        const useful =
          signature &&
          (!signature.skill.healing ||
            signature.targets.some((i) => !has(i, signature.skill.effect!)));
        // Lead with the established area attack or taunt. Save the other
        // cooldown for the gap, unless the party needs immediate protection.
        const detonate = available.find(
          (o) => o.skill.ignite && o.targets.some((i) => has(i, "burn")),
        );
        const best =
          detonate ??
          ((mages.includes(ids[actor]) || ids[actor] === 67) && useful
            ? signature
            : undefined) ??
          urgent ??
          available
            .filter((o) => o.reactions?.length)
            .sort((a, b) => b.skill.power - a.skill.power)[0] ??
          available.find(
            (o) =>
              o.skill.cooldown &&
              !o.skill.effect &&
              !o.skill.ignite &&
              !o.skill.healing &&
              (o.skill.group || o.skill.taunt || o.skill.weakest),
          ) ??
          (useful ? signature : undefined) ??
          available.find(
            (o) => o.skill.cooldown && !o.skill.effect && !o.skill.ignite,
          ) ??
          available[0];
        const choice = order && "skill" in order ? order : undefined;
        const option = choice ? options[choice.skill] : best;
        const { skill, targets: legal } = option;
        if (actor !== boss || actions % 3 !== 2)
          readyAt[actor][options.indexOf(option)] = round + skill.cooldown;
        // Focus is a preference for this allied action. Never bypass screens,
        // taunts or the target list of the automatically chosen skill.
        const focus =
          order &&
          "focus" in order &&
          !skill.healing &&
          legal.includes(order.focus)
            ? order.focus
            : undefined;
        const mark = deployment?.goal;
        const priority =
          allied &&
          mark?.status === "Open" &&
          mark.type === "Break" &&
          legal.includes(mark.target) &&
          !skill.healing
            ? mark.target
            : undefined;
        const target =
          choice?.target ??
          focus ??
          priority ??
          option.reactions?.[0]?.origin ??
          (skill.healing
            ? legal.reduce((a, b) => (lost(b) > lost(a) ? b : a))
            : skill.weakest
              ? legal.reduce((a, b) => (hp[b] < hp[a] ? b : a))
              : legal[Math.floor(random() * legal.length)]);
        resolve(actor, skill, skill.group ? legal : [target]);
        checkGoal();
        if (!living(!allied).length) return allied;
        if (!living(allied).length) return !allied;
      }
      // Resolve both companies in initiative order. If a charge wipes
      // out a side there is nobody left to receive its reinforcements.
      if (riders[0]?.arrival === round) {
        const speed = (r: Riders) =>
          Math.max(...living(r.friendly).map((i) => stats(i).speed));
        riders.sort((a, b) => speed(b) - speed(a));
        while (riders.length) {
          rideIn(riders.shift()!);
          if (!living(false).length || !living(true).length)
            return !!living(true).length;
        }
        braced.clear();
      }
      // In a tactical assault the company can force the breach before
      // the crews exchange fire at the end of the round.
      if (siege?.gate && line?.wall) {
        bombard(siege);
        if (!living(false).length || !living(true).length)
          return !!living(true).length;
      }
      pulseRune();
      if (round === 2) checkGoal(true);
    }
    // Kingdoms always presents the player's army on the left, even when
    // defending. At the limit the attacker must withdraw from a contested field.
    if (field?.rival && living(true).length && living(false).length) {
      record(
        -1,
        "Round limit · The defenders held for " + maxRounds + " rounds.",
        hp.map(() => 0),
        [],
        {
          round: maxRounds,
          held: true,
          tick: "passive",
        },
      );
      return !!field.defending;
    }
    return !living(false).length;
  }

  function* turns(): Generator<Turn, boolean, Choice | undefined> {
    while (true) {
      const won = yield* clash();
      checkGoal(true);
      // Even an undefended gate must be broken before the keep opens.
      if (
        siege &&
        won === siege.friendly &&
        living(won).length &&
        !living(!won).length
      ) {
        while (siege.gate > 0 && siege.force > 0) {
          round++;
          bombard(siege);
          // Both formations may now be down. An intact capital holds.
          if (!living(won).length) return !won;
        }
      }
      if (!won) return false;
      if (!living(true).length) return false;
      if (!route || !wave || wave === 3) return true;
      if (round >= maxRounds) return false;
      // Preserve wounds, status durations, cooldowns and once-per-battle triggers.
      wave++;
      round++;
      entered = round;
      if (hunt) {
        line = huntRoom(mode, wave, deployment!);
        if (wave === 3 && line && boss >= 0) {
          actions = 2;
          announce();
        }
      }
      taunts.fill(-1);
      extraTurn = -1;
      armEnemies();
      for (const i of living(false)) trigger(i, "opening");
      record(
        -1,
        "Advance to " + route.areas[wave - 1],
        hp.map(() => 0),
        [],
        { advancing: true },
      );
    }
    return false;
  }
  // Keep the individual order records for reports. Playback starts with all
  // deployment effects in place, before a volley, upkeep or first action.
  const openingStep = frames.length - 1;
  const iterator = turns();
  let pending = iterator.next();
  return {
    frames,
    openingStep,
    runes,
    ...(field?.drake ? { labels: names } : {}),
    vault: !!floor,
    skirmish: !!line,
    route,
    gear,
    spent,
    ids,
    venue: field?.venue,
    hard: hardTrial(save, mode),
    mode,
    units,
    deployment,
    get canShift() {
      return (
        !!deployment && !line && !vault() && !pending.done && shifted !== round
      );
    },
    reposition(cell: number) {
      if (!deployment || line || vault() || pending.done || shifted === round)
        return false;
      const i = pending.value.actor,
        old = deployment.slots.slice(0, 4);
      const other = old.indexOf(cell);
      if (other === i || (other >= 0 && (!hp[other] || has(other, "freeze"))))
        return false;
      const next = moveSlot(old, i, cell);
      if (!valid(next)) return false;
      deployment.slots.splice(0, 4, ...next);
      shifted = round;
      return true;
    },
    get turn() {
      return pending.done ? undefined : pending.value;
    },
    get won() {
      return pending.done === true && pending.value;
    },
    advance(choice?: Choice) {
      if (pending.done) throw new Error("Battle has ended");
      if (choice && "signal" in choice) {
        const index = riders.findIndex((r) => r.friendly && !r.locked);
        const s = choice.signal;
        if (
          !line ||
          index < 0 ||
          !s ||
          typeof s.relief !== "boolean" ||
          !openLane(line, s.column)
        )
          throw Error("No cavalry available for that column");
        const plan = {
          ...riders[index],
          column: s.column,
          relief: s.relief,
          locked: true,
        };
        riders[index] = plan;
        record(
          -1,
          names[plan.leader] +
            " · " +
            (plan.relief ? "Relief" : "Charge") +
            " · Column " +
            (plan.column + 1),
          hp.map(() => 0),
          [],
          { tick: "passive" },
        );
        return;
      }
      if (
        choice &&
        "walk" in choice &&
        !pending.value.moves?.includes(choice.walk)
      )
        throw Error("Unreachable hex");
      if (
        choice &&
        "crew" in choice &&
        (!pending.value.crew || choice.crew !== true)
      )
        throw Error("No crew available");
      if (choice && "guard" in choice && !pending.value.moves)
        throw Error("Cannot brace here");
      if (choice && "skill" in choice) {
        const option = pending.value.options[choice.skill];
        if (
          !option ||
          option.remaining ||
          !option.targets.includes(choice.target)
        )
          throw new Error("Invalid skill or target");
      }
      pending = iterator.next(choice);
    },
  };
}

export function simulate(
  save: Save,
  stage: number,
  random = Math.random,
  mode: Mode = "Campaign",
  route = approach(mode) ?? null,
): Fight {
  const battle = createBattle(save, stage, random, mode, route);
  while (battle.turn) battle.advance();
  return { frames: battle.frames, ids: battle.ids, won: battle.won };
}
