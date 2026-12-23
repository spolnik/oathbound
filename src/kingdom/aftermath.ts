import { campaignFor } from "./counterclaim";
import { heal } from "./injuries";
import {
  canEquip,
  equip,
  isHero,
  makeGear,
  names,
  ranks,
  weaponFor,
  weaponOf,
  weaponSlot,
} from "../game";
import { armies, companyAt, reserves } from "./armies";
import { strongholds } from "./citadels";
import { readSociety, society } from "./economy";
import { boardFor, range } from "./land";
import { home, type Side } from "./realms";
import { welcomeRecruit } from "./tavern";
import type { World } from "./world";

export function refuge(w: World, side: Side, at: number) {
  if (!w.grand) return home[side];
  const board = boardFor(w, true);
  const dist = (i: number) => range(board.at(i), board.at(at), board.cols);
  return strongholds(w, side)
    .filter(
      (i) =>
        i === home[side] ||
        (i !== at && !w.sides.some((p) => !p.court?.fallen && companyAt(p, i))),
    )
    .sort((a, b) => dist(a) - dist(b))[0];
}

// Draw from the armory first. A knight can claim a free levy kit only once.
export function refit(w: World, side: Side, stripped: Set<number>) {
  const p = w.sides[side],
    save = p.save;
  let fitted = 0;
  for (const id of stripped) {
    if (!save.roster.includes(id) || save.away?.includes(id)) continue;
    const issued = p.levy?.includes(id);
    for (const slot of [weaponSlot, 2, 0, 1, 3, 4, 5]) {
      if (
        (slot === weaponSlot && !weaponFor(id)) ||
        save.gear.some((g) => g.owner === id && g.slot === slot)
      )
        continue;
      const spare = save.gear
        .filter(
          (g) =>
            g.owner === null &&
            !g.locked &&
            !g.corruption &&
            g.slot === slot &&
            (slot !== weaponSlot || weaponOf(g)) &&
            canEquip(g, id),
        )
        .sort(
          (a, b) => b.tier - a.tier || b.rank - a.rank || b.plus - a.plus,
        )[0];
      if (!spare && (issued || (slot !== weaponSlot && slot !== 2))) continue;
      const piece = spare ?? makeGear(slot, 0, 1, 0, weaponFor(id));
      if (!spare) {
        save.gear.push(piece);
        if (!p.levy?.includes(id)) (p.levy ??= []).push(id);
      }
      equip(save, piece, id);
      fitted++;
    }
  }
  return fitted;
}
export type Parley = { id: number; until: number; shaken: boolean };
export type Terms = "mercy" | "ransom" | "recruit";
export function parley(w: World) {
  if (!w.grand || w.winner !== undefined || w.parley) return;
  const [player, rival] = w.sides;
  const eligible = rival.save.team.filter(
    (i) => isHero(i) && i !== campaignFor(w).rival[0] && ranks[i] < 5,
  );
  const id = eligible.sort(
    (a, b) =>
      Number(player.save.roster.includes(a)) -
        Number(player.save.roster.includes(b)) || ranks[b] - ranks[a],
  )[0];
  if (id === undefined) return;
  const shaken = readSociety(w, 1).loyalty < 65 || !!w.spared?.includes(id);
  w.parley = { id, until: w.day + 2, shaken };
  return (
    names[id] + " requests safe passage. Decide by day " + w.parley.until + "."
  );
}
export function concessions(w: World) {
  const offer = w.parley;
  if (!offer || w.pending || w.winner !== undefined || w.day > offer.until)
    return;
  const [p, r] = w.sides,
    { id, shaken } = offer;
  const company = armies(r).find((a) => a.team.includes(id));
  const short = company?.team.length === 1 && !reserves(r).length;
  const price = 500 + 250 * ranks[id];
  const reason = p.save.roster.includes(id)
    ? "Already in your service."
    : !shaken
      ? "Still loyal. Spare this captain and meet again, or drive rival loyalty below 65."
      : !company || short
        ? "The captain cannot leave their post."
        : w.hall?.sworn === undefined && w.hall?.oaths?.includes(id)
          ? "Bound to a Legendary oath."
          : undefined;
  return { id, price, reason, ransom: Math.min(450, r.save.gold), company };
}
export function settleTerms(w: World, choice: Terms) {
  const t = concessions(w);
  if (!t) return false;
  const [p, r] = w.sides,
    { id, ransom, price, company } = t;
  let outcome = "";
  if (choice === "mercy") {
    if (!w.spared?.includes(id)) (w.spared ??= []).push(id);
    const folk = society(w, 0);
    folk.loyalty = Math.min(100, folk.loyalty + 10);
    outcome = " received safe passage. Your people remember the mercy shown.";
  } else if (choice === "ransom") {
    if (!ransom) return false;
    p.save.gold += ransom;
    r.save.gold -= ransom;
    outcome =
      " paid " + ransom + " gold from the rival treasury for safe passage.";
  } else if (choice === "recruit") {
    if (!company || t.reason || p.save.gold < price) return false;
    p.save.gold -= price;
    r.save.gold += price;
    const replacement = reserves(r).sort(
      (a, b) => r.save.xp[b] - r.save.xp[a],
    )[0];
    company.team.splice(
      company.team.indexOf(id),
      1,
      ...(replacement === undefined ? [] : [replacement]),
    );
    for (const g of r.save.gear) if (g.owner === id) equip(r.save, g, null);
    r.save.roster = r.save.roster.filter((i) => i !== id);
    if (r.save.builds) {
      delete r.save.builds.paths[id];
      for (const g of r.save.builds.stones)
        if (g.owner === id) {
          delete g.owner;
          delete g.skill;
        }
    }
    const old = [...p.save.roster];
    p.save.roster.push(id);
    welcomeRecruit(p, old, w, "parley");
    p.save.xp[id] = Math.max(p.save.xp[id], r.save.xp[id]);
    r.save.xp[id] = 0;
    heal(r, id);
    outcome =
      " swore allegiance to you. You paid " +
      price +
      " gold for release from service.";
  } else return false;
  delete w.parley;
  w.log.unshift("Day " + w.day + " · " + names[id] + outcome);
  w.log.length = Math.min(60, w.log.length);
  return true;
}
