import type { Effect } from "../status";
import type { Glyph } from "./treasure";
import type { RegionKey } from "./valleys";

export type Battle = "field" | "gate" | "last" | "lair" | "dungeon";
type Resource = "wood" | "stone" | "gold" | "gems" | "ore" | "training XP";
export type Grant =
  | { kind: "stores"; goods: Partial<Record<Resource, number>> }
  | { kind: "gear"; slot: number; set: number; tier: number; glyph: Glyph }
  | { kind: "fort" }
  | { kind: "orders"; battle: Battle; buffs: Effect[]; charges: number };
export type Route = {
  at: number;
  action: string;
  task: string;
  reward: Grant;
  ending: string;
  needs?: "pledge" | "fort";
};
export type Letter = {
  id: string;
  district: RegionKey;
  hint: string;
  from: number;
  title: string;
  voice: string;
  opening: string;
  paths: [Route, Route];
};
const goods = (goods: Partial<Record<Resource, number>>): Grant => ({
  kind: "stores",
  goods,
});
const relic = (
  slot: number,
  set: number,
  tier: number,
  glyph: Glyph,
): Grant => ({ kind: "gear", slot, set, tier, glyph });
const orders = (
  battle: Battle,
  charges: number,
  ...buffs: Effect[]
): Grant => ({ kind: "orders", battle, buffs, charges });
const fort: Grant = { kind: "fort" };

// Each spread corresponds to a pair of rows in the illustrated journal.
// Save keys identify the incident. Either road remains open until delivery.
export const letters: Letter[] = [
  {
    id: "seam",
    hint: "Listen for knocks below the toll road",
    district: "courier",
    from: 19,
    title: "Three knocks for daylight",
    voice: "Hett · Pit captain",
    opening:
      "Hett knocks on the boards across the old shaft. Three knocks come back. Six men have dug through to a second seam beneath the king’s toll road. The sheriff will hear them soon.",
    paths: [
      {
        at: 93,
        action: "Shore up the lower gallery",
        task: "Bring the pit plan to the sawyers.",
        reward: goods({ wood: 8, stone: 6 }),
        ending:
          "The last man out is carrying half a door. Hett laughs. He has never once come up empty-handed. The sawyers send their spare beams to your builders.",
      },
      {
        at: 87,
        action: "Put the miners on the toll road",
        task: "Show the foreman where to dig a ditch.",
        reward: fort,
        ending:
          "The sheriff rides out with a warrant and comes back on foot. Hett’s ditch is already six feet deep. The miners take turns on the gate.",
      },
    ],
  },
  {
    id: "stag",
    hint: "Find the blue stag among the poppies",
    district: "courier",
    from: 94,
    title: "The flag in the poppies",
    voice: "Sella · Standard bearer",
    opening:
      "A blue stag flies from a spear in the field where the Vale Guard fell. Sella pulls a strip of red wool from a knot in the silk. Every household that lost a rider has tied one here.",
    paths: [
      {
        at: 74,
        action: "Raise the old company",
        task: "Carry the standard to the northern grain village.",
        reward: orders("field", 2, "shield"),
        ending:
          "Sella expects a dozen grey soldiers. Thirty daughters and sons come down the hill with their parents’ shields. The knots stay on the flag.",
      },
      {
        at: 72,
        action: "Read out the names",
        task: "Take the ribbons to the old prison camp.",
        reward: goods({ "training XP": 130, gems: 50 }),
        ending:
          "Halfway through the list a voice answers from the back of the crowd. By nightfall four of the red knots have been untied.",
      },
    ],
  },
  {
    id: "doves",
    hint: "Watch the white birds above the ridge",
    district: "abbey",
    from: 11,
    title: "The white post",
    voice: "Perrin · Keeper of birds",
    opening:
      "Every morning a white dove comes home with a grain of blue glass under its wing. Today it carried a sliver of mirror. Someone on the ridge is trying to tell Perrin where the hostages are.",
    paths: [
      {
        at: 56,
        needs: "pledge",
        action: "Call the council as witnesses",
        task: "Win the stonemasons’ pledge at the council seat.",
        reward: goods({ gems: 170 }),
        ending:
          "The bird banks once above the cloister. In the silence the councillors see a second flash below the ridge. Perrin brings his sister home before the vote.",
      },
      {
        at: 67,
        action: "Follow the flock at first light",
        task: "Find the hidden signal station.",
        reward: orders("field", 2, "focus", "haste"),
        ending:
          "A chain of mirrors runs from the ridge to the camp. The prisoners turn each glass east. The rising sun picks out every hidden sentry.",
      },
    ],
  },
  {
    id: "effigy",
    hint: "Look for a knight’s tomb in the armoury",
    district: "abbey",
    from: 54,
    title: "The borrowed face",
    voice: "Ivet · Stone carver",
    opening:
      "The knight on the tomb has Ivet’s face. She carved it herself when the family would give her no likeness. Now a man in a patched coat has come to pay for his own funeral.",
    paths: [
      {
        at: 46,
        action: "Give him back his name",
        task: "Bring his signet to the parish register.",
        reward: relic(0, 10, 3, "ward"),
        ending:
          "The clerk draws a line through the burial entry. The knight sets his helm on Ivet’s bench. She has earned it by wearing his face for seven winters.",
      },
      {
        at: 3,
        action: "Let him stay buried",
        task: "Escort him to the other armoury to break his sword.",
        reward: goods({ ore: 22, "training XP": 140 }),
        ending:
          "The sword becomes seven chisels. By spring the quiet man in the patched coat can carve a rose as well as Ivet.",
      },
    ],
  },
  {
    id: "fiddle",
    hint: "Follow the music in the mill towns",
    district: "mill",
    from: 29,
    title: "One string left",
    voice: "Bram · Fiddler",
    opening:
      "Bram can play the tune that opens the sluice gates with a single string. A royal officer has offered new strings for a private lesson. Bram has asked you to carry his answer.",
    paths: [
      {
        at: 28,
        needs: "fort",
        action: "Teach the town a new tune",
        task: "Fortify the castle town to shelter the players.",
        reward: orders("field", 3, "regen"),
        ending:
          "Bram plays the first bar. A hundred shutters fly open and the town sings the rest. The officer buys a seat and stays for supper.",
      },
      {
        at: 36,
        action: "Sell him the wrong ending",
        task: "Deliver a false score to the officer’s agent.",
        reward: goods({ gold: 380, wood: 5 }),
        ending:
          "At the officer’s first recital the millers lift a flour chute. He leaves a white outline on his chair and a purse under it.",
      },
    ],
  },
  {
    id: "egg",
    hint: "Search the lair by the kilns",
    district: "mill",
    from: 117,
    title: "An ember in the flour",
    voice: "Merrit · Kiln tender",
    opening:
      "A red egg lies in a brass mixing bowl at the back of the lair. It rocks whenever the ovens cool. Merrit has slept by the fire for six nights, afraid to let it go out.",
    paths: [
      {
        at: 39,
        action: "Find the other nest",
        task: "Carry the bowl into the southern dragon lair.",
        reward: relic(3, 14, 4, "cinder"),
        ending:
          "A long claw draws the bowl into a bed of coals. Merrit finds a pair of gauntlets on the way out, warm all the way to the fingertips.",
      },
      {
        at: 108,
        action: "Raise it by the kilns",
        task: "Set up a warm nursery with the potters.",
        reward: orders("lair", 3, "ward", "regen"),
        ending:
          "The little beast sneezes soot through every chimney in the lane. The potters learn to make a salve for burns before they teach it to fly.",
      },
    ],
  },
  {
    id: "scales",
    hint: "Trace the clipped silver to the mint",
    district: "city",
    from: 75,
    title: "The weight of a crown",
    voice: "Alis · Assayer",
    opening:
      "By law the royal crown weighs as much as a hundred coins. Alis counts out a hundred and sixteen. She sets the extra coins in a row. Each bears the same fresh nick.",
    paths: [
      {
        at: 77,
        action: "Open the accounts",
        task: "Put the clipped coins before the public court.",
        reward: goods({ gems: 120, ore: 8 }),
        ending:
          "For the first time in living memory a baker weighs the taxman’s silver. Alis strikes a new set of weights from the mint master’s chain.",
      },
      {
        at: 21,
        action: "Buy the die",
        task: "Meet the engraver outside the court.",
        reward: goods({ gold: 620 }),
        ending:
          "The engraver takes the die out of his boot. By dusk the clipped coins have bought a week’s wages for your army. Alis locks her scales away.",
      },
    ],
  },
  {
    id: "masks",
    hint: "Find the silversmiths’ workshop",
    district: "city",
    from: 96,
    title: "A room of silver faces",
    voice: "Ossa · Mask maker",
    opening:
      "Every spy at tonight’s ball will wear a mask of the same smiling woman. Ossa points out a tiny difference. The king’s informers have a star punched behind the left ear.",
    paths: [
      {
        at: 98,
        action: "Trade masks at midnight",
        task: "Carry a matched pair to the musicians’ door.",
        reward: orders("field", 2, "crit", "focus"),
        ending:
          "At midnight the musicians change key. The informers follow a girl with a silver star into a broom cupboard. Your scouts walk out with the watch list.",
      },
      {
        at: 75,
        action: "Melt the stars down",
        task: "Return the marked silver to the mint vaults.",
        reward: relic(1, 6, 3, "mercy"),
        ending:
          "Ossa beats the silver into two curved plates. The faces are gone. On the inside of each plate she leaves a single star.",
      },
    ],
  },
  {
    id: "steeple",
    hint: "Look for a steeple above the flood",
    district: "river",
    from: 79,
    title: "A parish under water",
    voice: "Roe · Net maker",
    opening:
      "When the valley flooded, the tax roll went down with the church. The king still collects rent on every drowned cottage. Roe has hooked the parish chest with her net.",
    paths: [
      {
        at: 100,
        needs: "pledge",
        action: "Strike out the missing houses",
        task: "Win the archivists’ pledge to amend the roll.",
        reward: goods({ gold: 560, gems: 80 }),
        ending:
          "The archivists row from chimney to chimney. The royal collector must name each tenant before he can demand his rent. He gets as far as a nesting heron.",
      },
      {
        at: 58,
        action: "Keep the old names alive",
        task: "Bring the roll to the raft builders.",
        reward: goods({ wood: 18, stone: 12 }),
        ending:
          "By morning each raft has a brass number at the prow. Roe pushes off from her old front step and takes her street with her.",
      },
    ],
  },
  {
    id: "tempest",
    hint: "Track the dragon over the islands",
    district: "river",
    from: 4,
    title: "The storm keeper",
    voice: "Ash · Lighthouse keeper",
    opening:
      "Whenever lightning hits the tower the dragon answers with fire. Ash lifts the copper rod from the roof. A nest of tiny brass whistles has been soldered to the point.",
    paths: [
      {
        at: 40,
        action: "Turn the whistles on their maker",
        task: "Find the false keeper in the island dungeon.",
        reward: orders("dungeon", 3, "counter", "guard"),
        ending:
          "The false keeper comes to the door in his nightshirt. Two dozen islanders are waiting with shields and a very good imitation of a dragon.",
      },
      {
        at: 121,
        action: "Draw the storm into glass",
        task: "Take the scorched copper to the glassworks.",
        reward: relic(2, 16, 4, "ward"),
        ending:
          "The glassblower catches a fork of blue light in the breastplate. Far out at sea the dragon banks once and leaves the tower in peace.",
      },
    ],
  },
  {
    id: "grey",
    hint: "Follow the grey horses to a council seat",
    district: "moor",
    from: 123,
    title: "A mare without a brand",
    voice: "Fen · Horse thief",
    opening:
      "Fen stole a single grey mare from the royal stud. Sixty more followed. By law a branded horse belongs to the king. Fen has checked every flank twice.",
    paths: [
      {
        at: 15,
        needs: "pledge",
        action: "Claim the herd for the commons",
        task: "Win the millers’ pledge in the castle town.",
        reward: orders("field", 3, "haste", "counter"),
        ending:
          "Each family lends the village a horse for watch duty. Fen turns up first, riding a stubborn mule he insists he paid for.",
      },
      {
        at: 81,
        action: "Run the horses past the customs house",
        task: "Meet the horse traders by the old post.",
        reward: goods({ gold: 720, "training XP": 120 }),
        ending:
          "The king’s riders search sixty empty stalls. Fen taps a fat purse against his palm. One grey mare waits for him by the back door.",
      },
    ],
  },
  {
    id: "jaw",
    hint: "Search the dragon’s hunting ground",
    district: "moor",
    from: 125,
    title: "Teeth in the peat",
    voice: "Linnet · Bog cutter",
    opening:
      "What the hill folk call the Devil’s Steps are teeth. Beneath the peat, a dragon’s skull still grips the spear of the first king. Linnet’s knife will cut the haft but the head is solid gold.",
    paths: [
      {
        at: 83,
        action: "Free the spearhead",
        task: "Bring a tracing of the jaw to the deep forge.",
        reward: relic(4, 5, 5, "axe"),
        ending:
          "The smith refuses to make a second king’s spear. He hammers the gold into greaves for the rider who crossed the moor to find him.",
      },
      {
        at: 62,
        action: "Leave the old jaw shut",
        task: "Find the company that lost the spear.",
        reward: orders("lair", 3, "might", "crit"),
        ending:
          "The old company has no king left to follow. Linnet shows the riders a gap beneath the jaw where a spear can slip past the scales.",
      },
    ],
  },
  {
    id: "hart",
    hint: "Follow the white hart into the woods",
    district: "estates",
    from: 50,
    title: "The white hart’s price",
    voice: "Caro · Forester",
    opening:
      "A silver collar glints beneath the white hart’s mane. The keeper who put it there is in the stocks for losing the king’s favourite animal. Caro has found the key.",
    paths: [
      {
        at: 34,
        action: "Set the keeper free",
        task: "Bring the key to the bailiff’s yard.",
        reward: orders("field", 2, "regen", "guard"),
        ending:
          "The keeper opens the fence all the way to the river. That night he brings your wounded through a path even the royal hunt has never used.",
      },
      {
        at: 64,
        action: "Collect the royal bounty",
        task: "Lead the hart back to the hunting lodge.",
        reward: goods({ gold: 840 }),
        ending:
          "Caro counts the coins and walks home without a word. When the king rides out to hunt the next morning the whole forest is quiet.",
      },
    ],
  },
  {
    id: "pie",
    hint: "Find the royal kitchens",
    district: "estates",
    from: 43,
    title: "A knife in the king’s pie",
    voice: "Joan · Head cook",
    opening:
      "The royal taster has put his knife through a pie and hit iron. Inside is a heavy key. Joan has baked twelve pies for twelve captains. She needs an answer before the last course.",
    paths: [
      {
        at: 113,
        action: "Send the pies to the prisoners",
        task: "Slip the tins through the kitchen entrance.",
        reward: orders("last", 2, "counter", "regen"),
        ending:
          "Eleven cells swing open. The twelfth key opens a door behind the throne. Joan lays an extra dozen places for the day you enter the keep.",
      },
      {
        at: 134,
        action: "Let the captains eat",
        task: "Take the seating plan to the steward.",
        reward: goods({ ore: 24, gems: 150 }),
        ending:
          "Each captain accuses his neighbour of plotting the escape. Joan empties the officers’ strongbox while they argue over the gravy.",
      },
    ],
  },
  {
    id: "loaf",
    hint: "Look for a baker on the grain road",
    district: "gate",
    from: 84,
    title: "The baker’s toll",
    voice: "Els · Bread seller",
    opening:
      "Els cuts open a loaf. In the crumb is a perfect impression of the bolt on Highcastle’s postern. Every day she must give the watch a loaf to get through that door.",
    paths: [
      {
        at: 105,
        needs: "fort",
        action: "Keep a road open for the bakers",
        task: "Fortify the other royal grain village.",
        reward: orders("last", 2, "shield", "ward"),
        ending:
          "The bread carts grow longer every morning. On the day of the assault the gate guard will find four shields under the flour sacks.",
      },
      {
        at: 107,
        action: "Build a copy of the bolt",
        task: "Give the loaf to the royal carpenters.",
        reward: orders("gate", 2, "guard", "regen"),
        ending:
          "The carpenters make a latch that can be lifted from either side. Els keeps the first warm loaf for herself.",
      },
    ],
  },
  {
    id: "range",
    hint: "Visit the siege camp under Highcastle",
    district: "gate",
    from: 86,
    title: "Two fingers short",
    voice: "Hale · Range finder",
    opening:
      "Hale holds two fingers to the horizon. Every stone his crew has thrown falls that far short of the keep. Through the smoke you can see exactly what he has been missing on purpose. The hospital is still lit.",
    paths: [
      {
        at: 25,
        action: "Move the hospital",
        task: "Secure the mine galleries as a shelter.",
        reward: orders("gate", 2, "might", "crit"),
        ending:
          "One by one the lamps go out. When the last stretcher is safely underground, Hale lifts his two fingers. The next stone strikes the gate.",
      },
      {
        at: 92,
        action: "Pay the crew to desert",
        task: "Bring safe conduct to the royal pay office.",
        reward: relic(5, 3, 5, "mercy"),
        ending:
          "The siege crew carries the patients out on the timbers of their own engine. Hale leaves his marching boots at the hospital door.",
      },
    ],
  },
];
