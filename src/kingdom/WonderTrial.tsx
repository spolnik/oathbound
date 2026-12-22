import { useState } from "react";
import { Realm } from "./Kingdoms";
import { WonderTour } from "./WonderTour";
import { riverTrial } from "./riverTrial";
import type { World } from "./world";
import type { Side } from "./realms";

export default function WonderTrial({ leave }: { leave: () => void }) {
  const [game, play] = useState<{ w: World; builder: Side }>();
  if (!game)
    return (
      <WonderTour
        leave={leave}
        playWar={(house, builder) =>
          play({ w: riverTrial(house, builder), builder })
        }
      />
    );
  const { w, builder } = game;
  const back = () => play(undefined);
  return (
    <Realm
      river={builder}
      w={w}
      commit={(next) => play({ w: next, builder })}
      back={back}
      openDynasty={back}
    />
  );
}
