import { useEffect, useRef, useState, type RefObject } from "react";
import { readSociety } from "./economy";
import { loadWard, type WardArt } from "./wardArt";
import { styleOf } from "./wardStyle";
import { drawDistricts } from "./drawDistricts";
import { capitalPlots, keepPlot } from "./capital";
import type { World } from "./world";
import { centers, w as width, h as height } from "./ward.json";

// Offline render of the same capital for browsers without a WebGL context.
// A single undersized canvas can still show any combination of finished plots.
export function CapitalPainting({
  w,
  selected,
  ghost,
  labels,
  ready,
  plans,
}: {
  w: World;
  selected: number;
  ghost: number;
  labels: RefObject<HTMLDivElement | null>;
  ready: (loaded: boolean) => void;
  plans: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [unavailable, fail] = useState(false);
  useEffect(() => {
    const canvas = ref.current!;
    const context = canvas.getContext("2d");
    if (!context) {
      fail(true);
      ready(true);
      return;
    }
    let live = true;
    let sheet: WardArt | undefined;
    const city = styleOf(w.chapter, readSociety(w, 0).house);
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
      const scale = Math.min(cw / 1018, ch / (city === 0 ? 851 : 938)) * zoom;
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
      if (!sheet) return;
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
          context.drawImage(sheet.background, 0, 0);
          context.restore();
        }
      context.drawImage(sheet.background, 0, 0);
      drawDistricts(context, sheet, lots, ghost);
      canvas.dataset.terrain = "ready";
      ready(true);
    };
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    loadWard(w.chapter, city).then((art) => {
      if (!live) return;
      if (!art) {
        canvas.dataset.terrain = "missing";
        fail(true);
        ready(true);
        return;
      }
      fail(false);
      sheet = art;
      canvas.dataset.kit = art.name;
      draw();
    });
    return () => {
      live = false;
      observer.disconnect();
    };
  }, [w, selected, ghost, plans, labels, ready]);
  return (
    <>
      <canvas
        className="capitalPainting"
        ref={ref}
        aria-label="Illustrated capital"
      />
      {unavailable && (
        <span className="townFallback" role="status">
          Castle artwork unavailable · Use the building list below
        </span>
      )}
    </>
  );
}
