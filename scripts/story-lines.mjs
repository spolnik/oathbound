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
  const { scripts, endingScript, sceneSpeaker } = await load("Story.tsx");
  const { campaign } = await load("realms.ts");
  const { gifts, rivalGifts, siegeGifts } = await load("dynasty.ts");
  const { edicts } = await load("reign.ts");
  const { heraldry, otherCourt } = await load("diplomacy.ts");
  const { campaignFor } = await load("counterclaim.ts");
  const { names, heroes } = await vite.ssrLoadModule("/src/game.ts");
  const { recording, spokenPassage } = await load("reading.ts");
  const lines = new Map();
  const cast = {};
  function add(text, actor) {
    assert(text && !text.includes("undefined"));
    const key = recording(text, actor).split("/").pop();
    if (actor !== undefined) {
      assert(names[actor]);
      cast[key] = actor;
    }
    if (lines.has(key)) assert.equal(lines.get(key), text);
    lines.set(key, text);
  }
  function scene([, text, quote], w, i) {
    add(quote, sceneSpeaker(w, i));
    add(spokenPassage(text));
    add(quote);
  }
  const { gateLines, arenaLines, tales } = await load("warStories.ts");
  [...gateLines, ...arenaLines, ...tales.flat()].forEach((text) => add(text));
  const { rowanLines, oakLetters } = await load("rowanLines.ts");
  for (const [actor, , quote, passage] of Object.values(rowanLines)) {
    add(quote, actor);
    add(passage);
  }
  for (const [, quote, answer] of Object.values(oakLetters)) {
    add(quote, 1);
    add(answer);
  }
  const { garethLines, garethLetters } = await load("garethLines.ts");
  for (const [, quote, passage] of Object.values(garethLines)) {
    add(quote, 2);
    add(passage);
  }
  for (const [, quote, answer] of Object.values(garethLetters)) {
    add(quote, 2);
    add(answer);
  }
  const { chronicles } = await load("chronicles.ts");
  for (const story of chronicles.flat())
    story.lines.forEach((text) => add(text));

  for (let chapter = 0; chapter < scripts.length; chapter++) {
    for (const rival of [true, false]) {
      const w = { chapter, reign: { rival }, mandate: rival ? {} : undefined };
      for (let i = 0; i < 5; i++)
        scene(endingScript(w, i) ?? scripts[chapter][i], w, i);
      if (rival)
        scene(endingScript({ ...w, mandate: { peace: true } }, 3), w, 3);
      for (const winner of [0, 1])
        scene(
          endingScript({ ...w, marches: { winner } }, 3 + winner),
          w,
          3 + winner,
        );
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
  for (const [id, edict] of Object.entries(edicts)) {
    add(edict[3]);
    add(edict[3], Number(id));
  }
  function ending(chapter, fields, i = 3) {
    const w = { chapter, ...fields };
    scene(endingScript(w, i), w, i);
  }
  const { banners } = await load("economy.ts");
  for (const [chapter] of campaign.entries())
    for (const house of banners)
      for (const side of [0, 1]) {
        const seat = { society: { house } };
        ending(
          chapter,
          { wonder: { side, complete: true }, sides: [seat, seat] },
          3 + side,
        );
      }
  for (const endingName of ["Coronation", "Surrender"])
    for (const i of [3, 4]) ending(0, { road: { ending: endingName } }, i);
  for (const terms of ["wardens", "freeTowns"])
    ending(0, { road: { ending: "Surrender", terms } });
  for (const name of ["Silence", "Coalition"])
    for (const fire of ["shadow", "dawn"])
      ending(1, {
        bells: { ending: name, shrines: [0], fires: [fire], rescued: [0] },
        map: [{ name: "Redford" }],
      });
  for (const name of ["Exodus", "Thaw"])
    ending(2, { winter: { ending: name } });
  for (const name of ["Concord", "Conquest"])
    ending(3, { emerald: { ending: name } });
  for (const name of ["Strike", "Breach"])
    ending(4, { karth: { ending: name } });
  ending(4, { karth: {} }, 2);
  for (const name of ["Chorus", "Siege"])
    for (const fate of ["Slain", "Free"])
      for (const i of [1, 2, 3])
        ending(5, { cinder: { ending: name, bonds: [{ fate }] } }, i);
  for (const [key, [chapter, , letter]] of Object.entries(gifts)) {
    const senders = [...rivalGifts, ...siegeGifts].includes(key)
      ? [campaign[chapter].enemy]
      : new Set([...campaign[chapter].team, ...heroes]);
    for (const id of senders) add(letter, id);
  }
  await mkdir(".cache", { recursive: true });
  await writeFile(".cache/story-cast.json", JSON.stringify(cast, null, 2));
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
