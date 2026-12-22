// Stream both arrangements through the game's mixer. Keeping a playhead per
// cue avoids replaying the opening bars after every short encounter.
export function orchestralScore(
  ctx: AudioContext,
  background: AudioNode,
  meadow: GainNode,
  initial: boolean,
) {
  let fighting = initial,
    disposed = false;
  function cue(path: string, combat: boolean, level: number) {
    const media = new Audio();
    media.loop = true;
    media.preload = "none";
    const bus = ctx.createGain();
    bus.gain.value = 0;
    ctx.createMediaElementSource(media).connect(bus).connect(background);
    let timer: number | undefined,
      attempts = 0;
    const active = () =>
      !disposed && combat === fighting && ctx.state === "running";
    const fade = (target: number) =>
      bus.gain.setTargetAtTime(target, ctx.currentTime, 0.19);
    function start() {
      if (!active()) return;
      if (!media.src || media.error) media.src = path;
      if (media.paused)
        void media.play().catch(() => {
          // A gesture may be required. The next click or key retries playback.
        });
      else if (media.readyState >= 2) fade(level);
    }
    media.onplaying = () => {
      if (active()) {
        attempts = 0;
        fade(level);
      }
    };
    media.onerror = () => {
      fade(0);
      if (!active() || attempts >= 2) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(start, 900 * ++attempts);
    };
    function sync() {
      window.clearTimeout(timer);
      if (active()) {
        start();
      } else {
        fade(0);
        if (ctx.state !== "running") media.pause();
        else timer = window.setTimeout(() => media.pause(), 1150);
      }
    }
    function stop() {
      window.clearTimeout(timer);
      media.onplaying = media.onerror = null;
      media.pause();
      media.removeAttribute("src");
      media.load();
      bus.disconnect();
    }
    return {
      sync,
      stop,
      retry() {
        if (active() && media.paused && !media.error) start();
      },
    };
  }
  const road = cue("/the-long-road.mp3", false, 0.72);
  const gates = cue("/the-broken-gate.mp3", true, 0.62);
  function sync() {
    if (disposed) return;
    meadow.gain.setTargetAtTime(fighting ? 0 : 1, ctx.currentTime, 0.19);
    road.sync();
    gates.sync();
  }
  ctx.addEventListener("statechange", sync);
  sync();
  return {
    battle(on: boolean) {
      fighting = on;
      sync();
    },
    retry() {
      road.retry();
      gates.retry();
    },
    stop() {
      disposed = true;
      ctx.removeEventListener("statechange", sync);
      road.stop();
      gates.stop();
    },
  };
}
