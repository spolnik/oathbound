import { hoofMixer } from "./hoofbeats";
import type { Ground } from "./kingdom/land";
import { vowAudio } from "./vowAudio";
import { kit } from "./abilities";
import { motif } from "./motifs";
import { battleMixer, cues, finishingBlow } from "./battleAudio";
import type { Frame } from "./combat";

import { ringRelic } from "./relicAudio";
import { orchestralScore } from "./score";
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
  if (on && volume) void player?.effects.warm();
}
function soundscape(ctx: AudioContext) {
  const gain = ctx.createGain();
  gain.gain.value = 0;
  gain.connect(ctx.destination);
  // Keep the master volume and chronicler ducking common to both cues.
  const background = ctx.createGain();
  background.connect(gain);
  const underscore = ctx.createGain();
  underscore.connect(background);
  const meadow = ctx.createGain();
  meadow.connect(underscore);
  const score = orchestralScore(ctx, underscore, meadow, fighting);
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
  // Short stereo reflections soften the ceremony and distant birds.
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
    volume.gain.value = level * 0.48;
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
      const pitch = voice(t, root * from, 0.039, length, 0.006, pan);
      pitch.setValueAtTime(root * from, t);
      pitch.exponentialRampToValueAtTime(root * to, t + length * 0.58);
      pitch.exponentialRampToValueAtTime(root * 0.86, t + length);
    }
  }
  // Keep the wind and distant birds on the meadow bus. Their timing is
  // independent of the score so they don't repeat on the musical loop.
  let next = ctx.currentTime + 2;
  function schedule() {
    if (next < ctx.currentTime + 1) {
      next = Math.max(next, ctx.currentTime + 0.05);
      birds(next);
      next += 8 + Math.random() * 15;
    }
  }
  const timer = window.setInterval(schedule, 420);
  const effects = battleMixer(ctx, gain, space);
  if (fighting) void effects.warm();
  return {
    ctx,
    battle: score.battle,
    retry: score.retry,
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
    vows: vowAudio(ctx, gain, space, air, underscore),
    voices: voiceMixer(ctx, gain),
    hoof: hoofMixer(ctx, gain),
    effects,
    volume(value: number) {
      gain.gain.setTargetAtTime(value / 100, ctx.currentTime, 0.075);
    },
    stop() {
      window.clearInterval(timer);
      score.stop();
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
  phase: "release" | "impact" | "landing",
  speed: number,
) {
  if (!player || !volume || document.hidden || player.ctx.state !== "running")
    return;
  if (phase === "landing") {
    const slot = finishingBlow(frame);
    if (slot !== undefined)
      player.effects.play(
        [{ sound: "landing", slot, level: 0.93 }],
        undefined,
        frame.actor,
        true,
        speed,
        slot,
      );
    return;
  }
  if (speed === 1 && phase === "release" && frame.skill?.cooldown)
    void player.voices.play(ids[frame.actor], frame.skill.effect ? 1 : 0);
  player.effects.play(
    cues(ids, frame, phase),
    motif(ids[frame.actor], frame.skill),
    frame.actor,
    phase === "impact",
    speed,
  );
}
let stopRelic: (() => void) | undefined;
export function treasureCue(key: string) {
  stopRelic?.();
  stopRelic = undefined;
  if (!volume || document.hidden || player?.ctx.state !== "running") return;
  return (stopRelic = ringRelic(player.ctx, player.story.output, key));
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
    stopRelic?.();
    stopRelic = undefined;
    player?.vows.stop();
    if (player) void player.ctx.suspend().catch(() => {});
  } else play();
}
function visibility() {
  if (player) sync();
}
function unlock() {
  if (player?.ctx.state !== "running") play();
  else player.retry();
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
