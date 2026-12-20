# Castle workshops

Choose **Castle**, select a plot and press its illustration. The small panel shows the interior currently in service. **Preview** switches to the planned room and the translucent building in the castle. An empty plot or active project shows the intended interior as a plan. The map and castle keep showing the vacant plot or scaffolding until the project finishes.

Open **Workshops** beside Construction to browse without picking a plot. Choose a tier, then use the left and right arrows to compare buildings at that tier. Escape closes the book and returns focus. Inspecting locked rooms costs nothing. Construction uses the same resource stock, castle tier, builder schedule and work order as the plot. A failed interior download falls back to the original exterior illustration.

## Review

[Open a disposable castle](http://localhost:5181/scripts/capital-review.html?workshops) on the development server. The review starts with a working timber smithy and a reinforced keep. Select the reinforced plan to see its price, start the upgrade and see the scaffolding. Refresh the review to restore the example. It never opens a campaign save.

Run `npx playwright test e2e/kingdom.spec.ts -g "Castle workshops|Ironhold district kit|Regional capital keeps"` in the development checkout. Check the portrait and landscape layouts, all 27 room and tier combinations, the original plot controls, a missing sheet and a browser with WebGL disabled. Physical phone checks and player recognition tests remain separate.

## Assets

The built-in image generation tool produced the three original sheets. The timber image served as the reference for each later tier. Browser WebP encoding at quality 0.9 preserved the sheet dimensions. The game loads a sheet only when showing one of its rooms. These illustrations are shared by all factions. The surrounding town uses the faction’s exterior style.

| Tier | Sheet | Dimensions | File bytes |
| --- | --- | --- | ---: |
| I | [Timber](../public/atlas/workshops-1.webp) | 1672 × 941 | 530,326 |
| II | [Reinforced](../public/atlas/workshops-2.webp) | 1671 × 941 | 624,652 |
| III | [Stone](../public/atlas/workshops-3.webp) | 1671 × 941 | 686,042 |

The nine tile positions match the persisted building IDs in `town.ts`. Preserve the order and three equal columns and rows.

## Final image prompts

### Tier I

```text
Use case: original game environment art. Make ONE very wide LANDSCAPE 16:9 sprite atlas for a lavish single-player medieval strategy game called Oathbound. The SINGLE asset is exactly 3 columns x 3 rows, NINE equally sized wide landscape tiles. Invisible straight cuts at exact thirds vertically and horizontally. Every tile is a separate miniature architectural cutaway with open front and open roof, seen from above at a 30-degree isometric angle. Show the inside rooms, floor and two walls, like a gorgeous detailed medieval dollhouse in cross section. Isolate each miniature on the same plain deep ink navy (#0b121c) studio background, with a small soft grounding shadow and 5% breathing space all around. No separators, frames, letters, labels, numbers or UI. Each cutaway fills its tile almost edge to edge, keeping all content within that tile.
Art direction: premium painterly realism, beautifully worn wood grain, intricate handcrafted medieval tools, warm lamp glow against cool blue daylight, little royal-blue banners with a simple gold sun heraldry in places. Beautifully textural and crisp even as thumbnails, strong clear silhouettes and a single bold focal point per interior. Distinct architecture appropriate to each function. NO text, NO toy or cartoon style, no foreground people.
Strict arrangement left to right:
Top row: Town hall with an oak council table dotted with gold, coin scale and locked treasure chest | sacred Hall of Vows with an upright glowing aquamarine crystal on a pedestal, little candles and blue pennants | Barracks with red blankets on bunks, weapons rack, circular shields and a straw training dummy.
Middle row: Blacksmith, intensely orange blazing furnace, bellows, anvil, glowing iron and hammers | Academy war room, large parchment relief map on table, red and blue tiny pennants, shelves of books | Infirmary with white linen beds, green herbs hanging from rafters, mortar and green glass flasks.
Bottom row: Rampart section, defensive parapet with one large loaded wooden ballista facing outward, bundles of arrows | Watchtower observation deck, blue canopy, brass spyglass on tripod, signal brazier and lookout stool | Stables, open stalls with two handsome horses, chestnut and grey, golden hay and tack.
Tier I. These are humble frontier buildings made almost entirely of rough-hewn timber, with plain plank floors, exposed dark rafters, humble furnishings, rustic tools. The ramparts are a thick log palisade, the observation deck is simple wooden scaffolding. Keep each interior legible and inviting.
```

### Tier II

```text
Use case: original game environment art, upgrade of the provided game sprite atlas. Image 1 is the edit target. Create the REINFORCED tier II version of every interior in this atlas. Keep the same 16:9 horizontal image dimensions, exact equal 3-by-3 tile grid with edges at perfect thirds, same nine room functions, scale, camera, ink navy background, cropping and focal point positions. Each scene is a cutaway seen from the open front as in the reference. All nine buildings now have a clearly visible grey stone masonry lower half with chunky stone arch doorways, stone corner pillars, iron-strapped oak rafters above, and early flagstone floors. Midgame, modest success and expert craftsmanship. Keep the original blue and gold sun insignia and style, warm amber lighting and brilliant local colours. All nine rooms must look materially upgraded at small thumbnail size. Increase scale and refinement of tools. Top row: town hall now with a larger ornate guild table and a second coin chest; Hall of Vows with a pair of flanking small aqua crystals and stone altar; barracks with fresh red blankets and bright steel armour display. Middle row: blacksmith has new stone fired furnace with iron hood, heavy anvil and more tools; academy has an improved stone based cartography table and a large brass celestial sphere; infirmary with well-stocked apothecary cabinets and blue curtains. Bottom row: replace palisade by stone battlements with heavy ballista; stone lookout tower with a bigger brass spyglass and blue canopy; stables with stone arches and two saddled horses. No people, no text, no labels, no UI. No part of a building may overlap another tile.
```

### Tier III

```text
Use case: original game environment art, upgrade of the provided game sprite atlas. Image 1 is the edit target. Create the FINAL, magnificent STONE CITADEL tier III version of all nine interiors. Keep the same 16:9 horizontal image dimensions, exact equal 3-by-3 tile grid with edges at perfect thirds, the same nine room functions, scale, camera, ink navy background, cropping and focal point positions. Every tile is still a cutaway, open in front as in the reference, fully framed within its own tile. All nine structures are now grand, solid pale limestone gothic architecture, with soaring stone lancet windows and carved pillars, rib vaulted ceilings replacing all timber rafters, marble tile floors, sapphire blue silk and gold sun heraldry. Heavy cut stone, sophisticated medieval engineering, rich deep shadows, bright gold accents, cool rimlight. Match reference style. Each interior must feel like the crowning achievement of a mighty kingdom. Top row: royal council chamber with gilded council table and treasure chests overflowing with coins; cathedral of vows with glorious stained glass behind a floating cluster of giant aqua crystals; magnificent barracks with scarlet bunks, gleaming full suits of royal armour and red carpet. Middle row: royal smithy with twin white-hot orange stone furnaces, mounted plate armour, huge steel anvil and mechanical trip hammer; grand academy with spectacular raised relief map of a fortified kingdom and orrery; luxurious hospital of white stone with blue silk drapes, linen beds, gilded apothecary cabinet of jeweled glass elixirs. Bottom row: royal bastion of solid white stone with huge iron repeating ballista; grand observatory of ornate pale stone with an enormous brass telescope; magnificent royal stables with two horses in ornate blue and gold horse barding. Keep all details clear and iconic at small thumbnail size. No people, no text, no labels, no UI. No part of a building may overlap another tile.
```
