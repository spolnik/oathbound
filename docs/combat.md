# Combat guide

## Reading a battle

Green bars use one section per 250 HP. The final section can be shorter. The larger marks are 1,000 HP apart. A red outline identifies an opponent. The gold glow follows the active unit.

Choose **Effects** in either view to pause and inspect both teams. The panel shows current and maximum HP, effective Accuracy and Resistance, and the strength and remaining duration of each effect. Closing the panel keeps a previously paused game paused. The portraits and overhead bars share the same battle state.

For manual play, disable Auto, select a skill and tap a unit, bar or portrait. A party blessing can target any living ally at full health. Healing skills without a buff need a wound or a removable debuff. Taunt redirects single attacks until the next round.

## Guard waves

Dragon hunts on both difficulties and the three equipment dungeons begin with two waves of four guards. The final wave uses the original boss formation, including the Lich Emperor’s two retainers. Expand the wave preview before departure to see who is defending each area. The terrain follows the party between areas. Portrait mode and reduced motion use a short transition.

A wave ends when all defenders have fallen. The next wave begins a new round. Party health, deaths, active effects, cooldowns and expended revivals persist, and taunts clear as on any round change. The 40-round limit applies to the whole route. Opponents outside the current wave cannot act, receive attacks or trigger abilities. Damage over time still credits the original caster. The report lists each opponent encountered, including repeat defenders as separate units, and a single victory pays the normal loot and XP.

## Resolution rules

- Every fighter has an unlimited basic attack plus two cooldowns. Legendary and Mythical fighters have three cooldowns. Each fighter's last skill is a unique signature. A cooldown of 3 used on turn 1 is ready on turn 4.
- Debuffs roll once per surviving target after damage. The chance is 90% plus attacker Accuracy minus defender Resistance, clamped to 20–100%. A roll covers all stacks and secondary effects of that hit. Buffs, healing and Taunt do not roll. Gear substats 6 and 7 add points to Accuracy and Resistance. Base values derive from level, rarity and role. Older saves require no migration.
- Stat effects replace their opposites. A new copy refreshes the duration. They count down at the end of the holder's own action. A fresh self-cast keeps its full duration. Speed reorders the remaining actions of the round.
- At turn start, Burn hits for 3% of max HP per stack and loses its oldest stack. Poison hits for 4% per stack for two turns. A sixth stack replaces the oldest. Regeneration then restores up to 8% max HP. Blight halves healing. Cleanse removes harmful effects before healing.
- Immortal keeps the holder at 1 HP or higher. Each surviving counterattacker retaliates once against a direct hit for 65% ATK. Counters and damage over time cannot trigger a counter. Report totals credit actual HP changes to their source, even if the source has fallen.
- Ashwing opens with Furnace breath. Scorching gale sends him over the party on his next turn. It hits one target for 90% ATK and can apply Defense down and a Burn stack. Reduced motion keeps him grounded.

See [status definitions](../src/status.ts), [signatures](../src/signatures.ts) and the [turn engine](../src/combat.ts). A battle slot identifies a particular fighter even when multiple units have the same roster ID.

## Voices and movement

Battle voices accompany cooldown skills at **1×**. A single channel prevents overlap. Going faster, pausing, leaving combat or hiding the page stops the current line. Impacts, music and ambience still play at higher speeds. The Gallery's **3D model → Battle cry** button previews the motion and alternates the two lines on demand. The game sound control applies to both modes.

The Blender rigs use a common locomotion and attack system. Each [motion entry](../src/arena/motion.ts) sets a stance, knee bend, twist, lean, stride, flourish and light color. Sample the base pose first and apply offsets once per frame. Keep the two hands of a long axe locked together. The Gallery and battlefield share the performance, with travel, fire and ground shadows added in battle.

### Rendering new lines offline

The game serves local MP3 files. Only the asset author needs Python or model weights. The dialogue and synthetic voice blends are in [art/voices.json](../art/voices.json). Each voice uses two speakers, the first speaker's share in percent, pace and pitch. The source is [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) using the [Kokoro ONNX v1.0 files](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0).

Use Python 3.12 with kokoro-onnx 0.6.1, numpy, scipy and imageio-ffmpeg. Put kokoro-v1.0.onnx and voices-v1.0.bin in the ignored .cache/speech directory. From the repository root run `python art/voices.py 16` to replace Ashwing's two lines or omit the IDs to rebuild all clips. Commit only the script, cast and generated files in public/voices. Verify character order, pronunciation, animation timing, both playback speeds above 1× and the muted state before shipping.

### Campaign narration

The chronicler sets each scene and reads the outcome of letters and alliances. When a named character speaks, the portrait and recording share one speaker ID. The sender reads a dynasty letter, the ruler delivers a coronation decree and the rival or witness delivers their own quote. The cast uses the same local voice blends as combat, with a calmer pace for dialogue. Players turn pages at their own pace. The narrator mute is separate from master sound and stored on the device as `oathbound.narration`. Pausing, skipping or closing releases the music. A failed download leaves the page readable with a retry button. Battle voices keep their 1× rule.

The [listening room](http://localhost:5181/scripts/chronicle.html) plays all six prologues without opening a campaign save. The game requests only the recordings for the current page. For the Blackwood coalition ending, the exact rescued villages appear in writing while the narrator says “the families you rescued” to cover seeded village names.

Use the same Kokoro weights and Python environment as above. Run `node scripts/story-lines.mjs` to collect the passages from the game, then `python art/narrator.py` to produce the missing files. The chronicler blends 78% bm_george with 22% bm_lewis at 94% speed, with a small downward pitch adjustment. To refresh one take after adjusting pronunciation, specify `--force` and its MP3 filename. Narration keeps its original text key. Character filenames include the speaker ID and spoken text. The export writes both `.cache/story-lines.json` and `.cache/story-cast.json`. Check the speaker and vocal blend in `art/voices.json` before recording. Use the same ID when adding an actor to a scene and its export. Previously recorded narration stays available for earlier clients. Check any obsolete files and run `node scripts/story-lines.mjs --check` before committing. Exercise the dialog with `npx playwright test e2e/narration.spec.ts`.

## Hard trials

Normal Tower and Dragon progress still live in tower and dragon. Each unlocks its own Hard difficulty at the last clear. The optional counters hardTower and hardDragon start at zero. The optional selections towerHard and dragonHard default to false. These fields are independent of Campaign difficulty. Previously collected gear keeps its rolls.

Hard Tower has 100 floors of six defenders. Every tenth floor adds a rival knight, a visiting fighter and a realm king to the Mage and Wyvern trio. Hard rewards 150 gems per first clear and 500 on boss floors. Repeat rewards are 15 and 30. The formation, HP bars, targeting, effects panel, damage totals and report use the full enemy side. The player's party still has four slots.

Both Dragon tracks award one item on victory. The same [loot table](../src/game.ts) drives the displayed odds and the draw. Each group of three hunts covers all six sets. Star and rarity rolls are independent. At Normal Hunt 15, the chance of Legendary gear is 1.6% and the chance of five stars is 3%. At Hard Hunt 15 the rates are 5.2% Legendary and 12% six stars. Black Ashwing is a Hard form of the existing dragon, with separate materials applied to his rig. His identity stays the same.

## Presentation

Each chapter uses its own seeded terrain and surroundings. [The arenas](../src/arena/lands.ts) include a fortified road camp, a woodland clearing, a frozen pass, an elven sanctuary, a mountain forge, the Cinder Throne and a cavern for both dragon forms. Tower retains the original stone courtyard.

Use a skill icon in Gallery to preview its motion and sound. [Motifs](../src/motifs.ts) list each fighter's cooldown skills in book order. A phrase drives the gesture, color, seal geometry, direction and release and impact sounds. The battlefield adds travel and targeting. The solo preview centers the effect on the model. The attack and contact sounds for basic moves follow weapon and armor types.

The [orchestral score](score.md) follows the scene independently of combat speed. The Broken Gate plays during combat. The Long Road resumes alongside the nature ambience at results. Voice playback remains limited to 1× in battle.

## Elemental Tower floors

Normal and Hard each grant 500 gems the first time you beat each Mage floor. Replays grant 20 gems on Normal and 30 on Hard. Floor 10 starts the rotation, which repeats every 40 floors. The four Mages and Vesperwing are enemy-only. Each Wyvern has its own cooldowns, HP, Poison stacks and damage credit.

| Floor | Mage | What to watch for |
| --- | --- | --- |
| 10, 50, 90 | Veyr · Fire | Pyre of dawn applies three Burns. Flashover triggers one immediate Burn tick on each burning survivor and removes one stack. Furnace heart restores up to 4% max HP at the start of each turn. |
| 20, 60, 100 | Nivara · Ice | Still tide freezes one knight. They lose their next action and cannot counter while frozen. Turn-start effects and duration timers still run. |
| 30, 70 | Orren · Earth | Bastion of roots heals allies and grants each a Shield worth 15% of their own max HP for two turns. It absorbs direct and ongoing damage. Toxic bloom stacks Poison alongside the Wyverns. |
| 40, 80 | Zephyra · Air | Tempest decree shocks the party. For one turn, each affected knight can only use their basic attack and cannot counter. |

Purple icons identify control effects. Both Freeze and Shock can be resisted or cleansed. Blue segments represent remaining Shield strength. The Effects panel shows the exact amount. Shield refreshes replace remaining protection. Absorbed damage does not count as HP loss in the battle report.

In the Gallery, **Elemental Mages** and **Monsters** open the Enemies list automatically. Choose **3D model → Battle stance** to see a fighter's combat posture, including their weapon alignment. Selecting a skill in the Skills tab plays it in the viewer.

## Party builds and reactions

A knight’s sheet includes permanent training, equipped stats, matching stat pairs and mastery. Deployment adds the first knight's role aura to the player party and a faction bonus for every other member of the same faction. Only then does an active expedition apply its temporary bonuses. Enemy copies use the same skills and passive with independent combat slots, cooldowns and trigger history. They cannot inherit the player's gear, aura, mastery or blessings.

The combat engine resolves skills and shields first, then interceptions, death effects, revivals, life steal, forced ticks, counters and follow-up arrows. Additional hits never queue another wave of arrows. Interception saves a target of direct damage once, while periodic damage can still finish them. Revives record actual healing. A newly revived knight may act if they have not used their turn yet. Red pursuit can grant a second action once per round and leaves cooldowns tied to the round.

### Equipment pairs

The first eight sets provide stacking stats. Vanguard, Marauder, Vitality, Windrider, Marksman and Executioner come from Ashwing. Oracle and Glacier add Accuracy and Resistance. Each remaining set grants a single combat effect when at least two pieces are equipped. Effects that inflict debuffs also check Accuracy against Resistance.

| Source | Special effects |
| --- | --- |
| Frozen Cathedral | Hoarfrost can Freeze with a critical hit. Purity cleanses every third round. Aegis opens the fight with a shield. |
| Necropolis | Bloodmoon heals the wearer on strikes. Revenant allows one revival per battle. Viper can inflict Poison. |
| Ancient Forge | Inferno can inflict Burn. Ravager increases damage at low health. Tempest opens with Haste. Siege increases damage against targets above half health. |

### Expedition

The save stores the generated map, chosen lanes, unspent crowns, party IDs, remaining HP fractions, blessings and any pending offer. Completing a fight settles only that crossing. A reload before choosing a blessing restores the same options. Phoenix Feather charges stay spent between encounters. Fallen knights begin the next fight at zero and cannot act or be targeted by ordinary healing. A lost run clears the temporary state. Finishing the last boss clears it and grants the completion prize in the same save update.
