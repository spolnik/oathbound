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

In the original accord run the Golden Hart captured two seats on Charter0 by day 10. The player had to abandon its ally or abandon talks. Counting allied seats raised negotiated victories from 16 to 22 in the same 36 starts. One rival won on the frontier, 13 wars remained open and talks reset 31 times. All 13 unfinished wars had the necessary seals. The 36 assault runs saw 23 player assaults, 18 wins, two defeats and 16 unfinished wars. Review access to neutral territories and scouting on Epic maps before drawing conclusions about difficulty. The script never renegotiates its starting alliances.
