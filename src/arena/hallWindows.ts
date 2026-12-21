import * as T from "three";

// Long window reflections describe the curve of polished armor as it turns.
// Keep the background transparent so the Gallery backdrop stays visible.
export function hallWindows() {
  const width = 256,
    height = 128;
  const pixels = new Float32Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const col = (x + 16) % 64;
      const pane = col % 10;
      const sky =
        col < 30 &&
        pane > 1 &&
        y > 54 &&
        y < 99 - Math.abs(pane - 5) * 2 &&
        y !== 71;
      const warm = x < 128;
      const light = sky ? (warm ? 4 : 6) : y < 64 ? 0.035 : 0.14;
      const i = 4 * (y * width + x);
      pixels[i] = light * (warm ? 1 : 0.78);
      pixels[i + 1] = light * (warm ? 0.64 : 0.89);
      pixels[i + 2] = light * (warm ? 0.36 : 1);
      pixels[i + 3] = 1;
    }
  }
  const map = new T.DataTexture(
    pixels,
    width,
    height,
    T.RGBAFormat,
    T.FloatType,
  );
  map.mapping = T.EquirectangularReflectionMapping;
  map.needsUpdate = true;
  return map;
}
