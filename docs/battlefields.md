# Battlefields and dungeon routes

Open the [King’s Road](http://localhost:5181/scripts/courtyard.html?land=road) and use **Places** to switch arenas. The rehearsal is local and uses a temporary party. **Play** runs attacks. The attack menu and scrubber replay individual strikes or a run through the gate. Click **Diagonal** to see how light moves across the surface. The main game provides the HUD, sound and manual control.

## The routes

| Encounter | First guard room | Second guard room | Final encounter |
| --- | --- | --- | --- |
| [Frozen Cathedral](http://localhost:5181/scripts/courtyard.html?land=ice&route) | Frost steps | Crystal nave | Frozen throne |
| [Necropolis](http://localhost:5181/scripts/courtyard.html?land=crypt&route) | Grave road | Catacombs | Emperor’s crypt |
| [Ancient Forge](http://localhost:5181/scripts/courtyard.html?land=forge&route) | Ore road | Anvil gates | Crucible |
| [Ashwing](http://localhost:5181/scripts/courtyard.html?dragon&route) and [Black Ashwing](http://localhost:5181/scripts/courtyard.html?obsidian&route) | Cinder trail | Wyrm gate | Gold and fire or silver and obsidian |

The arena scrolls by one 15 metre span between encounters. The camera, footprints, fallen guards, gate posts and the floor use the same distance. The shader blends the stones under each threshold. The two dragon routes share the approach art, with a different tint for the black dragon. Their lairs have separate textures.

## Rendering

The six campaign floors and Eternal Expedition have their own surface art and lighting. The Tower retains the [rain court](rain-court.md) and sieges use the castle causeway. The Frozen Pass and Cathedral share the rain court’s reflection pass. Motion follows the scene clock. Reduced motion holds environmental animation still. Weather and visibility never change combat outcomes.

The surface shader uses colour masks to separate hot seams, polished gilt and frost. Relief comes from local height differences in the artwork. Rocks blend three projections on rounded faces. Tree crowns use several bent leaf clusters per trunk and share one instanced draw. The foliage, glass, gears, fire baskets, grass and rock formations are scenery outside combat targeting.

## Assets and testing

The seven original AI-generated source sheets are under `art/battlefields`. Run `node scripts/pack-battlefields.mjs` with Edge and Playwright installed to produce 20 floor textures, four rock textures and the transparent oak cluster. The browser requests just the ground, approach, cliffs and foliage required by the encounter alongside the existing stone maps. If an approach image fails the boss surface covers the route. If the main surface fails the generated terrain takes over. The loading illustration stays in place until the first frame.

Run `npm test` and `npm run build`. The browser tests in `e2e/hard.spec.ts`, `e2e/adventure.spec.ts` and `e2e/loading.spec.ts` check the campaign floors, room transitions, delayed textures and failed requests. For visual checks use overhead and diagonal views, portrait and landscape, plus the full game layout with health bars. Pause between rooms and check that no waiting knight’s shield, Shock or Freeze effect appears at the origin.
