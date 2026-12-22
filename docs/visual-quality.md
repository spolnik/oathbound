# Oathbound visual quality and loading

Use [the roadmap](../ROADMAP.md#in-progress) for the five expansions and nine player-facing playtests. These checks cover all requested visual, animation and asset work. A pilot is limited to the named scene or character. Existing systems still need the review in the last column.

## Rendering

[Preview hoard](http://localhost:5180/#ashwing) tests the new renderer on a real reward. Balanced and Cinematic load it on demand for the treasure viewer. The metal uses surface grain and a moving band of light. Behind it are a procedural seal, layered mist and 182 or 364 instanced embers. A bloom pass softens bright reflections. The same shaders can use the Three.js WebGL 2 backend. Performance uses the classic renderer. A lost device retries on a fresh WebGL canvas and a failed model keeps the illustration. The sample in Graphics settings stays on the classic renderer.

To repeat the browser checks, run `npx playwright test e2e/hoardReveal.spec.ts e2e/vaultAuto.spec.ts e2e/vaultCampaign.spec.ts`. Check the sparkle button, the final pose with reduced motion, a changed hunt target, a campaign drop after two patrols and the return to the same campaign. Check the real renderer in the viewer canvas's `data-backend` attribute.

[Compare the Academy renderers](http://localhost:5181/scripts/academy.html) with the development server running. Select a city, branch and tier. Drag either model. Turn off Lantern light for the same materials, shadow settings and camera, or turn it on for the art comparison. Measure frame timing with the tab visible. The test pauses one side at a time, skips 20 animation frames and records 90 intervals. These intervals include browser scheduling and display limits. The separate first submission timer includes loading, renderer initialization and scene creation. It does not measure GPU completion.

In one local Edge run with Thornwatch III the first submission took 68 ms for WebGL 2 and 265 ms for the enhanced WebGPU view. With the lighting pass off the times were 88 and 178 ms. Both held 16.7 ms median and 16.8 ms p95 animation intervals in both tests. Test a busy scene and physical phones before changing the default renderer.

In game, choose Castle → Academy district → a card → Inspect in 3D. Three.js loads the new renderer on demand. The inspection uses node materials, layered procedural mist, a warm gate, faction-colored roof light, 225 instanced motes and bloom. In browsers without WebGPU the same nodes run on the WebGL 2 backend. The illustrated cards remain available. If the WebGPU device is lost in the district viewer, the same inspection opens on a new WebGL 2 canvas with the lantern effects. A second loss leaves Back to plans available with the district still selected. Rotation restarts at the opening angle. Run `npx playwright test e2e/academy.spec.ts -g "device loss"` in WebGPU-capable Edge. The test simulates an unexpected loss through the device's loss promise and then a WebGL context loss. On WebGL-only browsers it checks the latter. This exercise cannot reproduce an actual driver failure.

Full battles, the capital and the valley still use WebGL. Port each custom material and postprocessing effect separately. Compare the same camera and geometry with effects disabled first. See the [Three.js migration guide](https://threejs.org/manual/pages/webgpurenderer).

| Requested visual | Current evidence | Next review |
| --- | --- | --- |
| Detailed fantasy landscapes | Streamed 3D valley tiles, roads, relief, biome palettes, city plots and landmarks | Inspect rocky silhouettes and ground texture from roads and overhead in all six regions. |
| Animated vegetation | Valley pine crowns and grass tips follow a shared wind field. The castle has animated trees and grass. | Inspect gusts at tile edges, wind shadows and reduced motion. |
| Flowing rivers and waterfalls | River height steps, foam, animated current, night highlights and spray on charted falls | Inspect all crossings at low angles in snow and at night. |
| Dynamic day and night | Morning through night based on the most spent company allowance. Dawn resets movement. Special night weather takes priority. | Compare the same route at four times. Carry lighting into the castle and battle arrivals. |
| Volumetric-looking fog | Depth-tested layers in known lowlands, spray and procedural mist behind Academy roofs | Check cloud repetition and occlusion from high and low cameras. These are approximations. |
| Detailed animated castles | Keep tiers, construction, fourteen moving district models, nine city styles | Check the skyline at each tier, gate traffic and visible rebuilding after siege. |
| Skeletal character animation | Aldric pilot below | Check character silhouettes and joints at 1× and 4×. |
| Cinematic spells | Existing area warnings, impacts and effects in combat | Review telegraph, cast, impact and recovery independently, including simultaneous casts. Port one to nodes. |
| Physically based armor | Roughness, metalness, environment light and a material-specific polish mask | Compare plate, mail and gold at noon and dusk. Preserve inscriptions and contrast when porting to nodes. |
| Dynamic weather | Campaign climate, lighting changes and battle weather | Match precipitation across travel, castle and combat without obscuring targets. |
| Destructible battlefields | Breakable cover, falling floor, oil and siege breaches | Verify that collision, route previews and debris agree before and after each hit. Extend persistent damage and rebuilding. |

## Animation

| Requested work | Current evidence | Next review |
| --- | --- | --- |
| Blender armatures | Aldric’s brocade has a four-bone weighted skin with a pinned yoke. The body retains the original articulated sockets. | Introduce a deforming body rig while keeping grip, equipment and head pivots stable. |
| Authored movement and attacks | Aldric has two additive Blender actions on the spine, weapon arm, elbow and shield arm. | Author grounded lower-body movement and recovery for the remaining weapon profiles. |
| Blending and transitions | Phase-sampled rotations and three blended mantle actions, independent per clone | Scrub attack interruption, freeze, revive, speed changes and duplicate summons. |
| Inverse kinematics | Existing foot placement and weapon reach solvers | Measure heel drift, wrist slip and grip offsets for bows, axes, swords, shields and staffs. |
| Secondary motion | Weighted cloth follows idle, running and striking. | Check hair tips, jewelry and loose accessories against armor and the ground. |
| Class stances | Existing role-specific guard, ranged, caster and two-handed poses | Test class recognition at board distance with UI hidden and real equipment. |

## Asset delivery

Run `node scripts/roster-audit.mjs` for actual files and extensions. Before the pilot, 68 GLBs used 559,134,232 bytes (533.2 MiB), with 531 embedded images, no skins, clips, Meshopt, Draco or KTX2. The extension scan does not count hand-built runtime substitutes or shared texture sheets.

| Requested work | Current evidence | Next review |
| --- | --- | --- |
| Meshopt geometry | Blender 5.3 export and a local decoder for Aldric. Model tests and turntable use the compressed file. | Verify each silhouette, material and socket before widening. Compare cold decode time and bytes per character. |
| KTX2 textures | No KTX2 exports yet. Preserve full source artwork. | Compare one brocade and one face with GPU-transcoded variants on desktop and phone. Check alpha, normal maps, error and memory. |
| Levels of detail | Terrain has two detail levels. A lightweight knight exists for failed loading. | Add distance-based character models, preserve sockets and test visible transitions. |
| Asset caching | Versioned local art and shared character templates | Re-run interrupted, corrupt, warm-cache, quota and upgrade tests on each export change. |
| Progressive loading | Illustrated fallback and independent character preparation | Prioritize the active party and first opponent wave. Test early interaction and slow connections. |
| Shared materials and geometry | Templates share meshes and sheets. Skinned duplicates have independent bones and retain shared geometry. | Measure draw calls, memory after repeated battles and isolation of equipped armor. |
