// Gareth speaks first. The chronicler reads the second line.
export const garethLines = {
  petition: [
    "The false milestone",
    "My brother cut a wolf into that stone. I buried him six miles north of where it stood. Someone has moved it again.",
    "Gareth hands over his axe, haft first. A column of sleds is following the old road. He asks for seven days under a white flag.",
  ],
  trace: [
    "The wolf’s nose",
    "Take a lamp down to the mine. Run your hand under the wolf’s jaw. My brother left a mark there that no thief would know to copy.",
    "A white strip of linen flies from each gate. The sentries have orders to leave the search parties alone.",
  ],
  fork: [
    "Two sets of tracks",
    "Three little teeth under the jaw. It’s his stone. The sleds went south. The man who turned it went north, wearing my brother’s boots.",
    "The last horn is good for one call. Send the dogs to the sleds or set them on the man with the iron heels.",
  ],
  warn: [
    "Sound the long call",
    "One long note. They’ll hear it through the snow. Bring the dogs to the sawmill and I’ll cut a path through the drifts.",
    "A scrap of red wool hangs from a branch. Beyond it, the runners have cut a single deep track into the ice.",
  ],
  hunt: [
    "Follow the iron heels",
    "There’s a nail missing from the left heel. I wore those boots for a winter before he took them off my feet. Follow me to the camp.",
    "Three short notes turn the dogs north. The last driver on the southern road stops to listen, then pushes on.",
  ],
  safe: [
    "Eleven sleds",
    "I counted ten. Then a girl came out of the trees pulling her father on a door. Eleven. Write eleven in the book.",
    "The man in the stolen boots gets away. The drivers offer their ropes and timber for two crossings, wherever the ice closes first.",
  ],
  taken: [
    "The toll keeper",
    "He took a copper for every traveller he sent into the drifts. All that silver in his purse, and he still wore my brother’s boots.",
    "The toll keeper hangs up his keys. Gareth sends a weapon from the seized armoury. No runners come back from the southern road.",
  ],
  late: [
    "Snow over the tracks",
    "I found a child’s mitten on the road. I’ve put it where the wolf can see it. I’m going to stand here a little longer.",
    "The snow has filled the prints. A watchman brings the search horn back to the gate without a word.",
  ],
} as const;

export const garethLetters = {
  safe: [
    "The eleventh driver",
    "That girl you saved can drive a team now. She says the trees in your country are so tall she has to lie down to see the tops.",
    "A door arrives at the orchard on two runners. The driver has carved eleven wolves into the boards.",
  ],
  taken: [
    "The book of tolls",
    "I found your road in his ledger. Look under the bridge for a purse nailed to a beam. It belongs to the families of the missing.",
    "At the orchard gate a line of families waits for the clerk to open the book. Each carries a single copper.",
  ],
  late: [
    "A second stone",
    "We have set the stones in pairs now. If a traveller can see only one wolf, they wait for daylight.",
    "The orchard children paint a second wolf on the gate. They leave the first one facing home.",
  ],
} as const;
export type GarethEnding = keyof typeof garethLetters;
