# Last stand at Ironhold

Try the [day 24 breach](http://localhost:5180/scripts/siege-review.html?recovery=keep) or [return from a rout](http://localhost:5180/scripts/siege-review.html?recovery=refit). Both run in memory. Refresh to try the other decision.

In Grand campaigns the company defending the inner keep can draw on the roads used for daily income. One linked castle town halves the HP penalty for knights recovering from defeat. A linked iron mine adds 25 percentage points to their attack bonus. Additional sources provide alternate supply routes. Capturing a supplier or blockading its last road cuts that service.

A crown missing either service can pay 360 gold for medics and 16 ore for weapons. Only the missing services cost resources. The rival pays the same bill when it can afford it. Payment belongs to this breach. The battle leaves field injuries, movement penalties, captured items and permanent siege damage intact.

The quartermaster can now fit a single item on each completely unequipped member of the routed squad. This uses the retreat’s one forge order. A rival that can still afford a pair prefers the set bonus. A stripped royal company may hold at its capital while a visible superior force threatens it. It still answers urgent victory claims.

## Seeded comparison

Run `node scripts/ironhold-balance.mjs 6 --normal --trace-sieges --trace-fields` and `node scripts/blackwood-balance.mjs 4`. Compare with the launch checkpoint at 881e08c. These scripts include the emergency purchase when the western player can afford it. The simulations represent scripted decisions.

| Measure | Before | With relief and refits |
| --- | ---: | ---: |
| Ironhold Normal median, 24 wars | 39 days | 39.5 days |
| Ironhold wars before day 35 | 7 | 6 |
| Ironhold western victories | 14 | 15 |
| Western field defeats | 81 | 80 |
| Wins after losing first clash | 4 of 11 | 4 of 11 |
| Blackwood western victories, 16 wars | 4 | 5 |
| Blackwood median, both difficulties | 34 days | 34 days |

Supply alone changed no outcomes. In both early raids the roads were already cut. With the full change the Highroad5 raid ended on day 46 instead of 34. The opening raid on seed 0 still ended on day 24. Recovery after the first lost clash and the target of 50–70 days need more work.

## Builders’ guild

In Grand campaigns, each crown can hire one crew per week for 65 gold per day saved. Open roads from the capital to both a sawmill and a quarry allow a second hire. Cutting and restoring a route cannot reset the ledger. Crews renew on days 8, 15 and so on. The tier III citadel brings daily hiring back. Keep upgrades always take their full time. Classic play is unchanged.

A rival who spots a siege threat within 24 tiles can spend its weekly recall on a healthy support army. Concealment and diversions matter. It protects ongoing victory races from feints.

### Local comparison

Run the realm balance scripts with `6 --normal --trace-sieges --trace-fields` for Ironhold, `4` for Blackwood and `2` for each other realm. These are matched scripts and map seeds, with different random draws as decisions diverge. Every run resolved. Western wins are script outcomes, with both difficulties combined outside Ironhold.

| Realm | Pairs | Median days before → after | Western wins before → after |
|---|---:|---:|---:|
| Ironhold | 24 | 39.5 → 48 | 15 → 14 |
| Blackwood | 16 | 34 → 36 | 5 → 5 |
| Winter | 8 | 62 → 54.5 | 4 → 3 |
| Emerald | 8 | 42.5 → 44 | 5 → 6 |
| Karth | 8 | 59 → 66 | 7 → 5 |
| Cinder | 8 | 81 → 84.5 | 3 → 3 |

Ironhold reached tier II on median day 18, up from 15. Early finishes fell from six to four. The fastest raid still won on day 25. Field defeats rose from 80 to 120 across 951 and 1,146 campaign days respectively. None were within 25 tiles of home. Sixteen of 17 western forces with a field loss won another field fight. Only three of eight that lost the opening clash won the war. Repeated losses on expeditions, fast coronations and the longer Cinder endgame remain open. Weekly limits at tier III failed the Golden Hart defence scenario and were dropped.

## Scout-guided stops

On the atlas and 3D map, preview a shorter march for free, or ride directly for the displayed movement cost. **Stop short** keeps the original destination for review. **Withdraw** moves toward home and cancels the route. Both recheck the spotted threat and price before moving. Hidden patrols can still intercept. Rehearse on the development server at `/scripts/siege-review.html?recovery=cover` or `?recovery=withdraw` without using a save.

Run `node scripts/ironhold-balance.mjs 6 --normal --trace-sieges --trace-fields` with each option separately. Six seeds and four western strategies give 24 matched campaigns per row at the valley lighting checkpoint. Decisions can change subsequent random draws.

| Western policy | Days played | Field losses | Repeat losses | Campaign wins | Wins after opening loss |
|---|---:|---:|---:|---:|---:|
| Ordinary march | 1,145 | 124 | 29 | 14 | 3 of 8 |
| Prefer less exposed destinations (`--cautious`) | 1,038 | 73 | 7 | 14 | 3 of 7 |
| Accept offered stops when outmatched (`--cover`) | 1,068 | 81 | 10 | 14 | 1 of 7 |

Repeat losses count field defeats with a recorded setback for the same company within three days. The last policy took 25 short stops and 57 withdrawals outside of victory races. Protecting a company can cost an objective. These scripts give no evidence of improved comeback odds, so the player remains free to press on. The fastest raid still ended on day 25.
