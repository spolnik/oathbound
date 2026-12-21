# Karth portrait workshop

[Hearth](../art/karth-hearth.png) and [Forge](../art/karth-forge.png) are 1536 × 1024 frontal studies derived from the [original portraits](../public/realms/faces-1.webp). The [royal sheet](../public/realms/faces-3.webp) supplies the Rune Warden and King Durgrim directly. These sources stay in the workshop. The browser reads the 768 × 768 complexion and 320 × 320 eyes and lashes embedded in each model.

[portrait_fit.py](../art/portrait_fit.py) stores coordinates in full sheet pixels from the top left. Measure horizontal centers at the eyes, nose, lips and chin. Record the half spacing of pupils, outer nostrils, mouth and temples. The final seven vertical guides follow the hairline, brow, pupils, nose tip, nostril, lip seam and chin. [karth.py](../art/karth.py) fits the denser [head mesh](../art/human_head.py) with dwarf proportions, adjusts the cheek and nose in profile and builds the hairstyles, fur and metal fittings. Check the head pivot at 164, the braids over the gorget, the join between scalp and nape, the band under the crown, and the exposed cheeks and temples under both sideburns.

Run Blender from the repository root with `--background --factory-startup --python-exit-code 1 --python art/realms.py -- 29 30 31 32 33 34 35 36 37 38 52 53 54 55`. Reopen `.cache/Karth.blend` and check for 14 collections and packed images. Review the GLBs with `npm run turntable -- 29 30 31 32 33 34 35 36 37 38 52 53 54 55` and the Dwarves chapter in Battle stance. Copy the packed scene to art after review. Count Durgrim once in the roster total as he also appeared in Graphics 1.

## Hearth prompt

```text
Build one landscape 3:2 sheet of six equally sized square game head portraits THREE COLUMNS and TWO ROWS no gutters or text. Match specific adult dwarf faces in supplied original Oathbound fantasy artwork atlas. All wearing their complete high-collared dark medieval plate armor. Very tight cropped straight-on face closeup from hairline to chin, small sliver of armor collar at bottom. Eyes at 40% height. Soft even studio lighting, neutral gray, lifelike fine pores, natural skin and brows, photorealistic face study. All at precise eye level, centered straight at viewer with closed lips, neutral expression. No hats, crowns or helmets, leave brows visible.
ONLY the six adult women from the reference. Strong, strikingly attractive and expressive mountain warrior women, sculpted cheekbones and softly tapering chins. Make all six women look individually distinct.
Top left Svala (first row col 2), 36 years old, dark wavy black hair, arched black eyebrows, warm tan skin and dark brown eyes, solemn lips.
Top middle Helvi (first row col 4), handsome older woman 63, silver hair, blue eyes, mature creases at her mouth and forehead, light weathered skin, self assured.
Top right Runa (second row col 1), copper red hair, 32, square cheekbones, strong brows, warm fair skin with freckles on the nose and cheeks, hazel eyes, fierce expression.
Bottom left Magna (second row col 3), brown hair, 43 years old, blue grey eyes and subtle freckles, strong cheekbones, proud look.
Bottom middle Brynja (third row col 1), 29, beautiful long copper red hair swept back, delicate freckles over high cheekbones, almond-shaped dark green eyes, full sculpted lips, strong elegant jaw.
Bottom right Haldra (third row col 3), 55, white curly hair, powerful dark eyebrows, dramatic amethyst irises with intense smoky violet makeup, sharp eyes, firm expression, lined tan face.
```

## Forge prompt

```text
Build one landscape 3:2 sheet of six equally sized square game head portraits THREE COLUMNS and TWO ROWS no gutters or text. Match specific adult dwarf faces in supplied original Oathbound fantasy artwork atlas. All wearing their complete high-collared dark medieval plate armor. Very tight cropped straight-on face closeup from hairline to chin, small sliver of armor collar at bottom. Eyes at 40% height. Soft even studio lighting, neutral gray, lifelike fine pores, natural skin and brows, photorealistic face study. All at precise eye level, centered straight at viewer with closed lips, neutral expression. No hats, crowns or helmets, leave brows visible.
ONLY the six male dwarves from the reference. Powerful rugged mature men, big round noses, weathered craggy skin, thick brows, impressive beards. Faces must fill the image, bottom of each panel crops through the beard just below the mouth and chin so the face is very large.
Top left Borin (first row col 1), big 54-year-old man, long copper hair, full deep auburn beard and mustache, very pronounced furrowed eyebrow ridge, dark eyes, weathered fair skin.
Top middle Durgan (first row col 3), bald shaved head, thick full jet black beard, age 55, brown eyes, very angry look, scar running across one brow, deep weathered tan.
Top right Keld (second row col 2), age 41, golden blond hair and blond mustache and blond beard, rugged, pale blue eyes, ruddy freckled skin.
Bottom left Ormund (second row col 4), age 65, bald head with a symmetrical pair of blood red rune tattoos as in the original high on each side of the forehead, grey beard, hard dark eyes, scar on his cheek, slightly tanned.
Bottom middle Thorek (third row col 2), age 74, swept back snow white hair, bushy white eyebrows, white beard and snow white mustache, piercing ice blue eyes, old warrior with creased face.
Bottom right Vorn (third row col 4), age 46, fiery orange red hair and wild red beard, amber eyes, red skin, angry scowl, diagonal cuts on his cheek.
```
