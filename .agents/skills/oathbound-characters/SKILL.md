---
name: oathbound-characters
description: Create, revise or review an original Oathbound knight, enemy or boss. Use for character artwork, likeness and hair, Blender exports, Gallery presentations, skill kits, recruitment, saves, encounters, and 360-degree model assessment.
---

# Oathbound character workshop

Work from the Oathbound repo root. Read AGENTS.md, docs/art.md and the current ROADMAP.md. Use Flamus (17) as a recruit example and Malrec (18) as an enemy healer example.

## Keep the identity consistent

1. Decide allegiance, rarity, role, readable silhouette, weapon, colors, expression and signature ability. Record which details must survive at party-icon scale.
2. Use original artwork. Match public/knights.webp and the company sheets. For new paired sheets, use the prompts in docs/art.md. Keep a separate square portrait source with clearly visible eyes and a full-length painting with normal adult proportions, substantial shoulders, feet, weapon tips and headgear in frame. Compare proportions at equal height. Repaint a cramped composition instead of stretching it.
3. Put the final assets under public/. Record the exact prompts and source references in docs/art.md. Define full, banner and portrait crops in src/art.ts. Verify the same art in Gallery, Party, Armory, Tower, combat, and summons when applicable. Update the reference crops in scripts/turntable.html.

## Protect saves and combat

- Append an ID to names, roles, ranks and house in src/game.ts. Preserve existing positions including enemy IDs 12–16 and 18. Only add recruits to heroes. Use isHero for allegiance. Rarity and numeric ranges cannot tell you who may be summoned.
- For recruits, preserve historical XP array sizes (12 and 18) in src/backup.ts when growing xpSlots. Zero-fill xp and optional xpTenths on expansion and give missing optional fields defaults. Round-trip a pre-change backup and a save with the new character in the party and wearing gear.
- Implement kits in src/abilities.ts. Use an unlimited basic plus two cooldown skills, with a third cooldown skill for Legendary and Mythical units. Add a unique final status skill in src/signatures.ts. Reuse describe for UI. Handle new effects in src/combat.ts with manual and Auto targeting, attribution, expiry, damage/healing totals and deterministic tests. Keep simulation independent of graphics. Verify on both sides, including mirror matches.
- Add a phrase for each cooldown in book order to src/motifs.ts. Check the effect and gesture on the rig and in a six-enemy fight. Append a performance to src/arena/motion.ts and two original spoken lines with a distinct blend in art/voices.json. Follow docs/combat.md to render only the new ID. Preview both takes in the Gallery and check the attack in battle at 1×. Check silence of voices at 2× and 4×. Preserve the two-handed grips and verify the character returns to rest.
- Add a history and encounter or recruitment details in src/Gallery.tsx. Wire campaign enemies in src/game.ts and Tower challengers in src/modes.ts. For a new rarity, reconcile actual probabilities, pity resets, duplicate XP, skill icons, CSS, src/Collection.tsx and src/arena/ritual.ts. Check a ten-pull crossing the guarantee. Enemy-only units must never enter a save roster.

## Build the Blender model

Edit the generators. Changes made only in a packed scene disappear on rebuild. Keep a separate copy of manual work before replacing a scene.

- For humanoids update names, guides, drapery, material swatches, weapon group and rig pose in art/knights.py. Its design coordinates use X right, Y down, Z forward, scaled by 0.00265 m. Preserve the 15 rigJoint names and parent relationships, head pivot at Y 164 and both Grip nodes. Check the sole plane, crest height, elbow bend, hand grip, cloak and rear silhouette.
- Reuse art/human_head.py for exposed faces, including under hoods. Add an individual SHAPES entry. Measure likeness and landmarks in portrait pixels using eye centers, nasal tip, nostrils, lip line, chin and temple. Fit flesh, hair and beard swatches. Keep a continuous surface through cheeks, chin, throat and nape. Adjust the nose geometry and the complexion bake together. Avoid projecting a second ear, bright rim light or hood onto skin. Add a pigment to surfaces.iris for each new face. Check that both corneas sit on the front hemisphere at eye level. Fit loose locks after the cap. Test both profiles before changing neck length.
- For concealed heads model the actual visor opening, lining and rear plates. Seraph’s helmet fragments also form the summon relic. Ashwing (16) uses art/ashwing.py in Y-up metres, with a jaw on GripL. Preserve this hierarchy. For Ashwing inspect the throat at full attack and rest. Both the tongue and roof of the mouth use DrakeEmbers. Check for light leaking through the muzzle, detached teeth, gaps near the thumb hooks and scales below the ground plane.
- Match texture paths and material names in src/arena/company.ts. Check the fallback colors and weapon in src/arena/knight.ts. Verify glow and grip attachment, idle, attack, hit, defeat and summon landings in the game.

Run the appropriate generator from PowerShell. Use the installed Blender executable if its location differs.

```powershell
$blender = 'C:/Program Files/Blender Foundation/Blender 5.3/blender.exe'
& $blender --background --factory-startup --python-exit-code 1 --python art/knights.py
# For the dragon only
& $blender --background --factory-startup --python-exit-code 1 --python art/ashwing.py
```

For the two drakes, keep the sockets, ten vertebrae and fourteen wing rays in `art/flight_rig.py`. Use `-- --rig-only` for Ashwing to leave the paintings alone and `-- --wyvern` for Vesperwing. Check [flight animation](../../../docs/visual-quality.md#drake-flight) before changing rest axes, weights, shared skeletons or membrane names. Retain the distinct WyrmWing and VenomWing textures.

After regenerating IDs 0 through 28, 38, 49 through 51, 54, 56, 58 or 64, pass just the regenerated IDs to both packing scripts before the turntable. For the Raider, run `node scripts/board-models.mjs --write 13` then `node scripts/board-textures.mjs --write 13`. This packs the full model with a board triangle list. Keep the KTX2 textures and PNG fallbacks with the GLB. Register new humanoid action sets in `BODY_ACTIONS` in `art/knights.py`. For all elves, Thorek, Vorn, Bog Skulker and Vorga, run Blender with `art/realms.py` once per ID to save an individual editable scene. For bows, check the [company archers](../../../docs/visual-quality.md#company-archers) at draw, release, string clearance and landing with both natural and fitted weapons. For [elven archers](../../../docs/visual-quality.md#elven-archers) check the cheek anchor, both soles and the raised cloak ornaments. Rehearse all four shots at `/scripts/courtyard.html?elves`. For the [elven court](../../../docs/visual-quality.md#elven-court), check the blade at contact, forearm and pommel through the entire cut, staff crystal position and mantle ornaments. Rehearse on `/scripts/courtyard.html?court=elm` and `/scripts/courtyard.html?court=sun`. See [Cinderclan guards](../../../docs/model-review.md#cinderclan-guards) for scarf, string and grip checks. See [Rowan’s textures](../../../docs/model-review.md#rowans-compressed-textures) and [Ashwing’s overhead models](../../../docs/model-review.md#ashwings-overhead-models) for checks at both camera scales.

All 68 IDs get Meshopt and overhead geometry in local play and in the production build. The delivered versions are derived files. Keep the original Blender and texture passes above. After a rebuild run `node scripts/check-knight-delivery.mjs` and the [built-file model tests](../../../docs/visual-quality.md#checking-a-release). Inspect material names on new units. The close camera needs the untouched face layout, and Seraph's helmet needs to match the summon relic. Confirm an actual reduction on the overhead camera before adding any new material to the simplification list.

The generators write public/knights/{id}.glb and packed scenes into .cache. The humanoid generator also writes public/helm.glb. Inspect logs and actual files before accepting a rebuild.

## Verify the exported game assets

Run npm run dev on http://localhost:5180. With local Edge available run `npm run turntable -- 17 18` for selected IDs or `npm run turntable` for everyone. The script uses the development Gallery loader and fails if a simplified fallback replaces a Blender model.

For new hair, pelt or chased metal, follow art/surfaces.py and the material rules in docs/art.md. Fit the four armor cross-sections to the full painting in art/armour.py. Check the emblem, waist plates, belt and armpits in profile. Set a Cuirass palette and motif, Spaulder or Chainmail, a Gorget and Harness. Draw a personal emblem in surfaces.standard for the 512 x 768 Brocade texture. Fit the yoke around the shoulder plates and check the gauntlet against its weapon while striking. Two-handed axes need both grip pivots on the shaft and 53 portrait units apart. Use the [two-handed axe checks](../../../docs/model-review.md#two-handed-axes) on both AxeChop and GreatCleave. Keep the cutting edge down at contact and the blade above the ground during the follow-through. For two pinned shoulder folds use pinned_mantle in art/knights.py. For archers check all three vanes on the arrows and their clearance behind the head. Inspect the joins between collar, cape and shoulders from above and behind. Check that the hair and fur masks survive GLB export. Before changing existing models, save the current full set of sheets with `npm run review -- --snapshot` if you want to replace the previous comparison. After rebuilding, rerun the turntable, update docs/model-review.md in game ID order and use `npm run review -- --offline` to refresh both the local and portable review pages.

For an exposed face, check the expression at eye level against the painted camera angle. Set the portrait elevation by ID in src/arena/viewer.ts and check the shoulders from a low angle. Tilt the Gallery camera with vertical drag or the arrow keys. Reset view restores the painted angle. Keep the UV spacing symmetrical and denser around the nose. Anchor stubble to the finished cheek with jaw_hair. Use EXPRESSIONS in art/human_head.py to tune the inner brows and corners of the mouth. Keep the nose, eye sockets and head pivot fixed. Check that the vertical loops stay ordered in tests/models.test.ts.

For covered heads, check the visor lining, eye slit, inner cowl, coif and rear seams at eye level. Use the helmet, hood and pelt notes in docs/art.md. Keep the vent probes in tests/models.test.ts aligned with the actual apertures and verify the recesses on the exported GLBs. Inspect fur at the crest of both shoulders and behind the neck.

Open the actual .cache/turntable/{id}-*.jpg sheets. Check body and head against art every 45°, between for intermediate angles, level for both profiles and the nape, and close for facial landmarks. Portrait views hide held weapons. Check weapon clearance in the full model. Look for intersections, mirrored visors, UV discontinuities, missing geometry and silhouette changes. Fix the source and repeat. For a scored review, rate full model and head separately out of ten, weight them 60/40, and document visible remaining weaknesses in docs/model-review.md.

After visual review, copy only the relevant packed scene from .cache to art (Company.blend or Ashwing.blend). Extend tests/models.test.ts for new faces and add gameplay and browser coverage. Run npm test, npm run build, npm run balance for encounter changes, and npx playwright test. Check desktop, narrow touch layout, reduced motion and fallback. Use isolated browser profiles for seeded tests. Open the working Gallery on the normal localhost origin for the player. Update ROADMAP.md with verified work and commit references. Keep .cache out of Git.

## Adding fighters to the three castles

- Follow [the realm artwork notes](../../../docs/art.md#the-three-castles) and [sheet prompts](../../../docs/realm-art.md). Use Vaelis (27), Brynja (37), Veska (47) and King Mardok (59) as examples. Append to src/realms.json in ID order, preserving all earlier IDs. Use the race names Elf, Dwarf, Goblin or Hobgoblin. Use `"stance": "seraph"` for Seraph's armor cut and stance. Set the hero flag explicitly and supply an ultimate for Legendary or Mythical units.
- Use the face sheet grid in art/realms.py. The landmarks measure face center X, eye Y, half the pupil spacing, nose Y, lip Y and chin Y in a 240-unit cell (320 on sheet 3). Set chest and belt guides in CROP within a 160 by 320 cell, with SHIELDS and GEMS overrides where needed. Keep the plate and portrait sheets aligned with src/art.ts and scripts/turntable.html.
- Build with art/realms.py. Test short characters in mixed parties and compare their eye height with proportions() in src/game.ts. When adding a new highest recruit ID, extend expandSave and backup validation to accept the old XP length without changing earlier unlocks. Extend tower and chapter lineups and check the new unit can be encountered. Royal enemies must stay out of summons.

## Adding Tower enemies

- Use the stable IDs in src/game.ts and keep enemy-only entries out of heroes. The four Mages are a separate Gallery faction. Vesperwing belongs to Monsters. The original human houses keep their existing IDs. Update the faction selector and empty rarity behavior in src/Gallery.tsx.
- Follow the Tower section of docs/art.md for the two Blender generators and the mask projection. Inspect both profiles and the back of each helmet. Check the stance toggle, the staff tip and the full wingspan.
- Define the kit, signature, motion, audio, artwork and role badge as for any other combatant. If adding a control effect, check cleanse, resistance, cooldowns, counters, manual targeting, Auto and both HUDs. Preserve damage attribution across multiple identical enemies. Check reward and formation coverage in tests/elementals.test.ts and e2e/hard.spec.ts.
- When altering the casting pose, keep the curled fingers clear of the palm orb and export both centers with `Mage.focus` in art/elementals.py. See the elemental weapon notes in docs/art.md. Verify the effect in Gallery, manual targeting, Auto and pause. Check gloves against their grip pivots in Battle stance as well as rest. A glove misplaced inside the chest can look like an empty sleeve until the arm rotates.
- For a new faction, keep existing identifiers, add its entry to src/factions.ts and match the order of the crest sheet in src/Gallery.tsx. Check the chapter, both index scopes, rarity combinations, name search and the owned Knights filter on a phone and desktop.

## Passive abilities, equipment and dungeon encounters

- Append one named passive per character in `src/talents.ts`. Check its trigger, effect, duration and recipient on both sides. Test custom effects with simultaneous deaths, counters and revivals. Read the resulting passive in the Gallery and the battle Effects panel. Leader auras use combat roles and party bonds use Gallery faction IDs.
- The three dungeon sovereigns (65–67) are enemies in the Monsters chapter. The next permanent ID is 68. Scope new artwork and boss logic carefully. Keep the sovereign roster, Mage roster and focusElement mapping in src/game.ts distinct. See the [dungeon art notes](../../../docs/art.md#dungeon-sovereigns) for the Blender command and sheet layout.
- For a shield bearer, add the unit ID to `SHIELD_FORMS` in `art/knights.py`. Fit the rim and grip to the hand, then set the heraldry crop independently. Check the raised guard at impact and extend the profile test. See the [shield and maul notes](../../../docs/model-review.md#graphics-4-shields-and-the-furnace-maul).
- Use the actual unit ID in `art/weapons.py` for each blade, bow and staff profile. See [personal weapons](../../../docs/model-review.md#graphics-4-personal-weapons). Check the shape from the front and back, the bowstring and both hands in stance. Preserve the existing grip axes at contact.
- For [one-handed axes](../../../docs/model-review.md#single-handed-axes), fit the closed glove and haft in the same coordinate system. Inspect both hands up close at rest, in guard and at impact from the front and sides. Check the palm, thumb, four fingers and the gap between the pommel and wrist.
- Fit new weapons to the proper grip and verify the direction of the striking edge at contact. Use the axe and left-handed maul tests as examples. Test equipped and bare versions on separate instances of the same model. Keep the saved armor slot order and weapon slot 6. The fittings in `src/arena/equipment.ts` rely on the exported joint and material names.
- Check [armor families](../../../docs/treasures.md#six-armor-families) in the Forge. Preserve the ArmL and ArmR harness under each replacement cup, a Brocade mesh on Mantle for the backplate pins, and the neck pivot on Head. Turn the model around with and without a helm. Verify the four anchor rays, restored original and a strike in battle stance.
- Check [worn jewelry](../../../docs/treasures.md#worn-jewelry) on both hands and the collar at rest and in Battle stance. Preserve the third finger’s path in the glove or update `src/arena/jewelry.ts`. Check long braids with and without a helmet.
- Check normal campaign party changes during an active Expedition. Save round trips must preserve its separate four travelers, HP fractions, fallen knights, unclaimed choices and spent resurrection charges.
