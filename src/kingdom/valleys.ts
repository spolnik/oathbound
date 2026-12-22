import {
  rollEquipment,
  weaponFor,
  weaponNames,
  weaponSlot,
  slots,
  sets,
  rarity,
} from "../game";
import { inscriptions, type Glyph } from "./treasure";
import { allowance, left, stride } from "./armies";
import { district } from "./grand";
import { production, type Place } from "./realms";
import type { World } from "./world";

type Store = "wood" | "stone" | "gold" | "ore" | "gems" | "training XP";
type Bargain = readonly [action: string, kind: Store, value: number];
type Episode = {
  key: string;
  home: number;
  errand: number;
  title: string;
  voice: string;
  opening: string;
  first: [Bargain, Bargain];
  reply: [string, string];
  second: [Bargain, Bargain];
  ending: [string, string];
  late: string;
  service: [name: string, description: string];
  heirloom: [slot: number, set: number, glyph: Glyph];
};

// These are the established Grand map IDs. The free city has a seeded
// market, so its household is seated at the closest working estate.
export const episodes = [
  {
    key: "courier",
    home: 74,
    errand: 95,
    title: "A horse called Sunday",
    voice: "Nell · Courier",
    opening:
      "Sunday came back with a dispatch sewn into her saddle and no rider. Nell recognises her brother’s stitch. He is alive on the southern road.",
    first: [
      ["Outfit a search party", "gold", -120],
      ["Auction the dispatch", "gold", 160],
    ],
    reply: [
      "Nell finds her brother hiding under a hay cart. He won’t leave the other wounded riders.",
      "The buyer was a spy. Nell follows him to a barn where her brother is tending wounded riders.",
    ],
    second: [
      ["Send a wagon for the wounded", "wood", -4],
      ["Recruit the able riders", "training XP", 65],
    ],
    ending: [
      "A line of saddles hangs along the stable wall. Every rider has promised Nell one ride a week.",
      "The new riders arrive in pairs. Each has sworn to carry a message for someone left behind.",
    ],
    late: "Darius paid the riders first. Nell came back alone with Sunday and a plan to rebuild the post.",
    service: [
      "Sunday’s relay",
      "Visit with a company to restore up to 100 MP every seven days.",
    ],
    heirloom: [5, 3, "ward"],
  },
  {
    key: "abbey",
    home: 10,
    errand: 67,
    title: "The bell that lied",
    voice: "Brother Oren · Bellkeeper",
    opening:
      "The bell has a crack wide enough to take a finger. Last night it rang for a funeral. At dawn three families had vanished.",
    first: [
      ["Cast a new clapper", "ore", -6],
      ["Sell the old bronze", "ore", 8],
    ],
    reply: [
      "At the sound of the new bell a child crawls out of the crypt. She says the tolling was a warning.",
      "A bronze dealer brings back the broken clapper. A child has scratched the names of the missing into it.",
    ],
    second: [
      ["Shore up the crypt", "stone", -5],
      ["Guide them through the pass", "training XP", 60],
    ],
    ending: [
      "Oren hangs a lantern for each family in the cloister. For the first time there are more lamps than graves.",
      "The survivors bring back alpine herbs. Even the bellkeeper learns to dress a wound.",
    ],
    late: "Highcastle’s men cleared the crypt for a fee. Oren offers his empty cloister to your wounded.",
    service: [
      "Abbey hospice",
      "Visit to heal all wounded knights and gain 60 training XP every seven days.",
    ],
    heirloom: [0, 2, "mercy"],
  },
  {
    key: "mill",
    home: 28,
    errand: 27,
    title: "Water under the door",
    voice: "Ada · Millwright",
    opening:
      "The mill wheel spins backwards. Someone upstream has turned a sluice to flood the village while the grain is still in the lofts.",
    first: [
      ["Brace the mill", "wood", -6],
      ["Strip the upper floor", "wood", 7],
    ],
    reply: [
      "The bracing holds. Upstream, Ada finds a royal chain welded round the sluice.",
      "Ada builds a raft from a door. The current pulls it tight against a royal chain.",
    ],
    second: [
      ["Forge a new lock", "ore", -7],
      ["Sell the chain", "gold", 160],
    ],
    ending: [
      "The water turns clear. Ada sets the spare wheel to work driving a saw through oak trunks.",
      "The millers take turns at the sluice. Each sends one apprentice to the castle.",
    ],
    late: "The grain went to the king’s barges. Ada kept the plans for her water saw dry under her coat.",
    service: [
      "Water saw",
      "Visit to bring one building a day closer to completion every seven days.",
    ],
    heirloom: [3, 1, "axe"],
  },
  {
    key: "city",
    home: 20,
    errand: 77,
    title: "The widow’s second seal",
    voice: "Maud · City clerk",
    opening:
      "Two decrees carry the same seal. One gives the houses to the widows of the guard. The other gives them to Darius.",
    first: [
      ["Hire a wax cutter", "gold", -170],
      ["Charge the guild to inspect it", "gems", 45],
    ],
    reply: [
      "There is a thumbprint in the false wax. Maud knows the man who made it and where he keeps the mould.",
      "The guild pays in blue stones. One carries a chip of sealing wax from the forger’s workshop.",
    ],
    second: [
      ["Buy the mould as evidence", "gems", -40],
      ["Confiscate the dies", "ore", 9],
    ],
    ending: [
      "The court reads out every name on the first decree. Maud saves the last key for her own front door.",
      "Maud strikes a new seal in the square. No more false evictions can be served in this city.",
    ],
    late: "The king’s agent bought the houses. Maud hid the rent roll inside the spine of her ledger.",
    service: [
      "Widows’ exchange",
      "Visit the exchange for 100 summoning gems every seven days.",
    ],
    heirloom: [1, 4, "hunter"],
  },
  {
    key: "river",
    home: 100,
    errand: 101,
    title: "The ferryman’s lights",
    voice: "Len · Night pilot",
    opening:
      "Seven lanterns mark the channel. Len lit only six. A false light has drawn two barges onto the rocks.",
    first: [
      ["Buy a sounding line", "gold", -180],
      ["Salvage the barges", "wood", 10],
    ],
    reply: [
      "The channel runs deep to the far bank. Len feels the line snag on the chain of a floating lantern.",
      "A river chart in the wreck shows a path behind the island. The false lantern is drifting that way.",
    ],
    second: [
      ["Build a stone beacon", "stone", -8],
      ["Take the smuggler’s purse", "gold", 210],
    ],
    ending: [
      "Pilot boats follow the new beacon even through a moonless night. The smugglers have gone upriver.",
      "Len knows the smugglers’ route by heart now. He whistles once and a skiff slips out from the reeds.",
    ],
    late: "The wreckers sold their cargo at Highcastle. Len knows who bought it. He still has his boat.",
    service: [
      "Night pilots",
      "Your companies can sail every day, even without the mill ferry. Enemy occupation still stops passage.",
    ],
    heirloom: [4, 3, "briar"],
  },
  {
    key: "moor",
    home: 15,
    errand: 69,
    title: "Three fires at dusk",
    voice: "Ruth · Beacon guard",
    opening:
      "One fire means riders. Two means infantry. Ruth watched a third flare on the moor just before her scouts disappeared.",
    first: [
      ["Raise a second watch", "wood", -8],
      ["Sell the spare signal oil", "gold", 180],
    ],
    reply: [
      "The new watch sees men in royal colours laying false trails. A blue pennant moves behind them.",
      "The oil merchant lets slip that the king has paid for a third beacon. Ruth rides out to find it.",
    ],
    second: [
      ["Pay the lost scouts", "gold", -220],
      ["Turn the signal on the patrol", "training XP", 90],
    ],
    ending: [
      "Three fires burn again. This time the scouts ride straight through the royal line and back into camp.",
      "Darius’s patrol chases its own shadow to the bog. Ruth’s banner rises from the far ridge.",
    ],
    late: "Royal scouts took down the signal flags. Ruth still knows how to send a message with a mirror.",
    service: [
      "Beacon watch",
      "Your companies start field battles across the river with Haste for two turns.",
    ],
    heirloom: [6, 4, "hunter"],
  },
  {
    key: "estates",
    home: 34,
    errand: 113,
    title: "The last sheaf",
    voice: "Kit · Royal carter",
    opening:
      "The king’s bailiff has marked every barn for burning. Kit has one wagon and a field of seed grain to move before the torches arrive.",
    first: [
      ["Lend a team of oxen", "gold", -230],
      ["Requisition a cart", "wood", 9],
    ],
    reply: [
      "The oxen take the load. A family waits at the next barn with seven sacks and a locked iron door.",
      "The cart rolls in with grain under a blue cloth. Kit has found the bailiff’s private store.",
    ],
    second: [
      ["Brick up a hidden granary", "stone", -9],
      ["Auction the royal stores", "gold", 260],
    ],
    ending: [
      "A boy leads the bailiff to an empty field. Beneath his feet a whole village has enough to eat until spring.",
      "The auction ends with the villagers buying back their own seed. Kit keeps the bailiff’s list of buyers.",
    ],
    late: "The royal wagons reached the barns before Kit. One sack of barley survived under the driver’s bench.",
    service: [
      "Granary network",
      "Hold the estate to prevent Highcastle from importing relief grain during a blockade.",
    ],
    heirloom: [2, 0, "ward"],
  },
  {
    key: "gate",
    home: 105,
    errand: 92,
    title: "A key of smoke",
    voice: "Nessa · Locksmith",
    opening:
      "Nessa built the winch that lowers Highcastle’s gate. The crown paid her in counterfeit silver. She wants her name off the metal.",
    first: [
      ["Settle the crown’s debt", "gold", -280],
      ["Melt the false coins", "ore", 12],
    ],
    reply: [
      "Nessa sends her apprentice through a drainage arch. He returns with a charcoal rubbing of the ratchet.",
      "The coins hide a core of soft lead. Nessa presses one against a cog in the gatehouse.",
    ],
    second: [
      ["Cast a sabotaged cog", "ore", -12],
      ["Take the royal tool chest", "training XP", 120],
    ],
    ending: [
      "The gate drops a handspan too far. Nessa smiles as the winch starts to groan.",
      "The tools still carry Nessa’s mark. One turn of a wrench loosens the windlass.",
    ],
    late: "Highcastle replaced its locks. Nessa has found a flaw in the winch that no new key can fix.",
    service: [
      "Locksmiths",
      "Hold the workshop to reduce Highcastle’s gate strength by 70 on every assault.",
    ],
    heirloom: [6, 5, "cinder"],
  },
] as const satisfies readonly Episode[];
export type RegionKey = (typeof episodes)[number]["key"];
export type Account = {
  opened: number;
  first: 0 | 1;
  second?: 0 | 1 | "lost";
  answered?: number;
  close?: "service" | "gear";
  used?: number;
  award?: string;
  itemId?: string;
};
export type Accounts = Partial<Record<RegionKey, Account>>;

export type Story = (typeof episodes)[number];
export type Order =
  "invest" | "collect" | "help" | "salvage" | "service" | "gear" | "visit";
export const regionName = (w: World, e: Story) => {
  const town = w.map[e.home];
  return district(w.chapter, town.x, town.z);
};
export function seatOfStory(w: Pick<World, "map">, e: Story) {
  if (e.key !== "city") return e.home;
  // Some older seeds have only weekly combat sites in this district.
  return (
    [20, 89, 88, 76, 97, 98, 78, 99, 21].find(
      (id) => production[w.map[id].kind],
    ) ?? e.home
  );
}
export function held(v: Place, day: number) {
  return production[v.kind] ? v.owner === 0 : v.next > day;
}
export function localService(w: World, key: RegionKey) {
  if (!w.road || w.regions?.[key]?.close !== "service") return false;
  const e = episodes.find((e) => e.key === key)!;
  return held(w.map[seatOfStory(w, e)], w.day);
}
export function errandEnds(a: Account) {
  return a.opened + 6;
}
export function storyDawn(w: World, log: (text: string) => void) {
  if (!w.regions || !w.road) return;
  for (const e of episodes) {
    const a = w.regions[e.key];
    if (!a || a.second !== undefined || w.day <= errandEnds(a)) continue;
    a.second = "lost";
    a.answered = w.day;
    w.sides[1].save.gold += 180;
    log(e.title + " · " + e.late + " Darius gained 180 gold.");
  }
}
// Ordered settlements are public to their owner. A route is revealed only
// after accepting a local commission. Marching still uses the normal guards.
export function stories(w: World) {
  if (!w.road || !w.grand || w.chapter !== 0) return [];
  return episodes.filter((e) => {
    const seat = seatOfStory(w, e);
    return (
      w.regions?.[e.key] ||
      w.sides[0].seen.includes(seat) ||
      w.map[seat].owner === 0
    );
  });
}
export function destination(w: World, e: Story) {
  const at = seatOfStory(w, e),
    a = w.regions?.[e.key];
  return a && a.second === undefined && held(w.map[at], w.day) ? e.errand : at;
}
export function carterTip(w: World, at: number, log: (t: string) => void) {
  if (!w.road?.supply[1].includes(at)) return;
  const estate = episodes.find((e) => e.key === "estates")!;
  const seat = seatOfStory(w, estate);
  if (w.sides[0].seen.includes(seat)) return;
  w.sides[0].seen.push(seat);
  log(
    "The carter has marked " +
      w.map[seat].name +
      " on your chart. Win his granaries to cut off Highcastle’s emergency grain.",
  );
}
export function localPriority(w: World, at: number) {
  if (!w.regions || w.map[at]?.owner !== 0) return 0;
  const e = episodes.find((e) => seatOfStory(w, e) === at);
  const a = e && w.regions[e.key];
  return a?.close === "service" ? 42 : a && !a.close ? 24 : 0;
}
function resources(w: World) {
  const p = w.sides[0],
    s = p.save;
  return {
    wood: p.wood,
    stone: p.stone,
    gold: s.gold,
    gems: s.shards,
    ore: s.ore ?? 0,
    "training XP": s.trainingXp ?? 0,
  };
}
function give(w: World, kind: Store, n: number) {
  const p = w.sides[0],
    s = p.save;
  if (kind === "gold") s.gold += n;
  else if (kind === "gems") s.shards += n;
  else if (kind === "ore") s.ore = (s.ore ?? 0) + n;
  else if (kind === "training XP") s.trainingXp = (s.trainingXp ?? 0) + n;
  else p[kind] += n;
}
export function quality(e: Story, a: Account) {
  const aid = Number(a.first === 0) + Number(a.second === 0);
  const [slot, set, glyph] = e.heirloom;
  const [, low, high] = inscriptions[glyph];
  const tier =
    (e.key === "moor" || e.key === "estates" || e.key === "gate" ? 3 : 2) + aid;
  return {
    slot,
    set,
    glyph,
    tier,
    rank: aid === 2 ? 3 : 2,
    value: Math.round(low + ((high - low) * aid) / 2),
  };
}
export function lead(w: World, e: Story) {
  const o = w.opening;
  if (!o) return;
  if (e.key === "courier") {
    if (o.purse === "seized")
      return "Nell recognises the broken payroll seal. She asks for 80 extra gold to trust you.";
    if (o.purse === "delivered")
      return "The ferrymen remember their wages. They will cover the search.";
  }
  if (e.key === "abbey" && w.hall?.freed)
    return "The freed prisoners brought bronze from the abbey. The clapper costs nothing.";
  if (e.key === "mill" && o.millChoice === "ferry")
    return "The ferry crew will brace the mill for free.";
  if (e.key === "mill" && o.millChoice === "lumber")
    return "Replacing the salvaged timbers costs another 4 wood.";
}
export function firstDeal(w: World, e: Story): Bargain {
  const [name, kind, n] = e.first[0];
  if (e.key === "courier" && w.opening?.purse === "seized")
    return [name, kind, n - 80];
  if (e.key === "mill" && w.opening?.millChoice === "lumber")
    return [name, kind, n - 4];
  return lead(w, e) ? [name, kind, 0] : e.first[0];
}
function canVisit(w: World, e: Story, a: Account) {
  if (!["courier", "abbey", "mill", "city"].includes(e.key))
    return "Active while held";
  if (a.used !== undefined && w.day < a.used + 7)
    return "Returns day " + (a.used + 7);
  const p = w.sides[0];
  if (p.position !== seatOfStory(w, e)) return "Bring the active company here";
  if (e.key === "courier" && left(p) >= allowance(p))
    return "Movement already full";
  if (e.key === "mill" && (!p.work || p.work.ready <= w.day + 1))
    return "Needs two or more days of construction left";
}
export type Offer = {
  order: Order;
  label: string;
  detail: string;
  reason?: string;
  change?: Bargain;
};
export function optionsFor(w: World, e: Story): Offer[] {
  if (
    !w.road ||
    !w.grand ||
    w.chapter !== 0 ||
    w.winner !== undefined ||
    w.pending ||
    w.depths?.party
  )
    return [];
  const seat = seatOfStory(w, e),
    a = w.regions?.[e.key],
    p = w.sides[0];
  if (!held(w.map[seat], w.day)) return [];
  function choice(order: Order, change: Bargain): Offer {
    const [label, kind, n] = change,
      amount = resources(w)[kind];
    return {
      order,
      label,
      change,
      detail:
        n === 0
          ? "Paid by allies"
          : (n > 0 ? "+" : "−") + Math.abs(n) + " " + kind,
      reason:
        amount + n < 0 ? "Need " + (-amount - n) + " more " + kind : undefined,
    };
  }
  if (!a)
    return [choice("invest", firstDeal(w, e)), choice("collect", e.first[1])];
  if (a.close === "service")
    return [
      {
        order: "visit",
        label: e.service[0],
        detail: e.service[1],
        reason: canVisit(w, e, a),
      },
    ];
  if (a.close) return [];
  if (a.second === undefined) {
    const stop = w.map[e.errand];
    if (w.day > errandEnds(a) || p.position !== e.errand || !held(stop, w.day))
      return [];
    return [choice("help", e.second[0]), choice("salvage", e.second[1])];
  }
  if (a.answered !== undefined && a.answered >= w.day && a.second !== "lost")
    return [];
  const q = quality(e, a);
  const weapon = weaponFor(p.save.team[0]);
  const piece =
    q.slot === weaponSlot && weapon ? weaponNames[weapon] : slots[q.slot];
  return [
    a.second === "lost"
      ? {
          ...choice("service", [e.service[0], "gold", -250]),
          detail: "Rebuild for 250 gold · " + e.service[1],
        }
      : { order: "service", label: e.service[0], detail: e.service[1] },
    {
      order: "gear",
      label:
        rarity[q.rank] + " " + sets[q.set] + " " + piece + " · " + q.tier + "★",
      detail:
        inscriptions[q.glyph][0] +
        " · " +
        q.value +
        "% " +
        inscriptions[q.glyph][3],
    },
  ];
}
export function resolveStory(w: World, key: RegionKey, order: Order) {
  const e = episodes.find((ep) => ep.key === key);
  if (!e) return false;
  const offer = optionsFor(w, e).find((x) => x.order === order);
  if (!offer || offer.reason) return false;
  const p = w.sides[0],
    save = p.save;
  const old = w.regions?.[key];
  if (offer.change) give(w, offer.change[1], offer.change[2]);
  let receipt = offer.label + " · " + offer.detail;
  if (!old) {
    (w.regions ??= {})[key] = {
      first: order === "invest" ? 0 : 1,
      opened: w.day,
    };
    if (!p.seen.includes(e.errand)) p.seen.push(e.errand);
  } else if (old.second === undefined) {
    old.second = order === "help" ? 0 : 1;
    old.answered = w.day;
  } else if (order === "visit") {
    old.used = w.day;
    if (e.key === "courier") {
      const gain = Math.min(100, allowance(p) - left(p));
      p.moves = (left(p) + gain) / stride;
      receipt = "Fresh horse · +" + gain + " MP";
    }
    if (e.key === "abbey") {
      p.hurt = {};
      delete p.defeatedOn;
      give(w, "training XP", 60);
      receipt = "Knights healed · +60 training XP";
    }
    if (e.key === "mill" && p.work) {
      p.work.ready--;
      receipt = "Construction now finishes on day " + p.work.ready;
    }
    if (e.key === "city") {
      give(w, "gems", 100);
      receipt = "Exchange · +100 gems";
    }
  } else if (order === "gear") {
    const q = quality(e, old);
    const item = rollEquipment(
      q.slot,
      q.set,
      q.tier,
      q.rank,
      weaponFor(save.team[0]),
    );
    item.inscription = { key: q.glyph, value: q.value, source: e.title };
    save.gear.push(item);
    old.close = "gear";
    old.award = offer.label;
    old.itemId = item.id;
  } else if (order === "service") {
    old.close = "service";
    if (key === "river" && w.opening) {
      for (const id of w.opening.docks)
        if (!p.seen.includes(id)) p.seen.push(id);
    }
  }
  w.log.unshift("Day " + w.day + " · " + e.title + " · " + receipt);
  w.log.length = Math.min(60, w.log.length);
  return true;
}
