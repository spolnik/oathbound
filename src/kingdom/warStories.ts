export const gateLines = [
  "The pass is open. At first light, the mountain watch rode down to meet your banner.",
  "On the bridge, two armies halted. The old guard lowered their spears, and let your company cross.",
  "For a thousand years, the stones kept their vigil. Tonight the last blue flame goes out. The ancient kingdoms lie before you.",
  "The royal gates stand open. Beyond them, a single crown awaits its bearer.",
];
export const arenaLines = [
  "Raise your colours, challengers. The Crown Arena will remember the last company standing.",
  "The victor returns. Let the challenger step forward and stake a claim.",
  "The seven houses have named their champions. Let the tournament begin.",
];
export const tales = [
  [
    "At dusk a bell rings beneath the ruined monastery. The last sister of the order is calling for help.",
    "The brothers sealed the infirmary from outside. Within, the fevered sing every word of the oath.",
    "The sick have taken up their shields. They march beside you to the abbot’s door.",
    "The wardens surrender their keys. Somewhere beneath the altar a second bell begins to ring.",
    "Malrec waits in the bell tower. Break his spell, and Seraph will ride beneath your banner.",
  ],
  [
    "Each autumn the forest hunts its own people. This year a child has returned carrying the huntsman’s horn.",
    "The horn can wake the sleeping archers, or lead the hounds away from the village. There is breath for one call.",
    "At your call, the old archers rise. Their arrows still bear the colours of the king who betrayed them.",
    "The hounds follow the horn into the gorge. You hear the village gates close safely behind you.",
    "Aurelion has one arrow left. Take his bow before another winter claims the valley.",
  ],
  [
    "Every night the dead form ranks across the battlefield. Their captain still expects a relief column.",
    "A torn standard lies beside the captain’s grave. Under the silk is a sealed order to retreat.",
    "The standard flies again. The legion turns its empty helms towards the emperor’s tent.",
    "The captain reads the order twice. For the first time in a century his soldiers break formation.",
    "The Lich Emperor holds the last binding chain. Break it, and the legion’s commander will serve of his own will.",
  ],
  [
    "A trail of bright footprints leads up the frozen pass. The queen has stolen the warmth of a hundred hearths.",
    "Beneath the ice you find the lost caravan. Its lanterns still burn with a cold blue fire.",
    "The rescued merchants know an unguarded stair that climbs the western face.",
    "The lanterns melt a path into the mountain. You can hear a heart beating beneath the ice.",
    "Defeat the Ice Queen and carry the shield of winter back to the valley.",
  ],
  [
    "The cathedral burns without smoke. Every dawn the ashes arrange themselves into the name of a living knight.",
    "A voice in the furnace offers you a bargain. Save the choir, or carry the sacred coals into the crypt.",
    "The choir sings as you climb. With each verse another name vanishes from the ashes.",
    "The coals throw long shadows. One of them draws a bow and follows you into the crypt.",
    "The titan lifts his burning hammer. Beyond him an archer waits to see who survives the fire.",
  ],
];
export const choices = [
  ["Free the sick", "Take the keys"],
  ["Wake the archers", "Draw off the hounds"],
  ["Raise the standard", "Read the retreat"],
  ["Rescue the caravan", "Take the lanterns"],
  ["Save the choir", "Carry the coals"],
];
export const promises = [
  "Seraph · Legendary cleric",
  "Thornwake · Unique bow",
  "Corvin · Undead commander",
  "Rimewall · Frost shield",
  "25% Flamus · otherwise Reliquary of Ash",
];
export function sceneIndex(stage: number, choice: number) {
  return stage < 5
    ? 0
    : stage === 5
      ? 1
      : stage < 10
        ? choice === 1
          ? 3
          : 2
        : 4;
}
