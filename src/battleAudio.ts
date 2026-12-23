import { foleyBank, envelope } from "./foley";
import { phrase } from "./skillAudio";
import type { Motif } from "./motifs";
import type { Frame } from "./combat";
import { flamus, malrec, roles } from "./game";

// Use the animation clock in both the 3D and portrait views.
export const release = 0.23;
export const stringRecoil = 0.037;
export const impact = 0.53;
// The floor contact is sampled from the same clock as the fall animation.
export const groundContact = 0.891;
type Weapon =
  | "axe"
  | "shield"
  | "hex"
  | "blade"
  | "bow"
  | "magic"
  | "fire"
  | "heal"
  | "burn";
type Surface = "plate" | "leather" | "mail" | "cloth" | "scales";
type Sample =
  | Weapon
  | Surface
  | "cleave"
  | "bash"
  | "curse"
  | "edge"
  | "shaft"
  | "spark"
  | "boom"
  | "landing"
  | "chime";
type Cue = { sound: Sample; slot: number; level: number };

// Use the visible outer layer on the model. Inventory stat rolls do not
// change the costume. Both parties can include the same knight in the Tower.
function surface(id: number): Surface {
  if (id === 16 || roles[id] === "Wyvern") return "scales";
  if (id === 4 || id === 12) return "leather";
  if (id === 13) return "mail";
  if (id === 18 || id === 6) return "cloth";
  return "plate";
}
type EventFrame = Pick<
  Frame,
  | "actor"
  | "skill"
  | "burnTick"
  | "tick"
  | "change"
  | "walk"
  | "pyre"
  | "kingStrike"
  | "ride"
  | "hazard"
  | "fracture"
  | "reactions"
>;
function weapon(id: number, frame: EventFrame): Weapon {
  if (frame.tick === "freeze") return "magic";
  if (frame.tick === "regen") return "heal";
  if (frame.tick || frame.burnTick) return "burn";
  if (frame.skill?.healing) return "heal";
  switch (roles[id]) {
    case "Wyvern":
      return "hex";
    case "Mage":
      return "magic";
    case "Dragon":
      return "fire";
    case "Cleric":
      return id === malrec ? "hex" : "magic";
    case "Reaver":
      return "axe";
    case "Guardian":
      return id === 5 || frame.skill?.taunt ? "shield" : "blade";
    case "Ranger":
      return "bow";
    default:
      return "blade";
  }
}

export function finishingBlow(
  frame: Pick<Frame, "hp" | "change" | "actor" | "tick" | "burnTick">,
) {
  if (frame.actor < 0 || frame.tick || frame.burnTick) return;
  const target = frame.change.findIndex(
    (delta, i) => delta < 0 && frame.hp[i] === 0 && i !== frame.actor,
  );
  return target >= 0 ? target : undefined;
}

export function cues(
  ids: number[],
  frame: EventFrame,
  phase: "release" | "impact",
): Cue[] {
  const { actor, change } = frame;
  if (actor < 0)
    return frame.fracture && phase === "impact"
      ? [{ sound: "boom", slot: 0, level: 0.72 }]
      : [];
  if (frame.kingStrike)
    return [
      {
        sound: phase === "release" ? "mail" : "cleave",
        slot: actor,
        level: 0.9,
      },
    ];
  if (frame.pyre)
    return phase === "release"
      ? []
      : [
          { sound: "boom", slot: frame.pyre.from, level: 0.64 },
          ...(frame.pyre.summoned
            ? [{ sound: "chime" as const, slot: actor, level: 1 }]
            : []),
        ];
  if (frame.ride)
    return phase === "release"
      ? [{ sound: "mail", slot: actor, level: 0.58 }]
      : [
          {
            sound: frame.ride.relief
              ? "chime"
              : frame.ride.stoppedAt !== undefined
                ? "bash"
                : frame.change.some((v) => v < 0)
                  ? "cleave"
                  : "leather",
            slot: actor,
            level: 0.85,
          },
        ];
  if (frame.walk)
    return [
      {
        sound: phase === "release" ? "leather" : "mail",
        slot: actor,
        level: 0.24,
      },
    ];
  if (frame.fracture && phase === "impact" && !change.some(Boolean))
    return [
      {
        sound: "boom",
        slot: actor,
        level: frame.fracture.collapsing.length ? 0.83 : 0.44,
      },
    ];
  const id = ids[actor];
  const kind = weapon(id, frame);
  if (phase === "release") {
    if (kind === "burn") return [];
    const start: Cue[] = [{ sound: kind, slot: actor, level: 0.66 }];
    if (id === flamus) start.push({ sound: "fire", slot: actor, level: 0.36 });
    return start;
  }
  const slots = change.flatMap((v, i) =>
    (kind === "heal" ? v > 0 : v < 0) ? [i] : [],
  );
  const omen: Cue[] = frame.hazard
    ? [
        {
          slot: actor,
          sound:
            frame.hazard.kind === "Whiteout"
              ? "chime"
              : frame.hazard.kind === "Soul tithe"
                ? "curse"
                : "boom",
          level: frame.hazard.vented ? 0.35 : 0.63,
        },
      ]
    : [];
  if (!slots.length) return omen;
  if (kind === "heal" || kind === "burn")
    return [
      { sound: kind === "heal" ? "chime" : "burn", slot: slots[0], level: 0.7 },
    ];
  const contact = {
    blade: "edge",
    axe: "cleave",
    shield: "bash",
    hex: "curse",
    bow: "shaft",
    magic: "spark",
    fire: "boom",
  } as const;
  // Let the character of each hit carry over the target's armor ring.
  const resonance = {
    blade: 1,
    axe: 1,
    shield: 1,
    bow: 0.62,
    magic: 0.46,
    hex: 0.46,
    fire: 0.46,
  }[kind];
  const hits: Cue[] = omen;
  for (const slot of slots) {
    const level = (frame.skill?.cooldown ? 1 : 0.82) / slots.length ** 0.65;
    hits.push({ sound: contact[kind], slot, level: level * 0.78 });
    hits.push({ sound: surface(ids[slot]), slot, level: level * resonance });
  }
  const sounded = new Set<string>();
  for (const { origin, kind } of frame.reactions ?? []) {
    const sound =
      kind === "storm" ? "spark" : kind === "ice" ? "chime" : "boom";
    if (sounded.has(sound)) continue;
    sounded.add(sound);
    hits.push({ sound, slot: origin, level: 0.72 });
  }
  return hits;
}

// Render short, original mono samples once on demand. Inharmonic partials
// give struck steel a distinct ring, shorter decays model softer materials.
const rate = 32000;
export function synth(sound: Sample) {
  const pcm = new Float32Array(rate);
  let length = 0;
  let seed = 55213;
  function layer(
    start: number,
    duration: number,
    amp: number,
    from: number,
    to = from,
    attack = 0.001,
    noise = false,
  ) {
    const first = Math.round(start * rate);
    const count = Math.min(pcm.length - first, Math.floor(duration * rate));
    length = Math.max(length, first + count);
    let angle = 0,
      low = 0,
      band = 0;
    for (let i = 0; i < count; i++) {
      const t = i / rate,
        u = i / count;
      const hz = from + (to - from) * u;
      const env =
        Math.min(t / attack, 1) *
        Math.exp((-5.4 * Math.max(0, t - attack)) / (duration - attack)) *
        (1 - u ** 6);
      if (noise) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const f = 2 * Math.sin((Math.PI * hz) / rate);
        low += f * band;
        band += f * (seed / 2147483648 - 1 - low - 0.62 * band);
        pcm[first + i] += amp * env * band;
      } else {
        angle += (Math.PI * 2 * hz) / rate;
        pcm[first + i] += amp * env * Math.sin(angle);
      }
    }
  }
  const air = (
    t: number,
    d: number,
    a: number,
    f: number,
    end = f,
    rise = 0.001,
  ) => layer(t, d, a, f, end, rise, true);
  function ring(freqs: number[], d: number, amp: number, t = 0) {
    freqs.forEach((f, i) =>
      layer(t, d / (1 + i * 0.26), amp / (1 + i * 0.29), f),
    );
  }
  switch (sound) {
    case "landing":
      // A leather-bound weight hitting stone. Let a few small metal parts
      // bounce separately above the low transient and the gravel wash.
      layer(0, 0.29, 0.71, 104, 34, 0.006);
      layer(0.018, 0.54, 0.32, 58, 43, 0.02);
      air(0, 0.22, 0.52, 295, 75, 0.003);
      air(0.024, 0.42, 0.18, 1710, 410, 0.015);
      ring([367, 773, 1589, 2312], 0.32, 0.066, 0.029);
      for (const [t, hz, level] of [
        [0.11, 2100, 0.18],
        [0.183, 1250, 0.12],
        [0.239, 2450, 0.075],
        [0.302, 1340, 0.046],
      ]) {
        air(t, 0.071, level, hz, 690);
        ring([hz, 1.56 * hz], 0.145, level * 0.29, t);
      }
      break;
    case "axe":
      air(0, 0.36, 0.58, 160, 1190, 0.15);
      air(0.082, 0.28, 0.27, 670, 2440, 0.098);
      layer(0.06, 0.25, 0.13, 119, 74, 0.085);
      break;
    case "cleave":
      // A heavy edge and a short vibration through the wooden haft.
      air(0, 0.092, 0.82, 2720, 460);
      layer(0, 0.24, 0.49, 168, 43);
      ring([510, 1323, 2165, 3793], 0.27, 0.118);
      air(0.02, 0.21, 0.46, 630, 167);
      ring([334, 719, 1012], 0.16, 0.079, 0.028);
      break;
    case "shield":
      air(0, 0.24, 0.49, 204, 950, 0.068);
      for (let j = 0; j < 3; j++)
        ring([1271 + 123 * j, 2643 + 137 * j], 0.1, 0.058, 0.046 * j);
      break;
    case "bash":
      air(0, 0.14, 0.55, 1260, 207);
      layer(0, 0.14, 0.47, 187, 86);
      ring([215, 316, 642, 1034], 0.22, 0.137);
      ring([213, 318, 1145], 0.22, 0.082, 0.025);
      air(0.035, 0.23, 0.29, 680, 130);
      break;
    case "hex":
      // Detuned falling voices separate Malrec from the rising light bolt.
      for (const f of [172, 256, 263, 513, 752])
        layer(0, 0.42, 0.09, f * 1.6, f * 0.52, 0.15);
      air(0, 0.37, 0.51, 2320, 173, 0.183);
      break;
    case "curse":
      air(0, 0.12, 0.45, 3280, 805);
      layer(0, 0.47, 0.38, 154, 42);
      for (const f of [229, 314, 489])
        layer(0.02, 0.57, 0.076, f, f * 0.45, 0.04);
      for (let j = 0; j < 8; j++)
        air(0.022 * j ** 1.25, 0.053, 0.29, 1840 - j * 116, 450);
      break;
    case "blade":
      air(0, 0.29, 0.56, 370, 2400, 0.11);
      air(0.06, 0.21, 0.22, 2300, 580, 0.056);
      break;
    case "bow":
      air(0, 0.048, 0.61, 3360, 1150);
      air(0.007, 0.078, 0.46, 1090, 305);
      // Feed the short release impulse back through a damped delay line.
      // The changing tension brings the pitch down as the string settles.
      for (let i = 158; i < rate * 0.22; i++) {
        const j = i - Math.round(145 + 12 * (1 - Math.exp(-i / 410)));
        pcm[i] += 0.405 * (pcm[j] + pcm[j - 1]);
      }
      layer(0, 0.14, 0.27, 245, 121);
      ring([409, 609, 812, 1011], 0.19, 0.051);
      // A quick brush of feathers leaves the bow, followed by the air
      // rushing past the listener as the arrow arrives.
      air(0.013, 0.127, 0.27, 4230, 2740, 0.015);
      air(0.044, 0.295, 0.32, 3220, 620, 0.149);
      air(0.076, 0.248, 0.46, 1850, 340, 0.115);
      layer(0.085, 0.215, 0.036, 1240, 660, 0.11);
      break;
    case "magic":
      air(0, 0.42, 0.39, 440, 2750, 0.19);
      air(0.045, 0.31, 0.35, 2300, 460, 0.125);
      for (const f of [146, 221, 447, 907])
        layer(0, 0.36, 0.096, f, f * 1.42, 0.12);
      [880, 1320, 1760].forEach((f, i) =>
        layer(0.04 * i, 0.3, 0.068, f, f * 1.04, 0.058),
      );
      break;
    case "heal":
      layer(0, 0.48, 0.2, 392, 588, 0.14);
      air(0, 0.44, 0.12, 1350, 3000, 0.14);
      break;
    case "chime":
      [587, 880, 1174].forEach((f, i) =>
        layer(0.045 * i, 0.79, 0.105, f, f, 0.012),
      );
      break;
    case "burn":
    case "fire":
      air(0, 0.52, 0.58, 260, 90, 0.064);
      air(0, 0.39, 0.24, 900, 450, 0.038);
      for (let j = 0; j < 7; j++)
        air(0.022 * j ** 1.25, 0.024, 0.14, 2800 + j * 300);
      if (sound === "fire") layer(0, 0.58, 0.19, 109, 45, 0.067);
      break;
    case "edge":
      air(0, 0.074, 0.67, 3900, 1500);
      ring([1791, 2682, 3991, 5234], 0.48, 0.125);
      // The sliding edge excites a second, higher group of blade modes.
      ring([1620, 3209, 3815, 4571, 6516], 0.75, 0.09, 0.018);
      air(0.014, 0.26, 0.27, 2580, 5140, 0.036);
      air(0.016, 0.32, 0.28, 1200, 5300, 0.034);
      for (let i = 0; i < 8; i++) {
        const t = 0.008 * i ** 1.25;
        air(t, 0.105, 0.16, 1950 + i * 217, 4000);
        layer(t, 0.195, 0.037, 2293 + i * 155, 2100 + i * 193);
      }
      break;
    case "shaft":
      air(0, 0.044, 0.53, 2600, 820);
      layer(0, 0.11, 0.38, 251, 82);
      ring([578, 1450, 2656], 0.115, 0.17, 0.008);
      // Flex of the shaft and a second dry knock as the wood settles.
      air(0.013, 0.093, 0.45, 4160, 2270);
      air(0.042, 0.092, 0.42, 820, 162);
      ring([409, 991, 1533], 0.126, 0.092, 0.044);
      break;
    case "spark":
      air(0, 0.22, 0.55, 3200, 320);
      layer(0, 0.32, 0.32, 202, 48);
      for (const f of [1705, 2223, 3080])
        layer(0.017, 0.31, 0.035, f, f * 0.83);
      air(0.021, 0.43, 0.55, 640, 148);
      air(0.014, 0.54, 0.36, 4190, 130, 0.088);
      ring([875, 1314, 1747], 0.79, 0.096, 0.074);
      for (let j = 0; j < 5; j++) {
        const f = [2636, 3520, 2217, 4435, 3951][j];
        layer(0.041 * j, 0.44, 0.052, f, f * 1.002, 0.012);
      }
      for (let j = 0; j < 9; j++)
        air(0.015 * j ** 1.27, 0.031, 0.21, 1320 + 245 * j);
      break;
    case "boom":
      layer(0, 0.47, 0.42, 119, 38);
      air(0, 0.5, 0.62, 495, 109);
      air(0.012, 0.23, 0.26, 2100, 630);
      break;
    case "plate":
      air(0, 0.12, 0.44, 1470, 460);
      air(0.017, 0.19, 0.35, 470, 180);
      layer(0, 0.17, 0.27, 155, 73);
      // Plate modes are densely clustered high up. Close pairs beat
      // against each other while the low knock damps almost immediately.
      ring([351, 647, 1120], 0.12, 0.082);
      ring([1343, 2381, 3071, 3933, 4832], 0.75, 0.084);
      ring([2338, 3382, 4927, 5229], 0.62, 0.079, 0.009);
      ring([1333, 2811, 3863, 4241], 0.48, 0.064, 0.014);
      air(0.023, 0.31, 0.19, 2960, 850);
      break;
    case "mail":
      for (let i = 0; i < 6; i++) {
        const at = i * 0.016;
        air(at, 0.052, 0.23, 4110 - i * 250);
        ring([1390 + i * 156, 3121 - i * 78, 4337 + i * 213], 0.105, 0.079, at);
      }
      break;
    case "leather":
      layer(0, 0.19, 0.39, 172, 78);
      air(0, 0.115, 0.63, 710, 190);
      air(0.016, 0.093, 0.2, 2020, 560);
      break;
    case "cloth":
      air(0, 0.17, 0.53, 455, 110);
      air(0.009, 0.216, 0.31, 1720, 540, 0.017);
      break;
    case "scales":
      layer(0, 0.24, 0.37, 124, 61);
      air(0, 0.17, 0.49, 350);
      ring([311, 789, 1802], 0.14, 0.15);
      air(0.043, 0.1, 0.34, 1700, 800);
      break;
  }
  // Early diffuse courtyard reflections precede the shared stereo reverb.
  const tail = Math.min(pcm.length, length + 3800);
  const reflections = [571, 925, 1427, 2323, 3613];
  for (let i = length - 1; i >= 0; i--) {
    const direct = pcm[i];
    for (const echo of reflections) {
      if (i + echo < tail) pcm[i + echo] += direct * 0.12 * (1 - echo / 5000);
    }
  }
  length = tail;
  for (let i = 0; i < length; i++) pcm[i] = Math.tanh(pcm[i] * 1.3);
  return pcm.subarray(0, length);
}

export function battleMixer(
  ctx: AudioContext,
  master: GainNode,
  room: ConvolverNode,
) {
  const samples = new Map<Sample, AudioBuffer>();
  const playing = new Set<AudioBufferSourceNode>();
  const accents = new Map<number, AudioBuffer>();
  const bank = foleyBank(ctx);
  // Compress only the weapons bus. A full board detonation should leave
  // enough headroom for the score, narration and the next attack.
  const bus = ctx.createDynamicsCompressor();
  bus.threshold.value = -12;
  bus.knee.value = 6;
  bus.ratio.value = 5;
  bus.attack.value = 0.003;
  bus.release.value = 0.13;
  bus.connect(master);
  const reflections = ctx.createGain();
  reflections.gain.value = 0.42;
  bus.connect(reflections).connect(room);
  function play(
    events: Cue[],
    theme?: Motif,
    actor = 0,
    hit = false,
    speed = 1,
    defeated?: number,
  ) {
    void bank.warm();
    const env = envelope(speed, hit);
    const now = ctx.currentTime;
    function emit(
      buffer: AudioBuffer,
      slot: number,
      level: number,
      pitch: number,
      offset = 0,
      duration = buffer.duration,
      delay = 0,
    ) {
      const node = ctx.createBufferSource(),
        gain = ctx.createGain(),
        pan = ctx.createStereoPanner();
      const start = now + delay;
      const length = Math.min(duration / pitch, env.tail);
      node.buffer = buffer;
      node.playbackRate.value = pitch;
      const volume = 0.41 * level * env.level;
      gain.gain.setValueAtTime(volume, start);
      gain.gain.setValueAtTime(volume, start + length * 0.56);
      gain.gain.linearRampToValueAtTime(0, start + length);
      // A subtle spread across each line avoids pinning a volley to one ear.
      pan.pan.value = (slot < 4 ? -0.24 : 0.24) + ((slot % 4) - 1.5) * 0.064;
      node.connect(gain).connect(pan).connect(bus);
      playing.add(node);
      node.onended = () => {
        playing.delete(node);
        node.disconnect();
        gain.disconnect();
        pan.disconnect();
      };
      node.start(start, offset);
      node.stop(start + length);
    }
    if (theme) {
      const key = 2 * theme.key + Number(hit);
      let clip = accents.get(key);
      if (!clip) {
        const data = phrase(theme, hit);
        clip = ctx.createBuffer(1, data.length, rate);
        clip.getChannelData(0).set(data);
        if (accents.size >= 40) accents.delete(accents.keys().next().value!);
        accents.set(key, clip);
      }
      emit(clip, actor, hit ? 0.28 : 0.19, 1);
    }
    const contacts = new Map<number, number>();
    for (const { sound, slot, level } of events) {
      const recorded = bank.take(sound);
      const gear = ["plate", "mail", "cloth", "scales", "leather"].includes(
        sound,
      );
      const paired = gear && contacts.has(slot);
      if (!contacts.has(slot)) contacts.set(slot, Math.min(5, contacts.size));
      const delay =
        (hit ? contacts.get(slot)! * (speed >= 4 ? 0.005 : 0.012) : 0) +
        (paired ? 0.009 : 0);
      if (recorded) {
        const { buffer, offset, duration } = recorded;
        const weight = paired ? 0.55 : hit ? 1 : 0.74;
        emit(
          buffer,
          slot,
          level * weight,
          0.955 + Math.random() * 0.078,
          offset,
          duration,
          delay,
        );
        continue;
      }
      let buffer = samples.get(sound);
      if (!buffer) {
        const data = synth(sound);
        buffer = ctx.createBuffer(1, data.length, rate);
        buffer.getChannelData(0).set(data);
        samples.set(sound, buffer);
      }
      emit(
        buffer,
        slot,
        level,
        0.94 + Math.random() * 0.12,
        0,
        buffer.duration,
        delay,
      );
    }
    if (defeated !== undefined) {
      const fall = bank.take("fall");
      if (fall)
        emit(
          fall.buffer,
          defeated,
          0.65,
          0.92,
          fall.offset,
          fall.duration,
          0.013,
        );
    }
  }
  function stop() {
    for (const node of playing) node.stop();
    playing.clear();
  }
  return { play, stop, warm: bank.warm };
}
