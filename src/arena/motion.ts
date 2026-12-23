import { impact, release } from "../battleAudio";
import { clamp, smooth } from "./effects";
import { flyover } from "./drake";
import { wyvern, drake } from "../game";
import { motif, type Motif } from "../motifs";
import type { Skill } from "../abilities";
import type { Knight } from "./knight";
import { twoHandedAxe } from "./company";

// Stance, knee flexion, coil, side lean, stride, wrist flourish (degrees), cast light.
export const motions = [
  ["brace", 20, 8, -6, 4, 14, 0xefb352], // Aldric
  ["sight", 12, -22, 5, 8, -9, 0x84e4a6], // Rowan
  ["chop", 21, 32, 9, 14, 18, 0x74b4fd], // Gareth
  ["prayer", 8, -9, -6, 5, 11, 0xffdfa2], // Elara
  ["vault", 26, 18, -13, 14, 6, 0x87d9ff], // Finn
  ["salute", 22, -13, 6, 6, 23, 0xe3a15c], // Osric
  ["weave", 17, 20, 8, 3, -8, 0x61efe2], // Imani
  ["hook", 26, -41, 11, 22, 17, 0xc1a6ff], // Corvin
  ["salute", 18, 26, -9, 16, -15, 0xf9cb69], // Darius
  ["draw", 14, -25, 10, 5, 22, 0xff6277], // Isolde
  ["rally", 23, 38, 7, 11, 28, 0xffd56f], // Edric
  ["ascend", 18, -20, -6, 4, 15, 0xfff1ae], // Seraph
  ["sidestep", 26, 29, -15, 20, -21, 0xebc782], // Outlaw
  ["hook", 17, 37, -12, 8, -14, 0xff8646], // Raider
  ["bash", 16, -21, 11, 18, 8, 0x92afff], // Blackguard
  ["reap", 32, -44, -12, 20, 27, 0x92d6ff], // Dread King
  ["roar", 28, 24, 16, 22, 33, 0xff5109], // Ashwing
  ["vault", 29, -35, 11, 8, -16, 0xff7424], // Flamus
  ["hex", 18, -38, 16, 8, -27, 0xa7ef66], // Malrec
  ["sidestep", 15, -31, 8, 18, 15, 0x9edc52], // Lethiel
  ["brace", 16, -27, 4, 15, -7, 0x7fe589], // Oryn
  ["weave", 14, -15, -10, 6, 16, 0xd198ff], // Nimue
  ["reap", 22, 48, -7, 18, 8, 0x7489fc], // Talan
  ["salute", 21, -34, -8, 3, 19, 0x5acfff], // Eirwen
  ["draw", 22, 23, -11, 17, 8, 0xffc647], // Faelar
  ["chop", 14, -42, 12, 9, -26, 0xec4861], // Sylra
  ["prayer", 22, 27, 3, 8, -11, 0x64ffc3], // Ithil
  ["sight", 21, 35, -7, 3, 18, 0x97dfff], // Vaelis
  ["rally", 14, -18, 13, 8, -17, 0xf6da73], // Caladren
  ["bash", 24, 35, -7, 14, -11, 0xea9943], // Borin
  ["sight", 17, -18, -14, 15, 24, 0xc491ed], // Svala
  ["chop", 28, 41, -8, 22, 10, 0xff8144], // Durgan
  ["weave", 24, 12, -12, 18, -7, 0x71cbff], // Helvi
  ["hook", 31, -34, 7, 19, 24, 0xfc996a], // Runa
  ["draw", 18, -39, 7, 12, -17, 0xffc354], // Keld
  ["brace", 24, 19, 12, 16, 6, 0xa4eaff], // Magna
  ["prayer", 15, -31, 8, 15, 12, 0xffab51], // Ormund
  ["salute", 28, 40, -10, 12, 7, 0xff987a], // Brynja
  ["reap", 28, 36, 13, 23, -18, 0x88caff], // Thorek
  ["vault", 18, 42, -10, 18, 17, 0xb7ee51], // Pik
  ["hook", 22, 48, -9, 14, -25, 0xfa8951], // Rakka
  ["weave", 12, -32, 14, 16, 21, 0xd9ff74], // Mizzi
  ["bash", 31, -38, 8, 21, -10, 0xec9d48], // Korr
  ["sidestep", 21, -44, 15, 12, 23, 0x87f145], // Nix
  ["chop", 31, -25, 14, 25, -15, 0xf36049], // Ghor
  ["rally", 26, 33, -13, 14, 18, 0x979aff], // Zetha
  ["hex", 25, 36, -11, 18, 13, 0xb9d758], // Grib
  ["sight", 15, -38, 12, 19, -8, 0xcafa42], // Veska
  ["rally", 32, -42, -7, 17, 26, 0xf75335], // Rhaz
  ["hex", 21, 29, -15, 5, -19, 0x63dcb5], // Naeris
  ["draw", 25, 38, 11, 8, -13, 0xf28356], // Aelthorn
  ["rally", 29, 17, -8, 6, -23, 0xffe288], // King Aurelion
  ["brace", 30, -18, -9, 19, 23, 0xffa749], // Rune Warden
  ["hex", 29, -19, 10, 11, 21, 0xba82fc], // Haldra
  ["chop", 24, 48, -11, 12, 25, 0xff7733], // Vorn
  ["rally", 35, 46, -12, 23, -16, 0xffb54d], // King Durgrim
  ["sidestep", 33, 34, -9, 24, 8, 0x9bdd55], // Bog Skulker
  ["hex", 14, -48, -11, 16, -19, 0x9dff61], // Skrit
  ["salute", 30, -24, 13, 17, -21, 0xeb88d4], // Vorga
  ["bash", 33, 42, -12, 24, 19, 0xff6122], // King Mardok
  ["ascend", 24, 35, -7, 11, 34, 0xff6016],
  ["weave", 18, -25, 8, 7, -24, 0x89eaff],
  ["prayer", 32, 30, -12, 6, 9, 0xacdf31],
  ["vault", 20, -39, -9, 16, 31, 0xc582ff],
  ["roar", 21, 43, -14, 23, -25, 0xa9f827],
  ["weave", 24, 31, 12, 14, -38, 0x86eaff],
  ["hex", 27, -43, -15, 11, 34, 0x66ff9d],
  ["bash", 38, 49, 18, 21, -22, 0xff6a12],
] as const;
const rad = Math.PI / 180;
function arc(p: number, start: number, end: number) {
  if (p <= start || p >= end) return 0;
  return Math.sin((Math.PI * (p - start)) / (end - start)) ** 2;
}
// Align the midpoint key of an authored swing or block to the damage frame.
export function contactPhase(p: number) {
  return p < impact
    ? (0.5 * p) / impact
    : 0.5 + (0.5 * (p - impact)) / (1 - impact);
}

// Quarter and halfway keys line up with spell launch and health changes.
export function castPhase(p: number) {
  return p < release
    ? (0.25 * p) / release
    : p < impact
      ? 0.25 + (0.25 * (p - release)) / (impact - release)
      : contactPhase(p);
}

// The orb in the open palm casts bolts, Still tide and Bastion of roots.
// Veyr and Zephyra channel their signatures through the high staff instead.
export function mageCast(skill?: Skill) {
  return skill?.effect
    ? "seal"
    : !skill?.cooldown
      ? "bolt"
      : skill.group
        ? "wave"
        : "pierce";
}

export function palmCast(skill?: Skill) {
  return (
    mageCast(skill) === "bolt" ||
    skill?.effect === "freeze" ||
    skill?.effect === "rot" ||
    skill?.effect === "shield"
  );
}

// Additive over a freshly sampled rig pose. Use normalized action time so
// feet, grip, projectiles and the damage frame remain synchronized at 4x.
export function perform(
  k: Knight,
  id: number,
  p: number,
  intensity = 1,
  skill?: Skill,
) {
  if (p <= 0 || p >= 1) return;
  if ("maulClip" in k && k.maulClip) {
    const index = skill?.effect
      ? 3
      : !skill?.cooldown
        ? 0
        : skill.group
          ? 1
          : 2;
    k.maulClip(index, contactPhase(p));
    return;
  }
  if ("mageClip" in k && k.mageClip) {
    const phase = castPhase(p);
    const kind = mageCast(skill);
    k.mageClip(kind, phase);
    // Aim in facing space. battleStance cancels the bank of both shoulders.
    const cast = smooth(phase * 4) * (1 - smooth((phase - 0.4) / 0.6));
    k.arms[1].hand.rotation.x =
      cast *
      (kind === "pierce"
        ? 0.94
        : kind === "wave"
          ? 0.42
          : kind === "seal" && id === 60
            ? -0.32
            : 0.06);
    k.arms[0].hand.rotation.x = cast * (palmCast(skill) ? 0.38 : -0.14);
    k.cape.rotation.x += 0.29 * cast;
    return;
  }
  if ("boltClip" in k && k.boltClip && k.blessingClip) {
    const phase = castPhase(p);
    const blessing = skill?.healing;
    const chorus = blessing && skill.group && k.chorusClip;
    (chorus || (blessing ? k.blessingClip : k.boltClip))(phase, 1);
    // Set the staff pitch in facing space. Finish the wrist after guard
    // and shoulder offsets so the ferrule stays outside the robes.
    const cast = smooth(phase * 4) * (1 - smooth((phase - 0.35) / 0.65));
    // Keep the hem behind the planted boot as the shoulders lean back.
    if (blessing) k.cape.rotation.x += 0.4 * cast;
    k.arms[1].hand.rotation.x =
      (chorus ? 0.03 : blessing ? -0.23 : 0.78) * cast;
    return;
  }
  if ("chopClip" in k && k.chopClip) {
    // The haft must reach the same contact plane even on basic attacks.
    const attack = skill?.cooldown && k.cleaveClip ? k.cleaveClip : k.chopClip;
    attack(contactPhase(p), 1);
    if (p > impact) k.recoverClip?.((p - impact) / (1 - impact), intensity);
    const m = motif(id, skill);
    // The full generic flourish would turn the wrist through the haft
    // on Cleave. Keep the skill's accent over the authored swing.
    if (m) gesture(k, id, p, m, 0.18);
    return;
  }
  if ("strikeClip" in k) {
    // Osric drives a right-handed shield. The clip includes the whole
    // lunge and counterbalance, including the free hand.
    if (id === 5 && k.strikeClip) {
      k.strikeClip(contactPhase(p), skill?.taunt ? 1 : 0.88);
      if (p > impact) k.recoverClip?.((p - impact) / (1 - impact), 1);
      return;
    }
    const weight = 0.6 + 0.4 * intensity;
    k.strikeClip?.(contactPhase(p), weight);
    if (p > impact) k.recoverClip?.((p - impact) / (1 - impact), weight);
  }
  // Sample the lower body before planting both boots. Wrist IK follows the
  // final shoulder position, including the small balance correction.
  if ("drawClip" in k && k.drawClip) {
    k.drawClip(clamp(p / release), 1 - smooth((p - 0.3) / 0.45));
    if (p > release) k.releaseClip?.(clamp((p - release) / 0.61), 1);
  }
  const m = motif(id, skill);
  if (m) gesture(k, id, p, m);
  const [style, bend, coil, lean, step, flair] = motions[id];
  const load = arc(p, 0, 0.49 + step * 0.003) * intensity;
  const hit = arc(p, 0.3, 0.76) * intensity;
  const settle = arc(p, 0.52, 0.99) * intensity;
  const sweep = arc(p, 0.08, 0.92) * intensity;
  if (style === "roar") {
    if (id === wyvern) {
      if (!("drake" in k && k.drake?.roar))
        k.head.rotation.z += 0.28 * (load - settle);
      k.cape.rotation.y += 0.085 * (load - hit);
      k.hips.position.y += 0.46 * sweep;
    }
    if ("drake" in k && k.drake?.roar) {
      k.drake.roar(p, Math.min(1, intensity));
    } else {
      k.head.rotation.x += (id === wyvern ? 0.095 : 0.24) * hit - 0.34 * load;
      k.head.rotation.y += 0.21 * (settle - load);
      k.body.rotation.x -= 0.15 * load;
      k.arms[1].hand.rotation.x += 0.18 * sweep;
    }
    k.arms.forEach(
      ({ arm }, i) => (arm.rotation.z += (i ? 1 : -1) * 0.153 * (load - hit)),
    );
    if (id === wyvern) flyover(k, p, sweep);
    return;
  }
  // Keep the salute during the wind-up. The keyed cut already supplies
  // the turn through contact, so a second full twist misses the target.
  const salute = style === "salute" && "strikeClip" in k && k.strikeClip;
  const twist =
    coil * rad * (load - (salute ? 0.1 : 0.56) * hit - 0.28 * settle);
  const roll = lean * rad * (load - 0.64 * settle);
  // RangerDraw already bends the lead knee. A second crouch would tip
  // the front boot onto its toe just as the string becomes taut.
  const flex = "drawClip" in k && k.drawClip ? 0 : bend * rad * load;
  const stride = step * rad;
  k.hips.position.y -= 0.88 * (1 - Math.cos(flex * 0.65));
  k.body.rotation.y += twist;
  k.head.rotation.y -= 0.7 * twist;
  k.body.rotation.z += roll;
  k.head.rotation.z -= 0.46 * roll;
  k.cape.rotation.x += stride * (hit + settle * 0.5);
  k.legs.forEach(({ thigh, knee }, i) => {
    const lead = coil > 0 === !!i;
    thigh.rotation.x -= flex * (lead ? 0.82 : 0.48);
    knee.rotation.x += flex * 1.3;
    thigh.rotation.z += (lead ? 1 : -1) * stride * 0.38 * load;
  });
  const right = k.arms[0],
    left = k.arms[1];
  // The two hands are locked to a single haft in the base animation.
  if (id === 67) {
    k.body.rotation.x += 0.27 * hit - 0.24 * load;
    return;
  }
  if (twoHandedAxe(id)) {
    k.body.rotation.x += rad * flair * (hit - 0.5 * load);
    k.body.rotation.z += stride * (style === "reap" ? hit : -load);
    return;
  }
  right.hand.rotation.y += flair * rad * (load + settle);
  const flourish = flair * rad * (load - hit);
  switch (style) {
    case "brace":
      left.arm.rotation.x -= 0.85 * sweep;
      k.body.rotation.x += stride * hit;
      break;
    case "sight":
      k.head.rotation.z += flourish * 0.7;
      right.elbow.rotation.y -= stride * sweep;
      break;
    case "chop":
      right.arm.rotation.x -= 0.9 * load;
      k.body.rotation.x += 0.29 * hit - 0.16 * load;
      break;
    case "prayer":
      k.head.rotation.x += 0.38 * load - 0.24 * hit;
      left.arm.rotation.x -= sweep;
      right.arm.rotation.z -= 0.46 * hit;
      break;
    case "vault":
      // Rigged archers launch from the fitted soles after the string clears.
      if (!("drawClip" in k && k.drawClip))
        k.hips.position.y += (0.26 + stride) * arc(p, 0.23, 0.74) * intensity;
      k.legs[0].thigh.rotation.x -= 0.65 * hit;
      k.legs[0].knee.rotation.x += 0.85 * hit;
      k.body.rotation.x += flourish;
      break;
    case "salute":
      // A keyed sword cut already contains the overhead wind-up. Layering
      // the salute on top leaves the point above the target at contact.
      if (!("strikeClip" in k && k.strikeClip)) {
        right.arm.rotation.x -= 0.82 * sweep;
        right.elbow.rotation.x -= 0.61 * load;
      }
      k.head.rotation.x += 0.25 * settle;
      break;
    case "weave":
      left.arm.rotation.z += 0.77 * sweep;
      right.arm.rotation.y += 0.47 * (load - settle);
      left.arm.rotation.x -= hit;
      break;
    case "hook":
      right.arm.rotation.z -= 0.69 * load;
      right.elbow.rotation.x -= stride * hit;
      k.body.rotation.y += 0.45 * settle;
      break;
    case "draw":
      right.arm.rotation.z += flourish;
      right.elbow.rotation.y += stride * load;
      k.body.rotation.x -= 0.16 * settle;
      break;
    case "rally":
      right.arm.rotation.x -= 1.12 * load;
      left.arm.rotation.z += 0.57 * sweep;
      k.head.rotation.x -= stride * load;
      break;
    case "sidestep":
      k.hips.rotation.z += flourish * 0.42;
      k.legs[1].thigh.rotation.z += stride * hit;
      right.arm.rotation.z -= 0.62 * settle;
      break;
    case "bash":
      left.arm.rotation.x -= 1.25 * hit;
      k.body.rotation.x += 0.26 * hit;
      right.arm.rotation.y += flourish;
      break;
    case "reap":
      right.arm.rotation.z -= sweep;
      k.body.rotation.y -= 0.55 * settle;
      k.body.rotation.x += stride * load;
      break;
    case "ascend":
      k.hips.position.y += 0.46 * sweep;
      // The wyvern hops to spit. Keep the barb clear of its own claws.
      if ("rest" in k && k.drake) {
        k.drake.links.forEach((link, i) => {
          link.rotation.y +=
            link.userData.unwind * 0.24 * sweep ** (1 + i * 0.09);
        });
        for (const { thigh, knee } of k.legs) {
          thigh.rotation.x -= 0.24 * sweep;
          knee.rotation.x += 0.45 * sweep;
        }
      }
      k.head.rotation.x -= 0.32 * load;
      left.arm.rotation.z += 0.72 * sweep;
      right.arm.rotation.z -= 0.72 * sweep;
      break;
    case "hex":
      left.arm.rotation.x -= 1.21 * sweep;
      left.hand.rotation.y += 0.85 * (load - settle);
      k.head.rotation.x += stride * (load + settle);
      break;
  }
}

// Shift the weight, aim and recovery with each move. Only rotate the
// torso on shared haft rigs so neither hand can slide off the shaft.
function gesture(k: Knight, id: number, p: number, m: Motif, weight = 1) {
  const { kind, key, turn } = m;
  const lift = weight * arc(p, 0.05, 0.58 + (key % 5) * 0.021);
  const hit = weight * arc(p, 0.34, 0.72);
  const follow = weight * arc(p, 0.47, 0.94);
  const sweep = weight * arc(p, 0.14, 0.83);
  if (drake(id)) {
    if (kind === "fire") {
      k.head.rotation.y += 0.32 * Math.sin((p - 0.48) * 11) * sweep;
      k.arms[1].hand.rotation.x += 0.12 * lift;
    } else {
      k.head.rotation.x += 0.08 * hit;
      k.cape.rotation.y += 0.096 * turn * (lift - follow);
    }
    return;
  }
  const hand = k.arms[0],
    off = k.arms[1];
  const free = !twoHandedAxe(id);
  k.body.rotation.z += turn * (0.027 + 0.009 * (key % 6)) * (lift - follow);
  switch (kind) {
    case "wall":
    case "ward":
      // Set the shield, then push through from the back leg.
      k.body.rotation.x += 0.19 * hit - 0.09 * lift;
      k.legs[1].knee.rotation.x += 0.33 * sweep;
      k.legs[1].thigh.rotation.x -= 0.21 * sweep;
      if (free) (id === 5 ? hand : off).arm.rotation.x -= 0.48 * lift;
      break;
    case "rain":
    case "sight":
      // Loft volleys over the line. A marked shot stays at eye level.
      k.body.rotation.x -= (kind === "rain" ? 0.34 : 0.105) * lift;
      k.head.rotation.x -= 0.14 * lift;
      if (free) {
        hand.elbow.rotation.x -= 0.38 * lift;
        hand.arm.rotation.y += 0.45 * follow;
        off.arm.rotation.x -= 0.17 * sweep;
      }
      break;
    case "bells":
    case "light":
    case "crown":
    case "wings":
      k.head.rotation.x -= 0.22 * lift;
      k.body.rotation.x -= 0.19 * sweep;
      if (free) {
        off.arm.rotation.x -= 0.42 * sweep;
        hand.arm.rotation.z -= 0.59 * sweep;
        hand.arm.rotation.x -= 0.43 * lift;
      }
      break;
    case "slash":
    case "gust":
    case "fangs":
    case "chains":
      k.body.rotation.y += turn * (0.51 * lift - 0.58 * follow);
      k.head.rotation.y -= turn * 0.22 * lift;
      if (free) hand.arm.rotation.z -= 0.4 * hit;
      break;
    case "storm":
    case "quake":
    case "frost":
      k.body.rotation.x += 0.31 * hit - 0.24 * lift;
      k.hips.position.y -= 0.088 * hit;
      for (const leg of k.legs) {
        leg.thigh.rotation.x -= 0.35 * hit;
        leg.knee.rotation.x += 0.74 * hit;
      }
      if (free) hand.arm.rotation.x -= 0.41 * lift;
      break;
    case "void":
    case "eclipse":
    case "venom":
    case "dust":
      k.body.rotation.y -= turn * 0.42 * sweep;
      k.head.rotation.z += turn * 0.15 * lift;
      if (free) off.arm.rotation.y += turn * 0.36 * (lift - follow);
      break;
    case "thorn":
    case "tide":
    case "fire":
      k.body.rotation.x += 0.23 * hit - 0.17 * lift;
      k.head.rotation.x += 0.085 * follow;
      if (free) off.arm.rotation.z += 0.37 * lift;
      break;
  }
}
