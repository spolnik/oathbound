// Assemble the inspection page from the local turntables and the committed scorecard.
import { readFileSync, writeFileSync, existsSync, copyFileSync } from "node:fs";
const dir = ".cache/turntable/";
const data = readFileSync("docs/model-review.md", "utf8")
  .split(/\r?\n/)
  .filter((line) => /^\| [^|]+ \| \d/.test(line))
  .map((line) => {
    const [, name, body, head, , good, fix] = line
      .split("|")
      .map((s) => s.trim());
    if (
      !name ||
      /[<>&"]/.test(name) ||
      !good ||
      !fix ||
      !Number(body) ||
      !Number(head)
    )
      throw new Error("Invalid review row " + line);
    return [name, Number(body), Number(head), good, fix];
  });
if (!data.length) throw new Error("No review rows in docs/model-review.md");
const previous = [],
  original = [],
  images = {};
const snapshot = process.argv.includes("--snapshot");
for (const id of data.keys()) {
  const pair = ["body", "level"].map((key) => id + "-" + key + ".jpg");
  for (const key of ["body", "head", "level", "close", "between"]) {
    const file = dir + id + "-" + key + ".jpg";
    if (!existsSync(file))
      throw new Error("Missing " + file + ". Run npm run turntable first.");
  }
  if (snapshot)
    for (const file of pair) copyFileSync(dir + file, dir + "prior-" + file);
  previous.push(pair.every((file) => existsSync(dir + "prior-" + file)));
  original.push(pair.every((file) => existsSync(dir + "old-" + file)));
}
const template = readFileSync("scripts/review.html", "utf8");
function save(file) {
  const json = JSON.stringify({ data, images, previous, original }).replaceAll(
    "<",
    "\\u003c",
  );
  const output = template.replace(
    /(<script type="application\/json" id="manifest">)\s*\{\}\s*<\/script>/,
    (_, tag) => tag + json + "</script>",
  );
  if (output === template) throw new Error("Missing review manifest");
  writeFileSync(dir + file, output);
}
save("index.html");
if (process.argv.includes("--offline")) {
  for (const id of data.keys())
    for (const prefix of ["", "prior-", "old-"])
      for (const key of prefix
        ? ["body", "level"]
        : ["body", "head", "level", "close", "between"]) {
        const file = prefix + id + "-" + key + ".jpg";
        if (existsSync(dir + file))
          images[file] =
            "data:image/jpeg;base64," +
            readFileSync(dir + file).toString("base64");
      }
  save("Oathbound-review.html");
}
console.log("http://localhost:5180/.cache/turntable/index.html");
