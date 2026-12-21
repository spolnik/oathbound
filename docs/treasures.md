# Treasures of the Six Kingdoms

## What a good find feels like

You see a forked sword guard in the loot before you read the name. The blade catches fire when it consumes a Burn. A ring you found days earlier suddenly makes sense on your swordsman. You can also keep that ring on your archer to feed the swordsman more often. Each piece should give you a reason to inspect another knight's kit.

## First playable collection · Ashwing's hoard

Open Knights → Gear → Forge → Ashwing’s hoard to turn each piece, check its roll range or choose it as your next bonus. Clearing the target restores automatic selection. The game looks for the first missing item in order of Signet, Coalheart and Reliquary. Once you own all three, it defaults to the Signet.

| Treasure | Signature roll | How to use it |
| --- | --- | --- |
| Cinder Signet · Rare ring | 65–100% chance to attempt Burn on your first critical hit each turn. Accuracy and Resistance then apply. | Put it on the swordsman to ignite and spend Burn on the same hit. Give it to a teammate to inflict two stacks on a fresh target while a different living knight wields Coalheart. The extra stack survives an intervening enemy turn. Only the strongest Signet on each wearer triggers. |
| Coalheart · Epic sword | Shield worth 8–12% of the wearer's maximum HP, lasting until the end of their next turn. | The first direct hit on a surviving burning target each turn consumes a stack. The shield preserves a stronger existing guard. Any ally can provide the Burn. |
| Reliquary of Ash · Rare amulet | Heal 6–10% of the target’s maximum HP once per side per round when Coalheart spends Burn. | The strongest living wearer heals the living ally with the lowest HP percentage. Natural expiration, counters and reflected damage cannot trigger the chain. |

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

## Rebuild the models

The meshes are original procedural geometry in [art/hoard.py](../art/hoard.py). Run `blender --background --factory-startup --python-exit-code 1 --python art/hoard.py` from the project root. Each output in `public/hoard` has its own materials. The sword grip stays centered at the origin with the point along positive Y in game space. The ring and pendant use inspection scale. [The fitting code](../src/arena/jewelry.ts) scales the band to the third finger path in `gauntlet`, follows the baked forearm and race transforms, and extends the pendant’s chain with instanced links. Keep the 0.704 inner radius and positive Z facing direction if remodeling the Signet. Run `npx vitest run tests/models.test.ts -t "both Signets|all ten gear slots"` after changing glove or collar geometry.

Run `node scripts/hoard.mjs <dev-server-url>` with the local Vite origin. This renders transparent WebP stills using the same materials, lighting and framing as the Forge. Check the three views in `.cache/hoard-*.jpg` for gaps in the links, detached prongs and clipped tips. Run `npx playwright test e2e/adventure.spec.ts -g "Inspect Ashwing"` to check desktop, mobile, controls and fallback on a failed model response.

## Growing the collection

- Give the other gear bosses their own materials, silhouettes and rules. Explore venom with poison transfer on a killing blow, frost with a ward that spends a Freeze, and a cleric's vow that trades self-healing for protection. Cover swords, shields, bows, axes and cleric staves. Keep mage equipment enemy-only until a recruit can wield it.
- Carry the silhouettes through armor families. Build actual helms, layered shoulders and readable backplates. Compare silhouettes from both sides of the battlefield before accepting a new family.
- Let a rare ring with two exceptional rolls compete with a named ring. Separate base shape, rolled properties and signature effect. Show legal roll ranges, conflicts and the cost of changing one property while keeping the rest. Explain each source in the Forge and let players target one missing base without sacrificing the other loot.
- Run seeded drop simulations for early, middle and late routes. Record median and slowest-decile time to first useful item and to a chosen combination. Compare old and new weapon odds, victory rates and turn counts. Tune after seeing the results. Keep every profile local and avoid loading the full collection on startup.
