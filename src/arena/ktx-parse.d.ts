// Subset of the KTX parser bundled with the installed Three.js release.
declare module "three/addons/libs/ktx-parse.module.js" {
  export const VK_FORMAT_BC7_SRGB_BLOCK: number;
  export function read(bytes: Uint8Array): {
    vkFormat: number;
    pixelWidth: number;
    pixelHeight: number;
    pixelDepth: number;
    supercompressionScheme: number;
    faceCount: number;
    layerCount: number;
    levels: { levelData: Uint8Array }[];
  };
}
