# Oathbound

A single-player, browser-based medieval knight collector. The first prototype includes a three-chapter campaign, four-on-four automatic battles, summons, and random loot.

## Run locally

Use Node.js 24 and npm. Run `npm ci` once, then `npm run dev` and open [Oathbound](http://localhost:5180/).

Keep using the same browser profile and address. The game stores your progress in IndexedDB and uses session storage to recover interrupted writes. Use one tab at a time. Open Settings to export or restore a JSON backup before changing devices, ports or browsers. Clearing site data removes local progress. There is no account, cloud sync or payment system.

## Play

- Choose four knights on the campaign screen. Select a party portrait to compare each reserve with the selected knight. Green and red numbers show gains and losses with current gear. Party totals compare the draft with the saved lineup. Undo rewinds one swap, Cancel discards all swaps and Save party keeps them. Finn and Osric are available from the start. Shields mark Guardians, bows mark Rangers, axes mark Reavers and crosses mark Clerics.
- Start a battle and watch individual and team damage accumulate. The battle report compares damage dealt, damage taken and healing, including when you skip the replay. Only actual HP lost or restored counts. Pause, accelerate or skip the replay. Your party earns experience and a piece of gear on victory. Replaying a cleared stage gives smaller shard and XP rewards.
- Open the armory from a victory to equip or enhance a drop. Each pair of matching items activates a set bonus. Gear has six star tiers and five rarities. Every fourth upgrade adds or improves a random substat. Enhancement caps at +16.
- Spend 100 shards per summon. Epic or better is guaranteed within ten summons and Legendary within eighty. Duplicate knights become gold.
- Knights and Armory share a roster of owned knights. Choose a knight on the left. Overview shows their skill, set bonuses and party controls. Choose any of the six slots to filter the inventory and equip, enhance or transfer items. Gear stays with its wearer when changing the party.
- Gallery includes all 12 recruits and a separate Enemies filter with four campaign opponents. Enemy pages show where they first appear. Filter by rarity to read their stories, inspect their skills and switch between full-length artwork and a rotatable 3D model. Use the split view button beside 3D model to compare both at a larger size. Select Portrait for a close-up of the face and shoulders.
- Try Free preview in Summon to see Seraph’s helmet break apart and Seraph land without spending shards. You can skip or replay a reveal. Reduced motion skips the ceremony for actual draws.

## Development

- `npm run progress` lists completed milestones, active work and next steps from [the roadmap](ROADMAP.md). Update the checklist when planning work and add a commit link after verification.
- `npm test` runs the game and save validation tests.
- `npm run build` type-checks and builds static files in `dist`.
- `npm run e2e` exercises the game in isolated Microsoft Edge profiles using Playwright.
- [Game data and rules](src/game.ts) feed the [battle simulator](src/combat.ts), which produces frames for the UI. The [3D battlefield](src/arena/battlefield.ts) and portrait mode share the same simulation. Portraits work when WebGL is unavailable. The [Blender knights](art/knights.py) share articulated models across combat, gallery and summons. Three.js animates the joints at runtime and uses [simplified models](src/arena/knight.ts) if a model cannot be loaded. Each has a fixed appearance. Equipment affects stats. Balance is provisional.
- The [art prompts](docs/art.md) document original generated backgrounds, portraits and loot. Assets and fonts are bundled locally.
- Open [the packed scene](art/Company.blend) in Blender 5.3 to inspect the models. The [Blender script](art/knights.py) builds all 16 combatants and exports Seraph’s winged helm as a separate breakable [model](public/helm.glb). See the [art notes](docs/art.md) to rebuild the meshes. No Blender installation is needed to play.
