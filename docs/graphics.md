# Graphics presets

Open the monitor icon beside the title screen’s sound switch, in the campaign chooser, or under Adventure settings. Rotate and zoom the Cinder Signet to compare settings. The selected preset applies to the preview immediately and to other scenes when you open them. For the highest detail on a desktop, try Cinematic. If battles stutter or the browser runs hot, try Performance.

The browser stores `oathbound.graphics` separately from the local campaign book and Adventure profile. Moving a save keeps the receiving device’s setting. Missing or unknown preferences use Balanced. If storage rejects a write the selected setting works until reload. The preview has a still image while loading or if WebGL fails.

## Render budgets

| Setting | Scene pixels | Map pixels | Rider buffer | Tower shadow map | Mirror long edge |
| --- | ---: | ---: | ---: | ---: | ---: |
| Performance | 1.10 M | 1.25 M | 192 px | 768 px | Off |
| Balanced | 3.30 M | 2.35 M | 300 px | 1536 px | 560 px |
| Cinematic | 5.40 M | 4.00 M | 400 px | 3072 px | 960 px |

The budgets are ceilings. [Resolution](../src/graphics.ts) also accounts for device pixel ratio, viewport dimensions and scene type. Camera projection, pointer coordinates and health bars stay in CSS pixels. The Atlas has a separate terrain budget and retains the same map layout. Transparent rider markers share one offscreen renderer. The summoning floor uses a mirror only for the final solo shot on wider screens.

[Plate materials](../src/arena/metal.ts) use the original armor texture to vary roughness and metallic reflection independently of the equipment tint. Cinematic adds an HDR environment to battlefields and castles on hardware with floating-point render targets. [Post-processing](../src/arena/finish.ts) samples the resolved canvas after the scene’s existing tone mapping. A quarter-resolution pass isolates highlights. The final pass adds two widths of glow, subtle grading and edge falloff. This preserves hair coverage, luminous magic and illustrated backgrounds behind transparent scenes. The Atlas, HUD, portraits and text do not use the glow pass.

## Checks

Run `npx playwright test e2e/graphics.spec.ts` to compare fire, ice and the castle on desktop and narrow screens, restart a day-two campaign, and check the Gallery, summon preview and missing preview model. The suite captures each preset for visual review. Use `e2e/loading.spec.ts` to delay or interrupt art and model downloads.

An Edge rehearsal of the seven-unit [rain court](http://localhost:5181/scripts/courtyard.html?mage) at 1440 × 900 on a GeForce RTX 5080 recorded 16.7 ms median and 16.8 ms p95 animation frame intervals for each preset. Performance rendered 1374 × 800, Balanced 1440 × 838 and Cinematic 1800 × 1047. Each sample covered about 4.3 seconds of playback after warmup. These are display-paced desktop samples. A phone-sized viewport checks layout and drawing buffers only. Physical phone performance remains unmeasured.

## Release checks

Build from a clean checkout with dependencies installed, then run these commands from the repository root.

```powershell
npm test
npm run build
npx playwright test -c playwright.release.config.ts
```

The [release configuration](../playwright.release.config.ts) starts Vite preview on an isolated loopback origin at port 5194. It serves the packaged game with the real hashed scripts and stylesheets, uses temporary Edge profiles and shuts the preview down afterwards. A running server on that port fails the check. The suite does not use either local play profile.

- [Boot](../release/boot.spec.ts) holds back the main stylesheet until the browser records its first contentful paint. The crest and title should appear then, with no unstyled menu. A second check fails the stylesheet after saving an Adventure and continues it after retry.
- [Loading](../e2e/loading.spec.ts) exercises the entry script, Gallery, Knights, summons, battle, map and castle. It opens the King’s Road from the title, holds back the chapter terrain during a zoom, and checks the illustrated fallback on a missing castle texture.
- [Gallery](../e2e/book.spec.ts) visits all six chapters in desktop and touch layouts. Each entry must resolve to its own Blender canvas in battle stance. Screenshots under `test-results` support visual inspection. Use the [model review](model-review.md) for the full rotations and the limits of the portrait work.
- [Graphics](../e2e/graphics.spec.ts) and [Adventure](../e2e/adventure.spec.ts) check saved settings, campaign days, the free summon, gear, dungeon play and equipment effects. Development-only rehearsal pages carry the `@workshop` tag and run separately on the development server.

### First frame

Vite puts a render-blocking stylesheet ahead of the game in the packaged HTML. The [build step](../vite.config.ts) preloads the CSS from the head and applies it after the inline crest and error handler. The browser can draw the crest during the download. The module waits for styling before mounting the menu. If the stylesheet or entry module fails, the crest keeps a retry link in place. Reloading preserves the local profile.

The release check covered 375 shipped files from `public`, including 68 character models, 19 equipment models, eight Atlas models and the summoning helm. The 68 character files total about 532 MiB on disk. They load on demand. A slow connection can still mean a wait for a new party, especially for a ten-pull.
