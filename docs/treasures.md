# Treasures of the Six Kingdoms

## What a good find feels like

You see a forked sword guard in the loot before you read the name. The blade catches fire when it consumes a Burn. A ring you found days earlier suddenly makes sense on your swordsman. You can also keep that ring on your archer to feed the swordsman more often. Each piece should give you a reason to inspect another knight's kit.

## First playable collection · Ashwing's hoard

The Forge preview is live under Knights → Gear → Forge → Ashwing’s hoard. The models can be inspected from either side. Drops and combat are still in development. These are proposed effects to test in battle. A knight should get value from a single piece. A different knight can supply the Burn. The ring and pendant can go on any class.

| Piece | Appearance at thumbnail size | Combat decision |
| --- | --- | --- |
| Coalheart · sword | Split black guard, bronze talons around a hot garnet, a narrow line of fire between steel edges | On the first direct hit of the wearer's turn against a burning foe, consume one Burn for a short shield. Trade future damage for survival. |
| Cinder Signet · ring | Broad fluted gold band, a cushion-cut ember between two black horns | The first critical strike each turn attempts to add a Burn. Accuracy and resistance apply. Try it on a fast archer or a sword wielder. |
| Reliquary of Ash · amulet | A long teardrop of fire in an open, pointed cage with a hanging black shard | When an ally spends Burn, heal the most wounded ally once per round. Natural expiration does not count. A healer can wear it while the swordsman spends stacks. |

1. **Inspect the pieces.** The three models have cut stones, cast metal, emblematic horns and bronze filigree. Drag to turn them, or use the arrow buttons, magnifier and reset. The Forge shows the matching still until the first frame and keeps it available if the model fails. Confirm monochrome legibility and check the final icons in the inventory when these pieces enter the loot pool.
2. **Find and wear them.** Give the first eligible dragon victory a discovery reward. Publish repeat odds and a targeted route to the missing piece. Offer two interchangeable ring positions and one pendant. Show both possible replacements before committing a ring swap. Preserve slot numbers 0–6, weapon restrictions, loadout IDs, exports and prior saves. Keep the existing seven-way equipment roll intact. Roll bonus jewelry independently. Keep the jewel stat budget separate from armor pairs, Royal steel and Everflame. Check Knights, the Forge, post-battle equip, favorites, dismantling, rerolls, transfers and rival loot.
3. **Prove the combination.** Resolve critical hit, resistance, spend, shield and heal in that order. Cap each trigger, explain duplicate rules and log the source beside the affected knight. Exclude reflected damage, damage over time and the triggered heal from new chains. Test multiple targets, simultaneous deaths, counters, immunity, changed speed, waves, reloading and a second copy of the ring. Compare three builds on identical seeds, with and without another source of Burn.
4. **Make the drop memorable.** Let players hear and recognize a rare item, turn it over, see rolled values against their ranges, compare lost set effects, lock it or equip it before returning to the map. Show the real weapon in hand in Gallery, Knights and combat, preserving the original-gear toggle. Check hand fit and clearance at rest, in stance and through an attack for every compatible body. Check silent mode, reduced motion and keyboard input.

## Rebuild the models

The meshes are original procedural geometry in [art/hoard.py](../art/hoard.py). Run `blender --background --factory-startup --python-exit-code 1 --python art/hoard.py` from the project root. Each output in `public/hoard` has its own materials. The sword grip stays centered at the origin with the point along positive Y in game space. The ring and pendant use inspection scale and need resizing for wear.

Run `node scripts/hoard.mjs <dev-server-url>` with the local Vite origin. This renders transparent WebP stills using the same materials, lighting and framing as the Forge. Check the three views in `.cache/hoard-*.jpg` for gaps in the links, detached prongs and clipped tips. Run `npx playwright test e2e/adventure.spec.ts -g "Inspect Ashwing"` to check desktop, mobile, controls and fallback on a failed model response.

## Growing the collection

- Give the other gear bosses their own materials, silhouettes and rules. Explore venom with poison transfer on a killing blow, frost with a ward that spends a Freeze, and a cleric's vow that trades self-healing for protection. Cover swords, shields, bows, axes and cleric staves. Keep mage equipment enemy-only until a recruit can wield it.
- Carry the silhouettes through armor families. Build actual helms, layered shoulders and readable backplates. Compare silhouettes from both sides of the battlefield before accepting a new family.
- Let a rare ring with two exceptional rolls compete with a named ring. Separate base shape, rolled properties and signature effect. Show legal roll ranges, conflicts and the cost of changing one property while keeping the rest. Explain each source in the Forge and let players target one missing base without sacrificing the other loot.
- Run seeded drop simulations for early, middle and late routes. Record median and slowest-decile time to first useful item and to a chosen combination. Compare old and new weapon odds, victory rates and turn counts. Tune after seeing the results. Keep every profile local and avoid loading the full collection on startup.
