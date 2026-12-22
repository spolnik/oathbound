# Oathbound development

Run `npm run progress` for the current snapshot. Update these checklists as work moves through implementation and verification.

## Done

- [x] Local campaign, four-on-four combat simulation, summons, random equipment and save backups ([e394347](https://github.com/spolnik/oathbound/commit/e394347)).
- [x] Party picker, class badges and live and final damage statistics ([fb48284](https://github.com/spolnik/oathbound/commit/fb48284)).
- [x] Owned roster, six equipment slots per knight, rarity gallery and knight histories ([9fb6bb5](https://github.com/spolnik/oathbound/commit/9fb6bb5)).
- [x] Full-length gallery artwork and interactive 3D models for all 12 knights ([e415b37](https://github.com/spolnik/oathbound/commit/e415b37)).
- [x] Animated 3D battlefields with skill effects, lighting, playback controls and fallback ([e415b37](https://github.com/spolnik/oathbound/commit/e415b37)).
- [x] Blender Templar helmet, fire and explosion followed by 3D landings for single and ten-pulls ([512d716](https://github.com/spolnik/oathbound/commit/512d716)).
- [x] Verified desktop and phone layouts, reduced motion, WebGL fallback, combat reporting and summon persistence. Pushed the tested 3D update to the private repository ([512d716](https://github.com/spolnik/oathbound/commit/512d716)).
- [x] Model all 12 illustrated knights in Blender with individual faces, armor, mantles and weapons ([e26bbbb](https://github.com/spolnik/oathbound/commit/e26bbbb)).
- [x] Replace the original summon helm with Seraph’s winged helmet and keep the shattering reveal ([e26bbbb](https://github.com/spolnik/oathbound/commit/e26bbbb)).
- [x] Create four campaign enemy paintings, articulated Blender models and gallery histories ([e26bbbb](https://github.com/spolnik/oathbound/commit/e26bbbb)).
- [x] Redesign the party picker for desktop and mobile with direct stat comparisons and undo ([e26bbbb](https://github.com/spolnik/oathbound/commit/e26bbbb)).
- [x] Connect the articulated models to the gallery, summons and battle animations. Verify rotation, close-ups, effects and fallback ([e26bbbb](https://github.com/spolnik/oathbound/commit/e26bbbb)).
- [x] Sculpt facial profiles and map the higher-resolution portraits to the Blender heads ([6d07775](https://github.com/spolnik/oathbound/commit/6d07775)).
- [x] Shape curls, braids, beards, fur and mantle folds from the illustrations ([6d07775](https://github.com/spolnik/oathbound/commit/6d07775)).
- [x] Check the models at portrait scale and in profile, in battle and in summons. Refresh the packed Blender scene ([6d07775](https://github.com/spolnik/oathbound/commit/6d07775)).
- [x] Balance enemy scaling and campaign XP. Add single-level and maximum leveling controls on owned knights ([603a3bc](https://github.com/spolnik/oathbound/commit/603a3bc)).
- [x] Add a main menu, local save slots, continue, load and new campaigns. Verify old saves and isolation between slots ([603a3bc](https://github.com/spolnik/oathbound/commit/603a3bc)).
- [x] Unlock Hard after Normal and Nightmare after Hard. Keep separate first clears and check win rates for all 45 encounters ([603a3bc](https://github.com/spolnik/oathbound/commit/603a3bc)).
- [x] Separate rewards. Build a 100-floor gem tower and repeatable dragon gear hunts with an animated Blender boss ([603a3bc](https://github.com/spolnik/oathbound/commit/603a3bc)).
- [x] Give Tower and Dragon victories one tenth of the matching Campaign XP and display each knight’s gains ([d962111](https://github.com/spolnik/oathbound/commit/d962111)).
- [x] Add Ashwing’s painted gallery portrait, full-screen artwork and read-only title gallery ([cb4fb2f](https://github.com/spolnik/oathbound/commit/cb4fb2f)).
- [x] Rebuild Ashwing in Blender from the painting and verify the full model, portrait and hunt animations ([751de31](https://github.com/spolnik/oathbound/commit/751de31)).
- [x] Rebuild the Dread King’s skull, crown, scorched plate, torn mantle and great axe from his portraits ([751de31](https://github.com/spolnik/oathbound/commit/751de31)).
- [x] Correct the seven knight faces in Blender and compare their portraits and profiles ([c677d12](https://github.com/spolnik/oathbound/commit/c677d12)).
- [x] Show the painted Ashwing and the live dragon on the hunt screen and enlarge mobile comparisons ([c677d12](https://github.com/spolnik/oathbound/commit/c677d12)).
- [x] Add local nature ambience and music with saved sound controls ([c677d12](https://github.com/spolnik/oathbound/commit/c677d12)).
- [x] Rebuild the right cheek and eye mapping, keep the original neck proportions and verify both three-quarter views ([34f7b66](https://github.com/spolnik/oathbound/commit/34f7b66)).
- [x] Reshape noses on the seven open faces and compare the gallery renders ([57e7da4](https://github.com/spolnik/oathbound/commit/57e7da4)).
- [x] Add overhead battle cameras, zoom and remembered speed, and remove battle skipping ([57e7da4](https://github.com/spolnik/oathbound/commit/57e7da4)).
- [x] Build a stone castle courtyard, animate falls and scale blood effects with damage ([57e7da4](https://github.com/spolnik/oathbound/commit/57e7da4)).
- [x] Show the tower ascent, floor defenders and boss floors ([57e7da4](https://github.com/spolnik/oathbound/commit/57e7da4)).
- [x] Apply stacking dragon Burn with damage ticks and visible counters ([57e7da4](https://github.com/spolnik/oathbound/commit/57e7da4)).
- [x] Show health, Guardian Taunt and Burn stacks over each living fighter in 3D ([f863d7b](https://github.com/spolnik/oathbound/commit/f863d7b)).
- [x] Keep Overhead and Diagonal steady by default and offer an optional Action camera ([f863d7b](https://github.com/spolnik/oathbound/commit/f863d7b)).
- [x] Give every combatant a basic attack and a skill with a cooldown, plus a second skill for legendary knights ([a76b20f](https://github.com/spolnik/oathbound/commit/a76b20f)).
- [x] Add skill details for owned knights, unrecruited knights and enemies ([a76b20f](https://github.com/spolnik/oathbound/commit/a76b20f)).
- [x] Let players choose a skill, tap a 3D model to attack or heal and switch Auto on or off mid-battle ([a76b20f](https://github.com/spolnik/oathbound/commit/a76b20f)).
- [x] Connect the private GitHub repository to Vercel and verify the [live game](https://oathbound-inky.vercel.app/) ([753fcf4](https://github.com/spolnik/oathbound/commit/753fcf4)).
- [x] Show both teams during battle loading, add X and Escape to results and mix enemy and hero defenders on all 100 Tower floors ([a590090](https://github.com/spolnik/oathbound/commit/a590090)).
- [x] Rebuild the desktop and phone Gallery with larger artwork, rarity filters, history, skills and portrait comparisons ([a590090](https://github.com/spolnik/oathbound/commit/a590090)).
- [x] Add Flamus with a 0.01% base chance and a 1,000-draw guarantee. Add Malrec as a Legendary enemy healer and verify save compatibility ([a590090](https://github.com/spolnik/oathbound/commit/a590090)).
- [x] Rebuild the Blender cast with a shared head for 13 exposed faces. Review all 19 figures and heads through 360° and record [individual scores](docs/model-review.md) ([a590090](https://github.com/spolnik/oathbound/commit/a590090)).
- [x] Commit the [character workshop](.agents/skills/oathbound-characters/SKILL.md) and an automated turntable capture tool ([a590090](https://github.com/spolnik/oathbound/commit/a590090)).

- [x] Rebuild all 19 models with updated materials and silhouette details, add live portrait and rotation controls to the Gallery, and verify the [360-degree review](docs/model-review.md) in both local and offline modes ([e0a6e79](https://github.com/spolnik/oathbound/commit/e0a6e79)).

- [x] Rebuild the armor, fitted cloaks, hair and dragon textures. Inspect all 19 models through a full turn and verify both review pages ([75af71a](https://github.com/spolnik/oathbound/commit/75af71a)).

- [x] Fit separate corneas and iris textures to all 13 exposed faces and verify the eye geometry in profile ([2bc6a3f](https://github.com/spolnik/oathbound/commit/2bc6a3f)).
- [x] Sound attacks and impacts according to the weapon and the modeled armor, with separate Burn and healing cues. Verify pause, volume and accelerated playback ([ab197ed](https://github.com/spolnik/oathbound/commit/ab197ed)).

- [x] Fit cloaks with individual heraldry, engrave the arm and leg plates and light a slate Gallery base with model-specific contact shadows ([224c9ce](https://github.com/spolnik/oathbound/commit/224c9ce)).
- [x] Sculpt long waves for Isolde and Elara, gather Imani's curls away from her eyes and repeat the turntable checks ([f91e16f](https://github.com/spolnik/oathbound/commit/f91e16f)).
- [x] Give axes, shields and dark magic their own attack and contact sounds ([923ecd7](https://github.com/spolnik/oathbound/commit/923ecd7)).
- [x] Verify that both grips stay on the shaft in 24 battle frames across Edric and the Dread King ([5642e31](https://github.com/spolnik/oathbound/commit/5642e31)).
- [x] Cut 48 lined vents in three helmets, rebuild the enemy hoods and skull, fit the Raider's coif and fill the fur collars ([4bc077c](https://github.com/spolnik/oathbound/commit/4bc077c)).
- [x] Adjust eight facial expressions, check the exported facial loops for folds and add model links in the before-and-after review ([1c8ba65](https://github.com/spolnik/oathbound/commit/1c8ba65)).

- [x] Rebuild Ashwing's throat plates, finger joints, wing membranes and glowing jaw. Check his attack and tail clearance ([ea95a9e](https://github.com/spolnik/oathbound/commit/ea95a9e)).
- [x] Fit cloaks on the full company, pin Flamus's and Malrec's mantles, add feathered arrows and refine freckles, coils and highlights ([fd6fac1](https://github.com/spolnik/oathbound/commit/fd6fac1)).
- [x] Match Gallery backlighting to each painting. Review all 19 figures and portraits again and verify both comparison pages ([189a565](https://github.com/spolnik/oathbound/commit/189a565)).
- [x] Tune arrow flight, spell strikes and sliding steel. Verify the armor mix, pause and mute controls in the browser ([d8f27ef](https://github.com/spolnik/oathbound/commit/d8f27ef)).
- [x] Refine face textures, curls, beards, fur and the Outlaw's mask on the packed Blender models ([ff23890](https://github.com/spolnik/oathbound/commit/ff23890)).
- [x] Match the Gallery portrait angle to the artwork and support tilt and reset with touch, mouse and keyboard ([8a0039f](https://github.com/spolnik/oathbound/commit/8a0039f)).
- [x] Sculpt Gareth's wolf pelt, fit three mantle clasps, weather the closed helmets and layer feathers on Seraph's helmet and summon relic ([bd79efc](https://github.com/spolnik/oathbound/commit/bd79efc)).
- [x] Fit the armor to the full paintings, reshape Seraph's silhouette, seat Edric's circlet and reserve glowing eyes for magic. Verify the packed scene, battle controls and summons ([d68b87f](https://github.com/spolnik/oathbound/commit/d68b87f)).

- [x] Repair the waist joins, fit Gareth's mail and Edric's lion, sculpt Isolde's rose and drape Seraph's hair, skirts and second belt. Review all 19 turns and check Edric's blade position ([8963d51](https://github.com/spolnik/oathbound/commit/8963d51)).

- [x] Fit the other 22 women to Seraph’s stance and inspect the resulting silhouettes and grips ([65fe430](https://github.com/spolnik/oathbound/commit/65fe43014472b4dcf787bb719dca98e38d6dbdc3)).
- [x] Paint 41 new characters and three castle landscapes. Match all portraits to the gallery and battle icons ([65fe430](https://github.com/spolnik/oathbound/commit/65fe43014472b4dcf787bb719dca98e38d6dbdc3)).
- [x] Build reusable elf, dwarf, goblin and hobgoblin rigs, export 41 Blender models and inspect their turns ([65fe430](https://github.com/spolnik/oathbound/commit/65fe43014472b4dcf787bb719dca98e38d6dbdc3)).
- [x] Add 30 summons and 11 opponents, including three kings, with histories, skill kits and tower encounters ([65fe430](https://github.com/spolnik/oathbound/commit/65fe43014472b4dcf787bb719dca98e38d6dbdc3)).
- [x] Extend the campaign through chapters IV–VI and verify balance, old saves, difficulty unlocks and the browser UI ([65fe430](https://github.com/spolnik/oathbound/commit/65fe43014472b4dcf787bb719dca98e38d6dbdc3)).

- [x] Add Accuracy, Resistance, 18 effects and 60 signature skills with manual and Auto targeting, save and balance checks ([9125ca9](https://github.com/spolnik/oathbound/commit/9125ca9)).
- [x] Give every fighter a unique motion and two voice lines with 1× battle playback and Gallery previews ([9125ca9](https://github.com/spolnik/oathbound/commit/9125ca9)).
- [x] Fly Ashwing over the party and show segmented green health bars and a live effects panel. Verify desktop and mobile battles ([9125ca9](https://github.com/spolnik/oathbound/commit/9125ca9)).

- [x] Slow Dragon loot progression, publish the odds and add Hard black dragon hunts ([8f0b1e9](https://github.com/spolnik/oathbound/commit/8f0b1e9)).
- [x] Add 100 Hard Tower floors with six opponents and separate progress ([8f0b1e9](https://github.com/spolnik/oathbound/commit/8f0b1e9)).
- [x] Crossfade between nature ambience and an original battle score ([8f0b1e9](https://github.com/spolnik/oathbound/commit/8f0b1e9)).
- [x] Build six chapter-specific arenas and a dragon cavern. Keep the original courtyard in Tower ([8f0b1e9](https://github.com/spolnik/oathbound/commit/8f0b1e9)).
- [x] Give skills individual visual sequences and matching sound effects ([8f0b1e9](https://github.com/spolnik/oathbound/commit/8f0b1e9)).

- [x] Correct axe mounting and strikes, give each class a fighting stance and preview it in Gallery ([f4019ee](https://github.com/spolnik/oathbound/commit/f4019ee)).
- [x] Add Human and Monster filters to Gallery ([f4019ee](https://github.com/spolnik/oathbound/commit/f4019ee)).

- [x] Add four Mythical elemental Mages and paired poison Wyverns to every tenth Tower floor, with 500 gems on first clear ([03a0423](https://github.com/spolnik/oathbound/commit/03a0423)).
- [x] Implement Freeze, Shock, Shield, forced Burn ticks and passive fire healing with combat feedback ([03a0423](https://github.com/spolnik/oathbound/commit/03a0423)).

- [x] Bind 65 characters into six illustrated faction chapters with page navigation, search and rarity filters. Add roster filtering and sorting to Knights and Armory ([1d0f80a](https://github.com/spolnik/oathbound/commit/1d0f80a)).

- [x] Correct Blackguard’s gauntlets in battle stance and refit all four Tower mages with cupped hands, anchored orbs and continuously animated elemental staves ([1bb68f2](https://github.com/spolnik/oathbound/commit/1bb68f2)).

- [x] Give all 68 characters individual passives and add three mastery paths, leader auras and faction bonds ([c40403c](https://github.com/spolnik/oathbound/commit/c40403c)).
- [x] Add the Frozen Cathedral, Necropolis and Ancient Forge alongside Dragon hunts. Expand to 18 sets, seven gear slots, visible equipment, crafting, salvage, rerolls and saved loadouts ([c40403c](https://github.com/spolnik/oathbound/commit/c40403c)).
- [x] Build the Eternal Expedition with 12 branching crossings, persistent wounds, revivals, blessings, four guardians and permanent completion rewards ([c40403c](https://github.com/spolnik/oathbound/commit/c40403c)).

- [x] Remember Portrait or 3D across the Knights roster, Armory and browser reloads ([220566b](https://github.com/spolnik/oathbound/commit/220566b)).

- [x] Rebuild the Hall of Vows with a 3D helmet burst, timed sound, a featured arrival and inspectable results ([2ce6512](https://github.com/spolnik/oathbound/commit/2ce6512)).
- [x] Advance along a moving path through two waves of four guards before the boss in Dragon and all three equipment dungeons ([5016456](https://github.com/spolnik/oathbound/commit/5016456)).
- [x] Guarantee an Epic or higher within 20 summons, preserving counter progress and backup compatibility ([5016456](https://github.com/spolnik/oathbound/commit/5016456)).
- [x] Browse all 18 sets in the Forge, check drop chances and craft weapons for compatible wielders. Find gear under Knights and dragon hunts under Dungeons ([92aad32](https://github.com/spolnik/oathbound/commit/92aad32)).
- [x] Show new releases between battles, wait for autosave before refresh and let players defer the reminder for ten minutes ([21d6a14](https://github.com/spolnik/oathbound/commit/21d6a14)).

### Kingdoms · six standalone turn-based campaigns

- [x] Phase 1 · Explore The King’s Road in 3D. Reveal roads through fog, spend movement and advance days and weeks in an independent autosave ([2723d0f](https://github.com/spolnik/oathbound/commit/2723d0f)).
- [x] Phase 2 · Capture territory, collect income, fight patrols and revisit lairs for gold, wood, stone, ore, gems and experience ([2723d0f](https://github.com/spolnik/oathbound/commit/2723d0f)).
- [x] Phase 3 · Raise nine castle buildings over multiple turns. Recruit, train, equip and heal an independent company in each campaign ([2723d0f](https://github.com/spolnik/oathbound/commit/2723d0f)).
- [x] Phase 4 · Give the opposing lord the same movement, economy, recruitment, construction, loot and combat rules. Show enemy activity and territorial pressure ([2723d0f](https://github.com/spolnik/oathbound/commit/2723d0f)).
- [x] Phase 5 · Fight field battles, raid holdings, breach the capital and defeat the rival army. Track victories, honours, gallery discoveries and Veteran unlocks ([2723d0f](https://github.com/spolnik/oathbound/commit/2723d0f)).
- [x] Phase 6 · Verify roads, objectives, starting parties, player sieges and rival conquests in all six realms. Check map controls on phone layouts ([2723d0f](https://github.com/spolnik/oathbound/commit/2723d0f)).
- [x] I · The King’s Road. Capture two villages and take Highcastle from Darius ([2723d0f](https://github.com/spolnik/oathbound/commit/2723d0f)).
- [x] II · Blackwood. Clear three ruins and defeat the Dread King at Briar Hold ([2723d0f](https://github.com/spolnik/oathbound/commit/2723d0f)).
- [x] III · The Frozen Pass. Claim two gem towers and besiege the Ice Queen at the Winter Throne ([2723d0f](https://github.com/spolnik/oathbound/commit/2723d0f)).
- [x] IV · The Emerald Court. Restore three shrines and defeat King Aurelion at Lethwyn Palace ([2723d0f](https://github.com/spolnik/oathbound/commit/2723d0f)).
- [x] V · Karth Deep. Claim three iron mines and lead the dwarves against King Durgrim ([2723d0f](https://github.com/spolnik/oathbound/commit/2723d0f)).
- [x] VI · The Cinder Throne. Defeat dragons at two lairs and take the Basalt Citadel from King Mardok ([2723d0f](https://github.com/spolnik/oathbound/commit/2723d0f)).

- [x] Fit full-length artwork in summons and stabilize mage status animations at 4× ([f7eea6c](https://github.com/spolnik/oathbound/commit/f7eea6c)).
- [x] Rebuild the six maps with illustrated terrain, mounted movement, scouting, a minimap and multi-day routes. Verify open ground, roads, combat, phone controls and legacy saves ([ba0d919](https://github.com/spolnik/oathbound/commit/ba0d919)).
- [x] Reveal chests on arrival, show construction time, capture the rival’s worn gear and post a separate castle garrison. Check gate victories, breaches and saved guard assignments ([ba0d919](https://github.com/spolnik/oathbound/commit/ba0d919)).
- [x] Give the capital nine distinct 3D buildings and fixed plots. Verify daily construction, saved worksites, camera controls and completed buildings on desktop and phone ([c02308b](https://github.com/spolnik/oathbound/commit/c02308b)).
- [x] Block travel through unbeaten areas and garrison bridges. Verify dragon lairs and all three gear halls on both banks of every realm ([9d41807](https://github.com/spolnik/oathbound/commit/9d41807)).
- [x] Upgrade the timber keep to a reinforced keep and a stone citadel. Verify both rulers, all 18 building upgrades, income during construction and reloads ([6a13738](https://github.com/spolnik/oathbound/commit/6a13738)).
- [x] Keep the mounted company on the map across WebGL interruptions. Verify the last frame, recovery and flag fallback in Edge ([a492948](https://github.com/spolnik/oathbound/commit/a492948)).

## Summoning ceremony

- [x] Raise Seraph’s intact helmet as wings and runes open a portal for the arriving knight. Check free preview, replay, ten-pulls and reduced motion ([8da925a](https://github.com/spolnik/oathbound/commit/8da925a)).

### Kingdoms · expansion roadmap

Work through these phases in numerical order. Keep the six independent campaigns and old local saves playable throughout. Verify each system in simulation and in the browser.

- [x] Phase 7 · Field up to three companies per ruler, manage commanders and speed construction. Verify separate routes, reloading, garrisons, rival orders and interceptions ([c0d5f78](https://github.com/spolnik/oathbound/commit/c0d5f78)).
- [x] Phase 8 · Verify militia forts, reinforcements, forest ambushes, escorted caravans and rival defense. Test capturing shipments in battle ([89a40f5](https://github.com/spolnik/oathbound/commit/89a40f5)).
- [x] Phase 9 · Six governing factions with distinct powers, markets, taxation, population, loyalty, prosperity and research ([a7f0de0](https://github.com/spolnik/oathbound/commit/a7f0de0)).
- [x] Phase 10 · Verify branching castle charters, deployment from captured towns, six animated cities and two-sided sieges with rams, catapults and towers ([e14793d](https://github.com/spolnik/oathbound/commit/e14793d)).
- [x] Phase 11 · Branch knight careers, grant weekly commander powers and equip artifacts. Verify bonds, party composition, mirrored effects and phone saves ([450717e](https://github.com/spolnik/oathbound/commit/450717e)).
- [x] Phase 12 · Add weekly omens, moving sovereigns and neutral orders. Verify both pledges, patronage, chart navigation and artifact recovery ([7b96067](https://github.com/spolnik/oathbound/commit/7b96067)).
- [x] Phase 13 · Verify replayable map seeds and the Underkeep across all six campaigns, including hidden passages, underground battles, guarded exits and resumed expeditions ([299bbfe](https://github.com/spolnik/oathbound/commit/299bbfe)).
- [x] Phase 14 · Field up to eight kingdoms on one map. Verify truces, allied roads, scouting, trade, war declarations, capital sieges and resumed border conflicts ([055cc25](https://github.com/spolnik/oathbound/commit/055cc25)).

### Kingdoms · strategy and battlefield roadmap

- [x] Phase 15 · Coordinate reinforcements, withdrawals, scouting reports and time-limited diplomatic offers ([ff35204](https://github.com/spolnik/oathbound/commit/ff35204)).
- [x] Phase 16 · Show evolving holdings, construction, weekly seasons, daily weather and motion controls in all six realms ([2ac0404](https://github.com/spolnik/oathbound/commit/2ac0404)).
- [x] Phase 17 · Deploy formations per army, use terrain and cover, reposition during manual turns and earn battlefield objectives in both views ([e9a0214](https://github.com/spolnik/oathbound/commit/e9a0214)).

Blocked routes can now identify a reachable guard and center the map on that encounter, including Middle Hill outside Winter Throne ([866a05f](https://github.com/spolnik/oathbound/commit/866a05f)). A pending Kingdoms save can recover on refresh without replacing another tab’s newer revision ([e9a0214](https://github.com/spolnik/oathbound/commit/e9a0214)).

Verification covered 223 unit tests, 22 Kingdoms browser scenarios, five additional combat browser scenarios and a production build.

### Campaign pacing

Run `npm run kingdoms:balance` for four scripted Normal trials per chapter and configuration. The player pursues chapter objectives, forms one alliance in diplomacy games and declares war on the other houses from day eight. The two configurations also use different maps. Treat the results as a pacing check. They cannot isolate the effect of adding kingdoms or predict human win rates.

| Configuration | Wins | Losses | Still active after 90 days | Median finish day | Player at tier III | Story rival at tier III |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Two rulers, original maps | 21 | 2 | 1 | 34 | 0 of 23 | 4 of 23 |
| Eight rulers, seeded maps | 15 | 6 | 3 | 38 | 3 of 21 | 3 of 21 |

Finish days and castle tiers cover completed wars only. One original-map Starfall trial reached the time limit. Two seeded Ironhold trials and one seeded Briarwatch trial reached it.

### Single-player overhaul checkpoints

- [x] Phase 18 · Direct start and resume, six-realm selector, customizable campaigns, separate Kingdoms saves and local archive restore ([616af54](https://github.com/spolnik/oathbound/commit/616af54)).
- [x] Equipment and character art · Fit closed helms, retain bespoke designs, add rear detailing to the Blender models, check body and head turntables and update both dragons ([9d20e07](https://github.com/spolnik/oathbound/commit/9d20e07), [28f3fd6](https://github.com/spolnik/oathbound/commit/28f3fd6)).
- [x] Phase 19 · Selectable Grand prototype in all six realms. Checked 600 maps for surface connectivity, guarded crossings and three early destinations. Verified campaign reload, the minimap and mobile region header ([bff489e](https://github.com/spolnik/oathbound/commit/bff489e)).
- [x] Phase 20 · Weekly tavern offers, skill previews, an Epic rescue, 10/30 campaign guarantees, a three-way Legendary oath and catch-up XP ([ba4c87b](https://github.com/spolnik/oathbound/commit/ba4c87b)).
- [x] Phase 21 · Grand keeps can advance after five timber buildings, then six reinforced buildings and a qualifying feat. Repeat camps, ruins and shrines pay less XP ([bff489e](https://github.com/spolnik/oathbound/commit/bff489e)).
- [x] Phase 22 · Grand King’s Road war council, three interruptible victory routes shared with Darius, weekly intentions and route-specific story endings. Verified all three endings for both sides with staged battles and control changes ([35eeb6b](https://github.com/spolnik/oathbound/commit/35eeb6b)).
- [x] Phase 24 · First unattended baseline on eight seeded Grand campaigns and a repeatable opening audit via `node scripts/grand.mjs` ([35eeb6b](https://github.com/spolnik/oathbound/commit/35eeb6b)).
- [x] Phase 26 · Name and archive a turn, export a JSON copy, import into the archive and reopen with the active run preserved. Checked both map sizes in six realms and a real browser download and import ([cc5cab0](https://github.com/spolnik/oathbound/commit/cc5cab0)).
- [x] Gear and promotions · Reveal, compare, equip and temper finds, apply six rolled inscriptions and choose knight specializations after two field victories ([ba4c87b](https://github.com/spolnik/oathbound/commit/ba4c87b)).
- [x] Phases 23 and 25 · Painted building plans, Ironhold lighting, 30 illustrated story scenes with animated weather, replay and reduced motion. Inspected desktop and small-screen captures ([ba4c87b](https://github.com/spolnik/oathbound/commit/ba4c87b)). See the [art sources](docs/kingdoms-art.md).

- [x] Phases 19 and 22 · Ironhold opens with a prisoner trail, a payroll escort or raid, and a mill bargain. Repair the ferry for scheduled crossings on either bank. Verified alternate outcomes, deadlines, map controls, reload and 600 layouts ([cc91509](https://github.com/spolnik/oathbound/commit/cc91509)).
- [x] Phases 19–21 · Mounted relays, estate blockades, a village reserve, field spoils and emergency equipment for both armies. Choose mercy, ransom or a paid defection after a field victory. Verified both sides and browser persistence ([3639175](https://github.com/spolnik/oathbound/commit/3639175), [dcc8d1e](https://github.com/spolnik/oathbound/commit/dcc8d1e)).
- [x] Phases 21–24 · Contest the council by cutting supply roads. Escort delegates, weaken gates by capturing supply villages and read the last twelve illustrated weekly dispatches with links to the map. Compared three openings in 24 active scripted wars ([4d6bbba](https://github.com/spolnik/oathbound/commit/4d6bbba), [fa14b5f](https://github.com/spolnik/oathbound/commit/fa14b5f)).
- [x] Tactical combat and travel · Melee respects living front ranks in both directions. Hoofbeats follow the mounted rider. Opponent turns show active rulers and companies. The full-width End turn button has MP and AP immediately above it ([24bdd24](https://github.com/spolnik/oathbound/commit/24bdd24), [e71b0f8](https://github.com/spolnik/oathbound/commit/e71b0f8), [9f3330a](https://github.com/spolnik/oathbound/commit/9f3330a)).
- [x] Gear hunts · After a first clear, spend daily keep points on three-wave replays from anywhere, including at zero MP. Check the actual stat change at gear precision. Tested saved charges and fractional crit rolls ([adda1ce](https://github.com/spolnik/oathbound/commit/adda1ce), [6cd6102](https://github.com/spolnik/oathbound/commit/6cd6102)).

- [x] Phase 18 · Try unlimited Kingdoms summons beside Gallery, inspect the drawn knight and return to the same results. Verified the ceremony and unchanged browser saves on desktop and at phone width ([f3b7bec](https://github.com/spolnik/oathbound/commit/f3b7bec)).
- [x] Phases 20–21 · Compare visible armies, avoid lopsided attacks and train recruits on local patrols. Darius can ransom an Epic and earn his own battle or estate oath ([303cc81](https://github.com/spolnik/oathbound/commit/303cc81)) ([cb2baba](https://github.com/spolnik/oathbound/commit/cb2baba)).
- [x] Phase 22 · Protect the grain villages, cut emergency imports, pursue the relief company and sign a settlement with consequences in Grand Blackwood ([8d1dd20](https://github.com/spolnik/oathbound/commit/8d1dd20)).
- [x] Phases 21–24 · Forecast gate volleys and carry casualties into the keep. Both rulers can fortify a captured grain village for field surgery. Tested militia and posted defenders in both directions across reloads ([f0827a4](https://github.com/spolnik/oathbound/commit/f0827a4)).

- [x] Battle opening · Starting effects appear together on the first frame. Tested immediate control at 1× and preserved the first siege volley ([2571962](https://github.com/spolnik/oathbound/commit/2571962)).
- [x] Phase 19 · Open the Grand war table with M. Inspect dated scouts and trace cut income roads to the first known obstacle. Tested on desktop and phone layouts ([b432d8a](https://github.com/spolnik/oathbound/commit/b432d8a)).
- [x] Phases 21–22 · Deliver wages to secure the ferrymen’s vote, hire order escorts and protect the deciding delegate. Darius now weighs guard strength and advances toward his declared objective. Tested lost patronage, reloads and 24 seeded wars ([47bd5cf](https://github.com/spolnik/oathbound/commit/47bd5cf), [eda8cbc](https://github.com/spolnik/oathbound/commit/eda8cbc)).

- [x] Phases 21–22 · Scout the first volleys at Highcastle, cut village reinforcements or pay for mobile cover. Tested the siege from both sides with attacking companies and wall archers ([286263a](https://github.com/spolnik/oathbound/commit/286263a)).
- [x] Phase 23 · Siege causeways and moving water, local masonry, banners, braziers and arrow flights. Checked all six capitals in the browser and the Ironhold phone camera ([bf0dd31](https://github.com/spolnik/oathbound/commit/bf0dd31)).
- [x] Phases 21–24 · Stretch growth past level 7 only in new Grand Ironhold campaigns. Darius leaves the militia on watch if the reserves are too weak. Compare 32 seeded games including a dedicated blockade opening ([88b71e9](https://github.com/spolnik/oathbound/commit/88b71e9), [de93dec](https://github.com/spolnik/oathbound/commit/de93dec)).

- [x] Phase 22 · Inspect the five council seals and stop a three-vote coronation with a once-per-war appeal. Checked both rulers, mobile controls, reloads, fourth-vote protection and 32 repeatable wars ([6333874](https://github.com/spolnik/oathbound/commit/6333874)).

- [x] Phases 19 and 24 · Play one three-chapter story in each of Ironhold’s eight regions. Keep a local service or take an inscribed heirloom. Verified the 16 destinations across 100 maps and played through the first arc on mobile and desktop ([952c00c](https://github.com/spolnik/oathbound/commit/952c00c)).

- [x] Phases 21 and 22 · After five days without local or imported grain, Highcastle sends a relief force. Compare company routes to all five voting towns and four grain villages. Checked the deadlines, fog, redirects, company selection and 64 scripted wars ([b43947d](https://github.com/spolnik/oathbound/commit/b43947d), [30d38b4](https://github.com/spolnik/oathbound/commit/30d38b4)).

- [x] Phase 19 · Halt a Grand march when scouts first see a company on the route. Retain the unspent MP, review the threat on phone or desktop and preserve hidden ambushes ([37307ba](https://github.com/spolnik/oathbound/commit/37307ba)).

- [x] Phases 21 and 24 · Rally a routed company at its refuge, inspect a fresh reserve and carry the victor’s remaining health into follow-up field battles. Checked both rulers, saved orders and treatment costs ([9fce236](https://github.com/spolnik/oathbound/commit/9fce236)).

- [x] Phases 21 and 22 · Find a company that can reach a vote or its first obstacle before a coronation. Give the third rival company an independent objective. Verified two wins after appealing on the authored Veteran map and published the [64-war comparison](docs/kingdoms-single-player.md#active-opposition-check) with a reproducible report ([f8747bd](https://github.com/spolnik/oathbound/commit/f8747bd)).

- [x] Phase 23 · Inspect roofs, preview new buildings and upgrades, and locate scouted mines or mills. Verified all three Ironhold stages on desktop and phone layouts, the construction sheet, the WebGL fallback and the [castle workshop](docs/art.md#ironhold-castle-workshop) ([27bbc37](https://github.com/spolnik/oathbound/commit/27bbc37)).

- [x] Phases 19 and 23 · Stream travel detail around the camera, show the built Ironhold districts, give all eight regional stories painted landmarks and put freight, repair crews and river crossings on the map. Verified in 367 unit tests, 67 Kingdoms browser tests and the [Grand atlas review](docs/ironhold-landmarks.md) ([33b130c](https://github.com/spolnik/oathbound/commit/33b130c)).
- [x] Phases 21 and 22 · Supply Grand Ironhold marches from forts and linked villages. Show detour costs and fort savings, let grain villages defend the homeland and keep, carry wounds through same-day assaults and refit stripped companies from spare gear. Verified by 379 unit tests, 69 Kingdoms browser tests and [128 scripted wars](docs/ironhold-supply.md) ([680ebc0](https://github.com/spolnik/oathbound/commit/680ebc0)).
- [x] Phases 22 and 24 · Deliver sixteen illustrated letters across eight Ironhold districts, intercept royal orders and reopen your book of choices after a war. Verified in 420 unit tests, 77 Kingdoms browser tests and [64 scripted story runs](docs/ironhold-letters.md) ([35f90ea](https://github.com/spolnik/oathbound/commit/35f90ea)).

- [x] Party and battle controls · Default to highest level while preserving manual sort orders. Tap a model, bar or portrait to focus Auto attacks. Tested 3D taps, camera drag, both manual handoffs, multiple waves and screened targets ([22472ff](https://github.com/spolnik/oathbound/commit/22472ff), [c5ef4fb](https://github.com/spolnik/oathbound/commit/c5ef4fb)).
- [x] Phases 21, 22 and 25 · Grand Blackwood has two routes through [The buried bell](docs/blackwood.md). Escort families to safety or light three sanctuaries and collect the verses. Verified both endings and honors after reload, the 83 Kingdoms browser checks and 32 scripted wars ([06c0b47](https://github.com/spolnik/oathbound/commit/06c0b47)).
- [x] Phases 19, 23 and 25 · Added nine Blackwood map landmarks with lights for the bell, sanctuaries and risen guards. Checked 428 unit tests, 600 map layouts, seven map and campaign browser checks and the desktop and phone bell labels ([accfc17](https://github.com/spolnik/oathbound/commit/accfc17)).

- [x] Auto targeting · Follow the focused unit with a moving ground reticle, portrait badge and clearable name ([a9e94d5](https://github.com/spolnik/oathbound/commit/a9e94d5)).
- [x] Phases 19, 21 and 25 · Grand Frozen Pass has two endings in [The last crossing](docs/frozen-pass.md), alternating snowbound roads, supply cutoffs, beacon shields and two guides. Tested both endings, 64 beacon layouts and a new campaign from the book. Reviewed the nine winter landmarks on the map ([3bcecc3](https://github.com/spolnik/oathbound/commit/3bcecc3)).
- [x] Phases 21 and 22 · Hostile marches trigger battles beside a field company. One free Castle recall per realm each week. Defeated knights lose half HP and slow their own company by half for three movement days before upgrades. Tested 447 unit cases and 12 browser scenarios covering actual interception, recovery, recall, hunts and Frozen Pass ([3bcecc3](https://github.com/spolnik/oathbound/commit/3bcecc3), [e57dc26](https://github.com/spolnik/oathbound/commit/e57dc26)).
- [x] Phases 19, 21 and 25 · Grand Emerald Court adds three rival houses, living roads, asylum, four illustrated scenes and nine landmarks. Win by holding the Council Oak or taking Lethwyn Palace. [The exiled houses](docs/emerald-court.md) records both endings and 32 simulated wars. All 457 unit and 95 Kingdoms browser tests passed. Checked 64 shrine layouts and 600 Grand maps ([b0b9d8a](https://github.com/spolnik/oathbound/commit/b0b9d8a)).
- [x] Phases 19, 21 and 25 · Grand Karth Deep adds 21 underground stops, five mine lifts, contested ore and guard trains, a guild strike and a cannon siege. [The knocking shift](docs/karth-deep.md) records 48 completed wars across 12 maps. Normal median 51.5 days, Veteran 62.5. Verified 471 unit tests, 100 Kingdoms browser scenarios and 1,000 lift layouts ([7f21c75](https://github.com/spolnik/oathbound/commit/7f21c75)).
- [x] Phases 19, 21, 22 and 25 · Grand VI adds two roaming drakes, three clan halls, shifting ash storms, weekly recovery, inscribed gifts and two endings. [Dragon bonds](docs/cinder-throne.md) records all 48 wars across 12 maps. Normal median 49 days, Veteran 68.5 days. Verified 488 unit tests, 105 Kingdoms browser scenarios with targeted reruns, 600 Grand layouts and 1,000 dragon circuits ([8c7dad7](https://github.com/spolnik/oathbound/commit/8c7dad7)).

- [x] Phases 21, 22 and 25 · Added firekeeper orders, weekly rallies, an eight-day gate forecast and permanent winter siege damage to Grand Frozen Pass. Show field health and reserve attack options across all six Grand campaigns. [The last crossing](docs/frozen-pass.md) records 80 paired wars on 20 maps. All finished by day 94. Verified 500 unit tests and 24 distinct browser scenarios across the initial and follow-up checks ([7f3b58e](https://github.com/spolnik/oathbound/commit/7f3b58e)).

- [x] Phase 26 · Play [six short adventures](docs/short-adventures.md) with two captains per realm, branching roads, opening blessings, persistent wounds, a single camp, an optional Iron oath and 12 endings. Verified 509 unit tests, five browser scenarios and 7,680 simulated rides ([cbf2a55](https://github.com/spolnik/oathbound/commit/cbf2a55)).

- [x] Phases 21 and 22 · Preview a visible rival’s reach, check a shorter ride, run Barracks drills and fall back to the capital after repeated routs. [Field command](docs/field-command.md) compares 192 Ironhold wars, 32 tier II raids and spot checks in five other realms. Verified 520 unit tests and 22 browser scenarios ([c34ca4c](https://github.com/spolnik/oathbound/commit/c34ca4c)).

- [x] Phases 21 and 22 · Hold the field after 40 rounds on defense, remember failed support and compare reachable reserves before a rematch. [The rematch trials](docs/field-command.md#ironhold-rematch-trials) cover 128 wars and 44 holds. Verified 525 unit tests, 28 browser scenarios and the production build ([36a9787](https://github.com/spolnik/oathbound/commit/36a9787)).

- [x] Phases 20 and 24 · Deploy a new arrival from the tavern, summons or Chronicle. Preview spare gear and captain bonuses. The [muster roll](docs/muster-roll.md) records joining dates and first battles in the local campaign. Verified 532 unit tests, 34 browser scenarios, the production build and 64 scripted Ironhold wars ([307cd54](https://github.com/spolnik/oathbound/commit/307cd54)).

- [x] Phase 19 · Explore 25 Underkeep rooms and seven shafts in five Grand campaigns. Open a shared toll road or salvage an inscribed Epic weapon at each outer crossing. Karth Deep retains its rails. [The route check](scripts/underroads.mjs) verified 2,000 public fares and 3,000 return paths from the capital on 500 maps after losing every other shaft. Verified 538 unit tests, 11 browser scenarios and the production build ([dc81253](https://github.com/spolnik/oathbound/commit/dc81253)).

- [x] Gallery · Hide and restore custom gear while keeping the camera angle, zoom and stance. The browser remembers the choice. Verified the original mesh and material restoration, portrait comparisons and all seven equipped slots in Knights on desktop and at 390 px ([4b9957e](https://github.com/spolnik/oathbound/commit/4b9957e)).

- [x] Phases 19 and 23 · Show real construction on all six campaign maps and match [eight capital styles](docs/regional-capitals.md) in Blender, 3D and the illustrated fallback. Verified 18 map stages, 16 castle views, mixed-house reloads, missing map artwork, 542 unit tests, 17 browser scenarios and the production build ([c960c90](https://github.com/spolnik/oathbound/commit/c960c90)).

- [x] Phases 21 and 22 · Back a free town to stop a coronation or protect exposed seats with forts. Track Company III’s replacement vote and contest it on the map. All 128 [Ironhold trials](docs/field-command.md) finished. Verified 550 unit tests, 10 Kingdoms browser scenarios, two Gallery checks and the production build ([2ed9f14](https://github.com/spolnik/oathbound/commit/2ed9f14)).

- [x] Phase 26 · Replay victories in the [Dynasty chronicle](docs/dynasty.md) and connect all six campaigns through letters, returning stories and a choice of four local starting captains. Verified 20 letters, 80 captain combinations, archive recovery, phone layouts, 553 unit tests, 23 browser scenarios and the production build ([99835a4](https://github.com/spolnik/oathbound/commit/99835a4)).

- [x] Phases 19 and 26 · Open [Epic worlds](docs/epic-worlds.md) across all six campaigns. Choose from three geographies, share a map code and race the rival for four of six frontier keeps. Verified 600 maps with 247 sites in 14 regions, 1,901 guarded crossings and 147,000 single-site road detours. Passed 557 unit tests, 10 browser scenarios including a third-dawn win and mobile viewport reload, and the production build ([08a9114](https://github.com/spolnik/oathbound/commit/08a9114)).

- [x] Phase 26 · Warn when the rival can win at the next dawn. On the final turn the rival can leave reserves to challenge a reachable keep. Verified the same adjacent counterattack across six realms on days 3, 4 and 43, plus both frontier endings, 558 unit tests, six browser scenarios and the production build ([cc26de4](https://github.com/spolnik/oathbound/commit/cc26de4)).

- [x] Phase 26 · A chapter victory unlocks [Second Reign](docs/second-reign.md) with four illustrated coronations, weekly decrees, six starting allies with opposing courts and three optional challenges. Tested 108 allied openings, all eight challenge combinations, 36 two-week runs, 72 snapshot reloads, 564 unit tests, 19 browser scenarios and the production build ([b02628a](https://github.com/spolnik/oathbound/commit/b02628a)).

- [x] Phase 26 · [Rival crowns](docs/second-reign.md#rival-crown) open all six eastern starts, once-per-reign decisions, royal orders, western seats and twelve Dynasty letters. Verified 30 map variants, both victory routes in each realm, 579 tests, 22 browser scenarios and a production build. Paired eight-week checks covered 3,582 turns and 523 restores ([5ae48f5](https://github.com/spolnik/oathbound/commit/5ae48f5)).

- [x] Phase 26 · Allied estates support the western accord while the alliance holds. The council identifies each owner. Across 36 dedicated peace runs, negotiated wins rose from 16 to 22. Talks were interrupted 31 times. Verified 580 tests, eight browser checks and a production build ([821ee5e](https://github.com/spolnik/oathbound/commit/821ee5e)).

- [x] Phase 23 · [Castle workshops](docs/castle-workshops.md) show 27 illustrated interiors across the nine buildings and three tiers, regional benefits, costs and live completion days. Start construction in the book or the original plot. Verified 582 tests, 15 browser scenarios and the production build, including the illustrated fallback, missing artwork and portrait and landscape layouts ([11d967c](https://github.com/spolnik/oathbound/commit/11d967c)).

- [x] Phase 26 · [Scouting and border guidance](docs/second-reign.md#reaching-distant-seats) on the map and War table, direct access to the relevant court and rival scouting for disputed seats. Across 72 eastern trials, 71 finished within 90 turns, up from 43. The remaining accord concluded on turn 108. Verified 585 tests, 12 browser scenarios and the production build ([fb619f9](https://github.com/spolnik/oathbound/commit/fb619f9)).

- [x] Phase 26 · [Western siege watch](docs/second-reign.md#western-siege-watch) gives both crowns daily turns in eastern campaigns. The rival can recall a support company and retains a stronger gate watch. The siege warning offers a route to a visible estate or a shortcut to post guards. All 72 scripted campaigns finished by day 90. The rival won seven and attacked the player's gate in 12. Verified the [playable rehearsal](http://localhost:5181/scripts/siege-review.html), 589 tests, 17 browser scenarios and the production build ([89bba82](https://github.com/spolnik/oathbound/commit/89bba82)).

- [x] Phase 26 · [Fourth keep](docs/second-reign.md#fourth-keep) shows the dawn deadline, visible threats and the fastest company able to reach a keep in time. Across 72 Epic wars the rival broke a four-keep hold 29 times, ten on the last dawn. Verified the [defence rehearsal](http://localhost:5181/scripts/siege-review.html?frontier=defend), 591 tests, 20 browser scenarios and the production build ([779691b](https://github.com/spolnik/oathbound/commit/779691b)).

- [x] Phase 26 · [Frontier offensives](docs/second-reign.md#frontier-offensive) give rivals a new objective after two repelled sieges. Preview relief or a counterattack and inspect the treaty protecting a keep. Eastern Charter29 ended on day 116 after five player-controlled gate battles, down from 17 through turn 150. All 72 Epic wars finished by day 176. Verified the [two-company rehearsal](http://localhost:5181/scripts/siege-review.html?frontier=shift), 594 tests, 24 browser scenarios and the production build ([1f5bd2f](https://github.com/spolnik/oathbound/commit/1f5bd2f)).

- [x] Phase 18 · Rebuilt the crests and shaved sides on Korr and Nix, coiled Rakka and Zetha’s topknots and set new tines and garnets into King Mardok’s crown. [Compared five full turns](docs/model-review.md#cinderclan-reassessment), checked four closed helmets, reopened all 14 packed rigs in Blender and tested Gallery stance on desktop and a touch layout. Passed 595 tests, 13 browser scenarios and the production build ([2086e9b](https://github.com/spolnik/oathbound/commit/2086e9b)).

- [x] Phase 18 · Rebuilt the beards on eight dwarves, fitted metal braid clasps and shaped Durgrim’s crown, the Rune Warden’s helm and Thorek’s brow stone. [Compared full turns](docs/model-review.md#karth-reassessment) and five closed helmets, reopened all 14 Karth rigs and 119 packed images, checked Gallery battle stance on desktop and a touch viewport, and fielded a mixed company at Durgrim’s Keep. Passed 596 tests, 15 browser scenarios and the production build ([f74c85c](https://github.com/spolnik/oathbound/commit/f74c85c)).

- [x] Phase 18 · Rebuilt hair and leaf armor across all 13 Lethwyn units. Fitted Vaelis’s crescent, Naeris’s thorns, Caladren’s sun and Aurelion’s branching crown, shield tree and embroidered mantle. [Reviewed the full turns](docs/model-review.md#lethwyn-reassessment), ten closed helmets, Gallery stance on desktop and a touch layout, and the Lethwyn Palace battle. Reopened 13 rigs with 108 packed images in Blender. Passed 597 tests, 17 browser scenarios and the production build ([0d3599c](https://github.com/spolnik/oathbound/commit/0d3599c)).

- [x] Phase 21 · Tied storm beacons to the two grain villages and sapper attacks to fortified camps after two repulses. Showed live lights on each keep and opening effects in Castle, War Council and the assault forecast. Field winners carry wounds through same-day gate assaults. [Checked 128 full wars and 32 tier II raids](docs/field-command.md#ironhold-siege-signals), including both approaches on Highroad3. Passed 604 tests, 15 browser scenarios and the production build ([a588be8](https://github.com/spolnik/oathbound/commit/a588be8)).

- [x] Phase 22 · Added countermarches after a field defeat in Grand campaigns. Both sides can exploit a returning captain on the same tile. Select a blue or red marker to review the plan or change commander. [Compared 128 wars](docs/field-command.md#countermarch-in-grand-campaigns). Passed 611 unit tests, 10 browser checks and the production build ([3648e2a](https://github.com/spolnik/oathbound/commit/3648e2a)).

### Graphics 2.0

- [x] Loading screens · Show the crest before startup, hero and summon art while models load, and the chapter landscape until the map or castle is ready. Keep a retry for a missing entry module and an illustrated city if WebGL or its textures fail. Verified with deliberately delayed downloads, 611 unit tests, 15 browser checks and a production build ([43d79c1](https://github.com/spolnik/oathbound/commit/43d79c1)).

- [x] Graphics 1 · Rebuilt Rowan, Isolde, the Dread King and King Durgrim in Blender. Reviewed [full turns, facial likeness and four skill previews](docs/model-review.md#graphics-1). Reopened both packed scenes, checked the exported jaw profiles and passed 611 unit tests, 28 browser scenarios and the production build ([8aca24e](https://github.com/spolnik/oathbound/commit/8aca24e)).

- [x] Graphics 2 · Opened the [rain court](docs/rain-court.md) in the Tower. Added moonlit shadows, wet stone reflections, drifting smoke, animated braziers, distance-based strides, shield braces, directional falls, lit spells and scorch marks. Checked 1×, 2× and 4×, mobile and desktop, manual targeting, pause and reduced motion. Passed 615 unit tests, 24 browser checks and the production build ([d15fdb7](https://github.com/spolnik/oathbound/commit/d15fdb7)).

- [x] Graphics 3 · Raised the [campaign terrain](docs/highlands.md) with wind in the forests, flowing rivers, lava and weather lighting. Added walking and trotting horses, turning, cloth and dust, castle patrols and supply deliveries to active worksites. Kept painted landmarks and the fallback map. Passed 621 unit tests, 27 browser checks and the production build ([7bde55d](https://github.com/spolnik/oathbound/commit/7bde55d)).

- [x] Graphics 4 · Finished the [15 remaining Company figures](docs/model-review.md#graphics-4-company). Fitted eleven faces, reworked four enclosed helmets and added mantle hardware and engraved armor. Checked full rotations and skill previews. Passed 621 unit tests, 34 browser checks and the production build ([65c9b21](https://github.com/spolnik/oathbound/commit/65c9b21)).

- [x] Graphics 4 · Rebuilt [all 13 Lethwyn elves](docs/model-review.md#graphics-4-lethwyn) with fitted facial features, distinct eyes, swept ears and detailed hair and armor. Reviewed full turns and skill previews. Passed 621 unit tests, 28 browser scenarios, three extra mobile stance runs and the production build ([3818170](https://github.com/spolnik/oathbound/commit/3818170)).

- [x] Graphics 4 · Rebuilt [all 14 Karth dwarves](docs/model-review.md#graphics-4-karth), including a second pass on Durgrim. Added individual eye maps, fitted faces, woven hair, fur and articulated shoulder plates. Reviewed rotations, closed helmets and skills. Passed 621 unit tests, 28 browser scenarios and the production build ([de1a8d4](https://github.com/spolnik/oathbound/commit/de1a8d4)).

- [x] Graphics 4 · Rebuilt [all 14 Cinderclan goblins and hobgoblins](docs/model-review.md#graphics-4-cinderclan). Fitted faces and eyes, modeled ear cartilage and tusks, and reworked hair, jewelry and armor. Reviewed rotations, closed helmets and skill previews. Passed 621 unit tests, 28 browser scenarios and the production build ([dfb0fec](https://github.com/spolnik/oathbound/commit/dfb0fec)).

- [x] Graphics 4 · Rebuilt [Ashwing and Vesperwing](docs/model-review.md#graphics-4-drakes). Reviewed both rotations, straight airborne tails, flexing wings, both dragon coats and Gallery attacks. Passed 624 unit tests, 13 browser scenarios and the production build ([cb63106](https://github.com/spolnik/oathbound/commit/cb63106)).

- [x] Graphics 4 · Built [Ashwing’s hoard](docs/treasures.md) in Blender. Inspect Coalheart, Cinder Signet and Reliquary of Ash in the Forge. Verified rotation, zoom, reset and fallback images. Passed 624 unit tests, seven browser scenarios and the production build ([1259c05](https://github.com/spolnik/oathbound/commit/1259c05)).

- [x] Graphics 4 · Added breathing, weight shifts and class-specific guard adjustments in Gallery and combat, including manual targeting. Checked boot contact and two-handed grips across the humanoid roster. Passed 624 unit tests, 12 browser scenarios including two reruns after a development refresh, and the production build ([9e91f9b](https://github.com/spolnik/oathbound/commit/9e91f9b)).

- [x] Graphics 4 · Adjusted Ashwing and Vesperwing in flight. Their tails trail behind the hips, with a shallow curve, a lifted tip and delayed movement through a wingbeat. Checked both dragon coats and the wyvern. Passed 624 unit tests, five browser scenarios and the production build ([a8a151d](https://github.com/spolnik/oathbound/commit/a8a151d)).

- [x] Graphics 4 · Made [Ashwing’s hoard](docs/treasures.md) playable in Classic and Kingdoms. Target a dragon drop, compare two ring positions, equip an amulet and spend Burn with the animated Coalheart sword. Checked all sword grips, import, lock, loadout restoration and play at desktop and phone widths. Ran 20,000 collections and 1,200 seeded battles. Passed 633 unit tests, 14 browser scenarios and the production build ([1bb5024](https://github.com/spolnik/oathbound/commit/1bb5024)).

- [x] Graphics 4 · Rebuilt the [four Tower mages and three dungeon sovereigns](docs/model-review.md#graphics-4-tower-and-dungeon). Checked their visor openings, cloaks, weapons, stances and skill previews. Finished full rotations and close-ups for all 68 models. Passed 642 unit tests, 19 browser scenarios and the production build ([101d982](https://github.com/spolnik/oathbound/commit/101d982)).

- [x] Graphics 4 · Upgraded [campaign and dungeon battlefields](docs/battlefields.md) plus Eternal Expedition. Added 20 surfaces, distinct approaches, ice reflections, animated weather, tree canopies, grass and mechanical details. Fixed offstage auras. Checked both views and orientations, missing textures, combat and transitions. Passed 647 unit tests, 25 browser scenarios and the production build ([f6bd34d](https://github.com/spolnik/oathbound/commit/f6bd34d)).

- [x] Graphics 4 · Rebuilt [16 shields and the Magma Titan’s furnace maul](docs/model-review.md#graphics-4-shields-and-the-furnace-maul). Fitted heraldry and leather backs, checked hand and face clearance during blocks, animated flames and embers, and improved Gallery framing. Reopened five packed Blender scenes and reviewed all 17 turns, stances and skills. Passed 649 unit tests, 17 browser scenarios and the production build ([67ca06e](https://github.com/spolnik/oathbound/commit/67ca06e)).

- [x] Graphics 4 · Gave [61 fighters personal weapons](docs/model-review.md#graphics-4-personal-weapons). Fitted 15 swords, 14 axes, 15 bows and 17 staffs. Adjusted the guard poses to show the blade faces and checked cutting direction at impact. Reviewed turns and skills, reloaded six packed Blender scenes and tested weapon profiles and bowstrings. Passed 650 unit tests, 22 browser scenarios and the production build ([299f198](https://github.com/spolnik/oathbound/commit/299f198)).

- [x] Graphics 4 · Rebuilt [both gauntlets for 11 one-handed axe fighters](docs/model-review.md#single-handed-axes) and adjusted the elbow through impact. Checked Gareth and Corvin up close, reviewed turns and skill poses for all 11, and checked grip coverage and wrist clearance on exported models. Passed 651 unit tests, 13 browser scenarios and the production build ([ee1b1d7](https://github.com/spolnik/oathbound/commit/ee1b1d7)).

- [x] Graphics 4 · Gave [all six campaign regions](docs/highlands.md#six-campaign-regions) their own terrain, 3D bridges and wildlife. Added worn roads, foam around rocks, ice shelves and drifting lava crust. Verified crossing clearance on three map sizes, delayed and missing art, graphics recovery and saved campaigns. Passed 653 unit tests, 31 browser scenarios and the production build ([c3d4b7b](https://github.com/spolnik/oathbound/commit/c3d4b7b)).

- [x] Graphics 4 · Restaged the [Hall of Vows](docs/hall-of-vows.md) with an obsidian dais, candlelight, feathered wings, class-specific landings and ten-pull loading progress. Checked both boots on 43 heroes, tested skipping and replaying during downloads, and added a rehearsal for any recruit. Passed 654 unit tests, 32 browser scenarios and the production build ([2f941db](https://github.com/spolnik/oathbound/commit/2f941db)).

- [x] Graphics 4 · Added [Performance, Balanced and Cinematic presets](docs/graphics.md), a live signet preview, physically based armor polish, sky reflections and highlight bloom. Verified cold starts, delayed assets, saved campaigns, replay and backups. All three presets held 16.7 ms median frame intervals on a desktop RTX 5080. Passed 657 unit tests, 42 browser scenarios and a production smoke test ([aaa1fcc](https://github.com/spolnik/oathbound/commit/aaa1fcc)).

- [x] Graphics 4 · Fitted [both rings and the pendant](docs/treasures.md#worn-jewelry) on all 43 playable heroes, added close-ups in Knights and adjusted sword guards to keep cuffs clear of fingers. Reviewed all three fittings at rest and in battle stance. Checked real glove surfaces, all ten gear slots and a failed jewelry download. Passed 658 unit tests, 31 browser scenarios and the production build ([0a08c3c](https://github.com/spolnik/oathbound/commit/0a08c3c)).

- [x] Graphics 4 · Forged [four dungeon relics](docs/treasures.md#dungeon-relics) with individual models, effects, depth-based stars and independent hunts. Reviewed grips at rest and in battle stance on all 33 eligible knights. Compared 8,000 ordinary drops, 20,000 collection runs and 4,800 three-wave battles. Passed 666 unit tests, 35 browser scenarios and the production build ([bc62773](https://github.com/spolnik/oathbound/commit/bc62773)).

- [x] Graphics 4 · Fitted [six Blender armor families](docs/treasures.md#six-armor-families) to all 18 sets. Reviewed 43 knights from both sides, a full rotation per family and eight fighters together in the rain court. Verified every backplate pin, mixed sets, Forge try-on, retry and original gear. Passed 667 unit tests, 37 browser scenarios and a production smoke test ([be052d3](https://github.com/spolnik/oathbound/commit/be052d3)).

- [x] Graphics 4 · Opened [the Goldsmith](docs/treasures.md#the-goldsmith) with six Blender casts, two rolled properties, targeted drops and single-cut rework. Verified both hands and pendants on Gareth, Corvin and Isolde. Matched 8,000 ordinary drops and compared 2,400 seeded fights. Passed 673 unit tests, 39 browser scenarios and a production smoke test ([1814a32](https://github.com/spolnik/oathbound/commit/1814a32)).

- [x] Graphics 4 · Tuned [late dungeon fights](docs/treasures.md#dungeon-pacing) and linked matching gauntlet recipes. Tested 6,000 hunts, 120,000 ordinary rolls and 11,400 battles before and after tuning. Added a practice room, Frostbite and a live furnace meter. Passed 680 unit tests, 43 browser scenarios and the production build ([adf5d77](https://github.com/spolnik/oathbound/commit/adf5d77)).

- [x] Graphics 4 · Finished the [release checks](docs/graphics.md#release-checks) across all four graphics phases. Kept the startup crest visible during slow CSS downloads and confirmed retry after missing CSS or JavaScript. Checked 375 packaged assets and all 68 Blender models in both desktop and touch Gallery layouts. Passed 680 unit tests, 61 production browser scenarios, 23 development browser scenarios and the production build ([59e13f6](https://github.com/spolnik/oathbound/commit/59e13f6)).

### Campaign audio

- [x] Added the [spoken chronicle](docs/combat.md#campaign-narration) to all six campaigns. Recorded 297 local passages, mixed the music under speech and added pause, replay, mute and retry. Checked all encoded files, the six prologues, skipping, slow downloads and muted saves. Passed 680 unit tests, eight development audio scenarios, four production narration scenarios and the build (local commit `b5c0aed`).

### Character fittings

- [x] Rebuilt Rhaz’s axe glove and fitted Ring I around the third finger. Inspected Twin Adders with Sunderspark at rest, in guard and during the strike. Checked the original axe and added a twelve-point ring fit test. Passed 681 unit tests, 12 desktop and mobile browser scenarios and the build (local commit `d27d259`).

- [x] Checked [both ring slots and weapon grips](docs/model-review.md#hands-and-rings) on all 43 recruits. Rebuilt 59 shared glove models, adjusted bow and two-handed axe poses and verified the four packed Blender scenes. Passed 681 unit tests, 22 browser scenarios and the build (local commit `e6464b1`).

### [Wars of Renown](docs/reputation.md)

- [x] Shared reputation ledger, five territories, intelligence and gate announcements across six realms.
- [x] Discoverable venues, army commitments and rival competition.
- [x] Tower ascent, elemental checkpoints and summit rewards.
- [x] Ranked arena, tournaments, defence and champion honours.
- [x] Five branching map adventures with lasting rewards.
- [x] Underkeep settlement, industry, expeditions and alternate victory.
- [x] Campaign pacing, compatibility, browser review and local release.

Local release `7bad44b` passed 695 tests, seven browser scenarios and the production build. Verified the campaign selector, ledger and Tower route on 5180. In 18 simulations against an idle player the rival won on days 118–139.

- [x] [Adventures by realm](docs/reputation.md#adventures-by-realm) · Five adventures per realm, 30 different bosses, 30 illustrated heirlooms and 125 new narrated passages. Verified both finale paths, old saves, 18 rival simulations and every realm’s reward previews on 5180. Passed 703 tests, eight browser scenarios and the production build (local commit `9f89dd0`).
- [x] [Campaign heirlooms in 3D](docs/reputation.md#rebuilding-heirlooms) · 30 unique Blender models in the Forge, boss previews, loot and equipped gear. Checked front, side and rear views, rest and battle stances, weapon grips, ring sockets and save reload. Passed 704 tests, nine browser scenarios and the production build (local commit `61296ec`).

### [Grand Kingdoms · phases 27–29](docs/grand-kingdoms.md)

- [x] Phase 27 · Bring reputation, nine expedition destinations and rival progression to Grand and Epic maps in all six realms. Preserve older games and check campaign starts, gates, route access, endings and save reloads ([175feec](https://github.com/spolnik/oathbound/commit/175feec)).
- [x] Phase 27 · Make a fresh campaign simple to start. Add seeded secrets, legendary encounters and neutral powers ([175feec](https://github.com/spolnik/oathbound/commit/175feec)).
- [x] Phase 28 · Build six world events with competing decisions, map consequences and rival responses. Give named commanders memories, rivalries, growth, gear and rematches ([c1a9eef](https://github.com/spolnik/oathbound/commit/c1a9eef)).
- [x] Phase 29 · Give every knight branching specializations and skill gem sockets. Add risky corruption, boss-exclusive drops, 30 awakenings, visible equipment evolution and effects. Verify manual, automatic and AI battles ([7ca1c54](https://github.com/spolnik/oathbound/commit/7ca1c54)).

### [Tactical battles](docs/five-expansions.md)

- [x] Phase 30 · Replace battle command boxes with [painted skill medals](docs/battle-icons.md), cooldowns and a hold-to-inspect overlay for pointer, touch and keyboard ([e570640](https://github.com/spolnik/oathbound/commit/e570640)).
- [x] Phase 30 · Ashwing’s vault. Play a 3D hex battle with movement, terrain destruction, elemental reactions, telegraphed dragon phases and a treasure reveal. Verify the title trial and campaign rewards ([e570640](https://github.com/spolnik/oathbound/commit/e570640)).

- [x] Phase 30 · [Duel at the ridge](docs/five-expansions.md#duel-at-the-ridge) and Grand and Epic field duels. Both armies maneuver with sight lines, cover, flanks, backstabs and overwatch. Preview valid targets on hover or hold. Passed 744 unit tests, 14 browser scenarios and the production build. Auto won 45 of 60 seeded practice duels, averaging 12.5 rounds across all outcomes ([34d8656](https://github.com/spolnik/oathbound/commit/34d8656)).

- [x] Phase 30 · [Stormford](docs/five-expansions.md#stormford). Preview storm chains, oil fire, venom flares and shattering on skill icons. Fight on hexes at Grand and Epic crossings, in the field, underground, in adventures, Arena, Tower and Underkeep. Verified 750 unit tests, 12 browser scenarios and production build. Ran 2,160 seeded encounters including 1,200 tactical battles with no round-limit draws ([21a9944](https://github.com/spolnik/oathbound/commit/21a9944)).

- [x] Phase 30 · Attack directly on a 3D model, including during Move. Read ally and enemy health by color, check distances and tap a locked enemy for the reason and gold attack positions. Auto stages melee behind blocked passes. Verified 754 tests, 15 desktop and phone scenarios and the production build ([36e01a9](https://github.com/spolnik/oathbound/commit/36e01a9)).

- [x] Phase 30 · [Gear hunts](docs/five-expansions.md#gear-hunts). Fight through both guard waves and the final chamber on hexes in Grand and Epic. Dodge Whiteout, Soul tithe and Crucible. Ashwing’s Vault inferno hits everyone every third breath. Verified the production build, 761 tests and eight browser scenarios including reward persistence. Auto won all 600 borrowed-party practice runs. All 519 infernos hit every survivor ([615f469](https://github.com/spolnik/oathbound/commit/615f469)).

- [x] Phase 30 · [The causeway](docs/five-expansions.md#the-causeway) and [full-board attacks](docs/five-expansions.md#full-board-attacks). Climb ladders, breach the gate, or order an extra volley at Grand and Epic strongholds in all six realms. All 26 legendary and mythical opponents now telegraph named attacks that reach every living knight. Verified 807 tests, 16 browser scenarios and a production build. Both sides won with manual orders and Auto. Neither the 400 Auto trials nor the 400 crew-order checks reached the round limit ([c0c1580](https://github.com/spolnik/oathbound/commit/c0c1580)).

- [x] Phase 30 · [Roaming dragons](docs/five-expansions.md#roaming-dragons) and foreign court sieges. Bring the wandering dragon and ford crisis into tactical combat. Sarra and Orruk have distinct layouts and retain their names through the report. Verified 811 tests, production build and three WebGL scenarios. In 50 seeded Grand hunts per dragon the starting company lost every level 1 attempt and won every level 10 attempt. Revisit this steep difficulty change in campaign balancing ([0cf5277](https://github.com/spolnik/oathbound/commit/0cf5277)).

- [x] Phase 30 · Continuous stone walls, firelit bastions and moving gates across the entire siege board. Verified both cameras on desktop and narrow screens, plus a campaign siege ([f70dd7f](https://github.com/spolnik/oathbound/commit/f70dd7f)).

- [x] Hosted graphics · Keep verified artwork and models on device as they load. Graphics offers separate downloads for both sets. Interrupted battles and landscapes can retry without reloading saves. Verified 811 tests, 19 loading and graphics scenarios and a production build. Run `node scripts/check-art-cache.mjs` after building to exercise corruption, partial responses and a second siege with zero repeat model requests ([6fc9fdd](https://github.com/spolnik/oathbound/commit/6fc9fdd)).

- [x] Phase 30 · [Ride of the Vanguard](docs/five-expansions.md#ride-of-the-vanguard). Nearby companies can charge or heal along a column. Brace to protect the knights behind you. Verified 816 tests, a production build and nine browser scenarios including portrait orders, desktop and narrow controls. In 200 Auto trials, the player won 173 with no round limits. All 600 arrivals were charges in this healthy starting party. Wounded parties selected relief in targeted tests ([166a236](https://github.com/spolnik/oathbound/commit/166a236)).

- [x] Phase 30 · [Tower and Arena runes](docs/tactical-balance.md) in Grand and Epic. Tested all 2,400 ladder encounters and 24 wars with and without tactical combat. Fixed an Epic neutral blockade and field duel saves on open ground (local commit `eeceb95`).

- [x] [The orchestral score](docs/score.md) · The Long Road and The Broken Gate follow exploration and battle. Verified an interrupted music download, both audio signals, the return to exploration, mute, narration and hidden tabs. All 826 unit tests and 21 browser checks passed, alongside the production build (local commit `8b70dd2`).

- [x] Phase 33 · [Ashes of the First King](docs/treasures.md#ashes-of-the-first-king). Target Ashwing’s legendary amulet in the Forge. Burning kills chain and the fifth explosion at +16 summons a spectral guard. Checked manual and Auto in the [local trial](http://localhost:5180/#ashes), 3D and portrait combat, gear capture, backups, attribution, revivals and wave boundaries. Passed 836 tests, nine browser scenarios and the build (local commit `1322c64`).
- [x] Phase 33 · [Tiered prefixes and suffixes](docs/treasures.md#prefixes-and-suffixes). New ordinary Rare and better gear rolls up to six modifiers. Preview rolls for free, compare actual stat changes, reroll or consume a spare to transfer an affix. Verified legacy items, upgrades, protected sale, loadouts, capture, archives, backups and phone and desktop layouts. Passed 843 tests, nine browser scenarios and the build (local commit `899da13`).
- [x] Phase 33 · [The royal forge](docs/treasures.md#the-royal-forge). Find 11 Ancient bases, polish gear, fuse two Legendaries or preview and commit to a corruption rite. [Practice](http://localhost:5180/#forge) uses a borrowed set. Tested all outcomes, protection, capture, rival upgrades, restoration and gear hunts. Passed 851 tests, 11 browser scenarios and a production build. Checked the Iron helm from four angles and the Gale sword without the borrowed helm. Edge reached the 3D view from a fresh title screen in 2.00 s at 1366×818 and 1.14 s at an emulated 390×844 with touch. Both sampled 73 animation callbacks in 1.22 s with zero horizontal overflow. Physical phone performance remains unverified (local commit `aedbbe9`).
- [x] Phase 33 · [Linked equipment runes](docs/treasures.md#linked-runes). Discover six recipes across chests, ruins and hunts. Both rulers can carve marks, equip pairs and capture them from defeated knights. Preview changes and [try the links against Ashwing](http://localhost:5180/#runes). Verified transfers, sealing, removal, backups, capture, rival spending and combat. Passed 860 tests, 12 desktop and mobile-layout browser scenarios and the production build (local commit `6abb496`).
- [x] Phase 31 · [Ride through the valley](docs/five-expansions.md#ride-through-the-valley). Opt into **3D** on the Kingdoms map. Ride, inspect a crossing, rotate, zoom down to town and enter the Castle screen. Tested ground and sight across six realms on Classic, Grand and Epic. Inspected all six Classic capitals on Performance with reduced motion. Verified the mine capture, MP, end turn, open bridge and WebGL loss fallback in Edge. Passed 865 tests, nine browser scenarios and the production build. Grand loaded the 3D view and city kit in 0.62 s at 1366×818 and 0.54 s at 390×844 with touch emulation. Both showed 61 drawn frames over two seconds at the keep without horizontal overflow. Physical phone performance and unassisted player feedback remain open (local commit `9443185`).
- [x] Phase 31 · [Seasons and supply](docs/five-expansions.md#seasons-and-supply) bring working freight roads, weekly caravans, secondary companies, wildlife, daylight, precipitation and temporary scouted ice crossings to the 3D map. Passed 869 tests, eleven browser scenarios and the production build. Grand loaded in 0.63 s at desktop size and 0.56 s with touch emulation, with 60 draws in two seconds at both sizes (local commit `f72739e`).
- [x] Sound · [Weapon sounds](docs/score.md#weapon-sounds) mix 60 layered cuts of swings, impacts, armor and falls, with separate fades at 1×, 2× and 4×. Verified recovery after a failed download, pause, music transitions, 871 tests, four browser scenarios and the production build (local commit `3ce8f31`).
- [x] Lighting · Compared the 3D valley, castle, gate, battlefield, Rowan and Isolde. Added terrain shade, moving cloud shadows, warmer gates, reflections and self-shadowing on armor. Verified 871 tests, 16 browser scenarios and the production build. Grand loaded in 0.79 s at desktop size and 0.62 s with touch emulation, with 61 and 60 drawn frames respectively in two seconds. Physical phone performance remains untested (local commit `303aa45`).

- [x] Phase 31 · [Travel guide and regional landmarks](docs/five-expansions.md#travel-guide) across six campaigns. Inspect the Tower, Arena, hunt sites and chapter objectives before committing to travel. Rebuilt both mounted standards and the cavalry escort. Grand opened in 0.91 s at desktop size and 0.58 s with touch emulation, with 61 and 60 draws in two seconds. Physical phone performance is unverified (local commit `60820c0`).
- [x] Phase 34 · [Character dialogue](docs/combat.md#campaign-narration) uses 48 local voices. All 980 new takes decoded in Edge. Tested both pages in each of the six prologues, pause, replay, skip, mute, retry and slow downloads (local commit `60820c0`).
- [x] Combat and gear · Directional falls, timed landing audio, decisive 1× Action camera shots and portrait-based loot comparisons. Checked static cameras, reduced motion, speed changes, multi-kills and ring assignments on desktop and phone layouts. Passed 879 unit tests and the production build (local commit `60820c0`).
- [x] Phase 31 · [Construction in the valley](docs/five-expansions.md#construction-in-the-valley). Inspect nine plots and the keep, preview construction, order upgrades and follow work across days on the 3D map. Verified save recovery, keep upgrades, workshop access and movement points. Passed 883 tests, 18 browser scenarios and the production build. Phone checks used touch emulation (commit `30807a1`).
- [x] Phase 31 · [Estates on the road](docs/five-expansions.md#estates-on-the-road). Scouting shows damaged freight houses, construction crews, fortifications and Ashwing’s scars. Follow blocked deliveries back to a visible obstacle. Verified a two-day march across a reload and town visit, saved reconstruction, arrival at the gate and supply recovery. Traced deliveries in 18 realm and map size combinations. Passed 890 tests, 23 browser scenarios and the production build. Phone layouts used desktop emulation (local commit `67f391b`).
- [x] Phase 32 · [Civilization specializations](docs/five-expansions.md#civilization-specializations). Choose the ruler and rival separately. Build Redmarch and choose between economic and military research in all seven factions. Checked 294 campaign and faction setups, nine 3D and illustrated castles, save recovery and combat effects. Passed 902 tests, 11 browser scenarios and the production build. Phone checks used emulation (local commit `1cafb6c`).
- [x] Phase 32 · [Wonders of the river](docs/five-expansions.md#wonders-of-the-river). Both rulers can build and contest seven faction wonders in Classic duels. Replaced the long muster with daily marches after day two and prioritized reachable battles. All 294 [faction trials](docs/five-expansions.md#faction-trials) ended, with 107 rival victories and 29 wonder endings. Verified 910 tests, 31 browser scenarios, 91 new local recordings and the production build. [Preview construction and endings](http://localhost:5181/scripts/wonders.html) without changing your campaign (local commit `1c1c712`).
- [x] Phase 32 · [Faction orders](docs/five-expansions.md#faction-orders). Each Hall of Vows tier offers one unowned Rare, Epic or Legendary recruit. Choose by portrait and passive or pay less for a random knight. Both rulers use the same seven orders and existing playable roster. Verified 915 tests, 22 browser scenarios with desktop and emulated phone layouts, the production build and [294 simulated wars](docs/five-expansions.md#faction-order-trials) with 97 rival victories and 21 wonder endings (local commit `450e396`).
- [x] Phase 32 · [Academy districts](docs/five-expansions.md#academy-districts) and [Epic four keeps](docs/epic-worlds.md). Choose among 14 designs across seven houses. Six independent courts can earn a frontier ending. All 294 Classic wars resolved, with 139 rival wins. In 18 isolated Epic trials the courts won three. In 18 home-defense trials the primary rival won all 18. Map balance remains open (local commit `9b0f546`).
- [x] Phase 31 · [Valley lighting and the WebGPU pilot](docs/visual-quality.md). Inspect the Academy with bloom, drifting mist and sparks on WebGPU or its WebGL 2 fallback. Valley travel adds changing sunlight, wind, waterfall spray, fireflies and mist on the existing renderer. [Compare scenes locally](http://localhost:5181/scripts/academy.html) (local commit `9b0f546`).
- [x] Phase 30 · [Aldric pilot](docs/model-review.md#aldric--weighted-mantle-pilot). A weighted four-bone cloak and five Blender actions with Meshopt reduced his GLB from 5,440,004 to 3,068,132 bytes. Checked the turntable, grip and armor fits, duplicate pose isolation and Ashwing through the reward reveal. The combined milestone passed 931 automated tests, 17 development and five production browser scenarios, interrupted cache recovery and the production build. Phone layouts used emulation (local commit `9b0f546`).
- [x] Phase 33 · [Treasure reveals](docs/treasures.md#a-closer-look-at-the-hoard). Choose one of eight trial targets in [Ashwing’s vault](http://localhost:5180/#ashwing) and [Hunts](http://localhost:5180/#hunts). Inspect campaign drops with a sweep of light, a replayable chime and WebGL recovery. Checked 44 WebGPU models, including six jewels and thirty awakened heirlooms. Passed 931 automated tests, the production build and 16 production browser scenarios including missing art, selected rewards, Forge controls and campaign persistence. Phone layouts used desktop emulation (local commit `346fc68`).
- [x] Phase 34 · [The three notches](docs/five-expansions.md#the-three-notches). [Rehearse Rowan’s council](http://localhost:5180/#rowan) or take her petition on day two in Grand and Epic Ironhold. The marked mill, deadline, Elara’s bond, armed rebellion, equipment recovery and four possible letters to Blackwood carry through saves. Checked 26 locally voiced passages, silent portraits, both combat outcomes, negotiations, the dynasty prologue and the reply. Passed 938 automated tests, eight production browser scenarios and the build. Phone layouts used desktop emulation (local commit `df502f5`).
- [x] Phase 34 · [The green company](docs/five-expansions.md#the-green-company). In [Rowan’s council](http://localhost:5180/#rowan), grant safe passage to send her riders to Oakfell with their gear. The cart ambush, a two-day meeting window, peace through rebuilding and a fifth Blackwood letter persist through saves. Inspect their treasures with WebGPU lighting or the WebGL fallback. Verified 34 local recordings, 944 automated tests, the production build and 16 browser scenarios. Phone layouts used desktop emulation (local commit `2b27dbb`).
- [x] Phase 30 · [Adventure battle plans](docs/five-expansions.md#adventure-battle-plans). Save a formation, inspect all three hunt rooms and choose an engine at six chapter sieges. Checked opening placements across 90 campaign stages and 200 Tower floors, depth hazards, manual rune capture, retries and all 12 Expedition crossings. Passed 957 tests, nine production Edge scenarios and the build. [2,500 paired Auto comparisons](docs/tactical-balance.md#adventure) used synthetic gear and fixed seeds. Phone layouts used desktop emulation (local commit `a961ea0`).
- [x] Phase 30 · [Short Adventures](docs/short-adventures.md). Scout all 30 encounters and save a deployment per ride. Two fortresses, Ashwing, Whiteout and Crucible share their opening hexes with the live battle. Verified wounds, escorts, blessings, reloads, siege orders and endings with 964 tests, a production build and ten browser scenarios including emulated phone layouts. Compared 11,520 seeded Auto rides across three formations (local commit `48e4c1f`).
- [x] Phase 30 · [Kingdoms battle plans](docs/five-expansions.md#kingdoms-battle-plans). Preview enemy reach, siege damage and hunt rooms in every campaign size. Classic and Renown now play on hexes. Renown reserve captains can pursue legal expeditions. Passed 994 tests, the production build and 12 browser scenarios with phone layouts emulated. All [192 scripted campaigns](docs/tactical-balance.md#classic-kingdoms-and-wars-of-renown) ended and all 3,600 ladder encounters had boards (local commit `a682fb1`).
- [x] Phase 31 · [Academy lighting recovery](docs/visual-quality.md#rendering). Under simulated device loss, Thornwatch reopened with the same lantern effects on WebGL 2. A second failure kept the selected district available in the illustrated plans. Passed 994 tests, the production build and 11 Academy and treasure browser scenarios on desktop Edge (local commit `f544db7`).
- [x] Phase 30 · [Dragon fire](docs/five-expansions.md#dragon-fire). The red and black dragons light the battlefield with moving jets, smoke, oil, sparks and a pressure wave. The warning stays on the current strike while it lands. [Measured the first breath and inferno](docs/visual-quality.md#ashwings-breath) on WebGL 2. Verified 994 tests, the production build, seven rehearsal scenarios, the three dungeon hazards and six production vault checks including a campaign replay. Phone widths used desktop emulation (local commit `ab33bb7`).
- [x] Phase 30 · [Native WebGPU trial](docs/visual-quality.md#native-webgpu-trial). In [Ashwing’s vault](http://localhost:5180/#ashwing), select WebGPU lighting before entering to see the new fire, rock, mist and armour shaders. Compared both renderers on the same board. Verified manual play, Auto through the inferno and rewards, rematches, missing adapters and simulated mid-turn loss. Passed 994 tests, the production build, ten development and thirteen production browser checks (commit `1f70fab`).
- [x] Phase 32 · [Wonders of the river](docs/five-expansions.md#wonders-of-the-river). [Defend or raid](http://localhost:5180/#wonders) any of seven wonders in a borrowed four-kingdom Ironhold game. Both crowns can build in Renown, Grand and Epic story maps. Cut supply roads to stall construction. Hostile courts can seize the works. Verified 48 prepared campaign positions, simulated both practice outcomes, checked save isolation, seven models and fallback on the painted map. Passed 1,010 tests, the production build, 19 development and 16 production browser checks. Phone sizes used desktop emulation (commit `51b0526`).
- [x] Phase 32 · [Independent court victories](docs/five-expansions.md#independent-court-victories). All six independent seats can commission, supply and defend a wonder on Epic story maps. Diplomacy shows their requirements and lets you locate the works. [Challenge the court](http://localhost:5180/#wonders) in a three-way race with Darius and the Golden Hart. Passed 1,019 tests, the production build, 21 development and 18 production browser checks including emulated phones. Tested two seeds across all six Grand campaigns (commit `ad46f03`).
- [x] Phase 31 · [3D valley performance](docs/visual-quality.md#3d-valley-performance). Skip unseen landmarks while retaining shadow casters and stop redrawing paused maps once the camera settles. In one desktop Balanced comparison the river sent 24% fewer triangles per frame and the wider view sent 19% fewer. Passed 1,020 tests, the production build and 18 development browser checks. Measured narrow desktop Performance and native WebGPU Ashwing separately (commit `a3a3943`).
- [x] Phase 30/32 · [Prepare company](docs/five-expansions.md#prepare-company). Preview spare gear, skill paths, gems and optional rune costs per knight. Compare visible rival builds before committing. Free preparation raised the scripted west from one to five victories in [twelve matched Grand wars](docs/tactical-balance.md#preparing-the-western-company). The [3D valley stops drawing behind dialogs](docs/visual-quality.md#map-rendering-behind-dialogs). Passed 1,027 tests, the build and 11 production browser checks (commit `83c791a`).
- [x] Phase 30 · [WebGPU dragon lairs](docs/visual-quality.md#dragon-lighting-in-kingdoms-and-adventure). The Graphics menu enables enhanced lighting for both guard waves and red or black Ashwing. Verified a Grand replay, a simulated device loss with three equipped relics, saved rewards and a narrow Hard Adventure victory. Added a 4× fight profiler. Passed 1,028 tests, the production build and 12 production browser checks (commit `7d7988a`).
- [x] Phase 30 · [Single scene pass for dragon bloom](docs/visual-quality.md#single-scene-pass-for-dragon-bloom). Reuse the HDR scene for bloom. The measured Balanced 4× fight went from 1,156 to 756 draws per frame and from 4.21 to 2.79 million triangles. Checked twelve captures, same-frame camera changes, 1,028 unit tests, the production build and six production browser scenarios (commit `a7086fd`).
- [x] Phase 31 · [Town memorials](docs/five-expansions.md#town-memorials). Capture a castle town or recover from a village raid. Watch roofers and masons rebuild the hall, then find the dedication in Estates. [Tour the six regional designs](http://localhost:5180/#memorials) without touching a save. Checked Classic, Grand and Epic maps, all 1,032 automated tests, the production build and 16 production browser scenarios. [Profiled reconstruction](docs/visual-quality.md#town-reconstruction) in desktop Edge (commit `3faca61`).
- [x] Phase 30/32 · [Prepared armies on Epic](docs/tactical-balance.md#epic-preparation-and-blackwood). The test player now escorts families and can pursue the buried bell after two repulses. Eighteen Irongate wars finished with eight western, nine rival and one independent frontier victory over 21,203 tactical battles. The historical script remains available for comparisons (commit `3fe027f`).
- [x] Phase 31/32 · [Epic river expeditions](docs/tactical-balance.md#epic-river-expeditions). Choose the keep or river contest at campaign start. Daily marches for qualified courts raised participation from 9 to 15 of 36 wars, with two court wins in each sample. [Retained the 3D valley](docs/visual-quality.md#epic-map-and-council-visits) during read-only Realm and Diplomacy visits. The map stopped drawing in Diplomacy and resumed without new buffer requests. Passed 1,035 tests, the production build and 22 production browser checks including emulated phones (commit `6d4a5ea`).
- [x] Phase 31 · [Direct 3D campaign entry](docs/visual-quality.md#direct-3d-campaign-entry). Graphics can skip the painted map on start and resume. Timed Continue to valley ready at 1.60 seconds directly and 4.18 seconds via the atlas on desktop Balanced. Optimized Epic gravel and grass, removed redundant map setup during story scenes and fixed reused WebGL canvas state. Verified 1,036 tests, the production build and 17 production browser scenarios with all six capitals and a simulated context loss (commit `91cfb9f`).
- [x] Phase 30/32 · [Cavalry on the arrival round](docs/tactical-balance.md#cavalry-on-the-arrival-round). Auto may signal once before movement. Manual orders stay locked. The [practice field](http://localhost:5180/#cavalry) highlights wounded columns and revised routes. In 576 paired encounters, 610 of 1,152 arrivals changed HP, up from 74. Rival commanders can leave stalled works to reopen a visible supply road. All 24 Grand campaign simulations finished (commit `96b9b95`).
- [x] Phase 31 · [Shared rider geometry](docs/visual-quality.md#shared-geometry-for-mounted-companies). Six map riders share rigid geometry while keeping separate cloth and motion. Their vertex and index data fell from 9.59 to 3.26 MiB. Verified 1,041 tests, the production build and 11 production browser scenarios including the six capitals (commit `96b9b95`).
- [x] Phase 30 · [3D battle frame timing](docs/visual-quality.md#tactical-frame-timing). Prime WebGL shaders during loading, reuse unchanged board textures and composite battle numbers and health layers. In four desktop replays at 4×, p95 was 16.8 ms and the longest interval was 50.1 ms. Verified 1,043 unit tests, the production build, 19 browser scenarios and one WebGPU workshop test (commit `b79e61e`).
- [x] Phase 34 · [One Red Lantern formation study](docs/short-adventures.md#the-ice-queen-and-spearhead). On the second set of seeds the same companies won 315 of 318 Ice Queen fights with Spearhead and 159 with Shield wall. Auto evaded every Whiteout in both sets (commit `b79e61e`).
- [x] Phase 30 · [Ashwing’s board detail](docs/visual-quality.md#ashwings-board-detail). The first four heroes and Ashwing share full-detail vertex data across two levels. Meshopt reduced their combined file size from 41.5 to 30.8 MiB. Mean submitted triangles fell 38% in the desktop vault replay. Verified all 25 original turntable images, 1,044 unit tests, production build, cache recovery and 13 production browser checks (commit `57b7d1f`).
- [ ] Playtest the 20–40 hour campaign target with players on Grand and Epic.
- [ ] Phase 18 · Verify the first-session and art direction targets with new players. Compare Grand’s opening with Classic.

## In progress

### Quality playtests

These are the player’s starting scores. The goal is 10 in each category. Record observed decisions and blockers from unassisted play before rescoring. Simulation outcomes alone cannot establish enjoyment or human win rates.

| Category | Start | Next playtest |
| --- | ---: | --- |
| World exploration | 8 | On each campaign, follow two competing opening routes. Record the discoveries and what the other route costs. |
| Strategic depth | 8 | On a shared seed, compare a siege, an economic win and denying a frontier oath. Verify the player can recognize and counter each threat. |
| Tactical combat | 7 | In the vault and a siege, have a new player identify legal targets, predict the next hit, use cover and explain a destroyed tile without coaching. |
| Faction diversity | 6 | Play all seven houses on one seed. Compare first recruits, specialization, district, battles and the route to victory. Flag identical openings. |
| Character progression | 9 | Build the same captain for two roles. Verify each changes a decision in combat and survives save and reload. |
| Equipment and crafting | 9 | Hunt a named piece, compare a drop, craft and equip it. Check the visible fit and explain the tradeoff with the old build. |
| Kingdom management | 9 | Reach the third keep tier on desktop and phone. Follow construction, district income and supply disruption without opening the manual. |
| Strategic AI | 5 | Run each chapter separately with several seeds and play styles. Review idle days, stalled courts, missed defenses, treaty violations and paths to victory. |
| Replayability | 7 | Replay a chapter with the same seed and a different ruler, then a different seed. Compare routes, alliances, endings and repeated chores. |

### [Visual quality and loading](docs/visual-quality.md)

- [ ] Review all eleven visual systems in motion on desktop, phone, reduced motion and Performance. Compare the same camera and seed. For 3D changes track entry time, p95 frame interval, draw calls, triangles and memory. Repeat the valley and Ashwing profiles and check for visible regressions.
- [ ] Follow the [seven 3D upgrades](docs/visual-quality.md#next-3d-upgrades) in Ashwing’s party. Extend the first five models’ detail and compression work to other classes. Test KTX2 on cloth and a face, then compare body rigs, motion and lighting in playable battles.
- [ ] Extend the Blender pilot through all six animation checks, from skeletons to class-specific stances. Inspect each class, weapon and body type before wider rollout.
- [ ] Measure the six asset improvements from cold download through repeat battles. Check skinning, compressed geometry, texture fidelity, memory and fallback behavior.
- [ ] Profile further [Epic entry](docs/visual-quality.md#direct-3d-campaign-entry) improvements in viewport painting, rider initialization and the first shader compilation. Check cold entry over slow connections. Measure sustained GPU load and transparent overdraw on physical phones. Test recovery on hardware. Check peak memory and frame times over repeated transitions between overhead and full geometry. Protect close views and hair silhouettes. Keep WebGPU opt-in pending performance tests on a wider range of devices.

### [Five expansions · Ashwing first](docs/five-expansions.md)

- [ ] Phase 30 · Review recovery and roaming dragons on additional seeds. Check the rival’s five wins in six Fairwater campaigns using other western openings. Check frame timing and battle entry on physical phones. After the [status badge change](docs/visual-quality.md#status-badges-on-narrow-screens), trace the remaining 83 ms gap in round six of Ashwing’s 4× Auto replay on the narrow layout.
- [ ] Phase 31 · Test longer marches under changing weather and blockades. Check multiple simultaneous caravans and physical device performance.
- [ ] Phase 32 · Investigate the 45–4 player advantage on Ironhold, 43–6 on Copperhall and 4–45 on Starfall. Check which conditions led to the day 57 independent frontier victory on Irongate IV. Extend the court bid study to new Epic seeds and openings. Compare openings, order spending and research choices. Replay the [Classic trials](docs/five-expansions.md#faction-trials) with other player strategies and map seeds. Check difficulty with players.

## Next

### [Five expansions · rollout order](docs/five-expansions.md)

- [ ] Phase 30 · Measure recovery after losing equipped gear in Classic II and Renown VI with more seeds. Repeat the prepared Epic comparison on other seeds. Check if players spot the bell route after failed sieges in Blackwood. Check the Ice Queen’s connected pools and cost of moving out of Whiteout. Playtest the warning in manual mode and rerun both formation samples. Compare outcomes in full campaigns and tune the contrast between practice and campaign hunts. Test the first Hard mage and repeated dragon hunts with players.
- [ ] Phase 33 · Expand item silhouettes, equipped visuals, unique powers and hunting grounds. Test reveal pacing with players and tune performance on physical phones.
- [ ] Phase 31 · Extend damage and rebuilding to capital walls and districts after repelled sieges. Test overlapping village repairs on Epic and check whether players spot the memorials in the travel guide.
- [ ] Phase 32 · Add exclusive units beyond the current orders of allied knights. Check why the scripted west with paid rune links won more field battles but fewer wars than with free preparation. Investigate the 30 interrupted independent projects in 36 Epic river wars, including repeated bids at exposed sites. Tune independent courts in contested Epic games, including the cost of breaking through local defenses.
- [ ] Phase 34 · Extend companion stories beyond Rowan and Elara. Give defectors routes beyond the four-day abbey march and add rivalries, succession and cinematic councils.
- [ ] Verify art, animation, audio, browser performance, saves and player experience across all five expansions.

### Kingdoms · single-player campaign overhaul

[Design plan, evidence and acceptance tests](docs/kingdoms-single-player.md) · Prototype the first two weeks of The King’s Road before scaling up. The checkpoints above cover playable parts of these phases. The following acceptance work remains.

- [ ] Phase 19 · Check in-game recovery after losing optional sites outside the Underkeep and measure map rendering on physical devices, including Epic. The Epic road graph passed every single-site detour check. Test costs and guarded routes in play. Desktop Edge measured 16.7 ms median frame intervals across three zooms and a phone viewport. Near zoom reached 24.6 ms at p95. Check how often players choose tolls over a private weapon and whether the rival exploits an open tunnel.
- [ ] Phase 20 · Use the [muster roll](docs/muster-roll.md) during unassisted play. Check how players find the wagon, choose an oath and deploy the recruit. In scripted Ironhold runs 64/64 recruited an Epic or higher by day 10 and 36 fielded that knight by then. Of 60 wars reaching day 30, 58 recruited a Legendary or higher by then and 50 fielded that knight by then.
- [ ] Phase 21 · Extend the contested middle of Normal wars. Ironhold Normal medians are 44.5 days direct and 42 cautious against a 50–70 day target. Eight of 16 Builders had ten days at tier III. Players won on the first siege in 13 of 23 conquests. Review the seven first-assault conquests against defenders with fewer than eight items and Highroad7’s 120-day direct tier II raid. The cautious tier II Highroad2 raid ended on day 95.
- [ ] Phase 22 · Test recovery and counterplay with returning players. Check whether players notice and act on the red route and shorter stop. Check whether players compare reserves after a supported defeat. Check whether players intercept Company III and whether a charter feels worth 800 gold. See whether players switch captains or choose another road after spotting a countermarch. Consecutive losses at the same spot against the same captain fell from 101 to 74, but overall losses rose from 910 to 945. Trace losses across sites on Highroad3 (Normal direct Blockader, 55 losses) and Highroad7 (Veteran cautious Raider, 51).
- [ ] Phase 23 · Test landmark recognition with labels hidden. Verify the 3D castle, workshop illustrations and fallback view on physical phones.
- [ ] Phase 24 · Test the first fortnight with five new and five returning players. Check recovery, dragon readiness, the six letter endings absent in scripted runs and voluntary replays.
- [ ] Phase 25 · All six Grand campaigns are playable. Revisit Cinder Throne’s 23/24 Normal wins and the 27 field losses on Veteran Ember6. Confirm players recognize both routes and the cost of hunting a drake. Recheck Karth Deep’s 23/24 Normal wins and Veteran Seam3 with 34 field losses in the strike and a 98-day siege victory. Revisit Emerald Court’s early Normal sieges and repeated Veteran field losses. Two Veteran assaults lost 24 and 28 fights. Frozen Pass Veteran siege wins rose from 5 to 8 of 20, while Veteran evacuation wins fell from 10 to 7. Check delayed rescues on Flurry7 and repeated field losses on Flurry9 and Flurry19. Normal Thaw still ends as early as day 29. Revisit Blackwood’s 35.5-day Normal median and repeated siege losses. Recheck long wars in Ironhold, Briarwatch and Starfall. The latest [field command checks](docs/field-command.md) covered one map per realm. Both Blackwood Normal runs ended before day 30.
- [ ] Phase 26 · Check whether players discover scouting and treaty options unassisted. Check whether repeated western sieges feel fair and why only two of 72 scripted wars triggered a western recall. Compare decrees and allied courts over full campaigns. Check western Charter17 and eastern Charter34 with players who change victory goals or treaties. These frontier runs lasted 176 and 153 days. Check if players spot the keep countdown and act on the route preview. Check if players find the Dynasty chronicle after victory, recognise the sender and understand the formation change. Revisit Ashwing’s 100% Standard auto-battle win rate for the player in A Debt of Fire. Check whether players spot the terrain bonus and understand the camp seal.

## Proposed follow-ups

These ideas are excluded from the milestone count. Move an idea to Next with an unchecked box when planned.

- Measure frame times on a physical phone and tune shadows and particles for slower devices.
