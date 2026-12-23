import {
  rollEquipment,
  weaponFor,
  weaponSlot,
  weaponNames,
  type Weapon,
} from "../game";
import { companyAt } from "./armies";
import { sign } from "./diplomacy";
import { garethLetters, type GarethEnding } from "./garethLines";
import type { World } from "./world";

// The three fixed capital roads in grandMap. The outer Epic regions append sites.
export const tracks = { trace: 87, warn: 93, hunt: 72 } as const;
type Route = "warn" | "hunt";
export type Milestone = {
  start: number;
  state: "trace" | "fork" | Route | GarethEnding;
  route?: Route;
  weapon?: Weapon;
  teams?: number;
};

export function garethAvailable(w: World) {
  return !!(
    w.chapter === 2 &&
    w.grand &&
    w.winter &&
    w.council &&
    !w.reign?.rival &&
    w.day >= 2 &&
    w.map[tracks.trace]?.kind === "G" &&
    w.map[tracks.warn]?.kind === "W" &&
    w.map[tracks.hunt]?.kind === "B"
  );
}
export function garethEnding(w: World) {
  const state = w.milestone?.state;
  if (state && Object.hasOwn(garethLetters, state))
    return state as GarethEnding;
}
export function garethTarget(w: World) {
  const state = w.milestone?.state;
  if (state === "trace" || state === "warn" || state === "hunt")
    return tracks[state];
}
export const lastNight = (w: World) => (w.milestone?.start ?? w.day) + 6;
export const ropeTeams = (w: World) =>
  w.milestone?.state === "safe" ? (w.milestone.teams ?? 0) : 0;
const note = (w: World, line: string) => {
  w.log.unshift("Day " + w.day + " · Gareth · " + line);
  if (w.log.length > 60) w.log.length = 60;
};

export function searchRoad(w: World, at: number) {
  const m = w.milestone;
  if (
    !m ||
    w.winner !== undefined ||
    w.day > lastNight(w) ||
    garethTarget(w) !== at
  )
    return;
  const party = companyAt(w.sides[0], at);
  if (!party?.team.length) return;
  if (m.state === "hunt") {
    if (w.map[at].next <= w.day) return;
    const type = weaponFor(party.team[0]);
    if (!type) return;
    m.state = "taken";
    m.weapon = type;
    w.sides[0].save.gear.push(rollEquipment(weaponSlot, 7, 4, 3, type));
    note(
      w,
      "The toll keeper surrendered. Epic Glacier " +
        weaponNames[type] +
        " added to the armory.",
    );
  } else if (w.map[at].owner === 0) {
    if (m.state === "trace") {
      m.state = "fork";
      note(w, "The wolf has three teeth. Choose a trail at the council.");
    } else if (m.state === "warn") {
      m.state = "safe";
      m.teams = 2;
      note(
        w,
        "Eleven sleds escaped. The next two pass openings cost no wood or stone.",
      );
    }
  }
}

export function snowDawn(w: World) {
  const m = w.milestone;
  if (!m || w.winner !== undefined || garethEnding(w) || w.day <= lastNight(w))
    return;
  m.state = "late";
  note(w, "Snow has covered both trails.");
}

export function decideTrail(w: World, choice: "trace" | Route) {
  if (
    !garethAvailable(w) ||
    w.pending ||
    w.winner !== undefined ||
    w.depths?.party
  )
    return false;
  if (choice === "trace") {
    if (w.milestone || blockedTrail(w)) return false;
    w.milestone = { start: w.day, state: "trace" };
    sign(w, 0, 1, "Truce");
    note(
      w,
      "White flags until dawn on day " +
        (lastNight(w) + 1) +
        ". Find the stone at " +
        w.map[tracks.trace].name +
        ".",
    );
  } else {
    if (
      w.milestone?.state !== "fork" ||
      w.day > lastNight(w) ||
      (choice !== "warn" && choice !== "hunt")
    )
      return false;
    w.milestone.route = choice;
    w.milestone.state = choice;
    note(
      w,
      (choice === "warn"
        ? "Warn the sleds at "
        : "Pursue the toll keeper at ") +
        w.map[tracks[choice]].name +
        ".",
    );
  }
  // An army already standing on a secured site need not walk off and back.
  searchRoad(w, tracks[choice]);
  return true;
}
export function blockedTrail(w: World) {
  return Object.values(tracks).find(
    (i) => (w.map[i].owner ?? 0) !== 0 || companyAt(w.sides[1], i),
  );
}

export function validMilestone(w: World) {
  const m = w.milestone;
  if (m === undefined) return true;
  if (
    !m ||
    !garethAvailable(w) ||
    !Number.isSafeInteger(m.start) ||
    m.start < 2 ||
    m.start > w.day ||
    (m.route !== undefined && m.route !== "warn" && m.route !== "hunt") ||
    (m.state !== "safe" && m.teams !== undefined) ||
    (m.state !== "taken" && m.weapon !== undefined)
  )
    return false;
  if (m.state === "late") return w.day > lastNight(w);
  if (m.state === "safe")
    return m.route === "warn" && [0, 1, 2].includes(m.teams!);
  if (m.state === "taken")
    return (
      m.route === "hunt" &&
      typeof m.weapon === "string" &&
      Object.hasOwn(weaponNames, m.weapon)
    );
  if (w.day > lastNight(w)) return false;
  if (m.state === "trace" || m.state === "fork") return m.route === undefined;
  return (m.state === "warn" || m.state === "hunt") && m.route === m.state;
}
