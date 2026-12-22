# Regional capitals

The map, 3D castle and illustrated castle all read the same nine building levels, keep tier and current project. Completing Ramparts adds the outer gate. The original painted stronghold remains available if a map sheet fails to load. The castle can still render procedural buildings if its optional relief model fails.

The landscape follows the chapter. The player's house determines the architecture. A human ruler abroad uses Ironhold architecture, with local variants in Blackwood and the Frozen Pass.

| Style | Features to look for |
| --- | --- |
| Ironhold | Windmills, blue spires and a limestone curtain wall |
| Briarwatch | Hanging bells, verdigris spires and timber galleries |
| Frosthaven | Beacon fires, snow shelves and a covered battlement |
| Starfall | Crescents, flared roofs, gold arches and suspended crystals |
| Copperhall | Furnace stacks, copper cupolas, cogs and iron cladding |
| Emberfen | Tusked towers, braziers and a spiked palisade |
| Nightfall | Violet lancets, bone sentinels and thorn spires |
| Aether | Floating crystals, armillary rings and ice-blue finials |
| Redmarch | Crimson battlements, drum platforms, lance crests and gold-tipped towers |

## Review

Use port 5181 for development. The [atlas](http://localhost:5181/scripts/atlas-review.html) and [castle workshop](http://localhost:5181/scripts/capital-review.html) create temporary worlds. Neither opens a campaign save.

1. In the atlas, choose a campaign and hide markers. Compare tiers I, II and III. Look for an empty courtyard, an academy scaffold, then the full city including Ramparts. Check that the gate meets the road at each zoom.
2. In the castle workshop, switch between the nine styles, inspect a tower from behind, then select an unfinished district and preview it. Check previews and progress at a phone width as well.
3. Run `node scripts/check-wards.mjs` to capture all 18 campaign map stages, nine 3D castles and nine illustrated views in `.cache/ward-*.jpg`. Run `node scripts/check-atlas.mjs` for the map overlay budget and pan measurements.
4. The automated checks use a desktop browser. Test recognition with the labels hidden and check actual frame delivery and memory on a physical phone before signing off the visual target.

## Rebuild

Use the Blender command in [the art guide](art.md). Append `-- copperhall` after `art/ironhold.py` to build Copperhall, or substitute one of the other lowercase style names. Blender writes an editable scene into `.cache` and a GLB into `public/atlas`. Each GLB contains three keep additions and nine district meshes.

With Vite running on 5181, run `node scripts/bake-wards.mjs` from the repository root. For a single city, pass its index from `src/kingdom/wardStyle.ts`, for example `node scripts/bake-wards.mjs 4` for Copperhall. Ironhold retains its original build command. Regenerate all sheets whenever the camera, plot origins or shared architecture change.

The browser bake uses a fixed camera for all 33 building and scaffold tiles. Commit each layout JSON alongside its WebP and model. Ground sheets are shared across rulers in a chapter. Only the current campaign's decoded sheets stay in the shared cache.
