// Export the same lines as the story dialog, including both sides of each war.
import { createServer } from "vite";
import { mkdir, writeFile, readdir, stat } from "node:fs/promises";
import assert from "node:assert/strict";
const vite = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
  appType: "custom",
});
try {
  const load = (name) => vite.ssrLoadModule("/src/kingdom/" + name);
  const { scripts, endingScript } = await load("Story.tsx");
  const { gifts } = await load("dynasty.ts");
  const { edicts } = await load("reign.ts");
  const { heraldry, otherCourt } = await load("diplomacy.ts");
  const { campaignFor } = await load("counterclaim.ts");
  const { names } = await vite.ssrLoadModule("/src/game.ts");
  const { recording, spokenPassage } = await load("reading.ts");
  const lines = new Map();
  function add(text) {
    assert(text && !text.includes("undefined"));
    const key = recording(text).split("/").pop();
    if (lines.has(key)) assert.equal(lines.get(key), text);
    lines.set(key, text);
  }
  function scene([, text, quote]) {
    add(spokenPassage(text));
    add(quote);
  }
  const { gateLines, arenaLines, tales } = await load("warStories.ts");
  [...gateLines, ...arenaLines, ...tales.flat()].forEach(add);
  const { chronicles } = await load("chronicles.ts");
  for (const story of chronicles.flat()) story.lines.forEach(add);
  for (const chapter of scripts) for (const page of chapter) scene(page);
  for (let chapter = 0; chapter < scripts.length; chapter++) {
    for (const rival of [true, false]) {
      const w = { chapter, reign: { rival }, mandate: rival ? {} : undefined };
      if (rival) {
        for (let i = 0; i < 5; i++) scene(endingScript(w, i));
        scene(endingScript({ ...w, mandate: { peace: true } }, 3));
      }
      heraldry.forEach(([house], id) => {
        add(house + " rides with you.");
        add(
          heraldry[otherCourt(id)][0] +
            " has sworn to " +
            names[campaignFor(w).enemy] +
            ".",
        );
      });
    }
  }
  for (const [, , letter, reply] of Object.values(gifts)) {
    add(letter);
    add(reply);
  }
  for (const edict of Object.values(edicts)) add(edict[3]);
  for (const winner of [0, 1])
    scene(endingScript({ marches: { winner } }, 3 + winner));
  for (const ending of ["Coronation", "Surrender"])
    for (const i of [3, 4]) scene(endingScript({ road: { ending } }, i));
  for (const terms of ["wardens", "freeTowns"])
    scene(endingScript({ road: { ending: "Surrender", terms } }, 3));
  for (const ending of ["Silence", "Coalition"])
    for (const fire of ["shadow", "dawn"])
      scene(
        endingScript(
          {
            bells: { ending, shrines: [0], fires: [fire], rescued: [0] },
            map: [{ name: "Redford" }],
          },
          3,
        ),
      );
  for (const ending of ["Exodus", "Thaw"])
    scene(endingScript({ winter: { ending } }, 3));
  for (const ending of ["Concord", "Conquest"])
    scene(endingScript({ emerald: { ending } }, 3));
  for (const ending of ["Strike", "Breach"])
    scene(endingScript({ karth: { ending } }, 3));
  scene(endingScript({ karth: {} }, 2));
  for (const ending of ["Chorus", "Siege"])
    for (const fate of ["Slain", "Free"])
      for (const i of [1, 2, 3])
        scene(endingScript({ cinder: { ending, bonds: [{ fate }] } }, i));
  await mkdir(".cache", { recursive: true });
  await writeFile(
    ".cache/story-lines.json",
    JSON.stringify(Object.fromEntries(lines), null, 2),
  );
  console.log(lines.size + " unique passages");
  if (process.argv.includes("--check")) {
    const folder = "public/story";
    const files = (await readdir(folder)).filter((f) => f.endsWith(".mp3"));
    assert.deepEqual(
      files.sort(),
      [...lines.keys()].sort(),
      "Run art/narrator.py for missing takes and check obsolete recordings",
    );
    for (const file of files)
      assert.ok((await stat(folder + "/" + file)).size > 4000, file);
  }
} finally {
  await vite.close();
}
