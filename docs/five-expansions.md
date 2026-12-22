# Oathbound · Five expansions

A solo, browser-only campaign. Preserve existing save identifiers, provide optional fields with defaults and keep all combat rules independent of graphics. The implementation order is 30, 33, 31, 32, 34. Each release needs a local playable route, saved progress where relevant, regression tests, an unassisted play check and measurements at desktop and phone sizes. Keep performance presets and reduced motion usable. Record evidence and outstanding acceptance checks in ROADMAP.md.

## First encounter · The breaking of Ashwing’s vault

Enter directly from the title screen with a borrowed company, then play the encounter at a dragon lair with your own knights and keep the spoils. The stone floor becomes a hex field. Read the dragon's next attack, move out of its path or gamble on another strike. Oil ignites, cover breaks, and falling ground changes the safe routes. Below half health Ashwing takes to the air and attacks a wider area. Show the real character models moving, telegraphing and reacting. Make the resulting treasure worth inspecting and wearing. Use this same combat system for the wider rollout.

Check legal paths, obstructions, damage, status interaction, cooldowns, boss phase, forecast accuracy, manual and Auto outcomes, animation at each speed, paused and static cameras, touch, accessible fallback, retry, loot ownership and one-time settlement. Never write trial gear into campaign saves.

### Play the first encounter

Select **Ashwing’s vault** from the main menu or use the [local trial](http://localhost:5180/#ashwing). The level 10 company carries a Cinder Signet and Coalheart. The prize is an inspection copy. In Grand and Epic campaigns, a dragon lair still has both guard waves. The last room uses the same hex rules and awards campaign gear. Gear hunts spend their usual daily attack point. Roaming story dragons and Adventure retain their own rules.

When **Move** glows, tap an outlined hex. You can move up to three spaces before taking one action. A star means the dragon is in attack range. An arrow marks high ground, worth 25% more strike damage. Hollow diamonds represent basalt cover, reducing damage from the dragon by 45%. A solid diamond marks oil. Red hexes show the next attack including oil splash. A shattered pillar can open a route while the slab beside it falls. Brace gives a shield worth 24% of maximum health and ends the turn.

Hold a [skill icon](battle-icons.md) to see its current effects. During Auto, holding the casting icon pauses playback until release.

### Duel at the ridge

Open [Field duel](http://localhost:5180/#skirmish) or switch trials in Ashwing's vault. Both companies use level 10 knights with 75% health and 128% attack to keep the practice fight short. The duel uses no campaign resources. In Grand and Epic campaigns, an encounter between the two field armies uses their actual equipment, level, formation and bonuses.

Both companies can move three hexes before acting. Reaching an enemy's side ends movement. Melee needs adjacency. Ranged attacks reach five hexes or six from high ground, with rocks blocking line of sight. A star means at least one enemy will be in range. Hold a skill after moving to see who is in reach. Healing works across the field.

- A chevron points along each unit's facing. Attacking from the side adds 20% damage. Attacking from behind adds 40%.
- Cover beside a rock reduces ranged damage by 30%. A Guardian or escort directly between shooter and adjacent ally reduces the shot by 35%.
- Watch gives the same shield as Brace and fires once at 80% of attack when an enemy moves into sight. Gold circles mark watchers. A red exclamation mark warns that the route crosses a watched cell.
- Holding the marked cell or defeating the marked enemy by the end of round two earns two turns of Attack Up. Starting with round nine, both armies gain another 16% strike damage each round to end drawn-out fights between healers.

## 30 · Tactical warfare

- Deploy on 3D hex terrain in every realm. Support movement, height, sight lines, cover, facing, flanks, backstabs and destructible terrain. Give AI and player identical movement and reach rules.
- Add cavalry charges, defensive walls with protected archers, overwatch, reinforcements, and sieges with climbable walls, working gates and engines. Carry field discoveries and deployment decisions into battle.
- Make water conduct lightning, oil ignite, frozen units shatter under hammers and poison explode on contact with fire. Forecast hazards and boss phases. Keep manual targeting, Auto focus and speed controls.
- Verify campaign, arena, dungeon, Tower and siege variants. Compare win rates and turn counts with and without tactical play and tune the middle of wars.

## 33 · Treasure and the forge

- Build hundreds of visually distinct weapon and armour bases, six-affix rare rolls, tiered prefixes and suffixes, ancient and corrupted variants, transformative uniques and rare chase drops. Show every worn slot. Give the best discoveries distinctive animated reveals and sound.
- Start with Ashes of the First King. Burning kills explode for 30% of victim maximum HP, chain through the enemy line and summon a knight every fifth explosion when awakened. Check ownership, attribution and chain termination.
- Implement extraction, reforging, combining legendaries, linked runes, quality, irreversible corruption with preview and recipes found by exploring. Add hunting grounds with legible target pools, materials and drop odds. Test locks, gear capture, backup and restoration.

## 31 · A living 3D continent

- Prototype a traversable valley, then cover all six realms. Sculpt relief, waterfalls, rivers, forests and an animated mounted company. Stream local assets at several levels of detail. Zoom continuously from the strategic view into a functioning town.
- Populate roads and settlements with civilians, wildlife and merchant caravans. Add weather, seasons, daylight, shadows and fog. Let winter open crossings and reveal hidden routes.
- Persist razing, recovery, dragon scars, memorials, banners, architecture and trade activity. Check pathfinding against displayed terrain, visibility, performance on physical devices and recovery on graphics loss.

## 32 · Six civilizations

- Humans balance noble houses and faith to raise a Grand Cathedral. Elves nurture forests and spirits around a World Tree. Dwarves engineer an Eternal Forge with mines and runes. Goblins salvage explosives and invent a Mechanical Colossus. Hobgoblins conquer and intimidate from a Crimson Citadel. Undead harvest souls and raise a Necropolis.
- Give each civilization an economy, exclusive building choices, research, three stages of architecture, unique recruits and summons, military upgrades, ruler powers and a victory condition. Separate civilization choice from the geography of the six campaigns.
- Every court can win. Let independent rulers recruit, negotiate, change alliances, field armies and pursue their own endings. Simulate all matchups and check readable threats, comeback routes and victory announcements.

## 34 · Companions and a cinematic dynasty

- Introduce distinct convictions, loyalties, ambition, friendships, rivalries and romances. Give companions personal quests and reactions to decisions. Track defections, stolen gear, rebellions, optional permanent death and succession across saved campaigns.
- Start with Rowan’s homeland and a possible rebellion. Follow the actual equipment and companions who leave her former lord. Offer reconciliation or a confrontation with the returning company.
- Stage branching chapters at the castle, including 3D conversations, councils, coronations, funerals and celebrations. Voice dialogue and narration locally, with subtitles, skip, replay and choices that carry into later campaigns. Verify each branch, older saves and silent playback.

## Art and sound throughout

Compare Blender models with their paintings at all angles. Improve rigged movement, expressive faces, lighting, camera direction, spatial sound and impact timing at every milestone. Check effects in context with the HUD, preserve clear silhouettes and record performance on multiple graphics presets.
