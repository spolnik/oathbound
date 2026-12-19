import { timbres, type Motif } from "./motifs";

// A short phrase per skill. Transients follow the animation clock while
// resonance and pitched tails play at their natural rate on every speed.
export function phrase(m: Motif, hit: boolean) {
  const rate = 32000;
  const { key, kind, notes } = m;
  const bass =
    timbres[kind][1] *
    2 ** ((((key * 7) % 13) - 6 + (hit ? -5 : 0) + key * 0.002) / 12);
  const metal = ["wall", "chains", "slash", "fangs", "ward"].includes(kind);
  const song = [
    "bells",
    "light",
    "wings",
    "tide",
    "sight",
    "frost",
    "crown",
  ].includes(kind);
  const air = ["gust", "dust", "rain", "venom", "thorn"].includes(kind);
  const size = hit ? (song ? 1.12 : 0.72) : 0.46;
  const data = new Float32Array(Math.round(rate * size));
  let seed = key + 1,
    low = 0,
    last = 0;
  for (let j = 0; j < data.length; j++) {
    const t = j / rate,
      p = t / size;
    const noise =
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2147483648 - 1;
    low += (noise - low) * (0.028 + 0.06 * Math.sin(p * 3) ** 2);
    const grit = noise - last;
    last = noise;
    let out = 0;
    for (let n = 0; n < 3; n++) {
      const a = t - n * (hit ? 0.043 : 0.071) * (1 + (key % 5) * 0.08);
      if (a <= 0) continue;
      const f = bass * 2 ** (notes[n] / 12);
      const w = 2 * Math.PI * f;
      const ramp = Math.min(1, a * (metal ? 850 : 110));
      if (song) {
        const shimmer = 0.006 * Math.sin(33 * a);
        const phase = w * a + shimmer;
        out +=
          ramp *
          (Math.sin(phase) +
            0.43 * Math.sin(2.01 * phase) +
            0.23 * Math.sin((3.6 + 0.02 * m.rays) * phase)) *
          Math.exp(-a * 4.2) *
          0.24;
      } else if (metal) {
        out +=
          (Math.sin(w * a * 2.7) +
            0.63 * Math.sin(w * a * 5.15) +
            0.48 * Math.sin(w * a * 7.31) +
            0.39 * grit) *
          ramp *
          Math.exp(-a * (10 + n * 4)) *
          0.31;
      } else if (air) {
        const pulse = Math.sin(a * 23 + key) ** 2;
        out +=
          (0.8 * low + 0.06 * grit + 0.077 * Math.sin(w * a * (1 + 0.48 * a))) *
          ramp *
          pulse *
          Math.exp(-a * 3.1);
      } else {
        const pitch =
          w * (a + (hit ? 0.009 * (1 - Math.exp(-a * 150)) : 0.37 * a * a));
        out +=
          (0.56 * Math.sin(pitch) +
            low * 1.95 +
            0.13 * Math.sin(pitch * 1.49)) *
          ramp *
          Math.exp(-a * (hit ? 6 : 5));
      }
    }
    if (kind === "fire" || kind === "storm" || kind === "venom")
      out += grit * 0.12 * Math.sin(p * 31) ** 14;
    data[j] = Math.tanh(out) * Math.min(1, (1 - p) * 9, p * 100);
  }
  return data;
}
