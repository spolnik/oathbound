import { useState } from "react";
import { Realm } from "./Kingdoms";
import { MemorialTour, WonderTour } from "./WonderTour";
import { riverTrial, type TrialBuilder } from "./riverTrial";
import type { World } from "./world";

export default function WonderTrial({ leave }: { leave: () => void }) {
  const [game, play] = useState<{ w: World; builder: TrialBuilder }>();
  const [towns, visit] = useState(() =>
    ["#memorials", "#repairs"].includes(location.hash),
  );
  function switchTour(toTowns: boolean) {
    history.replaceState(
      null,
      "",
      location.pathname +
        location.search +
        (toTowns ? "#memorials" : "#wonders"),
    );
    visit(toTowns);
  }
  if (towns)
    return <MemorialTour leave={leave} back={() => switchTour(false)} />;
  if (!game)
    return (
      <WonderTour
        leave={leave}
        visitTowns={() => switchTour(true)}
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
