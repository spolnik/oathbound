// The animation clock calls each cue at the physical event, even on slow GPUs.
export function vowAudio(
  ctx: AudioContext,
  output: AudioNode,
  room: AudioNode,
  air: AudioBuffer,
  meadow: GainNode,
) {
  let bus: GainNode | undefined;
  function stop() {
    if (!bus) return;
    const tail = bus;
    bus = undefined;
    tail.gain.setTargetAtTime(0, ctx.currentTime, 0.045);
    setTimeout(() => tail.disconnect(), 300);
    meadow.gain.setTargetAtTime(1, ctx.currentTime, 0.19);
  }
  function cue(event: "rise" | "open" | "step" | "crown", rank = 0) {
    if (!bus) {
      bus = ctx.createGain();
      bus.connect(output);
      bus.connect(room);
      meadow.gain.setTargetAtTime(0.14, ctx.currentTime, 0.12);
    }
    const now = ctx.currentTime;
    function envelope(
      node: AudioNode,
      delay: number,
      attack: number,
      length: number,
      peak: number,
    ) {
      const gain = ctx.createGain(),
        time = now + delay;
      gain.gain.setValueAtTime(0, time);
      gain.gain.linearRampToValueAtTime(peak, time + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + length);
      node.connect(gain).connect(bus!);
    }
    function note(
      f: number,
      end: number,
      peak: number,
      length: number,
      attack = 0.004,
      delay = 0,
    ) {
      const o = ctx.createOscillator();
      o.frequency.setValueAtTime(f, now + delay);
      o.frequency.exponentialRampToValueAtTime(
        end,
        now + delay + length * 0.48,
      );
      envelope(o, delay, attack, length, peak);
      o.start(now + delay);
      o.stop(now + delay + length);
    }
    function wind(
      from: number,
      to: number,
      peak: number,
      duration: number,
      attack: number,
    ) {
      const source = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter();
      source.buffer = air;
      filter.type = "bandpass";
      filter.Q.value = 0.75;
      filter.frequency.setValueAtTime(from, now);
      filter.frequency.exponentialRampToValueAtTime(to, now + duration * 0.83);
      envelope(source.connect(filter), 0, attack, duration, peak);
      source.start(now, 1, duration);
    }
    if (event === "rise") {
      wind(120, 3800, 0.27, 1.88, 1.65);
      note(39, 73, 0.22, 1.95, 1.56);
      [146.83, 220, 293.66, 440, 587.33].forEach((f, i) =>
        note(f * 0.985, f, 0.068, 1.68 - i * 0.19, 0.39, i * 0.19),
      );
    } else if (event === "open") {
      wind(165, 2400, 0.24, 1.1, 0.36);
      note(73.42, 110, 0.21, 1.43, 0.17);
      [293.66, 440, 587.33, 880, 1174.66, 1760].forEach((hz, i) => {
        note(hz, hz, 0.086 / (1 + i * 0.36), 1.85, 0.024, 0.044 * i);
        note(hz * 2.013, hz * 2, 0.021, 1.15, 0.016, 0.044 * i);
      });
    } else {
      const solo = event === "crown";
      note(132, 41, solo ? 0.46 : 0.2, 0.88);
      wind(640, 90, solo ? 0.5 : 0.23, 0.74, 0.012);
      if (solo)
        [146.83, 220, 293.66, 369.99, 440, 587.33, 880, 1174.66]
          .slice(0, 4 + rank)
          .forEach((f, i) => {
            note(f, f, i < 4 ? 0.097 : 0.054, 2.52, 0.04, 0.055 * i);
            note(f * 2.002, f * 2, 0.021, 1.52, 0.01, 0.055 * i);
          });
    }
  }
  return { cue, stop };
}
