import { hoofMixer } from "./hoofbeats";
import type { Ground } from "./kingdom/land";
import { vowAudio } from "./vowAudio";
import { kit } from "./abilities";
import { motif } from "./motifs";
import { battleMixer, cues } from "./battleAudio";
import type { Frame } from "./combat";

// A slow modal air in 6/8. Notes are MIDI pitches, each bar has six
// quavers. Schedule against the audio clock so rendering can't skew the beat.
const score = [
  [50, 57, 62, 65, 69, 67],
  [48, 55, 60, 64, 67, 0],
  [43, 50, 59, 62, 69, 67],
  [50, 57, 62, 65, 64, 0],
  [46, 53, 58, 62, 65, 69],
  [48, 55, 60, 67, 64, 0],
  [45, 52, 57, 60, 64, 62],
  [50, 57, 62, 0, 57, 0],
  [50, 57, 65, 69, 72, 74],
  [53, 60, 65, 69, 67, 0],
  [48, 55, 60, 64, 67, 72],
  [43, 50, 59, 62, 64, 0],
  [46, 53, 62, 65, 69, 67],
  [48, 55, 64, 67, 69, 72],
  [45, 52, 60, 64, 62, 0],
  [50, 57, 62, 0, 0, 0],
];
const beat = 0.48;
const hz = (note: number) => 440 * 2 ** ((note - 69) / 12);
const key = "oathbound.sound";
function readVolume() {
  try {
    const n = Number(localStorage.getItem(key) ?? 38);
    if (Number.isFinite(n) && n >= 0 && n <= 100) return n;
  } catch {
    /* Storage is optional for sound. */
  }
  return 38;
}

import { voiceMixer } from "./voices";
let fighting = false;
export function battleScore(on: boolean) {
  fighting = on;
  player?.battle(on);
}
function soundscape(ctx: AudioContext) {
  const gain = ctx.createGain();
  gain.gain.value = 0;
  gain.connect(ctx.destination);
  const meadow = ctx.createGain(),
    march = ctx.createGain();
  // Lower just the underscore while the chronicler is speaking.
  const background = ctx.createGain();
  background.connect(gain);
  meadow.connect(background);
  march.connect(background);
  march.gain.value = 0;
  let track: Promise<AudioBuffer> | undefined;
  let source: AudioBufferSourceNode | undefined;
  let revision = 0;
  function battle(on: boolean) {
    const token = ++revision;
    const fade = (level: number) => {
      meadow.gain.setTargetAtTime(1 - level, ctx.currentTime, 0.18);
      march.gain.setTargetAtTime(0.62 * level, ctx.currentTime, 0.15);
    };
    if (!on) {
      fade(0);
      source?.stop(ctx.currentTime + 0.85);
      source = undefined;
      return;
    }
    track ??= fetch("/iron-gates.mp3")
      .then((res) => res.arrayBuffer())
      .then((bytes) => ctx.decodeAudioData(bytes));
    void track
      .then((buffer) => {
        if (token !== revision || ctx.state === "closed" || source) return;
        source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        source.connect(march);
        source.start();
        fade(1);
      })
      .catch(() => {
        track = undefined;
      });
  }
  if (fighting) battle(true);
  const noise = (seconds: number, decay: number) => {
    const buffer = ctx.createBuffer(
      2,
      Math.floor(ctx.sampleRate * seconds),
      ctx.sampleRate,
    );
    for (let i = 0; i < 2; i++) {
      const channel = buffer.getChannelData(i);
      for (let j = 0; j < channel.length; j++)
        channel[j] =
          (Math.random() * 2 - 1) * (1 - j / channel.length) ** decay;
    }
    return buffer;
  };
  // Short stereo reflections soften the plucked strings and distant birds.
  const space = ctx.createConvolver();
  space.buffer = noise(2.8, 3);
  const wet = ctx.createGain();
  wet.gain.value = 0.38;
  space.connect(wet).connect(background);

  meadow.connect(space);
  const air = noise(6, 0);
  for (const [center, rate, depth, level] of [
    [320, 0.068, 135, 0.19],
    [1750, 0.113, 380, 0.027],
    [4300, 0.093, 700, 0.009],
  ]) {
    const source = ctx.createBufferSource();
    source.buffer = air;
    source.loop = true;
    const wind = ctx.createBiquadFilter();
    wind.type = "bandpass";
    wind.frequency.value = center;
    wind.Q.value = 0.72;
    const swell = ctx.createOscillator(),
      amount = ctx.createGain();
    swell.frequency.value = rate;
    amount.gain.value = depth;
    swell.connect(amount).connect(wind.frequency);
    swell.start();
    const volume = ctx.createGain();
    volume.gain.value = level;
    source.connect(wind).connect(volume).connect(meadow);
    source.start(0, Math.random() * 5);
  }
  function voice(
    at: number,
    freq: number,
    attack: number,
    duration: number,
    level: number,
    pan: number,
  ) {
    const tone = ctx.createOscillator(),
      env = ctx.createGain(),
      stereo = ctx.createStereoPanner();
    stereo.pan.value = pan;
    tone.frequency.value = freq;
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(level, at + attack);
    env.gain.exponentialRampToValueAtTime(0.00001, at + duration);
    tone.connect(env).connect(stereo);
    stereo.connect(meadow);
    tone.start(at);
    tone.stop(at + duration + 0.01);
    return tone.frequency;
  }
  function birds(at: number) {
    const pan = Math.random() * 1.5 - 0.75;
    const root = 1660 + Math.random() * 680;
    for (const [start, from, to, length] of [
      [0, 1, 1.35, 0.24],
      [0.24, 1.23, 0.84, 0.18],
      [0.43, 0.93, 1.24, 0.23],
    ]) {
      const t = at + start;
      const pitch = voice(t, root * from, 0.039, length, 0.011, pan);
      pitch.setValueAtTime(root * from, t);
      pitch.exponentialRampToValueAtTime(root * to, t + length * 0.58);
      pitch.exponentialRampToValueAtTime(root * 0.86, t + length);
    }
  }
  let bar = 0,
    next = ctx.currentTime + 0.06;
  function schedule() {
    if (next < ctx.currentTime) next = ctx.currentTime + 0.04;
    while (next < ctx.currentTime + 1) {
      const notes = score[bar % score.length];
      // Long, very slightly detuned bowed bass and fifth.
      for (const [interval, pan] of [
        [-12, -0.22],
        [-5, 0.18],
      ]) {
        const f = hz(notes[0] + interval);
        voice(next, f, 0.9, 6.6, 0.057, pan);
        voice(next, f * 1.003, 1.15, 6, 0.034, -pan);
      }
      notes.forEach((note, i) => {
        if (!note || (bar % 32 >= 16 && i === 2)) return;
        const t = next + i * beat;
        const pan = i % 2 ? 0.28 : -0.24;
        const level = i === 0 ? 0.104 : i === 3 ? 0.081 : 0.058;
        for (const [multiple, amp, tail] of [
          [1, 1, 3.8],
          [2.001, 0.32, 1.9],
          [3.005, 0.13, 1.12],
          [4.01, 0.058, 0.64],
        ]) {
          voice(t, hz(note) * multiple, 0.012, tail, amp * level, pan);
        }
      });
      if (bar % 4 === 0) birds(next + 0.65 + Math.random() * 0.95);
      if (bar % 4 === 2 && Math.random() < 0.48) birds(next + 1.6);
      next += 6 * beat;
      bar++;
    }
  }
  schedule();
  const timer = window.setInterval(schedule, 420);
  return {
    ctx,
    battle,
    story: {
      output: gain,
      duck(active: boolean) {
        background.gain.setTargetAtTime(
          active ? 0.26 : 1,
          ctx.currentTime,
          active ? 0.07 : 0.3,
        );
      },
    },
    vows: vowAudio(ctx, gain, space, air, meadow),
    voices: voiceMixer(ctx, gain),
    hoof: hoofMixer(ctx, gain),
    effects: battleMixer(ctx, gain, space),
    volume(value: number) {
      gain.gain.setTargetAtTime(value / 100, ctx.currentTime, 0.075);
    },
    stop() {
      window.clearInterval(timer);
      void ctx.close();
    },
  };
}

let volume = readVolume(),
  previous = volume || 38;
let player: ReturnType<typeof soundscape> | undefined;
export function playHoofbeat(surface: Ground, beat: number, rival: boolean) {
  if (!volume || document.hidden || player?.ctx.state !== "running") return;
  player.hoof(surface, beat, rival);
}
export function playBattleAudio(
  ids: number[],
  frame: Frame,
  phase: "release" | "impact",
  speed: number,
) {
  if (!player || !volume || document.hidden || player.ctx.state !== "running")
    return;
  if (speed === 1 && phase === "release" && frame.skill?.cooldown)
    void player.voices.play(ids[frame.actor], frame.skill.effect ? 1 : 0);
  player.effects.play(
    cues(ids, frame, phase),
    motif(ids[frame.actor], frame.skill),
    frame.actor,
    phase === "impact",
  );
}
export function ceremonyCue(
  event: "rise" | "open" | "step" | "crown" | "stop",
  rank = 0,
) {
  if (event === "stop") {
    player?.vows.stop();
    stopVoice();
  } else if (volume && !document.hidden) player?.vows.cue(event, rank);
}
export function stopBattleAudio() {
  player?.effects.stop();
  stopVoice();
}
export function stopVoice() {
  player?.voices.stop();
}
export function previewVoice(id: number, take: number) {
  if (!volume || document.hidden) return;
  play();
  void player?.voices.play(id, take, true);
}
export function previewSkill(id: number, index: number, hit: boolean) {
  if (!volume || document.hidden) return;
  play();
  const skill = kit(id)[index];
  const event = { actor: 0, skill, change: [0, skill.healing ? 1 : -1] };
  player?.effects.play(
    cues([id, 0], event, hit ? "impact" : "release"),
    motif(id, skill),
    0,
    hit,
  );
}
export function storyAudio() {
  if (!volume || !window.AudioContext) return;
  play();
  return player?.story;
}
export function getVolume() {
  return volume;
}
function play() {
  if (!volume || document.hidden || !window.AudioContext) return;
  try {
    player ??= soundscape(new AudioContext());
    player.volume(volume);
    if (player.ctx.state !== "running")
      void player.ctx.resume().catch(() => {});
  } catch {
    /* Keep the game playable on devices without Web Audio. */
  }
}
export function changeVolume(value?: number) {
  volume = value ?? (volume ? 0 : previous);
  if (volume) previous = volume;
  try {
    localStorage.setItem(key, String(volume));
  } catch {
    /* session only */
  }
  sync();
  return volume;
}
function sync() {
  if (document.hidden || !volume) {
    stopBattleAudio();
    player?.vows.stop();
    if (player) void player.ctx.suspend().catch(() => {});
  } else play();
}
function visibility() {
  if (player) sync();
}
function unlock() {
  if (player?.ctx.state !== "running") play();
}
export function listen() {
  document.addEventListener("click", unlock);
  document.addEventListener("keydown", unlock);
  document.addEventListener("visibilitychange", visibility);
  return () => {
    document.removeEventListener("click", unlock);
    document.removeEventListener("keydown", unlock);
    document.removeEventListener("visibilitychange", visibility);
    player?.stop();
    player = undefined;
  };
}
