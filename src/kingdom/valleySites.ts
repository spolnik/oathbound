import { roadSeals } from "./capital";
import { readSociety, type House } from "./economy";
import { duration, wonderOf, wonderCut } from "./wonders";
import { names } from "../game";
import { halls } from "../modes";
import { hallIndex } from "./land";
import { localYield } from "./supply";
import { keepId } from "./buildingLevel";
import { repairDays, repairReport } from "./capitalRepairs";
import { home, sites, campaign, production } from "./realms";
import type { World, navigation } from "./world";
import { roadBadge, ferryFare, ferryStatus } from "./ironhold";
import { stories, destination } from "./valleys";
import { knownLetters, addresses } from "./letters";
import { learned, lights, nextToll } from "./blackwood";
import { openPass, passes, switchDay, signalNames } from "./winter";
import { houses, courtName, seatIndex, greenRoads, roadFare } from "./emerald";
import { lines } from "./karth";
import { clans, belfry, wings, sky, freed, wind } from "./cinder";
import { landmarks, venueName, district, regions, thresholds } from "./renown";
import { progress, trialLimit } from "./trials";
import { activeCrisis, crises } from "./crises";
import { castleTown } from "./citadels";
import { banners, lostBanner } from "./lostBanners";
import { cargo } from "./warfare";
import { siteBoss } from "./tales";

export type Building =
  | "mill"
  | "abbey"
  | "ferry"
  | "council"
  | "granary"
  | "bell"
  | "shrine"
  | "beacon"
  | "refuge"
  | "pass"
  | "oak"
  | "spring"
  | "hall"
  | "lift"
  | "clan"
  | "belfry"
  | "tower"
  | "arena"
  | "library"
  | "underkeep"
  | "shrineDragon"
  | "lair"
  | "cathedral"
  | "crypt"
  | "forge"
  | "fort";
export const memorials = [
  "Crown of the Ford",
  "Vigil Bell",
  "Three Beacons",
  "Evergreen Bough",
  "Hammer of the Deep",
  "Ember Chalice",
] as const;
export const dedications = [
  "The smiths cast the crown from bent stirrups. Each point remembers a rider who held the ford.",
  "The last bell fell silent under the dead. Its replacement rings once at dusk for every empty chair.",
  "Three families kept fires on the ridge until the last cart crossed the ice. Their lights still mark the road.",
  "When the roof fell, a sapling took root among the rafters. The carpenters left a place for its branches.",
  "The last shift dug twelve people out of the cellar. The miners hung their foreman’s hammer above the gate.",
  "Each household brought one coal to the square. By nightfall every hearth in town was burning again.",
];
export type Sight = {
  wallRepair?: number;
  town?: { hall: boolean; memorial: (typeof memorials)[number] };
  wonder?: { house: House; stage: number; fort: boolean };
  id: number;
  name: string;
  title: string;
  notes: string[];
  building?: Building;
  accent?: number;
  glowing?: boolean;
  sealed?: string;
  venue?: number;
  venueTitle?: string;
  record?: string;
  estate?: {
    stage: "ruins" | "framing" | "restored" | "intact";
    supply: "cut" | "linked" | "local" | "foreign";
    fortified: boolean;
    scorchedOn?: number;
  };
  urgent?: boolean;
  chapter?: boolean;
  hunt?: boolean;
  tower?: number;
};
type Chart = ReturnType<typeof navigation>;

// Only annotate sites already known to this player. Keep venue, regional
// quest and underlying estate together even when all three share a gate.
export function valleySites(
  w: World,
  nav: Chart,
  visible: number[],
  lit?: Uint8Array,
) {
  const p = w.sides[0],
    b = nav.board,
    r = w.renown?.[0],
    war = r ? landmarks(0) : [];
  const results = new Map<number, Sight>();
  const springs = w.emerald && greenRoads(w, 0, b);
  const verses = w.bells && learned(w);
  const letters = new Set(knownLetters(w).flatMap((e) => addresses(w, e)));
  const errands = stories(w).filter((e) => !w.regions?.[e.key]?.close);
  const emergency = activeCrisis(w);
  for (const id of visible) {
    const site = nav.sites.get(id)!;
    const { kind, name } = site;
    const info: Sight = {
      id,
      name,
      title: kind === "C" ? name : sites[kind],
      notes: [],
    };
    const notes = info.notes;
    const mark = (
      title: string,
      building: Building,
      description?: string,
      glowing = false,
      accent?: number,
    ) => {
      Object.assign(info, { title, building, glowing, accent, chapter: true });
      if (description) notes.push(description);
    };
    if (kind === "F") {
      const hall = hallIndex(w.chapter, id, site);
      info.building = (["cathedral", "crypt", "forge"] as const)[hall];
      info.title = halls[hall];
      info.hunt = true;
    }
    if (kind === "D") {
      info.building = "lair";
      info.hunt = true;
    }
    if (kind === "P")
      info.title = nav.areas.has(id) ? "Guarded bridge" : "Open bridge";
    if (
      kind === campaign[w.chapter].aim &&
      !p.seals.includes(id) &&
      w.day >= site.next &&
      !w.cinder
    ) {
      info.chapter = true;
      notes.push("Campaign seal");
    }
    if (castleTown(w.chapter, id)) mark("Castle town", "fort");
    if (w.mandate?.sites.includes(id)) mark("Western seat", "fort");
    if (w.marches?.sites.includes(id)) mark("Frontier keep", "fort");
    if (w.road) {
      const opening = w.opening;
      const grain = w.road.supply.findIndex((list) => list.includes(id));
      if (w.road.seats.includes(id)) mark("Council seat", "council");
      else if (grain >= 0)
        mark(
          site.owner === 1 - grain && site.fortified
            ? "Siege camp"
            : grain
              ? "Royal grain"
              : "Ironhold grain",
          "granary",
        );
      if (opening?.abbey === id) mark("Abbey", "abbey");
      if (opening?.mill === id)
        mark(
          "River mill",
          "mill",
          opening.millChoice === "lumber" ? "Timber works" : undefined,
        );
      const badge = roadBadge(w, id);
      if (badge === "Ferry")
        mark("Ferry", "ferry", ferryStatus(w, 0) + " · " + ferryFare + " MP");
      else if (badge && badge !== "Mill") {
        notes.push(badge);
        info.chapter = true;
      }
      for (const e of errands)
        if (destination(w, e) === id) {
          notes.push(e.title);
          info.chapter = true;
        }
    }
    if (letters.has(id)) {
      notes.push("Letter");
      info.chapter = true;
    }
    if (w.bells) {
      const bells = w.bells,
        fire = bells.fires[id];
      if (id === bells.source)
        mark(
          "Buried bell",
          "bell",
          lights(bells) + "/3 fires · Toll day " + nextToll(w),
          true,
          0xa784ff,
        );
      if (bells.shrines.includes(id))
        mark(
          "Sanctuary",
          "shrine",
          fire
            ? fire === "dawn"
              ? "Dawn flame"
              : "Shadow flame"
            : verses?.has(id)
              ? "Verse learned"
              : "Seek the verse",
          !!fire,
          fire === "shadow" ? 0xb482ff : 0xffc15e,
        );
      if (bells.risen.includes(id)) {
        notes.push("Risen");
        info.urgent = true;
      }
    }
    w.winter?.lanes.forEach((lane, i) => {
      if (id === lane.bridge)
        mark(
          openPass(w, id) ? name : "Snowbound",
          "pass",
          (openPass(w, id) ? "Closes" : "Opens") + " day " + switchDay(w, id),
          openPass(w, id),
        );
      if (id === lane.village)
        mark(name, "refuge", passes[i] + " sleds · " + signalNames[lane.stage]);
      if (lane.beacons.includes(id)) {
        const lit = p.seals.includes(id);
        mark(
          lit ? "Beacon lit" : "Signal tower",
          "beacon",
          passes[i] + " pass",
          lit,
          0xff9838,
        );
      }
    });
    if (w.emerald) {
      const i = seatIndex(w, id);
      if (id === w.emerald.tree)
        mark(
          "Council Oak",
          "oak",
          "Council of the three houses",
          true,
          0xe9cc6c,
        );
      if (i >= 0) {
        const house = houses[i],
          road = w.emerald.roads[i],
          spring = road.spring === id;
        const open = springs!.links.has(b.at(id));
        mark(
          spring ? house.name + " Spring" : courtName(i),
          spring ? "spring" : "hall",
          road.oath + (open ? " · Living road " + roadFare + " MP" : ""),
          open,
          parseInt(house.color.slice(1), 16),
        );
      }
    }
    if (w.karth) {
      const i = w.karth.lifts.indexOf(id);
      if (i >= 0) {
        const line = lines[i % 3] + " line · " + (i < 3 ? "West" : "East");
        if (kind === "C") {
          info.chapter = true;
          notes.push("Mine lift · " + line);
        } else mark("Mine lift", "lift", line, site.owner === 0, 0xffb354);
      }
    }
    if (w.cinder) {
      const i = clans.findIndex((h) => h.at === id);
      if (id === belfry)
        mark(
          "Bell House",
          "belfry",
          freed(w) + "/2 drakes freed",
          freed(w) === 2,
          0xff9f42,
        );
      if (i >= 0) {
        const sworn = w.cinder.sworn.includes(i),
          storm = wind(w.day);
        mark(
          clans[i].name,
          "clan",
          (sworn ? "Sworn" : "Unsworn") +
            (storm.index === i ? " · Storm until day " + storm.until : ""),
          sworn,
          [0xf4ddab, 0xff9a27, 0x68bc99][i],
        );
      }
      w.cinder.bonds.forEach((bond, i) => {
        if (bond.fate) return;
        const drake = sky(w, i);
        if (drake.at !== id) return;
        notes.unshift(wings[i].name + " · Leaves day " + drake.until);
        info.urgent = true;
        info.hunt = true;
      });
    }
    if (
      id === home[0] &&
      w.delivery?.day === w.day &&
      w.map[w.delivery.source]
    ) {
      notes.unshift(
        w.map[w.delivery.source].name +
          " delivered " +
          cargo.gold +
          " gold and " +
          cargo.ore +
          " ore",
      );
      info.urgent = true;
    }
    if (
      kind === "C" &&
      (id === home[0] || (id === home[1] && lit?.[b.at(id)]))
    ) {
      const lord = w.sides[id === home[0] ? 0 : 1];
      const report = repairReport(lord, w.day);
      if (report) {
        notes.unshift(report);
        info.wallRepair = Math.max(
          repairDays(lord, w.day, 6),
          repairDays(lord, w.day, keepId),
        );
        info.urgent = true;
      }
    }
    if (id === home[0] && w.chapter > 0) {
      const total = campaign[w.chapter].target;
      const task = w.cinder ? "Dragon bonds broken" : "Campaign seals";
      notes.push(
        `${task} · ${Math.min(total, roadSeals(w))}/${total} stones lit`,
      );
    }
    if (id === home[0] && p.work) {
      notes.unshift("Building · " + (p.work.ready - w.day) + "d left");
      info.chapter = true;
    }
    const boss = siteBoss(w, id);
    if (boss !== undefined) {
      notes.unshift(names[boss]);
      info.hunt = true;
      info.urgent = true;
    }
    if (emergency?.at === id) {
      notes.unshift(crises[emergency.kind].title);
      info.urgent = true;
    }
    if (p.contract?.stage === "map" && p.contract.target === id) {
      notes.unshift("Treasure");
      info.urgent = true;
    }
    const lost = lostBanner(w, id);
    if (lost) {
      notes.push(banners[lost.banner][1]);
      info.chapter = true;
    }
    const yieldText = production[kind];
    if (yieldText && (site.owner === 0 || lit?.[b.at(id)])) {
      const remaining = (site.repairsUntil ?? 0) - w.day;
      const stage =
        remaining > 1
          ? "ruins"
          : remaining === 1
            ? "framing"
            : site.repairsUntil
              ? "restored"
              : "intact";
      const supply =
        site.owner !== 0
          ? "foreign"
          : !w.grand
            ? "local"
            : nav.supply.isolated.includes(id)
              ? "cut"
              : "linked";
      info.estate = {
        stage,
        supply,
        fortified: !!site.fortified,
        scorchedOn: site.scorchedOn,
      };
      if (supply === "cut") {
        notes.push("Supply cut · " + localYield(kind) + "/day");
        info.urgent = true;
      } else if (supply !== "foreign")
        notes.push(
          (supply === "linked" ? "Supplied · " : "") + yieldText + "/day",
        );
      if (remaining > 0) {
        notes.push(
          (stage === "ruins" ? "Clearing rubble" : "Rebuilding") +
            " · Ready day " +
            site.repairsUntil,
        );
        info.urgent = true;
      } else if (stage === "restored")
        notes.push("Rebuilt day " + site.repairsUntil);
      if (site.scorchedOn) notes.push("Ashwing struck day " + site.scorchedOn);
      if (site.fortified) notes.push("Fortified");
    }
    const index = war.indexOf(id);
    if (r) {
      const region = district(b.at(id) % b.cols, 0, b.cols);
      if (region >= r.opened.length)
        info.sealed =
          regions[region] + " · " + thresholds[region] + " reputation";
      if (index >= 0) {
        info.venue = index;
        info.venueTitle = venueName(w, 0, index);
        const n = progress(r, index),
          found = r.discovered.includes(index);
        info.record = !found
          ? "Unvisited"
          : index === 1
            ? "Rank #" + n
            : index === 0
              ? "Floor " + n + "/100"
              : n + "/" + trialLimit[index] + " cleared";
        if (!info.building || index === 0 || index === 1) {
          info.building =
            index === 0
              ? "tower"
              : index === 1
                ? "arena"
                : index === 7
                  ? "underkeep"
                  : index === 8
                    ? "shrineDragon"
                    : "library";
          info.glowing = found;
        }
        if (index === 0) info.tower = Math.floor(n / 10);
      }
    }
    if (w.wonder?.at === id) {
      const { dawn, side } = w.wonder;
      info.wonder = {
        house: readSociety(w, side).house,
        stage: Math.max(0, duration - (dawn - w.day)),
        fort: !!site.fortified,
      };
      info.urgent = true;
      info.title = wonderOf(w, side)[0];
      notes.unshift(
        (side ? "Capture" : "Defend") +
          " this " +
          sites[site.kind].toLowerCase() +
          (wonderCut(w) ? " · Supply road cut" : " before day " + dawn),
      );
    }
    // Derive this after resolving shared sites. A working venue or chapter
    // landmark keeps its entrance, even when the village changes hands.
    if (
      kind === "V" &&
      info.estate &&
      info.estate.stage !== "intact" &&
      !info.wonder
    ) {
      const hall =
        !info.building ||
        info.building === "fort" ||
        info.building === "council";
      const memorial = memorials[w.chapter];
      info.town = { hall, memorial };
      if (info.estate.stage === "restored") {
        notes.push("Memorial · " + memorial);
        info.chapter = true;
      } else if (hall) {
        notes.push(
          info.estate.stage === "ruins" ? "Hall in ruins" : "Raising the hall",
        );
      }
    }
    results.set(id, info);
  }
  return results;
}
export const heightOf = (s: Sight) =>
  s.wonder
    ? 3.18
    : s.town?.hall
      ? 2.52
      : s.building === "tower"
        ? 3.62
        : s.building === "lair"
          ? 2.35
          : s.building === "forge"
            ? 2.02
            : s.building === "oak"
              ? 2.42
              : s.building === "beacon" ||
                  s.building === "belfry" ||
                  s.building === "cathedral"
                ? 2.21
                : 1.55;
