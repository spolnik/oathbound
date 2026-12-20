# The Frozen Pass · The last crossing

Choose **Kingdoms → III · The Frozen Pass → Customize → Grand** on a new campaign. Open **Pass forecast** to find each village, beacon, crossing and siege camp. Classic and older campaigns without a forecast keep their original weather rules.

## Plan a crossing

| Days in each cycle | Abbey | Southwatch | Who can attack an intact gate without supplies |
| --- | --- | --- | --- |
| 1–3 | Open | Snowbound | Ice Queen |
| 4–6 | Snowbound | Open | Ice Queen |
| 7–8 | Open | Open | Player |

The forecast covers the next eight days. Ice stops riders and supply wagons. An engineer crew costs 8 wood and 4 stone. It opens a blocked crossing for **both armies** today and tomorrow. The bridge watch remains until defeated. Opening a road does not cause a thaw.

## Choose a signal

Both armies can rally a routed company at its refuge once a week. Spend 125 MP on the watch for Shield and Attack up or 240 gold and 4 ore for surgeons, Speed up and Regeneration. Decide within two days. The order heals the wounded from that loss and supports the first two turns of the next field fight within five days.

Claim any two towers to call the firekeepers. In **Pass forecast**, spend six wood on one order per eight-day weather cycle. One order covers the entire kingdom, even if you have several companies.

- **Supply the siege** exposes Winter Throne on days 5–8 of the cycle. Your attackers recover 35% of maximum health between the gate and the last stand, including fallen knights. The order expires when the next cycle begins. The weather on the crossings stays the same.
- **Burn engines** resets one occupied camp to three days of construction. The camp must have made at least one day of progress. A second ready camp can still support an attack. Retaking the village destroys the camp.

The two gate rows in the forecast show when the weather allows an attack. Check the other requirements before marching. A failed assault cracks that capital's gate. On days 57, 73 and 89 the deep freeze cracks both gates at dawn. Earlier saves do not receive retroactive storm damage.

| Cracks | Starting HP for defenders | Consequences in combat |
| --- | --- | --- |
| 0 | 100% | Gate follows the forecast. |
| 1 | 75% | Gate stays exposed. Defenders start both fights with Speed down and half healing for two turns. |
| 2 | 50% | Attackers also get Attack up and Crit up for two turns. |
| 3 | 25% | The returning army also freezes for one turn inside the keep. |

The cap applies to gates and last stands. Defenders returning from a field fight keep their lower health if already below the cap.

## Two ways to win

**Exodus.** Hold Upper Pass or Lower Ridge, light the two marked beacons for that village and defeat the watch on its bridge. Even one beacon grants a shield for the first two turns of battle on that crossing. One beacon on each route gives Frosthaven’s defenders Shield and Counterattack. Once the first sleds depart, the escort also grants Speed up and Regeneration. Both bonuses last two turns in both siege battles. Dispatch the sleds in Pass forecast. Protect the village and crossing until dusk. If the Queen interrupts the crossing, the sleds wait for the next safe dusk. Once across, the families arrive the following dusk and award 200 gems. Rescue both villages for the Keeper of the pass ending.

The first village lets you recruit Brynja or Thorek. Brynja raises defense and resistance. Thorek raises attack and speed. Their effects last two turns in surface battles against the Queen or local guards. If both guides are already in your roster you can claim 800 training XP instead.

**Thaw.** Hold five estates, claim two towers and win 18 battles on Normal or 22 on Veteran. Breach Winter Throne while its gate is exposed. Survivors fight the returning army with the health left after the siege and any available camp aid. Winning earns Winterbreaker.

The Queen needs five estates, two towers, 23 victories on Normal or 27 on Veteran and a three-day siege camp in Middle Vale or Lower Bank. Recapture her foothold to destroy the camp.

## Paired balance check

Run `node scripts/winter-balance.mjs 20` to play both strategies at both difficulties on the original map and Flurry1–19. The optional second argument is the first seed. Set `TRACE=1` for company positions, levels, siege health and field results on stderr. The script starts from an ordinary roster, uses automatic combat, seeks towers, restores Company I to command each morning, keeps routed companies at home where possible and uses weekly recall. It can choose firekeeper orders and rally when the rules allow. The Queen now musters on even days through day 14 on both difficulties.

Control runs used the same updated commander on the previous game rules in `5d88e8f`, omitting unavailable firekeeper orders. Routes share starting layouts and random seeds. Their decisions can diverge after the first change. These figures describe scripted play, and each row includes 20 wars. Median days exclude timeouts.

| Route | Difficulty | Wins before → after | Median days before → after | Wars over 100 days before → after | Field losses before → after |
| --- | --- | --- | --- | --- | --- |
| Thaw | Normal | 11 → 14 | 43 → 40.5 | 2 → 0 | 117 → 92 |
| Thaw | Veteran | 5 → 8 | 48 → 61 | 1 → 0 | 177 → 159 |
| Exodus | Normal | 17 → 17 | 47 → 46.5 | 0 → 0 | 65 → 94 |
| Exodus | Veteran | 10 → 7 | 52.5 → 52.5 | 0 → 0 | 137 → 126 |

Eight Veteran assault runs never reached the gate, down from eleven. All 80 wars ended by day 94. Veteran evacuation still needs work. Check whether players know when to abandon an unsafe village and use a signal on the Queen's engines. Watch the repeated engagements on Flurry9 (26 losses on Normal Thaw), Flurry7 (20 on Veteran Exodus), and Flurry19 (18 on Normal Exodus). The Normal siege still finishes quickly on some maps, as early as day 29.

## Art sources

[Story scenes](../public/atlas/winter-pass.webp) and [atlas miniatures](../public/atlas/winter-landmarks.webp) were generated for Oathbound. The game selects cells from each sheet locally.

### Story prompt

```text
An original fantasy strategy game artwork for Oathbound. A SQUARE full bleed sheet of FOUR richly detailed cinematic oil paintings stacked vertically, four equally high wide landscape strips. The edges between strips at EXACTLY 25%,50%,75%, no lines, no borders, no labels, no text. Each strip is a complete 4:1 panorama set in the same alpine winter world, deeply atmospheric painted realism, natural premodern architecture and light, atmospheric snow, sharp silhouette and jewel colors, lavish moody high-end medieval adventure concept art. Main subject at center of each horizontal band.
TOP QUARTER: Through a blizzard a stunning blue glacial river snakes between two steep white snow-covered Alpine mountain shores, two tiny guarded timber bridges, jagged ice, haunting glow of an aurora in a starry violet sky, snow spindrift, silver moonlight.
SECOND QUARTER: A massive monumental stone watchtower with a huge blazing signal bonfire on the summit, on a cliff above a deep blue snow valley. Chain of beacons receding to the horizon. Sparks and firelight in the foreground, a powerful amber flame against dark pines and the cobalt dusk.
THIRD QUARTER: Caravan of covered sleds loaded with village families drawn by shaggy horses carrying their belongings through a high snowy pass. Cinematic backlit silhouettes, lanterns and tattered red pennants, rosy and golden morning sun lighting their way towards a cozy walled medieval haven full of amber lights and chimneys.
BOTTOM QUARTER: Winter Throne, a towering Gothic castle of jagged ice and marble with glowing pale blue windows and high crystalline spires nestled between the peaks, in the first moments of a fiery sunrise. Spearmen march across a thawing river bridge before the keep, blue and gold standards, ice cracking, ribbons of falling meltwater lit by a brilliant pink dawn, red sunlight from the right.
Absolutely no typography or graphic elements. Keep all four horizontal landscapes visually separate, same height in exact quarters of the square image.
```

### Landmark prompt

```text
One SQUARE transparent PNG sprite atlas for a premium original medieval fantasy strategy RPG set in the snow-bound Frozen Pass. Exactly NINE individual isometric architecture miniatures, arranged in a precise 3 by 3 grid of equal invisible square cells. No words, no decoration between cells, no borders, transparent background. Each completely separate object must be centered at the center of its own tile with ample breathing space, contained in the inner 84% of its cell and NOT touching any other objects. Camera looks down 30 degrees from above, showing rooftops and entrances facing the viewer and slightly to the left. Luxurious painterly realism like hand painted historical wargaming dioramas, crisply defined readable silhouettes at tiny game size. Cold blue daylight from top left, deep shadows, frost, copper, thick snow on slate roofs, warm orange light from windows and lanterns, dark green pines. Cutout sprites with compact irregular bases, no floor platforms or big terrain islands. Each row equally sized.
TOP LEFT: tall slender unlit stone signal tower, with a large black iron brazier open at the top, spiral staircase, steep snow-covered roof on an outbuilding, blue banners. TOP MIDDLE: wealthy highland village of steep Nordic wooden houses clustered together with massive snow covered roofs, amber lanterns. TOP RIGHT: a little snowy hamlet of timber Alpine chalets with a waiting covered sled drawn by a shaggy horse in front.
MIDDLE LEFT: Winter Throne, towering elegant magnificent Gothic magical palace made of glossy faceted sapphire ice, seven huge jagged spires, crystalline crown, monumental dark arched entrance, glows from within with brilliant cyan light. MIDDLE CENTER: bright friendly human forest castle with blue pennants, steep blue green shingle roofs under layers of snow, a prominent large keep, timber outbuildings, protective circular stone wall and a welcoming arched gate. MIDDLE RIGHT: a small but imposing medieval Norse fortified village, dark stockade with wooden towers, snow, warm lit buildings.
BOTTOM LEFT: pile of jagged chunky blue-white transparent ice boulders and icicles forming a solid menacing wide horizontal barrier only, like an avalanche across a road, no buildings. BOTTOM MIDDLE: battle camp of dark crimson tents around a bright campfire with crooked spears and sharp defensive stakes, in snow. BOTTOM RIGHT: prosperous medieval gem tower, a high stone tower with glowing purple crystal and snow on its spires.
Produce all nine sprites as one 3x3 sheet with alpha and totally clear gaps, aligned in exact thirds with even spacing.
```
