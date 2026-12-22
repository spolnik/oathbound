import * as T from "three";
import type { Frame } from "../combat";
import { hexPoint } from "../vault";
import { impact } from "../battleAudio";
import { mountedUnits } from "./mount";
import { smooth, glow } from "./effects";
import { joint } from "./forge";

// Travel in board space, with the same rotation as the raised hexes.
export function riders(
  scene: T.Scene,
  canvas: HTMLCanvasElement,
  map: T.Texture,
) {
  const root = joint(scene);
  const mount = mountedUnits(true);
  const companies = [false, true].map((rival) => {
    const troop = joint(root);
    const party = [0, 1].map((i) => {
      const horse = mount(troop, rival);
      const shadow = new T.Mesh(
        new T.PlaneGeometry(1.05, 2.1),
        new T.MeshBasicMaterial({
          map,
          transparent: true,
          opacity: 0.8,
          color: 0x100802,
          depthWrite: false,
        }),
      );
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = 0.045;
      horse.root.add(shadow);
      return { ...horse, i };
    });
    return { troop, party };
  });
  const trail = Array.from({ length: 20 }, () =>
    glow(root, map, 0xffb95a, 0.45),
  );
  root.visible = false;
  return (frame: Frame, p: number, portrait: boolean, scalar: number) => {
    const ride = frame.ride;
    root.visible = !!ride && p < 1;
    if (!ride || p >= 1) {
      if (canvas.dataset.riders) delete canvas.dataset.riders;
      return;
    }
    const team = ride.friendly ? "ally" : "enemy";
    if (canvas.dataset.riders !== team) canvas.dataset.riders = team;
    root.rotation.y = portrait ? Math.PI / 2 : 0;
    const sign = ride.friendly ? 1 : -1;
    const start = -sign * 4.8;
    const halted = ride.stoppedAt !== undefined;
    const first = frame.affected[0];
    const contact =
      ride.stoppedAt ??
      (first !== undefined ? frame.vault!.positions[first] : 18 + ride.column);
    const stop = hexPoint(contact)[1] - sign * (halted ? 1.32 : 0.55);
    const advance = p < impact ? p / impact : 1;
    const exit = Math.max(0, (p - impact) / (1 - impact));
    const z = scalar
      ? T.MathUtils.lerp(start, stop, advance) +
        exit * ((halted ? start : -start) - stop)
      : stop;
    const side = ride.column === 0 ? 1 : ride.column === 8 ? -1 : sign;
    const x = hexPoint(ride.column)[0] + 0.365;
    for (const [j, { troop, party }] of companies.entries()) {
      troop.visible = j === Number(!ride.friendly);
      if (!troop.visible) continue;
      for (const { root: horse, pose, i } of party) {
        horse.visible = i === 0 || ride.size > 2;
        if (!horse.visible) continue;
        const fade = scalar ? smooth(p * 7) * smooth((1 - p) * 6) : 1;
        const toward = halted ? smooth((p - impact + 0.06) / 0.22) : 0;
        horse.rotation.y = (sign < 0 ? Math.PI : 0) + toward * Math.PI;
        const forward = sign * (1 - 2 * toward);
        const at = z - forward * i * 1.03;
        const bend = -0.24 * Math.cos((at * Math.PI) / 1.265);
        horse.position.set(x + bend + 0.59 * side * (i ? -1 : 1), 0.01, at);
        horse.scale.setScalar(fade * (i ? 0.69 : 0.79));
        pose(
          scalar * p * 1.85,
          scalar,
          p * 31 * scalar - i,
          0.17 * Math.sin(at * 2),
        );
      }
    }
    for (const [i, sprite] of trail.entries()) {
      const a = (i * 0.382 + p * 3) % 1;
      sprite.position.set(
        x + Math.sin(i * 12.01) * (0.28 + a * 0.31),
        0.12 + a * 0.37,
        z - sign * a * 2,
      );
      sprite.material.color.setHex(
        ride.relief ? 0x62ffb4 : ride.friendly ? 0xf9cf86 : 0xff7240,
      );
      sprite.material.opacity = 0.58 * scalar * (1 - a) * Math.sin(p * Math.PI);
      sprite.scale.setScalar(0.2 + a * 0.52);
    }
  };
}
