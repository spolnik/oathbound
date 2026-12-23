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

For these historical comparisons set `WAR_BLACKWOOD=legacy` to use the original western strategy. Run `npx vitest run scripts/tactical-war.test.ts --reporter=verbose`. Each chapter uses Irongate and the same initial random seed for both arms. One run disables tactical combat for all participants in the test harness. The other uses the shipping rules. The two runs diverge as they use random rolls and make different decisions. The scripted west favors repeatable adventures and sieges, ignores some alternate win conditions and uses Auto in combat. Each row represents six wars.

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

Reproduce with `WAR_BLACKWOOD=legacy`, `WAR_TACTICAL_ONLY=1`, `WAR_SAMPLES=1`, each of `WAR_MAP=Irongate` and `WAR_MAP=Fairwater`, and each of `WAR_PREPARE=none`, `free` and `links`. Run `npx vitest run scripts/tactical-war.test.ts -t "grand " --disableConsoleIntercept` for each combination.

Shorter chapters still need review. In Classic II the west went from zero wins in ten to two in ten with free preparation. In Renown VI it went from zero in four to four in four, with field records of 5–199 and 110–11 respectively. Track recovery after the first lost company across more seeds before changing either chapter's difficulty.

## Epic preparation and Blackwood

The original western script could never launch the Blackwood siege because it skipped the two required evacuations. In one Epic Irongate war with paid links, the west won 62 field battles, completed all five adventures and never rescued a village. The war was still open after 240 days. Fixing the script to escort two villages revealed a second problem. It kept trying the same siege after losing in the keep.

| Western policy in Blackwood | Standard equipment | Free preparation | Optional rune links |
| --- | --- | --- | --- |
| Original | Rival day 109 | Rival day 109 | Open after 240 days |
| Escort families, keep besieging | Open after 240 days | West day 77 | Open after 240 days |
| Escort families, change plans after two failed assaults | Silence day 76 | Silence day 87 | Silence day 78 |

The two unresolved escort runs recorded 61 and 76 defeats in the keep. For the third row the script uses the campaign’s normal evacuation orders and leads families to safety. After two failed assaults it pursues the bell. It travels to the sanctuaries, lights the fires, learns the three verses from the ruins and fights the bell guard. All three victories used two rescues, three fires and three verses. No change to the live rival, victory requirements or battle rules. The result points to a useful playtest question. Can players find a different route to victory after a failed assault?

Reproduce with `WAR_MAP=Irongate`, `WAR_TACTICAL_ONLY=1`, `WAR_SAMPLES=1` and `WAR_PREPARE=none`, `free` or `links`. Use `WAR_BLACKWOOD=legacy`, `escort` or `adaptive` (default) for the three rows. Run `npx vitest run scripts/tactical-war.test.ts -t "epic 1" --disableConsoleIntercept` for Blackwood and change the filter to `"epic "` for all six chapters. The script still fails a war left open at the cutoff.

With the adaptive script, all 18 Epic wars on Irongate ended within the original time limit. There were 21,203 tactical battles with no holds. Each row covers the same six chapters with one random seed per chapter.

| Western preparation | West wins | Rival wins | Independent wins | West field victories | West field defeats | Median end day |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Standard | 2 | 4 | 0 | 27 | 105 | 96 |
| Free | 3 | 2 | 1 | 27 | 49 | 87.5 |
| Optional rune links | 3 | 3 | 0 | 41 | 51 | 94 |

An independent court held the frontier for three dawns in Emerald Court and won on day 57 with the free strategy. The rival won three other wars through frontier control. All 18 runs used **Campaign or four keeps**, which disables wonder construction. They measure frontier control only. More field victories with paid links again failed to translate into more campaign wins than free preparation. Each policy changes subsequent battles and the opportunities to take objectives. These results cannot establish a human win rate or a causal effect of carving.

## Epic river expeditions

Select **Kingdoms → Epic → River wonder**. The map code retains the existing `story` identifier. Use `WAR_EPIC=story` to simulate that contest. The default `keeps` setting gives both crowns and the courts a different victory condition.

Each row covers all six chapters with three preparation strategies per chapter. The baseline uses the court rules from `9652602`. Both versions use the adaptive Blackwood script. A bid is counted at payment, even if it falls by nightfall. A single court may rebuild.

| Map and orders | Tactical battles | Wars with a court project | Projects started | Interrupted | Court wins | West wins | Rival wins |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Irongate, previous | 19,978 | 5 | 5 | 2 | 2 | 7 | 9 |
| Irongate, expedition | 21,068 | 9 | 22 | 19 | 2 | 6 | 10 |
| Fairwater, previous | 21,339 | 4 | 6 | 5 | 0 | 11 | 7 |
| Fairwater, expedition | 21,613 | 6 | 11 | 11 | 0 | 8 | 10 |

On Irongate, 302 of 405 otherwise eligible court turns lacked a river holding open to both crowns. Another 98 had a holding without a working supply road. Preferring reachable estates alone gave the same totals. With daily orders for eligible courts and builders, 292 of 451 eligible turns lacked a holding and 137 had a cut road. Other houses still use their diplomatic schedule. All courts still face winter closures, guards, treaties, injury delays and the original costs.

Across both maps independent courts entered the race in 15 of 36 wars, up from 9. They won twice in each sample, both times in the same Frozen Pass opening on Irongate. Both runs used seat four and site 30, from day 64 to day 71. After the change 30 of 33 projects were interrupted, none on the day of payment. One was still underway at another victory. Investigate repeated bids on exposed sites and the cost of protecting roads. These scripted runs share openings and diverge after different orders. They cannot establish human win rates.

To repeat the current rules in PowerShell, run the following from the repository root in a fresh shell.

```powershell
$env:WAR_EPIC = "story"
$env:WAR_TACTICAL_ONLY = "1"
$env:WAR_SAMPLES = "1"
foreach ($map in "Irongate", "Fairwater") {
  $env:WAR_MAP = $map
  foreach ($policy in "none", "free", "links") {
    $env:WAR_PREPARE = $policy
    npx vitest run scripts/tactical-war.test.ts -t "epic " --disableConsoleIntercept
  }
}
```

The test records `bids` after income and before training for each independent court from day 57. It counts occupied slots first and then treaties. Insufficient gold, wins and land may overlap on remaining turns. Every ready turn must correspond to a missing estate, a cut road or a paid bid. The instrumentation only runs in the simulation.

## Cavalry on the arrival round

Counting every battle hid how rarely the two sides actually had mounted support. Most of the opening orders aimed at knights who had moved before the riders arrived. For each of 576 field encounters, play the same starting position and random rolls with the original signal, then with one opportunity to change it before the first move of the arrival round. Both sides use the same rules.

| Field setup | Orders | Arrivals | Arrivals changing HP | Healing passes restoring HP | Western wins |
| --- | --- | ---: | ---: | ---: | ---: |
| Grand Irongate | Fixed | 576 | 38 | 0 of 0 | 174 of 288 |
| Grand Irongate | Revised | 576 | 305 | 112 of 160 | 174 of 288 |
| Epic Fairwater | Fixed | 576 | 36 | 0 of 0 | 148 of 288 |
| Epic Fairwater | Revised | 576 | 305 | 93 of 135 | 160 of 288 |

Run `npx vitest run scripts/ride-study.test.ts --disableConsoleIntercept`. Each set covers six chapters, three western formations and 16 rolls per formation. Level 10 parties alternate the attacker and bring one to four reserves each. These prepared positions favor cavalry. A pass with no HP change can still break a shield, force movement, be stopped by a defender or grant the captain’s support effect. Nineteen revised charges met a braced defender.

An order stays in place if it projects a kill or would heal a wound. An occupied attack lane stays the target unless a stronger healing opportunity justifies switching to Relief. Blight, shields and immortality count in the estimate. The forecast omits future movement, Brace and bonus healing from the captain. A manually issued signal is final.

### Grand campaign follow-up

With revised orders, Irongate VI once reached day 241 with no winner. The rival guarded an isolated wonder at Middle Pass while its smaller companies kept failing to restore supplies through Middle Hill. The main commander can now leave the site to reopen a visible break. A reserve on the site will stay. This replay ended in a rival win on day 127. No change to the 240-day simulation limit or construction rules.

| Grand map | Orders | Battles | Arrivals | Changed HP | Restored HP | West / rival wins |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Irongate | Fixed | 6,348 | 87 | 6 | 1 of 2 | 4 / 2 |
| Irongate | Revised | 6,806 | 104 | 45 | 20 of 22 | 3 / 3 |
| Fairwater | Fixed | 6,013 | 74 | 3 | 1 of 2 | 3 / 3 |
| Fairwater | Revised | 6,597 | 128 | 61 | 29 of 33 | 1 / 5 |

The 24 scripted campaigns include the supply response in both groups. Each policy starts on the same maps but later encounters diverge. The Fairwater result warrants testing additional openings. These samples do not establish human win rates.

```powershell
$env:WAR_PREPARE = "free"
$env:WAR_TACTICAL_ONLY = "1"
foreach ($map in "Irongate", "Fairwater") {
  $env:WAR_MAP = $map
  foreach ($policy in "fixed", "adaptive") {
    $env:WAR_RIDES = $policy
    npx vitest run scripts/tactical-war.test.ts -t "grand " --disableConsoleIntercept
  }
}
```

## Defending the river works

The [river expedition protocol](#epic-river-expeditions) above was repeated on the local lantern road build `e5f97a5` and the court defense build `65e858a`. Each uses the same 36 starts across six chapters, two maps and three preparation policies. The older 30 interruptions in 33 projects came from a different version of the game.

| Build | Battles | Wars with a bid | Projects | Lost | Repeat sites | Court wins | West wins | Rival wins | Unresolved |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Lantern road | 43,780 | 11 | 26 | 24 | 13 | 1 | 19 | 15 | 1 |
| Court defense | 43,407 | 11 | 17 | 14 | 2 | 3 | 19 | 14 | 0 |

A repeat is another payment by the same court on a previously lost estate in one war. The earlier run ended one war with a bid still underway and reached the 240-turn limit in Fairwater VI with free preparation. That run failed the simulation's victory assertion. Eleven projects there went to site 40 alone. The new rules leave a defeated court's treasury intact while its company recovers before paying for supplied works. They avoid each recently lost site for 14 days while keeping other sites open. Courts can spend their real stores on walls. Of 17 projects, 14 had fortifications at payment. Courts delayed five otherwise eligible orders for recovery and six because every supplied site had fallen recently.

An intermediate run remembered only the latest defeat and let an intervening capture reopen the first estate too early. The final Fairwater VI free run lost site 40 on day 144 and site 31 on day 153. The court paid again on days 158 and 171 respectively and finished on day 179. A focused replay verified the dates at capture, since the next observation after rival orders can be one day late. The same chapter with paid links ended on day 151 with a court victory. The third court win on Fairwater IV was present in both builds.

The story rival held the site after all 14 interruptions. All four Irongate bids still failed. These scripts support the change in repeat spending. Both extra victories came from one chapter and the rules changed together, so other seeds and human play are still needed to judge balance. Check deployment and road security on Irongate before raising defenses.
