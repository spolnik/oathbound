import { heirloomFor, type HeirloomModel } from "../kingdom/heirlooms";
import type { Group } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import type { Gear, TreasureKey } from "../game";

import { styles, type ArmorStyle } from "../armor";

import type { Casting } from "../gems";
type ModelKey = Casting | TreasureKey | ArmorStyle | HeirloomModel;
const templates = new Map<ModelKey, Group>();
const pending = new Map<ModelKey, Promise<void>>();
export const wearable = (key: ModelKey) => templates.get(key);

// Share one download across teams, including knights wearing a pair of rings.
// A failed fitting must never take down the character or poison later retries.
export function prepareWearables(items: Gear[]) {
  const keys = new Set<ModelKey>();
  for (const g of items) {
    if (g.treasure) keys.add(heirloomFor(g) ?? g.treasure);
    else if (g.jewel) keys.add(g.jewel);
    else if (g.slot < 3 && styles[g.set]) keys.add(styles[g.set]);
  }
  return Promise.all(
    [...keys].map((key) => {
      if (templates.has(key)) return;
      if (!pending.has(key))
        pending.set(
          key,
          new GLTFLoader()
            .loadAsync("/hoard/" + key + ".glb")
            .then(({ scene }) => {
              templates.set(key, scene);
            })
            .catch(() => {})
            .finally(() => pending.delete(key)),
        );
      return pending.get(key);
    }),
  );
}
