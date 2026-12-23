# Oathbound · Five expansions

A solo, browser-only campaign. Preserve existing save identifiers, provide optional fields with defaults and keep all combat rules independent of graphics. The implementation order is 30, 33, 31, 32, 34. Each release needs a local playable route, saved progress where relevant, regression tests, an unassisted play check and measurements at desktop and phone sizes. Keep performance presets and reduced motion usable. Record evidence and outstanding acceptance checks in ROADMAP.md.

## First encounter · The breaking of Ashwing’s vault

Enter directly from the title screen with a borrowed company, then play the encounter at a dragon lair with your own knights and keep the spoils. The stone floor becomes a hex field. Read the dragon's next attack, move out of its path or gamble on another strike. Oil ignites, cover breaks, and falling ground changes the safe routes. Below half health Ashwing takes to the air and attacks a wider area. Show the real character models moving, telegraphing and reacting. Make the resulting treasure worth inspecting and wearing. Use this same combat system for the wider rollout.

Check legal paths, obstructions, damage, status interaction, cooldowns, boss phase, forecast accuracy, manual and Auto outcomes, animation at each speed, paused and static cameras, touch, accessible fallback, retry, loot ownership and one-time settlement. Never write trial gear into campaign saves.

### Play the first encounter

Select **Ashwing’s vault** from the main menu or use the [local trial](http://localhost:5180/#ashwing). The level 10 company carries a Cinder Signet and Coalheart. The prize is an inspection copy. In every campaign size, a dragon lair still has both guard waves. The last room uses the same hex rules and awards campaign gear. Gear hunts spend their usual daily attack point. Roaming dragons start directly on the tactical board. Adventure uses the same hex controls with its own progress and rewards.

When **Move** glows, tap an outlined hex. You can move up to three spaces before taking one action. A star means the dragon is in attack range. An arrow marks high ground, worth 25% more strike damage. Hollow diamonds represent basalt cover, reducing damage from the dragon by 45%. A solid diamond marks oil. Red hexes show the next attack including oil splash. A shattered pillar can open a route while the slab beside it falls. Brace gives a shield worth 24% of maximum health and ends the turn.

Every third attack is **Vault inferno**. The forecast covers the entire floor. A cyan diamond shows cover, which reduces damage without preventing the hit. The heat ignites remaining oil, inflicts Burn and leaves pillars standing. After the inferno the next attack returns to a narrower pattern.

Hold a [skill icon](battle-icons.md) to see its current effects. During Auto, holding the casting icon pauses playback until release.

### Dragon fire

To try [native WebGPU lighting](visual-quality.md#native-webgpu-trial), open [Ashwing’s vault](http://localhost:5180/#ashwing), check **WebGPU lighting** and choose **Enter the vault**. The box appears in browsers that expose WebGPU. The borrowed party and fight rules stay the same. For real hunts, open **Graphics → WebGPU lighting for dragon battles** before entering a lair. This device setting applies to Kingdoms and Adventure. The trial starts with the same preference and lets you change it just for practice. WebGL 2 stays the default. See [dragon lighting and performance](visual-quality.md#dragon-lighting-in-kingdoms-and-adventure) for timing, recovery and hardware limitations.

In [Ashwing’s vault](http://localhost:5180/#ashwing), watch the jaw brighten before the first strike. The lance of fire leaves the moving jaw and reaches the marked ground at impact. A lower flame stays on burning oil. Follow the red hexes and the forecast when planning movement. The direction of the flame is visual and does not change who takes damage.

The third attack sends a shockwave across the whole board. Flames stay low on occupied tiles so you can see the party take the hit. In the obsidian lair, the black dragon casts violet fire. Performance reduces sparks and leaves out smoke and the additional moving light. Reduced motion keeps the tactical overlay and damage feedback without the animated plume.

Open the [local rehearsal](http://localhost:5181/scripts/courtyard.html?vault) for the same fight with a fixed roll. Drag the slider or click **Impact**. Select the first **45 tiles** breath to inspect the flyover, or **Obsidian** to switch dragons. The rehearsal runs without touching campaign saves. See [measurements and controls](visual-quality.md#ashwings-breath).

### Duel at the ridge

Open [Field duel](http://localhost:5180/#skirmish) or switch trials in Ashwing's vault. Both companies use level 10 knights with 75% health and 128% attack to keep the practice fight short. The duel uses no campaign resources. In all four campaign sizes, an encounter between the two field armies uses their actual equipment, level, formation and bonuses.

Both companies can move three hexes before acting. Reaching an enemy's side ends movement. Melee needs adjacency. Ranged attacks reach five hexes or six from high ground, with rocks blocking line of sight. A star means at least one enemy will be in range. Hold a skill after moving to see who is in reach. Healing works across the field.

Allies have green bars. Enemies have red bars. A gold crosshair beside a bar means you can hit the enemy now. The number gives the distance in hexes. Tap a locked enemy to see the obstacle and highlight gold stars for that enemy alone. Moving leaves you one action. A direct tap on a reachable enemy attacks even when Move is active.

- A chevron points along each unit's facing. Attacking from the side adds 20% damage. Attacking from behind adds 40%.
- Cover beside a rock reduces ranged damage by 30%. A Guardian or escort directly between shooter and adjacent ally reduces the shot by 35%.
- Watch gives the same shield as Brace and fires once at 80% of attack when an enemy moves into sight. Gold circles mark watchers. A red exclamation mark warns that the route crosses a watched cell.
- Holding the marked cell or defeating the marked enemy by the end of round two earns two turns of Attack Up. Cover collapses at the start of round nine. Both armies gain another 16% strike damage each round from that point, so surviving healers cannot stall the battle indefinitely.

### Stormford

Open [Stormford](http://localhost:5180/#ford). The borrowed company has a chance to trigger three reactions in the first round. Select **Move**, send Rowan to **B3** and hold Quick Shot. Both targets in the water should glow. Shoot Osric, follow up with Flamus’s Kindled Arrow on Osric and have Aldric brace. Walk Gareth to E6 and strike Corvin. You can also move Flamus to C4 and fire at the oil on the opposite bank.

| Reaction | Trigger | Result |
| --- | --- | --- |
| Storm chain | Strike a wet enemy from a lightning rune or with lightning | 45% of ATK to each other foe in the connected pool |
| Oil fire | Hit a foe on oil with fire | 55% of ATK to the victim and adjacent foes. The oil burns away |
| Venom flare | Hit a poisoned foe with fire | Spend existing stacks for 40% of ATK per stack, with half damage to adjacent foes |
| Shatter | Strike a frozen target with a hammer, a Reaver attack or a taunting bash | 100% of ATK and immediate thaw |

Matching splashes from the same cast count once per victim at their highest power. Different reactions can combine. Shields, interception and immortality still apply. The victim can resist a fresh Burn even when standing on oil that ignites. Ashwing's oil remains part of her locked forecast.

Every campaign size uses tactical battles at guarded crossings and on the open map. The same rules apply underground, in the Crown Arena, Spiral Tower, adventures and Underkeep wherever available. The dragon shrine uses the vault rules. Fortified towns and capital gates use the causeway. The ford crisis and roaming dragons go straight to the dragon board.

Run `node scripts/field-balance.mjs 240` to compare identical seeds, levels, terrain and ungeared companies with and without hex rules. Across 240 paired midwar duels, the average length fell from 39.9 rounds to 15.9. The original formation reached the round limit 233 times. None of the 1,200 tactical encounters timed out. The practice ford was won by Auto on all 240 seeds. It teaches reactions and is easier than a geared rival. These are isolated encounters. A campaign pacing check still needs longer runs with recruits and gear.

### Gear hunts

Choose [Hunts](http://localhost:5180/#hunts) to try a borrowed party. In all four campaign sizes, clearing a lair or equipment dungeon in person unlocks remote replays for one attack point. Two groups of four guard the boss. Movement, facing and overwatch reset at the next room. Wounds, cooldowns and statuses carry across rooms. Only the final victory pays out gear.

| Hall | Boss attack | Response |
| --- | --- | --- |
| Frozen Cathedral | Whiteout freezes a row, widening at half health | Leave the marked rows. The second phase strips blessings on impact. |
| Necropolis | Soul tithe drains afflicted knights near graves and marked targets | Move outside the sigils and cleanse debuffs. |
| Ancient Forge | Crucible burns a cross through the party | Dodge or hit the Titan three times before the first pulse. Later pulses use the vent gauge. |

Each boss commits to the red area before the party acts. Shock delays release. A phase change cannot move the declared footprint. The next warning uses the new phase.

### Roaming dragons

In Grand and Epic, hunt Sarra or Orruk through **Dragon bonds** in Cinder Throne. Sarra fights amid two pillars. Orruk guards a wider spread of oil with a third pillar. Their third breath covers all 45 hexes. The hunt leaves the site's normal rewards, the weekly boss and attack points alone. Lair replays still include two guard waves.

The weekly wandering Ashwing and **A dragon over the ford** also enter directly. A solo dragon has no formation objective. Shielding and cover still reduce damage. The Solar seal and crisis rewards keep their original conditions.

### The causeway

In [Siege](http://localhost:5180/#siege), choose **Storm the keep** or **Hold the walls**. Try both siege engines with a borrowed company. The same rules apply at fortified towns and capital gates in all six realms at every map size.

- Climb at A5 or E5. A climb ends movement and leaves an action to attack. Archers on the wall gain one hex of range, 25% more damage and protection from ranged hits.
- The gate blocks the middle path at C5 until breached. The ram breaks the gate quickly. The catapult also wounds defenders on every impact.
- Each side can spend one knight’s action per round on an extra engine strike or a tower volley. Crews also fire automatically at round end while the gate stands. Breach the gate to stop the towers.

In 100 Auto trials per setup, attackers won 80 with the ram and 96 with the catapult. Playing defense, the borrowed company won 36 against the ram and 55 against the catapult. All 400 battles resolved before the round limit. A second check used 200 attacking and 200 defending trials with a manual crew order before Auto. Malrec warned and cast Black covenant in all 400.

### Full-board attacks

Every legendary or mythical opponent has an additional attack, including recruitable heroes when fought as enemies. Open **Gallery → Skills** to see its name, damage, effect and cooldown. This move stays separate from the playable knight’s skills.

Watch the warning below the enemy portraits. The first charge normally fires in round three. Several opponents stagger their charges. Legendary attackers have a four-round cooldown and mythical attackers have three. A declared dungeon hazard resolves first. **Shock** and **Freeze** delay the attack. Defeat the caster to cancel it. A shield helps absorb damage, and no hex is safe. Ashwing retains her own Vault inferno cycle.

### Ride of the Vanguard

Open [Cavalry](http://localhost:5180/#cavalry) or switch trials from the field duel. This practice battle leaves your campaign untouched. In campaign surface battles, keep another visible company within seven traversable steps. Each side can send one company at the end of round two and a second at the end of round four. Dungeons and lairs keep the opening support effect.

Watch the blue and red arrows and the arrival round beside each leader. Signal once per friendly company for free. Pick a column or tap an enemy to charge. Tap a friend for a healing run. Each rider company deals or restores 15–24% of each target’s maximum health, depending on company size. The captain’s support effect reaches the whole company for two turns on arrival. Move off a red path or Brace to protect everyone behind you. A frozen defender cannot intercept. Rocks and the siege wall block cavalry.

The gold outline suggests a column based on the current positions. Stacked portraits show the number of riders’ targets. In **Relief**, green marks a column with wounds and the heart marks a knight at 40% health or below. You can also send help to a healthy column if you expect trouble.

Both sides on Auto can spend their signal as the arrival round starts. A ↻ beside the captain marks a change. Those arrows stay fixed for the rest of the round, so you have time to dodge or brace. A manual action keeps your signal available and a signal you already sent stays locked. [See the paired battle results](tactical-balance.md#cavalry-on-the-arrival-round).

### Tower and Arena runes

In Wars of Renown, Grand and Epic, tap the highlighted **Take** command or move onto the glowing hex. Hold it at the end of round two for a two-turn company bonus. The objective changes flanks every three rounds. Unclaimed runes aid Tower guards and expire in the Arena. See the [five effects and campaign comparisons](tactical-balance.md).

### Adventure battle plans

Open [Oathbound](http://localhost:5180/), choose **New game** or **Continue** under Adventure and select **Battle plan** above Begin battle. The preview uses the same tile placement as combat. On a portrait phone the blue side is at the bottom. Choose a knight, then an empty blue hex or a second knight to swap. **Save battle plan** keeps the formation for those four knights, including after party reordering. Changing a member restores automatic deployment for the new team. Closing the plan discards edits.

- Each of the six campaign chapters ends with a siege on every difficulty. Choose the ram for 100 gate damage or the catapult for 47 gate damage and a hit on each defender. The last saved engine carries forward.
- Tower floors rotate through five rune types. Hold the marked hex at the end of round two or the guards gain the effect. All six Hard defenders start on separate hexes.
- Use **Wave 1**, **Wave 2** and **Boss** to scout a dungeon or dragon hunt. Wounds and cooldowns carry over. The boss preview assumes all four knights arrive alive. The actual warning locks when the room opens. Ashwing has fixed starting positions at the roost.
- Expedition follows the team that set out, even after changing the home party. Fallen knights, spent revivals and blessings carry across crossings. Guardian fights start directly in the boss room.

Run `node scripts/adventure-balance.mjs 100` for the [paired Adventure tests](tactical-balance.md#adventure). [Short Adventures](short-adventures.md) now use the same hex planner across all 30 encounters, with a separate formation per ride.

### Kingdoms battle plans

Choose a guarded site on the map, a trial or an unlocked gear hunt. Open **Battle plan** to inspect the opening before spending movement, a daily assignment or a hunt point. Select a knight to see which enemies they can reach immediately. Gold outlines account for walls and terrain. Swap places and check again. Save to keep the new positions for the active army. In a siege you can also change the engine and see its damage with the kingdom’s bonuses.

Classic and Wars of Renown now share these rules with Grand and Epic. The smaller Renown rival sends healthy reserve companies on expeditions and advances on the capital once the road opens. See the [paired campaign runs](tactical-balance.md#classic-kingdoms-and-wars-of-renown) for pacing and chapter imbalances.

### Prepare company

On the map, open **Prepare company** below the active knights. Tap an item to inspect its rolls. Uncheck any knight or category you want to handle yourself. Free orders use spare equipment, unchosen specializations and available skill gems. They preserve worn gear and existing choices. Unbound weapons need a manual choice. Optional carving shows the two items and the exact gold and ore cost before you commit. To try it outside your campaign, choose **Challenge the court** in the [Wonders trial](http://localhost:5180/#wonders).

Scout a visible rival company to compare paths, socketed gems and active rune links alongside the strength estimate. The estimate omits those effects, so review them before attacking. See [the matched campaign runs](tactical-balance.md#preparing-the-western-company) for how preparation changed the scripted western army's results. On Epic, the [Blackwood comparison](tactical-balance.md#epic-preparation-and-blackwood) also tests alternate victory routes after repeated repulses.

## 30 · Tactical warfare

- Deploy on 3D hex terrain in every realm. Support movement, height, sight lines, cover, facing, flanks, backstabs and destructible terrain. Give AI and player identical movement and reach rules.
- Add cavalry charges, defensive walls with protected archers, overwatch, reinforcements, and sieges with climbable walls, working gates and engines. Carry field discoveries and deployment decisions into battle.
- Make water conduct lightning, oil ignite, frozen units shatter under hammers and poison explode on contact with fire. Forecast hazards and boss phases. Keep manual targeting, Auto focus and speed controls.
- Verify campaign, arena, dungeon, Tower and siege variants. Compare win rates and turn counts with and without tactical play and tune the middle of wars.

## 33 · Treasure and the forge

Open **Preview hoard** in [Ashwing’s vault](http://localhost:5180/#ashwing) or [Hunts](http://localhost:5180/#hunts). [Eight trial treasures](treasures.md#a-closer-look-at-the-hoard) share the new inspection lighting with six jewellery designs and thirty campaign heirlooms.

Play [Ashes of the First King](http://localhost:5180/#ashes) with a borrowed amulet. The [treasure guide](treasures.md#ashes-of-the-first-king) covers the chain, Guard, capture and campaign target.

Try [prefixes and suffixes](treasures.md#prefixes-and-suffixes) in Knights → Gear → Forge. Preview a roll for free or transfer a modifier from a spare in Rework & dismantle.

Try [linked runes against Ashwing](http://localhost:5180/#runes) with borrowed gear, then find [six recipes](treasures.md#linked-runes) in chests, ruins and hunts. Marks stay with their items when equipment changes hands.

Choose **Try forging** from the main menu or enter the [royal forge](http://localhost:5180/#forge) to practise with four borrowed Legendaries. The [finishing guide](treasures.md#the-royal-forge) covers Ancient hunt odds, base bonuses, quality, fusion and the risks of three corruption rites. Finishes alter the colour and surface of the fitted armour and weapons. New silhouettes remain in progress.

- Build hundreds of visually distinct weapon and armour bases, six-affix rare rolls, tiered prefixes and suffixes, ancient and corrupted variants, transformative uniques and rare chase drops. Show every worn slot. Give the best discoveries distinctive animated reveals and sound.
- Start with Ashes of the First King. Burning kills explode for 30% of victim maximum HP, chain through the enemy line and summon a knight every fifth explosion when awakened. Check ownership, attribution and chain termination.
- Implement extraction, reforging, combining legendaries, linked runes, quality, irreversible corruption with preview and recipes found by exploring. Add hunting grounds with legible target pools, materials and drop odds. Test locks, gear capture, backup and restoration.

## 31 · A living 3D continent

### Countryside and landmarks

Use the eye button (**Map labels**) to inspect the 3D landscape without location and chest pins. Company, caravan and route controls remain available. Click buildings to select their gates. The fields around explored capitals and villages, windmills and cottages are scenery. The harvest follows the campaign's season. Farms yield no extra resources, and scenery never changes road costs or collision rules.

At home, the [road to the keep](visual-quality.md#roads-to-the-keep) shows the first campaign objective in chapters II to VI. Look for diamonds in the paving and select the castle to read the count. One lights up per seal, or per broken dragon bond in the Cinder Throne story. Check the full list of conditions before marching on the rival.

Follow the paved road to the opposing capital. Highcastle flies a royal banner above four round turrets. Briar Hold has a thorn ring, the Winter Throne has ice needles and Lethwyn Palace has a gold arch. Look for copper roofs and furnace stacks on Durgrim’s Keep and the great tusks of the Basalt Citadel. The banners use the current owner's colours. Enemy wall damage and the following day's scaffolding are visible only within scouting range. In fog, the map shows an intact silhouette. See the [camera and repair checks](visual-quality.md#rival-citadels).

Look for a round canvas pavilion at a war camp, an open colonnade at a shrine, a dovecote above a village and cyan spires beside a gem tower. Special campaign sites and damaged estates keep their own buildings. Bridge ends have lantern posts. Broken arches and disused lean-tos sit at the edge of country roads. The high banks recede near the crossings.

Look for wheel tracks on the rural roads. Near keeps, equipment halls and adventures, worn stone paving marks the approach. A blackened road with red cracks leads to the fanged skull over Ashwing’s stair. The red and blue stands with crossed swords mark the arena. The spiral climb has a blue crown and four smaller turrets. The twin chimneys and brass anvil belong to the forge. These [roads and entrances](visual-quality.md#roads-and-entrances) only dress surveyed ground. A distant lair off the highway has no road leading to it.

The renderer groups streamed scenery by shape. It tests four-cell sections against the view and shadow cameras. Visible instances share a draw buffer per shape. The turning sails update independently from the static buildings. Dropping a tile removes its references. Leaving the map releases the buffers, materials and shared grain texture. See [measurements](visual-quality.md#ironhold-countryside).

The [living coastlines](visual-quality.md#living-coastlines) continue beyond the outer cliffs. Watch the river meet the sea, foam break around the rocks and mist roll across unexplored headlands. The coast adds no travel tiles, hidden objectives or save fields.

### Ride through the valley

Open [Kingdoms](http://localhost:5180/), start or resume a campaign and select **3D** on the map toolbar. Drag to pan, pinch or scroll to zoom, and use the curved arrows to turn the camera. Select a piece of ground, building or label to preview the route. Green arrows use today's movement and gold arrows continue on later days. Tap again or choose **Confirm** to ride.

The castle button moves the camera to the home gates. **Enter castle** opens the normal building screen. **Map** returns to the valley. The folded map icon restores the painted view, which also has the war table, regional objectives and minimap. The 3D switch stays active while changing tabs in this campaign. The painted map remains the default. Choose **Graphics → Open campaigns in 3D** on the main menu or campaign chooser to go directly to the valley on start and resume. This browser preference stays separate from the campaign save, quality preset and WebGPU dragon lighting. The toolbar changes the current view without changing the preference. The rehearsal maps retain their own opening views.

The prototype uses the real campaign board, explored cells, guards, travel costs and sight rules. Its animated rider follows the ordered steps. The capital shows completed buildings, current scaffolding and residents. The river drops over rapids downstream of the crossings. Nearby terrain uses denser meshes, trees, grass and shoreline detail. Losing the graphics context returns you to the painted map. Both views use the same local save.

### Construction in the valley

Select the hammer (**Manage buildings**) in the 3D toolbar or select your home castle and choose **Build here**. Tap a plot marker or a roof to inspect it. Check the cost, the benefits of the next tier and where to find missing materials. **Preview in 3D** shows the planned building without spending resources or moving your company.

Place an order and use **End turn** to advance construction. Return to the site to see how much work remains. Select the keep to check which buildings still need upgrades. **All plots** shows the whole town and **Back to valley** returns to the route you were planning. The castle screen and the valley share the same construction orders.

### Travel guide

Open the book in the 3D map toolbar to find known landmarks, hunts and adventures. Select a row to see the site up close and check your route. Previewing a destination preserves your movement and current itinerary. Confirm the ride separately. The bottom bar links to the adventure panel at shared gates, where the normal discovery and reputation rules still apply. The estate and quest can both use a gate, as at the council seat outside the Crown Arena.

Ironhold has an abbey, river mill and grain stores. Blackwood has the buried bell and its sanctuaries. The Frozen Pass has signal towers and places of refuge. Look for the Council Oak and springs in Lethwyn, mine lifts in Karth and the Bell House in Emberfen. The Spiral Tower gains a golden band every ten floors.

Both map views use the same mounted standard-bearers as the relief troops. The saddle, bridle, articulated legs and stirrups follow the travel clock. The blue and red households have distinct shields, colors and heraldry.

### Seasons and supply

Select the season above the map to pause the weather, wagons and wildlife. The setting follows you between views. Light changes as your company spends movement. Look for deer at the forest edge and cream wagons on working supply roads in Grand campaigns.

The wagon button finds your weekly supply caravan. Its badge counts days to delivery. Blue and red wagons are real caravans you can escort or intercept. The dashed trail previews up to six known steps. Rival caravans disappear when your scouts lose sight of them.

Winter starts on day 22 and lasts seven days out of every 28. After clearing a nearby bridge and scouting the channel and both banks, select the snowflake to find an ice crossing. Select the opposite bank to preview the ride. Both armies pay 42 MP in one turn. Ice never lets a company camp on the water or bypass a closed pass or a reputation border. The first spring thaw is day 29.

### Estates on the road

On the 3D map, open **Travel guide → Estates** to see your holdings. Select one to inspect it without moving. A broken chain and a red barrier mark a cut road. The guide shows what still reaches you each day. If scouts can see a separate obstruction on a known route, select **Find blockade** or the other suggested obstacle to inspect it. Clearing one obstacle may reveal another.

A fight over a holding or a roaming boss raid can wreck its freight house. Watch for smoke over the rubble, then a timber frame the next morning. The builders finish on the second morning. Road access determines production throughout. Ashwing leaves scorched ground and a small gold memorial beside the restored building. A new fort adds a ring of stone to the yard.

On a long ride, the route shows total MP, today's spend, overnight stops and the arrival day. After the first leg you can inspect other places and choose **Resume route** to return to the itinerary. Give the next order after dawn. On delivery day the blue caravan parks beside your castle. Select the castle to check the source, gold and ore. The wagon leaves the next morning.

### Town memorials

Open [Town memorials](http://localhost:5180/#memorials) or choose **Wonders → Explore town memorials**. Pick a realm, switch between ruins, scaffolding and restoration, and turn or zoom the camera. This rehearsal runs in memory and leaves the campaign untouched.

In a campaign, win a siege at a castle town or defend the road back to a village after a raid. Open **3D → Travel guide → Estates**. A damaged hall loses its roof and one turret. The next morning the crane goes up. On the second morning the builders raise the regional memorial. The guide records its dedication and the day the work finished. Inspecting the site costs no MP. Supply and ownership still control its yield. Another raid starts repairs again.

| Realm | Memorial | Silhouette |
| --- | --- | --- |
| Ironhold | Crown of the Ford | Gold points over a red circlet and a pennant |
| Briarwatch | Vigil Bell | A bronze bell beneath a steep purple roof |
| Frosthaven | Three Beacons | Ice-blue signal fires and snow tiles |
| Starfall | Evergreen Bough | A sapling beside a double green canopy |
| Copperhall | Hammer of the Deep | A jewelled hammer and a copper battlement |
| Emberfen | Ember Chalice | A brazier and two horns of fired clay |

Villages with a quest building or arena keep the landmark and raise the memorial by the road. Active wonders occupy their entire plot. Scouts need current sight to report on foreign repairs.

### After the siege

Open [After the siege](http://localhost:5180/#repairs) or choose **Wonders → Explore town memorials → Capital repairs**. Choose one of six capitals and inspect three fortification tiers. Rotate the camera toward the damaged wall and switch between **Ruins**, **Scaffolding** and **Restored**. The preview keeps the same camera and city kit while changing the stage. It never writes to campaign saves.

In a campaign, repel the enemy at the gate or in the last stand. The east rampart collapses, or the keep gate takes the hit if there are no ramparts. Shots also strike a completed building behind the wall, starting with the stables if available. A second assault can strike a different district while crews finish the first. Winning the gate fight as the attacker leaves the last stand to resolve first.

- On the day of the siege, look for embers and fallen beams. Inspect the damaged plot in **Castle** or **Build here** to see how long repairs will take.
- On the first dawn, crews raise scaffolding and haul new blocks into place. On the second dawn the original buildings return at their current tiers. Upgrades and services continue throughout. Repairs cost no resources and never cancel a construction order.
- Capital repairs restore the structures. Permanent campaign penalties to defending HP still apply. The other capital follows the same schedule. Scouts need current sight to report its repairs on the valley map.

For a repeatable performance check, run `node scripts/profile-valley.mjs Balanced 1366 840 --repairs --direct` and `node scripts/profile-valley.mjs Performance 390 844 --repairs --direct` against the development server. The isolated Edge profile loads a fully explored Epic map with a damaged capital and two villages on different repair schedules. It counts WebGL drawing frames for 2.5 seconds at each stage after settling, excluding end-turn transitions. Inactive map movement uses a 31 ms minimum frame interval.

| Desktop Edge viewport | Continue to ready | Draws per frame for ruins / scaffolding / restored | p95 frame interval |
| --- | ---: | --- | --- |
| Balanced 1366 × 840 | 2.01 s | 282 / 289 / 281 | 33.5 ms at all stages |
| Performance 390 × 844 | 1.62 s | 199 / 196 / 191 | 33.5 / 33.4 / 33.5 ms |

These are single desktop runs. Physical phone timing and player discovery remain open.

### Remaining work

- Extend the traversable valley to cover the special sites and mechanics of all six realms. Improve silhouettes, relief, waterfalls, forests and mounted movement. Stream local assets at several levels of detail and measure performance during long marches.
- Expand settlement activity and seasonal discoveries. Test longer routes under changing weather, shifting blockades and multiple simultaneous caravans.
- Check whether players notice and distinguish structural repairs from permanent combat damage. Check pathfinding against displayed terrain, visibility, performance on physical devices and recovery on graphics loss.

## 32 · Six civilizations

- Humans balance noble houses and faith to raise a Grand Cathedral. Elves nurture forests and spirits around a World Tree. Dwarves engineer an Eternal Forge with mines and runes. Goblins salvage explosives and invent a Mechanical Colossus. Hobgoblins conquer and intimidate from a Crimson Citadel. Undead harvest souls and raise a Necropolis.
- Give each civilization an economy, exclusive building choices, research, three stages of architecture, unique recruits and summons, military upgrades, ruler powers and a victory condition. Separate civilization choice from the geography of the six campaigns.
- Every court can win. Let independent rulers recruit, negotiate, change alliances, field armies and pursue their own endings. Simulate all matchups and check readable threats, comeback routes and victory announcements.

### Recovering after a field defeat

In Wars of Renown, Grand and Epic, both sides lose their equipped gear to the victor. The quartermaster draws compatible spares from the defeated kingdom’s armory, then supplies a basic weapon and chestplate if needed. Each stripped knight gets this emergency issue once per campaign. Classic keeps its original rules.

Where a weekly rally is available, return to the refuge to decide within two days. The two treatments share one weekly rally across the kingdom. Each heals the wounded from that company and grants two opening turns of support in its next field battle within five days. The watch grants Shield and Attack up. Surgeons grant Speed up and Regeneration. Save your resources by letting injuries heal naturally.

| After a day-one loss with the starting company | Cost | Day 2 MP after payment | First full march |
| --- | --- | ---: | --- |
| Hire surgeons immediately | 240 gold and 4 ore | 250 | Day 2 |
| Rally the watch at dawn | 125 MP | 0 | Day 3 |
| Wait | Free | 125 | Day 5 |

The panel estimates movement after the watch at current stable strength. A stable upgrade, healing or a change of company can change the forecast.

We forced a day-one defeat against a level 40 company, then played out 216 recovery paths across six chapters, three campaign sizes, two difficulties and two starts per matchup. The two starts use Fairwater and Irongate with different combat seeds. Wars of Renown uses its fixed map. Each option matched the table in all 72 starts. A separate 96-defeat check covered both sides and Classic. All 72 defeats outside Classic drew the spare chestplate and offered recovery, up from 48 refits and 24 offers. These checks measure recovery cost and timing. They do not measure win rates or the ability to retake a contested estate.

We also staged 432 day-36 encounters with a level 14 attacker wearing 28 items against a level 55 opponent. Each of the 72 combinations of chapter, chartered map size, seed and difficulty was tested at the field, staffed gate and last stand in each direction. These are isolated late-game encounters with fresh levy eligibility. They do not simulate the intervening 35 days.

- In 132 field defeats the losing side drew a spare and a basic refit. It could also rally.
- In 140 failed rival sieges (68 gates and 72 last stands), the player kept all 28 captured pieces and the rival equipped eight replacements including its spare, up from zero. The same one-time kit allowance covers both sieges and field losses. No rally is earned for a siege. A breached garrison gets no refit during an ongoing siege.
- The 132 failed player assaults retained the player’s equipment and imposed the usual injury penalty. Classic rules are unchanged.

Run `npx vitest run tests/rally.test.ts tests/aftermath.test.ts` for ownership, weekly limits, the starting movement comparison, save round trips, rematches and repeat defeats. The browser scenarios in `e2e/kingdom.spec.ts` cover the result panel and saved choice at 390 and 1366 pixels.

### Civilization specializations

Choose **Kingdoms → Customize** to set your ruling faction and the main rival separately. Leave the rival on **Local** to keep the story pairing. The campaign still determines geography and starting companies. All six planned civilizations are playable alongside the existing Elementals. Each has a [capital style](regional-capitals.md).

Open **Realm** to preview both paths. The first confirmed choice lasts for the campaign. Build the indicated district to the matching level before paying for each rank. The three ranks cost 5, 10 and 16 knowledge plus 6, 12 and 18 of the faction resource. Economic gains below are daily amounts per rank. Military effects last one turn per rank at battle start. The rival's choice appears below the two cards.

| Faction | Resource sources | Economic path | Military path |
| --- | --- | --- | --- |
| Humans | Faith from loyalty of 60 or more, villages and the Hall of Vows | Pilgrim hostels grant 45 gold and 1 knowledge | Knights of the Reliquary raise resistance |
| Elves | Spirits at dawn, from sawmills and the Watchtower | Living terraces grant 3 wood and 25 gold | Thorn archers raise accuracy |
| Dwarves | Runes at dawn, from quarries, iron mines and the Blacksmith | Deep smelters grant 2 stone and 3 ore | Iron phalanx raises defense |
| Goblins | Scrap from wins and the Blacksmith | Salvage exchange grants 35 gold and 2 ore | Powder sappers burn enemies |
| Hobgoblins | Glory from victories, captures and fortified estates | Tribute office grants 40 gold and 20 training XP | Red lancers raise attack |
| Undead | Souls from fallen enemies after a victory | Tomb scribes grant 1 knowledge and 30 training XP | Grave legion halves enemy healing |
| Elementals | Mana at dawn and from gem towers, capped at 30 | Crystal lattice grants 1 knowledge and 2 ore | Frostbinders slow enemies |

For a Redmarch opening, seize a guarded estate and fortify it. Victory grants 2 glory and the capture grants 3. At dawn the fort grants another 1 and 15 extra gold. Spend 6 glory on War drums to weaken enemies for the first two turns of fights over the next three days, or save it for research.

The main rival uses the same costs, district gates and rank limits. Older campaigns with no specialization can choose either path. Faction orders draw from existing heroes. New exclusive characters and independent court victories remain open.

### Rearming a routed company

In all six campaigns, look for **Rearm Company** on the results screen or the map after a field defeat in Wars of Renown, Grand or Epic. Stay at the refuge or return by the end of the second day after the loss. Another field battle ends the offer. Classic keeps its original rules. A paid order works independently of the weekly rally.

Choose a minimum of two or four equipped pieces per returning knight. The quartermaster counts weapons and armor already worn and leaves jewelry alone. Only members of the routed squad still serving in that company can receive gear. Free refits leave locked items, corrupted gear and unbound weapons in storage. The paid order fills empty slots, starting with weapons and chestplates. It works toward the ruling court’s two-piece bonus first, then Vitality. Inspect the recipients and the exact bill before ordering. Closing the window spends nothing.

Each three-star Rare item costs the standard forge price of 200 gold and 12 ore. The quote includes any shortfall bought at today's market price in lots of three. If you have surplus ore you can opt into selling whole lots to reduce the bill. The order never sells ore needed for crafting. The market trade, forging and fitting happen together. A receipt survives reload. These are ordinary items and the winner of the next field battle can capture them. No equipment is returned from the victor’s stores.

The governor uses the same prices and offers, retaining 400 gold and committing at most half its treasury to the larger order. It considers selling excess ore if the order would break that reserve. Earlier saves without a recorded refuge and routed squad start qualifying on the next field loss.

#### Recovery in complete campaigns

The trial uses the six existing Grand campaign scripts with two seeds, Normal and Veteran, four western openings at Ironhold and two in each other chapter. That gives 56 wars per version. Both sides use their normal governors. A return counts only the next field battle involving the same company after a rout, regardless of site, opponent or changes to its roster. Depleted means fewer than eight equipped items in that company at contact. Long wars can contribute many returns.

| Rules | Depleted returns | Returned and won | Western campaign wins | Rival wins | Open at limit |
| --- | ---: | ---: | ---: | ---: | ---: |
| Before this change | 121/520 | 116/520 | 20 | 35 | 1 |
| New orders without selling surplus | 92/495 | 115/495 | 22 | 33 | 1 |
| Orders with optional ore sales | 68/505 | 121/505 | 22 | 33 | 1 |

With ore sales enabled, the largest concentration was Karth. The rival fought 36 of its 107 returns there with fewer than eight items. Western wars won after losing the first field battle stayed at eight of 28 across all three versions. The extra purchases change subsequent random rolls. These are scripted comparisons, and the difference in equipment coverage does not demonstrate a higher human comeback rate.

Run the following from the development checkout to reproduce the current trial. The report counts paid orders still attached to returning companies. Companies that never meet the opposing army again do not enter that count.

```powershell
$traces = foreach ($chapter in 'ironhold','blackwood','winter','emerald','karth','cinder') {
  $trace = ".cache/return-$chapter.jsonl"
  node "scripts/$chapter-balance.mjs" 2 0 --trace-recovery > $trace
  $trace
}
node scripts/report-recovery.mjs $traces
```

#### Retaking lost estates

Open **War chronicle** on the map after an estate changes hands. Urgent decisions stay above the list. Each estate shows its base output with a supply line, the day it fell and a comparison of the deployed companies. Selecting a captain switches command and inspects the destination without spending MP. For a blocked road the date and MP refer to the first obstacle or scouting stop. The map explains how to proceed. No unseen enemy roster is disclosed. A new optional `Place.lostOn` records a western loss and clears on recapture. Old saves start recording future losses from the next transfer.

The six scripts above snapshot each side's productive holdings immediately before its first field defeat. Count each of those sites once if lost on that day or within the following seven dawns. Count the first recapture during the rest of the war, even if the site falls again. Rival marches may finish by advancing the day, so the trace uses the date when the banner changed. Medians include successful recaptures only. The remaining sites were still lost at the end of observation. A war can end before a company has time to return.

| Campaign | Trials | West retaken / lost | Median days | Rival retaken / lost | Median days |
| --- | ---: | ---: | ---: | ---: | ---: |
| Ironhold | 16 | 24/38 | 2 | 20/45 | 5 |
| Blackwood | 8 | 1/11 | 1 | 0/3 | — |
| Frozen Pass | 8 | 16/23 | 9 | 11/20 | 5 |
| Emerald | 8 | 5/21 | 4 | 19/26 | 3 |
| Karth | 8 | 18/27 | 7 | 49/60 | 5 |
| Cinder | 8 | 32/41 | 4 | 25/30 | 6 |
| All | 56 | 96/161 | 4 | 124/184 | 5 |

The western script won 23 wars, including 9 of 28 after losing the first field fight. Five of Blackwood's ten outstanding western losses had at least seven days left to respond. Compare a diversion to reclaim a site against the choice to pursue the chapter victory. These scripts do not use the comparison screen. A player study remains open.

For the long siege check, `node scripts/karth-balance.mjs 1 3 --extended --trace-recovery` raises the cap to 180 turns. On Seam3 Veteran Breach, the earlier day 119 rival win did not recur. The western side lost Middle Ridge on day 35, reclaimed it on day 66, repelled two sieges and won on day 93 on its fifth assault. The four extra wars are excluded from the table. The two runs matched on field combat histories, winners and ending days across all 60 cases.

### Karth relief columns

After a rout, Karth commanders check the road to their reinforcement orders for three dawns. A visible army can intercept from the verge even if the destination looks empty. If the risk is too high, the commander tries an ordinary objective instead. If that march also runs into a dangerous guard, the company regroups. Another company can still advance. An army in contact must still fight. The forecast grants no warning of an ambush or an army outside sight.

On Karth seeds 0 and 1, all eight wars ended within 100 days. The Veteran Breach opening on seed 0 ended on day 81 with a rival victory. The rival took fewer than eight pieces into 11 of 66 returns, down from 36 of 107. Its longest field losing streak fell from 22 to 15. The western side had two depleted returns in 56, up from zero in 51.

A separate check used `node scripts/karth-balance.mjs 4 2 --trace-recovery` on seeds 2–5. The western script won ten of 16 with either rule. The rival had three depleted returns in 83, previously four in 100. One Veteran Breach opening on seed 3 exceeded 100 days. Replaying with a 180-day cap produced a rival win on day 119.

A trial of the same rule across all chapters made Cinder harder. On those four additional seeds the western script won one of 16 instead of three. It never recovered from losing the first encounter in either run (12 attempts each). The rule stays in Karth. Cinder still needs a separate review of its opening and recovery options.

### Cinder trade forecast

In **The Cinder Throne → Dragon bonds**, the two dates project when voices and crown power will fill. They use the actual daily income rules and rotate the sheltered hall every three days. Borders and pledges stay fixed for this projection. A hunt, a new oath or a change of ownership can move the dates. Full crown power is one siege requirement. The other war goals still apply.

Each hall is an independent comparison. Assume you take and pledge just that hall today, or retake a hall that has already sworn. Read how many dawns you save and how long Mardok's crown is delayed. Pledge prices are visible before you march. A recaptured sworn hall needs no new pledge. The comparisons don't spend resources, issue orders or predict the rival's movements.

Checked the calculation against the campaign's actual dawns in 36 scenarios involving all nine wind phases, a captured pledged hall, an unclaimed hall and an already held pledge. Checked changing a pledge, both endings, hunting, reload and the two panel widths in Edge.

#### Opening loss trials

Run `node scripts/cinder-balance.mjs 10 0 --trace-recovery` for the live rules. Each seed runs both routes on Normal and Veteran with a 120-day cutoff. First contact means the first field battle between the two rulers.

| Rule tested over 40 scripted wars | Chorus wins | Ashes wins | Western wins after losing first contact | Western field losses | Median final day | Latest day |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Current | 9 | 6 | 3/22 | 563 | 72 | 90 |
| Divert four tribute | 10 | 6 | 4/22 | 621 | 72 | 93 |
| Divert eight tribute | 12 | 6 | 5/22 | 700 | 81 | 111 |
| Clan patrols | 9 | 7 | 5/22 | 592 | 73.5 | 100 |

Three experimental rules ran in isolation. Diverting tribute transferred up to four or eight crown points into voices on the first recapture of each sworn hall. Patrols granted two turns of support in each pledged district, even during occupation. Ivory Tusk granted guard and counter, Saffron Sail haste and might, Reed Crown shield and regeneration. All 160 wars resolved. Each change led to more field defeats across the sample. None of the three changes ships.

The west already trailed in estates at the start of the first contact day in 15 of its 22 opening losses. On Veteran Ember2 it had six holdings versus 44 when the armies met on day 46. Compare exploration and expansion before the crossing on those seeds, then check whether human players find a viable route back. These scripts compare fixed policies and cannot estimate human win rates.

#### Checking the western script

On Veteran Ember2 the scripted player rode toward Alderfell, then turned back to already owned Middle Vale for exploration points. The cycle repeated while the rival expanded. With `--skip-held`, the script may still cross held sites, fight there or visit them for a drake, lure or forced march. It no longer selects an empty friendly stop as the destination just because nearby ground remains unscouted. The original policy remains available for comparison. Neither policy changes in-game movement or the rival.

With the same 40 starts, changing only the western script raised western wins from 15 to 24 (14 Normal and 10 Veteran). Western field defeats dropped from 563 to 489. The west won five of 17 wars after losing first contact. The median ending stayed at day 72. The longest war lasted 114 days. One side still lost 20 field battles in a row.

On Veteran Ember2, first contact came on day 30 with 19 western estates against 23 on Chorus, and day 34 with 18 against 26 on Ashes. Previously both met on day 46 with six against 44. Both Veteran attempts still lost. Retested the four Ember2 starts with both policies and matched all eight battle histories. Separate the effect of this movement policy from any future rules changes.

```powershell
node scripts/cinder-balance.mjs 10 0 --trace-recovery > .cache/wandering.jsonl
node scripts/cinder-balance.mjs 10 0 --trace-recovery --skip-held > .cache/advance.jsonl
node scripts/report-recovery.mjs .cache/wandering.jsonl .cache/advance.jsonl
```

Compare the two file rows independently. The final row pools both policies. Each trace records morning estates and company positions in `opening` through the first field contact.

#### Marching after a defeat

On Veteran Ember9 Chorus the rival initiated 19 of the 20 consecutive field losses from days 52 to 76. The rival had 40 equipped pieces at each of those battles. The west still had 40 on day 58 in its only attack of the streak. By the last two fights it had two and eight. The losses crossed three different companies. A blanket ban on initiating rematches would miss most of them.

The rearmament dialog now shows the current and projected number of occupied armor and weapon slots before purchase. Gold marks the existing pieces and green marks the additions. The count excludes accessories because the smith only replaces armor and weapons. The forecast reflects actual orders after checking the current company and who retreated. Existing gear stays equipped.

To test a defensive western policy, add `--wait-for-gear` to the advancing script. For less than seven days after a field loss the company delays its next march if it wears fewer than six pieces per knight on average, counting jewelry as well. A final rally overrides the delay. The script still permits normal daily recruitment, recovery and local actions. This is a simulation option only.

| Map seeds | Western policy | Western wins | Wins after opening loss | Western field losses / clashes | Longest losing streak | Wars with at least ten straight losses |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 0–9 | Advance | 24/40 | 5/17 | 489/756 | 20 | 12 |
| 0–9 | Wait for gear | 24/40 | 7/17 | 355/620 | 13 | 4 |
| 10–19 | Advance | 25/40 | 8/14 | 397/736 | 19 | 6 |
| 10–19 | Wait for gear | 20/40 | 5/14 | 350/644 | 14 | 9 |

Both Veteran Ember2 routes flipped to western wins with the delay. Ember9 Chorus still ended in defeat after a shorter eight-loss streak. All 160 wars resolved. The original 40 advancing battle histories repeated exactly. On the second set of maps the delay reduced the number of fights and cost five net victories. Keep the decision with the player. Compare nearby threats and the cost of abandoning a clan hall before recommending a retreat.

```powershell
foreach ($first in 0,10) {
  node scripts/cinder-balance.mjs 10 $first --trace-recovery --skip-held > ".cache/advance-$first.jsonl"
  node scripts/cinder-balance.mjs 10 $first --trace-recovery --skip-held --wait-for-gear > ".cache/hold-$first.jsonl"
  node scripts/report-recovery.mjs ".cache/advance-$first.jsonl" ".cache/hold-$first.jsonl"
}
```

#### Guarding the Bell House

After freeing Sarra and Orruk, open **Dragon bonds**. The four posts show the company actually on the site, missing pledges and lost holdings. Selecting one centers the map without spending movement. A warning names a hostile captain only while visible inside that holding’s sight radius. A hidden force, a departed report or a truce does not trigger it. Nearby forces may be across a river. The warning makes no prediction about their orders or travel time.

On Veteran Ember12 the western company lost the Bell House at the dawn of day 58, when the third dawn should have secured the Chorus. Checking for threats at sworn halls while regrouping came too late. In the trial with an earlier order to defend the bells the west won on day 58.

The following figures count western victories from ten scripted Veteran Chorus runs per cell. The first ten layouts informed the defensive order. The second ten were held out. The script prioritizes the Bell House for the first company once both drakes are free, at least two pledges are active and voices reach 145 of 162, or while the bells are ringing. Normal retreat and travel rules still apply.

| Opening | Ember10–19 | Ember20–29 |
| --- | ---: | ---: |
| Advance | 9 | 6 |
| Wait for gear | 6 | 7 |
| Wait for gear and prioritize the bells | 7 | 5 |

On Ember21 and Ember29 early defense turned wins into losses. Keep the decision with the player. These counts measure the scripted openings only.

```powershell
foreach ($first in 10,20) {
  node scripts/cinder-balance.mjs 10 $first --veteran-chorus --skip-held --trace-recovery
  node scripts/cinder-balance.mjs 10 $first --veteran-chorus --skip-held --trace-recovery --wait-for-gear
  node scripts/cinder-balance.mjs 10 $first --veteran-chorus --skip-held --trace-recovery --wait-for-gear --guard-bell
}
```

### Faction orders

Open **Kingdoms → Summon → Faction order**. Preview the knights and their passives at all three Hall of Vows tiers, including tiers you have yet to build. Each tier lets you recruit once per campaign. Select a knight or pay less for an equal chance at any of the unowned candidates in that tier. If only one remains, you get that knight for the lower price. If everyone has joined you, the order charges nothing and cannot be used.

| Hall of Vows | Recruit | Random cost | Chosen cost |
| --- | --- | --- | --- |
| I | Rare | 4 | 6 |
| II | Epic | 8 | 12 |
| III | Legendary | 12 | 18 |

Costs use your faction resource, also needed for research and wonders. Regular summons keep their gems and guarantee counters. New recruits start at 85% of the active party's median XP. In Grand and Epic you can deploy straight from the ceremony. Your main rival uses the same prices and restrictions.

| Faction | Order | Legendary candidates |
| --- | --- | --- |
| Humans | The Gilded Mantle | Edric or Seraph |
| Elves | The Silver Bough | Vaelis or Caladren |
| Dwarves | The Anvil Guard | Brynja or Thorek |
| Goblins | The Fuse Guild | Veska or Brynja |
| Hobgoblins | The Red Lances | Rhaz or Caladren |
| Undead | The Last Vigil | Seraph or Rhaz |
| Elementals | The Storm Choir | Thorek or Vaelis |

Orders include allies from other houses. The starting company still comes from the chosen campaign. Enemy-only units cannot be recruited.

### Wonders of the river

Choose **Wonders** on the main menu or [open the practice map](http://localhost:5180/#wonders). Pick one of seven factions, drag the construction slider, rotate the valley and listen to the ending. **Defend** gives you the selected wonder. **Raid** gives it to Darius. Both start on day 36. **Challenge the court** starts on day 57. Race Darius to stop the Golden Hart before day 64. March on the fortified works or take its capital. All three use a borrowed army and a four-kingdom Ironhold map in memory. Exit trial returns to the showcase and leaves campaigns untouched.

For a real campaign open **Realm → Wonder victory** in any of the six chapters. Both primary rulers can build in Classic duels, Wars of Renown, Grand including Quick Start, and Epic with **Campaign or river wonder**. The Epic four-keep contest, reversed campaign and smaller Classic maps with extra courts keep their existing objectives. The [development preview](http://localhost:5181/scripts/wonders.html) also lets you switch chapters.

1. Complete a Stone citadel, choose either specialization and meet the chapter's siege requirements. Scout the central river and take a producing estate. Classic uses the three middle columns. Grand and Epic use the riverbanks and adjacent columns in the original valley, excluding council seats and independent capitals. Reputation campaigns require both rulers to have opened the site's region. The selector lists eligible holdings and helps locate candidates.
2. Select your site and spend 1,000 gold and 12 of your faction resource. Only one wonder can be under construction. The public announcement marks that estate for both armies. Other troops remain subject to normal sight rules.
3. Defend it for seven opposing turns. Select the countdown to locate the works on either map. In **3D**, use **Inspect wonder** for a close view of the rising structures and their crews. The enemy can capture the site to destroy the project, even on the last day. Both rulers can still win by taking the opposing capital.
4. On Grand and Epic maps, keep the freight road to the capital open. Each dawn without supplies delays construction by one day. The seven progress marks retain the work already done. In Realm, inspect the last known stops or locate a visible obstruction. When opposing a project, scout the roads. A suggested blockade site only appears in current sight when occupying it would sever **every** route. A second rival company can pursue the same tactic.
5. Check the hostile courts named in Realm. They can march against the works, fight guards or capture the site outright. Alliances and truces still apply. On Grand and Epic story maps, check **Diplomacy** for each court's progress toward commissioning its own wonder.
6. At the final dawn the builder wins. The winning player earns the wonder's name in the campaign record. Replay the ending from the story shelf.

#### Independent court victories

Choose **Epic → Frontier keeps** or **Epic → River wonder** in the campaign menu. The first is the default. The two contests are mutually exclusive. Both allow the campaign ending. Existing saves, replays and map codes retain their contest.

In Grand and Epic river campaigns a court that meets the financial, military and diplomatic conditions can now march daily to claim an eligible river estate or restore supply. The builder keeps this pace during construction. Wounds halve the pace. Diplomacy distinguishes a missing estate from a cut supply road. The [Epic trials](tactical-balance.md#epic-river-expeditions) show how often courts enter the race and how often the works survive.

From day 57, a surviving court can spend 3,000 gold after 12 battle victories and six producing estates, including its capital. It needs a supplied river holding in a region open to both crowns. Courts pursue river holdings and try to reopen blocked roads. They weigh freight distance, nearby roads outside their borders, existing walls and the position of their own captain. An alliance or truce with either crown prevents a bid. Starting a project declares war on both crowns, closes truce offers and gives both rulers seven full days to respond. Cut the road to stall construction. Take the estate or the court's capital to end it. The independent banner can win outright if the works survive.

After a rout, a court with a funded and supplied opportunity waits for its company to recover before committing. Each lost project redirects that court's search away from the estate for 14 days. The estate can still be recaptured and other courts can use it. Diplomacy lists these losses with a map shortcut and the day each site returns to consideration. Older saves start with no recorded losses.

The builder can pay the ordinary fort price from its remaining stores at commissioning or on a later dawn. A palisade costs 180 gold, three wood and three stone, with half the gold cost for goblins. The owner gets 18% more defender health in a border battle. Capturing the estate removes the fort. See the [paired campaign results](tactical-balance.md#defending-the-river-works). The Golden Hart rehearsal still opens at its original fortified crossing.

In twelve fresh Grand campaigns with tactical battles, a court started construction in Irongate VI and Fairwater V. Both projects fell. The west started projects in three games and the story rival in six. Two rival wonders survived. The rival won eleven wars overall and the scripted west won one. The western script won 75 field battles and lost 362 across the twelve runs, even though it opened the last region first in eleven. Inspect repeated field defeats and army strength before changing recruitment costs or the wonder deadline. The practice scenario separately checks both successful defense by the court and a player capture.

To repeat, set `WAR_BLACKWOOD=legacy` and `WAR_TACTICAL_ONLY=1` and run `npx vitest run scripts/tactical-war.test.ts -t "grand " --disableConsoleIntercept` once with `WAR_MAP=Irongate` and once with `WAR_MAP=Fairwater`. The report lists each distinct builder seen at the end of a simulated day in `claimants` and records whether the victory came from a wonder.

#### Practice and verification

The practice map starts with opened crossings and two late-game armies. The defenders have Seraph, upgraded weapons and signets to survive repeated assaults. Raiders start closer to the crossing. Select the countdown to locate the works. The trial uses normal combat and movement rules. Capturing the site ends this exercise. In a campaign, capture ends only the construction project.

`npx vitest run tests/wonders.test.ts tests/courtWonders.test.ts tests/riverTrial.test.ts` exercises both primary builders and the independent courts in six campaign chapters on Grand and three Epic layouts, the seven dawns, interception, treaties and scripted trial outcomes. These focused tests use prepared late-war positions. `npx playwright test e2e/wonders.spec.ts e2e/riverTrial.spec.ts` covers the visual tour, orders, reload, supply indicators, campaign isolation and fallback to the painted map.

The Humans build the Grand Cathedral, Elves the World Tree, Dwarves the Eternal Forge, Goblins the Mechanical Colossus, Hobgoblins the Crimson Citadel, Undead the Necropolis and Elementals the Storm Spire. Each has a separate 3D design, seal and voiced ending. All share the same construction rules.

### Faction trials

Run `node scripts/kingdoms-balance.mjs --factions` for one seeded Classic Normal war per ordered pair. Run it again with `--single-move` to limit the player script to one march per day. The two sides use the same economic planner and different movement strategies. Each pair plays on one of the six maps with a 90-day limit.

| Player march limit | Player victories | Rival victories | Unresolved | Rulers with a path | Rank III |
| --- | --- | --- | --- | --- | --- |
| Three | 49 | 0 | 0 | 98 of 98 | 7 |
| One | 47 | 0 | 2 | 98 of 98 | 16 |

These baseline runs used the original Classic schedule. Normal rivals spent every even day mustering for 22 to 32 days. In the Human mirror match on Ironhold the rival had five victories when the player hit the required sixteen. Reducing the pause to day two produced five rival wins in 49 trials. Prioritizing nearby fights and clearing a path to the siege raised that to 18, with three wars still open.

With wonders enabled, the three-march sample ended 28–21 for the player, with seven wonder victories. The one-march sample ended 34–15, with three wonder victories. Both used the same map and seed assignments as the baseline. Both scripts respond to a public wonder. Movement, combat and random draws diverge when decisions change.

Use `node scripts/kingdoms-balance.mjs --factions --all-maps --wars` to play all 49 pairings on each map at the standard three-march limit. The detailed table includes each side's wins at day ten, first recorded siege eligibility, and final keep assaults. The following 294 wars include the original 49 pairings.

| Classic Normal | Player wins | Rival wins | Won by wonder | Median day | Last day |
| --- | --- | --- | --- | --- | --- |
| Ironhold | 48 | 1 | 0 | 23 | 38 |
| Briarwatch | 38 | 11 | 7 | 21 | 75 |
| Frosthaven | 26 | 23 | 4 | 22 | 61 |
| Starfall | 20 | 29 | 5 | 24 | 70 |
| Copperhall | 44 | 5 | 13 | 25 | 61 |
| Emberfen | 11 | 38 | 0 | 25 | 34 |

All 294 wars ended. The rival won 107 and each of the seven factions won in both seats. The map has a strong influence on this script. Investigate the opening on Ironhold, the keep defenses on Copperhall and the dragon race in Emberfen before adjusting overall difficulty. These results cannot predict human win rates.

### Faction order trials

With faction orders enabled the same 294 pairings produced 197 player wins, 97 rival wins and 21 wonder victories. All wars ended within 90 days. The two sides together called 364 Rare, 88 Epic and 24 Legendary knights. The `orders` column in the script counts these calls in tier order across both seats. These are separate runs with changed spending decisions and random draws.

| Classic Normal | Player wins | Rival wins | Won by wonder | Median day | Last day |
| --- | --- | --- | --- | --- | --- |
| Ironhold | 49 | 0 | 0 | 23 | 45 |
| Briarwatch | 37 | 12 | 7 | 24 | 79 |
| Frosthaven | 28 | 21 | 3 | 22 | 59 |
| Starfall | 22 | 27 | 5 | 23 | 64 |
| Copperhall | 45 | 4 | 6 | 24 | 62 |
| Emberfen | 16 | 33 | 0 | 26 | 52 |

## 34 · Companions and a cinematic dynasty

### The three notches

Open [Rowan’s council](http://localhost:5180/#rowan) to rehearse on an unsaved Ironhold map. The trial starts on day two with Thornwake, Vesper and Coalheart already equipped. The four knights have won three battles together. Returning to the main menu or reloading discards this rehearsal.

In a Grand or Epic Ironhold campaign, open **Rowan · The three notches** on the map from day two. The petition waits for you. The deadline starts when you give Rowan your seal. In both versions the decisions use your current company.

- **Seal the oak.** Capture the marked mill with Rowan or visit it with her while you own it. You have through the third day after the promise. Keep your word for 12 loyalty and one extra wood on each day you hold the mill.
- **Sign the timber writ.** Collect six wood immediately. Rowan bars the west gate. Missing the delivery deadline also triggers the uprising, without the timber payment. Elara joins Rowan after three shared victories.
- **Pay reparations.** Spend 280 gold to end the standoff. Gain four loyalty and keep all equipment in place.
- **Fight.** The two companies use their own gear. Militia fill spare positions. The losing side suffers the normal rout injuries. Winning costs ten loyalty and returns rebel gear to inventory. Losing costs five loyalty and one daily wood while holding the mill. Locked pieces return to inventory. Bring Rowan to the marked mill under your banner to recover the other pieces.

### The green company

Choose **Grant safe passage** at the gate to keep playing while the defectors travel. Each field command needs at least one loyal knight to stay behind. The riders take their equipped pieces with them. Open the council and select a marked 3D treasure or jewel to examine its model and effects.

- On the first dawn, the riders defend their cart against raiders on the abbey road. Their levels and gear count in the battle. Victory earns each rider up to 120 XP and saves four wood.
- On the next two days, hold the marked mill and station any company there. Select **Rebuild now** in the mill panel. Raise the roofs for six wood after a victory or ten after a loss. Gain eight loyalty and a new letter for Blackwood.
- On the fourth dawn, any unsettled company returns and bars the west gate. Settle in gold or fight. Safe passage is available once.

Returning knights reclaim their old positions if there is room. Otherwise they join the reserves. Saving and loading preserves the campaign day, the abbey result and the gear on each rider. Replay the scenes from the map without repeating the consequences. When you win Ironhold, choose that dynasty letter in Blackwood’s campaign setup. Rowan encloses a message specific to the outcome and the chapel sends a reply on victory. Independent campaigns retain their own stories.

The dialogue uses local voice recordings and the existing 3D characters with their helmets off. The painted portrait remains available during loading and with reduced motion. You can mute, pause or replay the lines or make a decision immediately.

### The lantern road

[Rehearse Elara’s decision](http://localhost:5180/#elara) in an unsaved Ironhold campaign. The rehearsal starts on day three, with the raiders already confronted. In Grand and Epic Ironhold, win three battles with Rowan and Elara together before the uprising, then grant safe passage. From the first dawn after departure until the end of day three of their absence, open Elara’s council. The original mill settlement remains available until you choose the longer road.

- **Take the lantern road.** The riders keep their gear and take the sick to Lower Vale by way of the mill and the payroll road. You forgo the mill settlement. Elara’s portrait follows the cart on the map. No extra wood or gold is needed.
- **Light the watchfire.** Secure Lower Vale, station a field company there and open the council on the fourth through seventh day after departure. Keep the same command there under your banner until the next dawn. In rehearsal, light the fire on day six through nine. A broken watch can be attempted again before the deadline.
- **The house of lamps.** Gain six loyalty and welcome both riders back with their equipment. A wounded company stationed in the village at dawn recovers fully, including its movement allowance for that day. Treatment is free, with seven days between uses. Empty beds do not spend a charge. Losing the village suspends treatment until you retake it. Win Ironhold and carry Rowan’s new letter into Blackwood to hear the chapel’s reply.
- **An empty loft.** If the watch fails, the riders return on the eighth dawn and bar the west gate. Pay reparations or fight. Passage cannot be repeated.

The route, watch, opening date and last treatment live in optional `oak.road.lantern` data. Existing four-day marches remain on their original timetable. The court uses the same local speaker recordings, replay controls and portrait fallback as the other companion chapters.

Run `node scripts/lantern-road.mjs 12` to repeat 168 scripted runs. Each starting company already has the required shared victories and follows the charted route without recruiting reinforcements. The rehearsals use the three heirlooms from Rowan’s original trial. These figures measure route access and recovery under the script. Human difficulty and the hospital’s long-term value remain open.

| Difficulty and starting gear | Level | Opened on day 7 | Opened on day 10 | Returned to gate |
| --- | ---: | ---: | ---: | ---: |
| Normal, unequipped | 1 | 23 | 1 | 0 |
| Normal, unequipped | 4 | 24 | 0 | 0 |
| Normal, heirlooms | 1 | 23 | 1 | 0 |
| Normal, heirlooms | 4 | 23 | 1 | 0 |
| Normal, heirlooms | 7 | 24 | 0 | 0 |
| Veteran, unequipped | 1 | 11 | 0 | 13 |
| Veteran, unequipped | 4 | 21 | 2 | 1 |

### The false milestone

[Rehearse Gareth’s council](http://localhost:5180/#gareth) with a level-seven company. The rehearsal is separate from local saves. In a regular Grand or Epic Frozen Pass campaign, look for Gareth on the map from day two. You can postpone the petition. If a rival holds one of the three sites, the council points to the occupied road first.

Accepting raises white flags between Frosthaven and Winter Throne for seven days. The two rulers cannot attack each other during that time. Other houses can intervene. The day you accept counts as the first day. Secure Starbridge’s gold mine and inspect the wolf carved into the stone. Choose a single trail at the council.

- Warn the sleds at Ravenfell’s sawmill. Eleven drivers survive. Twice, you can reopen a closed pass for two days without spending wood or stone.
- Hunt the toll keeper at Ravenbury’s war camp. A company that reaches the cleared camp earns one four-star Epic Glacier weapon matching its leader. The sleds go unwarned.
- Miss the last night and the snow covers the tracks. No reward is issued.

Either field company can finish the search. Revisit a secured site or send a company already there. Replaying a conversation cannot change the route or repeat the reward. Finish the campaign in victory and carry its keepsake into Chapter IV to hear Gareth’s letter and the orchard’s reply. Gareth and the chronicler have 22 local recordings covering eight scenes and three possible letters.

With a level-seven company and a fixed combat roll, both branches finished on day three or four on twelve Grand and twelve Epic maps. These 48 scripted runs check access to the sites. A newly recruited company may need more time to prepare for the camp.

### Remaining companion work

- Introduce distinct convictions, loyalties, ambition, friendships, rivalries and romances. Give companions personal quests and reactions to decisions. Track defections, stolen gear, rebellions, optional permanent death and succession across saved campaigns.
- The abbey company now has a second destination with an eight-day return. Add defections that change allegiance and a companion chapter outside the first three realms. Check how players weigh a hospital against the mill and the length of the riders’ absence.
- Stage branching chapters at the castle, including 3D conversations, councils, coronations, funerals and celebrations. Voice dialogue and narration locally, with subtitles, skip, replay and choices that carry into later campaigns. Verify each branch, older saves and silent playback.

## Art and sound throughout

[The Long Road and The Broken Gate](score.md) share an orchestral theme across exploration and combat.

Compare Blender models with their paintings at all angles. Improve rigged movement, expressive faces, lighting, camera direction, spatial sound and impact timing at every milestone. Check effects in context with the HUD, preserve clear silhouettes and record performance on multiple graphics presets.

### Academy districts

In Castle, build the Academy and choose a specialization in Realm. Spend 400 gold, 5 timber and 5 stone and reserve the builders for three days to add one permanent district. Choose commerce for a daily yield and extra income from connected estates, or warfare for an opening combat effect. This choice is independent of the specialization. It shares the Academy plot and improves with Academy tier. Select either card and inspect the animated model before committing. The original city plan still has nine required plots.

### District trials

Run `node scripts/kingdoms-balance.mjs --factions --all-maps --wars` for all 49 ordered pairs on each Classic Normal campaign. This script limits the player to three marches a day and stops after 90 days. The rival now contests reachable opening fights and can march on day two when the player has already won a battle. The watch avoids replacing the gate militia with an incomplete squad. In the first district run before these adjustments the rival won 93 times. It now won 139, with six wonder endings across both sides and no unfinished runs. All trials use the code’s fixed seed schedule.

| Campaign | Player wins | Rival wins |
| --- | ---: | ---: |
| Ironhold | 45 | 4 |
| Briarwatch | 30 | 19 |
| Frosthaven | 21 | 28 |
| Starfall | 4 | 45 |
| Copperhall | 43 | 6 |
| Emberfen | 12 | 37 |

Without `--all-maps`, the script rotates campaigns by matchup. The standard and `--single-move` variants both ended 26–23, with two wonder endings and one respectively. This is the closest repeat of the earlier 96–0 comparison. The campaigns have changed since that baseline. Player testing and a wider range of seeds are still needed.

### Scouted hunts and the first clash

Open **Gear hunts** beside End turn and select **Scouted**. Each known lair and dungeon you have yet to defeat shows its guard level, equipment sets, ore, XP and the estimated cost of getting there. When a road is blocked, look for the guarding site or the reputation threshold. **Show on map** selects the destination on the atlas or the 3D valley. Previewing a road leaves your marching orders, movement and attack points intact. Win on the map once to move that site into **Cleared** for remote replays.

Expand the relic row to inspect the available pieces. A dragon has four choices and the Frozen Cathedral has two. Selecting an illustration previews the power. Press **Target** to choose which relic will drop next from that boss type. The counter applies to all sites of that type. Changing targets keeps wins and misses, including after reload. **Return to automatic** favors missing pieces.

The scripted player can try this opening with `node scripts/kingdoms-balance.mjs --factions --all-maps --roll-seed=11471 --hunt-opening`. It gives a 45-point preference to the first known hunt reachable today, provided the company is healthy, its average level meets the guard level, there is no visible interception forecast at the stop and the siege requirements are still unmet. The simulation has no special inventory or extra actions. Both rulers begin with no equipment. The player script makes up to three marches per day.

The first six-map study after the siege priority fix used 49 ordered faction pairs per campaign. Each row represents 294 Classic Normal wars. Use `--map-seed=Watchtower` for the alternate layout. Scouting uses `--cautious` and hunt uses `--hunt-opening`. The last column counts wars won by the winner of the first field battle, among wars with a field battle.

| Map | Rolls | Opening | West | Rival | Still open after 90 turns | Same winner |
| --- | ---: | --- | ---: | ---: | ---: | ---: |
| Default | 8112 | Objectives | 117 | 177 | 0 | 197/236 |
| Default | 11471 | Objectives | 127 | 167 | 0 | 202/235 |
| Default | 11471 | Hunt | 125 | 168 | 1 | 187/221 |
| Watchtower | 11471 | Objectives | 131 | 163 | 0 | 179/220 |
| Watchtower | 11471 | Scouting | 136 | 158 | 0 | 168/207 |
| Watchtower | 11471 | Scouting and hunt | 158 | 136 | 0 | 172/212 |

The sole long war was Hobgoblin against Dwarf on Briarwatch. Extending the same run past the cutoff produced a western wonder victory at dawn on day 95. The first field winner often went on to win the war. That association includes differences in army strength before contact. With rolls held at 11471 and the same objective policy, Ironhold fell from 38 western wins to 5 on Watchtower, while Starfall rose from 12 to 33. At Ironhold’s first meeting the west averaged 28 equipped pieces versus 20.5 on the default map and 18.3 versus 19.8 on Watchtower. Follow up on opening geography, training and first access to equipment before changing faction powers. These simulations do not estimate human win rates.

### Faction forge

Open **Prepare company → Faction forge**. Pick a knight and one or two pieces to fill empty slots after the free fittings. The order shows the wearer, slots, set effect and combined price with any rune link. Each three-star Rare item costs 200 gold and 12 ore. The smith rolls the affixes and equips the items only after confirmation. The default skips forging. Closing the panel spends nothing.

| Ruler | Set | Two-piece effect |
| --- | --- | --- |
| Human | Aegis | Start with a shield |
| Elf | Viper | 25% chance to poison on hit |
| Dwarf | Vanguard | +15% defense |
| Goblin | Inferno | 25% chance to burn on hit |
| Hobgoblin | Marauder | +15% attack |
| Undead | Bloodmoon | Heal for 12% of strike damage |
| Elemental | Hoarfrost | 20% chance to freeze on a critical hit |

These are existing sets available through the normal Forge. Choosing the ruling court determines which set the field smith offers, regardless of the homeland. Losing an item in battle transfers the actual piece with its rolled stats. A second pair of the same special effect gives no additional stack.

The governor first checks spare gear and idle reserves. It skips absent wearers, other deployed knights’ equipment, locked items and corrupted pieces. When a slot remains empty, the governor can commission one piece per knight while retaining 400 gold. Both sides pay the usual price. In the previous long Briarwatch replay the rival bought 324 pieces, including 150 for slots with compatible spares. Its opponent took 657 pieces in 43 encounters. All 1,089 items in the western inventory had distinct IDs. On the revised rules the same opening finished on day 24 by conquest with 110 western items. Both the changed purchases and the resulting changes to the random roll sequence affect this outcome.

A local Node check compared the previous inner fitting loop with the new slot index. Sixteen assigned wearers, 1,089 ordinary pieces, no purchases, six warmups and 30 timed fittings per version gave the same owners. Median fitting time fell from 4.13 ms to 0.51 ms. This excludes cloning, combat, AI route selection, rendering and saves.

With the smith enabled, three 294-war trials used roll seed 11471. The default objective opening finished 110 western victories to 184 rival victories. The default hunt opening finished 131 to 162, with one game still open after 90 turns. Extending that Hobgoblin versus Goblin run produced a Mechanical Colossus victory for the rival on day 96 with 1,014 items in the western inventory. The Watchtower scouting and hunt opening finished 159 to 135. The purchasing fix leaves long wars with large stores and the map-specific opening imbalance remains. The [Briarwatch inventory replay](treasures.md#briarwatch-replay) measures the Knights screen with all 1,014 items and checks the new stat comparison.
