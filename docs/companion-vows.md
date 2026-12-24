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

## Earlier recruitment

The original order put the Hall of Vows seventh. The rival had completed it by the end of only 20 of the 56 scripted wars above. Nineteen of those rulers recruited. The main obstacle was getting the building finished in time. Grand rulers now put their first hall after the town hall and barracks. They still pay the same costs, reserve their research funds and follow their original construction priorities for subsequent upgrades. Classic construction priorities are unchanged.

Run `node scripts/ironhold-balance.mjs 14 --normal --oaths --extended`. The two seats share the rule. The script observes the hall, recruit and deployed company at the end of each turn, so a first observation can fall after the battle that earned the hearing. The hearing itself uses its recorded game day.

| Build priority | Western vows | Rival vows | Median days | Wars still open after day 90 |
|---|---:|---:|---:|---:|
| Seventh, published baseline | 24 | 9 | 41.5 | 0 |
| After stables, trial | 47 | 41 | 46.5 | 2 |
| After barracks, trial | 48 | 43 | 43.5 | 1 |
| After barracks with rematch stories | 48 | 43 | 43.5 | 2 |

In the final run the western side recruited in 50 wars and the rival in 46. The rival hall appeared on median day seven, down from day 48 among completed halls. Thirteen wars ended before day 35, down from 19. The earliest finish was day 27. The two long wars ended on days 97 and 125. All 56 resolved, with 30 western wins. Only the final run used the extended limit. Decisions affect later random draws.

The other campaign scripts ran with two seeds, both difficulties and both routes per seed, eight comparisons per campaign. All 40 pairs resolved. Results are small samples. Recheck the larger changes before adjusting difficulty.

| Campaign | Median days before → after | Western wins before → after |
|---|---:|---:|
| Blackwood | 35 → 35.5 | 4 → 2 |
| Winter | 54.5 → 59 | 4 → 5 |
| Emerald | 44 → 47 | 6 → 2 |
| Karth | 67 → 55 | 3 → 6 |
| Cinder | 76 → 67 | 4 → 6 |

## A score to settle

After a field defeat with both sworn knights deployed, the pair remember the opposing captain. To reconcile, win a field fight with both knights against a company containing that captain, even if another knight now leads it. The original vow remains in force. Each of the seven factions has a different dispute and two possible endings tied to the original vow. The winning pair earns eight ore once, enough to temper an eligible inscription. Missing rematch history on an existing save simply leaves this story available.

Open `/scripts/siege-review.html?vow=elf&rematch=lost` or `?vow=elf&rematch=won` in the local rehearsal and select Summon. The same record appears in the Hall of Vows after a live field encounter. Tests cover each house on both sides, the archive format, a field loss and subsequent victory, and the one-time reward.

In the 56 extended wars, 17 western pairs and 24 rival pairs recorded a defeat together. Four western pairs and five rivals settled it. Check how often the original rival remains in the field and whether both knights are still serving together before tuning the reward.
