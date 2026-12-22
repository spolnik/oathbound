# Tactical campaign checks

## The Tower and Arena

In Grand and Epic, stand on the glowing rune at the end of rounds 2, 5, 8 and so on. The whole company gains its effect for two turns. A frozen or fallen knight cannot claim it. If nobody qualifies, Tower guards get the effect and Arena challengers get nothing. The rune then crosses to the other flank. Tap **Take** followed by the cell name in the banner, or tap the marked cell directly while moving. This spends movement and leaves the action available.

| Tower floors | Rune | Benefit |
| --- | --- | --- |
| 1–20 | Tide | Defense Up |
| 21–40 | Flame | Attack Up |
| 41–60 | Rime | Shield worth 20% of maximum health |
| 61–80 | Thorn | Crit Up |
| 81–100 | Star | Speed Up |

Arena challengers choose the rune by fighting style. The Tower keeps its opening strength through floor ten, rises gently through thirty and asks for stronger gear in the upper halls. The later guardian floors receive an extra boost.

## Ladder check

Run `node scripts/tactical-ladders.mjs`. Each fight starts independently with the starting party given XP for the listed level. This deliberately leaves out the gear accumulated on the climb. All six chapters contribute 100 Tower floors and 100 Arena positions at each map size. The same seed gives identical ladder outcomes at the two sizes. Every encounter had a board and every checked frame had distinct positions on legal ground. No fights ended in a hold.

| Encounters across both sizes | Before, wins | After, wins |
| --- | ---: | ---: |
| Ordinary Tower | 1,062 / 1,080 | 620 / 1,080 |
| Mage floors | 114 / 120 | 54 / 120 |
| Arena | 456 / 1,200 | 440 / 1,200 |

## Paired wars

Run `npx vitest run scripts/tactical-war.test.ts --reporter=verbose`. Each chapter uses Irongate and the same initial random seed for both arms. One run disables tactical combat for all participants in the test harness. The other uses the shipping rules. The two runs diverge as they use random rolls and make different decisions. The scripted west favors repeatable adventures and sieges, ignores some alternate win conditions and uses Auto in combat. Each row represents six wars.

| Map | Combat | West wins | Days | Battles | Rounds per fight | Holds |
| --- | --- | ---: | --- | ---: | ---: | ---: |
| Grand | Conventional | 1 | 63–104 | 6,507 | 4.37 | 38 |
| Grand | Tactical | 2 | 90–98 | 6,719 | 5.42 | 0 |
| Epic | Conventional | 2 | 73–106 | 7,060 | 3.95 | 12 |
| Epic | Tactical | 2 | 89–120 | 7,768 | 5.41 | 0 |

All 14,487 tactical encounters had a board. The western party won 1,175 of 1,250 Tower attempts while progressing and equipping loot. Before the changes it won all 1,174 attempts. Auto chose relief just five times, all on Grand. Review its tradeoff against charging in wounded companies.

The Epic Blackwood run had previously stayed open beyond day 240. After two weeks with the last region open, a siege-ready rival cut off from the capital and every remaining keep can challenge a neutral court on the route. This preserves existing alliances, recent agreements and active truces. The same run ended on day 118. Field duels now also survive settlement and saving on ordinary roads and extra exploration sites.

These are regression checks on a single map seed. Test other seeds, alternate victory paths, late-gear difficulty and actual time to complete a campaign with players before drawing balance conclusions.

## Adventure

Run `node scripts/adventure-balance.mjs 100` to compare the original rules and the tactical board on 100 identical random seeds per row. The script runs 25 scenarios, 5,000 battles in total. Each uses the starter company on Auto with full starting health. The six campaign sieges use the default ram. No run in this sample finished with survivors on both sides of the active wave.

| Encounter | Knight level | Gear | Original wins | Tactical wins | Average rounds, original → tactical |
| --- | ---: | --- | ---: | ---: | --- |
| Outrider Camp | 1 | None | 100 | 100 | 4.00 → 4.12 |
| Highcastle | 5 | None | 100 | 100 | 6.86 → 7.46 |
| Winter Throne | 15 | None | 100 | 100 | 8.89 → 10.63 |
| Lethwyn Palace | 20 | None | 100 | 96 | 10.14 → 11.55 |
| Basalt Citadel | 30 | None | 100 | 98 | 10.41 → 10.82 |
| Dragon hunt 5 | 17 | None | 100 | 100 | 13.05 → 17.07 |
| Hard Tower 10 | 30 | 4★ | 0 | 0 | 6.86 → 6.57 |
| Hard Tower 10 | 30 | 5★ | 29 | 37 | 10.80 → 9.79 |
| Hard Tower 10 | 30 | 6★ | 100 | 98 | 7.28 → 7.17 |
| Hard Tower 50 | 30 | 6★ | 89 | 88 | 10.79 → 13.05 |
| Hard Tower 100 | 30 | 6★ | 86 | 80 | 16.16 → 15.40 |

Each gear profile uses seven pieces with HP, ATK and Speed set bonuses. Four-star and five-star pieces are +12. Six-star pieces are +16. The four-star profile has no substats, five-star pieces have four at +3 and six-star pieces have four at +6. These synthetic kits test several differences together. They cannot isolate star count or tell us how often players will obtain them.

Normal campaign openings remain forgiving. Check whether the extra four rounds on the fifth hunt feel repetitive and how readily players recognize the jump at the first Hard mage. Long runs with recruitment, real gear and manual play are still needed.

## Classic Kingdoms and Wars of Renown

Run the following PowerShell commands in a fresh shell. The western script governs, sends each available company on up to one march per day and resolves battles on Auto. Both sides use the same current strategic rules in each pair. The control disables hex combat and runes. These controls do not reproduce an older release. Each pair starts from the same Irongate seed, but later decisions and rolls diverge.

```powershell
$env:WAR_SAMPLES = "10"
npx vitest run scripts/tactical-war.test.ts -t "classic" --reporter=verbose
$env:WAR_SAMPLES = "4"
npx vitest run scripts/tactical-war.test.ts -t "renown" --reporter=verbose
Remove-Item Env:WAR_SAMPLES
node scripts/tactical-ladders.mjs
```

| Mode | Rules | West wins | Rival wins | Days, median (range) | Battles | Mean final round | Holds |
| --- | --- | ---: | ---: | --- | ---: | ---: | ---: |
| Classic | Control | 25 | 35 | 22 (18–35) | 3,588 | 5.23 | 12 |
| Classic | Tactical | 23 | 37 | 21.5 (18–31) | 3,231 | 6.50 | 0 |
| Renown | Control | 12 | 12 | 61.5 (54–77) | 15,929 | 4.41 | 81 |
| Renown | Tactical | 11 | 13 | 61 (54–66) | 15,883 | 5.50 | 0 |

All 168 campaigns ended. All 19,114 tactical battles opened a board. Longer battles did not translate into longer median campaigns in this sample. The tactical western wins by chapter were 6, 0, 2, 4, 3 and 8 out of ten in Classic, and 2, 3, 3, 1, 2 and 0 out of four in Renown. Investigate Classic II and Renown VI with different seeds, houses and player strategies before drawing conclusions about human difficulty.

For the first three tactical seeds of each Renown chapter, changing rival priorities and letting healthy reserve companies take legal expeditions reduced the median end day from 94.5 to 61. The western script recorded 349 inner-keep fights across the original 18 wars and 21 after the change, including defences. Median fights per war fell from 15.5 to one. The west won ten of the first set and eight of the second. An experiment with permanent keep damage after repelling attackers gave the west 17 wins in 18 and was discarded.

The separate ladder check covered 1,200 encounters per map size across Renown, Grand and Epic. All 3,600 had boards and none reached a hold. Renown won 312 of 540 ordinary Tower fights, 26 of 60 mage encounters and 208 of 600 Arena bouts with the script's test companies.

A separate regression pass with `npx vitest run scripts/tactical-war.test.ts -t "grand|epic"` used the default single pair per chapter. All 24 wars ended. The western script won one tactical war out of six on each map size. All 14,843 tactical battles had boards and none ended in a hold. These small samples check compatibility. More player strategies and house combinations are needed to judge the rival advantage.

## Preparing the western company

The western script already bought and equipped gear. In six Grand wars on Irongate it fought 225 field battles, averaging 28.5 items worn against 39.4. It entered fights with no paths or socketed gems, against an average of 2.1 specialized opponents and 3.7 gems. The winning side captures equipment, so some of the gear gap can be a consequence of earlier losses.

**Prepare company** gives the player a preview before any change. The same planner can run once each day on the scripted west's main company after its usual purchases. Free preparation fills empty slots, paths and sockets. The links strategy also pays for up to one available link per day, keeping at least 750 gold and 12 ore. The rival and combat rules stay the same.

| Western preparation | West wins | Rival wins | West field victories | West field defeats | Median end day |
| --- | ---: | ---: | ---: | ---: | ---: |
| Existing script | 1 | 11 | 75 | 362 | 95.5 |
| Free | 5 | 7 | 168 | 273 | 93.5 |
| Free plus optional carving | 4 | 8 | 295 | 261 | 93.5 |

Each row covers the same six chapters on Irongate and Fairwater. Early results change the later fights and their frequency. The carving strategy won more field battles but one fewer war than free preparation. This small scripted sample cannot predict player win rates or establish that a specific purchase helps.

Reproduce with `WAR_TACTICAL_ONLY=1`, `WAR_SAMPLES=1`, each of `WAR_MAP=Irongate` and `WAR_MAP=Fairwater`, and each of `WAR_PREPARE=none`, `free` and `links`. Run `npx vitest run scripts/tactical-war.test.ts -t "grand " --disableConsoleIntercept` for each combination.

Shorter chapters still need review. In Classic II the west went from zero wins in ten to two in ten with free preparation. In Renown VI it went from zero in four to four in four, with field records of 5–199 and 110–11 respectively. Track recovery after the first lost company across more seeds before changing either chapter's difficulty.
