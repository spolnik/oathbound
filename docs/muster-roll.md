# From recruit to first battle

Grand campaigns keep a **Muster roll** in Chronicle and on the campaign results screen. The first Epic or higher and the first Legendary or higher have their own entries. A Mythical arrival can satisfy both. Before recruiting, use **Find the wagon** to inspect the rescue site. Once a Legendary oath is available and its terms are met, the tavern opens on the oath unless freed prisoners still need a decision.

Choose **Deploy knight** after a tavern contract, a rescue, an oath or a summon. In a ten-pull, open an individual card. Alternatively, leave a knight in reserve and use **Deploy** on the roll. Pick an existing company and a place. A full party requires an explicit replacement. Choosing the first slot changes the captain. An outgoing member keeps all equipment. The chosen company keeps its movement subject to normal injury limits. The active company stays selected.

**Fit spare gear** is optional. Only compatible pieces in empty slots qualify. The quartermaster leaves worn gear and saved loadouts alone, choosing by stars, then rarity, then enhancement. Review the knight’s individual HP, attack and defense before confirming. The proposed captain’s aura and faction bonds appear separately.

## What the dates mean

- The roll starts with the first new arrival. Starting parties and optional starting veterans are excluded. It includes recruits from summons, the tavern, rescue, oaths, defections, the Ironhold treaty and the five other realms’ stories. Duplicate pulls still grant training XP.
- Each entry shows its source, joining day, current duty, first completed battle, battles and victories. Defeats count. A march, a drill, support from a neighboring army or a visit to a battle preview cannot give a recruit a battle. In siege defense the actual garrison earns credit. A replayed hunt counts once when completed.
- The record lives inside the campaign save and its local snapshots. Older games begin on the next new arrival. No dates are inferred for earlier knights. Classic and Adventure have no muster roll. The game sends no playtest data.

## Scripted Ironhold results

All 64 direct trials finished with the same winner and day as the previous field-command runs. Only wars that reached the target day enter each denominator. The two right columns follow the first qualifying arrival in that row. A day 30 run may count a knight who arrives on day 30.

| Difficulty | Recruitment goal | Joined by deadline / eligible | Fought by deadline | Fought by end |
| --- | --- | ---: | ---: | ---: |
| Normal | Epic or higher by day 10 | 32 / 32 | 18 | 32 |
| Veteran | Epic or higher by day 10 | 32 / 32 | 18 | 32 |
| Normal | Legendary or higher by day 30 | 29 / 29 | 24 | 26 |
| Veteran | Legendary or higher by day 30 | 29 / 31 | 26 | 27 |

All 64 rescued knights entered a fight. Of the 63 knights who swore an oath, 53 fought. Of 895 new summons, 541 fought. The script recruits as soon as the conditions allow and controls its own army assignments. These runs test the game rules. They cannot establish whether unassisted players will find the wagon, choose an oath or use the deployment preview.

For a fresh playtest, inspect Chronicle after play. Exclude old games with incomplete records. For runs reaching day 10, count those with a first Epic or higher by day 10. Repeat for Legendary or higher on day 30. The targets are 80% and 65% respectively. Compare joining dates with each recruit’s first battle and ask what prompted the player to field or keep them in reserve.

## Reproduce the scripted results

```sh
node scripts/ironhold-balance.mjs 8 --extended --letters --trace-recruits > recruits.jsonl
node scripts/recruit-report.mjs recruits.jsonl
```
