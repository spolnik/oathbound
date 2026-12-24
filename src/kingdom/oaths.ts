import { names } from "../game";
import { effects, type Effect } from "../status";
import type { FieldOrder } from "../combat";
import type { House } from "./economy";
import type { Lord, World } from "./world";
import type { Side } from "./realms";

export type Path = "road" | "hearth";
export type Bond = {
  knight: number;
  witness: number;
  day: number;
  choice?: Path;
  rematch?: { captain: number; lost: number; settled?: number };
};
type Tale = {
  title: string;
  plea: string;
  reply: string;
  road: [string, string, Effect];
  hearth: [
    string,
    string,
    "W" | "O" | "V" | "G" | "S" | "T",
    "gold" | "wood" | "stone" | "ore" | "gems",
    number,
  ];
};
export const tales: Record<House, Tale> = {
  human: {
    title: "The last ferry",
    plea: "The ferryman took an arrow for us. His children are still pulling the rope. Let me teach them to hold the crossing.",
    reply:
      "The enemy knows our colours now. If we leave our shields here, who gets the next boat across?",
    road: [
      "Escort the boats",
      "We painted a white line on our shields. From the far bank, it looks like the first light of dawn.",
      "guard",
    ],
    hearth: [
      "Rebuild the landing",
      "The children rang the new bell themselves. The first boat carried flour. The second carried their father home.",
      "V",
      "gold",
      45,
    ],
  },
  elf: {
    title: "A path of pale leaves",
    plea: "Someone has cut a white blaze into every elm. I recognised my sister’s knife. She meant us to follow.",
    reply:
      "I followed one of her trails before. It led to a winter camp with a hundred hungry people.",
    road: [
      "Follow the blazes",
      "We found her bow hanging on the last elm. I can make the shot now, even when the path is dark.",
      "focus",
    ],
    hearth: [
      "Shelter the camp",
      "We left the old trees standing. My sister taught the millers to split fallen wood along the frost lines.",
      "W",
      "wood",
      2,
    ],
  },
  dwarf: {
    title: "Three knocks below",
    plea: "When the tunnel fell, I heard three knocks under my boots. My father used to call us to supper that way.",
    reply:
      "We have enough iron for one set of braces. The miners want the shaft. The column needs its broken shields.",
    road: [
      "Reinforce the column",
      "I hammered three dents into each shield. When they ring together I can almost hear him answer.",
      "shield",
    ],
    hearth: [
      "Open the shaft",
      "The third man out was carrying a soup pot. The first thing he asked for was another spoon.",
      "O",
      "ore",
      3,
    ],
  },
  goblin: {
    title: "The counterfeit sun",
    plea: "That gold in the pay chest is brass. See the tiny sun? I used to stamp it for a living.",
    reply:
      "Then you know where the dies are. We could pay the miners honestly, or give the enemy a chest they will never forget.",
    road: [
      "Rig a decoy chest",
      "The scouts still argue over who opened it. All I saw was the sun, followed by a very short fight.",
      "crit",
    ],
    hearth: [
      "Return the real wages",
      "Every miner got a full purse. One of them slipped me a brass sun for luck.",
      "G",
      "gold",
      55,
    ],
  },
  hobgoblin: {
    title: "The rider without a lance",
    plea: "Our standard went down in the pass. A stable hand rode through the arrows and brought it back. The law says he stole it.",
    reply:
      "Then change the law. Give him a saddle or put him in charge of the remounts.",
    road: [
      "Give him the standard",
      "He rides between us now. We hear the silk snap before the enemy sees our horses.",
      "haste",
    ],
    hearth: [
      "Give him the stables",
      "He threw out the parade saddles. His sturdy little ponies can pull two stone carts up the pass.",
      "S",
      "stone",
      2,
    ],
  },
  undead: {
    title: "The names in the well",
    plea: "At dusk the dead call their names up the well. I promised to carry them until somebody answered.",
    reply:
      "I know one of those names. My brother died here. Does he still remember the way home?",
    road: [
      "Carry the names",
      "We take turns reciting the list on watch. When one of us falters the voices carry on.",
      "regen",
    ],
    hearth: [
      "Lay them to rest",
      "We cut each name into the village wall. Your brother’s is low enough for his daughter to reach.",
      "V",
      "gems",
      6,
    ],
  },
  elemental: {
    title: "Lightning in a bottle",
    plea: "The storm left a spark in my flask. It has been tapping against the glass in time with my pulse.",
    reply:
      "I hear a second beat. That is the signal from the watchtower. Its lamps went out three nights ago.",
    road: [
      "Bind the spark",
      "We split the spark across our blades. Now when the air turns sharp, we both know when to strike.",
      "might",
    ],
    hearth: [
      "Light the tower",
      "One by one the blue lamps came alive. In the morning the keeper brought us a handful of storm glass.",
      "T",
      "gems",
      8,
    ],
  },
};
export const holdings = {
  V: "village",
  W: "sawmill",
  O: "iron mine",
  S: "quarry",
  G: "gold mine",
  T: "gem tower",
};
// First defeat together, then a victory together over the same rival knight.
// The captain may have changed position in the opposing formation.
export const rematchOre = 8;
export const reckonings: Record<House, [string, string, string]> = {
  human: [
    "You cut the ferry rope while I was still on the bank.",
    "I tied the new rope around my waist. This time we crossed together, shields high.",
    "The ferryman’s children had spliced a second rope beneath the landing. We pulled the last boat home.",
  ],
  elf: [
    "You led us away from the white marks. For a moment I thought you meant to leave me there.",
    "I heard your arrow strike the elm. My sister’s trail began again where it landed.",
    "The millers laid planks across the marsh. We came out behind their scouts without breaking a branch.",
  ],
  dwarf: [
    "I knocked three times from under the cart. Why didn’t you answer?",
    "Three blows on your shield and the whole line wheeled as one. I felt it through my boots.",
    "The miners opened the old gallery under the ridge. At the third knock we came up through the floor.",
  ],
  goblin: [
    "You sold our escape route for a purse of brass. Tell me you kept the receipt.",
    "They carried our second chest straight to their captain. This time I remembered to shut my eyes.",
    "The miners passed us a brass sun. On the back they had scratched a map of the enemy camp.",
  ],
  hobgoblin: [
    "I watched you ride past our fallen standard. What do I tell the boy who saved it?",
    "He planted our colours on the ridge. You held his stirrup while I drove them back.",
    "The stable hand brought two spare ponies. He made us ride home side by side.",
  ],
  undead: [
    "When the line broke, I heard you call my brother’s name instead of mine.",
    "This time we read the names together. I heard my brother call yours back.",
    "His daughter left chalk by the wall. Tonight we only had to write the names of the living.",
  ],
  elemental: [
    "You broke the seal before I heard the second beat. I can still taste the storm.",
    "I waited for your blade to start humming. Our two sparks met above their captain.",
    "The keeper flashed the blue lamps twice. For the first time in weeks we could see the whole pass.",
  ],
};

export function recordRematch(
  w: World,
  side: Side,
  ours: number[],
  theirs: number[],
  won: boolean,
) {
  const p = w.sides[side],
    b = p.society?.bond;
  if (
    !w.grand ||
    !b?.choice ||
    !ours.includes(b.knight) ||
    !ours.includes(b.witness)
  )
    return;
  if (!won && !b.rematch && names[theirs[0]]) {
    b.rematch = { captain: theirs[0], lost: w.day };
    return "lost";
  }
  if (
    won &&
    b.rematch &&
    b.rematch.settled === undefined &&
    theirs.includes(b.rematch.captain)
  ) {
    b.rematch.settled = w.day;
    p.save.ore = (p.save.ore ?? 0) + rematchOre;
    return "settled";
  }
}

export function validBond(p: Lord, day: number) {
  const e = p.society,
    b = e?.bond;
  return (
    b === undefined ||
    (!!b &&
      Number.isSafeInteger(b.day) &&
      b.day >= 1 &&
      b.day <= day &&
      Object.values(e?.calls ?? {}).includes(b.knight) &&
      b.knight !== b.witness &&
      [b.knight, b.witness].every(
        (id) => Number.isSafeInteger(id) && p.save.roster.includes(id),
      ) &&
      (b.rematch === undefined ||
        (!!b.choice &&
          !!b.rematch &&
          Number.isSafeInteger(b.rematch.captain) &&
          !!names[b.rematch.captain] &&
          Number.isSafeInteger(b.rematch.lost) &&
          b.rematch.lost >= b.day &&
          b.rematch.lost <= day &&
          (b.rematch.settled === undefined ||
            (Number.isSafeInteger(b.rematch.settled) &&
              b.rematch.settled >= b.rematch.lost &&
              b.rematch.settled <= day)))) &&
      (b.choice === undefined || b.choice === "road" || b.choice === "hearth"))
  );
}
function pairFor(p: Lord, team: number[]) {
  const e = p.society;
  if (!e?.calls) return;
  const signed = Object.values(e.calls);
  const knight = team.find(
    (id) => signed.includes(id) && p.save.roster.includes(id),
  );
  const witness = team.find(
    (id) => id !== knight && p.save.roster.includes(id),
  );
  if (knight === undefined || witness === undefined) return;
  return { knight, witness };
}

export function vowPreview(w: World, team: number[]) {
  const p = w.sides[0],
    e = p.society;
  if (!w.grand || !e?.calls || w.winner !== undefined) return;
  const b = e.bond;
  if (b) {
    const pair = names[b.knight] + " & " + names[b.witness];
    if (!b.choice) return pair + " · Hear their petition in Summon";
    if (b.rematch && !b.rematch.settled) {
      const quest =
        pair +
        " · Defeat " +
        names[b.rematch.captain] +
        " together in the field for " +
        rematchOre +
        " ore";
      if (
        b.choice === "hearth" ||
        !team.includes(b.knight) ||
        !team.includes(b.witness)
      )
        return quest;
      return (
        quest + " · " + effects[tales[e.house].road[2]][0] + " for 2 turns"
      );
    }
    if (b.choice === "hearth") return;
    const together = [b.knight, b.witness].every((id) => team.includes(id));
    const [label, , effect] = tales[e.house].road;
    return (
      label +
      " · " +
      pair +
      " · " +
      (together
        ? effects[effect][0] + " for 2 turns"
        : "Deploy both to activate")
    );
  }
  const eligible = pairFor(p, team);
  if (eligible)
    return (
      "Hall of Vows · " +
      names[eligible.knight] +
      " & " +
      names[eligible.witness] +
      " can earn a petition with a field or map victory. Replays don’t count."
    );
  const recruits = Object.values(e.calls).filter(
    (id): id is number => id !== undefined && p.save.roster.includes(id),
  );
  if (recruits.length)
    return (
      "Hall of Vows · Field " +
      recruits.map((id) => names[id]).join(" or ") +
      " alongside another knight to earn a petition."
    );
}

export function earnBond(w: World, s: Side, team: number[]) {
  const p = w.sides[s],
    e = p.society;
  if (!w.grand || !e || e.bond || w.winner !== undefined) return;
  const pair = pairFor(p, team);
  if (!pair) return;
  e.bond = { ...pair, day: w.day };
  return e.bond;
}
export function swear(w: World, s: Side, path: Path) {
  const e = w.sides[s].society,
    b = e?.bond;
  if (
    !e ||
    !b ||
    b.choice ||
    w.pending ||
    w.winner !== undefined ||
    !w.grand ||
    (path !== "road" && path !== "hearth")
  )
    return false;
  b.choice = path;
  const story = tales[e.house];
  w.log.unshift(
    "Day " +
      w.day +
      " · " +
      names[b.knight] +
      " and " +
      names[b.witness] +
      " · " +
      story[path][0],
  );
  w.log.length = Math.min(60, w.log.length);
  return true;
}
export function pledge(w: World, s: Side, linked: Set<number>) {
  const p = w.sides[s],
    e = p.society,
    b = e?.bond;
  if (!e || !b || b.choice) return;
  const [, , site] = tales[e.house].hearth;
  const local = [...linked].some(
    (i) => w.map[i].owner === s && w.map[i].kind === site,
  );
  const together =
    p.save.team.includes(b.knight) && p.save.team.includes(b.witness);
  return swear(
    w,
    s,
    local && (!together || e.tradition?.path === "civic") ? "hearth" : "road",
  );
}
export function oathOrders(
  p: Lord,
  team: number[],
  friendly: boolean,
): FieldOrder[] {
  const e = p.society,
    b = e?.bond;
  if (
    !e ||
    b?.choice !== "road" ||
    !team.includes(b.knight) ||
    !team.includes(b.witness)
  )
    return [];
  const [label, , effect] = tales[e.house].road;
  return [b.knight, b.witness].map((unit) => ({
    unit,
    friendly,
    label: label + " · " + names[unit],
    effects: [effect],
    turns: 2,
  }));
}
export function consequences(h: House) {
  const { road, hearth } = tales[h];
  const [title, detail] = effects[road[2]];
  return {
    road:
      title +
      " for both knights for 2 turns when deployed together. " +
      detail +
      ".",
    hearth:
      "+" +
      hearth[4] +
      " " +
      hearth[3] +
      " per dawn while a " +
      holdings[hearth[2]] +
      " is connected to your capital.",
  };
}
