# Second Reign

Win a campaign and return to **Kingdoms → New run → Second Reign** in that chapter. You can combine a ruler, an alliance and any number of challenges. Confirm your choices, then raise the banner. **Reset choices** restores the ordinary rules. **Play again** reuses the completed campaign’s choices and restores the weekly decree.

The ruler takes the normal victory reserve slot. Your starting captain still leads the company and supplies the usual aura. A Dynasty letter can change that captain independently. The rival speaks before your coronation, and you can skip the scene.

## Weekly decrees

Open the ruler’s portrait under the day counter. One decree is available per week across all companies. The next one becomes available on day 8, 15, 22 and so on. You can issue it from the surface map, even with the ruler in reserve.

| Ruler | Decree | Cost | Result |
| --- | --- | --- | --- |
| Seraph | Sanctuary | 150 gold | Clear injuries in the selected company. Spent movement stays spent. |
| Caladren | Moonlit ride | 3 wood | Restore up to 75 MP within the company’s current allowance. |
| Thorek | Night shift | 4 ore | Bring ordinary construction forward one day. Keep upgrades and work due tomorrow are excluded. |
| Veska | Second hunt | 120 gold | Restore one attack point spent today. The usual first-clear requirement still applies. |

## Starting alliances

Choose either court in a pair. Your rival takes the other court. Both allies begin at war with the opposing side. The campaign needs at least four kingdoms when using this option. More kingdoms can take part as usual.

| Court | Sworn enemy |
| --- | --- |
| The Golden Hart | The Ashen Bell |
| Alder Court | The Copper League |
| Cloudspire | The Wolf Banner |

Each active alliance trades 35 gold a day, reports nearby sites and supports battles near allied positions with Defense up and Regeneration. Existing treaty, capture and truce rules still apply. The opening alliance is recorded in the chronicle. Current relations appear under **Diplomacy**.

## Challenges

- **War levy** reduces daily gold income by a quarter, rounding the balance down. Loot and treaty payments are exempt.
- **No recall** disables the weekly castle teleport.
- **One banner** limits you to one field company across all keep tiers. You can still post a castle garrison and change the field team.

Victories record the ruler, opening alliance and individual challenge honours. Archive snapshots preserve the choices and the week of the last decree. Epic map codes describe the map and victory rules only.

## Checks

Run `node scripts/reign-trials.mjs` to play the first 14 days with each ally in each chapter. The script rotates the three map sizes, uses ordinary movement and combat and reloads a snapshot every seven days. The initial 36 runs covered 504 turns, 373 battles, 41 decrees and 72 reloads. Eight minor houses fell. This checks interactions and save continuity. It does not measure whether each ruler has an equal chance to win a full campaign.

## Rival crown

After winning a chapter, choose **New run → Second Reign** and select that chapter’s rival. The story opens at the eastern capital. You command its field company, and the original captain commands the western army. Your sovereign gives orders from the throne. Selecting the rival replaces the original regional story, any incoming Dynasty letter and the weekly ruler decree. Optional allies, challenges and the Epic frontier contest remain available.

Earn a seal by completing part of the chapter objective. Open the ruler’s portrait under the day counter to choose once for this reign.

- **Force** reduces the siege requirement by four victories. You still need five estates and the full chapter objective. The royal order lasts two turns.
- **Accord** keeps the standard siege available. Earn all chapter seals and 12 to 17 victories depending on the realm, plus four on Veteran. Your realm and its active allies must hold any two of three western seats through three consecutive dawns. A visiting army gives no credit. If an ally falls or its treaty lapses, its seats stop counting. The rival can retake them. Fewer than two at dawn resets the count. The royal order lasts one turn.

| Sovereign | Capital | Order | Force | Accord |
| --- | --- | --- | --- | --- |
| Darius | Highcastle | Defense up | Pay the royal guard | Publish the ledgers |
| Dread King | Briar Hold | Regeneration | Raise the night watch | Return the dead |
| Ice Queen | Winter Throne | Shield | March under ice | Open the spillways |
| King Aurelion | Lethwyn Palace | Counterattack | Call the thorn guard | Offer the exiles seats |
| King Durgrim | Durgrim’s Keep | Attack up | Arm the pit crews | Give the guilds the keys |
| King Mardok | Basalt Citadel | Critical chance up | Bind the flame | Break the collars |

Orders apply to surface battles including border fights. Underground encounters and remote farming replays are excluded. The Dynasty chronicle keeps separate letters for negotiated victories and military victories, including the frontier contest. You can carry a letter to the next chapter’s original side.

### Simulation notes

Add `--rival` to test eastern starts. Add `--long --governed` for eight weeks of castle management, recruitment, training, equipment and attacks on objectives and capitals. Each row uses six realms, six alliances, three map sizes and a rotation of challenges. Snapshots reload weekly and at victory or defeat.

| Opening | Turns | Resumes | Wins | Losses | Unfinished at 56 turns |
| --- | ---: | ---: | ---: | ---: | ---: |
| Western, governed | 1,741 | 253 | 8 | 5 | 23 |
| Eastern, governed | 1,841 | 270 | 10 | 0 | 26 |

The baseline script ignores capitals and targets cheap fights. Its losses cannot establish player difficulty. The governed script still favours a reachable siege even when a negotiated ending is available. Only one eastern accord completed in this sample. The following trials test a dedicated strategy before changing the victory thresholds.

### Committing to a route

Run `node scripts/reign-trials.mjs --accord` or `node scripts/reign-trials.mjs --assault` for 36 eastern campaigns with a 90-turn limit. The player develops its capital and army, pursues chapter seals and follows known routes to blocking forces. The accord player defends the seats during talks. The assault player seeks a siege.

In the original accord run the Golden Hart captured two seats on Charter0 by day 10. The player had to abandon its ally or abandon talks. Counting allied seats raised negotiated victories from 16 to 22 in the same 36 starts. One rival won on the frontier, 13 wars remained open and talks reset 31 times. All 13 unfinished wars had the necessary seals. The 36 assault runs saw 23 player assaults, 18 wins, two defeats and 16 unfinished wars. That earlier script never renegotiated its starting alliances.

### Reaching distant seats

Choose a seat or a known objective on the map. A blocked road points to a specific guard when possible. If the route is incomplete, the scouts suggest a reachable stretch of open ground or a guarded approach. The estimate shows movement cost and arrival day. Preview the march and return to your original objective without spending movement. The War table shows the same advice. A closed border opens Diplomacy with the relevant house first. Only the player can authorize a treaty.

The rival can also scout toward a disputed seat or frontier keep. Both sides still use the ordinary movement rules. Guarded regions, fog, siege requirements and exhausted movement remain in force.

| Eastern campaign strategy | Finished by day 90 before | Finished by day 90 now | Player wins now | Rival wins now | Still open |
| --- | ---: | ---: | ---: | ---: | ---: |
| Accord | 23/36 | 35/36 | 34 | 1 | 1 |
| Assault | 20/36 | 36/36 | 36 | 0 | 0 |

The same 72 starts now use the shared route advice, pursue visible armies on open ground, and pay for alliances when a court blocks progress. The two runs included 2,176 turns, 339 save restores and 30 interruptions to talks. The simulation changes and rival changes were tested together. These results measure whether a determined strategy can finish. They cannot establish how easily a new player will find a route or whether the rival puts up enough resistance.

Run `node scripts/reign-trials.mjs --accord --long --case=34` to replay the remaining Cinder Throne war. The rival recaptured a seat in the last week of the initial test. The next successful three-dawn hold ended the war on turn 108. Cases are numbered from 0 to 35 by chapter and starting ally.

### Western siege watch

In Rival crown campaigns both armies march every day. The earlier opening gave the player up to sixteen uncontested movement days. First campaigns retain their original pacing. Both armies can assess visible opponents on Classic eastern maps. The western commander keeps the militia until four reserves meet its average level, discounting each wounded knight by four levels. The player's garrison remains a free choice. The Castle panel shows the militia, the level of each recruit and the consequences of replacing the watch.

The map warns when the rival is close to meeting the siege requirements. Review the gate to post guards, or seize an income site to bring the rival below five estates. The shortcut picks the cheapest charted route to an estate your scouts can see. It previews a destination and spends no movement. A truce suppresses the warning.

Once the eastern crown can attack, the western beacon can call a healthy support company home if scouts spot a visible invader within 24 steps. A company already within seven steps can hold in support without spending the weekly charge. The order survives an interrupted turn. Concealment, truces, active accord talks and the No recall trial prevent the call. A spent beacon is public until the week resets.

Try the [Highcastle rehearsal](http://localhost:5181/scripts/siege-review.html) on the development server. Aldric holds five estates. Capture Stagbridge to interrupt his siege or end the turn at Highcastle to defend the gates. The scenario runs in memory and resets on reload.

| Strategy | Eastern victories | Western victories | Campaigns with incoming sieges | Western assaults | Turns | Restores |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Assault | 31 | 5 | 8 | 35 | 1,249 | 191 |
| Accord | 34 | 2 | 4 | 9 | 1,147 | 180 |

The same two batches of 36 seeded trials ended within 90 days. In the previous assault batch the rival launched zero sieges and all 25 posted watches were under the militia benchmark. Now the scripted player reached a first siege in 33 campaigns, facing eight posted watches. At that point the rival averaged 24.5 victories and the player 26.4. The earlier average across 36 first sieges was 13.1 and 23.9 respectively. The groups differ because three runs ended before a player assault.

Each batch saw only one western beacon call. Five campaigns ended through frontier control. Inspect repeated siege attempts, the frequency of intercepted invasions and the fourth keep on long Epic maps before changing difficulty. The scripted player always pursues a declared ending and does not react to warnings like a human player.

### Fourth keep

On an Epic map with frontier victory enabled, either main crown can win by holding at least four of the six keeps through three consecutive dawns. A temporary capture during the day can still be answered before the count. Five rival keeps require two captures to break their hold, and six require three. A campaign victory can still end the war first.

Open the Frontier panel below the calendar to see the owners. When a crown reaches four, the panel opens with the deadline. Crossed swords mean a **visible** rival could reach your keep in a normal march. The estimate uses scouted roads and excludes hidden companies. It does not predict orders. During a rival countdown, the preview compares direct routes to rival keeps across your companies. Otherwise it checks for reinforcements able to reach an exposed keep today. Selecting a preview changes the active company and shows the destination. Confirm the march separately. A short route may still end in a tough fight.

On the dev server try [break the rival hold](http://localhost:5181/scripts/siege-review.html?frontier=attack) or [defend Kestrel Hall](http://localhost:5181/scripts/siege-review.html?frontier=defend). Both use the normal map and in-memory state. Reload to reset the rehearsal.

#### Scripted frontier checks

Run `node scripts/reign-trials.mjs --frontier` and repeat with `--rival` for the eastern starts. Each batch covers six campaigns and six starting allies with 4–8 courts. After eight victories, companies split up to pursue keeps. They stop marching when they have four. This tests the rival's ability to retake ground against a stationary defence. The script does not use the preview. It reloads weekly bookmarks and checks the frontier count after restore.

After 90 days, 62 of 72 wars had ended. The player reached four in 37 wars. The rival broke the hold 23 times in 13 wars, seven on the last dawn. Extend only the unfinished seeds with `--long --case=N` and the same starting side. Western cases were 2, 3, 4, 14 and 31. Eastern cases were 13, 14, 17, 29 and 34. Including those extensions through day 150 gives the following totals.

| Start | Player frontier wins | Rival frontier wins | Rival campaign wins | Unfinished | Wars reaching four as player | Wars interrupted | Retakes breaking four | Last dawn |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| West | 14 | 20 | 2 | 0 | 17 | 6 | 11 | 2 |
| East | 18 | 16 | 1 | 1 | 22 | 8 | 18 | 8 |

Eastern Charter17 ended on day 145 after four interruptions, three on the last dawn. Eastern Charter29 on High crags stayed open after 150 turns and 17 rival assaults. Inspect that siege cycle before tuning the rival further. Starting ally, terrain and challenge selections vary together, so these runs cannot isolate any one factor.

### Frontier offensive

Two failed rival sieges less than 14 days apart redirect the rival's main company toward the keeps for the next 14 days in Epic frontier wars. A defeat at the gate or in the last stand counts once. Further failures during this order cannot extend it. An open approach to a keep takes precedence over a fresh gate assault, and the rival skips protected keeps. The usual campaign threats, support, retreat and relief decisions still matter. The rival can fall back on a siege when no keep approach is open.

The Frontier panel shows the expiry day, one immediate defence and a counterattack if a company can reach a rival keep before the order ends. An active victory countdown takes priority. Allied keeps do not count for either main crown. Select a protected keep to inspect its treaty and see how long the border stays closed. Try [the two companies on day 24](http://localhost:5181/scripts/siege-review.html?frontier=shift). Osric can relieve Kestrel Hall while Aldric threatens Redoubt.

#### Repeat siege checks

Run `node scripts/reign-trials.mjs --frontier --long` with and without `--rival`. The table includes two extended runs using `--overtime --case=17` in the west and `--overtime --case=34` in the east. Gate battles count encounters presented for player resolution. Defeats against automatic militia can trigger an order without presenting a gate battle.

| Start | Median end day | Player wins | Rival wins | Wars redirected | Orders | Gate battles | Most in one war |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| West | 55.5 | 14 | 22 | 2 | 3 | 13 | 5 |
| East | 46.5 | 20 | 16 | 13 | 16 | 38 | 8 |

Eastern Charter29 previously had 17 gate battles without a winner through turn 150. It ended on day 116 after five gate battles and two changes of strategy. Across all 72 seeds, 70 ended within 150 turns compared with 71 before the change. Eastern Charter34 ended on day 153 with a player win. Western Charter17 ended on day 176 with a rival win, no gate battles and no redirection. Both saw allied houses holding keeps. The scripted player pursued the frontier even when another route to victory was available. Revisit these two wars with a strategy that weighs alternative endings and treaty costs.
