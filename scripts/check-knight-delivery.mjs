// Run after npm run build. Compare the files the service worker will actually
// install with the editable GLBs and the Blender-authored attributes.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { readGLB, rosterAudit } from "./roster-audit.mjs";
import { unpack, verify } from "./board-models.mjs";

const worker = readFileSync("dist/art-worker.js", "utf8");
const manifest = JSON.parse(
  worker.slice("const artwork = ".length, worker.indexOf(";\n")),
);
const totals = { source: 0, shipped: 0, full: 0, board: 0 };
const maxError = { POSITION: 0, NORMAL: 0, TEXCOORD_0: 0 };
// External KTX2 maps and PNG fallbacks are separate worker entries. A valid
// GLB alone cannot prove that the offline Gallery will render its cloth.
function verifyEntry(path, bytes) {
  assert.deepEqual(
    manifest[path],
    [bytes.length, createHash("sha256").update(bytes).digest("hex")],
    path,
  );
}
const files = rosterAudit();
const textures = new Set();
for (const { file } of files) {
  const path = "/knights/" + file;
  const src = readFileSync("public" + path);
  const out = readFileSync("dist" + path);
  verifyEntry(path, out);
  assert(out.length <= src.length, path);
  const { doc: a, bin: original } = readGLB(src);
  const { doc: b, bin: packed } = readGLB(out);
  assert(b.extensionsRequired.includes("EXT_meshopt_compression"), file);
  assert(b.skins?.some((skin) => skin.joints.length > 4), file + " body rig");
  assert(b.animations?.length >= 5, file + " action set");
  const painted = b.images.filter((image) => image.extras?.bc7);
  assert(painted.length, file + " compressed texture");
  for (const { uri, extras } of painted) {
    for (const name of [uri, extras.bc7]) {
      const key = "/knights/" + name;
      const bytes = readFileSync("dist" + key);
      verifyEntry(key, bytes);
      assert(bytes.equals(readFileSync("public" + key)), name);
      textures.add(key);
    }
  }
  for (const key of [
    "nodes",
    "skins",
    "animations",
    "materials",
    "images",
    "textures",
    "scenes",
  ])
    assert.deepEqual(b[key], a[key], file + " " + key);
  const raw = a.bufferViews.map((view) => unpack(view, original));
  let full = 0,
    board = 0;
  for (const { mesh } of b.nodes) {
    if (mesh === undefined) continue;
    for (const [j, p] of b.meshes[mesh].primitives.entries()) {
      const source = a.meshes[mesh].primitives[j];
      assert.equal(source.indices, p.indices);
      assert.deepEqual(source.attributes, p.attributes);
      full += a.accessors[p.indices].count / 3;
      board += b.accessors[p.extras?.boardIndex ?? p.indices].count / 3;
      if (
        b.meshes[mesh].name?.startsWith("Helm") ||
        b.materials[p.material].name.startsWith("Complexion")
      )
        continue;
      for (const [semantic, index] of Object.entries(p.attributes)) {
        if (!Object.hasOwn(maxError, semantic)) continue;
        const view = a.accessors[index].bufferView;
        const bytes = raw[view],
          decoded = unpack(b.bufferViews[view], packed);
        if (bytes.equals(decoded)) continue;
        const values = (data) =>
          new Float32Array(data.buffer, data.byteOffset, data.length / 4);
        const left = values(bytes),
          right = values(decoded);
        assert.equal(left.length, right.length);
        let err = 0;
        for (let i = 0; i < left.length; i++)
          err = Math.max(err, Math.abs(left[i] - right[i]));
        assert(
          err <= (semantic === "NORMAL" ? 2 ** -15 : 2 ** -19),
          file + " " + semantic,
        );
        maxError[semantic] = Math.max(err, maxError[semantic]);
        raw[view] = decoded;
      }
    }
  }
  // All remaining data, including joints, skin weights, morph targets, maps,
  // face attributes and helmet parts, must survive byte for byte. Triangle
  // indices may rotate within a face, never flip winding or reorder faces.
  verify(raw, out);
  assert(board < full, file + " needs a lower detail level");
  totals.source += src.length;
  totals.shipped += out.length;
  totals.full += full;
  totals.board += board;
}
console.log(textures.size, "verified external texture files");
console.log(files.length, "verified characters", totals, maxError);
