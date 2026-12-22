// Run explicitly with npx vitest run scripts/tactical-war.test.ts.
// No simulation switches or analytics in the shipped game. Intercept the combat
// constructor here so the rival, frontier courts and western player all change together.
import { test, vi, expect } from "vitest";
import {
  makeBattle,
  finishBattle,
  govern,
  endDay,
  navigation,
  paths,
  march,
  encounterAt,
  ready,
  approach,
  difficulty,
  type World,
} from "../src/kingdom/world";
import { campaign, home } from "../src/kingdom/realms";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import { landmarks, reputation, updateBorders } from "../src/kingdom/renown";
import { selectArmy, armies } from "../src/kingdom/armies";
import {
  escorting,
  rescueVillage,
  shelter,
  fireShrine,
  challengeBell,
  learned,
  districtFire,
} from "../src/kingdom/blackwood";
import { construct, deepClaim } from "../src/kingdom/deepCourt";
import { enterTrial } from "../src/kingdom/trials";
import {
  outfit,
  freeOrders,
  applyOutfit,
  runeOffer,
} from "../src/kingdom/outfit";
import { knightLevel } from "../src/game";
import { randomFor } from "../src/kingdom/land";
import type { LiveBattle } from "../src/combat";

let tactical = true;
let count = 0,
  turns = 0,
  rounds = 0,
  blocked = 0,
  charges = 0,
  relief = 0,
  boards = 0;
let last: LiveBattle | undefined;
function observe() {
  if (!last) return;
  count++;
  if (last.skirmish || last.vault) boards++;
  const end = last.frames.at(-1)!;
  rounds += end.round;
  if (end.held) blocked++;
  for (const frame of last.frames) {
    if (frame.ride) {
      if (frame.ride.relief) relief++;
      else charges++;
    }
    if (frame.skill) turns++;
  }
  last = undefined;
}
vi.mock("../src/combat", async (importOriginal) => {
  const mod = await importOriginal<typeof import("../src/combat")>();
  return {
    ...mod,
    createBattle(...args: Parameters<typeof mod.createBattle>) {
      observe();
      const field = args[5];
      if (!tactical && field)
        args[5] = {
          ...field,
          skirmish: false,
          vault: false,
          hunt: false,
          rune: undefined,
        };
      return (last = mod.createBattle(...args));
    },
  };
});

// Optional western strategy. Use the same free choices and rune quotes
// shown in Prepare company. Budget for at most one paid link per day.
function prepareWest(w: World) {
  const save = w.sides[0].save,
    orders = process.env.WAR_PREPARE;
  if (orders !== "free" && orders !== "links") return;
  const { next } = outfit(save);
  if (orders === "links")
    for (const id of next.team)
      for (const pattern of next.runeBook ?? []) {
        const offer = runeOffer(next, id, pattern);
        if (
          offer &&
          next.gold - offer.gold >= 750 &&
          (next.ore ?? 0) - offer.ore >= 12
        ) {
          applyOutfit(save, { ...freeOrders, rune: { id, pattern } });
          return;
        }
      }
  applyOutfit(save, freeOrders);
}
function west(w: World) {
  const p = w.sides[0],
    venues = landmarks(0);
  const recent = new Map<number, number>();
  const scores = new Map<string, [number, number]>();
  let repelled = 0;
  function resolve() {
    let guard = 0;
    while (w.pending && w.winner === undefined) {
      if (++guard > 30) throw Error("unresolved battle");
      const { at, trial, type, attacker } = w.pending;
      const f = makeBattle(w, w.pending);
      while (f.turn) f.advance();
      if (!f.won && !trial) recent.set(at, w.day);
      const key = trial ? "v" + trial.venue : type;
      const record = scores.get(key) ?? [0, 0];
      record[Number(f.won)]++;
      scores.set(key, record);
      finishBattle(w, f);
      if (
        attacker === 0 &&
        (type === "last" || type === "gate") &&
        w.winner === undefined &&
        !w.pending
      )
        repelled++;
    }
  }
  function visit() {
    const r = w.renown?.[0];
    if (!r) return;
    // One company per trial each day. Prioritize bottlenecks at the border.
    const book = [2, 3, 4, 5, 6].sort(
      (a, b) => r.chapters[b - 2] - r.chapters[a - 2],
    );
    const queue = [
      ...((r.best > 75 && w.day % 2 === 0) || (r.best > 25 && w.day % 3 === 0)
        ? [1]
        : []),
      ...(r.floor < 10 ? [0] : []),
      ...(!r.chapters.includes(12) ? book : []),
      ...(r.floor < 30 ? [0] : []),
      ...(r.cave < 4 ? [7] : []),
      ...(r.best > 25 ? [1] : []),
      ...book,
      7,
      8,
      0,
      1,
    ];
    for (const i of new Set(queue)) {
      if (r.lost === i && w.day % 3 !== 0) continue;
      if (!enterTrial(w, 0, i, 0)) continue;
      resolve();
      if (i === 1)
        for (let k = 1; k < 3 && r.lost !== 1 && enterTrial(w, 0, 1); k++)
          resolve();
      break;
    }
  }
  // A siege in Blackwood requires two evacuated villages. Use the same
  // public actions as the campaign. Do not grant the seals or skip the ride.
  const strategy = process.env.WAR_BLACKWOOD ?? "adaptive";
  const bells = strategy === "legacy" ? undefined : w.bells;
  const seekBell = () => strategy === "adaptive" && repelled >= 2 && !!bells;
  function villageOrders() {
    if (!bells || w.pending || w.winner !== undefined) return;
    if (seekBell()) {
      fireShrine(w, p.position, "dawn");
      if (challengeBell(w)) resolve();
      return;
    }
    shelter(w, p.position);
    if (bells.rescued.length + Object.keys(bells.escorts ?? {}).length < 2)
      rescueVillage(w, p.position);
  }
  function travel() {
    const nav = navigation(w, 0),
      goals = paths(w, 0, nav);
    const level =
      p.save.team.reduce((n, id) => n + knightLevel(p.save, id), 0) / 4;
    const r = w.renown?.[0];
    const objective = campaign[w.chapter].aim;
    const seek = [
      ...(ready(w, 0) ? [home[1]] : []),
      ...(r
        ? venues.filter((_, i) => !r.discovered.includes(i))
        : w.map.flatMap((site, i) =>
            site.kind === objective &&
            !p.seals.includes(i) &&
            site.next <= w.day
              ? [i]
              : [],
          )),
    ];
    const priority = new Map<number, number>();
    for (const [index, at] of seek.entries()) {
      const dest = goals.has(at) ? at : approach(w, nav, at)?.at;
      if (dest !== undefined && !priority.has(dest))
        priority.set(dest, at === home[1] ? 1200 : 130 - index * 6);
    }
    // After two failed assaults, pursue the actual alternative ending instead
    // of feeding the same attacking company back into the keep every day.
    if (bells && seekBell()) {
      const known = learned(w);
      const targets = [
        ...bells.shrines.filter((id) => !bells.fires[id]),
        ...bells.verses.filter((id) => !known.has(districtFire(w, id))),
      ];
      if (!targets.length) targets.push(bells.source);
      for (const id of targets) {
        const via = goals.has(id) ? id : approach(w, nav, id)?.at;
        if (via !== undefined) priority.set(via, 900);
      }
    } else if (bells && bells.rescued.length < 2) {
      const travelling = Object.values(bells.escorts ?? {});
      if (escorting(w) !== undefined) {
        const shelters = [
          home[0],
          ...bells.shrines.filter((id) => bells.fires[id]),
        ];
        for (const id of shelters) {
          const via = goals.has(id) ? id : approach(w, nav, id)?.at;
          if (via !== undefined) priority.set(via, 600);
        }
      } else if (bells.rescued.length + travelling.length < 2) {
        for (const id of goals.keys())
          if (
            nav.sites.get(id)?.kind === "V" &&
            p.seen.includes(id) &&
            !travelling.includes(id) &&
            !bells.rescued.includes(id)
          )
            priority.set(id, 240);
      }
    }
    let best = 0,
      dest: number | undefined;
    for (const at of new Set([...goals.keys(), ...priority.keys()])) {
      if (at === p.position) continue;
      const plan = nav.plan(at);
      if (!plan?.today.length) continue;
      const site = nav.sites.get(at);
      const fight =
        site || goals.has(at) ? encounterAt(w, 0, at, true) : undefined;
      if (seekBell() && fight === "gate") continue;
      const score =
        (priority.get(at) ?? 0) +
        (fight === "gate" ? 1200 : fight === "field" ? 160 : fight ? 25 : 0) +
        (site?.owner === 1 ? 80 : site?.owner === null ? 32 : 0) +
        (site && site.owner !== 0 && site.kind === "V" ? 40 : 0) +
        (ready(w, 0) ? (nav.board.at(at) % nav.board.cols) * 0.6 : 0) -
        (fight === "neutral" && difficulty(w, at) > level + 3 ? 50 : 0) -
        (w.day - (recent.get(at) ?? -10) <= 2 ? 300 : 0) -
        plan.cost * 0.025;
      if (score > best) {
        best = score;
        dest = plan.today.at(-1);
      }
    }
    return dest !== undefined && march(w, 0, dest);
  }
  return () => {
    selectArmy(w, 0, 0);
    govern(w, 0);
    prepareWest(w);
    updateBorders(w, 0);
    for (let i = 0; i < 4; i++) construct(w, 0, i);
    if (deepClaim(w, 0)) return scores;
    for (const a of armies(p)) {
      if (w.winner !== undefined || !selectArmy(w, 0, a.id)) continue;
      villageOrders();
      if (w.winner !== undefined) break;
      visit();
      if (w.winner === undefined && travel()) resolve();
      villageOrders();
    }
    selectArmy(w, 0, 0);
    if (w.winner === undefined) {
      endDay(w);
      resolve();
    }
    return scores;
  };
}
for (const size of ["classic", "renown", "grand", "epic"] as const)
  for (let chapter = 0; chapter < 6; chapter++) {
    test(
      size + " " + chapter,
      () => {
        const samples = Number(process.env.WAR_SAMPLES ?? 1);
        for (let sample = 0; sample < samples; sample++)
          for (const on of process.env.WAR_TACTICAL_ONLY === "1"
            ? [true]
            : [false, true]) {
            count = turns = rounds = blocked = charges = relief = boards = 0;
            tactical = on;
            const rng = vi
              .spyOn(Math, "random")
              .mockImplementation(randomFor(1320 + chapter + sample * 127));
            try {
              const seed = process.env.WAR_MAP || "Irongate";
              const w = newCampaign(chapter, size, false, seed);
              const claimants = new Set<number>();
              const play = west(w);
              let scores;
              for (let i = 0; i < 240 && w.winner === undefined; i++) {
                scores = play();
                if (w.wonder) claimants.add(w.wonder.side);
              }
              observe();
              const rulers = w.renown?.map((r) => ({
                regions: r.opened,
                rep: reputation(r),
                tower: r.floor,
                rank: r.best,
                stories: r.chapters,
              }));
              console.log(
                "War",
                JSON.stringify({
                  size,
                  seed,
                  preparation: process.env.WAR_PREPARE ?? "none",
                  rescued: w.bells?.rescued.length,
                  bellEnding: w.bells?.ending,
                  lights: w.bells && Object.keys(w.bells.fires).length,
                  verses: w.bells && learned(w).size,
                  frontierWinner: w.marches?.winner,
                  claimants: [...claimants],
                  wonderVictory: !!w.wonder?.complete,
                  chapter,
                  tactical,
                  sample,
                  day: w.day,
                  winner: w.winner ?? "-",
                  boards,
                  count,
                  turns,
                  rounds,
                  blocked,
                  charges,
                  relief,
                  rulers,
                  scores: Object.fromEntries(scores!),
                }),
              );
              expect(w.winner).toBeDefined();
              expect(count).toBeGreaterThan(0);
              expect(boards).toEqual(tactical ? count : 0);
            } finally {
              rng.mockRestore();
            }
          }
      },
      180000,
    );
  }
