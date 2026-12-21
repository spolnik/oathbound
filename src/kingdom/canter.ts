import { trotRate } from "../hoofbeats";

// Accelerate for the first fifth of the journey, coast, then brake.
// Integrate the speed envelope so animation and audio use the same clock.
export function ride(t: number, total: number, duration: number) {
  const edge = Math.min(t, 1 - t);
  const speed = Math.min(1, edge * 5);
  const distance = edge < 0.2 ? (edge * speed) / 2 : edge - 0.1;
  const fraction = t <= 0.5 ? distance / 0.8 : 1 - distance / 0.8;
  const pace = Math.min(1, (total * 1000) / duration / 410);
  const beat = fraction * duration * 0.001 * trotRate * (0.66 + 0.48 * pace);
  return {
    distance: fraction * total,
    beat,
    walk: speed * (0.55 + 0.45 * pace),
  };
}

export function steer(yaw: number, target: number, dt: number) {
  const delta = target - yaw;
  const angle = Math.atan2(Math.sin(delta), Math.cos(delta));
  return {
    yaw: yaw + angle * (1 - Math.exp(-dt * 12)),
    lean: Math.max(-1, Math.min(1, angle)),
  };
}

// Solve a two-link leg to keep the shoe at ground level during stance.
// Opposite front and rear knees fold in opposite directions in swing.
export function gait(
  beat: number,
  walk: number,
  front: number,
  phase: number,
  bounce: number,
) {
  // A slow walk has four separate footfalls. The hind legs close the
  // quarter-cycle gap as the horse settles into a diagonal trot.
  const slow = Math.max(0, Math.min(1, (0.96 - walk) / 0.3));
  const stride =
    beat + (phase < 0 ? Math.PI : 0) + (front < 0 ? (slow * Math.PI) / 2 : 0);
  const lift = Math.max(0, Math.sin(stride));
  const reach = -Math.cos(stride) * walk * 0.34;
  const down = 0.93 + bounce - lift * walk * (0.3 - slow * 0.09);
  const angle = Math.atan2(-reach, down);
  const flex = Math.acos(Math.min(1, Math.hypot(reach, down) / 0.99)) * front;
  return { thigh: angle - flex, shin: flex * 2 };
}
