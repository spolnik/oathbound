import { randomUUID } from "node:crypto";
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
      transformIndexHtml() {
        return [
          {
            tag: "meta",
            attrs: { name: "oathbound-version", content: version },
          },
        ];
      },
      generateBundle() {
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
