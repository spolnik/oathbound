# Combat guide

## Reading a battle

Green bars use one section per 250 HP. The final section can be shorter. The larger marks are 1,000 HP apart. A red outline identifies an opponent. The gold glow follows the active unit.

Choose **Effects** in either view to pause and inspect both teams. The panel shows current and maximum HP, effective Accuracy and Resistance, and the strength and remaining duration of each effect. Closing the panel keeps a previously paused game paused. The portraits and overhead bars share the same battle state.

For manual play, disable Auto, select a skill and tap a unit, bar or portrait. A party blessing can target any living ally at full health. Healing skills without a buff need a wound or a removable debuff. Taunt redirects single attacks until the next round.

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
