# Karth Deep · The knocking shift

Choose **Kingdoms → V · Karth Deep → Customize → Grand** to begin. This chapter connects 135 surface sites to a second map of 21 underground stops. Classic campaigns and existing wars keep their original Underkeep. The starting signal comes from a worker Durgrim left off the prisoner rolls. Listen for the First Smith when you claim a mine or take your first switch.

## Play the rails

Open **Deep rails** in the campaign orders to inspect the network, direct supplies, check the enemy timetable and locate entrances. Descend at Copperhall or any of the five mine lifts you own. Select a destination to preview the route. The gold track shows which stops the company will cross. The first undefeated garrison blocks travel beyond its station.

- A new stop costs 40 MP. Revisiting a secured stop costs 15 MP. New ore chutes yield 8 ore. A vault pays 280 gold once.
- Return to your entrance for free to end the expedition and resume the surface turn. Alternatively, emerge through another lift. Its defenders must be beaten before you can claim the mine. A second company cannot occupy the same exit.
- Every third dawn sends an ore cart east, alternating among three lines. Divert it at a captured switch or receive it at an eastern lift you own. Each capture grants 8 ore plus four units of progress on the project you selected. A cart that passed the switch can still be caught at the lift.
- Every sixth day starting on day three, a train of royal guards goes west. You have four days to reinforce the targeted switch. A barricade costs 6 ore and absorbs one train. An undefended switch falls and has to be recaptured. Unopposed guards reaching the surface give Durgrim Defense up for two turns in field battles and sieges for four days.
- Free two halls to recruit Ormund or Brynja. If both already serve, the guilds grant 800 training XP. One reward per campaign.

## Race the king

Every new surface mine contributes three broken chains and three bronze. Recapturing the same mine gives no extra progress. Select a project under **Route diverted ore** to assign the next cart. Once a project finishes, deliveries switch to the other one.

**Strike.** Each freed guild hall breaks one chain per day. Break all 190 and meet three demands. The Miners require three claimed mines, the Engineers need three intercepted carts and the Smelters need an eastern lift in your hands. Call the strike, keep those demands met and hold at least two switches for three dawns. A lost switch or lift can break the strike. You can regroup and call it again. Winning earns *Voice of the forge*.

**Breach.** Each captured forge casts one bronze per day. Take the Siege Foundry, collect 192 bronze and spend 30 ore to cast the cannon. Claim three mines, hold five estates and win 20 battles (24 on Veteran). Break the gate and beat the returning army at Durgrim’s Keep to earn *Mountainbreaker*.

**Royal siege.** Durgrim works toward 92 siege points, gaining one per dawn plus three for every ore delivery. He needs three claimed mines, five estates and 25 victories (29 on Veteran). He prioritizes retaking eastern lifts, especially during a strike.

**Siege combat.** Your cannon adds 90 gate damage. Each attacker gains Attack up for two turns. Holding two forges grants Speed up and all three grant Crit up as well. Forge medics restore 25% of maximum HP between the gate and the last stand. A failed assault cracks the defending keep. Its defenders begin the next siege with 15 percentage points less HP per failed assault, with a floor of 55%. Each capital keeps its own damage. Field fights are unaffected.

## Balance record

The test starts each war with the standard company and economy. The script governs towns, hires recruits, replays accessible hunts, uses army movement and resolves the actual combat simulation. It knows the public lift and station locations. It does not get extra equipment, resources, levels or movement. Its two strategies direct diverted cargo to different projects. It rests injured companies and avoids known bad field matchups. Neither strategy changes its intended ending on the last day.

Run from the repository root in PowerShell.

```powershell
node scripts/karth-balance.mjs 12 | Set-Content -Encoding utf8 .cache/karth.jsonl
node scripts/karth-report.mjs .cache/karth.jsonl
```

The report checks that each map is present exactly once per strategy and difficulty. It distinguishes victories, defeats and unresolved wars after 100 turns. The 12 maps are the authored realm and Seam1 through Seam11. Medians use completed wars including defeats. Contact is the first field battle.

| Difficulty | Goal | Wins | Losses | Unresolved | Median day | Range | First contact | Worst field losses |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Normal | Strike | 11 | 1 | 0 | 51.5 | 45–86 | 25 | 18 |
| Normal | Breach | 12 | 0 | 0 | 51.5 | 47–78 | 24 | 16 |
| Veteran | Strike | 7 | 5 | 0 | 63 | 51–76 | 37 | 34 |
| Veteran | Breach | 8 | 4 | 0 | 62 | 48–98 | 36 | 24 |

All 48 rulers on the player side recruited an Epic or higher by day 10 and reached keep tier III before the end. A new Legendary or higher joined by day 30 in 24/24 Normal wars and 16/24 Veteran wars. The script records recruits appearing in the player’s four combat slots, days with multiple companies changing position, days spent riding without starting a fight, and idle days. The counts exclude battles simulated inside economic management.

The initial eight Normal strikes finished on days 23–32. Linking progress to the freed workforce, forge output and intercepted carts changed the pace. The final eight-map comparison resolved the Veteran siege on Seam3 on day 98, after the earlier version had timed out. The expanded sample had no wins before day 35.

**Remaining playtest questions.** Normal may be too predictable for experienced players. Check whether people discover the controls for switching projects and intercepting deliveries in time. Inspect Seam3 on Veteran for repeated field losses and Seam10 on Normal for prolonged fights over the eastern lifts. Scripted wins cannot estimate unassisted player win rates.

## Verification

- `npx vitest run tests/karth.test.ts` checks 1,000 seeded lift layouts, connectivity, movement, garrisons, snapshots, interception, guard trains, guild support, siege damage and classic compatibility.
- `npx playwright test e2e/kingdom.spec.ts -g "Karth Deep"` starts new games at 390 and 1366 pixels, includes a reduced-motion viewport, and checks reloads, combat, recruitment, supply orders, a turn report and both endings. Late-game browser fixtures use prepared saves and a strong siege army. Phone checks use a simulated viewport.
- Review the capitals, mines, workshops, lifts and camps on the running development server under `/scripts/atlas-review.html`. The review world is disposable.

## Art and prompts

The built-in image generator produced all three original illustrations. WebP conversion preserves the transparency of the building sheet. The assets ship with the game and require no network connection while playing.

### [Cavern backdrop](../public/atlas/karth-deep.webp)

```text
A lavish, realistic fantasy illustration in landscape 2:1 ultra-wide composition for the playable underground map background of original strategy RPG Oathbound. The vast vaulted subterranean dwarf kingdom of Karth Deep seen from ABOVE, oblique cartographic high angle looking down into a sunken network of dark, rough hewn basalt shelves, carved stone platforms and chasms. Full-bleed richly detailed hand painted matte painting. Dim copper firelight and cool indigo ambient cave shadows, atmospheric depth, oxidised green copper, amber specks of fire. On FAR LEFT edge an enormous chain lift rising out of the mist, on FAR RIGHT edge the half-buried distant tiered fortress palace with braziers carved into a mountainside. Small background structures only. At the top edge immense hanging stalactites and tiny faraway cerulean mine lanterns and ore crystals. Along the BOTTOM edge rivulets and waterfalls of molten orange lava falling into an abyss of smoke under ancient ruined stone arches. High craftsmanship, tangible weight of stone, intricate dwarven Art Deco motifs and delicate forge sparks. Keep most of the middle of the image atmospheric low contrast, quiet, textured, dark and open, no dominant center landmark, for game pieces to show against. Consistent geographic scale with tiny details. No horizon, sky, flat graphics, game pieces, icons, UI, compass, labels, words, letters, logos, roads, rails, lines or grid. One continuous environment painting to the very edges.
```

### [Transparent architecture sheet](../public/atlas/karth-landmarks.webp)

```text
A transparent sprite sheet for original fantasy strategy RPG Oathbound. Nine isolated dwarven game buildings for Karth Deep. Square canvas divided into a strict regular 3x3 grid of equal square cells WITHOUT visible lines. One complete miniature building centered inside EACH square, approximately 78% of each cell width, entirely within its individual cell with clear transparent padding on all four sides. True transparent alpha. Similar high angle three quarter front view, same scale, realistic atmospheric painterly medieval fantasy isometric miniatures with intricate hand-crafted details, sharp cinematic highlights from top left. Heavy blocky dark granite, embossed copper and warm brass trim, angular geometric dwarf art, torch glow. Distinct architecture, read at thumbnail scale, short natural broken rock footings.
Exact layout in reading order:
Top left: Copperhall, broad monumental castle encircled by thick walls with many towers, proud teal copper roof caps, blue banners and two square gate towers.
Top middle: a tall dwarven mining lift, ornate headframe tower of black iron with visible giant golden pulley wheel, chains and a lit brass elevator cage.
Top right: Durgrim’s Keep, menacing red-bannered dark citadel with gigantic crowned stone dwarf face above an orange firelit gate, black battlements.
Middle left: Miners' Guild headquarters hewn into a peak of massive glowing cyan crystal shards, picks and mine doors.
Middle center: Engineers' Guild, copper-domed hall, green verdigris roof, two enormous interlocking brass gears.
Middle right: The Smelters' Guild, broad red hot furnace workshop with black chimneys and a gilt anvil at front.
Bottom left: a low rail junction switch station with railroad track, a red signal lamp and lever.
Bottom middle: Royal siege foundry, hulking monumental foundry fortress with an enormous forward pointing wrought iron cannon and molten metal spilling in fiery orange channels.
Bottom right: compact overloaded chunky iron minecart on four wheels, full of glinting gold ore and iron ingots.
Separation essential, do not overlap sprites. No cast background shadows, no people, no decals, no text, numbers, UI or frames, no visible grid or background.
```

### [Four story scenes](../public/atlas/karth-smith.webp)

```text
Square 2 by 2 contact sheet of FOUR square, utterly cinematic, full bleed edge-to-edge hand painted fantasy story illustrations for original strategy RPG Oathbound, no gutters, titles, borders, emblems or typography. Divide exactly at the vertical and horizontal centerlines. Entire canvas split in four equal squares. Each square is a separate dramatic landscape with one iconic readable subject in the central area for later widescreen cropping. A rugged underground dwarf kingdom, old copper Art Deco trim, blue-grey basalt, bronze mechanical colossus, firelight against atmospheric deep midnight blues, tactile naturalistic medieval fantasy realism, soft volumetric haze, immense dramatic scale; luminous oil brushwork with exceptional fine detail, dramatic light and shadow, layered painterly vistas.
TOP LEFT: three tiny miners with lit yellow lanterns by a dwarven lift staring into a pitch-black tunnel at a brick wall cracked by golden firelight. One holds his hammer to the wall to listen for a trapped survivor. Glowing dwarf city in the distance.
TOP RIGHT: revelation of the First Smith buried far beneath a gigantic dwarven city. A colossal open palm of weathered bronze with great articulated fingers emerges sideways through a gap in a shattered subterranean wall, offering a single large intricate brass key to a tiny dwarf miner with a lamp. Vast scale.
BOTTOM LEFT: Peace ending. The towering gentle ancient bronze giant First Smith stands in the rain at the mouth of a mountain cave, kind bearded face tilted skyward, open hands catching bright raindrops in shafts of morning light. Several tiny dwarves watch from afar. Mountains, green valley, vivid luminous aquamarine and gold. Bittersweet and sublime.
BOTTOM RIGHT: Siege ending. View across the barrel of a vast ornate black iron siege cannon as it fires a single immense plume of golden white muzzle fire across a dark chasm and breaks the gate of an immense tiered dwarf mountain fortress, orange fire and sparks. Fresh snow on crags above. Powerful widescreen compositions. No modern elements. No interface, no lettering. Four equal panels.
```
