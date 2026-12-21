# Grand Kingdoms

Three phases for the local single-player game. A fresh campaign should take one decision to start and 20–40 hours to finish. Time with players, including the time spent managing equipment and fighting, is the measure for that last goal. Simulation days alone cannot prove it.

## 27 · One campaign

Start in Ironhold. Bring the combined rules to all six maps. Keep existing campaign formats playable and retain archived saves. Grand and Epic maps should support reputation borders, the Tower, Arena, five adventures, Underkeep, dragon and equipment hunts, plus their own political endings. Use multiple economically independent courts, neutral factions, alliances and betrayal. Mix geography, secret places and legendary encounters by seed. Give the campaign selection screen a direct start and difficulty and size controls. Verify routes for both crowns and make sure no early ending skips a required gate.

## 28 · A living war

Undead invasions, wandering dragons, civil wars, legendary tournaments, ruin races and harsh winters should produce decisions with deadlines. Make their locations, stakes and outcomes visible on the map. Give the opponent choices and let the player intervene. Remember encounters between individual commanders, defeats and stolen equipment. A returning commander should have a name, a motive, a different plan and earned gear.

## 29 · Builds worth pursuing

Give every knight multiple specializations, socketable skill changes and a way to try another build. Preview the odds and consequences before corruption. Allow players to pursue particular rare drops from named bosses. Awaken every illustrated heirloom through play, with a special battle rule, evolved geometry, runes and particles. The first six should cover summoned allies on execution, fiery resurrection, a split third arrow, freezing on shielded melee hits, bees on reflection and spreading poison on a kill.

## Release checks

Exercise each feature through the playable interface, archive and resume during events, simulate rival progress on both map sizes and verify old game modes. Check animation, inventory and effects on equipped characters in and out of battle. Keep combat logic independent of rendering. Review on 5181 before updating the play checkout on 5180.

## How to play

**Begin the King’s Road** starts Grand on Normal when there is no active save. **Kingdoms** lets you select a realm, size and difficulty. Grand puts four courts on 135 sites. Epic has six courts, 247 sites and an optional victory by frontier keeps. Both principal crowns must open the Royal Dominion before claiming victory. Find the six hidden challenges in Reputation. Each has one weapon, awarded to the first victor.

Grand Kingdoms dispatches start on day four and repeat every twelve days. Each gives six days to decide. You may send the selected company for 125 MP without moving it or paying a dungeon charge. The opponent weighs your decision, the risk of combat and its treasury on its own turn. An event changes the gold income at its site until another event replaces it. That change follows ownership. Opening battle effects expire on the next dispatch. The War chronicle records both crowns’ decisions and field duels. Match the same two commanders again anywhere for a rematch. A captain whose spoils are still in enemy hands gains Speed and Accuracy. Changing captains avoids the rematch.

## Builds and heirlooms

Open **Knights → Mastery**. Choose stronger basic attacks or stronger cooldown skills. At level 8 pick one of two role-specific upgrades for that path. Changing paths and removing gems are free. Every knight can socket one cooldown skill, then a second at level 12. The company shares a Garnet, Moonstone and Jade.

| Gear hunt boss | Gem | Effect |
| --- | --- | --- |
| Ashwing | Dragonfire | Burn or improve Attack when healing |
| Ice Queen | Frost star | Freeze the first target once per round or cleanse when healing |
| Lich Emperor | Black lotus | Poison or grant Regeneration when healing |
| Magma Titan | Sun core | Reach all targets or boost a group skill |

Each boss has an 18% chance to drop its gem on victory. Five misses guarantee the next win against that boss. The counter resets on a drop. Corruption costs 8 ore and is permanent. The gem gains 35% power (45% chance), loses 20% power (35% chance) or shatters (20% chance).

Win five battles with an heirloom equipped on a participating knight to awaken it. **Forge → Heirlooms → Preview awakening** shows the evolved item and its power without unlocking it. In the [local battle replay](http://localhost:5180/scripts/courtyard.html?awakened), select **Glass bees**, **Phoenix Oath** or **Five arrows** and drag the timeline to inspect the action. The replay uses its own equipment and leaves campaign saves untouched.

## Extended campaign check

Run `npx vitest run scripts/grand-war.test.ts` separately from the fast suite to play 24 seeded wars against an idle crown. This catches blocked objectives without treating AI days as an estimate of human time.
