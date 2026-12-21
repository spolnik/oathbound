# Hall of Vows

Choose **Try summoning** on the title screen for normal draws with a temporary practice roster. To see a particular knight, open [Rehearsal](http://localhost:5181/scripts/ceremony.html) on the development server. Select any recruit or a fixed company of ten. Rehearsal uses the same scene and roster and never opens a save.

## From the helm to the oath

Seraph’s helmet stays intact as the crest unfolds and rises. The ring on the floor marks the landing area. The brightest oath appears last. Its color lights the wings and the brass rim. Legendary and mythical arrivals release loose golden feathers.

- [Ritual](../src/arena/ritual.ts) receives an existing draw. The presentation order comes from [processional](../src/ceremony.ts). Keep the original indices for duplicates, inspection and replay. A request number discards stale completions after Skip or a new draw.
- [Altar](../src/arena/altar.ts) builds the black stone, brass, garnets and votive lights. Solo reveals on canvases starting at 800 CSS pixels or wider also reflect the hero using the same reduced-resolution camera pass as ice and wet paving. The mirror omits the plinth. Mobile and group shots use direct lighting and soft shadows.
- [Landing](../src/arena/landing.ts) applies the existing weapon grips, a square stance and a class-specific recovery. The lowest vertices of each rigid boot determine the support height. Keep the floor at world Y zero. Move both hands on a two-handed axe together through the spine.
- The illustrated helm covers startup. The ten-pull counter reports how many positions are ready, including duplicates. A lightweight model counts as ready if the detailed download fails. Reduced motion skips straight to the cards in the game.

## Review

Check Gareth and Corvin from the front, Edric’s two grips, Seraph’s visor and the tips of Rowan’s bow. Test the final camera move after a pair on a phone. Compare the roster and currency before and after Replay and reload. The model tests measure each boot at impact, compression, recovery and rest for every recruit. The loading tests delay the downloads and interrupt a ten-pull before replaying the same cards.
