// Pack original four-up texture sheets for independent, on-demand requests.
import { chromium } from "@playwright/test";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
const sheets = [
  ["road", "wood", "keep", "lethwyn"],
  ["karth", "cinder", "ice", "crypt"],
  ["forge", "ashwing", "obsidian", "eternal"],
  ["steps", "nave", "graves", "tombs"],
  ["mine", "gates", "trail", "wyrm"],
  ["limestone", "moss", "glacier", "basalt"],
  ["oak"],
];
const browser = await chromium.launch({ channel: "msedge" });
try {
  const page = await browser.newPage();
  mkdirSync("public/battlefields", { recursive: true });
  for (const [sheet, lands] of sheets.entries()) {
    if (process.argv[2] && Number(process.argv[2]) !== sheet) continue;
    const source = readFileSync("art/battlefields/" + sheet + ".png");
    const squares = await page.evaluate(
      async ({ data, single }) => {
        const img = new Image();
        img.src = "data:image/png;base64," + data;
        await img.decode();
        const canvas = document.createElement("canvas");
        if (single) {
          canvas.width = canvas.height = 512;
          canvas.getContext("2d").drawImage(img, 0, 0, 512, 512);
          return [canvas.toDataURL("image/webp", 0.9).split(",")[1]];
        }
        const half = img.width / 2;
        if (half !== img.height / 2 || half < 512)
          throw Error("Expected a square sheet");
        const inset = 3;
        canvas.width = canvas.height = half - inset * 2;
        const ctx = canvas.getContext("2d");
        return [0, 1, 2, 3].map((i) => {
          ctx.drawImage(
            img,
            -(i % 2) * half - inset,
            -Math.floor(i / 2) * half - inset,
          );
          return canvas.toDataURL("image/webp", 0.94).split(",")[1];
        });
      },
      { data: source.toString("base64"), single: lands.length === 1 },
    );
    lands.forEach((name, i) => {
      const texture = Buffer.from(squares[i], "base64");
      writeFileSync("public/battlefields/" + name + ".webp", texture);
      console.log(name, texture.length);
    });
  }
} finally {
  await browser.close();
}
