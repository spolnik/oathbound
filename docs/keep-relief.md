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
