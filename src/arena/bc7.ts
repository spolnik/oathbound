import { CompressedTexture, RGBA_BPTC_Format } from "three";
import {
  read,
  VK_FORMAT_BC7_SRGB_BLOCK,
} from "three/addons/libs/ktx-parse.module.js";

// Only pre-encoded, opaque sRGB BC7 with a complete mip pyramid. These
// assets upload directly without a Basis transcoder or a runtime worker.
export async function readTexture(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw Error("Missing KTX2");
  const bytes = new Uint8Array(await response.arrayBuffer());
  const d = read(bytes);
  const { pixelWidth: w, pixelHeight: h } = d;
  if (
    d.vkFormat !== VK_FORMAT_BC7_SRGB_BLOCK ||
    d.supercompressionScheme ||
    d.faceCount !== 1 ||
    d.layerCount ||
    d.pixelDepth ||
    !w ||
    !h ||
    w % 4 ||
    h % 4 ||
    d.levels.length !== 1 + Math.floor(Math.log2(Math.max(w, h)))
  )
    throw Error("Unsupported KTX2 layout");
  const levels = d.levels.map(({ levelData: data }, i) => {
    const width = Math.max(1, w >> i),
      height = Math.max(1, h >> i);
    if (data.length !== 16 * Math.ceil(width / 4) * Math.ceil(height / 4))
      throw Error("Incomplete KTX2 level");
    return { data, width, height };
  });
  const map = new CompressedTexture(levels, w, h, RGBA_BPTC_Format);
  map.needsUpdate = true;
  return map;
}
