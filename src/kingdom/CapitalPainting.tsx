import { useEffect, useRef, type RefObject } from "react";
import { keepId } from "./town";
import { capitalPlots, keepPlot } from "./capital";
import type { World } from "./world";
import { centers, w as width, h as height, regions } from "./ward.json";

// Offline render of the same capital for browsers without a WebGL context.
// A single undersized canvas can still show any combination of finished plots.
export function CapitalPainting({
  w,
  selected,
  ghost,
  labels,
  plans,
}: {
  w: World;
  selected: number;
  ghost: number;
  labels: RefObject<HTMLDivElement | null>;
  plans: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const context = canvas.getContext("2d");
    if (!context) return;
    let live = true;
    const sheets = ["background", "buildings"].map((name) => {
      const image = new Image();
      image.src = "/atlas/ward-" + name + ".webp";
      return image;
    });
    const lots = [...capitalPlots(w), keepPlot(w)];
    const draw = () => {
      const cw = canvas.clientWidth,
        ch = canvas.clientHeight;
      if (!cw || !ch) return;
      const pixelRatio = Math.min(devicePixelRatio, 1.6);
      canvas.width = Math.round(cw * pixelRatio);
      canvas.height = Math.round(ch * pixelRatio);
      const compact = cw <= 680;
      const zoom = selected < 0 || selected === 6 ? 1 : compact ? 1.83 : 1.55;
      const scale = Math.min(cw / 1018, ch / 851) * zoom;
      const [fx, fy] =
        selected < 0 ? [width / 2, height / 2] : centers[selected];
      const x =
        cw / 2 -
        fx * scale +
        (selected >= 0 && !compact ? Math.min(177, cw * 0.2) : 0);
      const y =
        ch / 2 -
        fy * scale +
        (selected >= 0 ? 70 * scale - (compact ? ch * 0.17 : 0) : 0);
      for (const button of labels.current?.querySelectorAll<HTMLElement>(
        "[data-plot]",
      ) ?? []) {
        const id = Number(button.dataset.plot);
        const [px, py] = centers[id];
        button.style.left =
          Math.max(48, Math.min(cw - 48, x + px * scale)) + "px";
        button.style.top =
          Math.max(6, Math.min(ch - 32, y + py * scale)) + "px";
      }
      if (sheets.some((s) => !s.complete || !s.naturalWidth)) return;
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      context.translate(x, y);
      context.scale(scale, scale);
      // Reflect just the exposed margins so the edge trees stay aligned.
      for (const flipX of [-1, 0, 1])
        for (const flipY of [-1, 0, 1]) {
          if (!flipX && !flipY) continue;
          if (
            (flipX === -1 && x <= 0) ||
            (flipX === 1 && x + width * scale >= cw) ||
            (flipY === -1 && y <= 0) ||
            (flipY === 1 && y + height * scale >= ch)
          )
            continue;
          context.save();
          context.translate(
            flipX === 1 ? 2 * width : 0,
            flipY === 1 ? 2 * height : 0,
          );
          context.scale(flipX ? -1 : 1, flipY ? -1 : 1);
          context.drawImage(sheets[0], 0, 0);
          context.restore();
        }
      context.drawImage(sheets[0], 0, 0);
      function tile(key: string, dx = 0, dy = 0) {
        const [sx, sy, sw, sh, left, top] = (
          regions as Record<string, number[]>
        )[key];
        context!.drawImage(
          sheets[1],
          sx,
          sy,
          sw,
          sh,
          left + dx,
          top + dy,
          sw,
          sh,
        );
      }
      // Composite from the ridge to the outer gate.
      for (const id of [keepId, 4, 1, 0, 5, 2, 3, 8, 7, 6]) {
        const p = lots[id];
        if (ghost === id) {
          context.globalAlpha = 0.66;
          tile(id + "-" + p.target);
          context.globalAlpha = 1;
        } else if (p.complete) tile(id + "-" + p.level);
        if (p.active) {
          const [px, py] = centers[id];
          tile(
            "work-" + (id === 6 || id === keepId ? id : 0),
            px - centers[keepId][0] - (id === keepId ? 100 : 0),
            py - centers[keepId][1],
          );
        }
      }
      canvas.dataset.terrain = "ready";
    };
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    Promise.all(sheets.map((s) => s.decode()))
      .then(() => {
        if (live) draw();
      })
      .catch(() => {
        if (live) canvas.dataset.terrain = "missing";
      });
    return () => {
      live = false;
      observer.disconnect();
    };
  }, [w, selected, ghost, plans, labels]);
  return (
    <canvas
      className="capitalPainting"
      ref={ref}
      aria-label="Illustrated capital"
    />
  );
}
