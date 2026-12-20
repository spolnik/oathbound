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
