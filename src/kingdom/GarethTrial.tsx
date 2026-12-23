import { useState } from "react";
import { xpAtLevel } from "../game";
import { newCampaign } from "./grandKingdoms";
import { Realm } from "./Kingdoms";

export function GarethTrial({ leave }: { leave: () => void }) {
  const [w, set] = useState(() => {
    const draft = newCampaign(2, "grand", false, "Waystone");
    draft.day = 2;
    const save = draft.sides[0].save;
    for (const id of save.team) save.xp[id] = xpAtLevel(save, 7);
    return draft;
  });
  return <Realm trial w={w} commit={set} back={leave} openDynasty={leave} />;
}
