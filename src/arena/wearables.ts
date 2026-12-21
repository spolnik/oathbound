import type { Group } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import type { Gear, TreasureKey } from "../game";

const templates = new Map<TreasureKey, Group>();
const pending = new Map<TreasureKey, Promise<void>>();
export const wearable = (key: TreasureKey) => templates.get(key);

// Share one download across teams, including knights wearing a pair of rings.
// A failed fitting must never take down the character or poison later retries.
export function prepareWearables(items: Gear[]) {
  const keys = new Set(items.flatMap((g) => (g.treasure ? [g.treasure] : [])));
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
