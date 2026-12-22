# The Long Road and The Broken Gate

The title screen, gallery, map and castle share **The Long Road** (2:44). Soft piano introduces a rising fifth and the cello answers. Flute and harp thin the texture after the first swell. Horns and violins bring the melody back before the close.

**The Broken Gate** (1:43) brings the same melody into combat. Short alternating bows and drum accents in groups of three, three and two drive the march. The central eight bars pull back to cello and piano before the brass returns.

## Playback

The first interaction unlocks audio. Each cue loads only when needed and has its own playhead. Changing scenes fades the old cue into the new one. The mixer lowers the score during narration and the summon ceremony, preserves combat voice and impact settings, and suspends the players while muted or hidden. An audio error triggers up to two retries. The battle clock never waits for a music download.

## Rebuilding the music

Both arrangements are original. The recorded instruments come from [VS Chamber Orchestra Community Edition](https://github.com/sgossner/VSCO-2-CE/tree/440300901dfe9275fd84e0b7763af1f8443ae62e), recorded by Sam Gossner and Simon Dalzell, edited by Elan Hickler/Soundemote and released under [CC0](https://github.com/sgossner/VSCO-2-CE/blob/440300901dfe9275fd84e0b7763af1f8443ae62e/LICENSE). The game serves two local stereo MP3s. No third-party service or instrument samples are needed at runtime.

From the repository root in a Python environment, run

```sh
python -m pip install numpy scipy soundfile imageio-ffmpeg
python art/score.py --fetch
```

The renderer checks the recordings against `art/orchestra.json` and stores them in `.cache/vsco`. Subsequent renders can omit `--fetch`. The tempo map, voicings, musical phrases, dynamics, stereo placement and hall response are in `art/score.py`. The tests in `e2e/sound.spec.ts` meter real Web Audio nodes during playback.
