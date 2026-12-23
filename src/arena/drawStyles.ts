// The elbow guides keep each full draw distinct when hand IK takes over.
// Keep the nock, string lengths and point of impact in the same units.
export const drawStyles: Partial<
  Record<
    number,
    {
      shelf: number;
      bowElbow: number;
      drawElbow: number;
      tilt: number;
      feather: number;
      tip: number;
    }
  >
> = {
  19: {
    shelf: 0.335,
    bowElbow: -1,
    drawElbow: 0.05,
    tilt: -0.07,
    feather: 0x9eca50,
    tip: 0xbbce91,
  },
  24: {
    shelf: 0.374,
    bowElbow: -0.5,
    drawElbow: 0.69,
    tilt: 0.04,
    feather: 0xffbb39,
    tip: 0xe7bd65,
  },
  27: {
    shelf: 0.404,
    bowElbow: -0.68,
    drawElbow: 0.27,
    tilt: 0.08,
    feather: 0x9fe5ff,
    tip: 0xc3eeff,
  },
  30: {
    shelf: 0.368,
    bowElbow: -0.91,
    drawElbow: 0.15,
    tilt: -0.08,
    feather: 0x7ad4ed,
    tip: 0xd7e9f2,
  },
  34: {
    shelf: 0.401,
    bowElbow: -0.48,
    drawElbow: 0.78,
    tilt: 0.06,
    feather: 0xe7a444,
    tip: 0xffc781,
  },
  39: {
    shelf: 0.354,
    bowElbow: -0.96,
    drawElbow: 0.15,
    tilt: -0.09,
    feather: 0xffc540,
    tip: 0xe7a542,
  },
  43: {
    shelf: 0.379,
    bowElbow: -0.58,
    drawElbow: 0.46,
    tilt: 0.075,
    feather: 0x86ee91,
    tip: 0xc3eea2,
  },
  47: {
    shelf: 0.403,
    bowElbow: -0.4,
    drawElbow: 0.82,
    tilt: -0.04,
    feather: 0xe7743a,
    tip: 0xffcd6b,
  },
  50: {
    shelf: 0.354,
    bowElbow: -0.36,
    drawElbow: 0.87,
    tilt: -0.1,
    feather: 0xd83926,
    tip: 0xffcb76,
  },
};
