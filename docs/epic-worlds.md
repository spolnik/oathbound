# Epic worlds

Open **Kingdoms → Customize → Map size → Epic** in any of the six campaigns. Classic remains the default. Epic keeps the story sites, adds a frontier around them and supports two to eight kingdoms. The first two kingdoms compete for victory. The other six can claim land and form treaties.

## Choose a route

| Geography | Outer roads | Crossing the river |
| --- | --- | --- |
| Open downs | Frequent north–south links and wide grasslands | Two extra bridges |
| Old forest | More woodland, timber and shrines | One extra bridge |
| High crags | Fewer links, more cliffs and mineral deposits | Original bridges only |

The Frozen Pass keeps its two weather-controlled bridges in every geography. The four equipment hunts on each outer flank supplement the sites in the valley.

**Campaign only** keeps the chapter’s usual endings. **Campaign or four keeps** adds a second race. Both you and your main rival can see the six frontier keeps from day one. Expand **Frontier** to check control and focus a keep, or open **War table → Armies** to see it alongside your armies and crossings. You still have to scout a route and defeat guards. A captured keep remains defended.

Hold any four keeps at each of three consecutive dawns. You can trade one for another during a day. Falling below four at dawn resets the streak. A fourth keep taken by the rival during your defence can turn the race around. A red warning appears if your rival can win at the next dawn. When you are about to win, the rival can abandon a scheduled rest day for one last attempt to take a keep. Campaign objectives remain active throughout.

## Share a map

Copy the map code from the chronicle. Paste it into **Map seed** in the same chapter’s setup. The code restores geography, seed, kingdom count and victory rules. Faction, difficulty, captain and letters remain personal choices. Map codes carry no campaign progress. Use the existing archive export for a saved position.

## Verification

Run `node scripts/epic-maps.mjs` to check 100 seeds per chapter, rotating terrain presets with all eight kingdoms present. The checks cover unique locations, reachable sites and early routes, frontier defences, guarded river crossings and alternative capital-to-capital roads when any one other site is removed. A route on the road graph does not guarantee a company can afford a detour or defeat its guards.

Run `npx vitest run tests/epic.test.ts` for saves, map codes, district names and victory rules. Run `npx playwright test e2e/kingdom.spec.ts -g "Epic offers|Epic settles|Epic warns"` in the development checkout for the browser checks. Physical phone performance and long campaign balance still need playtests.
