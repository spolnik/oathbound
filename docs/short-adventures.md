# Short adventures

Open **Kingdoms → Short adventures**. Pick a story, a captain and an optional Iron oath. Each captain leads a borrowed level 12 company. The stories leave campaign time, equipment, roster and resources alone.

## Three battles on one ride

Select a lit landmark to scout the road, opposition, terrain and boon. Try each formation to see who gains the marked ground bonus. The **Begin battle** button commits the route. Switching the selected landmark alone costs nothing.

- The first two victories each grant a blessing for the first two turns of every later fight. Both apply in the third battle.
- Allies keep their wounds between battles and recover 25% of maximum health after each victory. A fallen ally returns with 25%. A single camp restores everyone to full health.
- Each story has three seals. Win the final battle for the first, keep the named ally standing through all three fights for the second and finish without camping for the third. Only a victory can earn seals. Your best single ride counts.
- Iron oath removes the camp and adds two levels to every encounter. The Last Loaf and One Red Lantern also show the extra strength of the final enemy force.
- The second road determines which ending you unlock. Read unlocked endings again from the adventure book. A defeat ends the ride but preserves previous records.

Each story holds one unfinished ride. Leaving the book or opening another story preserves it. A refresh during battle reopens the same encounter from its start with the committed formation, health, road and random seed. Manual commands can change the outcome. Starting over requires a second click before replacing an unfinished ride.

## Balance checks

Run `node scripts/sortie-balance.mjs 40` for Shield wall or append `Flanks` or `Spearhead` for another formation. The simulation tests two captains, two first roads and two second roads per story and difficulty. It camps if any ally falls below 45% after marching, or below 90% before the finale, where allowed. Route columns are ordered by captain, then first road, then second road. The perfect column measures three seals under that camping policy.

Each percentage below covers 320 automated rides. Both formations together cover 7,680 rides. These measure auto-battle with fixed formations, without manual targeting or mid-battle repositioning.

| Adventure | Shield wall | Iron oath | Flanks | Iron oath |
| --- | ---: | ---: | ---: | ---: |
| The Last Loaf | 99% | 64% | 98% | 61% |
| A Bell for the Lost | 81% | 44% | 98% | 76% |
| One Red Lantern | 93% | 56% | 67% | 29% |
| The Stolen Spring | 93% | 51% | 99% | 85% |
| The Night Shift | 93% | 52% | 97% | 44% |
| A Debt of Fire | 100% | 66% | 100% | 88% |

Next checks include giving Ashwing more pressure on Standard, testing whether first-time players spot the terrain bonus and checking how often people choose to spend the camp. Caladren lost every Iron oath meadow run with Shield wall, but won 59 of 80 with Flanks. Thorek struggled with Flanks against the Ice Queen. Every captain and road combination won on both difficulties with at least one of the tested formations.
