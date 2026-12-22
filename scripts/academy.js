import { styles } from "../src/kingdom/wardStyle";
import { academies } from "../src/kingdom/academy";
import { inspectAcademy } from "../src/kingdom/academyViewer";
const [city, branch, tier] = document.querySelectorAll("select");
styles.forEach(({ name }, i) =>
  city.add(new Option(name[0].toUpperCase() + name.slice(1), i)),
);
let request,
  lit = true;
const fx = document.querySelector("#fx");
fx.onclick = () => {
  lit = !lit;
  fx.textContent = "Lantern light · " + (lit ? "On" : "Off");
  fx.setAttribute("aria-pressed", lit);
  refresh();
};
function refresh() {
  request?.abort();
  request = new AbortController();
  const { signal } = request;
  document.querySelector("h1").textContent =
    academies[styles[city.value].house][branch.value].name;
  document.querySelectorAll("figure").forEach(async (figure, i) => {
    const canvas = document.createElement("canvas");
    figure.querySelector("canvas").replaceWith(canvas);
    const label = figure.querySelector("figcaption");
    label.textContent = "Preparing…";
    const now = performance.now();
    try {
      const backend = await inspectAcademy(
        canvas,
        +city.value,
        branch.value,
        +tier.value,
        signal,
        i === 0,
        lit,
      );
      if (!signal.aborted)
        label.textContent =
          backend +
          " · first render submitted in " +
          Math.round(performance.now() - now) +
          " ms";
    } catch (e) {
      if (!signal.aborted) {
        label.textContent = "Unavailable";
        console.error(e);
      }
    }
  });
}
document.addEventListener("change", refresh);
refresh();

const bench = document.querySelector("#bench"),
  status = document.querySelector("#status");
bench.onclick = async () => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    status.textContent =
      "Frame sampling is off while reduced motion is enabled.";
    return;
  }
  const views = [...document.querySelectorAll("canvas[data-backend]")];
  if (views.length !== 2) return;
  const { signal } = request;
  const controls = [city, branch, tier, fx, bench];
  for (const el of controls) el.disabled = true;
  const lines = [];
  try {
    for (const view of views) {
      for (const other of views)
        if (other !== view) other.dataset.paused = "true";
        else delete other.dataset.paused;
      status.textContent = "Measuring " + view.dataset.backend + " alone…";
      const samples = [];
      let last;
      for (let i = 0; i < 111; i++) {
        const now = await new Promise(requestAnimationFrame);
        if (signal.aborted || document.hidden) {
          status.textContent = "Keep the tab visible and measure again.";
          return;
        }
        if (i > 20) samples.push(now - last);
        last = now;
      }
      samples.sort((a, b) => a - b);
      lines.push(
        view.dataset.backend +
          " · " +
          samples[45].toFixed(1) +
          " ms median, " +
          samples[85].toFixed(1) +
          " ms p95",
      );
    }
    status.textContent =
      lines.join("   /   ") + " · 90 animation frames each, display limited";
  } finally {
    for (const view of views) delete view.dataset.paused;
    for (const el of controls) el.disabled = false;
  }
};
