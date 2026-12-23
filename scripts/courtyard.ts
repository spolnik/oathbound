import { heirlooms } from "../src/kingdom/heirlooms";
import { makeTreasure } from "../src/game";
// Rehearse a deterministic fight on the real renderer without touching player saves.
import {
  battlefield,
  battleMaps,
  prepareKnights,
  retainKnights,
} from "../src/arena/battlefield";
import {
  chapters,
  mages,
  fresh,
  names,
  xpAtLevel,
  scenery,
  type Save,
} from "../src/game";
import { dungeons, encounter, halls, limit } from "../src/modes";
import { vaultTrial } from "../src/trialParty";
import { createBattle } from "../src/combat";
import { approach } from "../src/routes";
import {
  impact,
  groundContact,
  release,
  finishingBlow,
} from "../src/battleAudio";
import { listen, playBattleAudio } from "../src/music";
const save = fresh();
const query = new URLSearchParams(location.search);
const mage = query.has("mage");
const warden = mages.find((id) => names[id] === query.get("mage"));
if (mage) {
  for (const id of mages) {
    const link = document.createElement("a");
    link.href = "?mage=" + names[id];
    link.textContent = names[id];
    document.querySelector("#lands")!.append(link);
  }
  if (warden) document.querySelector("h1")!.textContent = names[warden];
}
const hard = query.has("obsidian");
const vault = query.has("vault") && !hard;
const dragon = hard || vault || query.has("dragon");
const regions = [...chapters, ...halls, "Eternal Expedition"];
const region = scenery.indexOf(query.get("land") ?? "");
const mode = dragon
  ? "Dragon"
  : (dungeons[region - 6] ?? (region >= 0 ? "Campaign" : "Tower"));
if (region >= 0) {
  document.querySelector("h1")!.textContent = regions[region];
  document.querySelector<HTMLElement>("#veil")!.style.backgroundImage =
    `linear-gradient(#020612aa,#050911d9),url("/${scenery[region]}.webp")`;
}
for (const [i, name] of regions.entries()) {
  const link = document.createElement("a");
  link.href = "?land=" + scenery[i];
  link.textContent = name;
  document.querySelector("#lands")!.append(link);
}
if (dragon) {
  save.dragon = limit("Dragon");
  save.dragonHard = hard;
  document.querySelector("h1")!.textContent = hard
    ? "Black Ashwing"
    : "Ashwing";
}
save.team = [0, 1, 2, 9];
save.roster.push(9);
const elves = query.has("elves") && !dragon && !mage && region < 0;
const rangers =
  elves || (query.has("rangers") && !dragon && !mage && region < 0);
if (rangers) {
  save.team = elves ? [19, 24, 27, 20] : [4, 9, 17, 1];
  save.roster = [...save.team];
  document.querySelector("h1")!.textContent = elves
    ? "Ambush in Lethwyn"
    : "The archers’ range";
}
const elvenGuard = [51, 49, 50, 14];
const karthGuard = [52, 55, 53, 54];
const cinderGuard = [59, 58, 57, 56];
const courts = new Map([
  [
    "marsh",
    {
      title: "The reed marsh",
      team: [42, 40, 41, 39],
      next: "ferry",
      foes: cinderGuard,
    },
  ],
  [
    "ferry",
    {
      title: "The last ferry",
      team: [45, 44, 46, 43],
      next: "basalt",
      foes: cinderGuard,
    },
  ],
  [
    "basalt",
    {
      title: "The basalt throne",
      team: [48, 42, 41, 47],
      next: "marsh",
      foes: cinderGuard,
    },
  ],
  [
    "elm",
    {
      title: "The elm guard",
      team: [20, 22, 21, 23],
      next: "sun",
      foes: elvenGuard,
    },
  ],
  [
    "sun",
    {
      title: "The sun court",
      team: [28, 25, 26, 19],
      next: "elm",
      foes: elvenGuard,
    },
  ],
  [
    "forge",
    {
      title: "The first furnace",
      team: [29, 31, 32, 30],
      next: "gate",
      foes: karthGuard,
    },
  ],
  [
    "gate",
    {
      title: "The ice door",
      team: [35, 33, 36, 34],
      next: "crown",
      foes: karthGuard,
    },
  ],
  [
    "crown",
    {
      title: "The garnet crown",
      team: [37, 38, 30, 32],
      next: "forge",
      foes: karthGuard,
    },
  ],
]);
const court = courts.get(query.get("court") ?? "");
const company =
  (query.has("company") || !!court) &&
  !rangers &&
  !dragon &&
  !mage &&
  region < 0;
if (company) {
  save.team = court?.team ?? [5, 6, 7, 11];
  save.roster = [...save.team];
  document.querySelector("h1")!.textContent = court?.title ?? "The broken oath";
  if (court) {
    const link = document.createElement("a");
    link.href = "?court=" + court.next;
    link.textContent = courts.get(court.next)!.title;
    document.querySelector("#lands")!.prepend(link);
  }
}
const route = !vault && query.has("route") ? approach(mode) : null;
save.xp.fill(xpAtLevel(save, route ? 36 : 12));
const rival =
  query.has("armor") && !route && region < 0 && !mage && !dragon
    ? fresh()
    : undefined;
if (rival) {
  document.querySelector("h1")!.textContent = "Trial of armor";
  rival.xp.fill(xpAtLevel(rival, 12));
  rival.team = [7, 11, 38, 44];
  rival.roster = [...rival.team];
  function suit(army: Save, sets: number[]) {
    army.gear = army.team.flatMap((owner, i) =>
      Array.from({ length: 6 }, (_, slot) => ({
        id: owner + "-" + slot,
        slot,
        rank: 4,
        set: sets[i],
        tier: 4,
        plus: 0,
        main: 0,
        subs: [],
        owner,
      })),
    );
  }
  suit(save, [0, 3, 14, 9]);
  suit(rival, [11, 8, 17, 13]);
}
const awake = query.has("awakened") && !route && !dragon && !mage && !rival;
if (awake) {
  document.querySelector("h1")!.textContent = "Awakened heirlooms";
  save.team = [5, 1, 2, 3];
  save.gear = [
    [3, 5],
    [1, 1],
    [2, 2],
    [0, 3],
    [4, 2],
    [17, 5],
  ].map(([i, owner]) => {
    const [regalia, key] = heirlooms[i];
    return {
      ...makeTreasure(key, 4, () => 0.42),
      regalia,
      owner,
      awakening: 5,
    };
  });
}
const fight = vault
  ? vaultTrial(() => 0.42)
  : createBattle(save, 9, () => 0.42, mode, route, {
      rival,
      foes: elves
        ? [51, 49, 14, 50]
        : company
          ? (court?.foes ?? [8, 18, 14, 12])
          : rival
            ? rival.team
            : dragon
              ? [16]
              : mage
                ? [64, warden ?? 60, 64]
                : region >= 0 && region < 9
                  ? encounter(save, mode, region < 6 ? region * 5 + 4 : 0).foes
                  : [55, 12, 15, 14],
      lv: 12,
      boss: true,
      initialHealth: company
        ? [0.6, 1, 0.8, 1, 0.6, 1, 0.8, 1]
        : awake
          ? [1, 1, 0.04, 0.65, 1, 1, 1, 1]
          : undefined,
      bonus: (_, friendly) => ({
        health: awake ? (friendly ? 1.2 : 3) : 1,
        attack: 1,
      }),
    });
while (fight.turn) fight.advance();
const trial = document.createElement("a");
trial.href = "?vault";
trial.textContent = "Ashwing’s vault";
document.querySelector("#lands")!.append(trial);
if (!vault && approach(mode) && !route) {
  const link = document.createElement("a");
  link.textContent = "Rehearse all three waves";
  link.href = location.search + "&route";
  document.querySelector("#lands")!.prepend(link);
}
const canvas = document.querySelector("canvas")!;
const step = document.querySelector<HTMLSelectElement>("#step")!;
const seek = document.querySelector("input")!;
const button = (id: string) =>
  document.querySelector<HTMLButtonElement>("#" + id)!;
fight.frames.forEach((f, i) => {
  if (f.advancing) {
    step.add(new Option("Advance · " + route!.areas[f.wave! - 1], String(i)));
    return;
  }
  if (awake && (f.swarm || f.rebirth || f.volleyTargets)) {
    const event = f.swarm
      ? "Glass bees"
      : f.rebirth
        ? "Phoenix Oath"
        : "Five arrows";
    step.add(new Option(i + " · " + event, String(i)));
    return;
  }
  if (i === 0 || f.tick || f.actor < 0) return;
  const kill = f.change.some((v, j) => v < 0 && !f.hp[j]);
  step.add(
    new Option(
      (route ? "Wave " + f.wave + " · " : "") +
        i +
        " · " +
        names[fight.ids[f.actor]] +
        " · " +
        (f.fracture
          ? "Breath · " + f.fracture.hit.length + " tiles"
          : (f.skill?.name ?? "Strike")) +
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
if (route) {
  const link = document.createElement("a");
  link.textContent = "Boss only";
  link.href = location.search.replace("&route", "");
  document.querySelector("#lands")!.prepend(link);
} else if (warden && !dragon) {
  const featured = fight.frames.findIndex(
    (f) => !f.tick && fight.ids[f.actor] === warden && f.skill?.effect,
  );
  if (featured > 0) step.value = String(featured);
} else if (dragon || mage) {
  const featured = fight.frames.findIndex(
    (frame) =>
      fight.ids[frame.actor] === (dragon ? 16 : 64) &&
      (vault
        ? frame.fracture
        : dragon
          ? frame.skill?.effect
          : frame.skill?.poison),
  );
  if (featured > 0) step.value = String(featured);
}
if (awake) {
  const volley = fight.frames.findIndex((frame) => frame.volleyTargets);
  if (volley >= 0) step.value = String(volley);
}
if (rangers || company) {
  const opening = fight.frames.findIndex(
    (frame) =>
      !frame.tick &&
      frame.actor >= 0 &&
      frame.actor < 4 &&
      frame.change.some((value) => value < 0),
  );
  if (opening > 0) step.value = String(opening);
}
const veil = document.querySelector<HTMLElement>("#veil")!;
async function start() {
  const release = retainKnights(fight.ids);
  window.addEventListener("pagehide", release, { once: true });
  const [maps] = await Promise.all([
    battleMaps(fight, Math.max(0, region)),
    prepareKnights(fight.ids, fight.gear.flat()),
  ]);
  const begin = performance.now();
  let gpu;
  if (vault && query.has("webgpu")) {
    try {
      gpu = await (
        await import("../src/arena/vaultGPU")
      ).vaultGPU(canvas, () => {
        location.replace("?vault");
      });
    } catch {
      location.replace("?vault");
      return;
    }
  }
  const scene = battlefield(
    canvas,
    fight,
    Math.max(0, region),
    maps,
    () => {},
    gpu,
  );
  const finale = query.has("finale");
  if (finale) {
    const unlisten = listen();
    window.addEventListener("pagehide", unlisten, { once: true });
    const last = fight.frames.findLastIndex(
      (f) => finishingBlow(f) !== undefined,
    );
    if (last > 0) step.value = String(last);
  }
  const lens = { diagonal: false, zoom: 0, action: dragon || finale, speed: 1 };
  let clock = 0,
    p = vault
      ? impact
      : awake
        ? 0.425
        : rangers
          ? release
          : company
            ? impact
            : 0,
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
  button("camera").textContent = lens.action ? "Action" : "Static";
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
    lens.speed = speed;
    button("speed").textContent = speed + "×";
  };
  step.onchange = () => sample(0);
  seek.oninput = () => sample(Number(seek.value) / 1000);
  draw();
  canvas.dataset.firstMs = (performance.now() - begin).toFixed(1);
  if (vault) {
    const link = document.createElement("a");
    link.textContent = gpu ? "Switch to WebGL 2" : "Switch to WebGPU";
    link.href = gpu ? "?vault" : "?vault&webgpu";
    if (gpu || navigator.gpu) document.querySelector("#lands")!.prepend(link);
    document.querySelector("h1")!.textContent =
      "Ashwing · " + canvas.dataset.backend;
  }
  veil.remove();
  function next(now: number) {
    const dt = Math.max(0, Math.min(0.18, (now - previous) / 1000));
    previous = now;
    if (playing) {
      clock += dt;
      const prev = p,
        f = fight.frames[Number(step.value)];
      p += Math.min(
        0.16,
        (dt * speed) /
          (finale && lens.action && speed === 1 && p >= impact ? 2.62 : 1.55),
      );
      if (finale) {
        if (prev < release && p >= release)
          playBattleAudio(fight.ids, f, "release", speed);
        if (prev < impact && p >= impact)
          playBattleAudio(fight.ids, f, "impact", speed);
        if (prev < groundContact && p >= groundContact)
          playBattleAudio(fight.ids, f, "landing", speed);
      }
      if (p >= 1) {
        p = 0;
        if (!finale)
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
