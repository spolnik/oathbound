import { useState } from "react";
import { equip, makeTreasure, xpAtLevel } from "../game";
import { Realm } from "./Kingdoms";
import { newCampaign } from "./grandKingdoms";
import { decideOak } from "./rowan";
import { endDay } from "./world";
import { shareVictory } from "./legacy";

// A real, playable Ironhold map. Its commits live only in this component.
export function RowanTrial({
  leave,
  lantern,
}: {
  leave: () => void;
  lantern?: boolean;
}) {
  const [w, set] = useState(() => {
    const world = newCampaign(0, "grand", false, "Greenwax");
    world.day = 2;
    const lord = world.sides[0],
      s = lord.save;
    for (let n = 0; n < 3; n++) shareVictory(lord, s.team);
    for (const id of s.team) s.xp[id] = xpAtLevel(s, 7);
    for (const [id, key] of [
      [0, "coalheart"],
      [1, "thornwake"],
      [3, "vesper"],
    ] as const) {
      const g = makeTreasure(key, 3, () => 0.5);
      s.gear.push(g);
      equip(s, g, id);
    }
    if (lantern) {
      decideOak(world, "writ");
      decideOak(world, "march");
      endDay(world);
    }
    return world;
  });
  return <Realm trial w={w} commit={set} back={leave} openDynasty={leave} />;
}
