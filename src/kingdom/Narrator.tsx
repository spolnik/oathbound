import { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { names } from "../game";
import { getVolume, storyAudio } from "../music";
import { recording, spokenPassage } from "./reading";

const preference = "oathbound.narration";
function enabled() {
  try {
    return localStorage.getItem(preference) !== "off";
  } catch {
    return true;
  }
}
type Status =
  "loading" | "speaking" | "paused" | "finished" | "failed" | "ready";

// One player per page. The audio clock pauses with the game's mixer when
// the tab is hidden. Abandon both slow downloads and late decoder callbacks.
function read(
  urls: string[],
  status: (s: Status) => void,
  progress: HTMLDivElement,
) {
  const mix = storyAudio();
  if (!mix) {
    status("ready");
    return;
  }
  const { output, duck } = mix;
  const ctx = output.context;
  const controller = new AbortController();
  const { signal } = controller;
  let clips: AudioBuffer[] = [];
  let source: AudioBufferSourceNode | undefined;
  let index = 0,
    offset = 0,
    start = 0,
    elapsed = 0,
    length = 0,
    timer = 0;
  function stop() {
    window.clearInterval(timer);
    if (!source) return;
    source.onended = null;
    source.stop();
    source.disconnect();
    source = undefined;
    duck(false);
  }
  function speak() {
    const buffer = clips[index];
    source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(output);
    source.onended = () => {
      if (!source || signal.aborted) return;
      source.onended = null;
      source.disconnect();
      source = undefined;
      window.clearInterval(timer);
      elapsed += buffer.duration;
      offset = 0;
      if (++index < clips.length) speak();
      else {
        duck(false);
        progress.style.transform = "scaleX(1)";
        status("finished");
      }
    };
    start = ctx.currentTime + 0.14 - offset;
    duck(true);
    source.start(start + offset, offset);
    status("speaking");
    timer = window.setInterval(() => {
      progress.style.transform =
        "scaleX(" +
        Math.min(1, (elapsed + Math.max(0, ctx.currentTime - start)) / length) +
        ")";
    }, 100);
  }
  status("loading");
  progress.style.transform = "scaleX(0)";
  void Promise.all(
    urls.map(async (url) => {
      const response = await fetch(url, { signal });
      if (!response.ok) throw Error(response.statusText);
      return ctx.decodeAudioData(await response.arrayBuffer());
    }),
  )
    .then((buffers) => {
      if (signal.aborted) return;
      clips = buffers;
      length = clips.reduce((n, clip) => n + clip.duration, 0);
      if (ctx.state === "running" || document.hidden) speak();
      else {
        // Cached lines can decode before the first click finishes unlocking audio.
        // Leave Play available if the browser still requires a gesture.
        status("ready");
        function unlocked() {
          if (ctx.state !== "running" || signal.aborted) return;
          ctx.removeEventListener("statechange", unlocked);
          speak();
        }
        ctx.addEventListener("statechange", unlocked, { signal });
      }
    })
    .catch(() => {
      if (!signal.aborted) {
        stop();
        status("failed");
      }
    });
  return {
    toggle() {
      if (source) {
        offset = Math.max(0, ctx.currentTime - start);
        stop();
        status("paused");
      } else if (clips.length) {
        storyAudio();
        if (index === clips.length) {
          index = 0;
          elapsed = 0;
        }
        speak();
      }
    },
    close() {
      controller.abort();
      stop();
    },
  };
}

export function Narrator({
  passages,
  speaker,
}: {
  passages: string[];
  speaker?: number;
}) {
  const [on, setOn] = useState(enabled);
  const [status, setStatus] = useState<Status>("loading");
  const [attempt, retry] = useState(0);
  const progress = useRef<HTMLDivElement>(null);
  const player = useRef<ReturnType<typeof read>>(undefined);
  const urls = passages
    .map((text, i) =>
      recording(spokenPassage(text), i === 0 ? speaker : undefined),
    )
    .join(" ");
  const muted = !getVolume();
  useEffect(() => {
    if (!on || muted) return;
    player.current = read(urls.split(" "), setStatus, progress.current!);
    return () => {
      player.current?.close();
      player.current = undefined;
    };
  }, [urls, on, attempt, muted]);
  function toggle() {
    try {
      localStorage.setItem(preference, on ? "off" : "on");
    } catch {
      /* This scene only. */
    }
    setOn(!on);
  }
  const speaking = status === "speaking";
  const label =
    status === "failed"
      ? "Retry narration"
      : status === "finished"
        ? "Replay narration"
        : speaking
          ? "Pause narration"
          : status === "paused"
            ? "Resume narration"
            : "Play narration";
  const toggleLabel = on ? "Mute narrator" : "Enable narrator";
  return (
    <div
      className="storyReader"
      data-speaker={speaker ?? "narrator"}
      data-state={muted ? "silent" : on ? status : "muted"}
    >
      {muted ? (
        <span>
          <VolumeX size={16} />
          Game muted
        </span>
      ) : (
        <>
          {on && (
            <button
              type="button"
              aria-label={label}
              title={label}
              disabled={status === "loading"}
              onClick={() => {
                if (status === "failed" || status === "ready") {
                  storyAudio();
                  retry((n) => n + 1);
                } else player.current?.toggle();
              }}
            >
              {speaking ? (
                <Pause size={15} />
              ) : status === "finished" || status === "failed" ? (
                <RotateCcw size={15} />
              ) : (
                <Play size={15} />
              )}
              {status === "failed"
                ? "Retry"
                : status === "finished"
                  ? "Replay"
                  : status === "loading"
                    ? "Loading…"
                    : speaker === undefined
                      ? "Narrator"
                      : passages.length > 1
                        ? "Court"
                        : names[speaker]}
            </button>
          )}
          <button
            type="button"
            aria-label={toggleLabel}
            title={toggleLabel}
            onClick={toggle}
          >
            {on ? (
              <Volume2 size={16} />
            ) : (
              <>
                <VolumeX size={16} />
                Voices off
              </>
            )}
          </button>
        </>
      )}
      {on && !muted && (
        <div className="readingTime" ref={progress} aria-hidden />
      )}
    </div>
  );
}
