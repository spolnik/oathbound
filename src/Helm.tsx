import { LoadingBadge } from "./SceneLoading";
import { useEffect, useRef, useState } from "react";
import type { ritual } from "./arena/ritual";

type Props = {
  sequence: number[] | null;
  show: (indices: number[]) => void;
  done: () => void;
  status: "loading" | "ready" | "fallback";
  setStatus: (status: "loading" | "ready" | "fallback") => void;
};
export function Helm({ sequence, show, done, status, setStatus }: Props) {
  const [ready, prepare] = useState<number | null>(null);
  const target = useRef<HTMLCanvasElement>(null);
  const active = useRef<ReturnType<typeof ritual> | null>(null);
  useEffect(() => {
    let disposed = false;
    const canvas = target.current!;
    function fallback() {
      if (disposed) return;
      active.current?.dispose();
      active.current = null;
      setStatus("fallback");
    }
    canvas.addEventListener("webglcontextlost", fallback);
    async function setup() {
      const { loadHelm, ritual } = await import("./arena/ritual");
      const model = await loadHelm();
      if (disposed) return;
      active.current = ritual(canvas, model, show, done);
      setStatus("ready");
    }
    setup().catch(fallback);
    return () => {
      disposed = true;
      canvas.removeEventListener("webglcontextlost", fallback);
      active.current?.dispose();
      active.current = null;
    };
  }, [show, done, setStatus]);
  useEffect(() => {
    if (status === "fallback" && sequence) {
      done();
      return;
    }
    if (status !== "ready" || !active.current) return;
    let live = true;
    prepare(sequence ? 0 : null);
    active.current
      .start(sequence ?? [], (count) => {
        if (live) prepare(count);
      })
      .then(() => {
        if (live) prepare(null);
      });
    return () => {
      live = false;
    };
  }, [sequence, status, done]);
  return (
    <div className="ritual">
      <canvas
        ref={target}
        aria-label="Seraph’s winged helm"
        hidden={status === "fallback"}
      />
      {status === "fallback" ? (
        <div
          className="seraphPortrait"
          role="img"
          aria-label="Seraph in her winged helm"
        />
      ) : status === "loading" ? (
        <>
          <div className="seraphPortrait" aria-hidden="true" />
          <LoadingBadge>Lighting the braziers…</LoadingBadge>
        </>
      ) : ready !== null && sequence ? (
        <LoadingBadge>
          Gathering the company…
          {sequence.length > 1 && ` ${ready}/${sequence.length}`}
        </LoadingBadge>
      ) : null}
    </div>
  );
}
