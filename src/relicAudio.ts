// A low hammered impact, the ringing metal and a short answering chord.
// Every source shares the player's master gain and a cancellable tail.
export function ringRelic(
  ctx: BaseAudioContext,
  output: AudioNode,
  key: string,
) {
  const bus = ctx.createGain(),
    start = ctx.currentTime;
  bus.connect(output);
  const pitch =
    key === "ashes"
      ? 146.83
      : key === "coalheart" || key === "sunderspark"
        ? 196
        : key === "signet" || key === "reliquary"
          ? 293.66
          : 246.94;
  const sources: OscillatorNode[] = [];
  function note(
    dt: number,
    hz: number,
    volume: number,
    duration: number,
    drop = 1,
  ) {
    const voice = ctx.createOscillator(),
      gain = ctx.createGain(),
      at = start + dt;
    voice.frequency.setValueAtTime(hz * drop, at);
    voice.frequency.exponentialRampToValueAtTime(hz, at + 0.096);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume, at + 0.009);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    voice.connect(gain).connect(bus);
    voice.start(at);
    voice.stop(at + duration + 0.01);
    sources.push(voice);
  }
  note(0, 58, 0.38, 0.93, 2.4);
  note(0.014, 87, 0.16, 0.86, 1.53);
  for (const [ratio, volume, length] of [
    [1, 0.14, 2.9],
    [2.011, 0.086, 1.87],
    [3.82, 0.051, 1.15],
    [5.47, 0.038, 0.61],
    [8.93, 0.031, 0.25],
    [12.35, 0.018, 0.13],
  ])
    note(0.065, pitch * ratio, volume, length);
  note(0.32, pitch * 1.5, 0.098, 2.1);
  note(0.51, pitch * 2, 0.087, 2.15);
  note(0.62, pitch * 3, 0.046, 1.73);
  note(0.625, pitch * 3.012, 0.042, 1.78);
  let live = sources.length,
    stopping = false;
  for (const source of sources)
    source.onended = () => {
      if (--live === 0) bus.disconnect();
    };
  return () => {
    if (stopping || !live || ctx.state === "closed") return;
    stopping = true;
    bus.gain.setTargetAtTime(0, ctx.currentTime, 0.018);
    for (const s of sources) s.stop(ctx.currentTime + 0.085);
  };
}
