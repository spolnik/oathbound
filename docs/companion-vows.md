# Companion vows

In Grand campaigns, recruit through Summon → Faction order. In Choose party, change the captain or swap knights to preview the first eligible pair. The first order recruit in the deployed lineup petitions with the first other owned knight. A victory in an eligible field battle or ordinary map encounter earns one petition per campaign. Replays, crises and trials are excluded. The deployed team at victory decides the pair. Opening the preview spends nothing.

After the hearing, a field pledge shows the effect while both knights are in the party and a reminder when they are split. Estate pledges rely on a supply link and stay in the Hall of Vows. Rehearse on the development server at `/scripts/siege-review.html?vow=elf&pair` and open Choose party.

## Who gets a story?

Run `node scripts/ironhold-balance.mjs 14 --normal --oaths`. The output includes an `oaths` pair for every campaign. Each entry records house, number of order calls, day of the hearing if earned and final choice if sworn. Four western strategies across fourteen seeds give each house eight starts per seat. The opposing house rotates. This is a sample from Ironhold, with unequal objectives and play styles across seats.

| House | Starts | Recruited | Field vow | Estate vow | Western vows | Rival vows |
|---|---:|---:|---:|---:|---:|---:|
| Human | 16 | 8 | 5 | 0 | 4 | 1 |
| Elf | 16 | 8 | 0 | 5 | 4 | 1 |
| Dwarf | 16 | 7 | 3 | 2 | 4 | 1 |
| Goblin | 16 | 4 | 1 | 2 | 1 | 2 |
| Hobgoblin | 16 | 9 | 3 | 1 | 3 | 1 |
| Undead | 16 | 7 | 7 | 0 | 5 | 2 |
| Elemental | 16 | 6 | 2 | 2 | 3 | 1 |
| Total | 112 | 49 | 21 | 12 | 24 | 9 |

The western side recruited in 30 wars and swore 24 vows. The rival recruited in 19 and swore nine. Among companies reaching a hearing, the median day was 46.5 for the west and 50 for the rival. All 56 wars resolved, with 36 western victories. These scripted results measure opportunity, not player preferences. The preview has no effect on simulation decisions.

The next comparison should separate missing buildings, insufficient resources, passed offers, reserve assignments and lost battles. Check whether a ruler saves for an expensive tier while a cheaper recruit would still improve the team.
