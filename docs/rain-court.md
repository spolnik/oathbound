# The rain court

The Tower uses the night courtyard. Campaign chapters, sieges and dungeon waves retain their own terrain. The contact animation and spell effects are shared across battles. All changes are visual. The combat simulator still decides damage, shield use, status timing, turns and rewards.

## Inspect a battle

Run the development server and open [the courtyard](http://localhost:5181/scripts/courtyard.html) or [Veyr’s encounter](http://localhost:5181/scripts/courtyard.html?mage). The rehearsal runs the game’s renderer with a deterministic battle in memory. It never writes a profile. Its selector lists attacks and omits passive ticks. The main game provides the full sequence with the HUD and audio.

- Pick Aldric’s shield bash and scrub to check the approach, shield contact and the Outlaw’s fall. Pick the next action to check the body stays down.
- Choose Veyr’s Pyre of dawn and press **Impact**. Follow the spell after contact, then rewind it. Check for four independent patches of soot and no new marks on subsequent burn ticks.
- Change the camera and zoom. Compare 1×, 2× and 4×. The scene clock runs the weather, banners and smoke. Attack progress drives animation. Pausing in the game stops both clocks. Reduced motion holds the rain and the manual targeting view still.

## Renderer notes

The paving shader perturbs the stone normals with expanding rings. An orthographic camera reflected across the floor renders to a small offscreen target capped at 560 pixels along the long edge. The main view reuses the directional shadow map from that pass. The ground stays hidden in the reflection pass. Dispose the render target on exit or a switch to portraits.

The humanoid motion solver samples the underside of both exported shin meshes. It solves the two leg segments for a distance-based stride and adjusts hip height to keep the supporting boot on the ground. The boots are rigid parts of the shin, so there is still a small amount of heel roll. Leaps and dragon flight keep their own vertical motion. Defenders turn toward the source of a hit. Magical shield contact requires a real change in shield capacity.

The arena replays frames at any camera angle. Damage over time adds no extra swings or scorch marks. The most recent direct fire or lightning strike per unit remains visible for up to 24 frames of combat history. All effects are rebuilt from the current frame and discarded on exit.

## Verification

Run `npm test` and `npm run build`. The model suite measures actual boot vertices on the exported humanoids. For the browser checks, run the following against the development server.

```powershell
npx playwright test e2e/courtyard.spec.ts e2e/hard.spec.ts e2e/flame.spec.ts e2e/skills.spec.ts e2e/game.spec.ts -g 'Tower|Mage battle|loads its own battlefield|3D battle can|backup round trip|target|tap the dragon|Fire Mage' --workers=1
```
