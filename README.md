# Oathbound

A single-player, browser-based medieval knight collector. Lead four knights across three campaign difficulties, 100 Tower floors and 15 Dragon hunts on each of Normal and Hard, three additional dungeons and the Eternal Expedition.

## Play online

[Play Oathbound](https://oathbound-inky.vercel.app/). Use this address to keep playing with the same browser save across releases. Localhost and deployment-specific URLs have separate saves.

When **New version available** appears, **Refresh** waits for your autosave, then reloads the main menu. Choose **Continue** to resume. **Later** hides that release for ten minutes. The game checks once a minute while visible and when you return to the tab. Checks pause during combat and resume after you leave battle results.

To copy progress from localhost, choose **Settings → Export save** there. On the live site, start a new game, then choose **Settings → Import a backup** and select the exported file. Confirm **Replace current save** in the new game.

The [Vercel project](https://vercel.com/jacek-projects/oathbound) builds from the root of `spolnik/oathbound` with Vite. Pushing to `main` triggers a production deployment. Check the commit and build status in [Deployments](https://vercel.com/jacek-projects/oathbound/deployments).

## Run locally

Use Node.js 24 and npm. Run `npm ci` once, then `npm run dev` and open [Oathbound](http://localhost:5180/).

Keep using the same browser profile and address. The game stores your progress in IndexedDB and uses session storage to recover interrupted writes. Use one tab at a time. Open Settings to export or restore a JSON backup before changing devices, ports or browsers. Clearing site data removes local progress. There is no account, cloud sync or payment system.

On startup, Continue resumes the last active campaign. New game always creates another local autosave. Settings → Save game keeps a named checkpoint. Settings → Main menu returns to the title. Load game opens an existing campaign or starts a separate copy of a checkpoint. Export and import apply to the active campaign only.

The first click or key starts the original Web Audio score with wind, flowing water and birdsong. Use the speaker on the title or gallery screen to mute it. Settings → Music & nature adjusts the volume for this browser. An original orchestral march takes over in combat and fades out on the results screen. Sound pauses when the page is hidden.

## Kingdoms

Choose **Kingdoms** on the main menu. All six campaigns are available immediately. Each has a separate local autosave, company, castle, treasury and calendar. Use **Kingdoms → Resume** to return to a war. Refreshing during combat restarts the pending encounter. The original game's Continue, checkpoints and JSON backups only cover the original mode.

1. Tap a site, chest or open ground to preview a route. Tap again to ride. Green arrows show today's path and gold arrows show the rest. Each day grants 250 movement points. Stables raise this to 375, 425 or 475 as they improve. Roads cost 10 per step, open ground 16 and rough ground 23. Diagonals cost about 40% more. Unopposed estates change hands on the way. Chests reveal their contents on arrival. Fighting ends the day's march. Clear defenders before crossing guarded land or a bridge. Both banks have a dragon and all three gear dungeons.
2. Build in **Castle**, spend gems in **Summon**, and train, craft and equip in **Knights**. These actions leave your movement available. Wounded knights fight with 30% less health as they recover. A tier III Infirmary reduces that penalty to 10%. In **Castle → Post guards**, choose up to four reserves. The first leads and mercenaries fill any gaps. At home you can swap a full garrison with your marching party. With no posted knights, the militia handles gate defense automatically.
3. **End turn** lets the rival act, then advances the calendar and pays income. Normal gives you a head start while the rival musters every second day. Weekly omens change fights and income across the map. **Chronicle** tracks the rival and explains the rules.
4. Hold five estates, win the required battles and complete your chapter objective. March on the enemy capital, defeat its garrison and win the last stand against the rival's equipped army. Defeating the rival army captures its equipped gear. Losing a field battle forces a retreat. Your marching party returns to defend the keep if the enemy breaks through your gates. Losing your capital ends the campaign.

### Field command

**Manage armies** lets you raise an army at your capital, promote its commander, or assign up to four knights. The timber keep supports one army, the reinforced keep two and the stone citadel three. Empty spaces use hirelings who earn no XP. A knight serves in only one army or the garrison. Select a commander in the sidebar or a friendly rider on the map to resume that army’s route. Your companies share resources and scouting, with individual movement each day. Army I answers a breach. You can disband another army at home before moving.

### Territorial warfare

Fortify a captured estate from the map for 180 gold, 3 wood and 3 stone. Defenders gain Shield and Defense up. Nearby commanders within seven walking steps grant a two-turn effect based on their role and earn half XP on victory. Spend remaining movement on the forest edge to prepare an ambush. A concealed army strikes within two steps and cannot reinforce while hiding.

At the start of each week, a connected estate dispatches a supply caravan worth 220 gold and 4 ore. Watch the dotted route, escort the wagon within three steps or intercept the enemy's shipment by riding onto it. An escort can fight off the raid. The rival also scouts for raids, fortifies threatened income and calls up a garrison.

### Ruling factions and the Realm council

Choose a faction before raising the banner. This determines your economy and strategic power while preserving the story and starting knights. Older campaigns inherit their original faction. Open **Realm** to set taxes, trade in lots of three, spend knowledge on Stewardship or Warfare and use your power. The rival also manages its own treasury and research.

| Faction | Strategic advantage |
| --- | --- |
| Humans | Trade discounts, village income and fairs that restore loyalty and prosperity |
| Elves | Extra wood, longer ambush reach and passage between controlled sawmills and the capital |
| Dwarves | More stone and ore, with tunnels connecting owned mines, quarries and the capital |
| Goblins | Raid enemy treasuries, build cheaper forts and set poison traps |
| Undead | Harvest souls from enemies, heal wounds and grant Regeneration |
| Elementals | Gather mana from gem towers and call a storm to grant Haste and hinder enemies |

Tribute turns population into extra gold. Loyalty below 25% drives residents away. Relief costs 25 gold per day and helps rebuild loyalty. Prosperity raises market prices for exports, reduces import costs and speeds research and growth at 75%. Each Academy level adds one knowledge per day.

### Growing the castle

Open **Castle → Plots** to inspect a site and start work, or use the building list below the garrison. Construction advances at dawn. For ordinary buildings, hire extra builders at 65 gold per day saved to finish tomorrow. Buildings keep paying their current bonuses while work is in progress. Both rulers can improve all nine buildings at each tier.

| Castle | Requirement | Upgrade cost | Time |
| --- | --- | --- | --- |
| Timber keep | Starting castle | Free | Immediate |
| Reinforced keep | Complete all nine timber buildings | 780 gold, 13 wood, 12 stone | 5 days |
| Stone citadel | Bring all nine buildings to tier II | 1,450 gold, 16 wood, 22 stone | 7 days |

Each castle upgrade unlocks the next tier for individual buildings. For example, the Town Hall pays 90, 180 and finally 270 gold per day. Previously constructed buildings count as tier I in older campaigns.

### Castle towns and sieges

Two villages in each campaign have their own gates. Capture them to collect 55 extra gold a day and muster new armies there. They continue to count as villages for chapter objectives. A tier II town hall, blacksmith and ramparts each offer a permanent choice of two charters. All six ruling houses have their own animated castle landmarks.

Choose a ram or catapult on the map before attacking a castle. Each round, the engine hits the gate. The ram breaks through faster. The catapult also deals 9% of each defender’s maximum health before shields. Intact walls reduce incoming strikes by 28% and a tower fires at one attacker each round. The gate must fall before the defending ruler fights for the keep.

### Knight legacies

In **Knights → Legacy**, choose Vanguard or Warden at level 3, a discipline at 7 and its oath at 12. The commander in the first slot can use Forced march or Field hospital once per realm each week. Pair bonuses apply while the two knights fight together, starting with +2% health after three shared victories and +2% attack after seven. Four roles and four knights of one faction each grant their own opening buff when anyone has a calling.

A dragon, castle town and equipment dungeon each yield a different legendary artifact on the first win. Equip a single artifact per knight and move it freely. Progress belongs to this campaign and applies to the opposing ruler as well.

### World events and independent orders

From week two, the Chronicle records a new omen each week and the location of a roaming sovereign. Defeat it to claim the Solar seal. A new hunt starts seven days later. The sovereign can raid estates for gold. Militia forts keep it out.

The Candle Court and Iron Choir award weekly patronage according to gem towers and iron mines. Each campaign offers one commission. Pledge supplies or victories, then take gold or a lasting alliance. Follow the marked chart to recover the Moonshard. The rival can take a commission, earn patronage and hunt the same sovereign.

### World seeds and the Underkeep

Leave the seed blank for the original map. To play the same generated layout elsewhere, copy the seed from the Chronicle and enter it for the same campaign. Terrain, roads, resource sites, chest positions and the Underkeep layout repeat. Combat rolls, chest contents and omens remain random.

Descend from the capital or a marked iron mine you hold. Each passage costs 35 movement. The Underkeep remembers explored chambers, cleared sentries and gathered treasure. Return to your entrance freely or emerge at a mine, where any surface army or guards must still be defeated.

### Diplomacy and rival kingdoms

Choose between two and eight rulers when raising a banner. The two-ruler setting keeps the original story duel. Three or more adds a Diplomacy panel, independent capitals, and AI houses that collect income, train, equip their parties, contest territory, and make treaties. They march between neighboring sites every other day after day three. They need a cleared bridge to cross the river. They fight over estates and secondary capitals, while the two story rulers compete for the final siege.

A seven-day truce costs 150 gold. War resumes when the truce expires. Ally with a neutral house for 350 gold to open roads, share scouting, earn 35 gold a day and receive nearby combat support. The story rival accepts truces only and can buy peace from another house after repeated losses. Defeating another house at its capital releases its remaining estates. The original chapter objective and final siege still determine the campaign winner.

The story rival can move a supporting company ahead of an assault. Outmatched commanders can retreat along friendly routes when a stronger army is in sight. Scouts report visible maneuvers for two days. In games with extra kingdoms, a neighbor facing a common enemy may offer a free alliance, and a losing house may request a truce. Accept or decline in Diplomacy within three days.

### Life on the map

The season changes each week. Daily weather follows your realm, map seed and weekly omen. Pause the visual effects with the season button. Active holdings show workers and hearths. A prosperous estate gains cottages at 60 and 80 prosperity. Workers stop during unrest. Look for ramparts around fortified positions and scaffolding at a capital under construction.

### Formation and battle orders

Select a destination, then open **Formation** beside Choose party. Pick Shield wall, Spearhead or Flanks. Select a knight and a second tile to reposition them. Save the layout for that army or choose Auto by terrain. The four positions follow party slots, so changing a knight keeps the replacement in the same position.

Front knights deal 6% more strike damage. A living front knight reduces strike damage to the ally directly behind them by 20%. Gold tiles grant both armies either 12% more strike damage on high ground and forest edges or 15% strike protection in caverns, on bridges and at battlements. In the portraits, F and R mean front and rear. Columns run from 1 to 3.

Select the objective strip to inspect the field. With Auto off, you can move the acting knight once per round, including a swap with a living, unfrozen ally. You still get to attack. Hold the marked tile with an unfrozen knight at the end of round two or defeat the marked enemy by then, depending on terrain. Success grants two turns of Attack up. A quick victory resolves the objective early, including in the first wave of a dungeon.

### Campaign objectives

| Realm | Objective | Rival |
| --- | --- | --- |
| The King’s Road | Capture two villages | Darius |
| Blackwood | Clear three ruins | Dread King |
| The Frozen Pass | Claim two gem towers | Ice Queen |
| The Emerald Court | Clear three shrines | King Aurelion |
| Karth Deep | Claim three iron mines | King Durgrim |
| The Cinder Throne | Defeat dragons at two lairs | King Mardok |

Each objective counts distinct sites. A victory unlocks Veteran and a starting reserve for that realm. Restarting replaces only that realm's current run. Your best times, victories, honours and gallery discoveries survive restarts.

## The three castles

Each new faction adds ten recruits, including two Legendaries. Two Legendary defenders and a Mythical king in each realm are exclusive to enemy parties. The Rune Warden and Bog Skulker also fight for their castles.

| Chapter | Castle | King |
| --- | --- | --- |
| IV · The Emerald Court | Lethwyn Palace | Aurelion |
| V · Karth Deep | Durgrim’s Keep | Durgrim |
| VI · The Cinder Throne | Basalt Citadel | Mardok |

Older saves keep the difficulties unlocked at Winter Throne. The additional stages start at 4–1 in each difficulty. Each new chapter has five stages.

## Progression

| Activity | Rewards |
| --- | --- |
| Campaign | Gold for enhancements and XP for the four deployed knights. Clear all 30 stages on Normal to unlock Hard, then Hard to unlock Nightmare. Each difficulty keeps its own progress. First clears grant 100 XP at enemy level 1 and another 25 XP for each 15 levels after that. Replays grant less XP. |
| Tower | Normal pays 100 gems for a new floor and 500 at each tenth-floor boss, for 14,000 total. Replays pay 10 and 20. Clear floor 100 to unlock a separate 100-floor Hard climb against six enemies. Hard pays 150 and 500 on first clear, then 15 and 30 on a replay. |
| Dragon | One random gear drop and ore per victory, including replays. Every three hunts cover all six original sets. Normal begins with 1–2 stars and ends with 3–5 stars. Clear Hunt 15 for 15 Hard hunts against Black Ashwing and a chance at 6 stars. Select Drop rates to inspect the two independent rolls. |
| Dungeons | Each of three halls has ten depths and four exclusive drop sets. The Ancient Forge also pays extra ore. |
| Eternal Expedition | Complete all twelve crossings to take home 500 gems, 2,500 gold, 45 ore and a six-star Legendary item. |
| Summon | Spend 100 gems per draw. New campaigns start with 1,200 gems. New recruits start at a level based on campaign progress. Duplicates grant 100 to 600 shared XP by rarity. |

Each deployed knight also earns 10% of the Campaign XP for the same enemy level and clear type in Tower, Dragon, dungeons and expeditions. Expedition encounters use first-clear XP. For example, a level 1 first clear gives 10 XP and a replay gives 3.5 XP. Fractional XP carries over between fights.

Select an owned knight and choose Train. Each level takes 100 XP. Level up spends only what remains for the next level. Max buys as many full levels as possible up to level 30. Above enemy level 30, enhanced equipment and matching sets matter more.

## Builds and expeditions

- In **Choose party**, select a knight and use **Make leader**. Guardians grant the party 10% defense, Reavers 7% attack, Rangers 6 critical chance and Clerics 15 resistance. Each additional member of the same faction adds a bonus to that faction’s members. Humans gain 2.5% HP, elves 2% speed, dwarves 5% defense and goblins 2.5% attack. The party totals include these bonuses.
- **Knights → Mastery** gives one point at recruitment and another every six levels. Learn nodes in order within any of three paths. Reset for free. Read the passive in **Skills** or open **Effects** during combat.
- **Knights → Forge** shows every set, its bonus, sources, possible main stats and eligible wielders. Pick a piece and quality to craft it. The cheapest recipe costs 12 ore and 200 gold. Rework an item to reroll one substat without losing its magnitude. Dismantle spare items for ore. **Loadouts** saves three arrangements per knight. Remove a piece from any other wearer before restoring. Clear unused loadouts to release protected pieces for sale or dismantling.
- **Knights → Gear** filters equipment by slot, set or compatibility. Sword bearers equip swords, Reavers use axes, Rangers use bows, Clerics use Cleric staffs and Osric uses a shield. Mage staffs are exclusive to enemy Mages and excluded from loot. Older equipped weapons take their wearer’s type. Older spares take a permanent type on first equip, including through a loadout.
- Your knight keeps their own weapon type and silhouette in 3D. Set colors, enamel, stones and metal trim reflect equipped pieces in Knights, Gallery and battle. These fittings do not change the original paintings.
- **Dungeons** links to Dragon’s Lair and three new halls. Open the wave preview to see both lines of four defenders and the boss formation. Health, effects and cooldowns carry over. Only clearing all three waves gives rewards. Watch the warning above the battlefield. Ashwing punishes accumulated Burn. Resist the Ice Queen’s Freeze, cleanse before the Lich Emperor collects his tithe and use direct hits to vent the Magma Titan’s furnace. Each changes tactics at half health.
- In **Expedition**, choose a team before departure. The four travelers stay together even if you later change your campaign party. Pick connected stops and face a different guardian every third crossing. Surviving knights carry their remaining health percentage forward. Defeat or abandonment ends the run. Crowns and blessings expire, while earned XP stays. Use the merchant or shrine to revive a fallen knight. Leaving the page between encounters keeps the route, party, blessing offers and remaining Phoenix Feather charges.

## Play

- Choose four knights on the campaign screen. Select a party portrait to compare each reserve with the selected knight. Green and red numbers show gains and losses with current gear. Party totals compare the draft with the saved lineup. Undo rewinds one swap, Cancel discards all swaps and Save party keeps them. Finn and Osric are available from the start. Shields mark Guardians, bows mark Rangers, axes mark Reavers and crosses mark Clerics.
- Turn Auto off before a battle or during play to take command on the next ally turn. Choose a skill, then tap a unit directly on the battlefield to attack or heal immediately. You can also tap the overhead HP bar or portrait. Drag to pan while zoomed in. Single attacks must respect Taunt. Group moves select all eligible targets. Switching Auto on hands decisions back to the game. Your browser remembers the setting. Auto starts on by default.
- Each fighter has an unlimited basic attack and two cooldown skills. Legendary and Mythical fighters have three cooldown skills. Check the Skills tab in Knights or the Gallery for targeting, effects and cooldowns. Using a three-turn skill on turn 1 makes it available again on turn 4.
- Pause or select 1×, 2× or 4× speed. Your browser remembers the speed across fights and saves. The report compares damage dealt, damage taken and healing using actual HP lost or restored.
- Choose Overhead or Diagonal. Each campaign chapter has its own arena. Tower uses the castle courtyard and Dragon uses a volcanic cavern. Zoom with the buttons or mouse wheel, then drag to pan. Zoom all the way out to recenter. Blood on the stones scales with the fraction of health lost and has no gameplay effect.
- In Tower of Oaths, scroll up to inspect higher floors and their defenders, or jump ten floors at a time. Ordinary floors mix rival knights with enemies. Every tenth floor pits you against a Mythical Mage and two poison Wyverns. Hard adds three escorts. Current floor returns you to the next challenge.
- Choose Effects during battle for exact HP, Accuracy, Resistance and active status details. Each green bar section represents up to 250 HP. Enemy bars have red outlines. See the [combat guide](docs/combat.md) for debuffs, Poison, Burn, counters and healing.
- Battle voices play at 1× speed. Try both lines and the signature motion with Battle cry in the Gallery's 3D view. Select a skill icon under Skills to audition that particular move.
- On the Dragon screen, switch between the gallery illustration and a live 3D preview. Drag to turn Ashwing or double-click to zoom. Scorching gale flies over the party and can reduce Defense. Ashwing can apply one Burn stack with a strike and two per target with Furnace breath. At the start of each affected knight’s turn, each stack deals 3% of maximum HP. One stack then expires. The damage counts toward Ashwing’s total.
- Open Gear from a Dragon victory to equip or enhance a drop. Each pair of matching items activates a set bonus. Stat bonuses stack. Special set effects activate once per wearer. Gear has six star tiers and six rarities. Legendary Royal steel adds 3% strike damage per piece. Mythical Everflame adds 5% damage and 5% life steal per piece and is available through crafting. Every fourth upgrade adds or improves a random substat. Enhancement caps at +16.
- **Summon → Free preview** plays Seraph’s arrival without spending gems. Her helmet rises intact as the wings open over the summoning circle. After a draw, replay the ceremony or select a result to inspect the knight and their passive. The rarest knight arrives last, with the original draw order preserved in the results.
- Epic or better is guaranteed within twenty summons, Legendary or better within eighty, and Mythical Flamus within 1,000. Each draw has a 0.01% base chance for Flamus. Drawing him resets all three counters. Older saves start the new counter at zero.
- Knights lists your owned heroes. Choose a knight on the left. Overview shows their skill, set bonuses and party controls. Choose any of the seven slots to filter the inventory and equip, enhance or transfer items. Gear stays with its wearer when changing the party.
- Gallery includes all 43 recruits and a separate Enemies filter for 25 opponents including Ashwing, the Tower wardens and the three dungeon sovereigns. Choose Elves, Dwarves or Goblins & hobgoblins to narrow either list. Enemy pages show where they first appear. Filter by rarity to read their stories, inspect their skills and switch between full-length artwork and a rotatable 3D model. Use the split view button beside 3D model to compare both at a larger size. Select Portrait for a close-up of the face and shoulders.
- Try Free preview in Summon to see Seraph’s helmet break apart and Seraph land without spending gems. You can skip or replay a reveal. Reduced motion skips the ceremony for actual draws.

## Development

- `npm run progress` lists completed milestones, active work and next steps from [the roadmap](ROADMAP.md). Update the checklist when planning work and add a commit link after verification.
- `npm run balance` simulates 300 battles per loadout at each campaign stage and dragon hunt, plus the first floor and each Tower boss. The starter party uses the enemy level up to the level cap unless marked Max level.
- `npm run kingdoms:balance` simulates 48 Normal campaigns with fixed random streams. Each campaign uses four trials with the original map and two rulers, plus four seeded trials with eight rulers. It reports wins, losses, games still going at day 90 and both castle tiers for finished games. The scripted player favors chapter objectives and does not model human decision making.
- `npm test` runs the game and save validation tests.
- `npm run build` type-checks and builds static files in `dist`.
- `npm run e2e` exercises the game in isolated Microsoft Edge profiles using Playwright.
- [Game data and rules](src/game.ts) and [skill definitions](src/abilities.ts) feed the [battle simulator](src/combat.ts), which produces frames for the UI. The [3D battlefield](src/arena/battlefield.ts) and portrait mode share the same simulation. Portraits work when WebGL is unavailable. The [Blender knights](art/knights.py) share articulated models across combat, gallery and summons. Three.js animates the joints at runtime and uses [simplified models](src/arena/knight.ts) if a model cannot be loaded. Equipped pieces affect stats and add set materials and ornaments to each knight’s model. Balance is provisional.
- The [art prompts](docs/art.md) document original generated backgrounds, portraits and loot. Assets and fonts are bundled locally.
- Open [the packed scene](art/Company.blend) in Blender 5.3 to inspect the models. The [Blender script](art/knights.py) builds the 16 knights and exports Seraph’s winged helm as a separate breakable [model](public/helm.glb). The Dread King is the rightmost figure. [Ashwing](art/Ashwing.blend) has a separate [generator](art/ashwing.py) and uses the gallery painting as a texture. See the [art notes](docs/art.md) to rebuild the meshes. No Blender installation is needed to play.
