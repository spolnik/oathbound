# Wars of Renown

A fresh campaign in any of the six realms. Both crowns play by one set of rules. Existing games retain their original routes and victory rules. No network services or real-time waits.

| Territory | Reputation | Other conditions | Target arrival |
| --- | ---: | --- | --- |
| Homeland | 0 | Begin at home | Week 1 |
| Borderlands | 500 | | Week 3 |
| Contested Lands | 1,500 | Tier II keep, Tower 10, Bronze arena, one finished adventure | Week 6 |
| Ancient Kingdoms | 3,500 | Any four of Tower 30, Gold arena, hard dragon, three adventures, underground settlement, new Legendary | Week 10 |
| Royal Dominion | 7,000 | Siege requirements still apply | Week 16 |

Arrival weeks guide balance. The campaign clock keeps running while armies commit to activities. Aim for 100–150 days on Normal. Record unique achievements and report key rival milestones. Defending a claim or repeating an old fight cannot mint more reputation.

| First achievement | Reputation |
| --- | ---: |
| Clear neutral site / take productive estate | 20 / 30 |
| Finish construction / raise keep tier | 40 / 250 |
| Climb a floor / beat its guardian | 10 / 150 |
| Advance arena division | 200 |
| Complete adventure | 350 |
| Defeat dragon on each difficulty | 200 |
| Establish underground colony | 250 |
| Defeat rival commander | 150 |
| Resolve major story quest | 300 |

## Acceptance plan

1. Save a per-crown ledger. Enforce borders in pathfinding, shortcuts and sieges. Expose requirements and rival progress. Announce newly opened passes with marching guards and narration.
2. Discover venues by travelling. Resolve every fight with the campaign team and equipment. Give the rival the same time limits, combat and rewards. Verify both sides can unlock all five territories.
3. Climb 100 floors through changing environments. Save ten-floor checkpoints, mage and wyvern encounters, jewellery, gems, signature drops, rising Mythical odds and a guaranteed summit recruit.
4. Contest 100 seeded arena ranks, three challenges per day, seven divisions, weekly tournaments and title defences. Show the reigning champion, rewards, influence, crowds, commentary and entrances.
5. Five branching twelve-stage adventures per realm, each with a spoken story, a distinct final boss and a guaranteed heirloom.
6. Build a second foothold in the Underkeep. Establish a settlement, mines, lifts and defences. Meet ancient factions, obtain materials and treasure, challenge underground bosses, use tunnels and pursue a subterranean victory in selected realms.
7. Test saving, resuming, lost challenges, rival behaviour, rewards, time to completion, different map seeds, old campaigns, and desktop and small-screen layouts. Promote verified changes to the local play checkout.

## Playing the campaign

Choose Kingdoms, select a realm, then choose Wars of Renown. The existing campaign replacement dialog protects unfinished runs. A new run uses that realm’s classic geography, with nine additional destinations attached to existing sites. The eastern crown has equivalent entrances on its side of the river. Purple markers indicate rumours. Turquoise markers indicate entrances found by an army.

Open Reputation above the company selector for the next gate, your deeds and rival dispatches. Click any destination and use Find on map to centre the camera. Enter it once to send an army back from anywhere. Each company can commit to one expedition a day or take up to three Arena bouts. The three bouts are shared by the court. These actions spend neither MP nor gear hunt points. The assignment is saved before the opening strike. Changing company cannot give the same knights a second expedition. Surface movement, economic decisions and defence are still available.

Choose **Battle plan** at a landmark to inspect the terrain and guards before committing. Select a knight and check the gold outlines to see who is in range. The Tower and Arena use rotating rune objectives even on the smaller map. Hold the marked hex at the end of round two for a company bonus.

On the smaller Renown map, watch the rival dispatches for a second captain. While the rival still has regions to unlock, an intact reserve company can take an expedition alongside its leader. Veteran rivals can send more than one reserve company. Wounds, prior commitments and undiscovered entrances limit their choices. Once the final road opens, the rival can march on the capital.

The Arena has an independent ladder for each crown against the same seeded opponents. Spend influence on the Saltborn, Bell Founders or Obsidian Court. Keep influence for weekly gems and the Deep Crown. In Ironhold, Corvin’s undead Legion Commander form comes from The Last Legion. At Grandmaster, Rhaz becomes Pit Marshal. Rank one awakens Edric as the Mythical Sun Sovereign. These oaths use the knights’ existing models, XP and equipment, add named regalia and apply their own opening effects. An existing recruit earns the form in place. The Tower grants Flamus at the summit and converts duplicate recruits into training XP.

The Underkeep venue adds twelve halls alongside the existing explorable passages. Your lift opens a two-way 45 MP route from the Underkeep to the far bank once the destination region opens. In Chapters III and V, open the Royal Dominion, clear all twelve halls, build all four works and spend 20 amber and 10 influence to claim the Deep Crown instead of besieging the capital.

## Adventures by realm

Visit the five sites in a Wars of Renown campaign to unlock their stories. Travel to each site once, then use Reputation to send your company back. At stage five, pick a route. Win that fight to commit to it. One route pays 25 extra gems per victory and the other pays four extra ore. Your choice changes later opponents, the spoken story and the opening two turns of the final battle. Scout the boss and compare both boons before committing.

| Realm | First adventure | Final adventure | Recruits in adventures I and III |
| --- | --- | --- | --- |
| Ironhold | The Fallen Order | The Ashen Covenant | Seraph and Corvin as Legion Commander |
| Briarwatch | The Gravedigger’s Tax | A Wake for Kings | Edric and Isolde |
| Frosthaven | The Rope Bridge | The Last Updraft | Brynja and Ormund |
| Starfall | The Path of Hares | Roots of Heaven | Vaelis and Ithil |
| Copperhall | The Knocking Shift | The Mountain’s Wage | Thorek and Magna |
| Emberfen | Three Crooked Reeds | Crown of Shed Teeth | Veska and Grib |

Each of the 30 stage-twelve victories earns 350 reputation and a four-star heirloom. Every heirloom pairs an existing treasure power with a distinct maximum-strength inscription. The fifth adventure in each realm also has a 25% chance of recruiting Flamus. Both crowns follow those rules. Recruits already in your roster grant training XP, except for Corvin’s promotion in Ironhold.

The existing cast plays all 30 bosses. The two original inventory sheets in `public/hoard` are `ironhold.webp` (three columns, two rows, final cell reserved for the campaign book) and `heirlooms.webp` (five columns with one row per subsequent realm). Each heirloom has its own Blender model. In Knights → Forge → Heirlooms, choose a realm and a reward to rotate it or zoom in. You can also inspect the item before a finale, in victory loot and in your inventory. The same model appears on the knight.

### Rebuilding heirlooms

Run `blender --background --factory-startup --python-exit-code 1 --python art/heirlooms.py` from the repository root with Blender 5.3. Add `-- 2 17` to rebuild only Legion’s End and Queen of Glass. The full run also writes a working scene in `.cache/heirlooms.blend`. The 30 individual files in `public/hoard` load on demand. Keep their order aligned with `src/kingdom/heirlooms.ts` and the illustrations. The saved name and treasure power identify an heirloom, so previously earned gear needs no migration.

Older saves retain the original adventure, lineup and reward in each started or completed slot, including pending first battles. The optional `inherited` array records those slots separately for each side. Unstarted slots follow the local realm. Saved chapter indices, venue indices and reputation keys remain unchanged. The separate Short adventures menu is independent of the campaign.

## Balance checks

On Normal against an idle human, the AI won all 18 seeded trials across the six chapters with map seeds Blackwood, Leviathan and Market. It won on days 118–138 and usually crossed into Contested Lands in week six. These are simulation results. An active opponent can delay construction or deprive the rival of estates. Run `npx vitest run tests/renown.test.ts tests/campaignStories.test.ts` for the six fixed-map campaigns and rules tests, and `npx playwright test e2e/renown.spec.ts` for the browser checks.

## Original map artwork

`public/atlas/renown.webp` comes from a transparent sheet generated with this prompt.

A professional 2D strategy game asset SPRITE SHEET of nine isolated, intricately illustrated fantasy medieval locations on a fully transparent background. Square 1:1 canvas divided into an invisible precise 3 x 3 square grid. Draw one location centered in each cell, all nine separated with generous empty space, no overlaps, no cutoffs, consistent scale and handcrafted realism. No text, no lines, no grid, absolutely no captions, no icons, no UI. All seen in same 3/4 isometric looking down aerial view from 32 degrees. Muted natural cool dark stone, intricate, gritty, lush, oil-painted photoreal high-fantasy game quality, rich atmospheric tiny details, crisp silhouette. Amber or tinted window lights and magical accents, strong warm light from top left. Small uneven mossy ground footprint, no square tiles, no external background cast shadows.
TOP LEFT a tall slender enchanted single wizards spiral tower made of dark grey stone with a spiral exterior staircase, violet magical portal and tall blue gothic spire.
TOP CENTER a large oval Roman-style stone gladiator arena, open sand interior, red and gold pennants and burning braziers along top.
TOP RIGHT an abandoned ruined pale cream monastery bell tower and chapel with a broken wall, old bell, ivy.
MIDDLE LEFT a haunted forest of several twisted old dark pine and oak trees around an eerie turquoise haunted arch.
MIDDLE CENTER an undead battlefield graveyard with a tattered purple standard, skulls, gravestones, a haunted tomb.
MIDDLE RIGHT an impressive icy mountain peak containing a frozen blue temple.
BOTTOM LEFT a gothic cathedral with two spires ablaze with intense orange fire inside and outside.
BOTTOM CENTER a dwarven fortified mine entrance with a towering carved arch, gold inlay, lit windows, mine cart rails descending.
BOTTOM RIGHT black craggy volcano with a shrine of two stone dragon statues and a red dragon perched on it over a lava pit.
Maintain equal horizontal and vertical gaps in the sheet, square aspect.
