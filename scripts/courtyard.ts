// Rehearse a deterministic fight on the real renderer without touching player saves.
import {
  battlefield,
  stoneMaps,
  prepareKnights,
} from "../src/arena/battlefield";
import { fresh, names, xpAtLevel } from "../src/game";
import { limit } from "../src/modes";
import { createBattle } from "../src/combat";
import { impact } from "../src/battleAudio";
const save = fresh();
const query = new URLSearchParams(location.search);
const mage = query.has("mage");
const hard = query.has("obsidian");
const dragon = hard || query.has("dragon");
if (dragon) {
  save.dragon = limit("Dragon");
  save.dragonHard = hard;
  document.querySelector("h1")!.textContent = hard
    ? "Black Ashwing"
    : "Ashwing";
}
save.team = [0, 1, 2, 9];
save.roster.push(9);
save.xp.fill(xpAtLevel(save, 12));
const fight = createBattle(
  save,
  9,
  () => 0.42,
  dragon ? "Dragon" : "Tower",
  null,
  {
    foes: dragon ? [16] : mage ? [64, 60, 64] : [55, 12, 15, 14],
    lv: 12,
    boss: true,
    bonus: () => ({ health: 1, attack: 1 }),
  },
);
while (fight.turn) fight.advance();
const canvas = document.querySelector("canvas")!;
const step = document.querySelector<HTMLSelectElement>("#step")!;
const seek = document.querySelector("input")!;
const button = (id: string) =>
  document.querySelector<HTMLButtonElement>("#" + id)!;
fight.frames.forEach((f, i) => {
  if (i === 0 || f.tick || f.actor < 0) return;
  const kill = f.change.some((v, j) => v < 0 && !f.hp[j]);
  step.add(
    new Option(
      i +
        " · " +
        names[fight.ids[f.actor]] +
        " · " +
        (f.skill?.name ?? "Strike") +
        (kill ? " · Fall" : ""),
      String(i),
    ),
  );
});
for (const _ of fight.ids) {
  const bar = document.createElement("span");
  bar.className = "unitHud";
  bar.hidden = true;
  canvas.parentElement!.append(bar);
}
if (dragon || mage) {
  const featured = fight.frames.findIndex(
    (frame) =>
      fight.ids[frame.actor] === (dragon ? 16 : 64) &&
      (dragon ? frame.skill?.effect : frame.skill?.poison),
  );
  if (featured > 0) step.value = String(featured);
}
const veil = document.querySelector<HTMLElement>("#veil")!;
async function start() {
  const [maps] = await Promise.all([stoneMaps(), prepareKnights(fight.ids)]);
  const scene = battlefield(canvas, fight, 0, maps, () => {});
  const lens = { diagonal: false, zoom: 0, action: dragon };
  let clock = 0,
    p = 0,
    speed = 1,
    playing = false,
    previous = performance.now();
  function draw() {
    scene.draw(Number(step.value), p, clock, lens);
    seek.value = String(Math.round(p * 1000));
  }
  function play(enabled: boolean) {
    playing = enabled;
    button("play").textContent = playing ? "Pause" : "Play";
  }
  function sample(position: number) {
    play(false);
    p = position;
    draw();
  }
  button("play").onclick = () => play(!playing);
  button("angle").onclick = (e) => {
    lens.diagonal = !lens.diagonal;
    button("angle").textContent = lens.diagonal ? "Overhead" : "Diagonal";
    draw();
  };
  button("camera").textContent = dragon ? "Action" : "Static";
  button("camera").onclick = () => {
    lens.action = !lens.action;
    button("camera").textContent = lens.action ? "Action" : "Static";
    draw();
  };
  button("zoom").onclick = () => {
    lens.zoom = (lens.zoom + 2) % 6;
    draw();
  };
  button("contact").onclick = () => sample(impact);
  button("speed").onclick = () => {
    speed = speed === 4 ? 1 : speed * 2;
    button("speed").textContent = speed + "×";
  };
  step.onchange = () => sample(0);
  seek.oninput = () => sample(Number(seek.value) / 1000);
  draw();
  veil.remove();
  function next(now: number) {
    const dt = Math.max(0, Math.min(0.18, (now - previous) / 1000));
    previous = now;
    if (playing) {
      clock += dt;
      p += Math.min(0.16, (dt * speed) / 1.55);
      if (p >= 1) {
        p = 0;
        step.selectedIndex = (step.selectedIndex + 1) % step.length;
      }
      draw();
    }
    requestAnimationFrame(next);
  }
  requestAnimationFrame(next);
  window.addEventListener("pagehide", () => scene.dispose(), { once: true });
}
start().catch((e) => {
  veil.textContent = "The gates could not open. Refresh to retry.";
  console.error(e);
});
