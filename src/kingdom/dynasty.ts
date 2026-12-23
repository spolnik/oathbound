import { garethEnding } from "./gareth";
import { garethLetters, type GarethEnding } from "./garethLines";
import { oakLetters, type OakEnding } from "./rowanLines";
import { names } from "../game";
import { campaign } from "./realms";
import type { Chronicle, World } from "./world";

// Each gift travels one chapter. Emberfen opens a new cycle in Ironhold.
// Keep these ids stable. Snapshots carry a reference, never a copy of the old army.
export const rivalGifts = [
  "penny",
  "shoes",
  "thread",
  "seed",
  "tag",
  "ember",
] as const;
export const siegeGifts = [
  "die",
  "charcoal",
  "key",
  "spade",
  "ledger",
  "collar",
] as const;
export const gifts = {
  die: [
    0,
    "The ruined die",
    "I struck one penny before I broke this die. If your chapel floor bears the same mark, have someone lift the flagstones.",
    "Beneath the stones the sexton finds a silver hoard wrapped in a page of the burial rolls.",
  ],
  charcoal: [
    1,
    "A charcoal path",
    "My daughter drew this way through the woods. The line ends at your border. Send a rider if you know what lies beyond.",
    "A rider follows the map until the snow turns black under the hooves. There the old road begins again.",
  ],
  key: [
    2,
    "The second key",
    "I wear the key to the dam. This one opens the drowned tower. Take a boat and see whose banner flies beneath the water.",
    "The boatman brings up a green pennant. A gardener recognises the stitch of her grandmother’s house.",
  ],
  spade: [
    3,
    "The bent spade",
    "We broke this spade digging up the road. Your guild stamped the blade. Ask the smith what he put beneath those stones.",
    "The smith draws a lift shaft on the table in flour. His grandson puts a finger on the spot where the track turns east.",
  ],
  ledger: [
    4,
    "The last page",
    "These six men took the eastbound train. Tell me if they reached your furnaces. Their wives are waiting at the gate.",
    "Six sooty handprints come back on the paper. Underneath the smallest, a child has added a seventh.",
  ],
  collar: [
    5,
    "A ring of iron",
    "The collar was too heavy to wear for long. Melt it down and make something small enough for a child to carry.",
    "The iron becomes a set of weights. The miller lets his youngest daughter weigh the first sack of winter grain.",
  ],
  penny: [
    0,
    "The king’s penny",
    "A miller gave me this coin. Listen when it rings against the table. Your bell maker might know the sound.",
    "The bell maker cuts the penny in two. Inside the silver is bronze from the missing bell.",
  ],
  shoes: [
    1,
    "The little shoes",
    "She outgrew these while I was looking for her. Give them to the smallest child walking over the pass.",
    "At the last milepost a little girl takes off her shoes and ties them to the pack of a smaller child.",
  ],
  thread: [
    2,
    "The blue thread",
    "Tie this where the flood reached your oldest orchard. I need to know how far our water ran.",
    "The thread circles the trunk twice. In spring a swallow weaves the blue into her nest.",
  ],
  seed: [
    3,
    "The exile’s seed",
    "Plant this in a place that has forgotten the sun. Its roots will find the names the rock has swallowed.",
    "In the lamp room a sapling lifts a flagstone. Underneath lie twelve brass tags on a blackened cord.",
  ],
  tag: [
    4,
    "A miner’s tag",
    "My father wore this on his first shift. He always said the furnace should know the name of the hand that fed it.",
    "The new furnace bears a row of names. The last is written in the hooked script of dragons.",
  ],
  ember: [
    5,
    "A feather of flame",
    "No one owns this little flame. Take it to the mint and see how little fire you need to change a king’s face.",
    "The first coins from the mint bear a feather on one side and a pair of empty scales on the other.",
  ],
  chair: [
    0,
    "The empty chair",
    "A carpenter in Highcastle has made a chair for a child. He says the little girl in Briar Hold should have somewhere to sit if she comes home.",
    "A chair stands in the chapel. Every lesson begins with a child climbing up to lead the singing.",
  ],
  stools: [
    0,
    "A folding stool",
    "The river council meets in the open now. I’m sending a stool from the square. Make room for one voice the Dread King cannot speak for.",
    "The stool comes back covered in tiny footprints. All the children wanted a turn.",
  ],
  seals: [
    0,
    "The warden’s seal",
    "Darius put his seal beside mine on this warrant. It gives you leave to open every grave in Blackwood. On the back he wrote a single name.",
    "A woman at the last grave recognises the warden’s handwriting. She asks for a clean sheet of paper.",
  ],
  ferrymen: [
    0,
    "A charcoal map",
    "The ferrymen marked a chapel on this map. The river ran through it before the roots came. Look beneath the altar for a mooring ring.",
    "They tie the first boat to the old ring. Osric steps aboard with a class of very noisy children.",
  ],
  bread: [
    0,
    "The baker’s tally",
    "We opened the granaries. One baker still sends a loaf to a house that stood empty all winter. Find out who brings the basket back.",
    "The basket returns full of blackberries. The baker sets out two loaves.",
  ],
  verse: [
    1,
    "The wrong verse",
    "I heard the old lullaby sung wrong today. I’ve written it down exactly that way. Teach it to the children on the sleds. They’ll know the tune.",
    "Down in Frosthaven the children sing the wrong verse so loudly that the mountains give it back twice.",
  ],
  bronze: [
    1,
    "A sliver of bronze",
    "The bell broke clean through a name. I found the other half on a trader’s sled. He was bound for the pass when the storm closed in.",
    "The smith joins the pieces. The name belongs to the old woman who led the first sled. She pins it to her coat.",
  ],
  lamps: [
    1,
    "A lamp from Briar Hold",
    "We counted the missing by lamplight. Keep this one burning outside Frosthaven. Someone will be looking for a window in that snow.",
    "When the snow lifts, a line of small lamps stretches all the way from the pass to the great hall.",
  ],
  shelter: [
    2,
    "The shelter plans",
    "We’ve marked a shelter between every pair of beacons. The last lies under a tree with names cut into the bark. The wood is still green.",
    "The families of the orchard hang their coats beneath their own names. The shelter grows a roof of leaves.",
  ],
  lantern: [
    2,
    "The second lantern",
    "The woman with the red lantern gave me her sister’s light. She says it casts a shadow even at noon. Take it to the exiles.",
    "The first shadow beneath the oak belongs to a girl turning the lantern round and round.",
  ],
  list: [
    2,
    "A list of names",
    "The Ice Queen kept a list of the families under her hall. A dozen names appear again in a letter from the drowned orchard. Are they kin?",
    "On the back of the list a child draws two branches meeting above a spring. The next letter begins with ‘Cousin’.",
  ],
  blossom: [
    3,
    "A palace blossom",
    "A flower fell from the roof as we stripped away the paint. Take it below Copperhall. Someone there has forgotten what spring smells like.",
    "The First Smith makes a tiny copper stem for the blossom. At his request it stands beside the time clock.",
  ],
  bench: [
    3,
    "The fourth bench",
    "The houses made room for a king. I’m sending the bench to the guilds. Ask who is missing when they sit down to count their miners.",
    "The fourth bench loses a leg under the weight of the First Smith. He laughs until the hall shakes.",
  ],
  paving: [
    3,
    "The first paving stone",
    "We found this stone beneath the roots of Lethwyn. Rest your palm on it. The knocking starts just as the night shift goes down.",
    "With the last chain off, the knocking stops. The workers lay the stone at the head of the new road.",
  ],
  rain: [
    4,
    "A copper cup",
    "The First Smith caught the rain in this cup. Hot as it is in Emberfen, he says there’s a child there who remembers the taste.",
    "A child holds the cup under the eaves. Long after it fills, the children take turns drinking from it.",
  ],
  rest: [
    4,
    "A silent hammer",
    "The hammers fell silent and we heard a boy singing under the mountain. The sound came up through a pipe from the marsh.",
    "The boy taps out the tune on a pipe. From Copperhall, after a long pause, a hundred hammers answer.",
  ],
  bell: [
    4,
    "The shift bell",
    "The First Smith made this bell from a broken lock. Ring it near the sleeping children. Listen for a second note under the first.",
    "The second note comes from a little girl. By morning she has taught the whole marsh when to stop work.",
  ],
  feast: [
    5,
    "A little bell",
    "A child cast this bell from Mardok’s crown. There is a second stamp under the rim. Ask the royal mint in Ironhold whose mark it is.",
    "The engraver turns the bell over. She cut the mark as an apprentice. On her next die she leaves room for the child’s initials.",
  ],
  chorus: [
    5,
    "The new verse",
    "Before the drakes flew out to sea, the children taught them a new verse. This morning a ferryman sang it at Highcastle. How did he know?",
    "Two vast shadows cross the square. The ferryman starts the verse again. This time the whole council joins in.",
  ],
  ash: [
    5,
    "A blackened tooth",
    "We broke Mardok’s crown. One tooth survived the fire. Inside it, rolled as tight as a reed, was a decree bearing two royal seals.",
    "The clerk fits the charred decree beside the two found on the bridge. At last the missing line can be read aloud.",
  ],
} as const;
export type Gift = keyof typeof gifts;
export function letterOrigin(key: Gift) {
  const c = campaign[gifts[key][0]];
  return [...rivalGifts, ...siegeGifts].some((k) => k === key)
    ? c.citadel
    : c.homeland;
}
export type Inheritance = {
  gift: Gift;
  sender: number;
  captain: number;
  oak?: OakEnding;
  gareth?: GarethEnding;
};
export function garethLegacy(source?: World) {
  if (source?.chapter === 2 && source.winner === 0) return garethEnding(source);
}
export function oakLegacy(source?: World) {
  const key = source?.oak?.state;
  if (
    source?.chapter === 0 &&
    source.winner === 0 &&
    key &&
    Object.hasOwn(oakLetters, key)
  )
    return key as OakEnding;
}
export const nextChapter = (chapter: number) => (chapter + 1) % campaign.length;

export function keepsake(w: World): Gift | undefined {
  if (w.winner !== 0 || w.road?.terms === "unsigned") return;
  if (w.mandate) return (w.mandate.peace ? rivalGifts : siegeGifts)[w.chapter];
  switch (w.chapter) {
    case 0:
      if (w.road?.ending === "Coronation") return "stools";
      if (w.road?.ending === "Surrender")
        return w.road.terms === "wardens"
          ? "seals"
          : w.road.terms === "freeTowns"
            ? "ferrymen"
            : "bread";
      return "chair";
    case 1:
      return w.bells?.ending === "Silence"
        ? "bronze"
        : w.bells?.ending === "Coalition"
          ? "lamps"
          : "verse";
    case 2:
      return w.winter?.ending === "Thaw"
        ? "list"
        : w.winter?.ending === "Exodus"
          ? "lantern"
          : "shelter";
    case 3:
      return w.emerald?.ending === "Concord"
        ? "bench"
        : w.emerald?.ending === "Conquest"
          ? "paving"
          : "blossom";
    case 4:
      return w.karth?.ending === "Strike"
        ? "rest"
        : w.karth?.ending === "Breach"
          ? "bell"
          : "rain";
    case 5:
      return w.cinder?.ending === "Chorus"
        ? "chorus"
        : w.cinder?.ending === "Ashes"
          ? "ash"
          : "feast";
  }
}

// Current and automatically archived victories already retain the exact
// epilogue, oath, fielded captain and honours. Read older saves in place.
export function dynasty(book: Chronicle, chapter: number) {
  const wins = new Map<Gift, World>();
  function add(w?: World) {
    if (w?.chapter !== chapter) return;
    const gift = keepsake(w);
    if (gift && !wins.has(gift)) wins.set(gift, w);
  }
  add(book.games[chapter]);
  for (const entry of book.archives ?? []) add(entry.world);
  return wins;
}

export function validInheritance(w: World) {
  const m = w.dynasty;
  return (
    m === undefined ||
    !!(
      m &&
      (m.gareth === undefined ||
        (w.chapter === 3 &&
          typeof m.gareth === "string" &&
          Object.hasOwn(garethLetters, m.gareth))) &&
      (m.oak === undefined ||
        (w.chapter === 1 &&
          typeof m.oak === "string" &&
          Object.hasOwn(oakLetters, m.oak))) &&
      typeof m.gift === "string" &&
      Object.hasOwn(gifts, m.gift) &&
      nextChapter(gifts[m.gift][0]) === w.chapter &&
      Number.isInteger(m.sender) &&
      names[m.sender] &&
      campaign[w.chapter]?.team.includes(m.captain)
    )
  );
}

export function carryStory(w: World, source: World, captain: number) {
  const gift = keepsake(source);
  const team = w.sides[0].save.team,
    slot = team.indexOf(captain);
  if (
    w.mandate ||
    !gift ||
    nextChapter(source.chapter) !== w.chapter ||
    slot < 0 ||
    w.dynasty ||
    w.pending ||
    w.winner !== undefined ||
    w.day !== 1 ||
    w.seenScenes?.length
  )
    return false;
  const sender = source.mandate
    ? campaign[source.chapter].enemy
    : (source.sides[0].save.team[0] ?? campaign[source.chapter].team[0]);
  const oak = oakLegacy(source);
  const gareth = garethLegacy(source);
  const memory = {
    gift,
    sender,
    captain,
    ...(oak ? { oak } : {}),
    ...(gareth ? { gareth } : {}),
  };
  if (!validInheritance({ ...w, dynasty: memory })) return false;
  w.dynasty = memory;
  [team[0], team[slot]] = [team[slot], team[0]];
  w.log.unshift(
    "Day 1 · " +
      names[captain] +
      " received “" +
      gifts[gift][1] +
      "” from " +
      names[sender] +
      ".",
  );
  return true;
}
