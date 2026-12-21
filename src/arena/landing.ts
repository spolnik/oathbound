import type { Knight } from "./knight";
import { pose } from "./knight";
import { battleStance } from "./stance";
import { footwork } from "./footwork";
import { smooth, clamp } from "./effects";

// Keep the grip rig from battle, especially the two-handed weapons. The
// shoulder leading the descent turns back into guard as both feet settle.
export function landing(k: Knight, id: number) {
  const plant = footwork(k, id);
  const heavy = k.role === "Guardian" || k.role === "Reaver";
  const bow = k.role === "Ranger";
  return (time: number, since: number) => {
    const air = clamp(-since / 0.56);
    const reach = smooth(air * 2.8);
    const hit =
      smooth((since + 0.05) / 0.19) *
      (1 - smooth((since - 0.14) / (heavy ? 0.67 : 0.51)));
    const bend = hit * (heavy ? 0.55 : bow ? 0.49 : 0.35);
    const recover = smooth((since - 0.16) / 0.65);
    pose(k, time);
    battleStance(k, id, 0, 0, 0, time, true);
    k.body.rotation.x += bend * 0.77 - 0.11 * reach;
    k.body.rotation.y += (bow ? -0.31 : 0.22) * (hit + reach);
    k.head.rotation.x += 0.1 * reach + 0.06 * hit - 0.026 * recover;
    k.head.rotation.y -= (bow ? -0.25 : 0.16) * (hit + reach);
    k.cape.rotation.x +=
      0.71 * reach + 0.28 * hit + 0.12 * Math.sin(since * 8) * hit;
    for (const [i, leg] of k.legs.entries()) {
      // Land square to the aisle, then turn the torso into guard.
      leg.thigh.rotation.x -= bend + reach * (i ? 0.66 : 0.17);
      leg.thigh.rotation.y = i ? 0.145 : -0.145;
      leg.knee.rotation.x += 2 * bend + reach * (i ? 0.31 : 1.03);
    }
    if (bow) {
      k.arms[1].arm.rotation.z += 0.51 * reach + 0.32 * hit;
      k.arms[0].elbow.rotation.x -= 0.47 * (1 - recover);
    } else if (k.role === "Cleric") {
      k.arms[0].arm.rotation.z -= 0.83 * reach + 0.39 * hit;
      k.arms[1].arm.rotation.z += 0.5 * reach + 0.22 * hit;
    } else if (k.role === "Guardian") {
      k.arms[id === 5 ? 0 : 1].arm.rotation.x -= 0.45 * (reach + hit);
    }
    plant?.(0, 0, 0, 0);
    return air;
  };
}
