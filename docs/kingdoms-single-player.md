# Kingdoms · A single-player campaign overhaul

Design and playtest targets for phases 18–26. See the [roadmap](../ROADMAP.md) for verified features. [Grand Kingdoms](grand-kingdoms.md) is now the default. Choose **Kingdoms → Campaign size** for Classic, Wars of Renown, Grand or Epic. Customize still offers the earlier campaigns. The King's Road also has an experimental war council in Grand.

Grand Blackwood adds [The buried bell](blackwood.md), a choice between breaking the curse and leading a survivors’ coalition into Briar Hold.

Grand Frozen Pass adds [The last crossing](frozen-pass.md). Race the weather to evacuate two villages or break Winter Throne during a thaw.

Grand Emerald Court adds [The exiled houses](emerald-court.md). Protect three delegations at the Council Oak or cut their roads and storm Lethwyn Palace.

Grand Karth Deep adds [The knocking shift](karth-deep.md). Intercept Durgrim’s trains, rescue the First Smith through a guild strike or cast a cannon to breach his keep.

Grand The Cinder Throne adds [Dragon bonds](cinder-throne.md). Follow two roaming drakes through the ash storms. Free them and rally the clans, or challenge Mardok at Basalt Citadel.

Field companies intercept hostile marches on neighboring walkable tiles. Castle recall brings one company home for free each game week. Changing companies preserves the shared cooldown.

After a defeat, each participating knight has half HP and slows their company to half movement. This applies once even when several knights are injured. If a company loses on day 1, it receives half MP on days 2, 3 and 4, then full MP on day 5. The Infirmary and medicine reduce recovery time. A tier III Infirmary reduces the HP penalty to 10%. Ordinary casualties in a victory keep the usual wound rules. Resting an injured knight in the reserves lets a healthy team march at full speed the next morning.

## How to check the current prototype

Run `node scripts/grand.mjs` to check 100 layouts per realm, including the authored opening. It checks walkable connectivity, the river barrier, the first three destinations and rescue availability. These are geometry and recruitment checks. They do not measure party strength, player retention or device frame rates.

The first sample of eight seeded unattended King's Road wars ended in four conquests and four coronations. Normal ended on days 35, 39, 39 and 41. Veteran ended on days 26, 29, 31 and 35. Darius won all eight against a passive ruler. Check active opposition and the surrender route separately before tuning from those figures. The automated battle tests use a prepared army to exercise both sides' victory rules.

### Active opposition check

The [current supply and siege report](ironhold-supply.md) covers 128 wars, includes the new route rules and tracks long losing streaks. The earlier sample below is preserved for comparison.

### Before supply posts and village watches

Run these from the project root to compare identical seeds on both difficulties. The final command reports results for the current build. Use revision `1878e48` to reproduce the earlier table. The extended horizon follows wars through day 180 to distinguish a long war from a timeout. The report rejects duplicate or unpaired trials.

```sh
node scripts/ironhold-balance.mjs 4 --extended > basic.jsonl
node scripts/ironhold-balance.mjs 4 --extended --stories > stories.jsonl
node scripts/ironhold-report.mjs basic.jsonl stories.jsonl
```

The samples cover the authored map and Highroad1–3. Each uses legal orders, the governor, recruitment and simulated combat, automatically accepting a rescue and an eligible oath. The second sample pursues regional stories. A Builder tries to take a siege camp first. A Raider can rush the gate. A Diplomat protects an active vote. The Blockader commits to the two villages and the relief army. After a failed assault the script can divert to a supply village. It follows the War Council recommendation with one company and leaves the rest on their own fronts. Decisions change subsequent random draws, so the results cannot isolate the effect of one feature.

| Observation | Normal | Veteran | Normal with stories | Veteran with stories |
| --- | ---: | ---: | ---: | ---: |
| Finished by day 90 | 15 / 16 | 16 / 16 | 16 / 16 | 16 / 16 |
| Unresolved at simulation limit | 0 / 16 | 0 / 16 | 0 / 16 | 0 / 16 |
| Scripted player victories | 15 / 16 | 11 / 16 | 10 / 16 | 8 / 16 |
| Median finishing day, completed wars | 36.5 | 31 | 29.5 | 35.5 |
| Earliest to latest finish | 17–101 | 24–79 | 23–86 | 19–81 |
| First sighting or field encounter | 11–17 | 13–21 | 11–17 | 14–23 |
| New Epic or higher recruited by day 10 | 16 / 16 | 16 / 16 | 16 / 16 | 16 / 16 |
| New Epic or higher fielded by day 10 | 8 / 16 | 5 / 16 | 7 / 16 | 7 / 16 |
| New Legendary or higher recruited by day 30 among wars reaching day 30 | 11 / 11 | 9 / 9 | 8 / 8 | 12 / 12 |
| New Legendary or higher fielded by day 30 among wars reaching day 30 | 9 / 11 | 8 / 9 | 8 / 8 | 8 / 12 |
| Second army commissioned | 9–17 | 9–21 | 9–20 | 8–21 |
| Reached a stone citadel | 11 / 16 | 9 / 16 | 9 / 16 | 12 / 16 |
| Builders with ten or more days at tier III | 2 / 4 | 0 / 4 | 0 / 4 | 1 / 4 |
| Conquest / coronation / surrender, either side | 7 / 5 / 4 | 5 / 7 / 4 | 10 / 5 / 1 | 8 / 6 / 2 |
| Wars with a dragon victory | 8 / 16 | 5 / 16 | 5 / 16 | 5 / 16 |
| Consecutive losses at the same target | 4 | 4 | 6 | 7 |
| Later field victory after losing first field battle | 4 / 4 | 4 / 5 | 5 / 6 | 6 / 8 |
| War won after losing first field battle | 4 / 4 | 1 / 5 | 3 / 6 | 1 / 8 |
| War won after appealing | 4 / 5 | 3 / 5 | 1 / 5 | 1 / 5 |
| Player field victories with rally / rallies used in combat | 10 / 20 | 1 / 14 | 9 / 18 | 15 / 27 |

**Recovery.** In 23 wars the player lost the first field battle. Nineteen later won a field battle and nine won the war. On the authored Veteran map, without taking regional commissions, the Raider appealed, lost the first clash on day 17, won a field fight on day 19 and conquered Highcastle on day 29 from a fortified supply village. The Diplomat also appealed, survived three gate assaults and secured a coronation on day 47. Darius won all four authored Veteran runs with regional stories. Check whether a human can identify the relief route without following the script.

**Regional detours.** In all 32 story runs, at least one errand finished on time. Every region had a timely ending on each difficulty. Of 138 stories accepted, 72 ended with a service and 50 with an heirloom. Sixteen remained open at the end of the war. The script missed 29 deadlines across both finished and open stories. Fielding excludes automatic gear replays.

**Balance remains open.** Normal is short of the 50–70 day target. Only two of eight Normal Builders got ten days at tier III. At the opposite extreme, the Highroad1 Normal Builder without stories took 101 days and suffered 33 field defeats. The story Blockader on Highroad2 Normal suffered 33 field defeats in 86 days. Investigate why a long war can consume so many companies, alongside measuring real play time, recovery and replay interest with players. Keep Classic as the default during testing.

### How to try the latest systems

Grand Ironhold now has [24 illustrated stories and a book of your decisions](ironhold-letters.md). The latest 64 scripted story runs reached 26 of the 32 letter endings. Separate route tests cover all 32.

- In Grand Ironhold, select a distant site. Wheat on the path marks where foraging starts. When the orders panel offers a fort, compare movement savings and the new arrival date with the cost. Inspect the siege forecast before and after taking a grain village.
- In Grand, march into a previously explored stretch beyond your current line of sight. When scouts spot an army on the route, **Review army** shows the danger and the unspent MP. Intentional attacks still work. Concealed ambushes still surprise you.
- In Grand Ironhold, a victory in the field or a successful keep defense carries remaining health into further field fights and last stands until that ruler’s next turn. Each knight gets at least 25% of current maximum health. After defeat, inspect a fresh company in range from the results if the rival remains visible. Revisiting the same commander within a week can show the date of the previous rout and nearby support.
- Rally one routed company per kingdom each campaign week. Choose at its refuge through the second day after defeat. Spend 125 MP on **Rally the watch** for Shield and Attack up or 240 gold and 4 ore on **Hire surgeons** for Speed up and Regeneration. Both heal the returning wounded. The bonuses last two turns in the next field battle within five days. Keep at least one original survivor in the company.
- During an appeal or an enemy coronation, open **War council**. A suggested company can inspect a voting town or the first accessible obstacle. Times on an obstructed route apply only to that first obstacle. Recheck after opening the road. Darius can also send his third company against public objectives while the first two fight together.
- In Grand **The King’s Road**, enter **Chronicle → Tales of Ironhold** or open the book at a discovered story site. Win the holding, choose how to help and send a company to the second site within six days. Return to the story after dawn to choose between an inscribed heirloom and a local service. Losing the holding suspends its service. Recapture it to restore the benefit. The illustrated ending records the settlements.
- Open **War council → Compare company routes**. Choose one of five voting towns or four grain villages. Compare arrival days, MP, known obstacles and deadline warnings. Selecting a company focuses the map without marching. A stationed company can defend the first village while a reserve holds the second. Seizing a Highcastle grain village reveals the carter’s estate, where a local agreement can stop emergency grain shipments.
- In Grand Ironhold, open **War council** when Darius secures a second pledge. Tap one of the five seals to inspect its town. If he calls a coronation with three votes, you can pay 400 gold and commit a voting delegate to challenge one unescorted rival. Each ruler can do this once. Both votes are suspended for seven days or until either town falls. Darius can challenge you one day before the coronation. Four active votes prevent a challenge.
- In a new Grand King's Road war, train a knight to level 7. The next level costs 108 XP, then 116 XP. Each later promotion costs 8 XP more than the last. Level 30 takes 5,108 XP in total for every ruler. Earlier saves, Classic, Adventure and other realms retain their existing progression.
- Scout Highcastle and select a ram or catapult. Check the forecast for who will be hit before the gate falls. Each supplying village adds an archer who can keep shooting after the defenders fall. Cut the supply roads or spend 12 wood and 16 ore on mantlets to reduce incoming tower damage by eight percentage points for one capital assault.
- Compare the siege causeways at all six capitals in the overhead and diagonal views. The bridge, masonry, banners, water and lighting follow the realm. Reduced motion pauses ambient movement.
- Start a battle with several field orders at 1×. Check the starting effects above each unit as soon as the battlefield appears. Play begins with the first action, damage tick or siege volley. Each opening order still has its own record.
- On a Grand map press **M** or select **War table**. Search known sites, switch company, inspect dated enemy sightings and follow a cut supply road to its first known obstacle. In Grand Ironhold, check **Council** for the difference between a pledge and an active vote.
- Deliver the wages by day 14 to let the ferrymen carry their own vote through blockades. In **War council**, a ruler with more gem towers or more iron mines can hire the corresponding order to escort one isolated delegate for 250 gold. A matching alliance adds two holdings. Losing the town or the lead ends the escort. Recalling it returns the order to service without refunding the fee. Escorts preserve votes only. Reopen the road to restore income.
- Select **Try summoning** beside Gallery on the title screen. Practice uses the Kingdoms starting four and its 10 / 30 / 1,000 guarantees. Draw one or ten as often as you like. **View knight** opens their Gallery page. Returning to the main menu discards the entire practice session.
- In Grand Ironhold, inspect a rival to compare levels, gear and injuries. Select Highcastle through **War council** to compare siege engines. Each captured grain village removes one archer. Fortify one captured village for a siege camp. Survivors carry their health percentage into the keep and the fallen stay down unless the camp restores 30% health to all four.
- After losing a grain village, a ruler can buy four days of relief for 450 gold once per war. Capture the supplier to stop shipments. Cut both grain roads and beat the enemy's first company near either grain village to force surrender. Sign terms, then start a Grand Blackwood run with the inheritance option enabled to see the consequence.
- In a new Grand King's Road run, use **The three roads** to find the captives, the paymaster and the sawmill. Check **Chronicle** for deadlines, missed opportunities, weekly dispatches and cut supply roads.
- A free village lets a timber keep commission a second company for 320 gold. In Grand field battles the winner takes the routed company's equipment. The quartermaster draws spares first, then offers a one-time basic kit per stripped knight. Check the white flag for an officer's terms.
- In tactical battles a Guardian or Reaver must defeat the living front line before melee strikes can reach the rear. Ranged and magical attacks can reach either row.
- Select **AP** above **End turn** after clearing a dragon lair or equipment dungeon in person. Replays use one shared point, preserve movement and position, and can wound knights. They pay the site's gear, ore and 10 XP. A keep refills one, two or three points each dawn. Older saves without a personal clear record need a fresh clear.

**Design goal.** By the time you take the enemy capital, you should be able to tell the story of a knight you fought to recruit, a place you regretted losing, and a decision that changed the ending. A second campaign on the same map should give you a different story.

Keep the local browser game, independent campaign economies, four-knight combat, summons, equipment, construction and AI rulers. Spend the production budget on authored places, character stories, rival plans and beautiful, legible scenes. All opponents are computer-controlled. No accounts, multiplayer services, online markets, real-time timers or daily login obligations.

## The first release decision

Build one memorable fortnight on the King’s Road. Let players start in two actions, see a landmark worth reaching, choose between three roads, earn an Epic, build directly in Ironhold and discover what Darius did with the opportunity they left him. Replay the same opening with a different choice.

| Player frustration | What changes first | Where to look |
| --- | --- | --- |
| Starting is overwhelming | One named Continue button and a curated first start | Phase 18 |
| Small, predictable worlds | Four times the area, contested routes and regional stories | Phase 19 |
| Rare knights arrive too late | Early rescue, targeted recruitment and a Legendary oath | Phase 20 |
| A war is decided too soon | Earlier strategic tools, vulnerable supply lines and recoverable defeats | Phase 21 |
| Every campaign follows the same path | Rival plans, political choices and several ways to win | Phases 22, 24 and 25 |
| Map, castle and construction lack polish | Review three connected scenes, then complete a full architectural kit | Phases 18 and 23 |
| A second playthrough feels familiar | Alternate rulers, custom worlds and branching saves | Phase 26 |

[See the opening choices](#opening-choices) · [Review the build order](#build-and-verification-order) · [Track the milestones](../ROADMAP.md)

## What the current game tells us

At [edf7280](https://github.com/spolnik/oathbound/commit/edf7280), the map has 105 × 65 ground cells, 45 main locations, additional bridges and dungeons, and an Underkeep. The realms share a nine-column road structure. All six wars require five estates, a victory quota and a count of one kind of site. The common structure makes a useful opening route easy to repeat.

The current [balance script](../scripts/kingdoms-balance.mjs) plays four Normal trials per realm in each configuration. It uses an objective-seeking player that governs automatically and summons at most once per day. I instrumented those same runs without changing their random stream. The following recruitment measurements exclude starting knights, duplicates and the four unfinished wars.

| Observation | Two rulers, original maps | Eight rulers, seeded maps | Combined |
| --- | ---: | ---: | ---: |
| Completed within 90 days | 23 of 24 | 21 of 24 | 44 of 48 |
| Median finishing day among completed wars | 34 | 38 | 34 |
| Median paid summons | 26 | 29 | 27 |
| New Epic or higher by day 14 | 9 of 23 | 3 of 21 | 12 of 44 |
| New Legendary or higher before the war ended | 7 of 23 | 4 of 21 | 11 of 44 |
| Reached 80 draws in a single campaign | 0 | 0 | 0 |
| Player finished with a stone citadel | 0 of 23 | 3 of 21 | 3 of 44 |

For reproduction, count a paid draw when the player starts `govern` with at least 100 gems. After each call, compare the roster with its initial IDs and record the first day a new rank ≥3 or ≥4 appears. Keep incomplete runs in a separate row. Compare the same seed across rule changes. Map type and ruler count both differ in the two columns, so their individual effects remain unknown. Scripted results do not estimate human win rates.

**Three different clocks need tuning.** Speed up access to interesting knights, slow the march to decisive military dominance, and give castle investments enough time to change a war. Keep the time between decisions short. Simply raising enemy health, stretching roads or charging more for everything would add waiting.

## Opening choices

Two houses dispute the crown. Darius is moving the royal treasury downriver before the towns can vote. Your home, Ironhold, has one ready company, enough timber for one opening project and news of three opportunities. Every route can lead to victory.

| Opportunity visible on day one | Immediate choice | What changes later |
| --- | --- | --- |
| The flooded mill towns | Use timber to repair the ferry or keep it for the stables | The ferry opens a supply route for both sides until someone occupies the landing. The stables let you outrun the convoy. |
| A captured company at the old abbey | Rescue the prisoners now or shadow their escort to its camp | The rescue gets you an early Epic. Following the escort exposes Darius’s supply depot and a harder rescue with better spoils. |
| The crown’s gold train | Seize the payroll or escort it to the free towns | Stolen gold funds a rush. Returning it buys a council vote and outriders who report enemy movement. |

A possible run follows. The player can pursue these opportunities in any order.

- **Day 1.** See the river, a burning beacon and the convoy’s direction from the keep. Pick a road. The map shows travel days, danger and what is at stake. Chest contents remain secret.
- **Day 6.** A rescued Epic gives you a choice between strengthening the main party and leading a second company. Darius spends the uncontested gold on mercenaries. A scout reports where they are marching.
- **Day 13.** You seize the landing, but a flooded ford strands your best army. Your reserve captain can defend the mill or evacuate its people to Ironhold. Losing the mill opens a refugee story and a chance to retake it.
- **Day 24.** You can swear an oath to a Legendary knight, accept the rival claimant’s defection or finish your citadel first. Each option changes who can be defended this week.
- **Late war.** Win the towns’ vote and hold the coronation against Darius, cut the capital’s supply line and force surrender, or breach Highcastle. The ending shows which towns prospered, who kept their oath and what happened to your rival.

The first playtest ends after the opening fortnight. Replay from the same start and choose another road. If the second run produces the same army, construction order and relationship with Darius, fix the choices before extending the map.

## 18 · Start playing faster and establish the art direction

**Title screen.** Show one large, illustrated view of the last realm. A returning player sees **Continue · King’s Road · Day 13**, **New campaign** and **More**. A first-time player sees **Begin the King’s Road** and **Choose another realm**. Keep the original Adventure saves accessible by name. Continue always names the mode and save it will open.

**Campaign selection.** Use a painted world map with six selectable realms. The selected realm shows a short conflict, rival portrait, expected length and Play. Default to the native faction, Normal and a curated map. Put faction, unlocked difficulties, AI ruler count, map size and seed under Customize. Offer experienced players a one-click rematch with the same settings. Never overwrite an active run without confirmation and a backup option.

**Teach through play.** Give the first road one visible opportunity and two optional rumors. Reveal diplomacy, formations and research as they become useful. Keep expert controls available from the outset. On resume, show the last decision, current construction and the next credible threat.

**Art trial.** Produce three in-engine views of the same place before committing to a full asset set. Show the Ironhold valley at travel zoom, its castle at dusk and its building interface with the blacksmith selected. Use original artwork. Test the views at desktop and phone sizes with real labels and controls. Compare them side by side with the current game.

**Pass when** a new player reaches the map within two actions using defaults, a returning player resumes in one action, and four of five first-time testers can explain their first decision unaided.

## 19 · Build worlds with room to explore

Create a hand-authored regional layout for each story campaign. Randomize side roads, encounters, minor powers, treasure and weather within constraints. Keep signature landmarks and story-critical geography recognizable. Add a separate generated sandbox after the campaign is fun.

| Map | Approximate footprint | Main sites | Purpose |
| --- | --- | ---: | --- |
| Classic | 105 × 65 | 45 | Short games |
| Grand | 210 × 130 | 120–150 | Default new campaign, 7–9 regions, four times the surface area |
| Epic | 315 × 195 | 200–260 | Optional long-form sandbox, 12–16 regions, nine times the surface area |

For Grand, start with the home valley, abbey uplands, mill towns, free city, river islands, eastern moors, royal estates and Highcastle. Give each a distinct skyline, a local conflict, one strategically valuable service and a reason to return. Add an explorable underground road network connecting several regions. Keep dragons and all gear dungeon types accessible on both sides of the main divide.

- Offer at least three strategic approaches to the rival, with different costs. A bridge can be held, a ferry negotiated, or a tunnel cleared at the risk of opening a new invasion route. Honor undefeated guard zones on every path.
- Keep home territory dense. Within two days, enable a meaningful choice among recruitment, wealth and exploration. Aim for first contact with a rival scout around days 7–12 and a credible invasion around days 18–28 on Normal.
- Make distance a decision. Add mounted relays between friendly towns, ferry timetables, supply caravans and contested roads. Allow multi-day orders with automatic stops on new threats. Never force repeated End Turn clicks just to cross safe ground.
- Add an overview with labeled regions, known enemy sightings and their age, travel days, supply routes and a way to jump to each army. Show the first real blocker on inaccessible routes. Keep fog and unopened chests honest.
- Render by visible chunks with zoom-specific art. At the current 38 × 29 pixels per cell, a single Epic-sized ground canvas would be 11,970 × 5,655 pixels, about 258 MiB for one uncompressed RGBA layer. Use cached terrain tiles, separate fog, local animation budgets and a region graph for long-distance AI planning.

**Pass when** each opening has three viable routes, a detour can pay off before returning to the main road, and 100 generated variants per realm have reachable objectives, legal crossings and a recovery route after losing any optional site. Target smooth panning at 60 fps on the reference desktop and 30 fps on a midrange phone. Measure device performance before enabling Epic by default anywhere.

## 20 · Make rare knights part of the campaign

The player should be able to name a knight they are working toward. Keep the suspense of a lucky summon alongside controllable recruitment.

| Source | Proposed rule for new Kingdoms campaigns |
| --- | --- |
| Tavern | Each week present three known candidates with visible skills, role and price. Pin one candidate for another week. At least one offer fills a missing party role when possible. |
| Early rescue | Every starting region offers a short rescue reachable by day 7. Choose one of three unowned Epics with different roles. If the rival takes the site, track the prisoners or buy their release. |
| Summons | Keep the 100-gem price. Test an Epic or higher within 10 draws and a Legendary or higher within 30 draws. Display remaining draws and exact odds. Leave Adventure’s 20 and 80 guarantees and the Mythical rules untouched. |
| Legendary oath | Reveal three candidates with different demands by the second week. One route can be completed around days 21–30 through exploration, diplomacy or battle without spending gems. Choosing one ends the other two offers for this run. |
| Rival defections | Spare, ransom or recruit a defeated captain when their loyalty and story allow it. Recruiting costs a concession. Give the rival a comparable recovery opportunity. |

A quest reward never consumes summon progress. Protect guaranteed recruits from duplicates while eligible unowned heroes remain. Keep duplicate training XP for ordinary summons. Bring new recruits close to the active party’s median level. Offer equipment and assignment immediately. Preserve the existing four-person combat team, commander roles, reserve hires and garrison choices. Give Epic and Legendary recruits distinctive strategic uses such as river scouting or field repairs. Balance them so a trained starter can still earn a place.

**Pass when** every valid seed offers an accessible early Epic and a nonrandom Legendary route. In active playtests, aim for a new Epic or better by day 10 in at least 80% of runs, and a new Legendary or better by day 30 in at least 65% of runs that reach that day. Check how often the recruit actually enters battle. If guaranteed rewards crowd out ordinary knights, tune costs, timing and sidegrades first.

## 21 · Rebuild the campaign economy and difficulty curve

Use a longer war with earlier branching. Target a median of 50–70 game days for Grand on Normal, then measure real session time. A clever early victory is legitimate. Keep Classic short. Stretch the middle through rival pressure, choices and competing fronts. Avoid mandatory waiting, extra battle quotas and blanket HP increases.

| Period | What should become possible | What should become difficult |
| --- | --- | --- |
| Days 1–7 | First recruitment, early gear, discover the region | Affording every attractive opening at once |
| Days 8–18 | Second company, first specialization, regional alliance | Holding distant resources without giving the rival an opening |
| Days 19–35 | A Legendary oath, stronghold assault, equipment build | Keeping two fronts supplied while defending home |
| Days 36–50 | Stone citadel, third army or specialist alternative | Committing elite units while the rival can still counterattack |
| Late war | A decisive campaign plan and a memorable finale | Keeping the chosen victory route intact under pressure |

- **Castle growth.** Today each new keep tier requires every building at the prior tier. Prototype tier II after five of nine timber buildings and tier III after six reinforced buildings plus a regional achievement. Allow different achievement paths. Keep full development rewarding through special projects. A second company should matter in week two. Test commissioning a reserve captain at a rescued town before tier II, with the regular second army slot opening at tier II. Test each tier against the AI under the same rules.
- **Military growth.** Put top gear behind dangerous regional bosses, award full XP for new challenges and reduce repetition rewards for easy local fights. Keep useful farming routes. Put situational upgrades, command abilities and equipment synergies ahead of stacking universal stat multipliers.
- **Trade-offs.** Spend wood on the ferry, siege engines or the keep. Use the same ore to craft a weapon or reinforce a vulnerable town. A town cut off from the capital retains some local output but stops shipping its surplus. Show the cost before committing.
- **Recovery.** Keep captured gear as spoils. Give a routed army basic replacement equipment, a temporary fallback location and an intelligible way to rebuild. Give both sides the same rules. Mark trivial cleared encounters as safe for travel and offer fast resolution for repeat fights with an explicit risk preview.
- **Difficulty.** Normal gives warning and recovery time. Veteran coordinates multiple fronts earlier and takes better advantage of exposed roads. An optional expert mode can add permanent losses and scarce supplies later. AI uses known information, real movement and visible resources.

**Pass when** at least half of economic playthroughs can use tier III for ten or more days before victory, an aggressive route can still win with tier II, and no routine opening dominates military, diplomatic and economic test strategies. Keep the first week welcoming. Track abandoned runs and turns with no meaningful order separately from losses.

## 22 · Give the war a story and an opponent

Replace the universal siege checklist in new campaigns with visible regional consequences. Capture and battle counts can support a quest when the fiction calls for them. The player should know why a fortress is safe, what could weaken it and how to force a fight.

**Prototype three ways to win The King’s Road.**

1. **Conquest.** Seize a siege yard or recruit an engineer, breach the capital and win the last stand. An early assault is possible against prepared defenses.
2. **Legitimacy.** Secure three of five council votes through distinct promises. Protect the coronation for three turns while Darius mobilizes. Breaking a promise can cost a vote. The council shows exactly who objects and why.
3. **Surrender.** Disrupt two royal supply routes and defeat the relief army. Darius can rebuild a crossing, import supplies from a neutral house or launch a final breakout. A negotiated surrender determines the fate of his house.

Darius can pursue the crown through the same public routes. Show the clues through scouts, refugees, council messages and the changing map. Let the player interrupt his plan. Pick a rival intention each week based on territory, treasury and losses. Keep treaties, ambushes, garrison defense and coordinated withdrawals relevant. Give smaller AI houses a desire, a fear and a price for cooperation. A single-player campaign should feel populated even with one major rival.

**Make choices persist.** Each major episode has a visible offer, a time window only where justified, a rival action, a consequence on the map and a way forward on failure. Reuse actors across episodes. A village you saved can later hide a wounded captain. A captain you ransomed may lead the relief army. End each week with one illustrated dispatch that can be dismissed. Add a short war journal with an actionable next step for every open thread.

**Pass when** a tester can describe the rival’s current plan and at least one way to interfere, losing a side quest creates a playable consequence, and each ending can be achieved and countered in a seeded test. Check that the last phase still contains decisions when one ruler is far ahead.

## 23 · Make the map and castle the visual centerpiece

Treat the realm, castle and construction interface as three views of the same place. Begin art work in phase 18 and finish the full set here.

| View | Direction | Review test |
| --- | --- | --- |
| World at a distance | Hand-composed mountain silhouettes, painted river valleys, landmark skylines and restrained banners. Fade tiny props and secondary labels. | Find home, the rival frontier, two alternate crossings and the current threat in five seconds. |
| Travel view | Authored clearings, terrain blending, river banks, rutted roads, worn bridges, ambient shadows and believable scale. Use variations of farms, quarries and settlements. | Identify the building and owner at normal zoom with labels hidden. Check a snowy pass and a dense forest as well as Ironhold. |
| Close view | Windmills, carts following roads, forge sparks, waterfall mist, smoke and workers tied to real production. Damaged sites show repair work. | Activity communicates economy or threat. Pause effects and enable reduced motion without losing information. |
| Castle | A full-screen composition with a recognizable gate, keep, districts and skyline. Match local terrain, light and faction materials. Model timber, reinforced and stone stages. | Compare the same camera at day 1, midgame and late war. Unbuilt structures stay absent, scaffolds occupy active plots, completed structures have distinct silhouettes. |
| Construction | Select buildings or plots in the scene. The camera moves to the plot and shows a translucent preview on request. One illustrated panel shows the current building, upgrade, gain, cost, finish day and direct action. | Start an upgrade from the castle in two actions. A locked building identifies the missing material or prerequisite and offers a way to locate it. |

**Example interaction.** Select the timber blacksmith. See a cutaway illustration of the workshop, a preview of its stone upgrade, the increase from 4 to 8 daily ore and the actual cost and completion day from the simulation. Select Build and see scaffolding, workers and a countdown in place. Return at dawn to a working smithy. Offer a compact list for keyboard access, screen readers and fast repeat use. On mobile, use a bottom sheet that leaves the plot visible. Keep construction, army management and charters in separate contextual views.

**Art production.** Establish one lighting and scale reference, then make an original modular kit for each faction. Start with Ironhold’s nine structures and three castle tiers. Use Blender for the architectural source models, bake lighting and detail for lower-cost map views, and reserve real-time geometry for close inspection. Test a richly painted fallback using the same camera for devices without WebGL. Check asset download size, texture memory, camera occlusion, contrast and frame times at each zoom. Compare a sample region against the current screenshots before commissioning hundreds of variants.

## 24 · Prove one complete campaign

Finish The King’s Road end to end. Build the first two weeks first, then the rival’s midgame and all three finales. Include eight regions, at least three consequential local stories per region, three Legendary oath chains, two independent orders with competing interests and a final illustrated account of the campaign. Reuse existing heroes while testing the systems.

Play the same seed as a raider, builder and diplomat. Repeat after losing the first major field battle. Look for periods of cleanup, unusable late rewards, excessive notifications, painful travel and accidental soft locks. Make the strategy, scouting, construction and recruitment views usable on a phone. Keep a direct path back to the current army and active construction.

**Release decision.** Show the first two weeks to five fresh players and five returning players. Measure whether they can make a first choice, explain a trade-off, find another route and recover a lost holding. At least seven should voluntarily begin another week or try a different opening. Ask what they would do differently. Use this small sample to identify design problems. It cannot forecast retention. Keep playtest notes local and opt-in.

## 25 · Give the remaining realms their own rules

Roll out one campaign at a time. Each gets original architecture, a signature geographic problem, a different rival strategy, unique recruitment stories and at least two viable endings. Keep all six available. Returning players may choose the original rules for any realm.

| Realm | Signature conflict and rival behavior | Two possible finales |
| --- | --- | --- |
| I · The King’s Road | Darius buys votes and moves the treasury through rival river towns. | Defend a coronation or take Highcastle. A third route can force surrender. |
| II · Blackwood | The Dread King raises the fallen along cursed roads. Light sanctuaries, rescue villages or use forbidden magic at a later cost. | Break the curse at its source or assault Briar Hold with a coalition of survivors. |
| III · The Frozen Pass | The Ice Queen freezes waterways and isolates valleys. A forecast reveals when an army can cross the ice or be trapped. | Relight the beacon chain and evacuate the valleys or storm Winter Throne during the thaw. |
| IV · The Emerald Court | Aurelion closes living roads. Exiled houses can reopen them, betray a treaty or demand a rival’s protection. | Reconcile the houses at a council or cut the royal roads and seize Lethwyn Palace. |
| V · Karth Deep | Durgrim moves ore and reinforcements through a second connected underground map. Control lifts, forge districts and mine junctions. | Unite the guilds in a strike or turn the siege foundry against the keep. |
| VI · The Cinder Throne | Mardok binds roaming dragons to the clans. Ash storms divert trade and dragons change hunting grounds. | Break the dragon bonds and rally the clans or hunt the great drakes and challenge Mardok at Basalt Citadel. |

## 26 · A long life in single-player

- **Custom realms.** Play a generated Grand or Epic world, select up to seven AI rivals, choose geography and victory rules, and share a seed as plain text. All play stays local.
- **Short adventures.** Offer authored challenges for a single sitting, such as rescuing a besieged town with a borrowed army or escorting a Legendary recruit through winter.
- **Dynasty chronicle.** Connect the six campaigns through remembered choices, portraits, honors, alternate starts and epilogues. Keep each campaign’s roster, gear, resources and levels independent. Offer optional story callbacks without permanent stat advantages.
- **Replay.** Unlock rival perspectives, unusual starting alliances, alternate rulers and challenge modifiers. Let players replay a saved turning point as a separate branch without overwriting their main campaign. Support explicit local export and import for Kingdoms.

## Build and verification order

| Milestone | Deliverable before expanding scope |
| --- | --- |
| 18 | Playable quick start, a local backup path and three in-engine art samples |
| 19 | A navigable Grand prototype with three routes, one complete region and AI pathfinding |
| 20 | The abbey rescue, tavern, Kingdoms draw rules and a complete Legendary oath |
| 21 | A meaningful second company, resource trade-offs and a reachable stone citadel |
| 22 | A playable opening fortnight with Darius reacting to each route, followed by three tested victory rules |
| 23 | A finished Ironhold region, castle and construction interface at all three tiers |
| 24 | Complete King’s Road campaign with endings, balance runs and human replay tests |
| 25 | Blackwood through The Cinder Throne, released and reviewed individually |
| 26 | Custom worlds, short scenarios, dynasty stories and replay tools |

**Fresh start.** Begin the overhaul in a separate Kingdoms save space. No migration of old campaigns is required. Archive a current run before replacing it and support explicit local backup. Keep future map dimensions, seed, site IDs and choices with each new run.

**Loot and promotions.** Treat a rare find as a moment worth stopping for. Give gear a distinctive reveal, a reason to compare it with a current build and combat effects that create new choices. Let units earn role-specific promotion paths. Make the effects readable on the knight and in battle.

**Engineering.** Separate map coordinates and stable site IDs before enlarging maps. Share movement and guard rules between AI and player. Extend the existing scripted runs with recruitment timing, first contact, simultaneous fronts, keep completion, victory path, travel-only days and idle turns. Keep AI evaluation independent of rendering. Use several strategies on paired seeds and report unfinished wars, defeats and early rush wins separately. Check new saves and restored branches, both combat views, manual and Auto, reduced motion and smaller screens. Open each verified milestone on the usual local origin for review.

**Scope cuts if needed.** Keep the two-week opening, three roads, rival response, early hero choice, first Legendary quest and playable castle sample together. Cut Epic maps, additional cosmetic variants and dynasty features first. Expanding five more campaigns before the first one earns a replay would multiply the cost of changing the design.
