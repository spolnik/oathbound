# Cinderclan portrait workshop

[Ember](../art/cinder-ember.png) and [Ash](../art/cinder-ash.png) are 1536 × 1024 frontal studies based on the [original portraits](../public/realms/faces-2.webp). The [royal sheet](../public/realms/faces-3.webp) supplies Bog Skulker and King Mardok directly. Each GLB carries a 768 × 768 complexion and a 320 × 320 map for the eyes and lashes. The game loads neither study at runtime.

Measure in full sheet pixels from the top left. In [portrait_fit.py](../art/portrait_fit.py), record the horizontal centers of the eyes, nose, lips and chin, then the half spacing of pupils, outer nostrils, mouth and temples. The seven vertical guides mark the hairline, brow, pupils, nose tip, nostril, lip seam and chin.

[cinder.py](../art/cinder.py) fits each [head](../art/human_head.py) to the portrait. Shape the hook of the goblin nose below the eye row to preserve contact with the lids. Check the pointed ears in profile, including the inside shadow, thin rim, and any rings. Check tusks against both lip corners and turn the model to inspect the braid ends and collar. Compare the raised arm pose to the resting pose for plate or pelt intersections.

Run Blender from the repository root with `--background --factory-startup --python-exit-code 1 --python art/realms.py -- 39 40 41 42 43 44 45 46 47 48 56 57 58 59`. Reopen `.cache/Cinderclan.blend`, check all 14 collections and packed images, then review the GLBs with `npm run turntable -- 39 40 41 42 43 44 45 46 47 48 56 57 58 59` and `npm run turntable -- --helm 39 40 41 42 43 44 45 46 47 48`. Check the Goblins & hobgoblins chapter in Battle stance. Copy the packed scene to art after review.

## Ember prompt

```text
A single landscape 3:2 sheet with exactly six square panels, THREE COLUMNS and TWO ROWS full bleed edge to edge, no text or borders. Cinematic realistic fantasy game portrait references for the supplied original Oathbound paintings. Match specific adult GOBLINS and HOBGOBLINS in the atlas. All wearing their complete medieval high collar armor. Each square is an extreme closeup of a face at eye level, very straight-on with both eyes looking at camera, no tilt, composed serious expression, lips closed. Crop from hairline to just under the chin, ears extend out of frame. Pupils at 40 percent height. All distinct, richly detailed skin with pores, fine wrinkles, and individual brow hairs. Natural realistic prosthetic makeup, subdued olive or red colors as original, warm-neutral grey background and soft diffuse frontal fill lighting. No crowns, headgear or ornaments. These are dark fantasy monsters, keep their exact nonhuman proportions. Follow this order.
ONLY the six adult women, all of them battle-scarred original nonhuman fantasy warriors with strongly pointed ears, NOT elves or humans. Keep the colors of the skin true. The hobgoblins have blunt little lower tusks and the goblins have no tusks.
Top left, Rakka (first row col 2) a tawny burnt sienna brown hobgoblin warrior woman with a high dark topknot, warm brown eyes, sharp cheekbones, angular eyebrows and freckles. Tiny ivory tusks.
Top middle, Mizzi (first row col 3), an olive green goblin priestess with yellow eyes, silver hair in two braids, long nose tip slightly downturned, pursed lips, delicate pointed chin.
Top right, Nix (second row col 1), a dark olive green goblin archer with a bright red crest of hair swept back, amber irises, black angled brows, camouflage freckles and slim cheeks.
Bottom left Zetha (second row col 3), a russet bronze brown hobgoblin guardian with silver topknot, very striking ice blue eyes and dark eyeshadow, small upturned ivory tusks, high brows.
Bottom middle Veska (third row col 1), noble green goblin queen with white wavy hair, grey-green eyes, high cheekbones and proud regal brows.
Bottom right Vorga (third row col 4), a tall red-brown hobgoblin warrior, raven black hair and braided temple locks, dark amber eyes, rough skin with moles, little ivory tusks.
```

## Ash prompt

```text
A single landscape 3:2 sheet with exactly six square panels, THREE COLUMNS and TWO ROWS full bleed edge to edge, no text or borders. Cinematic realistic fantasy game portrait references for the supplied original Oathbound paintings. Match specific adult GOBLINS and HOBGOBLINS in the atlas. All wearing their complete medieval high collar armor. Each square is an extreme closeup of a face at eye level, very straight-on with both eyes looking at camera, no tilt, composed serious expression, lips closed. Crop from hairline to just under the chin, ears extend out of frame. Pupils at 40 percent height. All distinct, richly detailed skin with pores, fine wrinkles, and individual brow hairs. Natural realistic prosthetic makeup, subdued olive or red colors as original, warm-neutral grey background and soft diffuse frontal fill lighting. No crowns, headgear or ornaments. These are dark fantasy monsters, keep their exact nonhuman proportions. Follow this order.
ONLY the six adult male monster warriors. Respect their weathered looks and distinctive species proportions, especially the hooked goblin nose, the wrinkles and the broad hobgoblin brow. Keep short pointed lower tusks for the three red-skinned hobgoblins only.
Top left Pik (row 1 col 1), a bald mustard green goblin with savage dark amber eyes, a knobbly downturned hooked nose, deep wrinkles, proud chin with fine greying stubble.
Top center Korr (row 1 col 4), a burnt orange-brown hobgoblin with fierce brows, a raised crest of jet black hair, small lower tusks and a few fine age creases.
Top right Ghor (row 2 col 2), a completely bald dark brick red hobgoblin with stitches across forehead and cheek on viewer right, heavy jaw and broken nose, two small tusks, a battle veteran.
Bottom left Grib (row 2 col 4), very old, weathered green goblin with white wispy hair at his temples and a bald cranium, drooping white eyebrows, long hooked nose, silver mustache and beard cropped off at bottom of frame.
Bottom center Rhaz (row 3 col 2), scarlet red hobgoblin with a clean square jaw, deep frown, jet-black wavy long hair, narrow golden eyes and two short lower tusks.
Bottom right Skrit (row 3 col 3) a sinewy ochre olive green goblin, narrow yellow eyes above a large drooping crooked nose, dark hair pushed back, sunken cheeks and sparse chin stubble. Leave forehead visible.
```
