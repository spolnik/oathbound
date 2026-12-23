// Run after board-models.mjs. Keep the original opaque PNGs as local fallbacks.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import {
  createDefaultContainer,
  VK_FORMAT_BC7_SRGB_BLOCK,
  read,
  write,
} from "three/addons/libs/ktx-parse.module.js";
import { readGLB } from "./roster-audit.mjs";
import { pack } from "./board-models.mjs";

const maps = new Map([
  [0, ["BrocadeAldric"]],
  [1, ["ComplexionRowan", "BrocadeRowan"]],
  [2, ["BrocadeGareth"]],
  [3, ["BrocadeElara"]],
  [4, ["BrocadeFinn"]],
  [5, ["BrocadeOsric"]],
  [6, ["BrocadeImani"]],
  [7, ["BrocadeCorvin"]],
  [8, ["BrocadeDarius"]],
  [9, ["ComplexionIsolde", "BrocadeIsolde"]],
  [10, ["BrocadeEdric"]],
  [11, ["BrocadeSeraph"]],
  [12, ["BrocadeOutlaw"]],
  [13, ["BrocadeRaider"]],
  [14, ["BrocadeBlackguard"]],
  [15, ["BrocadeDreadKing"]],
  [16, ["WyrmWing"]],
  [17, ["BrocadeFlamus"]],
  [18, ["BrocadeMalrec"]],
  [19, ["BrocadeLethiel"]],
  [20, ["BrocadeOryn"]],
  [21, ["BrocadeNimue"]],
  [22, ["BrocadeTalan"]],
  [23, ["BrocadeEirwen"]],
  [24, ["BrocadeFaelar"]],
  [25, ["BrocadeSylra"]],
  [26, ["BrocadeIthil"]],
  [27, ["BrocadeVaelis"]],
  [28, ["BrocadeCaladren"]],
  [29, ["BrocadeBorin"]],
  [30, ["BrocadeSvala"]],
  [31, ["BrocadeDurgan"]],
  [32, ["BrocadeHelvi"]],
  [33, ["BrocadeRuna"]],
  [34, ["BrocadeKeld"]],
  [35, ["BrocadeMagna"]],
  [36, ["BrocadeOrmund"]],
  [37, ["BrocadeBrynja"]],
  [38, ["BrocadeThorek"]],
  [39, ["BrocadePik"]],
  [40, ["BrocadeRakka"]],
  [41, ["BrocadeMizzi"]],
  [42, ["BrocadeKorr"]],
  [43, ["BrocadeNix"]],
  [44, ["BrocadeGhor"]],
  [45, ["BrocadeZetha"]],
  [46, ["BrocadeGrib"]],
  [47, ["BrocadeVeska"]],
  [48, ["BrocadeRhaz"]],
  [49, ["BrocadeNaeris"]],
  [50, ["BrocadeAelthorn"]],
  [51, ["BrocadeKingAurelion"]],
  [52, ["BrocadeRuneWarden"]],
  [53, ["BrocadeHaldra"]],
  [54, ["BrocadeVorn"]],
  [55, ["BrocadeKingDurgrim"]],
  [56, ["BrocadeBogSkulker"]],
  [57, ["BrocadeSkrit"]],
  [58, ["BrocadeVorga"]],
  [59, ["BrocadeKingMardok"]],
  [60, ["BrocadeVeyr"]],
  [61, ["BrocadeNivara"]],
  [62, ["BrocadeOrren"]],
  [63, ["BrocadeZephyra"]],
  [64, ["VenomWing"]],
  [65, ["BrocadeIceQueen"]],
  [66, ["BrocadeLichEmperor"]],
  [67, ["BrocadeMagmaTitan"]],
]);
export function bake(id) {
  const dir = "public/knights",
    tmp = ".cache/board-textures/" + id;
  const names = maps.get(id);
  assert(names, "Unknown character for texture bake");
  const dest = process.argv.includes("--write") ? dir : tmp;
  mkdirSync(tmp, { recursive: true });
  const { doc: d, bin } = readGLB(readFileSync(dir + "/" + id + ".glb"));
  assert(d.extensionsUsed.includes("EXT_meshopt_compression"));
  const skip = new Set(),
    sources = new Map();
  for (const name of names) {
    const image = d.images.find((i) => i.name?.replaceAll(" ", "") === name);
    assert(image, "Missing " + name);
    const v = d.bufferViews[image.bufferView];
    const png = v
      ? bin.subarray(v.byteOffset, v.byteOffset + v.byteLength)
      : readFileSync(dir + "/" + image.uri);
    assert.equal(png[25], 2);
    writeFileSync(tmp + "/" + name + ".png", png);
    sources.set(name, png);
    if (v) {
      skip.add(image.bufferView);
      delete image.bufferView;
    }
    image.uri = name + ".png";
    image.extras = { bc7: name + ".ktx2" };
  }
  execFileSync(
    "python",
    [
      "art/board_textures.py",
      ...[...sources.keys()].map((n) => tmp + "/" + n + ".png"),
    ],
    { stdio: "inherit" },
  );
  for (const [name, png] of sources) {
    const w = png.readUInt32BE(16),
      h = png.readUInt32BE(20);
    const container = createDefaultContainer();
    Object.assign(container, {
      vkFormat: VK_FORMAT_BC7_SRGB_BLOCK,
      pixelWidth: w,
      pixelHeight: h,
      levelCount: 1 + Math.floor(Math.log2(Math.max(w, h))),
    });
    const dfd = container.dataFormatDescriptor[0];
    // KHR_DF_MODEL_BC7, one 128-bit block for each 4 by 4 group.
    Object.assign(dfd, {
      colorModel: 134,
      texelBlockDimension: [3, 3, 0, 0],
      bytesPlane: [16, 0, 0, 0, 0, 0, 0, 0],
      samples: [
        {
          bitOffset: 0,
          bitLength: 127,
          channelType: 0,
          samplePosition: [0, 0, 0, 0],
          sampleLower: 0,
          sampleUpper: 0xffffffff,
        },
      ],
    });
    for (let i = 0; i < container.levelCount; i++) {
      const levelData = readFileSync(tmp + "/" + name + "." + i + ".bc7");
      assert.equal(
        levelData.length,
        Math.ceil(Math.max(1, w >> i) / 4) *
          Math.ceil(Math.max(1, h >> i) / 4) *
          16,
      );
      container.levels.push({
        levelData,
        uncompressedByteLength: levelData.length,
      });
    }
    const ktx = write(container);
    const check = read(ktx);
    check.levels.forEach((v, i) =>
      assert(container.levels[i].levelData.equals(v.levelData)),
    );
    writeFileSync(dest + "/" + name + ".png", png);
    writeFileSync(dest + "/" + name + ".ktx2", ktx);
    console.log(name, png.length, "->", ktx.length, "bytes");
  }
  if (skip.size) {
    const links = new Map();
    d.bufferViews = d.bufferViews.filter((v, i) => {
      if (skip.has(i)) return false;
      links.set(i, links.size);
      return true;
    });
    // Sparse morphs can follow the texture in the same binary. Rebase
    // both halves of each target even when it has no base buffer view.
    const sparse = d.accessors.flatMap(({ sparse }) =>
      sparse ? [sparse.indices, sparse.values] : [],
    );
    for (const entry of [...d.accessors, ...d.images, ...sparse]) {
      if (entry.bufferView === undefined) continue;
      assert(links.has(entry.bufferView));
      entry.bufferView = links.get(entry.bufferView);
    }
  }
  writeFileSync(dest + "/" + id + ".glb", pack(d, bin));
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const ids = process.argv
    .slice(2)
    .filter((arg) => arg !== "--write")
    .map(Number);
  for (const id of ids.length ? ids : maps.keys()) bake(id);
}
