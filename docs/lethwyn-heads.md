# Lethwyn portrait workshop

The [Dawn sheet](../art/lethwyn-dawn.png) and [Dusk sheet](../art/lethwyn-dusk.png) were generated from the [twelve original elf paintings](../public/realms/faces-0.webp). Each 1536 × 1024 sheet has three columns and two rows. Aurelion uses the top right cell of the [royal sheet](../public/realms/faces-3.webp) directly. These inputs live in the Blender workshop. The browser only needs the baked materials in the GLBs.

[portrait_fit.py](../art/portrait_fit.py) measures each face in pixels from the top left of its entire sheet. Record horizontal centers for the pupils, nose, lips and chin, then the pupil half-spacing, nostril, mouth corner and temple distances. The vertical guides run from the hairline to the chin. [lethwyn.py](../art/lethwyn.py) sets the individual head proportions, expression, ears, hairline, braids and crowns. The elves use the dense portrait loops in [human_head.py](../art/human_head.py). The pivot stays at 164. The last rows of the complexion map supply the light and shade along the ear folds.

Run Blender from the project root with `--background --factory-startup --python-exit-code 1 --python art/realms.py -- 19 20 21 22 23 24 25 26 27 28 49 50 51`. Reopen `.cache/Lethwyn.blend`, check all 13 collections and packed images, then review the five sheets per character using `npm run turntable -- 19 20 21 22 23 24 25 26 27 28 49 50 51`. Inspect the sides of the jaw, the eye line under the brow, jewelry, the rear closures, arrows and each hair part. Exercise Battle stance on the Elves chapter. Copy the packed scene to art after review.

## Dawn prompt

```text
Build a single LANDSCAPE 3:2 sheet with EXACTLY SIX equally sized square panels arranged in a precise three columns by two rows grid. Each is a full bleed extreme close-up photographic face texture reference. No borders, text or margins. Extract the six specified adult elf faces from the supplied original fantasy game atlas. Strictly preserve their identities, facial proportions, character differences, brow angles, complexion and particular eye colors. Absolutely frontal, looking straight at the camera at eye level. Natural relaxed closed lips, poised and serious. Tight photo crop from hairline to just under the chin, both cheeks fully visible. Face fills each square (pupils 40% from top, chin at 90%). Hair swept back away from forehead and cheeks, no hanging locks, no jewelry or crowns, no armor. Soft diffuse evenly lit neutral light, no dramatic shadows, simple gray background. Photographic realism with visible pores, natural skin variation and fine brow hair. Pointed elf ears can extend past the frame. All are original Oathbound characters. Only the six listed below. Use just the six adult women from columns 1 and 3 of the original 4 by 3 atlas. Slim oval faces and gracefully tapered chins. Place them in this exact order:
Top left Lethiel (reference row 1 col 1), copper red hair, green hazel eyes, freckles on nose and fair cheeks, straight elegant nose.
Top center Nimue (row 1 col 3), lavender silver hair, pale rose complexion, violet eyes with smoky plum kohl, high graceful brows, dark rose lips.
Top right Eirwen (row 2 col 1), blonde, lightly tanned peach complexion, deep blue eyes, slightly softer cheeks, small full lips.
Bottom left Sylra (row 2 col 3), wine red hair, fair freckled skin, burgundy eyes, fierce gaze.
Bottom center Vaelis (row 3 col 1), platinum white hair, ice blue eyes with subtle blue kohl, pale cool skin, serene full lips. Remove crown.
Bottom right Naeris (row 3 col 3), raven black hair, sharp black brows, emerald green eyes, pale olive skin, crimson lips. Remove crown.
```

## Dusk prompt

```text
Build a single LANDSCAPE 3:2 sheet with EXACTLY SIX equally sized square panels arranged in a precise three columns by two rows grid. Each is a full bleed extreme close-up photographic face texture reference. No borders, text or margins. Extract the six specified adult elf faces from the supplied original fantasy game atlas. Strictly preserve their identities, facial proportions, character differences, brow angles, complexion and particular eye colors. Absolutely frontal, looking straight at the camera at eye level. Natural relaxed closed lips, poised and serious. Tight photo crop from hairline to just under the chin, both cheeks fully visible. Face fills each square (pupils 40% from top, chin at 90%). Hair swept back away from forehead and cheeks, no hanging locks, no jewelry or crowns, no armor. Soft diffuse evenly lit neutral light, no dramatic shadows, simple gray background. Photographic realism with visible pores, natural skin variation and fine brow hair. Pointed elf ears can extend past the frame. All are original Oathbound characters. Only the six listed below. Use just the six adult men from columns 2 and 4 of the original 4 by 3 atlas. High cheekbones, refined elvish features, angular jaws. Place them in this exact order:
Top left Oryn (reference row 1 col 2), 28, dark chestnut hair, dark brows, fair tan skin, greenish hazel eyes. Clean shaven.
Top center Talan (row 1 col 4), 35, black hair, strongly angled dark brows, stern slate blue eyes, pale olive, angular jaw and cleft chin. Clean shaven.
Top right Faelar (row 2 col 2), 32, Black elf with very dark warm brown skin, amber brown eyes, dark locs pulled back, full lips. Clean shaven.
Bottom left Ithil (row 2 col 4), ELDERLY age 75 with deep wrinkles, white hair, white eyebrows, short trimmed white beard and mustache, warm skin, wise light green eyes.
Bottom center Caladren (row 3 col 2), 36, dark golden blonde hair, sculpted cheekbones, amber brown eyes, tanned, closed lips. Clean shaven. Remove crown.
Bottom right Aelthorn (row 3 col 4), 42, platinum blond hair pulled back, dark red irises, sharp stern expression, pale ashen complexion and hollow cheeks, clean shaven.
```
