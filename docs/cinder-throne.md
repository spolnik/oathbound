# The Cinder Throne · Dragon bonds

Start a new war in **Kingdoms → VI · The Cinder Throne → Customize → Grand**. Classic and wars started before this chapter keep their existing lair goals and level curve. The new rules appear only in newly founded Grand VI campaigns.

## The first week

Open **Dragon bonds** above the tavern. Click either the current or next hunting ground to find it on the map. Sarra circles the north, starting at Upper Bank. Orruk starts in the south at Lower Ridge. They change grounds every five days. A wild drake grants Mardok Attack up and Speed up during the opening two turns of a field battle at its location. A visit to an ordinary lair still works as before. Hunt the roaming drake separately once your active company reaches it.

On day one you can pay Saffron Sail's price, but Ivory Tusk is under ash and needs timber. Securing Saffron Sail gives you the trade bonus until day four. Taking Ivory Tusk first puts you on Sarra’s trail. Win the site before pledging support.

| Clan | Seat | Cost |
| --- | --- | --- |
| Ivory Tusk | Upper Bank | 8 wood |
| Saffron Sail | Lower Bank | 12 ore |
| Reed Crown | Upper Ridge | 6 wood and 6 ore |

An ash storm changes direction every third dawn. It blocks caravan traffic through the exposed hall and subtracts 45 gold from its ruler's daily income. A sworn hall has covered stalls and keeps trading while you hold it. Traders at the sheltered hall earn its owner 45 extra gold. The next dawn's gains in the ledger account for the wind changing.

The clans start with one voice of support per dawn, plus one for each sworn hall you hold and one if you control the sheltered market. Recapture a lost hall to restore its voice without paying again. Mardok gains one crown power per dawn plus one if he holds the shelter. He targets the trading halls and lairs, then tries to interrupt the chorus or march against Emberfen.

## Two dragons, two choices

- **Lure.** Spend 6 wood at a sworn hall to call a drake there for four days. Only one pitch fire can burn at a hall. Pitch smoke gives your company Defense up and Regeneration for the first two turns of a hunt. When it clears, the drake returns to its normal circuit.
- **Free.** Hold two sworn halls and meet the drake in person. The first bond needs 40 voices and the second needs 84. Each freed drake gives an item marked with Saint’s Promise or Iron Vigil. One grants Regeneration in sieges and two add Defense up.
- **Hunt.** Fight the drake with the active company. Sarra is level 12 and Orruk is level 15. Veteran adds three levels. A win grants 16 voices, 500 gold, 200 gems, 14 ore, 225 XP and a trophy marked with Cinderwake or Hound of Winter. One kill grants Attack up in sieges and two add Speed up. A loss sends the company back wounded. Ordinary gear replays never resolve a dragon bond.
- **Recruit.** After one broken bond or two held pledges, choose between Veska, who gave up her throne to lead the archers, and Rhaz, who carried his broken standard out of the fire. If both already serve you, the clans offer 800 training XP. The choice can be claimed once.

## Winning

**The morning chorus.** Free both drakes, pledge all three clans and gather 162 voices. Capture the Bell House at Lower Ridge, ring the bells and hold it with at least two sworn halls through three dawns. Mardok can stop the song. Retake lost ground and call the singers back to try again.

**The last tooth.** Break both bonds by any combination of hunts and releases. Gather 162 voices, hold five estates and win 21 battles on Normal or 25 on Veteran. Breach the gate and defeat the defending company at Basalt Citadel. Mardok needs 84 crown power, two different dragon lairs, five estates and 26 or 30 victories to attack Emberfen.

Both sides can regroup one company per week after a field defeat. At the stronghold, choose between a drill costing 125 MP and surgeons costing 240 gold and 4 ore. Both heal the wounded and prepare two turns of support for the next field battle within five days.

Each failed assault reduces the defending keep's starting health by 25 percentage points in the next siege, to a minimum of 25%. The damage belongs to the keep, even if a different army returns to defend it. Field health is unaffected. Medics restore 25% of maximum health between the gate and the last stand.

## Balance runs

The runner uses the default party, the real economy, movement, opposing ruler and combat. One strategy frees both drakes and rings the bells. The other hunts both and besieges the capital. The campaign can be won with mixed choices, which are checked separately in the unit tests. The runner plays the authored map and Ember1 through Ember11 with each strategy on each difficulty. Each trial stops after 120 turns. Medians include defeats and exclude unfinished wars. The scripts do not measure enjoyment or human win rates.

```powershell
node scripts/cinder-balance.mjs 12 | Set-Content -Encoding utf8 .cache/cinder.jsonl
node scripts/karth-report.mjs .cache/cinder.jsonl
```

| Difficulty | Goal | Wins | Losses | Unfinished | Median day | Range | Median first contact | Worst field losses |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Normal | Chorus | 12 | 0 | 0 | 51 | 46–72 | 24 | 15 |
| Normal | Ashes | 11 | 1 | 0 | 48 | 42–95 | 22 | 24 |
| Veteran | Chorus | 6 | 6 | 0 | 69.5 | 61–76 | 40.5 | 17 |
| Veteran | Ashes | 6 | 6 | 0 | 67.5 | 55–93 | 39.5 | 27 |

On the same 48 trials, using Karth Deep's 15-point rule left two sieges unfinished at day 120. Ember4 on Normal had eight assaults and 36 field losses. Ember11 on Veteran had three assaults and 42 field losses. With the new 25-point rule these campaigns ended on days 95 and 91. Across all runs field losses dropped from 464 to 424.

All 48 campaigns recruited an Epic by day 10 and a Legendary by day 30 and reached a stone citadel. No strategy won before day 35. The Normal median is 49 days, one day below the 50–70 day target. The Veteran median is 68.5 days. Revisit the ease of Normal play and the high number of field defeats on long wars, especially Veteran Ember6. Confirm whether players notice both victory paths, understand why the hunt precludes the chorus and use the ash forecast to choose a hall.

## Artwork

Two original sheets generated with the built-in image tool and converted to WebP. The [landmarks](../public/atlas/cinder-landmarks.webp) use three rows of three transparent cells. The [story scenes](../public/atlas/cinder-bells.webp) use two rows of two.

### Landmark prompt

```text
One square transparent-background game asset sprite sheet. EXACTLY NINE ISOLATED cutout map sprites, perfectly regular 3 by 3 grid equal square cells, identical scale, wide empty padding at every cell edge. No overlap, separate islands. NO frame, labels, letters, grid lines, ground plane, shadows or background. Iconic hand painted realistic isometric medieval strategy game miniatures seen from slightly above, tactile chipped materials, finely rendered with dramatic warm key light from upper left, strong clear silhouettes legible at 100px. Volcanic goblin marsh kingdom, warm dark red basalt and ivory horns, banners, turquoise patina, glowing fires, ash, no people.
ROW ONE left to right: (1) Emberfen, a goblin capital of many conical teal roofed timber stilt towers with tattered turquoise pennants and bone tusk gateway. (2) a huge ritual bronze upright bell in an arch of two tusks on a rocky altar with orange fire bowls. (3) the Basalt Citadel, terrifying monumental jagged black stone fortress with huge crown of horns, crimson banners and blazing molten gate.
ROW TWO left to right: three different imposing clan halls. (4) white skull of enormous boar as tent hall above dark red hides on palisades. (5) pale yellow sailcloth tents on a wooden barge, tall masts. (6) three emerald and gold round tiered pagoda huts on stilts with charms.
ROW THREE: (7) an entire majestic scarlet dragon in flight, broad wings spread, angular spines, curved tail. (8) an entire coal black dragon flying with glowing amber underwings and golden horns. (9) goblin trading post with cargo crates, yellow awnings, tall lanterns. Separate each subject by generous fully transparent margins. Each perfectly centered within one ninth of the square sheet.
```

### Story prompt

```text
Square fantasy oil painted cinematics sheet, 4 distinct illustrations on a perfectly even 2x2 grid. Exactly four equal squares edge to edge, split at horizontal and vertical midpoints. No margins, no gutters, no text, no borders, no logos. All 4 scenes have their main subject near the center for widescreen cropping. Sublime dramatic medieval fantasy realism for original game Oathbound. Volcanic marsh kingdom of green goblins under iron tyranny. Silhouettes, rain, tactile detail, exquisite luminous skin, dramatic contrast, sunset and haze, layered epic landscapes, gold and bronze against cold shadow.
Upper left scene: a rough green hand holding a jagged glowing sliver of a gold crown over a brass wine cup that reflects the silhouette of a flying red dragon. Firelit feast, shallow focus.
Upper right: a compassionate wizened female green goblin elder with long pointed ears in weathered turquoise brocades loosens glowing chains around a vast dark red dragon's muzzle in the marsh at twilight. Glowing amber dragon eye sees her.
Lower left: peaceful dawn. One black and one red dragon flying free above a misty turquoise flooded plain, breaking chains trailing from their necks. On a boat in the foreground tiny cheering goblin silhouettes ringing little brass bells over their heads. A wash of luminous sunlight.
Lower right: night siege of the black towering fortress with its crown of horn spires. Rear view of a triumphant short strong goblin warrior in battered heavy bronze armor, at the broken gates, lifting a shattered iron crown overhead. Blazing embers and victorious clan banners lit by firelight. Smoky sky. FOUR separate full bleed images.
```
