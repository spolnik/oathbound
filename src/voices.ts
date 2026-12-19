// Decode only the lines that are actually heard. One voice channel keeps
// fast battles intelligible. A gallery audition can interrupt the last take.
export function voiceMixer(ctx: AudioContext, output: AudioNode) {
  const clips = new Map<string, AudioBuffer>();
  const level = ctx.createGain();
  level.gain.value = 0.78;
  level.connect(output);
  let token = 0,
    next = 0,
    current: AudioBufferSourceNode | undefined;
  function stop() {
    token++;
    current?.stop();
    current = undefined;
    next = 0;
  }
  async function play(id: number, take: number, audition = false) {
    if (!audition && ctx.currentTime < next) return;
    stop();
    const request = token;
    next = ctx.currentTime + 1.4;
    const url = `/voices/${id}-${take}.mp3`;
    try {
      let clip = clips.get(url);
      if (!clip) {
        const response = await fetch(url);
        if (!response.ok) throw Error(response.statusText);
        clip = await ctx.decodeAudioData(await response.arrayBuffer());
        clips.set(url, clip);
      }
      if (request !== token || document.hidden) return;
      const source = ctx.createBufferSource();
      current = source;
      source.buffer = clip;
      source.connect(level);
      source.start();
      next = Math.max(next, ctx.currentTime + clip.duration + 0.08);
    } catch {
      // A missing recording or unavailable decoder must never block combat.
      if (request === token) stop();
    }
  }
  return { play, stop };
}
