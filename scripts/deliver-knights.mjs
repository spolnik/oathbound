// Final delivery pass. The original Blender exports in public stay editable.
import assert from "node:assert/strict";
import { readGLB } from "./roster-audit.mjs";
import { boardGeometry, pack, unpack, verify } from "./board-models.mjs";

// A fixed grid preserves shared boundaries across primitives. Keep floats in
// the runtime, including for CPU grip, cloth and hit testing. No bone changes.
const steps = { POSITION: 2 ** 18, NORMAL: 2 ** 14, TEXCOORD_0: 2 ** 18 };

export function deliverKnight(source) {
  const { doc, bin } = readGLB(source);
  const board = boardGeometry(doc, bin);
  const raw = board?.raw ?? doc.bufferViews.map((view) => unpack(view, bin));
  // Face UV density must stay symmetric. The summoning relic and Seraph's
  // visor must still share the exact same vertex positions.
  const precise = new Set();
  for (const mesh of doc.meshes)
    for (const p of mesh.primitives) {
      if (
        mesh.name?.startsWith("Helm") ||
        doc.materials[p.material].name.startsWith("Complexion")
      )
        for (const index of Object.values(p.attributes))
          precise.add(doc.accessors[index].bufferView);
    }
  const changes = new Map();
  for (const mesh of doc.meshes)
    for (const p of mesh.primitives) {
      for (const [semantic, grid] of Object.entries(steps)) {
        const a = doc.accessors[p.attributes[semantic]];
        if (!a || precise.has(a.bufferView) || changes.has(a.bufferView))
          continue;
        const view = doc.bufferViews[a.bufferView];
        const bytes = (raw[a.bufferView] = Buffer.from(raw[a.bufferView]));
        assert(
          a.componentType === 5126 &&
            !a.byteOffset &&
            !view.byteStride &&
            !a.sparse &&
            view.target === 34962,
        );
        assert.equal(
          bytes.length,
          a.count * (semantic === "TEXCOORD_0" ? 8 : 12),
        );
        const floats = new Float32Array(
          bytes.buffer,
          bytes.byteOffset,
          bytes.length / 4,
        );
        const round = (x) => Math.round(x * grid) / grid;
        // Meshopt EXPONENTIAL stores a signed 24-bit integer and an 8-bit
        // exponent. One constant exponent keeps shared seams on the same grid.
        const packed = Buffer.allocUnsafe(bytes.length);
        const words = new Int32Array(
          packed.buffer,
          packed.byteOffset,
          floats.length,
        );
        const exp = -Math.log2(grid) << 24;
        for (let i = 0; i < floats.length; i++) {
          const value = Math.round(floats[i] * grid);
          if (!(value >= -8388608 && value <= 8388607))
            throw Error("Out of range " + floats[i]);
          floats[i] = value / grid || 0;
          words[i] = exp | (value & 0xffffff);
        }
        if (a.min) a.min = a.min.map(round);
        if (a.max) a.max = a.max.map(round);
        changes.set(a.bufferView, { bytes: packed, filter: "EXPONENTIAL" });
      }
    }
  const encoded = pack(doc, board?.data ?? bin, changes);
  verify(raw, encoded);
  return encoded.length < source.length ? encoded : source;
}
