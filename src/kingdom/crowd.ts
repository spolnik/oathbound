import { storyAudio } from "../music";
import { randomFor } from "./land";
// A short swell of voices with separate claps and a two-note brass salute.
export function acclamation() {
  const mix = storyAudio();
  if (!mix) return;
  const ctx = mix.output.context,
    start = ctx.currentTime,
    rng = randomFor(88);
  const crowd = ctx.createGain(),
    env = crowd.gain;
  crowd.connect(mix.output);
  env.setValueAtTime(0, start);
  env.linearRampToValueAtTime(0.32, start + 0.32);
  env.exponentialRampToValueAtTime(0.002, start + 3.4);
  const noise = ctx.createBuffer(
    1,
    Math.floor(ctx.sampleRate * 3.5),
    ctx.sampleRate,
  );
  const samples = noise.getChannelData(0);
  for (let n = 0; n < samples.length; n++) samples[n] = (rng() - 0.5) * 0.8;
  const wave = ctx.createBufferSource();
  wave.buffer = noise;
  for (const pitch of [465, 810, 1190, 2060]) {
    const voice = ctx.createBiquadFilter();
    voice.type = "bandpass";
    voice.Q.value = 5;
    voice.frequency.setValueAtTime(pitch * 0.8, start);
    voice.frequency.exponentialRampToValueAtTime(pitch, start + 0.46);
    voice.frequency.linearRampToValueAtTime(pitch * 0.84, start + 2.7);
    wave.connect(voice).connect(crowd);
  }
  wave.start(start);
  for (let j = 0; j < 52; j++) {
    const clap = ctx.createBufferSource(),
      hit = ctx.createGain(),
      t = start + rng() * 2.9;
    clap.buffer = noise;
    hit.gain.setValueAtTime(0.35, t);
    hit.gain.exponentialRampToValueAtTime(0.001, t + 0.069);
    clap.connect(hit).connect(crowd);
    clap.start(t, rng(), 0.074);
  }
  for (const [note, delay] of [
    [196, 0.05],
    [293.66, 0.35],
    [392, 0.35],
  ]) {
    const horn = ctx.createOscillator(),
      breath = ctx.createGain(),
      t = start + delay;
    horn.type = "triangle";
    horn.frequency.setValueAtTime(note * 0.965, t);
    horn.frequency.linearRampToValueAtTime(note, t + 0.075);
    breath.gain.setValueAtTime(0, t);
    breath.gain.linearRampToValueAtTime(0.31, t + 0.1);
    breath.gain.exponentialRampToValueAtTime(0.002, t + delay * 4 + 0.26);
    horn.connect(breath).connect(crowd);
    horn.start(t);
    horn.stop(t + delay * 4 + 0.3);
  }
  wave.onended = () => crowd.disconnect();
  return () => crowd.disconnect();
}
