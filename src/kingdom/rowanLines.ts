// The speaker is part of each local recording key. Leave place names in the UI.
export const rowanLines = {
  petition: [
    1,
    "The three notches",
    "See these cuts in the bark? One for each village I led out of Blackwood. Your timber men have put a fourth mark over mine.",
    "The fourth cut is the king’s axe. At the sawmill, three families still sleep beneath the marked oak.",
  ],
  pledge: [
    1,
    "A promise in green wax",
    "Give me the seal. If I can show it to the foreman before the axes fall, those families can stay.",
    "Rowan folds the writ into the lining of her glove.",
  ],
  writ: [
    1,
    "A bow across the gate",
    "Keep the timber. I took the west gate at dawn. The next cart through it carries the children home.",
    "The watch brings in the company roll. Beside Rowan’s name, a green thread hangs through the page.",
  ],
  broken: [
    1,
    "The fourth cut",
    "I waited at the stump with your seal in my hand. Do you know how long an oak takes to fall?",
    "At dusk the gatehouse changes hands. Rowan returns under a branch of black oak.",
  ],
  friend: [
    3,
    "The bell keeper",
    "Three battles beside her. Three times she carried my wounded. You can put my name under hers.",
    "Elara lays her bell on the table and crosses the yard.",
  ],
  march: [
    1,
    "The green company",
    "Open the gate. We’ll take the abbey road to the mill. If you mean to help, bring timber and leave your seal at home.",
    "Green thread runs from wrist to wrist. The watch stands aside and the archers ride out.",
  ],
  return: [
    1,
    "The last cart",
    "We waited two nights by the mill. Now there’s a whole village at your gate. Will you hear them?",
    "Rowan lays a wheel from a broken cart across the threshold. No one steps over it.",
  ],
  offer: [
    3,
    "The bell without a tongue",
    "Hear that rattle? I took the tongue out of my bell. A little boy on the cart was trying to sleep. We need dry beds before the fever spreads.",
    "Elara unrolls a ferryman’s chart. Across the river flats she has drawn a row of beds in an empty sail loft.",
  ],
  lantern: [
    3,
    "The lantern road",
    "We can carry them as far as the loft. Lend me a watch for one night. The men who took the grain have been coming back for blankets.",
    "Rowan takes the reins. A lamp swings from the axle, lighting a narrow path through the reeds.",
  ],
  vigil: [
    3,
    "One night under arms",
    "Put two by the door. Let the others sleep in turns. If anyone asks, the boy in the blue coat is my son.",
    "In the loft, the children take turns counting the boots that pass beneath the floorboards.",
  ],
  dark: [
    3,
    "An empty loft",
    "I waited for your colours until the oil ran out. Then I woke them all and walked them here. Open the gate.",
    "At the foot of the wall, Rowan lifts a sleeping child from the cart. The gate watch lowers its spears.",
  ],
  hospital: [
    3,
    "The house of lamps",
    "He asked me to put the tongue back in the bell. He wants to ring it himself when the first cart comes in.",
    "At sunrise, clean sailcloth hangs between the beds. The ferrymen set a lamp in every window.",
  ],
  accord: [
    1,
    "Under one roof",
    "You carried the first beam yourself. I didn’t expect that. Mind your head when you come in.",
    "Before nightfall the last family moves indoors. A strip of green cloth hangs from every rafter.",
  ],
  saved: [
    1,
    "A door in the oak",
    "The foreman gave me his axe. We used it to cut a door for the school. Tomorrow I’ll teach them to shoot.",
    "The villages send a cart of seasoned wood each morning the mill flies your colours.",
  ],
  peace: [
    1,
    "Terms at the gate",
    "The silver buys new roofs. I’ll come back, but the next time you sign a writ, read it to me first.",
    "The gates swing open. No names have been struck from the roll.",
  ],
  victory: [
    1,
    "The bow unstrung",
    "You can hang my bow above your chair. Leave me one good hand to plant the acorns.",
    "The armourer counts the captured pieces. The wounded go to the chapel under guard.",
  ],
  defeat: [
    1,
    "A village charter",
    "Give the mill to the people who work it. Sign here. Then I’ll take my place on your wall again.",
    "By torchlight the council signs away its timber levy. The guard limps home.",
  ],
} as const;
export type RowanScene = keyof typeof rowanLines;

export const oakLetters = {
  hospital: [
    "A bell tongue wrapped in blue",
    "Elara sent the boy to me for his first archery lesson. He gave me this for your chapel. He says the bells ought to answer each other.",
    "A faint note travels up the river. From the old sail loft, a second bell replies.",
  ],
  accord: [
    "A beam from the mill",
    "The children asked me to send you this beam for the chapel. They’ve carved their names along the side that faces the sky.",
    "When the new roof goes up, the bell keeper climbs the ladder and reads the names aloud.",
  ],
  saved: [
    "The longbow school",
    "One of my pupils will meet you at the chapel. She has never missed the bell rope at a hundred paces.",
    "A single arrow cuts the rope. For the first time in nine winters, the bell falls silent before midnight.",
  ],
  peace: [
    "The price of a roof",
    "The roofers kept one silver coin from the settlement. They’ve hammered it thin enough to mend a crack in your bell.",
    "The patch holds. The children hear the clear note all the way up the river.",
  ],
  victory: [
    "The unstrung bow",
    "I kept my word and planted the acorns. A man from your chapel asked for a sapling. Give it water, even if he wears the king’s colours.",
    "A young oak takes root in the chapel yard. A bowstring hangs loose between two branches.",
  ],
  defeat: [
    "The free mill",
    "I’m sending you a copy of our charter. Read the last line to the bell keeper. Even a king must ask before he takes a child.",
    "The bell keeper signs the charter below the names of the missing children.",
  ],
} as const;
export type OakEnding = keyof typeof oakLetters;
