import { pact } from "./pacts";
import type { World } from "./world";
import type { FieldOrder } from "../combat";
import { campaign, production, type Place } from "./realms";
import { names } from "../game";
import type { Effect } from "../status";

type Story = {
  title: string;
  prologue: string;
  vow: string;
  evidence: string;
  demand: string;
  force: string;
  effect: Effect;
  accord: string;
  conquest: string;
  defeat: string;
};
export const claims: Story[] = [
  {
    title: "The king’s other son",
    prologue:
      "Three months before the king died, he put you in charge of the mint. Now Aldric is calling the coins you struck proof of treason.",
    vow: "My brother has the will. I have the account books. Let the towns see both.",
    evidence:
      "At the first village a miller lays a clipped penny on the table. The initials on its rim belong to the late king.",
    demand: "Publish the ledgers",
    force: "Pay the royal guard",
    effect: "guard",
    accord:
      "The ferrymen weigh the silver in public. Aldric places the first honest coin in your palm. The towns keep the scales.",
    conquest:
      "Ironhold opens its vaults. You find the die your father ordered destroyed and strike one last coin for your brother.",
    defeat:
      "Aldric hangs the false dies above the mint. A crowd cheers as the hammer falls on your last decree.",
  },
  {
    title: "The names beneath the bell",
    prologue:
      "Every autumn the trees return the bones of a lost regiment. This year they have returned your daughter’s shoes. Osric is already burning the burial rolls.",
    vow: "I will wake them long enough to ask who gave the order.",
    evidence:
      "Under the first chapel you find a slate covered in children’s names. One has been rubbed out and written again.",
    demand: "Return the dead",
    force: "Raise the night watch",
    effect: "regen",
    accord:
      "Three families bring three pieces of a bell. In the silence after its first toll a girl steps out of the trees, carrying her shoes.",
    conquest:
      "Briarwatch falls. In its cellar your daughter has drawn a map in charcoal. One path leads out of the forest.",
    defeat:
      "Osric orders the last bell melted. By morning there is nothing at your daughter’s door but a pair of dry shoes.",
  },
  {
    title: "A winter of your own",
    prologue:
      "A flood sleeps behind Winter Throne. At Frosthaven, Aldric has promised the valleys a thaw by midsummer. He has never seen the cracks in the dam.",
    vow: "Let them curse my winter. I have seen what spring will do.",
    evidence:
      "On the inside of a signal tower a waterline runs above the highest window. A child has marked it with a blue thread.",
    demand: "Open the spillways",
    force: "March under ice",
    effect: "shield",
    accord:
      "The valley crews open the spillways one by one. The first green shoot appears in the dry bed of the river.",
    conquest:
      "Your riders shutter the signal towers of Frosthaven. You carry the key to the dam on a chain against your heart.",
    defeat:
      "Aldric lights the thaw beacons. A sound like a thousand hoofbeats comes from the hills.",
  },
  {
    title: "The gardener king",
    prologue:
      "The oldest tree at Lethwyn Palace has begun to speak with the voices of the exiles. Oryn would cut a road straight through its heart.",
    vow: "Let every exile be heard, even those who would have my head.",
    evidence:
      "A spring runs clear again. A name appears in the wet bark, carved from the inside.",
    demand: "Offer the exiles seats",
    force: "Call the thorn guard",
    effect: "counter",
    accord:
      "The first council is held among the branches. Oryn takes the lowest seat so the old tree can hear him.",
    conquest:
      "Your archers enter Starfall at sunrise. You order the road replanted, one sapling for each name on the bark.",
    defeat:
      "Oryn drives an axe into the council tree. All through the palace the doors begin to weep sap.",
  },
  {
    title: "The last shift",
    prologue:
      "You sealed the lower rails after a rockfall. Borin calls it a lockout. Tonight a trapped miner knocks back a signal from a shaft marked empty.",
    vow: "Count heads at every lift. We will not leave a soul below.",
    evidence:
      "The first mine yields an old pay slip. Someone was drawing wages for a crew declared dead twelve years ago.",
    demand: "Give the guilds the keys",
    force: "Arm the pit crews",
    effect: "might",
    accord:
      "The guilds take the keys. On the first open train comes a line of miners blinking in the sun, still wearing their number tags.",
    conquest:
      "Copperhall yields its books. You drag a chair to the pit mouth and read the roll until the last miner answers.",
    defeat:
      "Borin rings the shift bell above your empty throne. The answering knocks cease.",
  },
  {
    title: "The debt of fire",
    prologue:
      "A dragon’s heart keeps the furnaces of Basalt Citadel alive. Korr plans to break the chains tonight. Without the fire the reed villages will freeze.",
    vow: "Bring me a flame a dragon gives freely, or bring me the key to its cage.",
    evidence:
      "Beneath the first lair an unchained drake keeps a nest warm with a single feather of flame.",
    demand: "Break the collars",
    force: "Bind the flame",
    effect: "crit",
    accord:
      "One drake rests its chin on a hearthstone. From that fire the children carry a hundred small flames into the fen.",
    conquest:
      "Korr lays down his spear at Emberfen. At the victory feast a dragon’s empty collar serves as your crown.",
    defeat:
      "Korr drops the last collar into your furnace. The doors of the citadel cool enough for the children to push them open.",
  },
];
export type Mandate = {
  sites: number[];
  path?: "accord" | "force";
  dawns: number;
  peace?: true;
};
type View = { chapter: number; reign?: { rival?: boolean } };
export function campaignFor(w: View) {
  const c = campaign[w.chapter];
  return !w.reign?.rival
    ? c
    : {
        ...c,
        homeland: c.citadel,
        citadel: c.homeland,
        team: c.rival,
        rival: c.team,
        enemy: c.team[0],
        story: claims[w.chapter].prologue,
      };
}
export function westernSeats(map: Place[], grand: boolean) {
  const seats: number[] = [];
  const max = grand ? 7 : 4;
  for (const z of [0, max + Number(grand), grand ? 4 : 2]) {
    const rank = (v: Place) =>
      Math.abs(v.z - z) * 2 + Math.abs(v.x - max * 0.57);
    const id = map
      .flatMap((v, i) =>
        !seats.includes(i) &&
        production[v.kind] &&
        v.x >= 0 &&
        v.x <= max + 0.2 &&
        v.z >= -0.2 &&
        v.z <= max + 1.2
          ? [i]
          : [],
      )
      .sort((a, b) => rank(map[a]) - rank(map[b]) || a - b)[0];
    if (id !== undefined) seats.push(id);
  }
  return seats;
}
export function validMandate(w: World) {
  const m = w.mandate;
  if (!w.reign?.rival) return m === undefined;
  return (
    !!m &&
    !w.road &&
    !w.bells &&
    !w.winter &&
    !w.emerald &&
    !w.karth &&
    !w.cinder &&
    !w.dynasty &&
    Array.isArray(m.sites) &&
    m.sites.length === 3 &&
    JSON.stringify(m.sites) ===
      JSON.stringify(westernSeats(w.map, !!w.grand)) &&
    (m.path === undefined ||
      ((m.path === "force" || m.path === "accord") &&
        !!w.sides[0]?.seals?.length)) &&
    Number.isInteger(m.dawns) &&
    m.dawns >= 0 &&
    m.dawns <= 3 &&
    (!m.dawns || m.path === "accord") &&
    (m.dawns === 3
      ? m.peace === true && w.winner === 0 && canRatify(w)
      : m.peace === undefined)
  );
}
export function chooseClaim(w: World, path: NonNullable<Mandate["path"]>) {
  const m = w.mandate;
  if (
    !m ||
    m.path ||
    w.pending ||
    w.rivalQueue ||
    w.depths?.party ||
    w.winner !== undefined ||
    !w.sides[0].seals.length
  )
    return false;
  m.path = path;
  const story = claims[w.chapter];
  w.log.unshift(
    "Day " +
      w.day +
      " · " +
      (path === "force" ? story.force : story.demand) +
      ".",
  );
  return true;
}
// Use the estate owner, not a rider temporarily passing through the town.
export function supportsAccord(w: World, id: number) {
  const owner = w.map[id].owner;
  return (
    owner === 0 ||
    (owner !== null &&
      owner >= 2 &&
      !!w.sides[owner]?.court &&
      !w.sides[owner].court!.fallen &&
      pact(w, 0, owner).status === "Alliance")
  );
}
export const pledged = (w: World) =>
  w.mandate?.sites.filter((id) => supportsAccord(w, id)).length ?? 0;
export const accordWins = (w: World) => 12 + w.chapter + (w.veteran ? 4 : 0);
export const canRatify = (w: World) =>
  w.mandate?.path === "accord" &&
  w.sides[0].wins >= accordWins(w) &&
  w.sides[0].seals.length >= campaign[w.chapter].target &&
  pledged(w) >= 2;
export function mandateDawn(w: World, log: (s: string) => void) {
  const m = w.mandate;
  if (!m || m.path !== "accord" || w.winner !== undefined || w.pending) return;
  if (!canRatify(w)) {
    if (m.dawns)
      log(
        "The western delegates have left. Reclaim two seats to restart the talks.",
      );
    m.dawns = 0;
    return;
  }
  m.dawns++;
  log("The western delegates meet · Dawn " + m.dawns + " of 3.");
  if (m.dawns === 3) {
    w.winner = 0;
    m.peace = true;
  }
}
export function commandOrders(w: World, friendly: boolean): FieldOrder[] {
  const path = w.mandate?.path;
  if (!path) return [];
  const story = claims[w.chapter],
    name = names[campaign[w.chapter].enemy];
  return [
    {
      friendly,
      label: name + " · " + (path === "force" ? story.force : story.demand),
      effects: [story.effect],
      turns: path === "force" ? 2 : 1,
    },
  ];
}
export function rivalScene(w: World, scene: number) {
  const story = claims[w.chapter],
    c = campaignFor(w);
  const answers = [
    "Bring the accounts to Ironhold. Leave your swords at the ford.",
    "I have spent my life burying men you keep calling back.",
    "I promised them spring. Do you know how long a promise lasts in winter?",
    "I remember that tree. It was our home before it was your court.",
    "If they are alive down there, why did you lock us out?",
    "Your fire has a name. The children know it.",
  ];
  if (scene === 0) return [story.title, story.prologue, story.vow];
  if (scene === 1)
    return ["A voice from " + c.citadel, story.evidence, answers[w.chapter]];
  if (scene === 2)
    return [
      "The western road",
      "A messenger reaches " +
        c.homeland +
        " with a map of the three western seats. The ink is still wet where a hand has circled " +
        c.citadel +
        ".",
      "At the gate or at the table, we will settle this before another winter.",
    ];
  if (scene === 3)
    return w.mandate?.peace
      ? [
          story.demand,
          story.accord,
          "Open the gates. Our guests are coming home.",
        ]
      : [
          c.citadel + " falls",
          story.conquest,
          "There will be no second sack. Send in the healers.",
        ];
  return [c.homeland + " falls", story.defeat, answers[w.chapter]];
}
