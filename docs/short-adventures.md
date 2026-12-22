# Short adventures

Open **Kingdoms → Short adventures**. Pick a story, a captain and an optional Iron oath. Each captain leads a borrowed level 12 company. The stories leave campaign time, equipment, roster and resources alone.

## Three battles on one ride

Select a lit landmark to scout the road, opposition, terrain and boon. Open **Battle plan** to compare the opening positions and terrain. Select a knight and a blue hex to move or swap, then save. The planner shows the company’s wounds, who to protect and any danger already marked. The three preset buttons replace your custom formation. Saving a plan affects only this ride. The **Begin battle** button commits the route. Switching the selected landmark alone costs nothing.

- The first two victories each grant a blessing for the first two turns of every later fight. Both apply in the third battle.
- Allies keep their wounds between battles and recover 25% of maximum health after each victory. A fallen ally returns with 25%. A single camp restores everyone to full health.
- Each story has three seals. Win the final battle for the first, keep the named ally standing through all three fights for the second and finish without camping for the third. Only a victory can earn seals. Your best single ride counts.
- Iron oath removes the camp and adds two levels to every encounter. The Last Loaf, One Red Lantern and The Night Shift also show the extra strength of the final enemy force.
- The second road determines which ending you unlock. Read unlocked endings again from the adventure book. A defeat ends the ride but preserves previous records.

Each story holds one unfinished ride. Leaving the book or opening another story preserves it. A refresh during battle reopens the same encounter from its start with the committed formation, health, road and random seed. Manual commands can change the outcome. Starting over requires a second click before replacing an unfinished ride.

## Six final battles

- **The Last Loaf** and **A Bell for the Lost** end at closed gates. Pick a ram for 100 gate damage or a catapult for 47 and splash damage. The gate has 120 HP on Standard and 160 on Iron oath. The ladders allow an early assault on the archers.
- **One Red Lantern** opens with the Ice Queen marking a row for Whiteout. Move before it freezes. Her second phase threatens two rows.
- **The Stolen Spring** ends in an open fight against Aurelion. Break the marked defender by the end of round two for a temporary attack bonus.
- **The Night Shift** opens with the Magma Titan’s Crucible. Get out of the cross or land three direct hits to vent the first pulse.
- **A Debt of Fire** places the company in fixed positions in Ashwing’s nest. Scout her opening breath. Brace or take cover when her inferno fills the vault.

## Balance checks

Run `node scripts/sortie-balance.mjs 40` for Shield wall or append `Flanks` or `Spearhead` for another formation. The simulation tests two captains, two first roads and two second roads per story and difficulty. It camps if any ally falls below 45% after marching, or below 90% before the finale, where allowed. Route columns are ordered by captain, then first road, then second road. The perfect column measures three seals under that camping policy.

Each cell gives Standard and Iron oath wins out of 320 runs per difficulty, using the default ram. All three formations together cover 11,520 automated rides. These tests use seeded Auto play and the same formation on each road. They cannot establish human win rates.

| Adventure | Shield wall | Flanks | Spearhead |
| --- | ---: | ---: | ---: |
| The Last Loaf | 310 / 145 | 248 / 100 | 216 / 69 |
| A Bell for the Lost | 313 / 115 | 307 / 93 | 292 / 77 |
| One Red Lantern | 319 / 174 | 316 / 210 | 320 / 320 |
| The Stolen Spring | 319 / 201 | 320 / 186 | 320 / 241 |
| The Night Shift | 320 / 181 | 320 / 133 | 316 / 123 |
| A Debt of Fire | 316 / 206 | 320 / 271 | 319 / 263 |

Every captain and road combination recorded at least one win on both difficulties with Shield wall. Early hex trials gave Shield wall 8 wins in 160 Iron oath runs in The Stolen Spring. Reducing the levels of the elf patrols and final company brought this to 201 of 320. The Ice Queen and Magma Titan barely threatened the first Iron oath companies. Higher levels and a stronger final force now put both near 55% with Shield wall.

Check how often players choose to camp before Ashwing and whether they recognize when to move or brace. The formation choice there affects the roads and remaining health, while the roost always uses fixed positions.

## The Ice Queen and Spearhead

One Red Lantern's 320 wins in 320 Iron oath rides warranted a closer look. Run `node scripts/lantern-balance.mjs 40 0` for the original rolls and `node scripts/lantern-balance.mjs 40 40` for the next 40 seeds. Each batch covers both captains and all four road combinations. The script reuses the same wounded company, gifts and battle seed across the final deployments. All orders use Auto.

With Spearhead on the roads, 320 companies reached the Queen in the first batch and 318 in the second. Each pair below counts wins and wins with Seraph standing at the end of all three fights.

| Final deployment | First 320 | Next 318 |
| --- | ---: | ---: |
| Shield wall | 174 / 22 | 159 / 19 |
| Flanks | 212 / 19 | 192 / 6 |
| Spearhead | 320 / 205 | 315 / 206 |
| Spearhead, Seraph trades places with the captain | 173 / 140 | 160 / 129 |
| Spearhead, Seraph trades places with Darius | 213 / 7 | 205 / 7 |
| Spearhead, Seraph trades places with Isolde | 174 / 16 | 159 / 6 |

The final deployment explains most of the gap. Even companies that used Shield wall on the roads won 315 of 320 and 318 of 318 when they switched to Spearhead. Trading only two positions in Spearhead cost at least a third of its wins in both samples.

Across all twelve setups in each batch, Auto escaped all 24,648 Whiteouts. Storm reactions from the Queen reached fewer targets in the standard Spearhead deployment. In the first batch it recorded 4,021 storm target entries compared with 7,061–7,627 after the swaps. These counts include repeated targets and vary with fight length. They do not measure health lost. Check water connectivity and the cost of leaving a marked row before raising the Queen's damage. Test the warning with people playing manually too.
