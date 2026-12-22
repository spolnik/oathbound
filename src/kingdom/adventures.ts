import type { Effect } from "../status";
import type { Terrain } from "./tactics";

// A road won in the first two acts changes the following battles. The
// third encounter is the destination. Its outcome is tied to the second road.
export type Stop = {
  name: string;
  story: string;
  ground: Terrain;
  foes: number[];
  level: number;
};
export type Road = Stop & { boon: Effect; gift: string };
export type Tale = {
  key: string;
  ironPower?: number;
  title: string;
  chapter: number;
  hook: string;
  captains: [number, number];
  companions: [number, number, number];
  ward: number;
  honour: string;
  roads: [[Road, Road], [Road, Road]];
  last: Stop;
  endings: [string, string];
};
export const adventures: Tale[] = [
  {
    key: "mill",
    ironPower: 1.13,
    chapter: 0,
    title: "The Last Loaf",
    captains: [10, 7],
    companions: [0, 1, 3],
    ward: 3,
    honour: "Keeper of the mill",
    hook: "Ironhold has flour for one more dawn. Elara knows where the miller hid his grain. Ride through Darius’s lines and bring the bread wagons home.",
    roads: [
      [
        {
          name: "Miller’s ford",
          story:
            "The miller’s sons are pinned against the weir. Pull them out and they’ll ferry the company across.",
          ground: "River crossing",
          foes: [13, 12, 12],
          level: 16,
          boon: "haste",
          gift: "Ferrymen",
        },
        {
          name: "The old granary",
          story:
            "The grain sacks make good cover. Take the yard and the mill hands will line your carts with oak.",
          ground: "Battlements",
          foes: [14, 13, 12],
          level: 16,
          boon: "shield",
          gift: "Oak screens",
        },
      ],
      [
        {
          name: "Bell tower",
          story:
            "The bell can summon the town guard. It will also tell Darius exactly where the wagons are.",
          ground: "High ground",
          foes: [14, 13, 12, 12],
          level: 17,
          boon: "counter",
          gift: "Town guard",
        },
        {
          name: "Wild orchard",
          story:
            "Follow the charcoal burners below the ridge. They’ll guide you through the smoke to the back of the siege lines.",
          ground: "Forest edge",
          foes: [14, 12, 13, 13],
          level: 17,
          boon: "might",
          gift: "Charcoal burners",
        },
      ],
    ],
    last: {
      name: "The hungry gate",
      story:
        "Darius sets his banner in the road. Behind him the bakers are already lighting their ovens. Break his blockade.",
      ground: "Battlements",
      foes: [8, 2, 4, 6],
      level: 22,
    },
    endings: [
      "The bell cracks on the seventh stroke. The guard still comes. At dawn the miller cuts the first loaf and passes half to a prisoner in Darius’s red.",
      "The wagons roll in so quietly that the town wakes to the smell of bread. For years, children leave apples for the charcoal burners at the orchard wall.",
    ],
  },
  {
    key: "names",
    chapter: 1,
    title: "A Bell for the Lost",
    captains: [9, 10],
    companions: [5, 2, 6],
    ward: 6,
    honour: "Voice of Briarwatch",
    hook: "Every toll takes a name from the parish book. Imani has sewn the last page into her coat. Reach the belfry before the dead forget who they were.",
    roads: [
      [
        {
          name: "Sunken nave",
          story:
            "A choir still sings under the flooded roof. Drive off the grave robbers to learn their warding verse.",
          ground: "River crossing",
          foes: [14, 13, 12],
          level: 14,
          boon: "ward",
          gift: "Choir’s verse",
        },
        {
          name: "Thorn ditch",
          story:
            "The thorns close behind every rider. Clear a passage for the returning hunters.",
          ground: "Forest edge",
          foes: [12, 12, 13, 13],
          level: 13,
          boon: "crit",
          gift: "Thorn arrows",
        },
      ],
      [
        {
          name: "House of ink",
          story:
            "Save the bookbinders and they will make a copy for every family that lost a name.",
          ground: "Battlements",
          foes: [18, 14, 12, 13],
          level: 14,
          boon: "regen",
          gift: "Healers’ ink",
        },
        {
          name: "Mourner’s stair",
          story:
            "Take the narrow stair. The sexton can melt the clapper into spear points if you keep Malrec busy.",
          ground: "High ground",
          foes: [18, 13, 12, 12],
          level: 13,
          boon: "haste",
          gift: "Bell metal",
        },
      ],
    ],
    last: {
      name: "Briar belfry",
      story:
        "The Dread King swings the bell by hand. Imani opens her coat and begins to read. Give her time to finish.",
      ground: "Battlements",
      foes: [15, 14, 12, 18],
      level: 16,
    },
    endings: [
      "At sunrise there are forty copies of the parish book. In every margin the dead have added their own small corrections.",
      "The empty bell moves in the wind. No sound comes out, but when the sexton whispers his daughter’s name, a voice in the grass answers.",
    ],
  },
  {
    key: "ember",
    ironPower: 1.1,
    chapter: 2,
    title: "One Red Lantern",
    captains: [37, 38],
    companions: [8, 9, 11],
    ward: 11,
    honour: "Lantern bearer",
    hook: "Seraph carries the last coal from Frosthaven’s hearth. Escort her over the frozen river. If the lantern goes dark the orphan sleds will miss the turn.",
    roads: [
      [
        {
          name: "Coldwater bridge",
          story:
            "Take the bridge back from the rune wardens. The ferryman has wool blankets and a dry place to bind wounds.",
          ground: "River crossing",
          foes: [52, 13, 12, 12],
          level: 15,
          boon: "regen",
          gift: "Dry blankets",
        },
        {
          name: "Goat track",
          story:
            "A line of axe cuts marks a shelf above the river. Cut the lead rope free and the guides will haul up the sleds.",
          ground: "High ground",
          foes: [52, 54, 12],
          level: 16,
          boon: "haste",
          gift: "Rope guides",
        },
      ],
      [
        {
          name: "The watch fire",
          story:
            "Relight the beacon for the stranded families. The watch can teach you how to resist the Queen’s cold.",
          ground: "Battlements",
          foes: [61, 64, 64],
          level: 16,
          boon: "ward",
          gift: "Hearth warmth",
        },
        {
          name: "Glacier tunnel",
          story:
            "Open a tunnel under the ice for the sleds. The miners carry picks sharp enough to split a throne.",
          ground: "Caverns",
          foes: [52, 54, 53, 52],
          level: 14,
          boon: "might",
          gift: "Ice picks",
        },
      ],
    ],
    last: {
      name: "Whitewater",
      story:
        "The Ice Queen walks out onto the river. The ice beneath her feet cracks across the river. Leave the marked rows before the whiteout. Keep Seraph standing.",
      ground: "River crossing",
      foes: [65],
      level: 28,
    },
    endings: [
      "Lanterns answer all along the bank. By the time the last sled reaches Frosthaven, a hundred little fires have taken the place of one.",
      "The children draw a sun on the roof of the tunnel in soot. In spring it floats into the valley, a dark wheel turning slowly in the ice.",
    ],
  },
  {
    key: "seed",
    chapter: 3,
    title: "The Stolen Spring",
    captains: [27, 28],
    companions: [23, 25, 26],
    ward: 26,
    honour: "Root tender",
    hook: "Ithil carries the seed of the last free grove. The king’s gardeners are hunting her. Choose where the new forest will take root.",
    roads: [
      [
        {
          name: "Glass pools",
          story:
            "The royal gardeners have stopped the water with cut glass. Free the spring and draw its sap into your flasks.",
          ground: "River crossing",
          foes: [20, 22, 50],
          level: 14,
          boon: "regen",
          gift: "Silver sap",
        },
        {
          name: "The fox trails",
          story:
            "Release the exiled scouts from the king’s nets. Their whistles call every bow in the wood.",
          ground: "Forest edge",
          foes: [20, 19, 24, 22],
          level: 10,
          boon: "focus",
          gift: "Fox scouts",
        },
      ],
      [
        {
          name: "Open meadow",
          story:
            "Defend the families planting in plain sight. The meadow riders will charge when you give the word.",
          ground: "High ground",
          foes: [49, 19, 24, 22],
          level: 10,
          boon: "haste",
          gift: "Meadow riders",
        },
        {
          name: "Under the palace",
          story:
            "Hide the seed in a crack beneath the palace. The old roots can still turn a sword.",
          ground: "Caverns",
          foes: [62, 50, 20],
          level: 11,
          boon: "counter",
          gift: "Living roots",
        },
      ],
    ],
    last: {
      name: "The green road",
      story:
        "Aurelion draws a perfect circle in the moss. He has never let a single root grow outside it. Cross the line.",
      ground: "Forest edge",
      foes: [51, 49, 50, 22],
      level: 11,
    },
    endings: [
      "The new trees grow in the shape of the tents that sheltered them. Nobody can agree where one family’s orchard ends and the next begins.",
      "The first root comes up through the throne. Aurelion’s chair bears white blossoms every year, even when it stands empty.",
    ],
  },
  {
    key: "shift",
    ironPower: 1.08,
    chapter: 4,
    title: "The Night Shift",
    captains: [35, 37],
    companions: [33, 34, 36],
    ward: 36,
    honour: "Breaker of chains",
    hook: "A hammer strikes three times below Copperhall. Ormund hears a crew answering from the condemned seam. Get them out before the furnace opens.",
    roads: [
      [
        {
          name: "Chain lift",
          story:
            "Win the brake house and the liftmen will let you ride down on the counterweight.",
          ground: "High ground",
          foes: [52, 54, 30],
          level: 14,
          boon: "haste",
          gift: "Lift crew",
        },
        {
          name: "The slag run",
          story:
            "Free the smiths from a flooded works. They can beat the boiler plate into shields.",
          ground: "Caverns",
          foes: [52, 31, 32, 30],
          level: 13,
          boon: "guard",
          gift: "Boiler plate",
        },
      ],
      [
        {
          name: "Powder vault",
          story:
            "Blast a new shaft to the surface. The powder master offers you his last three charges.",
          ground: "Caverns",
          foes: [54, 53, 52, 32],
          level: 11,
          boon: "crit",
          gift: "Black powder",
        },
        {
          name: "Old pump",
          story:
            "Start the pump and let the workers escape along the drain. The cold water will cool the armour.",
          ground: "River crossing",
          foes: [52, 52, 53, 54],
          level: 11,
          boon: "shield",
          gift: "Cold steel",
        },
      ],
    ],
    last: {
      name: "Mouth of the forge",
      story:
        "A giant rises from the melt. Strike often to vent the Magma Titan before the forge erupts.",
      ground: "Caverns",
      foes: [67],
      level: 26,
    },
    endings: [
      "A second mountain of spoil rises under the stars. A miner pushes his head through the dust and asks whether the night shift is finally over.",
      "The river runs bronze until morning. At the end of the drain the last worker climbs out with a canary tucked inside his beard.",
    ],
  },
  {
    key: "wing",
    chapter: 5,
    title: "A Debt of Fire",
    captains: [47, 48],
    companions: [45, 43, 46],
    ward: 46,
    honour: "Ash keeper",
    hook: "Grib stole a dragon egg to buy his clan’s freedom. The shell is cracking. Return the hatchling before its mother burns the marsh.",
    roads: [
      [
        {
          name: "Reed channel",
          story:
            "Break the nets at the river mouth. The boat crews will screen the hatchling with wet hides.",
          ground: "River crossing",
          foes: [58, 56, 40, 39],
          level: 13,
          boon: "ward",
          gift: "Wet hides",
        },
        {
          name: "Razor ridge",
          story:
            "The wind riders have seen the mother circling. Drive off their pursuers and they’ll share their healing salve.",
          ground: "High ground",
          foes: [63, 56, 39],
          level: 12,
          boon: "regen",
          gift: "Riders’ salve",
        },
      ],
      [
        {
          name: "Clan council",
          story:
            "Expose the buyer before the clan. The witnesses will send their best spears to face the dragon.",
          ground: "Battlements",
          foes: [59, 57, 56],
          level: 13,
          boon: "might",
          gift: "Witnesses",
        },
        {
          name: "Charred nursery",
          story:
            "Return the silver chains to the nest. A clutch of smaller drakes will follow you up the mountain.",
          ground: "Forest edge",
          foes: [60, 64, 64],
          level: 12,
          boon: "shield",
          gift: "Warm scales",
        },
      ],
    ],
    last: {
      name: "Ashwing’s nest",
      story:
        "Ashwing cannot hear Grib over the roar of the flames. Survive her ignition and force her to land.",
      ground: "High ground",
      foes: [16],
      level: 26,
    },
    endings: [
      "Grib sets the buyer’s seal before the mother. She presses it into the ground. A week later, the buyer wakes to find the same mark burned into his door.",
      "The little drakes call out one by one. The mother lowers her wing. Grib leaves the last silver link on the rim of the nest and goes home empty-handed.",
    ],
  },
];
