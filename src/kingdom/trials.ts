import {
  adventure,
  inherited,
  identifyBooks,
  storyFoes,
  finaleOrders,
} from "./campaignStories";
import { trialRune, type Rune } from "../contests";
import { inscriptions } from "./treasure";
import type { FieldOrder } from "../combat";
import {
  oathForms,
  type OathId,
  awardPartyXp,
  flamus,
  fresh,
  heroes,
  makeTreasure,
  names,
  ranks,
  roles,
  weaponFor,
  xpAtLevel,
  type Gear,
  type Save,
} from "../game";
import { designs, makeJewel } from "../gems";
import { encounter } from "../modes";
import { activeId } from "./armies";
import { randomFor } from "./land";
import { seedKey, type Side } from "./realms";
import {
  credit,
  division,
  divisions,
  landmarks,
  report,
  venueName,
  type RealmRecord,
  type Trial,
} from "./renown";
import type { World, Spoils } from "./world";

export const circuits = [
  "Iron Wolves",
  "Crimson Lances",
  "Seven Veils",
  "Winter Guard",
  "Thorn Company",
];
const styles = [
  ["Guardian", "Reaver", "Ranger", "Cleric"],
  ["Reaver", "Reaver", "Ranger", "Cleric"],
  ["Guardian", "Reaver", "Cleric", "Cleric"],
  ["Guardian", "Guardian", "Ranger", "Cleric"],
  ["Guardian", "Reaver", "Ranger", "Ranger"],
];
export function challenger(w: World, rank: number, week = 0) {
  const rand = randomFor(seedKey([w.seed, w.chapter, rank, week].join("/")));
  const style = Math.floor(rand() * styles.length),
    lv = 1 + Math.floor(((100 - rank) * 29) / 99);
  const rival = fresh();
  rival.gear = [];
  rival.team = [];
  for (const role of styles[style]) {
    const pool = heroes.filter(
      (id) =>
        !rival.team.includes(id) &&
        roles[id] === role &&
        ranks[id] <= Math.min(5, 2 + Math.floor((100 - rank) / 20)) &&
        ranks[id] >= Math.max(0, Math.floor((100 - rank) / 25) - 1),
    );
    const id = pool[Math.floor(rand() * pool.length)];
    rival.team.push(id);
    rival.xp[id] = xpAtLevel(rival, lv);
    for (const slot of [6, 0, 1, 2, 3, 4, 5].slice(
      0,
      1 + Math.floor((100 - rank) / 16),
    )) {
      const item: Gear = {
        id: "arena-" + rank + "-" + id + "-" + slot,
        owner: id,
        slot,
        set: [0, 1, 6, 7, 4][style],
        tier: 1 + Math.floor((100 - rank) / 25),
        plus: Math.floor((100 - rank) / 8),
        rank: division(rank) > 3 ? 4 : division(rank),
        main: slot === 6 ? 1 : slot === 0 ? 0 : 2,
        subs: [],
        ...(slot === 6 ? { weapon: weaponFor(id) } : {}),
      };
      rival.gear.push(item);
    }
  }
  rival.roster = [...rival.team];
  return {
    rival,
    lv,
    style,
    formation: [
      [1, 0, 2, 4],
      [1, 3, 4, 5],
      [0, 2, 3, 5],
      [0, 1, 2, 4],
      [0, 3, 2, 5],
    ][style],
    foes: rival.team,
    title: "#" + rank + " · " + circuits[style] + " · " + names[rival.team[0]],
    boss: false,
  };
}
export const towerZones = [
  "Drowned vaults",
  "Hall of embers",
  "Frostbound spires",
  "Night gardens",
  "Celestial court",
];
export const floors = (n: number) =>
  towerZones[Math.min(4, Math.floor((n - 1) / 20))];
export const mythicalChance = (floor: number) =>
  floor === 100 ? 100 : floor / 10;
export const trialLimit = [100, 1, 12, 12, 12, 12, 12, 12, 2];
export const progress = (r: RealmRecord, i: number) =>
  i === 0
    ? r.floor
    : i === 1
      ? r.rank
      : i === 7
        ? r.cave
        : i === 8
          ? r.dragon
          : r.chapters[i - 2];
export const season = (w: World) => Math.ceil(w.day / 7);
export const boutsLeft = (w: World, r: RealmRecord) =>
  3 - (r.actionDay === w.day ? r.bouts : 0);
export const busy = (w: World, s: Side) =>
  w.renown![s].actionDay === w.day &&
  w.renown![s].expeditions.includes(activeId(w.sides[s]));
export function restriction(
  w: World,
  s: Side,
  i: number,
  special?: Trial["special"],
) {
  const r = w.renown?.[s],
    p = w.sides[s];
  if (!r || w.pending || w.winner !== undefined || w.depths?.party)
    return "Orders unavailable";
  if (!r.discovered.includes(i))
    return "Travel to " + w.map[landmarks(s)[i]].name;
  if (p.save.team.length !== 4) return "Assign four knights";
  if (
    r.actionDay === w.day &&
    p.save.team.some((id) => r.veterans?.includes(id)) &&
    !(i === 1 && r.arenaArmy === activeId(p))
  )
    return "Company committed until dawn";
  if (!special && progress(r, i) === trialLimit[i]) return "Completed";
  if (special && i !== 1) return "Arena only";
  if (i === 1) {
    if (busy(w, s) && r.arenaArmy !== activeId(p))
      return "Company committed until dawn";
    if (
      r.actionDay === w.day &&
      r.arenaArmy !== undefined &&
      r.arenaArmy !== activeId(p)
    )
      return "Another company entered today";
    if (boutsLeft(w, r) <= 0) return "Three contests used today";
    if (special === "tournament" && r.tournament === season(w))
      return "Tournament entered this week";
    if (special === "defence" && (r.best === 100 || r.defended === season(w)))
      return "No challenger this week";
  } else if (busy(w, s)) return "Company committed until dawn";
  if (i === 7 && r.cave >= 3 && !r.works.includes(0))
    return "Build the underground settlement";
  if (i === 7 && r.cave >= 8 && !r.works.includes(2))
    return "Build the deep lift";
  return "";
}
export function preview(
  r: RealmRecord,
  i: number,
  special?: Trial["special"],
): Trial {
  return {
    venue: i,
    step:
      i === 1
        ? Math.max(1, Math.min(100, r.rank + (special === "defence" ? 1 : -1)))
        : progress(r, i) + 1,
    special,
  };
}
export function enterTrial(
  w: World,
  s: Side,
  i: number,
  choice?: 0 | 1,
  special?: Trial["special"],
) {
  if (!Number.isInteger(i) || i < 0 || i > 8 || restriction(w, s, i, special))
    return false;
  const r = w.renown![s],
    trial = preview(r, i, special);
  if (i >= 2 && i <= 6 && trial.step === 5) {
    if (choice !== 0 && choice !== 1) return false;
    trial.choice = choice;
  }
  if (r.actionDay !== w.day) {
    r.actionDay = w.day;
    delete r.arenaArmy;
    r.bouts = 0;
    r.expeditions = [];
    r.veterans = [];
  }
  r.veterans = [...new Set([...(r.veterans ?? []), ...w.sides[s].save.team])];
  if (i === 1) {
    if (!r.bouts) {
      r.arenaArmy = activeId(w.sides[s]);
      r.expeditions.push(r.arenaArmy);
    }
    r.bouts++;
    if (special === "tournament") r.tournament = season(w);
    if (special === "defence") r.defended = season(w);
  } else r.expeditions.push(activeId(w.sides[s]));
  identifyBooks(w, s);
  w.pending = { attacker: s, type: "neutral", at: landmarks(s)[i], trial };
  return true;
}
const retinues = [
  [14, 13, 12, 18],
  [52, 56, 50, 49],
  [14, 58, 12, 18],
  [52, 54, 50, 53],
  [58, 54, 56, 57],
  [52, 14, 56, 53],
];
const patrons = [18, 51, 66, 65, 67, 55];
export function opposition(
  w: World,
  s: Side,
  t: Trial,
): {
  foes: number[];
  lv: number;
  boss: boolean;
  title: string;
  rival?: Save;
  formation?: number[];
  rune?: Rune;
  orders?: FieldOrder[];
} {
  const { venue: i, step: n } = t,
    r = w.renown![s];
  if (i === 0) {
    const floor = encounter(w.sides[s].save, "Tower", n - 1);
    return {
      ...floor,
      ...(w.grand ? { rune: trialRune(n) } : {}),
      title: floors(n) + " · " + floor.title,
      lv: 1 + Math.floor((n - 1) * 0.34),
    };
  }
  if (i === 1) {
    const a = challenger(w, n, t.special ? season(w) : 0);
    return {
      ...a,
      ...(w.grand ? { rune: trialRune(n, a.style) } : {}),
      title:
        (t.special === "defence"
          ? "Defence · "
          : t.special
            ? "Tournament · "
            : "Arena · ") + a.title,
    };
  }
  if (i === 8)
    return {
      foes: [16],
      lv: n === 1 ? 6 : 26,
      boss: true,
      title: n === 1 ? "Ashwing" : "Black Ashwing",
    };
  const k = i - 2,
    branch = t.choice ?? r.choices[k] ?? 0,
    final = n === 12;
  const title = venueName(w, s, i) + " · " + n + "/12";
  const lv = 1 + Math.floor((n - 1) * 0.63) + [0, 4, 7, 11, 15, 4][k];
  if (i <= 6 && !inherited(w, s, k)) {
    const a = adventure(w, s, k);
    return {
      foes: storyFoes(a, k, n, branch),
      lv,
      boss: final,
      title: final ? title + " · " + names[a.boss] : title,
      orders: final ? finaleOrders(a, branch) : undefined,
    };
  }
  // Old saves can include an unresolved encounter with the original formation.
  const foes = retinues[k].slice();
  if (final) foes.splice(1, 2, patrons[k]);
  else {
    foes[(n + 1) % 3] =
      retinues[(k + n + (branch === 1 ? 2 : 0)) % 6][(n + 1) % 3];
    if (n % 4 === 0) foes[1] = [7, 25, 54, 61, 60, 55][k];
    if (n <= 3) foes.pop();
  }
  return {
    foes,
    lv,
    boss: final,
    title,
  };
}
function recruit(save: Save, id: number) {
  if (save.roster.includes(id)) {
    save.trainingXp = (save.trainingXp ?? 0) + 1000;
    return names[id] + " · duplicate, +1,000 training XP";
  }
  save.roster.push(id);
  save.xp[id] = xpAtLevel(
    save,
    Math.max(
      1,
      Math.min(
        20,
        1 + Math.floor(save.team.reduce((n, j) => n + save.xp[j], 0) / 800),
      ),
    ),
  );
  return names[id] + " joined your court";
}
export function settleTrial(
  w: World,
  s: Side,
  t: Trial,
  won: boolean,
  random = Math.random,
) {
  const r = w.renown![s],
    p = w.sides[s],
    save = p.save,
    { venue: i, step: n } = t;
  identifyBooks(w, s);
  const title = opposition(w, s, t).title;
  delete w.pending;
  if (!won) {
    if (t.special === "defence") r.rank = Math.min(100, r.rank + 1);
    r.lost = i;
    report(w, s, "Lost · " + title, false);
    return;
  }
  delete r.lost;
  const prize: Spoils = { gold: 40, xp: 22, gems: 10, ore: 1 };
  const item = (g: Gear) => {
    save.gear.unshift(g);
    prize.item = g.id;
  };
  const awaken = (id: OathId, reward?: Gear) => {
    if (!save.roster.includes(id)) recruit(save, id);
    if (!save.oaths?.includes(id)) (save.oaths ??= []).push(id);
    const form = oathForms[id];
    prize.honour = names[id] + " · " + form.name + " · " + form.description;
    report(w, s, prize.honour);
    item(
      reward ?? {
        ...makeTreasure("sunderspark", 4),
        regalia:
          id === 10
            ? "Meridian"
            : id === 7
              ? "Fell Standard"
              : "Crown of Cinders",
        inscription: {
          key: id === 7 ? "ward" : id === 10 ? "axe" : "cinder",
          value: id === 7 ? 12 : id === 10 ? 21 : 24,
          source: form.name,
        },
      },
    );
  };
  const grant = (id: number) => {
    prize.honour = recruit(save, id);
    report(w, s, prize.honour);
  };
  if (i === 0) {
    r.floor = n;
    const boss = n % 10 === 0;
    credit(w, s, boss ? "guardian" : "floor", n, "Tower floor " + n);
    prize.gems = boss ? 500 : 15;
    if (boss) {
      item(
        n % 20 === 0
          ? {
              ...makeTreasure(
                n % 40 ? "signet" : "reliquary",
                Math.min(4, 2 + Math.floor(n / 40)),
              ),
              regalia: "Nightglass",
              inscription: {
                key: "hunter",
                value: 18,
                source: "Spiral Tower · " + n,
              },
            }
          : makeJewel(
              designs[(n / 10) % designs.length],
              Math.min(4, 2 + Math.floor(n / 40)),
            ),
      );
      if (n === 100 || random() * 100 < mythicalChance(n)) grant(flamus);
    } else if (n % 5 === 0)
      item(
        makeJewel(
          designs[(n / 5) % designs.length],
          Math.min(4, 2 + Math.floor(n / 40)),
        ),
      );
  } else if (i === 1) {
    prize.gold = 65;
    prize.xp = 12;
    prize.gems = 5;
    if (t.special) {
      r.influence += t.special === "defence" ? 2 : 5;
      prize.gems = t.special === "defence" ? 40 : 120;
      if (t.special === "tournament")
        item(
          makeJewel(
            designs[season(w) % designs.length],
            2 + Math.min(2, division(r.best)),
          ),
        );
      report(w, s, "Won " + title);
    } else {
      const tier = division(n),
        prior = division(r.best);
      r.rank = n;
      r.best = Math.min(n, r.best);
      if (tier > prior) {
        r.influence += tier;
        credit(w, s, "division", tier, divisions[tier] + " · #" + n);
        if (tier === 1) prize.gems = 200;
        if (tier === 2) grant(7);
        if (tier === 3) grant(38);
        if (tier === 4) awaken(48);
        if (tier === 5) item(makeTreasure("coalheart", 4));
        if (tier === 6) {
          awaken(10);
          r.champion = [...save.team];
        }
      }
    }
  } else if (i === 8) {
    r.dragon = n;
    credit(w, s, "dragon", n, title);
    item(makeTreasure(n === 1 ? "signet" : "coalheart", n === 1 ? 2 : 4));
  } else if (i === 7) {
    r.cave = n;
    r.amber += n % 4 === 0 ? 6 : 2;
    prize.ore += n;
    if (n % 4 === 0)
      item(
        makeTreasure(
          n === 4 ? "sunderspark" : n === 8 ? "rimewall" : "reliquary",
          2 + n / 4 - 1,
        ),
      );
    if (n === 12) credit(w, s, "quest", "depths", "Treaty of the Deep");
  } else {
    const k = i - 2;
    r.chapters[k] = n;
    if (t.choice !== undefined) r.choices[k] = t.choice;
    if (n >= 5) {
      if (r.choices[k] === 1) prize.ore += 4;
      else prize.gems += 25;
    }
    prize.xp = 55;
    if (n === 12) {
      const a = adventure(w, s, k);
      if (a.relic) {
        const [regalia, key, glyph] = a.relic;
        if (k === 4 && random() < 0.25) grant(flamus);
        const reward: Gear = {
          ...makeTreasure(key, 4, random),
          regalia,
          inscription: {
            key: glyph,
            value: inscriptions[glyph][2],
            source: a.title,
          },
        };
        if (a.recruit === 7) awaken(7, reward);
        else {
          if (a.recruit !== undefined) grant(a.recruit);
          item(reward);
        }
      } else {
        if (k === 0) grant(11);
        if (k === 1) item(makeTreasure("thornwake", 4));
        if (k === 2) awaken(7);
        if (k === 3) item(makeTreasure("rimewall", 4));
        if (k === 4) {
          if (random() < 0.25) grant(flamus);
          else item(makeTreasure("reliquary", 4));
        }
      }
      credit(w, s, "adventure", k, a.title);
    }
  }
  save.gold += prize.gold;
  save.shards += prize.gems;
  save.ore = (save.ore ?? 0) + prize.ore;
  awardPartyXp(save, prize.xp);
  return prize;
}
