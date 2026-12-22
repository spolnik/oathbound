import { readFileSync, readdirSync } from "node:fs";
import { createHash, randomUUID } from "node:crypto";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
// Identify this exact build, including releases that only change public art.
const version = randomUUID();
export default defineConfig({
  plugins: [
    react(),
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
      generateBundle() {
        const artwork = Object.fromEntries(
          readdirSync("public", { recursive: true, encoding: "utf8" })
            .filter((name) => /\.(webp|png|glb|ktx2)$/.test(name))
            .sort()
            .map((name) => {
              const data = readFileSync("public/" + name);
              return [
                "/" + name.replaceAll("\\", "/"),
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
