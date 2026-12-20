# Blackwood · The buried bell

Choose **Kingdoms → II · Blackwood → Customize → Grand** on a new campaign. Open **Bell council** on the map. Selecting a location in the council centers the map and opens the destination. Classic and existing campaigns without a bell keep their original rules.

Every fifth dawn the Dread King raises the fallen at an abandoned ruin, camp or shrine. Look in the council for his next target. Leave a company there to delay the rising, defeat the shielded guard, or banish every rising in that parish by lighting its sanctuary. The risen supply the king’s march through that parish.

## Break the curse

Clear one ruin in each parish to learn the three verses. The council marks one guaranteed ruin per parish. After clearing a sanctuary, choose its flame while your company is there.

- **Dawn** feeds all your companies in the parish and removes the cost of foraging.
- **Borrowed fire** gives Attack up and Crit up for the first two turns of three road battles. Each borrowed flame gives the king one more turn of Attack up and Speed up in every final battle. Remote hunts spend no charges.

Bring the verses to the cleared bell tower after lighting all three sanctuaries. Fight the king’s echo there to win without besieging Briar Hold. The echo is level 18 on Normal and level 23 on Veteran.

## Storm Briar Hold

Capture a village and choose **Escort families**. Ride to Briarwatch or a lit sanctuary. A company can escort one village at a time. Defeat sends the families back to their village. A safe arrival earns 100 gems.

The first two villages each send an archer to your capital. After two rescues, choose Edric or Seraph from the council. Edric strengthens both battles of the siege. Seraph protects you during either finale. A ruler who owns both receives 800 training XP instead.

The siege requires two evacuations, three ruins, five estates and 12 victories on Normal or 16 on Veteran. The survivors grant Defense up and Regeneration in both fights and restore 12% of maximum health per rescued village at the breach, up to 48%.

## Playtest record

Run `node scripts/blackwood-balance.mjs 8` from the development clone. Each trial starts a fresh war. The script plays both strategies on both difficulties on the authored map and Bramble1 through Bramble7.

| Difficulty | Goal | Victories | Median last day | Days with no move |
| --- | --- | ---: | ---: | ---: |
| Normal | Bell | 6/8 | 33 | 0 |
| Normal | Siege | 4/8 | 41 | 0 |
| Veteran | Bell | 5/8 | 38 | 0 |
| Veteran | Siege | 3/8 | 37.5 | 0 |

All 32 wars resolved in 22–82 days. The combined Normal median was 35.5 days, short of the 50–70 day target. Investigate how the king contests the middle crossing and why one Veteran siege took 13 attempts before adjusting defender strength. These are scripted results. The browser checks use a prepared army for each ending and separate checks for escorts, the oath and loading saved progress.

## Artwork

Generated with the built-in image generation tool and encoded as WebP with Sharp. [Council and story panorama](../public/atlas/blackwood-bell.webp)

<details><summary>Panorama prompt</summary>

```text
Original fantasy strategy game environment art for Oathbound, a SQUARE full-bleed atlas composed of FOUR exquisite cinematic horizontal panorama illustrations, stacked in four equal strips one above the other. Each band precisely 25% of image height, exact boundaries at 25%,50%,75%, no whitespace, no borders, no labels, absolutely no text or designs overlaying. EACH band a complete landscape in extreme 4:1 panorama aspect ratio. Dark northern European medieval realism, traditional oil painting with realistic detailed materials, strong value contrast, deep blacks with gorgeous light beams. Same misty ancient woodland throughout. Place focal features centered horizontally and vertically WITHIN each band. Top strip: monumental huge aged bronze bell encrusted in verdigris and root tendrils, hanging in the open arch of a ruined gothic chapel, behind it teal spectral ghostly knights with spears and lanterns streaming through a pine forest. SECOND strip: refugees carrying many little amber lanterns on a curving woodland path to torchlit timber village, church tower, steep roofs, stakes, wattle fences against the chilly blue-green evening. THIRD strip: a high fantasy shrine of white stone with a roaring golden brazier in front of three gothic windows in the middle of the forest, white moths, sunlight falling into deep shadows, bright golden rays fanning out through green trees. BOTTOM fourth strip: black thorny castle rising from rocky gorge with many red lit lancet gothic windows towering over a spectacular medieval siege, fire arrows crossing a smoky ruby crimson dusk sky, tiny defiant spearmen and golden banners in foreground. Painterly, intricate and sophisticated atmospheric key art, rich saturated jewel colors and smoky volume. Four different wide strips of EXACTLY EQUAL HEIGHT.
```

</details>

[Blackwood map architecture](../public/atlas/blackwood-landmarks.webp) uses the saved bell and sanctuary IDs. The remaining ruins, two castles, fortified towns, camps and farms have distinct silhouettes. A missing sheet falls back to the original buildings. The lights follow the map motion setting. To inspect them, open the [development map viewer](http://localhost:5181/scripts/atlas-review.html), choose Briarwatch and use the landmark selector.

<details><summary>Architecture prompt</summary>

```text
Create one SQUARE transparent PNG sprite atlas for a premium original dark medieval fantasy strategy RPG set in haunted Blackwood. Exactly NINE individual isometric architecture miniatures, arranged in a precise 3 by 3 grid of equal invisible square cells. No words, no decoration between cells, no borders, transparent background. Each completely separate object must be centered at the center of its own tile with ample breathing space, contained in the inner 84% of its cell. Do not cut off any object. Camera looks down 30 degrees from above, showing rooftops and entrances facing the viewer and slightly to the left. Luxurious painterly realism like hand painted historical wargaming dioramas, crisply defined readable silhouettes at tiny game size, warm light from top left, deep shadows, bronze and moss over dark weathered stone, old timber, iron, autumn ivy, dark green pines. Cutout sprites with compact irregular bases, no floor platforms or big terrain islands. Each row equally sized.
TOP LEFT: an enormous verdigris bronze funeral bell suspended in a tall broken Gothic bell tower, framed by bare twisting roots with spectral teal light beneath the bell. TOP MIDDLE: a sacred white stone open air chapel shrine, three lancet windows and a golden chalice on a tall pedestal. TOP RIGHT: ruined low overgrown grey abbey arch and fallen column with a spectral turquoise stone engraved with a spiral in its center.
MIDDLE LEFT: tall grotesque medieval black fortress of the undead king, spiked black slate spires of many heights, narrow blood red glowing windows and tall portcullis. MIDDLE CENTER: bright friendly human forest castle with blue pennants, steep blue green shingle roofs, a prominent large keep, timber outbuildings, protective circular stone wall and a welcoming arched gate. MIDDLE RIGHT: a small but imposing gothic necromancer's fortified watchtower with a red banner, palisade and dark crenelated stone wall.
BOTTOM LEFT: group of ramshackle timber houses in a forest village with steep brown roofs, lit windows, amber lanterns. BOTTOM MIDDLE: threatening camp of dark crimson tents around a bright campfire with crooked spears and sharp defensive stakes. BOTTOM RIGHT: prosperous medieval farming hamlet with a windmill, thatched cottages and hay cart.
Produce all nine sprites as one 3x3 sheet with alpha and totally clear gaps, aligned in exact thirds with even spacing.
```

</details>
