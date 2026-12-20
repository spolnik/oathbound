# The exiled houses

Start a new **Grand** war in **IV · The Emerald Court**. The Living roads button opens a council book. Select a seat, spring, oak or palace to find it on the map. Older wars keep the rules they started with.

## Win a vote or cut the road

A house needs its village in your hands, its spring restored and its price paid. Each house supports its patron for the first two turns in local field battles. A pledged house opens a two-way shortcut between its seat and spring for 50 MP. Guards still fight you on arrival.

| House | Pledge | Support | Why they need it |
| --- | --- | --- | --- |
| Hart | 8 wood | Defense up | Repair orchard roofs before the rain |
| Heron | 6 stone | Regeneration | Rebuild a crossing |
| Moth | 300 gold | Speed up | Free the lantern makers |

Aurelion seals one of your open roads at the beginning of each new week. Wait three days or pay 5 wood to reopen it. If you lose a pledged seat, you have three days to retake it. Spend 200 gold once per occupation to gain three more days. Alternatively, pay 400 gold and 6 wood to shelter one delegation in Starfall. The vote stands, but neither side can travel its road until you liberate the village.

Station a company at a restored spring to cut its road. Cutting breaks any pledge. Spend 10 wood and 5 stone at a severed spring to regrow the road and resume negotiations. Once two roads are cut or pledged, choose one available envoy. If both knights already serve, the exiles offer 800 training XP instead.

## Two endings

- **Concord** earns *Voice of the houses*. Restore the Council Oak, secure all three pledges and call the council. Keep a company at the oak for three nights. A pending appeal delays the vote. Losing a pledge or abandoning the oak at dawn disperses the council.
- **Conquest** earns *Thornbreaker*. Cut the Moth road and one other, hold five estates, restore three shrines and win 19 battles (23 on Veteran). Defeat the gate and defenders at Lethwyn Palace. Cutting two roads gives Attack up for the first two turns of the siege. The third adds Speed up.

To besiege Starfall, Aurelion needs Hart or Heron, five estates, three shrines and five more victories than you need.

## Playtest record

Run `node scripts/emerald-balance.mjs 8` from the repository root. The script starts with the normal army on the authored map and Bough1 through Bough7. It plays both strategies on both difficulties and stops after 100 days. Median days include defeats.

| Difficulty | Strategy | Wins | Median days | Range |
| --- | --- | ---: | ---: | ---: |
| Normal | Concord | 8/8 | 39.5 | 33–77 |
| Normal | Conquest | 5/8 | 32 | 25–44 |
| Veteran | Concord | 3/8 | 49 | 30–73 |
| Veteran | Conquest | 2/8 | 46.5 | 38–87 |

All 32 wars ended. Before shelter was available, three of 24 trials exceeded the limit. The new option gives a dispersed army a way to protect a vote without repeated marches. These small scripted samples do not predict player win rates. Normal assaults can finish well before the target of 50–70 days. Two Veteran assaults ended after 24 and 28 defeats. Review repeated field losses before raising the difficulty.

- `npx vitest run tests/emerald.test.ts` covers 64 map layouts, road costs, guards, pledges, occupation, asylum, archive integrity, envoy rewards and victory conditions.
- `node scripts/grand.mjs` checks connected terrain, early rescue access and recruit variety across 600 layouts in all six realms.
- `npx playwright test e2e/kingdom.spec.ts -g "Emerald Court"` uses prepared campaign states to exercise negotiations, travel, reloads and both endings. The siege fixture uses an advanced army. The mobile checks use a narrow browser viewport.

## Illustration sources

Both sheets were created with the built-in image generator and stored locally as WebP files. The story and council use [four scenes](../public/atlas/emerald-court.webp). The map uses [nine transparent landmarks](../public/atlas/emerald-landmarks.webp). Preserve the crop coordinates in HouseCouncil.tsx and landmarks.ts when replacing these sheets.

### Story prompt

```text
Create one square 2-by-2 contact sheet, FOUR square edge-to-edge atmospheric full bleed fantasy environment paintings, exactly divided at the horizontal and vertical midlines, no gutters, frame, text, letters, logos, labels or borders. Each quadrant is a complete illustration, to be used separately as a cinematic background in the original strategy RPG Oathbound, chapter IV The Emerald Court. Each image should compose on its own AND work with the top and bottom quarter cropped. A masterful hand painted realistic oil fantasy illustration with grandeur, rich jewel tones, dramatic fog and light, tangible scale, deep interesting silhouettes, exquisite beautiful ancient architecture grown from wood and carved ivory with sinuous Art Nouveau gold details. All four paintings depict the same majestic forest realm. People should only be distant adult silhouettes, no close ups. Paint the focal action near the center of each image.
Top left: The living roads of Starfall. Glorious warm sunbeams through tall emerald ancient trees and gold leaf foliage, shafts of light on a sinuous white root bridge with intricate golden lattice and tiny green-cloaked riders, crossing a deep ravine of moss and mist. In distance a breathtaking city of elven filigree towers. A visual invitation to explore.
Top right: The drowned orchard. Twilight, mysterious cool violet-blue and indigo atmosphere, a vast still sacred spring reflecting white trees growing out of the water with thousands of golden fireflies and narrow bright red ribbons tied to white branches. A cloaked traveler on a small boat in the midground. A distant fallen arch.
Bottom left: The council at dawn. In a vast open air amphitheatre three delegations of elven adults in saffron, turquoise and violet cloaks gather to make peace beneath a breathtaking gigantic golden oak. Warm autumn sunlight through brilliant golden leaves, intricate white circular stairs, radiant golden lanterns, floating petals. Celebratory and moving.
Bottom right: The severed roads. An awe inspiring ivory white elven palace with spires and terraces perched on the shattered white roots of an enormous tree. Cracked roots folding away into a deep chasm below, scarlet smoke and embers rising, a stormy sunset in vermilion and indigo, a few dark armored figures seen from behind. A tragic sense of victory.
```

### Landmark prompt

```text
One square transparent PNG sprite atlas for the original dark medieval fantasy strategy RPG Oathbound. NINE separate miniature architectural sprites arranged in an exact rigid 3 column by 3 row grid of equal invisible square cells. No words, lettering, dividers, UI, panels, borders, ground plane, square bases, shadows cast on backdrop or sky. Complete transparent gutters and background. Each beautiful isolated landmark is centered horizontally and vertically inside its own square cell with 9 percent clear margin on all four sides. No elements cross into adjacent cells. The silhouettes must read clearly at small size. A consistent slightly elevated three-quarter isometric view (see roof and front), like looking down at exquisite detailed hand painted miniatures from the same world. Rich realist oil paint, restrained film lighting, crisp sunlit edges, fine filigree. Elegant ancient elven stone architecture grown from twisted trees and carved white wood, steep Art Nouveau lancet arches, dark recesses, sumptuous metallic leaf-gold details, vivid emerald roofs and delicate warm glowing windows. Organic rocky footprints. NO characters. Each subject is a different landmark:
Top left: House of the Hart, compact amber-leaf tree entwined with a beautiful amber roofed elven manor, huge branching golden stag antlers atop its doorway.
Top center: House of the Heron, a slender turquoise and white villa with a great ivory heron sculpture over the door, two cypress trees and little pool.
Top right: House of the Moth, dark grape violet tree and elegant high arched amethyst glass conservatory with a large pale moth crest.
Middle left: Lethwyn Palace, an imposing very tall ivory white elven castle with seven gleaming golden spires, grown around a colossal white tree, imposing stairway and emerald roofs.
Middle center: Starfall, a beautiful distinct fortified midnight teal elven capital with multiple blue copper spires, golden star crest, a curved white outer wall, warm lamplight.
Middle right: The council tree. A broad immense ancient hollow oak with a gold leaf crown, an open circular amphitheater of three stone benches curling around the base and hanging lanterns.
Bottom left: Living gate. A dramatic isolated dark twisted root arch overgrown with massive sharp thorns blocking its passage, red glowing embers caught in the brambles. No building behind it.
Bottom center: Sacred spring. Shallow luminous turquoise pool with a cascade from an ivory stone crescent fountain, ferns, mossy stones and tiny luminous flowers.
Bottom right: A small elven hamlet of three green-roofed cottages with ivy and lamps against an oak. Preserve transparent background all around every miniature.
```
