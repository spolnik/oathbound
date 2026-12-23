import { readFileSync, readdirSync, statSync } from "node:fs";
export function readGLB(data) {
  if (
    data.toString("utf8", 0, 4) !== "glTF" ||
    data.readUInt32LE(4) !== 2 ||
    data.readUInt32LE(8) !== data.length
  )
    throw Error("Invalid GLB");
  const end = 20 + data.readUInt32LE(12);
  return {
    doc: JSON.parse(data.toString("utf8", 20, end)),
    bin: data.subarray(end + 8),
  };
}
export function rosterAudit(root = "public/knights/") {
  const rows = [];
  for (const file of readdirSync(root).filter((n) => n.endsWith(".glb"))) {
    const data = readFileSync(root + file),
      { doc: d } = readGLB(data);
    const used = d.extensionsUsed ?? [];
    const maps = (d.images ?? []).filter((image) => image.extras?.bc7);
    rows.push({
      file,
      bytes: data.length,
      skins: d.skins?.length ?? 0,
      clips: d.animations?.length ?? 0,
      meshopt: used.some((v) => v.includes("meshopt")),
      draco: used.includes("KHR_draco_mesh_compression"),
      ktx: used.includes("KHR_texture_basisu") || maps.length > 0,
      ktxMaps: maps.length,
      ktxBytes: maps.reduce(
        (n, image) => n + statSync(root + image.extras.bc7).size,
        0,
      ),
      fallbackBytes: maps.reduce(
        (n, image) => n + statSync(root + image.uri).size,
        0,
      ),
      images: d.images?.length ?? 0,
      LODs:
        used.includes("MSFT_lod") ||
        d.meshes.some((m) =>
          m.primitives.some((p) => Number.isInteger(p.extras?.boardIndex)),
        ),
    });
  }
  return rows;
}
if (process.argv[1]?.endsWith("roster-audit.mjs")) {
  const rows = rosterAudit(
    process.argv.includes("--built") ? "dist/knights/" : undefined,
  );
  console.table(rows);
  console.log(
    rows.length,
    "GLBs",
    Object.fromEntries(
      Object.keys(rows[0])
        .slice(1)
        .map((k) => [k, rows.reduce((s, r) => s + Number(r[k]), 0)]),
    ),
  );
}
