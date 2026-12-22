import * as T from "three";
import { capitalLighting, surface } from "../src/kingdom/capitalScene";
import { foundation } from "../src/kingdom/capitalGrove";
import { grounds } from "../src/kingdom/castleGround";
import { keep, buildPlot, worksite } from "../src/kingdom/architecture";
import { skyline } from "../src/kingdom/skyline";
import { styles } from "../src/kingdom/wardStyle";
import { capitalKit } from "../src/kingdom/capitalKit";
import { plots } from "../src/kingdom/capital";
import { keepId } from "../src/kingdom/town";

function canvas(w, h) {
  const element = document.createElement("canvas");
  element.width = w;
  element.height = h;
  return element.getContext("2d", { willReadFrequently: true });
}

window.bake = async (city = 0, academy = false) => {
  const { name, chapter, house } = styles[city];
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  const w = 1536,
    h = 1408;
  renderer.setSize(w, h);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene();
  capitalLighting(scene, chapter);
  const camera = new T.OrthographicCamera(-12, 12, 11, -11, 0.05, 95);
  const center = new T.Vector3(0, 1.57, -0.71);
  camera.position
    .setFromSphericalCoords(30, Math.PI / 2 - 0.75, 0.17)
    .add(center);
  camera.lookAt(center);
  camera.updateMatrixWorld();
  if (academy) {
    scene.background = null;
    const stone = await new Promise((ok, fail) => surface("masonry", ok, fail));
    const atlas = canvas(720, 576);
    const [x, z] = plots[4],
      mark = new T.Vector3(x, 0, z).project(camera);
    const px = Math.round(((1 + mark.x) * w) / 2),
      py = Math.round(((1 - mark.y) * h) / 2);
    for (const [row, district] of ["civic", "martial"].entries())
      for (let level = 1; level <= 3; level++) {
        const root = new T.Group(),
          motions = [];
        root.position.set(x, 0, z);
        scene.add(root);
        buildPlot(
          root,
          { id: 4, level, district, complete: true },
          city,
          stone,
          motions,
        );
        foundation(root, 4);
        for (const fn of motions) fn(0.35);
        renderer.render(scene, camera);
        atlas.drawImage(
          renderer.domElement,
          px - 120,
          py - 210,
          240,
          288,
          (level - 1) * 240,
          row * 288,
          240,
          288,
        );
        scene.remove(root);
      }
    renderer.dispose();
    return { name, url: atlas.canvas.toDataURL("image/webp", 0.96) };
  }
  const kit = await capitalKit(name);
  const [stone, paving, turf, trees] = await Promise.all(
    ["masonry", "court", "atlas/ground", "atlas/wilds"].map(
      (name) => new Promise((resolve) => surface(name, resolve)),
    ),
  );
  grounds(scene, chapter, paving, turf, trees);
  renderer.render(scene, camera);
  const background = renderer.domElement.toDataURL("image/webp", 0.89);
  const props = new T.Scene();
  capitalLighting(props, chapter);
  props.background = null;
  const g = canvas(w, h);
  const tiles = [];
  function render(key, root, motions) {
    props.add(root);
    for (const fn of motions) fn(1.38);
    renderer.render(props, camera);
    g.clearRect(0, 0, w, h);
    g.drawImage(renderer.domElement, 0, 0);
    const pixels = g.getImageData(0, 0, w, h).data;
    let left = w,
      right = 0,
      top = h,
      bottom = 0;
    for (let i = 3; i < pixels.length; i += 4)
      if (pixels[i] > 1) {
        const x = (i >> 2) % w,
          y = Math.floor((i >> 2) / w);
        left = Math.min(x, left);
        right = Math.max(x, right);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
      }
    const width = right - left + 1,
      height = bottom - top + 1;
    if (width <= 0 || height <= 0) throw Error(key);
    tiles.push({
      key,
      left,
      top,
      width,
      height,
      pixels: g.getImageData(left, top, width, height),
    });
    props.remove(root);
    kit.detach(root);
  }
  const centers = [];
  for (const [id, [x, z]] of [...plots, [0, 0]].entries()) {
    const mark = new T.Vector3(x, 0, z).project(camera);
    centers.push([
      Math.round(((1 + mark.x) * w) / 2),
      Math.round(((1 - mark.y) * h) / 2),
    ]);
    for (let level = 1; level <= 3; level++) {
      const lot = { id, level, complete: true };
      const root = new T.Group(),
        motions = [];
      root.position.set(x, 0, z);
      if (id === keepId) {
        keep(root, city, stone, motions, level);
        skyline(root, house, motions, city);
      } else buildPlot(root, lot, city, stone, motions);
      foundation(root, id);
      kit.attach(root, lot, false);
      render(id + "-" + level, root, motions);
    }
  }
  for (const id of [0, 6, keepId]) {
    const root = new T.Group(),
      motions = [];
    worksite(root, { id, complete: id === keepId, progress: 0.45 }, motions);
    render("work-" + id, root, motions);
  }
  const sheet = canvas(2048, 3072),
    regions = {};
  let x = 2,
    y = 2,
    next = 0;
  for (const tile of tiles.sort((a, b) => b.height - a.height)) {
    if (x + tile.width > 2048) {
      y = next;
      x = 2;
    }
    const { key, left, top, width, height, pixels } = tile;
    if (y + height > 3072) throw Error("Atlas overflow");
    sheet.putImageData(pixels, x, y);
    regions[key] = [x, y, width, height, left, top];
    x += width + 4;
    next = Math.max(next, y + height + 4);
  }
  const packed = canvas(2048, next);
  packed.drawImage(sheet.canvas, 0, 0);
  renderer.dispose();
  kit.dispose();
  return {
    name,
    chapter,
    background,
    buildings: packed.canvas.toDataURL("image/webp", 0.94),
    manifest: { w, h, centers, regions },
  };
};
