# Campaign terrain and mounted travel

Open [Grand atlas](http://localhost:5181/scripts/atlas-review.html) in development. Choose a realm, zoom in and select **Ride out**. The patrol uses the realm's route planner and returns to the same keep. Select a crossing in the landmark list to see the current or the lava channel. This viewer uses a temporary world and never writes a campaign save.

Open the [castle workshop](http://localhost:5181/scripts/capital-review.html), select the timber keep and build a blacksmith. The gate watch patrols the roads and porters carry loads through the gate to the worksite. Opening a blueprint leaves deliveries unchanged. Additional streets fill as buildings finish. Smoke from the hearths and braziers, sparks from a working forge and particles over the city follow the scene clock. Reduced motion holds a still frame.

## Rendering

- The map draws the painted ground first and replaces the visible section with an orthographic Three.js heightfield. Camera pitch changes with zoom while the projection keeps a road cell centred on its existing address. The same riverbank function supplies the painted and flowing versions.
- The crags and forest canopy use raised meshes textured with the original painted clusters. Wind deforms the canopy, and sunlight, cloud cover and weather shade the terrain. The pass samples a low-resolution terrain mask for directional shadows. The moving surface is capped near 2.35 million pixels and updates at most 20 times per second while idle. Camera movement and riders have independent timing.
- The atlas retains illustrated landmarks, crossings, town markers, fog, and accessible HTML controls. Its camera has a fixed compass bearing. Each capital has a separate fully rotatable scene. The painted layer also supplies the minimap and covers unavailable or lost WebGL contexts.
- Mounted travel integrates acceleration and braking over the existing journey duration. The same phase drives alternating hoof contacts, sound cues and dust. Slow footfalls separate into a walk. At speed the horse trots in diagonal pairs. Dust stays off bridges, water and long links. Camera movement and animation never change route cost, sight or the saved position.

## Checks

Run `npm test -- --maxWorkers=2`, `npm run build` and the browser suites in `e2e/highlands.spec.ts`, `e2e/loading.spec.ts` and `e2e/kingdom.spec.ts`. The latter includes map travel, three tiers, construction, missing materials and WebGL loss on the independent rider canvas.

The local Edge preview checks in `scripts/check-atlas.mjs` measured 16.7 ms median frame intervals at three desktop zoom levels. The narrow viewport measured 16.7 ms median and 33.4 ms at the 95th percentile. The castle rotation checks in `scripts/check-capital.mjs` measured 16.7 ms median at all three zoom levels. These timings describe the desktop preview, including its phone-sized viewport. Physical phone performance remains unmeasured.

## Six campaign regions

In the [atlas preview](http://localhost:5181/scripts/atlas-review.html), select a campaign and a crossing in the landmark menu. Hide markers and zoom in. Return to the keep and choose **Show markers** before using **Ride out** to see a patrol. This viewer has its own disposable world.

| Realm | Road and river | Crossing and wildlife |
| --- | --- | --- |
| Ironhold | Worn tracks through wildflower meadows | Stone gate towers and doves, including the abbey district in *The White Post* |
| Briarwatch | Pine litter and dark moss | Timber deck with sagging rails, green lamps and circling ravens |
| Frosthaven | Packed snow and pale ice shelves | Ice peaks, hanging icicles and mountain eagles |
| Starfall | Petals on jade moss and bright shallows | Gilded arches, rose crystals and long-tailed birds |
| Copperhall | Shale and copper scree | Lift housings with toothed gears, rails and falcons |
| Emberfen | Basalt, hot fissures and drifting crust on the lava | Iron spikes, braziers and ash bats |

Run `node scripts/pack-regions.mjs` to pack the original six-tile sheet in `art/regions.png`. The client requests only the active 504-pixel square. Terrain, highways, crossing meshes and the rider work while that optional texture downloads. An unavailable tile keeps the base ground. Unavailable WebGL keeps the painted bridges, rapids, routes and minimap.

The road mask uses the curves from the painted map. The renderer places each bridge over the same bank function as the map, with rocks and foam three and a half cells downstream. Each span batches the solid parts and lamps separately. Flocks bank and flap on the existing terrain clock, which stops with map motion disabled. The flying silhouettes share their geometry with their projected shadows. The rider, guards and fog remain on top. None of these effects advances campaign time or changes navigation.

Run `npx vitest run tests/highlands.test.ts` for deck clearance across standard, Grand and Epic maps and deterministic wing motion. The browser tests exercise all six texture requests, lost and restored WebGL, missing surface art and delayed loading during a zoom. With the regional art enabled, the development desktop measured 16.7 ms median frame intervals while panning at all three zoom levels, with 16.8 ms at p95. The phone-sized viewport on the same desktop measured 16.7 ms median and 33.4 ms at p95. Physical phones remain unmeasured.
