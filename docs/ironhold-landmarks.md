# Ironhold on the travel map

Run `npm run dev` and open [Grand atlas](http://localhost:5180/scripts/atlas-review.html). The viewer uses disposable explored worlds. It never loads or writes a campaign save. The map animation switch shares the game’s local motion preference.

Use the first list to change campaigns and the second to jump to a landmark. In Ironhold, compare the empty timber yard, reinforced keep with construction underway and completed stone citadel. Select **Hide markers** to judge silhouettes without flags or labels. The [castle workshop](http://localhost:5180/scripts/capital-review.html) shows the buildings up close.

## Reading the map

- The human capital in The King’s Road shares its Blender artwork and plot order with the illustrated castle. The gate stays on the road when districts appear. Construction follows actual projects. If the optional sheets cannot load, the original capital remains visible.
- The eight regional stories use a stable, bell abbey, watermill, Free City hall, wharf, signal tower, grain estate and gate foundry. The Free City follows its seeded estate. When the destination is a castle town, keep the battlements beside the landmark. The foreground building identifies the story. The ninth painting varies farm silhouettes.
- A covered cart on a Grand road means that at least one of your productive estates has a known delivery route along it. Each shared leg gets one cart. Cut the road and traffic stops on affected legs. Commissioned caravans are separate units. The carts cannot create income, cross an unseen road or show the location of a hidden enemy.
- Scaffold crews work for two days after a roaming boss raids an estate or an occupied site falls in combat. The optional `repairsUntil` day only controls presentation. Existing supply and yield rules determine income.
- Zoom out to suppress small effects and secondary labels. Pause map animation or enable reduced motion to inspect a still scene. Crossing lamps and the deck stay visible. The lava river has no water spray.

## Verification

Run `node scripts/check-atlas.mjs` with Vite running. The check captures all eight landmarks, repairs, two bridges, all three castle stages and the forest, snow and lava crossings in `.cache/atlas-*.jpg`. It pans 44 steps per sample. Times below are milliseconds from a local headless Edge run. The dispatch column measures synchronous key handling. Animation frame intervals include browser scheduling. The narrow viewport is desktop emulation. Physical phones still need verification.

| Viewport | Zoom | Peak detail pixels | Dispatch p95 | Frame median | Frame p95 |
| --- | --- | ---: | ---: | ---: | ---: |
| 1366 × 850 | Travel | 3,366,010 | 2.6 | 16.7 | 16.8 |
| 1366 × 850 | Far | 3,702,700 | 3.9 | 16.7 | 16.8 |
| 1366 × 850 | Near | 3,998,016 | 2.2 | 16.7 | 16.8 |
| 390 × 844 | Far | 863,078 | 2.3 | 16.7 | 16.8 |

A low-resolution terrain canvas covers the realm. A separate detail canvas looks up decorations in 512-pixel cells, draws in stable depth order and reuses a padded viewport until the camera approaches an edge. The 4-million-pixel limit applies only to this detail layer. The War Table and minimap use a single 1050 × 650 overview. Guard tint sits below the artwork and live fog above it. The unit test compares every tile against the scouting rules for both sides on both sizes.

## Original artwork

[Ironhold landmark sheet](../public/atlas/ironhold-landmarks.webp) · 1254 × 1254 · alpha WebP · 826,868 bytes. Generated as a transparent PNG with the built-in image generation tool, then encoded locally in the browser as WebP at quality 0.94. The crop boundaries in `src/kingdom/landmarks.ts` follow the transparent gutters. All runtime images are local.

### Generation prompt

```text
Create one square transparent PNG game sprite sheet, containing EXACTLY NINE separate small highly detailed medieval fantasy architectural miniatures. This is final usable art for the original strategy game Oathbound. Arrange them in a perfectly REGULAR invisible 3 by 3 grid. Equal-sized square cells with centers at x and y 16.7%, 50%, 83.3%. Each miniature entirely inside its own cell, including foliage and shadows. Leave a slim, continuous fully transparent gutter between rows and columns. No frame, border, letters, labels, UI, plate, outline, floating islands, background or checkerboard. Each designed for clarity down to 130px: strong different silhouettes, crisp; elaborately hand-painted realistic European medieval materials with jewel-like warm sun from upper left, warm stone, weathered timber, slate shingles, bronze finials, brilliant narrow highlights, deep recessed shadows and tiny amber lit windows. Historic manuscript realism with restrained high fantasy. Consistent slightly elevated isometric three-quarter view from southeast looking down about 30 degrees on every miniature, front doors toward lower right. Ground footprint tiny soft natural verge with a few grasses or pebbles tapering off immediately into transparency, no block bases. No people.
Strict order, from left to right:
Top row: (1) A royal roadside courier's stable with steep blue shingled gables, timber stalls, open stable gates and a small chestnut horse at the hitching rail. (2) A limestone abbey chapel with tall open bell tower housing a distinct gleaming golden bell, green copper spire, and a graceful rose window. (3) A rustic red shingled lumber mill, visible large timber waterwheel on the right, neat stacked logs on left, little splash of white water at base.
Middle row: (4) A rich free city's pale town hall with tall blue and gold clock tower, little striped market stalls, terracotta rooftops. (5) A ferryman's riverside wharf with timber boat shed, tall amber beacon lantern and a small moored sailboat with a single furled sail. (6) A dramatic solitary watchtower with a large open fiery signal brazier on top, perched on a rocky heath outcrop, red heather below.
Bottom row: (7) A royal wheat estate with a grand red roofed stone barn, two round granary towers, tied yellow wheat sheaves and hay wagon. (8) A fortified dark stone gatehouse foundry, twin soot blackened chimneys, glowing orange furnace, black anvil, brick buttresses and scarlet pennants. (9) A quaint thatch farm cottage with a vegetable garden and a tall round white plaster windmill with red cap and four wooden canvas sails, blades fully contained in the cell.
All nine similarly sized, carefully centered. Transparent negative space all around.
```
