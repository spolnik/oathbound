import { readFileSync, readdirSync, statSync } from "node:fs";
import { createHash, randomUUID } from "node:crypto";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
// Identify this exact build, including releases that only change public art.
const version = randomUUID();
const knightPath = /^knights\/\d+\.glb$/;
export default defineConfig({
  plugins: [
    react(),
    {
      name: "oathbound-local-models",
      apply: "serve",
      async configureServer(server) {
        const { deliverKnight } = await import("./scripts/deliver-knights.mjs");
        // Exercise the same board detail locally. A short in-memory cache
        // avoids rebuilding a party on every reload and never writes to public.
        const recent = new Map<
          string,
          { mtime: number; bytes: Buffer; tag: string }
        >();
        server.middlewares.use((req, res, next) => {
          const file = req.url?.slice(1);
          if (
            req.method !== "GET" ||
            !file ||
            !knightPath.test(file) ||
            req.headers.range
          )
            return next();
          const source = "public/" + file;
          const stat = statSync(source, { throwIfNoEntry: false });
          if (!stat) return next();
          let item = recent.get(file);
          if (item?.mtime !== stat.mtimeMs) {
            const bytes = deliverKnight(readFileSync(source));
            item = {
              mtime: stat.mtimeMs,
              bytes,
              tag: '"' + createHash("sha256").update(bytes).digest("hex") + '"',
            };
          }
          recent.delete(file);
          recent.set(file, item);
          if (recent.size > 12) recent.delete(recent.keys().next().value!);
          res.setHeader("ETag", item.tag);
          res.setHeader("Cache-Control", "no-cache");
          if (req.headers["if-none-match"] === item.tag) {
            res.statusCode = 304;
            res.end();
            return;
          }
          res.setHeader("Content-Type", "model/gltf-binary");
          res.setHeader("Content-Length", item.bytes.length);
          res.end(item.bytes);
        });
      },
    },
    {
      name: "oathbound-version",
      apply: "build",
      // Start the download in the head, but block rendering only after the
      // inline loading screen. Modules still wait for the real stylesheet.
      transformIndexHtml: {
        order: "post",
        handler(html) {
          const sheets: string[] = [];
          const preloaded = html.replace(
            /<link rel="stylesheet"[^>]*>/g,
            (tag) => {
              sheets.push(tag);
              return tag.replace(
                'rel="stylesheet"',
                'rel="preload" as="style"',
              );
            },
          );
          return {
            html: preloaded.replace(
              "</body>",
              () => sheets.join("\n") + "\n</body>",
            ),
            tags: [
              {
                tag: "meta",
                attrs: { name: "oathbound-version", content: version },
              },
            ],
          };
        },
      },
      async generateBundle() {
        // Hash exactly what ships. Development and the Blender sources in public
        // stay untouched, and the worker verifies the published representation.
        const { deliverKnight } = await import("./scripts/deliver-knights.mjs");
        const artwork = Object.fromEntries(
          readdirSync("public", { recursive: true, encoding: "utf8" })
            .filter((name) => /\.(webp|png|glb|ktx2)$/.test(name))
            .sort()
            .map((name) => {
              const fileName = name.replaceAll("\\", "/");
              let data = readFileSync("public/" + name);
              if (knightPath.test(fileName)) {
                data = deliverKnight(data);
                this.emitFile({ type: "asset", fileName, source: data });
              }
              return [
                "/" + fileName,
                [
                  data.byteLength,
                  createHash("sha256").update(data).digest("hex"),
                ],
              ];
            }),
        );
        this.emitFile({
          type: "asset",
          fileName: "art-worker.js",
          source:
            "const artwork = " +
            JSON.stringify(artwork) +
            ";\n" +
            readFileSync("scripts/art-worker.js", "utf8"),
        });
        this.emitFile({
          type: "asset",
          fileName: "version.json",
          source: JSON.stringify({ version }),
        });
      },
    },
  ],
  optimizeDeps: {
    include: [
      "three",
      "three/addons/utils/BufferGeometryUtils.js",
      "three/addons/loaders/GLTFLoader.js",
      "three/addons/environments/RoomEnvironment.js",
    ],
  },
});
