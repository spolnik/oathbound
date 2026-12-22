"""Build opaque BC7 mipmaps offline. The original sRGB PNG is the fallback."""
import math
import sys
from pathlib import Path

from PIL import Image, ImageStat
from ispc_texcomp import RGBASurface, BC7EncSettings, compress_blocks_bc7
from texture2ddecoder import decode_bc7

settings = BC7EncSettings.from_profile("slow")


def linear(v):
    x = v / 255
    return x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4


def srgb(x):
    return round(255 * (12.92*x if x <= 0.0031308 else 1.055*x**(1/2.4)-0.055))


def encode(path):
    image = Image.open(path)
    assert image.mode == "RGB"
    channels = [ch.point([linear(i) for i in range(256)], "F") for ch in image.split()]
    w, h = image.size
    level = 0
    while True:
        if level:
            # Work in linear light and filter from the original each time.
            image = Image.merge("RGB", [
                Image.frombytes("L", (w, h), bytes(srgb(x) for x in
                    ch.resize((w, h), Image.Resampling.BOX).get_flattened_data()))
                for ch in channels
            ])
        pw, ph = (w+3)//4*4, (h+3)//4*4
        padded = Image.new("RGBA", (pw, ph))
        padded.paste(image)
        if pw > w:
            padded.paste(image.crop((w-1, 0, w, h)).resize((pw-w, h)),(w,0))
        if ph > h:
            padded.paste(padded.crop((0,h-1,pw,h)).resize((pw,ph-h)),(0,h))
        raw = compress_blocks_bc7(RGBASurface(padded.tobytes(), pw, ph), settings)
        assert len(raw) == pw * ph
        if not level:
            from PIL import ImageChops
            decoded = Image.frombytes("RGBA", (w, h), decode_bc7(raw,w,h),"raw","BGRA")
            difference = ImageChops.difference(image,decoded.convert("RGB"))
            rms = math.sqrt(sum(x*x for x in ImageStat.Stat(difference).rms)/3)
            print(path.name, "RMS",round(rms,3),"PSNR",round(20*math.log10(255/rms),2))
            assert rms < 5
        path.with_suffix("."+str(level)+".bc7").write_bytes(raw)
        if w==h==1:
            break
        w,h=max(w//2,1),max(h//2,1)
        level+=1


for arg in sys.argv[1:]:
    encode(Path(arg))
