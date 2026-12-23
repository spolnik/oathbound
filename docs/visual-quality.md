# Oathbound visual quality and loading

Use [the roadmap](../ROADMAP.md#in-progress) for the five expansions and nine player-facing playtests. These checks cover all requested visual, animation and asset work. A pilot is limited to the named scene or character. Existing systems still need the review in the last column.

## Next 3D upgrades

Use Ashwing’s party as the first comparison. The four heroes cover melee, ranged and support actions. The dragon uses a separate rig. Keep the same camera, gear, rolls and speed for both versions. The following order keeps the animation and asset work connected to a fight players can repeat.

| Step | System | Current evidence | First deliverable and check |
| --- | --- | --- | --- |
| 1 | Character levels of detail | [All 68 in the game build](#roster-delivery) | Check sustained performance on physical phones, including simultaneous melee attacks and returns from close cameras. |
| 2 | Meshopt | [68 built files, 299,991,548 bytes](#dungeon-sovereigns) | Compare time to first order in a mounted encounter with equipped enemies. |
| 3 | KTX2 textures | [70 BC7 maps](#dungeon-sovereigns) across 68 characters | Compare mobile texture formats on physical devices. Keep a working PNG for every supported material. |
| 4 | Skeletal animation | [Aldric](#aldrics-body-rig), [Rowan](#rowans-bow), [Gareth](#gareth-and-the-moving-capes), [Elara](#elaras-staff), five Cinder trail guards, [four axe fighters](#two-handed-axe-animation), [three more archers](#company-archers), [six original fighters](#the-original-company), [four elven archers](#elven-archers), [nine elven courtiers](#elven-court), [twelve more dwarves](#karth-companies), [twelve Cinderclan fighters](#cinderclan-companies), [four Tower wardens](#tower-wardens) and [three dungeon sovereigns](#dungeon-sovereigns) have two skins apiece. [Both drakes](#drake-flight) have one each. | Compare arm and cloth deformation on physical devices, including the Titan’s shorter waist panels. |
| 5 | Authored clips | 519 clips across all 68 characters | Check visual readability during long play sessions with multiple copies of the same rig. |
| 6 | Animation blending | Authored clips and procedural poses coexist | Blend the new motions through stops, interruptions, freeze and defeat. Test two copies of one knight, camera changes and speed switches. |
| 7 | WebGPU adoption | Selected scenes and dragon battles | Compare the same cavalry fight on WebGPU and WebGL 2, including both mounted charges. Keep enhanced lighting optional, test fallback after device loss and check the whole battle before widening availability. |

Run `node scripts/roster-audit.mjs` for the source files and `node scripts/roster-audit.mjs --built` after `npm run build` for what players download. At `3739b06` the 68 character models total 556,762,360 bytes. The vault models for Aldric, Rowan, Gareth, Elara and Ashwing (files 0, 1, 2, 3 and 16) account for 43,539,540 bytes, including 11,010,046 bytes across their embedded image buffer views. Those are file sizes. Measure actual downloads, texture allocations and rendered triangles separately.

For every step, compare time to first order, frame intervals at the 95th percentile, gaps above 50 ms, memory and recovery on the same hardware. Check both graphics presets in [the battle timing tests](#tactical-frame-timing). Keep a separate physical phone result. A narrow desktop window only checks layout and browser behavior.

## Rendering

[Preview hoard](http://localhost:5180/#ashwing) tests the new renderer on a real reward. Balanced and Cinematic load it on demand for the treasure viewer. The metal uses surface grain and a moving band of light. Behind it are a procedural seal, layered mist and 182 or 364 instanced embers. A bloom pass softens bright reflections. The same shaders can use the Three.js WebGL 2 backend. Performance uses the classic renderer. A lost device retries on a fresh WebGL canvas and a failed model keeps the illustration. The sample in Graphics settings stays on the classic renderer.

To repeat the browser checks, run `npx playwright test e2e/hoardReveal.spec.ts e2e/vaultAuto.spec.ts e2e/vaultCampaign.spec.ts`. Check the sparkle button, the final pose with reduced motion, a changed hunt target, a campaign drop after two patrols and the return to the same campaign. Check the real renderer in the viewer canvas's `data-backend` attribute.

[Compare the Academy renderers](http://localhost:5181/scripts/academy.html) with the development server running. Select a city, branch and tier. Drag either model. Turn off Lantern light for the same materials, shadow settings and camera, or turn it on for the art comparison. Measure frame timing with the tab visible. The test pauses one side at a time, skips 20 animation frames and records 90 intervals. These intervals include browser scheduling and display limits. The separate first submission timer includes loading, renderer initialization and scene creation. It does not measure GPU completion.

In one local Edge run with Thornwatch III the first submission took 68 ms for WebGL 2 and 265 ms for the enhanced WebGPU view. With the lighting pass off the times were 88 and 178 ms. Both held 16.7 ms median and 16.8 ms p95 animation intervals in both tests. Test a busy scene and physical phones before changing the default renderer.

In game, choose Castle → Academy district → a card → Inspect in 3D. Three.js loads the new renderer on demand. The inspection uses node materials, layered procedural mist, a warm gate, faction-colored roof light, 225 instanced motes and bloom. In browsers without WebGPU the same nodes run on the WebGL 2 backend. The illustrated cards remain available. If the WebGPU device is lost in the district viewer, the same inspection opens on a new WebGL 2 canvas with the lantern effects. A second loss leaves Back to plans available with the district still selected. Rotation restarts at the opening angle. Run `npx playwright test e2e/academy.spec.ts -g "device loss"` in WebGPU-capable Edge. The test simulates an unexpected loss through the device's loss promise and then a WebGL context loss. On WebGL-only browsers it checks the latter. This exercise cannot reproduce an actual driver failure.

[Ashwing’s trial](#native-webgpu-trial) and [campaign dragon fights](#dragon-lighting-in-kingdoms-and-adventure) offer native WebGPU. Other battles, the capital and the valley still use WebGL. Port each custom material and postprocessing effect separately. Compare the same camera and geometry with effects disabled first. See the [Three.js migration guide](https://threejs.org/manual/pages/webgpurenderer).

| Requested visual | Current evidence | Next review |
| --- | --- | --- |
| Detailed fantasy landscapes | Streamed 3D valley tiles, roads, relief, biome palettes, city plots and landmarks | Inspect rocky silhouettes and ground texture from roads and overhead in all six regions. |
| Animated vegetation | Valley pine crowns and grass tips follow a shared wind field. The castle has animated trees and grass. | Inspect gusts at tile edges, wind shadows and reduced motion. |
| Flowing rivers and waterfalls | River height steps, foam, animated current, night highlights and spray on charted falls | Inspect all crossings at low angles in snow and at night. |
| Dynamic day and night | Morning through night based on the most spent company allowance. Dawn resets movement. Special night weather takes priority. | Compare the same route at four times. Carry lighting into the castle and battle arrivals. |
| Volumetric-looking fog | Depth-tested layers in known lowlands, spray and procedural mist behind Academy roofs | Check cloud repetition and occlusion from high and low cameras. These are approximations. |
| Detailed animated castles | Keep tiers, construction, fourteen moving district models, nine city styles | Check the skyline at each tier, gate traffic and visible rebuilding after siege. |
| Skeletal character animation | Aldric pilot below | Check character silhouettes and joints at 1× and 4×. |
| Cinematic spells | [Ashwing’s breath](#ashwings-breath) adds light on armour, smoke, moving jets, oil fires and a pressure wave. Both dragon coats have their own palette. | Check overlapping abilities and portable GPU costs. Repeat the [same-board comparison](#native-webgpu-trial) on a physical phone. |
| Physically based armor | Roughness, metalness, environment light and a material-specific polish mask | Compare plate, mail and gold at noon and dusk. Preserve inscriptions and contrast when porting to nodes. |
| Dynamic weather | Campaign climate, lighting changes and battle weather | Match precipitation across travel, castle and combat without obscuring targets. |
| Destructible battlefields | Breakable cover, falling floor, oil and siege breaches | Verify that collision, route previews and debris agree before and after each hit. Extend persistent damage and rebuilding. |

## Animation

| Requested work | Current evidence | Next review |
| --- | --- | --- |
| Blender armatures | Aldric, Rowan, Gareth and Elara use 14 body bones and four mantle bones each. All retain fifteen named pivots including Root. | Test a broader frame and a two-handed grip. |
| Authored movement and attacks | Aldric guards, marches, strikes, braces and recovers. Rowan has guard, march, draw and release actions. Gareth guards, marches, chops and recovers. Elara guards, marches, casts and heals. | Author grounded lower-body movement and recovery for the remaining weapon profiles. |
| Blending and transitions | Phase-sampled rotations and three blended mantle actions, independent per clone | Scrub attack interruption, freeze, revive, speed changes and duplicate summons. |
| Inverse kinematics | Existing foot placement and weapon reach solvers | Measure heel drift, wrist slip and grip offsets for bows, axes, swords, shields and staffs. |
| Secondary motion | All four weighted cloaks and their gold borders follow idle, running and striking. Rowan’s bow limbs flex under tension. | Check hair tips, jewelry and loose accessories against armor and the ground. |
| Class stances | Existing role-specific guard, ranged, caster and two-handed poses | Test class recognition at board distance with UI hidden and real equipment. |

## Asset delivery

Run `node scripts/roster-audit.mjs` for actual files and extensions. Before the pilot, 68 GLBs used 559,134,232 bytes (533.2 MiB), with 531 embedded images, no skins, clips, Meshopt, Draco or KTX2. The extension scan does not count hand-built runtime substitutes or shared texture sheets.

| Requested work | Current evidence | Next review |
| --- | --- | --- |
| Meshopt geometry | All 68 GLBs are packed for local play and deployment. | Check equipped models after export. Compare cold decode time and bytes per character. |
| KTX2 textures | Twenty opaque sRGB maps support native BC7 in combat. Other views use PNG. | Check mobile devices, alpha, normal maps and memory before expanding. |
| Levels of detail | Terrain and all 68 characters have two detail levels. The lightweight fallback knight remains separate. | Test more classes and measure transitions during finishers. |
| Asset caching | Versioned local art and shared character templates | Re-run interrupted, corrupt, warm-cache, quota and upgrade tests on each export change. |
| Progressive loading | Illustrated fallback and independent character preparation | Prioritize the active party and first opponent wave. Test early interaction and slow connections. |
| Shared materials and geometry | Templates share meshes and sheets. Skinned duplicates have independent bones and retain shared geometry. | Measure draw calls, memory after repeated battles and isolation of equipped armor. |

## Ashwing’s breath

The [vault rehearsal](http://localhost:5181/scripts/courtyard.html?vault) opens on the first strike. The renderer uses the same combat snapshots as the live trial. Fire follows the moving jaw, smoke rises over each hit and oil burns only after impact. A point light follows the stream onto the field and the main light dims briefly. Red and obsidian dragons share the shader and use different colours. The simulation owns the forecast, tiles, damage and attack timing. Health changes at contact. In 3D the warning and painted danger stay together until the attack animation finishes.

The battle renderer still uses WebGL 2. A single instanced draw carries the flame, smoke, pressure wave, sparks and burning oil. The shader uses one small repeating noise texture. Performance drops one noise sample, the additional light and the smoke. Reduced motion skips the batch altogether.

Run `node scripts/profile-vault.mjs Balanced 1366 840` with the development server running. Change the preset and dimensions to compare other layouts. Find six stills per attack under `.cache/vault-frames`. The timing columns cover 60 animation intervals after eight warmup samples. The draw columns count the entire frame, including shadow passes, at slider positions 0, 550 and 675. The damage frame is 530.

| Vault rehearsal on local Edge | Opening | Hit | Embers |
| --- | ---: | ---: | ---: |
| First breath, original | 816 | 892 | 876 |
| First breath, new | 732 | 737 | 737 |
| Third breath, original | 814 | 923 | 899 |
| Third breath, new | 731 | 767 | 767 |

The original run used the battlefield and vault render modules from development commit `d63f4c0` with the same rehearsal, Balanced preset, camera and company. Both versions recorded 16.7 ms median and 16.8 ms p95 animation intervals. These measurements include browser scheduling and do not measure shader execution time in isolation. A desktop browser at 390 × 844 using Performance recorded the same intervals with 734 draws on the first hit and 769 on the third. This is a layout check. Fewer draw calls can still cost more GPU time when many large transparent surfaces overlap. Check overdraw on physical phones before raising effect density.

Run `npx playwright test e2e/courtyard.spec.ts` on development to verify both dragon coats and camera modes, seeking through the inferno and landing, and reduced motion. Check the real manual trial, Auto, the saved campaign hunt and all three other dungeon hazards with `npx playwright test e2e/vault.spec.ts e2e/vaultAuto.spec.ts e2e/vaultCampaign.spec.ts e2e/huntRooms.spec.ts`.

## Native WebGPU trial

Open [Ashwing’s vault](http://localhost:5180/#ashwing) and select **WebGPU lighting** before entering. The trial loads Three.js WebGPU on demand. A new scene pass lights the armour, ember trails and lava with HDR bloom. Node materials replace the custom shaders for the cliffs, cave mist, torches, spell gems and shields. The flame jet uses WGSL with the original instance data and combat clock. Both paths use the same fight, hexes, forecast and camera. Check the battlefield canvas’s `data-backend` for the active renderer.

[Rehearse the same attack](http://localhost:5181/scripts/courtyard.html?vault&webgpu) and use **Places** to switch backend. Repeat the profile above with `node scripts/profile-vault.mjs Balanced 1366 840 webgpu`. Look in `.cache/vault-frames-gpu` for the same twelve poses. Each submission count samples a separate display frame.

| Local Edge, Balanced at 1366 × 840 | First submission | First breath draws at hit | Inferno draws at hit | Median frame interval | p95 |
| --- | ---: | ---: | ---: | ---: | ---: |
| WebGL 2 | 2,104 ms | 735 | 767 | 16.7 ms | 16.8 ms |
| Native WebGPU | 949 ms | 1,139 | 1,210 | 16.7 ms | 16.8 ms |

One paired desktop run after preloading the assets. The timer includes renderer setup and the first submission. GPU completion, screen presentation and initial asset downloads fall outside that timer. The frame intervals include browser scheduling. Draw counts include shadows and postprocessing and have different costs on each backend. Both renderers also recorded 16.7 ms median intervals in a 390 × 844 desktop viewport on Performance. Physical phones, overdraw and sustained GPU load remain open.

Run `npx playwright test e2e/vaultGPU.spec.ts` in WebGPU-capable Edge. The scenarios cover a manual move, an attack, Auto through the inferno and reward, a rematch, adapter failure and a simulated device loss with reduced motion. Recovery mounts a fresh WebGL 2 canvas and retains the spent move. Simulating the device loss promise cannot establish how a real driver crash behaves.

## Dragon lighting in Kingdoms and Adventure

Open **Graphics** and enable **WebGPU lighting for dragon battles**. The browser remembers this setting separately from the quality preset. Existing profiles start on WebGL 2. A missing adapter or lost WebGPU device switches the current battle to WebGL 2. Your party, turn, AP and drops remain under the same combat and save systems.

The lair shares the vault’s lighting and fire. The floor blends the trail, Wyrm gate and lair using the formation’s actual travel distance and switches axis in portrait mode. Black Ashwing keeps the scale relief of the original WebGL material and has violet embers and glowing obsidian seams. The awakened amulet’s spectral guard uses a shared node material across the apparition.

During the initial scene draw, the renderer also submits offscreen samples of the blade, rock, jet and spark effects to prepare their pipelines. Those samples share geometry with the real effects and leave the scene immediately. In desktop Edge traces, the first 12 seconds of Auto had four new render pipeline requests before this change and zero after. The isolated first submission on Balanced at 1366 × 840 changed from 1,026 to 1,050 ms in one comparison. Breath and Inferno still used 1,139 and 1,210 draw calls at impact.

Run `node scripts/profile-ashwing.mjs Balanced 1366 840` on port 5181 for a full local WebGPU fight. The script starts at 4×, moves Rowan, uses Piercing Shot and records display frames with command submissions during Auto until the battle canvas leaves. The entry time includes the click, asset loading and waiting for the first move. For the narrow desktop viewport run `node scripts/profile-ashwing.mjs Performance 390 844`.

| Desktop Edge | Click to first move | Auto time | Median interval | p95 | Longest gap | Gaps over 50 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Balanced 1366 × 840 | 3,829 ms | 37.1 s | 16.7 ms | 16.8 ms | 100.1 ms | 1 |
| Performance 390 × 844 | 2,614 ms | 36.9 s | 16.7 ms | 16.8 ms | 100.1 ms | 2 |

Both samples reported zero new render pipelines during Auto. Scheduling gaps remain even without new pipeline requests. Fight length varies with combat rolls. Browser intervals do not establish GPU execution time or sustained phone performance.

Append `--detail` to profile submissions separately from the timing run. One Balanced desktop run averaged 1,156 direct draws and 4,209,639 triangles per sampled frame, including shadow and postprocessing passes. There were no indirect draws. Requested WebGPU buffer sizes minus explicit destroys peaked at 41.7 MiB during entry and combat. This estimate excludes textures and driver allocations and can count buffers released without an explicit destroy. It cannot establish total memory use. Count the largest passes separately before changing geometry quality.

Use `e2e/vaultCampaign.spec.ts` to check a Grand replay with both backends and simulated device loss at the second gate while carrying three relics. Check the saved hunt count, single reward and worn gear after reload. The Hard Adventure case in `e2e/hard.spec.ts` follows a narrow Performance run through the obsidian lair. Keep physical phone tests, real device interruption and additional equipment combinations on the release checklist.

### Single scene pass for dragon bloom

The WebGPU battle used to evaluate the main scene node twice per pose. The composite read it directly and the bloom high-pass stage evaluated it again during a nested render. Bloom now samples the completed HDR texture. The primary scene still runs on each requested draw so that a camera change, resize or scrub can take effect in the same display frame.

| Edge on Balanced at 1366 × 840 | Before | After |
| --- | ---: | ---: |
| Scene renders per pose | 2 | 1 |
| Breath draw calls at impact | 1,139 | 749 |
| Inferno draw calls at impact | 1,210 | 784 |
| Mean draws per submitted frame, 4× Auto | 1,156 | 756 |
| Mean triangles per submitted frame, 4× Auto | 4,209,639 | 2,788,581 |
| Peak requested buffers, MiB | 41.7 | 41.6 |
| Frame interval p95 | 16.8 ms | 16.8 ms |
| Longest frame interval | 100.1 ms | 100.0 ms |

The full fights lasted 36.3 and 36.5 seconds. Use `node scripts/profile-ashwing.mjs Balanced 1366 840 --detail` and the seeded attack rehearsal above to repeat. The reduction concerns submitted work. Desktop frame rate stayed at the display limit and occasional gaps remain. Across the twelve 1366 × 840 JPEG rehearsal captures the largest difference was 585 pixels, with a maximum per-channel difference of seven out of 255. This comparison includes the controls. No model detail, lights, shadow settings or effect quality were changed.

Run `npx playwright test e2e/vaultGPU.spec.ts -g "once per pose"` against the development server. It submits several seeks, camera changes and zoom inside one browser callback and checks for one or two sizeable passes (the lit scene and its shadow map) on each request. The test excludes fullscreen postprocessing passes.

## 3D valley performance

Run `node scripts/profile-valley.mjs Balanced 1366 840` on the development checkout with port 5181 running. It opens **Wonders → Challenge the court** in an isolated Edge profile. This exercises the fully scouted Grand map, including the sun shadow pass, moving water, freight, riders and building crews. Use `Performance 390 844` for a narrow desktop viewport. The map uses WebGL 2. Measure the separate WebGPU battle with `node scripts/profile-vault.mjs Balanced 1366 840 webgpu`.

On Balanced, static landmark batches now skip groups of buildings outside both the camera and the shadow map. Moving the camera restores the original transforms and tints. The tradeoff is a CPU copy of the large building batches. The map reuses projected labels when the camera is steady. With animation paused or reduced motion enabled, it redraws on camera movement, routes, marches, construction changes, late textures and resize.

| 1366 × 840, Balanced | Triangles per frame before | After | Frame interval p95 before | After |
| --- | ---: | ---: | ---: | ---: |
| River | 1,001,442 | 758,010 | 33.5 ms | 33.5 ms |
| Two zoom steps out | 1,110,762 | 897,481 | 33.5 ms | 33.4 ms |
| Paused after zoom | 1,112,696 | No draws | 33.4 ms | No frames |

One paired local run. Each sample covers 2.5 seconds after 1.4 seconds of settling. The paused view went from 75 submitted frames to zero and resumed with 75. Entry took 1,145 ms before and 1,149 ms after, including the automated click. Ambient movement can change the number of visible meshes between runs. The script counts triangles submitted through WebGL and the interval between frames with draw calls. The draw span measures the time between the first and last draw calls on the CPU. These measurements do not establish GPU execution time, battery life or physical phone performance.

On the Performance preset at 390 × 844 in desktop Edge, the river view averaged 386,782 triangles with a 33.4 ms p95 interval. Pausing drew zero frames and resuming drew 75 over 2.5 seconds. A separate Balanced WebGPU vault check at 1366 × 840 returned 16.7 ms median and 16.8 ms p95 for both attacks, with 1,139 draws on the first breath hit and 1,210 on the inferno. Setup through first submission took 1,068 ms. The valley changes leave the vault renderer untouched.

Check `tests/valleyVisibility.test.ts` for offscreen shadows and returning to a district. Run `npx playwright test e2e/valley3d.spec.ts` for pause, zoom, resume, travel, reduced motion and capital visits. Keep the existing lighting, shadows and camera framing when comparing a change. Check movement, memory and thermal throttling on a physical phone before increasing the default quality.

### Map rendering behind dialogs

The valley keeps its last frame when a native dialog opens outside the canvas. A march still finishes, and the renderer can refresh a resized canvas or load a late texture. Closing the dialog preserves manual pause and reduced motion.

The profiler now opens **Prepare company** before zooming out. In a separate Balanced pass at 1366 × 840 the map went from 75 frames averaging 757,737 triangles each behind that dialog to zero draws over the same 2.5 seconds. The river stayed at 75 frames with a 33.5 ms p95 interval and the same 758,010 triangles per frame. The narrow Performance desktop pass at 390 × 844 also submitted zero frames behind the dialog and 75 after resuming. These checks cover only valley WebGL submissions. The browser continues to composite the interface.

### Town reconstruction

Run `node scripts/profile-valley.mjs Balanced 1366 840 --town` or `node scripts/profile-valley.mjs Performance 390 844 --town` with the development server running on 5181. An isolated Edge profile opens the day-three Ironhold council seat on the Gatehouse seed. Each sample reloads the same campaign with a different repair date, opens the Estates guide and inspects the site. Weather, owner, camera and neighbours stay fixed. The new hall and memorial reuse instanced geometry and materials. The existing animated crew and smoke still add draws during repairs.

| Preset | State | Mean draws | Mean triangles | Buffer requests in MiB | p95 frame interval |
| --- | --- | ---: | ---: | ---: | ---: |
| Balanced | Intact | 48 | 153,425 | 15.14 | 33.5 ms |
| Balanced | Ruins | 71 | 157,739 | 17.10 | 33.4 ms |
| Balanced | Scaffolding | 60 | 156,081 | 17.10 | 33.4 ms |
| Balanced | Restored | 50 | 154,377 | 16.99 | 33.5 ms |
| Performance | Intact | 22 | 109,783 | 14.39 | 33.4 ms |
| Performance | Ruins | 38 | 111,949 | 15.23 | 33.5 ms |
| Performance | Scaffolding | 28 | 111,111 | 15.23 | 33.5 ms |
| Performance | Restored | 23 | 110,259 | 15.12 | 33.5 ms |

The original town test counted from the request to click through to a ready canvas, including time waiting for the illustrated atlas. It measured 3,502 ms on Balanced and 3,092 ms on Performance. Each row samples 2.5 seconds of the stationary valley after 1.4 seconds of settling. Buffer requests sum WebGL `bufferData` sizes since the page loaded, counting replacements again and excluding textures and driver allocations. Actual resident memory, physical phones and many simultaneous repairs still need measurement.

### Epic map and council visits

The valley keeps its current canvas, camera and GPU resources when reading Diplomacy or Realm. Hiding the map collapses its measured size and stops draws. Changing the world in council, including declaring war, discards the old scene. Returning then builds a fresh view. This trades retained resources during a read-only visit for a quicker return. Other destinations, including battles, still release the map.

Run `node scripts/profile-valley.mjs Balanced 1366 840 --epic` and `node scripts/profile-valley.mjs Performance 390 844 --epic` against port 5181. The script reveals every site on an isolated Epic Irongate campaign. It checks for zero valley draws in Diplomacy, resumed drawing and no significant additional WebGL buffer requests on return. The browser test separately checks both councils, changing the world and reloading the campaign.

| Desktop Edge sample | Frames before / in Diplomacy / after | Cumulative buffer requests before / after | p95 frame interval on return |
| --- | --- | --- | --- |
| Balanced, original | 75 / 0 / 76 | 12.07 / 24.13 MiB | 33.5 ms |
| Balanced, retained | 75 / 0 / 75 | 12.07 / 12.07 MiB | 33.5 ms |
| Performance, narrow viewport, retained | 75 / 0 / 75 | 10.00 / 10.00 MiB | 33.5 ms |

Each interval covers 2.5 seconds after 1.4 seconds of settling. The original timer included the browser waiting for the atlas to accept a click. It measured 3.84 seconds in the original Balanced run, 4.31 seconds in the retained run and 3.83 seconds in the narrow run. These single passes measure submissions and cumulative buffer requests. They leave first-entry variance, texture memory, energy use and physical phones unmeasured. The map uses WebGL. WebGPU combat has a separate frame budget.

#### Separating atlas and valley entry

The profiler now timestamps the delivered click. In fresh Edge profiles, Balanced spent 3,794 ms waiting for the click and 1,001 ms between the click and the ready 3D canvas. Performance at phone dimensions took 2,832 ms and 791 ms respectively. The first interval includes Playwright waiting for a usable control. These are local samples, not a measured improvement to loading speed.

A CPU sample during the combined transition showed work in the atlas terrain painter and rider renderer initialization. With the illustrated map settled first, the 3D transition alone took 1,061 ms. Shader program checks dominated the first WebGL frame in that sample. Profile both intervals when changing either renderer.

### Direct 3D campaign entry

In **Graphics**, enable **Open campaigns in 3D**. Starting or continuing a campaign now mounts the valley directly without first drawing the atlas, building the highlands or creating its rider renderer. The preference is optional and local to this browser. The ordinary painted view stays available through the folded map button and on WebGL failure. The opening story delays both renderers until it closes. Resetting the WebGL state when retiring a valley renderer prevents stale texture upload flags from leaking into the next snapshot on the same canvas.

Run `node scripts/profile-valley.mjs Balanced 1366 840 --epic --direct`, then repeat without `--direct`. Use `Performance 390 844` for the narrow comparison. Each run uses a fresh Edge profile and the fully revealed Epic Irongate save. Timing starts at the delivered Continue click and ends when the 3D canvas reports ready. The manual path clicks Explore in 3D as soon as the control is available.

| Local preset | Via painted map | Direct to valley | Direct p95 interval | Mean draws | Mean triangles | Buffer requests |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Balanced | 4,183 ms | 1,603 ms | 33.5 ms | 231 | 777,672 | 12.07 MiB |
| Performance at phone dimensions | 3,847 ms | 1,390 ms | 33.5 ms | 125 | 424,113 | 10.00 MiB |

Both direct runs submitted 75 frames in 2.5 seconds, zero behind Diplomacy and 75 on return. The profiler checks for requests for the atlas forest sheet during direct entry. These individual measurements cover WebGL submissions on desktop. They do not predict performance on a physical phone.

On Epic's reduced terrain texture, gravel and grass flecks less than two pixels wide use area-matched rectangular fills in place of ellipse paths. This keeps the seeded locations, sizes and colors. Antialiasing differs slightly. Denser terrain, the artwork layers and 3D geometry are unchanged. In a separate three-run comparison at 1366 × 840 with reduced motion, median Continue to painted terrain ready fell from 3,729 to 2,881 ms. The two paths above use the updated painted map.

A separate Balanced WebGPU 4× Ashwing run at 1366 × 840 after the display menu change recorded 3,767 ms to the first move. Auto submitted 2,155 frames over 36.1 seconds with 16.7 ms median and 16.8 ms p95. Two gaps exceeded 50 ms, the longest at 100.1 ms. The detailed trace reported zero new pipelines during Auto, 756 mean draws, 2,788,149 mean triangles per frame and 41.6 MiB peak tracked buffer allocations. Investigate those gaps independently from map entry.

### Shared geometry for mounted companies

The battle and the 3D valley each use a local set of mounted units. A side forges one set of rigid meshes per scene. Every horse still poses its own leg joints, rider, tail and neck. The pennants and cloaks retain separate deforming vertex buffers. Scene disposal releases the shared geometry once.

| Mounted models in one scene | Mesh geometries before / after | Unique vertex and index arrays before / after | Median creation time before / after |
| --- | ---: | ---: | ---: |
| Four lancers, two per side | 80 / 44 | 6.43 / 3.25 MiB | 44 / 23 ms |
| Six map riders, three per side | 120 / 48 | 9.59 / 3.26 MiB | 65 / 24 ms |

Twelve local construction runs per setup, counting distinct backing buffers reachable from the mounted meshes. This excludes textures, scene overhead, transient allocations, detached templates and other geometry. Actual GPU memory use depends on which riders appear. The figures describe a full deployment. The number of draw calls for a visible horse is unchanged.

Run `node scripts/profile-cavalry.mjs Balanced 1366 840` on port 5181. In two separate Edge WebGL 2 trials at 4×, the median and p95 submission intervals stayed at 16.7 and 16.8 ms. The longest interval during a ride went from 66.7 to 66.8 ms. The full battles each had a gap around 100 ms. Combat rolls vary by run. Sharing reduced geometry and creation work without a measurable improvement to the slowest frames. Investigate first use of effects and rider materials separately.

The WebGPU Ashwing control on Balanced recorded 2,169 frames over 36.3 seconds, median 16.7 ms and p95 16.8 ms. A single interval exceeded 50 ms at 133.5 ms. No new render pipelines appeared during Auto. These are desktop browser submission times and exclude physical phone testing.

### Tactical frame timing

On a fresh desktop Edge profile, the original 4× cavalry fight recorded 66.7 ms between submissions during a ride. A separate trace caught a WebGL program linking in a 72 ms animation callback on the enemy charge. In Ashwing, a 133.5 ms interval came with no new WebGPU render pipeline. Subsequent browser traces showed long raster tasks in the browser's GPU process when floating labels and health bars changed. Removing only the floating labels still left a later stall. The HUD needs testing alongside the renderer.

- WebGL 2 prepares hidden mounted units, rubble and spells during loading. The initial spell material has a texture from the outset. No dummy attack plays. WebGPU keeps its existing preparation inside the HDR pass.
- Floating combat labels move via transforms. The clipped health bar uses a full-sized gradient. Health, the damage trail and shields can be composited independently in 3D. A living fighter keeps at least two CSS pixels of color and a defeated fighter shows none. Exact HP stays in the meter and tooltip.
- The board compares the markings when the combat snapshot changes. Damage alone can reuse the previous 1,536 × 768 texture. Formation, guards, tactical hazards, cover, movement overlays, facing, runes, cavalry signals and screen orientation still invalidate it. With seed 0, the same cavalry fight went from 113 paints to 56. This includes the transition to Auto.

| Balanced at 1366 × 840, 4× Auto, seed 0 | Median | p95 | Longest | Gaps over 50 ms | New programs or pipelines |
| --- | ---: | ---: | ---: | ---: | ---: |
| WebGL 2 cavalry | 16.7 ms | 16.8 ms | 49.9 ms | 0 | 0 |
| Mounted passes in that fight | 16.7 ms | 16.8 ms | 16.9 ms | 0 | — |
| WebGPU Ashwing | 16.7 ms | 16.8 ms | 49.9 ms | 0 | 0 |

On seed 1, cavalry had 69 floor paints and a longest interval of 33.4 ms. Mounted passes still peaked at 16.9 ms. Ashwing had 12 paints and one interval of 50.1 ms in 36.2 seconds. Both runs held a median of 16.7 ms and p95 of 16.8 ms with no new programs or pipelines. Entry took 1.94–2.04 seconds for cavalry and 3.78–3.79 seconds for Ashwing across the two seeds.

On seed 0, Ashwing recorded 2,157 frame submissions over 36 seconds and 11 floor paints after handing control to Auto. These measurements describe individual runs and exclude GPU completion time. The earlier unseeded timing runs used other combat rolls. A busy browser or physical phone can behave differently. Keep the 50 ms threshold as a diagnostic and report outliers on other seeds.

With the development server running on port 5181, run the two commands sequentially. The optional seed replaces the random function only at the two practice entry points in the profiling browser. Omit it for normal rolls.

```powershell
node scripts/profile-cavalry.mjs Balanced 1366 840 --seed=0
node scripts/profile-ashwing.mjs Balanced 1366 840 --seed=0
```

#### Status badges on narrow screens

In desktop Edge at 390 × 844 on Performance, both fights paused during the first round. Three seed 0 replays of each fight put the longest intervals at 116.7–116.9 ms during Stonebridge Wall and 100.0–100.1 ms during Shield Bash. The browser trace showed GPU raster work. Hiding only the SVGs or removing shadows left the long cavalry pause. Using solid backgrounds for the small status badges let us keep the icons, outlines, stack counts and descriptions.

| 4× Auto, seed 0, after the badge change | p95 | Longest | Gaps over 50 ms |
| --- | ---: | ---: | ---: |
| WebGL 2 cavalry | 16.8 ms | 33.3 ms | 0 |
| WebGPU Ashwing | 16.8 ms | 83.3 ms | 1 |

One full replay per fight after the change. Ashwing's longest remaining interval occurred in round six during Stonebridge Wall. Check the first presentation of each effect and time to first order on a real phone. To repeat the desktop test, substitute `Performance 390 844` for `Balanced 1366 840` in the commands above.

### Ashwing’s board detail

The five vault GLBs have alternate triangle lists for the distant camera. The two versions share vertex attributes, textures, equipment and poses. Each battle owns its geometry switches. The Gallery and summon ceremony continue using full detail. See the [rebuild and review notes](model-review.md#ashwings-overhead-models).

| Character | Previous bytes | Packed bytes including both levels | Full triangles | Overhead triangles |
| --- | ---: | ---: | ---: | ---: |
| Aldric | 3,068,132 | 3,135,480 | 172,646 | 120,019 |
| Rowan | 10,816,460 | 7,689,968 | 288,774 | 130,148 |
| Gareth | 10,993,272 | 7,987,296 | 299,532 | 183,946 |
| Elara | 11,440,220 | 7,796,736 | 322,052 | 140,731 |
| Ashwing | 7,221,456 | 5,664,776 | 199,574 | 177,676 |
| Total | 43,539,540 | 32,274,256 | 1,282,578 | 752,520 |

Aldric already used Meshopt. Adding his overhead geometry cost 67,348 bytes. The party and dragon together use 25.9% fewer bytes. These measurements precede Rowan’s texture comparison below. The five zoom cycles on WebGPU held at 44.12 MiB of tracked buffers after the first zoom from 37.35 MiB.

One paired desktop Edge replay using `node scripts/profile-ashwing.mjs Balanced 1366 840 --seed=0 --detail` measured the whole scene including effects and shadows. Mean triangles submitted per frame fell from 2,791,955 to 1,724,473. Peak tracked WebGPU buffer allocations went from 41.6 to 37.5 MiB. These counts exclude textures. Both runs averaged 757 draws, 16.8 ms p95 frame interval and one 50.1 ms gap. Entry took 2.97 seconds before and 3.07 seconds afterward. The reduced geometry saved GPU work at this resolution without a measured frame rate or startup improvement.

At 1366 × 840, zooming in and out twice changed the largest indexed draw between 166,410 and 451,800 indices in both renderers. In addition to manual zoom, switching depends on rendered pixels per world metre and the close-up camera. There is a gap between entry and exit thresholds so minor camera motion does not repeatedly change detail. Check peak memory after visiting both levels and test sustained play on phones.

### Rowan’s battle textures

Rowan’s face and brocade are external to her GLB. The model still references the original PNGs through standard image URIs. The optional KTX2 path in each image’s extras contains pre-encoded BC7 blocks. Both WebGPU and WebGL 2 can upload them directly on supported hardware. The runtime checks the active device or canvas. A missing or unreadable KTX2 falls back to the corresponding PNG independently. Gallery, Knights and summons keep the PNGs. The model download pack includes both formats so that switching renderer does not require another online session.

| Map | Size | Levels | PNG file | KTX2 file | RGBA8 mip bytes | BC7 mip bytes |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Complexion | 1024 × 1024 | 11 | 1,369,509 | 1,398,560 | 5,592,404 | 1,398,128 |
| Brocade | 512 × 768 | 10 | 600,426 | 524,720 | 2,097,148 | 524,320 |

The GLB alone is 5,720,012 bytes. Loading Rowan for combat on a BC7 device uses 7,643,292 bytes across three files, down from 7,689,968 bytes in the original single file. Downloading all formats in advance costs an additional 1,923,280 bytes compared with the PNG path. Count sidecars separately in `node scripts/roster-audit.mjs`.

Desktop Edge uploaded sRGB BC7 with both renderers. The two mip chains total 1.83 MiB versus 7.33 MiB for sRGB RGBA8. These are payload estimates from the actual formats, dimensions and level counts. They exclude driver padding, other textures, staging buffers and geometry. Six fresh WebGPU browser sessions on the local server alternated the original embedded model and the new files. Time from Enter the vault to the first move had medians of 3.15 and 3.08 seconds respectively. The original ranged from 3.136 to 3.419 seconds and the compressed version from 3.046 to 3.121 seconds. Three runs per version cannot predict remote latency or physical phone behavior.

The fallback Gallery sheets matched the five original files exactly. In an isolated viewer using the combat textures, every channel of every JPEG turntable sheet had an RMS difference below 0.86 on a 0–255 scale. Those averages include the background. Inspect the skin and stitching directly as well. See [the rebuild notes](model-review.md#rowans-compressed-textures).

## Aldric’s body rig

Aldric is the first body rig. His 14 Blender body bones preserve all equipment pivots beneath Root. The tabard follows both thighs, the breeches bend into the knees, and chain sleeves span shoulders, elbows and wrists. Plate, blade, gauntlets and shield stay rigid. The existing four cape bones now drive both the brocade and its gold trim. These changes apply to ID 0 only.

The five body actions cover guard, march, strike, brace and recovery. Guard blends out during a run or attack. The march samples the same distance as the boot solver, including on the way back. Strike and brace land their frame 13 keys when the battle clock reaches 53%. Recovery starts at contact. Procedural stance, equipment fitting, directional reaction and foot placement still run. The three cape actions have independent weights per knight.

Use `node scripts/profile-ashwing.mjs Balanced 1366 840 --seed=0 --detail --speed=4` on the development origin. Repeat with `--speed=1`. The timer starts after choosing automatic orders and ends at the reward screen. These are local desktop browser submission intervals. They exclude GPU completion time and cannot predict phone performance.

| Aldric | GLB bytes | Full triangles | Overhead triangles |
| --- | ---: | ---: | ---: |
| Cape pilot with board detail | 3,135,480 | 172,646 | 120,019 |
| Guardian body rig | 3,151,348 | 173,158 | 127,599 |

The 512 new triangles are mail. The overhead increase also includes the weighted cape border, which keeps its full indices at both distances to avoid cracks. At 4× the original and new runs both recorded a median of 16.7 ms and p95 of 16.8 ms, one interval above 50 ms and no new pipelines during Auto. Average submissions rose from 757 to 759 draws and from 1,724,474 to 1,739,740 triangles. Peak tracked buffers rose from 37.5 to 37.9 MiB. Texture memory is separate.

At 1× the new rig completed 139.2 seconds of Auto with 8,343 sampled frames, 16.7 ms median, 16.8 ms p95 and no intervals above 50 ms. The two initial 4× recordings differed by 581 ms on time to first order. Six fresh Edge launches alternated only the GLB under the same runtime. Three first orders with the prior GLB took 3.377, 3.385 and 3.302 seconds. The new one took 3.313, 3.435 and 3.464 seconds. The median difference was 58 ms. This small overlapping sample cannot establish the cost across devices.

## Rowan’s bow

Rowan is the second knight with a body and mantle rig. Four new action tracks cover a light march, guard, draw and release. Three additional clips move the cloak. Both knights retain their 15 original named pivots. The hands, armor and weapons remain rigid attachments. The game places the wrists after grounding the feet. This keeps the pulling hand near the arrow’s nock when a different bow changes string depth.

The shot follows normalized combat time. The arrow appears on the string at 9.8%, the release sound plays at 23%, and the point reaches the target at 53%. The riser turns to keep 44 mm of lateral offset from the shaft. Each string half keeps its own length as the limbs bend. The awakened five-arrow attack splits after the string straightens. Arrow paths and hand placement depend only on the current pose, so skipped frames and interruptions do not require playing a previous release.

In Ashwing’s vault, manual Piercing shot after moving to D3 produced 39 visible arrow samples at 1×, 20 at 2× and nine at 4×. These counts depend on the display. The tests check contact, clearance, impact and interruption independently of frame count. During inspection the leading boot initially floated by up to 65 mm. After correcting the pelvis against both sole contacts, the largest absolute floor offset rounded to 2 mm in six sampled poses. This is a check of the lowest vertex on each boot. It does not measure sideways drift.

| Rowan | GLB bytes | Full triangles | Overhead triangles |
| --- | ---: | ---: | ---: |
| Compressed texture pilot | 5,720,012 | 288,774 | 130,148 |
| Body, cape and ranger actions | 5,753,796 | 289,286 | 149,572 |

The external KTX2 and PNG maps did not change. The new overhead count includes the full weighted border. The base mesh uses the lossless Meshopt packer to preserve the original eye rings. See [rebuild and review notes](model-review.md#rowan--drawing-the-bow).

### Ranger performance checks

WebGPU Ashwing replay with seed 0, speed 4× and the same move, shot and Auto orders as the Aldric test. Both runs submitted 2,159 frames over 36 seconds. Neither recorded a gap above 50 ms or new pipelines during Auto. A 50 ms maximum still leaves room to improve. Desktop Edge ran both viewports. The phone-sized test cannot establish performance on physical phones.

| Preset and viewport | First order | Median | p95 | Mean draws | Mean triangles | Peak tracked buffers |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Balanced 1366 × 840 | 3.444 s | 16.7 ms | 16.8 ms | 761 | 1,783,382 | 38.6 MiB |
| Performance 390 × 844 | 2.832 s | 16.7 ms | 16.8 ms | 749 | 1,770,840 | 38.6 MiB |

Compared with the Aldric-only desktop replay, the mean rose by two draws and 43,642 triangles. Tracked buffers went up by 0.7 MiB. Lowering the cost of the weighted borders is a candidate for another geometry pass. Avoid simplifying through skin seams.

The separate Grand valley profile entered in 997 ms on Balanced at 1366 × 840. River p95 was 33.4 ms and overview p95 was 33.5 ms. The valley submitted zero frames behind party selection and when paused. After resuming it submitted 75 frames in the 2.5 second sample.

## Gareth and the moving capes

Gareth has 14 body bones, four mantle bones and seven Blender actions. AxeGuard and AxeMarch respond to the idle and movement clocks. AxeChop reaches its midpoint on the damage frame. AxeRecover has a separate weight for basic and special attacks. The wrist solve includes hip rotation and the original grip angle. The levelled soles preserve the upper-body aim. See the [rebuild and review notes](model-review.md#gareth--one-handed-axe).

The board packer now includes the four-bone cloak fabric and gold trim. It expands each vertex’s sparse list of bone IDs and weights into the same four channels before simplifying. This keeps changes in the fold weights in the error calculation. Both detail levels use the same vertex attributes and each recruit retains an independent skeleton. Zoom and close shots still select the full geometry.

| Knight | Previous GLB bytes | New GLB bytes | Previous board triangles | New board triangles | New full triangles |
| --- | ---: | ---: | ---: | ---: | ---: |
| Aldric | 3,151,348 | 3,192,656 | 127,599 | 108,684 | 173,158 |
| Rowan | 5,753,796 | 5,793,928 | 149,572 | 130,646 | 289,286 |
| Gareth | 7,987,296 | 8,064,468 | 183,946 | 184,442 | 300,044 |

Together these three GLBs cost 158,612 additional bytes and submit 37,345 fewer triangles per overhead pass. Rowan’s external texture files are unchanged. Gareth’s new sleeves add 512 triangles in full detail.

Two local WebGPU Ashwing replays in desktop Edge on Balanced at 1366 × 840, seed 0 and 4×, reached first order in 4.316 s and 3.504 s. Both recorded 16.8 ms p95, 763 mean draws and 38.9 MiB peak tracked buffers. Mean submitted triangles fell from 1,783,382 to 1,708,169 and 1,707,389. The longest gaps were 50.2 ms and 49.9 ms. The 390 × 844 Performance run in desktop Edge recorded 3.112 s to first order, 16.8 ms p95 and one 83.4 ms gap. All three ran without new pipelines during Auto. Entry time and occasional stalls still need attention, including on physical phones.

## Elara’s staff

Elara completes the vault party’s first body animation pass. Ashwing still uses a separate procedural rig. The four heroes now have 30 Blender clips between them. The 14 body bones in Elara’s model move the robe, its gold hem and the lining under her armor. A second skin with four bones moves the embroidered cloak. The clasp stays at the shoulder. The original 15 socket translations match the prior export.

Light Bolt aims the staff forward, Sunlit Vow lifts it overhead and Seven Bells spreads both arms. The second beat hits release at 23% of an action and the fourth hits the health change at 53%. The light and spell trails start at the sun disc or the fitted weapon’s ornament. The tests sample each skill across its duration with the original staff, Vesper and three heirlooms. They check both boots, staff clearance above ground, grip-relative light position and return to the same release pose after movement. These checks do not model flexible fingers or collision between every layer of fabric.

The original mesh had 322,052 triangles in full detail and 140,731 overhead. The animated version uses 322,564 and 141,240. The extra lining accounts for 512 triangles in full detail. See the [Blender and texture rebuild notes](model-review.md#elara-and-ashwings-party).

## Ashwing and party textures

The four cloaks, Rowan’s complexion and Ashwing’s wing membrane now support direct BC7 uploads in WebGPU and WebGL 2. Compare the [first two maps](#rowans-battle-textures) with these four additions. The PNG fallbacks match the original embedded images byte for byte.

| New map | PNG bytes | KTX2 bytes | Decoded RMS error on a 0–255 scale |
| --- | ---: | ---: | ---: |
| Aldric’s cloak | 607,918 | 524,720 | 0.889 |
| Gareth’s cloak | 613,268 | 524,720 | 0.882 |
| Elara’s cloak | 689,466 | 524,720 | 1.220 |
| Ashwing’s wings | 576,973 | 524,720 | 0.621 |

Counting the changed GLBs and their selected textures together, the compressed path saves 284,692 bytes relative to the previous build. This includes Elara’s new skeleton and actions. PNG-only clients transfer 104,053 additional bytes. Keeping both formats for offline switching costs 2,202,933 additional bytes. The four new 512 × 768 maps with mipmaps require about 2 MiB of BC7 blocks compared with about 8 MiB for RGBA8. These are storage estimates for the maps alone. Driver allocations, cached variants and temporary decode buffers can differ.

### Elara and texture performance checks

Desktop Edge, local WebGPU Ashwing replay, seed 0, speed 4×. The profiles use the same move, shot and Auto orders as the previous party. They cover the animation, cloak adjustment and six BC7 textures. The later change to detect BC7 with Rowan absent affects other parties.

| Preset and viewport | First order | Median | p95 | Longest interval | Mean draws | Mean triangles | Peak tracked buffers |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Balanced 1366 × 840 | 3.790 s | 16.7 ms | 16.8 ms | 66.8 ms | 765 | 1,709,197 | 39.6 MiB |
| Performance 390 × 844 | 3.035 s | 16.7 ms | 16.8 ms | 50.0 ms | 753 | 1,696,768 | 39.6 MiB |

Neither run created new pipelines during Auto. One desktop interval exceeded 50 ms. Peak tracked buffers increased by 0.7 MiB compared with Gareth’s build. These counters exclude texture memory. The narrow window still used the desktop GPU.

### Raider on the Cinder trail

The Raider appears in both guard waves on the way to Ashwing. His body and mantle use independent skeletons and seven clips. The [model review](model-review.md#raider--cinder-trail) covers the Blender source and grip checks. Practice at `#ashwing` goes straight to the dragon, so use a campaign dragon hunt to see him.

| Raider | Before | With the new rig |
| --- | ---: | ---: |
| Full triangles | 264,958 | 265,470 |
| Board triangles | 264,958 | 174,987 |
| GLB plus the selected texture, BC7 | 9,388,092 B | 7,201,604 B |
| GLB plus the selected texture, PNG | 9,388,092 B | 7,246,715 B |

The new GLB is 6,676,884 bytes. The local BC7 cloak uses 524,720 bytes and its fallback uses 569,831 bytes. The board cuts 34.1% of the new full triangle count, including 11,258 triangles in the short cloak. These are geometry and file sizes. The effect on frame time varies with the rest of the scene.

The campaign browser tests cover WebGL 2, WebGPU, device interruption and the narrow reduced-motion layout. The texture checks use a party without Rowan, including a corrupt Raider KTX2 response. Only the affected cloak requests a replacement PNG on a BC7 device.

### First WebGPU frame in dragon hunts

The first scene draw submits materials, lights, shadows and effect probes. Returning from the draw can leave work in the GPU queue. The battle now keeps the loading screen up and the fight clock stopped until that first submission completes. It waits once per WebGPU battlefield. Portrait view, WebGL 2 and subsequent animation frames have no extra wait. The overlay still offers **Use portraits**. Device loss switches to the existing WebGL recovery path.

Measured on desktop Edge with the production build, Balanced, 1366 × 840, WebGPU, 4× Auto, the Ember Grand hunt with a level 45 starting party from `e2e/vaultCampaign.spec.ts`. On each animation callback following a queue submission, record the wave, surface, presence of the loading overlay and elapsed wall time. These intervals include browser scheduling and are not GPU execution timings.

| Run | Startup interval | Overlay at start of interval | Longest subsequent interval within wave 1 | Longest in wave 2 | Longest in wave 3 |
| --- | ---: | --- | ---: | ---: | ---: |
| Before | 2,088 ms | Hidden | 53 ms | 159 ms | 26 ms |
| First repeat | 2,430 ms | Visible | 71 ms | 173 ms | 24 ms |
| Second repeat | 2,045 ms | Visible | Under 50 ms | 229 ms | 28 ms |

Both repeats had a 16.7 ms median per wave. The change addresses the timing of the handoff to play. There is no measured reduction in time spent loading. Three new render pipelines appeared during the approach to Wyrm gate in both repeats. Check the cost of the new materials and geometry separately before choosing what to prepare earlier. The scripted delayed-queue check in `e2e/vaultGPU.spec.ts` holds the loading screen, releases the frame and issues the first manual order.

### Wyrm gate crossing

The first campaign draw prepares the four guards due at the second gate below the camera and outside the shadow view. It also includes the far torch, which has its own flame clock, and the first spell's gem, circle and lines. The first draw shares the battle's geometry and lighting. It never advances combat. The gate guards return to their hidden state before play, including when a device fails. Vault practice skips the guards. WebGL 2 uses its existing scene compilation.

Desktop Edge, local production build, Balanced, WebGPU, 1366 × 840, 4× Auto, Ember Grand dragon hunt. Record the wall time on animation callbacks following a GPU submission in the same browser session as the hunt. Read the wave and loading overlay on each callback. These are individual runs on one desktop.

| Preparation before play | First visible battle sample after page reload | Longest wave 2 interval | Longest wave 3 interval |
| --- | ---: | ---: | ---: |
| Previous build | 6.01 s | 211 ms | 32 ms |
| Guard meshes | 6.25 s | 147 ms | 34 ms |
| Guards and both torches | 6.37 s | 23 ms | 37 ms |
| Guards, torches and spell effects | 6.51 s | 20 ms | 32 ms |

The last run had a median interval of 16.7 ms per wave. The loader did more work up front. Initial GPU buffer requests grew from 51.45 MB to 61.68 MB. This counts requested buffer sizes, excluding textures, and does not measure resident memory. In the previous build one frame during the march requested 812 buffers totalling 7.04 MB. The new build requested no buffers in that part of the trace. The first wave still had a 58 ms gap after the overlay disappeared.

Run the WebGPU Grand hunt in `e2e/vaultCampaign.spec.ts` to check the actual crossing for late torch compilation and buffer allocations over budget. The browser test checks submissions and resources, leaving frame timing to separate performance runs. Check `tests/gateEntrance.test.ts` for scene restoration on failure and the workshop test in `e2e/vaultGPU.spec.ts` for duplicate rendering. Repeat on physical mobile hardware before extrapolating these timings.

### Wyrm gate in portrait

In the 390 × 844 Performance layout, the smoke above the torch sits outside the opening view. It originally needed two more render pipelines during the march even after the flames were prepared. The first draw now includes the smoke too. In a separate pair of desktop Edge runs with the portrait layout, the longest wave-two interval changed from 254.6 ms to 22.1 ms. The first visible sample after reload moved from 5.51 s to 5.74 s. The median for all three waves stayed at 16.7 ms. The portrait and landscape WebGPU campaign tests now check both kinds of torch material and verify the saved reward. These measurements use a desktop GPU.

### Outlaw and Blackguard at the first gate

In a Kingdoms dragon hunt the Outlaw draws from a crouch while the Blackguard advances behind his shield. Watch the opening wave from the side for the release and from the front for the brace. Ashwing practice skips the guards. The [Blender review](model-review.md#outlaw-and-blackguard-on-the-cinder-trail) covers weapon contact, the cloth and all 15 existing pivots on each model.

| Guard | Previous GLB bytes | New GLB plus BC7 cloak bytes | Full triangles | Overhead triangles | Animation clips |
| --- | ---: | ---: | ---: | ---: | ---: |
| Outlaw | 5,863,124 | 4,677,188 | 148,196 | 96,342 | 7 |
| Blackguard | 4,274,032 | 3,256,084 | 137,474 | 99,963 | 8 |

These are file sizes before HTTP compression. Devices using a PNG for each cloak load 4,703,039 and 3,319,585 bytes respectively. The two guards together use 31% fewer triangles at board distance. The roster audit now counts seven characters with two skins each, 52 clips, eight Meshopt models with overhead detail and nine KTX2 maps across 68 GLBs.

Local production build, desktop Edge, WebGPU, 4× Auto, Ember Grand hunt. Measure intervals between animation callbacks following GPU submissions. Timings below are single runs. The first interval that crosses from the loading overlay into combat includes scene preparation. It is excluded from in-play peak checks.

| View | Reload to first visible battle sample | Wave 1 / 2 / 3 p95 in ms | Wave 2 / 3 peak in ms |
| --- | ---: | --- | --- |
| 1366 × 840 Balanced | 6.43 s | 17.7 / 17.5 / 17.5 | 34.6 / 32.6 |
| 390 × 844 Performance | 5.44 s | 17.6 / 17.5 / 17.4 | 20.0 / 33.3 |

Median time was 16.7 ms in each wave. Neither run showed an interval over 50 ms between visible combat frames. The earlier first-wave stall needs more samples. The narrow view ran on the same desktop GPU. Repeat on physical mobile hardware before setting a mobile budget.

### Cinderclan on the dragon approach

Bog Skulker fights in both guard waves and Vorga in the second. All five humanoid guards approaching Ashwing now have body and mantle animation. The wyvern still uses its procedural wing and tail controls. The [Cinderclan review](model-review.md#cinderclan-guards) covers the different body sizes, bowstring, sun shield and the Skulker’s scarf.

| Guard | Old GLB bytes | New GLB plus BC7 cloak bytes | Full triangles | Overhead triangles | Animation clips |
| --- | ---: | ---: | ---: | ---: | ---: |
| Bog Skulker | 4,811,408 | 4,037,072 | 138,898 | 80,531 | 7 |
| Vorga | 7,726,884 | 5,848,452 | 245,012 | 134,514 | 8 |

The two models use 44% fewer triangles at board distance, and their combined files with BC7 cloaks are 21% smaller than the starting files before HTTP compression. PNG clients load 4,003,729 and 5,912,881 bytes. The Skulker’s PNG is the smaller transfer. BC7 reduces the decoded texture size in GPU memory. Across 68 characters, the export audit finds 18 skins, 67 clips, 10 Meshopt models with overhead detail and 11 KTX2 maps.

Both production runs used Edge on the same desktop GPU with WebGPU and 4× Auto in an Ember Grand dragon hunt. Record the first visible sample after reload, then measure intervals between callbacks following GPU submissions. The median was 16.7 ms in each wave. These single runs include the normal variation in starting the browser and compiling shaders.

| View | Reload to first visible battle sample | Wave 1 / 2 / 3 p95 in ms | Wave 2 / 3 peak in ms |
| --- | ---: | --- | --- |
| 1366 × 840 Balanced | 5.15 s | 17.6 / 17.5 / 17.4 | 18.3 / 24.9 |
| 390 × 844 Performance | 4.69 s | 17.7 / 17.4 / 17.4 | 21.2 / 40.5 |

The desktop interval just after the first visible sample reached 49 ms. The largest narrow boss-wave interval coincided with 146 new buffers during the approach. Profile the remaining allocations on a phone. Narrow layout timings alone do not measure mobile performance.

## Roster delivery

The 68 source GLBs stay under `public/knights`. Both local play and Vercel run the same [packing pass](../scripts/deliver-knights.mjs). Production runs it once per build. Local Vite creates a model on request, reuses up to twelve recent results and checks the source timestamp on each request. The artwork worker hashes the final bytes for each path. The first visit after deploying a changed file needs a fresh download. Saves remain separate.

| GLBs only | Source bytes | Delivered bytes |
| --- | ---: | ---: |
| Gareth | 7,451,196 | 5,882,784 |
| Ashwing and the four vault knights | 28,128,992 | 22,661,072 |
| Entire roster | 531,685,072 | 329,883,084 |

The delivered files contain 67 clips and 18 skins across nine characters. Ten models refer to eleven external BC7 maps with PNG alternatives. Neither the external textures nor the shared paintings are included in these byte totals.

Every character has an overhead triangle list. Counting one instance of each character gives 16,693,154 triangles at full detail and 9,371,365 at board distance. This is a geometry count. Actual frame time also depends on how many characters are visible, their effects, shadow passes and screen coverage. Close cameras and the gallery keep the full index lists. The overhead copies reuse the original vertex data.

The Meshopt exponential filter uses a shared grid per attribute across all eligible meshes. The largest measured per-component differences were 0.00000191 metres for position, 0.00000191 in texture coordinates and 0.00003052 for normals. Face and helmet attributes keep the original precision, including the summoning relic match. The packer retains smaller source files such as Aldric’s existing Meshopt export.

### Checking a release

Run `npm run build`, then `node scripts/check-knight-delivery.mjs`. It checks every published GLB against the source, including attribute errors, rigs, clips, triangle winding, both detail levels and the worker manifest. Run `$env:OATHBOUND_BUILT='1'` in a fresh PowerShell session and then `node_modules/.bin/vitest.cmd run tests/models.test.ts` to exercise the exported models in the game loader. Use `node scripts/check-art-cache.mjs` to interrupt Gareth’s transfer and check recovery, corrupt data and repeat entry.

A local Edge rehearsal delayed just Gareth’s model by one second per decimal MB. Two source runs reached the fully visible actor at 10.43 and 10.25 seconds. The two delivered runs took 7.33 and 7.29 seconds. Other resources used the local server. These four samples include browser work and concurrent tests. They do not predict a production network or physical phone. The painted portrait stays interactive. A failed transfer or lost WebGL context offers **Retry 3D** without discarding the decision.

## Two-handed axe animation

Edric, the Dread King, Thorek and Vorn each add five body actions (guard, march, chop, cleave and recovery) and three mantle actions. Each Blender scene reopened with two armatures and eight actions. Shoulder keys drive the lift and tilt of the axe, the wrists reach for two points on one shaft and the feet stay planted. Heavy skills wind up farther than the basic chop. The blade points down at 53% of the action. The torso follows the keyed cleave even on a multi-target skill.

| Character | Built GLB bytes | Brocade PNG bytes | BC7 bytes | Lowest sampled axe clearance |
| --- | ---: | ---: | ---: | ---: |
| Edric | 5,857,740 | 615,281 | 524,720 | 26.3 cm |
| Dread King | 3,243,156 | 530,789 | 524,720 | 16.5 cm |
| Thorek | 5,150,332 | 620,501 | 524,720 | 9.4 cm |
| Vorn | 5,114,924 | 568,014 | 524,720 | 6.3 cm |

The stationary swing probe sampled the default weapon and boots every five percent and at impact. Both soles stayed within 2.4 mm of the floor. The earlier follow-through took Vorn's blade below the floor. Both dwarf rigs now stop earlier. The gallery adjusts its framing for the raised guard and wind-up. The [turntable review](model-review.md#two-handed-axes) covers the four models with and without helmets.

Across all 68 built GLBs, the audit counts 328,042,112 bytes, 26 skins, 99 clips, 16,695,202 full-detail triangles and 9,373,412 board triangles. Separate files for 15 maps across 14 models total 8,744,640 bytes in BC7 or 9,581,294 bytes as PNG. Count the selected textures as well as geometry when estimating a download. This does not measure frame rate.

`e2e/greatAxes.spec.ts` puts all four in a WebGL 2 field battle and takes Edric and Thorek through all three Ashwing waves on WebGPU. These are separate encounters. Use matched teams, maps and camera paths for renderer performance comparisons.

## Ironhold countryside

Local Edge, Balanced graphics, 1536 × 900. Open the painted map, switch to 3D, keep the initial camera and wait for settling. Counts include the WebGL 2 shadow pass. The two samples use different seeds and weather. Compare each row with its own earlier build.

| King's Road scene | Previous draws | New draws | Previous triangles | New triangles | Click to ready, three new runs |
| --- | ---: | ---: | ---: | ---: | --- |
| Epic · Irongate, all sites known | 235 | 191 | 787,933 | 717,234 | 1,284 / 1,278 / 1,298 ms |
| Grand · Gatehouse, day three, rain | 218 | 183 | 719,774 | 694,796 | 1,094 / 1,125 / 1,048 ms |

The first unbatched Epic pass reached 319 draws. After grouping scenery, the last 20 settled frames averaged 33.36 ms across both maps, close to the map’s idle frame limit. Initial earlier entry samples were 963 ms and 832 ms respectively. Entry appears slower and needs profiling. Buffer allocation requests through first view went from 12.92 to 13.20 MB on Epic and from 10.91 to 11.14 MB on Grand. These counts exclude textures and browser overhead. They do not measure retained memory or mobile performance.

Checked label-free views of all six openings and the North Crossing. Desktop and narrow browser scenarios toggled labels and captured the gold mine. The automated checks also cover unseen village borders, repeat tile visits, windmill phase, disposal and preservation of terrain IDs and movement costs across map sizes. Next, measure cold entry, long pans, repeated transitions and memory on physical devices.

### Valley entry and camera travel

The countryside first appeared slower to enter. The bulk of the measured delay occurred when drawing each material for the first time. The WebGL 2 renderer now submits the assembled valley's programs together before its first draw. The same renderer survives new orders and turn changes on a mounted canvas. Leaving 3D releases the detached canvas context when the browser supports explicit release. Shader diagnostics, shadows, vegetation, mesh density and the painted fallback remain enabled.

Balanced desktop Edge at 1536 × 900 on local Vite. Three fresh browser launches per row. The clock starts on the delivered **Explore in 3D** click and ends on the first composed frame's ready attribute. These measurements exclude the painted atlas opening, network delivery in production and display scanout. The earlier table used locator polling, so compare within this table.

| Scene | Previous entry in ms | With program batching in ms | With batching and terrain sampling in ms | Settled draws | Settled triangles |
| --- | --- | --- | --- | ---: | ---: |
| Epic · Irongate | 1493, 1365, 1387 | 595, 590, 571 | 487, 451, 456 | 191 | 717,234 |
| Grand · Gatehouse | 1214, 1191, 1282 | 529, 450, 433 | 333, 403, 336 | 183 | 694,796 |

The sampler shares interpolation weights for five fields at each vertex and caches the river level along a row. A separate comparison against the previous terrain code checked 118,440 fractional coordinates per Grand chapter, including map edges. Elevation, river level, light, tracks, crops and shelter matched on all 710,640 readings. The sampler returns a reusable record. Consume its values before the next read.

On Epic, each tour visits the rival capital and returns to Ironhold, then closes the valley. The travel guide pauses rendering. Only intervals within each flight count. The slower first draw of each pair took 112, 100 and 102 ms before the sampler and 106, 88, 93, 88 and 93 ms after. The five new p95 intervals between draw submissions ranged from 41 to 47 ms, with a worst interval of 83 ms. Smooth travel still needs work.

All five contexts reported loss on exit. The count of tracked objects accounts for both explicit deletes and whole context release. After forced collection on the painted map, the JS heap measured 46.6, 47.8, 48.5, 48.6 and 48.8 MiB. The listener count was 847 across the five visits. This short desktop test does not measure driver memory, physical phones or a full play session.

Run these in the development checkout with Vite serving port 5181. The travel test uses isolated browser storage. Set the TOURS environment variable to repeat more than five times.

```powershell
node scripts/profile-valley.mjs Balanced 1536 900 --epic --travel
node scripts/profile-valley.mjs Balanced 1536 900 --town
```

### Living coastlines

The playable grid stops half a cell beyond each outer centre. Streamed sea panels meet that boundary at both terrain detail levels. A river keeps its level as it flows into the surf. Frosthaven has ice shelves, Emberfen has glowing rock and the six campaigns each have their own coastal palette. The mist uses a repeating field in the grain texture’s alpha channel. Dark tiles use a neutral silhouette derived from the map seed. Sea panels and unscouted land are excluded from picking.

Seven focused checks in `tests/valleyCoast.test.ts` cover the three map sizes, the mouths of all six rivers, joins, navigation and disposal. Separate desktop Edge views checked corners, fog, multiple levels of detail and motion. The western sea changed between samples while playing, stopped with the pause overlay, resumed on dismissal and remained still with reduced motion.

Local Balanced Edge at 1536 × 900, same method as [the entry trial](#valley-entry-and-camera-travel). Three launches per case. The new scenery has a cost. These runs include first use of shaders and terrain generation and do not isolate either cost.

| Opening | Earlier median in ms | With coast in ms | Settled draws | Settled triangles |
| --- | ---: | --- | ---: | ---: |
| Epic · Irongate | 456 | 519, 573, 525 | 191 | 717,234 |
| Grand · Gatehouse | 336 | 417, 466, 403 | 186 | 718,604 |

The Epic opening is inland. Grand added three draws and 23,808 triangles. Four Epic camera tours recorded p95 frame submission intervals of 48, 42, 42 and 46 ms, with a worst interval of 117 ms. All four detached contexts closed with zero tracked GL objects remaining. Heap after forced collection went from 46.6 to 48.7 MiB and the listener count stayed at 847. Longer sessions and physical devices still need checking.

### Drake flight

Open [Scorching gale](http://localhost:5181/scripts/courtyard.html?dragon), [Black Ashwing](http://localhost:5181/scripts/courtyard.html?obsidian) or [Acid spray](http://localhost:5181/scripts/courtyard.html?mage) on the development server. Drag the attack clock in both directions. Check the thumb hooks, tongue, bend of the trailing tail, timing of the hind legs and the other wyvern at rest. In [the vault](http://localhost:5180/#ashwing), compare both cameras and check that the breath follows the moving jaw.

The Blender source is `art/ashwing.py` with `art/flight_rig.py`. Each creature has one skeleton, seven rays per wing, a continuous belly over ten tail bones, rigid plates and a separate jaw. Ashwing has 39 bones including front claws. Vesperwing has 37. The Roost, Tuck, Wingbeat and Brake actions share a clock with FurnaceRoar or VenomSnap. Procedural aiming, lift, bank, tail extension and the Downstroke shape still work alongside the clips. A creature shares its bone matrices across its own skins. Two wyverns never share the pose.

| Delivered model | Meshes before → after | GLB bytes before → after | Full → board triangles |
| --- | ---: | ---: | ---: |
| Ashwing and Black Ashwing | 109 → 73 | 4,093,644 → 4,426,252 | 199,070 → 177,172 |
| Vesperwing | 112 → 69 | 4,482,412 → 4,212,648 | 192,904 → 168,259 |

The two GLBs together grew by 62,844 bytes. Vesperwing now also loads a separate 524,720-byte BC7 membrane or 564,999-byte PNG on a cold visit. Both wyverns use one request. A corrupted compressed response retries as PNG. Ashwing already used its own external membrane. The build audit found 15 of 68 characters with authored skeletons, 109 clips and 16 BC7 maps across 15 characters. Mesh counts are asset measurements, not frame-rate estimates.

The Gallery turntables cover both profiles, the nape, eye-level views, the full figures and the rear edge of each membrane. The side view still foreshortens the far wing and the static camera can crop the tail tip at the edge of a bank. Use the action camera for the widest pass. The original illustrations, combat timing, target selection and damage rules are unchanged.

For both IDs run Blender 5.3 with the commands in the character skill, then `node scripts/board-models.mjs --write 16 64` and `node scripts/board-textures.mjs --write 16 64`. Check the editable scenes before copying from `.cache` into `art`. The external texture pass remaps both sparse index and value views when removing a PNG. Verify with `node scripts/turntable.mjs 16 64`, the built-model tests, `node scripts/check-knight-delivery.mjs`, and the Tower, courtyard and vault browser scenarios.

### Readable battle overlays

In [Ashwing’s vault](http://localhost:5180/#ashwing), pale blue outlines show movement. A small star means the unit can attack from that tile. A safe tile in attack range turns gold on hover or keyboard focus. Danger stays red, including when a strike is possible. The terrain marker stays in the corner.

Health, then visible status rows, take priority over floating numbers. Calculate the incoming badge count at contact to cover the paint before React commits it. Reserve the full rise of each label, keep it in place through small changes of pose, and measure text on a font or content change. If a column fills up, a label can move sideways. In a fully occupied field the solver chooses a low-overlap position. Keep text for spells independent of the adventure blessing buttons.

Edge desktop, seed 47, trial opening followed by Auto. Sample animation frames with visible impact text, including Elara’s four simultaneous effects. Compare floating text rectangles against each other and the HP and effect containers, counting intersections larger than two square CSS pixels. Container bounds include empty space. These figures measure screen layout, not frame rate or real phone performance.

| Viewport and speed | Visible frames | Text crosses HUD | Text crosses text | HP or effects cross |
|---|---:|---:|---:|---:|
| Original 1440 × 900 at 4× | 229 | 64 | 0 | 2 |
| Updated 1440 × 900 at 4× | 226 | 0 | 0 | 0 |
| Original 390 × 844 at 4× | 230 | 60 | 34 | 25 |
| Updated 390 × 844 at 4× | 230 | 0 | 0 | 0 |
| Updated 1440 × 900 at 1× | 317 | 0 | 0 | 0 |
| Updated 390 × 844 at 1× | 312 | 0 | 0 | 0 |

Neither 1× run showed a label or bar moving more than 24 CSS pixels between consecutive sampled frames. Repeat the crowded cast with `e2e/overhead.spec.ts`, the geometry cases with `tests/overhead.test.ts` and the full WebGPU inferno and rematch with `e2e/vaultGPU.spec.ts`. Check team recognition at normal distance separately.

### Company archers

Open the [archers’ practice battle](http://localhost:5181/scripts/courtyard.html?rangers) in the development server. Select each shot in turn. At 23% the nock leaves the string. The string clears before Finn’s short hop and Flamus’s higher vault. Isolde stays planted and follows the arrow with her bow arm. Their height comes from the fitted soles, so a change of boots should leave the landing on the floor. In the Gallery use a full-length view and an offensive skill. Healing gestures and reduced motion keep the simpler pose.

Each of the three new scenes adds four body actions and three cape actions. The build now contains 34 skins and 130 clips on 18 of 68 characters. The 68 delivered GLBs total 325,203,692 bytes. The twenty BC7 maps across eighteen characters total 12,242,080 bytes. Including those maps, the roster grew by 71,456 bytes from the previous release. These are asset sizes before transport compression. The PNG column gives the alternative for each archer when BC7 is unavailable.

| Archer | Close triangles | Board triangles | GLB bytes | BC7 bytes | PNG bytes |
| --- | ---: | ---: | ---: | ---: | ---: |
| Finn | 185,054 | 99,874 | 3,853,176 | 524,720 | 589,904 |
| Isolde | 315,026 | 147,803 | 4,857,780 | 1,923,280 | 1,924,062 |
| Flamus | 230,694 | 122,850 | 4,293,820 | 524,720 | 622,741 |

Run the [release checks](#checking-a-release) and `npx playwright test e2e/courtyard.spec.ts e2e/knightPaint.spec.ts`. Check the arrow at impact, scrub back to release and replay at 4×. The browser test allows fewer than one pixel in a thousand to change after rewind because the background can vary between identical poses. Model tests measure the actual hand, string, arrow and boots and check that switching gear releases the old bow without changing another archer. See the [turntable review](model-review.md#finn-isolde-and-flamus). Narrow browser checks do not measure physical phone performance.

### Roads and entrances

Hide map labels and follow the wheel tracks. On surveyed roads, cobbles lead into keeps and special venues. Scorched stone leads into the mouth of a dragon skull. The approach follows the same road cells as the campaign and stops at bridges and unseen cells. An isolated site never paints an unrelated road alongside it. See the [landmark guide](five-expansions.md#countryside-and-landmarks).

The Travel guide frames the horns and the tower crown with extra space on short screens. From a fully explored Grand Gatehouse campaign, select the lair, tower, arena and forge on the All sites page. Toggle the labels off, then on, and select each pin. Checked the resulting view at 1366 × 850 and 390 × 844. The guide regression checks the tower label and unchanged movement points.

The terrain packs crops or fog, elevation, wheel track intensity and the approach into four normalized signed 16-bit components. This preserves the previous eight-byte attribute. The first prototype had two extra bytes and a separate buffer per patch. Packing brought the active buffer count at the end of the Ironhold journey from 346 to 339. The test samples both terrain detail levels. The lair uses one shared mesh and the terrain grain. The eyes and magma follow the map clock, which stops in dialogs and with reduced motion. The picking ray also checks the actual skull and its outer rocks. It reads the live instance transform after culling so a returning player gets the correct gate. At 1024 × 666, four clicks on the rock beyond the original footprint now selected the lair, and the next point beyond the rock still selected the ground. Cull the skulls by district even when the map has fewer than 64 of them. Otherwise a single visible skull can submit every lair on the map in the color and shadow passes.

Compared ten shots with identical settings and hidden labels in Edge. In the 1024 × 666 Grand Ironhold opening, reported triangles changed from 724,764 to 725,276 with the same 188 draws. The Briarwatch lair close view changed from 496,740 to 501,768 triangles and 34 to 36 draws. Before district culling that shot used 521,412 triangles. The opening and lair respectively used 16 and 9 textures in both versions.

Run `npx vitest run tests/valleyRoads.test.ts tests/valleyGround.test.ts` and `npx playwright test e2e/valley3d.spec.ts e2e/estateYard.spec.ts`. For a camera journey in each campaign, run the following in PowerShell with the development server on port 5181.

```powershell
$env:TOURS = "1"
foreach ($chapter in 0..5) {
  node scripts/profile-valley.mjs Balanced 1536 900 --epic --travel "--chapter=$chapter"
}
```

One fresh Edge profile per campaign, Epic Irongate, Balanced at 1536 × 900. Continue includes the painted atlas and the automated click on Explore in 3D. Travel measures the interval between frame submissions while moving to gate 26 and back to 18. Times are milliseconds. These single runs cannot establish a stable speed ranking.

| Capital | Continue to first 3D frame | Explore to first 3D frame | Travel p95 | Longest interval |
| --- | ---: | ---: | ---: | ---: |
| Ironhold | 3,482 | 561 | 53 | 105 |
| Briarwatch | 3,466 | 567 | 38 | 97 |
| Frosthaven | 3,497 | 624 | 40 | 68 |
| Starfall | 3,455 | 567 | 56 | 80 |
| Copperhall | 3,590 | 546 | 43 | 84 |
| Emberfen | 3,505 | 553 | 42 | 94 |

All six detached contexts closed with zero tracked GL objects. A separate three-journey Ironhold run recorded 43, 46 and 42 ms p95. The listener count stayed at 847. Heap after collection rose from 46.6 to 48.7 MiB. Check longer sessions, repeat Starfall on additional seeds and measure actual phone and laptop hardware. The comparison still needs player recognition checks with labels hidden.

### Starfall camera pacing

The guide moves the camera to a new map position without starting a march. The renderer previously kept its slower idle cadence even on a long flight. For a canvas at least 800 CSS pixels wide on Balanced or Cinematic, use the riding cadence while the distance remaining along the two horizontal axes exceeds 0.05 map units in total. Small residual corrections and stationary scenery return to the idle cadence. Castle survey mode, reduced motion, Performance and narrow maps retain their previous scheduling.

Repeat this desktop Edge test on the development server. Use the same two seeds and resolutions when comparing changes. The default seed remains Irongate.

```powershell
$env:TOURS = "4"
foreach ($s in "Stormwatch", "Briarleaf") {
  $env:VALLEY_SEED = $s
  node scripts/profile-valley.mjs Balanced 1536 900 --epic --travel --chapter=3
}
```

Each trip measures two flights of 1.8 seconds and excludes the open guide. Intervals measure the time between the last WebGL submissions of successive frames, including time spent waiting for the next update. They do not measure display latency or GPU execution time.

| Starfall seed | Previous p95 per trip (ms) | Updated p95 per trip (ms) | Frames per trip before → after | Longest interval before → after (ms) |
| --- | --- | --- | --- | --- |
| Stormwatch | 47, 48, 43, 47 | 35, 35, 34, 34 | 106–111 → 136–147 | 107 → 123 |
| Briarleaf | 47, 43, 57, 56 | 34, 34, 34, 34 | 106–110 → 143–145 | 103 → 115 |

Both maps drew more frames during flight with the same final draw and triangle counts. The longest single interval grew in both samples. Investigate terrain changes during travel and test power use on laptops before considering more devices. Each detached context released all tracked resources. After forced collection, heap usage from the first to the fourth trip grew from 46.2 to 48.2 MiB on Stormwatch and 45.9 to 47.8 MiB on Briarleaf. The last two readings were unchanged on each map. Longer sessions still need testing.

### Streaming terrain on a long flight

A Starfall trip from keep to keep can cross over 100 cells between frames. Instrumenting the map update on Briarleaf showed 108 ms of terrain work in a 131 ms frame. During fast movement the renderer now samples new ground twice per cell, preserving the original edge anchors, road and fog data, water, trees and buildings. A tile that leaves the view drops its outstanding work. As the destination approaches, the nearest tiles recover their full geometry first. One eight-sample tile or four four-sample tiles fit in one draw cycle. The same mesh receives the new geometry, keeping the pick targets intact. The direct and reduced-motion views start with the usual full detail.

Repeated the [two Starfall journeys](#starfall-camera-pacing) with the same four round trips on each Epic map, Balanced, desktop Edge at 1536 × 900. Each row gives the worst measurement across those trips. First submission measures the time from choosing a destination to submitting the last draw call of its first frame. The interval column excludes that first frame.

| Seed | First submission before → after | Longest interval before → after | Final p95 range | Final draws and triangles |
| --- | --- | --- | --- | --- |
| Stormwatch | 110 → 49 ms | 123 → 57 ms | 34 ms | 152 / 381,655 |
| Briarleaf | 104 → 55 ms | 115 → 58 ms | 34 ms | 162 / 523,783 |

All eight detached contexts released their tracked GL objects. Heap after collection from the first to last trip went from 46.3 to 48.2 MiB and 45.7 to 47.9 MiB. On a separate 1366 × 820 paused, fully surveyed map with zoom set to 46, the two trips finished restoring terrain by about 0.6 seconds instead of 2.3–2.5 seconds with one distant tile per draw.

Compared six stopped views across Ironhold, Frosthaven and Starfall, covering both ends of a crossing with limited and full exploration. Draw and triangle counts matched. At most 36 pixels of a 1050 × 670 frame changed by more than ten channel values. Run `npx vitest run tests/valleyTravel.test.ts` to check the restored vertex buffers, target identity, work budget, fog and cancelling a flight. Check slower devices and longer journeys separately.

### Rival citadels

The six campaign opponents have [distinct keeps](five-expansions.md#countryside-and-landmarks) with a drawbridge, dressed stone, a rear guardhouse and lit windows. Reuse the map's instanced shapes and add an unlit batch for the lights. The local capital still uses its own building and repair system. The enemy keep uses only the visible site's repair flag. The right tower and banner leave with the wall, then return after repairs. A remembered but unobserved keep shows the undamaged silhouette.

Inspect the opposing keep from the Travel guide on a scouted Grand map, turn the camera to the rear and change Map labels. Check all six chapters, then check Lethwyn at 390 × 844 and 1366 × 850. The old close framing cut off the peak. The comparison below includes a wider camera above the rival capital, so its counts include the extra ground in view.

| Grand, Briarleaf, 920 × 720 | Previous draws → new | Previous triangles → new |
| --- | --- | --- |
| Highcastle | 34 → 41 | 315,065 → 363,607 |
| Briar Hold | 34 → 43 | 378,768 → 387,824 |
| Winter Throne | 29 → 38 | 344,568 → 390,986 |
| Lethwyn Palace | 35 → 42 | 326,866 → 356,000 |
| Durgrim’s Keep | 34 → 39 | 274,269 → 307,359 |
| Basalt Citadel | 29 → 34 | 248,419 → 264,201 |

The number of textures in these views stayed at nine or ten. A repeat of the eight Starfall Epic journeys with the new citadels measured a 34 ms p95 interval on each trip, with the largest single interval at 43 ms. The longest wait from the guide click to the first submission was 70 ms. That sample includes a cold entry where the home kit was still loading at the first valley frame. All eight detached contexts released their tracked GL resources. These desktop runs do not establish phone performance.

Run `npx vitest run tests/rivalCitadel.test.ts tests/capitalRepairs.test.ts` to compare uncoloured silhouettes and check a damaged wall through both dawns and the end of repairs.

### The original company

Every model from ID 0 through 18 now uses authored animation. In the [local rehearsal](http://localhost:5181/scripts/courtyard.html?company), look for Osric driving his right shield, Imani lifting a hand through Healing rain, Corvin swinging outside his visor, Darius cutting over his shield, Seraph rising and spreading her arms, and Malrec drawing witchfire towards his chest. Both companies start with two wounded fighters so the healers have targets. This fixture uses the regular battle renderer and never opens a campaign save.

The six packed Blender scenes add twelve skins and 47 clips. Each has a body rig and a separate four-link cloak. Corvin has four body actions, the others have five, and each has three cloth clips. The 68 production models now contain 46 skins and 177 clips on 24 characters. All have Meshopt and overhead geometry. The audit counted 16,698,802 full-detail triangles and 9,379,196 board triangles. Only the six new brocades moved to external maps in this pass.

| Files | Previous bytes | Current bytes |
| --- | ---: | ---: |
| 68 GLBs | 325,203,692 | 322,053,824 |
| Optional BC7 textures | 12,242,080 | 15,390,400 |
| GLBs plus BC7 | 337,445,772 | 337,444,224 |

These totals exclude transport compression and shared plates. Devices without BC7 use 17,009,256 bytes of PNGs in place of the BC7 set. Animation coverage increased with essentially flat combined file size. Test memory and frame times on physical devices separately.

For the next staff, measure the centre of its gem from GripL. Use the same point for the glow and the start of the bolt. Check the original and a replacement in the fitting room. Keep Seraph’s lift relative to the measured soles and check both land together after the spell. For right-handed shield users check the direction of the shield face and the position of the free hand. In combat, layering a second generic taunt over Osric’s lunge used to tip the shield past its target.

### Elven archers

Play `/scripts/courtyard.html?elves` in development. Lethiel crouches, Faelar draws wide, Vaelis aims high and Aelthorn leans into the arrow. Leave Aelthorn in the last slot of the opposing party so he survives the opening volley. Pause and rewind each shot and compare with the Gallery skill preview in battle stance. The [turntable notes](model-review.md#elven-archers) cover the remaining rigid hair and finger motion.

Each scene has four body actions and three cloak actions. The raised laurel and crystal follow the cloak weights. Use the head position for the hand anchor and keep the string and nock together when a fitted bow replaces the original. The solver now retains a single private copy of a mixed bow and string mesh. Check two simultaneous users and toggle heirloom equipment before replay.

Rear boot tilt in degrees at release during development, measured from the elevation of the lower leg mesh’s forward axis after stance and foot planting, with default weapons. These compare the first and final versions of the new rig.

| Archer | First pose | Wider stance |
| --- | ---: | ---: |
| Lethiel | 29 | 5 |
| Faelar | 25 | 8 |
| Vaelis | 23 | 6 |
| Aelthorn | 29 | 12 |

The production audit counted 54 skins and 205 clips on 28 characters. All 68 GLBs retain Meshopt and overhead geometry. Combined GLBs and BC7 maps increased by 26,660 bytes. The PNG fallback set is 19,464,605 bytes. These are file sizes before transfer compression.

| Files | Previous bytes | Current bytes |
| --- | ---: | ---: |
| 68 GLBs | 322,053,824 | 319,981,604 |
| Optional BC7 textures | 15,390,400 | 17,489,280 |
| GLBs plus BC7 | 337,444,224 | 337,470,884 |

### Stalled Gallery downloads

A hosted Gallery run waited more than 35 seconds on Eirwen. A fresh browser loaded the same model successfully. The cause of the initial stall remains uncertain. The worker now retries after 10, 18 and 30 seconds of inactivity on successive attempts. Incoming bytes reset the clock, so a large model can take longer. The expected size bounds the read buffer. Only complete files that match the release digest are served and cached. The Gallery keeps the illustration available and offers **Retry 3D** after a failure.

After a build, run `node scripts/check-art-cache.mjs` on a disposable origin. It checks a stream that stops after 20 KB, a 12-second stream with progress at six seconds, two simultaneous requests for Eirwen, corruption, HTTP failures, a broken connection and repeat visits. Run the separate Gallery retry test against the dev server to exercise the button without the worker's automatic retries.

### Memory across Gallery chapters

The Gallery used to retain every decoded GLB and shared portrait sheet until a page reload. The character cache now keeps up to six recently requested models on desktop, or four if the initial viewport is at most 760 CSS pixels wide. An active scene or pending download can exceed that limit. Three seconds after the final scene or pending load releases its reservation, the idle cache shrinks to two. This lets a player switch to artwork and back without loading the same character again.

Reserve the complete roster with `retainKnights` before starting independent requests for a scene. Release it on cancellation or teardown. A per-model request protects the template while the GLB and paint load. A separate scene reservation covers slower downloads such as battlefield maps. This includes later waves, duplicate summons and the additional Aldric needed for an awakened pyre. Trimming drops references. It never calls dispose on geometry or materials shared by a live clone. Renderers keep their existing teardown.

Run `node scripts/check-gallery-memory.mjs --all` against the local Vite server. Add `--narrow` for 390 × 844, `--once` for one pass, or omit `--all` for repeated elven visits. Set `GALLERY_URL` to compare a different server with the same roster. The probe checks every named Blender model in battle stance, collects garbage twice at each sample and records V8 backing storage, heap, DOM nodes and event listeners. These are point samples in desktop Edge. GPU memory, process memory, transient peaks and physical phone performance need separate measurements.

| Chapter reached in a single desktop session | Previous MiB | First pass MiB | Second pass MiB |
| --- | ---: | ---: | ---: |
| Humans | 134.5 | 63.6 | 63.6 |
| Elves | 218.6 | 68.2 | 68.2 |
| Dwarves | 327.4 | 77.1 | 77.1 |
| Goblins and hobgoblins | 402.2 | 62.5 | 62.5 |
| Monsters | 436.2 | 59.3 | 59.3 |
| Elemental mages | 457.7 | 57.9 | 57.9 |

At 390 pixels the largest sample across six chapters was 61.2 MiB after the dwarves. The sample after the mages was 50.0 MiB and the sample in artwork was 38.2 MiB.

The previous build at `96ad4db` retained 456.2 MiB after one full pass and switching back to artwork. The updated build retained 38.2 MiB after two passes and switching back. At the end of each pass the listener count was 360. DOM nodes rose from 606 to 621. Investigate longer cycles before drawing conclusions about extended sessions.

In a separate two-pass check of the 13 elves, desktop backing storage fell from 112.8 to 68.2 MiB, and at 390 pixels it fell from 112.8 to 53.2 MiB. Both returned to 39.1 MiB in artwork. The second pass took 7.9 instead of 6.2 seconds on desktop, and 7.9 instead of 6.8 seconds at 390 pixels. Those times include fixed waits in the test. Recreating distant models costs time even when their files are local.

After a build, `node scripts/check-art-cache.mjs` verifies that an immediate revisit uses the decoded model and a later revisit works offline after eviction. A separate delayed-load check held Vaelis back for 4.6 seconds in a ten-pull, a WebGL field battle and a three-wave WebGPU Ashwing hunt. All ten recruits were available together, two remained after closing and both 4× battles reached victory.

A longer diagnostic in Edge found 606, 621, 636, 651 and 666 nodes after five full passes using repeated search edits. At those same stops the detached HTML elements visible to JavaScript stayed at three images, six canvases and two audio elements. The buffer sample was 57.9 MiB every time. Three passes through the same models by clicking portrait cards produced 673 nodes and 363 listeners at all three stops. This narrows the difference to the search path or browser editing machinery. It does not identify a cause. Use `node scripts/check-gallery-memory.mjs --all --cards` for the navigation comparison. The script runs twice by default.

### Entering 3D while the atlas loads

The switch remains in its normal spot on the survey cover. The painted map controls appear after painting and a travelling company still locks the switch. Entering the valley early skips the expensive canvas pass if the atlas sheets finish after unmount. An in-flight image request can still finish. The permanent 3D preference bypasses that work entirely.

Local Edge, Balanced, 1366 × 840, reduced motion. Starting at the delivered Continue click, click Explore in 3D as soon as possible. The end point is the first ready attribute on the 3D canvas. Each row uses one fresh browser context followed by three reloads of the same campaign. Times in milliseconds include browser automation and exclude display scanout.

| Map | First before | First after | Median reload before | Median reload after |
| --- | ---: | ---: | ---: | ---: |
| Grand Gatehouse | 3145 | 2809 | 1332 | 536 |
| Epic Irongate | 3005 | 877 | 1948 | 784 |

These samples predate the new terrain below. In the first Grand run the button became available at 168 ms and rendering still took most of the wait. The single first runs are noisy. The repeatable check in `e2e/valley3d.spec.ts` holds wilds.webp back until after entering the 3D valley and returning to the painted map, then checks that the original map becomes usable. Both widths run in desktop Edge.

### Fields, forests and ridgelines

Fields bend with the terrain and their boundaries break up at the verge. Cottage doors and mill entrances lead to the nearest adjacent lane by small stepping stones. The mill cap turns independently of the entrance. Small estates and landmarks use entrance-relative scaling. Large wonders, hunting grounds, capitals and adventure venues keep their original scale. Six woodland mixes vary the height, width, tilt and colour of trees, and the broken cliff profiles have distinct ridges, shadowed faults and lower shoulders. The road renderer joins known diagonal corners behind Ironhold. The regression test also checks an unexplored map.

Fixed views of six Grand Briarleaf campaigns at 920 × 720, all land revealed, reduced motion, day three. Zoom 22 near the western capitals and 9.2 at the rival capitals in chapters III and V. Renderer counters include the rest of the scene. The differences include animation and terrain culling.

| Chapter | Calls before → after | Triangles before → after |
| --- | ---: | ---: |
| I | 180 → 180 | 733062 → 757404 |
| II | 174 → 172 | 828465 → 852037 |
| III | 38 → 38 | 390986 → 404954 |
| IV | 183 → 185 | 787425 → 799187 |
| V | 39 → 39 | 307359 → 330891 |
| VI | 187 → 187 | 670615 → 710397 |

Small and large layouts reserve another 16 and 21 pixels respectively above the projected roof for the label. Site buttons retain their hit area. A desktop Edge sample of Epic Irongate after this change (`node scripts/profile-valley.mjs Balanced 1366 840 --epic`) measured 33.5 ms at the 95th percentile over 75 frames. Diplomacy stopped the map completely and returning to it held the WebGL buffer upload counter at 12.41 MiB. This cold start with motion enabled took 3233 ms from Continue including the automated wait for the click, and 544 ms from the 3D click. First visits and physical device testing remain open.

### Rider startup on the painted map

The painted map keeps a flag and travel anchor for each company through survey loading. It waits for the map to be painted before importing the rider module. Only visible companies or a travelling rival need the shared offscreen context. On an early switch to the valley, the painted map can unmount before this happens.

Three fresh local Edge launches per map and revision at 1366 × 840 on Balanced, normal motion. Continue from Grand Gatehouse on day three and fully explored Epic Irongate. Click Explore in 3D at the earliest opportunity. Times include Playwright click delivery and end at the first ready attribute of the 3D canvas.

| World | Before, ms | Deferred riders, ms | Median before → after |
| --- | --- | --- | --- |
| Grand | 2948, 2854, 2915 | 1364, 1417, 1423 | 2915 → 1417 |
| Epic | 1523, 3365, 3445 | 1587, 1583, 1622 | 3365 → 1587 |

The fast Epic baseline shows the race between the click and graphics startup. This measures early switches, not how long someone staying on the painted map waits for the first animated horse. The permanent 3D preference is unaffected. Reproduce the resource check with `e2e/atlasMounts.spec.ts`. Hold wilds.webp back and confirm that all three flags can mount without starting an offscreen context, then verify one shared renderer with the lead company, visible rival and reserve.

### Farms of the six realms

Each province draws from three local building types. Crofts, barns, raised granaries, timber lodges, tiered lofts and kilns use existing instance batches. The same models appear beside the lanes and as smaller buildings at destination sites. Workshops and crops are scenery. Their placement and colour have no effect on a holding's production, claims, repair stage or movement cost.

Parcel coordinates select between ploughed soil, standing barley, planted beds, cut hay and clover. The existing grain texture supplies variation in colour and growth. Distance fades the fine pattern and winter softens the field colours. The same coordinates work across neighbouring chunks at different detail levels.

Grand Briarleaf, day three. Desktop Edge, reduced motion at 920 × 720, zoom 14, yaw 0.21, camera 2.75 cells south of the western gate. Renderer totals include the entire visible scene. Texture counters stayed at 16 in all twelve samples.

| Chapter | Calls before → after | Triangles before → after |
| --- | ---: | ---: |
| I | 174 → 174 | 601936 → 606656 |
| II | 176 → 176 | 657291 → 661483 |
| III | 165 → 167 | 578242 → 582242 |
| IV | 174 → 176 | 647410 → 652058 |
| V | 165 → 167 | 541107 → 553555 |
| VI | 177 → 179 | 545884 → 558884 |

### Markets and vineyards

The next countryside pass adds cloth stalls with striped roofs, limewashed dovecotes with landing boards and timber wine presses with banded vats. Five silhouettes per province come from nine designs. Neighbours in either direction use different buildings. Site cottages use the same local selection. Snow changes materials while keeping the layout intact.

Vine trellises and flowering flax bring the field shader to seven crops and soil treatments. Offsetting each terrace breaks a long diagonal of identical crops. Leafy beds stagger the plants and vary their density with soil moisture. All of these changes are visual. A player cannot buy supplies at the stalls.

Same Edge setup and camera as the first farm comparison. Each row compares the previous five-texture field shader with this pass. All twelve views had 16 textures. These counts describe the visible scenes and do not measure frame times or physical phone performance.

| Chapter | Calls before → after | Triangles before → after |
| --- | ---: | ---: |
| I | 174 → 174 | 606656 → 606224 |
| II | 176 → 178 | 661483 → 661587 |
| III | 167 → 165 | 582242 → 582706 |
| IV | 176 → 174 | 652058 → 652242 |
| V | 167 → 167 | 553555 → 554203 |
| VI | 179 → 179 | 558884 → 559596 |

On desktop Edge at 1366 × 818, compared the previous and current countryside modules in the same local game. Flew a moving camera through the home approaches in Ironhold, Starfall and Emberfen, alternating the old and new builds in the order old, new, new, old. After ten warm-up intervals per pass, the 840 animation frame intervals per version had a median of 16.7 ms and p95 of 16.8 ms in both versions. The longest interval was 16.9 ms before and 17.0 ms after. This check measures browser animation callbacks in short runs on this desktop. It cannot establish GPU headroom or sustained performance on a phone.

### Elven court

The nine remaining elves have separate body and mantle rigs. Four carry shields, three cast from a staff or wand and two wield a single axe. The four archers retain their bows. This adds 70 authored clips across the nine characters. Rigid weapons follow the hands. The cape ornaments bend with the folds. See the [turntable notes](model-review.md#elven-court) for individual checks.

Run the game on 5181 and open [Elm Guard](http://localhost:5181/scripts/courtyard.html?court=elm), [Sun Court](http://localhost:5181/scripts/courtyard.html?court=sun) and [Archers](http://localhost:5181/scripts/courtyard.html?elves). Rewind to contact, compare at different speeds and check the same poses in the Gallery. The model tests sample each axe skill at 101 points and reject abrupt changes in shaft direction. Keep the elbow extension small so Sylra can bring the axe down without snapping her wrist. The spell origins use each crystal’s height above the grip. Group heals and single-target casts have different spread checks.

The local build includes 72 skins and 275 animation clips in 37 of the 68 characters. The 68 Meshopt GLBs occupy 315,372,988 bytes and the 39 KTX2 maps occupy another 22,211,760 bytes. The overhead meshes use 9,385,886 of 16,705,458 triangles across the roster. All 90 model tests passed against the built files.

On desktop Edge, four passes through all 13 elves in Gallery battle stance loaded the Blender canvas 52 times with no page errors. After forced collections, V8 backing storage was 69.7 MiB at the end of each pass. Heap use rose from 19.0 to 19.8 MiB over four passes and fell to 17.4 MiB on returning to artwork. This short run measures browser memory, excluding GPU allocations. Physical device and long-session checks remain open.

### Karth companies

Twelve more dwarves join Thorek and Vorn. The new rigs add 91 clips across four shield fighters, three staff users, three one-handed axe fighters and two archers. Each has a separate body and mantle. Check the [individual notes](model-review.md#karth-companies) and use the selector in [The first furnace](http://localhost:5181/scripts/courtyard.html?court=forge), [The ice door](http://localhost:5181/scripts/courtyard.html?court=gate) and [The garnet crown](http://localhost:5181/scripts/courtyard.html?court=crown) to rewind to the damage frame.

Svala and Keld lift the bow wide, then turn the torso as the string pulls back. Sample both halves of the string against the head and braids at 14 points from lift through release with the original bows and the heirlooms. Measure cheek distance using the head scale and grip reach using the arm scale. Keep both heels down. Durgan, Runa and Durgrim carry the pommel out as the axe rises, allowing for their broad shoulders. Their tests check the handle, wrist angle and both boots at 101 points per skill. Brynja’s salute now gives way to the keyed turn at contact. The three clerics use the dwarf body height when placing the spell origin at the crystal.

The local build has 96 skins and 366 clips across 49 characters. The 68 GLBs total 309,535,100 bytes. The 51 KTX2 maps total 28,508,400 bytes. Together they grew by 458,752 bytes since the elven court, before transfer compression and excluding PNG fallbacks. Overhead geometry uses 9,391,975 of 16,711,602 triangles. The full suite passed 1,186 tests. All 102 model tests also passed against built files.

Four passes through all 14 dwarves in Gallery battle stance on desktop Edge loaded 56 Blender views with no page errors. V8 backing storage remained at 79.1 MiB after each forced collection. Heap use went from 18.8 to 19.1 MiB and fell to 17.4 MiB on returning to artwork. This measures a short desktop run and excludes GPU memory.

### Cinderclan companies

Twelve more fighters join Vorga and the Bog Skulker. Each has a body and mantle rig. Review [the individual turntables and remaining limitations](model-review.md#cinderclan-companies). Rewind [The reed marsh](http://localhost:5181/scripts/courtyard.html?court=marsh), [The last ferry](http://localhost:5181/scripts/courtyard.html?court=ferry) and [The basalt throne](http://localhost:5181/scripts/courtyard.html?court=basalt) to see the attack from each side.

Pik clears the string before he jumps. Nix and Lethiel now keep their balance through the sidestep and draw. Sample both halves of each string at 14 points with the original bows and heirlooms. Ghor angles his short handle across his body. The axe tests follow the grip through 101 points per skill. Korr, Zetha and King Mardok bring their shields across the body. Check coverage at 15 points from throat to ribs and test blade clearance on each skill.

The local build has 120 skins and 456 clips across 61 characters. The 68 GLBs total 303,448,116 bytes. The 63 KTX2 maps total 34,805,040 bytes. Together they grew by 209,656 bytes since Karth, before transfer compression and excluding PNG fallbacks. Overhead geometry uses 9,398,039 of 16,717,746 triangles. All 1,198 tests, 114 built-model checks and ten browser rehearsals passed.

Four passes through all 14 Cinderclan fighters in Gallery battle stance on desktop Edge loaded 56 Blender views without page errors. After forced collections, V8 backing storage held at 64.2 MiB. Heap use went from 18.8 to 19.2 MiB, peaked at 19.5 MiB and fell to 17.4 MiB on returning to artwork. This short desktop run excludes GPU memory and physical mobile devices.

### Tower wardens

Each of the four mages has a guard, march, four different casts and three mantle actions in Blender. In the [turntable notes](model-review.md#tower-wardens), check the silhouettes and details that are still rigid. Use the same Tower renderer with two wyverns and no save writes in the following rehearsals.

| Warden | Watch at launch and impact |
| --- | --- |
| [Veyr](http://localhost:5181/scripts/courtyard.html?mage=Veyr) | The staff rises above his crown for Pyre of dawn. He descends through the end of the cast. |
| [Nivara](http://localhost:5181/scripts/courtyard.html?mage=Nivara) | The feet stay planted. Still tide freezes the target from the open palm. |
| [Orren](http://localhost:5181/scripts/courtyard.html?mage=Orren) | The staff stays low while the open hand lifts the root shield. |
| [Zephyra](http://localhost:5181/scripts/courtyard.html?mage=Zephyra) | She banks and opens her arms for Tempest decree, landing earlier than Veyr. |

Preserve both grip-local orb centers when Blender converts empties to bones. The combat clock samples the cast at launch and damage, with the wrists levelled in facing space. The regression test traces three parallel rays along the shaft, checks both boot heights and compares each projectile source with the actual focus mesh through all sixteen spells. It samples the skinned mantle at launch and impact. Earlier poses let the lower shaft cut the robe or hair on forward casts. The arm now swings outward before tipping the staff.

The local build has 128 skins and 492 clips across 65 characters. The 68 GLBs total 301,503,496 bytes. The 67 KTX2 maps total 36,903,920 bytes. Together they grew by 154,260 bytes since Cinderclan, before transfer compression and excluding PNG fallbacks. Overhead geometry uses 9,419,941 of 16,720,370 triangles. The full suite passed 1,202 tests and all 118 model checks passed on built files.

Four Gallery passes in desktop Edge opened 16 Blender views without page errors. V8 backing storage remained at 52.5 MiB after forced collection. Heap use went from 18.0 to 19.2 MiB and fell to 16.8 MiB after returning to artwork. These measurements exclude GPU memory and physical mobile devices.

Fifteen browser scenarios passed, including Tower status effects, a rewind between launch and contact, 4× damage ticks, manual targeting, wing texture fallback and Hard Tower progression at 390 and 1366 pixels. Both Hard Tower runs originally expected a five-hex attack to hit a target eight hexes away. They now verify the range explanation and unchanged health on that tap, damage to the reachable guard, Auto completion and the saved next floor. No combat rules changed. Checked all four wardens in an isolated Gallery session on 5180.

### Dungeon sovereigns

The [Ice Queen](http://localhost:5181/scripts/courtyard.html?land=ice), [Lich Emperor](http://localhost:5181/scripts/courtyard.html?land=crypt) and [Magma Titan](http://localhost:5181/scripts/courtyard.html?land=forge) complete the roster. Select the boss’s turn to rewind it or use the three-wave link to watch the approach. See the [turntable notes](model-review.md#dungeon-sovereigns).

The Queen and Emperor each have a separate guard, march, four casts and three cloth actions. Their robe panels share weights with the metal trim and lining. Crystal lance raises the sceptre before the strike. Pale harvest draws the palm back toward the Emperor. Test all eight casts for staff clearance and alignment with their spell origins.

The Titan has three cloth actions hanging from the waist, a march, a guard and four hammer swings. The fourth beat lines up with damage. He opens his elbow during the swing so the long pommel stays clear of his bracer. Anvil song banks the head less during the lift to avoid the armored thigh. Sample each skill in 101 poses. Trace three rays along the shaft, verify both sole heights and the flame center, and check the strike direction at impact. Reset all knee axes between samples to remove a residual twist after rewinding.

The local build has 134 skins and 519 clips across all 68 models. The 68 GLBs total 299,991,548 bytes. The 70 KTX2 maps total 38,478,080 bytes. Together they grew by 62,212 bytes since the Tower wardens, before transfer compression and excluding PNG fallbacks. Overhead geometry uses 9,441,007 of 16,723,226 triangles. The full suite passed 1,204 tests and all 120 model checks passed on built files. The delivery audit compares each compressed map and its PNG fallback against the worker manifest and source bytes.

Four passes through the three sovereigns in Gallery battle stance on desktop Edge held V8 backing storage at 43.2 MiB after forced collections. Heap use went from 17.5 to 18.9 MiB and fell to 16.5 MiB after returning to artwork. These figures exclude GPU memory. Physical mobile measurements are still open.

All 31 browser scenarios passed. Gallery loaded the full roster in Battle stance on desktop and at 390 CSS pixels with emulated touch and reduced motion. The three dungeon runs each cleared both guard waves, fought the boss and equipped the reward. Rehearsals checked seeking between launch and contact. Separate checks exercised all twelve boss skills in the viewer, loaded both voice lines for each boss and opened all three Blender models in an isolated Gallery session on 5180.

### Ironhold timber road

In Classic chapter I, select Explore in 3D while the company is at Ironhold. The camera centres on the keep with the company between the blue standards below it. The northern fork has a timber hoist, a treadwheel under open rafters and a stack of cut logs. The weather control now sits below the movement meter. Near the upper edge the label can point sideways to keep the roof visible.

Ordinary sawmills across the six campaigns share the frame with regional roofing and winter caps. A damaged site loses the hoist. Its supporting frame returns during construction and its roof and equipment return when repairs finish. The neighbouring freight house has its own scaffolding. Sites with a special landmark such as the river mill retain that landmark. The camera and artwork do not change navigation, fog of war, estate production or the save format.

Fixed views in local Edge, day three, Briarleaf, reduced motion and fully scouted terrain. Counts include the entire visible scene. On canvases under 590 CSS pixels wide, close cliffs use a peak and one shoulder. A test compares the actual cliff and pine transforms across both directions of a resize.

| View | Draw calls before → after | Triangles before → after |
| --- | ---: | ---: |
| Classic junction, 920 × 720 | 77 → 77 | 486546 → 489066 |
| Classic castle road, 920 × 720 | 184 → 184 | 820886 → 825926 |
| Grand timber yard, 920 × 720 | 33 → 33 | 436022 → 437910 |
| Epic narrow view, 390 × 600 | 42 → 42 | 817435 → 813035 |

One separate Epic river run with motion enabled on desktop Edge at 1366 × 840, Balanced, measured 33.5 ms at the 95th percentile over 75 frames before and after Diplomacy. Drawing stopped while Diplomacy was open. The buffer upload counter remained at 12.73 MiB. Continue to ready took 1746 ms and the 3D click to ready took 1085 ms. Repeat cold starts and physical phones remain to be checked.

Reviewed the four stages of the junction in a local rehearsal. The 1366 and 390 wide browser checks verify the label is actionable and clear of the weather, movement and camera controls. They also hide and restore labels, open the castle and test destination selection. Keep the next regional approach distinct with labels hidden.

### Roads to the keep

The 3D valley and the castle view share the same entrance. Ironhold’s blue standards sit inside the outer defenses. Briarwatch has bronze bells under green eaves, Frosthaven has beacons between ice spires, Starfall has suspended spring crystals, Copperhall has brass winding wheels and Emberfen has split pennants between tusks. Different trees, stonework and lamps line each road. The signs occupy the pockets between the last workshop and the wall. They never enter the building pick list or the porter routes.

In chapters II to VI, the inlaid diamonds on the central path light up as the company meets the first campaign objective. The home marker gives a text count. A Cinder Throne war with dragon bonds counts the fate of Sarra and Orruk instead of lairs. A freed drake and a slain drake each count once. Classic campaigns without bonds use seals. The count caps at the target. Other siege conditions still apply. The lights use the existing save and can change when a different campaign is loaded. Chapter I keeps the council road clear.

Grand Briarleaf, day three, scouted 3D valley at 920 × 720, reduced motion, zoom 22 and yaw 0.21. Edge renderer counters include all visible scenery. Compared the same openings before and after the change. The new verge replaces dense groups of individual conical branches, saving geometry. Empty inlays need no additional draw. When any are lit, all bright faces share one draw.

| Home | Calls before → after | Triangles before → after |
| --- | ---: | ---: |
| Ironhold | 179 → 179 | 756185 → 751449 |
| Briarwatch | 181 → 181 | 834208 → 830600 |
| Frosthaven | 183 → 183 | 754780 → 738324 |
| Starfall | 187 → 187 | 780246 → 774414 |
| Copperhall | 183 → 183 | 702858 → 686386 |
| Emberfen | 184 → 184 | 702760 → 685576 |

Reviewed the six approaches with labels hidden at zoom 22 and 7.6. Loaded all nine completed plots with level three walls in each campaign and checked a front and right view. The story progress preview and the fortified preview use isolated staged campaign data. Automated tests cover gate clearances, geometry budgets, resetting the illuminated range, the home note, and the absence of the count on the enemy gate. These browser checks do not establish recognition by players or performance on physical phones.
