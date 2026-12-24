import { craft, recipes } from "../forge";
import { equip, obtainableWeapons, weaponFor, weaponSlot } from "../game";
import { armies } from "./armies";
import { strongholds } from "./citadels";
import { prices, readSociety } from "./economy";
import { houseSets } from "./quartermaster";
import type { Side } from "./realms";
import type { World, Lord } from "./world";
import { tiers } from "./town";

export function quartermaster(p: Lord, company: number) {
  const retreat = p.retreats?.[company];
  const lost = retreat?.lost ?? p.fieldLosses?.[company];
  const post = retreat ?? lost?.post;
  if (!lost || !post) return;
  return { lost, at: post.at, squad: post.squad };
}

// A field loss leaves a two-day window at the refuge. Treatment may
// extend the rally buff but never extends the quartermaster's deadline.
export function rearmOffer(
  w: World,
  side: Side,
  company: number,
  minimum: 1 | 2 | 4,
  barter = false,
) {
  const p = w.sides[side],
    r = quartermaster(p, company),
    save = p.save;
  if (
    !r?.lost ||
    r.lost.rearmed ||
    w.pending ||
    w.winner !== undefined ||
    w.depths?.party ||
    w.day > r.lost.day + 2 ||
    (minimum !== 1 && minimum !== 2 && minimum !== 4)
  )
    return;
  const a = armies(p).find((a) => a.id === company);
  if (!a || a.position !== r.at || !strongholds(w, side).includes(r.at)) return;
  const house = readSociety(w, side).house;
  const set = houseSets[house];
  const orders = a.team.flatMap((id) => {
    if (
      !r.squad.includes(id) ||
      !save.roster.includes(id) ||
      save.away?.includes(id)
    )
      return [];
    const worn = save.gear.filter(
      (g) => g.owner === id && g.slot <= weaponSlot,
    );
    if (worn.length >= minimum) return [];
    const weapon = weaponFor(id);
    const slots = [weaponSlot, 2, 0, 1, 3, 4, 5]
      .filter(
        (slot) =>
          (slot !== weaponSlot ||
            (weapon && obtainableWeapons.includes(weapon))) &&
          !worn.some((g) => g.slot === slot),
      )
      .slice(0, minimum - worn.length);
    // Complete the court's pair before the Vitality pair. Duplicate
    // special effects would otherwise waste both of the extra pieces.
    const need = Math.max(0, 2 - worn.filter((g) => g.set === set).length);
    return slots.map((slot, i) => ({ id, slot, set: i < need ? set : 2 }));
  });
  if (!orders.length) return;
  const recipe = recipes[0];
  const ore = recipe.ore * orders.length;
  const lots = Math.max(0, Math.ceil((ore - (save.ore ?? 0)) / 3));
  const price = prices(w, side, "ore");
  const smith = recipe.gold * orders.length;
  // Only sell whole surplus lots. The order never raises more gold
  // than the smith charges, or sells ore needed to craft the gear.
  const surplus = Math.max(0, Math.floor(((save.ore ?? 0) - ore) / 3));
  const trades = barter ? Math.min(surplus, Math.floor(smith / price.sell)) : 0;
  const market = lots * price.buy - trades * price.sell;
  const gold = market + smith;
  return {
    company,
    at: r.at,
    minimum,
    house,
    orders,
    gold,
    ore,
    market,
    bought: lots * 3,
    sold: trades * 3,
    until: r.lost.day + 2,
  };
}
export type RearmOffer = NonNullable<ReturnType<typeof rearmOffer>>;

export function rearm(w: World, side: Side, quote: RearmOffer) {
  const offer = rearmOffer(
    w,
    side,
    quote.company,
    quote.minimum,
    quote.sold > 0,
  );
  if (
    !offer ||
    offer.at !== quote.at ||
    offer.until !== quote.until ||
    offer.gold !== quote.gold ||
    offer.bought !== quote.bought ||
    offer.sold !== quote.sold ||
    offer.house !== quote.house ||
    offer.orders.length !== quote.orders.length ||
    offer.orders.some(({ id, slot, set }, i) => {
      const expected = quote.orders[i];
      return (
        expected?.id !== id || expected.slot !== slot || expected.set !== set
      );
    })
  )
    return false;
  const p = w.sides[side],
    save = p.save;
  if (save.gold < offer.gold) return false;
  // Forge on a private ledger. Even a rejected final piece must leave
  // the market purchase and the existing equipment untouched.
  const ledger = {
    ...save,
    gear: [],
    gold: save.gold - offer.market,
    ore: (save.ore ?? 0) + offer.bought - offer.sold,
  };
  for (const { id, slot, set } of offer.orders) {
    const piece = craft(ledger, set, slot, 0, weaponFor(id));
    if (!piece) return false;
    equip(ledger, piece, id);
    if (piece.owner !== id) return false;
  }
  save.gear.unshift(...ledger.gear);
  save.gold = ledger.gold;
  save.ore = ledger.ore;
  const count = offer.orders.length;
  const r = quartermaster(p, offer.company)!;
  r.lost.rearmed = {
    count,
    gold: offer.gold,
    ore: offer.ore + offer.sold - offer.bought,
  };
  w.log.unshift(
    "Day " +
      w.day +
      " · " +
      (side ? "Rival · " : "") +
      "Company " +
      tiers[offer.company + 1] +
      " took " +
      count +
      (count === 1 ? " new piece at " : " new pieces at ") +
      w.map[r.at].name +
      " for " +
      offer.gold +
      " gold." +
      (offer.bought
        ? " Bought " + offer.bought + " ore at market."
        : offer.sold
          ? " Sold " + offer.sold + " surplus ore."
          : ""),
  );
  w.log.length = Math.min(60, w.log.length);
  return true;
}

// Leave a construction reserve. Pay for a larger order only if the
// treasury can cover it without committing over half of today's gold.
export function rearmCompany(w: World, side: Side, company: number) {
  const p = w.sides[side];
  const post = quartermaster(p, company);
  if (!post || post.lost.rearmed) return false;
  const lastDay = post.lost.day === w.day - 2;
  for (const size of [4, 2, 1] as const) {
    // Preserve the chance to complete a set until the deadline, unless
    // this company was stripped a second time and cannot claim levy gear.
    if (
      size === 1 &&
      !lastDay &&
      !post.squad.some((id) => p.levy?.includes(id))
    )
      continue;
    const budget = Math.min(
      p.save.gold - 400,
      size === 4 ? p.save.gold / 2 : Infinity,
    );
    const cash = rearmOffer(w, side, company, size);
    if (!cash) continue;
    if (cash.gold <= budget) return rearm(w, side, cash);
    const barter = rearmOffer(w, side, company, size, true);
    if (barter && barter.gold <= budget) return rearm(w, side, barter);
  }
  return false;
}
