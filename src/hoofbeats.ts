import type { Ground } from "./kingdom/land";
export const trotRate = 12.7;
const tau = Math.PI * 2;
// A diagonal pair lands together at a trot. The lighter shoe lands just after
// the weight-bearing hoof. Stone carries the heel click, boards resonate longer.
export function hoofSample(surface: Ground, variation: number, rate: number) {
  const timber = surface === "bridge",
    hard = timber || surface === "road";
  const data = new Float32Array(Math.round(rate * 0.223));
  let seed = 1273 + variation * 8221;
  const tone = 1 + [0.01, -0.065, 0.047, -0.021][variation % 4];
  for (const [offset, weight, pitch] of [
    [0, 1, tone],
    [0.038 + 0.004 * variation, 0.61, tone * 1.24],
  ]) {
    let low = 0;
    for (let j = Math.round(offset * rate), i = 0; j < data.length; j++, i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const noise = seed / 2147483648 - 1;
      low += (noise - low) * 0.22;
      const t = i / rate,
        x = t * tau * pitch;
      const thud =
        Math.sin(x * (91 + 72 * Math.exp(-t * 81))) * 0.32 * Math.exp(-t * 39);
      const shoe =
        (0.35 * Math.sin(x * 455) +
          0.23 * Math.sin(x * 773) +
          0.34 * (noise - low)) *
        Math.exp(-t * 123);
      const dirt = (low * 1.3 + noise * 0.048) * Math.exp(-t * 37);
      const ring = timber
        ? 0.21 * Math.sin(x * 184) * Math.exp(-t * 23) +
          0.14 * Math.sin(x * 338) * Math.exp(-t * 43)
        : 0;
      const strike =
        thud + ring + shoe * (hard ? 0.78 : 0.16) + dirt * (hard ? 0.55 : 1);
      data[j] += weight * Math.min(1, t * 1250) * strike;
    }
  }
  return data.map((value) => 0.9 * Math.tanh(value));
}
export function hoofMixer(ctx: AudioContext, gain: AudioNode) {
  const cache = new Map<string, AudioBuffer>();
  return (ground: Ground, index: number, rival: boolean) => {
    const variant = index % 4,
      key = ground + variant;
    let buffer = cache.get(key);
    if (!buffer) {
      const track = hoofSample(ground, variant, ctx.sampleRate);
      buffer = ctx.createBuffer(1, track.length, ctx.sampleRate);
      buffer.copyToChannel(track, 0);
      cache.set(key, buffer);
    }
    const source = ctx.createBufferSource(),
      volume = ctx.createGain();
    source.buffer = buffer;
    volume.gain.value = (rival ? 0.47 : 0.87) * (index % 2 ? 0.85 : 1);
    source.connect(volume).connect(gain);
    source.start();
  };
}
