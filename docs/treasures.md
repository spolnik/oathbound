# Treasures of the Six Kingdoms

## Focused hunts

At keep tier II or higher, open Gear hunts at a cleared site. A normal replay costs 1 AP. A focused hunt costs 2 AP and zero movement. Both pay for one battle, even in defeat. A victory advances all the usual reward tracks once.

Pick a knight from the roster to replace the random slot with their weapon class. Choose Cinderwake or Hound of Winter at the lair, Iron Vigil or Saint’s Promise at the Cathedral, Thornkiss or Hound of Winter at the Necropolis, and Headsman or Iron Vigil at the Forge. The inscription is guaranteed. Its value, the item’s stars and its rarity still roll normally. The intended knight is selected first on the reward screen.

On the fourth Goldsmith win you can instead perfect both rolled bonuses of the expected design. The ordinary equipment slot stays random. Named drops remain separate in both cases. Losing spends AP and leaves the Goldsmith counter alone.

### Hunt forecasts

The forecast compares the selected knight’s strongest equipped inscription with the result of replacing the weapon. Each integer in the roll range is equally likely. With Hound of Winter at 13% on armor, five of the eleven possible weapon rolls improve it, about 45%. A weaker roll leaves the armor bonus active. The forecast also shows the drop in another mark if the outgoing weapon carried its strongest copy. It compares inscriptions only. Stars, sets and other stats still matter.

A warning names a jewel or treasure when you need every remaining AP for ordinary victories to guarantee it today. Early treasure drops remain possible. **Preview** selects an unarmed knight and a mark, without spending AP. Try `/scripts/siege-review.html?vow=elf&hunt=trade` and `?vow=elf&hunt=refit` in Gear hunts.

Both computer rulers reserve reachable guarantees. They look for compatible spares before ordering a marked weapon, prefer damage against afflicted targets when the knight already applies Burn or Poison through gear, and use healing and defense marks by role. They can perfect a pinned jewel if they have no perfect copy. They pay the same AP and face the same battle as the player.

Run `node scripts/ironhold-balance.mjs 6 --normal --trace-hunts` to record the western script’s choices. In 24 wars it attempted 605 ordinary hunts, three Cinderwake and two Hound of Winter orders. All 610 won. Western campaign wins changed from 14 to 15 and the median duration from 48 to 47 days. Only Dragon orders occurred here. Controlled tests cover all four halls on both sides. Human preferences and the risk of fighting above the recommended level remain unmeasured.

## What a good find feels like

You see a forked sword guard in the loot before you read the name. The blade catches fire when it consumes a Burn. A ring you found days earlier suddenly makes sense on your swordsman. You can also keep that ring on your archer to feed the swordsman more often. Each piece should give you a reason to inspect another knight's kit.

## A closer look at the hoard

Open [Ashwing’s vault](http://localhost:5180/#ashwing) or [Hunts](http://localhost:5180/#hunts) and choose **Preview hoard**. Select a thumbnail to see its signature at a sample roll. Use **Target in trial** to choose which five-star piece you will inspect if you win. Each victory reveals a fresh roll. Your choices last until you leave the trials. The borrowed party, campaign inventory and campaign drop guarantees stay separate.

Drag the item to turn it. The sparkle button replays the arrival, light and chime without changing the roll. Use the magnifier for a closer look. Reduced motion keeps the final pose and the manual controls.

Campaign dragon and dungeon results highlight the actual named drop or, when there is no named drop, a bonus jewel. If both drop, inspect the jewel on its gear card. You can still equip and compare gear while models load.

## First playable collection · Ashwing's hoard

Open Knights → Gear → Forge → Ashwing’s hoard to turn each piece, check its roll range or choose it as your next bonus. Clearing the target restores automatic selection. The game looks for the first missing item in order of Signet, Coalheart, Reliquary and Ashes of the First King. Once you own all four, it defaults to the Signet.

| Treasure | Signature roll | How to use it |
| --- | --- | --- |
| Cinder Signet · Rare ring | 65–100% chance to attempt Burn on your first critical hit each turn. Accuracy and Resistance then apply. | Put it on the swordsman to ignite and spend Burn on the same hit. Give it to a teammate to inflict two stacks on a fresh target while a different living knight wields Coalheart. The extra stack survives an intervening enemy turn. Only the strongest Signet on each wearer triggers. |
| Coalheart · Epic sword | Shield worth 8–12% of the wearer's maximum HP, lasting until the end of their next turn. | The first direct hit on a surviving burning target each turn consumes a stack. The shield preserves a stronger existing guard. Any ally can provide the Burn. |
| Reliquary of Ash · Rare amulet | Heal 6–10% of the target’s maximum HP once per side per round when Coalheart spends Burn. | The strongest living wearer heals the living ally with the lowest HP percentage. Natural expiration, counters and reflected damage cannot trigger the chain. |
| Ashes of the First King · Legendary amulet | King’s Guard strikes for 130–180% of the wearer’s ATK. | Have the wearer finish burning enemies. Every fifth blast at +16 summons the Guard. |

### Ashes of the First King

Open the [Ashes trial](http://localhost:5180/#ashes) and choose **Light the pyre**. Move Flamus to B4, select Phoenix volley and tap one of the marked guards. Or switch on Auto. The five sentries start wounded and burning to demonstrate the chain. No trial gear or progress enters a campaign.

A killing blow by the wearer against a burning foe triggers a blast. Any teammate can apply the Burn. If Burn itself kills, the stack that dealt the lethal point determines the killer. Applying Burn after a lethal blow cannot start a chain. A blast deals 30% of the fallen unit’s maximum HP to each of its two nearest living companions, subject to shields, interception and Immortal. On the tactical board distance follows the hexes. Other battles use formation positions or lineup order. Blast kills can detonate an unburned foe. A revived body can explode only once within that chain.

At +16, five rubies on the wearer’s card track the current battle. Each fifth explosion calls a spectral knight. He strikes the nearest surviving enemy after the chain settles and again at the start of the next round. If a wave ends first he follows the company into the next room. Burst damage cannot hit a future wave. Damage and kills belong to the wearer, including in rival hands. The Guard takes no deployment slot. Neither his strikes nor his counter carry into another battle.

The Blender source is [art/ashes.py](../art/ashes.py). Run `blender --background --factory-startup --python-exit-code 1 --python art/ashes.py` and then `node scripts/hoard.mjs http://localhost:5181 --ashes` with the development server running. The latter renders the transparent inventory art and three inspection views from the actual mesh.

### Finding a treasure

Your first dragon lair victory after this update guarantees a bonus, even in an existing save. Subsequent victories roll **12.5% on Normal** or **20% on Hard and in Kingdoms**. Normal awards three stars, Hard and Kingdoms four. After seven misses the next victory guarantees the current target. Changing targets keeps the counter. Each Kingdoms army shares its ruler’s inventory and progress. Cleared lairs show the target under Gear hunts and qualify for remote replays at one attack point. Roaming dragons and duels on a lair do not qualify.

The ordinary seven-slot drop rolls first, keeping the weapon chance at one in seven. Jewelry occupies two interchangeable ring slots and an amulet slot. It has a smaller stat budget and contributes no armor pairs. Enhancement and rerolls preserve signature strength. Inspect a bonus on the results screen, compare either ring replacement, lock the item against sale and dismantling, or equip it. Locks do not prevent capture after defeat.

Coalheart replaces the sword on the actual character in Knights, Gallery and battle. It glows when spending a Burn. Inspect the loose pieces in the Forge or on the results screen.

### Worn jewelry

In Knights, select 3D and choose **Ring I**, **Ring II** or **Amulet** above the model to examine an equipped piece. Drag to turn it, double-click to zoom, then click the selected slot again to return to the whole knight. Ring I sits on the character’s right hand and Ring II on the left. The Gallery’s Original switch hides the entire kit, including both rings and the chain. No equipment changes are saved by these controls.

The game loads one copy per worn treasure model on demand. A failed jewelry download leaves a simpler metal setting and stone on the knight. Reopening the model retries the download. The separate low-detail knight fallback has no fitted jewelry controls.

For a save-free review open `/scripts/jewelry.html` on the development server. Check the fingertips, cuff, band and weapon in both poses. Check the pendant in profile, including the upper links where the chain meets the shoulders. Borin, Durgan, Keld, Ormund, Thorek and Grib wear it on their long braids. A closed replacement helmet hides the beard, so the jewel moves to the chest.

### Reproducing the balance checks

Run `node scripts/hoard-balance.mjs`. In 10,000 seeded collections per difficulty, without selling or losing a piece, the median time to all three was 11 wins on Normal and 9 on Hard or in Kingdoms. The 90th percentiles were 17 and 15 wins respectively. The guarantee caps the wait at 17 wins.

The script also plays 200 auto battles for each combination at Normal Dragon 6 at the encounter level. It uses the same item and battle seeds, with no other gear. The control keeps the item stats on Aldric with signature effects disabled. The split build puts the ring on Rowan, the sword on Aldric and the amulet on Elara.

| Fourth knight | Build | Wins | Burns spent | Triggered heals |
| --- | --- | ---: | ---: | ---: |
| Gareth | Control | 184 | 0 | 0 |
| Gareth | All on Aldric | 191 | 215 | 198 |
| Gareth | Split | 188 | 118 | 118 |
| Flamus | Control | 200 | 0 | 0 |
| Flamus | All on Aldric | 200 | 844 | 693 |
| Flamus | Split | 200 | 786 | 644 |

A single stack from Rowan expired before Aldric could use it in every original Gareth run. The two-stack opening addresses that timing gap. The Flamus control already wins every battle at this stage, so the results tell us how often the chain fires. Higher difficulties and other parties still need balancing.

## Dungeon relics

Open **Knights → Gear → Forge → Dungeon relics**. Choose Vesper or Rimewall before fighting the Frozen Cathedral. Clear the target to seek the first piece you lack, starting with Vesper. Each dungeon keeps its own count. Changing target, switching depths or fighting the dragon preserves that count.

| Boss arena | Epic weapon | Signature |
| --- | --- | --- |
| Frozen Cathedral | Rimewall · Osric’s shield | Start with a two-turn Shield worth 10–16% of maximum HP. Once per round, intercept the first Freeze that would land on your side. Protect that knight for one turn, using their own maximum HP. |
| Frozen Cathedral | Vesper · cleric staff | Healing skills restore 30% less to the wielder. After restoring HP, protect the other teammate with the lowest remaining HP percentage for one turn. Their Shield absorbs 9–14% of maximum HP. |
| Necropolis | Thornwake · bow | Each turn, roll 50–85% to attempt Poison on the first target to survive a direct hit. Accuracy and Resistance apply. A direct kill passes up to three existing Poison stacks to the survivor with the highest HP percentage. |
| Ancient Forge | Sunderspark · axe | Direct hits gain 12–20% against a burning or poisoned target. Having both conditions doubles the bonus to 24–40%. Extra stacks leave the bonus unchanged. |

Each dungeon’s first victory awards an extra weapon, including for returning players. Each later win rolls 6% at depths 1–7 or 12% at depths 8–10 and in Kingdoms. Eleven misses guarantee a relic on the next win. The weapon has two stars at depths 1–3, three at 4–7 and four at 8–10 or in Kingdoms. The depth of the winning fight determines the stars. A remote attack on a cleared Kingdoms dungeon counts. The usual drop rolls first and stays separate.

### Dungeon balance review

These measurements used `node scripts/relic-balance.mjs` before [dungeon tuning](#dungeon-pacing), at [19b3637](https://github.com/spolnik/oathbound/commit/19b3637). Across 10,000 collections per band, clearing each hall once and then pursuing the second Cathedral weapon took a median of 15 victories at the introductory rate or 9 at the deep rate. Both 90th percentiles were 15. In 2,000 paired victories at each of depths 1, 5, 9 and 10, all ordinary slots, stars, weapon types and rarities matched the original roll. Each sample contained 285 regular weapons. Additional relic counts were 248, 239, 316 and 319 respectively, including first wins and guarantees.

The combat comparison runs 100 seeds per combination across the same four depths and all three halls (4,800 three-wave battles). Rowan, Gareth and Elara accompany Aldric or Osric. The party matches encounter level up to the level cap and wears six enhanced armor pieces per member at depths 9 and 10. The control keeps the same equipment and stats with all signature effects disabled.

| Depth 10 | Aldric wins without / with effects | Osric wins without / with effects | Average actions with effects, Aldric / Osric |
| --- | --- | --- | --- |
| Frozen Cathedral | 47 / 99 | 22 / 100 | 146 / 137 |
| Necropolis | 10 / 83 | 1 / 68 | 189 / 182 |
| Ancient Forge | 97 / 100 | 96 / 100 | 145 / 139 |

These are prepared teams with full matching weapons. The Cathedral is very forgiving with this combination and the Forge is forgiving even without signatures. The Necropolis still punishes both groups. See [Dungeon pacing](#dungeon-pacing) for results with partial collections.

## Rebuild the models

The meshes are original procedural geometry in [art/hoard.py](../art/hoard.py). Run `blender --background --factory-startup --python-exit-code 1 --python art/hoard.py` from the project root. Each output in `public/hoard` has its own materials. The sword grip stays centered at the origin with the point along positive Y in game space. The ring and pendant use inspection scale. [The fitting code](../src/arena/jewelry.ts) scales the band to the third finger path in `gauntlet`, follows the baked forearm and race transforms, and extends the pendant’s chain with instanced links. Keep the 0.704 inner radius and positive Z facing direction if remodeling the Signet. Run `npx vitest run tests/models.test.ts -t "both Signets|all ten gear slots"` after changing glove or collar geometry.

Run `node scripts/hoard.mjs <dev-server-url>` with the local Vite origin. This renders transparent WebP stills using the same materials, lighting and framing as the Forge. Check the three views in `.cache/hoard-*.jpg` for gaps in the links, detached prongs and clipped tips. Run `npx playwright test e2e/adventure.spec.ts -g "Inspect Ashwing"` to check desktop, mobile, controls and fallback on a failed model response.

Build dungeon models with `blender --background --factory-startup --python-exit-code 1 --python art/relics.py`, then render the stills with `node scripts/hoard.mjs <dev-server-url> --dungeons`. Inspect the worn models on `/scripts/jewelry.html?weapons`. Toggle the original weapon and battle stance. Check Gareth’s diagonal grip, Corvin’s vertical grip, and both hands on Edric and Thorek during a cut. Run `npx vitest run tests/models.test.ts -t "all four dungeon"` to check all 33 eligible characters. Keep mage weapons enemy-only until a recruit can wield them.

## Six armor families

Open **Knights → Forge → Equipment catalog** and select **Try on** beneath the six armor slots. Choose any set and rarity, including gear you have yet to collect. Inspect the back or the original outfit, remove the sample helm, toggle the battle stance and drag to turn. All samples stay outside the inventory. In regular play the three slots work independently. A Windrider helm, Hoarfrost pauldrons and Bloodmoon chestplate can all appear on the same knight.

| Family | Sets | How to read the silhouette |
| --- | --- | --- |
| Bastion | Vanguard, Vitality, Siege | Crenellated brow, square vents and a triple-ribbed back |
| Stormwing | Windrider, Marksman, Tempest | Five swept feathers at each temple, wing tips on both shoulders and paired vanes along the spine |
| Frostspire | Glacier, Hoarfrost, Aegis | Steep blue steel crown, lancet vents and three pointed ribs |
| Sunburst | Executioner, Oracle, Purity | Rayed halo, gilded shoulders and a matching sun on the cloak |
| Eclipse | Bloodmoon, Revenant, Viper | Banded horns, fang-shaped vents and a crescent on the back |
| Pyre | Marauder, Inferno, Ravager | Shards of black iron, swept vents and a ribbed red-hot spine |

A helm replaces the whole original headpiece, even on Aldric, Corvin and Seraph. Turning off the sample helm returns their original helmet. Pauldrons gather the upper mantle under the cups. A chestplate adds a backplate over the cloth and recolors the fitted cuirass. The glove, leg and boot slots retain their fitted shapes with set colors and inlays. Rarity changes the trim. Existing set bonuses, equipment IDs, drop tables and saves are unchanged.

Each family shares one model file (0.88–1.09 MB) loaded when a character needs it. On a failed download, regular play uses the existing fitted helm, shoulders and coat. The Forge shows the character illustration with a retry button. All three pieces share the same palette encoding. [The Blender generator](../art/panoply.py) writes the metal index and shade to UV coordinates, then [the fitting code](../src/arena/plate.ts) assigns the set colors on a copy. Four pins pass through the folds of the cape in mantle space. The surface grain follows the armor through a strike and fades at distance.

Rebuild with `blender --background --factory-startup --python-exit-code 1 --python art/panoply.py`. Use `/scripts/armor.html` on the development server for save-free fittings. Compare the families in the same fight on `/scripts/courtyard.html?armor`. Check the side profile, both shoulders and where the backplate meets the cloak. Check the original view between changes. Run `npx vitest run tests/models.test.ts -t "Blender plate families"` for all 43 recruits, including attachment rays through the new pins and the underlying garment. The browser check `npx playwright test e2e/adventure.spec.ts -g "Armor fitting"` covers delayed and failed downloads, retry, switching sets, original gear and mixed equipment at phone and desktop sizes.

## The Goldsmith

Open **Knights → Forge → Goldsmith**. Target a design, or leave automatic targeting on to find the first missing piece. Once you have all six, automatic targeting cycles through the collection. Inspect each model in the Forge or use [the fitting room](http://localhost:5181/scripts/jewelry.html?rare) on the development server to try both hands and the pendant without touching a save.

| Design | Base stat | Shape |
| --- | --- | --- |
| Twin Adders | Speed | Two serpents around a green pear-cut stone |
| North Star | Crit chance | Silver compass points and a sapphire |
| Solstice | ATK | Amber sun on a bronze band |
| Veiled Moon | Crit damage | A suspended amethyst inside a crescent |
| Last Vigil | DEF | Silver wings on a downward sword |
| Laurel Heart | HP | A spray of green leaves around a beryl |

Every fourth Dragon or equipment dungeon victory awards an extra Rare piece. The counter spans all four fights within a profile or kingdom. First victories and replays count, including remote Kingdoms attacks. Every existing save starts this new counter at zero. Changing targets keeps the count. The fourth fight determines the stars. Normal Dragon gives three, Hard Dragon and Kingdoms give four. Dungeon depths 1–3 give two, 4–7 give three and 8–10 give four. An ordinary item, a named treasure and a Goldsmith piece can all drop together.

Two independent values come from different groups. Guard offers DEF or HP, Force offers ATK or Crit damage, Tempo offers Speed or Crit chance and Will offers Accuracy or Resistance. The base stat cannot repeat. Both cuts gain one point at +4, +8, +12 and +16. The exact ranges appear in the Forge and on loot. The pieces carry no Burn effects.

Use **Rework & dismantle** to select one cut. Spending 8 ore and 200 gold on that same property guarantees at least one point of improvement up to its limit. Switching properties rolls the new one within its displayed range. The second cut, enhancement, owner, ring position, item lock and loadouts stay intact. The UI disables conflicting choices before charging.

Rebuild the six casts with `blender --background --factory-startup --python-exit-code 1 --python art/goldsmith.py`, then run `node scripts/hoard.mjs http://localhost:5181 --rare` for fallback art. Each model downloads only when needed. The fitting room uses the same finger and collar sockets as the named pieces.

### Ring comparison

Run `node scripts/goldsmith-balance.mjs` to repeat 2,400 seeded three-wave battles at depth 10. Aldric and Rowan carry Coalheart and Thornwake. The four-weapon group adds Sunderspark and Vesper effects to Gareth and Elara with otherwise matched weapon stats. Each knight has six +12 armor pieces at level 30. Only Rowan changes rings. All tested rings have four stars and no enhancement. The perfect North Star uses ATK +9% and Speed +5%.

| Necropolis wins per 100 | Empty | Cinder Signet | Random North Star | Perfect North Star |
| --- | ---: | ---: | ---: | ---: |
| Two named weapons | 90 | 92 | 92 | 96 |
| Four named weapons | 91 | 94 | 93 | 94 |

With two named weapons the perfect ring averaged 170.5 actions across wins and losses, compared with 171.3 for Cinder Signet and 176.3 for an empty finger. The results show a competitive rare option in this setup. A few wins in 100 are too small a margin to rank the rings confidently.

## Dungeon pacing

In Classic, the last two depths have new counters. Cleanse the Queen’s Freeze before the affected knight loses a turn or shield them against Frostbite, which deals 4% or 6% of max HP at depths 9 and 10. The Titan’s meter shows hits toward interrupting Crucible. At depth 9, land 9 hits before Crucible, increasing to 11 in phase two. At depth 10 the thresholds are 10 and 12. The two halls now use enemy levels 54 and 60. The Necropolis keeps its guards and revival, with enemy levels 50 and 57. Kingdoms and the first eight depths keep their existing rules.

Try [the practice room](http://localhost:5181/scripts/hunts.html) on the development server. Compare four +8 pieces to six +12 pieces, switch party members and play manually or on auto. These samples have fixed equipment and no rewards or save writes.

### Finding a set

Run `node scripts/hunt-balance.mjs` from the repository root. The first test follows 2,000 independent Necropolis hunts at each depth. The table shows victories at the median and the 90th percentile. A useful drop here means Uncommon or better armor with ATK, Speed, Crit chance or Crit damage as its main stat, at or above the star threshold. The combination requires that armor in the Viper set, Thornwake and a targeted North Star, starting with empty counters.

| Depth | Stars | Useful armor | Combination from drops | With crafting available |
| --- | ---: | ---: | ---: | ---: |
| 1 | 1 | 5 / 16 | 19 / 64 | 12 / 12 |
| 5 | 2 | 4 / 13 | 16 / 52 | 6 / 6 |
| 10 | 4 | 3 / 8 | 10 / 36 | 8 / 8 |

**Plan Viper gauntlets** opens the matching armor recipe. Only **Craft** spends resources. This path assumes the player banks all dungeon ore and has saved 200 gold for Rare three-star gauntlets costing 12 ore, or 600 gold for Epic four-star ones costing 30 ore. It measures the time to meet those requirements, excluding any extra time needed to earn gold.

Over the first 20 victories of every hunt, all 120,000 ordinary rolls matched the baseline for slot, stars, rarity, weapon type, main stat and substats. The same seeds produced 5,785 ordinary weapons per 40,000 rolls at each depth (14.46%). Thornwake added 5,765, 5,720 and 7,601 bonus drops respectively.

### Battle comparison

The second test runs 5,700 full three-wave auto battles at depths 1, 5, 8, 9 and 10. The same party, equipment rolls and combat seeds were used before and after tuning. Each row gives wins out of 100 and mean actions by both teams across wins and losses, excluding counters. Aldric and Rowan use Coalheart and Thornwake. Gareth and Elara have matched weapon stats without signatures. All four are level 30 in the rows below, wearing four Rare five-star armor pieces at +8 with no jewelry or mastery.

| Depth | Hall | Previous wins | Current wins | Previous actions | Current actions |
| --- | --- | ---: | ---: | ---: | ---: |
| 9 | Cathedral | 100 | 97 | 103.7 | 120.7 |
| 9 | Necropolis | 87 | 87 | 144.0 | 144.0 |
| 9 | Ancient Forge | 100 | 95 | 100.8 | 118.5 |
| 10 | Cathedral | 77 | 58 | 144.2 | 137.9 |
| 10 | Necropolis | 1 | 31 | 155.5 | 162.2 |
| 10 | Ancient Forge | 71 | 48 | 142.3 | 134.2 |

The same two-weapon group wearing six +12 pieces won all 100 final fights in each hall. Removing both weapon signatures from the four-piece group yielded only 2, 5 and 6 wins at depth 10. These are measurements of the starter party and its gear choices. Manual play, different recruits and other builds can change the outcome.

## Prefixes and suffixes

Open **Knights → Gear → Forge**. Pick a set, a weapon or armour piece and its quality, then choose **Preview a roll · Free**. It costs nothing and adds nothing to your bag. Crafting rolls a fresh item.

New ordinary equipment from Rare onward can have three prefixes and three suffixes. Each line shows the tier, final bonus and base roll with its range. Each stat appears once, including the main stat. An inscription adds a separate power.

| Quality | Three affixes | Four | Five | Six |
| --- | ---: | ---: | ---: | ---: |
| Rare | 50% | 30% | 15% | 5% |
| Epic | — | 50% | 35% | 15% |
| Legendary | — | — | 65% | 35% |
| Mythical | — | — | — | 100% |

T5 rolls 1–2. Each step toward T1 raises both ends of the range by one. Five and six stars unlock T1 rolls of 5–6. Four stars allow T2, three stars T3, two stars T4 and one star T5. At +4, +8, +12 and +16, one random affix gains a point. Older gear, named treasures, heirlooms and crafted jewelry keep their original rules.

### Reworking a piece

Open **Rework & dismantle**, select the item to keep and choose one affix.

- **Reroll** spends 4 ore and 100 gold to change the stat. You keep the tier, value and upgrades.
- **Transfer** copies a compatible prefix or suffix from a spare. Review the final value and confirm the destruction of the entire spare. This yields no ore. Locked, equipped and saved loadout items cannot be donors. A locked item also cannot receive a transfer.
- Only the base roll travels. For example, a +6 Resistance base roll with two upgrades replaces a prefix with one upgrade for a final +7 Resistance. This works even if the receiving piece is already equipped.

## The royal forge

Choose **Try forging** on the title screen, or open [the local practice forge](http://localhost:5180/#forge). Aldric models a borrowed Bloodmoon set. Select his helm, pauldrons, chestplate or sword and inspect the finish from any angle in 3D. A sacrifice removes that piece from his preview. **Reset gear** restores four fresh Legendaries and the practice purse. Leaving discards the entire set.

For keeps, open **Knights → Gear → Forge → Rework & dismantle**. Select a piece with tiered affixes, then choose **Polish, fuse & corrupt**. Old equipment, named treasures, heirlooms and jewellery keep their existing rules.

### Ancient finds

An ordinary Rare or better gear roll has an 8% chance of being Ancient from a normal Adventure dragon or the first seven equipment dungeon depths. The chance is 12% from hard dragons, equipment depths eight to ten and Kingdoms dragon lairs and gear dungeons, including remote replays. These are conditional odds after rarity is rolled. Bonus treasures and jewellery have their own rolls.

The Ancient bonus stacks with affixes and stays with the base even if an affix is transferred.

| Item | Ancient base | Bonus |
| --- | --- | --- |
| Helm | Crown of the Watch | +8 Resistance |
| Pauldrons | Rampart Mantle | +5% DEF |
| Chestplate | Heartwood Cuirass | +6% HP |
| Gauntlets | Duelist’s Grasp | +3% Crit chance |
| Greaves | Marchwarden Plate | +8 Accuracy |
| Boots | Windstep Treads | +4% Speed |
| Sword | Dawnsteel | +5% ATK |
| Bow | Nightstring | +4% Crit chance |
| Axe | Kingsplitter | +9% Crit damage |
| Shield | Winter Bastion | +6% DEF |
| Cleric staff | Saint’s Crook | +7% HP |

### Finishing an item

1. **Polish** costs 3 ore and 100 gold per step. It raises quality by 5% up to 20%. Quality multiplies the main stat including later enhancements. You can polish equipped gear.
2. **Fusion** costs 20 ore and 800 gold. Select two ordinary Legendaries with tiered affixes. The first becomes Ancient, retaining its identity, set, stars, levels, quality, rolls and inscription. Confirming destroys the second piece and all its bonuses. The donor can come from another set or slot.
3. **Corruption** costs 10 ore and 300 gold. Review the numbers, choose a rite and confirm. Every outcome permanently seals the item, including its enhancement level, inscription and affixes. Finish other upgrades first. You can still equip, lock, sell or dismantle it under normal rules.

Locked gear cannot be polished. Equipped items, locked items and saved loadouts are protected from both fusion and corruption. Combat capture still transfers the actual piece with its finish.

| Outcome | Chance | Flame | Iron | Gale |
| --- | ---: | --- | --- | --- |
| Exalted | 15% | +12% ATK | +14% DEF | +8% Speed |
| Blessed | 45% | +6% ATK | +7% DEF | +4% Speed |
| Sealed | 25% | No change | No change | No change |
| Fractured | 15% | −25% main stat | −25% main stat | −25% main stat |

The preview uses the same calculation as combat, rounding the final main stat to one decimal place. A fracture leaves other bonuses intact. Practice and real equipment share the same odds.

## Linked runes

Open **Knights → Gear → Forge → Runes**. Pick a recipe and choose two different equipment slots. Each new mark costs **3 ore and 90 gold**. A complete pair on one knight activates the effect. A second copy of the same pair on that knight adds nothing. Different recipes work together.

| Recipe | Kingdoms | Adventure | Effect |
| --- | --- | --- | --- |
| Windrunner | Open a map chest | Win a campaign battle | Start with Speed up for two turns. |
| Thorncoil | Defeat a ruins or underground guard | Win campaign stage 5 or later | Poison the first enemy who survives a direct hit each round for two turns. |
| Dragonfire | Win at a dragon lair | Win a Dragon hunt | Add a Burn stack to the first enemy who survives a direct hit each round. |
| Winterhold | Frozen Cathedral | Frozen Cathedral | Start with a three-turn Shield worth 18% of maximum HP. |
| Second Spring | Necropolis | Necropolis | Once per battle, survive damage below half HP to gain Regeneration and Resistance up for three turns. |
| Shatterbrand | Ancient Forge | Ancient Forge | Deal 15% more strike damage to a shielded, burning or poisoned enemy. |

Replaying a hunt can teach its recipe. After Thorncoil, ruins and underground guards can teach missing dungeon recipes even in a kingdom without that hall.

Ordinary armour and weapons accept one mark each. Jewellery and named treasures use their own powers. The Forge reuses matching marks for free. **Manage marks** lets you move a mark to a blank piece for free, or erase a known recipe’s mark without a refund. Unlock a locked item first. Corruption seals marks permanently. Selling or sacrificing a piece takes its mark with it.

Rival rulers can carve one pair at a time from recipes they have found. They pay the same costs and keep ore and gold in reserve. Marks travel with captured equipment. You can wear a captured pair before learning its recipe. Check the equipment preview for links that would activate or break, and **Battle effects** for active pairs.

In the [practice forge](http://localhost:5180/#runes), carve Dragonfire and Winterhold on Aldric’s four borrowed pieces. Choose **Test against Ashwing** to try both powers. Practice gives no rewards and leaves campaign saves untouched.

### Guaranteed treasure previews

In Kingdoms the first win at a dragon lair or equipment dungeon and the last win on its guarantee counter have a known target. When the party enters the boss wave, the browser can request the selected model at low priority while loading the inspection code and lighting. Performance mode skips the enhanced lighting module. The artwork, animation and sound stay on the results screen. The preview never advances the counter, chooses a random reward, adds inventory or changes a save. Losing the fight can leave an unused model in the browser cache.

Use `tests/relics.test.ts` to check all four tracks across save restoration. The Grand hunt in `e2e/vaultCampaign.spec.ts` checks that the boss wave requests the correct model once and the reveal uses that same download. In a separate local Edge test, delaying the Cinder Signet response by 6.2 seconds still left 7.3 seconds before the victory dialog appeared. The 3D reveal reached its ready state 2.6 seconds after victory. This was a scripted WebGL 2 fight with the service worker disabled. Network speed, browser preload support and the duration of a fight can all affect the result.

## Finding upgrades in a long campaign

Open **Knights → Gear** and choose a knight. Search by gear name, wearer, rarity, type, set, stat, affix, inscription, rune or power. Combine words such as `ancient speed` or `burn explode`. The item list uses the order in your save until you change it. Select a page by its item range or use the arrows. Clicking a worn slot on the model takes you to the page containing that item.

To outfit a knight without taking gear from another, select **Unequipped**. Choose **ATK gain** or another stat and check **Only upgrades**. The sort considers compatible weapons and uses the change to that knight's displayed attributes, including broken and completed set pairs, mastery, Ancient bases and corruption. The detail panel shows the other gains and losses. A gain in one stat can cost health or break an important power. Combat-only effects, party auras and conditional skills have no numerical weight in the sort. Check the power text and rune warnings before equipping.

Rings use their normal equip destination. Select **Ring I** or **Ring II** to compare every candidate against the same ring. Changing the destination in the detail panel keeps that item selected and shows the new tradeoffs. Reset clears the search and returns to inventory order. Neither browsing nor sorting modifies the saved inventory.

### Choosing a Forge item

In Rework, affix transfer, fusion and rune menus, lists longer than 40 choices use a searchable picker. Smaller menus keep the native selector. Check the visible stars, main stat, substats and rune before selecting an item. Use an exact number such as `#1` to distinguish otherwise identical pieces. Numbers refer to the current inventory order and can change after items leave your bag.

The picker only lists candidates that the recipe already allows. Browsing and closing it leave the previous choice in place. Selecting a different donor returns you to the preview and clears a pending confirmation. Fusion and affix transfer still destroy a piece when confirmed.

### Briarwatch replay

Replayed the Classic chapter II Hobgoblin versus Goblin hunt opening with roll seed 11471 past the usual 90-turn limit. The rival won on day 96 with the same 1,014 western items as the earlier trial. The browser test used the resulting western save in an isolated Company screen on the local Vite server. In that position Nix had 102 unequipped candidates that raised ATK. The first Twin Adders gave 31 ATK and one Speed, at a cost of 107 HP, two points of crit chance and seven points of crit damage. Resistance increased by seven.

| 1366 × 820, Edge, portrait view | Previous grid | Paged grid |
| --- | ---: | ---: |
| Gear buttons on first opening | 1,014 | 20 |
| Descendant elements inside the grid | 5,422 | 100 |
| First opening in each settled run | 167, 167 ms | 50, 50 ms |
| Median of ten subsequent openings | 83 ms | 33 ms |

Two fresh browser launches per version alternated the order of the versions. Waited 1.8 s after the tabs mounted and timed a programmatic click to the second animation frame. Each launch measured six openings. These numbers include frame scheduling and exclude initial portrait loading, saving, 3D fitting and combat. An earlier immediate-open sample overlapped startup and gave 654 ms with the old grid. In that unsynchronised setup the new grid could still stall for 578 ms on its first selection. Check cold entry and slower devices separately.

`tests/stash.test.ts` compares the eight displayed gains with actual swaps. `e2e/stash.spec.ts` exercises the last page, a deliberately buried Speed upgrade, both ring destinations, changing filters, persistence and page recovery in a generated 1,014-item inventory.
