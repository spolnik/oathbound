import { useState } from "react";
import { Realm } from "./Kingdoms";
import { WonderTour } from "./WonderTour";
import { riverTrial, type TrialBuilder } from "./riverTrial";
import type { World } from "./world";

export default function WonderTrial({ leave }: { leave: () => void }) {
  const [game, play] = useState<{ w: World; builder: TrialBuilder }>();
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
