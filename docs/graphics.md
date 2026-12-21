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
