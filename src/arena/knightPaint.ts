import * as T from "three";
import type {
  GLTFLoaderPlugin,
  GLTFParser,
} from "three/addons/loaders/GLTFLoader.js";

// Keep the template independent of the renderer. Only the two external
// opaque maps are deferred. The canvas that will draw them selects the format.
type Paint = {
  png: string;
  bc7: string;
  variants: Map<boolean, Promise<T.Texture>>;
};
const sources = new WeakMap<T.Texture, Paint>();
const finishes = new WeakMap<
  T.Material,
  Map<boolean, T.MeshStandardMaterial>
>();
export function paintLoader(parser: GLTFParser): GLTFLoaderPlugin {
  return {
    name: "KnightPaint",
    loadTexture(index) {
      const doc = parser.json;
      const image = doc.images[doc.textures[index].source];
      if (!image.uri || !image.extras?.bc7) return null;
      const map = new T.Texture();
      const base = parser.options.path;
      sources.set(map, {
        png: base + image.uri,
        bc7: base + image.extras.bc7,
        variants: new Map(),
      });
      return Promise.resolve(map);
    },
  };
}

function paint(source: Paint, compressed: boolean): Promise<T.Texture> {
  const cached = source.variants.get(compressed);
  if (cached) return cached;
  const request = compressed
    ? import("./bc7")
        .then(({ readTexture }) => readTexture(source.bc7))
        .catch(() => paint(source, false))
    : new T.TextureLoader().loadAsync(source.png);
  const task = request
    .then((map) => {
      map.colorSpace = T.SRGBColorSpace;
      map.flipY = false;
      map.wrapS = map.wrapT = T.RepeatWrapping;
      map.anisotropy = 4;
      return map;
    })
    .catch((error) => {
      source.variants.delete(compressed);
      throw error;
    });
  source.variants.set(compressed, task);
  return task;
}

export async function preparePaint(template: T.Group, compressed: boolean) {
  const tasks: Promise<void>[] = [];
  template.traverse((node) => {
    if (!(node instanceof T.Mesh)) return;
    const m = node.material as T.MeshStandardMaterial;
    const source = m.map && sources.get(m.map);
    if (!source) return;
    let pair = finishes.get(m);
    if (!pair) {
      pair = new Map();
      finishes.set(m, pair);
    }
    if (pair.has(compressed)) return;
    tasks.push(
      paint(source, compressed).then((texture) => {
        const variant = m.clone();
        variant.map = texture;
        if (m.emissiveMap === m.map) variant.emissiveMap = texture;
        if (m.bumpMap === m.map) variant.bumpMap = texture;
        pair.set(compressed, variant);
      }),
    );
  });
  await Promise.all(tasks);
}

export function fitPaint(model: T.Object3D, compressed: boolean) {
  model.traverse((node) => {
    if (!(node instanceof T.Mesh)) return;
    const pair = finishes.get(node.material);
    if (!pair) return;
    const m = pair.get(compressed) ?? pair.get(false);
    if (!m) throw Error("Knight material not prepared");
    node.material = m;
  });
}
