# Ironhold · Riding beyond supply

On **The King’s Road → Grand**, select a distant site. Wheat on the route marks where riders start foraging. The orders panel lists the extra movement already included in the quote. If a useful estate can be fortified, the panel prices the work and previews the new route before anything is spent.

In the Starbridge browser fixture the company has 250 MP. A ride to Middle Bank costs 272 MP, including seven steps outside supply. Fortifying Starbridge for 180 gold, three wood and three stone brings the trip down to 132 MP. The company can reach Middle Bank before nightfall. The fixture fixes ownership and removes guards to isolate the price change.

## Rules shared by both rulers

- The three columns around each home are supplied. A linked estate feeds riders on its own land. A linked village or fortified estate also covers neighbouring sites. The fort keeps its stores if the road home is cut.
- On unsupplied ground, add 20 MP per step or 5 with tier III Stables. Bridges, ferries and mounted relays keep their fares. A company can camp on a long approach to a guard but cannot ride through the territory before clearing it. A patrol returning overnight can trap a rider. Select the rider to locate the guard.
- While neither grain village is in enemy hands, the home guard grants Defense up and Counterattack for two turns in local field fights. Inside the keep each village supports a different watch for one turn. Taking the northern village removes Defense up and Regeneration. Taking the southern one removes Speed up and Counterattack.
- A tier III Blacksmith gives the attackers Speed up for two turns in the last stand. A siege camp adds Attack up and Crit up. Survivors of field fights and keep defenses retain their health until their next turn, with a 25% floor. Attackers still carry their gate casualties into the keep. Follow a costly repulse with a fresh company before the defenders recover.
- The winner still takes equipped loot in field fights. The defeated ruler uses compatible pieces from the armory for all seven slots. Only a basic weapon and chestplate can be issued free once per stripped knight.
- Darius can fortify a post to bring an arrival forward, send a wing after grain and carry a cut-off third vote to a coronation. A main company with an urgent blockade to break can still leave the seat.

## Reproducing the balance check

Run from the repository root with Node. The two samples pair the authored map and Highroad1–7, Normal and Veteran, and four scripted strategies. The second sample pursues district stories. Each simulation stops on a victory or after 180 days. A changed order affects later random draws. These runs exercise legal commands and combat, and cannot measure whether a human understands the choices or enjoys the pacing.

```sh
node scripts/ironhold-balance.mjs 8 --extended > basic.jsonl
node scripts/ironhold-balance.mjs 8 --extended --stories > regional.jsonl
node scripts/ironhold-report.mjs basic.jsonl regional.jsonl
```

| Observation | Normal | Veteran | Normal with stories | Veteran with stories |
| --- | ---: | ---: | ---: | ---: |
| Finished by day 90 | 31 / 32 | 32 / 32 | 31 / 32 | 32 / 32 |
| Unresolved at simulation limit | 0 / 32 | 0 / 32 | 0 / 32 | 0 / 32 |
| Scripted player victories | 25 / 32 | 21 / 32 | 22 / 32 | 15 / 32 |
| Median finishing day, completed wars | 38.5 | 41.5 | 39.5 | 38 |
| Earliest to latest finish | 26–101 | 26–82 | 25–115 | 26–78 |
| First sighting or field encounter | 11–31 | 14–36 | 14–31 | 16–36 |
| New Epic or higher recruited by day 10 | 32 / 32 | 32 / 32 | 32 / 32 | 32 / 32 |
| New Epic or higher fielded by day 10 | 14 / 32 | 16 / 32 | 20 / 32 | 16 / 32 |
| New Legendary or higher recruited by day 30 among wars reaching day 30 | 25 / 27 | 28 / 28 | 24 / 24 | 27 / 27 |
| New Legendary or higher fielded by day 30 among wars reaching day 30 | 21 / 27 | 26 / 28 | 16 / 24 | 25 / 27 |
| Second army commissioned | 7–21 | 7–19 | 7–21 | 7–21 |
| Reached a stone citadel | 27 / 32 | 29 / 32 | 25 / 32 | 26 / 32 |
| Builders with ten or more days at tier III | 3 / 8 | 5 / 8 | 4 / 8 | 5 / 8 |
| Conquest / coronation / surrender, either side | 14 / 13 / 5 | 15 / 12 / 5 | 17 / 8 / 7 | 10 / 19 / 3 |
| Most player field defeats in one war | 22 | 17 | 42 | 34 |
| Wars with over twelve player field defeats | 1 / 32 | 2 / 32 | 6 / 32 | 6 / 32 |
| Idle days / travel days, total | 0 / 328 | 0 / 350 | 0 / 332 | 0 / 363 |
| Wars with a dragon victory | 17 / 32 | 15 / 32 | 16 / 32 | 12 / 32 |
| Consecutive losses at the same target | 4 | 31 | 12 | 52 |
| Later field victory after losing first field battle | 5 / 10 | 12 / 15 | 6 / 8 | 11 / 17 |
| War won after losing first field battle | 5 / 10 | 9 / 15 | 5 / 8 | 3 / 17 |
| War won after appealing | 2 / 6 | 7 / 9 | 1 / 4 | 4 / 9 |
| Player field victories with rally / rallies used in combat | 12 / 24 | 14 / 35 | 20 / 43 | 13 / 40 |

## What changed and what still needs work

On the original four maps, the median Normal finish moved from 36.5 to 37 days without stories and from 29.5 to 45.5 with stories. Five of eight Normal Builders spent at least ten days with a stone citadel, up from two. Highroad2’s story Raider previously repeated assaults until the simulation timed out. In this pass Darius won by conquest on day 71. A scripted company that previously spent 20 idle days behind a patrol on Highroad4 now goes after the blocking guard.

Results vary sharply across maps. The four additional maps had Normal medians of 40.5 and 36 days. Overall, 126 of 128 wars finished by day 90. The two longer wars finished by day 115. The Highroad7 Normal Builder with stories won by coronation after 42 field defeats. Inspect why the script kept committing companies there. The 50–70 day Normal target remains open. Check the effect of active resupply and alternative objectives on player decisions before raising travel costs.

On the authored Veteran map with regional stories, the Raider won by conquest on day 35. Darius won the other three by coronation. Across the eight maps, only three of 17 Veteran rulers who lost the first field fight while pursuing stories recovered to win the war. Test whether a new player understands the appeal, rally and counterattack options after losing a company.
