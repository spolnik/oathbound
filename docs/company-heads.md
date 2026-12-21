# Company face studies

The [source sheet](../art/company-heads.png) is a 1254 × 1254 Blender input generated from the [original portraits](../public/knights.webp). Read it across each row. The site distributes only the fitted maps inside the models. The [landmarks](../art/portrait_fit.py) use full sheet coordinates, measured from the top left. The other four exposed heads use [the paired frontal study](../art/archers.png) for Isolde and Rowan and the [original close-ups](../public/flame-and-shadow.webp) for Flamus and Malrec.

## Generation prompt

```text
Create one large SQUARE texture source sheet in a seamless three-by-three grid, exactly 9 equally sized square panels, no borders. In each cell, a single centered high resolution photorealistic face scan of a DIFFERENT original adult medieval character from the supplied Oathbound portrait atlas. Use its specific character identities. All must face the camera perfectly head-on like passport photos, at precisely EYE LEVEL, no head rotation, eyes looking straight forward, lips together. Extremely tight close-up from hairline to throat, almost fill each square with face. The eyes at 40 percent height and chin at 87 percent of each tile. Ears in frame. Neutral soft frontal even studio lighting, neutral gray background, realistic fine skin pores, fine brow hairs, subtle shadows, natural unretouched colors. Consistent sharpness on all nine faces. No helmets, no crowns, no hoods or headband or scarf, no weapons, no visible clothing or shoulders, crop at the very top of the neck. These are texture maps for our original roleplaying game.
First row left to right:
1. From reference row 1 column 3, Gareth, 38-year-old weathered outdoorsman, rough charcoal black wavy hair, heavy full black beard, furrowed brow, dark eyes, thin scar over his left eye extending to the cheek.
2. Reference row 1 col 4, Elara, angelic noble young adult woman of 27, blonde swept-back hair, pale fair skin, hazel eyes, graceful slim oval face with delicately tapering jaw, full rose lips, quietly proud.
3. Reference row 2 col 1, Finn, male aged 22, tousled chestnut curls high on forehead, clean shaven warm fair skin lightly freckled, youthful, earnest light brown eyes.
Second row:
4. Reference row 2 column 2, Osric, burly white European warrior in his 60s, completely bald scalp, huge silver white moustache and full beard, craggy, diagonal old scars over his right brow, deeply creased skin, blue grey eyes.
5. Reference row 2 col 3, Imani, very beautiful regal Black woman 30, black curls pinned up, warm deep dark brown skin, high cheekbones, refined slender jaw, rich full lips, expressive dark eyes with subtle kohl, small gold hoop earrings.
6. Reference row 3 col 1, Darius, mature Black man aged 43, warm dark brown skin, short black tight curls, neatly cropped black beard, square rugged face, scar slanting down across his right cheek, commanding soulful dark eyes.
Third row:
7. Reference row 3 col 3, King Edric without his crown, stately European king 47 with medium length wavy golden brown hair, tawny brown full beard and moustache, blue green eyes, furrowed brow, commanding.
8. Reference row 4 col 1, Outlaw, mask and hood REMOVED, scruffy dirty man, short dripping black locks, dark heavy brow, tense angry narrowed glare, dark stubble, very weather-beaten.
9. Reference row 4 col 2, Raider, no coif, thick copper-red Viking beard, rusty red hair, battleworn heavy features, snarling with teeth clenched, pale grey eyes.
No other faces. All equally large. No text.
```
