// Final step after the Blender export. Keep the original attributes, UVs,
// anchors and animations. Only alternate triangle lists are needed on the board.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import {
  MeshoptEncoder,
  MeshoptDecoder,
  MeshoptSimplifier,
} from "meshoptimizer";
import { readGLB } from "./roster-audit.mjs";

await Promise.all([
  MeshoptEncoder.ready,
  MeshoptDecoder.ready,
  MeshoptSimplifier.ready,
]);
const ext = "EXT_meshopt_compression";
const align = (n) => Math.ceil(n / 4) * 4;

export function unpack(view, bin) {
  const e = view.extensions?.[ext];
  if (!e)
    return bin.subarray(
      view.byteOffset ?? 0,
      (view.byteOffset ?? 0) + view.byteLength,
    );
  const bytes = Buffer.alloc(view.byteLength);
  const offset = e.byteOffset ?? 0;
  MeshoptDecoder.decodeGltfBuffer(
    bytes,
    e.count,
    e.byteStride,
    bin.subarray(offset, offset + e.byteLength),
    e.mode,
    e.filter,
  );
  return bytes;
}

export function pack(doc, bin, replacements = new Map()) {
  const chunks = [];
  let length = 0,
    virtual = 0;
  function add(bytes) {
    const offset = length;
    length += align(bytes.length);
    chunks.push(bytes, Buffer.alloc(align(bytes.length) - bytes.length));
    return offset;
  }
  const accessors = new Map(doc.accessors.map((a) => [a.bufferView, a]));
  doc.bufferViews.forEach((v, i) => {
    const a = accessors.get(i);
    const replacement = replacements.get(i);
    const old = !replacement && v.extensions?.[ext];
    if (!old && (!v.target || !a)) {
      v.byteOffset = add(unpack(v, bin));
      return;
    }
    if (!old) {
      assert(!a.byteOffset && !v.byteStride && !a.sparse);
      const mode = v.target === 34963 ? "TRIANGLES" : "ATTRIBUTES";
      const stride = v.byteLength / a.count;
      const bytes = MeshoptEncoder.encodeGltfBuffer(
        replacement?.bytes ?? unpack(v, bin),
        a.count,
        stride,
        mode,
      );
      v.extensions = {
        [ext]: {
          buffer: 0,
          byteOffset: add(bytes),
          byteLength: bytes.length,
          byteStride: stride,
          count: a.count,
          mode,
          ...(replacement && { filter: replacement.filter }),
        },
      };
    } else {
      const start = old.byteOffset ?? 0;
      old.byteOffset = add(bin.subarray(start, start + old.byteLength));
    }
    v.buffer = 1;
    v.byteOffset = virtual;
    virtual += align(v.byteLength);
  });
  for (const key of ["extensionsUsed", "extensionsRequired"])
    doc[key] = [...new Set([...(doc[key] ?? []), ext])];
  doc.buffers = [
    { byteLength: length },
    { byteLength: virtual, extensions: { [ext]: { fallback: true } } },
  ];
  const json = Buffer.from(JSON.stringify(doc));
  const size = align(json.length);
  const header = Buffer.alloc(20 + size + 8, 32);
  header.write("glTF");
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(header.length + length, 8);
  header.writeUInt32LE(size, 12);
  header.write("JSON", 16);
  json.copy(header, 20);
  header.writeUInt32LE(length, 20 + size);
  header.write("BIN\0", 24 + size);
  return Buffer.concat([header, ...chunks]);
}

function indices(data, width) {
  const ArrayType = width === 2 ? Uint16Array : Uint32Array;
  return new ArrayType(data.buffer, data.byteOffset, data.byteLength / width);
}

// Meshopt may rotate the three corners of a triangle, preserving winding.
export function verify(original, encoded) {
  const { doc, bin } = readGLB(encoded);
  original.forEach((raw, i) => {
    const view = doc.bufferViews[i],
      decoded = unpack(view, bin);
    if (decoded.equals(raw)) return;
    assert.equal(view.target, 34963);
    const width = view.extensions[ext].byteStride;
    const a = indices(raw, width),
      b = indices(decoded, width);
    for (let j = 0; j < a.length; j += 3) {
      const offset = b[j] === a[j] ? 0 : b[j] === a[j + 1] ? 1 : 2;
      for (let k = 0; k < 3; k++)
        assert.equal(b[j + k], a[j + ((k + offset) % 3)]);
    }
  });
}

export function boardGeometry(d, bin) {
  const primitives = d.meshes.flatMap((m) => m.primitives);
  const packed = primitives.some((p) => p.extras?.boardIndex !== undefined);
  // Only reduce the four-link cape. Expand Blender's sparse joint slots
  // into a consistent four-component field so folds keep their weights.
  const capes = new Set(
    d.nodes.flatMap((node) =>
      node.skin !== undefined &&
      d.skins[node.skin].joints.length === 4 &&
      /^Mantle(Brass|Gold|Onyx|Iron|Brocade)/.test(node.name)
        ? d.meshes[node.mesh].primitives
        : [],
    ),
  );
  if (
    packed &&
    ![...capes].some(
      (p) =>
        p.extras?.boardIndex === undefined &&
        d.accessors[p.indices].count >= 9000,
    )
  ) {
    return;
  }
  const raw = d.bufferViews.map((v) => unpack(v, bin));
  const data = (i) => raw[d.accessors[i].bufferView];
  const floats = (i) => {
    const a = d.accessors[i],
      b = data(i);
    assert(
      a.componentType === 5126 &&
        !a.byteOffset &&
        !d.bufferViews[a.bufferView].byteStride,
    );
    return new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4);
  };
  function folds(p) {
    const { JOINTS_0: joints, WEIGHTS_0: weights } = p.attributes;
    const ids = data(joints);
    const values = floats(weights);
    assert(
      d.accessors[joints].componentType === 5121 &&
        !d.accessors[joints].byteOffset &&
        ids.length === values.length,
    );
    const result = new Float32Array(values.length);
    for (let i = 0; i < values.length; i++) {
      assert(ids[i] < 4);
      result[(i & ~3) + ids[i]] += values[i];
    }
    return result;
  }
  let before = 0,
    after = 0;
  const chunks = [bin];
  let end = bin.length;
  for (const p of primitives) {
    const a = d.accessors[p.indices];
    const name = d.materials[p.material].name;
    before += a.count;
    after += a.count;
    if (p.extras?.boardIndex !== undefined) {
      after -= a.count - d.accessors[p.extras.boardIndex].count;
      continue;
    }
    const cape = capes.has(p);
    if (packed && !cape) continue;
    if (
      a.count < 9000 ||
      (!cape && p.attributes.JOINTS_0 !== undefined) ||
      p.targets
    )
      continue;
    if (
      !cape &&
      !/^(Tresses|Pelt|Complexion|Brocade|Gold|Brass|Onyx|Iron|Obsidian|Hematite|DrakeRuby|DrakeScute|WyrmCrest)/.test(
        name,
      )
    )
      continue;
    const pos = floats(p.attributes.POSITION);
    const base = Uint32Array.from(
      indices(data(p.indices), a.componentType === 5123 ? 2 : 4),
    );
    // Keep distinct strips and UV islands. Limit displacement in model metres.
    const organic = /^(Tresses|Pelt|Complexion)/.test(name);
    const target = Math.floor((base.length * (organic ? 0.21 : 0.45)) / 3) * 3;
    const [reduced] = cape
      ? MeshoptSimplifier.simplifyWithAttributes(
          base,
          pos,
          3,
          folds(p),
          4,
          [0.08, 0.08, 0.08, 0.08],
          null,
          target,
          0.002,
          ["ErrorAbsolute"],
        )
      : MeshoptSimplifier.simplify(
          base,
          pos,
          3,
          target,
          organic ? 0.0015 : 0.002,
          ["ErrorAbsolute"],
        );
    if (reduced.length < 3 || reduced.length > 0.85 * base.length) continue;
    const bytes = Buffer.from(
      (a.componentType === 5123 ? Uint16Array.from(reduced) : reduced).buffer,
    );
    const bufferView = d.bufferViews.length;
    d.bufferViews.push({
      buffer: 0,
      byteOffset: end,
      byteLength: bytes.length,
      target: 34963,
    });
    chunks.push(bytes, Buffer.alloc(align(bytes.length) - bytes.length));
    end += align(bytes.length);
    raw.push(bytes);
    p.extras = {
      ...p.extras,
      boardIndex: d.accessors.length,
      ...(cape ? { boardCape: true } : {}),
    };
    d.accessors.push({
      bufferView,
      componentType: a.componentType,
      count: reduced.length,
      type: "SCALAR",
    });
    after += reduced.length - base.length;
  }
  assert(after < before, "Missing board geometry");
  return { raw, data: Buffer.concat(chunks), before, after };
}

function build(id) {
  const source = readFileSync("public/knights/" + id + ".glb");
  const { doc: d, bin } = readGLB(source);
  const prepared = boardGeometry(d, bin);
  if (!prepared) {
    console.log("Already packed", id);
    return;
  }
  const { raw, data, before, after } = prepared;
  const encoded = pack(d, data);
  verify(raw, encoded);
  console.log(
    id,
    source.length,
    "->",
    encoded.length,
    "bytes",
    before / 3,
    "->",
    after / 3,
    "triangles",
  );
  const dest = process.argv.includes("--write")
    ? "public/knights"
    : ".cache/board-models";
  mkdirSync(dest, { recursive: true });
  writeFileSync(dest + "/" + id + ".glb", encoded);
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const supported = [
    0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20,
    21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 49,
    50, 51, 52, 53, 54, 55, 56, 58, 64,
  ];
  const ids = process.argv
    .slice(2)
    .filter((arg) => arg !== "--write")
    .map(Number);
  assert(
    ids.every((id) => supported.includes(id)),
    "Unsupported board model",
  );
  for (const id of ids.length ? ids : supported) build(id);
}
