import type { World } from "./world";
import type { Side } from "./realms";

// Classic Grand games can still complete their chapter on the original terms.
export const dominionNeed = (w: World, s: Side = 0) =>
  w.renown && w.renown[s].opened.length < 5
    ? "Open the Royal Dominion"
    : undefined;
