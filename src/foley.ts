import clips from "./foleyClips.json" with { type: "json" };

export type Foley = keyof typeof clips;
export const sampleRate = 32000;
const [last, size] = clips.fall.at(-1)!;
export const bankLength = (last + size + 2048) / sampleRate;

// One cacheable asset for all the takes. Never wait for a download on the
// animation clock, and never play a hit retroactively when loading finishes.
export function foleyBank(ctx: AudioContext) {
  let bank: AudioBuffer | undefined,
    loading = false,
    attempts = 0,
    retryAt = 0;
  const previous = new Map<Foley, number>();
  async function warm() {
    if (bank || loading || attempts >= 3 || performance.now() < retryAt) return;
    loading = true;
    attempts++;
    const abort = new AbortController();
    const timeout = setTimeout(() => abort.abort(), 9000);
    try {
      const response = await fetch(
        new URL("./battle-foley.mp3", import.meta.url),
        { signal: abort.signal, cache: attempts === 1 ? "default" : "reload" },
      );
      if (!response.ok) throw new Error("Missing battle sounds");
      const buffer = await ctx.decodeAudioData(await response.arrayBuffer());
      if (Math.abs(buffer.duration - bankLength) < 0.09) bank = buffer;
    } catch {
      // Fall back to the built-in synthesis, even with no network or MP3 decoder.
    } finally {
      retryAt = performance.now() + 1200 * attempts;
      clearTimeout(timeout);
      loading = false;
    }
  }
  function take(sound: string) {
    if (!bank || !Object.hasOwn(clips, sound)) return;
    const name = sound as Foley,
      options = clips[name];
    const prev = previous.get(name);
    const index =
      prev === undefined
        ? Math.floor(Math.random() * options.length)
        : (prev + 1 + Math.floor(Math.random() * (options.length - 1))) %
          options.length;
    previous.set(name, index);
    const [start, length] = options[index];
    return {
      buffer: bank,
      offset: start / sampleRate,
      duration: length / sampleRate,
    };
  }
  return { warm, take };
}

// Shorter releases keep the next movement audible without speeding up or
// pitching up the recordings. Leave room for voices and orchestral attacks.
export function envelope(speed: number, impact: boolean) {
  const fast = speed >= 4;
  return {
    level: fast ? 0.74 : speed >= 2 ? 0.9 : 1,
    tail: impact
      ? fast
        ? 0.29
        : speed >= 2
          ? 0.57
          : 1.55
      : fast
        ? 0.14
        : speed >= 2
          ? 0.28
          : 0.63,
  };
}
